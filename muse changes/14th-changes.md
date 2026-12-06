# 14th changes — batch 14 (user order 2026-12-06 00:03 IST)

Order: (1) passport photo maker broken, (2) remove-background freezes on
mobile, (3) live preview in ALL PDF tools, (4) sign-pdf drag-to-position on
a live preview, (5) "make ours deeper" + rest of the to-do lists.

## What shipped (deployment `91d30570`, then `033dda8e`)

### 3. Live preview in ALL PDF tools — DONE, live-verified
- New shared component `src/components/PdfPreview.tsx` — pdf.js page
  thumbnails (via `loadPdfJs` / `renderPageToCanvas` from `pdfEngine.ts`),
  click-to-select, rotate/move/delete wiring, maxInitial 24 with "Show all".
- Wired into: **EssentialPdfTools** (interactive — thumbnail clicks sync to
  the page-range text, which stays the single source of truth via
  `rangePages()` / `rangeString()` / `togglePreviewPage()`; organize-pages'
  old text grid replaced by thumbnails with move/rotate/delete), **merge-pdf**
  (per-file preview, maxInitial 3), **ConvertFromPdfTools** (read-only),
  **SecurityPrivacyTools** (read-only), **AiSmartTools** (read-only;
  compare-pdfs previews both files), **ConvertToPdfTools** (previews the
  generated PDF output), **EditAnnotateTools** (read-only, skipped for
  pdf-editor and thumbmark-generator).
- Live-verified 2026-12-06 ~02:58 IST on `91d30570`: delete-pdf-pages shows
  3 thumbnails, click toggles selection, page-range text syncs
  (1-3 → 2-3 → 2), delete works, download works.

### 4. Sign-pdf drag-to-position — DONE, live-verified
- `src/tools/EditAnnotateTools.tsx`: new "Place your signature — drag it on
  the page" panel in the sign-pdf branch. The target page renders on a
  canvas (pdf.js, via `loadPdfJs`); the signature is a dashed draggable box
  on top (draw / type / photo image, built from the same source the signing
  code uses). Dragging writes `editX`/`editY` (PDF points, bottom-left
  origin) and flips the position to Custom; the position presets and the
  X/Y inputs move the box the other way. Box size mirrors the signing code
  exactly (visual: `sigScale` × `sigScale*0.36`; incremental/already-signed:
  200 × 78/60). Page shown follows `sigTarget` (last / first / all → page 1 /
  custom → the Page # input). Touch works via pointer events.
- Live-verified 2026-12-06 ~02:58 IST on `91d30570` with the ORIGINAL
  eMudhra PDF: page renders (incl. the existing signature block + QR),
  "Test" typed → dashed box appears, drag moves it (347/48 → 94/157),
  preset flips to Custom, typing X=200 moves the box. Signing: "Signed
  incrementally (Test, SHA-256 cert E87B4888F489…) — the 1 earlier
  signature(s) still verify", panel "2 cryptographic signature(s),
  integrity intact" (eMudhra ✅ + Test ✅). Verified OFFLINE by hand too:
  both ByteRange SHA-256 digests match their PKCS#7 messageDigests
  (eMudhra `858b400d…`, ours `7a364577…`).
- The "?" question, settled: re-signing the ORIGINAL works and earlier
  signatures stay intact. The user's twice-signed file stays broken (that
  damage is in the file itself); "?" on a self-signed cert is Adobe's trust
  model — trust the cert once via the tool's "Download my certificate" box.

### 1. Passport Photo Maker — rebuilt; eye line root cause FOUND + FIXED
- Rebuilt earlier in this batch: worker AI cutout, 11 country sizes, outfit
  tabs (Men's/Women's/Children's, own parametric SVGs in
  `src/lib/passportOutfits.ts`), 4×6 print sheet, drag/zoom, compliance line.
- Eye line sat on the forehead in 6 live tests. Diagnostics built
  (eye dots + explicit face status + cutout-path note in the final status).
- **Root cause (2026-12-06 ~02:58 IST, proven by the live test's own status
  line):** the cutout worker set ONNX `numThreads = 4`, which loads the
  threaded WASM build — that needs SharedArrayBuffer (cross-origin
  isolation). The site has COOP but no COEP, so it is NOT isolated and
  session creation threw on EVERY run; the client silently fell back to the
  main thread, which skips face detection entirely — hence the mask-fallback
  line on the forehead. The earlier "worker PASS" was actually the fallback
  (no path diagnostic then); the worker itself never ran live until now.
- **Fix (`033dda8e`):** `src/lib/bgWorker.ts` — `ort.env.wasm.numThreads = 1`
  (single-threaded WASM needs no SharedArrayBuffer; 320×320 inference is
  fast enough, and the work is still off the main thread). Plus
  `src/tools/ViralTrendsTools.tsx` — the passport fallback path now still
  awaits the (independent) face worker, so the eye line uses the detected
  eyes even if the cutout ever falls back again.
- **Re-test (d74589dc, ~03:57 IST):** worker PASS, but eyes STILL (0, 0) —
  the raw keypoints were REAL and plausible (0.41,0.42 / 0.6,0.41 / …), so
  the detector was fine and the conversion was broken. **ROOT CAUSE:**
  `detectFaceMainThread` read the photo's width/height AFTER the photo was
  closed — a closed photo reports 0×0, so real keypoints were multiplied
  by 0. **Fix (`043842b6`):** size read right after the photo is opened.
- **Re-test (`043842b6`, ~04:07 IST): PASS — eyes (404, 498), blue dots ON
  both eyes, dashed line THROUGH the eyes (well below the forehead), no
  worker error, clean background, 600×600 photo downloadable, no freeze.**
- **Multi-photo pass (~04:12 IST):** person2.jpg PASS (eyes 381, 416, dots
  on pupils, ~15 s, 52 KB download). photo.jpg (yellow blob, NO face) and
  the user's phone photo (Altare console screenshot, NO face) exposed the
  **no-face bug**: the tool fakes "Head height 70% · centred", draws a head
  box + eye line from the cutout's subject box, and offers a downloadable
  "passport photo" of a non-face. Fix owed (see todo.md) — when no face is
  detected the tool must say so, draw nothing, and offer no download.
  ManualErase touch-up preview polish owed too (thin transparent bands read
  as white stripes on the 12px checkerboard at small scale — the downloaded
  file proves the pixels ARE transparent; it is a preview artifact only).

### 2. Remove Background mobile freeze — DONE (with a correction)
- Cutout runs in `src/lib/bgWorker.ts` (Vite module worker;
  `astro.config.mjs` gained `vite:{worker:{format:'es'}}`). Live tests show
  the page stays responsive. CORRECTION: the worker itself never ran live
  until the `numThreads = 1` fix above — earlier "worker" results were the
  main-thread fallback. The page stayed responsive either way; now the
  worker genuinely runs.

### 5. "Make ours deeper" — research DONE, builds pending
- GTA (6 tools) + Discord timestamp: competitor research complete, reports in
  `~/workspace/research_notes/gta-discord-20261206/` (discord-timestamp.md,
  gta-countdown-tracker.md, gta-pc-heist.md, gta-character-map.md).
- Schema JSON-LD: technicalseo.com fully reverse-engineered (all 13 types,
  every field, Test/Copy/Reset verified live; mobile ~390px unverified —
  browser had no viewport resize). Report in
  `~/workspace/research_notes/schema-technicalseo-20261206.md`.
- Rebuilds (GTA ×6, Discord timestamp, schema generator) NOT DONE — next
  after the passport re-test, which landed PASS (see §1). No-face fix +
  UI overhaul queued after that (todo.md).

## Docs / tracking
- New user TODO list: `muse changes/todo.md` (every user ask, honest
  done/not-done; built-but-not-deployed counts as NOT DONE). Pushed to
  gogibeta/zeropdfs.
- Fix-list totals: passport-photo-maker moved to DONE (eye line + bg
  removal live-verified; no-face hardening is a separate open item in
  todo.md): DONE 214 · FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425).
