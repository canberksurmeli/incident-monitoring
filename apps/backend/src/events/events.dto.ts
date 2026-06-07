import { EventsQuerySchema, UpdateStatusBodySchema } from "@incident/shared";
import { createZodDto } from "nestjs-zod";

/** `GET /api/events` query (validated + documented in Swagger from the zod schema). */
export class EventsQueryDto extends createZodDto(EventsQuerySchema) {}

/** `PUT /api/events/:eventId/status` body. */
export class UpdateStatusDto extends createZodDto(UpdateStatusBodySchema) {}
