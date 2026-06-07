import { REALTIME_NAMESPACE, RealtimeMessageSchema, RealtimeMessageType } from "@incident/shared";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, type ReactNode, useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "../auth/use-auth";
import { WS_URL } from "../lib/config";
import { queryKeys } from "../lib/query-client";
import { tokenStore } from "../lib/token-store";

interface RealtimeContextValue {
  readonly connected: boolean;
}

export const RealtimeContext = createContext<RealtimeContextValue>({ connected: false });

const REALTIME_EVENT = "message";

/**
 * Opens the socket.io connection (token in the handshake) and applies incoming
 * messages to the React Query cache. On (re)connect it invalidates queries so
 * the authoritative REST snapshot is refetched, then deltas apply on top.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);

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
    });

    return () => {
      socket.close();
    };
  }, [isAuthenticated, queryClient]);

  return <RealtimeContext.Provider value={{ connected }}>{children}</RealtimeContext.Provider>;
}
