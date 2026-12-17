# Batch 234 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 23 min (last beat 2026-12-17 12:11 IST,
batch 233), checked 2026-12-17 12:34 IST, no browser task or subagent
running. GitHub todo fetched and identical to local; SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89, never build); URL-to-PDF CORS-blocked. Resumed the
competitor dedupe-build program.

Dedupe by function against our 1658 tools: no Firefly III, Vikunja,
Gotify, ntfy, changedetection.io or File Browser config generator
existed. Six genuinely missing tools, in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample, saved in
the browser only:

- **firefly-iii-config-generator** — `firefly-iii.env`, PostgreSQL
  backend, app URL, 32-character APP_KEY placeholder.
- **vikunja-config-generator** — `vikunja.env`, PostgreSQL backend,
  public URL, registration closed.
- **gotify-config-generator** — `gotify.env`, SQLite in the data
  folder, named admin user.
- **ntfy-config-generator** — `ntfy.env`, message cache, auth
  database, deny-all default access.
- **changedetection-config-generator** — `changedetection.env`,
  data folder, base URL, time zone.
- **filebrowser-config-generator** — `filebrowser.env`, served root
  folder, database file path.

1664 tools total.

## Proof
- Build exit 0 (3541 pages, sitemap 1811), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (FireflyTool234 / VikunjaTool234 /
  GotifyTool234 / NtfyTool234 / ChangedetectionTool234 /
  FilebrowserTool234, the EX234 constants, clean234) in the built chunks.
  Switch cases anchored on the batch-233 navidrome case line in the main
  switch. All 6 pages in dist and sitemap.
- Deployed production bb84821e (assets uploaded 3682).
- Cloud browser live check with cache-busting (?v=234a), defaults only:
  PASS 6/6 — "Firefly III config ready — https://money.example.com/
  port 8080, database firefly", "Vikunja config ready —
  https://tasks.example.com/ port 3456, database vikunja", "Gotify
  config ready — https://push.example.com/ port 80, data at /app/data",
  "ntfy config ready — https://ntfy.example.com/ port 2586, cache at
  /var/cache/ntfy/cache.db", "changedetection.io config ready —
  https://watch.example.com/ port 5000, data at /datastore",
  "File Browser config ready — https://files.example.com/ port 80,
  root at /srv".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
