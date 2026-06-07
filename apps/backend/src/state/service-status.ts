import { ServiceStatus, Severity } from "@incident/shared";

/**
 * Pure derivation of a service's health from its UNRESOLVED incident severities
 * (status OPEN or ACKNOWLEDGED). Kept pure so it is unit-testable and reused by
 * both live updates and rebuilds.
 *
 * - any unresolved CRITICAL            → DOWN
 * - else any unresolved MAJOR/WARNING  → DEGRADED
 * - otherwise                          → HEALTHY
 */
export function deriveServiceStatus(unresolvedSeverities: readonly Severity[]): ServiceStatus {
  if (unresolvedSeverities.includes(Severity.CRITICAL)) {
    return ServiceStatus.DOWN;
  }
  if (
    unresolvedSeverities.includes(Severity.MAJOR) ||
    unresolvedSeverities.includes(Severity.WARNING)
  ) {
    return ServiceStatus.DEGRADED;
  }
  return ServiceStatus.HEALTHY;
}
