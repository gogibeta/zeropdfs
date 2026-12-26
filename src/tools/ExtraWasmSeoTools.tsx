import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb, PageSizes } from 'pdf-lib';
import React, { useState, useRef, useLayoutEffect } from 'react';
import QRCode from 'qrcode';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import { extractAllPagesText, loadPdfJs } from '../lib/pdfEngine';
import { shaHex, inspectPemCertificate } from '../lib/cryptoEngine';
import { processImageCanvas, parseExif } from '../lib/imageEngine';
import { audioBufferToWav } from '../lib/dataDevEngine';
import { downloadBlob, downloadBlobWithRevocation, formatBytes, stripExt } from '../lib/sanitize';
import { parseYamlSubset, toYaml } from '../lib/yamlMini';
import { CaptionOverlay, CaptionControls, burnCaptionIntoBlob, defaultCaption, type CaptionState } from '../components/CaptionOverlay';
import {
  formatGraphql, inspectOpenApi, jsonToXml, xmlToJson,
  cronExplain, cronNextRuns, parseCsv, rowsToCsv, emailSignatureHtml,
} from '../lib/devEngine2';

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function toBase58(bytes: Uint8Array): string {
  let num = 0n;
  for (const b of bytes) num = num * 256n + BigInt(b);
  let out = '';
  while (num > 0n) { out = B58[Number(num % 58n)] + out; num /= 58n; }
  for (const b of bytes) { if (b === 0) out = '1' + out; else break; }
  return out || '1';
}

function fromBase58(str: string): Uint8Array {
  let num = 0n;
  for (const ch of str) {
    const idx = B58.indexOf(ch);
    if (idx < 0) throw new Error(`Invalid Base58 character: "${ch}"`);
    num = num * 58n + BigInt(idx);
  }
  const bytes: number[] = [];
  while (num > 0n) { bytes.unshift(Number(num % 256n)); num /= 256n; }
  let leading = 0;
  for (const ch of str) { if (ch === '1') leading++; else break; }
  return new Uint8Array([...new Array(leading).fill(0), ...bytes]);
}

/** Minimal safe markdown renderer for slide previews: headings, bold,
 * italic, inline code, links, bullet/numbered lists, hr. Escapes HTML first. */
function renderMiniMd(src: string): string {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const safeLinkHref = (rawUrl: string): string => {
    const trimmed = rawUrl.trim();
    if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return '#';
    if (/^#[A-Za-z0-9._:-]+$/.test(trimmed)) return trimmed;
    if (/^mailto:[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/i.test(trimmed)) return trimmed;
    try {
      const u = new URL(trimmed);
      if ((u.protocol === 'https:' || u.protocol === 'http:') && !u.username && !u.password) return u.href;
    } catch { /* fall through to safe anchor */ }
    return '#';
  };
  const inline = (text: string, allowLinks = true): string => {
    let out = '';
    let i = 0;
    const n = text.length;
    while (i < n) {
      // 1. Inline code span — literal escaped text, never linkified or formatted.
      if (text[i] === '`') {
        const end = text.indexOf('`', i + 1);
        if (end !== -1 && end > i + 1) {
          out += `<code class="bg-white/10 rounded px-1">${esc(text.slice(i + 1, end))}</code>`;
          i = end + 1;
          continue;
        }
      }
      // 2. Link token [label](url) — raw URL validated & escaped BEFORE any formatting touches label.
      if (allowLinks && text[i] === '[') {
        const closeBracket = text.indexOf(']', i + 1);
        if (closeBracket !== -1 && text[closeBracket + 1] === '(') {
          const closeParen = text.indexOf(')', closeBracket + 2);
          if (closeParen !== -1) {
            const label = text.slice(i + 1, closeBracket);
            const rawUrl = text.slice(closeBracket + 2, closeParen);
            if (!/[\r\n]/.test(label) && !/[\r\n]/.test(rawUrl)) {
              const href = safeLinkHref(rawUrl);
              const labelHtml = inline(label, false);
              out += `<a href="${esc(href)}" class="underline text-sky-300" target="_blank" rel="noopener noreferrer">${labelHtml}</a>`;
              i = closeParen + 1;
              continue;
            }
          }
        }
      }
      // 3. Strong **...**
      if (text[i] === '*' && text[i + 1] === '*') {
        const end = text.indexOf('**', i + 2);
        if (end !== -1 && end > i + 2) {
          out += `<strong>${inline(text.slice(i + 2, end), allowLinks)}</strong>`;
          i = end + 2;
          continue;
        }
      }
      // 4. Emphasis *...*
      if (text[i] === '*') {
        const end = text.indexOf('*', i + 1);
        if (end !== -1 && end > i + 1) {
          out += `<em>${inline(text.slice(i + 1, end), allowLinks)}</em>`;
          i = end + 1;
          continue;
        }
      }
      out += esc(text[i]);
      i++;
    }
    return out;
  };
  const lines = src.split(/\r?\n/);
  const out: string[] = [];
  let list: 'ul' | 'ol' | null = null;
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const line of lines) {
    const mH = line.match(/^(#{1,3})\s+(.*)$/);
    const mUl = line.match(/^[-*]\s+(.*)$/);
    const mOl = line.match(/^\d+[.)]\s+(.*)$/);
    if (mH) {
      closeList();
      const lvl = mH[1].length;
      out.push(`<h${lvl} class="${lvl === 1 ? 'text-3xl font-extrabold' : lvl === 2 ? 'text-2xl font-bold' : 'text-xl font-semibold'} mb-2">${inline(mH[2])}</h${lvl}>`);
    } else if (/^---+$/.test(line.trim())) {
      closeList(); out.push('<hr class="my-3 border-neutral-700" />');
    } else if (mUl) {
      if (list !== 'ul') { closeList(); out.push('<ul class="list-disc pl-5 space-y-1">'); list = 'ul'; }
      out.push(`<li>${inline(mUl[1])}</li>`);
    } else if (mOl) {
      if (list !== 'ol') { closeList(); out.push('<ol class="list-decimal pl-5 space-y-1">'); list = 'ol'; }
      out.push(`<li>${inline(mOl[1])}</li>`);
    } else if (!line.trim()) {
      closeList();
    } else {
      closeList();
      out.push(`<p class="mb-2 leading-relaxed">${inline(line)}</p>`);
    }
  }
  closeList();
  return out.join('\n');
}

function luhnValid(num: string): boolean {
  const digits = num.replace(/\D/g, '');
  if (digits.length < 12) return false;
  let sum = 0, alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return sum % 10 === 0;
}

/** RFC 3492 Punycode (batch 31 — the converter used to echo its input).
 *  Written from the RFC pseudocode; verified against Node's punycode
 *  module with münchen.de → xn--mnchen-3ya.de and bücher.de → xn--bcher-kva.de. */
const PUNY_BASE = 36, PUNY_TMIN = 1, PUNY_TMAX = 26, PUNY_SKEW = 38, PUNY_DAMP = 700, PUNY_BIAS = 72, PUNY_N = 128;
function punyAdapt(delta: number, numPoints: number, first: boolean): number {
  delta = first ? Math.floor(delta / PUNY_DAMP) : delta >> 1;
  delta += Math.floor(delta / numPoints);
  let k = 0;
  while (delta > ((PUNY_BASE - PUNY_TMIN) * PUNY_TMAX) / 2) { delta = Math.floor(delta / (PUNY_BASE - PUNY_TMIN)); k += PUNY_BASE; }
  return k + Math.floor(((PUNY_BASE - PUNY_TMIN + 1) * delta) / (delta + PUNY_SKEW));
}
function punyEncodeDigit(d: number): string {
  return String.fromCharCode(d + 22 + 75 * (d < 26 ? 1 : 0));
}
function punyDecodeDigit(cp: number): number {
  if (cp >= 48 && cp <= 57) return cp - 22;
  if (cp >= 65 && cp <= 90) return cp - 65;
  if (cp >= 97 && cp <= 122) return cp - 97;
  return PUNY_BASE;
}
function punycodeEncodeLabel(label: string): string {
  const input = Array.from(label, (ch) => ch.codePointAt(0)!);
  if (input.every((cp) => cp < 128)) return label;
  let n = PUNY_N, delta = 0, bias = PUNY_BIAS;
  let output = '';
  const basic = input.filter((cp) => cp < 128);
  let h = basic.length;
  const b = h;
  if (b > 0) output = basic.map((cp) => String.fromCodePoint(cp)).join('') + '-';
  while (h < input.length) {
    let m = Infinity;
    for (const cp of input) if (cp >= n && cp < m) m = cp;
    delta += (m - n) * (h + 1);
    n = m;
    for (const cp of input) {
      if (cp < n) delta++;
      if (cp === n) {
        let q = delta;
        for (let k = PUNY_BASE; ; k += PUNY_BASE) {
          const t = k <= bias ? PUNY_TMIN : k >= bias + PUNY_TMAX ? PUNY_TMAX : k - bias;
          if (q < t) break;
          output += punyEncodeDigit(t + ((q - t) % (PUNY_BASE - t)));
          q = Math.floor((q - t) / (PUNY_BASE - t));
        }
        output += punyEncodeDigit(q);
        bias = punyAdapt(delta, h + 1, h === b);
        delta = 0;
        h++;
      }
    }
    delta++;
    n++;
  }
  return output;
}
function punycodeDecodeLabel(label: string): string {
  const input = label;
  let n = PUNY_N, i = 0, bias = PUNY_BIAS;
  const output: number[] = [];
  const b = input.lastIndexOf('-');
  const basic = b < 0 ? '' : input.slice(0, b);
  for (const ch of basic) {
    const cp = ch.codePointAt(0)!;
    if (cp >= 128) throw new Error(`Invalid Punycode label "${label}" — non-ASCII in the basic part.`);
    output.push(cp);
  }
  let idx = b > 0 ? b + 1 : 0;
  while (idx < input.length) {
    const oldi = i;
    let w = 1;
    for (let k = PUNY_BASE; ; k += PUNY_BASE) {
      if (idx >= input.length) throw new Error(`Invalid Punycode label "${label}" — truncated input.`);
      const digit = punyDecodeDigit(input.charCodeAt(idx++));
      if (digit >= PUNY_BASE) throw new Error(`Invalid Punycode label "${label}" — invalid character.`);
      i += digit * w;
      const t = k <= bias ? PUNY_TMIN : k >= bias + PUNY_TMAX ? PUNY_TMAX : k - bias;
      if (digit < t) break;
      w *= PUNY_BASE - t;
    }
    const outLen = output.length + 1;
    bias = punyAdapt(i - oldi, outLen, oldi === 0);
    n += Math.floor(i / outLen);
    i %= outLen;
    output.splice(i, 0, n);
    i++;
  }
  return String.fromCodePoint(...output);
}
function domainToAscii(domain: string): string {
  return domain.split('.').map((label) => /[^\x00-\x7F]/.test(label) ? 'xn--' + punycodeEncodeLabel(label.toLowerCase()) : label).join('.');
}
function domainToUnicode(domain: string): string {
  return domain.split('.').map((label) => label.toLowerCase().startsWith('xn--') ? punycodeDecodeLabel(label.slice(4).toLowerCase()) : label).join('.');
}

export default function ExtraWasmSeoTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const [files, setFiles] = useState<File[]>([]);
  const [input, setInput] = useState(
    s === 'mermaid-diagram-editor' ? 'graph TD\n  A[Upload File] --> B[Browser WASM]\n  B --> C[Instant Download]'
    : s === 'json-to-yaml' || s === 'json-to-xml' ? '{"site":"ZeroPDF","tools":667,"fast":true}'
    : s === 'yaml-to-json' ? 'site: ZeroPDF\ntools: 667\nfast: true'
    : s === 'toml-to-json' ? 'name = "zeropdf"\ntools = 667\nedge = true'
    : s === 'xml-to-json' ? '<app><name>ZeroPDF</name><tools>667</tools></app>'
    : s === 'subnet-cidr-visualizer' ? '192.168.10.0/24'
    : s === 'cron-next-runs' ? '*/15 * * * *'
    : s === 'sitemap-xml-generator' ? 'https://zeropdf.cv/\nhttps://zeropdf.cv/merge-pdf\nhttps://zeropdf.cv/compress-pdf'
    : s === 'markdown-slide-deck' ? '# Slide 1: ZeroPDF\n667+ Tools in Your Browser\n---\n# Slide 2: Zero Server\nCloudflare Pages Unlimited Bandwidth\n---\n# Slide 3: Privacy First\nFiles Never Leave Your Device'
    : s === 'csv-sql-filter' ? 'name,category,size_kb\nreport.pdf,pdf,420\nphoto.webp,image,85\ninvoice.pdf,pdf,120'
    : s === 'punycode-converter' ? 'münchen.de'
    : 'ZeroPDF local tool input'
  );
  const [secret, setSecret] = useState('super-secret-key-2026');
  const [hex, setHex] = useState('#4f46e5');
  const [title, setTitle] = useState('ZeroPDF — 667+ Free Browser PDF & Dev Tools');
  const [desc, setDesc] = useState('Merge, compress, OCR, convert PDFs, edit images, and format JSON 100% locally in your browser with zero upload and zero watermark.');
  const [urlVal, setUrlVal] = useState('https://zeropdf.cv');
  const [upiId, setUpiId] = useState('merchant@upi');
  const [upiName, setUpiName] = useState('ZeroPDF Store');
  const [upiAmt, setUpiAmt] = useState('499');
  const [qrImg, setQrImg] = useState('');
  const [bulkTotal, setBulkTotal] = useState(100000);
  const [bulkMaxChunk, setBulkMaxChunk] = useState(2000);
  const [bulkNote, setBulkNote] = useState('Payment');
  const [bulkMode, setBulkMode] = useState<'max-limit' | 'equal'>('max-limit');
  const [bulkQrs, setBulkQrs] = useState<Array<{ idx: number; amount: number; note: string; uri: string; dataUrl: string; paid: boolean }>>([]);
  const [output, setOutput] = useState('');
  const isYamlRoute = s === 'json-to-yaml' || s === 'yaml-to-json';
  const yamlOutputRef = useRef('');
  const yamlResultIdRef = useRef(0);
  const yamlMountedRef = useRef(true);
  const [yamlResultId, setYamlResultId] = useState(0);
  const yamlRevokeDownloadRef = useRef<(() => void) | null>(null);
  const retireYamlOutput = () => {
    const rev = yamlRevokeDownloadRef.current;
    yamlRevokeDownloadRef.current = null;
    rev?.();
    yamlResultIdRef.current += 1;
    yamlOutputRef.current = '';
    setYamlResultId(0);
    setOutput('');
  };
  const commitYamlOutput = (nextOut: string) => {
    const nextId = ++yamlResultIdRef.current;
    yamlOutputRef.current = nextOut;
    setYamlResultId(nextId);
    setOutput(nextOut);
  };
  useLayoutEffect(() => {
    yamlMountedRef.current = true;
    return () => {
      yamlMountedRef.current = false;
      yamlResultIdRef.current += 1;
      yamlOutputRef.current = '';
      const rev = yamlRevokeDownloadRef.current;
      yamlRevokeDownloadRef.current = null;
      rev?.();
    };
  }, []);
  // Batch 33: a binary DER (.der/.cer) upload for pem-cert-inspector —
  // PEM text goes through `input`, raw DER bytes through this state.
  const [pemDer, setPemDer] = useState<Uint8Array | null>(null);
  const [vaultMode, setVaultMode] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [vaultPassphrase, setVaultPassphrase] = useState('');
  const vaultDraft = useRef({ input, passphrase: '', mode: 'encrypt' as 'encrypt' | 'decrypt' });
  const vaultRevision = useRef(0);
  const [vaultResult, setVaultResult] = useState<{ revision: number; text: string } | null>(null);
  const vaultDownload = useRef<(() => void) | null>(null);
  const vaultDownloadEpoch = useRef(0);
  const retireVaultDownload = () => {
    const ticket = ++vaultDownloadEpoch.current;
    const revoke = vaultDownload.current;
    vaultDownload.current = null;
    revoke?.();
    return ticket;
  };
  const retireVault = () => {
    ++vaultRevision.current;
    retireVaultDownload();
    setVaultResult(null);
    setError('');
  };
  useLayoutEffect(() => () => { ++vaultRevision.current; retireVaultDownload(); }, [s]);
  const updateVaultInput = (value: string) => {
    retireVault();
    vaultDraft.current.input = value;
    setInput(value);
  };
  const updateVaultPassphrase = (value: string) => {
    retireVault();
    vaultDraft.current.passphrase = value;
    setVaultPassphrase(value);
  };
  const updateVaultMode = (mode: 'encrypt' | 'decrypt') => {
    if (vaultDraft.current.mode === mode) return;
    retireVault();
    vaultDraft.current.mode = mode;
    setVaultMode(mode);
  };
  const [sigName, setSigName] = useState('Asha Verma');
  const [sigTitle, setSigTitle] = useState('Product Designer');
  const [sigCompany, setSigCompany] = useState('ZeroPDF');
  const [sigEmail, setSigEmail] = useState('asha@example.com');
  const [sigPhone, setSigPhone] = useState('+91 98765 43210');
  const [sigWebsite, setSigWebsite] = useState('https://zeropdf.cv');
  const [slideIdx, setSlideIdx] = useState(0);
  const [b58Mode, setB58Mode] = useState<'encode' | 'decode'>('encode');
  const [punyMode, setPunyMode] = useState<'encode' | 'decode'>('encode');
  // webp-avif-optimizer (batch 31): output format + preview of the result.
  const [optFormat, setOptFormat] = useState<'avif' | 'webp'>('avif');
  const [optUrl, setOptUrl] = useState('');
  const [optName, setOptName] = useState('');

  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // webp-avif-optimizer only. Rendered BEFORE the DropZone: the optimizer
  // runs on drop, so the caption must be set before the file lands.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const [icsSummary, setIcsSummary] = useState('Team meeting');
  const [icsDate, setIcsDate] = useState('2026-12-10');
  const [icsStart, setIcsStart] = useState('10:00');
  const [icsEnd, setIcsEnd] = useState('11:00');
  const [icsLocation, setIcsLocation] = useState('');
  const [katexHtml, setKatexHtml] = useState('');
  const [mermaidSvg, setMermaidSvg] = useState('');
  const [exifTags, setExifTags] = useState<Array<{ label: string; value: string }> | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  // audio-trim-fade controls (the old version exported the full file on upload)
  const [tfDur, setTfDur] = useState(0);
  const [tfStart, setTfStart] = useState(0);
  const [tfEnd, setTfEnd] = useState(0);
  const [tfFadeIn, setTfFadeIn] = useState(0.5);
  const [tfFadeOut, setTfFadeOut] = useState(0.5);
  const { busy: tfBusy, begin: beginTfJob, end: endTfJob } = useBusyJob();
  const tfBufRef = useRef<AudioBuffer | null>(null);

  // PDF-based new tools
  if (['pdf-to-markdown', 'pdf-table-extractor', 'pdf-bookmark-viewer', 'pdf-signature-inspector'].includes(s)) {
    const runPdf = async () => {
      if (!files[0]) return;
      setError('');
      try {
        const bytes = new Uint8Array(await files[0].arrayBuffer());
        if (s === 'pdf-to-markdown') {
          const pages = await extractAllPagesText(bytes);
          setOutput(pages.map((p, i) => `## Page ${i + 1}\n\n${p}`).join('\n\n---\n\n'));
          setStatus(`Extracted Markdown from ${pages.length} page(s).`);
        } else if (s === 'pdf-table-extractor') {
          const pages = await extractAllPagesText(bytes);
          const rows = pages.flatMap((p) => p.split('\n').map((l) => l.split(/\s{2,}|\t/).filter(Boolean)).filter((r) => r.length >= 2));
          setOutput(rows.length ? rows.map((r) => `| ${r.join(' | ')} |`).join('\n') : 'No multi-column table rows detected.');
          setStatus(`Detected ${rows.length} tabular row(s).`);
        } else if (s === 'pdf-bookmark-viewer') {
          const pdf = await loadPdfJs(bytes);
          const outline = await pdf.getOutline();
          setOutput(outline?.length ? JSON.stringify(outline.map((o) => ({ title: o.title })), null, 2) : 'No outline bookmarks present in this PDF.');
        } else {
          const raw = new TextDecoder('latin1').decode(bytes);
          const sigs = (raw.match(/\/Type\s*\/Sig/g) || []).length;
          const byteRanges = (raw.match(/\/ByteRange\s*\[/g) || []).length;
          setOutput(`Signature Dictionaries (/Type /Sig): ${sigs}\nSigned ByteRanges (/ByteRange): ${byteRanges}\nStatus: ${sigs > 0 ? 'Digitally signed PDF structure detected' : 'Unsigned PDF'}`);
        }
      } catch (e) { setError((e as Error).message); }
    };
    return (
      <div className="space-y-4 text-xs">
        <DropZone files={files} onFiles={setFiles} />
        <div className="flex gap-2 items-center">
          <button type="button" disabled={!files[0]} className="btn-primary" onClick={runPdf}>Run {tool.name}</button>
          {output && <button type="button" className="btn-secondary" onClick={() => navigator.clipboard.writeText(output)}>Copy Output</button>}
          {status && <span className="text-emerald-600">{status}</span>}
          {error && <span className="text-red-600">{error}</span>}
        </div>
        {output && <pre className="max-h-96 overflow-auto rounded-xl border p-4 font-mono whitespace-pre-wrap">{output}</pre>}
      </div>
    );
  }

  // Bulk UPI Split QR Generator (splits large amounts into fee-free / limit-compliant chunks)
  if (s === 'bulk-upi-qr') {
    const generateBulk = async () => {
      setError('');
      const total = Math.max(1, Number(bulkTotal) || 0);
      const cap = Math.max(1, Number(bulkMaxChunk) || 2000);
      if (!upiId.includes('@')) { setError('Enter a valid UPI ID (e.g. name@upi or merchant@okaxis).'); return; }
      const count = Math.ceil(total / cap);
      if (count > 200) { setError('Maximum 200 QR splits per batch — increase Max per QR.'); return; }

      const chunks: number[] = [];
      if (bulkMode === 'equal') {
        const baseAmt = Math.floor((total / count) * 100) / 100;
        let rem = Math.round((total - baseAmt * count) * 100) / 100;
        for (let i = 0; i < count; i++) {
          const val = i === count - 1 ? Math.round((baseAmt + rem) * 100) / 100 : baseAmt;
          chunks.push(val);
        }
      } else {
        let left = total;
        while (left > 0.001) {
          const part = Math.min(cap, Math.round(left * 100) / 100);
          chunks.push(part);
          left = Math.round((left - part) * 100) / 100;
        }
      }

      const generated = await Promise.all(
        chunks.map(async (amt, idx) => {
          const note = `${bulkNote || 'Payment'} ${idx + 1}/${chunks.length}`;
          const uri = `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(upiName.trim() || 'Payee')}&am=${amt.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
          const dataUrl = await QRCode.toDataURL(uri, { width: 360, margin: 2 });
          return { idx: idx + 1, amount: amt, note, uri, dataUrl, paid: false };
        })
      );
      setBulkQrs(generated);
      setStatus(`Generated ${generated.length} split UPI QR code(s) totaling ₹${total.toLocaleString('en-IN')}.`);
    };

    const downloadAllZip = async () => {
      const zip = new JSZip();
      for (const q of bulkQrs) {
        const raw = Uint8Array.from(atob(q.dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
        zip.file(`upi_part_${String(q.idx).padStart(2, '0')}_INR_${q.amount}.png`, raw);
      }
      downloadBlob(await zip.generateAsync({ type: 'blob' }), `bulk_upi_${bulkTotal}_split.zip`);
    };

    const downloadQrSheetPdf = async () => {
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const [pw, ph] = PageSizes.A4;
      const cols = 3, rows = 4, perPage = cols * rows;
      const cellW = (pw - 64) / cols;
      const cellH = (ph - 90) / rows;
      for (let i = 0; i < bulkQrs.length; i += perPage) {
        const page = doc.addPage([pw, ph]);
        page.drawText(`Bulk UPI Split Sheet — ${upiName} (${upiId}) — Total INR ${bulkTotal}`, { x: 32, y: ph - 36, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
        for (let j = 0; j < perPage && i + j < bulkQrs.length; j++) {
          const q = bulkQrs[i + j];
          const raw = Uint8Array.from(atob(q.dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
          const img = await doc.embedPng(raw);
          const c = j % cols, r = Math.floor(j / cols);
          const x = 32 + c * cellW + 10;
          const y = ph - 60 - (r + 1) * cellH + 22;
          const sz = Math.min(cellW - 24, cellH - 36);
          page.drawImage(img, { x, y, width: sz, height: sz });
          page.drawText(`#${q.idx}: INR ${q.amount}`, { x: x + 4, y: y - 13, size: 9, font, color: rgb(0.1, 0.1, 0.1) });
        }
      }
      const bytes = await doc.save({ useObjectStreams: true });
      downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }), `bulk_upi_sheet_${bulkTotal}.pdf`);
    };

    const paidTotal = bulkQrs.filter((q) => q.paid).reduce((a, q) => a + q.amount, 0);
    const remTotal = Math.max(0, bulkQrs.reduce((a, q) => a + q.amount, 0) - paidTotal);

    return (
      <div className="space-y-5 text-xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1"><span className="font-semibold">Payee UPI ID</span><input value={upiId} onChange={(e) => setUpiId(e.currentTarget.value)} placeholder="merchant@upi" className="input-field font-mono" /></label>
          <label className="space-y-1"><span className="font-semibold">Payee Name</span><input value={upiName} onChange={(e) => setUpiName(e.currentTarget.value)} placeholder="Payee Name" className="input-field" /></label>
          <label className="space-y-1"><span className="font-semibold">Total Amount (₹ INR)</span><input type="number" min={1} value={bulkTotal} onChange={(e) => setBulkTotal(Number(e.currentTarget.value))} className="input-field font-mono" /></label>
          <label className="space-y-1">
            <span className="font-semibold">Max Amount per QR (₹)</span>
            <input type="number" min={1} value={bulkMaxChunk} onChange={(e) => setBulkMaxChunk(Number(e.currentTarget.value))} className="input-field font-mono" />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Split Strategy</span>
            <select value={bulkMode} onChange={(e) => setBulkMode(e.currentTarget.value as typeof bulkMode)} className="input-field">
              <option value="max-limit">Max Limit Chunks (Fewest QRs)</option>
              <option value="equal">Equal Split Across All QRs</option>
            </select>
          </label>
          <label className="space-y-1"><span className="font-semibold">Note Prefix</span><input value={bulkNote} onChange={(e) => setBulkNote(e.currentTarget.value)} placeholder="Installment" className="input-field" /></label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-neutral-500">Quick per-QR caps:</span>
          {[2000, 5000, 10000, 20000, 50000].map((v) => (
            <button key={v} type="button" onClick={() => setBulkMaxChunk(v)} className={`rounded-full border px-2.5 py-1 text-[11px] font-mono ${bulkMaxChunk === v ? 'bg-indigo-600 text-white border-indigo-600' : 'border-neutral-300 dark:border-neutral-700'}`}>
              ₹{v.toLocaleString('en-IN')}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" className="btn-primary" onClick={generateBulk}>Generate Split UPI QRs</button>
          {bulkQrs.length > 0 && <button type="button" className="btn-secondary" onClick={downloadAllZip}>Download All as ZIP ({bulkQrs.length})</button>}
          {bulkQrs.length > 0 && <button type="button" className="btn-secondary" onClick={downloadQrSheetPdf}>Export Printable PDF Sheet</button>}
          {status && <span className="text-emerald-600 font-medium">{status}</span>}
          {error && <span className="text-red-600 font-medium">{error}</span>}
        </div>

        {bulkQrs.length > 0 && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 p-3.5 font-mono">
              <span>Total QRs: <strong>{bulkQrs.length}</strong></span>
              <span className="text-emerald-600">Paid: <strong>₹{paidTotal.toLocaleString('en-IN')}</strong> ({bulkQrs.filter((q) => q.paid).length}/{bulkQrs.length})</span>
              <span>Remaining: <strong>₹{remTotal.toLocaleString('en-IN')}</strong></span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {bulkQrs.map((q) => (
                <div key={q.idx} className={`rounded-2xl border p-3.5 text-center space-y-2 transition ${q.paid ? 'border-emerald-500/60 bg-emerald-500/5 opacity-75' : 'border-neutral-200 dark:border-neutral-800'}`}>
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-bold">#{q.idx}</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">₹{q.amount.toLocaleString('en-IN')}</span>
                  </div>
                  <img src={q.dataUrl} alt={`UPI QR #${q.idx}`} className="mx-auto h-36 w-36 rounded-lg bg-white p-1.5" />
                  <div className="text-[10px] text-neutral-500 truncate">{q.note}</div>
                  <div className="flex items-center justify-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setBulkQrs((arr) => arr.map((x) => x.idx === q.idx ? { ...x, paid: !x.paid } : x))}
                      className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${q.paid ? 'bg-emerald-600 text-white border-emerald-600' : 'border-neutral-300 dark:border-neutral-700'}`}
                    >
                      {q.paid ? '✓ Paid' : 'Mark Paid'}
                    </button>
                    <a href={q.dataUrl} download={`upi_part_${q.idx}_${q.amount}.png`} className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-2 py-1 text-[10px]">
                      PNG
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  // Single UPI QR Generator
  if (s === 'upi-qr-generator') {
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&am=${encodeURIComponent(upiAmt)}&cu=INR&tn=${encodeURIComponent(bulkNote || 'Payment')}`;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-4">
          <input value={upiId} onChange={(e) => setUpiId(e.currentTarget.value)} placeholder="UPI ID (e.g. name@upi)" className="input-field font-mono" />
          <input value={upiName} onChange={(e) => setUpiName(e.currentTarget.value)} placeholder="Payee Name" className="input-field" />
          <input value={upiAmt} onChange={(e) => setUpiAmt(e.currentTarget.value)} placeholder="Amount (INR)" className="input-field font-mono" />
          <input value={bulkNote} onChange={(e) => setBulkNote(e.currentTarget.value)} placeholder="Note (optional)" className="input-field" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={async () => setQrImg(await QRCode.toDataURL(upiUri, { width: 420 }))}>Generate UPI QR</button>
          {qrImg && <a href={qrImg} download={`upi_${upiAmt}.png`} className="btn-secondary">Download PNG</a>}
          <a href="/bulk-upi-qr/" className="btn-secondary">Need to split large amount? Open Bulk UPI Split QR →</a>
        </div>
        {qrImg && <img src={qrImg} alt="UPI QR" className="h-52 w-52 rounded-xl border bg-white p-2" />}
      </div>
    );
  }

  // LaTeX math renderer — real KaTeX typesetting (CDN, lazy-loaded).
  if (s === 'latex-math-renderer') {
    const renderKatex = async () => {
      setError('');
      const w = window as unknown as { katex?: { renderToString: (tex: string, opts?: Record<string, unknown>) => string } };
      try {
        if (!w.katex) {
          await new Promise<void>((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js';
            sc.onload = () => resolve();
            sc.onerror = () => reject(new Error('Could not load KaTeX from jsDelivr — check the network once, then retry.'));
            document.head.appendChild(sc);
          });
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';
          document.head.appendChild(link);
        }
        setKatexHtml(w.katex!.renderToString(input, { displayMode: true, throwOnError: false }));
        setStatus('Typeset with KaTeX.');
      } catch (e) { setError((e as Error).message); }
    };
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={4} value={input} onChange={(e) => { setInput(e.currentTarget.value); }} className="input-field font-mono" placeholder="E=mc^2  or  \frac{-b \pm \sqrt{b^2-4ac}}{2a}" />
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={renderKatex}>Typeset</button>
          <button type="button" className="btn-secondary" onClick={() => setInput('\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}')}>Quadratic formula</button>
          <button type="button" className="btn-secondary" onClick={() => setInput('E=mc^2')}>E=mc²</button>
        </div>
        {katexHtml && <div className="rounded-xl border bg-white dark:bg-[#111] p-6 overflow-x-auto text-lg" dangerouslySetInnerHTML={{ __html: katexHtml }} />}
        {status && <div className="text-emerald-600">{status}</div>}
        {error && <div className="text-red-600">{error}</div>}
        <p className="text-neutral-500">KaTeX loads once from jsDelivr and renders locally. Invalid TeX shows in red instead of failing silently.</p>
      </div>
    );
  }

  // Mermaid diagram editor — real Mermaid rendering (CDN, lazy-loaded).
  if (s === 'mermaid-diagram-editor') {
    const renderMermaid = async () => {
      setError('');
      const w = window as unknown as { mermaid?: { initialize: (opts: Record<string, unknown>) => void; render: (id: string, code: string) => Promise<{ svg: string }> } };
      try {
        if (!w.mermaid) {
          await new Promise<void>((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js';
            sc.onload = () => resolve();
            sc.onerror = () => reject(new Error('Could not load Mermaid from jsDelivr — check the network once, then retry.'));
            document.head.appendChild(sc);
          });
          w.mermaid!.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'strict' });
        }
        const { svg } = await w.mermaid!.render('zeropdf-mermaid', input);
        setMermaidSvg(svg);
        setStatus('Diagram rendered.');
      } catch (e) { setError(`Mermaid error: ${(e as Error).message}`); }
    };
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={8} value={input} onChange={(e) => setInput(e.currentTarget.value)} className="input-field font-mono" />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={renderMermaid}>Render diagram</button>
          <button type="button" className="btn-secondary" onClick={() => setInput('graph TD\n  A[Upload File] --> B[Browser WASM]\n  B --> C[Instant Download]')}>Flowchart</button>
          <button type="button" className="btn-secondary" onClick={() => setInput('sequenceDiagram\n  Alice->>Bob: Hello Bob\n  Bob-->>Alice: Hello Alice')}>Sequence</button>
          {mermaidSvg && <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([mermaidSvg], { type: 'image/svg+xml' }), 'diagram.svg')}>Download SVG</button>}
        </div>
        {mermaidSvg && <div className="rounded-xl border bg-white dark:bg-[#111] p-4 overflow-auto" dangerouslySetInnerHTML={{ __html: mermaidSvg }} />}
        {status && <div className="text-emerald-600">{status}</div>}
        {error && <div className="text-red-600">{error}</div>}
      </div>
    );
  }

  // Git diff viewer — real unified-diff rendering (was a plain echo).
  if (s === 'git-diff-viewer') {
    const diffInput = input;
    const renderDiff = () => {
      const filesOut: Array<{ file: string; hunks: Array<{ header: string; lines: Array<{ type: 'add' | 'del' | 'ctx' | 'meta'; text: string }> }> }> = [];
      let curFile: typeof filesOut[number] | null = null;
      let curHunk: typeof filesOut[number]['hunks'][number] | null = null;
      for (const line of diffInput.split(/\r?\n/)) {
        if (line.startsWith('diff --git')) {
          const m = line.match(/diff --git a\/(\S+) b\/(\S+)/);
          curFile = { file: m ? m[2] : line.slice(11), hunks: [] };
          filesOut.push(curFile);
          curHunk = null;
        } else if (line.startsWith('@@')) {
          curHunk = { header: line, lines: [] };
          curFile?.hunks.push(curHunk);
        } else if (line.startsWith('+') && !line.startsWith('+++')) {
          curHunk?.lines.push({ type: 'add', text: line.slice(1) });
        } else if (line.startsWith('-') && !line.startsWith('---')) {
          curHunk?.lines.push({ type: 'del', text: line.slice(1) });
        } else if (line.startsWith(' ') || line === '') {
          curHunk?.lines.push({ type: 'ctx', text: line.slice(1) });
        } else {
          curHunk?.lines.push({ type: 'meta', text: line });
        }
      }
      const adds = filesOut.flatMap((f) => f.hunks).flatMap((h) => h.lines).filter((l) => l.type === 'add').length;
      const dels = filesOut.flatMap((f) => f.hunks).flatMap((h) => h.lines).filter((l) => l.type === 'del').length;
      return { filesOut, adds, dels };
    };
    const parsed = renderDiff();
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={8} value={input} onChange={(e) => setInput(e.currentTarget.value)} className="input-field font-mono" placeholder={'diff --git a/app.js b/app.js\n@@ -1,3 +1,3 @@\n const a = 1;\n-const b = 2;\n+const b = 3;'} />
        {parsed.filesOut.length > 0 && (
          <div className="space-y-3">
            <div className="font-semibold"><span className="text-emerald-600">+{parsed.adds}</span> <span className="text-red-600">−{parsed.dels}</span> across {parsed.filesOut.length} file(s)</div>
            {parsed.filesOut.map((f, i) => (
              <div key={i} className="rounded-xl border overflow-hidden">
                <div className="bg-neutral-100 dark:bg-neutral-900 px-3 py-2 font-mono font-semibold">{f.file}</div>
                {f.hunks.map((h, j) => (
                  <div key={j}>
                    <div className="bg-sky-50 dark:bg-sky-950/40 px-3 py-1 font-mono text-sky-700 dark:text-sky-300">{h.header}</div>
                    {h.lines.map((l, k) => (
                      <div key={k} className={`px-3 py-0.5 font-mono whitespace-pre-wrap break-all ${l.type === 'add' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200' : l.type === 'del' ? 'bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200' : l.type === 'meta' ? 'text-neutral-500' : ''}`}>
                        {l.type === 'add' ? '+' : l.type === 'del' ? '−' : ' '}{l.text}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
        {parsed.filesOut.length === 0 && <p className="text-neutral-500">Paste a unified diff (git diff output) to render it with colours and per-file stats.</p>}
      </div>
    );
  }

  // Google SERP & OG Preview
  if (s === 'meta-og-serp-preview') {
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3">
          <input value={title} onChange={(e) => setTitle(e.currentTarget.value)} className="input-field" placeholder="SEO Title (50-60 chars ideal)" />
          <textarea rows={2} value={desc} onChange={(e) => setDesc(e.currentTarget.value)} className="input-field" placeholder="Meta Description (140-160 chars ideal)" />
          <input value={urlVal} onChange={(e) => setUrlVal(e.currentTarget.value)} className="input-field" placeholder="Canonical URL" />
        </div>
        <div className="rounded-xl border bg-white dark:bg-[#111] p-5 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Google SERP</div>
          <div className="text-[11px] text-neutral-500">{urlVal} • Title: {title.length} chars • Desc: {desc.length} chars</div>
          <div className="text-lg font-medium text-blue-600 dark:text-blue-400">{title}</div>
          <div className="text-neutral-600 dark:text-neutral-400">{desc}</div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border bg-white dark:bg-[#111] overflow-hidden">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 p-3 pb-0">Facebook / Open Graph</div>
            <div className="h-32 bg-gradient-to-br from-indigo-500 to-sky-400 flex items-center justify-center text-white font-bold text-lg px-4 text-center">{title}</div>
            <div className="p-3">
              <div className="text-[11px] uppercase text-neutral-500">{(() => { try { return new URL(urlVal).hostname; } catch { return urlVal; } })()}</div>
              <div className="font-semibold">{title}</div>
              <div className="text-neutral-600 dark:text-neutral-400 line-clamp-2">{desc}</div>
            </div>
          </div>
          <div className="rounded-xl border bg-white dark:bg-[#111] overflow-hidden">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 p-3 pb-0">X (Twitter) card</div>
            <div className="h-32 bg-black flex items-center justify-center text-white font-bold text-lg px-4 text-center">{title}</div>
            <div className="p-3">
              <div className="font-semibold">{title}</div>
              <div className="text-neutral-600 dark:text-neutral-400 line-clamp-2">{desc}</div>
              <div className="text-[11px] text-neutral-500 mt-1">{(() => { try { return new URL(urlVal).hostname; } catch { return urlVal; } })()}</div>
            </div>
          </div>
        </div>
        <p className="text-neutral-500">Title {title.length > 60 ? 'is too long for Google (over 60 chars — it will be cut off)' : title.length < 30 ? 'is short — 50–60 chars is ideal' : 'is a good length for Google'}. Description {desc.length > 160 ? 'is too long (over 160 chars)' : desc.length < 120 ? 'is short — 140–160 chars is ideal' : 'is a good length'}.</p>
      </div>
    );
  }

  // Tailwind 50-950 Shade Generator
  if (s === 'tailwind-shade-generator') {
    const r = parseInt(hex.slice(1, 3), 16) || 79, g = parseInt(hex.slice(3, 5), 16) || 70, b = parseInt(hex.slice(5, 7), 16) || 229;
    const mix = (c: number, t: number, w: number) => Math.round(c + (t - c) * w).toString(16).padStart(2, '0');
    const shades = [
      ['50', 255, 0.92], ['100', 255, 0.82], ['200', 255, 0.65], ['300', 255, 0.45], ['400', 255, 0.22],
      ['500', 255, 0], ['600', 0, 0.16], ['700', 0, 0.32], ['800', 0, 0.48], ['900', 0, 0.65], ['950', 0, 0.78],
    ] as const;
    return (
      <div className="space-y-4 text-xs">
        <div className="flex items-center gap-3">
          <input type="color" value={hex} onChange={(e) => setHex(e.currentTarget.value)} className="h-10 w-16 rounded border" />
          <span className="font-mono font-bold">{hex}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
          {shades.map(([label, target, weight]) => {
            const h = `#${mix(r, target, weight)}${mix(g, target, weight)}${mix(b, target, weight)}`;
            return (
              <button key={label} type="button" onClick={() => navigator.clipboard.writeText(h)} className="rounded-xl border overflow-hidden text-left">
                <div style={{ backgroundColor: h }} className="h-12 w-full" />
                <div className="p-2 font-mono"><div className="font-bold">{label}</div><div className="text-[10px] text-neutral-500">{h}</div></div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // SVG Wave / Blob Generator
  if (s === 'svg-wave-generator' || s === 'svg-blob-generator') {
    const svgCode = s === 'svg-wave-generator'
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320"><path fill="${hex}" d="M0,160L60,176C120,192,240,224,360,213.3C480,203,600,149,720,138.7C840,128,960,160,1080,181.3C1200,203,1320,213,1380,218.7L1440,224L1440,320L0,320Z"/></svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path fill="${hex}" d="M44.7,-76.4C58.8,-69.2,71.8,-59.1,79.6,-45.8C87.4,-32.6,90,-16.3,88.5,-0.9C87,14.6,81.4,29.2,72.9,41.8C64.4,54.4,53,65,39.4,73.1C25.8,81.2,10,86.8,-5.2,85.8C-20.4,84.8,-35,77.2,-48.1,67.6C-61.2,58,-72.8,46.4,-79.6,32.2C-86.4,18,-88.4,1.2,-85.1,-14.3C-81.8,-29.8,-73.2,-44,-61.3,-52.5C-49.4,-61,-34.2,-63.8,-20.2,-71C-6.2,-78.2,6.6,-89.8,20.3,-89.5C34,-89.2,48.6,-77,44.7,-76.4Z" transform="translate(100 100)"/></svg>`;
    return (
      <div className="space-y-4 text-xs">
        <div className="flex items-center gap-3">
          <input type="color" value={hex} onChange={(e) => setHex(e.currentTarget.value)} className="h-9 w-16" />
          <button type="button" className="btn-primary" onClick={() => downloadBlob(new Blob([svgCode], { type: 'image/svg+xml' }), `${s}.svg`)}>Download SVG</button>
          <button type="button" className="btn-secondary" onClick={() => navigator.clipboard.writeText(svgCode)}>Copy SVG</button>
        </div>
        <div className="rounded-xl border p-6 flex justify-center bg-neutral-50 dark:bg-neutral-950">
          <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svgCode)}`} alt="SVG preview" className="max-h-48" />
        </div>
      </div>
    );
  }

  // Markdown Slide Deck
  if (s === 'markdown-slide-deck') {
    const slides = input.split(/\n---\n/).map((x) => x.trim()).filter(Boolean);
    const cur = slides[Math.min(slideIdx, Math.max(0, slides.length - 1))] || '';
    return (
      <div className="grid gap-4 md:grid-cols-2 text-xs">
        <textarea rows={12} value={input} onChange={(e) => setInput(e.currentTarget.value)} className="input-field font-mono" />
        <div className="flex flex-col justify-between rounded-2xl border bg-black text-white p-8 min-h-[260px]">
          <div className="text-base leading-relaxed" dangerouslySetInnerHTML={{ __html: renderMiniMd(cur) }} />
          <div className="flex items-center justify-between pt-6 text-xs text-neutral-400">
            <span>Slide {Math.min(slideIdx + 1, slides.length)} / {slides.length}</span>
            <div className="flex gap-2">
              <button type="button" className="rounded border border-neutral-700 px-3 py-1" onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}>Prev</button>
              <button type="button" className="rounded border border-neutral-700 px-3 py-1" onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}>Next</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Image / Audio / HAR file-based extra tools
  if (['har-network-inspector', 'webp-avif-optimizer', 'audio-trim-fade'].includes(s)) {
    return (
      <div className="space-y-4 text-xs">
        {s === 'webp-avif-optimizer' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">Output format:</span>
            {(['avif', 'webp'] as const).map((f) => (
              <button key={f} type="button" onClick={() => setOptFormat(f)} className={`rounded-lg border px-3 py-1.5 ${optFormat === f ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>{f === 'avif' ? 'AVIF (smallest)' : 'WebP'}</button>
            ))}
            <span className="opacity-60">Tries qualities 90→18 and keeps the first result smaller than your file.</span>
          </div>
        )}
        {s === 'webp-avif-optimizer' && <CaptionControls caption={caption} onChange={setCaption} />}
        <DropZone
          accept={s === 'har-network-inspector' ? '.har,.json' : s === 'audio-trim-fade' ? 'audio/*' : 'image/*'}
          files={files}
          onFiles={async (fs) => {
            setFiles(fs);
            if (!fs[0]) return;
            try {
              if (s === 'har-network-inspector') {
                const har = JSON.parse(await fs[0].text());
                const entries = har?.log?.entries || [];
                const total = entries.reduce((a: number, e: { response?: { bodySize?: number } }) => a + Math.max(0, e.response?.bodySize || 0), 0);
                setOutput(`Total Requests: ${entries.length}\nTotal Transfer: ${formatBytes(total)}\n\nTop Entries:\n` + entries.slice(0, 20).map((e: { request?: { method?: string; url?: string }; response?: { status?: number } }) => `${e.response?.status} ${e.request?.method} ${e.request?.url}`).join('\n'));
              } else if (s === 'audio-trim-fade') {
                // Decode and hold — the old code exported the whole file the
                // moment it was picked, with no trim or fade at all.
                const ctx = new AudioContext();
                const buf = await ctx.decodeAudioData(await fs[0].arrayBuffer());
                tfBufRef.current = buf;
                const d = Number(buf.duration.toFixed(2));
                setTfDur(d); setTfStart(0); setTfEnd(d);
                setStatus(`Loaded ${fs[0].name} (${d}s, ${buf.sampleRate} Hz). Set trim + fades, then export.`);
                await ctx.close();
              } else {
                // Batch 31: was a single WebP pass at quality 0.8 — the
                // output could come out LARGER than the input, and the tool
                // promises AVIF. Real optimizer: a quality ladder in the
                // chosen next-gen format, stopping at the first result
                // smaller than the input; if nothing beats the original,
                // the smallest is offered and the status says so honestly.
                const fmt = optFormat === 'avif' ? 'image/avif' : 'image/webp';
                const ext = optFormat;
                let best: { blob: Blob; width: number; height: number; dataUrl: string; quality: number } | null = null;
                let tried = 0;
                for (const q of [0.9, 0.75, 0.6, 0.45, 0.3, 0.18]) {
                  tried++;
                  let r;
                  try {
                    r = await processImageCanvas(fs[0], { format: fmt, quality: q });
                  } catch (e) {
                    // AVIF encode unsupported in this browser — fall back
                    // to WebP once, and say so in the status.
                    if (optFormat === 'avif' && tried === 1) {
                      setOptFormat('webp');
                      const w = await processImageCanvas(fs[0], { format: 'image/webp', quality: 0.9 });
                      setOptUrl(w.dataUrl); setOptName(`${stripExt(fs[0].name)}_optimized.webp`);
                      const outW = await burnCaptionIntoBlob(w.blob, caption);
                      downloadBlob(outW, `${stripExt(fs[0].name)}_optimized.webp`);
                      setStatus(`This browser cannot encode AVIF, so the result is WebP instead: ${formatBytes(fs[0].size)} → ${formatBytes(outW.size)} (${w.width}×${w.height}, EXIF stripped).`);
                      break;
                    }
                    throw e;
                  }
                  if (!best || r.blob.size < best.blob.size) best = { ...r, quality: q };
                  if (r.blob.size < fs[0].size) break;
                }
                if (best) {
                  setOptUrl(best.dataUrl); setOptName(`${stripExt(fs[0].name)}_optimized.${ext}`);
                  // Burn the caption/signature into the auto-download (the preview shows it live via the overlay chip).
                  const outBlob = await burnCaptionIntoBlob(best.blob, caption);
                  downloadBlob(outBlob, `${stripExt(fs[0].name)}_optimized.${ext}`);
                  // Size note: the optimisation saving is measured on the
                  // pre-caption output; a caption re-encodes the file, so
                  // the downloaded file can be larger — say so, don't hide it.
                  const saved = fs[0].size - best.blob.size;
                  const capNote = outBlob.size !== best.blob.size ? ` Caption added — final file ${formatBytes(outBlob.size)}.` : '';
                  setStatus(saved >= 0
                    ? `Optimized ${formatBytes(fs[0].size)} → ${formatBytes(best.blob.size)} ${ext.toUpperCase()} at quality ${best.quality} — saved ${formatBytes(saved)} (${Math.round((saved / fs[0].size) * 100)}% smaller, ${best.width}×${best.height}, EXIF stripped).${capNote}`
                    : `Smallest ${ext.toUpperCase()} output is still ${formatBytes(-saved)} larger than the original — this image is already well compressed. Downloaded the smallest version (${formatBytes(best.blob.size)}, quality ${best.quality}).${capNote}`);
                }
              }
            } catch (e) { setError((e as Error).message); }
          }}
        />
        {s === 'audio-trim-fade' && tfDur > 0 && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 bg-neutral-50 dark:bg-neutral-900/50 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label>Trim Start ({tfStart.toFixed(1)}s)<input type="range" min={0} max={Math.max(0.1, tfDur - 0.1)} step={0.1} value={tfStart} onChange={(e) => setTfStart(Number(e.currentTarget.value))} className="w-full" /></label>
              <label>Trim End ({tfEnd.toFixed(1)}s)<input type="range" min={0.1} max={tfDur} step={0.1} value={tfEnd} onChange={(e) => setTfEnd(Number(e.currentTarget.value))} className="w-full" /></label>
              <label>Fade In ({tfFadeIn}s)<input type="range" min={0} max={5} step={0.5} value={tfFadeIn} onChange={(e) => setTfFadeIn(Number(e.currentTarget.value))} className="w-full" /></label>
              <label>Fade Out ({tfFadeOut}s)<input type="range" min={0} max={5} step={0.5} value={tfFadeOut} onChange={(e) => setTfFadeOut(Number(e.currentTarget.value))} className="w-full" /></label>
            </div>
            <button type="button" disabled={tfBusy || !tfBufRef.current} className="btn-primary" onClick={async () => {
              const buf = tfBufRef.current;
              if (!buf || !files[0]) return;
              await beginTfJob(); setError('');
              try {
                const sr = buf.sampleRate;
                const startSample = Math.max(0, Math.floor(tfStart * sr));
                const endSample = Math.min(buf.length, Math.max(startSample + 1, Math.floor(tfEnd * sr)));
                const len = endSample - startSample;
                const out = new AudioContext().createBuffer(buf.numberOfChannels, len, sr);
                const fi = Math.floor(tfFadeIn * sr);
                const fo = Math.floor(tfFadeOut * sr);
                for (let ch = 0; ch < buf.numberOfChannels; ch++) {
                  const src = buf.getChannelData(ch);
                  const dst = out.getChannelData(ch);
                  for (let i = 0; i < len; i++) {
                    let v = src[startSample + i];
                    if (fi > 0 && i < fi) v *= i / fi;
                    if (fo > 0 && i >= len - fo) v *= (len - i) / fo;
                    dst[i] = v;
                  }
                }
                const wav = audioBufferToWav(out);
                downloadBlob(wav, `${stripExt(files[0].name)}_trimmed.wav`);
                setStatus(`Exported trimmed WAV: ${(len / sr).toFixed(2)}s (${tfStart.toFixed(1)}s–${tfEnd.toFixed(1)}s, fade in ${tfFadeIn}s / out ${tfFadeOut}s, ${formatBytes(wav.size)}).`);
              } catch (e) { setError((e as Error).message); }
              endTfJob();
            }}>{tfBusy ? 'Exporting...' : `Trim & Export WAV (${(tfEnd - tfStart).toFixed(1)}s)`}</button>
          </div>
        )}
        {tfBusy && <LoadingState status={status || 'Trimming audio…'} variant="lines" />}
        {status && <div className="text-emerald-600">{status}</div>}
        {error && <div className="text-red-600">{error}</div>}
        {s === 'webp-avif-optimizer' && optUrl && (
          <div className="space-y-2 rounded-xl border p-3">
            <CaptionOverlay src={optUrl} alt="Optimized result" caption={caption} onChange={setCaption} className="relative inline-block max-w-full rounded-lg border overflow-hidden" />
            <button type="button" className="btn-primary" onClick={async () => { const b = await fetch(optUrl).then((r) => r.blob()); downloadBlob(await burnCaptionIntoBlob(b, caption), optName); }}>Download {optName}</button>
          </div>
        )}
        {output && <pre className="max-h-72 overflow-auto rounded-xl border p-4 font-mono whitespace-pre-wrap">{output}</pre>}
      </div>
    );
  }

  // Email Signature Builder — real fields + live preview + copy (was: echo).
  if (s === 'email-signature-builder') {
    const html = emailSignatureHtml({ name: sigName, title: sigTitle, company: sigCompany, email: sigEmail, phone: sigPhone, website: sigWebsite });
    return (
      <div className="space-y-3 text-xs">
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={sigName} onChange={(e) => setSigName(e.currentTarget.value)} placeholder="Full name" className="input-field" />
          <input value={sigTitle} onChange={(e) => setSigTitle(e.currentTarget.value)} placeholder="Job title" className="input-field" />
          <input value={sigCompany} onChange={(e) => setSigCompany(e.currentTarget.value)} placeholder="Company" className="input-field" />
          <input value={sigEmail} onChange={(e) => setSigEmail(e.currentTarget.value)} placeholder="Email" className="input-field" />
          <input value={sigPhone} onChange={(e) => setSigPhone(e.currentTarget.value)} placeholder="Phone" className="input-field" />
          <input value={sigWebsite} onChange={(e) => setSigWebsite(e.currentTarget.value)} placeholder="Website" className="input-field" />
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={() => navigator.clipboard.writeText(html)}>Copy HTML Signature</button>
          <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([html], { type: 'text/html' }), 'email-signature.html')}>Download .html</button>
        </div>
        <div className="rounded-xl border p-4 bg-white" dangerouslySetInnerHTML={{ __html: html }} />
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap break-all max-h-64 overflow-auto">{html}</pre>
      </div>
    );
  }

  const runVault = async () => {
    retireVault();
    const revision = vaultRevision.current;
    const draft = { ...vaultDraft.current };
    const publish = (text: string) => {
      if (vaultRevision.current === revision) setVaultResult({ revision, text });
    };
    if (draft.passphrase.length === 0) {
      setError('Enter a passphrase to encrypt or decrypt.');
      return;
    }
    try {
        // Encrypt AND decrypt (was: encrypt only, no way back).
        const enc = new TextEncoder();
        if (draft.mode === 'decrypt') {
          const packed = Uint8Array.from(atob(draft.input.trim()), (c) => c.charCodeAt(0));
          if (packed.length < 29) throw new Error('Not a vault ciphertext (too short).');
          const salt = packed.slice(0, 16), iv = packed.slice(16, 28), ct = packed.slice(28);
          const km = await crypto.subtle.importKey('raw', enc.encode(draft.passphrase), 'PBKDF2', false, ['deriveKey']);
          const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations: 100000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
          const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as unknown as BufferSource }, k, ct as unknown as BufferSource);
          publish(new TextDecoder().decode(plain));
        } else {
          const salt = crypto.getRandomValues(new Uint8Array(16));
          const iv = crypto.getRandomValues(new Uint8Array(12));
          const km = await crypto.subtle.importKey('raw', enc.encode(draft.passphrase), 'PBKDF2', false, ['deriveKey']);
          const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations: 100000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
          const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as unknown as BufferSource }, k, enc.encode(draft.input)));
          const packed = new Uint8Array(salt.length + iv.length + ct.length);
          packed.set(salt, 0); packed.set(iv, 16); packed.set(ct, 28);
          publish(btoa(String.fromCharCode(...packed)));
        }
    } catch (e) {
      if (vaultRevision.current === revision) setError(draft.mode === 'decrypt' ? 'Decryption failed. Check the passphrase and vault ciphertext.' : 'Encryption failed. Check your input and browser support.');
    }
  };
  const visibleVaultResult = vaultResult?.revision === vaultRevision.current ? vaultResult : null;
  const visibleOutput = s === 'aes-256-gcm-vault' ? visibleVaultResult?.text ?? '' : output;
  const useVisibleOutput = (action: (value: string) => void) => {
    if (s === 'aes-256-gcm-vault') {
      if (!visibleVaultResult || visibleVaultResult.revision !== vaultRevision.current) return;
      action(visibleVaultResult.text);
    } else {
      action(output);
    }
  };

  const downloadVisibleOutput = () => useVisibleOutput((value) => {
    const blob = new Blob([value], { type: 'text/plain' });
    const filename = `${s}-output.txt`;
    if (s !== 'aes-256-gcm-vault') { downloadBlob(blob, filename); return; }
    const revision = vaultRevision.current;
    const ticket = retireVaultDownload();
    if (vaultDownloadEpoch.current !== ticket || !visibleVaultResult || visibleVaultResult.revision !== revision || vaultRevision.current !== revision) return;
    const revoke = downloadBlobWithRevocation(blob, filename);
    if (vaultRevision.current !== revision || vaultDownloadEpoch.current !== ticket) { revoke(); return; }
    vaultDownload.current = revoke;
  });

  // Generic fast action runner for all remaining Dev/Crypto/SEO/Validator tools
  const run = async () => {
    if (s === 'aes-256-gcm-vault') return runVault();
    setError('');
    if (isYamlRoute) retireYamlOutput();
    try {
      if (s === 'robots-txt-generator') {
        setOutput(`User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nUser-agent: OAI-SearchBot\nUser-agent: ClaudeBot\nUser-agent: PerplexityBot\nAllow: /\n\nSitemap: ${urlVal.replace(/\/$/, '')}/sitemap.xml`);
      } else if (s === 'sitemap-xml-generator') {
        const urls = input.split(/\r?\n/).map((u) => u.trim()).filter(Boolean);
        if (!urls.length) throw new Error('Enter at least one valid http:// or https:// URL (one per line).');
        const validated = urls.map((u) => {
          let parsed: URL;
          try { parsed = new URL(u); } catch { throw new Error(`Invalid URL: ${u}`); }
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            throw new Error(`Sitemap URLs must use http:// or https:// (got ${parsed.protocol}).`);
          }
          return parsed.href.replace(/&/g, String.fromCharCode(38) + 'amp;').replace(/</g, String.fromCharCode(38) + 'lt;').replace(/>/g, String.fromCharCode(38) + 'gt;');
        });
        setOutput(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${validated.map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`).join('\n')}\n</urlset>`);
      } else if (s === 'schema-jsonld-generator') {
        setOutput(JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: title, description: desc, url: urlVal, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }, null, 2));
      } else if (s === 'jwt-hs256-signer') {
        // The user's JSON is the payload itself — previously it was
        // stringified into a single "sub" claim, losing every field.
        const b64u = (str: string) => btoa(unescape(encodeURIComponent(str))).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        const h = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
        let payload: Record<string, unknown>;
        try {
          const parsed = JSON.parse(input);
          payload = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : { sub: String(parsed) };
        } catch {
          payload = { sub: input || 'user_123' };
        }
        if (payload.iat === undefined) payload.iat = Math.floor(Date.now() / 1000);
        const p = b64u(JSON.stringify(payload));
        const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${h}.${p}`)));
        const s64 = btoa(String.fromCharCode(...sig)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        setOutput(`${h}.${p}.${s64}`);
      } else if (s === 'password-entropy-analyzer') {
        const COMMON = new Set(['123456', 'password', '123456789', '12345', '12345678', 'qwerty', '1234567', '111111', '1234567890', '123123', 'abc123', '1234', 'password1', 'iloveyou', '1q2w3e4r', '000000', 'qwerty123', 'password123', 'admin', 'letmein', 'welcome', 'monkey', 'dragon', 'football', 'sunshine', 'princess', 'qwertyuiop']);
        let pool = 0;
        if (/[a-z]/.test(input)) pool += 26;
        if (/[A-Z]/.test(input)) pool += 26;
        if (/[0-9]/.test(input)) pool += 10;
        if (/[^a-zA-Z0-9]/.test(input)) pool += 32;
        const bits = input.length * Math.log2(Math.max(1, pool));
        const combos = Math.pow(Math.max(1, pool), input.length);
        const fmtTime = (secs: number): string => {
          if (!Number.isFinite(secs) || secs <= 0) return 'instant';
          if (secs < 1) return 'under a second';
          if (secs < 60) return `${secs.toFixed(1)} seconds`;
          if (secs < 3600) return `${(secs / 60).toFixed(1)} minutes`;
          if (secs < 86400) return `${(secs / 3600).toFixed(1)} hours`;
          if (secs < 31557600) return `${(secs / 86400).toFixed(1)} days`;
          if (secs < 31557600 * 100) return `${(secs / 31557600).toFixed(1)} years`;
          if (secs < 31557600 * 1e6) return `${(secs / 31557600 / 1000).toFixed(1)} thousand years`;
          return 'effectively never';
        };
        const isCommon = COMMON.has(input.toLowerCase());
        const verdict = isCommon
          ? 'VERY WEAK — this is one of the most common passwords in the world; it falls instantly to a dictionary attack, whatever its length'
          : bits >= 80 ? 'Very Strong' : bits >= 60 ? 'Strong' : bits >= 40 ? 'Moderate' : 'Weak';
        setOutput(`Length: ${input.length}\nCharacter Pool: ${pool}\nEntropy: ${bits.toFixed(1)} bits\nStrength: ${verdict}\n\nEstimated crack time (brute force, full search):\n- Online attack (10 guesses/sec): ${isCommon ? 'instant (dictionary)' : fmtTime(combos / 10)}\n- Offline fast hash, one GPU (~10 billion/sec): ${isCommon ? 'instant (dictionary)' : fmtTime(combos / 1e10)}\n- Offline slow hash, bcrypt (~10 thousand/sec): ${isCommon ? 'instant (dictionary)' : fmtTime(combos / 1e4)}`);
      } else if (s === 'subnet-cidr-visualizer') {
        const raw = input.trim();
        const segs = raw.split('/');
        if (segs.length > 2) throw new Error('Invalid CIDR format (expected IPv4/prefix, e.g. 192.168.10.0/24).');
        const ip = segs[0].trim();
        const maskStr = segs.length === 2 ? segs[1].trim() : '24';
        if (!/^(?:[0-9]|[12][0-9]|3[0-2])$/.test(maskStr)) throw new Error('CIDR prefix must be an integer from 0 to 32.');
        const bits = Number(maskStr);
        const octStrs = ip.split('.');
        if (octStrs.length !== 4 || !octStrs.every((o) => /^\d{1,3}$/.test(o) && Number(o) <= 255)) {
          throw new Error('Invalid IPv4 address (expected four octets 0–255).');
        }
        const parts = octStrs.map(Number);
        const ipInt = (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
        const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
        const net = (ipInt & mask) >>> 0;
        const bcast = (net | (~mask >>> 0)) >>> 0;
        const fmt = (n: number) => `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
        const totalHosts = Math.pow(2, 32 - bits);
        const usableHosts = bits >= 31 ? totalHosts : Math.max(0, totalHosts - 2);
        setOutput(`CIDR: ${ip}/${bits}\nNetmask: ${fmt(mask)}\nNetwork: ${fmt(net)}\nBroadcast: ${fmt(bcast)}\nUsable Hosts: ${usableHosts}`);
      } else if (s === 'luhn-card-validator') {
        setOutput(luhnValid(input) ? 'VALID Luhn mod-10 checksum' : 'INVALID Luhn checksum');
      } else if (s === 'iban-format-validator') {
        const clean = input.replace(/\s+/g, '').toUpperCase();
        setOutput(/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(clean) ? `Valid IBAN structure (${clean.slice(0, 2)}, ${clean.length} chars)` : 'Invalid IBAN format');
      } else if (s === 'base58-codec') {
        if (b58Mode === 'decode') {
          const bytes = fromBase58(input.trim());
          setOutput(new TextDecoder().decode(bytes));
        } else {
          setOutput(toBase58(new TextEncoder().encode(input)));
        }
      } else if (s === 'punycode-converter') {
        // Batch 31: was the generic echo (setOutput(input)). Real RFC 3492
        // per-label conversion, one domain per line; ASCII labels pass
        // through unchanged, xn-- labels decode back to Unicode.
        const lines = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (!lines.length) throw new Error('Enter a domain, e.g. münchen.de (or xn--mnchen-3ya.de to decode).');
        setOutput(lines.map((l) => punyMode === 'encode' ? domainToAscii(l) : domainToUnicode(l)).join('\n'));
      } else if (s === 'ics-calendar-generator') {
        const dt = (date: string, time: string) => {
          const [y, mo, d] = date.split('-').map(Number);
          const [h, mi] = time.split(':').map(Number);
          const utc = new Date(Date.UTC(y, (mo || 1) - 1, d || 1, h || 0, mi || 0));
          return utc.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        };
        const escIcs = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
        const ics = `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//ZeroPDF//EN\nBEGIN:VEVENT\nUID:${Date.now()}@zeropdf.pages.dev\nSUMMARY:${escIcs(icsSummary.trim() || 'Event')}\nDESCRIPTION:${escIcs(desc.trim())}\nLOCATION:${escIcs(icsLocation.trim())}\nDTSTART:${dt(icsDate, icsStart)}\nDTEND:${dt(icsDate, icsEnd)}\nEND:VEVENT\nEND:VCALENDAR`;
        downloadBlob(new Blob([ics], { type: 'text/calendar' }), 'event.ics');
        setOutput(ics);
      } else if (s === 'pem-cert-inspector') {
        // Batch 33: was only "PEM Bytes + SHA-256 of the PEM text" — no
        // subject, issuer or dates at all. Real X.509 inspection now
        // (subject/issuer, serial, validity, signature + key algorithms,
        // SANs, basic constraints, DER fingerprint).
        setOutput(await inspectPemCertificate(pemDer ?? input));
      } else if (s === 'graphql-formatter') {
        setOutput(formatGraphql(input));
      } else if (s === 'openapi-inspector') {
        setOutput(inspectOpenApi(input));
      } else if (s === 'json-to-xml') {
        setOutput(jsonToXml(JSON.parse(input), 'root'));
      } else if (s === 'xml-to-json') {
        setOutput(JSON.stringify(xmlToJson(input), null, 2));
      } else if (s === 'cron-next-runs') {
        const next = cronNextRuns(input, 5);
        setOutput(`${cronExplain(input)}\n\nNext 5 runs (local time):\n${next.map((d) => d.toLocaleString()).join('\n')}`);
      } else if (s === 'csv-sql-filter') {
        // Tiny SQL WHERE over CSV:  SELECT * FROM data WHERE <cond> [AND <cond>...]
        // cond: column = 'value' | column != 'value' | column > 100 | column LIKE '%x%'
        const rows = parseCsv(input);
        if (rows.length < 2) throw new Error('Need a header row plus data rows.');
        const where = (input.match(/WHERE\s+([\s\S]+)$/i) || [])[1];
        const headers = rows[0];
        let data = rows.slice(1);
        if (where) {
          const conds = where.split(/\s+AND\s+/i).map((c) => c.trim()).filter(Boolean);
          const evalCond = (row: string[], c: string): boolean => {
            const m = c.match(/^([A-Za-z0-9_]+)\s*(=|!=|>=|<=|>|<|LIKE)\s*'?([^']*)'?$/i);
            if (!m) throw new Error(`Cannot parse condition: ${c} (use: column = 'value', column > 100, column LIKE '%x%')`);
            const idx = headers.findIndex((h) => h.trim().toLowerCase() === m[1].toLowerCase());
            if (idx < 0) throw new Error(`Column not found: ${m[1]}`);
            const cell = row[idx] || '';
            const rhs = m[3];
            if (m[2].toUpperCase() === 'LIKE') {
              const re = new RegExp('^' + rhs.replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i');
              return re.test(cell);
            }
            const cn = Number(cell), rn = Number(rhs);
            const numeric = cell !== '' && rhs !== '' && !Number.isNaN(cn) && !Number.isNaN(rn);
            const a: string | number = numeric ? cn : cell;
            const b: string | number = numeric ? rn : rhs;
            return m[2] === '=' ? a == b : m[2] === '!=' ? a != b : m[2] === '>' ? a > b : m[2] === '<' ? a < b : m[2] === '>=' ? a >= b : a <= b;
          };
          data = data.filter((r) => conds.every((c) => evalCond(r, c)));
        }
        setOutput(rowsToCsv([headers, ...data]) + `\n\n(${data.length} of ${rows.length - 1} rows match${where ? ` — WHERE ${where.trim()}` : ''}. To filter, append a line: WHERE category = 'pdf' AND size_kb > 100)`);
      } else if (s === 'json-to-yaml') {
        commitYamlOutput(toYaml(JSON.parse(input)));
      } else if (s === 'yaml-to-json' || s === 'toml-to-json') {
        // Real YAML parsing (was a flat one-line regex that kept values as
        // strings and dropped nesting/lists). TOML keeps the flat path.
        if (s === 'yaml-to-json') commitYamlOutput(JSON.stringify(parseYamlSubset(input), null, 2));
        else {
          const out: Record<string, string> = {};
          input.split(/\r?\n/).forEach((l) => {
            const m = l.match(/^\s*([^:#=]+)\s*[:=]\s*(.+)\s*$/);
            if (m) out[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '');
          });
          setOutput(JSON.stringify(out, null, 2));
        }
      } else {
        setOutput(input);
      }
    } catch (e) { if (isYamlRoute) retireYamlOutput(); else setOutput(''); setError((e as Error).message); }
  };

  return (
    <div className="space-y-4 text-xs">
      {s === 'jwt-hs256-signer' && (
        <input type="password" value={secret} onChange={(e) => setSecret(e.currentTarget.value)} placeholder="Secret / Passphrase" className="input-field max-w-md" />
      )}
      {s === 'aes-256-gcm-vault' && (
        <label className="block space-y-1">
          <span className="font-medium">Passphrase</span>
          <input type="password" value={vaultPassphrase} onInput={(e) => updateVaultPassphrase(e.currentTarget.value)} autoComplete="off" className="input-field max-w-md" />
        </label>
      )}
      {s === 'base58-codec' && (
        <div className="flex gap-2">
          <button type="button" onClick={() => setB58Mode('encode')} className={`rounded-lg border px-3 py-1.5 ${b58Mode === 'encode' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Encode</button>
          <button type="button" onClick={() => setB58Mode('decode')} className={`rounded-lg border px-3 py-1.5 ${b58Mode === 'decode' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Decode</button>
        </div>
      )}
      {s === 'punycode-converter' && (
        <div className="flex gap-2">
          <button type="button" onClick={() => setPunyMode('encode')} className={`rounded-lg border px-3 py-1.5 ${punyMode === 'encode' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Unicode → Punycode</button>
          <button type="button" onClick={() => setPunyMode('decode')} className={`rounded-lg border px-3 py-1.5 ${punyMode === 'decode' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Punycode → Unicode</button>
        </div>
      )}
      {s === 'ics-calendar-generator' && (
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={icsSummary} onChange={(e) => setIcsSummary(e.currentTarget.value)} placeholder="Event title" className="input-field" />
          <input value={icsLocation} onChange={(e) => setIcsLocation(e.currentTarget.value)} placeholder="Location (optional)" className="input-field" />
          <label className="block space-y-1"><span className="font-medium">Date</span><input type="date" value={icsDate} onChange={(e) => setIcsDate(e.currentTarget.value)} className="input-field" /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1"><span className="font-medium">Start</span><input type="time" value={icsStart} onChange={(e) => setIcsStart(e.currentTarget.value)} className="input-field" /></label>
            <label className="block space-y-1"><span className="font-medium">End</span><input type="time" value={icsEnd} onChange={(e) => setIcsEnd(e.currentTarget.value)} className="input-field" /></label>
          </div>
          <input value={desc} onChange={(e) => setDesc(e.currentTarget.value)} placeholder="Description (optional)" className="input-field sm:col-span-2" />
        </div>
      )}
      {s === 'aes-256-gcm-vault' && (
        <div className="flex gap-2">
          <button type="button" onClick={() => updateVaultMode('encrypt')} className={`rounded-lg border px-3 py-1.5 ${vaultMode === 'encrypt' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Encrypt</button>
          <button type="button" onClick={() => updateVaultMode('decrypt')} className={`rounded-lg border px-3 py-1.5 ${vaultMode === 'decrypt' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Decrypt</button>
        </div>
      )}
      {s === 'pem-cert-inspector' && (
        <label className="flex items-center gap-2">
          <span className="font-medium shrink-0">Or upload a certificate file:</span>
          <input type="file" accept=".pem,.crt,.cer,.der" onChange={async (e) => {
            const f = e.currentTarget.files?.[0];
            if (!f) return;
            setError(''); setOutput('');
            const buf = new Uint8Array(await f.arrayBuffer());
            const text = new TextDecoder().decode(buf);
            if (text.includes('BEGIN CERTIFICATE')) { setPemDer(null); setInput(text); }
            else { setPemDer(buf); setInput(''); }
          }} className="input-field" />
          {pemDer && <span className="text-neutral-500">DER file loaded — click Run to inspect it.</span>}
        </label>
      )}
      {s === 'aes-256-gcm-vault' ? (
        <textarea rows={6} value={input} onInput={(e) => updateVaultInput(e.currentTarget.value)} className="input-field font-mono" />
      ) : (
        <textarea rows={6} value={input} onChange={(e) => { if (isYamlRoute) { retireYamlOutput(); setError(''); } setInput(e.currentTarget.value); }} onPaste={() => { if (isYamlRoute) { retireYamlOutput(); setError(''); } }} className="input-field font-mono" />
      )}
      <div className="flex gap-2">
        <button type="button" className="btn-primary" onClick={run}>Run {tool.name}</button>
        {visibleOutput && (() => {
          const boundId = yamlResultId;
          const boundOut = visibleOutput;
          const isBoundYamlCurrent = () =>
            yamlMountedRef.current && boundId > 0 && boundId === yamlResultIdRef.current && boundOut === yamlOutputRef.current;
          return (
            <>
              <button type="button" className="btn-secondary" onClick={() => {
                if (isYamlRoute) {
                  if (!isBoundYamlCurrent()) return;
                  void navigator.clipboard.writeText(boundOut);
                  return;
                }
                useVisibleOutput((value) => { void navigator.clipboard.writeText(value); });
              }}>Copy</button>
              <button type="button" className="btn-secondary" onClick={() => {
                if (isYamlRoute) {
                  if (!isBoundYamlCurrent()) return;
                  const prevRev = yamlRevokeDownloadRef.current;
                  yamlRevokeDownloadRef.current = null;
                  prevRev?.();
                  yamlRevokeDownloadRef.current = downloadBlobWithRevocation(new Blob([boundOut], { type: 'text/plain' }), `${s}-output.txt`);
                  return;
                }
                downloadVisibleOutput();
              }}>Download Result</button>
            </>
          );
        })()}
      </div>
      {error && <div className="text-red-600">{error}</div>}
      {visibleOutput && <pre className="max-h-80 overflow-auto rounded-xl border p-4 font-mono whitespace-pre-wrap break-all">{visibleOutput}</pre>}
    </div>
  );
}
