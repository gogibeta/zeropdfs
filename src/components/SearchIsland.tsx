import React, { useEffect, useRef, useState } from 'react';

interface SearchEntry { s: string; n: string; d: string; c: string; a?: string; }

// Navigation and hero search share a request even when the user types while it loads.
let pending: Promise<SearchEntry[]> | undefined;
function getIndex() {
  return pending ??= fetch('/search-index.json').then(async response => {
    if (!response.ok) throw new Error('Search index unavailable');
    return await response.json() as SearchEntry[];
  }).catch(error => {
    pending = undefined; // A later focus should retry a transient failure.
    throw error;
  });
}

const SearchSvg = () => (
  <svg className="h-4 w-4 accent-text shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);

export default function SearchIsland({ variant = 'nav', toolCount, readQuery = false }: { variant?: 'nav' | 'hero'; toolCount: number; readQuery?: boolean }) {
  const [open, setOpen] = useState(false);
  const [inlineOpen, setInlineOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDialogElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const loadIndex = async () => {
    if (index) return;
    try {
      setFailed(false);
      setIndex(await getIndex());
    } catch { setFailed(true); }
  };

  useEffect(() => {
    if (!readQuery) return;
    const term = new URLSearchParams(location.search).get('q')?.slice(0, 160);
    if (term) { setQuery(term); setInlineOpen(true); loadIndex(); }
  }, [readQuery]);

  const showSearch = () => {
    const panel = panelRef.current;
    if (!panel || panel.open || document.documentElement.hasAttribute('data-mobile-drawer') ||
        document.querySelector('dialog:modal')) return;
    const active = document.activeElement;
    returnFocus.current = active instanceof HTMLElement && active !== document.body ? active : triggerRef.current;
    panel.showModal();
    inputRef.current?.focus();
    setOpen(true);
    loadIndex();
  };
  const afterClose = () => {
    setOpen(false);
    const target = returnFocus.current;
    (target?.isConnected ? target : triggerRef.current)?.focus({ preventScroll: true });
    returnFocus.current = null;
  };

  useEffect(() => {
    if (variant !== 'nav') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.altKey || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
      const panel = panelRef.current;
      if (panel?.open) {
        e.preventDefault();
        panel.close();
      } else if (!document.documentElement.hasAttribute('data-mobile-drawer') && !document.querySelector('dialog:modal')) {
        e.preventDefault();
        showSearch();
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
    if (name === q || syn.split(/\s{2,}/).includes(q)) return 100;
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

  const goToFirst = () => {
    if (q && matches.length) window.location.assign('/' + matches[0].s + '/');
    else inputRef.current?.focus();
  };
  const keys = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') { event.preventDefault(); goToFirst(); }
    if (event.key === 'Escape' && variant === 'hero') {
      setQuery('');
      setInlineOpen(false);
    }
    if (event.key === 'ArrowDown' && matches.length) {
      event.preventDefault();
      resultsRef.current?.querySelector<HTMLAnchorElement>('a[data-search-result]')?.focus();
    }
  };
  const resultKeys = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const active = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-search-result]') : null;
    if (event.key === 'Escape' && variant === 'hero') {
      event.preventDefault();
      inputRef.current?.focus();
      setQuery('');
      setInlineOpen(false);
      return;
    }
    if (!active || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    const links = Array.from(resultsRef.current?.querySelectorAll<HTMLAnchorElement>('a[data-search-result]') ?? []);
    const current = links.indexOf(active);
    if (current < 0) return;
    event.preventDefault();
    const next = current + (event.key === 'ArrowDown' ? 1 : -1);
    if (next < 0) inputRef.current?.focus();
    else links[Math.min(next, links.length - 1)]?.focus();
  };
  const dialogKeys = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return;
    const stops = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('input:not(:disabled), button:not(:disabled), a[href]'))
      .filter(el => !!el.getClientRects().length);
    const first = stops[0], last = stops[stops.length - 1];
    if (first && last && (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  };
  const progress = !index && <div role="status" className="px-4 py-3 text-sm">
    {failed ? <>Search unavailable. <button type="button" onClick={loadIndex} className="underline">Retry</button> or <a className="underline" href="/tools/">browse categories</a>.</> : 'Loading tools…'}
  </div>;

  if (variant === 'hero') {
    return (
      <div
        className="relative mx-auto mt-5 max-w-2xl text-left"
        onBlur={(event) => {
          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setInlineOpen(false);
        }}
      >
        <div className="flex items-center gap-2 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-[#17171b] py-2 pl-3 pr-2 shadow-sm focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent-soft)] motion-safe:transition">
          <SearchSvg />
          <input
            ref={inputRef}
            value={query}
            onFocus={() => { setInlineOpen(true); loadIndex(); }}
            onChange={(e) => { setInlineOpen(true); loadIndex(); setQuery(e.target.value); }}
            maxLength={160}
            aria-label="Find a tool"
            placeholder={'Search all ' + toolCount + ' tools'}
            onKeyDown={keys}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-neutral-600 dark:placeholder:text-neutral-400"
          />
          {query && <button type="button" aria-label="Clear search" onClick={() => { setQuery(''); inputRef.current?.focus(); }} className="h-8 w-8 shrink-0">✕</button>}
          <button type="button" aria-label="Open first match" onClick={goToFirst} className="shrink-0 rounded-lg bg-neutral-900 px-3 py-2 text-sm font-bold text-white dark:bg-neutral-100 dark:text-neutral-900">→</button>
        </div>
        {q && inlineOpen && (
          <div ref={resultsRef} onKeyDown={resultKeys} aria-label="Search results" className="absolute left-0 right-0 z-30 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#17171b] shadow-xl divide-y divide-neutral-100 dark:divide-neutral-900">
            {progress}
            {matches.map((t) => (
              <a key={t.s} href={`/${t.s}/`} data-search-result className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-indigo-500/5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] motion-safe:transition">
                <div>
                  <div className="break-words text-sm font-semibold">{t.n}</div>
                  <div className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-1">{t.d}</div>
                </div>
                <span className="ml-3 hidden sm:inline-block shrink-0 rounded-full border border-neutral-200 dark:border-neutral-800 px-2.5 py-0.5 text-[10px] text-neutral-500">{t.c}</span>
              </a>
            ))}
            {index && matches.length === 0 && <div role="status" className="p-6 text-center text-sm text-neutral-600 dark:text-neutral-400">No tools matched. Try a tool name or file type.</div>}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        onClick={showSearch}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts="Control+K Meta+K"
        className="flex items-center gap-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-3.5 py-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 hover:border-indigo-500/60 transition shadow-sm"
        aria-label="Search tools"
      >
        <SearchSvg />
        <span className="hidden sm:inline">Search {toolCount} tools...</span>
        <kbd className="hidden sm:inline rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 px-1.5 py-0.5 text-[10px] font-mono">⌘K</kbd>
      </button>

      <dialog
        ref={panelRef}
        data-search-panel
        aria-label="Search tools"
        onClose={afterClose}
        onKeyDown={dialogKeys}
        onClick={(e) => {
          if (e.target !== e.currentTarget) return;
          const r = e.currentTarget.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.currentTarget.close();
        }}
        className="tool-search-panel fixed top-[clamp(0.75rem,10dvh,5rem)] mx-auto my-0 w-[calc(100%-2rem)] max-w-2xl max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-2xl border border-neutral-200 bg-white text-neutral-950 shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm dark:border-neutral-800 dark:bg-[#0c0c10] dark:text-neutral-100"
      >
        <div className="flex items-center gap-2.5 border-b border-neutral-200 px-3 dark:border-neutral-800 sm:px-4">
          <SearchSvg />
          <input aria-label="Find a tool" ref={inputRef} onKeyDown={keys} value={query} onChange={(e) => setQuery(e.target.value)} maxLength={160} placeholder={`Jump to any of ${toolCount} tools...`} className="min-w-0 flex-1 bg-transparent py-4 text-base outline-none placeholder:text-neutral-600 focus-visible:underline focus-visible:decoration-[var(--accent)] focus-visible:underline-offset-4 dark:placeholder:text-neutral-400 sm:text-sm" />
          <button type="button" aria-label="Close search" onClick={() => panelRef.current?.close()} className="h-11 w-11 shrink-0 text-sm font-bold text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white">✕</button>
        </div>
        {open && (
          <div ref={resultsRef} onKeyDown={resultKeys} aria-label="Search results" className="max-h-[min(60dvh,420px)] overflow-y-auto overscroll-contain divide-y divide-neutral-100 dark:divide-neutral-900">
            {progress}
            {matches.map((t) => (
              <a key={t.s} href={`/${t.s}/`} data-search-result className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-indigo-500/5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] motion-safe:transition">
                <div className="min-w-0">
                  <div className="break-words text-sm font-semibold">{t.n}</div>
                  <div className="line-clamp-1 text-xs text-neutral-600 dark:text-neutral-400">{t.d}</div>
                </div>
                <span className="ml-3 hidden shrink-0 rounded-full border border-neutral-200 px-2.5 py-0.5 text-[10px] text-neutral-600 dark:border-neutral-800 dark:text-neutral-400 sm:inline-block">{t.c}</span>
              </a>
            ))}
            {index && matches.length === 0 && <div role="status" className="p-8 text-center text-sm text-neutral-600 dark:text-neutral-400">No tools matched. Try a tool name or file type.</div>}
          </div>
        )}
      </dialog>
    </>
  );
}
