import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { IncidentEvent } from "@incident/shared";
import { Kafka, Producer, logLevel } from "kafkajs";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";

/**
 * Owns the kafkajs producer lifecycle and publishes events to the configured
 * topic, keyed by `eventId` so a given incident always lands on the same
 * partition (stable ordering per incident).
 */
@Injectable()
export class KafkaProducerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaProducerService.name);
  private readonly producer: Producer;
  private connected = false;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    const kafka = new Kafka({
      clientId: config.KAFKA_CLIENT_ID,
      brokers: config.KAFKA_BROKERS,
      logLevel: logLevel.NOTHING,
      retry: { initialRetryTime: 300, retries: 10 },
    });
    this.producer = kafka.producer({ allowAutoTopicCreation: true });
  }

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connected) {
      await this.producer.disconnect();
      this.connected = false;
    }
  }

  /**
   * Connect with retry so a briefly-unavailable broker on cold start does not
   * crash the producer (Compose may bring Kafka up in parallel).
   */
  private async connect(): Promise<void> {
    try {
      await this.producer.connect();
      this.connected = true;
      this.logger.log(`Kafka producer connected to ${this.config.KAFKA_BROKERS.join(",")}`);
    } catch (error) {
      this.logger.warn(`Kafka not ready, retrying in 3s: ${(error as Error).message}`);
      await new Promise((resolve) => setTimeout(resolve, 3000));
      await this.connect();
    }
  }

  async publish(event: IncidentEvent): Promise<void> {
    await this.producer.send({
      topic: this.config.KAFKA_TOPIC,
      messages: [{ key: event.eventId, value: JSON.stringify(event) }],
    });
  }
}
