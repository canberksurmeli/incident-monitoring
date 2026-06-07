import { IncidentStatus, Severity } from "@incident/shared";
import { describe, expect, it } from "vitest";
import { rowUrgencyClass } from "../../src/lib/urgency";

describe("rowUrgencyClass", () => {
  it("does not highlight resolved incidents", () => {
    expect(rowUrgencyClass(Severity.CRITICAL, IncidentStatus.RESOLVED)).toBe("");
  });

  it("does not highlight INFO severity", () => {
    expect(rowUrgencyClass(Severity.INFO, IncidentStatus.OPEN)).toBe("");
  });

  it("tints an open CRITICAL with the critical color", () => {
    expect(rowUrgencyClass(Severity.CRITICAL, IncidentStatus.OPEN)).toBe("bg-critical/10");
  });

  it("tints an open WARNING with the warning color", () => {
    expect(rowUrgencyClass(Severity.WARNING, IncidentStatus.OPEN)).toBe("bg-warning/10");
  });

  it("calms an ACKNOWLEDGED incident by one rank", () => {
    // CRITICAL (rank 3) acknowledged -> rank 2 -> major tint.
    expect(rowUrgencyClass(Severity.CRITICAL, IncidentStatus.ACKNOWLEDGED)).toBe("bg-major/10");
    // MAJOR (rank 2) acknowledged -> rank 1 -> warning tint.
    expect(rowUrgencyClass(Severity.MAJOR, IncidentStatus.ACKNOWLEDGED)).toBe("bg-warning/10");
  });
});
