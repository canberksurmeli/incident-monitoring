import { ChatBody, ChatResponse, ChatRole } from "@incident/shared";
import { Inject, Injectable } from "@nestjs/common";
import { ContextBuilder } from "./context-builder";
import { AI_PROVIDER, AiProvider } from "./providers/ai-provider.interface";

const SYSTEM_PROMPT =
  "You are an operations assistant for an incident monitoring platform. " +
  "Answer questions about incidents, services, and counts strictly from the CONTEXT below. " +
  "Be concise. If the answer is not in the context, say you don't have that information. " +
  "You are read-only and never claim to have changed anything.";

/** Grounds the question in our own data, then delegates to the configured provider. */
@Injectable()
export class AiService {
  constructor(
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
    private readonly context: ContextBuilder,
  ) {}

  async chat(body: ChatBody): Promise<ChatResponse> {
    const contextText = await this.context.build();
    const system = `${SYSTEM_PROMPT}\n\nCONTEXT:\n${contextText}`;
    const messages = [...(body.history ?? []), { role: ChatRole.USER, content: body.message }];
    const answer = await this.provider.complete({ system, messages });
    return { answer };
  }
}
