# 23rd changes — UI overhaul part 7: "Your file is ready" toast redesign

The complaint: the download toast was an oversized centred card whose
filename wrapped mid-word and covered the preview and the Touch up button
(screenshot in `~/workspace/user/media_library/image/image-80f3171b.png`).

## The toast (`src/components/DownloadBar.tsx`)

- Was: a wide centred card (`fixed inset-x-4 bottom-4 max-w-xl`), the
  full filename in `break-all` (wraps mid-word), a button repeating the
  full filename ("Download {filename}"), a text "Dismiss" button.
- Now: a compact card pinned to the **bottom-right corner**
  (`fixed bottom-4 right-4 w-[calc(100vw-2rem)] max-w-sm`), a green ✓
  check, "Your file is ready" + the filename on its own small mono line,
  middle-truncated (`shortName`: first 20 chars + … + last 14, full name
  on hover via `title`), a short blue **"Download"** button, and a small
  × dismiss. It no longer sits over the centre of the page, so it cannot
  cover the preview or the Touch up button.

## Anchor downloads now show the toast too (`src/lib/sanitize.ts`)

- `announceDownload` was module-private — only `downloadBlob` /
  `downloadBytes` triggered the bar. Plain `<a>` downloads (wifi-qr /
  vcard-qr, barcode, audio waveform/spectrogram) showed no toast at all.
- `announceDownload` is now exported, and the three anchor downloads
  announce after their click (`fetch(url).then(r => r.blob())`, then
  announce — the file still downloads via the anchor, the bar appears
  with a working re-download button). QrGenerator and the image/audio
  `saveBlob` paths already went through `downloadBlob`, so they were
  already announcing.

## In-page Download buttons (`src/tools/JellykitImageStudio.tsx`, `src/tools/JellykitMediaTools.tsx`)

- The verification caught the same mid-word wrap in the page itself:
  the full-width EXPORT buttons read "Download photo_image-resize.webp"
  and wrapped across two lines. Both now say just **"Download"**, with
  the filename as a separate small truncated mono line above the button
  (full name on hover).

## Live verification (deployments `9dff4cef` then `aa7cbc55`, 2026-12-06 19:17–19:23 IST)

- Image-resize PASS: compact bottom-right card (~385px), filename
  "photo_image-resize.webp" on one line, no wrap; button "Download";
  × dismiss; preview fully visible, toast over empty background.
- Wifi QR PASS: Generate → Download PNG → the toast NOW APPEARS (same
  compact card, "wifi-qr.png", Download, ×).
- Re-test after the button fix PASS (both tools): EXPORT section shows
  the filename on its own line above a full-width blue "Download"
  button, no wrap anywhere; audio-trimmer "tone_audio-trimmer.wav"
  same. Caveat: the tested filenames (23–24 chars) fit in full, so the
  ellipsis truncation for very long names was not exercised live — the
  truncation is the same `truncate` + middle-cut logic used elsewhere.
- Note: the first deploy command was cut off by a runtime restart after
  the build (harden-dist done, deploy never ran); re-deployed cleanly
  as `aa7cbc55`.

## UI overhaul — complete

Home, editor, shared shell, image/PDF/audio two-column shells, VALUES
panels, and now the DownloadBar are all done and live-verified. Next in
the order: schema JSON-LD rebuild, then GTA ×6, Discord, IMG, PDF/MISC,
final sweep (all in todo.md).
