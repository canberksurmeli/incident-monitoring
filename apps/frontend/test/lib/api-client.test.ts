import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, apiRequest, UNAUTHORIZED_EVENT } from "../../src/lib/api-client";

function jsonResponse(status: number, body: unknown): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    statusText: "Status Text",
    json: async () => body,
  } as unknown as Response;
}

function lastRequest(): { url: string; init: RequestInit } {
  const fetchMock = global.fetch as ReturnType<typeof vi.fn>;
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  return { url, init };
}

describe("apiRequest", () => {
  beforeEach(() => {
    localStorage.clear();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("attaches the Bearer token and parses the response with the schema", async () => {
    localStorage.setItem("incident.token", "tok-123");
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(200, { name: "route-service" }),
    );

    const schema = z.object({ name: z.string() });
    const result = await apiRequest("/services", { schema });

    expect(result).toEqual({ name: "route-service" });
    const { url, init } = lastRequest();
    expect(url).toBe("http://localhost:3000/api/services");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok-123");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("omits the Authorization header when there is no token", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(jsonResponse(200, {}));

    await apiRequest("/health");

    const { init } = lastRequest();
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("builds the query string and skips undefined/empty params", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(jsonResponse(200, {}));

    await apiRequest("/events", {
      query: { severity: "CRITICAL", status: undefined, source: "", page: 2 },
    });

    const { url } = lastRequest();
    expect(url).toContain("severity=CRITICAL");
    expect(url).toContain("page=2");
    expect(url).not.toContain("status=");
    expect(url).not.toContain("source=");
  });

  it("dispatches the unauthorized event and throws ApiError on a 401", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(jsonResponse(401, {}));
    const onUnauthorized = vi.fn();
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);

    await expect(apiRequest("/events")).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledOnce();

    window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  });

  it("throws an ApiError carrying the server message on a non-ok response", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(500, { message: "Boom" }),
    );

    const error = await apiRequest("/events").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(500);
    expect((error as ApiError).message).toBe("Boom");
  });
});
