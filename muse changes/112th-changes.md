# Batch 112 — brokefounder pack part 6: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 20+ min (last beat 2026-12-14 02:27 IST,
batch 111), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe; GitHub todo.md verified byte-identical
to local before building).

Dedupe by function against our 950 tools + slugAliases: cron-expression-
builder is covered by cron-helper/cron-next-runs/cron-expression-parser,
css-shadow-generator by css-shadow, csv-deduplicator by csv-duplicates/
csv-cleaner, csv-viewer by csv-studio (editable table). Six genuinely
missing tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **cookie-banner-generator** — position (bar/left/right/center), colours,
  title/message, policy link, equal accept/reject buttons, analytics/
  marketing/preferences categories, remember-months, cookie name,
  reopen "Cookie settings" button, Google consent mode v2 signals;
  live interactive preview + copy/download one self-contained snippet
  that activates `data-category` scripts only for allowed categories.
- **cost-per-hire-calculator** — editable sourcing channels (total spend,
  per hire, or % of first-year salary), software/checks/travel/other
  external, recruiter + interviewer hours × hourly cost, onboarding per
  hire; cost per hire, external/internal split, share of salary with
  lean/moderate/expensive verdict, per-channel cost with shared costs
  spread evenly, where-the-money-goes breakdown, CSV download.
- **csp-header-builder** — tick what the site loads (own scripts, GTM,
  GA4, Stripe, YouTube, Google Fonts, data: images), inline-script mode
  (none/nonce/hashes/unsafe), strict-dynamic, unsafe-eval, inline styles,
  own image/API/frame hosts, frame-ancestors, upgrade-insecure-requests,
  report-only + report endpoint, extra directives; output for HTTP
  header, Nginx, Apache, Netlify, Vercel, Cloudflare Worker and meta tag,
  per-directive explanation, and a risk check for a pasted existing policy.
- **csv-anonymizer** — paste or load a CSV; personal columns auto-detected
  by header and value patterns (email, phone, IP, date of birth, name,
  address, postcode, ID); per-column mask/hash/fake/generalise/remove/keep,
  before/after preview, untreated-column warning, copy/download.
- **csv-merger** — stack 2+ CSVs with columns aligned by header name
  (missing columns left empty, optional Source file column) or join two
  files on a shared column (left/inner) with matched/unmatched counts;
  preview, copy, download.
- **csv-pivot-table** — group by any column, sum/count/average/min/max of
  a value column, sorted groups, grand total, bar chart, pivot CSV and
  Markdown export; currency signs, thousands separators, 1.234,56 and
  (negatives) parsed.

956 tools total.

## Proof
- Build exit 0 (2120 pages, sitemap 1102), harden exit 0, bare-name 0
  for CookieBannerTool / CostPerHireTool / CspTool / CsvAnonymizerTool /
  CsvMergerTool / CsvPivotTool / parseCsvText / anonValue / csvNum in
  DevRelTools.Rgbd2RkI.js. All 6 pages in dist and sitemap.
- Deployed production 6dd72c3f; production page references the same
  DevRelTools.Rgbd2RkI.js chunk as the local build. Cloud browser live
  PASS 6/6 with cache-busting: cookie preview accept/reject equal,
  Reject-all status "none — necessary only", consent signals denied;
  cost per hire $10,283, Moderate, 10.8% of $95,000, total $61,700;
  CSP report-only with googletagmanager.com, js.stripe.com and
  nonce-{RANDOM}; anonymizer 5 rows, raw email absent (hashed);
  merger 9 rows out, coupon column missing-from-some note; pivot
  4 groups, North America 1,484.84, grand total 2,954.69.
