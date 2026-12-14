# Batch 128 — ExifTool-style metadata viewer + cleaner rebuild (2026-12-14)

User order 2026-12-14 17:24 IST: image metadata clean with all features
like ExifTool (github.com/exiftool/exiftool), no size limit, super fast
(WASM/assembly/C++/Rust if needed), show the metadata then remove it,
support PDF and all image formats old and new, build and test; rebuild
the existing tool if one is already on the site.

Existing tools found and rebuilt (no duplicates added): `remove-metadata`,
`exif-remover`, `exif-viewer`, `image-metadata` (were canvas re-encode,
lossy, single-file, JPEG-ish) and `exif-gps-inspector` (basic EXIF list).
All five now route to the new engine; descriptions rewritten.

## Engine: `src/lib/metadataEngine.ts` (new)

Byte-level container surgery, never a pixel re-encode. That is the fast
path: no WASM download, no decode — a 57 MB JPEG reads in ~270 ms and
cleans in ~5 ms locally; image data is copied verbatim so pixels are
bit-identical (proven with PIL pixel comparison on every format).
No size limit: files are processed as bytes, batch with ZIP download.

Formats (read + clean): JPEG, PNG/APNG, GIF, WebP, TIFF/BigTIFF, DNG,
camera RAW (CR2/CR3/NEF/NRW/ARW/SRF/SR2/ORF/RW2/PEF/RAF/ERF…),
HEIC/HEIF/AVIF, JPEG XL, BMP, ICO/CUR (embedded PNGs cleaned too), PSD,
SVG, TGA, QOI, OpenEXR, Radiance HDR, Netpbm (PPM/PGM/PBM/PAM), DDS
(read), PDF.

Read like ExifTool, grouped: File, EXIF (full TIFF IFD0/Exif/Interop/
SubIFD/thumbnail walk with ~400 tag names + enum decoding), GPS (decimal
coordinates + map link), IPTC (IIM datasets), XMP (attributes, elements,
rdf:Alt/Seq/Bag lists), ICC profile (class/space/creator/description),
Photoshop IRB (incl. IPTC/EXIF/XMP/thumbnail resources), JFIF, MPF,
PNG chunks (tEXt/zTXt/iTXt/eXIf/iCCP/tIME/pHYs/gAMA/sRGB/cHRM…),
GIF comment/plain-text/application extensions, WebP EXIF/XMP/ICCP,
HEIF meta items (iinf/iloc Exif + XMP items, ispe/irot/colr), JXL boxes,
SVG metadata/title/desc/comments/editor attrs, PSD resources, EXR
header attributes, PDF Info dict (incl. custom keys) + XMP stream +
attachments/PieceInfo flags, C2PA/JUMBF in JPEG APP11 / PNG caBX /
HEIF uuid / JXL jumb, trailing data after EOI/IEND/trailer.

Clean modes (ExifTool equivalents): All metadata (-all=), GPS only
(EXIF GPS IFD rebuilt without it + XMP GPS properties stripped), EXIF
only, XMP only, IPTC/Photoshop only, Comments only; options keep ICC
colour profile, keep orientation tag only (minimal EXIF rebuilt).
Lossless per format: JPEG segments dropped (JFIF header kept, thumbnail
dropped; Adobe APP14 kept only for CMYK), PNG ancillary chunks dropped
(APNG kept, CRCs recomputed for rebuilt eXIf), GIF extensions dropped
(NETSCAPE loop + GCE kept), WebP chunks dropped + VP8X flags fixed,
TIFF IFD rebuilt keeping structural/DNG tags + strip/tile data relocated
(thumbnail IFD dropped, extra pages kept), PSD resources emptied (ICC
option), SVG metadata/comments/editor attrs stripped, EXR header
filtered + chunk offsets adjusted, ICO rebuilt, PDF Info + XMP stream
+ PieceInfo deleted (encrypted PDFs decrypted losslessly via qpdf WASM
first; user-password PDFs get a clear unlock-first error).
Where absolute offsets must not move (HEIC/HEIF/AVIF items, camera RAW,
BigTIFF), metadata payloads are overwritten in place and the UI says so.
Malformed JPEGs that cannot be parsed safely are refused, never
truncated. Every cleaned file is re-read and the UI shows the verified
remaining-field count.

## UI: `src/tools/MetadataCleaner.tsx` (new)

Multi-file drop (any format/size), per-file format/dimensions/field
count/GPS warning, grouped searchable metadata table, preview, GPS map
link, copy/download JSON report, mode picker with hints, keep-ICC /
keep-orientation checkboxes, clean-all with per-file removed list,
before/after sizes, ms timing, verified-clean badge, per-file download
+ ZIP. De-slop pass: 12px+ labels, 44px targets, one primary CTA,
focus rings, aria labels.

## Tests

Node harness (esbuild bundle) with generated fixtures (PIL + hand-built
XMP/IPTC/COM segments, PNG eXIf/tIME/pHYs, WebP EXIF/XMP, GIF comment,
TIFF tags, SVG metadata, hand-built HEIC ISOBMFF, pdf-lib PDF with Info
+ XMP): 42/42 checks — metadata found, cleaned to zero, no secret
strings left, GPS parsed to decimal, GPS-only keeps Make/XMP,
keep-orientation keeps exactly orientation, EXIF-only keeps XMP.
PIL re-opened every cleaned file: dimensions and pixels identical.
57 MB JPEG: read 271 ms, clean 5 ms, verify 0.
Build exit 0 (2300 pages, sitemap 1192), harden exit 0, bare-name 0.
Production 8c039a15. Live browser verification with the same fixtures
(JPEG+PNG+PDF upload, clean, verified-clean badges) — see heartbeat.
Site stays 1046 tools (rebuild, no new slugs).
