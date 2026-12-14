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
        { slug: 'compress-pdf-to-100kb', name: 'Target 100 KB', tag: 'Compress' },
        { slug: 'pdf-to-word', name: 'PDF to Word', tag: 'Convert' },
        { slug: 'sign-pdf', name: 'Sign PDF', tag: 'Edit' },
        { slug: 'ocr-pdf', name: 'OCR PDF', tag: 'Scan' },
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
        { slug: 'heic-to-jpg', name: 'HEIC to JPG', tag: 'Photo' },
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
        { slug: 'compress-image-to-100kb', name: '100 KB photo', tag: 'Compress' },
        { slug: 'remove-background', name: 'Remove BG', tag: 'Cutout' },
        { slug: 'passport-photo-maker', name: 'Passport Photo', tag: 'ID photo' },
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
        ...(n.endsWith('.docx') ? [{ slug: 'word-to-pdf', name: 'Word to PDF', tag: 'DOCX' }] : []),
        ...(/\.xlsx?$/.test(n) ? [{ slug: 'excel-to-pdf', name: 'Excel to PDF', tag: 'Sheet' }] : []),
        ...(n.endsWith('.pptx') ? [{ slug: 'pptx-to-pdf', name: 'PPTX to PDF', tag: 'Slides' }] : []),
      ],
    };
  }
  return {
    kind: 'Local File',
    items: [
      { slug: 'anything-to-pdf', name: 'Anything to PDF', tag: 'Convert' },
      { slug: 'file-inspector', name: 'File Inspector', tag: 'Inspect' },
      { slug: 'zip-create', name: 'Create ZIP', tag: 'Archive' },
      { slug: 'p2p-share', name: 'Direct P2P Share', tag: 'Share' },
    ],
  };
}

export default function SmartDropIsland({ label = 'Drop a file here' }: { label?: string }) {
  const [drag, setDrag] = useState(false);
  const [detected, setDetected] = useState<{ name: string; size: number; multiple: boolean; kind: string; items: Suggestion[] } | null>(null);

  const inspect = (list: FileList | null) => {
    if (!list || !list[0]) return;
    setDetected({ name: list[0].name, size: list[0].size, multiple: list.length > 1, ...detectSuggestions(list[0]) });
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-2xl">
      <label
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); inspect(e.dataTransfer.files); }}
        className={'flex cursor-pointer flex-col items-center justify-center rounded-[var(--card-radius)] border border-dashed p-5 text-center focus-within:ring-2 focus-within:ring-[var(--accent)] motion-safe:transition-colors ' +
          (drag ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-neutral-300 bg-neutral-50 hover:border-[var(--accent)] dark:border-neutral-600 dark:bg-[#212228]') +
          (detected ? '' : ' sm:min-h-[265px]')}
      >
        {!detected && <>
          <svg className="mb-4 h-12 w-12 accent-text" aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 9v32a3 3 0 0 0 3 3h24a3 3 0 0 0 3-3V15L27 4H11a3 3 0 0 0-3 3v2M27 4v11h11M23 34V19m-6 6 6-6 6 6"/>
          </svg>
          <span className="text-xl font-semibold tracking-tight">{drag ? 'Release for suggestions' : label}</span>
          <span className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-300">PDF, photos, Office documents and more</span>
        </>}
        <span className={'rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-neutral-100 dark:text-neutral-900 ' + (!detected ? 'mt-5' : '')}>
          {detected ? 'Choose another file' : 'Choose file'}
        </span>
        {!detected && <span className="mt-3 text-xs text-neutral-600 dark:text-neutral-300">Suggestions use the file type, not its contents.</span>}
        <input type="file" aria-label="Choose file for suggestions" className="sr-only" onChange={(e) => { inspect(e.target.files); e.target.value = ''; }} />
      </label>
      {detected && (
        <div className="file-choices mt-3 rounded-[var(--card-radius)] border border-neutral-200 p-4 text-left dark:border-neutral-700">
          <div className="flex items-start justify-between gap-2">
            <div role="status" className="min-w-0 text-xs [overflow-wrap:anywhere]">
              <strong data-clarity-mask="true">{detected.name}</strong>
              <div className="mt-1 text-neutral-600 dark:text-neutral-300">{detected.kind} · {formatBytes(detected.size)}</div>
              {detected.multiple && <p className="mt-2">Suggestions use the first file only.</p>}
            </div>
            <button type="button" aria-label="Clear file suggestions" onClick={() => setDetected(null)} className="h-9 w-9 shrink-0">✕</button>
          </div>
          <p className="mt-3 text-sm">Choose a tool, then select your file again.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {detected.items.map((it) => (
              <a key={it.slug} href={'/' + it.slug + '/'} className="rounded-lg border border-neutral-200 p-2.5 text-xs font-semibold hover:border-[var(--accent)] dark:border-neutral-700">{it.name} →</a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
