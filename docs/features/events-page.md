# Events page

> **Status:** documented — planned.
> **App:** `apps/frontend`.
> **Key files (planned):** `pages/events/*` (filter bar, table, detail modal,
> status-update action). Builds on [frontend-shell](./frontend-shell.md).

The events explorer (§4.4): a filterable, searchable, paginated table with an event-detail
modal and the status-update action.

## Data

- `useEvents(query)` → `EventsListResponse` (`items`, `total`, `page`, `pageSize`). The
  `EventsQuery` (severity / status / source / service / search / page / pageSize / sort) from
  [shared-contracts](./shared-contracts.md) is the single query object.

## Filter bar

- **severity / status** → enum selects; **source / service** → select or text; **search** →
  debounced text over message/eventId.
- Filters, search, page, and sort are **synced to the URL query params** — shareable links and
  working back/forward.

## Table

- Columns: `eventId`, `source`, `service`, **severity** (colored badge), **status** (colored
  badge), `message`, `timestamp`.
- Pagination controls using `page` / `pageSize` / `total`; default sort `timestamp desc`.
- Row click → event-detail modal. Empty state: "No events match the current filters."

## Detail modal

- Shows the full event. For **`ADMIN`**, a **status-update** control (select →
  `useUpdateStatus` mutation → `PUT /api/events/:id/status`). On success the event/list cache
  is updated (and the backend also pushes `EVENT_UPDATED`). `VIEWER` sees it read-only.
- This modal is **shared** with the dashboard's recent feed.

## Real-time

- `EVENT_CREATED` → refresh/prepend within the current filter (respecting active filters).
- `EVENT_UPDATED` → patch the matching row and the open modal.

## Design decisions

- **URL-synced filters** for shareability and senior-grade UX; **debounced search** to avoid
  per-keystroke requests.
- Status update via a React Query **mutation** with cache update; role-gated to `ADMIN`.
- Reused **severity/status badge** component and the shared detail modal (no duplication).

## Standards compliance

Typed query/response from shared contracts; semantic color tokens; React Query mutation +
cache update; role-aware actions.
