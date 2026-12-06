# 20th changes — UI overhaul part 4: PDF tools file bar + white cards + a real bug the verification exposed

Design source: backbencher pdf-organizer (file bar card with name/size +
Change file, white cards, download strip with a solid blue Download at the
right — see `~/workspace/zeropdfs-audit/backbencher-design-study.md`).

## PDF family restyle — all five PDF components (same three changes each)

- `src/tools/EssentialPdfTools.tsx` (merge/split/compress/organize/rotate/…),
  `src/tools/ConvertToPdfTools.tsx` (image/doc → PDF),
  `src/tools/ConvertFromPdfTools.tsx` (PDF → image/text/handwriting),
  `src/tools/SecurityPrivacyTools.tsx` (encrypt/unlock/metadata/signature
  check), `src/tools/AiSmartTools.tsx` (OCR/chat/summarize/compare).
- (1) **File bar**: after upload, a white card directly under the dropzone
  shows each file's name + size (`formatBytes`) and a "✕ Change file"
  button that clears the files (and resets analysis/status/error where the
  component keeps them — Essential via `loadForOrganize([])`, Security
  via `onFiles([])`, the others via `setFiles([])`).
- (2) **Option panels are white cards**: panels that were transparent
  over the cream container (`rounded-xl border … p-4`) now have
  `bg-white dark:bg-[#0c0c10]` — 13 panels across the five files, plus
  the merge "Pro Merge Options" panel, which also lost its neo-brutalist
  2px hard border.
- (3) **Run row is a white strip**: the Run + status + Download row is now
  a white rounded card (`p-3`) instead of a bare flex row. Run and
  Download buttons are unchanged (solid blue `.btn-primary`).
- No logic changes; the PdfPreview thumbnail workspace is untouched.

## Bug found by the verification — re-uploading the same file after "Change file" did nothing

- Compress PDF: upload → Change file → re-upload the SAME PDF in the same
  tab — the file bar and preview never reappeared and Run stayed disabled
  (tried twice). A page reload fixed it.
- Root cause (`src/components/Layout.tsx`, the shared DropZone): the file
  input's value was reset inside a `setTimeout` via `e.currentTarget` —
  React nulls `currentTarget` after the handler returns, so the reset
  threw inside a `try { } catch { }` that swallowed it, and the input kept
  its old value forever. Re-selecting the same file then fired no change
  event. Fix: capture the input element synchronously
  (`const input = e.currentTarget`) and reset `input.value` in the
  timeout. This fixes the same latent bug everywhere the DropZone is used
  (all PDF tools, image tools, audio tools, and the editor's Change file).

## Live verification (deployments `b40bf850` → fix `fcc2e054`)

- 2026-12-06 18:54–18:56 IST: compress-pdf file bar PASS (name + 1.04 MB,
  Change file button, live preview), Change file PASS (clears file, bar
  and preview), Run + Download PASS after a reload ("Compressed 1.04 MB →
  160.5 KB (-85%).", blue Download in the white strip, toast confirms);
  re-upload same file FAIL (the bug above). pdf-to-png full PASS
  ("Exported lossless page images at 200 DPI (2.74 MB).", blue Download
  for the ZIP, toast confirms). No layout breakage on either page.
- 2026-12-06 19:00–19:01 IST (re-test, fresh tab, `fcc2e054`): ALL FOUR
  STEPS PASS — upload, Change file, re-upload the SAME PDF (file bar +
  preview reappear immediately, Run enabled), Run + Download ("Compressed
  1.04 MB → 160.5 KB (-85%).", download confirmed).
- Cosmetic note (not fixed yet): the pdf-to-png dropzone title is uppercase
  ("DROP A FILE TO PROCESS") while compress-pdf's is sentence case — the
  default DropZone label vs per-tool labels differ; a later pass should
  normalise tool labels.

## Still pending (unchanged — next in line)

- Audio waveform layout (JellykitMediaTools — main return read: DropZone +
  settings grid + Run row + audio player; no waveform display in that
  return and no Download button — check processAudio outputs first),
  no-file "VALUES panel" pattern for dev/text tools, DownloadBar /
  "Your file is ready" toast redesign.
- Schema rebuild, GTA ×6, Discord, IMG batch, PDF/MISC, final sweep —
  all in todo.md.
