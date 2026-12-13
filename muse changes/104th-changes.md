# Batch 104 — DevyKit pack: 6 new tools + Business SEO profile fix (2026-12-13)

Watchdog resume: heartbeat stale 24 min (last beat 21:23 IST, batch 103),
no browser task or subagent running. SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89); URL-to-PDF
CORS-blocked. Resumed the 8-site competitor program at devykit.site
(247 pages downloaded) plus the meetup-agenda SEO follow-up.

Dedupe by function against our 902 tools: most devykit slug-misses are
SAME under another name (cron-parser = cron-expression-parser,
curl-to-fetch = curl-to-code, nato-phonetic = text-to-nato-alphabet,
glassmorphism/shadow/http-status/user-agent/ohms-law/break-even/
freelance-rate/color-blindness/typing-test all covered). Six genuinely
missing tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **caesar-cipher** — encode/decode any shift 1–25 (rot13 only covered
  shift 13), all 25 decode candidates listed and tappable to crack an
  unknown shift, case preserved, non-letters untouched.
- **cubic-bezier** — CSS easing editor: 8 presets (ease, linear,
  ease-in/out, snappy, back-out, anticipate…), x/y sliders, SVG curve
  with control handles, live motion preview, copy `cubic-bezier()` or
  full transition CSS.
- **invisible-characters** — finds 50+ hidden characters (zero-width
  space/joiner, BOM, soft hyphen, bidi controls, exotic spaces), table
  of code points with counts, cleaned copy/download, option to keep
  non-breaking spaces.
- **remove-accents** — strips diacritics via NFD decomposition plus a
  specials map for letters that do not decompose (ß→ss, æ→ae, ø→o,
  ł→l, þ→th…), with a changed-character count.
- **word-frequency** — ranked word counts with share %, bars, optional
  stop-word removal and minimum length, copy/download CSV.
- **screen-ppi** — PPI, dot pitch, physical size (in/cm), aspect
  ratio and megapixels from resolution + diagonal, with 7 presets
  (27" 4K, 24" 1080p, laptops, phone, tablet, 65" TV).

908 tools total.

SEO fix: every `Business & Collab` tool was classified into the
`qr-business` profile, so meetup-agenda-builder (and conference badges,
ICS invites, whiteboard, etc.) carried a generic QR-code article.
Added a `business-collab` profile (agendas, attendees, iCalendar
RFC 5545, print sizing) and routed only actual QR/payment slugs to
`qr-business`. Companion list swapped invoice-generator → talk-timer
so no QR mention remains on the meetup page.

## Proof
- Build exit 0 (2024 pages, sitemap 1054), harden exit 0, bare-name 0
  for CaesarTool / BezierTool / InvisibleTool / AccentsTool /
  WordFreqTool / PpiTool / caesarShift / stripAccents / gcdNum in
  DevRelTools.DkRzBNWv.js. Meetup dist HTML: 0 "qr" matches.
- Deployed production 4b0144fd, then 1479b353 after the companion
  swap; all 7 URLs 200 with cache-busting, live chunk matches.
- Cloud browser live PASS: caesar default decodes to "The quick brown
  fox jumps over the lazy dog." with Shift 13 candidate listed;
  cubic-bezier presets + Back-out click changed CSS to
  cubic-bezier(0.34, 1.56, 0.64, 1); invisible-characters found 5
  hidden characters incl. U+200B with cleaned text; remove-accents
  output Cafe/Lodz/Strasse in plain ASCII; word-frequency "20 words
  counted, 13 unique — most frequent: the (4×)" (first check expected
  5 — my count was wrong, tool was right); screen-ppi 163.2 PPI at
  27" 4K and 91.8 PPI after the 24" 1080p preset; meetup article now
  agenda/attendee/calendar copy with no QR mention. Note: some quoted
  strings in the first browser report differed from shipped copy, so
  only values matching the deployed code are recorded here.
