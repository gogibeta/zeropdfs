# Batch 171 — utils.sbs pack part 21: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 23 min (last beat 2026-12-15 18:41 IST,
batch 170), checked 19:02 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 21.

Dedupe by function against our 1280 tools: css-shadow and
text-shadow-generator make shadows and sepia-filter edits a photo —
none builds a CSS filter chain; base32-encoder only encodes, the
decoder direction was missing; html-decode only decodes entities,
encoding was missing; sort-lines sorts whole lines, not the words
inside a text; emoji-picker searches and emoji-adder inserts, neither
generates a random set; meeting-notes-formatter formats notes, it is
not an autosaved notepad. Six genuinely missing tools in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **css-filter-generator** — blur, brightness, contrast, grayscale,
  hue-rotate, invert, opacity, saturate, sepia; neutral values left
  out, live preview, filter + backdrop-filter CSS.
- **base32-decoder** — RFC 4648 decode to UTF-8 text, spaces/hyphens
  ignored, padding optional, invalid characters named.
- **html-entity-encoder** — named entities for & < > " ', with
  decimal or hex entities for non-ASCII characters on request.
- **sort-words** — A to Z, Z to A or shortest first, duplicate
  removal, space/comma/newline join.
- **random-emoji-generator** — seeded emoji sets by category
  (faces, food, nature, objects, mixed).
- **online-notepad** — autosaved note in this browser, word /
  character / line counts, copy, .txt download named from the title.

1286 tools total.

## Proof
- Build exit 0 (2785 pages, sitemap 1432), harden exit 0, bare-name 0
  for every new identifier (CssFilterTool171 / Base32DecoderTool171 /
  HtmlEntityTool171 / SortWordsTool171 / RandomEmojiTool171 /
  NotepadTool171 / cssFilter171 / base32Decode171 / htmlEntities171 /
  sortWords171 / randomEmojis171 / notepadStats171 / num171) in the
  built chunks. All 6 pages in dist and sitemap.
- Deployed production 28429afa; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "CSS filter ready — 4
  functions, filter: brightness(110%) contrast(105%) saturate(120%)
  sepia(20%)"; "Base32 decoded — 12 characters from 12 bytes";
  "HTML entities ready — 5 characters encoded"; "Words sorted — 5
  words out of 6 in the input"; "Random emojis ready — 12 emojis
  generated, first is ⭐"; "Notepad ready — 23 words, 120 characters,
  4 lines".
- Next: utils.sbs part 22 / devykit / oddsockit dedupe-build.
