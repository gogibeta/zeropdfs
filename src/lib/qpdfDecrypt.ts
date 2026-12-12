// Lossless PDF decryption via QPDF compiled to WebAssembly
// (@neslinesli93/qpdf-wasm, Apache-2.0). Loaded lazily from jsDelivr only
// when an encrypted file is actually unlocked, so normal tools pay nothing.
//
// Why: the old unlock path re-rendered every page to a JPEG (scale 1.5,
// quality 0.85) — visible quality loss and the text layer was destroyed.
// QPDF decrypts the file structure itself: output quality, text, vectors
// and images are byte-for-byte the original content, just unencrypted.
// Owner-password-only files (restrictions, empty user password) unlock
// with an empty password, no prompt needed.

const QPDF_JS = 'https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/qpdf.js';
const QPDF_WASM = 'https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/qpdf.wasm';
const LOAD_TIMEOUT_MS = 30000;

type QpdfFactory = (opts: Record<string, unknown>) => Promise<any>;

let factoryPromise: Promise<QpdfFactory> | null = null;

function loadFactory(): Promise<QpdfFactory> {
  if (factoryPromise) return factoryPromise;
  factoryPromise = new Promise<QpdfFactory>((resolve, reject) => {
    const w = window as any;
    if (typeof w.Module === 'function') {
      resolve(w.Module as QpdfFactory);
      return;
    }
    const script = document.createElement('script');
    script.src = QPDF_JS;
    script.async = true;
    const timer = window.setTimeout(() => {
      script.remove();
      reject(new Error('Decrypt engine timed out while loading. Check your connection and try again.'));
    }, LOAD_TIMEOUT_MS);
    script.onload = () => {
      window.clearTimeout(timer);
      if (typeof w.Module === 'function') resolve(w.Module as QpdfFactory);
      else reject(new Error('Decrypt engine failed to initialise.'));
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      script.remove();
      reject(new Error('Decrypt engine could not be downloaded. Check your connection and try again.'));
    };
    document.head.appendChild(script);
  }).catch((e) => {
    // Clear the cached promise so a retry can actually retry (a cached
    // rejected promise would make every later attempt fail instantly).
    factoryPromise = null;
    throw e;
  });
  return factoryPromise;
}

interface QpdfRun {
  code: number;
  out: Uint8Array | null;
  stderr: string;
}

async function runQpdf(bytes: Uint8Array, args: string[]): Promise<QpdfRun> {
  const factory = await loadFactory();
  let stderr = '';
  const mod = await factory({
    locateFile: () => QPDF_WASM,
    noInitialRun: true,
    print: () => {},
    printErr: (line: string) => {
      stderr += `${line}\n`;
    },
  });
  mod.FS.writeFile('/in.pdf', bytes);
  let code: number;
  try {
    code = mod.callMain(args);
  } catch (e: any) {
    code = typeof e?.status === 'number' ? e.status : 2;
  }
  let out: Uint8Array | null = null;
  try {
    out = mod.FS.readFile('/out.pdf');
  } catch {
    out = null;
  }
  return { code, out, stderr };
}

export class WrongPdfPasswordError extends Error {
  constructor() {
    super('That password did not unlock this PDF. Check it and try again.');
    this.name = 'WrongPdfPasswordError';
  }
}

export class PdfPasswordRequiredError extends Error {
  constructor() {
    super('This PDF is password-protected — enter its open password to unlock it.');
    this.name = 'PdfPasswordRequiredError';
  }
}

/**
 * Decrypt a PDF losslessly. With no password supplied, an empty password
 * is tried first (owner-password / restrictions-only files). Throws
 * WrongPdfPasswordError / PdfPasswordRequiredError for password problems;
 * other errors mean the engine itself could not run.
 */
export async function decryptPdfLossless(bytes: Uint8Array, password?: string): Promise<Uint8Array> {
  const pw = password ?? '';
  const run = await runQpdf(bytes, [`--password=${pw}`, '--decrypt', '/in.pdf', '/out.pdf']);
  // qpdf exit codes: 0 = success, 3 = success with warnings, 2 = error.
  if ((run.code === 0 || run.code === 3) && run.out && run.out.byteLength > 0) {
    return run.out;
  }
  if (/invalid password/i.test(run.stderr)) {
    throw pw ? new WrongPdfPasswordError() : new PdfPasswordRequiredError();
  }
  throw new Error('This PDF could not be decrypted. It may be damaged — try the Repair PDF tool first.');
}

/**
 * Structural rewrite for repair: qpdf rebuilds the xref/object tree
 * without touching page content. Returns null when qpdf cannot read the
 * file either (caller falls back to raster reconstruction).
 */
export async function qpdfRewrite(bytes: Uint8Array): Promise<Uint8Array | null> {
  try {
    const run = await runQpdf(bytes, ['/in.pdf', '/out.pdf']);
    if ((run.code === 0 || run.code === 3) && run.out && run.out.byteLength > 0) return run.out;
    return null;
  } catch {
    return null;
  }
}

/** True when the file carries an /Encrypt dictionary (password or
 *  restrictions). Scans the trailer region first, then the whole file. */
export function isPdfEncrypted(bytes: Uint8Array): boolean {
  const needle = '/Encrypt';
  const scan = (from: number, to: number): boolean => {
    const text = new TextDecoder('latin1').decode(bytes.subarray(from, to));
    return text.includes(needle);
  };
  const tail = Math.max(0, bytes.byteLength - 131072);
  if (scan(tail, bytes.byteLength)) return true;
  return tail > 0 ? scan(0, tail) : false;
}

/**
 * Return decrypted bytes for tools that edit PDF structure (merge, split,
 * rotate…). Unencrypted files pass through untouched (no engine load).
 * Restrictions-only files unlock silently; a real open password throws
 * PdfPasswordRequiredError / WrongPdfPasswordError so the UI can ask.
 * Without this, pdf-lib copyPages from an encrypted source silently
 * produces blank/corrupt pages.
 */
export async function ensureDecrypted(bytes: Uint8Array, password?: string): Promise<Uint8Array> {
  if (!isPdfEncrypted(bytes)) return bytes;
  return decryptPdfLossless(bytes, password);
}
