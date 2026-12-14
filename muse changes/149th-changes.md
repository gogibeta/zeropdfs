# Batch 149 — tinywow pack part 7: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-15 04:55 IST,
batch 148), checked 05:17 IST, no browser task or subagent running.
GitHub todo, tools.ts and DevRelTools.tsx fetched via API and identical to
local (blob sha match). SignValid live test blocked on the user's genuine
CCA-signed PDF; GTA stays deleted (batch 89, never build); URL-to-PDF
CORS-blocked. Resumed the 8-site competitor program at tinywow part 7.

Dedupe by function against our 1148 tools: csv-to-json, json-to-csv,
json-to-xml and xml-to-json exist, but neither csv-to-xml nor xml-to-csv
direction does (directional pairs are different tools). paragraph-writer
builds a paragraph from points; paragraph-completer finishes one already
started. ai-detector scores AI-like signals; tone-of-voice measures and
shifts register. grammar-fixer fixes typos/apostrophes and shorten-content
hits a target length; content-improver is a clarity pass with every change
listed. ai-humanizer rewrites whole documents; sentence-rewriter gives
measured variants of one sentence. Tinywow's remaining write tools
(ai-rephraser, paraphrasing, humanizer-ai, article/post/paragraph
rewriters, content-summarizer, article-generator, ai-twitter-generator,
post-generator/post-writer) are SAME as ai-humanizer, text-summarizer,
article-writer, tweet-generator and linkedin-post-generator — skipped;
translate still needs a real model, skipped rather than faked. Six
genuinely missing tools built in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device:

- **csv-to-xml** — quoted-cell CSV parser, XML escaping, header names
  cleaned into valid tags (renames counted), custom root/record elements.
- **xml-to-csv** — DOMParser, repeating record element found automatically,
  attributes become @columns, comma cells quoted, parse errors explained.
- **paragraph-completer** — opening (finished or mid-sentence) plus points
  to land; direct, example-led and short completions in the user's words.
- **tone-of-voice** — register measured (formal/friendly/hedging/neutral
  from contractions, stock phrases, hedging, sentence length), then shifted
  towards friendly/plain/formal/confident with edits counted.
- **content-improver** — filler phrases shortened, weak intensifiers and
  repeated words removed, sentences over 28 words split; change list and
  before/after word and sentence counts.
- **sentence-rewriter** — concise, formal, friendly and plain-words
  variants of one sentence, each measured, duplicates dropped.

1154 tools total.

## Proof
- Build exit 0 (2521 pages, sitemap 1300), harden exit 0, bare-name 0 for
  every new identifier (CsvToXmlTool149 / XmlToCsvTool149 /
  ParagraphCompleterTool149 / ToneOfVoiceTool149 / ContentImproverTool149 /
  SentenceRewriterTool149 and helpers) in the built chunks. All 6 pages in
  dist and sitemap.
- Deployed production ec124b10.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  csv-to-xml "3 records x 3 fields converted"; xml-to-csv "3 <product>
  records x 4 columns flattened to CSV"; paragraph-completer "3 completions
  from your 3 points — opening 25 words, direct version 59 words";
  tone-of-voice "Current tone: formal across 50 words — shifted towards
  friendly with 7 edits"; content-improver "80 → 63 words with 3 kinds of
  improvement applied"; sentence-rewriter "4 variants of your 18-word
  sentence".
- Next: tinywow write list now exhausted apart from SAME/translate skips —
  move to school4geeks / utils.sbs / devykit dedupe-build. pii-redactor
  PARTIAL gap remains open.
