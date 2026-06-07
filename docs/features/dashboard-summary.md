# Dashboard summary

> **Status:** documented — planned.
> **App:** `apps/backend`.
> **Key files (planned):** `dashboard/dashboard.controller.ts`, `dashboard/dashboard.service.ts`.

`GET /api/dashboard/summary` returns the aggregated `DashboardSummary` the dashboard page
shows: totals plus a per-service health roll-up. It reads from the Redis live state (fast),
falling back to a Postgres rebuild per the hybrid strategy.

## Response

`DashboardSummary` from [shared-contracts](./shared-contracts.md):

```jsonc
{
  "totalEvents": 1250,
  "openEvents": 42,
  "criticalEvents": 8,
  "services": [
    { "name": "route-service", "status": "DEGRADED", "lastEventTime": "2026-06-01T10:15:00Z" }
  ]
}
```

`services[]` are `ServiceSummary` (the 3-field subset); the full `ServiceHealth` is the
service-status page's concern.

## Computation

From Redis live state ([live-state-and-counters](./live-state-and-counters.md)):

- `totalEvents` ← `events:total`
- `openEvents` ← `status:OPEN:count`
- `criticalEvents` ← `severity:CRITICAL:count`
- `bySeverity` ← `severity:{SEVERITY}:count` for each severity (severity-distribution chart)
- `byStatus` ← `status:{STATUS}:count` for each status (status-breakdown chart)
- `services` ← enumerate the `services` SET, read each `service:{name}` HASH, project to
  `ServiceSummary` (`name`, `status`, `lastEventTime`).

If the live state is missing (cold cache / inconsistency), it is rebuilt from Postgres first
(hybrid recovery path), then the summary is assembled.

## Caching

The assembled summary is cached at `cache:summary` with a short **TTL** (e.g. 5s). Reads hit
the cache; on miss it is recomputed. This bounds load under dashboard polling while keeping
data fresh, and is the Redis expiration strategy in practice.

## Real-time

When live state changes, a `SUMMARY_UPDATED` message carrying the fresh `DashboardSummary` is
pushed over WebSocket — **debounced** so a burst of events does not flood clients (see
[realtime-updates](./realtime-updates.md)).

## Design decisions

- Served from Redis for O(1)-ish reads; Postgres only on rebuild.
- `criticalEvents` = events with severity `CRITICAL`; `openEvents` = status `OPEN` (the
  definitions fixed in live-state-and-counters).
- Lighter `ServiceSummary` in the list (DRY subset of `ServiceHealth`).

## Standards compliance

Thin controller → service; typed response from shared contracts; cache with TTL; graceful
fallback when Redis is cold.
