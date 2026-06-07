# Event history & querying (PostgreSQL)

> **Status:** documented — planned.
> **App:** `apps/backend`.
> **Key files (planned):** `events/event.entity.ts`, `events/event.repository.ts`,
> `migrations/*`.

PostgreSQL is the **source of truth** for events: durable history, the target of the
idempotent upsert from ingestion, and the backing store for the filtered/searchable
`GET /api/events` endpoint and for rebuilding Redis state.

## Entity (`events` table)

| Column | Type | Notes |
| --- | --- | --- |
| `eventId` | `varchar` PK | natural key; upsert target |
| `source` | `varchar` | indexed (filter) |
| `service` | `varchar` | indexed (filter) |
| `severity` | `varchar` | indexed (filter); values = `Severity` enum |
| `status` | `varchar` | indexed (filter); values = `IncidentStatus` enum |
| `message` | `text` | searched |
| `timestamp` | `timestamptz` | indexed (ordering); the event's own time |
| `createdAt` | `timestamptz` | row insert time (TypeORM) |
| `updatedAt` | `timestamptz` | row update time (TypeORM) |

- **`eventId` as the primary key** (natural key) — makes the ingestion upsert a simple
  `ON CONFLICT (eventId)`.
- Enum columns stored as `varchar` (not a Postgres `enum` type) so the shared `Severity` /
  `IncidentStatus` enums stay the single source of truth and migrations don't fight enum
  changes; values are already validated at the boundary by zod.
- Single-column indexes on the filterable/orderable columns are sufficient at this scale.

## Data model: one mutable row per `eventId`

Each `eventId` is one incident = **one row**. Kafka ingestion upserts it; a status change
(`PUT .../status`) updates the `status` column **in place**. We do **not** append a new row
per status change, so the table grows with the number of incidents, not with every update.

Reading the latest status is therefore cheap — no windowing:

- a single incident → read its `status` column (`findById`).
- a service's latest (status / severity / time) and open counts → served from Redis live
  state (`service:{name}`), not a table scan; Redis is rebuilt from Postgres by selecting the
  most recent row per service.

**Trade-off:** in-place update keeps it simple but does not retain a status-transition
history. A `status_history` / audit table (or event sourcing) is a noted optional improvement.

## Repository

`EventRepository` is the data-access layer (TypeORM). Responsibilities:

- **`insert(event)`** — create by `eventId` with `ON CONFLICT (eventId) DO NOTHING`
  (idempotent; returns whether a row was newly inserted, so ingestion counters increment only
  on real inserts). The Kafka payload is immutable; a re-delivered duplicate never clobbers an
  API-applied `status`.
- **`updateStatus(eventId, status)`** — the in-place status change for `PUT .../status`;
  returns the previous and new status so counters can move between buckets
  (see [status-update-flow](./status-update-flow.md)).
- **`findById(eventId)`** — event detail (`GET /api/events/{eventId}`).
- **`findMany(query)`** — filtered, searched, paginated list (below).
- **Aggregates** — counts by `severity` / `status` and per-service rollups, used to rebuild
  Redis counters/state (the live-state recovery path).

## Filtering & search (`GET /api/events`)

Driven by `EventsQuery` from [shared-contracts](./shared-contracts.md):

- `severity`, `status`, `source`, `service` → equality `WHERE` clauses, combined with **AND**;
  each is optional.
- `search` → `ILIKE` over `message` and `eventId`.
- `page` / `pageSize` → `LIMIT`/`OFFSET`; the response also returns `total` (filtered count).
- `sort` → ordering, default `timestamp DESC` (newest first).

Returns `EventsListResponse` (`{ items, total, page, pageSize }`).

## Migrations

TypeORM **migrations** (not `synchronize`) so the schema is explicit and reproducible — an
initial migration creates the table and indexes. (Senior signal: reproducible schema.)

## Design decisions

- Natural PK on `eventId`; enum columns as `varchar`; explicit indexes for filters + ordering.
- **Status ownership:** Kafka *creates* an incident; the **API owns `status`** thereafter.
  Ingestion is insert-only (`DO NOTHING` on conflict), so a re-delivered event cannot revert a
  status the API changed.
- Postgres is authoritative; Redis is derived from it (see
  [live-state-and-counters](./live-state-and-counters.md)).
- `ILIKE` search is fine at this scale; full-text / trigram indexing is a noted future
  improvement.

## Standards compliance

Service/repository separation (repository owns data access); typed query from shared
contracts; parameterized queries (no string concatenation); migrations for reproducibility.
