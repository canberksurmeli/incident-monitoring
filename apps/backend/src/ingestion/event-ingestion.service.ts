import { IncidentEvent, IncidentEventSchema } from "@incident/shared";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";
import { EventRepository } from "../events/event.repository";
import { DeadLetterService } from "../kafka/dead-letter.service";
import { MetricsService } from "../observability/metrics.service";
import { runWithRequestId } from "../observability/request-context";
import { RealtimeService } from "../realtime/realtime.service";
import { LiveStateService } from "../state/live-state.service";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Backend write-path for one Kafka message: validate → persist (idempotent) →
 * update live state → emit realtime. Bad payloads go straight to the DLQ;
 * transient errors are retried with backoff, then dead-lettered. As the consumer
 * is the entry point (no controller), this service owns the DB transaction.
 */
@Injectable()
export class EventIngestionService {
  private readonly logger = new Logger(EventIngestionService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly events: EventRepository,
    private readonly liveState: LiveStateService,
    private readonly realtime: RealtimeService,
    private readonly deadLetter: DeadLetterService,
    private readonly metrics: MetricsService,
  ) {}

  async handle(rawValue: string | null, originalTopic: string): Promise<void> {
    this.metrics.eventsConsumed.inc();
    const end = this.metrics.processingDuration.startTimer();
    try {
      const parsed = this.parse(rawValue);
      if (!parsed.ok) {
        await this.deadLetter.publish({
          originalTopic,
          payload: rawValue,
          error: parsed.error,
          attempts: 1,
          failedAt: new Date().toISOString(),
        });
        return;
      }
      // Bind the eventId as the correlation id so this event's logs are greppable.
      await runWithRequestId(parsed.event.eventId, () =>
        this.processWithRetry(parsed.event, rawValue, originalTopic),
      );
    } finally {
      end();
    }
  }

  private parse(
    rawValue: string | null,
  ): { ok: true; event: IncidentEvent } | { ok: false; error: string } {
    if (rawValue === null) {
      return { ok: false, error: "validation: empty message" };
    }
    let json: unknown;
    try {
      json = JSON.parse(rawValue);
    } catch {
      return { ok: false, error: "validation: invalid JSON" };
    }
    const result = IncidentEventSchema.safeParse(json);
    if (!result.success) {
      const reason = result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");
      return { ok: false, error: `validation: ${reason}` };
    }
    return { ok: true, event: result.data };
  }

  private async processWithRetry(
    event: IncidentEvent,
    rawValue: string | null,
    originalTopic: string,
  ): Promise<void> {
    const maxAttempts = this.config.KAFKA_RETRY_ATTEMPTS;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await this.persistAndProject(event);
        return;
      } catch (error) {
        const message = (error as Error).message;
        if (attempt < maxAttempts) {
          this.metrics.retries.inc();
          const backoff = this.config.KAFKA_RETRY_BACKOFF_MS * 2 ** (attempt - 1);
          this.logger.warn(
            `Transient ingestion error for ${event.eventId} (attempt ${attempt}/${maxAttempts}): ${message}. Retrying in ${backoff}ms`,
          );
          await sleep(backoff);
          continue;
        }
        await this.deadLetter.publish({
          originalTopic,
          payload: rawValue,
          error: `transient: ${message}`,
          attempts: maxAttempts,
          failedAt: new Date().toISOString(),
        });
        return;
      }
    }
  }

  /** Persist (idempotent) then project to Redis + realtime — only on a real insert. */
  private async persistAndProject(event: IncidentEvent): Promise<void> {
    const inserted = await this.dataSource.transaction((manager) =>
      this.events.insertIfNew(event, manager),
    );
    if (!inserted) {
      this.metrics.duplicatesSkipped.inc();
      return;
    }
    this.metrics.eventsIngested.inc();
    await this.liveState.onEventIngested(event);
    this.realtime.emitEventCreated(event);
    this.logger.log(`Ingested ${event.eventId} [${event.severity}/${event.status}]`);
  }
}
