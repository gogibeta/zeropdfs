import React, { useEffect, useRef, useState } from 'react';
import { formatBytes } from '../lib/sanitize';

export const DropZone: React.FC<{
  accept?: string;
  multiple?: boolean;
  label?: string;
  files: File[];
  onFiles: (files: File[]) => void;
}> = ({ accept = '.pdf,application/pdf', multiple = false, label = 'Choose a file to process', files, onFiles }) => {
  const pickerRef = useRef<HTMLInputElement>(null);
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
    <div className="space-y-3">
      <label
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleList(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center gap-3 rounded-xl border px-4 py-4 text-center motion-safe:transition-colors focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2 dark:focus-within:ring-blue-400 dark:focus-within:ring-offset-[#1b1b1e] sm:px-6 sm:py-5 ${
          drag ? 'border-dashed border-blue-600 bg-blue-50 dark:border-blue-400 dark:bg-blue-500/10' : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-[#18181b] hover:border-blue-600 dark:hover:border-blue-400'
        }`}
      >
        <svg aria-hidden="true" className="h-7 w-7 text-slate-700 dark:text-slate-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
          {label}
        </span>
        <span aria-hidden="true" className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#1a1a1a] px-5 text-sm font-semibold text-white dark:bg-[#f2f2f2] dark:text-[#111113]">
          Choose file{multiple ? 's' : ''}
        </span>
        <span className="text-xs text-slate-600 dark:text-slate-300">
          Or drop files here or paste from the clipboard (Ctrl+V).
        </span>
        <input ref={pickerRef} type="file" aria-label={multiple ? 'Choose files' : 'Choose file'} accept={accept} multiple={multiple} className="sr-only" onChange={(e) => { const input = e.currentTarget; const fl = input.files; handleList(fl); setTimeout(() => { try { input.value = ''; } catch {} }, 50); }} />
      </label>

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((f, idx) => (
            <div key={`${f.name}-${idx}`} className="flex items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-600 dark:bg-[#18181b]">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#1a1917] text-[#f5f1e8] dark:bg-[#e8e2d5] dark:text-[#1a1917] font-mono text-[10px] font-bold">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="[overflow-wrap:anywhere] font-semibold" title={f.name}>{f.name}</div>
                  <div className="text-slate-600 dark:text-slate-300 font-mono tabular-nums">{formatBytes(f.size)}</div>
                </div>
              </div>
              <button type="button" onClick={() => { onFiles(files.filter((_, i) => i !== idx)); pickerRef.current?.focus(); }} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:outline-blue-400" aria-label={`Remove file ${idx + 1}: ${f.name}`}>
                <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
