# Batch 62 — GTA Tools I: 12-business calculator engine, 9 new tools (2026-12-12)

First GTA batch (262 gtatools.net tools inventoried; batches by engine).
Data + logic extracted from the downloaded site's JS chunks and
reimplemented natively in our theme (src/tools/GtaBusinessTools.tsx):

- 12 businesses: Nightclub, Bunker, MC Cocaine/Meth/Cash/Weed/Docs,
  Acid Lab, Agency, Arcade, Hangar, CEO Special Cargo — purchase tiers,
  upgrades/extras, cycle, sell value, supply cost, public/distance
  bonuses, no-upgrade speed/value/supply multipliers, steal rules.
- Exact compute: investment = location + extras + upgrades; cycle =
  base/speed; sell = base × valueMult × (1+distance%) × (1+lobby%);
  steal missions = ceil(supplies/$15,000); profit/hr, break-even,
  per-session/week/month (4.33×), monthly ROI, timeline.
- Defaults match source: premium location, full upgrades, far sale,
  invite-only, buy supplies, 3h × 5 sessions.
- 9 new tools: gta-nightclub/bunker/mc-businesses/ceo/agency/arcade/
  acid-lab/hangar calculators + gta-compare-businesses (sortable
  12-row table, best-in-column highlighted, click row to load).
  Site now 890 tools, sitemap 936, 1890 pages.
- Cross-check vs source deep-dive: Acid Lab upgraded $63,960/hr
  (theirs: "about $64,000"), no upgrade $9,573/hr (theirs: "about
  $9,600") — logic matches.

## Proof
- Build exit 0 (1890 pages), harden 0 leaks. CDP mount:
  /gta-acid-lab-calculator/, /gta-compare-businesses/,
  /gta-bunker-calculator/ mount, 0 JS exceptions.
- Deployed production 853ef940. Live check 2/2 (19:09–19:10 IST):
  Acid Lab defaults $63,960/hr, $255,840/cycle, $1,000,000 investment,
  15.6h break-even; upgrade off → $9,573/hr. Compare page: 12 rows,
  top CEO Special Cargo $194,250/hr. All match hand-computed values.
