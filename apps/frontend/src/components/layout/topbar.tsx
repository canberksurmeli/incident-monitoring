import { EventsListResponseSchema } from "@incident/shared";
import { useAuth } from "../../auth/use-auth";
import { useSimulate } from "../../hooks/use-producer";
import { apiRequest } from "../../lib/api-client";
import { exportEventsCsv } from "../../lib/export-csv";
import { useTheme } from "../../theme/use-theme";
import { useToast } from "../toast";
import { IconArrowUp, IconDownload, IconMoon, IconSun } from "../icons";

export function Topbar({ title, subtitle }: { title: string; subtitle: string }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const simulate = useSimulate();
  const toast = useToast();

  const onSimulate = () => {
    simulate.mutate(undefined, {
      onSuccess: () => toast.show("Event published to Kafka"),
      onError: () => toast.show("Could not reach the producer"),
    });
  };

  const onExport = async () => {
    try {
      const data = await apiRequest("/events", {
        query: { page: 1, pageSize: 500, sort: "timestamp:desc" },
        schema: EventsListResponseSchema,
      });
      exportEventsCsv(data.items);
      toast.show(`Exported ${data.items.length} events`);
    } catch {
      toast.show("Export failed");
    }
  };

  return (
    <header className="sticky top-0 z-40 flex h-[60px] items-center gap-4 border-b border-border bg-surface px-7">
      <div>
        <div className="text-[15px] font-medium text-text">{title}</div>
        <div className="font-mono text-xs text-faint">{subtitle}</div>
      </div>

      <div className="ml-auto flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggle}
          aria-label="Toggle theme"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-elevated text-muted transition hover:text-text"
        >
          {theme === "dark" ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
        </button>
        <button type="button" onClick={onSimulate} disabled={simulate.isPending} className="btn">
          <IconArrowUp className="h-3.5 w-3.5" />
          Simulate Event
        </button>
        <button type="button" onClick={onExport} className="btn-primary">
          <IconDownload className="h-3.5 w-3.5" />
          Export
        </button>
        <div className="mx-1 h-6 w-px bg-border" />
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold uppercase text-primary">
            {user?.username?.slice(0, 1)}
          </div>
          <div className="hidden text-right sm:block">
            <div className="text-[13px] font-medium text-text">{user?.username}</div>
            <div className="text-[10px] uppercase tracking-wide text-faint">{user?.role}</div>
          </div>
          <button type="button" onClick={logout} className="btn text-xs">
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
