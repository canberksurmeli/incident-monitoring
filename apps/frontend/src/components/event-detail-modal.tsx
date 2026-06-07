import { IncidentStatus } from "@incident/shared";
import { useAuth } from "../auth/use-auth";
import { useEvent } from "../hooks/use-events";
import { useUpdateStatus } from "../hooks/use-update-status";
import { formatTime } from "../lib/format";
import { SeverityBadge, StatusBadge } from "./badges";
import { LoadingState } from "./states";

const STATUS_OPTIONS = Object.values(IncidentStatus);

export function EventDetailModal({
  eventId,
  onClose,
}: {
  eventId: string | null;
  onClose: () => void;
}) {
  const { isAdmin } = useAuth();
  const { data: event, isLoading } = useEvent(eventId);
  const updateStatus = useUpdateStatus();

  if (!eventId) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-border bg-surface p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-mono text-base font-bold">{eventId}</h2>
          <button type="button" onClick={onClose} className="text-muted hover:text-text">
            ✕
          </button>
        </div>

        {isLoading || !event ? (
          <LoadingState />
        ) : (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <SeverityBadge severity={event.severity} />
              <StatusBadge status={event.status} />
            </div>
            <p className="text-text">{event.message}</p>
            <dl className="grid grid-cols-2 gap-3 text-muted">
              <Field label="Source" value={event.source} />
              <Field label="Service" value={event.service} />
              <Field label="Timestamp" value={formatTime(event.timestamp)} />
            </dl>

            {isAdmin ? (
              <div className="border-t border-border pt-4">
                <div className="mb-2 text-xs uppercase tracking-wide text-faint">Update status</div>
                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      disabled={status === event.status || updateStatus.isPending}
                      onClick={() => updateStatus.mutate({ eventId, status })}
                      className="rounded border border-border px-3 py-1.5 text-xs transition hover:border-primary disabled:opacity-40"
                    >
                      {status}
                    </button>
                  ))}
                </div>
                {updateStatus.isError && (
                  <p className="mt-2 text-xs text-critical">Failed to update status.</p>
                )}
              </div>
            ) : (
              <p className="border-t border-border pt-4 text-xs text-faint">
                Read-only — sign in as ADMIN to change status.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wide text-faint">{label}</dt>
      <dd className="text-text">{value}</dd>
    </div>
  );
}
