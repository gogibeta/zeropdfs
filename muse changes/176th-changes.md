# Batch 176 — utils.sbs pack part 26: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 21 min (last beat 2026-12-15 21:57 IST,
batch 175), checked 22:17 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 26.

Dedupe by function against our 1310 tools: subtitle-shifter dropped
pre-deploy (subtitle-editor is already a sync shifter) and
document-outline dropped (heading-analyzer already outputs the outline);
article-outline/hashtag-set checked SAME as blog-outline-generator /
hashtag-generator. Six genuinely missing tools in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **subtitle-case-converter** — cue text only to sentence/title/upper/
  lower case, timestamps and numbering untouched.
- **text-encoding-converter** — UTF-8 / UTF-16LE / UTF-16BE /
  ISO-8859-1 / Windows-1252 byte counts, hex and base64 side by side,
  unrepresentable characters flagged.
- **secret-scanner** — report-only scan of pasted code/config for leaked
  Stripe/AWS/GitHub/OpenAI/Google/Slack keys, private-key blocks, JWTs,
  bearer tokens and password assignments, masked previews with line
  numbers (secret-scrubber removes; this reports where they are).
- **essay-outline-generator** — topic + thesis + points to a roman-
  numeral outline with evidence slots, counterargument and conclusion.
- **tint-shade-generator** — tint scale toward white and shade scale
  toward black from any hex, swatches + CSS variables.
- **writing-title-generator** — title ideas in several styles for a
  story/essay/poem/novel from a short description.

1316 tools total.

## Proof
- Build exit 0 (2845 pages, sitemap 1463), harden exit 0, bare-name 0
  for every new identifier (SubtitleCaseTool176 / TextEncodingTool176 /
  SecretScannerTool176 / EssayOutlineTool176 / TintShadeTool176 /
  WritingTitleTool176 / subtitleCase176 / encodeBytes176 /
  scanSecrets176 / hexToRgb176 / rgbToHex176) in the built chunks.
  All 6 pages in dist and sitemap.
- Deployed production ea22b502; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Converted — 3 cues to
  sentence case"; "Encoded — 26 characters, 34 bytes in UTF-8";
  "Warning — 4 possible secrets found"; "Outline ready — 3 body
  paragraphs plus intro and conclusion"; "Scale ready — 5 tints and
  5 shades of #3a95f5"; "Titles ready — 10 ideas for a lighthouse
  keeper who befriends a whale".
- Next: utils.sbs part 27 / devykit / oddsockit dedupe-build.
