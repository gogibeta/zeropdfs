// Shared client-side ONNX model loader & tensor helpers for both Web Worker
// and main-thread fallback. Uses locked npm onnxruntime-web/wasm with
// self-hosted versioned WASM assets (/vendor/ort-1.21.0/), strict byte caps
// on BOTH cache reads and network streams, runtime SHA-256 integrity checks,
// offline-first Cache Storage, and per-waiter AbortSignal/timeout bounds.
// Zero user data ever leaves the browser.

export const ORT_VERSION = '1.21.0';
export const ORT_WASM_DIR = `/vendor/ort-${ORT_VERSION}/`;
export const MODEL_CACHE_NAME = 'zeropdf-local-models-v3';
export const MAX_MOBILE_SAFE_PIXELS = 16_000_000; // ~16MP cap to prevent mobile OOM

export const PINNED_MODELS = {
  u2netp: {
    url: 'https://huggingface.co/edgetools/u2netp/resolve/25dee37ab19c5b6ad64ba6578eba63f1ae07720c/u2netp.onnx',
    sha256: '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8',
    bytes: 4574861,
    maxBytes: 5 * 1024 * 1024,
    license: 'Apache-2.0',
  },
  ultraface: {
    url: 'https://cdn.jsdelivr.net/gh/Linzaer/Ultra-Light-Fast-Generic-Face-Detector-1MB@dffdddda9794a50607cba8f318507a28c1c27cab/models/onnx/version-RFB-320.onnx',
    sha256: '34cd7e60aeff28744c657de7a3dc64e872d506741de66987f3426f2b79f88017',
    bytes: 1270727,
    maxBytes: 2 * 1024 * 1024,
    license: 'MIT',
  },
} as const;

export type LocalModelKey = keyof typeof PINNED_MODELS;

let ortPromise: Promise<any> | null = null;
const sessionCache: Partial<Record<LocalModelKey, Promise<any>>> = {};

export async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', buf);
  const bytes = new Uint8Array(hash);
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
  return out;
}

export function awaitWithBounds<T>(
  promise: Promise<T>,
  opts?: { signal?: AbortSignal; timeoutMs?: number; label?: string },
): Promise<T> {
  const signal = opts?.signal;
  const timeoutMs = opts?.timeoutMs;
  if (signal?.aborted) return Promise.reject(new Error('Cancelled'));
  if (!signal && !(timeoutMs && timeoutMs > 0)) return promise;

  return new Promise<T>((resolve, reject) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const cleanup = () => {
      if (timer !== null) { clearTimeout(timer); timer = null; }
      signal?.removeEventListener('abort', onAbort);
    };
    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Cancelled'));
    };
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
    if (timeoutMs && timeoutMs > 0) {
      timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error(`${opts?.label || 'Operation'} timed out after ${Math.round(timeoutMs / 1000)}s`));
      }, timeoutMs);
    }
    promise.then(
      (v) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(v);
      },
      (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      },
    );
  });
}

async function readResponseBounded(
  res: Response,
  maxBytes: number,
  expectedTotal: number,
  label: string,
  opts?: { onPct?: (pct: number) => void; signal?: AbortSignal },
): Promise<ArrayBuffer> {
  if (opts?.signal?.aborted) throw new Error('Cancelled');
  const cl = Number(res.headers.get('content-length') || 0);
  if (cl > maxBytes) {
    throw new Error(`${label} exceeds byte cap (${cl} > ${maxBytes})`);
  }
  const total = cl || expectedTotal;
  if (res.body) {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    try {
      for (;;) {
        if (opts?.signal?.aborted) {
          try { await reader.cancel(); } catch { /* ignore */ }
          throw new Error('Cancelled');
        }
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          received += value.byteLength;
          if (received > maxBytes) {
            try { await reader.cancel(); } catch { /* ignore */ }
            throw new Error(`${label} stream exceeded byte cap (${received} > ${maxBytes})`);
          }
          chunks.push(value);
          opts?.onPct?.(Math.min(99, Math.round((received / Math.max(1, total)) * 100)));
        }
      }
    } finally {
      try { reader.releaseLock(); } catch { /* ignore */ }
    }
    const merged = new Uint8Array(received);
    let off = 0;
    for (const c of chunks) { merged.set(c, off); off += c.byteLength; }
    return merged.buffer;
  }
  const buf = await res.arrayBuffer();
  if (buf.byteLength > maxBytes) {
    throw new Error(`${label} body exceeded byte cap (${buf.byteLength} > ${maxBytes})`);
  }
  return buf;
}

export async function getLocalOrt(): Promise<any> {
  if (!ortPromise) {
    ortPromise = (async () => {
      const base =
        typeof self !== 'undefined' && self.location?.origin && self.location.origin !== 'null'
          ? self.location.origin
          : '';
      const wasmDir = base ? new URL(ORT_WASM_DIR, base).href : ORT_WASM_DIR;
      const mjsUrl = `${wasmDir}ort.wasm.min.mjs`;
      const mod: any = await import(/* @vite-ignore */ mjsUrl);
      const ort = mod?.default || mod;
      ort.env.wasm.wasmPaths = wasmDir;
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      return ort;
    })().catch((err) => {
      ortPromise = null;
      throw err;
    });
  }
  return ortPromise;
}

export async function fetchVerifiedModel(
  key: LocalModelKey,
  opts?: { onPct?: (pct: number) => void; signal?: AbortSignal; timeoutMs?: number },
): Promise<Uint8Array> {
  const spec = PINNED_MODELS[key];
  const onPct = opts?.onPct;
  if (opts?.signal?.aborted) throw new Error('Cancelled');

  let cache: Cache | null = null;
  try {
    if (typeof caches !== 'undefined') cache = await caches.open(MODEL_CACHE_NAME);
  } catch {
    cache = null;
  }

  // Offline-first verified cache lookup with strict pre-allocation byte cap & abort check
  if (cache) {
    try {
      const hit = await cache.match(spec.url);
      if (hit) {
        try {
          const buf = await readResponseBounded(hit, spec.maxBytes, spec.bytes, `Cached ${key}`, {
            signal: opts?.signal,
          });
          if (buf.byteLength === spec.bytes && (await sha256Hex(buf)) === spec.sha256) {
            onPct?.(100);
            return new Uint8Array(buf);
          }
        } catch (cacheErr) {
          if (opts?.signal?.aborted) throw cacheErr;
          /* corrupted or oversized cache entry — evict below */
        }
        try { await cache.delete(spec.url); } catch { /* ignore */ }
      }
    } catch (err) {
      if (opts?.signal?.aborted) throw err;
    }
  }

  const ctrl = new AbortController();
  const timeoutMs = opts?.timeoutMs ?? 40_000;
  const timer = setTimeout(() => ctrl.abort(new Error(`Model download timed out (${key})`)), timeoutMs);
  const onAbort = () => ctrl.abort(opts?.signal?.reason || new Error('Cancelled'));
  if (opts?.signal) {
    if (opts.signal.aborted) {
      clearTimeout(timer);
      throw new Error('Cancelled');
    }
    opts.signal.addEventListener('abort', onAbort, { once: true });
  }

  try {
    const res = await fetch(spec.url, { mode: 'cors', credentials: 'omit', signal: ctrl.signal });
    if (!res.ok) throw new Error(`Model fetch failed (${res.status}) for ${key}`);

    const buf = await readResponseBounded(res, spec.maxBytes, spec.bytes, `Model ${key}`, {
      onPct,
      signal: ctrl.signal,
    });

    if (buf.byteLength !== spec.bytes) {
      throw new Error(`Model size mismatch for ${key} (expected ${spec.bytes}B, got ${buf.byteLength}B)`);
    }
    const digest = await sha256Hex(buf);
    if (digest !== spec.sha256) {
      throw new Error(`Model SHA-256 mismatch for ${key} (expected ${spec.sha256.slice(0, 12)}, got ${digest.slice(0, 12)})`);
    }

    if (cache) {
      try {
        await cache.put(
          spec.url,
          new Response(buf.slice(0), {
            headers: {
              'Content-Type': 'application/octet-stream',
              'Content-Length': String(buf.byteLength),
            },
          }),
        );
      } catch { /* private mode or quota */ }
    }
    onPct?.(100);
    return new Uint8Array(buf);
  } finally {
    clearTimeout(timer);
    opts?.signal?.removeEventListener('abort', onAbort);
  }
}

export async function getVerifiedSession(
  key: LocalModelKey,
  opts?: { onPct?: (pct: number) => void; signal?: AbortSignal; timeoutMs?: number },
): Promise<{ ort: any; session: any }> {
  if (opts?.signal?.aborted) throw new Error('Cancelled');
  const waitTimeout = opts?.timeoutMs ?? 45_000;
  const ort = await awaitWithBounds(getLocalOrt(), {
    signal: opts?.signal,
    timeoutMs: waitTimeout,
    label: 'ONNX runtime load',
  });

  if (!sessionCache[key]) {
    // Shared initialization enforces bounded fetch + bounded InferenceSession.create.
    // On timeout/failure, clears sessionCache[key] for clean retry and releases any late session.
    const initPromise = (async () => {
      const bytes = await fetchVerifiedModel(key, { onPct: opts?.onPct, timeoutMs: 40_000 });
      let createTimedOut = false;
      const rawCreate: Promise<any> = Promise.resolve().then(() =>
        ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] }),
      );
      rawCreate.then(
        (lateSession) => {
          if (createTimedOut) {
            try { void lateSession?.release?.(); } catch { /* ignore */ }
          }
        },
        () => { /* handled by awaitWithBounds below */ },
      );
      try {
        return await awaitWithBounds(rawCreate, {
          timeoutMs: 30_000,
          label: `Session create (${key})`,
        });
      } catch (err) {
        createTimedOut = true;
        throw err;
      }
    })().catch((err) => {
      if (sessionCache[key] === initPromise) delete sessionCache[key];
      throw err;
    });
    sessionCache[key] = initPromise;
  } else {
    opts?.onPct?.(100);
  }

  const session = await awaitWithBounds(sessionCache[key]!, {
    signal: opts?.signal,
    timeoutMs: waitTimeout,
    label: `Session init (${key})`,
  });
  return { ort, session };
}

export function clampDimensionsForMobile(w: number, h: number): { w: number; h: number } {
  if (w * h <= MAX_MOBILE_SAFE_PIXELS) return { w, h };
  const scale = Math.sqrt(MAX_MOBILE_SAFE_PIXELS / Math.max(1, w * h));
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

export function buildU2NetInput(rgba: Uint8ClampedArray, size = 320): Float32Array {
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  const plane = size * size;
  const input = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    input[i] = (rgba[i * 4] / 255 - mean[0]) / std[0];
    input[plane + i] = (rgba[i * 4 + 1] / 255 - mean[1]) / std[1];
    input[2 * plane + i] = (rgba[i * 4 + 2] / 255 - mean[2]) / std[2];
  }
  return input;
}

export function normalizeU2NetAlpha(raw: Float32Array, plane: number): Uint8ClampedArray {
  let mn = Infinity;
  let mx = -Infinity;
  for (let i = 0; i < plane; i++) {
    const v = raw[i];
    if (v < mn) mn = v;
    if (v > mx) mx = v;
  }
  const span = mx - mn > 1e-6 ? mx - mn : 1;
  const alpha = new Uint8ClampedArray(plane);
  for (let i = 0; i < plane; i++) {
    const norm = (raw[i] - mn) / span;
    alpha[i] = norm < 0.08 ? 0 : norm > 0.92 ? 255 : Math.round(((norm - 0.08) / 0.84) * 255);
  }
  return alpha;
}

export function buildUltraFaceInput(rgba: Uint8ClampedArray, w = 320, h = 240): Float32Array {
  const plane = w * h;
  const input = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    input[i] = (rgba[i * 4] - 127) / 128;
    input[plane + i] = (rgba[i * 4 + 1] - 127) / 128;
    input[2 * plane + i] = (rgba[i * 4 + 2] - 127) / 128;
  }
  return input;
}

export function decodeUltraFaceBestBox(
  scores: Float32Array,
  boxes: Float32Array,
  origW: number,
  origH: number,
  threshold = 0.65,
): {
  leftEye: { x: number; y: number };
  rightEye: { x: number; y: number };
  eyeSource: 'estimated';
  detector: 'ultraface';
  box: { x: number; y: number; width: number; height: number };
} | null {
  const count = Math.floor(scores.length / 2);
  let bestScore = 0;
  let bestIdx = -1;
  for (let i = 0; i < count; i++) {
    const s = scores[i * 2 + 1];
    if (s > bestScore) { bestScore = s; bestIdx = i; }
  }
  if (bestIdx < 0 || bestScore < threshold) return null;

  const x0 = Math.max(0, Math.min(1, boxes[bestIdx * 4])) * origW;
  const y0 = Math.max(0, Math.min(1, boxes[bestIdx * 4 + 1])) * origH;
  const x1 = Math.max(0, Math.min(1, boxes[bestIdx * 4 + 2])) * origW;
  const y1 = Math.max(0, Math.min(1, boxes[bestIdx * 4 + 3])) * origH;
  const bw = x1 - x0;
  const bh = y1 - y0;
  if (!Number.isFinite(bw) || !Number.isFinite(bh) || bw < 8 || bh < 8) return null;

  return {
    // UltraFace outputs face bounding boxes only; eye coordinates are estimated guides.
    leftEye: { x: x0 + bw * 0.34, y: y0 + bh * 0.40 },
    rightEye: { x: x0 + bw * 0.66, y: y0 + bh * 0.40 },
    eyeSource: 'estimated',
    detector: 'ultraface',
    box: { x: x0, y: y0, width: bw, height: bh },
  };
}
