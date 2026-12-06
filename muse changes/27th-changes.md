# 27th changes — IMG batch: 45 image tools, live-verified 13/14 (+1 fixed after)

Deployment `ed30f10e` (first verification 13/14, 2026-12-06 20:31–20:37 IST); the one FAIL (image-filters) was fixed the same evening and re-verified PASS in the batch-28 run (deployment `a24e94dc`). Status file: `~/workspace/zeropdfs-audit/img-batch-status.md`.

## What was wrong

45 image tools in the fix list were stubs, broken, or silently doing the wrong thing (optimising instead of inspecting, echoing instead of processing, fake outputs). All rebuilt on a real pixel engine.

## The engine (`src/lib/imageEngine.ts`, node-verified 36/36)

- `PixelOp` + `applyPixelOp` — grayscale, sepia, invert, brightness, contrast, saturate, hueRotate (YIQ), gamma, threshold, posterize, duotone, colorize, colorblind (Machado), pixelate, halftone, vignette, filmGrain (LCG seed 123456789), sharpen, emboss, sobel, boxBlurRGBA, rounded.
- `FILTER_PRESETS` (12) + `EFFECTS_21`.
- `processImageCanvas` extended — fit stretch/contain/cover, crop, pixelOp, bg letterbox, watermarkPos; single W or H preserves aspect; JPEG flattens onto bg||white.
- SVG detection + `svgToImage`.
- `decodeGif` / `encodeGif` — own LZW, median-cut, NETSCAPE loop (0=forever, 1=omit, n=repeats), colours 64/128/256.
- `parseExif` — JPEG APP1 + PNG eXIf; GPS IFD → decimal-degree tags; ExifTag shape {label, value}, Make label "Camera make".
- `encodeIco`; `encodeTiff` lives in convertEngine.ts.

## New file `src/tools/JellykitImageSpecial.tsx`

- VideoToGif, BackgroundGenerator (14 types), WebcamPhoto, TextFavicon (ZIP = 7 PNGs + real favicon.ico + webmanifest + head snippet).

## JellykitImageStudio.tsx surgery

- OP_CHAINS for 19 slugs; branches for gif-frames, gif-maker, qr-scanner (jsQR — decoded "https://zeropdfs.pages.dev" in verification), image-split, image-crop, image-pixelate/image-redact (RegionOverlay drag rects), remove-metadata/exif-remover (parseExif first; lastModified===0 → "unknown", no bogus 1970), image-to-ico (real ICO 16/32/48/256), sprite-sheet, contact-sheet, mockup frames (macos/windows/browser/phone), rounded-corners, image-border, favicon cover fit, social maker (headline/sub/bg/fit/zoom/darken/safe-area), green-screen bgMode honoured, vCard field form, image-viewer (zoom/bg/gallery/fullscreen), image-effects (21 effects + duotone colours/strength) + image-filters presets merged in (mutual exclusion).

## Verification highlights (13/14)

- image-crop drag "Selected 61% × 33%" → 491×198.
- gif-frames: 20 frames from anim.gif.
- video-to-gif: 48 frames. Minor (NOT fixed, cosmetic): filename `clip_clip.gif` — double base name.
- exif-viewer: honest "none found" on a photo with no EXIF.
- qr-scanner: decoded the fixture QR to https://zeropdfs.pages.dev.
- image-to-ico: real multi-size ICO.
- **FAIL — image-filters**: the slug had been merged into image-effects in the batch-12 dedupe, so the page served the wrong tool. Fixed by merging the 12-preset dropdown into image-effects + a note; re-verified PASS in the batch-28 run (Cinematic preset visibly changed the image; crop download correctly named `photo_cropped.webp`).

## Files changed

- `src/lib/imageEngine.ts` — the engine (see above).
- `src/tools/JellykitImageSpecial.tsx` — new file.
- `src/tools/JellykitImageStudio.tsx` — OP_CHAINS + all branches.
- `src/lib/slugAliases.ts` / `src/data/tools.ts` — image-filters merge.
