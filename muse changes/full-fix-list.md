# ZeroPDF — complete fix list (all 929 tools)

Compiled 2026-12-05 from every live audit: Dec-4 (55 tools), Dec-5 AV + Convert-to-PDF (83 tools), full audit waves 1–7 (793 tools). One line per tool that is not fully working. Check the box when a fix batch lands AND the tool is live re-tested PASS.

## Totals

- **428 tools need work** out of 929.
- FAIL: 150 · PARTIAL: 232 · UNPROVEN (needs fixture/key/hardware): 42 · PASS with caveats: 4
- Status: DONE (verified live): 6 · FIXED (code, re-test pending): 21 · UNPROVEN: 42 · OPEN: 359
- Merge PDF: "Merge pdf working skip it" — never re-tested, not in this list.

## TOP TO-DO — priority order (read this first)

User order 2026-12-05: the newest requirements go first, then everything else he asked for. Work down this list; check a box only when the fix lands AND the tool is live re-tested PASS.

1. [ ] **Global loading animation on every tool** — every Run/Generate click shows a good-looking loading state until the result is done (shimmer skeleton mirroring the result layout + live status line + progress bar where measurable, 150 ms crossfade, respect reduced-motion). One shared `LoadingState` component; wire into every tool's async job.
2. [ ] **QR generator rebuild (top-level, own customised version)** — rebuild on qr-code-styling (proven standard) with our own top-level UI: types, error correction, dot + corner styles, colours + gradients, quiet zone, size, logo upload with auto error-correction bump to H, frame/border templates, live version/modules readout, SVG + PNG downloads, scan-safety check.
3. [ ] **Design polish pass** — many small areas of the design are bad: cramped controls, inconsistent spacing, tiny text on mobile, unclear primary action, missing empty states. One shared design pass after the functional fixes.
4. [ ] **Research the world for better/faster systems and implement them** — Lamina PDF (Rust/WASM, test vs pdf-lib first), Indra OCR WASM (test vs Tesseract), liteparse-wasm, ZeroDrop techniques. Adopt only after testing on our own fixtures. See the research section below.
5. [ ] **Student Graph Studio — NEW TOOL to add** (user order 2026-12-05, spec saved as `muse changes/student-graph-studio-spec.md`). Browser-only graphing workspace for students: paste all X values in one box, all Y in another, pair validation with row-by-row preview table, scatter/line/scatter+line graph on a labelled Cartesian plane, settings (title, labels, units, colours, grid, axis limits), pan/zoom/point inspection, PDF export (graph-only / graph + values / lab report) via jsPDF, CSV/TSV import, project JSON save/load, example datasets, local-first, no backend. P0 first: bulk X/Y entry + exact pairing + accurate graph + flawless PDF export. Engines: JSXGraph (math plane) + ECharts (general charts), lazy-loaded; jsPDF already a dependency. New slug: `student-graph-studio`, category Calculators & Time.
6. [ ] **Batch 4 — AV + Convert-to-PDF failures** (tiff-to-pdf, gif-to-mp4/webp-to-gif/gif-compressor hangs, WAV-not-MP3, pitch, spectrogram, waveform, joiner, sample rate, epub/cbz downloads — full list in the batch-4 plan).
7. [ ] **PDF editor rebuild** — drag placement bug, per-letter text runs, double-render, zoom/thumbnails/page tools/search, signature/forms/image/links/draw, shapes, per-object toolbar, undo/redo, text formatting, blank start, scanned pages. (Sejda gap list, ranked.)
8. [ ] **Family batches 5–10** — DEV echo templates, CALC generic templates, DESIGN/TEXT templates, IMG missing features, PDF family, MISC/Business.
9. [ ] **Competitor gaps** — Split modes, PDF-to-Word modes, visual editor depth, multi-turn Chat with PDF, OCR depth, merge-page editing, compress guidance, photo editor depth, markdown/regex/timestamp/QR/password depth, scientific-calculator-pro, deskew/grayscale/bookmarks/forms/split-middle/rename-pdf.
10. [ ] **Caption/signature overlay wiring** — into every visual-output tool (component built, off by default).
11. [ ] **Re-test every fixed tool live** — after each batch, same fixtures, record results here and in your-audit.md. Nothing is called fixed until the re-test passes.

## New systems research — what is better/faster in the world (2026-12-05, user order)

Researched live before the fix pass. Rule: adopt a newer system only after testing it
against our current engine on the same fixtures; never swap on a benchmark page alone.

- [ ] **Lamina PDF (@laminapdf/sdk, Rust/WASM, 0.2.0-alpha.3, Nov 2026)** — NEW.
  Builds a 100-page report in ~215 ms in Chromium (pdf-lib is far slower), text
  extraction 428 pages/sec at 2 ms/page median, WASM 400 KB–2.1 MB by module.
  Candidate to replace pdf-lib for PDF creation + text extraction; pdf.js stays for
  rendering (Lamina also ships a hayro render WASM, 1.78 MB). Status: ALPHA — test
  it on the Polymers deck and test.pdf before adopting.
- [ ] **Indra OCR WASM (RyanCasas/indra-ocr-wasm)** — NEW. Browser WASM port of Indra
  OCR: PDFs/images → text/Markdown/JSON with lines, bounding boxes, blocks and
  reading order. Candidate to beat Tesseract on layout-heavy pages. Test against
  Tesseract on the Polymers deck before adopting.
- [ ] **@llamaindex/liteparse-wasm** — NEW. Fast lightweight PDF parser with spatial
  text extraction (WASM). Candidate for the pdf-to-text / layout-parser path.
- [ ] **ZeroDrop (huilygyc/ZeroDrop)** — reference implementation to study: 100%
  client-side zero-upload file toolkit on WASM (image/video compress, local-AI
  background removal, PDF editing, offline). Same concept as ours — study its
  techniques, do not copy its code.
- [ ] **QR generator rebuild (top-level, own customised version)** — researched
  GitHub. Best engine: **qr-code-styling** (shiny/qr-code-styling, the proven
  standard: dot types rounded/dots/classy/classy-rounded/extra-rounded, corner
  squares/dots, gradients, logo, SVG/PNG output). Newer alternative qr-code.js
  (@qr-platform/qr-code.js, 12 stars: borders with text, templates, scan
  validation) — too new to trust yet. Also found: Deityhub/qr-code-gen (zero-dep,
  full ISO 18004, scan-safety checks), modqr, fey, QR Studio (omariosc), qrdx.
  Build OUR top-level UI on qr-code-styling: types (Link/Text/Wi-Fi/Email/Phone/
  SMS/Contact/Location), error correction L/M/Q/H, dot + corner styles, FG/BG
  colours + gradients, quiet zone, size, logo upload with auto error-correction
  bump to H, frame/border templates, live version/modules readout, SVG + PNG
  downloads, scan-safety check. This replaces the current one-textbox generator.
- [ ] **Global loading animation (all tools)** — NEW requirement (user order). Every
  Run/Generate click shows a good-looking loading state until the result is done:
  shimmer skeleton that mirrors the expected result layout (1.5 s loop, diagonal
  light sweep), a live status line ("Compressing… 45%") and a progress bar where
  measurable, 150 ms crossfade to the real result, respect reduced-motion. Build
  one shared `LoadingState` component in BaseLayout; wire it into every tool's
  async job. No more silent 15 s waits with no status (the batch-3 remove-background
  quirk).
- [ ] **Design polish pass** — many small areas of the design are bad (user order).
  Audit the tool pages for: cramped controls, inconsistent spacing, tiny text on
  mobile, unclear primary action, missing empty states. Fix with one shared design
  pass (consistent buttons, spacing, section headings) after the functional fixes.

- Grades: FAIL = named feature absent or errors; PARTIAL = works but wrong/incomplete; UNPROVEN = could not be tested (needs a fixture, key, voice or hardware) — not a bug, a test to run.

## New tools to add (user orders)

- [ ] **Student Graph Studio** (spec: `muse changes/student-graph-studio-spec.md`, 2026-12-05). P0: bulk X/Y paste, parser (newline/comma/tab/semicolon/space, decimals, negatives, scientific notation), pair validation (never silently truncate; mismatch blocks Generate until resolved), preview table (editable rows, add/delete), scatter / line / scatter+line on a labelled Cartesian plane, title/labels/units/colours/grid/axis limits, pan/zoom/reset/point inspection, PDF export (graph-only, graph + values, lab report) via jsPDF, CSV/TSV import, project JSON save/load, examples, local-first, no backend, no tracking. Engines: JSXGraph + ECharts (lazy-loaded). Slug: `student-graph-studio`, category Calculators & Time. P1 later: multiple series, bar/pie/area/histogram/boxplot, regression + R², log axes, error bars, CSV/PNG export, PWA. P2 later: equation workspace (Math.js, MathLive), 3D, heatmap.

## Systemic fixes (fix once, fix everywhere)

- [ ] **Download buttons missing** — DEV, DESIGN, CALC families have NO Download button on any page despite every page promising one; also epub/cbz, A5 ffmpeg/MediaRecorder family, video-joiner, add-audio-to-video. Fix: route every output through downloadBlob / DownloadBar (batch-1 mechanism).
- [ ] **Generic-template reuse** — DEV family: one textbox-echo template (19/24 in DEV-1); DESIGN family: ~4 real widgets reused under wrong names; CALC family: generic 3-input template (result = primary × (1+rate/100)) with silently ignored fields; TEXT family: one stats-bar template; IMG family: one generic workspace; Business family: 9 document tools share one GST-invoice engine. Fix: tool-specific UI + logic per slug.
- [ ] **Sample rate misreported as 48000 Hz everywhere** — AudioContext rate shown instead of the file's true rate. Fix: read the rate from the file header / decoded buffer.
- [ ] **WAV-not-MP3** — mp4-to-mp3, video-to-mp3, m4a-to-mp3, audio-converter output uncompressed WAV. Fix: make the ffmpeg libmp3lame path work, or bundle lamejs; label honestly.
- [ ] **ffmpeg / MediaRecorder hangs** — gif-to-mp4, webp-to-gif, gif-compressor hang forever (runVideo awaits onloadedmetadata with no onerror/timeout; image inputs never fire it). Fix: reject non-video inputs with a named error + timeout; route GIF/WebP through the image path.
- [ ] **"Compress" tools enlarge files** — video-compress 3.8× larger, compress-video-for-discord/email larger than input. Fix: bitrate derived from input + quality selector + before/after sizes.
- [ ] **Fake data** — BPM/key estimate (key picked from a fixed list by average energy), mp3-to-midi fallback values, 48000 Hz sample rate. Fix: compute real values or label honestly.
- [ ] **No AVIF encoder** — jpg-to-avif, png-to-avif, webp-to-avif all emit WebP. Fix: real AVIF encoding or remove the tools.
- [ ] **TIFF undecodable** — tiff-to-pdf, tiff-to-jpg, tiff-to-png all fail ("Could not decode image"). Fix: real TIFF decoder (UTIF.js) in the image path.
- [ ] **GIF cluster broken** — gif-frames, gif-maker, gif-maker-media: none produces/extracts animated GIF frames. Fix: gifuct-js decode + gif.js encode.
- [ ] **SVG rejected** — svg-to-png, svg-to-webp, svg-to-jpg reject valid SVG ("Could not identify the image format"). Fix: decode SVG via blob URL / Image.
- [ ] **Empty-field-counts-as-0** — GPA, CGPA and other calculators treat blank fields as 0. Fix: ignore blank fields.
- [ ] **PDF editor is not Sejda-like** — ours breaks the PDF into clickable text runs; Sejda shows one clean page. Fix: rebuild the editor (see Competitor gaps below; Sejda comparison with the user's chemistry PDF is running).
- [ ] **45 stub descriptions** — all `pdf-*` slugs share the identical generic description. Fix: real per-tool descriptions.
- [ ] **Duplicate slugs** — 11 near-duplicate pairs (merge-pdf/pdf-merge, split-pdf/pdf-split, compress-pdf/pdf-compress, pdf-editor/edit-pdf-text, pdf-compare/compare-pdfs, x-tweet-card-maker/Post Formatter, page-numbers/headers-footers, bates-numbering/pdf-bates, flatten-pdf/pdf-flatten). Fix: one canonical slug per function, redirect the other.
- [ ] **Caption/signature overlay** — wire CaptionOverlay into every visual-output tool (component built: src/components/CaptionOverlay.tsx; off by default, normal flow unchanged).


## Competitor gaps (live comparisons, 2026-12-05)

From Jellykit (10 tools compared; deeper in 8, ours wins remove-background), iHatePDF (7 tools compared) and Sejda (editor + tools; comparison running with the user's chemistry PDF). Inventory: Jellykit's only tool we lack is **scientific-calculator-pro**; Sejda tools we lack: deskew-pdf, grayscale-pdf, pdf-bookmarks (editor), pdf-forms (creator), split-pdf-down-the-middle, rename-pdf; iHatePDF's 8 "missing" sitemap URLs are all 404 — they do not exist.

- [ ] **Split modes** (iHatePDF) — Custom visual cut points, Every page, Equal parts, Pick pages, By size, In half, Chapters, By text. Ours: one range box.
- [ ] **PDF-to-Word modes** (iHatePDF) — Editable (structure recovery: headings/lists/tables/columns), Exact layout, Picture perfect. Ours: zero options. Their stack (reverse-engineered from their public bundle): pdf.js + pdf-lib + mammoth + docx, all client-side — same open libraries we use, plus mammoth/docx for the Word build.
- [ ] **Visual PDF editor** (iHatePDF + Sejda + Jellykit) — in-place text editing in native fonts, Sign/Draw/Insert modes, per-page rotate/duplicate/delete, Find & Replace, Pen, shapes, Comment/Link/Redact, signature, Pages panel, per-page Properties. Ours: click-to-rewrite runs + overlays only.
- [ ] **Chat with PDF** (iHatePDF) — multi-turn, multi-PDF up to 10, history pane. Ours: one-shot Q&A. Same Gemini BYOK key both sides.
- [ ] **OCR depth** (iHatePDF) — 20 languages + auto-detect + page-range selection. Ours: 10 languages, no auto-detect/range.
- [ ] **Merge-page editing** (iHatePDF) — visual per-page organise (rotate/delete thumbnails, cross-file reorder) + per-file crop Fit/Fill. Ours: merge mechanics are deeper (duplex interleave, reverse, ranges, blank pages).
- [ ] **Compress guidance** (iHatePDF) — named tiers with DPI guidance, preset target sizes, multi-file batch.
- [ ] **Photo editor depth** (Jellykit) — crop/rotate/perspective with aspect presets, 13 Adjust sliders, shapes, brush/eraser, frame & border, layers, image layers, zoom 25–200%.
- [ ] **Audio inspector** (Jellykit) — waveform + player + PNG download + stat cards (true sample rate, bitrate, Peak/RMS dBFS). Ours shows no waveform or stats.
- [ ] **Markdown editor** (Jellykit) — layout switch, HTML + .md export, Open file, word count, autosave, GFM.
- [ ] **Regex tester** (Jellykit) — flags, Replace, Matches panel with capture groups, 16-pattern library, cheatsheet.
- [ ] **Timestamp converter** (Jellykit) — unit selector, live clock, copyable outputs, Time Zones panel. Ours is a date-difference calculator, not a timestamp converter.
- [ ] **QR generator** (Jellykit) — types (Link/Text/Wi-Fi/Email/Phone/SMS/Contact/Location), error correction, colours, quiet zone, size, round dots, SVG+PNG.
- [ ] **Password generator** (Jellykit) — 4 modes, strength/entropy meter, batch of 5, Copy all.
- [ ] **Scientific Calculator Pro** (Jellykit-only tool) — full keypad, DEG/RAD/GRAD, trig + hyperbolic, logs, powers/roots, factorial/Gamma, nCr/nPr, constants + physical constants, memory, History panel.
- [ ] **Audio trimmer** (Jellykit) — draggable waveform selection with edge handles, Play selection, Start/End fields, Fade In/Out, Volume, Save WAV 16-bit 44.1 kHz.
- [ ] **Deskew, grayscale PDF, bookmark editor, form creator, split-down-the-middle, rename-pdf** (Sejda) — tools we do not have at all.
- [ ] **Editor rebuild — drag placement bug (P0)** — drag-drawn rectangle/highlight/whiteout land ~300–400 px right of the drag on the user's chemistry PDF (verified by 2× crop). Fix: correct the canvas coordinate transform (scroll/offset) before anything else.
- [ ] **Editor rebuild — text runs shattered into per-letter fragments (P0)** — chemistry cover: 39 clickable runs, the curved title is 22 single-letter buttons. Fix: group raw PDF text operators into words/lines before exposing them as editable runs.
- [ ] **Editor rebuild — edited-text preview double-renders (P0)** — replacement drawn small, truncated, original showing through. Fix: redraw the run at its own font size/position and cover the original.
- [ ] **Editor rebuild — zoom, thumbnails, page tools, search/Find & Replace** — no zoom, no thumbnail rail/multi-page view, no per-page delete/rotate/insert/reorder, no search. Fix: add all four.
- [ ] **Editor rebuild — signature, form fields, image insert, links, draw/pen** — none exist in the editor (signature and form-fill exist only as separate tools). Fix: add to the toolbar.
- [ ] **Editor rebuild — shapes, highlight colours, per-object toolbar, undo/redo, text formatting, blank start** — only a black Rectangle; fixed-yellow highlight; no object selection/move/delete; single-step Undo only; added text has no formatting; no blank-document start. Fix: ellipse/line/arrow + style/fill/opacity, 5 highlight colours + underline/strike-out, floating per-object toolbar, selective-revert undo list + redo, text formatting controls, blank-page start.
- [ ] **Editor rebuild — image/scanned pages degrade** — "Image / Scanned Page detected" warning + blank-looking canvas (Polymers p1, test.pdf p2 after Apply). Fix: render the page image properly and allow annotation over it; keep our edge (text-run editing works where Sejda's is blocked on scans).
- [ ] **New-feature ideas (neither site has them)** — fix-blurry-pdf (deblur/sharpen), multi-file protect/watermark/split (batch PDF ops).

### Jellykit live depth audit — CALC-1 (2026-12-05, 20 tools, all tested live on both sites)
Tally: JELLYKIT-DEEPER 11, OURS-DEEPER 1, EQUAL 3, OURS-BROKEN 5. Hand-verified numbers: age 27y 6m 20d (1999-05-15 to 2026-12-05), BMI 22.86, compound $10,000 at 10% 5y = $16,105.10, CAGR 14.87%, break-even 2,000 units. Full results: `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`.
- [ ] **age-calculator — Jellykit deeper.** How deep: "Born on a Saturday" (weekday of birth), next birthday "Saturday, May 15, 2027 — turns 28", per-result Copy buttons. Ours is correct (27y 6m 20d, 330 months, 10,066 days, next birthday in 161 days) and has a better native date picker. Fix: add weekday-of-birth line, next-birthday date + "turns N", Copy buttons.
- [ ] **area-converter — Jellykit deeper.** How deep: full unit converter with Length/Area/Volume/Mass/Temp/Speed/Time/Data/Pressure/Energy/Angle tabs, 10 area units, Swap, per-row Copy, all-units table. Ours: no unit choice, fields mislabelled Primary/Rate/Term, only sq.m→sq.ft→acres (maths correct: 10,000 sq.m = 107,639.10 sq.ft = 2.4710 acres). Fix: one shared From/To converter component with Swap + all-units table (also fixes bytes-converter, length-converter).
- [ ] **ascii-converter — OURS BROKEN.** How deep: Jellykit "Hi" → 72 105, Text→ASCII/ASCII→Text, formats Decimal/Hex/Binary/Octal/Unicode/Escaped/Base32/ROT13/Morse, separator Space/None/Comma/Line, Open file, Copy. Ours: generic textbox, Run returns input unchanged ("Hi" → "Hi"). Fix: build the real converter (already listed as PARTIAL in DEV-1 — upgrade to FAIL priority, this is a stub, not a partial).
- [ ] **average-calculator — OURS DEEPER.** Jellykit: mean/sum/count only. Ours adds median + std dev, correct (10–50 → mean 30, median 30, std dev 14.1421). Fix: none — add per-result Copy buttons only.
- [ ] **bill-generator — Jellykit deeper.** How deep: 3 line items, live formatted BILL preview, Bill no./Date, currency USD, paper Letter/A4, From/Customer fields, Tax 8.5%, Discount %/Amount, New/Print/PDF, saved in browser (subtotal $3,480 + tax $295.80 = $3,775.80, correct). Ours: no preview/bill no./date/currency/paper/discount/print — but better for India (GSTIN, HSN/SAC, IGST toggle, ₹1,000 + 18% GST = ₹1,180, Download Invoice PDF). Fix: add live preview + bill no./date + currency + paper + discount + Print — keep GST fields as the differentiator.
- [ ] **binary-converter — OURS BROKEN.** How deep: Jellykit "Hello ✓ Jellykit" → binary, format dropdown, Text→Binary/Binary→Text, separators, Open file, Copy. Ours: "Hi" in, "Hi" out. Fix: build the real converter (already listed as PARTIAL in DEV-1 — upgrade to FAIL priority).
- [ ] **bmi-calculator — Jellykit deeper.** How deep: healthy-weight range (56.7–76.3 kg for 175 cm, verified 18.5×3.0625 / 24.9×3.0625), kg/cm vs lb/in unit toggle, Copy buttons. Both correct (Jellykit 22.9, ours 22.86, Normal/Healthy). Ours has an unused Age field. Fix: add healthy-weight range + lb/in units; delete or wire the Age field.
- [ ] **break-even-calculator — Jellykit deeper.** How deep: contribution margin per unit ($30), exact break-even value, the formula, Copy buttons. Both correct (ours $10,000/($10−$5) = 2,000 units, revenue $20,000). Fix: add contribution margin, break-even value, show the formula, Copy button.
- [ ] **bytes-converter — Jellykit deeper.** How deep: Data tab of the unit converter, 10 units (bit/Byte/KB/MB/GB/TB/KiB/MiB/GiB/TiB), Swap, all-units table, decimal-vs-binary note. Ours: hardcoded MB-only, mislabelled Primary/Rate/Term (maths correct: 10,000 MB = 9.7656 GB = 10,240,000 KB). Fix: use the shared From/To converter component (same fix as area-converter).
- [ ] **cagr-calculator — Jellykit deeper.** How deep: total growth (150%), total gained ($15,000), time to double (4.5y), the formula, Copy buttons. Both correct (Jellykit $10,000→$25,000 6y = 16.50%; ours $10,000→$20,000 5y = 14.87% — but ours has an absurd default Ending Value of 10). Fix: add total growth %, total gained, time-to-double, show the formula, fix the default.
- [ ] **calorie-calculator — Jellykit deeper.** How deep: sex (Male/Female), 5 activity levels, BMR + TDEE + mild-loss/loss/gain targets (female 30y 65kg 168cm Light: BMR 1,389, TDEE 1,910, loss 1,360, gain 2,185 — Mifflin-St Jeor verified by hand). Ours assumes male, hardcodes Moderate (1.55×), no sex/activity selector, no gain target, absurd defaults (10,000 kg, 10 cm → BMR 99,918). Fix: add sex + activity selectors (1.2–1.9), mild-loss and gain targets, realistic defaults (already listed as PARTIAL in CALC-1 — extend the fix hint with this detail).
- [ ] **case-converter — Jellykit deeper (narrow).** How deep: all 14 cases at once with a Copy button each (lower, UPPER, Title, Sentence, camelCase, PascalCase, snake_case, SCREAMING_SNAKE, kebab, Train, dot, path, Alternating, Inverse). Ours: 11 one-at-a-time preset buttons + better stats (Words/Chars/Lines/Sentences/Read time), Download .txt, Apply to Input. Fix: show all cases at once, add Alternating, Inverse, Train Case. (Batch-1 fix already wired it to transformBySlug — this is a depth upgrade, not a rebuild.)
- [ ] **chmod-calculator — Jellykit deeper.** How deep: 9 Owner/Group/Others Read/Write/Execute checkboxes, setuid/setgid/sticky, octal 755, symbolic rwxr-xr-x, presets 644/755/600/700/775/1777, per-class explanations, symbolic expression (u+x,go-w) with Use, umask 022 → new files 644/folders 755, "chmod 755 file" command builder with Copy. Ours works (Run on "755" → rwxr-xr-x) but is only an octal textbox. Fix: add checkboxes, presets, symbolic input, special bits, umask, copyable chmod command.
- [ ] **code-point-converter — OURS BROKEN.** How deep: Jellykit "Hello ✓ Jellykit" → U+0048 U+0065…, format dropdown, Text→Code Points/Code Points→Text, separators, Open file, Copy. Ours: "A" in, "A" out instead of U+0041. Fix: build the real converter (already listed as PARTIAL in DEV-1 — upgrade to FAIL priority).
- [ ] **commission-calculator — EQUAL.** Identical fields, both correct (Jellykit $18,000×5% = $900; ours $10,000×10% + $5 = $1,005). Fix: none — add the formula + Copy button only.
- [ ] **compound-interest — Jellykit deeper.** How deep: monthly contribution ($200), compounding frequency (Yearly/Quarterly/Monthly/Daily), contributions-vs-interest growth bar chart, year-by-year table (Year 1 $13,201.42; 20y total $144,572.72 on $58,000 contributed, $86,572.72 interest). Ours is correct ($10,000 at 10%, 5y, annual = $16,105.10) but has no other options. Fix: add monthly contribution, frequency selector, year-by-year table, growth chart.
- [ ] **countdown-timer — OURS BROKEN.** How deep: Jellykit named event + date/time picker, live countdown (26d 11h 52m 30s to New Year 2027-01-01), full target date/weekday, working-days-left count (19 Mon–Fri), status bar. Ours: only a 00:00 display with Start/Reset, no way to set a duration or target date — the named feature is absent. Fix: add target date/time picker + duration input + live countdown (already listed as FAIL in CALC-1 — this is the fix spec).
- [ ] **cpc-calculator — EQUAL.** Both correct (Jellykit $750/1,200 clicks = $0.63 with formula; ours $10,000/10 = $1,000). Fix: none — show the formula + Copy button; delete or wire the unused Conversions field.
- [ ] **cpm-calculator — EQUAL.** Both correct (Jellykit $750/150,000 impressions = $5.00 with formula; ours $100/10,000 = $10.00). Fix: none — show the formula + Copy button; fix the absurd default (10 impressions → $1,000,000 CPM); delete or wire the unused Clicks field.
- [ ] **csv-delimiter-converter — OURS BROKEN.** How deep: Jellykit Input delimiter Detect (Comma) + Output delimiter dropdowns (comma/semicolon/tab/pipe), Quoting When needed/Always, Trim cells, Windows line endings, file open, Copy/Download, live preview, row/column status ("4 rows × 3 columns", quoted-field handling). Ours: no delimiter selector; Run only prepends "Rows: 4 / Columns: 3" and echoes input unchanged — comma→semicolon conversion is impossible. Fix: build the real converter with delimiter dropdowns + quoting + preview (already listed as FAIL in DEV-1 — this is the fix spec).
- [ ] **CALC-1 systemic (from the live comparison).** Our calculator pages share one generic template: mislabelled Primary/Rate/Term fields (area, bytes), unused fields (BMI Age, CPC Conversions, CPM Clicks), absurd defaults (calorie 10,000 kg, CAGR ending 10, CPM 10 impressions). Jellykit's edge is per-tool UI: each calculator is its own component with its own fields, a visible formula, and a Copy button on every result. Our edges to keep: average median/std dev, bill GST fields, case stats/download, faster loading (Jellykit shows a "Loading tool…" spinner on most pages), 2-decimal BMI precision. Fix: replace Primary/Rate/Term with real labels on every calculator, give every tool a realistic default, show the formula + Copy on every result.

### Jellykit live depth audit — IMAGE-1 (2026-12-05, 20 tools, tested live with photo.jpg/photo.png 800x600)
Tally: JELLYKIT-DEEPER 11, OURS-BROKEN 9, EQUAL 0, OURS-DEEPER 0. Dominant finding: most ZeroPDF image pages are the SAME generic converter template (format dropdown, width/height, quality slider, rotate/flip) regardless of the tool name — the named feature is often absent entirely. Full results: `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`.
- [ ] **add-text-to-image — Jellykit deeper.** How deep: Style tabs Meme/Caption bar/Text, 9 position presets, draggable text on live preview, Typeface (Impact/Sans/Serif/Mono/Handwritten), Size slider, text color, Outline + outline color, Export JPG/PNG. Ours: only a "Text overlay" textbox + generic converter. Fix: add font/size/color, 9 position presets + drag on preview, outline, Meme/Caption-bar styles.
- [ ] **avif-to-jpg / avif-to-png — Jellykit deeper.** How deep: output format PNG/JPEG/WebP/AVIF, Quality 85%, transparency background for JPEG, collapsible Resize, filename suffix, batch Add. Ours: preset format only; ours shows a meaningless Quality slider for lossless PNG; our "Supported Input" list omits AVIF. Fix: add format choice + Resize + suffix + transparency background; fix the input list; hide Quality for PNG. True AVIF decode still untested (no .avif fixture — see Fixtures section).
- [ ] **background-generator — OURS BROKEN.** How deep: Jellykit is a real generator — 14 types (Solid, Linear, Radial, Mesh, Noise/grain, Dots, Grid, Stripes, Diagonal lines, Checkerboard, Waves, Zigzag, Triangles, Circles), Shuffle, preset palettes, 4 editable colors + Add color, size presets (Desktop 1920x1080, 4K, Phone, Square, Tile, Banner) + W/H, live preview, Download JPG/PNG. Ours is just the generic converter — generates no background at all. Fix: build the real generator (14 types + palettes + sizes + preview).
- [ ] **barcode-generator / ean-barcode — Jellykit deeper.** How deep: format tabs Code128/EAN-13/UPC-A/EAN-8/Code39, Bar width 3px, Height 110px, Show text, bar/background colors, Download SVG/PNG, live preview; EAN-13: entering 12 digits auto-adds the check digit (400638133393 → 4006381333931). Ours works (Code128 PNG; valid EAN-13 PNG) but has no format tabs, bar controls, colors or SVG. Fix: one shared barcode editor (format tabs, bar width/height, show-text, colors, SVG download, EAN check-digit handling).
- [ ] **batch-crop — OURS BROKEN.** How deep: Jellykit ratios Original/1:1/4:5/4:3/3:2/16:9/9:16/2:3/21:9/Circle, Keep (Center), Rotate & flip, Frame (Rounded corners/Border/Padding/Shadow + Transparent background), Export PNG/JPG/WebP, ZIP; 800x600→600x600 verified. Ours: multi-file upload works but no crop ratio/position/frame — it only converts. Fix: build crop tooling (ratios + Circle mask + Keep + frame + ZIP export) — shared with circle-crop.
- [ ] **batch-images / batch-resize — Jellykit deeper.** How deep: Output format Same/PNG/JPEG/WebP/AVIF, Quality 85%, transparency background, Resize None/Max size/Percent/Exact with Longest side 1920px (no enlarging), Suffix -resized. Ours: forces WebP on all files (batch-images), W/H only (batch-resize), no "Same" format, resize modes, background or suffix. Fix: add format choice incl. "Same", resize modes, transparency background, suffix; ZIP for batch.
- [ ] **blur-image / emboss-image / colorize-image — OURS BROKEN.** How deep: Jellykit is ONE full effects editor with 21 effects (Grayscale, Sepia, Invert, Duotone, Posterize, Threshold, Emboss, Edge detection, Pencil sketch, Halftone dots, Pixelate, Colorize, Vignette, Film grain, Gamma, Sharpen, Blur, Solarize, Brightness & contrast, Hue shift, Warm/cool), Radius 6px, Strength 100%, "Hold for original", Export PNG/JPG/WebP, live preview. Ours: no effect of any kind on any of the three pages. Fix: build ONE shared effects engine (21 effects + Strength/Radius + Hold-for-original + live preview) — fixes all three in one build.
- [ ] **bmp-to-png — Jellykit deeper.** How deep: converter template with format choice, Resize, Suffix, batch Add. Ours: preset PNG, W/H, rotate/flip; JPG→PNG verified (18 KB → 65.4 KB). Fix: format choice + Resize + suffix. True BMP decode untested (no .bmp fixture).
- [ ] **circle-crop — OURS BROKEN.** How deep: Jellykit Circle preset (+ other ratios), Keep Center, Rotate & flip, Frame Border/Padding/Shadow, Transparent background, Export PNG/JPG/WebP, live circular preview 800x600→600x600. Ours: no circle mask at all — plain converter. Fix: build with the shared crop tooling (same fix as batch-crop).
- [ ] **code-to-image — Jellykit deeper.** How deep: syntax-highlighted live preview in a macOS-style window, Language (Auto-detect/JavaScript), Window title, Window controls + Line numbers, Theme (Ink), 7 background swatches, Font size 15px, Padding 56px, Export scale 2x, Copy Image, Export PNG. Ours works (plain monospace on dark, W 800 / H 450, one swatch, Generate & Download PNG) but has no highlighting/language/theme/window chrome/font size/padding/scale. Fix: add highlighting, language/theme, window chrome, line numbers, font size, padding, export scale.
- [ ] **color-blindness-simulator — OURS BROKEN.** How deep: Jellykit palette hex input with simulated rows (Typical, Deuteranopia ~6% of men, Protanopia ~2%, Tritanopia rare, Achromatopsia) each with converted hex values, plus image upload with per-type previews + individual PNG downloads (verified with photo.jpg). Ours is a CSS gradient/box-shadow generator — no simulation whatsoever. Fix: build the real simulator (palette + image, 5 vision types).
- [ ] **color-extractor — Jellykit deeper.** How deep: 8 dominant colors with % share (62% #3c77db, 26% #ffffff, 10% #fedc01…), color-count slider, HEX/RGB/HSL toggle, click image to sample a pixel (copies color), Copy CSS :root block. Ours extracts a real 8-color palette but has no % share, count control, toggle, sampler or Copy CSS. Fix: add % share, count slider, HEX/RGB/HSL toggle, pixel sampler, Copy CSS.
- [ ] **color-tools — OURS BROKEN.** How deep: Jellykit's slug resolves to its Color Picker — tabs Convert/Harmonies/Scale/Palette generator, HEX #7b9cff with RGB/HSL/HSV/CSS-var copy, Hue/Saturation/Lightness/Alpha sliders, Tints + Shades rows, Random button. Ours is the same gradient/box-shadow CSS generator as color-blindness-simulator — no color conversion, harmonies, scale or palette generation. Fix: build the real color picker (conversion, harmonies, tints/shades scale, palette generator).
- [ ] **favicon-generator — OURS BROKEN.** How deep: Jellykit previews at 16/32/48/96/180px on light and dark, Shape Square/Rounded/Circle, Padding slider + Fill background, Site name, Download ZIP with 8 files (favicon.ico 16/32/48, PNG favicons, Apple touch icon, Android/PWA icons incl. maskable, manifest) + copyable HTML <head> snippet + Manifest button. Ours: plain converter — no .ico, no multi-size set, no manifest, no snippet, no letter/emoji mode. Fix: build the real favicon generator (.ico + sizes + Apple/PWA/maskable + manifest + snippet + ZIP + letter/emoji).
- [ ] **gradient-generator — Jellykit deeper.** How deep: Type Linear/Radial/Conic, Angle 135°, 3 color stops (#1E1B4B 0%, #7C3AED 55%, #F472B6 100%) with add/remove + position %, Presets (Dusk, Ocean, Ember, Mint, Slate, Aurora), Randomize, Copy CSS, Export image PNG 1920x1080. Ours works (2 colors, angle, live preview, Copy CSS) + box-shadow styling, but no 3rd stop, no radial/conic, no presets, no PNG export. Fix: add 3+ stops, radial/conic, presets, PNG export.
- [ ] **IMAGE-1 systemic.** The generic converter template is the root cause across the whole Image & Design family — the same fix pattern as CALC-1 (per-tool UI, not a shared template). Our verified strengths: the conversion engine itself works (correct previews/downloads), per-result previews with dimensions/sizes, width/height, rotate/flip; color-extractor palette and both barcode generators render correctly; gradient generator works. Fix order: (1) stop shipping the converter under names it does not implement (9 broken pages), (2) shared crop tooling, (3) shared 21-effect engine, (4) generators, (5) favicon, (6) color tools, (7) barcode depth, (8) converter-template depth, (9) add-text depth, (10) code-to-image + color-extractor extras.

## Reverse-engineering notes (how the competitors do it — from their public client bundles, not copied code)

- **Jellykit**: Next.js + Turbopack, one shared bundle for all tools; no pdf.js/pdf-lib in the client bundle (their PDF processing is not client-side pdf.js/pdf-lib — likely server-side). Tool UI is a React component per tool with a shared tool registry. Nothing to lift; the lesson is UI depth, not a library.
- **iHatePDF**: single Vite bundle, fully client-side — pdf.js (42 mentions) + pdf-lib + mammoth + docx + xlsx/pptx builders. Their PDF-to-Word "Editable" mode is pdf.js text extraction → structure detection → `docx` library build. We already use pdf.js + pdf-lib; add mammoth + docx for the Word modes.
- **Sejda**: server-side processing; the editor is a full app. Our editor rebuild should use pdf.js rendering + an overlay layer (the same approach our batch-1 editor uses, extended with Sejda's toolbar set).
- Rule: use the same open libraries and techniques, never their proprietary code.
- **Jellykit calculators (CALC-1 live audit, 2026-12-05):** the depth is NOT a different engine — it is per-tool UI. Each calculator is its own React component with its own fields, its own extra outputs, a visible formula line, and a Copy button on every result. The unit converter is one shared component with category tabs (Length/Area/Volume/Mass/Temp/Speed/Time/Data/Pressure/Energy/Angle), From/To dropdowns, Swap and an all-units table. The bill generator is a form + live formatted preview + Print/PDF. Our calculators share one generic 3-field template (Primary/Rate/Term) with the tool name changed — that is the root cause of the shallowness. Fix: build one shared From/To converter component and give each calculator its own fields/outputs/formula/Copy, the same way Jellykit does. No new library is needed for this.


## Fixtures still needed (for UNPROVEN re-tests)

- Stereo WAV (vocal-remover), a beat WAV (bpm-detector), real-speech audio (audio-to-pdf, text-to-speech), AVIF image, HEIC image.
- Minimal .stl, .dxf, .gpx, .har and a font file (DICOM/NIfTI/GPX/Gerber/PSD/STEP/DWG/DXF/STL/HAR/font viewers).
- A signed PDF, an encrypted PDF, a bank-statement PDF, a real certificate (pdf-to-pdfa, pdf-unlock, pdf-sign).


## Developer & Data — 79 tools need work

- [ ] **batch-rename** (FAIL, DEV-1) — no rename controls — shows file analysis instead Fix: add the missing control/input. [OPEN]
- [ ] **csv-chart** (FAIL, DEV-1) — no chart [OPEN]
- [ ] **csv-delimiter-converter** (FAIL, DEV-1) — no conversion [OPEN]
- [ ] **csv-formatter** (FAIL, DEV-1) — no formatting [OPEN]
- [ ] **csv-merge-columns** (FAIL, DEV-1) — no merge [OPEN]
- [ ] **csv-missing** (FAIL, DEV-1) — no missing-value report [OPEN]
- [ ] **csv-sort-filter** (FAIL, DEV-1) — no sorting [OPEN]
- [ ] **csv-split-column** (FAIL, DEV-1) — no split [OPEN]
- [ ] **csv-studio** (FAIL, DEV-1) — generic template only Fix: build the tool-specific UI/logic, not the shared template. [OPEN]
- [ ] **csv-to-sql** (FAIL, DEV-1) — no SQL at all [OPEN]
- [ ] **curl-converter** (FAIL, DEV-2) — echoes input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **decrypt-file** (FAIL, DEV-2) — no ciphertext produced at all, no password field — encrypt/decrypt round-trip impossible Fix: add the missing control/input. [OPEN]
- [ ] **decrypt-text** (FAIL, DEV-2) — no ciphertext produced at all, no password field — encrypt/decrypt round-trip impossible Fix: add the missing control/input. [OPEN]
- [ ] **encrypt-file** (FAIL, DEV-2) — no ciphertext produced at all, no password field — encrypt/decrypt round-trip impossible Fix: add the missing control/input. [OPEN]
- [ ] **encrypt-text** (FAIL, DEV-2) — no ciphertext produced at all, no password field — encrypt/decrypt round-trip impossible Fix: add the missing control/input. [OPEN]
- [ ] **file-compare** (FAIL, DEV-2) — only first file's metadata, no verdict [OPEN]
- [ ] **folder-inspector** (FAIL, DEV-2) — no folder picker, single-file metadata only [OPEN]
- [ ] **git-branch-name** (FAIL, DEV-2) — echoes input, no slugifying Fix: implement the real logic — no echo. [OPEN]
- [ ] **github-url-parser** (FAIL, DEV-2) — echoes URL, no breakdown Fix: implement the real logic — no echo. [OPEN]
- [ ] **gitignore-generator** (FAIL, DEV-2) — echoes "node python", no patterns Fix: implement the real logic — no echo. [OPEN]
- [ ] **html-decode** (FAIL, DEV-3) — no preview at all [OPEN]
- [ ] **html-formatter** (FAIL, DEV-3) — no preview at all [OPEN]
- [ ] **html-playground** (FAIL, DEV-3) — no preview at all [OPEN]
- [ ] **http-client** (FAIL, DEV-3) — no method/URL fields, nothing sent Fix: add the missing control/input. [OPEN]
- [ ] **http-headers-reference** (FAIL, DEV-3) — shows an ASCII table, no headers [OPEN]
- [ ] **httpie-generator** (FAIL, DEV-3) — 192.168.1.1 → same, not 3232235777 [OPEN]
- [ ] **ip-converter** (FAIL, DEV-3) — 192.168.1.1 → same, not 3232235777 [OPEN]
- [ ] **ip-range-to-cidr** (FAIL, DEV-3) — code not executed [OPEN]
- [ ] **ipv6-calculator** (FAIL, DEV-3) — code not executed [OPEN]
- [ ] **javascript-playground** (FAIL, DEV-3) — code not executed [OPEN]
- [ ] **json-path** (FAIL, DEV-3) — no JSON/path fields Fix: add the missing control/input. [OPEN]
- [ ] **json-schema** (FAIL, DEV-3) — no schema generated [OPEN]
- [ ] **json-to-sql** (FAIL, DEV-3) — no SQL generated [OPEN]
- [ ] **json-unflatten** (FAIL, DEV-4) — flat keys stay flat [OPEN]
- [ ] **jwt-generator** (FAIL, DEV-4) — echoes payload, no token produced Fix: implement the real logic — no echo. [OPEN]
- [ ] **octal-converter** (FAIL, DEV-4) — 8 → "8", not 10 [OPEN]
- [ ] **query-string-builder** (FAIL, DEV-4) — echoes JSON, no "?a=1&b=2" Fix: implement the real logic — no echo. [OPEN]
- [ ] **query-string-parser** (FAIL, DEV-4) — "?a=1&b=2" → red "Invalid input format" [OPEN]
- [ ] **random-name** (FAIL, DEV-4) — random gibberish, not names [OPEN]
- [ ] **random-picker** (FAIL, DEV-4) — no list input, outputs gibberish Fix: add the missing control/input. [OPEN]
- [ ] **semver-calculator** (FAIL, DEV-5) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **semver-parser** (FAIL, DEV-5) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **sql-insert-generator** (FAIL, DEV-5) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **subnet-calculator** (FAIL, DEV-5) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **totp-generator** (FAIL, DEV-5) — outputs a random symbol string, not a 6-digit TOTP code [OPEN]
- [ ] **unicode-converter** (FAIL, DEV-5) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **unicode-inspector** (FAIL, DEV-5) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **utm-builder** (FAIL, DEV-5) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **xml-formatter** (FAIL, DEV-6) — echoes input byte-identical, no indentation Fix: implement the real logic — no echo. [OPEN]
- [ ] **xml-validator** (FAIL, DEV-6) — valid and invalid both echo input, no verdict Fix: implement the real logic — no echo. [OPEN]
- [ ] **ascii-converter** (PARTIAL, DEV-1) — "Hello" → "Hello", no codes [OPEN]
- [ ] **axios-generator** (PARTIAL, DEV-1) — verb left inside URL, no import [OPEN]
- [ ] **base32-encoder** (PARTIAL, DEV-1) — "Hello" → "Hello", expected JBSWY3DP [OPEN]
- [ ] **binary-converter** (PARTIAL, DEV-1) — "Hi" → "Hi", no binary [OPEN]
- [ ] **cidr-splitter** (PARTIAL, DEV-1) — echoes input, no subnet split Fix: implement the real logic — no echo. [OPEN]
- [ ] **code-point-converter** (PARTIAL, DEV-1) — "A" → "A", no U+0041 [OPEN]
- [ ] **conventional-commit** (PARTIAL, DEV-1) — echoes, no feat: formatting Fix: implement the real logic — no echo. [OPEN]
- [ ] **cron-helper** (PARTIAL, DEV-1) — echoes, no human explanation/next runs Fix: implement the real logic — no echo. [OPEN]
- [ ] **csv-analyzer** (PARTIAL, DEV-1) — rows/cols + echo only Fix: implement the real logic — no echo. [OPEN]
- [ ] **csv-validator** (PARTIAL, DEV-2) — counts only, no Valid/Invalid verdict, malformed input not flagged Fix: add the missing control/input. [OPEN]
- [ ] **html-minifier** (PARTIAL, DEV-3) — collapses spaces only, no inter-tag stripping [OPEN]
- [ ] **json-escape** (PARTIAL, DEV-3) — valid JSON escapes, plain text errors [OPEN]
- [ ] **json-flatten** (PARTIAL, DEV-3) — objects flattened, arrays not [OPEN]
- [ ] **json-validator** (PARTIAL, DEV-4) — no "Valid" verdict on valid JSON [OPEN]
- [ ] **json-viewer** (PARTIAL, DEV-4) — pretty-print only, no tree/highlight [OPEN]
- [ ] **mime-lookup** (PARTIAL, DEV-4) — only 7 types in the database [OPEN]
- [ ] **mock-csv** (PARTIAL, DEV-4) — fixed canned 5-user output, schema input ignored [OPEN]
- [ ] **mock-data-generator** (PARTIAL, DEV-4) — fixed canned 5-user output, schema input ignored [OPEN]
- [ ] **mock-json** (PARTIAL, DEV-4) — fixed canned 5-user output, schema input ignored [OPEN]
- [ ] **passphrase-generator** (PARTIAL, DEV-4) — generates passwords, not word passphrases [OPEN]
- [ ] **regex-escape** (PARTIAL, DEV-5) — only 4 patterns, clicking does nothing [OPEN]
- [ ] **regex-library** (PARTIAL, DEV-5) — only 4 patterns, clicking does nothing [OPEN]
- [ ] **regex-match-extractor** (PARTIAL, DEV-5) — all work but no Copy/Download [OPEN]
- [ ] **regex-splitter** (PARTIAL, DEV-5) — all work but no Copy/Download [OPEN]
- [ ] **user-agent** (PARTIAL, DEV-5) — all work but no Copy/Download [OPEN]
- [ ] **yaml-formatter** (PARTIAL, DEV-6) — parses YAML but outputs JSON, not reformatted YAML [OPEN]
- [ ] **zip-tool** (PARTIAL, DEV-6) — only creates a ZIP, identical to zip-create — no list/browse/extract [OPEN]
- [ ] **tsv-to-csv** (UNPROVEN, DEV-5) — literal tab cannot be typed through the browser input path; no file input on the page Fix: add the missing control/input. [UNPROVEN — needs fixture/key/hardware]
- [ ] **zip-browser** (UNPROVEN, DEV-6) — no sample.zip was granted to test it — only sample.txt/csv; with a text file it shows metadata and a "Create ZIP" button, no browse/list UI [UNPROVEN — needs fixture/key/hardware]

## Business / Misc / AI — 65 tools need work

- [ ] **aes-256-gcm-vault** (FAIL, MISC-2) — encrypts but has NO decrypt mode — round-trip impossible [OPEN]
- [ ] **cron-next-runs** (FAIL, MISC-2) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **csv-sql-filter** (FAIL, MISC-3) — no upload, no SQL input Fix: add the missing control/input. [OPEN]
- [ ] **email-signature-builder** (FAIL, MISC-2) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **graphql-formatter** (FAIL, MISC-2) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **jpg-to-avif** (FAIL, MISC-3) — all emit WebP, no AVIF Fix: emit the promised format. [OPEN]
- [ ] **json-to-xml** (FAIL, MISC-2) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **latex-math-renderer** (FAIL, MISC-1) — echoes "E=mc^2", no typesetting Fix: implement the real logic — no echo. [OPEN]
- [ ] **mermaid-diagram-editor** (FAIL, MISC-1) — echoes input, no diagram Fix: implement the real logic — no echo. [OPEN]
- [ ] **openapi-inspector** (FAIL, MISC-2) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **png-to-avif** (FAIL, MISC-3) — all emit WebP, no AVIF Fix: emit the promised format. [OPEN]
- [ ] **punycode-converter** (FAIL, MISC-3) — echoes input Fix: implement the real logic — no echo. [OPEN]
- [ ] **svg-to-jpg** (FAIL, MISC-3) — reject valid SVG — same error as svg-to-png [OPEN]
- [ ] **svg-to-webp** (FAIL, MISC-3) — reject valid SVG — same error as svg-to-png [OPEN]
- [ ] **tiff-to-jpg** (FAIL, MISC-4) — same "Could not identify the image format" error as tiff-to-pdf [OPEN]
- [ ] **tiff-to-png** (FAIL, MISC-4) — same "Could not identify the image format" error as tiff-to-pdf [OPEN]
- [ ] **webp-to-avif** (FAIL, MISC-3) — all emit WebP, no AVIF Fix: emit the promised format. [OPEN]
- [ ] **x-tweet-card-maker** (FAIL, MISC-5) — serves the X/LinkedIn Post Formatter instead — no tweet card rendered [OPEN]
- [ ] **xml-to-json** (FAIL, MISC-2) — all echo input verbatim Fix: implement the real logic — no echo. [OPEN]
- [ ] **base58-codec** (PARTIAL, MISC-3) — encode "hello"→"Cn8eVZg" ✓, no decode mode [OPEN]
- [ ] **calcolo-codice-fiscale** (PARTIAL, MISC-7) — validator/decoder only, no generation [OPEN]
- [ ] **canada-2026-income-tax-calculator** (PARTIAL, MISC-7) — federal only, no province [OPEN]
- [ ] **citation-generator** (PARTIAL, MISC-7) — stray ". ." when Publisher blank [OPEN]
- [ ] **collab-whiteboard** (PARTIAL, MISC-1) — local drawing + PNG export work, no room/share/peer UI [OPEN]
- [ ] **concrete-paint-tile-calculator** (PARTIAL, MISC-6) — area input only — no tile/concrete, no length/width Fix: add the missing control/input. [OPEN]
- [ ] **cps-click-speed-test** (PARTIAL, MISC-4) — counts clicks, never reports CPS [OPEN]
- [ ] **credit-note** (PARTIAL, MISC-1) — all output a generic GST invoice, not their named document — packing slip charges tax, expense report adds 18% GST [OPEN]
- [ ] **ev-vs-petrol-calculator** (PARTIAL, MISC-5) — no comparison, no price inputs Fix: add the missing control/input. [OPEN]
- [ ] **exif-gps-inspector** (PARTIAL, MISC-3) — no EXIF/GPS shown — optimizes instead [OPEN]
- [ ] **expense-report** (PARTIAL, MISC-1) — all output a generic GST invoice, not their named document — packing slip charges tax, expense report adds 18% GST [OPEN]
- [ ] **git-diff-viewer** (PARTIAL, MISC-3) — plain text echo, no diff rendering Fix: implement the real logic — no echo. [OPEN]
- [ ] **gta6-character-bio-generator** (PARTIAL, MISC-4) — one-line identity only, no bio text [OPEN]
- [ ] **gta6-countdown-timer** (PARTIAL, MISC-4) — default target 2026-11-19 is already past — shows 0s; mechanism works [OPEN]
- [ ] **gta6-map-pin-planner** (PARTIAL, MISC-5) — coordinate list, no map, no export [OPEN]
- [ ] **ics-calendar-generator** (PARTIAL, MISC-2) — valid .ics but SUMMARY hardcoded to the site title, not "Team meeting" [OPEN]
- [ ] **india-gstin-validator-decoder** (PARTIAL, MISC-7) — state code "22" never named as Chhattisgarh [OPEN]
- [ ] **instagram-bio-formatter** (PARTIAL, MISC-5) — no formatting applied [OPEN]
- [ ] **korea-4-major-insurance-salary-2026** (PARTIAL, MISC-7) — rates correct, no net-salary figure [OPEN]
- [ ] **leitor-gerador-boleto-febraban** (PARTIAL, MISC-6) — no Mod-10 validation, no generator [OPEN]
- [ ] **llm-token-cost-calculator** (PARTIAL, MISC-7) — no GPT-4o row, speculative model names [OPEN]
- [ ] **markdown-slide-deck** (PARTIAL, MISC-3) — splits slides but renders raw markdown [OPEN]
- [ ] **meta-og-serp-preview** (PARTIAL, MISC-2) — Google preview works, no OG/X card preview [OPEN]
- [ ] **packing-slip** (PARTIAL, MISC-1) — all output a generic GST invoice, not their named document — packing slip charges tax, expense report adds 18% GST [OPEN]
- [ ] **password-entropy-analyzer** (PARTIAL, MISC-2) — "password123" = "Moderate", no crack-time shown [OPEN]
- [ ] **plagiarism-checker** (PARTIAL, MISC-7) — local 4-gram overlap only, no web check [OPEN]
- [ ] **proforma-invoice** (PARTIAL, MISC-1) — all output a generic GST invoice, not their named document — packing slip charges tax, expense report adds 18% GST [OPEN]
- [ ] **purchase-order** (PARTIAL, MISC-1) — all output a generic GST invoice, not their named document — packing slip charges tax, expense report adds 18% GST [OPEN]
- [ ] **reels-tiktok-shorts-safe-zone** (PARTIAL, MISC-7) — silently centre-crops landscape image, no export [OPEN]
- [ ] **sleep-cycle-calculator** (PARTIAL, MISC-6) — static text, no wake-time input Fix: add the missing control/input. [OPEN]
- [ ] **solar-panel-roi-calculator** (PARTIAL, MISC-5) — payback 4166.7 years — wrong maths Fix: correct the calculation/output. [OPEN]
- [ ] **threads-x-thread-maker** (PARTIAL, MISC-5) — splits mid-word [OPEN]
- [ ] **verificateur-siren-tva-nir** (PARTIAL, MISC-7) — converts to TVA, no valid/invalid verdict [OPEN]
- [ ] **wareki-seireki-converter** (PARTIAL, MISC-6) — Seireki→Wareki only, no reverse [OPEN]
- [ ] **webp-avif-optimizer** (PARTIAL, MISC-3) — output larger than input, WebP only Fix: real compression with a size target. [OPEN]
- [ ] **youtube-timestamp-chapters** (PARTIAL, MISC-5) — no formatting/validation [OPEN]
- [ ] **youtube-title-tag-optimizer** (PARTIAL, MISC-5) — no score/tags [OPEN]
- [ ] **avif-to-webp** (UNPROVEN, MISC-3) — no .heic/.avif fixtures [UNPROVEN — needs fixture/key/hardware]
- [ ] **har-network-inspector** (UNPROVEN, MISC-2) — needs a .har file — none provided [UNPROVEN — needs fixture/key/hardware]
- [ ] **heic-to-jpg** (UNPROVEN, MISC-3) — no .heic/.avif fixtures [UNPROVEN — needs fixture/key/hardware]
- [ ] **heic-to-png** (UNPROVEN, MISC-3) — no .heic/.avif fixtures [UNPROVEN — needs fixture/key/hardware]
- [ ] **heic-to-webp** (UNPROVEN, MISC-3) — no .heic/.avif fixtures [UNPROVEN — needs fixture/key/hardware]
- [ ] **ico-to-png** (UNPROVEN, MISC-4) — no .ico fixture [UNPROVEN — needs fixture/key/hardware]
- [ ] **p2p-share** (UNPROVEN, MISC-1) — real WebRTC offer generated; transfer needs a second peer [UNPROVEN — needs fixture/key/hardware]
- [ ] **pem-cert-inspector** (UNPROVEN, MISC-3) — no real cert file [UNPROVEN — needs fixture/key/hardware]
- [ ] **webgpu-device-benchmark** (UNPROVEN, MISC-7) — no WebGPU adapter in this browser [UNPROVEN — needs fixture/key/hardware]

## Image & Design — 45 tools need work

- [ ] **gif-frames** (FAIL, IMG-3) — single still, no frame extraction [OPEN]
- [ ] **gif-maker** (FAIL, IMG-3) — single-file input, no animated GIF Fix: add the missing control/input. [OPEN]
- [ ] **gif-maker-media** (FAIL, IMG-3) — identical to gif-maker, no media input Fix: add the missing control/input. [OPEN]
- [ ] **image-crop** (FAIL, IMG-4) — no crop region selectable — just a WebP re-encode [OPEN]
- [ ] **image-effects** (FAIL, IMG-4) — no effect selector, preview identical Fix: add the missing control/input. [OPEN]
- [ ] **image-filters** (FAIL, IMG-4) — same — no filter, no visible change Fix: find the stall (missing error/timeout path) and fix it. [OPEN]
- [ ] **pixel-art-maker** (FAIL, IMG-7) — no pixel-size control, preview is the smooth original Fix: add the missing control/input. [OPEN]
- [ ] **posterize-image** (FAIL, IMG-7) — no banding, no levels control Fix: add the missing control/input. [OPEN]
- [ ] **qr-scanner** (FAIL, IMG-7) — accepts the QR image but never decodes it — offers a WebP conversion instead [OPEN]
- [ ] **svg-to-png** (FAIL, IMG-8) — rejects drawing.svg — "Could not identify the image format" — despite SVG being its named input [OPEN]
- [ ] **text-favicon** (FAIL, IMG-9) — no text input at all — just a converter Fix: add the missing control/input. [OPEN]
- [ ] **video-to-gif** (FAIL, IMG-9) — clip.mp4 rejected — "Could not identify the image format"; no GIF option [OPEN]
- [ ] **vignette-effect** (FAIL, IMG-9) — no vignette control, no darkening — plain conversion Fix: add the missing control/input. [OPEN]
- [ ] **background-generator** (PARTIAL, IMG-1) — only re-encodes to WebP, no background controls, preview unchanged Fix: find the stall (missing error/timeout path) and fix it. [OPEN]
- [ ] **batch-crop** (PARTIAL, IMG-1) — no crop-region/position/aspect control — only Width/Height Fix: add the missing control/input. [OPEN]
- [ ] **blur-image** (PARTIAL, IMG-2) — looks blurred but NO blur-strength control — fixed Fix: add the missing control/input. [OPEN]
- [ ] **colorize-image** (PARTIAL, IMG-2) — fixed pinkish tint only, no tint choice, no B&W→color [OPEN]
- [ ] **duotone-generator** (PARTIAL, IMG-2) — fixed blue two-tone, no color pickers [OPEN]
- [ ] **edge-detection** (PARTIAL, IMG-2) — output is a thresholded silhouette, NOT an edge map — no thin outlines, no threshold control Fix: add the missing control/input. [OPEN]
- [ ] **exif-viewer** (PARTIAL, IMG-3) — generic file properties only, NO EXIF tags at all, bogus "Last Modified: 1970-01-01" [OPEN]
- [ ] **green-screen-remover** (PARTIAL, IMG-3) — real Tolerance slider, 0% correct for the non-green sample — but no color picker despite the status telling the user to pick one, actual green removal unproven [OPEN]
- [ ] **halftone-generator** (PARTIAL, IMG-4) — no dot pattern — just grayscale [OPEN]
- [ ] **hue-shift** (PARTIAL, IMG-4) — preview IS hue-shifted but no slider — fixed amount [OPEN]
- [ ] **image-color-blindness** (PARTIAL, IMG-4) — colour-shifted but no protanopia/deuteranopia/tritanopia selector, type never named Fix: add the missing control/input. [OPEN]
- [ ] **image-metadata** (PARTIAL, IMG-5) — generic file properties only, bogus "Last Modified: 1970-01-01", no EXIF [OPEN]
- [ ] **image-pixelate** (PARTIAL, IMG-5) — no pixel-size control, preview is the sharp original — just a WebP conversion Fix: add the missing control/input. [OPEN]
- [ ] **image-redact** (PARTIAL, IMG-5) — no region selection, face fully visible — just a format conversion [OPEN]
- [ ] **image-split** (PARTIAL, IMG-5) — single download of the whole image, no tiles [OPEN]
- [ ] **image-to-ico** (PARTIAL, IMG-5) — delivers a ZIP, not a .ico file; ZIP contents unverified [OPEN]
- [ ] **image-viewer** (PARTIAL, IMG-6) — no download button at all despite "How to use" promising one Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **laptop-mockup** (PARTIAL, IMG-6) — shows a macOS window frame, not a laptop — byte-identical output to macos-window-frame, no mockup options [OPEN]
- [ ] **og-image-maker** (PARTIAL, IMG-7) — correct 1200×630 but no title-text field Fix: add the missing control/input. [OPEN]
- [ ] **phone-mockup** (PARTIAL, IMG-7) — browser-window frame, not a phone [OPEN]
- [ ] **remove-metadata** (PARTIAL, IMG-7) — no confirmation of what was stripped; output .jpeg despite WebP selected [OPEN]
- [ ] **rounded-corners** (PARTIAL, IMG-8) — no radius control; preview corners still square Fix: add the missing control/input. [OPEN]
- [ ] **sharpen-image** (PARTIAL, IMG-8) — no strength control, no visible sharpening Fix: add the missing control/input. [OPEN]
- [ ] **social-image-maker** (PARTIAL, IMG-8) — no presets, no text — just a converter [OPEN]
- [ ] **social-image-resizer** (PARTIAL, IMG-8) — resizing works but no presets [OPEN]
- [ ] **sprite-sheet-generator** (PARTIAL, IMG-8) — side-by-side combine only, no grid/metadata [OPEN]
- [ ] **threshold-image** (PARTIAL, IMG-9) — fixed threshold, no control Fix: add the missing control/input. [OPEN]
- [ ] **vcard-qr** (PARTIAL, IMG-9) — QR generated but encoded vCard is a single line with no breaks — unparseable as a contact [OPEN]
- [ ] **windows-window-frame** (PARTIAL, IMG-9) — macOS-style frame, not Windows [OPEN]
- [ ] **avif-to-jpg** (UNPROVEN, IMG-1) — no AVIF fixture; AVIF not even listed in Supported Input Fix: add the missing control/input. [UNPROVEN — needs fixture/key/hardware]
- [ ] **avif-to-png** (UNPROVEN, IMG-1) — no AVIF fixture; AVIF not even listed in Supported Input Fix: add the missing control/input. [UNPROVEN — needs fixture/key/hardware]
- [ ] **webcam-photo** (UNPROVEN, IMG-9) — needs a live camera; page shows no camera UI at all [UNPROVEN — needs fixture/key/hardware]

## Audio & Video — 36 tools need work

- [ ] **audio-joiner** (FAIL, AV/C2P) — File input accepts ONE file; second upload replaces the first. No ~10s joined file possible. Fix: add the missing control/input. [OPEN]
- [ ] **audio-pitch** (FAIL, AV/C2P) — No pitch/semitone control at all — only Trim/Speed/Gain/Fade. Export is unmodified. Fix: add the missing control/input. [OPEN]
- [ ] **audio-spectrogram** (FAIL, AV/C2P) — No spectrogram ever rendered — no canvas, no frequency display. Only exports a WAV. [OPEN]
- [ ] **audio-waveform** (FAIL, AV/C2P) — No waveform ever drawn — no canvas or image. Only exports a WAV. [OPEN]
- [ ] **gif-compressor** (FAIL, AV/C2P) — Stuck on "Encoding…" ~50s (input already below the 200 KB target) Fix: find the stall (missing error/timeout path) and fix it. [OPEN]
- [ ] **gif-to-mp4** (FAIL, AV/C2P) — Stuck on "Encoding locally in your browser…" ~90s, no output, no error Fix: find the stall (missing error/timeout path) and fix it. [OPEN]
- [ ] **webp-to-gif** (FAIL, AV/C2P) — Stuck on "Encoding…" ~75s, no output, no error Fix: find the stall (missing error/timeout path) and fix it. [OPEN]
- [ ] **add-audio-to-video** (PARTIAL, AV/C2P) — "Exported 0.34 MB (640×360)" — no Download button, unverifiable Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **audio-converter** (PARTIAL, AV/C2P) — Exports WAV only — NO MP3 option anywhere despite the name [OPEN]
- [ ] **audio-inspector** (PARTIAL, AV/C2P) — One-line status only; sample rate WRONG (reports 48000 Hz, file is 44100 Hz — AudioContext rate, not the file's). No bit depth/bitrate panel. Fix: correct the calculation/output. [OPEN]
- [ ] **audio-tempo** (PARTIAL, AV/C2P) — Only a plain Speed slider — 2× gives the same output as the Speed tool (pitch shifts too). No pitch-preserving tempo. [OPEN]
- [ ] **audio-trim-fade** (PARTIAL, AV/C2P) — Auto-exports full-length WAV on upload — NO trim or fade controls at all Fix: add the missing control/input. [OPEN]
- [ ] **bpm-detector** (PARTIAL, AV/C2P) — "120 Estimated BPM, Bb Major" from a beatless pure 440 Hz tone (note A) — looks like fallback/default values, not credible Fix: compute the real value, or label it honestly. [OPEN]
- [ ] **compress-video-for-discord** (PARTIAL, AV/C2P) — "Exported 0.21 MB (480×270)" — LARGER than the 0.08 MB input despite the 8 MB target; no Download button Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **compress-video-for-email** (PARTIAL, AV/C2P) — "Exported 0.22 MB (480×270)" — larger than input; no Download button Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **m4a-to-mp3** (PARTIAL, AV/C2P) — Identical: WAV, not MP3, 469 KB [OPEN]
- [ ] **mp3-to-midi** (PARTIAL, AV/C2P) — "Extracted 34 monophonic melody notes at ~120 BPM and downloaded .mid file" — no Download button to verify; 34 notes/120 BPM from a constant tone is dubious (same fallback pattern) Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **mp4-to-mp3** (PARTIAL, AV/C2P) — Output is WAV, not MP3 ("Extracted 5.0s uncompressed WAV audio (48000 Hz)"), 469 KB. No tool Download button — only the browser player's menu. Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **subtitle-translator** (PARTIAL, AV/C2P) — Language dropdown + export work, but NO translation happens — no Translate button, no API-key field. User must type every translation by hand. Fix: add the missing control/input. [OPEN]
- [ ] **teleprompter-online** (PARTIAL, AV/C2P) — Text editor + font-size slider only — NO play/scroll button, NO speed controls. Cannot run as a teleprompter. Fix: add the missing control/input. [OPEN]
- [ ] **video-compress** (PARTIAL, AV/C2P) — Runs and exports playable WebM, but does NOT compress: 80.3 KB → 308.3 KB (3.8× larger). No quality/bitrate control, only a Scale slider. Fix: real compression with a size target. [OPEN]
- [ ] **video-crop** (PARTIAL, AV/C2P) — Runs/downloads, but NO crop controls at all — output is the full 640×360 frame Fix: add the missing control/input. [OPEN]
- [ ] **video-frames** (PARTIAL, AV/C2P) — Only a single "Capture Frame PNG" (2.5s, 40 KB) — no multi-frame extraction, interval, or ZIP [OPEN]
- [ ] **video-inspector** (PARTIAL, AV/C2P) — Only "Loaded clip.mp4 (640×360, 5s, 80.3 KB)" — no codec, frame rate, bitrate, or audio info [OPEN]
- [ ] **video-joiner** (PARTIAL, AV/C2P) — "Exported 0.61 MB video (640×360)" in ~15s — but NO Download button, no player, no file to verify Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **video-thumbnails** (PARTIAL, AV/C2P) — Only a single frame capture — no thumbnail grid, count, or interval [OPEN]
- [ ] **video-to-mp3** (PARTIAL, AV/C2P) — Identical: WAV, not MP3, 469 KB [OPEN]
- [ ] **vocal-remover** (PARTIAL, AV/C2P) — "Error: Vocal karaoke extraction requires a stereo (2-channel) track" — legit validation (my fixture was mono). Real vocal removal untested — needs a stereo fixture. [OPEN]
- [ ] **screen-recorder** (UNPROVEN, AV/C2P) — Needs screen-capture permission the cloud browser cannot grant — not a tool failure [UNPROVEN — needs fixture/key/hardware]
- [ ] **text-to-speech** (UNPROVEN, AV/C2P) — UI works (voice dropdown, speed/pitch sliders) but the cloud browser has no speech-synthesis voice installed — nothing played. Not broken; needs a voice. No audio download offered. [Dec-4 also: PARTIAL — Button responds; no audio in this browser (only "System Default Voice" li… [UNPROVEN — needs fixture/key/hardware]
- [ ] **voice-recorder** (UNPROVEN, AV/C2P) — Needs mic permission the cloud browser cannot grant [UNPROVEN — needs fixture/key/hardware]
- [ ] **webcam-recorder** (UNPROVEN, AV/C2P) — Needs camera permission the cloud browser cannot grant [UNPROVEN — needs fixture/key/hardware]
- [ ] **frequency-sweep** (PASS*, AV/C2P) — Plays audio, but behaves as a fixed-frequency tone player — single Frequency slider, no sweep start/end, duration, or download [OPEN]
- [ ] **remove-silence** (PASS*, AV/C2P) — No-silence input handled gracefully → full-length WAV; no threshold control exposed, real cutting unverified Fix: add the missing control/input. [OPEN]
- [ ] **reverse-audio** (PASS*, AV/C2P) — → 468.8 KB WAV; a steady sine reversed is indistinguishable, sample-level reversal unverified with this file [OPEN]
- [ ] **video-speed** (PASS*, AV/C2P) — 2× → 2.5s output, but the status line still says "Exported 5.0s video" — wrong duration label Fix: correct the calculation/output. [OPEN]

## PDF family — 32 tools need work

- [ ] **edit-pdf-text** (FAIL, Dec-4 §4.2) — Same editor as pdf-editor (identical tool under two names); same defects (Bug #2). [DONE (verified live)]
- [ ] **handwriting-to-pdf** (FAIL, PDF-8) — "Conversion failed." twice, no output [OPEN]
- [ ] **pdf-delete-blank** (FAIL, PDF-3) — no blank-page detection at all — just deletes the typed range; on 3 text pages it still says "No pages left" [OPEN]
- [ ] **pdf-editor** (FAIL, Dec-4 §4.2) — No toolbar; rewrites existing text fragments only; edits discarded on page change; Apply produces no downloadable output (Bug #2). Fix: route output through downloadBlob / DownloadBar. [DONE (verified live)]
- [ ] **pdf-extract-odd-even** (FAIL, PDF-3) — plain extract-by-range, identical to pdf-extract — no odd/even selector, no split into two files Fix: add the missing control/input. [OPEN]
- [ ] **pdf-page-dimensions** (FAIL, PDF-4) — no dimensions shown at all — no points/inches/mm [OPEN]
- [ ] **pdf-version** (FAIL, PDF-4) — no version number shown anywhere [OPEN]
- [ ] **pdf-word-counter** (FAIL, PDF-5) — returns file-size/structure analysis only — no word count anywhere [OPEN]
- [ ] **compress-pdf-to-100kb** (PARTIAL, PDF-2) — 7.7× / 3.85× / 1.9× / 1.28× over target; target ignored at small sizes [OPEN]
- [ ] **compress-pdf-to-200kb** (PARTIAL, PDF-2) — 7.7× / 3.85× / 1.9× / 1.28× over target; target ignored at small sizes [OPEN]
- [ ] **compress-pdf-to-300kb** (PARTIAL, PDF-2) — 7.7× / 3.85× / 1.9× / 1.28× over target; target ignored at small sizes [OPEN]
- [ ] **compress-pdf-to-50kb** (PARTIAL, PDF-2) — 7.7× / 3.85× / 1.9× / 1.28× over target; target ignored at small sizes [OPEN]
- [ ] **extract-images** (PARTIAL, PDF-7) — 34 page renders, 0 of the deck's 76 embedded images extracted [OPEN]
- [ ] **fill-pdf-form** (PARTIAL, PDF-5) — correctly reports no AcroForm fields; field-filling itself unverified — no fillable PDF provided Fix: add the missing control/input. [OPEN]
- [ ] **pdf-attachments** (PARTIAL, PDF-2) — is a structure inspector, no way to attach a file, no download Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **pdf-booklet** (PARTIAL, PDF-2) — 4-up layout only, not true booklet imposition — no reordering for folding [OPEN]
- [ ] **pdf-color-space** (PARTIAL, PDF-2) — analysis only, reports NO color-space data at all, no conversion, no download Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **pdf-fonts** (PARTIAL, PDF-3) — counts only — never lists a font name or per-font page usage, though the description promises exactly that [OPEN]
- [ ] **pdf-images** (PARTIAL, PDF-8) — renders pages as JPGs — same as extract-images, not embedded images [OPEN]
- [ ] **pdf-redact** (PARTIAL, PDF-6) — finds 3 matches but redacts only ONE page per run — no redact-all; pages 2–3 still contain SECRET-12345 [OPEN]
- [ ] **pdf-restrict** (PARTIAL, PDF-7) — no restriction controls — identical to pdf-protect Fix: add the missing control/input. [OPEN]
- [ ] **pdf-size-analyzer** (PARTIAL, PDF-1) — counts only — no byte-size breakdown by images/fonts/streams/metadata as promised [OPEN]
- [ ] **pdf-structure** (PARTIAL, PDF-4) — generic counts only — no outline, font names, object tree [OPEN]
- [ ] **pdf-to-tiff** (PARTIAL, PDF-7) — delivers PNGs, not TIFFs — 1653×2338 px each Fix: emit the promised format. [OPEN]
- [ ] **pdf-to-webp** (PARTIAL, PDF-8) — delivers PNGs — byte-identical to pdf-screenshot, no WebP at all Fix: emit the promised format. [OPEN]
- [ ] **pdf-unlock** (PARTIAL, PDF-7) — works on unencrypted input but output is 194.8 KB vs 3.2 KB input; real unlock untested [OPEN]
- [ ] **pdf-viewer** (PARTIAL, PDF-4) — does NOT render pages — cards only; organize-and-save works [OPEN]
- [ ] **split-pdf-by-bookmarks** (PARTIAL, PDF-1) — deck → 1 part = whole file unsplit; no bookmark count/list shown, neither test file known to have bookmarks [OPEN]
- [ ] **pdf-to-audio** (UNPROVEN, PDF-8) — read-aloud only, no audio file; speech not audible in this browser [UNPROVEN — needs fixture/key/hardware]
- [ ] **remove-password** (UNPROVEN, PDF-6) — encrypted output cannot be re-uploaded in the cloud browser to verify decryption [UNPROVEN — needs fixture/key/hardware]
- [ ] **thumbmark-generator** (UNPROVEN, PDF-5) — is a thumbprint-photo → transparent PNG tool, not a PDF tool; PDF input errors; no thumbprint photo provided Fix: add the missing control/input. [UNPROVEN — needs fixture/key/hardware]
- [ ] **unlock-pdf** (UNPROVEN, PDF-6) — encrypted output cannot be re-uploaded in the cloud browser to verify decryption [UNPROVEN — needs fixture/key/hardware]

## Calculators & Time — 30 tools need work

- [ ] **amount-in-words** (FAIL, CALC-1) — generic template, 1234 → "1357.40", never words Fix: build the tool-specific UI/logic, not the shared template. [OPEN]
- [ ] **countdown-timer** (FAIL, CALC-1) — 00:00, no duration input, nothing counts down Fix: add the missing control/input. [OPEN]
- [ ] **duration-calculator** (FAIL, CALC-1) — generic template only Fix: build the tool-specific UI/logic, not the shared template. [OPEN]
- [ ] **fraction-calculator** (FAIL, CALC-1) — generic template only Fix: build the tool-specific UI/logic, not the shared template. [OPEN]
- [ ] **number-to-words** (FAIL, CALC-2) — 1234,10 [OPEN]
- [ ] **percentile-calculator** (FAIL, CALC-2) — stats only, no percentile [OPEN]
- [ ] **revenue-calculator** (FAIL, CALC-2) — 20×50 → "30.00" via generic formula, not 1000 [OPEN]
- [ ] **roman-numerals** (FAIL, CALC-3) — generic calculator, "MMXXVI" never appears [OPEN]
- [ ] **scientific-calculator** (FAIL, CALC-3) — generic calculator, no keypad/expression/functions [OPEN]
- [ ] **stereo-to-mono** (FAIL, CALC-3) — generic calculator — no file upload, no audio at all [OPEN]
- [ ] **timer** (FAIL, CALC-3) — starts but display stays 00:00, no duration setting [OPEN]
- [ ] **timezone-converter** (FAIL, CALC-3) — date-difference tool, no timezone selectors Fix: add the missing control/input. [OPEN]
- [ ] **weighted-average** (FAIL, CALC-4) — plain average calculator — no weights input at all; 80,90 → mean 85, not the weighted 86 Fix: add the missing control/input. [OPEN]
- [ ] **add-days** (PARTIAL, CALC-1) — is really date-difference — no add-N-days input Fix: add the missing control/input. [OPEN]
- [ ] **area-converter** (PARTIAL, CALC-1) — maths right, no unit selectors Fix: add the missing control/input. [OPEN]
- [ ] **bytes-converter** (PARTIAL, CALC-1) — maths right, no unit selectors Fix: add the missing control/input. [OPEN]
- [ ] **calorie-calculator** (PARTIAL, CALC-1) — no gender/activity selectors, absurd defaults 10000 kg / 10 cm Fix: add the missing control/input. [OPEN]
- [ ] **gcd-lcm** (PARTIAL, CALC-2) — third number ignored [OPEN]
- [ ] **length-converter** (PARTIAL, CALC-2) — km-only, no unit selectors Fix: add the missing control/input. [OPEN]
- [ ] **logarithm-calculator** (PARTIAL, CALC-2) — no log-base input Fix: add the missing control/input. [OPEN]
- [ ] **markup-calculator** (PARTIAL, CALC-2) — Units ignored [OPEN]
- [ ] **profit-margin** (PARTIAL, CALC-2) — Units ignored [OPEN]
- [ ] **proportion-calculator** (PARTIAL, CALC-2) — "Simplified Ratio" not simplified — shows 2:4 / 6:9 [OPEN]
- [ ] **quadratic-solver** (PARTIAL, CALC-2) — negative coefficients cannot be typed — "-5" becomes "5" [OPEN]
- [ ] **ratio-calculator** (PARTIAL, CALC-2) — "Simplified Ratio" not simplified — shows 2:4 / 6:9 [OPEN]
- [ ] **relative-time** (PARTIAL, CALC-2) — date difference only, never "in 10 days" phrasing [OPEN]
- [ ] **roi-calculator** (PARTIAL, CALC-2) — Years Held ignored, no annualized ROI [OPEN]
- [ ] **savings-goal** (PARTIAL, CALC-3) — interest rate ignored — plain target ÷ monthly [OPEN]
- [ ] **timestamp-converter** (PARTIAL, CALC-3) — date→Unix works, no timestamp→date input Fix: add the missing control/input. [OPEN]
- [ ] **unix-timestamp** (PARTIAL, CALC-3) — date→Unix works, no timestamp→date input Fix: add the missing control/input. [OPEN]

## CSS & Color Design — 30 tools need work

- [ ] **color-blindness-simulator** (FAIL, DESIGN-1) — all just the generic gradient/radius/shadow panel — named feature entirely absent [OPEN]
- [ ] **css-blob-generator** (FAIL, DESIGN-1) — all just the generic gradient/radius/shadow panel — named feature entirely absent [OPEN]
- [ ] **css-formatter** (FAIL, DESIGN-1) — copy button copies input unchanged, no formatting/minifying Fix: find the stall (missing error/timeout path) and fix it. [OPEN]
- [ ] **css-minifier** (FAIL, DESIGN-1) — copy button copies input unchanged, no formatting/minifying Fix: find the stall (missing error/timeout path) and fix it. [OPEN]
- [ ] **css-noise-generator** (FAIL, DESIGN-1) — all just the generic gradient/radius/shadow panel — named feature entirely absent [OPEN]
- [ ] **css-pattern-generator** (FAIL, DESIGN-1) — all just the generic gradient/radius/shadow panel — named feature entirely absent [OPEN]
- [ ] **css-playground** (FAIL, DESIGN-1) — all just the generic gradient/radius/shadow panel — named feature entirely absent [OPEN]
- [ ] **dpi-calculator** (FAIL, DESIGN-1) — identical to aspect-ratio, no PPI computation [OPEN]
- [ ] **font-inspector** (FAIL, DESIGN-1) — all just the generic gradient/radius/shadow panel — named feature entirely absent [OPEN]
- [ ] **font-pairing** (FAIL, DESIGN-1) — all just the generic gradient/radius/shadow panel — named feature entirely absent [OPEN]
- [ ] **grid-calculator** (FAIL, DESIGN-2) — all the generic gradient panel — named feature absent [OPEN]
- [ ] **mesh-gradient-generator** (FAIL, DESIGN-2) — all the generic gradient panel — named feature absent [OPEN]
- [ ] **neumorphism-generator** (FAIL, DESIGN-2) — all the generic gradient panel — named feature absent [OPEN]
- [ ] **noise-texture-generator** (FAIL, DESIGN-2) — all the generic gradient panel — named feature absent [OPEN]
- [ ] **palette-generator** (FAIL, DESIGN-2) — all the generic gradient panel — named feature absent [OPEN]
- [ ] **pattern-generator** (FAIL, DESIGN-2) — all the generic gradient panel — named feature absent [OPEN]
- [ ] **spacing-calculator** (FAIL, DESIGN-2) — px-to-rem duplicates, no scale/ratio [OPEN]
- [ ] **svg-inspector** (FAIL, DESIGN-2) — is an optimiser/exporter, no element tree/attributes — PNG export itself works, 17 KB [OPEN]
- [ ] **type-scale** (FAIL, DESIGN-2) — px-to-rem duplicates, no scale/ratio [OPEN]
- [ ] **aspect-ratio** (PARTIAL, DESIGN-1) — correct 16:9/4:3 but no copy/download [OPEN]
- [ ] **contrast-checker** (PARTIAL, DESIGN-1) — 17.74:1 correct, no copy/download [OPEN]
- [ ] **css-button-generator** (PARTIAL, DESIGN-1) — valid gradient button CSS, no text/padding/hover controls Fix: add the missing control/input. [OPEN]
- [ ] **glassmorphism-generator** (PARTIAL, DESIGN-1) — genuine glass CSS + blur slider, but preview renders opaque dark box, no opacity control Fix: add the missing control/input. [OPEN]
- [ ] **neo-brutalism-generator** (PARTIAL, DESIGN-2) — core hard-shadow CSS present, but Angle/Blur/Offset sliders do nothing; preview gradient ≠ solid CSS [OPEN]
- [ ] **resolution-calculator** (PARTIAL, DESIGN-2) — correct MP math, no copy/download [OPEN]
- [ ] **responsive-font-calculator** (PARTIAL, DESIGN-2) — clamp works, min/max/viewport inputs missing [OPEN]
- [ ] **svg-optimizer** (PARTIAL, DESIGN-2) — 131 B → 123 B, shallow — no hex shortening, no self-closing, no % saved [OPEN]
- [ ] **svg-tools** (PARTIAL, DESIGN-2) — same single SVG widget, no suite [OPEN]
- [ ] **text-shadow-generator** (PARTIAL, DESIGN-2) — real text-shadow, no offset-X/text input/layers Fix: add the missing control/input. [OPEN]
- [ ] **viewport-calculator** (PARTIAL, DESIGN-2) — live 1920×1000 readout correct, no px↔vw/vh conversion [OPEN]

## Text & Markdown — 26 tools need work

- [ ] **duplicate-word-finder** (FAIL, TEXT-1) — output = input verbatim, no duplicates found Fix: add the missing control/input. [OPEN]
- [ ] **line-break-formatter** (FAIL, TEXT-1) — DELETES all line breaks, glues lines without a space — destructive [OPEN]
- [ ] **paragraph-counter** (FAIL, TEXT-2) — no paragraph count anywhere — stats show words/chars/lines only [OPEN]
- [ ] **quote-generator** (FAIL, TEXT-2) — echoes input, never generates a quote Fix: implement the real logic — no echo. [OPEN]
- [ ] **repeated-phrase-finder** (FAIL, TEXT-2) — echoes input, "the cat sat" ×3 not listed Fix: implement the real logic — no echo. [OPEN]
- [ ] **small-caps-text** (FAIL, TEXT-3) — output identical to input — no small-caps glyphs Fix: add the missing control/input. [OPEN]
- [ ] **text-cleaner** (FAIL, TEXT-3) — messy input returned byte-identical — no cleaning at all Fix: add the missing control/input. [OPEN]
- [ ] **caption-formatter** (PARTIAL, TEXT-1) — barely formats — collapses blank lines, glues words [OPEN]
- [ ] **constant-case** (PARTIAL, TEXT-1) — punctuation "," and "!" retained instead of stripped [OPEN]
- [ ] **dot-case** (PARTIAL, TEXT-1) — punctuation "," and "!" retained instead of stripped [OPEN]
- [ ] **extract-mentions** (PARTIAL, TEXT-1) — false positive "@example" from emails [OPEN]
- [ ] **extract-phone-numbers** (PARTIAL, TEXT-1) — US formats work, Indian "+91 98765 43210" missed [OPEN]
- [ ] **fancy-text-generator** (PARTIAL, TEXT-1) — single bold style only, identical to bold-text-generator, no variants [OPEN]
- [ ] **html-to-markdown** (PARTIAL, TEXT-1) — headings/bold ok, but list items run together with no bullets and links lose their URL [OPEN]
- [ ] **lorem-ipsum** (PARTIAL, TEXT-2) — correct classic text, no paragraph/word controls, no Generate button Fix: add the missing control/input. [OPEN]
- [ ] **markdown-diff** (PARTIAL, TEXT-2) — diff correct, no Copy/Download to export it [OPEN]
- [ ] **markdown-formatter** (PARTIAL, TEXT-2) — only renders a preview, no reformatted source [OPEN]
- [ ] **markdown-toc** (PARTIAL, TEXT-2) — headings listed but flat — no indentation, no anchor links [OPEN]
- [ ] **path-case** (PARTIAL, TEXT-2) — punctuation not stripped [OPEN]
- [ ] **snake-case** (PARTIAL, TEXT-3) — punctuation kept — "hello_world,_this_is_a_zeropdf_test_123!" [OPEN]
- [ ] **social-character-counter** (PARTIAL, TEXT-3) — no platform limits at all — just the generic counter [OPEN]
- [ ] **text-analyzer** (PARTIAL, TEXT-3) — counts only, no analysis [OPEN]
- [ ] **text-diff** (PARTIAL, TEXT-3) — line-level only, no Copy/Download despite claiming it [OPEN]
- [ ] **text-redactor** (PARTIAL, TEXT-3) — email redacted, phone left visible, no custom patterns [OPEN]
- [ ] **thread-splitter** (PARTIAL, TEXT-3) — splits mid-word "…this is a Z" / "eroPDF…" [OPEN]
- [ ] **upside-down-text** (PARTIAL, TEXT-3) — plain reversal, no flipped glyphs [OPEN]

## None — 26 tools need work

- [ ] **case-converter** (FAIL, table) — **No case controls exist at all.** Output = input verbatim. No Download button, despite the page claiming "with copy & download". Its "How to use" references options that don't exist. Dedicated siblings `lowercase` and `camel-case` DO work (§5.8) — the function was split into … Fix: route output through downloadBlob / DownloadBar. [FIXED (code) — re-test pending]
- [ ] **remove-background** (FAIL, table) — Runs, says done, **preview is the ORIGINAL image unchanged** (no transparency), and the output GREW from 5.2 KB to 14.8 KB. Fix: find the stall (missing error/timeout path) and fix it. [DONE (verified live)]
- [ ] **unit-converter** (FAIL, table) — **A generic calculator template (Primary Input / Rate / Term) — NO unit selectors anywhere. It cannot convert anything; it is not a converter at all.** Fix: add the missing control/input. [FIXED (code) — re-test pending]
- [ ] **yaml-json** (FAIL, table) — Input `a: 1` is **echoed verbatim** — no conversion performed. Fix: implement the real logic — no echo. [FIXED (code) — re-test pending]
- [ ] **add-watermark** (PARTIAL, table) — 2.69 MB, unverified [FIXED (code) — re-test pending]
- [ ] **chat-with-pdf** (PARTIAL, table) — **Does nothing out of the box** — requires a PDF upload AND a mandatory Google Gemini API key ("Required — stays in your browser"). Same bring-your-own-key pattern as iHatePDF. [OPEN]
- [ ] **color-tools** (PARTIAL, table) — **Not a converter — a gradient/CSS generator only.** No hex text field, no hex→RGB/HSL readouts. Confirmed identical to `gradient-generator` (§5.8). Fix: add the missing control/input. [FIXED (code) — re-test pending]
- [ ] **compress-pdf** (PARTIAL, table) — 2.75 MB → 1.93 MB (−30%) [DONE (verified live)]
- [ ] **delete-pdf-pages** (PARTIAL, table) — Output 2.62 MB (consistent with 33 pages, unconfirmed) [FIXED (code) — re-test pending]
- [ ] **image-compress** (PARTIAL, table) — Works in preview (5.2 KB → 5.0 KB) but **no download button**. Fix: route output through downloadBlob / DownloadBar. [FIXED (code) — re-test pending]
- [ ] **images-to-pdf** (PARTIAL, table) — Claims a 9.0 KB PDF, **no download button**, unverifiable. Handles no-file gracefully ("Select at least one image."). (Singular `/image-to-pdf/` does not exist — §2.) Fix: route output through downloadBlob / DownloadBar. [FIXED (code) — re-test pending]
- [ ] **jwt-hs256-signer** (PARTIAL, table) — A token is produced, but the JSON payload is **stringified into the "sub" claim** instead of being merged as the payload object — the token is structurally wrong. Fix: correct the calculation/output. [FIXED (code) — re-test pending]
- [ ] **ocr-pdf** (PARTIAL, table) — Runs in <60 s, "OCR finished! Searchable PDF downloaded.", Download .txt works (12 KB). Plain prose slides OCR cleanly. **Image/diagram pages are garbage:** image-only page 1 → `Polymers fire / SL / ak / a`; diagram/table pages → fragments like `ad A SP Jp a . Zz a 7 rR \ Pa a… [DONE (verified live)]
- [ ] **passport-photo-maker** (PARTIAL, table) — 600×600 output + downloadable 4×6 sheet (48 KB) work, but **"Auto Clean BG" (default on) leaves the background untouched**. Presets confirmed: USA 600×600 default, India 413×531, etc. [FIXED (code) — re-test pending]
- [ ] **pdf-merge** (PARTIAL, table) — Merges correctly — "Merged 2 PDFs (5 pages, 3.3 KB)" (3+2=5) — but **NO Download button**; merged file cannot be saved. (Note: `/merge-pdf/` itself was skipped per the user's "working" report — its download was never live-verified here, only its engine via this copy.) Fix: route output through downloadBlob / DownloadBar. [FIXED (code) — re-test pending]
- [ ] **pdf-to-excel** (PARTIAL, table) — Same (xlsx 17.3 KB), no download button, unverified. [Dec-4 also: FAIL — "Exported Excel workbook (43.3 KB)", **no Download button**, status text not a link, no auto-download. .xlsx unobtainabl] Fix: route output through downloadBlob / DownloadBar. [FIXED (code) — re-test pending]
- [ ] **pdf-to-jpg** (PARTIAL, table) — Same (JPG 292.2 KB @200 DPI), no download button, unverified. [Dec-4 also: FAIL — "Exported JPG pages at 200 DPI (9.16 MB)", **no Download button**. ZIP of 34 JPGs unobtainable.] Fix: route output through downloadBlob / DownloadBar. [FIXED (code) — re-test pending]
- [ ] **pdf-to-png** (PARTIAL, table) — Same (PNG 455.1 KB), no download button, unverified. Fix: route output through downloadBlob / DownloadBar. [FIXED (code) — re-test pending]
- [ ] **pdf-to-text** (PARTIAL, table) — "Extracted text from 34 page(s)", .txt works (10 KB). Text slides extract cleanly (p2 polymer definition, p19 classification list, p20 "Natural Polymers"). **Page 1 is completely empty in the output** ("=== Page 1 ===" then nothing) — it has no extractable text — and any text … [FIXED (code) — re-test pending]
- [ ] **pdf-to-word** (PARTIAL, table) — Runs, reports success (docx 7.4 KB) but **no on-page Download button**; relies on an auto-download that was not captured — file contents unverified. [Dec-4 also: FAIL — Runs in seconds, "Exported editable Word .docx (11.5 KB)" — **NO Download button anywhere** (full-page check… Fix: route output through downloadBlob / DownloadBar. [DONE (verified live)]
- [ ] **percentage-calculator** (PARTIAL, table) — Main result right (20% of 250 = 50), but the **Compare Value field is ignored** — the second clause reuses the Percentage value. Isolated bug: `discount-calculator` and `compound-interest` (same component family) use their second fields correctly (§5.8). [FIXED (code) — re-test pending]
- [ ] **redact-pdf** (PARTIAL, table) — **Rectangle-coordinates only — NOT text search** (Sejda/iHatePDF offer search & redact). Output ballooned to 5.91 MB (rasterizes). Text-gone unverified. [FIXED (code) — re-test pending]
- [ ] **rotate-pdf** (PARTIAL, table) — 2.68 MB, rotation unverified [FIXED (code) — re-test pending]
- [ ] **sign-pdf** (PARTIAL, table) — "Cryptographically signed (Test User, SHA-256 cert 1553C2E3ED15…) + visual stamp", 2.85 MB, unverified. RSA-2048 cert took a few seconds to generate. [FIXED (code) — re-test pending]
- [ ] **split-pdf** (PARTIAL, table) — "Split complete (34 pages processed)" — 5-page output not confirmed [FIXED (code) — re-test pending]
- [ ] **summarize-pdf** (PARTIAL, table) — Upload-blocked in that run; Gemini key is **optional** ("leave blank for 100% offline summary") — offline mode exists but untested. [FIXED (code) — re-test pending]

## Developer & Data (Handoff) — 23 tools need work

- [ ] **bcrypt** (FAIL, HDEV-2) — "password123" → SHA-256 hex, NOT a $2b$ bcrypt hash; no compare function [OPEN]
- [ ] **cron-expression-parser** (FAIL, HDEV-3) — echoes "*/15 * * * *", no explanation/next runs Fix: implement the real logic — no echo. [OPEN]
- [ ] **eta-calculator** (FAIL, HDEV-3) — no numeric fields Fix: add the missing control/input. [OPEN]
- [ ] **list-converter** (FAIL, HDEV-3) — echoes input Fix: implement the real logic — no echo. [OPEN]
- [ ] **math-evaluator** (FAIL, HDEV-3) — "2+3*4" → "Sanitized Expression: 2+3*4", never computes 14 [OPEN]
- [ ] **toml-to-yaml** (FAIL, HDEV-1) — echoes TOML back unchanged — no conversion at all Fix: implement the real logic — no echo. [OPEN]
- [ ] **yaml-viewer** (FAIL, HDEV-3) — echoes input Fix: implement the real logic — no echo. [OPEN]
- [ ] **ascii-text-drawer** (PARTIAL, HDEV-2) — echoes "HI", no figlet art Fix: implement the real logic — no echo. [OPEN]
- [ ] **bip39-generator** (PARTIAL, HDEV-2) — generates 12 words but ignores input, no validity check Fix: add the missing control/input. [OPEN]
- [ ] **csv-to-parquet** (PARTIAL, HDEV-2) — preview only, no .parquet output [OPEN]
- [ ] **curl-to-code** (PARTIAL, HDEV-2) — drops -H header and -d body [OPEN]
- [ ] **docker-run-to-docker-compose-converter** (PARTIAL, HDEV-2) — --name web ignored, service named "app" [OPEN]
- [ ] **duckdb-sql-playground** (PARTIAL, HDEV-2) — query ignored, preview only [OPEN]
- [ ] **emoji-picker** (PARTIAL, HDEV-3) — 24-emoji grid, no search despite "search + copy" [OPEN]
- [ ] **geojson-viewer** (PARTIAL, HDEV-1) — pretty-prints JSON only — no map, marker or feature table [OPEN]
- [ ] **phone-parser-and-formatter** (PARTIAL, HDEV-2) — echoes input unchanged Fix: implement the real logic — no echo. [OPEN]
- [ ] **string-obfuscator** (PARTIAL, HDEV-3) — middle-star masking only, no ROT mode despite the title [OPEN]
- [ ] **svg-placeholder-generator** (PARTIAL, HDEV-3) — real SVG but height 300 instead of requested 400, no fields/preview Fix: add the missing control/input. [OPEN]
- [ ] **ulid-generator** (PARTIAL, HDEV-2) — generates valid ULIDs but ignores input, no decode Fix: add the missing control/input. [OPEN]
- [ ] **yaml-to-toml** (PARTIAL, HDEV-2) — echoes input Fix: implement the real logic — no echo. [OPEN]
- [ ] **parquet-to-csv** (UNPROVEN, HDEV-2) — need .db/.parquet files — none provided [UNPROVEN — needs fixture/key/hardware]
- [ ] **parquet-viewer** (UNPROVEN, HDEV-2) — need .db/.parquet files — none provided [UNPROVEN — needs fixture/key/hardware]
- [ ] **sqlite-viewer** (UNPROVEN, HDEV-2) — need .db/.parquet files — none provided [UNPROVEN — needs fixture/key/hardware]

## Audio & Video (Handoff) — 18 tools need work

- [ ] **barcode-scanner** (FAIL, HMEDIA-3) — relies solely on native BarcodeDetector — absent in this browser — no fallback decoder; only a manual EAN/UPC checksum verifier works Fix: compute the real value, or label it honestly. [OPEN]
- [ ] **geojson-editor** (PARTIAL, HMEDIA-2) — validates correctly but a single Point feature renders as a black map — only LineStrings show [OPEN]
- [ ] **jpg-to-jxl** (PARTIAL, HMEDIA-1) — exports 72.5 KB but the download's name/format could not be confirmed as .jxl [OPEN]
- [ ] **pdf-to-pdfa** (PARTIAL, HMEDIA-3) — no download button; claims "archival-normalized" only — no PDF/A conformance level, no XMP/OutputIntent, so real PDF/A compliance is unverified Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **7z-extractor** (UNPROVEN, HMEDIA-2) — need .dcm/.nii/.gpx/.gbr/.rar/.7z files — none provided [UNPROVEN — needs fixture/key/hardware]
- [ ] **bank-statement-to-csv** (UNPROVEN, HMEDIA-2) — needs a bank-statement PDF; correctly rejected the CSV as "Invalid PDF structure" [UNPROVEN — needs fixture/key/hardware]
- [ ] **dicom-viewer** (UNPROVEN, HMEDIA-2) — need .dcm/.nii/.gpx/.gbr/.rar/.7z files — none provided [UNPROVEN — needs fixture/key/hardware]
- [ ] **dwg-viewer** (UNPROVEN, HMEDIA-1) — all need fixture files — .jxl/.psd/.step/.dwg/.dxf/.stl — none provided; pages load cleanly [UNPROVEN — needs fixture/key/hardware]
- [ ] **dxf-viewer** (UNPROVEN, HMEDIA-1) — all need fixture files — .jxl/.psd/.step/.dwg/.dxf/.stl — none provided; pages load cleanly [UNPROVEN — needs fixture/key/hardware]
- [ ] **font-viewer** (UNPROVEN, HMEDIA-3) — needs a TTF/OTF/WOFF2 file — none provided, no built-in sample [UNPROVEN — needs fixture/key/hardware]
- [ ] **gerber-viewer** (UNPROVEN, HMEDIA-2) — need .dcm/.nii/.gpx/.gbr/.rar/.7z files — none provided [UNPROVEN — needs fixture/key/hardware]
- [ ] **gpx-viewer** (UNPROVEN, HMEDIA-2) — need .dcm/.nii/.gpx/.gbr/.rar/.7z files — none provided [UNPROVEN — needs fixture/key/hardware]
- [ ] **jxl-to-jpg** (UNPROVEN, HMEDIA-1) — all need fixture files — .jxl/.psd/.step/.dwg/.dxf/.stl — none provided; pages load cleanly [UNPROVEN — needs fixture/key/hardware]
- [ ] **nifti-viewer** (UNPROVEN, HMEDIA-2) — need .dcm/.nii/.gpx/.gbr/.rar/.7z files — none provided [UNPROVEN — needs fixture/key/hardware]
- [ ] **psd-to-png** (UNPROVEN, HMEDIA-1) — all need fixture files — .jxl/.psd/.step/.dwg/.dxf/.stl — none provided; pages load cleanly [UNPROVEN — needs fixture/key/hardware]
- [ ] **rar-extractor** (UNPROVEN, HMEDIA-2) — need .dcm/.nii/.gpx/.gbr/.rar/.7z files — none provided [UNPROVEN — needs fixture/key/hardware]
- [ ] **step-viewer** (UNPROVEN, HMEDIA-1) — all need fixture files — .jxl/.psd/.step/.dwg/.dxf/.stl — none provided; pages load cleanly [UNPROVEN — needs fixture/key/hardware]
- [ ] **stl-viewer** (UNPROVEN, HMEDIA-1) — all need fixture files — .jxl/.psd/.step/.dwg/.dxf/.stl — none provided; pages load cleanly [UNPROVEN — needs fixture/key/hardware]

## Calculators & Time (Handoff) — 13 tools need work

- [ ] **pregnancy-calculator** (FAIL, HCALC-1) — no last-period date input, never outputs a due date — only trimester/weeks-remaining Fix: add the missing control/input. [OPEN]
- [ ] **amortization-schedule** (PARTIAL, HCALC-2) — figures correct, CSV verified, but no on-page schedule table [OPEN]
- [ ] **cgpa-calculator** (PARTIAL, HCALC-2) — empty Semester 3 counts as 0 — 9.0+8.0 → 5.67 not 8.5 [OPEN]
- [ ] **currency-converter** (PARTIAL, HCALC-2) — no currency selectors, no live rate — manual rate only Fix: add the missing control/input. [OPEN]
- [ ] **debt-payoff-calculator** (PARTIAL, HCALC-1) — single debt only, no avalanche/snowball despite the title [OPEN]
- [ ] **gpa-calculator** (PARTIAL, HCALC-1) — no credit hours; empty course counts as 0 — 4.0+3.0 → 2.33 not 3.5 [OPEN]
- [ ] **gst-calculator** (PARTIAL, HCALC-1) — add-GST only, no remove mode [OPEN]
- [ ] **military-time-converter** (PARTIAL, HCALC-2) — 24h→12h only, no reverse [OPEN]
- [ ] **ohms-law-calculator** (PARTIAL, HCALC-1) — no solve-for-current mode [OPEN]
- [ ] **ovulation-calculator** (PARTIAL, HCALC-1) — day-of-month only, no calendar date output [OPEN]
- [ ] **timezone-meeting-planner** (PARTIAL, HCALC-2) — negative offsets stripped — "-5" becomes "5" [OPEN]
- [ ] **mic-test** (UNPROVEN, HCALC-2) — need camera/mic hardware the cloud browser lacks [UNPROVEN — needs fixture/key/hardware]
- [ ] **webcam-test** (UNPROVEN, HCALC-2) — need camera/mic hardware the cloud browser lacks [UNPROVEN — needs fixture/key/hardware]

## Convert to PDF — 5 tools need work

- [ ] **tiff-to-pdf** (FAIL, AV/C2P) — "Could not decode image: photo.tiff" — no output, no Download button. Browser's native decoder cannot decode TIFF. Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **cbz-to-pdf** (PARTIAL, AV/C2P) — "Converted 2 comic pages to PDF!" but NO Download button anywhere — export unverifiable Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **epub-to-pdf** (PARTIAL, AV/C2P) — Parsed correctly ("Loaded 1 chapters", "Exported 1 chapters to PDF!") but NO Download button anywhere — export unverifiable Fix: route output through downloadBlob / DownloadBar. [OPEN]
- [ ] **gif-to-pdf** (PARTIAL, AV/C2P) — PDF produced (14.6 KB) but the 2s animated GIF was treated as a single still image — page promises "Convert GIF frames into PDF pages" [OPEN]
- [ ] **audio-to-pdf** (UNPROVEN, AV/C2P) — Needs spoken audio or live mic — the tone file has no speech, so transcription could not be tested. Its text-to-PDF half works (986 B PDF). [UNPROVEN — needs fixture/key/hardware]
