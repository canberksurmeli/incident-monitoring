import { IncidentStatus, Severity } from "@incident/shared";

/** Namespaced Redis keys for live state and counters. */
export const RedisKeys = {
  service: (name: string) => `service:${name}`,
  services: "services",
  severityCount: (severity: Severity) => `severity:${severity}:count`,
  statusCount: (status: IncidentStatus) => `status:${status}:count`,
  sources: "sources",
  sourceCount: (source: string) => `source:${source}:count`,
  eventsTotal: "events:total",
  recentEvents: "recent:events",
  summaryCache: "cache:summary",
} as const;
