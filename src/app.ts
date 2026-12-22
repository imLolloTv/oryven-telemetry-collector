import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { Hono } from "hono";
import { z } from "zod";
import { COLLECTOR_DASHBOARD_HTML } from "./dashboard.ts";

/**
 * Strictly minimized anonymous heartbeat schema.
 * `.strict()` rejects any unexpected or PII-like fields.
 */
export const heartbeatPayloadSchema = z
  .object({
    schemaVersion: z.literal(1),
    instanceId: z.string().uuid(),
    appVersion: z.string().trim().min(1).max(64),
    activeMediaTypes: z.array(z.string().trim().min(1).max(32)).max(24),
    timestamp: z.string().datetime({ offset: true }),
  })
  .strict();

export type HeartbeatPayload = z.infer<typeof heartbeatPayloadSchema>;

export interface CollectorOptions {
  dbPath?: string;
  statsToken?: string;
}

export function initCollectorDb(dbPath = ":memory:"): Database {
  if (dbPath !== ":memory:") {
    mkdirSync(dirname(dbPath), { recursive: true });
  }
  const db = new Database(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS instances (
      instance_id TEXT PRIMARY KEY,
      app_version TEXT NOT NULL,
      active_media_types TEXT NOT NULL,
      first_seen_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      ping_count INTEGER NOT NULL DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS idx_instances_last_seen ON instances(last_seen_at);
    CREATE TABLE IF NOT EXISTS daily_heartbeats (
      day TEXT PRIMARY KEY,
      pings INTEGER NOT NULL DEFAULT 0
    );
  `);
  return db;
}

export function createCollectorApp(options: CollectorOptions = {}) {
  const db = initCollectorDb(options.dbPath ?? ":memory:");
  const app = new Hono();

  const upsertStmt = db.prepare(`
    INSERT INTO instances (instance_id, app_version, active_media_types, first_seen_at, last_seen_at, ping_count)
    VALUES (?1, ?2, ?3, ?4, ?4, 1)
    ON CONFLICT(instance_id) DO UPDATE SET
      app_version = excluded.app_version,
      active_media_types = excluded.active_media_types,
      last_seen_at = excluded.last_seen_at,
      ping_count = instances.ping_count + 1
  `);

  const dailyStmt = db.prepare(`
    INSERT INTO daily_heartbeats (day, pings)
    VALUES (?1, 1)
    ON CONFLICT(day) DO UPDATE SET pings = daily_heartbeats.pings + 1
  `);

  app.get("/", (c) => c.html(COLLECTOR_DASHBOARD_HTML));
  app.get("/fonts/:font", (c) => {
    const font = c.req.param("font");
    if (font !== "dm-sans-latin-normal.woff2" && font !== "dm-sans-latin-italic.woff2") {
      return c.notFound();
    }
    return c.body(Bun.file(`public/fonts/${font}`).stream(), 200, {
      "Content-Type": "font/woff2",
      "Cache-Control": "public, max-age=31536000, immutable",
    });
  });
  app.get("/health", (c) => c.json({ status: "ok", service: "oryven-telemetry-collector" }, 200));

  // Privacy-by-design: never read, log, or store client IP, User-Agent, or request headers.
  app.post("/v1/heartbeat", async (c) => {
    const raw = await c.req.json().catch(() => null);
    const parsed = heartbeatPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return c.json({ error: "Invalid anonymous heartbeat payload" }, 400);
    }

    const nowIso = new Date().toISOString();
    const { instanceId, appVersion, activeMediaTypes } = parsed.data;
    const uniqueMediaTypes = Array.from(new Set(activeMediaTypes)).sort();

    upsertStmt.run(instanceId, appVersion, JSON.stringify(uniqueMediaTypes), nowIso);
    dailyStmt.run(nowIso.slice(0, 10));

    return c.json({ accepted: true }, 202);
  });

  app.get("/v1/stats", (c) => {
    if (options.statsToken) {
      const authHeader = c.req.header("authorization");
      if (authHeader !== `Bearer ${options.statsToken}`) {
        return c.json({ error: "Unauthorized" }, 401);
      }
    }

    const now = Date.now();
    const cutoff24h = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    const cutoff7d = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
    const cutoff30d = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();

    const total = (db.query("SELECT COUNT(*) as c FROM instances").get() as { c: number }).c;
    const active24h = (
      db.query("SELECT COUNT(*) as c FROM instances WHERE last_seen_at >= ?1").get(cutoff24h) as {
        c: number;
      }
    ).c;
    const active7d = (
      db.query("SELECT COUNT(*) as c FROM instances WHERE last_seen_at >= ?1").get(cutoff7d) as {
        c: number;
      }
    ).c;
    const active30d = (
      db.query("SELECT COUNT(*) as c FROM instances WHERE last_seen_at >= ?1").get(cutoff30d) as {
        c: number;
      }
    ).c;

    const versionRows = db
      .query(
        "SELECT app_version as version, COUNT(*) as count FROM instances GROUP BY app_version ORDER BY count DESC",
      )
      .all() as Array<{ version: string; count: number }>;

    const mediaRows = db
      .query("SELECT active_media_types as types FROM instances WHERE last_seen_at >= ?1")
      .all(cutoff30d) as Array<{ types: string }>;

    const mediaTypeCounts: Record<string, number> = {};
    for (const row of mediaRows) {
      try {
        const parsedTypes = JSON.parse(row.types) as string[];
        for (const t of parsedTypes) {
          mediaTypeCounts[t] = (mediaTypeCounts[t] ?? 0) + 1;
        }
      } catch {
        // ignore malformed rows
      }
    }

    const dailyRows = db
      .query("SELECT day, pings FROM daily_heartbeats ORDER BY day DESC LIMIT 14")
      .all() as Array<{ day: string; pings: number }>;
    const dailyMap = new Map(dailyRows.map((r) => [r.day, r.pings]));
    const dailyHeartbeats14d: Array<{ day: string; pings: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now - i * 86_400_000).toISOString().slice(0, 10);
      dailyHeartbeats14d.push({ day: d, pings: dailyMap.get(d) ?? 0 });
    }

    return c.json(
      {
        totalInstances: total,
        activeLast24h: active24h,
        activeLast7d: active7d,
        activeLast30d: active30d,
        versionBreakdown: versionRows,
        mediaTypeBreakdown30d: mediaTypeCounts,
        dailyHeartbeats14d,
      },
      200,
    );
  });

  return { app, db };
}
