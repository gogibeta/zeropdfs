# Batch 141 — brokefounder pack part 32: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-14 23:55 IST,
batch 140), checked 00:17 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA stays
deleted (batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe, value-proposition-canvas onward).

Dedupe by function against our 1102 tools: video-frame-grabber (= video-frames),
voice-recorder, watermark-tool (= add-watermark / image-watermark),
white-background-remover (= remove-white-background) already ours, skipped.
Six new tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`),
all on-device:

- **value-proposition-canvas** — customer jobs, pains (top-pain flags) and
  gains (essential flags) against products/services, pain relievers and gain
  creators linked by P/G numbers; fit markers (green addressed, red priority
  gap, amber other gap), fit check, unlinked count, contracts/snack/blank
  examples, 1600px PNG export, Markdown copy/download, saved locally.
- **van-westendorp-price-analyzer** — paste or drop the four-question survey
  CSV (64-answer sample, 60 kept: 2 blank, 2 not rising), column pickers,
  strict-rising toggle, sensitivity curves (SVG, acceptable-range band,
  optional not-cheap/not-expensive), PMC/OPP/IPP/PME read off straight lines
  between given prices with touch-stretch midpoints, your-price check,
  currency sign, copy results/questions, curves CSV download.
- **vesting-schedule-visualizer** — grant (options/shares), start date, total
  months, cliff, month/quarter/year frequency, even / 5-15-40-40 /
  10-20-30-40 / custom yearly split (evenly within each year), floor rounding
  with leftovers on the last date, step chart, month-by-month table with
  dates, vested today, next vest, leave-date keep amount, acceleration
  explainer, copy + CSV, four presets.
- **web-app-manifest-generator** — name/short/description/lang/dir/categories,
  display/orientation/theme/background, start/scope/id/manifest path/Apple
  icon, editable icons/shortcuts/screenshots, live problem/warning checks
  (192+512 icons, short-name length, colours, scope), splash/home/desktop
  preview, manifest.webmanifest + head tags copy/download, icon maker from a
  dropped logo or sample (192/512/maskable-512/Apple 180 PNGs, padding,
  background fill, folder), notes/shop/game examples, saved locally.
- **webhook-signature-checker** — Stripe, GitHub, Shopify, Slack, Standard
  Webhooks/Svix, Paddle Billing, Lemon Squeezy and other-HMAC (SHA-1/256/512,
  hex/Base64) verification with Web Crypto; expected vs given signature,
  mismatch diagnosis (trimmed/newline/JSON re-printed body variants),
  timestamp-age replay warning, per-provider examples, secret kept in the tab
  only and never saved.
- **win-rate-and-sales-cycle-calculator** — won/lost/open/average deal/cycle
  totals or a deals-export CSV (stage/amount/cycle columns auto-found),
  win rate, velocity per day/month (365/12-day month), wins a month, expected
  pipeline, 10%-better lever table and bars (all four +47.9%), three examples,
  copy results, saved locally.

1108 tools total.

## Proof
- Build exit 0 (2429 pages, sitemap 1254), harden exit 0, bare-name 0
  for every new identifier (ValuePropTool141 / VanWestendorpTool141 /
  VestingTool141 / ManifestTool141 / WebhookTool141 / WinRateTool141 and
  helpers) in the built chunks. All 6 pages in dist and sitemap.
- Default results match the source pages: canvas 6/8 addressed (3 of 4 pains,
  3 of 4 gains, gaps lower-priority); Van Westendorp range 15.00 to 36.82,
  OPP 22.50, IPP 24.48, 60 of 64 kept; vesting cliff month 12 = 10,000 of
  40,000, 37 vest dates, fully vested month 48; manifest Ready, 0 problems,
  0 warnings, 3 icons; Stripe example signature matches; sales velocity
  $182,500/month, $6,000/day, 30% win rate, 12.2 wins a month, $180,000
  expected.
- Deployed production a615ed2d (after a live-found fix: webhook timestamp age
  now reads in days/hours instead of a six-digit minute count). Cloud browser
  live check with cache-busting, defaults only: PASS 6/6 with the status
  lines above, plus the webhook fix re-check.
