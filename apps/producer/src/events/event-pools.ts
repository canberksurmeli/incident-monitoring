import { Severity } from "@incident/shared";

/**
 * Producer-local constants. Per the type-placement rule these belong to the
 * producer (the pool of synthetic values it draws from), not to `@incident/shared`.
 */

export const SOURCES = ["ATS", "SCADA", "NMS", "OSS", "BSS"] as const;

export const SERVICES = [
  "route-service",
  "signal-service",
  "power-service",
  "comms-service",
  "billing-service",
  "auth-service",
] as const;

/**
 * Message templates grouped by severity so generated messages read plausibly
 * for the severity they carry.
 */
export const MESSAGE_TEMPLATES: Readonly<Record<Severity, readonly string[]>> = {
  [Severity.INFO]: [
    "Service heartbeat received",
    "Configuration reloaded successfully",
    "Scheduled maintenance window started",
    "Health check passed",
  ],
  [Severity.WARNING]: [
    "Elevated response latency detected",
    "Queue depth approaching threshold",
    "Retry rate above baseline",
    "Cache hit ratio degraded",
  ],
  [Severity.MAJOR]: [
    "Partial outage on upstream dependency",
    "Connection pool exhausted",
    "Replication lag exceeded limit",
    "Throughput dropped below SLA",
  ],
  [Severity.CRITICAL]: [
    "Route locking failed",
    "Service unreachable",
    "Data integrity check failed",
    "Primary node down",
  ],
};
