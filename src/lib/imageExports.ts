/** JPEG exports must honour metadata and byte promises on the actual downloaded bytes. */
export function encodeJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob?.type === 'image/jpeg' ? resolve(blob) : reject(new Error('JPEG export failed.')),
    'image/jpeg', quality,
  ));
}

/** Canvas encoders typically emit an uncalibrated JFIF density, or 96 DPI.
 * Rewrite only the density marker, leaving the compressed pixels untouched. */
export async function jpegAt300Dpi(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const jpeg = await encodeJpeg(canvas, quality);
  const head = new Uint8Array(await jpeg.slice(0, 20).arrayBuffer());
  if (head[0] !== 0xff || head[1] !== 0xd8) throw new Error('Invalid JPEG export.');
  // APP0, length, "JFIF\0", version 1.01, dots/inch, 300 × 300, no thumbnail.
  const app0 = new Uint8Array([255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1, 1, 44, 1, 44, 0, 0]);
  if (head[2] === 255 && head[3] === 224 && head[4] * 256 + head[5] >= 16 &&
      String.fromCharCode(...head.slice(6, 11)) === 'JFIF\0') {
    return new Blob([jpeg.slice(0, 13), app0.slice(11, 16), jpeg.slice(18)], { type: jpeg.type });
  }
  return new Blob([jpeg.slice(0, 2), app0, jpeg.slice(2)], { type: jpeg.type });
}

/** Encode the final composited image. Prefer full size, reducing dimensions
 * only if the quality floor cannot satisfy capBytes. Never label an overshoot
 * a success, even when adding the optional caption or signature. */
export async function fitJpeg(
  img: HTMLImageElement, capBytes: number,
  overlay?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): Promise<{ blob: Blob; preview: Blob; width: number; height: number; quality: number }> {
  if (!Number.isSafeInteger(capBytes) || capBytes < 10 * 1024) throw new Error('Enter a target of at least 10 KB.');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  let scale = 1;
  for (let pass = 0; pass < 8; pass++) {
    const w = canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const drawBase = () => {
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
    };
    drawBase();
    overlay?.(ctx, w, h);
    let lo = 45, hi = 98;
    let best = await encodeJpeg(canvas, lo / 100);
    if (best.size > capBytes) {
      scale *= Math.min(.9, .96 * Math.sqrt(capBytes / best.size));
      continue;
    }
    while (lo < hi) {
      const q = Math.ceil((lo + hi) / 2);
      const candidate = await encodeJpeg(canvas, q / 100);
      if (candidate.size <= capBytes) { best = candidate; lo = q; }
      else hi = q - 1;
    }
    // The preview has a live DOM caption: it needs the uncaptioned base.
    if (overlay) drawBase();
    const preview = overlay ? await encodeJpeg(canvas, lo / 100) : best;
    return { blob: best, preview, width: w, height: h, quality: lo };
  }
  throw new Error('Could not fit this image within the limit. Increase the target size.');
}

