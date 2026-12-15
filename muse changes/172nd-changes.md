# Batch 172 — utils.sbs pack part 22: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 20+ min (last beat 2026-12-15 19:12 IST,
batch 171), checked 19:32 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 22.

Dedupe by function against our 1286 tools: reverse-text reverses
characters and reverse-lines reverses line order, neither reverses word
order; random-picker picks from a list, it does not answer yes/no with a
best-of tally; youtube-timestamp-chapters formats chapter lists, it does
not build a start-at link; thread-splitter is for social posts, not
arbitrary text chunks; shuffle-lines shuffles lines, not the words or
characters inside a text; schema-jsonld-generator covers
WebApplication/Article/Organization, not FAQPage. Six genuinely missing
tools in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **reverse-words** — reverse word order per line or across the whole
  text, punctuation stays with its word.
- **random-yes-no** — seeded yes/no flips, best-of tally, tie possible on
  even flip counts.
- **youtube-timestamp-link** — watch/shorts/live/embed/youtu.be link or
  raw ID plus mm:ss time to share, watch and embed start-at links.
- **split-text** — numbered parts by words, characters or lines, word
  and line splits never cut mid-unit.
- **text-randomizer** — seeded shuffle of words or characters, every
  unit kept exactly once.
- **faq-schema-generator** — Q:/A: blocks to FAQPage JSON-LD script,
  quotes escaped via JSON.stringify.

Note: team-picker and html-entity-reference were built and deployed
first (production 548103f6, live PASS 6/6), then caught as duplicates of
team-generator and special-character-picker (batch 158/159 dedupe notes)
and replaced by youtube-timestamp-link and text-randomizer before this
batch was documented or pushed. Final production below contains no
team-picker or html-entity-reference page (verified absent from dist).

1292 tools total.

## Proof
- Build exit 0 (2797 pages, sitemap 1438), harden exit 0, bare-name 0
  for every new identifier (ReverseWordsTool172 / YesNoTool172 /
  YoutubeTimestampTool172 / SplitTextTool172 / TextRandomizerTool172 /
  FaqSchemaTool172 / reverseWords172 / yesNo172 / youtubeTimestamp172 /
  splitText172 / textRandomizer172 / faqSchema172 / num172) in the built
  chunks. All 6 pages in dist and sitemap.
- Deployed production 4c8b776a; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Words reversed — 9 words
  across 2 lines"; "Answer: No — 2 Yes, 3 No out of 5 flips";
  "Timestamp link ready — starts at 90 seconds:
  https://youtu.be/dQw4w9WgXcQ?t=90s"; "Text split — 3 parts of up to 8
  words from 23 words"; "Text randomized — 9 words shuffled, first is
  lazy"; "FAQ schema ready — 3 questions in valid JSON-LD".
- Next: utils.sbs part 23 / devykit / oddsockit dedupe-build.
