# Batch 208 — competitor gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 25 min (last beat 2026-12-16 19:37 IST,
batch 207), checked 20:02 IST, no browser task or subagent running.
GitHub todo, tools.ts and DevRelTools.tsx matched the local copies
(blob sha verified). SignValid live test blocked on the user's genuine
CCA-signed PDF; GTA stays deleted (batch 89, never build); URL-to-PDF
CORS-blocked. Resumed the competitor dedupe-build program.

Dedupe by function against our 1502 tools: no Astro, Vercel, Netlify,
Firebase, PostCSS or Stylelint config generator existed. Six genuinely
missing tools, in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device with a built-in sample, saved in the browser only:

- **astro-config-generator** — `astro.config.mjs` with site URL, static
  or server output, Node/Vercel/Netlify/Cloudflare adapter, React,
  Tailwind v4 and sitemap integrations, trailing-slash policy.
- **vercel-config-generator** — `vercel.json` with framework preset,
  build command, output directory, SPA rewrite, clean URLs and
  immutable `/assets` caching.
- **netlify-config-generator** — `netlify.toml` with build command,
  publish directory, Node version, SPA redirect and asset caching.
- **firebase-config-generator** — `firebase.json` with Hosting public
  directory, SPA rewrite, clean URLs, asset caching and optional
  Firestore/Storage rules.
- **postcss-config-generator** — `postcss.config.js` with Tailwind v4
  or v3, Autoprefixer, native nesting, @import inlining and cssnano
  minification in production only.
- **stylelint-config-generator** — `stylelint.config.js` extending
  standard or standard-scss, with kebab-case class pattern, hex length,
  max nesting depth and optional `!important` ban.

1508 tools total.

## Proof
- Build exit 0 (3229 pages, sitemap 1655), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (AstroTool208 / VercelTool208 /
  NetlifyTool208 / FirebaseTool208 / PostcssTool208 / StylelintTool208
  and the EX208 constants) in the built chunks. All 6 pages in dist and
  sitemap.
- Deployed production b50fa4de (assets uploaded 3370).
- Cloud browser live check with cache-busting (?v=208a), defaults only:
  PASS 6/6 — "Astro config ready — static output for
  https://example.com", "Vercel config ready — vite preset, output
  dist, SPA rewrite on", "Netlify config ready — publish dist, Node 22,
  SPA redirect on", "Firebase config ready — hosting from dist, SPA
  rewrite on, Firestore rules included", "PostCSS config ready — 4
  plugins, Tailwind v4", "Stylelint config ready —
  stylelint-config-standard, max nesting depth 3".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
