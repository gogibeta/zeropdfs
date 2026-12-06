# 16th changes — Passport no-face fix: DONE (live-verified 3/3)

## What was wrong

Found by the multi-photo tests 2026-12-06 ~04:12 IST: with NO face in the
photo (photo.jpg = yellow dome/blob; the user's phone photo = a screenshot
of the Altare console), the passport tool faked a passport photo — it said
"✓ Head height 70% of photo (aim 60–85%) · centred", drew a dashed head
box + eye line, labelled the guide "HEAD INSIDE BOX · EYES ON LINE", and
offered a downloadable 600×600 "passport photo" of a yellow blob / a
webpage screenshot. The head box came from the cutout's subject box when
no face was detected. Also the framing box was drawn wider than a tall
photo, spilling into the white margins. ManualErase preview polish was
owed too (12px checkerboard read thin transparent bands as white stripes).

## The fix (10 edits in `src/tools/ViralTrendsTools.tsx` + 1 in `src/components/ManualErase.tsx`)

1. `passportHasFace` state added after `passportReady`.
2. `faceNoteFor` hoisted out of the 'ai' branch (shared by all bg modes);
   its faceError text no longer promises a mask estimate.
3. Face detection now runs in EVERY bg mode ('color'/'none' run
   `detectFaceMainThread` after the cutout settles; 'ai' already ran it in
   parallel).
4. Run handler final status: face → "Created … passport photo"; no face →
   "No face detected — upload a clear front-facing photo." +
   `setPassportHasFace(!!cutoutFace)`.
5. `renderPassportPreview`: early return on `!cut.face` → compliance =
   "⚠️ No face detected — upload a clear front-facing photo." (no fake
   head-height claim).
6. `renderPassportTo` guides: gated on `cut.face`; head box HUGS the face
   box (face-box x0/x1 + 15% padding each side, vertical = measured head
   hat→chin) instead of full canvas width. Eye line stays full-width
   (standard level guide). 47% eye fallback only when a detected face's
   eyes are mis-scaled.
7. `downloadPassport`: no-face guard returns early with the no-face status.
8. Download button + 4×6 sheet link rendered only when `passportHasFace`
   (Touch-up button stays).
9. Compliance div: emerald only when it starts with '✓', amber otherwise.
10. ManualErase checkerboard squares 12px → 6px (thin transparent bands no
    longer read as white stripes).

## The hang — and the real root cause

The fix as first deployed (`1a416ed7`) HUNG at "framing your photo…" on
every run, while the previous build (`7d9d8f7e`) worked fully in the same
browser. Diagnosis took five debug deployments (`226d12d1`, `a11c39da`,
`65e9aa68`, `6aeb4e8a`, plus the watchdog's `fc51a87a`/`d5210676`):

- Status checkpoints narrowed the stall to `alphaBox` → the pixel-read
  step → the row-profiling loop after a successful 800×1200 read
  (3,840,000 bytes).
- The loop itself times at 6 ms in isolation — it was innocent. A
  timer-yield test ruled out microtask starvation (the timer fired, still
  stuck).
- The watchdog's DOM-direct probe (`dbg()` writing straight to the DOM,
  bypassing React) showed the title reaching "measured, rendering…" while
  the status froze — and run #2 on `d5210676` surfaced the real error:
  **`unhandled rejection: passportHasFace is not defined`**.

Root cause (my own edit bug, batch 16): the no-face fix USED
`passportHasFace` / `setPassportHasFace` in the Run tail and the JSX, but
the state declaration itself never landed in the file (an edit that
reported "updated" did not apply — the same gotcha as the bgWorker.ts
edits). The build has NO type-check (esbuild + Astro do not gate on
`tsc`), so the missing declaration shipped silently. The first render
after `setPassportReady(true)` evaluated `{passportHasFace && ...}` in
the JSX, threw a ReferenceError inside Preact's debounced render, and
froze every status update and the preview. That was the whole hang — not
the loop, not the worker, not the browser.

**The fix: one line** — `const [passportHasFace, setPassportHasFace] =
useState(false);` (ViralTrendsTools.tsx, after `passportReady`).
Watchdog deployed it as `d5a6f493`: person2 completes fully (Created
status, eye line, head box, 58 KB download).

## Debug cleanup

ALL temporary debug code removed before the final build: the `dbg()`
helper + `passportDbgRef` + window error/rejection listeners, every
"DBG:" status checkpoint, the microtask/timer yields in `alphaBox`, the
try/catch around `alphaBox`, the tail checkpoints and 1s watchdog, the
post-loop checkpoint, the renderPreview checkpoints, the 15 s timeout in
`loadImageFromBlob` (`src/lib/imageEngine.ts`), and the unused exported
`withTimeout` helper the watchdog had added. Source verified: zero
`DBG:` / `TEMP DEBUG` / `dbg(` strings left; `dist` verified clean too.

## Live verification (clean build, deployment `680c6dea`, live site)

Final 3-photo test on https://zeropdfs.pages.dev/passport-photo-maker/
(US preset, AI remove background), 2026-12-06 17:58–17:59 IST, one run
each, no retries, no stalls, no debug text anywhere on the page:

1. **person2.jpg (real face): PASS.** "Created 600×600px US passport
   photo — drag the photo to re-centre, adjust zoom, pick an outfit, then
   download. (Face detected — eyes (381, 416) — eye line from the detected
   eyes.)" Preview: blue dots ON both eyes, dashed eye line through the
   eyes, dashed head box HUGGING the head. Compliance (green): "✓ Head
   height 70% of photo (aim 60–85%) · centred · 600×600px @ 300 DPI".
   Download works: `person2_passport_us.jpg`, 52 KB, toast "Your file is
   ready", plus "Passport photo ready — 600×600px US + printable 4×6
   sheet (2 copies)."
2. **photo.jpg (yellow blob, NO face): PASS.** "⚠️ No face detected —
   upload a clear front-facing photo." Blank white preview — NO head box,
   NO eye line, NO eye dots, NO head-height claim. NO Download button
   (only "Touch up manually (erase / restore)").
3. **1000199800_0_ie9e.jpg (phone screenshot, NO person): PASS.** Same
   no-face behaviour as (2) — plain message, blank preview, nothing
   drawn, no download.

Note (not a bug): the browser twice reported the "No face detected" line
as green where the spec said amber. The code is correct — the compliance
div is amber whenever the text does not start with '✓' (no-face text
starts with '⚠️'), and the green line the browser saw is the status line
(the site's default status colour, also green for the "Created…" success
status). The browser swapped the two lines' labels. No change made.

## Lessons (do not repeat)

- **Verify every edit landed.** An edit can report "updated" and not
  apply. After any edit, grep/read the region — especially a state
  declaration that other code depends on.
- **The build does not type-check.** esbuild + Astro build happily ship
  a file that references an undeclared variable. A `tsc --noEmit` gate
  (or at least a grep for every new identifier's declaration) would have
  caught this before deployment.
- **A "hang" can be a render throw, not a loop.** When status freezes
  with no error shown, surface unhandled rejections (the watchdog's
  window error/rejection listeners found in one run what five checkpoint
  builds could not).

## Deploy

- Clean build exit 0 (969 pages), deployed `680c6dea` (now live on
  zeropdfs.pages.dev), chunk `ViralTrendsTools.Bo8COtA8.js`, zero debug
  strings in `dist`.
- Docs: this file, `todo.md` (no-face item → DONE), `full-fix-list.md`
  (passport line 1247 → DONE), README (batch 16 section), `your-audit.md`
  (batch 16 entry at END), MEMORY.md. All pushed to gogibeta/zeropdfs.

## Still pending (unchanged — next in line)

- UI overhaul (home page rewrite + every tool's UI vs backbencher.site,
  backbencher look as the standard for ALL React pages) — in todo.md,
  NOT DONE.
- ManualErase 6px checkerboard shipped in the clean build but not
  specifically live-verified (verify in a later pass).
- Schema rebuild, GTA ×6, Discord, IMG batch, PDF/MISC — all in todo.md.
