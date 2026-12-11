# 50th Changes — Webfonts, Self-Hosted, for the 6 New Indic/Urdu Scripts (2026-12-11)

Follow-up from batch 48: Bangla, Urdu, Tamil, Telugu, Kannada and Malayalam rendered
as tofu boxes in the cloud browser because the site shipped no webfont for those
scripts. The watchdog's 23:17 IST run flagged this as the top todo item, blocked on
the user's decision. The user chose **self-hosted** (23:29 IST) over CDN.

## What was added

- **Font files — `public/fonts/` (6 files, 701 KB total).** Google's own per-script
  woff2 subsets, downloaded from fonts.gstatic.com (Noto Sans Bengali, Noto Nastaliq
  Urdu, Noto Sans Tamil, Noto Sans Telugu, Noto Sans Kannada, Noto Sans Malayalam).
  Only the script subsets were downloaded — the Latin subsets are already covered by
  Poppins/Inter. Each subset is a variable-weight file: Google serves the same bytes
  for 400 and 700, so one file per script covers both weights (verified: the 400 and
  700 downloads were byte-identical, so the duplicates were deleted).
- **CSS — `src/index.css`.** 12 `@font-face` rules (6 families × 400/700) with
  `font-display: swap` and Google's own `unicode-range` per subset, so the browser
  downloads a font only when the page contains characters in that script. The base
  stacks (html + h1/h2/.font-display) now list all six Indic families after Inter,
  so per-glyph fallback covers the English homepage's language selector too. Each
  locale page also gets its own script font first
  (`html[lang="bn"]`, `ta`, `te`, `kn`, `ml`, `ur`), and Urdu gets `line-height: 1.9`
  — Nastaliq's tall ascenders/descenders clip at normal line-height.
- **Service worker — `scripts/gen-seo-assets.mjs`.** `/fonts/` added to the runtime
  cache-first rule (next to `/_astro/` and fonts.gstatic.com), so the fonts work
  offline after first load. (Generator edited, not `public/sw.js`.)
- **Deploy script fix — `cf_pages.py` (connector helper, not repo).** The first
  deploy of this batch crashed: the script UTF-8-decodes every file, and woff2 is
  binary (`UnicodeDecodeError: byte 0xa5`). The official Upload Asset API takes a
  `base64: true` flag for binary values — Cloudflare decodes on receipt. The script
  now tries the UTF-8 path first and falls back to base64 + flag on
  `UnicodeDecodeError`. (Sending base64 WITHOUT the flag is the old bug — it gets
  stored literally; that's why the AGENTS.md lesson said never base64. `.wasm`
  files are still skipped — served from the jsDelivr CDN by design.)

## Proof

- **Local CDP (built dist, headless Chromium): 6/6 PASS.** Every locale page's H1
  rendered in its native script; `document.fonts.check` true for each script; both
  weights `loaded`; the woff2 was actually fetched with the exact file size; the
  H1's computed font-family starts with the right Noto font per lang
  (e.g. /bn/ → `"Noto Sans Bengali", Poppins, Inter, ...`); 0 JS errors.
  (First run failed 6/6 — the local test server had died after the earlier VM
  restart; restarted it and re-ran. The `check=true` on the dead-server run was
  meaningless — the fetch assertion is the real signal.)
- **Deploy `0bbf0f4d` live on zeropdf.cv.** All 6 woff2 files served **byte-identical**
  to the local files (sha256 match, `wOF2` magic intact) — the base64-flag upload
  works. All 6 locale routes 200 on the deployment and `zeropdf.cv/bn/` 200.
- **Cloud-browser live check (23:37–23:40 IST): 6/6 headings verified.** All six
  H1s matched the known localized strings character-for-character and rendered as
  real readable letters — no tofu boxes. (The worker could not read the H1's
  computed font-family — DevTools wouldn't open in that browser — but that was
  already established by the local CDP run against the identical CSS, so no user
  takeover was needed.)
- Screenshot-editor GitHub re-check before deploy: ZeroImageStudio.tsx unchanged
  (111917 bytes, sha 59c2e00f94…).

## Notes

- Tool/category card titles stay English on the locale hubs — by design. Tool names
  were never translated in any of the 26 locales (translating 880 tool names × 26
  locales is a separate item, not this batch). `/bn/tools/` 404s — no localized
  tools index exists; pre-existing, unchanged.
- Build exit 0, 1866 pages, harden 0 leaks. Site still 880 tools, 26 locales.
  Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — webfonts, outside the
  counted region).

## Files

- `public/fonts/noto-sans-bengali-bengali.woff2` (107,720 bytes)
- `public/fonts/noto-nastaliq-urdu-arabic.woff2` (239,060 bytes)
- `public/fonts/noto-sans-tamil-tamil.woff2` (50,468 bytes)
- `public/fonts/noto-sans-telugu-telugu.woff2` (123,972 bytes)
- `public/fonts/noto-sans-kannada-kannada.woff2` (90,796 bytes)
- `public/fonts/noto-sans-malayalam-malayalam.woff2` (89,468 bytes)
- `src/index.css` (12 @font-face rules + extended stacks + lang primaries)
- `scripts/gen-seo-assets.mjs` (`/fonts/` in the SW runtime cache rule)
- `~/workspace/zeropdfs-audit/webfonts/` (fonts.css from Google, manifest.json, fontface.css)
