import { ServiceStatus, Severity } from "@incident/shared";
import { describe, expect, it } from "vitest";
import { deriveServiceStatus } from "../src/state/service-status";

describe("deriveServiceStatus", () => {
  it("is HEALTHY when there are no unresolved incidents", () => {
    expect(deriveServiceStatus([])).toBe(ServiceStatus.HEALTHY);
  });

  it("is HEALTHY when only INFO is unresolved", () => {
    expect(deriveServiceStatus([Severity.INFO])).toBe(ServiceStatus.HEALTHY);
  });

  it("is DEGRADED for an unresolved WARNING", () => {
    expect(deriveServiceStatus([Severity.INFO, Severity.WARNING])).toBe(ServiceStatus.DEGRADED);
  });

  it("is DEGRADED for an unresolved MAJOR", () => {
    expect(deriveServiceStatus([Severity.MAJOR])).toBe(ServiceStatus.DEGRADED);
  });

  it("is DOWN whenever a CRITICAL is unresolved, regardless of others", () => {
    expect(deriveServiceStatus([Severity.INFO, Severity.MAJOR, Severity.CRITICAL])).toBe(
      ServiceStatus.DOWN,
    );
  });
});
