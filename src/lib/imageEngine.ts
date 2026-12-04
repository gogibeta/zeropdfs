import { removeBackgroundRGBA } from './wasmAccel';

export async function fileToImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`Failed to decode ${file.name}`)); };
    img.src = url;
  });
}

export async function processImageCanvas(
  file: File,
  opts: {
    format?: 'image/jpeg' | 'image/png' | 'image/webp';
    quality?: number;
    width?: number;
    height?: number;
    rotate?: number;
    flipH?: boolean;
    flipV?: boolean;
    filter?: string;
    watermark?: string;
    removeBg?: { tolerance: number; targetRGB?: [number, number, number]; inkRGB?: [number, number, number] };
  }
): Promise<{ blob: Blob; width: number; height: number; dataUrl: string; removed?: number }> {
  const img = await fileToImage(file);
  const w = opts.width && opts.width > 0 ? opts.width : img.naturalWidth;
  const h = opts.height && opts.height > 0 ? opts.height : img.naturalHeight;
  const rot = ((opts.rotate || 0) % 360 + 360) % 360;
  const swap = rot === 90 || rot === 270;

  const canvas = document.createElement('canvas');
  canvas.width = swap ? h : w;
  canvas.height = swap ? w : h;
  const ctx = canvas.getContext('2d')!;
  if (opts.filter && opts.filter !== 'none') ctx.filter = opts.filter;

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.scale(opts.flipH ? -1 : 1, opts.flipV ? -1 : 1);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();

  let removed: number | undefined;
  if (opts.removeBg) {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const [tr, tg, tb] = opts.removeBg.targetRGB || [255, 255, 255];
    removeBackgroundRGBA(imgData.data, tr, tg, tb, opts.removeBg.tolerance, opts.removeBg.inkRGB);
    ctx.putImageData(imgData, 0, 0);
    // Report how much background was actually removed, so the UI can warn
    // when nothing matched (e.g. a photo with no solid background).
    let transparent = 0;
    for (let i = 3; i < imgData.data.length; i += 4) if (imgData.data[i] === 0) transparent++;
    removed = transparent / Math.max(1, imgData.data.length / 4);
  }

  if (opts.watermark && opts.watermark.trim()) {
    ctx.filter = 'none';
    ctx.font = `bold ${Math.max(18, Math.round(canvas.width / 20))}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    ctx.textAlign = 'center';
    ctx.strokeText(opts.watermark, canvas.width / 2, canvas.height - 28);
    ctx.fillText(opts.watermark, canvas.width / 2, canvas.height - 28);
  }

  const fmt = opts.removeBg ? 'image/png' : (opts.format || 'image/webp');
  const q = opts.quality ?? 0.85;
  const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), fmt, q));
  const dataUrl = URL.createObjectURL(blob);
  return { blob, width: canvas.width, height: canvas.height, dataUrl, removed };
}

export interface PersonCutoutResult {
  blob: Blob;
  width: number;
  height: number;
  dataUrl: string;
  /** Fraction of pixels made transparent. */
  removed: number;
}

/** Lazily created MediaPipe selfie segmenter (person photos). The model and
 * WASM runtime download from CDN on first use (~2 MB) and are then cached;
 * segmentation itself runs 100% locally. GPU delegate with CPU fallback. */
let segmenterPromise: Promise<{
  segment: (src: HTMLCanvasElement) => { categoryMask?: { width: number; height: number; getAsUint8Array: () => Uint8Array } | null };
}> | null = null;

async function getPersonSegmenter() {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const vision = await import('@mediapipe/tasks-vision');
      const fileset = await vision.FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
      );
      const modelAssetPath =
        'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';
      const opts = (delegate: 'GPU' | 'CPU') => ({
        baseOptions: { modelAssetPath, delegate },
        runningMode: 'IMAGE' as const,
        outputCategoryMask: true,
      });
      try {
        return await vision.ImageSegmenter.createFromOptions(fileset, opts('GPU'));
      } catch {
        return await vision.ImageSegmenter.createFromOptions(fileset, opts('CPU'));
      }
    })();
    segmenterPromise = segmenterPromise.catch((e) => {
      segmenterPromise = null;
      throw e;
    });
  }
  return segmenterPromise;
}

/** Cut out the person in a real photo with AI segmentation. Unlike the
 * color-distance method, this works on busy/non-solid backgrounds. Throws
 * Error('NO_PERSON') when no person is found, so the caller can fall back
 * to the color method. Returns a PNG with a transparent background. */
export async function removePersonBackground(file: File): Promise<PersonCutoutResult> {
  const img = await fileToImage(file);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);

  const segmenter = await getPersonSegmenter();
  const result = segmenter.segment(canvas);
  const mask = result.categoryMask;
  if (!mask) throw new Error('NO_PERSON');
  const raw = mask.getAsUint8Array();
  const mw = mask.width;
  const mh = mask.height;

  // Resample the mask to the image size if it came back at another
  // resolution (nearest neighbour keeps the person/background split crisp).
  const person = new Uint8Array(w * h);
  let personPx = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = raw[Math.min(mh - 1, Math.floor((y * mh) / h)) * mw + Math.min(mw - 1, Math.floor((x * mw) / w))];
      // Mask values are category indices: 0 = background, anything else =
      // person (some builds emit 1, some 255 — both are non-zero).
      const isPerson = v !== 0;
      person[y * w + x] = isPerson ? 255 : 0;
      if (isPerson) personPx++;
    }
  }
  const frac = personPx / (w * h);
  if (frac < 0.01 || frac > 0.99) throw new Error('NO_PERSON');

  // Feather the edge with a 3x3 box blur so the cutout is not jagged.
  const alpha = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          sum += person[ny * w + nx];
          n++;
        }
      }
      alpha[y * w + x] = Math.round(sum / n);
    }
  }

  const imgData = ctx.getImageData(0, 0, w, h);
  let transparent = 0;
  for (let i = 0; i < w * h; i++) {
    imgData.data[i * 4 + 3] = alpha[i];
    if (alpha[i] === 0) transparent++;
  }
  ctx.putImageData(imgData, 0, 0);

  const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/png'));
  const dataUrl = URL.createObjectURL(blob);
  return { blob, width: w, height: h, dataUrl, removed: transparent / (w * h) };
}

export async function extractPalette(file: File, count = 6): Promise<string[]> {
  const img = await fileToImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, 64, 64);
  const data = ctx.getImageData(0, 0, 64, 64).data;
  const buckets = new Map<string, number>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = Math.round(data[i] / 24) * 24;
    const g = Math.round(data[i + 1] / 24) * 24;
    const b = Math.round(data[i + 2] / 24) * 24;
    const hex = `#${[r, g, b].map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('')}`;
    buckets.set(hex, (buckets.get(hex) || 0) + 1);
  }
  return Array.from(buckets.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([hex]) => hex);
}

export function wcagContrastRatio(hex1: string, hex2: string): number {
  const lum = (hex: string) => {
    const c = hex.replace('#', '');
    const rgb = [0, 2, 4].map((i) => {
      const v = parseInt(c.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const l1 = lum(hex1);
  const l2 = lum(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
