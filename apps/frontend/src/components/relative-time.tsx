import { useSyncExternalStore } from "react";
import { relativeTime } from "../lib/format";

// A single shared 1s ticker that every <RelativeTime> subscribes to, so relative
// labels stay fresh on their own (no new event needed) without each row owning
// its own interval. Only the time cells re-render on a tick, not the whole page.
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (timer === null) {
    timer = setInterval(() => {
      for (const l of listeners) {
        l();
      }
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
}

// Whole-second snapshot: stable within a second (so React doesn't loop), changes
// once per tick to trigger a re-render.
function getSnapshot(): number {
  return Math.floor(Date.now() / 1000);
}

/** Live "x seconds ago" label that refreshes itself every second. */
export function RelativeTime({ iso }: { iso: string }) {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return <>{relativeTime(iso)}</>;
}
