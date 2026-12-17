# Batch 232 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-17 11:11 IST,
batch 231), checked 2026-12-17 11:32 IST, no browser task or subagent
running. GitHub todo.md identical to local. SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89, never build); URL-to-PDF CORS-blocked. Resumed the competitor
dedupe-build program.

Dedupe by function against our 1646 tools: no Wiki.js, Outline, n8n,
Directus, Umami or FreshRSS config generator existed. Six genuinely
missing tools, in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device with a built-in sample, saved in the browser only:

- **wikijs-config-generator** — `config.yml`, PostgreSQL backend,
  connection pool, data path.
- **outline-config-generator** — `outline.env`, PostgreSQL + Redis,
  local file storage, placeholder secrets.
- **n8n-config-generator** — `n8n.env`, PostgreSQL storage, webhook
  URL, time zone, encryption-key note.
- **directus-config-generator** — `directus.env`, PostgreSQL storage,
  local uploads, admin account.
- **umami-config-generator** — `umami.env`, PostgreSQL storage,
  telemetry off, tracker script name.
- **freshrss-config-generator** — `freshrss.env`, Docker install/user
  variables, feed-refresh cron, time zone.

1652 tools total.

## Proof
- Build exit 0 (3517 pages, sitemap 1799), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (WikijsTool232 / OutlineTool232 /
  N8nTool232 / DirectusTool232 / UmamiTool232 / FreshrssTool232, the
  EX232 constants, clean232) in the built chunks. Switch cases anchored
  on the batch-231 bookstack case line in the main switch. All 6 pages
  in dist and sitemap.
- Deployed production 75ea1136 (assets uploaded 3658).
- Cloud browser live check with cache-busting (?v=232a), defaults only:
  PASS 6/6 — "Wiki.js config ready — https://wiki.example.com/
  port 3000, database wiki", "Outline config ready —
  https://docs.example.com/ port 3000, database outline", "n8n config
  ready — https://automation.example.com/ port 5678, timezone
  Asia/Kolkata", "Directus config ready — https://cms.example.com/
  port 8055, database directus", "Umami config ready —
  https://analytics.example.com/ port 3000, database umami", "FreshRSS
  config ready — https://feeds.example.com/ port 8080, user admin".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
