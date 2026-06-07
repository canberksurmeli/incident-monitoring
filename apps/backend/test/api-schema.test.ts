import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT,
  EventsQuerySchema,
  IncidentStatus,
  Severity,
} from "@incident/shared";
import { describe, expect, it } from "vitest";

describe("EventsQuerySchema", () => {
  it("applies defaults for pagination and sort", () => {
    const parsed = EventsQuerySchema.parse({});
    expect(parsed.page).toBe(DEFAULT_PAGE);
    expect(parsed.pageSize).toBe(DEFAULT_PAGE_SIZE);
    expect(parsed.sort).toBe(DEFAULT_SORT);
  });

  it("coerces numeric query strings", () => {
    const parsed = EventsQuerySchema.parse({ page: "3", pageSize: "10" });
    expect(parsed.page).toBe(3);
    expect(parsed.pageSize).toBe(10);
  });

  it("accepts valid enum filters", () => {
    const parsed = EventsQuerySchema.parse({
      severity: Severity.CRITICAL,
      status: IncidentStatus.OPEN,
    });
    expect(parsed.severity).toBe(Severity.CRITICAL);
    expect(parsed.status).toBe(IncidentStatus.OPEN);
  });

  it("rejects an unknown severity", () => {
    expect(() => EventsQuerySchema.parse({ severity: "NOPE" })).toThrow();
  });

  it("rejects a pageSize over the max", () => {
    expect(() => EventsQuerySchema.parse({ pageSize: "10000" })).toThrow();
  });
});
