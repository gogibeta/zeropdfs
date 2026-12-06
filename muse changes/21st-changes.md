# 21st changes — UI overhaul part 5: audio tools two-column shell + visible Download

Design source: backbencher audio-trimmer (ORIGINAL card + left SETTINGS +
right RESULT card with its own Play, stat tiles and a solid blue full-width
Download — see `~/workspace/zeropdfs-audit/backbencher-design-study.md`).
Our trimmer has no visual waveform in the processing return (the waveform
render lives in the separate audio-waveform tool), so the shell is adapted:
the RESULT card holds the audio player + a Ready badge instead of a
waveform.

## Audio tools (`src/tools/JellykitMediaTools.tsx`)

- **Main return** (audio-trimmer, audio-speed, audio-tempo, audio-pitch,
  normalize-audio, remove-silence, audio-converter, audio-joiner):
  - File bar after the DropZone (name + size + "✕ Change file", clears
    via `onSelectAudio([])`).
  - Two-column grid: left ~320px SETTINGS panel (the slider/select
    controls stacked vertically — Trim Start/End appear once a file
    loads, since they need the duration — plus the Auto Peak Normalize
    checkbox) with an EXPORT section below (full-width blue Process
    button, status/error, full-width blue Download when a result
    exists); right RESULT card ("Result" eyebrow + Ready badge, the
    `<audio>` player when processed, empty-state message before that,
    LoadingState while busy).
  - **New: a visible Download button.** The tools already auto-downloaded
    on completion, but the result had no button — only the player. New
    `outAudBlob` state is set alongside `outAudUrl` in both processAudio
    branches (MP3/WAV, same filenames as the auto-download) and cleared
    on a new upload; the Download button calls `downloadBlob` with it.
  - Removed the redundant audio-joiner `<ol>` file list (the file bar
    already lists the files in join order).
- **Viz return** (audio-waveform, audio-spectrogram): file bar after the
  DropZone; the Render button is now full-width blue inside a white
  strip; the rendered image sits in a white RESULT card with a full-width
  blue "Download PNG" button (was a small secondary link).
- **Inspector return** (audio-inspector): file bar after the DropZone;
  the metadata card is now white (was light grey).

## Live verification (deployment `eaffc348`, 2026-12-06 19:06–19:07 IST)

- Audio Trimmer PASS 3/3 (tone.wav, 430.7 KB, 5.0s, 48000 Hz, 1 ch):
  file bar ("tone.wav (430.7 KB)" + Change file); two columns (left
  SETTINGS ~320px with Trim Start 0.0s / Trim End 5.0s / Speed 1× /
  Gain 100% / Fade In 0s / Fade Out 0s + Auto Peak Normalize, EXPORT
  with full-width blue "Process & Export WAV"; right RESULT with the
  empty-state message); Process PASS ("Exported 5.00s (48000 Hz, 1 ch)
  → 468.8 KB WAV."), player with Ready badge, full-width blue "Download
  tone_audio-trimmer.wav", download confirmed (toast).
- Audio Waveform PASS: file bar, full-width blue "Render Waveform",
  waveform rendered in a white result card ("Waveform rendered (5.0s,
  min/max peaks per pixel column)."), blue "Download PNG", file
  downloads (captured `tone_audio-waveform.png`, 5,477 B). Note: this
  page shows no "Your file is ready" toast on the PNG click — it is a
  plain anchor download, so the toast system never sees it. The file
  itself downloads fine; unifying this is part of the DownloadBar
  redesign.
- No layout breakage on either page.

## Still pending (unchanged — next in line)

- No-file "VALUES panel" pattern for dev/text tools (e.g. color picker,
  QR/barcode/favicon early returns in JellykitImageStudio), DownloadBar /
  "Your file is ready" toast redesign (incl. the anchor-download toast
  gap above).
- Schema rebuild, GTA ×6, Discord, IMG batch, PDF/MISC, final sweep —
  all in todo.md.
