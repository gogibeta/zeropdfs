import { loadPdfJs } from '../lib/pdfEngine';
import { useState, useRef, useEffect } from 'preact/hooks';
import { PDFDocument, PDFName, PDFString, PDFNumber } from 'pdf-lib';
import { srgbIccBytes } from '../lib/srgbIcc';
import { analyzePdfFull } from '../lib/pdfEngine';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { Document as DocxDocument, Packer, Paragraph, HeadingLevel, TextRun } from 'docx';

import { ToolDef } from '../data/tools';
import { renderWebGL2Mesh } from '../lib/gpuEngine';
import { getLazyFFmpeg, extractArchiveWith7z } from '../lib/lazyWasm';
import { downloadBlob, downloadBlobWithRevocation } from '../lib/sanitize';
import { subtitleTranslationHost, translationLanguages, reviewSubtitleTranslation,
  acknowledgeSubtitleTranslation, cancelSubtitleTranslation, sendReviewedSubtitleTranslation,
  type SubtitleReview } from '../lib/subtitleTranslationConsent';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import { encodeMp3, computeChroma, estimateKey, decodeGifFrames, encodeGif, encodeGifFramesToMp4, rgbaToCanvas } from '../lib/audioWork';
import { epubToPdf } from '../lib/convertEngine';
import { CaptionOverlay, CaptionControls, drawCaptionOnCanvas, preloadCaptionDrawing, defaultCaption, type CaptionState } from '../components/CaptionOverlay';
type Props = { tool: ToolDef };

/** Download + announce to the global DownloadBar (the old local helper only
 *  anchor-clicked, so the bar never appeared and tools looked broken). */
function dlBlob(blob: Blob, filename: string) {
  downloadBlob(blob, filename);
}

function dlText(text: string, filename: string, mime = 'text/plain') {
  dlBlob(new Blob([text], { type: mime }), filename);
}

/* ---------- Subtitle helpers ---------- */
interface SubCue { id: number; start: string; end: string; text: string; }

function timeToMs(t: string): number {
  const clean = t.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length === 3) {
    const [h, m, s] = parts;
    return Math.round((Number(h) * 3600 + Number(m) * 60 + Number(s)) * 1000);
  }
  if (parts.length === 2) {
    const [m, s] = parts;
    return Math.round((Number(m) * 60 + Number(s)) * 1000);
  }
  return 0;
}

function msToTime(ms: number, sep: ',' | '.' = ','): string {
  const clamped = Math.max(0, Math.round(ms));
  const h = Math.floor(clamped / 3600000);
  const m = Math.floor((clamped % 3600000) / 60000);
  const s = Math.floor((clamped % 60000) / 1000);
  const rem = clamped % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(rem).padStart(3, '0')}`;
}

function parseSubtitles(raw: string): SubCue[] {
  const cleaned = raw.replace(/\r\n/g, '\n').replace(/^WEBVTT[^\n]*\n+/, '').trim();
  if (!cleaned) return [];
  const blocks = cleaned.split(/\n{2,}/);
  const cues: SubCue[] = [];
  for (const blk of blocks) {
    const lines = blk.split('\n').filter(Boolean);
    const arrowIdx = lines.findIndex((l) => l.includes('-->'));
    if (arrowIdx === -1) continue;
    const [start, end] = lines[arrowIdx].split('-->').map((s) => s.trim().split(' ')[0]);
    const text = lines.slice(arrowIdx + 1).join('\n');
    cues.push({ id: cues.length + 1, start, end, text });
  }
  return cues;
}

function cuesToSrt(cues: SubCue[]): string {
  return cues.map((c, i) => `${i + 1}\n${msToTime(timeToMs(c.start), ',')} --> ${msToTime(timeToMs(c.end), ',')}\n${c.text}`).join('\n\n') + '\n';
}

function cuesToVtt(cues: SubCue[]): string {
  return 'WEBVTT\n\n' + cues.map((c) => `${msToTime(timeToMs(c.start), '.')} --> ${msToTime(timeToMs(c.end), '.')}\n${c.text}`).join('\n\n') + '\n';
}

/* ---------- WAV encoder ---------- */
function audioBufferToWav(buf: AudioBuffer): Blob {
  const numCh = buf.numberOfChannels;
  const sr = buf.sampleRate;
  const len = buf.length;
  const bytesPerSample = 2;
  const dataSize = len * numCh * bytesPerSample;
  const ab = new ArrayBuffer(44 + dataSize);
  const v = new DataView(ab);
  const ws = (off: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, 36 + dataSize, true); ws(8, 'WAVE');
  ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, numCh, true); v.setUint32(24, sr, true);
  v.setUint32(28, sr * numCh * bytesPerSample, true);
  v.setUint16(32, numCh * bytesPerSample, true); v.setUint16(34, 16, true);
  ws(36, 'data'); v.setUint32(40, dataSize, true);
  let offset = 44;
  for (let i = 0; i < len; i++) {
    for (let ch = 0; ch < numCh; ch++) {
      const s = Math.max(-1, Math.min(1, buf.getChannelData(ch)[i]));
      v.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

/* ---------- Minimal MIDI Type-0 Writer ---------- */
function buildMidiFile(notes: { note: number; startTick: number; durTick: number }[], bpm = 120): Uint8Array {
  const tpq = 480;
  const tempo = Math.round(60000000 / bpm);
  const events: { tick: number; bytes: number[] }[] = [
    { tick: 0, bytes: [0xFF, 0x51, 0x03, (tempo >> 16) & 0xFF, (tempo >> 8) & 0xFF, tempo & 0xFF] },
  ];
  for (const n of notes) {
    events.push({ tick: n.startTick, bytes: [0x90, n.note & 0x7F, 96] });
    events.push({ tick: n.startTick + Math.max(60, n.durTick), bytes: [0x80, n.note & 0x7F, 0] });
  }
  events.sort((a, b) => a.tick - b.tick);
  const track: number[] = [];
  let prev = 0;
  const writeVar = (val: number) => {
    let buf = val & 0x7F;
    while ((val >>= 7) > 0) { buf <<= 8; buf |= 0x80; buf += (val & 0x7F); }
    while (true) { track.push(buf & 0xFF); if (buf & 0x80) buf >>= 8; else break; }
  };
  for (const ev of events) {
    writeVar(Math.max(0, ev.tick - prev));
    prev = ev.tick;
    track.push(...ev.bytes);
  }
  track.push(0x00, 0xFF, 0x2F, 0x00);
  const header = [0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, (tpq >> 8) & 0xFF, tpq & 0xFF];
  const trkHdr = [0x4D, 0x54, 0x72, 0x6B, (track.length >> 24) & 0xFF, (track.length >> 16) & 0xFF, (track.length >> 8) & 0xFF, track.length & 0xFF];
  return new Uint8Array([...header, ...trkHdr, ...track]);
}

/* ---------- Real Vector Image Tracer (Quantized Color Region Runs -> SVG Paths) ---------- */
function traceImageToSvg(img: HTMLImageElement, maxColors: number, detailScale: number): string {
  const w = Math.min(240, Math.max(48, Math.round(img.width * detailScale)));
  const h = Math.min(240, Math.max(48, Math.round(img.height * detailScale)));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const step = Math.max(16, Math.round(256 / Math.cbrt(Math.max(2, maxColors))));
  const groups = new Map<string, string[]>();
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      const i = (y * w + x) * 4;
      const a = data[i + 3];
      if (a < 40) { x++; continue; }
      const r = Math.min(255, Math.round(data[i] / step) * step);
      const g = Math.min(255, Math.round(data[i + 1] / step) * step);
      const b = Math.min(255, Math.round(data[i + 2] / step) * step);
      const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      let run = 1;
      while (x + run < w) {
        const j = (y * w + x + run) * 4;
        if (data[j + 3] < 40) break;
        const r2 = Math.min(255, Math.round(data[j] / step) * step);
        const g2 = Math.min(255, Math.round(data[j + 1] / step) * step);
        const b2 = Math.min(255, Math.round(data[j + 2] / step) * step);
        if (r2 !== r || g2 !== g || b2 !== b) break;
        run++;
      }
      if (!groups.has(hex)) groups.set(hex, []);
      groups.get(hex)!.push(`M${x} ${y}h${run}v1h-${run}z`);
      x += run;
    }
  }
  const paths = Array.from(groups.entries())
    .map(([fill, d]) => `  <path fill="${fill}" d="${d.join('')}"/>`)
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${img.width}" height="${img.height}" shape-rendering="crispEdges">\n${paths}\n</svg>`;
}

/* ---------- Real Binary PSD Composite Parser ---------- */
function parsePsdToCanvas(buf: ArrayBuffer): { canvas: HTMLCanvasElement; width: number; height: number; channels: number; depth: number; mode: string } {
  const v = new DataView(buf);
  const sig = String.fromCharCode(v.getUint8(0), v.getUint8(1), v.getUint8(2), v.getUint8(3));
  if (sig !== '8BPS') throw new Error('Not a valid Photoshop PSD file (missing 8BPS signature).');
  const channels = v.getUint16(12, false);
  const height = v.getUint32(14, false);
  const width = v.getUint32(18, false);
  const depth = v.getUint16(22, false);
  const colorMode = v.getUint16(24, false);
  const modes: Record<number, string> = { 0: 'Bitmap', 1: 'Grayscale', 2: 'Indexed', 3: 'RGB', 4: 'CMYK', 7: 'Multichannel', 8: 'Duotone', 9: 'Lab' };
  let off = 26;
  const colorModeLen = v.getUint32(off, false); off += 4 + colorModeLen;
  const imgResLen = v.getUint32(off, false); off += 4 + imgResLen;
  const layerLen = v.getUint32(off, false); off += 4 + layerLen;
  const compression = v.getUint16(off, false); off += 2;
  const pixels = width * height;
  const chanData: Uint8Array[] = [];
  if (compression === 0) {
    for (let ch = 0; ch < Math.min(channels, 4); ch++) {
      chanData.push(new Uint8Array(buf, off, pixels));
      off += pixels;
    }
  } else if (compression === 1) {
    const rowCounts: number[] = [];
    for (let i = 0; i < channels * height; i++) { rowCounts.push(v.getUint16(off, false)); off += 2; }
    const src = new Uint8Array(buf);
    for (let ch = 0; ch < Math.min(channels, 4); ch++) {
      const out = new Uint8Array(pixels);
      let dst = 0;
      for (let y = 0; y < height; y++) {
        const end = off + rowCounts[ch * height + y];
        while (off < end && dst < pixels) {
          const n = src[off] > 127 ? src[off] - 256 : src[off]; off++;
          if (n >= 0) {
            const cnt = n + 1;
            out.set(src.subarray(off, off + cnt), dst);
            off += cnt; dst += cnt;
          } else if (n !== -128) {
            const cnt = -n + 1;
            const val = src[off++];
            out.fill(val, dst, dst + cnt);
            dst += cnt;
          }
        }
      }
      chanData.push(out);
    }
  } else {
    throw new Error(`Unsupported PSD compression mode (${compression}). Save with "Maximize Compatibility" enabled.`);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(width, height);
  const d = imgData.data;
  for (let i = 0; i < pixels; i++) {
    if (colorMode === 1) {
      const g = chanData[0]?.[i] ?? 0;
      d[i * 4] = g; d[i * 4 + 1] = g; d[i * 4 + 2] = g; d[i * 4 + 3] = chanData[1]?.[i] ?? 255;
    } else if (colorMode === 4 && chanData.length >= 4) {
      const c = 1 - chanData[0][i] / 255, m = 1 - chanData[1][i] / 255, y = 1 - chanData[2][i] / 255, k = 1 - chanData[3][i] / 255;
      d[i * 4] = Math.round(255 * (1 - c) * (1 - k));
      d[i * 4 + 1] = Math.round(255 * (1 - m) * (1 - k));
      d[i * 4 + 2] = Math.round(255 * (1 - y) * (1 - k));
      d[i * 4 + 3] = 255;
    } else {
      d[i * 4] = chanData[0]?.[i] ?? 0;
      d[i * 4 + 1] = chanData[1]?.[i] ?? 0;
      d[i * 4 + 2] = chanData[2]?.[i] ?? 0;
      d[i * 4 + 3] = chanData[3]?.[i] ?? 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return { canvas, width, height, channels, depth, mode: modes[colorMode] || `Mode ${colorMode}` };
}

/* ---------- Simple HTML to Markdown converter ---------- */
function htmlToMd(html: string): string {
  return html
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n')
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
    .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
    .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Read a font's real family/style names from its `name` table (batch 33).
 *  font-viewer used to show only "X KB loaded" — the family name never
 *  appeared anywhere. Handles TTF/OTF (sfnt) and WOFF (zlib-compressed
 *  tables via DecompressionStream); WOFF2 uses Brotli, which browsers
 *  cannot inflate, so its name is honestly reported as unavailable. */
type FontMeta = { family: string; subfamily: string; full: string; ps: string };

function decodeNameString(bytes: Uint8Array, platform: number): string {
  try {
    if (platform === 3 || platform === 0) return new TextDecoder('utf-16be').decode(bytes);
    return new TextDecoder('windows-1252').decode(bytes);
  } catch {
    return Array.from(bytes).map((c) => (c >= 32 && c < 127 ? String.fromCharCode(c) : '')).join('');
  }
}

function parseNameTable(nameTable: Uint8Array): FontMeta | null {
  if (nameTable.length < 6) return null;
  const dv = new DataView(nameTable.buffer, nameTable.byteOffset, nameTable.byteLength);
  const count = dv.getUint16(2, false);
  const stringOffset = dv.getUint16(4, false);
  const byId = new Map<number, string>();
  for (let i = 0; i < count; i++) {
    const o = 6 + i * 12;
    if (o + 12 > nameTable.length) break;
    const platform = dv.getUint16(o, false);
    const nameId = dv.getUint16(o + 6, false);
    const length = dv.getUint16(o + 8, false);
    const offset = dv.getUint16(o + 10, false);
    const start = stringOffset + offset;
    if (start + length > nameTable.length) continue;
    // Prefer Windows Unicode names; keep the first usable value per ID.
    const value = decodeNameString(nameTable.slice(start, start + length), platform);
    if (!byId.has(nameId) || platform === 3) byId.set(nameId, value);
  }
  const family = byId.get(16) || byId.get(1) || '';
  if (!family) return null;
  return {
    family,
    subfamily: byId.get(17) || byId.get(2) || '',
    full: byId.get(4) || '',
    ps: byId.get(6) || '',
  };
}

export async function parseFontMeta(ab: ArrayBuffer): Promise<{ meta: FontMeta | null; note: string }> {
  const u8 = new Uint8Array(ab);
  if (u8.length < 12) return { meta: null, note: 'File too small to be a font.' };
  const tag = String.fromCharCode(...u8.slice(0, 4));
  const dv = new DataView(ab);
  if (tag === 'wOF2') {
    return { meta: null, note: 'WOFF2 uses Brotli compression, which browsers cannot inflate — the name table is unreadable here, but the preview is rendered in the font.' };
  }
  if (tag === 'wOFF') {
    const numTables = dv.getUint16(12, false);
    for (let i = 0; i < numTables; i++) {
      const o = 44 + i * 20;
      if (o + 20 > u8.length) break;
      const t = String.fromCharCode(...u8.slice(o, o + 4));
      if (t !== 'name') continue;
      const offset = dv.getUint32(o + 4, false);
      const compLength = dv.getUint32(o + 8, false);
      const origLength = dv.getUint32(o + 12, false);
      let table = u8.slice(offset, offset + compLength);
      if (compLength < origLength) {
        try {
          const ds = new DecompressionStream('deflate');
          const out = await new Response(new Blob([table as unknown as BlobPart]).stream().pipeThrough(ds)).arrayBuffer();
          table = new Uint8Array(out);
        } catch {
          return { meta: null, note: 'WOFF name table is compressed and could not be inflated.' };
        }
      }
      return { meta: parseNameTable(table), note: '' };
    }
    return { meta: null, note: 'No name table in this WOFF file.' };
  }
  // TTF / OTF (sfnt): 16-byte table records at offset 12.
  const numTables = dv.getUint16(4, false);
  for (let i = 0; i < numTables; i++) {
    const o = 12 + i * 16;
    if (o + 16 > u8.length) break;
    const t = String.fromCharCode(...u8.slice(o, o + 4));
    if (t !== 'name') continue;
    const offset = dv.getUint32(o + 8, false);
    const length = dv.getUint32(o + 12, false);
    return { meta: parseNameTable(u8.slice(offset, offset + length)), note: '' };
  }
  return { meta: null, note: 'No name table in this font file.' };
}

export default function HandoffMediaViewerTools({ tool }: Props) {
  const { slug, name } = tool;
  const [status, setStatus] = useState('');
  const { busy, begin: beginJob, end: endJob } = useBusyJob();

  /* === §1 SPEECH & SUBTITLES === */
  const [subInput, setSubInput] = useState(`1\n00:00:01,000 --> 00:00:04,500\nWelcome to ZeroPDF — 100% private in-browser tools.\n\n2\n00:00:05,000 --> 00:00:09,200\nEvery file stays on your device with zero uploads.`);
  const [shiftMs, setShiftMs] = useState(0);
  const [cues, setCues] = useState<SubCue[]>(() => parseSubtitles(slug === 'subtitle-translator' ? '1\n00:00:01,000 --> 00:00:04,500\nA short example caption.\n\n2\n00:00:05,000 --> 00:00:09,200\nEdit this text or import your own subtitles.' : `1\n00:00:01,000 --> 00:00:04,500\nWelcome to ZeroPDF — 100% private in-browser tools.\n\n2\n00:00:05,000 --> 00:00:09,200\nEvery file stays on your device with zero uploads.`));
  const [targetLang, setTargetLang] = useState('Spanish');
  const [subtitleReview, setSubtitleReview] = useState<SubtitleReview | null>(null);
  const [subtitleAck, setSubtitleAck] = useState(false);
  const [subtitleSending, setSubtitleSending] = useState(false);
  const [subtitleReading, setSubtitleReading] = useState(false);
  const translatorMounted = useRef(false);
  const subtitleReviewRef = useRef<SubtitleReview | null>(null);
  const subtitleJob = useRef<AbortController | null>(null);
  const subtitleImportId = useRef(0);
  const subtitleReadingRef = useRef(false);
  const subtitleExportRevision = useRef(0);
  const subtitleExportRevoke = useRef<(() => void) | null>(null);
  const renderedSubtitleExportRevision = subtitleExportRevision.current;

  const retireSubtitleExport = () => {
    subtitleExportRevision.current++;
    subtitleExportRevoke.current?.();
    subtitleExportRevoke.current = null;
  };

  useEffect(() => {
    if (slug !== 'subtitle-translator') return;
    translatorMounted.current = true;
    return () => {
      translatorMounted.current = false;
      subtitleImportId.current++;
      retireSubtitleExport();
      if (subtitleReviewRef.current) cancelSubtitleTranslation(subtitleReviewRef.current);
      subtitleReviewRef.current = null;
      subtitleJob.current?.abort();
    };
  }, [slug]);

  const cancelSubtitleReview = () => {
    if (subtitleReviewRef.current) cancelSubtitleTranslation(subtitleReviewRef.current);
    subtitleReviewRef.current = null;
    subtitleJob.current?.abort();
    setSubtitleReview(null);
    setSubtitleAck(false);
  };
  const updateSubtitleCues = (next: SubCue[]) => {
    if (slug === 'subtitle-translator') {
      cancelSubtitleReview();
      retireSubtitleExport();
      setStatus('Current cues edited locally.');
    }
    setCues(next);
  };
  const exportCurrentSubtitles = (asVtt: boolean, expectedRevision: number) => {
    const text = asVtt ? cuesToVtt(cues) : cuesToSrt(cues);
    const filename = asVtt ? 'edited-subtitles.vtt' : 'edited-subtitles.srt';
    const mime = asVtt ? 'text/vtt' : 'text/plain';
    if (slug !== 'subtitle-translator') {
      dlText(text, filename, mime);
      return;
    }
    const current = () => translatorMounted.current && !subtitleReadingRef.current &&
      expectedRevision === subtitleExportRevision.current;
    if (!current()) return;
    const previous = subtitleExportRevoke.current;
    const revoke = downloadBlobWithRevocation(new Blob([text], { type: mime }), filename);
    // A synchronous download-bar listener may have changed the selected cues.
    if (!current()) {
      revoke();
      return;
    }
    subtitleExportRevoke.current = revoke;
    previous?.();
  };
  const [ttsText, setTtsText] = useState('Welcome to ZeroPDF. Type or paste any text here to listen instantly with natural browser voices.');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceIdx, setVoiceIdx] = useState(0);
  const [ttsRate, setTtsRate] = useState(1);
  const [ttsPitch, setTtsPitch] = useState(1);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recRef = useRef<any>(null);

  /* === §7 MEDIA & TRACING === */
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaFile2, setMediaFile2] = useState<File | null>(null);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [targetMb, setTargetMb] = useState(slug === 'compress-video-for-discord' ? 8 : 20);
  const [upscaleFactor, setUpscaleFactor] = useState<2 | 4>(2);
  const [sharpenAmt, setSharpenAmt] = useState(0.4);
  const [pdfaFile, setPdfaFile] = useState<File | null>(null);
  const [pdfaDl, setPdfaDl] = useState<{ blob: Blob; name: string } | null>(null);
  const [pdfaNote, setPdfaNote] = useState('');
  const [traceColors, setTraceColors] = useState(12);
  const [svgOut, setSvgOut] = useState('');
  const [bpmResult, setBpmResult] = useState<{ bpm: number; key: string; duration: string } | null>(null);
  const [collageLayout, setCollageLayout] = useState<'2x2' | '3x1' | '1+2' | '3x3'>('2x2');
  const [collageGap, setCollageGap] = useState(12);
  const [collageBg, setCollageBg] = useState('#ffffff');
  const [previewUrl, setPreviewUrl] = useState('');
  const [vocalWet, setVocalWet] = useState(1.0);
  const [noiseCutoff, setNoiseCutoff] = useState(140);

  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // image-upscaler, photo-collage-maker, psd-to-png only.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const psdCanvasRef = useRef<HTMLCanvasElement | null>(null);

  /* === §8 VIEWERS & PRO CONVERTERS === */
  const [viewerInfo, setViewerInfo] = useState<string>('');
  const [tableRows, setTableRows] = useState<string[][]>([]);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [textOut, setTextOut] = useState('');
  const [textIn, setTextIn] = useState('');
  const [ytUrl, setYtUrl] = useState('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  const [fontName, setFontName] = useState('');
  const [fontMeta, setFontMeta] = useState<FontMeta | null>(null);
  const [fontSample, setFontSample] = useState('The quick brown fox jumps over the lazy dog 0123456789');
  const [geoText, setGeoText] = useState(`{\n  "type": "FeatureCollection",\n  "features": [\n    { "type": "Feature", "properties": { "name": "Point A" }, "geometry": { "type": "Point", "coordinates": [88.3639, 22.5726] } },\n    { "type": "Feature", "properties": { "name": "Route" }, "geometry": { "type": "LineString", "coordinates": [[88.36, 22.57], [88.40, 22.59], [88.43, 22.56]] } }\n  ]\n}`);
  const [epubChapters, setEpubChapters] = useState<{ title: string; html: string }[]>([]);
  const [epubIdx, setEpubIdx] = useState(0);
  const [epubTheme, setEpubTheme] = useState<'light' | 'sepia' | 'dark'>('sepia');
  const [exportFile, setExportFile] = useState<{ url: string; name: string } | null>(null);
  const [dicomWin, setDicomWin] = useState(128);
  const [dicomLvl, setDicomLvl] = useState(128);
  const [niftiSlice, setNiftiSlice] = useState(0);
  const [niftiMax, setNiftiMax] = useState(0);
  const niftiVolRef = useRef<{ dims: number[]; data: Float32Array } | null>(null);
  const [stlRot, setStlRot] = useState({ rx: 0.45, ry: 0.65 });
  const stlTrisRef = useRef<number[][]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (slug === 'text-to-speech' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const load = () => setVoices(window.speechSynthesis.getVoices());
      load();
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, [slug]);

  /* Render STL wireframe when rotation changes */
  useEffect(() => {
    if ((slug !== 'stl-viewer' && slug !== 'step-viewer') || !stlTrisRef.current.length || !canvasRef.current) return;
    const canvas = canvasRef.current;
    if (renderWebGL2Mesh(canvas, stlTrisRef.current, stlRot.rx, stlRot.ry)) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#141311'; ctx.fillRect(0, 0, W, H);
    const tris = stlTrisRef.current;
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const t of tris) {
      for (let i = 0; i < 9; i += 3) {
        if (t[i] < minX) minX = t[i]; if (t[i] > maxX) maxX = t[i];
        if (t[i + 1] < minY) minY = t[i + 1]; if (t[i + 1] > maxY) maxY = t[i + 1];
        if (t[i + 2] < minZ) minZ = t[i + 2]; if (t[i + 2] > maxZ) maxZ = t[i + 2];
      }
    }
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
    const span = Math.max(1e-5, maxX - minX, maxY - minY, maxZ - minZ);
    const scale = Math.min(W, H) * 0.72 / span;
    const cosX = Math.cos(stlRot.rx), sinX = Math.sin(stlRot.rx);
    const cosY = Math.cos(stlRot.ry), sinY = Math.sin(stlRot.ry);
    const proj = (x: number, y: number, z: number) => {
      const dx = x - cx, dy = y - cy, dz = z - cz;
      const x1 = dx * cosY - dz * sinY;
      const z1 = dx * sinY + dz * cosY;
      const y2 = dy * cosX - z1 * sinX;
      return [W / 2 + x1 * scale, H / 2 - y2 * scale];
    };
    ctx.strokeStyle = '#d97757'; ctx.lineWidth = 0.7;
    const step = Math.max(1, Math.floor(tris.length / 8000));
    ctx.beginPath();
    for (let i = 0; i < tris.length; i += step) {
      const t = tris[i];
      const [x0, y0] = proj(t[0], t[1], t[2]);
      const [x1, y1] = proj(t[3], t[4], t[5]);
      const [x2, y2] = proj(t[6], t[7], t[8]);
      ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.closePath();
    }
    ctx.stroke();
  }, [stlRot, slug, viewerInfo]);

  /* Render NIfTI slice when slider changes */
  useEffect(() => {
    if (slug !== 'nifti-viewer' || !niftiVolRef.current || !canvasRef.current) return;
    const { dims, data } = niftiVolRef.current;
    const [nx, ny] = dims;
    const canvas = canvasRef.current;
    canvas.width = nx; canvas.height = ny;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(nx, ny);
    const sliceOff = niftiSlice * nx * ny;
    let mn = 1e9, mx = -1e9;
    for (let i = 0; i < nx * ny; i++) {
      const val = data[sliceOff + i] || 0;
      if (val < mn) mn = val; if (val > mx) mx = val;
    }
    const rng = Math.max(1e-6, mx - mn);
    for (let i = 0; i < nx * ny; i++) {
      const g = Math.max(0, Math.min(255, Math.round(((data[sliceOff + i] - mn) / rng) * 255)));
      img.data[i * 4] = g; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = g; img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [niftiSlice, slug, viewerInfo]);

  /* ================= §1 HANDLERS ================= */
  if (slug === 'srt-to-vtt' || slug === 'vtt-to-srt') {
    const isToVtt = slug === 'srt-to-vtt';
    const parsed = parseSubtitles(subInput);
    const converted = isToVtt ? cuesToVtt(parsed) : cuesToSrt(parsed);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn-secondary cursor-pointer text-xs">
            Load {isToVtt ? '.srt' : '.vtt'} File
            <input type="file" accept=".srt,.vtt,.txt" className="hidden" onChange={async (e) => {
              const f = e.currentTarget.files?.[0]; if (!f) return;
              setSubInput(await f.text()); setStatus(`Loaded ${f.name}`);
            }} />
          </label>
          <button className="btn-primary text-xs" onClick={() => dlText(converted, isToVtt ? 'subtitles.vtt' : 'subtitles.srt', isToVtt ? 'text/vtt' : 'text/plain')}>
            Download {isToVtt ? '.VTT' : '.SRT'} ({parsed.length} cues)
          </button>
          <button className="btn-secondary text-xs" onClick={() => { navigator.clipboard?.writeText?.(converted); setStatus('Copied to clipboard!'); }}>Copy Output</button>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-mono uppercase opacity-70">Input ({isToVtt ? 'SRT' : 'WebVTT'})</label>
            <textarea value={subInput} onInput={(e) => setSubInput(e.currentTarget.value)} rows={12} className="input-field w-full font-mono text-xs mt-1" />
          </div>
          <div>
            <label className="text-xs font-mono uppercase opacity-70">Converted ({isToVtt ? 'WebVTT' : 'SRT'})</label>
            <textarea readOnly value={converted} rows={12} className="input-field w-full font-mono text-xs mt-1" />
          </div>
        </div>
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'subtitle-editor' || slug === 'subtitle-translator') {
    const applyShift = (delta: number) => {
      setCues((prev) => prev.map((c) => ({ ...c, start: msToTime(timeToMs(c.start) + delta, ','), end: msToTime(timeToMs(c.end) + delta, ',') })));
      setStatus(`Shifted ${cues.length} cues by ${delta > 0 ? '+' : ''}${delta} ms.`);
    };
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn-secondary cursor-pointer text-xs">
            Import SRT / VTT
            <input type="file" accept=".srt,.vtt,.txt" className="hidden" onChange={async (e) => {
              const f = e.currentTarget.files?.[0]; if (!f) return;
              if (slug !== 'subtitle-translator') {
                const p = parseSubtitles(await f.text());
                setCues(p); setStatus(`Loaded ${p.length} cues from ${f.name}`);
                return;
              }
              // A new file invalidates approval immediately, before file.text().
              const id = ++subtitleImportId.current;
              subtitleReadingRef.current = true;
              setSubtitleReading(true);
              cancelSubtitleReview();
              retireSubtitleExport();
              setStatus('Reading subtitles in this browser…');
              try {
                const raw = await f.text();
                if (!translatorMounted.current || id !== subtitleImportId.current) return;
                const next = parseSubtitles(raw);
                setCues(next);
                setStatus('Loaded ' + next.length + ' cues locally.');
              } catch {
                if (translatorMounted.current && id === subtitleImportId.current) {
                  setStatus('Could not read the selected file. The current cues are unchanged.');
                }
              } finally {
                if (translatorMounted.current && id === subtitleImportId.current) {
                  subtitleReadingRef.current = false;
                  setSubtitleReading(false);
                }
              }
            }} />
          </label>
          {slug === 'subtitle-editor' ? (
            <>
              <input type="number" value={shiftMs} onInput={(e) => setShiftMs(Number(e.currentTarget.value))} className="input-field w-28 text-xs" placeholder="Shift ms" />
              <button className="btn-secondary text-xs" onClick={() => applyShift(shiftMs)}>Shift All Cues (ms)</button>
              <button className="btn-secondary text-xs" onClick={() => setCues([...cues, { id: cues.length + 1, start: '00:00:10,000', end: '00:00:13,000', text: 'New subtitle line' }])}>+ Add Cue</button>
            </>
          ) : (
            <>
              <select aria-label="Target language" value={targetLang} onChange={(e) => {
                cancelSubtitleReview();
                setTargetLang(e.currentTarget.value);
                setStatus('Target language changed. Review the current cues before sending.');
              }} className="input-field text-xs">
                {Object.keys(translationLanguages).map((l) => <option key={l}>{l}</option>)}
              </select>
              <button type="button" className="btn-secondary text-xs" aria-describedby="subtitle-send-disclosure"
                disabled={subtitleSending || subtitleReading || Boolean(subtitleReview)} onClick={() => {
                  if (!translatorMounted.current || subtitleJob.current || subtitleReadingRef.current || subtitleReviewRef.current) return;
                  const review = reviewSubtitleTranslation(cues, targetLang);
                  if (!review) return setStatus('Import or enter at least one nonblank cue first.');
                  subtitleReviewRef.current = review;
                  setSubtitleAck(false);
                  setSubtitleReview(review);
                }}>Review online translation</button>
              {subtitleSending && <button type="button" className="btn-secondary text-xs" onClick={() => {
                if (!subtitleJob.current || !subtitleReviewRef.current || subtitleJob.current.signal.aborted) return;
                cancelSubtitleReview();
                setStatus('Stopped sending further cues. Text already sent cannot be recalled. The current cues are unchanged.');
              }}>Stop sending</button>}
            </>
          )}
          <button className="btn-primary text-xs" disabled={slug === 'subtitle-translator' && subtitleReading} onClick={() => exportCurrentSubtitles(false, renderedSubtitleExportRevision)}>{slug === 'subtitle-translator' ? 'Export current SRT' : 'Export SRT'}</button>
          <button className="btn-secondary text-xs" disabled={slug === 'subtitle-translator' && subtitleReading} onClick={() => exportCurrentSubtitles(true, renderedSubtitleExportRevision)}>{slug === 'subtitle-translator' ? 'Export current VTT' : 'Export VTT'}</button>
        </div>
        {slug === 'subtitle-translator' && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs space-y-2">
            <p id="subtitle-send-disclosure">
              Importing, editing, and exporting happen in this browser. Online translation is optional and requires internet access.
              If you send the cues, their text and language choices go to the public LibreTranslate service at <strong>{subtitleTranslationHost}</strong>.
              The file, filename, and timing fields are not sent as separate data. Anything in the cue text below, including tags or timing-like text, will be sent.
              The service receives normal request information such as your IP address.
              Do not send confidential captions.
            </p>
            {subtitleReview && (
              <div className="space-y-2">
                <p>Send {subtitleReview.count} nonblank cue(s) from the text below for translation into {subtitleReview.target}.</p>
                <label className="flex items-start gap-2">
                  <input type="checkbox" checked={subtitleAck} disabled={subtitleSending} onChange={(e) => {
                    if (subtitleReviewRef.current !== subtitleReview || subtitleJob.current) return;
                    acknowledgeSubtitleTranslation(subtitleReview, e.currentTarget.checked);
                    setSubtitleAck(e.currentTarget.checked);
                  }} />
                  <span>I understand that the cue text will leave this device.</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-primary text-xs" disabled={!subtitleAck || subtitleSending || subtitleReading}
                    onClick={async () => {
                      if (!translatorMounted.current || !subtitleAck || subtitleReviewRef.current !== subtitleReview
                        || subtitleJob.current || subtitleReadingRef.current) return;
                      const controller = new AbortController();
                      subtitleJob.current = controller;
                      const isCurrent = () => translatorMounted.current && subtitleJob.current === controller &&
                        subtitleReviewRef.current === subtitleReview && !subtitleReadingRef.current && !controller.signal.aborted;
                      setSubtitleSending(true);
                      setStatus('Sending the reviewed cue text for online translation…');
                      try {
                        if (!isCurrent()) return;
                        const result = await sendReviewedSubtitleTranslation(subtitleReview, cues, targetLang, controller.signal, (url, options) => {
                          if (!isCurrent()) throw new Error('Translation approval changed.');
                          return fetch(url, options);
                        });
                        if (!isCurrent()) return;
                        subtitleReviewRef.current = null;
                        setSubtitleReview(null);
                        setSubtitleAck(false);
                        retireSubtitleExport();
                        setCues(result.cues);
                        setStatus('Updated ' + result.count + ' cue(s). Review the current text before exporting.');
                      } catch (error) {
                        if (isCurrent()) {
                          setStatus('Online translation failed. The current cues are unchanged. Choosing Send again will resend the reviewed cues, including any the service already received. ' +
                            (error instanceof Error ? error.message : ''));
                          // The same current snapshot and destination were already acknowledged.
                          // Renew only its local one-use ticket; retry still needs another Send click.
                          const same = reviewSubtitleTranslation(cues, targetLang);
                          if (same) {
                            acknowledgeSubtitleTranslation(same, true);
                            subtitleReviewRef.current = same;
                            setSubtitleReview(same);
                          }
                        }
                      } finally {
                        if (subtitleJob.current === controller) {
                          subtitleJob.current = null;
                          if (translatorMounted.current) setSubtitleSending(false);
                        }
                      }
                    }}>Send {subtitleReview.count} cue texts and translate</button>
                  <button type="button" className="btn-secondary text-xs" disabled={subtitleSending} onClick={cancelSubtitleReview}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        )}
        <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
          {cues.map((c, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs">
              <span className="col-span-1 font-mono opacity-60">#{idx + 1}</span>
              <input value={c.start} onInput={(e) => { const n = [...cues]; n[idx] = { ...c, start: e.currentTarget.value }; updateSubtitleCues(n); }} className="col-span-2 input-field font-mono text-xs" />
              <input value={c.end} onInput={(e) => { const n = [...cues]; n[idx] = { ...c, end: e.currentTarget.value }; updateSubtitleCues(n); }} className="col-span-2 input-field font-mono text-xs" />
              <input value={c.text} onInput={(e) => { const n = [...cues]; n[idx] = { ...c, text: e.currentTarget.value }; updateSubtitleCues(n); }} className="col-span-6 input-field text-xs" placeholder={slug === 'subtitle-translator' ? `Enter ${targetLang} translation...` : 'Subtitle text'} />
              <button className="col-span-1 text-rose-500 hover:underline" onClick={() => updateSubtitleCues(cues.filter((_, i) => i !== idx))}>✕</button>
            </div>
          ))}
        </div>
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'text-to-speech') {
    const speak = () => {
      if (!('speechSynthesis' in window)) return setStatus('Speech synthesis is not supported in this browser.');
      // Batch 33: a browser with no installed voices (e.g. headless Chromium)
      // silently swallows speak() — nothing plays and no event fires. Say so
      // plainly instead of looking like it is reading aloud.
      if (!window.speechSynthesis.getVoices().length) return setStatus('No speech voices are available in this browser, so nothing can be played here. Text-to-speech works in a desktop browser with installed voices — try Chrome on your device.');
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(ttsText);
      if (voices[voiceIdx]) u.voice = voices[voiceIdx];
      u.rate = ttsRate; u.pitch = ttsPitch;
      u.onstart = () => setStatus('Speaking...');
      u.onend = () => setStatus('Finished speaking.');
      u.onerror = (ev) => setStatus(`Speech failed (${(ev as SpeechSynthesisErrorEvent).error || 'no voice'}). Try another voice or browser.`);
      window.speechSynthesis.speak(u);
    };
    return (
      <div className="space-y-4">
        <textarea value={ttsText} onInput={(e) => setTtsText(e.currentTarget.value)} rows={6} className="input-field w-full text-sm" placeholder="Enter text to read aloud..." />
        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-mono uppercase opacity-70">Voice</span>
            <select value={voiceIdx} onChange={(e) => setVoiceIdx(Number(e.currentTarget.value))} className="input-field w-full">
              {voices.length ? voices.map((v, i) => <option key={i} value={i}>{v.name} ({v.lang})</option>) : <option value={0}>System Default Voice</option>}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-mono uppercase opacity-70">Speed: {ttsRate.toFixed(1)}x</span>
            <input type="range" min={0.5} max={2} step={0.1} value={ttsRate} onInput={(e) => setTtsRate(Number(e.currentTarget.value))} className="w-full" />
          </label>
          <label className="space-y-1">
            <span className="font-mono uppercase opacity-70">Pitch: {ttsPitch.toFixed(1)}</span>
            <input type="range" min={0.5} max={2} step={0.1} value={ttsPitch} onInput={(e) => setTtsPitch(Number(e.currentTarget.value))} className="w-full" />
          </label>
        </div>
        <div className="flex gap-2">
          <button className="btn-primary text-xs" onClick={speak}>▶ Speak Aloud</button>
          <button className="btn-secondary text-xs" onClick={() => { window.speechSynthesis?.pause(); setStatus('Paused.'); }}>⏸ Pause</button>
          <button className="btn-secondary text-xs" onClick={() => { window.speechSynthesis?.cancel(); setStatus('Stopped.'); }}>■ Stop</button>
        </div>
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'transcribe-audio' || slug === 'subtitle-generator') {
    const startLiveDictation = () => {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SR) return setStatus('Live browser speech recognition is available in Chrome/Edge/Safari. You can also upload an audio file below to auto-segment silence cues.');
      const r = new SR();
      r.continuous = true; r.interimResults = true;
      let startTs = Date.now();
      r.onresult = (ev: any) => {
        let full = '';
        const nextCues: SubCue[] = [];
        for (let i = 0; i < ev.results.length; i++) {
          const t = ev.results[i][0].transcript.trim();
          full += t + ' ';
          nextCues.push({ id: i + 1, start: msToTime(i * 4000, ','), end: msToTime((i + 1) * 4000 - 200, ','), text: t });
        }
        setTranscript(full.trim());
        if (nextCues.length) setCues(nextCues);
      };
      r.onend = () => { setRecording(false); setStatus(`Stopped (${Math.round((Date.now() - startTs) / 1000)}s).`); };
      recRef.current = r; r.start(); setRecording(true); setStatus('Listening via microphone...');
    };

    const analyzeAudioCues = async (file: File) => {
      await beginJob(); setStatus('Decoding audio to 16 kHz mono locally...');
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        const buf = await ctx.decodeAudioData(await file.arrayBuffer());
        const pcm = buf.getChannelData(0);
        setStatus('Loading on-device Whisper speech model (first run caches locally)...');
        try {
          const cdnUrl = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4';
          const tf: any = await (new Function('u', 'return import(u)'))(cdnUrl);
          let device: 'webgpu' | 'wasm' = 'wasm';
          let decDtype: 'q4f16' | 'q4' | 'q8' = 'q8';
          try {
            if ('gpu' in navigator) {
              const ad = await (navigator as any).gpu.requestAdapter();
              if (ad) {
                device = 'webgpu';
                decDtype = ad.features?.has('shader-f16') ? 'q4f16' : 'q4';
              }
            }
          } catch {}
          setStatus(`Transcribing speech locally (${device === 'webgpu' ? 'GPU accelerated' : 'CPU mode'})...`);
          const transcriber = await tf.pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', {
            device,
            dtype: { encoder_model: 'fp32', decoder_model_merged: decDtype },
          });
          setStatus('Transcribing speech on your device...');
          const res = await transcriber(pcm, { return_timestamps: true, chunk_length_s: 30, stride_length_s: 5 });
          const fullText = (res?.text || '').trim();
          setTranscript(fullText);
          const chunks = Array.isArray(res?.chunks) && res.chunks.length
            ? res.chunks.map((ch: any, idx: number) => ({
                id: idx + 1,
                start: msToTime((ch.timestamp?.[0] ?? idx * 3) * 1000, ','),
                end: msToTime((ch.timestamp?.[1] ?? (ch.timestamp?.[0] ?? idx * 3) + 3) * 1000, ','),
                text: (ch.text || '').trim(),
              }))
            : [{ id: 1, start: '00:00:00,000', end: msToTime(buf.duration * 1000, ','), text: fullText || '(No speech detected)' }];
          setCues(chunks);
          setStatus(`Transcribed ${buf.duration.toFixed(1)}s audio into ${chunks.length} timed subtitle cue(s).`);
        } catch {
          setStatus('Offline mode: Whisper model download unavailable. Use Live Mic Transcription above to dictate directly.');
        }
      } catch {
        setStatus('This file could not be decoded as audio. Please drop a valid MP3, WAV, FLAC, OGG, or MP4 file.');
      }
      endJob();
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <button className="btn-primary text-xs" onClick={recording ? () => recRef.current?.stop() : startLiveDictation}>
            {recording ? '■ Stop Live Dictation' : '● Start Live Mic Transcription'}
          </button>
          <label className="btn-secondary cursor-pointer text-xs">
            Upload Audio / Video to Auto-Cue
            <input type="file" accept="audio/*,video/*" className="hidden" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) analyzeAudioCues(f); }} />
          </label>
          <button className="btn-secondary text-xs" onClick={() => dlText(cuesToSrt(cues), 'captions.srt')}>Export SRT</button>
          <button className="btn-secondary text-xs" onClick={() => dlText(cuesToVtt(cues), 'captions.vtt', 'text/vtt')}>Export VTT</button>
          <button className="btn-secondary text-xs" onClick={() => dlText(transcript || cues.map((c) => c.text).join('\n'), 'transcript.txt')}>Export TXT</button>
        </div>
        <textarea value={transcript} onInput={(e) => setTranscript(e.currentTarget.value)} rows={5} className="input-field w-full text-sm" placeholder="Live transcript appears here, or edit detected caption segments below..." />
        <div className="space-y-1.5 max-h-60 overflow-y-auto">
          {cues.map((c, idx) => (
            <div key={idx} className="flex gap-2 text-xs">
              <span className="font-mono opacity-60 shrink-0 pt-2">{c.start} → {c.end}</span>
              <input value={c.text} onInput={(e) => { const n = [...cues]; n[idx] = { ...c, text: e.currentTarget.value }; setCues(n); }} className="input-field flex-1 text-xs" />
            </div>
          ))}
        </div>
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{busy ? 'Working... ' : ''}{status}</p>}
      </div>
    );
  }

  if (slug === 'add-subtitles-to-video') {
    const burnVideo = async () => {
      if (!mediaFile) return setStatus('Select a video file first.');
      await beginJob(); setStatus('Rendering burned-in subtitles in real time...');
      try {
        const parsed = parseSubtitles(subInput);
        const video = document.createElement('video');
        video.src = URL.createObjectURL(mediaFile);
        video.muted = true;
        await new Promise<void>((res) => { video.onloadedmetadata = () => res(); });
        const c = document.createElement('canvas');
        c.width = video.videoWidth || 640; c.height = video.videoHeight || 360;
        const ctx = c.getContext('2d')!;
        const stream = c.captureStream(25);
        const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : undefined });
        const chunks: Blob[] = [];
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        const done = new Promise<void>((res) => { rec.onstop = () => res(); });
        rec.start();
        await video.play();
        const draw = () => {
          if (video.paused || video.ended) { rec.stop(); return; }
          ctx.drawImage(video, 0, 0, c.width, c.height);
          const nowMs = video.currentTime * 1000;
          const active = parsed.find((q) => nowMs >= timeToMs(q.start) && nowMs <= timeToMs(q.end));
          if (active) {
            ctx.font = `bold ${Math.max(18, Math.round(c.height * 0.05))}px sans-serif`;
            ctx.textAlign = 'center';
            const lines = active.text.split('\n');
            lines.forEach((ln, idx) => {
              const y = c.height - 32 - (lines.length - 1 - idx) * 32;
              const tw = ctx.measureText(ln).width + 24;
              ctx.fillStyle = 'rgba(0,0,0,0.72)';
              ctx.fillRect(c.width / 2 - tw / 2, y - 24, tw, 32);
              ctx.fillStyle = '#ffffff';
              ctx.fillText(ln, c.width / 2, y);
            });
          }
          requestAnimationFrame(draw);
        };
        draw();
        await done;
        dlBlob(new Blob(chunks, { type: 'video/webm' }), 'video-subtitled.webm');
        setStatus('Burned-in subtitled video exported!');
      } catch (e: any) { setStatus(`Error: ${e.message}`); }
      endJob();
    };
    return (
      <div className="space-y-4">
        <input type="file" accept="video/*" onChange={(e) => setMediaFile(e.currentTarget.files?.[0] || null)} className="input-field w-full text-xs" />
        <textarea value={subInput} onInput={(e) => setSubInput(e.currentTarget.value)} rows={6} className="input-field w-full font-mono text-xs" placeholder="Paste SRT or WebVTT captions..." />
        <div className="flex gap-2">
          <button className="btn-primary text-xs" disabled={busy} onClick={burnVideo}>{busy ? 'Burning Subtitles...' : 'Burn Subtitles & Export Video'}</button>
          <button className="btn-secondary text-xs" onClick={() => dlText(cuesToVtt(parseSubtitles(subInput)), 'captions.vtt', 'text/vtt')}>Download Soft VTT Track</button>
        </div>
        {busy && <LoadingState status={status || 'Burning subtitles…'} variant="image" />}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  /* ================= §7 MEDIA & TRACING ================= */
  if (slug === 'mp4-to-mp3' || slug === 'video-to-mp3' || slug === 'm4a-to-mp3' || slug === 'audio-noise-remover' || slug === 'vocal-remover') {
    const processAudio = async () => {
      if (!mediaFile) return setStatus('Choose an audio or video file first.');
      await beginJob(); setStatus('Decoding and processing audio locally...');
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const decoded = await ctx.decodeAudioData(await mediaFile.arrayBuffer());
        const off = new OfflineAudioContext(decoded.numberOfChannels, decoded.length, decoded.sampleRate);
        const src = off.createBufferSource();
        src.buffer = decoded;
        if (slug === 'audio-noise-remover') {
          const hp = off.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = noiseCutoff;
          const lp = off.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7800;
          src.connect(hp); hp.connect(lp); lp.connect(off.destination);
          src.start();
          const rendered = await off.startRendering();
          const wav = audioBufferToWav(rendered);
          setPreviewUrl(URL.createObjectURL(wav));
          dlBlob(wav, `${mediaFile.name.replace(/\.[^.]+$/, '')}_denoised.wav`);
          setStatus(`Applied high-pass (${noiseCutoff}Hz) + hum suppression & exported WAV.`);
        } else if (slug === 'vocal-remover') {
          if (decoded.numberOfChannels < 2) throw new Error('Vocal karaoke extraction requires a stereo (2-channel) track.');
          const out = ctx.createBuffer(2, decoded.length, decoded.sampleRate);
          const L = decoded.getChannelData(0), R = decoded.getChannelData(1);
          const oL = out.getChannelData(0), oR = out.getChannelData(1);
          for (let i = 0; i < decoded.length; i++) {
            const diff = (L[i] - R[i]) * 0.5;
            oL[i] = L[i] * (1 - vocalWet) + diff * vocalWet;
            oR[i] = R[i] * (1 - vocalWet) + (-diff) * vocalWet;
          }
          const wav = audioBufferToWav(out);
          setPreviewUrl(URL.createObjectURL(wav));
          dlBlob(wav, `${mediaFile.name.replace(/\.[^.]+$/, '')}_karaoke.wav`);
          setStatus('Center-channel stereo karaoke extraction complete.');
        } else {
          try {
            const ff = await getLazyFFmpeg(setStatus);
            const inName = 'in_' + Date.now() + (mediaFile.name.slice(mediaFile.name.lastIndexOf('.')) || '.mp4');
            const outName = 'out_' + Date.now() + '.mp3';
            await ff.writeFile(inName, new Uint8Array(await mediaFile.arrayBuffer()));
            setStatus('Extracting high-speed MP3 audio locally...');
            await ff.exec(['-i', inName, '-vn', '-c:a', 'libmp3lame', '-q:a', '0', outName]);
            const mp3Data = await ff.readFile(outName);
            const mp3Blob = new Blob([mp3Data], { type: 'audio/mpeg' });
            setPreviewUrl(URL.createObjectURL(mp3Blob));
            dlBlob(mp3Blob, `${mediaFile.name.replace(/\.[^.]+$/, '')}.mp3`);
            setStatus(`Extracted true MP3 (${(mp3Blob.size / 1024).toFixed(1)} KB) locally!`);
            try { await ff.deleteFile(inName); await ff.deleteFile(outName); } catch {}
          } catch {
            // ffmpeg's libmp3lame path failed silently before — the tool then
            // exported a WAV while claiming MP3. Fall back to a real MP3
            // encoder (lamejs) first; WAV only as an honestly-labelled last resort.
            try {
              const mp3Blob = await encodeMp3(decoded, 320);
              setPreviewUrl(URL.createObjectURL(mp3Blob));
              dlBlob(mp3Blob, `${mediaFile.name.replace(/\.[^.]+$/, '')}.mp3`);
              setStatus(`Extracted true MP3 (${(mp3Blob.size / 1024).toFixed(1)} KB) locally (ffmpeg unavailable, used the built-in MP3 encoder).`);
            } catch {
              const wav = audioBufferToWav(decoded);
              setPreviewUrl(URL.createObjectURL(wav));
              dlBlob(wav, `${mediaFile.name.replace(/\.[^.]+$/, '')}_audio.wav`);
              setStatus(`MP3 encoding failed in this browser (both the built-in encoder and ffmpeg are unavailable) — exported uncompressed WAV audio (${decoded.duration.toFixed(1)}s) instead.`);
            }
          }
        }
      } catch (e: any) { setStatus(`Error: ${e.message}`); }
      endJob();
    };
    return (
      <div className="space-y-4">
        <input type="file" accept="audio/*,video/*" onChange={(e) => setMediaFile(e.currentTarget.files?.[0] || null)} className="input-field w-full text-xs" />
        {slug === 'audio-noise-remover' && (
          <label className="block text-xs">Low-cut rumble filter: {noiseCutoff} Hz
            <input type="range" min={60} max={400} value={noiseCutoff} onInput={(e) => setNoiseCutoff(Number(e.currentTarget.value))} className="w-full" />
          </label>
        )}
        {slug === 'vocal-remover' && (
          <label className="block text-xs">Center-channel removal strength: {Math.round(vocalWet * 100)}% (basic stereo karaoke mode)
            <input type="range" min={0} max={1} step={0.05} value={vocalWet} onInput={(e) => setVocalWet(Number(e.currentTarget.value))} className="w-full" />
          </label>
        )}
        <button className="btn-primary text-xs" disabled={busy} onClick={processAudio}>{busy ? 'Processing...' : `Run ${name}`}</button>
        {busy && <LoadingState status={status || 'Processing audio…'} variant="lines" />}
        {previewUrl && <audio controls src={previewUrl} className="w-full" />}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'bpm-detector' || slug === 'mp3-to-midi') {
    const analyze = async () => {
      if (!mediaFile) return setStatus('Upload an MP3/WAV audio file first.');
      await beginJob(); setStatus('Analyzing rhythm and pitch contour locally...');
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const buf = await ctx.decodeAudioData(await mediaFile.arrayBuffer());
        const data = buf.getChannelData(0);
        const sr = buf.sampleRate;
        // Energy onset peaks for BPM
        const hop = Math.floor(sr * 0.02);
        const energies: number[] = [];
        for (let i = 0; i + hop < data.length; i += hop) {
          let e = 0; for (let j = 0; j < hop; j++) e += data[i + j] * data[i + j];
          energies.push(e / hop);
        }
        const avgE = energies.reduce((a, b) => a + b, 0) / Math.max(1, energies.length);
        const peaks: number[] = [];
        for (let i = 1; i < energies.length - 1; i++) {
          if (energies[i] > avgE * 1.6 && energies[i] > energies[i - 1] && energies[i] > energies[i + 1]) {
            if (!peaks.length || i - peaks[peaks.length - 1] > 10) peaks.push(i);
          }
        }
        const diffs: number[] = [];
        for (let i = 1; i < peaks.length; i++) diffs.push((peaks[i] - peaks[i - 1]) * 0.02);
        diffs.sort((a, b) => a - b);
        const med = diffs.length ? diffs[Math.floor(diffs.length / 2)] : 0.5;
        let bpm = Math.round(60 / Math.max(0.2, med));
        while (bpm < 70) bpm *= 2;
        while (bpm > 180) bpm = Math.round(bpm / 2);
        // Real key estimation: chroma + Krumhansl-Schmuckler correlation.
        // The old code picked a key from the audio's average energy — an
        // energy-indexed list, i.e. fake. A single pure tone cannot give a
        // trustworthy key, so the status says so when chroma is dominated
        // by one pitch class.
        const chroma = computeChroma(data, sr);
        const keyInfo = estimateKey(chroma);
        const keyEst = keyInfo.key;
        setBpmResult({ bpm, key: keyEst, duration: `${buf.duration.toFixed(1)}s` });

        if (slug === 'mp3-to-midi') {
          // Autocorrelation single-melody pitch tracker -> Standard MIDI file
          const notes: { note: number; startTick: number; durTick: number }[] = [];
          const frame = 2048;
          const step = Math.floor(sr * 0.15);
          const maxFrames = Math.min(data.length - frame, sr * 45);
          for (let pos = 0; pos < maxFrames; pos += step) {
            let rms = 0; for (let k = 0; k < frame; k++) rms += data[pos + k] * data[pos + k];
            if (Math.sqrt(rms / frame) < 0.02) continue;
            let bestLag = 0, bestCorr = 0;
            const minLag = Math.floor(sr / 1000), maxLag = Math.floor(sr / 80);
            for (let lag = minLag; lag < Math.min(maxLag, frame / 2); lag++) {
              let corr = 0;
              for (let k = 0; k < frame / 2; k += 2) corr += data[pos + k] * data[pos + k + lag];
              if (corr > bestCorr) { bestCorr = corr; bestLag = lag; }
            }
            if (bestLag > 0) {
              const freq = sr / bestLag;
              const midi = Math.round(69 + 12 * Math.log2(freq / 440));
              if (midi >= 36 && midi <= 96) {
                const startTick = Math.round((pos / sr) * (bpm / 60) * 480);
                // Merge consecutive frames of the same note into one sustained
                // note — the old code wrote one 220-tick note per 150 ms frame,
                // so a held note came out as a stutter of repeated notes.
                const last = notes[notes.length - 1];
                const stepTicks = Math.round((step / sr) * (bpm / 60) * 480);
                if (last && last.note === midi && startTick - (last.startTick + last.durTick) <= stepTicks) {
                  last.durTick = Math.max(60, startTick + 220 - last.startTick);
                } else {
                  notes.push({ note: midi, startTick, durTick: 220 });
                }
              }
            }
          }
          const midBytes = buildMidiFile(notes, bpm);
          dlBlob(new Blob([midBytes], { type: 'audio/midi' }), `${mediaFile.name.replace(/\.[^.]+$/, '')}_melody.mid`);
          setStatus(`Extracted ${notes.length} monophonic melody notes at ~${bpm} BPM (key ${keyEst}${keyInfo.reliable ? '' : ' — low confidence: ' + keyInfo.reason}) and downloaded .mid file.`);
        } else {
          setStatus(`Detected ~${bpm} BPM (key ${keyEst}${keyInfo.reliable ? '' : ' — low confidence: ' + keyInfo.reason}).`);
        }
      } catch (e: any) { setStatus(`Error: ${e.message}`); }
      endJob();
    };
    return (
      <div className="space-y-4">
        <input type="file" accept="audio/*" onChange={(e) => setMediaFile(e.currentTarget.files?.[0] || null)} className="input-field w-full text-xs" />
        <button className="btn-primary text-xs" disabled={busy} onClick={analyze}>{busy ? 'Analyzing...' : slug === 'mp3-to-midi' ? 'Extract Melody to .MID' : 'Detect BPM & Key'}</button>
        {busy && <LoadingState status={status || 'Analysing audio…'} variant="cards" />}
        {bpmResult && (
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800"><div className="text-2xl font-bold">{bpmResult.bpm}</div><div className="text-xs opacity-60">Estimated BPM</div></div>
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800"><div className="text-2xl font-bold">{bpmResult.key}</div><div className="text-xs opacity-60">Estimated Key</div></div>
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800"><div className="text-2xl font-bold">{bpmResult.duration}</div><div className="text-xs opacity-60">Duration</div></div>
          </div>
        )}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'png-to-svg' || slug === 'jpg-to-svg' || slug === 'image-to-svg') {
    const runTrace = async () => {
      if (!mediaFile) return setStatus('Upload an image first.');
      await beginJob(); setStatus('Tracing color regions into vector SVG paths...');
      const img = new Image();
      img.src = URL.createObjectURL(mediaFile);
      await new Promise<void>((res) => { img.onload = () => res(); });
      const svg = traceImageToSvg(img, traceColors, 0.35);
      setSvgOut(svg);
      setStatus(`Vectorized into clean SVG paths (${(svg.length / 1024).toFixed(1)} KB).`);
      endJob();
    };
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3 items-center">
          <input type="file" accept="image/*" onChange={(e) => setMediaFile(e.currentTarget.files?.[0] || null)} className="input-field text-xs flex-1" />
          <label className="text-xs">Colors: {traceColors}
            <input type="range" min={2} max={32} value={traceColors} onInput={(e) => setTraceColors(Number(e.currentTarget.value))} className="ml-2 align-middle" />
          </label>
          <button className="btn-primary text-xs" disabled={busy} onClick={runTrace}>{busy ? 'Tracing...' : 'Trace to Vector SVG'}</button>
          {svgOut && <button className="btn-secondary text-xs" onClick={() => dlText(svgOut, 'traced-vector.svg', 'image/svg+xml')}>Download .SVG</button>}
        </div>
        {busy && <LoadingState status={status || 'Tracing image…'} variant="image" />}
        {svgOut && <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white flex justify-center max-h-96 overflow-auto" dangerouslySetInnerHTML={{ __html: svgOut }} />}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'image-upscaler' || slug === 'jxl-to-jpg' || slug === 'jpg-to-jxl') {
    const runImg = async () => {
      if (!mediaFile) return setStatus('Select an image file first.');
      await beginJob();
      try {
        if (slug === 'jpg-to-jxl') {
          // Batch 31: was emitting WebP with a .webp extension while
          // promising JXL. Real JPEG XL via the @jsquash/jxl WASM encoder
          // (single-thread build — no worker files to locate). The .wasm
          // comes from the jsDelivr npm mirror: the deploy script skips
          // .wasm files (the Pages direct-upload API only carries UTF-8
          // strings), so a same-origin path 404s to the homepage HTML and
          // WebAssembly.instantiate fails on "<!DO". Fixed by pointing
          // locateFile at jsDelivr, the pattern the ONNX runtime already
          // uses on this site.
          const img = new Image();
          img.src = URL.createObjectURL(mediaFile);
          await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('Browser could not natively decode this image format.')); });
          const c = document.createElement('canvas');
          c.width = img.width; c.height = img.height;
          const ctx = c.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, c.width, c.height);
          setStatus('Encoding JPEG XL (WASM encoder)…');
          const { initEmscriptenModule } = await import('@jsquash/jxl/utils.js');
          const { default: jxlEncFactory } = await import('@jsquash/jxl/codec/enc/jxl_enc.js');
          const { default: jxlEncWasmUrl } = await import('@jsquash/jxl/codec/enc/jxl_enc.wasm?url');
          const { defaultOptions } = await import('@jsquash/jxl/meta.js');
          const mod: any = await initEmscriptenModule(jxlEncFactory, undefined, { locateFile: () => jxlEncWasmUrl });
          const out = mod.encode(imageData.data, c.width, c.height, { ...defaultOptions, lossless: true, effort: 7 });
          if (!out) throw new Error('JPEG XL encoding failed.');
          const blob = new Blob([out as Uint8Array], { type: 'image/jxl' });
          // This browser cannot display .jxl in <img> — preview the same
          // pixels as JPEG so the user sees what was encoded.
          setPreviewUrl(c.toDataURL('image/jpeg', 0.9));
          dlBlob(blob, `${mediaFile.name.replace(/\.[^.]+$/, '')}_converted.jxl`);
          setStatus(`Exported ${c.width}×${c.height}px real JPEG XL (${(blob.size / 1024).toFixed(1)} KB .jxl — JXL codestream, not WebP).`);
          endJob();
          return;
        }
        let img: HTMLImageElement | null = null;
        try {
          img = new Image();
          img.src = URL.createObjectURL(mediaFile);
          await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('Browser could not natively decode this image format.')); });
        } catch (e) {
          // jxl-to-jpg bonus (same branch): Chrome cannot decode .jxl
          // natively — decode with the WASM JXL decoder instead.
          if (slug === 'jxl-to-jpg' && /\.jxl$/i.test(mediaFile.name)) {
            setStatus('Decoding JPEG XL (WASM decoder)…');
            const { initEmscriptenModule } = await import('@jsquash/jxl/utils.js');
            const { default: jxlDecFactory } = await import('@jsquash/jxl/codec/dec/jxl_dec.js');
            const { default: jxlDecWasmUrl } = await import('@jsquash/jxl/codec/dec/jxl_dec.wasm?url');
            const mod: any = await initEmscriptenModule(jxlDecFactory, undefined, { locateFile: () => jxlDecWasmUrl });
            const decoded = mod.decode(new Uint8Array(await mediaFile.arrayBuffer()));
            if (!decoded) throw new Error('Could not decode this .jxl file.');
            const c = document.createElement('canvas');
            c.width = decoded.width; c.height = decoded.height;
            c.getContext('2d')!.putImageData(decoded, 0, 0);
            const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.98));
            if (blob) {
              setPreviewUrl(URL.createObjectURL(blob));
              dlBlob(blob, `${mediaFile.name.replace(/\.[^.]+$/, '')}_converted.jpg`);
              setStatus(`Exported ${c.width}×${c.height}px JPEG (${(blob.size / 1024).toFixed(1)} KB) — decoded with the WASM JXL decoder.`);
            }
            endJob();
            return;
          }
          throw e;
        }
        const mult = slug === 'image-upscaler' ? upscaleFactor : 1;
        const c = document.createElement('canvas');
        c.width = img.width * mult; c.height = img.height * mult;
        const ctx = c.getContext('2d')!;
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, c.width, c.height);
        if (slug === 'image-upscaler' && sharpenAmt > 0) {
          ctx.globalAlpha = sharpenAmt * 0.25;
          ctx.filter = 'contrast(1.18)';
          ctx.drawImage(c, 0, 0);
          ctx.filter = 'none'; ctx.globalAlpha = 1;
        }
        const mime = 'image/jpeg';
        const ext = slug === 'image-upscaler' ? 'png' : 'jpg';
        // Burn the caption/signature into the upscaled output (conversions pass through untouched).
        if (slug === 'image-upscaler') {
          await preloadCaptionDrawing(caption);
          drawCaptionOnCanvas(ctx, caption, c.width, c.height);
        }
        const blob = await new Promise<Blob | null>((res) => c.toBlob(res, slug === 'image-upscaler' ? 'image/png' : mime, 0.98));
        if (blob) {
          setPreviewUrl(URL.createObjectURL(blob));
          dlBlob(blob, `${mediaFile.name.replace(/\.[^.]+$/, '')}_${slug === 'image-upscaler' ? `${mult}x` : 'converted'}.${ext}`);
          setStatus(`Exported ${c.width}×${c.height}px (${(blob.size / 1024).toFixed(1)} KB).`);
        }
      } catch (e: any) { setStatus(e.message); }
      endJob();
    };
    return (
      <div className="space-y-4">
        <input type="file" accept="image/*,.jxl" onChange={(e) => setMediaFile(e.currentTarget.files?.[0] || null)} className="input-field w-full text-xs" />
        {slug === 'image-upscaler' && (
          <div className="flex flex-wrap gap-3 items-center text-xs">
            <button className={upscaleFactor === 2 ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setUpscaleFactor(2)}>2× Upscale</button>
            <button className={upscaleFactor === 4 ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setUpscaleFactor(4)}>4× Upscale</button>
            <label>Edge Sharpen: {Math.round(sharpenAmt * 100)}% <input type="range" min={0} max={1} step={0.1} value={sharpenAmt} onInput={(e) => setSharpenAmt(Number(e.currentTarget.value))} /></label>
          </div>
        )}
        <button className="btn-primary text-xs" disabled={busy} onClick={runImg}>{busy ? 'Processing...' : slug === 'jpg-to-jxl' ? 'Encode JPEG XL & Download .jxl' : slug === 'jxl-to-jpg' ? 'Decode & Download JPG' : `Process & Download`}</button>
        {slug === 'image-upscaler' && mediaFile && <CaptionControls caption={caption} onChange={setCaption} />}
        {previewUrl && (slug === 'image-upscaler'
          ? <CaptionOverlay src={previewUrl} alt="Preview" caption={caption} onChange={setCaption} className="relative inline-block max-w-full rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden" />
          : <img src={previewUrl} alt="Preview" className="max-h-72 rounded-xl border border-neutral-200 dark:border-neutral-800" />)}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'photo-collage-maker') {
    const buildCollage = async () => {
      if (!mediaFiles.length) return setStatus('Upload 2 to 9 photos first.');
      const imgs = await Promise.all(mediaFiles.map((f) => new Promise<HTMLImageElement>((res) => { const im = new Image(); im.src = URL.createObjectURL(f); im.onload = () => res(im); })));
      const W = 1600, H = collageLayout === '3x1' ? 600 : 1600;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = collageBg; ctx.fillRect(0, 0, W, H);
      const drawCover = (im: HTMLImageElement, x: number, y: number, w: number, h: number) => {
        const s = Math.max(w / im.width, h / im.height);
        const sw = w / s, sh = h / s;
        ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
      };
      const g = collageGap;
      if (collageLayout === '2x2') {
        const cw = (W - g * 3) / 2, ch = (H - g * 3) / 2;
        imgs.slice(0, 4).forEach((im, i) => drawCover(im, g + (i % 2) * (cw + g), g + Math.floor(i / 2) * (ch + g), cw, ch));
      } else if (collageLayout === '3x1') {
        const cw = (W - g * 4) / 3, ch = H - g * 2;
        imgs.slice(0, 3).forEach((im, i) => drawCover(im, g + i * (cw + g), g, cw, ch));
      } else if (collageLayout === '1+2') {
        const leftW = (W - g * 3) * 0.58, rightW = W - g * 3 - leftW, rightH = (H - g * 3) / 2;
        if (imgs[0]) drawCover(imgs[0], g, g, leftW, H - g * 2);
        if (imgs[1]) drawCover(imgs[1], leftW + g * 2, g, rightW, rightH);
        if (imgs[2]) drawCover(imgs[2], leftW + g * 2, rightH + g * 2, rightW, rightH);
      } else {
        const cw = (W - g * 4) / 3, ch = (H - g * 4) / 3;
        imgs.slice(0, 9).forEach((im, i) => drawCover(im, g + (i % 3) * (cw + g), g + Math.floor(i / 3) * (ch + g), cw, ch));
      }
      // Burn the caption/signature into the collage export.
      await preloadCaptionDrawing(caption);
      drawCaptionOnCanvas(ctx, caption, W, H);
      c.toBlob((b) => { if (b) { setPreviewUrl(URL.createObjectURL(b)); dlBlob(b, `collage-${collageLayout}.png`); setStatus('Collage exported!'); } }, 'image/png');
    };
    return (
      <div className="space-y-4">
        <input type="file" accept="image/*" multiple onChange={(e) => setMediaFiles(Array.from(e.currentTarget.files || []))} className="input-field w-full text-xs" />
        <div className="flex flex-wrap gap-2 items-center text-xs">
          {(['2x2', '3x1', '1+2', '3x3'] as const).map((l) => (
            <button key={l} className={collageLayout === l ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setCollageLayout(l)}>{l} Grid</button>
          ))}
          <label>Gap: {collageGap}px <input type="range" min={0} max={40} value={collageGap} onInput={(e) => setCollageGap(Number(e.currentTarget.value))} /></label>
          <input type="color" value={collageBg} onInput={(e) => setCollageBg(e.currentTarget.value)} className="h-7 w-10 rounded" />
          <button className="btn-primary text-xs" onClick={buildCollage}>Create & Download Collage ({mediaFiles.length} photos)</button>
        </div>
        {mediaFiles.length > 0 && <CaptionControls caption={caption} onChange={setCaption} />}
        {previewUrl && <CaptionOverlay src={previewUrl} alt="Collage" caption={caption} onChange={setCaption} className="relative inline-block max-w-full rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden" />}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (['video-joiner', 'gif-to-mp4', 'webp-to-gif', 'gif-compressor', 'compress-video-for-discord', 'compress-video-for-email', 'add-audio-to-video'].includes(slug)) {
    const loadVideo = async (f: File): Promise<HTMLVideoElement> => {
      const video = document.createElement('video');
      video.muted = true;
      video.src = URL.createObjectURL(f);
      // The old code awaited onloadedmetadata with no onerror and no timeout,
      // so an image file (GIF/WebP) hung the tool forever with a spinner.
      return new Promise<HTMLVideoElement>((resolve, reject) => {
        const timer = window.setTimeout(() => reject(new Error(`"${f.name}" is not a video this tool can open (${f.type || 'unknown type'}). Use a video file (MP4/WebM/MOV), or for GIF/WebP use the image converters.`)), 15000);
        video.onloadedmetadata = () => { window.clearTimeout(timer); resolve(video); };
        video.onerror = () => { window.clearTimeout(timer); reject(new Error(`Could not open "${f.name}" as a video — the file may be corrupt or in an unsupported format.`)); };
      });
    };
    const runVideo = async () => {
      const files = slug === 'video-joiner' ? mediaFiles : mediaFile ? [mediaFile] : [];
      if (!files.length) return setStatus('Select input media file(s) first.');
      await beginJob(); setStatus('Encoding locally in your browser...');
      try {
        // --- GIF/WebP inputs never fire video onloadedmetadata: route them
        // through the image path instead of hanging. ---
        const isImageInput = (f: File) => f.type.startsWith('image/') || /\.(gif|webp)$/i.test(f.name);
        if (slug === 'gif-to-mp4' && isImageInput(files[0])) {
          const frames = await decodeGifFrames(await files[0].arrayBuffer());
          // Real MP4 first (WebCodecs H.264 + mp4-muxer, no ffmpeg needed).
          // The old code always exported WebM while the tool promises MP4.
          const mp4 = await encodeGifFramesToMp4(frames);
          if (mp4) {
            dlBlob(mp4, `${files[0].name.replace(/\.[^.]+$/, '')}.mp4`);
            setStatus(`Converted ${frames.length} GIF frames to MP4 (${(mp4.size / 1024).toFixed(0)} KB).`);
            endJob();
            return;
          }
          // Fallback: WebM via MediaRecorder, labelled honestly.
          const c = document.createElement('canvas');
          c.width = frames[0].width; c.height = frames[0].height;
          const ctx = c.getContext('2d')!;
          const stream = c.captureStream(24);
          const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
          const chunks: Blob[] = [];
          rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
          const done = new Promise<void>((res) => { rec.onstop = () => res(); });
          rec.start();
          for (const fr of frames) {
            ctx.putImageData(new ImageData(fr.rgba as Uint8ClampedArray<ArrayBuffer>, fr.width, fr.height), 0, 0);
            await new Promise((r) => setTimeout(r, Math.max(20, fr.delayMs)));
          }
          rec.stop();
          await done;
          const out = new Blob(chunks, { type: 'video/webm' });
          dlBlob(out, `${files[0].name.replace(/\.[^.]+$/, '')}.webm`);
          setStatus(`Converted ${frames.length} GIF frames to video (${(out.size / 1024).toFixed(0)} KB). Note: this browser could not encode MP4 (WebCodecs H.264 unavailable), so it exported WebM instead — rename only if your player accepts it.`);
          endJob();
          return;
        }
        if (slug === 'webp-to-gif' && isImageInput(files[0])) {
          const img = new Image();
          img.src = URL.createObjectURL(files[0]);
          await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error(`Could not decode "${files[0].name}" as an image.`)); });
          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          c.getContext('2d')!.drawImage(img, 0, 0);
          const gifBlob = await encodeGif([{ canvas: c, delayMs: 100 }], { quality: 10 });
          dlBlob(gifBlob, `${files[0].name.replace(/\.[^.]+$/, '')}.gif`);
          setStatus(`Converted ${files[0].name} to GIF (${(gifBlob.size / 1024).toFixed(0)} KB).`);
          endJob();
          return;
        }
        if (slug === 'gif-compressor' && isImageInput(files[0])) {
          const frames = await decodeGifFrames(await files[0].arrayBuffer());
          const origSize = files[0].size;
          let scale = 1;
          let gifBlob: Blob | null = null;
          // Re-encode at shrinking scales until the output is smaller than
          // the input (or we hit the floor) — the old tool hung, and a
          // "compressor" must never return a bigger file without saying so.
          for (const s of [1, 0.75, 0.5, 0.35]) {
            scale = s;
            const encFrames = frames.map((fr) => {
              const src = rgbaToCanvas(fr.width, fr.height, fr.rgba);
              const c = document.createElement('canvas');
              c.width = Math.max(2, Math.round(fr.width * s));
              c.height = Math.max(2, Math.round(fr.height * s));
              c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height);
              return { canvas: c, delayMs: fr.delayMs };
            });
            gifBlob = await encodeGif(encFrames, { quality: 12 });
            if (gifBlob.size < origSize || s === 0.35) break;
          }
          if (!gifBlob) throw new Error('GIF re-encoding produced no output.');
          dlBlob(gifBlob, `${files[0].name.replace(/\.[^.]+$/, '')}_compressed.gif`);
          setStatus(`Compressed GIF: ${(origSize / 1024).toFixed(0)} KB → ${(gifBlob.size / 1024).toFixed(0)} KB (${Math.round((1 - gifBlob.size / origSize) * 100)}% smaller, scale ${scale}x).`);
          endJob();
          return;
        }
        if (isImageInput(files[0]) && slug !== 'video-joiner') {
          throw new Error(`"${files[0].name}" is an image, not a video. This tool needs a video file (MP4/WebM/MOV).`);
        }
        const video = await loadVideo(files[0]);
        const scale = (slug === 'compress-video-for-discord' || slug === 'compress-video-for-email') ? 0.75 : 1;
        const c = document.createElement('canvas');
        c.width = Math.max(320, Math.round((video.videoWidth || 640) * scale));
        c.height = Math.max(180, Math.round((video.videoHeight || 360) * scale));
        const ctx = c.getContext('2d')!;
        const stream = c.captureStream(24);
        // Bitrate derived from the SOURCE, not a fixed target: the old code
        // used a fixed target that produced output LARGER than the input.
        const duration = Math.max(1, video.duration || 10);
        const sourceBitrate = (files[0].size * 8) / duration;
        const capBitrate = (targetMb * 8 * 1024 * 1024) / duration;
        const bitrate = Math.max(250000, Math.round(Math.min(capBitrate, sourceBitrate * 0.7)));
        // add-audio-to-video: actually mux the audio track (the old code
        // accepted an audio file and then ignored it completely).
        let recordStream: MediaStream = stream;
        if (slug === 'add-audio-to-video' && mediaFile2) {
          const actx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const decoded = await actx.decodeAudioData(await mediaFile2.arrayBuffer());
          const audioSrc = actx.createBufferSource();
          audioSrc.buffer = decoded;
          const dest = actx.createMediaStreamDestination();
          audioSrc.connect(dest);
          audioSrc.start();
          recordStream = new MediaStream([...stream.getVideoTracks(), ...dest.stream.getAudioTracks()]);
        }
        const rec = new MediaRecorder(recordStream, { videoBitsPerSecond: bitrate });
        const chunks: Blob[] = [];
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        const done = new Promise<void>((res) => { rec.onstop = () => res(); });
        rec.start();
        for (const f of files) {
          const v = f === files[0] ? video : await loadVideo(f);
          await v.play();
          await new Promise<void>((res) => {
            const step = () => {
              if (v.paused || v.ended) return res();
              ctx.drawImage(v, 0, 0, c.width, c.height);
              requestAnimationFrame(step);
            };
            step();
          });
          if (f !== files[0]) v.pause();
        }
        rec.stop();
        await done;
        const out = new Blob(chunks, { type: 'video/webm' });
        const inSize = files.reduce((a, f) => a + f.size, 0);
        dlBlob(out, `${slug}-output.webm`);
        setStatus(`Exported ${(out.size / (1024 * 1024)).toFixed(2)} MB video (${c.width}×${c.height}) — input was ${(inSize / (1024 * 1024)).toFixed(2)} MB${out.size > inSize ? ' (larger than input: this browser re-encodes at a fixed quality, so shrinking further needs a smaller target size)' : ''}.`);
      } catch (e: any) { setStatus(`Error: ${e.message}`); }
      endJob();
    };
    return (
      <div className="space-y-4">
        <input type="file" accept="video/*,image/gif,image/webp" multiple={slug === 'video-joiner'} onChange={(e) => {
          const list = Array.from(e.currentTarget.files || []);
          setMediaFiles(list); setMediaFile(list[0] || null);
        }} className="input-field w-full text-xs" />
        {slug === 'add-audio-to-video' && (
          <input type="file" accept="audio/*" onChange={(e) => setMediaFile2(e.currentTarget.files?.[0] || null)} className="input-field w-full text-xs" />
        )}
        {(slug === 'compress-video-for-discord' || slug === 'compress-video-for-email') && (
          <div className="flex gap-2 text-xs">
            {(slug === 'compress-video-for-discord' ? [8, 25, 50] : [10, 20, 25]).map((mb) => (
              <button key={mb} className={targetMb === mb ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setTargetMb(mb)}>Target {mb} MB</button>
            ))}
          </div>
        )}
        <button className="btn-primary text-xs" disabled={busy} onClick={runVideo}>{busy ? 'Encoding...' : `Process ${name}`}</button>
        {busy && <LoadingState status={status || 'Encoding video…'} variant="image" />}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  /* ================= §8 PROFESSIONAL FILE VIEWERS & CONVERTERS ================= */
  if (slug === 'psd-to-png') {
    const loadPsd = async (f: File) => {
      await beginJob(); setStatus('Parsing PSD composite channels...');
      try {
        const res = parsePsdToCanvas(await f.arrayBuffer());
        psdCanvasRef.current = res.canvas;
        setViewerInfo(`${f.name} — ${res.width}×${res.height}px · ${res.channels} channels · ${res.depth}-bit · ${res.mode}`);
        res.canvas.toBlob((b) => { if (b) { setPreviewUrl(URL.createObjectURL(b)); setStatus('PSD rendered! Click Download PNG to save.'); } }, 'image/png');
      } catch (e: any) { setStatus(`PSD error: ${e.message}`); }
      endJob();
    };
    // Download burns the caption/signature into a fresh render of the stored
    // PSD canvas (the preview URL blob itself stays un-captioned).
    const downloadPsd = async () => {
      const src = psdCanvasRef.current;
      if (!src) return;
      const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(src, 0, 0);
      await preloadCaptionDrawing(caption);
      drawCaptionOnCanvas(ctx, caption, c.width, c.height);
      c.toBlob((b) => { if (b) dlBlob(b, 'converted-psd.png'); }, 'image/png');
    };
    return (
      <div className="space-y-4">
        <input type="file" accept=".psd" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) loadPsd(f); }} className="input-field w-full text-xs" />
        {viewerInfo && <p className="text-xs font-mono opacity-80">{viewerInfo}</p>}
        {previewUrl && <CaptionControls caption={caption} onChange={setCaption} />}
        {previewUrl && (
          <div className="space-y-2">
            <CaptionOverlay src={previewUrl} alt="PSD Preview" caption={caption} onChange={setCaption} className="relative inline-block max-w-full rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden" />
            <button type="button" onClick={downloadPsd} className="btn-primary text-xs">Download PNG</button>
          </div>
        )}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'stl-viewer' || slug === 'step-viewer') {
    const load3d = async (f: File) => {
      const ab = await f.arrayBuffer();
      const tris: number[][] = [];
      const txt = new TextDecoder().decode(ab.slice(0, Math.min(ab.byteLength, 200)));
      if (f.name.toLowerCase().endsWith('.obj')) {
        const lines = new TextDecoder().decode(ab).split('\n');
        const verts: number[][] = [];
        for (const l of lines) {
          if (l.startsWith('v ')) verts.push(l.trim().split(/\s+/).slice(1, 4).map(Number));
          else if (l.startsWith('f ')) {
            const idx = l.trim().split(/\s+/).slice(1).map((s) => parseInt(s.split('/')[0], 10) - 1);
            for (let i = 1; i + 1 < idx.length; i++) {
              const a = verts[idx[0]], b = verts[idx[i]], c = verts[idx[i + 1]];
              if (a && b && c) tris.push([...a, ...b, ...c]);
            }
          }
        }
      } else if (txt.trimStart().startsWith('solid ') && new TextDecoder().decode(ab).includes('facet normal')) {
        const full = new TextDecoder().decode(ab);
        const matches = [...full.matchAll(/vertex\s+([\deE.+\-]+)\s+([\deE.+\-]+)\s+([\deE.+\-]+)/g)];
        for (let i = 0; i + 2 < matches.length; i += 3) {
          tris.push([
            +matches[i][1], +matches[i][2], +matches[i][3],
            +matches[i + 1][1], +matches[i + 1][2], +matches[i + 1][3],
            +matches[i + 2][1], +matches[i + 2][2], +matches[i + 2][3],
          ]);
        }
      } else if (ab.byteLength > 84 && !f.name.toLowerCase().endsWith('.step') && !f.name.toLowerCase().endsWith('.stp')) {
        const dv = new DataView(ab);
        const count = dv.getUint32(80, true);
        let off = 84;
        for (let i = 0; i < count && off + 50 <= ab.byteLength; i++) {
          off += 12; // normal
          const t: number[] = [];
          for (let k = 0; k < 9; k++) { t.push(dv.getFloat32(off, true)); off += 4; }
          off += 2;
          tris.push(t);
        }
      } else {
        // STEP/IGES CARTESIAN_POINT cloud preview
        const full = new TextDecoder().decode(ab);
        const pts = [...full.matchAll(/CARTESIAN_POINT\s*\([^,]*,\s*\(\s*([\deE.+\-]+)\s*,\s*([\deE.+\-]+)\s*,\s*([\deE.+\-]+)\s*\)/g)].map((m) => [+m[1], +m[2], +m[3]]);
        for (let i = 0; i + 2 < pts.length; i += 3) tris.push([...pts[i], ...pts[i + 1], ...pts[i + 2]]);
      }
      stlTrisRef.current = tris;
      setViewerInfo(`${f.name} — ${tris.length.toLocaleString()} triangles/facets loaded. Drag sliders to orbit.`);
    };
    return (
      <div className="space-y-4">
        <input type="file" accept=".stl,.obj,.step,.stp,.iges,.igs" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) load3d(f); }} className="input-field w-full text-xs" />
        <div className="flex flex-wrap gap-4 text-xs">
          <label>Rotate X: <input type="range" min={-3.14} max={3.14} step={0.05} value={stlRot.rx} onInput={(e) => setStlRot((r) => ({ ...r, rx: Number(e.currentTarget.value) }))} /></label>
          <label>Rotate Y: <input type="range" min={-3.14} max={3.14} step={0.05} value={stlRot.ry} onInput={(e) => setStlRot((r) => ({ ...r, ry: Number(e.currentTarget.value) }))} /></label>
        </div>
        <canvas ref={canvasRef} width={720} height={420} className="w-full rounded-xl border border-neutral-800 bg-[#141311]" />
        {viewerInfo && <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">{viewerInfo}</p>}
      </div>
    );
  }

  if (slug === 'dxf-viewer' || slug === 'dwg-viewer' || slug === 'gerber-viewer') {
    const loadCad = async (f: File) => {
      const txt = await f.text();
      if (slug === 'dwg-viewer' && txt.startsWith('AC10')) {
        const ver = txt.slice(0, 6);
        setViewerInfo(`${f.name} — AutoCAD DWG binary detected (version ${ver}, ${(f.size / 1024).toFixed(1)} KB). For full vector drawing preview, export as ASCII DXF and drop here.`);
        return;
      }
      const lines = txt.split(/\r?\n/);
      const segs: [number, number, number, number][] = [];
      let entitySummary = '';
      if (slug === 'gerber-viewer') {
        let x = 0, y = 0;
        for (const ln of lines) {
          const mx = ln.match(/X(-?\d+)/), my = ln.match(/Y(-?\d+)/);
          const nx = mx ? Number(mx[1]) / 1000 : x;
          const ny = my ? Number(my[1]) / 1000 : y;
          if (ln.includes('D01')) segs.push([x, y, nx, ny]);
          else if (ln.includes('D03')) segs.push([nx - 0.5, ny, nx + 0.5, ny]);
          x = nx; y = ny;
        }
      } else {
        // DXF: group-code pairs; an entity starts at code 0. LINE, CIRCLE,
        // ARC, LWPOLYLINE, POLYLINE/VERTEX, ELLIPSE and POINT are drawn
        // (batch 33 — only LINE was parsed before, so a CIRCLE silently
        // vanished from the canvas and the SVG export).
        const pairs: [string, string][] = [];
        for (let i = 0; i + 1 < lines.length; i += 2) pairs.push([lines[i].trim(), lines[i + 1].trim()]);
        const counts: Record<string, number> = {};
        const addSeg = (a: number, b: number, c: number, d: number) => {
          if (Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && Number.isFinite(d)) segs.push([a, b, c, d]);
        };
        const polySegs = (pts: [number, number][], closed: boolean) => {
          for (let k = 0; k + 1 < pts.length; k++) addSeg(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]);
          if (closed && pts.length > 2) addSeg(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1]);
        };
        const arcSegs = (cx: number, cy: number, r: number, a0: number, a1: number) => {
          if (!(r > 0) || !Number.isFinite(cx) || !Number.isFinite(cy)) return;
          if (a1 <= a0) a1 += 360;
          const steps = Math.max(8, Math.min(128, Math.ceil(Math.abs(a1 - a0) / 6)));
          let prev: [number, number] | null = null;
          for (let s = 0; s <= steps; s++) {
            const a = ((a0 + (a1 - a0) * (s / steps)) * Math.PI) / 180;
            const p: [number, number] = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
            if (prev) addSeg(prev[0], prev[1], p[0], p[1]);
            prev = p;
          }
        };
        const get = (from: number, wanted: string): number => {
          for (let j = from + 1; j < pairs.length && pairs[j][0] !== '0'; j++) {
            if (pairs[j][0] === wanted) return Number(pairs[j][1]);
          }
          return NaN;
        };
        const getAll = (from: number, wanted: string): number[] => {
          const out: number[] = [];
          for (let j = from + 1; j < pairs.length && pairs[j][0] !== '0'; j++) {
            if (pairs[j][0] === wanted) out.push(Number(pairs[j][1]));
          }
          return out;
        };
        let polyPts: [number, number][] | null = null;
        let polyClosed = false;
        const flushPoly = () => { if (polyPts) { polySegs(polyPts, polyClosed); polyPts = null; } };
        for (let idx = 0; idx < pairs.length; idx++) {
          if (pairs[idx][0] !== '0') continue;
          const type = pairs[idx][1];
          if (type === 'LINE') {
            addSeg(get(idx, '10'), get(idx, '20'), get(idx, '11'), get(idx, '21'));
            counts.LINE = (counts.LINE || 0) + 1;
          } else if (type === 'CIRCLE') {
            arcSegs(get(idx, '10'), get(idx, '20'), get(idx, '40'), 0, 360);
            counts.CIRCLE = (counts.CIRCLE || 0) + 1;
          } else if (type === 'ARC') {
            arcSegs(get(idx, '10'), get(idx, '20'), get(idx, '40'), get(idx, '50'), get(idx, '51'));
            counts.ARC = (counts.ARC || 0) + 1;
          } else if (type === 'LWPOLYLINE') {
            const xs = getAll(idx, '10'), ys = getAll(idx, '20');
            polySegs(xs.map((x, k) => [x, ys[k] ?? 0] as [number, number]), (get(idx, '70') & 1) === 1);
            counts.LWPOLYLINE = (counts.LWPOLYLINE || 0) + 1;
          } else if (type === 'POLYLINE') {
            flushPoly();
            polyPts = [];
            polyClosed = (get(idx, '70') & 1) === 1;
            counts.POLYLINE = (counts.POLYLINE || 0) + 1;
          } else if (type === 'VERTEX') {
            if (polyPts) polyPts.push([get(idx, '10'), get(idx, '20')]);
          } else if (type === 'SEQEND') {
            flushPoly();
          } else if (type === 'ELLIPSE') {
            // Approximate with the major-axis radius (minor axis ignored).
            arcSegs(get(idx, '10'), get(idx, '20'), Math.hypot(get(idx, '11'), get(idx, '21')), 0, 360);
            counts.ELLIPSE = (counts.ELLIPSE || 0) + 1;
          } else if (type === 'POINT') {
            const x = get(idx, '10'), y = get(idx, '20');
            addSeg(x, y, x + 0.001, y);
            counts.POINT = (counts.POINT || 0) + 1;
          }
        }
        flushPoly();
        entitySummary = Object.entries(counts).map(([k, v]) => `${v} ${k.toLowerCase()}${v === 1 ? '' : 's'}`).join(', ');
      }
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (const [a, b, c, d] of segs) {
        minX = Math.min(minX, a, c); maxX = Math.max(maxX, a, c);
        minY = Math.min(minY, b, d); maxY = Math.max(maxY, b, d);
      }
      const vw = Math.max(1, maxX - minX), vh = Math.max(1, maxY - minY);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX - vw * 0.05} ${minY - vh * 0.05} ${vw * 1.1} ${vh * 1.1}" style="background:#111;width:100%;height:380px">${segs.slice(0, 15000).map(([a, b, c, d]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${slug === 'gerber-viewer' ? '#22c55e' : '#38bdf8'}" stroke-width="${Math.max(vw, vh) * 0.003}"/>`).join('')}</svg>`;
      setSvgOut(svg);
      setViewerInfo(`${f.name} — Parsed ${segs.length.toLocaleString()} vector segments${entitySummary ? ` (${entitySummary})` : ''}.`);
    };
    return (
      <div className="space-y-4">
        <div className="flex gap-2 items-center">
          <input type="file" accept=".dxf,.dwg,.gbr,.gtl,.gbl,.ger,.txt" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) loadCad(f); }} className="input-field flex-1 text-xs" />
          {svgOut && <button className="btn-primary text-xs" onClick={() => dlText(svgOut, `${slug}.svg`, 'image/svg+xml')}>Export SVG</button>}
        </div>
        {svgOut && <div className="rounded-xl overflow-hidden border border-neutral-800" dangerouslySetInnerHTML={{ __html: svgOut }} />}
        {viewerInfo && <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">{viewerInfo}</p>}
      </div>
    );
  }

  if (slug === 'dicom-viewer' || slug === 'nifti-viewer') {
    const loadMedical = async (f: File) => {
      try {
      const ab = await f.arrayBuffer();
      if (ab.byteLength < 352) throw new Error('File is too small to be a valid DICOM/NIfTI medical scan.');
      const dv = new DataView(ab);
      if (slug === 'nifti-viewer') {
        const nx = dv.getInt16(42, true), ny = dv.getInt16(44, true), nz = Math.max(1, dv.getInt16(46, true));
        const dtype = dv.getInt16(70, true);
        const voxOff = Math.max(352, Math.round(dv.getFloat32(108, true)));
        const count = nx * ny * nz;
        const out = new Float32Array(count);
        if (dtype === 16) out.set(new Float32Array(ab, voxOff, Math.min(count, Math.floor((ab.byteLength - voxOff) / 4))));
        else if (dtype === 4) { const s = new Int16Array(ab, voxOff, Math.min(count, Math.floor((ab.byteLength - voxOff) / 2))); for (let i = 0; i < s.length; i++) out[i] = s[i]; }
        else { const u = new Uint8Array(ab, voxOff, Math.min(count, ab.byteLength - voxOff)); for (let i = 0; i < u.length; i++) out[i] = u[i]; }
        niftiVolRef.current = { dims: [nx, ny, nz], data: out };
        setNiftiMax(nz - 1); setNiftiSlice(Math.floor(nz / 2));
        const dtName = ({ 0: 'unknown', 1: 'binary', 2: 'uint8', 4: 'int16', 8: 'int32', 16: 'float32', 32: 'complex64', 64: 'float64', 128: 'rgb24', 256: 'int8', 512: 'uint16', 768: 'uint32', 1024: 'int64', 1280: 'uint64', 1536: 'float128', 1792: 'complex128', 2048: 'complex256', 2304: 'rgba32' } as Record<number, string>)[dtype] ?? 'unknown';
        setViewerInfo(`${f.name} — NIfTI Volume ${nx}×${ny}×${nz} (datatype ${dtype} · ${dtName})`);
      } else {
        const u8 = new Uint8Array(ab);
        const isDcm = String.fromCharCode(u8[128], u8[129], u8[130], u8[131]) === 'DICM';
        // Locate pixel data or render raw 16-bit/8-bit tail
        const side = Math.min(512, Math.floor(Math.sqrt(Math.max(64, (ab.byteLength - 512) / 2))));
        const c = canvasRef.current!; c.width = side; c.height = side;
        const ctx = c.getContext('2d')!;
        const img = ctx.createImageData(side, side);
        const start = Math.max(0, ab.byteLength - side * side * 2);
        for (let i = 0; i < side * side; i++) {
          const raw = dv.getUint16(start + i * 2, true);
          const v = Math.max(0, Math.min(255, Math.round(((raw / 16) - (dicomLvl - dicomWin / 2)) / Math.max(1, dicomWin) * 255)));
          img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
        setViewerInfo(`${f.name} — ${isDcm ? 'Valid DICOM (DICM)' : 'Medical Binary'} · ${(ab.byteLength / 1024).toFixed(1)} KB`);
      }
      } catch { setViewerInfo(''); setStatus('This file is not a valid DICOM (.dcm) or NIfTI (.nii) medical volume.'); }
    };
    return (
      <div className="space-y-4">
        <input type="file" accept={slug === 'nifti-viewer' ? '.nii' : '.dcm,.dicom'} onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) loadMedical(f); }} className="input-field w-full text-xs" />
        {slug === 'nifti-viewer' && niftiMax > 0 && (
          <label className="block text-xs">Z-Slice: {niftiSlice + 1} / {niftiMax + 1} <input type="range" min={0} max={niftiMax} value={niftiSlice} onInput={(e) => setNiftiSlice(Number(e.currentTarget.value))} className="w-full" /></label>
        )}
        {slug === 'dicom-viewer' && (
          <div className="flex gap-4 text-xs">
            <label>Window: {dicomWin} <input type="range" min={10} max={512} value={dicomWin} onInput={(e) => setDicomWin(Number(e.currentTarget.value))} /></label>
            <label>Level: {dicomLvl} <input type="range" min={0} max={512} value={dicomLvl} onInput={(e) => setDicomLvl(Number(e.currentTarget.value))} /></label>
          </div>
        )}
        <canvas ref={canvasRef} width={384} height={384} className="max-w-md w-full rounded-xl border border-neutral-800 bg-black" />
        {viewerInfo && <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">{viewerInfo}</p>}
      </div>
    );
  }

  if (slug === 'gpx-viewer' || slug === 'geojson-editor') {
    const renderGeoSvg = (coords: [number, number][]) => {
      if (!coords.length) return '';
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (const [x, y] of coords) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
      const w = Math.max(0.001, maxX - minX), h = Math.max(0.001, maxY - minY);
      const pts = coords.map(([x, y]) => `${((x - minX) / w) * 560 + 20},${280 - ((y - minY) / h) * 240}`).join(' ');
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300" style="background:#141311;width:100%;height:280px"><polyline fill="none" stroke="#d97757" stroke-width="3" points="${pts}"/></svg>`;
    };
    // Batch 31: the old renderer only drew ONE polyline, so a single Point
    // (one coordinate) rendered as an empty dark map, and Polygons were
    // drawn as open lines. Points are circles, Polygons are filled shapes,
    // Multi* geometries are all drawn; a lone Point gets a small span so
    // it centres instead of collapsing to a corner.
    const renderGeoSvgFeatures = (geo: any): string => {
      const geoms: any[] = [];
      const collect = (g: any) => {
        if (!g) return;
        if (g.type === 'FeatureCollection') (g.features || []).forEach((f: any) => collect(f.geometry));
        else if (g.type === 'Feature') collect(g.geometry);
        else if (g.type === 'GeometryCollection') (g.geometries || []).forEach(collect);
        else if (g.type) geoms.push(g);
      };
      collect(geo);
      const pts: [number, number][] = [];
      const walk = (c: any) => {
        if (typeof c?.[0] === 'number' && typeof c?.[1] === 'number') pts.push([c[0], c[1]]);
        else if (Array.isArray(c)) c.forEach(walk);
      };
      geoms.forEach((g) => walk(g.coordinates));
      if (!pts.length) return '';
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (const [x, y] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
      if (maxX - minX < 1e-9) { minX -= 0.01; maxX += 0.01; }
      if (maxY - minY < 1e-9) { minY -= 0.01; maxY += 0.01; }
      const w = maxX - minX, h = maxY - minY;
      const X = (x: number) => ((x - minX) / w) * 560 + 20;
      const Y = (y: number) => 280 - ((y - minY) / h) * 240;
      const ring = (coords: [number, number][]) => coords.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ');
      const parts: string[] = [];
      for (const g of geoms) {
        if (g.type === 'Point') {
          const [x, y] = g.coordinates;
          parts.push(`<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="8" fill="#d97757" stroke="#fff" stroke-width="2"/>`);
        } else if (g.type === 'MultiPoint') {
          for (const [x, y] of g.coordinates) parts.push(`<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="7" fill="#d97757" stroke="#fff" stroke-width="2"/>`);
        } else if (g.type === 'LineString') {
          parts.push(`<polyline fill="none" stroke="#d97757" stroke-width="3" points="${ring(g.coordinates)}"/>`);
        } else if (g.type === 'MultiLineString') {
          for (const line of g.coordinates) parts.push(`<polyline fill="none" stroke="#d97757" stroke-width="3" points="${ring(line)}"/>`);
        } else if (g.type === 'Polygon') {
          parts.push(`<polygon fill="rgba(217,119,87,0.35)" stroke="#d97757" stroke-width="2" points="${ring(g.coordinates[0] || [])}"/>`);
        } else if (g.type === 'MultiPolygon') {
          for (const poly of g.coordinates) parts.push(`<polygon fill="rgba(217,119,87,0.35)" stroke="#d97757" stroke-width="2" points="${ring(poly[0] || [])}"/>`);
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300" style="background:#141311;width:100%;height:280px">${parts.join('')}</svg>`;
    };
    const loadGpx = async (f: File) => {
      const txt = await f.text();
      const doc = new DOMParser().parseFromString(txt, 'application/xml');
      const pts = Array.from(doc.querySelectorAll('trkpt')).map((el) => ({
        lat: Number(el.getAttribute('lat')), lon: Number(el.getAttribute('lon')),
        ele: Number(el.querySelector('ele')?.textContent || 0),
      }));
      let dist = 0, gain = 0;
      for (let i = 1; i < pts.length; i++) {
        const dLat = (pts[i].lat - pts[i - 1].lat) * Math.PI / 180;
        const dLon = (pts[i].lon - pts[i - 1].lon) * Math.PI / 180;
        const a = Math.sin(dLat / 2) ** 2 + Math.cos(pts[i - 1].lat * Math.PI / 180) * Math.cos(pts[i].lat * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
        dist += 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        if (pts[i].ele > pts[i - 1].ele) gain += pts[i].ele - pts[i - 1].ele;
      }
      setSvgOut(renderGeoSvg(pts.map((p) => [p.lon, p.lat])));
      setViewerInfo(`${f.name} — ${pts.length} trackpoints · Distance: ${dist.toFixed(2)} km · Elevation Gain: +${Math.round(gain)} m`);
    };
    if (slug === 'geojson-editor') {
      let valid = true, featCount = 0, preview = '';
      try {
        const j = JSON.parse(geoText);
        const feats = j.type === 'FeatureCollection' ? j.features : [j];
        featCount = feats.length;
        preview = renderGeoSvgFeatures(j);
      } catch { valid = false; }
      return (
        <div className="space-y-4">
          <div className="flex gap-2">
            <button className="btn-primary text-xs" onClick={() => dlText(geoText, 'map.geojson', 'application/geo+json')}>Download .GeoJSON</button>
            <span className={`text-xs font-mono px-2 py-1 rounded ${valid ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>{valid ? `Valid GeoJSON (${featCount} features)` : 'Invalid JSON'}</span>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <textarea value={geoText} onInput={(e) => setGeoText(e.currentTarget.value)} rows={12} className="input-field font-mono text-xs" />
            <div className="rounded-xl overflow-hidden border border-neutral-800" dangerouslySetInnerHTML={{ __html: preview || '<div class="p-6 text-xs opacity-60">Add Point/LineString/Polygon features to preview geometry.</div>' }} />
          </div>
        </div>
      );
    }
    return (
      <div className="space-y-4">
        <input type="file" accept=".gpx,.tcx,.xml" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) loadGpx(f); }} className="input-field w-full text-xs" />
        {viewerInfo && <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">{viewerInfo}</p>}
        {svgOut && <div className="rounded-xl overflow-hidden border border-neutral-800" dangerouslySetInnerHTML={{ __html: svgOut }} />}
      </div>
    );
  }

  if (slug === 'epub-reader' || slug === 'epub-to-pdf' || slug === 'cbz-to-pdf') {
    const loadBook = async (f: File) => {
      await beginJob(); setStatus(`Unpacking ${f.name} locally...`);
      try {
        const zip = await JSZip.loadAsync(await f.arrayBuffer());
        if (slug === 'cbz-to-pdf') {
          const imgNames = Object.keys(zip.files).filter((n) => /\.(jpe?g|png)$/i.test(n) && !n.startsWith('__MACOSX')).sort();
          if (!imgNames.length) throw new Error('No JPG/PNG pages found inside archive.');
          const pdf = await PDFDocument.create();
          for (const nm of imgNames) {
            const bytes = await zip.files[nm].async('uint8array');
            const img = /\.png$/i.test(nm) ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
            const page = pdf.addPage([img.width, img.height]);
            page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
          }
          const out = await pdf.save();
          const pdfBlob = new Blob([new Uint8Array(out)], { type: 'application/pdf' });
          const pdfName = `${f.name.replace(/\.[^.]+$/, '')}.pdf`;
          dlBlob(pdfBlob, pdfName);
          setExportFile({ url: URL.createObjectURL(pdfBlob), name: pdfName });
          setStatus(`Converted ${imgNames.length} comic pages to PDF!`);
        } else {
          const htmlFiles = Object.keys(zip.files).filter((n) => /\.(x?html?|htm)$/i.test(n)).sort();
          const chs: { title: string; html: string }[] = [];
          for (const hf of htmlFiles) {
            const raw = await zip.files[hf].async('string');
            const bodyMatch = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
            chs.push({ title: hf.split('/').pop() || hf, html: bodyMatch ? bodyMatch[1] : raw });
          }
          setEpubChapters(chs); setEpubIdx(0);
          setStatus(`Loaded ${chs.length} chapters from ${f.name}.`);
          if (slug === 'epub-to-pdf') {
            // Shared converter: real text pages + the book's images embedded
            // (the old jsPDF path was plain-text-only, ~1–2 KB, images dropped).
            const out = await epubToPdf(f);
            const pdfBlob = new Blob([new Uint8Array(out)], { type: 'application/pdf' });
            const pdfName = `${f.name.replace(/\.epub$/i, '')}.pdf`;
            dlBlob(pdfBlob, pdfName);
            setExportFile({ url: URL.createObjectURL(pdfBlob), name: pdfName });
            setStatus(`Exported ${chs.length} chapters to PDF (${(out.byteLength / 1024).toFixed(0)} KB, images included)!`);
          }
        }
      } catch (e: any) { setStatus(`Error: ${e.message}`); }
      endJob();
    };
    const themeCls = epubTheme === 'dark' ? 'bg-neutral-900 text-neutral-100' : epubTheme === 'sepia' ? 'bg-[#f5ecd7] text-[#3a2f22]' : 'bg-white text-neutral-900';
    return (
      <div className="space-y-4">
        <input type="file" accept={slug === 'cbz-to-pdf' ? '.cbz,.zip' : '.epub'} onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) loadBook(f); }} className="input-field w-full text-xs" />
        {exportFile && (slug === 'epub-to-pdf' || slug === 'cbz-to-pdf') && (
          <a href={exportFile.url} download={exportFile.name} className="btn-primary text-xs inline-block">Download {exportFile.name}</a>
        )}
        {epubChapters.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2 items-center text-xs">
              <button className="btn-secondary text-xs" disabled={epubIdx === 0} onClick={() => setEpubIdx((i) => Math.max(0, i - 1))}>← Prev</button>
              <span className="font-mono">Chapter {epubIdx + 1} / {epubChapters.length}</span>
              <button className="btn-secondary text-xs" disabled={epubIdx >= epubChapters.length - 1} onClick={() => setEpubIdx((i) => i + 1)}>Next →</button>
              {(['light', 'sepia', 'dark'] as const).map((t) => <button key={t} className={epubTheme === t ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setEpubTheme(t)}>{t}</button>)}
            </div>
            <div className={`p-6 rounded-xl border border-neutral-300 max-h-[460px] overflow-y-auto prose prose-sm max-w-none ${themeCls}`} dangerouslySetInnerHTML={{ __html: epubChapters[epubIdx].html }} />
          </div>
        )}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'rar-extractor' || slug === '7z-extractor') {
    const inspectArchive = async (f: File) => {
      const ab = await f.arrayBuffer();
      const u8 = new Uint8Array(ab);
      const hex = Array.from(u8.slice(0, 8)).map((b) => b.toString(16).padStart(2, '0')).join(' ');
      if (u8[0] === 0x50 && u8[1] === 0x4B) {
        const zip = await JSZip.loadAsync(ab);
        const rows = Object.keys(zip.files).map((k) => [k, zip.files[k].dir ? 'Folder' : 'File']);
        setTableRows(rows);
        setStatus(`Opened ZIP container with ${rows.length} entries.`);
      } else {
        const sig = hex.startsWith('52 61 72 21') ? 'RAR Archive (RAR4/RAR5)' : hex.startsWith('37 7a bc af') ? '7-Zip (.7z) Archive' : `Binary Archive (${hex})`;
        setViewerInfo(`${f.name} — ${sig} · ${(f.size / 1024).toFixed(1)} KB`);
        setStatus(`Extracting ${sig} locally in your browser...`);
        try {
          const items = await extractArchiveWith7z(f);
          setTableRows(items.map((it) => [it.name, `${(it.bytes.byteLength / 1024).toFixed(1)} KB`]));
          if (items.length) {
            const outZip = new JSZip();
            items.forEach((it) => outZip.file(it.name, it.bytes));
            const zb = await outZip.generateAsync({ type: 'blob' });
            dlBlob(zb, `${f.name.replace(/\.[^.]+$/, '')}_extracted.zip`);
            setStatus(`Extracted ${items.length} file(s) from ${sig} and downloaded as ZIP!`);
          } else {
            setStatus(`No extractable files found in ${f.name} (encrypted archives require password removal first).`);
          }
        } catch {
          setStatus(`Verified ${sig} header locally. Archive could not be unpacked (may be encrypted or corrupted).`);
        }
      }
    };
    return (
      <div className="space-y-4">
        <input type="file" accept=".rar,.7z,.zip" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) inspectArchive(f); }} className="input-field w-full text-xs" />
        {viewerInfo && <p className="text-xs font-mono">{viewerInfo}</p>}
        {tableRows.length > 0 && (
          <div className="max-h-72 overflow-y-auto border border-neutral-200 dark:border-neutral-800 rounded-xl p-3 text-xs font-mono space-y-1">
            {tableRows.map((r, i) => <div key={i}>{r[1] === 'Folder' ? '📁' : '📄'} {r[0]}</div>)}
          </div>
        )}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'bank-statement-to-csv') {
    const extractBank = async (f: File) => {
      await beginJob(); setStatus('Extracting statement rows locally...');
      try {
        const doc = await loadPdfJs(new Uint8Array(await f.arrayBuffer()));
        const rows: string[][] = [['Page', 'Date', 'Description', 'Amount', 'Balance']];
        for (let p = 1; p <= doc.numPages; p++) {
          const page = await doc.getPage(p);
          const tc = await page.getTextContent();
          const byY = new Map<number, { x: number; s: string }[]>();
          for (const it of tc.items as any[]) {
            const y = Math.round(it.transform[5] / 4) * 4;
            if (!byY.has(y)) byY.set(y, []);
            byY.get(y)!.push({ x: it.transform[4], s: it.str });
          }
          const sortedY = Array.from(byY.keys()).sort((a, b) => b - a);
          for (const y of sortedY) {
            const line = byY.get(y)!.sort((a, b) => a.x - b.x).map((o) => o.s).join(' ').trim();
            const dm = line.match(/(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4}-\d{2}-\d{2})/);
            // Batch 33: the last amount on a statement line is the running
            // balance; the one before it (when present) is the transaction
            // amount. The old code put the balance in the Amount column
            // and left the transaction amount embedded in the Description.
            const amounts = [...line.matchAll(/[+-]?\$?\d{1,3}(?:,\d{3})*\.\d{2}/g)].map((m) => m[0]);
            const balance = amounts.length ? amounts[amounts.length - 1] : '';
            const txn = amounts.length > 1 ? amounts[amounts.length - 2] : '';
            let desc = line;
            if (dm) desc = desc.replace(dm[0], '');
            for (const a of amounts) desc = desc.replace(a, '');
            desc = desc.replace(/\s+/g, ' ').trim();
            if (dm || amounts.length) rows.push([String(p), dm?.[1] || '', desc, txn, balance]);
          }
        }
        setTableRows(rows);
        setStatus(`Extracted ${rows.length - 1} transaction rows across ${doc.numPages} page(s).`);
      } catch (e: any) { setStatus(`Error: ${e.message}`); }
      endJob();
    };
    const csv = tableRows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    return (
      <div className="space-y-4">
        <div className="flex gap-2 items-center">
          <input type="file" accept=".pdf" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) extractBank(f); }} className="input-field flex-1 text-xs" />
          {tableRows.length > 1 && <button className="btn-primary text-xs" onClick={() => dlText(csv, 'bank-statement.csv', 'text/csv')}>Download CSV</button>}
        </div>
        {tableRows.length > 0 && (
          <div className="overflow-x-auto max-h-80 border border-neutral-200 dark:border-neutral-800 rounded-xl">
            <table className="w-full text-xs"><tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {tableRows.slice(0, 100).map((r, i) => <tr key={i} className={i === 0 ? 'font-bold bg-neutral-100 dark:bg-neutral-900' : ''}>{r.map((c, j) => <td key={j} className="p-2">{c}</td>)}</tr>)}
            </tbody></table>
          </div>
        )}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'xlsx-to-csv' || slug === 'xlsx-viewer' || slug === 'json-to-excel') {
    if (slug === 'json-to-excel') {
      const exportXlsx = () => {
        try {
          const data = JSON.parse(textIn || '[{"Name":"Alice","Role":"Engineer","Score":98},{"Name":"Bob","Role":"Designer","Score":94}]');
          const arr = Array.isArray(data) ? data : [data];
          const ws = XLSX.utils.json_to_sheet(arr);
          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, 'Data');
          XLSX.writeFile(wb, 'data-export.xlsx');
          setStatus(`Exported ${arr.length} rows to data-export.xlsx!`);
        } catch (e: any) { setStatus(`Invalid JSON: ${e.message}`); }
      };
      return (
        <div className="space-y-4">
          <textarea value={textIn} onInput={(e) => setTextIn(e.currentTarget.value)} rows={10} className="input-field w-full font-mono text-xs" placeholder='[{"Name":"Alice","Role":"Engineer","Score":98}]' />
          <button className="btn-primary text-xs" onClick={exportXlsx}>Convert & Download .XLSX</button>
          {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
        </div>
      );
    }
    const loadXlsx = async (f: File) => {
      const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
      setSheetNames(wb.SheetNames);
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1 });
      setTableRows(rows.map((r) => r.map((c) => String(c ?? ''))));
      setTextOut(XLSX.utils.sheet_to_csv(ws));
      setStatus(`Loaded ${wb.SheetNames.length} sheet(s), ${rows.length} rows.`);
    };
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <input type="file" accept=".xlsx,.xls,.ods,.csv" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) loadXlsx(f); }} className="input-field flex-1 text-xs" />
          {textOut && <button className="btn-primary text-xs" onClick={() => dlText(textOut, 'converted.csv', 'text/csv')}>Download CSV</button>}
          {tableRows.length > 0 && <button className="btn-secondary text-xs" onClick={() => dlText(JSON.stringify(tableRows, null, 2), 'converted.json', 'application/json')}>Download JSON</button>}
        </div>
        {sheetNames.length > 0 && <p className="text-xs font-mono opacity-70">Sheets: {sheetNames.join(', ')}</p>}
        {tableRows.length > 0 && (
          <div className="overflow-x-auto max-h-80 border border-neutral-200 dark:border-neutral-800 rounded-xl">
            <table className="w-full text-xs"><tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {tableRows.slice(0, 120).map((r, i) => <tr key={i} className={i === 0 ? 'font-bold bg-neutral-100 dark:bg-neutral-900' : ''}>{r.map((c, j) => <td key={j} className="p-2">{c}</td>)}</tr>)}
            </tbody></table>
          </div>
        )}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'docx-to-markdown' || slug === 'markdown-to-docx') {
    if (slug === 'docx-to-markdown') {
      const loadDocx = async (f: File) => {
        try {
        const res = await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() });
        setTextOut(htmlToMd(res.value));
        setStatus(`Converted ${f.name} to clean Markdown.`);
        } catch { setTextOut(''); setStatus('This file does not appear to be a valid Word (.docx) document.'); }
      };
      return (
        <div className="space-y-4">
          <div className="flex gap-2">
            <input type="file" accept=".docx" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) loadDocx(f); }} className="input-field flex-1 text-xs" />
            {textOut && <button className="btn-primary text-xs" onClick={() => dlText(textOut, 'document.md', 'text/markdown')}>Download .MD</button>}
          </div>
          <textarea readOnly value={textOut} rows={12} className="input-field w-full font-mono text-xs" placeholder="Markdown output appears here..." />
          {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
        </div>
      );
    }
    const exportDocx = async () => {
      const src = textIn || '# Document Title\n\n## Overview\n\nWrite your **Markdown** here and export a clean Word .docx file.';
      const paras = src.split('\n').map((line) => {
        if (line.startsWith('# ')) return new Paragraph({ text: line.slice(2), heading: HeadingLevel.HEADING_1 });
        if (line.startsWith('## ')) return new Paragraph({ text: line.slice(3), heading: HeadingLevel.HEADING_2 });
        if (line.startsWith('### ')) return new Paragraph({ text: line.slice(4), heading: HeadingLevel.HEADING_3 });
        return new Paragraph({ children: [new TextRun(line.replace(/\*\*/g, ''))] });
      });
      const doc = new DocxDocument({ sections: [{ children: paras }] });
      const blob = await Packer.toBlob(doc);
      dlBlob(blob, 'document.docx');
      setStatus('Exported Word .docx file!');
    };
    return (
      <div className="space-y-4">
        <textarea value={textIn} onInput={(e) => setTextIn(e.currentTarget.value)} rows={10} className="input-field w-full font-mono text-xs" placeholder="# Heading&#10;&#10;Write Markdown here..." />
        <button className="btn-primary text-xs" onClick={exportDocx}>Convert & Download .DOCX</button>
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'pdf-to-pdfa') {
    const convertPdfA = async () => {
      if (!pdfaFile) return;
      await beginJob();
      setPdfaNote('');
      try {
        const bytes = new Uint8Array(await pdfaFile.arrayBuffer());
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const title = doc.getTitle() || pdfaFile.name.replace(/\.pdf$/i, '');
        doc.setTitle(title);
        doc.setProducer('ZeroPDF Archival Converter (PDF/A-1b)');
        doc.setCreator('ZeroPDF');
        const now = new Date();
        doc.setCreationDate(now);
        doc.setModificationDate(now);
        // XMP metadata: declares PDF/A-1b conformance (pdfaid:part=1,
        // pdfaid:conformance=B) — the old version wrote no XMP at all.
        const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const iso = now.toISOString();
        const xmp = `<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="ZeroPDF">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/" pdfaid:part="1" pdfaid:conformance="B"/>
  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${esc(title)}</rdf:li></rdf:Alt></dc:title></rdf:Description>
  <rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmp:CreatorTool="ZeroPDF" xmp:CreateDate="${iso}" xmp:ModifyDate="${iso}"/>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
        const xmpStream = doc.context.flateStream(new TextEncoder().encode(xmp), {
          Type: PDFName.of('Metadata'),
          Subtype: PDFName.of('XML'),
        });
        doc.catalog.set(PDFName.of('Metadata'), doc.context.register(xmpStream));
        // OutputIntent with a real sRGB ICC profile (DestOutputProfile) —
        // required by PDF/A-1b; the old version had no OutputIntent.
        const iccStream = doc.context.flateStream(srgbIccBytes(), { N: PDFNumber.of(3) });
        const intent = doc.context.obj({
          Type: PDFName.of('OutputIntent'),
          S: PDFName.of('GTS_PDFA1'),
          OutputConditionIdentifier: PDFString.of('sRGB IEC61966-2.1'),
          Info: PDFString.of('sRGB IEC61966-2.1'),
          DestOutputProfile: doc.context.register(iccStream),
        });
        doc.catalog.set(PDFName.of('OutputIntent'), doc.context.obj([doc.context.register(intent)]));
        const out = await doc.save({ useObjectStreams: false });
        const name = `${pdfaFile.name.replace(/\.pdf$/i, '')}_pdfa.pdf`;
        const blob = new Blob([out], { type: 'application/pdf' });
        setPdfaDl({ blob, name });
        dlBlob(blob, name);
        // Honest conformance note: PDF/A-1b also requires every font
        // embedded. Report the fonts that are NOT embedded.
        let note = `Saved PDF/A-1b file (${doc.getPageCount()} pages, XMP pdfaid:part=1/conformance=B, sRGB OutputIntent).`;
        try {
          const fa = await analyzePdfFull(bytes);
          const loose = fa.fonts.filter((f) => !f.embedded);
          note += loose.length
            ? ` Note: ${loose.length} font(s) are NOT embedded (${loose.map((f) => f.name).join(', ')}) — strict PDF/A-1b validators flag unembedded fonts.`
            : ' All fonts in this file are embedded — it should pass a strict PDF/A-1b check.';
        } catch { /* font report is best-effort */ }
        setPdfaNote(note);
        setStatus('PDF/A-1b conversion done.');
      } catch (e) {
        setStatus(`Conversion failed: ${(e as Error).message}`);
      } finally { endJob(); }
    };
    return (
      <div className="space-y-4">
        <input type="file" accept=".pdf" onChange={(e) => { const f = e.currentTarget.files?.[0] || null; setPdfaFile(f); setPdfaDl(null); setPdfaNote(''); }} className="input-field w-full text-xs" />
        {pdfaFile && <p className="text-xs">Selected: <strong>{pdfaFile.name}</strong></p>}
        <button type="button" className="btn-primary text-xs" disabled={!pdfaFile || busy} onClick={convertPdfA}>{busy ? 'Converting…' : 'Convert to PDF/A-1b'}</button>
        {pdfaDl && <button type="button" className="btn-primary text-xs" onClick={() => dlBlob(pdfaDl.blob, pdfaDl.name)}>Download {pdfaDl.name}</button>}
        {pdfaNote && <p className="text-xs text-neutral-600 dark:text-neutral-400">{pdfaNote}</p>}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'barcode-scanner') {
    const scanImg = async (f: File) => {
      // 1) Native detector (fast, Chrome/Edge) — but a "no barcode" from
      // it is not final: it may simply not support the barcode's format.
      if ('BarcodeDetector' in window) {
        try {
          const det = new (window as any).BarcodeDetector();
          const bmp = await createImageBitmap(f);
          const codes = await det.detect(bmp);
          if (codes.length) {
            setStatus(codes.map((c: any) => `${c.format}: ${c.rawValue}`).join(' | '));
            return;
          }
        } catch { /* fall through to ZXing */ }
      }
      // 2) ZXing fallback (batch 31 — was: "your browser does not expose
      // native BarcodeDetector" and nothing else). Bundled @zxing/browser
      // decodes 1D + 2D formats anywhere, including this browser.
      try {
        setStatus('Native scanner found nothing — trying the built-in ZXing decoder…');
        const { BrowserMultiFormatReader, BarcodeFormat } = await import('@zxing/browser');
        const reader = new BrowserMultiFormatReader();
        const url = URL.createObjectURL(f);
        try {
          const img = new Image();
          img.src = url;
          await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('Could not load the image.')); });
          const result = await reader.decodeFromImageElement(img);
          // getBarcodeFormat() returns the numeric enum (7 = EAN_13) —
          // print the name, not the number (batch 31: status read "7: …").
          const fmtNum = result.getBarcodeFormat();
          const fmtName = (BarcodeFormat as any)[fmtNum] || fmtNum;
          setStatus(`${fmtName}: ${result.getText()}`);
        } finally { URL.revokeObjectURL(url); }
      } catch (e: any) {
        setStatus(e?.name === 'NotFoundException'
          ? 'No barcode found in this image (tried the native scanner and the ZXing fallback).'
          : `Scanner error: ${e?.message || e}`);
      }
    };
    return (
      <div className="space-y-4">
        <input type="file" accept="image/*" capture="environment" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) scanImg(f); }} className="input-field w-full text-xs" />
        <input value={textIn} onInput={(e) => setTextIn(e.currentTarget.value)} className="input-field w-full font-mono text-xs" placeholder="Or enter EAN-13 / UPC-A digits to verify check digit..." />
        {textIn.replace(/\D/g, '').length >= 12 && (() => {
          const d = textIn.replace(/\D/g, '').split('').map(Number);
          const check = d.pop()!;
          const sum = d.reduce((acc, v, i) => acc + v * ((d.length - i) % 2 === 1 ? 3 : 1), 0);
          const expected = (10 - (sum % 10)) % 10;
          return <p className={`text-xs font-mono ${expected === check ? 'text-emerald-500' : 'text-rose-500'}`}>{expected === check ? '✓ Valid EAN/UPC Check Digit' : `✕ Invalid Check Digit (expected ${expected}, got ${check})`}</p>;
        })()}
        {status && <p className="text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'youtube-thumbnail-downloader') {
    const m = ytUrl.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/);
    const vid = m ? m[1] : (ytUrl.trim().length === 11 ? ytUrl.trim() : '');
    const sizes = [
      { label: 'Max Resolution HD (1280×720)', key: 'maxresdefault' },
      { label: 'Standard Definition (640×480)', key: 'sddefault' },
      { label: 'High Quality (480×360)', key: 'hqdefault' },
      { label: 'Medium Quality (320×180)', key: 'mqdefault' },
    ];
    return (
      <div className="space-y-4">
        <input value={ytUrl} onInput={(e) => setYtUrl(e.currentTarget.value)} className="input-field w-full text-sm" placeholder="Paste any YouTube video or Shorts URL..." />
        {vid ? (
          <div className="grid sm:grid-cols-2 gap-4">
            {sizes.map((s) => {
              const u = `https://i.ytimg.com/vi/${vid}/${s.key}.jpg`;
              return (
                <div key={s.key} className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-2">
                  <div className="text-xs font-semibold">{s.label}</div>
                  <img src={u} alt={s.label} className="w-full rounded-lg bg-black/10" />
                  <a href={u} target="_blank" rel="noopener noreferrer" download={`${vid}_${s.key}.jpg`} className="btn-primary text-xs inline-block">Open / Save JPG</a>
                </div>
              );
            })}
          </div>
        ) : <p className="text-xs opacity-60">Enter a valid YouTube URL or 11-character video ID.</p>}
      </div>
    );
  }

  if (slug === 'font-viewer') {
    const loadFont = async (f: File) => {
      try {
      const ab = await f.arrayBuffer();
      const fam = `ZeroFont_${Date.now()}`;
      const ff = new FontFace(fam, ab);
      await ff.load();
      (document.fonts as any).add(ff);
      setFontName(fam);
      // Batch 33: the family name used to appear nowhere — read it from
      // the font's own `name` table and show it above the preview.
      const { meta, note } = await parseFontMeta(ab);
      setFontMeta(meta);
      setViewerInfo(meta
        ? `${meta.family}${meta.subfamily ? ` ${meta.subfamily}` : ''} — ${f.name} (${(f.size / 1024).toFixed(1)} KB loaded)`
        : `${f.name} — ${(f.size / 1024).toFixed(1)} KB loaded (${note})`);
      } catch { setFontName(''); setFontMeta(null); setViewerInfo('This file is not a valid TTF, OTF, WOFF, or WOFF2 font file.'); }
    };
    return (
      <div className="space-y-4">
        <input type="file" accept=".ttf,.otf,.woff,.woff2" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) loadFont(f); }} className="input-field w-full text-xs" />
        <input value={fontSample} onInput={(e) => setFontSample(e.currentTarget.value)} className="input-field w-full text-sm" />
        {fontName && fontMeta && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
            <div className="text-base font-bold" style={{ fontFamily: fontName }}>{fontMeta.family}</div>
            <div className="text-xs text-neutral-500 pt-1">
              {[fontMeta.subfamily, fontMeta.full && fontMeta.full !== fontMeta.family ? fontMeta.full : '', fontMeta.ps ? `PostScript: ${fontMeta.ps}` : ''].filter(Boolean).join(' · ')}
            </div>
          </div>
        )}
        {fontName && (
          <div className="space-y-3 p-4 rounded-xl border border-neutral-200 dark:border-neutral-800" style={{ fontFamily: fontName }}>
            {[16, 24, 36, 52].map((sz) => <div key={sz} style={{ fontSize: `${sz}px` }} className="leading-tight truncate">{fontSample}</div>)}
            <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-13 gap-1 text-center text-lg">
              {'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*?'.split('').map((ch, i) => (
                <span key={i} className="p-1 rounded bg-neutral-100 dark:bg-neutral-900">{ch}</span>
              ))}
            </div>
          </div>
        )}
        {viewerInfo && <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">{viewerInfo}</p>}
      </div>
    );
  }

  return <div className="p-4 text-xs opacity-70">Ready to run {name} locally in your browser.</div>;
}
