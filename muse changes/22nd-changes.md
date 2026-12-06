# 22nd changes — UI overhaul part 6: VALUES panels for no-file tools

Design source: backbencher Color Picker (left picker panel + right VALUES
panel with per-field Copy rows + scales/harmonies below; the action is
copying, not downloading — see
`~/workspace/zeropdfs-audit/backbencher-design-study.md`).

## Design studio main return (`src/tools/JellykitDesignCssTools.tsx` — color-tools, gradient-generator, css-shadow, border-radius and every slug that falls through)

- Two-column grid: left ~320px white SETTINGS card (Color 1 + Color 2,
  each now a colour swatch + a typed HexField so exact hexes are
  enterable — the swatches alone could not be typed into — plus Angle /
  Border Radius / Blur / Offset Y sliders); right white VALUES card.
- The VALUES card shows the generated CSS as one row per line
  (`border-radius`, `background: linear-gradient(...)`, `box-shadow`),
  each row with its own Copy button (new `copiedLine` state), plus a
  full-width blue "Copy CSS" button and the live preview box below.
  The old single `<pre>` + one Copy button is gone.

## Image generators (`src/tools/JellykitImageStudio.tsx` early returns)

- wifi-qr / vcard-qr, barcode (EAN/UPC/Code-39), placeholder-image /
  code-to-image: each now a two-column shell — left white INPUT/SETTINGS
  card (the text/number/colour inputs + a full-width blue Generate
  button + a full-width Download PNG button when a result exists) and a
  right white RESULT card (the generated image, or an empty-state message
  before the first run). No logic changes; the downloads still use the
  plain anchor click.
- qr-generator itself (`src/components/QrGenerator.tsx`) already has the
  two-column shell (`lg:grid-cols-[1fr_340px]`) — left untouched.

## Live verification (deployment `5278ca60`, 2026-12-06 19:11–19:12 IST)

- Color Tools PASS 4/4: two columns (SETTINGS ~310px, swatches + hex
  fields #111827 / #4f46e5, four sliders; VALUES card with three rows);
  per-line Copy works (row flips to "Copied!"); changing Color 1 to
  #ff0000 updates the background row and the preview (red → indigo).
  Minor quirk: the full-width "Copy CSS" button also flips to "Copied!"
  when a single row is copied (shared `copied` state) — cosmetic.
- Wifi QR PASS: two columns (INPUT with the pre-filled
  "WIFI:T:WPA;S:MyNetwork;P:SecretPass;;" + full-width blue Generate;
  RESULT with the empty-state message); Generate renders the QR in the
  RESULT card; Download PNG works (captured `wifi-qr.png`, 9 KB). Notes:
  the Download PNG button is white/secondary, not blue, and no "Your
  file is ready" toast appears (plain anchor download) — both are
  DownloadBar-redesign items, the file itself downloads fine.
- No layout breakage on either page.

## Still pending (unchanged — next in line)

- DownloadBar / "Your file is ready" toast redesign (the ugly oversized
  card that wraps the filename mid-word and covers the preview + Touch up
  button; also: unify the anchor downloads so they show the toast too).
- Schema rebuild, GTA ×6, Discord, IMG batch, PDF/MISC, final sweep —
  all in todo.md.
