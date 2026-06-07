# Shared contracts (`@incident/shared`)

> **Status:** documented — to implement before the backend and frontend depend on it.
> **Package:** `packages/shared`.
> **Key files (planned):** `src/service.schema.ts`, `src/api.schema.ts`,
> `src/realtime.schema.ts` (alongside existing `src/event.schema.ts`), all re-exported from
> `src/index.ts`.

The backend and frontend must agree on identical shapes. Per the type-placement rule, every
contract used by more than one app is defined **once** here (a zod schema + its inferred
type), validated at boundaries, and imported everywhere. This document plans the additions
needed beyond the event schema.

## Already defined (foundation)

- `event.schema.ts` — `Severity`, `IncidentStatus` enums; `IncidentEventSchema` /
  `IncidentEvent`. See [foundation](./foundation.md).

## Planned additions

### `service.schema.ts` — service health

- **`ServiceStatus` enum:** `HEALTHY`, `DEGRADED`, `DOWN`.
  - This is a **derived** state (computed from a service's events), not part of the event
    payload. The derivation rules live in
    [live-state-and-counters](./live-state-and-counters.md); the shared package only owns the
    shape. Summary and the service-status page consume it.
- **`ServiceHealthSchema`** → `ServiceHealth` — full shape, used by the **Service Status page**:
  | Field | Type | Notes |
  | --- | --- | --- |
  | `name` | `string` | service name |
  | `status` | `ServiceStatus` | derived health |
  | `lastEventTime` | `string` (ISO 8601) | timestamp of the latest event |
  | `latestSeverity` | `Severity` | severity of the latest event |
  | `openIncidentCount` | `number` | open incidents for this service |
- **`ServiceSummarySchema`** → `ServiceSummary` — lighter shape returned in the dashboard
  summary's `services[]`, **derived** from `ServiceHealthSchema` so the two never drift:

  ```ts
  ServiceHealthSchema.pick({ name: true, status: true, lastEventTime: true })
  ```

### `api.schema.ts` — REST request/response contracts

- **`EventsQuerySchema`** (`GET /api/events` query): all filters optional, combined with AND.
  | Param | Type | Notes |
  | --- | --- | --- |
  | `severity` | `Severity?` | enum |
  | `status` | `IncidentStatus?` | enum |
  | `source` | `string?` | |
  | `service` | `string?` | |
  | `search` | `string?` | free-text over `message`/`eventId` |
  | `page` | `number?` | `z.coerce`, default `1` |
  | `pageSize` | `number?` | `z.coerce`, default `50` |
  | `sort` | `string?` | `field:dir`, default `timestamp:desc` (newest first) |
- **`EventsListResponseSchema`** → `{ items: IncidentEvent[]; total: number; page: number; pageSize: number }`.
- **`DashboardSummarySchema`** → `{ totalEvents: number; openEvents: number; criticalEvents: number; bySeverity: Record<Severity, number>; byStatus: Record<IncidentStatus, number>; services: ServiceSummary[] }`.
  - `bySeverity` / `byStatus` power the dashboard's severity-distribution and status-breakdown
    charts; they come straight from the Redis counters.
- **`ServicesResponseSchema`** → `ServiceHealth[]` (the `GET /api/services` response — full
  per-service health for the Service Status page).
- **`UpdateStatusBodySchema`** (`PUT /api/events/{eventId}/status` body) → `{ status: IncidentStatus }`.
- Event detail response is `IncidentEventSchema` (already defined).

### `realtime.schema.ts` — WebSocket messages

- **`RealtimeMessageType` enum:** `EVENT_CREATED`, `EVENT_UPDATED`, `SUMMARY_UPDATED`.
- **`RealtimeMessageSchema`** — discriminated union on `type`:
  - `{ type: EVENT_CREATED, payload: IncidentEvent }`
  - `{ type: EVENT_UPDATED, payload: IncidentEvent }`
  - `{ type: SUMMARY_UPDATED, payload: DashboardSummary }`

## Barrel

`src/index.ts` re-exports the event, service, api, and realtime schemas, so all apps import
from `@incident/shared` only.

## Design decisions

- **Enums for closed sets** (`ServiceStatus`, `RealtimeMessageType`), referenced as members.
- **Query params coerced** with `z.coerce` (strings → numbers) and validated at the
  controller boundary; all filters optional and combine with AND.
- **Pagination** (`page`/`pageSize` + `total`) for a production-minded list endpoint.
- **Default ordering** is newest-first by `timestamp`; `sort` (`field:dir`) overrides it.
- **`ServiceStatus` is derived state** — its computation lives in the backend
  (live-state-and-counters), not here; shared owns only the shape.
- **Two service shapes, one source.** The summary returns the lighter `ServiceSummary`
  (3 fields); the Service Status page returns the full `ServiceHealth` (5 fields).
  `ServiceSummary` is derived from `ServiceHealth` via `.pick()`, so each page gets exactly
  what it needs without type drift.

## Standards compliance

DRY shared types; enums (no magic strings); `z.infer` types from schemas; `readonly` shapes;
boundary validation.
