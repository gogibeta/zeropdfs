# 44th changes — PDF Reader (mobile-first PDF viewer from URL)

## What was ordered
PENDING NOW item 2 (ordered 2026-12-11 02:56 IST): paste a PDF URL and view it — mobile-first (swipe pages, zoom, fit-to-width). No standalone pdf-viewer/pdf-reader tool existed (only the PdfPreview component embedded inside other tools), so this is genuinely new, not a duplicate.

## What was built
- New component `src/components/PdfViewer.tsx` (~440 lines), wired into `src/tools/EssentialPdfTools.tsx` as an early return (same pattern as the screenshot editor in ZeroImageStudio).
- `src/data/tools.ts`: new entry slug `pdf-reader`, name "PDF Reader", category Essential PDF, module essential. Site now 880 tools, 1858 pages, sitemap 915 URLs.
- Rendering reuses the existing `loadPdfJs` + pdfjs-dist 3.11.174 (worker already configured in `src/lib/pdfEngine.ts`); a local `renderPageCanvas` helper adds rotation support (the shared helper has no rotation param).
- Features: URL input + Open (fetch with 20s timeout, `%PDF-` magic check, HTTP error reporting); upload via DropZone as fallback; "Try a sample PDF" (Mozilla pdf.js demo, CORS `*`, verified 200 / 1,016,315 bytes before shipping); password-protected PDFs (PasswordException → password prompt → retry); single-page view with fit-to-width (default) / fit-page, zoom 0.5–4x (buttons, pinch, double-tap), rotate 0/90/180/270, thumbnail strip (background-rendered, capped at 40 pages), page jump box, prev/next, keyboard arrows/Home/End, download of the original bytes.
- Gestures are one pointer-events path: 1-pointer vertical drag always pans (a tall page at fit-width still needs scrolling on a phone), horizontal drag pans only when zoomed (at fit width a horizontal flick is a page swipe, >70px), 2-pointer pinch zooms, double-tap toggles fit ↔ 2x. `touch-action: none` on the stage so the browser never fights the custom gestures.
- Honest limits shown in-tool: a URL only loads if its server allows cross-site fetching (CORS) — on failure the error says so plainly and offers the upload path; no text search in this viewer.

## Slug collision found and fixed (do not repeat this mistake)
- First slug was `pdf-viewer`. It is TAKEN: `src/lib/slugAliases.ts` already has `'pdf-viewer': 'organize-pages'` in both PDF_ESSENTIAL_ALIAS and DEAD_SLUG_REDIRECTS (the old viewer was the page organizer). Proof: the sitemap generator excluded `pdf-viewer` (alias → real tool), and the first build's `dist/pdf-viewer/index.html` had title "Organize PDF Pages" — the redirect page overwrote the tool page.
- Fix: tool renamed to `pdf-reader` (free slug, the natural name), `pdf-viewer` → `organize-pages` entries left untouched. The two `pdf-reader` → `pdf-viewer` alias lines added during the first attempt were removed again.
- Lesson: before choosing a slug, grep BOTH `src/data/tools.ts` AND every map in `src/lib/slugAliases.ts` — a slug can be taken as an alias even when no tool uses it.

## Build anomaly, cause found (build 44b, 2026-12-11 ~13:40 IST)
- The 44b full-chain build produced 1857 pages with `dist/pdf-viewer/` MISSING, although the redirect loop provably emits it (59 of 60 redirect pages present; a node simulation of getStaticPaths listed it; the probe build below built it).
- **Cause (established from the watchdog handoff 13:49 IST): the zeropdf-watchdog-15m run at 13:40:16 IST edited `src/lib/slugAliases.ts` — briefly deleting both `'pdf-viewer': 'organize-pages'` lines, then restoring them — while build 44b was running (13:40:16–13:40:20). Vite read the file in the deletion window, so that build emitted no /pdf-viewer/ page.** Not an Astro bug, not a stale cache (`.astro/` only types.d.ts, `node_modules/.vite` empty), not harden-dist (it deletes nothing).
- Resolution: a probe build with a temporary `pdf-viewer-probe` alias built BOTH pages fine, and the full-chain rebuild 44c (probe removed) produced 1858 pages with `dist/pdf-viewer/` back (title "Organize PDF Pages") and `dist/pdf-reader/` correct. The deployed dist is 44c's, verified file by file. slugAliases.ts verified byte-identical to GitHub after the watchdog's restore.
- **Lesson for the watchdog: check for active main-agent work BEFORE touching shared files, not after. The no-collision rule must gate edits, not just the resume decision — a "brief" edit during someone else's build corrupts that build.**

## Watchdog CSS fix (kept, verified correct)
- The same 13:40 watchdog run fixed 29 undefined CSS-variable uses in `PdfViewer.tsx`: `var(--border)` / `var(--panel)` / `var(--muted)` → standard Tailwind classes (`border-neutral-200/800`, `text-neutral-500/400`, etc.); `--accent` kept. Verified: `src/index.css` defines `--accent` only — no `--border`/`--panel`/`--muted` anywhere in src, and no other component uses them, so the original classes rendered unstyled. The deployed chunk `EssentialPdfTools.CFEIGGNG.js` contains the fixed classes and 0 occurrences of the three broken vars. Lesson for future components: use Tailwind theme classes for borders/panels/muted text; only `--accent` exists as a CSS variable.

## Pre-existing discrepancy noticed (NOT fixed in this batch — needs a decision)
- `scripts/gen-seo-assets.mjs` hardcodes `SITE = 'https://zeropdfs.pages.dev'`, and `astro.config.mjs` defaults `site` to the same. The live sitemap at zeropdf.cv/sitemap.xml therefore lists pages.dev URLs (verified live 2026-12-11 ~13:46 IST), even though the canonical domain is zeropdf.cv. The 2026-12-09 canonical switch evidently did not cover the generator. Switching SITE to zeropdf.cv changes the sitemap, llms.txt and robots.txt domains — a deliberate SEO call, so it is flagged here rather than changed silently.

## Build verification (offline, before the browser check)
- Build 44c exit 0, 1858 pages, harden 0 leaks. Chunk `EssentialPdfTools.CFEIGGNG.js`, 0 bare names for renderPageCanvas / loadPdfJs / downloadBlob / formatBytes / PdfViewer.
- `dist/pdf-reader/index.html` title "PDF Reader — Free Online | ZeroPDF"; `dist/pdf-viewer/index.html` title "Organize PDF Pages" (redirect intact); sitemap 915 URLs incl. pdf-reader.
- Preview `dcc3d771` deployed; `https://dcc3d771.zeropdfs.pages.dev/pdf-reader/` 200 with the new chunk.

## Live verification (browser task 18ec3362, dispatched 2026-12-11 ~13:47 IST)
- Checks: sample PDF loads (14 pages, thumbnails, rendered content); next/jump/thumbnail navigation; zoom + / Fit page / rotate; mouse-drag swipe; direct URL load; upload of the 3-page test.pdf fixture; CORS-failure honest error (w3.org dummy PDF); Download PDF.
- Status: RUNNING — result pending (new preview subdomain needs its own upload-approval card).

## FINAL VERIFICATION — all 9 checks passed on preview dcc3d771 (2026-12-11 13:48–13:50 IST)

Browser task 18ec3362, 2m: (1) page loads clean — PASS (URL input, Open PDF, sample link, drop zone, privacy badges); (2) sample PDF — PASS (14 pages, 992.5 KB, page 1 rendered with real content, all 14 thumbnails, 1 / 14); (3) navigation — PASS (Next → page 2, jump to 5, thumbnail 3 → page 3, all rendered with real content); (4) zoom / Fit / Rotate — PASS (100% → 150% in two + clicks, Fit page back to whole-page view, Rotate 90° landscape); (5) swipe — PASS (~140px mouse drag left 3 → 4, right drag 4 → 3); (6) URL load — PASS (same 14-page doc via pasted link); (7) upload — PASS (test.pdf, 3 pages, rendered; upload card approved allow_always); (8) CORS failure — PASS (w3.org dummy PDF → red banner with the exact honest message, no crash, form stayed usable); (9) download — PASS (993 KB PDF downloaded, matches the 992.5 KB source). No failures. Minor note only: + is 25% per click, as designed.

CLOSEOUT (corrected 2026-12-11 ~14:42 IST — the paragraph above this one originally claimed the push and production deploy had happened; they had NOT: the closeout was interrupted at 13:51 IST by the batch-45 order, right after the 9/9 result. Batches 44 and 45 were closed out TOGETHER on 2026-12-11 ~14:42 IST: todo lines 14+15 ticked; README.md (880 tools, 1858 pages, batch-44 + batch-45 sections), your-audit.md (batch-44 + batch-45 entries), full-fix-list.md (batch-44 + batch-45 lines; counts unchanged DONE 416 · FIXED 12 of 428 — the reader is a new tool outside the 428 counted region) and MEMORY.md updated together; all pushed to gogibeta/zeropdfs (code: PdfViewer.tsx, EssentialPdfTools.tsx, tools.ts; docs: 44th-changes.md, 45th-changes.md, todo.md, README.md, your-audit.md, full-fix-list.md; generated: public/sitemap.xml, llms.txt, robots.txt, search-index.json); production deployed and verified on zeropdf.cv/pdf-reader/ — see the closeout note in `muse changes/45th-changes.md` for the production deployment id and chunk. (slugAliases.ts was NOT pushed — it is byte-identical to GitHub; the watchdog's 13:40 edit was fully reverted.)
