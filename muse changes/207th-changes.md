# Batch 207 — competitor gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-16 18:40 IST,
batch 206), checked 19:02 IST, no browser task or subagent running.
GitHub todo fetched via the Gogibeta helper and matched the local copy
(sha256 89a3ba329cd6). SignValid live test blocked on the user's genuine
CCA-signed PDF; GTA stays deleted (batch 89, never build); URL-to-PDF
CORS-blocked. Resumed the competitor dedupe-build program.

Dedupe by function against our 1496 tools: jest-config-generator and
playwright-config-generator already exist and are different functions;
no Cypress, Vitest, Storybook, Next.js, Nuxt or SvelteKit config
generator existed. Six genuinely missing tools, in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device with a
built-in sample, saved in the browser only:

- **cypress-config-generator** — `cypress.config.ts` for e2e or
  component tests with base URL, viewport, run-mode retries, video and
  failure screenshots.
- **vitest-config-generator** — `vitest.config.ts` with jsdom,
  happy-dom or Node environment, globals, `@` alias and v8 coverage
  thresholds.
- **storybook-config-generator** — `.storybook/main.ts` for React,
  Vue 3, SvelteKit or Angular with story globs, essentials/a11y/
  interactions addons and autodocs.
- **nextjs-config-generator** — `next.config.mjs` with standalone,
  static-export or default output, remote image hostname, strict mode
  and optimized package imports.
- **nuxt-config-generator** — `nuxt.config.ts` with SSR or SPA mode,
  devtools, Tailwind/Pinia modules, page title, dev port and a public
  API base from the environment.
- **svelte-config-generator** — `svelte.config.js` with auto, Node,
  static or Vercel adapter, `$components`/`$stores` aliases, CSRF
  origin checking and optional prerendering.

1502 tools total.

## Proof
- Build exit 0 (3217 pages, sitemap 1649), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (CypressTool207 / VitestTool207 /
  StorybookTool207 / NextjsTool207 / NuxtTool207 / SvelteTool207 and the
  EX207 constants) in the built chunks. All 6 pages in dist and
  sitemap.
- Deployed production 3c614fb8 (assets uploaded 3358).
- Cloud browser live check with cache-busting (?v=207a), defaults only:
  PASS 6/6 — "Cypress config ready — e2e against
  http://localhost:3000, viewport 1280x720", "Vitest config ready —
  jsdom environment, coverage threshold 80%", "Storybook config ready —
  React + Vite, stories under src, 2 addons", "Next.js config ready —
  standalone output, images from images.example.com", "Nuxt config
  ready — My Nuxt App, SSR on, dev port 3000", "SvelteKit config ready —
  adapter-auto for auto-detected platform".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
