# Batch 185 — utils.sbs pack part 35: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 20 min (last beat 2026-12-16 04:28 IST,
batch 184), checked 04:48 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 35.

Dedupe by function against our 1364 tools: most remaining utils.sbs
slugs are SAME under another name (csv-pivot = csv-pivot-table,
query-string-to-json = query-string-parser, curl-to-fetch inside
curl-to-code, hreflang-generator = hreflang-tag-generator,
clamp-calculator = clamp-generator, rem-to-px is the reverse of
px-to-rem, number-lines = line-numbers, invisible-character =
invisible-characters, file-checksum = file-hash, excel-viewer =
xlsx-viewer, css/html-beautifier = css/html-formatter, tone-analyzer
inside tone-of-voice, salary-hourly-calculator inside
salary-calculator, random-token-generator covered by
api-key-generator/secret-generator, subtitle-shifter inside
subtitle-editor, add-blank-page inside organize-pages) — all skipped,
not duplicated. color-eyedropper and document-outline were built,
then removed before deploy when batches 182/183 showed they had
already been judged SAME as image-color-picker and heading-analyzer.
Six genuinely missing tools added in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample:

- **docx-to-html** — Word to clean semantic HTML via mammoth; standalone .html download.
- **email-qr-code** — mailto QR with address, subject and message pre-filled, PNG download.
- **pdf-page-count** — page count, every page size in pt/mm, rotation, title and author.
- **images-to-video** — image slideshow to WebM via canvas recording, 16:9/square/vertical.
- **docx-to-text** — plain-text extraction from .docx, paragraphs/tabs/breaks kept.
- **text-to-docx** — plain text to a real Word .docx, # / ## headings, A4.

1370 tools total.

## Proof
- Build exit 0 (2953 pages, sitemap 1517), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (DocxToHtmlTool185 /
  EmailQrCodeTool185 / PdfPageCountTool185 / ImagesToVideoTool185 /
  DocxToTextTool185 / TextToDocxTool185 / docxXmlToText185 /
  xmlEscape185) in the built DevRelTools chunk. All 6 pages in dist
  and sitemap; the two removed duplicate pages absent from dist.
- Deployed production fd6684da; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "HTML ready — sample.docx,
  2 headings, 2 paragraphs, 155 characters", "Email QR ready — to
  hello@example.com, subject “Hello from ZeroPDF”, 124 character
  payload", "Page count ready — sample.pdf, 3 pages, title “ZeroPDF
  sample”", "Slideshow ready — 3 sample slides, 2 seconds each, 6
  second WebM at 1280 × 720", "Text ready — sample.docx, 30 words, 4
  paragraphs, 177 characters", "Document ready — 34 words, 6
  paragraphs, A4 Word file".
- Next: utils.sbs part 36 / devykit / oddsockit dedupe-build.
