import { IncidentStatus, ServiceStatus, Severity } from "@incident/shared";

const BADGE_BASE =
  "inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide";

const SEVERITY_CLASS: Record<Severity, string> = {
  [Severity.CRITICAL]: "text-critical border-critical/30 bg-critical/10",
  [Severity.MAJOR]: "text-major border-major/30 bg-major/10",
  [Severity.WARNING]: "text-warning border-warning/30 bg-warning/10",
  [Severity.INFO]: "text-info border-info/30 bg-info/10",
};

const STATUS_CLASS: Record<IncidentStatus, string> = {
  [IncidentStatus.OPEN]: "text-open border-open/30 bg-open/10",
  [IncidentStatus.ACKNOWLEDGED]: "text-ack border-ack/30 bg-ack/10",
  [IncidentStatus.RESOLVED]: "text-resolved border-resolved/30 bg-resolved/10",
};

const SERVICE_STATUS_CLASS: Record<ServiceStatus, string> = {
  [ServiceStatus.DOWN]: "text-down border-down/30 bg-down/10",
  [ServiceStatus.DEGRADED]: "text-degraded border-degraded/30 bg-degraded/10",
  [ServiceStatus.HEALTHY]: "text-healthy border-healthy/30 bg-healthy/10",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={`${BADGE_BASE} ${SEVERITY_CLASS[severity]}`}>{severity}</span>;
}

export function StatusBadge({ status }: { status: IncidentStatus }) {
  return <span className={`${BADGE_BASE} ${STATUS_CLASS[status]}`}>{status}</span>;
}

export function ServiceStatusBadge({ status }: { status: ServiceStatus }) {
  return <span className={`${BADGE_BASE} ${SERVICE_STATUS_CLASS[status]}`}>{status}</span>;
}
