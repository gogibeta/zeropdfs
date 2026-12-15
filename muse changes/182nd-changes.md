# Batch 182 — utils.sbs pack part 32: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 31 min (last beat 2026-12-16 02:16 IST,
batch 181), checked 02:47 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 32.

Dedupe by function against our 1346 tools: color-eyedropper is SAME as
image-color-picker, compare-files SAME as file-compare,
youtube-thumbnail-grabber SAME as youtube-thumbnail-downloader,
handle-generator SAME as username-generator, hashtag-set-generator
SAME as hashtag-generator, grammar-cleanup SAME as grammar-fixer — all
skipped, not duplicated. Six genuinely missing tools added in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device with a
built-in sample so they work before any upload:

- **polaroid-frame** — instant-film frame, caption + date line, five film looks, PNG.
- **instagram-story-mockup** — phone story frame with progress bars, handle and reply box, PNG.
- **ringtone-maker** — 15/30/40s phone presets, start offset, fades, volume, WAV export.
- **audio-equalizer** — low shelf 200 Hz / mid peak 1 kHz / high shelf 4 kHz, six presets, WAV export.
- **caption-generator** — 8 captions in warm/playful/short/question tones with hashtag block.
- **story-starter-generator** — 8 opening lines by genre from hero, setting and charged object.

1352 tools total.

## Proof
- Build exit 0 (sitemap 1499), harden exit 0, bare-name 0 for every new
  identifier (PolaroidFrameTool182 / InstagramStoryMockupTool182 /
  RingtoneMakerTool182 / AudioEqualizerTool182 / CaptionGeneratorTool182 /
  StoryStarterGeneratorTool182 / encodeWav182 / sampleAudio182) in the
  built DevRelTools chunk. All 6 pages in dist and sitemap. GitHub repo
  checked first via the Gogibeta helper.
- Deployed production 6eb6f202; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Polaroid ready — 1000 × 1200
  PNG with built-in sample photo, warm film look", "Mockup ready —
  Instagram Story Mockup, 900 × 1200 PNG with built-in sample artwork",
  "Ringtone ready — 12.0 seconds from the built-in sample melody",
  "Equalizer ready — Bass boost preset (low +8 dB, mid 0 dB, high +2 dB)",
  "Captions ready — 8 options in 4 tones", "Story starters ready — 8
  opening lines, mystery genre, hero Mira". Canvas previews visible on
  both canvas tools.
- Next: utils.sbs part 33 / devykit / oddsockit dedupe-build.
