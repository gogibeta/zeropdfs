# Batch 236 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 25 min (last beat 2026-12-17 13:37 IST,
batch 235), checked 2026-12-17 14:02 IST, no browser task or subagent
running. SignValid live test blocked on the user's genuine CCA-signed
PDF; GTA stays deleted (batch 89, never build); URL-to-PDF CORS-blocked.
Resumed the competitor dedupe-build program.

Dedupe by function against our 1670 tools: no Audiobookshelf, PhotoPrism,
Frigate, Coolify, Dokploy or Memos config generator existed (Paperless-ngx
already ours, skipped). Six genuinely missing tools, in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device with a
built-in sample, saved in the browser only:

- **audiobookshelf-config-generator** — `audiobookshelf.env`, config and
  metadata folders.
- **photoprism-config-generator** — `photoprism.env`, admin user, storage
  and originals folders.
- **frigate-config-generator** — `frigate.env`, RTSP password kept out of
  config.yml.
- **coolify-config-generator** — `coolify.env`, PostgreSQL backend,
  dashboard URL.
- **dokploy-config-generator** — `dokploy.env`, advertised address,
  PostgreSQL database URL.
- **memos-config-generator** — `memos.env`, production mode, data folder.

1676 tools total.

## Proof
- Build exit 0 (3565 pages, sitemap 1823), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (AudiobookshelfTool236 /
  PhotoprismTool236 / FrigateTool236 / CoolifyTool236 / DokployTool236 /
  MemosTool236, the EX236 constants, clean236) in the built chunks.
  Switch cases anchored on the batch-235 komga case line in the main
  switch. All 6 pages in dist and sitemap.
- First deploy production 30e61cfa: cloud browser live check (?v=236a)
  PASS 5/6 — Frigate island blank. Cause: its note text contained a JSX
  brace expression naming an undefined variable, crashing hydration.
  Fixed by rewording, rebuilt (exit 0, bare-name 0), redeployed
  production d837438b (assets uploaded 3706).
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  "Audiobookshelf config ready — https://books.example.com/ port 3333,
  config at /config", "PhotoPrism config ready —
  https://photos.example.com/ port 2342, originals at
  /photoprism/originals", "Frigate config ready —
  https://frigate.example.com/ port 5000, config at /config" (?v=236b
  re-check), "Coolify config ready — https://coolify.example.com/
  port 8000, database coolify", "Dokploy config ready —
  https://dokploy.example.com/ port 3000, database dokploy", "Memos
  config ready — https://memos.example.com/ port 5230, data at
  /var/opt/memos".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
