# Batch 225 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 21 min (last beat 2026-12-17 07:26 IST,
batch 224), checked 2026-12-17 07:47 IST, no browser task or subagent
running. SignValid live test blocked on the user's genuine CCA-signed PDF;
GTA stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program.

Dedupe by function against our 1604 tools: no systemd timer (the existing
systemd-service-generator is a .service, a different unit), Supervisor,
rsyslog, Samba, dnsmasq or Unbound config generator existed.
Six genuinely missing tools, in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **systemd-timer-generator** — `.timer` unit, OnCalendar schedule,
  RandomizedDelaySec, Persistent=true.
- **supervisor-config-generator** — Supervisor program block, command,
  user, numprocs, autorestart, log rotation.
- **rsyslog-config-generator** — facility forwarding rule, TCP omfwd,
  disk-assisted queue, template.
- **samba-config-generator** — `smb.conf` share, group-only write,
  trusted-network hosts allow, masks.
- **dnsmasq-config-generator** — `dnsmasq.conf`, local domain, DHCP pool,
  gateway/DNS options, upstream.
- **unbound-config-generator** — `unbound.conf` recursive resolver,
  access-control, cache sizes, local zone.

1610 tools total.

## Proof
- First deploy (4023c3bf) live check FAIL 6/6 "This tool is not
  available." — root cause: the 6 switch cases were inserted before the
  FIRST `default:` in DevRelTools.tsx (an earlier inner switch, line
  47801), not the main DevRelTools switch. Cases moved after the
  logrotate case in the main switch; lesson: anchor case insertions on
  the previous batch's case line, never on `default:`.
- Rebuild exit 0 (3433 pages, sitemap 1757), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (SystimerTool225 /
  SupervisorTool225 / RsyslogTool225 / SambaTool225 / DnsmasqTool225 /
  UnboundTool225, the EX225 constants, clean225) in the built chunks.
  All 6 pages in dist and sitemap.
- Deployed production 5e49b1fb (assets uploaded 3574).
- Cloud browser live check with cache-busting (?v=225d), defaults only:
  PASS 6/6 — "systemd timer ready — backup.timer, daily at 02:30",
  "Supervisor config ready — app, 2 process(es) as www-data",
  "rsyslog config ready — local0.* to logs.example.com:514",
  "Samba share ready — [shared] /srv/shared for @staff",
  "dnsmasq config ready — home.lan, DHCP 192.168.1.100,192.168.1.200",
  "Unbound config ready — recursive resolver for 192.168.1.0/24, local zone home.lan".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
