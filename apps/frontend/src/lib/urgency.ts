import { IncidentStatus, Severity } from "@incident/shared";

const RANK: Record<Severity, number> = {
  [Severity.CRITICAL]: 3,
  [Severity.MAJOR]: 2,
  [Severity.WARNING]: 1,
  [Severity.INFO]: 0,
};

const TINT: Record<number, string> = {
  3: "bg-critical/10",
  2: "bg-major/10",
  1: "bg-warning/10",
  0: "bg-warning/5",
};

/**
 * Ambient row highlight by urgency. Severity drives the color; ACKNOWLEDGED calms
 * it one notch (being handled); RESOLVED and INFO are not highlighted (done /
 * informational). Tints are kept faint so text stays readable.
 */
export function rowUrgencyClass(severity: Severity, status: IncidentStatus): string {
  if (status === IncidentStatus.RESOLVED || severity === Severity.INFO) {
    return "";
  }
  const rank = status === IncidentStatus.ACKNOWLEDGED ? RANK[severity] - 1 : RANK[severity];
  return TINT[rank] ?? "";
}
