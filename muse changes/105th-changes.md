# Batch 105 — DevyKit/OddSockIt pack: 6 new tools (2026-12-13)

Watchdog resume: heartbeat stale 33 min (last beat 21:59 IST, batch 104),
no browser task or subagent running. SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89); URL-to-PDF
CORS-blocked. Resumed the 8-site competitor program (devykit.site rest +
oddsockit.app dedupe).

Dedupe by function against our 908 tools: most slug-misses are SAME
under another name or alias (utm-cleaner = url-cleaner, already strips
utm_*/fbclid/gclid — caught via slugAliases + sitemap exclusion before
deploy and NOT duplicated; bmr = calorie-calculator's Mifflin-St Jeor;
add-line-numbers = line-numbers; base32 = base32-encoder; yaml-json =
yaml-to-json; pdf-* oddsockit slugs map to existing PDF tools). Six
genuinely missing tools built in `src/tools/DevRelTools.tsx`
(module `zp-devrel`):

- **prefix-suffix-lines** — add arbitrary text before/after every line,
  presets for SQL list, Markdown list, quotes, HTML list items and
  array items, skip-blank and trim options.
- **wrap-text** — hard-wrap paragraphs to a fixed width (20–120 chars,
  72 email / 80 terminal presets), optional per-line indent, words
  never split unless longer than the width.
- **remove-emojis** — strips pictographs, symbols, dingbats, flags,
  skin tones and keycap sequences, tidies leftover double spaces.
- **sum-numbers** — totals every number in pasted text (bills, logs,
  sheet columns): count, sum, average, min, max, range; thousands
  commas, decimals and negatives understood.
- **reverse-text** — reverse by character, word order or per line;
  grapheme-aware (Intl.Segmenter) so emoji/accents stay intact, plus a
  palindrome check.
- **download-time** — file size + connection speed to transfer time,
  Mbps/MBps/Kbps units, speed presets, 80% real-world estimate and a
  1–1000 Mbps comparison table.

914 tools total.

## Proof
- Build exit 0 (2036 pages, sitemap 1060), harden exit 0, bare-name 0
  for PrefixSuffixTool / WrapTextTool / RemoveEmojisTool /
  SumNumbersTool / ReverseTextTool / DownloadTimeTool / graphemes /
  wrapParagraph / fmtDuration in DevRelTools.CWY0aZKL.js. All 6 pages
  in dist and sitemap.
- Deployed production 9db0f99e; all 6 URLs 200 with cache-busting,
  live chunk matches local build.
- Cloud browser live PASS 6/6: prefix output "- apple," … "- date,"
  with "4 of 4 lines wrapped"; wrap "Wrapped to 5 lines; longest line
  is 39 characters" at width 40; remove-emojis removed 4, plain output
  exact; sum-numbers "6 numbers found — sum is 18,600.25, average
  3,100.04"; reverse-text "resworb ruoy ni nur sloot FDPoreZ";
  download-time 700 MB at 50 Mbps = "1 min 52 sec", 1000 Mbps row
  "6 seconds".
