# Batch 230 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-17 10:11 IST,
batch 229), checked 2026-12-17 10:32 IST, no browser task or subagent
running. GitHub todo.md identical to local (sha256 match). SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89, never build); URL-to-PDF CORS-blocked. Resumed the competitor
dedupe-build program.

Dedupe by function against our 1634 tools: no Nextcloud, Immich, Jellyfin,
Vaultwarden, Forgejo or Authentik config generator existed (Gitea, Keycloak
and Authelia generators are different tools). Six genuinely missing tools,
in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device with a
built-in sample, saved in the browser only:

- **nextcloud-config-generator** — `config.php`, PostgreSQL backend,
  trusted domain, TLS reverse proxy, placeholder secrets.
- **immich-config-generator** — `immich.env`, Docker Compose env,
  separate upload location, PostgreSQL database.
- **jellyfin-config-generator** — `network.xml`, remote access on,
  UPnP off, trusted local reverse proxy.
- **vaultwarden-config-generator** — `vaultwarden.env`, signups closed
  by default, Argon2 admin-token placeholder.
- **forgejo-config-generator** — `app.ini`, PostgreSQL storage,
  registration closed, built-in SSH server.
- **authentik-config-generator** — `authentik.env`, Docker Compose env,
  PostgreSQL storage, placeholder secrets.

1640 tools total.

## Proof
- Build exit 0 (3493 pages, sitemap 1787), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (NextcloudTool230 / ImmichTool230 /
  JellyfinTool230 / VaultwardenTool230 / ForgejoTool230 /
  AuthentikTool230, the EX230 constants, clean230) in the built chunks.
  Switch cases anchored on the batch-229 mattermost case line in the main
  switch. All 6 pages in dist and sitemap.
- Deployed production 5bae94f8 (assets uploaded 3634).
- Cloud browser live check with cache-busting (?v=230a), defaults only:
  PASS 6/6 — "Nextcloud config ready — https://cloud.example.com/ port
  8080, database nextcloud", "Immich config ready —
  https://photos.example.com/ port 2283, uploads /mnt/photos", "Jellyfin
  config ready — https://media.example.com/ port 8096, data
  /var/lib/jellyfin", "Vaultwarden config ready —
  https://vault.example.com/ port 8080, signups false", "Forgejo config
  ready — https://git.example.com/ port 3000, SSH 2222", "Authentik
  config ready — https://auth.example.com/ port 9000, database
  authentik".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
