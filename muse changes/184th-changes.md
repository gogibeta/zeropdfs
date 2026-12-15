# Batch 184 — utils.sbs pack part 34: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 30 min (last beat 2026-12-16 03:47 IST,
batch 183), checked 04:17 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 34.

Dedupe by function against our 1358 tools: add-days-to-date is SAME as
add-days, bmr-calculator / tdee-calculator are covered inside
calorie-calculator, median-calculator is covered by mode-calculator +
statistics-calculator, bulk-rename SAME as batch-rename,
handle-generator SAME as username-generator,
instagram/linkedin/x-post-mockup SAME as post-mockup — all skipped,
not duplicated. Six genuinely missing tools added in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device with a
built-in sample:

- **subtract-days-from-date** — count backwards by days/weeks/months/years, business-days option, milestones.
- **password-strength-checker** — score /100, entropy, crack-time estimate, exact fixes; password never saved.
- **wifi-password-generator** — WPA-length memorable or random passphrases, 8–63 characters.
- **file-to-base64** — any file to Base64 or data URI, 76-char wrapping option.
- **html-entity-reference** — searchable 59-entity table, named/decimal/hex forms.
- **csv-column-stats** — per-column filled/empty/unique plus numeric min/max/average/sum.

1364 tools total.

## Proof
- Build exit 0 (2941 pages, sitemap 1511), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (SubtractDaysTool184 /
  PasswordStrengthTool184 / WifiPasswordTool184 / FileToBase64Tool184 /
  HtmlEntityReferenceTool184 / CsvColumnStatsTool184 / wifiRand184 /
  parseCsv184) in the built DevRelTools chunk. All 6 pages in dist and
  sitemap.
- Deployed production f381a848; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Date ready — 30 days before
  16 December 2026 is 16 November 2026 (Monday)", "Strength ready —
  Strong, 100/100, 32 characters, about 196 bits of entropy", "Wi-Fi
  passwords ready — 5 memorable passwords, longest 18 characters",
  "Base64 ready — sample.txt, 56 bytes, 76 Base64 characters", "Entity
  reference ready — 5 matches for "arrow" out of 59 entities", "Column
  stats ready — 3 columns, 6 data rows, 2 numeric columns".
- Next: utils.sbs part 35 / devykit / oddsockit dedupe-build.
