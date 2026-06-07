import { Logger, Module } from "@nestjs/common";
import { APP_CONFIG } from "../config/config.module";
import { AiProviderKind, AppConfig } from "../config/config.schema";
import { StateModule } from "../state/state.module";
import { AiController } from "./ai.controller";
import { AiService } from "./ai.service";
import { ContextBuilder } from "./context-builder";
import { AI_PROVIDER, AiProvider } from "./providers/ai-provider.interface";
import { AnthropicProvider } from "./providers/anthropic.provider";
import { MockProvider } from "./providers/mock.provider";
import { OpenAiCompatibleProvider } from "./providers/openai-compatible.provider";

const DEFAULT_BASE_URLS: Record<AiProviderKind, string> = {
  [AiProviderKind.MOCK]: "",
  [AiProviderKind.OPENAI]: "https://api.openai.com/v1",
  [AiProviderKind.OPENROUTER]: "https://openrouter.ai/api/v1",
  [AiProviderKind.ANTHROPIC]: "https://api.anthropic.com",
};

/** Selects the AI provider from config; falls back to `mock` when no key is set. */
function createProvider(config: AppConfig): AiProvider {
  const logger = new Logger("AiProvider");
  const kind = config.AI_PROVIDER;

  if (kind === AiProviderKind.MOCK) {
    logger.log("AI provider: mock (keyless, rule-based)");
    return new MockProvider();
  }
  if (!config.AI_API_KEY) {
    logger.warn(`AI_PROVIDER=${kind} but AI_API_KEY is missing — falling back to mock`);
    return new MockProvider();
  }

  const baseUrl = config.AI_BASE_URL ?? DEFAULT_BASE_URLS[kind];
  logger.log(`AI provider: ${kind} (${config.AI_MODEL})`);
  if (kind === AiProviderKind.ANTHROPIC) {
    return new AnthropicProvider(config.AI_API_KEY, config.AI_MODEL, baseUrl);
  }
  return new OpenAiCompatibleProvider(config.AI_API_KEY, config.AI_MODEL, baseUrl);
}

@Module({
  imports: [StateModule],
  controllers: [AiController],
  providers: [
    AiService,
    ContextBuilder,
    {
      provide: AI_PROVIDER,
      inject: [APP_CONFIG],
      useFactory: createProvider,
    },
  ],
})
export class AiModule {}
