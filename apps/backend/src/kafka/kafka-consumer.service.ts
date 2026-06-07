import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { Consumer, EachMessagePayload, Kafka, logLevel } from "kafkajs";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";
import { EventIngestionService } from "../ingestion/event-ingestion.service";

/**
 * Owns the kafkajs consumer: joins a configured consumer group, runs the consume
 * loop, and hands each message to the ingestion service. Offsets are committed
 * explicitly AFTER a message is fully handled (success or quarantined to DLQ),
 * giving an at-least-once guarantee; a crash before commit re-delivers the
 * message, which the idempotent upsert makes safe.
 */
@Injectable()
export class KafkaConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaConsumerService.name);
  private readonly consumer: Consumer;
  private readonly topic: string;
  private running = false;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly ingestion: EventIngestionService,
  ) {
    this.topic = config.KAFKA_TOPIC;
    const kafka = new Kafka({
      clientId: config.KAFKA_CLIENT_ID,
      brokers: config.KAFKA_BROKERS,
      logLevel: logLevel.NOTHING,
      retry: { initialRetryTime: 300, retries: 12 },
    });
    this.consumer = kafka.consumer({ groupId: config.KAFKA_GROUP_ID });
  }

  async onModuleInit(): Promise<void> {
    await this.start();
  }

  async onModuleDestroy(): Promise<void> {
    if (this.running) {
      await this.consumer.disconnect();
      this.running = false;
    }
  }

  private async start(): Promise<void> {
    try {
      await this.consumer.connect();
      await this.consumer.subscribe({ topic: this.topic, fromBeginning: false });
      this.running = true;
      this.logger.log(`Consuming '${this.topic}' as group '${this.config.KAFKA_GROUP_ID}'`);
      await this.consumer.run({
        autoCommit: false,
        eachMessage: (payload) => this.onMessage(payload),
      });
    } catch (error) {
      this.logger.warn(`Kafka consumer not ready, retrying in 3s: ${(error as Error).message}`);
      await new Promise((resolve) => setTimeout(resolve, 3000));
      await this.start();
    }
  }

  private async onMessage({ topic, partition, message }: EachMessagePayload): Promise<void> {
    await this.ingestion.handle(message.value?.toString() ?? null, topic);
    // Commit only after the message is fully handled (commit-after-processing).
    await this.consumer.commitOffsets([
      { topic, partition, offset: (Number(message.offset) + 1).toString() },
    ]);
  }
}
