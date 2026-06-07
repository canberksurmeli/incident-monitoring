import { useMutation, useQuery } from "@tanstack/react-query";
import { PRODUCER_URL } from "../lib/config";

export interface ProducerStatus {
  readonly running: boolean;
  readonly intervalMs: number;
  readonly publishedCount: number;
}

async function producerRequest<T>(
  path: string,
  method: "GET" | "POST" | "PUT",
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${PRODUCER_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    throw new Error(`Producer request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

/** Publish one synthetic event ("Simulate Event"). */
export function useSimulate() {
  return useMutation({
    mutationFn: () => producerRequest<{ published: number }>("/publish", "POST", { count: 1 }),
  });
}

export function useProducerStatus(enabled: boolean) {
  return useQuery({
    queryKey: ["producer-status"],
    queryFn: () => producerRequest<ProducerStatus>("/status", "GET"),
    enabled,
    refetchInterval: 3000,
  });
}

export function useSetAuto() {
  return useMutation({
    mutationFn: (state: { running: boolean; intervalMs?: number }) =>
      producerRequest<ProducerStatus>("/auto", "PUT", state),
  });
}
