import React, { useEffect, useState } from 'react';
import { formatBytes } from '../lib/sanitize';

export const DropZone: React.FC<{
  accept?: string;
  multiple?: boolean;
  label?: string;
  files: File[];
  onFiles: (files: File[]) => void;
}> = ({ accept = '.pdf,application/pdf', multiple = false, label = 'DROP A FILE TO PROCESS', files, onFiles }) => {
  const [drag, setDrag] = useState(false);

  const handleList = (list: FileList | File[] | null) => {
    if (!list || !list.length) return;
    const arr = Array.from(list);
    onFiles(multiple ? [...files, ...arr] : [arr[0]]);
  };

  // Support Ctrl+V clipboard screenshot/file paste directly into any tool!
  // NOTE: onFiles MUST be in the deps — without it the listener keeps the
  // mount-time handler, so a file pasted after typing a passphrase (e.g. in
  // Encrypt File) was processed with the initial state, not the typed value.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.files;
      if (items && items.length > 0) {
        handleList(items);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [files, multiple, onFiles]);

  return (
    <div className="space-y-4">
      <label
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleList(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
          drag ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-500/10 scale-[1.01]' : 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0c0c10] hover:border-blue-400'
        }`}
      >
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
        <span className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
          {label}
        </span>
        <span className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-300">
          Drag &amp; drop, browse, or paste from clipboard (Ctrl+V)
        </span>
        <span className="mt-5 inline-flex items-center justify-center rounded-xl border-2 border-[#2563eb] bg-[#2563eb] text-white px-6 py-2.5 text-sm font-bold shadow-sm">
          Choose file{multiple ? 's' : ''}
        </span>
        <span className="mt-5 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-700 dark:text-neutral-200">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-emerald-400/30" />
          YOUR FILES STAY ON THIS DEVICE
        </span>
        <input type="file" accept={accept} multiple={multiple} className="hidden" onChange={(e) => { const input = e.currentTarget; const fl = input.files; handleList(fl); setTimeout(() => { try { input.value = ''; } catch {} }, 50); }} />
      </label>

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((f, idx) => (
            <div key={`${f.name}-${idx}`} className="flex items-center justify-between rounded-xl border-2 border-[#1a1917]/15 dark:border-[#e8e2d5]/20 bg-[#fffdf9] dark:bg-[#191816] px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2.5 truncate">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#1a1917] text-[#f5f1e8] dark:bg-[#e8e2d5] dark:text-[#1a1917] font-mono text-[10px] font-bold">
                  {idx + 1}
                </span>
                <span className="truncate font-semibold">{f.name}</span>
                <span className="text-neutral-500 font-mono shrink-0">{formatBytes(f.size)}</span>
              </div>
              <button type="button" onClick={() => onFiles(files.filter((_, i) => i !== idx))} className="ml-2 text-neutral-400 hover:text-red-500 font-bold" aria-label="Remove file">✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
