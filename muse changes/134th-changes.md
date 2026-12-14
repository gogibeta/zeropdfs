# Batch 134 — brokefounder pack part 25: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 25 min (last beat 20:07 IST, batch 133),
checked 20:32 IST, no browser task or subagent running. SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, risk-register onward).

Dedupe by function against our 1060 tools: none of the six existed by slug
or function (rule-of-72 is a different tool). Six new tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device, saved in
the browser only:

- **risk-register** — risks with category, likelihood and impact 1-5,
  status (open/mitigating/accepted/closed), owner, mitigation plan and
  review date; score = likelihood x impact, levels low 1-4 / medium 5-9 /
  high 10-16 / critical 20-25; clickable 5x5 heat map filter, top-5
  risks, critical/high counts, reviews due in 30 days, no-owner/no-plan
  counts, category/status filters, include-closed toggle, sorted register
  table, add/delete, Markdown copy/download, CSV and JSON backup.
- **roadmap-builder** — title, Now/Next/Later or Q1-Q4 columns (switching
  keeps cards, fourth-column cards move to Later), cards with description,
  theme and status (idea/planned/in progress/blocked/shipped), move between
  columns and reorder with arrow buttons, editable themes with colours and
  card counts, PNG export (1600px wide, 1920 for quarters, height fits
  every card), Markdown copy/download.
- **round-sizing-calculator** — cash, net burn, revenue and growth,
  spending grows with quarterly hires (joining months 1, 4, 7…) or a
  monthly percentage, runway target, safety buffer, pre-money; raise =
  smallest amount keeping cash above zero through the target month plus
  buffer, dilution, cash-runs-out month, runway with the raise,
  month-by-month revenue/spending/net burn/cash table, presets, copy.
- **rule-of-40-calculator** — revenue growth plus profit margin against
  the 40 bar, growth needed at the current margin, margin needed at the
  current growth, presets, copy.
- **runway-calculator** — cash, monthly expenses, monthly revenue and
  revenue growth; whole months of runway, net burn, zero-cash date,
  runway without growth, start-raising-by (6 months before zero),
  never-runs-out case, presets, copy.
- **saas-quick-ratio** — new, expansion, churned and contraction MRR;
  ratio = added / lost with efficient-growth (>=4) / leaky / shrinking
  verdicts, net new MRR, lost per dollar added, added needed to reach 4,
  most losable while keeping 4, presets, copy.

1066 tools total.

## Proof
- Build exit 0 (2345 pages, sitemap 1212), harden exit 0, bare-name 0 for
  every new identifier (RiskRegisterTool134 / RoadmapTool134 /
  RoundSizingTool134 / RuleOf40Tool134 / RunwayTool134 /
  SaasQuickRatioTool134 and helpers) in the built DevRelTools chunk.
  All 6 pages in dist and sitemap.
- Default maths cross-checked against the source logic: round sizing
  raise $2,518,098 for 18 months (cash needed $2,398,415, need
  $2,098,415 before the 20% buffer, dilution 17.3% at $12M pre-money);
  runway 15 months with 5% growth vs 14 without, zero cash March 2028;
  quick ratio 4.62 ($12,000 added, $2,600 lost); rule of 40 score 50%.
- Deployed production b944eca0. Cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — risk register "11 open risks,
  1 closed. Highest: Runway under 9 months, score 20 (critical)";
  roadmap 9 cards Now/Next/Later 3 each; round sizing and runway lines
  as above; rule of 40 passes at 50%; quick ratio 4.62 (first load
  briefly 404'd, reload loaded correctly).
