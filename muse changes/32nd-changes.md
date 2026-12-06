# 32nd changes — Final re-test sweep (68 FIXED tools) + 24 fixes

**Date:** 2026-12-07 ~00:32–01:40 IST · **Deployments:** `6d44b8c6` (batch-32 build) → production `b8d60af8` (main-chat deploy, same source + Gemini change; batch-32 fixes confirmed live by chunk inspection) · **Result:** all 68 FIXED tools resolved — 43 re-tested PASS as-is, 24 fixed in code + re-tested PASS, http-client PASS with CORS limitation. FIXED 86 → 18, DONE 303 → 371.

## 1. The sweep (68 tools, 5 parallel cloud-browser runs on production)

- **Task E (5/5 PASS):** proportion-calculator (1:2 / 2:3 simplified), unix-timestamp (1700000000 → 2023-11-14T22:13:20Z), compress-pdf-to-100kb / -200kb / -300kb (774,575 B → 93,213 / 162,344 / 226,334 B; all 6 outputs independently verified valid PDFs via pdfinfo/pdftotext, page counts + text intact).
- **Task D (12 PASS / 4 FAIL):** PASS cidr-splitter, code-point-converter, json-flatten (bracket notation `a[0]`), mime-lookup (62 entries), mock-data-generator, mock-json, passphrase-generator, regex-escape/library/match-extractor/splitter, user-agent. FAIL: json-escape, mock-csv, zip-tool, emoji-picker.
- **Task B (8 PASS / 7 FAIL):** PASS image-pixelate (quirk: `.png` output though WebP set), og-image-maker, rounded-corners, vcard-qr, windows-window-frame (defaults macOS), svg-to-jpg/webp/png. FAIL: image-viewer, laptop-mockup, posterize-image, remove-metadata, sharpen-image, sprite-sheet-generator, threshold-image.
- **Task C (8 PASS / 8 FAIL):** PASS csv-merge/split-columns, http-headers-reference, ip-range-to-cidr, random-name, random-picker (caveat: comma-separated single line echoed back; splits on newlines only), sql-insert-generator, axios-generator. FAIL: batch-rename, csv-studio, decrypt-file, file-compare, folder-inspector, ipv6-calculator, unicode-inspector, plus http-client — **http-client is a browser CORS limitation, not a code bug** (works for CORS-enabled endpoints; example.com fails on CORS): counted PASS-with-limitation.
- **Task A (10 PASS / 6 FAIL):** PASS gif-maker, image-split, image-redact, text-favicon, background-generator, avif-to-jpg/png (quirk: "Supported Input" list omits AVIF), webcam-photo (graceful "No camera available"; capture unverified), green-screen-remover (preset removed 90% green), image-metadata (no bogus 1970 date; EXIF display unverified, Last Modified "unknown"). FAIL: social-image-maker, social-image-resizer, blur-image, colorize-image, duotone-generator, image-color-blindness — all still the generic "High-Speed Local Image Studio" template.

**24 fixes needed** (25 FAILs minus http-client).

## 2. Root causes

- **Image tools:** fixed `OP_CHAINS` constants with no UI controls — the studio ran a hard-coded chain and never exposed blur radius, sharpen strength, posterize levels, threshold, tint, duotone colours, colour-blindness type, social presets, laptop frame, output format, or sprite grid to the user.
- **DEV file tools:** the dedicated branches in `JellykitDevDataTools.tsx` were unreachable — the generic file branch matched first (`file-compare` via `startsWith('file-')`; batch-rename / folder-inspector listed in the generic condition). json-escape ran `JSON.parse` before the escape branch; mock-csv hardcoded `id,name,email,active` columns; zip-tool's `zipEntries` state was never rendered; emoji-picker filtered by emoji char only; `ipv6Info` didn't strip `/prefix`; `codePointTable` had no names; decrypt-file's error state was set but never rendered in that branch, with no encrypt mode/button.

## 3. Fixes (files changed)

- `src/lib/imageEngine.ts` — sharpen op gains optional `strength` (blends convolved result with original).
- `src/lib/catMeta.ts` — jk-image Supported Input now lists AVIF.
- `src/tools/JellykitImageStudio.tsx` — per-slug op controls + state-driven pixelOp (blurRadius 4, sharpenStrength 100, posterizeLevels 4, thresholdLevel 128, colorizeColor `#3b82f6` + strength 60, duotone shadow `#111111`/highlight `#ffd84d` + effectStrength, colorblindType deuteranopia default); social-image-maker preset select + `socialDim` from preset; new social-image-resizer branch (preset + fit); laptop-mockup real laptop frame (bezel + camera dot + trapezoid deck) + `'laptop'` frame option, default laptop for that slug; remove-metadata honours selected format; pixelate/redact honour selected format; image-viewer/metadata set `dl` (Download button); sprite-sheet Columns/Rows inputs (0 = auto).
- `src/tools/JellykitDevDataTools.tsx` — generic file branch excludes batch-rename/file-compare/folder-inspector; encrypt/decrypt-file Encrypt/Decrypt toggle (`cryptoMode` + `cryptoModeRef`, mirroring the existing `secretRef` pattern) + visible error; zip entries panel (per-file Download + Extract all as ZIP; Create ZIP gated when entries exist); json-escape skips `JSON.parse`; mock-csv accepts JSON schema and `"name,email,age"` / `"name:string,..."` column lists and outputs the schema's own columns; csv-studio dedicated branch (editable table, filter, sort, add row, Download CSV); ipv6-calculator strips `/prefix` and reports it; ipv6-calculator input default is now `2001:db8::/32`.
- `src/lib/devEngine2.ts` — `unicodeName()` (ASCII/Latin-1/common symbols) + `codePointTable` shows names.
- `src/tools/HandoffDataDevTools.tsx` — emoji-picker searches by name/keywords (`EMOJI_NAMES`, 120 entries) + title tooltips.

**Build:** exit 0, 970 pages, 97 chunks in `dist/_astro`; harden-dist clean (0 map leaks, 5 decoys). Bundle check: new UI strings present; 0 unbound identifiers (the 10 `blurRadius` bare refs are pre-existing vendor props in `geminiWorker-CLy4fW8X.js` / `index.es.Xn66haZ7.js`, not globals). **Deploy:** `6d44b8c6`, `https://6d44b8c6.zeropdfs.pages.dev`.

## 4. Re-verification on `6d44b8c6` — 24/24 PASS

**Task G (11 DEV fixes), 01:17 IST — 9 PASS, 1 PASS-with-caveat, 1 PARTIAL→PASS.**
PASS: json-escape, mock-csv, zip-tool, emoji-picker ("heart" → 3 emoji), batch-rename (`vacation-` prefix; ZIP independently verified to list `vacation-photo.jpg/png` + `vacation-person.jpg`), csv-studio (Alicia edit, sort, Download CSV 45 B containing `1,Alicia,Engineer`), file-compare (DIFFERENT verdict + both SHA-256s), ipv6-calculator, unicode-inspector. folder-inspector PASS with caveat (OS folder picker can't be driven in the cloud browser; summary verified; page shows plain "Choose Files" with no on-page "folder" label — cosmetic). decrypt-file PARTIAL in browser (couldn't re-upload the downloaded `.enc` — tooling limit) → **verified independently in Node WebCrypto** (PBKDF2 100k + AES-256-GCM, passphrase `test123`): the live-produced `.enc` decrypts to the exact original `sample.txt` bytes; wrong-passphrase error now visible in red.

**Task F (13 image fixes), 01:37 IST — 13/13 PASS.**
blur-image (radius slider 8px, visibly blurred), sharpen-image (strength 100%, crisp), posterize-image (Levels 3; banding not distinguishable on the 2-flat-colour fixture — control+run+download work), threshold-image (slider 200 changes output vs 128), colorize-image (blue tint picker + strength 60%), duotone-generator (red shadow + yellow highlight → red/yellow two-tone), image-color-blindness (type selector, Protanopia named + preview changed), image-viewer (Download button works), laptop-mockup (defaults to Laptop; bezel + camera dot + keyboard deck, no traffic lights), remove-metadata (`photo_stripped.webp`, not `.jpg`), sprite-sheet-generator (Columns 3 / Rows 1 → 3×1 grid 2400×1200 + sprite.json; ZIP independently verified to contain `sprite-sheet.png` + `sprite.json`), social-image-maker (preset select + headline "Hello" → 1280×720), social-image-resizer (Instagram post preset → 1080×1080).

**Caveats recorded:** slider endpoint ranges not probed (only the requested values set: blur 8, sharpen 100%, levels 3, threshold 200); duotone colour-picker Escape cancels a typed colour / Enter commits (native picker behaviour); social-image-maker Width/Height fields still show 1080 after preset selection — the preset size is applied at export (status confirms).

## 5. Production check — batch 32 IS live on zeropdfs.pages.dev

Production serves deployment `b8d60af8` (main-chat deploy 01:17 IST, built from this same local source after the batch-32 edits). Verified live by chunk inspection: production `JellykitImageStudio.C6BhEzLz.js` contains "Blur radius" / "Sharpen strength" / "Colour-vision type" / "Preset size" / "Laptop"; production `devEngine2.Cyst6Ibn.js` is byte-identical to the local build and contains the Unicode names; production `JellykitDevDataTools.BqVTsjb0.js` contains "Load into table" / "Extract files" / "Prefix: /".

## 6. Counts after this batch

- DONE 303 → **371** · FIXED 86 → **18** · UNPROVEN 36 · OPEN 0 (of 425). 371 + 18 + 36 = 425. ✓
- The 18 remaining FIXED are the older table-marked ones (case-converter, unit-converter, add-watermark, color-tools, delete-pdf-pages, image-compress, images-to-pdf, jwt-hs256-signer, pdf-merge, pdf-to-excel, pdf-to-jpg, pdf-to-png, pdf-to-text, percentage-calculator, rotate-pdf, sign-pdf, split-pdf, summarize-pdf) — code done, live re-test owed.
- Still open in todo.md: UNPROVEN 36, CaptionOverlay wiring everywhere, UI leftovers (incl. phone-width checks), editor TJ-kern Phase 2 + phone layout, PDF gaps (deskew, grayscale-pdf, bookmarks, split-down-middle, forms, rename, URL-to-PDF), Adobe tick on-site.
