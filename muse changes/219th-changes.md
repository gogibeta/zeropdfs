# Batch 219 — competitor gaps: 6 new tools (2026-12-17)

Watchdog resume: heartbeat stale 33 min (last beat 2026-12-17 03:14 IST,
batch 218), checked 2026-12-17 03:47 IST, no browser task or subagent
running. SignValid live test blocked on the user's genuine CCA-signed PDF;
GTA stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program.

Dedupe by function against our 1568 tools: no Kong, Fluentd, Filebeat,
OpenTelemetry Collector, Tempo or Thanos config generator existed.
Six genuinely missing tools, in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **kong-config-generator** — Kong declarative `kong.yaml`, host/path
  routing to an upstream, rate-limiting plugin.
- **fluentd-config-generator** — `fluent.conf` tailing JSON logs and
  forwarding tagged records with a file buffer.
- **filebeat-config-generator** — `filebeat.yml` harvesting log files
  into an Elasticsearch service index.
- **opentelemetry-collector-generator** — `otel-collector.yaml` OTLP
  receivers, batch/resource processors, traces/metrics/logs pipelines.
- **tempo-config-generator** — Grafana Tempo `tempo.yaml`, OTLP
  receivers, S3 block storage, retention.
- **thanos-config-generator** — Thanos S3 object-store YAML with
  sidecar/store/compactor commands and raw retention.

1574 tools total.

## Proof
- First deploy (792f474e) FAILED live 0/6: the six switch cases were
  inserted into an earlier `switch (lang)` in the same file instead of
  the DevRelTools slug switch, so every page showed "This tool is not
  available." Cases moved after the Istio case, rebuilt, redeployed.
- Build exit 0 (3361 pages, sitemap 1721), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (KongTool219 / FluentdTool219 /
  FilebeatTool219 / OtelTool219 / TempoTool219 / ThanosTool219 and the
  EX219 constants) in the built chunks. All 6 pages in dist and sitemap.
- Deployed production de15fd02 (assets uploaded 3502).
- Cloud browser live check with cache-busting (?v=219b), defaults only:
  PASS 6/6 — "Kong config ready — app, app.example.com",
  "Fluentd config ready — app, localhost:24224",
  "Filebeat config ready — app, /var/log/app/*.log",
  "OpenTelemetry Collector config ready — app, localhost:4317",
  "Tempo config ready — port 3200, retention 720h",
  "Thanos config ready — thanos-blocks, retention 90d".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
