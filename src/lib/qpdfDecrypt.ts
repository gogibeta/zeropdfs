// Lossless PDF password engine: qpdf 12.3.2 compiled to WebAssembly via
// pdfstudio 0.4.0 (Apache-2.0, fayazara/pdfstudio), loaded lazily from
// jsDelivr only when a password operation actually runs.
//
// Rebuilt 2026-12-12 (batch 63) from the user's deep-research report
// (browser-pdf-unblock-deep-research): pdfstudio's typed API replaces the
// raw @neslinesli93/qpdf-wasm CLI driving. Same qpdf core, but now with
// isEncrypted()/requiresPassword() probing so the UI can auto-unblock
// restrictions-only files (empty user password) without ever asking for a
// password, prompt only when a real open password exists, and tell a wrong
// password apart from a damaged file. lock() gives AES-256 (R6) protect
// with permissions; unlock() decrypts the file structure itself, so
// quality, text, vectors and images stay byte-for-byte the original.

// Self-hosted (batch 64, audit P0): pdfstudio 0.4.0 vendored under
// public/vendor/pdfstudio/ — no CDN, no supply-chain risk, works offline
// once cached. qpdf.wasm is 2.24 MB, lazy-loaded only on password work.
const PDFSTUDIO_JS = '/vendor/pdfstudio/index.js';
const PDFSTUDIO_WASM = '/vendor/pdfstudio/wasm/qpdf.wasm';
const LOAD_TIMEOUT_MS = 30000;

interface PdfToolkitLike {
  unlock(pdf: Uint8Array, options: { password: string }): Promise<Uint8Array>;
  lock(pdf: Uint8Array, options: {
    userPassword: string;
    ownerPassword?: string;
    keyLength?: 40 | 128 | 256;
    permissions?: {
      print?: 'full' | 'low' | 'none';
      modify?: 'all' | 'annotate' | 'form' | 'assembly' | 'none';
      extract?: boolean;
      accessibility?: boolean;
    };
  }): Promise<Uint8Array>;
  isEncrypted(pdf: Uint8Array): Promise<boolean>;
  requiresPassword(pdf: Uint8Array): Promise<boolean>;
  getInfo(pdf: Uint8Array, options?: { password?: string }): Promise<any>;
  repair(pdf: Uint8Array, options?: { password?: string }): Promise<Uint8Array>;
  compress(pdf: Uint8Array, options?: { password?: string; compressionLevel?: number; objectStreams?: boolean }): Promise<Uint8Array>;
  raw(inputs: Uint8Array[], args: string[]): Promise<Uint8Array>;
}

let toolkitPromise: Promise<PdfToolkitLike> | null = null;
let PdfPasswordErrorClass: (new (...args: any[]) => Error) | null = null;

export class QpdfEngineLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'QpdfEngineLoadError';
  }
}

function loadToolkit(): Promise<PdfToolkitLike> {
  if (toolkitPromise) return toolkitPromise;
  toolkitPromise = (async () => {
    let mod: any;
    try {
      mod = await Promise.race([
        // @vite-ignore — runtime CDN module, deliberately not bundled.
        import(/* @vite-ignore */ PDFSTUDIO_JS),
        new Promise((_, reject) =>
          window.setTimeout(
            () => reject(new QpdfEngineLoadError('Password engine timed out while loading. Check your connection and try again.')),
            LOAD_TIMEOUT_MS,
          ),
        ),
      ]);
    } catch (e) {
      if (e instanceof QpdfEngineLoadError) throw e;
      throw new QpdfEngineLoadError('Password engine could not be downloaded. Check your connection and try again.');
    }
    PdfPasswordErrorClass = mod.PdfPasswordError ?? null;
    try {
      return (await Promise.race([
        mod.createPdfToolkit({ wasmUrl: PDFSTUDIO_WASM }),
        new Promise((_, reject) =>
          window.setTimeout(
            () => reject(new QpdfEngineLoadError('Password engine timed out while starting. Check your connection and try again.')),
            LOAD_TIMEOUT_MS,
          ),
        ),
      ])) as PdfToolkitLike;
    } catch (e) {
      if (e instanceof QpdfEngineLoadError) throw e;
      throw new QpdfEngineLoadError('Password engine failed to initialise. Check your connection and try again.');
    }
  })().catch((e) => {
    // Clear the cached promise so a retry can actually retry (a cached
    // rejected promise would make every later attempt fail instantly).
    toolkitPromise = null;
    throw e;
  });
  return toolkitPromise;
}

function isPasswordError(e: unknown): boolean {
  if (PdfPasswordErrorClass && e instanceof PdfPasswordErrorClass) return true;
  return (e as Error)?.name === 'PdfPasswordError';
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

export interface PdfEncryptionProbe {
  encrypted: boolean;
  /** True only when a real open (user) password is set. Restrictions-only
   *  files (empty user password) report false and auto-unblock. */
  requiresPassword: boolean;
  /** qpdf inspection (scheme, permissions, page count) when readable
   *  without a password; null otherwise. */
  info: any | null;
  /** /Encrypt dictionary facts, readable before any password entry. */
  dictInfo: PdfEncryptionDictInfo | null;
}

/**
 * Ask qpdf what kind of encryption a file carries, before showing any
 * password field. Never prompts: restrictions-only files come back
 * requiresPassword=false and unlock with an empty password.
 */
export async function probePdfEncryption(bytes: Uint8Array): Promise<PdfEncryptionProbe> {
  const pdf = await loadToolkit();
  const encrypted = await pdf.isEncrypted(bytes);
  if (!encrypted) return { encrypted: false, requiresPassword: false, info: null, dictInfo: null };
  const requiresPassword = await pdf.requiresPassword(bytes);
  let info: any | null = null;
  if (!requiresPassword) {
    // getInfo throws PdfPasswordError on user-password files — only call
    // it once requiresPassword() says the file opens freely.
    try {
      info = await pdf.getInfo(bytes);
    } catch {
      info = null;
    }
  }
  return { encrypted: true, requiresPassword, info, dictInfo: parsePdfEncryptionDict(bytes) };
}

export interface PdfEncryptionDictInfo {
  method: string;
  bits: number;
  revision: number;
  /** Permission names the file blocks (print, modify, copy, annotate,
   *  fill forms, assemble, high-quality print). */
  blocked: string[];
  encryptMetadata: boolean;
}

/** Read the /Encrypt dictionary directly (no password needed): scheme,
 *  key length, security revision and blocked permissions — the same
 *  facts a reader shows before asking for a password. Returns null when
 *  the dictionary cannot be located/parsed (object streams can hide it;
 *  qpdf inspection after unlock still reports the details then). */
export function parsePdfEncryptionDict(bytes: Uint8Array): PdfEncryptionDictInfo | null {
  const text = new TextDecoder('latin1').decode(bytes);
  let dict = '';
  const ref = /\/Encrypt\s+(\d+)\s+(\d+)\s+R/.exec(text);
  if (ref) {
    const marker = ref[1] + ' ' + ref[2] + ' obj';
    let at = text.indexOf(marker);
    while (at > 0 && /[0-9]/.test(text[at - 1])) at = text.indexOf(marker, at + 1);
    if (at >= 0) {
      const end = text.indexOf('endobj', at);
      if (end > at) dict = text.slice(at + marker.length, Math.min(end, at + marker.length + 4000));
    }
  }
  if (!dict) {
    const inline = /\/Encrypt\s*<<([\s\S]{0,4000}?)>>/.exec(text);
    dict = inline?.[1] || '';
  }
  if (!dict || !/\/Filter\s*\/Standard/.test(dict)) return null;
  const num = (key: string): number | null => {
    const m = new RegExp('/' + key + '\\s+(-?\\d+)').exec(dict);
    return m ? parseInt(m[1], 10) : null;
  };
  const v = num('V') ?? 0;
  const r = num('R') ?? 0;
  // /Length also appears inside the crypt filter (bytes, e.g. 32) before
  // the top-level key length (bits, e.g. 256) — take the largest.
  const lengths = [...dict.matchAll(/\/Length\s+(\d+)/g)].map((m) => parseInt(m[1], 10));
  const bits = lengths.length ? Math.max(...lengths) : (v >= 5 ? 256 : v === 1 ? 40 : 128);
  const cfm = /\/CFM\s*\/(\w+)/.exec(dict)?.[1] || '';
  const method = v >= 5 || cfm === 'AESV3' ? 'AES-256'
    : cfm === 'AESV2' ? 'AES-128'
    : `RC4-${bits}`;
  const perm = num('P');
  const blocked: string[] = [];
  if (perm !== null) {
    const p32 = perm >>> 0;
    const flags: Array<[number, string]> = [
      [0x4, 'print'], [0x8, 'modify'], [0x10, 'copy'], [0x20, 'annotate'],
      [0x100, 'fill forms'], [0x400, 'assemble'], [0x800, 'high-quality print'],
    ];
    for (const [bit, name] of flags) if (!(p32 & bit)) blocked.push(name);
  }
  return {
    method, bits, revision: r, blocked,
    encryptMetadata: !/\/EncryptMetadata\s+false/.test(dict),
  };
}

/** Start loading the qpdf engine in the background (call on page mount
 *  for password tools) so the first upload does not wait on the 2.24 MB
 *  wasm download. Failures are swallowed — the real operation retries
 *  and reports properly. */
export function preloadQpdfEngine(): void {
  loadToolkit().catch(() => {});
}

/** Full encryption inspection (scheme, bits, permissions, page count,
 *  whether the user or owner password matched). Needs the password for
 *  open-password files; returns null when inspection is not possible. */
export async function inspectPdfEncryption(bytes: Uint8Array, password?: string): Promise<any | null> {
  try {
    const pdf = await loadToolkit();
    return await pdf.getInfo(bytes, password !== undefined ? { password } : undefined);
  } catch {
    return null;
  }
}

/** The PDF standard (R5/R6) uses at most the first 127 bytes of a
 *  password. Encrypting with a longer one through qpdf produces a file
 *  qpdf itself cannot reopen (verified 2026-12-13, batch 95), so lock
 *  truncates to 127 UTF-8 bytes — the same bytes every reader checks. */
export function truncatePdfPassword(password: string): string {
  const bytes = new TextEncoder().encode(password);
  if (bytes.byteLength <= 127) return password;
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 127));
}

/**
 * Decrypt a PDF losslessly. With no password supplied, an empty password
 * is tried first (owner-password / restrictions-only files auto-unblock).
 * Throws WrongPdfPasswordError / PdfPasswordRequiredError for password
 * problems, QpdfEngineLoadError when the engine itself could not load,
 * and a plain Error for damaged/unsupported files (stop asking then).
 */
export async function decryptPdfLossless(bytes: Uint8Array, password?: string): Promise<Uint8Array> {
  const pw = password ?? '';
  const pdf = await loadToolkit();
  try {
    // Always pass the options object: unlock(bytes) with none throws.
    return await pdf.unlock(bytes, { password: pw });
  } catch (e) {
    if (isPasswordError(e)) {
      throw pw ? new WrongPdfPasswordError() : new PdfPasswordRequiredError();
    }
    throw new Error('This PDF could not be decrypted. It may be damaged or use unsupported encryption — try the Repair PDF tool first.');
  }
}

export interface LockPdfOptions {
  userPassword: string;
  ownerPassword?: string;
  allowPrinting?: boolean;
  allowModifying?: boolean;
  allowCopying?: boolean;
  allowAnnotating?: boolean;
}

/** Encrypt with AES-256 (PDF R6) via qpdf. Empty userPassword = opens
 *  without a prompt, restrictions only. */
export async function lockPdf(bytes: Uint8Array, opts: LockPdfOptions): Promise<Uint8Array> {
  const pdf = await loadToolkit();
  return pdf.lock(bytes, {
    userPassword: truncatePdfPassword(opts.userPassword),
    ownerPassword: truncatePdfPassword(opts.ownerPassword || opts.userPassword || 'zeropdf-owner'),
    keyLength: 256,
    permissions: {
      print: opts.allowPrinting === false ? 'none' : 'full',
      modify: opts.allowModifying ? 'all' : opts.allowAnnotating ? 'annotate' : 'none',
      extract: opts.allowCopying !== false,
    },
  });
}

/**
 * Structural rewrite for repair: qpdf rebuilds the xref/object tree
 * without touching page content. Returns null when qpdf cannot read the
 * file either (caller falls back to raster reconstruction).
 */
export async function qpdfRewrite(bytes: Uint8Array): Promise<Uint8Array | null> {
  try {
    const pdf = await loadToolkit();
    return await pdf.repair(bytes);
  } catch {
    return null;
  }
}

/**
 * Lossless structural compression via qpdf: recompress streams at zlib
 * level 9 and pack objects into object streams. Image data is never
 * resampled, text/vectors untouched. Returns null when the engine cannot
 * load or the result is not smaller (caller keeps its own candidate).
 */
export async function compressPdfLossless(bytes: Uint8Array): Promise<Uint8Array | null> {
  try {
    const pdf = await loadToolkit();
    const out = await pdf.compress(bytes, { compressionLevel: 9, objectStreams: true });
    return out.byteLength < bytes.byteLength ? out : null;
  } catch {
    return null;
  }
}

/** True when the file carries an /Encrypt dictionary (password or
 *  restrictions). Scans the trailer region first, then the whole file.
 *  Synchronous pre-check so unencrypted files never load the engine. */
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
