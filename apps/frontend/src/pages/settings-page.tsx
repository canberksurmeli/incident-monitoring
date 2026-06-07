import { useEffect, useRef, useState } from "react";
import { useToast } from "../components/toast";
import { useProducerStatus, useSetAuto, useSimulate } from "../hooks/use-producer";
import { useTheme } from "../theme/use-theme";

export function SettingsPage() {
  const { theme, toggle } = useTheme();
  const status = useProducerStatus(true);
  const setAuto = useSetAuto();
  const simulate = useSimulate();
  const toast = useToast();
  const [intervalMs, setIntervalMs] = useState(1000);
  const seeded = useRef(false);

  const running = status.data?.running ?? false;

  // Seed the input from the producer's current interval (once).
  useEffect(() => {
    if (!seeded.current && status.data) {
      setIntervalMs(status.data.intervalMs);
      seeded.current = true;
    }
  }, [status.data]);

  // Save & apply: (re)start the stream at the chosen interval.
  const save = () =>
    setAuto.mutate(
      { running: true, intervalMs },
      {
        onSuccess: () => {
          toast.show(`Producing one event every ${intervalMs}ms`);
          void status.refetch();
        },
        onError: () => toast.show("Could not reach the producer"),
      },
    );
  const stop = () =>
    setAuto.mutate(
      { running: false },
      {
        onSuccess: () => {
          toast.show("Auto-publishing stopped");
          void status.refetch();
        },
      },
    );

  const dirty = !running || intervalMs !== status.data?.intervalMs;

  return (
    <div className="max-w-2xl space-y-5">
      <section className="panel">
        <div className="panel-header">
          <span className="panel-title">Appearance</span>
        </div>
        <div className="flex items-center justify-between p-5">
          <div>
            <div className="text-sm font-medium text-text">Theme</div>
            <div className="text-xs text-muted">Switch between dark and light.</div>
          </div>
          <div className="flex gap-2">
            {(["dark", "light"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => option !== theme && toggle()}
                className={`rounded-lg border px-4 py-2 text-sm capitalize transition ${
                  theme === option
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border text-muted hover:text-text"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <span className="panel-title">Event Producer</span>
          <span className="font-mono text-[11px] text-faint">
            {status.data ? `${status.data.publishedCount} published` : "—"}
          </span>
        </div>
        <div className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-sm">
            <span className={`h-2 w-2 rounded-full ${running ? "bg-healthy" : "bg-faint"}`} />
            <span className="text-muted">
              {running ? `Auto-publishing every ${status.data?.intervalMs}ms` : "Idle"}
            </span>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-xs text-muted" htmlFor="interval">
                Interval (ms)
              </label>
              <input
                id="interval"
                type="number"
                min={100}
                step={100}
                value={intervalMs}
                onChange={(e) => setIntervalMs(Number(e.target.value))}
                className="input w-32"
              />
            </div>
            <button
              type="button"
              onClick={save}
              disabled={
                setAuto.isPending || !dirty || !Number.isFinite(intervalMs) || intervalMs < 100
              }
              className="btn-primary"
            >
              {running ? "Save & apply" : "Start"}
            </button>
            {running && (
              <button type="button" onClick={stop} disabled={setAuto.isPending} className="btn">
                Stop
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                simulate.mutate(undefined, { onSuccess: () => toast.show("Event published") })
              }
              className="btn"
            >
              Publish one
            </button>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <span className="panel-title">Demo</span>
        </div>
        <div className="space-y-2 p-5 text-sm">
          <Row k="Admin login" v="admin / admin123" />
          <Row k="Viewer login" v="viewer / viewer123" />
          <Row k="API docs (Swagger)" v="http://localhost:3000/api/docs" />
          <Row k="Kafka UI" v="http://localhost:8080" />
        </div>
      </section>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-2 last:border-0">
      <span className="text-muted">{k}</span>
      <span className="font-mono text-xs text-text">{v}</span>
    </div>
  );
}
