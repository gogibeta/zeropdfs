// Local-only WASM Web Worker for U2-Net-P cutout & UltraFace RFB-320 face box.
// Uses shared verified loader in ./localOnnxModels.ts (pinned URLs + SHA-256 + byte caps).
import {
  buildU2NetInput,
  buildUltraFaceInput,
  clampDimensionsForMobile,
  decodeUltraFaceBestBox,
  getVerifiedSession,
  normalizeU2NetAlpha,
  type LocalModelKey,
} from './localOnnxModels';

const activeControllers = new Map<number, AbortController>();

async function runU2NetCutoutWorker(
  blob: Blob,
  signal: AbortSignal,
  onProgress: (stage: 'model' | 'segmenting', pct: number) => void,
): Promise<{ blob: Blob; width: number; height: number; removed: number; executionPath: 'worker' }> {
  const { ort, session } = await getVerifiedSession('u2netp', {
    onPct: (pct) => onProgress('model', pct),
    signal,
  });
  if (signal.aborted) throw new Error('Cancelled');
  onProgress('segmenting', 10);

  const bmp = await createImageBitmap(blob);
  const { w, h } = clampDimensionsForMobile(bmp.width, bmp.height);
  const S = 320;
  const plane = S * S;

  const small = new OffscreenCanvas(S, S);
  const sctx = small.getContext('2d')!;
  sctx.drawImage(bmp, 0, 0, S, S);
  const input = buildU2NetInput(sctx.getImageData(0, 0, S, S).data, S);

  const inputName = session.inputNames[0] || 'input.1';
  const tensor = new ort.Tensor('float32', input, [1, 3, S, S]);
  let outMap: Record<string, any> | null = null;
  try {
    outMap = await session.run({ [inputName]: tensor });
  } finally {
    tensor.dispose?.();
  }
  if (signal.aborted) { bmp.close(); throw new Error('Cancelled'); }

  const outName = session.outputNames[0] || Object.keys(outMap!)[0];
  const raw = outMap![outName].data as Float32Array;
  const alphaSmall = normalizeU2NetAlpha(raw, plane);
  outMap![outName]?.dispose?.();

  const maskCanvas = new OffscreenCanvas(S, S);
  const mctx = maskCanvas.getContext('2d')!;
  const mimg = mctx.createImageData(S, S);
  for (let i = 0; i < plane; i++) {
    mimg.data[i * 4] = 255;
    mimg.data[i * 4 + 1] = 255;
    mimg.data[i * 4 + 2] = 255;
    mimg.data[i * 4 + 3] = alphaSmall[i];
  }
  mctx.putImageData(mimg, 0, 0);

  const fullMask = new OffscreenCanvas(w, h);
  const fmctx = fullMask.getContext('2d')!;
  fmctx.imageSmoothingEnabled = true;
  fmctx.imageSmoothingQuality = 'high';
  fmctx.drawImage(maskCanvas, 0, 0, w, h);
  const alphaData = fmctx.getImageData(0, 0, w, h).data;

  const outCanvas = new OffscreenCanvas(w, h);
  const octx = outCanvas.getContext('2d')!;
  octx.drawImage(bmp, 0, 0, w, h);
  bmp.close();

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
  const outBlob = await outCanvas.convertToBlob({ type: 'image/png' });
  onProgress('segmenting', 100);
  return {
    blob: outBlob,
    width: w,
    height: h,
    removed: transparent / Math.max(1, totalPx),
    executionPath: 'worker',
  };
}

async function runUltraFaceWorker(blob: Blob, signal: AbortSignal) {
  const { ort, session } = await getVerifiedSession('ultraface', { signal });
  if (signal.aborted) throw new Error('Cancelled');

  const bmp = await createImageBitmap(blob);
  const origW = bmp.width;
  const origH = bmp.height;
  const W = 320;
  const H = 240;
  const c = new OffscreenCanvas(W, H);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(bmp, 0, 0, W, H);
  bmp.close();

  const input = buildUltraFaceInput(ctx.getImageData(0, 0, W, H).data, W, H);
  const inputName = session.inputNames[0] || 'input';
  const tensor = new ort.Tensor('float32', input, [1, 3, H, W]);
  let out: Record<string, any> | null = null;
  try {
    out = await session.run({ [inputName]: tensor });
  } finally {
    tensor.dispose?.();
  }
  const scores = (out!.scores?.data || out![session.outputNames[0]]?.data) as Float32Array;
  const boxes = (out!.boxes?.data || out![session.outputNames[1]]?.data) as Float32Array;
  const face = scores && boxes ? decodeUltraFaceBestBox(scores, boxes, origW, origH, 0.65) : null;
  out!.scores?.dispose?.();
  out!.boxes?.dispose?.();
  return face;
}

self.onmessage = async (ev: MessageEvent) => {
  const msg = ev.data || {};
  const id = msg.id;

  if (msg.type === 'cancel') {
    const ctrl = activeControllers.get(id);
    if (ctrl) {
      ctrl.abort(new Error('Cancelled'));
      activeControllers.delete(id);
    }
    return;
  }

  const ctrl = new AbortController();
  activeControllers.set(id, ctrl);
  try {
    if (msg.type === 'warmup') {
      const key: LocalModelKey = msg.model === 'ultraface' ? 'ultraface' : 'u2netp';
      await getVerifiedSession(key, { signal: ctrl.signal });
      (self as any).postMessage({ id, ok: true });
      return;
    }
    if (msg.type === 'cutout') {
      const result = await runU2NetCutoutWorker(msg.blob, ctrl.signal, (stage, pct) => {
        (self as any).postMessage({ id, type: 'progress', stage, pct });
      });
      (self as any).postMessage({ id, ok: true, result });
      return;
    }
    if (msg.type === 'face') {
      const face = await runUltraFaceWorker(msg.blob, ctrl.signal);
      (self as any).postMessage({ id, ok: true, face, executionPath: 'worker' });
      return;
    }
    (self as any).postMessage({ id, ok: false, error: 'Unknown worker command' });
  } catch (err) {
    (self as any).postMessage({ id, ok: false, error: (err as Error)?.message || String(err) });
  } finally {
    activeControllers.delete(id);
  }
};
