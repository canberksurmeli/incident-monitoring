# Event ingestion (consumer pipeline)

> **Status:** documented — planned.
> **App:** `apps/backend`.
> **Key files (planned):** `kafka/kafka-consumer.service.ts`,
> `ingestion/event-ingestion.service.ts`, plus collaborators owned by sibling features
> (repository, Redis state service, realtime gateway).

This is the backend **write-path**: consume events from Kafka, validate them, persist them,
update live state and counters, and notify the dashboard. It orchestrates the flow and
delegates the deep parts to the sibling docs linked below.

## Flow

```
Kafka topic (incident-events)
      │  consumer group
      ▼
1. consume raw message
2. validate payload (zod IncidentEventSchema) ──invalid──▶ dead-letter   [kafka-resilience]
      │ valid
      ▼
3. persist (UPSERT by eventId) ──────────────────────────▶ PostgreSQL    [event-history-and-querying]
      ▼
4. update live state + counters ─────────────────────────▶ Redis         [live-state-and-counters]
      ▼
5. emit realtime messages (EVENT_CREATED + SUMMARY_UPDATED)               [realtime-updates]
```

## Components

- **`KafkaConsumerService`** — owns the `kafkajs` consumer: subscribes to the topic with a
  configured **`groupId`**, runs the consume loop, and hands each message to the ingestion
  service. Retry/backoff and dead-letter behaviour are specified in
  [kafka-resilience](./kafka-resilience.md).
- **`EventIngestionService`** — orchestrates steps 2–5 for a single message: validate →
  persist → update state → emit. It is the one place the write-path is assembled; the
  repository, Redis service, and realtime gateway are injected collaborators.

## Validation (boundary)

- The Kafka payload is external input, so it is validated at the boundary with
  `IncidentEventSchema.safeParse`. On failure the message is routed to the dead-letter topic
  with a reason — a bad message must **not** throw in a way that stops the consumer.

## Idempotency

- Kafka is at-least-once, so the same `eventId` can arrive more than once. Persistence is
  **insert-if-new** (`ON CONFLICT (eventId) DO NOTHING`); counters increment **only when a row
  is actually inserted**, so re-delivery never double-counts. Status changes are not part of
  ingestion — they come from the API (counter rules in
  [live-state-and-counters](./live-state-and-counters.md)).

## Consistency

- **PostgreSQL is the source of truth; Redis is a derived cache.** Step 3 (DB) happens
  before step 4 (Redis). If a Redis update fails, the event is already durably stored and the
  cache can be rebuilt — the failure is logged and does not lose data
  ([live-state-and-counters](./live-state-and-counters.md) covers rebuild/cleanup).

## Delivery guarantee (offset commit)

Kafka has no per-message ack/nack like RabbitMQ; the equivalent is the **consumer offset
commit** per partition. We use **commit-after-processing**: the offset is committed only
after the full pipeline (validate → persist → update state → emit) succeeds. So if the
service fails or crashes mid-processing, the offset is not advanced and the message is
**re-delivered** on restart — no loss, the same guarantee as withholding an ack in RabbitMQ.
Re-delivery is safe because persistence is an idempotent UPSERT by `eventId`.

Unlike RabbitMQ, Kafka does **not** track a per-message redelivery count, and an
endlessly-failing message would block the partition. So the attempt count and the policy
"after N failures → produce to dead-letter, then commit the offset to advance past the poison
message" are implemented by us — see [kafka-resilience](./kafka-resilience.md). Bad payloads
(validation failures) are deterministic and go straight to the dead-letter; transient errors
(DB/Redis) are retried with backoff first.

## Transaction boundary (note)

The "controller owns the transaction" rule is HTTP-specific. Ingestion is driven by the
Kafka consumer, not a controller — so here **`EventIngestionService` owns the DB transaction**
for persisting one message (the consumer is the entry point in place of a controller).

## Error handling

- Validation errors → dead-letter immediately.
- Transient processing errors (DB/Redis) → retried with backoff, then dead-lettered.
- All handled in [kafka-resilience](./kafka-resilience.md); this doc only defines *where* in
  the flow each failure is caught.

## Standards compliance

zod boundary validation; enums via shared contracts; thin orchestration in a service (no
logic in the consumer transport); Nest `Logger`; idempotent, typed pipeline.

## Out of scope (covered by siblings)

- Redis key design, counters, service-status derivation → [live-state-and-counters](./live-state-and-counters.md)
- Postgres entity, repository, filtering/search → [event-history-and-querying](./event-history-and-querying.md)
- Consumer group, retry/backoff, dead-letter topic → [kafka-resilience](./kafka-resilience.md)
- WebSocket push → [realtime-updates](./realtime-updates.md)
