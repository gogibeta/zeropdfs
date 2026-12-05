import { PDF_EDIT_ALIAS } from '../lib/slugAliases';
import React, { useRef, useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import {
  addWatermark,
  addPageNumbersOrHeaders,
  addBatesNumbers,
  flattenPdf,
  invertPdfColors,
  applyDestructiveRedaction,
  loadPdfJs,
} from '../lib/pdfEngine';
import { signPdfCryptographically, inspectPdfSignatures, type PdfSignatureReport } from '../lib/pdfCryptoSign';
import { groupTextItemsIntoLines, removeTextInDoc, type TextLine } from '../lib/pdfTextEdit';
import { processImageCanvas } from '../lib/imageEngine';
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';

export default function EditAnnotateTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_EDIT_ALIAS[tool.slug] || tool.slug;

  const [files, setFiles] = useState<File[]>([]);
  const { busy, begin: beginJob, end: endJob } = useBusyJob();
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
  // Click-placed overlays per page (add text / rectangle / highlight /
  // whiteout) — the path that makes image-only pages editable.
  type EditOverlay = { id: number; kind: 'text' | 'rect' | 'highlight' | 'whiteout'; x: number; y: number; w: number; h: number; text: string; size: number };
  const [overlaysByPage, setOverlaysByPage] = useState<Record<number, EditOverlay[]>>({});
  const [toolMode, setToolMode] = useState<'select' | 'add-text' | 'rect' | 'highlight' | 'whiteout'>('select');
  const [overlayText, setOverlayText] = useState('New text');
  const overlaySeq = useRef(1);
  const totalEdits = Object.values(editsByPage).reduce((n, p) => n + Object.keys(p).length, 0)
    + Object.values(overlaysByPage).reduce((n, o) => n + o.length, 0);

  const loadEditPage = async (file: File, pageNum: number) => {
    try {
      const doc = await loadPdfJs(new Uint8Array(await file.arrayBuffer()));
      setPdfPageCount(doc.numPages);
      const pNum = Math.max(1, Math.min(doc.numPages, pageNum));
      const page = await doc.getPage(pNum);
      const vp = page.getViewport({ scale: 1.35 });
      const origVp = page.getViewport({ scale: 1.0 });
      if (editCanvasRef.current) {
        editCanvasRef.current.width = vp.width;
        editCanvasRef.current.height = vp.height;
        await page.render({ canvasContext: editCanvasRef.current.getContext('2d')!, viewport: vp }).promise;
      }
      const tc = await page.getTextContent();
      // Group the raw items into LINES by baseline (Sejda-style: one click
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
      // Re-apply this page's stored edits (kept across page changes).
      const stored = editsRef.current[pNum] || {};
      const kept = Object.keys(stored).length;
      const runsWithEdits = runs.map((r) => stored[r.id] !== undefined ? { ...r, str: stored[r.id], edited: stored[r.id] !== r.orig } : r);
      setEditPageSize({ w: origVp.width, h: origVp.height });
      setPdfTextRuns(runsWithEdits);
      setIsImagePage(runs.length === 0);
      setSelectedRunId(runs.length ? runs[0].id : null);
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

  const findRedact = async () => {
    if (!files[0] || !redSearch.trim()) return;
    try {
      const pdf = await loadPdfJs(new Uint8Array(await files[0].arrayBuffer()));
      const q = redSearch.trim().toLowerCase();
      const found: Array<{ page: number; xPct: number; yPct: number; wPct: number; hPct: number; text: string }> = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 1 });
        const tc = await page.getTextContent();
        for (const item of tc.items as any[]) {
          if (!item.str || !item.str.toLowerCase().includes(q)) continue;
          const x = item.transform[4];
          const y = item.transform[5];
          const w = Math.max(20, item.width || item.str.length * 8);
          const h = Math.max(12, Math.abs(item.transform[3]) || 14);
          found.push({
            page: i,
            xPct: Math.max(0, ((x - 2) / vp.width) * 100),
            yPct: Math.max(0, ((vp.height - y - h - 2) / vp.height) * 100),
            wPct: Math.min(100, ((w + 4) / vp.width) * 100),
            hPct: Math.min(100, ((h + 6) / vp.height) * 100),
            text: item.str.trim().slice(0, 60),
          });
        }
      }
      setRedMatches(found);
      setStatus(found.length ? `Found ${found.length} match(es) for "${redSearch.trim()}". Click one to load its redaction box.` : `No matches for "${redSearch.trim()}".`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const onCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (toolMode === 'select' || !files[0]) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const { w: pageW, h: pageH } = editPageSize;
    const x = ((e.clientX - rect.left) / rect.width) * pageW;
    const y = (1 - (e.clientY - rect.top) / rect.height) * pageH;
    const id = overlaySeq.current++;
    const base = { id, x: Math.max(0, x), y: Math.max(0, Math.min(pageH, y)), text: overlayText, size: 12 };
    const ov: EditOverlay = toolMode === 'add-text'
      ? { ...base, kind: 'text', w: 200, h: 24 }
      : toolMode === 'rect'
      ? { ...base, kind: 'rect', w: 180, h: 60, text: '' }
      : toolMode === 'highlight'
      ? { ...base, kind: 'highlight', w: 180, h: 24, text: '' }
      : { ...base, kind: 'whiteout', w: 180, h: 24, text: '' };
    setOverlaysByPage((prev) => ({ ...prev, [editPage]: [...(prev[editPage] || []), ov] }));
    setStatus((s) => (s.startsWith('Applied') ? '' : s));
  };

  const undoLast = () => {
    const ovs = overlaysByPage[editPage] || [];
    if (ovs.length) {
      setOverlaysByPage((prev) => ({ ...prev, [editPage]: ovs.slice(0, -1) }));
      return;
    }
    const pageEdits = editsByPage[editPage] || {};
    const ids = Object.keys(pageEdits);
    if (!ids.length) return;
    const lastId = Number(ids[ids.length - 1]);
    setPdfTextRuns((prev) => prev.map((r) => (r.id === lastId ? { ...r, str: r.orig, edited: false } : r)));
    setEditsByPage((prev) => {
      const page = { ...(prev[editPage] || {}) };
      delete page[lastId];
      editsRef.current = { ...editsRef.current, [editPage]: page };
      return { ...prev, [editPage]: page };
    });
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
  const [inkChoice, setInkChoice] = useState<'black' | 'blue' | 'red' | 'violet'>('blue');
  const [tolerance, setTolerance] = useState(45);
  const [thumbPreview, setThumbPreview] = useState('');

  // Form fields
  const [formFields, setFormFields] = useState<Array<{ name: string; value: string }>>([]);
  const [lockForm, setLockForm] = useState(true);

  const onFileLoad = async (selected: File[]) => {
    setFiles(selected);
    setStatus('');
    setError('');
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
      setOverlaysByPage({});
      setPdfTextRuns([]);
      setEditPage(1);
      await loadEditPage(selected[0], 1);
    }
    if (slug === 'fill-pdf-form' && selected[0]) {
      try {
        const doc = await PDFDocument.load(new Uint8Array(await selected[0].arrayBuffer()), { ignoreEncryption: true });
        const form = doc.getForm();
        const fields = form.getFields().map((f) => ({ name: f.getName(), value: '' }));
        setFormFields(fields);
        if (!fields.length) setStatus('No interactive AcroForm fields detected — you can still flatten or use Free PDF Editor.');
      } catch (e) {
        setError((e as Error).message);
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
        saveBlob(res.blob, `${stripExt(files[0].name)}_thumbmark_${inkChoice}.png`);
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
        let applied = 0;
        let removedLines = 0;
        const fallbackLines: string[] = [];
        let nonLatinLines = 0;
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
              if (newStr === undefined || newStr === line.text) continue;
              // TRUE edit (Sejda-style): remove the old line from the page
              // content stream first, then draw the replacement. The old
              // text is genuinely gone from the file — not painted over.
              const rep = await removeTextInDoc(doc, pNum - 1, { x: line.x, y: line.y, w: line.w, h: line.h });
              if (rep.removedGlyphs > 0) removedLines++;
              else {
                // Removal found nothing (unusual font/encoding) — fall back
                // to covering the line, and SAY SO in the status.
                fallbackLines.push(line.text);
                const padW = Math.max(line.w, font.widthOfTextAtSize(newStr.replace(/[^\x20-\x7E]/g, ' '), line.fontSize)) + 4;
                p.drawRectangle({ x: line.x - 1, y: line.baseline - line.fontSize * 0.22, width: padW, height: line.h * 1.15, color: rgb(1, 1, 1) });
              }
              if (newStr.trim()) {
                if (/[^\x20-\x7E]/.test(newStr)) {
                  nonLatinLines++;
                  const png = renderTextPng(newStr, line.fontSize);
                  const img = await doc.embedPng(png.bytes);
                  p.drawImage(img, { x: line.x, y: line.baseline - line.fontSize * 0.25, width: png.w, height: png.h });
                } else {
                  p.drawText(newStr, { x: line.x, y: line.baseline, size: line.fontSize, font, color: rgb(0, 0, 0) });
                }
              }
              applied++;
            }
          }
          for (const ov of overlaysByPage[pNum] || []) {
            if (ov.kind === 'whiteout') {
              p.drawRectangle({ x: ov.x, y: ov.y, width: ov.w, height: ov.h, color: rgb(1, 1, 1) });
            } else if (ov.kind === 'highlight') {
              p.drawRectangle({ x: ov.x, y: ov.y, width: ov.w, height: ov.h, color: rgb(1, 0.95, 0.4), opacity: 0.5 });
            } else if (ov.kind === 'rect') {
              p.drawRectangle({ x: ov.x, y: ov.y, width: ov.w, height: ov.h, borderColor: rgb(0, 0, 0), borderWidth: 1.5 });
            } else {
              if (whiteout) p.drawRectangle({ x: ov.x - 2, y: ov.y - 2, width: ov.w, height: ov.h, color: rgb(1, 1, 1) });
              p.drawText(ov.text.replace(/[^\x20-\x7E]/g, ' '), { x: ov.x, y: ov.y + 2, size: ov.size, font, color: rgb(0, 0, 0) });
            }
            applied++;
          }
          // Legacy single-overlay fallback (kept when nothing else was set
          // on this page, preserving the old default-text behaviour).
          if (applied === 0 && pNum === editPage && !Object.keys(stored).length && !(overlaysByPage[pNum] || []).length) {
            if (whiteout) {
              const w = Math.max(80, font.widthOfTextAtSize(editText, 12) + 12);
              p.drawRectangle({ x: editX - 4, y: editY - 4, width: w, height: 18, color: rgb(1, 1, 1) });
            }
            p.drawText(editText.replace(/[^\x20-\x7E]/g, ' '), { x: editX, y: editY, size: 12, font, color: rgb(0, 0, 0) });
            applied++;
          }
        }
        const out = await doc.save({ useObjectStreams: true });
        saveBytes(out, `${base}_edited.pdf`);
        // Refresh the preview from the edited file itself, so the canvas
        // shows the true result — otherwise the pre-edit render keeps the
        // old text visible underneath the new line and the edit looks fake.
        // The edits are baked into the file now, so clear them.
        const editedFile = new File([out as unknown as BlobPart], `${base}_edited.pdf`, { type: 'application/pdf' });
        setFiles([editedFile]);
        setEditsByPage({});
        editsRef.current = {};
        setOverlaysByPage({});
        await loadEditPage(editedFile, editPage);
        setStatus(`Applied ${applied} edit(s) across ${pagesToApply.size} page(s). ${removedLines} line(s) truly removed from the file and rewritten${fallbackLines.length ? `; ${fallbackLines.length} line(s) could not be removed from the content stream and were covered with a white patch instead` : ''}${nonLatinLines ? `; ${nonLatinLines} non-Latin replacement(s) drawn as images (not selectable text)` : ''}. Preview refreshed from the edited file. Download your edited PDF below.`);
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
          const { signedBytes, certFingerprint, signerCN } = await signPdfCryptographically(visualPdf, {
            signerName: signerName.trim() || sigText.trim() || 'Document Signer',
            organization: signerOrg.trim() || 'Self-Signed Digital ID',
            reason: signerReason.trim() || 'Digitally signed',
            location: signerLocation.trim() || 'Local Browser',
            email: signerEmail.trim() || undefined,
            p12Bytes,
            p12Password: p12Pass,
            pageIndex: lastTargetIdx,
          });
          saveBytes(signedBytes, `${base}_signed.pdf`);
          // Verify the signed output immediately — the tick appears on its
          // own, the user never has to open the checker to confirm it.
          setSignedSigReport(inspectPdfSignatures(signedBytes));
          setSignedWasCrypto(true);
          setStatus(`Cryptographically signed (${signerCN}, SHA-256 cert ${certFingerprint.slice(0, 12)}…) + visual stamp on ${pageIdxs.length} page(s) (${formatBytes(signedBytes.byteLength)}).`);
        } else {
          saveBytes(visualPdf, `${base}_signed.pdf`);
          setSignedSigReport(inspectPdfSignatures(visualPdf));
          setSignedWasCrypto(false);
          setStatus(`Stamped visual signature on ${pageIdxs.length} page(s) (${formatBytes(visualPdf.byteLength)}).`);
        }
      } else if (slug === 'fill-pdf-form') {
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        const form = doc.getForm();
        for (const f of formFields) {
          try { form.getTextField(f.name).setText(f.value); } catch {}
        }
        if (lockForm) {
          try { form.flatten(); } catch {}
        }
        const out = await doc.save({ useObjectStreams: true });
        saveBytes(out, `${base}_filled.pdf`);
        setStatus(`Saved filled form (${formatBytes(out.byteLength)}).`);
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

      {slug === 'sign-pdf' && inputSigReport?.hasCryptographicSignature && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30 p-4 text-xs">
          <div className="font-bold text-amber-800 dark:text-amber-200">⚠️ This PDF already has {inputSigReport.signatures.length} digital signature(s)</div>
          <p className="mt-1 text-neutral-700 dark:text-neutral-300">Signing rewrites the whole file, so the existing signature(s) will no longer verify afterwards — the file will only carry your new signature. If this is an official / DSC-signed document, keep the original safe and sign a copy instead.</p>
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
          {thumbPreview && <img src={thumbPreview} alt="Thumbmark preview" className="h-32 rounded border border-neutral-200 bg-[repeating-conic-gradient(#e5e5e5_0%_25%,#fff_0%_50%)] bg-[length:16px_16px] object-contain p-2" />}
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
                onPointerUp={() => { drawing.current = false; }}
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
        <div className="space-y-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5">Page
              <input type="number" min={1} max={pdfPageCount} value={editPage} onChange={(e) => { const n = Number(e.target.value); setEditPage(n); if (files[0]) loadEditPage(files[0], n); }} className="input-field w-16" />
              <span className="opacity-60">/ {pdfPageCount}</span>
            </label>
            <button type="button" className="btn-secondary text-xs" onClick={() => files[0] && loadEditPage(files[0], editPage)}>Inspect & Load Clickable Text</button>
            <span className="opacity-70">{totalEdits} edit(s) kept across pages</span>
          </div>
          {/* Toolbar: click a tool, then click on the page to place it. */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-2">
            {([['select', 'Select'], ['add-text', 'Add text'], ['rect', 'Rectangle'], ['highlight', 'Highlight'], ['whiteout', 'Whiteout']] as const).map(([m, label]) => (
              <button key={m} type="button" onClick={() => setToolMode(m)} className={toolMode === m ? 'btn-primary !py-1 text-xs' : 'btn-secondary !py-1 text-xs'}>{label}</button>
            ))}
            <input value={overlayText} onChange={(e) => setOverlayText(e.target.value)} placeholder="Text for Add text" className="input-field !w-44 !py-1" />
            <button type="button" className="btn-secondary !py-1 text-xs" onClick={undoLast}>Undo last</button>
            <span className="opacity-60">{toolMode === 'select' ? 'Click a text line to edit it.' : 'Now click on the page to place it.'}</span>
          </div>
          {/* Find & Replace across all loaded pages (line-based, like Sejda). */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-2">
            <input value={findText} onChange={(e) => setFindText(e.target.value)} placeholder="Find in text" className="input-field !w-44 !py-1" />
            <input value={replaceText} onChange={(e) => setReplaceText(e.target.value)} placeholder="Replace with" className="input-field !w-44 !py-1" />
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
            <span className="opacity-60">Searches pages you have visited. Case-sensitive.</span>
          </div>
          {/* Changes so far — per-change revert, like Sejda's undo panel. */}
          {(() => {
            const lineEdits: Array<{ pNum: number; id: number; orig: string; next: string }> = [];
            for (const [p, map] of Object.entries(editsByPage)) {
              for (const [id, val] of Object.entries(map)) {
                const line = (linesByPageRef.current[Number(p)] || []).find((l) => l.id === Number(id));
                if (line && val !== line.text) lineEdits.push({ pNum: Number(p), id: Number(id), orig: line.text, next: val });
              }
            }
            const ovs: Array<{ pNum: number; id: number; label: string }> = [];
            for (const [p, list] of Object.entries(overlaysByPage)) {
              for (const ov of list) ovs.push({ pNum: Number(p), id: ov.id, label: ov.kind === 'text' ? `Added text "${ov.text}"` : ov.kind === 'whiteout' ? 'Whiteout box' : ov.kind === 'highlight' ? 'Highlight' : 'Rectangle' });
            }
            if (!lineEdits.length && !ovs.length) return null;
            return (
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-2 space-y-1">
                <div className="font-medium">Changes ({lineEdits.length + ovs.length}) — revert any one:</div>
                {lineEdits.map((c) => (
                  <div key={`l-${c.pNum}-${c.id}`} className="flex items-center justify-between gap-2 px-1 py-0.5">
                    <span className="truncate">p{c.pNum} — "{c.orig}" → "{c.next}"</span>
                    <button type="button" className="btn-secondary !py-0.5 !px-2 text-xs shrink-0" onClick={() => {
                      const page = { ...(editsRef.current[c.pNum] || {}) };
                      delete page[c.id];
                      editsRef.current = { ...editsRef.current, [c.pNum]: page };
                      setEditsByPage((prev) => ({ ...prev, [c.pNum]: page }));
                      if (c.pNum === editPage) setPdfTextRuns((prev) => prev.map((r) => (r.id === c.id ? { ...r, str: r.orig, edited: false } : r)));
                      setStatus(`Reverted p${c.pNum} line back to "${c.orig}".`);
                    }}>Revert</button>
                  </div>
                ))}
                {ovs.map((o) => (
                  <div key={`o-${o.pNum}-${o.id}`} className="flex items-center justify-between gap-2 px-1 py-0.5">
                    <span className="truncate">p{o.pNum} — {o.label}</span>
                    <button type="button" className="btn-secondary !py-0.5 !px-2 text-xs shrink-0" onClick={() => {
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
          <div className="relative overflow-auto max-h-[480px] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900">
            <div className="relative inline-block" onClick={onCanvasClick}>
              <canvas ref={editCanvasRef} className="block max-w-full" />
              {pdfTextRuns.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setSelectedRunId(r.id); }}
                  title={r.str}
                  style={{
                    position: 'absolute',
                    left: `${(r.x / r.pageW) * 100}%`,
                    bottom: `${(r.y / r.pageH) * 100}%`,
                    width: `${(r.w / r.pageW) * 100}%`,
                    height: `${(r.h / r.pageH) * 100}%`,
                  }}
                  className={`border transition-colors overflow-hidden ${selectedRunId === r.id ? 'border-rose-500 bg-rose-500/20' : r.edited ? 'border-emerald-500 bg-emerald-500/20' : 'border-sky-400/40 hover:bg-sky-400/20'}`}
                >
                  {r.edited && <span className="block bg-white/90 text-black px-0.5 text-left leading-tight truncate" style={{ fontSize: `${Math.max(8, r.fontSize * 0.9)}px` }}>{r.str}</span>}
                </button>
              ))}
              {(overlaysByPage[editPage] || []).map((ov) => (
                <div
                  key={ov.id}
                  style={{
                    position: 'absolute',
                    left: `${(ov.x / editPageSize.w) * 100}%`,
                    bottom: `${(ov.y / editPageSize.h) * 100}%`,
                    width: `${(ov.w / editPageSize.w) * 100}%`,
                    height: `${(ov.h / editPageSize.h) * 100}%`,
                    background: ov.kind === 'highlight' ? 'rgba(250, 204, 21, 0.45)' : ov.kind === 'whiteout' ? '#ffffff' : ov.kind === 'rect' ? 'transparent' : 'rgba(255,255,255,0.9)',
                    border: ov.kind === 'rect' ? '2px solid #111827' : ov.kind === 'text' ? '1px dashed #6366f1' : 'none',
                  }}
                  className="flex items-center overflow-hidden text-black px-0.5 text-[10px] leading-tight"
                  title={ov.text}
                >
                  {ov.kind === 'text' ? ov.text : ''}
                </div>
              ))}
            </div>
          </div>
          {selectedRunId !== null && pdfTextRuns[selectedRunId] && (
            <div className="grid sm:grid-cols-4 gap-2 items-center p-3 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <div className="sm:col-span-3">
                <label className="block opacity-60 mb-1">Selected Text Line (font ~{pdfTextRuns[selectedRunId].fontSize.toFixed(1)}pt · original: "{pdfTextRuns[selectedRunId].orig}")</label>
                <input
                  value={pdfTextRuns[selectedRunId].str}
                  onInput={(e) => {
                    const val = (e.target as HTMLInputElement).value;
                    setPdfTextRuns((prev) => prev.map((r) => r.id === selectedRunId ? { ...r, str: val, edited: val !== r.orig } : r));
                    // Keep the edit per page so changing pages cannot lose it.
                    setEditsByPage((prev) => {
                      const page = { ...(prev[editPage] || {}), [selectedRunId]: val };
                      editsRef.current = { ...editsRef.current, [editPage]: page };
                      return { ...prev, [editPage]: page };
                    });
                    setStatus((s) => (s.startsWith('Applied') ? '' : s));
                  }}
                  className="input-field w-full"
                />
              </div>
              <button type="button" className="btn-secondary text-xs mt-4" onClick={() => {
                setPdfTextRuns((prev) => prev.map((r) => r.id === selectedRunId ? { ...r, str: r.orig, edited: false } : r));
                setEditsByPage((prev) => {
                  const page = { ...(prev[editPage] || {}) };
                  delete page[selectedRunId];
                  editsRef.current = { ...editsRef.current, [editPage]: page };
                  return { ...prev, [editPage]: page };
                });
                setStatus('');
              }}>Revert Line</button>
            </div>
          )}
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
            <input value={redSearch} onChange={(e) => setRedSearch(e.target.value)} placeholder="Search text to redact (e.g. a name, email, SECRET-12345)" className="input-field flex-1 min-w-52" />
            <button type="button" className="btn-secondary" onClick={findRedact}>Find Text</button>
          </div>
          <p className="opacity-60">Click a match to load its page and box above, then Apply. A match redacts the whole text run containing it. Only redacted pages are re-rendered — the rest of the file is copied untouched, so the output stays close to the original size.</p>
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
          {formFields.map((f, idx) => (
            <label key={f.name} className="block space-y-1">
              <span className="font-mono">{f.name}</span>
              <input value={f.value} onChange={(e) => setFormFields((arr) => arr.map((x, i) => i === idx ? { ...x, value: e.target.value } : x))} className="input-field" />
            </label>
          ))}
          <label className="flex items-center gap-2 pt-2"><input type="checkbox" checked={lockForm} onChange={(e) => setLockForm(e.target.checked)} /> Lock &amp; flatten filled fields</label>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!files.length || busy} onClick={run} className="btn-primary">
          {busy ? 'Processing...' : `Apply ${tool.name}`}
        </button>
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

      {busy && <LoadingState status={status || 'Processing…'} variant="document" />}
    </div>
  );
}
