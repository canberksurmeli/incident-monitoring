# Delivery

> **Status:** documented — planned (produced at the end).
> **Key files (planned):** `README.md` (final), `docs/architecture/overview.md` (diagram),
> demo assets (video/screenshots), a "Known limitations" section.

Covers the assignment's delivery expectations (§6) and the delivery-related bonuses, and is the
final wrap-up checklist.

## Delivery checklist (§6)

| Expectation | Where |
| --- | --- |
| Git repository | the repo (private) |
| README with setup | `README.md` — finalized below |
| Docker Compose | `docker-compose.yml` + [docker-compose](./docker-compose.md) |
| Short architecture explanation | [architecture/overview](../architecture/overview.md) |
| API documentation | Swagger `/api/docs` + [api-reference](../features/api-reference.md) |
| Demo video / screenshots | recorded after implementation |
| Known limitations & improvements | section below + in README |

## README finalization

- One-line pitch, architecture diagram, tech stack.
- **Quickstart:** `docker compose up` → URLs (frontend, `/api/docs`, kafka-ui) and the
  **demo credentials** (ADMIN / VIEWER — required since everything is authenticated).
- Env/config table; how to drive the producer; how to enable the AI provider.
- Links into `docs/`.

## Architecture diagram (bonus)

A **Mermaid** diagram in `architecture/overview.md` (and embedded in the README) of the
Producer → Kafka → Backend → Redis/Postgres → REST/WS → Frontend flow, replacing/augmenting
the current ASCII sketch (+3 bonus).

## Demo plan

`docker compose up`, log in, start the producer (`PUT /auto { running: true }`), and show:
dashboard counts/charts updating live, events filtering + status update, service health, and
an AI assistant question — plus a glance at kafka-ui and `/api/docs`.

## Known limitations & improvements

Aggregated from the deliberate trade-offs across the docs:

- No status-transition history (in-place status update) — a `status_history` table is a noted
  upgrade.
- `ILIKE` search (no full-text/trigram index) at this scale.
- In-memory sequential `eventId` in the producer (resets on restart) — demo-appropriate.
- JWT access token only (no refresh token).
- AI `openai-oauth` is local-dev only (subscription caveat); evaluated stack uses API key/mock.
- K8s manifests assume external infra (no in-cluster stateful Kafka/Redis/Postgres).
- Single Kafka broker (KRaft) for the local stack.

## Acceptance self-check (§7)

Before delivery, verify each mandatory criterion: Kafka producer ✓, consumer ✓, meaningful
Redis ✓, React dashboard ✓, REST API ✓, Docker Compose ✓, README ✓, event filtering ✓, status
update ✓.

## Related

- Everything is built and run per [docker-compose](./docker-compose.md) and validated by
  [ci](./ci.md).
