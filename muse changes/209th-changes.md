# Batch 209 — competitor gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 33 min (last beat 2026-12-16 20:44 IST,
batch 208), checked 21:17 IST, no browser task or subagent running.
GitHub todo, tools.ts, DevRelTools.tsx and README matched the local copies
(blob sha verified). SignValid live test blocked on the user's genuine
CCA-signed PDF; GTA stays deleted (batch 89, never build); URL-to-PDF
CORS-blocked. Resumed the competitor dedupe-build program.

Dedupe by function against our 1508 tools: no Gatsby, Hugo, Jekyll,
Eleventy, Docusaurus or MkDocs config generator existed. Six genuinely
missing tools, in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device with a built-in sample, saved in the browser only:

- **gatsby-config-generator** — `gatsby-config.js` with site metadata,
  filesystem source, image/Sharp, sitemap, manifest and offline plugins
  (offline ordered after manifest, as Gatsby requires).
- **hugo-config-generator** — `hugo.toml` with base URL, language, theme,
  tag/category taxonomies, syntax highlighting and HTML/RSS/JSON home
  outputs.
- **jekyll-config-generator** — `_config.yml` with title, URL, baseurl,
  theme, permalink style and jekyll-feed / jekyll-seo-tag / jekyll-sitemap
  plugins.
- **eleventy-config-generator** — `eleventy.config.js` (ES module) with
  input/output/includes folders, template formats, passthrough assets and
  dev-server options.
- **docusaurus-config-generator** — `docusaurus.config.js` with title,
  tagline, URL, baseUrl, GitHub Pages organisation/project, broken-link
  policy and the classic preset (docs, optional blog, custom CSS).
- **mkdocs-config-generator** — `mkdocs.yml` with site name/URL, Material,
  Read the Docs or built-in theme, colour scheme, navigation features,
  search plugin and Markdown extensions.

1514 tools total.

## Proof
- Build exit 0 (3241 pages, sitemap 1661), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (GatsbyTool209 / HugoTool209 /
  JekyllTool209 / EleventyTool209 / DocusaurusTool209 / MkdocsTool209
  and the EX209 constants) in the built chunks. All 6 pages in dist and
  sitemap. One syntax slip in the Eleventy tool (a `]` for `)`) was caught
  by the first build and fixed before deploy.
- Deployed production b953a474 (assets uploaded 3382).
- Cloud browser live check with cache-busting (?v=209a), defaults only:
  PASS 6/6 — "Gatsby config ready — My Gatsby Site, 6 plugins", "Hugo
  config ready — My Hugo Site, theme PaperMod", "Jekyll config ready — My
  Jekyll Site, permalink pretty", "Eleventy config ready — input src,
  output _site", "Docusaurus config ready — My Docs, baseUrl /", "MkDocs
  config ready — My Docs, theme material".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
