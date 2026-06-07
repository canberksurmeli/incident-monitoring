import { EventsListResponseSchema, IncidentEventSchema, type EventsQuery } from "@incident/shared";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../lib/api-client";
import { queryKeys } from "../lib/query-client";

export type EventsFilter = Partial<EventsQuery>;

function toQueryParams(filter: EventsFilter): Record<string, string | number | undefined> {
  return {
    severity: filter.severity,
    status: filter.status,
    source: filter.source,
    service: filter.service,
    search: filter.search,
    page: filter.page,
    pageSize: filter.pageSize,
    sort: filter.sort,
  };
}

export function useEvents(filter: EventsFilter) {
  const params = toQueryParams(filter);
  return useQuery({
    queryKey: queryKeys.events(params),
    queryFn: () => apiRequest("/events", { query: params, schema: EventsListResponseSchema }),
    placeholderData: (previous) => previous,
  });
}

export function useEvent(eventId: string | null) {
  return useQuery({
    queryKey: queryKeys.event(eventId ?? ""),
    queryFn: () => apiRequest(`/events/${eventId}`, { schema: IncidentEventSchema }),
    enabled: Boolean(eventId),
  });
}
