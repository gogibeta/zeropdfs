# Batch 197 — toffeekit gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 23 min (last beat 2026-12-16 11:41 IST,
batch 196), checked 12:02 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program against the toffeekit list.

Dedupe by function against our 1436 tools: determinant-calculator does
not add/multiply/invert matrices; no function plotter; exponent/
scientific calculators have no dedicated cube/square root with
perfect-power and simplified-radical working; quadratic-solver and
system-of-equations do not solve a single linear equation with working;
sphere/cylinder calculators exist singly but cone/pyramid/capsule/box
volume in one tool with litre conversion was missing. Skipped as SAME:
apa/mla/chicago citation (= citation-generator APA/MLA/Chicago),
log-calculator (= logarithm-calculator), gcf/lcm (= gcd-lcm),
business-days (= workdays), sleep-calculator (= sleep-cycle),
week-number-calculator (= week-number), percentage increase/decrease/
difference (= percentage-change), mean-median-mode (= average/mode/
statistics). Six genuinely missing toffeekit tools, in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device with a
built-in sample:

- **matrix-calculator** — add/subtract/multiply, transpose, determinant and inverse (up to 3×3).
- **graphing-calculator** — plot y = f(x) (trig/log/power, safe parser, no eval) as an SVG curve over any x range.
- **cube-root-calculator** — cube root incl. negatives, perfect-cube check, nearest cubes.
- **square-root-calculator** — square root with simplified radical (√72 = 6√2) and nearest perfect squares.
- **equation-solver** — linear a·x + b = c·x + d step by step with substitution check; no/infinite solution cases.
- **volume-calculator** — box/sphere/cylinder/cone/pyramid/capsule volume with formula, litres and US gallons.

1442 tools total.

## Proof
- Build exit 0 (3097 pages, sitemap 1589), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (MatrixTool197 / GraphingTool197 /
  CubeRootTool197 / SquareRootTool197 / EquationSolverTool197 /
  VolumeTool197 and the EX197 constants) in the built chunks. All 6
  pages in dist and sitemap.
- First deploy (f338560a) live check FAILED 0/6: "This tool is not
  available." — the six switch cases had been inserted at the first
  `default:` in the file (an unrelated string-escape switch), not the
  DevRelTools switch. Cases moved to the correct switch, rebuilt,
  redeployed production 79d02e18.
- Cloud browser live check with cache-busting, defaults only:
  PASS 6/6 — "Matrix ready — A × B = [19 22; 43 50]", "Graph ready —
  y = x^2-2*x+1 plotted from x = -5 to 5, y at x = 0 is 1" (curve
  drawn), "Cube root ready — ∛512 = 8, a perfect cube", "Square root
  ready — √72 = 8.4852813742 (6√2)", "Equation ready — 3x + 5 = x + 11
  gives x = 3", "Volume ready — box volume is 24 cm³ (0.024 litres)".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
