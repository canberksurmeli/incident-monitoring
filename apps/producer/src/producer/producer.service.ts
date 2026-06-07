import { Inject, Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";
import { EventGeneratorService } from "../events/event-generator.service";
import { KafkaProducerService } from "../kafka/kafka-producer.service";

export interface ProducerStatus {
  readonly running: boolean;
  readonly intervalMs: number;
  readonly publishedCount: number;
}

export interface AutoState {
  readonly running: boolean;
  readonly intervalMs?: number;
}

/**
 * Orchestrates generate → publish and owns the auto-publish interval and
 * counters. Holds a single interval handle so there are never overlapping
 * timers.
 */
@Injectable()
export class ProducerService implements OnModuleDestroy {
  private readonly logger = new Logger(ProducerService.name);
  private timer: NodeJS.Timeout | null = null;
  private intervalMs: number;
  private publishedCount = 0;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly generator: EventGeneratorService,
    private readonly kafka: KafkaProducerService,
  ) {
    this.intervalMs = config.DEFAULT_INTERVAL_MS;
  }

  onModuleDestroy(): void {
    this.stop();
  }

  async publishOnce(count: number): Promise<number> {
    for (let i = 0; i < count; i += 1) {
      const event = this.generator.generate();
      await this.kafka.publish(event);
      this.publishedCount += 1;
      this.logger.log(`Published ${event.eventId} [${event.severity}/${event.status}]`);
    }
    return count;
  }

  /**
   * Desired-state auto publishing: `running:true` starts or restarts the single
   * interval timer at `intervalMs`; `running:false` stops it.
   */
  setAuto(state: AutoState): ProducerStatus {
    this.stop();
    if (state.running) {
      this.intervalMs = state.intervalMs ?? this.config.DEFAULT_INTERVAL_MS;
      this.timer = setInterval(() => {
        void this.publishOnce(1).catch((error) =>
          this.logger.error(`Auto publish failed: ${(error as Error).message}`),
        );
      }, this.intervalMs);
      this.logger.log(`Auto publishing started at ${this.intervalMs}ms`);
    } else {
      this.logger.log("Auto publishing stopped");
    }
    return this.getStatus();
  }

  getStatus(): ProducerStatus {
    return {
      running: this.timer !== null,
      intervalMs: this.intervalMs,
      publishedCount: this.publishedCount,
    };
  }

  private stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
