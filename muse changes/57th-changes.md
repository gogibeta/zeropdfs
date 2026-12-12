# Batch 57 — zeropdf.cv canonical switch re-applied site-wide (2026-12-12)

User tapped "Fix it now" 18:32 IST after the regression was reported.

## What was wrong (before)
The Dec 9 switch to the custom domain zeropdf.cv had regressed: production
sitemap.xml listed 927 URLs all on zeropdfs.pages.dev (0 on zeropdf.cv),
homepage and tool-page canonicals pointed at https://zeropdfs.pages.dev/,
and robots.txt said "Sitemap: https://zeropdfs.pages.dev/sitemap.xml".
Search engines were told every page's canonical home is the pages.dev domain
that 301-redirects to zeropdf.cv — the opposite of the Dec 9 decision.
The regression was in the source (local and GitHub identical), not just in
production: zero zeropdf.cv references existed in src/, scripts/ or
astro.config.mjs.

## What changed
Replaced zeropdfs.pages.dev with zeropdf.cv in 15 source files:
- astro.config.mjs (site default)
- scripts/gen-seo-assets.mjs (SITE — generates sitemap.xml, robots.txt, llms.txt)
- scripts/test-all-tools.mjs (canonical assertion)
- src/layouts/BaseLayout.astro (SITE)
- src/pages/index.astro, tools.astro, pdf-editor-pro.astro (page urls)
- src/pages/[slug].astro (SITE), [lang]/index.astro, category/[cat].astro,
  tools/[slug].astro (canonical/redirect urls)
- Tool defaults/samples: src/components/QrGenerator.tsx,
  src/tools/ExtraWasmSeoTools.tsx (5 occurrences),
  src/tools/ViralTrendsTools.tsx, src/tools/HandoffDataDevTools.tsx
Left alone: scripts/test-real-e2e.mjs test-fixture email (not site identity).
Regenerated public/sitemap.xml, robots.txt, llms.txt via gen-seo-assets.

Before building, pulled the other agent's newer PdfEditorPro.tsx
(120,003 B) and pdfEditorSession.ts (31,592 B) down from GitHub so this
deploy does not regress their work. Neither file contained pages.dev.

## Proof
- gen exit 0: sitemap 927 URLs, 0 pages.dev in sitemap/robots/llms.
- build exit 0, 1872 pages; harden exit 0, 0 leaks.
- dist canonicals: homepage https://zeropdf.cv/, /pdf-reader/
  https://zeropdf.cv/pdf-reader/.
- Deployed cd87feff (production). Live cache-busted check on zeropdf.cv:
  sitemap 0 pages.dev / 927 zeropdf.cv, homepage + pdf-reader canonicals on
  zeropdf.cv, robots "Sitemap: https://zeropdf.cv/sitemap.xml".

## User orders received during this batch
- 18:33 IST: after this, go to GTA Tools.
- 18:35 IST: PDF password remover works but output quality drops — fix
  quality loss across ALL PDF tools (output quality must equal input);
  update the to-do list. Queued first (live defect), GTA Tools right after.
