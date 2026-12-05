# 6th changes — QR generator rebuild, TOP TO-DO #2 (2026-12-05)

Sixth batch: the QR generator rebuild the user ordered as TOP TO-DO item 2.
The old page was one textarea + a Generate button + a PNG download, built on
the bare `qrcode` package: no types, no error-correction choice, no styles,
no colours, no logo, no SVG, no size control, no quiet-zone control, no
version readout, no scan check. The new page is a top-level rebuild on
**qr-code-styling** (the proven standard, researched 2026-12-05) with our own
UI, matching the depth Jellykit's QR generator showed in the audit (types,
error correction, colours, quiet zone, size, round dots, SVG + PNG).

Deployment: `5dc6725a` (https://5dc6725a.zeropdfs.pages.dev) — live-verified
PASS below. Three minor follow-up fixes (default URL, quiet-zone default,
empty-payload placeholder, scan-check timing) are in the pushed source and
ship with the next deploy; they are not in `5dc6725a`.

## What was broken before

- One textbox: the user typed raw text and got a fixed black-on-white square
  QR at 512 px. A Wi-Fi QR meant hand-writing `WIFI:T:WPA;S:…;P:…;;` by hand;
  a vCard meant hand-writing the whole VCARD block.
- No error-correction choice (always the `qrcode` default), no dot/corner
  styles, no colours or gradients, no logo, no frame, no SVG export.
- No feedback at all about whether the code would scan — no version, no
  module count, no contrast or quiet-zone information.

## What changed

### New component (`src/components/QrGenerator.tsx`)

- **8 types, each with its own fields, payload built for you:** Link (bare
  domains auto-prefixed with `https://`), Text, Wi-Fi (SSID / password /
  WPA-WEP-open / hidden network, spec-escaped), Email (`mailto:` with
  subject + body), Phone (`tel:`), SMS (`SMSTO:`), Contact (vCard 3.0:
  name, phone, email, org, URL), Location (`geo:` lat/lng + label).
- **Error correction L / M / Q / H** with the recovery % shown per level.
- **Dot styles:** Square, Dots, Rounded, Extra rounded, Classy,
  Classy rounded. **Corner squares:** Square / Rounded / Dot.
  **Corner dots:** Square / Dot.
- **Colours + gradients:** code colour, background colour, optional
  gradient dots (linear with rotation, or radial, second colour).
- **Size & quiet zone:** export size 256 / 512 / 1024 / 2048; margin
  (quiet zone) slider 0–160 px, default 90 px (≈ 4.4 modules at the default
  size for a short link — raised from 80 px after the re-test measured 3.9).
- **Logo:** upload any image; the logo is centred in the code with an
  optional "clear dots behind logo" toggle and a size slider (20–50% of
  width). Adding a logo **automatically raises error correction to H**
  with a note explaining why.
- **Frames:** No frame / Border / Rounded card / Label below (custom label
  text, default "Scan me"). Frames are baked into the PNG export via canvas
  compositing so the download matches the preview; SVG export is always
  the plain code (noted on the page).
- **Live version/modules readout:** computed with the `qrcode` package
  (`QRCode.create`) — version, module grid (e.g. 25 × 25), character count,
  Byte mode, EC level, export size.
- **Scan-safety check (real, not a label):** after every render the
  displayed canvas is decoded with **jsQR** and compared to the exact
  payload; plus a WCAG contrast ratio (needs ≥ 4.5:1), quiet-zone size in
  modules (needs ≥ 4), and logo-area coverage (needs ≤ ~30%). Each line
  shows ✓ or ⚠ with what to change.
- **Downloads:** PNG (with frame) and SVG, via `downloadBlob`; plus a
  "Copy encoded text" button that copies the exact payload string.
- Everything runs in the browser — content and logo never leave the device;
  the encoded payload is shown on the page so the user can see exactly
  what the code contains.

### Wiring

- `src/tools/JellykitImageStudio.tsx`: the `qr-generator` slug now renders
  `<QrGenerator />`. The `wifi-qr` / `vcard-qr` slugs keep the old simple
  page (they work as single-purpose pages; the new generator covers their
  types too).
- `src/index.css`: `.qr-preview canvas` scales the export-size canvas to
  the preview column.
- `src/data/tools.ts`: the `qr-generator` description now lists the real
  features instead of the generic stub line.
- New dependencies: `qr-code-styling@1.9.2`, `jsqr@1.4.0`
  (`package.json` / `package-lock.json`).

## Live re-test

Re-tested live in the cloud browser 2026-12-05 18:25–18:29 IST
(deployment `5dc6725a`), 7 steps — **overall PASS**:

1. **New UI — PASS.** All 8 type tabs, Style (dot/corner/EC), Colours,
   Size & quiet zone, Logo, Frame, Download PNG/SVG, Live preview, Code
   details, Scan-safety check all present. Not the old one-textbox page.
2. **Default Link QR — PASS.** Preview rendered. Code details: Version 2
   (25 × 25 modules), EC M, 25 characters, Byte mode, 512 × 512 px.
   Scan-safety: ✓ decodes back to the exact content, ✓ contrast 17.7:1.
   Quiet zone read 3.9 modules (just under 4) — see fix (a) below.
3. **Wi-Fi — PASS.** SSID `TestNet`, password `secret123` → payload
   `WIFI:T:WPA;S:TestNet;P:secret123;;`, Version 3 (29 × 29), 34 chars,
   scan-safety all ✓, quiet zone 4.5 modules.
4. **Dots + EC H — PASS.** Preview updated to round dots, no error.
   Version 4 (33 × 33), EC H, scan-safety all ✓, quiet zone 5.2.
5. **Logo upload — PASS.** photo.jpg uploaded; logo centred in the code,
   thumbnail + Remove button shown, logo size 40%, "Clear dots behind
   logo" on. Scan-safety still ✓ decodes; logo covers ~16% of the area
   (within the safe ~30%). The auto-bump to H could not be observed as a
   change because EC was already H from step 4 — it stayed H.
6. **Downloads — PASS, both files actually arrived.** `qr-code.png`
   386 KB (512 × 512, verified PNG header + dimensions) and `qr-code.svg`
   76 KB (verified real SVG with QR dot geometry, 512 × 512 viewBox).
7. **Gradient dots — PASS.** Toggle on → gradient controls appeared,
   dots on the right turned blue, no error, scan-safety stayed all ✓.
   No visible errors or broken controls; no console panel was opened, so
   console silence is not a console-log verification.

### Three minor findings from the re-test — fixed in source

(a) **Default URL was wrong:** the component defaulted to
`https://zeropdf.pages.dev` (missing the "s") instead of
`https://zeropdfs.pages.dev`. Fixed: default is now the real site URL.
(b) **Quiet zone 3.9 modules at default:** margin 80 px is just under 4
modules for a Version 2 code at 512 px. Fixed: default margin raised to
90 px (≈ 4.4 modules); the checklist still warns below 4.
(c) **Stale preview on empty payload:** switching to Wi-Fi with an empty
SSID left the old Link QR visible while the panel said "Enter something
to encode". Fixed: the preview hides and a dashed placeholder shows
until the payload is non-empty.
(d) The scan check ran 250 ms after re-render and briefly showed a
transient "did NOT decode" warning mid-render; settled to ✓. Delay
raised to 400 ms so the check reads the settled canvas.

Fixes (a)–(d) are type-clean (`tsc --noEmit` clean) and pushed to GitHub
in `src/components/QrGenerator.tsx`; they ship with the next deploy —
**no redeploy was run from this copy**, because the main chat is editing
DEV batch-7 code in the same working copy and owns the next deploy.

## Files changed

- `src/components/QrGenerator.tsx` (new, ~470 lines)
- `src/tools/JellykitImageStudio.tsx` — QR branch split, new component wired
- `src/index.css` — `.qr-preview canvas` scaling rule
- `src/data/tools.ts` — qr-generator description
- `package.json`, `package-lock.json` — qr-code-styling + jsqr

## What is NOT fixed in this batch

- `wifi-qr` / `vcard-qr` still use the old one-textbox page (functional,
  just not rebuilt — the new generator's Wi-Fi and Contact types cover the
  same payloads).
- The `qr-scanner` tool was not touched (separate tool, separate audit item).
