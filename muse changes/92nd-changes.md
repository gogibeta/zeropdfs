# Batch 92 — SignValid upload-size guides (2026-12-13)

Watchdog resume: heartbeat stale 30 min (last beat 14:18 IST, batch 91),
no browser task or subagent running. GitHub todo and every file this batch
touches matched local exactly. Top item (SignValid live positive test) is
blocked on the user's genuine CCA-signed PDF — cannot be fabricated — so
resumed the next buildable item, todo line 34 (SignValid guide pages),
taking the upload-size half. GTA not touched (deleted batch 89, user
order).

## Before

21 guide pages live (3 core + 17 document + index) of the 100+ target.
Nothing on the site answered the most common signed-PDF upload problem:
a form caps the upload below the signed file's size, and the obvious fix
— compress it — silently destroys the signature.

## Change

- `src/data/uploadGuides.ts` (new): data for 16 upload-size guides —
  20/50/100/150/200/250/300/400/500/750 KB and 1/2/3/5/10/20 MB. Each
  entry: where a cap that size usually appears, what realistically fits,
  the signed-file advice specific to that size, 3 watch-outs, 3 FAQs,
  and the matching compress tool (the existing target-KB presets where
  one exists, the target-KB solver otherwise). No portal is named —
  caps change per form and per year. Core fact on every page:
  compressing, merging, splitting, rotating or unlocking a signed PDF
  rewrites its bytes and voids the signature; meet the cap with a
  verified display copy or an unsigned scan, never by shrinking the
  signed original.
- `src/pages/guides/upload/[slug].astro` (new): one template renders
  every upload guide — what fits, the signature warning box, the
  4-step what-to-upload-instead flow, watch-outs, FAQ cards + FAQPage
  JSON-LD, checker/compress/neighbour-size buttons, 44px targets,
  focus rings.
- `src/pages/guides/index.astro`: new "Upload a signed PDF under a
  size limit" section with all 16 cards.
- `scripts/gen-seo-assets.mjs`: sitemap now also parses
  `uploadGuides.ts` slugs, so sitemap and pages cannot drift.
  Sitemap 951 → 967 URLs.

## Proof

- Data check: 16 unique slugs, 48 FAQs, every preset compress-tool
  href resolves to a real tool slug.
- Build exit 0 (1916 pages, was 1900), harden exit 0, sitemap 967
  URLs with 16 upload-guide URLs; dist pages contain their size
  content, no `[object Object]`, guides index carries all 16 cards.
- Deployed production cfc7b6e9. Live curl (cache-busting
  `?v=batch92check`): /guides/, 20 KB, 100 KB and 20 MB guides all
  200 with correct titles; live sitemap carries all 16 upload URLs.
- Cloud browser live check 4/4 PASS (guides index upload section with
  16 cards, 100 KB guide warning box + steps + buttons via card
  click-through, 20 KB and 1 MB guides with neighbour buttons). No
  layout defects.

## Still open on this todo item

37 guide pages live of the 100+ target (21 + 16 upload-size).
Remaining: state e-District pages (per-state portal + signing chain —
needs per-state facts, not fabricated). Item stays unchecked in
todo.md.
