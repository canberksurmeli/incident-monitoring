import type { ComponentType, SVGProps } from "react";
import { NavLink } from "react-router-dom";
import { useSummary } from "../../hooks/use-dashboard";
import { IconDashboard, IconEvents, IconServices, IconSettings } from "../icons";
import { ConnectionIndicator } from "./connection-indicator";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const MONITORING: { to: string; label: string; icon: IconType; end: boolean }[] = [
  { to: "/", label: "Dashboard", icon: IconDashboard, end: true },
  { to: "/events", label: "Events", icon: IconEvents, end: false },
  { to: "/services", label: "Services", icon: IconServices, end: false },
];

const SYSTEM: { to: string; label: string; icon: IconType }[] = [
  { to: "/settings", label: "Settings", icon: IconSettings },
];

const itemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[13.5px] transition ${
    isActive
      ? "border-primary/25 bg-primary/10 text-primary"
      : "border-transparent text-muted hover:bg-elevated hover:text-text"
  }`;

export function Sidebar() {
  const { data } = useSummary();
  const openCount = data?.openEvents;

  return (
    <aside className="fixed left-0 top-0 z-50 flex h-screen w-56 flex-col border-r border-border bg-surface">
      <div className="border-b border-border px-5 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
            ⬡
          </div>
          <div>
            <div className="font-mono text-[13px] font-bold tracking-wide text-text">OpsCenter</div>
            <div className="text-[10px] uppercase tracking-wider text-faint">v2.4.1</div>
          </div>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3">
        <div className="px-2 pb-1.5 pt-3 text-[10px] font-semibold uppercase tracking-wider text-faint">
          Monitoring
        </div>
        {MONITORING.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={itemClass}>
            <Icon className="h-4 w-4 opacity-80" />
            <span>{label}</span>
            {label === "Events" && openCount !== undefined && openCount > 0 && (
              <span className="ml-auto rounded-full bg-critical/10 px-2 py-0.5 font-mono text-[10px] font-bold text-critical">
                {openCount}
              </span>
            )}
          </NavLink>
        ))}

        <div className="px-2 pb-1.5 pt-4 text-[10px] font-semibold uppercase tracking-wider text-faint">
          System
        </div>
        {SYSTEM.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={itemClass}>
            <Icon className="h-4 w-4 opacity-80" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-border p-4">
        <ConnectionIndicator />
      </div>
    </aside>
  );
}
