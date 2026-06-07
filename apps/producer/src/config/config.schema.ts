import { z } from "zod";

/**
 * Environment configuration for the producer, validated at startup.
 * Parsing fails fast (throws) if a required value is missing or malformed.
 */
export const ConfigSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  KAFKA_BROKERS: z
    .string()
    .min(1)
    .default("localhost:9092")
    .transform((value) =>
      value
        .split(",")
        .map((broker) => broker.trim())
        .filter(Boolean),
    ),
  KAFKA_CLIENT_ID: z.string().min(1).default("incident-producer"),
  KAFKA_TOPIC: z.string().min(1).default("incident-events"),
  DEFAULT_INTERVAL_MS: z.coerce.number().int().positive().default(2000),
});

export type AppConfig = z.infer<typeof ConfigSchema>;
