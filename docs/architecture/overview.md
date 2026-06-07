# Architecture

This document describes the overall design of the incident monitoring platform and
links to per-feature documentation. It is the entry point for understanding the system:
start here, then follow the feature & flow documentation links below for implementation
detail.

## Source material

The given inputs for this assignment (reference only — we author our own docs and code
from them):

- [Assignment brief](../assignment.md) — the full task specification.
- [`design/dashboard.html`](../design/dashboard.html) — a static design mockup. We reuse the
  **visual design only** (dark theme; severity-colored accents — red `CRITICAL`, orange
  `MAJOR`, yellow `WARNING`, green healthy/resolved, blue primary) and rebuild it in React in
  the frontend step. We do **not** use this HTML directly.

## Business context

An operations center receives a continuous stream of event, log, and incident messages
from multiple services. The platform must:

- ingest these events through Kafka,
- validate and process them in the backend,
- maintain the latest service health state and aggregated counters in Redis,
- persist event history for querying and filtering,
- expose REST APIs and push real-time updates to a dashboard,
- and let users review and update incident statuses.

## Event flow

```mermaid
flowchart LR
  P[Event Producer<br/>apps/producer] -->|JSON events| K((Kafka))
  K -->|consume + zod-validate| B[Backend<br/>apps/backend]
  B -->|invalid / poison| DLQ((incident-events.dlq))
  B --> R[(Redis<br/>live state + counters)]
  B --> PG[(PostgreSQL<br/>event history)]
  B -->|REST + WebSocket| F[React Dashboard<br/>apps/frontend]
  R --> B
  PG --> B
```

The same flow as an ASCII sketch:

```
┌────────────────┐     ┌─────────┐     ┌──────────────────────────┐
│ Event Producer │     │         │     │ Backend                  │
│ apps/producer  │ ──▶ │  Kafka  │ ──▶ │ Consumer / Processor     │
│                │     │         │     │ apps/backend             │
└────────────────┘     └─────────┘     └────────────┬─────────────┘
                                                     │
                          ┌──────────────────────────┼──────────────────────────┐
                          ▼                           ▼                          ▼
                   ┌─────────────┐           ┌─────────────────┐        ┌─────────────────┐
                   │ Redis       │           │ PostgreSQL      │        │ REST + WebSocket │
                   │ live state, │           │ event history   │        │ API              │
                   │ counters    │           │ (TypeORM)       │        │                  │
                   └─────────────┘           └─────────────────┘        └────────┬────────┘
                                                                                 │
                                                                                 ▼
                                                                        ┌─────────────────┐
                                                                        │ React Dashboard │
                                                                        │ apps/frontend   │
                                                                        └─────────────────┘
```

## Components

For a full module-by-module catalog (every NestJS module, frontend area, and shared schema and
what it does), see [modules](./modules.md).

| Component        | Location         | Responsibility                                                                 |
| ---------------- | ---------------- | ------------------------------------------------------------------------------ |
| Event Producer   | `apps/producer`  | Publishes JSON incident events to Kafka, manually or on a configurable interval. |
| Backend          | `apps/backend`   | Consumes events, validates them, updates Redis state/counters, persists history, exposes REST + WebSocket APIs. |
| Shared schema    | `packages/shared`| Single source of truth for the event model (zod schema + types) used by all apps. |
| Frontend         | `apps/frontend`  | React dashboard: summary, event list with filters, service status, real-time updates. |

## Technology decisions

| Decision            | Choice                | Rationale                                                                 |
| ------------------- | --------------------- | ------------------------------------------------------------------------- |
| Repository layout   | Monorepo (pnpm)       | Producer, backend, and frontend share one event model; one clone, one `docker compose up`. |
| Backend framework   | NestJS                | Clean, layered architecture; strong module/DI structure for maintainability. |
| Validation          | zod (shared package)  | One schema validates Kafka messages and API payloads, and derives TypeScript types. |
| Messaging client    | kafkajs (raw)         | Full control over consumer groups, retry/backoff, and dead-letter handling. |
| State / cache       | Redis                 | Fast current-state lookups and atomic aggregated counters.                |
| Persistence         | PostgreSQL + TypeORM  | Durable, queryable event history; TypeORM gives a natural repository layer. |
| Real-time           | WebSocket             | Push new events and summary changes to the dashboard instantly.           |
| Frontend            | React + Vite + TS     | Fast dev experience; React Query for server state, hand-rolled SVG charts. |

## Data model

The canonical event schema is fixed and defined once in `packages/shared`:

| Field       | Type / values                              |
| ----------- | ------------------------------------------ |
| `eventId`   | string (e.g. `EVT-10001`)                  |
| `source`    | string (e.g. `ATS`)                        |
| `service`   | string (e.g. `route-service`)              |
| `severity`  | `INFO` \| `WARNING` \| `MAJOR` \| `CRITICAL` |
| `message`   | string                                     |
| `status`    | `OPEN` \| `ACKNOWLEDGED` \| `RESOLVED`     |
| `timestamp` | ISO 8601 datetime                          |

See [Foundation: monorepo & shared schema](../features/foundation.md) for the zod implementation.

## Conventions

Cross-cutting rules that apply to every package (how we write code, regardless of
feature):

- [Coding standards](../standards/coding-standards.md) — TypeScript, validation, and style rules.

## Operations

How the system is built, run, shipped, and deployed:

- [Docker Compose](../operations/docker-compose.md) — local containerized stack. Every app is
  containerized from day one, so `docker compose up` runs the whole current system.
- [CI pipeline](../operations/ci.md) — GitHub Actions: format/lint, build, test, image build.
- [Kubernetes](../operations/kubernetes.md) — raw manifests for the apps (bonus).
- [Delivery](../operations/delivery.md) — README, diagram, demo, known limitations, acceptance.

## Feature & flow documentation

Each document describes a **single feature or flow** — what it does, where it lives, and
the decisions behind it. Docs are scoped to a specific behaviour (e.g. "status update
flow"), not to a whole component, so a reader can jump straight to the part they care
about. They are added as each feature is implemented.

| Document | Scope | Status |
| --- | --- | --- |
| [Foundation: monorepo & shared schema](../features/foundation.md) | Repo skeleton, workspaces, shared event model | **implemented** |
| [Shared contracts](../features/shared-contracts.md) | `@incident/shared`: ServiceStatus enum, API & WebSocket schemas | _documented_ |
| [Event generation (producer)](../features/event-generation.md) | Producer: manual trigger + interval-based publishing to Kafka | _documented_ |
| [Event ingestion](../features/event-ingestion.md) | Consume → zod-validate → persist → update live state (core flow) | _documented_ |
| [Live state & counters](../features/live-state-and-counters.md) | Redis: service status derivation, severity/status counters, recent events | _documented_ |
| [Event history & querying](../features/event-history-and-querying.md) | PostgreSQL persistence + filtering/search | _documented_ |
| [Dashboard summary](../features/dashboard-summary.md) | Aggregated summary (totals, open, critical, service statuses) | _documented_ |
| [Status update flow](../features/status-update-flow.md) | `PUT` status → DB + Redis counters + push, end to end | _documented_ |
| [Real-time updates](../features/realtime-updates.md) | WebSocket push on new event / summary change, reconnect handling | _documented_ |
| [Kafka resilience](../features/kafka-resilience.md) | Consumer retry + backoff + dead-letter topic | _documented_ |
| [Auth & RBAC](../features/auth-and-rbac.md) | JWT auth + role-based access (admin / viewer) | _documented_ |
| [AI assistant](../features/ai-assistant.md) | Natural-language assistant over events/summary | _documented_ |
| [Observability](../features/observability.md) | Structured logging + tracing | _documented_ |
| [Frontend shell](../features/frontend-shell.md) | App foundation: stack, design tokens, data layer, auth, realtime client | _documented_ |
| [Dashboard page](../features/dashboard-page.md) | Dashboard page: summary cards, severity chart, recent events | _documented_ |
| [Events page](../features/events-page.md) | Events page: table, filters, search, detail modal, status update | _documented_ |
| [Service Status page](../features/service-status-page.md) | Service Status page: per-service health cards | _documented_ |
| [REST API reference](../features/api-reference.md) | REST endpoint reference (complemented by Swagger) | _documented_ |
