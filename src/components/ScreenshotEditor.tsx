// Screenshot Editor — edit the EXISTING text inside a screenshot, like
// ClearCrowds' screenshot editor, but 100% local and free (no watermark,
// no paywall, no server round-trip).
//
// How it works, natively in our own code (spec only, no copied files —
// see ~/workspace/competitor-research/clearcrowds.com/EDITOR-SPEC.md):
//  1. Upload → Tesseract.js (lazy-loaded from jsDelivr on demand, same
//     CDN lazy-load pattern as imageEngine's onnxruntime) OCRs the image;
//     every detected text fragment becomes a clickable box on the canvas.
//  2. Click a fragment → edit dialog ("Replace with", font, size, weight,
//     colour). Apply erases the original glyphs by inpainting the box with
//     the median colour sampled from the box's border ring, then draws the
//     replacement in the matched size/colour.
//  3. Add text / shapes (rect, ellipse, line, arrow), drag to move.
//  4. Privacy blur / pixelate regions, crop (presets incl. passport sizes),
//     filters (brightness/contrast/saturate/grayscale/sepia).
//  5. Undo/redo, zoom, export PNG/JPG — free, no watermark on export.
//
// Limits, stated honestly: OCR runs on-device (eng only); font matching is
// approximate (size/weight/colour sampled, family chosen from Roboto /
// Inter / system sans); inpainting fills flat backgrounds cleanly and
// approximates busy ones. Server-side AI inpainting (what ClearCrowds
// does) is out of scope for a browser-only tool.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ToolDef } from '../data/tools';
import { DropZone } from './Layout';
import LoadingState from './LoadingState';
import { CaptionControls, defaultCaption, drawCaptionOnCanvas, type CaptionState } from './CaptionOverlay';
import { downloadBlob, formatBytes, stripExt } from '../lib/sanitize';
import { fileToImage } from '../lib/imageEngine';

const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
const TESSERACT_BASE = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/';
// The WASM core is NOT in the tesseract.js package — it lives in the separate
// tesseract.js-core package. Pointing corePath at dist/tesseract-core.wasm.js
// 404s and kills every recognition (found by live verification 2026-12-11).
const TESSERACT_CORE = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/tesseract-core.wasm.js';

interface OcrFragment {
  id: number;
  text: string;
  x: number; y: number; w: number; h: number; // image coords
  conf: number;
  medH?: number; // median word height — the true text size (box h can be inflated by a tall outlier word)
}

interface TextEdit {
  id: number;
  fragId: number;
  text: string;
  x: number; y: number; w: number; h: number;
  fontPx: number;
  weight: number;
  color: string;
  font: string;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
  bg: string; // inpaint colour sampled at apply time
}

interface AddedText {
  id: number;
  text: string;
  x: number; y: number; // centre, image coords
  fontPx: number;
  weight: number;
  color: string;
  font: string;
  italic: boolean;
  underline: boolean;
  align: 'center' | 'left' | 'right';
}

type ShapeKind = 'rect' | 'ellipse' | 'line' | 'arrow';
interface ShapeEl {
  id: number;
  kind: ShapeKind;
  x: number; y: number; w: number; h: number;
  fill: string;
  stroke: string;
  strokeW: number;
  filled: boolean;
}

interface BlurEl {
  id: number;
  x: number; y: number; w: number; h: number;
  mode: 'blur' | 'pixelate';
}

interface FilterState { brightness: number; contrast: number; saturate: number; grayscale: number; sepia: number; }
const DEFAULT_FILTER: FilterState = { brightness: 100, contrast: 100, saturate: 100, grayscale: 0, sepia: 0 };

interface EditorSnapshot {
  edits: TextEdit[];
  texts: AddedText[];
  shapes: ShapeEl[];
  blurs: BlurEl[];
  filter: FilterState;
  crop: { x: number; y: number; w: number; h: number } | null;
}

type Sel =
  | { kind: 'frag'; id: number }
  | { kind: 'text'; id: number }
  | { kind: 'shape'; id: number }
  | { kind: 'blur'; id: number }
  | null;

const FONTS = [
  { label: 'Roboto', value: 'Roboto, Arial, sans-serif' },
  { label: 'Inter', value: 'Inter, system-ui, sans-serif' },
  { label: 'System sans', value: 'system-ui, sans-serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Georgia (serif)', value: 'Georgia, serif' },
  { label: 'Monospace', value: 'ui-monospace, Menlo, monospace' },
];

let nextId = 1;

// --- Tesseract lazy load (script-tag injection, heic2any precedent) ---
let tessPromise: Promise<any> | null = null;
function loadTesseract(): Promise<any> {
  const w = window as unknown as { Tesseract?: any };
  if (w.Tesseract) return Promise.resolve(w.Tesseract);
  if (tessPromise) return tessPromise;
  tessPromise = new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = TESSERACT_URL;
    sc.onload = () => {
      const t = (window as unknown as { Tesseract?: any }).Tesseract;
      if (t) resolve(t);
      else reject(new Error('Tesseract failed to initialise'));
    };
    sc.onerror = () => reject(new Error('Could not load the text-recognition engine (check your connection)'));
    document.head.appendChild(sc);
  });
  return tessPromise;
}

function medianColor(samples: Array<[number, number, number]>): string {
  if (!samples.length) return '#ffffff';
  const ch = (i: number) => {
    const v = samples.map((s) => s[i]).sort((a, b) => a - b);
    return v[Math.floor(v.length / 2)];
  };
  return `rgb(${ch(0)}, ${ch(1)}, ${ch(2)})`;
}

// Median colour of the ring just OUTSIDE a box — the inpaint fill.
function sampleBorderColor(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, W: number, H: number): string {
  const pad = 3;
  const x0 = Math.max(0, Math.floor(x - pad));
  const y0 = Math.max(0, Math.floor(y - pad));
  const x1 = Math.min(W, Math.ceil(x + w + pad));
  const y1 = Math.min(H, Math.ceil(y + h + pad));
  const samples: Array<[number, number, number]> = [];
  try {
    const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    const bw = x1 - x0;
    const isRing = (px: number, py: number) => px < pad + 1 || py < pad + 1 || px >= bw - pad - 1 || py >= (y1 - y0) - pad - 1;
    for (let py = 0; py < y1 - y0; py++) {
      for (let px = 0; px < bw; px++) {
        if (!isRing(px, py)) continue;
        const i = (py * bw + px) * 4;
        samples.push([d[i], d[i + 1], d[i + 2]]);
      }
    }
  } catch {
    return '#ffffff';
  }
  return medianColor(samples);
}

// Text colour INSIDE a box: the colour most different from the surrounding
// background (the border-ring median, same as the inpaint fill). Works for
// dark text on light AND light text on dark. The old version always took the
// darkest third, which returns the BACKGROUND on dark screenshots and draws
// invisible near-black replacements (proven live 2026-12-11: "9"→"12" drawn
// #1f2124 on a dark notification shade — erased fine, replacement invisible).
function sampleTextColor(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, W: number, H: number): string {
  const bgRgb = sampleBorderColor(ctx, x, y, w, h, W, H);
  const m = bgRgb.match(/(\d+)[, ]+(\d+)[, ]+(\d+)/);
  const bg: [number, number, number] = m ? [+m[1], +m[2], +m[3]] : [255, 255, 255];
  const bgLum = 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2];
  const fallback = bgLum < 128 ? '#ffffff' : '#111111';
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w));
  const y1 = Math.min(H, Math.ceil(y + h));
  if (x1 <= x0 || y1 <= y0) return fallback;
  try {
    const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    const px: Array<{ dist: number; c: [number, number, number] }> = [];
    for (let i = 0; i < d.length; i += 16) {
      const r = d[i]; const g = d[i + 1]; const b = d[i + 2];
      const dr = r - bg[0]; const dg = g - bg[1]; const db = b - bg[2];
      px.push({ dist: dr * dr + dg * dg + db * db, c: [r, g, b] });
    }
    px.sort((a, b) => b.dist - a.dist);
    const maxDist = px.length ? px[0].dist : 0;
    // No pixel stands out from the background: no readable text in this box.
    if (maxDist < 30 * 30) return fallback;
    // Core glyph pixels only. A "farthest third" fails when the box is loose
    // around a small word (the third is mostly background, median = bg) —
    // threshold at half the max distance instead, so only glyph pixels count.
    const core = px.filter((p) => p.dist >= maxDist * 0.5);
    return medianColor(core.map((p) => p.c));
  } catch {
    return fallback;
  }
}

function rgbToHex(rgb: string): string {
  const m = rgb.match(/(\d+)[, ]+(\d+)[, ]+(\d+)/);
  if (!m) return '#111111';
  const h = (n: number) => n.toString(16).padStart(2, '0');
  return `#${h(+m[1])}${h(+m[2])}${h(+m[3])}`;
}

function medianNums(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

// Group OCR words on the same line into fragments (ClearCrowds shows
// phrases like "9 updates available", not single words).
function groupWords(words: any[]): OcrFragment[] {
  const ws = words
    .filter((w) => w && typeof w.text === 'string' && w.text.trim() && w.bbox)
    .map((w) => ({
      text: w.text.trim(),
      x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1,
      conf: typeof w.confidence === 'number' ? w.confidence : 60,
    }))
    .sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const frags: OcrFragment[] = [];
  for (const w of ws) {
    const h = w.y1 - w.y0;
    // Same-line merge: words are y0-sorted, so a word can arrive AFTER a
    // fragment it belongs to and sit to its LEFT (e.g. "9" sorts after
    // "updates" because the digit's y0 is a few px lower). The old code only
    // checked the last fragment and only to its right, so "9" never merged
    // into "9 updates available" — it stayed a lone fragment with a short
    // box, and its replacement rendered too small (fontPx from frag.h).
    // Scan recent fragments and merge on either side, keeping reading order.
    // Height-similarity guard: a junk word misread from a tall graphic
    // (e.g. "GC" from the Play icon, ~100px tall) must not join a ~40px
    // text line — it inflates the box and the font size (proven live
    // 2026-12-11: merged "GC 9 updates available", dialog Size 80px,
    // replacement 2.5–3x too large, running off the image edge).
    let target: (OcrFragment & { _y0: number; _y1: number; _x1: number; _hs: number[] }) | undefined;
    for (let i = frags.length - 1; i >= 0 && frags.length - i <= 8; i--) {
      const f = frags[i] as (OcrFragment & { _y0: number; _y1: number; _x1: number; _hs: number[] });
      const medH = medianNums(f._hs);
      const gap = w.x0 >= f._x1 ? w.x0 - f._x1 : f.x - w.x1;
      if (Math.abs(w.y0 - f._y0) < h * 0.6 && gap < h * 1.4 && gap >= -2 && h > medH * 0.45 && h < medH * 2.2) { target = f; break; }
    }
    if (target) {
      if (w.x0 < target.x) {
        target.text = `${w.text} ${target.text}`;
        target.w = target._x1 - w.x0;
        target.x = w.x0;
      } else {
        target.text = `${target.text} ${w.text}`;
        target.w = w.x1 - target.x;
      }
      target._x1 = Math.max(target._x1, w.x1);
      target._y0 = Math.min(target._y0, w.y0);
      target._y1 = Math.max(target._y1, w.y1);
      target.y = target._y0;
      target.h = target._y1 - target._y0;
      target.conf = Math.min(target.conf, w.conf);
      target._hs.push(h);
    } else {
      frags.push({ id: nextId++, text: w.text, x: w.x0, y: w.y0, w: w.x1 - w.x0, h, conf: w.conf, _y0: w.y0, _y1: w.y1, _x1: w.x1, _hs: [h] } as OcrFragment & { _y0: number; _y1: number; _x1: number; _hs: number[] });
    }
  }
  // medH = median word height: the true text size. The box h is the union
  // (inpaint + click target) and can be taller than the text; font size
  // must come from medH, never from a box inflated by one tall word.
  for (const f of frags as any[]) { f.medH = medianNums(f._hs); delete f._y0; delete f._y1; delete f._x1; delete f._hs; }
  return frags.filter((f) => f.w > 4 && f.h > 4);
}

export default function ScreenshotEditor({ tool }: { tool: ToolDef }) {
  const [files, setFiles] = useState<File[]>([]);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [frags, setFrags] = useState<OcrFragment[]>([]);
  const [ocrState, setOcrState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrNote, setOcrNote] = useState('');
  const [edits, setEdits] = useState<TextEdit[]>([]);
  const [texts, setTexts] = useState<AddedText[]>([]);
  const [shapes, setShapes] = useState<ShapeEl[]>([]);
  const [blurs, setBlurs] = useState<BlurEl[]>([]);
  const [filter, setFilter] = useState<FilterState>(DEFAULT_FILTER);
  const [crop, setCrop] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [sel, setSel] = useState<Sel>(null);
  const [mode, setMode] = useState<'select' | 'crop'>('select');
  const [editDraft, setEditDraft] = useState<{ fragId: number; text: string; fontPx: number; weight: number; color: string; font: string; italic: boolean; underline: boolean; align: 'left' | 'center' | 'right' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [zoom, setZoom] = useState(1);
  const [exportFmt, setExportFmt] = useState<'png' | 'jpg'>('png');
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const baseRef = useRef<HTMLImageElement | null>(null);
  const undoRef = useRef<EditorSnapshot[]>([]);
  const redoRef = useRef<EditorSnapshot[]>([]);
  const dragRef = useRef<{ kind: 'move' | 'crop'; id?: number; el?: 'text' | 'shape' | 'blur'; startX: number; startY: number; orig: any } | null>(null);
  const [undoDepth, setUndoDepth] = useState(0);
  const [redoDepth, setRedoDepth] = useState(0);
  const [dispW, setDispW] = useState(0);

  const snapshot = useCallback((): EditorSnapshot => ({ edits, texts, shapes, blurs, filter, crop }), [edits, texts, shapes, blurs, filter, crop]);
  const restore = useCallback((s: EditorSnapshot) => {
    setEdits(s.edits); setTexts(s.texts); setShapes(s.shapes); setBlurs(s.blurs); setFilter(s.filter); setCrop(s.crop);
  }, []);
  function pushHistory() {
    undoRef.current.push(snapshot());
    if (undoRef.current.length > 60) undoRef.current.shift();
    redoRef.current = [];
    setUndoDepth(undoRef.current.length);
    setRedoDepth(0);
  }
  function undo() {
    const prev = undoRef.current.pop();
    if (!prev) return;
    redoRef.current.push(snapshot());
    restore(prev);
    setUndoDepth(undoRef.current.length);
    setRedoDepth(redoRef.current.length);
  }
  function redo() {
    const next = redoRef.current.pop();
    if (!next) return;
    undoRef.current.push(snapshot());
    restore(next);
    setUndoDepth(undoRef.current.length);
    setRedoDepth(redoRef.current.length);
  }

  // Rendered (post-crop) size, for the display scale.
  const viewW = img ? (crop ? crop.w : img.naturalWidth) : 0;
  const viewH = img ? (crop ? crop.h : img.naturalHeight) : 0;

  // --- composite render: base -> filter -> crop -> inpainted text edits ->
  // --- blur regions -> added texts -> shapes. Same routine for preview
  // --- and export, so what you see is what downloads.
  const drawComposite = useCallback((ctx: CanvasRenderingContext2D, W: number, H: number, forExport: boolean) => {
    const base = baseRef.current;
    if (!base) return;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    const f = filter;
    ctx.filter = `brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturate}%) grayscale(${f.grayscale}%) sepia(${f.sepia}%)`;
    if (crop) {
      const sx = W / crop.w;
      ctx.scale(sx, sx);
      ctx.translate(-crop.x, -crop.y);
    }
    ctx.drawImage(base, 0, 0);
    ctx.filter = 'none';
    // Text replacements: erase original glyphs, draw the new text.
    for (const e of edits) {
      const pad = Math.max(2, Math.round(e.h * 0.08));
      ctx.fillStyle = e.bg;
      ctx.fillRect(e.x - pad, e.y - pad, e.w + pad * 2, e.h + pad * 2);
      ctx.font = `${e.italic ? 'italic ' : ''}${e.weight} ${e.fontPx}px ${e.font}`;
      ctx.fillStyle = e.color;
      ctx.textBaseline = 'middle';
      ctx.textAlign = e.align;
      const tx = e.align === 'left' ? e.x : e.align === 'right' ? e.x + e.w : e.x + e.w / 2;
      ctx.fillText(e.text, tx, e.y + e.h / 2);
      if (e.underline) {
        const tw = ctx.measureText(e.text).width;
        const ux = e.align === 'left' ? e.x : e.align === 'right' ? e.x + e.w - tw : e.x + e.w / 2 - tw / 2;
        ctx.fillRect(ux, e.y + e.h / 2 + e.fontPx * 0.42, tw, Math.max(1, e.fontPx * 0.05));
      }
    }
    // Blur / pixelate regions (blur only what is underneath). The read
    // from ctx.canvas needs canvas-pixel coords (the crop transform does
    // NOT apply to reads), while the draw-back uses image coords.
    const cs = crop ? W / crop.w : 1;
    const cox = crop ? crop.x : 0;
    const coy = crop ? crop.y : 0;
    for (const b of blurs) {
      const rx = Math.round((b.x - cox) * cs);
      const ry = Math.round((b.y - coy) * cs);
      const rw = Math.max(1, Math.round(b.w * cs));
      const rh = Math.max(1, Math.round(b.h * cs));
      const off = document.createElement('canvas');
      off.width = rw;
      off.height = rh;
      const octx = off.getContext('2d')!;
      octx.drawImage(ctx.canvas, rx, ry, rw, rh, 0, 0, rw, rh);
      if (b.mode === 'blur') {
        const tmp = document.createElement('canvas');
        tmp.width = rw; tmp.height = rh;
        const tctx = tmp.getContext('2d')!;
        tctx.filter = `blur(${Math.max(4, Math.round(Math.min(rw, rh) / 12))}px)`;
        tctx.drawImage(off, 0, 0);
        ctx.drawImage(tmp, b.x, b.y, b.w, b.h);
      } else {
        const cell = Math.max(6, Math.round(Math.min(rw, rh) / 14));
        const tiny = document.createElement('canvas');
        tiny.width = Math.max(1, Math.round(rw / cell));
        tiny.height = Math.max(1, Math.round(rh / cell));
        const tctx = tiny.getContext('2d')!;
        tctx.drawImage(off, 0, 0, tiny.width, tiny.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tiny, b.x, b.y, b.w, b.h);
        ctx.imageSmoothingEnabled = true;
      }
    }
    // Added texts.
    for (const t of texts) {
      ctx.font = `${t.italic ? 'italic ' : ''}${t.weight} ${t.fontPx}px ${t.font}`;
      ctx.fillStyle = t.color;
      ctx.textBaseline = 'middle';
      ctx.textAlign = t.align;
      ctx.fillText(t.text, t.x, t.y);
      if (t.underline) {
        const tw = ctx.measureText(t.text).width;
        const ux = t.align === 'left' ? t.x : t.align === 'right' ? t.x - tw : t.x - tw / 2;
        ctx.fillRect(ux, t.y + t.fontPx * 0.42, tw, Math.max(1, t.fontPx * 0.05));
      }
    }
    // Shapes.
    for (const s of shapes) {
      ctx.lineWidth = s.strokeW;
      ctx.strokeStyle = s.stroke;
      ctx.fillStyle = s.fill;
      ctx.beginPath();
      if (s.kind === 'rect') ctx.rect(s.x, s.y, s.w, s.h);
      else if (s.kind === 'ellipse') ctx.ellipse(s.x + s.w / 2, s.y + s.h / 2, Math.abs(s.w) / 2, Math.abs(s.h) / 2, 0, 0, Math.PI * 2);
      else if (s.kind === 'line' || s.kind === 'arrow') { ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.w, s.y + s.h); }
      if (s.kind === 'line' || s.kind === 'arrow') {
        ctx.stroke();
        if (s.kind === 'arrow') {
          const ang = Math.atan2(s.h, s.w);
          const ax = s.x + s.w; const ay = s.y + s.h;
          const len = Math.max(10, s.strokeW * 4);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax - len * Math.cos(ang - 0.42), ay - len * Math.sin(ang - 0.42));
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax - len * Math.cos(ang + 0.42), ay - len * Math.sin(ang + 0.42));
          ctx.stroke();
        }
      } else {
        if (s.filled) ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
    if (forExport && caption.enabled) drawCaptionOnCanvas(ctx, caption, W, H);
  }, [edits, texts, shapes, blurs, filter, crop, caption]);

  // Redraw the preview canvas whenever anything changes.
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !img) return;
    const scale = Math.min(1, 1600 / Math.max(viewW, viewH));
    c.width = Math.max(1, Math.round(viewW * scale));
    c.height = Math.max(1, Math.round(viewH * scale));
    const ctx = c.getContext('2d')!;
    // Draw at preview resolution: temporarily render into a full-res
    // offscreen canvas only when the image is small; for big images the
    // preview canvas itself is the draw target (scale handled by canvas size).
    drawComposite(ctx, c.width, c.height, false);
  }, [img, viewW, viewH, drawComposite]);

  // Display width tracking for overlay positioning.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setDispW(el.clientWidth));
    ro.observe(el);
    setDispW(el.clientWidth);
    return () => ro.disconnect();
  }, [img]);

  const scale = viewW > 0 && dispW > 0 ? (dispW * zoom) / viewW : 1;
  const toImg = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const r = c.getBoundingClientRect();
    const px = (clientX - r.left) / r.width;
    const py = (clientY - r.top) / r.height;
    const ox = crop ? crop.x : 0;
    const oy = crop ? crop.y : 0;
    return { x: ox + px * viewW, y: oy + py * viewH };
  };

  async function runOcr(image: HTMLImageElement, file: File) {
    setOcrState('loading');
    setOcrProgress(0);
    setOcrNote('Loading the text-recognition engine…');
    try {
      const T = await loadTesseract();
      setOcrNote('Recognizing text…');
      const result = await T.recognize(file, 'eng', {
        workerPath: `${TESSERACT_BASE}worker.min.js`,
        corePath: TESSERACT_CORE,
        langPath: 'https://tessdata.projectnaptha.com/4.0.0',
        logger: (m: any) => {
          if (!m || typeof m.progress !== 'number') return;
          if (m.status === 'recognizing text') setOcrProgress(Math.round(m.progress * 100));
          else if (m.status === 'loading tesseract core') { setOcrNote('Loading the text-recognition engine…'); setOcrProgress(Math.round(5 + m.progress * 20)); }
          else if (m.status === 'initializing tesseract') { setOcrNote('Starting the text-recognition engine…'); setOcrProgress(Math.round(25 + m.progress * 15)); }
          else if (m.status === 'loading language traineddata') { setOcrNote('Loading the English text data…'); setOcrProgress(Math.round(40 + m.progress * 30)); }
          else if (m.status === 'initializing api') { setOcrNote('Preparing text detection…'); setOcrProgress(70); }
        },
      });
      const fragsFound = groupWords(result?.data?.words || []);
      setFrags(fragsFound);
      setOcrState('done');
      setOcrProgress(100);
      setOcrNote(fragsFound.length ? `${fragsFound.length} text fragments found — click one to edit it.` : 'No text found in this image. You can still add text, shapes, blur and crop.');
      setStatus(fragsFound.length ? `Detected ${fragsFound.length} text fragments.` : 'No text detected.');
    } catch (e: any) {
      setOcrState('error');
      setOcrNote(e?.message || 'Text detection failed. You can still add text, shapes, blur and crop without it.');
      setStatus('Text detection failed.');
    }
  }

  async function onFiles(fs: File[]) {
    const f = fs[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) { setStatus('Please choose an image file (PNG, JPG, WebP…).'); return; }
    setFiles([f]);
    setFileName(f.name);
    setFrags([]); setEdits([]); setTexts([]); setShapes([]); setBlurs([]);
    setFilter(DEFAULT_FILTER); setCrop(null); setSel(null); setEditDraft(null);
    undoRef.current = []; redoRef.current = []; setUndoDepth(0); setRedoDepth(0);
    setBusy(true);
    try {
      const image = await fileToImage(f);
      baseRef.current = image;
      setImg(image);
      setStatus(`Loaded ${image.naturalWidth}×${image.naturalHeight}. Detecting text…`);
      await runOcr(image, f);
    } catch (e: any) {
      setStatus(e?.message || 'Could not load that image.');
    } finally {
      setBusy(false);
    }
  }

  function openEditDialog(frag: OcrFragment) {
    const existing = edits.find((e) => e.fragId === frag.id);
    const c = canvasRef.current;
    let color = '#111111';
    if (c) {
      // Sample colours from the full-res base image, not the preview.
      const off = document.createElement('canvas');
      off.width = baseRef.current!.naturalWidth;
      off.height = baseRef.current!.naturalHeight;
      const octx = off.getContext('2d')!;
      octx.drawImage(baseRef.current!, 0, 0);
      color = rgbToHex(sampleTextColor(octx, frag.x, frag.y, frag.w, frag.h, off.width, off.height));
    }
    setEditDraft({
      fragId: frag.id,
      text: existing ? existing.text : frag.text,
      // medH is the Tesseract word-box height, which runs ~0.84x the visual
      // glyph span (boxes clip anti-aliased edges) — so 0.78x undershoots
      // badly (proven live 2026-12-11: medH 26 gave 20px vs a true ~31px
      // title). 1.2x maps medH back to the true font size.
      fontPx: existing ? existing.fontPx : Math.max(10, Math.round((frag.medH ?? frag.h) * 1.2)),
      weight: existing ? existing.weight : 700,
      color: existing ? existing.color : color,
      font: existing ? existing.font : FONTS[0].value,
      italic: existing ? existing.italic : false,
      underline: existing ? existing.underline : false,
      align: existing ? existing.align : 'left',
    });
    setSel({ kind: 'frag', id: frag.id });
  }

  function applyEditDraft() {
    if (!editDraft || !baseRef.current) return;
    const frag = frags.find((f) => f.id === editDraft.fragId);
    if (!frag) return;
    if (!editDraft.text.trim()) { setStatus('Replacement text is empty — nothing applied.'); return; }
    const off = document.createElement('canvas');
    off.width = baseRef.current.naturalWidth;
    off.height = baseRef.current.naturalHeight;
    const octx = off.getContext('2d')!;
    octx.drawImage(baseRef.current, 0, 0);
    const bg = sampleBorderColor(octx, frag.x, frag.y, frag.w, frag.h, off.width, off.height);
    pushHistory();
    const existing = edits.find((e) => e.fragId === frag.id);
    const next: TextEdit = {
      id: existing ? existing.id : nextId++,
      fragId: frag.id,
      text: editDraft.text,
      x: frag.x, y: frag.y, w: frag.w, h: frag.h,
      fontPx: editDraft.fontPx, weight: editDraft.weight, color: editDraft.color,
      font: editDraft.font, italic: editDraft.italic, underline: editDraft.underline,
      align: editDraft.align, bg,
    };
    setEdits((prev) => (existing ? prev.map((e) => (e.fragId === frag.id ? next : e)) : [...prev, next]));
    setEditDraft(null);
    setStatus(`Replaced “${frag.text}” with “${editDraft.text}”.`);
  }

  function addText() {
    if (!img) return;
    pushHistory();
    const cx = (crop ? crop.x : 0) + viewW / 2;
    const cy = (crop ? crop.y : 0) + viewH / 2;
    // Default colour: max contrast against the background where the text
    // lands — near-black "Your text" is invisible on a dark screenshot.
    let color = '#111111';
    if (baseRef.current) {
      const off = document.createElement('canvas');
      off.width = baseRef.current.naturalWidth;
      off.height = baseRef.current.naturalHeight;
      const octx = off.getContext('2d')!;
      octx.drawImage(baseRef.current, 0, 0);
      const bg = sampleBorderColor(octx, cx - 10, cy - 10, 20, 20, off.width, off.height);
      const m = bg.match(/(\d+)[, ]+(\d+)[, ]+(\d+)/);
      if (m && 0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3] < 128) color = '#ffffff';
    }
    const t: AddedText = {
      id: nextId++, text: 'Your text', x: cx, y: cy,
      fontPx: Math.max(18, Math.round(viewW * 0.045)), weight: 700,
      color, font: FONTS[1].value, italic: false, underline: false, align: 'center',
    };
    setTexts((prev) => [...prev, t]);
    setSel({ kind: 'text', id: t.id });
    setStatus('Text added — drag it to move, edit it in the panel below.');
  }

  function addShape(kind: ShapeKind) {
    if (!img) return;
    pushHistory();
    const cx = (crop ? crop.x : 0) + viewW / 2;
    const cy = (crop ? crop.y : 0) + viewH / 2;
    const w = Math.round(viewW * 0.3);
    const h = kind === 'line' || kind === 'arrow' ? 0 : Math.round(viewH * 0.18);
    const s: ShapeEl = {
      id: nextId++, kind, x: cx - w / 2, y: cy - h / 2, w: kind === 'line' || kind === 'arrow' ? w : w, h,
      fill: '#3b82f633', stroke: '#2563eb', strokeW: 4, filled: kind === 'rect' || kind === 'ellipse',
    };
    setShapes((prev) => [...prev, s]);
    setSel({ kind: 'shape', id: s.id });
    setStatus(`${kind === 'rect' ? 'Rectangle' : kind === 'ellipse' ? 'Ellipse' : kind === 'arrow' ? 'Arrow' : 'Line'} added — drag it to move.`);
  }

  function addBlur(mode: 'blur' | 'pixelate') {
    if (!img) return;
    pushHistory();
    const cx = (crop ? crop.x : 0) + viewW / 2;
    const cy = (crop ? crop.y : 0) + viewH / 2;
    const w = Math.round(viewW * 0.25);
    const h = Math.round(viewH * 0.15);
    const b: BlurEl = { id: nextId++, x: cx - w / 2, y: cy - h / 2, w, h, mode };
    setBlurs((prev) => [...prev, b]);
    setSel({ kind: 'blur', id: b.id });
    setStatus(`${mode === 'blur' ? 'Blur' : 'Pixelate'} area added — drag it over what to hide.`);
  }

  function applyCropPreset(ratio: number | null, label: string) {
    if (!img) return;
    const W = img.naturalWidth; const H = img.naturalHeight;
    let w = W; let h = H;
    if (ratio) {
      if (W / H > ratio) { h = H; w = Math.round(H * ratio); }
      else { w = W; h = Math.round(W / ratio); }
    }
    pushHistory();
    setCrop({ x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w, h });
    setMode('select');
    setStatus(`Crop set: ${label} (${w}×${h}). Download to apply it.`);
  }

  function deleteSelected() {
    if (!sel) return;
    pushHistory();
    if (sel.kind === 'frag') setEdits((p) => p.filter((e) => e.fragId !== sel.id));
    if (sel.kind === 'text') setTexts((p) => p.filter((t) => t.id !== sel.id));
    if (sel.kind === 'shape') setShapes((p) => p.filter((s) => s.id !== sel.id));
    if (sel.kind === 'blur') setBlurs((p) => p.filter((b) => b.id !== sel.id));
    setSel(null);
    setEditDraft(null);
  }

  // --- pointer drag: move elements, or draw the crop rect ---
  function onCanvasPointerDown(e: React.PointerEvent) {
    if (!img || mode !== 'crop') return;
    const p = toImg(e.clientX, e.clientY);
    pushHistory(); // snapshot BEFORE the crop changes, so Undo restores it
    dragRef.current = { kind: 'crop', startX: p.x, startY: p.y, orig: null };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onOverlayPointerDown(e: React.PointerEvent, kind: 'text' | 'shape' | 'blur', id: number) {
    e.stopPropagation();
    if (!img) return;
    const p = toImg(e.clientX, e.clientY);
    const orig = kind === 'text' ? texts.find((t) => t.id === id) : kind === 'shape' ? shapes.find((s) => s.id === id) : blurs.find((b) => b.id === id);
    if (!orig) return;
    pushHistory(); // snapshot BEFORE the move, so Undo restores the old spot
    dragRef.current = { kind: 'move', el: kind, id, startX: p.x, startY: p.y, orig: { ...orig } };
    setSel({ kind, id } as Sel);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d || !img) return;
    const p = toImg(e.clientX, e.clientY);
    const dx = p.x - d.startX;
    const dy = p.y - d.startY;
    if (d.kind === 'crop') {
      const x = Math.min(d.startX, p.x); const y = Math.min(d.startY, p.y);
      const w = Math.abs(p.x - d.startX); const h = Math.abs(p.y - d.startY);
      setCrop({ x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)), w: Math.max(4, Math.round(w)), h: Math.max(4, Math.round(h)) });
      return;
    }
    if (d.kind === 'move' && d.el === 'text') {
      setTexts((prev) => prev.map((t) => (t.id === d.id ? { ...t, x: d.orig.x + dx, y: d.orig.y + dy } : t)));
    } else if (d.kind === 'move' && d.el === 'shape') {
      setShapes((prev) => prev.map((s) => (s.id === d.id ? { ...s, x: d.orig.x + dx, y: d.orig.y + dy } : s)));
    } else if (d.kind === 'move' && d.el === 'blur') {
      setBlurs((prev) => prev.map((b) => (b.id === d.id ? { ...b, x: d.orig.x + dx, y: d.orig.y + dy } : b)));
    }
  }
  function onPointerUp() {
    if (dragRef.current) {
      if (dragRef.current.kind === 'crop' && crop) { setMode('select'); setStatus('Crop area set — Download to apply it, or pick a preset.'); }
      dragRef.current = null;
    }
  }

  async function exportImage() {
    if (!img || !baseRef.current) return;
    setBusy(true);
    setStatus('Rendering your edited image…');
    try {
      const c = document.createElement('canvas');
      c.width = viewW;
      c.height = viewH;
      const ctx = c.getContext('2d')!;
      drawComposite(ctx, viewW, viewH, true);
      const mime = exportFmt === 'jpg' ? 'image/jpeg' : 'image/png';
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, mime, 0.92));
      if (!blob) throw new Error('Export failed — the browser could not encode the image.');
      downloadBlob(blob, `${stripExt(fileName) || 'screenshot'}_edited.${exportFmt}`);
      setStatus(`Your edited image is ready — downloaded as ${exportFmt.toUpperCase()}, free, no watermark.`);
    } catch (e: any) {
      setStatus(e?.message || 'Export failed.');
    } finally {
      setBusy(false);
    }
  }

  const selFrag = sel?.kind === 'frag' ? frags.find((f) => f.id === sel.id) : undefined;
  const selText = sel?.kind === 'text' ? texts.find((t) => t.id === sel.id) : undefined;
  const selShape = sel?.kind === 'shape' ? shapes.find((s) => s.id === sel.id) : undefined;
  const selBlur = sel?.kind === 'blur' ? blurs.find((b) => b.id === sel.id) : undefined;
  const editedFragIds = new Set(edits.map((e) => e.fragId));

  const btn = 'px-3 py-2 rounded-lg border text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50';
  const btnPrimary = 'px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50';
  const btnActive = 'px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium';

  const cropBoxStyle = (b: { x: number; y: number; w: number; h: number }) => {
    const ox = crop ? crop.x : 0;
    const oy = crop ? crop.y : 0;
    return {
      left: `${(b.x - ox) * scale}px`,
      top: `${(b.y - oy) * scale}px`,
      width: `${Math.max(2, b.w * scale)}px`,
      height: `${Math.max(2, b.h * scale)}px`,
    } as React.CSSProperties;
  };

  return (
    <div>
      <DropZone accept="image/*" label="Drop a screenshot here" files={files} onFiles={onFiles} />
      {busy && <LoadingState />}
      {ocrState === 'loading' && (
        <div className="mt-3 rounded-lg border p-3 text-sm">
          <div className="font-medium">{ocrNote}</div>
          <div className="mt-2 h-2 rounded bg-slate-200 dark:bg-slate-700">
            <div className="h-2 rounded bg-blue-600 transition-all" style={{ width: `${Math.max(4, ocrProgress)}%` }} />
          </div>
          <div className="mt-1 text-xs text-slate-500">{ocrProgress}% — the text-recognition engine loads once from a CDN, then everything runs on your device.</div>
        </div>
      )}
      {ocrState !== 'loading' && ocrNote && img && <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{ocrNote}</p>}
      {ocrState === 'error' && img && (
        <div className="mt-3 flex gap-2">
          <button className={btn} onClick={() => img && files[0] && runOcr(img, files[0])}>Retry text detection</button>
          <span className="text-sm text-slate-500 self-center">Detection is optional — add text, shapes, blur and crop work without it.</span>
        </div>
      )}

      {img && (
        <div className="mt-4">
          {/* Toolbar */}
          <div className="mb-3 flex flex-wrap gap-2">
            <button className={btn} disabled={!frags.length} onClick={() => setSel(null)}>Select text ({frags.length})</button>
            <button className={btn} onClick={addText}>+ Add text</button>
            <button className={btn} onClick={() => addShape('rect')}>▭ Shape</button>
            <button className={btn} onClick={() => addShape('ellipse')}>◯ Ellipse</button>
            <button className={btn} onClick={() => addShape('arrow')}>↗ Arrow</button>
            <button className={btn} onClick={() => addBlur('blur')}>Blur area</button>
            <button className={btn} onClick={() => addBlur('pixelate')}>Pixelate area</button>
            <button className={mode === 'crop' ? btnActive : btn} onClick={() => setMode(mode === 'crop' ? 'select' : 'crop')}>
              {mode === 'crop' ? 'Crop: drag on the image…' : 'Crop'}
            </button>
            <button className={btn} onClick={undo} disabled={undoDepth === 0}>↩ Undo</button>
            <button className={btn} onClick={redo} disabled={redoDepth === 0}>↪ Redo</button>
            <button className={btn} onClick={() => setZoom((z) => Math.min(2, +(z + 0.25).toFixed(2)))}>Zoom +</button>
            <button className={btn} onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}>Zoom −</button>
            {crop && <button className={btn} onClick={() => { pushHistory(); setCrop(null); setStatus('Crop cleared.'); }}>Clear crop</button>}
          </div>

          {/* Live interactive preview */}
          <div ref={wrapRef} className="relative mx-auto overflow-auto rounded-lg border bg-[repeating-conic-gradient(#e5e7eb_0%_25%,#ffffff_0%_50%)] bg-[length:16px_16px] dark:bg-[repeating-conic-gradient(#1f2937_0%_25%,#111827_0%_50%)]" style={{ maxWidth: '100%' }}>
            <div style={{ width: dispW ? `${dispW * zoom}px` : '100%' }} className="relative">
              <canvas
                ref={canvasRef}
                className="block w-full touch-none"
                style={{ cursor: mode === 'crop' ? 'crosshair' : 'default' }}
                onPointerDown={onCanvasPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
              />
              {/* OCR fragment boxes */}
              {mode === 'select' && frags.map((f) => {
                const edited = editedFragIds.has(f.id);
                const edit = edits.find((e) => e.fragId === f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    title={edit ? `“${edit.text}” (was “${f.text}”) — click to edit` : `${f.text} — click to edit`}
                    onClick={() => openEditDialog(f)}
                    className="absolute rounded-[2px] border-2"
                    style={{
                      ...cropBoxStyle(f),
                      borderColor: sel?.kind === 'frag' && sel.id === f.id ? '#2563eb' : edited ? '#16a34a' : '#3b82f6',
                      // Outline only — a tinted fill dims the small text underneath.
                      background: 'transparent',
                    }}
                  />
                );
              })}
              {/* Added texts (draggable) */}
              {mode === 'select' && texts.map((t) => (
                <div
                  key={t.id}
                  onPointerDown={(e) => onOverlayPointerDown(e, 'text', t.id)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  className="absolute cursor-move rounded border border-dashed border-violet-500 bg-violet-500/10 px-1 text-center"
                  style={{
                    left: `${(t.x - (crop ? crop.x : 0)) * scale}px`,
                    top: `${(t.y - (crop ? crop.y : 0)) * scale}px`,
                    transform: 'translate(-50%, -50%)',
                    fontSize: `${Math.max(9, t.fontPx * scale)}px`,
                    fontWeight: t.weight,
                    color: t.color,
                    fontFamily: t.font,
                    fontStyle: t.italic ? 'italic' : 'normal',
                    textDecoration: t.underline ? 'underline' : 'none',
                    whiteSpace: 'nowrap',
                  }}
                >{t.text}</div>
              ))}
              {/* Shapes + blur regions (draggable outlines) */}
              {mode === 'select' && shapes.map((s) => (
                <div
                  key={s.id}
                  onPointerDown={(e) => onOverlayPointerDown(e, 'shape', s.id)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  className="absolute cursor-move rounded-[2px] border-2 border-dashed border-violet-500"
                  style={cropBoxStyle(s)}
                />
              ))}
              {mode === 'select' && blurs.map((b) => (
                <div
                  key={b.id}
                  onPointerDown={(e) => onOverlayPointerDown(e, 'blur', b.id)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  className="absolute cursor-move rounded-[2px] border-2 border-dashed border-amber-500 bg-amber-500/10"
                  style={cropBoxStyle(b)}
                >
                  <span className="absolute left-1 top-0 text-[10px] font-bold text-amber-700 dark:text-amber-300">{b.mode === 'blur' ? 'BLUR' : 'PIXELATE'}</span>
                </div>
              ))}
              {/* Crop rect */}
              {crop && (
                <div className="pointer-events-none absolute rounded-[2px] border-2 border-emerald-500" style={cropBoxStyle(crop)} />
              )}
            </div>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {img.naturalWidth}×{img.naturalHeight}px{fileName ? ` · ${fileName} (${formatBytes(files[0]?.size || 0)})` : ''} · Blue boxes are detected text — click one to replace it. Green = already replaced. Drag added text, shapes and blur areas to move them.
          </p>

          {/* Edit-text dialog */}
          {editDraft && selFrag && (
            <div className="mt-4 rounded-lg border p-4">
              <h3 className="font-semibold">Edit text: “{selFrag.text}”</h3>
              <label className="mt-2 block text-sm">Replace with
                <input className="mt-1 w-full rounded border px-2 py-1.5 dark:bg-slate-800" value={editDraft.text} onChange={(e) => setEditDraft({ ...editDraft, text: (e.target as HTMLInputElement).value })} />
              </label>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="text-sm">Font
                  <select className="mt-1 w-full rounded border px-2 py-1.5 dark:bg-slate-800" value={editDraft.font} onChange={(e) => setEditDraft({ ...editDraft, font: (e.target as HTMLSelectElement).value })}>
                    {FONTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="text-sm">Size (px)
                  <input type="number" min={6} max={400} className="mt-1 w-full rounded border px-2 py-1.5 dark:bg-slate-800" value={editDraft.fontPx} onChange={(e) => setEditDraft({ ...editDraft, fontPx: Math.max(6, +(e.target as HTMLInputElement).value || 10) })} />
                </label>
                <label className="text-sm">Weight
                  <select className="mt-1 w-full rounded border px-2 py-1.5 dark:bg-slate-800" value={editDraft.weight} onChange={(e) => setEditDraft({ ...editDraft, weight: +(e.target as HTMLSelectElement).value })}>
                    {[400, 500, 600, 700, 800, 900].map((w) => <option key={w} value={w}>{w}</option>)}
                  </select>
                </label>
                <label className="text-sm">Colour
                  <input type="color" className="mt-1 block h-9 w-full rounded border dark:bg-slate-800" value={editDraft.color} onChange={(e) => setEditDraft({ ...editDraft, color: (e.target as HTMLInputElement).value })} />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <label className="flex items-center gap-1"><input type="checkbox" checked={editDraft.italic} onChange={(e) => setEditDraft({ ...editDraft, italic: (e.target as HTMLInputElement).checked })} /> Italic</label>
                <label className="flex items-center gap-1"><input type="checkbox" checked={editDraft.underline} onChange={(e) => setEditDraft({ ...editDraft, underline: (e.target as HTMLInputElement).checked })} /> Underline</label>
                <label>Align
                  <select className="ml-2 rounded border px-2 py-1 dark:bg-slate-800" value={editDraft.align} onChange={(e) => setEditDraft({ ...editDraft, align: (e.target as HTMLSelectElement).value as 'left' | 'center' | 'right' })}>
                    <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
                  </select>
                </label>
              </div>
              <p className="mt-2 text-xs text-slate-500">The original glyphs are erased by filling the box with the colour sampled from its surroundings, then the new text is drawn in the matched size and colour. Flat backgrounds erase cleanly; busy photos may leave a faint patch.</p>
              <div className="mt-3 flex gap-2">
                <button className={btnPrimary} disabled={!editDraft.text.trim() || editDraft.text === selFrag.text} onClick={applyEditDraft}>Apply replacement</button>
                <button className={btn} onClick={() => { setEditDraft(null); setSel(null); }}>Cancel</button>
                {editedFragIds.has(selFrag.id) && <button className={btn} onClick={() => { deleteSelected(); setEditDraft(null); }}>Revert this edit</button>}
              </div>
            </div>
          )}

          {/* Selected added-text panel */}
          {selText && !editDraft && (
            <div className="mt-4 rounded-lg border p-4">
              <h3 className="font-semibold">Added text</h3>
              <label className="mt-2 block text-sm">Text
                <input className="mt-1 w-full rounded border px-2 py-1.5 dark:bg-slate-800" value={selText.text} onChange={(e) => setTexts((p) => p.map((t) => (t.id === selText.id ? { ...t, text: (e.target as HTMLInputElement).value } : t)))} />
              </label>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="text-sm">Font
                  <select className="mt-1 w-full rounded border px-2 py-1.5 dark:bg-slate-800" value={selText.font} onChange={(e) => setTexts((p) => p.map((t) => (t.id === selText.id ? { ...t, font: (e.target as HTMLSelectElement).value } : t)))}>
                    {FONTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="text-sm">Size (px)
                  <input type="number" min={6} max={500} className="mt-1 w-full rounded border px-2 py-1.5 dark:bg-slate-800" value={selText.fontPx} onChange={(e) => setTexts((p) => p.map((t) => (t.id === selText.id ? { ...t, fontPx: Math.max(6, +(e.target as HTMLInputElement).value || 18) } : t)))} />
                </label>
                <label className="text-sm">Weight
                  <select className="mt-1 w-full rounded border px-2 py-1.5 dark:bg-slate-800" value={selText.weight} onChange={(e) => setTexts((p) => p.map((t) => (t.id === selText.id ? { ...t, weight: +(e.target as HTMLSelectElement).value } : t)))}>
                    {[400, 500, 600, 700, 800, 900].map((w) => <option key={w} value={w}>{w}</option>)}
                  </select>
                </label>
                <label className="text-sm">Colour
                  <input type="color" className="mt-1 block h-9 w-full rounded border dark:bg-slate-800" value={selText.color} onChange={(e) => setTexts((p) => p.map((t) => (t.id === selText.id ? { ...t, color: (e.target as HTMLInputElement).value } : t)))} />
                </label>
              </div>
              <div className="mt-3 flex gap-2">
                <button className={btn} onClick={deleteSelected}>Delete text</button>
                <button className={btn} onClick={() => setSel(null)}>Done</button>
              </div>
            </div>
          )}

          {/* Selected shape panel */}
          {selShape && (
            <div className="mt-4 rounded-lg border p-4">
              <h3 className="font-semibold">Shape — {selShape.kind}</h3>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="text-sm">Kind
                  <select className="mt-1 w-full rounded border px-2 py-1.5 dark:bg-slate-800" value={selShape.kind} onChange={(e) => setShapes((p) => p.map((s) => (s.id === selShape.id ? { ...s, kind: (e.target as HTMLSelectElement).value as ShapeKind } : s)))}>
                    <option value="rect">Rectangle</option><option value="ellipse">Ellipse</option><option value="line">Line</option><option value="arrow">Arrow</option>
                  </select>
                </label>
                <label className="text-sm">Fill
                  <input type="color" className="mt-1 block h-9 w-full rounded border dark:bg-slate-800" value={selShape.fill.slice(0, 7)} onChange={(e) => setShapes((p) => p.map((s) => (s.id === selShape.id ? { ...s, fill: `${(e.target as HTMLInputElement).value}33` } : s)))} />
                </label>
                <label className="text-sm">Border
                  <input type="color" className="mt-1 block h-9 w-full rounded border dark:bg-slate-800" value={selShape.stroke} onChange={(e) => setShapes((p) => p.map((s) => (s.id === selShape.id ? { ...s, stroke: (e.target as HTMLInputElement).value } : s)))} />
                </label>
                <label className="text-sm">Border width
                  <input type="number" min={1} max={40} className="mt-1 w-full rounded border px-2 py-1.5 dark:bg-slate-800" value={selShape.strokeW} onChange={(e) => setShapes((p) => p.map((s) => (s.id === selShape.id ? { ...s, strokeW: Math.max(1, +(e.target as HTMLInputElement).value || 4) } : s)))} />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <label className="flex items-center gap-1"><input type="checkbox" checked={selShape.filled} onChange={(e) => setShapes((p) => p.map((s) => (s.id === selShape.id ? { ...s, filled: (e.target as HTMLInputElement).checked } : s)))} /> Filled</label>
                <label>Width (px)
                  <input type="number" min={4} className="ml-2 w-20 rounded border px-2 py-1 dark:bg-slate-800" value={Math.round(selShape.w)} onChange={(e) => setShapes((p) => p.map((s) => (s.id === selShape.id ? { ...s, w: Math.max(4, +(e.target as HTMLInputElement).value || 10) } : s)))} />
                </label>
                <label>Height (px)
                  <input type="number" min={0} className="ml-2 w-20 rounded border px-2 py-1 dark:bg-slate-800" value={Math.round(selShape.h)} onChange={(e) => setShapes((p) => p.map((s) => (s.id === selShape.id ? { ...s, h: Math.max(0, +(e.target as HTMLInputElement).value || 0) } : s)))} />
                </label>
              </div>
              <div className="mt-3 flex gap-2">
                <button className={btn} onClick={deleteSelected}>Delete shape</button>
                <button className={btn} onClick={() => setSel(null)}>Done</button>
              </div>
            </div>
          )}

          {/* Selected blur panel */}
          {selBlur && (
            <div className="mt-4 rounded-lg border p-4">
              <h3 className="font-semibold">Privacy area</h3>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <label>Mode
                  <select className="ml-2 rounded border px-2 py-1 dark:bg-slate-800" value={selBlur.mode} onChange={(e) => setBlurs((p) => p.map((b) => (b.id === selBlur.id ? { ...b, mode: (e.target as HTMLSelectElement).value as 'blur' | 'pixelate' } : b)))}>
                    <option value="blur">Blur</option><option value="pixelate">Pixelate</option>
                  </select>
                </label>
                <label>Width (px)
                  <input type="number" min={8} className="ml-2 w-20 rounded border px-2 py-1 dark:bg-slate-800" value={Math.round(selBlur.w)} onChange={(e) => setBlurs((p) => p.map((b) => (b.id === selBlur.id ? { ...b, w: Math.max(8, +(e.target as HTMLInputElement).value || 8) } : b)))} />
                </label>
                <label>Height (px)
                  <input type="number" min={8} className="ml-2 w-20 rounded border px-2 py-1 dark:bg-slate-800" value={Math.round(selBlur.h)} onChange={(e) => setBlurs((p) => p.map((b) => (b.id === selBlur.id ? { ...b, h: Math.max(8, +(e.target as HTMLInputElement).value || 8) } : b)))} />
                </label>
              </div>
              <div className="mt-3 flex gap-2">
                <button className={btn} onClick={deleteSelected}>Delete area</button>
                <button className={btn} onClick={() => setSel(null)}>Done</button>
              </div>
            </div>
          )}

          {/* Crop presets + filters */}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border p-4">
              <h3 className="font-semibold">Crop presets</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                <button className={btn} onClick={() => applyCropPreset(1, 'Square 1:1')}>Square 1:1</button>
                <button className={btn} onClick={() => applyCropPreset(4 / 5, 'Portrait 4:5')}>Portrait 4:5</button>
                <button className={btn} onClick={() => applyCropPreset(9 / 16, 'Story 9:16')}>Story 9:16</button>
                <button className={btn} onClick={() => applyCropPreset(16 / 9, 'Wide 16:9')}>Wide 16:9</button>
                <button className={btn} onClick={() => applyCropPreset(35 / 45, 'ID photo 35×45')}>ID 35×45</button>
                <button className={btn} onClick={() => applyCropPreset(51 / 51, 'US passport 51×51')}>US passport</button>
                <button className={btn} onClick={() => applyCropPreset(null, 'Full image')}>Full image</button>
              </div>
              <p className="mt-2 text-xs text-slate-500">Or click “Crop” above and drag a rectangle on the image. {crop ? `Current crop: ${crop.w}×${crop.h}px.` : 'No crop set.'}</p>
            </div>
            <div className="rounded-lg border p-4">
              <h3 className="font-semibold">Filters</h3>
              {([
                ['brightness', 'Brightness', 0, 200],
                ['contrast', 'Contrast', 0, 200],
                ['saturate', 'Saturation', 0, 200],
                ['grayscale', 'Grayscale', 0, 100],
                ['sepia', 'Sepia', 0, 100],
              ] as Array<[keyof FilterState, string, number, number]>).map(([key, label, min, max]) => (
                <label key={key} className="mt-2 flex items-center gap-2 text-sm">
                  <span className="w-24">{label}</span>
                  <input
                    type="range" min={min} max={max} value={filter[key]}
                    className="flex-1"
                    onChange={(e) => setFilter((f) => ({ ...f, [key]: +(e.target as HTMLInputElement).value }))}
                    onPointerDown={pushHistory}
                  />
                  <span className="w-10 text-right text-xs">{filter[key]}%</span>
                </label>
              ))}
              <div className="mt-2 flex gap-2">
                <button className={btn} onClick={() => { pushHistory(); setFilter(DEFAULT_FILTER); }}>Reset filters</button>
                <button className={btn} onClick={() => { pushHistory(); setFilter({ brightness: 100, contrast: 100, saturate: 100, grayscale: 100, sepia: 0 }); }}>Grayscale</button>
                <button className={btn} onClick={() => { pushHistory(); setFilter({ brightness: 100, contrast: 100, saturate: 100, grayscale: 0, sepia: 100 }); }}>Sepia</button>
              </div>
            </div>
          </div>

          <CaptionControls caption={caption} onChange={setCaption} />

          {/* Export */}
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border p-4">
            <span className="text-sm font-medium">Export as</span>
            <select className="rounded border px-2 py-1.5 dark:bg-slate-800" value={exportFmt} onChange={(e) => setExportFmt((e.target as HTMLSelectElement).value as 'png' | 'jpg')}>
              <option value="png">PNG (lossless)</option>
              <option value="jpg">JPG (smaller)</option>
            </select>
            <button className={btnPrimary} disabled={busy} onClick={exportImage}>Download edited image</button>
            <span className="text-xs text-slate-500">Free — no watermark, no sign-in, nothing leaves your browser.</span>
          </div>
          {status && <p className="mt-3 text-sm" role="status">{status}</p>}
        </div>
      )}
      {!img && (
        <p className="mt-3 text-sm text-slate-500">
          Upload a screenshot to edit the text inside it — click any detected word and type the replacement. You can also add text, shapes, blur private parts, crop and filter. Everything runs in your browser; the edited image downloads free with no watermark.
        </p>
      )}
    </div>
  );
}
