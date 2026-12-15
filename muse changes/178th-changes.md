# Batch 178 — utils.sbs pack part 28: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 32 min (last beat 2026-12-15 23:16 IST,
batch 177), checked 23:48 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 28.

Dedupe by function against our 1322 tools: audio-to-base64 encodes
audio, nothing decoded base64 back to audio (base64-decode is generic);
statistics/average/standard-deviation compute mean, median and spread,
none finds the mode or a frequency table; unit-converter covers
length, mass, temperature, time, data and volume only — no energy,
pressure or power units anywhere (length/weight/volume/area/speed
converters are separate tools, same pattern); fraction-calculator does
arithmetic between two fractions, nothing converts one fraction with
repeating-cycle detection, percent and mixed form. Six genuinely
missing tools in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device:

- **base64-to-audio** — base64/data URI to audio, format read from the
  bytes (WAV/MP3/OGG/FLAC/M4A/AAC/WebM), playable preview + download.
- **mode-calculator** — most frequent value with full frequency table,
  mean/median/range, bimodal and no-mode handled plainly.
- **energy-converter** — J/kJ/MJ, cal/kcal, Wh/kWh, BTU, ft·lbf, eV.
- **pressure-converter** — Pa/kPa/MPa, bar, atm, psi, mmHg, inHg,
  kgf/cm².
- **power-converter** — W/kW/MW, hp, PS, BTU/h, cal/s, ft·lbf/s, erg/s.
- **fraction-to-decimal** — decimal with repeating digits in brackets
  (0.58(3)), percent, simplified and mixed forms.

1328 tools total.

## Proof
- Build exit 0 (2869 pages, sitemap 1475), harden exit 0, bare-name 0
  for every new identifier (Base64ToAudioTool178 / ModeCalculatorTool178 /
  EnergyConverterTool178 / PressureConverterTool178 /
  PowerConverterTool178 / FractionToDecimalTool178 / UnitConvert178 /
  audioInfo178 / fmtNum178 / gcd178 / decimalExpansion178 /
  ENERGY_UNITS178 / PRESSURE_UNITS178 / POWER_UNITS178 / MODE_EX178 /
  FRACTION_EX178) in the built chunk. All 6 pages in dist and sitemap.
  GitHub registry checked first: no other-agent additions since batch
  177 (1322 slugs on GitHub, local diff was exactly this batch).
- Deployed production bbf00a7c; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Audio ready — WAV,
  15.7 KB (built-in sample)"; "Mode — 8 (4 of 12 values, 33.3%)";
  "Converted — 1 kWh = 3,600,000 J"; "Converted — 32 psi =
  2.2063222 bar"; "Converted — 100 hp = 74.569987 kW";
  "Converted — 7/12 = 0.58(3)".
- Next: utils.sbs part 29 / devykit / oddsockit dedupe-build.
