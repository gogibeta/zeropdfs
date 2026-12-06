// Gemini Watermark Remover — removes the visible Gemini logo watermark from
// AI-generated images with pixel-exact reverse alpha blending.
//
// Engine: @pilio/gemini-watermark-remover (MIT, github.com/GargantuaX/
// gemini-watermark-remover), run in a Web Worker. Only the visible logo in
// the bottom-right corner is removed; SynthID and other invisible marks are
// NOT removed. If no Gemini watermark is found the file is left unchanged
// and the UI says so — no fake "cleaned" download is ever offered.
import React, { useEffect, useRef, useState } from 'react';
import { ToolDef } from '../data/tools';
import { DropZone } from './Layout';
import { announceDownload, downloadBlob, formatBytes } from '../lib/sanitize';

type ItemStatus = 'queued' | 'processing' | 'done' | 'clean' | 'error';

interface GwrMeta {
  applied?: boolean;
  skipReason?: string | null;
  size?: number | null;
  position?: { x: number; y: number; width: number; height: number } | null;
  config?: { logoSize?: number; marginRight?: number; marginBottom?: number } | null;
}

interface Item {
  id: number;
  name: string;
  size: number;
  w: number;
  h: number;
  origUrl: string;
  status: ItemStatus;
  resultUrl?: string;
  meta?: GwrMeta;
  error?: string;
  ms?: number;
}

let nextId = 1;

export default function GeminiWatermarkRemover({ tool }: { tool: ToolDef }) {
  const [items, setItems] = useState<Item[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [view, setView] = useState<'after' | 'before' | 'split'>('after');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const dataRef = useRef(new Map<number, ImageData>());
  const blobRef = useRef(new Map<number, Blob>());
  const workerRef = useRef<Worker | null>(null);
  const queueRef = useRef<number[]>([]);
  const activeRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      itemsRef.current.forEach((it) => {
        URL.revokeObjectURL(it.origUrl);
        if (it.resultUrl) URL.revokeObjectURL(it.resultUrl);
      });
    };
  }, []);

  function getCanvas() {
    if (!canvasRef.current) canvasRef.current = document.createElement('canvas');
    return canvasRef.current;
  }

  function ensureWorker(): Worker {
    if (!workerRef.current) {
      const w = new Worker(new URL('../lib/geminiWorker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e: MessageEvent) => {
        const { id, ok, imageData, meta, error } = e.data as {
          id: number; ok: boolean; imageData?: ImageData; meta?: GwrMeta; error?: string;
        };
        const started = (w as unknown as { _started?: number })._started;
        const ms = started ? Math.round(performance.now() - started) : undefined;
        activeRef.current = null;
        if (ok && imageData) {
          const m = meta || {};
          if (m.applied) {
            const c = getCanvas();
            c.width = imageData.width;
            c.height = imageData.height;
            const ctx = c.getContext('2d')!;
            ctx.putImageData(new ImageData(new Uint8ClampedArray(imageData.data), imageData.width, imageData.height), 0, 0);
            c.toBlob((blob) => {
              if (!blob) {
                setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status: 'error', error: 'PNG encode failed' } : it)));
                pump();
                return;
              }
              blobRef.current.set(id, blob);
              const url = URL.createObjectURL(blob);
              setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status: 'done', resultUrl: url, meta: m, ms } : it)));
              pump();
            }, 'image/png');
          } else {
            setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status: 'clean', meta: m, ms } : it)));
            pump();
          }
        } else {
          setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status: 'error', error: error || 'Processing failed' } : it)));
          pump();
        }
      };
      w.onerror = () => {
        setNote('The removal worker failed to start in this browser. Try reloading the page.');
        setBusy(false);
      };
      workerRef.current = w;
    }
    return workerRef.current;
  }

  function pump() {
    if (activeRef.current !== null) return;
    const next = queueRef.current.shift();
    if (next === undefined) {
      setBusy(false);
      return;
    }
    const data = dataRef.current.get(next);
    if (!data) {
      setItems((prev) => prev.map((it) => (it.id === next ? { ...it, status: 'error', error: 'Could not read image pixels' } : it)));
      pump();
      return;
    }
    setBusy(true);
    activeRef.current = next;
    setItems((prev) => prev.map((it) => (it.id === next ? { ...it, status: 'processing' } : it)));
    const w = ensureWorker();
    (w as unknown as { _started?: number })._started = performance.now();
    w.postMessage({ id: next, imageData: data });
  }

  async function addFiles(list: File[]) {
    // DropZone passes the FULL current selection (additions and removals),
    // so sync to it: drop removed items, add only genuinely new files.
    setFiles(list);
    const current = itemsRef.current;
    const gone = current.filter((it) => !list.some((f) => f.name === it.name && f.size === it.size));
    if (gone.length) {
      gone.forEach((it) => {
        URL.revokeObjectURL(it.origUrl);
        if (it.resultUrl) URL.revokeObjectURL(it.resultUrl);
        dataRef.current.delete(it.id);
        blobRef.current.delete(it.id);
      });
      queueRef.current = queueRef.current.filter((id) => !gone.some((g) => g.id === id));
      setItems((prev) => prev.filter((it) => !gone.some((g) => g.id === it.id)));
      if (selectedId !== null && gone.some((g) => g.id === selectedId)) setSelectedId(null);
    }
    const imgs: File[] = list.filter(
      (f) => f.type.startsWith('image/') && !current.some((it) => it.name === f.name && it.size === f.size)
    );
    if (list.length > 0 && !imgs.length && !gone.length) {
      setNote('Please drop an image file (JPG, PNG or WebP).');
      return;
    }
    setNote('');
    const fresh: Item[] = [];
    for (const f of imgs) {
      try {
        const bmp = await createImageBitmap(f);
        // NB: read width/height BEFORE close() — close() zeroes them.
        const w = bmp.width;
        const h = bmp.height;
        const c = getCanvas();
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(bmp, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        bmp.close();
        const id = nextId++;
        dataRef.current.set(id, imageData);
        fresh.push({
          id, name: f.name, size: f.size, w, h,
          origUrl: URL.createObjectURL(f), status: 'queued',
        });
      } catch {
        setNote(`Could not read ${f.name} — try a JPG, PNG or WebP file.`);
      }
    }
    if (!fresh.length) return;
    setItems((prev) => {
      const all = [...prev, ...fresh];
      if (selectedId === null && fresh[0]) setSelectedId(fresh[0].id);
      return all;
    });
    queueRef.current.push(...fresh.map((it) => it.id));
    pump();
  }

  function downloadOne(it: Item) {
    const blob = blobRef.current.get(it.id);
    if (!blob) return;
    const name = it.name.replace(/\.[^.]+$/, '') + '_clean.png';
    downloadBlob(blob, name);
    announceDownload(blob, name);
  }

  // One image file per download — no ZIP. Sequential with a short gap so
  // the browser treats them as part of the same click.
  async function downloadAllImages() {
    const done = items.filter((it) => it.status === 'done' && blobRef.current.get(it.id));
    if (!done.length) return;
    for (const it of done) {
      const blob = blobRef.current.get(it.id)!;
      const name = it.name.replace(/\.[^.]+$/, '') + '_clean.png';
      downloadBlob(blob, name);
      announceDownload(blob, name);
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  const selected = items.find((it) => it.id === selectedId) || items[0];
  const doneCount = items.filter((it) => it.status === 'done').length;
  const cleanCount = items.filter((it) => it.status === 'clean').length;
  const processing = items.some((it) => it.status === 'queued' || it.status === 'processing');

  function statusLine(it: Item): string {
    if (it.status === 'queued') return 'Waiting…';
    if (it.status === 'processing') return 'Removing watermark…';
    if (it.status === 'done') {
      const cfg = it.meta?.config;
      const size = cfg?.logoSize ?? it.meta?.size ?? '';
      const mr = cfg?.marginRight;
      return `Watermark removed${size ? ` — ${size}×${size} logo` : ''}${mr !== undefined ? `, ${mr}px from the corner` : ''}${it.ms ? ` · ${(it.ms / 1000).toFixed(1)}s` : ''}`;
    }
    if (it.status === 'clean') {
      return it.meta?.skipReason === 'unverified-candidate'
        ? 'No confident Gemini watermark found — left unchanged.'
        : 'No Gemini watermark found — left unchanged.';
    }
    return `Failed: ${it.error || 'unknown error'}`;
  }

  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* SETTINGS */}
        <div className="space-y-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">Files</div>
            <DropZone multiple accept="image/*" files={files} onFiles={addFiles} label="Drop Gemini images here — JPG, PNG, WebP" />
            <p className="mt-2 text-xs text-neutral-500">
              Batch supported — drop several at once. Everything runs in your browser; nothing is uploaded.
            </p>
          </div>

          {items.length > 0 && (
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">Queue</div>
              <div className="mt-2 space-y-2">
                {items.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => { setSelectedId(it.id); }}
                    className={`w-full rounded-xl border p-3 text-left transition ${selected?.id === it.id ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30' : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10]'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate text-sm font-semibold">{it.name}</span>
                      <span className="shrink-0 text-xs text-neutral-500">{it.w}×{it.h}</span>
                    </div>
                    <div className={`mt-1 flex items-center gap-1.5 text-xs ${it.status === 'done' ? 'text-emerald-600 dark:text-emerald-400' : it.status === 'clean' ? 'text-amber-600 dark:text-amber-400' : it.status === 'error' ? 'text-red-600' : 'text-neutral-500'}`}>
                      {(it.status === 'processing' || it.status === 'queued') && (
                        <span className="inline-block h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-neutral-300 border-t-blue-600" />
                      )}
                      <span>{statusLine(it)}</span>
                    </div>
                  </button>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn-primary flex-1" disabled={doneCount === 0} onClick={downloadAllImages}>
                  Download all clean images ({doneCount})
                </button>
              </div>
              <p className="mt-2 text-xs text-neutral-500">
                {doneCount} cleaned · {cleanCount} had no watermark{processing ? ' · working…' : ''}
                {doneCount > 1 ? ' · each image downloads as its own PNG (your browser may ask to allow multiple downloads).' : ''}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            <div className="font-semibold text-neutral-900 dark:text-neutral-100">How it works</div>
            <p className="mt-1">
              Gemini stamps a semi-transparent white logo in the bottom-right corner. This tool reverses that
              blend mathematically to restore the original pixels — no AI repaint, no blur.
            </p>
            <p className="mt-2">
              Only the <b>visible</b> Gemini watermark is removed. SynthID and other invisible marks are untouched.
              Use it on images you generated yourself.
            </p>
            <p className="mt-2">
              Engine: <a className="text-blue-600 dark:text-blue-400 hover:underline" href="https://github.com/GargantuaX/gemini-watermark-remover" target="_blank" rel="noreferrer">gemini-watermark-remover</a> (MIT).
            </p>
          </div>
          {note && <p className="text-xs text-red-600">{note}</p>}
        </div>

        {/* PREVIEW */}
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">Preview</div>
          {!selected ? (
            <div className="mt-2 flex min-h-[320px] items-center justify-center rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0c0c10] p-6 text-center text-sm text-neutral-500">
              Drop a Gemini image on the left to see the watermarked original and the cleaned result side by side.
            </div>
          ) : (
            <div className="mt-2">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setView('after')} className={`rounded-full border px-3 py-1 text-xs font-semibold ${view === 'after' ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'border-neutral-200 dark:border-neutral-800'}`}>Cleaned</button>
                <button type="button" onClick={() => setView('before')} className={`rounded-full border px-3 py-1 text-xs font-semibold ${view === 'before' ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'border-neutral-200 dark:border-neutral-800'}`}>Original</button>
                <button type="button" onClick={() => setView('split')} className={`rounded-full border px-3 py-1 text-xs font-semibold ${view === 'split' ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'border-neutral-200 dark:border-neutral-800'}`}>Side by side</button>
                {selected.status === 'done' && (
                  <button type="button" onClick={() => downloadOne(selected)} className="btn-primary ml-auto !px-4 !py-1.5 !text-xs">Download clean PNG</button>
                )}
              </div>

              <div className="mt-3">
                {view === 'split' ? (
                  <div className="grid grid-cols-2 gap-3">
                    <figure>
                      <img src={selected.origUrl} alt="Original with watermark" className="checkerboard max-h-[480px] w-full rounded-xl border object-contain" />
                      <figcaption className="mt-1 text-center text-xs text-neutral-500">Original</figcaption>
                    </figure>
                    <figure>
                      {selected.resultUrl ? (
                        <img src={selected.resultUrl} alt="Cleaned" className="checkerboard max-h-[480px] w-full rounded-xl border object-contain" />
                      ) : (
                        <div className="flex max-h-[480px] min-h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed text-xs text-neutral-500">
                          {selected.status === 'clean' ? (
                            'No watermark — nothing to show.'
                          ) : selected.status === 'processing' || selected.status === 'queued' ? (
                            <>
                              <span className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-neutral-200 border-t-blue-600" />
                              <span>Removing watermark…</span>
                            </>
                          ) : (
                            'Failed.'
                          )}
                        </div>
                      )}
                      <figcaption className="mt-1 text-center text-xs text-neutral-500">Cleaned</figcaption>
                    </figure>
                  </div>
                ) : view === 'before' ? (
                  <img src={selected.origUrl} alt="Original with watermark" className="checkerboard max-h-[520px] w-full rounded-xl border object-contain" />
                ) : selected.resultUrl ? (
                  <img src={selected.resultUrl} alt="Cleaned" className="checkerboard max-h-[520px] w-full rounded-xl border object-contain" />
                ) : (
                  <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0c0c10] p-6 text-center text-sm text-neutral-500">
                    {selected.status === 'clean' ? (
                      'No Gemini watermark was found in this image, so nothing was changed. The original is untouched.'
                    ) : selected.status === 'processing' || selected.status === 'queued' ? (
                      <>
                        <span className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-neutral-200 border-t-blue-600" />
                        <span>Removing the watermark… this usually takes under a second.</span>
                      </>
                    ) : selected.status === 'error' ? (
                      `Could not process this image: ${selected.error || 'unknown error'}`
                    ) : (
                      'Drop an image to begin.'
                    )}
                  </div>
                )}
              </div>

              <p className={`mt-3 text-sm ${selected.status === 'done' ? 'text-emerald-600 dark:text-emerald-400' : selected.status === 'clean' ? 'text-amber-600 dark:text-amber-400' : selected.status === 'error' ? 'text-red-600' : 'text-neutral-600 dark:text-neutral-400'}`}>
                {statusLine(selected)}
              </p>
              {selected.status === 'done' && selected.meta?.position && (
                <p className="mt-1 text-xs text-neutral-500">
                  Found at {selected.meta.position.x}, {selected.meta.position.y} · {selected.meta.position.width}×{selected.meta.position.height}px · bottom-right corner.
                </p>
              )}
              {busy && <p className="mt-2 text-xs text-neutral-500">Working… the page stays responsive while images process.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
