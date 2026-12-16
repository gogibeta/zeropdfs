# Batch 194 — toffeekit gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 21 min (last beat 2026-12-16 10:11 IST,
batch 193), checked 10:32 IST, no browser task or subagent running.
GitHub todo matched local. SignValid live test blocked on the user's
genuine CCA-signed PDF; GTA stays deleted (batch 89, never build);
URL-to-PDF CORS-blocked. Resumed the competitor dedupe-build program
against the toffeekit list.

Dedupe by function against our 1418 tools: no rock-paper-scissors game,
decision/eisenhower/raci matrices are not a numeric determinant, no
significant-figure counter, no scientific-notation converter,
round-sizing is fundraising (not rounding a number to a place), and
the quadratic solver does not solve a system of linear equations. Six
genuinely missing toffeekit tools, in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample:

- **rock-paper-scissors** — queued throws vs the computer, running score, seed replays the same computer throws.
- **determinant-calculator** — 2x2 to 5x5 square matrix by cofactor expansion, singular check.
- **sig-fig-calculator** — count significant figures as written (0.0045600 = 5), round to N figures.
- **scientific-notation-converter** — decimal / scientific / E / engineering notation, both directions.
- **rounding-calculator** — decimal places or nearest ten/hundred/thousand; half-up, half-to-even, floor, ceiling, truncation side by side.
- **system-of-equations-calculator** — 2 or 3 linear equations by elimination, no-unique-solution check.

1424 tools total.

## Proof
- Build exit 0 (3061 pages, sitemap 1571), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (RockPaperScissorsTool194 /
  DeterminantTool194 / SigFigTool194 / SciNotationTool194 /
  RoundingTool194 / SystemEquationsTool194 and the EX194 constants) in
  the built chunks. All 6 pages in dist and sitemap.
- Deployed production 827841ba; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Rock paper scissors ready
  — 5 rounds played, you 3, computer 0, ties 2", "Determinant ready —
  3x3 matrix, determinant 19", "Sig figs ready — 0.0045600 has 5
  significant figures, 3 figures is 0.00456", "Scientific notation
  ready — 4,560,000 = 4.56 x 10^6", "Rounding ready — 1234.5678 to 2
  decimal places is 1234.57 (half up)", "System solved — x = 2, y = 1".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
