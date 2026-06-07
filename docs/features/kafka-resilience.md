# Kafka resilience (consumer group, retry, dead-letter)

> **Status:** documented — planned.
> **App:** `apps/backend`.
> **Key files (planned):** `kafka/kafka-consumer.service.ts` (consumer loop, retry, commit),
> `kafka/dead-letter.service.ts` (DLQ producer), `kafka/topics.ts` (topic constants/config).

This is the deep half of the ingestion guarantee from
[event-ingestion](./event-ingestion.md): how the consumer commits offsets, retries, and
quarantines bad messages so the pipeline is reliable and never silently loses data.

## Topics & config

| Topic | Purpose |
| --- | --- |
| `incident-events` | main event stream (consumed) |
| `incident-events.dlq` | dead-letter for poison/unprocessable messages |

Topic names, `groupId`, broker list, retry count, and backoff come from config (env + zod),
not hard-coded.

## Consumer group

The consumer joins a configured **`groupId`** (e.g. `incident-backend`). Kafka then assigns
partitions and tracks committed offsets per group, so the backend can scale to multiple
instances (partitions split across them) and resume from the last committed offset after a
restart. This is the unit of "where have we processed up to".

## Offset commit (delivery guarantee)

`autoCommit` is **disabled**; we commit explicitly so the offset advances only when a message
is **fully handled** — either processed successfully or quarantined to the DLQ:

- success → commit (move on);
- validation failure → DLQ, then commit (skip the bad message);
- transient failure exhausted → DLQ, then commit (don't block the partition);
- a crash before commit → the message is **re-delivered** on restart (no loss), and the
  idempotent upsert makes reprocessing safe.

## Failure classes & retry policy

- **Validation errors (bad payload)** — deterministic; retrying never helps. Route to the DLQ
  immediately.
- **Transient errors (DB/Redis unavailable, timeouts)** — retried in-process with
  **exponential backoff**, up to **N attempts** (config; e.g. 3). If still failing, route to
  the DLQ and commit so one poison/unhealthy message can't block the partition forever.

> Kafka does not track a per-message redelivery count, so the attempt count is **ours**,
> tracked within the handler.

## Dead-letter message

Each DLQ record wraps the original plus diagnostics, so it can be inspected and reprocessed:

```jsonc
{
  "originalTopic": "incident-events",
  "payload": { /* raw original message */ },
  "error": "validation: severity invalid",   // or the transient error
  "attempts": 3,
  "failedAt": "2026-06-06T10:15:00Z"
}
```

A small `DeadLetterService` (a kafkajs producer) publishes these to `incident-events.dlq`.

## Design decisions

- **In-process bounded retry → DLQ** (simple, fits this scope). Tiered **retry topics**
  (`...retry.5s`, `...retry.30s`) are a noted advanced alternative.
- **Manual offset commit** for an explicit at-least-once guarantee.
- DLQ records keep the original payload + reason + attempt count for reprocessing.

## Standards compliance

Config-driven topics/retry (no magic values); graceful error handling (consumer never dies on
a bad message); structured logs on retry/DLQ; consumer-group aware.

## Related

- Pipeline & where each failure is caught → [event-ingestion](./event-ingestion.md)
- Idempotent upsert that makes re-delivery safe → [event-history-and-querying](./event-history-and-querying.md)
