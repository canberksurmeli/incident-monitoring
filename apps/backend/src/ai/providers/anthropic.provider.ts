import { AiCompletionInput, AiProvider } from "./ai-provider.interface";

const ANTHROPIC_VERSION = "2023-06-01";
const MAX_TOKENS = 1024;

/** Anthropic Messages API provider. */
export class AnthropicProvider implements AiProvider {
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
    private readonly baseUrl: string,
  ) {}

  async complete(input: AiCompletionInput): Promise<string> {
    const response = await fetch(`${this.baseUrl}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: MAX_TOKENS,
        system: input.system,
        messages: input.messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic error ${response.status}: ${await response.text()}`);
    }
    const data = (await response.json()) as { content?: Array<{ text?: string }> };
    return data.content?.[0]?.text?.trim() ?? "No answer returned.";
  }
}
