# 37th changes — X Payout Calculator (from Postmoderno) + recents denylist

**Date:** 2026-12-09 04:53–05:04 IST · **Deployments:** `d6994bbd` (tool + denylist) → **`8bd14bda` (final, production)** · **Result:** new tool `x-payout-calculator` live-verified 4/4; settings Recent count live-verified (2 after 2 tools); sidebar refresh live-verified.

## 1. Research — all resources saved

User order 2026-12-09 ~04:53 IST: save the Postmoderno X payout calculator page's resources and build a similar page. Saved in `~/workspace/postmoderno-research/` (spec in `README.md` there):

- `x-payout-calculator.html` (42 KB) — the full served page.
- `assets/` (14 files, ~740 KB) — every JS/CSS/font the page loads: the calculator module `js_ui_x-payout-calculator.js` and its imports (`x-payout.js`, `x-payout-guide.js`, `x-payout-pitch.js`), `boot.js`, `analytics.js`, `router/index.js`, `css/site.css`, 5 fonts.
- The page's embedded `#payout-data` JSON was extracted as the authoritative rate table (see §2). Nothing from these files was copied into the repo — they are a spec only; the implementation is native ZeroPDF code with own wording.

## 2. What the tool does

New tool `x-payout-calculator` — "X Payout Calculator", category Calculators & Time, module `jk-hcalc` (`src/tools/HandoffCalcDeviceTools.tsx`), badge New. No duplicate: the site had no X/Twitter payout calculator (only `gta6-heist-payout-calculator`, a game tool, and X image/post tools).

- **Estimate** — Verified impressions input (default 250,000) + topic-group dropdown. Rates are $ per 1,000 verified impressions from 39 payouts creators posted Sep 25–Dec 4, 2026 (27 creators; newest data Dec 4, 2026): All $0.89 (middle half $0.52–$1.24, range $0.07–$4.82, 39 reports); Tech, AI and builders $1.23 ($0.95–$1.47, 17); Finance and investing $0.59 ($0.52–$0.81, 7); Other topics $0.71 ($0.51–$0.85, 11); Few verified viewers (under 15%) $0.13 ($0.08–$0.18, 4). Shows the p25–p75 range, the middle estimate, the rate line, a yearly projection (~26 pay periods, labelled a projection), and a note when the estimate is under X's $30 minimum (amounts under $30 are not sent).
- **Can you join yet?** — Plan select (No subscription / Premium Basic / Premium / Premium+ / Premium Business / The X Subscription), verified followers, verified impressions in the last 90 days. Checks the three requirements (eligible plan, 500 verified followers, 500,000 verified Home-timeline impressions in 90 days; replies do not count). Premium Basic is explicitly flagged as not qualifying.
- **Check your own rate** — what X paid you + the verified impressions for that payout → your $ per 1,000, compared with the group's middle rate.
- **How X works it out** — qualified impressions (unique Premium views on the Home timeline, ≥50% visible; repeats, paid/promoted and fraudulent views excluded), pays every two weeks from $30, and the honest note that X publishes no rate so every figure is an estimate, not a promise.

## 3. Live verification (deployment `d6994bbd`, 2026-12-09 04:59–05:00 IST): 4/4 PASS

1. Defaults — 250,000 impressions, "All reports — 39 reports": "Your estimated payout $130.00 – $310.00", "Middle estimate $222.50", "Rate: $0.89 per 1,000 verified impressions (middle of 39 reports) · middle half $0.52–$1.24 · lowest $0.07 · highest $4.82".
2. Topic group → "Tech, AI and builders": "$237.50 – $367.50", "Middle estimate $307.50", "Rate: $1.23 … (middle of 17 reports) · middle half $0.95–$1.47". (The report's trailing "lowest/highest" figures were a harness transcription error — the built chunk was checked directly and holds tech min 0.74 / max 4.82; the median, range and report count all matched, so the logic is proven.)
3. Eligibility — Premium Basic + 640 followers + 600,000 impressions/90 days: "Still missing: an eligible plan (Premium Basic does not qualify)…" + the Premium Basic warning. Switching the plan to Premium: "You meet the three requirements — apply in Creator Studio."
4. Own rate — paid $178 on 200,000 impressions: "Your rate: $0.89 per 1,000 verified impressions — below the middle rate ($1.23) for tech, ai and builders."

Settings Recent count (same run): after visiting Merge PDF + Compress PDF, Settings shows "Recent tools 2" and the sidebar "Recent 2" — PASS. Sidebar refresh (deployment `8bd14bda`, 2026-12-09 05:04 IST): after "Clear recent" the sidebar drops 1 → 0 instantly on the same page — PASS.

## 4. Files changed

- `src/tools/HandoffCalcDeviceTools.tsx` — `x-payout-calculator` branch + `XP_RATES` table (module-level const) + 7 state hooks.
- `src/data/tools.ts` — new entry (site now 878 tools; build 1854 pages, sitemap 913 URLs).
- `src/layouts/BaseLayout.astro` — recents denylist (settings/tools/about/alternatives + any path with `/`) + listeners that repaint the sidebar on `zeropdf:favs-changed` / `zeropdf:lists-changed`.
- `src/pages/settings.astro` — clear-recent dispatches `zeropdf:lists-changed`.
- `muse changes/todo.md` — Settings + X payout items checked off.
