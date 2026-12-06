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

export default function SmartDropIsland({ label = "DROP ANYTHING. WE'LL FIGURE OUT WHAT IT IS." }: { label?: string }) {
  const [drag, setDrag] = useState(false);
  const [detected, setDetected] = useState<{ file: File; kind: string; items: Suggestion[] } | null>(null);

  const inspect = (list: FileList | null) => {
    if (!list || !list[0]) return;
    setDetected({ file: list[0], ...detectSuggestions(list[0]) });
  };

  return (
    <div className="mx-auto mt-8 max-w-2xl">
      <label
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); inspect(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${drag ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-500/10 scale-[1.01]' : 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0c0c10] hover:border-blue-400'}`}
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l1.9 5.8h6.1l-4.9 3.6 1.9 5.8-5-3.6-5 3.6 1.9-5.8-4.9-3.6h6.1z" />
          </svg>
        </div>
        <div className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">{label}</div>
        <div className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-300">PDF, HEIC, JPG, PNG, DOCX, XLSX, PPTX, JSON, CSV, MP3, MP4, ZIP</div>
        <span className="mt-4 inline-flex items-center rounded-xl border-2 border-[#2563eb] bg-[#2563eb] text-white px-5 py-2 text-xs font-bold">
          Choose file
        </span>
        <span className="mt-4 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-700 dark:text-neutral-200">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
          YOUR FILES STAY ON THIS DEVICE
        </span>
        <input type="file" className="hidden" onChange={(e) => { inspect(e.target.files); e.target.value = ''; }} />
      </label>

      {detected && (
        <div className="mt-4 rounded-2xl border-2 border-[#1a1917] dark:border-[#e8e2d5] bg-[#fffdf9] dark:bg-[#22211f] p-4 text-left shadow-[4px_4px_0_#1a1917] dark:shadow-[4px_4px_0_#918b7e]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-neutral-700 text-xs">
            <div>
              <span className="font-mono font-bold uppercase text-emerald-600 dark:text-emerald-400">{detected.kind}</span>
              <span className="mx-1.5 text-neutral-400">•</span>
              <span className="font-semibold">{detected.file.name}</span>
              <span className="ml-1.5 text-neutral-500 font-mono">({formatBytes(detected.file.size)})</span>
            </div>
            <button type="button" onClick={() => setDetected(null)} className="text-neutral-400 hover:text-black dark:hover:text-white font-bold">✕</button>
          </div>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {detected.items.map((it) => (
              <a key={it.slug} href={`/${it.slug}/`} className="rounded-xl border-2 border-[#1a1917]/15 dark:border-[#e8e2d5]/20 p-2.5 hover:border-[#1a1917] dark:hover:border-[#e8e2d5] transition">
                <div className="text-xs font-bold">{it.name}</div>
                <div className="text-[10px] font-mono text-neutral-500 mt-0.5">{it.tag} →</div>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
