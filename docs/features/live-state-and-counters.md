# Live state & counters (Redis)

> **Status:** documented — planned.
> **App:** `apps/backend`.
> **Key files (planned):** `redis/redis.service.ts` (client + error handling),
> `state/live-state.service.ts` (updates state + counters, builds summary),
> `state/service-status.ts` (pure derivation function).

Redis holds the **live, fast-read state** the dashboard needs: per-service health, aggregated
counters, and a recent-events list. Per the ingestion contract, **PostgreSQL is the source of
truth and Redis is a derived cache** that can be rebuilt.

## Key design

| Key | Type | Content | Serves |
| --- | --- | --- | --- |
| `service:{name}` | HASH | `{ status, lastEventTime, latestSeverity, openIncidentCount }` | service health (summary + service page) |
| `services` | SET | service names | enumerate services |
| `severity:{SEVERITY}:count` | string (int) | events per severity | `criticalEvents` |
| `status:{STATUS}:count` | string (int) | events per status | `openEvents` |
| `events:total` | string (int) | total events | `totalEvents` |
| `recent:events` | LIST (capped) | recent event JSON | dashboard recent-events list |
| `cache:summary` | string (JSON) + TTL | cached `DashboardSummary` | summary read cache |

A HASH per service keeps each service's fields together and updatable atomically; counter
keys follow the assignment's suggested `severity:CRITICAL:count` style.

## Counter strategy (decision)

Three options for keeping the aggregated counters:

- **A — Incremental (`INCR`/`DECR`).** Adjust counters as events arrive and statuses change.
  Fast O(1) reads. Risk: **drift** over time (a missed/failed update leaves Redis wrong).
- **B — Recompute from Postgres + cache.** Counters come from SQL `COUNT … GROUP BY`, cached
  in Redis with a short TTL. Always correct (no drift); costs a periodic aggregate query.
- **Hybrid (recommended).** Maintain incremental counters for fast reads **and** treat
  Postgres as the source of truth: **rebuild the counters/state from Postgres on startup and
  as the recovery path** (cache miss / detected inconsistency). Fast + self-healing, and it
  matches the "Redis is a rebuildable cache" model from ingestion.

> **Decided: Hybrid** — incremental counters for fast reads, rebuilt from Postgres on
> startup and as the recovery path (cache miss / detected inconsistency).

Incremental updates must be idempotent (the ingestion idempotency rule): only adjust counters
when a row is newly inserted, and on a status change move the count from the old to the new
`status` bucket.

## Service status derivation

`ServiceStatus` is computed from the service's **unresolved** incidents (status `OPEN` or
`ACKNOWLEDGED`). Rules (decided):

| Condition | `ServiceStatus` |
| --- | --- |
| any unresolved `CRITICAL` | `DOWN` |
| else any unresolved `MAJOR` or `WARNING` | `DEGRADED` |
| otherwise | `HEALTHY` |

Implemented as a pure function `deriveServiceStatus(...)` so it is unit-testable and reused by
both the live update and any rebuild.

## Counter definitions (summary fields)

- `totalEvents` = `events:total`.
- `openEvents` = `status:OPEN:count` (status exactly `OPEN`).
- `criticalEvents` = `severity:CRITICAL:count` (severity `CRITICAL`).
- `openIncidentCount` (per service) = unresolved incidents (`OPEN` + `ACKNOWLEDGED`).

> Note the distinction: `openEvents` is strictly `OPEN`, while a service's `openIncidentCount`
> (used for health) also includes `ACKNOWLEDGED` — acknowledged-but-unresolved still counts
> against health.

## Expiration & cleanup

- `recent:events` is **capped** with `LPUSH` + `LTRIM` to the last N (e.g. 50).
- `cache:summary` has a short **TTL** (e.g. 5s) — the expiration strategy for read caching.
- Service hashes and counters are live state (no TTL) but are **rebuilt from Postgres** on
  startup and recovery (the cleanup/self-heal path).

## Redis error handling

Redis is a cache, so failures degrade gracefully:

- **Read failure** → fall back to recomputing from Postgres (source of truth) for that
  response.
- **Write failure** → log and continue; the event is already persisted, and state is rebuilt
  on the next recovery/rebuild. No data loss.

## Standards compliance

Meaningful, namespaced keys; aggregated counters; expiration/cleanup; graceful Redis error
handling; pure, testable derivation; enums via shared contracts.
