# Batch 177 — utils.sbs pack part 27: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 32 min (last beat 2026-12-15 22:30 IST,
batch 176), checked 23:02 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 27.

Dedupe by function against our 1316 tools: image-to-base64 encodes an
image, nothing decoded base64 back to an image or a PDF (base64-decode
is generic); file-hash/file-info inspect files, neither emits base64
for an audio file or a PDF; number-to-words writes amounts, nothing
parsed them back; timestamp-converter/iso-8601-formatter convert
instants, neither formats one date in every common style plus a custom
pattern. html-entity-reference was built, then dropped pre-deploy and
replaced: special-character-picker already covers it (batch 172 note).
Six genuinely missing tools in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device:

- **base64-to-image** — base64/data URI to image, type and dimensions
  read from the bytes (PNG/GIF/JPEG/WebP/SVG), preview + download.
- **base64-to-pdf** — base64 PDF data to a real PDF, header, version
  and page count checked from the bytes, built-in sample.
- **audio-to-base64** — audio file to base64/data URI with playable
  preview, built-in sample tone.
- **pdf-to-base64** — PDF to base64/data URI, header verified,
  built-in sample PDF.
- **words-to-number** — written amounts to digits, lakh/crore and
  million/billion, Indian + Western grouping.
- **date-formatter** — one date as ISO/US/European/long/RFC 2822/Unix
  plus a custom YYYY-MMMM-DD-dddd pattern.

1322 tools total.

## Proof
- Build exit 0 (2857 pages, sitemap 1469), harden exit 0, bare-name 0
  for every new identifier (Base64ToImageTool177 / Base64ToPdfTool177 /
  AudioToBase64Tool177 / PdfToBase64Tool177 / WordsToNumberTool177 /
  DateFormatterTool177 / b64ToBytes177 / bytesToB64_177 / fmtBytes177 /
  imageInfo177 / sampleWav177 / wordsToNumber177) in the built chunks.
  All 6 pages in dist and sitemap.
- Deployed production 16f31bae; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Image ready — PNG, 8×8,
  89 bytes"; "PDF ready — version 1.4, 1 page, 396 bytes (built-in
  sample)"; "Encoded — sample-tone.wav, 15.7 KB to 21,392 base64
  characters"; "Encoded — sample.pdf, 396 bytes to 528 base64
  characters"; "Converted — 2,50,345"; "Formatted — Tuesday,
  15 December 2026". (First base64-to-image hit was a 404 while the
  deploy was still landing; recheck PASS, sidebar 1322.)
- Next: utils.sbs part 28 / devykit / oddsockit dedupe-build.
