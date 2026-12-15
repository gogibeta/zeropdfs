# Batch 151 — utils.sbs pack: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-15 05:56 IST,
batch 150), checked 06:17 IST, no browser task or subagent running.
GitHub todo.md, tools.ts, DevRelTools.tsx and README fetched via API and
identical to local (blob sha match). SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never build);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program at
utils.sbs (school4geeks' remaining slug-missing tools checked this run
are SAME under our slugs — aspect-ratio, weighted-average, unit-price,
working-days, flashcard-maker, ascii-table, cron-helper, http-status,
audio-joiner/speed/volume, signature tools are extractor/email/checker
only).

Dedupe by function against our 1160 tools: no acronym maker existed
(name generators invent names, none initialises a phrase);
unit-converter covers length/weight/temperature, not angles or kitchen
measures; geometry had ratio/aspect only, no circle, cylinder or
triangle solver. add-days-to-date was built first, then dropped
pre-deploy — our existing add-days already offsets a date (with a
business-days option), so triangle-calculator was built instead. Six
genuinely missing tools in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device:

- **acronym-generator** — initials of a phrase with small words
  (and/of/the) optionally skipped, dotted form, pronounceable check.
- **angle-converter** — degrees, radians, gradians, turns, arcminutes
  and arcseconds in one table, normalised within one turn.
- **cooking-converter** — cups/tablespoons/teaspoons/ml/litres/fl oz
  plus grams by ingredient density (flour 120 g/cup, sugar 200,
  butter 227, honey 340, and more).
- **circle-calculator** — any one of radius/diameter/circumference/
  area in, the other three out, plus semicircle/quarter areas.
- **cylinder-calculator** — volume, base, curved and total surface
  from radius + height, litres when the unit is cm.
- **triangle-calculator** — three sides in: Heron area, perimeter,
  all angles, kind, right-angle check, height, in/circumradius;
  impossible sides called out.

1166 tools total.

## Proof
- Build exit 0 (2545 pages, sitemap 1312), harden exit 0, bare-name 0
  for every new identifier (AcronymTool151 / AngleTool151 /
  CookingTool151 / CircleTool151 / CylinderTool151 / TriangleTool151
  and helpers) in the built chunk. All 6 pages in dist and sitemap;
  the dropped add-days-to-date page is absent from dist.
- Deployed production 3a62a3c7.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  acronym "NASA — from 4 of 5 words"; angle "180° = 3.141593 rad, 0.5
  of a full turn"; cooking "480 ml, about 240 g of flour — 2 cups";
  circle "Area 314.1593 cm², circumference 62.8319 cm"; cylinder
  "Volume 942.4778 cm³, total surface 534.0708 cm²"; triangle
  "Area 6 cm², perimeter 12 cm, right-angled".
- Next: utils.sbs part 2 / devykit / school4geeks signature-maker
  dedupe-build. pii-redactor PARTIAL gap remains open.
