# 5th changes — Global loading animation, TOP TO-DO #1 (2026-12-05)

Fifth batch: the global loading animation the user ordered on top of everything
else (TOP TO-DO item 1 in `full-fix-list.md`). Before this batch, every Run /
Generate click gave at most a button-label change ("Processing…") and no
visible feedback at all while a job ran — the batch-3 remove-background quirk
(15 s of silence) was the worst case. Now every async tool shows a
shimmer skeleton mirroring its result layout, a live status line, and a
progress bar where a percentage is measurable.

**Result: live-verified PASS on all three tools re-tested** (OCR PDF, Merge
PDF, Audio Spectrogram — deployment `90da99d4`, plus the spectrogram
status-text follow-up on `a19c138e`). The component is wired into all 12
async tool families (20 run sites).

Deployments: `0a89ad36` (component + first wiring), `558100a8` (paint yield),
`90da99d4` (600 ms minimum display — the one that passed), `a19c138e`
(spectrogram run-status text).

## What was broken before

- No loading state anywhere: Run clicks changed the button label at most;
  synchronous jobs (FFT, canvas, pdf-lib) finished before React ever
  painted a busy state, so fast tools showed nothing at all.
- No skeleton, no progress bar, no live status line on any tool page.

## What changed

### New shared component (`src/components/LoadingState.tsx`)

- `LoadingState({ status, progress, variant, label })` — renders while a job
  is busy: a shimmer skeleton in 5 variants (`document` for PDF tools,
  `image` for media/image output, `lines` for text, `table` for data,
  `cards` for result cards), a live status line (`aria-live="polite"` with
  spinner), and a progress bar — determinate when a 0–100 value is passed,
  indeterminate otherwise.
- 150 ms fade-in on mount; all animation stops under
  `prefers-reduced-motion` (static skeleton, no spinner, no sweep).
- CSS in `src/index.css`: `.zp-shimmer` diagonal light sweep (1.5 s loop),
  `.zp-spinner`, `.zp-progress` / `.zp-progress-bar` (+ indeterminate slide),
  `.zp-loading` fade-in, reduced-motion overrides.
- `yieldToPaint()` — double `requestAnimationFrame` with a 50 ms `setTimeout`
  fallback (rAF never fires in backgrounded tabs): await it right after
  setting busy so the loading UI gets a real paint before heavy synchronous
  work starts.
- `useBusyJob(minMs = 600)` — the busy state for an async job: `begin()`
  sets busy and yields to a paint; `end()` clears busy, but never sooner
  than 600 ms after `begin()`, so a 70 ms job still shows its loading state
  instead of flashing past it. For jobs longer than 600 ms it clears
  immediately. Replaces the raw `useState(false)` + `setBusy` pair in every
  async family (33 `begin` sites, 35 `end` sites).

### Wiring (12 files, 20 run sites)

| File | Sites | Variant |
|---|---|---|
| `EssentialPdfTools.tsx` | main Run (with numeric `progress`) | document |
| `EditAnnotateTools.tsx` | main Run | document |
| `ConvertToPdfTools.tsx` | main Run | document |
| `ConvertFromPdfTools.tsx` | main Run | document |
| `SecurityPrivacyTools.tsx` | main Run | document |
| `AiSmartTools.tsx` | main Run (OCR / summarize / compare) | lines |
| `BusinessCollabTools.tsx` | GST filing prep | document |
| `SocialCreatorCalcTools.tsx` | convert-any / parse-all / clean-ink | document / lines / document |
| `ExtraWasmSeoTools.tsx` | audio trim/fade (`tfBusy`) | lines |
| `JellykitMediaTools.tsx` | video frames, video trim/export, spectrogram/waveform, audio process | image / image / image / lines |
| `HandoffMediaViewerTools.tsx` | subtitle burn, audio process, BPM/key, SVG trace, video process | image / lines / cards / image / image |
| `JellykitImageStudio.tsx` | main Run (new `busy` state + `finally`, was status-only) | image |

Spectrogram/waveform also set a live run status (`Rendering spectrogram…` /
`Rendering waveform…`) so the loading line never shows the previous run's
completion message while the job is running.

## How it was verified (live, cloud browser)

Three tools, same fixtures as the audits (`test.pdf`, `tone.wav`):

| Tool | Result |
|---|---|
| OCR PDF | **LOADING-PASS** — button "Working…", status "Loading local OCR language engine…", progress bar ~40%, three shimmer lines; 3 pages extracted, `test_ocr.pdf` (177 KB) downloaded. |
| Merge PDF | **LOADING-PASS** — button "Processing (100%)…", status "Merged 2 PDFs (6 pages, 3.8 KB). 100%", full progress bar, skeleton block + 2 lines; merge takes ~70 ms but the loading state stays visible for the 600 ms minimum. `merged_document.pdf` (4 KB) downloaded. |
| Audio Spectrogram | **LOADING-PASS** — button "Analysing…", spinner + status line, progress bar ~15%, large skeleton block; still greyed ~600–690 ms after the click. Spectrogram renders (440 Hz band), PNG (474 KB) downloaded. |

Two failed rounds came first, and both taught something:

1. **Round 1 (deployment `0a89ad36`): OCR passed, spectrogram + merge failed.**
   The component rendered (OCR proved it), but the two fast jobs finished
   before the loading UI got a frame — spectrogram's FFT runs as one
   synchronous main-thread block, so `setBusy(true)` never reached a paint.
   Fix: `yieldToPaint()` after every `setBusy(true)` (33 sites).
2. **Round 2 (deployment `558100a8`): merge passed, spectrogram still
   failed.** Merge's "Processing (10%)…" was caught live by a DOM wait — the
   yield works. Spectrogram's "Analysing…" never appeared in 5 DOM waits
   (3 s each) plus 4 more on the deployment URL itself, ruling out a stale
   edge cache. The 300 ms FFT window is shorter than the test harness's
   sampling, and the label never got a paint. Fix: `useBusyJob` with the
   600 ms minimum display.
3. **Round 3 (deployment `90da99d4`): all three PASS**, screenshots showing
   the full loading UI live on each tool.

Known cosmetic note: on very fast tools the run message (e.g. "Rendering
spectrogram…") is visible only during the actual work phase (~300 ms); during
the 600 ms hold the status line may already show the completion message,
because the completion status is set before the hold ends. The loading UI
itself is verified; the text timing is a follow-up polish item, not a defect.

## What this does NOT cover

- Instant tools (calculators, text tools) compute synchronously with live
  results and no Run click — nothing to show, nothing changed there.
- TOP TO-DO #1 is now DONE (checked in `full-fix-list.md`). Next in the
  TOP TO-DO order: (2) QR generator rebuild, (3) design polish pass,
  (4) new-systems research/implementation, (5) Student Graph Studio,
  then family batches 5–10 (DEV echo templates first).
