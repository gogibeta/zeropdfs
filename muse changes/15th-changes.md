# 15th Changes — Dead-code deletion (sign-pdf first, then whole site)

**Date:** 2026-12-06 ~11:25–11:32 IST · **Deployment:** `7d9d8f7e` (https://7d9d8f7e.zeropdfs.pages.dev) · **Build:** exit 0, 969 pages

## User order
"okay then if anyhting in our sign pdf usless dead codes delete them or in our whole website dead usless codes delete"

Followed immediately by: "huge todo list task left why stopping man in each 15 minutes you will now check you stopped or working if working good if stopped then from github you wil lstart all pending tasks" — the watchdog cron below is that order.

## How dead code was found (no guessing)
1. Export scan across all of `src/` + `scripts/` (ts/tsx/astro/mjs): 417 exported names, 87 never referenced in another file.
2. Second pass — in-file usage: a name is only truly dead if it has **zero uses even in its own file**. 76 of the 87 are used inside their own file (helpers, types, constants that form the module's own API) — **kept**.
3. Every remaining candidate was verified by direct repo-wide grep before deletion. Several "dead" hits turned out to be live and were **kept on purpose**:
   - `decodeGif` / `encodeIco` / `parseExif` — IMG batch engines, built, wiring pending. Deleting them would destroy pending work.
   - `getStaticPaths` in `[slug].astro` — Astro calls it by convention to build every page. Deleting it breaks the whole site.
   - `CaptionOverlay` / `CaptionControls` / `drawCaptionOnCanvas` / `defaultCaption` — final-sweep wiring pending.
   - `jsPDF` — looks unused by static import, but Graph Studio loads it by dynamic `await import('jspdf')`. Kept.
   - `GeneratedType` / `RootSchema` — only exist inside generated-output *strings*, not as real code. Nothing to delete.
   - `DownloadReadyDetail`, `PdfSignatureReport`, `StoredSigningIdentity`, `TextLine`, `CutoutProgress`, `FaceDetection`, `OutfitTab` — flagged by a checker bug (didn't strip the `type` prefix); all are used.

## Deleted (7 items, all verified zero references repo-wide)
- `src/lib/imageEngine.ts` — `warmupFastModel()`, `warmupPersonModel()`, `warmupGeneralModel()` (old main-thread model warmups, replaced by the worker warmup in `bgRemoveClient.ts` + `bgWorker.ts`) and the `U2NETP_SHA256` hash constant (model integrity is not checked anywhere; the hash stays documented in MEMORY.md).
- `src/lib/designEngine.ts` — `shortenHex()` (nothing calls it; `hexToRgb`/`rgbToHex` etc. are live and kept).
- `src/tools/TrendsGlobalTools.tsx` — unused `useRef` import.
- `package.json` — `lucide-react` dependency (zero imports anywhere in the site).

## Sign-pdf specifically
Read through `src/lib/pdfCryptoSign.ts` (1,047 lines) and the sign flow in `EditAnnotateTools.tsx` (lines ~1290–1420). **No dead code in sign-pdf itself:** `signPdfCryptographically` (unsigned files, visual stamp + crypto), `signPdfIncrementally` (already-signed files), `encryptPdfWithPassword` (used by SecurityPrivacyTools), `getOrCreateSigningIdentity`, `storedIdentityCertDer`, and all internal helpers (`loadP12`, `createDetachedP7Hex`, `inspectPdfSignatures`, `replaceDirectDict`, `insertBeforeFinalClose`, …) each have 2+ uses. The exported types (`PdfSignOptions`, `IncrementalSignOptions`, `ParsedCertInfo`, …) are used inside the engine file — kept.

## Verification
- Build: exit 0, 969 pages, `harden-dist` clean (0 map leaks). Dead names absent from the built bundle (`dist/_astro/*.js` grep: no matches).
- Deploy: `7d9d8f7e` (1,062 assets).
- Live verification (cloud browser, 2026-12-06 11:31–11:36 IST, 5 min): **3/3 PASS, no console errors.**
  1. Home page loads (868 tools, all categories, search works).
  2. Sign-pdf: uploaded the eMudhra original (205.4 KB), live preview rendered, typed "Test Signature", crypto OFF, "Apply Sign PDF" → "Stamped visual signature on 1 page(s) (182.9 KB)", downloaded `Preview__1__0_5owi_signed.pdf` (183 KB). Note: the site correctly warned the file already carries 1 digital signature and a visual stamp rewrites/breaks it (crypto ON is the safe path for signed docs) — the warning worked as designed; the test was visual-only on purpose.
  3. Remove-background page loads fully (dropzone, format selector, all 3 AI methods + solid color) — the edited image engine works.

## Watchdog cron (user order, same turn)
- `zeropdf-watchdog-15m` — every 15 min, owner `goal:zeropdf-929-tool-audit`, 2h budget per run.
- Each run reads `~/workspace/zeropdfs-audit/heartbeat.md`: fresh (<20 min) → do nothing, stay quiet; stale (20+ min) and nothing actively running → fetch `muse changes/todo.md` from GitHub (gogibeta/zeropdfs, source of truth), take the top unchecked item, and work it (code → build → deploy → live-verify → docs → push), updating the heartbeat at start and finish. Stops itself (disables the job) when the todo list is empty.
- Design note: the heartbeat check is what stops this watchdog colliding with the main chat the way the old 30-min watchdog did on batch 8.

## Still pending (unchanged — next in line)
- Passport no-face bug (tool fakes head height / eye line / downloadable photo when no face is detected) + framing-box overflow on tall photos + ManualErase preview polish.
- Batch-14 docs closeout (this file's batch-14 entries: 14th-changes.md final outcomes, README batch-14 section, your-audit.md batch-14 entry, full-fix-list.md passport line 1247 → DONE).
- UI overhaul, schema rebuild, GTA ×6, Discord, IMG batch, PDF/MISC — all in `muse changes/todo.md`.
