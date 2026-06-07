import { IncidentEvent, RealtimeMessage, RealtimeMessageType } from "@incident/shared";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { Server } from "socket.io";
import { APP_CONFIG } from "../config/config.module";
import { AppConfig } from "../config/config.schema";
import { LiveStateService } from "../state/live-state.service";

/** Event name all realtime messages are broadcast under. */
export const REALTIME_EVENT = "message";

/**
 * Emits typed realtime messages to connected dashboards. Summary pushes are
 * debounced so a burst of events collapses into a single broadcast.
 */
@Injectable()
export class RealtimeService {
  private readonly logger = new Logger(RealtimeService.name);
  private server: Server | null = null;
  private summaryTimer: NodeJS.Timeout | null = null;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly liveState: LiveStateService,
  ) {}

  bind(server: Server): void {
    this.server = server;
  }

  emitEventCreated(event: IncidentEvent): void {
    this.broadcast({ type: RealtimeMessageType.EVENT_CREATED, payload: event });
    this.scheduleSummaryUpdate();
  }

  emitEventUpdated(event: IncidentEvent): void {
    this.broadcast({ type: RealtimeMessageType.EVENT_UPDATED, payload: event });
    this.scheduleSummaryUpdate();
  }

  /** Debounced summary broadcast (rebuilds the summary then pushes it once). */
  scheduleSummaryUpdate(): void {
    if (this.summaryTimer) {
      return;
    }
    this.summaryTimer = setTimeout(() => {
      this.summaryTimer = null;
      void this.pushSummary();
    }, this.config.REALTIME_SUMMARY_DEBOUNCE_MS);
  }

  private async pushSummary(): Promise<void> {
    try {
      const summary = await this.liveState.buildSummary();
      this.broadcast({ type: RealtimeMessageType.SUMMARY_UPDATED, payload: summary });
    } catch (error) {
      this.logger.warn(`Summary push failed: ${(error as Error).message}`);
    }
  }

  private broadcast(message: RealtimeMessage): void {
    this.server?.emit(REALTIME_EVENT, message);
  }
}
