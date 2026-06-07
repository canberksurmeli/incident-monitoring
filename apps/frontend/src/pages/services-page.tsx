import { type ServiceHealth, ServiceStatus } from "@incident/shared";
import type { ReactNode } from "react";
import { ServiceStatusBadge, SeverityBadge } from "../components/badges";
import { EmptyState, ErrorState, Skeleton } from "../components/states";
import { useServices } from "../hooks/use-dashboard";
import { formatStamp } from "../lib/format";

const STATUS_ORDER: Record<ServiceStatus, number> = {
  [ServiceStatus.DOWN]: 0,
  [ServiceStatus.DEGRADED]: 1,
  [ServiceStatus.HEALTHY]: 2,
};

const ACCENT_VAR: Record<ServiceStatus, string> = {
  [ServiceStatus.DOWN]: "--down",
  [ServiceStatus.DEGRADED]: "--degraded",
  [ServiceStatus.HEALTHY]: "--healthy",
};

export function ServicesPage() {
  const { data, isLoading, isError } = useServices();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-44" />
        ))}
      </div>
    );
  }
  if (isError) {
    return <ErrorState message="Failed to load services." />;
  }
  if (!data || data.length === 0) {
    return <EmptyState message="No services have reported yet." />;
  }

  const sorted = [...data].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
      {sorted.map((service) => (
        <ServiceCard key={service.name} service={service} />
      ))}
    </div>
  );
}

function ServiceCard({ service }: { service: ServiceHealth }) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-surface p-5 transition hover:border-muted/30">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-[15px] font-medium text-text">{service.name}</span>
        <ServiceStatusBadge status={service.status} />
      </div>

      <Row label="Open incidents">
        <span className="font-mono text-[13px] font-bold text-critical">
          {service.openIncidentCount}
        </span>
      </Row>
      <Row label="Total events">
        <span className="font-mono text-[13px] font-bold text-muted">{service.totalEvents}</span>
      </Row>
      <Row label="Latest severity">
        <SeverityBadge severity={service.latestSeverity} />
      </Row>
      <Row label="Last event" last>
        <span className="font-mono text-[12px] text-muted">
          {formatStamp(service.lastEventTime)}
        </span>
      </Row>

      <span
        className="absolute inset-x-0 bottom-0 h-0.5"
        style={{ background: `rgb(var(${ACCENT_VAR[service.status]}))` }}
      />
    </div>
  );
}

function Row({ label, children, last }: { label: string; children: ReactNode; last?: boolean }) {
  return (
    <div
      className={`flex items-center justify-between py-2.5 text-[13px] ${
        last ? "" : "border-b border-border"
      }`}
    >
      <span className="text-muted">{label}</span>
      {children}
    </div>
  );
}
