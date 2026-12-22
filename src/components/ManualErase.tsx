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

const BRUSH_MIN_IMAGE_PX = 6;
const BRUSH_MAX_IMAGE_PX = 2048;
const BRUSH_PREVIEW_PRESETS = [
  { name: 'Small', px: 12 },
  { name: 'Medium', px: 28 },
  { name: 'Large', px: 56 },
] as const;

function eraseCanvasContentRect(canvas: HTMLCanvasElement, rect = canvas.getBoundingClientRect()) {
  const css = getComputedStyle(canvas);
  const inset = (border: string, padding: string) => Number.parseFloat(border) + Number.parseFloat(padding);
  const left = rect.left + inset(css.borderLeftWidth, css.paddingLeft);
  const right = rect.right - inset(css.borderRightWidth, css.paddingRight);
  const top = rect.top + inset(css.borderTopWidth, css.paddingTop);
  const bottom = rect.bottom - inset(css.borderBottomWidth, css.paddingBottom);
  return { left, right, top, bottom };
}

function previewBrushToImagePixels(cssPixels: number, scale: number) {
  if (!Number.isFinite(cssPixels) || cssPixels <= 0 || !Number.isFinite(scale) || scale <= 0) return null;
  const pixels = Math.round(cssPixels / scale);
  // Do not silently collapse distinct presets to the same clamped size.
  return pixels >= BRUSH_MIN_IMAGE_PX && pixels <= BRUSH_MAX_IMAGE_PX ? pixels : null;
}

type BrushPreviewSource = { image: Blob; restoreImage?: Blob | null; canvas: HTMLCanvasElement };

type BrushPoint = { x: number; y: number };

/** Liang–Barsky clip in natural image pixels. Outside points are not clamped. */
function clipManualEraseStroke(a: BrushPoint, b: BrushPoint, width: number, height: number, radius: number) {
  if (!Number.isFinite(radius) || radius <= 0) return null;
  // Preserve normal brush overlap at edges. Bounding interpolation by the expanded rect
  // avoids stamping a clamped edge or visiting samples beyond the brush footprint.
  const left = -radius, top = -radius, right = width + radius, bottom = height + radius;
  if ((a.x <= left && b.x <= left) || (a.x >= right && b.x >= right)
      || (a.y <= top && b.y <= top) || (a.y >= bottom && b.y >= bottom)) return null;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
  let start = 0;
  let end = 1;
  for (const [direction, distance] of [[-dx, a.x - left], [dx, right - a.x], [-dy, a.y - top], [dy, bottom - a.y]]) {
    if (direction === 0) { if (distance < 0) return null; continue; }
    const t = distance / direction;
    if (direction < 0) start = Math.max(start, t);
    else end = Math.min(end, t);
    if (start >= end) return null;
  }
  return { start: { x: a.x + dx * start, y: a.y + dy * start },
    end: { x: a.x + dx * end, y: a.y + dy * end }, entering: start > 0 };
}

interface ManualEraseProps {
  /** Image to edit (cutout PNG with alpha, or the original photo). */
  image: Blob;
  /** Original photo — Restore paints its pixels back. Same size as
   *  `image` in every caller (the cutout preserves the original size).
   *  Omit it to hide Restore (nothing to restore from). */
  restoreImage?: Blob | null;
  /** Restore preserves the source's alpha instead of accumulating opacity. */
  preserveRestoreAlpha?: boolean;
  onApply: (blob: Blob) => void;
  onCancel: () => void;
  /** Opt in to content-box mapping and one captured pointer for this editing surface. */
  trackCanvasContentPointer?: boolean;
  /** Offer screen-width brush shortcuts on this surface only. */
  showPreviewBrushPresets?: boolean;
}

export default function ManualErase({ image, restoreImage, preserveRestoreAlpha = false, onApply, onCancel, trackCanvasContentPointer = false, showPreviewBrushPresets = false }: ManualEraseProps) {
  const displayRef = useRef<HTMLCanvasElement | null>(null);
  const editRef = useRef<HTMLCanvasElement | null>(null);
  const sourceRef = useRef<HTMLCanvasElement | null>(null);
  const tempRef = useRef<HTMLCanvasElement | null>(null);
  const undoRef = useRef<ImageData[]>([]);
  const initialRef = useRef<ImageData | null>(null);
  const drawingRef = useRef(false);
  const activePointerRef = useRef<number | null>(null);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const [mode, setMode] = useState<'erase' | 'restore'>('erase');
  const [brush, setBrush] = useState(40);
  const brushLoadedRef = useRef<BrushPreviewSource | null>(null);
  const brushPaintedRef = useRef<BrushPreviewSource | null>(null);
  const [brushPreview, setBrushPreview] = useState<{ source: BrushPreviewSource; x: number; y: number } | null>(null);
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
      if (showPreviewBrushPresets) brushLoadedRef.current = { image, restoreImage, canvas: edit };
      setReady(true);
    })().catch(() => { /* caller shows its own error */ });
    return () => { cancelled = true; };
  }, [image, restoreImage]);

  const measureBrushPreview = () => {
    const canvas = displayRef.current;
    const source = brushPaintedRef.current;
    if (!canvas || !source || source !== brushLoadedRef.current || source.image !== image
        || source.restoreImage !== restoreImage || editRef.current !== source.canvas) {
      setBrushPreview(null);
      return null;
    }
    const { left, right, top, bottom } = eraseCanvasContentRect(canvas);
    const x = (right - left) / source.canvas.width;
    const y = (bottom - top) / source.canvas.height;
    if (!Number.isFinite(x) || !Number.isFinite(y) || x <= 0 || y <= 0) {
      setBrushPreview(null);
      return null;
    }
    const scale = { source, x, y };
    setBrushPreview((previous) => previous?.source === source && previous.x === x && previous.y === y ? previous : scale);
    return scale;
  };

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
    const brushSource = brushLoadedRef.current;
    if (showPreviewBrushPresets && brushSource?.canvas === edit && brushPaintedRef.current !== brushSource) {
      brushPaintedRef.current = brushSource;
      measureBrushPreview();
    }
  };

  useEffect(() => { if (ready) renderDisplay(); }, [ready]);

  useEffect(() => {
    const canvas = displayRef.current;
    if (!showPreviewBrushPresets || !ready || !canvas) return;
    const measure = () => { measureBrushPreview(); };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(canvas);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [showPreviewBrushPresets, ready, image, restoreImage]);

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
      if (preserveRestoreAlpha) {
        // Premultiplied replacement: (1 - mask) * edit + mask * original.
        // Source-over would re-add alpha when restoring a translucent pixel.
        ctx.save();
        try {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(tmp, 0, 0);
        } finally {
          ctx.restore();
        }
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(tmp, 0, 0);
      }
    }
  };

  const pointFromEvent = (e: PointerEvent, allowOutside = false): BrushPoint | null => {
    const edit = editRef.current;
    const disp = displayRef.current;
    if (!edit || !disp) return null;
    const rect = disp.getBoundingClientRect();
    if (trackCanvasContentPointer) {
      const { left, right, top, bottom } = eraseCanvasContentRect(disp, rect);
      // The backing image is painted in the CSS content box, not in its border or padding.
      // Keep fractional CSS pixels; never clamp a captured event onto an image edge.
      const { clientX, clientY } = e;
      if (![left, right, top, bottom, clientX, clientY].every(Number.isFinite)
          || right <= left || bottom <= top || edit.width <= 0 || edit.height <= 0
          || (!allowOutside && (clientX < left || clientX >= right || clientY < top || clientY >= bottom))) return null;
      return { x: ((clientX - left) / (right - left)) * edit.width,
        y: ((clientY - top) / (bottom - top)) * edit.height };
    }
    return {
      x: ((e.clientX - rect.left) / rect.width) * edit.width,
      y: ((e.clientY - rect.top) / rect.height) * edit.height,
    };
  };

  const onPointerDown = (e: PointerEvent) => {
    if (trackCanvasContentPointer && (activePointerRef.current !== null || e.button !== 0)) return;
    const p = pointFromEvent(e);
    if (!p) return;
    e.preventDefault();
    if (trackCanvasContentPointer) {
      const disp = displayRef.current;
      if (!disp) return;
      try { disp.setPointerCapture(e.pointerId); } catch { return; }
      activePointerRef.current = e.pointerId;
    } else {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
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
    if (!drawingRef.current || (trackCanvasContentPointer && activePointerRef.current !== e.pointerId)) return;
    let p = pointFromEvent(e, trackCanvasContentPointer);
    let last = lastRef.current;
    const sample = p;
    if (trackCanvasContentPointer) {
      if (!p) {
        // The content rectangle can collapse while a pointer is captured.
        endStroke(e);
        const disp = displayRef.current;
        if (disp?.hasPointerCapture(e.pointerId)) disp.releasePointerCapture(e.pointerId);
        return;
      }
      const edit = editRef.current;
      const segment = last && edit
        ? clipManualEraseStroke(last, p, edit.width, edit.height, brushRef.current / 2) : null;
      lastRef.current = p;
      if (!segment) return;
      last = segment.start;
      p = segment.end;
      if (segment.entering) stamp(last.x, last.y);
    }
    if (!p || !last) return;
    e.preventDefault();
    // Interpolate stamps along the stroke so fast drags leave no gaps.
    const dist = Math.hypot(p.x - last.x, p.y - last.y);
    const step = Math.max(4, brushRef.current / 4);
    const n = Math.max(1, Math.ceil(dist / step));
    for (let i = 1; i <= n; i++) {
      stamp(last.x + ((p.x - last.x) * i) / n, last.y + ((p.y - last.y) * i) / n);
    }
    lastRef.current = sample;
    renderDisplay();
  };

  const endStroke = (e: PointerEvent) => {
    if (trackCanvasContentPointer) {
      if (activePointerRef.current !== e.pointerId) return;
      activePointerRef.current = null;
    }
    drawingRef.current = false;
    lastRef.current = null;
  };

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

  const scale = brushPreview?.source.image === image && brushPreview.source.restoreImage === restoreImage
    && brushPreview.source.canvas === editRef.current ? brushPreview : null;
  const ringWidth = scale ? brush * scale.x : 0;
  const ringHeight = scale ? brush * scale.y : 0;
  const previewWidthText = ringWidth > 0 ? String(Number(ringWidth.toFixed(1))) : '';
  const brushValueText = brush + ' original-image pixels' + (previewWidthText ? '; about ' + previewWidthText + ' pixels wide on the preview' : '');

  const choosePreviewBrush = (previewPixels: number) => {
    if (drawingRef.current) return;
    const current = measureBrushPreview();
    const converted = current ? previewBrushToImagePixels(previewPixels, current.x) : null;
    if (converted !== null) setBrush(converted);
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
        {!showPreviewBrushPresets && (
          <label className="flex items-center gap-2 text-xs">Brush
            <input type="range" min={6} max={140} value={brush} onChange={(e) => setBrush(Number((e.target as HTMLInputElement).value))} className="w-28" />
            <span className="w-8 text-right">{brush}px</span>
          </label>
        )}
        <button type="button" onClick={doUndo} disabled={!canUndo} className="btn-secondary">Undo</button>
        <button type="button" onClick={doReset} className="btn-secondary">Reset</button>
      </div>
      {showPreviewBrushPresets && (
        <div className="flex flex-wrap items-start gap-3 pt-1">
          <fieldset className="min-w-0 flex-1 space-y-2">
            <legend className="text-xs font-medium">Brush presets (preview pixels)</legend>
            <div className="flex flex-wrap gap-2">
              {BRUSH_PREVIEW_PRESETS.map(({ name, px }) => {
                const imagePixels = scale ? previewBrushToImagePixels(px, scale.x) : null;
                return <button key={px} type="button" disabled={imagePixels === null}
                  aria-pressed={imagePixels !== null && brush === imagePixels}
                  onClick={() => choosePreviewBrush(px)}
                  className={imagePixels !== null && brush === imagePixels ? 'btn-primary min-h-11' : 'btn-secondary min-h-11'}
                >{name} · {px} px</button>;
              })}
            </div>
            <label className="block space-y-1 text-xs">
              <span>Custom brush width (6–2,048 original-image pixels)</span>
              <input type="range" min={BRUSH_MIN_IMAGE_PX} max={BRUSH_MAX_IMAGE_PX} value={brush}
                aria-valuetext={brushValueText} onChange={(e) => {
                  if (drawingRef.current) { e.currentTarget.value = String(brushRef.current); return; }
                  setBrush(Number(e.currentTarget.value));
                }} className="block w-full max-w-64" />
            </label>
            <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
              {brush} px in the original image{previewWidthText ? ' · about ' + previewWidthText + ' px wide on the preview' : ''}.
              {scale && BRUSH_PREVIEW_PRESETS.some(({ px }) => previewBrushToImagePixels(px, scale.x) === null)
                ? ' Some presets cannot fit the 6–2,048 image-pixel range at this preview size.' : ''}
            </p>
          </fieldset>
          {ringWidth > 0 && ringHeight > 0 && ringWidth <= 60 && ringHeight <= 60 && (
            <span aria-hidden="true" className="pointer-events-none grid h-16 w-16 shrink-0 place-items-center rounded-lg border border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900">
              <span className="block rounded-full border border-neutral-900 shadow-[0_0_0_1px_white]"
                style={{ width: ringWidth, height: ringHeight }} />
            </span>
          )}
        </div>
      )}
      {!ready && <p className="text-xs text-neutral-500">Loading image…</p>}
      <canvas
        ref={displayRef}
        className="max-w-full touch-none rounded-lg border bg-white"
        style={{ touchAction: 'none', cursor: 'crosshair' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerLeave={trackCanvasContentPointer ? undefined : endStroke}
        onPointerCancel={endStroke}
        onLostPointerCapture={trackCanvasContentPointer ? endStroke : undefined}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={doApply} disabled={!ready} className="btn-primary">Use this version</button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel (keep the automatic result)</button>
      </div>
    </div>
  );
}
