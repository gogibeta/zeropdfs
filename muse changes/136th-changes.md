# Batch 136 — brokefounder pack part 27: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale ~21 min (last beat 21:12 IST, batch 135),
checked 21:32 IST, no browser task or subagent running. SignValid live
test blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
(brokefounder.com dedupe, secondary-sale-calculator onward).

Dedupe by function against our 1072 tools: semver-calculator,
slug-generator and sql-formatter already ours, sitemap-generator is our
sitemap-xml-generator, serp-snippet-preview is PARTIAL vs our
meta-og-serp-preview (missing part stays an open gap) — all skipped, so
sla-response-time-calculator was taken as the sixth. Six new tools built
in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device, saved
in the browser only:

- **secondary-sale-calculator** — shares held/to sell, fully diluted
  count, latest preferred price, sale price as a discount or set price,
  placeholder tax; proceeds before/after tax, stake before/after, share
  of stake sold, implied company value at both prices, before/after
  table, presets, copy.
- **security-txt-generator** — RFC 9116 builder with live checks:
  domain, contacts (email/https/phone become mailto/https/tel), expires
  (blank = one year, 3/6/12-month shortcuts, past and over-a-year
  flagged), encryption (https or openpgp4fpr), policy, acknowledgments,
  preferred languages, canonical auto-filled from the domain, hiring,
  CSAF, comment note; copy and download.
- **sensitivity-table** — runway / LTV / profit / MRR after N months /
  CAC payback presets plus a custom formula read by a small parser
  (names, + - * / ^, brackets, min/max/round/abs, never run as code);
  row/column variable with start/step/count, green/amber/red thresholds
  with higher- or lower-is-better, base cell outlined, green/red counts,
  swing per input, CSV copy/download. Runway with no burn shows
  "No burn".
- **server-log-analyzer** — Nginx/Apache combined or common access log
  by file (.log/.txt/.1/.gz), paste, or the built-in two-day sample
  (4,272 requests, 1 unreadable line); requests per hour split
  browsers/bots/no-UA, status codes, top paths (query strings grouped
  or kept), top 404s, referrer hosts, bots by name and kind (search
  engine, AI crawler, SEO tool, link preview, monitoring, script),
  browsers with phone share, top IPs with masking, all/browsers/bots
  table filter, all-tables CSV. The log is never stored or sent.
- **shopify-orders-analyzer** — Shopify orders CSV by file, paste, or
  the built-in sample (165 counted orders, June–November 2026); grouped
  by order Name with totals from the first row that has them, cancelled
  and voided left out; revenue, net of refunds, AOV, AOV before
  shipping/tax, customers, repeat rate, code share, shipping/tax,
  revenue by month with new vs repeat customers, top products by
  revenue or units, discount codes with AOV with/without a code, top
  countries, financial-status counts, one-row-per-order/months/products
  CSV downloads. Emails only counted, never listed.
- **sla-response-time-calculator** — ticket received time in team or
  customer zone, ~66 time zones each, business hours following either
  clock with presets (9–5, 9–6, 8–8 Mon–Sat, 24h Mon–Fri, 24/7) and
  per-day open/close/closed, holidays, editable priorities with
  first-response and resolution targets typed as 1.5, 1:30 or 30m;
  exact deadlines in both zones (daylight saving included), copy due
  times.

1078 tools total.

## Proof
- Build exit 0 (2369 pages, sitemap 1224), harden exit 0, bare-name 0 for
  every new identifier (SecondarySaleTool136 / SecurityTxtTool136 /
  SensitivityTool136 / ServerLogTool136 / ShopifyTool136 / SlaTool136
  and helpers) in the built tools chunk. All 6 pages in dist and sitemap.
- Default maths match the source pages exactly: secondary sale $960,000
  before tax, $720,000 after 25%, 25% to 22.5%, $38.4M implied;
  sensitivity base runway 12.5 months, table 7.1–50 months, 6 green /
  4 red cells, swings 16.7 and 6.7 months; SLA High first response
  Fri 4 Dec 12:30 London / 07:30 New York, resolution Mon 7 Dec 16:30 /
  11:30, from Thu 3 Dec 16:30.
- Deployed production abcc2a2e, then 92803241 after removing a duplicated
  status sentence on sensitivity-table and server-log-analyzer found in
  the live check. Cloud browser live check with cache-busting, defaults
  only: PASS 6/6, plus PASS 2/2 on the fix — secondary $960,000 /
  $720,000 / 25% to 22.5%; security.txt ready for acme.com, 2 contacts,
  expires 2027-12-14; sensitivity base 12.5 months, 7.1–50 across the
  table; server log 4,272 requests, 22% bots led by Googlebot (146),
  176 4xx / 5 5xx, 74 MB, 444 IPs; Shopify AOV $80.99, 165 orders,
  84 customers, $13,363 revenue, 58.3% repeat; SLA High due Fri 4 Dec
  12:30 London / 07:30 New York, resolution Mon 7 Dec 16:30 / 11:30.
