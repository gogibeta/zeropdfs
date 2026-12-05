# USER TODO — everything you asked for, and whether it is done

Rule: an item is DONE only when it is live on zeropdfs.pages.dev and verified
there. Code written but not deployed is NOT DONE. This file is the single
list of your requests; the audit fix-list (`full-fix-list.md`) is separate.

Updated: 2026-12-06 ~02:02 IST.

## Batch 14 (ordered 2026-12-06 00:03 IST)

- [ ] **Passport Photo Maker — eye line still wrong.** Rebuilt with AI cutout,
  outfits, sizes, 4x6 sheet. Preview + suit fixed. Eye line sits on the
  forehead, not through the eyes — 5 live tests failed. Diagnostics (eye dots
  + explicit face status + cutout-path note) built, NOT deployed. NOT DONE.
- [ ] **Remove Background — mobile freeze.** Background worker built;
  first live test PASS (38.8% transparent, page stayed responsive). Latest
  passport tests suggest the worker cutout may be falling back to the main
  thread (unproven) — needs re-verification on the live site. NOT DONE.
- [ ] **ALL PDF tools — live interactive preview below the upload.**
  Shared `PdfPreview` component built + wired into Essential, ConvertFromPdf,
  SecurityPrivacy, AiSmart, ConvertToPdf (output) and EditAnnotate — NOT
  deployed, NOT live-tested. You cannot see it yet. NOT DONE.
- [ ] **Sign PDF — drag the signature on a live preview (canvas, like the
  PDF editor), keeping the position inputs too.** NOT STARTED. NOT DONE.
- [ ] **"Make ours deeper" — rest of the to-do lists.** IMG batch, PDF/MISC
  depth pass, CaptionOverlay final sweep. NOT DONE.

## Sign PDF "?" (asked 2026-12-05 23:54 IST — "the ? mark is still ?")

- [ ] **User still sees "?" on his twice-signed eMudhra PDF.** Batch 13 built
  incremental signing + verified it live, BUT your file was signed with the
  OLD flow, which broke the earlier signatures inside that file — that damage
  cannot be undone; the ORIGINAL must be re-signed. And a self-signed cert
  always shows "?" until it is trusted once in Adobe. From your view: NOT
  FIXED. Remaining: canvas drag preview (above) + end-to-end re-test signing
  the ORIGINAL file + the trust steps. NOT DONE.

## GTA tools (ordered 2026-12-06 01:50 IST — "buggy, half the options missing")

Research DONE for all 6 (competitors mapped, best-version specs saved in
`~/workspace/research_notes/gta-discord-20261206/`). Rebuilds NOT DONE.

- [ ] **gta6-countdown-timer** — counts to a past date, frozen at 00:00:00:00.
  Rebuild as launch hub (released state + time-since-release, next-event
  countdowns, store-region picker, world unlock table, timeline, FAQ).
- [ ] **gta6-100-completion-tracker** — 10 invented items; real game has 35
  requirements (3 categories) with counts. Rebuild on the real 35.
- [ ] **gta6-pc-spec-checker** — 6 GPUs, no CPU/RAM/preset. Rebuild with
  full GPU/CPU lists, two-limit FPS model, bottleneck verdict, VRAM warnings.
- [ ] **gta6-heist-payout-calculator** — equal split only. Rebuild with
  presets, NPC crew roles, per-player sliders, full breakdown, share link.
- [ ] **gta6-character-bio-generator** — 20 combos, no backstory. Rebuild with
  12 archetypes, full character sheet, backstory engines, reroll/lock, export.
- [ ] **gta6-map-pin-planner** — text list, no map. Rebuild on a real
  interactive Leonida map (Open GTA 6 Map, CC BY 4.0), click-to-place pins,
  categories, found/star, search, export/import.

## Discord timestamp (ordered 2026-12-06 01:56 IST)

- [ ] **discord-timestamp-generator** — 4–5 competitors researched (best
  version spec ready: all 9 formats, timezone select, live R preview,
  chat-bubble preview, composer, reverse decode, presets, share URL,
  history, bulk). Rebuild NOT DONE.

## Schema JSON-LD (ordered 2026-12-06 01:57 IST)

- [ ] **schema-jsonld-generator** — not mobile friendly. Reverse-engineer
  https://technicalseo.com/tools/schema-markup-generator/ (live browser
  mapping in progress) and rebuild with ALL its features, mobile-first.
  NOT DONE.

## Batch 14 docs

- [ ] **14th-changes.md + README + your-audit.md + full-fix-list.md +
  MEMORY.md + GitHub push.** NOT DONE.

## Earlier standing work

- [ ] **IMG batch** — imageEngine pixel ops (sobel/sharpen/halftone/pixelate/
  posterize/vignette/threshold/duotone/colorize/colorblind/rounded-corners),
  GIF/EXIF/ICO, component fixes (see `~/workspace/zeropdfs-audit/img-batch-status.md`).
- [ ] **PDF/MISC depth pass** — real PDF/A, redact-all, delete-blank, odd/even
  extract, fonts/dimensions/version/word-counter, compress floor, flip bloat,
  booklet imposition; GST-invoice split, mermaid/KaTeX, ics, geojson, solar/EV.
- [ ] **CaptionOverlay wiring everywhere + final re-test sweep** (component
  built; wiring is the final sweep batch).
- [ ] **Watchdog cron `zeropdf-watchdog-30m` re-enable** — paused 2026-12-05
  (collided with main chat); re-enable when the fix pass is done or you ask.
- [ ] **DownloadBar at phone width** — needs your check on your phone
  (cannot be verified in the cloud browser).

## DONE (for the record)

- [x] **Batches 1–13** — per `1st-changes.md` … `13th-changes.md`
  (incl. incremental signing, Sejda-style editor + drag-to-move text,
  Student Graph Studio, background-removal engines, caption component).
- [x] **Background-removal worker, first live test** — page stayed responsive,
  38.8% transparent (see "Remove Background" above for the re-verify caveat).
- [x] **GTA + Discord competitor research** — 4 researchers, reports saved in
  `~/workspace/research_notes/gta-discord-20261206/`.
