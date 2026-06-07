import {
  DEFAULT_SORT,
  EventsQuery,
  IncidentEvent,
  IncidentStatus,
  Severity,
} from "@incident/shared";
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Brackets, EntityManager, Repository } from "typeorm";
import { EventEntity } from "./event.entity";

const UNRESOLVED_STATUSES = [IncidentStatus.OPEN, IncidentStatus.ACKNOWLEDGED];
const SORTABLE_COLUMNS = new Set([
  "timestamp",
  "severity",
  "status",
  "source",
  "service",
  "eventId",
]);

export interface StatusChange {
  readonly previousStatus: IncidentStatus;
  readonly newStatus: IncidentStatus;
}

export interface ServiceRollup {
  readonly name: string;
  readonly latestSeverity: Severity;
  readonly lastEventTime: string;
  readonly openIncidentCount: number;
  readonly totalEvents: number;
  readonly unresolvedSeverities: Severity[];
}

function toIncidentEvent(entity: EventEntity): IncidentEvent {
  return {
    eventId: entity.eventId,
    source: entity.source,
    service: entity.service,
    severity: entity.severity,
    message: entity.message,
    status: entity.status,
    timestamp: entity.timestamp.toISOString(),
  };
}

/** Data-access layer for events (TypeORM). Owns all SQL; queries are parameterized. */
@Injectable()
export class EventRepository {
  constructor(
    @InjectRepository(EventEntity)
    private readonly repo: Repository<EventEntity>,
  ) {}

  /**
   * Idempotent insert by `eventId` (`ON CONFLICT DO NOTHING`). Returns whether a
   * row was newly inserted so ingestion increments counters only on real inserts.
   * A re-delivered duplicate never clobbers an API-applied `status`.
   */
  async insertIfNew(event: IncidentEvent, manager?: EntityManager): Promise<boolean> {
    const repo = manager ? manager.getRepository(EventEntity) : this.repo;
    const result = await repo
      .createQueryBuilder()
      .insert()
      .into(EventEntity)
      .values({
        eventId: event.eventId,
        source: event.source,
        service: event.service,
        severity: event.severity,
        status: event.status,
        message: event.message,
        timestamp: new Date(event.timestamp),
      })
      .orIgnore()
      .returning("*")
      .execute();
    return result.raw.length > 0;
  }

  /** In-place status change. Returns previous + new status, or null if not found. */
  async updateStatus(
    eventId: string,
    status: IncidentStatus,
    manager: EntityManager,
  ): Promise<StatusChange | null> {
    const repo = manager.getRepository(EventEntity);
    const existing = await repo.findOne({ where: { eventId } });
    if (!existing) {
      return null;
    }
    const previousStatus = existing.status;
    if (previousStatus !== status) {
      await repo.update({ eventId }, { status });
    }
    return { previousStatus, newStatus: status };
  }

  async findById(eventId: string): Promise<IncidentEvent | null> {
    const entity = await this.repo.findOne({ where: { eventId } });
    return entity ? toIncidentEvent(entity) : null;
  }

  /** Filtered, searched, paginated, sorted list. */
  async findMany(query: EventsQuery): Promise<{ items: IncidentEvent[]; total: number }> {
    const qb = this.repo.createQueryBuilder("e");

    if (query.severity) {
      qb.andWhere("e.severity = :severity", { severity: query.severity });
    }
    if (query.status) {
      qb.andWhere("e.status = :status", { status: query.status });
    }
    if (query.source) {
      qb.andWhere("e.source = :source", { source: query.source });
    }
    if (query.service) {
      qb.andWhere("e.service = :service", { service: query.service });
    }
    if (query.search) {
      qb.andWhere(
        new Brackets((w) => {
          w.where("e.message ILIKE :search", { search: `%${query.search}%` }).orWhere(
            "e.eventId ILIKE :search",
            { search: `%${query.search}%` },
          );
        }),
      );
    }

    const [column, direction] = parseSort(query.sort);
    qb.orderBy(`e.${column}`, direction);

    qb.skip((query.page - 1) * query.pageSize).take(query.pageSize);

    const [entities, total] = await qb.getManyAndCount();
    return { items: entities.map(toIncidentEvent), total };
  }

  async countTotal(): Promise<number> {
    return this.repo.count();
  }

  async countBy(field: "severity" | "status" | "source"): Promise<Record<string, number>> {
    const rows = await this.repo
      .createQueryBuilder("e")
      .select(`e.${field}`, "key")
      .addSelect("COUNT(*)", "count")
      .groupBy(`e.${field}`)
      .getRawMany<{ key: string; count: string }>();
    return rows.reduce<Record<string, number>>((acc, row) => {
      acc[row.key] = Number(row.count);
      return acc;
    }, {});
  }

  /** Per-service rollup for every service (rebuild Redis live state from Postgres). */
  async serviceRollups(): Promise<ServiceRollup[]> {
    const names = await this.repo
      .createQueryBuilder("e")
      .select("DISTINCT e.service", "service")
      .getRawMany<{ service: string }>();

    const rollups: ServiceRollup[] = [];
    for (const { service } of names) {
      const rollup = await this.serviceRollup(service);
      if (rollup) {
        rollups.push(rollup);
      }
    }
    return rollups;
  }

  /** Rollup for a single service; null if it has never reported. */
  async serviceRollup(service: string): Promise<ServiceRollup | null> {
    const latest = await this.repo.findOne({
      where: { service },
      order: { timestamp: "DESC" },
    });
    if (!latest) {
      return null;
    }
    const openIncidentCount = await this.repo
      .createQueryBuilder("e")
      .where("e.service = :service", { service })
      .andWhere("e.status IN (:...statuses)", { statuses: UNRESOLVED_STATUSES })
      .getCount();
    const totalEvents = await this.repo.count({ where: { service } });
    return {
      name: service,
      latestSeverity: latest.severity,
      lastEventTime: latest.timestamp.toISOString(),
      openIncidentCount,
      totalEvents,
      unresolvedSeverities: await this.unresolvedSeverities(service),
    };
  }

  /** Distinct severities of unresolved incidents for a service (status derivation). */
  async unresolvedSeverities(service: string): Promise<Severity[]> {
    const rows = await this.repo
      .createQueryBuilder("e")
      .select("DISTINCT e.severity", "severity")
      .where("e.service = :service", { service })
      .andWhere("e.status IN (:...statuses)", { statuses: UNRESOLVED_STATUSES })
      .getRawMany<{ severity: Severity }>();
    return rows.map((row) => row.severity);
  }
}

function parseSort(sort: string): [string, "ASC" | "DESC"] {
  const [rawField, rawDir] = (sort || DEFAULT_SORT).split(":");
  const field = SORTABLE_COLUMNS.has(rawField) ? rawField : "timestamp";
  const direction = rawDir?.toLowerCase() === "asc" ? "ASC" : "DESC";
  return [field, direction];
}
