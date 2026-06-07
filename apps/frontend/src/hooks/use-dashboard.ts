import { DashboardSummarySchema, ServicesResponseSchema } from "@incident/shared";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../lib/api-client";
import { queryKeys } from "../lib/query-client";

export function useSummary() {
  return useQuery({
    queryKey: queryKeys.summary,
    queryFn: () => apiRequest("/dashboard/summary", { schema: DashboardSummarySchema }),
  });
}

export function useServices() {
  return useQuery({
    queryKey: queryKeys.services,
    queryFn: () => apiRequest("/services", { schema: ServicesResponseSchema }),
  });
}
