import { EventsListResponse, EventsQuery, IncidentEvent, IncidentStatus } from "@incident/shared";
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { RealtimeService } from "../realtime/realtime.service";
import { LiveStateService } from "../state/live-state.service";
import { EventRepository } from "./event.repository";

/**
 * Event reads and the API-driven status update. The status update is the one
 * write-path that originates from the API: Postgres is changed inside a
 * transaction; Redis counters/state and the realtime push happen after commit
 * (Redis is a derived cache we never adjust for a change that might roll back).
 */
@Injectable()
export class EventsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly events: EventRepository,
    private readonly liveState: LiveStateService,
    private readonly realtime: RealtimeService,
  ) {}

  async getEvents(query: EventsQuery): Promise<EventsListResponse> {
    const { items, total } = await this.events.findMany(query);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async getEvent(eventId: string): Promise<IncidentEvent> {
    const event = await this.events.findById(eventId);
    if (!event) {
      throw new NotFoundException(`Event ${eventId} not found`);
    }
    return event;
  }

  async updateStatus(eventId: string, status: IncidentStatus): Promise<IncidentEvent> {
    const change = await this.dataSource.transaction((manager) =>
      this.events.updateStatus(eventId, status, manager),
    );
    if (!change) {
      throw new NotFoundException(`Event ${eventId} not found`);
    }

    const updated = await this.getEvent(eventId);

    // Same status → idempotent no-op: no counter movement, no push.
    if (change.previousStatus !== change.newStatus) {
      await this.liveState.onStatusChanged(updated, change.previousStatus);
      this.realtime.emitEventUpdated(updated);
    }
    return updated;
  }
}
