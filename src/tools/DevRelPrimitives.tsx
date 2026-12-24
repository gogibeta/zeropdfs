import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { downloadBlob } from '../lib/sanitize';

const inputCls = 'input-field min-h-[44px] w-full';

function CopyBtn({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState<{ text: string; kind: 'copied' | 'error' } | null>(null);
  const epoch = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimer = () => {
    if (timer.current !== null) { clearTimeout(timer.current); timer.current = null; }
  };
  useLayoutEffect(() => {
    ++epoch.current;
    clearTimer();
    setStatus(null);
    return () => { ++epoch.current; clearTimer(); };
  }, [text]);
  const visible = status?.text === text ? status.kind : null;
  return (
    <>
    <button
      type="button"
      className="btn-primary min-h-[44px]"
      onClick={async () => {
        const ticket = ++epoch.current;
        clearTimer();
        setStatus(null);
        let kind: 'copied' | 'error';
        try {
          if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') throw new Error('Clipboard unavailable');
          await navigator.clipboard.writeText(text);
          kind = 'copied';
        } catch { kind = 'error'; }
        if (ticket !== epoch.current) return;
        setStatus({ text, kind });
        timer.current = setTimeout(() => {
          if (ticket === epoch.current) {
            setStatus(null);
            timer.current = null;
          }
        }, 1600);
      }}
    >
      {visible === 'copied' ? 'Copied' : visible === 'error' ? 'Could not copy' : label}
    </button>
    <span role="status" className="sr-only">{visible === 'copied' ? 'Copied' : visible === 'error' ? 'Could not copy' : ''}</span>
    </>
  );
}

function DlBtn({ text, filename, label, type = 'text/plain' }: { text: string; filename: string; label: string; type?: string }) {
  return (
    <button type="button" className="btn-secondary min-h-[44px]" onClick={() => downloadBlob(new Blob([text], { type }), filename)}>
      {label}
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">{label}</span>
      {children}
    </label>
  );
}

function Output({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">{label}</span>
      <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 font-mono text-xs leading-relaxed text-[#14161c] dark:border-[#323238] dark:bg-[#161618] dark:text-[#f2f2f4]">{text}</pre>
    </div>
  );
}

function useLocal120(key: string, initial: any) {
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

export { CopyBtn, DlBtn, Field, Output, inputCls, useLocal120 };
