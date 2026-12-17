# Batch 237 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 29 min (last beat 2026-12-17 14:34 IST,
batch 236), checked 2026-12-17 15:03 IST, no browser task or subagent
running. SignValid live test blocked on the user's genuine CCA-signed
PDF; GTA stays deleted (batch 89, never build); URL-to-PDF CORS-blocked.
Resumed the competitor dedupe-build program.

Dedupe by function against our 1676 tools: no Portainer, Pi-hole,
wg-easy, Stirling PDF, Plane or Appwrite config generator existed
(Immich, Vaultwarden, Jellyfin, Nextcloud, Gitea, Uptime Kuma,
Home Assistant, AdGuard Home, Forgejo, Authentik, Keycloak, Grafana,
BookStack, Wiki.js, Outline, n8n already ours, skipped). Six genuinely
missing tools, in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device with a built-in sample, saved in the browser only:

- **portainer-config-generator** — `portainer.env`, data folder, time zone.
- **pi-hole-config-generator** — `pihole.env`, upstream DNS, admin port.
- **wg-easy-config-generator** — `wg-easy.env`, public host, WireGuard
  UDP port.
- **stirling-pdf-config-generator** — `stirling-pdf.env`, login security
  enabled, config folder.
- **plane-config-generator** — `plane.env`, PostgreSQL database URL,
  public web URL.
- **appwrite-config-generator** — `appwrite.env`, domain, MariaDB
  database settings.

1682 tools total.

## Proof
- Build exit 0 (3577 pages, sitemap 1829), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (PortainerTool237 / PiholeTool237 /
  WgeasyTool237 / StirlingTool237 / PlaneTool237 / AppwriteTool237, the
  EX237 constants, clean237) in the built chunks. Switch cases anchored
  on the batch-236 memos case line in the main switch. All 6 pages in
  dist and sitemap.
- Deploy production d20c8e69 (assets uploaded 3718).
- Cloud browser live check with cache-busting (?v=237a), defaults only:
  PASS 6/6 — "Portainer config ready — https://portainer.example.com/
  port 9443, data at /data", "Pi-hole config ready —
  https://pihole.example.com/ port 80, upstream 1.1.1.1", "wg-easy
  config ready — https://vpn.example.com/ port 51821, WireGuard port
  51820", "Stirling PDF config ready — https://pdf.example.com/ port
  8080, config at /configs", "Plane config ready —
  https://plane.example.com/ port 3000, database plane", "Appwrite
  config ready — https://appwrite.example.com/ port 80, database
  appwrite".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
