# Batch 116 — brokefounder pack part 10: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-14 05:10 IST,
batch 115), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe).

Dedupe by function against our 974 tools + slugAliases: enps-calculator
is the same maths as our nps-calculator (promoter/passive/detractor +
margin of error) — SAME, not duplicated. Six genuinely missing tools
built in `src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **employee-turnover-calculator** — period in months, start/end/hires,
  voluntary + involuntary leavers, leavers who joined in-period (excluded
  from retention), average salary + replacement % (33% default), currency;
  turnover, annualised, retention, split rates, headcount cross-check,
  cost per period and per year, low/moderate/high band, 3 examples.
- **env-diff-checker** — dotenv-accurate parsing (comments, export,
  quotes, multi-line, inline comments, invalid lines, repeated keys with
  line numbers), keys missing on each side with copy-as-KEY= lines, empty
  values, example values that look like real secrets (key shapes,
  connection URLs with passwords, same-as-.env), masked every-key table
  with show-values toggle, file open, swap, staging-vs-production mode,
  generated .env.example (same order/comments, values emptied incl.
  commented-out, optional keep-safe values). Nothing saved or sent.
- **error-budget-calculator** — SLO %, 7/28/30/90-day window, days in,
  downtime minutes or failed/total requests (projected over window);
  allowed downtime, budget left/used, burn rate, runs-out-in, spent-vs-
  time bars, burn-rate table (yours/1x/2x/6x/14.4x) with SRE alert notes,
  4 examples.
- **esop-pool-sizer** — fully diluted shares, pool left, buffer %,
  hiring-plan rows (role, hires, grant in % of fully diluted or shares,
  add/remove); options needed, pool %, shortfall/surplus, pool % after
  top-up, by-level table, CSV, 3 examples.
- **eu-vat-number-format-checker** — one number per line, spaces/dots/
  dashes stripped, GR→EL note, GB flagged as non-EU, default-country for
  missing prefixes; format rules for all 27 EU prefixes + XI and check
  digits where implemented (BE mod97, DE/HR ISO 7064, DK/FI mod11,
  EL, ES check char, EE, HU, IE check letter, IT/SE Luhn, LU mod89,
  NL 11-test, PL, PT, SI, SK, BG/CZ/LT, FR numeric key, XI mod97;
  AT/CY/LV/MT/RO and FR alpha keys labelled format-only). Counts,
  per-number verdicts, copy good ones, CSV, formats table. Offline,
  no VIES call.
- **exit-waterfall-calculator** — exit, debt, fees %, share classes
  (shares, invested, multiple, seniority rank, pari passu by shared
  rank, non-participating / participating / capped), common, vested
  options + strike; conversion choices solved together (no class gains
  by flipping), capped redistribution, options only when in the money,
  payout table per class/per share/share of exit, common-gets-nothing
  threshold, payouts across 10 exit values, CSV, 3 examples.

980 tools total.

## Proof
- Build exit 0 (2168 pages, sitemap 1126), harden exit 0, bare-name 0
  for TurnoverTool / EnvDiffTool / ErrorBudgetTool / EsopTool / VatTool /
  WaterfallTool / parseEnv116 / checkVat116 / waterfall116 in
  DevRelTools.DF3r65IA.js. All 6 pages in dist and sitemap.
- VAT check-digit maths verified in Node against known-good sample
  numbers before shipping (DE, BE, FR, NL, ES, IT, PL, IE, SE, EL, XI).
- Deployed production da519335; zeropdf.cv serves the same
  DevRelTools.DF3r65IA.js chunk as the local build. Cloud browser live
  check with cache-busting, defaults only: turnover annualised 18.6%,
  period 4.7%, retention 95%, cost $62,700; env missing 2/1, empty 1,
  PORT repeated lines 3+15; error budget left 21 min 12 sec of
  43 min 12 sec, used 51%, burn 1.27x; ESOP 426,000 needed, 4.26%,
  shortfall 126,000, pool after 4.21%; VAT 16 numbers, 3 to fix,
  11 check-digit OK; waterfall common $27,625,000, Series A converted
  $11,050,000, Series B $15,000,000, options $4,525,000. PASS 6/6.
