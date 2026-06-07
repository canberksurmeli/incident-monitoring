import { AiCompletionInput, AiProvider } from "./ai-provider.interface";

/**
 * OpenAI-compatible Chat Completions provider. Serves both `openai`
 * (api.openai.com) and `openrouter` (openrouter.ai) by swapping the base URL.
 */
export class OpenAiCompatibleProvider implements AiProvider {
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
    private readonly baseUrl: string,
  ) {}

  async complete(input: AiCompletionInput): Promise<string> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: "system", content: input.system },
          ...input.messages.map((m) => ({ role: m.role, content: m.content })),
        ],
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI provider error ${response.status}: ${await response.text()}`);
    }
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() ?? "No answer returned.";
  }
}
