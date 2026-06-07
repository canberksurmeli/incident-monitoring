# Service Status page

> **Status:** documented — planned.
> **App:** `apps/frontend`.
> **Key files (planned):** `pages/services/*` (service card grid).
> Builds on [frontend-shell](./frontend-shell.md).

Per-service health (§4.4): current status, last event time, latest severity, and open incident
count for each service.

## Data

- `useServices()` → `ServiceHealth[]` from `GET /api/services`
  ([api-reference](./api-reference.md)) — the full 5-field shape.

## UI

- A **grid of service cards** (mirrors the mockup's `svc-grid`). Each card shows:
  - `name`,
  - **status** badge (HEALTHY / DEGRADED / DOWN, status-colored),
  - `latestSeverity` badge,
  - `lastEventTime` (relative + absolute),
  - `openIncidentCount`.
- Optional: order cards by severity of status (DOWN → DEGRADED → HEALTHY) so problems surface
  first. Empty state when no services have reported yet.

## Real-time

- On `EVENT_CREATED` / `EVENT_UPDATED` / `SUMMARY_UPDATED`, the services query is invalidated
  (or patched) so cards reflect the latest derived health without a manual refresh.

## States

Loading skeleton cards; empty state before any service has reported.

## Design decisions

- Card grid reusing the shared status/severity **badge** components and color tokens.
- Live via React Query invalidation on WS messages (no separate store).
- Status derivation is the backend's ([live-state-and-counters](./live-state-and-counters.md));
  the page only renders `ServiceHealth`.

## Standards compliance

Typed data from shared contracts; semantic color tokens; reused badge components; React Query
+ WS.
