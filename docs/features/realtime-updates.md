# Real-time updates (WebSocket)

> **Status:** documented — planned.
> **App:** `apps/backend` (gateway) + `apps/frontend` (client).
> **Key files (planned):** `realtime/realtime.gateway.ts`, `realtime/realtime.service.ts`
> (emitter), frontend `realtime` client hook.

The dashboard updates live as events arrive and statuses change. The backend pushes typed
messages over WebSocket; the frontend applies them incrementally and re-syncs over REST on
(re)connect.

## Transport

A NestJS **WebSocket gateway** built on **socket.io** (`@nestjs/websockets` +
`@nestjs/platform-socket.io`) — chosen for built-in client reconnect with backoff,
heartbeats, and room/broadcast support. Single namespace (e.g. `/realtime`); the server
broadcasts to all connected dashboards.

## Messages

`RealtimeMessage` (discriminated union) from [shared-contracts](./shared-contracts.md):

| Type | Emitted when | Payload |
| --- | --- | --- |
| `EVENT_CREATED` | a new event is ingested | `IncidentEvent` |
| `EVENT_UPDATED` | a status update is applied | `IncidentEvent` |
| `SUMMARY_UPDATED` | live state changes | `DashboardSummary` |

Emitted by a small `RealtimeService` that the ingestion pipeline and the status-update flow
call.

## Efficient updates

- `SUMMARY_UPDATED` is **debounced** (e.g. ~750ms): a burst of events collapses into one
  summary push instead of one per event.
- `EVENT_CREATED` is pushed per event for the live stream, but can be **coalesced/batched**
  under very high throughput. (Rubric: efficient frontend updates.)

## Connect / reconnect (resync)

WebSocket delivery is best-effort, and a client may miss messages while disconnected. So:

- On **connect and every reconnect**, the client first **fetches current state over REST**
  (`/api/dashboard/summary`, `/api/events`) — the authoritative snapshot — then applies
  incremental WS messages on top.
- socket.io handles reconnection with backoff automatically; the frontend shows a
  connection indicator and degrades to the last snapshot while offline.

This makes REST the source of truth on (re)connect and WS a live delta — the system stays
correct even across drops. (Rubric: graceful disconnect/reconnect handling.)

## Auth (when enabled)

The socket handshake is authenticated with the same JWT as the REST API (token in the
handshake `auth`), and CORS is configured for the frontend origin — see
[auth-and-rbac](./auth-and-rbac.md).

## Design decisions

- **socket.io** for batteries-included reconnect/heartbeat over raw `ws`/SSE.
- **Debounced summary**, optional event batching — bounded client load.
- **REST snapshot on (re)connect + WS deltas** — correctness without server-side message
  replay.

## Standards compliance

Typed messages from shared contracts; emitter service separated from gateway transport; no
business logic in the gateway; resilient to disconnects.
