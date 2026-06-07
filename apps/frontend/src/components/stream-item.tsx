import { type IncidentEvent, Severity } from "@incident/shared";
import { rowUrgencyClass } from "../lib/urgency";
import { SeverityBadge, StatusBadge } from "./badges";
import { RelativeTime } from "./relative-time";

const SEVERITY_VAR: Record<Severity, string> = {
  [Severity.CRITICAL]: "--critical",
  [Severity.MAJOR]: "--major",
  [Severity.WARNING]: "--warning",
  [Severity.INFO]: "--info",
};

export function StreamItem({
  event,
  onClick,
  isNew = false,
}: {
  event: IncidentEvent;
  onClick: () => void;
  isNew?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-3 border-b border-border px-5 py-3 text-left transition last:border-0 hover:bg-elevated ${rowUrgencyClass(event.severity, event.status)} ${isNew ? "animate-event-flash" : ""}`}
    >
      <span
        className="mt-0.5 w-0.5 self-stretch rounded"
        style={{ background: `rgb(var(${SEVERITY_VAR[event.severity]}))` }}
      />
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2">
          <span className="text-[12.5px] font-medium text-text">{event.service}</span>
          <SeverityBadge severity={event.severity} />
          <StatusBadge status={event.status} />
          <span className="ml-auto shrink-0 font-mono text-[10px] text-faint">
            <RelativeTime iso={event.timestamp} />
          </span>
        </div>
        <div className="truncate text-xs text-muted">{event.message}</div>
        <div className="mt-0.5 font-mono text-[10px] text-faint">
          {event.eventId} · {event.source}
        </div>
      </div>
    </button>
  );
}
