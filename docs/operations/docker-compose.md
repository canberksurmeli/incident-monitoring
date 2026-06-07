# Docker Compose (local stack)

> **Status:** in progress — services are added as each app is built.
> **Key files:** `docker-compose.yml` (repo root), `apps/*/Dockerfile`, `.env` / `.env.example`.

**Principle: everything is containerized from day one.** `docker compose up` brings up the
whole *current* system so it can be developed, tested, and demoed in containers — no app is
run only on the host. Each app gets its `Dockerfile` and a Compose service the moment it is
built, and this file grows step by step.

## Services (current + planned)

| Service    | Image / source                       | Host port | Purpose                          | Status      |
| ---------- | ------------------------------------ | --------- | -------------------------------- | ----------- |
| `kafka`    | `apache/kafka` (KRaft, single broker)| 9092      | message broker                   | now         |
| `kafka-ui` | `provectuslabs/kafka-ui`             | 8080      | inspect topics/messages (dev aid)| now         |
| `producer` | `apps/producer/Dockerfile`           | 3001      | event producer control API       | now         |
| `backend`  | `apps/backend/Dockerfile`            | 3000      | REST/WS API + Kafka consumer     | later       |
| `redis`    | `redis`                              | 6379      | live state / counters            | later       |
| `postgres` | `postgres`                           | 5432      | event history                    | later       |
| `frontend` | `apps/frontend/Dockerfile`           | 5173      | React dashboard                  | later       |

## Kafka (KRaft, single broker)

KRaft mode (no ZooKeeper) keeps the stack small. Two listeners:

- **internal** — advertised as `kafka:9092`; in-network services (producer, later the
  backend) connect here.
- **host** — advertised as `localhost:29092`; for tooling run on the host.

## Configuration

Config comes from a root `.env` (committed as `.env.example`). Compose injects broker
addresses, topic name, etc. into each service. In-container services use `kafka:9092`; the
producer's `.env.example` host default (`localhost:9092`) is overridden by Compose.

## Startup ordering & readiness

The backend depends on Kafka, Redis, and Postgres. Compose uses `depends_on` with
**healthchecks** so dependencies start first, and the apps also **retry their connections on
startup** (Kafka/Redis/Postgres for the backend, Kafka for the producer) so a briefly-not-ready
dependency does not crash them. This makes `docker compose up` reliable from a cold start.

## Running

```bash
docker compose up --build
```

Then drive the producer (e.g. `PUT /auto { "running": true }`) and watch messages arrive in
kafka-ui at <http://localhost:8080>.

## Notes

- Services are added incrementally; expect this table and `docker-compose.yml` to grow with
  each step (backend, redis, postgres, frontend).
- `kafka-ui` is a development convenience and can be removed for a leaner stack.
