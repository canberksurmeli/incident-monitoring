# Modules

A catalog of every module/area in the codebase and what it does. This is the structural map;
for the behaviour and decisions behind a feature, follow the links into the
[feature & flow docs](./overview.md#feature--flow-documentation).

The repo is a pnpm monorepo: shared contracts in `packages/`, runnable apps in `apps/`.

## `packages/shared` — contracts

One source of truth for cross-app types (zod schema + inferred type + enums). See
[shared-contracts](../features/shared-contracts.md).

| File | Responsibility |
| --- | --- |
| `event.schema.ts` | `IncidentEvent`, `Severity`, `IncidentStatus` |
| `service.schema.ts` | `ServiceStatus`, `ServiceHealth`, `ServiceSummary` (derived) |
| `api.schema.ts` | REST request/response: events query, list, summary, services, status update |
| `realtime.schema.ts` | WebSocket message union (`EVENT_CREATED` / `EVENT_UPDATED` / `SUMMARY_UPDATED`) |
| `auth.schema.ts` | `Role`, login request/response |
| `ai.schema.ts` | AI chat request/response |
| `index.ts` | barrel — apps import only from `@incident/shared` |

## `apps/producer` — event producer

Publishes synthetic events to Kafka, manually or on an interval. See
[event-generation](../features/event-generation.md).

| Module / file | Responsibility |
| --- | --- |
| `config/` | env loaded + validated with zod (`APP_CONFIG`) |
| `events/event-pools.ts` | local pools: sources, services, message templates |
| `events/event-generator.service.ts` | builds + validates a random `IncidentEvent` |
| `kafka/kafka-producer.service.ts` | kafkajs producer lifecycle + `publish()` |
| `producer/` | control API: `producer.controller` (thin, zod-validated), `producer.service` (publish/auto/status + timer), `producer.module` |
| `common/zod-exception.filter.ts` | maps zod errors → clean 400 |
| `health/health.controller.ts` | `GET /health` |
| `main.ts` | bootstrap (+ CORS for the demo control API) |

## `apps/backend` — API, consumer, state

NestJS, layered. `app.module` wires everything and registers a global `ZodValidationPipe`,
global `JwtAuthGuard` + `RolesGuard`, and the `CorrelationMiddleware` on all routes.

### Platform / cross-cutting

| Module | Responsibility |
| --- | --- |
| `config/` | env validated with zod; `APP_CONFIG` token |
| `observability/` | winston logger config, `AsyncLocalStorage` request context, Prometheus `/metrics` — see [observability](../features/observability.md) |
| `common/` | `CorrelationMiddleware` (request id + access log), `http-exception.filter` (global error envelope) |
| `redis/` | ioredis client + error handling (`RedisService`) |
| `database/` | TypeORM data source, `DatabaseModule`, migrations |
| `health/` | Terminus liveness/readiness (Postgres + Redis), `GET /api/health` |

### Domain

| Module | Responsibility |
| --- | --- |
| `events/events-data.module` | **data-only**: `EventEntity` + `EventRepository`, shared by API, state, and ingestion — see [event-history-and-querying](../features/event-history-and-querying.md) |
| `events/events.module` | REST events: `EventsController` + `EventsService` (list/detail/status update) — see [api-reference](../features/api-reference.md), [status-update-flow](../features/status-update-flow.md) |
| `state/` | `LiveStateService` (Redis state + counters), `redis-keys` (key builders), `service-status` (pure derivation) — see [live-state-and-counters](../features/live-state-and-counters.md) |
| `dashboard/` | `DashboardController` + `DashboardService` (aggregated summary) — see [dashboard-summary](../features/dashboard-summary.md) |
| `ingestion/` | `EventIngestionService` — the write-path pipeline (validate → insert → state → emit) — see [event-ingestion](../features/event-ingestion.md) |
| `kafka/kafka.module` | `KafkaConsumerService` — the consume loop feeding ingestion |
| `kafka/kafka-producer.module` | `DeadLetterService` — DLQ producer — see [kafka-resilience](../features/kafka-resilience.md) |
| `realtime/` | `RealtimeGateway` (socket.io) + `RealtimeService` (emitter) — see [realtime-updates](../features/realtime-updates.md) |
| `auth/` | `AuthModule` (controller/service/JWT strategy/guards/decorators/`user.entity`) + `TokenModule` (JWT signer shared by REST + WS) — see [auth-and-rbac](../features/auth-and-rbac.md) |
| `ai/` | `AiModule`: controller, service, `context-builder`, and providers (`anthropic`, `openai-compatible` for OpenAI/OpenRouter, `mock`) — see [ai-assistant](../features/ai-assistant.md) |

## `apps/frontend` — React dashboard

Vite + React + TS + Tailwind + React Query. See [frontend-shell](../features/frontend-shell.md)
and the page docs.

| Area | Responsibility |
| --- | --- |
| `main.tsx` / `app.tsx` | entry + providers; routes |
| `lib/` | `api-client` (typed fetch + zod parse + bearer), `query-client`, `token-store`, `config`, `format`, `urgency`, `export-csv` |
| `auth/` | `auth-context`, `use-auth`, `protected-route` (everything authenticated) |
| `realtime/` | `realtime-context`, `use-realtime` (socket.io → query cache, reconnect re-sync) |
| `theme/` | `theme-context`, `use-theme` (dark + light toggle) |
| `hooks/` | `use-events`, `use-dashboard`, `use-update-status`, `use-chat`, `use-producer` |
| `components/` | `layout/*` (app-layout, sidebar, topbar, connection-indicator), `badges`, `charts`, `metric-card`, `event-detail-modal`, `stream-item`, `states`, `toast`, `icons`, `assistant/assistant-widget` |
| `pages/` | `dashboard-page`, `events-page`, `services-page`, `login-page`, `settings-page` — see [dashboard-page](../features/dashboard-page.md), [events-page](../features/events-page.md), [service-status-page](../features/service-status-page.md) |

## Related

- System design & flow → [overview](./overview.md)
- How it runs → [docker-compose](../operations/docker-compose.md)
