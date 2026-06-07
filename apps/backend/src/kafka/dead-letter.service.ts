import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { Kafka, logLevel, Producer } from "kafkajs";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";
import { MetricsService } from "../observability/metrics.service";

export interface DeadLetterRecord {
  readonly originalTopic: string;
  readonly payload: string | null;
  readonly error: string;
  readonly attempts: number;
  readonly failedAt: string;
}

/** Publishes unprocessable messages to the dead-letter topic for inspection. */
@Injectable()
export class DeadLetterService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DeadLetterService.name);
  private readonly producer: Producer;
  private connected = false;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly metrics: MetricsService,
  ) {
    const kafka = new Kafka({
      clientId: `${config.KAFKA_CLIENT_ID}-dlq`,
      brokers: config.KAFKA_BROKERS,
      logLevel: logLevel.NOTHING,
      retry: { initialRetryTime: 300, retries: 10 },
    });
    this.producer = kafka.producer({ allowAutoTopicCreation: true });
  }

  async onModuleInit(): Promise<void> {
    await this.producer.connect();
    this.connected = true;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connected) {
      await this.producer.disconnect();
    }
  }

  async publish(record: DeadLetterRecord): Promise<void> {
    await this.producer.send({
      topic: this.config.KAFKA_DLQ_TOPIC,
      messages: [{ value: JSON.stringify(record) }],
    });
    this.metrics.deadLettered.inc();
    this.logger.warn(`Dead-lettered message: ${record.error} (attempts=${record.attempts})`);
  }
}
