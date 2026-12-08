# 33rd changes — Batch 33: the 36 UNPROVEN tools live-verified

**Date:** 2026-12-07 – 2026-12-09 IST · **Deployments:** `0ee0284e` (fixes) → `55ad551f` (NIfTI/DXF follow-ups) → `9908665a` (audio/voice fixes) → `22624c03` (production, audio re-check) → `ca623e44` (mic/webcam root-cause fix) · **Result:** all 36 UNPROVEN tools verified live — **36/36 DONE**. Fix-list totals now **DONE 410 · FIXED 18 · UNPROVEN 0 · OPEN 0** of 428 region entries (425 live tools + 3 MERGED aliases).

## 1. What the batch covered

Batch 32 left 36 tools UNPROVEN — tools that could not be verified in the Dec 4 audit because they needed fixtures, keys or hardware the cloud browser lacked. Batch 33 supplied the fixtures, fixed what failed, and live-verified every one of them in the cloud browser (no sign-in, no purchase).

Verification records: `~/workspace/goals/zeropdf-929-tool-audit/hidden_files/batch33/` (`groupA.txt`, `groupB.txt`, `groupC.txt`, `groupD2a.txt`, `groupD2b.txt`, `groupR1.txt`, `groupR1b.txt`, `groupR2-partial.txt`).

## 2. Groups and results

**Group A — image/viewer formats (10): 9 PASS, 1 FAIL → fixed → PASS.**
heic-to-jpg (21.0 KB → 23.9 KB jpeg), heic-to-png (656.3 KB → 712.5 KB), heic-to-webp (21.0 KB → 9.6 KB), jxl-to-jpg (800×600px, 27.4 KB), psd-to-png (101×55px, 3 channels, PNG downloaded), dicom-viewer (grayscale rendered, Window/Level sliders), nifti-viewer (4×4×4 volume, slice rendered; datatype was reported as 0 — fixed, see R1), stl-viewer (orange triangle rendered), step-viewer (triangle rendered). dxf-viewer FAILED: only 1 of 2 entities parsed (the CIRCLE was missing). Fixed in code; R1 PASS (circle + line, "Parsed 61 vector segments (1 line, 1 circle)"); R1b PASS on a richer fixture (157 segments: 1 line, 1 circle, 1 arc, 1 lwpolyline, 1 polyline, 1 ellipse, 1 point).

**Group B — archives/viewers (8): 6 PASS, 2 FAIL → fixed → PASS.**
dwg-viewer (honest limitation: binary detected, AC1015, DXF export suggested), gerber-viewer (2 vector segments), gpx-viewer (2 trackpoints, 0.07 km), bank-statement-to-csv (7 rows; Amount vs Balance columns fixed in code — R1 PASS, 406 B CSV), remove-password (wrong password rejected, correct password unlocked), thumbmark-generator (transparent thumbmark PNG, 77.5 KB). font-viewer FAILED (preview worked but the font name never appeared) — fixed (family "DejaVu Sans" shown); rar-extractor FAILED (real RAR not extracted) — fixed (3 files extracted); both R1 PASS.

**Group C — data/dev formats (8): 4 PASS, 4 FAIL → fixed → PASS.**
zip-browser (3 files listed, download matched), sqlite-viewer (users table, 3 rows), har-network-inspector (2 requests, 1.2 KB), avif-to-webp (3.6 KB → 8.4 KB), 7z-extractor (2 files extracted). tsv-to-csv FAILED (`csvEscape is not defined`, no file input) — fixed (file input + csvEscape); pem-cert-inspector FAILED (paste-only, no parsed fields) — fixed (real X.509: CN=zeropdf-test, issuer, serial, validity, RSA 2048-bit, fingerprint); ico-to-png FAILED (format not identified) — fixed (1.9 KB → 1.2 KB PNG); bank-statement-to-csv (see Group B). All R1 PASS on deployment `0ee0284e`.

**Group D2a — hardware/recorders (5): 5/5 PASS** on deployment `0ee0284e`.
p2p-share (real WebRTC offer generated), webgpu-device-benchmark (honest "No WebGPU adapter available"), screen-recorder / voice-recorder / webcam-recorder (honest permission-denied/unavailable messages, nothing falsely claimed).

**Group D2b — audio/voice (5): 0/5 FAIL → fixed → all PASS.**
First verification (deployment `55ad551f`) failed all five silently: text-to-speech and pdf-to-audio claimed to be reading aloud with no audio (no voices in the cloud browser, no message); mic-test and webcam-test swallowed the getUserMedia failure without reporting it; audio-to-pdf was a generic text-to-PDF shell that did not recognise audio at all. Fixes (deployment `9908665a`): speech tools detect an empty voice list and say so honestly instead of claiming playback; audio-to-pdf decodes audio, computes duration/sample rate/channels, draws a waveform, builds a metadata/waveform PDF and embeds the original audio as an attachment.

Re-verification: text-to-speech PASS in R2 (2026-12-07, honest no-voices message). The R2 run then died on an unanswered file-upload approval (2h14m wait) — the remaining four were re-checked on 2026-12-09 with the user present: pdf-to-audio PASS (extracts text, honest no-voices message); audio-to-pdf page PASS but the downloaded PDF had **no attachment** — root cause found in Node: pdf-lib 1.17.1 drops the EmbeddedFiles name tree when saving with `useObjectStreams: true` (1,710 B without vs 2,409 B with, minimal repro). `audioToPdf` now saves with `useObjectStreams: false`; the status line now reports the embedded file size. Independent byte inspection of the new download (4,186 B) proves the attachment is present (EmbeddedFiles + `/Filespec` + `sample.wav` + metadata text) — the browser's first FAIL verdict used a wrong ">10 KB" size criterion. mic-test and webcam-test FAIL (silent buttons) — root cause: `status`/`setStatus` were **never declared** in `HandoffCalcDeviceTools.tsx` (953 lines, zero declarations; `setStatus(...)` called at 4 sites, `{status && ...}` rendered at 2). With no type-check gate the build shipped it: unbound `status` read the falsy browser global `window.status` (no crash, no render), unbound `setStatus()` threw inside the async handler (unhandled rejection, no visible change). Fix: `const [status, setStatus] = useState('')` + a 5-second `gumWithTimeout` race that rejects with `TimeoutError` ("did not answer within 5 seconds"). Re-verified PASS on deployment `ca623e44` (2026-12-09 04:48 IST): mic-test shows "Microphone unavailable (NotAllowedError)…", webcam-test shows "Camera unavailable (NotFoundError)…".

## 3. Files changed

- `src/tools/HandoffCalcDeviceTools.tsx` — `status`/`setStatus` state declared; `gumWithTimeout` (5 s race) for mic/webcam with honest timeout/permission messages.
- `src/lib/convertEngine.ts` — `audioToPdf` saves with `useObjectStreams: false` (comment explains the pdf-lib attachment drop); the only `attach()` call in the codebase, other saves untouched.
- `src/tools/ConvertToPdfTools.tsx` — audio-to-pdf status reports the embedded file size.
- Speech tools — empty-voice-list guard (honest "no speech voices in this browser" message).
- Viewer/archive fixes from R1: DXF CIRCLE parsing, NIfTI datatype label (code 16 · float32), font-viewer family name, real RAR extraction, TSV file input + csvEscape, PEM X.509 parsing, ICO format detection, bank-statement Amount/Balance columns.
- `muse changes/full-fix-list.md` — all 36 UNPROVEN entries flipped to DONE with per-tool notes; 4 older entries ticked (remove-background, compress-pdf, ocr-pdf, pdf-to-word were marked "[DONE (verified live)]" but never checked); totals line updated to DONE 410 · FIXED 18 · UNPROVEN 0 · OPEN 0 of 428.

## 4. What is still open (not batch 33)

- The 18 FIXED tools (code done, live re-test pending) — the final sweep.
- CaptionOverlay wiring into every visual-output tool.
- Per-tool UI comparison vs backbencher; mobile/phone-width checks.
- The 162 Toffeekit feature gaps, then the 106 genuinely-missing tools.

No competitor code, CSS, JS or descriptions were copied. Fixtures live in `~/workspace/zeropdfs-audit/fixtures/` (`batch33/` for the audio fixtures).
