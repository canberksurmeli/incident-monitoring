import { DEFAULT_PAGE_SIZE, IncidentStatus, Severity } from "@incident/shared";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SeverityBadge, StatusBadge } from "../components/badges";
import { EventDetailModal } from "../components/event-detail-modal";
import { RelativeTime } from "../components/relative-time";
import { EmptyState, ErrorState, LoadingState } from "../components/states";
import { type EventsFilter, useEvents } from "../hooks/use-events";
import { formatStamp } from "../lib/format";
import { rowUrgencyClass } from "../lib/urgency";
import { useRealtime } from "../realtime/use-realtime";

function readFilter(params: URLSearchParams): EventsFilter {
  const number = (key: string, fallback: number) => {
    const value = Number(params.get(key));
    return Number.isFinite(value) && value > 0 ? value : fallback;
  };
  return {
    severity: (params.get("severity") as Severity) || undefined,
    status: (params.get("status") as IncidentStatus) || undefined,
    source: params.get("source") || undefined,
    service: params.get("service") || undefined,
    search: params.get("search") || undefined,
    page: number("page", 1),
    pageSize: DEFAULT_PAGE_SIZE,
  };
}

export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const filter = readFilter(params);
  const { data, isLoading, isError } = useEvents(filter);
  const { newEventIds } = useRealtime();
  const [selected, setSelected] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(filter.search ?? "");

  // Debounce free-text search into the URL. Only act when the input actually
  // differs from the URL, so unrelated re-renders (e.g. paging) don't reset page.
  useEffect(() => {
    if (searchInput === (filter.search ?? "")) {
      return;
    }
    const handle = setTimeout(() => {
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        if (searchInput) {
          next.set("search", searchInput);
        } else {
          next.delete("search");
        }
        next.set("page", "1");
        return next;
      });
    }, 350);
    return () => clearTimeout(handle);
  }, [searchInput, filter.search, setParams]);

  const update = (key: string, value: string) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
      next.set("page", "1");
      return next;
    });
  };

  const setPage = (page: number) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("page", String(page));
      return next;
    });
  };

  const total = data?.total ?? 0;
  const page = filter.page ?? 1;
  const pageSize = filter.pageSize ?? DEFAULT_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-end gap-3">
        <Select
          label="Severity"
          value={params.get("severity") ?? ""}
          options={Object.values(Severity)}
          onChange={(v) => update("severity", v)}
        />
        <Select
          label="Status"
          value={params.get("status") ?? ""}
          options={Object.values(IncidentStatus)}
          onChange={(v) => update("status", v)}
        />
        <TextFilter
          label="Source"
          value={params.get("source") ?? ""}
          onChange={(v) => update("source", v)}
        />
        <TextFilter
          label="Service"
          value={params.get("service") ?? ""}
          onChange={(v) => update("service", v)}
        />
        <div className="flex-1">
          <label className="mb-1 block text-xs text-muted">Search</label>
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="message or event id…"
            className="input w-full"
          />
        </div>
      </div>

      <div className="card overflow-x-auto p-0">
        {isLoading && <LoadingState />}
        {isError && <ErrorState message="Failed to load events." />}
        {data && data.items.length === 0 && (
          <EmptyState message="No events match the current filters." />
        )}
        {data && data.items.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wide text-faint">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Time</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((event) => (
                <tr
                  key={event.eventId}
                  onClick={() => setSelected(event.eventId)}
                  className={`cursor-pointer border-b border-border/60 hover:bg-elevated ${rowUrgencyClass(event.severity, event.status)} ${newEventIds.has(event.eventId) ? "animate-event-flash" : ""}`}
                >
                  <td className="px-4 py-3 font-mono text-xs">{event.eventId}</td>
                  <td className="px-4 py-3">{event.source}</td>
                  <td className="px-4 py-3 font-mono text-xs">{event.service}</td>
                  <td className="px-4 py-3">
                    <SeverityBadge severity={event.severity} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={event.status} />
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-muted">{event.message}</td>
                  <td
                    className="cursor-default px-4 py-3 text-xs text-faint"
                    title={formatStamp(event.timestamp)}
                  >
                    <RelativeTime iso={event.timestamp} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex items-center justify-between text-sm text-muted">
        <span>{total} events</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="rounded border border-border px-3 py-1.5 disabled:opacity-40"
          >
            Prev
          </button>
          <span className="text-xs">
            Page {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            className="rounded border border-border px-3 py-1.5 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      <EventDetailModal eventId={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs text-muted">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="input">
        <option value="">All</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

function TextFilter({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  return (
    <div>
      <label className="mb-1 block text-xs text-muted">{label}</label>
      <input
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={() => onChange(local)}
        onKeyDown={(e) => e.key === "Enter" && onChange(local)}
        className="input w-32"
        placeholder="any"
      />
    </div>
  );
}
