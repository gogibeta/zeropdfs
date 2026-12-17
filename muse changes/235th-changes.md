# Batch 235 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 25 min (last beat 2026-12-17 12:52 IST,
batch 234), checked 2026-12-17 13:19 IST, no browser task or subagent
running. SignValid live test blocked on the user's genuine CCA-signed
PDF; GTA stays deleted (batch 89, never build); URL-to-PDF CORS-blocked.
Resumed the competitor dedupe-build program.

Dedupe by function against our 1664 tools: no Actual Budget, Syncthing,
HedgeDoc, Miniflux, Linkding or Komga config generator existed. Six
genuinely missing tools, in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample, saved in
the browser only:

- **actual-budget-config-generator** — `actual-budget.env`, data folder,
  upload size limit.
- **syncthing-config-generator** — `syncthing.env`, config/data folders,
  no auto-upgrade, no default folder.
- **hedgedoc-config-generator** — `hedgedoc.env`, PostgreSQL backend,
  SSL URLs, anonymous editing off.
- **miniflux-config-generator** — `miniflux.env`, PostgreSQL backend,
  migrations on start, admin user.
- **linkding-config-generator** — `linkding.env`, PostgreSQL backend,
  named superuser.
- **komga-config-generator** — `komga.env`, config folder, startup and
  hourly library scans.

1670 tools total.

## Proof
- Build exit 0 (3553 pages, sitemap 1817), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (ActualBudgetTool235 /
  SyncthingTool235 / HedgedocTool235 / MinifluxTool235 /
  LinkdingTool235 / KomgaTool235, the EX235 constants, clean235) in the
  built chunks. Switch cases anchored on the batch-234 filebrowser case
  line in the main switch. All 6 pages in dist and sitemap.
- Deployed production 0085f750 (assets uploaded 3694).
- Cloud browser live check with cache-busting (?v=235a), defaults only:
  PASS 6/6 — "Actual Budget config ready — https://budget.example.com/
  port 5006, data at /data", "Syncthing config ready —
  https://sync.example.com/ port 8384, config at /var/syncthing/config",
  "HedgeDoc config ready — https://notes.example.com/ port 3000,
  database hedgedoc", "Miniflux config ready — https://rss.example.com/
  port 8080, database miniflux", "Linkding config ready —
  https://links.example.com/ port 9090, database linkding", "Komga
  config ready — https://comics.example.com/ port 25600, config at
  /config".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
