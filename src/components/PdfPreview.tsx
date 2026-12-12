import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { loadPdfJs } from '../lib/pdfEngine';

export interface PdfPreviewProps {
  file: File | Blob | null | undefined;
  title?: string;
  maxInitial?: number;
  thumbWidth?: number;
  /** Open password for encrypted files (checker unlock flow). Only used when set. */
  password?: string;
  order?: number[];
  rotations?: Record<number, number>;
  selected?: number[];
  onToggle?: (pageIdx: number) => void;
  /** Organize callbacks receive the POSITION in `order` (duplicates and
   *  blank pages share no unique source index). order entry -1 = blank. */
  onMove?: (pos: number, dir: -1 | 1) => void;
  onRotate?: (pos: number) => void;
  onDelete?: (pos: number) => void;
  onDuplicate?: (pos: number) => void;
  onInsertBlank?: (pos: number) => void;
  onPages?: (count: number) => void;
}

export default function PdfPreview({
  file,
  title = 'Live preview',
  maxInitial = 6,
  thumbWidth = 120,
  password,
  order,
  rotations,
  selected,
  onToggle,
  onMove,
  onRotate,
  onDelete,
  onDuplicate,
  onInsertBlank,
  onPages,
}: PdfPreviewProps) {
  const [numPages, setNumPages] = useState(0);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const pdfRef = useRef<any>(null);
  const renderingRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    let cancelled = false;
    setThumbs({});
    setNumPages(0);
    setExpanded(false);
    setError('');
    renderingRef.current.clear();

    if (pdfRef.current) {
      try { pdfRef.current.destroy?.(); } catch {}
      pdfRef.current = null;
    }

    if (!file) {
      onPages?.(0);
      return;
    }

    setLoading(true);
    (async () => {
      try {
        const buf = await file.arrayBuffer();
        if (cancelled) return;
        const pdf = await loadPdfJs(new Uint8Array(buf), password);
        if (cancelled) {
          try { pdf.destroy?.(); } catch {}
          return;
        }
        pdfRef.current = pdf;
        setNumPages(pdf.numPages);
        onPages?.(pdf.numPages);
      } catch {
        if (!cancelled) {
          setError('Preview unavailable for this file.');
          onPages?.(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [file, password]);

  const pageList = useMemo(() => {
    if (order && order.length > 0) return order;
    return Array.from({ length: numPages }, (_, i) => i);
  }, [order, numPages]);

  const visiblePages = useMemo(() => {
    if (expanded || pageList.length <= maxInitial) return pageList;
    return pageList.slice(0, maxInitial);
  }, [pageList, expanded, maxInitial]);

  const selectedSet = useMemo(() => (selected ? new Set(selected) : null), [selected]);

  useEffect(() => {
    const pdf = pdfRef.current;
    if (!pdf || visiblePages.length === 0) return;
    let cancelled = false;

    const toRender = visiblePages.filter(
      (idx) => idx >= 0 && idx < pdf.numPages && !thumbs[idx] && !renderingRef.current.has(idx)
    );
    if (toRender.length === 0) return;

    (async () => {
      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      for (const idx of toRender) {
        if (cancelled) break;
        if (renderingRef.current.has(idx)) continue;
        renderingRef.current.add(idx);
        try {
          const page = await pdf.getPage(idx + 1);
          if (cancelled) break;
          const baseVp = page.getViewport({ scale: 1 });
          const scale = Math.max(0.2, ((thumbWidth * dpr) / Math.max(1, baseVp.width)));
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(viewport.width));
          canvas.height = Math.max(1, Math.floor(viewport.height));
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport }).promise;
          if (cancelled) break;
          const url = canvas.toDataURL('image/jpeg', 0.82);
          setThumbs((prev) => (prev[idx] ? prev : { ...prev, [idx]: url }));
        } catch {
          // Skip individual page render failures silently
        } finally {
          renderingRef.current.delete(idx);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visiblePages, numPages, thumbWidth]);

  if (!file) return null;

  const hasOrganize = Boolean(onMove || onRotate || onDelete || onDuplicate || onInsertBlank);

  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-2">
          <span>{title}</span>
          {numPages > 0 && (
            <span className="rounded-full bg-neutral-200/80 dark:bg-neutral-800 px-2 py-0.5 font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
              {pageList.length} {pageList.length === 1 ? 'page' : 'pages'}
            </span>
          )}
        </div>
        {pageList.length > maxInitial && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            {expanded ? 'Show fewer' : `Show all ${pageList.length} pages`}
          </button>
        )}
      </div>

      {loading && (
        <div className="text-xs text-neutral-500 dark:text-neutral-400 py-4 text-center">
          Rendering preview…
        </div>
      )}

      {!loading && error && (
        <div className="text-xs text-neutral-500 dark:text-neutral-400 py-3 text-center">
          {error}
        </div>
      )}

      {!loading && !error && visiblePages.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {visiblePages.map((srcIdx, pos) => {
            const isSel = selectedSet ? selectedSet.has(srcIdx) : false;
            const rot = rotations?.[srcIdx] ?? 0;
            const imgSrc = thumbs[srcIdx];
            const clickable = Boolean(onToggle);

            return (
              <div
                key={`${srcIdx}-${pos}`}
                style={{ width: `${thumbWidth}px` }}
                className={`group flex flex-col items-center rounded-xl border p-1.5 transition-colors bg-white dark:bg-[#0c0c10] ${
                  isSel
                    ? 'border-blue-500 ring-2 ring-blue-500/25'
                    : 'border-neutral-200 dark:border-neutral-800'
                }`}
              >
                <div
                  role={clickable ? 'button' : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  onClick={clickable ? () => onToggle?.(srcIdx) : undefined}
                  onKeyDown={
                    clickable
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onToggle?.(srcIdx);
                          }
                        }
                      : undefined
                  }
                  className={`relative w-full overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center ${
                    clickable ? 'cursor-pointer' : ''
                  }`}
                  style={{ minHeight: `${Math.round(thumbWidth * 1.3)}px` }}
                >
                  {srcIdx < 0 ? (
                    <span className="text-[11px] font-mono text-neutral-400">blank page</span>
                  ) : imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={`Page ${srcIdx + 1}`}
                      loading="lazy"
                      className="w-full h-auto block transition-transform duration-150"
                      style={rot ? { transform: `rotate(${rot}deg)` } : undefined}
                    />
                  ) : (
                    <span className="text-[11px] font-mono text-neutral-400">#{srcIdx + 1}</span>
                  )}
                  {isSel && (
                    <span className="absolute top-1 right-1 rounded-full bg-blue-600 text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center shadow">
                      ✓
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex items-center justify-between w-full px-0.5 text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
                  <span>{srcIdx < 0 ? 'blank' : `p.${srcIdx + 1}`}</span>
                  {rot !== 0 && <span>{rot}°</span>}
                </div>

                {hasOrganize && (
                  <div className="mt-1 flex items-center justify-center gap-1 w-full">
                    {onMove && (
                      <button
                        type="button"
                        disabled={pos === 0}
                        onClick={() => onMove(pos, -1)}
                        title="Move left"
                        className="rounded border border-neutral-200 dark:border-neutral-700 px-1.5 py-0.5 text-[10px] disabled:opacity-30 hover:border-blue-500"
                      >
                        ←
                      </button>
                    )}
                    {onMove && (
                      <button
                        type="button"
                        disabled={pos === pageList.length - 1}
                        onClick={() => onMove(pos, 1)}
                        title="Move right"
                        className="rounded border border-neutral-200 dark:border-neutral-700 px-1.5 py-0.5 text-[10px] disabled:opacity-30 hover:border-blue-500"
                      >
                        →
                      </button>
                    )}
                    {onRotate && (
                      <button
                        type="button"
                        onClick={() => onRotate(pos)}
                        title="Rotate 90°"
                        className="rounded border border-neutral-200 dark:border-neutral-700 px-1.5 py-0.5 text-[10px] hover:border-blue-500"
                      >
                        ↻
                      </button>
                    )}
                    {onDuplicate && srcIdx >= 0 && (
                      <button
                        type="button"
                        onClick={() => onDuplicate(pos)}
                        title="Duplicate page"
                        className="rounded border border-neutral-200 dark:border-neutral-700 px-1.5 py-0.5 text-[10px] hover:border-blue-500"
                      >
                        ⧉
                      </button>
                    )}
                    {onInsertBlank && (
                      <button
                        type="button"
                        onClick={() => onInsertBlank(pos)}
                        title="Insert blank page after"
                        className="rounded border border-neutral-200 dark:border-neutral-700 px-1.5 py-0.5 text-[10px] hover:border-blue-500"
                      >
                        +▭
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(pos)}
                        title="Remove page"
                        className="rounded border border-neutral-200 dark:border-neutral-700 px-1.5 py-0.5 text-[10px] text-red-600 dark:text-red-400 hover:border-red-500"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

