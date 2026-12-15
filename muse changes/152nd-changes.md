# Batch 152 — utils.sbs pack part 2: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 34 min (last beat 2026-12-15 06:29 IST,
batch 151), checked 07:02 IST, no browser task or subagent running.
GitHub todo.md, tools.ts, DevRelTools.tsx and README fetched via API and
identical to local (blob sha match). SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never build);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program at
utils.sbs part 2.

Dedupe by function against our 1166 tools: quadratic-solver,
standard-deviation, statistics-calculator, prime-checker,
roman-numerals and text-to-nato-alphabet already cover their utils.sbs
twins (SAME, skipped). Geometry had only circle/cylinder/triangle from
batch 151; no Pythagorean, slope, rectangle or sphere solver existed,
and nothing did permutations/combinations or prime factorisation. Six
genuinely missing tools in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device:

- **pythagorean-calculator** — two legs in, hypotenuse out, or leg +
  hypotenuse to find the missing leg; area, perimeter, acute angles.
- **slope-calculator** — two points in: slope, angle, percentage grade,
  line equation y = mx + c, distance and midpoint; vertical handled.
- **rectangle-calculator** — area, perimeter, diagonal and aspect ratio
  from length and width.
- **sphere-calculator** — any one of radius/diameter/circumference/
  surface/volume in, the rest out, litres when the unit is cm.
- **permutation-combination-calculator** — exact BigInt nPr and nCr,
  plus with-repetition counts and n!.
- **prime-factorization** — prime factors in power and expanded form,
  divisor count and sum, Euler totient, largest prime factor.

1172 tools total.

## Proof
- Build exit 0 (2557 pages, sitemap 1318), harden exit 0, bare-name 0
  for every new identifier (PythagoreanTool152 / SlopeTool152 /
  RectangleTool152 / SphereTool152 / PermutationTool152 /
  PrimeFactorTool152 and helpers) in the built chunk. All 6 pages in
  dist and sitemap.
- Deployed production 0c1301aa.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  pythagorean "Hypotenuse 5 cm — legs 3 and 4 cm, area 6 cm²"; slope
  "Slope 1.3333 — rising line, angle 53.1°, distance 10"; rectangle
  "Area 96 cm², perimeter 40 cm — diagonal 14.4222 cm"; sphere
  "Volume 904.7787 cm³, surface 452.3893 cm²"; permutation
  "10P3 = 720, 10C3 = 120"; prime factorisation
  "360 = 2^3 × 3^2 × 5 — 24 divisors".
- Next: utils.sbs part 3 / devykit / school4geeks signature-maker
  dedupe-build. pii-redactor PARTIAL gap remains open.
