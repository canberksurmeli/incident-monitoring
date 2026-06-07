# AI assistant

> **Status:** documented — planned.
> **App:** `apps/backend` (provider abstraction + endpoint) + `apps/frontend` (chat widget).
> **Key files (planned):** `ai/ai.module.ts`, `ai/ai.controller.ts`, `ai/ai.service.ts`,
> `ai/context-builder.ts`, `ai/providers/*`, frontend `features/assistant/*`.

A natural-language assistant over the incident data (the assignment's AI bonus): "how many
open criticals?", "why is route-service degraded?", "summarize the last hour". It is grounded
in the system's own data and is **read-only** (it queries, it does not mutate).

## Provider abstraction

A single `AiProvider` interface with multiple implementations selected by `AI_PROVIDER`
(config, zod-validated):

| Provider | Mode | Notes |
| --- | --- | --- |
| `openrouter` | API key | one key, many models |
| `openai` | API key | OpenAI API (pay-as-you-go) |
| `anthropic` | API key | Claude API |
| `openai-oauth` | OAuth (**bonus**, local dev) | sign in with OpenAI for local testing |
| `mock` | none | keyless rule-based fallback |

```ts
interface AiProvider {
  complete(input: { system: string; messages: ChatMessage[] }): Promise<string>;
}
```

The provider is chosen at startup from config; switching providers never touches the assistant
logic. Evaluators run with whatever they have (an API key, or nothing → `mock`); the developer
can use `openai-oauth` locally.

### OpenAI OAuth (bonus, local dev only)

A "sign in with OpenAI" flow for the developer's own local use. **Caveat (documented):** a
ChatGPT subscription is not an officially supported way to bill custom backend API calls, so
this mode is **for local development only** — the deployed/evaluated stack uses an API-key
provider or `mock`. Kept clearly optional behind the provider switch.

## Grounding (how it answers)

Portable across providers (no reliance on each model's tool-calling dialect):

1. `context-builder` gathers relevant data from our **own services** — dashboard summary,
   filtered recent events, service health — into a compact context block.
2. The assistant sends `system + context + user message` to the selected provider.
3. The answer is returned grounded in real, current data.

(Tool/function-calling — letting the model query our services dynamically — is a noted
enhancement for providers that support it.)

## Endpoint

- `POST /api/ai/chat` (`{ message, history? }`) → `{ answer }`. Authenticated like the rest of
  the API; read-only.

## Frontend

A chat widget/panel that posts to `/api/ai/chat` and renders the answer (optional token
streaming is a nice-to-have). Available to any authenticated user.

## Mock fallback

When no provider is configured, `mock` parses intent (counts, a service's status, recent
criticals) and answers from the **same services** with templated text — so `docker compose up`
demos the feature without any external dependency.

## Design decisions

- **Provider strategy pattern**; selection via config; assistant logic provider-agnostic.
- **Grounded context injection** by default (portable); tool-calling noted as an enhancement.
- **Read-only** assistant; mutations stay behind the RBAC'd REST API.
- **`mock`** keeps the stack runnable keyless; **`openai-oauth`** is a local-dev bonus with a
  documented caveat.

## Standards compliance

Provider interface separated from controller/service; config via env (zod); typed chat
contracts; no secrets in code; graceful keyless fallback.
