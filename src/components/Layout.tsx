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
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-9 text-center transition-colors duration-150 ${
          drag ? 'border-[#1a1a1a] bg-neutral-100/80 dark:border-white dark:bg-white/5' : 'border-black/20 dark:border-white/20 bg-white dark:bg-[#18181b] hover:border-black/40 dark:hover:border-white/40'
        }`}
      >
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-black/[0.08] dark:border-white/10 bg-[#f4f4f4] text-[#1a1a1a] dark:bg-[#222226] dark:text-[#f2f2f2]">
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
        <span className="text-base sm:text-lg font-medium text-[#1a1a1a] dark:text-[#f2f2f2]">
          {label}
        </span>
        <span className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-300">
          Drag &amp; drop, browse, or paste from clipboard (Ctrl+V)
        </span>
        <span className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#1a1a1a] dark:bg-[#f2f2f2] text-white dark:text-[#111113] px-5 py-2 text-xs font-medium hover:bg-[#333333] transition-colors">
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
            <div key={`${f.name}-${idx}`} className="flex items-center justify-between rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-[#18181b] px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2.5 truncate">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#1a1917] text-[#f5f1e8] dark:bg-[#e8e2d5] dark:text-[#1a1917] font-mono text-[10px] font-bold">
                  {idx + 1}
                </span>
                <span className="truncate font-semibold">{f.name}</span>
                <span className="text-neutral-500 font-mono tabular-nums shrink-0">{formatBytes(f.size)}</span>
              </div>
              <button type="button" onClick={() => onFiles(files.filter((_, i) => i !== idx))} className="ml-2 text-neutral-400 hover:text-red-500 font-bold" aria-label="Remove file">✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
