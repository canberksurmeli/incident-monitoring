import { IncidentStatus, Severity, type IncidentEvent } from "@incident/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exportEventsCsv } from "../../src/lib/export-csv";

const EVENT: IncidentEvent = {
  eventId: "EVT-1",
  source: "ATS",
  service: "route-service",
  severity: Severity.CRITICAL,
  status: IncidentStatus.OPEN,
  message: 'Route "locking" failed',
  timestamp: "2026-06-01T10:15:00.000Z",
};

describe("exportEventsCsv", () => {
  const recordedParts: BlobPart[][] = [];

  // jsdom's Blob has no usable .text(), so swap in a fake that records its parts.
  class FakeBlob {
    constructor(parts: BlobPart[]) {
      recordedParts.push(parts);
    }
  }

  function capturedCsv(): string {
    return recordedParts[0][0] as string;
  }

  beforeEach(() => {
    recordedParts.length = 0;
    vi.stubGlobal("Blob", FakeBlob);
    URL.createObjectURL = vi.fn(() => "blob:mock");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("writes a header row plus one row per event", () => {
    exportEventsCsv([EVENT]);

    const lines = capturedCsv().split("\n");
    expect(lines[0]).toBe("eventId,source,service,severity,status,message,timestamp");
    expect(lines).toHaveLength(2);
  });

  it("escapes embedded double quotes by doubling them", () => {
    exportEventsCsv([EVENT]);

    expect(capturedCsv()).toContain('"Route ""locking"" failed"');
  });

  it("revokes the object URL after triggering the download", () => {
    exportEventsCsv([EVENT]);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock");
  });
});
