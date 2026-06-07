import { z } from "zod";
import { SeveritySchema } from "./event.schema";

/**
 * Derived health state for a service. This is computed from a service's events
 * (see the backend's live-state derivation) and is NOT part of the event payload.
 * The shared package owns only the shape; the derivation rules live in the backend.
 */
export enum ServiceStatus {
  HEALTHY = "HEALTHY",
  DEGRADED = "DEGRADED",
  DOWN = "DOWN",
}

export const ServiceStatusSchema = z.nativeEnum(ServiceStatus);

/**
 * Full per-service health shape, used by the Service Status page
 * (`GET /api/services`).
 */
export const ServiceHealthSchema = z.object({
  name: z.string().min(1),
  status: ServiceStatusSchema,
  lastEventTime: z.string().datetime({ offset: true }),
  latestSeverity: SeveritySchema,
  openIncidentCount: z.number().int().nonnegative(),
  totalEvents: z.number().int().nonnegative(),
});
export type ServiceHealth = z.infer<typeof ServiceHealthSchema>;

/**
 * Lighter shape returned inside the dashboard summary's `services[]`.
 * Derived from `ServiceHealthSchema` via `.pick()` so the two never drift.
 */
export const ServiceSummarySchema = ServiceHealthSchema.pick({
  name: true,
  status: true,
  lastEventTime: true,
});
export type ServiceSummary = z.infer<typeof ServiceSummarySchema>;
