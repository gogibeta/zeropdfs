# Batch 211 — competitor gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale ~21 min (last beat 2026-12-16 22:12 IST,
batch 210), checked 22:32 IST, no browser task or subagent running.
GitHub todo, tools.ts, DevRelTools.tsx and README matched the local copies
(blob sha verified). SignValid live test blocked on the user's genuine
CCA-signed PDF; GTA stays deleted (batch 89, never build); URL-to-PDF
CORS-blocked. Resumed the competitor dedupe-build program.

Dedupe by function against our 1520 tools: no Railway, Render, Procfile,
Helm, Kustomize or Pulumi config generator existed. Six genuinely
missing tools, in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device with a built-in sample, saved in the browser only:

- **railway-config-generator** — `railway.toml` with builder, build/start
  commands, healthcheck path and restart policy.
- **render-yaml-generator** — `render.yaml` Blueprint web service with
  runtime, plan, region, build/start commands and health check.
- **procfile-generator** — Heroku-style `Procfile` with web, worker and
  release-phase processes.
- **helm-chart-generator** — Helm `Chart.yaml` with type, chart/app
  versions, Kubernetes constraint and optional Redis dependency.
- **kustomize-generator** — `kustomization.yaml` with namespace, name
  prefix, image tag, replicas and optional generated ConfigMap.
- **pulumi-config-generator** — `Pulumi.yaml` with project name, language
  runtime and default cloud region config.

1526 tools total.

## Proof
- Build exit 0 (3265 pages, sitemap 1673), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (RailwayTool211 / RenderTool211 /
  ProcfileTool211 / HelmTool211 / KustomizeTool211 / PulumiTool211 and the
  EX211 constants) in the built chunks. All 6 pages in dist and sitemap.
- Deployed production a60b71fa (assets uploaded 3406).
- Cloud browser live check with cache-busting (?v=211a), defaults only:
  PASS 6/6 — "Railway config ready — builder nixpacks, healthcheck
  /health", "Render config ready — my-app, node on oregon", "Procfile
  ready — 3 processes", "Helm chart ready — my-chart 0.1.0", "Kustomize
  config ready — namespace production, prefix my-app-", "Pulumi config
  ready — my-app, nodejs on aws".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
