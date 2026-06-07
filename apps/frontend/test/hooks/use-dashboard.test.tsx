import { IncidentStatus, Severity, type DashboardSummary } from "@incident/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

// Hoisted so the mock factory can reference it (vi.mock is lifted above imports).
const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock("../../src/lib/api-client", () => ({ apiRequest }));

import { useSummary } from "../../src/hooks/use-dashboard";

const SUMMARY: DashboardSummary = {
  totalEvents: 10,
  openEvents: 3,
  criticalEvents: 2,
  resolvedEvents: 5,
  bySeverity: {
    [Severity.INFO]: 1,
    [Severity.WARNING]: 2,
    [Severity.MAJOR]: 3,
    [Severity.CRITICAL]: 4,
  },
  byStatus: {
    [IncidentStatus.OPEN]: 3,
    [IncidentStatus.ACKNOWLEDGED]: 2,
    [IncidentStatus.RESOLVED]: 5,
  },
  bySource: { ATS: 10 },
  services: [],
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useSummary", () => {
  afterEach(() => {
    apiRequest.mockReset();
  });

  it("fetches the dashboard summary from the API and exposes the data", async () => {
    apiRequest.mockResolvedValue(SUMMARY);

    const { result } = renderHook(() => useSummary(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(SUMMARY);
    expect(apiRequest).toHaveBeenCalledWith(
      "/dashboard/summary",
      expect.objectContaining({ schema: expect.anything() }),
    );
  });

  it("surfaces the error state when the request fails", async () => {
    apiRequest.mockRejectedValue(new Error("network down"));

    const { result } = renderHook(() => useSummary(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(Error);
  });
});
