# Authentication & RBAC

> **Status:** documented — planned.
> **App:** `apps/backend` (issue/verify) + `apps/frontend` (login, role-aware UI).
> **Key files (planned):** `auth/auth.module.ts`, `auth/auth.controller.ts`,
> `auth/auth.service.ts`, `auth/jwt.strategy.ts`, `auth/jwt-auth.guard.ts`,
> `auth/roles.guard.ts`, `auth/roles.decorator.ts`, `users/user.entity.ts` (+ seed).

JWT authentication with two roles. The `Role` enum is a shared contract (backend guards +
frontend UI use it), so it lives in [shared-contracts](./shared-contracts.md).

## Roles

| Role | Capabilities |
| --- | --- |
| `ADMIN` | everything, including write (`PUT .../status`) |
| `VIEWER` | read-only (dashboards, events, WS subscribe); cannot change status |

## Login

- `POST /api/auth/login` (`{ username, password }`) → `{ accessToken, user: { username, role } }`.
- `GET /api/auth/me` → current user (from the token).
- Passwords are **hashed** (bcrypt). Users are **seeded** (no self-registration) with
  documented demo credentials in the README, so the evaluator can log in immediately.

## Enforcement

- A `JwtAuthGuard` validates the `Authorization: Bearer <token>` header via a Passport JWT
  strategy (secret from env).
- A `RolesGuard` + `@Roles(Role.ADMIN)` decorator gates write endpoints.
- The WebSocket handshake is authenticated the same way (token in `auth`), see
  [realtime-updates](./realtime-updates.md).

## Access model (decided)

- **All `/api/*` endpoints require authentication.** Public exceptions: `POST /api/auth/login`,
  the health endpoint (for Compose healthchecks), and Swagger at `/api/docs`.
- **Reads require any valid token; writes additionally require `ADMIN`** (`@Roles(Role.ADMIN)`).
- The **WebSocket handshake also requires a valid token**; the frontend re-syncs over REST with
  the same token on (re)connect.
- **Users live in a Postgres `users` table** (bcrypt-hashed), seeded via migration/seed with a
  documented `ADMIN` and `VIEWER` account. Since data requires login, the README's demo
  credentials are essential and called out prominently.

## Design decisions

- Stateless **JWT** (access token; no refresh token in scope — noted as a possible extension).
- `Role` enum in shared contracts (no magic strings; frontend and backend agree).
- Seeded users with documented credentials for a frictionless demo.

## Standards compliance

Guards/strategy separated from controllers; secret via env (zod-validated); enum-based roles;
hashed passwords; typed login response from shared contracts.
