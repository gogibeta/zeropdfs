# Batch 228 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-17 09:10 IST,
batch 227), checked 2026-12-17 09:32 IST, no browser task or subagent
running. GitHub todo.md identical to local (sha256 match). SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89, never build); URL-to-PDF CORS-blocked. Resumed the competitor
dedupe-build program.

Dedupe by function against our 1622 tools: no ProFTPD, Pure-FTPd, Exim,
Kibana, Logstash or Gitea config generator existed. Six genuinely missing
tools, in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device
with a built-in sample, saved in the browser only:

- **proftpd-config-generator** — `proftpd.conf`, chrooted homes, passive
  port range, login denied until TLS is enabled.
- **pure-ftpd-config-generator** — `pure-ftpd.conf`, chrooted users,
  anonymous off, per-IP connection limits.
- **exim-config-generator** — Exim main-section settings, relay only for
  the trusted network, never an open relay.
- **kibana-config-generator** — `kibana.yml` bound to localhost, pointing
  at Elasticsearch, service-token note.
- **logstash-config-generator** — Beats input to Elasticsearch pipeline,
  daily indices, placeholder writer password.
- **gitea-config-generator** — `app.ini`, registration off, sign-in
  required, SQLite storage, placeholder secrets.

1628 tools total.

## Proof
- Build exit 0 (3469 pages, sitemap 1775), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (ProftpdTool228 / PureftpdTool228 /
  EximTool228 / KibanaTool228 / LogstashTool228 / GiteaTool228, the EX228
  constants, clean228) in the built chunks. Switch cases anchored on the
  batch-227 strongswan case line in the main switch. All 6 pages in dist
  and sitemap.
- Deployed production a45e81bc (assets uploaded 3610).
- Cloud browser live check with cache-busting (?v=228a), defaults only:
  PASS 6/6 — "ProFTPD config ready — ftp.example.com port 21, max 30
  clients", "Pure-FTPd config ready — port 21, max 50 clients, 8 per IP",
  "Exim config ready — mail.example.com relaying only for
  192.168.1.0/24", "Kibana config ready — port 5601 to
  http://127.0.0.1:9200", "Logstash config ready — Beats 5044 to
  127.0.0.1:9200, index logs-daily", "Gitea config ready —
  https://git.example.com/ on port 3000, registration off".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
