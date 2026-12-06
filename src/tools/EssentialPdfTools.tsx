import { PDF_ESSENTIAL_ALIAS } from '../lib/slugAliases';
import React, { useState } from 'react';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import {
  mergePdfs,
  compressPdf,
  analyzePdfSize,
  extractOrDeletePages,
  splitPdfToZip,
  splitPdfBySize,
  splitPdfInHalf,
  splitByTextOrBookmarks,
  rotatePdf,
  organizePdf,
  cropOrResizePdf,
  nUpPdf,
  flipPdf,
  alternateMixPdfs,
  addWatermark,
  addPageNumbersOrHeaders,
  flattenPdf,
} from '../lib/pdfEngine';
import { downloadBlob, downloadBytes, formatBytes, parsePageRange, stripExt } from '../lib/sanitize';
import LoadingState, { useBusyJob } from '../components/LoadingState';

export default function EssentialPdfTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_ESSENTIAL_ALIAS[tool.slug] || tool.slug;

  const [files, setFiles] = useState<File[]>([]);
  const { busy, begin: beginJob, end: endJob } = useBusyJob();
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  // Last produced file: rendered as a real Download button (a user gesture).
  // Auto-download from inside this async run is unreliable, so the button is
  // the primary path; the global DownloadBar is the fallback.
  const [dl, setDl] = useState<{ blob: Blob; name: string } | null>(null);
  const saveBlob = (blob: Blob, name: string) => { setDl({ blob, name }); downloadBlob(blob, name); };
  const saveBytes = (bytes: Uint8Array, name: string, mime?: string) => {
    setDl({ blob: new Blob([bytes], { type: mime || 'application/pdf' }), name });
    downloadBytes(bytes, name, mime);
  };

  // Shared controls
  const [rangeText, setRangeText] = useState('1-3');
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [quality, setQuality] = useState(0.72);
  const [scale, setScale] = useState(1.25);
  const [grayscale, setGrayscale] = useState(false);
  const [targetKB, setTargetKB] = useState<number>(Number(tool.preset?.targetKB || 0));
  const [sizeCapKB, setSizeCapKB] = useState(500);
  const [halfMode, setHalfMode] = useState<'document' | 'slice-vertical' | 'slice-horizontal'>('slice-vertical');
  const [phrase, setPhrase] = useState('Invoice');
  const [nup, setNup] = useState<2 | 4 | 6 | 9 | 16>(4);
  const [flipDir, setFlipDir] = useState<'horizontal' | 'vertical' | 'both'>('horizontal');
  const [reverseSecond, setReverseSecond] = useState(false);
  const [margin, setMargin] = useState(20);
  const [resizePreset, setResizePreset] = useState<'keep' | 'a4' | 'letter'>('a4');
  const [analysis, setAnalysis] = useState<Awaited<ReturnType<typeof analyzePdfSize>> | null>(null);
  const [orgPages, setOrgPages] = useState<Array<{ index: number; rotation: number }>>([]);
  // Live-preview page selection (delete / extract / rotate / split read the
  // page range; clicking a thumbnail edits that range). The range TEXT stays
  // the single source of truth — the preview derives its selection from it.
  const [previewCount, setPreviewCount] = useState(0);
  const rangePages = (): number[] => {
    if (!previewCount) return [];
    const t = rangeText.trim().toLowerCase();
    if (!t || t === 'all') return Array.from({ length: previewCount }, (_, i) => i);
    try { return parsePageRange(rangeText, previewCount).map((n) => n - 1); } catch { return []; }
  };
  const rangeString = (idxs: number[]): string => {
    const sorted = [...new Set(idxs)].sort((a, b) => a - b);
    if (!sorted.length) return '';
    const parts: string[] = [];
    let start = sorted[0]; let prev = sorted[0];
    for (let i = 1; i <= sorted.length; i++) {
      if (i < sorted.length && sorted[i] === prev + 1) { prev = sorted[i]; continue; }
      parts.push(start === prev ? `${start + 1}` : `${start + 1}-${prev + 1}`);
      if (i < sorted.length) { start = sorted[i]; prev = sorted[i]; }
    }
    return parts.join(', ');
  };
  const togglePreviewPage = (idx: number) => {
    const cur = new Set(rangePages());
    if (cur.has(idx)) cur.delete(idx); else cur.add(idx);
    setRangeText(rangeString([...cur]));
  };
  // Workflow toggles
  const [wfCompress, setWfCompress] = useState(true);
  const [wfWatermark, setWfWatermark] = useState('');
  const [wfPageNums, setWfPageNums] = useState(true);
  const [wfFlatten, setWfFlatten] = useState(false);
  const [mergeOutName, setMergeOutName] = useState('merged_document.pdf');
  const [mergeBlankSep, setMergeBlankSep] = useState(false);
  const [mergeStripMeta, setMergeStripMeta] = useState(true);
  const [mergePageCounts, setMergePageCounts] = useState<number[]>([]);
  const [mergeRanges, setMergeRanges] = useState<string[]>([]);
  const [mergePageSize, setMergePageSize] = useState<'original' | 'a4' | 'letter'>('original');
  const [mergeDuplex, setMergeDuplex] = useState(false);
  const [mergeReverse2nd, setMergeReverse2nd] = useState(false);

  const isMulti = ['merge-pdf', 'pdf-to-zip', 'alternate-mix-pdf', 'compress-pdf', 'rotate-pdf'].includes(slug) || slug.startsWith('compress-pdf-to-');

  const loadForOrganize = async (selected: File[]) => {
    setFiles(selected);
    setAnalysis(null);
    setStatus('');
    setError('');
    if (slug === 'merge-pdf' && selected.length) {
      const counts: number[] = [];
      for (const f of selected) {
        try {
          const d = await PDFDocument.load(new Uint8Array(await f.arrayBuffer()), { ignoreEncryption: true });
          counts.push(d.getPageCount());
        } catch { counts.push(0); }
      }
      setMergePageCounts(counts);
      setMergeRanges(selected.map((_, i) => mergeRanges[i] || 'all'));
    }
    if (slug === 'organize-pages' && selected[0]) {
      try {
        const doc = await PDFDocument.load(new Uint8Array(await selected[0].arrayBuffer()), { ignoreEncryption: true });
        setOrgPages(Array.from({ length: doc.getPageCount() }, (_, i) => ({ index: i, rotation: 0 })));
      } catch (e) {
        setError((e as Error).message);
      }
    }
  };

  const run = async () => {
    if (!files.length) return;
    await beginJob();
    setError('');
    setStatus('');
    setDl(null);
    setProgress(10);
    try {
      const f0 = files[0];
      const base = stripExt(f0.name);
      const bytes0 = new Uint8Array(await f0.arrayBuffer());

      if (slug === 'merge-pdf') {
        if (files.length < 2) throw new Error('Select at least 2 PDF files to merge.');
        const merged = await PDFDocument.create();
        const docs: { src: PDFDocument; indices: number[] }[] = [];
        for (let i = 0; i < files.length; i++) {
          const b = new Uint8Array(await files[i].arrayBuffer());
          const src = await PDFDocument.load(b, { ignoreEncryption: true });
          const rStr = (mergeRanges[i] || 'all').trim();
          let indices = !rStr || rStr.toLowerCase() === 'all'
            ? src.getPageIndices()
            : parsePageRange(rStr, src.getPageCount()).map((n) => n - 1);
          if (!indices.length) indices = src.getPageIndices();
          if (i === 1 && mergeReverse2nd) indices = [...indices].reverse();
          docs.push({ src, indices });
        }
        const addStdPage = (pg: any) => {
          if (mergePageSize !== 'original') {
            const target = mergePageSize === 'a4' ? [595.28, 841.89] : [612, 792];
            const { width, height } = pg.getSize();
            const scale = Math.min(target[0] / width, target[1] / height);
            pg.scaleContent(scale, scale);
            pg.setSize(target[0], target[1]);
          }
          merged.addPage(pg);
        };
        if (mergeDuplex) {
          const maxLen = Math.max(...docs.map((d) => d.indices.length));
          for (let pIdx = 0; pIdx < maxLen; pIdx++) {
            for (const d of docs) {
              if (pIdx < d.indices.length) {
                const [cp] = await merged.copyPages(d.src, [d.indices[pIdx]]);
                addStdPage(cp);
              }
            }
            setProgress(Math.round(((pIdx + 1) / maxLen) * 100));
          }
        } else {
          for (let i = 0; i < docs.length; i++) {
            const copied = await merged.copyPages(docs[i].src, docs[i].indices);
            copied.forEach(addStdPage);
            if (mergeBlankSep && i < docs.length - 1) {
              const sz = mergePageSize === 'letter' ? [612, 792] : [595.28, 841.89];
              merged.addPage(sz as [number, number]);
            }
            setProgress(Math.round(((i + 1) / docs.length) * 100));
          }
        }
        if (mergeStripMeta) { merged.setTitle(''); merged.setAuthor(''); merged.setSubject(''); }
        const out = await merged.save({ useObjectStreams: true });
        const fname = mergeOutName.trim().endsWith('.pdf') ? mergeOutName.trim() : `${mergeOutName.trim() || 'merged'}.pdf`;
        saveBytes(out, fname);
        setStatus(`Merged ${files.length} PDFs (${merged.getPageCount()} pages, ${formatBytes(out.byteLength)}).`);
      } else if (slug === 'pdf-to-zip') {
        const zip = new JSZip();
        for (const f of files) zip.file(f.name, await f.arrayBuffer());
        const blob = await zip.generateAsync({ type: 'blob' });
        saveBlob(blob, `${base}_bundle.zip`);
        setStatus(`Bundled ${files.length} PDF(s) into ZIP (${formatBytes(blob.size)}).`);
      } else if (slug === 'compress-pdf' || slug.startsWith('compress-pdf-to-')) {
        if (files.length === 1) {
          const out = await compressPdf(bytes0, { quality, scale, grayscale, targetKB: targetKB || undefined }, setProgress);
          const pct = Math.max(0, Math.round((1 - out.byteLength / Math.max(1, bytes0.byteLength)) * 100));
          saveBytes(out, `${base}_compressed.pdf`);
          setStatus(`Compressed ${formatBytes(bytes0.byteLength)} → ${formatBytes(out.byteLength)} (-${pct}%).`);
        } else {
          const zip = new JSZip();
          for (let fi = 0; fi < files.length; fi++) {
            const b = new Uint8Array(await files[fi].arrayBuffer());
            const out = await compressPdf(b, { quality, scale, grayscale, targetKB: targetKB || undefined });
            zip.file(`${stripExt(files[fi].name)}_compressed.pdf`, out);
            setProgress(Math.round(((fi + 1) / files.length) * 100));
          }
          const blob = await zip.generateAsync({ type: 'blob' });
          saveBlob(blob, `batch_compressed_${files.length}_pdfs.zip`);
          setStatus(`Batch compressed ${files.length} PDFs into ZIP (${formatBytes(blob.size)}).`);
        }
      } else if (slug === 'pdf-size-analyzer') {
        const res = await analyzePdfSize(bytes0);
        setAnalysis(res);
        setStatus('Analysis complete.');
      } else if (slug === 'split-pdf') {
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        const pages = rangeText.trim() ? parsePageRange(rangeText, doc.getPageCount()) : [];
        const groups = pages.length ? [pages] : undefined;
        const zip = await splitPdfToZip(bytes0, base, groups);
        saveBlob(zip, `${base}_split.zip`);
        setStatus(`Split complete (${doc.getPageCount()} pages processed).`);
      } else if (slug === 'delete-pdf-pages' || slug === 'extract-pdf-pages') {
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        const pages = parsePageRange(rangeText, doc.getPageCount());
        if (!pages.length) throw new Error(`Enter valid page numbers between 1 and ${doc.getPageCount()}.`);
        const out = await extractOrDeletePages(bytes0, pages, slug === 'extract-pdf-pages' ? 'extract' : 'delete');
        saveBytes(out, `${base}_${slug === 'extract-pdf-pages' ? 'extracted' : 'trimmed'}.pdf`);
        setStatus(`Done! Output size: ${formatBytes(out.byteLength)}.`);
      } else if (slug === 'organize-pages') {
        if (!orgPages.length) throw new Error('No pages left to save.');
        const out = await organizePdf(bytes0, orgPages);
        saveBytes(out, `${base}_organized.pdf`);
        setStatus(`Saved ${orgPages.length} organized pages (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'rotate-pdf') {
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        const sel = rangeText.trim() && rangeText.trim().toLowerCase() !== 'all' ? parsePageRange(rangeText, doc.getPageCount()) : undefined;
        const out = await rotatePdf(bytes0, angle, sel);
        saveBytes(out, `${base}_rotated_${angle}.pdf`);
        setStatus(`Rotated by ${angle}° (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'crop-resize-pdf') {
        const out = await cropOrResizePdf(bytes0, { marginTop: margin, marginRight: margin, marginBottom: margin, marginLeft: margin, preset: resizePreset });
        saveBytes(out, `${base}_resized.pdf`);
        setStatus(`Cropped/resized (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'split-pdf-by-size') {
        const res = await splitPdfBySize(bytes0, Math.max(20, sizeCapKB) * 1024, base);
        saveBlob(res.zip, `${base}_parts.zip`);
        setStatus(`Split into ${res.partCount} measured part(s) under ${sizeCapKB} KB.`);
      } else if (slug === 'split-pdf-in-half') {
        const res = await splitPdfInHalf(bytes0, halfMode);
        if (res instanceof Blob) saveBlob(res, `${base}_halves.zip`);
        else saveBytes(res, `${base}_sliced.pdf`);
        setStatus('Split in half complete.');
      } else if (slug === 'split-pdf-by-bookmarks' || slug === 'split-pdf-by-text') {
        const res = await splitByTextOrBookmarks(bytes0, base, slug === 'split-pdf-by-bookmarks' ? 'bookmarks' : 'text', phrase);
        saveBlob(res.zip, `${base}_split_parts.zip`);
        setStatus(`Created ${res.partCount} split part(s) in ZIP.`);
      } else if (slug === 'multiple-pages-per-sheet') {
        const out = await nUpPdf(bytes0, nup, true);
        saveBytes(out, `${base}_${nup}up.pdf`);
        setStatus(`Created ${nup}-up sheet layout (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'flip-pdf') {
        const out = await flipPdf(bytes0, flipDir);
        saveBytes(out, `${base}_flipped_${flipDir}.pdf`);
        setStatus(`Mirrored PDF (${flipDir}, ${formatBytes(out.byteLength)}).`);
      } else if (slug === 'alternate-mix-pdf') {
        if (files.length < 2) throw new Error('Select at least 2 PDFs (e.g., odd pages and even pages).');
        const out = await alternateMixPdfs(files, reverseSecond);
        saveBytes(out, `${base}_interleaved.pdf`);
        setStatus(`Interleaved ${files.length} PDFs (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'pdf-reverse') {
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        const rev = Array.from({ length: doc.getPageCount() }, (_, i) => ({ index: doc.getPageCount() - 1 - i, rotation: 0 }));
        const out = await organizePdf(bytes0, rev);
        saveBytes(out, `${base}_reversed.pdf`);
        setStatus(`Reversed ${doc.getPageCount()} pages (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'pdf-duplicate') {
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        const dup: Array<{ index: number; rotation: number }> = [];
        for (let i = 0; i < doc.getPageCount(); i++) { dup.push({ index: i, rotation: 0 }, { index: i, rotation: 0 }); }
        const out = await organizePdf(bytes0, dup);
        saveBytes(out, `${base}_duplicated.pdf`);
        setStatus(`Duplicated pages (${dup.length} total pages, ${formatBytes(out.byteLength)}).`);
      } else if (slug === 'workflow') {
        let cur: Uint8Array = bytes0;
        if (wfCompress) cur = await compressPdf(cur, { quality: 0.72, scale: 1.25 });
        if (wfWatermark.trim()) cur = await addWatermark(cur, { text: wfWatermark.trim(), opacity: 0.25, fontSize: 44, angle: 45, colorHex: '#444444' });
        if (wfPageNums) cur = await addPageNumbersOrHeaders(cur, { footerCenter: 'Page {page} of {total}' });
        if (wfFlatten) cur = await flattenPdf(cur, false);
        saveBytes(cur, `${base}_workflow.pdf`);
        setStatus(`Workflow finished! Final size: ${formatBytes(cur.byteLength)}.`);
      }
      setProgress(100);
    } catch (e) {
      setError((e as Error).message || 'Processing failed.');
    } finally {
      endJob();
    }
  };

  return (
    <div className="space-y-5">
      <DropZone multiple={isMulti} files={files} onFiles={loadForOrganize} label={isMulti ? 'Drop multiple PDFs here or click to add' : 'Drop a PDF file here or click to browse'} />
      {/* File bar (backbencher: name/size + Change file, above the workspace). */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {files.map((f, i) => (
              <span key={`${f.name}-${i}`} className="truncate font-semibold">{f.name} <span className="font-mono font-normal text-neutral-500">({formatBytes(f.size)})</span></span>
            ))}
          </div>
          <button type="button" onClick={() => loadForOrganize([])} className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400">✕ Change file</button>
        </div>
      )}

      {/* Live interactive preview (batch 14): real page thumbnails below the
          upload. Click pages to select them for delete / extract / rotate /
          split; organize-pages reorders/rotates/removes from the thumbnails. */}
      {slug === 'merge-pdf' && files.map((f, i) => (
        <PdfPreview key={`${f.name}-${i}`} file={f} title={`Preview — ${f.name}`} maxInitial={3} thumbWidth={96} />
      ))}
      {slug === 'organize-pages' && files[0] && orgPages.length > 0 && (
        <PdfPreview
          file={files[0]}
          title="Organize pages — ← → reorder, ↻ rotate, ✕ remove"
          order={orgPages.map((p) => p.index)}
          rotations={Object.fromEntries(orgPages.map((p) => [p.index, p.rotation]))}
          onMove={(srcIdx, dir) => setOrgPages((arr) => {
            const pos = arr.findIndex((x) => x.index === srcIdx);
            const to = pos + dir;
            if (pos < 0 || to < 0 || to >= arr.length) return arr;
            const c = [...arr]; [c[pos], c[to]] = [c[to], c[pos]]; return c;
          })}
          onRotate={(srcIdx) => setOrgPages((arr) => arr.map((x) => x.index === srcIdx ? { ...x, rotation: (x.rotation + 90) % 360 } : x))}
          onDelete={(srcIdx) => setOrgPages((arr) => arr.filter((x) => x.index !== srcIdx))}
        />
      )}
      {slug !== 'merge-pdf' && slug !== 'organize-pages' && files[0] && (
        <PdfPreview
          file={files[0]}
          title="Live preview"
          selected={['split-pdf', 'delete-pdf-pages', 'extract-pdf-pages', 'rotate-pdf'].includes(slug) ? rangePages() : undefined}
          onToggle={['split-pdf', 'delete-pdf-pages', 'extract-pdf-pages', 'rotate-pdf'].includes(slug) ? togglePreviewPage : undefined}
          onPages={setPreviewCount}
        />
      )}

      {slug === 'merge-pdf' && files.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 p-3 text-xs">
          <label className="flex items-center gap-1.5 font-medium">Page Size:
            <select value={mergePageSize} onChange={(e) => setMergePageSize(e.currentTarget.value as any)} className="input-field py-1 text-xs">
              <option value="original">Keep Original Sizes</option>
              <option value="a4">Standardize All to A4</option>
              <option value="letter">Standardize All to US Letter</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={mergeDuplex} onChange={(e) => setMergeDuplex(e.currentTarget.checked)} /> Alternate &amp; Mix (Duplex Interleave)</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={mergeReverse2nd} onChange={(e) => setMergeReverse2nd(e.currentTarget.checked)} /> Reverse 2nd File (Back-to-Front Scan)</label>
        </div>
      )}
      {slug === 'merge-pdf' && files.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <div className="font-bold uppercase tracking-wide text-[11px]">Pro Merge Options &amp; Reorder Queue</div>
          <div className="space-y-2">
            {files.map((f, i) => (
              <div key={`${f.name}-${i}`} className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 dark:border-neutral-700 p-2.5">
                <span className="font-mono font-bold w-6">#{i + 1}</span>
                <span className="font-semibold truncate max-w-[200px]">{f.name}</span>
                <span className="rounded bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px]">{mergePageCounts[i] || '?'} pg</span>
                <input
                  value={mergeRanges[i] ?? 'all'}
                  onChange={(e) => setMergeRanges((arr) => arr.map((v, idx) => idx === i ? e.target.value : v))}
                  placeholder="Pages (all or 1-3, 5)"
                  className="input-field !w-36 !py-1 !text-xs font-mono"
                />
                <div className="ml-auto flex gap-1">
                  <button type="button" className="btn-secondary !px-2 !py-1" onClick={() => { if (i === 0) return; const nf = [...files]; [nf[i-1], nf[i]] = [nf[i], nf[i-1]]; loadForOrganize(nf); }}>↑</button>
                  <button type="button" className="btn-secondary !px-2 !py-1" onClick={() => { if (i === files.length - 1) return; const nf = [...files]; [nf[i+1], nf[i]] = [nf[i], nf[i+1]]; loadForOrganize(nf); }}>↓</button>
                </div>
              </div>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3 pt-2">
            <input value={mergeOutName} onChange={(e) => setMergeOutName(e.target.value)} placeholder="Output filename.pdf" className="input-field font-mono" />
            <label className="flex items-center gap-2"><input type="checkbox" checked={mergeBlankSep} onChange={(e) => setMergeBlankSep(e.target.checked)} /> Insert blank page between files</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={mergeStripMeta} onChange={(e) => setMergeStripMeta(e.target.checked)} /> Strip hidden metadata</label>
          </div>
        </div>
      )}

      {(slug === 'compress-pdf' || slug.startsWith('compress-pdf-to-')) && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <label className="text-xs space-y-1">
            <span className="font-medium">Target Size (KB, 0 = manual)</span>
            <input type="number" min={0} value={targetKB} onChange={(e) => setTargetKB(Number(e.target.value))} className="input-field" />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">JPEG Quality ({Math.round(quality * 100)}%)</span>
            <input type="range" min={0.25} max={0.95} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">Render Scale ({scale}x)</span>
            <input type="range" min={0.6} max={2.0} step={0.1} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full" />
          </label>
          <label className="flex items-center gap-2 text-xs pt-4">
            <input type="checkbox" checked={grayscale} onChange={(e) => setGrayscale(e.target.checked)} />
            <span>Convert to grayscale</span>
          </label>
        </div>
      )}

      {['split-pdf', 'delete-pdf-pages', 'extract-pdf-pages', 'rotate-pdf'].includes(slug) && (
        <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <label className="text-xs space-y-1">
            <span className="font-medium">Page range {slug === 'rotate-pdf' ? '(blank or "all" = all pages)' : '(e.g. 1-3, 5, 7-10)'}</span>
            <input value={rangeText} onChange={(e) => setRangeText(e.target.value)} className="input-field" />
          </label>
          {slug === 'rotate-pdf' && (
            <label className="text-xs space-y-1">
              <span className="font-medium">Rotation Angle</span>
              <select value={angle} onChange={(e) => setAngle(Number(e.target.value) as 90 | 180 | 270)} className="input-field">
                <option value={90}>90° Clockwise</option>
                <option value={180}>180°</option>
                <option value={270}>270° (90° Counter-clockwise)</option>
              </select>
            </label>
          )}
        </div>
      )}


      {slug === 'crop-resize-pdf' && (
        <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <label className="text-xs space-y-1">
            <span className="font-medium">Target Page Size</span>
            <select value={resizePreset} onChange={(e) => setResizePreset(e.target.value as 'keep' | 'a4' | 'letter')} className="input-field">
              <option value="a4">Standard A4</option>
              <option value="letter">US Letter</option>
              <option value="keep">Keep size (crop margins)</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">Margin / Crop (pt)</span>
            <input type="number" min={0} max={150} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="input-field" />
          </label>
        </div>
      )}

      {slug === 'split-pdf-by-size' && (
        <label className="block max-w-xs text-xs space-y-1">
          <span className="font-medium">Max Size per Part (KB)</span>
          <input type="number" min={20} value={sizeCapKB} onChange={(e) => setSizeCapKB(Number(e.target.value))} className="input-field" />
        </label>
      )}

      {slug === 'split-pdf-in-half' && (
        <select value={halfMode} onChange={(e) => setHalfMode(e.target.value as typeof halfMode)} className="input-field max-w-md">
          <option value="slice-vertical">Slice each page vertically (book spreads → single pages)</option>
          <option value="slice-horizontal">Slice each page horizontally (top/bottom)</option>
          <option value="document">Split document into 2 halves (ZIP)</option>
        </select>
      )}

      {slug === 'split-pdf-by-text' && (
        <label className="block max-w-md text-xs space-y-1">
          <span className="font-medium">Start new PDF whenever page contains phrase</span>
          <input value={phrase} onChange={(e) => setPhrase(e.target.value)} className="input-field" />
        </label>
      )}

      {slug === 'multiple-pages-per-sheet' && (
        <select value={nup} onChange={(e) => setNup(Number(e.target.value) as typeof nup)} className="input-field max-w-xs">
          {[2, 4, 6, 9, 16].map((n) => <option key={n} value={n}>{n} pages per sheet</option>)}
        </select>
      )}

      {slug === 'flip-pdf' && (
        <select value={flipDir} onChange={(e) => setFlipDir(e.target.value as typeof flipDir)} className="input-field max-w-xs">
          <option value="horizontal">Flip Horizontally (mirror)</option>
          <option value="vertical">Flip Vertically</option>
          <option value="both">Flip Both Axes</option>
        </select>
      )}

      {slug === 'alternate-mix-pdf' && (
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={reverseSecond} onChange={(e) => setReverseSecond(e.target.checked)} />
          <span>Reverse page order of second PDF (for reversed back-side scans)</span>
        </label>
      )}

      {slug === 'workflow' && (
        <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <label className="flex items-center gap-2"><input type="checkbox" checked={wfCompress} onChange={(e) => setWfCompress(e.target.checked)} /> 1. Compress PDF</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={wfPageNums} onChange={(e) => setWfPageNums(e.target.checked)} /> 3. Add Page Numbers</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={wfFlatten} onChange={(e) => setWfFlatten(e.target.checked)} /> 4. Flatten &amp; Strip Metadata</label>
          <input value={wfWatermark} onChange={(e) => setWfWatermark(e.target.value)} placeholder="2. Optional Watermark text..." className="input-field" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-3">
        <button type="button" disabled={!files.length || busy} onClick={run} className="btn-primary">
          {busy ? `Processing (${progress}%)...` : `Run ${tool.name}`}
        </button>
        {status && <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{status}</span>}
        {dl && (
          <button type="button" className="btn-primary" onClick={() => downloadBlob(dl.blob, dl.name)}>
            Download {dl.name}
          </button>
        )}
        {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
      </div>

      {busy && <LoadingState status={status || 'Processing…'} progress={progress} variant="document" />}

      {analysis && (
        <div className="grid gap-3 sm:grid-cols-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <div><div className="text-neutral-500">Total Size</div><div className="text-lg font-bold">{formatBytes(analysis.totalBytes)}</div></div>
          <div><div className="text-neutral-500">Pages / Avg</div><div className="text-lg font-bold">{analysis.pageCount} ({formatBytes(analysis.avgBytesPerPage)}/pg)</div></div>
          <div><div className="text-neutral-500">Images / Fonts / Annots</div><div className="text-lg font-bold">{analysis.imageObjects} / {analysis.fontObjects} / {analysis.annotations}</div></div>
          <div className="sm:col-span-3 rounded-lg bg-neutral-100 dark:bg-neutral-900 p-3">{analysis.recommendation}</div>
        </div>
      )}
    </div>
  );
}
