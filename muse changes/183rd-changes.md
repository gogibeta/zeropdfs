# Batch 183 — utils.sbs pack part 33: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 32 min (last beat 2026-12-16 03:00 IST,
batch 182), checked 03:32 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 33.

Dedupe by function against our 1352 tools: excel-viewer is SAME as
xlsx-viewer, pdf-form-fields SAME as fill-pdf-form, document-outline
SAME as heading-analyzer, shorten-text SAME as shorten-content,
article-outline-generator SAME as blog-outline-generator,
social-text-cleaner SAME as text-cleaner — all skipped, not duplicated.
Six genuinely missing tools added in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device with a built-in sample:

- **twitter-card-generator** — Twitter/X card meta tags with live preview and length checks.
- **team-picker** — balanced teams via shuffled snake-style deal, reshuffle/copy/download.
- **fake-name-generator** — one full fictional identity, reserved example email + 555 phone.
- **vintage-photo** — fade/grain/vignette/warmth film look, decade presets, PNG export.
- **unicode-lookup** — search by name, group or code point, HTML entity + JS escape.
- **youtube-title-generator** — 10 title options in curiosity/how-to/list styles with counts.

1358 tools total.

## Proof
- Build exit 0 (2929 pages, sitemap 1505), harden exit 0, bare-name 0 for
  every new identifier (TwitterCardGeneratorTool183 / TeamPickerTool183 /
  FakeNameGeneratorTool183 / VintagePhotoTool183 / UnicodeLookupTool183 /
  YoutubeTitleGeneratorTool183 / seededShuffle183 / pick183) in the built
  DevRelTools chunk. All 6 pages in dist and sitemap. GitHub repo checked
  first via the Gogibeta helper.
- Deployed production b351ca95; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Twitter card ready —
  summary_large_image card, title 45 characters, description 79
  characters, 7 meta tags", "Teams ready — 12 players split into 3 teams
  (4 / 4 / 4)", "Fake identity ready — Priya Muller, Nurse, Lakeview
  (fictional test data)", "Vintage photo ready — 1960s faded colour on
  the built-in sample photo, 1000 × 750 PNG" (canvas visible), "Unicode
  lookup ready — 6 matches for "star"", "YouTube titles ready — 10
  options for "I tried waking up at 5 AM for 30 days", longest 57
  characters".
- Next: utils.sbs part 34 / devykit / oddsockit dedupe-build.
