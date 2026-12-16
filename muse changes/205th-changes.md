# Batch 205 — competitor gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 20 min (last beat 2026-12-16 17:12 IST,
batch 204), checked 17:32 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program.

Dedupe by function against our 1484 tools: nginx-config-generator,
htaccess-generator, gitignore-generator, robots-txt-generator and
security-txt-generator already exist and are different functions; no
Apache virtual-host, Caddyfile, Vite config, Tailwind config,
Dependabot config or CODEOWNERS generator existed. Six genuinely
missing tools, in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device with a built-in sample, saved in the browser only:

- **apache-config-generator** — Apache virtual host for a static site
  or reverse proxy, HTTP-to-HTTPS redirect, Let's Encrypt paths,
  per-site logs; copy/download `.conf`.
- **caddyfile-generator** — Caddyfile for a reverse proxy or static
  site with SPA fallback, zstd/gzip, www redirect, security headers.
- **vite-config-generator** — vite.config.ts for React/Vue/Svelte/
  vanilla with the framework plugin, `@` alias, dev port and `/api`
  proxy.
- **tailwind-config-generator** — Tailwind v3 `tailwind.config.js` or
  v4 CSS-first `@theme`, brand color, font, dark-mode strategy, forms
  and typography plugins.
- **dependabot-config-generator** — `.github/dependabot.yml` for npm,
  GitHub Actions, Docker and pip, interval, PR limit, grouped npm
  minor/patch updates.
- **codeowners-generator** — CODEOWNERS with default, frontend,
  backend and docs owners plus optional CI/infrastructure guard rules.

1490 tools total.

## Proof
- Build exit 0 (3193 pages, sitemap 1637), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (ApacheTool205 / CaddyTool205 /
  ViteTool205 / TailwindTool205 / DependabotTool205 / CodeownersTool205
  and the EX205 constants) in the built chunks. All 6 pages in dist and
  sitemap.
- Deployed production e262093a (assets uploaded 3334).
- Cloud browser live check with cache-busting (?v=205a), defaults only:
  PASS 6/6 — "Apache config ready — example.com serving
  /var/www/example.com", "Caddyfile ready — example.com proxying to
  port 3000", "Vite config ready — React on port 5173, /api proxied to
  :8080", "Tailwind v3 config ready — brand #3a95f5, Inter, dark mode
  by class", "Dependabot config ready — 2 ecosystems, weekly checks,
  up to 5 open PRs each", "CODEOWNERS ready — 10 rules, default owner
  @my-org/maintainers".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
