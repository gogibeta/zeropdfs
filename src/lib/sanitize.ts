/** Security-hardened helpers (zero eval, strict XSS/path-traversal protection) */

import { playBlip } from './settings';

const WIN_RESERVED_RE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;

export function sanitizeFilename(name: string, fallback = 'output'): string {
  const cleaned = (name || fallback)
    .replace(/[\\/:*?"<>|\x00-\x1F\x7F]/g, '_')
    .replace(/\.\.+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .trim();
  const safe = cleaned && WIN_RESERVED_RE.test(cleaned) ? `_${cleaned}` : cleaned;
  return safe.slice(0, 180) || fallback;
}

export function stripExt(name: string): string {
  return sanitizeFilename(name).replace(/\.[^.]+$/, '') || 'file';
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Strict URL allowlist resisting browser normalization (/\evil, \\evil, control chars, malformed data URIs). */
export function isSafeHtmlUrl(raw: string): boolean {
  const aval = (raw || '').trim();
  if (!aval || /[\x00-\x1F\x7F]/.test(aval)) return false;
  if (aval.startsWith('#')) return true;
  if (aval.startsWith('/')) {
    if (aval.startsWith('//') || aval.startsWith('/\\') || aval.includes('\\')) return false;
    return true;
  }
  if (/^data:/i.test(aval)) {
    return /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(aval);
  }
  try {
    const parsed = new URL(aval);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

/** DOMParser-based allowlist HTML sanitizer (blocks scripts, event handlers, javascript: URIs, iframes, objects) */
export function sanitizeHtml(unsafeHtml: string): string {
  const doc = new DOMParser().parseFromString(unsafeHtml, 'text/html');
  const blockedTags = new Set(['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'meta', 'link', 'base', 'svg', 'math']);
  const walk = (node: Element) => {
    const children = Array.from(node.children);
    for (const child of children) {
      const tag = child.tagName.toLowerCase();
      if (blockedTags.has(tag)) {
        child.remove();
        continue;
      }
      for (const attr of Array.from(child.attributes)) {
        const aname = attr.name.toLowerCase();
        const aval = attr.value.trim();
        if (aname.startsWith('on') || aname === 'srcdoc' || aname === 'formaction' || aname === 'style' || aname === 'srcset') {
          child.removeAttribute(attr.name);
        } else if (aname === 'href' || aname === 'src' || aname === 'xlink:href' || aname === 'poster' || aname === 'background' || aname === 'action') {
          if (!isSafeHtmlUrl(aval)) child.removeAttribute(attr.name);
        }
      }
      if (tag === 'a') {
        child.setAttribute('rel', 'noopener noreferrer');
      }
      walk(child);
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}

export function csvCellSafe(val: string, neutralizeFormulas = true): string {
  let s = String(val ?? '');
  if (neutralizeFormulas && /^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
  if (/[",\r\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Download-ready broadcast (fix for the missing-download bug).
 * Browsers often drop programmatic anchor-click downloads that fire from
 * inside an async job after awaits (no user gesture left), so an auto-download
 * alone is not reliable. Every download therefore ALSO announces itself here:
 * the global DownloadBar (mounted once in BaseLayout) listens and renders a
 * real Download button the user can click — a genuine gesture — plus the
 * stored blob stays available for a re-download. Tools that render their own
 * inline Download button use the same stored blob.
 */
export type DownloadReadyDetail = { blob: Blob; filename: string };

let lastDownload: DownloadReadyDetail | null = null;
const downloadListeners = new Set<(d: DownloadReadyDetail | null) => void>();

export function getLastDownload(): DownloadReadyDetail | null {
  return lastDownload;
}

export function onDownloadChange(cb: (d: DownloadReadyDetail | null) => void): () => void {
  downloadListeners.add(cb);
  return () => { downloadListeners.delete(cb); };
}

export function onDownloadReady(cb: (d: DownloadReadyDetail) => void): () => void {
  return onDownloadChange((detail) => { if (detail) cb(detail); });
}

function notifyDownloadListeners(): void {
  downloadListeners.forEach((cb) => {
    try {
      cb(lastDownload);
    } catch {
      /* one bad listener must not break the download */
    }
  });
}

function publishDownload(blob: Blob, filename: string): DownloadReadyDetail {
  const detail = { blob, filename };
  lastDownload = detail;
  // Confirmation sound (only when the user turned sounds on in /settings).
  playBlip();
  try {
    window.dispatchEvent(new CustomEvent('zeropdf-download-ready', { detail }));
  } catch {
    /* non-DOM environment: listeners below still fire */
  }
  notifyDownloadListeners();
  return detail;
}

export function announceDownload(blob: Blob, filename: string): void {
  publishDownload(blob, filename);
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1500);
}

function saveAndPublishDownload(blob: Blob, filename: string): DownloadReadyDetail {
  const safeName = sanitizeFilename(filename);
  saveBlob(blob, safeName);
  return publishDownload(blob, safeName);
}

export function downloadBlob(blob: Blob, filename: string): void {
  saveAndPublishDownload(blob, filename);
}

// The callback can retire this publication only, never a later download.
export function downloadBlobWithRevocation(blob: Blob, filename: string): () => void {
  const detail = saveAndPublishDownload(blob, filename);
  return () => {
    if (lastDownload !== detail) return;
    lastDownload = null;
    notifyDownloadListeners();
  };
}

// The global button may still be in the DOM for a turn after a result was
// retired. Do not download stale bytes or turn a retry into a new publication.
export function redownloadIfCurrent(detail: DownloadReadyDetail): void {
  if (lastDownload !== detail) return;
  saveBlob(detail.blob, sanitizeFilename(detail.filename));
  playBlip();
}

export function downloadBytes(bytes: Uint8Array, filename: string, mime = 'application/pdf'): void {
  const exact = bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
    ? (bytes.buffer as ArrayBuffer)
    : bytes.slice().buffer;
  downloadBlob(new Blob([exact], { type: mime }), filename);
}

export function parsePageRange(input: string, maxPages: number): number[] {
  if (!Number.isSafeInteger(maxPages) || maxPages < 1) {
    throw new Error('Document has no readable pages.');
  }
  const trimmed = (input || '').trim();
  if (!trimmed) throw new Error('Enter a page number or range (for example, 1-3, 5).');
  const out = new Set<number>();
  const parts = trimmed.split(',');
  for (const rawPart of parts) {
    const p = rawPart.trim();
    if (!p) throw new Error('Empty page range segment.');
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(p);
    if (rangeMatch) {
      const a = Number(rangeMatch[1]);
      const b = Number(rangeMatch[2]);
      if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 1 || b < 1 || a > maxPages || b > maxPages || a > b) {
        throw new Error(`Invalid page range "${p}" (valid pages: 1-${maxPages}).`);
      }
      for (let i = a; i <= b; i++) out.add(i);
    } else if (/^\d+$/.test(p)) {
      const n = Number(p);
      if (!Number.isSafeInteger(n) || n < 1 || n > maxPages) {
        throw new Error(`Page "${p}" is out of range (valid pages: 1-${maxPages}).`);
      }
      out.add(n);
    } else {
      throw new Error(`Invalid page range token "${p}". Use numbers or ascending ranges like 1-3, 5.`);
    }
  }
  return Array.from(out).sort((a, b) => a - b);
}
