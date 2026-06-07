import { IncidentStatus, Severity } from "@incident/shared";

const SEVERITY_VAR: Record<Severity, string> = {
  [Severity.CRITICAL]: "--critical",
  [Severity.MAJOR]: "--major",
  [Severity.WARNING]: "--warning",
  [Severity.INFO]: "--info",
};

const STATUS_VAR: Record<IncidentStatus, string> = {
  [IncidentStatus.OPEN]: "--open",
  [IncidentStatus.ACKNOWLEDGED]: "--ack",
  [IncidentStatus.RESOLVED]: "--resolved",
};

const color = (cssVar: string) => `rgb(var(${cssVar}))`;
const tint = (cssVar: string, alpha: number) => `rgb(var(${cssVar}) / ${alpha})`;

/** Severity distribution — vertical bars with value labels and a legend (mockup style). */
export function SeverityBars({ data }: { data: Record<Severity, number> }) {
  const severities = Object.values(Severity);
  const max = Math.max(1, ...severities.map((s) => data[s] ?? 0));
  const MAX_BAR = 96;
  return (
    <div className="px-5 pb-5 pt-4">
      <div className="flex items-end gap-2.5">
        {severities.map((severity) => {
          const value = data[severity] ?? 0;
          return (
            <div key={severity} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="font-mono text-[11px] text-muted">{value}</span>
              <div
                className="w-full rounded-t transition-[height] duration-500"
                style={{
                  height: `${Math.max((value / max) * MAX_BAR, 4)}px`,
                  background: color(SEVERITY_VAR[severity]),
                }}
              />
              <span className="text-[10px] tracking-wide text-faint">{severity}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3.5">
        {severities.map((severity) => (
          <Legend key={severity} cssVar={SEVERITY_VAR[severity]} label={severity} />
        ))}
      </div>
    </div>
  );
}

/** Status breakdown — SVG donut + legend (mockup style). */
export function StatusDonut({ data }: { data: Record<IncidentStatus, number> }) {
  const statuses = Object.values(IncidentStatus);
  const total = statuses.reduce((sum, s) => sum + (data[s] ?? 0), 0);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const segments = statuses.map((status) => {
    const value = data[status] ?? 0;
    const fraction = total > 0 ? value / total : 0;
    const dash = fraction * circumference;
    const seg = { status, dash, gap: circumference - dash, offset };
    offset -= dash;
    return seg;
  });

  return (
    <div className="flex items-center gap-5 p-5">
      <svg width="104" height="104" viewBox="0 0 100 100" className="shrink-0">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={tint("--border", 1)}
          strokeWidth="12"
        />
        {total > 0 &&
          segments.map((s) => (
            <circle
              key={s.status}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={color(STATUS_VAR[s.status])}
              strokeWidth="12"
              strokeDasharray={`${s.dash} ${s.gap}`}
              strokeDashoffset={s.offset}
              transform="rotate(-90 50 50)"
            />
          ))}
        <text
          x="50"
          y="48"
          textAnchor="middle"
          style={{
            fill: color("--text"),
            fontSize: 17,
            fontWeight: 700,
            fontFamily: "Space Mono, monospace",
          }}
        >
          {total}
        </text>
        <text x="50" y="61" textAnchor="middle" style={{ fill: color("--faint"), fontSize: 8 }}>
          events
        </text>
      </svg>
      <div className="flex flex-1 flex-col gap-2.5">
        {statuses.map((status) => (
          <div key={status} className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: color(STATUS_VAR[status]) }}
            />
            <span className="flex-1 text-xs text-muted">{status}</span>
            <span
              className="font-mono text-xs font-bold"
              style={{ color: color(STATUS_VAR[status]) }}
            >
              {data[status] ?? 0}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Top sources — horizontal bars (mockup style). */
export function TopSources({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const max = Math.max(1, ...entries.map(([, v]) => v));

  if (entries.length === 0) {
    return <div className="px-5 py-8 text-center text-xs text-faint">No sources yet.</div>;
  }

  return (
    <div className="flex flex-col gap-3 px-5 pb-4 pt-3">
      {entries.map(([name, value]) => (
        <div key={name}>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-text">{name}</span>
            <span className="font-mono text-muted">{value}</span>
          </div>
          <div
            className="h-1.5 overflow-hidden rounded-full"
            style={{ background: tint("--primary", 0.12) }}
          >
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{ width: `${(value / max) * 100}%`, background: color("--primary") }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Legend({ cssVar, label }: { cssVar: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full" style={{ background: color(cssVar) }} />
      <span className="text-[10px] text-faint">{label}</span>
    </div>
  );
}
