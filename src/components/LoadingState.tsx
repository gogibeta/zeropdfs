import React, { useCallback, useRef, useState } from 'react';

/**
 * LoadingState — the one shared loading UI for every tool's async job
 * (TOP TO-DO #1, user order 2026-12-05).
 *
 * Every Run/Generate click renders this while the job is running:
 *  - a shimmer skeleton mirroring the expected result layout (variant),
 *  - a live status line (aria-live, so screen readers hear progress),
 *  - a progress bar when a 0-100 value is measurable, indeterminate otherwise.
 * 150 ms fade-in on mount; all animation stops under prefers-reduced-motion
 * (see src/index.css).
 *
 * Usage (each async tool family already owns busy/progress/status state):
 *   {busy && <LoadingState status={status} progress={progress} variant="document" />}
 * Files without a numeric progress just omit it and get the indeterminate bar.
 */
export type LoadingVariant = 'document' | 'image' | 'lines' | 'table' | 'cards';

/**
 * yieldToPaint — await this right after setBusy(true) at the top of every
 * async tool job. Preact only commits the busy render (and the browser only
 * paints it) once the current task yields; a job that does heavy synchronous
 * work (FFT, canvas, pdf-lib) straight after setBusy(true) would otherwise
 * finish before the loading UI ever gets a frame. Two animation frames give
 * the skeleton a real paint; the setTimeout fallback covers backgrounded tabs
 * where rAF never fires.
 */
export function yieldToPaint(): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    setTimeout(finish, 50);
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(finish));
    }
  });
}

/**
 * useBusyJob — the busy state for an async tool job, with a minimum display
 * time. `begin()` sets busy and yields to a paint (see yieldToPaint);
 * `end()` clears busy, but never sooner than `minMs` after `begin()`, so a
 * 100 ms job still shows its loading state instead of flashing past it.
 * Use it instead of a raw `useState(false)` + setBusy pair:
 *   const { busy, begin, end } = useBusyJob();
 *   const run = async () => { await begin(); try { ... } finally { end(); } };
 */
export function useBusyJob(minMs = 600): {
  busy: boolean;
  begin: () => Promise<void>;
  end: () => void;
} {
  const [busy, setBusyState] = useState(false);
  const startedRef = useRef(0);
  const begin = useCallback(async () => {
    startedRef.current = Date.now();
    setBusyState(true);
    await yieldToPaint();
  }, []);
  const end = useCallback(() => {
    const elapsed = Date.now() - startedRef.current;
    if (elapsed >= minMs) setBusyState(false);
    else window.setTimeout(() => setBusyState(false), minMs - elapsed);
  }, [minMs]);
  return { busy, begin, end };
}

function Block({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div aria-hidden="true" className={`zp-shimmer ${className || ''}`} style={style} />;
}

export default function LoadingState({
  status,
  progress,
  detail,
  variant = 'lines',
  label,
}: {
  /** Live status text, e.g. "Compressing… 45%" — shown next to the spinner. */
  status?: string;
  /** 0-100 when measurable; null/undefined = indeterminate bar. */
  progress?: number | null;
  /** Second line of detail, e.g. "12.4 MB / 30.1 MB · one-time download, cached after". */
  detail?: string;
  /** Skeleton shape mirroring the result layout. */
  variant?: LoadingVariant;
  /** Accessible label for the region. */
  label?: string;
}) {
  const pct = progress == null ? null : Math.max(0, Math.min(100, Math.round(progress)));
  return (
    <div className="zp-loading" role="status" aria-live="polite" aria-label={label || 'Working'}>
      <div className="flex items-center gap-2 text-xs">
        <span className="zp-spinner" aria-hidden="true" />
        <span className="font-medium text-neutral-600 dark:text-neutral-300">{status || 'Working…'}</span>
        {pct != null && <span className="font-mono font-bold">{pct}%</span>}
      </div>
      {detail && <div className="mt-1 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">{detail}</div>}
      <div className="zp-progress" aria-hidden="true">
        <div className={pct != null ? 'zp-progress-bar' : 'zp-progress-bar zp-progress-indeterminate'} style={pct != null ? { width: `${pct}%` } : undefined} />
      </div>
      <div aria-hidden="true" className="mt-3 space-y-2">
        {variant === 'document' && (
          <>
            <Block className="h-44 rounded-xl" />
            <Block className="h-3 w-3/4 rounded" />
            <Block className="h-3 w-1/2 rounded" />
          </>
        )}
        {variant === 'image' && (
          <>
            <Block className="aspect-video w-full rounded-xl" />
            <Block className="h-3 w-2/3 rounded" />
          </>
        )}
        {variant === 'table' && (
          <>
            <Block className="h-8 rounded-lg" />
            <Block className="h-8 rounded-lg" />
            <Block className="h-8 w-5/6 rounded-lg" />
            <Block className="h-3 w-1/3 rounded" />
          </>
        )}
        {variant === 'cards' && (
          <div className="grid grid-cols-3 gap-2">
            <Block className="h-20 rounded-xl" />
            <Block className="h-20 rounded-xl" />
            <Block className="h-20 rounded-xl" />
          </div>
        )}
        {variant === 'lines' && (
          <>
            <Block className="h-4 w-full rounded" />
            <Block className="h-4 w-11/12 rounded" />
            <Block className="h-4 w-2/3 rounded" />
          </>
        )}
      </div>
    </div>
  );
}
