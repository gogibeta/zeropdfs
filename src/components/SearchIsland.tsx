import { TOOLS } from '../data/tools';
import React, { useEffect, useRef, useState } from 'react';

interface SearchEntry { s: string; n: string; d: string; c: string; a?: string; }

const SearchSvg = () => (
  <svg className="h-4 w-4 text-blue-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);

export default function SearchIsland({ variant = 'nav' }: { variant?: 'nav' | 'hero' }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadIndex = async () => {
    if (index) return;
    try {
      const res = await fetch('/search-index.json');
      if (res.ok) setIndex(await res.json());
    } catch {}
  };

  useEffect(() => {
    if (variant !== 'nav') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        loadIndex();
        setOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, variant]);

  const q = query.trim().toLowerCase();
  // Ranked search: exact name/synonym phrase first (so merged tools are
  // found by every old name, e.g. "exif viewer" -> Metadata Remover),
  // then name matches, synonym matches, and description matches.
  const score = (t: SearchEntry) => {
    if (!q) return 0;
    const name = t.n.toLowerCase();
    const syn = (t.a || '').toLowerCase();
    if (name === q || syn.split(' ').join(' ').includes(q) && syn.split(/\s{2,}/).includes(q)) return 100;
    if (name.startsWith(q)) return 90;
    if (name.includes(q)) return 80;
    if (syn.includes(q)) return 70;
    if (t.s.replace(/-/g, ' ').includes(q)) return 60;
    const terms = q.split(/\s+/);
    const hay = `${name} ${syn} ${t.d.toLowerCase()} ${t.c.toLowerCase()}`;
    if (terms.every((term) => hay.includes(term))) return 40;
    if (t.d.toLowerCase().includes(q) || t.c.toLowerCase().includes(q)) return 20;
    return -1;
  };
  const matches = (index || [])
    .map((t) => ({ t, sc: score(t) }))
    .filter((x) => x.sc >= 0)
    .sort((a, b) => b.sc - a.sc)
    .slice(0, 18)
    .map((x) => x.t);

  if (variant === 'hero') {
    return (
      <div className="relative mx-auto mt-8 max-w-2xl text-left">
        <div className="flex items-center gap-3 rounded-2xl border border-neutral-300/90 dark:border-neutral-700/90 bg-white dark:bg-[#0c0c10] px-4 py-3.5 shadow-lg shadow-blue-500/5 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition">
          <SearchSvg />
          <input
            ref={inputRef}
            value={query}
            onFocus={loadIndex}
            onChange={(e) => { loadIndex(); setQuery(e.target.value); }}
            placeholder={`Search all ${TOOLS.length} tools (e.g. merge pdf, 100kb, ocr, remove bg, json, upi qr)...`}
            className="w-full bg-transparent text-sm sm:text-base outline-none"
          />
          {query && <button type="button" onClick={() => setQuery('')} className="text-neutral-400 hover:text-black dark:hover:text-white text-xs font-bold">✕</button>}
          <button type="button" onClick={() => inputRef.current?.focus()} className="btn-primary !px-4 !py-2 shrink-0">Find a tool</button>
        </div>
        {q && index && (
          <div className="absolute left-0 right-0 z-30 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] shadow-2xl divide-y divide-neutral-100 dark:divide-neutral-900">
            {matches.map((t) => (
              <a key={t.s} href={`/${t.s}/`} className="flex items-center justify-between px-4 py-3 hover:bg-indigo-500/5 transition">
                <div>
                  <div className="text-sm font-semibold">{t.n}</div>
                  <div className="text-xs text-neutral-500 line-clamp-1">{t.d}</div>
                </div>
                <span className="ml-3 shrink-0 rounded-full border border-neutral-200 dark:border-neutral-800 px-2.5 py-0.5 text-[10px] text-neutral-500">{t.c}</span>
              </a>
            ))}
            {matches.length === 0 && <div className="p-6 text-center text-sm text-neutral-500">No tools matched "{query}".</div>}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => { loadIndex(); setOpen(true); }}
        className="flex items-center gap-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-3.5 py-2 text-xs sm:text-sm text-neutral-500 hover:border-indigo-500/60 transition shadow-sm"
        aria-label="Search tools"
      >
        <SearchSvg />
        <span className="hidden sm:inline">Search {TOOLS.length} tools...</span>
        <kbd className="hidden sm:inline rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 px-1.5 py-0.5 text-[10px] font-mono">⌘K</kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-20 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-neutral-200 dark:border-neutral-800 px-4">
              <SearchSvg />
              <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Jump to any of ${TOOLS.length} tools...`} className="w-full bg-transparent py-4 text-sm outline-none" />
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-neutral-400 hover:text-black dark:hover:text-white text-xs font-bold">✕</button>
            </div>
            <div className="max-h-[420px] overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-900">
              {matches.map((t) => (
                <a key={t.s} href={`/${t.s}/`} className="flex items-center justify-between px-4 py-3 hover:bg-indigo-500/5 transition">
                  <div>
                    <div className="text-sm font-semibold">{t.n}</div>
                    <div className="text-xs text-neutral-500 line-clamp-1">{t.d}</div>
                  </div>
                  <span className="ml-3 shrink-0 rounded-full border border-neutral-200 dark:border-neutral-800 px-2.5 py-0.5 text-[10px] text-neutral-500">{t.c}</span>
                </a>
              ))}
              {index && matches.length === 0 && <div className="p-8 text-center text-sm text-neutral-500">No tools matched "{query}".</div>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
