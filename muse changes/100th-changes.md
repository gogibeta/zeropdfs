# Batch 100 — PDF remove-metadata, fields-first (2026-12-13)

Watchdog resume: heartbeat stale 23 min (last beat 19:24 IST, batch 99),
no browser task or subagent running. Top item (SignValid live positive
test) blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89). Resumed the PDF competitor gaps item. GitHub todo and every
touched file were identical to local before editing.

Dedupe check first (no-duplicates rule): pdf-forms creator is already
covered — the PDF editor's Field tools create text/checkbox/dropdown/
radio AcroForm fields placed on the page (EditAnnotateTools +
PdfEditorPro), so no duplicate tool was built. Edit PDF Metadata was
PARTIAL: it edited only Title/Author/Subject/Keywords (Creator was
loaded but had no input), never showed Producer/dates/XMP/custom keys,
and blanking a field left pdf-lib free to re-stamp Producer/Creator.

## Change

`src/tools/SecurityPrivacyTools.tsx` (`edit-pdf-metadata`) +
description in `src/data/tools.ts`:

- Fields-first: on upload, every field the file carries is listed —
  Title, Author, Subject, Keywords, Creator, Producer (labelled inputs,
  "not set" when empty), Creation/Modification dates, XMP stream
  present-or-not, and custom Info keys by name.
- Per-field Remove checkboxes plus a "Remove all metadata" button.
- Removal deletes the Info key (not blanking), deletes the catalog
  /Metadata entry AND the XMP stream object itself (an unreferenced
  stream would still be written into the file bytes), and deletes
  custom keys. `updateMetadata: false` on load stops pdf-lib
  re-stamping Producer/Creator/dates over removed values — and means
  the values shown are the file's real ones.
- De-slop: labelled inputs (was placeholder-only), 44px targets,
  aria-labels on Remove checkboxes, specific copy.

## Proof

- Offline fixture (all six fields + dates + custom key + XMP stream
  with secret markers): remove-all output re-read with every field
  undefined, XMP gone, 1 page kept, and none of the secret strings —
  nor "pdf-lib" — present in the output bytes.
- Build exit 0 (1984 pages, sitemap 1034), harden exit 0, bare-name 0
  for all new identifiers in the built SecurityPrivacyTools chunk.
- Deployed production 264ba56f.
- Cloud browser live check PASS all steps at
  zeropdf.cv/edit-pdf-metadata/?v=batch100check: fixture fields shown
  exactly (incl. Producer, dates, XMP Present, /CustomSecretKey),
  Remove all + Run produced "Removed Title, Author, Subject, Keywords,
  Creator, Producer, Creation/Modification dates, custom
  /CustomSecretKey, XMP metadata stream — saved
  meta-fixture_metadata.pdf (748 B)" with a Download button.

## Todo item progress

PDF competitor gaps: pdf-remove-metadata fields-first DONE;
pdf-forms creator already covered by the editor's Field tools (noted,
not duplicated). Remaining gap: URL-to-PDF (arbitrary URLs are
CORS-blocked client-side — needs a decision/proxy, cannot be done
properly as a pure browser tool). SignValid live test still blocked
on the user's genuine CCA PDF; GTA stays deleted.
