# Batch 164 — utils.sbs pack part 14: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 20 min (last beat 2026-12-15 14:42 IST,
batch 163), checked 15:02 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 14.

Dedupe by function against our 1238 tools: text-cleaner only
trims/collapses/dedupes lines and fixes punctuation spacing — it never
strips punctuation or digits. line-break-formatter flattens breaks
into paragraphs (the opposite direction); remove-line-breaks deletes
them. No tool merged several text documents into one, and
random-number/random-string do not draw letters or times of day.
csv-delimiter-converter, json-escape/json-unescape and
unicode-converter/inspector are SAME as the utils.sbs
change-csv-delimiter, json-string-escape/unescape and
unicode-escape/lookup — skipped, not duplicated. Six genuinely
missing tools in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device, random draws seeded so they can be re-checked:

- **remove-punctuation** — strip punctuation/symbols, delete or
  space-replace, optional keep apostrophes/hyphens.
- **remove-numbers** — delete every digit, or whole numbers including
  decimals.
- **add-line-breaks** — one sentence per line, or wrap at a width.
- **merge-text-files** — up to three pasted/loaded text parts merged
  with a chosen separator and optional Part headings.
- **random-letter-generator** — seeded letters from all/vowels/
  consonants, case and no-repeat options.
- **random-time-generator** — seeded times inside a window, 12-hour
  or 24-hour.

1244 tools total.

## Proof
- Build exit 0 (2701 pages, sitemap 1390), harden exit 0, bare-name 0
  for every new identifier (RemovePunctuationTool164 /
  RemoveNumbersTool164 / AddLineBreaksTool164 / MergeTextTool164 /
  RandomLetterTool164 / RandomTimeTool164 / removePunctuation164 /
  removeNumbers164 / addLineBreaks164 / mergeText164 /
  randomLetters164 / randomTimes164 / rng164 and the EX164 constants)
  in the built chunks. All 6 pages in dist and sitemap.
- Deployed production 268e6c45; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Remove punctuation ready
  — 11 marks removed, 18 words left"; "Remove numbers ready — 29
  digits removed from 3 lines"; "Add line breaks ready — 5 lines, 4
  breaks added"; "Merge text files ready — 3 parts merged, 30
  words"; "Random letters ready — 12 letters drawn: P L W R E N H Q
  W M G W"; "Random times ready — 6 times between 09:00 and 17:00:
  1:49 PM, 12:35 PM, 3:50 PM".
- Next: utils.sbs part 15 / devykit / oddsockit dedupe-build.
  pii-redactor PARTIAL gap remains open.
