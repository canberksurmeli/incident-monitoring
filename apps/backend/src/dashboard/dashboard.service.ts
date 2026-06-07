import { DashboardSummary, ServiceHealth } from "@incident/shared";
import { Inject, Injectable } from "@nestjs/common";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";
import { RedisService } from "../redis/redis.service";
import { LiveStateService } from "../state/live-state.service";
import { RedisKeys } from "../state/redis-keys";

/**
 * Serves the dashboard summary from Redis live state with a short-TTL read cache
 * (`cache:summary`). On a cache miss the summary is rebuilt from the counters.
 */
@Injectable()
export class DashboardService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly redis: RedisService,
    private readonly liveState: LiveStateService,
  ) {}

  async getSummary(): Promise<DashboardSummary> {
    const cached = await this.redis.safe(
      () => this.redis.client.get(RedisKeys.summaryCache),
      null,
      "summaryCacheRead",
    );
    if (cached) {
      return JSON.parse(cached) as DashboardSummary;
    }

    const summary = await this.liveState.buildSummary();
    await this.redis.safe(
      () =>
        this.redis.client.set(
          RedisKeys.summaryCache,
          JSON.stringify(summary),
          "EX",
          this.config.SUMMARY_CACHE_TTL_SECONDS,
        ),
      "OK",
      "summaryCacheWrite",
    );
    return summary;
  }

  getServices(): Promise<ServiceHealth[]> {
    return this.liveState.getServices();
  }
}
