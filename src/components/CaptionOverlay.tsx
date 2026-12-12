/**
 * CaptionOverlay — shared caption / signature overlay for every visual-output tool.
 *
 * User order (2026-12-05): every tool that shows a visual preview must let the
 * user add a caption or a signature, see it live on the preview, and drag it
 * to any position themselves. The normal flow stays untouched — the overlay is
 * OFF by default and only applies when the user turns it on.
 *
 * Usage in a tool:
 *   1. const [caption, setCaption] = useState<CaptionState>(defaultCaption());
 *   2. Render <CaptionOverlay src={previewUrl} caption={caption} onChange={setCaption} />
 *      instead of (or around) the plain <img> preview.
 *   3. Render <CaptionControls caption={caption} onChange={setCaption} /> near the other controls.
 *   4. At export time, before toBlob / download, call
 *      drawCaptionOnCanvas(ctx, caption, canvas.width, canvas.height)
 *      so the placed caption/signature is burned into the downloaded file.
 *   5. For PDF output, draw the same way onto the page canvas before embedding.
 *
 * Coordinates are relative (0..1) so a placement survives resize / re-render.
 * Size is stored as a fraction of the image width so it scales with the export.
 */
import { useRef, useState } from 'preact/hooks';

export type CaptionMode = 'caption' | 'signature';

export interface CaptionState {
  enabled: boolean;
  mode: CaptionMode;
  /** Caption text, or the signature name when mode is 'signature' and no drawing is used. */
  text: string;
  /** Relative centre position of the overlay: 0..1 across the preview. */
  x: number;
  y: number;
  /** Font size as a fraction of the image width (0.03 = 3% of width). */
  sizeFrac: number;
  color: string;
  opacity: number; // 0..1
  font: 'sans' | 'serif' | 'script' | 'mono';
  /** Hand-drawn signature image (data URL). When set, it replaces the text. */
  drawDataUrl: string;
}

export function defaultCaption(): CaptionState {
  return {
    enabled: false,
    mode: 'caption',
    text: '',
    x: 0.5,
    y: 0.92,
    sizeFrac: 0.045,
    color: '#ffffff',
    opacity: 0.95,
    font: 'sans',
    drawDataUrl: '',
  };
}

const FONT_STACK: Record<CaptionState['font'], string> = {
  sans: 'system-ui, sans-serif',
  serif: 'Georgia, serif',
  script: '"Brush Script MT", "Segoe Script", cursive',
  mono: 'ui-monospace, monospace',
};

function cssFont(caption: CaptionState, px: number): string {
  const weight = caption.mode === 'signature' ? '600' : '700';
  return `${weight} ${px}px ${FONT_STACK[caption.font]}`;
}

/** Draw the caption/signature onto a canvas at export time (same look as the preview). */
export function drawCaptionOnCanvas(
  ctx: CanvasRenderingContext2D,
  caption: CaptionState,
  w: number,
  h: number,
): void {
  if (!caption.enabled) return;
  const cx = caption.x * w;
  const cy = caption.y * h;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, caption.opacity));
  if (caption.drawDataUrl) {
    const img = new Image();
    img.src = caption.drawDataUrl;
    // Draw synchronously if already loaded (data URLs decode fast); fall back to text.
    if (img.complete && img.naturalWidth > 0) {
      const dw = caption.sizeFrac * w * 4;
      const dh = (dw * img.naturalHeight) / Math.max(1, img.naturalWidth);
      // Clamp so the drawn signature never runs off the canvas edge.
      const cxC = Math.max(dw / 2 + 2, Math.min(w - dw / 2 - 2, cx));
      const cyC = Math.max(dh / 2 + 2, Math.min(h - dh / 2 - 2, cy));
      ctx.drawImage(img, cxC - dw / 2, cyC - dh / 2, dw, dh);
      ctx.restore();
      return;
    }
  }
  const text = (caption.text || '').trim();
  if (!text) {
    ctx.restore();
    return;
  }
  const px = Math.max(8, caption.sizeFrac * w);
  ctx.font = cssFont(caption, px);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = caption.color;
  // Soft shadow so white text stays readable on light images (and vice versa).
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = Math.max(2, px * 0.12);
  ctx.shadowOffsetY = Math.max(1, px * 0.04);
  const lines = text.split('\n');
  const lineH = px * 1.25;
  // Clamp the centre so the widest line never runs off the canvas edge
  // (a long caption dragged near a corner used to clip: "ELLO TEST").
  const halfW = Math.max(...lines.map((ln) => ctx.measureText(ln).width)) / 2 + 4;
  const halfH = (lines.length * lineH) / 2 + 4;
  const cxC = Math.max(halfW, Math.min(w - halfW, cx));
  const cyC = Math.max(halfH, Math.min(h - halfH, cy));
  const startY = cyC - ((lines.length - 1) * lineH) / 2;
  lines.forEach((ln, i) => ctx.fillText(ln, cxC, startY + i * lineH));
  ctx.restore();
}

/** Preload the hand-drawn signature image so drawCaptionOnCanvas finds it
 * already decoded (it draws the drawing only when the image is complete).
 * Resolves either way — a failed load just falls back to the typed text. */
export function preloadCaptionDrawing(caption: CaptionState): Promise<void> {
  if (!caption.drawDataUrl) return Promise.resolve();
  return new Promise<void>((res) => {
    const im = new Image();
    im.onload = () => res();
    im.onerror = () => res();
    im.src = caption.drawDataUrl;
  });
}
export function captionHasContent(caption: CaptionState): boolean {
  return caption.enabled && (caption.text.trim().length > 0 || !!caption.drawDataUrl);
}

/**
 * Burn the caption/signature into an image blob and return the new blob.
 * Only PNG/JPEG/WebP/AVIF are re-encoded (lossless for PNG; JPEG/WebP/AVIF
 * at 0.92); anything else (GIF, ICO, ZIP, …) is returned untouched, and
 * when the overlay is off or empty the input blob is returned as-is — so
 * the normal export is byte-identical unless the user actually added a
 * caption. AVIF re-encode falls back to the original blob on browsers that
 * cannot encode it (toBlob resolves null there).
 * The drawn-signature image is preloaded first: drawCaptionOnCanvas draws
 * it only when already decoded, and preloading makes the same data URL
 * decode-cache hit there.
 */
export async function burnCaptionIntoBlob(blob: Blob, caption: CaptionState): Promise<Blob> {
  if (!captionHasContent(caption)) return blob;
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/avif'].includes(blob.type)) return blob;
  try {
    await preloadCaptionDrawing(caption);
    const bmp = await createImageBitmap(blob);
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(bmp, 0, 0);
    drawCaptionOnCanvas(ctx, caption, c.width, c.height);
    bmp.close();
    const out = await new Promise<Blob | null>((res) => c.toBlob(res, blob.type, 0.98));
    return out || blob;
  } catch {
    return blob;
  }
}

/** Draggable caption/signature chip — the positioned overlay itself.
 * Used inside CaptionOverlay (image previews) and, standalone, over
 * canvas-based previews that have no <img> to wrap (profile-picture
 * canvas, QR preview div, photo-studio canvas). The parent must render it
 * inside a relatively-positioned container and pass that container's ref so
 * drag positions are measured against the preview box. Renders nothing
 * while the overlay is off, so it never intercepts pointer input then. */
export function CaptionDragChip({
  caption,
  onChange,
  containerRef,
}: {
  caption: CaptionState;
  onChange: (next: CaptionState) => void;
  containerRef: { current: HTMLElement | null };
}) {
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);
  const chipRef = useRef<HTMLDivElement | null>(null);

  const onPointerDown = (e: PointerEvent) => {
    if (!caption.enabled) return;
    const box = containerRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    dragRef.current = {
      dx: caption.x - (e.clientX - rect.left) / rect.width,
      dy: caption.y - (e.clientY - rect.top) / rect.height,
    };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    e.preventDefault();
  };
  const onPointerMove = (e: PointerEvent) => {
    const drag = dragRef.current;
    const box = containerRef.current;
    if (!drag || !box) return;
    const rect = box.getBoundingClientRect();
    // Clamp the centre by the chip's own half-size so the whole caption
    // stays inside the preview (a long caption dragged to a corner used
    // to clip: "ELLO TEST" with the H cut off).
    const chip = chipRef.current?.getBoundingClientRect();
    const hw = chip ? chip.width / 2 / rect.width + 0.01 : 0.02;
    const hh = chip ? chip.height / 2 / rect.height + 0.01 : 0.02;
    const x = Math.max(hw, Math.min(1 - hw, (e.clientX - rect.left) / rect.width + drag.dx));
    const y = Math.max(hh, Math.min(1 - hh, (e.clientY - rect.top) / rect.height + drag.dy));
    onChange({ ...caption, x, y });
  };
  const endDrag = () => {
    dragRef.current = null;
  };

  if (!caption.enabled) return null;
  const showText = !caption.drawDataUrl && caption.text.trim().length > 0;
  const showDraw = !!caption.drawDataUrl;

  return (
    <>
      {(showText || showDraw) && (
        <div
          ref={chipRef}
          role="button"
          aria-label="Drag to move caption"
          title="Drag to move"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="absolute z-10 cursor-move select-none"
          style={{
            left: `${caption.x * 100}%`,
            top: `${caption.y * 100}%`,
            transform: 'translate(-50%, -50%)',
            opacity: caption.opacity,
            touchAction: 'none',
          }}
        >
          {showDraw ? (
            <img
              src={caption.drawDataUrl}
              alt="Signature"
              draggable={false}
              className="block max-w-[220px]"
              style={{ width: '160px', filter: caption.color === '#ffffff' ? 'invert(1)' : undefined }}
            />
          ) : (
            <span
              className="whitespace-pre text-center block"
              style={{
                fontFamily: FONT_STACK[caption.font],
                fontWeight: caption.mode === 'signature' ? 600 : 700,
                color: caption.color,
                fontSize: 'clamp(12px, 4.5vw, 28px)',
                textShadow: '0 1px 6px rgba(0,0,0,0.55)',
                lineHeight: 1.25,
              }}
            >
              {caption.text}
            </span>
          )}
        </div>
      )}
      {!showText && !showDraw && (
        <div className="absolute inset-x-0 bottom-2 z-10 text-center text-[11px] text-white/90 pointer-events-none" style={{ textShadow: '0 1px 4px rgba(0,0,0,0.7)' }}>
          Type a caption below, then drag it anywhere on the preview
        </div>
      )}
    </>
  );
}

/** Live preview: image + draggable caption/signature overlay. */
export function CaptionOverlay({
  src,
  alt,
  caption,
  onChange,
  className,
  imgClassName,
}: {
  src: string;
  alt: string;
  caption: CaptionState;
  onChange: (next: CaptionState) => void;
  className?: string;
  // Override the preview <img> sizing. Needed when the source has no
  // intrinsic size (e.g. an SVG with a viewBox but no width/height), which
  // otherwise collapses the preview to 0px and leaves the drag chip with
  // nothing to sit on.
  imgClassName?: string;
}) {
  const boxRef = useRef<HTMLDivElement | null>(null);

  return (
    <div
      ref={boxRef}
      className={className || 'relative inline-block max-w-full rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden'}
      style={{ touchAction: 'none' }}
    >
      <img src={src} alt={alt} className={imgClassName || 'block mx-auto max-h-[480px] w-auto max-w-full object-contain'} draggable={false} />
      <CaptionDragChip caption={caption} onChange={onChange} containerRef={boxRef} />
    </div>
  );
}

/** Controls for the overlay: on/off, caption vs signature, text, draw pad, style, position presets. */
export function CaptionControls({
  caption,
  onChange,
}: {
  caption: CaptionState;
  onChange: (next: CaptionState) => void;
}) {
  const padRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [padKey, setPadKey] = useState(0);

  const set = (patch: Partial<CaptionState>) => onChange({ ...caption, ...patch });

  const padPos = (e: PointerEvent) => {
    const c = padRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };
  const padDown = (e: PointerEvent) => {
    const c = padRef.current;
    if (!c) return;
    drawingRef.current = true;
    const ctx = c.getContext('2d')!;
    ctx.strokeStyle = caption.color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    const p = padPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const padMove = (e: PointerEvent) => {
    if (!drawingRef.current) return;
    const c = padRef.current!;
    const ctx = c.getContext('2d')!;
    const p = padPos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const padUp = () => {
    drawingRef.current = false;
  };
  const useDrawing = () => {
    const c = padRef.current;
    if (!c) return;
    set({ drawDataUrl: c.toDataURL('image/png'), mode: 'signature' });
  };
  const clearPad = () => {
    const c = padRef.current;
    if (!c) return;
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    setPadKey((k) => k + 1);
  };

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 space-y-3 bg-neutral-50 dark:bg-neutral-900/50 text-xs">
      <label className="flex items-center gap-2 font-medium">
        <input type="checkbox" checked={caption.enabled} onChange={(e) => set({ enabled: (e.target as HTMLInputElement).checked })} />
        Add caption / signature on the output
        <span className="font-normal opacity-60">(optional — normal export stays as-is when off)</span>
      </label>
      {caption.enabled && (
        <>
          <div className="flex flex-wrap gap-2 items-center">
            <button type="button" className={caption.mode === 'caption' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => set({ mode: 'caption', drawDataUrl: '' })}>Caption</button>
            <button type="button" className={caption.mode === 'signature' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => set({ mode: 'signature' })}>Signature</button>
            <input
              type="text"
              value={caption.text}
              onInput={(e) => set({ text: (e.target as HTMLInputElement).value, drawDataUrl: caption.mode === 'signature' ? '' : caption.drawDataUrl })}
              placeholder={caption.mode === 'signature' ? 'Type your name as signature...' : 'Type your caption...'}
              className="input-field flex-1 min-w-[180px]"
            />
          </div>
          {caption.mode === 'signature' && (
            <div className="space-y-2">
              <div className="opacity-70">Or draw your signature:</div>
              <canvas
                key={padKey}
                ref={padRef}
                width={300}
                height={110}
                className="w-full max-w-[300px] rounded-lg border bg-white cursor-crosshair"
                style={{ touchAction: 'none' }}
                onPointerDown={padDown}
                onPointerMove={padMove}
                onPointerUp={padUp}
                onPointerCancel={padUp}
              />
              <div className="flex gap-2">
                <button type="button" className="btn-secondary text-xs" onClick={useDrawing}>Use this drawing</button>
                <button type="button" className="btn-secondary text-xs" onClick={() => { clearPad(); set({ drawDataUrl: '' }); }}>Clear</button>
                {caption.drawDataUrl && <span className="text-emerald-600 dark:text-emerald-400 self-center">Drawn signature placed — drag it on the preview</span>}
              </div>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-4">
            <label>Size ({Math.round(caption.sizeFrac * 100)}% of width)
              <input type="range" min={0.02} max={0.12} step={0.005} value={caption.sizeFrac} onChange={(e) => set({ sizeFrac: Number((e.target as HTMLInputElement).value) })} className="w-full" />
            </label>
            <label>Color
              <input type="color" value={caption.color} onChange={(e) => set({ color: (e.target as HTMLInputElement).value })} className="h-7 w-12 rounded block" />
            </label>
            <label>Opacity ({Math.round(caption.opacity * 100)}%)
              <input type="range" min={0.2} max={1} step={0.05} value={caption.opacity} onChange={(e) => set({ opacity: Number((e.target as HTMLInputElement).value) })} className="w-full" />
            </label>
            <label>Font
              <select value={caption.font} onChange={(e) => set({ font: (e.target as HTMLSelectElement).value as CaptionState['font'] })} className="input-field w-full">
                <option value="sans">Sans</option>
                <option value="serif">Serif</option>
                <option value="script">Script</option>
                <option value="mono">Mono</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="opacity-70">Quick position:</span>
            {([
              ['Top left', 0.15, 0.08],
              ['Top right', 0.85, 0.08],
              ['Centre', 0.5, 0.5],
              ['Bottom left', 0.15, 0.92],
              ['Bottom right', 0.85, 0.92],
            ] as const).map(([label, x, y]) => (
              <button key={label} type="button" className="btn-secondary text-xs" onClick={() => set({ x, y })}>{label}</button>
            ))}
            <span className="opacity-60">— or drag the text on the preview itself</span>
          </div>
        </>
      )}
    </div>
  );
}
