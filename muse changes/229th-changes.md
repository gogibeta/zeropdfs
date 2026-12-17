# Batch 229 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 21 min (last beat 2026-12-17 09:41 IST,
batch 228), checked 2026-12-17 10:02 IST, no browser task or subagent
running. GitHub todo.md identical to local (sha256 match). SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89, never build); URL-to-PDF CORS-blocked. Resumed the competitor
dedupe-build program.

Dedupe by function against our 1628 tools: no lighttpd, MinIO, Keycloak,
Authelia, Headscale or Mattermost config generator existed (Caddyfile,
Grafana dashboard, Vault policy and Nomad job generators are different
tools). Six genuinely missing tools, in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **lighttpd-config-generator** — `lighttpd.conf`, static site, access
  log, connection cap, dotfile protection.
- **minio-config-generator** — `minio.env`, placeholder root credentials,
  data volume, separate API and console ports.
- **keycloak-config-generator** — `keycloak.conf`, PostgreSQL backend,
  behind a TLS reverse proxy.
- **authelia-config-generator** — `configuration.yml`, file user backend,
  deny-by-default access control, placeholder secrets.
- **headscale-config-generator** — `config.yaml`, self-hosted Tailscale
  control server, MagicDNS, SQLite storage.
- **mattermost-config-generator** — `config.json`, closed server,
  PostgreSQL storage, local file uploads.

1634 tools total.

## Proof
- Build exit 0 (3481 pages, sitemap 1781), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (LighttpdTool229 / MinioTool229 /
  KeycloakTool229 / AutheliaTool229 / HeadscaleTool229 /
  MattermostTool229, the EX229 constants, clean229) in the built chunks.
  Switch cases anchored on the batch-228 gitea case line in the main
  switch. All 6 pages in dist and sitemap.
- Deployed production 8f8cd612 (assets uploaded 3622).
- Cloud browser live check with cache-busting (?v=229a), defaults only:
  PASS 6/6 — "Lighttpd config ready — www.example.com port 80, docroot
  /var/www/html", "MinIO config ready — https://s3.example.com/ API port
  9000, console 9001", "Keycloak config ready — auth.example.com port
  8080, database keycloak", "Authelia config ready — login.example.com
  port 9091, default policy deny", "Headscale config ready —
  https://headscale.example.com/ port 8080, tailnet
  tailnet.example.com", "Mattermost config ready —
  https://chat.example.com/ port 8065".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
