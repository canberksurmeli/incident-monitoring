import { z } from "zod";

/**
 * Severity levels, ordered from least to most severe.
 * The enum is the single source of truth for values, validation, and type.
 */
export enum Severity {
  INFO = "INFO",
  WARNING = "WARNING",
  MAJOR = "MAJOR",
  CRITICAL = "CRITICAL",
}

/**
 * Incident lifecycle status.
 */
export enum IncidentStatus {
  OPEN = "OPEN",
  ACKNOWLEDGED = "ACKNOWLEDGED",
  RESOLVED = "RESOLVED",
}

export const SeveritySchema = z.nativeEnum(Severity);
export const IncidentStatusSchema = z.nativeEnum(IncidentStatus);

/**
 * Canonical incident event message exchanged through Kafka and exposed via the API.
 * Matches the fixed assignment schema.
 *
 * `source` and `service` are intentionally open strings: the system must accept events
 * from any service, so they are not constrained to an enum.
 */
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
