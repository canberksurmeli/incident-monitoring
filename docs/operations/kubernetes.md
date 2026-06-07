# Kubernetes / Helm

> **Status:** documented — planned.
> **Key files (planned):** `infra/k8s/*.yaml` (raw manifests).

A deployment artifact for the stack (bonus). It demonstrates the system runs on Kubernetes,
not just Compose — parameterized config, Services, and Ingress for our apps.

## Scope

- **Our apps** — `producer`, `backend`, `frontend`: a `Deployment` + `Service` each, a
  `ConfigMap` for non-secret config and a `Secret` for keys/JWT secret, and an `Ingress`
  (frontend + `/api`).
- **Infra** — Kafka, Redis, Postgres: assumed as external/managed endpoints (addresses via
  `ConfigMap`/`Secret`). We don't hand-roll production stateful infra in k8s; that boundary is
  stated explicitly.
- Liveness/readiness probes wired to the Terminus health endpoints
  ([observability](../features/observability.md)).

## Packaging (decided: raw manifests)

Plain Kubernetes YAML under `infra/k8s/` — no templating, minimal moving parts. This claims
the bonus with the least overhead; a Helm chart is a noted future upgrade.

## Design decisions

- Config via `ConfigMap` + `Secret` (mirrors the env-based config used everywhere).
- Probes use the same health endpoints as Compose healthchecks.
- Demonstrative deployment artifact (bonus), not a production cluster runbook — scope is
  stated explicitly.

## Related

- The same images/config as [docker-compose](./docker-compose.md)
- Health probes → [observability](../features/observability.md)
