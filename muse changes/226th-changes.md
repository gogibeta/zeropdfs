# Batch 226 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 29 min (last beat 2026-12-17 08:03 IST,
batch 225), checked 2026-12-17 08:32 IST, no browser task or subagent
running. GitHub todo.md identical to local. SignValid live test blocked on
the user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never
build); URL-to-PDF CORS-blocked. Resumed the competitor dedupe-build
program.

Dedupe by function against our 1610 tools: no Telegraf, vsftpd,
FreeRADIUS, OpenLDAP, Kea DHCP or sysctl config generator existed
(caddyfile-generator and grafana-dashboard-generator already ours, so
Caddy/Grafana config variants were skipped as duplicates).
Six genuinely missing tools, in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **telegraf-config-generator** — `telegraf.conf` agent, CPU/mem/disk/net
  inputs, InfluxDB v2 output with `$INFLUX_TOKEN` env reference.
- **vsftpd-config-generator** — `vsftpd.conf`, local users only, chroot,
  passive port range, client caps, TLS warning.
- **freeradius-config-generator** — `clients.conf` NAS block,
  require_message_authenticator, placeholder secret only.
- **openldap-config-generator** — `slapd.conf` MDB database, indexes,
  password-safe ACLs, `{SSHA}` placeholder rootpw.
- **kea-dhcp-config-generator** — `kea-dhcp4.conf` JSON, subnet, pool,
  routers/DNS option-data, memfile leases.
- **sysctl-config-generator** — `sysctl.d` tuning file, swappiness,
  somaxconn, file-max, TCP timeouts.

1616 tools total.

## Proof
- Build exit 0 (3445 pages, sitemap 1763), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (TelegrafTool226 / VsftpdTool226 /
  FreeradiusTool226 / OpenldapTool226 / KeaTool226 / SysctlTool226, the
  EX226 constants, clean226) in the built chunks. Switch cases anchored
  on the batch-225 unbound case line in the main switch. All 6 pages in
  dist and sitemap.
- Deployed production bdfa6e2d (assets uploaded 3586).
- Cloud browser live check with cache-busting (?v=226a), defaults only:
  PASS 6/6 — "Telegraf config ready — server1, every 10s to bucket
  metrics", "vsftpd config ready — port 21, passive 40000-40100, root
  /srv/ftp", "FreeRADIUS config ready — client 192.168.1.0/24 on ports
  1812/1813", "OpenLDAP config ready — base dc=example,dc=com, data in
  /var/lib/ldap", "Kea DHCP config ready — 192.168.1.0/24 pool
  192.168.1.100-192.168.1.200", "sysctl config ready — swappiness 10,
  somaxconn 4096".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
