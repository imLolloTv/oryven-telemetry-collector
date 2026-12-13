import { describe, expect, it } from "bun:test";
import { createCollectorApp } from "./app.ts";

describe("Oryven Telemetry Collector", () => {
  it("accepts valid anonymous heartbeats and aggregates stats without exposing instance IDs", async () => {
    const { app } = createCollectorApp({ dbPath: ":memory:" });

    const res = await app.request("/v1/heartbeat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        schemaVersion: 1,
        instanceId: "550e8400-e29b-41d4-a716-446655440000",
        appVersion: "1.0.0",
        activeMediaTypes: ["movie", "tv_show"],
        timestamp: new Date().toISOString(),
      }),
    });
    expect(res.status).toBe(202);

    const statsRes = await app.request("/v1/stats");
    expect(statsRes.status).toBe(200);
    const stats = (await statsRes.json()) as {
      totalInstances: number;
      activeLast24h: number;
      versionBreakdown: Array<{ version: string; count: number }>;
      mediaTypeBreakdown30d: Record<string, number>;
    };
    expect(stats.totalInstances).toBe(1);
    expect(stats.activeLast24h).toBe(1);
    expect(stats.versionBreakdown).toEqual([{ version: "1.0.0", count: 1 }]);
    expect(stats.mediaTypeBreakdown30d).toEqual({ movie: 1, tv_show: 1 });
    expect(JSON.stringify(stats)).not.toContain("550e8400");
  });

  it("rejects payloads containing unexpected or PII fields", async () => {
    const { app } = createCollectorApp({ dbPath: ":memory:" });

    const res = await app.request("/v1/heartbeat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        schemaVersion: 1,
        instanceId: "550e8400-e29b-41d4-a716-446655440000",
        appVersion: "1.0.0",
        activeMediaTypes: ["movie"],
        timestamp: new Date().toISOString(),
        email: "forbidden@example.com",
      }),
    });
    expect(res.status).toBe(400);
  });

  it("protects /v1/stats when COLLECTOR_STATS_TOKEN is configured", async () => {
    const { app } = createCollectorApp({ dbPath: ":memory:", statsToken: "secret-token" });

    const unauth = await app.request("/v1/stats");
    expect(unauth.status).toBe(401);

    const authed = await app.request("/v1/stats", {
      headers: { authorization: "Bearer secret-token" },
    });
    expect(authed.status).toBe(200);

    const uiRes = await app.request("/");
    expect(uiRes.status).toBe(200);
    expect(await uiRes.text()).toContain("Oryven Telemetry Collector");
  });
});
