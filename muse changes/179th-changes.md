# Batch 179 — utils.sbs pack part 29: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 34 min (last beat 2026-12-15 23:58 IST,
batch 178), checked 00:32 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 29.

Dedupe by function against our 1328 tools: unit-converter covers
length, mass, temperature, time, data and volume, batch 178 added
energy, pressure and power — no force, torque, frequency,
fuel-economy, acceleration or density units existed anywhere
(fuel-cost-calculator prices a trip, it does not convert mpg;
frequency-sweep plays tones, word-frequency counts words). BMR/TDEE
checked and skipped — calorie-calculator already covers them. Six
genuinely missing converters in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device:

- **force-converter** — N/kN/MN, kgf, lbf, ozf, kip, poundal, dyne.
- **torque-converter** — N·m/kN·m, lbf·ft, lbf·in, kgf·m, ozf·in.
- **frequency-converter** — Hz/kHz/MHz/GHz/THz, rpm, rad/s.
- **fuel-economy-converter** — mpg (US), mpg (UK), L/100km, km/L,
  mi/L; reciprocal units, converted through L/100km.
- **acceleration-converter** — m/s², g, ft/s², Gal, mph/s, km/h/s.
- **density-converter** — kg/m³, g/cm³, kg/L, lb/ft³, lb/in³, t/m³.

1334 tools total.

## Proof
- Build exit 0 (2881 pages, sitemap 1481), harden exit 0, bare-name 0
  for every new identifier (ForceConverterTool179 /
  TorqueConverterTool179 / FrequencyConverterTool179 /
  FuelEconomyTool179 / AccelerationConverterTool179 /
  DensityConverterTool179 / fuelToL100179 / fuelFromL100179 /
  FORCE_UNITS179 / TORQUE_UNITS179 / FREQUENCY_UNITS179 /
  ACCEL_UNITS179 / DENSITY_UNITS179 / FUEL_UNITS179 / FUEL_EX179) in
  the built chunks. All 6 pages in dist and sitemap.
  GitHub registry checked first: no other-agent additions since batch
  178 (1328 slugs on GitHub, local identical; todo.md identical too).
- Deployed production bc680d43; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Converted — 100 lbf =
  444.82216 N"; "Converted — 100 lbf·ft = 135.58179 N·m";
  "Converted — 2.4 GHz = 2,400 MHz"; "Converted — 30 mpg (US) =
  7.8404861 L/100km"; "Converted — 1 g = 9.80665 m/s²";
  "Converted — 1 g/cm³ = 1,000 kg/m³".
- Next: utils.sbs part 30 / devykit / oddsockit dedupe-build.
