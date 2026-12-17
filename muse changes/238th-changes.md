# Batch 238 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 34 min (last beat 2026-12-17 15:13 IST,
batch 237), checked 2026-12-17 15:48 IST, no browser task or subagent
running. SignValid live test blocked on the user's genuine CCA-signed
PDF; GTA stays deleted (batch 89, never build); URL-to-PDF CORS-blocked.
Resumed the competitor dedupe-build program.

Dedupe by function against our 1682 tools: no Supabase, PocketBase,
Metabase, SearXNG, Mastodon or NocoDB config generator existed. Six
genuinely missing tools, in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **supabase-config-generator** — `supabase.env`, Postgres host, public URLs.
- **pocketbase-config-generator** — `pocketbase.env`, data folder, time zone.
- **metabase-config-generator** — `metabase.env`, PostgreSQL app storage.
- **searxng-config-generator** — `searxng.env`, instance name, base URL.
- **mastodon-config-generator** — `.env.production`, local domain, database.
- **nocodb-config-generator** — `nocodb.env`, public URL, database settings.

1688 tools total.

## Proof
- Build exit 0 (3589 pages, sitemap 1835), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (SupabaseTool238 / PocketbaseTool238 /
  MetabaseTool238 / SearxngTool238 / MastodonTool238 / NocodbTool238, the
  EX238 constants, clean238) in the built chunks. All 6 pages in dist
  and sitemap.
- Deploy production 2e89c6cd (assets uploaded 3730).
- Cloud browser live check with cache-busting (?v=238a), defaults only:
  PASS 6/6 — "Supabase config ready — https://supabase.example.com/
  port 8000, database postgres", "PocketBase config ready —
  https://pocketbase.example.com/ port 8090, data at /pb_data",
  "Metabase config ready — https://metabase.example.com/ port 3000,
  database metabase", "SearXNG config ready — https://search.example.com/
  port 8080, instance My Search", "Mastodon config ready —
  https://social.example.com/ port 3000, database mastodon", "NocoDB
  config ready — https://nocodb.example.com/ port 8080, database nocodb".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
