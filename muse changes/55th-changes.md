# 55th changes — Screenshot editor mobile look + bugs, PDF Editor Pro blank page + search

Date: 2026-12-12 ~02:08–02:28 IST. Deployment `ee80b2f4` (production, live on zeropdf.cv).
Cloud live checks: dispatched on the device browser (results to be added when they land).

## What the user said (02:08–02:15 IST)

- "Bugs live you see mobile version" — the screenshot editor has live bugs on mobile.
- "And look is so ugly man" — the mobile look is ugly.
- "And pdf editor pro and all latest GitHub not commited man" — then, angrily: "someone commited pdf editor pro why that page not working in my website?"
- "You were supposed to deploy latest GitHub OEM to cloudflare right?" — yes: deploy the latest GitHub to Cloudflare.
- "Okay if deployed good man but in search all tools not coming that's why the confusion and screenshot editor fix of look done or ot if commit the fix" — the page wasn't in site search, which is why he thought it wasn't deployed; and: is the screenshot-editor look fix done — if so, commit it.

## What was actually wrong

1. **PDF Editor Pro "not working": it was a blank page, not a broken page.** The page is `client:only="preact"` with nothing static in it, so until its JS loads and mounts the main area is empty — on the user's phone that took ~10 seconds of header + footer + black nothing. The device-browser check confirmed it: blank at first, full landing after ~10s, then blank-A4 → text edit → real 583-byte PDF download all worked. A 200 never meant "works" — that was Muse's mistake in the 02:13 reply.
2. **PDF Editor Pro was not in site search.** `search-index.json` is generated from `src/data/tools.ts` only, and the other agent's commit never registered the page there (it only added a manual sitemap line). Verified: 880 entries, pdf-editor-pro absent; sitemap comparison proved it was the ONLY tool missing from search (everything else absent is about/alternatives/language hubs).
3. **Screenshot editor mobile bugs (from the two live checks on deployment `7a479bf8`):**
   - OCR engine first-load hang: "Loading OCR engine…" stuck 3+ minutes on the first sample load (worked after a reload). Root cause: `loadTesseract()` (script tag) and `createWorker()` (WASM core + language data from CDNs) had NO timeout and NO progress reporting, and a failed worker promise stayed cached so a retry re-awaited the same hung promise forever.
   - Stage horizontal scrollbar at desktop width after selecting a line: `fitZoom()` measured the wrap with `getBoundingClientRect()`, which includes the wrap's 1px border — it overstated the space by 2px, and the canvas overflowed by exactly that on width-limited layouts. Also, opening the editor panel narrows the stage column and nothing re-fit afterwards.
   - Size field showed the unrounded float `56.06999969482422` underneath (display rounded it; the stored style did not).
   - Mobile look: the toolbar wrapped into 5 rows of buttons before the image — half the phone screen was chrome.
   - Minor friction (device check): tapping an unfiltered list item returned "target_blocked" until the list was filtered — not reproduced locally; the mobile re-check covers list tapping again.

## Fixes

### Screenshot editor — OCR engine (photoTextTesseract.ts, photoTextOcr.ts, ScreenshotEditor.tsx)
- `loadTesseract()`: 30s script-load timeout — on timeout the script tag is removed, the cached promise cleared, and it rejects with "took too long to load (30s). Check your internet connection and try again."
- `getWorker()`: 60s `createWorker()` timeout (`withTimeout` race). On any failure/timeout the cached `workerPromise` is cleared AND `resetTesseract()` clears the script promise, so tapping the sample again starts fresh instead of re-throwing/awaiting the dead one (previously a rejected worker promise was cached forever — retry was impossible).
- The Tesseract logger now forwards load phases to the UI: "downloading engine core / starting engine / downloading language data / finishing setup" with a % when available. `warmUp(onLoad?)` takes the callback; `detectAll` passes `setStatus` so the status line shows the phase instead of a frozen "Loading OCR engine…".
- `resetStyle()`: `size: round(m.size)` — the float is rounded at the source, not just at display.

### Screenshot editor — stage fit (ScreenshotEditor.tsx)
- `fitZoom()` now measures `wrap.clientWidth/clientHeight` (excludes the wrap's border) instead of `getBoundingClientRect()` (includes it) — the exact 2px overestimate is gone.
- New `fitRef` (true on fit, cleared by manual zoom in/out) + a `ResizeObserver` on the stage wrap: when the wrap's WIDTH changes while on the fit zoom (e.g. the editor panel opens and narrows the stage), it re-fits. Width-only, so a height change can't loop.

### Screenshot editor — mobile toolbar (ScreenshotEditor.tsx)
- The toolbar is now ONE horizontally scrollable row below `lg` (`flex-nowrap overflow-x-auto`, groups `shrink-0`), wrapping as before on desktop (`lg:flex-wrap lg:overflow-visible`).
- Download PNG is FIRST on mobile (`order-first lg:order-none`) so the primary action is visible without swiping; on desktop it stays last. One blue button still.

### PDF Editor Pro — no more blank page (src/pages/pdf-editor-pro.astro, src/tools/PdfEditorPro.tsx)
- Static skeleton in the `.astro` page: the same heading ("Edit PDFs — Free, Fast, Private"), subtext, dashed drop box with an "Upload PDF file" button and "Loading editor…" — real content in the first HTML, visible immediately.
- `PdfEditorPro` removes `#pdf-editor-pro-skeleton` in its mount effect. If JS never loads, the skeleton stays as an honest "Loading editor…" instead of a black page.

### PDF Editor Pro — now in search (src/data/tools.ts, scripts/gen-seo-assets.mjs)
- Registered in `TOOLS` right after `pdf-editor`: slug `pdf-editor-pro`, name "PDF Editor Pro", category "Edit & Annotate", module "edit". Site now **881 tools**.
- The manual sitemap line the other agent added is removed — the tool entry now generates the sitemap URL (one loc, not two).
- Verified the static-route question by building: the standalone `pdf-editor-pro.astro` wins over the `[slug].astro` dynamic route — `dist/pdf-editor-pro/index.html` contains the skeleton id, so the real editor page is served, not the generic tool page.
- `search-index.json` now 881 entries with pdf-editor-pro; sitemap 927 URLs, one pdf-editor-pro loc.

## Proof

- Build exit 0 (1872 pages, 1981 dist files). Bare-name chunk check: `warmUp`/`loadTesseract`/`resetTesseract`/`withTimeout` 0 in `ZeroImageStudio.DIri9U33.js`; `document.getElementById(` is a real DOM method call, not an unbound identifier.
- Local CDP verification (`/tmp/cdp-verify55.mjs`) **11/11 PASS**, 0 console exceptions:
  - pdf-editor-pro: skeleton removed after mount; landing shows Upload button; real 1-page PDF uploaded → "Page 1 of 1", page canvas rendered.
  - mobile 390px: editor mounted; toolbar one scrollable row, 49px tall, Download left 37px vs Upload left 193px (Download first); OCR fails fast offline with the clear message (no hang); injected line with float match size 56.06999969482422 → `style.size` 56.07, Size input 56.07; no stage horizontal overflow after select (scrollWidth 314 = clientWidth 314).
  - desktop 1280px: no stage horizontal overflow with the panel open (525 = 525).
- Two verification catches, both fixed before shipping: (1) the first CDP run failed 1/11 — mobile stage overflow 316 vs 314, traced to `getBoundingClientRect()` including the wrap border (fixed with `clientWidth/clientHeight`); the same run's `select()` threw "object is not iterable" because the test fixture used `color:{r,g,b}` while real items carry an Rgb tuple `[r,g,b]` — test bug, not app bug, fixture corrected; the run's "Size rounded" PASS was also false (the check counted an EVAL-ERROR string as truthy) — the checker now requires a literal `true`. (2) The batch-55 build was aborted mid-run by an interruption and wiped `dist/` — rebuilt cleanly.
- Deploy `ee80b2f4` live-verified by curl: `/pdf-editor-pro/` 200 (skeleton in HTML, chunk `PdfEditorPro.B7Mv0obE.js`), `/screenshot-editor/` 200 (chunk `ZeroImageStudio.DIri9U33.js`), live `search-index.json` 881 entries with pdf-editor-pro, `zeropdf.cv/pdf-editor-pro/` 200.
- Cloud live checks PASSED: (a) screenshot editor on the device browser (540×1170, 02:30–02:33 IST) 5/5 — one scrollable toolbar row with Download PNG first, sample OCR found all 12 lines in under 20s with no hang, no scrollbar under the canvas after opening the panel, Size reads 56.07, edit to "Winter Launch 2026" applied, real 689,419-byte 1200×920 PNG downloaded and verified independently. The check's step-4 caveat (the field's "underlying value" still the long float) is a misread: the stored `style.size` is 56.07 by the code (`resetStyle`, line 331) and by the strict local check — the float survives only in the raw `match.size` detector data, which never displays. (b) PDF Editor Pro: step 1 passed on the device browser (heading + upload area immediately, no blank page); the upload steps moved to the cloud browser at the user's choice after a native file-picker dialog blocked the device browser — steps 2–3 passed there (02:55–02:58 IST): test-upload.pdf (549 B) opened, "Page 1 of 1", "Hello PDF Editor Pro" rendered, Text tool added "Test note added" ("Changes applied cleanly"), download is a real 1,961-byte PDF 1.7, 1 page, with both the original and the added text in its content stream (verified by byte inspection — the added text is a hex string in a compressed stream).

## Files changed (16 to push)

Code: `src/components/ScreenshotEditor.tsx`, `src/lib/photoTextOcr.ts`, `src/lib/photoTextTesseract.ts`, `src/pages/pdf-editor-pro.astro`, `src/tools/PdfEditorPro.tsx`, `src/data/tools.ts`, `scripts/gen-seo-assets.mjs`.
Generated: `public/search-index.json` (881), `public/sitemap.xml` (927), `public/llms.txt` (881).
Docs: `muse changes/55th-changes.md` (this file), `muse changes/todo.md`, `README.md`, `muse changes/your-audit.md`, `muse changes/full-fix-list.md` (+ batch-54 live correction in each).
Also corrected: `muse changes/54th-changes.md` ("not live" → live on `7a479bf8`, check 4/4).

## Lessons

- A 200 is not "works". The PDF Editor Pro page returned 200 while showing a blank page for 10 seconds — verify the render, not the status.
- `getBoundingClientRect()` includes borders; `clientWidth` doesn't. A fit computed from the rect overflows by exactly the border width (2px) — invisible on desktop, a visible scrollbar on mobile.
- A cached rejected promise makes retry impossible. Any loader that caches its promise must clear the cache on failure/timeout, or the UI can never recover without a reload.
- A check that treats any truthy value as PASS will pass on an error string. Require a literal `true`.
- A standalone tool page must be registered in `tools.ts` or it is invisible to site search, the homepage grid and category pages — the sitemap line alone does not make it findable.
