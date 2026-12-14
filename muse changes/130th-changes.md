# Batch 130 — Metadata Remover mobile clean fix (2026-12-14)

User bug report 2026-12-14 18:08 IST: upload any image on mobile, tap
Clean, no response.

## Root causes fixed

1. **File re-read on clean** — `cleanOne` called `file.arrayBuffer()`
   again; Android gallery/content-provider Files can fail or hang on a
   second read. Bytes from the first read are now cached on the entry
   and reused for cleaning.
2. **Byte-by-byte JPEG scan** — read/clean/verify each walked every byte
   of the scan data (3 passes over a 10 MB phone photo), freezing slow
   mobile CPUs with no painted feedback. New `scanJpegData` jumps
   between 0xFF markers with `indexOf`.
3. **No visible result** — cleaning finished silently with only tiny
   status text and the verified line on a card below the fold; nothing
   downloaded. Now: "Cleaning <name>…" status with UI yields between
   stages so it paints, a prominent green status box that scrolls into
   view, failure count in the summary, and single-file cleans
   auto-download the cleaned file.
4. **Progressive JPEG truncation (found while fixing)** — the cleaner
   treated the marker after the first SOS scan as EOI and dropped the
   rest of progressive JPEGs as "trailing data". It now resumes the
   segment loop at each marker (multiple SOS scans preserved) and only
   strips data after the real EOI.
5. XMP parsing capped at 512 KB; preview image `loading=lazy
   decoding=async` so 50 MP decodes do not block taps.

## Verification

Node engine tests: 10 MB 4000×3000 phone-style JPEG (EXIF+XMP+MPF)
read/clean/verify 86 ms total, verified 0 remaining, pixels identical
(PIL). Progressive JPEG cleans correctly (EXIF removed, EOI intact,
pixels identical) where it previously truncated. Original fixture
photo.jpg unchanged (2272 → 1057, same removed list).
Build exit 0 (2297 pages), harden exit 0, production 65e69ef0.
Cloud-browser live check with phone.jpg + progressive.jpg (status box,
verified-clean, auto-download). Real-device mobile retest by user
requested — cloud browser cannot emulate his phone.
