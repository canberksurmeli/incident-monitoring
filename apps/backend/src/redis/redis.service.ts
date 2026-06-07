import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import Redis from "ioredis";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";

/**
 * Owns the ioredis connection. Redis is a derived cache, so callers use
 * `safe()` to degrade gracefully: a Redis failure is logged and returns a
 * fallback rather than propagating (the source of truth is Postgres).
 */
@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  readonly client: Redis;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.client = new Redis({
      host: config.REDIS_HOST,
      port: config.REDIS_PORT,
      lazyConnect: false,
      maxRetriesPerRequest: 2,
      retryStrategy: (times) => Math.min(times * 200, 3000),
    });
    this.client.on("error", (error) => this.logger.warn(`Redis error: ${error.message}`));
  }

  onModuleInit(): void {
    this.client.on("ready", () => this.logger.log("Redis connected"));
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.quit().catch(() => undefined);
  }

  async isHealthy(): Promise<boolean> {
    try {
      const pong = await this.client.ping();
      return pong === "PONG";
    } catch {
      return false;
    }
  }

  /**
   * Runs a Redis operation, returning `fallback` (and logging) on failure so a
   * cache outage degrades gracefully instead of breaking the request.
   */
  async safe<T>(operation: () => Promise<T>, fallback: T, context: string): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      this.logger.warn(`Redis ${context} failed: ${(error as Error).message}`);
      return fallback;
    }
  }
}
