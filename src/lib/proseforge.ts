// ProseForge engine (user's own proseforge.pages.dev, same Cloudflare
// account): deterministic Rust→WASM text humanizer, vendored under
// public/vendor/proseforge/ (engine.js + engine_bg.wasm 928 KB, lazy).
// Same logic as the source app: humanize / checker / similarity / code /
// citations JSON calls, plus in-place DOCX/XLSX/ZIP editing with C2PA
// and author-metadata scrubbing. Zero API calls, everything local.

const ENGINE_JS = '/vendor/proseforge/engine.js?v=v3';
const ENGINE_WASM = '/vendor/proseforge/engine_bg.wasm?v=v3';

export interface ProseForgeEngine {
  humanize_json(input: string): string;
  checker_json(input: string): string;
  similarity_json(input: string): string;
  code_json(input: string): string;
  citations_json(input: string): string;
  insert_citations_json(input: string): string;
  taxonomy_json(): string;
  version(): string;
}

let enginePromise: Promise<ProseForgeEngine> | null = null;

export function loadProseForge(): Promise<ProseForgeEngine> {
  if (enginePromise) return enginePromise;
  enginePromise = (async () => {
    const attempt = async (bust: boolean) => {
      const q = bust ? `&r=${Date.now()}` : '';
      // @vite-ignore — runtime vendored module, deliberately not bundled.
      const mod = await import(/* @vite-ignore */ ENGINE_JS + q);
      await mod.default(ENGINE_WASM + q);
      return mod as ProseForgeEngine;
    };
    try {
      return await attempt(false);
    } catch {
      return attempt(true); // cache-skew retry, same as source app
    }
  })().catch((e) => {
    enginePromise = null;
    throw new Error(`Humanizer engine failed to load: ${(e as Error)?.message || e}`);
  });
  return enginePromise;
}

export async function pfHumanize(text: string, options: Record<string, unknown>): Promise<any> {
  const e = await loadProseForge();
  return JSON.parse(e.humanize_json(JSON.stringify({ text, options })));
}
export async function pfCheck(text: string): Promise<any> {
  const e = await loadProseForge();
  return JSON.parse(e.checker_json(JSON.stringify({ text })));
}
export async function pfSimilarity(a: string, b: string): Promise<any> {
  const e = await loadProseForge();
  return JSON.parse(e.similarity_json(JSON.stringify({ a, b })));
}
export async function pfCode(code: string, language: string, persona: string, docstringToComment: boolean): Promise<any> {
  const e = await loadProseForge();
  return JSON.parse(e.code_json(JSON.stringify({ code, language, persona, docstring_to_comment: docstringToComment })));
}
export async function pfCitations(keys: string[], custom: unknown[]): Promise<any> {
  const e = await loadProseForge();
  return JSON.parse(e.citations_json(JSON.stringify({ keys, custom })));
}
export async function pfInsertCitations(text: string, keys: string[], custom: unknown[], style: string): Promise<any> {
  const e = await loadProseForge();
  return JSON.parse(e.insert_citations_json(JSON.stringify({ text, keys, custom, style })));
}
export async function pfTaxonomy(): Promise<any[]> {
  const e = await loadProseForge();
  return JSON.parse(e.taxonomy_json());
}

/* ---- ZIP + OOXML in-place editing (ported from ProseForge app.js) ---- */
const CRC_TABLE = (() => { const t: number[] = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(bytes: Uint8Array): number { let c = 0xffffffff; for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate-raw');
  return new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(ds)).arrayBuffer());
}
interface ZipEntry { name: string; data: Uint8Array }
async function unzipAll(buf: ArrayBuffer): Promise<ZipEntry[]> {
  const dv = new DataView(buf); const bytes = new Uint8Array(buf);
  let eocd = -1; for (let i = bytes.length - 22; i >= 0; i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error('Not a ZIP archive');
  const count = dv.getUint16(eocd + 10, true); let off = dv.getUint32(eocd + 16, true);
  const entries: ZipEntry[] = [];
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(off, true) !== 0x02014b50) break;
    const method = dv.getUint16(off + 10, true); const csize = dv.getUint32(off + 20, true);
    const nlen = dv.getUint16(off + 28, true), elen = dv.getUint16(off + 30, true), clen = dv.getUint16(off + 32, true);
    const lho = dv.getUint32(off + 42, true);
    const name = new TextDecoder().decode(bytes.slice(off + 46, off + 46 + nlen));
    const lnlen = dv.getUint16(lho + 26, true), lelen = dv.getUint16(lho + 28, true);
    const dataStart = lho + 30 + lnlen + lelen;
    const raw = bytes.slice(dataStart, dataStart + csize);
    let data: Uint8Array; if (method === 0) data = raw; else if (method === 8) data = await inflateRaw(raw); else throw new Error('Unsupported ZIP method ' + method);
    entries.push({ name, data });
    off += 46 + nlen + elen + clen;
  }
  return entries;
}
function zipStore(entries: ZipEntry[]): Blob {
  const enc = new TextEncoder(); const chunks: Uint8Array[] = []; const central: Uint8Array[] = []; let offset = 0;
  for (const e of entries) {
    const name = enc.encode(e.name); const crc = crc32(e.data); const size = e.data.length;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint32(14, crc, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true); lh.setUint16(26, name.length, true);
    chunks.push(new Uint8Array(lh.buffer), name, e.data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint32(16, crc, true); ch.setUint32(20, size, true); ch.setUint32(24, size, true); ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), name);
    offset += 30 + name.length + size;
  }
  const cdSize = central.reduce((a, c) => a + c.length, 0);
  const eo = new DataView(new ArrayBuffer(22));
  eo.setUint32(0, 0x06054b50, true); eo.setUint16(8, entries.length, true); eo.setUint16(10, entries.length, true); eo.setUint32(12, cdSize, true); eo.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(eo.buffer)] as BlobPart[], { type: 'application/zip' });
}
async function deflateRawBytes(bytes: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream('deflate-raw');
  return new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(cs)).arrayBuffer());
}
async function zipCompress(entries: ZipEntry[]): Promise<Blob> {
  if (typeof CompressionStream === 'undefined') return zipStore(entries);
  try {
    const enc = new TextEncoder(); const chunks: Uint8Array[] = []; const central: Uint8Array[] = []; let offset = 0;
    for (const e of entries) {
      const name = enc.encode(e.name); const crc = crc32(e.data);
      const raw = await deflateRawBytes(e.data);
      const useDeflate = raw.length < e.data.length;
      const data = useDeflate ? raw : e.data; const method = useDeflate ? 8 : 0;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(8, method, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, e.data.length, true); lh.setUint16(26, name.length, true);
      chunks.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(10, method, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, e.data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    }
    const cdSize = central.reduce((a, c) => a + c.length, 0);
    const eo = new DataView(new ArrayBuffer(22));
    eo.setUint32(0, 0x06054b50, true); eo.setUint16(8, entries.length, true); eo.setUint16(10, entries.length, true); eo.setUint32(12, cdSize, true); eo.setUint32(16, offset, true);
    return new Blob([...chunks, ...central, new Uint8Array(eo.buffer)] as BlobPart[], { type: 'application/zip' });
  } catch { return zipStore(entries); }
}
const dec = new TextDecoder(), encT = new TextEncoder();
function decodeXmlEntities(s: string): string {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, '&');
}
function escapeXmlText(s: string): string { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function scrubCoreXml(xml: string): string {
  return xml.replace(/<(dc:creator|cp:lastModifiedBy|Application|AppVersion|Company)(\s[^>]*)?>[\s\S]*?<\/\1>/g,
    (m, tag, attrs) => `<${tag}${attrs || ''}></${tag}>`);
}
type TextFn = (text: string) => Promise<string>;
async function humanizeContainerXml(xml: string, fn: TextFn, containerRe: RegExp, runRe: RegExp, runTag: string): Promise<string> {
  let out = ''; let last = 0; let m: RegExpExecArray | null;
  containerRe.lastIndex = 0;
  while ((m = containerRe.exec(xml))) {
    out += xml.slice(last, m.index);
    const inner = m[2]; const runs: RegExpExecArray[] = []; let rm: RegExpExecArray | null;
    runRe.lastIndex = 0;
    while ((rm = runRe.exec(inner))) runs.push(rm);
    if (!runs.length) { out += m[0]; last = m.index + m[0].length; continue; }
    const texts = runs.map((r) => decodeXmlEntities(r[2]));
    const joined = texts.join('');
    if (!joined.trim()) { out += m[0]; last = m.index + m[0].length; continue; }
    const done = await fn(joined);
    const total = texts.reduce((a, t) => a + t.length, 0);
    const slices: string[] = []; let acc = 0; let cum = 0;
    runs.forEach((r, idx) => {
      cum += texts[idx].length;
      if (idx === runs.length - 1) { slices.push(done.slice(acc)); return; }
      let end = Math.round((cum / Math.max(1, total)) * done.length);
      end = Math.max(acc, Math.min(done.length, end));
      if (end > acc && end < done.length) {
        const sp = done.lastIndexOf(' ', end);
        if (sp > acc) end = sp + 1;
      }
      slices.push(done.slice(acc, end)); acc = end;
    });
    runs.forEach((r, idx) => {
      if (texts[idx].length && !slices[idx].length) {
        let li = 0; for (let k = 1; k < slices.length; k++) if (slices[k].length > slices[li].length) li = k;
        if (slices[li].length > 1) { slices[idx] = slices[li].slice(-1); slices[li] = slices[li].slice(0, -1); }
      }
    });
    let rebuilt = ''; let rlast = 0;
    runs.forEach((r, idx) => {
      rebuilt += inner.slice(rlast, r.index);
      let attrs = r[1] || '';
      const val = escapeXmlText(slices[idx]);
      if ((slices[idx].startsWith(' ') || slices[idx].endsWith(' ')) && !/xml:space/.test(attrs)) attrs += ' xml:space="preserve"';
      rebuilt += `<${runTag}${attrs}>${val}</${runTag}>`;
      rlast = r.index + r[0].length;
    });
    rebuilt += inner.slice(rlast);
    out += m[1] + rebuilt + m[3];
    last = m.index + m[0].length;
  }
  out += xml.slice(last);
  return out;
}
const DOCX_PART_RE = /^word\/(document|footnotes|endnotes|comments)\.xml$|^word\/(header|footer)\d*\.xml$/;
export async function pfProcessDocx(buf: ArrayBuffer, fn: TextFn): Promise<Blob> {
  const entries = await unzipAll(buf);
  const out: ZipEntry[] = [];
  for (const e of entries) {
    if (/c2pa/i.test(e.name)) continue;
    if (DOCX_PART_RE.test(e.name)) {
      out.push({ name: e.name, data: encT.encode(await humanizeContainerXml(dec.decode(e.data), fn,
        /(<w:p(?:\s[^>]*)?>)([\s\S]*?)(<\/w:p>)/g, /<w:t(\s[^>]*)?>([\s\S]*?)<\/w:t>/g, 'w:t')) });
    } else if (e.name.startsWith('docProps/')) {
      out.push({ name: e.name, data: encT.encode(scrubCoreXml(dec.decode(e.data))) });
    } else out.push(e);
  }
  return zipCompress(out);
}
export async function pfProcessXlsx(buf: ArrayBuffer, fn: TextFn): Promise<Blob> {
  const entries = await unzipAll(buf); const out: ZipEntry[] = [];
  for (const e of entries) {
    if (/c2pa/i.test(e.name)) continue;
    if (e.name === 'xl/sharedStrings.xml') out.push({ name: e.name, data: encT.encode(await humanizeContainerXml(dec.decode(e.data), fn,
      /(<si(?:\s[^>]*)?>)([\s\S]*?)(<\/si>)/g, /<t(\s[^>]*)?>([\s\S]*?)<\/t>/g, 't')) });
    else if (/^xl\/worksheets\/[^/]+\.xml$/.test(e.name)) out.push({ name: e.name, data: encT.encode(await humanizeContainerXml(dec.decode(e.data), fn,
      /(<is(?:\s[^>]*)?>)([\s\S]*?)(<\/is>)/g, /<t(\s[^>]*)?>([\s\S]*?)<\/t>/g, 't')) });
    else if (e.name.startsWith('docProps/')) out.push({ name: e.name, data: encT.encode(scrubCoreXml(dec.decode(e.data))) });
    else out.push(e);
  }
  return zipCompress(out);
}
export async function pfExtractDocxText(buf: ArrayBuffer): Promise<string> {
  const entries = await unzipAll(buf);
  const doc = entries.find((e) => e.name === 'word/document.xml');
  if (!doc) return '';
  const xml = dec.decode(doc.data);
  const paras = [...xml.matchAll(/<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g)];
  if (!paras.length) return [...xml.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((m) => decodeXmlEntities(m[1])).join(' ');
  return paras.map((p) => [...p[1].matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((m) => decodeXmlEntities(m[1])).join('')).join('\n');
}
export const PF_CODE_EXT: Record<string, string> = { py: 'Python', c: 'C', cpp: 'C++', java: 'Java', cs: 'C#', js: 'JavaScript', ts: 'TypeScript', go: 'Go', rs: 'Rust', sql: 'SQL', sh: 'Bash', html: 'HTML', css: 'CSS' };
export async function pfProcessZip(buf: ArrayBuffer, fn: TextFn, codeFn: (code: string, lang: string) => Promise<string>): Promise<Blob> {
  const entries = await unzipAll(buf); const out: ZipEntry[] = [];
  for (const e of entries) {
    if (/c2pa/i.test(e.name) || e.name.endsWith('/')) { if (!/c2pa/i.test(e.name)) out.push(e); continue; }
    const ext = (e.name.split('.').pop() || '').toLowerCase();
    try {
      if (ext === 'docx') { const b = await pfProcessDocx(e.data.slice().buffer as ArrayBuffer, fn); out.push({ name: e.name, data: new Uint8Array(await b.arrayBuffer()) }); continue; }
      if (ext === 'xlsx') { const b = await pfProcessXlsx(e.data.slice().buffer as ArrayBuffer, fn); out.push({ name: e.name, data: new Uint8Array(await b.arrayBuffer()) }); continue; }
      if (PF_CODE_EXT[ext]) { out.push({ name: e.name, data: encT.encode(await codeFn(dec.decode(e.data), PF_CODE_EXT[ext])) }); continue; }
      if (['txt', 'md', 'tex', 'csv'].includes(ext)) { out.push({ name: e.name, data: encT.encode(await fn(dec.decode(e.data))) }); continue; }
    } catch { /* keep original entry */ }
    out.push(e);
  }
  return zipCompress(out);
}
