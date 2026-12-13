# Batch 97 — Jellykit xlsx-to-pdf feature compare vs excel-to-pdf (2026-12-13)

Watchdog resume: heartbeat stale 25 min (last beat 17:52 IST, batch 96),
no browser task or subagent running. GitHub todo and every file to be
touched matched local exactly. Top item (SignValid live positive test) is
blocked on the user's genuine CCA-signed PDF; GTA stays deleted (batch
89). Resumed the Jellykit xlsx-to-pdf compare.

## Gap found

Jellykit's xlsx-to-pdf (downloaded page analysed as a feature spec, code
reimplemented natively): keeps number formats, dates, merged cells,
colours, borders and images; choose sheets, paper, orientation and fit
to page width; instant preview; CSV too; charts not drawn; old .xls
needs saving as .xlsx first.

Ours before: `excelOrCsvToPdf` dumped raw values into an equal-width
grid capped at 12 columns with text truncated — no number formats
(dates came out as serials), no merges/colours/borders/column widths/
pictures, every sheet always, fixed A4 landscape, no preview or options.

## Change

New engine `src/lib/spreadsheetPdf.ts` (~950 lines) + options/preview UI
in `ConvertToPdfTools.tsx` (excel-to-pdf and csv-to-pdf share it):

- Own .xlsx parser (JSZip + DOMParser): workbook + shared strings,
  styles (fonts bold/italic/underline/strike/size/colour incl. theme
  colours + tint and indexed palette, solid fills, borders with
  style/colour/dashes, alignment + wrap), column widths, row heights,
  hidden rows/columns, merged cells, print setup (orientation,
  fit-to-page, print-title repeat rows), drawing pictures (one/two-cell
  anchors, png/jpg direct, gif/bmp/webp via canvas).
- Number formats: built-in ids + custom codes — grouping, decimals,
  percent, currency/quoted literals, accounting parentheses negatives,
  scientific, fractions, text, and date/time formats (1900 + 1904
  systems, month/day names, AM/PM, elapsed [h]/[m]/[s]).
- Formulas use Excel's cached value; files written by libraries with no
  cached value get simple arithmetic + SUM/AVERAGE/MIN/MAX/COUNT
  evaluated locally.
- Options: sheet checkboxes with row counts, paper A4/Letter/A3/Legal,
  orientation auto (sheet setting, else width) / portrait / landscape,
  fit to page width or actual size (columns split across pages),
  margins normal/narrow/minimal, sheet-name heading, repeat header row
  (print titles when set), gridlines. Live preview table (first selected
  sheet, colours/bold/alignment/merges) updates as options change.
- CSV: delimiter sniffing (, ; tab |), quoted fields, header row bold +
  shaded + repeated, column widths from content. Old .xls: SheetJS
  formatted text + merges/widths (stated on the page — save as .xlsx to
  keep colours). Charts are not drawn (same as Jellykit, stated).
- Tool description updated to match. No new tool (887 tools, sitemap
  1033 unchanged).

Files: `src/lib/spreadsheetPdf.ts` (new), `src/tools/ConvertToPdfTools.tsx`,
`src/data/tools.ts` (description).

## Proof

- Offline (esbuild bundle + xmldom DOMParser, openpyxl fixture with
  merged blue title, styled headers, #,##0 / "Rs. "#,##0.00 / dd-mmm-yyyy /
  0.0% formats, formula column with no cached values, wrap row, print
  titles, landscape fit-to-page, embedded PNG, second sheet): parsed
  Widget / 1,200 / Rs. 499.50 / Rs. 599,400.00 (formula evaluated) /
  15-Jan-2026, Growth 12.5%, merge span 5 fill #4472c4, image found,
  repeat rows [0,1]; formatNumber checks incl. (500) accounting negative;
  CSV semicolon + quoted-field parse; PDF 2 pages.
- Build exit 0 (1982 pages, sitemap 1033), harden exit 0, bare-name 0
  for new identifiers in the built chunk.
- Deployed production 5c93c6b4; live curl 200 with the new chunk,
  "Fit to page width" present in the served JS.
- Cloud browser live check PASS all steps: heading + new description;
  upload showed both sheet checkboxes, all selectors/checkboxes and the
  helper text; preview showed merged title, headers, Widget row with
  formatted values and Growth 12.5%; unchecking the second sheet and
  converting gave "Converted spreadsheet to PDF — 1 page(s), formatting
  kept (2.5 KB)", Download sales.pdf completed (2,529 bytes), PDF
  preview thumbnail shown, no layout errors.

## Todo item closed

Jellykit xlsx-to-pdf DONE — every listed feature is live (formats, dates,
merges, colours, borders, images, sheet/paper/orientation/fit choice,
preview, CSV), plus A3/Legal, actual-size column splitting, margins,
gridlines, repeat-header control and .xls support Jellykit lacks.
Next buildable items: 8-site competitor program / PDF competitor gaps
(SignValid live test still blocked on the user's genuine CCA PDF; GTA
stays deleted).
