// Persistent PDFium Web Worker client (MIT @embedpdf/pdfium, self-hosted 4.64 MB WASM).
// Runs off the main thread (~2x faster text extraction on large PDFs) with seamless fallback.

let workerInstance: Worker | null = null;
let reqSeq = 0;
const pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>();

function getWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    workerInstance = new Worker(new URL('./pdfiumWorker.ts', import.meta.url), { type: 'module' });
    workerInstance.onmessage = (ev: MessageEvent) => {
      const { id, ok, pages, error } = ev.data || {};
      const entry = pending.get(id);
      if (!entry) return;
      pending.delete(id);
      if (ok) entry.resolve(pages);
      else entry.reject(new Error(error || 'PDFium worker error'));
    };
    workerInstance.onerror = (ev) => {
      const err = new Error(ev.message || 'PDFium worker crashed');
      for (const [, p] of pending) p.reject(err);
      pending.clear();
      try { workerInstance?.terminate(); } catch {}
      workerInstance = null;
    };
  }
  return workerInstance;
}

export async function extractAllPagesTextWithPdfium(bytes: Uint8Array, timeoutMs = 45000): Promise<string[] | null> {
  const w = getWorker();
  if (!w) return null;
  // Clone slice so caller's Uint8Array stays intact while transferring ArrayBuffer zero-copy
  const copy = bytes.slice();
  const id = ++reqSeq;
  return new Promise<string[] | null>((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      resolve(null);
    }, timeoutMs);
    pending.set(id, {
      resolve: (pages: string[]) => {
        clearTimeout(timer);
        resolve(pages);
      },
      reject: () => {
        clearTimeout(timer);
        resolve(null);
      },
    });
    try {
      w.postMessage(
        { id, op: 'extractText', buffer: copy.buffer, wasmUrl: '/vendor/pdfium/pdfium.wasm' },
        [copy.buffer]
      );
    } catch {
      clearTimeout(timer);
      pending.delete(id);
      resolve(null);
    }
  });
}
