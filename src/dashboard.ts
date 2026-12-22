export const COLLECTOR_DASHBOARD_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Oryven Telemetry Collector — Stats</title>
  <style>
    @font-face {
      font-family: "DM Sans";
      font-style: normal;
      font-weight: 400 700;
      font-display: swap;
      src: url("/fonts/dm-sans-latin-normal.woff2") format("woff2");
    }
    @font-face {
      font-family: "DM Sans";
      font-style: italic;
      font-weight: 400 600;
      font-display: swap;
      src: url("/fonts/dm-sans-latin-italic.woff2") format("woff2");
    }
    :root {
      --bg: #0b0a09;
      --subtle: #131210;
      --surface: #191714;
      --surface-raised: #22201c;
      --border: rgba(242,237,228,0.09);
      --ink: #f2ede4;
      --muted: #a8a093;
      --dim: #787166;
      --accent: #e5a00d;
      --accent-soft: rgba(229,160,13,0.15);
      --ok: #5fb384;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "DM Sans", ui-sans-serif, system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--ink);
      min-height: 100dvh;
      padding: 32px 22px 48px;
    }
    .wrap { max-width: 1040px; margin: 0 auto; display: flex; flex-direction: column; gap: 22px; }
    header {
      display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between;
      gap: 16px; border-bottom: 1px solid var(--border); padding-bottom: 18px;
    }
    h1 { font-size: clamp(22px, 3vw, 29px); font-weight: 700; letter-spacing: -0.035em; }
    .sub { font-size: 13px; color: var(--muted); margin-top: 4px; }
    .pill {
      display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600;
      padding: 5px 10px; border-radius: 999px; background: rgba(95,179,132,0.12); color: #88cba4;
      border: 1px solid rgba(95,179,132,0.25);
    }
    .controls { display: flex; align-items: center; gap: 8px; }
    button {
      cursor: pointer; border: 1px solid var(--border); background: var(--surface);
      color: var(--ink); font-size: 12px; font-weight: 600; padding: 9px 14px; border-radius: 8px;
    }
    button:hover { background: var(--surface-raised); }
    button.primary { background: var(--accent); border-color: var(--accent); color: #0b0a09; }
    button.primary:hover { background: #f2b632; }
    input {
      background: var(--subtle); border: 1px solid var(--border); color: var(--ink);
      font-size: 13px; padding: 8px 12px; border-radius: 8px; outline: none; width: 260px;
    }
    input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
    .grid-4 { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
    .grid-2 { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
    .card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px;
    }
    .kpi-label { font-size: 12px; color: var(--muted); }
    .kpi-value { font-size: 30px; font-weight: 700; letter-spacing: -0.035em; margin-top: 7px; font-variant-numeric: tabular-nums; }
    .card-title { font-size: 14px; font-weight: 600; margin-bottom: 14px; }
    .bar-row { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
      .bar-head { display: flex; justify-content: space-between; font-size: 12px; }
    .bar-track { height: 8px; background: rgba(255,255,255,0.06); border-radius: 999px; overflow: hidden; }
    .bar-fill { height: 100%; background: var(--accent); border-radius: 999px; transition: width 0.25s ease; }
    .daily-chart {
      display: grid; grid-template-columns: repeat(14, 1fr); gap: 6px; align-items: end;
      height: 120px; padding-top: 12px;
    }
    .day-col { display: flex; flex-direction: column; align-items: center; gap: 6px; height: 100%; justify-content: flex-end; }
    .day-bar { width: 100%; min-height: 4px; background: var(--accent); border-radius: 4px 4px 0 0; opacity: 0.85; }
    .day-lbl { font-size: 10px; color: var(--dim); font-variant-numeric: tabular-nums; }
    .hidden { display: none !important; }
    .empty { font-size: 12px; color: var(--dim); padding: 8px 0; }
    .error { color: #f87171; font-size: 12px; margin-top: 8px; }
    footer { font-size: 11px; color: var(--dim); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
    @media (max-width: 560px) {
      body { padding: 22px 14px 36px; }
      header { align-items: flex-start; }
      .controls { width: 100%; }
      .controls button { flex: 1; }
      .daily-chart { gap: 3px; }
      .day-lbl { font-size: 9px; }
    }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; transition-duration: 0.01ms !important; } }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <h1>Oryven Telemetry Collector</h1>
          <span class="pill">● Zero IPs · Aggregate Only</span>
        </div>
        <p class="sub">Anonymous opt-out instance heartbeat metrics for self-hosted Oryven deployments.</p>
      </div>
      <div class="controls">
        <button id="refreshBtn" type="button" class="primary">Refresh</button>
        <button id="lockBtn" type="button" class="hidden">Lock</button>
      </div>
    </header>

    <section id="authCard" class="card hidden">
      <div class="card-title">Protected Stats Endpoint</div>
      <p class="sub" style="margin-bottom:12px">Enter <code>COLLECTOR_STATS_TOKEN</code> to view aggregate metrics.</p>
      <form id="authForm" style="display:flex;gap:8px;flex-wrap:wrap">
        <input id="tokenInput" type="password" placeholder="Bearer token…" required />
        <button type="submit" class="primary">Unlock</button>
      </form>
      <div id="authError" class="error hidden"></div>
    </section>

    <div id="dashboard" class="wrap hidden" style="padding:0">
      <section class="grid-4">
        <div class="card"><div class="kpi-label">Total Instances</div><div id="kpiTotal" class="kpi-value">—</div></div>
        <div class="card"><div class="kpi-label">Active (24h)</div><div id="kpi24h" class="kpi-value">—</div></div>
        <div class="card"><div class="kpi-label">Active (7d)</div><div id="kpi7d" class="kpi-value">—</div></div>
        <div class="card"><div class="kpi-label">Active (30d)</div><div id="kpi30d" class="kpi-value">—</div></div>
      </section>

      <section class="card">
        <div class="card-title">Daily Heartbeats (Last 14 Days)</div>
        <div id="dailyChart" class="daily-chart"></div>
      </section>

      <section class="grid-2">
        <div class="card">
          <div class="card-title">Version Breakdown</div>
          <div id="versionList"></div>
        </div>
        <div class="card">
          <div class="card-title">Active Media Types (30d)</div>
          <div id="mediaList"></div>
        </div>
      </section>
    </div>

    <footer>
      <span id="updatedAt">Waiting for data…</span>
      <span>Endpoint: POST /v1/heartbeat · GET /v1/stats</span>
    </footer>
  </div>

  <script>
    const TOKEN_KEY = "oryven_collector_token";
    const $ = (id) => document.getElementById(id);

    function renderBars(container, entries, total) {
      container.innerHTML = "";
      if (!entries.length) {
        container.innerHTML = '<div class="empty">No data recorded yet.</div>';
        return;
      }
      for (const [label, count] of entries) {
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        const row = document.createElement("div");
        row.className = "bar-row";
        row.innerHTML =
          '<div class="bar-head"><span>' + label + '</span><span style="color:#a1a1aa">' + count + ' (' + pct + '%)</span></div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + Math.max(pct, 2) + '%"></div></div>';
        container.appendChild(row);
      }
    }

    function renderDaily(daily) {
      const el = $("dailyChart");
      el.innerHTML = "";
      const max = Math.max(1, ...daily.map((d) => d.pings));
      for (const item of daily) {
        const pct = Math.round((item.pings / max) * 100);
        const col = document.createElement("div");
        col.className = "day-col";
        col.title = item.day + ": " + item.pings + " heartbeats";
        col.innerHTML =
          '<div class="day-bar" style="height:' + Math.max(pct, item.pings > 0 ? 8 : 3) + '%;opacity:' + (item.pings > 0 ? 0.9 : 0.15) + '"></div>' +
          '<span class="day-lbl">' + item.day.slice(5) + '</span>';
        el.appendChild(col);
      }
    }

    async function loadStats() {
      const token = sessionStorage.getItem(TOKEN_KEY) || "";
      const headers = token ? { Authorization: "Bearer " + token } : {};
      try {
        const res = await fetch("/v1/stats", { headers });
        if (res.status === 401) {
          $("dashboard").classList.add("hidden");
          $("authCard").classList.remove("hidden");
          $("lockBtn").classList.add("hidden");
          if (token) {
            $("authError").textContent = "Invalid token. Please try again.";
            $("authError").classList.remove("hidden");
          }
          return;
        }
        const data = await res.json();
        $("authCard").classList.add("hidden");
        $("authError").classList.add("hidden");
        $("dashboard").classList.remove("hidden");
        if (token) $("lockBtn").classList.remove("hidden");

        $("kpiTotal").textContent = Number(data.totalInstances || 0).toLocaleString();
        $("kpi24h").textContent = Number(data.activeLast24h || 0).toLocaleString();
        $("kpi7d").textContent = Number(data.activeLast7d || 0).toLocaleString();
        $("kpi30d").textContent = Number(data.activeLast30d || 0).toLocaleString();

        const versions = (data.versionBreakdown || []).map((v) => [v.version, v.count]);
        renderBars($("versionList"), versions, data.totalInstances || 1);

        const mediaEntries = Object.entries(data.mediaTypeBreakdown30d || {}).sort((a, b) => b[1] - a[1]);
        renderBars($("mediaList"), mediaEntries, data.activeLast30d || 1);

        renderDaily(data.dailyHeartbeats14d || []);
        $("updatedAt").textContent = "Updated " + new Date().toLocaleTimeString();
      } catch (err) {
        $("updatedAt").textContent = "Failed to load stats.";
      }
    }

    $("authForm").addEventListener("submit", (e) => {
      e.preventDefault();
      sessionStorage.setItem(TOKEN_KEY, $("tokenInput").value.trim());
      $("tokenInput").value = "";
      void loadStats();
    });
    $("refreshBtn").addEventListener("click", () => void loadStats());
    $("lockBtn").addEventListener("click", () => {
      sessionStorage.removeItem(TOKEN_KEY);
      void loadStats();
    });

    void loadStats();
  </script>
</body>
</html>`;
