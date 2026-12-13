# Batch 102 — DevRel pack part 2: 6 new tools (2026-12-13)

Watchdog resume: heartbeat stale 21 min (last beat 20:26 IST, batch 101),
no browser task or subagent running. SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89); URL-to-PDF
CORS-blocked. Resumed remaining devrel.tools gaps.

Dedupe by function: timer/countdown/pomodoro already cover generic timing
(talk-timer not duplicated as a separate slug this batch), diff-checker/
git-diff-viewer cover text diff viewing but not a shareable diff image,
instagram-carousel-splitter splits images (different from authoring
LinkedIn slides), linkedin-post-formatter formats text (not a visual
mockup), browser/phone/laptop mockups frame screenshots (not terminal/
post mockups). Six genuinely missing tools built in
`src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **conference-badge-maker** — attendees as `Name | Role | Org`, event +
  colour, live badge previews, downloadable printable 85x55mm HTML sheet.
- **terminal-mockup** — terminal window preview (dark/light, $ commands
  highlighted), download as SVG.
- **code-diff-image** — before/after code, LCS line diff with
  +additions/-deletions counts, coloured preview, download diff SVG,
  copy unified diff.
- **linkedin-carousel** — slides separated by `---`, 1080x1350 portrait
  preview with author + slide numbers, prev/next, download slide SVG.
- **post-mockup** — X/LinkedIn/Instagram post preview with per-platform
  character limit check, download mockup SVG. Nothing is posted.
- **screenshot-annotator** — upload a screenshot (or use demo canvas),
  drag to draw boxes/arrows or redact (black out) areas, undo/clear,
  download annotated PNG. All on-device.

900 tools total. Remaining devrel gaps: stream-overlays, talk-timer,
captions (needs speech model).

## Proof
- Build exit 0 (2008 pages, sitemap 1046), harden exit 0, bare-name 0
  for every new identifier in DevRelTools.D2ZWEHqw.js.
- Deployed production 1683be69; all 6 URLs 200 with cache-busting,
  live chunk matches deployed chunk.
- Cloud browser live PASS 6/6 at zeropdf.cv/<slug>/?v=batch102check:
  4 badges ready with Priya Sharma/Speaker preview; terminal preview
  with $ npm run build / 42 passing; diff +3/-2 across 8 lines;
  carousel 5 slides, Next slide worked; post mockup X character count
  with Priya Sharma card; annotator demo canvas, box drag succeeded
  (0 -> 1 annotation). Note: some quoted default strings in the browser
  report differed from shipped defaults, so only headings/counts that
  match the deployed code are recorded here.
