# Batch 224 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 30 min (last beat 2026-12-17 06:47 IST,
batch 223), checked 2026-12-17 07:18 IST, no browser task or subagent
running. SignValid live test blocked on the user's genuine CCA-signed PDF;
GTA stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program.

Dedupe by function against our 1598 tools: no SSH client, UFW, iptables,
nftables, Chrony or logrotate config generator existed.
Six genuinely missing tools, in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **ssh-config-generator** — `~/.ssh/config` Host block, alias, hostname,
  user, port, IdentityFile, keepalive, ForwardAgent off.
- **ufw-config-generator** — `ufw-setup.sh`, default deny incoming,
  rate-limited SSH, HTTP/HTTPS, trusted-network app port.
- **iptables-config-generator** — `rules.v4` iptables-restore format,
  default DROP, conntrack, rate-limited SSH, drop logging.
- **nftables-config-generator** — `nftables.conf` inet table, drop
  policy, rate-limited SSH, trusted-network app port.
- **chrony-config-generator** — `chrony.conf`, NTP pool, allow network,
  makestep, rtcsync, local stratum fallback.
- **logrotate-config-generator** — logrotate stanza, frequency, rotation
  count, size trigger, compress/delaycompress.

1604 tools total.

## Proof
- Build exit 0 (3421 pages, sitemap 1751), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (SshTool224 / UfwTool224 /
  IptablesTool224 / NftablesTool224 / ChronyTool224 / LogrotateTool224 and
  the EX224 constants) in the built chunks. All 6 pages in dist and sitemap.
- Deployed production 566c75c2 (assets uploaded 3562).
- Cloud browser live check with cache-busting (?v=224a), defaults only:
  PASS 6/6 — "SSH config ready — myserver (deploy@server.example.com:22)",
  "UFW rules ready — SSH 22 limited, default deny incoming",
  "iptables rules ready — SSH 22, default DROP",
  "nftables config ready — SSH 22, policy drop",
  "Chrony config ready — pool pool.ntp.org, allow 192.168.1.0/24",
  "Logrotate config ready — daily, keep 14 rotations".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
