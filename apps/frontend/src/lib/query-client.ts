import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

/** Stable query keys reused by hooks and the realtime cache patcher. */
export const queryKeys = {
  summary: ["summary"] as const,
  services: ["services"] as const,
  events: (params?: unknown) => (params ? (["events", params] as const) : (["events"] as const)),
  event: (id: string) => ["event", id] as const,
};
