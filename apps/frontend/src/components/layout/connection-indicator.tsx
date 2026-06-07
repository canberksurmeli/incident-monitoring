import { useRealtime } from "../../realtime/use-realtime";

export function ConnectionIndicator() {
  const { connected } = useRealtime();
  return (
    <div className="flex items-center gap-2 text-[11px] text-muted">
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          connected ? "animate-live-pulse bg-healthy" : "bg-faint"
        }`}
        aria-hidden
      />
      {connected ? "Live — realtime stream" : "Offline — reconnecting"}
    </div>
  );
}
