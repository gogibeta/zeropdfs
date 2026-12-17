# Batch 222 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 21 min (last beat 2026-12-17 05:11 IST,
batch 221), checked 2026-12-17 05:34 IST, no browser task or subagent
running. SignValid live test blocked on the user's genuine CCA-signed PDF;
GTA stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program.

Dedupe by function against our 1586 tools: no Cassandra, ClickHouse,
Memcached, Varnish, Squid or WireGuard config generator existed.
Six genuinely missing tools, in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **cassandra-config-generator** — `cassandra.yaml`, cluster name, seeds,
  native transport port, data/commitlog directories, password auth.
- **clickhouse-config-generator** — `config.xml`, HTTP/native ports,
  data path, memory budget note.
- **memcached-config-generator** — `memcached.conf`, memory limit, port,
  connections, threads, UDP disabled.
- **varnish-config-generator** — `default.vcl` (VCL 4.1), backend with
  health probe, TTL/grace, X-Cache HIT/MISS header.
- **squid-config-generator** — `squid.conf` forward proxy, localnet ACL,
  Safe_ports/CONNECT rules, disk cache.
- **wireguard-config-generator** — `wg0.conf`, interface address, listen
  port, peer block with key placeholders (no real keys generated/stored).

1592 tools total.

## Proof
- Build exit 0 (3397 pages, sitemap 1739), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (CassandraTool222 /
  ClickhouseTool222 / MemcachedTool222 / VarnishTool222 / SquidTool222 /
  WireguardTool222 and the EX222 constants) in the built chunks.
  All 6 pages in dist and sitemap.
- Deployed production 94501eb3 (assets uploaded 3538).
- Cloud browser live check with cache-busting (?v=222a), defaults only:
  PASS 6/6 — "Cassandra config ready — app-cluster, port 9042",
  "ClickHouse config ready — HTTP 8123, native 9000",
  "Memcached config ready — 512 MB, port 11211",
  "Varnish config ready — backend 127.0.0.1:8080, TTL 3600s",
  "Squid config ready — port 3128, cache 1024 MB",
  "WireGuard config ready — 10.0.0.1/24, port 51820".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
