import type { IncidentEvent } from "@incident/shared";

const COLUMNS: (keyof IncidentEvent)[] = [
  "eventId",
  "source",
  "service",
  "severity",
  "status",
  "message",
  "timestamp",
];

function escapeCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/** Download a list of events as a CSV file (client-side, no backend round-trip). */
export function exportEventsCsv(events: readonly IncidentEvent[], filename = "events.csv"): void {
  const header = COLUMNS.join(",");
  const rows = events.map((event) =>
    COLUMNS.map((col) => escapeCell(String(event[col]))).join(","),
  );
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
