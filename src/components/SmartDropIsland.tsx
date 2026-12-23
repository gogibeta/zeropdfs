import React, { useState } from 'react';
import { formatBytes } from '../lib/sanitize';

interface Suggestion { slug: string; name: string; tag: string; }

function detectSuggestions(file: File): { kind: string; items: Suggestion[] } {
  const n = file.name.toLowerCase();
  const t = (file.type || '').toLowerCase();
  if (t.includes('pdf') || n.endsWith('.pdf')) {
    return {
      kind: 'PDF Document',
      items: [
        { slug: 'merge-pdf', name: 'Merge PDFs', tag: 'Essential' },
        { slug: 'compress-pdf-to-100kb', name: 'Compress 100KB', tag: 'Popular' },
        { slug: 'pdf-to-word', name: 'PDF to Word', tag: 'Convert' },
        { slug: 'sign-pdf', name: 'Sign PDF', tag: 'Edit' },
        { slug: 'ocr-pdf', name: 'Batch OCR PDF', tag: 'Scan' },
        { slug: 'zero-ink-pdf', name: 'Zero-Ink Print', tag: 'Ink Saver' },
        { slug: 'smart-pdf-parser', name: 'Smart Parser', tag: 'Markdown' },
        { slug: 'auto-redact-pii', name: 'Auto-Redact PII', tag: 'Privacy' },
      ],
    };
  }
  if (n.endsWith('.heic') || n.endsWith('.heif')) {
    return {
      kind: 'Apple HEIC Photo',
      items: [
        { slug: 'heic-to-jpg', name: 'HEIC to JPG', tag: 'Instant' },
        { slug: 'heic-to-png', name: 'HEIC to PNG', tag: 'Lossless' },
        { slug: 'heic-to-webp', name: 'HEIC to WebP', tag: 'Web' },
        { slug: 'passport-photo-maker', name: 'Passport Photo', tag: 'ID Photo' },
      ],
    };
  }
  if (t.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg|ico|jfif|tiff?)$/.test(n)) {
    return {
      kind: 'Image File',
      items: [
        { slug: 'photo-editor', name: 'Photo Editor', tag: 'Edit' },
        { slug: 'compress-image-to-100kb', name: 'Under 100KB', tag: 'Popular' },
        { slug: 'remove-background', name: 'Remove BG', tag: 'Cutout' },
        { slug: 'passport-photo-maker', name: 'Passport Photo', tag: 'Pro' },
        { slug: 'images-to-pdf', name: 'Image to PDF', tag: 'PDF' },
        { slug: 'twitch-emote-resizer', name: 'Twitch Emotes', tag: 'Creator' },
        { slug: 'telegram-sticker-maker', name: 'Telegram Sticker', tag: 'Social' },
        { slug: 'instagram-carousel-splitter', name: 'IG Carousel', tag: 'Social' },
      ],
    };
  }
  if (/\.(docx?|xlsx?|pptx?|epub)$/.test(n)) {
    return {
      kind: 'Office / Ebook Document',
      items: [
        { slug: 'anything-to-pdf', name: 'Anything to PDF', tag: 'Universal' },
        { slug: 'word-to-pdf', name: 'Word to PDF', tag: 'DOCX' },
        { slug: 'excel-to-pdf', name: 'Excel to PDF', tag: 'XLSX' },
        { slug: 'pptx-to-pdf', name: 'PPTX to PDF', tag: 'Slides' },
      ],
    };
  }
  return {
    kind: 'Local File',
    items: [
      { slug: 'anything-to-pdf', name: 'Anything to PDF', tag: 'Convert' },
      { slug: 'file-inspector', name: 'File Inspector', tag: 'Inspect' },
      { slug: 'zip-studio', name: 'ZIP Studio', tag: 'Archive' },
      { slug: 'p2p-share', name: 'Direct P2P Share', tag: 'Share' },
    ],
  };
}

export default function SmartDropIsland({ label = 'Choose or drop a file to see matching tools' }: { label?: string }) {
  const [drag, setDrag] = useState(false);
  const [detected, setDetected] = useState<{ file: File; kind: string; items: Suggestion[] } | null>(null);

  const inspect = (list: FileList | null) => {
    if (!list || !list[0]) return;
    setDetected({ file: list[0], ...detectSuggestions(list[0]) });
  };

  return (
    <div className="mt-3">
      <label
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); inspect(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col gap-3 rounded-xl border px-4 py-4 motion-safe:transition-colors focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2 dark:focus-within:ring-blue-400 dark:focus-within:ring-offset-[#1b1b1e] sm:flex-row sm:items-center sm:justify-between ${
          drag
            ? 'border-dashed border-blue-600 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-500/10'
            : 'border-slate-300 bg-slate-50/70 hover:border-blue-600 dark:border-slate-600 dark:bg-[#14151a] dark:hover:border-blue-400'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3 text-left">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-[#1e2028] dark:text-slate-200" aria-hidden="true">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" focusable="false">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</div>
            <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">PDF, HEIC, JPG, PNG, DOCX, XLSX, PPTX, JSON, CSV, MP3, MP4, ZIP</div>
          </div>
        </div>
        <span aria-hidden="true" className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-[#1d4ed8] px-4 text-xs font-semibold text-white dark:bg-[#3b82f6]">
          Choose file
        </span>
        <input
          type="file"
          aria-label="Choose a file to find matching tools"
          className="sr-only"
          onChange={(e) => { inspect(e.target.files); e.target.value = ''; }}
        />
      </label>

      {detected && (
        <div className="mt-3 rounded-xl border border-slate-300 bg-white p-3.5 text-left dark:border-slate-600 dark:bg-[#18181b]">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5 text-xs dark:border-slate-700">
            <div className="min-w-0">
              <span className="font-mono font-bold uppercase text-emerald-700 dark:text-emerald-400">{detected.kind}</span>
              <span className="mx-1.5 text-slate-400">·</span>
              <span className="break-all font-semibold text-slate-900 dark:text-slate-100">{detected.file.name}</span>
              <span className="ml-1.5 font-mono text-slate-600 dark:text-slate-300">({formatBytes(detected.file.size)})</span>
            </div>
            <button
              type="button"
              onClick={() => setDetected(null)}
              aria-label="Clear selected file suggestions"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:focus-visible:outline-blue-400"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {detected.items.map((it) => (
              <a
                key={it.slug}
                href={`/${it.slug}/`}
                className="flex min-h-[44px] flex-col justify-center rounded-lg border border-slate-300 px-3 py-2 text-slate-900 hover:border-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-600 dark:text-slate-100 dark:hover:border-blue-400 dark:focus-visible:outline-blue-400 motion-safe:transition-colors"
              >
                <div className="text-xs font-semibold">{it.name}</div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">{it.tag} →</div>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
