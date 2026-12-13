# Batch 98 — PDF Bookmarks creator/editor (2026-12-13)

Watchdog resume: heartbeat stale 20 min (last beat 18:27 IST, batch 97),
no browser task or subagent running. Top item (SignValid live positive
test) blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89). Resumed the PDF competitor gaps item.

Dedupe check first (no-duplicates rule): grayscale-pdf already exists as
the grayscale mode of the colour-invert tool, and split-down-the-middle
already exists as split-pdf-in-half's vertical-slice mode — both SAME,
not rebuilt. pdf-bookmarks (creator) was genuinely missing: we could
split by bookmarks and list them, but nothing could create or edit an
outline.

## Change

New tool `/pdf-bookmarks/` (888 tools) + engine `src/lib/pdfBookmarks.ts`:

- Reads the existing outline on upload (pdf.js, named destinations
  resolved, nesting levels + bold/italic kept) into an editable list.
- Editor rows: title, target page, bold toggle, move up/down,
  indent/outdent (4 levels in the UI, engine allows 6), delete; add
  bookmark; remove all (Run then strips the outline).
- Paste a table of contents: one line per bookmark, nesting from
  indentation / "- " bullets / "# " marks, page number trailing as
  "| 12", "… 12", "- 12" or "(p. 12)".
- Auto-detect chapters from page text (Chapter/Part/Unit/Module/
  Lesson/Appendix/Section headings + numbered headings near page tops).
- Download the bookmark list as .txt (round-trips through the importer).
- Writes a real ISO 32000 outline via pdf-lib's low-level objects
  (/Outlines root, Parent/Prev/Next/First/Last, open /Count, /XYZ
  destinations, UTF-16BE titles so Hindi/other scripts survive,
  /PageMode /UseOutlines toggle). Page content untouched; encrypted
  inputs decrypt first like every other essential tool.
- Levels are normalised before writing (first entry level 1, rises of
  at most one step) so a hand-edited list can never produce an orphaned
  outline item readers hide.

Files: `src/lib/pdfBookmarks.ts` (new), `src/tools/EssentialPdfTools.tsx`
(editor panel + run branch), `src/data/tools.ts` (new tool entry).
Also pulled the other agent's newer `src/lib/pdfEngine.ts` +
`package.json` from GitHub before building (PDFium text extraction +
qpdf lossless in target-KB compress; deps @embedpdf/pdfium, culori,
jose — installed locally from tarballs because npm install is
permission-blocked on this VM; GitHub Actions installs from
package.json as usual).

## Proof

- Offline (esbuild bundle): TOC parser handled indent/ellipsis/dash/
  "(p. n)"/"#" forms with correct levels; outline written to a 6-page
  fixture read back in pdf.js as the exact nested tree with correct
  pages + bold; page 99 clamped to 6, level 9 normalised; empty list
  removed /Outlines + /PageMode.
- Build exit 0 (1984 pages, sitemap 1034), harden exit 0, bare-name 0
  for all new identifiers in the built EssentialPdfTools chunk.
- Deployed production c1700a0f; live curl 200 with the new chunk.
- Cloud browser live check PASS all steps: heading + description;
  upload of a 5-page chaptered PDF showed "no bookmarks yet" status +
  editor; Auto-detect found Chapter 1 Introduction p.1, Chapter 2
  Methods p.3, Appendix A Tables p.5; Run wrote 3 bookmarks, download
  chapters_bookmarks.pdf completed. Downloaded file re-read offline in
  pdf.js: outline exactly those 3 entries at pages 1/3/5, 5 pages.

## Todo item progress

PDF competitor gaps: pdf-bookmarks DONE; grayscale + split-down-middle
already covered as modes (noted, not duplicated). Remaining gaps:
deskew-pdf, pdf-forms creator, rename-pdf, URL-to-PDF;
pdf-remove-metadata fields-first; file-hash additions. SignValid live
test still blocked on the user's genuine CCA PDF; GTA stays deleted.
