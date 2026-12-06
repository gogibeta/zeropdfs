# Your audit — all 929 ZeroPDF tools, live-tested in the browser

This is the living audit record for https://zeropdfs.pages.dev/. Every tool on the
site was opened and used live in a real browser — not read from the code, not
guessed. Each tool is graded PASS / PARTIAL / FAIL / UNPROVEN with the exact
error text and the downloaded file sizes, so any fix can be re-tested against
the same check. **This file keeps being updated as the fixes land** — see the
update log at the bottom. The fix batches themselves are documented in
`1st-changes.md`, `2nd-changes.md`, `3rd-changes.md`, `4th-changes.md`, `5th-changes.md`, …

## How the audit ran

- **Dec 4, 2026** — first audit, 55 tools live-tested: 25 PASS, 20 PARTIAL, 9 FAIL, 1 duplicate.
- **Dec 5, 2026, 09:26 IST** — last 83 untested tools (Audio & Video 59 + Convert to PDF 24): 46 PASS, 24 PARTIAL, 8 FAIL, 5 UNPROVEN.
- **Dec 5, 2026, 10:31 IST** — scope expanded to ALL tools. The remaining 793 tools were split into 49 waves and live-tested in 7 waves (waves 1–7, 10:32–11:35 IST).
- **Grand total: 929 tools.** 793 in waves 1–7 + 136 tested earlier (2 overlap: images-to-pdf, text-to-speech).
- Grading: PASS = does its named job end-to-end with a working download. PARTIAL = works partly, wrong output, or the named feature is missing. FAIL = named feature absent or errors with no output. UNPROVEN = needs a key, voice, hardware, or a file format no fixture was provided for — not broken.
- Test files: test.pdf (3 pages, contains "SECRET-12345" and test@example.com), Polymers deck (34 pages, 2.75 MB), person.jpg / photo.png / sample.csv / sample.json / sample.md, tone.wav / tone.mp3 / clip.mp4 / anim.gif and the rest of the AV fixtures.

## Totals

| Round | Tools | PASS | PARTIAL | FAIL | UNPROVEN |
|---|---|---|---|---|---|
| Dec 4 audit | 55 | 25 | 20 | 9 | 1 duplicate |
| Dec 5, 83-tool test | 83 | 46 | 24 | 8 | 5 |
| Wave 1 | 134 | 67 | 29 | 36 | 2 |
| Wave 2 | 134 | 56 | 43 | 35 | 0 |
| Wave 3 | 124 | 78 | 21 | 23 | 2 |
| Wave 4 | 100 | 57 | 27 | 13 | 3 |
| Wave 5 | 105 | 64 | 21 | 13 | 7 |
| Wave 6 | 69 | 34 | 15 | 5 | 15 |
| Wave 7 | 127 | 78 | 30 | 11 | 8 |
| **Waves 1–7 total** | **793** | **434** | **186** | **136** | **37** |

## Dec 4 audit — summary (55 tools)

25 PASS, 20 PARTIAL, 9 FAIL, 1 duplicate. Headline defects: missing downloads on 15
tools; the PDF editor (no toolbar, edits lost on page change, Apply returned nothing);
case-converter / unit-converter / yaml-json / remove-background / pdf-to-word failing.
Polymers deck baselines: compress 2.75 → 1.93 MB, redact bloated to 5.91 MB.
These were fixed in batch 1 (`1st-changes.md`).

## Dec 5, 83-tool test — summary (Audio & Video 59 + Convert to PDF 24)

46 PASS, 24 PARTIAL, 8 FAIL, 5 UNPROVEN. FAILs: tiff-to-pdf (TIFF undecodable),
audio-joiner (single-file input), audio-pitch (no pitch control), audio-spectrogram
(no spectrogram), audio-waveform (no waveform), gif-to-mp4, webp-to-gif,
gif-compressor (ffmpeg hangs). Systemic: 10/12 audio + 8/9 video pages are the same
generic engine with only the title changed; Download buttons missing again in the
ffmpeg/MediaRecorder family + epub/cbz; four "to MP3" converters output WAV;
"compress" tools output LARGER files; sample rate misreported as 48000 Hz;
BPM/MP3-to-MIDI show fallback values (120 BPM, Bb Major from a pure tone).
UNPROVEN: audio-to-pdf, screen/voice/webcam recorders, text-to-speech (need
mic/camera/voice the cloud browser lacks). These became batch 4 (`4th-changes.md`) — DONE 2026-12-05 18:06 IST: all 32 AV + 4 C2P tools live-verified PASS (video-compress now a real MP4, 39% smaller).

## What gets fixed (batch 4 onward) — the full fix list

1. **Generic-template reuse** — DEV (one textbox echo template, no encrypt/decrypt, no downloads), DESIGN (4 real widgets reused under wrong names), CALC (generic 3-input template, ignored fields, empty-field-counts-as-0), TEXT (stats-bar template, echo-only tools), IMG (one generic workspace, no tool-specific controls), Business (9 document tools share one GST-invoice engine).
2. **Missing Download buttons** — DEV/DESIGN/CALC families, the ffmpeg/MediaRecorder family, epub/cbz, pdf-to-pdfa.
3. **Wrong output formats** — pdf-to-tiff and pdf-to-webp deliver PNGs; extract-images and pdf-images render pages instead of extracting embedded images (0 of 76); jpg/png/webp-to-avif emit WebP (no AVIF encoder); to-MP3 tools emit WAV (ffmpeg path fails); svg-to-png/webp/jpg reject valid SVG; tiff-to-pdf/jpg/png cannot decode TIFF.
4. **ffmpeg/MediaRecorder hangs** — gif-to-mp4, webp-to-gif, gif-compressor hang forever (image inputs into a `<video>` element with no error/timeout).
5. **"Compress" tools enlarge files** — video-compress 3.8× larger, compress-video-for-discord/email larger, webp-avif-optimizer larger.
6. **Fake/misreported data** — sample rate reported as 48000 Hz everywhere; BPM key estimate is fake (energy-indexed list); BPM/MP3-to-MIDI show fallback values; pdf-fonts/page-dimensions/version/word-counter show only generic counts; pdf-delete-blank has no blank detection; pdf-extract-odd-even is plain extract.
7. **Echo-only tools** — punycode-converter, csv-sql-filter, duplicate-word-finder, paragraph-counter, quote-generator, mermaid-diagram-editor, latex-math-renderer, xml-to-json, json-to-xml, cron parsers, graphql-formatter, openapi-inspector, email-signature-builder, math-evaluator, eta-calculator, yaml-viewer, list-converter.
8. **Wrong maths / missing inputs** — solar-panel ROI (payback 4166.7 years), ev-vs-petrol (no comparison), weighted-average (plain average), pregnancy-calculator (no LMP date), GPA/CGPA empty-field-counts-as-0, unsimplified ratios, quadratic negative coefficients, timezone-meeting-planner strips negative offsets, currency-converter has no selectors, amortization on-page table missing.
9. **Missing named features** — audio-pitch (no pitch control), audio-spectrogram/waveform (never rendered), audio-joiner (single-file input), video-crop (no crop controls), video-frames/thumbnails (single frame only), video-inspector (no codec/fps/bitrate), teleprompter (no play/scroll), subtitle-translator (no translation), qr-scanner + barcode-scanner (no decoder fallback), vcard-qr line breaks, text-favicon (no text input), vignette-effect, video-to-gif, image-crop/effects/filters, pixelate/redact/split controls, edge-detection (no real Sobel), blur/duotone/colorize controls, exif-viewer (no real EXIF), pdf-restrict (no restriction controls), pdf-redact (no redact-all), pdf-to-pdfa (no real PDF/A), pdf-booklet (4-up, not true imposition), flip-pdf rasterization bloat, compress-to-* small-target floor, aes-256-gcm-vault (no decrypt), bcrypt (returns SHA-256, not $2b$), totp-generator (random symbols, not TOTP).
10. **Duplicates / wrong pages** — x-tweet-card-maker serves the X/LinkedIn Post Formatter; pdf-compare = compare-pdfs; page-numbers = headers-footers = pdf-add-date; bates-numbering = pdf-bates; flatten-pdf = pdf-flatten; laptop-mockup = macos-window-frame; png-to-svg = jpg-to-svg = image-to-svg.
11. **UNPROVEN (37)** — need fixtures the cloud browser lacked: .heic/.avif/.ico/.jxl/.psd/.step/.dwg/.dxf/.stl/.dcm/.nii/.gpx/.gbr/.rar/.7z/font files, real certs, stereo WAV, AVIF, mic/camera/WebGPU, a signed PDF, an encrypted PDF for unlock, a bank-statement PDF, a .har file, a second peer for p2p-share.

## Caption / signature overlay (new feature, user order 2026-12-05 10:34 IST)

Every visual-output tool gets an OPTIONAL caption/signature overlay: live preview,
the user drags it to any position themselves (typed caption, typed signature in a
script font, or a hand-drawn signature pad), with size/color/opacity/font controls
and quick-position presets. Normal flow stays exactly as-is — overlay OFF by default,
existing export unchanged. Shared component built: `src/components/CaptionOverlay.tsx`
(CaptionOverlay + CaptionControls + drawCaptionOnCanvas + defaultCaption). Wiring into
each visual tool happens in the fix pass.

## Competitor comparison — live, 2026-12-05 (UI-wise + feature-wise)

Inventory diff (sitemaps, 2026-12-05 11:38 IST): Jellykit 547 tools, shared 546 —
only **scientific-calculator-pro** is missing from ours; we have 383 they don't.
iHatePDF 224 sitemap URLs, shared 91. Sejda 79 paths, shared 22 (rest are language
codes and site pages). Inventory-wise we beat Jellykit; the gap is depth.

### iHatePDF — compared live 11:40–11:44 IST (7 shared tools)
Biggest gaps, ranked: (1) **Split modes** — Custom visual cut points, Every page,
Equal parts, Pick pages, By size, In half, Chapters, By text (ours: one range box);
(2) **PDF-to-Word modes** — Editable (structure recovery), Exact layout, Picture
perfect (ours: zero options); (3) **Visual PDF editor** — in-place editing in native
fonts, Sign/Draw/Insert, per-page rotate/duplicate/delete, Find & Replace; (4) **Chat
with PDF** — multi-turn, multi-PDF up to 10 (ours: one-shot Q&A; same Gemini BYOK key
both sides); (5) **OCR depth** — 20 languages + auto-detect + page ranges (ours: 10,
no auto-detect/range); (6) Merge-page editing (visual organise + crop Fit/Fill);
(7) Compress guidance (tiers, presets, multi-file batch). Where we are deeper:
Merge mechanics (duplex interleave, reverse, ranges, blank pages, metadata strip)
and Compress manual controls (quality, scale, grayscale).
**Correction:** the 8 "missing" iHatePDF URLs from the sitemap diff
(batch-ocr-pdf-files, batch-process-pdf-files, password-protect-multiple-pdf-files,
split-multiple-pdfs-at-once, watermark-multiple-pdfs, fix-blurry-pdf,
merge-front-and-back-scans, compress-pdf-for-government-portal) are ALL 404 — they
do not exist on iHatePDF. Multi-file protect/watermark/split and fix-blurry-pdf are
new-feature ideas for both sites, not gaps; front-and-back merge and gov-portal
compress are already covered on both sides.

### Jellykit — compared live 11:40–11:46 IST (10 shared tools)
Jellykit deeper in 8/10; ours wins remove-background outright; batch-images
roughly tied. (1) **Photo editor** — Jellykit: tool rail, crop/rotate/perspective
with aspect presets, 13 Adjust sliders, Filters, shapes, brush/eraser, frame &
border, layers, image layers, zoom 25–200%. Ours: 10 sliders, histogram, hue shift,
no shapes/layers/perspective. (2) **Audio inspector** — Jellykit: waveform + player
+ PNG download + stat cards (44.1 kHz, bitrate, Peak/RMS dBFS). Ours: no waveform
or stats, only "Loaded (5s, 48000 Hz)"; ours alone edits (trim/speed/gain/fade).
(3) **Batch images** — tied; Jellykit adds resize modes + filename suffix, ours
adds rotate/flip. (4) **Markdown editor** — Jellykit: layout switch, HTML + .md
export, Open file, word count, autosave, GFM. Ours: fixed split, Copy HTML only.
(5) **Regex tester** — Jellykit: flags, Replace, Matches panel with capture groups,
16-pattern library, cheatsheet (its own default pattern timed out). Ours: two
textboxes. (6) **Timestamp converter** — Jellykit: unit selector, live clock,
copyable outputs, Time Zones panel. Ours is a date-difference calculator, not a
timestamp converter. (7) **PDF editor** — Jellykit: full menus, Pen/Highlighter/
Eraser, shapes, Comment/Link/Redact, signature, Pages panel, per-page Properties,
Export PDF — but test.pdf hung at "Opening…" ~30%; ours accepted it immediately
with only Select/Add text/Rectangle/Highlight/Whiteout + click-to-rewrite. (8)
**Remove background** — OURS CLEARLY DEEPER: AI person + AI general cutout vs
Jellykit's solid-colour-only (it ate parts of the face on person.jpg). (9) **QR
generator** — Jellykit: types, error correction, colours, quiet zone, size, round
dots, SVG+PNG. Ours: one textbox + Generate. (10) **Password generator** —
Jellykit: 4 modes, strength/entropy meter, batch of 5, Copy all. Ours: length +
4 checkboxes. **Scientific Calculator Pro** (Jellykit-only): full keypad,
DEG/RAD/GRAD, trig + hyperbolic, logs, powers/roots, factorial/Gamma, nCr/nPr,
constants + physical constants, memory, History panel. Spot-checks: audio-trimmer
exists (draggable waveform selection); batch-image-processor 404s (lives at
batch-images); image-upscaler 404s and is absent from Jellykit's homepage — does
not exist there.

### Jellykit live depth audit — CALC-1 (2026-12-05 12:04–12:08 IST, 20 tools, all tested live on both sites)
Tally: **Jellykit deeper 11, ours deeper 1, equal 3, ours broken 5.** Hand-verified numbers: age 27y 6m 20d, BMI 22.86, compound $16,105.10, CAGR 14.87%, break-even 2,000 units.
**Ours broken (5):** ascii-converter, binary-converter, code-point-converter (all echo the input unchanged), countdown-timer (no way to set a target or duration), csv-delimiter-converter (no delimiter selector, echoes input).
**Jellykit deeper (11):** age (weekday of birth, next birthday + turns N, Copy buttons), area-converter (full unit converter, 10 units, Swap, all-units table), bill-generator (live preview, bill no./date, currency, paper, discount, Print/PDF — ours better for India: GSTIN/HSN/IGST), bmi (healthy-weight range, lb/in toggle), break-even (contribution margin, formula), bytes-converter (10 units, Swap, all-units table), cagr (total growth, gained, time-to-double, formula), calorie (sex + 5 activity levels, BMR/TDEE/loss/gain targets), case-converter (all 14 cases at once + Copy each), chmod (9 checkboxes, special bits, presets, symbolic input, umask, command builder), compound-interest (monthly contribution, compounding frequency, growth chart, year-by-year table).
**Ours deeper (1):** average-calculator (median + std dev; Jellykit mean/sum/count only). **Equal (3):** commission, cpc, cpm (Jellykit adds formula + Copy; ours has unused fields).
**Systemic:** our calculator pages share one generic Primary/Rate/Term template with unused fields and absurd defaults (calorie 10,000 kg, CAGR ending 10, CPM 10 impressions). Jellykit's edge is per-tool UI — each calculator its own component with its own fields, a visible formula, and a Copy button on every result. Our edges: average median/std dev, bill GST fields, case stats/download, faster loading (Jellykit shows a "Loading tool…" spinner), 2-decimal BMI. Full per-tool detail in full-fix-list.md (Competitor gaps → CALC-1) and `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`.

### Jellykit live depth audit — IMAGE-1 (2026-12-05 12:04–12:11 IST, 20 tools, tested live with photo.jpg/photo.png 800x600)
Tally: **Jellykit deeper 11, ours broken 9, equal 0, ours deeper 0.** Dominant finding: most of our image pages are the SAME generic converter template (format, width/height, quality, rotate/flip) regardless of the tool name — the named feature is often absent entirely.
**Ours broken (9):** background-generator (generates no background), batch-crop (no crop control), blur-image, emboss-image, colorize-image (no effect of any kind — Jellykit has one 21-effect editor), circle-crop (no circle mask), color-blindness-simulator (ours is a CSS gradient generator — no simulation), color-tools (same gradient generator — no color picker), favicon-generator (no .ico, sizes, manifest or snippet).
**Jellykit deeper (11):** add-text-to-image (styles, 9 positions, draggable text, typeface, outline), avif-to-jpg/png (format choice, transparency background, Resize, suffix), barcode-generator + ean-barcode (format tabs, bar controls, SVG, EAN check-digit), batch-images/batch-resize (format incl. "Same", resize modes, suffix), bmp-to-png, code-to-image (syntax highlighting, window chrome, themes, 2x export), color-extractor (real palette on ours too, but no % share, count slider, HEX/RGB/HSL toggle, pixel sampler), gradient-generator (3 stops, radial/conic, presets, PNG export).
**Our strengths (verified):** the conversion engine works (correct previews/downloads), per-result previews with dimensions/sizes, color-extractor palette and both barcode generators render correctly. **Limitations:** true AVIF and BMP decoding untested on either site (no native fixtures). Full per-tool detail in full-fix-list.md (Competitor gaps → IMAGE-1) and `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`.

### iHatePDF live depth audit — IHATE-1 (2026-12-05 12:04–12:12 IST, 18 tools, test.pdf uploaded on both sides)
Tally: **iHatePDF deeper 15, ours broken 2, not-a-tool 1, equal 0, ours deeper 0.**
**Ours broken (2):** audio-to-pdf (iHatePDF has on-device Whisper with model/language choice, mic recording, 8 formats, timestamped transcript; ours is a text-to-PDF shell with no audio at all), collab-whiteboard (iHatePDF has Create/Join sessions, live sync, chat, 9 tools, Undo/Redo, Grid, peer count; ours is a solo pen-only canvas — collaboration entirely absent).
**iHatePDF deeper (15):** add-watermark (live preview, presets, Pattern, angle presets, opacity, tile spacing, font size), alternate-mix-pdf (A/B labels, per-file Reverse, reorder, live order preview), auto-redact-pii (12 detector toggles, risk score, per-match review, Before/After preview — but its scan failed twice "PDF.js not loaded", possibly transient; ours has no options yet actually worked and redacted 3 emails), bates-numbering (multi-file Production Set, range preview, Suffix, 6 positions, size/margin/colour, white-plate, skip-first, live preview), bmp-to-pdf (margins, drag reorder, multi-image), chat-with-pdf (multi-turn, up to 10 PDFs, Remember-key; both need a Gemini key), compare-pdfs (side-by-side viewer, sync scroll, Ignore case/punctuation, change filters, word counts, AI meaning check), compress-pdf + the 7 size-target pages (Light/Medium/Heavy, target presets, 6-step ladder stopping at first result under target, "smallest possible" flag, output verification, batch ZIP, Preview quality; ours close with manual sliders — iHatePDF 3→2 KB, ours 3.2→2.3 KB).
**Not-a-tool (1):** adobe-acrobat-alternative (iHatePDF URL = Dashboard; ours is the better page). **Caveats:** test.pdf is only 3.2 KB vector text (below every target — plumbing proven, not real shrink-to-target); no audio/BMP file; no Gemini key. Full per-tool detail in full-fix-list.md (Competitor gaps → IHATE-1).

### iHatePDF live depth audit — IHATE-3 (2026-12-05 12:08–12:12 IST, 18 tools, test.pdf uploaded on both sides)
Tally: **iHatePDF deeper 13, ours deeper 3, equal 1, not-a-tool 1, ours broken 0.** No tool on our side broken or erroring.
**iHatePDF deeper (13):** gst-invoice (5-tab builder, logo, full addresses, PAN from GSTIN, Save Template, Preview, Print, compliance checklist), handwriting-to-pdf (3 output modes, page size, output font/size), headers-footers (live preview, Left/Center/Right fields, Style tab, {time}/{filename} tokens), html-to-pdf (Live Preview, page size, orientation, quality up to 288 DPI), images-to-pdf (HEIC/TIFF/SVG/GIF/BMP, drag reorder, 100 files), invert-pdf (live Before/After preview), latex-resume (6 visual templates, .tex import, section reorder), markdown-to-pdf (Live Preview, LaTeX math, TOC, numbered headings, typeface), multiple-pages-per-sheet (paper, orientation, fill order, margin/gap, border toggle, live preview), p2p-share (QR, group share, chat, accept/reject, SHA-256 verify, E2E AES-256-GCM), page-numbers (formats, 6-position picker, start-at, font size/colour/weight, skip-cover, preview), pdf-size-analyzer (byte-for-byte breakdown, heaviest pages, largest images), pdf-to-audio (neural Kokoro-82M, 5 voices, MP3 128 kbps or WAV, auto-OCR of scans).
**Ours deeper (3):** jfif-to-pdf, merge-pdf (ours has duplex interleave, Reverse 2nd File, per-file ranges, custom filename, blank pages, strip metadata — only missing a Page size & crop panel), ocr-pdf (10 languages, Page Layout, Smart scan, Binarize, Smart OCR). **Equal (1):** organize-pages (function matches; ours lacks thumbnails). **Not-a-tool (1):** ilovepdf-alternative. Full per-tool detail in full-fix-list.md (Competitor gaps → IHATE-3).

### Jellykit live depth audit — DEV-1 (2026-12-05 12:04–12:12 IST, 20 tools, sample.csv/sample.txt tested live)
Tally: **ours broken 11, Jellykit deeper 9, equal 0, ours deeper 0.**
**Ours broken (11):** amount-in-words (ours is a simple-interest calculator — no words at all), base32-encoder (echoes input), cron-helper (echoes input — no explanation or next runs), css-blob-generator, css-button-generator, css-noise-generator, css-pattern-generator, css-playground (all five show the same generic gradient-card template instead of the real tool), css-formatter, css-minifier (no formatted/minified output is ever displayed), csv-chart (outputs "Rows: 3, Columns: 3" and echoes the CSV — no chart).
**Jellykit deeper (9):** base64 + base64-decode (Decode toggle, URL-safe, File tab, live update, counts), bold-text-generator + bubble-text (28 styles each with copy + decode-back; ours has one style), camel-case + constant-case (13 variants at once; ours one), character-counter (chars w/o spaces, bytes, unique words, speaking time, avg lengths, longest word, reading-speed slider, most-frequent-words), css-shadow (layers, Offset X, Spread, Opacity, Color, Inset, presets), csv-analyzer (per-column types/stats, histogram, cleaning, find & replace, export).
**Cross-cutting:** one gradient-card template on 6 CSS pages; one textbox template on 8 tools; every How-to promises file drop/select but no file input exists on any text, CSS or CSV page. Our advantage: live stats bar + Copy/Download .txt + "Apply to Input". Full per-tool detail in full-fix-list.md (Competitor gaps → DEV-1).

### iHatePDF live depth audit — IHATE-2 (2026-12-05 12:04–12:14 IST, 18 tools, test.pdf uploaded wherever the tool takes a PDF)
Tally: **iHatePDF deeper 17, ours broken 1, equal 0, ours deeper 0.**
**Ours broken (1):** extract-images — iHatePDF correctly reports "No embedded images in this PDF"; ours renders all 3 pages to JPG at 200 DPI and downloads a 292.2 KB ZIP — that is PDF-to-JPG, not embedded-image extraction.
**iHatePDF deeper (17):** create-pdf (rich-text editor: 7 fonts, sizes, headings, lists, links, images, page breaks, word count; ours plain textarea), crop-resize-pdf (live drag-crop preview, 4 margin sliders, per-page, A3/A5/Tabloid), csv-to-pdf (styling panel + table preview + bulk mode), delete-pdf-pages (thumbnails, find-by-text, Even/Odd/blank selection; ours default range "1–3" would delete every page — dangerous default), ebook-to-pdf (MOBI/AZW3/FB2), edit-pdf-metadata (Creator, Producer, Created/Modified dates, per-field clear, Revert), edit-pdf-text (in-place click-to-edit, thumbnails, Sign/Draw/Insert, zoom, Redo), encrypt-pdf (Confirm Password, strength meter, show/hide), excel-to-pdf ("v5.0 True Fidelity" charts/images/header rows), extract-pdf-pages (thumbnails, Even/Odd, One-PDF-per-page ZIP, pick-order; ours subtitle promises the ZIP but has no control), extract-text (OCR mode + image inputs; ours better on paragraph line breaks), fill-pdf-form (checkbox/dropdown/radio/date-picker/signature, draft saving), fingerprint-pdf (Integrity Certificate, per-hash Copy, Compare + Verify Hash tabs), flatten-pdf (4 modes), flip-pdf (6 KB vector vs ours 185.5 KB rasterized — ours rasterizes), gif-to-pdf (drag-to-reorder), gst-filing-prep (4-step workflow, SCN 4×5 MB vs Appeal 5×5 MB, split map, size estimate, upload checklist — largest workflow gap).
**Cross-cutting:** dangerous "1–3" defaults, subtitles promising features with no control (Metadata "Creator", Extract Pages "separate ZIP"), rasterization bloat, no progress state on slow Runs. Full per-tool detail in full-fix-list.md (Competitor gaps → IHATE-2).

### Jellykit live depth audit — CALC-2 (2026-12-05 12:08–12:14 IST, 20 tools, all tested live on both sites)
Tally: **equal 1, Jellykit deeper 12, ours broken 7, ours deeper 0.** Hand-verified: CTR 2.00% both; date diff 100 days / 70 business days both; EMI 100,000 at 10% 5y = 2,124.70/mo (ours, hand-checked); 20! exact both; fuel 22.75 L exact vs 22.76 ours (float32).
**Ours broken (7):** curl-converter (echoes cURL; Jellykit is a real request builder with code output in 7 languages), dpi-calculator (no DPI input at all), duration-calculator (generic widget, no time units), fraction-calculator (generic widget, no fractions), grid-calculator (aspect-ratio widget, no grid snapping), ip-converter (echoes "8.8.8.8"), ipv6-calculator (echoes input; default is an IPv4 CIDR).
**Jellykit deeper (12):** date-difference (hours, "3m 10d" breakdown, add/subtract mode), discount (stacked discounts, effective-discount card), electricity-cost (yearly cost, monthly kWh, formula), emi (amortization schedule + CSV, extra payment, principal/interest chart — highest-value addition), exponent (nth root), factorial (exact big-integer, digit count, scientific notation — ours silently caps at 170!), freelance-rate (tax, costs, take-home gross-up — ours understates 52.17 vs 74.78/hr), fuel-cost (units selector, return trip, split), inflation (total-% increase), invoice-generator + invoice-hours (live preview, dates, 16 currencies, discount/shipping, adjustable tax; ours keeps the GSTIN/HSN/IGST advantage), length-converter (13 units, Swap, all-units table).
**Equal (1):** ctr-calculator. **Cross-cutting:** Jellykit has per-result Copy + formulas everywhere; ours repeats the generic Primary/Rate/Term widget and the textbox-echo widget, with 10,000/10/5 defaults everywhere. Full per-tool detail in full-fix-list.md (Competitor gaps → CALC-2).

### Jellykit live depth audit — DEV-2 (2026-12-05 12:08–12:14 IST, 20 tools, sample.csv/sample.json/sample.txt tested live)
Tally: **ours broken 13, Jellykit deeper 7, equal 0, ours deeper 0.**
**Ours broken (13):** csv-formatter, csv-merge-columns, csv-missing, csv-sort-filter, csv-split-column, csv-studio (all echo the CSV unchanged — no format/merge/missing/sort/split/studio at all), csv-to-sql (no SQL at all — returns "Rows: 4, Columns: 3" + echoed CSV), csv-validator (no verdict/problems/pass-fail), decrypt-file + encrypt-file (no encrypt/decrypt button or output — only a file-forensics readout), decrypt-text + encrypt-text (no password field — Run echoes plaintext unchanged), duplicate-word-finder (echoes input — no repeated-word list).
**Jellykit deeper (7):** csv-cleaner + csv-duplicates (full studio workspace — Jellykit's 6 csv-* tools are one shared studio), csv-to-json (type detection, direction toggle, delimiter), csv-to-tsv (delimiter, quoting, trim, line endings), cursive-text-generator (28 styles), dot-case (13 variants at once), extract-hashtags (extract-type switcher + Unique only). Our advantages: Download .txt, Apply to Input, live stats on text tools, file-forensics readout on crypto pages. **Most misleading gap:** the crypto pages promise "AES-256" and take a passphrase but do no crypto at all. Full per-tool detail in full-fix-list.md (Competitor gaps → DEV-2).

### iHatePDF live depth audit — IHATE-4 (2026-12-05 12:08–12:15 IST, 18 tools, test.pdf uploaded on every tool that takes a PDF)
Tally: **iHatePDF deeper 14, ours broken 2, equal 2, ours deeper 0, not-a-tool 0.** Every iHatePDF page was a working tool.
**Ours broken (2):** pdf-to-html (Run produces no download, no status text, no output panel — silent failure; iHatePDF also failed on test.pdf but with an error message), pdf-to-tiff (Run returns a ZIP of page images, NOT a .tif file — the named output does not exist).
**iHatePDF deeper (14):** pdf-to-csv + pdf-to-excel (shared table engine: stats, separator, sheet layout, freeze header), pdf-to-epub (Kindle EPUB, Markdown, Study Guide, metadata), pdf-to-handwriting (4 fonts, own-handwriting capture, layout, live preview), pdf-to-jpg/png (600 DPI, JPEG/PNG toggle, ZIP vs separate, page picker, transparent background), pdf-to-pptx (Smart Hybrid / Fully Editable / Visual Only, slide format, page range), pdf-to-word (3 modes + font embedding, table rebuild, OCR), pdf-to-zip (filename, compression, subfolder, reorder), pos-billing (real till: catalog, prices/GST%, payment methods, History — largest business-logic gap), pptx-to-pdf (fidelity claims), redact-pdf (live drag-to-mark preview, pattern detectors, OCR), redaction-checker (text-under-black-box + unapplied-mark counts; Producer metadata discrepancy: ReportLab vs pdf-lib — one is wrong), repair-pdf (diagnosis transparency).
**Equal (2):** png-to-pdf, remove-password. Full per-tool detail in full-fix-list.md (Competitor gaps → IHATE-4).

### Jellykit live depth audit — PDF-1 (2026-12-05 12:04–12:17 IST, 20 tools, test.pdf + doc.docx tested live)
Tally: **Jellykit deeper 14, ours deeper 3, equal 1, ours broken 2.**
**Ours broken (2):** pdf-delete-blank (no blank detection at all — default range "1-3" errored "No pages left after selection", range "2" silently deleted a text page; a 3-page document with zero blank pages should come back unchanged), pdf-extract-odd-even (no Odd/Even control — just a Page range box; running it returned the whole file).
**Ours deeper (3):** docx-to-pdf (Jellykit only previews and tells the user to Print-to-PDF; ours produces a real doc.pdf), pdf-flatten (ours merges annotations AND form fields + raster option; Jellykit only flattens AcroForm fields), pdf-merge (ours has Page Size, duplex interleave, Reverse 2nd File, output filename, blank separator, strip metadata — Jellykit has none of those).
**Equal (1):** pdf-compress (Jellykit has a lossless "Optimize structure" mode; ours has target-KB solver, quality/render-scale sliders, grayscale — both 3.2 → 2.3 KB).
**Jellykit deeper (14):** pdf-annotate + pdf-editor (13/19 tools, menus, crop, redact, signature, header/footer, metadata — ours is the same 5-tool page on both slugs; our only edge is in-place text-run editing), pdf-attachments/pdf-fonts/pdf-inspector (real structure inspector with font table and a metadata editor; ours only shows generic counts and never names anything), pdf-bates + pdf-header-footer (6 positions, tokens, page selector, start number, date picker, fonts, size, margin, colour, live preview), pdf-booklet (true saddle-stitch imposition; ours is reading-order N-up), pdf-compare (visual Side/Overlay/Blink/Diff views; ours has text diff + redline export only, and the first Run click gave no feedback), pdf-duplicate (per-page picking, copy count), pdf-extract (visual thumbnails, Pick/Remove/Ranges/Each/Every-N modes), pdf-interleave (Reverse checked by default, Swap button, preview), pdf-margins (adds margins per side; ours only crops/resizes), pdf-n-up (paper, orientation, margin, gap, order, border, preview).
**Cross-cutting:** Jellykit also reuses shared shells (attachments/fonts = one inspector; extract/odd-even/delete-blank = one Split tool; inspector slug = Metadata editor). Ours duplicates pdf-editor/pdf-annotate identically and shares one generic stats template across Attachments/Fonts/Inspector. Full per-tool detail in full-fix-list.md (Competitor gaps → PDF-1).

### Jellykit live depth audit — IMAGE-2 (2026-12-05 12:08–12:18 IST, 20 tools, photo.jpg/photo.png 800x600 tested live)
Tally: **Jellykit deeper 9, ours broken 11, equal 0, ours deeper 0.**
**Ours broken (11):** image-border (no border width/colour/padding/radius/shadow), image-color-blindness (no simulations or palette table — preview looked unchanged), image-crop (no crop area/handles/aspect ratio — Width/Height only resizes), image-dimensions + image-metadata (no dimensions, megapixels, aspect ratio, EXIF or strip-metadata action at all), image-effects (no effect selector — Run returned the original un-effected), image-filters (no filter preset of any kind), image-palette (extracts no colours at all), image-pixelate + image-redact (no area selection or blur/pixelate mode — neither can hide anything), image-split (no grid/columns/rows — outputs one unsplit file).
**Jellykit deeper (9):** grayscale-image (21-effect panel + Strength), image-combine (Stacked, Gap, Align, reorder), image-compare (Slider/Side-by-side/Difference, changed-pixels 63.58%), image-compress + image-optimizer (live Savings %, AVIF/Same formats, Max-dimension presets — ours compresses harder by default, 18.0→6.3 KB), image-convert (batch, AVIF, suffix), image-flip (works; no Flip Vertical), image-resize (works exactly; no Percent mode, aspect lock, presets), image-rotate (works; no Straighten/Perspective).
**Overall pattern:** one identical generic panel on almost every ZeroPDF image page — useful (resize/rotate/flip/quality/format, often stronger default compression than Jellykit), but 11 of 20 pages have NO tool-specific control and several just re-encode the file. Jellykit has a dedicated live editor per tool. Full per-tool detail in full-fix-list.md (Competitor gaps → IMAGE-2).

### Jellykit live depth audit — MISC-1 (2026-12-05 12:16–12:21 IST, 20 tools, typed inputs, no files)
Tally: **Jellykit deeper 11, ours deeper 3, ours broken 6, equal 0.**
**Ours broken (6):** add-days (date-difference calculator only — does not add/subtract days despite its name), app-icon-generator (single-image convert/resize only — no icon sizes, ZIP or letter/emoji mode), axios-generator (echoes the whole input as the URL, producing invalid code), browser-mockup (generic image studio — no browser frame at all), caption-formatter (echoes input verbatim), cidr-splitter (echoes input — no splitting), conventional-commit (echoes input verbatim).
**Ours deeper (3):** batch-compress, batch-convert, batch-rotate (upfront format/quality/resize/rotate/flip controls Jellykit lacks pre-upload; Jellykit post-upload depth unverified without files).
**Jellykit deeper (11):** add-caption (font/size/position/color), ascii-table (all 128 entries incl. control chars, dec/hex/oct/bin/HTML, search, filters, Copy), aspect-ratio (8 presets, swap, lock, CSS copy, preview), batch-rename (pattern + numbering + live preview; ours has zero rename controls), binaural-beats (presets, volume, waveform, Save WAV — ours core playback works), border-radius (per-corner radii, 2 shadow layers, presets), browser-info (battery, GPU, storage, connection, 16 feature checks, Copy report), clamp-generator (min/max/viewport inputs, derived vw term — ours has a fixed 2.5vw), contact-sheet (captioned grid; ours is the generic image studio again), contrast-checker (AA/AAA normal/large/UI table, closest colors — ours core ratio correct, closest to parity).
**Caveat:** file-only tools judged on pre-upload controls + stated post-upload behaviour; Jellykit's post-upload depth was not exercised. Full per-tool detail in full-fix-list.md (Competitor gaps → MISC-1).

### Jellykit live depth audit — PDF-2 (2026-12-05 12:11–12:21 IST, 20 tools, test.pdf + deck.pptx tested live)
Tally: **Jellykit deeper 13, ours broken 3, ours deeper 2, equal 2.**
**Ours broken (3):** pdf-presentation (exact clone of the Organizer reorder UI — no slideshow, fullscreen or keyboard navigation), pdf-version (never shows the version number — the tool is named "PDF Version"), pdf-viewer (never renders the document — another copy of the Organizer page-cards).
**Ours deeper (2):** pdf-sign (real X.509 cryptographic digital signature — RSA-2048 auto-generated locally or own .p12/.pfx — Jellykit's own dialog admits theirs is not cryptographic), pptx-to-pdf (Jellykit only tells the user to Print-to-PDF; ours produces a real deck.pdf).
**Equal (2):** pdf-size-analyzer, pdf-studio (ours: one-click compress→watermark→page-numbers→flatten pipeline; Jellykit: full visual workspace — complementary concepts).
**Jellykit deeper (13):** pdf-organizer/reorder/reverse/rotate (rendered thumbnails, drag reorder, duplicate, extract, blank page, undo, multi-file — ours is text-only page-cards; our rotate typed range + angle dropdown is genuinely better), pdf-protect (Confirm, AES-256/128 toggle, restrict checkbox), pdf-redact (visual drag-on-page, export DPI, flatten-every-page), pdf-remove-metadata (shows the 5 fields found before stripping), pdf-restrict (8 permission checkboxes, Owner password, AES choice — ours shares Protect's single-password UI despite promising to block printing/copying/editing), pdf-screenshot (zoom, page selector, search, drag-a-rectangle region capture), pdf-split (Pick/Remove/Ranges/Each/Every modes, click-to-pick, Odd/Even shortcuts), pdf-structure (version, objects, page sizes, JavaScript, Tagged, Fast web view, form fields, per-font/image tables), pdf-unlock (detects "not encrypted" state), pdf-watermark (preset chips, page range, size slider, live preview).
**Cross-cutting:** Size Analyzer, Structure and Version all return the same three stats + the same recommendation sentence; Organizer, Presentation, Reorder and Viewer share the same page-card UI; Protect and Restrict share the same single-password UI. Jellykit reuses one workspace/inspector too — but the shared surface actually serves the named function in each case. Full per-tool detail in full-fix-list.md (Competitor gaps → PDF-2).

### Jellykit live depth audit — CALC-3 (2026-12-05 12:16–12:26 IST, 20 tools, typed inputs + test.pdf on pdf-* tools, tested live)
Tally: **Jellykit deeper 15, ours broken 5, equal 0, ours deeper 0** — the worst calculator batch yet.
**Ours broken (5):** logarithm-calculator (ignores the base — log₂(1000) should be 9.965784, ours shows only log₁₀ = 3), octal-converter (echoes input — no conversion at all), pdf-page-dimensions (shows NO dimensions at all — same generic file-size stats as the counter), percentile-calculator (computes NO percentile — no percentile input), ratio-calculator (headline function fails: 12:18 → "Simplified Ratio: 12:18", correct answer 2:3).
**Jellykit deeper (15):** loan/mortgage (amortisation table + CSV, extra payment, Years/Months toggle — ours: 3 fields, one line; both correct: EMI $599.55, mortgage $1,896.20), markup (forward direction only — ours works backwards only, default shows −$9,990 profit), modulo (quotient, mod-vs-remainder, sign explanation; ours drops the minus sign on −17), number-base (from-base, bases 2–36, Roman/words modes), pace (pace/mile, mph, race projections; ours default is 10,000 km in 10:05 → 59,504 km/h), pdf-add-date + pdf-page-numbers (6-position stamper, date picker, format presets, live preview), pdf-delete-pages (rendered thumbnails with rotate/reorder/extract; ours typed range only, default "1–3" would delete the whole file), pdf-page-counter (real metadata — version, objects, encryption, fonts), percentage + percentage-change (six tools in one; ours one line), pomodoro (full focus/break cycle; ours fixed 25:00 countdown only), proforma-invoice (live preview, invoice no./dates, currency, discount, print — ours only unique strength is India GST), proportion (solves any blank of A:B = C:D; ours "Simplified Ratio" also unsimplified).
**Cross-cutting:** every ZeroPDF calculator is the same thin generic shell — mislabelled Primary/Rate/Term inputs, one line of output, no copy/download buttons despite the How-to promising them, third input ignored. Jellykit has named controls and per-result copy on every tool. Full per-tool detail in full-fix-list.md (Competitor gaps → CALC-3).

### Jellykit live depth audit — DEV-3 (2026-12-05 12:16–12:28 IST, 20 tools, sample.txt/json/csv + hand-typed inputs, tested live)
Tally: **Jellykit deeper 15, ours deeper 1, ours broken 4, equal 0.**
**Ours broken (4):** html-decode (echoes input — nothing decoded), html-formatter (echoes minified input byte-identical — no indentation added), html-playground (no rendered preview at all — echoes input HTML into an output box), json-flatten (flattens scalars but leaves arrays nested — the canonical book-store example fails).
**Ours deeper (1):** fancy-to-plain-text (narrow — ours adds Download .txt, Apply to Input, stats; Jellykit's how-to mentions download but shows no button).
**Jellykit deeper (15):** fancy-text-generator + italic-text-generator (28 live styles vs our 1), file-hash + hash-generator (SHA-256/384/512/1, Hex/Base64, HMAC, verify, per-hash copy), hashtag-formatter (case modes, max length, sort, dedupe — ours hashtags "in", "your", "or" and mangles URLs), hex-decoder + hex-encoder (format, direction toggle, separator, uppercase, file open), html-entities (Encode/Decode toggle, escape-quotes, non-ASCII option), html-minifier (116 → 70 bytes −40%, fully collapsed, comment removed; ours leaves spaces between tags), html-to-markdown (lists, tables, fenced code blocks — ours mangles lists into "OneTwo"), html-to-pdf (live rendered preview, page size; ours text-only 986 B, content unverified), json-diff (semantic per-key diff, side-by-side/unified, swap, export patch), json-escape (8 operations incl. JSONPath, TypeScript), json-formatter (Tree/Table/Schema/YAML/CSV views), json-minifier (live byte-savings display).
**Cross-cutting:** add download buttons where Jellykit has them and ours doesn't (json-formatter, json-minifier, hex, hash). Our Download .txt / Apply to Input / stats-bar pattern on text tools is a strength worth keeping and extending everywhere. Full per-tool detail in full-fix-list.md (Competitor gaps → DEV-3).

### Jellykit live depth audit — MEDIA-1 (2026-12-05 12:16–12:28 IST, 20 tools, tone.wav/tone.mp3/clip.mp4/anim.gif tested live)
Tally: **Jellykit deeper 10, ours broken 10, equal 0, ours deeper 0.**
**Ours broken (10):** audio-inspector (no metadata panel at all — only "Loaded tone.mp3 (5s, 48000 Hz, 1ch)"), audio-joiner (single-file input only — cannot join anything), audio-pitch (no pitch control whatsoever), audio-spectrogram (no spectrogram of any kind), audio-tempo (only the speed slider — nothing keeps pitch), audio-waveform (no waveform image or PNG at all), gif-frames (converts GIF to a single still — no frames extracted), gif-maker + gif-maker-media (format dropdown is WebP/JPEG/PNG only — no GIF output; Run produced a still WebP), reverse-audio (no reverse option anywhere — exports forwards).
**Jellykit deeper (10):** audio-converter (sample-rate + bit-depth selectors, A-B play, waveform; both WAV-only), audio-fade (draggable waveform selection, dB volume), audio-speed (1.25× default, A-B play), audio-trimmer (draggable waveform, numeric Start/End — ours trim works, verified 2.00s/187.5 KB), audio-volume (dB scale + waveform), extract-audio (waveform, trim, preserves source rate 32.0 kHz), gif-to-png (identical 11.4 KB PNG output — marginal, Jellykit adds batch + ZIP), mute-video (crop presets, flip, quality presets, frame-rate, MP4 — ours mute-checked-by-default is the better default), normalize-audio (adjustable target peak −1 dBFS — ours checkbox is off by default so a plain export is a no-op), video-compress (quality/bitrate presets — ours at defaults exported 221.9 KB WebM from an 80.3 KB MP4, 2.8× larger).
**Structural finding:** most ZeroPDF audio tools are the same generic editor (Trim/Speed/Gain/Fade/Normalize) under different titles, and all four GIF tools are the same image-studio template. Both sides output WAV only for audio; Jellykit resamples to 44.1 kHz, ours preserves 48 kHz. Full per-tool detail in full-fix-list.md (Competitor gaps → MEDIA-1).

### iHatePDF live depth audit — IHATE-5 (2026-12-05 12:16–12:30 IST, 18 tools, test.pdf tested live)
Tally: **iHatePDF deeper 14, equal 2, ours deeper 1, not-a-tool 1, ours broken 0.**
**Ours deeper (1):** thumbmark-generator (narrow — ours exposes ink color + tolerance upfront with clear errors; iHate shows no options pre-photo).
**Equal (2):** sign-pdf (complementary — iHate wins drag-anywhere placement; ours wins the verifiable RSA-2048 X.509 cryptographic signature), svg-to-pdf (both image→PDF converters; ours gave a clear error on the PDF input).
**Not-a-tool (1):** smallpdf-alternative (iHate redirects to Dashboard; ours comparison page is already better).
**iHatePDF deeper (14):** split-pdf + all 5 split-by-* variants (8-mode visual hub — thumbnails, click-between-pages cutting, live per-part list; ours is one range textbox + Run), rotate-pdf (per-page thumbnails with per-page rotate/flip), scan-to-pdf (edge tracking, de-skew, OCR — ours Export was a silent no-op on the PDF input), summarize-pdf (on-device DistilBART, 4 styles, Key Points — ours extractive summary reprints source sentences verbatim, including "Confidential: SECRET-12345"), text-to-handwriting (4 fonts, own-handwriting training, 5 inks, 4 papers, live preview), txt-to-pdf (fonts/size/spacing/margins, A4/Letter/Legal/A5, fit-longest-line, 21 encodings, live preview — 19 KB output vs ours 985 B), unlock-pdf (diagnoses "no restrictions" and refuses a pointless download; ours produced a 194.8 KB file from a 3.2 KB unrestricted input — ~60× bloat), tiff-to-pdf + webp-to-pdf + word-to-pdf (claimed, unverified — no TIFF/WebP/DOCX files were granted; iHate claims multi-page TIFF decoding, lossless WebP embed, Word-grade layout with WYSIWYG preview; ours surfaced a raw JSZip library error on the DOCX input).
**Honesty gap:** ours claimed "Split into 1 measured part(s) under 1 KB" for a 3.2 KB file at a 1 KB cap, and silently re-zipped a bookmark-free file as "1 split part" — iHate says plainly "This PDF has no bookmarks" / "Already under 20 KB". Full per-tool detail in full-fix-list.md (Competitor gaps → IHATE-5).

### Jellykit live depth audit — IMAGE-3 (2026-12-05 12:16–12:31 IST, 20 tools, photo.jpg/photo.png + test.pdf tested live)
Tally: **Jellykit deeper 17, ours broken 3, equal 0, ours deeper 0** — no tool where ours is deeper, none equal.
**Ours broken (3):** mesh-gradient-generator (a 2-colour linear-gradient CSS generator — makes no mesh gradient at all), pdf-color-space (reports no colour-space information — generic size advice instead), pdf-images (renders all 3 pages as JPGs from a PDF with zero embedded images — page rendering, not extraction).
**Jellykit deeper (17):** the five social slugs (full social-image maker with text, backgrounds, Fill/Fit, zoom, safe-area overlay — ours only resizes to the preset size), image-to-ascii (width/charset/invert/colour, Copy + Text/HTML/PNG download), image-to-base64 (Base64/Data URL/Base64URL toggles, copy/download, reverse decoder), image-to-ico (true .ico, sizes 16–256px, shape, previews — ours is a ZIP of PNGs), image-transform (crop presets incl. Circle, frame, batch), image-viewer (gallery, zoom, fullscreen — ours is a converter with a preview), image-watermark (size, opacity, colour, placement incl. tile, batch, live preview), images-to-pdf (Legal/A5, orientation, Fit/Fill, margin, quality, reorder), invert-image (21-effect studio — ours genuinely inverts, but that is the whole tool), jpg-to-png + jpg-to-webp (small gap — identical 65.4 KB PNG on both; ours 6.3 KB WebP vs theirs 6.6 KB), pdf-crop + pdf-resize (per-side margins, page ranges, A3/A5/Legal, orientation, white-margin detection, preview — and ours crop and resize are the same implementation).
**Cross-cutting:** strip the generic format/W/H/quality/rotate/flip controls from tools where they are meaningless (base64, viewer, mesh-gradient, pdf-color-space), and add a Fill/Fit choice wherever a resize forces exact preset dimensions. Full per-tool detail in full-fix-list.md (Competitor gaps → IMAGE-3).

### Jellykit live depth audit — CALC-5 (2026-12-05 15:33–15:39 IST, 14 tools, typed inputs tested live)
Tally: **Jellykit deeper 6, ours deeper 1, ours broken 7, equal 0.**
**Ours broken (7):** timer (the clock never ticks — display stayed "00:00" after 12 s running, verified twice), timestamp-converter + unix-timestamp + timezone-converter (all three serve the same date-difference template — no epoch input, no time zone anywhere), unicode-converter (echoes input unchanged), viewport-calculator (aspect-ratio tool — no vw/vh→px at all), weighted-average (plain mean — no weight input at all).
**Ours deeper (1):** vat-calculator (quantity + reverse line — but the Quantity field is ignored in the totals, a real bug).
**Jellykit deeper (6):** tip-calculator (presets, round-up, copy), unit-converter (11 categories, 13 length units, all-units table, swap), user-agent (paste-to-parse — ours only shows its own environment), volume-converter + weight-converter (selectable units, all-units tables — ours are hard-coded single conversions), world-clock (date/time picker, add/remove zones, working-hours tags).
**Systemic:** several tools share the generic "Primary/Rate/Term" form with fields that do nothing, and the "How to use" text is the same generic copy on every tool. Jellykit also duplicates tools (timestamp = unix-timestamp; world-clock = timezone-converter), so matching it does not need 14 distinct engines. Full per-tool detail in full-fix-list.md (Competitor gaps → CALC-5).

### Jellykit live depth audit — DEV-5 (2026-12-05 15:33–15:43 IST, 20 tools, test markdown + sample.txt/json/csv + test.pdf on pdf-* tools, tested live)
Tally: **Jellykit deeper 16, ours deeper 0, ours broken 4, equal 0.**
**Ours broken (4):** noise-texture-generator (a gradient/shadow CSS generator — no noise at all), number-to-words (a compound-interest calculator — no words anywhere), paragraph-counter (echoes input, never counts paragraphs), pdf-word-counter (returns a size analysis instead of a count).
**Jellykit deeper (16):** mock-csv + mock-json (full schema builder, 10–10,000 rows — ours returns the same canned 5-row `User 1..5` output whatever you paste), regex-library (16 patterns + live tester — ours has 4 static chips, no tester), pascal-case + path-case (13 case variants at once — ours one at a time), markdown-preview (counts, layouts, GFM, Export .md), markdown-to-html (Download button — ours Copy only though its page promises download), markdown-to-pdf (live A4 preview — ours one genuine edge: a real one-click PDF download), markdown-toc (real anchor links — ours `- Hello` with no links), morse-code (decode + 8 more encodings), password-generator (strength meter, passphrase/secret-key modes, 5 at once), pdf-change-password (confirmation, AES-256/128, permissions), pdf-to-html (live preview + stats + Copy HTML), pdf-to-text (page-break toggle + word count), random-base64 (128–512-bit sizes, HEX/Base64/Base64URL, 5 at once), regex-escape (`new RegExp(...)` format + Copy).
**Cross-cutting:** several ZeroPDF tools share a generic "textbox + Run button" stub pattern (mock-csv, mock-json, regex-escape) whose output is fixed or minimal. Full per-tool detail in full-fix-list.md (Competitor gaps → DEV-5).

### Jellykit live depth audit — CALC-4 (2026-12-05 15:33–15:43 IST, 20 tools, typed inputs tested live)
Tally: **Jellykit deeper 11, ours broken 6, equal 3, ours deeper 0.**
**Ours broken (6):** relative-time (a date-difference page — no "x ago"), revenue-calculator (generic stub — cannot compute revenue), scientific-calculator (generic stub — no keypad, no expression, no trig), semver-calculator (echoes input), subnet-calculator (echoes input), time-calculator (a date-difference page — cannot add durations).
**Equal (3):** simple-interest, sip-calculator, split-bill — all at parity.
**Jellykit deeper (11):** reading-time (seconds, WPM control, speaking time, word analysis — ours rounds to whole minutes), resolution-calculator (PPI, dot pitch, print size), responsive-font-calculator (real clamp() from min/max + viewport — ours emits a fixed clamp not derived from any range), roas-calculator (profit, break-even ROAS), roi-calculator (annualized 20.42% — ours ignores Years Held), salary-calculator (daily breakdown, reverse mode), scientific-calculator-pro (the one tool Jellykit has that ours lacks — ours redirects to the homepage), spacing-calculator (linear/geometric token scales — ours duplicates the px→rem template), speed-converter (unit pickers, knots, ft/s), statistics-calculator (sample SD, quartiles, percentiles, histogram), temperature-converter (Rankine, any-unit input).
**Recurring pattern:** three ZeroPDF templates are reused across unrelated slugs — the generic "Primary/Rate/Term" stub, the echo-textbox + Run, and the two-date difference page; the px→rem template is duplicated verbatim for responsive-font and spacing. Fixing those four templates would clear most of the broken verdicts. (Also noted: Jellykit's own SemVer calculator crashes on a tilde range "~2.3.0" — reproduced twice.) Full per-tool detail in full-fix-list.md (Competitor gaps → CALC-4).

### Jellykit live depth audit — MEDIA-2 (2026-12-05 15:33–15:44 IST, 10 tools, clip.mp4 5s 640×360 + anim.gif, tested live)
Tally: **Jellykit deeper 6, ours broken 4, equal 0, ours deeper 0.**
**Ours broken (4):** video-to-gif (worst — it's an image converter that rejects video and turns an animated GIF into a still WebP), video-crop (exports the input unchanged — no crop control at all), video-frames (one fixed 2.5s PNG + a .webm export, no frame count/interval/ZIP), video-thumbnails (no sheet at all — identical to video-frames).
**Jellykit deeper (6):** video-converter (MP4, quality, fps, crop/flip), video-inspector (real metadata — codec/bitrate/fps), video-resize (exact dims + presets), video-rotate (flip + MP4), video-speed (presets + pitch kept), video-trim (deeper, plus our "Instant Lossless Trim (No Re-encode)" button is a lie — it re-encodes to WebM, 210 KB from an 80 KB input).
**Systemic:** 9 of our 10 tools are the same generic engine — Start/End, Speed, Scale, Rotate, Mute, "Instant Lossless Trim (No Re-encode)", "Export <Tool> (.webm)", "Capture Frame PNG" — with only the export filename changed. Only video-trim's name matches that engine. Full per-tool detail in full-fix-list.md (Competitor gaps → MEDIA-2).

### Jellykit live depth audit — IMAGE-4 (2026-12-05 15:33–15:47 IST, 20 tools, test.pdf 3pp + photo.jpg/png 800×600, tested live)
Tally: **Jellykit deeper 12, ours broken 7, ours deeper 1, equal 0.**
**Ours broken (7):** pdf-to-webp (outputs a PNG ZIP — mislabelled), photo-to-sketch (just a greyscale copy, not a sketch), pixel-art-maker (original smooth photo re-encoded to WebP), posterize-image (unchanged original, plain re-encode), qr-scanner (never decodes — just re-encodes to WebP), sharpen-image (preview identical to original), social-image-maker (no sizes, text or backgrounds — just a WebP re-encode).
**Ours deeper (1):** remove-background (AI person + general cutout, which Jellykit explicitly says it does not do).
**Jellykit deeper (12):** pdf-to-images/pdf-to-jpg/pdf-to-png (format choice, page range, quality, 72 DPI), photo-editor (12 filters + sliders, export resize), placeholder-image (presets, text, patterns, SVG), png-to-jpg/png-to-webp (batch, background colour, suffix), qr-generator (7 content types, EC levels, colours, SVG download, live version readout), random-color (8 colours at once with swatches + RGB/HSL), remove-white-background (edge softness, fringe, interior holes), social-image-resizer (Fill/Fit — ours stretches 4:3 to square), solarize-image (threshold/strength — ours works but has no controls).
**Cross-cutting:** most ZeroPDF image tools are the same generic converter UI (format/resize/quality/rotate/flip) under different titles; several have no controls related to their name at all. The two genuine exceptions are remove-background/remove-white-background (real solid-colour engine + AI cutout) and the PDF renderers. Full per-tool detail in full-fix-list.md (Competitor gaps → IMAGE-4).

### Jellykit live depth audit — DEV-4 (2026-12-05 15:33–15:49 IST, 20 tools, sample.json/csv + JWT cross-check, tested live)
Tally: **Jellykit deeper 11, ours broken 9, equal 0, ours deeper 0.**
**Ours broken (9):** json-path (no query field — just pretty-prints), json-schema (no schema generated), json-studio (no studio views — just a pretty-printer), json-to-sql (outputs JSON, not SQL), json-unescape (echoes input), json-unflatten (echoes input), json-viewer (no tree, no collapse), jwt-generator (generates no token — echoes the payload), markdown-formatter (a clone of the editor — formats nothing).
**Jellykit deeper (11):** json-sort-keys (live, nested), json-to-csv (reverse, delimiters, flatten), json-to-typescript (nested interfaces — ours types arrays as unknown[]), json-validator (line/column + reason + go-to-error — ours only "Invalid input format"), jwt-decoder (claims table, signature verification), jwt-inspect (relative dates, not-expired badge — ours is a clone of jwt-decoder), kebab-case + lowercase (13 case variants at once — ours one at a time; kebab silently drops punctuation), markdown-diff (word-level highlighting, layouts, patch export), markdown-editor (layouts, counts, Export .md, autosave), markdown-link-extractor (structured table with line/kind).
**Systemic:** one shared "textbox + Run → pretty-print" engine sits behind many different JSON tool names — each tool needs its own real implementation and UI. Full per-tool detail in full-fix-list.md (Competitor gaps → DEV-4).

### Jellykit live depth audit — DEV-7 (2026-12-05 15:48–15:54 IST, 13 tools, sample.txt/json/csv pasted, tested live)
Tally: **Jellykit deeper 7, ours broken 2, not-a-tool 4, equal 0, ours deeper 0.**
**Not-a-tool (4):** totp-generator (emits random password gibberish — no secret input at all), unicode-inspector (echoes input — no code points), xml-validator (no verdict — valid and invalid XML both just echo), yaml-formatter (outputs JSON — that's YAML→JSON, not YAML formatting).
**Ours broken (2):** upside-down-text (only reverses the string — letters unchanged), xml-formatter (returns input byte-for-byte unindented).
**Jellykit deeper (7):** tsv-to-csv (delimiters, quoting, counts, download — ours Copy only, and its sample is CSV not TSV), uppercase (13 variants on one page), url-decoder (URL-parts table, toggle, "+ as space"), url-encoder (modes: component / full URL / form), uuid-generator (v4/v7/Nano ID, count, toggles, export, validate), word-counter (full stats — ours only 5 stats), yaml-json (bidirectional, live, validity badge).
**Cross-cutting:** only Uppercase's .txt download was verified working on ZeroPDF; most tools are Copy-only. Full per-tool detail in full-fix-list.md (Competitor gaps → DEV-7).

### Jellykit live depth audit — MISC-3 (2026-12-05 15:48–15:55 IST, 20 tools, test.pdf + photo.jpg + sample.txt, tested live)
Tally: **Jellykit deeper 14, not-a-tool 3, ours broken 3, equal 0, ours deeper 0.** ZeroPDF won nothing — never deeper, never equal.
**Not-a-tool (3):** font-inspector + font-pairing (both are the same gradient/shadow CSS generator — no fonts at all), http-client (no URL/method/headers — echoes the URL back).
**Ours broken (3):** git-branch-name, github-url-parser, gitignore-generator (all echo the input verbatim).
**Jellykit deeper (14):** file-size-analyzer (multi-file totals, By type/By folder), file-type-detector (PDF 1.4, 3 pages, A4, ReportLab producer — ours prints the same generic hash block), film-grain + gamma-correction + halftone (no named effect at all on ours — generic convert template), find-replace (regex/case/count), folder-inspector (multi-file/folder picker — ours is single-file only), frequency-sweep (ours is a fixed 440 Hz tone), gcd-lcm (ours ignores its third field), git-commands (38 entries vs our 7 bare chips), glassmorphism-generator (transparency/saturation/shadow/-webkit prefix), golden-ratio (100 → 61.8 + 38.2 split + type scale), green-screen-remover (methods, edge softness, replace-with-colour — ours Tolerance slider is the model image tool), hex-viewer (offsets, ASCII, search, export — ours dump itself works).
**Pattern:** ZeroPDF's file tools and text tools share one generic template whose Run echoes the input or prints the same hash block; its image tools mostly share one convert template. Full per-tool detail in full-fix-list.md (Competitor gaps → MISC-3).

### Jellykit live depth audit — MISC-4 (2026-12-05 15:48–15:56 IST, 20 tools, sample.txt + photo.jpg, tested live)
Tally: **Jellykit deeper 14, ours broken 6, equal 0, ours deeper 0.** ZeroPDF never beat Jellykit on any tool in this batch.
**Ours broken (6):** hue-shift (no hue control — generic converter), ip-range-to-cidr (echoes input), iso-8601-formatter (a date-difference calculator — can't accept a timestamp), javascript-playground (echoes code — nothing executes), laptop-mockup (no laptop frame), macos-window-frame (no traffic lights or title bar), line-break-formatter (actively destructive — joins lines instead of formatting them).
**Jellykit deeper (14):** http-headers-reference (59 real headers — ours is an ASCII table), http-status (60 codes with descriptions — ours 18, name only), httpie-generator (real `http` command + Send), key-pair-generator (6 key types, formats, fingerprint, downloads), keyboard-tester (key log, location, shortcuts), line-counter (full stats — ours no upload, no extra metrics), line-numbers (start-at, separator, skip-empty), lorem-ipsum (count control — ours one fixed paragraph), meme-generator (style modes, font/size/colour), metronome (time signatures, beat indicator, Save WAV), mime-lookup (105 types — ours 7), mock-data-generator (schema-driven — ours ignores input, fixed 5-row template), nanoid-generator (length/count, Export, UUID inspector).
**Pattern:** ZeroPDF's image tools and several dev/text tools share one generic "textbox/converter + Run" shell whose output is often just the input echoed back; the working tools are the ones with tool-specific logic. Fixing the echo shell is the single highest-leverage change. Full per-tool detail in full-fix-list.md (Competitor gaps → MISC-4).

### Jellykit live depth audit — IMAGE-5 (2026-12-05 15:48–15:59 IST, 17 tools, photo.jpg/png + pasted SVG + UPC/vCard/WiFi payloads, tested live)
Tally: **Jellykit deeper 13, ours broken 2, not-a-tool 2, equal 0, ours deeper 0.**
**Not-a-tool (2):** text-favicon (no text input — generic converter; a favicon came out as a distorted 48×600 PNG), webcam-photo (never touches a camera — generic converter again).
**Ours broken (2):** svg-to-png (defaults to WebP on a page named "SVG to PNG", and resizing to width 200 produced 200×600 — aspect ratio destroyed), vignette-effect (no vignette at all — just a WebP re-encode).
**Jellykit deeper (13):** svg-inspector + svg-optimizer + svg-tools (real parsing, before/after stats — ours are three clones of one textbox), threshold-image (level/strength controls — ours applies a fixed threshold), upc-barcode (check-digit computation, formats, SVG), vcard-qr + wifi-qr (field builders, version/EC info, SVG), webp-to-jpg + webp-to-png (batch, resize, ZIP), x-header-image + x-post-image + youtube-banner-image + youtube-thumbnail-image (full makers with safe-area guides — ours only stretch-resizes; X Post preset is 1200×675, not the 1600×900 X recommends).
**Cross-cutting:** the shared image resizer destroys aspect ratio when only a width is set (800×600 → 200×600) and stretches photos into social presets instead of cover-cropping. Full per-tool detail in full-fix-list.md (Competitor gaps → IMAGE-5).

### Jellykit live depth audit — DEV-6 (2026-12-05 15:48–16:00 IST, 20 tools, regex/SQL/text inputs, tested live)
Tally: **Jellykit deeper 13, ours broken 5, not-a-tool 2, equal 0, ours deeper 0.**
**Ours broken (5):** regex-splitter (returns a capture group instead of split parts), regex-tester (echoes input — no verdict, count or highlight), small-caps-text (no transformation at all), text-cleaner (returns triple spaces unchanged), text-redactor (privacy leak — redacts only the email, leaves phone and IP in clear, exposes the last group of the card number).
**Not-a-tool (2):** social-character-counter (plain echo box — no platform limits), sql-insert-generator (a formatter in disguise — no INSERT statement at all).
**Jellykit deeper (13):** regex-match-extractor (flags, groups, count, Copy), sentence-case + snake-case + title-case (13 variants at once — ours mangles URLs/emails in its samples), sql-formatter (indentation, 13 dialects), sql-in-clause (numbers unquoted, dedupe, column, dialect), sql-minifier (token-aware — ours leaves spaces before commas), strikethrough-text (28 styles at once), strip-html-tags (Clean/Extract modes), text-analyzer (unique words, frequency, readability), text-diff (side-by-side, JSON mode, patch export), text-shadow-generator (Offset X, editable preview, layers), text-to-pdf (live page preview, page size, fonts, margins).
**Cross-cutting:** several Ours tools have no copy button at all (regex tools, diff). Full per-tool detail in full-fix-list.md (Competitor gaps → DEV-6).

### Jellykit live depth audit — MISC-2 (2026-12-05 15:48–16:01 IST, 20 tools, test.pdf + photo.jpg + sample.txt, tested live)
Tally: **Jellykit deeper 13, equal 1, ours deeper 0, ours broken 6, not-a-tool 0.**
**Ours broken (6):** duotone-generator (no duotone controls — generic converter), edge-detection (zero edge controls — unreadable grey preview), exif-viewer (never parses any EXIF field), expense-report (a GST-invoice clone — it generates an invoice, not an expense report), extract-mentions (false positive "@example" from test@example.com), file-compare (no A/B slots, no verdict — only inspects the first file, and mislabels .txt as application/octet-stream).
**Equal (1):** extract-numbers — both return the identical list including the shared bug (hyphens in a phone number treated as minus signs).
**Jellykit deeper (13):** conversion-rate (dead "Revenue per conversion" input; absurd default 100000%), credit-note (GST-invoice clone, button says "Download Invoice PDF"), curl-generator + fetch-generator (GET-only — no method/headers/body), dice-roller (coin flip, modes), diff-checker (inline highlight, counts, patch export), dtmf-generator (digits sequence, Save WAV), duplicate-files (reclaimable bytes, folder scan), exif-remover (lossy re-encode, no report of what was removed; format dropdown said WebP but download was named .jpeg), extract-emails/phone-numbers/urls (unique-only, file-open, export), file-inspector (PDF metadata + hex dump — ours only edge is MD5 + entropy).
**Pattern:** ZeroPDF's strongest areas are its hash/file-stats engine and its simple extractors — all correct. Its weakest pattern is template reuse — the same image-converter shell and the same GST-invoice shell are served under unrelated tool names, so several tools do not perform the job their name promises. Full per-tool detail in full-fix-list.md (Competitor gaps → MISC-2).

### iHatePDF live depth audit — IHATE-6 workflow (2026-12-05 16:02–16:04 IST, 1 tool, test.pdf, tested live)
Verdict: **NOT-A-TOOL — iHatePDF has no workflow tool at all; ZeroPDF is the only side with one, and it works end to end.**
iHatePDF's /workflow is a blank white page, /workflows and /automations are 404s, and its sitemap contains zero occurrences of "workflow" — the word appears only in marketing copy. Ours is a fixed 4-step chain (compress, watermark, page numbers, flatten) that ran test.pdf end to end with no sign-in. Verified offline on the downloaded output: 3 pages preserved, watermark "WORKFLOW-TEST" present, page numbers added, metadata replaced (Producer pdf-lib), but the "compress" step enlarged the file 3.2 KB → 4.1 KB with no warning, and SECRET-12345 / test@example.com survived (flatten strips metadata, not text). Gaps: no per-step options, no step library / no merge step, no output verification (no page count, preview or per-step log), no "output larger than input" warning, no saved presets or run history. Full per-tool detail in full-fix-list.md (Competitor gaps → IHATE-6).

### Jellykit live depth audit — MISC-5 (2026-12-05 16:03–16:08 IST, 20 tools, hand-verified calculator inputs + photo.jpg, tested live)
Tally: **Jellykit deeper 9, not-a-tool 10, ours broken 1, equal 0, ours deeper 0.** A clean sweep for Jellykit — ZeroPDF was deeper on none of the 20, equal on none.
**Not-a-tool (10):** neumorphism-generator, packing-slip (an invoice mislabelled — a packing slip must not show prices), palette-generator, passphrase-generator (a password generator — no words, no entropy), pattern-generator, profile-picture-maker, purchase-order, query-string-builder (echoes the input), quote-generator (a text-editor passthrough), random-name (generates symbol gibberish, not names).
**Ours broken (1):** quadratic-solver — negative coefficients silently produce wrong answers (b=−5 → computed as b=0, "Complex roots: 0.000 ± 2.449i" — the correct roots are 2 and 3).
**Jellykit deeper (9):** neo-brutalism-generator (blur slider does nothing on ours), noise-generator (no volume/duration/save on ours), phone-mockup (ours frames the photo in a browser window, not a phone), pin-generator (correct 6-digit PINs, zero controls), prime-checker (no factorization/next prime; Rate/Term fields inherited from a template), profit-margin (Units Sold field ignored; absurd defaults), px-to-rem (clamp values are fixed template numbers), query-string-parser (working JSON core, no param table or tracking handling), random-hex (real hex, no length/entropy/batch).
**Pattern:** ZeroPDF's 20 pages collapse into ~6 generic engines (gradient CSS generator; GST invoice; passthrough textbox; image converter; gibberish string generator; generic 3-field calculator with defaults 10000/10/5). Where the engine happens to match the slug, it is usually arithmetically correct — the failures are conceptual (wrong tool) or input handling (quadratic negatives), not general innumeracy. Full per-tool detail in full-fix-list.md (Competitor gaps → MISC-5).

### Jellykit live depth audit — MISC-6 (2026-12-05 16:03–16:10 IST, 20 tools, test.pdf + photo.jpg/png + sample text, tested live)
Tally: **Jellykit deeper 17, ours broken 1, not-a-tool 2, equal 0, ours deeper 0.**
**Not-a-tool (2):** roman-numerals (a calculator — entering 2026 gives "Result (2026, 10): 2228.60", zero Roman numerals anywhere), random-picker (no entry input — outputs random symbol gibberish).
**Ours broken (1):** repeated-phrase-finder (echoes the input verbatim — no phrase detection at all).
**Jellykit deeper (17):** random-number + random-string (no min/max, length, charset, count, entropy on ours), receipt-generator (no live preview/number/date/currency — but ours GST/HSN/IGST depth is ahead of Jellykit there), remove-duplicate-lines + remove-empty-lines + remove-extra-spaces + reverse-lines (core works on all four — Jellykit adds the shared Text Cleaner option layer), remove-metadata (lossy 84% re-encode, no inventory), remove-silence (no silence threshold or minimum-pause setting — the defining function has no controls), rot13 (core works), rounded-corners (no radius control at all — rounding unverified), rsa-key-generator (real RSA 2048 pair, no size/fingerprint/formats/download), rule-of-72 (core correct, dead fields, no exact value or formula), savings-goal (math wrong — Goal 10000 at $100/mo 5% gives "100 months", correct is ~84 with compounding; its interest field is decorative), screen-recorder (neither could record — no camera/mic in this browser; Jellykit's UI far more complete), screenshot-stitch H/V (core works — identical 1600×600 / 800×1200 output; Jellykit adds preview, gap, alignment, background, reorder).
**Pattern:** ZeroPDF runs on a small set of generic scaffolds reused across slugs with only the title changed — text passthrough, "Primary Input / Rate / Term" calculator, generic image studio (WebP, Quality 84%, Rotate, Flip), bare Generate button. Where the scaffold happens to implement the function the tool works; where it doesn't, the page silently does the wrong thing, does nothing, or approximates the job with the wrong mechanism. Full per-tool detail in full-fix-list.md (Competitor gaps → MISC-6).

### Jellykit live depth audit — MISC-8 (2026-12-05 16:03–16:10 IST, 13 tools, URL/ZIP/recorder inputs, tested live)
Tally: **Jellykit deeper 10, ours broken 1, not-a-tool 2, equal 0, ours deeper 0.**
**Not-a-tool (2):** zip-browser and zip-tool — both are the zip-create/file-inspector page under a different slug; neither parses a ZIP (uploading test.pdf gives a "Create ZIP from 1 File(s)" button).
**Ours broken (1):** utm-builder — no source/medium/campaign fields at all; Run echoes the input unchanged.
**Jellykit deeper (10):** url-cleaner + utm-cleaner (correct output, no removed-list or parts breakdown), url-parser (JSON with only 3 keys — no protocol, host, port, hash or username), voice-recorder + webcam-recorder (no mic/camera in this browser — neither could record; Jellykit has a full recorder UI with device test and specific errors, ours is one button plus a generic denial line), week-number (correct week 49, but a date-difference template; ISO-8601 field shows the previous UTC day), whitespace-visualizer (spaces shown as ·, but no invisible-character detection, counts or cleaning), windows-window-frame (ours frames the photo in a macOS-style window, not Windows), working-days (correct 4 business days — the brief's expected 5 was wrong, Dec 5 is a Saturday — but no holidays or add-working-days), zip-create (real downloadable ZIP, genuinely good core — no archive name or compression options).
**Pattern:** ZeroPDF reuses one generic template per category and relabels it — same dropzone + file-inspector + "Create ZIP" page for all three ZIP slugs, same date-difference template for week-number and working-days, same single-textbox + Run for the URL tools, same single button + generic denial for both recorders. Its core answers are usually correct — the gap is almost entirely depth, options, validation and labelling. Leftover controls from the generic template (WebP/Quality on the window-frame page; JSON/CSV/SQL/JWT on the ZIP pages) are a visible tell that a page is not a purpose-built tool. Full per-tool detail in full-fix-list.md (Competitor gaps → MISC-8).

### Jellykit live depth audit — MISC-7 (2026-12-05 16:03–16:11 IST, 20 tools, hand-verified stats/keys/text inputs + photo.jpg/png, tested live)
Tally: **Jellykit deeper 16, ours deeper 1, equal 0, ours broken 0, not-a-tool 3.**
**Ours deeper (1):** smart-quotes — the one win for ZeroPDF. Jellykit's slug is actually "Smart Quotes to Straight" (curly→straight only); ours converts straight→curly correctly (apostrophe and opening/closing quotes all correct). Jellykit's page is the deeper Text Cleaner, but for what the slug promises, ours does the job and Jellykit does the opposite.
**Not-a-tool (3):** semver-parser (echoes the input — no parsing at all), stereo-to-mono (a generic calculator shell — no audio input), type-scale (only a px→rem converter — no base, ratio, steps or scale).
**Jellykit deeper (16):** screenshot-studio (no background/frame/padding/shadow/aspect controls on ours), secret-generator (no size/format/entropy/quantity), sentence-counter (only 5 numbers; counts 5 sentences for a 2-sentence text — splits on periods in emails and URLs), sepia-filter (core sepia works, no strength slider or effect choice), shuffle-lines + sort-lines + trim-whitespace (core works — no cleaner suite), signature-extractor (closest in the batch — ours removed 26.9% vs Jellykit's 27%), slug-generator (no batch/separator/max-length/stop-words), sprite-sheet-generator (combines photos but emits no CSS/JSON), ssh-key-generator (real RSA pair, but PEM form — cannot go into authorized_keys; no type/fingerprint/comment/downloads), standard-deviation (population-only figure, unlabeled — a correctness trap for users expecting 2.14), stopwatch (seconds-only, no laps or timer modes), thread-splitter (fixed 280-char limit, no platform choice or per-post counts), tone-generator (frequency only — no waveforms, volume, duration or Save WAV), unit-price (single-item only — no two-pack comparison or verdict).
**Pattern:** ZeroPDF reuses two generic shells — a "calculator shell" (two numeric inputs, one result line) behind secret-generator, ssh-key-generator, standard-deviation, stereo-to-mono, type-scale, unit-price and semver-parser; and an "image shell" (format/resize/quality/rotate/flip + Run + auto-download) behind screenshot-studio, sepia-filter, signature-extractor and sprite-sheet-generator. The image shell is genuinely functional but has zero tool-specific controls. ZeroPDF's defaults are boilerplate (every text tool preloads the same 117-character marketing sentence); Jellykit's defaults are tool-specific worked examples. Full per-tool detail in full-fix-list.md (Competitor gaps → MISC-7).

### COMPETITOR AUDIT COMPLETE — all 35 batches recorded (2026-12-05 ~16:11 IST)
29 Jellykit batches + 6 iHatePDF batches, all recorded in full-fix-list.md, your-audit.md and the audit plan file, all pushed to gogibeta/zeropdfs. Final wave (wave 6): MISC-5, MISC-6, MISC-7, MISC-8, IHATE-6 — all 5 returned and recorded 2026-12-05 16:04–16:11 IST. Next: the full fix pass (the to-do list) — user order 2026-12-05 15:32 IST: do NOT stop until fully done.

### Sejda — compared live 11:40–11:54 IST (editors + 8 tools, incl. the user's chemistry PDF)
**The "breaks down all layers" defect, confirmed exactly:** on the chemistry cover
our editor loads "39 clickable text runs" — the curved "THE UNIVERSITY OF BURDWAN"
title is 22 separate single-letter buttons, each with its own blue outline. **Drag
tools land ~300–400 px right of the drag** (rectangle, highlight and whiteout all
misplaced, often off-page). **Edited text double-renders** small and truncated over
the original heading. Ranked editor gaps: no zoom, no thumbnails/multi-page view,
no page tools (delete/rotate/insert/reorder), no search/Find & Replace, no
signature, no form fields, no image insert, no links, no draw/pen, only a black
Rectangle, fixed-yellow highlight, no per-object toolbar, single-step Undo only,
no text formatting, no blank-document start; image/scanned pages degrade (blank
canvas on Polymers p1 and test.pdf p2 after Apply). Missing tools: deskew-pdf,
grayscale-pdf, pdf-bookmarks, pdf-forms (creator — ours only fills), split-pdf-
down-the-middle, rename-pdf (by content); html-to-pdf exists (only URL-to-PDF
missing); jpg-to-pdf is only a missing slug (Images to PDF covers it). **Sejda's
own limits found live:** existing-text editing blocked on scans by design, rotate
refused on edited pages, whiteout only partly hides text, no redo, no comment tool,
3 free tasks/hour. **Our edges to keep:** true in-place text-run editing (works
where Sejda's double-click did not), no hourly limit, 100% local, no watermark.
Full detail in the audit workspace file competitor-inventory-diff.md.

## Per-wave detail (waves 1–7)


## DEV-1 — Developer & Data (JellykitDevDataTools) (ran 10:32–10:36 IST, Env 1)
**5 PASS, 9 PARTIAL, 10 FAIL, 0 UNPROVEN.**
- PASS: ascii-table, browser-info, chmod-calculator, csv-cleaner, csv-duplicates.
- PARTIAL: ascii-converter ("Hello" → "Hello", no codes); axios-generator (verb left inside URL, no import); base32-encoder ("Hello" → "Hello", expected JBSWY3DP); binary-converter ("Hi" → "Hi", no binary); cidr-splitter (echoes input, no subnet split); code-point-converter ("A" → "A", no U+0041); conventional-commit (echoes, no feat: formatting); cron-helper (echoes, no human explanation/next runs); csv-analyzer (rows/cols + echo only).
- FAIL: batch-rename (no rename controls — shows file analysis instead); csv-chart (no chart); csv-delimiter-converter (no conversion); csv-formatter (no formatting); csv-merge-columns (no merge); csv-missing (no missing-value report); csv-sort-filter (no sorting); csv-split-column (no split); csv-studio (generic template only); csv-to-sql (no SQL at all).
- Systemic: 19/24 share one generic template (textbox + Run + Copy Result); default output is "Rows: N / Columns: M" + verbatim echo. NO download button on any of the 24 pages.
ascii-converter, ascii-table, axios-generator, base32-encoder, batch-rename, binary-converter, browser-info, chmod-calculator, cidr-splitter, code-point-converter, conventional-commit, cron-helper, csv-analyzer, csv-chart, csv-cleaner, csv-delimiter-converter, csv-duplicates, csv-formatter, csv-merge-columns, csv-missing, csv-sort-filter, csv-split-column, csv-studio, csv-to-sql

## DEV-2 — Developer & Data (JellykitDevDataTools) (ran 10:32–10:37 IST, Env 2)
**13 PASS, 1 PARTIAL, 10 FAIL, 0 UNPROVEN.**
- PASS: csv-to-tsv, curl-generator (bare URL correct; "GET https://…" input malforms), diff-checker, duplicate-files, fetch-generator, file-hash, file-inspector, file-size-analyzer, file-type-detector, git-commands, hex-decoder, hex-encoder, hex-viewer.
- PARTIAL: csv-validator (counts only, no Valid/Invalid verdict, malformed input not flagged).
- FAIL: curl-converter (echoes input verbatim), decrypt-file + decrypt-text + encrypt-file + encrypt-text (no ciphertext produced at all, no password field — encrypt/decrypt round-trip impossible), file-compare (only first file's metadata, no verdict), folder-inspector (no folder picker, single-file metadata only), git-branch-name (echoes input, no slugifying), github-url-parser (echoes URL, no breakdown), gitignore-generator (echoes "node python", no patterns).
- Systemic: text tools are a shared echo template; file tools share one inspection engine (size/magic/entropy/SHA-256/MD5 correct) but do nothing beyond inspection. NO Download button on any of the 24 pages.
csv-to-tsv, csv-validator, curl-converter, curl-generator, decrypt-file, decrypt-text, diff-checker, duplicate-files, encrypt-file, encrypt-text, fetch-generator, file-compare, file-hash, file-inspector, file-size-analyzer, file-type-detector, folder-inspector, git-branch-name, git-commands, github-url-parser, gitignore-generator, hex-decoder, hex-encoder, hex-viewer

## DEV-3 — Developer & Data (JellykitDevDataTools) (ran 10:38–10:44 IST, Env 1)
**8 PASS, 3 PARTIAL, 13 FAIL, 0 UNPROVEN.**
- PASS: html-entities, http-status, json-diff, json-minifier, json-sort-keys, json-to-csv, json-to-typescript, json-unescape.
- PARTIAL: html-minifier (collapses spaces only, no inter-tag stripping); json-escape (valid JSON escapes, plain text errors); json-flatten (objects flattened, arrays not).
- FAIL: html-decode, html-formatter, html-playground (no preview at all), http-client (no method/URL fields, nothing sent), http-headers-reference (shows an ASCII table, no headers), httpie-generator, ip-converter (192.168.1.1 → same, not 3232235777), ip-range-to-cidr, ipv6-calculator, javascript-playground (code not executed), json-path (no JSON/path fields), json-schema (no schema generated), json-to-sql (no SQL generated).
- Systemic: 22/24 share one generic textbox template; NO Download button on any page despite every page promising one.

## WAVE 2 TOTALS (7 batches, 134 tools): 56 PASS, 43 PARTIAL, 35 FAIL, 0 UNPROVEN.
## CUMULATIVE (waves 1–2, 268 tools): 123 PASS, 72 PARTIAL, 71 FAIL, 2 UNPROVEN.
html-decode, html-entities, html-formatter, html-minifier, html-playground, http-client, http-headers-reference, http-status, httpie-generator, ip-converter, ip-range-to-cidr, ipv6-calculator, javascript-playground, json-diff, json-escape, json-flatten, json-minifier, json-path, json-schema, json-sort-keys, json-to-csv, json-to-sql, json-to-typescript, json-unescape

## DEV-4 — Developer & Data (JellykitDevDataTools) (ran 10:38–10:43 IST, Env 2)
**10 PASS, 7 PARTIAL, 7 FAIL, 0 UNPROVEN.**
- PASS: jwt-decoder, jwt-inspect, key-pair-generator (real RSA PEM), keyboard-tester, nanoid-generator, pin-generator, random-base64, random-color, random-hex, random-number.
- PARTIAL: json-validator (no "Valid" verdict on valid JSON), json-viewer (pretty-print only, no tree/highlight), mime-lookup (only 7 types in the database), mock-csv / mock-data-generator / mock-json (fixed canned 5-user output, schema input ignored), passphrase-generator (generates passwords, not word passphrases).
- FAIL: json-unflatten (flat keys stay flat), jwt-generator (echoes payload, no token produced), octal-converter (8 → "8", not 10), query-string-builder (echoes JSON, no "?a=1&b=2"), query-string-parser ("?a=1&b=2" → red "Invalid input format"), random-name (random gibberish, not names), random-picker (no list input, outputs gibberish).
- Systemic: most tools share one generic JSON pretty-print template; every page promises a Download button that does not exist on any of the 24 tools.
json-unflatten, json-validator, json-viewer, jwt-decoder, jwt-generator, jwt-inspect, key-pair-generator, keyboard-tester, mime-lookup, mock-csv, mock-data-generator, mock-json, nanoid-generator, octal-converter, passphrase-generator, pin-generator, query-string-builder, query-string-parser, random-base64, random-color, random-hex, random-name, random-number, random-picker

## DEV-5 — Developer & Data (JellykitDevDataTools) (ran 10:44–10:50 IST, Env 1)
**10 PASS, 5 PARTIAL, 8 FAIL, 1 UNPROVEN.**
- PASS: random-string, rsa-key-generator (real 2048-bit PEM), secret-generator, sql-in-clause, sql-minifier, ssh-key-generator (PEM, not OpenSSH format), url-cleaner, url-decoder, url-parser, utm-cleaner.
- PARTIAL: regex-escape, regex-library (only 4 patterns, clicking does nothing), regex-match-extractor, regex-splitter, user-agent (all work but no Copy/Download).
- FAIL: semver-calculator, semver-parser, sql-insert-generator, subnet-calculator, unicode-converter, unicode-inspector, utm-builder (all echo input verbatim); totp-generator (outputs a random symbol string, not a 6-digit TOTP code).
- UNPROVEN: tsv-to-csv (literal tab cannot be typed through the browser input path; no file input on the page).
- Systemic: 8 echo stubs; no Download button on any of the 24 tools despite every page promising one.
random-string, regex-escape, regex-library, regex-match-extractor, regex-splitter, rsa-key-generator, secret-generator, semver-calculator, semver-parser, sql-in-clause, sql-insert-generator, sql-minifier, ssh-key-generator, subnet-calculator, totp-generator, tsv-to-csv, unicode-converter, unicode-inspector, url-cleaner, url-decoder, url-parser, user-agent, utm-builder, utm-cleaner

## DEV-6 — Developer & Data (JellykitDevDataTools) (ran 10:44–10:47 IST, Env 2)
**2 PASS, 2 PARTIAL, 2 FAIL, 1 UNPROVEN.**
- PASS: uuid-generator (valid v4 UUIDs), zip-create (2 files → zeropdf_archive.zip, 324 B).
- PARTIAL: yaml-formatter (parses YAML but outputs JSON, not reformatted YAML); zip-tool (only creates a ZIP, identical to zip-create — no list/browse/extract).
- FAIL: xml-formatter (echoes input byte-identical, no indentation); xml-validator (valid and invalid both echo input, no verdict).
- UNPROVEN: zip-browser (no sample.zip was granted to test it — only sample.txt/csv; with a text file it shows metadata and a "Create ZIP" button, no browse/list UI).
- Note for later: create a sample.zip fixture before any re-test of zip-browser.
uuid-generator, xml-formatter, xml-validator, yaml-formatter, zip-browser, zip-create, zip-tool

## HDEV-1 — Developer & Data (HandoffDataDevTools) (ran 10:44–10:51 IST, Env 1)
**22 PASS, 1 PARTIAL, 1 FAIL, 0 UNPROVEN.** Best batch so far.
- PASS: all 13 json-to-* converters (Go/Rust/Java/C#/Kotlin/Swift/Dart/PHP/Zod/GraphQL/HTML-table/Markdown-table/Python-Pydantic), jsonl-viewer, json-to-jsonl, jsonl-to-json, jsonl-to-csv, csv-to-jsonl, openai-fine-tune-validator, anthropic-fine-tune-validator, geojson-to-csv, csv-to-geojson. (Minor: json-to-python only does Pydantic, not dataclass; json-to-dart has no fromJson/toJson; Anthropic validator accepts OpenAI-style messages with no Anthropic-specific rules.)
- PARTIAL: geojson-viewer (pretty-prints JSON only — no map, marker or feature table).
- FAIL: toml-to-yaml (echoes TOML back unchanged — no conversion at all).
- Note: Copy only on all 24 tools, no Download buttons.
json-to-go, json-to-python, json-to-rust, json-to-java, json-to-csharp, json-to-kotlin, json-to-swift, json-to-dart, json-to-php, json-to-zod, json-to-graphql, json-to-html-table, json-to-markdown-table, jsonl-viewer, json-to-jsonl, jsonl-to-json, jsonl-to-csv, csv-to-jsonl, openai-fine-tune-validator, anthropic-fine-tune-validator, geojson-viewer, geojson-to-csv, csv-to-geojson, toml-to-yaml

## HDEV-2 — Developer & Data (HandoffDataDevTools) (ran 10:51–10:56 IST, Env 1)
**11 PASS, 9 PARTIAL, 1 FAIL, 3 UNPROVEN.**
- PASS: env-to-json, csv-to-vcf, android-strings-to-csv, hmac-generator, basic-auth-generator, safelink-decoder, email-normalizer, mac-address-generator, random-port-generator, ipv6-ula-generator, text-to-nato-alphabet.
- PARTIAL: yaml-to-toml (echoes input); curl-to-code (drops -H header and -d body); csv-to-parquet (preview only, no .parquet output); duckdb-sql-playground (query ignored, preview only); docker-run-to-docker-compose-converter (--name web ignored, service named "app"); bip39-generator (generates 12 words but ignores input, no validity check); ulid-generator (generates valid ULIDs but ignores input, no decode); phone-parser-and-formatter (echoes input unchanged); ascii-text-drawer (echoes "HI", no figlet art).
- FAIL: bcrypt ("password123" → SHA-256 hex, NOT a $2b$ bcrypt hash; no compare function).
- UNPROVEN: sqlite-viewer, parquet-viewer, parquet-to-csv (need .db/.parquet files — none provided).
- Systemic: the file tools share one template with a wrongly-prefilled SQLite query even on non-SQLite tools; they only preview uploads, never execute or convert.

## WAVE 4 TOTALS (7 batches, 100 tools): 57 PASS, 27 PARTIAL, 13 FAIL, 3 UNPROVEN.
## CUMULATIVE (waves 1–4, 492 tools): 258 PASS, 120 PARTIAL, 107 FAIL, 7 UNPROVEN.
yaml-to-toml, env-to-json, csv-to-vcf, android-strings-to-csv, curl-to-code, sqlite-viewer, parquet-viewer, parquet-to-csv, csv-to-parquet, duckdb-sql-playground, docker-run-to-docker-compose-converter, bip39-generator, bcrypt, hmac-generator, basic-auth-generator, ulid-generator, safelink-decoder, phone-parser-and-formatter, email-normalizer, mac-address-generator, random-port-generator, ipv6-ula-generator, text-to-nato-alphabet, ascii-text-drawer

## HDEV-3 — Developer & Data (HandoffDataDevTools) (ran 10:51–10:54 IST, Env 2)
**4 PASS, 3 PARTIAL, 5 FAIL, 0 UNPROVEN.**
- PASS: numeronym-generator (internationalization → i18n ✓), keycode-info, meta-tag-generator, open-graph-generator (same shared component; no og:image field, no canonical link tag).
- PARTIAL: string-obfuscator (middle-star masking only, no ROT mode despite the title); emoji-picker (24-emoji grid, no search despite "search + copy"); svg-placeholder-generator (real SVG but height 300 instead of requested 400, no fields/preview).
- FAIL: math-evaluator ("2+3*4" → "Sanitized Expression: 2+3*4", never computes 14), eta-calculator (no numeric fields), yaml-viewer (echoes input), list-converter (echoes input), cron-expression-parser (echoes "*/15 * * * *", no explanation/next runs).
- Systemic: the 5 FAILs are the same generic textbox shell with no tool-specific logic. No downloads on any tool.
string-obfuscator, numeronym-generator, emoji-picker, keycode-info, math-evaluator, eta-calculator, svg-placeholder-generator, yaml-viewer, list-converter, meta-tag-generator, open-graph-generator, cron-expression-parser

## CALC-1 — Calculators & Time (JellykitCalcTimeTools) (ran 10:32–10:36 IST, Env 1)
**16 PASS, 4 PARTIAL, 4 FAIL, 0 UNPROVEN.**
- PASS: average, break-even, cagr (14.87%), commission, conversion-rate, cpc, cpm, ctr, date-difference, dice-roller, electricity-cost, emi (8791.59 ✓), exponent, factorial (5! = 120), freelance-rate, fuel-cost.
- PARTIAL: add-days (is really date-difference — no add-N-days input); area-converter + bytes-converter (maths right, no unit selectors); calorie-calculator (no gender/activity selectors, absurd defaults 10000 kg / 10 cm).
- FAIL: amount-in-words (generic template, 1234 → "1357.40", never words); countdown-timer (00:00, no duration input, nothing counts down); duration-calculator (generic template only); fraction-calculator (generic template only).
- Systemic: the FAILs share one generic "Primary Input / Rate / Term" template (result = primary × (1 + rate/100)).
add-days, amount-in-words, area-converter, average-calculator, break-even-calculator, bytes-converter, cagr-calculator, calorie-calculator, commission-calculator, conversion-rate, countdown-timer, cpc-calculator, cpm-calculator, ctr-calculator, date-difference, dice-roller, duration-calculator, electricity-cost-calculator, emi-calculator, exponent-calculator, factorial-calculator, fraction-calculator, freelance-rate-calculator, fuel-cost-calculator

## CALC-2 — Calculators & Time (JellykitCalcTimeTools) (ran 10:38–10:42 IST, Env 1)
**11 PASS, 10 PARTIAL, 3 FAIL, 0 UNPROVEN.**
- PASS: golden-ratio, inflation-calculator, iso-8601-formatter, modulo-calculator, mortgage-calculator (EMI 1199.10 ✓), number-base-converter, pace-calculator, percentage-change, pomodoro-timer (real countdown 25:00 → 24:59), prime-checker, roas-calculator.
- PARTIAL: gcd-lcm (third number ignored), length-converter (km-only, no unit selectors), logarithm-calculator (no log-base input), markup-calculator + profit-margin (Units ignored), proportion-calculator + ratio-calculator ("Simplified Ratio" not simplified — shows 2:4 / 6:9), quadratic-solver (negative coefficients cannot be typed — "-5" becomes "5"), relative-time (date difference only, never "in 10 days" phrasing), roi-calculator (Years Held ignored, no annualized ROI).
- FAIL: number-to-words (no words at all — generic fallback "Result (1234,10): 1357.40"), percentile-calculator (stats only, no percentile), revenue-calculator (20×50 → "30.00" via generic formula, not 1000).
- Systemic: most tools share one generic three-number template; several silently ignore an input field.
gcd-lcm, golden-ratio, inflation-calculator, iso-8601-formatter, length-converter, logarithm-calculator, markup-calculator, modulo-calculator, mortgage-calculator, number-base-converter, number-to-words, pace-calculator, percentage-change, percentile-calculator, pomodoro-timer, prime-checker, profit-margin, proportion-calculator, quadratic-solver, ratio-calculator, relative-time, revenue-calculator, roas-calculator, roi-calculator

## CALC-3 — Calculators & Time (JellykitCalcTimeTools) (ran 10:44–10:48 IST, Env 2)
**16 PASS, 3 PARTIAL, 5 FAIL, 0 UNPROVEN.**
- PASS: rule-of-72, salary-calculator, simple-interest, sip-calculator (₹23.2 lakh ✓), speed-converter, split-bill, standard-deviation, statistics-calculator, stopwatch (counts, no laps), temperature-converter, time-calculator, tip-calculator, unit-price, vat-calculator, volume-converter, week-number (Week 49 ✓).
- PARTIAL: savings-goal (interest rate ignored — plain target ÷ monthly); timestamp-converter + unix-timestamp (date→Unix works, no timestamp→date input).
- FAIL: roman-numerals (generic calculator, "MMXXVI" never appears), scientific-calculator (generic calculator, no keypad/expression/functions), stereo-to-mono (generic calculator — no file upload, no audio at all), timer (starts but display stays 00:00, no duration setting), timezone-converter (date-difference tool, no timezone selectors).
- Systemic: three generic templates reused (3-input numeric calculator; date-difference tool; stopwatch display). No download/copy control on any of the 24 pages.
roman-numerals, rule-of-72, salary-calculator, savings-goal, scientific-calculator, simple-interest, sip-calculator, speed-converter, split-bill, standard-deviation, statistics-calculator, stereo-to-mono, stopwatch, temperature-converter, time-calculator, timer, timestamp-converter, timezone-converter, tip-calculator, unit-price, unix-timestamp, vat-calculator, volume-converter, week-number

## CALC-4 — Calculators & Time (JellykitCalcTimeTools) (ran 10:51–10:52 IST, Env 1)
**3 PASS, 0 PARTIAL, 1 FAIL, 0 UNPROVEN.**
- PASS: weight-converter (70 kg = 154.32 lb ✓, kg-only, no unit selector); working-days (Dec 1–15 → 10 business days ✓); world-clock (6 zones, all correct, ticking live).
- FAIL: weighted-average (plain average calculator — no weights input at all; 80,90 → mean 85, not the weighted 86).
weight-converter, weighted-average, working-days, world-clock

## HCALC-1 — Calculators (HandoffCalcDeviceTools) (ran 10:51–10:56 IST, Env 2)
**18 PASS, 5 PARTIAL, 1 FAIL, 0 UNPROVEN.** Best calc batch so far.
- PASS: grade-calculator, test-grade-calculator, final-grade-calculator, macro-calculator, bac-calculator, water-intake-calculator, one-rep-max-calculator, body-fat-calculator, square-footage-calculator, probability-calculator, retirement-calculator, rent-vs-buy-calculator, income-tax-calculator (FY26 slabs exact — ₹10L → ₹0, ₹14L → ₹93,600), hra-calculator, gratuity-calculator, fd-calculator (₹1,41,478 quarterly-compounded), ppf-calculator (₹40.7 lakh ✓), nps-calculator (₹1.14 crore ✓).
- PARTIAL: gpa-calculator (no credit hours; empty course counts as 0 — 4.0+3.0 → 2.33 not 3.5); ovulation-calculator (day-of-month only, no calendar date output); ohms-law-calculator (no solve-for-current mode); debt-payoff-calculator (single debt only, no avalanche/snowball despite the title); gst-calculator (add-GST only, no remove mode).
- FAIL: pregnancy-calculator (no last-period date input, never outputs a due date — only trimester/weeks-remaining).
gpa-calculator, grade-calculator, test-grade-calculator, final-grade-calculator, macro-calculator, bac-calculator, water-intake-calculator, one-rep-max-calculator, body-fat-calculator, pregnancy-calculator, ovulation-calculator, ohms-law-calculator, square-footage-calculator, probability-calculator, debt-payoff-calculator, retirement-calculator, rent-vs-buy-calculator, income-tax-calculator, gst-calculator, hra-calculator, gratuity-calculator, fd-calculator, ppf-calculator, nps-calculator

## HCALC-2 — Calculators (HandoffCalcDeviceTools) (ran 10:57–11:00 IST, Env 1)
**10 PASS, 5 PARTIAL, 0 FAIL, 2 UNPROVEN.**
- PASS: attendance-calculator (80%, "miss 3 more classes" ✓), hours-calculator (8.5 hrs ✓), days-until (20 days ✓), etsy-fee-calculator ($9.95 ✓), paypal-fee-calculator ($3.98 at displayed 3.49% ✓), amazon-fba-calculator (60% margin ✓), speaker-test, reaction-time-test, mouse-test, spacebar-counter.
- PARTIAL: cgpa-calculator (empty Semester 3 counts as 0 — 9.0+8.0 → 5.67 not 8.5); amortization-schedule (figures correct, CSV verified, but no on-page schedule table); currency-converter (no currency selectors, no live rate — manual rate only); military-time-converter (24h→12h only, no reverse); timezone-meeting-planner (negative offsets stripped — "-5" becomes "5").
- UNPROVEN: webcam-test, mic-test (need camera/mic hardware the cloud browser lacks).
cgpa-calculator, attendance-calculator, hours-calculator, days-until, amortization-schedule, currency-converter, military-time-converter, etsy-fee-calculator, paypal-fee-calculator, amazon-fba-calculator, timezone-meeting-planner, webcam-test, mic-test, speaker-test, reaction-time-test, mouse-test, spacebar-counter

## TEXT-1 — Text & Markdown (JellykitTextTools) (ran 10:32–10:40 IST, Env 2)
**12 PASS, 7 PARTIAL, 2 FAIL, 0 UNPROVEN.**
- PASS: bold-text-generator, bubble-text, cursive-text-generator, extract-emails, extract-hashtags, extract-numbers, extract-urls, fancy-to-plain-text, find-replace, hashtag-formatter, italic-text-generator, kebab-case. Copy verified working on every tool.
- PARTIAL: caption-formatter (barely formats — collapses blank lines, glues words); constant-case + dot-case (punctuation "," and "!" retained instead of stripped); extract-mentions (false positive "@example" from emails); extract-phone-numbers (US formats work, Indian "+91 98765 43210" missed); fancy-text-generator (single bold style only, identical to bold-text-generator, no variants); html-to-markdown (headings/bold ok, but list items run together with no bullets and links lose their URL).
- FAIL: duplicate-word-finder (output = input verbatim, no duplicates found); line-break-formatter (DELETES all line breaks, glues lines without a space — destructive).
- Note: none of the 21 pages has a file-upload control (paste/type only).

## WAVE 1 TOTALS (7 batches, 134 tools): 67 PASS, 29 PARTIAL, 36 FAIL, 2 UNPROVEN.
bold-text-generator, bubble-text, caption-formatter, constant-case, cursive-text-generator, dot-case, duplicate-word-finder, extract-emails, extract-hashtags, extract-mentions, extract-numbers, extract-phone-numbers, extract-urls, fancy-text-generator, fancy-to-plain-text, find-replace, hashtag-formatter, html-to-markdown, italic-text-generator, kebab-case, line-break-formatter

## TEXT-2 — Text & Markdown (JellykitTextTools) (ran 10:38–10:42 IST, Env 2)
**13 PASS, 5 PARTIAL, 3 FAIL, 0 UNPROVEN.**
- PASS: line-counter, line-numbers, markdown-editor, markdown-link-extractor, markdown-preview, morse-code (SOS → "... --- ..."), pascal-case, reading-time, remove-duplicate-lines, remove-empty-lines, remove-extra-spaces, reverse-lines, rot13.
- PARTIAL: lorem-ipsum (correct classic text, no paragraph/word controls, no Generate button); markdown-diff (diff correct, no Copy/Download to export it); markdown-formatter (only renders a preview, no reformatted source); markdown-toc (headings listed but flat — no indentation, no anchor links); path-case (punctuation not stripped).
- FAIL: paragraph-counter (no paragraph count anywhere — stats show words/chars/lines only); quote-generator (echoes input, never generates a quote); repeated-phrase-finder (echoes input, "the cat sat" ×3 not listed).
- Systemic: all tools share one generic template (stats bar + Copy/Download/Apply); several are the same echo/preview with a different label.
line-counter, line-numbers, lorem-ipsum, markdown-diff, markdown-editor, markdown-formatter, markdown-link-extractor, markdown-preview, markdown-toc, morse-code, paragraph-counter, pascal-case, path-case, quote-generator, reading-time, remove-duplicate-lines, remove-empty-lines, remove-extra-spaces, repeated-phrase-finder, reverse-lines, rot13

## TEXT-3 — Text & Markdown (JellykitTextTools) (ran 10:44–10:51 IST, Env 1)
**12 PASS, 7 PARTIAL, 2 FAIL, 0 UNPROVEN.**
- PASS: sentence-case, sentence-counter, shuffle-lines, slug-generator, smart-quotes, sort-lines, strikethrough-text, strip-html-tags, title-case, trim-whitespace, uppercase, whitespace-visualizer. Download verified on 20/21 tools.
- PARTIAL: snake-case (punctuation kept — "hello_world,_this_is_a_zeropdf_test_123!"); social-character-counter (no platform limits at all — just the generic counter); text-analyzer (counts only, no analysis); text-diff (line-level only, no Copy/Download despite claiming it); text-redactor (email redacted, phone left visible, no custom patterns); thread-splitter (splits mid-word "…this is a Z" / "eroPDF…"); upside-down-text (plain reversal, no flipped glyphs).
- FAIL: small-caps-text (output identical to input — no small-caps glyphs); text-cleaner (messy input returned byte-identical — no cleaning at all).

## WAVE 3 TOTALS (7 batches, 124 tools): 78 PASS, 21 PARTIAL, 23 FAIL, 2 UNPROVEN.
## CUMULATIVE (waves 1–3, 392 tools): 201 PASS, 93 PARTIAL, 94 FAIL, 4 UNPROVEN.
sentence-case, sentence-counter, shuffle-lines, slug-generator, small-caps-text, smart-quotes, snake-case, social-character-counter, sort-lines, strikethrough-text, strip-html-tags, text-analyzer, text-cleaner, text-diff, text-redactor, thread-splitter, title-case, trim-whitespace, uppercase, upside-down-text, whitespace-visualizer

## DESIGN-1 — CSS & Color Design (JellykitDesignCssTools) (ran 10:32–10:36 IST, Env 1)
**3 PASS, 4 PARTIAL, 10 FAIL, 0 UNPROVEN.**
- PASS: border-radius, clamp-generator, css-shadow.
- PARTIAL: aspect-ratio (correct 16:9/4:3 but no copy/download); contrast-checker (17.74:1 correct, no copy/download); css-button-generator (valid gradient button CSS, no text/padding/hover controls); glassmorphism-generator (genuine glass CSS + blur slider, but preview renders opaque dark box, no opacity control).
- FAIL: color-blindness-simulator, css-blob-generator, css-noise-generator, css-pattern-generator, css-playground, font-inspector, font-pairing (all just the generic gradient/radius/shadow panel — named feature entirely absent); css-formatter + css-minifier (copy button copies input unchanged, no formatting/minifying); dpi-calculator (identical to aspect-ratio, no PPI computation).
- Systemic: only three working templates reused under wrong names (gradient panel, width/height calculator, textbox-with-copy). No tool offered a download.
aspect-ratio, border-radius, clamp-generator, color-blindness-simulator, contrast-checker, css-blob-generator, css-button-generator, css-formatter, css-minifier, css-noise-generator, css-pattern-generator, css-playground, css-shadow, dpi-calculator, font-inspector, font-pairing, glassmorphism-generator

## DESIGN-2 — CSS & Color Design (JellykitDesignCssTools) (ran 10:38–10:40 IST, Env 1)
**1 PASS, 7 PARTIAL, 9 FAIL, 0 UNPROVEN.**
- PASS: px-to-rem (16px = 1rem, 32px = 2rem).
- PARTIAL: neo-brutalism-generator (core hard-shadow CSS present, but Angle/Blur/Offset sliders do nothing; preview gradient ≠ solid CSS); resolution-calculator (correct MP math, no copy/download); responsive-font-calculator (clamp works, min/max/viewport inputs missing); svg-optimizer (131 B → 123 B, shallow — no hex shortening, no self-closing, no % saved); svg-tools (same single SVG widget, no suite); text-shadow-generator (real text-shadow, no offset-X/text input/layers); viewport-calculator (live 1920×1000 readout correct, no px↔vw/vh conversion).
- FAIL: grid-calculator, mesh-gradient-generator, neumorphism-generator, noise-texture-generator, palette-generator, pattern-generator (all the generic gradient panel — named feature absent); spacing-calculator + type-scale (px-to-rem duplicates, no scale/ratio); svg-inspector (is an optimiser/exporter, no element tree/attributes — PNG export itself works, 17 KB).
- Systemic: only 4 distinct widgets power all 17 tools (gradient panel ×7, aspect-ratio widget ×3, px→rem widget ×4, SVG textarea ×3). No file-upload control on any page.
grid-calculator, mesh-gradient-generator, neo-brutalism-generator, neumorphism-generator, noise-texture-generator, palette-generator, pattern-generator, px-to-rem, resolution-calculator, responsive-font-calculator, spacing-calculator, svg-inspector, svg-optimizer, svg-tools, text-shadow-generator, type-scale, viewport-calculator

## IMG-1 — Image & Design (JellykitImageStudio) (ran 10:32–10:36 IST, Env 2)
**8 PASS, 2 PARTIAL, 0 FAIL, 2 UNPROVEN.**
- PASS: add-caption, add-text-to-image, app-icon-generator (7 sizes ZIP), barcode-generator, batch-compress, batch-convert, batch-images, batch-resize.
- PARTIAL: background-generator (only re-encodes to WebP, no background controls, preview unchanged); batch-crop (no crop-region/position/aspect control — only Width/Height).
- UNPROVEN: avif-to-jpg, avif-to-png (no AVIF fixture; AVIF not even listed in Supported Input).
- Note: most tools share one generic image-workspace template.
add-caption, add-text-to-image, app-icon-generator, avif-to-jpg, avif-to-png, background-generator, barcode-generator, batch-compress, batch-convert, batch-crop, batch-images, batch-resize

## IMG-2 — Image & Design (JellykitImageStudio) (ran 10:38–10:42 IST, Env 2)
**8 PASS, 4 PARTIAL, 0 FAIL, 0 UNPROVEN.**
- PASS: batch-rotate, bmp-to-png (1.37 MB → 15 KB), browser-mockup, circle-crop, code-to-image (no syntax highlighting), color-extractor (palette matches the test image exactly), contact-sheet (2 images, 840 KB), ean-barcode.
- PARTIAL: blur-image (looks blurred but NO blur-strength control — fixed); colorize-image (fixed pinkish tint only, no tint choice, no B&W→color); duotone-generator (fixed blue two-tone, no color pickers); edge-detection (output is a thresholded silhouette, NOT an edge map — no thin outlines, no threshold control).
- Systemic: 9/12 share one generic workspace (format/width/height/quality/rotate/flip) with only a fixed built-in effect per tool — no tool-specific settings.
batch-rotate, blur-image, bmp-to-png, browser-mockup, circle-crop, code-to-image, color-extractor, colorize-image, contact-sheet, duotone-generator, ean-barcode, edge-detection

## IMG-3 — Image & Design (JellykitImageStudio) (ran 10:44–10:49 IST, Env 2)
**7 PASS, 2 PARTIAL, 3 FAIL, 0 UNPROVEN.**
- PASS: emboss-image, exif-remover (re-encode drops EXIF), favicon-generator (7 sizes ZIP), film-grain, gamma-correction, gif-to-png, grayscale-image. (Most have no tool-specific control — fixed effect only.)
- PARTIAL: exif-viewer (generic file properties only, NO EXIF tags at all, bogus "Last Modified: 1970-01-01"); green-screen-remover (real Tolerance slider, 0% correct for the non-green sample — but no color picker despite the status telling the user to pick one, actual green removal unproven).
- FAIL: gif-frames (single still, no frame extraction), gif-maker (single-file input, no animated GIF), gif-maker-media (identical to gif-maker, no media input).
- Systemic: 10/12 share one generic image-studio template; the three GIF tools are a broken cluster — none produces or extracts animated GIF frames.
emboss-image, exif-remover, exif-viewer, favicon-generator, film-grain, gamma-correction, gif-frames, gif-maker, gif-maker-media, gif-to-png, grayscale-image, green-screen-remover

## IMG-4 — Image & Design (JellykitImageStudio) (ran 10:51–10:55 IST, Env 1)
**6 PASS, 3 PARTIAL, 3 FAIL, 0 UNPROVEN.**
- PASS: image-border (fixed border, works), image-combine (2 images side by side, 840 KB), image-compare (working before/after slider), image-convert (PNG→JPEG ✓), image-dimensions (genuine inspector), image-flip (genuinely mirrored).
- PARTIAL: halftone-generator (no dot pattern — just grayscale); hue-shift (preview IS hue-shifted but no slider — fixed amount); image-color-blindness (colour-shifted but no protanopia/deuteranopia/tritanopia selector, type never named).
- FAIL: image-crop (no crop region selectable — just a WebP re-encode), image-effects (no effect selector, preview identical), image-filters (same — no filter, no visible change).
- Systemic: most tools share one generic template with a per-tool fixed effect; 6/12 lack their named control/effect or apply it only as a fixed preset.
halftone-generator, hue-shift, image-border, image-color-blindness, image-combine, image-compare, image-convert, image-crop, image-dimensions, image-effects, image-filters, image-flip

## IMG-5 — Image & Design (JellykitImageStudio) (ran 10:51–10:55 IST, Env 2)
**7 PASS, 5 PARTIAL, 0 FAIL, 0 UNPROVEN.**
- PASS: image-optimizer, image-palette, image-resize (400×300 ✓), image-rotate (dimensions swap confirms), image-to-ascii (genuine ASCII art), image-to-base64 (real PNG data URI), image-transform.
- PARTIAL: image-metadata (generic file properties only, bogus "Last Modified: 1970-01-01", no EXIF); image-pixelate (no pixel-size control, preview is the sharp original — just a WebP conversion); image-redact (no region selection, face fully visible — just a format conversion); image-split (single download of the whole image, no tiles); image-to-ico (delivers a ZIP, not a .ico file; ZIP contents unverified).
- Systemic: 9/12 share one identical generic engine; pixelate/redact/split have no controls or effect for their named feature.
image-metadata, image-optimizer, image-palette, image-pixelate, image-redact, image-resize, image-rotate, image-split, image-to-ascii, image-to-base64, image-to-ico, image-transform

## IMG-6 — Image & Design (JellykitImageStudio) (ran 10:57–11:01 IST, Env 2)
**10 PASS, 2 PARTIAL, 0 FAIL, 0 UNPROVEN.**
- PASS: image-watermark ("ZeroPDF" visible ✓), instagram-post-image (1080×1080 ✓), instagram-story-image (1080×1920 ✓), invert-image (visibly inverted ✓), jpg-to-png (799 KB PNG ✓), jpg-to-webp (44 KB ✓), linkedin-banner-image (1584×396 ✓), linkedin-post-image (1200×627 ✓), macos-window-frame, meme-generator (TOP/BOTTOM text ✓).
- PARTIAL: image-viewer (no download button at all despite "How to use" promising one); laptop-mockup (shows a macOS window frame, not a laptop — byte-identical output to macos-window-frame, no mockup options).
image-viewer, image-watermark, instagram-post-image, instagram-story-image, invert-image, jpg-to-png, jpg-to-webp, laptop-mockup, linkedin-banner-image, linkedin-post-image, macos-window-frame, meme-generator

## IMG-7 — Image & Design (JellykitImageStudio) (ran 10:57–11:02 IST, Env 1)
**6 PASS, 3 PARTIAL, 3 FAIL, 0 UNPROVEN.**
- PASS: photo-to-sketch (real sketch-like portrait ✓), placeholder-image (600×400 ✓), png-to-jpg (JPEG verified ✓), png-to-webp (WebP ✓), profile-picture-maker (square crop ✓), remove-white-background (26.9% transparent ✓).
- PARTIAL: og-image-maker (correct 1200×630 but no title-text field); phone-mockup (browser-window frame, not a phone); remove-metadata (no confirmation of what was stripped; output .jpeg despite WebP selected).
- FAIL: pixel-art-maker (no pixel-size control, preview is the smooth original); posterize-image (no banding, no levels control); qr-scanner (accepts the QR image but never decodes it — offers a WebP conversion instead).
og-image-maker, phone-mockup, photo-to-sketch, pixel-art-maker, placeholder-image, png-to-jpg, png-to-webp, posterize-image, profile-picture-maker, qr-scanner, remove-metadata, remove-white-background

## IMG-8 — Image & Design (JellykitImageStudio) (ran 11:04–11:08 IST, Env 1)
**6 PASS, 5 PARTIAL, 1 FAIL, 0 UNPROVEN.**
- PASS: screenshot-stitch-horizontal (1600×1200 ✓), screenshot-stitch-vertical (800×1800 ✓), screenshot-studio, sepia-filter, signature-extractor (18.2% transparent ✓), solarize-image.
- PARTIAL: rounded-corners (no radius control; preview corners still square); sharpen-image (no strength control, no visible sharpening); social-image-maker (no presets, no text — just a converter); social-image-resizer (resizing works but no presets); sprite-sheet-generator (side-by-side combine only, no grid/metadata).
- FAIL: svg-to-png (rejects drawing.svg — "Could not identify the image format" — despite SVG being its named input).
rounded-corners, screenshot-stitch-horizontal, screenshot-stitch-vertical, screenshot-studio, sepia-filter, sharpen-image, signature-extractor, social-image-maker, social-image-resizer, solarize-image, sprite-sheet-generator, svg-to-png

## IMG-9 — Image & Design (JellykitImageStudio) (ran 11:04–11:08 IST, Env 2)
**5 PASS, 3 PARTIAL, 3 FAIL, 1 UNPROVEN.**
- PASS: upc-barcode (5901234123457 ✓), webp-to-jpg (JPEG verified ✓), webp-to-png (PNG verified ✓), wifi-qr (standard WiFi-QR payload ✓), x-header-image (1500×500 ✓).
- PARTIAL: threshold-image (fixed threshold, no control); vcard-qr (QR generated but encoded vCard is a single line with no breaks — unparseable as a contact); windows-window-frame (macOS-style frame, not Windows).
- FAIL: text-favicon (no text input at all — just a converter); video-to-gif (clip.mp4 rejected — "Could not identify the image format"; no GIF option); vignette-effect (no vignette control, no darkening — plain conversion).
- UNPROVEN: webcam-photo (needs a live camera; page shows no camera UI at all).
text-favicon, threshold-image, upc-barcode, vcard-qr, video-to-gif, vignette-effect, webcam-photo, webp-to-jpg, webp-to-png, wifi-qr, windows-window-frame, x-header-image

## IMG-10 — Image & Design (JellykitImageStudio) (ran 11:04–11:06 IST, Env 1)
**3 PASS, 0 PARTIAL, 0 FAIL, 0 UNPROVEN.**
- PASS: x-post-image (1600×900 ✓), youtube-banner-image (2560×1440 ✓), youtube-thumbnail-image (1280×720 ✓ — download capture blocked by browser "download_capture_busy", not a site error).
- Note: none of the three has a text-overlay control — text overlay is a separate tool ("Add Text To Image").
x-post-image, youtube-banner-image, youtube-thumbnail-image

## HMEDIA-1 — Media/Viewers (HandoffMediaViewerTools) (ran 11:04–11:07 IST, Env 2)
**5 PASS, 1 PARTIAL, 0 FAIL, 6 UNPROVEN.**
- PASS: image-upscaler (2× → 1600×1200 ✓), png-to-svg, jpg-to-svg, image-to-svg (identical output to png-to-svg — same tracing engine), photo-collage-maker.
- PARTIAL: jpg-to-jxl (exports 72.5 KB but the download's name/format could not be confirmed as .jxl).
- UNPROVEN: jxl-to-jpg, psd-to-png, step-viewer, dwg-viewer, dxf-viewer, stl-viewer (all need fixture files — .jxl/.psd/.step/.dwg/.dxf/.stl — none provided; pages load cleanly).
image-upscaler, png-to-svg, jpg-to-svg, image-to-svg, jxl-to-jpg, jpg-to-jxl, photo-collage-maker, psd-to-png, step-viewer, dwg-viewer, dxf-viewer, stl-viewer

## HMEDIA-2 — Media/Viewers (HandoffMediaViewerTools) (ran 11:04–11:08 IST, Env 1)
**4 PASS, 1 PARTIAL, 0 FAIL, 7 UNPROVEN.**
- PASS: epub-reader (renders chapter text ✓), xlsx-to-csv (22 B CSV with the sheet's data ✓), xlsx-viewer (same engine as xlsx-to-csv), json-to-excel (16 KB .xlsx ✓).
- PARTIAL: geojson-editor (validates correctly but a single Point feature renders as a black map — only LineStrings show).
- UNPROVEN: dicom-viewer, nifti-viewer, gpx-viewer, gerber-viewer, rar-extractor, 7z-extractor (need .dcm/.nii/.gpx/.gbr/.rar/.7z files — none provided); bank-statement-to-csv (needs a bank-statement PDF; correctly rejected the CSV as "Invalid PDF structure").
dicom-viewer, nifti-viewer, gpx-viewer, geojson-editor, gerber-viewer, epub-reader, rar-extractor, 7z-extractor, bank-statement-to-csv, xlsx-to-csv, xlsx-viewer, json-to-excel

## HMEDIA-3 — Media/Viewers (HandoffMediaViewerTools) (ran 11:04–11:08 IST, Env 2)
**3 PASS, 1 PARTIAL, 1 FAIL, 1 UNPROVEN.**
- PASS: docx-to-markdown (full text ✓), markdown-to-docx (8 KB .docx ✓), youtube-thumbnail-downloader (all 4 sizes fetched, maxres 64 KB ✓).
- PARTIAL: pdf-to-pdfa (no download button; claims "archival-normalized" only — no PDF/A conformance level, no XMP/OutputIntent, so real PDF/A compliance is unverified).
- FAIL: barcode-scanner (relies solely on native BarcodeDetector — absent in this browser — no fallback decoder; only a manual EAN/UPC checksum verifier works).
- UNPROVEN: font-viewer (needs a TTF/OTF/WOFF2 file — none provided, no built-in sample).
docx-to-markdown, markdown-to-docx, pdf-to-pdfa, barcode-scanner, youtube-thumbnail-downloader, font-viewer

## PDF-1 — PDF family (Essential/Edit/Security/Convert-from-PDF) (ran 10:32–10:36 IST, Env 1)
**10 PASS, 2 PARTIAL, 0 FAIL, 0 UNPROVEN.**
- PASS: workflow (4 KB), extract-pdf-pages (1-2 → 2 KB), organize-pages (reorder works, 3 KB), crop-resize-pdf (5 KB), pdf-to-zip (2 PDFs → 6 KB ZIP), split-pdf-by-size (deck → 8 parts under 500 KB), split-pdf-in-half (4 KB ZIP), split-pdf-by-text (SECRET-12345 → 3 parts), multiple-pages-per-sheet (4-up, 5 KB), flip-pdf (mirrored, 186 KB — ~58× input size, likely rasterized not vector-mirrored).
- PARTIAL: pdf-size-analyzer (counts only — no byte-size breakdown by images/fonts/streams/metadata as promised); split-pdf-by-bookmarks (deck → 1 part = whole file unsplit; no bookmark count/list shown, neither test file known to have bookmarks).
workflow, pdf-size-analyzer, extract-pdf-pages, organize-pages, crop-resize-pdf, pdf-to-zip, split-pdf-by-size, split-pdf-in-half, split-pdf-by-bookmarks, split-pdf-by-text, multiple-pages-per-sheet, flip-pdf

## PDF-2 — PDF family (Essential/Edit/Security/Convert-from-PDF) (ran 10:38–10:43 IST, Env 1)
**5 PASS, 7 PARTIAL, 0 FAIL, 0 UNPROVEN.**
- PASS: alternate-mix-pdf (interleaved, 4 KB); compress-pdf-to-500kb (384.6 KB under target); compress-pdf-to-1mb (830.4 KB under target); compress-pdf-to-2mb (1.58 MB under target); pdf-compress (2.75 MB → 1.93 MB, -30%).
- PARTIAL: compress-pdf-to-50kb / 100kb / 200kb / 300kb — ALL produce the identical 384.6 KB output (7.7× / 3.85× / 1.9× / 1.28× over target; target ignored at small sizes); pdf-attachments (is a structure inspector, no way to attach a file, no download); pdf-booklet (4-up layout only, not true booklet imposition — no reordering for folding); pdf-color-space (analysis only, reports NO color-space data at all, no conversion, no download).
- Systemic: the compress-to-* family shares one engine with a floor around 384 KB for this deck.
alternate-mix-pdf, compress-pdf-to-50kb, compress-pdf-to-100kb, compress-pdf-to-200kb, compress-pdf-to-300kb, compress-pdf-to-500kb, compress-pdf-to-1mb, compress-pdf-to-2mb, pdf-attachments, pdf-booklet, pdf-color-space, pdf-compress

## PDF-3 — PDF family (Essential/Edit/Security/Convert-from-PDF) (ran 10:44–10:49 IST, Env 1)
**9 PASS, 1 PARTIAL, 2 FAIL, 0 UNPROVEN.**
- PASS: pdf-crop, pdf-delete-pages (range 2 → 1.7 KB), pdf-duplicate (6 pages), pdf-extract (1,3 → 2 pages), pdf-inspector (counts + recommendation), pdf-interleave, pdf-margins, pdf-n-up (2-up), pdf-organizer (reorder works).
- PARTIAL: pdf-fonts (counts only — never lists a font name or per-font page usage, though the description promises exactly that).
- FAIL: pdf-delete-blank (no blank-page detection at all — just deletes the typed range; on 3 text pages it still says "No pages left"); pdf-extract-odd-even (plain extract-by-range, identical to pdf-extract — no odd/even selector, no split into two files).
- Note: pdf-margins and pdf-crop appear to be the same underlying tool (identical UI/status/filename).
pdf-crop, pdf-delete-blank, pdf-delete-pages, pdf-duplicate, pdf-extract, pdf-extract-odd-even, pdf-fonts, pdf-inspector, pdf-interleave, pdf-margins, pdf-n-up, pdf-organizer

## PDF-4 — PDF family (Essential/Edit/Security/Convert-from-PDF) (ran 10:51–10:54 IST, Env 1)
**8 PASS, 2 PARTIAL, 2 FAIL, 0 UNPROVEN.**
- PASS: pdf-page-counter (34 pages ✓), pdf-presentation (organizer, not a slideshow), pdf-reorder, pdf-resize, pdf-reverse, pdf-rotate, pdf-split (ZIP), pdf-studio (workflow chain: compress + page numbers).
- PARTIAL: pdf-structure (generic counts only — no outline, font names, object tree); pdf-viewer (does NOT render pages — cards only; organize-and-save works).
- FAIL: pdf-page-dimensions (no dimensions shown at all — no points/inches/mm); pdf-version (no version number shown anywhere).
- Systemic: the four analysis tools all render the identical generic "Analysis complete" stats block; only Page Counter delivers its named metric.
pdf-page-counter, pdf-page-dimensions, pdf-presentation, pdf-reorder, pdf-resize, pdf-reverse, pdf-rotate, pdf-split, pdf-structure, pdf-studio, pdf-version, pdf-viewer

## PDF-5 — PDF family (Essential/Edit/Security/Convert-from-PDF) (ran 10:57–11:02 IST, Env 2)
**9 PASS, 1 PARTIAL, 1 FAIL, 1 UNPROVEN.**
- PASS: page-numbers, headers-footers, flatten-pdf, invert-pdf (3.2 KB → 162 KB rasterized), bates-numbering, pdf-add-date, pdf-annotate (annotation visibly placed ✓), pdf-bates, pdf-flatten.
- PARTIAL: fill-pdf-form (correctly reports no AcroForm fields; field-filling itself unverified — no fillable PDF provided).
- FAIL: pdf-word-counter (returns file-size/structure analysis only — no word count anywhere).
- UNPROVEN: thumbmark-generator (is a thumbprint-photo → transparent PNG tool, not a PDF tool; PDF input errors; no thumbprint photo provided).
- Duplication: page-numbers / headers-footers / pdf-add-date share one header-footer UI and output name; bates-numbering = pdf-bates; flatten-pdf = pdf-flatten.
pdf-word-counter, thumbmark-generator, fill-pdf-form, page-numbers, headers-footers, flatten-pdf, invert-pdf, bates-numbering, pdf-add-date, pdf-annotate, pdf-bates, pdf-flatten

## PDF-6 — PDF family (Essential/Edit/Security/Convert-from-PDF) (ran 10:57–11:03 IST, Env 1)
**9 PASS, 1 PARTIAL, 0 FAIL, 2 UNPROVEN.**
- PASS: pdf-header-footer, pdf-page-numbers, pdf-sign (cryptographic, cert 311CB51CE5C9…), pdf-watermark, encrypt-pdf, auto-redact-pii (3 emails across 3 pages in one run ✓), privacy-scanner, redaction-checker, pdf-signature-checker (correct negative case).
- PARTIAL: pdf-redact (finds 3 matches but redacts only ONE page per run — no redact-all; pages 2–3 still contain SECRET-12345).
- UNPROVEN: remove-password, unlock-pdf (encrypted output cannot be re-uploaded in the cloud browser to verify decryption).
- Duplication: pdf-header-footer = pdf-page-numbers; remove-password ≈ unlock-pdf. Main Download button on Security pages repeatedly fails first capture — the toast's duplicate button works.
pdf-header-footer, pdf-page-numbers, pdf-redact, pdf-sign, pdf-watermark, encrypt-pdf, remove-password, unlock-pdf, auto-redact-pii, privacy-scanner, redaction-checker, pdf-signature-checker

## PDF-7 — PDF family (Essential/Edit/Security/Convert-from-PDF) (ran 11:04–11:15 IST, Env 1)
**8 PASS, 4 PARTIAL, 0 FAIL, 0 UNPROVEN.**
- PASS: fingerprint-pdf (SHA-256/SHA-1/MD5 ✓), edit-pdf-metadata (Title "Audit Test", Author "ZeroPDF" verified in the file ✓), pdf-change-password, pdf-protect (genuinely encrypted — /Encrypt + /Standard, opens with "test123" ✓), pdf-remove-metadata (all 5 fields emptied ✓), pdf-signature-inspector, pdf-to-csv (real CSV, 15 rows, SECRET-12345 on all pages ✓), pdf-to-pptx (genuine 34-slide .pptx, PK magic + [Content_Types].xml ✓ — slides are rasterized images, no text layer).
- PARTIAL: pdf-restrict (no restriction controls — identical to pdf-protect); pdf-unlock (works on unencrypted input but output is 194.8 KB vs 3.2 KB input; real unlock untested); pdf-to-tiff (delivers PNGs, not TIFFs — 1653×2338 px each); extract-images (34 page renders, 0 of the deck's 76 embedded images extracted).

## WAVE 6 TOTALS (7 batches, 69 tools): 34 PASS, 15 PARTIAL, 5 FAIL, 15 UNPROVEN.
## CUMULATIVE (waves 1–6, 666 tools): 356 PASS, 156 PARTIAL, 125 FAIL, 29 UNPROVEN.
fingerprint-pdf, edit-pdf-metadata, pdf-change-password, pdf-protect, pdf-remove-metadata, pdf-restrict, pdf-unlock, pdf-signature-inspector, pdf-to-tiff, extract-images, pdf-to-csv, pdf-to-pptx

## PDF-8 — PDF family (Essential/Edit/Security/Convert-from-PDF) (ran 11:16–11:21 IST, Env 1)
**7 PASS, 2 PARTIAL, 1 FAIL, 1 UNPROVEN.**
- PASS: extract-text (SECRET-12345 found on all pages ✓), pdf-to-html, pdf-to-epub, pdf-to-handwriting, text-to-handwriting, pdf-screenshot, pdf-to-images.
- PARTIAL: pdf-images (renders pages as JPGs — same as extract-images, not embedded images); pdf-to-webp (delivers PNGs — byte-identical to pdf-screenshot, no WebP at all).
- FAIL: handwriting-to-pdf ("Conversion failed." twice, no output).
- UNPROVEN: pdf-to-audio (read-aloud only, no audio file; speech not audible in this browser).
extract-text, pdf-to-html, pdf-to-epub, pdf-to-audio, pdf-to-handwriting, text-to-handwriting, handwriting-to-pdf, pdf-images, pdf-screenshot, pdf-to-images, pdf-to-webp

## MISC-1 — Business/Trends/Social/Extra/AI (ran 10:57–11:03 IST, Env 2)
**11 PASS, 6 PARTIAL, 2 FAIL, 1 UNPROVEN.**
- PASS: gst-filing-prep (GST portal bundle under 5 MB ✓), pos-billing (₹1770 ✓), scan-to-pdf, bill-generator, invoice-generator (₹5900 ✓), invoice-hours, receipt-generator, pdf-to-markdown (SECRET-12345 ✓), pdf-table-extractor (0 rows — correct), pdf-bookmark-viewer (no bookmarks — correct), json-to-yaml (real YAML ✓).
- PARTIAL: collab-whiteboard (local drawing + PNG export work, no room/share/peer UI); credit-note, expense-report, packing-slip, proforma-invoice, purchase-order (all output a generic GST invoice, not their named document — packing slip charges tax, expense report adds 18% GST).
- FAIL: mermaid-diagram-editor (echoes input, no diagram); latex-math-renderer (echoes "E=mc^2", no typesetting).
- UNPROVEN: p2p-share (real WebRTC offer generated; transfer needs a second peer).
- Systemic: 9 document tools share one GST-invoice engine with identical fields.
gst-filing-prep, pos-billing, p2p-share, collab-whiteboard, scan-to-pdf, bill-generator, credit-note, expense-report, invoice-generator, invoice-hours, packing-slip, proforma-invoice, purchase-order, receipt-generator, pdf-to-markdown, pdf-table-extractor, pdf-bookmark-viewer, mermaid-diagram-editor, latex-math-renderer, json-to-yaml

## MISC-2 — Business/Trends/Social/Extra/AI (ran 10:57–11:03 IST, Env 1)
**9 PASS, 3 PARTIAL, 7 FAIL, 1 UNPROVEN.**
- PASS: yaml-to-json, toml-to-json, subnet-cidr-visualizer, sitemap-xml-generator, svg-wave-generator, svg-blob-generator, tailwind-shade-generator (full 50–950 scale ✓), luhn-card-validator, iban-format-validator.
- PARTIAL: password-entropy-analyzer ("password123" = "Moderate", no crack-time shown); meta-og-serp-preview (Google preview works, no OG/X card preview); ics-calendar-generator (valid .ics but SUMMARY hardcoded to the site title, not "Team meeting").
- FAIL: xml-to-json, json-to-xml, cron-next-runs, graphql-formatter, openapi-inspector, email-signature-builder (all echo input verbatim); aes-256-gcm-vault (encrypts but has NO decrypt mode — round-trip impossible).
- UNPROVEN: har-network-inspector (needs a .har file — none provided).
- Systemic: 7 generic text tools echo input instead of processing it.

## WAVE 5 TOTALS (7 batches, 105 tools): 64 PASS, 21 PARTIAL, 13 FAIL, 7 UNPROVEN.
## CUMULATIVE (waves 1–5, 597 tools): 322 PASS, 141 PARTIAL, 120 FAIL, 14 UNPROVEN.
yaml-to-json, xml-to-json, json-to-xml, toml-to-json, aes-256-gcm-vault, password-entropy-analyzer, subnet-cidr-visualizer, cron-next-runs, graphql-formatter, openapi-inspector, sitemap-xml-generator, meta-og-serp-preview, svg-wave-generator, svg-blob-generator, tailwind-shade-generator, har-network-inspector, ics-calendar-generator, email-signature-builder, luhn-card-validator, iban-format-validator

## MISC-3 — Business/Trends/Social/Extra/AI (ran 11:16–11:27 IST, Env 2)
**3 PASS, 5 PARTIAL, 7 FAIL, 5 UNPROVEN.**
- PASS: bulk-upi-qr, robots-txt-generator, schema-jsonld-generator.
- PARTIAL: git-diff-viewer (plain text echo, no diff rendering); base58-codec (encode "hello"→"Cn8eVZg" ✓, no decode mode); markdown-slide-deck (splits slides but renders raw markdown); exif-gps-inspector (no EXIF/GPS shown — optimizes instead); webp-avif-optimizer (output larger than input, WebP only).
- FAIL: punycode-converter (echoes input); csv-sql-filter (no upload, no SQL input); jpg-to-avif, png-to-avif, webp-to-avif (all emit WebP, no AVIF); svg-to-webp, svg-to-jpg (reject valid SVG — same error as svg-to-png).
- UNPROVEN: pem-cert-inspector (no real cert file), heic-to-jpg, heic-to-png, heic-to-webp, avif-to-webp (no .heic/.avif fixtures).
- Systemic: the site has NO working AVIF encoder in the browser; all three SVG converters reject valid SVG.
git-diff-viewer, base58-codec, punycode-converter, pem-cert-inspector, markdown-slide-deck, csv-sql-filter, exif-gps-inspector, webp-avif-optimizer, bulk-upi-qr, robots-txt-generator, schema-jsonld-generator, heic-to-jpg, heic-to-png, heic-to-webp, jpg-to-avif, png-to-avif, webp-to-avif, avif-to-webp, svg-to-webp, svg-to-jpg

## MISC-4 — Business/Trends/Social/Extra/AI (ran 11:16–11:27 IST, Env 1)
**14 PASS, 3 PARTIAL, 2 FAIL, 1 UNPROVEN.**
- PASS: jfif-to-jpg, jfif-to-png, compress-image-to-50kb (42.3 KB ✓), compress-image-to-100kb, compress-image-to-200kb (re-encodes instead of passing through — same 67.1 KB as the 100 KB tool), instagram-grid-splitter (9 tiles ✓), discord-timestamp-generator, whatsapp-link-generator, typing-speed-test (64 WPM), screen-dead-pixel-test, resume-ats-checker (86% — counts stopword "with" as a keyword), gta6-100-completion-tracker, gta6-pc-spec-checker, gta6-heist-payout-calculator ($220,000/player ✓).
- PARTIAL: cps-click-speed-test (counts clicks, never reports CPS); gta6-countdown-timer (default target 2026-11-19 is already past — shows 0s; mechanism works); gta6-character-bio-generator (one-line identity only, no bio text).
- FAIL: tiff-to-jpg, tiff-to-png (same "Could not identify the image format" error as tiff-to-pdf).
- UNPROVEN: ico-to-png (no .ico fixture).
ico-to-png, tiff-to-jpg, tiff-to-png, jfif-to-jpg, jfif-to-png, compress-image-to-50kb, compress-image-to-100kb, compress-image-to-200kb, instagram-grid-splitter, discord-timestamp-generator, whatsapp-link-generator, typing-speed-test, cps-click-speed-test, screen-dead-pixel-test, resume-ats-checker, gta6-countdown-timer, gta6-100-completion-tracker, gta6-pc-spec-checker, gta6-heist-payout-calculator, gta6-character-bio-generator

## MISC-5 — Business/Trends/Social/Extra/AI (ran 11:16–11:21 IST, Env 2)
**12 PASS, 7 PARTIAL, 1 FAIL, 0 UNPROVEN.**
- PASS: smart-pdf-parser (SECRET-12345 found ✓), zero-ink-pdf, discord-embed-builder, discord-server-banner-resizer (960×540 ✓), twitch-emote-resizer (6 sizes in ZIP ✓), twitch-overlay-resizer (1920×1080 ✓), telegram-sticker-maker (512×512 WebP ✓), instagram-carousel-splitter, youtube-rpm-earnings-calculator ($200 ✓), saas-mrr-arr-churn-calculator (ARR $120,000 ✓), cloudflare-aws-egress-calculator, gpa-cgpa-to-percentage (80.75% ✓).
- PARTIAL: gta6-map-pin-planner (coordinate list, no map, no export); youtube-timestamp-chapters (no formatting/validation); youtube-title-tag-optimizer (no score/tags); instagram-bio-formatter (no formatting applied); threads-x-thread-maker (splits mid-word); solar-panel-roi-calculator (payback 4166.7 years — wrong maths); ev-vs-petrol-calculator (no comparison, no price inputs).
- FAIL: x-tweet-card-maker (serves the X/LinkedIn Post Formatter instead — no tweet card rendered).
gta6-map-pin-planner, smart-pdf-parser, zero-ink-pdf, discord-embed-builder, discord-server-banner-resizer, twitch-emote-resizer, twitch-overlay-resizer, telegram-sticker-maker, youtube-timestamp-chapters, youtube-title-tag-optimizer, instagram-carousel-splitter, instagram-bio-formatter, threads-x-thread-maker, x-tweet-card-maker, youtube-rpm-earnings-calculator, saas-mrr-arr-churn-calculator, cloudflare-aws-egress-calculator, solar-panel-roi-calculator, ev-vs-petrol-calculator, gpa-cgpa-to-percentage

## MISC-6 — Business/Trends/Social/Extra/AI (ran 11:16–11:27 IST, Env 1)
**16 PASS, 4 PARTIAL, 0 FAIL, 0 UNPROVEN.**
- PASS: gerador-validador-cnpj-alfanumerico, gerador-qr-code-pix (live BR Code payload, CRC 6304B981 ✓), calculadora-salario-liquido-2026 (net R$4,498.49 ✓), calculadora-rescisao-clt (R$11,451.90 — R$0.10 low), calculadora-decimo-terceiro-2026 (R$4,000 ✓), gerador-validador-cpf (both verdicts correct ✓), gerador-link-whatsapp-br, calculadora-ferias-2026 (gross R$5,333.33 ✓ — IRRF R$59.56 conflicts with the salary tool's R$0 under the same exemption), simulador-irrf-2026, e-invoice-xml-viewer (UBL 2.1 extracts correctly), epc-qr-girocode-generator (valid EPC069-12 ✓), us-tariff-landed-cost-calculator ($157.84 — MPF is the $32.71 CBP minimum), us-2026-federal-tax-calculator ($13,170 exact ✓), uk-stamp-duty-calculator-2026 (£5,000 / FTB £0 ✓), iban-validator-calculator (both verdicts correct ✓), houjin-bangou-validator (check-digit rule verified by hand ✓).
- PARTIAL: concrete-paint-tile-calculator (area input only — no tile/concrete, no length/width); sleep-cycle-calculator (static text, no wake-time input); leitor-gerador-boleto-febraban (no Mod-10 validation, no generator); wareki-seireki-converter (Seireki→Wareki only, no reverse).
concrete-paint-tile-calculator, sleep-cycle-calculator, gerador-validador-cnpj-alfanumerico, gerador-qr-code-pix, calculadora-salario-liquido-2026, calculadora-rescisao-clt, calculadora-decimo-terceiro-2026, gerador-validador-cpf, leitor-gerador-boleto-febraban, gerador-link-whatsapp-br, calculadora-ferias-2026, simulador-irrf-2026, e-invoice-xml-viewer, epc-qr-girocode-generator, us-tariff-landed-cost-calculator, us-2026-federal-tax-calculator, uk-stamp-duty-calculator-2026, iban-validator-calculator, wareki-seireki-converter, houjin-bangou-validator

## MISC-7 — Business/Trends/Social/Extra/AI (ran 11:16–11:27 IST, Env 2)
**10 PASS, 9 PARTIAL, 0 FAIL, 1 UNPROVEN.**
- PASS: bsn-elfproef-validator, validador-dni-nie, australia-2026-27-tax-calculator ($22,520 ✓), india-marginal-relief-calculator, mcp-config-builder, llms-txt-generator-validator, local-llm-vram-calculator (4.9 GB ✓), social-thread-grapheme-counter (13 ✓), linkedin-post-formatter, flashcard-maker.
- PARTIAL: korea-4-major-insurance-salary-2026 (rates correct, no net-salary figure); calcolo-codice-fiscale (validator/decoder only, no generation); verificateur-siren-tva-nir (converts to TVA, no valid/invalid verdict); canada-2026-income-tax-calculator (federal only, no province); india-gstin-validator-decoder (state code "22" never named as Chhattisgarh); llm-token-cost-calculator (no GPT-4o row, speculative model names); reels-tiktok-shorts-safe-zone (silently centre-crops landscape image, no export); citation-generator (stray ". ." when Publisher blank); plagiarism-checker (local 4-gram overlap only, no web check).
- UNPROVEN: webgpu-device-benchmark (no WebGPU adapter in this browser).
korea-4-major-insurance-salary-2026, calcolo-codice-fiscale, verificateur-siren-tva-nir, bsn-elfproef-validator, validador-dni-nie, canada-2026-income-tax-calculator, australia-2026-27-tax-calculator, india-gstin-validator-decoder, india-marginal-relief-calculator, llm-token-cost-calculator, mcp-config-builder, llms-txt-generator-validator, reels-tiktok-shorts-safe-zone, local-llm-vram-calculator, webgpu-device-benchmark, social-thread-grapheme-counter, linkedin-post-formatter, citation-generator, plagiarism-checker, flashcard-maker

## MISC-8 — Business/Trends/Social/Extra/AI (ran 11:16–11:35 IST, Env 1)
**16 PASS, 0 PARTIAL, 0 FAIL, 0 UNPROVEN** (best batch of the whole audit — first clean sweep).
- PASS: resume-builder (live preview; export via print dialog), coin-flip (Heads ✓), random-word-generator (8 words; "angel" twice — minor), wheel-spinner (Tacos ✓), anagram-solver (silent/enlist/inlets/tinsel ✓), remove-line-breaks, text-repeater ("hahahahaha" ✓), image-color-picker (#dc3c3c ✓), javascript-minifier, alarm-clock, bar-chart-generator, api-key-generator (zp_live_ + 32 chars ✓), compare-pdfs (5 changed segments ✓), repair-pdf (rebuilt valid file; no damaged-file case tested), pdf-compare (identical to compare-pdfs — duplicate listing), photobaer-studio (full Pro Photo Editor: layers, RAW sliders, histogram, PNG/JPG/WebP export ✓).

## WAVE 7 TOTALS (7 batches, 127 tools): 78 PASS, 30 PARTIAL, 11 FAIL, 8 UNPROVEN.
## CUMULATIVE (waves 1–7, 793 tools — FULL AUDIT COMPLETE): 434 PASS, 186 PARTIAL, 136 FAIL, 37 UNPROVEN.
## FULL AUDIT GRAND TOTAL (929 tools): 793 in waves 1–7 (above) + 136 tested earlier (55 on Dec 4: 25 PASS / 20 PARTIAL / 9 FAIL / 1 duplicate; 83 on Dec 5: 46 PASS / 24 PARTIAL / 8 FAIL / 5 UNPROVEN; 2 overlap: images-to-pdf, text-to-speech).
resume-builder, coin-flip, random-word-generator, wheel-spinner, anagram-solver, remove-line-breaks, text-repeater, image-color-picker, javascript-minifier, alarm-clock, bar-chart-generator, api-key-generator, compare-pdfs, repair-pdf, pdf-compare, photobaer-studio

---

## Complete fix list — `muse changes/full-fix-list.md` (compiled 2026-12-05 ~11:52 IST)
Every live finding from all three audits compiled into one checklist: **428 tools
need work (150 FAIL, 232 PARTIAL, 42 UNPROVEN, 4 PASS with caveats)** — 359 OPEN,
42 UNPROVEN, 21 FIXED (code, re-test pending), 6 DONE (verified live). Per-family
sections with one line per tool (defect + fix hint + status), systemic fixes,
competitor gaps, reverse-engineering notes, fixtures still needed. Counts reconcile
exactly with the wave totals (359 from the 793-tool audit + 41 from the 83-tool test
+ Dec-4 items merged in). Check a box only when the fix lands AND the tool is live
re-tested PASS.

## Update log — this file keeps being updated with the work

- **2026-12-05 ~11:52 IST** — Full fix list compiled: `muse changes/full-fix-list.md` — 428 tools need work (150 FAIL, 232 PARTIAL, 42 UNPROVEN, 4 PASS*); counts reconcile exactly with the wave totals. Reverse-engineering done (see full-fix-list.md RE notes): iHatePDF is fully client-side on pdf.js + pdf-lib + mammoth + docx; Jellykit is a Next.js bundle with no pdf.js/pdf-lib client-side (PDF work is server-side); Sejda is server-side. Fix pass (batch 4) starts now.
- **2026-12-05 ~11:55 IST** — Sejda comparison complete (chemistry PDF in both editors). The "breaks down all layers" defect confirmed exactly: 39 clickable text runs, title shattered into 22 single-letter buttons; drag overlays land ~300–400 px right; edited text double-renders small and truncated. Ranked 19-item editor gap list + 8 missing-tool gaps added to full-fix-list.md. Sejda's own limits found (text editing blocked on scans, rotate refused on edited pages, whiteout partial, no redo, 3 tasks/hour) — our in-place text editing and no-limit local processing are edges to keep.
- **2026-12-05 ~12:00 IST** — New-systems research done (user order): Lamina PDF (Rust/WASM, 100-page report ~215 ms, extraction 428 pp/s — candidate to replace pdf-lib, test first), Indra OCR WASM (layout-aware OCR candidate vs Tesseract), liteparse-wasm (fast PDF parser), ZeroDrop (reference client-side toolkit to study). QR generator rebuild planned on qr-code-styling (proven standard) with our own top-level UI. New requirements added to full-fix-list.md: global loading animation on every tool (shimmer skeleton + status line + progress, 150 ms crossfade) and a design polish pass for the many bad small areas.
- **2026-12-05 ~12:02 IST** — Per user order, full-fix-list.md restructured with a **TOP TO-DO priority list at the very top**: (1) global loading animation, (2) QR generator rebuild, (3) design polish, (4) better-systems research/implementation, (5) batch 4 AV/C2P fixes, (6) PDF editor rebuild, (7) family batches 5–10, (8) competitor gaps, (9) caption/signature wiring, (10) live re-test of every fix. Everything the user asked for is in the md files in order, so nothing gets forgotten.
- **2026-12-05 ~12:05 IST** — **Student Graph Studio added** (user order): new tool to build, spec saved in the repo as `muse changes/student-graph-studio-spec.md` (1,130 lines). Added as TOP TO-DO item 5 in full-fix-list.md plus a "New tools to add" section (P0 scope: bulk X/Y paste, parser, pair validation, preview table, scatter/line/scatter+line, settings, PDF export, CSV import, project JSON; engines JSXGraph + ECharts lazy-loaded; slug `student-graph-studio`, Calculators & Time).
- **2026-12-05 ~12:05 IST** — **Full competitor live audit started** (user order: audit ALL of Jellykit and iHatePDF in the real browser, not just PDFs — the earlier comparison was only a 10 + 7 tool sample). Sitemaps re-fetched live: Jellykit 547 tools in 29 batches of ~20, iHatePDF 91 tools in 6 batches. Plan: `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`. Wave 1 running: JELLY-PDF-1, JELLY-IMAGE-1, JELLY-DEV-1, JELLY-CALC-1, IHATE-1, IHATE-2. Order confirmed by user: finish ALL auditing first, then the big fixing, then re-test everything.
- **2026-12-05 ~12:08 IST** — **JELLY-CALC-1 back: Jellykit deeper on 11 of 20, ours deeper on 1, equal on 3, ours BROKEN on 5** (ascii-converter, binary-converter, code-point-converter, countdown-timer, csv-delimiter-converter — all echo input or lack the named feature). Depth gaps: unit converters need From/To + Swap + all-units table; compound interest needs contributions/frequency/table/chart; calorie needs sex/activity/targets; bill needs live preview; chmod needs checkboxes/presets/umask/command. Full results in `~/workspace/zeropdfs-audit/competitor-live-audit-2026-12-05.md`. Wave 2 started: JELLY-PDF-2, JELLY-IMAGE-2, JELLY-DEV-2, JELLY-CALC-2, IHATE-3, IHATE-4 (files attached up front this time — wave 1 stalled twice on missing file grants). — this file keeps being updated with the work

- **2026-12-05 ~11:36 IST** — File created. Full audit complete: 929 tools live-tested (Dec 4: 55, Dec 5 83-tool test, waves 1–7: 793 — 434 PASS / 186 PARTIAL / 136 FAIL / 37 UNPROVEN). Fix pass (batch 4 onward) not yet started. Caption/signature component built, not yet wired in.

- **2026-12-05 18:06 IST** — **Batch 4 COMPLETE** (`muse changes/4th-changes.md`, deployments up to `76a1e4e3`): all 32 Audio & Video tools + 4 of 5 Convert-to-PDF tools live-verified PASS. Convert-to-PDF: TIFF decodes (UTIF.js, 268 KB PDF), GIF frames → PDF pages (20 pp), ePub/CBZ Download buttons, Word/PowerPoint embed images (28.3 KB / 20.7 KB), Excel slug fixed. Audio: real pitch shift (duration preserved, node-verified freqs), true MP3s (lamejs — ffmpeg does not load in the cloud browser), true 44100 Hz inspector, pitch-preserving tempo, real trim/fade, spectrogram/waveform render, LUFS normalize, honest BPM/key caveats. Video: gif-to-mp4 is a real MP4 (WebCodecs + mp4-muxer), inspector shows H.264/AAC/132 kbps/23.3 fps, crop/frames/thumbnails/joiner all work with downloads. video-compress took 5 re-tests: bitrate floor + lying status → WebCodecs path → `!(await …)?.supported` precedence bug (check always falsy, configure threw) → zero chunks (rVFC chain died silently, finalize crashed on null decoderConfig) → missing VideoFrame duration (muxer rejected chunks) → PASS: real MP4 49.4 KB, 39% smaller, ffprobe-verified H.264 512×288 @ 24 fps + AAC. full-fix-list.md: 36 boxes checked (DONE 6 → 42, OPEN 359 → 323). Still UNPROVEN: audio-to-pdf, screen/voice/webcam recorders, text-to-speech. Next: global loading animation (TOP TO-DO #1).

- **2026-12-05 18:41 IST** — **Global loading animation DONE** (`muse changes/5th-changes.md`, TOP TO-DO #1, deployments `0a89ad36` → `558100a8` → `90da99d4` → `a19c138e`): shared `LoadingState` component (shimmer skeleton in 5 variants, live status line, progress bar, 150 ms fade-in, reduced-motion aware) + `yieldToPaint()` (double-rAF paint yield) + `useBusyJob` hook (600 ms minimum display), wired into all 12 async tool families (20 run sites). Live-verified PASS 3/3 on deployment `90da99d4`: OCR PDF (button "Working…", status "Loading local OCR language engine…", ~40% bar, 3 shimmer lines), Merge PDF ("Processing (100%)…", 6 pages, skeleton still showing after the 70 ms job finished), Audio Spectrogram ("Analysing…", ~15% bar, skeleton block, still greyed ~600–690 ms after click). It took three rounds: round 1 proved the component renders (OCR passed) but fast jobs finished before any paint; round 2's yield fixed merge but the spectrogram's 300 ms synchronous FFT never surfaced its label in 5 DOM waits (ruled out stale cache on the deployment URL itself); round 3's 600 ms minimum made it unmissable. Follow-up on `a19c138e`: spectrogram/waveform now set a live run status ("Rendering spectrogram…") — verified in the bundle; the browser's DOM waits still missed the ~300 ms run-message window (the 600 ms hold shows the completion message), recorded as a cosmetic note in `5th-changes.md`. TOP TO-DO #1 checked in full-fix-list.md. Next in TOP TO-DO order: (2) QR generator rebuild, (3) design polish, (4) new-systems research, (5) Student Graph Studio, then family batches (DEV echo templates first).
- **2026-12-05 ~18:29 IST** — **QR generator rebuild DONE** (`muse changes/6th-changes.md`, TOP TO-DO #2, deployment `5dc6725a`): new `src/components/QrGenerator.tsx` on qr-code-styling — 8 types, EC levels L/M/Q/H, dot styles (Square/Dots/Rounded/Extra rounded/Classy/Classy rounded) + corner squares/dots, code/background colours + gradient dots, export sizes 256–2048, quiet-zone slider, logo upload with auto error-correction bump to H, frames (No frame/Border/Rounded card/Label below), live version readout, scan-safety check. Live-verified PASS 5/5: link QR v2 25×25 with all three scan checks green (decodes back, contrast 17.7:1, quiet zone 4.5 modules), Wi-Fi QR v3 29×29 with correct WIFI: payload, PNG download 25 KB. (Transient note: the scan-safety panel briefly warned while the preview was settling after typing — final settled state all green.) TOP TO-DO #2 checked in full-fix-list.md. Next in TOP TO-DO order: (3) design polish, (4) new-systems research, (5) Student Graph Studio, then family batches (DEV echo templates first).
- **2026-12-05 ~18:49 IST** — **DEV family DONE** (`muse changes/7th-changes.md`, deployments `eaf66aaa` → `39464b12` → `7630fd66`): shared engine `src/lib/devEngine2.ts` + `bip39Words.ts` (2048-word BIP39 list) behind all three DEV components; real AES-256-GCM (PBKDF2 100k) in encrypt/decrypt text+file, real `$2b$` bcrypt (cost 10, compare mode), live TOTP, real Parquet write/read (parquet-wasm + Apache Arrow, CSV → Parquet → CSV round-trip proven), working DuckDB SQL playground. **75 tools live-verified PASS** (crypto 5/5, CSV 8/8, converters 16/16, misc 20/20, extra 8/8, handoff-DEV 20/20 incl. the parquet pair). Three fix-up rounds: csv-sort-filter matched only the sort column; cronExplain had no plain-English sentence; a DropZone stale-closure bug encrypted files with the DEFAULT passphrase instead of the typed one — caught by decrypting the real 108 B artifact offline, fixed via a `secretRef` + paste-listener deps, re-proven by offline decrypt with "test123" (default fails); three hdev tools failed only because OLD if/else branches shadowed the new ones (deleted). **32 tools coded but not live re-tested** (batch-rename, file-compare, folder-inspector, decrypt-file, zip-tool, mock-*, regex-*, http-client, emoji-picker, …) — marked FIXED, re-test owed. Fix-list Totals now: DONE 117 · FIXED 53 · UNPROVEN 40 · OPEN 218 (of 428). Next in TOP TO-DO order: (3) design polish, (4) new-systems research, (5) Student Graph Studio, then family batches (CALC first).
- **2026-12-05 ~19:24 IST** — **CALC family DONE** (`muse changes/8th-changes.md`, deployment `488804d8`): new shared engine `src/lib/calcEngine.ts` + `NumField.tsx` (text-backed number input — fixes the two silent bugs: `-5` became `5`, empty counted as 0) behind both CALC components; `evaluateMath` extended with DEG mode, inverse/hyperbolic trig, log2, cbrt, postfix `!`. **39 tools live-verified PASS** in three parallel browser runs (words/roman/fraction/duration 8/8, scientific/converters/stats 20/20, handoff-CALC 11/11): sci-calc sin(30) DEG = 0.5 and 2^3! = 64, new sci-pro asin(0.5) DEG = 30 with M+/MR/MC, number-to-words, amount-in-words (rupees + paise), roman both ways, fraction 5/6, duration 2h 15m 0s, timezone Kolkata 12:00 → 06:30 UTC, savings-goal 84 months at 5% (was 100), ROI annualized 14.87%/yr, GPA 3.50 with empty rows ignored (was 2.33), CGPA 8.61, pregnancy due date Jun 19 2027, ovulation Dec 9, Ohm's law both ways, debt payoff avalanche 41 months, GST add + remove, live currency rate, military time both ways, `-5` offset stays `-5`, amortization table on-page. Three of the tools' "failures" were errors in the test brief itself — the tools were right (LCM(12,18,24) = 72 not 24; Dec 15 2026 is a Tuesday not Monday; 1764928800 is Dec 2025). **Watchdog collision:** the 30-minute watchdog cron started batch 8 itself in parallel and wrote into the same file the main chat was editing (duplicate declarations, broken build) — its run was stopped and the cron PAUSED, main chat drives the fix pass now. **2 tools coded but not live re-tested** (proportion-calculator, unix-timestamp) — marked FIXED, re-test owed. Fix-list Totals now: DONE 155 · FIXED 55 · UNPROVEN 40 · OPEN 178 (of 428). Next: batch 9 (DESIGN + TEXT) — DONE, see below.
- **2026-12-05 ~20:08 IST** — **DESIGN + TEXT family DONE** (`muse changes/9th-changes.md`, deployments `e5672ef3` → `d8372ad3`): new shared engines `src/lib/textEngine.ts` + `src/lib/designEngine.ts` (own dependency-free code, node-verified 45/45) behind rewritten DESIGN (30 tools) and TEXT (26 tools) components. **56 tools live-verified PASS** in three parallel browser runs (DESIGN-A 8/10 + 2 partials, DESIGN-B + TEXT 16/16); the two partials were missing hex fields on contrast-checker/palette-generator — added, re-verified (21.00:1 for #000000, 5 indigo swatches for #4f46e5). Fix round also landed: text-cleaner no longer mangles emails/URLs, neo-brutalism blur label/slider agree. **Student Graph Studio DONE** (TOP TO-DO #5): own SVG engine, pair validation that never silently truncates, PDF export slimmed 4.1 MB → 52 KB (JPEG embed). **Fast AI cutout DONE**: u2netp 4.4 MB model (SHA-pinned, Hugging Face CDN), now the default; first live test failed 0.0% transparent (sigmoid on raw scores — fixed to min-max normalisation), re-tested 41.3% transparent. Fix-list Totals now: DONE 211 · FIXED 55 · UNPROVEN 40 · OPEN 122 (of 428). Next: batch 10 (IMG).

- **2026-12-05 ~22:47 IST** — **Editor arc DONE** (`muse changes/10th-changes.md`, deployments `e274e4bc` → `e8809b33` → `bc1079fa` → `222a0bab` → `d306b3fe` → `f520c957` → `014cc529` → `c9086b31` LIVE): **dedupe** — 59 duplicate listings removed (931 → 872 tools), 62 dead-slug redirects, editor canonicalised to `pdf-editor`, alias URLs live-verified 3/3. **Editor rebuild** — `src/lib/pdfTextEdit.ts`, true line removal from the content stream (not whiteout), whole-line grouping, per-change Revert, Find & Replace, non-Latin as PNG, preview refreshed from the edited file; node-proven on the user's chemistry PDF (32 glyphs / 1 BT block; CHEMISTRY 1×, PHYSICS 1×), live-verified 6/6. **Sign-PDF bugs** — auto-verify tick after signing, checker reports stale signature dicts as broken ("Tampered / Invalid Hash") with amber heading, already-signed warning; live-verified on the user's three PDFs. **Sejda-parity expansion** — zoom, page ops, 20 tools (shapes/annotate/links/forms/image insert + delete existing image/stamps/signature stamp), drag placement, move/duplicate/delete, redo. **Link crash + style-only fix** — `lookupMaybe` for missing /Annots (live 5/5, page 2 has a real /Link → https://example.com); `setLineStyle` registers the line so style-only changes reach the file (red #dc2626 + Helvetica-Bold proven offline); colour swatches everywhere. **Mobile** — swipeable toolbar row <640px, 36px buttons, DOM-direct drags, 1.0× bitmap <640px (desktop-width live PASS; phone-width + touch swipe still unverified — cloud browser can't test them). **In-place editing (user's phone complaint, deep research first)** — research report `~/workspace/research_notes/sejda-inplace-pdf-text-editing-20261205-1654/report.md` (two kinds of edit; Edit My PDF + Aivdo as references; CSS px = points × display scale, never DPR; sampled-colour cover; TJ-kern removal as Phase 2, still owed). Built: click a line → type right on the page, opaque sampled-colour patch, display-scale font, no auto-select on load, Enter/Esc/click-empty close, panel text box removed, width warning; bold auto-detected by ink density (font name is `g_d0_f2`, no weight info; threshold 1.25× vs regular Helvetica) + font-name detection in pdfTextEdit.ts. Live-verified in three rounds on the chemistry PDF: round 1 overlap bug gone (new text 1×, old 0× offline); round 2 bold matches (replacement drawn with `/Helvetica-Bold` at 21.945pt, proven from the content stream) + Enter dismiss PASS; round 3 post-Apply preview reload PASS after fixing a `p is not defined` crash (cache-clear loop used `${p}:` but the param is `pageNum` — only threw once caches were populated). Fix-list Totals now: DONE 213 · FIXED 55 · UNPROVEN 40 · OPEN 120 (of 428). Site lists **872 tools**. Still open: TJ-kern Phase 2 for non-Canva files, Inspect step still required before click-to-edit, phone-width layout + touch swipe unverified, physics PDF (screenshot only) unproven. Next: batch 11 (PDF) or batch 10-IMG as originally planned — user to say.

- **2026-12-05 ~23:16 IST** — **Editor made Sejda-style + drag to move text lines** (`muse changes/11th-changes.md`, deployments `c998ba46` → `7a5a948c` LIVE): user order — "moving elements and texts fully like Sejda, why do I need to give you prompt each time, make the UI like Sejda way". **UI rebuild** (pdf-editor branch only): top bar (PDF Editor + file name + pages, Undo/Redo, zoom −/%/+/Fit, black Apply changes), page thumbnails rail (desktop, click to jump, built on load), icon+label tool rail (EDIT/DRAW/INSERT/ERASE groups, 17 tools), hint bar per tool, right properties panel (selected line: style + Position X/Y; selected overlay: Duplicate/Delete; else tool settings + "How to use" 4 steps + Find & Replace), footer (page nav + Delete/Rotate/Insert/Duplicate). "Inspect & Load Clickable Text" button removed — text auto-loads on upload. **Drag to move text lines** (`lineMovesByPage` store; drag >4pt = move, click still opens the in-place editor; `run()` removes glyphs at the ORIGINAL box and redraws at the moved position; kept across pages; Revert/Undo restore; Changes list shows "(moved)"). Live-verified PASS 8/8 on the chemistry PDF, plus **offline bbox proof** (COURSE NAME line 185.5–645.0 × 656.8–684.2 → 309.0–747.9 × 866.5–886.8, old spot empty). **Ghost fix**: the first test showed the old text still at the old spot until Apply — now a sampled-colour patch covers the vacated spot immediately; re-tested PASS 23:16 IST (old spot empty white space, zoom-verified). **Sign-PDF re-verified fresh the same night** (user asked again): Prantik PDF signed → green tick "Signed — verified automatically: 1 cryptographic signature(s), integrity intact"; eMudhra-signed Preview PDF in the checker → "1 Cryptographic Digital Signature(s) Found", hash intact, signer eMudhra. Fix-list Totals unchanged: DONE 213 · FIXED 55 · UNPROVEN 40 · OPEN 120 (of 428). Still open: TJ-kern Phase 2 for non-Canva files, phone-width layout + touch swipe unverified, physics PDF (screenshot only) unproven. Next: batch 10-IMG as originally planned, or batch 12 (PDF remaining / MISC) — user to say.

- **2026-12-06 ~00:10 IST** — **Editor full width + duplicate audit DONE** (`muse changes/12th-changes.md`, deployments `a218be1a` → `b10cdd33` → `77bd128b`): user order — "give the pdf editor full width please man that much small redesign please and also audit our site all urls and find if we have any duplicate tools then merge them please". **Full width**: `[slug].astro` wraps every tool in `max-w-5xl` (1024px) — now conditional, only the edit module goes full width (`w-full px-3`); editor baseScale 1.35 → 1.5, canvas `max-h-[480px]` → `calc(100vh-260px)`. Live-verified PASS 5/5 (shell ~97% of a 1920px viewport, page ~1,150px at 100% zoom, tall preview, all rails render, in-place edit + Apply works). **Dedupe audit** (`~/workspace/zeropdfs-audit/dedupe-audit.py`): 872 tools, no slug collisions, 4 true duplicates verified by reading the branches and merged — yaml-json → yaml-to-json (identical `JSON.stringify(parseYamlSubset(...))`), gif-maker-media → gif-maker (no branch for either), image-filters → image-effects (no branch for either), utm-cleaner → url-cleaner (same branch) — tools.ts entries removed, aliases in `DEAD_SLUG_REDIRECTS` (now 66), alias URLs live-verified 200 with canonical titles, sitemap 907 → 903. **868 tools now.** Direction pairs, compress presets, split modes, calc variants all verified NOT duplicates and kept. **file-hash**: audit first flagged it unimplemented, live test showed the generic `s.startsWith('file-')` branch already auto-hashes on upload (SHA-256 + MD5 + magic + entropy) — the gap was only SHA-512 + SHA-1 missing; added to that branch (a separate file-hash branch was dead code and removed). Live re-test: all four hashes present. Fix-list Totals now: DONE 213 · FIXED 55 · UNPROVEN 40 · OPEN 117 (of 425). Still open on the survivors: gif-maker real GIF encoder, image-effects 21-effect panel + 12 presets, yaml-to-json JSON→YAML direction, url-cleaner removed-params list (IMG batch).

- **2026-12-06 ~00:10 IST** — **Incremental signing DONE** (`muse changes/13th-changes.md`, deployment `a218be1a`): user question — "I just tried your pdf signature and it is showing this man the ? Mark is still ? Not getting ticked automatically why?" Two root causes, both proven offline first: (1) the "?" is Adobe's trust model — our cert is self-signed (fresh per signing), Adobe shows "?" = validity unknown for ANY self-signed signature; the tick needs a trusted CA cert or trusting ours once. (2) Signing destroyed earlier signatures — the full pdf-lib rewrite made every earlier ByteRange stale; verified: original 1 sig valid, after 1st signing eMudhra BROKEN, after 2nd signing eMudhra + ours #1 BROKEN. **Fix**: new `signPdfIncrementally` in `src/lib/pdfCryptoSign.ts` — append-only signing (trailer parse, /Prev xref, fixed-width ByteRange + 16,384-hex Contents placeholders, /AP appearance with the drawn signature image + SMask), handles the direct-AcroForm case (eMudhra original: AcroForm is a direct dict in the catalog → new AcroForm object + new catalog version pointing at it — this was the blocker, found by node test). **Persistent identity**: one RSA-2048 self-signed cert per browser in localStorage (`zeropdf.signingIdentity.v1`) — same cert every signing, so one Adobe trust covers all files. Component: incremental path when the file already has signatures + crypto ON (original bytes, no visual-stamp rewrite); amber warning rewritten; post-sign "Why does Adobe show '?'" box with **Download my signing certificate (.cer)** + Acrobat trust steps. **Live-verified PASS 7/7**: eMudhra Preview file signed once → "Signed incrementally (Satwik, SHA-256 cert BE1BD278B06B…) — the 1 earlier signature(s) still verify", panel "2 cryptographic signature(s), integrity intact" (eMudhra ✅, Satwik ✅), cert box present; downloaded file verified offline by independent digest check (both digestMatch=true). Node tests T1–T4 pass (2nd and 3rd signatures all intact). The user's twice-signed file still has its earlier signatures broken in the file itself — cannot be undone; re-sign the ORIGINAL instead. Next: batch 14 — passport photo maker, background-remover workers, live PDF previews everywhere, drag-to-position signing (user order 2026-12-06 00:03).

- **2026-12-06 ~04:07 IST** — **Batch 14 DONE** (`muse changes/14th-changes.md`, deployments `91d30570` → `033dda8e` → `d74589dc` → `043842b6` LIVE): **ALL PDF tools live preview** — `PdfPreview.tsx` (pdf.js thumbnails) wired into Essential, ConvertFromPdf, SecurityPrivacy, AiSmart, ConvertToPdf, EditAnnotate; delete-pdf-pages live-verified (thumbnails, click-select, range syncs, delete+download). **Sign-pdf drag-to-position** — canvas page preview, draggable signature box, drag writes X/Y, presets + inputs move the box; re-signed the ORIGINAL eMudhra PDF — "2 cryptographic signature(s), integrity intact", both ByteRange SHA-256 digests verified offline by hand. **Passport eye line** — after 6 live tests the root cause was the bitmap size read after `bitmap.close()` (0×0, keypoints × 0); fixed, re-tested PASS on `043842b6` (eyes 404, 498, dots on pupils, line through the eyes). **Multi-photo pass** — person2 PASS; photo.jpg + phone photo exposed the no-face bug (tool fakes head height/eye line/downloadable photo with no face — fix owed, todo.md). **ManualErase** — eraser verified by file pixels (19,709 transparent px in the hat band); the "white stripe" is a preview artifact only (thin transparent band on the 12px checkerboard). Fix-list Totals now: DONE 214 · FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425). Next: no-face fix, then UI overhaul.

- **2026-12-06 ~11:36 IST** — **Batch 15 DONE — dead-code deletion** (`muse changes/15th-changes.md`, deployment `7d9d8f7e`): user order — delete useless dead code in sign-pdf, then the whole site. Export scan (417 names, src/ + scripts/): 87 unreferenced elsewhere, 76 used inside their own file (live — kept). 7 verified-dead items deleted: three old main-thread warmups, `U2NETP_SHA256`, `shortenHex`, one unused `useRef` import, `lucide-react` dep. Kept on purpose: IMG engines (`decodeGif`/`encodeIco`/`parseExif`, wiring pending), `getStaticPaths` (Astro), CaptionOverlay (final sweep), `jsPDF` (dynamic import). Sign-pdf itself has no dead code. Build exit 0 (969 pages), live-verified PASS 3/3 on `7d9d8f7e` (home, sign-pdf visual stamp → 183 KB download, remove-background, no console errors). **Watchdog cron `zeropdf-watchdog-15m` set up** (user order: check every 15 minutes; heartbeat file `~/workspace/zeropdfs-audit/heartbeat.md`; if stale 20+ min and nothing running, resumes the top pending todo from GitHub). Fix-list Totals unchanged: DONE 214 · FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425). Next: passport no-face fix.

- **2026-12-06 ~18:00 IST** — **Batch 16 DONE — passport no-face fix** (`muse changes/16th-changes.md`, deployments `1a416ed7` → `226d12d1` → `a11c39da` → `65e9aa68` → `6aeb4e8a` → `d5a6f493` → `680c6dea` LIVE): no face → plain "No face detected — upload a clear front-facing photo.", no head box / eye line / head-height claim / download; head box hugs the detected face box; face detection runs in every bg mode; download + 4×6 sheet only when a face is detected; compliance amber unless it starts with '✓'; ManualErase checkerboard 12px → 6px. **The hang:** first deployment `1a416ed7` froze at "framing your photo…" on every run while `7d9d8f7e` worked in the same browser — five debug builds narrowed it to the row-profiling loop after a successful 800×1200 pixel read (3,840,000 bytes), the loop itself times at 6 ms, a timer-yield test ruled out microtask starvation — then the watchdog's DOM-direct probe surfaced the real error in one run: `unhandled rejection: passportHasFace is not defined`. Root cause was my own edit bug: the no-face fix used `passportHasFace` / `setPassportHasFace` in the Run tail and JSX but the state declaration never landed (an edit that reported "updated" did not apply); the build has no type-check, so it shipped, and the first render after `setPassportReady(true)` threw a ReferenceError inside Preact's debounced render and froze every status update and the preview. **One-line fix** (`const [passportHasFace, setPassportHasFace] = useState(false);`), watchdog deployed `d5a6f493` (person2 completes). All debug code stripped (dbg helper, checkpoints, yields, 15 s image timeout, unused `withTimeout`); clean build exit 0 (969 pages), deployed `680c6dea`, **live-verified PASS 3/3 on the live site** (person2: Created, eyes (381, 416), head-hugging box, eye line, 52 KB download; photo.jpg + phone screenshot: plain "No face detected", blank preview, no download). Lessons: verify every edit landed (grep the region), and a "hang" can be a render throw — surface unhandled rejections. Fix-list Totals unchanged: DONE 214 · FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425). Next: UI overhaul (home rewrite + every tool's UI vs backbencher.site).
