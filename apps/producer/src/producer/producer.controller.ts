import { Body, Controller, Get, Post, Put } from "@nestjs/common";
import { z } from "zod";
import { ProducerStatus } from "./producer.service";
import { ProducerService } from "./producer.service";

const PublishBodySchema = z.object({
  count: z.coerce.number().int().positive().default(1),
});

const AutoStateSchema = z.object({
  running: z.boolean(),
  intervalMs: z.coerce.number().int().positive().optional(),
});

/**
 * Thin HTTP control surface for the producer. Request bodies are validated at
 * the boundary with zod; handlers just call the service and return its result.
 */
@Controller()
export class ProducerController {
  constructor(private readonly producer: ProducerService) {}

  @Post("publish")
  async publish(@Body() body: unknown): Promise<{ published: number }> {
    const { count } = PublishBodySchema.parse(body ?? {});
    const published = await this.producer.publishOnce(count);
    return { published };
  }

  @Put("auto")
  setAuto(@Body() body: unknown): ProducerStatus {
    const state = AutoStateSchema.parse(body ?? {});
    return this.producer.setAuto(state);
  }

  @Get("status")
  status(): ProducerStatus {
    return this.producer.getStatus();
  }
}
