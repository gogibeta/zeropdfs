# Batch 231 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 21 min (last beat 2026-12-17 10:41 IST,
batch 230), checked 2026-12-17 11:02 IST, no browser task or subagent
running. GitHub todo.md identical to local (sha256 match). SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89, never build); URL-to-PDF CORS-blocked. Resumed the competitor
dedupe-build program.

Dedupe by function against our 1640 tools: no Paperless-ngx, Home
Assistant, AdGuard Home, Uptime Kuma, Ghost or BookStack config generator
existed. Six genuinely missing tools, in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **paperless-ngx-config-generator** — `paperless.env`, PostgreSQL
  backend, media root, OCR language, placeholder secrets.
- **home-assistant-config-generator** — `configuration.yaml`, trusted
  reverse proxy, PostgreSQL recorder, time zone.
- **adguard-home-config-generator** — `AdGuardHome.yaml`, encrypted
  upstream DNS, filtering on, setup-wizard note.
- **uptime-kuma-config-generator** — `uptime-kuma.env`, persistent data
  directory, WebSocket reverse-proxy note.
- **ghost-config-generator** — `config.production.json`, MySQL storage,
  SMTP mail, content path.
- **bookstack-config-generator** — `bookstack.env`, MySQL storage, SMTP
  mail, public app URL.

1646 tools total.

## Proof
- Build exit 0 (3505 pages, sitemap 1793), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (PaperlessTool231 /
  HomeAssistantTool231 / AdguardTool231 / UptimeKumaTool231 /
  GhostTool231 / BookstackTool231, the EX231 constants, clean231) in the
  built chunks. Switch cases anchored on the batch-230 authentik case
  line in the main switch. All 6 pages in dist and sitemap.
- Deployed production a01b737d (assets uploaded 3646).
- Cloud browser live check with cache-busting (?v=231a), defaults only:
  PASS 6/6 — "Paperless-ngx config ready — https://docs.example.com/
  port 8000, database paperless", "Home Assistant config ready —
  https://home.example.com/ port 8123, timezone Asia/Kolkata", "AdGuard
  Home config ready — https://dns.example.com/ port 3000, DNS 53",
  "Uptime Kuma config ready — https://status.example.com/ port 3001,
  data /app/data", "Ghost config ready — https://blog.example.com/ port
  2368, database ghost", "BookStack config ready —
  https://wiki.example.com/ port 8080, database bookstack".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
