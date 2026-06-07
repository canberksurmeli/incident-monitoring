import { z } from "zod";
import {
  IncidentEventSchema,
  IncidentStatusSchema,
  SeveritySchema,
  Severity,
  IncidentStatus,
} from "./event.schema";
import { ServiceHealthSchema, ServiceSummarySchema } from "./service.schema";

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 200;
export const DEFAULT_SORT = "timestamp:desc";

/**
 * Query parameters for `GET /api/events`. All filters are optional and combine
 * with AND. Numbers are coerced from their string query representation.
 */
export const EventsQuerySchema = z.object({
  severity: SeveritySchema.optional(),
  status: IncidentStatusSchema.optional(),
  source: z.string().min(1).optional(),
  service: z.string().min(1).optional(),
  search: z.string().min(1).optional(),
  page: z.coerce.number().int().positive().default(DEFAULT_PAGE),
  pageSize: z.coerce.number().int().positive().max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  sort: z.string().min(1).default(DEFAULT_SORT),
});
export type EventsQuery = z.infer<typeof EventsQuerySchema>;

export const EventsListResponseSchema = z.object({
  items: z.array(IncidentEventSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
});
export type EventsListResponse = z.infer<typeof EventsListResponseSchema>;

/**
 * Counters keyed by every enum member. Built from the enum so a new severity or
 * status can never be silently omitted.
 */
const bySeverityShape = Object.values(Severity).reduce(
  (shape, value) => {
    shape[value] = z.number().int().nonnegative();
    return shape;
  },
  {} as Record<Severity, z.ZodNumber>,
);

const byStatusShape = Object.values(IncidentStatus).reduce(
  (shape, value) => {
    shape[value] = z.number().int().nonnegative();
    return shape;
  },
  {} as Record<IncidentStatus, z.ZodNumber>,
);

export const DashboardSummarySchema = z.object({
  totalEvents: z.number().int().nonnegative(),
  openEvents: z.number().int().nonnegative(),
  criticalEvents: z.number().int().nonnegative(),
  resolvedEvents: z.number().int().nonnegative(),
  bySeverity: z.object(bySeverityShape),
  byStatus: z.object(byStatusShape),
  bySource: z.record(z.string(), z.number().int().nonnegative()),
  services: z.array(ServiceSummarySchema),
});
export type DashboardSummary = z.infer<typeof DashboardSummarySchema>;

export const ServicesResponseSchema = z.array(ServiceHealthSchema);
export type ServicesResponse = z.infer<typeof ServicesResponseSchema>;

export const UpdateStatusBodySchema = z.object({
  status: IncidentStatusSchema,
});
export type UpdateStatusBody = z.infer<typeof UpdateStatusBodySchema>;
