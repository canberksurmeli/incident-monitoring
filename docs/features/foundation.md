# Foundation: monorepo & shared schema

> **Status:** implemented.
> **Key files:** `pnpm-workspace.yaml`, `package.json`, `tsconfig.base.json`,
> `packages/shared/src/event.schema.ts`.

This document covers the repository foundation: the pnpm monorepo skeleton and the
shared event model that every application depends on.

## Overall layout: monorepo + workspace

```
incident-monitoring/        # single repo (monorepo) — the whole system lives here
├── apps/                   # runnable applications (added per feature)
│   ├── producer/           # Step 2
│   ├── backend/            # Step 3+
│   └── frontend/           # Step 6
└── packages/               # libraries shared by the apps
    └── shared/             # shared event model (zod schema + types)
```

**Why a monorepo?** The producer, backend, and frontend all use the same event schema.
Keeping them in one repo means:

- `IncidentEventSchema` is defined **once** and imported by all three — no copy-paste, no
  drift between services.
- `docker compose up` brings the whole system up from a single place.
- A reviewer gets the entire project with one `git clone`.

**`apps/` vs `packages/` (convention):**

- `apps/` → things that are **deployed and run** (each gets its own `Dockerfile`).
- `packages/` → libraries that do not run on their own and are **imported** by apps.
- The `apps/*` + `packages/*` entries in `pnpm-workspace.yaml` tell pnpm that every
  subdirectory of those folders is a package.

## Root files — why they live at the root

These concern the **entire workspace**, so they sit at the top level:

| File                  | Purpose                                                    | Why at the root                                              |
| --------------------- | ---------------------------------------------------------- | ------------------------------------------------------------ |
| `pnpm-workspace.yaml` | Defines workspace boundaries (`apps/*`, `packages/*`)      | pnpm only looks for this at the repo root                    |
| `package.json` (root) | `private: true` + recursive scripts (`pnpm -r build/...`)  | Run a command across **all** packages at once (`-r` = recursive) |
| `tsconfig.base.json`  | Shared TypeScript options (strict, target ES2022, …)       | Each package `extends` it — rules defined once, consistency everywhere |
| `.gitignore`          | Ignores `node_modules`, `dist`, `.env`                     | Git applies the root ignore to the whole repo; the `.env` rule protects secrets |
| `.nvmrc`              | Node version = 20                                          | Everyone (and CI/Docker) uses the same Node version          |

**Rule of thumb:** if a setting concerns the whole project it lives at the root; if it
concerns a single package it lives inside that package.

## `packages/shared` — the shared vocabulary

This package is the system's common "dictionary": all three apps learn what an event
looks like from here.

```
packages/shared/
├── package.json      # package identity: "@incident/shared"
├── tsconfig.json     # extends the base + its own build settings (outDir: dist)
└── src/
    ├── event.schema.ts   # the actual content: zod schema, enums, types
    └── index.ts          # single entry point: re-exports event.schema
```

**Design decisions:**

- **`"name": "@incident/shared"`** — lets other packages write
  `import { IncidentEventSchema } from "@incident/shared"`. pnpm links it via a symlink;
  no separate npm publish is needed.
- **`main: dist/index.js`, `types: dist/index.d.ts`** — the package compiles to `dist/`,
  and consumers read from there.
- **`src/` vs `dist/`** — `src` is the source we write; `dist` is the compiled output
  (git-ignored, produced at build time).
- **`index.ts` (barrel)** — a single export gateway. Even if the internals are split into
  more files (`event.schema.ts`, `service.schema.ts`, …), the outside world always imports
  from `@incident/shared`, so import paths never break when internals change.
- **`event.schema.ts` naming** — files are organized by domain. As more schemas appear
  (`service.schema.ts`, `api.schema.ts`), each lives in its own file and stays tidy.

## The event schema

`packages/shared/src/event.schema.ts` is the single source of truth for the event model.

- Severity and status are native TypeScript **enums**. Each enum is the single source of
  truth for its values, validation, and type — referenced as `Severity.CRITICAL` rather
  than a magic string. Schemas validate with `z.nativeEnum(...)`, so the producer and the
  backend check against the same enum.
- `source` and `service` are kept as open strings (`z.string().min(1)`): the system must
  accept events from any service, so they are not constrained to an enum. The producer
  still draws them from a fixed pool.
- `timestamp` uses `z.string().datetime({ offset: true })` (ISO 8601, accepting `Z` or an
  offset). All string fields use `.min(1)` to reject empty values.

```ts
export enum Severity {
  INFO = "INFO",
  WARNING = "WARNING",
  MAJOR = "MAJOR",
  CRITICAL = "CRITICAL",
}

export enum IncidentStatus {
  OPEN = "OPEN",
  ACKNOWLEDGED = "ACKNOWLEDGED",
  RESOLVED = "RESOLVED",
}

export const SeveritySchema = z.nativeEnum(Severity);
export const IncidentStatusSchema = z.nativeEnum(IncidentStatus);

export const IncidentEventSchema = z.object({
  eventId: z.string().min(1),
  source: z.string().min(1),
  service: z.string().min(1),
  severity: SeveritySchema,
  message: z.string().min(1),
  status: IncidentStatusSchema,
  timestamp: z.string().datetime({ offset: true }),
});
export type IncidentEvent = z.infer<typeof IncidentEventSchema>;
```
