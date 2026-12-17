# Batch 233 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 21 min (last beat 2026-12-17 11:41 IST,
batch 232), checked 2026-12-17 12:02 IST, no browser task or subagent
running. SignValid live test blocked on the user's genuine CCA-signed
PDF; GTA stays deleted (batch 89, never build); URL-to-PDF CORS-blocked.
Resumed the competitor dedupe-build program.

Dedupe by function against our 1652 tools: no Wallabag, Linkwarden,
Mealie, Grocy, Calibre-Web or Navidrome config generator existed. Six
genuinely missing tools, in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **wallabag-config-generator** — `wallabag.env`, PostgreSQL backend,
  domain name, registration closed.
- **linkwarden-config-generator** — `linkwarden.env`, PostgreSQL
  `DATABASE_URL`, NextAuth URL, sign-ups closed.
- **mealie-config-generator** — `mealie.env`, PostgreSQL storage,
  base URL, sign-ups closed, time zone.
- **grocy-config-generator** — `grocy.env`, production mode, culture,
  currency, feature flags.
- **calibre-web-config-generator** — `calibre-web.env`, books library
  path, user IDs, time zone.
- **navidrome-config-generator** — `navidrome.env`, music/data folders,
  hourly scans, transcoding cache.

1658 tools total.

## Proof
- Build exit 0 (3529 pages, sitemap 1805), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (WallabagTool233 /
  LinkwardenTool233 / MealieTool233 / GrocyTool233 / CalibreWebTool233 /
  NavidromeTool233, the EX233 constants, clean233) in the built chunks.
  Switch cases anchored on the batch-232 freshrss case line in the main
  switch. All 6 pages in dist and sitemap.
- Deployed production 8d9cd509 (assets uploaded 3670).
- Cloud browser live check with cache-busting (?v=233a), defaults only:
  PASS 6/6 — "Wallabag config ready — https://read.example.com/
  port 80, database wallabag", "Linkwarden config ready —
  https://links.example.com/ port 3000, database linkwarden", "Mealie
  config ready — https://recipes.example.com/ port 9000, database
  mealie", "Grocy config ready — https://groceries.example.com/
  port 9283, culture en", "Calibre-Web config ready —
  https://books.example.com/ port 8083, books at /books", "Navidrome
  config ready — https://music.example.com/ port 4533, music at /music".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
