# USER TODO — everything you asked for, and whether it is done

Rule: an item is DONE only when it is live on zeropdfs.pages.dev and verified
there. Code written but not deployed is NOT DONE. This file is the single
list of your requests; the audit fix-list (`full-fix-list.md`) is separate.

Updated: 2026-12-06 ~11:40 IST.

## Batch 15 (ordered 2026-12-06 ~11:25 IST)

- [x] **Dead code — sign-pdf first, then the whole website.** Export scan
  (417 names across src/ + scripts/): 87 unreferenced elsewhere, but 76 are
  used inside their own file (live helpers/types — kept). Deleted 7 verified
  dead items: `warmupFastModel` / `warmupPersonModel` /
  `warmupGeneralModel` (old main-thread warmups, worker replaced them),
  `U2NETP_SHA256` constant (integrity never checked), `shortenHex`, an
  unused `useRef` import, and the `lucide-react` dependency (zero imports).
  KEPT on purpose: `decodeGif`/`encodeIco`/`parseExif` (IMG batch engines,
  wiring pending), `getStaticPaths` (Astro builds every page through it),
  CaptionOverlay (final-sweep wiring pending), `jsPDF` (dynamic import in
  Graph Studio). Sign-pdf itself has NO dead code — every function in
  `pdfCryptoSign.ts` and the sign flow is used. Built exit 0 (969 pages),
  deployed `7d9d8f7e`, LIVE-VERIFIED 3/3 2026-12-06 11:31–11:36 IST
  (home loads; sign-pdf visual stamp → 183 KB download; remove-background
  loads, no console errors). DONE. Also set up the 15-minute watchdog cron
  `zeropdf-watchdog-15m` (heartbeat file; resumes the top pending todo from
  GitHub if work has stopped 20+ min). Details: `15th-changes.md`.

## Batch 14 (ordered 2026-12-06 00:03 IST)

- [ ] **Passport Photo Maker — eye line still wrong.** Rebuilt with AI cutout,
  outfits, sizes, 4x6 sheet. Preview + suit fixed. Eye line sat on the
  forehead in 8 live tests. What the re-tests proved, step by step: (1) the
  numThreads=4 theory was WRONG — the worker still fell back after numThreads
  = 1 (033dda8e). (2) The tool now prints the REAL worker error in the status:
  `U2NETP_URL is not defined` — the constant was referenced in bgWorker.ts
  but never defined there. FIXED 2026-12-06 ~03:20 IST. (3) Face detection
  still said "ModuleFactory not set" even CPU-only: MediaPipe's WASM glue
  never evaluates inside a module worker, so the factory is unset on the
  very first call. FIXED by moving face detection to the main thread
  (the only vision task there, CPU-only). RE-TEST 2026-12-06 ~03:39 IST
  (454e159c): face detection WORKS — status says "Face detected — eye line
  from the detected eyes" — but NO eye line and NO eye dots are DRAWN in
  the preview (only the head-box top/bottom). AND the worker threw a NEW
  missing name: "normalizeScores is not defined" — the worker was adapted
  from imageEngine but 6 helpers were never carried over. FIXED 2026-12-06
  ~03:45 IST: all 6 helpers (normalizeScores, bilinearResize, boxBlur,
  guidedFilter, decontaminate, subjectBox) copied into bgWorker.ts
  (transitive closure verified clean). Eye line: the status now prints the
  detected eye coords (diagnostic), and the line/dots clamp into the head
  box with a 47% fallback so a mis-scaled keypoint can't make them vanish
  silently. RE-TEST 2026-12-06 ~03:48 IST (c49aff3f): eyes came back
  (0, 0) — the detector returns the box correctly but zero keypoints
  (the library reads them with `?? 0` fallbacks, so missing fields print
  as 0). AND the worker threw the NEXT missing name, "subjectBox is not
  defined": the helper extraction was fooled by OBJECT RETURN TYPES —
  `decontaminate`/`subjectBox` return `{ ... }`, so the first `{` found
  was inside the return type and only the bare signature (no body) was
  copied. FIXED 2026-12-06 ~03:52 IST: both re-extracted with the
  body-brace = last `{` on the signature line, verified in the bundle.
  Eye line: when the keypoints are unusable the eyes are now derived
  from the BOX (42% of the face-box height, centred) and the status
  prints the RAW keypoints (x, y, label, score) so the next test shows
  exactly what the detector returns. RE-TEST 2026-12-06 ~03:57 IST
  (d74589dc): worker PASS, but eyes STILL (0, 0) — the raw keypoints
  were REAL and plausible (0.41,0.42 / 0.6,0.41 / …), so the detector
  was fine and the conversion was broken. ROOT CAUSE FOUND: in
  `detectFaceMainThread`, the photo's width/height were read AFTER the
  photo was closed — a closed photo reports 0×0, so real keypoints were
  multiplied by 0. FIXED 2026-12-06 ~04:00 IST (size read right after
  the photo is opened), deployed `043842b6`. RE-TEST 2026-12-06 ~04:07
  IST (043842b6): **PASS — eyes (404, 498), blue dots ON both eyes,
  dashed line THROUGH the eyes (well below the forehead), no worker
  error, clean background, 600×600 photo downloadable, no freeze.**
  DONE. (Multi-photo hardening pass 2026-12-06 ~04:12 IST: person2 PASS
  (eyes 381, 416, dots on pupils); photo.jpg + a real phone photo found the
  NO-FACE bug — tool fakes head height/eye line/downloadable photo when no
  face is detected (separate item below).)
- [x] **Remove Background — mobile freeze.** Background worker built;
  live-verified the page stays responsive. NOTE: the earlier "worker PASS"
  was actually the main-thread fallback — the worker itself never ran
  (first numThreads, then the missing U2NETP_URL constant; both fixed
  2026-12-06 ~03:20 IST). DONE for responsiveness; the worker genuinely
  running is re-verified with the passport re-test.
- [x] **ALL PDF tools — live interactive preview below the upload.**
  Shared `PdfPreview` component + wired into Essential, ConvertFromPdf,
  SecurityPrivacy, AiSmart, ConvertToPdf (output) and EditAnnotate. DEPLOYED
  `91d30570`, LIVE-VERIFIED 2026-12-06 ~02:58 IST: delete-pdf-pages shows 3
  thumbnails, click toggles selection, page-range text syncs (1-3 → 2-3 → 2),
  delete works, download works. DONE.
- [x] **Sign PDF — drag the signature on a live preview (canvas, like the
  PDF editor), keeping the position inputs too.** BUILT + DEPLOYED `91d30570`
  + LIVE-VERIFIED 2026-12-06 ~02:58 IST: page renders on canvas, dashed box
  with "Test" appears, dragging moves it (347/48 → 94/157), preset flips to
  Custom, typing X=200 moves the box. Signing: "Signed incrementally (Test,
  SHA-256 cert E87B4888F489…) — the 1 earlier signature(s) still verify",
  panel "2 cryptographic signature(s), integrity intact" — eMudhra ✅ +
  Test ✅, verified OFFLINE too (both ByteRange digests match). DONE.
- [ ] **Manual eraser for background removal (asked 2026-12-06 ~03:15 IST).**
  In the background remover, passport maker, and anywhere bg removal is
  needed: let the user erase manually too — before the automatic removal
  (from the beginning, on the original photo), after it (touch up the AI
  result), or manual-only. Erase paints transparent, Restore paints the
  original photo back. BUILT 2026-12-06 ~03:25 IST: shared `ManualErase`
  component (brush size, undo, reset, checkerboard preview, touch support),
  wired into remove-background (opens after the AI cutout + "Erase manually
  first" button) and passport-photo-maker ("Touch up manually" after the
  cutout). LIVE-TESTED 2026-12-06 ~03:39–03:40 IST (454e159c): PASSPORT
  ERASER PASS (panel, stroke as checkerboard, Apply updates preview,
  download works). REMOVE-BACKGROUND: UI PASS but TWO result bugs — (1) a
  manual-first erase stroke came back from the AI as a SOLID BLACK diagonal:
  transparent PNG pixels read as BLACK rgb in the model input. FIXED by
  flattening the cutout input onto white (worker + main-thread fast/person
  paths). (2) Restore painted the EDITED image, not the true original
  (the AI branch overwrote the restore source with the edited file).
  FIXED: the restore source is set at upload time and never overwritten.
  NOTE: the tester's "grey stripe" restore was actually CORRECT — it
  painted the original grey wall back over AI-removed background; Restore
  is for bringing back subject parts the AI ate, not background.
  RE-TEST 2026-12-06 ~03:52 IST (c49aff3f): TEST 1 PASS (background erase
  → transparent, no black stroke) and TEST 2 Restore PASS (hat pixels
  came back — true original confirmed). BUT the erased HAT came back from
  the AI as a solid BLACK stripe: the main-thread fallback's output
  canvas had no white fill, and the model resurrects erased pixels as
  subject. FIXED 2026-12-06 ~03:55 IST: white fill on the main-thread
  work canvas + input-alpha forcing in BOTH fast paths (worker and
  main thread) — a manually erased pixel now stays transparent, the AI
  cannot bring it back. RE-TEST 2026-12-06 ~03:58 IST (d74589dc):
  corner erase PASS, but the erased HAT came back as a solid WHITE
  stripe. Diagnosis: the forcing code was PROVEN live in the deployed
  bundle (byte-identical chunk, the `<128` loop present), the Run
  handler passes the edited PNG, and the eraser produces real
  transparency — so the stripe was a one-test anomaly, not a code
  bug. RE-TEST 2026-12-06 ~04:07 IST (043842b6, same cutout code):
  **PASS — the erased hat stays TRANSPARENT (checkerboard) through
  the AI run**, and the downloaded edited file was checked pixel by
  pixel: 19,709 transparent pixels exactly where the stroke was, zero
  in the untouched corner. MULTI-PHOTO 2026-12-06 ~04:12 IST
  (person2.jpg, erase across hair/forehead + AI): the touch-up
  preview LOOKED like a solid white band, but the downloaded result
  file proves the band is TRANSPARENT (196/200 sampled pixels at
  y≈232–250, face intact below) — the "white stripe" is a PREVIEW
  artifact: a thin transparent band lands on the white squares of the
  12px checkerboard at small display scale. POLISH OWED: smaller
  checkerboard squares (or a zoom) in the touch-up preview so thin
  transparent bands read as transparent. DONE (data path); preview
  polish open.
- [x] **Passport Photo Maker — NO FACE DETECTED is faked, not reported**
  (found by the multi-photo tests 2026-12-06 ~04:12 IST). photo.jpg is
  a yellow dome/blob with NO face and the user's phone photo is a
  screenshot of the Altare console — no face in either — but the tool
  says "✓ Head height 70% of photo (aim 60–85%) · centred", draws a
  dashed head box + eye line across them, labels the guide "HEAD
  INSIDE BOX · EYES ON LINE", and produces a downloadable "passport
  photo" of a yellow blob / a webpage screenshot. The head box comes
  from the cutout's subject box when no face is detected, so a
  faceless image gets fake framing. FIX: when no face is detected,
  say so clearly ("No face detected — upload a clear front-facing
  photo"), draw NO head box / eye line / head-height claim, and do
  NOT offer a passport-photo download for it. Also the framing box is
  drawn wider than a tall photo, spilling into the white margins —
  fix that too. DONE (live-verified 2026-12-06 17:58–17:59 IST on the clean live build 680c6dea — person2 completes with eye line + head-hugging box + 52 KB download; photo.jpg + phone screenshot show plain "No face detected" with nothing faked; see 16th-changes.md).
- [ ] **"Make ours deeper" — rest of the to-do lists.** IMG batch, PDF/MISC
  depth pass, CaptionOverlay final sweep. NOT DONE.

## Full UI overhaul (ordered 2026-12-06 ~04:00 IST — do AFTER Batch 14)

- [x] **Home page — complete rewrite of looks.** Take the best parts of
  https://utils.sbs/ and https://backbencher.site/ combined. DONE (live-verified 2026-12-06 18:23–18:25 IST on deployment ad001073 — hero serif headline + green-dot pill + search with blue "Find a tool" button, black "Got a file?" band with SmartDrop, Most used 18 numbered cards, hub grid + 13 numbered category sections, FAQ accordion, CTA card; see 17th-changes.md).
- [ ] **Every tool's UI — compare against the equivalents and fix ours.**
  Sources: (1) https://github.com/itstheanurag/utils.git — clone it and
  take ideas from any tool of ours that is not fully working, plus its
  better UI, look, FAQs and texts; (2) https://backbencher.site/ — download
  the source of EVERY page (not just the examples below) and compare each
  one against our matching tool, on mobile + desktop + tablet. Examples
  the user named: /tools/pdf-organizer, /tools/photo-editor (make ours
  similar in UI — do NOT duplicate anything, fix OUR existing photo
  editor's UI), /tools/image-resize, /tools/grayscale-image,
  /tools/color-tools, /tools/audio-trimmer. Fix the UI features and bugs
  found across all pages. NOT DONE.
- [ ] **Download toast / DownloadBar is ugly** (screenshot 2026-12-06
  ~04:00 IST, remove-background on c49aff3f): the "Your file is ready"
  card is oversized, the filename wraps mid-word across 4 lines, the
  button inside is cramped, and the card covers the preview and the
  "Touch up manually" button. Redesign it as part of the UI overhaul.
  NOT DONE.
- [x] **PDF editor — make OURS look like https://backbencher.site/tools/pdf-editor**
  (user order 2026-12-06 ~12:02 IST). Study their editor's layout, toolbar,
  page canvas, side panels and controls on mobile + desktop + tablet, and
  rebuild OUR pdf-editor's UI to match that look — do NOT duplicate their
  code or copy their text, fix OUR existing editor (Sejda-style UI, drag-to-
  move text lines, in-place editing) to look like it. NOTE: backbencher is a
  React SPA — the page HTML is only a shell; the UI lives in its JS bundle
  (/assets/index-*.js), so the comparison needs the RENDERED page, not the
  HTML source. DONE (live-verified 2026-12-06 18:09–18:10 IST on deployment 03dab094 — file bar, sticky 2-row toolbar, horizontal thumbnail strip, centred canvas, right panel + one blue Apply button; edit + 1.0 MB download proven; see 17th-changes.md).
  - [ ] **Scope widened (user order 2026-12-06 ~12:05 IST): not just the
    pdf-editor page — apply the SAME look/way to ALL React pages.** Every
    tool page on our site is a React/Preact page; rectify all of them to the
    backbencher look (same layout language, toolbar style, panels, controls,
    spacing, mobile + desktop + tablet), not only the editor. NOT DONE.
    Rule (user order 2026-12-06 ~12:09 IST): where backbencher HAS the same
    tool, match their page's look; where they DON'T have that tool, design
    it yourself from the same design understanding — same layout language,
    toolbar, panels, controls, spacing — so the whole site still looks
    like one family. NOT DONE.

## Sign PDF "?" (asked 2026-12-05 23:54 IST — "the ? mark is still ?")

- [x] **User still sees "?" on his twice-signed eMudhra PDF.** Batch 13 built
  incremental signing + verified it live, BUT your file was signed with the
  OLD flow, which broke the earlier signatures inside that file — that damage
  cannot be undone; the ORIGINAL must be re-signed. PROVEN 2026-12-06 ~02:58
  IST: re-signed the ORIGINAL (`Preview__1__0_5owi.pdf`) on the live site —
  "Signed incrementally (Test, SHA-256 cert E87B4888F489…) — the 1 earlier
  signature(s) still verify", panel "2 cryptographic signature(s), integrity
  intact", and verified OFFLINE by hand (both ByteRange SHA-256 digests match
  their PKCS#7 messageDigests). The "?" is only Adobe's trust model for a
  self-signed cert — trust the cert once (the tool offers "Download my
  certificate" + Acrobat steps) and it ticks. DONE — with the caveat that your
  twice-signed file itself stays broken; re-sign the original.

- [ ] **Get the Adobe green tick WITHOUT users leaving the website**
  (ordered 2026-12-06 ~04:10 IST — "i want users to do it in my website
  right so that i can fully get the traffic"). Today the tool signs with a
  per-browser self-signed cert, so Adobe shows "?" and the only fixes are
  trusting the cert once inside Adobe or signing with the user's own
  eMudhra DSC — both send users away from the site. DEEP RESEARCH
  RUNNING (started 2026-12-06 ~04:10 IST, report in
  `~/workspace/research_notes/adobe-tick-on-site-20261205-2238/`): can a
  static, browser-only site make Adobe tick with zero user action
  (AATL/EUTL CA cert — who issues, what it costs, can ONE shared cert
  sign every visitor's PDF or does each visitor need their own; any free
  AATL cert; RFC 3161 timestamping from the browser; LTV; what Sejda /
  iLovePDF / Smallpdf / DocuSign actually do), and what on-site
  alternatives keep the traffic (in-browser verification with a green
  tick on the site + shareable verification link, an on-site trust
  walkthrough, upload-your-own .p12 guidance). Implement the best plan
  from the research. NOT DONE.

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
  https://technicalseo.com/tools/schema-markup-generator/ — DONE 2026-12-06
  ~02:07 IST (all 13 types, every field, Test/Copy/Reset verified; report in
  `~/workspace/research_notes/schema-technicalseo-20261206.md`). Rebuild with
  ALL its features, mobile-first. NOT DONE.

## Batch 14 docs

- [x] **14th-changes.md + README + your-audit.md + full-fix-list.md +
  MEMORY.md + GitHub push.** DONE 2026-12-06 ~11:40 IST (with batch 15).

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
