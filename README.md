# Oryven Telemetry Collector

Lightweight, privacy-first anonymous heartbeat collector for self-hosted [Oryven](https://github.com/imLolloTv/oryven) instances.

## Privacy Guarantees
- **Strict schema enforcement (`.strict()`):** Only accepts `schemaVersion`, random `instanceId` (UUID), `appVersion`, `activeMediaTypes`, and `timestamp`. Any extra/PII field is rejected with `400`.
- **Zero IP / Header logging:** Never reads, logs, or stores client IP addresses, `User-Agent`, or reverse-proxy headers.
- **Aggregate-only stats:** `GET /v1/stats` returns only aggregate counts (total instances, active 24h/7d/30d, version breakdown, media type breakdown) without exposing individual instance IDs.

## Endpoints
- `GET /health` — Health check
- `POST /v1/heartbeat` — Ingest anonymous instance heartbeat (`202 Accepted`)
- `GET /v1/stats` — Aggregate telemetry summary (optional `Authorization: Bearer <COLLECTOR_STATS_TOKEN>`)

## Deployment (Docker / Portainer)
Primary domain: `https://oryven.dpdns.org`  
Fallback domain: `https://collector-oryven.nloreee.it`

```bash
docker compose up -d --build
```

## AI Disclosure

This project was designed, developed, and documented with the assistance of **Artificial Intelligence (AI)** tools, under human direction, review, and curation. Contributions, audits, and improvements from the community are always welcome!
