import { Injectable } from "@nestjs/common";
import { HealthCheckError, HealthIndicator, HealthIndicatorResult } from "@nestjs/terminus";
import { RedisService } from "../redis/redis.service";

/** Terminus indicator backed by a Redis PING. */
@Injectable()
export class RedisHealthIndicator extends HealthIndicator {
  constructor(private readonly redis: RedisService) {
    super();
  }

  async check(key: string): Promise<HealthIndicatorResult> {
    const healthy = await this.redis.isHealthy();
    const result = this.getStatus(key, healthy);
    if (healthy) {
      return result;
    }
    throw new HealthCheckError("Redis unavailable", result);
  }
}
