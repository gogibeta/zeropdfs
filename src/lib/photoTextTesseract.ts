// Tesseract.js loader — same lazy-load pattern the old screenshot editor
// used (proven live in batch 43): the script is fetched from jsDelivr on
// demand, never bundled. The WASM core lives in the separate
// tesseract.js-core package — pointing corePath at the tesseract.js
// dist/ path 404s and kills every recognition.
const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';

let tesseractPromise: Promise<any> | null = null;

// A stalled CDN connection may never fire onload OR onerror, so the
// script load races a 30s timer — without it the UI can sit on
// "Loading OCR engine…" forever (seen live: 3+ minutes, only a page
// reload fixed it). The timer clears the cached promise so a retry
// starts fresh instead of awaiting the hung load.
const SCRIPT_TIMEOUT_MS = 30000;

export function resetTesseract(): void {
  tesseractPromise = null;
}

export function loadTesseract(): Promise<any> {
  if (typeof window !== 'undefined' && (window as any).Tesseract) {
    return Promise.resolve((window as any).Tesseract);
  }
  if (!tesseractPromise) {
    tesseractPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = TESSERACT_URL;
      let done = false;
      const timer = window.setTimeout(() => {
        if (done) return;
        done = true;
        s.remove();
        tesseractPromise = null;
        reject(new Error('The text-recognition engine took too long to load (30s). Check your internet connection and try again.'));
      }, SCRIPT_TIMEOUT_MS);
      s.onload = () => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        resolve((window as any).Tesseract);
      };
      s.onerror = () => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        tesseractPromise = null;
        reject(new Error('Could not load the text-recognition engine (tesseract.js). Check your internet connection.'));
      };
      document.head.appendChild(s);
    });
  }
  return tesseractPromise;
}
