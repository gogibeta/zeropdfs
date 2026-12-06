// Manual erase / restore brush for background removal.
//
// Works on any RGBA image (an AI cutout result, or the original photo):
//   Erase   — paints pixels transparent (clean up leftover background)
//   Restore — paints the original photo back in (a wrongly-removed ear,
//             hat brim or hand comes back)
//
// The user can open it BEFORE the automatic removal (manual-only, on the
// original photo) or AFTER it (touch up the AI result). The edited image
// is returned as a PNG blob via onApply; the caller decides what happens
// next (passport framing, download, run AI on it, ...).
//
// The edit canvas is full-resolution; the display canvas is a scaled
// preview drawn over a checkerboard so transparency is visible. Pointer
// events cover mouse + touch.
import { useEffect, useRef, useState } from 'preact/hooks';

interface ManualEraseProps {
  /** Image to edit (cutout PNG with alpha, or the original photo). */
  image: Blob;
  /** Original photo — Restore paints its pixels back. Same size as
   *  `image` in every caller (the cutout preserves the original size).
   *  Omit it to hide Restore (nothing to restore from). */
  restoreImage?: Blob | null;
  onApply: (blob: Blob) => void;
  onCancel: () => void;
}

export default function ManualErase({ image, restoreImage, onApply, onCancel }: ManualEraseProps) {
  const displayRef = useRef<HTMLCanvasElement | null>(null);
  const editRef = useRef<HTMLCanvasElement | null>(null);
  const sourceRef = useRef<HTMLCanvasElement | null>(null);
  const tempRef = useRef<HTMLCanvasElement | null>(null);
  const undoRef = useRef<ImageData[]>([]);
  const initialRef = useRef<ImageData | null>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const [mode, setMode] = useState<'erase' | 'restore'>('erase');
  const [brush, setBrush] = useState(40);
  const [ready, setReady] = useState(false);
  const [dims, setDims] = useState('');
  const [canUndo, setCanUndo] = useState(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const brushRef = useRef(brush);
  brushRef.current = brush;

  // Load the images into full-res canvases once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const load = async (b: Blob): Promise<HTMLCanvasElement> => {
        const img = await createImageBitmap(b);
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        c.getContext('2d')!.drawImage(img, 0, 0);
        img.close();
        return c;
      };
      const edit = await load(image);
      if (cancelled) return;
      editRef.current = edit;
      if (restoreImage) {
        const src = await load(restoreImage);
        if (cancelled) return;
        // Align the restore source 1:1 with the edit canvas.
        if (src.width !== edit.width || src.height !== edit.height) {
          const aligned = document.createElement('canvas');
          aligned.width = edit.width; aligned.height = edit.height;
          aligned.getContext('2d')!.drawImage(src, 0, 0, edit.width, edit.height);
          sourceRef.current = aligned;
        } else {
          sourceRef.current = src;
        }
      }
      const tmp = document.createElement('canvas');
      tmp.width = edit.width; tmp.height = edit.height;
      tempRef.current = tmp;
      const ctx = edit.getContext('2d')!;
      initialRef.current = ctx.getImageData(0, 0, edit.width, edit.height);
      undoRef.current = [];
      setCanUndo(false);
      setDims(`${edit.width}×${edit.height}`);
      setReady(true);
    })().catch(() => { /* caller shows its own error */ });
    return () => { cancelled = true; };
  }, [image, restoreImage]);

  // Paint the edit canvas onto the display canvas (checkerboard behind).
  const renderDisplay = () => {
    const edit = editRef.current;
    const disp = displayRef.current;
    if (!edit || !disp) return;
    const scale = Math.min(1, 560 / edit.width, 420 / edit.height);
    disp.width = Math.max(1, Math.round(edit.width * scale));
    disp.height = Math.max(1, Math.round(edit.height * scale));
    const ctx = disp.getContext('2d')!;
    // Checkerboard so transparency is visible. Small squares (6px): a thin
    // transparent band used to land on the white squares of a 12px board
    // and read as a solid white stripe in the preview.
    const sq = 6;
    for (let y = 0; y < disp.height; y += sq) {
      for (let x = 0; x < disp.width; x += sq) {
        ctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#e5e7eb' : '#ffffff';
        ctx.fillRect(x, y, sq, sq);
      }
    }
    ctx.drawImage(edit, 0, 0, disp.width, disp.height);
  };

  useEffect(() => { if (ready) renderDisplay(); }, [ready]);

  const stamp = (x: number, y: number) => {
    const edit = editRef.current;
    if (!edit) return;
    const ctx = edit.getContext('2d')!;
    const r = brushRef.current / 2;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    if (modeRef.current === 'erase') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else {
      const src = sourceRef.current;
      const tmp = tempRef.current;
      if (!src || !tmp) return;
      const tctx = tmp.getContext('2d')!;
      tctx.globalCompositeOperation = 'source-over';
      tctx.clearRect(0, 0, tmp.width, tmp.height);
      tctx.drawImage(src, 0, 0);
      tctx.globalCompositeOperation = 'destination-in';
      tctx.fillStyle = g;
      tctx.beginPath(); tctx.arc(x, y, r, 0, Math.PI * 2); tctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(tmp, 0, 0);
    }
  };

  const pointFromEvent = (e: PointerEvent): { x: number; y: number } | null => {
    const edit = editRef.current;
    const disp = displayRef.current;
    if (!edit || !disp) return null;
    const rect = disp.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * edit.width,
      y: ((e.clientY - rect.top) / rect.height) * edit.height,
    };
  };

  const onPointerDown = (e: PointerEvent) => {
    const p = pointFromEvent(e);
    if (!p) return;
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const edit = editRef.current!;
    const ctx = edit.getContext('2d')!;
    undoRef.current.push(ctx.getImageData(0, 0, edit.width, edit.height));
    if (undoRef.current.length > 20) undoRef.current.shift();
    setCanUndo(true);
    drawingRef.current = true;
    lastRef.current = p;
    stamp(p.x, p.y);
    renderDisplay();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!drawingRef.current) return;
    const p = pointFromEvent(e);
    const last = lastRef.current;
    if (!p || !last) return;
    e.preventDefault();
    // Interpolate stamps along the stroke so fast drags leave no gaps.
    const dist = Math.hypot(p.x - last.x, p.y - last.y);
    const step = Math.max(4, brushRef.current / 4);
    const n = Math.max(1, Math.ceil(dist / step));
    for (let i = 1; i <= n; i++) {
      stamp(last.x + ((p.x - last.x) * i) / n, last.y + ((p.y - last.y) * i) / n);
    }
    lastRef.current = p;
    renderDisplay();
  };

  const endStroke = () => { drawingRef.current = false; lastRef.current = null; };

  const doUndo = () => {
    const edit = editRef.current;
    const prev = undoRef.current.pop();
    if (!edit || !prev) return;
    edit.getContext('2d')!.putImageData(prev, 0, 0);
    setCanUndo(undoRef.current.length > 0);
    renderDisplay();
  };

  const doReset = () => {
    const edit = editRef.current;
    if (!edit || !initialRef.current) return;
    edit.getContext('2d')!.putImageData(initialRef.current, 0, 0);
    undoRef.current = [];
    setCanUndo(false);
    renderDisplay();
  };

  const doApply = () => {
    const edit = editRef.current;
    if (!edit) return;
    edit.toBlob((b) => { if (b) onApply(b); }, 'image/png');
  };

  return (
    <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-700 dark:bg-amber-950/30">
      <p className="text-sm font-medium">Touch up manually — erase or restore with a brush</p>
      <p className="text-[11px] text-neutral-500">
        Erase paints pixels transparent. Restore paints the original photo back in — handy when the AI removed too much.
        {dims ? ` Image: ${dims}.` : ''}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setMode('erase')} className={mode === 'erase' ? 'btn-primary' : 'btn-secondary'}>Erase</button>
        <button type="button" onClick={() => setMode('restore')} disabled={!sourceRef.current && !restoreImage} className={mode === 'restore' ? 'btn-primary' : 'btn-secondary'}>Restore</button>
        <label className="flex items-center gap-2 text-xs">Brush
          <input type="range" min={6} max={140} value={brush} onChange={(e) => setBrush(Number((e.target as HTMLInputElement).value))} className="w-28" />
          <span className="w-8 text-right">{brush}px</span>
        </label>
        <button type="button" onClick={doUndo} disabled={!canUndo} className="btn-secondary">Undo</button>
        <button type="button" onClick={doReset} className="btn-secondary">Reset</button>
      </div>
      {!ready && <p className="text-xs text-neutral-500">Loading image…</p>}
      <canvas
        ref={displayRef}
        className="max-w-full touch-none rounded-lg border bg-white"
        style={{ touchAction: 'none', cursor: 'crosshair' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerLeave={endStroke}
        onPointerCancel={endStroke}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={doApply} disabled={!ready} className="btn-primary">Use this version</button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel (keep the automatic result)</button>
      </div>
    </div>
  );
}
