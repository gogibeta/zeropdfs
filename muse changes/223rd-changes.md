# Batch 223 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 32 min (last beat 2026-12-17 05:47 IST,
batch 222), checked 2026-12-17 06:19 IST, no browser task or subagent
running. SignValid live test blocked on the user's genuine CCA-signed PDF;
GTA stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program.

Dedupe by function against our 1592 tools: no OpenVPN, Postfix, Dovecot,
BIND9, ISC DHCP or Fail2ban config generator existed.
Six genuinely missing tools, in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **openvpn-config-generator** — `server.conf`, port, tunnel subnet,
  pushed DNS, max clients, nobody/nogroup drop.
- **postfix-config-generator** — `main.cf`, hostname/domain, trusted
  networks, message size limit, TLS may.
- **dovecot-config-generator** — `dovecot.conf`, IMAP/POP3, Maildir,
  required TLS with Let's Encrypt paths.
- **bind9-config-generator** — `named.conf.options`, trusted ACL,
  forwarders, recursion restricted to trusted, cache size.
- **isc-dhcp-config-generator** — `dhcpd.conf`, subnet, address pool,
  gateway, DNS, derived broadcast address.
- **fail2ban-config-generator** — `jail.local`, ban/find time, max
  retries, ignoreip, sshd + nginx-http-auth jails.

1598 tools total.

## Proof
- Build exit 0 (3409 pages, sitemap 1745), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (OpenvpnTool223 / PostfixTool223 /
  DovecotTool223 / Bind9Tool223 / DhcpTool223 / Fail2banTool223 and the
  EX223 constants) in the built chunks. All 6 pages in dist and sitemap.
- Deployed production 15d833fe (assets uploaded 3550).
- Cloud browser live check with cache-busting (?v=223a), defaults only:
  PASS 6/6 — "OpenVPN config ready — port 1194, subnet 10.8.0.0/24",
  "Postfix config ready — mail.example.com, max 25 MB",
  "Dovecot config ready — imap pop3, mail.example.com",
  "BIND9 config ready — port 53, cache 256 MB",
  "DHCP config ready — subnet 192.168.1.0/24, pool 192.168.1.100 192.168.1.200",
  "Fail2ban config ready — ban 3600s after 5 retries".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
