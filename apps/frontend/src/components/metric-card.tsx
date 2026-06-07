import type { ComponentType, SVGProps } from "react";
import { Skeleton } from "./states";

type Tone = "blue" | "red" | "amber" | "green" | "open" | "resolved";

const TONE: Record<Tone, { accent: string; iconWrap: string; iconColor: string; value: string }> = {
  blue: {
    accent: "bg-primary",
    iconWrap: "bg-primary/10",
    iconColor: "text-primary",
    value: "text-text",
  },
  red: {
    accent: "bg-critical",
    iconWrap: "bg-critical/10",
    iconColor: "text-critical",
    value: "text-critical",
  },
  amber: {
    accent: "bg-major",
    iconWrap: "bg-major/10",
    iconColor: "text-major",
    value: "text-text",
  },
  green: {
    accent: "bg-healthy",
    iconWrap: "bg-healthy/10",
    iconColor: "text-healthy",
    value: "text-healthy",
  },
  open: {
    accent: "bg-open",
    iconWrap: "bg-open/10",
    iconColor: "text-open",
    value: "text-open",
  },
  resolved: {
    accent: "bg-resolved",
    iconWrap: "bg-resolved/10",
    iconColor: "text-resolved",
    value: "text-resolved",
  },
};

export function MetricCard({
  label,
  value,
  trend,
  tone,
  icon: Icon,
  loading,
}: {
  label: string;
  value: number | undefined;
  trend: string;
  tone: Tone;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  loading: boolean;
}) {
  const t = TONE[tone];
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-surface px-5 py-5 transition hover:border-muted/30">
      <span className={`absolute inset-x-0 top-0 h-0.5 ${t.accent}`} />
      <div
        className={`absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg ${t.iconWrap}`}
      >
        <Icon className={`h-4 w-4 ${t.iconColor}`} />
      </div>
      <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-faint">
        {label}
      </div>
      {loading || value === undefined ? (
        <Skeleton className="h-7 w-16" />
      ) : (
        <div className={`font-mono text-[28px] font-bold leading-none ${t.value}`}>{value}</div>
      )}
      <div className="mt-2 text-[11px] text-faint">{trend}</div>
    </div>
  );
}
