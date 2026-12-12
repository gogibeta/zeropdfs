import { init, type WrappedPdfiumModule } from '@embedpdf/pdfium';
import pdfiumWasmUrl from '@embedpdf/pdfium/pdfium.wasm?url';

let modulePromise: Promise<WrappedPdfiumModule> | null = null;

async function getPdfium(): Promise<WrappedPdfiumModule> {
  if (!modulePromise) {
    modulePromise = (async () => {
      const resp = await fetch(pdfiumWasmUrl);
      if (!resp.ok) throw new Error(`Failed to fetch PDF engine (${resp.status})`);
      const wasmBinary = await resp.arrayBuffer();
      const mod = await init({ wasmBinary });
      mod.PDFiumExt_Init();
      return mod;
    })();
    modulePromise = modulePromise.catch((e) => {
      modulePromise = null;
      throw e;
    });
  }
  return modulePromise;
}

function extractPagesText(m: WrappedPdfiumModule, bytes: Uint8Array): string[] {
  const ptr = m.pdfium.wasmExports.malloc(bytes.byteLength);
  if (!ptr) throw new Error('Out of WASM memory');
  try {
    m.pdfium.HEAPU8.set(bytes, ptr);
    const doc = m.FPDF_LoadMemDocument(ptr, bytes.byteLength, 0);
    if (!doc) throw new Error('Could not open PDF document');
    try {
      const count = m.FPDF_GetPageCount(doc);
      const pages: string[] = [];
      for (let i = 0; i < count; i++) {
        const page = m.FPDF_LoadPage(doc, i);
        if (!page) {
          pages.push('');
          continue;
        }
        try {
          const tp = m.FPDFText_LoadPage(page);
          if (!tp) {
            pages.push('');
            continue;
          }
          try {
            const n = m.FPDFText_CountChars(tp);
            if (n > 0) {
              const buf = m.pdfium.wasmExports.malloc((n + 1) * 2);
              if (buf) {
                try {
                  m.FPDFText_GetText(tp, 0, n, buf);
                  const raw = m.pdfium.UTF16ToString(buf) || '';
                  pages.push(raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim());
                } finally {
                  m.pdfium.wasmExports.free(buf);
                }
              } else {
                pages.push('');
              }
            } else {
              pages.push('');
            }
          } finally {
            m.FPDFText_ClosePage(tp);
          }
        } finally {
          m.FPDF_ClosePage(page);
        }
      }
      return pages;
    } finally {
      m.FPDF_CloseDocument(doc);
    }
  } finally {
    m.pdfium.wasmExports.free(ptr);
  }
}

self.onmessage = async (ev: MessageEvent) => {
  const { id, op, buffer } = ev.data || {};
  try {
    if (op === 'extractText') {
      const mod = await getPdfium();
      const pages = extractPagesText(mod, new Uint8Array(buffer));
      (self as any).postMessage({ id, ok: true, pages });
    } else {
      (self as any).postMessage({ id, ok: false, error: `Unknown op: ${op}` });
    }
  } catch (e: any) {
    (self as any).postMessage({ id, ok: false, error: e?.message || String(e) });
  }
};
