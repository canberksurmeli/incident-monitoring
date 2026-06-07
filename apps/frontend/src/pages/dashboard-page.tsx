import { DEFAULT_SORT } from "@incident/shared";
import { useState } from "react";
import { SeverityBars, StatusDonut, TopSources } from "../components/charts";
import { EventDetailModal } from "../components/event-detail-modal";
import { IconActivity, IconAlert, IconBolt, IconCheckCircle } from "../components/icons";
import { MetricCard } from "../components/metric-card";
import { EmptyState, ErrorState, Skeleton } from "../components/states";
import { StreamItem } from "../components/stream-item";
import { useSummary } from "../hooks/use-dashboard";
import { useEvents } from "../hooks/use-events";
import { useRealtime } from "../realtime/use-realtime";

const RECENT_LIMIT = 8;

export function DashboardPage() {
  const summary = useSummary();
  const recent = useEvents({ page: 1, pageSize: RECENT_LIMIT, sort: DEFAULT_SORT });
  const { newEventIds } = useRealtime();
  const [selected, setSelected] = useState<string | null>(null);
  const s = summary.data;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Events"
          value={s?.totalEvents}
          trend="All time"
          tone="blue"
          icon={IconActivity}
          loading={summary.isLoading}
        />
        <MetricCard
          label="Open Events"
          value={s?.openEvents}
          trend="Requires attention"
          tone="open"
          icon={IconAlert}
          loading={summary.isLoading}
        />
        <MetricCard
          label="Critical"
          value={s?.criticalEvents}
          trend="High severity"
          tone="red"
          icon={IconBolt}
          loading={summary.isLoading}
        />
        <MetricCard
          label="Resolved"
          value={s?.resolvedEvents}
          trend="Successfully closed"
          tone="resolved"
          icon={IconCheckCircle}
          loading={summary.isLoading}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Severity Distribution</span>
          </div>
          {s ? <SeverityBars data={s.bySeverity} /> : <Skeleton className="m-5 h-40" />}
        </div>
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Status Breakdown</span>
          </div>
          {s ? <StatusDonut data={s.byStatus} /> : <Skeleton className="m-5 h-40" />}
        </div>
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Top Sources</span>
          </div>
          {s ? <TopSources data={s.bySource} /> : <Skeleton className="m-5 h-40" />}
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">Event Stream</span>
          <span className="font-mono text-[11px] text-faint">Latest {RECENT_LIMIT}</span>
        </div>
        {recent.isLoading && <Skeleton className="m-5 h-40" />}
        {recent.isError && (
          <div className="p-5">
            <ErrorState message="Failed to load events." />
          </div>
        )}
        {recent.data && recent.data.items.length === 0 && (
          <div className="p-5">
            <EmptyState message="No events yet — click “Simulate Event” to publish one." />
          </div>
        )}
        <div className="flex flex-col">
          {recent.data?.items.map((event) => (
            <StreamItem
              key={event.eventId}
              event={event}
              isNew={newEventIds.has(event.eventId)}
              onClick={() => setSelected(event.eventId)}
            />
          ))}
        </div>
      </div>

      <EventDetailModal eventId={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
