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
4. **Create, 99** canvas makers (`pages/tools__create__*.html`) —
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

---

# APPENDIX — Super-detailed pending list (2026-12-13)

## A1. GTA Tools — every pending tool by name

Source: gtatools.net, downloaded to
`~/workspace/competitor-research/gtatools.net/` (268 pages,
`pages/tools__<category>__<slug>.html`, JS chunks in `static/`).
Method per tool: open its page HTML, find its JS chunk(s), extract
exact data/presets/defaults/formulas, reimplement natively in
`src/tools/` (own component file per family), register in
`src/data/tools.ts` (module `zp-viral`, badge "GTA Online",
category by type), route in `src/tools/ViralTrendsTools.tsx`.
Dedupe by function against existing tools FIRST. ~6 tools/batch.

TOTAL gtatools.net inventory: 262 tools (build 28, compare 24,
create 99, items 17, maps 6, play 24, roleplay 39, sell 17).
Done from it: play 24/24, build 11/28, items 12/17 = 47 tools
(+ older GTA 6 tools already ours). Pending: 215 tools
(items 5 + build 17 + roleplay 39 + create 99 + compare 23 +
maps 6 + sell 17; compare-businesses done, 1 of 24).

DONE already: play section complete (business calculators x9,
heist/race/shark-card/afk/kd calculators, achievement/daily/weekly/
level/money trackers, crew/heist-planner/mission-planner/outfit/
stat/kd-tracker), FiveM server.cfg/config-pack/ESX/QBCore/Standalone
resource generators, hash generator, gang/job/permission/weapon/
vehicle/polyzone config generators, QBCore/ox/ESX item generators,
crafting/drug recipes, loot table, 6 item icon makers. Plus older
GTA 6 tools: countdown, 100% tracker, PC spec, heist payout,
character bio, map pins.

PENDING — FiveM items (5, batch 77 next):
clothing-item-generator, prop-item-generator, shop-stock-generator,
inventory-designer, drug-system-designer.

PENDING — FiveM build (17):
animation-dict-browser, audio-editor, blip-editor, coord-finder,
js-script-builder, lua-script-builder, mlo-previewer,
model-dictionary-browser, native-db-search, ped-builder,
ped-model-viewer, script-template-generator, vector3-finder,
weapon-builder, weapon-config-tool, ymap-editor, ytyp-editor.
Note: animation/model/native dictionaries are dataset browsers —
extract datasets from chunks; if data is server-fetched and not in
the download, say plainly and skip (user rule).

PENDING — Roleplay (39):
arrest-scenario-generator, backstory-generator, business-card-maker,
business-generator, business-lore-generator, business-name-generator,
character-appearance-generator, character-creator, character-generator,
character-name-generator, character-quirks-generator, city-lore-generator,
court-document-generator, crew-generator, crew-name-generator,
crime-scenario-generator, dialogue-builder, family-lore-generator,
gang-generator, gang-lore-generator, gang-name-generator,
heist-scenario-generator, hostage-scenario-generator, id-card-maker,
job-builder, medical-chart-generator, medical-emergency-generator,
mission-creator, mugshot-generator, newspaper-maker, nickname-generator,
phone-contact-generator, police-report-generator, rental-agreement-generator,
scenario-generator, script-planner, search-warrant-generator,
street-name-generator, text-message-generator.
Mostly template/text generators + canvas card makers (id-card,
business-card, mugshot, newspaper). Exact templates/wordlists from chunks.

PENDING — Create (99, canvas makers mostly):
3d-text-generator, alert-designer, before-after-thumbnail,
best-time-to-post, cam-frame-maker, caption-generator,
challenge-thumbnail, channel-art-maker, channel-logo-maker,
chat-command-builder, chrome-text-generator, clan-logo-maker,
clip-editor, comparison-thumbnail, competitor-analysis-tool,
crew-logo-maker, discord-emoji-pack-maker, discord-pfp-maker,
discord-profile-banner, discord-role-color-picker,
discord-server-banner, discord-server-icon-maker,
discord-server-template-builder, discord-welcome-message-generator,
ems-thumbnail, event-poster-maker, facebook-cover-maker,
fails-thumbnail, funny-moments-thumbnail, gaming-avatar-maker,
gang-war-thumbnail, glitch-mod-thumbnail, gold-text-generator,
gradient-text-generator, graffiti-text-generator,
growth-analytics-dashboard, gta-6-logo-generator,
gta-6-wallpaper-maker, gta-wasted-generator, hashtag-research-tool,
heist-thumbnail, instagram-caption-generator, intro-maker,
livestream-thumbnail, loading-screen-maker, lower-third-maker,
meme-generator, metal-text-generator, mission-thumbnail,
money-guide-thumbnail, movie-poster-maker, neon-text-generator,
outro-maker, overlay-maker, police-thumbnail, pricedown-generator,
roleplay-thumbnail, schedule-generator, server-logo-maker,
server-poster-maker, server-trailer-thumbnail, shorts-script-generator,
starting-soon-screen, stream-highlight-thumbnail, stream-logo-maker,
street-text-generator, text-generator, thumbnail-maker,
tier-list-thumbnail, tiktok-caption-writer, tiktok-clip-optimizer,
tiktok-cover-maker, tiktok-hook-generator, tiktok-trend-analyzer,
tournament-poster-maker, tutorial-thumbnail, twitch-avatar-maker,
twitch-banner-maker, twitch-category-art, twitch-extension-config,
twitch-panel-maker, twitch-schedule-widget, twitter-caption-generator,
twitter-header-maker, twitter-pfp-maker, twitter-pinned-tweet-optimizer,
twitter-thread-builder, update-news-thumbnail, video-idea-generator,
wanted-poster-maker, youtube-avatar-maker, youtube-banner-maker,
youtube-caption-generator, youtube-chapter-generator,
youtube-description-writer, youtube-script-generator, youtube-seo-tool,
youtube-tag-generator, youtube-thumbnail-ab-tester.
Pattern: shared canvas-maker engine (background, text layers, fonts,
effects, PNG export at exact sizes) + per-tool presets. Build the
engine once, then presets per tool. Caption overlay rule applies.

PENDING — Compare (24; compare-businesses done):
compare-apartments, compare-assault-rifles, compare-boats,
compare-heavy-weapons, compare-helicopters, compare-machine-guns,
compare-melee, compare-motorcycles, compare-muscle-cars,
compare-off-road, compare-pistols, compare-planes, compare-shotguns,
compare-smgs, compare-snipers, compare-sports-cars,
compare-sports-classic, compare-super-cars, compare-suvs,
compare-trucks, property-comparison, vehicle-comparison,
weapon-comparison. Datasets from chunks; sortable table pattern
exists in GtaBusinessTools compare.

PENDING — Maps (6):
business-location-db, interactive-map, jump-map, property-location-db,
route-planner, zone-map-editor. Map image + pin data from download;
if map tiles are server-only, use a static map image from the
download or say plainly and skip.

PENDING — Sell (17, FiveM store tools):
changelog-generator, feature-showcase-maker, license-generator,
mockup-generator, pricing-calculator, product-video-maker,
revenue-calculator, review-response-generator, roadmap-designer,
sales-analytics-dashboard, store-banner-maker, subscription-modeler,
tebex-category-designer, tebex-currency-converter,
tebex-discount-planner, tebex-listing-optimizer, tebex-package-generator.

## A2. Competitor programme — sites and state

Downloads in `~/workspace/competitor-research/` (CLI save-all-resources,
downloader `download_site.py`). For each site: dedupe every tool by
function vs ours, log missing in todo.md NOT DONE, build batches,
exact same logic, our theme.
- toffeekit.com (518 pages) — design already replicated (dark Classic,
  ad-slot placeholders); 162 tool gaps logged.
- oddsockit.app (546), utils.sbs (600+), school4geeks.com (280+),
  tinywow.com (200+), brokefounder.com (200), devrel.tools (34),
  devykit.site — downloaded, dedupe/build pending.
- Jellykit (jellykit.site) — invoice-generator features pending;
  pdf-unlock comparison pending (ours already auto-unlocks owner-only);
  xlsx-to-pdf = our excel-to-pdf, feature-compare pending.
- signvalid.in — SignValid built; follow-ups in section B.
- backbencher.site + utils.sbs — home done (batch 30); per-tool page
  UI comparison pending (pdf-organizer, photo-editor, image-resize,
  grayscale-image, color-tools, audio-trimmer first).
- Sejda — PDF editor reference (move text/elements fully). Done mostly.
- cutout.pro — passport photo reference (outfits). Done batch 14+.

## A3. User prompts that created pending work (chronological)

- 2026-12-04: build zeropdf.cv, audit ALL tools (929-tool audit).
- 2026-12-05 15:33: "do NOT stop until fully done — whole competitor
  audit AND whole to-do list."
- 2026-12-05: Muse does ALL coding himself (no Zerostack/subagents
  for code); every batch GitHub commit + numbered muse changes file;
  optimise tools for highest speed (WASM/assembly-style research);
  tool can't be done properly in browser → remove, don't ship wrong.
- 2026-12-06: passport maker rebuild, remove-background mobile fix,
  live preview under every PDF upload, sign-pdf drag-to-position,
  schema JSON-LD generator, backbencher UI standard every page.
- 2026-12-08: Toffeekit redesign + clone missing tools, ad placeholders;
  NO DUPLICATES rule (function, not name).
- 2026-12-11: CLI-download all competitor sites, rebuild missing tools,
  exact same logic, never paste their code; GTA Tools build order;
  Jellykit invoice/unlock/xlsx orders.
- 2026-12-12 01:53: de-slop pass after every make/redesign.
- 2026-12-12 18:32: fix canonical, then GTA tools.
- 2026-12-12 18:35: PDF quality must not drop, all PDF tools.
- 2026-12-12 18:48: every tool lossless by default. FLOP paused.
- 2026-12-12 18:55: audit merge/split/all PDF tools, add to todo.
- 2026-12-12 19:14: rebuild password unblocker with pdfstudio WASM.
- 2026-12-12 19:29: full audit + engine upgrade file — fix real problems.
- 2026-12-12 19:58: password remover auto-attempts on upload first.
- 2026-12-12 22:40: ProseForge 5 separate tools, same logic/source.
- 2026-12-12 23:48: GTM + Clarity, speed-optimised.
- 2026-12-12 23:54: structure cleanup, confirm 100x before deleting,
  best README structure.
- 2026-12-13 00:14: Google verification meta (added, then user said
  delete it — removed). IndexNow key + submit all pages; Brave submit
  (script 403-blocked; 5 key pages done via browser; user said skip rest).
- 2026-12-13 00:29: Bing Webmaster API connector (connected, verified,
  sitemap + 100 URLs; submit next 100/day).
- 2026-12-13 02:23: this handoff guide for his agent.

## A4. Memory the next agent needs

- User: Satwik Samanta, call him Satwik, Asia/Calcutta, X @0xSatwik.
  Terse, action-first, brief reports, outcome + verification.
  "Complete man" = finish without re-asking. Never claim done before
  live proof. Never report stopped work as underway.
- Site state: 935 tools, 1980 pages, sitemap 981, batch 76 last,
  production ef3cf577. Todo 61 done / 46 left.
- Engines: pdf.js 6.5.438, pdf-lib 1.17.1, pdfstudio qpdf WASM
  (self-hosted public/vendor/pdfstudio), ProseForge Rust/WASM
  (public/vendor/proseforge), Tesseract 7, ffmpeg/ONNX via jsDelivr.
- Analytics: GTM-5T6FFDBD + Clarity zs160b2592 idle-loaded.
- Indexing: IndexNow key b441d44989d848c1b16bd56e9604effc, all 969
  URLs submitted HTTP 200; Bing API quota 100/day (100 submitted
  2026-12-13, ~869 left over following days); Brave scripted = 403.
- Other agent active on repo: PdfEditorPro.tsx, pdfEditorSession.ts,
  pdfiumEngine/Worker, toolSeoContent.ts, deploy.yml auto-deploy.
  Pull before building; never overwrite their files; don't race deploys.
- FLOP Labs PAUSED 2026-12-12 (user order) — no runs/reports until
  he restarts. Zenith stalled on funds (manual faucet claim needed).
  Altare daily claim ~09:55 IST claim-only. Apple ID exists,
  satwiksamanta@icloud.com NOT created (borrowed Apple device only).
- Secrets only in Secure Vault; never in chat/code/docs. Wallet
  seeds encrypted in workspace, password separate, never in chat.
- Watchdog: cron zeropdf-watchdog-15m resumes top todo item when
  heartbeat (~/workspace/zeropdfs-audit/heartbeat.md) is 20+ min stale.
  Keep heartbeat fresh while working.

## A5. EVERYTHING ELSE pending (not just GTA) — full master list

Source of truth: `muse changes/todo.md` (46 unchecked items,
2026-12-13). Duplicates in todo are historical; work each once.

### SignValid (3)
1. Live positive test — BLOCKED on user's genuine CCA-signed PDF.
2. Verified display copy for password-protected PDFs (rasterise via
   pdf.js with user password + green-tick stamp).
3. 100+ state/document guide pages.

### GTA (215 tools — full names in A1)

### Small fixes (2)
- Screenshot editor doubled period "connection.. Check"
  (`src/components/ScreenshotEditor.tsx` detectAll catch).
- In-page Download button sometimes doesn't start download in cloud
  browser (toast button works) — investigate.

### Jellykit (3)
- pdf-unlock beat Jellykit: verify ours unlocks owner-only with no
  prompt, compare features, add missing.
- Invoice generator all features (we have gst-invoice + proforma;
  add Jellykit's missing features).
- xlsx-to-pdf = our excel-to-pdf; feature-compare, add missing.

### Competitor programme (downloads in ~/workspace/competitor-research/)
- toffeekit.com — 162 feature gaps + 106 genuinely-missing tools
  (lists in ~/workspace/toffeekit-research/ overlap-gaps.md;
  gaps by type: image 35, PDF 17, text 23, calc 53, code etc.;
  missing clusters: AI-writing ~20, productivity/planners).
  10 BROKEN tools fix first (html-to-pdf strips to plain text,
  barcode-generator fake bars, + 8 more in todo).
- oddsockit.app (1686 html), utils.sbs (733), school4geeks.com (367),
  brokefounder.com (358), tinywow.com (306), devykit.site (247),
  signvalid.in (133), devrel.tools (35), clearcrowds.com,
  jellykit.site — dedupe by function, build missing, exact logic.
- Live-verify every new tool one by one in real browser, fix bugs.

### PDF gaps (build these tools)
deskew-pdf, grayscale-pdf, pdf-bookmarks creator,
split-pdf-down-the-middle, pdf-forms creator, rename-pdf,
url-to-pdf, pdf metadata removal, file-hash.

### Adobe tick
Green tick without users leaving site — needs AATL/EUTL certificate,
no free cert exists. Research in
~/workspace/research_notes/adobe-tick-on-site-20261205-2238/.
Do not fake a tick.

### Engine upgrades (4)
PDFium true text edit + quad redaction (groundwork in repo:
pdfiumEngine.ts/pdfiumWorker.ts, other agent); MuPDF.js
(AGPL/commercial — user decision); ZetaOffice Office→PDF
(hundreds MB + commercial — user decision); PaddleOCR evaluation.

### UI / quality passes
- Backbencher per-tool UI comparison (pdf-organizer, photo-editor,
  image-resize, grayscale-image, color-tools, audio-trimmer first).
- Every tool UI vs equivalents, fix ours; "make ours deeper"
  (IMG/PDF/MISC batches).
- Download toast/DownloadBar redesign (ugly, screenshot 2026-12-06).
- CaptionOverlay wiring everywhere + final re-test sweep.
- Passport Photo Maker eye line still wrong; manual eraser for
  background removal.
- 12 older FIXED re-tests (case-converter, unit-converter,
  add-watermark, color-tools, image-compressor... skip pdf-merge).
- Ad slots empty placeholders (toffeekit placements, no real ads).

### User-side only (ask Satwik, cannot do remotely)
- Phone-width ~390px checks: home, sidebar drawer, cards,
  DownloadBar, editor toolbar.
- SignValid genuine signed PDF for positive test.
- MuPDF/ZetaOffice licensing decisions.

### Ops / indexing
- Bing: submit next 100 URLs/day (quota 100/day, ~869 left) via
  bwt.py submit-batch. IndexNow re-submit after big batches via
  scripts/submit-indexing.py (Brave part 403 — user said skip Brave).
- Watchdog zeropdf-watchdog-15m keeps batches moving when idle;
  zeropdf-watchdog-30m re-enable only after fix pass done.

### Other projects (not ZeroPDF, for context)
- FLOP Labs PAUSED 2026-12-12 user order — do nothing until restart.
- Zenith EVM stalled on funds — manual 1 ZTH faucet claim needed.
- Altare daily claim ~09:55 IST, claim only, never spend bolts.
- Apple ID exists; satwiksamanta@icloud.com not created (borrowed
  real Apple device only). Revyl account ownership unconfirmed.
