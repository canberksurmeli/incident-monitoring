import { Injectable } from "@nestjs/common";
import { Counter, collectDefaultMetrics, Histogram, Registry } from "prom-client";

/**
 * Prometheus metrics for the ingestion pipeline and processing health. Exposed
 * at `/metrics` (see MetricsController).
 */
@Injectable()
export class MetricsService {
  readonly registry = new Registry();

  readonly eventsConsumed: Counter;
  readonly eventsIngested: Counter;
  readonly duplicatesSkipped: Counter;
  readonly deadLettered: Counter;
  readonly retries: Counter;
  readonly processingDuration: Histogram;

  constructor() {
    this.registry.setDefaultLabels({ app: "incident-backend" });
    collectDefaultMetrics({ register: this.registry });

    this.eventsConsumed = new Counter({
      name: "incident_events_consumed_total",
      help: "Messages consumed from the main Kafka topic",
      registers: [this.registry],
    });
    this.eventsIngested = new Counter({
      name: "incident_events_ingested_total",
      help: "Events newly persisted (excludes idempotent duplicates)",
      registers: [this.registry],
    });
    this.duplicatesSkipped = new Counter({
      name: "incident_events_duplicates_total",
      help: "Re-delivered events skipped by the idempotent upsert",
      registers: [this.registry],
    });
    this.deadLettered = new Counter({
      name: "incident_events_dead_lettered_total",
      help: "Messages routed to the dead-letter topic",
      registers: [this.registry],
    });
    this.retries = new Counter({
      name: "incident_ingestion_retries_total",
      help: "In-process ingestion retries on transient errors",
      registers: [this.registry],
    });
    this.processingDuration = new Histogram({
      name: "incident_ingestion_duration_seconds",
      help: "End-to-end ingestion processing time per message",
      buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1],
      registers: [this.registry],
    });
  }

  async render(): Promise<string> {
    return this.registry.metrics();
  }
}
