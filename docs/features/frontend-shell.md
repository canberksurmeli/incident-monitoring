# Frontend shell (app foundation)

> **Status:** documented — planned.
> **App:** `apps/frontend`.
> **Key files (planned):** `vite.config.ts`, `tailwind.config.ts`, `src/main.tsx`,
> `src/app.tsx`, `src/router.tsx`, `src/lib/api-client.ts`, `src/lib/query-client.ts`,
> `src/auth/*`, `src/realtime/use-realtime.ts`, `src/layout/*`.

The shared foundation the three page docs build on: stack, design tokens, data layer, auth
gating, and the real-time client. Page-specific behaviour lives in
[dashboard-page](./dashboard-page.md), [events-page](./events-page.md), and
[service-status-page](./service-status-page.md).

## Stack

- **Vite + React + TypeScript**.
- **Tailwind CSS** for styling, with the design tokens below.
- **React Query** for server state; **socket.io-client** for live deltas.
- **React Router** for routing; **hand-rolled SVG/CSS** charts (no charting library).

## Design tokens (from the mockup)

The dark theme and semantic colors come from `docs/design/dashboard.html`, lifted into the
Tailwind theme so components reference semantic names, not hex literals:

| Token | Value | Use |
| --- | --- | --- |
| `bg` / `surface` / `elevated` | `#111318` / `#181b22` / `#1e2230` | page / card / raised |
| `text` / `muted` | `#e8eaf0` / `#8b90a0` | text |
| `primary` | `#4f7cff` | accents, links |
| severity `critical/major/warning/info` | `#ff4d6a` / `#ff9b3d` / `#ffd60a` / `#38d9a9` | severity |
| status `open/ack/resolved` | `#ff4d6a` / `#ff9b3d` / `#38d9a9` | status |

## Data layer

- A typed **`api-client`** wraps fetch: attaches the `Bearer` token, and **parses responses
  with the shared zod schemas** so the UI is type-safe end to end.
- **React Query** hooks per resource (`useEvents`, `useEvent`, `useSummary`, `useServices`)
  own caching, loading/error states, and refetching.

## Real-time integration

- `use-realtime` opens the socket.io connection (token in the handshake `auth`).
- Incoming messages update the **React Query cache** directly:
  `EVENT_CREATED`/`EVENT_UPDATED` patch event lists/details; `SUMMARY_UPDATED` replaces the
  summary.
- On **connect/reconnect**, it invalidates queries so the authoritative **REST snapshot** is
  refetched, then live deltas apply on top. A connection indicator shows online/offline.

## Auth & routing

- All data requires login (per [auth-and-rbac](./auth-and-rbac.md)). A `/login` route obtains
  the JWT; all other routes are **protected** and redirect to login when unauthenticated.
- The token is held in memory and persisted (localStorage) so a refresh keeps the session;
  attached to both REST and the WS handshake.
- **Role-aware UI:** `VIEWER` sees read-only views; the status-update action is shown/enabled
  only for `ADMIN`.

## Layout

- Sidebar navigation (Dashboard / Events / Services) + top bar with the connection indicator
  and current user — mirroring the mockup's `sidebar-nav` / `page` structure.
- Shared loading / empty / error states used by all pages.

## Design decisions

- Tailwind tokens mirror the mockup so the design is reused without copying its HTML.
- React Query is the single server-state cache; WS messages mutate that cache (no parallel
  store) — REST stays the source of truth on (re)connect.
- Responses validated with shared zod schemas at the client boundary too.

## Standards compliance

Shared contracts for all API/WS types; no magic color strings (semantic tokens); typed,
boundary-validated client; clear separation of data layer / UI.
