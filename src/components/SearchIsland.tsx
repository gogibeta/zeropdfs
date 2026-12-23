import { TOOLS } from '../data/tools';
import React, { useEffect, useRef, useState } from 'react';

interface SearchEntry { s: string; n: string; d: string; c: string; a?: string; }

const SearchSvg = () => (
  <svg className="h-4 w-4 text-blue-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);

export default function SearchIsland({ variant = 'nav' }: { variant?: 'nav' | 'hero' | 'catalog' }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [catalogRequested, setCatalogRequested] = useState(false);
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [catalogStatus, setCatalogStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

  // The catalog route accepts an initial query from the browser URL only.
  // No URL updates, persistence, or query-bearing request is made here.
  useEffect(() => {
    if (variant !== 'catalog') return;
    const initial = new URLSearchParams(window.location.search).get('q') ?? '';
    setQuery(initial);
    if (initial.trim()) setCatalogRequested(true);
  }, [variant]);

  useEffect(() => {
    if (variant !== 'catalog' || !catalogRequested) return;
    const controller = new AbortController();
    setCatalogStatus('loading');
    const fetchCatalog = async () => {
      try {
        const res = await fetch('/search-index.json', { signal: controller.signal, mode: 'same-origin', redirect: 'error', referrerPolicy: 'no-referrer' });
        if (!res.ok) throw new Error('Search index unavailable');
        const data: unknown = await res.json();
        const knownSlugs = new Set(TOOLS.map((t) => t.slug));
        if (!Array.isArray(data) || data.length !== knownSlugs.size || !data.every((t) =>
          t && typeof t.s === 'string' && knownSlugs.has(t.s) &&
          typeof t.n === 'string' && typeof t.d === 'string' && typeof t.c === 'string' &&
          (t.a === undefined || typeof t.a === 'string')
        ) || new Set(data.map((t) => t.s)).size !== knownSlugs.size) {
          throw new Error('Search index unavailable');
        }
        if (!controller.signal.aborted) {
          setIndex(data as SearchEntry[]);
          setCatalogStatus('ready');
        }
      } catch {
        if (!controller.signal.aborted) setCatalogStatus('error');
      }
    };
    void fetchCatalog();
    return () => controller.abort();
  }, [variant, catalogRequested, catalogAttempt]);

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

  if (variant === 'catalog') {
    const ready = catalogStatus === 'ready';
    return (
      <section aria-labelledby="catalog-search-title" className="mb-6 rounded-xl border border-slate-300 bg-white p-4 dark:border-slate-600 dark:bg-[#1b1b1e] sm:mb-8">
        <h2 id="catalog-search-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">Search all tools</h2>
        <label htmlFor="catalog-tool-query" className="mt-3 block text-sm font-semibold text-slate-700 dark:text-slate-200">Tool or task</label>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            id="catalog-tool-query"
            type="search"
            value={query}
            onInput={(e) => { const next = e.currentTarget.value; setQuery(next); if (next.trim()) setCatalogRequested(true); }}
            placeholder="e.g. merge PDF, resize image"
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-600 dark:bg-[#161618] dark:text-slate-100 dark:focus-visible:outline-blue-300"
          />
          {query && <button type="button" onClick={() => { setQuery(''); inputRef.current?.focus(); }} className="min-h-11 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:outline-blue-300">Clear search</button>}
        </div>
        <p role="status" className="mt-3 text-xs text-slate-600 dark:text-slate-300">
          {!q ? 'Enter a tool name or task, or browse the categories below.' :
            catalogStatus === 'error' ? 'Search is temporarily unavailable. You can still browse all categories below.' :
            !ready ? 'Loading search results…' :
            !matches.length ? 'No tools matched. Try another name or browse the categories below.' :
            `Showing ${matches.length} matching tool${matches.length === 1 ? '' : 's'} (up to 18 results).`}
        </p>
        {q && catalogStatus === 'error' && <button type="button" onClick={() => { setCatalogAttempt((n) => n + 1); inputRef.current?.focus(); }} className="mt-2 min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:outline-blue-300">Retry search</button>}
        <div aria-busy={!!q && !ready && catalogStatus !== 'error'}>
          {q && ready && matches.length > 0 && (
            <ul aria-label="Matching tools" className="mt-3 grid gap-2 sm:grid-cols-2">
              {matches.map((t) => (
                <li key={t.s} className="min-w-0">
                  <a href={`/${t.s}/`} className="block min-h-11 rounded-lg border border-slate-300 p-3 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-600 dark:hover:bg-slate-800 dark:focus-visible:outline-blue-300">
                    <div className="break-words text-sm font-semibold text-slate-900 dark:text-slate-100">{t.n}</div>
                    <div className="mt-1 break-words text-xs text-slate-600 dark:text-slate-300">{t.c}</div>
                    <div className="mt-1 break-words text-xs text-slate-600 dark:text-slate-300">{t.d}</div>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    );
  }

  if (variant === 'hero') {
    return (
      <div className="relative mx-auto mt-8 max-w-2xl text-left">
        <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-2xl border border-neutral-300/90 dark:border-neutral-700/90 bg-white dark:bg-[#0c0c10] px-3 py-2.5 shadow-lg shadow-blue-500/5 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 motion-safe:transition-colors sm:flex-nowrap sm:gap-3 sm:px-4">
          <SearchSvg />
          <input
            ref={inputRef}
            value={query}
            onFocus={loadIndex}
            onChange={(e) => { loadIndex(); setQuery(e.target.value); }}
            aria-label="Search all tools"
            placeholder={`Search all ${TOOLS.length} tools (e.g. merge pdf, 100kb, ocr, remove bg, json, upi qr)...`}
            className="min-h-11 min-w-0 flex-1 basis-[8rem] bg-transparent text-sm sm:text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300"
          />
          {query && <button type="button" aria-label="Clear search" onClick={() => { setQuery(''); inputRef.current?.focus(); }} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:text-slate-300 dark:hover:text-white dark:focus-visible:outline-blue-300 text-xs font-bold">✕</button>}
          <button type="button" onClick={() => inputRef.current?.focus()} className="btn-primary min-h-11 !px-4 !py-2 shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300">Find a tool</button>
        </div>
        {q && index && (
          <div className="absolute left-0 right-0 z-30 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] shadow-2xl divide-y divide-neutral-100 dark:divide-neutral-900">
            {matches.map((t) => (
              <a key={t.s} href={`/${t.s}/`} className="flex min-h-11 items-center justify-between px-4 py-3 hover:bg-indigo-500/5 motion-safe:transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300">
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
        className="flex min-h-11 min-w-11 items-center gap-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-3.5 py-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 hover:border-indigo-500/60 motion-safe:transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300"
        aria-label="Search tools"
        aria-expanded={open}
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
              <input autoFocus aria-label="Search tools" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Jump to any of ${TOOLS.length} tools...`} className="min-h-11 min-w-0 flex-1 bg-transparent py-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300" />
              <button type="button" aria-label="Close search" onClick={() => setOpen(false)} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:text-slate-300 dark:hover:text-white dark:focus-visible:outline-blue-300 text-xs font-bold">✕</button>
            </div>
            <div className="max-h-[420px] overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-900">
              {matches.map((t) => (
                <a key={t.s} href={`/${t.s}/`} className="flex min-h-11 items-center justify-between px-4 py-3 hover:bg-indigo-500/5 motion-safe:transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300">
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
