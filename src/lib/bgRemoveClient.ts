import {
  preloadBgModel,
  removeAutoBackground,
  removeFastBackground,
  removePortraitBackground,
  removeHdBackground,
  type CutoutProgress,
  type PersonCutoutResult,
} from './imageEngine';
import {
  awaitWithBounds,
  buildU2NetInput,
  buildUltraFaceInput,
  clampDimensionsForMobile,
  decodeUltraFaceBestBox,
  getVerifiedSession,
  normalizeU2NetAlpha,
} from './localOnnxModels';

export interface FaceDetection {
  leftEye: { x: number; y: number };
  rightEye: { x: number; y: number };
  /** 'detected' only when actual landmark keypoints exist; 'estimated' when derived from face box. */
  eyeSource?: 'detected' | 'estimated';
  detector?: 'native' | 'ultraface';
  executionPath?: 'worker' | 'main-thread' | 'native';
  box?: { x: number; y: number; width: number; height: number };
}

export interface LocalCutoutResult extends PersonCutoutResult {
  executionPath?: 'worker' | 'main-thread';
}

type PendingCall = {
  resolve: (v: any) => void;
  reject: (e: Error) => void;
  onProgress?: (p: CutoutProgress) => void;
  cleanup: () => void;
};

let sharedWorker: Worker | null = null;
let workerDisabled = false;
let callSeq = 1;
const pending = new Map<number, PendingCall>();

/** Preserves Stage18 behavior for unrelated tools (e.g. ZeroImageStudio). */
export function isBgWorkerAvailable(): boolean {
  return false;
}

/** True when the Passport verified WASM worker can run in this browser. */
export function isPassportWorkerAvailable(): boolean {
  return (
    !workerDisabled &&
    typeof window !== 'undefined' &&
    typeof Worker !== 'undefined' &&
    typeof OffscreenCanvas !== 'undefined' &&
    typeof createImageBitmap === 'function'
  );
}

export function terminateBgWorker(reason = 'Background worker reset'): void {
  if (sharedWorker) {
    try { sharedWorker.terminate(); } catch { /* ignore */ }
    sharedWorker = null;
  }
  const err = new Error(reason);
  for (const [, p] of pending) {
    p.cleanup();
    p.reject(err);
  }
  pending.clear();
}

function getWorker(): Worker | null {
  if (!isPassportWorkerAvailable()) return null;
  if (sharedWorker) return sharedWorker;
  try {
    const w = new Worker(new URL('./bgWorker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (ev: MessageEvent) => {
      const msg = ev.data || {};
      const entry = pending.get(msg.id);
      if (!entry) return;
      if (msg.type === 'progress') {
        entry.onProgress?.({ stage: msg.stage, pct: msg.pct });
        return;
      }
      pending.delete(msg.id);
      entry.cleanup();
      if (msg.ok) entry.resolve(msg);
      else entry.reject(new Error(msg.error || 'Worker inference failed'));
    };
    w.onerror = (ev) => {
      workerDisabled = true;
      terminateBgWorker(ev?.message || 'Background worker failed to load');
    };
    sharedWorker = w;
    return w;
  } catch {
    workerDisabled = true;
    return null;
  }
}

function callWorker(
  payload: Record<string, any>,
  opts?: { onProgress?: (p: CutoutProgress) => void; timeoutMs?: number; signal?: AbortSignal },
): Promise<any> {
  const w = getWorker();
  if (!w) return Promise.reject(new Error('Background worker unavailable'));
  if (opts?.signal?.aborted) return Promise.reject(new Error('Cancelled'));

  const id = callSeq++;
  const timeoutMs = opts?.timeoutMs ?? 45_000;

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      if (!pending.has(id)) return;
      pending.delete(id);
      cleanup();
      try { w.postMessage({ type: 'cancel', id }); } catch { /* ignore */ }
      reject(new Error('Cancelled'));
    };

    const timer = setTimeout(() => {
      if (!pending.has(id)) return;
      pending.delete(id);
      cleanup();
      // Terminate hung worker so future calls can recover cleanly or fall back.
      terminateBgWorker(`Worker timed out after ${Math.round(timeoutMs / 1000)}s`);
      reject(new Error(`Worker timed out after ${Math.round(timeoutMs / 1000)}s`));
    }, timeoutMs);

    const cleanup = () => {
      clearTimeout(timer);
      opts?.signal?.removeEventListener('abort', onAbort);
    };

    opts?.signal?.addEventListener('abort', onAbort, { once: true });
    pending.set(id, { resolve, reject, onProgress: opts?.onProgress, cleanup });
    try {
      w.postMessage({ ...payload, id });
    } catch (err) {
      pending.delete(id);
      cleanup();
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  });
}

async function decodeBitmapAbortable(
  file: File,
  signal?: AbortSignal,
  timeoutMs = 15_000,
): Promise<ImageBitmap> {
  if (signal?.aborted) throw new Error('Cancelled');
  let abandoned = false;
  const rawDecode = createImageBitmap(file);
  rawDecode.then(
    (lateBmp) => {
      if (abandoned) {
        try { lateBmp.close(); } catch { /* already closed */ }
      }
    },
    () => { /* ignored after abort/timeout */ },
  );
  try {
    return await awaitWithBounds(rawDecode, { signal, timeoutMs, label: 'Image decode' });
  } catch (err) {
    abandoned = true;
    throw err;
  }
}

function disposeOutputMap(outMap: Record<string, any> | null): void {
  if (!outMap || typeof outMap !== 'object') return;
  for (const key of Object.keys(outMap)) {
    try { outMap[key]?.dispose?.(); } catch { /* ignore */ }
  }
}

async function runU2NetCutoutMainThread(
  file: File,
  onProgress?: (p: CutoutProgress) => void,
  signal?: AbortSignal,
): Promise<LocalCutoutResult> {
  const { ort, session } = await getVerifiedSession('u2netp', {
    onPct: (pct) => onProgress?.({ stage: 'model', pct }),
    signal,
  });
  if (signal?.aborted) throw new Error('Cancelled');
  onProgress?.({ stage: 'segmenting', pct: 10 });

  let bmp: ImageBitmap | null = null;
  let outMap: Record<string, any> | null = null;
  let w = 0;
  let h = 0;
  const outCanvas = document.createElement('canvas');
  try {
    bmp = await decodeBitmapAbortable(file, signal);
    ({ w, h } = clampDimensionsForMobile(bmp.width, bmp.height));
    const S = 320;
    const plane = S * S;

    const small = document.createElement('canvas');
    small.width = S;
    small.height = S;
    const sctx = small.getContext('2d')!;
    sctx.drawImage(bmp, 0, 0, S, S);
    const input = buildU2NetInput(sctx.getImageData(0, 0, S, S).data, S);

    const inputName = session.inputNames[0] || 'input.1';
    const tensor = new ort.Tensor('float32', input, [1, 3, S, S]);
    try {
      outMap = await session.run({ [inputName]: tensor });
    } finally {
      tensor.dispose?.();
    }
    if (signal?.aborted) throw new Error('Cancelled');

    const outName = session.outputNames[0] || Object.keys(outMap!)[0];
    const raw = outMap![outName].data as Float32Array;
    const alphaSmall = normalizeU2NetAlpha(raw, plane);

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = S;
    maskCanvas.height = S;
    const mctx = maskCanvas.getContext('2d')!;
    const mimg = mctx.createImageData(S, S);
    for (let i = 0; i < plane; i++) {
      mimg.data[i * 4] = 255;
      mimg.data[i * 4 + 1] = 255;
      mimg.data[i * 4 + 2] = 255;
      mimg.data[i * 4 + 3] = alphaSmall[i];
    }
    mctx.putImageData(mimg, 0, 0);

    const fullMask = document.createElement('canvas');
    fullMask.width = w;
    fullMask.height = h;
    const fmctx = fullMask.getContext('2d')!;
    fmctx.imageSmoothingEnabled = true;
    fmctx.imageSmoothingQuality = 'high';
    fmctx.drawImage(maskCanvas, 0, 0, w, h);
    const alphaData = fmctx.getImageData(0, 0, w, h).data;

    outCanvas.width = w;
    outCanvas.height = h;
    const octx = outCanvas.getContext('2d')!;
    octx.drawImage(bmp, 0, 0, w, h);
    const outImg = octx.getImageData(0, 0, w, h);
    const px = outImg.data;
    let transparent = 0;
    const totalPx = w * h;
    for (let i = 0; i < totalPx; i++) {
      const a = alphaData[i * 4 + 3];
      px[i * 4 + 3] = a;
      if (a < 20) transparent++;
    }
    octx.putImageData(outImg, 0, 0);
    const outBlob = await new Promise<Blob>((res, rej) =>
      outCanvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not encode cutout PNG'))), 'image/png'),
    );
    onProgress?.({ stage: 'segmenting', pct: 100 });
    return {
      blob: outBlob,
      width: w,
      height: h,
      removed: transparent / Math.max(1, totalPx),
      executionPath: 'main-thread',
    };
  } finally {
    disposeOutputMap(outMap);
    try { bmp?.close(); } catch { /* already closed */ }
  }
}

async function detectFaceUltraFaceMainThread(
  file: File,
  signal?: AbortSignal,
): Promise<FaceDetection | null> {
  const { ort, session } = await getVerifiedSession('ultraface', { signal });
  if (signal?.aborted) throw new Error('Cancelled');

  let bmp: ImageBitmap | null = null;
  let out: Record<string, any> | null = null;
  try {
    bmp = await decodeBitmapAbortable(file, signal);
    const origW = bmp.width;
    const origH = bmp.height;
    const W = 320;
    const H = 240;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(bmp, 0, 0, W, H);
    bmp.close();
    bmp = null;

    const input = buildUltraFaceInput(ctx.getImageData(0, 0, W, H).data, W, H);
    const inputName = session.inputNames[0] || 'input';
    const tensor = new ort.Tensor('float32', input, [1, 3, H, W]);
    try {
      out = await session.run({ [inputName]: tensor });
    } finally {
      tensor.dispose?.();
    }
    if (signal?.aborted) throw new Error('Cancelled');
    const scores = (out!.scores?.data || out![session.outputNames[0]]?.data) as Float32Array;
    const boxes = (out!.boxes?.data || out![session.outputNames[1]]?.data) as Float32Array;
    const face = scores && boxes ? decodeUltraFaceBestBox(scores, boxes, origW, origH, 0.65) : null;
    return face ? { ...face, executionPath: 'main-thread' } : null;
  } finally {
    disposeOutputMap(out);
    try { bmp?.close(); } catch { /* already closed */ }
  }
}

/** Preserves Stage18 warmup behavior for unrelated tools without spawning Passport worker. */
export function warmupBgMethod(method: string): void {
  if (method === 'fast') void preloadBgModel('fast');
  else if (method === 'portrait' || method === 'ai') void preloadBgModel('portrait');
}

/** Warm the pinned local U2NetP model in the Passport worker (does not preload legacy CDN models). */
export function warmupPassportBg(): void {
  if (isPassportWorkerAvailable()) {
    void callWorker({ type: 'warmup', model: 'u2netp' }, { timeoutMs: 25_000 }).catch(() => {});
  }
}

export function warmupFaceDetector(): void {
  if (isPassportWorkerAvailable()) {
    void callWorker({ type: 'warmup', model: 'ultraface' }, { timeoutMs: 25_000 }).catch(() => {});
  }
}

export async function detectFaceMainThread(
  file: File,
  opts?: { signal?: AbortSignal; timeoutMs?: number },
): Promise<{ face: FaceDetection | null; faceError: string | null }> {
  if (opts?.signal?.aborted) return { face: null, faceError: 'Cancelled' };

  // 1. Optional native FaceDetector fast path (bounded timeout + finally bitmap close).
  let nativeBmp: ImageBitmap | null = null;
  try {
    if (typeof window !== 'undefined' && 'FaceDetector' in window) {
      let decodeAbandoned = false;
      const rawDecode = createImageBitmap(file);
      rawDecode.then(
        (lateBmp) => { if (decodeAbandoned) { try { lateBmp.close(); } catch { /* ignore */ } } },
        () => {},
      );
      try {
        nativeBmp = await awaitWithBounds(rawDecode, {
          signal: opts?.signal,
          timeoutMs: Math.min(opts?.timeoutMs ?? 30_000, 10_000),
          label: 'Image decode',
        });
      } catch (decErr) {
        decodeAbandoned = true;
        throw decErr;
      }
      if (opts?.signal?.aborted) return { face: null, faceError: 'Cancelled' };
      const fd = new (window as any).FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      const faces = await awaitWithBounds<any[]>(fd.detect(nativeBmp), {
        signal: opts?.signal,
        timeoutMs: Math.min(opts?.timeoutMs ?? 30_000, 10_000),
        label: 'Native FaceDetector',
      });
      if (Array.isArray(faces) && faces.length) {
        const f = faces[0];
        const bb = f.boundingBox;
        if (bb && bb.width > 8 && bb.height > 8) {
          const lms = Array.isArray(f.landmarks) ? f.landmarks : [];
          const eyes = lms.filter((l: any) => l.type === 'eye' && l.locations?.length);
          const hasEyeLandmarks = eyes.length >= 2;
          const leftEye = eyes[0]?.locations?.[0] || { x: bb.x + bb.width * 0.34, y: bb.y + bb.height * 0.40 };
          const rightEye = eyes[1]?.locations?.[0] || { x: bb.x + bb.width * 0.66, y: bb.y + bb.height * 0.40 };
          return {
            face: {
              leftEye: { x: leftEye.x, y: leftEye.y },
              rightEye: { x: rightEye.x, y: rightEye.y },
              eyeSource: hasEyeLandmarks ? 'detected' : 'estimated',
              detector: 'native',
              executionPath: 'native',
              box: { x: bb.x, y: bb.y, width: bb.width, height: bb.height },
            },
            faceError: null,
          };
        }
      }
    }
  } catch (err) {
    if (opts?.signal?.aborted) return { face: null, faceError: 'Cancelled' };
    /* fall through to cross-browser UltraFace ONNX */
  } finally {
    try { nativeBmp?.close(); } catch { /* ignore */ }
  }

  if (opts?.signal?.aborted) return { face: null, faceError: 'Cancelled' };

  // 2. Cross-browser pinned UltraFace ONNX in WASM Web Worker (bounded timeout + cancel).
  if (isPassportWorkerAvailable()) {
    try {
      const msg = await callWorker(
        { type: 'face', blob: file },
        { timeoutMs: opts?.timeoutMs ?? 30_000, signal: opts?.signal },
      );
      const f = msg.face ? { ...msg.face, executionPath: 'worker' as const } : null;
      return { face: f, faceError: null };
    } catch (err) {
      if (opts?.signal?.aborted) return { face: null, faceError: 'Cancelled' };
      /* fall through to verified main-thread UltraFace ONNX */
    }
  }

  // 3. Same exact pinned/verified UltraFace ONNX on main thread.
  try {
    const face = await detectFaceUltraFaceMainThread(file, opts?.signal);
    return { face, faceError: null };
  } catch (e) {
    return { face: null, faceError: (e as Error)?.message || 'local face model unavailable' };
  }
}

export async function cutoutInWorker(
  file: File,
  method: 'auto' | 'fast' | 'portrait' | 'hd' | 'ai' | 'general',
  onProgress?: (p: CutoutProgress) => void,
  opts?: { signal?: AbortSignal; timeoutMs?: number; verifiedLocal?: boolean },
): Promise<LocalCutoutResult> {
  if (opts?.verifiedLocal) {
    if (opts.signal?.aborted) throw new Error('Cancelled');
    if (isPassportWorkerAvailable()) {
      try {
        const msg = await callWorker(
          { type: 'cutout', blob: file },
          { onProgress, timeoutMs: opts?.timeoutMs ?? 45_000, signal: opts?.signal },
        );
        return msg.result as LocalCutoutResult;
      } catch (err) {
        if (opts?.signal?.aborted) throw err;
        /* fall through to same exact pinned/verified main-thread u2netp */
      }
    }
    return runU2NetCutoutMainThread(file, onProgress, opts?.signal);
  }
  if (method === 'auto') return removeAutoBackground(file, onProgress);
  if (method === 'portrait' || method === 'ai') return removePortraitBackground(file, onProgress);
  if (method === 'hd' || method === 'general') return removeHdBackground(file, onProgress);
  return removeFastBackground(file, onProgress);
}
