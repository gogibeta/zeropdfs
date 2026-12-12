# ZeroPDF — Complete Handoff Guide for the Next Agent

Written 2026-12-13 02:23 IST by Muse for Satwik Samanta (@0xSatwik).
Updated 02:25 IST after checking the LATEST GitHub repo state (247 files,
latest commit = this guide; batch 76 before it).
Give this file to any agent; it contains everything needed to finish
the remaining work exactly the way it has been done so far.

---

## 1. What the project is

- **Site:** https://zeropdf.cv — 935 browser-only tools, 1980 pages,
  26 language hubs, sitemap 981 URLs (as of batch 76, 2026-12-13).
- **Repo:** GitHub `gogibeta/zeropdfs` (private, branch `main`).
  Working copy: `~/workspace/zeropdfs-site/` (NOT a git repo — push
  file-by-file with the helper below).
- **Stack:** Astro 4 + Preact + Tailwind. Static site, zero server,
  every tool runs 100% in the user's browser.
- **Hosting:** Cloudflare Pages project `zeropdfs`, direct upload.
  Canonical domain zeropdf.cv; `zeropdfs.pages.dev` 301-redirects to
  it; deployment subdomains (`<id>.zeropdfs.pages.dev`) do not redirect.

## 2. Project structure

```
src/pages/       [slug].astro (tool pages), tools/[slug], category/[cat],
                 [lang]/index, index, about, settings, guides/,
                 pdf-editor-pro (standalone), *-alternative, 404
src/layouts/     BaseLayout.astro (shell, SEO, GTM+Clarity idle-loaded)
src/data/        tools.ts (registry: slug/name/category/module/badge), i18n.ts
src/tools/       Tool UI components by family, routed from [slug].astro
                 by tool.module / slug prefix (ViralTrendsTools.tsx is
                 the catch-all router for zp-viral: GTA, ProseForge...)
src/components/  PdfPreview, PdfViewer, ScreenshotEditor, SearchIsland...
src/lib/         Engines: pdfEngine (pdf.js 6.5), qpdfDecrypt (pdfstudio
                 qpdf WASM), proseforge (Rust/WASM), imageEngine,
                 convertEngine, ccaTrust (SignValid), pdfCryptoSign,
                 photoText* (Tesseract 7 OCR), sanitize, slugAliases,
                 pdfiumEngine.ts + pdfiumWorker.ts (other agent, PDFium
                 groundwork — check before duplicating), toolSeoContent.ts
                 (other agent, 81 KB per-tool SEO copy)
public/vendor/   Self-hosted WASM: pdfstudio/ (qpdf), proseforge/
public/          fonts/, ffmpeg/, _headers (CSP), sitemap.xml, robots.txt,
                 llms.txt, search-index.json, sw.js (generated),
                 b441d44989d848c1b16bd56e9604effc.txt (IndexNow key)
scripts/         gen-seo-assets.mjs, harden-dist.mjs, submit-indexing.py,
                 test-all-tools.mjs, test-real-e2e.mjs
muse changes/    Numbered batch log 1st..76th-changes.md, todo.md
                 (source of truth for pending work), your-audit.md,
                 full-fix-list.md
```

## 3. Build / deploy / push (exact commands)

```bash
cd ~/workspace/zeropdfs-site
node scripts/gen-seo-assets.mjs
node node_modules/astro/astro.js build     # ~95s, check REAL exit code
node scripts/harden-dist.mjs
python3 ~/workspace/custom-connectors/custom.cloudflare-ahanmishra07/bin/cf_pages.py deploy ~/workspace/zeropdfs-site/dist
```

- Every direct-upload deploy is production immediately. Output gives
  `DEPLOYED: https://<id>.zeropdfs.pages.dev`.
- **GitHub auto-deploy also exists** (other agent, found 2026-12-13):
  `.github/workflows/deploy.yml` builds + deploys to Cloudflare Pages
  on every push to main. So a GitHub push alone can deploy — still
  live-verify after any push, and don't race a direct-upload deploy
  against a workflow deploy.
- Verify production with a cache-busting query (`?v=xyz`): zeropdf.cv
  HTML is edge-cached up to 24h. A plain curl can show a stale chunk
  hash that 404s — that is cache, not a broken deploy.
- Push each changed file to GitHub:
  `python3 ~/workspace/custom-connectors/custom.github-gogibeta/bin/gh.py put-file gogibeta zeropdfs <local> <repo-path> --message "Batch NN: ..."`
  Binary-safe (2.24 MB wasm pushed fine). Delete via API if needed.
- **Another agent also pushes to this repo** (especially
  `src/tools/PdfEditorPro.tsx` + `src/lib/pdfEditorSession.ts`).
  Before every build/deploy, check GitHub for newer versions of files
  you touch and pull them, or your build regresses their work.
  Never overwrite their files.
- Pages asset upload can 429 (code 971): stop, do not retry in a loop;
  one retry only with the user's go-ahead.
- Binary files upload as base64 + `"base64": true` (deploy script
  handles it, including .wasm since batch 64). Text uploads raw UTF-8.
  Asset store is content-addressed: first value under a key sticks;
  salt the key to correct a bad upload.

## 4. Non-negotiable rules (user orders)

1. **Done = deployed + live-verified in a real browser.** A 200 status
   is not "working". Never report stopped work as underway.
2. **No duplicates.** Identify tools by function/inputs/outputs/options/
   direction, never by name. Directional pairs differ
   (base64-to-image ≠ image-to-base64). Full coverage = SAME, do not
   rebuild. Partial = build only the missing part. Unsure = say UNSURE.
3. **Competitor downloads are a logic spec.** Download by CLI, analyse,
   reimplement the EXACT same logic/data/defaults in our own code.
   Never paste competitor JS/CSS/files/logos/copy. Look = our theme
   (dark Classic: page #1b1b1e, sidebar #161618, border #323238,
   accent #3a95f5, headings #f2f2f4, muted #9a9aa0), de-slop pass
   after any make/redesign (12px+ sentence-case labels, 44/48px
   targets, one primary CTA, SVG icons, focus rings, aria-labels).
4. **Lossless by default everywhere.** Lossy only when the user selects
   a lossy format/quality/compression option, then max quality.
   PDF-in→PDF-out must be structural, never rasterised where a
   structural path exists. Raster paths: scale 3 + JPEG 0.95.
5. **Password removal UX:** on upload, attempt automatic removal
   immediately (pdfstudio qpdf empty-password unlock). Only if that
   fails, ask for the password saying automatic removal failed.
6. **Encrypted inputs:** never pdf-lib copyPages from an encrypted
   source without `ensureDecrypted` (silent blank/corrupt output).
7. **Every batch:** numbered `muse changes/NNth-changes.md`, update
   `todo.md`, `README.md`, `your-audit.md`, `full-fix-list.md`
   together, push all to GitHub. Every user ask goes in todo.md as
   NOT DONE until deployed + live-verified.
8. **Cleanup caution:** before deleting any file/code, confirm
   repeatedly (import graph + dynamic import + Worker URL + config
   greps) that it is unused. Only then delete.
9. Tool can't be done properly in a browser → say plainly, remove it
   rather than ship a wrong/misleading one. Ad slots = empty
   placeholders, no third-party ads.
10. Secrets/keys/passwords never in chat, code, or docs. Wallet seeds
    never in chat. Analytics (GTM-5T6FFDBD + Clarity zs160b2592) must
    stay idle/interaction-loaded, never render-blocking.

## 5. Known traps (learned the hard way)

- **No type-check gate:** a used-but-unimported identifier ships as a
  runtime global crash. After edits, grep the BUILT chunk for bare
  names of every used identifier (minified bundle renames bound calls;
  a bare original name = live crash) + mount-check the page.
- **useEffect deps TDZ:** put effects after every callback their deps name.
- **Browser reports can fabricate** details. Cross-check quoted text,
  hashes, sizes; verify downloads byte-wise. Require literal success.
- CDN engines need timeout + retry; clear cached rejected promises.
- Verify every vendored binary URL live after deploy (200 + magic bytes).
- Slug collisions: grep slugAliases key AND value before registering.
- DropZone onFiles gets the full selection — sync, never append.
- pdf-lib: useObjectStreams drops EmbeddedFiles; updateMetadata
  overwrites Producer. Verify CDN URLs return 200 before shipping.
- npm install fails in this VM (FS permissions): extract npm tarballs
  manually into node_modules and pin package.json (pdf.js 6.5 done so).

## 6. What is DONE (do not redo)

Batches 1–76, all deployed + live-verified + pushed. Highlights:
Sejda-style PDF editor, PDF Reader + annotate, SignValid CCA-India
trust checking, screenshot editor rebuilt, 26 languages, canonical
zeropdf.cv, PDF quality + lossless-by-default passes, merge/split/
crop/organize improvements, GTA business calculators + play tools
(complete), FiveM config generators, FiveM item generators + icon
makers, pdfstudio qpdf password engine (self-hosted, automatic
removal on upload), Tesseract 7, pdf.js 6.5.438, ProseForge 5 tools
(/ai-humanizer, /ai-pattern-checker, /document-similarity,
/code-comment-humanizer, /citation-inserter), GTM+Clarity,
structure cleanup, IndexNow (all 969 URLs submitted, HTTP 200),
Bing Webmaster connector (sitemap + first 100 URLs submitted;
quota 100/day — submit next 100 each day via
`python3 ~/workspace/custom-connectors/custom.bing-webmaster/bin/bwt.py submit-batch "https://zeropdf.cv/" <urls...>`).

Full detail: `muse changes/1st..76th-changes.md`, `todo.md`
(61 done / 46 left at handoff), `your-audit.md`, `full-fix-list.md`.

## 7. What is LEFT (in priority order)

### A. GTA Tools (gtatools.net) — ~213 tools left
Downloaded inventory: `~/workspace/competitor-research/gtatools.net/`
(268 pages in `pages/tools__<cat>__<slug>.html`, JS chunks in
`static/`, `INVENTORY.md`). Extract exact data/logic/defaults from
the chunks, reimplement natively, dedupe by function first.
Order:
1. **FiveM items, last 5:** clothing-item-generator,
   prop-item-generator, shop-stock-generator, inventory-designer,
   drug-system-designer. (Batch 77 — started 2026-12-13 02:22 IST.)
2. **FiveM build, 17:** animation-dict-browser, audio-editor,
   blip-editor, coord-finder, js-script-builder, lua-script-builder,
   mlo-previewer, model-dictionary-browser, native-db-search,
   ped-builder, ped-model-viewer, script-template-generator,
   vector3-finder, weapon-builder, weapon-config-tool, ymap-editor,
   ytyp-editor. (Data-heavy ones like native-db/animation/model dicts
   need their datasets extracted from chunks; if a dataset is
   server-only, say plainly and skip that tool.)
3. **Roleplay, 40** (`pages/tools__roleplay__*.html`).
4. **Create, 100** canvas makers (`pages/tools__create__*.html`) —
   biggest group; batch 6 at a time like previous batches.
5. **Compare, 25** datasets (`pages/tools__compare__*.html`).
6. **Maps, 7** (`pages/tools__maps__*.html`).
Register each tool in `src/data/tools.ts` (module `zp-viral`, badge
"GTA Online"), route in `src/tools/ViralTrendsTools.tsx` by slug
prefix/set, own component file per family (see GtaBusinessTools.tsx,
FivemConfigTools.tsx for the pattern). ~6 tools per batch.

### B. SignValid follow-ups
1. **Live positive test — BLOCKED on user:** needs his genuine
   CCA-signed PDF (e-Aadhaar/e-PAN). Never fabricate a CCA signature.
2. **Verified display copy for password-protected PDFs:** currently
   refuses ("remove password first"). Build rasterised copy via
   pdf.js with the user's password + green-tick stamp.
3. **100+ guide pages:** state e-District / document-type / upload-size
   guides, data-driven, own words (pattern: existing 3 in
   `src/pages/guides/`).

### C. Engine upgrades (audit P1/P2)
1. **PDFium** (@embedpdf/pdfium): true text edit + quad redaction in
   the editor. Groundwork already in repo: `src/lib/pdfiumEngine.ts`
   + `pdfiumWorker.ts` (other agent). Editor files belong to the
   other agent — coordinate, build on their groundwork, don't redo.
2. **MuPDF.js** — AGPL/commercial: **user licensing decision needed.**
3. **ZetaOffice** Office→PDF — hundreds of MB + commercial: decision.
4. **PaddleOCR** (gutenye/ocr, light-ocr) evaluation after Tesseract 7.
5. In-page Download button sometimes doesn't start a download in the
   test browser (toast button works) — investigate.

### D. Competitor programme
Downloads done in `~/workspace/competitor-research/`: toffeekit (518),
oddsockit (546), devrel.tools, school4geeks, tinywow, utils.sbs,
brokefounder, devykit.site, signvalid.in, Jellykit (targeted).
For each: dedupe by function against our tools, log genuinely missing
in todo.md NOT DONE, build in batches, exact same logic.
Known: 162 Toffeekit gaps + 106 missing tools; Jellykit
invoice-generator features; Jellykit pdf-unlock comparison (ours must
unlock owner-only PDFs with no password prompt — already does);
xlsx-to-pdf feature comparison (we have excel-to-pdf).

### E. PDF gaps
Deskew, grayscale-pdf, bookmarks creator, split-down-the-middle,
forms creator, rename-pdf, URL-to-PDF, metadata removal, file-hash.
Adobe tick needs AATL/EUTL cert — no free cert exists; do not fake.

### F. Small fixes / checks
- Screenshot editor doubled period "connection.. Check"
  (`src/components/ScreenshotEditor.tsx`, detectAll catch).
- 12 older FIXED items to re-test (skip pdf-merge).
- Backbencher per-tool UI comparison; phone-width ~390px checks
  (user-side only — ask him, don't guess).

## 8. How each batch must run

1. Read `muse changes/todo.md`; take the top unblocked item.
2. Pull other agent's newer files from GitHub if you touch shared files.
3. Write code (native reimplementation, our theme, de-slop pass).
4. Build (real exit code), grep built chunk for bare identifiers.
5. Deploy, verify production cache-busted.
6. Live-verify in a real browser: exact values hand-checked, downloads
   byte-verified. Report failures plainly, fix, redeploy, re-check.
7. Write `muse changes/NNth-changes.md`; update todo/README/audit/
   full-fix-list; push everything to gogibeta/zeropdfs.
8. Report to Satwik: what is done + what is still NOT DONE + next item.
   Brief, action-first, no repeated explanations.

## 9. Accounts / connectors (no secrets in this file)

- GitHub gogibeta (zeropdfs) + 0xSatwik (default elsewhere) — Secure Vault.
- Cloudflare Ahanmishra07 (near-admin token — ZeroPDF Pages only when
  named; hardeepwalia77 is default elsewhere) — Secure Vault.
- Bing Webmaster API — connected, helper in
  `~/workspace/custom-connectors/custom.bing-webmaster/bin/bwt.py`.
- IndexNow key `b441d44989d848c1b16bd56e9604effc` (public key file).
- GTM-5T6FFDBD, Clarity zs160b2592 (idle-loaded in BaseLayout).

## 10. User preferences

Satwik, Asia/Calcutta. Terse bursts; repeats instructions that weren't
heard; corrects plainly when "done" is claimed before live proof.
Brief action-first reports: outcome + verification. "Complete man" =
finish without re-asking. Never stop until the whole todo list is
done. Muse's own cloud browser, not his Chrome. Wallet material in
workspace only, never chat.
