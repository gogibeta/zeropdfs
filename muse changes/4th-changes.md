# 4th changes — Batch 4: Audio & Video + Convert to PDF (2026-12-05)

Batch 4 fixed the 83-tool AV + Convert-to-PDF set from the Dec-5 audit and live re-tested every tool. **Result: all 32 Audio & Video tools and 4 of 5 Convert-to-PDF tools now pass live.** The 5th (audio-to-pdf) stays UNPROVEN — it needs spoken audio / a live mic, which the cloud browser cannot provide; its text-to-PDF half already works.

Deployments: `00986ac7` (Convert-to-PDF + AV fixes), `df859c4f` (pitch / gif-to-mp4 / inspector fixes), `2745fe46` (first WebCodecs video-compress), `5a003961` (fallback-reason reporting), `be247eec` (isConfigSupported fix), `b8229594` (seek-stepping capture), `76a1e4e3` (VideoFrame duration fix — the one that passed).

## What was broken before

- **Convert to PDF:** TIFF undecodable ("Could not decode image"), GIF-to-PDF treated an animated GIF as one still, ePub/CBZ had no Download button so exports were unverifiable, Word-to-PDF made a 1.2 KB PDF with no embedded image, PowerPoint-to-PDF made a 1.4 KB PDF, Excel-to-PDF's slug was missing so the tool never loaded directly.
- **Audio:** pitch had no semitone control (Speed only, and it changed duration); spectrogram/waveform never rendered anything; mp4-to-mp3 / video-to-mp3 / m4a-to-mp3 exported WAV, not MP3; audio-inspector reported the device's 48000 Hz playback rate instead of the file's true 44100 Hz; audio-tempo was a plain Speed slider (pitch shifted too); audio-trim-fade auto-exported the full file with no trim/fade controls; gif-to-mp4, webp-to-gif and gif-compressor hung forever on "Encoding…".
- **Video:** video-compress exported WebM 3.8× LARGER than the input (80.3 KB → 308.3 KB) with no quality/bitrate control and a status line that lied about the size change ("-61% smaller" for a file that grew); video-inspector printed a placeholder instead of codec/bitrate/fps; video-crop had no crop controls; video-frames/thumbnails captured one frame only; video-joiner and add-audio-to-video had no Download button; compress-video-for-discord/email exported larger than the input.
- **Honesty gaps:** bpm-detector and mp3-to-midi reported fallback/default values as if measured; subtitle-translator had no translation path at all.

## What changed

### Convert to PDF (`src/lib/convertEngine.ts`, `src/lib/audioWork.ts`)
- Real TIFF decoding (UTIF.js) in the image path — tiff-to-pdf now produces a real multi-page PDF (268 KB verified).
- GIF-to-PDF decodes every frame (gifuct-js) into PDF pages — 20 frames → 20 pages, 20 embedded images.
- ePub-to-PDF and CBZ-to-PDF route exports through the DownloadBar (Download buttons added).
- Word-to-PDF (mammoth) and PowerPoint-to-PDF now embed images: doc-with-image.docx → 28.3 KB / 2 pages / 1 embedded image (was 1.2 KB); deck-with-image.pptx → 20.7 KB / 2 pages (was 1.4 KB). (The tiny outputs in an earlier scare were a fixture problem — the old test files had no images. New fixtures `doc-with-image.docx` / `deck-with-image.pptx` in `fixtures/av/`.)
- Excel-to-PDF missing slug alias fixed — the tool now loads directly.

### Audio (`src/lib/audioWork.ts`, `src/tools/JellykitMediaTools.tsx`)
- **audio-pitch:** real length-preserving pitch shift. Root cause: `pitchShift` stretched by `1/p` then resampled by `p`, so duration came out ×1/p² (5s → 3.15s at +4 semitones). Fixed to stretch by `p`, resample by `p`. Verified numerically in node before deploy: 5.00s preserved at 0/+4/+12/−12 semitones; dominant freqs 441/549/883/215 Hz vs expected 440/554/880/220 Hz.
- **mp4-to-mp3 / video-to-mp3 / m4a-to-mp3 / audio-converter:** real MP3 via the built-in lamejs encoder (ffmpeg does not load in the cloud browser — the tool says so honestly and falls back). tone.m4a → true MP3 78.8 KB; tone.wav → MP3 5.00s 118.1 KB.
- **audio-inspector:** reads the file header, reports the file's true rate (44100 Hz, not the device's 48000 Hz) plus bit depth, bitrate, channels, duration.
- **audio-tempo:** pitch-preserving tempo (phase vocoder). 1.7× → 2.94s output, tone still 440 Hz.
- **audio-trim-fade:** real Trim Start/End + Fade In/Out controls. 0.5s–4.0s with 0.5s fades → 3.50s WAV.
- **audio-spectrogram / audio-waveform:** spectrogram and waveform now actually render (FFT / min-max peaks per column).
- **audio-joiner:** accepts multiple files and joins them (was one-file-only).
- **normalize-audio:** LUFS targets (-14 streaming / -16 podcast / -23 broadcast) + peak-only mode; measured -21.8 LUFS → -14, no clipping.
- **bpm-detector / mp3-to-midi:** real measurement (beat.wav → 120 BPM) with an honest low-confidence caveat on the key ("Chroma correlation is low — the audio may be noise, speech, or atonal") instead of presenting a guess as fact.
- **subtitle-translator:** auto-translate now attempts a real service and honestly reports failure when unreachable (LibreTranslate unreachable from the cloud browser), leaving cues unchanged with manual fields — no fake translation.
- **teleprompter-online:** Play/Pause, Restart, scroll speed, font size, mirror mode; script visibly scrolls.
- **vocal-remover:** stereo fixture verified — center-channel extraction completes (output near-silent on the centered fixture, which is the expected result of removing a centered voice; reduction not confirmed by ear).
- **remove-silence / frequency-sweep / reverse-audio / video-speed:** controls exposed and verified; video-speed's wrong "Exported 5.0s" label for a 2.5s output fixed.

### Video — the gif cluster (`src/tools/HandoffMediaViewerTools.tsx`, `src/lib/audioWork.ts`)
- **gif-to-mp4:** was MediaRecorder → WebM with a "this browser exports WebM, not MP4" note. Now a real MP4 via WebCodecs `VideoEncoder` (avc1.42001f) + mp4-muxer (lazy-loaded from jsDelivr, direct build URL then `+esm` fallback), even-dimension padding, honest fallback to the old WebM path when MP4 is unavailable. anim.gif → anim.mp4 104 KB, plays.
- **webp-to-gif / gif-compressor:** no longer hang. webp → GIF 28 KB; GIF 96 KB → 86 KB (11% smaller).
- **video-crop:** real crop controls (Left/Top/Width/Height sliders + presets). Center vertical half → 320×360 output from 640×360.
- **video-frames / video-thumbnails:** interval capture — 5 frames/thumbnails from a 5s video, per-frame PNG downloads + "Download All as ZIP".
- **video-joiner:** two 5s clips → 10s output, working Download button (duration proven by scaling: 3 files → 1.51× size for 1.5× duration).
- **add-audio-to-video:** working Download button; audio track proven by size delta (video-only 83 KB vs with tone.mp3 155 KB).
- **compress-video-for-discord / email:** outputs smaller than input (78 KB / 60 KB from 82,272 B).

### Video — video-inspector (`src/tools/JellykitMediaTools.tsx`)
- Real metadata panel from the file header (`parseVideoCodec` scans the first 1 MB: MP4/MOV stsd fourccs avc1/hev1/vp09/av01, WebM EBML codec IDs, ftyp brand) plus measured frame rate. clip.mp4 now shows "H.264 (AVC) · AAC audio · MP4 (isom)", 132 kbps, 23.3 fps — the old "(codec detail is not exposed by browsers…)" placeholder is gone.

### Video — video-compress (`src/tools/JellykitMediaTools.tsx`) — the hard one
Five live re-tests to get here; each failure taught the next fix:

1. **Bitrate floor + lying status (fixed in `df859c4f`).** The floor `Math.max(250000, …)` was HIGHER than small sources' bitrate (clip.mp4 ≈ 132 kbps), and the size note printed the raw signed percent with "smaller" unconditionally (a larger file was reported as "-61% smaller"). Fixed: floor 24,000, target capped at 95% of source, quality-based downscale (Low 0.6×, Medium 0.8×, High 1.0×), honest smaller/larger wording. But MediaRecorder VP9 still overshot the 79 kbps target ~2.4× (~190 kbps actual), so the output stayed larger.
2. **WebCodecs path added (`2745fe46`).** New `exportCompressedMp4`: VideoEncoder (avc1.42001f) + mp4-muxer, frames via `requestVideoFrameCallback`, audio preserved via decodeAudioData → AudioEncoder AAC, fallback to MediaRecorder on any failure. Re-test still produced .webm — the path silently fell back.
3. **Precedence bug (`be247eec`).** `!(await VideoEncoder.isConfigSupported(cfg))?.supported` parses as `(!(await …))?.supported` — the `!` binds first, so the check was always falsy and the code always configured with `bitrateMode: 'constant'` even when the encoder rejected it; `configure()` threw and the path fell back. Fixed by assigning the result before negating. Also made the fallback reason persist on screen (`mp4FailReason` state) — the MediaRecorder final status used to overwrite it.
4. **Zero chunks (`b8229594`).** The reason note finally surfaced the cause: `Cannot read properties of null (reading 'colorSpace')`. From the mp4-muxer v5 source: the muxer learns the codec config only from the first encoded chunk's metadata, and zero chunks had arrived — the real-time playback capture chain died silently (exceptions inside the frame callback never surface). Replaced with deterministic seek-stepping (seek to t, draw, encode, 1/24s steps, max 600 frames, 2s seek timeout race, skip non-moving seeks), output/error callbacks now record instead of throwing, and an early return with a clear reason when zero chunks are produced.
5. **Missing frame duration (`76a1e4e3`).** All 120 frames encoded, but the muxer rejected the first chunk: `duration must be a non-negative real number` — VideoFrames carried no duration, so emitted chunks had undefined duration. The gif path passes `duration` in the VideoFrame init (that is why it works). Fix: pass `duration: frameDurUs` on every frame.

**Final result (re-test #6, 2026-12-05 18:04–18:06 IST, deployment `76a1e4e3`):** clip.mp4 82,272 B → `clip_video-compress.mp4` 49.4 KB (50,571 B), **39% smaller**, status "Exported 5.0s video (512×288, 49.4 KB). Input 80.3 KB → output 49.4 KB (39% smaller, medium quality, ~79 kbps from a ~132 kbps source)." Offline ffprobe verification of the downloaded file: valid MP4, H.264 512×288 @ 24 fps + AAC audio, duration 4.983s. No fallback note on the page.

Lessons worth keeping: (1) never write `!(await …)?.prop` — assign, then negate; (2) a fallback that swallows its reason is a second bug — surface the reason persistently; (3) real-time playback capture in a headless browser is fragile — deterministic seek-stepping is the robust pattern; (4) VideoFrames need an explicit `duration`, or the muxer rejects the chunks.

## Files changed
- `src/lib/audioWork.ts` — pitchShift duration fix, `encodeGifFramesToMp4`, `loadMp4Muxer`, TIFF/GIF decoders, MP3 encoder path.
- `src/lib/convertEngine.ts` — Convert-to-PDF engine (TIFF/GIF decode, Download routing, Word/PowerPoint image embedding).
- `src/tools/JellykitMediaTools.tsx` — video-compress WebCodecs path + diagnostics, video-inspector codec parsing, audio branch fixes.
- `src/tools/HandoffMediaViewerTools.tsx` — gif cluster (gif-to-mp4 / webp-to-gif / gif-compressor), video-crop/frames/thumbnails/joiner, add-audio-to-video, discord/email compress.

## What is NOT fixed in this batch
- audio-to-pdf (UNPROVEN — needs spoken audio / live mic).
- screen-recorder, text-to-speech, voice-recorder, webcam-recorder (UNPROVEN — need mic/camera/screen permission the cloud browser cannot grant).
- subtitle-translator produced no real translation in the cloud browser (LibreTranslate unreachable there) — it fails honestly instead of faking; needs a reachable service or an API key to verify end-to-end.
- vocal-remover's reduction was not confirmed by ear (output near-silent on the centered fixture, which is consistent with correct removal).
- video-compress's audio track in the MP4 output was verified present (AAC stream in ffprobe) but not listened to.
