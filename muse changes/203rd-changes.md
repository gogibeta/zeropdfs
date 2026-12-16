# Batch 203 — competitor gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-16 15:56 IST,
batch 202), checked 16:17 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program.

Dedupe by function against our 1472 tools: docker-run-to-docker-compose
only converts an existing run command, so a Dockerfile builder and a
from-scratch Compose builder were missing; cron-helper/cron-next-runs do
not emit a systemd unit; no GitHub Actions workflow, .editorconfig or
tsconfig generator existed (json-to-typescript emits interfaces, not a
compiler config). Skipped as SAME: chmod, regex-tester, sql-formatter,
json-to-typescript, open-graph, robots-txt, favicon, uuid/ulid/nanoid,
slug, url-encoder, jwt-decoder, hash, barcode, gradient, box-shadow,
flexbox, css-grid, svg-to-png, image-to-base64, markdown/html, csv/json,
yaml/json, xml-to-json, gitignore, changelog, semver, mac-address,
timestamp, timezone, readme-builder, palette-generator, border-radius,
cron, subnet, meta-tag, sitemap-xml, qr-generator, base64, mime-lookup,
http-status. Six genuinely missing tools, in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **dockerfile-generator** — Node/Python/Go/static-nginx, slim base,
  cached dependency layer, non-root user, healthcheck; copy/download.
- **docker-compose-generator** — app service (build or image) with
  optional Postgres/MySQL/Redis, named volumes, restart policy,
  database healthcheck and depends_on condition.
- **systemd-service-generator** — unit with restart policy, env file,
  network-online ordering, sandbox hardening and install commands.
- **github-actions-generator** — CI workflow for Node/Python/Go,
  push/PR/manual triggers, cached setup, install/build/test steps.
- **editorconfig-generator** — indent, charset, line endings, trailing
  whitespace, final newline, max line length, Markdown/Makefile rules.
- **tsconfig-generator** — target/module/JSX, strict mode, bundler
  resolution, @/ path alias, source maps, declarations.

1478 tools total.

## Proof
- Build exit 0 (3169 pages, sitemap 1625), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (DockerfileTool203 / ComposeTool203
  / SystemdTool203 / GithubActionsTool203 / EditorconfigTool203 /
  TsconfigTool203 and the EX203 constants) in the built chunks. All 6
  pages in dist and sitemap.
- Deployed production c3f6bd62 (assets uploaded 3310).
- Cloud browser live check with cache-busting (?v=203a), defaults only:
  PASS 6/6 — "Dockerfile ready — Node 22 app on port 3000", "Compose
  ready — app with Postgres 16 on port 3000", "systemd unit ready —
  my-app.service, restart on-failure", "Workflow ready — CI on push and
  pull requests to main with Node 22", "EditorConfig ready — 2-space
  indent, LF endings", "tsconfig ready — ES2022, strict mode on".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
