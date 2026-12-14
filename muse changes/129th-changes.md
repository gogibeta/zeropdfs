# Batch 129 — Metadata tools merged into ONE canonical page (2026-12-14)

User order 2026-12-14 17:56 IST: multiple tools for the same thing —
merge all into a single tool, top-level SEO, home-page search must work
for all the old names, redirect the old pages to the new one.

## Merge

Removed from the registry: `remove-metadata`, `exif-remover`,
`exif-viewer`, `image-metadata`, `exif-gps-inspector` (5 tools, same
function). Added ONE canonical tool:

- **`/metadata-remover/` — "Metadata Remover & EXIF Viewer"**
  (Image & Design, module zp-image → ZeroImageStudio →
  MetadataCleaner + metadataEngine from batch 128).
- Site: 1046 → **1042 tools**. Sitemap 1192 → 1188 URLs (old slugs out,
  canonical in). Dead EXIF/GPS inspector block deleted from
  ExtraWasmSeoTools.tsx (slug gone, confirmed unreachable).

## Redirects (old → new)

New `MERGED_SLUG_REDIRECTS` in `src/lib/slugAliases.ts`; `[slug].astro`
generates a real redirect page per old slug via `Astro.redirect(301)` —
static output is an instant meta-refresh + canonical + noindex page to
`https://zeropdf.cv/metadata-remover/` (Cloudflare `_redirects` is not
honoured by the direct-upload deploy path, verified 2026-12-09; rules
also added to `public/_redirects` as backup). All five old URLs verified
live returning the redirect page. IndexNow submitted for the new URL +
five old URLs (HTTP 200, current Bing key).

## Home search

`SEARCH_SYNONYMS['metadata-remover']` carries every old name and query
variant: remove metadata, metadata remover/cleaner, exif remover,
remove exif, exif viewer, view exif, image metadata, photo metadata,
metadata viewer, exif gps inspector, gps inspector, remove gps,
remove location from photo, exiftool online, strip/delete exif,
metadata editor, check exif, remove xmp/iptc, c2pa remover…
`SearchIsland` now ranks results (exact name/synonym phrase → name →
synonym → slug → all-terms → description) instead of registry order,
so the merged tool is the first result for every old name. Search index
regenerated with synonyms attached to the canonical slug only.

## Top-level SEO

Hand-written guide override for `metadata-remover` in
`src/lib/toolSeoContent.ts` (`metadataRemoverGuide`): keyword title
"Metadata Remover & EXIF Viewer — Free, No Upload | ZeroPDF",
155-char description, feature list, 3-paragraph intro naming the merged
tools, sections (how-to steps, what metadata reveals, supported
formats, lossless vs re-encode / ExifTool comparison, GPS privacy,
troubleshooting) and 8 FAQs. `[slug].astro` now also emits **FAQPage**
structured data from the rendered FAQs (all tool pages benefit),
alongside existing WebApplication + WebPage + BreadcrumbList schema and
canonical URL.

## Verification

Build exit 0 (2297 pages), harden exit 0. Live curl: all 5 old URLs
serve redirect to /metadata-remover/, new title live, search-index
contains canonical + synonyms, sitemap has canonical once and zero old
slugs. Cloud-browser live check: home search first-result for
"exif viewer" / "remove metadata" / "gps inspector" / "image metadata",
old-URL redirect landing, upload + clean verified-clean, FAQ section.
Production 6b02c0aa.
