import React, { useEffect, useState } from 'react';
import { downloadBlob, getLastDownload, onDownloadReady, type DownloadReadyDetail } from '../lib/sanitize';

/**
 * Global "your file is ready" bar, mounted once in BaseLayout.
 * Listens for the download-ready broadcast from downloadBlob/downloadBytes
 * and renders a real Download button. The click is a genuine user gesture,
 * so the download fires even when the automatic download from inside an
 * async job was dropped by the browser. Stays visible until dismissed, so
 * the output can be re-downloaded.
 */
export default function DownloadBar() {
  const [dl, setDl] = useState<DownloadReadyDetail | null>(() => getLastDownload());

  useEffect(() => onDownloadReady(setDl), []);

  if (!dl) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-2xl border border-emerald-500/40 bg-white dark:bg-[#1c1b1a] px-4 py-3 shadow-xl flex flex-wrap items-center gap-3">
      <span className="text-xs font-medium text-neutral-700 dark:text-neutral-200 min-w-0 flex-1">
        Your file is ready: <span className="font-semibold break-all">{dl.filename}</span>
        <span className="block text-[11px] text-neutral-500 dark:text-neutral-400">If the automatic download did not start, use the button.</span>
      </span>
      <button
        type="button"
        className="btn-primary shrink-0"
        onClick={() => downloadBlob(dl.blob, dl.filename)}
      >
        Download {dl.filename}
      </button>
      <button
        type="button"
        className="text-xs font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 shrink-0"
        onClick={() => setDl(null)}
      >
        Dismiss
      </button>
    </div>
  );
}
