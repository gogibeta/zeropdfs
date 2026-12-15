# Batch 170 — utils.sbs pack part 20: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 24 min (last beat 2026-12-15 18:08 IST,
batch 169), checked 18:32 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 20.

Dedupe by function against our 1274 tools: tiktok-script-generator
writes the spoken script, not the caption under the video;
youtube-title-tag-optimizer checks title length, it does not build a
tag list; seo-title-generator and meta-description-generator create
new text, neither checks an existing title or description for pixel
width and truncation; invoice-generator builds the document, it does
not total tax, discount and fees on their own; random-number draws one
whole number under a million, not decimals in a chosen range at a
chosen precision. Six genuinely missing tools in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device,
generators seeded so a set can be re-checked:

- **tiktok-caption-writer** — six captions with hooks and hashtags,
  each counted (TikTok folds around 80 characters).
- **youtube-tag-generator** — tag list from topic and keywords, kept
  inside YouTube's 500-character limit.
- **seo-title-checker** — length, estimated pixel width against the
  ~580px Google shows, keyword position, number and caps checks,
  score /100.
- **seo-meta-checker** — meta description length, pixel width against
  ~920px, keyword and call-to-action checks, score /100.
- **invoice-total-calculator** — line items with discount first, tax
  on the discounted amount, plus a flat fee.
- **random-decimal-generator** — seeded decimals in a chosen range at
  a chosen precision (0–10 places).

1280 tools total.

## Proof
- Build exit 0 (2773 pages, sitemap 1426), harden exit 0, bare-name 0
  for every new identifier (TiktokCaptionTool170 / YoutubeTagsTool170 /
  SeoTitleCheckTool170 / SeoMetaCheckTool170 / InvoiceTotalTool170 /
  RandomDecimalTool170 / tiktokCaptions170 / youtubeTags170 /
  seoTitleCheck170 / seoMetaCheck170 / invoiceTotal170 /
  randomDecimals170 / num170 / px170 / money170) in the built chunks.
  All 6 pages in dist and sitemap.
- Deployed production f9263460; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "TikTok captions ready — 6
  captions generated, longest is 119 characters"; "YouTube tags ready
  — 19 tags generated, 486 of 500 characters used"; "SEO title checked
  — 55 characters, about 484 pixels, score 100/100"; "Meta description
  checked — 139 characters, about 846 pixels, score 100/100"; "Invoice
  total ready — ₹59,972.00 due on 3 lines"; "Random decimals ready —
  10 numbers generated, first is 0.6011".
- Next: utils.sbs part 21 / devykit / oddsockit dedupe-build.
