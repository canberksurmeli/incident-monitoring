# REST API reference

> **Status:** documented — planned.
> **App:** `apps/backend`.
> **Key files (planned):** `events/events.controller.ts`, `dashboard/dashboard.controller.ts`,
> `common/zod-validation.pipe.ts`, `common/http-exception.filter.ts`, Swagger setup in
> `main.ts`.

The backend exposes the four required endpoints under a global `/api` prefix. Request and
response shapes are the zod contracts from [shared-contracts](./shared-contracts.md), so the
API, validation, and the frontend all use one definition.

## Endpoints

| Method | Path | Input | Response | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/events` | `EventsQuery` (query) | `EventsListResponse` | filters + search + pagination + sort |
| `GET` | `/api/events/:eventId` | path param | `IncidentEvent` | `404` if not found |
| `GET` | `/api/dashboard/summary` | — | `DashboardSummary` | see [dashboard-summary](./dashboard-summary.md) |
| `GET` | `/api/services` | — | `ServiceHealth[]` | per-service full health (Service Status page) |
| `PUT` | `/api/events/:eventId/status` | `UpdateStatusBody` (body) | `IncidentEvent` (updated) | see [status-update-flow](./status-update-flow.md) |

The first four are the assignment's required endpoints; `GET /api/services` is an addition
that powers the Service Status page (full `ServiceHealth`, vs the lighter `ServiceSummary` in
the summary).

Example:

```
GET /api/events?severity=CRITICAL&status=OPEN&source=ATS&page=1&pageSize=50
```

## Validation (boundary)

Query, params, and body are validated with the shared zod schemas via a `ZodValidationPipe`.
Invalid input → `400` with the error envelope below. Controllers stay thin: validate → call
the service → return the typed result.

## Error format

A global exception filter returns a consistent envelope:

```jsonc
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "severity: invalid enum value",
  "details": [ /* zod issues, when applicable */ ]
}
```

Status codes: `200` ok, `400` validation, `404` unknown `eventId`, `500` unexpected.

## OpenAPI / Swagger

Since validation uses zod (not class-validator), Swagger is generated from the zod schemas
with **`nestjs-zod`** (`createZodDto` + `patchNestjsSwagger`). Swagger UI is served at
`/api/docs`. One source of truth (the zod schema) drives validation, the TypeScript type, and
the OpenAPI doc.

## Design decisions

- **Global `/api` prefix**; the producer's control API is a separate service, unaffected.
- **Response models from shared contracts** (DRY) rather than ad-hoc per-controller types.
- **`nestjs-zod`** bridges zod → OpenAPI so we keep zod and still get Swagger (+3 bonus).
- **One global error envelope** via an exception filter for consistent client handling.
- **CORS** is enabled for the frontend origin (configurable via env) so the browser can call
  the REST API; the WebSocket gateway is configured the same way (see
  [realtime-updates](./realtime-updates.md)).

## Standards compliance

Thin controllers; boundary validation with zod; typed responses from shared contracts;
documented (Swagger); consistent error handling.
