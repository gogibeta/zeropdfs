# Batch 4 plan — 83-tool failures (AV + Convert to PDF) + systemic AV fixes

User approved 2026-12-05 10:29 IST ("fix all of them"); expanded 10:31 to fix ALL
audit findings; re-confirmed 11:38 ("fix as many as you can fully fix" + re-test
every fixed tool live). Batch 4 = the 83-tool failures first (most user-visible),
then one batch per family. Each batch: code -> build -> push -> deploy -> LIVE
re-test -> muse changes/Nth-changes.md + README + audit report + your-audit.md.

## Batch 4 fix list (from live-test-2026-12-05-av-topdf.md)

### Convert to PDF (C1/C2)
1. tiff-to-pdf FAIL — browser cannot decode TIFF. Fix: real TIFF decoder
   (UTIF.js or tiff.js via CDN lazy import) in ConvertToPdfTools IMAGE_SLUGS path.
2. gif-to-pdf PARTIAL — animated GIF treated as one still; promise is per-frame
   pages. Fix: decode GIF frames (gifuct-js or omggif) -> one PDF page per frame.
3. epub-to-pdf + cbz-to-pdf PARTIAL — convert but NO Download button. Fix: route
   through downloadBlob broadcast / DownloadBar (batch-1 mechanism).
4. DOCX/XLSX/PPTX/EPUB outputs ~1-2 KB plain-text extraction, not faithful layout.
   Fix: improve fidelity (keep images/tables where the parser supports it; at
   minimum embed extracted images).

### Audio & Video (A1-A5)
5. audio-joiner FAIL — single-file input. Fix: multi-file input + concat decoded
   buffers in order.
6. audio-pitch FAIL — no pitch control. Fix: real pitch shift (phase vocoder via
   SoundTouchJS or OfflineAudioContext playbackRate + preserves? — research best:
   SoundTouchJS pitch without tempo change) + semitone slider.
7. audio-spectrogram FAIL — no spectrogram rendered. Fix: FFT (AnalyserNode /
   manual FFT on decoded buffer) -> canvas spectrogram image + download.
8. audio-waveform FAIL — no waveform drawn. Fix: min/max peaks per pixel column
   -> canvas waveform + download.
9. gif-to-mp4 / webp-to-gif / gif-compressor FAIL (hang) — `runVideo` awaits
   onloadedmetadata with no onerror/timeout; image inputs never fire it. Fix:
   reject non-video inputs with a named error + timeout; route GIF/WebP through
   the image path (gif.js / gifuct-js) instead of <video>.
10. mp4-to-mp3 / video-to-mp3 / m4a-to-mp3 PARTIAL — output WAV, not MP3 (ffmpeg
    libmp3lame path fails silently -> WAV fallback). Fix: find why getLazyFFmpeg
    fails in the test env (likely @ffmpeg/core load); if unfixable in-browser,
    bundle lamejs as the MP3 encoder fallback and label output honestly.
11. audio-converter PARTIAL — WAV only, no MP3 option. Same fix as (10).
12. audio-inspector PARTIAL — reports 48000 Hz (AudioContext rate) not the file's
    true rate; no bit depth/bitrate. Fix: read sampleRate from the decoded
    AudioBuffer's source (decode with the file's own rate — use `new
    AudioContext({sampleRate})`? No: decode via `decodeAudioData` on a context
    created at the file's rate is unreliable; parse WAV header directly for
    WAV, and use `audioBuffer.sampleRate` only as fallback; show bit depth from
    header where available).
13. audio-tempo PARTIAL — Speed slider shifts pitch too. Fix: pitch-preserving
    tempo (SoundTouchJS) or label honestly as speed (pitch shifts).
14. video-compress / compress-video-for-discord/email PARTIAL — output LARGER
    than input (fixed 2.5 Mbps / 900 kbps MediaRecorder bitrate). Fix: bitrate
    derived from input (target ~50-70% of source bitrate, capped), quality
    selector, and show before/after sizes.
15. video-crop PARTIAL — no crop controls. Fix: crop region UI (x/y/w/h + presets).
16. video-frames / video-thumbnails PARTIAL — single frame only. Fix: interval
    capture (every N seconds) -> grid/ZIP download.
17. video-inspector PARTIAL — no codec/fps/bitrate. Fix: read from
    video element + MediaSource metadata where available; show what exists.
18. audio-trim-fade PARTIAL — auto-exports full file, no trim/fade controls.
    Fix: trim start/end inputs + fade in/out seconds, applied in the sample loop.
19. video-speed PARTIAL — status says "5.0s" for 2.5s output. Fix: status uses
    output duration.
20. teleprompter-online PARTIAL — no play/scroll/speed. Fix: play/pause, scroll
    speed, font size (exists), mirror mode.
21. subtitle-translator PARTIAL — no translation at all. Fix: real translation —
    bring-your-own-key (Google Translate / DeepL free endpoint?) or offline
    dictionary is unrealistic; minimum honest fix: LibreTranslate public
    instance call with clear labelling, else mark UNPROVEN/needs key. Decide
    during implementation; do NOT fake it.
22. video-joiner + add-audio-to-video PARTIAL — complete but NO Download button.
    Fix: DownloadBar broadcast + inline button. add-audio-to-video: runVideo
    never mixes the audio track — fix to actually mux (MediaRecorder with
    combined audio+video streams, or ffmpeg).
23. vocal-remover — needs stereo fixture to verify; bpm-detector / mp3-to-midi —
    key estimate is fake (energy-indexed list). Fix: honest labelling ("key
    estimate unavailable" or real Krumhansl-Schmuckler); verify BPM on a real
    beat fixture.
24. frequency-sweep PARTIAL — fixed-frequency tone player despite code ramping.
    Fix: expose start/end freq + duration in UI.
25. normalize-audio PARTIAL — no LUFS target. Fix: LUFS target selector
    (-14/-16/-23) + peak-only mode label.
26. remove-silence PARTIAL — no threshold control. Fix: threshold dB slider +
    min-silence duration.

## Shared/systemic in batch 4
- Download buttons across the A5 ffmpeg/MediaRecorder family (dlBlob direct call
  bypasses the DownloadBar broadcast — wire through downloadBlob).
- Sample-rate reporting fixed everywhere the generic audio branch renders it.
- CaptionOverlay wiring (visual tools in this batch: video-frames/thumbnails,
  spectrogram/waveform image exports, gif outputs).

## Re-test plan (after deploy)
- Same 83 tools, same fixtures (tone.wav, tone2.wav, tone.mp3, tone.m4a, clip.mp4,
  clip2.mp4, anim.gif, photo.webp/.tiff/.bmp/.jfif, doc.docx, sheet.xlsx,
  deck.pptx, page.html, drawing.svg, subs.srt/vtt, book.epub, comic.cbz).
- Need NEW fixtures before re-test: stereo WAV (for vocal-remover), a beat WAV
  (for bpm-detector), a real-speech sample (audio-to-pdf / TTS still UNPROVEN
  in cloud browser — re-test on the user's phone if needed).
- Record results in live-test-2026-12-05-av-topdf.md (re-test section) +
  your-audit.md update log + 4th-changes.md.

## Later batches (in order)
- Batch 5 (DONE 2026-12-05 18:41 IST, watchdog run): global loading animation
  (TOP TO-DO #1) — `muse changes/5th-changes.md`, deployments up to `a19c138e`.
  Live-verified PASS 3/3. This renumbers the batches below by one.
- Batch 6: DEV echo templates (real encrypt/decrypt, csv-to-sql, json-to-sql,
  xml formatter/validator, semver, subnet, unicode, utm-builder, totp, bcrypt
  $2b$, math-evaluator, eta-calculator, yaml-viewer, list-converter, cron
  parsers, xml-to-json, json-to-xml, graphql-formatter, openapi-inspector,
  email-signature-builder, aes-256-gcm-vault decrypt, phone-parser,
  ascii-text-drawer figlet, yaml-to-toml) + Download buttons across DEV.
  (Was "Batch 5" in the original plan; renumbered because the loading
  animation shipped first as batch 5. Changelog: `6th-changes.md`.)
  IN PROGRESS in the main chat — code + deploy done (deployment `57919559`),
  live re-tests running.
- Batch 7: CALC generic templates + ignored fields + empty-field-counts-as-0.
- Batch 8: DESIGN (4-widget problem) + TEXT echo tools + line-break-formatter.
- Batch 9: IMG missing named features + GIF cluster + SVG/TIFF/AVIF decoders.
- Batch 10: PDF family (pdf-to-pdfa real PDF/A, pdf-redact redact-all,
  pdf-delete-blank, pdf-extract-odd-even, pdf-fonts/dimensions/version/word-counter,
  compress-to-* floor, flip-pdf bloat, pdf-booklet imposition).
- Batch 11: MISC/Business (GST-invoice engine split into real document types,
  mermaid/KaTeX rendering, ics fields, geojson Point, solar/EV maths, etc.)
  + competitor gaps (deskew, grayscale, pdf-bookmarks editor, pdf-forms creator,
  split-down-the-middle, rename-pdf, batch multi-file ops, fix-blurry-pdf,
  merge-front-and-back-scans, scientific-calculator-pro).
- Batch 12: CaptionOverlay wiring across all remaining visual tools + final
  full re-test sweep of every fixed tool.
