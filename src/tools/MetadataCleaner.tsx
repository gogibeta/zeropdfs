import React, { useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { uniqueZipName } from '../lib/zipNames';
import type { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import { downloadBlob, formatBytes, stripExt } from '../lib/sanitize';
import {
  readMetadata, cleanMetadata,
  type MetaReport, type CleanMode, type CleanOptions,
} from '../lib/metadataEngine';

// ExifTool-style metadata viewer + cleaner. Byte-level lossless surgery:
// image data is copied verbatim (no re-encode), so cleaning is instant at
// any file size and pixels are bit-identical. Supports JPEG, PNG/APNG,
// GIF, WebP, TIFF/DNG/camera RAW, HEIC/HEIF/AVIF, JPEG XL, BMP, ICO/CUR,
// PSD, SVG, TGA, QOI, OpenEXR, Radiance HDR, Netpbm and PDF.

interface Entry {
  id: number;
  file: File;
  bytes?: Uint8Array;
  report?: MetaReport;
  error?: string;
  cleaned?: { blob: Blob; name: string; removed: string[]; notes: string[]; verifyCount: number; ms: number };
  cleaning?: boolean;
}

const MODES: { id: CleanMode; label: string; hint: string }[] = [
  { id: 'all', label: 'All metadata', hint: 'EXIF, GPS, XMP, IPTC, ICC, comments, thumbnails, C2PA — everything (ExifTool -all=)' },
  { id: 'gps', label: 'GPS location only', hint: 'Remove location, keep camera settings' },
  { id: 'exif', label: 'EXIF only', hint: 'Camera make/model, dates, settings, GPS' },
  { id: 'xmp', label: 'XMP only', hint: 'Title, creator, description, edit history' },
  { id: 'iptc', label: 'IPTC / Photoshop only', hint: 'Headline, keywords, byline, caption' },
  { id: 'comments', label: 'Comments only', hint: 'Embedded comment/text fields' },
];

const ACCEPT = 'image/*,application/pdf,.heic,.heif,.avif,.jxl,.tif,.tiff,.dng,.cr2,.cr3,.nef,.nrw,.arw,.srf,.sr2,.orf,.rw2,.pef,.raf,.erf,.psd,.svg,.exr,.hdr,.qoi,.tga,.dds,.ico,.cur,.bmp,.ppm,.pgm,.pbm,.pam,.pdf';
const PREVIEWABLE = ['JPEG', 'PNG', 'GIF', 'WebP', 'SVG', 'BMP', 'ICO', 'AVIF'];

let nextId = 1;

export default function MetadataCleaner({ tool }: { tool: ToolDef }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selected, setSelected] = useState(0);
  const [mode, setMode] = useState<CleanMode>('all');
  const [keepIcc, setKeepIcc] = useState(false);
  const [keepOrientation, setKeepOrientation] = useState(false);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const previewUrls = useRef<Map<number, string>>(new Map());
  const statusRef = useRef<HTMLParagraphElement>(null);

  const opts: CleanOptions = { mode, keepIcc, keepOrientation };
  const current = entries[Math.min(selected, Math.max(0, entries.length - 1))];
  const totalMeta = entries.reduce((a, e) => a + (e.report?.metadataCount || 0), 0);
  const cleanedCount = entries.filter((e) => e.cleaned).length;
  const savedBytes = entries.reduce((a, e) => a + (e.cleaned ? e.file.size - e.cleaned.blob.size : 0), 0);

  const addFiles = async (files: File[]) => {
    const fresh: Entry[] = files.map((file) => ({ id: nextId++, file }));
    setEntries((prev) => [...prev, ...fresh]);
    setStatus(`Reading metadata of ${fresh.length} file${fresh.length > 1 ? 's' : ''}…`);
    for (const entry of fresh) {
      try {
        const bytes = new Uint8Array(await entry.file.arrayBuffer());
        const report = await readMetadata(bytes, entry.file.name);
        setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, bytes, report } : e)));
      } catch (err) {
        setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, error: (err as Error).message } : e)));
      }
    }
    setStatus('');
  };

  const cleanOne = async (entry: Entry): Promise<Entry['cleaned']> => {
    const bytes = entry.bytes ?? new Uint8Array(await entry.file.arrayBuffer());
    const t0 = performance.now();
    const res = await cleanMetadata(bytes, entry.file.name, opts);
    const ms = performance.now() - t0;
    const verify = await readMetadata(res.bytes, entry.file.name);
    const ext = entry.file.name.includes('.') ? entry.file.name.split('.').pop() : verify.ext;
    return {
      blob: new Blob([res.bytes.buffer as ArrayBuffer], { type: verify.mime }),
      name: `${stripExt(entry.file.name)}_cleaned.${ext}`,
      removed: res.removed,
      notes: res.notes,
      verifyCount: verify.metadataCount,
      ms,
    };
  };

  const yieldUi = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));

  const cleanAll = async () => {
    if (!entries.length || busy) return;
    setBusy(true);
    setStatus('Cleaning…');
    await yieldUi();
    let done = 0;
    let failed = 0;
    let lastCleaned: Entry['cleaned'];
    for (const entry of entries) {
      setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, cleaning: true, error: undefined } : e)));
      setStatus(`Cleaning ${entry.file.name}…`);
      await yieldUi();
      try {
        const cleaned = await cleanOne(entry);
        done++;
        lastCleaned = cleaned;
        setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, cleaned, cleaning: false } : e)));
      } catch (err) {
        failed++;
        setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, cleaning: false, error: (err as Error).message } : e)));
      }
      await yieldUi();
    }
    setBusy(false);
    // Single file: download it straight away so the tap has a visible
    // result on mobile (the verified-clean line is on the card below).
    if (entries.length === 1 && done === 1 && lastCleaned) {
      downloadBlob(lastCleaned.blob, lastCleaned.name);
      setStatus(`Done — ${lastCleaned.name} downloaded. Verified clean: ${lastCleaned.verifyCount} metadata fields remain.`);
    } else {
      setStatus(
        `Cleaned ${done} of ${entries.length} file${entries.length > 1 ? 's' : ''}` +
        (failed ? ` — ${failed} failed, see the red message on the file card` : '') +
        '. Every cleaned file was re-read to verify what remains. Use the Download buttons below.'
      );
    }
    statusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    for (const e of entries) if (e.cleaned) zip.file(uniqueZipName(zip, e.cleaned.name), e.cleaned.blob);
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, 'cleaned-metadata.zip');
  };

  const previewUrl = (entry: Entry) => {
    if (!entry.report || !PREVIEWABLE.includes(entry.report.format)) return null;
    let url = previewUrls.current.get(entry.id);
    if (!url) {
      url = URL.createObjectURL(entry.file);
      previewUrls.current.set(entry.id, url);
    }
    return url;
  };

  const grouped = useMemo(() => {
    if (!current?.report) return [];
    const q = search.trim().toLowerCase();
    const map = new Map<string, { name: string; value: string }[]>();
    for (const t of current.report.tags) {
      if (q && !`${t.group} ${t.name} ${t.value}`.toLowerCase().includes(q)) continue;
      if (!map.has(t.group)) map.set(t.group, []);
      map.get(t.group)!.push(t);
    }
    return [...map.entries()];
  }, [current, search]);

  const reportJson = () => {
    if (!current?.report) return '';
    return JSON.stringify({
      file: current.file.name, format: current.report.format,
      width: current.report.width, height: current.report.height,
      gps: current.report.gps || null,
      metadata: current.report.tags.filter((t) => t.group !== 'File'),
    }, null, 2);
  };

  return (
    <div className="space-y-4 text-sm">
      <DropZone
        accept={ACCEPT}
        multiple
        label="DROP IMAGES OR PDFs — ANY FORMAT, ANY SIZE, NO LIMIT"
        files={[]}
        onFiles={(fs) => void addFiles(fs)}
      />
      <p className="text-xs text-neutral-500">
        ExifTool-grade reading and cleaning, 100% in your browser — files never leave this device.
        JPEG, PNG, GIF, WebP, TIFF/DNG/RAW, HEIC/HEIF/AVIF, JPEG XL, BMP, ICO, PSD, SVG, TGA, EXR, HDR and PDF.
        Cleaning is lossless: image data is copied byte-for-byte, never re-encoded, so quality is untouched at any file size.
      </p>

      {entries.length > 0 && (
        <>
          <div className="rounded-xl border bg-white dark:bg-[#0c0c10] p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
              <span><strong className="text-neutral-800 dark:text-neutral-100">{entries.length}</strong> file{entries.length > 1 ? 's' : ''}</span>
              <span><strong className="text-neutral-800 dark:text-neutral-100">{totalMeta}</strong> metadata fields found</span>
              {cleanedCount > 0 && <span><strong className="text-emerald-600">{cleanedCount} cleaned</strong>{savedBytes > 0 ? ` · ${formatBytes(savedBytes)} of metadata removed` : ''}</span>}
            </div>
            <fieldset>
              <legend className="text-xs font-semibold mb-2">Remove</legend>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="What to remove">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={mode === m.id}
                    title={m.hint}
                    onClick={() => setMode(m.id)}
                    className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#3a95f5] ${
                      mode === m.id
                        ? 'border-[#3a95f5] bg-[#3a95f5]/10 text-[#3a95f5]'
                        : 'border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-neutral-500 mt-2">{MODES.find((m) => m.id === mode)?.hint}</p>
            </fieldset>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <label className="flex items-center gap-2 text-xs cursor-pointer min-h-[44px]">
                <input type="checkbox" checked={keepIcc} onChange={(e) => setKeepIcc(e.currentTarget.checked)} className="h-4 w-4 accent-[#3a95f5]" />
                Keep ICC colour profile
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer min-h-[44px]">
                <input type="checkbox" checked={keepOrientation} onChange={(e) => setKeepOrientation(e.currentTarget.checked)} className="h-4 w-4 accent-[#3a95f5]" />
                Keep orientation tag only (stops portrait photos rotating)
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary min-h-[44px]" disabled={busy} onClick={() => void cleanAll()}>
                {busy ? 'Cleaning…' : `Clean ${entries.length > 1 ? `all ${entries.length} files` : 'file'}`}
              </button>
              {cleanedCount > 1 && (
                <button type="button" className="btn-secondary min-h-[44px]" onClick={() => void downloadZip()}>
                  Download all cleaned (.zip)
                </button>
              )}
              <button
                type="button"
                className="btn-secondary min-h-[44px]"
                onClick={() => { setEntries([]); setSelected(0); setStatus(''); }}
              >
                Clear list
              </button>
            </div>
            {status && (
              <p ref={statusRef} className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-400" role="status" aria-live="polite">
                {status}
              </p>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="space-y-2" role="list" aria-label="Files">
              {entries.map((e, i) => (
                <div
                  key={e.id}
                  role="listitem"
                  className={`rounded-xl border p-3 cursor-pointer transition-colors ${
                    i === selected ? 'border-[#3a95f5] bg-[#3a95f5]/5' : 'bg-white dark:bg-[#0c0c10]'
                  }`}
                  onClick={() => setSelected(i)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium truncate" title={e.file.name}>{e.file.name}</p>
                      <p className="text-xs text-neutral-500">
                        {e.report
                          ? `${e.report.format}${e.report.width ? ` · ${e.report.width}×${e.report.height}` : ''} · ${formatBytes(e.file.size)} · ${e.report.metadataCount} metadata fields${e.report.gps ? ' · GPS location!' : ''}`
                          : e.error ? 'Could not read' : 'Reading…'}
                      </p>
                      {e.cleaned && (
                        <p className="text-xs mt-1">
                          <span className={e.cleaned.verifyCount === 0 ? 'text-emerald-600 font-semibold' : 'text-amber-600 font-semibold'}>
                            {e.cleaned.verifyCount === 0
                              ? 'Verified clean — 0 metadata fields remain'
                              : `Cleaned — ${e.cleaned.verifyCount} field${e.cleaned.verifyCount > 1 ? 's' : ''} remain (kept options)`}
                          </span>
                          <span className="text-neutral-500"> · {formatBytes(e.file.size)} → {formatBytes(e.cleaned.blob.size)} · {e.cleaned.ms < 1 ? '<1' : Math.round(e.cleaned.ms)} ms</span>
                        </p>
                      )}
                      {e.cleaned && e.cleaned.removed.length > 0 && (
                        <p className="text-xs text-neutral-500 mt-0.5">Removed: {[...new Set(e.cleaned.removed)].join(', ')}</p>
                      )}
                      {e.cleaned?.notes.map((n, j) => <p key={j} className="text-xs text-neutral-500 mt-0.5">{n}</p>)}
                      {e.error && <p className="text-xs text-red-600 mt-1">{e.error}</p>}
                    </div>
                    {e.cleaned && (
                      <button
                        type="button"
                        className="btn-secondary min-h-[44px] shrink-0"
                        aria-label={`Download cleaned ${e.file.name}`}
                        onClick={(ev) => { ev.stopPropagation(); downloadBlob(e.cleaned!.blob, e.cleaned!.name); }}
                      >
                        Download
                      </button>
                    )}
                    {e.cleaning && <span className="text-xs text-neutral-500 shrink-0">Cleaning…</span>}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border bg-white dark:bg-[#0c0c10] p-4 space-y-3 min-w-0">
              {current?.report ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold truncate" title={current.file.name}>
                      Metadata in {current.file.name}
                    </h3>
                    <div className="flex gap-2">
                      <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={() => void navigator.clipboard?.writeText(reportJson())}>
                        Copy JSON
                      </button>
                      <button
                        type="button"
                        className="btn-secondary min-h-[44px] text-xs"
                        onClick={() => downloadBlob(new Blob([reportJson()], { type: 'application/json' }), `${stripExt(current.file.name)}-metadata.json`)}
                      >
                        Download JSON
                      </button>
                    </div>
                  </div>
                  {previewUrl(current) && (
                    <img src={previewUrl(current)!} alt={`Preview of ${current.file.name}`} loading="lazy" decoding="async" className="max-h-48 rounded-lg object-contain bg-neutral-100 dark:bg-neutral-900" />
                  )}
                  {current.report.gps && (
                    <p className="text-xs">
                      <strong className="text-red-600">GPS location found:</strong>{' '}
                      <span className="font-mono">{current.report.gps.lat.toFixed(6)}, {current.report.gps.lon.toFixed(6)}</span>{' '}
                      <a className="text-[#3a95f5] underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${current.report.gps.lat}&mlon=${current.report.gps.lon}#map=15/${current.report.gps.lat}/${current.report.gps.lon}`}>
                        View on map
                      </a>
                    </p>
                  )}
                  {current.report.notes.map((n, j) => <p key={j} className="text-xs text-neutral-500">{n}</p>)}
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.currentTarget.value)}
                    placeholder="Filter fields (e.g. GPS, Make, Date)…"
                    aria-label="Filter metadata fields"
                    className="input-field w-full min-h-[44px] text-sm"
                  />
                  {current.report.metadataCount === 0 && (
                    <p className="text-xs text-emerald-600 font-medium">No metadata in this file — it is already clean.</p>
                  )}
                  <div className="space-y-4 max-h-[560px] overflow-auto pr-1">
                    {grouped.map(([group, tags]) => (
                      <div key={group}>
                        <h4 className="text-xs font-bold uppercase tracking-wide text-neutral-500 mb-1">
                          {group} <span className="font-normal normal-case">({tags.length})</span>
                        </h4>
                        <table className="w-full text-xs">
                          <tbody>
                            {tags.map((t, i) => (
                              <tr key={i} className="border-b border-neutral-100 dark:border-neutral-900 last:border-0">
                                <td className="py-1 pr-3 align-top text-neutral-500 w-44 break-words">{t.name}</td>
                                <td className="py-1 align-top font-mono break-all">{t.value}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                    {grouped.length === 0 && <p className="text-xs text-neutral-500">No fields match the filter.</p>}
                  </div>
                </>
              ) : (
                <p className="text-xs text-neutral-500">{current?.error || 'Reading file…'}</p>
              )}
            </div>
          </div>
        </>
      )}
      <p className="text-xs text-neutral-500">
        Tool: {tool.name}. Like ExifTool, this reads EXIF, GPS, IPTC, XMP, ICC, Photoshop IRB, PNG text, C2PA content
        credentials and container data — then removes exactly what you choose and re-reads the result to prove it.
      </p>
    </div>
  );
}
