# Batch 173 — utils.sbs pack part 23: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 28 min (last beat 2026-12-15 19:49 IST,
batch 172), checked 20:17 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 23.

Dedupe by function against our 1292 tools: date-difference only measures
the gap, it does not count weekdays or add workdays; duration-calculator
measures elapsed time, it does not project a finish clock time with
breaks; no box-shadow generator existed (border-radius/glassmorphism are
different CSS); no CMYK converter existed (hex/rgb/hsl tools never touch
print CMYK; calorie-calculator already covers BMR/TDEE so those were
skipped, as were add-days, css-button-generator and salary-calculator
annual-to-hourly); json-to-typescript emits types, not a runnable
JavaScript object literal; no screen ruler existed. Six genuinely missing
tools in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **workdays-calculator** — weekdays between two dates inclusive plus
  add-N-workdays, weekends skipped, holidays noted as not subtracted.
- **finish-time-calculator** — start + work + break to a finish clock
  time, next-day rollover.
- **box-shadow-generator** — offset/blur/spread/colour/opacity/inset
  with live preview and copyable CSS.
- **cmyk-converter** — CMYK to RGB/hex and hex back to CMYK, swatch.
- **json-to-javascript** — JSON to a runnable const object literal,
  unquoted keys where legal, invalid JSON called out plainly.
- **screen-ruler** — calibratable centimetre ruler (px per cm, bank-card
  calibration note), mm/cm ticks.

1298 tools total.

## Proof
- Build exit 0 (2809 pages, sitemap 1444), harden exit 0, bare-name 0
  for every new identifier (WorkdaysTool173 / FinishTimeTool173 /
  BoxShadowTool173 / CmykTool173 / JsonToJsTool173 / ScreenRulerTool173 /
  workdays173 / finishTime173 / boxShadow173 / cmyk173 / jsonToJs173 /
  screenRuler173 / num173 / parseDate173 / fmtDate173 / jsLiteral173) in
  the built chunks. All 6 pages in dist and sitemap.
- Deployed production 0b20e611; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Workdays counted — 13
  weekdays between 2026-12-15 and 2026-12-31"; "Finish time — 16:45
  (7h 15m after 09:30)"; "Box shadow ready — 4px 8px 24px 0px
  rgba(0, 0, 0, 0.25)"; "CMYK converted — rgb(255, 128, 0) / #ff8000";
  "JavaScript ready — const data with 4 keys"; "Screen ruler ready —
  15 cm at 37.8 px per cm (567 px wide)".
- Next: utils.sbs part 24 / devykit / oddsockit dedupe-build.
