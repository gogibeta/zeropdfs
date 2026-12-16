import React, { useEffect, useState } from 'react';
import { getLastDownload, onDownloadChange, redownloadIfCurrent, type DownloadReadyDetail } from '../lib/sanitize';

/**
 * Global "your file is ready" bar, mounted once in BaseLayout.
 * Listens for the download-ready broadcast from downloadBlob/downloadBytes
 * (and announceDownload for plain anchor downloads) and renders a real
 * Download button. The click is a genuine user gesture, so the download
 * fires even when the automatic download from inside an async job was
 * dropped by the browser. Stays visible until dismissed, so the output can
 * be re-downloaded.
 *
 * Redesign (batch 23): the old bar was a wide centred card (max-w-xl) whose
 * full filename wrapped mid-word (break-all) and covered the preview and
 * the Touch up button. Now it is a compact card pinned to the bottom-right
 * corner, the filename is middle-truncated (full name on hover), and the
 * button just says "Download".
 */

/** Middle-truncate a long filename: "course_name_INORGANI…_compressed.pdf". */
function shortName(name: string, head = 20, tail = 14): string {
  if (name.length <= head + tail + 1) return name;
  return `${name.slice(0, head)}…${name.slice(-tail)}`;
}

export default function DownloadBar() {
  const [dl, setDl] = useState<DownloadReadyDetail | null>(() => getLastDownload());

  useEffect(() => {
    const stop = onDownloadChange(setDl);
    setDl(getLastDownload());
    return stop;
  }, []);

  if (!dl) return null;

  return (
    <div className="fixed bottom-3 inset-x-3 sm:inset-x-auto sm:bottom-4 sm:right-4 z-50 sm:w-96 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#18181b] px-3.5 py-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.12)]">
      <div className="flex items-center gap-2.5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300" aria-hidden="true">✓</span>
        <span className="min-w-0 flex-1 text-xs">
          <span className="block font-medium text-neutral-700 dark:text-neutral-200">Your file is ready</span>
          <span className="block truncate font-mono text-[11px] text-neutral-500 dark:text-neutral-400" title={dl.filename}>{shortName(dl.filename)}</span>
        </span>
        <button
          type="button"
          className="btn-primary shrink-0 !px-3 !py-1.5 text-xs"
          onClick={() => redownloadIfCurrent(dl)}
        >
          Download
        </button>
        <button
          type="button"
          className="shrink-0 text-base leading-none text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
          aria-label="Dismiss"
          onClick={() => setDl(null)}
        >
          ×
        </button>
      </div>
    </div>
  );
}
