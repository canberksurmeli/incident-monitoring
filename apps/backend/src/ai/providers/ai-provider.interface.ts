import { ChatMessage } from "@incident/shared";

export interface AiCompletionInput {
  readonly system: string;
  readonly messages: readonly ChatMessage[];
}

/** Strategy interface; implementations are selected at startup by `AI_PROVIDER`. */
export interface AiProvider {
  complete(input: AiCompletionInput): Promise<string>;
}

/** DI token for the configured provider. */
export const AI_PROVIDER = Symbol("AI_PROVIDER");
