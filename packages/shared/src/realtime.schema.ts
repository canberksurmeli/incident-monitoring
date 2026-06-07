import { z } from "zod";
import { IncidentEventSchema } from "./event.schema";
import { DashboardSummarySchema } from "./api.schema";

/** WebSocket namespace the realtime gateway is mounted on. */
export const REALTIME_NAMESPACE = "/realtime";

export enum RealtimeMessageType {
  EVENT_CREATED = "EVENT_CREATED",
  EVENT_UPDATED = "EVENT_UPDATED",
  SUMMARY_UPDATED = "SUMMARY_UPDATED",
}

export const RealtimeMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal(RealtimeMessageType.EVENT_CREATED),
    payload: IncidentEventSchema,
  }),
  z.object({
    type: z.literal(RealtimeMessageType.EVENT_UPDATED),
    payload: IncidentEventSchema,
  }),
  z.object({
    type: z.literal(RealtimeMessageType.SUMMARY_UPDATED),
    payload: DashboardSummarySchema,
  }),
]);
export type RealtimeMessage = z.infer<typeof RealtimeMessageSchema>;
