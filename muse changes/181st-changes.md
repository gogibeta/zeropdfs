# Batch 181 — utils.sbs pack part 31: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 33 min (last beat 2026-12-16 01:29 IST,
batch 180), checked 02:02 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 31.

Dedupe by function against our 1340 tools: x-post-mockup,
linkedin-post-mockup and instagram-post-mockup are SAME as post-mockup
(covers X/LinkedIn/Instagram), youtube-thumbnail-mockup is SAME as
youtube-thumbnail-previewer, browser-window-mockup is SAME as
browser-mockup — all skipped, not duplicated. Six genuinely missing
mockups added to the batch-180 canvas scene renderer in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device, with a
built-in sample design or the user's own uploaded artwork
(cover-cropped), headline/sub-line, artwork and background colours,
artwork size, and PNG download:

- **app-store-screenshot-mockup** — phone on an App Store style listing card.
- **play-store-screenshot-mockup** — phone on a Google Play style listing card.
- **desktop-monitor-mockup** — monitor with stand.
- **dual-monitor-mockup** — two-monitor desk setup.
- **poster-wall-mockup** — framed poster on a gallery wall.
- **tablet-mockup** — portrait tablet.

1346 tools total.

## Proof
- Build exit 0 (2905 pages, sitemap 1493), harden exit 0, bare-name 0
  for every new identifier (AppStoreScreenshotMockupTool181 /
  PlayStoreScreenshotMockupTool181 / DesktopMonitorMockupTool181 /
  DualMonitorMockupTool181 / PosterWallMockupTool181 /
  TabletMockupTool181) in the built chunks. All 6 pages in dist and
  sitemap. GitHub registry/todo checked first via the Gogibeta helper.
- Deployed production a80f2ba3; cloud browser live check with
  cache-busting, defaults only: PASS 6/6, canvas preview visible on
  each — "Mockup ready — App Store Screenshot Mockup, 1200 × 900 PNG
  with built-in sample artwork" (and the same form for Play Store
  Screenshot, Desktop Monitor, Dual Monitor, Poster Wall and Tablet).
- Next: utils.sbs part 32 / devykit / oddsockit dedupe-build.
