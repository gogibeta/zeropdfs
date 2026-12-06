# 17th changes — UI overhaul part 1: PDF editor rebuilt to the backbencher look, blue primary buttons site-wide, home page rewritten (best of utils.sbs + backbencher)

## Design references (studied live, rendered pages — not HTML shells)

- Backbencher (`~/workspace/zeropdfs-audit/backbencher-design-study.md`):
  fixed ~255px left sidebar, warm off-white bg, huge serif headings,
  blue accent (#2563eb), white cards rounded 12–16px, sticky horizontal
  toolbar (icon + label pills, active = light-blue pill), thumbnails as a
  horizontal strip ABOVE the canvas, right panel ~300px white card with a
  solid blue download button below it, black "Got a file?" band with 3
  steps + white drop card, "Most used" numbered cards, numbered category
  sections.
- utils.sbs (same study file): sticky header, warm cream bg, orange-red
  accent, "Spin to browse" catalogue wheel, "The top shelf" popular
  cards, "WORKBENCHES" studio cards, "The short answers" FAQ accordion,
  big white "START ANYWHERE — One tab. Every small job." CTA card, footer
  badges (0 bytes uploaded, No sign-up, Free forever, Runs in your
  browser). No file-drop area on their home; primary buttons are black.

## PDF editor rebuilt (`src/tools/EditAnnotateTools.tsx`, pdf-editor branch)

- File bar on top: "PDF Editor" + file name · size · page count + a
  "Change file" button (clears the file/thumbnails and scrolls to the
  dropzone).
- Sticky horizontal toolbar (white rounded card, pins to the viewport top
  on scroll): row 1 — Select, Text, Image, Sign, Box, Ellipse, Line,
  Arrow, Draw, Highlight, Whiteout | Undo/Redo | zoom − / % (click = fit)
  / + | ‹ page n/N ›; row 2 — Strike, Underline, Link, Stamp, Field:
  Text/Check/Dropdown/Radio, Remove image. Icon + label, active tool =
  light-blue pill (`bg-blue-100 text-blue-700`).
- Thumbnails: the left rail is GONE — now a horizontal strip directly
  above the canvas (active page = blue border).
- Canvas: centred in a light-grey workspace, thin border + soft shadow.
- Right panel: white rounded card (~320px) holding the selected-line /
  selected-overlay / tool-settings + How to use + Find & Replace content;
  below it ONE solid blue "Apply changes" button (the generic bottom
  Apply is hidden for pdf-editor) with a note ("Add something to the page
  to enable the download." / "N edit(s) kept across pages — Apply
  downloads a new PDF…").
- Accent: indigo → blue throughout the editor (hint bar, draft rect,
  text-overlay border). All editing behaviour unchanged (in-place text
  editing, drag-to-move, overlays, page ops).
- How to use step 3 now says "Pick a tool in the toolbar above".

## Blue primary buttons site-wide (`src/index.css`, `Layout.tsx`, `SmartDropIsland.tsx`, `SearchIsland.tsx`)

- `.btn-primary` was black by design (`bg-[#1a1917]`, hard shadow) — the
  live test flagged the editor's Apply button as black where the brief
  called for blue. Changed to solid blue `#2563eb` (hover `#1d4ed8`),
  white text, no hard shadow. This is the backbencher standard and now
  applies to every primary button on the site.
- The dropzone "Choose file" buttons (DropZone + SmartDropIsland) had
  their own hardcoded black styling — changed to the same blue.
- Hero search (`SearchIsland` hero variant): solid blue "Find a tool"
  button attached at the input's right end (focuses the input); search
  icon + focus ring indigo → blue.

## Home page rewritten (`src/pages/index.astro`)

Combination of the best of both references, own implementation:
- Hero: green-dot pill "● local — runs in your browser", huge serif
  headline "868 tools. For your files.", subtext, big search + blue
  "Find a tool" button, three reassurance lines, popular-tool chips.
- Black band "Got a file? Start there." — 3 numbered steps (01 Drop /
  02 Match / 03 Go) + white drop card holding SmartDropIsland (routes the
  file to the right tool).
- "Most used." — 18 numbered cards (01–18) with name, description and
  category tag.
- "All 868, by category." — hub grid (13 categories) + 13 numbered
  category sections (01–13), 8 featured tools each.
- "The short answers." — FAQ accordion, 6 own questions (free, uploads,
  offline, watermark, install, limits), native `<details>` (no JS).
- "START ANYWHERE — One tab. Every small job." — CTA card with a blue
  "Browse all 868 tools ↗" button (anchor to #browse).
- Headings use the system serif stack (`font-serif`) for the backbencher
  look — the site font is Space Grotesk/Plus Jakarta Sans, which has no
  serif.

## Passport follow-ups (watchdog gap + live-test observations)

- Same-tab stale preview (found by the watchdog): `renderPassportPreview`'s
  `!cut.face` branch returned without clearing the canvas, so a previous
  run's framed photo lingered under "No face detected" on a reused tab.
  Fix: clear the canvas to white in that branch (already in the file when
  the watchdog reported it; stale comment above it corrected). Live
  verified PASS same-tab on `450a8c24` (person2 framed photo → photo.jpg
  run → blank white, no Download).
- New upload now clears the old result AT UPLOAD TIME (new `useEffect` on
  `files` for passport-photo-maker: resets status/compliance/ready/hasFace,
  clears the cached cutout and the canvas). Before this, the old "Created"
  status + Download button stayed after uploading a new photo until Run —
  and Download would have downloaded the OLD photo's passport.
- Removed the "(raw kps: …)" diagnostic keypoints text from the face-detected
  status (`faceNoteFor`) — it was user-visible debug noise.

## Live verification (deployment `ad001073`)

Home page (2026-12-06 18:23–18:25 IST): ALL elements confirmed — hero
(serif headline, green-dot pill, search + blue Find button, reassurance
lines, 18 chips), black band (3 steps + white drop card with blue
"Choose file"), Most used 18 numbered cards, hub grid (13 categories)
+ 13 numbered sections with 8 cards each, FAQ (clicked "Are the tools
really free?" — answer opened, "+" became "×", others stayed collapsed),
CTA card with blue button. No overlap or overflow at 1920px.
Editor (deployment `03dab094`, 2026-12-06 18:09–18:10 IST): layout all
confirmed (file bar, sticky 2-row toolbar, blue-pill active tool,
horizontal thumbnail strip, centred canvas, right panel + ONE Apply
button, old vertical rail gone, no overflow). Functional: clicked the
"COURSE NAME" line, changed it to "COURSE NAME TEST", Apply → downloaded
1.0 MB edited PDF; verified offline by text extraction (valid %PDF-1.7,
"COURSE NAME TEST" present).
Passport (deployment `ad001073`): person2 completes, status has NO
"(raw kps" text; new photo.jpg upload clears the old result BEFORE Run
(status replaced, Download gone, preview blank); Run → "No face detected",
blank preview, no Download.
Deployments: `03dab094` (editor rebuild), `649a0851` (blue primary),
`450a8c24` (canvas clear), `ad001073` (home rewrite + passport
upload-reset + raw-kps removal) — live on zeropdfs.pages.dev.

## Still pending (unchanged — next in line)

- Every tool's UI vs backbencher.site (ALL pages, mobile + desktop +
  tablet) + utils repo ideas — the big remaining overhaul item.
- DownloadBar / "Your file is ready" toast redesign.
- "ALL React pages to the same look" (scope widened) — editor + home
  done; the rest of the tool pages still to do.
- Schema rebuild, GTA ×6, Discord, IMG batch, PDF/MISC, final sweep —
  all in todo.md.
