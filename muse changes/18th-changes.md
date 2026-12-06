# 18th changes — UI overhaul part 2: shared shell (tool header, dropzones, cards) to the backbencher look

Design source: the 6-page backbencher tool study (pdf-organizer,
photo-editor, image-resize, grayscale-image, color-tools, audio-trimmer),
saved in `~/workspace/zeropdfs-audit/backbencher-design-study.md`
(2026-12-06 18:27–18:29 IST). The shared pattern across their pages:
breadcrumb + huge serif title with a coloured rounded-square icon +
one-line desc + green-dot "Runs on your device" pill; large dashed
dropzone card (blue icon in a light-blue rounded square, bold "Drop a …",
subtext, "✦ Try a sample …"); white cards with thin light borders and
soft shadows; blue (#2563eb) accent; "KEEP GOING" related-tool row.

## Tool-page header — all 868 tools at once (`src/pages/[slug].astro`)

- Title: was uppercase Space Grotesk extrabold — now a large **serif**
  title (`font-serif text-3xl sm:text-5xl font-bold`, normal case).
- Coloured rounded-square icon to the title's left, showing the tool's
  initial letter, in the category accent colours (same classes as the
  category pill next to it).
- The right-side pill is now a green-dot pill reading "Runs on your
  device" (was "100% Local • Zero Upload").
- Breadcrumb, loading spinner and the "All {category} →" link: indigo →
  blue (no indigo left on tool pages).
- "Related {category} Tools" renamed to "KEEP GOING — more {category}
  tools" (uppercase letter-spaced eyebrow, backbencher's label).

## Dropzones — shared component (`src/components/Layout.tsx` DropZone, `src/components/SmartDropIsland.tsx`)

- Was the signature cream diagonal-striped "tactile" card with a black
  tilted icon badge. Now a white card with a **dashed** grey border,
  a blue upload icon inside a **light-blue rounded square**, a bold title,
  and the blue "Choose file" button (drag state: blue dashed border +
  light-blue tint). All behaviour unchanged (drag/drop, paste, file list).
- The dead `.tactile-dropzone` / `.tactile-icon` CSS was removed from
  `src/index.css` (no component uses them anymore).

## Cards site-wide (`src/index.css` `.tool-card`)

- Was neo-brutalist: hard 2px dark border + 4px offset shadow on hover.
  Now white, thin light border, soft shadow on hover (blue-tinted lift),
  dark-mode aware. This covers every card on the site — home category
  cards, Most used, related tools ("KEEP GOING"), and tool-internal cards.

## Live verification (deployment `b91f7a0a`, 2026-12-06 18:33–18:34 IST)

Three representative pages, all PASS, no breakage/overlap/overflow at
1920px:
- merge-pdf: serif "Merge PDF" + pink/red "M" icon square + Essential PDF
  pill + green-dot "Runs on your device" pill; breadcrumb link turns blue
  on hover (confirmed); dropzone is the white dashed card with blue icon
  square + bold "Drop multiple PDFs here or click to add" + blue
  "Choose files"; blue "Run Merge PDF"; KEEP GOING cards white/thin.
- image-resize: serif "Image Resize" + pink "I" icon + Image & Design
  pill; same dropzone pattern ("Drop an image here or click to browse");
  options row + blue "Run Image Resize" render normally.
- json-studio: serif "JSON Studio" + lavender "J" icon + Developer & Data
  pill; no dropzone (correct for a no-file tool); sample JSON pre-filled;
  blue "Run JSON Studio"; KEEP GOING cards white/thin.
Top bar, warm off-white page background and white cards consistent across
all three; no hard black-bordered cards with offset shadows anywhere.

## Still pending (unchanged — next in line)

- Per-family tool shells: image tools two-column layout (left ~320px
  settings panel + right preview card, live updates, blue full-width
  Download with live size + white Copy button — JellykitImageStudio,
  153 tools), PDF file-bar + toolbar rows for the other PDF components,
  audio waveform layout, no-file "VALUES panel" pattern for dev/text tools.
- DownloadBar / "Your file is ready" toast redesign.
- Schema rebuild, GTA ×6, Discord, IMG batch, PDF/MISC, final sweep —
  all in todo.md.
