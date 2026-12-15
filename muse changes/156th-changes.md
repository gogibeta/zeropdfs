# Batch 156 — utils.sbs / devykit pack part 6: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 20 min (last beat 2026-12-15 08:57 IST,
batch 155), checked 09:17 IST, no browser task or subagent running.
GitHub todo.md, tools.ts and README fetched via API and identical to
local; DevRelTools.tsx blob sha match (1d9ac3cc). SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89, never build); URL-to-PDF CORS-blocked. Resumed the 8-site
competitor program at utils.sbs / devykit part 6.

Dedupe by function against our 1190 tools: base32 encode/decode,
line-numbers, aspect-ratio, compound-interest, bytes-converter,
clamp-generator, cron-expression-parser, curl-converter,
ohms-law-calculator, golden-ratio, split-bill, simple-interest,
mortgage-calculator, conversion-rate, random-hex, secret-generator,
user-agent and query-string-parser already cover their twins (SAME,
skipped). Six genuinely missing tools in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device:

- **csv-to-html** — CSV to a semantic HTML table (thead/tbody,
  optional caption), special characters escaped.
- **csv-to-yaml** — CSV rows to a YAML list of records; numbers stay
  numbers, tricky text quoted.
- **canonical-url-generator** — clean a URL to canonical form (https,
  tracking parameters and fragment removed, www/trailing-slash
  choices, remaining parameters sorted) with the link tag.
- **bulk-password-generator** — up to 500 cryptographic passwords at
  once, length/symbols/look-alike choices (password-generator makes
  one at a time — different tool).
- **color-mixer** — mix two colours in any ratio, HEX/RGB output,
  CSS gradient and a step ramp with swatches.
- **css-unit-converter** — px/rem/em/pt/pc/in/cm/mm/vw/vh conversion
  with custom root font size and viewport.

1196 tools total.

## Proof
- Build exit 0 (2605 pages, sitemap 1342), harden exit 0, bare-name 0
  for every new identifier (CsvHtmlTool156 / CsvYamlTool156 /
  CanonicalUrlTool156 / BulkPasswordTool156 / ColorMixerTool156 /
  CssUnitTool156 / escHtml156 / yamlScalar156 / hexRgb156 /
  rgbHex156 / makePasswords156) in the built chunks. All 6 pages in
  dist and sitemap.
- Deployed production 474cf843.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  csv-to-html "HTML table ready — 3 columns, 3 data rows";
  csv-to-yaml "YAML ready — 3 records, 3 fields each";
  canonical "Canonical URL: https://example.com/blog/my-post?a=1&b=2 —
  3 tracking parameters removed";
  bulk-password "10 passwords ready — 16 characters each";
  color-mixer "Mixed colour #9db97b — 7-step ramp below";
  css-unit "24px = 24px = 1.5rem at a 16px root".
- Next: utils.sbs part 7 / devykit / school4geeks signature-maker
  dedupe-build. pii-redactor PARTIAL gap remains open.
