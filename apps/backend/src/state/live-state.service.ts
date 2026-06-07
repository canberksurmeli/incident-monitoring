import {
  DashboardSummary,
  IncidentEvent,
  IncidentStatus,
  ServiceHealth,
  ServiceStatus,
  ServiceSummary,
  Severity,
} from "@incident/shared";
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";
import { EventRepository, ServiceRollup } from "../events/event.repository";
import { RedisService } from "../redis/redis.service";
import { RedisKeys } from "./redis-keys";
import { deriveServiceStatus } from "./service-status";

const ALL_SEVERITIES = Object.values(Severity);
const ALL_STATUSES = Object.values(IncidentStatus);

/**
 * Owns Redis live state: aggregated counters, per-service health, recent events,
 * and the cached summary. Postgres is the source of truth; this cache is
 * incremental for fast reads and rebuilt from Postgres on startup / recovery.
 */
@Injectable()
export class LiveStateService implements OnApplicationBootstrap {
  private readonly logger = new Logger(LiveStateService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly redis: RedisService,
    private readonly events: EventRepository,
  ) {}

  /** Warm the cache from Postgres once the app (and DB) is ready. */
  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.rebuildFromPostgres();
    } catch (error) {
      this.logger.warn(`Initial live-state rebuild failed: ${(error as Error).message}`);
    }
  }

  /** Rebuild all counters and service hashes from Postgres (startup + recovery). */
  async rebuildFromPostgres(): Promise<void> {
    const [total, bySeverity, byStatus, bySource, rollups] = await Promise.all([
      this.events.countTotal(),
      this.events.countBy("severity"),
      this.events.countBy("status"),
      this.events.countBy("source"),
      this.events.serviceRollups(),
    ]);

    await this.redis.safe(
      async () => {
        const pipeline = this.redis.client.pipeline();
        pipeline.set(RedisKeys.eventsTotal, String(total));
        for (const severity of ALL_SEVERITIES) {
          pipeline.set(RedisKeys.severityCount(severity), String(bySeverity[severity] ?? 0));
        }
        for (const status of ALL_STATUSES) {
          pipeline.set(RedisKeys.statusCount(status), String(byStatus[status] ?? 0));
        }
        pipeline.del(RedisKeys.sources);
        for (const [source, count] of Object.entries(bySource)) {
          pipeline.sadd(RedisKeys.sources, source);
          pipeline.set(RedisKeys.sourceCount(source), String(count));
        }
        pipeline.del(RedisKeys.services);
        for (const rollup of rollups) {
          pipeline.sadd(RedisKeys.services, rollup.name);
          pipeline.hset(RedisKeys.service(rollup.name), this.serviceHashFields(rollup));
        }
        pipeline.del(RedisKeys.summaryCache);
        await pipeline.exec();
      },
      undefined,
      "rebuildFromPostgres",
    );
    this.logger.log(
      `Live state rebuilt from Postgres (${total} events, ${rollups.length} services)`,
    );
  }

  /** Apply a newly-ingested event (only called when a row was actually inserted). */
  async onEventIngested(event: IncidentEvent): Promise<void> {
    await this.redis.safe(
      async () => {
        const pipeline = this.redis.client.pipeline();
        pipeline.incr(RedisKeys.eventsTotal);
        pipeline.incr(RedisKeys.severityCount(event.severity));
        pipeline.incr(RedisKeys.statusCount(event.status));
        pipeline.sadd(RedisKeys.services, event.service);
        pipeline.sadd(RedisKeys.sources, event.source);
        pipeline.incr(RedisKeys.sourceCount(event.source));
        pipeline.lpush(RedisKeys.recentEvents, JSON.stringify(event));
        pipeline.ltrim(RedisKeys.recentEvents, 0, this.config.REDIS_RECENT_EVENTS_LIMIT - 1);
        pipeline.del(RedisKeys.summaryCache);
        await pipeline.exec();
      },
      undefined,
      "onEventIngested",
    );
    await this.refreshServiceHash(event.service);
  }

  /** Apply an API status change: move the status counter and refresh the service. */
  async onStatusChanged(event: IncidentEvent, previousStatus: IncidentStatus): Promise<void> {
    if (previousStatus !== event.status) {
      await this.redis.safe(
        async () => {
          const pipeline = this.redis.client.pipeline();
          pipeline.decr(RedisKeys.statusCount(previousStatus));
          pipeline.incr(RedisKeys.statusCount(event.status));
          pipeline.del(RedisKeys.summaryCache);
          await pipeline.exec();
        },
        undefined,
        "onStatusChanged",
      );
    }
    await this.refreshServiceHash(event.service);
  }

  /** Recompute one service's health hash from Postgres (authoritative). */
  private async refreshServiceHash(service: string): Promise<void> {
    const rollup = await this.events.serviceRollup(service);
    if (!rollup) {
      return;
    }
    await this.redis.safe(
      async () => {
        await this.redis.client.hset(RedisKeys.service(service), this.serviceHashFields(rollup));
      },
      undefined,
      "refreshServiceHash",
    );
  }

  private serviceHashFields(rollup: ServiceRollup): Record<string, string> {
    return {
      status: deriveServiceStatus(rollup.unresolvedSeverities),
      lastEventTime: rollup.lastEventTime,
      latestSeverity: rollup.latestSeverity,
      openIncidentCount: String(rollup.openIncidentCount),
      totalEvents: String(rollup.totalEvents),
    };
  }

  /** Recent events for the dashboard feed (newest first). */
  async getRecentEvents(limit: number): Promise<IncidentEvent[]> {
    const raw = await this.redis.safe(
      () => this.redis.client.lrange(RedisKeys.recentEvents, 0, limit - 1),
      [] as string[],
      "getRecentEvents",
    );
    return raw.map((item) => JSON.parse(item) as IncidentEvent);
  }

  /** Full per-service health for the Service Status page. */
  async getServices(): Promise<ServiceHealth[]> {
    const names = await this.redis.safe(
      () => this.redis.client.smembers(RedisKeys.services),
      [] as string[],
      "getServices",
    );
    if (names.length === 0) {
      return [];
    }
    const services = await Promise.all(names.map((name) => this.readServiceHealth(name)));
    return services.filter((s): s is ServiceHealth => s !== null);
  }

  private async readServiceHealth(name: string): Promise<ServiceHealth | null> {
    const hash = await this.redis.safe(
      () => this.redis.client.hgetall(RedisKeys.service(name)),
      {} as Record<string, string>,
      "readServiceHealth",
    );
    if (!hash.status || !hash.lastEventTime) {
      return null;
    }
    return {
      name,
      status: hash.status as ServiceStatus,
      lastEventTime: hash.lastEventTime,
      latestSeverity: hash.latestSeverity as Severity,
      openIncidentCount: Number(hash.openIncidentCount ?? 0),
      totalEvents: Number(hash.totalEvents ?? 0),
    };
  }

  /** Assemble the dashboard summary from Redis counters + service hashes. */
  async buildSummary(): Promise<DashboardSummary> {
    const keys = [
      RedisKeys.eventsTotal,
      ...ALL_SEVERITIES.map((s) => RedisKeys.severityCount(s)),
      ...ALL_STATUSES.map((s) => RedisKeys.statusCount(s)),
    ];
    const values = await this.redis.safe(
      () => this.redis.client.mget(keys),
      keys.map(() => null),
      "buildSummary",
    );

    const lookup = new Map(keys.map((key, i) => [key, Number(values[i] ?? 0)]));
    const bySeverity = ALL_SEVERITIES.reduce(
      (acc, s) => {
        acc[s] = lookup.get(RedisKeys.severityCount(s)) ?? 0;
        return acc;
      },
      {} as Record<Severity, number>,
    );
    const byStatus = ALL_STATUSES.reduce(
      (acc, s) => {
        acc[s] = lookup.get(RedisKeys.statusCount(s)) ?? 0;
        return acc;
      },
      {} as Record<IncidentStatus, number>,
    );

    const services = await this.getServices();
    const serviceSummaries: ServiceSummary[] = services.map((s) => ({
      name: s.name,
      status: s.status,
      lastEventTime: s.lastEventTime,
    }));

    const bySource = await this.buildSourceCounts();

    return {
      totalEvents: lookup.get(RedisKeys.eventsTotal) ?? 0,
      openEvents: byStatus[IncidentStatus.OPEN] ?? 0,
      criticalEvents: bySeverity[Severity.CRITICAL] ?? 0,
      resolvedEvents: byStatus[IncidentStatus.RESOLVED] ?? 0,
      bySeverity,
      byStatus,
      bySource,
      services: serviceSummaries,
    };
  }

  private async buildSourceCounts(): Promise<Record<string, number>> {
    const names = await this.redis.safe(
      () => this.redis.client.smembers(RedisKeys.sources),
      [] as string[],
      "buildSourceCounts:list",
    );
    if (names.length === 0) {
      return {};
    }
    const counts = await this.redis.safe(
      () => this.redis.client.mget(names.map((n) => RedisKeys.sourceCount(n))),
      names.map(() => null),
      "buildSourceCounts:values",
    );
    return names.reduce<Record<string, number>>((acc, name, i) => {
      acc[name] = Number(counts[i] ?? 0);
      return acc;
    }, {});
  }
}
