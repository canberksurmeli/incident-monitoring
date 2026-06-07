# Status update flow

> **Status:** documented — planned.
> **App:** `apps/backend`.
> **Key files (planned):** `events/events.controller.ts` (PUT handler + transaction),
> `events/events.service.ts` (orchestration), `events/event.repository.ts` (`updateStatus`),
> plus the Redis live-state service and the realtime gateway.

`PUT /api/events/:eventId/status` changes an incident's lifecycle status and reflects the
change everywhere: Postgres (source of truth), Redis counters/state, and the dashboard
(real-time). This is the one write-path that originates from the API rather than Kafka.

## Request

- Path: `eventId`. Body: `UpdateStatusBody` (`{ status: IncidentStatus }`) from
  [shared-contracts](./shared-contracts.md), validated at the boundary.

## Flow

```
PUT /api/events/:eventId/status
1. validate body + param (zod)
2. controller opens a DB transaction
3.   load event (findById) ── not found ──▶ 404
4.   if status unchanged ─────────────────▶ no-op (return current)
5.   updateStatus(eventId, status)  → { previousStatus, newStatus }
6. commit
7. update Redis (post-commit): move status counters, recompute the service's health
8. invalidate cache:summary
9. emit EVENT_UPDATED (+ debounced SUMMARY_UPDATED)
10. return the updated IncidentEvent
```

## Transaction boundary

This flow **is** HTTP-driven, so it follows the standard: the **controller owns the DB
transaction** (steps 2–6), passing the transaction handle down. Redis and realtime happen
**after commit** (step 7+) — Redis is a derived cache, so we never adjust it (or notify
clients) for a change that might roll back. A Redis failure here is logged and self-heals via
rebuild; the source-of-truth change is already committed.

## Counter & state effects

- Move the status counters: `DECR status:{previous}:count`, `INCR status:{new}:count`.
- Recompute the service's live health: the change can alter `openIncidentCount` and therefore
  `ServiceStatus` (e.g. resolving the last open `CRITICAL` flips `DOWN → HEALTHY`). Update the
  `service:{name}` hash via `deriveServiceStatus` (see
  [live-state-and-counters](./live-state-and-counters.md)).
- `totalEvents` and severity counts are unaffected (status change only).

## Edge cases

- **Unknown `eventId`** → `404`.
- **Same status** → no-op: no counter movement, return the current event (idempotent).
- **Transitions** are unrestricted (any `OPEN`/`ACKNOWLEDGED`/`RESOLVED` → any). Enforcing a
  lifecycle (e.g. no `RESOLVED → OPEN`) is a noted optional refinement.

## Standards compliance

Thin controller owning the transaction; boundary validation; service orchestrates DB → Redis →
realtime; counters adjusted only on real change; typed response from shared contracts.

## Related

- Counter/derivation rules → [live-state-and-counters](./live-state-and-counters.md)
- Endpoint catalog & error format → [api-reference](./api-reference.md)
- Push semantics → [realtime-updates](./realtime-updates.md)
