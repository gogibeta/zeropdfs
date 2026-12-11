// Tesseract.js loader — same lazy-load pattern the old screenshot editor
// used (proven live in batch 43): the script is fetched from jsDelivr on
// demand, never bundled. The WASM core lives in the separate
// tesseract.js-core package — pointing corePath at the tesseract.js
// dist/ path 404s and kills every recognition.
const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';

let tesseractPromise: Promise<any> | null = null;

export function loadTesseract(): Promise<any> {
  if (typeof window !== 'undefined' && (window as any).Tesseract) {
    return Promise.resolve((window as any).Tesseract);
  }
  if (!tesseractPromise) {
    tesseractPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = TESSERACT_URL;
      s.onload = () => resolve((window as any).Tesseract);
      s.onerror = () => {
        tesseractPromise = null;
        reject(new Error('Could not load the text-recognition engine (tesseract.js). Check your internet connection.'));
      };
      document.head.appendChild(s);
    });
  }
  return tesseractPromise;
}
