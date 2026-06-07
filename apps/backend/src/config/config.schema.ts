import { z } from "zod";

const csv = (fallback: string) =>
  z
    .string()
    .min(1)
    .default(fallback)
    .transform((value) =>
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    );

export enum AiProviderKind {
  MOCK = "mock",
  OPENAI = "openai",
  OPENROUTER = "openrouter",
  ANTHROPIC = "anthropic",
}

/**
 * Backend environment configuration, validated once at startup. Parsing fails
 * fast (throws) on missing/invalid values, per the boundary-validation standard.
 */
export const ConfigSchema = z.object({
  NODE_ENV: z.string().default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(["error", "warn", "info", "http", "verbose", "debug", "silly"]).default("info"),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:5173"),

  // Kafka
  KAFKA_BROKERS: csv("localhost:9092"),
  KAFKA_CLIENT_ID: z.string().min(1).default("incident-backend"),
  KAFKA_GROUP_ID: z.string().min(1).default("incident-backend"),
  KAFKA_TOPIC: z.string().min(1).default("incident-events"),
  KAFKA_DLQ_TOPIC: z.string().min(1).default("incident-events.dlq"),
  KAFKA_RETRY_ATTEMPTS: z.coerce.number().int().positive().default(3),
  KAFKA_RETRY_BACKOFF_MS: z.coerce.number().int().positive().default(500),

  // Redis
  REDIS_HOST: z.string().min(1).default("localhost"),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_RECENT_EVENTS_LIMIT: z.coerce.number().int().positive().default(50),
  SUMMARY_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(5),

  // Postgres
  POSTGRES_HOST: z.string().min(1).default("localhost"),
  POSTGRES_PORT: z.coerce.number().int().positive().default(5432),
  POSTGRES_USER: z.string().min(1).default("incident"),
  POSTGRES_PASSWORD: z.string().min(1).default("incident"),
  POSTGRES_DB: z.string().min(1).default("incident"),

  // Auth
  JWT_SECRET: z.string().min(1).default("dev-insecure-change-me"),
  JWT_EXPIRES_IN: z.string().min(1).default("12h"),
  ADMIN_USERNAME: z.string().min(1).default("admin"),
  ADMIN_PASSWORD: z.string().min(1).default("admin123"),
  VIEWER_USERNAME: z.string().min(1).default("viewer"),
  VIEWER_PASSWORD: z.string().min(1).default("viewer123"),

  // Realtime
  REALTIME_SUMMARY_DEBOUNCE_MS: z.coerce.number().int().positive().default(750),

  // AI assistant
  AI_PROVIDER: z.nativeEnum(AiProviderKind).default(AiProviderKind.MOCK),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().min(1).default("gpt-4o-mini"),
  AI_BASE_URL: z.string().optional(),

  // Observability
  METRICS_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
});

export type AppConfig = z.infer<typeof ConfigSchema>;
