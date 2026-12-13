import { createCollectorApp } from "./app.ts";

const port = Number(process.env.PORT ?? 8787);
const dbPath = process.env.COLLECTOR_DB_PATH ?? "./data/telemetry.sqlite";
const statsToken = process.env.COLLECTOR_STATS_TOKEN?.trim() || undefined;

const { app } = createCollectorApp({ dbPath, statsToken });

console.log(`Oryven Telemetry Collector listening on :${port}`);

export default {
  port,
  fetch: app.fetch,
};
