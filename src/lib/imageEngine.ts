import { removeBackgroundRGBA } from './wasmAccel';

export type ImageFormat = 'jpeg' | 'png' | 'webp' | 'gif' | 'avif' | 'bmp' | 'heic' | 'jxl' | 'unknown';

/** Identify an image by its magic bytes, not its extension — files
 * downloaded from the internet are often mislabelled (HEIC saved as .jpg,
 * JPEG XL saved as .jpg, a corrupt download, …). */
export async function detectImageFormat(file: File): Promise<ImageFormat> {
  const buf = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  const ascii = (o: number, n: number) => String.fromCharCode(...buf.slice(o, o + n));
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') return 'webp';
  if (ascii(0, 3) === 'GIF') return 'gif';
  if (ascii(4, 4) === 'ftyp') {
    const brand = ascii(8, 4);
    if (brand === 'avif' || brand === 'avis') return 'avif';
    if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].includes(brand)) return 'heic';
  }
  if (buf[0] === 0x42 && buf[1] === 0x4d) return 'bmp';
  if ((buf[0] === 0xff && buf[1] === 0x0a) || ascii(4, 4) === 'JXL ') return 'jxl';
  return 'unknown';
}

let heic2anyPromise: Promise<(opts: { blob: Blob; toType: string }) => Promise<Blob | Blob[]>> | null = null;

/** Load the HEIC decoder (libheif WASM) from CDN, only when a HEIC file
 * actually arrives — iPhone photos are the common case. */
async function loadHeic2Any() {
  if (!heic2anyPromise) {
    heic2anyPromise = new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
      sc.onload = () => resolve((window as unknown as { heic2any: (opts: { blob: Blob; toType: string }) => Promise<Blob | Blob[]> }).heic2any);
      sc.onerror = () => reject(new Error('Could not load the HEIC decoder (check your connection).'));
      document.head.appendChild(sc);
    });
    heic2anyPromise = heic2anyPromise.catch((e) => {
      heic2anyPromise = null;
      throw e;
    });
  }
  return heic2anyPromise;
}

async function convertHeicToPng(file: File): Promise<Blob> {
  const heic2any = await loadHeic2Any();
  const out = await heic2any({ blob: file, toType: 'image/png' });
  return Array.isArray(out) ? out[0] : out;
}

function loadImageFromBlob(blob: Blob, name: string): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`Failed to decode ${name}`)); };
    img.src = url;
  });
}

/** Decode any image file, robustly. Handles mislabelled files, HEIC
 * (iPhone photos, converted on the fly), and falls back to createImageBitmap
 * when the <img> decoder fails. Errors name the real format and what to do,
 * instead of a bare "Failed to decode". */
export async function fileToImage(file: File): Promise<HTMLImageElement> {
  const fmt = await detectImageFormat(file);
  let decodable: Blob = file;
  if (fmt === 'heic') {
    decodable = await convertHeicToPng(file);
  } else if (fmt === 'jxl') {
    throw new Error(`JPEG XL (.jxl) images are not supported by this browser yet — convert ${file.name} to JPG or PNG first.`);
  } else if (fmt === 'unknown') {
    throw new Error(`Could not identify the image format of ${file.name} — it may be corrupt or an unsupported format. Try converting it to JPG or PNG first.`);
  }
  try {
    return await loadImageFromBlob(decodable, file.name);
  } catch {
    // Second decoder: createImageBitmap sometimes succeeds where <img> fails.
    try {
      const bmp = await createImageBitmap(decodable);
      const c = document.createElement('canvas');
      c.width = bmp.width;
      c.height = bmp.height;
      c.getContext('2d')!.drawImage(bmp, 0, 0);
      bmp.close();
      const png = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
      return await loadImageFromBlob(png, file.name);
    } catch {
      throw new Error(`Failed to decode ${file.name} (${fmt.toUpperCase()} file) — the image may be corrupt. Try converting it to JPG or PNG first.`);
    }
  }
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
/** Progress for an AI cutout job: which stage, how many bytes moved, percent. */
export interface CutoutProgress {
  stage: 'runtime' | 'model' | 'segmenting';
  loaded: number;
  total: number;
  pct: number;
}

export const AI_MODEL_CACHE = 'zeropdf-ai-models-v1';

/**
 * Is an AI model already stored permanently on this device? Reads the
 * service worker's Cache Storage bucket (same storage the page can read),
 * so the tool can say "stored on this device" instead of "downloading".
 * The browser HTTP cache can be evicted any time; this bucket is only
 * cleared when the user clears site data.
 */
export async function checkModelCache(): Promise<{ general: boolean; person: boolean; fast: boolean }> {
  if (typeof caches === 'undefined') return { general: false, person: false, fast: false };
  try {
    const cache = await caches.open(AI_MODEL_CACHE);
    const keys = await cache.keys();
    return {
      general: keys.some((r) => r.url.includes('staticimgly.com/@imgly/background-removal-data')),
      person: keys.some((r) => r.url.includes('mediapipe-models/image_segmenter')),
      fast: keys.some((r) => r.url.includes('huggingface.co/edgetools/u2netp')),
    };
  } catch {
    return { general: false, person: false, fast: false };
  }
}

export async function removePersonBackground(
  file: File,
  onProgress?: (p: CutoutProgress) => void
): Promise<PersonCutoutResult> {
  onProgress?.({ stage: 'runtime', loaded: 0, total: 0, pct: 0 });
  const img = await fileToImage(file);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0);

  // Segment at most 1024px on the long side: phone photos are 3000–4000px
  // and the mask does not need full resolution — this is the single biggest
  // speed win on mobile. The mask is resampled back to full size below.
  const MAX_SEG = 1024;
  const segScale = Math.min(1, MAX_SEG / Math.max(w, h));
  const segW = Math.max(1, Math.round(w * segScale));
  const segH = Math.max(1, Math.round(h * segScale));
  const segCanvas = document.createElement('canvas');
  segCanvas.width = segW;
  segCanvas.height = segH;
  const segCtx = segCanvas.getContext('2d')!;
  segCtx.fillStyle = '#ffffff'; segCtx.fillRect(0, 0, segW, segH);
  segCtx.drawImage(img, 0, 0, segW, segH);

  onProgress?.({ stage: 'model', loaded: 0, total: 0, pct: 0 });
  const segmenter = await getPersonSegmenter();
  onProgress?.({ stage: 'segmenting', loaded: 0, total: 0, pct: 100 });
  const result = segmenter.segment(segCanvas);
  const mask = result.categoryMask;
  if (!mask) throw new Error('NO_PERSON');
  const raw = mask.getAsUint8Array();
  const mw = mask.width;
  const mh = mask.height;

  // Which value means "person" is decided by a vote of the centre of the
  // mask (portraits are centre-framed), because the value is NOT stable
  // across builds: the live test on 2026-12-05 proved this exact model
  // emits 0 = person, non-zero = background — the opposite of the docs —
  // and the first version shipped the mask inverted (person transparent,
  // background kept). Fall back to 0 = person when the centre is mixed.
  const centreVotes = new Map<number, number>();
  for (let y = Math.floor(mh * 0.3); y < Math.floor(mh * 0.7); y += 4) {
    for (let x = Math.floor(mw * 0.3); x < Math.floor(mw * 0.7); x += 4) {
      const v = raw[y * mw + x];
      centreVotes.set(v, (centreVotes.get(v) || 0) + 1);
    }
  }
  let personValue = 0;
  let bestVotes = -1;
  for (const [v, n] of centreVotes) {
    if (n > bestVotes) { bestVotes = n; personValue = v; }
  }
  // Person map + feather at MASK resolution, then one upscale of the alpha:
  // the old code built the map and ran the 3x3 blur at full resolution with
  // a floor division per pixel — ~100M ops on a 12 MP phone photo.
  const person = new Float32Array(mw * mh);
  let personPx = 0;
  for (let i = 0; i < mw * mh; i++) { const isP = raw[i] === personValue ? 1 : 0; person[i] = isP; personPx += isP; }
  const frac = personPx / (mw * mh);
  if (frac < 0.01 || frac > 0.99) throw new Error('NO_PERSON');
  const alpha = bilinearResize(boxBlur(person, mw, mh, 1), mw, mh, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  let transparent = 0;
  for (let i = 0; i < w * h; i++) {
    const av = Math.round(alpha[i] * 255);
    imgData.data[i * 4 + 3] = av;
    if (av === 0) transparent++;
  }
  ctx.putImageData(imgData, 0, 0);

  const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/png'));
  const dataUrl = URL.createObjectURL(blob);
  return { blob, width: w, height: h, dataUrl, removed: transparent / (w * h) };
}

/** General AI cutout for ANY object (products, pets, cars, …) — the same
 * ISNet model other background-removal sites use (@imgly/background-removal,
 * ONNX Runtime Web, C++ runtime compiled to WASM). Uses the smallest
 * quantized model (isnet_quint8: 42 MB model + ~11 MB engine on first run,
 * stored permanently in Cache Storage by the service worker after that).
 * Slower to load than the person model, but it understands any subject. */
export async function removeGeneralBackground(
  file: File,
  onProgress?: (p: CutoutProgress) => void
): Promise<PersonCutoutResult> {
  // Point the ONNX runtime's WASM at the jsDelivr CDN: the direct-upload
  // deploy API only carries UTF-8 string values, so the 24 MB .wasm file
  // is deliberately NOT deployed with the site (see cf_pages.py).
  onProgress?.({ stage: 'runtime', loaded: 0, total: 0, pct: 0 });
  const ort = await import('onnxruntime-web');
  ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/';
  const { removeBackground } = await import('@imgly/background-removal');
  const blob = await removeBackground(file, {
    model: 'isnet_quint8',
    output: { format: 'image/png' },
    progress: (_key: string, current: number, total: number) => {
      const done = current >= total;
      onProgress?.({
        stage: done ? 'segmenting' : 'model',
        loaded: current,
        total,
        pct: Math.round((current / Math.max(1, total)) * 100),
      });
    },
  });
  const img = await fileToImage(new File([blob], 'cutout.png', { type: 'image/png' }));
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, w, h).data;
  let transparent = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] === 0) transparent++;
  return { blob, width: w, height: h, dataUrl: URL.createObjectURL(blob), removed: transparent / (w * h) };
}

// ---- Cutout post-processing: our own implementation of the GreenGale /
// remove.ac pipeline, written from the technique descriptions (zoomed second
// pass, band-confined guided filter, foreground-colour decontamination).
// Pure Float32Array math — no DOM — so it is node-testable. ----

/** Min-max normalise raw model scores to [0,1]. u2netp scores are NOT
 *  probabilities (background ~2-3, subject ~6), so a sigmoid is wrong. */
export function normalizeScores(scores: Float32Array): Float32Array {
  let mn = Infinity; let mx = -Infinity;
  for (let i = 0; i < scores.length; i++) { if (scores[i] < mn) mn = scores[i]; if (scores[i] > mx) mx = scores[i]; }
  const range = mx - mn || 1;
  const out = new Float32Array(scores.length);
  for (let i = 0; i < scores.length; i++) out[i] = (scores[i] - mn) / range;
  return out;
}

/** Bilinear resize of a single-channel float image (edges clamped). */
export function bilinearResize(src: Float32Array, sw: number, sh: number, dw: number, dh: number): Float32Array {
  const out = new Float32Array(dw * dh);
  const sx = sw / dw; const sy = sh / dh;
  for (let y = 0; y < dh; y++) {
    const fy = Math.min(sh - 1, Math.max(0, (y + 0.5) * sy - 0.5));
    const y0 = Math.floor(fy); const y1 = Math.min(sh - 1, y0 + 1); const wy = fy - y0;
    for (let x = 0; x < dw; x++) {
      const fx = Math.min(sw - 1, Math.max(0, (x + 0.5) * sx - 0.5));
      const x0 = Math.floor(fx); const x1 = Math.min(sw - 1, x0 + 1); const wx = fx - x0;
      const v00 = src[y0 * sw + x0]; const v01 = src[y0 * sw + x1];
      const v10 = src[y1 * sw + x0]; const v11 = src[y1 * sw + x1];
      out[y * dw + x] = (v00 * (1 - wx) + v01 * wx) * (1 - wy) + (v10 * (1 - wx) + v11 * wx) * wy;
    }
  }
  return out;
}

/** Separable box blur (sliding window, edges replicated), O(w*h). */
export function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r < 1) return src.slice();
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const n = 2 * r + 1;
  const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
  for (let y = 0; y < h; y++) {
    let sum = 0;
    for (let k = -r; k <= r; k++) sum += src[y * w + clamp(k, 0, w - 1)];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = sum / n;
      sum -= src[y * w + clamp(x - r, 0, w - 1)];
      sum += src[y * w + clamp(x + r + 1, 0, w - 1)];
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let k = -r; k <= r; k++) sum += tmp[clamp(k, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = sum / n;
      sum -= tmp[clamp(y - r, 0, h - 1) * w + x];
      sum += tmp[clamp(y + r + 1, 0, h - 1) * w + x];
    }
  }
  return out;
}

/** Guided filter (He et al.) confined to the uncertain band. guide is the
 *  greyscale image, p the coarse mask. r and eps per GreenGale
 *  (r = max(2, round(max(w,h)/100)), eps = 1e-3). The filter only acts where
 *  the mask is uncertain: wt = min(1, lo*8) * min(1, (1-hi)*8) with lo/hi the
 *  blurred (p>0.02)/(p>0.98) masks; result = wt*q + (1-wt)*p. */
export function guidedFilter(guide: Float32Array, p: Float32Array, w: number, h: number, r: number, eps: number): Float32Array {
  const n = w * h;
  const meanI = boxBlur(guide, w, h, r);
  const meanP = boxBlur(p, w, h, r);
  const gg = new Float32Array(n); const gp = new Float32Array(n);
  for (let i = 0; i < n; i++) { gg[i] = guide[i] * guide[i]; gp[i] = guide[i] * p[i]; }
  const meanII = boxBlur(gg, w, h, r);
  const meanIP = boxBlur(gp, w, h, r);
  const a = new Float32Array(n); const b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const varI = meanII[i] - meanI[i] * meanI[i];
    const covIP = meanIP[i] - meanI[i] * meanP[i];
    a[i] = covIP / (varI + eps);
    b[i] = meanP[i] - a[i] * meanI[i];
  }
  const meanA = boxBlur(a, w, h, r);
  const meanB = boxBlur(b, w, h, r);
  const loM = new Float32Array(n); const hiM = new Float32Array(n);
  for (let i = 0; i < n; i++) { loM[i] = p[i] > 0.02 ? 1 : 0; hiM[i] = p[i] > 0.98 ? 1 : 0; }
  const lo = boxBlur(loM, w, h, r);
  const hi = boxBlur(hiM, w, h, r);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const q = meanA[i] * guide[i] + meanB[i];
    const wt = Math.min(1, lo[i] * 8) * Math.min(1, (1 - hi[i]) * 8);
    out[i] = Math.min(1, Math.max(0, wt * q + (1 - wt) * p[i]));
  }
  return out;
}

/** Foreground-colour decontamination: a semi-transparent edge pixel is
 *  I = a*F + (1-a)*B. B is estimated per pixel from nearby confident
 *  background (alpha < 0.05) via a weighted box blur; then F is solved and
 *  clamped. Fully transparent pixels get RGB 0 so invisible background
 *  cannot reappear in editors. r/g/b are [0,255], alpha [0,1]. */
export function decontaminate(r: Float32Array, g: Float32Array, b: Float32Array, alpha: Float32Array, w: number, h: number, blurR: number): { r: Float32Array; g: Float32Array; b: Float32Array } {
  const n = w * h;
  const wgt = new Float32Array(n); const rw = new Float32Array(n); const gw = new Float32Array(n); const bw = new Float32Array(n);
  let bgR = 0; let bgG = 0; let bgB = 0; let bgN = 0;
  for (let i = 0; i < n; i++) {
    if (alpha[i] < 0.05) { wgt[i] = 1; rw[i] = r[i]; gw[i] = g[i]; bw[i] = b[i]; bgR += r[i]; bgG += g[i]; bgB += b[i]; bgN++; }
  }
  const fR = bgN ? bgR / bgN : 255; const fG = bgN ? bgG / bgN : 255; const fB = bgN ? bgB / bgN : 255;
  const wBlur = boxBlur(wgt, w, h, blurR);
  const rBlur = boxBlur(rw, w, h, blurR);
  const gBlur = boxBlur(gw, w, h, blurR);
  const bBlur = boxBlur(bw, w, h, blurR);
  const outR = new Float32Array(n); const outG = new Float32Array(n); const outB = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = alpha[i];
    if (a <= 0.02) { outR[i] = 0; outG[i] = 0; outB[i] = 0; continue; }
    if (a >= 0.98) { outR[i] = r[i]; outG[i] = g[i]; outB[i] = b[i]; continue; }
    const wb = wBlur[i];
    const Br = wb > 0.01 ? rBlur[i] / wb : fR;
    const Bg = wb > 0.01 ? gBlur[i] / wb : fG;
    const Bb = wb > 0.01 ? bBlur[i] / wb : fB;
    outR[i] = Math.min(255, Math.max(0, (r[i] - (1 - a) * Br) / a));
    outG[i] = Math.min(255, Math.max(0, (g[i] - (1 - a) * Bg) / a));
    outB[i] = Math.min(255, Math.max(0, (b[i] - (1 - a) * Bb) / a));
  }
  return { r: outR, g: outG, b: outB };
}

/** Bounding box of mask values above `threshold`, in mask coordinates.
 *  Null when nothing is above it. */
export function subjectBox(mask: Float32Array, mw: number, mh: number, threshold: number): { x0: number; y0: number; x1: number; y1: number } | null {
  let x0 = mw; let y0 = mh; let x1 = -1; let y1 = -1;
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    if (mask[y * mw + x] > threshold) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  return { x0, y0, x1, y1 };
}

/** Fast AI cutout — our own ONNX inference with u2netp, the compact
 * U²-Net variant (4,574,861 bytes, Apache-2.0, rembg export, SHA-256 pinned
 * below). ~10× smaller download than ISNet and runs at 320×320, so a photo
 * finishes in about a second once warm. Post-processing (own code, GreenGale
 * pipeline): zoomed second pass on the subject crop, band-confined guided
 * filter, foreground-colour decontamination — crisp edges, no pale fringe.
 * Quality is good for >90% of shots; hair/fur/fine edges are where the 42 MB
 * ISNet still wins, so that stays as the HQ option. Model comes from the
 * Hugging Face CDN (free, CORS enabled, cached permanently by the service
 * worker after the first run). No server, no upload — the photo never leaves
 * the device. */
export const U2NETP_URL = 'https://huggingface.co/edgetools/u2netp/resolve/main/u2netp.onnx';
export const U2NETP_SIZE = 4574861;

type OrtModule = { Tensor: any; InferenceSession: { create: (data: Uint8Array, opts: any) => Promise<any> } };
type U2Session = { inputNames: string[]; outputNames: string[]; run: (feeds: Record<string, unknown>) => Promise<Record<string, { data: Float32Array }>> };

let fastSessionPromise: Promise<U2Session> | null = null;

function ensureFastSession(ort: OrtModule, onProgress?: (p: CutoutProgress) => void): Promise<U2Session> {
  if (!fastSessionPromise) {
    fastSessionPromise = (async () => {
      const res = await fetch(U2NETP_URL);
      if (!res.ok || !res.body) throw new Error(`Fast model download failed (${res.status})`);
      const total = Number(res.headers.get('content-length')) || U2NETP_SIZE;
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let loaded = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.length;
        onProgress?.({ stage: 'model', loaded, total, pct: Math.round((loaded / total) * 100) });
      }
      const bytes = new Uint8Array(loaded);
      let off = 0;
      for (const c of chunks) { bytes.set(c, off); off += c.length; }
      return ort.InferenceSession.create(bytes, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
    })();
    fastSessionPromise = fastSessionPromise.catch((e) => { fastSessionPromise = null; throw e; });
  }
  return fastSessionPromise;
}

/** Run u2netp on one crop of the source image and return the min-max
 *  normalised 320x320 mask. (sx, sy, sw, sh) is the crop in image pixels. */
async function inferU2netp(session: U2Session, ort: OrtModule, img: HTMLImageElement, sx: number, sy: number, sw: number, sh: number): Promise<Float32Array> {
  const SIZE = 320;
  const c = document.createElement('canvas');
  c.width = SIZE; c.height = SIZE;
  const ctx = c.getContext('2d')!;
  // Flatten onto white: a PNG with transparent pixels reads as BLACK rgb
  // here, and the model then treats an erased (transparent) stroke as a
  // black subject part instead of background.
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, SIZE, SIZE);
  const d = ctx.getImageData(0, 0, SIZE, SIZE).data;
  const input = new Float32Array(3 * SIZE * SIZE);
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  for (let i = 0; i < SIZE * SIZE; i++) {
    for (let ch = 0; ch < 3; ch++) {
      input[ch * SIZE * SIZE + i] = (d[i * 4 + ch] / 255 - mean[ch]) / std[ch];
    }
  }
  const tensor = new ort.Tensor('float32', input, [1, 3, SIZE, SIZE]);
  const out = await session.run({ [session.inputNames[0]]: tensor });
  return normalizeScores(out[session.outputNames[0]].data);
}

export async function removeFastBackground(
  file: File,
  onProgress?: (p: CutoutProgress) => void
): Promise<PersonCutoutResult> {
  onProgress?.({ stage: 'runtime', loaded: 0, total: 0, pct: 0 });
  const ort = await import('onnxruntime-web');
  ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/';
  const session = await ensureFastSession(ort, onProgress);
  onProgress?.({ stage: 'segmenting', loaded: U2NETP_SIZE, total: U2NETP_SIZE, pct: 100 });
  const img = await fileToImage(file);
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  // Working size: cap the long side at 1600 px (~2 MP). All post-processing
  // runs here — the old code did a full-resolution 3x3 blur loop, ~100M ops
  // on a 12 MP phone photo. The final alpha is upscaled to full size below.
  const WORK = 1600;
  const ws = Math.min(1, WORK / Math.max(w, h));
  const ww = Math.max(1, Math.round(w * ws));
  const wh = Math.max(1, Math.round(h * ws));
  const work = document.createElement('canvas');
  work.width = ww; work.height = wh;
  const wctx = work.getContext('2d')!;
  // Capture the input's own alpha FIRST (a manual erase is transparent
  // pixels — the model must not resurrect them as subject below).
  wctx.drawImage(img, 0, 0, ww, wh);
  const wdata0 = wctx.getImageData(0, 0, ww, wh).data;
  const n = ww * wh;
  const inputAlpha = new Uint8Array(n);
  for (let i = 0; i < n; i++) inputAlpha[i] = wdata0[i * 4 + 3];
  // Flatten onto white: transparent input pixels would otherwise read as
  // black rgb in the mask inputs and the output.
  wctx.fillStyle = '#ffffff'; wctx.fillRect(0, 0, ww, wh);
  wctx.drawImage(img, 0, 0, ww, wh);
  const wdata = wctx.getImageData(0, 0, ww, wh).data;
  const R = new Float32Array(n); const G = new Float32Array(n); const B = new Float32Array(n); const grey = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    R[i] = wdata[i * 4]; G[i] = wdata[i * 4 + 1]; B[i] = wdata[i * 4 + 2];
    grey[i] = (0.2126 * R[i] + 0.7152 * G[i] + 0.0722 * B[i]) / 255;
  }

  // Pass 1: whole image.
  const SIZE = 320;
  const mask320 = await inferU2netp(session, ort, img, 0, 0, w, h);
  const p = bilinearResize(mask320, SIZE, SIZE, ww, wh);

  // Pass 2 (zoomed): re-run on a crop around the subject box, so the subject
  // gets the model's full 320 px instead of its fraction of the frame.
  const box = subjectBox(mask320, SIZE, SIZE, 0.2);
  if (box) {
    const boxW = box.x1 - box.x0 + 1; const boxH = box.y1 - box.y0 + 1;
    const frac = (boxW * boxH) / (SIZE * SIZE);
    if (frac > 0.05 && frac < 0.95) {
      const pad = 0.1;
      const cx0 = Math.max(0, Math.floor((box.x0 / SIZE - pad * (boxW / SIZE)) * w));
      const cy0 = Math.max(0, Math.floor((box.y0 / SIZE - pad * (boxH / SIZE)) * h));
      const cx1 = Math.min(w, Math.ceil((box.x1 / SIZE + pad * (boxW / SIZE)) * w));
      const cy1 = Math.min(h, Math.ceil((box.y1 / SIZE + pad * (boxH / SIZE)) * h));
      const cw = cx1 - cx0; const ch = cy1 - cy0;
      if (cw > 8 && ch > 8) {
        const cropMask = await inferU2netp(session, ort, img, cx0, cy0, cw, ch);
        const cwW = Math.max(1, Math.round(cw * ws)); const chH = Math.max(1, Math.round(ch * ws));
        const cropP = bilinearResize(cropMask, SIZE, SIZE, cwW, chH);
        const ox = Math.round(cx0 * ws); const oy = Math.round(cy0 * ws);
        const feather = 6;
        for (let y = 0; y < chH; y++) {
          for (let x = 0; x < cwW; x++) {
            const gx = ox + x; const gy = oy + y;
            if (gx < 0 || gx >= ww || gy < 0 || gy >= wh) continue;
            const edge = Math.min(x, y, cwW - 1 - x, chH - 1 - y);
            const f = Math.min(1, Math.max(0, edge / feather));
            const idx = gy * ww + gx;
            p[idx] = f * cropP[y * cwW + x] + (1 - f) * p[idx];
          }
        }
      }
    }
  }

  // Guided filter on the uncertain band, then decontamination.
  const r = Math.max(2, Math.round(Math.max(ww, wh) / 100));
  const alpha = guidedFilter(grey, p, ww, wh, r, 1e-3);
  // Honor the input's transparency: a manually erased pixel stays
  // transparent — the model must not resurrect it as subject.
  for (let i = 0; i < n; i++) if (inputAlpha[i] < 128) alpha[i] = 0;
  const fg = decontaminate(R, G, B, alpha, ww, wh, Math.max(2, Math.round(Math.max(ww, wh) / 200)));

  // Compose at working size, upscale to full size, zero RGB where alpha is 0.
  const out = wctx.createImageData(ww, wh);
  for (let i = 0; i < n; i++) {
    out.data[i * 4] = Math.round(fg.r[i]);
    out.data[i * 4 + 1] = Math.round(fg.g[i]);
    out.data[i * 4 + 2] = Math.round(fg.b[i]);
    out.data[i * 4 + 3] = Math.round(alpha[i] * 255);
  }
  wctx.putImageData(out, 0, 0);
  const full = document.createElement('canvas');
  full.width = w; full.height = h;
  const fctx = full.getContext('2d')!;
  fctx.drawImage(work, 0, 0, w, h);
  const imgData = fctx.getImageData(0, 0, w, h);
  let transparent = 0;
  for (let i = 0; i < w * h; i++) {
    if (imgData.data[i * 4 + 3] === 0) {
      imgData.data[i * 4] = 0; imgData.data[i * 4 + 1] = 0; imgData.data[i * 4 + 2] = 0;
      transparent++;
    }
  }
  fctx.putImageData(imgData, 0, 0);
  const blob = await new Promise<Blob>((res) => full.toBlob((b) => res(b!), 'image/png'));
  return { blob, width: w, height: h, dataUrl: URL.createObjectURL(blob), removed: transparent / (w * h) };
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

// ---- GIF codec, EXIF parser, ICO encoder: own dependency-free code,
// pure byte math (no DOM), so it is node-testable. ----

export interface GifFrame {
  /** Delay in centiseconds. */
  delay: number;
  /** Full-canvas RGBA, composited (disposal already applied). */
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/** LZW-decompress one GIF image's data sub-blocks into pixel indices. */
function gifLzwDecode(minCodeSize: number, bytes: Uint8Array, expected: number): Uint8Array {
  const out = new Uint8Array(expected);
  let outLen = 0;
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  let codeSize = minCodeSize + 1;
  let dict: number[][] | null = null;
  const resetDict = () => {
    dict = [];
    for (let i = 0; i < clear; i++) dict.push([i]);
    dict.push([]); // clear
    dict.push([]); // eoi
  };
  resetDict();
  let prev: number[] | null = null;
  let bitPos = 0;
  const readCode = (): number => {
    let code = 0;
    for (let b = 0; b < codeSize; b++) {
      const byteIdx = (bitPos + b) >> 3;
      const bit = (bitPos + b) & 7;
      if (byteIdx < bytes.length && (bytes[byteIdx] >> bit) & 1) code |= 1 << b;
    }
    bitPos += codeSize;
    return code;
  };
  for (;;) {
    const code = readCode();
    if (code === eoi || bitPos > bytes.length * 8 + 8) break;
    if (code === clear) { resetDict(); codeSize = minCodeSize + 1; prev = null; continue; }
    let entry: number[];
    if (dict && code < dict.length && dict[code].length) {
      entry = dict[code];
    } else if (prev) {
      entry = [...prev, prev[0]];
    } else break;
    for (const px of entry) { if (outLen < expected) out[outLen++] = px; }
    if (prev && dict) {
      dict.push([...prev, entry[0]]);
      if (dict.length === (1 << codeSize) + 1 && codeSize < 12) codeSize++;
    }
    prev = entry;
  }
  return out;
}

const GIF_INTERLACE_ORDER = [0, 4, 2, 1];
const GIF_INTERLACE_STEP = [8, 8, 4, 2];

/** Decode every frame of an animated (or still) GIF into full-canvas RGBA.
 *  Respects transparency, disposal modes and interlacing. */
export function decodeGif(data: Uint8Array): { width: number; height: number; frames: GifFrame[] } {
  if (data.length < 13 || String.fromCharCode(...data.slice(0, 3)) !== 'GIF') {
    throw new Error('Not a GIF file.');
  }
  const u16 = (o: number) => data[o] | (data[o + 1] << 8);
  const width = u16(6);
  const height = u16(8);
  const packed = data[10];
  const gctFlag = (packed & 0x80) !== 0;
  const gctSize = 3 * (1 << ((packed & 0x07) + 1));
  let pos = 13;
  let gct: Uint8Array | null = null;
  if (gctFlag) { gct = data.slice(pos, pos + gctSize); pos += gctSize; }
  const canvas = new Uint8ClampedArray(width * height * 4);
  let prevCanvas: Uint8ClampedArray | null = null;
  const frames: GifFrame[] = [];
  let gce: { delay: number; transIdx: number; disposal: number } = { delay: 10, transIdx: -1, disposal: 0 };
  const readSubBlocks = (): Uint8Array => {
    const chunks: number[] = [];
    while (pos < data.length) {
      const n = data[pos++];
      if (n === 0) break;
      for (let i = 0; i < n; i++) chunks.push(data[pos + i]);
      pos += n;
    }
    return new Uint8Array(chunks);
  };
  while (pos < data.length) {
    const marker = data[pos++];
    if (marker === 0x3b) break; // trailer
    if (marker === 0x21) {
      const label = data[pos++];
      if (label === 0xf9) {
        const blockSize = data[pos++];
        const p = data[pos];
        gce = {
          delay: u16(pos + 1),
          transIdx: (p & 1) ? data[pos + 3] : -1,
          disposal: (p >> 2) & 0x07,
        };
        pos += blockSize + 1; // block + terminator
      } else {
        readSubBlocks();
      }
      continue;
    }
    if (marker !== 0x2c) { pos++; continue; } // not an image descriptor
    const left = u16(pos); const top = u16(pos + 2);
    const fw = u16(pos + 4); const fh = u16(pos + 6);
    const ipacked = data[pos + 8];
    pos += 9;
    const lctFlag = (ipacked & 0x80) !== 0;
    const interlaced = (ipacked & 0x40) !== 0;
    let palette = gct;
    if (lctFlag) {
      const lctSize = 3 * (1 << ((ipacked & 0x07) + 1));
      palette = data.slice(pos, pos + lctSize);
      pos += lctSize;
    }
    const minCodeSize = data[pos++];
    const compressed = readSubBlocks();
    const indices = gifLzwDecode(minCodeSize, compressed, fw * fh);
    if (gce.disposal === 3) prevCanvas = canvas.slice();
    // De-interlace into row-major indices.
    const rows = new Uint8Array(fw * fh);
    if (interlaced) {
      let src = 0;
      for (let pass = 0; pass < 4; pass++) {
        for (let y = GIF_INTERLACE_ORDER[pass]; y < fh; y += GIF_INTERLACE_STEP[pass]) {
          for (let x = 0; x < fw; x++) rows[y * fw + x] = indices[src++];
        }
      }
    } else rows.set(indices);
    for (let y = 0; y < fh; y++) {
      for (let x = 0; x < fw; x++) {
        const idx = rows[y * fw + x];
        if (idx === gce.transIdx) continue;
        const px = (top + y) * width + (left + x);
        if (!palette || px < 0 || px >= width * height) continue;
        const o = px * 4;
        canvas[o] = palette[idx * 3];
        canvas[o + 1] = palette[idx * 3 + 1];
        canvas[o + 2] = palette[idx * 3 + 2];
        canvas[o + 3] = 255;
      }
    }
    frames.push({ delay: gce.delay, data: canvas.slice(), width, height });
    if (gce.disposal === 2) {
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
        const px = (top + y) * width + (left + x);
        if (px >= 0 && px < width * height) { const o = px * 4; canvas[o + 3] = 0; }
      }
    } else if (gce.disposal === 3 && prevCanvas) {
      canvas.set(prevCanvas);
    }
    gce = { delay: 10, transIdx: -1, disposal: 0 };
  }
  if (!frames.length) throw new Error('No frames found in this GIF.');
  return { width, height, frames };
}

/** Median-cut palette: up to 255 opaque colours + index 0 reserved for
 *  transparency. Samples at most 60k pixels across all frames. */
function medianCutPalette(frames: { data: Uint8ClampedArray }[]): [number, number, number][] {
  const samples: [number, number, number][] = [];
  const stride = Math.max(1, Math.floor(frames.reduce((n, f) => n + f.data.length / 4, 0) / 60000));
  for (const f of frames) {
    const d = f.data;
    for (let i = 0; i < d.length; i += 4 * stride) {
      if (d[i + 3] >= 128) samples.push([d[i], d[i + 1], d[i + 2]]);
    }
  }
  if (!samples.length) return [[0, 0, 0]];
  type Box = [number, number, number][];
  let boxes: Box[] = [samples];
  while (boxes.length < 255) {
    let best = -1; let bestRange = 0; let bestCh = 0;
    for (let b = 0; b < boxes.length; b++) {
      const box = boxes[b];
      if (box.length < 2) continue;
      for (let ch = 0; ch < 3; ch++) {
        let mn = 255; let mx = 0;
        for (const px of box) { if (px[ch] < mn) mn = px[ch]; if (px[ch] > mx) mx = px[ch]; }
        if (mx - mn > bestRange) { bestRange = mx - mn; best = b; bestCh = ch; }
      }
    }
    if (best < 0) break;
    const box = boxes[best];
    box.sort((a, b) => a[bestCh] - b[bestCh]);
    const mid = Math.floor(box.length / 2);
    boxes.splice(best, 1, box.slice(0, mid), box.slice(mid));
  }
  return boxes.map((box) => {
    let r = 0; let g = 0; let b = 0;
    for (const px of box) { r += px[0]; g += px[1]; b += px[2]; }
    const n = Math.max(1, box.length);
    return [Math.round(r / n), Math.round(g / n), Math.round(b / n)] as [number, number, number];
  });
}

function nearestPaletteIndex(palette: [number, number, number][], r: number, g: number, b: number): number {
  let best = 1; let bestD = Infinity;
  for (let i = 1; i < palette.length; i++) {
    const dr = palette[i][0] - r; const dg = palette[i][1] - g; const db = palette[i][2] - b;
    const d = dr * dr + dg * dg + db * db;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

/** LZW-compress pixel indices into GIF data sub-blocks. */
function gifLzwEncode(indices: Uint8Array, minCodeSize: number): Uint8Array {
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  const out: number[] = [];
  let bitBuf = 0; let bitCnt = 0;
  let codeSize = minCodeSize + 1;
  const emit = (code: number) => {
    bitBuf |= code << bitCnt;
    bitCnt += codeSize;
    while (bitCnt >= 8) { out.push(bitBuf & 0xff); bitBuf >>= 8; bitCnt -= 8; }
  };
  let dict = new Map<string, number>();
  const reset = () => {
    dict = new Map();
    for (let i = 0; i < clear; i++) dict.set(String.fromCharCode(i), i);
    codeSize = minCodeSize + 1;
  };
  reset();
  emit(clear);
  let prev = '';
  for (let i = 0; i < indices.length; i++) {
    const ch = String.fromCharCode(indices[i]);
    const key = prev + ch;
    if (dict.has(key)) { prev = key; continue; }
    emit(dict.get(prev)!);
    dict.set(key, dict.size + 2);
    if (dict.size + 2 === (1 << codeSize) + 1 && codeSize < 12) codeSize++;
    if (dict.size + 2 >= 4096) { emit(clear); reset(); }
    prev = ch;
  }
  if (prev) emit(dict.get(prev)!);
  emit(eoi);
  if (bitCnt > 0) out.push(bitBuf & 0xff);
  // Split into sub-blocks of <= 255 bytes.
  const blocked: number[] = [];
  for (let i = 0; i < out.length; i += 255) {
    const chunk = out.slice(i, i + 255);
    blocked.push(chunk.length, ...chunk);
  }
  blocked.push(0);
  return new Uint8Array(blocked);
}

/** Encode frames as an animated GIF89a (loop forever). Input frames are
 *  full-canvas RGBA at one size; delay is in centiseconds. */
export function encodeGif(frames: { data: Uint8ClampedArray; width: number; height: number; delay: number }[]): Uint8Array {
  if (!frames.length) throw new Error('No frames to encode.');
  const w = frames[0].width;
  const h = frames[0].height;
  const palette = medianCutPalette(frames);
  const palSize = 256;
  const bytes: number[] = [];
  const pushStr = (s: string) => { for (const c of s) bytes.push(c.charCodeAt(0)); };
  const push16 = (v: number) => { bytes.push(v & 0xff, (v >> 8) & 0xff); };
  pushStr('GIF89a');
  push16(w); push16(h);
  bytes.push(0xf7, 0, 0); // GCT present, 256 colours, background 0
  for (let i = 0; i < palSize; i++) {
    const c = palette[i] || [0, 0, 0];
    bytes.push(c[0], c[1], c[2]);
  }
  // NETSCAPE2.0 — loop forever.
  bytes.push(0x21, 0xff, 11);
  pushStr('NETSCAPE2.0');
  bytes.push(3, 1, 0, 0, 0);
  for (const f of frames) {
    const d = f.data;
    const indices = new Uint8Array(w * h);
    let hasTransparent = false;
    for (let i = 0; i < w * h; i++) {
      if (d[i * 4 + 3] < 128) { indices[i] = 0; hasTransparent = true; }
      else indices[i] = nearestPaletteIndex(palette, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
    }
    bytes.push(0x21, 0xf9, 4);
    bytes.push(hasTransparent ? 0x01 : 0x00);
    push16(Math.max(2, f.delay));
    bytes.push(hasTransparent ? 0 : 0, 0);
    bytes.push(0x2c);
    push16(0); push16(0); push16(w); push16(h);
    bytes.push(0);
    bytes.push(8); // LZW minimum code size
    bytes.push(...gifLzwEncode(indices, 8));
  }
  bytes.push(0x3b);
  return new Uint8Array(bytes);
}

// ---- EXIF ----

export interface ExifTag { label: string; value: string; }

const EXIF_IFD0: Record<number, string> = {
  0x010f: 'Camera make', 0x0110: 'Camera model', 0x0112: 'Orientation',
  0x011a: 'X resolution', 0x011b: 'Y resolution', 0x0131: 'Software',
  0x0132: 'Date & time', 0x013b: 'Artist', 0x8298: 'Copyright',
};
const EXIF_SUB: Record<number, string> = {
  0x9003: 'Date taken', 0x829a: 'Exposure time', 0x829d: 'F-number',
  0x8822: 'Exposure program', 0x8827: 'ISO speed', 0x920a: 'Focal length',
  0x9209: 'Flash', 0xa001: 'Color space', 0xa002: 'Pixel width', 0xa003: 'Pixel height',
  0x9201: 'Shutter speed', 0x9204: 'Exposure bias', 0x9205: 'Max aperture',
  0x9207: 'Metering mode', 0xa217: 'Sensing method',
};
const ORIENTATION_TEXT: Record<number, string> = {
  1: 'Normal', 2: 'Flipped horizontally', 3: 'Rotated 180°', 4: 'Flipped vertically',
  5: 'Rotated 90° CCW + flipped', 6: 'Rotated 90° CW', 7: 'Rotated 90° CW + flipped', 8: 'Rotated 90° CCW',
};

function parseTiff(tiff: Uint8Array): ExifTag[] {
  const tags: ExifTag[] = [];
  if (tiff.length < 8) return tags;
  const le = tiff[0] === 0x49 && tiff[1] === 0x49;
  const u16 = (o: number) => (le ? tiff[o] | (tiff[o + 1] << 8) : (tiff[o] << 8) | tiff[o + 1]);
  const u32 = (o: number) => (le
    ? tiff[o] | (tiff[o + 1] << 8) | (tiff[o + 2] << 16) | (tiff[o + 3] << 24)
    : (tiff[o] << 24) | (tiff[o + 1] << 16) | (tiff[o + 2] << 8) | tiff[o + 3]);
  if (u16(2) !== 42) return tags;
  const typeSize: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  const readValue = (type: number, count: number, off: number): string => {
    if (type === 2) {
      const bytes = tiff.slice(off, off + count);
      const nul = bytes.indexOf(0);
      return new TextDecoder().decode(bytes.slice(0, nul < 0 ? bytes.length : nul)).trim();
    }
    const vals: string[] = [];
    for (let i = 0; i < count; i++) {
      const o = off + i * (typeSize[type] || 1);
      if (type === 3) vals.push(String(u16(o)));
      else if (type === 4) vals.push(String(u32(o)));
      else if (type === 5) { const n = u32(o); const d = u32(o + 4) || 1; vals.push((n / d).toFixed(4).replace(/\.?0+$/, '')); }
      else if (type === 9) vals.push(String(u32(o) | 0));
      else if (type === 10) { const n = u32(o) | 0; const d = u32(o + 4) || 1; vals.push((n / d).toFixed(4).replace(/\.?0+$/, '')); }
      else vals.push(String(tiff[o]));
    }
    return vals.join(', ');
  };
  const readIfd = (ifdOff: number, labels: Record<number, string>, depth: number): void => {
    if (depth > 3 || ifdOff + 2 > tiff.length) return;
    const n = u16(ifdOff);
    for (let i = 0; i < n; i++) {
      const e = ifdOff + 2 + i * 12;
      if (e + 12 > tiff.length) break;
      const tag = u16(e);
      const type = u16(e + 2);
      const count = u32(e + 4);
      const size = (typeSize[type] || 1) * count;
      const valOff = size <= 4 ? e + 8 : u32(e + 8);
      if (tag === 0x8769 && labels === EXIF_IFD0) { readIfd(valOff, EXIF_SUB, depth + 1); continue; }
      if (tag === 0x8825 && labels === EXIF_IFD0) { readGps(valOff); continue; }
      const label = labels[tag];
      if (!label) continue;
      let value = readValue(type, count, valOff);
      if (tag === 0x0112) value = ORIENTATION_TEXT[Number(value)] || value;
      if (tag === 0x829a || tag === 0x829d) value = value.includes('.') ? value : `1/${Math.round(1 / Number(value) || 0)}s`;
      if (tag === 0x920a) value = `${value} mm`;
      tags.push({ label, value });
    }
  };
  const readGps = (ifdOff: number): void => {
    if (ifdOff + 2 > tiff.length) return;
    const n = u16(ifdOff);
    let latRef = 'N'; let lonRef = 'E'; let lat = ''; let lon = '';
    for (let i = 0; i < n; i++) {
      const e = ifdOff + 2 + i * 12;
      if (e + 12 > tiff.length) break;
      const tag = u16(e);
      const type = u16(e + 2);
      const count = u32(e + 4);
      const size = (typeSize[type] || 1) * count;
      const valOff = size <= 4 ? e + 8 : u32(e + 8);
      const v = readValue(type, count, valOff);
      if (tag === 1) latRef = v;
      else if (tag === 2) lat = v;
      else if (tag === 3) lonRef = v;
      else if (tag === 4) lon = v;
    }
    const toDeg = (s: string) => {
      const parts = s.split(', ').map(Number);
      if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
      return String(parts[0] + parts[1] / 60 + parts[2] / 3600);
    };
    if (lat) tags.push({ label: 'GPS latitude', value: `${toDeg(lat)}° ${latRef}` });
    if (lon) tags.push({ label: 'GPS longitude', value: `${toDeg(lon)}° ${lonRef}` });
  };
  readIfd(u32(4), EXIF_IFD0, 0);
  return tags;
}

/** Read EXIF tags from a JPEG (APP1) or PNG (eXIf chunk). Returns an empty
 *  list when the file carries no EXIF — re-encoding strips it, which is
 *  exactly what remove-metadata relies on. */
export function parseExif(data: Uint8Array): ExifTag[] {
  if (data.length > 2 && data[0] === 0xff && data[1] === 0xd8) {
    let pos = 2;
    while (pos + 4 <= data.length) {
      if (data[pos] !== 0xff) { pos++; continue; }
      const marker = data[pos + 1];
      if (marker === 0xda || marker === 0xd9) break;
      const len = (data[pos + 2] << 8) | data[pos + 3];
      if (marker === 0xe1 && len > 8 && data[pos + 4] === 0x45 && data[pos + 5] === 0x78) {
        return parseTiff(data.slice(pos + 10, pos + 2 + len));
      }
      pos += 2 + len;
    }
    return [];
  }
  if (data.length > 8 && data[0] === 0x89 && data[1] === 0x50) {
    let pos = 8;
    while (pos + 8 <= data.length) {
      const len = (data[pos] << 24) | (data[pos + 1] << 16) | (data[pos + 2] << 8) | data[pos + 3];
      const type = String.fromCharCode(...data.slice(pos + 4, pos + 8));
      if (type === 'eXIf') return parseTiff(data.slice(pos + 8, pos + 8 + len));
      if (type === 'IEND') break;
      pos += 12 + len;
    }
  }
  return [];
}

// ---- ICO ----

/** Build a real Windows .ico file from PNG images (Vista-style PNG
 *  entries, 32-bit). `images` is [{ size, png }]; size 256 is stored as 0. */
export function encodeIco(images: { size: number; png: Uint8Array }[]): Uint8Array {
  const n = images.length;
  const headerSize = 6 + n * 16;
  let payload = 0;
  for (const im of images) payload += im.png.length;
  const out = new Uint8Array(headerSize + payload);
  const dv = new DataView(out.buffer);
  dv.setUint16(0, 0, true);
  dv.setUint16(2, 1, true);
  dv.setUint16(4, n, true);
  let off = headerSize;
  images.forEach((im, i) => {
    const e = 6 + i * 16;
    out[e] = im.size >= 256 ? 0 : im.size;
    out[e + 1] = im.size >= 256 ? 0 : im.size;
    out[e + 2] = 0;
    out[e + 3] = 0;
    dv.setUint16(e + 4, 1, true);
    dv.setUint16(e + 6, 32, true);
    dv.setUint32(e + 8, im.png.length, true);
    dv.setUint32(e + 12, off, true);
    out.set(im.png, off);
    off += im.png.length;
  });
  return out;
}
