# Coding standards

> **Living document.** These conventions are cross-cutting — they apply to every package
> in the monorepo. New code must follow them, and they are extended as we agree on rules.
> This document is the source of truth for *how* we write code; feature/flow docs describe
> *what* each part does.

## TypeScript

- **`any` is forbidden.** Use precise types. When a value is genuinely unknown, use
  `unknown` and narrow it explicitly — never `any`.
- **Define a type once (DRY types).** Do not re-declare the same shape in multiple places.
  Reuse shared definitions (e.g. from `@incident/shared`) and derive types instead of
  duplicating them — `z.infer<typeof Schema>`, utility types (`Pick`, `Omit`, …), etc.
- **Return types: prefer explicit, not mandatory.** Annotate the return type of exported
  functions/methods when it adds clarity. If TypeScript can unambiguously infer it (e.g. a
  function plainly returning a `string` or a simple object literal), an explicit annotation
  is not required. Never rely on inference when it would be ambiguous or widen toward `any`.

## Type placement

- **Local types stay local.** A type used by only one file may be declared in that file.
- **Shared types live in `@incident/shared`.** Any type used by more than one file or
  package must be defined once in the shared package and imported — never duplicated.

## Enums

- **Prefer enums over magic strings.** For any closed set of values, define an enum and
  reference its members (e.g. `Severity.CRITICAL`) instead of bare string literals.
- **The enum is the single source of truth.** Validate enums at boundaries with
  `z.nativeEnum(SomeEnum)` so runtime validation and the TypeScript type both come from
  the same enum definition.
- **A native enum is both a value and a type — don't duplicate it.** Use the enum directly
  as the type (`severity: Severity`); do not add a separate `type` alias for it. (Object
  schemas may still expose a `z.infer` type, e.g. `IncidentEvent`.)

## Constants

- **No magic strings or numbers.** Extract them to named constants
  (`SCREAMING_SNAKE_CASE`) or, for a closed set of values, an enum (see [Enums](#enums)).

## Validation (boundaries)

- **Validate all external input at the boundary** with zod: HTTP request bodies/params,
  Kafka message payloads, and environment variables. Once parsed, internal code trusts the
  typed result and does not re-validate.
- **Load environment variables with `dotenv`** and parse them through a zod schema at
  startup, failing fast on missing/invalid config.

## Layering & data access

- **Controllers are thin.** A simple request (e.g. a straight `getUsers` read) may call the
  data layer (repository) directly from the controller. Anything with real logic goes to the
  business layer — in NestJS this is a **service** (`*.service.ts`); data access lives in a
  **repository**.
- **The controller owns the transaction boundary.** When a request touches the database, the
  controller opens the transaction and passes the transaction handle (`trx`) down into the
  operations as a callback scope. One request = one transaction by default.

  ```ts
  // simplified shape
  async function handler(req, res) {
    await withTransaction(async (trx) => {
      await saveUser(trx, /* ... */);
    });
    res.send("ok");
  }
  ```

- **Exception — multi-transaction operations.** When a single request legitimately needs
  more than one transaction (e.g. commit one unit of work, then continue with a separate
  transaction in the same call — typically to handle partial failures), that is allowed and
  the transaction boundaries are managed explicitly.

## Logging

- **No `console.log` in application code.** Use a logger (NestJS `Logger` / the structured
  logger) so output is leveled and structured.

## Immutability

- **Shared types and DTOs are `readonly`.** Mark their properties `readonly` (and use
  `readonly T[]` for arrays) so consumers cannot mutate shared shapes.
- **Do not mutate function parameters.** Return new values instead of modifying inputs.
- **Default to `const`;** use `let` only when reassignment is genuinely required.

## Naming

- **Identifiers:** `PascalCase` for types, interfaces, enums, and classes; `camelCase` for
  variables, functions, and methods; `SCREAMING_SNAKE_CASE` for module-level constants.
- **Files:** kebab-case with a role suffix — `incident-event.schema.ts`,
  `kafka-producer.service.ts`, `events.controller.ts`, `app.module.ts`.
- **Folders:** kebab-case.

## Imports

- **Across packages, import only from the package barrel** (`@incident/shared`) — never a
  deep path such as `@incident/shared/src/...`.
- **Within a package, relative imports are fine.** A folder may expose its public surface
  through an `index.ts` barrel.

## Tooling

- **Biome** is the single formatter + linter for the whole workspace. It enforces the
  mechanical rules above — notably no `any`, no floating promises, and no `console` in
  application code — and handles formatting. Run it through the workspace scripts.
