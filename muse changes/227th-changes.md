# Batch 227 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 23 min (last beat 2026-12-17 08:39 IST,
batch 226), checked 2026-12-17 09:02 IST, no browser task or subagent
running. GitHub todo.md identical to local. SignValid live test blocked on
the user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never
build); URL-to-PDF CORS-blocked. Resumed the competitor dedupe-build
program.

Dedupe by function against our 1616 tools: no Mosquitto, Zabbix agent,
snmpd, collectd, Keepalived or strongSwan config generator existed.
Six genuinely missing tools, in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **mosquitto-config-generator** — `mosquitto.conf` MQTT listener,
  anonymous off, password file, persistence, connection cap, TLS note.
- **zabbix-agent-config-generator** — `zabbix_agentd.conf`, passive +
  active checks, hostname, listen port, refresh interval.
- **snmpd-config-generator** — Net-SNMP `snmpd.conf`, read-only
  community restricted to the monitoring network, placeholder community.
- **collectd-config-generator** — `collectd.conf` CPU/memory/load/disk/
  interface plugins, network plugin to a collectd server.
- **keepalived-config-generator** — VRRP `keepalived.conf` floating VIP,
  interface, router ID, priority, MASTER/BACKUP notes.
- **strongswan-config-generator** — `swanctl.conf` IKEv2, cert server
  auth, EAP clients, address pool, placeholder secret only.

1622 tools total.

## Proof
- Build exit 0 (3457 pages, sitemap 1769), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (MosquittoTool227 / ZabbixTool227 /
  SnmpdTool227 / CollectdTool227 / KeepalivedTool227 / StrongswanTool227,
  the EX227 constants, clean227) in the built chunks. Switch cases anchored
  on the batch-226 sysctl case line in the main switch. All 6 pages in
  dist and sitemap.
- Deployed production 0d5a7f7b (assets uploaded 3598).
- Cloud browser live check with cache-busting (?v=227a), defaults only:
  PASS 6/6 — "Mosquitto config ready — port 1883, anonymous off, max 100
  connections", "Zabbix agent config ready — server1 reporting to
  192.168.1.10 on port 10050", "snmpd config ready — UDP 161, read-only
  from 192.168.1.0/24", "collectd config ready — server1 every 10s to
  192.168.1.10:25826", "Keepalived config ready — VIP 192.168.1.100/24 on
  eth0, priority 100", "strongSwan config ready — IKEv2 203.0.113.10 to
  198.51.100.20, pool 10.10.10.0/24".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
