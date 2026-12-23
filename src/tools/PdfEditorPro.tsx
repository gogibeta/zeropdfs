import { useEffect, useRef, useState } from 'preact/hooks';
import { loadPdfJs } from '../lib/pdfEngine';
import { downloadBlob, formatBytes, stripExt } from '../lib/sanitize';
import type { TextLine } from '../lib/pdfTextEdit';
import {
  type AnnotateSubTool,
  type DocumentSession,
  type EditorElement,
  type EditorToolMode,
  type FontFamilyChoice,
  type FormFieldSubTool,
  type SavedDraftInfo,
  type ShapeSubTool,
  type TextEditSafetyMode,
  addBatesNumbers,
  addPageNumbersOrHeaders,
  addWatermark,
  applyEditorOperations,
  clearDraftFromStorage,
  createBlankPdf,
  createSession,
  exportPdfToDocx,
  exportPdfToImagesZip,
  exportPdfToPptx,
  exportPdfToText,
  extractPageTextLines,
  flattenPdf,
  invertPdfColors,
  loadDraftFromStorage,
  mergeAdditionalPdf,
  pageDelete,
  pageDuplicate,
  pageInsertBlank,
  pageMove,
  pageRotate,
  protectPdfWithPassword,
  pushSessionSnapshot,
  redoSession,
  repairPdf,
  runOcrAddTextLayer,
  saveDraftToStorage,
  undoSession,
  updatePdfMetadata,
} from '../lib/pdfEditorSession';

// Consistent 1.75px stroke SVG icon set (zero emojis)
function Icon({ name, className = 'w-4 h-4' }: { name: string; className?: string }) {
  const p = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.85',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };
  switch (name) {
    case 'text':
      return <svg {...p}><path d="M4 7V4h16v3"/><path d="M12 4v16"/><path d="M9 20h6"/></svg>;
    case 'link':
      return <svg {...p}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>;
    case 'form':
      return <svg {...p}><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10"/><path d="M7 14h6"/></svg>;
    case 'image':
      return <svg {...p}><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-6 6-2-2-5 5"/></svg>;
    case 'sign':
      return <svg {...p}><path d="M3 19h18"/><path d="M4 15c2-6 5-9 7-6s-1 7 2 5 4-4 6-2"/></svg>;
    case 'whiteout':
      return <svg {...p}><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>;
    case 'annotate':
      return <svg {...p}><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>;
    case 'shape':
      return <svg {...p}><rect x="3" y="3" width="9" height="9" rx="1.5"/><circle cx="16.5" cy="16.5" r="4.5"/></svg>;
    case 'redact':
      return <svg {...p}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h10"/><path d="M7 14h7"/></svg>;
    case 'select':
      return <svg {...p}><path d="m4 4 7.07 17 2.51-7.39L21 11.07z"/></svg>;
    case 'more':
      return <svg {...p}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>;
    case 'pages':
      return <svg {...p}><rect x="4" y="4" width="12" height="16" rx="2"/><path d="M16 8h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-2"/></svg>;
    case 'open':
      return <svg {...p}><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>;
    case 'undo':
      return <svg {...p}><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>;
    case 'redo':
      return <svg {...p}><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/></svg>;
    case 'download':
      return <svg {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
    case 'upload':
      return <svg {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
    case 'sliders':
      return <svg {...p}><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/></svg>;
    case 'close':
      return <svg {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
    case 'trash':
      return <svg {...p}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
    case 'rotate':
      return <svg {...p}><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>;
    case 'copy':
      return <svg {...p}><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>;
    case 'up':
      return <svg {...p}><polyline points="18 15 12 9 6 15"/></svg>;
    case 'down':
      return <svg {...p}><polyline points="6 9 12 15 18 9"/></svg>;
    case 'left':
      return <svg {...p}><polyline points="15 18 9 12 15 6"/></svg>;
    case 'right':
      return <svg {...p}><polyline points="9 18 15 12 9 6"/></svg>;
    case 'minus':
      return <svg {...p}><line x1="5" y1="12" x2="19" y2="12"/></svg>;
    case 'plus':
      return <svg {...p}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
    case 'fit':
      return <svg {...p}><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>;
    case 'note':
      return <svg {...p}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
    case 'shield':
      return <svg {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
    default:
      return null;
  }
}

const TOOL_BUTTONS: Array<{ id: EditorToolMode; label: string; icon: string; title: string }> = [
  { id: 'text', label: 'Text', icon: 'text', title: 'Edit existing text or add new text' },
  { id: 'sign', label: 'Sign', icon: 'sign', title: 'Draw, type, or upload signature' },
  { id: 'form', label: 'Forms', icon: 'form', title: 'Add fillable form fields' },
  { id: 'link', label: 'Links', icon: 'link', title: 'Add clickable web links' },
  { id: 'image', label: 'Images', icon: 'image', title: 'Insert images or logos' },
  { id: 'whiteout', label: 'Whiteout', icon: 'whiteout', title: 'Cover areas visually' },
  { id: 'annotate', label: 'Annotate', icon: 'annotate', title: 'Highlight, underline, draw, or add notes' },
  { id: 'shape', label: 'Shapes', icon: 'shape', title: 'Draw rectangles, ellipses, lines, or arrows' },
  { id: 'redact', label: 'Redact', icon: 'redact', title: 'Permanently remove sensitive text and pixels' },
  { id: 'select', label: 'Select', icon: 'select', title: 'Select, move, or resize placed items' },
];

type MoreDrawerTab = 'watermark' | 'headers' | 'security' | 'metadata' | 'ocr' | 'export';

function uid(prefix = 'el'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function sampleLineColors(
  canvas: HTMLCanvasElement | null,
  line: TextLine,
  pageSize: { w: number; h: number }
): { bgColor: string; textColor: string } {
  if (!canvas || !canvas.width || !canvas.height) {
    return { bgColor: '#ffffff', textColor: '#111827' };
  }
  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { bgColor: '#ffffff', textColor: '#111827' };
    const sx = canvas.width / Math.max(1, pageSize.w);
    const sy = canvas.height / Math.max(1, pageSize.h);
    const topY = Math.max(0, pageSize.h - (line.y + line.h));
    const rx = Math.max(0, Math.floor(line.x * sx));
    const ry = Math.max(0, Math.floor((topY + 1) * sy));
    const rw = Math.min(canvas.width - rx, Math.max(4, Math.ceil(line.w * sx)));
    const rh = Math.min(canvas.height - ry, Math.max(4, Math.ceil(Math.max(4, line.h - 2) * sy)));
    const data = ctx.getImageData(rx, ry, rw, rh).data;

    // Find dominant interior background color via 16-level quantized histogram (never bleeds into neighboring banners!)
    const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
    const totalPx = rw * rh;
    const hStep = Math.max(1, Math.floor(totalPx / 800));
    for (let p = 0; p < totalPx; p += hStep) {
      const i = p * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const key = `${r >> 4},${g >> 4},${b >> 4}`;
      const cur = buckets.get(key);
      if (cur) {
        cur.count++; cur.r += r; cur.g += g; cur.b += b;
      } else {
        buckets.set(key, { count: 1, r, g, b });
      }
    }
    let topBucket = { count: 0, r: 255, g: 255, b: 255 };
    for (const b of buckets.values()) {
      if (b.count > topBucket.count) topBucket = b;
    }
    const bgR = topBucket.count ? Math.round(topBucket.r / topBucket.count) : 255;
    const bgG = topBucket.count ? Math.round(topBucket.g / topBucket.count) : 255;
    const bgB = topBucket.count ? Math.round(topBucket.b / topBucket.count) : 255;
    const bgColor = rgbToHex(bgR, bgG, bgB);

    // Find dominant contrasting ink bucket inside the inner vertical core (avoids top/bottom border bleed)
    let inkR = bgR * 0.299 + bgG * 0.587 + bgB * 0.114 > 128 ? 17 : 255;
    let inkG = bgR * 0.299 + bgG * 0.587 + bgB * 0.114 > 128 ? 24 : 255;
    let inkB = bgR * 0.299 + bgG * 0.587 + bgB * 0.114 > 128 ? 39 : 255;
    const inkBuckets = new Map<string, { count: number; r: number; g: number; b: number }>();
    const yStart = Math.floor(rh * 0.2);
    const yEnd = Math.max(yStart + 1, Math.ceil(rh * 0.8));
    const xStep = Math.max(1, Math.floor(rw / 120));
    for (let y = yStart; y < yEnd; y++) {
      for (let x = 0; x < rw; x += xStep) {
        const i = (y * rw + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const d = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
        if (d > 110) {
          const key = `${r >> 5},${g >> 5},${b >> 5}`;
          const cur = inkBuckets.get(key);
          if (cur) { cur.count++; cur.r += r; cur.g += g; cur.b += b; }
          else inkBuckets.set(key, { count: 1, r, g, b });
        }
      }
    }
    let bestInk = { count: 0, r: inkR, g: inkG, b: inkB };
    for (const ib of inkBuckets.values()) {
      if (ib.count > bestInk.count) bestInk = ib;
    }
    if (bestInk.count >= 3) {
      inkR = Math.round(bestInk.r / bestInk.count);
      inkG = Math.round(bestInk.g / bestInk.count);
      inkB = Math.round(bestInk.b / bestInk.count);
    }
    if (inkR < 55 && inkG < 55 && inkB < 55) { inkR = 0; inkG = 0; inkB = 0; }
    else if (inkR > 225 && inkG > 225 && inkB > 225) { inkR = 255; inkG = 255; inkB = 255; }
    return { bgColor, textColor: rgbToHex(inkR, inkG, inkB) };
  } catch {
    return { bgColor: '#ffffff', textColor: '#111827' };
  }
}

export default function PdfEditorPro() {
  const [session, setSession] = useState<DocumentSession | null>(null);
  const [savedDraft, setSavedDraft] = useState<SavedDraftInfo | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [activePage, setActivePage] = useState(0);
  const [pageSize, setPageSize] = useState<{ w: number; h: number }>({ w: 595, h: 842 });
  const [zoom, setZoom] = useState(1);
  const [autoFitDone, setAutoFitDone] = useState(false);

  // Responsive panels: sidebar closed by default on <1024px, open on desktop
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [showSidebar, setShowSidebar] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [mobileOptionsOpen, setMobileOptionsOpen] = useState(false);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [detectedLines, setDetectedLines] = useState<DetectedTextLine[]>([]);
  const [detectingText, setDetectingText] = useState(false);
  const lastHitRef = useRef<{ id: string; ts: number }>({ id: '', ts: 0 });
  const lastOverlayActionRef = useRef<number>(0);

  // Active tool & formatting state
  const [tool, setTool] = useState<EditorToolMode>('text');
  const [textSafetyMode, setTextSafetyMode] = useState<TextEditSafetyMode>('permanent');
  const [fontFamily, setFontFamily] = useState<FontFamilyChoice>('sans');
  const [fontSize, setFontSize] = useState(14);
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);
  const [textColor, setTextColor] = useState('#111827');
  const [textBg, setTextBg] = useState<'transparent' | '#ffffff'>('transparent');

  const [linkUrl, setLinkUrl] = useState('https://');
  const [formSub, setFormSub] = useState<FormFieldSubTool>('text');
  const [formFieldName, setFormFieldName] = useState('Field');
  const [whiteoutColor, setWhiteoutColor] = useState('#ffffff');

  const [annotateSub, setAnnotateSub] = useState<AnnotateSubTool>('highlight');
  const [annotateColor, setAnnotateColor] = useState('#fde047');
  const [annotateOpacity, setAnnotateOpacity] = useState(0.4);
  const [noteDefaultText, setNoteDefaultText] = useState('Review note');

  const [shapeSub, setShapeSub] = useState<ShapeSubTool>('rect');
  const [shapeStroke, setShapeStroke] = useState('#2563eb');
  const [shapeFill, setShapeFill] = useState('none');
  const [shapeWidth, setShapeWidth] = useState(2);
  const [shapeOpacity, setShapeOpacity] = useState(1);

  // Pending elements (uncommitted overlays)
  const [elements, setElements] = useState<EditorElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);

  // Signature modal
  const [signModalOpen, setSignModalOpen] = useState(false);
  const [signTab, setSignTab] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedSig, setTypedSig] = useState('');
  const [savedSigUrl, setSavedSigUrl] = useState<string | null>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigDrawingRef = useRef(false);

  // More tools drawer/sheet
  const [moreOpen, setMoreOpen] = useState(false);
  const [moreTab, setMoreTab] = useState<MoreDrawerTab>('watermark');
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmOpacity, setWmOpacity] = useState(0.22);
  const [wmAngle, setWmAngle] = useState(-35);
  const [hfText, setHfText] = useState('Page {n} of {total}');
  const [hfPos, setHfPos] = useState<'bottom-center' | 'bottom-right' | 'top-right' | 'top-center'>('bottom-center');
  const [batesPrefix, setBatesPrefix] = useState('DOC-');
  const [batesStart, setBatesStart] = useState(1);
  const [protectUserPw, setProtectUserPw] = useState('');
  const [protectOwnerPw, setProtectOwnerPw] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaAuthor, setMetaAuthor] = useState('');
  const [metaSubject, setMetaSubject] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');
  const [ocrLang, setOcrLang] = useState('eng');
  const [ocrResultText, setOcrResultText] = useState('');

  // Status, busy & toast
  const [busyMsg, setBusyMsg] = useState('');
  const [toast, setToast] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [autosaveLabel, setAutosaveLabel] = useState('');
  const [dragOver, setDragOver] = useState(false);

  // Refs
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const mergeInputRef = useRef<HTMLInputElement | null>(null);
  const pdfDocRef = useRef<any>(null);
  const renderTaskRef = useRef<any>(null);

  const [draftBox, setDraftBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [draftPoints, setDraftPoints] = useState<Array<{ x: number; y: number }>>([]);
  const pointerStateRef = useRef<{
    mode: 'create' | 'move' | 'resize' | 'draw' | null;
    startX: number;
    startY: number;
    elId?: string;
    origX?: number;
    origY?: number;
    origW?: number;
    origH?: number;
  }>({ mode: null, startX: 0, startY: 0 });

  const showToast = (text: string, kind: 'ok' | 'err' | 'info' = 'ok') => setToast({ kind, text });

  // Track responsive breakpoint cleanly
  useEffect(() => {
    const onResize = () => {
      const desk = window.innerWidth >= 1024;
      setIsDesktop((prev) => {
        if (prev !== desk) setShowSidebar(desk);
        return desk;
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Compute fit-to-width zoom cleanly for any screen (320px phone -> 4K monitor)
  const fitPageToViewport = (pw = pageSize.w) => {
    const vpEl = viewportRef.current;
    const availW = vpEl ? vpEl.clientWidth - (window.innerWidth < 640 ? 20 : 48) : window.innerWidth - 32;
    const maxTarget = window.innerWidth >= 1024 ? Math.min(availW, 820) : availW;
    const fitted = Math.max(0.45, Math.min(1.6, Number((maxTarget / Math.max(1, pw)).toFixed(2))));
    setZoom(fitted);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    document.getElementById('pdf-editor-pro-skeleton')?.remove();
    loadDraftFromStorage().then((d) => {
      if (d) setSavedDraft(d);
    });
  }, []);

  useEffect(() => {
    if (!session || !session.dirty) return;
    const timer = setTimeout(() => {
      saveDraftToStorage(session.fileName, session.current).then(() => {
        setAutosaveLabel(`Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      });
    }, 3000);
    return () => clearTimeout(timer);
  }, [session?.version]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !inInput) {
        e.preventDefault();
        setSession((s) => (s ? (e.shiftKey ? redoSession(s) : undoSession(s)) : s));
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !inInput) {
        e.preventDefault();
        setSession((s) => (s ? redoSession(s) : s));
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && !inInput) {
        e.preventDefault();
        setElements((arr) => arr.filter((x) => x.id !== selectedId));
        setSelectedId(null);
      } else if (e.key === 'Escape') {
        setSelectedId(null);
        setEditingTextId(null);
        setMoreOpen(false);
        setMobileOptionsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId]);

  // Load PDF document when session bytes change
  useEffect(() => {
    let cancelled = false;
    if (!session) {
      setNumPages(0);
      setThumbs({});
      setDetectedLines([]);
      setAutoFitDone(false);
      return;
    }

    (async () => {
      try {
        if (pdfDocRef.current) {
          try { pdfDocRef.current.destroy?.(); } catch {}
          pdfDocRef.current = null;
        }
        const pdf = await loadPdfJs(session.current);
        if (cancelled) {
          try { pdf.destroy?.(); } catch {}
          return;
        }
        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);
        setActivePage((p) => Math.min(p, Math.max(0, pdf.numPages - 1)));
        setThumbs({});

        const limit = Math.min(pdf.numPages, 24);
        for (let i = 0; i < limit; i++) {
          if (cancelled) break;
          const pg = await pdf.getPage(i + 1);
          const vp1 = pg.getViewport({ scale: 1 });
          const sc = 110 / Math.max(1, vp1.width);
          const vp = pg.getViewport({ scale: sc });
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.floor(vp.width));
          c.height = Math.max(1, Math.floor(vp.height));
          const ctx = c.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
          await pg.render({ canvasContext: ctx, viewport: vp }).promise;
          if (cancelled) break;
          setThumbs((prev) => ({ ...prev, [i]: c.toDataURL('image/jpeg', 0.78) }));
        }
      } catch (err: any) {
        if (!cancelled) showToast(err?.message || 'Could not open this PDF.', 'err');
      }
    })();

    return () => { cancelled = true; };
  }, [session?.version]);

  // Extract clickable PDF text lines independently of zoom/canvas rendering
  useEffect(() => {
    let cancelled = false;
    if (!session || numPages === 0) {
      setDetectedLines([]);
      setDetectingText(false);
      return;
    }
    setDetectingText(true);
    (async () => {
      try {
        const extracted = await extractPageTextLines(session.current, activePage);
        if (!cancelled) setDetectedLines(extracted.lines);
      } catch (err) {
        console.warn('Text line extraction failed:', err);
      } finally {
        if (!cancelled) setDetectingText(false);
      }
    })();
    return () => { cancelled = true; };
  }, [session?.version, numPages, activePage]);

  // Render active page + auto-fit on initial open (cancels any in-flight pdf.js render task cleanly)
  useEffect(() => {
    let cancelled = false;
    if (!session || numPages === 0) return;

    (async () => {
      try {
        const pdf = pdfDocRef.current || (await loadPdfJs(session.current));
        if (cancelled) return;
        const page = await pdf.getPage(activePage + 1);
        if (cancelled) return;
        const vp1 = page.getViewport({ scale: 1 });
        setPageSize({ w: vp1.width, h: vp1.height });

        if (!autoFitDone) {
          setAutoFitDone(true);
          const vpEl = viewportRef.current;
          const availW = vpEl ? vpEl.clientWidth - (window.innerWidth < 640 ? 20 : 48) : window.innerWidth - 32;
          const maxTarget = window.innerWidth >= 1024 ? Math.min(availW, 820) : availW;
          const fitted = Math.max(0.45, Math.min(1.6, Number((maxTarget / Math.max(1, vp1.width)).toFixed(2))));
          if (Math.abs(fitted - zoom) > 0.01) {
            setZoom(fitted);
            return;
          }
        }

        if (renderTaskRef.current) {
          try { renderTaskRef.current.cancel(); } catch {}
          try { await renderTaskRef.current.promise; } catch {}
          renderTaskRef.current = null;
        }
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const vp = page.getViewport({ scale: zoom * dpr });
        const canvas = canvasRef.current;
        if (canvas) {
          const cssW = Math.round(vp1.width * zoom);
          const cssH = Math.round(vp1.height * zoom);
          canvas.width = Math.max(1, Math.floor(vp.width));
          canvas.height = Math.max(1, Math.floor(vp.height));
          canvas.style.width = `${cssW}px`;
          canvas.style.height = `${cssH}px`;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            const task = page.render({ canvasContext: ctx, viewport: vp });
            renderTaskRef.current = task;
            await task.promise;
            if (renderTaskRef.current === task) renderTaskRef.current = null;
          }
        }
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.warn('Page render error:', err);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try { renderTaskRef.current.cancel(); } catch {}
      }
    };
  }, [session?.version, numPages, activePage, zoom, autoFitDone]);

  // File opening
  const openFile = async (file: File) => {
    setBusyMsg('Opening PDF…');
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      setSession(createSession(file.name, bytes));
      setElements([]);
      setDetectedLines([]);
      setSelectedId(null);
      setEditingTextId(null);
      setActivePage(0);
      setAutoFitDone(false);
      setAutosaveLabel('');
      showToast(`Opened ${file.name}`);
    } catch (e: any) {
      showToast(e?.message || 'Failed to read PDF file.', 'err');
    } finally {
      setBusyMsg('');
    }
  };

  const handleStartBlank = async (size: 'a4' | 'letter' = 'a4') => {
    setBusyMsg('Creating blank document…');
    try {
      const bytes = await createBlankPdf(size);
      setSession(createSession(`blank-${size}.pdf`, bytes));
      setElements([]);
      setSelectedId(null);
      setActivePage(0);
      setAutoFitDone(false);
      setTool('text');
      showToast('Started a blank PDF');
    } finally {
      setBusyMsg('');
    }
  };

  const handleResumeDraft = () => {
    if (!savedDraft) return;
    setSession(createSession(savedDraft.fileName, savedDraft.bytes));
    setElements([]);
    setActivePage(0);
    setAutoFitDone(false);
    setSavedDraft(null);
    showToast(`Resumed ${savedDraft.fileName}`, 'info');
  };

  const commitPendingEdits = async (downloadAfter = false) => {
    if (!session) return;
    setBusyMsg(elements.length > 0 ? `Applying ${elements.length} change(s)…` : 'Preparing download…');
    try {
      let nextBytes = session.current;
      if (elements.length > 0) {
        const res = await applyEditorOperations(session.current, elements);
        nextBytes = res.bytes;
        const label = `Applied ${elements.length} edit${elements.length === 1 ? '' : 's'}`;
        setSession((s) => (s ? pushSessionSnapshot(s, 'apply-edits', label, nextBytes) : s));
        setElements([]);
        setSelectedId(null);
        setEditingTextId(null);
        const extra = res.removedCount > 0 ? ` (${res.removedCount} text run(s) permanently replaced)` : '';
        showToast(`Changes applied${extra}.`);
      }
      if (downloadAfter) {
        downloadBlob(new Blob([nextBytes], { type: 'application/pdf' }), `${stripExt(session.fileName)}-edited.pdf`);
      }
    } catch (e: any) {
      showToast(e?.message || 'Could not apply changes.', 'err');
    } finally {
      setBusyMsg('');
    }
  };

  const toPageCoords = (clientX: number, clientY: number) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(pageSize.w, (clientX - rect.left) / zoom)),
      y: Math.max(0, Math.min(pageSize.h, (clientY - rect.top) / zoom)),
    };
  };

  const onOverlayPointerDown = (e: PointerEvent) => {
    if (e.target !== overlayRef.current) return;
    setSelectedId(null);
    setEditingTextId(null);
    const pt = toPageCoords(e.clientX, e.clientY);

    if (tool === 'text') {
      e.preventDefault();
      lastOverlayActionRef.current = Date.now();
      const id = uid('txt');
      // Ensure new text on light paper is never accidentally invisible white
      const safeNewColor = textColor.toLowerCase() === '#ffffff' && (textBg === 'transparent' || textBg.toLowerCase() === '#ffffff') ? '#111827' : textColor;
      setElements((arr) => [
        ...arr,
        {
          kind: 'text',
          id,
          pageIndex: activePage,
          x: pt.x,
          y: pt.y,
          w: Math.min(180, pageSize.w - pt.x),
          h: Math.max(24, fontSize * 1.5),
          text: 'Type text here',
          fontSize,
          fontFamily,
          bold,
          italic,
          color: safeNewColor,
          bgColor: textBg,
          safetyMode: textSafetyMode,
        },
      ]);
      setSelectedId(id);
      setEditingTextId(id);
      return;
    }

    if (tool === 'sign') {
      if (!savedSigUrl) {
        setSignModalOpen(true);
        return;
      }
      const id = uid('sig');
      setElements((arr) => [
        ...arr,
        {
          kind: 'sign',
          id,
          pageIndex: activePage,
          x: Math.max(0, pt.x - 75),
          y: Math.max(0, pt.y - 25),
          w: 150,
          h: 52,
          dataUrl: savedSigUrl,
        },
      ]);
      setSelectedId(id);
      return;
    }

    if (tool === 'image') {
      imgInputRef.current?.click();
      return;
    }

    if (tool === 'annotate' && annotateSub === 'note') {
      const id = uid('note');
      setElements((arr) => [
        ...arr,
        {
          kind: 'annotate',
          id,
          pageIndex: activePage,
          x: pt.x,
          y: pt.y,
          w: 26,
          h: 26,
          subTool: 'note',
          color: '#fef08a',
          opacity: 1,
          noteText: noteDefaultText || 'Note',
        },
      ]);
      setSelectedId(id);
      return;
    }

    if (tool === 'annotate' && annotateSub === 'draw') {
      pointerStateRef.current = { mode: 'draw', startX: pt.x, startY: pt.y };
      setDraftPoints([pt]);
      return;
    }

    if (['link', 'form', 'whiteout', 'annotate', 'shape', 'redact'].includes(tool)) {
      pointerStateRef.current = { mode: 'create', startX: pt.x, startY: pt.y };
      setDraftBox({ x: pt.x, y: pt.y, w: 2, h: 2 });
    }
  };

  const onOverlayPointerMove = (e: PointerEvent) => {
    const st = pointerStateRef.current;
    if (!st.mode) return;
    const pt = toPageCoords(e.clientX, e.clientY);

    if (st.mode === 'create') {
      setDraftBox({
        x: Math.min(st.startX, pt.x),
        y: Math.min(st.startY, pt.y),
        w: Math.max(6, Math.abs(pt.x - st.startX)),
        h: Math.max(6, Math.abs(pt.y - st.startY)),
      });
    } else if (st.mode === 'draw') {
      setDraftPoints((pts) => [...pts, pt]);
    } else if (st.mode === 'move' && st.elId) {
      const dx = pt.x - st.startX;
      const dy = pt.y - st.startY;
      setElements((arr) =>
        arr.map((el) =>
          el.id === st.elId
            ? {
                ...el,
                x: Math.max(0, Math.min(pageSize.w - 10, (st.origX || 0) + dx)),
                y: Math.max(0, Math.min(pageSize.h - 10, (st.origY || 0) + dy)),
              }
            : el
        )
      );
    } else if (st.mode === 'resize' && st.elId) {
      const dx = pt.x - st.startX;
      const dy = pt.y - st.startY;
      setElements((arr) =>
        arr.map((el) =>
          el.id === st.elId
            ? { ...el, w: Math.max(18, (st.origW || 40) + dx), h: Math.max(16, (st.origH || 20) + dy) }
            : el
        )
      );
    }
  };

  const onOverlayPointerUp = () => {
    const st = pointerStateRef.current;
    if (!st.mode) return;

    if (st.mode === 'draw' && draftPoints.length > 1) {
      const xs = draftPoints.map((p) => p.x);
      const ys = draftPoints.map((p) => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const id = uid('draw');
      setElements((arr) => [
        ...arr,
        {
          kind: 'annotate',
          id,
          pageIndex: activePage,
          x: minX,
          y: minY,
          w: Math.max(10, Math.max(...xs) - minX),
          h: Math.max(10, Math.max(...ys) - minY),
          subTool: 'draw',
          color: annotateColor,
          opacity: 0.95,
          points: draftPoints,
        },
      ]);
      setSelectedId(id);
    } else if (st.mode === 'create') {
      lastOverlayActionRef.current = Date.now();
      // Support both drag-to-draw AND single click-to-place with a sensible default size
      const isClickOnly = !draftBox || (draftBox.w <= 8 && draftBox.h <= 8);
      const defW = tool === 'shape' ? 110 : tool === 'form' && formSub === 'checkbox' ? 20 : 130;
      const defH = tool === 'shape' ? (shapeSub === 'line' || shapeSub === 'arrow' ? 2 : 70) : tool === 'form' && formSub === 'checkbox' ? 20 : 26;
      const box = isClickOnly
        ? {
            x: Math.max(0, Math.min(pageSize.w - defW, st.startX - defW / 2)),
            y: Math.max(0, Math.min(pageSize.h - defH, st.startY - defH / 2)),
            w: defW,
            h: defH,
          }
        : draftBox;
      const id = uid(tool);
      if (tool === 'whiteout') {
        setElements((arr) => [...arr, { kind: 'whiteout', id, pageIndex: activePage, ...box, fillColor: whiteoutColor }]);
      } else if (tool === 'redact') {
        setElements((arr) => [...arr, { kind: 'redact', id, pageIndex: activePage, ...box, fillColor: '#000000' }]);
      } else if (tool === 'link') {
        setElements((arr) => [...arr, { kind: 'link', id, pageIndex: activePage, ...box, url: linkUrl || 'https://' }]);
      } else if (tool === 'form') {
        setElements((arr) => [
          ...arr,
          {
            kind: 'form',
            id,
            pageIndex: activePage,
            ...box,
            w: Math.max(formSub === 'checkbox' ? 20 : 90, box.w),
            h: Math.max(formSub === 'checkbox' ? 20 : 24, box.h),
            fieldType: formSub,
            fieldName: formFieldName || 'Field',
          },
        ]);
      } else if (tool === 'annotate') {
        setElements((arr) => [...arr, { kind: 'annotate', id, pageIndex: activePage, ...box, subTool: annotateSub, color: annotateColor, opacity: annotateOpacity }]);
      } else if (tool === 'shape') {
        setElements((arr) => [...arr, { kind: 'shape', id, pageIndex: activePage, ...box, subTool: shapeSub, strokeColor: shapeStroke, fillColor: shapeFill, strokeWidth: shapeWidth, opacity: shapeOpacity }]);
      }
      setSelectedId(id);
    }

    pointerStateRef.current = { mode: null, startX: 0, startY: 0 };
    setDraftBox(null);
    setDraftPoints([]);
  };

  // Fallback click handler for synthetic click() or accessibility activation on blank space / whiteout / shapes
  const onOverlayClick = (e: MouseEvent) => {
    if (e.target !== overlayRef.current) return;
    if (Date.now() - lastOverlayActionRef.current < 350) return;
    lastOverlayActionRef.current = Date.now();
    const pt = toPageCoords(e.clientX, e.clientY);
    if (tool === 'text') {
      const id = uid('txt');
      const safeNewColor = textColor.toLowerCase() === '#ffffff' && (textBg === 'transparent' || textBg.toLowerCase() === '#ffffff') ? '#111827' : textColor;
      setElements((arr) => [
        ...arr,
        {
          kind: 'text',
          id,
          pageIndex: activePage,
          x: pt.x,
          y: pt.y,
          w: Math.min(180, pageSize.w - pt.x),
          h: Math.max(24, fontSize * 1.5),
          text: 'Type text here',
          fontSize,
          fontFamily,
          bold,
          italic,
          color: safeNewColor,
          bgColor: textBg,
          safetyMode: textSafetyMode,
        },
      ]);
      setSelectedId(id);
      setEditingTextId(id);
    } else if (['link', 'form', 'whiteout', 'annotate', 'shape', 'redact'].includes(tool)) {
      const defW = tool === 'shape' ? 110 : tool === 'form' && formSub === 'checkbox' ? 20 : 130;
      const defH = tool === 'shape' ? (shapeSub === 'line' || shapeSub === 'arrow' ? 2 : 70) : tool === 'form' && formSub === 'checkbox' ? 20 : 26;
      const box = {
        x: Math.max(0, Math.min(pageSize.w - defW, pt.x - defW / 2)),
        y: Math.max(0, Math.min(pageSize.h - defH, pt.y - defH / 2)),
        w: defW,
        h: defH,
      };
      const id = uid(tool);
      if (tool === 'whiteout') setElements((arr) => [...arr, { kind: 'whiteout', id, pageIndex: activePage, ...box, fillColor: whiteoutColor }]);
      else if (tool === 'redact') setElements((arr) => [...arr, { kind: 'redact', id, pageIndex: activePage, ...box, fillColor: '#000000' }]);
      else if (tool === 'link') setElements((arr) => [...arr, { kind: 'link', id, pageIndex: activePage, ...box, url: linkUrl || 'https://' }]);
      else if (tool === 'form') setElements((arr) => [...arr, { kind: 'form', id, pageIndex: activePage, ...box, fieldType: formSub, fieldName: formFieldName || 'Field' }]);
      else if (tool === 'annotate') setElements((arr) => [...arr, { kind: 'annotate', id, pageIndex: activePage, ...box, subTool: annotateSub, color: annotateColor, opacity: annotateOpacity }]);
      else if (tool === 'shape') setElements((arr) => [...arr, { kind: 'shape', id, pageIndex: activePage, ...box, subTool: shapeSub, strokeColor: shapeStroke, fillColor: shapeFill, strokeWidth: shapeWidth, opacity: shapeOpacity }]);
      setSelectedId(id);
    }
  };

  const onClickDetectedLine = (line: DetectedTextLine) => {
    if (tool !== 'text') return;
    const now = Date.now();
    if (lastHitRef.current.id === line.id && now - lastHitRef.current.ts < 250) return;
    lastHitRef.current = { id: line.id, ts: now };

    const existing = elements.find(
      (el) => el.kind === 'text' && el.pageIndex === activePage && el.originalLine?.id === line.id
    );
    if (existing) {
      setSelectedId(existing.id);
      setEditingTextId(existing.id);
      return;
    }
    const id = uid('edit-txt');
    const topY = Math.max(0, pageSize.h - (line.y + line.h));
    const sampled = sampleLineColors(canvasRef.current, line, pageSize);
    const fs = Math.max(7, Math.round(line.fontSize));
    const detectedFamily: FontFamilyChoice = line.fontFamily || 'sans';
    setFontFamily(detectedFamily);
    setFontSize(fs);
    setBold(Boolean(line.bold));
    setItalic(Boolean(line.italic));
    setTextColor(sampled.textColor);
    setElements((arr) => [
      ...arr,
      {
        kind: 'text',
        id,
        pageIndex: activePage,
        x: line.x,
        y: topY,
        w: Math.max(60, line.w + 32),
        h: Math.max(18, line.h + 4),
        text: line.text,
        fontSize: fs,
        fontFamily: detectedFamily,
        originalFontName: line.originalFontName,
        bold: Boolean(line.bold),
        italic: Boolean(line.italic),
        color: sampled.textColor,
        bgColor: sampled.bgColor,
        safetyMode: textSafetyMode,
        originalLine: line,
        origBoxX: line.x,
        origBoxY: topY,
      },
    ]);
    setSelectedId(id);
    setEditingTextId(id);
  };

  // Helper to update both default text style AND currently selected text element live
  const updateSelectedTextProp = (patch: Partial<{ fontFamily: FontFamilyChoice; fontSize: number; bold: boolean; italic: boolean; color: string; safetyMode: TextEditSafetyMode }>) => {
    if (!selectedId) return;
    setElements((arr) =>
      arr.map((x) => (x.id === selectedId && x.kind === 'text' ? { ...x, ...patch } : x))
    );
  };

  const handleImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const maxW = Math.min(220, pageSize.w * 0.45);
        const ratio = img.naturalHeight / Math.max(1, img.naturalWidth);
        const id = uid('img');
        setElements((arr) => [
          ...arr,
          { kind: 'image', id, pageIndex: activePage, x: 48, y: 64, w: maxW, h: Math.max(30, maxW * ratio), dataUrl },
        ]);
        setSelectedId(id);
        showToast('Image placed — drag to move or resize.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const clearSigPad = () => {
    const c = sigCanvasRef.current;
    if (!c) return;
    c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  };

  const saveSignature = () => {
    if (signTab === 'draw') {
      const c = sigCanvasRef.current;
      if (!c) return;
      setSavedSigUrl(c.toDataURL('image/png'));
      setSignModalOpen(false);
      showToast('Signature ready — tap anywhere on the page to place it.');
    } else if (signTab === 'type') {
      if (!typedSig.trim()) return;
      const c = document.createElement('canvas');
      c.width = 460;
      c.height = 140;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.font = 'italic 58px Georgia, "Times New Roman", serif';
      ctx.fillStyle = '#0f172a';
      ctx.textBaseline = 'middle';
      ctx.fillText(typedSig.trim(), 16, 72);
      setSavedSigUrl(c.toDataURL('image/png'));
      setSignModalOpen(false);
      showToast('Signature ready — tap anywhere on the page to place it.');
    }
  };

  const runDocAction = async (label: string, op: string, fn: (bytes: Uint8Array) => Promise<Uint8Array>) => {
    if (!session) return;
    setBusyMsg(`${label}…`);
    try {
      let base = session.current;
      if (elements.length > 0) {
        const committed = await applyEditorOperations(base, elements);
        base = committed.bytes;
        setElements([]);
      }
      const next = await fn(base);
      setSession((s) => (s ? pushSessionSnapshot(s, op, label, next) : s));
      showToast(`${label} complete.`);
    } catch (e: any) {
      showToast(e?.message || `${label} failed.`, 'err');
    } finally {
      setBusyMsg('');
    }
  };

  const pageElements = elements.filter((el) => el.pageIndex === activePage);
  const selectedEl = elements.find((el) => el.id === selectedId) || null;

  // Shared contextual tool options block (renders inline on desktop, in bottom sheet on mobile)
  const renderToolOptions = () => (
    <div className="flex flex-wrap items-center gap-2.5 text-xs">
      {tool === 'text' && (
        <>
          <div className="inline-flex rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] p-0.5">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()} onClick={() => { setTextSafetyMode('permanent'); updateSelectedTextProp({ safetyMode: 'permanent' }); }}
              className={`min-h-[34px] lg:min-h-[26px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                textSafetyMode === 'permanent' ? 'bg-emerald-600 text-white' : 'text-neutral-700 dark:text-neutral-200'
              }`}
            >
              Permanent Replace
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()} onClick={() => { setTextSafetyMode('cover'); updateSelectedTextProp({ safetyMode: 'cover' }); }}
              className={`min-h-[34px] lg:min-h-[26px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                textSafetyMode === 'cover' ? 'bg-amber-500 text-white' : 'text-neutral-700 dark:text-neutral-200'
              }`}
            >
              Cover Only
            </button>
          </div>
          <select
            aria-label="Font family"
            value={fontFamily}
            onChange={(e) => { const v = e.currentTarget.value as FontFamilyChoice; setFontFamily(v); updateSelectedTextProp({ fontFamily: v }); }}
            className="min-h-[36px] lg:min-h-[28px] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-2.5 text-xs"
          >
            <option value="sans">Sans-Serif</option>
            <option value="serif">Serif</option>
            <option value="mono">Monospace</option>
          </select>
          <label className="flex items-center gap-1.5 font-medium">
            <span>Size</span>
            <input
              type="number"
              min={7}
              max={72}
              value={fontSize}
              onChange={(e) => { const v = Math.max(7, Math.min(72, Number(e.currentTarget.value) || 14)); setFontSize(v); updateSelectedTextProp({ fontSize: v }); }}
              className="min-h-[36px] lg:min-h-[28px] w-16 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-2 text-xs"
            />
          </label>
          <button
            type="button"
            aria-pressed={bold}
            onMouseDown={(e) => e.preventDefault()} onClick={() => { const next = !bold; setBold(next); updateSelectedTextProp({ bold: next }); }}
            className={`min-h-[36px] min-w-[36px] lg:min-h-[28px] lg:min-w-[28px] rounded-lg border font-bold cursor-pointer ${
              bold ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300' : 'border-neutral-300 dark:border-neutral-700'
            }`}
          >
            B
          </button>
          <button
            type="button"
            aria-pressed={italic}
            onMouseDown={(e) => e.preventDefault()} onClick={() => { const next = !italic; setItalic(next); updateSelectedTextProp({ italic: next }); }}
            className={`min-h-[36px] min-w-[36px] lg:min-h-[28px] lg:min-w-[28px] rounded-lg border italic cursor-pointer ${
              italic ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300' : 'border-neutral-300 dark:border-neutral-700'
            }`}
          >
            I
          </button>
          <label className="flex items-center gap-1.5 font-medium">
            <span>Color</span>
            <input type="color" value={textColor} onChange={(e) => { const v = e.currentTarget.value; setTextColor(v); updateSelectedTextProp({ color: v }); }} className="h-7 w-8 cursor-pointer rounded border border-neutral-300 dark:border-neutral-700 bg-transparent" />
          </label>
          {selectedEl?.kind === 'text' && selectedEl.originalFontName && (
            <span className="rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
              Original: {selectedEl.originalFontName}
            </span>
          )}
          {selectedEl?.kind === 'text' && /[^\x20-\x7E\xA0-\xFF\n]/.test(selectedEl.text || '') && (
            <span className="rounded-md bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:text-amber-300">
              Non-Latin characters may render as &ldquo;?&rdquo; in standard PDF fonts.
            </span>
          )}
          {detectingText && (
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Detecting text…</span>
          )}
          <span className="hidden 2xl:inline text-[11px] text-neutral-600 dark:text-neutral-400">
            {textSafetyMode === 'permanent'
              ? 'Tap any outlined text line to replace it permanently, or tap empty space to add text.'
              : 'Visual cover only — original text stays extractable. Use Permanent Replace or Redact for sensitive data.'}
          </span>
        </>
      )}

      {tool === 'link' && (
        <>
          <label className="flex flex-wrap items-center gap-2 font-medium w-full sm:w-auto">
            <span>URL:</span>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.currentTarget.value)}
              placeholder="https://example.com"
              className="min-h-[38px] lg:min-h-[28px] flex-1 sm:w-64 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-2.5 text-xs"
            />
          </label>
          <span className="text-[11px] text-neutral-500">Drag on the page to place a clickable link area.</span>
        </>
      )}

      {tool === 'form' && (
        <>
          {(['text', 'checkbox', 'dropdown'] as FormFieldSubTool[]).map((ft) => (
            <button
              key={ft}
              type="button"
              onClick={() => setFormSub(ft)}
              className={`min-h-[36px] lg:min-h-[28px] rounded-lg px-3 font-semibold cursor-pointer ${
                formSub === ft ? 'bg-emerald-600 text-white' : 'border border-neutral-300 dark:border-neutral-700'
              }`}
            >
              {ft === 'text' ? 'Text Field' : ft === 'checkbox' ? 'Checkbox' : 'Dropdown'}
            </button>
          ))}
          <label className="flex items-center gap-1.5 font-medium">
            <span>Name</span>
            <input
              value={formFieldName}
              onChange={(e) => setFormFieldName(e.currentTarget.value)}
              className="min-h-[36px] lg:min-h-[28px] w-28 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-2 text-xs"
            />
          </label>
        </>
      )}

      {tool === 'image' && (
        <button type="button" onClick={() => imgInputRef.current?.click()} className="min-h-[38px] lg:min-h-[28px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 font-semibold cursor-pointer">
          Choose Image (PNG / JPG / SVG)
        </button>
      )}

      {tool === 'sign' && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => setSignModalOpen(true)} className="min-h-[38px] lg:min-h-[28px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 font-semibold cursor-pointer">
            {savedSigUrl ? 'New Signature' : 'Create Signature'}
          </button>
          {savedSigUrl && (
            <div className="flex items-center gap-2">
              <img src={savedSigUrl} alt="Saved signature" className="h-8 rounded border bg-white px-2 object-contain" />
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">Tap page to stamp</span>
            </div>
          )}
        </div>
      )}

      {tool === 'whiteout' && (
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-1.5 font-medium">
            <span>Fill</span>
            <input type="color" value={whiteoutColor} onChange={(e) => setWhiteoutColor(e.currentTarget.value)} className="h-7 w-8 rounded border border-neutral-300" />
          </label>
          <span className="rounded-md bg-amber-100 dark:bg-amber-950/60 px-2.5 py-1 text-[11px] text-amber-900 dark:text-amber-300 font-medium">
            Click or drag on page to cover (drag corner to resize). Visual cover only — use Redact for permanent removal.
          </span>
        </div>
      )}

      {tool === 'annotate' && (
        <>
          {(['highlight', 'strikethrough', 'underline', 'draw', 'note'] as AnnotateSubTool[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setAnnotateSub(st);
                if (st === 'highlight') setAnnotateColor('#fde047');
                if (st === 'strikethrough') setAnnotateColor('#ef4444');
                if (st === 'underline' || st === 'draw') setAnnotateColor('#2563eb');
              }}
              className={`min-h-[36px] lg:min-h-[28px] rounded-lg px-2.5 font-semibold capitalize cursor-pointer ${
                annotateSub === st ? 'bg-emerald-600 text-white' : 'border border-neutral-300 dark:border-neutral-700'
              }`}
            >
              {st}
            </button>
          ))}
          <input type="color" aria-label="Annotation color" value={annotateColor} onChange={(e) => setAnnotateColor(e.currentTarget.value)} className="h-7 w-8 rounded border border-neutral-300" />
          {annotateSub === 'note' && (
            <input
              value={noteDefaultText}
              onChange={(e) => setNoteDefaultText(e.currentTarget.value)}
              placeholder="Sticky note text"
              className="min-h-[36px] lg:min-h-[28px] w-44 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-2 text-xs"
            />
          )}
        </>
      )}

      {tool === 'shape' && (
        <>
          {(['rect', 'ellipse', 'line', 'arrow'] as ShapeSubTool[]).map((sh) => (
            <button
              key={sh}
              type="button"
              onClick={() => setShapeSub(sh)}
              className={`min-h-[36px] lg:min-h-[28px] rounded-lg px-2.5 font-semibold capitalize cursor-pointer ${
                shapeSub === sh ? 'bg-emerald-600 text-white' : 'border border-neutral-300 dark:border-neutral-700'
              }`}
            >
              {sh}
            </button>
          ))}
          <label className="flex items-center gap-1">
            <span>Stroke</span>
            <input type="color" value={shapeStroke} onChange={(e) => setShapeStroke(e.currentTarget.value)} className="h-7 w-8 rounded" />
          </label>
          <label className="flex items-center gap-1">
            <span>Fill</span>
            <select
              value={shapeFill === 'none' ? 'none' : 'color'}
              onChange={(e) => setShapeFill(e.currentTarget.value === 'none' ? 'none' : '#dbeafe')}
              className="min-h-[36px] lg:min-h-[28px] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-2 text-xs"
            >
              <option value="none">None</option>
              <option value="color">Solid</option>
            </select>
            {shapeFill !== 'none' && <input type="color" value={shapeFill} onChange={(e) => setShapeFill(e.currentTarget.value)} className="h-7 w-8 rounded" />}
          </label>
          <label className="flex items-center gap-1">
            <span>Width</span>
            <input type="number" min={1} max={12} value={shapeWidth} onChange={(e) => setShapeWidth(Number(e.currentTarget.value) || 2)} className="min-h-[36px] lg:min-h-[28px] w-14 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-2 text-xs" />
          </label>
        </>
      )}

      {tool === 'redact' && (
        <span className="rounded-md bg-red-100 dark:bg-red-950/60 px-2.5 py-1 text-[11px] font-semibold text-red-800 dark:text-red-300">
          Permanent Redaction — drag over sensitive regions. Underlying text &amp; pixels are permanently destroyed on Apply.
        </span>
      )}

      {tool === 'select' && (
        <span className="text-[11px] text-neutral-600 dark:text-neutral-400">
          Tap or drag any placed element to reposition, resize from the corner handle, or delete.
        </span>
      )}

      {selectedEl && (
        <div className="flex items-center gap-2 ml-auto">
          {selectedEl.kind === 'link' && (
            <input
              value={selectedEl.url}
              onChange={(e) => {
                const v = e.currentTarget.value;
                setElements((arr) => arr.map((x) => (x.id === selectedEl.id && x.kind === 'link' ? { ...x, url: v } : x)));
              }}
              className="min-h-[34px] lg:min-h-[26px] w-40 rounded-lg border border-blue-400 bg-white dark:bg-[#1b1b1e] px-2 text-xs"
            />
          )}
          <button
            type="button"
            onClick={() => {
              setElements((arr) => arr.filter((x) => x.id !== selectedEl.id));
              setSelectedId(null);
            }}
            className="min-h-[36px] lg:min-h-[26px] inline-flex items-center gap-1 rounded-lg border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 px-2.5 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
          >
            <Icon name="trash" className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );

  // ============================================================
  // LANDING HERO (Clean, mobile-first, zero-eyebrow, 44px+ CTAs)
  // ============================================================
  if (!session) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12">
        <div className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance">
            PDF Editor Pro
          </h1>
          <p className="mx-auto max-w-2xl text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Edit existing PDF text, fill and create forms, sign, whiteout, permanently redact, run OCR on scans, organize pages, and convert — completely private on your device.
          </p>
        </div>

        {savedDraft && (
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/80 dark:bg-blue-950/30 px-4 py-3.5 text-xs">
            <div className="min-w-0">
              <div className="font-bold text-blue-900 dark:text-blue-200">Autosaved draft available</div>
              <div className="truncate font-mono text-neutral-600 dark:text-neutral-400 mt-0.5">
                {savedDraft.fileName} · {formatBytes(savedDraft.bytes.byteLength)} · {new Date(savedDraft.savedAt).toLocaleString()}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <button type="button" onClick={handleResumeDraft} className="min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-4 font-semibold text-xs cursor-pointer">
                Resume Draft
              </button>
              <button
                type="button"
                onClick={() => { clearDraftFromStorage(); setSavedDraft(null); }}
                className="min-h-[40px] rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 font-semibold text-xs cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer?.files?.[0];
            if (f) openFile(f);
          }}
          className={`mt-7 rounded-2xl border-2 border-dashed px-5 py-10 sm:p-12 text-center transition-colors ${
            dragOver
              ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/20'
              : 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.currentTarget.files?.[0];
              if (f) openFile(f);
              e.currentTarget.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold px-8 py-3.5 text-base shadow-sm transition-all cursor-pointer"
          >
            <Icon name="upload" className="w-5 h-5" />
            <span>Upload PDF File</span>
          </button>
          <p className="mt-3.5 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            or drag &amp; drop a PDF here · Zero uploads — files stay in your browser
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => handleStartBlank('a4')}
              className="min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 hover:border-emerald-500 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
            >
              Start with blank A4 PDF
            </button>
            <button
              type="button"
              onClick={() => handleStartBlank('letter')}
              className="min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 hover:border-emerald-500 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
            >
              Start with US Letter PDF
            </button>
          </div>
        </div>

        {/* Clean scannable capability list (no nested card clutter) */}
        <div className="mt-10 grid gap-6 sm:grid-cols-2 border-t border-neutral-200 dark:border-neutral-800 pt-8 text-sm">
          {[
            { icon: 'text', t: 'Inline Text Editing', d: 'Tap any line in an existing PDF to replace text permanently or add new styled text anywhere.' },
            { icon: 'sign', t: 'Forms, Links & Signatures', d: 'Draw, type, or upload signatures, insert clickable web links, and place fillable form fields.' },
            { icon: 'shield', t: 'Permanent Redaction & OCR', d: 'Permanently destroy sensitive text and pixels, or add a selectable text layer to scanned pages.' },
            { icon: 'pages', t: 'Organize, Protect & Convert', d: 'Reorder, rotate, duplicate, merge, watermark, password-protect, and export offline on any device.' },
          ].map((c) => (
            <div key={c.t} className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400">
                <Icon name={c.icon} className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-bold text-neutral-900 dark:text-neutral-100">{c.t}</h2>
                <p className="mt-1 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">{c.d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ============================================================
  // ACTIVE WORKSPACE (Mobile-first bottom dock + Desktop Sejda ribbon)
  // ============================================================
  return (
    <div className="flex flex-col h-[calc(100dvh-56px)] min-h-[540px] bg-neutral-100 dark:bg-[#111215] overflow-x-hidden">
      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          if (f) openFile(f);
          e.currentTarget.value = '';
        }}
      />
      <input
        ref={imgInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          if (f) handleImageFile(f);
          e.currentTarget.value = '';
        }}
      />
      <input
        ref={mergeInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={async (e) => {
          const f = e.currentTarget.files?.[0];
          if (!f) return;
          const ab = await f.arrayBuffer();
          await runDocAction(`Merged ${f.name}`, 'merge', (b) => mergeAdditionalPdf(b, new Uint8Array(ab)));
          e.currentTarget.value = '';
        }}
      />

      {/* TOP STICKY APP BAR (Single crisp row on mobile; full Sejda ribbon on desktop) */}
      <header className="shrink-0 z-30 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1b1b1e]">
        <div className="flex items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 min-h-[52px]">
          {/* Left: Pages toggle, Open, Undo, Redo */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowSidebar((v) => !v)}
              aria-label="Toggle pages"
              title="Pages"
              className={`min-h-[40px] min-w-[40px] lg:min-h-[34px] lg:min-w-[34px] inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                showSidebar
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:border-neutral-400'
              }`}
            >
              <Icon name="pages" className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Open another PDF"
              title="Open PDF"
              className="min-h-[40px] min-w-[40px] lg:min-h-[34px] lg:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:border-neutral-400 cursor-pointer"
            >
              <Icon name="open" className="w-4 h-4" />
              <span className="hidden xl:inline">Open</span>
            </button>
            <button
              type="button"
              disabled={session.cursor <= 0}
              onClick={() => setSession((s) => (s ? undoSession(s) : s))}
              aria-label="Undo"
              title="Undo (Ctrl+Z)"
              className="min-h-[40px] min-w-[40px] lg:min-h-[34px] lg:min-w-[34px] inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700 disabled:opacity-35 hover:border-neutral-400 cursor-pointer"
            >
              <Icon name="undo" className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={session.cursor >= session.history.length - 1}
              onClick={() => setSession((s) => (s ? redoSession(s) : s))}
              aria-label="Redo"
              title="Redo (Ctrl+Y)"
              className="min-h-[40px] min-w-[40px] lg:min-h-[34px] lg:min-w-[34px] inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700 disabled:opacity-35 hover:border-neutral-400 cursor-pointer"
            >
              <Icon name="redo" className="w-4 h-4" />
            </button>
          </div>

          {/* Center: Desktop Sejda Tool Strip (hidden on <lg where bottom dock takes over) */}
          <nav aria-label="Editor tools" className="hidden lg:flex items-center gap-0.5 flex-wrap">
            {TOOL_BUTTONS.map((tb) => {
              const active = tool === tb.id;
              return (
                <button
                  key={tb.id}
                  type="button"
                  title={tb.title}
                  onClick={() => {
                    setTool(tb.id);
                    if (tb.id === 'sign' && !savedSigUrl) setSignModalOpen(true);
                  }}
                  className={`min-h-[32px] inline-flex items-center gap-1 rounded-lg px-2 text-[11px] xl:text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                    active
                      ? tb.id === 'redact'
                        ? 'bg-red-600 text-white'
                        : 'bg-emerald-600 text-white'
                      : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  <Icon name={tb.icon} className="w-3.5 h-3.5" />
                  <span>{tb.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={`min-h-[34px] ml-1 inline-flex items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                moreOpen
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'
              }`}
            >
              <Icon name="more" className="w-3.5 h-3.5" />
              <span>More</span>
            </button>
          </nav>

          {/* Right: Desktop zoom + Apply & Download */}
          <div className="flex items-center gap-1.5">
            <div className="hidden xl:flex items-center rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs">
              <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))} className="min-h-[32px] px-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer">
                <Icon name="minus" className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => fitPageToViewport()} title="Fit to width" className="min-h-[32px] px-2 font-mono text-[11px] hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer">
                {Math.round(zoom * 100)}%
              </button>
              <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))} className="min-h-[32px] px-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer">
                <Icon name="plus" className="w-3.5 h-3.5" />
              </button>
            </div>

            {elements.length > 0 && (
              <button
                type="button"
                onClick={() => commitPendingEdits(false)}
                className="hidden sm:inline-flex min-h-[38px] lg:min-h-[34px] items-center rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-300 px-3 text-xs font-bold hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
              >
                Apply ({elements.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => commitPendingEdits(true)}
              className="min-h-[40px] lg:min-h-[34px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 text-xs font-bold shadow-sm cursor-pointer shrink-0"
            >
              <Icon name="download" className="w-4 h-4" />
              <span>{elements.length > 0 ? `Save (${elements.length})` : 'Download'}</span>
            </button>
          </div>
        </div>

        {/* DESKTOP CONTEXTUAL BAR (hidden on mobile; mobile uses sleek expandable sheet above bottom dock) */}
        <div className="hidden lg:block border-t border-neutral-100 dark:border-neutral-800 bg-neutral-50/90 dark:bg-[#16171b] px-3 py-1.5">
          {renderToolOptions()}
        </div>
      </header>

      {/* MAIN BODY: SIDEBAR (Desktop rail / Mobile slide-over drawer) + VIEWPORT */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Mobile backdrop for Pages drawer */}
        {showSidebar && !isDesktop && (
          <div
            onClick={() => setShowSidebar(false)}
            className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          />
        )}

        {/* PAGE THUMBNAIL RAIL / DRAWER */}
        {showSidebar && (
          <aside
            className={
              isDesktop
                ? 'w-48 shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#17181c] flex flex-col'
                : 'fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white dark:bg-[#17181c] shadow-2xl flex flex-col'
            }
          >
            <div className="px-3 py-2.5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs font-bold">
              <span className="truncate">{session.fileName} ({numPages})</span>
              {!isDesktop && (
                <button type="button" onClick={() => setShowSidebar(false)} aria-label="Close pages" className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer">
                  <Icon name="close" className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
              {Array.from({ length: numPages }, (_, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setActivePage(idx);
                    if (!isDesktop) setShowSidebar(false);
                  }}
                  className={`cursor-pointer rounded-xl border p-2 transition-colors ${
                    activePage === idx
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  <div className="aspect-[3/4] w-full overflow-hidden rounded bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
                    {thumbs[idx] ? (
                      <img src={thumbs[idx]} alt={`Page ${idx + 1}`} className="w-full h-full object-contain" />
                    ) : (
                      <span className="font-mono text-xs text-neutral-400">p.{idx + 1}</span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-neutral-500">
                    <span>#{idx + 1}</span>
                    <div className="flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button type="button" aria-label="Move page up" disabled={idx === 0} onClick={() => runDocAction('Moved page up', 'move', (b) => pageMove(b, idx, -1))} className="min-h-[28px] min-w-[24px] inline-flex items-center justify-center rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-30 cursor-pointer">
                        <Icon name="up" className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" aria-label="Move page down" disabled={idx === numPages - 1} onClick={() => runDocAction('Moved page down', 'move', (b) => pageMove(b, idx, 1))} className="min-h-[28px] min-w-[24px] inline-flex items-center justify-center rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-30 cursor-pointer">
                        <Icon name="down" className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" aria-label="Rotate 90 degrees" onClick={() => runDocAction('Rotated page', 'rotate', (b) => pageRotate(b, idx, 90))} className="min-h-[28px] min-w-[24px] inline-flex items-center justify-center rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer">
                        <Icon name="rotate" className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" aria-label="Duplicate page" onClick={() => runDocAction('Duplicated page', 'dup', (b) => pageDuplicate(b, idx))} className="min-h-[28px] min-w-[24px] inline-flex items-center justify-center rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer">
                        <Icon name="copy" className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" aria-label="Delete page" disabled={numPages <= 1} onClick={() => runDocAction('Deleted page', 'del', (b) => pageDelete(b, idx))} className="min-h-[28px] min-w-[24px] inline-flex items-center justify-center rounded text-red-600 hover:bg-red-100 dark:hover:bg-red-950/40 disabled:opacity-30 cursor-pointer">
                        <Icon name="trash" className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-2.5 border-t border-neutral-100 dark:border-neutral-800 space-y-2 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => runDocAction('Inserted blank page', 'insert-blank', (b) => pageInsertBlank(b, activePage))}
                className="w-full min-h-[40px] lg:min-h-[34px] rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold hover:border-emerald-500 cursor-pointer"
              >
                + Insert Blank Page
              </button>
              <button
                type="button"
                onClick={() => mergeInputRef.current?.click()}
                className="w-full min-h-[40px] lg:min-h-[34px] rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold hover:border-emerald-500 cursor-pointer"
              >
                + Merge Another PDF
              </button>
            </div>
          </aside>
        )}

        {/* DOCUMENT CANVAS VIEWPORT */}
        <div ref={viewportRef} className="relative flex-1 overflow-auto p-3 sm:p-6 flex flex-col items-center">
          <div
            className="relative shadow-lg rounded bg-white select-none shrink-0"
            style={{
              width: `${Math.round(pageSize.w * zoom)}px`,
              height: `${Math.round(pageSize.h * zoom)}px`,
            }}
          >
            <canvas ref={canvasRef} className="block w-full h-full rounded" />

            {/* INTERACTIVE OVERLAY */}
            <div
              ref={overlayRef}
              onPointerDown={onOverlayPointerDown}
              onPointerMove={onOverlayPointerMove}
              onPointerUp={onOverlayPointerUp}
              onClick={onOverlayClick}
              className="absolute inset-0 touch-none"
              style={{ cursor: tool === 'text' ? 'text' : tool === 'select' ? 'default' : 'crosshair' }}
            >
              {/* Clickable/tappable existing PDF text lines in Text mode (subtle visible outline on touch devices) */}
              {tool === 'text' &&
                detectedLines.map((line) => {
                  const topY = Math.max(0, pageSize.h - (line.y + line.h));
                  const alreadyEdited = pageElements.some((el) => el.kind === 'text' && el.originalLine?.id === line.id);
                  if (alreadyEdited) return null;
                  return (
                    <div
                      key={line.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Edit text: ${line.text.slice(0, 48)}`}
                      data-text-line-id={line.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        onClickDetectedLine(line);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onClickDetectedLine(line);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          onClickDetectedLine(line);
                        }
                      }}
                      title="Click to edit text"
                      className="absolute rounded-sm border border-blue-500/20 lg:border-transparent hover:border-blue-500 hover:bg-blue-500/10 focus:border-blue-500 focus:bg-blue-500/10 focus:outline-none active:bg-blue-500/15 transition-colors cursor-text"
                      style={{
                        left: `${line.x * zoom}px`,
                        top: `${topY * zoom}px`,
                        width: `${Math.max(14, line.w * zoom)}px`,
                        height: `${Math.max(14, line.h * zoom)}px`,
                      }}
                    />
                  );
                })}

              {/* Placed elements */}
              {pageElements.map((el) => {
                const isSel = el.id === selectedId;
                const isEditing = el.id === editingTextId;
                return (
                  <div
                    key={el.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedId(el.id);
                      if (el.kind === 'text') {
                        setFontSize(el.fontSize);
                        setFontFamily(el.fontFamily);
                        setBold(el.bold);
                        setItalic(el.italic);
                        setTextColor(el.color);
                        if (el.safetyMode) setTextSafetyMode(el.safetyMode);
                      }
                      if (isEditing) return;
                      const pt = toPageCoords(e.clientX, e.clientY);
                      pointerStateRef.current = {
                        mode: 'move',
                        startX: pt.x,
                        startY: pt.y,
                        elId: el.id,
                        origX: el.x,
                        origY: el.y,
                      };
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (el.kind === 'text') setEditingTextId(el.id);
                    }}
                    className={`absolute ${isSel ? 'ring-2 ring-blue-500 z-20' : 'z-10'}`}
                    style={{
                      left: `${el.x * zoom}px`,
                      top: `${el.y * zoom}px`,
                      width: `${el.w * zoom}px`,
                      height: `${el.h * zoom}px`,
                      cursor: isEditing ? 'text' : 'move',
                    }}
                  >
                    {el.kind === 'text' && (
                      isEditing ? (
                        <textarea
                          autoFocus
                          ref={(node) => {
                            if (node && document.activeElement !== node) {
                              node.focus();
                              if (node.value === 'Type text here') node.select();
                            }
                          }}
                          value={el.text}
                          onChange={(e) => {
                            const val = e.currentTarget.value;
                            const longest = Math.max(...val.split('\n').map((l) => l.length), 4);
                            const lineCnt = val.split('\n').length;
                            const estW = Math.min(pageSize.w - el.x - 4, Math.max(el.w, longest * el.fontSize * 0.62 + 24));
                            const estH = Math.max(el.h, lineCnt * el.fontSize * 1.32 + 6);
                            setElements((arr) => arr.map((x) => (x.id === el.id && x.kind === 'text' ? { ...x, text: val, w: estW, h: estH } : x)));
                          }}
                          onBlur={() => setEditingTextId((cur) => (cur === el.id ? null : cur))}
                          className="w-full h-full resize-none border border-blue-500 px-0.5 outline-none"
                          style={{
                            fontSize: `${el.fontSize * zoom}px`,
                            fontWeight: el.bold ? 700 : 400,
                            fontStyle: el.italic ? 'italic' : 'normal',
                            fontFamily: el.fontFamily === 'serif' ? 'Georgia, serif' : el.fontFamily === 'mono' ? 'monospace' : 'Inter, sans-serif',
                            color: el.color,
                            backgroundColor: el.bgColor && el.bgColor !== 'transparent' ? el.bgColor : '#ffffff',
                            lineHeight: 1.2,
                          }}
                        />
                      ) : (
                        <div
                          className="w-full h-full px-0.5 whitespace-pre-wrap overflow-hidden"
                          style={{
                            fontSize: `${el.fontSize * zoom}px`,
                            fontWeight: el.bold ? 700 : 400,
                            fontStyle: el.italic ? 'italic' : 'normal',
                            fontFamily: el.fontFamily === 'serif' ? 'Georgia, serif' : el.fontFamily === 'mono' ? 'monospace' : 'Inter, sans-serif',
                            color: el.color,
                            backgroundColor: el.originalLine ? (el.bgColor || '#ffffff') : el.bgColor || 'transparent',
                            lineHeight: 1.2,
                          }}
                        >
                          {el.text}
                        </div>
                      )
                    )}

                    {(el.kind === 'image' || el.kind === 'sign') && (
                      <img src={el.dataUrl} alt="" draggable={false} className="w-full h-full object-contain pointer-events-none" />
                    )}

                    {el.kind === 'whiteout' && (
                      <div className="w-full h-full border border-dashed border-neutral-300" style={{ backgroundColor: el.fillColor }} />
                    )}

                    {el.kind === 'redact' && (
                      <div className="w-full h-full bg-black/90 border border-red-500 flex items-center justify-center">
                        <span className="text-[9px] font-mono text-red-300 uppercase tracking-wider">REDACT</span>
                      </div>
                    )}

                    {el.kind === 'link' && (
                      <div className="w-full h-full bg-blue-500/15 border border-dashed border-blue-600 flex items-end justify-start p-0.5">
                        <span className="truncate rounded bg-blue-600 px-1 text-[9px] text-white">{el.url}</span>
                      </div>
                    )}

                    {el.kind === 'form' && (
                      <div className="w-full h-full bg-indigo-50/85 border border-indigo-500 flex items-center px-1.5 text-[10px] text-indigo-800 font-mono">
                        {el.fieldType === 'checkbox' ? 'Check' : el.fieldType === 'dropdown' ? `${el.fieldName} ▾` : el.fieldName}
                      </div>
                    )}

                    {el.kind === 'annotate' && el.subTool === 'highlight' && (
                      <div className="w-full h-full" style={{ backgroundColor: el.color, opacity: el.opacity }} />
                    )}
                    {el.kind === 'annotate' && el.subTool === 'strikethrough' && (
                      <div className="w-full h-full flex items-center"><div className="w-full h-0.5" style={{ backgroundColor: el.color }} /></div>
                    )}
                    {el.kind === 'annotate' && el.subTool === 'underline' && (
                      <div className="w-full h-full flex items-end"><div className="w-full h-0.5" style={{ backgroundColor: el.color }} /></div>
                    )}
                    {el.kind === 'annotate' && el.subTool === 'note' && (
                      <div title={el.noteText} className="w-full h-full rounded bg-yellow-200 border border-yellow-600 text-yellow-900 flex items-center justify-center shadow">
                        <Icon name="note" className="w-3.5 h-3.5" />
                      </div>
                    )}
                    {el.kind === 'annotate' && el.subTool === 'draw' && el.points && (
                      <svg className="w-full h-full overflow-visible pointer-events-none">
                        <polyline
                          fill="none"
                          stroke={el.color}
                          strokeWidth={2.2 * zoom}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={el.points.map((p) => `${(p.x - el.x) * zoom},${(p.y - el.y) * zoom}`).join(' ')}
                        />
                      </svg>
                    )}

                    {el.kind === 'shape' && (
                      <svg className="w-full h-full overflow-visible pointer-events-none">
                        {el.subTool === 'rect' && (
                          <rect x={0} y={0} width={el.w * zoom} height={el.h * zoom} stroke={el.strokeColor} strokeWidth={el.strokeWidth * zoom} fill={el.fillColor === 'none' ? 'none' : el.fillColor} opacity={el.opacity} />
                        )}
                        {el.subTool === 'ellipse' && (
                          <ellipse cx={(el.w * zoom) / 2} cy={(el.h * zoom) / 2} rx={(el.w * zoom) / 2} ry={(el.h * zoom) / 2} stroke={el.strokeColor} strokeWidth={el.strokeWidth * zoom} fill={el.fillColor === 'none' ? 'none' : el.fillColor} opacity={el.opacity} />
                        )}
                        {(el.subTool === 'line' || el.subTool === 'arrow') && (
                          <line x1={0} y1={0} x2={el.w * zoom} y2={el.h * zoom} stroke={el.strokeColor} strokeWidth={el.strokeWidth * zoom} opacity={el.opacity} />
                        )}
                      </svg>
                    )}

                    {/* Floating Move + Delete bar for selected text/elements (works even while editing!) */}
                    {isSel && (
                      <div
                        data-move-handle={el.id}
                        title="Drag to move"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          const pt = toPageCoords(e.clientX, e.clientY);
                          pointerStateRef.current = {
                            mode: 'move',
                            startX: pt.x,
                            startY: pt.y,
                            elId: el.id,
                            origX: el.x,
                            origY: el.y,
                          };
                        }}
                        className="absolute -top-7 left-0 z-30 flex items-center gap-1 rounded-md bg-blue-600 text-white px-2 py-0.5 text-[10px] font-semibold shadow cursor-grab active:cursor-grabbing select-none"
                      >
                        <span>⋮⋮ Move</span>
                        <button
                          type="button"
                          aria-label="Delete item"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setElements((arr) => arr.filter((x) => x.id !== el.id));
                            setSelectedId(null);
                            setEditingTextId((cur) => (cur === el.id ? null : cur));
                          }}
                          className="ml-1 rounded px-1 hover:bg-blue-700 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    )}

                    {/* Larger touch-friendly resize handle */}
                    {isSel && !isEditing && (
                      <div
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const pt = toPageCoords(e.clientX, e.clientY);
                          pointerStateRef.current = {
                            mode: 'resize',
                            startX: pt.x,
                            startY: pt.y,
                            elId: el.id,
                            origW: el.w,
                            origH: el.h,
                          };
                        }}
                        className="absolute -bottom-2.5 -right-2.5 h-5 w-5 sm:h-4 sm:w-4 cursor-se-resize rounded-full bg-blue-600 border-2 border-white shadow"
                      />
                    )}
                  </div>
                );
              })}

              {draftBox && (
                <div
                  className={`absolute pointer-events-none border-2 border-dashed ${
                    tool === 'redact' ? 'border-red-600 bg-black/50' : 'border-blue-500 bg-blue-500/10'
                  }`}
                  style={{
                    left: `${draftBox.x * zoom}px`,
                    top: `${draftBox.y * zoom}px`,
                    width: `${draftBox.w * zoom}px`,
                    height: `${draftBox.h * zoom}px`,
                  }}
                />
              )}

              {draftPoints.length > 1 && (
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  <polyline
                    fill="none"
                    stroke={annotateColor}
                    strokeWidth={2.2 * zoom}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={draftPoints.map((p) => `${p.x * zoom},${p.y * zoom}`).join(' ')}
                  />
                </svg>
              )}
            </div>
          </div>

          {/* Floating Page + Zoom Pill (always accessible on mobile & tablet, compact) */}
          <div className="lg:hidden sticky bottom-3 mt-4 z-20 flex items-center gap-1 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white/95 dark:bg-[#1b1b1e]/95 px-2 py-1 shadow-lg backdrop-blur text-xs">
            <button
              type="button"
              disabled={activePage <= 0}
              onClick={() => setActivePage((p) => Math.max(0, p - 1))}
              aria-label="Previous page"
              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-full disabled:opacity-30 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Icon name="left" className="w-4 h-4" />
            </button>
            <span className="px-1.5 font-mono text-[11px] font-semibold">
              {activePage + 1}/{numPages}
            </span>
            <button
              type="button"
              disabled={activePage >= numPages - 1}
              onClick={() => setActivePage((p) => Math.min(numPages - 1, p + 1))}
              aria-label="Next page"
              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-full disabled:opacity-30 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Icon name="right" className="w-4 h-4" />
            </button>

            <span className="mx-1 h-4 w-px bg-neutral-200 dark:bg-neutral-700" />

            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Icon name="minus" className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => fitPageToViewport()}
              aria-label="Fit to width"
              title="Fit to screen width"
              className="min-h-[34px] px-2 inline-flex items-center gap-1 rounded-full font-mono text-[11px] hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Icon name="fit" className="w-3.5 h-3.5" />
              <span>{Math.round(zoom * 100)}%</span>
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Icon name="plus" className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE / TABLET BOTTOM TOOL DOCK (< lg) */}
      <div className="lg:hidden shrink-0 z-30 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1b1b1e] pb-[env(safe-area-inset-bottom)]">
        {/* Expandable Mobile Tool Options Sheet */}
        {mobileOptionsOpen && (
          <div className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#16171b] px-3 py-3 max-h-[42dvh] overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold capitalize">{tool} Options</span>
              <button
                type="button"
                onClick={() => setMobileOptionsOpen(false)}
                className="min-h-[32px] px-2 text-xs font-semibold text-neutral-500 cursor-pointer"
              >
                Done
              </button>
            </div>
            {renderToolOptions()}
          </div>
        )}

        {/* Quick Context Strip on Mobile (active tool + Options button + Delete if selected) */}
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-neutral-100 dark:border-neutral-800/80 text-xs">
          <button
            type="button"
            onClick={() => setMobileOptionsOpen((v) => !v)}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 px-2.5 font-semibold text-neutral-700 dark:text-neutral-200 cursor-pointer"
          >
            <Icon name="sliders" className="w-3.5 h-3.5" />
            <span className="capitalize">{tool} Options</span>
          </button>
          <div className="flex items-center gap-2 text-[11px] text-neutral-500">
            {selectedEl && (
              <button
                type="button"
                onClick={() => {
                  setElements((arr) => arr.filter((x) => x.id !== selectedEl.id));
                  setSelectedId(null);
                }}
                className="min-h-[32px] inline-flex items-center gap-1 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 px-2.5 font-semibold cursor-pointer"
              >
                <Icon name="trash" className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}
            {autosaveLabel && <span>{autosaveLabel}</span>}
          </div>
        </div>

        {/* Scrollable 44px+ Thumb Tool Dock with pinned 'More' button always visible */}
        <div className="flex items-center gap-1 px-1.5 py-1.5">
          <div className="relative flex-1 min-w-0">
            <div className="flex items-center gap-1 overflow-x-auto snap-x snap-mandatory pr-4 no-scrollbar">
              {TOOL_BUTTONS.map((tb) => {
                const active = tool === tb.id;
                return (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => {
                      setTool(tb.id);
                      if (tb.id === 'sign' && !savedSigUrl) setSignModalOpen(true);
                    }}
                    className={`snap-start min-h-[48px] min-w-[56px] shrink-0 flex flex-col items-center justify-center gap-1 rounded-xl px-2 text-[10px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? tb.id === 'redact'
                          ? 'bg-red-600 text-white'
                          : 'bg-emerald-600 text-white'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <Icon name={tb.icon} className="w-4 h-4" />
                    <span>{tb.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-white dark:from-[#1b1b1e] to-transparent" />
          </div>
          <div className="shrink-0 pl-1 border-l border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className="min-h-[48px] min-w-[56px] flex flex-col items-center justify-center gap-1 rounded-xl px-2 text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 cursor-pointer"
            >
              <Icon name="more" className="w-4 h-4" />
              <span>More</span>
            </button>
          </div>
        </div>
      </div>

      {/* DESKTOP STATUS BAR */}
      <footer className="hidden lg:flex shrink-0 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1b1b1e] px-4 py-1.5 items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-neutral-700 dark:text-neutral-200">
            Page {activePage + 1} of {numPages}
          </span>
          <span>{formatBytes(session.current.byteLength)}</span>
          {elements.length > 0 && (
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {elements.length} pending edit{elements.length === 1 ? '' : 's'}
            </span>
          )}
          {autosaveLabel && <span>· {autosaveLabel}</span>}
        </div>
        <span>100% on-device — your files never leave this browser</span>
      </footer>

      {/* MORE TOOLS BOTTOM SHEET (Mobile) / MODAL (Desktop) */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4" onClick={() => setMoreOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-3xl rounded-t-2xl sm:rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1b1b1e] shadow-2xl max-h-[85dvh] flex flex-col pb-[env(safe-area-inset-bottom)]"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100 dark:border-neutral-800">
              <h2 className="text-sm font-bold">Document Tools &amp; Export</h2>
              <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close tools" className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer">
                <Icon name="close" className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-1.5 overflow-x-auto px-4 py-2.5 border-b border-neutral-100 dark:border-neutral-800 text-xs shrink-0">
              {(
                [
                  ['watermark', 'Watermark'],
                  ['headers', 'Numbers & Bates'],
                  ['security', 'Security & Repair'],
                  ['metadata', 'Metadata'],
                  ['ocr', 'OCR Scan'],
                  ['export', 'Export'],
                ] as Array<[MoreDrawerTab, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMoreTab(id)}
                  className={`min-h-[36px] shrink-0 rounded-lg px-3 font-semibold cursor-pointer ${
                    moreTab === id ? 'bg-emerald-600 text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 text-xs space-y-4">
              {moreTab === 'watermark' && (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className="space-y-1">
                      <span className="font-semibold block">Watermark Text</span>
                      <input value={wmText} onChange={(e) => setWmText(e.currentTarget.value)} className="input-field w-full min-h-[40px] text-xs" />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold block">Opacity ({Math.round(wmOpacity * 100)}%)</span>
                      <input type="range" min={0.05} max={0.8} step={0.05} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.currentTarget.value))} className="w-full mt-2" />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold block">Angle ({wmAngle}°)</span>
                      <input type="number" value={wmAngle} onChange={(e) => setWmAngle(Number(e.currentTarget.value))} className="input-field w-full min-h-[40px] text-xs" />
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => runDocAction('Added watermark', 'watermark', (b) => addWatermark(b, wmText, wmOpacity, wmAngle, 48))}
                    className="w-full sm:w-auto min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 font-bold cursor-pointer"
                  >
                    Apply Watermark
                  </button>
                </div>
              )}

              {moreTab === 'headers' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3.5">
                    <div className="font-bold">Page Numbers / Header &amp; Footer</div>
                    <input value={hfText} onChange={(e) => setHfText(e.currentTarget.value)} className="input-field w-full min-h-[40px] text-xs" placeholder="Page {n} of {total}" />
                    <select value={hfPos} onChange={(e) => setHfPos(e.currentTarget.value as any)} className="input-field w-full min-h-[40px] text-xs">
                      <option value="bottom-center">Bottom Center</option>
                      <option value="bottom-right">Bottom Right</option>
                      <option value="top-center">Top Center</option>
                      <option value="top-right">Top Right</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => runDocAction('Added page numbers', 'headers', (b) => addPageNumbersOrHeaders(b, hfText, hfPos))}
                      className="w-full min-h-[40px] rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      Add to All Pages
                    </button>
                  </div>
                  <div className="space-y-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3.5">
                    <div className="font-bold">Bates Numbering</div>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={batesPrefix} onChange={(e) => setBatesPrefix(e.currentTarget.value)} className="input-field min-h-[40px] text-xs" placeholder="Prefix" />
                      <input type="number" min={1} value={batesStart} onChange={(e) => setBatesStart(Number(e.currentTarget.value) || 1)} className="input-field min-h-[40px] text-xs" />
                    </div>
                    <button
                      type="button"
                      onClick={() => runDocAction('Applied Bates numbering', 'bates', (b) => addBatesNumbers(b, batesPrefix, batesStart, 6))}
                      className="w-full min-h-[40px] rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      Apply Bates Numbers
                    </button>
                  </div>
                </div>
              )}

              {moreTab === 'security' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3.5">
                    <div className="font-bold">Password Protect PDF</div>
                    <input type="password" value={protectUserPw} onChange={(e) => setProtectUserPw(e.currentTarget.value)} placeholder="Open password" className="input-field w-full min-h-[40px] text-xs" />
                    <input type="password" value={protectOwnerPw} onChange={(e) => setProtectOwnerPw(e.currentTarget.value)} placeholder="Owner password (optional)" className="input-field w-full min-h-[40px] text-xs" />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!protectUserPw.trim()) { showToast('Enter a password first.', 'err'); return; }
                        await runDocAction('Encrypted PDF', 'protect', (b) => protectPdfWithPassword(b, protectUserPw, protectOwnerPw));
                        setProtectUserPw('');
                        setProtectOwnerPw('');
                      }}
                      className="w-full min-h-[40px] rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      Protect with Password
                    </button>
                  </div>
                  <div className="space-y-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3.5">
                    <div className="font-bold">Structure &amp; Readability</div>
                    <button type="button" onClick={() => runDocAction('Flattened forms', 'flatten', (b) => flattenPdf(b, false))} className="w-full min-h-[40px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-semibold cursor-pointer">
                      Flatten Forms
                    </button>
                    <button type="button" onClick={() => runDocAction('Repaired PDF structure', 'repair', async (b) => (await repairPdf(b)).bytes)} className="w-full min-h-[40px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-semibold cursor-pointer">
                      Repair &amp; Optimize Structure
                    </button>
                    <button type="button" onClick={() => runDocAction('Inverted colors', 'invert', (b) => invertPdfColors(b))} className="w-full min-h-[40px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-semibold cursor-pointer">
                      Invert Colors (Dark Mode)
                    </button>
                  </div>
                </div>
              )}

              {moreTab === 'metadata' && (
                <div className="space-y-3">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input value={metaTitle} onChange={(e) => setMetaTitle(e.currentTarget.value)} placeholder="Document Title" className="input-field min-h-[40px] text-xs" />
                    <input value={metaAuthor} onChange={(e) => setMetaAuthor(e.currentTarget.value)} placeholder="Author" className="input-field min-h-[40px] text-xs" />
                    <input value={metaSubject} onChange={(e) => setMetaSubject(e.currentTarget.value)} placeholder="Subject" className="input-field min-h-[40px] text-xs" />
                    <input value={metaKeywords} onChange={(e) => setMetaKeywords(e.currentTarget.value)} placeholder="Keywords (comma separated)" className="input-field min-h-[40px] text-xs" />
                  </div>
                  <button
                    type="button"
                    onClick={() => runDocAction('Updated metadata', 'metadata', (b) => updatePdfMetadata(b, { title: metaTitle, author: metaAuthor, subject: metaSubject, keywords: metaKeywords }))}
                    className="w-full sm:w-auto min-h-[42px] rounded-xl bg-emerald-600 text-white px-5 font-bold cursor-pointer"
                  >
                    Save Metadata
                  </button>
                </div>
              )}

              {moreTab === 'ocr' && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <select value={ocrLang} onChange={(e) => setOcrLang(e.currentTarget.value)} className="input-field min-h-[40px] text-xs sm:w-40">
                      <option value="eng">English</option>
                      <option value="hin">Hindi</option>
                      <option value="spa">Spanish</option>
                      <option value="fra">French</option>
                      <option value="deu">German</option>
                      <option value="por">Portuguese</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        setBusyMsg('Starting optical text recognition…');
                        try {
                          const res = await runOcrAddTextLayer(session.current, activePage, ocrLang, (m) => setBusyMsg(m));
                          setSession((s) => (s ? pushSessionSnapshot(s, 'ocr', `OCR page ${activePage + 1}`, res.bytes) : s));
                          setOcrResultText(res.text);
                          showToast(`Added searchable text layer to page ${activePage + 1}.`);
                        } catch (e: any) {
                          showToast(e?.message || 'OCR failed.', 'err');
                        } finally {
                          setBusyMsg('');
                        }
                      }}
                      className="min-h-[42px] rounded-xl bg-emerald-600 text-white px-4 font-bold cursor-pointer"
                    >
                      Run OCR on Page {activePage + 1}
                    </button>
                  </div>
                  <p className="text-[11px] text-neutral-500">Preserves your scanned image and embeds an invisible selectable text layer.</p>
                  {ocrResultText && <textarea readOnly value={ocrResultText} rows={4} className="input-field w-full font-mono text-[11px]" />}
                </div>
              )}

              {moreTab === 'export' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      title: 'PDF to PNG Images (ZIP)',
                      badge: 'Exact',
                      badgeCls: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300',
                      desc: 'High-resolution PNG per page packaged in a ZIP.',
                      run: async () => {
                        setBusyMsg('Exporting PNG pages…');
                        try {
                          const zip = await exportPdfToImagesZip(session.current, 'png', 2);
                          downloadBlob(zip, `${stripExt(session.fileName)}-pages-png.zip`);
                          showToast('Downloaded PNG ZIP.');
                        } finally { setBusyMsg(''); }
                      },
                    },
                    {
                      title: 'PDF to Plain Text (.txt)',
                      badge: 'Exact',
                      badgeCls: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300',
                      desc: 'Clean UTF-8 text extracted page by page.',
                      run: async () => {
                        setBusyMsg('Extracting text…');
                        try {
                          const txt = await exportPdfToText(session.current);
                          downloadBlob(new Blob([txt], { type: 'text/plain' }), `${stripExt(session.fileName)}.txt`);
                          showToast('Downloaded plain text.');
                        } finally { setBusyMsg(''); }
                      },
                    },
                    {
                      title: 'PDF to Word (.docx)',
                      badge: 'Approx',
                      badgeCls: 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300',
                      desc: 'Text-focused Word export (layout is approximate).',
                      run: async () => {
                        setBusyMsg('Building Word document…');
                        try {
                          const blob = await exportPdfToDocx(session.current);
                          downloadBlob(blob, `${stripExt(session.fileName)}.docx`);
                          showToast('Downloaded Word document.');
                        } finally { setBusyMsg(''); }
                      },
                    },
                    {
                      title: 'PDF to PowerPoint (.pptx)',
                      badge: 'Visual',
                      badgeCls: 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300',
                      desc: 'Each PDF page rendered cleanly onto a 16:9 slide.',
                      run: async () => {
                        setBusyMsg('Building PowerPoint slides…');
                        try {
                          const blob = await exportPdfToPptx(session.current);
                          downloadBlob(blob, `${stripExt(session.fileName)}.pptx`);
                          showToast('Downloaded PowerPoint deck.');
                        } catch {
                          showToast('Could not build PowerPoint slides. Please retry.', 'err');
                        } finally { setBusyMsg(''); }
                      },
                    },
                  ].map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={item.run}
                      className="min-h-[72px] rounded-xl border border-neutral-200 dark:border-neutral-800 p-3.5 text-left hover:border-emerald-500 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span>{item.title}</span>
                        <span className={`rounded px-1.5 py-0.5 text-[10px] ${item.badgeCls}`}>{item.badge}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-neutral-500">{item.desc}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SIGNATURE BOTTOM SHEET (Mobile) / MODAL (Desktop) */}
      {signModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4" onClick={() => setSignModalOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1b1b1e] p-5 space-y-4 shadow-2xl pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Create Signature</h2>
              <button type="button" onClick={() => setSignModalOpen(false)} aria-label="Close" className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer">
                <Icon name="close" className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {(['draw', 'type', 'upload'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSignTab(t)}
                  className={`min-h-[40px] rounded-lg font-semibold capitalize cursor-pointer ${
                    signTab === t ? 'bg-emerald-600 text-white' : 'bg-neutral-100 dark:bg-neutral-800'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {signTab === 'draw' && (
              <div className="space-y-2">
                <canvas
                  ref={sigCanvasRef}
                  width={380}
                  height={150}
                  onPointerDown={(e) => {
                    sigDrawingRef.current = true;
                    const c = sigCanvasRef.current;
                    if (!c) return;
                    const r = c.getBoundingClientRect();
                    const scaleX = c.width / Math.max(1, r.width);
                    const scaleY = c.height / Math.max(1, r.height);
                    const ctx = c.getContext('2d');
                    if (!ctx) return;
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = 2.8;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo((e.clientX - r.left) * scaleX, (e.clientY - r.top) * scaleY);
                  }}
                  onPointerMove={(e) => {
                    if (!sigDrawingRef.current) return;
                    const c = sigCanvasRef.current;
                    if (!c) return;
                    const r = c.getBoundingClientRect();
                    const scaleX = c.width / Math.max(1, r.width);
                    const scaleY = c.height / Math.max(1, r.height);
                    const ctx = c.getContext('2d');
                    if (!ctx) return;
                    ctx.lineTo((e.clientX - r.left) * scaleX, (e.clientY - r.top) * scaleY);
                    ctx.stroke();
                  }}
                  onPointerUp={() => { sigDrawingRef.current = false; }}
                  onPointerLeave={() => { sigDrawingRef.current = false; }}
                  className="w-full h-36 rounded-xl border border-neutral-300 bg-white touch-none cursor-crosshair"
                />
                <button type="button" onClick={clearSigPad} className="text-xs font-medium text-neutral-500 hover:underline cursor-pointer">
                  Clear pad
                </button>
              </div>
            )}

            {signTab === 'type' && (
              <div className="space-y-2">
                <input value={typedSig} onChange={(e) => setTypedSig(e.currentTarget.value)} placeholder="Type your full name" className="input-field w-full min-h-[44px]" />
                <div className="h-24 rounded-xl border border-neutral-200 bg-white flex items-center justify-center px-4 text-3xl italic font-serif text-slate-900">
                  {typedSig || 'Your Signature'}
                </div>
              </div>
            )}

            {signTab === 'upload' && (
              <div className="py-2">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const f = e.currentTarget.files?.[0];
                    if (!f) return;
                    const r = new FileReader();
                    r.onload = () => {
                      setSavedSigUrl(String(r.result || ''));
                      setSignModalOpen(false);
                      showToast('Signature ready — tap the page to place it.');
                    };
                    r.readAsDataURL(f);
                  }}
                  className="text-xs w-full"
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSignModalOpen(false)} className="min-h-[42px] rounded-xl border border-neutral-300 dark:border-neutral-700 px-4 text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              {signTab !== 'upload' && (
                <button type="button" onClick={saveSignature} className="min-h-[42px] rounded-xl bg-emerald-600 text-white px-5 text-xs font-bold cursor-pointer">
                  Save Signature
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BUSY OVERLAY */}
      {busyMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="rounded-xl bg-white dark:bg-[#1b1b1e] px-5 py-3.5 text-sm font-semibold shadow-xl flex items-center gap-3">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
            <span>{busyMsg}</span>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          className={`fixed bottom-28 lg:bottom-10 right-4 left-4 sm:left-auto z-50 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg text-white text-center sm:text-left ${
            toast.kind === 'err' ? 'bg-red-600' : toast.kind === 'info' ? 'bg-blue-600' : 'bg-emerald-600'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
