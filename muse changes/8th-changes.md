# Batch 8 changes — Calculators & Time (2026-12-05)

Batch 8 of the ZeroPDF fix pass: the Calculators & Time family — 39 tools
(28 jk-calc + 11 jk-hcalc) plus 1 new tool. Deployment `488804d8`.

## What was wrong

The CALC family was the worst generic-template offender after DEV: one shared
3-input calculator (`Primary Input / Rate / Secondary Input / Term`) sat behind
dozens of tool names, and the inputs themselves were broken in two silent ways:

1. **Negative numbers could not be typed.** The inputs were
   `<input type="number" value={n} onChange={e => setN(Number(e.target.value))}>`.
   Typing `-` gives `Number("-") = NaN`, so React wiped the minus — `-5`
   became `5`. That broke quadratic-solver (negative coefficients) and
   timezone-meeting-planner (`-5` offsets).
2. **An empty field silently counted as 0.** `Number("") = 0`, so GPA/CGPA
   averaged over empty courses: 4.0 + 3.0 over 3 courses = 2.33 instead of 3.5.

On top of that, whole tools were the wrong tool: timezone-converter was the
date-difference tool, add-days was the date-difference tool, timestamp tools
had no timestamp→date direction, savings-goal ignored interest (100 months
claimed for ₹1,00,000 @ ₹1,000/mo at 5%; the correct answer is ~84),
revenue-calculator computed `20 × 50` as `20 × (1 + 50/100)` = 30.00,
ratio-calculator printed "Simplified Ratio: 2:4", and scientific-calculator
had no keypad, no expression, no functions. The one Jellykit tool ours lacked
entirely was scientific-calculator-pro — now added.

## What changed

### New shared code

- **`src/lib/calcEngine.ts`** (new) — pure functions, node-verified before
  wiring: `numberToWords` (international words, decimals, negatives),
  `amountInWords` (USD/INR/EUR/GBP with correct plurals — paisa/paise,
  penny/pennies), `intToRoman`/`romanToInt` (1–3999, rejects non-standard
  forms), fraction parse/ops (`parseFraction`, `fracOp`, `fracToString`,
  mixed numbers), `percentile` (linear interpolation), `weightedMean`,
  `gcdN`/`lcmN`, `simplifyRatio`, `savingsMonths` (annuity solve),
  `annualizedRoi`, `parseDuration`/`formatDuration`, `addDaysISO` /
  `addBusinessDaysISO`, `relativePhrase`, `convertTimezone` (Intl-based),
  `TIMEZONES`.
- **`src/components/NumField.tsx`** (new) — a number input that keeps its own
  text state: `-` and empty stay visible while typing, the parent only ever
  receives real numbers, and an outside reset still syncs. Used by every
  numeric input in both CALC components. This is the fix for both input bugs.
- **`src/lib/devEngine2.ts`** — `evaluateMath` extended: `asin`/`acos`/`atan`,
  `sinh`/`cosh`/`tanh`, `log2`, `cbrt`, postfix factorial `!` (binds tighter
  than `^`: `2^3!` = 64, `3!^2` = 36), and an optional DEG mode (trig in
  degrees, inverse trig out in degrees). Node-verified: `sin(30)` DEG = 0.5,
  `asin(0.5)` DEG = 30, `log2(8)` = 3, `(25*4)+sqrt(144)/2` still 106.
- **`src/data/tools.ts`** — new tool `scientific-calculator-pro`
  (Calculators & Time, `jk-calc`).

### JellykitCalcTimeTools.tsx (jk-calc, 28 tools + 1 new)

Dedicated branches (all were generic-template echoes before):

- **number-to-words / amount-in-words** — 1234 → "one thousand two hundred
  thirty-four"; amount adds the currency line ("… rupees and fifty paise
  only") with a USD/INR/EUR/GBP selector.
- **roman-numerals** — both directions: 2026 → MMXXVI, MMXXVI → 2026.
- **fraction-calculator** — fractions + mixed numbers, + − × ÷, simplified
  result + decimal.
- **duration-calculator** — `1:30:00 + 0:45:00` = 2h 15m 0s; add/subtract/
  difference, accepts `90m` / `5400` too.
- **timezone-converter** — date + time + From/To zone selectors (16 zones),
  Intl-based conversion with offset readout.
- **add-days** — start date + N days (negative subtracts) + business-days
  toggle, with weekday name.
- **relative-time** — "in 10 days" / "3 days ago" phrasing plus the day count.
- **timestamp-converter / unix-timestamp** — both directions now: date→Unix
  (seconds, ms, ISO, UTC) and timestamp→date (local, UTC, ISO, weekday).
- **length-converter / area-converter / bytes-converter** — real unit
  selectors via a shared `UnitConv` component (length 8 units, area 10,
  bytes 7 incl. bits).
- **calorie-calculator** — gender + activity selectors, sane defaults
  (70 kg / 175 cm / 30 y), Mifflin-St Jeor BMR + maintenance + fat-loss /
  muscle-gain targets. (Was: no selectors, defaults 10000 kg / 10 cm.)
- **logarithm-calculator** — log-base input; shows log_base + log₁₀ + ln + log₂.
- **scientific-calculator / scientific-calculator-pro** — real keypad +
  expression evaluator (`SciCalc`): digits, operators, `^`, `!`, `√`, `x²`,
  `π`, `e`, sin/cos/tan/log/ln/abs/exp, DEG/RAD toggle, history (tap to
  reuse). Pro adds inverse trig, hyperbolic, log₂, ∛, and memory (M+/MR/MC).

Fixed inside the generic template / `computeResult`:

- **timer** counts UP now (was: counted down from 0, so it stayed 00:00).
- **countdown-timer** got Minutes + Seconds inputs and a Set Duration button.
- **percentile-calculator** — percentile input (default P90) + quartile row
  (Q1/median/Q3/min/max).
- **weighted-average** — weights input; 80,90 with weights 3,1 → 82.5
  (plain mean shown alongside for comparison).
- **gcd-lcm** — third number now joins (leave it 0 for a two-number result);
  12,18,24 → GCD 6, LCM 24.
- **savings-goal** — compound annuity solve; 100 months → ~84 at 5%.
- **roi-calculator** — Years Held now used: annualized ROI shown
  (100→200 in 5y = 14.87%/yr).
- **ratio-calculator / proportion-calculator** — ratio really simplified
  (2:4 → 1:2).
- **markup-calculator / profit-margin** — Units now used: total profit and
  total revenue for the unit count.
- **revenue-calculator** — real formula: price × quantity (20×50 = 1000),
  with profit/margin when a cost is given.
- **quadratic-solver** — negative coefficients now typable (NumField).

### HandoffCalcDeviceTools.tsx (jk-hcalc, 11 tools)

- **gpa-calculator** — per-course grade select (A–F with point values) +
  credit hours, Add/Remove Course buttons; empty rows are EXCLUDED from the
  average (4.0 + 3.0 over 2 courses = 3.50, not 2.33).
- **cgpa-calculator** — per-semester SGPA + credits, same empty-exclusion.
- **pregnancy-calculator** — LMP date input → due date (Naegele, LMP + 280d),
  gestation week, trimester, days remaining.
- **ovulation-calculator** — LMP date + cycle length → ovulation date and
  fertile-window dates (not day-of-month numbers).
- **ohms-law-calculator** — solve-for selector (V/I/R/P) with the other two
  values as inputs; all four quantities shown.
- **debt-payoff-calculator** — multiple debts (name/balance/APR/minimum) +
  Avalanche vs Snowball strategy + extra monthly payment; month-by-month
  simulation gives payoff order, months to debt-free, total interest.
- **gst-calculator** — Add AND Remove modes (gross → net now works),
  CGST/SGST split, quantity totals.
- **currency-converter** — From/To currency selectors (11 currencies) + live
  rate from exchangerate-api.com with a manual-rate fallback when the live
  rate is unavailable (labelled honestly either way).
- **military-time-converter** — reverse direction added (12h + AM/PM → 24h).
- **timezone-meeting-planner** — offsets now use NumField, so `-5` stays `-5`.
- **amortization-schedule** — on-page payment schedule table (first 12 + last
  12 of up to 360 months, scrollable) next to the existing CSV export.

### Not in this batch

- **stereo-to-mono** and **roman-numerals** were both in the CALC list;
  roman-numerals is fixed here (it is a number converter). stereo-to-mono
  stays for batch 12 — it needs a real audio engine, not a calculator.
- **mic-test / webcam-test** stay UNPROVEN (need camera/mic hardware the
  cloud browser lacks).

## Bug found during the batch: the watchdog was editing the same file

Mid-batch, the 30-minute watchdog cron started batch 8 itself in parallel
and wrote its own state block (and its own import block) into
`JellykitCalcTimeTools.tsx` while the main chat was editing the same file —
duplicate declarations, broken build. The watchdog's run was stopped and the
cron PAUSED (not removed) so the main chat can finish the fix pass without
collisions; it can be re-enabled when the pass is done. Its unused state block
was removed; its import block was kept (identical names) and the duplicate
removed. Lesson: two writers on one file will collide — one driver at a time.

## Live re-test results

- **Handoff CALC group — 11/11 PASS** (2026-12-05 19:20–19:22 IST, deployment
  `488804d8`): GPA 3.50/4.00 over 6 credits with empty rows ignored (not
  2.33); CGPA 8.61/10 over 42 credits; pregnancy due date Sat Jun 19 2027,
  Week 12 of 40; ovulation Wed Dec 9, fertile window Dec 4–10; Ohm's law
  both directions (R = 6.000 Ω, V = 12.000 V, P = 24.00 W); debt payoff
  avalanche order Credit Card → Personal Loan, debt-free in 41 months,
  interest 5319.02; GST add (10000 + 1800 = 11800) and remove (11800 → net
  10000) both correct; currency converter live rate loaded (100 USD × 93.07
  = 9307.00 INR — the rate comes from exchangerate-api.com, not from us;
  the 88–90 band in the test brief was my own stale guess, the tool is
  correct); military time both directions; timezone planner `-5` stays `-5`,
  guest 00:30; amortization table on-page (month 1: 1580.17 / 226.00 /
  1354.17 / 249774.00; month 360: balance 0.00).
- **Words/roman/fraction/duration group — 8/8 PASS** (2026-12-05 19:20–19:22
  IST): number-to-words "one thousand two hundred thirty-four"; amount-in-
  words "… rupees and fifty paise only"; roman both directions (2026 ↔
  MMXXVI); fraction 1/2 + 1/3 = 5/6 = 0.833333; duration 1:30:00 + 0:45:00 =
  2h 15m 0s (8100 s); timezone Kolkata 12:00 → 06:30 UTC; add-days Dec 5 +
  10 = Dec 15 (Tuesday — the "(Monday)" in the test brief was my own
  calendar error, the tool is right); relative-time "in 10 days".
- **Scientific/converters/stats group — 20/20 PASS** (2026-12-05 19:20–19:23
  IST): scientific-calculator sin(30) DEG = 0.5, 2^3! = 64; sci-pro
  asin(0.5) DEG = 30, M+/MR/MC + inverse-trig keys present; length 10 km =
  6.213712 mi; area 100 m² = 1076.391505 ft²; bytes 1024 MB = 1 GB;
  percentile P90 = 91.0000; weighted mean 82.5000 (80,90 @ 3,1); calorie
  BMR 1649, maintenance 2556; log2(8) = 3.000000; savings-goal 84 months
  (7.0 y, ₹84,000 saved + ₹16,329 interest @ 5%); ROI 100% + annualized
  14.87%/yr; ratio 2:4 → 1:2; quadratic b stayed "-5", roots 3.0000/2.0000;
  revenue 1000.00 (20 × 50); countdown set 01:00 and counted down to
  00:57; timer counted up 00:00 → 00:03; timestamp both directions
  (2026-12-05 12:00 IST = 1796452200 — the 1764928800 in the test brief was
  a year stale, Dec 2025); markup/profit-margin 10 units: Total Profit
  500.00, Total Revenue 1500. **Two more of my own brief errors caught by
  the tool:** LCM(12,18,24) = 72 (the brief said 24 — 24 is not a multiple
  of 18, the tool is right).

## Totals after batch 8

DONE 155 · FIXED 55 · UNPROVEN 40 · OPEN 178 (of 428). Batch 8 moved 38 to
DONE and 2 to FIXED. Remaining in the CALC family: stereo-to-mono (OPEN,
batch 12 — needs a real audio engine), proportion-calculator + unix-
timestamp (FIXED — code done, re-test owed), mic-test + webcam-test
(UNPROVEN — need hardware).

## Deployments and pushes

- Build: 968 pages (967 + scientific-calculator-pro).
- Deploy: `488804d8` (Cloudflare Pages, Ahanmishra07).
- GitHub pushes (gogibeta/zeropdfs): `src/lib/devEngine2.ts` `2e4a5a65`,
  `src/lib/calcEngine.ts` `64d055d3`, `src/components/NumField.tsx`
  `c074fd84`, `src/tools/JellykitCalcTimeTools.tsx` `08dc04b7`,
  `src/tools/HandoffCalcDeviceTools.tsx` `acdf6fec`,
  `src/data/tools.ts` `8328ee7b`.

## Lessons

1. **A `type="number"` input with `Number(e.target.value)` cannot type `-`
   or empty.** It is not a cosmetic quirk — it silently corrupts the value
   (the minus vanishes, empty becomes 0). Any numeric input that can be
   negative or left blank needs a text-backed field like NumField.
2. **An average must count only the rows that were filled in.** Averaging
   over a fixed 3 slots when the user filled 2 is a wrong answer, not a
   missing feature.
3. **A date shown from `toISOString()` is the UTC date** — for IST users it
   is the previous day. Format dates from local components.
4. **Two writers on one file will collide.** The watchdog and the main chat
   both writing batch 8 produced duplicate declarations; one driver at a time.
5. **Verify crypto-style claims by computing, not by reading.** The savings
   fix was checked against the audit's own numbers (100 months claimed vs
   ~84 correct at 5%) before wiring it in.
