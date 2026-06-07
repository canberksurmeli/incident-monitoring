import { IncidentEvent, Severity } from "@incident/shared";
import { Injectable } from "@nestjs/common";
import { LiveStateService } from "../state/live-state.service";

const RECENT_LIMIT = 15;

/**
 * Gathers a compact, grounded context block from our OWN services (summary,
 * service health, recent events) so answers are based on real, current data —
 * portable across providers (no reliance on model-specific tool calling).
 */
@Injectable()
export class ContextBuilder {
  constructor(private readonly liveState: LiveStateService) {}

  async build(): Promise<string> {
    const [summary, services, recent] = await Promise.all([
      this.liveState.buildSummary(),
      this.liveState.getServices(),
      this.liveState.getRecentEvents(RECENT_LIMIT),
    ]);

    const severityLine = Object.entries(summary.bySeverity)
      .map(([key, value]) => `${key}=${value}`)
      .join(", ");
    const statusLine = Object.entries(summary.byStatus)
      .map(([key, value]) => `${key}=${value}`)
      .join(", ");

    const serviceLines = services.length
      ? services
          .map(
            (s) =>
              `- ${s.name}: ${s.status}, latest severity ${s.latestSeverity}, ` +
              `${s.openIncidentCount} open incidents, last event ${s.lastEventTime}`,
          )
          .join("\n")
      : "- (no services have reported yet)";

    const criticalLines = recent.filter((e) => e.severity === Severity.CRITICAL).map(formatEvent);

    return [
      `Total events: ${summary.totalEvents}`,
      `Open events: ${summary.openEvents}`,
      `Critical events: ${summary.criticalEvents}`,
      `Events by severity: ${severityLine}`,
      `Events by status: ${statusLine}`,
      "Services:",
      serviceLines,
      "Recent critical events:",
      criticalLines.length ? criticalLines.join("\n") : "- (none)",
    ].join("\n");
  }
}

function formatEvent(event: IncidentEvent): string {
  return `- ${event.eventId} ${event.service}: ${event.message} (${event.status})`;
}
