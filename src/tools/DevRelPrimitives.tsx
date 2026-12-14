import React, { useEffect, useRef, useState } from 'react';
import { downloadBlob } from '../lib/sanitize';

// Reusable local developer-tool form and export building blocks.
export function CopyBtn({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn-primary min-h-[44px]"
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch { /* clipboard may be blocked */ }
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
    >
      {done ? 'Copied' : label}
    </button>
  );
}

export function DlBtn({ text, filename, label, type = 'text/plain' }: { text: string; filename: string; label: string; type?: string }) {
  return (
    <button type="button" className="btn-secondary min-h-[44px]" onClick={() => downloadBlob(new Blob([text], { type }), filename)}>
      {label}
    </button>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be] [overflow-wrap:anywhere]">{label}</span>
      {children}
    </label>
  );
}

export function Output({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">{label}</span>
      <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 font-mono text-xs leading-relaxed text-[#14161c] dark:border-[#323238] dark:bg-[#161618] dark:text-[#f2f2f4]">{text}</pre>
    </div>
  );
}

export const inputCls = 'input-field min-h-[44px] w-full';

export const num120 = (v: any, fallback = 0) => {
  const n = parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : fallback;
};

export const lines120 = (s: string) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);

export const money120 = (cur: string, n: number, dec = 0) =>
  (n < 0 ? '-' : '') + cur + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });

export const csvEsc120 = (v: any) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

export function useLocal120(key: string, initial: any) {
  const [value, setValue] = useState<any>(initial);
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw));
    } catch { /* storage unavailable */ }
    loaded.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (loaded.current) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
    }
  }, [key, value]);
  return [value, setValue] as const;
}

export function Stat120({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-[#e6e7ea] p-3 text-center dark:border-[#323238]">
      <p className="text-lg font-bold tabular-nums">{value}</p>
      <p className="text-xs font-semibold">{label}</p>
      {sub ? <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{sub}</p> : null}
    </div>
  );
}

export const th120 = 'p-3 font-semibold';

export const td120 = 'p-3 tabular-nums';

export const tableWrap120 = 'overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]';

export const row120 = 'border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]';

export const DEVREL_CURRENCY_SYMBOLS: Record<string, string> = { USD: '$', EUR: '€', GBP: '£' };
