// Gemini watermark removal, off the main thread.
//
// Engine: @pilio/gemini-watermark-remover (MIT) — pure-JS reverse alpha
// blending. One engine instance is created once and reused so the calibrated
// alpha maps stay cached across images. The watermark math itself is ~3 float
// ops per pixel over a 96x96 corner region (microseconds); image decode and
// PNG encode dominate, so the worker's job is to keep the UI responsive,
// not to add WASM/GPU — there is nothing here a GPU would speed up.
//
// Protocol: { id, imageData } -> { id, ok, imageData, meta } | { id, ok:false, error }
import { createWatermarkEngine, removeWatermarkFromImageData } from '@pilio/gemini-watermark-remover/image-data';

let enginePromise: Promise<unknown> | null = null;

// The engine's own "validated-match" tier is loose on the preview-anchor /
// local-shift path: it accepted a 32x32 candidate with weak evidence on a
// clean photo (node-verified: size 32, margins 21, evidence tier "weak",
// score 0.18, usedPreviewAnchor + usedLocalShift). Real Gemini watermarks
// are 36 / 48 / 96 px with medium-or-strong evidence (the three repo
// samples: 48px, tiers medium/strong, scores 0.40 / 0.84 / 1.05). A gated-out
// candidate is reported as no-watermark rather than silently altering a
// clean photo — a false negative leaves the image untouched, a false
// positive damages it.
function isVerifiedRemoval(meta: Record<string, unknown> | null | undefined): boolean {
  if (!meta || meta.applied !== true) return false;
  const config = meta.config as { logoSize?: number } | null | undefined;
  const size = config?.logoSize ?? (meta.size as number | undefined);
  if (size !== 36 && size !== 48 && size !== 96) return false;
  const sel = meta.selectionDebug as { originalEvidence?: { tier?: string; score?: number } } | null | undefined;
  const ev = sel?.originalEvidence;
  if (!ev) return true; // engine gave no evidence block — trust size + applied
  const tierOk = ev.tier === 'medium' || ev.tier === 'strong';
  const scoreOk = typeof ev.score === 'number' ? ev.score >= 0.3 : tierOk;
  return tierOk && scoreOk;
}

self.onmessage = async (e: MessageEvent) => {
  const { id, imageData } = e.data as { id: number; imageData: ImageData };
  try {
    if (!enginePromise) enginePromise = createWatermarkEngine();
    const engine = await enginePromise;
    const res = await removeWatermarkFromImageData(imageData, {
      engine: engine as never,
      adaptiveMode: 'auto',
    });
    const out = res.imageData as ImageData;
    const meta = res.meta as Record<string, unknown>;
    if (!isVerifiedRemoval(meta)) {
      // No confident watermark: report clean. The component ignores the
      // pixels when applied is false, so returning `out` is safe.
      (self as unknown as Worker).postMessage(
        { id, ok: true, imageData: out, meta: { ...meta, applied: false, skipReason: 'unverified-candidate' } },
        [out.data.buffer]
      );
      return;
    }
    (self as unknown as Worker).postMessage(
      { id, ok: true, imageData: out, meta: res.meta },
      [out.data.buffer]
    );
  } catch (err: unknown) {
    (self as unknown as Worker).postMessage({
      id,
      ok: false,
      error: String((err as Error)?.message || err),
    });
  }
};
