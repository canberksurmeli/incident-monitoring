import { REALTIME_NAMESPACE, RealtimeMessageSchema, RealtimeMessageType } from "@incident/shared";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "../auth/use-auth";
import { WS_URL } from "../lib/config";
import { queryKeys } from "../lib/query-client";
import { tokenStore } from "../lib/token-store";

interface RealtimeContextValue {
  readonly connected: boolean;
  /** Ids of events created in the last few seconds, for a brief arrival highlight. */
  readonly newEventIds: ReadonlySet<string>;
}

export const RealtimeContext = createContext<RealtimeContextValue>({
  connected: false,
  newEventIds: new Set(),
});

const REALTIME_EVENT = "message";

// How long a freshly created event stays highlighted (matches the event-flash
// animation duration in tailwind.config.ts).
const HIGHLIGHT_MS = 2200;

/**
 * Opens the socket.io connection (token in the handshake) and applies incoming
 * messages to the React Query cache. On (re)connect it invalidates queries so
 * the authoritative REST snapshot is refetched, then deltas apply on top.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);
  const [newEventIds, setNewEventIds] = useState<ReadonlySet<string>>(new Set());
  const highlightTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  // Mark an event as "just arrived", then auto-clear it after the highlight window.
  const highlightEvent = useCallback((eventId: string) => {
    setNewEventIds((prev) => new Set(prev).add(eventId));
    clearTimeout(highlightTimers.current.get(eventId));
    const timer = setTimeout(() => {
      setNewEventIds((prev) => {
        const next = new Set(prev);
        next.delete(eventId);
        return next;
      });
      highlightTimers.current.delete(eventId);
    }, HIGHLIGHT_MS);
    highlightTimers.current.set(eventId, timer);
  }, []);

  // Clear any pending highlight timers on unmount.
  useEffect(() => {
    const timers = highlightTimers.current;
    return () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setConnected(false);
      return;
    }
    const socket: Socket = io(`${WS_URL}${REALTIME_NAMESPACE}`, {
      auth: { token: tokenStore.getToken() },
      transports: ["websocket"],
    });

    const resync = () => {
      setConnected(true);
      void queryClient.invalidateQueries({ queryKey: queryKeys.summary });
      void queryClient.invalidateQueries({ queryKey: queryKeys.services });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events() });
    };

    socket.on("connect", resync);
    socket.io.on("reconnect", resync);
    socket.on("disconnect", () => setConnected(false));

    socket.on(REALTIME_EVENT, (raw: unknown) => {
      const parsed = RealtimeMessageSchema.safeParse(raw);
      if (!parsed.success) {
        return;
      }
      const message = parsed.data;
      if (message.type === RealtimeMessageType.SUMMARY_UPDATED) {
        queryClient.setQueryData(queryKeys.summary, message.payload);
        return;
      }
      // EVENT_CREATED / EVENT_UPDATED: patch detail + refresh lists and services.
      queryClient.setQueryData(queryKeys.event(message.payload.eventId), message.payload);
      void queryClient.invalidateQueries({ queryKey: queryKeys.events() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.services });
      // Only freshly created events get the arrival highlight, not status updates.
      if (message.type === RealtimeMessageType.EVENT_CREATED) {
        highlightEvent(message.payload.eventId);
      }
    });

    return () => {
      socket.close();
    };
  }, [isAuthenticated, queryClient, highlightEvent]);

  return (
    <RealtimeContext.Provider value={{ connected, newEventIds }}>
      {children}
    </RealtimeContext.Provider>
  );
}
