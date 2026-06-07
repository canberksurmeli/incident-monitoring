import { IncidentEventSchema, type IncidentStatus } from "@incident/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../lib/api-client";
import { queryKeys } from "../lib/query-client";

interface UpdateStatusVars {
  readonly eventId: string;
  readonly status: IncidentStatus;
}

export function useUpdateStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, status }: UpdateStatusVars) =>
      apiRequest(`/events/${eventId}/status`, {
        method: "PUT",
        body: { status },
        schema: IncidentEventSchema,
      }),
    onSuccess: (updated) => {
      client.setQueryData(queryKeys.event(updated.eventId), updated);
      void client.invalidateQueries({ queryKey: queryKeys.events() });
      void client.invalidateQueries({ queryKey: queryKeys.summary });
      void client.invalidateQueries({ queryKey: queryKeys.services });
    },
  });
}
