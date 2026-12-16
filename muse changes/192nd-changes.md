# Batch 192 — toffeekit gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 20 min (last beat 2026-12-16 09:13 IST,
batch 191), checked 09:32 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program; todo fetched from GitHub
(gogibeta/zeropdfs) and matched the local copy.

Dedupe by function against our 1406 tools: no bingo card maker at all
(dice-roller only rolls), no clip-path, CSS grid or CSS loader
generator (css-pattern/shadow/button are different CSS), invoice tools
do not work out a late fee from days late + grace + monthly rate, and
no tool scales recipe quantities between serving counts. Six genuinely
missing toffeekit tools, in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample:

- **bingo-card-generator** — printable 5×5 cards from a word list or classic 1–75 numbers (B/I/N/G/O ranges), free centre, seeded.
- **clip-path-generator** — hexagon/triangle/arrow/chevron/star/diamond/circle/ellipse/rounded shapes as one CSS clip-path line, live preview.
- **css-grid-generator** — columns/rows/gap plus responsive minimum cell width, copyable CSS + HTML cells, live preview.
- **css-loader-generator** — pure-CSS ring/dots/bars/pulse spinners with size, colour, speed and keyframes.
- **late-fee-calculator** — flat fee + monthly interest after the grace period, total due and cost per extra day.
- **recipe-scaler** — ingredient quantities scaled between serving counts, fractions kept as kitchen fractions.

1412 tools total.

## Proof
- Build exit 0 (3037 pages, sitemap 1559), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (BingoCardTool192 /
  ClipPathTool192 / CssGridTool192 / CssLoaderTool192 /
  LateFeeTool192 / RecipeScalerTool192 and the EX192 constants) in the
  built chunks. All 6 pages in dist and sitemap.
- Deployed production 49599ce9; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Bingo ready — 4 cards,
  5 × 5, free centre, seed 192", "Clip-path ready — hexagon, 6 points,
  320 × 220px preview", "Grid ready — 3 columns × 2 rows, 6 cells,
  16px gap, cells at least 120px", "Loader ready — ring spinner, 48px,
  1s per cycle", "Late fee ready — $68.75 fee on $2,500.00 after 35
  billable days, $2,568.75 due", "Recipe scaled — 4 servings to 6,
  1.5×, 6 of 7 lines scaled".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
