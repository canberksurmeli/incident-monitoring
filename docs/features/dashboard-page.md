# Dashboard page

> **Status:** documented — planned.
> **App:** `apps/frontend`.
> **Key files (planned):** `pages/dashboard/*` (cards, charts, recent list).
> Builds on [frontend-shell](./frontend-shell.md).

The landing page (§4.4): headline counts, distribution charts, a service-health summary, and a
live recent-events feed.

## Data

- `useSummary()` → `DashboardSummary` (cards, charts, service summary).
- `useEvents({ pageSize: N })` → newest-first recent events for the feed.

## Sections

- **Summary cards:** Total Events, Open Events, Critical Events (from the summary).
- **Severity distribution chart:** hand-rolled SVG/CSS bars, from `bySeverity`, colored with the
  severity tokens (CRITICAL/MAJOR/WARNING/INFO).
- **Status breakdown chart:** from `byStatus` (mirrors the mockup's "Status Breakdown").
- **Service health summary:** the `services[]` (`ServiceSummary`) as compact rows/badges,
  status-colored; links into the [service-status-page](./service-status-page.md).
- **Recent events:** latest N events (id, service, severity, status, time); a row opens the
  shared event-detail modal from [events-page](./events-page.md).

## Real-time

- `SUMMARY_UPDATED` refreshes the cards, charts, and service summary.
- `EVENT_CREATED` prepends to the recent feed (trimmed to N).

## States

Loading skeletons for cards/charts; an empty state ("no events yet") before any data.

## Design decisions

- Charts are driven by the summary counters (no client-side aggregation).
- The recent feed reuses the events query and the shared detail modal (no duplication).

## Standards compliance

Typed data from shared contracts; semantic color tokens; React Query + WS deltas; reused
detail modal.
