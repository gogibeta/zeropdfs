# Batch 217 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 23 min (last beat 2026-12-17 01:54 IST,
batch 216), checked 2026-12-17 02:17 IST, no browser task or subagent
running. GitHub todo.md matched the local copy (byte-identical).
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program.

Dedupe by function against our 1556 tools: no Consul, Vault policy,
Alertmanager, Loki, Vector or Envoy config generator existed. Six
genuinely missing tools, in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **consul-config-generator** — Consul `app.hcl` service registration
  with HTTP health check.
- **vault-policy-generator** — Vault `app-policy.hcl` ACL policy,
  read-only KV path plus token self-renewal.
- **alertmanager-config-generator** — `alertmanager.yml` routing
  grouped alerts to email with inhibition rules.
- **loki-config-generator** — Grafana Loki `loki.yaml`, S3 storage,
  TSDB schema, retention.
- **vector-config-generator** — Vector `vector.toml` pipeline tailing
  a log file and shipping JSON to Loki.
- **envoy-config-generator** — Envoy `envoy.yaml` HTTP listener and
  upstream cluster.

1562 tools total.

## Proof
- Build exit 0 (3337 pages, sitemap 1709), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (ConsulTool217 /
  VaultPolicyTool217 / AlertmanagerTool217 / LokiTool217 /
  VectorTool217 / EnvoyTool217 and the EX217 constants) in the built
  chunks. All 6 pages in dist and sitemap.
- Deployed production 8bbc90e9 (assets uploaded 3478).
- Cloud browser live check with cache-busting (?v=217a), defaults only:
  PASS 6/6 — "Consul config ready — app, port 3000", "Vault policy
  ready — app, secret/data/app", "Alertmanager config ready —
  team-email, alerts@example.com", "Loki config ready — port 3100,
  retention 744h", "Vector config ready — app, /var/log/app.log",
  "Envoy config ready — app, listen 8080".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
