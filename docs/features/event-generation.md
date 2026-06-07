# Event generation (producer)

> **Status:** documented — implementing next.
> **App:** `apps/producer`.
> **Key files (planned):** `events/event-generator.service.ts`, `events/event-pools.ts`,
> `kafka/kafka-producer.service.ts`, `producer/producer.service.ts`,
> `producer/producer.controller.ts`, `producer/producer.module.ts`.

This document defines the producer **before implementation**: its behaviour, HTTP control
surface, file layout, and the responsibility of each piece — so implementation is a
mechanical pass.

## Purpose

The producer publishes synthetic incident events to Kafka — manually or on an interval — to
drive the rest of the system and to demo it live. Every event matches the canonical
`IncidentEventSchema` from `@incident/shared`.

## Behaviour

- **Manual:** publish a single event, or `N` events, on demand.
- **Automatic:** start/stop an interval that publishes at a configurable rate. Manual
  start/stop only — the container does **not** auto-start on boot; it idles until
  `POST /auto/start`.
- **Validate before publish:** each generated event is parsed with `IncidentEventSchema`
  before being sent (dogfoods the shared schema; a generator bug fails loudly).

## Control API (HTTP)

| Method | Path          | Body                      | Description                                  |
| ------ | ------------- | ------------------------- | -------------------------------------------- |
| POST   | `/publish`    | `{ "count"?: number }`    | Publish 1 (or `count`) events immediately.   |
| PUT    | `/auto`       | `{ "running": boolean, "intervalMs"?: number }` | Desired-state of auto publishing: `running:true` starts/restarts (interval defaults to config), `running:false` stops. |
| GET    | `/status`     | —                         | `{ running, intervalMs, publishedCount }`.   |
| GET    | `/health`     | —                         | `{ status: "ok" }` (already implemented).    |

## File layout

```
apps/producer/src/
├── main.ts                         # bootstrap                              (done, 2a)
├── app.module.ts                   # wires modules                          (extend)
├── config/
│   ├── config.schema.ts            # env via zod                            (done, 2a)
│   └── config.module.ts            # APP_CONFIG provider                    (done, 2a)
├── health/
│   └── health.controller.ts        # GET /health                           (done, 2a)
├── events/
│   ├── event-pools.ts              # local constants: sources, services, message templates
│   └── event-generator.service.ts  # build + validate a random IncidentEvent
├── kafka/
│   └── kafka-producer.service.ts   # kafkajs Producer lifecycle + publish()
└── producer/
    ├── producer.module.ts          # router: wires controller + services
    ├── producer.controller.ts      # thin HTTP controller; zod-validates bodies
    └── producer.service.ts         # orchestrates generate→publish; interval + counters
```

## Steps (implementation order)

1. **`events/event-pools.ts`** — local `readonly` constants (per the type-placement rule,
   these belong to the producer, not `@incident/shared`):
   - `SOURCES` (e.g. `ATS`, `SCADA`, `NMS`), `SERVICES` (e.g. `route-service`,
     `signal-service`, `power-service`), and `MESSAGE_TEMPLATES`.

2. **`events/event-generator.service.ts`** — `EventGeneratorService.generate(): IncidentEvent`:
   - severity/status from `Object.values(Severity)` / `Object.values(IncidentStatus)`
     (enum is the single source of truth);
   - `source`/`service` picked from the pools; `message` from a template;
   - `eventId` from an in-memory incrementing counter (`EVT-10001`, `EVT-10002`, …);
   - `timestamp` = current time as ISO 8601;
   - returns `IncidentEventSchema.parse(candidate)` so an invalid event throws.

3. **`kafka/kafka-producer.service.ts`** — `KafkaProducerService`:
   - builds a `kafkajs` client + producer from `APP_CONFIG`
     (`KAFKA_BROKERS`, `KAFKA_CLIENT_ID`);
   - `OnModuleInit` → `producer.connect()`; `OnModuleDestroy` → `producer.disconnect()`;
   - `publish(event: IncidentEvent)` → send to `KAFKA_TOPIC`, keyed by `eventId`.

4. **`producer/producer.service.ts`** — orchestration + state:
   - `publishOnce(count)` → generate + publish `count` events;
   - `setAuto({ running, intervalMs })` → desired-state: when `running` is `true`, start or
     restart the single interval timer at `intervalMs`; when `false`, stop it;
   - `getStatus()` → `{ running, intervalMs, publishedCount }`;
   - holds the interval handle and `publishedCount`; logs via Nest `Logger`.

5. **`producer/producer.controller.ts`** — thin controller:
   - request-body zod schemas (`PublishBodySchema`, `AutoStateSchema`) validated at the
     boundary; on parse the handler just calls `producer.service` and returns the result.

6. **`producer/producer.module.ts`** — wires the controller and the three services; imported
   by `app.module.ts`.

## Request validation (zod, boundary)

- `PublishBodySchema`: `{ count?: number }` — positive integer, default `1`.
- `AutoStateSchema`: `{ running: boolean, intervalMs?: number }` — `intervalMs` a positive
  integer, default `config.DEFAULT_INTERVAL_MS` (used when `running` is `true`).

## Design decisions

- **In-memory sequential `eventId`** (resets on restart) — acceptable for a demo producer.
- **`PUT /auto` is desired-state (RESTful).** `running:true` starts or restarts the single
  interval timer at `intervalMs`; `running:false` stops it. Only one timer is kept, so there
  are never overlapping intervals.
- **No auto-start on boot** (per decision) — demo control stays explicit.
- **Pools are producer-local** (type-placement rule); the shared package stays minimal.
- **Validate-before-publish** dogfoods `@incident/shared`.

## Standards compliance

zod boundary validation (HTTP bodies + env); enums referenced via `Object.values`; thin
controller with logic in the service; Nest `Logger` (no `console`); `readonly` constants.

## Containerization

The producer ships with a `Dockerfile` and a `.dockerignore` from the start and runs as a
service in the root `docker-compose.yml` alongside Kafka, so the whole system is testable
with `docker compose up`. In-container it reaches Kafka at `kafka:9092` (overriding the
host default in `.env.example`). See [Docker Compose](../operations/docker-compose.md).

## Out of scope (later steps)

- Tests — covered in the testing step.
