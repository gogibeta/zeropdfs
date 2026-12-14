import { PDF_EDIT_ALIAS } from '../lib/slugAliases';
import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, rgb, PDFName, PDFArray, PDFString, degrees } from 'pdf-lib';
import type { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import {
  addWatermark,
  addPageNumbersOrHeaders,
  addBatesNumbers,
  flattenPdf,
  invertPdfColors,
  applyDestructiveRedaction,
  textRunRedactionBox,
  loadPdfJs,
} from '../lib/pdfEngine';
import { signPdfCryptographically, signPdfIncrementally, inspectPdfSignatures, getOrCreateSigningIdentity, storedIdentityCertDer, type PdfSignatureReport, type StoredSigningIdentity } from '../lib/pdfCryptoSign';
import { groupTextItemsIntoLines, removeTextInDoc, editTextLineInDoc, removeImageAtPoint, type TextLine } from '../lib/pdfTextEdit';
import { processImageCanvas } from '../lib/imageEngine';
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';
import { CaptionControls, CaptionDragChip, burnCaptionIntoBlob, defaultCaption, type CaptionState } from '../components/CaptionOverlay';

// One-tap colour swatches (the native colour picker is unreliable under
// automation and slow to use — swatches are plain buttons that always work).
const SWATCHES = ['#111827', '#2563eb', '#dc2626', '#16a34a', '#7c3aed', '#ea580c'];
const Swatches = ({ value, onPick }: { value: string; onPick: (c: string) => void }) => (
  <span className="flex items-center gap-1">
    {SWATCHES.map((c) => (
      <button key={c} type="button" aria-label={`Colour ${c}`} title={c} onClick={() => onPick(c)} className={`w-5 h-5 rounded-full border ${value?.toLowerCase() === c ? 'ring-2 ring-offset-1 ring-neutral-400' : 'border-neutral-300'}`} style={{ backgroundColor: c }} />
    ))}
  </span>
);

// Small inline SVG icons for the tool rail (ZeroPDFs inline: icon + label, no
// text-only buttons). Stroke-only, currentColor, 16px.
const ToolIcon = ({ k }: { k: string }) => {
  const common = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (k) {
    case 'select': return (<svg {...common}><path d="M6 3l6.5 17 2.3-6.8L21 11z" /></svg>);
    case 'add-text': return (<svg {...common}><path d="M5 6V4h14v2M12 4v16M9 20h6" /></svg>);
    case 'image': return (<svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M3 17l5-5 4 4 3-3 6 6" /></svg>);
    case 'rect': return (<svg {...common}><rect x="4" y="6" width="16" height="12" rx="1" /></svg>);
    case 'ellipse': return (<svg {...common}><ellipse cx="12" cy="12" rx="8" ry="6" /></svg>);
    case 'line': return (<svg {...common}><path d="M5 19L19 5" /></svg>);
    case 'arrow': return (<svg {...common}><path d="M4 20L20 4M14 4h6v6" /></svg>);
    case 'draw': return (<svg {...common}><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z" /></svg>);
    case 'highlight': return (<svg {...common}><rect x="3" y="12" width="14" height="5" rx="1" transform="rotate(-30 10 14)" /><path d="M17 7l4 4" /></svg>);
    case 'strike': return (<svg {...common}><path d="M4 8h16M4 16h16" /><path d="M3 12h18" strokeWidth={2.6} /></svg>);
    case 'underline': return (<svg {...common}><path d="M6 4v7a6 6 0 0 0 12 0V4" /><path d="M4 20h16" /></svg>);
    case 'whiteout': return (<svg {...common}><path d="M5 19l8-8 4 4-5 5H5z" /><path d="M13 11l4-4" /></svg>);
    case 'link': return (<svg {...common}><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>);
    case 'delete-image': return (<svg {...common}><path d="M4 4l16 16M20 4L4 20" /></svg>);
    case 'stamp': return (<svg {...common}><rect x="5" y="9" width="14" height="10" rx="1" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /><path d="M9 13.5l2 2 4-4" /></svg>);
    case 'signature': return (<svg {...common}><path d="M3 16c3-6 5 3 8-3s5 4 8-2 3 2 2 3" /></svg>);
    case 'field-text': return (<svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 10h6M7 14h10" /></svg>);
    case 'field-check': return (<svg {...common}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8.5 12.5l2.5 2.5 4.5-5" /></svg>);
    case 'field-dropdown': return (<svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M8 10l4 4 4-4" /></svg>);
    case 'field-radio': return (<svg {...common}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" /></svg>);
    case 'crop': return (<svg {...common}><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14" /></svg>);
    default: return (<svg {...common}><rect x="5" y="5" width="14" height="14" rx="2" /></svg>);
  }
};

export default function EditAnnotateTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_EDIT_ALIAS[tool.slug] || tool.slug;

  const [files, setFiles] = useState<File[]>([]);
  const { busy, begin: beginJob, end: endJob } = useBusyJob();
  // Keep the display scale honest when the window resizes (phone rotate).
  useEffect(() => {
    const onResize = () => { if (editCanvasRef.current) setDispScale(editCanvasRef.current.clientWidth / pageWRef.current); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  // Last produced file: rendered as a real Download button (a user gesture).
  // Auto-download from inside an async job is unreliable, so the button is
  // the primary path; the global DownloadBar is the fallback.
  const [dl, setDl] = useState<{ blob: Blob; name: string } | null>(null);
  const saveBlob = (blob: Blob, name: string) => { setDl({ blob, name }); downloadBlob(blob, name); };
  const saveBytes = (bytes: Uint8Array, name: string, mime?: string) => {
    setDl({ blob: new Blob([bytes], { type: mime || 'application/pdf' }), name });
    downloadBytes(bytes, name, mime);
  };

  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // Applies ONLY to thumbmark-generator (the one raster-image output in
  // this file); every other tool here exports a PDF and stays untouched.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const thumbWrapRef = useRef<HTMLDivElement | null>(null);


  // Watermark / Headers / Bates / Invert / Editor / Form / Redact states
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmOpacity, setWmOpacity] = useState(0.25);
  const [wmAngle, setWmAngle] = useState(45);
  const [wmColor, setWmColor] = useState('#333333');
  const [headerCenter, setHeaderCenter] = useState('');
  const [footerCenter, setFooterCenter] = useState('Page {page} of {total}');
  const [batesPrefix, setBatesPrefix] = useState('DOC-');
  const [batesStart, setBatesStart] = useState(1);
  const [batesDigits, setBatesDigits] = useState(6);
  const [invertMode, setInvertMode] = useState<'dark-smart' | 'invert-all' | 'sepia' | 'grayscale'>('dark-smart');
  const [rasterFlatten, setRasterFlatten] = useState(false);

  // Edit / Overlay
  const [editPage, setEditPage] = useState(1);
  const [editText, setEditText] = useState('Edited text overlay');
  const [editX, setEditX] = useState(72);
  const [editY, setEditY] = useState(720);
  const [whiteout, setWhiteout] = useState(true);
  // Zoom: render scale multiplier on top of the base 1.35. Buttons and
  // overlays are positioned in % of the page, so they follow automatically.
  const [zoom, setZoom] = useState(1);
  // The pdf.js viewport transform at scale 1 ([a,b,c,d,e,f], PDF coords ->
  // display coords) + viewport size, so buttons/clicks stay correct when
  // the page is rotated. Identity-ish for normal pages.
  const [vpTransform, setVpTransform] = useState<number[]>([1, 0, 0, -1, 0, 792]);
  const [vpSize, setVpSize] = useState({ w: 612, h: 792 });
  // PDF point -> display % (left, bottom) for buttons/overlays/SVG.
  const toDisplay = (x: number, y: number): [number, number] => {
    const [a, b, c, d, e, f] = vpTransform;
    const vx = a * x + c * y + e;
    const vy = b * x + d * y + f;
    return [(vx / vpSize.w) * 100, ((vpSize.h - vy) / vpSize.h) * 100];
  };
  // Display fraction (0..1 from top-left of the page) -> PDF point.
  const toPdfPoint = (fx: number, fy: number): [number, number] => {
    const [a, b, c, d, e, f] = vpTransform;
    const vx = fx * vpSize.w;
    const vy = fy * vpSize.h;
    const det = a * d - b * c;
    if (!det) return [fx * editPageSize.w, (1 - fy) * editPageSize.h];
    const x = (d * (vx - e) - c * (vy - f)) / det;
    const y = (-b * (vx - e) + a * (vy - f)) / det;
    return [x, y];
  };
  // PDF rect -> absolute-position style (% of the page) for buttons, overlay
  // divs and the draft preview. Rotation-proof via toDisplay.
  const pctRect = (x: number, y: number, w: number, h: number) => {
    const [lx, by] = toDisplay(x, y);
    const [rx, ty] = toDisplay(x + w, y + h);
    return {
      position: 'absolute' as const,
      left: `${Math.min(lx, rx)}%`,
      bottom: `${Math.min(by, ty)}%`,
      width: `${Math.abs(rx - lx)}%`,
      height: `${Math.abs(ty - by)}%`,
    };
  };
  // PDF point -> SVG % coords (top-based) for the shape layer.
  const toSvgPct = (x: number, y: number): [number, number] => {
    const [lx, by] = toDisplay(x, y);
    return [lx, 100 - by];
  };
  // --- In-place text editing (ZeroPDFs inline; deep research 2026-12-05) ---
  // Display scale: CSS px per PDF point on the rendered canvas. The preview
  // text size MUST use this — raw pt as px is ~2x too big on a phone and
  // ~0.7x on desktop, which is why edited text never covered the old glyphs.
  // (CSS px = points × display scale; DPR is canvas backing-store only.)
  const [dispScale, setDispScale] = useState(1);
  const pageWRef = useRef(612);
  const measureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const measureTextPx = (str: string, sizePx: number, bold: boolean, italic: boolean) => {
    if (!measureCanvasRef.current) measureCanvasRef.current = document.createElement('canvas');
    const ctx = measureCanvasRef.current.getContext('2d')!;
    ctx.font = `${italic ? 'italic ' : ''}${bold ? 700 : 400} ${sizePx}px Helvetica, Arial, sans-serif`;
    return ctx.measureText(str || ' ').width;
  };
  // Sampled colours for a line's patch: the most-common colour inside the
  // line's box on the rendered page is the background (a red banner, not
  // assumed white); the second most-common is the glyph colour. (Aivdo's
  // method from the research.) Falls back to white/black.
  const lineColorsRef = useRef<Record<string, [string, string]>>({});
  const lineInkRef = useRef<Record<string, number>>({});
  const lineBoldRef = useRef<Record<string, boolean>>({});
  const sampleLineColors = (r: { id: number; x: number; y: number; w: number; fontSize: number }, page = editPage): [string, string] => {
    const canvas = editCanvasRef.current;
    if (!canvas) return ['#ffffff', '#000000'];
    const ctx = canvas.getContext('2d');
    if (!ctx) return ['#ffffff', '#000000'];
    const sx = canvas.width / vpSize.w;
    const sy = canvas.height / vpSize.h;
    const x0 = Math.max(0, Math.floor((r.x - 2) * sx));
    const x1 = Math.min(canvas.width, Math.ceil((r.x + r.w + 2) * sx));
    const yTop = vpSize.h - (r.y + 0.85 * r.fontSize);
    const yBot = vpSize.h - (r.y - 0.3 * r.fontSize);
    const y0 = Math.max(0, Math.floor(yTop * sy));
    const y1 = Math.min(canvas.height, Math.ceil(yBot * sy));
    if (x1 - x0 < 2 || y1 - y0 < 2) return ['#ffffff', '#000000'];
    let img: ImageData;
    try { img = ctx.getImageData(x0, y0, x1 - x0, y1 - y0); } catch { return ['#ffffff', '#000000']; }
    const counts = new Map<number, number>();
    const d = img.data;
    const step = 4 * Math.max(1, Math.floor(d.length / 4 / 400));
    for (let i = 0; i < d.length; i += step) {
      if (d[i + 3] < 200) continue;
      const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    if (!sorted.length) return ['#ffffff', '#000000'];
    const toHex = (key: number) => `#${[((key >> 8) & 0xf) * 17, ((key >> 4) & 0xf) * 17, (key & 0xf) * 17].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    const bg = toHex(sorted[0][0]);
    // Ink fraction: pixels far from the background colour (glyph pixels).
    // Used by detectLineBold — bold strokes cover much more of the box.
    const bgRgb = [parseInt(bg.slice(1, 3), 16), parseInt(bg.slice(3, 5), 16), parseInt(bg.slice(5, 7), 16)];
    let ink = 0; let total = 0;
    for (let i = 0; i < d.length; i += step) {
      if (d[i + 3] < 200) continue;
      total++;
      const dr = d[i] - bgRgb[0], dg = d[i + 1] - bgRgb[1], db = d[i + 2] - bgRgb[2];
      if (dr * dr + dg * dg + db * db > 60 * 60) ink++;
    }
    lineInkRef.current[`${page}:${r.id}`] = total ? ink / total : 0;
    let glyph = '#000000';
    for (let k = 1; k < sorted.length; k++) {
      if (sorted[k][1] >= sorted[0][1] * 0.05) { glyph = toHex(sorted[k][0]); break; }
    }
    const lum = (hex: string) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const la = lum(bg); const lb = lum(glyph);
    if ((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05) < 2) glyph = la > 0.5 ? '#000000' : '#ffffff';
    return [bg, glyph];
  };
  const getLineColors = (r: { id: number; x: number; y: number; w: number; fontSize: number }, page = editPage): [string, string] => {
    const key = `${page}:${r.id}`;
    if (!lineColorsRef.current[key]) lineColorsRef.current[key] = sampleLineColors(r, page);
    return lineColorsRef.current[key];
  };
  // Bold detection by ink density. The page font name carries no weight info
  // for Canva files (g_d0_f2), and the line is wider than Helvetica in either
  // weight, so neither name nor width can tell — but ink coverage can: draw
  // the same string in regular Helvetica at the same display size and compare
  // dark-pixel fractions. Bold strokes cover ~1.4x+ more of the box.
  const detectLineBold = (r: { id: number; str: string; x: number; y: number; w: number; fontSize: number }, page = editPage): boolean => {
    const key = `${page}:${r.id}`;
    const cached = lineBoldRef.current[key];
    if (cached !== undefined) return cached;
    const pageInk = lineInkRef.current[key];
    let bold = false;
    if (pageInk !== undefined && pageInk > 0) {
      const sizePx = Math.max(6, r.fontSize * dispScale);
      const mc = measureCanvasRef.current ?? (measureCanvasRef.current = document.createElement('canvas'));
      const wPx = Math.max(2, Math.ceil((r.w + 4) * dispScale));
      const hPx = Math.max(2, Math.ceil(1.15 * r.fontSize * dispScale));
      mc.width = wPx; mc.height = hPx;
      const ctx = mc.getContext('2d')!;
      ctx.clearRect(0, 0, wPx, hPx);
      ctx.fillStyle = '#000';
      ctx.font = `400 ${sizePx}px Helvetica, Arial, sans-serif`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(r.str, 2 * dispScale, 0.85 * r.fontSize * dispScale);
      const img = ctx.getImageData(0, 0, wPx, hPx);
      let dark = 0;
      for (let i = 3; i < img.data.length; i += 4) if (img.data[i] > 128) dark++;
      const refInk = dark / (wPx * hPx);
      bold = refInk > 0 && pageInk > refInk * 1.25;
    }
    lineBoldRef.current[key] = bold;
    return bold;
  };
  // Patch rect over a line's glyphs: baseline - 0.3fs .. baseline + 0.85fs,
  // x padded 2pt each side. % style, bottom-anchored like pctRect.
  const linePatchRect = (r: { x: number; y: number; w: number; fontSize: number }, widthPt?: number) =>
    pctRect(r.x - 2, r.y - 0.3 * r.fontSize, widthPt ?? r.w + 4, 1.15 * r.fontSize);
  const [pdfTextRuns, setPdfTextRuns] = useState<{ id: number; str: string; orig: string; x: number; y: number; w: number; h: number; fontSize: number; pageH: number; pageW: number; edited: boolean }[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  const [isImagePage, setIsImagePage] = useState(false);
  const [pdfPageCount, setPdfPageCount] = useState(1);
  const [editPageSize, setEditPageSize] = useState({ w: 612, h: 792 });
  const editCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // Edits kept PER PAGE, so changing pages no longer discards them (the old
  // code reloaded runs from scratch on every page change). editsRef mirrors
  // the state for use inside loadEditPage without stale closures.
  const [editsByPage, setEditsByPage] = useState<Record<number, Record<number, string>>>({});
  const editsRef = useRef<Record<number, Record<number, string>>>({});
  // Grouped text LINES per page (pdf.js items grouped by baseline) — the
  // geometry Apply needs, keyed by the same line id the runs carry. Filled
  // by loadEditPage for every page the user visits; edits can only exist
  // for visited pages, so this is always populated where it matters.
  const linesByPageRef = useRef<Record<number, TextLine[]>>({});
  // Find & Replace state (editor only).
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  // Click-placed overlays per page. Kinds cover full overlay set: text /
  // rectangle / highlight / whiteout / ellipse / line / arrow /
  // strike-through / underline / freehand draw / link / image / stamp /
  // signature / form fields (text, checkbox, dropdown, radio). `points`
  // holds a freehand path (PDF coords, x,y pairs); `color` the stroke or
  // fill; `url` a link target; `fieldName` the AcroForm field name;
  // `imageKey` looks up bytes in overlayDataRef (images + signatures).
  type EditOverlay = { id: number; kind: 'text' | 'rect' | 'highlight' | 'whiteout' | 'ellipse' | 'line' | 'arrow' | 'strike' | 'underline' | 'draw' | 'link' | 'image' | 'stamp' | 'signature' | 'field-text' | 'field-check' | 'field-dropdown' | 'field-radio'; x: number; y: number; w: number; h: number; text: string; size: number; points?: number[]; color?: string; url?: string; fieldName?: string; imageKey?: string };
  const [overlaysByPage, setOverlaysByPage] = useState<Record<number, EditOverlay[]>>({});
  const [toolMode, setToolMode] = useState<'select' | 'add-text' | 'rect' | 'highlight' | 'whiteout' | 'ellipse' | 'line' | 'arrow' | 'strike' | 'underline' | 'draw' | 'link' | 'image' | 'stamp' | 'signature' | 'field-text' | 'field-check' | 'field-dropdown' | 'field-radio' | 'delete-image' | 'crop'>('select');
  // Per-page crop rects (PDF points, bottom-left origin) — baked in by
  // Apply via page.setCropBox. Content outside is hidden, not deleted.
  const [cropByPage, setCropByPage] = useState<Record<number, { x: number; y: number; w: number; h: number }>>({});
  // "Page" panel: watermark / header-footer toggles (OFF by default — the
  // CONFIDENTIAL / "Page {page} of {total}" defaults belong to the
  // dedicated tools) + Document info, prefilled from the file on upload.
  const [pageWmOn, setPageWmOn] = useState(false);
  const [pageHfOn, setPageHfOn] = useState(false);
  const [metaTitle, setMetaTitle] = useState('');
  const [metaAuthor, setMetaAuthor] = useState('');
  const [metaSubject, setMetaSubject] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');
  const [overlayText, setOverlayText] = useState('New text');
  const [overlaySize, setOverlaySize] = useState(12);
  const [overlayColor, setOverlayColor] = useState('#111827');
  const [linkUrl, setLinkUrl] = useState('https://');
  const [fieldName, setFieldName] = useState('Field 1');
  const [fieldOptions, setFieldOptions] = useState('Yes, No');
  const [stampText, setStampText] = useState('APPROVED');
  const [sigStampName, setSigStampName] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  // Non-serializable overlay payloads (image/signature PNG bytes).
  const overlayDataRef = useRef<Record<number, { bytes: Uint8Array; mime: string }>>({});
  // Preview data-URLs for image/signature overlays (refs don't re-render).
  const [overlayPreviews, setOverlayPreviews] = useState<Record<number, string>>({});
  // Per-line text style overrides (size / bold / italic / colour) for the
  // selected line — floating-toolbar formatting.
  const [lineStylesByPage, setLineStylesByPage] = useState<Record<number, Record<number, { size?: number; bold?: boolean; italic?: boolean; color?: string }>>>({});
  const lineStylesRef = useRef<Record<number, Record<number, { size?: number; bold?: boolean; italic?: boolean; color?: string }>>>({});
  // Moved text lines, per page: line id -> new left edge + baseline (PDF
  // points). run() removes the glyphs at the ORIGINAL box and draws the
  // replacement at the moved position — that is what makes a drag a real
  // move in the file, not a preview trick. Mirrored in a ref like edits.
  const [lineMovesByPage, setLineMovesByPage] = useState<Record<number, Record<number, { x: number; y: number }>>>({});
  const lineMovesRef = useRef<Record<number, Record<number, { x: number; y: number }>>>({});
  // Live DOM nodes of the line buttons, so a drag moves the element under
  // the pointer without a React re-render per pointermove (same pattern as
  // the overlay drags). pageWrapRef is the canvas container (for
  // pointFromEvent); suppressLineClickRef stops the click-to-edit firing
  // after a drag.
  const lineElsRef = useRef<Record<number, HTMLElement>>({});
  const lineDragRef = useRef<null | { id: number; startX: number; startY: number; origX: number; origY: number; moved: boolean }>(null);
  const suppressLineClickRef = useRef(false);
  const pageWrapRef = useRef<HTMLDivElement | null>(null);
  // Page thumbnails (horizontal strip above the canvas): small PNG data URLs, one per page.
  const [thumbUrls, setThumbUrls] = useState<string[]>([]);
  // Redo stack: reverted line edits + removed overlays come back here.
  const redoStackRef = useRef<Array<{ type: 'line'; page: number; id: number; value: string } | { type: 'overlay'; page: number; overlay: EditOverlay }>>([]);
  const [redoCount, setRedoCount] = useState(0);
  // Clicked overlay selection (move / duplicate / delete toolbar).
  const [selectedOverlayId, setSelectedOverlayId] = useState<number | null>(null);
  const overlaySeq = useRef(1);
  const totalEdits = Object.values(editsByPage).reduce((n, p) => n + Object.keys(p).length, 0)
    + Object.values(overlaysByPage).reduce((n, o) => n + o.length, 0)
    + Object.keys(cropByPage).length;

  const loadEditPage = async (file: File, pageNum: number, zoomOverride?: number) => {
    try {
      const doc = await loadPdfJs(new Uint8Array(await file.arrayBuffer()));
      setPdfPageCount(doc.numPages);
      const pNum = Math.max(1, Math.min(doc.numPages, pageNum));
      const page = await doc.getPage(pNum);
      // On phones the page displays ~330px wide — a 1.0x bitmap is already
      // 2.4x the display size, so render cheaper and paint faster there.
      // Desktop base 1.5: the editor is full-width now, so the page shows
      // much bigger — the bitmap stays crisp at that size.
      const baseScale = typeof window !== 'undefined' && window.innerWidth < 640 ? 1.0 : 1.5;
      const vp = page.getViewport({ scale: baseScale * (zoomOverride ?? zoom) });
      const origVp = page.getViewport({ scale: 1.0 });
      // Keep the scale-1 viewport transform so buttons, clicks and overlays
      // stay correct when the page is rotated.
      setVpTransform([...(origVp as any).transform]);
      setVpSize({ w: origVp.width, h: origVp.height });
      if (editCanvasRef.current) {
        editCanvasRef.current.width = vp.width;
        editCanvasRef.current.height = vp.height;
        await page.render({ canvasContext: editCanvasRef.current.getContext('2d')!, viewport: vp }).promise;
      }
      const tc = await page.getTextContent();
      // Group the raw items into LINES by baseline (ZeroPDFs inline: one click
      // selects the whole line). Canva-style PDFs hand pdf.js one item per
      // glyph; grouping turns those fragments back into readable lines.
      // Rotated/curved glyphs stay single-item lines (they have no
      // horizontal baseline to share).
      const lines = groupTextItemsIntoLines(tc.items as any[]);
      linesByPageRef.current = { ...linesByPageRef.current, [pNum]: lines };
      const runs = lines.map((l) => ({
        id: l.id,
        str: l.text,
        orig: l.text,
        x: l.x,
        y: l.baseline,
        baseline: l.baseline,
        w: Math.max(20, l.w),
        h: Math.max(l.h, l.fontSize * 1.15),
        fontSize: l.fontSize,
        pageH: origVp.height,
        pageW: origVp.width,
        edited: false,
      }));
      // Re-apply this page's stored edits + moves (kept across page changes).
      const stored = editsRef.current[pNum] || {};
      const moves = lineMovesRef.current[pNum] || {};
      const kept = Object.keys(stored).length + Object.keys(moves).length;
      const runsWithEdits = runs.map((r) => {
        let nr = stored[r.id] !== undefined ? { ...r, str: stored[r.id], edited: stored[r.id] !== r.orig } : r;
        if (moves[r.id]) nr = { ...nr, x: moves[r.id].x, y: moves[r.id].y, edited: true };
        return nr;
      });
      setEditPageSize({ w: origVp.width, h: origVp.height });
      pageWRef.current = origVp.width;
      // Re-sample this page's colours/ink (the canvas was re-rendered);
      // other pages keep their cached values so their edits stay correct.
      for (const ref of [lineColorsRef, lineInkRef, lineBoldRef]) {
        for (const k of Object.keys(ref.current)) if (k.startsWith(`${pageNum}:`)) delete ref.current[k];
      }
      if (editCanvasRef.current) setDispScale(editCanvasRef.current.clientWidth / origVp.width);
      setPdfTextRuns(runsWithEdits);
      setIsImagePage(runs.length === 0);
      // No line auto-selected: the user taps a line to edit it, so the
      // keyboard never pops up uninvited on a phone after loading a PDF.
      setSelectedRunId(null);
      setStatus(runs.length
        ? `Loaded page ${pNum}/${doc.numPages} with ${runs.length} clickable text lines.${kept ? ` ${kept} earlier edit(s) on this page kept.` : ''}`
        : `Page ${pNum} is an image/scanned page (no embedded text operators). Click "Add text" above, then click on the page to place a text overlay.`);
    } catch (e: any) {
      setError(`Preview load failed: ${e.message}`);
    }
  };

  // Redact box (%)
  const [redPage, setRedPage] = useState(1);
  const [redX, setRedX] = useState(10);
  const [redY, setRedY] = useState(15);
  const [redW, setRedW] = useState(40);
  const [redH, setRedH] = useState(6);
  // Search-and-redact: find text, load its box below.
  const [redSearch, setRedSearch] = useState('');
  const [redMatches, setRedMatches] = useState<Array<{ page: number; xPct: number; yPct: number; wPct: number; hPct: number; text: string }>>([]);
  const redSearchRequest = useRef(0);

  const findRedact = async () => {
    if (!files[0] || !redSearch.trim()) return;
    const request = ++redSearchRequest.current;
    setRedMatches([]);
    setError('');
    try {
      const pdf = await loadPdfJs(new Uint8Array(await files[0].arrayBuffer()));
      const q = redSearch.trim().toLowerCase();
      const found: Array<{ page: number; xPct: number; yPct: number; wPct: number; hPct: number; text: string }> = [];
      try {
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const tc = await page.getTextContent();
          for (const item of tc.items) {
            if (!('str' in item) || !item.str.toLowerCase().includes(q)) continue;
            const box = textRunRedactionBox(page, item, tc.styles[item.fontName]);
            found.push({ ...box, xPct: box.xPct * 100, yPct: box.yPct * 100, wPct: box.wPct * 100, hPct: box.hPct * 100, text: item.str.trim().slice(0, 60) });
          }
        }
      } finally {
        await pdf.loadingTask.destroy();
      }
      if (request !== redSearchRequest.current) return;
      setRedMatches(found);
      setStatus(found.length ? `Found ${found.length} match(es) for "${redSearch.trim()}". Click one to load its redaction box.` : `No matches for "${redSearch.trim()}".`);
    } catch (e) {
      if (request === redSearchRequest.current) setError((e as Error).message);
    }
  };

  // Redact ALL found matches at once: the old flow only ever applied
  // the single box loaded from one clicked match, so pages 2-3 kept
  // containing the term after a run.
  const redactAllMatches = async () => {
    if (!files[0] || !redMatches.length) return;
    setDl(null);
    await beginJob(); setError(''); setStatus(`Redacting ${redMatches.length} match(es) across ${new Set(redMatches.map((m) => m.page)).size} page(s)…`);
    try {
      const bytes = new Uint8Array(await files[0].arrayBuffer());
      const boxes = redMatches.map((m) => ({ page: m.page, xPct: m.xPct / 100, yPct: m.yPct / 100, wPct: m.wPct / 100, hPct: m.hPct / 100 }));
      const out = await applyDestructiveRedaction(bytes, boxes);
      saveBytes(out, `${stripExt(files[0].name)}_redacted_all.pdf`);
      setStatus(`Redacted ${boxes.length} matched text run(s) on ${new Set(boxes.map((b) => b.page)).size} page(s) (${formatBytes(out.byteLength)}). Check the downloaded pages visually before sharing.`);
    } catch (e) {
      setError((e as Error).message || 'Redaction failed.');
    } finally { endJob(); }
  };

  // Pointer machinery (drag-to-place): drag to place any shape/field,
  // freehand draw, or drag an existing overlay to move it. Coordinates come
  // from the wrapping container's rect + the viewport transform, so placement
  // lands where the pointer is (the old drag code measured against the wrong
  // box and overlays landed ~300–400 px right of the drag).
  const dragRef = useRef<null | { mode: 'place' | 'draw' | 'move'; startX: number; startY: number; curX: number; curY: number; points?: number[]; overlayId?: number; origX?: number; origY?: number }>(null);
  // Direct-DOM drag refs: during a drag the preview/overlay position is
  // written straight to the element's style (no React state per pointermove),
  // so dragging stays smooth on phones. State is committed once on pointerup.
  const draftElRef = useRef<HTMLDivElement | null>(null);
  const draftPolyRef = useRef<SVGPolylineElement | null>(null);
  const ovElsRef = useRef<Record<number, HTMLElement>>({});
  const [draft, setDraft] = useState<null | { x0: number; y0: number; x1: number; y1: number; points?: number[] }>(null);
  const pageTouchedRef = useRef(false);
  const pointFromEvent = (e: React.PointerEvent, target: HTMLElement): [number, number] => {
    const rect = target.getBoundingClientRect();
    return toPdfPoint((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
  };
  const commitOverlay = (kind: EditOverlay['kind'], x: number, y: number, w: number, h: number, points?: number[]) => {
    const id = overlaySeq.current++;
    const base = { id, x: Math.max(0, x), y: Math.max(0, y), w: Math.max(4, w), h: Math.max(4, h), text: '', size: overlaySize, color: overlayColor, points };
    let ov: EditOverlay | null = null;
    if (kind === 'add-text') ov = { ...base, kind: 'text', w: Math.max(w, 200), h: 24, text: overlayText };
    else if (kind === 'rect') ov = { ...base, kind: 'rect', text: '' };
    else if (kind === 'highlight') ov = { ...base, kind: 'highlight', text: '' };
    else if (kind === 'whiteout') ov = { ...base, kind: 'whiteout', text: '' };
    else if (kind === 'ellipse') ov = { ...base, kind: 'ellipse', text: '' };
    else if (kind === 'line') ov = { ...base, kind: 'line', text: '', size: 2 };
    else if (kind === 'arrow') ov = { ...base, kind: 'arrow', text: '', size: 2 };
    else if (kind === 'strike') ov = { ...base, kind: 'strike', text: '' };
    else if (kind === 'underline') ov = { ...base, kind: 'underline', text: '' };
    else if (kind === 'draw') ov = { ...base, kind: 'draw', text: '', size: 2 };
    else if (kind === 'link') ov = { ...base, kind: 'link', text: '', url: linkUrl };
    else if (kind === 'stamp') ov = { ...base, kind: 'stamp', text: stampText };
    else if (kind === 'field-text' || kind === 'field-check' || kind === 'field-dropdown' || kind === 'field-radio') {
      const used = new Set(Object.values(overlaysByPage).flat().map((o) => o.fieldName).filter(Boolean));
      let fname = fieldName.trim() || 'Field 1';
      let n = 2;
      while (used.has(fname)) fname = `${fieldName.trim() || 'Field 1'} ${n++}`;
      ov = { ...base, kind, text: '', fieldName: fname, w: kind === 'field-text' ? Math.max(w, 180) : 18, h: kind === 'field-text' ? 24 : 18 };
    } else if (kind === 'image') {
      if (!imageFile) { setStatus('Choose an image file first (PNG or JPG).'); return; }
      void imageFile.arrayBuffer().then((buf) => {
        overlayDataRef.current[id] = { bytes: new Uint8Array(buf), mime: imageFile.type || 'image/png' };
        setOverlayPreviews((prev) => ({ ...prev, [id]: URL.createObjectURL(new Blob([buf], { type: imageFile.type || 'image/png' })) }));
      });
      ov = { ...base, kind: 'image', text: '', imageKey: String(id), w: Math.max(w, 200), h: Math.max(h, 120) };
    } else if (kind === 'signature') {
      if (!sigStampName.trim()) { setStatus('Type your name for the signature stamp first.'); return; }
      const c = document.createElement('canvas'); c.width = 560; c.height = 160;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = overlayColor;
      ctx.font = 'italic 54px "Segoe Script", "Brush Script MT", "Times New Roman", serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(sigStampName.trim(), 16, 82);
      overlayDataRef.current[id] = { bytes: Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]), (ch) => ch.charCodeAt(0)), mime: 'image/png' };
      setOverlayPreviews((prev) => ({ ...prev, [id]: c.toDataURL('image/png') }));
      ov = { ...base, kind: 'signature', text: sigStampName.trim(), imageKey: String(id), w: 160, h: 46 };
    }
    if (!ov) return;
    setOverlaysByPage((prev) => ({ ...prev, [editPage]: [...(prev[editPage] || []), ov!] }));
    setStatus((s) => (s.startsWith('Applied') ? '' : s));
  };
  // Delete the image drawn at a clicked point (ZeroPDFs "Delete existing
  // image") — removes the image's Do op from the content stream, so the
  // image is genuinely gone from the file, not painted over.
  const deleteImageAt = async (x: number, y: number) => {
    if (!files[0]) return;
    try {
      const doc = await PDFDocument.load(new Uint8Array(await files[0].arrayBuffer()), { ignoreEncryption: true });
      const { removed } = await removeImageAtPoint(doc, editPage - 1, x, y);
      if (!removed) { setStatus('No image at that point — click directly on an image.'); return; }
      const out = await doc.save({ useObjectStreams: true });
      pageTouchedRef.current = true;
      const nf = new File([out as unknown as BlobPart], files[0].name, { type: 'application/pdf' });
      setFiles([nf]);
      await loadEditPage(nf, editPage);
      setStatus(`Removed image ${removed} from page ${editPage}. Click Apply to download.`);
    } catch (e) { setError((e as Error).message); }
  };

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!files[0]) return;
    if ((e.target as HTMLElement).closest('button')) return;
    const [x, y] = pointFromEvent(e, e.currentTarget);
    if (toolMode === 'delete-image') { void deleteImageAt(x, y); return; }
    if (toolMode === 'select') {
      const ovEl = (e.target as HTMLElement).closest('[data-ov-id]') as HTMLElement | null;
      if (ovEl) {
        const overlayId = Number(ovEl.dataset.ovId);
        const ov = (overlaysByPage[editPage] || []).find((o) => o.id === overlayId);
        if (ov) {
          setSelectedOverlayId(overlayId);
          dragRef.current = { mode: 'move', startX: x, startY: y, curX: x, curY: y, overlayId, origX: ov.x, origY: ov.y };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }
      }
      // Clicking empty page space closes the in-place text editor.
      setSelectedRunId(null);
      return;
    }
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (toolMode === 'draw') {
      dragRef.current = { mode: 'draw', startX: x, startY: y, curX: x, curY: y, points: [x, y] };
      setDraft({ x0: x, y0: y, x1: x, y1: y, points: [x, y] });
    } else {
      dragRef.current = { mode: 'place', startX: x, startY: y, curX: x, curY: y };
      setDraft({ x0: x, y0: y, x1: x, y1: y });
    }
  };
  const onCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const [x, y] = pointFromEvent(e, e.currentTarget);
    d.curX = x; d.curY = y;
    if (d.mode === 'draw' && d.points) {
      const last = d.points.slice(-2);
      if (Math.hypot(x - last[0], y - last[1]) > 2) d.points.push(x, y);
      // Move the preview polyline directly — no React re-render per move.
      const poly = draftPolyRef.current;
      if (poly) {
        const pts = [];
        for (let i = 0; i + 1 < d.points.length; i += 2) { const [px, py] = toSvgPct(d.points[i], d.points[i + 1]); pts.push(`${px},${py}`); }
        poly.setAttribute('points', pts.join(' '));
      }
    } else if (d.mode === 'place') {
      const el = draftElRef.current;
      if (el) {
        const s = pctRect(Math.min(d.startX, x), Math.min(d.startY, y), Math.abs(x - d.startX), Math.abs(y - d.startY));
        el.style.left = s.left; el.style.bottom = s.bottom; el.style.width = s.width; el.style.height = s.height;
      }
    } else if (d.mode === 'move' && d.overlayId !== undefined) {
      const el = ovElsRef.current[d.overlayId];
      if (el) {
        const s = pctRect(Math.max(0, (d.origX ?? 0) + (x - d.startX)), Math.max(0, (d.origY ?? 0) + (y - d.startY)), 0, 0);
        el.style.left = s.left; el.style.bottom = s.bottom;
      }
    }
  };
  const onCanvasPointerUp = () => {
    const d = dragRef.current;
    dragRef.current = null;
    setDraft(null);
    if (!d) return;
    if (d.mode === 'move' && d.overlayId !== undefined) {
      // Commit the final position once (the drag itself moved the DOM node).
      const dx = d.curX - d.startX;
      const dy = d.curY - d.startY;
      const ox = d.origX ?? 0;
      const oy = d.origY ?? 0;
      setOverlaysByPage((prev) => ({ ...prev, [editPage]: (prev[editPage] || []).map((o) => (o.id === d.overlayId ? { ...o, x: Math.max(0, ox + dx), y: Math.max(0, oy + dy) } : o)) }));
      return;
    }
    if (d.mode === 'draw') {
      if (d.points && d.points.length >= 4) {
        const xs = d.points.filter((_, i) => i % 2 === 0);
        const ys = d.points.filter((_, i) => i % 2 === 1);
        commitOverlay('draw', Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), d.points);
      }
      return;
    }
    if (d.mode === 'place') {
      const w = Math.abs(d.curX - d.startX);
      const h = Math.abs(d.curY - d.startY);
      const x = Math.min(d.startX, d.curX);
      const y = Math.min(d.startY, d.curY);
      if (toolMode === 'crop') {
        // Crop drag: the rect becomes this page's pending crop (PDF
        // points, clamped to the page). A click with no drag does nothing.
        if (w < 4 || h < 4) { setStatus('Drag a rectangle on the page to crop it.'); return; }
        const pw = editPageSize.w;
        const ph = editPageSize.h;
        const cx = Math.max(0, Math.min(x, pw - 1));
        const cy = Math.max(0, Math.min(y, ph - 1));
        const cw = Math.max(1, Math.min(w, pw - cx));
        const ch = Math.max(1, Math.min(h, ph - cy));
        setCropByPage((prev) => ({ ...prev, [editPage]: { x: cx, y: cy, w: cw, h: ch } }));
        setStatus(`Crop set on page ${editPage} — Apply to bake it in (clear it from the Page panel).`);
        return;
      }
      if (w < 4 && h < 4) {
        // Plain click: default size per tool (old click-to-place behaviour).
        const defaults: Record<string, [number, number]> = { 'add-text': [200, 24], rect: [180, 60], highlight: [180, 24], whiteout: [180, 24], ellipse: [180, 120], line: [180, 24], arrow: [180, 24], strike: [180, 24], underline: [180, 24], link: [180, 60], image: [200, 120], stamp: [160, 40], signature: [160, 46], 'field-text': [180, 24], 'field-check': [18, 18], 'field-dropdown': [180, 24], 'field-radio': [18, 18] };
        const [dw, dh] = defaults[toolMode] || [180, 60];
        commitOverlay(toolMode as EditOverlay['kind'], x, y - dh / 2, dw, dh);
      } else {
        commitOverlay(toolMode as EditOverlay['kind'], x, y, w, h, (toolMode === 'line' || toolMode === 'arrow') ? [d.startX, d.startY, d.curX, d.curY] : undefined);
      }
    }
  };

  const undoLast = () => {
    const ovs = overlaysByPage[editPage] || [];
    if (ovs.length) {
      const last = ovs[ovs.length - 1];
      redoStackRef.current.push({ type: 'overlay', page: editPage, overlay: last });
      setRedoCount(redoStackRef.current.length);
      setOverlaysByPage((prev) => ({ ...prev, [editPage]: ovs.slice(0, -1) }));
      return;
    }
    const pageEdits = editsByPage[editPage] || {};
    const ids = Object.keys(pageEdits);
    if (!ids.length) return;
    const lastId = Number(ids[ids.length - 1]);
    redoStackRef.current.push({ type: 'line', page: editPage, id: lastId, value: pageEdits[lastId] });
    setRedoCount(redoStackRef.current.length);
    const origLine = (linesByPageRef.current[editPage] || []).find((l) => l.id === lastId);
    setPdfTextRuns((prev) => prev.map((r) => (r.id === lastId ? { ...r, str: r.orig, x: origLine ? origLine.x : r.x, y: origLine ? origLine.baseline : r.y, edited: false } : r)));
    const mpage = { ...(lineMovesRef.current[editPage] || {}) };
    delete mpage[lastId];
    lineMovesRef.current = { ...lineMovesRef.current, [editPage]: mpage };
    setLineMovesByPage((prev) => ({ ...prev, [editPage]: mpage }));
    setEditsByPage((prev) => {
      const page = { ...(prev[editPage] || {}) };
      delete page[lastId];
      editsRef.current = { ...editsRef.current, [editPage]: page };
      return { ...prev, [editPage]: page };
    });
  };
  const redoLast = () => {
    const item = redoStackRef.current.pop();
    if (!item) return;
    setRedoCount(redoStackRef.current.length);
    if (item.type === 'line') {
      setEditsByPage((prev) => {
        const page = { ...(prev[item.page] || {}), [item.id]: item.value };
        editsRef.current = { ...editsRef.current, [item.page]: page };
        return { ...prev, [item.page]: page };
      });
      if (item.page === editPage) setPdfTextRuns((prev) => prev.map((r) => (r.id === item.id ? { ...r, str: item.value, edited: item.value !== r.orig } : r)));
    } else {
      setOverlaysByPage((prev) => ({ ...prev, [item.page]: [...(prev[item.page] || []), item.overlay] }));
    }
    setStatus('Redone.');
  };

  // Per-line style override (size / bold / italic / colour) for the
  // selected text line — floating-toolbar formatting.
  const setLineStyle = (lineId: number, patch: Partial<{ size?: number; bold?: boolean; italic?: boolean; color?: string }>) => {
    const cur = (lineStylesRef.current[editPage] || {})[lineId] || {};
    const page = { ...(lineStylesRef.current[editPage] || {}), [lineId]: { ...cur, ...patch } };
    lineStylesRef.current = { ...lineStylesRef.current, [editPage]: page };
    setLineStylesByPage((prev) => ({ ...prev, [editPage]: page }));
    // A style-only change must reach the file too: register the line as
    // edited (with its current text) so run() removes + redraws it styled.
    const run = pdfTextRuns.find((r) => r.id === lineId);
    if (run) {
      const ep = { ...(editsRef.current[editPage] || {}), [lineId]: run.str };
      editsRef.current = { ...editsRef.current, [editPage]: ep };
      setEditsByPage((prev) => ({ ...prev, [editPage]: ep }));
    }
  };

  // In-place line editing: typing on the page updates the run + the stored
  // per-page edit (same store the panel used to write).
  const updateLineText = (lineId: number, val: string) => {
    setPdfTextRuns((prev) => prev.map((r) => (r.id === lineId ? { ...r, str: val, edited: val !== r.orig } : r)));
    setEditsByPage((prev) => {
      const page = { ...(prev[editPage] || {}), [lineId]: val };
      editsRef.current = { ...editsRef.current, [editPage]: page };
      return { ...prev, [editPage]: page };
    });
    setStatus((s) => (s.startsWith('Applied') ? '' : s));
  };
  // Move a text line: store the new left edge + baseline (PDF points),
  // update the preview, and register the line as edited so run() removes
  // the original glyphs and draws the text at the new spot.
  const commitLineMove = (lineId: number, nx: number, ny: number) => {
    const run = pdfTextRuns.find((r) => r.id === lineId);
    if (!run) return;
    const cx = Math.max(0, Math.min(Math.max(0, editPageSize.w - run.w), nx));
    const cy = Math.max(run.fontSize, Math.min(editPageSize.h, ny));
    const page = { ...(lineMovesRef.current[editPage] || {}), [lineId]: { x: cx, y: cy } };
    lineMovesRef.current = { ...lineMovesRef.current, [editPage]: page };
    setLineMovesByPage((prev) => ({ ...prev, [editPage]: page }));
    setPdfTextRuns((prev) => prev.map((r) => (r.id === lineId ? { ...r, x: cx, y: cy, edited: true } : r)));
    const ep = { ...(editsRef.current[editPage] || {}), [lineId]: run.str };
    editsRef.current = { ...editsRef.current, [editPage]: ep };
    setEditsByPage((prev) => ({ ...prev, [editPage]: ep }));
    setStatus(`Moved "${run.str.slice(0, 40)}" — click Apply changes to save it into the file.`);
  };
  // Page thumbnails for the strip above the canvas: render every page small (scale 0.16)
  // into PNG data URLs. Capped at 60 pages so a big deck stays fast.
  const buildThumbs = async (file: File) => {
    try {
      const doc = await loadPdfJs(new Uint8Array(await file.arrayBuffer()));
      const urls: string[] = [];
      const n = Math.min(doc.numPages, 60);
      for (let i = 1; i <= n; i++) {
        const page = await doc.getPage(i);
        const vp = page.getViewport({ scale: 0.16 });
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.ceil(vp.width)); c.height = Math.max(1, Math.ceil(vp.height));
        await page.render({ canvasContext: c.getContext('2d')!, viewport: vp }).promise;
        urls.push(c.toDataURL('image/png'));
      }
      setThumbUrls(urls);
    } catch { /* thumbnails are a nicety — the editor works without them */ }
  };
  const revertLine = (lineId: number) => {
    const origLine = (linesByPageRef.current[editPage] || []).find((l) => l.id === lineId);
    setPdfTextRuns((prev) => prev.map((r) => (r.id === lineId ? { ...r, str: r.orig, x: origLine ? origLine.x : r.x, y: origLine ? origLine.baseline : r.y, edited: false } : r)));
    // A revert also undoes a move of this line.
    const mpage = { ...(lineMovesRef.current[editPage] || {}) };
    delete mpage[lineId];
    lineMovesRef.current = { ...lineMovesRef.current, [editPage]: mpage };
    setLineMovesByPage((prev) => ({ ...prev, [editPage]: mpage }));
    setEditsByPage((prev) => {
      const page = { ...(prev[editPage] || {}) };
      delete page[lineId];
      editsRef.current = { ...editsRef.current, [editPage]: page };
      return { ...prev, [editPage]: page };
    });
    const spage = { ...(lineStylesRef.current[editPage] || {}) };
    delete spage[lineId];
    lineStylesRef.current = { ...lineStylesRef.current, [editPage]: spage };
    setLineStylesByPage((prev) => ({ ...prev, [editPage]: spage }));
    setStatus('');
  };
  const inplaceRef = useRef<HTMLInputElement | null>(null);
  // Focus the in-place editor when the user taps a line (caret at the end
  // so they can append, like the "ji" case). Nothing is auto-selected on
  // page load, so the keyboard never pops up uninvited on a phone.
  useEffect(() => {
    const el = inplaceRef.current;
    if (el && selectedRunId !== null) {
      el.focus();
      const len = el.value.length;
      try { el.setSelectionRange(len, len); } catch { /* noop */ }
    }
  }, [selectedRunId]);

  // Page operations (page tools): delete / rotate / insert blank /
  // duplicate. Applied to the file in memory immediately; the user still
  // downloads via Apply. Page indices shift on delete/insert/duplicate, so
  // per-page edits are dropped (the status says so).
  const pageOp = async (op: 'delete' | 'rotateL' | 'rotateR' | 'insert' | 'duplicate' | 'moveL' | 'moveR') => {
    if (!files[0]) { setStatus('Upload a PDF first.'); return; }
    try {
      const doc = await PDFDocument.load(new Uint8Array(await files[0].arrayBuffer()), { ignoreEncryption: true });
      const total = doc.getPageCount();
      const idx = Math.max(0, Math.min(total - 1, editPage - 1));
      if (op === 'delete') {
        if (total <= 1) { setStatus('Cannot delete the only page.'); return; }
        doc.removePage(idx);
      } else if (op === 'rotateL' || op === 'rotateR') {
        const p = doc.getPage(idx);
        p.setRotation(degrees((p.getRotation().angle + (op === 'rotateL' ? 270 : 90)) % 360));
      } else if (op === 'insert') {
        doc.insertPage(idx + 1);
      } else if (op === 'moveL' || op === 'moveR') {
        // pdf-lib has no move: copy the page, drop the original, insert
        // the copy at the neighbouring slot.
        if (total <= 1) { setStatus('Only one page — nothing to move.'); return; }
        const target = idx + (op === 'moveL' ? -1 : 1);
        if (target < 0 || target >= total) { setStatus('Already at the edge.'); return; }
        const [copy] = await doc.copyPages(doc, [idx]);
        doc.removePage(idx);
        doc.insertPage(target, copy);
      } else {
        const [copy] = await doc.copyPages(doc, [idx]);
        doc.insertPage(idx + 1, copy);
      }
      const out = await doc.save({ useObjectStreams: true });
      setEditsByPage({}); editsRef.current = {};
      setLineStylesByPage({}); lineStylesRef.current = {};
      setLineMovesByPage({}); lineMovesRef.current = {};
      setOverlaysByPage({});
      setCropByPage({});
      linesByPageRef.current = {};
      pageTouchedRef.current = true;
      const nf = new File([out as unknown as BlobPart], files[0].name, { type: 'application/pdf' });
      setFiles([nf]);
      const newPage = op === 'delete' ? Math.max(1, Math.min(total - 1, editPage)) : (op === 'insert' || op === 'duplicate') ? editPage + 1 : op === 'moveL' ? editPage - 1 : op === 'moveR' ? editPage + 1 : editPage;
      setEditPage(newPage);
      await loadEditPage(nf, newPage);
      void buildThumbs(nf);
      setStatus(`Page ${op === 'delete' ? 'deleted' : op === 'insert' ? 'inserted (blank)' : op === 'duplicate' ? 'duplicated' : op === 'moveL' ? 'moved left' : op === 'moveR' ? 'moved right' : 'rotated'} — now ${doc.getPageCount()} page(s). Per-page edits were cleared (page numbers shifted). Click Apply to download.`);
    } catch (e) { setError((e as Error).message); }
  };

  // Signature / Thumbmark
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const [sigMode, setSigMode] = useState<'draw' | 'type' | 'photo'>('draw');
  const [sigText, setSigText] = useState('');
  const [sigInk, setSigInk] = useState('#111827');
  const [sigPhoto, setSigPhoto] = useState<File | null>(null);
  const [sigPosition, setSigPosition] = useState<'bottom-right' | 'bottom-left' | 'bottom-center' | 'custom'>('bottom-right');
  const [sigTarget, setSigTarget] = useState<'last' | 'first' | 'all' | 'custom'>('last');
  const [sigAddDate, setSigAddDate] = useState(true);
  const [sigScale, setSigScale] = useState(160);
  const [embedCryptoSig, setEmbedCryptoSig] = useState(true);
  const [signerName, setSignerName] = useState('');
  const [signerOrg, setSignerOrg] = useState('');
  const [signerReason, setSignerReason] = useState('Approved and digitally signed');
  const [signerLocation, setSignerLocation] = useState('');
  const [signerEmail, setSignerEmail] = useState('');
  const [p12File, setP12File] = useState<File | null>(null);
  const [p12Pass, setP12Pass] = useState('');
  // Signature status: what the file had before signing, and what the signed
  // output verifies as afterwards — the tick the user sees automatically.
  const [inputSigReport, setInputSigReport] = useState<PdfSignatureReport | null>(null);
  const [signedSigReport, setSignedSigReport] = useState<PdfSignatureReport | null>(null);
  const [signedWasCrypto, setSignedWasCrypto] = useState(false);
  // The persistent self-signed identity used for this signing (for the
  // "Download my certificate" box — Adobe trusts it once, then ticks).
  const [signingIdentity, setSigningIdentity] = useState<StoredSigningIdentity | null>(null);
  // Drag-to-place preview (batch 14, item 4): the target page on a canvas
  // with the signature as a draggable box, like the PDF editor. Dragging
  // writes editX/editY (PDF points, bottom-left origin) and flips the
  // position to 'custom'; the position select + X/Y inputs move the box.
  const signCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const signWrapRef = useRef<HTMLDivElement | null>(null);
  const [signPreviewUrl, setSignPreviewUrl] = useState('');
  const [signPageSize, setSignPageSize] = useState({ w: 612, h: 792 });
  const [signPageCount, setSignPageCount] = useState(0);
  const [sigDrawTick, setSigDrawTick] = useState(0);
  const signDragRef = useRef<{ dx: number; dy: number } | null>(null);
  // The placed box size in PDF points — mirrors the signing code exactly:
  // visual path uses sigScale x sigScale*0.36; the incremental (already
  // signed) path uses a fixed 200 x 78 (60 with no signature image).
  const signBoxSize = (): { w: number; h: number } => {
    if (embedCryptoSig && inputSigReport?.hasCryptographicSignature) return { w: 200, h: signPreviewUrl ? 78 : 60 };
    return { w: sigScale, h: Math.round(sigScale * 0.36) };
  };
  // Effective signature position (PDF points, bottom-left of the box) —
  // mirrors the signing code's preset math, so the preview is what lands.
  const signPos = (): { x: number; y: number } => {
    const { w: bw } = signBoxSize();
    const pw = signPageSize.w;
    switch (sigPosition) {
      case 'bottom-right': return { x: pw - bw - 48, y: 48 };
      case 'bottom-left': return { x: 48, y: 48 };
      case 'bottom-center': return { x: (pw - bw) / 2, y: 48 };
      default: return { x: editX, y: editY };
    }
  };
  const signPreviewPageNum = (total: number): number => {
    if (!total) return 1;
    if (sigTarget === 'first') return 1;
    if (sigTarget === 'last') return total;
    if (sigTarget === 'custom') return Math.max(1, Math.min(total, editPage));
    return 1; // 'all' — preview page 1; the box lands on every page
  };
  // Render the target page into the sign canvas.
  useEffect(() => {
    if (slug !== 'sign-pdf' || !files[0]) return;
    let alive = true;
    (async () => {
      try {
        const bytes = new Uint8Array(await files[0].arrayBuffer());
        const pdf = await loadPdfJs(bytes);
        if (!alive) { await pdf.destroy(); return; }
        const total = pdf.numPages;
        const pageNum = signPreviewPageNum(total);
        const page = await pdf.getPage(pageNum);
        const vp = page.getViewport({ scale: 1 });
        if (alive) {
          setSignPageCount(total);
          setSignPageSize({ w: vp.width, h: vp.height });
        }
        const canvas = signCanvasRef.current;
        if (canvas && alive) {
          const scale = Math.min(1.2, 560 / vp.width);
          const v2 = page.getViewport({ scale });
          canvas.width = Math.max(1, Math.floor(v2.width));
          canvas.height = Math.max(1, Math.floor(v2.height));
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: v2 }).promise;
        }
        await pdf.destroy();
      } catch { /* preview fails silently; the tool still works via inputs */ }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, sigTarget, editPage, slug]);
  // Build the signature image for the preview box (same source as signing).
  useEffect(() => {
    if (slug !== 'sign-pdf') return;
    let alive = true;
    (async () => {
      let url = '';
      try {
        if (sigMode === 'photo' && sigPhoto) {
          const cleaned = await processImageCanvas(sigPhoto, { format: 'image/png', removeBg: { tolerance: 48, targetRGB: [255, 255, 255] } });
          url = URL.createObjectURL(cleaned.blob);
        } else if (sigMode === 'type' && sigText.trim()) {
          const c = document.createElement('canvas'); c.width = 560; c.height = 160;
          const ctx = c.getContext('2d')!;
          ctx.fillStyle = sigInk;
          ctx.font = 'italic 54px "Segoe Script", "Brush Script MT", "Times New Roman", serif';
          ctx.textBaseline = 'middle';
          ctx.fillText(sigText.trim(), 16, 82);
          url = c.toDataURL('image/png');
        } else if (sigMode === 'draw' && sigCanvasRef.current) {
          url = sigCanvasRef.current.toDataURL('image/png');
        }
      } catch { url = ''; }
      if (alive) setSignPreviewUrl((prev) => { if (prev.startsWith('blob:')) URL.revokeObjectURL(prev); return url; });
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sigMode, sigText, sigInk, sigPhoto, sigDrawTick, slug]);
  // Pointer drag on the signature box: move it, write PDF points.
  const onSignDragStart = (e: React.PointerEvent) => {
    e.preventDefault();
    const wrap = signWrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const { x, y } = signPos();
    const { w: bw, h: bh } = signBoxSize();
    const boxLeft = (x / signPageSize.w) * rect.width;
    const boxTop = ((signPageSize.h - y - bh) / signPageSize.h) * rect.height;
    signDragRef.current = { dx: e.clientX - rect.left - boxLeft, dy: e.clientY - rect.top - boxTop };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onSignDragMove = (e: React.PointerEvent) => {
    const drag = signDragRef.current;
    const wrap = signWrapRef.current;
    if (!drag || !wrap) return;
    const rect = wrap.getBoundingClientRect();
    const { w: bw, h: bh } = signBoxSize();
    const boxWpx = (bw / signPageSize.w) * rect.width;
    const boxHpx = (bh / signPageSize.h) * rect.height;
    const left = Math.max(0, Math.min(rect.width - boxWpx, e.clientX - rect.left - drag.dx));
    const top = Math.max(0, Math.min(rect.height - boxHpx, e.clientY - rect.top - drag.dy));
    const pdfX = Math.round((left / rect.width) * signPageSize.w);
    const pdfY = Math.round(signPageSize.h - ((top + boxHpx) / rect.height) * signPageSize.h);
    setEditX(Math.max(0, pdfX));
    setEditY(Math.max(0, pdfY));
    if (sigPosition !== 'custom') setSigPosition('custom');
  };
  const onSignDragEnd = () => { signDragRef.current = null; };
  const [inkChoice, setInkChoice] = useState<'black' | 'blue' | 'red' | 'violet'>('blue');
  const [tolerance, setTolerance] = useState(45);
  const [thumbPreview, setThumbPreview] = useState('');

  // Form fields
  const [formFields, setFormFields] = useState<import('../lib/pdfFormFields').FormDraft[]>([]);
  const [lockForm, setLockForm] = useState(true);
  const [loadedForm, setLoadedForm] = useState<File | null>(null);
  const formLoadId = useRef(0);

  const onFileLoad = async (selected: File[]) => {
    setFiles(selected);
    setStatus('');
    setError('');
    if (slug === 'redact-pdf') {
      ++redSearchRequest.current;
      setRedMatches([]);
      setDl(null);
    }
    if (slug === 'sign-pdf') {
      setSignedSigReport(null);
      const f = selected[0];
      if (f) {
        try { setInputSigReport(inspectPdfSignatures(new Uint8Array(await f.arrayBuffer()))); }
        catch { setInputSigReport(null); }
      } else setInputSigReport(null);
    }
    // Editor: load page 1 as soon as a file arrives (previously the canvas
    // stayed blank until "Inspect & Load Clickable Text" was clicked), and
    // drop any edits from a previous file.
    if (slug === 'pdf-editor' && selected[0]) {
      setEditsByPage({});
      editsRef.current = {};
      setLineStylesByPage({});
      lineStylesRef.current = {};
      setLineMovesByPage({});
      lineMovesRef.current = {};
      setOverlaysByPage({});
      setOverlayPreviews({});
      setCropByPage({});
      redoStackRef.current = [];
      setRedoCount(0);
      setSelectedOverlayId(null);
      pageTouchedRef.current = false;
      setPdfTextRuns([]);
      setEditPage(1);
      await loadEditPage(selected[0], 1);
      void buildThumbs(selected[0]);
      // Prefill Document info from the file's own metadata (once per
      // upload — a file with no metadata leaves the fields blank, which
      // is correct, not a prefill failure).
      try {
        const mdoc = await PDFDocument.load(new Uint8Array(await selected[0].arrayBuffer()), { ignoreEncryption: true });
        setMetaTitle(mdoc.getTitle() || '');
        setMetaAuthor(mdoc.getAuthor() || '');
        setMetaSubject(mdoc.getSubject() || '');
        setMetaKeywords((mdoc.getKeywords() || '').split(/[,;]/).map((s) => s.trim()).filter(Boolean).join(', '));
      } catch { /* metadata stays blank */ }
    }
    if (slug === 'fill-pdf-form') {
      const loadId = ++formLoadId.current;
      setDl(null);
      setFormFields([]);
      setLoadedForm(null);
      const file = selected[0];
      if (!file) return;
      try {
        const { readFormDraft } = await import('../lib/pdfFormFields');
        const fields = await readFormDraft(new Uint8Array(await file.arrayBuffer()));
        if (loadId !== formLoadId.current) return;
        setFormFields(fields);
        setLoadedForm(file);
        setLockForm(!fields.some(field => field.type === 'unsupported'));
        if (!fields.length) setStatus('No interactive AcroForm fields detected. Use Free PDF Editor to add text instead.');
      } catch (e) {
        if (loadId === formLoadId.current) setError((e as Error).message);
      }
    }
  };

  const run = async () => {
    if (!files.length && slug !== 'thumbmark-generator') return;
    await beginJob();
    setError('');
    setStatus('');
    try {
      if (slug === 'thumbmark-generator') {
        if (!files[0]) throw new Error('Upload a photo of your thumbprint.');
        const inkMap: Record<string, [number, number, number]> = {
          black: [15, 15, 15],
          blue: [22, 68, 178],
          red: [185, 28, 28],
          violet: [109, 40, 217],
        };
        const res = await processImageCanvas(files[0], {
          format: 'image/png',
          removeBg: { tolerance, targetRGB: [255, 255, 255], inkRGB: inkMap[inkChoice] },
        });
        setThumbPreview(res.dataUrl);
        saveBlob(await burnCaptionIntoBlob(res.blob, caption), `${stripExt(files[0].name)}_thumbmark_${inkChoice}.png`);
        setStatus(`Transparent thumbmark PNG ready (${formatBytes(res.blob.size)}).`);
        return;
      }

      const f0 = files[0];
      const base = stripExt(f0.name);
      const bytes0 = new Uint8Array(await f0.arrayBuffer());

      if (slug === 'add-watermark') {
        const out = await addWatermark(bytes0, { text: wmText, opacity: wmOpacity, fontSize: 48, angle: wmAngle, colorHex: wmColor });
        saveBytes(out, `${base}_watermarked.pdf`);
        setStatus(`Watermarked (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'page-numbers' || slug === 'headers-footers') {
        const out = await addPageNumbersOrHeaders(bytes0, { headerCenter, footerCenter });
        saveBytes(out, `${base}_numbered.pdf`);
        setStatus(`Updated headers/footers (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'bates-numbering') {
        const out = await addBatesNumbers(bytes0, { prefix: batesPrefix, suffix: '', startNumber: batesStart, digits: batesDigits, position: 'bottom-right' });
        saveBytes(out, `${base}_bates.pdf`);
        setStatus(`Applied Bates numbers (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'flatten-pdf') {
        const out = await flattenPdf(bytes0, rasterFlatten);
        saveBytes(out, `${base}_flattened.pdf`);
        setStatus(`Flattened PDF (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'invert-pdf') {
        const out = await invertPdfColors(bytes0, invertMode);
        saveBytes(out, `${base}_${invertMode}.pdf`);
        setStatus(`Color transform (${invertMode}) done (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'redact-pdf') {
        setDl(null);
        const out = await applyDestructiveRedaction(bytes0, [
          { page: redPage, xPct: redX / 100, yPct: redY / 100, wPct: redW / 100, hPct: redH / 100 },
        ]);
        saveBytes(out, `${base}_redacted.pdf`);
        setStatus(`Destructively redacted page ${redPage} (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'pdf-editor') {
        // Applies ALL kept edits + overlays across ALL pages (not just the
        // page on screen) — the old code only applied the current page's
        // runs, which is why edits vanished when the page changed.
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const fontB = await doc.embedFont(StandardFonts.HelveticaBold);
        const fontI = await doc.embedFont(StandardFonts.HelveticaOblique);
        const fontBI = await doc.embedFont(StandardFonts.HelveticaBoldOblique);
        const hexRgb = (hex?: string) => {
          const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
          if (!m) return rgb(0, 0, 0);
          const n = parseInt(m[1], 16);
          return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
        };
        let applied = 0;
        let removedLines = 0;
        const fallbackLines: string[] = [];
        // Lines whose glyphs don't line up with their text (per-glyph /
        // Canva encoding) — the kern edit declined, so the whole line was
        // removed + redrawn instead. Named in the status, not hidden.
        const partialFallbackLines: string[] = [];
        let nonLatinLines = 0;
        let fieldsAdded = false;
        // Non-Latin replacement text can't be drawn with the built-in font,
        // so render it to a transparent PNG (same trick as the sign tool)
        // instead of silently replacing the characters with spaces.
        const renderTextPng = (text: string, fontSize: number) => {
          const scale = 3;
          const c = document.createElement('canvas');
          const m = c.getContext('2d')!;
          m.font = `${fontSize * scale}px sans-serif`;
          const w = Math.ceil(m.measureText(text).width) + 8;
          const h = Math.ceil(fontSize * scale * 1.3);
          c.width = w; c.height = h;
          const ctx = c.getContext('2d')!;
          ctx.font = `${fontSize * scale}px sans-serif`;
          ctx.fillStyle = '#000000';
          ctx.textBaseline = 'alphabetic';
          ctx.fillText(text, 4, fontSize * scale);
          return { bytes: Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]), (ch) => ch.charCodeAt(0)), w: w / scale, h: h / scale };
        };
        const pagesToApply = new Set<number>([
          ...Object.keys(editsByPage).map(Number).filter((p) => Object.keys(editsByPage[p] || {}).length > 0),
          ...Object.keys(overlaysByPage).map(Number).filter((p) => (overlaysByPage[p] || []).length > 0),
        ]);
        if (!pagesToApply.size) pagesToApply.add(editPage);
        for (const pNum of [...pagesToApply].sort((a, b) => a - b)) {
          const p = doc.getPage(Math.max(0, Math.min(doc.getPageCount() - 1, pNum - 1)));
          const stored = editsByPage[pNum] || {};
          const lines = linesByPageRef.current[pNum] || [];
          if (Object.keys(stored).length && lines.length) {
            for (const line of lines) {
              const newStr = stored[line.id];
              const st = (lineStylesRef.current[pNum] || {})[line.id] || {};
              const hasStyle = !!(st.size || st.bold || st.italic || st.color);
              // A moved line is redrawn at its new position even when its
              // text is unchanged; the glyphs are still removed at the
              // ORIGINAL box below.
              const mv = (lineMovesRef.current[pNum] || {})[line.id];
              const drawX = mv ? mv.x : line.x;
              const drawBaseline = mv ? mv.y : line.baseline;
              const hasMove = !!mv;
              if (newStr === undefined && !hasStyle && !hasMove) continue;
              if (newStr === line.text && !hasStyle && !hasMove) continue;
              const text = newStr ?? line.text;
              // TJ-kern edit (Phase 2): a text-only change — no move, no
              // size/bold/italic/colour change — is removed as a kern span,
              // so the words around the edit never shift. The replacement
              // is drawn at the span's own x, not at the line's x.
              const textOnlyChange = newStr !== undefined && newStr !== line.text && !hasMove && !st.size && st.bold === undefined && st.italic === undefined && !st.color;
              if (textOnlyChange) {
                const span = await editTextLineInDoc(doc, pNum - 1, line, newStr);
                if (span.ok && span.changed) {
                  removedLines++;
                  if (span.replacement && span.replacement.trim() && span.spanX !== undefined && span.spanY !== undefined) {
                    const drawSize = line.fontSize;
                    const isBold = line.bold ? true : detectLineBold({ ...line, str: line.text }, pNum);
                    const isItalic = line.italic ?? false;
                    const drawFont = isBold && isItalic ? fontBI : isBold ? fontB : isItalic ? fontI : font;
                    if (/[^\x20-\x7E]/.test(span.replacement)) {
                      nonLatinLines++;
                      const png = renderTextPng(span.replacement, drawSize);
                      const img = await doc.embedPng(png.bytes);
                      p.drawImage(img, { x: span.spanX, y: span.spanY - drawSize * 0.25, width: png.w, height: png.h });
                    } else {
                      p.drawText(span.replacement, { x: span.spanX, y: span.spanY, size: drawSize, font: drawFont, color: hexRgb(st.color) });
                    }
                  }
                  applied++;
                  continue;
                }
                // Kern edit declined (glyphs don't line up with the text)
                // — fall through to the whole-line remove + redraw, and
                // say so in the status.
                partialFallbackLines.push(line.text);
              }
              // TRUE edit (inline): remove the old line from the page
              // content stream first, then draw the replacement. The old
              // text is genuinely gone from the file — not painted over.
              // (A style-only change removes + redraws the same text.)
              const rep = await removeTextInDoc(doc, pNum - 1, { x: line.x, y: line.y, w: line.w, h: line.h });
              if (rep.removedGlyphs > 0) removedLines++;
              else {
                // Removal found nothing (unusual font/encoding) — fall back
                // to covering the line, and SAY SO in the status.
                fallbackLines.push(line.text);
                const drawSize0 = st.size || line.fontSize;
                const padW = Math.max(line.w, font.widthOfTextAtSize(text.replace(/[^\x20-\x7E]/g, ' '), drawSize0)) + 4;
                p.drawRectangle({ x: line.x - 1, y: line.baseline - drawSize0 * 0.22, width: padW, height: line.h * 1.15, color: rgb(1, 1, 1) });
              }
              if (text.trim()) {
                const drawSize = st.size || line.fontSize;
                // Bold/italic default to the original line's face (font-name
                // detection, then ink-density detection); the panel's B/I
                // buttons override it.
                const isBold = st.bold !== undefined ? st.bold : (line.bold ? true : detectLineBold({ ...line, str: line.text }, pNum));
                const isItalic = st.italic ?? line.italic ?? false;
                const drawFont = isBold && isItalic ? fontBI : isBold ? fontB : isItalic ? fontI : font;
                const drawColor = hexRgb(st.color);
                if (/[^\x20-\x7E]/.test(text)) {
                  nonLatinLines++;
                  const png = renderTextPng(text, drawSize);
                  const img = await doc.embedPng(png.bytes);
                  p.drawImage(img, { x: drawX, y: drawBaseline - drawSize * 0.25, width: png.w, height: png.h });
                } else {
                  p.drawText(text, { x: drawX, y: drawBaseline, size: drawSize, font: drawFont, color: drawColor });
                }
              }
              applied++;
            }
          }
          for (const ov of overlaysByPage[pNum] || []) {
            const c = hexRgb(ov.color);
            if (ov.kind === 'whiteout') {
              p.drawRectangle({ x: ov.x, y: ov.y, width: ov.w, height: ov.h, color: rgb(1, 1, 1) });
            } else if (ov.kind === 'highlight') {
              p.drawRectangle({ x: ov.x, y: ov.y, width: ov.w, height: ov.h, color: rgb(1, 0.95, 0.4), opacity: 0.5 });
            } else if (ov.kind === 'rect') {
              p.drawRectangle({ x: ov.x, y: ov.y, width: ov.w, height: ov.h, borderColor: c, borderWidth: 1.5 });
            } else if (ov.kind === 'ellipse') {
              p.drawEllipse({ x: ov.x + ov.w / 2, y: ov.y + ov.h / 2, xScale: ov.w / 2, yScale: ov.h / 2, borderColor: c, borderWidth: 2 });
            } else if (ov.kind === 'line' || ov.kind === 'arrow') {
              const [x0, y0, x1, y1] = ov.points && ov.points.length >= 4 ? ov.points : [ov.x, ov.y + ov.h / 2, ov.x + ov.w, ov.y + ov.h / 2];
              p.drawLine({ start: { x: x0, y: y0 }, end: { x: x1, y: y1 }, thickness: ov.size || 2, color: c });
              if (ov.kind === 'arrow') {
                const ang = Math.atan2(y1 - y0, x1 - x0);
                const L = 12;
                for (const a of [ang + 2.6, ang - 2.6]) {
                  p.drawLine({ start: { x: x1, y: y1 }, end: { x: x1 + L * Math.cos(a), y: y1 + L * Math.sin(a) }, thickness: ov.size || 2, color: c });
                }
              }
            } else if (ov.kind === 'strike') {
              p.drawLine({ start: { x: ov.x, y: ov.y + ov.h / 2 }, end: { x: ov.x + ov.w, y: ov.y + ov.h / 2 }, thickness: 1.5, color: c });
            } else if (ov.kind === 'underline') {
              p.drawLine({ start: { x: ov.x, y: ov.y + 2 }, end: { x: ov.x + ov.w, y: ov.y + 2 }, thickness: 1.5, color: c });
            } else if (ov.kind === 'draw' && ov.points && ov.points.length >= 4) {
              for (let i = 0; i + 3 < ov.points.length; i += 2) {
                p.drawLine({ start: { x: ov.points[i], y: ov.points[i + 1] }, end: { x: ov.points[i + 2], y: ov.points[i + 3] }, thickness: ov.size || 2, color: c });
              }
            } else if (ov.kind === 'link') {
              const linkAnnot = doc.context.register(doc.context.obj({
                Type: PDFName.of('Annot'), Subtype: PDFName.of('Link'),
                Rect: [ov.x, ov.y, ov.x + ov.w, ov.y + ov.h],
                Border: [0, 0, 0],
                A: { Type: PDFName.of('Action'), S: PDFName.of('URI'), URI: PDFString.of(ov.url || 'https://') },
              }));
              // lookup() THROWS on a missing key — a loaded page usually has
              // no /Annots, so the safe lookupMaybe() is required here.
              const annots = p.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
              if (annots) annots.push(linkAnnot);
              else p.node.set(PDFName.of('Annots'), doc.context.obj([linkAnnot]));
              // A visible hint so the link is findable on the page.
              p.drawRectangle({ x: ov.x, y: ov.y, width: ov.w, height: ov.h, borderColor: rgb(0.1, 0.3, 0.9), borderWidth: 1 });
            } else if ((ov.kind === 'image' || ov.kind === 'signature') && ov.imageKey) {
              const data = overlayDataRef.current[Number(ov.imageKey)];
              if (data) {
                const isPng = data.mime.includes('png') || (data.bytes[0] === 0x89 && data.bytes[1] === 0x50);
                const img = isPng ? await doc.embedPng(data.bytes) : await doc.embedJpg(data.bytes);
                p.drawImage(img, { x: ov.x, y: ov.y, width: ov.w, height: ov.h });
              }
            } else if (ov.kind === 'stamp') {
              p.drawRectangle({ x: ov.x, y: ov.y, width: ov.w, height: ov.h, borderColor: c, borderWidth: 2 });
              p.drawText(ov.text.replace(/[^\x20-\x7E]/g, ' '), { x: ov.x + 8, y: ov.y + ov.h / 2 - 7, size: 14, font: fontB, color: c });
            } else if (ov.kind.startsWith('field-')) {
              const form = doc.getForm();
              const fname = ov.fieldName || 'Field 1';
              try {
                if (ov.kind === 'field-text') {
                  const tf = form.createTextField(fname);
                  tf.addToPage(p, { x: ov.x, y: ov.y, width: ov.w, height: ov.h, borderWidth: 1 });
                } else if (ov.kind === 'field-check') {
                  const cb = form.createCheckBox(fname);
                  cb.addToPage(p, { x: ov.x, y: ov.y, width: 18, height: 18, borderWidth: 1 });
                } else if (ov.kind === 'field-dropdown') {
                  const dd = form.createDropdown(fname);
                  dd.addOptions(fieldOptions.split(',').map((s) => s.trim()).filter(Boolean));
                  dd.addToPage(p, { x: ov.x, y: ov.y, width: ov.w, height: ov.h, borderWidth: 1 });
                } else if (ov.kind === 'field-radio') {
                  const rg = form.createRadioGroup(fname);
                  const opts = fieldOptions.split(',').map((s) => s.trim()).filter(Boolean);
                  opts.forEach((opt, i) => rg.addOptionToPage(opt, p, { x: ov.x + i * 22, y: ov.y, width: 14, height: 14, borderWidth: 1 }));
                }
                fieldsAdded = true;
              } catch (e) {
                setStatus(`Form field "${fname}" could not be added (${(e as Error).message}).`);
              }
            } else {
              if (whiteout) p.drawRectangle({ x: ov.x - 2, y: ov.y - 2, width: ov.w, height: ov.h, color: rgb(1, 1, 1) });
              p.drawText(ov.text.replace(/[^\x20-\x7E]/g, ' '), { x: ov.x, y: ov.y + 2, size: ov.size, font, color: c });
            }
            applied++;
          }
          // Legacy single-overlay fallback (kept when nothing else was set
          // on this page, preserving the old default-text behaviour). Never
          // fires after a page operation — that would stamp default text
          // onto an already-modified file.
          if (applied === 0 && pNum === editPage && !Object.keys(stored).length && !(overlaysByPage[pNum] || []).length && !pageTouchedRef.current) {
            if (whiteout) {
              const w = Math.max(80, font.widthOfTextAtSize(editText, 12) + 12);
              p.drawRectangle({ x: editX - 4, y: editY - 4, width: w, height: 18, color: rgb(1, 1, 1) });
            }
            p.drawText(editText.replace(/[^\x20-\x7E]/g, ' '), { x: editX, y: editY, size: 12, font, color: rgb(0, 0, 0) });
            applied++;
          }
        }
        if (fieldsAdded) {
          try { doc.getForm().updateFieldAppearances(font); } catch {}
        }
        // Per-page crops + Document info, baked into the same doc.
        let cropsApplied = 0;
        for (const pNumStr of Object.keys(cropByPage)) {
          const c = cropByPage[Number(pNumStr)];
          if (!c) continue;
          const i = Number(pNumStr) - 1;
          if (i < 0 || i >= doc.getPageCount()) continue;
          const pg = doc.getPage(i);
          const { width, height } = pg.getSize();
          const cx = Math.max(0, Math.min(c.x, width - 1));
          const cy = Math.max(0, Math.min(c.y, height - 1));
          const cw = Math.max(1, Math.min(c.w, width - cx));
          const ch = Math.max(1, Math.min(c.h, height - cy));
          pg.setCropBox(cx, cy, cw, ch);
          cropsApplied++;
        }
        let metaApplied = false;
        if (metaTitle.trim()) { doc.setTitle(metaTitle.trim()); metaApplied = true; }
        if (metaAuthor.trim()) { doc.setAuthor(metaAuthor.trim()); metaApplied = true; }
        if (metaSubject.trim()) { doc.setSubject(metaSubject.trim()); metaApplied = true; }
        if (metaKeywords.trim()) { doc.setKeywords(metaKeywords.split(/[,;]/).map((s) => s.trim()).filter(Boolean)); metaApplied = true; }
        let out = await doc.save({ useObjectStreams: true });
        // Page-panel watermark / header-footer run on the saved bytes, so
        // the editor shares one implementation with the dedicated tools.
        if (pageWmOn) out = await addWatermark(out, { text: wmText, opacity: wmOpacity, fontSize: 48, angle: wmAngle, colorHex: wmColor });
        if (pageHfOn) out = await addPageNumbersOrHeaders(out, { headerCenter, footerCenter });
        saveBytes(out, `${base}_edited.pdf`);
        // Refresh the preview from the edited file itself, so the canvas
        // shows the true result — otherwise the pre-edit render keeps the
        // old text visible underneath the new line and the edit looks fake.
        // The edits are baked into the file now, so clear them.
        const editedFile = new File([out as unknown as BlobPart], `${base}_edited.pdf`, { type: 'application/pdf' });
        setFiles([editedFile]);
        setEditsByPage({});
        editsRef.current = {};
        setLineStylesByPage({});
        lineStylesRef.current = {};
        setOverlaysByPage({});
        setCropByPage({});
        pageTouchedRef.current = false;
        await loadEditPage(editedFile, editPage);
        setStatus(`Applied ${applied} edit(s) across ${pagesToApply.size} page(s). ${removedLines} line(s) truly removed from the file and rewritten${fallbackLines.length ? `; ${fallbackLines.length} line(s) could not be removed from the content stream and were covered with a white patch instead` : ''}${partialFallbackLines.length ? `; ${partialFallbackLines.length} line(s) used the whole-line fallback (per-glyph encoding — surrounding text was redrawn)` : ''}${cropsApplied ? `; ${cropsApplied} page(s) cropped` : ''}${metaApplied ? '; document info updated' : ''}${pageWmOn ? '; watermark applied to every page' : ''}${pageHfOn ? '; header/footer applied' : ''}${nonLatinLines ? `; ${nonLatinLines} non-Latin replacement(s) drawn as images (not selectable text)` : ''}. Preview refreshed from the edited file. Download your edited PDF below.`);
      } else if (slug === 'sign-pdf') {
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        let pngBytes: Uint8Array | null = null;
        if (sigMode === 'photo' && sigPhoto) {
          const cleaned = await processImageCanvas(sigPhoto, { format: 'image/png', removeBg: { tolerance: 48, targetRGB: [255, 255, 255] } });
          pngBytes = new Uint8Array(await cleaned.blob.arrayBuffer());
        } else if (sigMode === 'type' && sigText.trim()) {
          // Render multilingual cursive/script text to transparent PNG so Hindi/Bengali/Arabic/Latin all embed cleanly
          const c = document.createElement('canvas'); c.width = 560; c.height = 160;
          const ctx = c.getContext('2d')!;
          ctx.fillStyle = sigInk;
          ctx.font = 'italic 54px "Segoe Script", "Brush Script MT", "Times New Roman", serif';
          ctx.textBaseline = 'middle';
          ctx.fillText(sigText.trim(), 16, 82);
          pngBytes = Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]), (ch) => ch.charCodeAt(0));
        } else if (sigCanvasRef.current) {
          pngBytes = Uint8Array.from(atob(sigCanvasRef.current.toDataURL('image/png').split(',')[1]), (ch) => ch.charCodeAt(0));
        }
        if (!pngBytes && !embedCryptoSig) throw new Error('Draw, type, or upload a signature first.');
        const total = doc.getPageCount();
        const pageIdxs =
          sigTarget === 'all' ? Array.from({ length: total }, (_, i) => i)
          : sigTarget === 'first' ? [0]
          : sigTarget === 'last' ? [total - 1]
          : [Math.max(0, Math.min(total - 1, editPage - 1))];
        const lastTargetIdx = pageIdxs[pageIdxs.length - 1] ?? (total - 1);
        const alreadySigned = !!inputSigReport?.hasCryptographicSignature;

        if (embedCryptoSig && alreadySigned) {
          // Incremental signing — the file already carries signature(s), so
          // NOTHING is rewritten: the new signature is appended, and every
          // earlier signature keeps verifying. The visual signature rides
          // in the widget's appearance, not in a rewritten page.
          setStatus('Adding your signature incrementally — earlier signatures stay valid...');
          const p12Bytes = p12File ? new Uint8Array(await p12File.arrayBuffer()) : undefined;
          const identity = p12Bytes ? undefined : getOrCreateSigningIdentity({
            signerName: signerName.trim() || sigText.trim() || 'Document Signer',
            organization: signerOrg.trim() || 'Self-Signed Digital ID',
            email: signerEmail.trim() || undefined,
          });
          const boxW = 200;
          const boxH = pngBytes ? 78 : 60;
          const { width: pw } = doc.getPage(lastTargetIdx).getSize();
          const sx = sigPosition === 'bottom-right' ? pw - boxW - 48 : sigPosition === 'bottom-center' ? (pw - boxW) / 2 : sigPosition === 'bottom-left' ? 48 : editX;
          const sy = sigPosition === 'custom' ? editY : 48;
          const rect: [number, number, number, number] = [Math.max(0, sx), Math.max(0, sy), Math.max(0, sx) + boxW, Math.max(0, sy) + boxH];
          let appearanceImage: { width: number; height: number; rgba: Uint8Array } | undefined;
          if (pngBytes) {
            try {
              const bmp = await createImageBitmap(new Blob([pngBytes as unknown as BlobPart], { type: 'image/png' }));
              const scale = Math.min(1, 400 / Math.max(bmp.width, bmp.height));
              const w = Math.max(1, Math.round(bmp.width * scale));
              const h = Math.max(1, Math.round(bmp.height * scale));
              const c = document.createElement('canvas');
              c.width = w; c.height = h;
              const ctx = c.getContext('2d')!;
              ctx.drawImage(bmp, 0, 0, w, h);
              const data = ctx.getImageData(0, 0, w, h).data;
              appearanceImage = { width: w, height: h, rgba: new Uint8Array(data) };
            } catch { appearanceImage = undefined; }
          }
          const res = await signPdfIncrementally(bytes0, {
            signerName: signerName.trim() || sigText.trim() || 'Document Signer',
            organization: signerOrg.trim() || 'Self-Signed Digital ID',
            reason: signerReason.trim() || 'Digitally signed',
            location: signerLocation.trim() || 'Local Browser',
            email: signerEmail.trim() || undefined,
            p12Bytes,
            p12Password: p12Pass,
            identity,
            pageIndex: lastTargetIdx,
            rect,
            appearanceImage,
          });
          saveBytes(res.signedBytes, `${base}_signed.pdf`);
          setSignedSigReport(inspectPdfSignatures(res.signedBytes));
          setSignedWasCrypto(true);
          if (identity) setSigningIdentity(identity);
          setStatus(`Signed incrementally (${res.signerCN}, SHA-256 cert ${res.certFingerprint.slice(0, 12)}…) — the ${res.preservedSignatures} earlier signature(s) still verify, and your new one is on page ${lastTargetIdx + 1} (${formatBytes(res.signedBytes.byteLength)}).`);
          return;
        }

        if (pngBytes) {
          const img = await doc.embedPng(pngBytes);
          const font = await doc.embedFont(StandardFonts.Helvetica);
          for (const idx of pageIdxs) {
            const p = doc.getPage(idx);
            const { width } = p.getSize();
            const sw = sigScale;
            const sh = Math.round(sigScale * 0.36);
            const x = sigPosition === 'bottom-right' ? width - sw - 48 : sigPosition === 'bottom-center' ? (width - sw) / 2 : sigPosition === 'bottom-left' ? 48 : editX;
            const y = sigPosition === 'custom' ? editY : 48;
            p.drawImage(img, { x, y, width: sw, height: sh });
            if (sigAddDate) {
              p.drawText(`Signed: ${new Date().toISOString().slice(0, 10)}`, { x, y: Math.max(18, y - 14), size: 9, font, color: rgb(0.35, 0.35, 0.35) });
            }
          }
        }
        const visualPdf = new Uint8Array(await doc.save({ useObjectStreams: !embedCryptoSig }));
        if (embedCryptoSig) {
          setStatus('Generating cryptographic digital signature & certificate...');
          const p12Bytes = p12File ? new Uint8Array(await p12File.arrayBuffer()) : undefined;
          const lastTargetIdx = pageIdxs[pageIdxs.length - 1] ?? (total - 1);
          // One identity per browser: the same certificate signs every file,
          // so trusting it once in Adobe makes every later file tick green.
          const identity = p12Bytes ? undefined : getOrCreateSigningIdentity({
            signerName: signerName.trim() || sigText.trim() || 'Document Signer',
            organization: signerOrg.trim() || 'Self-Signed Digital ID',
            email: signerEmail.trim() || undefined,
          });
          const { signedBytes, certFingerprint, signerCN } = await signPdfCryptographically(visualPdf, {
            signerName: signerName.trim() || sigText.trim() || 'Document Signer',
            organization: signerOrg.trim() || 'Self-Signed Digital ID',
            reason: signerReason.trim() || 'Digitally signed',
            location: signerLocation.trim() || 'Local Browser',
            email: signerEmail.trim() || undefined,
            p12Bytes,
            p12Password: p12Pass,
            identity,
            pageIndex: lastTargetIdx,
          });
          saveBytes(signedBytes, `${base}_signed.pdf`);
          // Verify the signed output immediately — the tick appears on its
          // own, the user never has to open the checker to confirm it.
          setSignedSigReport(inspectPdfSignatures(signedBytes));
          setSignedWasCrypto(true);
          if (identity) setSigningIdentity(identity);
          setStatus(`Cryptographically signed (${signerCN}, SHA-256 cert ${certFingerprint.slice(0, 12)}…) + visual stamp on ${pageIdxs.length} page(s) (${formatBytes(signedBytes.byteLength)}).`);
        } else {
          saveBytes(visualPdf, `${base}_signed.pdf`);
          setSignedSigReport(inspectPdfSignatures(visualPdf));
          setSignedWasCrypto(false);
          setStatus(`Stamped visual signature on ${pageIdxs.length} page(s) (${formatBytes(visualPdf.byteLength)}).`);
        }
      } else if (slug === 'fill-pdf-form') {
        setDl(null);
        if (loadedForm !== f0 || !formFields.length) throw new Error('Choose a PDF with interactive fields first.');
        const { saveFormDraft } = await import('../lib/pdfFormFields');
        const changed = formFields.filter(field => !field.readOnly && field.initial !== field.value).length;
        const out = lockForm || changed ? await saveFormDraft(bytes0, formFields, lockForm) : bytes0;
        saveBytes(out, `${base}_filled.pdf`);
        setStatus(lockForm ? `Saved and flattened form (${formatBytes(out.byteLength)}).`
          : changed ? `Saved ${changed} updated field(s). The form is still editable.`
            : 'No fields changed. Downloaded the original file unchanged.');
      }
    } catch (e) {
      setError((e as Error).message || 'Edit failed.');
    } finally {
      endJob();
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept={slug === 'thumbmark-generator' ? 'image/*' : '.pdf,application/pdf'}
        files={files}
        onFiles={onFileLoad}
        label={slug === 'thumbmark-generator' ? 'Upload a photo of your inked thumbprint' : 'Drop a PDF file here or click to browse'}
      />

      {/* Live preview (batch 14): see the PDF before editing it. The full
          pdf-editor has its own canvas preview; sign-pdf upgrades this to a
          drag-to-position preview (item 4). */}
      {slug !== 'pdf-editor' && slug !== 'thumbmark-generator' && files[0] && (
        <PdfPreview file={files[0]} title="Live preview" />
      )}

      {slug === 'sign-pdf' && inputSigReport?.hasCryptographicSignature && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30 p-4 text-xs">
          <div className="font-bold text-amber-800 dark:text-amber-200">⚠️ This PDF already has {inputSigReport.signatures.length} digital signature(s)</div>
          <p className="mt-1 text-neutral-700 dark:text-neutral-300">With cryptographic signing ON (below), your signature is added incrementally — the existing signature(s) keep verifying, exactly like Adobe does it. Visual stamp only (crypto OFF) still rewrites the file and breaks them, so keep crypto ON for official / DSC-signed documents.</p>
        </div>
      )}

      {slug === 'thumbmark-generator' && (
        <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs">
          <label className="space-y-1">
            <span className="font-medium">Ink Color</span>
            <select value={inkChoice} onChange={(e) => setInkChoice(e.target.value as typeof inkChoice)} className="input-field">
              <option value="blue">Blue Ink</option>
              <option value="black">Black Ink</option>
              <option value="red">Red Ink</option>
              <option value="violet">Violet Ink</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium">Background Removal Tolerance ({tolerance})</span>
            <input type="range" min={10} max={120} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full" />
          </label>
          {thumbPreview && (
            <div ref={thumbWrapRef} className="relative inline-block">
              <img src={thumbPreview} alt="Thumbmark preview" className="h-32 rounded border border-neutral-200 bg-[repeating-conic-gradient(#e5e5e5_0%_25%,#fff_0%_50%)] bg-[length:16px_16px] object-contain p-2" />
              <CaptionDragChip caption={caption} onChange={setCaption} containerRef={thumbWrapRef} />
            </div>
          )}
          <div className="sm:col-span-2"><CaptionControls caption={caption} onChange={setCaption} /></div>
        </div>
      )}

      {slug === 'sign-pdf' && (
        <div className="space-y-4 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs">
          <div className="flex flex-wrap gap-2">
            {(['draw', 'type', 'photo'] as const).map((m) => (
              <button key={m} type="button" onClick={() => setSigMode(m)} className={`rounded-lg border px-3 py-1.5 font-semibold capitalize ${sigMode === m ? 'bg-indigo-600 text-white border-indigo-600' : 'border-neutral-300 dark:border-neutral-700'}`}>
                {m === 'photo' ? 'Upload Photo (Auto Clean BG)' : m}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-1.5">
              {['#111827', '#1d4ed8', '#b91c1c'].map((col) => (
                <button key={col} type="button" onClick={() => setSigInk(col)} style={{ backgroundColor: col }} className={`h-6 w-6 rounded-full border-2 ${sigInk === col ? 'border-indigo-400 scale-110' : 'border-transparent'}`} aria-label="Ink color" />
              ))}
            </div>
          </div>

          {sigMode === 'draw' && (
            <div className="space-y-2">
              <canvas
                ref={sigCanvasRef}
                width={480}
                height={150}
                className="w-full max-w-lg rounded-xl border border-neutral-300 bg-white cursor-crosshair touch-none"
                onPointerDown={(e) => {
                  drawing.current = true;
                  const ctx = e.currentTarget.getContext('2d')!;
                  const r = e.currentTarget.getBoundingClientRect();
                  ctx.strokeStyle = sigInk; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
                  ctx.beginPath();
                  ctx.moveTo(((e.clientX - r.left) / r.width) * 480, ((e.clientY - r.top) / r.height) * 150);
                }}
                onPointerMove={(e) => {
                  if (!drawing.current) return;
                  const ctx = e.currentTarget.getContext('2d')!;
                  const r = e.currentTarget.getBoundingClientRect();
                  ctx.lineTo(((e.clientX - r.left) / r.width) * 480, ((e.clientY - r.top) / r.height) * 150);
                  ctx.stroke();
                }}
                onPointerUp={() => { drawing.current = false; setSigDrawTick((t) => t + 1); }}
              />
              <button type="button" className="btn-secondary" onClick={() => sigCanvasRef.current?.getContext('2d')?.clearRect(0, 0, 480, 150)}>Clear Pad</button>
            </div>
          )}

          {sigMode === 'type' && (
            <input value={sigText} onChange={(e) => setSigText(e.target.value)} placeholder="Type your signature in any language (English, हिंदी, বাংলা, العربية...)" className="input-field text-lg italic" />
          )}

          {sigMode === 'photo' && (
            <input type="file" accept="image/*" onChange={(e) => setSigPhoto(e.target.files?.[0] || null)} className="input-field" />
          )}

          <div className="grid gap-3 sm:grid-cols-4 pt-1">
            <select value={sigPosition} onChange={(e) => setSigPosition(e.target.value as typeof sigPosition)} className="input-field">
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="bottom-center">Bottom Center</option>
              <option value="custom">Custom X / Y</option>
            </select>
            <select value={sigTarget} onChange={(e) => setSigTarget(e.target.value as typeof sigTarget)} className="input-field">
              <option value="last">Last Page</option>
              <option value="first">First Page</option>
              <option value="all">All Pages</option>
              <option value="custom">Specific Page #</option>
            </select>
            <label className="space-y-1">Size ({sigScale}pt)<input type="range" min={80} max={280} value={sigScale} onChange={(e) => setSigScale(Number(e.target.value))} className="w-full" /></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={sigAddDate} onChange={(e) => setSigAddDate(e.target.checked)} /> Stamp Date</label>
          </div>

          {/* Drag-to-place preview (batch 14, item 4): the target page on a
              canvas with the signature as a draggable box — like the PDF
              editor. Dragging writes the Custom X/Y; the position select
              and the inputs below move the box. */}
          {files[0] && (
            <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">Place your signature — drag it on the page</span>
                <span className="text-neutral-500">Page {signPreviewPageNum(signPageCount)} of {signPageCount || '?'} {sigTarget === 'all' ? '(signature goes on every page)' : ''}</span>
              </div>
              <div ref={signWrapRef} className="relative mx-auto w-fit max-w-full overflow-hidden rounded-lg border border-neutral-300 bg-white shadow-sm">
                <canvas ref={signCanvasRef} className="block max-w-full" />
                {signPreviewUrl && (
                  <div
                    className="absolute cursor-move touch-none rounded border-2 border-dashed border-indigo-500 bg-white/10"
                    style={{
                      left: `${(signPos().x / signPageSize.w) * 100}%`,
                      top: `${((signPageSize.h - signPos().y - signBoxSize().h) / signPageSize.h) * 100}%`,
                      width: `${(signBoxSize().w / signPageSize.w) * 100}%`,
                      height: `${(signBoxSize().h / signPageSize.h) * 100}%`,
                    }}
                    onPointerDown={onSignDragStart}
                    onPointerMove={onSignDragMove}
                    onPointerUp={onSignDragEnd}
                    onPointerCancel={onSignDragEnd}
                    title="Drag to move your signature"
                  >
                    <img src={signPreviewUrl} alt="Your signature" className="h-full w-full object-contain" draggable={false} />
                    <span className="absolute -bottom-5 left-0 whitespace-nowrap text-[10px] font-medium text-indigo-600">✥ drag me</span>
                  </div>
                )}
                {!signPreviewUrl && (
                  <div className="absolute inset-x-0 bottom-2 text-center text-[11px] text-neutral-500">Draw, type, or upload a signature above — it appears here, ready to drag.</div>
                )}
              </div>
              <div className="text-neutral-500">Drag the signature box to place it, or pick a preset above. The X/Y below update as you drag.</div>
              <div className="grid max-w-lg grid-cols-3 gap-2">
                <label className="space-y-1"><span className="font-medium">X (pt from left)</span><input type="number" value={sigPosition === 'custom' ? editX : signPos().x} onChange={(e) => { setEditX(Number(e.target.value)); setSigPosition('custom'); }} className="input-field" /></label>
                <label className="space-y-1"><span className="font-medium">Y (pt from bottom)</span><input type="number" value={sigPosition === 'custom' ? editY : signPos().y} onChange={(e) => { setEditY(Number(e.target.value)); setSigPosition('custom'); }} className="input-field" /></label>
                {sigTarget === 'custom' && (
                  <label className="space-y-1"><span className="font-medium">Page #</span><input type="number" min={1} max={Math.max(1, signPageCount)} value={editPage} onChange={(e) => setEditPage(Math.max(1, Math.min(Math.max(1, signPageCount), Number(e.target.value) || 1)))} className="input-field" /></label>
                )}
              </div>
            </div>
          )}

          <div className="border-t border-neutral-200 dark:border-neutral-800 pt-3 space-y-3">
            <label className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
              <input type="checkbox" checked={embedCryptoSig} onChange={(e) => setEmbedCryptoSig(e.target.checked)} />
              <span>Embed Verifiable Cryptographic Digital Signature (X.509 Certificate + Integrity Hash)</span>
            </label>
            {embedCryptoSig && (
              <div className="grid gap-2.5 sm:grid-cols-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-lg p-3">
                <input value={signerName} onChange={(e) => setSignerName(e.target.value)} placeholder="Signer Name (e.g. Jane Doe)" className="input-field" />
                <input value={signerOrg} onChange={(e) => setSignerOrg(e.target.value)} placeholder="Organization (optional)" className="input-field" />
                <input value={signerEmail} onChange={(e) => setSignerEmail(e.target.value)} placeholder="Email (optional)" className="input-field" />
                <input value={signerReason} onChange={(e) => setSignerReason(e.target.value)} placeholder="Reason (e.g. Approved)" className="input-field" />
                <input value={signerLocation} onChange={(e) => setSignerLocation(e.target.value)} placeholder="Location (optional)" className="input-field" />
                <div className="text-[11px] text-neutral-500 flex items-center">
                  Auto-generates an RSA-2048 X.509 certificate locally, or upload your own .p12/.pfx below.
                </div>
                <label className="sm:col-span-2 space-y-1">
                  <span className="text-[11px] font-medium">Optional Custom Certificate (.p12 / .pfx)</span>
                  <input type="file" accept=".p12,.pfx" onChange={(e) => setP12File(e.target.files?.[0] || null)} className="input-field" />
                </label>
                <input type="password" value={p12Pass} onChange={(e) => setP12Pass(e.target.value)} placeholder=".p12 Passphrase (if uploaded)" className="input-field self-end" />
              </div>
            )}
          </div>
        </div>
      )}

      {slug === 'add-watermark' && (
        <div className="grid gap-3 sm:grid-cols-4 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs">
          <input value={wmText} onChange={(e) => setWmText(e.target.value)} placeholder="Watermark text" className="input-field" />
          <input type="number" step={0.05} min={0.05} max={1} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="input-field" />
          <input type="number" value={wmAngle} onChange={(e) => setWmAngle(Number(e.target.value))} className="input-field" />
          <input type="color" value={wmColor} onChange={(e) => setWmColor(e.target.value)} className="h-9 w-full rounded border" />
        </div>
      )}

      {(slug === 'page-numbers' || slug === 'headers-footers') && (
        <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs">
          <input value={headerCenter} onChange={(e) => setHeaderCenter(e.target.value)} placeholder="Header center (supports {page}, {total}, {date})" className="input-field" />
          <input value={footerCenter} onChange={(e) => setFooterCenter(e.target.value)} placeholder="Footer center (e.g. Page {page} of {total})" className="input-field" />
        </div>
      )}

      {slug === 'bates-numbering' && (
        <div className="grid gap-3 sm:grid-cols-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs">
          <input value={batesPrefix} onChange={(e) => setBatesPrefix(e.target.value)} placeholder="Prefix (e.g. EXH-)" className="input-field" />
          <input type="number" min={1} value={batesStart} onChange={(e) => setBatesStart(Number(e.target.value))} className="input-field" />
          <input type="number" min={2} max={10} value={batesDigits} onChange={(e) => setBatesDigits(Number(e.target.value))} className="input-field" />
        </div>
      )}

      {slug === 'invert-pdf' && (
        <select value={invertMode} onChange={(e) => setInvertMode(e.target.value as typeof invertMode)} className="input-field max-w-md">
          <option value="dark-smart">Smart Dark Mode (keeps color photos natural)</option>
          <option value="invert-all">Full Color Invert (Black ↔ White)</option>
          <option value="sepia">Warm Sepia Reading Mode</option>
          <option value="grayscale">Print-Friendly Grayscale</option>
        </select>
      )}

      {slug === 'flatten-pdf' && (
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={rasterFlatten} onChange={(e) => setRasterFlatten(e.target.checked)} />
          <span>Full raster flatten (converts pages to non-editable images)</span>
        </label>
      )}

      {slug === 'pdf-editor' && (
        <div className="space-y-3 text-xs">
          {/* File bar — name, size, pages, change file. */}
          <div className="flex flex-wrap items-center gap-2 px-1 text-xs">
            <span className="font-bold text-sm">PDF Editor</span>
            {files[0] && <span className="truncate max-w-72 opacity-70" title={files[0].name}>{files[0].name} · {formatBytes(files[0].size)} · {pdfPageCount} page{pdfPageCount === 1 ? '' : 's'}</span>}
            {files[0] && <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => { setFiles([]); setThumbUrls([]); setPdfPageCount(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Change file</button>}
          </div>
          {/* Toolbar — horizontal, sticky, ZeroPDFs-style: icon + label pills, active = blue pill. */}
          <div className="sticky top-0 z-20 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm p-2 space-y-1.5">
            <div className="flex flex-wrap max-sm:flex-nowrap max-sm:overflow-x-auto items-center gap-1">
              {([['select', 'Select'], ['add-text', 'Text'], ['image', 'Image'], ['signature', 'Sign'], ['rect', 'Box'], ['ellipse', 'Ellipse'], ['line', 'Line'], ['arrow', 'Arrow'], ['draw', 'Draw'], ['highlight', 'Highlight'], ['whiteout', 'Whiteout'], ['crop', 'Crop']] as const).map(([m, label]) => (
                <button key={m} type="button" onClick={() => setToolMode(m)} title={label} className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 min-h-9 shrink-0 ${toolMode === m ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-200' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}>
                  <ToolIcon k={m} />
                  <span className="text-[11px] leading-none whitespace-nowrap">{label}</span>
                </button>
              ))}
              <span className="opacity-30 px-1">|</span>
              <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={undoLast}>↩ Undo</button>
              <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" disabled={!redoCount} onClick={redoLast}>↪ Redo{redoCount ? ` (${redoCount})` : ''}</button>
              <span className="opacity-30 px-1">|</span>
              <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => { const z = Math.max(0.5, +(zoom - 0.25).toFixed(2)); setZoom(z); if (files[0]) loadEditPage(files[0], editPage, z); }}>−</button>
              <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" title="Fit to width" onClick={() => { setZoom(1); if (files[0]) loadEditPage(files[0], editPage, 1); }}>{Math.round(zoom * 100)}%</button>
              <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => { const z = Math.min(3, +(zoom + 0.25).toFixed(2)); setZoom(z); if (files[0]) loadEditPage(files[0], editPage, z); }}>+</button>
              <span className="opacity-30 px-1">|</span>
              <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => { const n = Math.max(1, editPage - 1); setEditPage(n); if (files[0]) loadEditPage(files[0], n); }}>‹</button>
              <span className="w-12 text-center shrink-0">{editPage} / {pdfPageCount}</span>
              <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => { const n = Math.min(pdfPageCount, editPage + 1); setEditPage(n); if (files[0]) loadEditPage(files[0], n); }}>›</button>
            </div>
            <div className="flex flex-wrap max-sm:flex-nowrap max-sm:overflow-x-auto items-center gap-1">
              {([['strike', 'Strike'], ['underline', 'Underline'], ['link', 'Link'], ['stamp', 'Stamp'], ['field-text', 'Field: Text'], ['field-check', 'Field: Check'], ['field-dropdown', 'Field: Dropdown'], ['field-radio', 'Field: Radio'], ['delete-image', 'Remove image']] as const).map(([m, label]) => (
                <button key={m} type="button" onClick={() => setToolMode(m)} title={label} className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 min-h-9 shrink-0 ${toolMode === m ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-200' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}>
                  <ToolIcon k={m} />
                  <span className="text-[11px] leading-none whitespace-nowrap">{label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col lg:flex-row gap-3">
            {/* Canvas column. */}
            <main className="flex-1 min-w-0 p-2 sm:p-3 space-y-2">
              <div className="rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 px-3 py-1.5">
                {toolMode === 'select' ? 'Click any text to rewrite it · Drag any text, image or shape to move it.' : toolMode === 'draw' ? 'Drag on the page to draw.' : toolMode === 'crop' ? 'Drag a rectangle — the page is cropped to it on Apply.' : toolMode === 'delete-image' ? 'Click an image on the page to remove it from the file.' : toolMode === 'link' ? 'Drag a rectangle — it becomes a clickable link.' : toolMode === 'image' ? 'Choose an image in the panel, then drag a box on the page.' : toolMode === 'add-text' ? 'Drag a box on the page — your text lands there.' : toolMode === 'highlight' ? 'Drag over text to highlight it.' : toolMode === 'whiteout' ? 'Drag over anything to cover it white.' : toolMode.startsWith('field-') ? 'Drag a box — a real fillable form field lands there.' : toolMode === 'stamp' || toolMode === 'signature' ? 'Drag a box — the stamp lands there.' : 'Drag on the page to place it (or click for default size).'}
              </div>
          {/* Changes so far — per-change revert, per-change undo panel. */}
          {(() => {
            const lineEdits: Array<{ pNum: number; id: number; orig: string; next: string; styled: boolean; moved: boolean }> = [];
            for (const [p, map] of Object.entries(editsByPage)) {
              for (const [id, val] of Object.entries(map)) {
                const line = (linesByPageRef.current[Number(p)] || []).find((l) => l.id === Number(id));
                if (!line) continue;
                const st = (lineStylesByPage[Number(p)] || {})[Number(id)];
                const styled = !!(st && (st.size || st.bold || st.italic || st.color));
                const moved = !!(lineMovesByPage[Number(p)] || {})[Number(id)];
                if (val !== line.text || styled || moved) lineEdits.push({ pNum: Number(p), id: Number(id), orig: line.text, next: val, styled, moved });
              }
            }
            const ovs: Array<{ pNum: number; id: number; label: string; overlay: EditOverlay }> = [];
            const ovLabel = (ov: EditOverlay) => ov.kind === 'text' ? `Added text "${ov.text}"` : ov.kind === 'whiteout' ? 'Whiteout box' : ov.kind === 'highlight' ? 'Highlight' : ov.kind === 'ellipse' ? 'Ellipse' : ov.kind === 'line' ? 'Line' : ov.kind === 'arrow' ? 'Arrow' : ov.kind === 'strike' ? 'Strikethrough' : ov.kind === 'underline' ? 'Underline' : ov.kind === 'draw' ? 'Freehand drawing' : ov.kind === 'link' ? `Link → ${ov.url}` : ov.kind === 'image' ? 'Inserted image' : ov.kind === 'stamp' ? `Stamp "${ov.text}"` : ov.kind === 'signature' ? `Signature "${ov.text}"` : ov.kind.startsWith('field-') ? `Form field ${ov.fieldName} (${ov.kind.replace('field-', '')})` : 'Rectangle';
            for (const [p, list] of Object.entries(overlaysByPage)) {
              for (const ov of list) ovs.push({ pNum: Number(p), id: ov.id, label: ovLabel(ov), overlay: ov });
            }
            if (!lineEdits.length && !ovs.length) return null;
            return (
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-2 space-y-1">
                <div className="font-medium">Changes ({lineEdits.length + ovs.length}) — revert any one:</div>
                {lineEdits.map((c) => (
                  <div key={`l-${c.pNum}-${c.id}`} className="flex items-center justify-between gap-2 px-1 py-0.5">
                    <span className="truncate">p{c.pNum} — "{c.orig}"{c.next !== c.orig ? ` → "${c.next}"` : ''}{c.moved ? ' (moved)' : ''}{c.next === c.orig && !c.moved ? ' (restyled)' : ''}</span>
                    <button type="button" className="btn-secondary !py-0.5 !px-2 text-xs shrink-0" onClick={() => {
                      redoStackRef.current.push({ type: 'line', page: c.pNum, id: c.id, value: c.next });
                      setRedoCount(redoStackRef.current.length);
                      const page = { ...(editsRef.current[c.pNum] || {}) };
                      delete page[c.id];
                      editsRef.current = { ...editsRef.current, [c.pNum]: page };
                      setEditsByPage((prev) => ({ ...prev, [c.pNum]: page }));
                      const spage = { ...(lineStylesRef.current[c.pNum] || {}) };
                      delete spage[c.id];
                      lineStylesRef.current = { ...lineStylesRef.current, [c.pNum]: spage };
                      setLineStylesByPage((prev) => ({ ...prev, [c.pNum]: spage }));
                      const mpage = { ...(lineMovesRef.current[c.pNum] || {}) };
                      delete mpage[c.id];
                      lineMovesRef.current = { ...lineMovesRef.current, [c.pNum]: mpage };
                      setLineMovesByPage((prev) => ({ ...prev, [c.pNum]: mpage }));
                      if (c.pNum === editPage) {
                        const ol = (linesByPageRef.current[c.pNum] || []).find((l) => l.id === c.id);
                        setPdfTextRuns((prev) => prev.map((r) => (r.id === c.id ? { ...r, str: r.orig, x: ol ? ol.x : r.x, y: ol ? ol.baseline : r.y, edited: false } : r)));
                      }
                      setStatus(`Reverted p${c.pNum} line back to "${c.orig}".`);
                    }}>Revert</button>
                  </div>
                ))}
                {ovs.map((o) => (
                  <div key={`o-${o.pNum}-${o.id}`} className="flex items-center justify-between gap-2 px-1 py-0.5">
                    <span className="truncate">p{o.pNum} — {o.label}</span>
                    <button type="button" className="btn-secondary !py-0.5 !px-2 text-xs shrink-0" onClick={() => {
                      redoStackRef.current.push({ type: 'overlay', page: o.pNum, overlay: o.overlay });
                      setRedoCount(redoStackRef.current.length);
                      setOverlaysByPage((prev) => ({ ...prev, [o.pNum]: (prev[o.pNum] || []).filter((x) => x.id !== o.id) }));
                      setStatus('Removed that overlay.');
                    }}>Revert</button>
                  </div>
                ))}
              </div>
            );
          })()}
          {isImagePage && (
            <div className="rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 px-3 py-2 font-medium">
              Image / Scanned Page detected — no embedded text operators exist on this page. Click "Add text" above, then click on the page to place a text overlay, or use our OCR PDF tool to make it searchable.
            </div>
          )}
          {/* Page thumbnails — horizontal strip above the canvas. */}
          {thumbUrls.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {thumbUrls.map((u, i) => (
                <button key={i} type="button" onClick={() => { const n = i + 1; setEditPage(n); if (files[0]) loadEditPage(files[0], n); }} className={`shrink-0 w-14 rounded border p-1 ${editPage === i + 1 ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40' : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'}`} title={`Go to page ${i + 1}`}>
                  <img src={u} alt={`Page ${i + 1}`} className="w-full rounded bg-white" draggable={false} />
                  <span className="block text-center mt-0.5 opacity-70">{i + 1}</span>
                </button>
              ))}
            </div>
          )}
          <div className="relative overflow-auto min-h-[480px] max-h-[calc(100vh-260px)] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 text-center shadow-sm">
            {/* In select/delete-image mode the page must scroll on a phone
                (pan-y); drawing modes need touch-none so a drag draws. */}
            <div ref={pageWrapRef} className="relative inline-block" style={{ touchAction: toolMode === 'select' || toolMode === 'delete-image' ? 'pan-y' : 'none' }} onPointerDown={onCanvasPointerDown} onPointerMove={onCanvasPointerMove} onPointerUp={onCanvasPointerUp}>
              <canvas ref={editCanvasRef} className="block max-w-full" />
              {/* Patches over the old spots of moved lines — the preview
                  must show the old text gone, not a ghost copy, until
                  Apply. Colour is sampled at the ORIGINAL box (synthetic
                  cache key so it never pollutes the line's own colours). */}
              {pdfTextRuns.map((r) => {
                const mv = (lineMovesByPage[editPage] || {})[r.id];
                if (!mv) return null;
                const origLine = (linesByPageRef.current[editPage] || []).find((l) => l.id === r.id);
                if (!origLine || (origLine.x === r.x && origLine.baseline === r.y)) return null;
                return (
                  <div key={`vac-${r.id}`} aria-hidden className="absolute pointer-events-none" style={{ ...linePatchRect({ x: origLine.x, y: origLine.baseline, w: origLine.w, fontSize: origLine.fontSize }), background: sampleLineColors({ x: origLine.x, y: origLine.baseline, w: origLine.w, fontSize: origLine.fontSize, id: origLine.id + 1000000 }, editPage)[0] }} />
                );
              })}
              {pdfTextRuns.map((r) => {
                const st = (lineStylesByPage[editPage] || {})[r.id] || {};
                const sizePt = st.size || r.fontSize;
                const sizePx = Math.max(6, sizePt * dispScale);
                const [bgCol, glyphCol] = getLineColors(r);
                const textCol = st.color || glyphCol;
                // Bold/italic default to what the original line used (font-name
                // detection, then ink-density detection); the panel's B/I
                // buttons override it.
                const isB = st.bold !== undefined ? st.bold : (r.bold ? true : detectLineBold(r));
                const isI = st.italic !== undefined ? st.italic : !!r.italic;
                if (selectedRunId === r.id) {
                  // ZeroPDFs in-place editor: type right on the page. The
                  // input IS the patch (opaque sampled background, so the old
                  // glyphs never show through), sized to the text but never
                  // narrower than the original line.
                  const wPx = Math.max(measureTextPx(r.str, sizePx, isB, isI) + 12, r.w * dispScale + 8);
                  return (
                    <input
                      key={r.id}
                      ref={inplaceRef}
                      value={r.str}
                      aria-label="Edit this line of text"
                      onInput={(e) => updateLineText(r.id, (e.target as HTMLInputElement).value)}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') { (e.target as HTMLInputElement).blur(); setSelectedRunId(null); }
                        if (e.key === 'Escape') { revertLine(r.id); (e.target as HTMLInputElement).blur(); setSelectedRunId(null); }
                      }}
                      style={{ ...linePatchRect(r), width: `${wPx}px`, height: `${Math.max(20, 1.15 * r.fontSize * dispScale)}px`, background: bgCol, fontSize: `${sizePx}px`, fontWeight: isB ? 700 : 400, fontStyle: isI ? 'italic' : 'normal', color: textCol, fontFamily: 'Helvetica, Arial, sans-serif', border: '1.5px solid #f43f5e', borderRadius: 2, padding: '0 3px', outline: 'none', boxShadow: '0 1px 6px rgba(0,0,0,0.3)', lineHeight: 1 }}
                      className="absolute z-10"
                    />
                  );
                }
                // Unselected edited line: opaque sampled patch + text at the
                // right display size, box widened when the text grew longer.
                const extWpt = r.edited
                  ? Math.max(r.w + 4, measureTextPx(r.str, sizePx, isB, isI) / dispScale + 6)
                  : r.w + 4;
                return (
                <button
                  key={r.id}
                  type="button"
                  ref={(el) => { if (el) lineElsRef.current[r.id] = el; else delete lineElsRef.current[r.id]; }}
                  onPointerDown={(e) => {
                    // Drag a text line to move it (inline). A plain
                    // click still opens the in-place editor.
                    if (toolMode !== 'select') return;
                    e.stopPropagation();
                    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                    const wrap = pageWrapRef.current;
                    const [px, py] = wrap ? pointFromEvent(e, wrap) : [r.x, r.y];
                    lineDragRef.current = { id: r.id, startX: px, startY: py, origX: r.x, origY: r.y, moved: false };
                  }}
                  onPointerMove={(e) => {
                    const d = lineDragRef.current;
                    if (!d || d.id !== r.id) return;
                    const wrap = pageWrapRef.current;
                    if (!wrap) return;
                    const [px, py] = pointFromEvent(e, wrap);
                    const dx = px - d.startX;
                    const dy = py - d.startY;
                    if (!d.moved && Math.hypot(dx, dy) < 4) return;
                    d.moved = true;
                    const el = lineElsRef.current[r.id];
                    if (el) {
                      const nx = Math.max(0, d.origX + dx);
                      const ny = Math.max(0, d.origY + dy);
                      const s = r.edited ? linePatchRect({ x: nx, y: ny, w: r.w, fontSize: r.fontSize }, extWpt) : pctRect(nx, ny, r.w, r.h);
                      el.style.left = s.left; el.style.bottom = s.bottom;
                    }
                  }}
                  onPointerUp={(e) => {
                    const d = lineDragRef.current;
                    lineDragRef.current = null;
                    if (!d || d.id !== r.id || !d.moved) return;
                    const wrap = pageWrapRef.current;
                    if (!wrap) return;
                    const [px, py] = pointFromEvent(e, wrap);
                    suppressLineClickRef.current = true;
                    commitLineMove(r.id, d.origX + (px - d.startX), d.origY + (py - d.startY));
                  }}
                  onClick={(e) => { e.stopPropagation(); if (suppressLineClickRef.current) { suppressLineClickRef.current = false; return; } setSelectedRunId(r.id); }}
                  title={r.str}
                  style={{ ...(r.edited ? { ...linePatchRect(r, extWpt), background: bgCol } : pctRect(r.x, r.y, r.w, r.h)), touchAction: toolMode === 'select' ? 'none' : 'auto', cursor: toolMode === 'select' ? 'move' : 'default' }}
                  className={`border transition-colors ${r.edited ? 'border-emerald-500 overflow-visible' : 'border-sky-400/40 hover:bg-sky-400/20 overflow-hidden'}`}
                >
                  {r.edited && <span className="block w-full text-left leading-none" style={{ fontSize: `${sizePx}px`, fontWeight: isB ? 700 : 400, fontStyle: isI ? 'italic' : 'normal', color: textCol, fontFamily: 'Helvetica, Arial, sans-serif', whiteSpace: 'nowrap' }}>{r.str}</span>}
                </button>
                );
              })}
              {/* Shape layer: lines, arrows, strike/underline, freehand paths, ellipses. */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                {(overlaysByPage[editPage] || []).map((ov) => {
                  const col = ov.color || '#111827';
                  if (ov.kind === 'ellipse') {
                    const [cx, cy] = toSvgPct(ov.x + ov.w / 2, ov.y + ov.h / 2);
                    const [rx] = [Math.abs(toDisplay(ov.x + ov.w, ov.y)[0] - toDisplay(ov.x, ov.y)[0]) / 2];
                    const [, ryTop] = toSvgPct(ov.x, ov.y + ov.h);
                    const [, ryBot] = toSvgPct(ov.x, ov.y);
                    return <ellipse key={ov.id} cx={cx} cy={cy} rx={rx} ry={Math.abs(ryBot - ryTop) / 2} fill="none" stroke={col} strokeWidth={2} vectorEffect="non-scaling-stroke" />;
                  }
                  if (ov.kind === 'line' || ov.kind === 'arrow') {
                    const [x0, y0, x1, y1] = ov.points && ov.points.length >= 4 ? ov.points : [ov.x, ov.y + ov.h / 2, ov.x + ov.w, ov.y + ov.h / 2];
                    const [sx, sy] = toSvgPct(x0, y0);
                    const [ex, ey] = toSvgPct(x1, y1);
                    const ang = Math.atan2(y1 - y0, x1 - x0);
                    return (
                      <g key={ov.id}>
                        <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={col} strokeWidth={ov.size || 2} vectorEffect="non-scaling-stroke" />
                        {ov.kind === 'arrow' && [ang + 2.6, ang - 2.6].map((a, i) => {
                          const [hx, hy] = toSvgPct(x1 + 12 * Math.cos(a), y1 + 12 * Math.sin(a));
                          return <line key={i} x1={ex} y1={ey} x2={hx} y2={hy} stroke={col} strokeWidth={ov.size || 2} vectorEffect="non-scaling-stroke" />;
                        })}
                      </g>
                    );
                  }
                  if (ov.kind === 'strike' || ov.kind === 'underline') {
                    const yy = ov.kind === 'strike' ? ov.y + ov.h / 2 : ov.y + 2;
                    const [sx, sy] = toSvgPct(ov.x, yy);
                    const [ex, ey] = toSvgPct(ov.x + ov.w, yy);
                    return <line key={ov.id} x1={sx} y1={sy} x2={ex} y2={ey} stroke={col} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />;
                  }
                  if (ov.kind === 'draw' && ov.points && ov.points.length >= 4) {
                    const pts = [];
                    for (let i = 0; i + 1 < ov.points.length; i += 2) { const [px, py] = toSvgPct(ov.points[i], ov.points[i + 1]); pts.push(`${px},${py}`); }
                    return <polyline key={ov.id} points={pts.join(' ')} fill="none" stroke={col} strokeWidth={ov.size || 2} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />;
                  }
                  return null;
                })}
                {draft?.points && draft.points.length >= 2 && (() => {
                  const pts = [];
                  for (let i = 0; i + 1 < draft.points.length; i += 2) { const [px, py] = toSvgPct(draft.points[i], draft.points[i + 1]); pts.push(`${px},${py}`); }
                  return <polyline ref={draftPolyRef} points={pts.join(' ')} fill="none" stroke={overlayColor} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeDasharray="4 2" strokeLinecap="round" />;
                })()}
              </svg>
              {/* Draft rectangle while dragging to place. */}
              {draft && !draft.points && (
                <div ref={draftElRef} style={{ ...pctRect(Math.min(draft.x0, draft.x1), Math.min(draft.y0, draft.y1), Math.abs(draft.x1 - draft.x0), Math.abs(draft.y1 - draft.y0)), border: '2px dashed #2563eb', background: 'rgba(37,99,235,0.08)' }} />
              )}
              {/* Pending crop rect (dashed amber) — baked in by Apply. */}
              {cropByPage[editPage] && (() => {
                const c = cropByPage[editPage];
                return <div aria-hidden className="absolute pointer-events-none" style={{ ...pctRect(c.x, c.y, c.w, c.h), border: '2px dashed #f59e0b', background: 'rgba(245,158,11,0.08)' }} />;
              })()}
              {(overlaysByPage[editPage] || []).map((ov) => {
                if (['line', 'arrow', 'strike', 'underline', 'draw', 'ellipse'].includes(ov.kind)) return null;
                const isField = ov.kind.startsWith('field-');
                return (
                <div
                  key={ov.id}
                  data-ov-id={ov.id}
                  ref={(el) => { if (el) ovElsRef.current[ov.id] = el; else delete ovElsRef.current[ov.id]; }}
                  style={{
                    ...pctRect(ov.x, ov.y, ov.w, ov.h),
                    background: ov.kind === 'highlight' ? 'rgba(250, 204, 21, 0.45)' : ov.kind === 'whiteout' ? '#ffffff' : ov.kind === 'rect' ? 'transparent' : isField ? 'rgba(59,130,246,0.12)' : ov.kind === 'link' ? 'rgba(37,99,235,0.08)' : 'rgba(255,255,255,0.9)',
                    border: ov.kind === 'rect' ? `2px solid ${ov.color || '#111827'}` : ov.kind === 'text' ? '1px dashed #2563eb' : isField ? '1px dashed #2563eb' : ov.kind === 'link' ? '1px solid #2563eb' : ov.kind === 'stamp' ? `2px solid ${ov.color || '#111827'}` : selectedOverlayId === ov.id ? '2px solid #f43f5e' : 'none',
                    pointerEvents: toolMode === 'select' ? 'auto' : 'none',
                    cursor: toolMode === 'select' ? 'move' : 'default',
                    touchAction: toolMode === 'select' ? 'none' : 'auto',
                  }}
                  className="flex items-center overflow-hidden text-black px-0.5 text-[10px] leading-tight"
                  title={isField ? ov.fieldName : ov.kind === 'link' ? ov.url : ov.text}
                  onClick={(e) => { e.stopPropagation(); if (toolMode === 'select') setSelectedOverlayId(ov.id); }}
                >
                  {ov.kind === 'text' ? <span style={{ fontSize: `${Math.max(8, ov.size * 0.9)}px`, color: ov.color || '#000' }}>{ov.text}</span>
                    : isField ? <span className="text-blue-700 font-medium truncate">{ov.fieldName}</span>
                    : ov.kind === 'link' ? <span className="text-blue-700 truncate">{ov.url}</span>
                    : ov.kind === 'stamp' ? <span className="font-bold truncate" style={{ color: ov.color || '#111827' }}>{ov.text}</span>
                    : ov.kind === 'image' || ov.kind === 'signature' ? (overlayPreviews[ov.id] ? <img src={overlayPreviews[ov.id]} alt="" className="w-full h-full object-contain" draggable={false} /> : <span className="opacity-60">{ov.kind === 'image' ? 'Image…' : 'Signature…'}</span>)
                    : ''}
                </div>
                );
              })}
            </div>
          </div>
              {/* Footer — page navigation + page tools. */}
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-2">
                <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => { const n = Math.max(1, editPage - 1); setEditPage(n); if (files[0]) loadEditPage(files[0], n); }}>‹ Prev</button>
                <label className="flex items-center gap-1.5">Page
                  <input type="number" min={1} max={pdfPageCount} value={editPage} onChange={(e) => { const n = Number(e.target.value); setEditPage(n); if (files[0]) loadEditPage(files[0], n); }} className="input-field w-16" />
                  <span className="opacity-60">/ {pdfPageCount}</span>
                </label>
                <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => { const n = Math.min(pdfPageCount, editPage + 1); setEditPage(n); if (files[0]) loadEditPage(files[0], n); }}>Next ›</button>
                <span className="opacity-40 shrink-0">|</span>
                <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => pageOp('delete')}>Delete page</button>
                <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => pageOp('rotateL')}>Rotate ←</button>
                <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => pageOp('rotateR')}>Rotate →</button>
                <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => pageOp('insert')}>Insert blank page</button>
                <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" onClick={() => pageOp('duplicate')}>Duplicate page</button>
                <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" disabled={editPage <= 1} onClick={() => pageOp('moveL')}>Move ←</button>
                <button type="button" className="btn-secondary !py-1 text-xs shrink-0 min-h-9" disabled={editPage >= pdfPageCount} onClick={() => pageOp('moveR')}>Move →</button>
                <span className="opacity-70 ml-auto">{totalEdits} edit(s) kept across pages</span>
              </div>
            </main>
            {/* Properties panel — the selected element, or the active tool + how to use it. */}
            <aside className="w-full lg:w-80 shrink-0 space-y-3">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 space-y-3">
              {(() => {
                const selRun = selectedRunId !== null ? pdfTextRuns.find((r) => r.id === selectedRunId) : undefined;
                if (selRun) {
                  const r = selRun;
                  const st = (lineStylesByPage[editPage] || {})[r.id] || {};
                  const wide = r.edited && measureTextPx(r.str, Math.max(6, (st.size || r.fontSize) * dispScale), !!(st.bold ?? r.bold), !!(st.italic ?? r.italic)) > r.w * dispScale;
                  return (
                    <div className="space-y-2">
                      <div className="font-bold">Text line</div>
                      <p className="opacity-70 break-words">“{r.str}”</p>
                      <p className="opacity-60">Original: “{r.orig}” · ~{r.fontSize.toFixed(1)}pt</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="opacity-60">Style:</span>
                        <label className="flex items-center gap-1">Size
                          <input type="number" min={6} max={72} value={st.size ?? Math.round(r.fontSize)} onChange={(e) => setLineStyle(r.id, { size: Number(e.target.value) })} className="input-field !w-16 !py-1" />
                        </label>
                        <button type="button" onClick={() => setLineStyle(r.id, { bold: !(st.bold ?? false) })} className={`${st.bold ? 'btn-primary' : 'btn-secondary'} !py-1 text-xs font-bold`}>B</button>
                        <button type="button" onClick={() => setLineStyle(r.id, { italic: !(st.italic ?? false) })} className={`${st.italic ? 'btn-primary' : 'btn-secondary'} !py-1 text-xs italic`}>I</button>
                        <input type="color" value={st.color || '#000000'} onChange={(e) => setLineStyle(r.id, { color: e.target.value })} className="h-7 w-9 rounded border" title="Text colour" />
                        <Swatches value={st.color || '#000000'} onPick={(c) => setLineStyle(r.id, { color: c })} />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="opacity-60">Position (pt):</span>
                        <label className="flex items-center gap-1">X <input type="number" value={Math.round(r.x)} onChange={(e) => commitLineMove(r.id, Number(e.target.value), r.y)} className="input-field !w-20 !py-1" /></label>
                        <label className="flex items-center gap-1">Y <input type="number" value={Math.round(r.y)} onChange={(e) => commitLineMove(r.id, r.x, Number(e.target.value))} className="input-field !w-20 !py-1" /></label>
                      </div>
                      <p className="opacity-60">Drag the line on the page to move it, or type X / Y here. Enter finishes typing, Esc reverts.</p>
                      {wide && <p className="text-amber-600">Wider than the original line — it may overlap nearby text in the file.</p>}
                      <button type="button" className="btn-secondary text-xs" onClick={() => revertLine(r.id)}>Revert line</button>
                    </div>
                  );
                }
                const selOv = selectedOverlayId !== null ? (overlaysByPage[editPage] || []).find((o) => o.id === selectedOverlayId) : undefined;
                if (selOv) {
                  const ov = selOv;
                  return (
                    <div className="space-y-2">
                      <div className="font-bold">Selected element</div>
                      <p className="opacity-70">Drag it on the page to move it.</p>
                      <div className="flex gap-2">
                        <button type="button" className="btn-secondary !py-1 text-xs" onClick={() => {
                          const id = overlaySeq.current++;
                          const copy = { ...ov, id, x: ov.x + 10, y: ov.y - 10 };
                          if (ov.imageKey) { overlayDataRef.current[id] = overlayDataRef.current[ov.id]; if (overlayPreviews[ov.id]) setOverlayPreviews((prev) => ({ ...prev, [id]: overlayPreviews[ov.id] })); }
                          setOverlaysByPage((prev) => ({ ...prev, [editPage]: [...(prev[editPage] || []), copy] }));
                          setSelectedOverlayId(id);
                          setStatus('Duplicated the overlay.');
                        }}>Duplicate</button>
                        <button type="button" className="btn-secondary !py-1 text-xs" onClick={() => {
                          redoStackRef.current.push({ type: 'overlay', page: editPage, overlay: ov }); setRedoCount(redoStackRef.current.length);
                          setOverlaysByPage((prev) => ({ ...prev, [editPage]: (prev[editPage] || []).filter((o) => o.id !== selectedOverlayId) }));
                          setSelectedOverlayId(null);
                          setStatus('Deleted the overlay.');
                        }}>Delete</button>
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <div className="font-bold">Tool settings</div>
                      {toolMode === 'add-text' && (<>
                        <input value={overlayText} onChange={(e) => setOverlayText(e.target.value)} placeholder="Text for Add text" className="input-field !py-1" />
                        <label className="flex items-center gap-1">Size <input type="number" min={6} max={72} value={overlaySize} onChange={(e) => setOverlaySize(Number(e.target.value))} className="input-field !w-16 !py-1" /></label>
                        <div className="flex items-center gap-2"><input type="color" value={overlayColor} onChange={(e) => setOverlayColor(e.target.value)} className="h-7 w-9 rounded border" title="Text colour" /><Swatches value={overlayColor} onPick={setOverlayColor} /></div>
                      </>)}
                      {['rect', 'ellipse', 'line', 'arrow', 'strike', 'underline', 'draw'].includes(toolMode) && (<>
                        <div className="flex items-center gap-2"><span className="opacity-70">Colour</span><input type="color" value={overlayColor} onChange={(e) => setOverlayColor(e.target.value)} className="h-7 w-9 rounded border" /><Swatches value={overlayColor} onPick={setOverlayColor} /></div>
                        {toolMode === 'draw' && <p className="opacity-60">Freehand pen — drag to draw a path.</p>}
                      </>)}
                      {toolMode === 'link' && (<>
                        <input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://example.com" className="input-field !py-1" />
                        <p className="opacity-60">Drag a rectangle — it becomes a clickable link.</p>
                      </>)}
                      {toolMode === 'image' && (<>
                        <input type="file" accept="image/png,image/jpeg" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="input-field !py-1" />
                        <p className="opacity-60">{imageFile ? `Ready: ${imageFile.name}` : 'Choose a PNG/JPG, then drag a box on the page.'}</p>
                      </>)}
                      {toolMode === 'stamp' && (<>
                        <input value={stampText} onChange={(e) => setStampText(e.target.value)} placeholder="Stamp text" className="input-field !py-1" />
                        <div className="flex items-center gap-2"><input type="color" value={overlayColor} onChange={(e) => setOverlayColor(e.target.value)} className="h-7 w-9 rounded border" /><Swatches value={overlayColor} onPick={setOverlayColor} /></div>
                      </>)}
                      {toolMode === 'signature' && (<>
                        <input value={sigStampName} onChange={(e) => setSigStampName(e.target.value)} placeholder="Type your name for the signature" className="input-field !py-1" />
                        <div className="flex items-center gap-2"><input type="color" value={overlayColor} onChange={(e) => setOverlayColor(e.target.value)} className="h-7 w-9 rounded border" /><Swatches value={overlayColor} onPick={setOverlayColor} /></div>
                      </>)}
                      {toolMode.startsWith('field-') && (<>
                        <input value={fieldName} onChange={(e) => setFieldName(e.target.value)} placeholder="Field name" className="input-field !py-1" />
                        {(toolMode === 'field-dropdown' || toolMode === 'field-radio') && <input value={fieldOptions} onChange={(e) => setFieldOptions(e.target.value)} placeholder="Options, comma separated" className="input-field !py-1" />}
                        <p className="opacity-60">Creates a real fillable AcroForm field on the page.</p>
                      </>)}
                      {toolMode === 'select' && <p className="opacity-60">Tip: drag any shape to place it exactly; click a text line to rewrite it.</p>}
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold">How to use</div>
                      <ol className="list-decimal ml-4 space-y-1 opacity-80">
                        <li>Click any text on the page to rewrite it.</li>
                        <li>Drag any text, image or shape to move it.</li>
                        <li>Pick a tool in the toolbar above to add text, shapes, images, links or a signature.</li>
                        <li>Pick Crop and drag a rectangle to crop the page; clear it from the Page panel.</li>
                        <li>Press Apply changes — a new PDF downloads with everything saved.</li>
                      </ol>
                    </div>
                    <div className="space-y-2">
                      <div className="font-bold">Find &amp; Replace</div>
                      <input value={findText} onChange={(e) => setFindText(e.target.value)} placeholder="Find in text" className="input-field !py-1" />
                      <input value={replaceText} onChange={(e) => setReplaceText(e.target.value)} placeholder="Replace with" className="input-field !py-1" />
                      <button type="button" className="btn-secondary !py-1 text-xs" onClick={() => {
                        const find = findText;
                        if (!find || !files[0]) { setStatus(find ? 'Upload a PDF first.' : 'Type something to find.'); return; }
                        const next = { ...editsRef.current };
                        let count = 0;
                        for (const pNum of Object.keys(linesByPageRef.current).map(Number)) {
                          for (const line of linesByPageRef.current[pNum] || []) {
                            if (!line.text.includes(find)) continue;
                            const replaced = line.text.split(find).join(replaceText);
                            if (replaced === line.text) continue;
                            count++;
                            next[pNum] = { ...(next[pNum] || {}), [line.id]: replaced };
                          }
                        }
                        if (!count) { setStatus(`No matches for "${find}" on the loaded pages. Visit a page first to load its text.`); return; }
                        editsRef.current = next;
                        setEditsByPage(next);
                        loadEditPage(files[0], editPage);
                        setStatus(`Find & Replace: replaced "${find}" in ${count} line(s). Apply to save.`);
                      }}>Replace all</button>
                      <p className="opacity-60">Searches pages you have visited. Case-sensitive.</p>
                    </div>
                  </div>
                );
              })()}
              </div>
              {/* Page panel — crop status, watermark / header-footer, document info. */}
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 space-y-3">
                <div className="font-bold">Page</div>
                {cropByPage[editPage] ? (
                  <div className="space-y-1">
                    {/* Derived from cropByPage, so clearing the crop clears this line too. */}
                    <p className="text-amber-700 dark:text-amber-300">Crop set on page {editPage} — Apply to bake it in.</p>
                    <button type="button" className="btn-secondary !py-1 text-xs" onClick={() => {
                      setCropByPage((prev) => { const n = { ...prev }; delete n[editPage]; return n; });
                      setStatus('Crop cleared.');
                    }}>Clear crop</button>
                  </div>
                ) : (
                  <p className="opacity-60">No crop on this page — pick the Crop tool and drag a rectangle.</p>
                )}
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={pageWmOn} onChange={(e) => setPageWmOn(e.target.checked)} />
                  <span className="font-medium">Watermark every page</span>
                </label>
                {pageWmOn && (<>
                  <input value={wmText} onChange={(e) => setWmText(e.target.value)} placeholder="Watermark text" className="input-field !py-1" />
                  <div className="flex gap-2">
                    <label className="flex items-center gap-1">Opacity <input type="number" step={0.05} min={0.05} max={1} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="input-field !w-20 !py-1" /></label>
                    <label className="flex items-center gap-1">Angle <input type="number" value={wmAngle} onChange={(e) => setWmAngle(Number(e.target.value))} className="input-field !w-20 !py-1" /></label>
                  </div>
                </>)}
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={pageHfOn} onChange={(e) => setPageHfOn(e.target.checked)} />
                  <span className="font-medium">Header / footer</span>
                </label>
                {pageHfOn && (<>
                  <input value={headerCenter} onChange={(e) => setHeaderCenter(e.target.value)} placeholder="Header center (supports {page}, {total}, {date})" className="input-field !py-1" />
                  <input value={footerCenter} onChange={(e) => setFooterCenter(e.target.value)} placeholder="Footer center (e.g. Page {page} of {total})" className="input-field !py-1" />
                </>)}
                <div className="space-y-2">
                  <div className="font-bold">Document info</div>
                  <input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="Title" className="input-field !py-1" />
                  <input value={metaAuthor} onChange={(e) => setMetaAuthor(e.target.value)} placeholder="Author" className="input-field !py-1" />
                  <input value={metaSubject} onChange={(e) => setMetaSubject(e.target.value)} placeholder="Subject" className="input-field !py-1" />
                  <input value={metaKeywords} onChange={(e) => setMetaKeywords(e.target.value)} placeholder="Keywords (comma separated)" className="input-field !py-1" />
                  <p className="opacity-60">Filled from the file when it loads; Apply writes them back.</p>
                </div>
              </div>
              <button type="button" disabled={!files.length || busy} onClick={run} className="btn-primary w-full !py-2 text-sm">{busy ? 'Applying…' : 'Apply changes'}</button>
              <p className="opacity-60 text-center">{totalEdits ? `${totalEdits} edit(s) kept across pages — Apply downloads a new PDF with everything saved.` : 'Add something to the page to enable the download.'}</p>
            </aside>
          </div>
        </div>
      )}

      {slug === 'redact-pdf' && (
        <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-5">
            <label>Page <input type="number" min={1} value={redPage} onChange={(e) => setRedPage(Number(e.target.value))} className="input-field" /></label>
            <label>X % <input type="number" min={0} max={100} value={redX} onChange={(e) => setRedX(Number(e.target.value))} className="input-field" /></label>
            <label>Y % <input type="number" min={0} max={100} value={redY} onChange={(e) => setRedY(Number(e.target.value))} className="input-field" /></label>
            <label>Width % <input type="number" min={1} max={100} value={redW} onChange={(e) => setRedW(Number(e.target.value))} className="input-field" /></label>
            <label>Height % <input type="number" min={1} max={100} value={redH} onChange={(e) => setRedH(Number(e.target.value))} className="input-field" /></label>
          </div>
          <div className="flex flex-wrap gap-2">
            <input value={redSearch} onChange={(e) => {
              setRedSearch(e.target.value); ++redSearchRequest.current; setRedMatches([]); setStatus(''); setError('');
            }} placeholder="Search text to redact (e.g. a name, email, SECRET-12345)" className="input-field flex-1 min-w-52" />
            <button type="button" className="btn-secondary" onClick={findRedact}>Find Text</button>
            {redMatches.length > 0 && (
              <button type="button" className="btn-primary" disabled={busy} onClick={redactAllMatches}>Redact all {redMatches.length} match(es)</button>
            )}
          </div>
          <p className="opacity-70">Search covers matching runs of selectable text, not scanned images or text split across runs. Review the boxes and the saved pages. Redacted pages become images and lose their text and links; this does not check the rest of the document for sensitive content.</p>
          {redMatches.length > 0 && (
            <div className="space-y-1 max-h-40 overflow-auto">
              {redMatches.map((m, i) => (
                <button key={i} type="button" onClick={() => { setRedPage(m.page); setRedX(Math.round(m.xPct)); setRedY(Math.round(m.yPct)); setRedW(Math.round(m.wPct)); setRedH(Math.round(m.hPct)); setStatus(`Redaction box loaded: page ${m.page}, "${m.text}".`); }} className="block w-full text-left rounded-lg border px-2.5 py-1.5 hover:border-red-400">
                  p{m.page} — "{m.text}"
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {slug === 'fill-pdf-form' && formFields.length > 0 && (
        <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs">
          {formFields.map((f, idx) => {
            const change = (value: string) => setFormFields(arr => arr.map((x, i) => i === idx ? { ...x, value } : x));
            if (f.type === 'unsupported') return <p key={f.name}><span className="font-mono">{f.name}</span>: unsupported field, left unchanged.</p>;
            return (
              <label key={f.name} className="block space-y-1">
                <span className="font-mono">{f.name}{f.type === 'checkbox' ? ' (checkbox)' : ''}</span>
                {f.type === 'checkbox' ? (
                  <input type="checkbox" checked={f.value === 'true'} disabled={f.readOnly} onChange={e => change(String(e.target.checked))} />
                ) : f.type === 'choice' ? (
                  <select value={f.value} disabled={f.readOnly} onChange={e => change(e.target.value)} className="input-field">
                    <option value="">No selection</option>
                    {(f.options ?? []).map((value, i) => <option key={i} value={value}>{value}</option>)}
                    {f.value && !f.options?.includes(f.value) && <option value={f.value}>{f.value}</option>}
                  </select>
                ) : f.multiline ? (
                  <textarea value={f.value} readOnly={f.readOnly} maxLength={f.maxLength} onChange={e => change(e.target.value)} className="input-field" />
                ) : (
                  <input value={f.value} readOnly={f.readOnly} maxLength={f.maxLength} onChange={e => change(e.target.value)} className="input-field" />
                )}
              </label>
            );
          })}
          <label className="flex items-center gap-2 pt-2"><input type="checkbox" disabled={formFields.some(field => field.type === 'unsupported')} checked={lockForm} onChange={(e) => setLockForm(e.target.checked)} /> Lock &amp; flatten filled fields</label>
          {formFields.some(field => field.type === 'unsupported') && <p>Flattening is unavailable because this form contains unsupported fields.</p>}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {slug !== 'pdf-editor' && (<button type="button" disabled={!files.length || busy || (slug === 'fill-pdf-form' && (loadedForm !== files[0] || !formFields.length))} onClick={run} className="btn-primary">
          {busy ? 'Processing...' : `Apply ${tool.name}`}
        </button>)}
        {status && <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{status}</span>}
        {status && dl && (
          <button type="button" className="btn-primary" onClick={() => downloadBlob(dl.blob, dl.name)}>
            Download {dl.name}
          </button>
        )}
        {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
      </div>

      {slug === 'sign-pdf' && signedSigReport && (
        <div className={`rounded-xl border p-4 text-xs ${signedSigReport.hasCryptographicSignature && signedSigReport.signatures.every((s) => s.integrityValid === true) ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30' : 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'}`}>
          <div className="font-bold text-sm">
            {signedSigReport.hasCryptographicSignature && signedSigReport.signatures.every((s) => s.integrityValid === true)
              ? `✅ Signed — verified automatically: ${signedSigReport.signatures.length} cryptographic signature(s), integrity intact`
              : signedSigReport.hasCryptographicSignature
                ? '⚠️ Signed, but not all signatures verify — see below'
                : signedWasCrypto
                  ? '❌ No cryptographic signature found in the signed file — something went wrong'
                  : '✅ Visual signature stamped — this is a visible stamp, not a cryptographic signature'}
          </div>
          <p className="mt-1 text-neutral-700 dark:text-neutral-300">{signedSigReport.summary}</p>
          {signedSigReport.signatures.map((s) => (
            <div key={s.index} className="mt-2 flex items-start gap-2">
              <span>{s.integrityValid === true ? '✅' : s.integrityValid === false ? '❌' : '❓'}</span>
              <span><strong>{s.name}</strong> — {s.reason} · {s.integrityDetail}</span>
            </div>
          ))}
        </div>
      )}

      {slug === 'sign-pdf' && signingIdentity && (
        <div className="rounded-xl border border-sky-300 bg-sky-50/70 dark:border-sky-800 dark:bg-sky-950/30 p-4 text-xs">
          <div className="font-bold text-sky-900 dark:text-sky-200">Why does Adobe show "?" on my signature?</div>
          <p className="mt-1 text-neutral-700 dark:text-neutral-300">
            Adobe only ticks signatures from certificates it trusts. This site signs with <strong>your own certificate</strong> (created once in this browser, CN "{signingIdentity.commonName}") — Adobe doesn't know it yet, so it shows "?" (validity unknown). The signature itself is cryptographically intact — see the verification above.
          </p>
          <p className="mt-1 text-neutral-700 dark:text-neutral-300">
            To get the green tick in Adobe: download the certificate below, then in Acrobat go to Preferences → Signatures → Identities &amp; Trusted Certificates → Import, pick the .cer file, and trust it for certified documents. Every file you sign from this browser will tick green after that — or sign with your DSC .p12 instead, which Adobe already trusts.
          </p>
          <button
            type="button"
            className="btn-secondary mt-2 !py-1.5 text-xs"
            onClick={() => saveBytes(storedIdentityCertDer(signingIdentity), 'zeropdf-signing-certificate.cer')}
          >
            Download my signing certificate (.cer)
          </button>
        </div>
      )}

      {busy && <LoadingState status={status || 'Processing…'} variant="document" />}
    </div>
  );
}
