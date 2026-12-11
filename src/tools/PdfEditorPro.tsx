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

const TOOL_BUTTONS: Array<{ id: EditorToolMode; label: string; icon: string; title: string }> = [
  { id: 'text', label: 'Text', icon: 'T', title: 'Edit existing text or add new text' },
  { id: 'link', label: 'Links', icon: '🔗', title: 'Add clickable web links' },
  { id: 'form', label: 'Forms', icon: '☑', title: 'Add fillable form fields' },
  { id: 'image', label: 'Images', icon: '🖼', title: 'Insert images or logos' },
  { id: 'sign', label: 'Sign', icon: '✍', title: 'Draw, type, or upload signature' },
  { id: 'whiteout', label: 'Whiteout', icon: '▭', title: 'Cover areas visually' },
  { id: 'annotate', label: 'Annotate', icon: '✎', title: 'Highlight, underline, draw, or add notes' },
  { id: 'shape', label: 'Shapes', icon: '◇', title: 'Draw rectangles, ellipses, lines, or arrows' },
  { id: 'redact', label: 'Redact', icon: '■', title: 'Permanently remove sensitive text and pixels' },
  { id: 'select', label: 'Select', icon: '↖', title: 'Select, move, or resize placed items' },
];

type MoreDrawerTab = 'watermark' | 'headers' | 'security' | 'metadata' | 'ocr' | 'export';

function uid(prefix = 'el'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function PdfEditorPro() {
  const [session, setSession] = useState<DocumentSession | null>(null);
  const [savedDraft, setSavedDraft] = useState<SavedDraftInfo | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [activePage, setActivePage] = useState(0);
  const [pageSize, setPageSize] = useState<{ w: number; h: number }>({ w: 595, h: 842 });
  const [zoom, setZoom] = useState(1.15);
  const [showSidebar, setShowSidebar] = useState(true);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [detectedLines, setDetectedLines] = useState<TextLine[]>([]);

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

  // Pending elements (uncommitted overlays on current session)
  const [elements, setElements] = useState<EditorElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);

  // Signature modal & saved signature
  const [signModalOpen, setSignModalOpen] = useState(false);
  const [signTab, setSignTab] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedSig, setTypedSig] = useState('');
  const [savedSigUrl, setSavedSigUrl] = useState<string | null>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigDrawingRef = useRef(false);

  // More tools modal/drawer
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

  // Refs for canvas & interaction
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const mergeInputRef = useRef<HTMLInputElement | null>(null);
  const pdfDocRef = useRef<any>(null);

  // Drag-create / drag-move / resize state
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

  const showToast = (text: string, kind: 'ok' | 'err' | 'info' = 'ok') => {
    setToast({ kind, text });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  // Check for autosaved draft on mount
  useEffect(() => {
    // The static loading skeleton in the .astro page goes away now that
    // the editor has mounted (it stays if JS never loads, so the page is
    // never a blank black area).
    document.getElementById('pdf-editor-pro-skeleton')?.remove();
    loadDraftFromStorage().then((d) => {
      if (d) setSavedDraft(d);
    });
  }, []);

  // Autosave current session to IndexedDB every 5s when dirty
  useEffect(() => {
    if (!session || !session.dirty) return;
    const timer = setTimeout(() => {
      saveDraftToStorage(session.fileName, session.current).then(() => {
        setAutosaveLabel(`Autosaved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      });
    }, 3000);
    return () => clearTimeout(timer);
  }, [session?.version]);

  // Keyboard shortcuts: Ctrl+Z, Ctrl+Y, Delete
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !inInput) {
        e.preventDefault();
        if (e.shiftKey) {
          setSession((s) => (s ? redoSession(s) : s));
        } else {
          setSession((s) => (s ? undoSession(s) : s));
        }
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

        // Render thumbnails progressively (first 24 immediately)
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
          const url = c.toDataURL('image/jpeg', 0.78);
          setThumbs((prev) => ({ ...prev, [i]: url }));
        }
      } catch (err: any) {
        if (!cancelled) showToast(err?.message || 'Could not open this PDF.', 'err');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [session?.version]);

  // Render active page + extract selectable text lines
  useEffect(() => {
    let cancelled = false;
    if (!session || numPages === 0) return;

    (async () => {
      try {
        const pdf = pdfDocRef.current || (await loadPdfJs(session.current));
        if (cancelled) return;
        const page = await pdf.getPage(activePage + 1);
        const vp1 = page.getViewport({ scale: 1 });
        setPageSize({ w: vp1.width, h: vp1.height });

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const vp = page.getViewport({ scale: zoom * dpr });
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = Math.max(1, Math.floor(vp.width));
          canvas.height = Math.max(1, Math.floor(vp.height));
          canvas.style.width = `${Math.round(vp1.width * zoom)}px`;
          canvas.style.height = `${Math.round(vp1.height * zoom)}px`;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport: vp }).promise;
          }
        }

        const extracted = await extractPageTextLines(session.current, activePage);
        if (!cancelled) setDetectedLines(extracted.lines);
      } catch {
        // Ignore transient render race
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [session?.version, numPages, activePage, zoom]);

  // --- File opening ---
  const openFile = async (file: File) => {
    setBusyMsg('Opening PDF…');
    try {
      const ab = await file.arrayBuffer();
      const bytes = new Uint8Array(ab);
      setSession(createSession(file.name, bytes));
      setElements([]);
      setSelectedId(null);
      setEditingTextId(null);
      setActivePage(0);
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
      setTool('text');
      showToast('Started a fresh blank PDF');
    } finally {
      setBusyMsg('');
    }
  };

  const handleResumeDraft = () => {
    if (!savedDraft) return;
    setSession(createSession(savedDraft.fileName, savedDraft.bytes));
    setElements([]);
    setActivePage(0);
    setSavedDraft(null);
    showToast(`Resumed ${savedDraft.fileName}`, 'info');
  };

  // --- Commit pending edits into PDF bytes ---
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
        const extra = res.removedCount > 0 ? ` (${res.removedCount} original text run(s) permanently replaced)` : '';
        showToast(`Changes applied cleanly${extra}.`);
      }
      if (downloadAfter) {
        const outName = `${stripExt(session.fileName)}-edited.pdf`;
        downloadBlob(new Blob([nextBytes], { type: 'application/pdf' }), outName);
      }
    } catch (e: any) {
      showToast(e?.message || 'Could not apply changes.', 'err');
    } finally {
      setBusyMsg('');
    }
  };

  // --- Coordinate conversion ---
  const toPageCoords = (clientX: number, clientY: number) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(pageSize.w, (clientX - rect.left) / zoom)),
      y: Math.max(0, Math.min(pageSize.h, (clientY - rect.top) / zoom)),
    };
  };

  // --- Pointer interactions on page overlay ---
  const onOverlayPointerDown = (e: PointerEvent) => {
    if (e.target !== overlayRef.current) return;
    setSelectedId(null);
    setEditingTextId(null);
    const pt = toPageCoords(e.clientX, e.clientY);

    if (tool === 'text') {
      const id = uid('txt');
      const newEl: EditorElement = {
        kind: 'text',
        id,
        pageIndex: activePage,
        x: pt.x,
        y: pt.y,
        w: 180,
        h: Math.max(22, fontSize * 1.4),
        text: 'Type text here',
        fontSize,
        fontFamily,
        bold,
        italic,
        color: textColor,
        bgColor: textBg,
        safetyMode: textSafetyMode,
      };
      setElements((arr) => [...arr, newEl]);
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
          w: 24,
          h: 24,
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
      const x = Math.min(st.startX, pt.x);
      const y = Math.min(st.startY, pt.y);
      const w = Math.max(6, Math.abs(pt.x - st.startX));
      const h = Math.max(6, Math.abs(pt.y - st.startY));
      setDraftBox({ x, y, w, h });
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
            ? {
                ...el,
                w: Math.max(16, (st.origW || 40) + dx),
                h: Math.max(14, (st.origH || 20) + dy),
              }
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
      const maxX = Math.max(...xs);
      const maxY = Math.max(...ys);
      const id = uid('draw');
      setElements((arr) => [
        ...arr,
        {
          kind: 'annotate',
          id,
          pageIndex: activePage,
          x: minX,
          y: minY,
          w: Math.max(10, maxX - minX),
          h: Math.max(10, maxY - minY),
          subTool: 'draw',
          color: annotateColor,
          opacity: 0.95,
          points: draftPoints,
        },
      ]);
      setSelectedId(id);
    } else if (st.mode === 'create' && draftBox && (draftBox.w > 8 || draftBox.h > 8)) {
      const id = uid(tool);
      if (tool === 'whiteout') {
        setElements((arr) => [...arr, { kind: 'whiteout', id, pageIndex: activePage, ...draftBox, fillColor: whiteoutColor }]);
      } else if (tool === 'redact') {
        setElements((arr) => [...arr, { kind: 'redact', id, pageIndex: activePage, ...draftBox, fillColor: '#000000' }]);
      } else if (tool === 'link') {
        setElements((arr) => [...arr, { kind: 'link', id, pageIndex: activePage, ...draftBox, url: linkUrl || 'https://' }]);
      } else if (tool === 'form') {
        setElements((arr) => [
          ...arr,
          {
            kind: 'form',
            id,
            pageIndex: activePage,
            ...draftBox,
            w: Math.max(formSub === 'checkbox' ? 18 : 90, draftBox.w),
            h: Math.max(formSub === 'checkbox' ? 18 : 22, draftBox.h),
            fieldType: formSub,
            fieldName: formFieldName || 'Field',
          },
        ]);
      } else if (tool === 'annotate') {
        setElements((arr) => [
          ...arr,
          {
            kind: 'annotate',
            id,
            pageIndex: activePage,
            ...draftBox,
            subTool: annotateSub,
            color: annotateColor,
            opacity: annotateOpacity,
          },
        ]);
      } else if (tool === 'shape') {
        setElements((arr) => [
          ...arr,
          {
            kind: 'shape',
            id,
            pageIndex: activePage,
            ...draftBox,
            subTool: shapeSub,
            strokeColor: shapeStroke,
            fillColor: shapeFill,
            strokeWidth: shapeWidth,
            opacity: shapeOpacity,
          },
        ]);
      }
      setSelectedId(id);
    }

    pointerStateRef.current = { mode: null, startX: 0, startY: 0 };
    setDraftBox(null);
    setDraftPoints([]);
  };

  // Click an existing detected PDF text line in Text mode -> inline edit!
  const onClickDetectedLine = (line: TextLine) => {
    if (tool !== 'text') return;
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
    const el: EditorElement = {
      kind: 'text',
      id,
      pageIndex: activePage,
      x: line.x,
      y: topY,
      w: Math.max(40, line.w + 24),
      h: Math.max(16, line.h + 4),
      text: line.text,
      fontSize: Math.round(line.fontSize),
      fontFamily,
      bold: Boolean(line.bold),
      italic: Boolean(line.italic),
      color: textColor,
      bgColor: textSafetyMode === 'cover' ? '#ffffff' : 'transparent',
      safetyMode: textSafetyMode,
      originalLine: line,
    };
    setElements((arr) => [...arr, el]);
    setSelectedId(id);
    setEditingTextId(id);
  };

  // Image upload handler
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
          {
            kind: 'image',
            id,
            pageIndex: activePage,
            x: 60,
            y: 80,
            w: maxW,
            h: Math.max(30, maxW * ratio),
            dataUrl,
          },
        ]);
        setSelectedId(id);
        showToast('Image placed — drag to move or resize.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Signature pad helpers
  const clearSigPad = () => {
    const c = sigCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, c.width, c.height);
  };

  const saveSignature = () => {
    if (signTab === 'draw') {
      const c = sigCanvasRef.current;
      if (!c) return;
      setSavedSigUrl(c.toDataURL('image/png'));
      setSignModalOpen(false);
      showToast('Signature ready — click anywhere on the page to place it.');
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
      showToast('Signature ready — click anywhere on the page to place it.');
    }
  };

  // Page Organizer actions (commit immediately to DocumentSession)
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

  // ============================================================
  // LANDING HERO (Sejda-style clean upload screen when no PDF open)
  // ============================================================
  if (!session) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <span>●</span> 100% Private On-Device Studio — Zero Uploads
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            PDF Editor Pro
          </h1>
          <p className="mx-auto max-w-2xl text-sm sm:text-base text-neutral-600 dark:text-neutral-400">
            Edit existing PDF text, fill &amp; create forms, sign, whiteout, permanently redact, run OCR on scans, organize pages, and convert — all right in your browser.
          </p>
        </div>

        {savedDraft && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 text-xs">
            <div>
              <span className="font-bold text-blue-800 dark:text-blue-200">Autosaved draft found:</span>{' '}
              <span className="font-mono">{savedDraft.fileName}</span>{' '}
              <span className="text-neutral-500">
                ({formatBytes(savedDraft.bytes.byteLength)} · saved {new Date(savedDraft.savedAt).toLocaleString()})
              </span>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={handleResumeDraft} className="btn-primary py-1.5 text-xs">
                Resume Draft
              </button>
              <button
                type="button"
                onClick={() => { clearDraftFromStorage(); setSavedDraft(null); }}
                className="btn-secondary py-1.5 text-xs"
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
          className={`mt-7 rounded-2xl border-2 border-dashed p-10 text-center transition-colors ${
            dragOver
              ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/20'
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
            className="inline-flex items-center gap-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-7 py-3.5 text-base shadow-sm transition-colors"
          >
            <span>Upload PDF file</span>
          </button>
          <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
            or drag &amp; drop a PDF here · Files stay on your device and never touch a server
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleStartBlank('a4')}
              className="btn-secondary py-1.5 text-xs"
            >
              + Start with blank A4 PDF
            </button>
            <button
              type="button"
              onClick={() => handleStartBlank('letter')}
              className="btn-secondary py-1.5 text-xs"
            >
              + Blank US Letter
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            { t: 'Edit Existing Text', d: 'Click any line in your PDF to edit directly with permanent content replacement or visual cover.' },
            { t: 'Forms, Links & Sign', d: 'Add fillable text fields, checkboxes, dropdowns, clickable links, images, and hand-drawn signatures.' },
            { t: 'Permanent Redaction & OCR', d: 'Destroy sensitive text and pixels permanently, or add a searchable text layer to scanned pages.' },
            { t: 'Full Document Suite', d: 'Reorder, rotate, duplicate, merge, watermark, Bates-number, password-protect, and export offline.' },
          ].map((c) => (
            <div key={c.t} className="rounded-xl border border-[#e6e7ea] dark:border-[#323238] bg-white dark:bg-[#1b1b1e] p-4 space-y-1">
              <div className="font-bold text-sm">{c.t}</div>
              <p className="text-neutral-500 dark:text-neutral-400 leading-relaxed">{c.d}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ============================================================
  // ACTIVE SEJDA-STYLE WORKSPACE
  // ============================================================
  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)] bg-neutral-100 dark:bg-[#111215]">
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

      {/* TOP SEJDA RIBBON */}
      <div className="sticky top-0 z-30 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1b1b1e] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          {/* File & Undo/Redo */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowSidebar((v) => !v)}
              title="Toggle page thumbnails"
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-2 py-1.5 text-xs font-semibold hover:border-blue-500"
            >
              ☰
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-semibold hover:border-blue-500"
            >
              Open
            </button>
            <button
              type="button"
              disabled={session.cursor <= 0}
              onClick={() => setSession((s) => (s ? undoSession(s) : s))}
              title="Undo (Ctrl+Z)"
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-2 py-1.5 text-xs font-semibold disabled:opacity-35 hover:border-blue-500"
            >
              ↶
            </button>
            <button
              type="button"
              disabled={session.cursor >= session.history.length - 1}
              onClick={() => setSession((s) => (s ? redoSession(s) : s))}
              title="Redo (Ctrl+Y)"
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-2 py-1.5 text-xs font-semibold disabled:opacity-35 hover:border-blue-500"
            >
              ↷
            </button>
            <span className="hidden md:inline-block max-w-[160px] truncate text-xs font-mono text-neutral-500 dark:text-neutral-400 pl-1">
              {session.fileName}
            </span>
          </div>

          {/* Sejda Tool Mode Strip */}
          <div className="flex flex-wrap items-center gap-1">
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
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? tb.id === 'redact'
                        ? 'bg-red-600 text-white'
                        : 'bg-emerald-600 text-white'
                      : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  <span className="text-[13px] leading-none">{tb.icon}</span>
                  <span className="hidden sm:inline">{tb.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition-colors ${
                moreOpen
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-neutral-200 dark:border-neutral-700 hover:border-blue-500'
              }`}
            >
              More Tools ▾
            </button>
          </div>

          {/* Zoom + Apply Changes CTA */}
          <div className="flex items-center gap-1.5">
            <div className="hidden lg:flex items-center rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                className="px-2 py-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                −
              </button>
              <span className="px-1.5 font-mono text-[11px]">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                className="px-2 py-1 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                +
              </button>
            </div>

            {elements.length > 0 && (
              <button
                type="button"
                onClick={() => commitPendingEdits(false)}
                className="rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-300 px-3 py-1.5 text-xs font-bold hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              >
                Apply ({elements.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => commitPendingEdits(true)}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 text-xs font-bold shadow-sm"
            >
              {elements.length > 0 ? 'Apply & Download' : 'Download PDF'}
            </button>
          </div>
        </div>

        {/* CONTEXTUAL SECONDARY BAR */}
        <div className="flex flex-wrap items-center gap-3 border-t border-neutral-100 dark:border-neutral-800/80 bg-neutral-50/90 dark:bg-[#16171b] px-3 py-1.5 text-xs">
          {tool === 'text' && (
            <>
              <div className="flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] p-0.5">
                <button
                  type="button"
                  onClick={() => setTextSafetyMode('permanent')}
                  className={`rounded px-2 py-0.5 text-[11px] font-semibold ${textSafetyMode === 'permanent' ? 'bg-emerald-600 text-white' : ''}`}
                >
                  Permanent Replace
                </button>
                <button
                  type="button"
                  onClick={() => setTextSafetyMode('cover')}
                  className={`rounded px-2 py-0.5 text-[11px] font-semibold ${textSafetyMode === 'cover' ? 'bg-amber-500 text-white' : ''}`}
                >
                  Cover Only
                </button>
              </div>
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.currentTarget.value as FontFamilyChoice)}
                className="rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-2 py-0.5 text-xs"
              >
                <option value="sans">Sans-Serif</option>
                <option value="serif">Serif</option>
                <option value="mono">Monospace</option>
              </select>
              <label className="flex items-center gap-1">
                Size
                <input
                  type="number"
                  min={7}
                  max={72}
                  value={fontSize}
                  onChange={(e) => setFontSize(Math.max(7, Math.min(72, Number(e.currentTarget.value) || 14)))}
                  className="w-14 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-1.5 py-0.5 text-xs"
                />
              </label>
              <button
                type="button"
                onClick={() => setBold((v) => !v)}
                className={`rounded border px-2 py-0.5 font-bold ${bold ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40' : 'border-neutral-300 dark:border-neutral-700'}`}
              >
                B
              </button>
              <button
                type="button"
                onClick={() => setItalic((v) => !v)}
                className={`rounded border px-2 py-0.5 italic ${italic ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40' : 'border-neutral-300 dark:border-neutral-700'}`}
              >
                I
              </button>
              <label className="flex items-center gap-1">
                Color
                <input type="color" value={textColor} onChange={(e) => setTextColor(e.currentTarget.value)} className="h-5 w-6 cursor-pointer rounded border-0" />
              </label>
              <span className="text-[11px] text-neutral-500">
                {textSafetyMode === 'permanent'
                  ? 'Click any highlighted line to replace original text permanently, or click blank space to add text.'
                  : 'Cover mode draws a background box over text (original text remains extractable — use Permanent Replace or Redact for sensitive data).'}
              </span>
            </>
          )}

          {tool === 'link' && (
            <>
              <label className="flex items-center gap-1.5 font-medium">
                Destination URL:
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.currentTarget.value)}
                  placeholder="https://example.com"
                  className="w-64 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-2 py-0.5 text-xs"
                />
              </label>
              <span className="text-[11px] text-neutral-500">Drag on the page to create a clickable link region.</span>
            </>
          )}

          {tool === 'form' && (
            <>
              {(['text', 'checkbox', 'dropdown'] as FormFieldSubTool[]).map((ft) => (
                <button
                  key={ft}
                  type="button"
                  onClick={() => setFormSub(ft)}
                  className={`rounded px-2.5 py-0.5 font-semibold capitalize ${formSub === ft ? 'bg-blue-600 text-white' : 'border border-neutral-300 dark:border-neutral-700'}`}
                >
                  {ft === 'text' ? 'Text Field' : ft === 'checkbox' ? 'Checkbox' : 'Dropdown'}
                </button>
              ))}
              <label className="flex items-center gap-1">
                Name:
                <input
                  value={formFieldName}
                  onChange={(e) => setFormFieldName(e.currentTarget.value)}
                  className="w-28 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-2 py-0.5 text-xs"
                />
              </label>
              <span className="text-[11px] text-neutral-500">Drag on the page to insert an interactive fillable field.</span>
            </>
          )}

          {tool === 'image' && (
            <>
              <button type="button" onClick={() => imgInputRef.current?.click()} className="btn-primary py-1 text-xs">
                Choose Image (PNG / JPG / SVG)
              </button>
              <span className="text-[11px] text-neutral-500">Click anywhere on the page or use the button to place an image.</span>
            </>
          )}

          {tool === 'sign' && (
            <>
              <button type="button" onClick={() => setSignModalOpen(true)} className="btn-primary py-1 text-xs">
                {savedSigUrl ? 'Create New Signature' : 'Create Signature'}
              </button>
              {savedSigUrl && (
                <div className="flex items-center gap-2">
                  <img src={savedSigUrl} alt="Saved signature" className="h-7 rounded border bg-white px-2 object-contain" />
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    Click anywhere on the page to stamp your signature.
                  </span>
                </div>
              )}
            </>
          )}

          {tool === 'whiteout' && (
            <>
              <label className="flex items-center gap-1">
                Fill:
                <input type="color" value={whiteoutColor} onChange={(e) => setWhiteoutColor(e.currentTarget.value)} className="h-5 w-6 rounded border-0" />
              </label>
              <span className="rounded bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                Visual cover only — for confidential data, use the Redact tool to permanently erase underlying text.
              </span>
            </>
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
                  className={`rounded px-2 py-0.5 font-semibold capitalize ${annotateSub === st ? 'bg-blue-600 text-white' : 'border border-neutral-300 dark:border-neutral-700'}`}
                >
                  {st}
                </button>
              ))}
              <input type="color" value={annotateColor} onChange={(e) => setAnnotateColor(e.currentTarget.value)} className="h-5 w-6 rounded border-0" />
              {annotateSub === 'note' && (
                <input
                  value={noteDefaultText}
                  onChange={(e) => setNoteDefaultText(e.currentTarget.value)}
                  placeholder="Sticky note text"
                  className="w-44 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-2 py-0.5 text-xs"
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
                  className={`rounded px-2 py-0.5 font-semibold capitalize ${shapeSub === sh ? 'bg-blue-600 text-white' : 'border border-neutral-300 dark:border-neutral-700'}`}
                >
                  {sh}
                </button>
              ))}
              <label className="flex items-center gap-1">
                Stroke <input type="color" value={shapeStroke} onChange={(e) => setShapeStroke(e.currentTarget.value)} className="h-5 w-6" />
              </label>
              <label className="flex items-center gap-1">
                Fill
                <select
                  value={shapeFill === 'none' ? 'none' : 'color'}
                  onChange={(e) => setShapeFill(e.currentTarget.value === 'none' ? 'none' : '#dbeafe')}
                  className="rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-1.5 py-0.5 text-xs"
                >
                  <option value="none">None</option>
                  <option value="color">Solid</option>
                </select>
                {shapeFill !== 'none' && <input type="color" value={shapeFill} onChange={(e) => setShapeFill(e.currentTarget.value)} className="h-5 w-6" />}
              </label>
              <label className="flex items-center gap-1">
                Width
                <input type="number" min={1} max={12} value={shapeWidth} onChange={(e) => setShapeWidth(Number(e.currentTarget.value) || 2)} className="w-12 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1b1b1e] px-1 py-0.5 text-xs" />
              </label>
            </>
          )}

          {tool === 'redact' && (
            <span className="rounded bg-red-100 dark:bg-red-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
              Permanent Redaction Mode — drag over sensitive text or regions. Underlying text and image pixels are permanently destroyed when you click Apply.
            </span>
          )}

          {tool === 'select' && (
            <span className="text-[11px] text-neutral-500">
              Click any placed element to move, resize (bottom-right handle), or press Delete to remove.
            </span>
          )}

          {selectedEl && (
            <div className="ml-auto flex items-center gap-2">
              {selectedEl.kind === 'link' && (
                <input
                  value={selectedEl.url}
                  onChange={(e) => {
                    const v = e.currentTarget.value;
                    setElements((arr) => arr.map((x) => (x.id === selectedEl.id && x.kind === 'link' ? { ...x, url: v } : x)));
                  }}
                  className="w-44 rounded border border-blue-400 bg-white dark:bg-[#1b1b1e] px-2 py-0.5 text-xs"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  setElements((arr) => arr.filter((x) => x.id !== selectedEl.id));
                  setSelectedId(null);
                }}
                className="rounded border border-red-300 text-red-600 dark:text-red-400 px-2 py-0.5 text-[11px] font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                Delete Item
              </button>
            </div>
          )}
        </div>
      </div>

      {/* MORE TOOLS DRAWER */}
      {moreOpen && (
        <div className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1b1b1e] px-4 py-4 shadow-md">
          <div className="mx-auto max-w-5xl">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex flex-wrap gap-1.5 text-xs">
                {(
                  [
                    ['watermark', 'Watermark'],
                    ['headers', 'Page Numbers & Bates'],
                    ['security', 'Protect, Flatten & Repair'],
                    ['metadata', 'Metadata'],
                    ['ocr', 'OCR Scan'],
                    ['export', 'Export & Convert'],
                  ] as Array<[MoreDrawerTab, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMoreTab(id)}
                    className={`rounded-lg px-3 py-1.5 font-semibold ${moreTab === id ? 'bg-blue-600 text-white' : 'bg-neutral-100 dark:bg-neutral-800'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setMoreOpen(false)} className="text-xs font-semibold text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200">
                ✕ Close
              </button>
            </div>

            <div className="pt-3 text-xs">
              {moreTab === 'watermark' && (
                <div className="flex flex-wrap items-end gap-3">
                  <label className="space-y-1">
                    <span className="font-semibold block">Watermark Text</span>
                    <input value={wmText} onChange={(e) => setWmText(e.currentTarget.value)} className="input-field py-1.5 text-xs w-52" />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold block">Opacity ({Math.round(wmOpacity * 100)}%)</span>
                    <input type="range" min={0.05} max={0.8} step={0.05} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.currentTarget.value))} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold block">Angle ({wmAngle}°)</span>
                    <input type="number" value={wmAngle} onChange={(e) => setWmAngle(Number(e.currentTarget.value))} className="input-field py-1.5 text-xs w-20" />
                  </label>
                  <button
                    type="button"
                    onClick={() => runDocAction('Added watermark', 'watermark', (b) => addWatermark(b, wmText, wmOpacity, wmAngle, 48))}
                    className="btn-primary py-1.5 text-xs"
                  >
                    Apply Watermark
                  </button>
                </div>
              )}

              {moreTab === 'headers' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                    <div className="font-bold">Page Numbers / Header &amp; Footer</div>
                    <div className="flex flex-wrap gap-2">
                      <input value={hfText} onChange={(e) => setHfText(e.currentTarget.value)} className="input-field py-1 text-xs flex-1" placeholder="Page {n} of {total}" />
                      <select value={hfPos} onChange={(e) => setHfPos(e.currentTarget.value as any)} className="input-field py-1 text-xs w-36">
                        <option value="bottom-center">Bottom Center</option>
                        <option value="bottom-right">Bottom Right</option>
                        <option value="top-center">Top Center</option>
                        <option value="top-right">Top Right</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => runDocAction('Added page numbers', 'headers', (b) => addPageNumbersOrHeaders(b, hfText, hfPos))}
                      className="btn-primary py-1.5 text-xs"
                    >
                      Add to All Pages
                    </button>
                  </div>
                  <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                    <div className="font-bold">Bates Numbering</div>
                    <div className="flex flex-wrap gap-2">
                      <input value={batesPrefix} onChange={(e) => setBatesPrefix(e.currentTarget.value)} className="input-field py-1 text-xs w-32" placeholder="Prefix" />
                      <input type="number" min={1} value={batesStart} onChange={(e) => setBatesStart(Number(e.currentTarget.value) || 1)} className="input-field py-1 text-xs w-24" />
                    </div>
                    <button
                      type="button"
                      onClick={() => runDocAction('Applied Bates numbering', 'bates', (b) => addBatesNumbers(b, batesPrefix, batesStart, 6))}
                      className="btn-primary py-1.5 text-xs"
                    >
                      Apply Bates Numbers
                    </button>
                  </div>
                </div>
              )}

              {moreTab === 'security' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                    <div className="font-bold">Password Protect PDF</div>
                    <div className="flex flex-wrap gap-2">
                      <input type="password" value={protectUserPw} onChange={(e) => setProtectUserPw(e.currentTarget.value)} placeholder="Open password" className="input-field py-1 text-xs flex-1" />
                      <input type="password" value={protectOwnerPw} onChange={(e) => setProtectOwnerPw(e.currentTarget.value)} placeholder="Owner password (optional)" className="input-field py-1 text-xs flex-1" />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!protectUserPw.trim()) { showToast('Enter a password first.', 'err'); return; }
                        await runDocAction('Encrypted PDF', 'protect', (b) => protectPdfWithPassword(b, protectUserPw, protectOwnerPw));
                        setProtectUserPw('');
                        setProtectOwnerPw('');
                      }}
                      className="btn-primary py-1.5 text-xs"
                    >
                      Protect with Password
                    </button>
                  </div>
                  <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                    <div className="font-bold">Structure &amp; Readability</div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => runDocAction('Flattened forms', 'flatten', (b) => flattenPdf(b, false))} className="btn-secondary py-1.5 text-xs">
                        Flatten Forms
                      </button>
                      <button
                        type="button"
                        onClick={() => runDocAction('Repaired PDF structure', 'repair', async (b) => (await repairPdf(b)).bytes)}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        Repair &amp; Optimize
                      </button>
                      <button type="button" onClick={() => runDocAction('Inverted colors', 'invert', (b) => invertPdfColors(b))} className="btn-secondary py-1.5 text-xs">
                        Invert Colors (Dark Mode)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {moreTab === 'metadata' && (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <input value={metaTitle} onChange={(e) => setMetaTitle(e.currentTarget.value)} placeholder="Document Title" className="input-field py-1.5 text-xs" />
                  <input value={metaAuthor} onChange={(e) => setMetaAuthor(e.currentTarget.value)} placeholder="Author" className="input-field py-1.5 text-xs" />
                  <input value={metaSubject} onChange={(e) => setMetaSubject(e.currentTarget.value)} placeholder="Subject" className="input-field py-1.5 text-xs" />
                  <input value={metaKeywords} onChange={(e) => setMetaKeywords(e.currentTarget.value)} placeholder="Keywords (comma separated)" className="input-field py-1.5 text-xs" />
                  <div className="sm:col-span-2 lg:col-span-4">
                    <button
                      type="button"
                      onClick={() => runDocAction('Updated metadata', 'metadata', (b) => updatePdfMetadata(b, { title: metaTitle, author: metaAuthor, subject: metaSubject, keywords: metaKeywords }))}
                      className="btn-primary py-1.5 text-xs"
                    >
                      Save Metadata
                    </button>
                  </div>
                </div>
              )}

              {moreTab === 'ocr' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-1.5 font-semibold">
                      Language:
                      <select value={ocrLang} onChange={(e) => setOcrLang(e.currentTarget.value)} className="input-field py-1 text-xs w-36">
                        <option value="eng">English</option>
                        <option value="hin">Hindi</option>
                        <option value="spa">Spanish</option>
                        <option value="fra">French</option>
                        <option value="deu">German</option>
                        <option value="por">Portuguese</option>
                      </select>
                    </label>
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
                      className="btn-primary py-1.5 text-xs"
                    >
                      Run OCR on Current Page (Page {activePage + 1})
                    </button>
                    <span className="text-[11px] text-neutral-500">
                      Preserves your original scanned image and embeds an invisible selectable text layer.
                    </span>
                  </div>
                  {ocrResultText && (
                    <textarea readOnly value={ocrResultText} rows={4} className="input-field w-full font-mono text-[11px]" />
                  )}
                </div>
              )}

              {moreTab === 'export' && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <button
                    type="button"
                    onClick={async () => {
                      setBusyMsg('Exporting pages as PNG…');
                      try {
                        const zip = await exportPdfToImagesZip(session.current, 'png', 2);
                        downloadBlob(zip, `${stripExt(session.fileName)}-pages-png.zip`);
                        showToast('Downloaded PNG pages ZIP.');
                      } finally { setBusyMsg(''); }
                    }}
                    className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 text-left hover:border-blue-500"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>PDF → PNG Images</span>
                      <span className="rounded bg-emerald-100 dark:bg-emerald-950 px-1.5 py-0.5 text-[10px] text-emerald-700 dark:text-emerald-300">Exact</span>
                    </div>
                    <p className="mt-1 text-[11px] text-neutral-500">High-resolution PNG per page inside a ZIP archive.</p>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      setBusyMsg('Extracting text…');
                      try {
                        const txt = await exportPdfToText(session.current);
                        downloadBlob(new Blob([txt], { type: 'text/plain' }), `${stripExt(session.fileName)}.txt`);
                        showToast('Downloaded plain text.');
                      } finally { setBusyMsg(''); }
                    }}
                    className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 text-left hover:border-blue-500"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>PDF → Plain Text</span>
                      <span className="rounded bg-emerald-100 dark:bg-emerald-950 px-1.5 py-0.5 text-[10px] text-emerald-700 dark:text-emerald-300">Exact</span>
                    </div>
                    <p className="mt-1 text-[11px] text-neutral-500">Clean UTF-8 text extracted page by page.</p>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      setBusyMsg('Building Word document…');
                      try {
                        const blob = await exportPdfToDocx(session.current);
                        downloadBlob(blob, `${stripExt(session.fileName)}.docx`);
                        showToast('Downloaded Word (.docx) document.');
                      } finally { setBusyMsg(''); }
                    }}
                    className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 text-left hover:border-blue-500"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>PDF → Word (.docx)</span>
                      <span className="rounded bg-amber-100 dark:bg-amber-950 px-1.5 py-0.5 text-[10px] text-amber-700 dark:text-amber-300">Approx</span>
                    </div>
                    <p className="mt-1 text-[11px] text-neutral-500">Text-focused Word export (layout is approximate).</p>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      setBusyMsg('Building PowerPoint slides…');
                      try {
                        const blob = await exportPdfToPptx(session.current);
                        downloadBlob(blob, `${stripExt(session.fileName)}.pptx`);
                        showToast('Downloaded PowerPoint (.pptx) deck.');
                      } finally { setBusyMsg(''); }
                    }}
                    className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 text-left hover:border-blue-500"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>PDF → PowerPoint</span>
                      <span className="rounded bg-amber-100 dark:bg-amber-950 px-1.5 py-0.5 text-[10px] text-amber-700 dark:text-amber-300">Visual</span>
                    </div>
                    <p className="mt-1 text-[11px] text-neutral-500">Each PDF page rendered cleanly onto a 16:9 slide.</p>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MAIN WORKSPACE BODY */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT THUMBNAIL RAIL */}
        {showSidebar && (
          <aside className="w-44 shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#17181c] flex flex-col">
            <div className="p-2 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-neutral-500">
              <span>Pages ({numPages})</span>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2.5 max-h-[calc(100vh-210px)]">
              {Array.from({ length: numPages }, (_, idx) => (
                <div
                  key={idx}
                  onClick={() => setActivePage(idx)}
                  className={`cursor-pointer rounded-xl border p-1.5 transition-colors ${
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
                  <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-neutral-500">
                    <span>#{idx + 1}</span>
                    <div className="flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button type="button" title="Move up" disabled={idx === 0} onClick={() => runDocAction('Moved page up', 'move', (b) => pageMove(b, idx, -1))} className="px-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-30">↑</button>
                      <button type="button" title="Move down" disabled={idx === numPages - 1} onClick={() => runDocAction('Moved page down', 'move', (b) => pageMove(b, idx, 1))} className="px-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-30">↓</button>
                      <button type="button" title="Rotate 90°" onClick={() => runDocAction('Rotated page', 'rotate', (b) => pageRotate(b, idx, 90))} className="px-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700">↻</button>
                      <button type="button" title="Duplicate" onClick={() => runDocAction('Duplicated page', 'dup', (b) => pageDuplicate(b, idx))} className="px-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700">⧉</button>
                      <button type="button" title="Delete page" disabled={numPages <= 1} onClick={() => runDocAction('Deleted page', 'del', (b) => pageDelete(b, idx))} className="px-1 rounded text-red-500 hover:bg-red-100 dark:hover:bg-red-950/40 disabled:opacity-30">✕</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5">
              <button
                type="button"
                onClick={() => runDocAction('Inserted blank page', 'insert-blank', (b) => pageInsertBlank(b, activePage))}
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 py-1.5 text-[11px] font-semibold hover:border-blue-500"
              >
                + Insert Blank Page
              </button>
              <button
                type="button"
                onClick={() => mergeInputRef.current?.click()}
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 py-1.5 text-[11px] font-semibold hover:border-blue-500"
              >
                + Merge Another PDF
              </button>
            </div>
          </aside>
        )}

        {/* MAIN DOCUMENT VIEWPORT */}
        <div className="flex-1 overflow-auto p-6 flex flex-col items-center">
          <div
            className="relative shadow-xl rounded bg-white select-none"
            style={{
              width: `${Math.round(pageSize.w * zoom)}px`,
              height: `${Math.round(pageSize.h * zoom)}px`,
            }}
          >
            <canvas ref={canvasRef} className="block rounded" />

            {/* INTERACTIVE OVERLAY LAYER */}
            <div
              ref={overlayRef}
              onPointerDown={onOverlayPointerDown}
              onPointerMove={onOverlayPointerMove}
              onPointerUp={onOverlayPointerUp}
              className="absolute inset-0 touch-none"
              style={{
                cursor:
                  tool === 'text'
                    ? 'text'
                    : tool === 'select'
                    ? 'default'
                    : 'crosshair',
              }}
            >
              {/* Sejda-style clickable existing PDF text line hitboxes in Text mode */}
              {tool === 'text' &&
                detectedLines.map((line) => {
                  const topY = Math.max(0, pageSize.h - (line.y + line.h));
                  const alreadyEdited = pageElements.some(
                    (el) => el.kind === 'text' && el.originalLine?.id === line.id
                  );
                  if (alreadyEdited) return null;
                  return (
                    <div
                      key={line.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onClickDetectedLine(line);
                      }}
                      title="Click to edit this text"
                      className="absolute rounded-sm border border-transparent hover:border-blue-500 hover:bg-blue-500/10 transition-colors cursor-text"
                      style={{
                        left: `${line.x * zoom}px`,
                        top: `${topY * zoom}px`,
                        width: `${Math.max(12, line.w * zoom)}px`,
                        height: `${Math.max(12, line.h * zoom)}px`,
                      }}
                    />
                  );
                })}

              {/* Placed elements on current page */}
              {pageElements.map((el) => {
                const isSel = el.id === selectedId;
                const isEditing = el.id === editingTextId;
                return (
                  <div
                    key={el.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedId(el.id);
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
                          value={el.text}
                          onChange={(e) => {
                            const val = e.currentTarget.value;
                            setElements((arr) => arr.map((x) => (x.id === el.id && x.kind === 'text' ? { ...x, text: val } : x)));
                          }}
                          onBlur={() => setEditingTextId(null)}
                          className="w-full h-full resize-none border border-blue-500 bg-white/95 px-1 outline-none"
                          style={{
                            fontSize: `${el.fontSize * zoom}px`,
                            fontWeight: el.bold ? 700 : 400,
                            fontStyle: el.italic ? 'italic' : 'normal',
                            fontFamily: el.fontFamily === 'serif' ? 'Georgia, serif' : el.fontFamily === 'mono' ? 'monospace' : 'Inter, sans-serif',
                            color: el.color,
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
                            backgroundColor: el.originalLine ? '#ffffff' : el.bgColor || 'transparent',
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
                      <div className="w-full h-full bg-indigo-50/80 border border-indigo-500 flex items-center px-1.5 text-[10px] text-indigo-800 font-mono">
                        {el.fieldType === 'checkbox' ? '☐' : el.fieldType === 'dropdown' ? `${el.fieldName} ▾` : el.fieldName}
                      </div>
                    )}

                    {el.kind === 'annotate' && el.subTool === 'highlight' && (
                      <div className="w-full h-full" style={{ backgroundColor: el.color, opacity: el.opacity }} />
                    )}
                    {el.kind === 'annotate' && el.subTool === 'strikethrough' && (
                      <div className="w-full h-full flex items-center">
                        <div className="w-full h-0.5" style={{ backgroundColor: el.color }} />
                      </div>
                    )}
                    {el.kind === 'annotate' && el.subTool === 'underline' && (
                      <div className="w-full h-full flex items-end">
                        <div className="w-full h-0.5" style={{ backgroundColor: el.color }} />
                      </div>
                    )}
                    {el.kind === 'annotate' && el.subTool === 'note' && (
                      <div
                        title={el.noteText}
                        className="w-full h-full rounded bg-yellow-200 border border-yellow-600 flex items-center justify-center text-xs shadow"
                      >
                        💬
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
                          <rect
                            x={0}
                            y={0}
                            width={el.w * zoom}
                            height={el.h * zoom}
                            stroke={el.strokeColor}
                            strokeWidth={el.strokeWidth * zoom}
                            fill={el.fillColor === 'none' ? 'none' : el.fillColor}
                            opacity={el.opacity}
                          />
                        )}
                        {el.subTool === 'ellipse' && (
                          <ellipse
                            cx={(el.w * zoom) / 2}
                            cy={(el.h * zoom) / 2}
                            rx={(el.w * zoom) / 2}
                            ry={(el.h * zoom) / 2}
                            stroke={el.strokeColor}
                            strokeWidth={el.strokeWidth * zoom}
                            fill={el.fillColor === 'none' ? 'none' : el.fillColor}
                            opacity={el.opacity}
                          />
                        )}
                        {(el.subTool === 'line' || el.subTool === 'arrow') && (
                          <line
                            x1={0}
                            y1={0}
                            x2={el.w * zoom}
                            y2={el.h * zoom}
                            stroke={el.strokeColor}
                            strokeWidth={el.strokeWidth * zoom}
                            opacity={el.opacity}
                          />
                        )}
                      </svg>
                    )}

                    {/* Resize handle */}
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
                        className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-se-resize rounded-full bg-blue-600 border-2 border-white shadow"
                      />
                    )}
                  </div>
                );
              })}

              {/* Live drag-create preview box */}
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

              {/* Live freehand stroke preview */}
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
        </div>
      </div>

      {/* BOTTOM STATUS BAR */}
      <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1b1b1e] px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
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
        <div className="flex items-center gap-2">
          <span>100% on-device — your files never leave this browser</span>
        </div>
      </div>

      {/* SIGNATURE MODAL */}
      {signModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1b1b1e] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Create Signature</h2>
              <button type="button" onClick={() => setSignModalOpen(false)} className="text-xs text-neutral-500">✕</button>
            </div>
            <div className="flex gap-2 text-xs">
              {(['draw', 'type', 'upload'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSignTab(t)}
                  className={`rounded-lg px-3 py-1.5 font-semibold capitalize ${signTab === t ? 'bg-emerald-600 text-white' : 'bg-neutral-100 dark:bg-neutral-800'}`}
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
                  height={140}
                  onPointerDown={(e) => {
                    sigDrawingRef.current = true;
                    const c = sigCanvasRef.current;
                    if (!c) return;
                    const r = c.getBoundingClientRect();
                    const ctx = c.getContext('2d');
                    if (!ctx) return;
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = 2.6;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(e.clientX - r.left, e.clientY - r.top);
                  }}
                  onPointerMove={(e) => {
                    if (!sigDrawingRef.current) return;
                    const c = sigCanvasRef.current;
                    if (!c) return;
                    const r = c.getBoundingClientRect();
                    const ctx = c.getContext('2d');
                    if (!ctx) return;
                    ctx.lineTo(e.clientX - r.left, e.clientY - r.top);
                    ctx.stroke();
                  }}
                  onPointerUp={() => { sigDrawingRef.current = false; }}
                  onPointerLeave={() => { sigDrawingRef.current = false; }}
                  className="w-full h-36 rounded-xl border border-neutral-300 bg-white touch-none cursor-crosshair"
                />
                <button type="button" onClick={clearSigPad} className="text-xs text-neutral-500 hover:underline">
                  Clear pad
                </button>
              </div>
            )}

            {signTab === 'type' && (
              <div className="space-y-2">
                <input
                  value={typedSig}
                  onChange={(e) => setTypedSig(e.currentTarget.value)}
                  placeholder="Type your full name"
                  className="input-field w-full"
                />
                <div className="h-24 rounded-xl border border-neutral-200 bg-white flex items-center justify-center px-4 text-3xl italic font-serif text-slate-900">
                  {typedSig || 'Your Signature'}
                </div>
              </div>
            )}

            {signTab === 'upload' && (
              <div className="space-y-2">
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
                      showToast('Signature image loaded — click the page to place it.');
                    };
                    r.readAsDataURL(f);
                  }}
                  className="text-xs"
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSignModalOpen(false)} className="btn-secondary text-xs">Cancel</button>
              {signTab !== 'upload' && (
                <button type="button" onClick={saveSignature} className="btn-primary text-xs">Save Signature</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BUSY OVERLAY */}
      {busyMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="rounded-xl bg-white dark:bg-[#1b1b1e] px-5 py-3.5 text-sm font-semibold shadow-xl flex items-center gap-3">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
            <span>{busyMsg}</span>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          className={`fixed bottom-10 right-4 z-50 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg text-white ${
            toast.kind === 'err' ? 'bg-red-600' : toast.kind === 'info' ? 'bg-blue-600' : 'bg-emerald-600'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
