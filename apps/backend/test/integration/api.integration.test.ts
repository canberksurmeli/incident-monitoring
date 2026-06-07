import {
  DashboardSummary,
  EventsListResponse,
  IncidentEvent,
  IncidentStatus,
  Severity,
} from "@incident/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EventRepository } from "../../src/events/event.repository";
import { LiveStateService } from "../../src/state/live-state.service";
import { startTestApp, stopTestApp, type TestContext } from "./test-app";

const BOOT_TIMEOUT_MS = 180_000;

const SEED: IncidentEvent[] = [
  evt("EVT-1", "ATS", "route-service", Severity.CRITICAL, IncidentStatus.OPEN),
  evt("EVT-2", "ATS", "route-service", Severity.WARNING, IncidentStatus.OPEN),
  evt("EVT-3", "ATS", "route-service", Severity.MAJOR, IncidentStatus.ACKNOWLEDGED),
  evt("EVT-4", "SCADA", "power-service", Severity.INFO, IncidentStatus.RESOLVED),
  evt("EVT-5", "SCADA", "power-service", Severity.CRITICAL, IncidentStatus.OPEN),
];

function evt(
  eventId: string,
  source: string,
  service: string,
  severity: Severity,
  status: IncidentStatus,
): IncidentEvent {
  return {
    eventId,
    source,
    service,
    severity,
    status,
    message: `${severity} on ${service}`,
    timestamp: "2026-06-01T10:15:00.000Z",
  };
}

let ctx: TestContext;
// supertest is CommonJS; import lazily once the app is up.
let request: typeof import("supertest").default;
let adminToken: string;
let viewerToken: string;

async function login(username: string, password: string): Promise<string> {
  const res = await request(ctx.app.getHttpServer())
    .post("/api/auth/login")
    .send({ username, password });
  expect(res.status).toBe(201);
  return res.body.accessToken as string;
}

beforeAll(async () => {
  ctx = await startTestApp();
  request = (await import("supertest")).default;

  const repo = ctx.app.get(EventRepository);
  for (const event of SEED) {
    await repo.insertIfNew(event);
  }
  // Project the seeded rows into Redis counters/state (as ingestion would).
  await ctx.app.get(LiveStateService).rebuildFromPostgres();

  adminToken = await login("admin", "admin123");
  viewerToken = await login("viewer", "viewer123");
}, BOOT_TIMEOUT_MS);

afterAll(async () => {
  await stopTestApp(ctx);
}, BOOT_TIMEOUT_MS);

describe("authentication", () => {
  it("rejects an unauthenticated request with 401", async () => {
    const res = await request(ctx.app.getHttpServer()).get("/api/events");
    expect(res.status).toBe(401);
  });
});

describe("GET /api/events", () => {
  it("returns the paginated event list for an authenticated user", async () => {
    const res = await request(ctx.app.getHttpServer())
      .get("/api/events")
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    const body = res.body as EventsListResponse;
    expect(body.total).toBe(SEED.length);
    expect(body.items.length).toBe(SEED.length);
  });

  it("filters by severity and status (real SQL)", async () => {
    const res = await request(ctx.app.getHttpServer())
      .get("/api/events")
      .query({ severity: Severity.CRITICAL, status: IncidentStatus.OPEN })
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    const body = res.body as EventsListResponse;
    expect(body.items.map((e) => e.eventId).sort()).toEqual(["EVT-1", "EVT-5"]);
    expect(body.items.every((e) => e.severity === Severity.CRITICAL)).toBe(true);
  });

  it("filters by source", async () => {
    const res = await request(ctx.app.getHttpServer())
      .get("/api/events")
      .query({ source: "SCADA" })
      .set("Authorization", `Bearer ${viewerToken}`);

    const body = res.body as EventsListResponse;
    expect(body.items.every((e) => e.source === "SCADA")).toBe(true);
    expect(body.total).toBe(2);
  });

  it("honours pagination", async () => {
    const res = await request(ctx.app.getHttpServer())
      .get("/api/events")
      .query({ pageSize: 2, page: 1 })
      .set("Authorization", `Bearer ${viewerToken}`);

    const body = res.body as EventsListResponse;
    expect(body.items.length).toBe(2);
    expect(body.total).toBe(SEED.length);
    expect(body.pageSize).toBe(2);
  });

  it("rejects an invalid filter value with 400", async () => {
    const res = await request(ctx.app.getHttpServer())
      .get("/api/events")
      .query({ severity: "NOPE" })
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(res.status).toBe(400);
  });
});

describe("GET /api/events/:eventId", () => {
  it("returns a single event by id", async () => {
    const res = await request(ctx.app.getHttpServer())
      .get("/api/events/EVT-1")
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect((res.body as IncidentEvent).eventId).toBe("EVT-1");
  });

  it("returns 404 for an unknown event", async () => {
    const res = await request(ctx.app.getHttpServer())
      .get("/api/events/EVT-DOES-NOT-EXIST")
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(res.status).toBe(404);
  });
});

describe("GET /api/dashboard/summary", () => {
  it("aggregates totals from the seeded data", async () => {
    const res = await request(ctx.app.getHttpServer())
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    const body = res.body as DashboardSummary;
    expect(body.totalEvents).toBe(5);
    expect(body.openEvents).toBe(3);
    expect(body.criticalEvents).toBe(2);
    expect(body.services.map((s) => s.name).sort()).toEqual(["power-service", "route-service"]);
  });
});

describe("PUT /api/events/:eventId/status", () => {
  async function fetchSummary(): Promise<DashboardSummary> {
    const res = await request(ctx.app.getHttpServer())
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${adminToken}`);
    return res.body as DashboardSummary;
  }

  it("lets an admin update status and reflects the change in Postgres and Redis", async () => {
    const before = await fetchSummary();

    const res = await request(ctx.app.getHttpServer())
      .put("/api/events/EVT-2/status")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: IncidentStatus.RESOLVED });

    expect(res.status).toBe(200);
    expect((res.body as IncidentEvent).status).toBe(IncidentStatus.RESOLVED);

    // Postgres persisted the change.
    const reread = await request(ctx.app.getHttpServer())
      .get("/api/events/EVT-2")
      .set("Authorization", `Bearer ${adminToken}`);
    expect((reread.body as IncidentEvent).status).toBe(IncidentStatus.RESOLVED);

    // Redis counters moved: one fewer OPEN, one more RESOLVED.
    const after = await fetchSummary();
    expect(after.openEvents).toBe(before.openEvents - 1);
    expect(after.resolvedEvents).toBe(before.resolvedEvents + 1);
  });

  it("forbids a viewer from updating status (403)", async () => {
    const res = await request(ctx.app.getHttpServer())
      .put("/api/events/EVT-1/status")
      .set("Authorization", `Bearer ${viewerToken}`)
      .send({ status: IncidentStatus.RESOLVED });

    expect(res.status).toBe(403);
  });

  it("returns 404 when updating an unknown event", async () => {
    const res = await request(ctx.app.getHttpServer())
      .put("/api/events/EVT-DOES-NOT-EXIST/status")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: IncidentStatus.RESOLVED });

    expect(res.status).toBe(404);
  });
});
