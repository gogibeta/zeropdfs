# Batch 131 — brokefounder pack part 22: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 30 min (last beat 18:18 IST, batch 130),
checked 18:47 IST, no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch 89);
URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, price-increase-impact-calculator onward).

Dedupe by function against our 1042 tools: none of the six existed.
privacy-policy-generator was expected to be SAME but no policy generator
existed (only privacy-scanner / CSP builder), so it was built.
product-events-funnel is a CSV events funnel (users per step from an event
log), not the stage-count funnel-calculator. Six new tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **price-increase-impact-calculator** — customers, current/new price,
  expected churn % (slider + input); MRR today/after, monthly and yearly
  difference, break-even churn (1 − old ÷ new), verdict, presets
  (+30% few leave, doubling), copy results.
- **pricing-table-builder** — 2–4 tiers (name, description, monthly/yearly
  price with 0 = Free and word prices like Custom, included/excluded
  features, CTA text/link), highlighted tier, currency + position, accent
  colour, light/dark background, monthly/yearly switch with saving badge,
  set-yearly-from-discount, editable labels, phone/tablet/desktop live
  preview, one self-contained HTML file to copy/download.
- **privacy-policy-generator** — company/product/site/email/address,
  regions (EU-UK GDPR, California CCPA, elsewhere), what you collect
  (accounts, payments, analytics, cookies, newsletter, support, logs),
  provider names, analytics/ad cookies, service providers list
  (Name | role | where), transfers + safeguards, per-use legal bases,
  retention periods, child age line, sell/share flag, DPO/EU/UK reps;
  plain-language policy in Markdown or HTML, copy/download, with a
  not-legal-advice warning.
- **pro-rata-rights-calculator** — ownership as % or shares, fully
  diluted shares, round size, pre-money, partial-take %, super pro rata
  target %; pro rata amount, post-money, price per share, new shares,
  skip/partial/full/super scenario table, most-they-could-own, presets.
- **product-events-funnel** — sample event log (400 fictional users) or
  your own CSV upload (.gz supported) / paste; auto-detected
  user/event/timestamp columns with pickers, up to 10 reorderable steps,
  conversion window (1h–90d/none), strict or any order, furthest-attempt
  counting, users/conversion/drop-off/median-time table, biggest leak,
  events-in-file table, step-table and users-by-furthest-step CSV
  downloads. Events are never saved or uploaded.
- **product-hunt-launch-kit** — name/tagline/description counters
  (40/60/260), launch date + your time zone with DST-exact 12:01 am
  Pacific start, hour-by-hour launch-day plan in your time and Pacific,
  first-comment builder, maker checklist (8), image sizes (1270×760
  gallery, 240×240 thumbnail) with on-device image dimension checker,
  pre-launch checklist (15), whole kit as Markdown copy/download.

1048 tools total.

## Proof
- Build exit 0 (2309 pages, sitemap 1194), harden exit 0, bare-name 0 for
  every new identifier (PriceIncreaseTool / PricingTableTool /
  PrivacyPolicyTool / ProRataTool / ProductEventsFunnelTool /
  ProductHuntTool and helpers) in the built DevRelTools chunk. All 6 pages
  in dist and sitemap, all 6 HTTP 200 on zeropdf.cv with cache-busting
  (pricing-table-builder 404'd once on a stale edge copy, 200 on retry and
  on the deployment URL).
- Default maths cross-checked: price increase +$3,064 MRR ($11,600 →
  $14,664, 376 kept, break-even 25.6%); pricing yearly saves up to 17%
  (Pro $19/mo, $190/yr); pro rata $1,000,000 keeps 10% ($50M post,
  $4.0000/share, skip → 8%, super for 12% = $2,000,000); funnel sample
  400 entered, 12 converted (3%), biggest drop teammate_invited →
  plan_upgraded 78.9%; Product Hunt name 8/40, tagline 41/60, description
  235/260, launch Tue 15 Dec 2026 1:31 pm IST = 12:01 am Pacific.
- Deployed production 4a5bfea3. Cloud browser live check with
  cache-busting, defaults only: PASS 6/6, status lines and default
  numbers as above.
