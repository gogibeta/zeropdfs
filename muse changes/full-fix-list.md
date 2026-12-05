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

### iHatePDF live depth audit — IHATE-1 (2026-12-05, 18 tools, test.pdf 3.2 KB uploaded on both sides)
Tally: IHATE-DEEPER 15, OURS-BROKEN 2, NOT-A-TOOL 1, EQUAL 0, OURS-DEEPER 0. Full results: `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`.
- [ ] **add-watermark — iHatePDF deeper.** How deep: live rendered preview with the watermark visible, presets (CONFIDENTIAL/DRAFT/COPY/© 2025), Pattern Single/Diagonal/Grid, angle presets 45°/0°/−45°/90°, opacity slider 3–100%, Tile Spacing H/V sliders, colour swatches + custom picker, Font size slider (48pt). Ours: only text + three unlabeled number fields (opacity 0.25, angle 45, colour black), no preview, no pattern/size/spacing. Ours works (output 3.4 KB). Fix: add Pattern, tile-spacing sliders, font-size control, text presets, live preview; label the numeric fields.
- [ ] **adobe-acrobat-alternative — NOT-A-TOOL (both).** iHatePDF URL falls back to its Dashboard homepage (73-tool list, no comparison content). Ours is the better page (real comparison table + 3 tool links). Fix: none.
- [ ] **alternate-mix-pdf — iHatePDF deeper.** How deep: files labelled A/B, per-file Reverse button, reorder arrows, live "Resulting order — 6 pages" preview (A1 B1 A2 B2 A3 B3) with explanatory hint. Ours: single global "Reverse page order of second PDF" checkbox, no reorder, no order preview. Ours works (6-page interleaved output, 3.9 KB). Fix: add per-file Reverse, reorder controls, live resulting-order preview.
- [ ] **audio-to-pdf — OURS BROKEN.** How deep: iHatePDF loads an on-device Whisper model (progress shown), Model & Language panel (Tiny/Base/Small/Medium/Large, 14 languages, Auto detect), Upload-a-file / Record-mic toggle, 8 formats (MP3, WAV, M4A, OGG, FLAC, WebM, AAC, OPUS), timestamped transcript with Copy/Select-all/Download. Ours has no audio decoding or transcription at all: a generic text-to-PDF shell (file drop + "Type or paste your text" box + Live Voice Dictation button); its spec table even lists DOCX/XLSX/PPTX as "Supported Input". The named feature is entirely absent. Fix: build real on-device transcription (Whisper) with model/language choice, mic recording and timestamped transcript — or rename/remove the tool.
- [ ] **auto-redact-pii — iHatePDF deeper (on design).** How deep: 12 detector categories with per-type toggles (Aadhaar, PAN, Credit/Debit Card, Bank Account, Passport, Email, Phone, IFSC & GST, Hidden Metadata, Embedded URLs & IPs, Invisible Text Layers, Date of Birth), Privacy Risk Score (0–100), per-match review list with page/value, rendered Before/After page preview. BUT its scan failed twice in this session ("PDF.js not loaded — please refresh the page", possibly transient). Ours has no options at all — just Run — yet it actually worked: found 3 email matches (one per page, test@example.com), destructively redacted them, downloadable test_pii_redacted.pdf with a per-page detection list. Gap is UI depth, not engine. Fix: add per-type detector toggles, risk score, per-match review list, hidden-metadata and invisible-text detection.
- [ ] **bates-numbering — iHatePDF deeper.** How deep: multi-file Production Set with continuous numbering across files, Range preview (ABC000001 → ABC000003), Prefix + Suffix fields, Start, Digits, 6 Position buttons (Top/Btm left/centre/right), Size 9, Margin 28, Colour picker, "White plate behind the number" toggle, "Skip first page" toggle, live first-page preview showing the stamp. Ours: only Prefix (DOC-), Start (1) and Digits (6), and the Start/Digits fields have no visible labels. Ours works (test_bates.pdf). Fix: add Suffix, 6-position picker, font size, margin, colour, white-plate toggle, skip-first-page, range preview, multi-file continuous numbering; label the fields.
- [ ] **bmp-to-pdf — iHatePDF deeper.** How deep: iHatePDF's page is its Images-to-PDF tool — Fit/A4/Letter page sizes with margins, drag-to-reorder of images, multi-image combine, plus a full guide (lossless claim, DPI table, why BMPs are huge). Ours: only a page-size dropdown (A4 centered / US Letter centered / Fit to Image Dimensions), no margin or reorder control. No BMP file was provided, so conversion itself could not be run on either site. Fix: add margin control, drag-to-reorder, multi-image combine.
- [ ] **chat-with-pdf — iHatePDF deeper.** How deep: true multi-turn chat pane ("Ask anything…" composer + send button), PDFs list up to 10, Remember-key checkbox, Save Key, Get-API-key link. Ours: single-shot form (one question textarea + Run button), no conversation history, one PDF only. Both need a user-supplied Gemini API key (none available, so neither answered a question). Note: iHatePDF's upload of test.pdf did not register in this attempt (PDFs 0/10, toast "This tool can't open that kind of file") — possibly transient; ours accepted the file. Fix: add multi-turn conversation history, up to 10 PDFs, Remember-key option.
- [ ] **collab-whiteboard — OURS BROKEN.** How deep: iHatePDF Create session / Join session (paste offer, auto-link, live sync, chat), working board with 9 tools (Select, Pen, Highlighter, Eraser, Line, Rectangle, Circle, Arrow, Text), 10 colours + custom, sizes 2/4/8/16/28px, Undo/Redo, Grid, Open chat, peer count. Ours is a solo pen-only canvas (colour picker, brush-size slider 3, Clear, Export PNG) with no session, join, chat, shapes or text — the collaboration named in the tool is entirely absent. Fix: add real P2P create/join sessions, peer presence and chat plus shape/text/eraser tools — or rename it a solo whiteboard.
- [ ] **compare-pdfs — iHatePDF deeper.** How deep: side-by-side rendered pages with pagers, Sync scroll toggle, Ignore case / Ignore punctuation checkboxes, Find-differences with change-category filters (All/Important/Numbers & dates/Wording/Moved/Punctuation), words added/removed counts, on-device AI meaning check + Summarise both, marked-up PDF download. Ours: text-only diff summary, no viewer, no filters, no ignore options. Both correctly reported identical files as unchanged (0 changed segments). Fix: add side-by-side rendered viewer with sync scroll, Ignore case/punctuation, change-category filters, added/removed word counts.
- [ ] **compress-pdf + compress-pdf-to-50kb/100kb/200kb/300kb/500kb/1mb/2mb — iHatePDF deeper.** How deep: Light/Medium/Heavy level cards (180/150/72 DPI), Target-file-size tab with presets (Under 100KB/200KB/500KB/1MB/2MB/5MB) + exact limit with KB/MB unit, progressive-stronger solver, font subsetting, metadata stripping, multi-encoding test, batch with Cancel, result modal with Preview quality. The size-target pages open pre-set to their target with a 6-step ladder (150→50 DPI, stops at first result under target), "smallest possible" flag, output re-opened and verified (page count + text), batch ZIP. Ours is close and has manual controls iHatePDF lacks (Target Size KB solver, JPEG Quality 72% slider, Render Scale 1.25x slider, Convert to grayscale). Both worked on test.pdf: iHatePDF 3 KB → 2 KB, ours 3.2 KB → 2.3 KB (−29%); 50kb fully run: iHatePDF 41.8% smaller, ours −29%. Fix: add progressive target ladder (stop at first result under target), output verification (re-open, check pages/text), "smallest possible" honesty label when the target cannot be met, Preview-quality button, batch ZIP, Light/Medium/Heavy presets alongside the existing manual sliders. Caveat: test.pdf is only 3.2 KB of mostly vector text, already below every size target — the runs prove plumbing, not a real shrink-to-target on a large scan.
- [ ] **IHATE-1 cross-cutting.** Label every bare numeric field (Watermark's opacity/angle and Bates' start/digits currently have no visible labels); add before→after size result modals; match iHatePDF's per-tool guide/FAQ depth.

### iHatePDF live depth audit — IHATE-3 (2026-12-05, 18 tools, test.pdf uploaded on both sides)
Tally: IHATE-DEEPER 13, OURS-DEEPER 3, EQUAL 1, NOT-A-TOOL 1, OURS-BROKEN 0. No tool on our side was found broken or erroring. Full results: `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`.
- [ ] **gst-invoice — iHatePDF deeper.** How deep: 5 tabs (Seller / Buyer / Invoice / Items / Other), logo upload, legal name, full address/city/state/PIN/phone/email/website, PAN auto-filled from GSTIN, invoice number/date/type, Save Template, Preview, Print, Reset, GST Compliance checklist (3/8). Ours: one flat form with only seller name/GSTIN, buyer, inter-state checkbox and one item line. Ours: GSTIN checksum claim, live totals, inter-state toggle. Fix: rebuild as a multi-tab builder — full seller/buyer addresses, invoice no./date/type, item rows, logo, Preview/Print/Save Template, compliance checklist.
- [ ] **handwriting-to-pdf — iHatePDF deeper.** How deep: 3 output modes (Digital text — same layout / Digital text — reflowed / Clean scan — keep handwriting), page size A4/Letter/Legal, output font selector and font-size slider, plus a Convert preview pane. Ours: only a dropzone and a Run button, no options at all. Fix: add the 3 output modes, page size, output font and font size.
- [ ] **headers-footers — iHatePDF deeper.** How deep: after upload a live page preview, Header on/off toggle, Left/Center/Right fields for header and footer, Content/Style tabs, tokens {page} {pages} {date} {time} {filename}. Ours: only Header (center) and Footer (center) text boxes with {page} {total} {date}. Fix: add Left/Right fields, Style tab (font/size/colour), {time}/{filename} tokens, live preview.
- [ ] **html-to-pdf — iHatePDF deeper.** How deep: Code/Upload tabs, Try Sample, Live Preview, Page Size (A4/Letter/Legal/A3), Orientation, Quality (Low/Medium/High/Ultra, up to 288 DPI). Ours: only a title field, paste textarea, file drop and Convert. Fix: add page size, orientation, quality/DPI and live preview.
- [ ] **ilovepdf-alternative — NOT-A-TOOL (both).** iHatePDF's URL loads its dashboard (73 tools, no comparison content). Ours is a landing page with real content (4-row comparison table + links). Fix: none.
- [ ] **images-to-pdf — iHatePDF deeper (narrow).** How deep: accepts JPG/PNG/WebP/HEIC/TIFF/SVG/GIF/BMP, drag-to-reorder thumbnails, up to 100 files / 50 MB each, original quality. Ours accepts images but shows no format list and no reorder. Ours: page-size selector (A4/Letter/Fit image to page) and clipboard paste, neither visible on iHatePDF pre-upload. Fix: add HEIC/TIFF support and drag-to-reorder thumbnails.
- [ ] **invert-pdf — iHatePDF deeper (preview only).** How deep: after upload a live Before/After preview of page 1. Both have the same 4 modes (Dark Mode / Full Invert / Sepia / Grayscale). Ours shows the 4 modes up front. Fix: add a live Before/After preview.
- [ ] **jfif-to-pdf — OURS DEEPER.** iHatePDF's page is just its generic Images-to-PDF dropzone (breadcrumb "Images to PDF"), no JFIF-specific control visible; only its guide claims lossless .jfif embedding. Ours: dedicated page with page-size selector (A4/Letter/Fit) and clipboard paste up front. Fix: none.
- [ ] **latex-resume — iHatePDF deeper.** How deep: full builder — 6 visual templates (Experienced engineer, New graduate, Product manager, Designer, Academic CV, Changing career), Start from empty, Import .tex / backup, switch template and reorder sections without retyping. Ours: one fixed form (Name, contact, Summary, Experience, Education). Ours: explicit Download .tex button. Fix: add templates, .tex import and section reordering.
- [ ] **markdown-to-pdf — iHatePDF deeper.** How deep: editor + Live Preview pane, Open file, Load Sample, PDF Formatting Settings: LaTeX math (checked), Table of contents, Number headings, Typeface. Ours: only a prefilled sample, title field and Convert. Fix: add live preview, LaTeX math, table of contents, numbered headings, typeface.
- [ ] **merge-pdf — OURS DEEPER.** iHatePDF's only extra is a "Page size & crop" panel (unify page size, crop margins) and a drag-reorder list; it refuses to merge until ≥2 files are added. Ours, verified after upload: Page Size dropdown, Alternate & Mix (duplex interleave), Reverse 2nd File, per-file page-range field ("all"), up/down reorder, custom output filename, Insert blank page between files, Strip hidden metadata. Fix: add the one missing piece — a Page size & crop (unify size / crop margins) panel.
- [ ] **multiple-pages-per-sheet — iHatePDF deeper.** How deep: after upload 2/4/6/9/16-up + Custom, Paper A4/Letter/Legal, Orientation Portrait/Landscape, Fill order (Across-then-down / Down-then-across), Margin 18 pt, Gap 10 pt, "Draw a border around each page" toggle, live sheet preview, "3 pages → 1 sheet". Ours: only a Pages per sheet dropdown (2/4/6/9/16). Fix: add paper size, orientation, fill order, margin/gap, border toggle, custom grid, live sheet preview.
- [ ] **ocr-pdf — OURS DEEPER.** iHatePDF's only extras are auto-detect language (OSD) and a searchable-PDF output (300 DPI, 3x HD scan); it shows no manual language selector. Ours: Document Language dropdown (10 languages), Page Layout (Single text block / Automatic), Smart scan contrast boost, Binarize checkbox, Smart OCR skipping text pages. Fix: add auto-detect language.
- [ ] **organize-pages — EQUAL.** iHatePDF promises visual page thumbnails with drag-drop reorder plus per-page rotate/delete. Ours, verified after upload, does the same functionally: per-page cards for Pages 1–3 with move-left/right, rotate and delete buttons — but no thumbnails. Fix: add visual page thumbnails (function already matches).
- [ ] **p2p-share — iHatePDF deeper.** How deep: Send/Receive cards, multi-file and group share, QR code, AES-256, live chat, accept/reject, SHA-256 integrity verify, auto-decrypt, E2E AES-256-GCM + PBKDF2, Gzip compression. Ours: only Create Offer Code / Accept Remote Code, an SDP paste box and a file drop. Fix: add QR code, group share, chat, accept/reject and integrity/encryption indicators.
- [ ] **page-numbers — iHatePDF deeper.** How deep: after upload Number Format (1,2,3 / i,ii,iii / A,B,C / Page 1 / 1/10), a 6-position grid picker (top/bottom × left/center/right), Start at, Font size (pt), Skip first page (cover), colour swatches + custom colour, Font weight Regular/Bold, live preview. Ours: only Header (center) and Footer (center) text boxes. Fix: add number formats, 6-position picker, start-at, font size/colour/weight, skip-cover, live preview.
- [ ] **pdf-size-analyzer — iHatePDF deeper.** How deep: claims a byte-for-byte breakdown (images, fonts, page content, vector graphics, colour profiles, attachments, metadata, structure), heaviest pages, largest images with pixel size/format, fully-embedded-font listing with plain-words shrink advice. Ours works (ran on test.pdf) but reports only a summary: total 3.2 KB, 3 pages, 1.1 KB/page, 0 images / 2 fonts / 0 annotations and one advice line. Fix: expand the summary into a per-category byte breakdown, heaviest pages and largest-image details.
- [ ] **pdf-to-audio — iHatePDF deeper.** How deep: loads a neural Kokoro-82M model (~86 MB, cached), offers five real US/British voices, MP3 export at 128 kbps or uncompressed WAV, and auto-OCR of scanned pages. Ours: only a dropzone and a Run button — no voice, speed or format control and no audio export (read-aloud only). Fix: add voice choice and real MP3/WAV export.
- [ ] **IHATE-3 ranked fix order:** Page Numbers → Multiple Pages Per Sheet → GST Invoice → Headers & Footers → PDF to Audio → P2P Share → Markdown to PDF → HTML to PDF → LaTeX Resume → Handwriting to PDF → PDF Size Analyzer → Invert PDF preview → Images to PDF (HEIC/TIFF + reorder) → Merge PDF (Page size & crop) → OCR auto-detect → Organize Pages thumbnails.

### Jellykit live depth audit — DEV-1 (2026-12-05, 20 tools, sample.csv/sample.txt tested live)
Tally: OURS-BROKEN 11, JELLYKIT-DEEPER 9, EQUAL 0, OURS-DEEPER 0. Full results: `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`.
- [ ] **amount-in-words — OURS BROKEN.** How deep: Jellykit converts 1234.56 to "One thousand two hundred thirty-four dollars and 56/100 (fifty-six cents)", with Number bases / Roman numerals / Number to words tabs, a Words vs Cheque/invoice toggle, a currency dropdown (USD) and a British-"and" checkbox. ZeroPDF's page is a generic simple-interest calculator (Primary/Rate/Term, Result 11000.00); entering 1234.56 still yields only a number, no words anywhere. Fix: build the real words converter (already listed as FAIL in CALC-1 — this is the fix spec).
- [ ] **base32-encoder — OURS BROKEN.** How deep: Jellykit live-encodes and offers a Format dropdown (Hex, Binary, Octal, Decimal bytes, Unicode code points, Escaped, Base32, ROT13, Morse code), a Text→Base32 / Base32→Text direction toggle, file open, Clear and Copy. ZeroPDF's Run returns the input unchanged ("Hello World"). Fix: build the real encoder with formats + direction + file input.
- [ ] **base64 / base64-decode — Jellykit deeper.** How deep: both encode "Hello World" to SGVsbG8gV29ybGQ= and decode it back on both sites. Jellykit adds a Decode toggle, URL-safe (base64url) checkbox, File tab/drop, live update, character counts, "Use output as input" (decode adds data: URL input and Clear). Ours is encode-only / Run + Copy. Fix: add the decode toggle, URL-safe option, file input and live updating.
- [ ] **bold-text-generator / bubble-text — Jellykit deeper.** How deep: Jellykit offers 28 styles (Bold, Italic, Bold Italic, Sans bold/italic, Script, Bold script, Fraktur, Double-struck, Monospace, Circled, Parenthesized, Squared, Regional, Fullwidth, Small caps, Upside down, Subscript, Superscript, Crossed out, Underlined, Wavy, Dotted, Slashed, + More styles), each with its own copy button, plus "Back to plain text" decoding. ZeroPDF has only one style (mathematical bold / circled only). Ours is better only in its live word/char/line/sentence/read stats, Download .txt and "Apply to Input". Fix: add the other 27 Unicode styles plus decode-back.
- [ ] **camel-case / constant-case — Jellykit deeper.** How deep: Jellykit shows 13 variants at once (camelCase, lowercase, UPPERCASE, Title Case, Sentence case, PascalCase, snake_case, SCREAMING_SNAKE_CASE, kebab-case, Train-Case, dot.case, path/case, Alternating, Inverse), each copyable. ZeroPDF outputs camelCase / CONSTANT_CASE only. Ours is better only in stats/download/Apply. Fix: show all 13 variants at once (same fix as the case-converter CALC-1 item).
- [ ] **character-counter — Jellykit deeper.** How deep: for the same test sentence Jellykit reports Words, Characters, Characters without spaces, Sentences, Paragraphs, Lines, Unique words, Bytes (UTF-8), Reading time, Speaking time, average sentence/word length, Longest word, an adjustable Reading speed slider (238 WPM) and Most frequent words with bars. ZeroPDF reports only Words/Chars/Lines/Sentences/Read time. Ours is better only in Copy/Download/Apply buttons. Fix: add characters without spaces, bytes (UTF-8), unique words, speaking time, average sentence/word length, longest word, adjustable reading speed and most-frequent-words.
- [ ] **cron-helper — OURS BROKEN.** How deep: Jellykit explains "0 9 * * 1-5" as "At 09:00, Monday through Friday", with a per-field breakdown table, 8 next runs in the local timezone, 8 clickable examples including @daily, and a note that a 6th field means seconds. ZeroPDF's Run echoes "0 9 * * 1-5" unchanged — no explanation, no next runs. Fix: build the real explainer (per-field breakdown + next runs + examples).
- [ ] **css-blob-generator / css-button-generator / css-noise-generator / css-pattern-generator / css-playground — OURS BROKEN (wrong template).** How deep: Jellykit has a real tool for each — blob (Shape slider 42, Randomness 60%, color, Ink outline, live organic blob preview, border-radius output "36% 64% 27% 73% / 54% 34% 66% 46%", Copy CSS, Reset); button (Label, colors, Padding X 22px / Y 12px, Radius 16px, Font 16px, Weight 700, Style Solid/Outline/Soft/Neo-brutal, live button preview, full .button + :hover CSS); noise (base color, Grain size 80, Detail 3, Strength 45%, live grain preview, feTurbulence SVG data-URI CSS output); pattern (14 pattern types, Scale/Weight/Angle, 6 palettes, 4 colors + Add, size presets + W/H, canvas preview, Copy CSS, JPG/PNG export); playground (real HTML/CSS/JavaScript sandbox with editor tabs, live sandboxed preview, Auto-run, Run, Reset, Console). ZeroPDF shows the SAME generic gradient-card template (Color 1, Color 2, Angle, Border Radius, Blur, Offset Y) on all five pages — its preview is a rounded/gradient rectangle, not a blob, button, grain, pattern or code sandbox. Fix: replace the gradient-card template on all five pages with the real generators (playground = HTML/CSS/JS editor + live preview + console).
- [ ] **css-formatter / css-minifier — OURS BROKEN.** How deep: Jellykit has HTML/CSS toggle, Beautify/Minify operation, Indent 2/4/Tab, Open file (sample.txt uploaded successfully), Clear, a live formatted/minified output pane, byte counts and Copy/Download. ZeroPDF has a single textbox plus "Copy Formatted CSS" / "Copy Minified CSS" only; "body{color:red;margin:0;padding:10px}" stays minified on screen, no formatted output is ever displayed, and there are no options or file input. (Retested with keystroke-typed multi-line CSS — the text stayed unchanged on screen; the first run's collapsed appearance was a fill-method artifact, not site minification.) Fix: show a real formatted/minified output pane with byte counts — the formatter must expand minified CSS and the minifier must strip whitespace.
- [ ] **css-shadow — Jellykit deeper.** How deep: 2 layers (0px 20px 25px -5px rgba(0,0,0,.35); 0px 8px 10px -6px rgba(0,0,0,.25)), per-layer Offset X/Y, Blur, Spread, Opacity, Color, Inset checkbox, Add layer, Border radius, Surface/Box colors, px/rem units, presets Subtle/Medium/Large/Floating/Inner/Ring, Copy CSS. ZeroPDF does emit a box-shadow line (0 12px 24px rgba(0,0,0,0.25)) and Blur/Offset Y change it — but shadow color/opacity are fixed, with no Offset X, Spread, Inset, layers or presets, and most sliders drive the gradient background instead. Fix: add Offset X, Spread, Opacity, Color, Inset, multiple layers and presets.
- [ ] **csv-analyzer — Jellykit deeper.** How deep: after uploading sample.csv — 2 rows × 3 columns, Missing values 0.0%, Duplicates 0, Delimiter Comma; per-column types (name TEXT, age INTEGER, city TEXT), unique counts, an age histogram (min 28, mean 31, max 34); Table/Columns/Chart tabs; Search rows; Clean dataset (Trim spaces, Dedupe, Empty rows/columns); Find & replace (Regex, Match case, Whole cell, All/Selected column); column rename/convert/split/delete; Merge columns; Export CSV/TSV/JSON + Download CSV; Parsing options. ZeroPDF's core counting works with correctly typed input (Rows: 3, Columns: 3) but it has no column stats, types, histograms, cleaning, find/replace or export, and no file upload (textarea only). Fix: add per-column types and stats, histograms, dedupe/cleaning, find & replace, CSV/TSV/JSON export, and a real file input.
- [ ] **csv-chart — OURS BROKEN.** How deep: Jellykit, after uploading sample.csv: a real bar chart (Asha 1, Ravi 1, Count by name), chart types Bar/Line/Area/Histogram/Scatter/Pie, Group by (X) and Measure (Count) dropdowns, PNG/SVG export, plus the full CSV Studio cleaning tools. ZeroPDF's Run outputs only "Rows: 3, Columns: 3" and echoes the CSV text — no chart of any kind, no chart-type selector, no export. Fix: actually render a chart (bar/line/pie, Group-by and Measure selectors, PNG/SVG export).
- [ ] **DEV-1 cross-cutting.** ZeroPDF reuses one generic gradient-card template on six CSS pages (blob, button, noise, pattern, playground, shadow) and a single-textbox-plus-one-button template on base32, base64, base64-decode, cron, css-formatter, css-minifier, csv-analyzer and csv-chart. Every ZeroPDF tool page's How-to claims "Drop or select your file(s) in the private local workspace above", but no file input exists on any text, CSS or CSV page tested. ZeroPDF's consistent advantage is the live stats bar plus Copy/Download .txt and "Apply to Input" on its text tools, which Jellykit lacks there. Fix: add file-upload inputs to ZeroPDF's text, CSS and CSV tools — the pages already promise file drop/select in their How-to text.

### iHatePDF live depth audit — IHATE-2 (2026-12-05, 18 tools, test.pdf 3.2 KB uploaded wherever the tool takes a PDF)
Tally: IHATE-DEEPER 17, OURS-BROKEN 1, EQUAL 0, OURS-DEEPER 0. Full results: `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`.
- [ ] **create-pdf — iHatePDF deeper.** How deep: full rich-text editor (7 fonts, size 8–72, H1–H4/Normal/Code/Quote, bold/italic/underline/strike, text color, highlight, clear formatting, alignment, lists, indent, link, insert image, HR, super/subscript, Page Break, Undo/Redo, Page-size button, A4 live canvas, word count). Ours: plain textarea + Document title only; its "Supported Input" list names DOCX/XLSX/PPTX/Images/MD/HTML/EPUB but the page has no file input at all. Ours did work: typed text converted to a 995 B PDF. Fix: build a real rich-text editor (fonts, sizes, headings, bold/italic/color/highlight, lists, links, images, page breaks, page size, word count); remove or implement the advertised DOCX/XLSX/PPTX/MD/HTML/EPUB inputs.
- [ ] **crop-resize-pdf — iHatePDF deeper.** How deep: live page preview with drag handles, Crop Area 96% W/H, four Fine-Tune sliders (Left/Top/Right/Bottom, 2% each), Apply-to-all-pages toggle, Switch to Resize mode, page navigation (Page 1/3), sizes A4/Letter/Legal/A3/A5/Tabloid, Crop This Page vs Apply to All 3 Pages (both verified: 3.1 KB and 2.9 KB outputs). Ours: only Target Page Size (A4/Letter/Keep) + one Margin/Crop pt value (20) + Run; no preview, no per-page, no separate L/R/T/B. Ours worked (4.8 KB download). Fix: add visual drag-crop preview, per-page selection, four separate margin sliders, Legal/A3/A5/Tabloid sizes.
- [ ] **csv-to-pdf — iHatePDF deeper.** How deep: bidirectional CSV↔PDF, Single File / Bulk-Folder modes, "PDF Styling" panel (Paper A4/Letter/Legal/Tabloid/Executive; Orientation Portrait/Landscape; Theme Minimal/Grid/Striped/Bold Header/Colorful; Show Gridlines, Repeat Header Row, Font Size, Cell Padding, Fit columns to page width, Table Preview, "Edit & sort data" step). Ours: dropzone + Convert button only, no options, no preview, no styling. Not runnable with test.pdf (CSV input; no CSV file was provided). Fix: add CSV styling panel (paper, orientation, theme, gridlines, repeat header, fit-to-page) + table preview + bulk mode.
- [ ] **delete-pdf-pages — iHatePDF deeper.** How deep: rendered page thumbnails 1–3 to click, Pages-to-delete textbox, "Find pages containing" text search, Select blank pages (0), Even pages, Odd pages, "Delete 1 page · keep 2" + password-protected support; verified (1.6 KB, 2 pages). Ours: only a Page range textbox + Run; verified (deleted page 2, 1.7 KB). Ours's default range "1–3" would delete every page of this 3-page file — a dangerous default. Fix: add page thumbnails, Even/Odd/blank-page and find-by-text selection; fix the dangerous "1–3" default.
- [ ] **ebook-to-pdf — iHatePDF deeper.** How deep: EPUB, Kindle MOBI/AZW3, FB2 (DRM-free), TXT, HTML; "typeset PDF" preserving the book's fonts/design. Ours: generic dropzone + Convert, "Supported Input" lists DOCX/XLSX/PPTX/Images/MD/HTML/EPUB with no MOBI/FB2. Not runnable (no eBook file was provided). Fix: add MOBI/AZW3/FB2/TXT/HTML with typeset output.
- [ ] **edit-pdf-metadata — iHatePDF deeper.** How deep: both read the file's existing values (Title "untitled", Author "anonymous", Subject "unspecified") and both saved (iHatePDF 3.2 KB, ours 2.9 KB). iHatePDF adds: Creator field, Producer display ("ReportLab PDF Library - (opensource)"), Created/Modified datetime pickers (12/04/2026, 12:29 PM), per-field "clear" links, Clear all, Revert, "Copy from a PDF…", "5 of 6 fields will be written" note. Ours has only Title/Author/Subject/Keywords — yet its subtitle promises "wipe Title, Author, Subject, Creator, and Keywords" while offering no Creator field. Fix: add Creator field, Producer display, Created/Modified date editing, per-field clear, Revert, Copy-from-PDF; fix the subtitle that promises Creator.
- [ ] **edit-pdf-text — iHatePDF deeper.** How deep: full-page editor, page thumbnails 1–3, toolbar Edit/Text/Sign/Draw/Insert, Undo/Redo, zoom (234%), "Click any text to edit it", Download. Ours works well at the core: "Inspect & Load Clickable Text" found 5 text runs, edited the title run to "Edited Audit Title" and it applied (1 edit, test_edited.pdf downloaded); it also has Add text/Rectangle/Highlight/Whiteout and Undo last. Missing vs iHatePDF: in-place click-to-edit on the rendered page (requires the Inspect step), no font/size/color change for edited text (only a ~20pt readout), no Sign/Draw/Insert image, no zoom, no Redo, no thumbnail sidebar. Fix: in-place click-to-edit on the rendered page, font/size/color controls for edited text, Sign/Draw/Insert image, zoom, Redo. (Overlaps the Sejda editor rebuild — same fix pass.)
- [ ] **encrypt-pdf — iHatePDF deeper.** How deep: both work and both claim AES-256 (iHatePDF: encrypted_test.pdf 4 KB; ours: test_protected.pdf 3.5 KB). iHatePDF adds Confirm Password, "✓ Passwords match", strength meter ("strong", "Use 12+ characters…"), and show/hide eye toggles. Ours: one password box, no confirm, no meter, no show/hide. Neither offers permissions/owner-password controls. Fix: add Confirm Password with match check, strength meter, show/hide toggle.
- [ ] **excel-to-pdf — iHatePDF deeper.** How deep: "v5.0 True Fidelity" — embedded images, real charts (bar/column/line/area/pie), shapes, full color fidelity, freeze-pane repeat header rows, smart auto-scale, .xlsx/.xls/.xlsm/.csv. Ours: dropzone + Convert only. Not runnable (no spreadsheet file was provided). Fix: add true-fidelity charts/images/header-row repeat.
- [ ] **extract-images — OURS BROKEN.** How deep: iHatePDF correctly reported "No embedded images in this PDF — Every page here is text or vector artwork. To turn the pages themselves into image files, use PDF to JPG instead." Ours instead rendered all 3 pages to JPG at 200 DPI and downloaded a 292.2 KB ZIP ("Exported JPG pages at 200 DPI") — that is PDF-to-JPG, not embedded-image extraction. The named feature (extract embedded images at original quality, with per-image download/ZIP) is absent on our page. Fix: implement true embedded-image extraction (original quality, per-image download/ZIP); stop substituting page renders.
- [ ] **extract-pdf-pages — iHatePDF deeper.** How deep: both extracted pages 1,3 (iHatePDF 2.1 KB; ours test_extracted.pdf 1.7 KB). iHatePDF adds clickable thumbnails, Even/Odd, "Find pages containing", Save as One PDF vs One PDF per page (ZIP), Page order Original vs As I picked them. Ours: only a Page range textbox; its subtitle promises "or separate ZIP" but there is no control to choose it. Fix: add thumbnails, Even/Odd/find-by-text selection, a real One-PDF-per-page ZIP option (the subtitle already promises it) and pick-order; fix the dangerous "1–3" default.
- [ ] **extract-text — iHatePDF deeper.** How deep: both work: iHatePDF 805 chars with per-page markers, Copy Text, Download .txt, New File; ours extracted all 3 pages with Copy Text + Download .txt. iHatePDF adds OCR Mode toggle (for scanned PDFs; images always OCR automatically) and image inputs JPG/PNG/WebP/TIFF/GIF/BMP. Ours is equal/better on output formatting: it preserves paragraph line breaks, while iHatePDF collapses each page to one line. Fix: add OCR mode for scanned PDFs + image inputs.
- [ ] **fill-pdf-form — iHatePDF deeper.** How deep: both correctly detected test.pdf has no fillable fields (iHatePDF: "This PDF has no fillable fields… Open in the PDF editor →"; ours: "No interactive AcroForm fields detected — you can still flatten or use Free PDF Editor"). Live filling was untestable — no form PDF was provided. Depth difference is on claimed features: iHatePDF lists text fields, checkboxes, dropdowns, radio buttons, date pickers, signature and save-draft-and-return; ours only mentions AcroForm fill + lock/flatten. Fix: add checkbox/dropdown/radio/date-picker/signature field support and draft saving (needs a form PDF to verify).
- [ ] **fingerprint-pdf — iHatePDF deeper.** How deep: both correct — hashes matched exactly across sites for test.pdf: SHA-256 a8ba3872…, SHA-1 db45b1ce…, MD5 15fdbbb8…. iHatePDF adds an Integrity Certificate with timestamp, per-hash Copy buttons, Export Report, a Compare tab (two-file compare/tamper detection) and a Verify Hash tab. Ours shows the three hashes only, with no copy buttons. Fix: add Compare and Verify Hash modes, per-hash Copy buttons, Integrity Certificate / Export Report.
- [ ] **flatten-pdf — iHatePDF deeper.** How deep: both work (iHatePDF Standard mode: 3.1 KB; ours: test_flattened.pdf 2.4 KB). iHatePDF offers 4 modes: Standard (vector-preserving, searchable), Full Flatten (Max Security), Strip + Flatten (Privacy), Stealth (Ghost Mode). Ours: one Apply button + a "Full raster flatten (converts pages to non-editable images)" checkbox — a distinct option iHatePDF does not name. Fix: add the four modes (Standard vector-preserving, Full, Strip+Flatten, Stealth).
- [ ] **flip-pdf — iHatePDF deeper.** How deep: both work, but output quality differs sharply: iHatePDF test-flipped.pdf is 6 KB (vector), ours test_flipped.pdf is 185.5 KB — ours appears to rasterize pages, so flipped text likely becomes unsearchable. iHatePDF adds Direction Left↔right / Top↔bottom / Both, a Pages selector ("all pages", accepts "1-3, 7, 12-"), and a live Before/After preview. Ours: one dropdown (Horizontal/Vertical/Both) applied to all pages, no preview, no page selection. Fix: add per-page selector and live Before/After preview; stop rasterizing (185.5 KB output vs iHatePDF's 6 KB vector output).
- [ ] **gif-to-pdf — iHatePDF deeper.** How deep: neither ran (no GIF file was provided). Both offer the same page sizes (Fit / A4 / Letter). iHatePDF adds drag-to-reorder of the GIFs and accepts other image formats; animated GIFs use their first frame. Ours has no reorder control. Fix: add drag-to-reorder of images.
- [ ] **gst-filing-prep — iHatePDF deeper (largest workflow gap).** How deep: 4-step workflow (Upload → Configure → Processing → Results), Single/Batch/Annexure modes, SCN Reply (Max 4×5 MB) vs Appeal APL-01/APL-03 (Max 5×5 MB), "Scanned PDF detected" warning, Case Reference textbox, Filing Deadline date picker, Auto-Optimize Smart toggle (escalates Balanced→Maximum if any part exceeds 5 MB), Size Estimate (Balanced ~1.6 KB ✓ / Maximum ~1.1 KB ✓), Stamp Annexure Labels toggle, Label→Compress→Split→Verify pipeline, Page Split Map with draggable dividers, parts tracking (1/4, 3 slots free), Upload Checklist with portal path (Services → User Services → My Applications → SCN Reply), per-part Save, Download ZIP/All, Processing Log. Verified end-to-end: 3.2 KB → 1.9 KB, 42% smaller, GST_SCN_20261205.pdf. Ours: only an Annexure label prefix textbox ("Annexure-") + "Merge, Label & Fit Under 5 MB" — which did work (3.3 KB bundle, gst_portal_ready_under_5mb.pdf). Fix: add filing type (SCN 4×5 MB vs Appeal 5×5 MB), split-to-parts with a split map, Batch/Annexure modes, size estimate, and the upload checklist.
- [ ] **IHATE-2 cross-cutting.** (a) Dangerous defaults — Delete/Extract page-range boxes default to "1–3", which for this 3-page file means delete/extract everything. (b) Subtitles promising features with no control behind them — Metadata "Creator", Extract Pages "separate ZIP". (c) Rasterization bloat — Flip output 185.5 KB vs 6 KB vector, and Extract Images rendering pages instead of extracting. (d) Several ZeroPDF pages take a moment to show results after Run (Encrypt, Extract Images) with no visible progress state — the global loading animation (TOP TO-DO item 1) covers this.

### Jellykit live depth audit — CALC-2 (2026-12-05, 20 tools, all tested live on both sites)
Tally: EQUAL 1, JELLYKIT-DEEPER 12, OURS-BROKEN 7, OURS-DEEPER 0. Hand-verified numbers: CTR 2.00% both; date diff 100 days / 70 business days both; discount 200 at 20% → pay 160, save 40 (ours); electricity 0.75 kWh, 0.21/day, 6.30/mo both; EMI 100,000 at 10% 5y = 2,124.70/mo, total 127,482.27 (ours, hand-checked); 2^10 = 1,024 both; 20! exact both; fuel 22.75 L / 40.95 Jellykit vs 22.76/40.96 ours (float32); inflation 1,000 at 3% 10y = 1,343.92 Jellykit; invoice 3,480 + 8.5% = 3,775.80 Jellykit; IP 8.8.8.8 = 134,744,072 Jellykit; 1 m = 3.280839895 ft Jellykit. Full results: `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`.
- [ ] **ctr-calculator — EQUAL.** Both give 2.00%. Jellykit adds a Copy result button and the CTR formula; ours adds an Ad Spend field that produces no CPC/CPM output (dead input). Fix: add Copy + formula; remove or wire the dead Ad Spend field.
- [ ] **curl-converter — OURS BROKEN.** How deep: Jellykit is a real request builder (method dropdown, URL, headers/body, Send, Import cURL, and code output in cURL, fetch, Axios, HTTPie, Python, Node.js, Go, PHP; Python output verified: requests.get with Accept header). Ours echoes the pasted cURL command back unchanged, with no target-language selector. Fix: build the real converter (language code generation from a parsed cURL command).
- [ ] **date-difference — Jellykit deeper (narrow).** How deep: both give 100 days / 14.3 weeks / 70 business days. Jellykit adds hours (2,400), a "3m 10d" breakdown, a Copy button and an Add/subtract days mode. Ours is better on ISO Week #49, Unix timestamp and ISO-8601. Fix: add hours, Y/M/D breakdown and add/subtract mode.
- [ ] **discount-calculator — Jellykit deeper (narrow).** How deep: ours is correct (200 at 20% → 160.00, save 40) and also has a Sales Tax field. Jellykit adds a "Stack another discount" button, an Effective discount card and a Copy button. Fix: add stacked discounts and effective-discount readout.
- [ ] **dpi-calculator — OURS BROKEN.** How deep: Jellykit Print size mode (3,000×2,000 px at 300 DPI → 10×6.67 in, 25.4×16.9 cm, 6 MP, 3:2, max-size at 300/150 DPI) plus a Screen resolution mode. Ours has no DPI input at all — only width/height, aspect ratio and megapixels, so print size cannot be computed. Fix: build the real tool (DPI→print size in in/cm + screen mode).
- [ ] **duration-calculator — OURS BROKEN.** How deep: Jellykit sums 1h45m + 2:20:00 = 4h 5m, with ISO 8601 PT4H5M, clock 4:05:00, decimal hours 4.08 and 245 minutes. Ours is the generic 10,000/10/5 → 11,000 widget with no time units. Fix: build the real tool (time addition/subtraction with ISO 8601, clock and decimal outputs).
- [ ] **electricity-cost-calculator — Jellykit deeper (narrow).** How deep: ours matches exactly (0.75 kWh, 0.21/day, 6.30/mo) but lacks yearly cost (76.65), monthly kWh, Copy buttons and the formula. Fix: add yearly cost, monthly kWh, Copy, formula.
- [ ] **emi-calculator — Jellykit deeper.** How deep: ours is exactly correct (2,124.70/mo; total interest 27,482.27). Jellykit adds a principal-vs-interest chart, an Extra monthly payment field, a Years/Months toggle, and a full amortization schedule with a Download CSV button. Fix: add amortization schedule with CSV download, extra-payment field and principal/interest chart — the highest-value addition on a page whose core math is already exact.
- [ ] **exponent-calculator — Jellykit deeper.** How deep: ours gives 1,024 correctly but with generic Primary/Rate/Term labels and a dead third input. Jellykit adds the nth root (10th root of 2 = 1.071773) and per-result Copy buttons. Fix: add nth-root; remove or wire the dead third input.
- [ ] **factorial-calculator — Jellykit deeper.** How deep: 20! is exact on both, but ours silently caps any large input at 170! and renders it in double precision with trailing zeros (no warning), and lacks Digit count (19), Scientific notation (2.432902×10^18) and Copy buttons. Fix: use exact big-integer arithmetic (no silent 170! cap), and add digit count, scientific notation and Copy.
- [ ] **fraction-calculator — OURS BROKEN.** How deep: Jellykit 3/4 + 2/3 = 17/12, mixed 1 5/12, decimal 1.416667, accepts "3/4", "1 1/2", "0.25", with an operation (+ − × ÷) dropdown. Ours is the generic 10,000/10/5 widget — no fractions at all. Fix: build the real tool (fraction arithmetic with mixed numbers).
- [ ] **freelance-rate-calculator — Jellykit deeper.** How deep: ours does the basic division correctly (10,000/(10×5) = 200/hr) but has no tax rate, business costs, take-home gross-up, weeks-off or day rate. Jellykit: take-home 60,000 + 6,000 costs at 25% tax, 25 h/wk, 6 weeks off → revenue needed 86,000, 1,150 billable hours, 74.78/hr, 598.26/day, 7,166.67/month — so ours understates the rate for the same scenario (52.17/hr vs 74.78/hr). Fix: add tax rate, business costs and take-home gross-up — without them the hourly rate materially understates.
- [ ] **fuel-cost-calculator — Jellykit deeper.** How deep: ours is essentially correct (22.76 L / 40.96 vs exact 22.75/40.95, a float32 artifact) using km/L. Jellykit adds a Units selector (km·L/100km vs miles/mpg), a Return trip total (81.90) and a Split between people field, plus Copy buttons. Fix: add a units selector (L/100km vs km/L vs mpg), return-trip total and cost splitting; fix the float32 rounding (22.76 vs 22.75).
- [ ] **grid-calculator — OURS BROKEN.** How deep: Jellykit is a real 8px grid tool: 37 px at base 8 → nearest 40 (5×8), down 32, up 40, full 8–80 scale table with per-value Copy. Ours is the same width/height aspect-ratio widget as DPI — no grid base, no snapping. Fix: build the real tool (8px grid snapping with scale table).
- [ ] **inflation-calculator — Jellykit deeper (narrow).** How deep: ours is correct (10,000 at 10% for 5y → future 16,105.10, purchasing power 6,209.21). Jellykit adds a Total increase % card (34.39%), the formula and Copy buttons. Fix: add total-% increase, formula, Copy.
- [ ] **invoice-generator / invoice-hours — Jellykit deeper.** How deep: Jellykit full document generator with From/Bill-to, invoice no./dates, 16 currencies, Letter/A4, live preview, discount %/amount, shipping, notes/terms, Print and Download PDF, saved in browser (verified 3,480 + 8.5% = 3,775.80). Ours is a real GST invoice (1,000 + 18% = 1,180, IGST toggle, GSTIN, HSN/SAC, PDF download) — India-specific depth Jellykit lacks — but has no preview, dates, currency choice, discount/shipping, or adjustable tax rate (fixed 18%). Invoice-hours: both sites are clones of their own invoice generator; Jellykit's is "Timesheet to Invoice" with a renameable Quantity column (type "Hours"), live preview, dates and 16 currencies. Ours is an identical copy of our GST invoice generator with no hours/rate distinction. Fix: add live preview, invoice number/issue/due dates, currency selector, discount and shipping, and an adjustable tax rate (keeping our GSTIN/HSN/IGST advantage); make invoice-hours a real timesheet (Hours quantity + rate).
- [ ] **ip-converter — OURS BROKEN.** How deep: Jellykit is a multi-tab subnet tool (Subnet/Split/Range→CIDR/IPv6/Convert IP): 8.8.8.8 → integer 134,744,072, hex 0x08080808, binary, IPv4-mapped ::ffff:8.8.8.8, reverse DNS 8.8.8.8.in-addr.arpa, per-row Copy. Ours echoes "8.8.8.8" unchanged. Fix: build the real tool (IP int/hex/binary/reverse DNS + subnet tabs).
- [ ] **ipv6-calculator — OURS BROKEN.** How deep: Jellykit 2001:db8:85a3::8a2e:370:7334/64 → expanded form, network 2001:db8:85a3::/64, first/last address, 2^64 addresses, Type Documentation, reverse DNS ...ip6.arpa. Ours echoes the input unchanged (and its default input is an IPv4 CIDR, 192.168.1.0/24). Fix: build the real tool (IPv6 expand/compress/network/range); fix the default input.
- [ ] **length-converter — Jellykit deeper.** How deep: ours converts only one hardcoded pair (km → mi/m/ft; 10,000 km = 6,213.71 mi is correct) and ignores the Rate/Term fields, with no unit selectors. Jellykit is a multi-category converter (Length/Area/Volume/Mass/Temperature/Speed/Time/Data/Pressure/Energy/Angle), 13 length units including nm, µm, pt and CSS px, a Swap button, and a "1 m in every length unit" table with per-row Copy. Fix: add From/To unit selectors, a Swap button, all-units table and the other unit categories (same shared converter component as area-converter / bytes-converter).
- [ ] **CALC-2 cross-cutting.** Jellykit tools load with a short "Loading tool…" delay but then have per-result Copy buttons and formulas everywhere; ZeroPDF repeats the same generic Primary/Rate/Term widget (duration, fraction, length, exponent) and the same textbox-echo widget (cURL, IP, IPv6), and defaults of 10,000/10/5 appear on many pages. Fix (site-wide): add per-result Copy buttons and show the formula on every calculator; remove or wire up dead inputs (CTR Ad Spend, Exponent Term field, Length Rate/Term fields).

### Jellykit live depth audit — DEV-2 (2026-12-05, 20 tools, sample.csv/sample.json/sample.txt tested live)
Tally: OURS-BROKEN 13, JELLYKIT-DEEPER 7, EQUAL 0, OURS-DEEPER 0. Note: Jellykit's csv-cleaner, csv-duplicates, csv-missing, csv-sort-filter, csv-split-column and csv-studio are all the SAME studio workspace (editable table, column types, stats header, Trim/Dedupe/Empty rows/cols, Find & Replace, column rename/convert/split/delete, Merge columns, Chart/Columns tabs, Search, Undo, Export CSV/TSV/JSON) — differing only by tip banner and default tab. Full results: `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`.
- [ ] **csv-cleaner / csv-duplicates — Jellykit deeper.** How deep: Jellykit file upload, table, "2 rows × 3 columns · Missing 0.0% · Duplicates: 0 · Delimiter: Comma", Trim/Dedupe/Empty rows/cols, Find & Replace, export CSV/TSV/JSON; Duplicates count above the table, Dedupe button, full studio. Ours: paste-only, one Run button, no options/upload/download; it did correctly dedupe its prefilled duplicate row (4→3 rows). Fix: add file upload, editable table view, duplicate count, stats header, Download CSV/TSV/JSON.
- [ ] **csv-formatter — OURS BROKEN.** How deep: Jellykit distinct converter with Input/Output delimiter (Detect/Comma/Semicolon/Tab/Pipe), Quoting (When needed/Always), Trim cells, Windows line endings, file Open, Copy/Download, "1 problem · 4 rows × 3 columns", live preview that trims " Ada, 36". Ours: no options at all; Run echoed the input unchanged, keeping the untrimmed " Engineer" cell. Fix: build the real formatter (trim, quoting, delimiter, line endings).
- [ ] **csv-merge-columns — OURS BROKEN.** How deep: Jellykit select a column header, then "Merge columns" in the panel (separator, export). Ours: no column picker, no separator; Run echoed the input unchanged — nothing was merged. Fix: build the real tool (column picker + separator).
- [ ] **csv-missing — OURS BROKEN.** How deep: Jellykit header "Missing values: 0.0%" plus a Columns tab with per-column cards (name/age/city, "2 unique · 0.0% missing", value counts, age histogram min 28 / mean 31 / max 34). Ours: no missing-value report of any kind; Run just echoed the input with a Rows/Columns count. Fix: report missing values per column (count + %).
- [ ] **csv-sort-filter — OURS BROKEN.** How deep: Jellykit click a column header to sort, add filters above the table, Search rows, export filtered rows only. Ours: no sort column, no filter control; Run echoed the input unchanged in original order. Fix: build sort by column + filter.
- [ ] **csv-split-column — OURS BROKEN.** How deep: Jellykit select a column header, then "Split column" in the panel. Ours: no column or delimiter picker; Run echoed the input unchanged — no column was split. Fix: build the real tool (column + delimiter).
- [ ] **csv-studio — OURS BROKEN.** How deep: Jellykit full viewer/editor workspace (verified with sample.csv: table with name/age/city, types TEXT/INTEGER, clean/export panels). Ours: a plain textbox; Run echoed the input unchanged — no table, cell editing, sorting or filtering. Fix: build the real studio (table view/edit) — shared CSV infrastructure with the other csv-* tools.
- [ ] **csv-to-json — Jellykit deeper.** How deep: both convert correctly. Jellykit: file upload, live conversion of sample.csv to 2 records with type detection ("age": 28 as a number), Direction toggle JSON→CSV / CSV→JSON, Delimiter Comma/Semicolon/Tab/Pipe, "Detect numbers, booleans and nulls" and "Nest dotted headers" toggles, Swap, Copy, Export. Ours: no options, needs a Run click, and keeps everything a string ("id": "1"). Fix: add type detection (numbers/booleans/nulls), delimiter choice, reverse JSON→CSV direction, live conversion.
- [ ] **csv-to-sql — OURS BROKEN.** How deep: Jellykit Dialect selector (PostgreSQL etc.), Table name "users", Rows per INSERT 100, CREATE TABLE checkbox, Empty→NULL, live output with typed CREATE TABLE (BIGINT/TEXT/DATE/BOOLEAN) + INSERTs and escaped quotes (O'Hopper). Ours: no SQL at all — Run returned only "Rows: 4, Columns: 3" and the echoed CSV; no CREATE TABLE, INSERT, dialect or table name. Fix: actually emit SQL (CREATE TABLE + INSERT, table name, dialect).
- [ ] **csv-to-tsv — Jellykit deeper.** How deep: both convert correctly (commas → tabs). Jellykit adds Input/Output delimiter, Quoting, Trim cells, Windows line endings, file Open, Copy/Download, live preview and problem/row count. Ours: no options or download; Run-click only. Fix: add delimiter, quoting, trim and line-ending options.
- [ ] **csv-validator — OURS BROKEN.** How deep: Jellykit real validation — "Line 5 · Row has 2 fields, header has 3", Problems pane, Copy problems, Download, delimiter selector, file Open. Ours: no verdict, no problems list, no pass/fail; Run echoed the input unchanged. Fix: validate (per-line problem list with line numbers, pass/fail).
- [ ] **decrypt-file / encrypt-file — OURS BROKEN.** How deep: Jellykit File/Text tabs, Encrypt/Decrypt toggle (page defaults to Encrypt), Password field with show/hide eye, documented format PBKDF2-SHA-256 600,000 iterations, AES-256-GCM, 16-byte salt, 12-byte nonce, authenticated "EVRY" v1 header; Decrypt button activates once a password is entered; encrypt produces a .enc download. Ours: passphrase box + drop zone only — after uploading sample.txt there was no encrypt/decrypt button, action or output anywhere, only file forensics (Size 64 B, Type, Magic bytes, Entropy 4.3741 bits/byte, SHA-256, MD5). Ours better: that file-forensics readout, which Jellykit lacks. Fix: implement real encryption/decryption (PBKDF2 + AES-256-GCM) — currently no crypto at all, yet the pages promise "AES-256" and take a passphrase; this is the most misleading gap. Keep the file-forensics readout.
- [ ] **decrypt-text / encrypt-text — OURS BROKEN.** How deep: Jellykit "Text to encrypt" / "Encrypted text (Base64)" textarea, Password + Confirm password with show-eye, File/Text tabs, Encrypt/Decrypt toggle, PBKDF2/AES-256-GCM, Base64 output. Ours: single textbox and a Run button, no password field; Run echoed the input unchanged — no ciphertext was produced, nothing was decrypted. Fix: implement real text encryption/decryption with password + Base64 output.
- [ ] **duplicate-word-finder — OURS BROKEN.** How deep: Jellykit Words/Phrases toggle, "Ignore common words" checkbox, Min length 3, live COUNT/WORD table (product ×3, everything/fast/locally/runs/teams ×2), "Doubled" banner for "the the", Copy repeated words, Open file. Ours: no repeated-word list, count table, doubled-word detection or options; output was the input echoed unchanged. Ours better: Download .txt, Apply to Input, live stats. Fix: list repeated words with counts and flag doubled words.
- [ ] **cursive-text-generator / dot-case / extract-hashtags — Jellykit deeper.** How deep: cursive — Jellykit 28 styles live as you type, each with its own Copy button, "Style my text / Back to plain text" toggle; ours works, one cursive style. dot-case — both produce dot.case correctly (ours live "zeropdf.runs.627.tools.locally.in.your.browser"); Jellykit shows 13 variants live at once, each with Copy. extract-hashtags — both work (ours extracted #privacy live); Jellykit "2 hashtags found", Mode Clean/Extract, "What to extract" radio (URLs, Emails, Hashtags, Mentions, Numbers, Phone numbers), Unique only toggle, Apply/Copy/Export, Open file. Ours better on all three: Copy Output, Download .txt, Apply to Input, live stats (Jellykit has none). Fix: add Jellykit's variant breadth — 28 cursive styles, 13 case variants in dot-case, extract-type switcher (URLs/emails/mentions/numbers/phone) + Unique only in extract-hashtags.
- [ ] **DEV-2 shared CSV infrastructure.** Currently every CSV tool is paste-only with only Copy Result. Fix: build one shared CSV workspace — file upload, editable table view, row/column/missing/duplicate stats, and Download (CSV/TSV/JSON) — used by all csv-* tools.

### iHatePDF live depth audit — IHATE-4 (2026-12-05, 18 tools, test.pdf 3.2 KB uploaded on every tool that takes a PDF)
Tally: IHATE-DEEPER 14, OURS-BROKEN 2, EQUAL 2, OURS-DEEPER 0, NOT-A-TOOL 0. Every iHatePDF page was a working tool (no landing pages, guides-only pages or 404s). Full results: `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`.
- [ ] **pdf-to-csv — iHatePDF deeper.** How deep: live stats (Tables 0 / Pages 3 / Rows 0 / Merged cells 0), Format Excel (.xlsx)/CSV toggle, Separator Comma/Semicolon/Tab, "One file per table" vs "All tables in one file", toggles "Text outside tables" and "Join tables across pages", Export as CSV, OCR and cross-page table joining. Ours: Run works (800 B CSV, Download button) but has zero options. Fix: add separator choice, sheet layout, numbers-as-values, formatting, freeze header + filter, Tables/Pages/Rows/Merged-cells stats (shared table engine with pdf-to-excel).
- [ ] **pdf-to-epub — iHatePDF deeper.** How deep: output formats EPUB / Kindle EPUB / Markdown / Study Guide (HTML + summaries), Book metadata Title/Author/Language fields, "Advanced metadata" section, "Clean Reading Mode", "AI Enhancement (Transformers.js)", chapter/TOC detection. Ours: no options. Fix: add Kindle EPUB, Markdown and Study Guide outputs, Title/Author/Language metadata, Clean Reading Mode.
- [ ] **pdf-to-excel — iHatePDF deeper.** How deep: same table engine as CSV — stats, Format Excel/CSV, Sheets "One per table / One per page / All on one sheet", toggles "Text outside tables", "Numbers & dates as values", "Formatting", "Freeze header + filter", "Join tables across pages"; border-first detection, merged cells, cell colours, bold/italic, form fields, auto types. Ours: no options. Fix: build the shared table engine (separator choice, sheet layout, numbers-as-values, formatting, freeze header + filter, stats).
- [ ] **pdf-to-handwriting — iHatePDF deeper.** How deep: Fonts Everyday / Neat / Student / Joined-up, "Use my own handwriting" (alphabet capture), Ink "As printed / Blue / Black / Green / Red / Any colour", Layout "Same as PDF / Notebook", live Handwritten/Original preview with page navigation and zoom. Ours does have an Ink Color picker (#1d3575) and a "Ruled Notebook Lines" checkbox — the only tool where ZeroPDF has a real option iHatePDF's flow lacks in that form. Fix: add font choices, own-handwriting capture, layout choice and live preview (keep ZeroPDF's ink-colour picker and ruled-lines toggle).
- [ ] **pdf-to-html — OURS BROKEN.** How deep: iHatePDF 7-stage pipeline (operator-list parsing, per-character text colour, border table detection, multi-column, list/paragraph, super/subscript, dual layout modes), Positioned (pixel-exact) vs Semantic output, multi-column, dark/sepia themes, header/footer removal. BUT iHatePDF failed on test.pdf: "Extraction failed: Cannot read properties of null (reading '0')". Ours: "Run PDF to HTML" produced no download, no status text and no output panel in two observations — a silent failure, unlike CSV/Word/TIFF which show a status line. Both failed on this file; ZeroPDF's failure is silent. Fix: fix the silent Run failure (no output at all on test.pdf); then add Positioned vs Semantic layout modes.
- [ ] **pdf-to-jpg / pdf-to-png — iHatePDF deeper.** How deep: output format JPEG/PNG toggle, "Download as: One ZIP file / Separate images", Pages "All Pages / First Page / Custom", "Advanced Settings" (DPI/quality), up to 600 DPI, quality presets Web/Print/Professional/Archival; PNG adds a "Transparent background" checkbox. Ours: Resolution dropdown (150/200/300 DPI, default 200) but ZIP-only, all pages only, 300 DPI max. Fix: add 600 DPI, JPEG/PNG toggle, ZIP vs separate images, page picker, transparent-background option for PNG. (Note: iHatePDF's breadcrumb on the PNG page wrongly says "PDF to JPG".)
- [ ] **pdf-to-pptx — iHatePDF deeper.** How deep: Page Range From 1 To 3 + "All" (= 3 slides), Conversion Mode "Smart Hybrid" (render + invisible searchable text overlay) / "Fully Editable" (native shapes) / "Visual Only", Slide Format 16:9 Widescreen / 4:3 Standard / A4 Portrait / A4 Landscape. Ours: no options. Fix: add Smart Hybrid / Fully Editable / Visual Only modes, slide format (16:9, 4:3, A4) and page range.
- [ ] **pdf-to-tiff — OURS BROKEN.** How deep: iHatePDF Presets Archive/Document/Fax/Custom, Colour/Grayscale/Black & white, Resolution 150/200/300/400/600 DPI, Compression LZW/Deflate/PackBits/None (plus CCITT G4 for fax), Output "One multi-page TIFF" vs "One TIFF per page (ZIP)", page-range box, live page preview, "Add more PDFs". Ours: only a 150/200/300 DPI dropdown — and its Run output is test_pages_hq.zip (455 KB), a ZIP of page images, NOT a .tif file, so it lacks the named feature entirely. Fix: ship a real multi-page .tif (with colour/grayscale/B&W, 150–600 DPI, LZW/Deflate/CCITT G4); today it returns a ZIP of images, i.e. the named output does not exist.
- [ ] **pdf-to-word — iHatePDF deeper.** How deep: Modes Editable (BEST) / Exact layout / Picture perfect, options "Embed the PDF's fonts", "Extract images", "Rebuild tables", "Headers & footers", "Multi-column layout", "Keep drawings", "OCR scanned pages" + OCR language dropdown (English). Ours: Run works — "Exported editable Word .docx (51.6 KB)", Download test.docx — but with no options. Fix: add the three modes (Editable / Exact layout / Picture perfect) plus font embedding, table rebuild and OCR.
- [ ] **pdf-to-zip — iHatePDF deeper (closest gap of the batch).** How deep: stats (1 file / 3.2 KB / Balanced / ZIP), "Files in archive" list with reorder and "Clear all", Archive Settings: "ZIP file name" textbox (default my-documents.zip), Compression None/Fast/Balanced/Max, "Wrap in a subfolder" toggle, "Create & Download ZIP". Ours: accepts multiple PDFs and bundles them, but with no filename, compression, subfolder or reorder control. Fix: add archive filename, compression levels (None/Fast/Balanced/Max), wrap-in-subfolder, file reorder.
- [ ] **pos-billing — iHatePDF deeper (largest business-logic gap).** How deep: a real till — shop name (renamable "iHatePDF POS"), History and Settings, product catalog with 10 demo products and prices + GST% (e.g. Parle-G Rs 10.00 5%, Pepsi 200 ml Rs 20.00 18%), category filters All/Food/Grocery/Personal Care/Kitchen, search, per-product "Add Item"/Delete, Current Bill with Customer name/Phone/Order ref, payment methods Cash/UPI/Card/Credit/Other, live Subtotal/GST/TOTAL. Ours: a single manual line-item form (Business name, GSTIN, Buyer, Inter-state IGST checkbox, one Description/HSN/Qty/Rate row, +Add Line Item, totals, Download Invoice PDF) — no catalog, payment method, history or settings. Fix: add product catalog with prices/GST%, categories/search, payment methods, customer phone/order ref, History.
- [ ] **pptx-to-pdf — iHatePDF deeper (on stated fidelity depth only).** How deep: fidelity claims — shapes, gradients, tables, images, auto-fit text, clipping, deck's own fonts/layouts/themes; no user options visible pre-upload. Ours: no options, generic converter whose supported-input list is the same generic "DOCX, XLSX, PPTX, Images, Markdown, HTML, EPUB" on several tools. No .pptx file was granted, so post-upload behaviour is unverified on both sides. Fix: add true-fidelity handling (shapes, gradients, tables, images, auto-fit text, deck fonts/layouts/themes) — verify with a real .pptx fixture.
- [ ] **redact-pdf — iHatePDF deeper.** How deep: live rendered page preview (1/3 with page navigation), drag-to-mark areas, "Find & redact" panel: words/phrases one per line, "Also find" chips Email addresses / Phone numbers / Card numbers / Aadhaar numbers / PAN numbers / US SSNs, OCR options "Read scans and images" / "Scanned pages only", "Find and mark" button, "Apply Redactions". Ours has a genuinely useful precise alternative: numeric Page / X% / Y% / Width% / Height% boxes plus a single "Search text to redact" box with "Find Text" (placeholder cites SECRET-12345) and "Apply Redact PDF" — but no visual preview, no pattern detectors, no OCR. Fix: add visual drag-to-mark on a rendered page preview, pattern detectors (email, phone, card, Aadhaar, PAN, SSN) and OCR for scanned pages.
- [ ] **redaction-checker — iHatePDF deeper.** How deep: auto-runs on upload: counts "0 Text under black boxes / 0 Unapplied redaction marks / 1 Saved versions in the file", "Document properties anyone can read" table (Title untitled, Author anonymous, Subject unspecified, Creator anonymous, Producer "ReportLab PDF Library - (opensource)"), explanation of what it checks and its limits. Ours: report is close — "1 revision marker(s) found" and 5 Audit Findings (Title/Author/Subject/Creator/Producer) with severity ratings (Producer = pdf-lib, HIGH) — but it has no text-under-black-box or unapplied-mark counts, i.e. not the core check. Data discrepancy noted: the two tools report different Producer values for the same test.pdf (ReportLab vs pdf-lib); one of them is wrong. Fix: add text-under-black-box and unapplied-redaction-mark counts; reconcile the Producer metadata value.
- [ ] **remove-password — EQUAL.** iHatePDF: RC4 & AES support claimed; on the unprotected test.pdf it detects this and says "This PDF isn't password-protected — It already opens without a password, so there's nothing to remove" with a "Choose another PDF" button. Ours: same core — upload + "Existing PDF Password (if required)" textbox + "Run Remove Password". No protected PDF was granted, so actual unlocking is unverified on both. Fix: detect and report an unprotected file instead of asking for a password.
- [ ] **png-to-pdf — EQUAL (with an unverified-reorder caveat).** iHatePDF: Lossless embed, transparency kept, drag-to-order, page size Fit/A4/Letter (claimed; no PNG file was granted, so post-upload controls could not be verified — test.pdf is not a PNG input for this tool). Ours already has the exact same choice as a pre-upload dropdown: "Page Size: A4 Page (centered) / US Letter (centered) / Fit to Image Dimensions". Fix: verify/add drag-to-reorder for multi-image input.
- [ ] **repair-pdf — iHatePDF deeper (on diagnosis transparency).** How deep: "SCAN & REPAIR PDF" button and an explicit list of what it repairs: broken cross-reference tables, missing trailer dictionaries, corrupt stream object lengths, truncated/incomplete files, invalid/absent %%EOF markers, partially destroyed page trees (5-strategy forensic engine). Ours: claims "multi-strategy rebuild" but shows no strategy list or diagnosis. No corrupted PDF was granted, so actual repair is unverified on both. Fix: show per-file diagnosis and which repair strategy was applied.
- [ ] **IHATE-4 ranked fix order:** PDF to TIFF → PDF to HTML → PDF to Word → PDF to Excel + PDF to CSV (shared table engine) → PDF to PPTX → PDF to JPG/PNG → PDF to EPUB → Redact PDF → POS Billing → PDF to Handwriting → Redaction Checker → PDF to ZIP → Repair PDF → Remove Password → PNG to PDF reorder.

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
