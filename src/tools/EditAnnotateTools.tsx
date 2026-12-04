import { PDF_EDIT_ALIAS } from '../lib/slugAliases';
import React, { useRef, useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import {
  addWatermark,
  addPageNumbersOrHeaders,
  addBatesNumbers,
  flattenPdf,
  invertPdfColors,
  applyDestructiveRedaction,
  loadPdfJs,
} from '../lib/pdfEngine';
import { signPdfCryptographically } from '../lib/pdfCryptoSign';
import { processImageCanvas } from '../lib/imageEngine';
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';

export default function EditAnnotateTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_EDIT_ALIAS[tool.slug] || tool.slug;

  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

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
  const editCanvasRef = useRef<HTMLCanvasElement | null>(null);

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
      const runs = (tc.items as any[])
        .filter((it) => it.str && it.str.trim().length > 0)
        .map((it, idx) => {
          const fs = Math.max(6, Math.hypot(it.transform[0], it.transform[1]) || it.height || 12);
          return {
            id: idx,
            str: it.str,
            orig: it.str,
            x: it.transform[4],
            y: it.transform[5],
            w: Math.max(20, it.width || it.str.length * fs * 0.55),
            h: Math.max(fs * 1.15, it.height || fs),
            fontSize: fs,
            pageH: origVp.height,
            pageW: origVp.width,
            edited: false,
          };
        });
      setPdfTextRuns(runs);
      setIsImagePage(runs.length === 0);
      setSelectedRunId(runs.length ? runs[0].id : null);
      setStatus(runs.length ? `Loaded page ${pNum}/${doc.numPages} with ${runs.length} clickable text runs.` : `Page ${pNum} is an image/scanned page (no embedded text operators).`);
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
    setBusy(true);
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
        downloadBlob(res.blob, `${stripExt(files[0].name)}_thumbmark_${inkChoice}.png`);
        setStatus(`Transparent thumbmark PNG ready (${formatBytes(res.blob.size)}).`);
        return;
      }

      const f0 = files[0];
      const base = stripExt(f0.name);
      const bytes0 = new Uint8Array(await f0.arrayBuffer());

      if (slug === 'add-watermark') {
        const out = await addWatermark(bytes0, { text: wmText, opacity: wmOpacity, fontSize: 48, angle: wmAngle, colorHex: wmColor });
        downloadBytes(out, `${base}_watermarked.pdf`);
        setStatus(`Watermarked (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'page-numbers' || slug === 'headers-footers') {
        const out = await addPageNumbersOrHeaders(bytes0, { headerCenter, footerCenter });
        downloadBytes(out, `${base}_numbered.pdf`);
        setStatus(`Updated headers/footers (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'bates-numbering') {
        const out = await addBatesNumbers(bytes0, { prefix: batesPrefix, suffix: '', startNumber: batesStart, digits: batesDigits, position: 'bottom-right' });
        downloadBytes(out, `${base}_bates.pdf`);
        setStatus(`Applied Bates numbers (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'flatten-pdf') {
        const out = await flattenPdf(bytes0, rasterFlatten);
        downloadBytes(out, `${base}_flattened.pdf`);
        setStatus(`Flattened PDF (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'invert-pdf') {
        const out = await invertPdfColors(bytes0, invertMode);
        downloadBytes(out, `${base}_${invertMode}.pdf`);
        setStatus(`Color transform (${invertMode}) done (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'redact-pdf') {
        const out = await applyDestructiveRedaction(bytes0, [
          { page: redPage, xPct: redX / 100, yPct: redY / 100, wPct: redW / 100, hPct: redH / 100 },
        ]);
        downloadBytes(out, `${base}_redacted.pdf`);
        setStatus(`Destructively redacted page ${redPage} (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'edit-pdf-text') {
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        const p = doc.getPage(Math.max(0, Math.min(doc.getPageCount() - 1, editPage - 1)));
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const editedRuns = pdfTextRuns.filter((r) => r.edited);
        if (editedRuns.length > 0) {
          for (const r of editedRuns) {
            const padW = Math.max(r.w, font.widthOfTextAtSize(r.str.replace(/[^\x20-\x7E]/g, ' '), r.fontSize)) + 4;
            p.drawRectangle({ x: r.x - 1, y: r.y - r.fontSize * 0.22, width: padW, height: r.h * 1.15, color: rgb(1, 1, 1) });
            if (r.str.trim()) {
              p.drawText(r.str.replace(/[^\x20-\x7E]/g, ' '), { x: r.x, y: r.y, size: r.fontSize, font, color: rgb(0, 0, 0) });
            }
          }
          const out = await doc.save({ useObjectStreams: true });
          downloadBytes(out, `${base}_edited.pdf`);
          setStatus(`Applied ${editedRuns.length} in-place text edit(s) on page ${editPage}.`);
        } else {
          if (whiteout) {
            const w = Math.max(80, font.widthOfTextAtSize(editText, 12) + 12);
            p.drawRectangle({ x: editX - 4, y: editY - 4, width: w, height: 18, color: rgb(1, 1, 1) });
          }
          p.drawText(editText.replace(/[^\x20-\x7E]/g, ' '), { x: editX, y: editY, size: 12, font, color: rgb(0, 0, 0) });
          const out = await doc.save({ useObjectStreams: true });
          downloadBytes(out, `${base}_edited.pdf`);
          setStatus(`Applied text edit on page ${editPage}.`);
        }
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
          downloadBytes(signedBytes, `${base}_signed.pdf`);
          setStatus(`Cryptographically signed (${signerCN}, SHA-256 cert ${certFingerprint.slice(0, 12)}…) + visual stamp on ${pageIdxs.length} page(s) (${formatBytes(signedBytes.byteLength)}).`);
        } else {
          downloadBytes(visualPdf, `${base}_signed.pdf`);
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
        downloadBytes(out, `${base}_filled.pdf`);
        setStatus(`Saved filled form (${formatBytes(out.byteLength)}).`);
      }
    } catch (e) {
      setError((e as Error).message || 'Edit failed.');
    } finally {
      setBusy(false);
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

      {slug === 'edit-pdf-text' && (
        <div className="space-y-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5">Page
              <input type="number" min={1} max={pdfPageCount} value={editPage} onChange={(e) => { const n = Number(e.target.value); setEditPage(n); if (files[0]) loadEditPage(files[0], n); }} className="input-field w-16" />
              <span className="opacity-60">/ {pdfPageCount}</span>
            </label>
            <button type="button" className="btn-secondary text-xs" onClick={() => files[0] && loadEditPage(files[0], editPage)}>Inspect & Load Clickable Text</button>
            <span className="opacity-70">{pdfTextRuns.filter((r) => r.edited).length} run(s) modified</span>
          </div>
          {isImagePage && (
            <div className="rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 px-3 py-2 font-medium">
              Image / Scanned Page detected — no embedded text operators exist on this page. Use our OCR PDF tool to make it searchable, or place an overlay below.
            </div>
          )}
          <div className="relative overflow-auto max-h-[480px] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900">
            <div className="relative inline-block">
              <canvas ref={editCanvasRef} className="block max-w-full" />
              {pdfTextRuns.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRunId(r.id)}
                  title={r.str}
                  style={{
                    position: 'absolute',
                    left: `${(r.x / r.pageW) * 100}%`,
                    bottom: `${(r.y / r.pageH) * 100}%`,
                    width: `${(r.w / r.pageW) * 100}%`,
                    height: `${(r.h / r.pageH) * 100}%`,
                  }}
                  className={`border transition-colors ${selectedRunId === r.id ? 'border-rose-500 bg-rose-500/20' : r.edited ? 'border-emerald-500 bg-emerald-500/20' : 'border-sky-400/40 hover:bg-sky-400/20'}`}
                />
              ))}
            </div>
          </div>
          {selectedRunId !== null && pdfTextRuns[selectedRunId] && (
            <div className="grid sm:grid-cols-4 gap-2 items-center p-3 rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <div className="sm:col-span-3">
                <label className="block opacity-60 mb-1">Selected Text Run (font ~{pdfTextRuns[selectedRunId].fontSize.toFixed(1)}pt · original: "{pdfTextRuns[selectedRunId].orig}")</label>
                <input
                  value={pdfTextRuns[selectedRunId].str}
                  onInput={(e) => {
                    const val = (e.target as HTMLInputElement).value;
                    setPdfTextRuns((prev) => prev.map((r) => r.id === selectedRunId ? { ...r, str: val, edited: val !== r.orig } : r));
                  }}
                  className="input-field w-full"
                />
              </div>
              <button type="button" className="btn-secondary text-xs mt-4" onClick={() => setPdfTextRuns((prev) => prev.map((r) => r.id === selectedRunId ? { ...r, str: r.orig, edited: false } : r))}>Revert Run</button>
            </div>
          )}
        </div>
      )}

      {slug === 'redact-pdf' && (
        <div className="grid gap-3 sm:grid-cols-5 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs">
          <label>Page <input type="number" min={1} value={redPage} onChange={(e) => setRedPage(Number(e.target.value))} className="input-field" /></label>
          <label>X % <input type="number" min={0} max={100} value={redX} onChange={(e) => setRedX(Number(e.target.value))} className="input-field" /></label>
          <label>Y % <input type="number" min={0} max={100} value={redY} onChange={(e) => setRedY(Number(e.target.value))} className="input-field" /></label>
          <label>Width % <input type="number" min={1} max={100} value={redW} onChange={(e) => setRedW(Number(e.target.value))} className="input-field" /></label>
          <label>Height % <input type="number" min={1} max={100} value={redH} onChange={(e) => setRedH(Number(e.target.value))} className="input-field" /></label>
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
        {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
      </div>
    </div>
  );
}
