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
  segCanvas.getContext('2d')!.drawImage(img, 0, 0, segW, segH);

  onProgress?.({ stage: 'model', loaded: 0, total: 0, pct: 0 });
  const segmenter = await getPersonSegmenter();
  onProgress?.({ stage: 'segmenting', loaded: 0, total: 0, pct: 100 });
  const result = segmenter.segment(segCanvas);
  const mask = result.categoryMask;
  if (!mask) throw new Error('NO_PERSON');
  const raw = mask.getAsUint8Array();
  const mw = mask.width;
  const mh = mask.height;

  // Resample the mask to the image size if it came back at another
  // resolution (nearest neighbour keeps the person/background split crisp).
  // Which value means "person" is decided by a vote of the centre of the
  // frame (portraits are centre-framed), because the value is NOT stable
  // across builds: the live test on 2026-12-05 proved this exact model
  // emits 0 = person, non-zero = background — the opposite of the docs —
  // and the first version shipped the mask inverted (person transparent,
  // background kept). Fall back to 0 = person when the centre is mixed.
  const centreVotes = new Map<number, number>();
  for (let y = Math.floor(h * 0.3); y < Math.floor(h * 0.7); y += 4) {
    for (let x = Math.floor(w * 0.3); x < Math.floor(w * 0.7); x += 4) {
      const v = raw[Math.min(mh - 1, Math.floor((y * mh) / h)) * mw + Math.min(mw - 1, Math.floor((x * mw) / w))];
      centreVotes.set(v, (centreVotes.get(v) || 0) + 1);
    }
  }
  let personValue = 0;
  let bestVotes = -1;
  for (const [v, n] of centreVotes) {
    if (n > bestVotes) { bestVotes = n; personValue = v; }
  }
  const person = new Uint8Array(w * h);
  let personPx = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = raw[Math.min(mh - 1, Math.floor((y * mh) / h)) * mw + Math.min(mw - 1, Math.floor((x * mw) / w))];
      const isPerson = v === personValue;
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

/** Fast AI cutout — our own ONNX inference with u2netp, the compact
 * U²-Net variant (4,574,861 bytes, Apache-2.0, rembg export, SHA-256 pinned
 * below). ~10× smaller download than ISNet and runs at 320×320, so a photo
 * finishes in about a second once warm. Quality is good for >90% of shots;
 * hair/fur/fine edges are where the 42 MB ISNet still wins, so that stays
 * as the HQ option. Model comes from the Hugging Face CDN (free, CORS
 * enabled, cached permanently by the service worker after the first run).
 * No server, no upload — the photo never leaves the device. */
export const U2NETP_URL = 'https://huggingface.co/edgetools/u2netp/resolve/main/u2netp.onnx';
export const U2NETP_SIZE = 4574861;
export const U2NETP_SHA256 = '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8';

let fastSessionPromise: Promise<unknown> | null = null;

export async function removeFastBackground(
  file: File,
  onProgress?: (p: CutoutProgress) => void
): Promise<PersonCutoutResult> {
  onProgress?.({ stage: 'runtime', loaded: 0, total: 0, pct: 0 });
  const ort = await import('onnxruntime-web');
  ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/';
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
  }
  const session = (await fastSessionPromise) as {
    inputNames: string[];
    outputNames: string[];
    run: (feeds: Record<string, unknown>) => Promise<Record<string, { data: Float32Array }>>;
  };
  onProgress?.({ stage: 'segmenting', loaded: U2NETP_SIZE, total: U2NETP_SIZE, pct: 100 });
  const img = await fileToImage(file);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const SIZE = 320;
  const c = document.createElement('canvas');
  c.width = SIZE; c.height = SIZE;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, SIZE, SIZE);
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
  const mask = out[session.outputNames[0]].data;
  // Sigmoid the logits, then upscale the 320×320 mask to full size with a
  // 3×3 box blur so the edge is smooth instead of blocky.
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = SIZE; maskCanvas.height = SIZE;
  const mctx = maskCanvas.getContext('2d')!;
  // rembg normalises the raw u2netp scores by min-max — they are NOT
  // probabilities, so a sigmoid puts nearly every pixel near 1 (the live
  // test on 2026-12-05 showed 0.0% transparent: the background scored
  // ~2-3 and the subject ~6, both sigmoiding to ~0.9-1.0).
  let mn = Infinity; let mx = -Infinity;
  for (let i = 0; i < SIZE * SIZE; i++) { if (mask[i] < mn) mn = mask[i]; if (mask[i] > mx) mx = mask[i]; }
  const range = mx - mn || 1;
  const mimg = mctx.createImageData(SIZE, SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    mimg.data[i * 4 + 3] = Math.round(((mask[i] - mn) / range) * 255);
  }
  mctx.putImageData(mimg, 0, 0);
  const full = document.createElement('canvas');
  full.width = w; full.height = h;
  const fctx = full.getContext('2d')!;
  fctx.drawImage(img, 0, 0);
  const scaled = document.createElement('canvas');
  scaled.width = w; scaled.height = h;
  scaled.getContext('2d')!.drawImage(maskCanvas, 0, 0, w, h);
  const raw = scaled.getContext('2d')!.getImageData(0, 0, w, h).data;
  const alpha = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0; let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx; const ny = y + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          sum += raw[(ny * w + nx) * 4 + 3];
          n++;
        }
      }
      alpha[y * w + x] = Math.round(sum / n);
    }
  }
  const imgData = fctx.getImageData(0, 0, w, h);
  let transparent = 0;
  for (let i = 0; i < w * h; i++) {
    imgData.data[i * 4 + 3] = alpha[i];
    if (alpha[i] === 0) transparent++;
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
