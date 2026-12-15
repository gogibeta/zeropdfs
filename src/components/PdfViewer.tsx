import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { ToolDef } from '../data/tools';
import { DropZone } from './Layout';
import { loadPdfJs } from '../lib/pdfEngine';
import { downloadBlob, downloadBytes, formatBytes } from '../lib/sanitize';

// Mobile-first PDF reader: paste a PDF URL and read it. Swipe pages,
// pinch-zoom, fit-to-width — plus annotations (highlight, underline,
// circle, rectangle, arrow, pen, text) with colour options, and download
// of the annotated copy. Everything renders locally with pdf.js / pdf-lib;
// the PDF bytes are never uploaded anywhere.
//
// Honest limits (shown in the UI): a URL only loads if its server allows
// cross-site fetching (CORS). If it doesn't, the error says so plainly and
// offers the upload path instead. No text search in this viewer.
const SAMPLE_URL = 'https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf';
const SAMPLE_NAME = 'tracemonkey-pldi-09.pdf (sample, 14 pages)';
const MAX_THUMBS = 40;

const PALETTE = ['#facc15', '#4ade80', '#f472b6', '#60a5fa', '#ef4444', '#fb923c', '#c084fc', '#1f2937'];
const WIDTHS = [1, 2, 4, 8];
const TEXT_SIZES: Record<string, number> = { S: 0.018, M: 0.028, L: 0.04 };

export type AnnotType = 'highlight' | 'underline' | 'circle' | 'rect' | 'arrow' | 'pen' | 'text';
export interface Annot {
  id: string;
  type: AnnotType;
  x1: number; y1: number; x2: number; y2: number; // display fractions (0-1, top-left origin)
  pts?: Array<[number, number]>; // pen, display fractions
  text?: string;
  color: string;
  width: number; // line width in CSS px at draw time (scaled on export)
  fontSize?: number; // text: fraction of page width
}
type AnnotMap = Record<number, Annot[]>;

const uid = () => Math.random().toString(36).slice(2, 10);

// A highlight dragged across a line is nearly flat (a few px tall), which
// renders as an invisible hairline and is almost impossible to tap. Snap
// thin highlights to a real line height (2.2% of the page height) around
// the drag's vertical centre. Used at draw, export, hit-test and commit.
const HL_MIN_H = 0.018;
const HL_H = 0.022;
function normHighlight(a: Annot): Annot {
  if (a.type !== 'highlight') return a;
  if (Math.abs(a.y2 - a.y1) >= HL_MIN_H) return a;
  const cy = (a.y1 + a.y2) / 2;
  return { ...a, y1: cy - HL_H / 2, y2: cy + HL_H / 2 };
}

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(v, 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

async function renderPageCanvas(
  pdf: any,
  pageNum: number,
  scale: number,
  rotation: number
): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(pageNum);
  const viewport = page.getViewport({ scale, rotation });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  return canvas;
}

// ---- annotation drawing (canvas, display fractions -> px) ----
function drawAnnotOnCanvas(ctx: CanvasRenderingContext2D, a: Annot, w: number, h: number, pxScale = 1) {
  const X = (fx: number) => fx * w;
  const Y = (fy: number) => fy * h;
  const lw = Math.max(1, a.width * pxScale);
  ctx.save();
  ctx.strokeStyle = a.color;
  ctx.fillStyle = a.color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (a.type === 'highlight') {
    const n = normHighlight(a);
    ctx.globalAlpha = 0.35;
    ctx.fillRect(Math.min(X(n.x1), X(n.x2)), Math.min(Y(n.y1), Y(n.y2)), Math.abs(X(n.x2) - X(n.x1)), Math.abs(Y(n.y2) - Y(n.y1)));
    ctx.globalAlpha = 1;
  } else if (a.type === 'underline') {
    const y = Math.max(Y(a.y1), Y(a.y2));
    ctx.beginPath();
    ctx.moveTo(X(a.x1), y);
    ctx.lineTo(X(a.x2), y);
    ctx.stroke();
  } else if (a.type === 'circle') {
    ctx.beginPath();
    ctx.ellipse((X(a.x1) + X(a.x2)) / 2, (Y(a.y1) + Y(a.y2)) / 2, Math.abs(X(a.x2) - X(a.x1)) / 2, Math.abs(Y(a.y2) - Y(a.y1)) / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (a.type === 'rect') {
    ctx.strokeRect(Math.min(X(a.x1), X(a.x2)), Math.min(Y(a.y1), Y(a.y2)), Math.abs(X(a.x2) - X(a.x1)), Math.abs(Y(a.y2) - Y(a.y1)));
  } else if (a.type === 'arrow') {
    const x1 = X(a.x1), y1 = Y(a.y1), x2 = X(a.x2), y2 = Y(a.y2);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = Math.max(10, lw * 5);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
    ctx.stroke();
  } else if (a.type === 'pen' && a.pts && a.pts.length > 1) {
    ctx.beginPath();
    ctx.moveTo(X(a.pts[0][0]), Y(a.pts[0][1]));
    for (let i = 1; i < a.pts.length; i++) ctx.lineTo(X(a.pts[i][0]), Y(a.pts[i][1]));
    ctx.stroke();
  } else if (a.type === 'text' && a.text) {
    const size = (a.fontSize || 0.028) * w;
    ctx.font = `600 ${size}px system-ui, sans-serif`;
    ctx.fillText(a.text, X(a.x1), Y(a.y1) + size);
  }
  ctx.restore();
}

function annotBoundsPx(a0: Annot, w: number, h: number): [number, number, number, number] {
  const a = normHighlight(a0);
  let xs = [a.x1 * w, a.x2 * w];
  let ys = [a.y1 * h, a.y2 * h];
  if (a.type === 'pen' && a.pts) {
    xs = a.pts.map((p) => p[0] * w);
    ys = a.pts.map((p) => p[1] * h);
  }
  if (a.type === 'text' && a.text) {
    const size = (a.fontSize || 0.028) * w;
    xs = [a.x1 * w, a.x1 * w + a.text.length * size * 0.55];
    ys = [a.y1 * h, a.y1 * h + size];
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function hitTestAnnot(a: Annot, fx: number, fy: number, w: number, h: number): boolean {
  const tol = 8;
  const px = fx * w, py = fy * h;
  if (a.type === 'pen' && a.pts) {
    for (let i = 1; i < a.pts.length; i++) {
      const x1 = a.pts[i - 1][0] * w, y1 = a.pts[i - 1][1] * h;
      const x2 = a.pts[i][0] * w, y2 = a.pts[i][1] * h;
      const dx = x2 - x1, dy = y2 - y1;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((px - x1) * dx + (py - y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      if (Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)) <= tol + a.width) return true;
    }
    return false;
  }
  if (a.type === 'arrow') {
    const x1 = a.x1 * w, y1 = a.y1 * h, x2 = a.x2 * w, y2 = a.y2 * h;
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((px - x1) * dx + (py - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)) <= tol + a.width;
  }
  const [bx1, by1, bx2, by2] = annotBoundsPx(a, w, h);
  return px >= bx1 - tol && px <= bx2 + tol && py >= by1 - tol && py <= by2 + tol;
}

// ---- display fractions -> unrotated PDF points (bottom-left origin) ----
function toPdfPoint(fx: number, fy: number, W: number, H: number, rotation: number): [number, number] {
  let ux: number, uy: number;
  if (rotation === 90) { ux = fy; uy = 1 - fx; }
  else if (rotation === 180) { ux = 1 - fx; uy = 1 - fy; }
  else if (rotation === 270) { ux = 1 - fy; uy = fx; }
  else { ux = fx; uy = fy; }
  return [ux * W, (1 - uy) * H];
}

function drawVectorAnnot(pg: any, a: Annot, W: number, H: number, rotation: number, cssW: number, font: any) {
  const { r, g, b } = hexToRgb01(a.color);
  const col = rgb(r, g, b);
  const ptsPerPx = W / Math.max(1, cssW);
  const lw = Math.max(0.75, a.width * ptsPerPx);
  const [x1, y1] = toPdfPoint(a.x1, a.y1, W, H, rotation);
  const [x2, y2] = toPdfPoint(a.x2, a.y2, W, H, rotation);
  if (a.type === 'highlight') {
    const n = normHighlight(a);
    const [nx1, ny1] = toPdfPoint(n.x1, n.y1, W, H, rotation);
    const [nx2, ny2] = toPdfPoint(n.x2, n.y2, W, H, rotation);
    pg.drawRectangle({ x: Math.min(nx1, nx2), y: Math.min(ny1, ny2), width: Math.abs(nx2 - nx1), height: Math.abs(ny2 - ny1), color: col, opacity: 0.35, borderWidth: 0 });
  } else if (a.type === 'underline') {
    const y = Math.min(y1, y2);
    pg.drawLine({ start: { x: x1, y }, end: { x: x2, y }, thickness: lw, color: col, opacity: 1 });
  } else if (a.type === 'circle') {
    pg.drawEllipse({ x: (x1 + x2) / 2, y: (y1 + y2) / 2, xScale: Math.abs(x2 - x1) / 2, yScale: Math.abs(y2 - y1) / 2, borderColor: col, borderWidth: lw, opacity: 1 });
  } else if (a.type === 'rect') {
    pg.drawRectangle({ x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1), borderColor: col, borderWidth: lw, opacity: 1 });
  } else if (a.type === 'arrow') {
    pg.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: lw, color: col, opacity: 1 });
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = Math.max(9, lw * 5);
    for (const da of [-0.45, 0.45]) {
      pg.drawLine({ start: { x: x2, y: y2 }, end: { x: x2 - head * Math.cos(ang + da), y: y2 - head * Math.sin(ang + da) }, thickness: lw, color: col, opacity: 1 });
    }
  } else if (a.type === 'pen' && a.pts && a.pts.length > 1) {
    for (let i = 1; i < a.pts.length; i++) {
      const [px1, py1] = toPdfPoint(a.pts[i - 1][0], a.pts[i - 1][1], W, H, rotation);
      const [px2, py2] = toPdfPoint(a.pts[i][0], a.pts[i][1], W, H, rotation);
      pg.drawLine({ start: { x: px1, y: py1 }, end: { x: px2, y: py2 }, thickness: lw, color: col, opacity: 1 });
    }
  } else if (a.type === 'text' && a.text) {
    const size = (a.fontSize || 0.028) * W;
    pg.drawText(a.text, { x: x1, y: y1 - size, size, font, color: col });
  }
}

export default function PdfViewer({ tool }: { tool: ToolDef }) {
  const [url, setUrl] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadLabel, setLoadLabel] = useState('');
  const [error, setError] = useState('');
  const [pdf, setPdf] = useState<any>(null);
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1); // multiplier on top of the fit scale
  const [previewZoom, setPreviewZoom] = useState<number | null>(null);
  const [zoomText, setZoomText] = useState('100');
  const [fitMode, setFitMode] = useState<'width' | 'page'>('width');
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [showThumbs, setShowThumbs] = useState(true);
  const [needPassword, setNeedPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [sourceSize, setSourceSize] = useState(0);
  const [jumpText, setJumpText] = useState('1');
  const [rendering, setRendering] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // ---- annotations ----
  const [annotMode, setAnnotMode] = useState(false);
  const [annotTool, setAnnotTool] = useState<AnnotType | 'select'>('highlight');
  const [annotColor, setAnnotColor] = useState(PALETTE[0]);
  const [annotWidth, setAnnotWidth] = useState(2);
  const [textSizeKey, setTextSizeKey] = useState<'S' | 'M' | 'L'>('M');
  const [annotations, setAnnotations] = useState<AnnotMap>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Annot | null>(null);
  const [textDraft, setTextDraft] = useState<{ x: number; y: number; text: string } | null>(null);
  // History lives in a ref (not state): undo/redo/push must read the CURRENT
  // annotations and stacks, never a stale render closure, and must not nest
  // setState calls inside another setState updater. setHistVersion only
  // re-renders so the Undo/Redo buttons update their disabled state.
  const histRef = useRef<{ undo: string[]; redo: string[] }>({ undo: [], redo: [] });
  const [, setHistVersion] = useState(0);
  const annotationsRef = useRef<AnnotMap>({});
  const [sourceId, setSourceId] = useState('');

  const stageRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const bytesRef = useRef<Uint8Array | null>(null);
  const exportOwner = useRef<symbol | null>(null);
  const renderToken = useRef(0);
  const thumbsToken = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null);
  const dragStart = useRef<{ x: number; y: number; sl: number; st: number; t: number } | null>(null);
  const lastTap = useRef(0);
  const cssSizeRef = useRef({ w: 0, h: 0 });
  const drawState = useRef<{ startFx: number; startFy: number; orig: Annot | null; moved: boolean } | null>(null);

  const annotCount = Object.values(annotations).reduce((n, arr) => n + arr.length, 0);

  const setSourceBytes = useCallback((bytes: Uint8Array | null) => {
    exportOwner.current = null;
    bytesRef.current = bytes;
    setDownloading(false);
  }, []);

  useLayoutEffect(() => () => { exportOwner.current = null; }, []);

  const closeDoc = useCallback(() => {
    try { pdf?.destroy?.(); } catch {}
    setPdf(null);
    setNumPages(0);
    setPage(1);
    setThumbs({});
    setZoom(1);
    setZoomText('100');
    setPreviewZoom(null);
    setRotation(0);
    setSourceBytes(null);
    setSourceName('');
    setSourceSize(0);
    setNeedPassword(false);
    setPassword('');
    setAnnotations({});
    setSelectedId(null);
    setDraft(null);
    setTextDraft(null);
    histRef.current = { undo: [], redo: [] };
    setHistVersion((v) => v + 1);
    setSourceId('');
  }, [pdf, setSourceBytes]);

  useEffect(() => () => { try { pdf?.destroy?.(); } catch {} }, [pdf]);

  const openBytes = useCallback(async (bytes: Uint8Array, name: string, id: string, pwd?: string) => {
    setError('');
    setNeedPassword(false);
    setLoading(true);
    setLoadLabel('Opening PDF…');
    try {
      const doc = await loadPdfJs(bytes, pwd);
      setSourceBytes(bytes);
      setPdf(doc);
      setNumPages(doc.numPages);
      setPage(1);
      setJumpText('1');
      setZoom(1);
      setZoomText('100');
      setPreviewZoom(null);
      setRotation(0);
      setThumbs({});
      setSourceName(name);
      setSourceSize(bytes.length);
      setSourceId(id);
      try {
        const saved = localStorage.getItem(`zeropdf-reader-annots:${id}`);
        setAnnotations(saved ? JSON.parse(saved) : {});
      } catch { setAnnotations({}); }
      setSelectedId(null);
      histRef.current = { undo: [], redo: [] };
      setHistVersion((v) => v + 1);
    } catch (e: any) {
      if (e && (e.name === 'PasswordException' || /password/i.test(String(e.message || '')))) {
        setSourceBytes(bytes);
        setSourceName(name);
        setSourceSize(bytes.length);
        setSourceId(id);
        setNeedPassword(true);
        setError('');
      } else {
        setError('Could not open this PDF. It may be damaged, or not a PDF at all.');
      }
    } finally {
      setLoading(false);
    }
  }, [setSourceBytes]);

  useEffect(() => { annotationsRef.current = annotations; }, [annotations]);

  // Persist annotations per document (survives reloads).
  useEffect(() => {
    if (!sourceId) return;
    try { localStorage.setItem(`zeropdf-reader-annots:${sourceId}`, JSON.stringify(annotations)); } catch {}
  }, [annotations, sourceId]);

  const loadFromUrl = useCallback(async (rawUrl: string) => {
    const target = rawUrl.trim();
    if (!target) { setError('Paste a PDF link first.'); return; }
    let parsed: URL;
    try { parsed = new URL(target); } catch { setError('That does not look like a valid URL — it must start with http:// or https://.'); return; }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      setError('Only http:// and https:// links can be loaded.');
      return;
    }
    setError('');
    setLoading(true);
    setLoadLabel('Fetching PDF…');
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 20000);
    try {
      const res = await fetch(target, { mode: 'cors', signal: ctrl.signal });
      if (!res.ok) { setError(`The server answered ${res.status} for that link. Check the URL, or download the PDF and upload it here instead.`); return; }
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const head = new TextDecoder().decode(bytes.slice(0, 5));
      if (head !== '%PDF-') { setError('That link did not return a PDF (the server sent something else). Download the file and upload it here instead.'); return; }
      closeDoc();
      await openBytes(bytes, parsed.pathname.split('/').pop() || 'document.pdf', `url:${target}`);
    } catch (e: any) {
      if (e?.name === 'AbortError') setError('The server took too long to answer (20s). Try again, or download the PDF and upload it here.');
      else setError('Could not fetch that link. The server may block cross-site fetching (CORS) — download the PDF and upload it here instead.');
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  }, [closeDoc, openBytes]);

  const loadSample = useCallback(() => { setUrl(SAMPLE_URL); loadFromUrl(SAMPLE_URL); }, [loadFromUrl]);

  // Upload path (DropZone onFiles gives the full current selection).
  useEffect(() => {
    const f = files[0];
    if (!f) return;
    (async () => {
      setLoading(true);
      setLoadLabel('Opening PDF…');
      try {
        const bytes = new Uint8Array(await f.arrayBuffer());
        closeDoc();
        await openBytes(bytes, f.name, `file:${f.name}:${f.size}`);
      } catch {
        setError('Could not read that file.');
      } finally {
        setLoading(false);
      }
    })();
  }, [files]); // eslint-disable-line react-hooks/exhaustive-deps

  const drawOverlay = useCallback(() => {
    const ov = overlayRef.current;
    const cv = canvasRef.current;
    if (!ov || !cv) return;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    cssSizeRef.current = { w, h };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ov.width = Math.max(1, Math.round(w * dpr));
    ov.height = Math.max(1, Math.round(h * dpr));
    ov.style.width = `${w}px`;
    ov.style.height = `${h}px`;
    const ctx = ov.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const list = annotations[page] || [];
    for (const a of list) {
      drawAnnotOnCanvas(ctx, a, w, h);
      if (a.id === selectedId) {
        const [bx1, by1, bx2, by2] = annotBoundsPx(a, w, h);
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#2b8bf2';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx1 - 4, by1 - 4, bx2 - bx1 + 8, by2 - by1 + 8);
        ctx.restore();
      }
    }
    if (draft) drawAnnotOnCanvas(ctx, draft, w, h);
  }, [annotations, page, selectedId, draft]);

  // ---- main render ----
  useEffect(() => {
    if (!pdf || !canvasRef.current || !wrapRef.current) return;
    const token = ++renderToken.current;
    setRendering(true);
    (async () => {
      try {
        const p = await pdf.getPage(page);
        const natural = p.getViewport({ scale: 1, rotation });
        const cw = Math.max(200, wrapRef.current!.clientWidth - 4);
        const maxH = Math.max(320, Math.round(window.innerHeight * 0.72));
        const fitScale = fitMode === 'width'
          ? cw / natural.width
          : Math.min(cw / natural.width, maxH / natural.height);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const canvas = await renderPageCanvas(pdf, page, fitScale * zoom * dpr, rotation);
        if (token !== renderToken.current) return;
        const c = canvasRef.current!;
        c.width = canvas.width;
        c.height = canvas.height;
        c.style.width = `${Math.floor(canvas.width / dpr)}px`;
        c.style.height = `${Math.floor(canvas.height / dpr)}px`;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(canvas, 0, 0);
        drawOverlay();
      } catch {
        if (token === renderToken.current) setError('Could not render this page.');
      } finally {
        if (token === renderToken.current) setRendering(false);
      }
    })();
    // drawOverlay intentionally NOT a dep: it changes on every annotation
    // draft move, and must not force a full PDF re-render per mousemove.
    // The overlay-only effect below repaints the overlay on its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdf, page, zoom, fitMode, rotation]);

  // Redraw the overlay when annotations change (no PDF re-render needed).
  useEffect(() => { drawOverlay(); }, [drawOverlay]);

  // ---- thumbnails (background, capped) ----
  useEffect(() => {
    if (!pdf) return;
    const token = ++thumbsToken.current;
    let cancelled = false;
    (async () => {
      const n = Math.min(numPages, MAX_THUMBS);
      for (let i = 1; i <= n; i++) {
        if (cancelled || token !== thumbsToken.current) return;
        try {
          const c = await renderPageCanvas(pdf, i, 0.16, rotation);
          if (cancelled || token !== thumbsToken.current) return;
          setThumbs((prev) => ({ ...prev, [i]: c.toDataURL('image/jpeg', 0.7) }));
        } catch { /* one bad thumb must not stop the rest */ }
      }
    })();
    return () => { cancelled = true; };
  }, [pdf, numPages, rotation]);

  // ---- navigation ----
  const goTo = useCallback((n: number) => {
    if (!numPages) return;
    const next = Math.max(1, Math.min(numPages, n));
    setPage(next);
    setJumpText(String(next));
    setSelectedId(null);
    setDraft(null);
    setTextDraft(null);
    wrapRef.current?.scrollTo({ top: 0, left: 0 });
  }, [numPages]);

  // ---- annotation history (ref-based: deterministic, no stale closures) ----
  const pushHistory = useCallback(() => {
    const h = histRef.current;
    h.undo.push(JSON.stringify(annotationsRef.current));
    if (h.undo.length > 50) h.undo.shift();
    h.redo = [];
    setHistVersion((v) => v + 1);
  }, []);

  const undo = useCallback(() => {
    const h = histRef.current;
    const last = h.undo.pop();
    if (last === undefined) return;
    h.redo.push(JSON.stringify(annotationsRef.current));
    setAnnotations(JSON.parse(last));
    setSelectedId(null);
    setHistVersion((v) => v + 1);
  }, []);

  const redo = useCallback(() => {
    const h = histRef.current;
    const last = h.redo.pop();
    if (last === undefined) return;
    h.undo.push(JSON.stringify(annotationsRef.current));
    setAnnotations(JSON.parse(last));
    setSelectedId(null);
    setHistVersion((v) => v + 1);
  }, []);

  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    pushHistory();
    setAnnotations((prev) => ({ ...prev, [page]: (prev[page] || []).filter((a) => a.id !== selectedId) }));
    setSelectedId(null);
  }, [selectedId, page, pushHistory]);

  const clearPage = useCallback(() => {
    if (!(annotations[page] || []).length) return;
    pushHistory();
    setAnnotations((prev) => ({ ...prev, [page]: [] }));
    setSelectedId(null);
  }, [annotations, page, pushHistory]);

  const clearAll = useCallback(() => {
    if (!annotCount) return;
    pushHistory();
    setAnnotations({});
    setSelectedId(null);
    try { if (sourceId) localStorage.removeItem(`zeropdf-reader-annots:${sourceId}`); } catch {}
  }, [annotCount, pushHistory, sourceId]);

  // ---- annotation pointer handlers (on the overlay canvas) ----
  const fracFromEvent = (e: React.PointerEvent): [number, number] => {
    const r = overlayRef.current!.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    ];
  };

  const onOverlayPointerDown = (e: React.PointerEvent) => {
    if (pointers.current.size >= 1) return; // second finger: let the stage pinch instead
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const [fx, fy] = fracFromEvent(e);
    const { w, h } = cssSizeRef.current;
    if (annotTool === 'select') {
      const list = annotations[page] || [];
      const hit = [...list].reverse().find((a) => hitTestAnnot(a, fx, fy, w, h));
      if (hit) {
        setSelectedId(hit.id);
        pushHistory(); // history at drag start, so undo restores the pre-drag spot
        drawState.current = { startFx: fx, startFy: fy, orig: JSON.parse(JSON.stringify(hit)), moved: false };
      } else {
        setSelectedId(null);
        drawState.current = null;
      }
      return;
    }
    if (annotTool === 'text') {
      setTextDraft({ x: fx, y: fy, text: '' });
      return;
    }
    pushHistory();
    const base: Annot = {
      id: uid(), type: annotTool, x1: fx, y1: fy, x2: fx, y2: fy,
      color: annotColor, width: annotWidth,
      fontSize: TEXT_SIZES[textSizeKey],
      pts: annotTool === 'pen' ? [[fx, fy]] : undefined,
    };
    drawState.current = { startFx: fx, startFy: fy, orig: null, moved: false };
    setDraft(base);
  };

  const onOverlayPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const [fx, fy] = fracFromEvent(e);
    const st = drawState.current;
    if (annotTool === 'select' && st?.orig) {
      const dx = fx - st.startFx, dy = fy - st.startFy;
      if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) st.moved = true;
      if (!st.moved) return;
      const id = st.orig.id;
      setAnnotations((prev) => ({
        ...prev,
        [page]: (prev[page] || []).map((a) => {
          if (a.id !== id) return a;
          const moved: Annot = { ...a, x1: st.orig!.x1 + dx, y1: st.orig!.y1 + dy, x2: st.orig!.x2 + dx, y2: st.orig!.y2 + dy };
          if (a.pts) moved.pts = st.orig!.pts!.map(([px, py]) => [px + dx, py + dy] as [number, number]);
          return moved;
        }),
      }));
      return;
    }
    setDraft((d) => {
      if (!d) return d;
      if (d.type === 'pen') return { ...d, x2: fx, y2: fy, pts: [...(d.pts || []), [fx, fy]] };
      return { ...d, x2: fx, y2: fy };
    });
  };

  const onOverlayPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    drawState.current = null;
    if (annotTool === 'select') return; // move already applied live; history was pushed at drag start
    setDraft((d) => {
      if (!d) return d;
      // A highlight only needs width (its height is snapped at commit);
      // anything else needs a real drag in at least one direction.
      const tooSmall = d.type === 'highlight'
        ? Math.abs(d.x2 - d.x1) < 0.005
        : Math.abs(d.x2 - d.x1) < 0.005 && Math.abs(d.y2 - d.y1) < 0.005 && (d.type !== 'pen' || (d.pts || []).length < 2);
      if (tooSmall) return null; // accidental tap: drop the draft (history entry stays harmless)
      const committed = normHighlight(d);
      setAnnotations((prev) => ({ ...prev, [page]: [...(prev[page] || []), committed] }));
      return null;
    });
  };

  // ---- stage gestures: swipe / double-tap / pinch / pan (pointer events) ----
  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchStart.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
      dragStart.current = null;
    } else if (pointers.current.size === 1) {
      const w = wrapRef.current;
      dragStart.current = { x: e.clientX, y: e.clientY, sl: w ? w.scrollLeft : 0, st: w ? w.scrollTop : 0, t: Date.now() };
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinchStart.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist > 10) commitZoom(pinchStart.current.zoom * (dist / pinchStart.current.dist));
      return;
    }
    if (pointers.current.size === 1 && dragStart.current && wrapRef.current) {
      const w = wrapRef.current;
      // Vertical drag always pans (a tall page at fit-width still needs
      // scrolling on a phone). Horizontal drag pans only when zoomed in;
      // at fit width a horizontal flick is a page swipe (pointerup decides).
      w.scrollTop = dragStart.current.st - (e.clientY - dragStart.current.y);
      if (zoom > 1) w.scrollLeft = dragStart.current.sl - (e.clientX - dragStart.current.x);
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const wasSingle = pointers.current.size === 1;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (!wasSingle || !dragStart.current) { dragStart.current = null; return; }
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    const dt = Date.now() - dragStart.current.t;
    dragStart.current = null;
    // Double-tap toggles zoom (fit ↔ 2x).
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 300) {
      const now = Date.now();
      if (now - lastTap.current < 350) {
        commitZoom(zoom > 1.2 ? 1 : 2);
        lastTap.current = 0;
        return;
      }
      lastTap.current = now;
      return;
    }
    // Horizontal swipe changes page — only when not zoomed in and not annotating.
    if (!annotMode && zoom === 1 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) goTo(page + 1);
      else goTo(page - 1);
    }
  };

  // ---- download the annotated PDF (vector first, raster fallback) ----
  const downloadAnnotated = useCallback(async () => {
    const sourceBytes = bytesRef.current;
    if (!pdf || !sourceBytes || !annotCount || exportOwner.current) return;
    const owner = Symbol();
    exportOwner.current = owner;
    const isCurrent = () => exportOwner.current === owner && bytesRef.current === sourceBytes;
    setDownloading(true);
    setError('');
    try {
      const base = (sourceName || 'document.pdf').replace(/\.pdf$/i, '');
      try {
        const doc = await PDFDocument.load(sourceBytes.slice(), { ignoreEncryption: true });
        if (!isCurrent()) return;
        const font = await doc.embedFont(StandardFonts.Helvetica);
        if (!isCurrent()) return;
        const pages = doc.getPages();
        for (let i = 0; i < pages.length; i++) {
          const list = annotations[i + 1];
          if (!list?.length) continue;
          const pg = pages[i];
          const { width: W, height: H } = pg.getSize();
          for (const a of list) drawVectorAnnot(pg, a, W, H, rotation, cssSizeRef.current.w, font);
        }
        const out = await doc.save();
        if (isCurrent()) downloadBytes(out, `${base}-annotated.pdf`, 'application/pdf');
        return;
      } catch {
        // Vector write failed (e.g. unusual PDF structure) — raster fallback.
      }
      if (!isCurrent()) return;
      const doc = await PDFDocument.create();
      const scale = numPages > 50 ? 2 : 3;
      if (!isCurrent()) return;
      for (let i = 1; i <= numPages; i++) {
        const canvas = await renderPageCanvas(pdf, i, scale, rotation);
        if (!isCurrent()) return;
        const ctx = canvas.getContext('2d')!;
        const list = annotations[i] || [];
        if (list.length) {
          const pxScale = canvas.width / Math.max(1, cssSizeRef.current.w);
          for (const a of list) drawAnnotOnCanvas(ctx, a, canvas.width, canvas.height, pxScale);
        }
        const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.95));
        if (!isCurrent()) return;
        if (!blob) throw new Error('canvas export failed');
        const buf = new Uint8Array(await blob.arrayBuffer());
        if (!isCurrent()) return;
        const img = await doc.embedJpg(buf);
        if (!isCurrent()) return;
        const p = await pdf.getPage(i);
        if (!isCurrent()) return;
        const vp = p.getViewport({ scale: 1, rotation: 0 });
        const pg = doc.addPage([vp.width, vp.height]);
        pg.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
      }
      const out = await doc.save();
      if (isCurrent()) downloadBytes(out, `${base}-annotated.pdf`, 'application/pdf');
    } catch {
      if (isCurrent()) setError('Could not write the annotations into this PDF. You can still download the original below.');
    } finally {
      if (exportOwner.current === owner) {
        exportOwner.current = null;
        setDownloading(false);
      }
    }
  }, [pdf, annotations, annotCount, numPages, rotation, sourceName]);

  // Commit a zoom value: clamp to the slider range, apply it, clear any
  // smooth-zoom preview, and sync the typed % box. (Restored 2026-12-11:
  // the batch-45b history refactor accidentally dropped this definition,
  // which left 11 bare commitZoom() calls in the chunk and broke hydration
  // with "ReferenceError: commitZoom is not defined" — the whole Reader
  // failed to mount on preview ae1396f8.)
  const commitZoom = useCallback((z: number) => {
    const next = Math.min(4, Math.max(0.5, z));
    setZoom(next);
    setPreviewZoom(null);
    setZoomText(String(Math.round(next * 100)));
  }, []);

  const zoomPct = Math.round((previewZoom ?? zoom) * 100);
  const selectedAnnot = selectedId ? (annotations[page] || []).find((a) => a.id === selectedId) || null : null;

  const updateSelected = useCallback((patch: Partial<Annot>) => {
    if (!selectedId) return;
    pushHistory();
    setAnnotations((prev) => ({
      ...prev,
      [page]: (prev[page] || []).map((a) => (a.id === selectedId ? { ...a, ...patch } : a)),
    }));
  }, [selectedId, page, pushHistory]);

  // Commit a pending smooth-zoom preview if the user pauses mid-drag.
  useEffect(() => {
    if (previewZoom === null) return;
    const t = window.setTimeout(() => commitZoom(previewZoom), 600);
    return () => window.clearTimeout(t);
  }, [previewZoom, commitZoom]);

  const commitTextDraft = useCallback(() => {
    setTextDraft((td) => {
      if (!td) return td;
      if (td.text.trim()) {
        pushHistory();
        const a: Annot = { id: uid(), type: 'text', x1: td.x, y1: td.y, x2: td.x, y2: td.y, text: td.text.trim(), color: annotColor, width: annotWidth, fontSize: TEXT_SIZES[textSizeKey] };
        setAnnotations((prev) => ({ ...prev, [page]: [...(prev[page] || []), a] }));
      }
      return null;
    });
  }, [page, annotColor, annotWidth, textSizeKey, pushHistory]);

  // Keyboard: arrows/space/PageUp/PageDown/Home/End navigate; Delete /
  // Backspace removes the selected mark; Ctrl/Cmd+Z undoes, Ctrl/Cmd+Y
  // (or Ctrl/Cmd+Shift+Z) redoes. (Restored 2026-12-11: the batch-45b
  // history refactor dropped this whole effect along with commitZoom, which
  // is why the Delete key did nothing while the toolbar Delete button —
  // which calls deleteSelected directly — worked fine. The on-page hint
  // promises "Delete key to remove", so this must stay.)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!pdf) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) { e.preventDefault(); deleteSelected(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')) { e.preventDefault(); redo(); return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); goTo(Math.min(numPages, page + 1)); return; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); goTo(Math.max(1, page - 1)); return; }
      if (e.key === 'Home') { e.preventDefault(); goTo(1); return; }
      if (e.key === 'End') { e.preventDefault(); goTo(numPages); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pdf, page, numPages, goTo, selectedId, undo, redo, deleteSelected]);

  const toolButtons: Array<{ key: AnnotType | 'select'; label: string }> = [
    { key: 'select', label: 'Select' },
    { key: 'highlight', label: 'Highlight' },
    { key: 'underline', label: 'Underline' },
    { key: 'circle', label: 'Circle' },
    { key: 'rect', label: 'Rectangle' },
    { key: 'arrow', label: 'Arrow' },
    { key: 'pen', label: 'Pen' },
    { key: 'text', label: 'Text' },
  ];

  return (
    <div className="space-y-4">
      {!pdf && !needPassword && (
        <div className="space-y-3">
          <label className="block text-sm font-medium">PDF link</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              inputMode="url"
              value={url}
              onInput={(e) => setUrl((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => { if (e.key === 'Enter') loadFromUrl(url); }}
              placeholder="https://example.com/document.pdf"
              className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
            <button
              type="button"
              onClick={() => loadFromUrl(url)}
              disabled={loading}
              className="rounded-lg bg-[#2b8bf2] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {loading ? 'Loading…' : 'Open PDF'}
            </button>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Paste any public PDF link. Some servers block cross-site fetching — if a link will not load, download the PDF and upload it here instead.
            {' '}<button type="button" className="underline" onClick={loadSample}>Try a sample PDF</button>
          </p>
          <DropZone accept=".pdf,application/pdf" label="OR DROP A PDF HERE TO VIEW IT" files={files} onFiles={setFiles} />
        </div>
      )}

      {loading && (
        <div className="rounded-xl border border-neutral-300 bg-white px-4 py-6 text-center text-sm dark:border-neutral-700 dark:bg-neutral-900" role="status">
          {loadLabel || 'Loading…'}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-400/50 bg-red-500/10 px-4 py-3 text-sm" role="alert">{error}</div>
      )}

      {needPassword && (
        <div className="space-y-3 rounded-xl border border-neutral-300 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-sm font-medium">This PDF is password-protected.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="password"
              value={password}
              onInput={(e) => setPassword((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && bytesRef.current) openBytes(bytesRef.current, sourceName || 'document.pdf', sourceId || 'unknown', password); }}
              placeholder="PDF password"
              className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
            <button
              type="button"
              onClick={() => bytesRef.current && openBytes(bytesRef.current, sourceName || 'document.pdf', sourceId || 'unknown', password)}
              className="rounded-lg bg-[#2b8bf2] px-4 py-2 text-sm font-semibold text-white"
            >
              Unlock &amp; view
            </button>
          </div>
          <button type="button" className="text-xs underline" onClick={() => { setNeedPassword(false); setError(''); setSourceBytes(null); }}>Cancel</button>
        </div>
      )}

      {pdf && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="font-medium break-all">{sourceName}</span>
            <span className="text-neutral-500 dark:text-neutral-400">{numPages} page{numPages === 1 ? '' : 's'}{sourceSize ? ` · ${formatBytes(sourceSize)}` : ''}{annotCount ? ` · ${annotCount} mark${annotCount === 1 ? '' : 's'}` : ''}</span>
            <button type="button" className="ml-auto text-xs underline" onClick={() => { closeDoc(); setUrl(''); setFiles([]); setAnnotMode(false); }}>Close &amp; open another</button>
          </div>

          {showThumbs && numPages > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Page thumbnails">
              {Array.from({ length: Math.min(numPages, MAX_THUMBS) }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => goTo(n)}
                  className={`shrink-0 rounded-lg border p-1 text-center ${n === page ? 'border-[#2b8bf2] bg-[#2b8bf2]/10' : 'border-neutral-300 dark:border-neutral-700'}`}
                  aria-label={`Go to page ${n}`}
                >
                  {thumbs[n]
                    ? <img src={thumbs[n]} alt="" className="h-16 w-auto rounded" />
                    : <span className="flex h-16 w-12 items-center justify-center text-xs text-neutral-500">…</span>}
                  <span className="block text-[11px]">{n}</span>
                </button>
              ))}
              {numPages > MAX_THUMBS && <span className="self-center shrink-0 text-xs text-neutral-500">+{numPages - MAX_THUMBS} more — use the page box below</span>}
            </div>
          )}

          <div
            ref={stageRef}
            className="touch-none select-none overflow-hidden rounded-xl border border-neutral-300 bg-neutral-500 dark:border-neutral-700 dark:bg-neutral-600"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div ref={wrapRef} className="max-h-[72vh] overflow-auto">
              <div className="relative flex min-h-[200px] items-start justify-center p-1">
                {rendering && <span className="absolute z-10 mt-4 rounded bg-black/60 px-2 py-1 text-xs text-white">Rendering…</span>}
                <div className="relative" style={previewZoom !== null ? { transform: `scale(${previewZoom / zoom})`, transformOrigin: '0 0' } : undefined}>
                  <canvas ref={canvasRef} className="block max-w-none rounded bg-white shadow-lg" />
                  <canvas
                    ref={overlayRef}
                    className="absolute left-0 top-0 rounded"
                    style={{ pointerEvents: annotMode ? 'auto' : 'none', touchAction: 'none' }}
                    onPointerDown={onOverlayPointerDown}
                    onPointerMove={onOverlayPointerMove}
                    onPointerUp={onOverlayPointerUp}
                    onPointerCancel={onOverlayPointerUp}
                  />
                  {textDraft && (
                    <input
                      autoFocus
                      value={textDraft.text}
                      onInput={(e) => setTextDraft((td) => (td ? { ...td, text: (e.target as HTMLInputElement).value } : td))}
                      onKeyDown={(e) => { if (e.key === 'Enter') commitTextDraft(); if (e.key === 'Escape') setTextDraft(null); }}
                      onBlur={commitTextDraft}
                      onPointerDown={(e) => e.stopPropagation()}
                      placeholder="Type a note…"
                      aria-label="Annotation text"
                      className="absolute z-20 w-40 rounded border border-[#2b8bf2] bg-white px-2 py-1 text-sm shadow-lg dark:bg-neutral-900"
                      style={{ left: `${textDraft.x * cssSizeRef.current.w}px`, top: `${textDraft.y * cssSizeRef.current.h}px`, fontSize: `${Math.max(12, TEXT_SIZES[textSizeKey] * cssSizeRef.current.w)}px` }}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
          <p className="text-center text-xs text-neutral-500 dark:text-neutral-400">
            {annotMode
              ? 'Annotate mode: drag on the page to draw. Tap a mark to select it, drag it to move, Delete key to remove.'
              : 'Swipe left / right to change page · pinch or double-tap to zoom · drag to pan when zoomed · ← → keys work too'}
          </p>

          <div className="sticky bottom-0 z-10 rounded-xl border border-neutral-300 bg-white p-2 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
              <button type="button" onClick={() => goTo(page - 1)} disabled={page <= 1} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-neutral-700" aria-label="Previous page">‹ Prev</button>
              <label className="flex items-center gap-1 text-sm">
                Page
                <input
                  type="number"
                  min={1}
                  max={numPages}
                  value={jumpText}
                  onInput={(e) => setJumpText((e.target as HTMLInputElement).value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') goTo(parseInt(jumpText, 10) || page); }}
                  onBlur={() => goTo(parseInt(jumpText, 10) || page)}
                  className="w-14 rounded border border-neutral-300 bg-white px-2 py-1 text-center text-sm dark:border-neutral-700 dark:bg-neutral-900"
                  aria-label="Page number"
                />
                / {numPages}
              </label>
              <button type="button" onClick={() => goTo(page + 1)} disabled={page >= numPages} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-neutral-700" aria-label="Next page">Next ›</button>
              <span className="mx-1 hidden h-6 w-px bg-neutral-300 sm:block dark:bg-neutral-700" />
              <button type="button" onClick={() => commitZoom(zoom - 0.25)} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700" aria-label="Zoom out">−</button>
              <input
                type="range"
                min={50}
                max={400}
                step={5}
                value={zoomPct}
                onInput={(e) => setPreviewZoom(Number((e.target as HTMLInputElement).value) / 100)}
                onPointerUp={(e) => commitZoom(Number((e.target as HTMLInputElement).value) / 100)}
                onKeyUp={(e) => commitZoom(Number((e.target as HTMLInputElement).value) / 100)}
                className="w-28 sm:w-48"
                aria-label="Zoom slider"
              />
              <label className="flex items-center gap-0.5 text-sm">
                <input
                  type="number"
                  min={50}
                  max={400}
                  value={zoomText}
                  onInput={(e) => setZoomText((e.target as HTMLInputElement).value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') commitZoom(Number(zoomText) / 100); }}
                  onBlur={() => commitZoom(Number(zoomText) / 100)}
                  className="w-16 rounded border border-neutral-300 bg-white px-2 py-1 text-center text-sm dark:border-neutral-700 dark:bg-neutral-900"
                  aria-label="Zoom percent"
                />
                %
              </label>
              <button type="button" onClick={() => commitZoom(zoom + 0.25)} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700" aria-label="Zoom in">+</button>
              <button type="button" onClick={() => { setFitMode('width'); commitZoom(1); }} className={`rounded-lg border px-3 py-2 text-sm ${fitMode === 'width' ? 'border-[#2b8bf2] bg-[#2b8bf2]/10' : 'border-neutral-300 dark:border-neutral-700'}`}>Fit width</button>
              <button type="button" onClick={() => { setFitMode('page'); commitZoom(1); }} className={`rounded-lg border px-3 py-2 text-sm ${fitMode === 'page' ? 'border-[#2b8bf2] bg-[#2b8bf2]/10' : 'border-neutral-300 dark:border-neutral-700'}`}>Fit page</button>
              <button type="button" onClick={() => setRotation((r) => ((r + 90) % 360) as 0 | 90 | 180 | 270)} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700" aria-label="Rotate page">Rotate ⟳</button>
              <button type="button" onClick={() => setShowThumbs((s) => !s)} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700">{showThumbs ? 'Hide pages' : 'Show pages'}</button>
              <button type="button" onClick={() => { setAnnotMode((m) => !m); setSelectedId(null); setDraft(null); setTextDraft(null); if (!annotMode) setAnnotTool('highlight'); }} className={`rounded-lg border px-3 py-2 text-sm ${annotMode ? 'border-[#2b8bf2] bg-[#2b8bf2] text-white' : 'border-neutral-300 dark:border-neutral-700'}`}>Annotate</button>
              {bytesRef.current && (
                <button type="button" onClick={() => bytesRef.current && downloadBlob(new Blob([bytesRef.current as any], { type: 'application/pdf' }), sourceName || 'document.pdf')} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700">Download original</button>
              )}
            </div>

            {annotMode && (
              <div className="mt-2 border-t border-neutral-200 pt-2 dark:border-neutral-800">
                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
                  {toolButtons.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => { setAnnotTool(t.key); setSelectedId(null); setTextDraft(null); }}
                      className={`rounded-lg border px-2.5 py-1.5 text-sm ${annotTool === t.key ? 'border-[#2b8bf2] bg-[#2b8bf2]/10' : 'border-neutral-300 dark:border-neutral-700'}`}
                    >
                      {t.label}
                    </button>
                  ))}
                  <span className="mx-1 hidden h-6 w-px bg-neutral-300 sm:block dark:bg-neutral-700" />
                  {PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => { setAnnotColor(c); if (selectedAnnot) updateSelected({ color: c }); }}
                      aria-label={`Colour ${c}`}
                      className={`h-6 w-6 rounded-full border ${annotColor === c ? 'ring-2 ring-[#2b8bf2] ring-offset-1' : 'border-black/20'}`}
                      style={{ background: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={annotColor}
                    onInput={(e) => { const v = (e.target as HTMLInputElement).value; setAnnotColor(v); if (selectedAnnot) updateSelected({ color: v }); }}
                    aria-label="Custom colour"
                    className="h-6 w-8 cursor-pointer rounded border border-neutral-300 bg-white p-0.5 dark:border-neutral-700 dark:bg-neutral-900"
                  />
                  {annotTool !== 'text' && (
                    <label className="flex items-center gap-1 text-sm">
                      Width
                      <select
                        value={annotWidth}
                        onChange={(e) => { const v = Number((e.target as HTMLSelectElement).value); setAnnotWidth(v); if (selectedAnnot) updateSelected({ width: v }); }}
                        className="rounded border border-neutral-300 bg-white px-1 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                        aria-label="Line width"
                      >
                        {WIDTHS.map((w) => <option key={w} value={w}>{w}px</option>)}
                      </select>
                    </label>
                  )}
                  {annotTool === 'text' && (
                    <label className="flex items-center gap-1 text-sm">
                      Size
                      <select
                        value={textSizeKey}
                        onChange={(e) => setTextSizeKey((e.target as HTMLSelectElement).value as 'S' | 'M' | 'L')}
                        className="rounded border border-neutral-300 bg-white px-1 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                        aria-label="Text size"
                      >
                        <option value="S">Small</option>
                        <option value="M">Medium</option>
                        <option value="L">Large</option>
                      </select>
                    </label>
                  )}
                  <span className="mx-1 hidden h-6 w-px bg-neutral-300 sm:block dark:bg-neutral-700" />
                  <button type="button" onClick={undo} disabled={!histRef.current.undo.length} className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-sm disabled:opacity-40 dark:border-neutral-700">Undo</button>
                  <button type="button" onClick={redo} disabled={!histRef.current.redo.length} className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-sm disabled:opacity-40 dark:border-neutral-700">Redo</button>
                  <button type="button" onClick={deleteSelected} disabled={!selectedId} className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-sm disabled:opacity-40 dark:border-neutral-700">Delete</button>
                  <button type="button" onClick={clearPage} disabled={!(annotations[page] || []).length} className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-sm disabled:opacity-40 dark:border-neutral-700">Clear page</button>
                  <button type="button" onClick={clearAll} disabled={!annotCount} className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-sm disabled:opacity-40 dark:border-neutral-700">Clear all</button>
                  <button
                    type="button"
                    onClick={downloadAnnotated}
                    disabled={!annotCount || downloading}
                    className="rounded-lg bg-[#2b8bf2] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {downloading ? 'Preparing…' : `Download annotated${annotCount ? ` (${annotCount})` : ''}`}
                  </button>
                </div>
                <p className="mt-1.5 text-center text-xs text-neutral-500 dark:text-neutral-400">
                  Drag on the page to draw · tap a mark to select it, drag it to move, Delete key to remove · changing colour or width updates the selected mark · marks are saved in this browser for this document.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
