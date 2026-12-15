# Batch 180 — utils.sbs pack part 30: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 32 min (last beat 2026-12-16 00:45 IST,
batch 179), checked 01:17 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 30.

Dedupe by function against our 1334 tools: the only mockups that
existed were browser/laptop/phone/terminal/post. No t-shirt, book-cover,
business-card, billboard, packaging-box or tote-bag mockup existed
anywhere. social-font-generator checked and skipped —
fancy-text-generator covers it; ringtone-maker left for an audio batch.
Six genuinely missing mockups in `src/tools/DevRelTools.tsx` (module
`zp-devrel`) sharing one native canvas scene renderer, all on-device,
with a built-in sample design or the user's own uploaded artwork
(cover-cropped to the print area), headline/sub-line, artwork and
background colours, artwork size, and PNG download:

- **tshirt-mockup** — print area on a clean tee silhouette.
- **book-cover-mockup** — standing book with spine and page edges.
- **business-card-mockup** — studio card with a second card behind.
- **billboard-mockup** — roadside board on poles over a ground scene.
- **packaging-box-mockup** — front/side/top product box.
- **tote-bag-mockup** — canvas tote with handles.

1340 tools total.

## Proof
- Build exit 0 (2893 pages, sitemap 1487), harden exit 0, bare-name 0
  for every new identifier (MockupTool180 / TshirtMockupTool180 /
  BookCoverMockupTool180 / BusinessCardMockupTool180 /
  BillboardMockupTool180 / PackagingBoxMockupTool180 /
  ToteBagMockupTool180 / drawMockup180 / drawArt180 / wrapLines180 /
  scaledRect180 / MOCKUP_CFG180) in the built chunks. All 6 pages in
  dist and sitemap. GitHub registry and todo checked first: identical
  to local, no other-agent additions since batch 179.
- Deployed production e36ae15a; cloud browser live check with
  cache-busting, defaults only: PASS 6/6, canvas preview visible on
  each — "Mockup ready — T-Shirt Mockup, 1200 × 900 PNG with built-in
  sample artwork" (and the same form for Book Cover, Business Card,
  Billboard, Packaging Box and Tote Bag).
- Next: utils.sbs part 31 / devykit / oddsockit dedupe-build.
