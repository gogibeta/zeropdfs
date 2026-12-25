import { PDF_ESSENTIAL_ALIAS } from '../lib/slugAliases';
import React, { useEffect, useRef, useState } from 'react';
import { createMergeOutput, mergePageIndices } from '../lib/mergePageSelection';
import { captureCopiedNavigation, navigationMessage, writeCopiedNavigation, type NavigationReport } from '../lib/pdfCopyNavigation';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import PdfViewer from '../components/PdfViewer';
import {
  mergePdfs,
  compressPdf,
  analyzePdfSize,
  analyzePdfFull,
  detectBlankPages,
  bookletPdf,
  splitOddEvenPdf,
  compressPdfToTarget,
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
  loadPdfJs,
  autoTrimPdf,
} from '../lib/pdfEngine';
import { downloadBlob, downloadBlobWithRevocation, downloadBytes, formatBytes, parsePageRange, stripExt } from '../lib/sanitize';
import {
  readBookmarks, applyBookmarks, parseBookmarkText, bookmarksToText,
  detectChapterBookmarks, type BookmarkEntry,
} from '../lib/pdfBookmarks';
import { ensureDecrypted } from '../lib/qpdfDecrypt';
import { parsePdfByteTarget } from '../lib/parsePdfByteTarget';
import LoadingState, { useBusyJob } from '../components/LoadingState';

function parseStrictPageRange(raw: string, total: number): number[] {
  if (total < 1) throw new Error('Cannot select pages from a 0-page PDF.');
  const trimmed = raw.trim();
  if (!trimmed) throw new Error(`Enter page numbers between 1 and ${total} (e.g. 1-3, 5).`);
  const seen = new Set<number>();
  const out: number[] = [];
  for (const part of trimmed.split(',')) {
    const tok = part.trim();
    if (!tok) throw new Error(`Empty token in page range "${raw}".`);
    const rm = tok.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rm) {
      const a = Number(rm[1]), b = Number(rm[2]);
      if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 1 || b < 1 || a > total || b > total || a > b) {
        throw new Error(`Invalid range "${tok}" (valid 1-based pages: 1–${total}).`);
      }
      for (let p = a; p <= b; p++) if (!seen.has(p)) { seen.add(p); out.push(p); }
    } else if (/^\d+$/.test(tok)) {
      const p = Number(tok);
      if (!Number.isSafeInteger(p) || p < 1 || p > total) {
        throw new Error(`Page ${tok} is out of range (valid 1-based pages: 1–${total}).`);
      }
      if (!seen.has(p)) { seen.add(p); out.push(p); }
    } else {
      throw new Error(`Invalid page token "${tok}" (expected 1-based page numbers like 1-3, 5).`);
    }
  }
  return out;
}

function singlePdfSizeSummary(input: number, output: number): string {
  const delta = output - input;
  const change = delta === 0 ? 'same size' : `${Math.abs(delta)} B ${delta > 0 ? 'larger' : 'smaller'}`;
  return `Input ${formatBytes(input)} · output ${formatBytes(output)} (${change})`;
}

export default function EssentialPdfTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_ESSENTIAL_ALIAS[tool.slug] || tool.slug;

  // Standalone mobile-first reader (batch 44) — its own component, not the
  // multi-tool switch below. (Slug is pdf-reader: pdf-viewer was already an
  // alias for organize-pages, and reusing it made /pdf-viewer/ render the
  // organizer instead of this tool.)
  if (slug === 'pdf-reader') return <PdfViewer tool={tool} />;

  const [files, setFiles] = useState<File[]>([]);
  const { busy, begin: beginJob, end: endJob } = useBusyJob();
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  // Last produced file: rendered as a real Download button (a user gesture).
  // Auto-download from inside this async run is unreliable, so the button is
  // the primary path; the global DownloadBar is the fallback.
  const [dl, setDl] = useState<{ blob: Blob; name: string; mergeToken?: number } | null>(null);
  const saveBlob = (blob: Blob, name: string) => { setDl({ blob, name }); downloadBlob(blob, name); };
  const saveBytes = (bytes: Uint8Array, name: string, mime?: string) => {
    setDl({ blob: new Blob([bytes], { type: mime || 'application/pdf' }), name });
    downloadBytes(bytes, name, mime);
  };

  // Shared controls
  const [rangeText, setRangeText] = useState('1-3');
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [quality, setQuality] = useState(0.85);
  const [scale, setScale] = useState(1.6);
  const [grayscale, setGrayscale] = useState(false);
  const [targetKB, setTargetKB] = useState<number>(Number(tool.preset?.targetKB || 0));
  const [singleTargetText, setSingleTargetText] = useState('0');
  const [allowSingleRaster, setAllowSingleRaster] = useState(false);
  const [sizeCapKB, setSizeCapKB] = useState('500');
  const [halfMode, setHalfMode] = useState<'document' | 'slice-vertical' | 'slice-horizontal'>('slice-vertical');
  const [phrase, setPhrase] = useState('Invoice');
  const [nup, setNup] = useState<2 | 4 | 6 | 9 | 16>(4);
  const [flipDir, setFlipDir] = useState<'horizontal' | 'vertical' | 'both'>('horizontal');
  const [reverseSecond, setReverseSecond] = useState(false);
  const [cropMargins, setCropMargins] = useState({ top: 20, right: 20, bottom: 20, left: 20 });
  const [cropAutoTrim, setCropAutoTrim] = useState(false);
  const [mergeDragIdx, setMergeDragIdx] = useState<number | null>(null);
  const [resizePreset, setResizePreset] = useState<'keep' | 'a4' | 'letter'>('a4');
  const [analysis, setAnalysis] = useState<Awaited<ReturnType<typeof analyzePdfSize>> | null>(null);
  const [fullAnalysis, setFullAnalysis] = useState<Awaited<ReturnType<typeof analyzePdfFull>> | null>(null);
  const [blankPages, setBlankPages] = useState<number[] | null>(null);
  const [deleteBlankOnly, setDeleteBlankOnly] = useState(true);
  const [oddEvenMode, setOddEvenMode] = useState<'range' | 'odd' | 'even' | 'split'>('range');
  const [bookletMode, setBookletMode] = useState(false);
  const [bookmarkList, setBookmarkList] = useState<Array<{ title: string; page: number }>>([]);
  // PDF Bookmarks editor (batch 98)
  const [bmEntries, setBmEntries] = useState<BookmarkEntry[]>([]);
  const [bmPageCount, setBmPageCount] = useState(0);
  const [bmPaste, setBmPaste] = useState('');
  const [bmOpenPanel, setBmOpenPanel] = useState(true);
  const [compressNote, setCompressNote] = useState('');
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
  const [mergePageCounts, setMergePageCounts] = useState(new Map<File, number>());
  const [mergeRanges, setMergeRanges] = useState(new Map<File, string>());
  const mergeCountRequest = useRef(0);
  const [mergeOutput] = useState(createMergeOutput);
  useEffect(() => () => { mergeCountRequest.current++; mergeOutput.retire(); }, [mergeOutput]);
  const invalidateMerge = () => {
    setDl(null);
    setError('');
    setStatus('');
    return mergeOutput.retire();
  };
  const [mergePageSize, setMergePageSize] = useState<'original' | 'a4' | 'letter'>('original');
  const [mergeDuplex, setMergeDuplex] = useState(false);
  const [mergeReverse2nd, setMergeReverse2nd] = useState(false);
  // Encrypted inputs: restrictions-only files unlock silently (QPDF);
  // a real open password is entered here when the tool asks for it.
  const [pdfPassword, setPdfPassword] = useState('');
  // Split modes (batch 60): each page / every N pages / ranges / equal parts.
  const [splitMode, setSplitMode] = useState<'each' | 'every-n' | 'ranges' | 'equal'>('each');
  const [splitEveryN, setSplitEveryN] = useState(2);
  const [splitParts, setSplitParts] = useState(2);

  const isMulti = ['merge-pdf', 'pdf-to-zip', 'alternate-mix-pdf', 'compress-pdf', 'rotate-pdf'].includes(slug) || slug.startsWith('compress-pdf-to-');

  const preciseSingle = slug === 'compress-pdf' && files.length === 1;
  const exactTarget = preciseSingle ? parsePdfByteTarget(singleTargetText) : { kind: 'manual' as const };
  const exactTargetMode = preciseSingle && exactTarget.kind === 'target';

  const loadForOrganize = async (selected: File[]) => {
    if (slug === 'compress-pdf') {
      setAllowSingleRaster(false);
      setCompressNote('');
    }
    setFiles(selected);
    setAnalysis(null);
    setStatus('');
    setError('');
    if (slug === 'merge-pdf') {
      invalidateMerge();
      setMergeDragIdx(null);
      // Do not overwrite edits made while a document's page count is pending.
      setMergeRanges((prev) => new Map(selected.map((f) => [f, prev.get(f) ?? 'all'])));
      const request = ++mergeCountRequest.current;
      const counts = new Map<File, number>();
      for (const f of selected) {
        if (mergePageCounts.has(f)) {
          counts.set(f, mergePageCounts.get(f)!);
          continue;
        }
        try {
          const d = await PDFDocument.load(new Uint8Array(await f.arrayBuffer()), { ignoreEncryption: true });
          counts.set(f, d.getPageCount());
        } catch { counts.set(f, 0); }
        if (request !== mergeCountRequest.current) return;
      }
      setMergePageCounts(counts);
    }
    if (slug === 'split-pdf-by-bookmarks' && selected[0]) {
      try {
        const bytes = new Uint8Array(await selected[0].arrayBuffer());
        const fa = await analyzePdfFull(bytes);
        setBookmarkList(fa.outline);
        if (!fa.outline.length) setStatus('This PDF has no bookmarks — splitting will fall back to one part (the whole file). Use split-by-text for phrase-based splits.');
      } catch { setBookmarkList([]); }
    }
    if (slug === 'pdf-bookmarks' && selected[0]) {
      try {
        const bytes = new Uint8Array(await selected[0].arrayBuffer());
        const { entries, pageCount } = await readBookmarks(bytes, pdfPassword || undefined);
        setBmPageCount(pageCount);
        setBmEntries(entries.length ? entries : [{ title: 'Chapter 1', page: 1, level: 1 }]);
        setStatus(entries.length
          ? `Loaded ${entries.length} existing bookmark(s) from this ${pageCount}-page PDF — edit below, then Run.`
          : `This ${pageCount}-page PDF has no bookmarks yet — add chapters below, paste a table of contents, or auto-detect.`);
      } catch (e) {
        setBmEntries([]);
        setError((e as Error).message);
      }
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

  const renderedMergeRevision = mergeOutput.snapshot();
  const run = async () => {
    if (!files.length || (slug === 'merge-pdf' && !mergeOutput.current(renderedMergeRevision))) return;
    const mergeToken = slug === 'merge-pdf' ? invalidateMerge() : undefined;
    await beginJob();
    if (mergeToken !== undefined && !mergeOutput.current(mergeToken)) {
      endJob();
      return;
    }
    setError('');
    setStatus('');
    setDl(null);
    setProgress(10);
    try {
      const f0 = files[0];
      const base = stripExt(f0.name);
      // Decrypt first: pdf-lib copyPages from an encrypted source silently
      // produces blank/corrupt pages. Restrictions-only files unlock with
      // no password; protected files throw a clear "enter password" error.
      const bytes0 = slug === 'pdf-to-zip'
        ? new Uint8Array(await f0.arrayBuffer())
        : await ensureDecrypted(new Uint8Array(await f0.arrayBuffer()), pdfPassword || undefined);

      if (mergeToken !== undefined) {
        if (!mergeOutput.current(mergeToken)) return;
        if (files.length < 2) throw new Error('Select at least 2 PDF files to merge.');
        const merged = await PDFDocument.create();
        const docs: {
          indices: number[];
          navigation: ReturnType<typeof captureCopiedNavigation>;
          pageMap: Map<number, number>;
        }[] = [];
        for (let i = 0; i < files.length; i++) {
          const b = await ensureDecrypted(new Uint8Array(await files[i].arrayBuffer()), pdfPassword || undefined);
          const src = await PDFDocument.load(b, { ignoreEncryption: true });
          if (!mergeOutput.current(mergeToken)) return;
          let indices = mergePageIndices(mergeRanges.get(files[i]) ?? 'all', src.getPageCount(), i + 1);
          if (i === 1 && mergeReverse2nd) indices = [...indices].reverse();
          docs.push({ indices, navigation: captureCopiedNavigation(src), pageMap: new Map() });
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
                const [cp] = await d.navigation.copyPages(merged, [d.indices[pIdx]]);
                if (!mergeOutput.current(mergeToken)) return;
                addStdPage(cp);
                d.pageMap.set(d.indices[pIdx], merged.getPageCount() - 1);
              }
            }
            setProgress(Math.round(((pIdx + 1) / maxLen) * 100));
          }
        } else {
          for (let i = 0; i < docs.length; i++) {
            const copied = await docs[i].navigation.copyPages(merged, docs[i].indices);
            if (!mergeOutput.current(mergeToken)) return;
            copied.forEach((pg, j) => {
              addStdPage(pg);
              docs[i].pageMap.set(docs[i].indices[j], merged.getPageCount() - 1);
            });
            if (mergeBlankSep && i < docs.length - 1) {
              const sz = mergePageSize === 'letter' ? [612, 792] : [595.28, 841.89];
              merged.addPage(sz as [number, number]);
            }
            setProgress(Math.round(((i + 1) / docs.length) * 100));
          }
        }
        const report: NavigationReport = { outlines: 0, links: 0, skipped: 0 };
        writeCopiedNavigation(merged, docs.flatMap(d => d.navigation.attach(merged, d.pageMap, mergePageSize === 'original', report)));
        if (mergeStripMeta) { merged.setTitle(''); merged.setAuthor(''); merged.setSubject(''); }
        const out = await merged.save({ useObjectStreams: true });
        const fname = mergeOutName.trim().endsWith('.pdf') ? mergeOutName.trim() : `${mergeOutName.trim() || 'merged'}.pdf`;
        const blob = new Blob([out as BlobPart], { type: 'application/pdf' });
        if (!mergeOutput.publish(mergeToken, () => downloadBlobWithRevocation(blob, fname))) return;
        setDl({ blob, name: fname, mergeToken });
        setStatus(`Merged ${files.length} PDFs (${merged.getPageCount()} pages, ${formatBytes(out.byteLength)}).` + navigationMessage(report));
      } else if (slug === 'pdf-to-zip') {
        const zip = new JSZip();
        for (const f of files) zip.file(f.name, await f.arrayBuffer());
        const blob = await zip.generateAsync({ type: 'blob' });
        saveBlob(blob, `${base}_bundle.zip`);
        setStatus(`Bundled ${files.length} PDF(s) into ZIP (${formatBytes(blob.size)}).`);
      } else if (slug === 'compress-pdf' || slug.startsWith('compress-pdf-to-')) {
        if (preciseSingle) {
          setCompressNote('');
          if (exactTarget.kind === 'invalid') throw new Error(exactTarget.message);
          if (exactTarget.kind === 'target') {
            const res = await compressPdfToTarget(bytes0, targetKB, setProgress, {
              maxBytes: exactTarget.maxBytes,
              allowRasterizedPages: allowSingleRaster,
            });
            saveBytes(res.bytes, `${base}_compressed.pdf`);
            const reached = res.bytes.byteLength <= exactTarget.maxBytes;
            setStatus(`Target ${exactTarget.maxBytes} B ${reached ? 'reached' : 'not reached'}. ${singlePdfSizeSummary(f0.size, res.bytes.byteLength)}.`);
            if (!reached && !allowSingleRaster) {
              setCompressNote('Structural compression did not reach the target. You can opt into image-based compression to try again.');
            }
          } else {
            const out = await compressPdf(bytes0, {
              quality, scale, grayscale, requireGrayscaleRaster: grayscale,
            }, setProgress);
            saveBytes(out, `${base}_compressed.pdf`);
            setStatus(`${grayscale ? 'Grayscale image PDF' : 'PDF output'}: ${singlePdfSizeSummary(f0.size, out.byteLength)}.`);
          }
        } else if (files.length === 1) {
          if (targetKB > 0) {
            const res = await compressPdfToTarget(bytes0, targetKB, setProgress);
            const pct = Math.max(0, Math.round((1 - res.bytes.byteLength / Math.max(1, bytes0.byteLength)) * 100));
            saveBytes(res.bytes, `${base}_compressed.pdf`);
            setCompressNote(res.reachedTarget
              ? `Target ${targetKB} KB reached: ${formatBytes(bytes0.byteLength)} → ${formatBytes(res.bytes.byteLength)} (-${pct}%) in ${res.attempts} pass(es).`
              : `Target ${targetKB} KB NOT reachable: smallest achievable is ${formatBytes(res.smallestBytes)} after ${res.attempts} passes (raster floor). Download is the smallest version.`);
            setStatus(res.reachedTarget ? `Compressed to ${formatBytes(res.bytes.byteLength)} (-${pct}%).` : `Compressed as far as possible (${formatBytes(res.bytes.byteLength)}) — target unreachable.`);
          } else {
            const out = await compressPdf(bytes0, { quality, scale, grayscale, targetKB: undefined }, setProgress);
            const pct = Math.max(0, Math.round((1 - out.byteLength / Math.max(1, bytes0.byteLength)) * 100));
            saveBytes(out, `${base}_compressed.pdf`);
            setStatus(`Compressed ${formatBytes(bytes0.byteLength)} → ${formatBytes(out.byteLength)} (-${pct}%).`);
          }
        } else {
          const zip = new JSZip();
          for (let fi = 0; fi < files.length; fi++) {
            const b = await ensureDecrypted(new Uint8Array(await files[fi].arrayBuffer()), pdfPassword || undefined);
            const out = targetKB > 0
              ? (await compressPdfToTarget(b, targetKB)).bytes
              : await compressPdf(b, { quality, scale, grayscale, targetKB: undefined });
            zip.file(`${stripExt(files[fi].name)}_compressed.pdf`, out);
            setProgress(Math.round(((fi + 1) / files.length) * 100));
          }
          const blob = await zip.generateAsync({ type: 'blob' });
          saveBlob(blob, `batch_compressed_${files.length}_pdfs.zip`);
          setStatus(`Batch compressed ${files.length} PDFs into ZIP (${formatBytes(blob.size)}).`);
        }
      } else if (slug === 'pdf-size-analyzer') {
        const res = await analyzePdfFull(bytes0);
        setFullAnalysis(res);
        setAnalysis(await analyzePdfSize(bytes0));
        setStatus(`Inspected ${res.pageCount} page(s): PDF ${res.version}, ${res.totalWords} words, ${res.fonts.length} font(s), ${res.attachments.length} attachment(s), ${res.outline.length} bookmark(s).`);
      } else if (slug === 'split-pdf') {
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        const total = doc.getPageCount();
        let groups: number[][] | undefined;
        if (splitMode === 'every-n') {
          if (!Number.isInteger(splitEveryN) || splitEveryN < 1 || splitEveryN > total) {
            throw new Error(`Enter a whole number of pages per part between 1 and ${total}.`);
          }
          const n = splitEveryN;
          groups = [];
          for (let p = 1; p <= total; p += n) groups.push(Array.from({ length: Math.min(n, total - p + 1) }, (_, k) => p + k));
        } else if (splitMode === 'ranges') {
          groups = rangeText.split(';').map((g) => parseStrictPageRange(g, total));
          if (!groups.length) throw new Error('Enter ranges separated by semicolons, e.g. 1-3; 4-6; 7-10.');
        } else if (splitMode === 'equal') {
          if (!Number.isInteger(splitParts) || splitParts < (total >= 2 ? 2 : 1)) {
            throw new Error(total >= 2 ? `Enter a whole number of equal parts between 2 and ${total}.` : 'This 1-page PDF can only be split into 1 part.');
          }
          const k = Math.max(1, Math.min(splitParts, total));
          groups = Array.from({ length: k }, () => [] as number[]);
          for (let p = 1; p <= total; p++) groups[Math.min(k - 1, Math.floor(((p - 1) * k) / total))].push(p);
        }
        const zip = await splitPdfToZip(bytes0, base, groups);
        saveBlob(zip, `${base}_split.zip`);
        setStatus(`Split complete — ${groups ? groups.length : total} part(s) from ${total} pages.`);
      } else if (slug === 'delete-pdf-pages' || slug === 'extract-pdf-pages') {
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        const total = doc.getPageCount();
        if (slug === 'delete-pdf-pages' && deleteBlankOnly) {
          const blank = await detectBlankPages(bytes0, setProgress);
          setBlankPages(blank);
          if (!blank.length) { setStatus('No blank pages found — nothing to delete.'); setProgress(100); return; }
          const out = await extractOrDeletePages(bytes0, blank, 'delete');
          saveBytes(out, `${base}_no_blanks.pdf`);
          setStatus(`Deleted ${blank.length} blank page(s) (${blank.join(', ')}) — ${total} → ${total - blank.length} pages.`);
          return;
        }
        if (slug === 'extract-pdf-pages' && oddEvenMode !== 'range') {
          if (oddEvenMode === 'split') {
            const res = await splitOddEvenPdf(bytes0, base);
            saveBlob(res.zip, `${base}_odd_even.zip`);
            setStatus(res.even > 0 ? `Split into odd (${res.odd} pages) + even (${res.even} pages) PDFs in one ZIP.` : `Split complete — ${res.odd} odd page(s) in ZIP (no even pages in this ${total}-page PDF).`);
            return;
          }
          const wantOdd = oddEvenMode === 'odd';
          const sel: number[] = [];
          for (let i = 1; i <= total; i++) if ((i % 2 === 1) === wantOdd) sel.push(i);
          if (!sel.length) throw new Error(`No ${oddEvenMode} pages found in this ${total}-page PDF.`);
          const out = await extractOrDeletePages(bytes0, sel, 'extract');
          saveBytes(out, `${base}_${oddEvenMode}_pages.pdf`);
          setStatus(`Extracted ${sel.length} ${oddEvenMode} page(s) (${formatBytes(out.byteLength)}).`);
          return;
        }
        const pages = parseStrictPageRange(rangeText, total);
        if (!pages.length) throw new Error(`Enter valid page numbers between 1 and ${total}.`);
        const out = await extractOrDeletePages(bytes0, pages, slug === 'extract-pdf-pages' ? 'extract' : 'delete');
        saveBytes(out, `${base}_${slug === 'extract-pdf-pages' ? 'extracted' : 'trimmed'}.pdf`);
        setStatus(`Done! Output size: ${formatBytes(out.byteLength)}.`);
      } else if (slug === 'organize-pages') {
        if (!orgPages.length) throw new Error('No pages left to save.');
        const out = await organizePdf(bytes0, orgPages);
        saveBytes(out, `${base}_organized.pdf`);
        setStatus(`Saved ${orgPages.length} organized pages (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'rotate-pdf') {
        if (files.length > 1) {
          const zip = new JSZip();
          for (let fi = 0; fi < files.length; fi++) {
            const b = await ensureDecrypted(new Uint8Array(await files[fi].arrayBuffer()), pdfPassword || undefined);
            const d = await PDFDocument.load(b, { ignoreEncryption: true });
            const sel = rangeText.trim() && rangeText.trim().toLowerCase() !== 'all' ? parseStrictPageRange(rangeText, d.getPageCount()) : undefined;
            zip.file(`${stripExt(files[fi].name)}_rotated_${angle}.pdf`, await rotatePdf(b, angle, sel));
            setProgress(Math.round(((fi + 1) / files.length) * 100));
          }
          const blob = await zip.generateAsync({ type: 'blob' });
          saveBlob(blob, `batch_rotated_${files.length}_pdfs.zip`);
          setStatus(`Rotated ${files.length} PDFs by ${angle}° into ZIP (${formatBytes(blob.size)}).`);
        } else {
          const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
          const sel = rangeText.trim() && rangeText.trim().toLowerCase() !== 'all' ? parseStrictPageRange(rangeText, doc.getPageCount()) : undefined;
          const out = await rotatePdf(bytes0, angle, sel);
          saveBytes(out, `${base}_rotated_${angle}.pdf`);
          setStatus(`Rotated by ${angle}° (${formatBytes(out.byteLength)}).`);
        }
      } else if (slug === 'crop-resize-pdf') {
        if (cropAutoTrim) {
          const res = await autoTrimPdf(bytes0, 12, setProgress);
          saveBytes(res.bytes, `${base}_trimmed.pdf`);
          setStatus(`Auto-trimmed white margins on ${res.trimmed} page(s) (${formatBytes(res.bytes.byteLength)}) — content untouched, only page boxes changed.`);
        } else {
          const out = await cropOrResizePdf(bytes0, { marginTop: cropMargins.top, marginRight: cropMargins.right, marginBottom: cropMargins.bottom, marginLeft: cropMargins.left, preset: resizePreset });
          saveBytes(out, `${base}_resized.pdf`);
          setStatus(`Cropped/resized (${formatBytes(out.byteLength)}).`);
        }
      } else if (slug === 'split-pdf-by-size') {
        const trimmedCap = sizeCapKB.trim();
        const capNum = Number(trimmedCap);
        const MAX_CAP_KB = 500_000;
        if (!trimmedCap || !Number.isFinite(capNum) || capNum < 20 || capNum > MAX_CAP_KB) {
          throw new Error(`Enter a valid max size between 20 KB and ${MAX_CAP_KB.toLocaleString()} KB.`);
        }
        const maxPartBytes = Math.round(capNum * 1024);
        if (!Number.isSafeInteger(maxPartBytes) || maxPartBytes < 20 * 1024) {
          throw new Error('Max size per part is outside the safe byte range.');
        }
        const res = await splitPdfBySize(bytes0, maxPartBytes, base);
        saveBlob(res.zip, `${base}_parts.zip`);
        const overs = (res as { oversizedPages?: number[] }).oversizedPages ?? [];
        setStatus(
          overs.length
            ? `Split into ${res.partCount} part(s); page(s) ${overs.join(', ')} individually exceed ${capNum} KB and were kept as standalone part(s).`
            : `Split into ${res.partCount} measured part(s) at or below ${capNum} KB.`
        );
      } else if (slug === 'split-pdf-in-half') {
        const res = await splitPdfInHalf(bytes0, halfMode);
        if (res instanceof Blob) saveBlob(res, `${base}_halves.zip`);
        else saveBytes(res, `${base}_sliced.pdf`);
        setStatus('Split in half complete.');
      } else if (slug === 'pdf-bookmarks') {
        const clean = bmEntries.filter((e) => e.title.trim());
        const out = await applyBookmarks(bytes0, clean, bmOpenPanel);
        saveBytes(out, `${base}_bookmarks.pdf`);
        setStatus(clean.length
          ? `Wrote ${clean.length} bookmark(s) into the PDF (${formatBytes(out.byteLength)}) — pages unchanged, outline opens in the reader sidebar.`
          : `Removed all bookmarks (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'split-pdf-by-bookmarks' || slug === 'split-pdf-by-text') {
        if (slug === 'split-pdf-by-text' && !phrase.trim()) {
          throw new Error('Enter a non-empty text phrase to split on.');
        }
        const res = await splitByTextOrBookmarks(bytes0, base, slug === 'split-pdf-by-bookmarks' ? 'bookmarks' : 'text', phrase);
        saveBlob(res.zip, `${base}_split_parts.zip`);
        setStatus(`Created ${res.partCount} split part(s) in ZIP.`);
      } else if (slug === 'multiple-pages-per-sheet') {
        if (bookletMode) {
          const out = await bookletPdf(bytes0);
          saveBytes(out, `${base}_booklet.pdf`);
          setStatus(`Booklet imposed (${formatBytes(out.byteLength)}) — print double-sided, flip on the short edge, fold the stack in half.`);
          return;
        }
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
        if (doc.getPageCount() === 0) throw new Error('Cannot reverse a 0-page PDF.');
        const rev = Array.from({ length: doc.getPageCount() }, (_, i) => ({ index: doc.getPageCount() - 1 - i, rotation: 0 }));
        const out = await organizePdf(bytes0, rev);
        saveBytes(out, `${base}_reversed.pdf`);
        setStatus(`Reversed ${doc.getPageCount()} pages (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'pdf-duplicate') {
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        if (doc.getPageCount() === 0) throw new Error('Cannot duplicate pages of a 0-page PDF.');
        const dup: Array<{ index: number; rotation: number }> = [];
        for (let i = 0; i < doc.getPageCount(); i++) { dup.push({ index: i, rotation: 0 }, { index: i, rotation: 0 }); }
        const out = await organizePdf(bytes0, dup);
        saveBytes(out, `${base}_duplicated.pdf`);
        setStatus(`Duplicated pages (${dup.length} total pages, ${formatBytes(out.byteLength)}).`);
      } else if (slug === 'workflow') {
        if (!wfCompress && !wfWatermark.trim() && !wfPageNums && !wfFlatten) {
          throw new Error('Enable at least one workflow step (compress, watermark, page numbers, or flatten).');
        }
        let cur: Uint8Array = bytes0;
        if (wfCompress) cur = await compressPdf(cur, { quality: 0.85, scale: 1.6 });
        if (wfWatermark.trim()) cur = await addWatermark(cur, { text: wfWatermark.trim(), opacity: 0.25, fontSize: 44, angle: 45, colorHex: '#444444' });
        if (wfPageNums) cur = await addPageNumbersOrHeaders(cur, { footerCenter: 'Page {page} of {total}' });
        if (wfFlatten) cur = await flattenPdf(cur, false);
        saveBytes(cur, `${base}_workflow.pdf`);
        setStatus(`Workflow finished! Final size: ${formatBytes(cur.byteLength)}.`);
      }
      setProgress(100);
    } catch (e) {
      if (mergeToken === undefined || mergeOutput.current(mergeToken)) setError((e as Error).message || 'Processing failed.');
    } finally {
      endJob();
    }
  };

  return (
    <div className="space-y-5">
      <DropZone multiple={isMulti} files={files} onFiles={loadForOrganize} label={isMulti ? 'Drop multiple PDFs here or click to add' : 'Drop a PDF file here or click to browse'} />
      {/* File bar (ZeroPDFs: name/size + Change file, above the workspace). */}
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

      {files.length > 0 && slug !== 'pdf-to-zip' && (
        <label className="block max-w-md text-xs space-y-1">
          <span className="font-medium">PDF password <span className="font-normal text-neutral-500">(only if the PDF is password-protected — restrictions-only files unlock automatically)</span></span>
          <input type="password" value={pdfPassword} onChange={(e) => { if (slug === 'merge-pdf') invalidateMerge(); setPdfPassword(e.currentTarget.value); }} placeholder="Open password" className="input-field" autoComplete="off" />
        </label>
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
          title="Organize pages — ← → reorder, ↻ rotate, ⧉ duplicate, +▭ blank, ✕ remove"
          order={orgPages.map((p) => p.index)}
          rotations={Object.fromEntries(orgPages.map((p) => [p.index, p.rotation]))}
          onMove={(pos, dir) => setOrgPages((arr) => {
            const to = pos + dir;
            if (pos < 0 || to < 0 || to >= arr.length) return arr;
            const c = [...arr]; [c[pos], c[to]] = [c[to], c[pos]]; return c;
          })}
          onRotate={(pos) => setOrgPages((arr) => arr.map((x, i) => i === pos ? { ...x, rotation: (x.rotation + 90) % 360 } : x))}
          onDelete={(pos) => setOrgPages((arr) => arr.filter((_, i) => i !== pos))}
          onDuplicate={(pos) => setOrgPages((arr) => [...arr.slice(0, pos + 1), { ...arr[pos] }, ...arr.slice(pos + 1)])}
          onInsertBlank={(pos) => setOrgPages((arr) => [...arr.slice(0, pos + 1), { index: -1, rotation: 0 }, ...arr.slice(pos + 1)])}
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
            <select value={mergePageSize} onChange={(e) => { const next = e.currentTarget.value as typeof mergePageSize; if (next === mergePageSize) return; invalidateMerge(); setMergePageSize(next); }} className="input-field py-1 text-xs">
              <option value="original">Keep Original Sizes</option>
              <option value="a4">Standardize All to A4</option>
              <option value="letter">Standardize All to US Letter</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={mergeDuplex} onChange={(e) => { invalidateMerge(); setMergeDuplex(e.currentTarget.checked); }} /> Alternate &amp; Mix (Duplex Interleave)</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={mergeReverse2nd} onChange={(e) => { invalidateMerge(); setMergeReverse2nd(e.currentTarget.checked); }} /> Reverse 2nd File (Back-to-Front Scan)</label>
        </div>
      )}
      {slug === 'merge-pdf' && files.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <div className="font-bold uppercase tracking-wide text-[11px]">Pro Merge Options &amp; Reorder Queue</div>
          <div className="space-y-2">
            {files.map((f, i) => (
              <div key={`${f.name}-${i}`} draggable
                onDragStart={() => setMergeDragIdx(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (mergeDragIdx === null || mergeDragIdx === i) return;
                  const move = <T,>(arr: T[]): T[] => { const c = [...arr]; const [it] = c.splice(mergeDragIdx, 1); c.splice(i, 0, it); return c; };
                  invalidateMerge();
                  setFiles(move(files));
                  setMergeDragIdx(null);
                }}
                className={`flex flex-wrap items-center gap-2 rounded-xl border p-2.5 ${mergeDragIdx === i ? 'border-blue-500 opacity-60' : 'border-neutral-200 dark:border-neutral-700'}`}>
                <span className="cursor-grab text-neutral-400" title="Drag to reorder">⠿</span>
                <span className="font-mono font-bold w-6">#{i + 1}</span>
                <span className="font-semibold truncate max-w-[200px]">{f.name}</span>
                <span className="rounded bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px]">{mergePageCounts.get(f) || '?'} pg</span>
                <input
                  aria-label={`Pages for PDF #${i + 1}: ${f.name}`}
                  value={mergeRanges.get(f) ?? 'all'}
                  onChange={(e) => {
                    const value = e.currentTarget.value;
                    invalidateMerge();
                    setMergeRanges((prev) => new Map(prev).set(f, value));
                  }}
                  placeholder="Pages (all or 1-3, 5)"
                  className="input-field !w-36 !py-1 !text-xs font-mono"
                />
                <div className="ml-auto flex gap-1">
                  <button type="button" className="btn-secondary !px-2 !py-1" title="Move up" onClick={() => { if (i === 0) return; const swap = <T,>(arr: T[]): T[] => { const c = [...arr]; [c[i-1], c[i]] = [c[i], c[i-1]]; return c; }; invalidateMerge(); setFiles(swap(files)); }}>↑</button>
                  <button type="button" className="btn-secondary !px-2 !py-1" title="Move down" onClick={() => { if (i === files.length - 1) return; const swap = <T,>(arr: T[]): T[] => { const c = [...arr]; [c[i+1], c[i]] = [c[i], c[i+1]]; return c; }; invalidateMerge(); setFiles(swap(files)); }}>↓</button>
                  <button type="button" className="btn-secondary !px-2 !py-1 !text-red-600" title="Remove from merge" onClick={() => loadForOrganize(files.filter((_, x) => x !== i))}>✕</button>
                </div>
              </div>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3 pt-2">
            <input value={mergeOutName} onChange={(e) => { invalidateMerge(); setMergeOutName(e.currentTarget.value); }} placeholder="Output filename.pdf" className="input-field font-mono" />
            <label className="flex items-center gap-2"><input type="checkbox" checked={mergeBlankSep} onChange={(e) => { invalidateMerge(); setMergeBlankSep(e.currentTarget.checked); }} /> Insert blank page between files</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={mergeStripMeta} onChange={(e) => { invalidateMerge(); setMergeStripMeta(e.currentTarget.checked); }} /> Clear title, author and subject metadata</label>
          </div>
        </div>
      )}

      {(slug === 'compress-pdf' || slug.startsWith('compress-pdf-to-')) && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <label className="text-xs space-y-1">
            <span className="font-medium">Target Size (KB, 0 = manual)</span>
            <input type="number" min={0} step={preciseSingle ? 'any' : undefined}
              value={preciseSingle ? singleTargetText : targetKB}
              aria-invalid={preciseSingle && exactTarget.kind === 'invalid' ? true : undefined}
              onChange={(e) => {
                const value = e.currentTarget.value;
                if (slug === 'compress-pdf') setSingleTargetText(value);
                setTargetKB(Number(value));
              }} className="input-field" />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">JPEG Quality ({Math.round(quality * 100)}%)</span>
            <input type="range" min={0.25} max={0.95} step={0.05} value={quality} disabled={exactTargetMode} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">Render Scale ({scale}x)</span>
            <input type="range" min={0.6} max={2.0} step={0.1} value={scale} disabled={exactTargetMode} onChange={(e) => setScale(Number(e.target.value))} className="w-full" />
          </label>
          <label className="flex items-center gap-2 text-xs pt-4">
            <input type="checkbox" checked={grayscale} disabled={exactTargetMode} onChange={(e) => setGrayscale(e.target.checked)} />
            <span>{preciseSingle ? 'Grayscale (rebuild pages as images)' : 'Convert to grayscale'}</span>
          </label>
          {preciseSingle && exactTarget.kind === 'invalid' && (
            <p role="alert" className="text-xs text-red-600 sm:col-span-2 lg:col-span-4">{exactTarget.message}</p>
          )}
          {preciseSingle && exactTarget.kind === 'manual' && (
            <p className="text-xs text-neutral-600 dark:text-neutral-400 sm:col-span-2 lg:col-span-4">
              Grayscale always rebuilds pages as images. Other manual settings may also rebuild pages to save space. Image PDFs do not carry over selectable text, links, annotations or forms.
            </p>
          )}
          {exactTargetMode && (
            <div className="space-y-1 text-xs sm:col-span-2 lg:col-span-4">
              <p>Target mode sets its own compression settings.</p>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={allowSingleRaster} onChange={(e) => setAllowSingleRaster(e.currentTarget.checked)} />
                Allow rebuilding pages as images to try to reach the target
              </label>
              <p>Rebuilding pages as images does not carry over selectable text, links, annotations or forms.</p>
            </div>
          )}
        </div>
      )}

      {slug === 'delete-pdf-pages' && (
        <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <label className="flex items-center gap-2"><input type="checkbox" checked={deleteBlankOnly} onChange={(e) => setDeleteBlankOnly(e.target.checked)} /> <span className="font-medium">Delete only blank pages (detect automatically — renders each page and measures ink)</span></label>
          {deleteBlankOnly && (
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn-secondary" disabled={!files.length || busy} onClick={async () => {
                if (!files[0]) return;
                await beginJob(); setError(''); setStatus('Detecting blank pages…');
                try {
                  const b = await detectBlankPages(new Uint8Array(await files[0].arrayBuffer()), setProgress);
                  setBlankPages(b);
                  setStatus(b.length ? `Found ${b.length} blank page(s): ${b.join(', ')}.` : 'No blank pages found.');
                } catch (e) { setError((e as Error).message); } finally { endJob(); }
              }}>Detect blank pages</button>
              {blankPages && <span className="text-neutral-500">{blankPages.length ? `Blank: ${blankPages.join(', ')}` : 'None blank.'}</span>}
            </div>
          )}
          <p className="text-neutral-500">Untick to delete a typed page range instead.</p>
        </div>
      )}
      {slug === 'extract-pdf-pages' && (
        <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <label className="block max-w-xs space-y-1">
            <span className="font-medium">What to extract</span>
            <select value={oddEvenMode} onChange={(e) => setOddEvenMode(e.target.value as typeof oddEvenMode)} className="input-field">
              <option value="range">Page range (below)</option>
              <option value="odd">Odd pages only</option>
              <option value="even">Even pages only</option>
              <option value="split">Split into two files — odd.pdf + even.pdf (ZIP)</option>
            </select>
          </label>
        </div>
      )}
      {slug === 'split-pdf' && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <label className="space-y-1">
            <span className="font-medium">Split mode</span>
            <select value={splitMode} onChange={(e) => setSplitMode(e.target.value as typeof splitMode)} className="input-field">
              <option value="each">Every page as its own PDF</option>
              <option value="every-n">Every N pages</option>
              <option value="ranges">Custom ranges (one PDF per range)</option>
              <option value="equal">Into equal parts</option>
            </select>
          </label>
          {splitMode === 'every-n' && (
            <label className="space-y-1"><span className="font-medium">Pages per part</span>
              <input type="number" min={1} value={splitEveryN} onChange={(e) => setSplitEveryN(Number(e.target.value))} className="input-field !w-24" /></label>
          )}
          {splitMode === 'equal' && (
            <label className="space-y-1"><span className="font-medium">Number of parts</span>
              <input type="number" min={2} value={splitParts} onChange={(e) => setSplitParts(Number(e.target.value))} className="input-field !w-24" /></label>
          )}
          {splitMode === 'ranges' && <span className="text-neutral-500">Separate ranges with semicolons below — e.g. 1-3; 4-6; 7-10 makes 3 PDFs.</span>}
        </div>
      )}
      {['split-pdf', 'delete-pdf-pages', 'extract-pdf-pages', 'rotate-pdf'].includes(slug) && (oddEvenMode === 'range' || slug !== 'extract-pdf-pages') && !(slug === 'delete-pdf-pages' && deleteBlankOnly) && (slug !== 'split-pdf' || splitMode === 'ranges') && (
        <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <label className="text-xs space-y-1">
            <span className="font-medium">Page range {slug === 'rotate-pdf' ? '(blank or "all" = all pages)' : slug === 'split-pdf' ? '(e.g. 1-3; 4-6; 7-10)' : '(e.g. 1-3, 5, 7-10)'}</span>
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
          <label className="flex items-center gap-2 text-xs pt-4">
            <input type="checkbox" checked={cropAutoTrim} onChange={(e) => setCropAutoTrim(e.target.checked)} />
            <span className="font-medium">Auto-trim white margins (detect content per page)</span>
          </label>
          {!cropAutoTrim && (['top', 'right', 'bottom', 'left'] as const).map((side) => (
            <label key={side} className="text-xs space-y-1">
              <span className="font-medium capitalize">{side} margin (pt)</span>
              <input type="number" min={0} max={300} value={cropMargins[side]} onChange={(e) => setCropMargins((m) => ({ ...m, [side]: Number(e.target.value) }))} className="input-field" />
            </label>
          ))}
        </div>
      )}

      {slug === 'split-pdf-by-size' && (
        <label className="block max-w-xs text-xs space-y-1">
          <span className="font-medium">Max Size per Part (KB)</span>
          <input type="number" min={20} max={500000} value={sizeCapKB} onChange={(e) => setSizeCapKB(e.target.value)} className="input-field" />
        </label>
      )}

      {slug === 'split-pdf-in-half' && (
        <select value={halfMode} onChange={(e) => setHalfMode(e.target.value as typeof halfMode)} className="input-field max-w-md">
          <option value="slice-vertical">Slice each page vertically (book spreads → single pages)</option>
          <option value="slice-horizontal">Slice each page horizontally (top/bottom)</option>
          <option value="document">Split document into 2 halves (ZIP)</option>
        </select>
      )}

      {slug === 'split-pdf-by-bookmarks' && files[0] && (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <div className="font-bold uppercase tracking-wide text-[11px] mb-2">Bookmarks in this PDF ({bookmarkList.length})</div>
          {bookmarkList.length ? (
            <ul className="space-y-1">
              {bookmarkList.map((b, i) => <li key={i} className="font-mono">p.{b.page} — {b.title}</li>)}
            </ul>
          ) : (
            <p className="text-neutral-500">No bookmarks in this PDF — Run will return the whole file as one part. Use split-by-text to split on a phrase instead.</p>
          )}
        </div>
      )}

      {slug === 'pdf-bookmarks' && files[0] && (
        <div className="space-y-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">Bookmarks ({bmEntries.length}){bmPageCount ? ` · ${bmPageCount} pages` : ''}</span>
            <label className="flex min-h-[44px] items-center gap-2">
              <input type="checkbox" checked={bmOpenPanel} onChange={(e) => setBmOpenPanel(e.target.checked)} />
              <span>Open bookmarks sidebar when the PDF opens</span>
            </label>
          </div>
          <div className="space-y-2">
            {bmEntries.map((bm, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2" style={{ paddingLeft: `${(bm.level - 1) * 24}px` }}>
                <input
                  value={bm.title}
                  aria-label={`Bookmark ${i + 1} title`}
                  onChange={(e) => setBmEntries((arr) => arr.map((x, j) => j === i ? { ...x, title: e.target.value } : x))}
                  placeholder="Chapter title"
                  className="input-field min-h-[44px] min-w-[180px] flex-1"
                />
                <label className="flex items-center gap-1">
                  <span className="text-neutral-500">Page</span>
                  <input
                    type="number" min={1} max={bmPageCount || undefined} value={bm.page}
                    aria-label={`Bookmark ${i + 1} page`}
                    onChange={(e) => setBmEntries((arr) => arr.map((x, j) => j === i ? { ...x, page: Number(e.target.value) } : x))}
                    className="input-field min-h-[44px] !w-20"
                  />
                </label>
                <label className="flex min-h-[44px] items-center gap-1" title="Bold in the reader sidebar">
                  <input type="checkbox" checked={!!bm.bold} onChange={(e) => setBmEntries((arr) => arr.map((x, j) => j === i ? { ...x, bold: e.target.checked } : x))} />
                  <span className="font-bold">B</span>
                </label>
                <button type="button" className="btn-secondary min-h-[44px] !px-2" title="Move up" aria-label={`Move bookmark ${i + 1} up`} disabled={i === 0}
                  onClick={() => setBmEntries((arr) => { const c = [...arr]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; return c; })}>↑</button>
                <button type="button" className="btn-secondary min-h-[44px] !px-2" title="Move down" aria-label={`Move bookmark ${i + 1} down`} disabled={i === bmEntries.length - 1}
                  onClick={() => setBmEntries((arr) => { const c = [...arr]; [c[i + 1], c[i]] = [c[i], c[i + 1]]; return c; })}>↓</button>
                <button type="button" className="btn-secondary min-h-[44px] !px-2" title="Make it a sub-bookmark (indent)" aria-label={`Indent bookmark ${i + 1}`} disabled={bm.level >= 4 || i === 0}
                  onClick={() => setBmEntries((arr) => arr.map((x, j) => j === i ? { ...x, level: Math.min(4, x.level + 1) } : x))}>→</button>
                <button type="button" className="btn-secondary min-h-[44px] !px-2" title="Promote one level (outdent)" aria-label={`Outdent bookmark ${i + 1}`} disabled={bm.level <= 1}
                  onClick={() => setBmEntries((arr) => arr.map((x, j) => j === i ? { ...x, level: Math.max(1, x.level - 1) } : x))}>←</button>
                <button type="button" className="btn-secondary min-h-[44px] !px-2 !text-red-600" title="Delete bookmark" aria-label={`Delete bookmark ${i + 1}`}
                  onClick={() => setBmEntries((arr) => arr.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
            {!bmEntries.length && <p className="text-neutral-500">No bookmarks — Run will save the PDF with its outline removed.</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary min-h-[44px]"
              onClick={() => setBmEntries((arr) => [...arr, { title: '', page: Math.min(bmPageCount || 1, (arr[arr.length - 1]?.page || 1)), level: 1 }])}>
              Add bookmark
            </button>
            <button type="button" className="btn-secondary min-h-[44px]" disabled={busy}
              onClick={async () => {
                if (!files[0]) return;
                await beginJob(); setError('');
                try {
                  const found = await detectChapterBookmarks(new Uint8Array(await files[0].arrayBuffer()));
                  if (found.length) { setBmEntries(found); setStatus(`Auto-detected ${found.length} chapter heading(s) — check the pages, then Run.`); }
                  else setStatus('No chapter headings found in the page text — add bookmarks manually or paste a table of contents.');
                } catch (e) { setError((e as Error).message); } finally { endJob(); }
              }}>
              Auto-detect chapters
            </button>
            <button type="button" className="btn-secondary min-h-[44px]" disabled={!bmEntries.length}
              onClick={() => downloadBytes(new TextEncoder().encode(bookmarksToText(bmEntries)), `${stripExt(files[0].name)}_bookmarks.txt`, 'text/plain')}>
              Download bookmark list (.txt)
            </button>
            <button type="button" className="btn-secondary min-h-[44px] !text-red-600" disabled={!bmEntries.length}
              onClick={() => setBmEntries([])}>
              Remove all
            </button>
          </div>
          <div className="space-y-2">
            <label className="block space-y-1">
              <span className="font-medium">Paste a table of contents (one per line — indent for sub-chapters, end with the page number)</span>
              <textarea
                value={bmPaste}
                onChange={(e) => setBmPaste(e.target.value)}
                rows={5}
                placeholder={'Chapter 1 Introduction | 1\n  Getting started | 3\nChapter 2 Methods | 9'}
                className="input-field w-full font-mono"
              />
            </label>
            <button type="button" className="btn-secondary min-h-[44px]" disabled={!bmPaste.trim()}
              onClick={() => {
                const parsed = parseBookmarkText(bmPaste, bmPageCount || 1);
                if (parsed.length) { setBmEntries(parsed); setStatus(`Imported ${parsed.length} bookmark(s) from the pasted contents — check, then Run.`); }
                else setError('Could not read any bookmarks from that text.');
              }}>
              Import pasted contents
            </button>
          </div>
        </div>
      )}

      {slug === 'split-pdf-by-text' && (
        <label className="block max-w-md text-xs space-y-1">
          <span className="font-medium">Start new PDF whenever page contains phrase</span>
          <input value={phrase} onChange={(e) => setPhrase(e.target.value)} className="input-field" />
        </label>
      )}

      {slug === 'multiple-pages-per-sheet' && (
        <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <label className="flex items-center gap-2"><input type="checkbox" checked={bookletMode} onChange={(e) => setBookletMode(e.target.checked)} /> <span className="font-medium">Booklet imposition — reorder pages so printed sheets fold into a booklet (n,1,2,n−1…)</span></label>
          {!bookletMode && (
            <select value={nup} onChange={(e) => setNup(Number(e.target.value) as typeof nup)} className="input-field max-w-xs">
              {[2, 4, 6, 9, 16].map((n) => <option key={n} value={n}>{n} pages per sheet</option>)}
            </select>
          )}
          {bookletMode && <p className="text-neutral-500">Print double-sided, flip on the short edge, then fold the stack in half — pages come out in reading order.</p>}
        </div>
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
        <button type="button" disabled={!files.length || busy || (preciseSingle && exactTarget.kind === 'invalid')} onClick={run} className="btn-primary">
          {busy ? `Processing (${progress}%)...` : `Run ${tool.name}`}
        </button>
        {status && <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{status}</span>}
        {dl && (
          <button type="button" className="btn-primary" onClick={() => {
            if (dl.mergeToken === undefined) downloadBlob(dl.blob, dl.name);
            else mergeOutput.publish(dl.mergeToken, () => downloadBlobWithRevocation(dl.blob, dl.name));
          }}>
            Download {dl.name}
          </button>
        )}
        {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
      </div>

      {compressNote && (slug === 'compress-pdf' || slug.startsWith('compress-pdf-to-')) && (
        <p className="text-xs text-neutral-600 dark:text-neutral-400">{compressNote}</p>
      )}

      {busy && <LoadingState status={status || 'Processing…'} progress={progress} variant="document" />}

      {fullAnalysis && (
        <div className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
            <div><div className="text-neutral-500">PDF version</div><div className="text-lg font-bold font-mono">{fullAnalysis.version}</div></div>
            <div><div className="text-neutral-500">Pages</div><div className="text-lg font-bold">{fullAnalysis.pageCount}</div></div>
            <div><div className="text-neutral-500">Total size</div><div className="text-lg font-bold">{formatBytes(fullAnalysis.totalBytes)}</div></div>
            <div><div className="text-neutral-500">Words (all pages)</div><div className="text-lg font-bold">{fullAnalysis.totalWords.toLocaleString()}</div></div>
            <div><div className="text-neutral-500">Title / Author</div><div className="font-semibold">{fullAnalysis.metadata.title || '—'} {fullAnalysis.metadata.author ? `· ${fullAnalysis.metadata.author}` : ''}</div></div>
            <div><div className="text-neutral-500">Producer</div><div className="font-semibold">{fullAnalysis.metadata.producer || '—'}</div></div>
            <div><div className="text-neutral-500">Created</div><div className="font-semibold">{fullAnalysis.metadata.creationDate ? new Date(fullAnalysis.metadata.creationDate).toLocaleDateString() : '—'}</div></div>
            <div><div className="text-neutral-500">Images / Fonts / Annots</div><div className="font-semibold">{fullAnalysis.imageObjects} / {fullAnalysis.fontObjects} / {fullAnalysis.annotations}</div></div>
          </div>
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
            <div className="font-bold uppercase tracking-wide text-[11px] mb-2">Page dimensions &amp; words</div>
            <div className="max-h-48 overflow-auto">
              <table className="w-full text-left font-mono">
                <thead><tr className="text-neutral-500"><th className="pr-2">Page</th><th className="pr-2">Points</th><th className="pr-2">Inches</th><th className="pr-2">Millimetres</th><th>Words</th></tr></thead>
                <tbody>
                  {fullAnalysis.pages.map((pg) => (
                    <tr key={pg.index} className="border-t border-neutral-100 dark:border-neutral-900">
                      <td className="pr-2 py-1">{pg.index}{pg.rotation ? ` ↻${pg.rotation}°` : ''}</td>
                      <td className="pr-2 py-1">{pg.widthPt} × {pg.heightPt} pt</td>
                      <td className="pr-2 py-1">{pg.widthIn} × {pg.heightIn} in</td>
                      <td className="pr-2 py-1">{pg.widthMm} × {pg.heightMm} mm</td>
                      <td className="py-1">{pg.words}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
              <div className="font-bold uppercase tracking-wide text-[11px] mb-2">Fonts ({fullAnalysis.fonts.length})</div>
              {fullAnalysis.fonts.length ? (
                <ul className="space-y-1">
                  {fullAnalysis.fonts.map((f, i) => (
                    <li key={i}><span className="font-semibold font-mono">{f.name}</span> <span className="text-neutral-500">· {f.subtype} · {f.embedded ? 'embedded ✓' : 'not embedded'}</span> <span className="text-neutral-500">· p.{f.pages.length ? f.pages.join(', ') : 'unused'}</span></li>
                  ))}
                </ul>
              ) : <p className="text-neutral-500">No fonts — image-only pages.</p>}
            </div>
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
              <div className="font-bold uppercase tracking-wide text-[11px] mb-2">Attachments ({fullAnalysis.attachments.length}) · Colour spaces · Bookmarks ({fullAnalysis.outline.length})</div>
              {fullAnalysis.attachments.length ? (
                <ul className="space-y-1 mb-2">{fullAnalysis.attachments.map((a, i) => <li key={i} className="font-mono">{a.name} ({formatBytes(a.size)})</li>)}</ul>
              ) : <p className="text-neutral-500 mb-2">No embedded attachments.</p>}
              <p>{fullAnalysis.colorSpaces.length ? fullAnalysis.colorSpaces.map((c) => `${c.name} ×${c.count}`).join(' · ') : 'No explicit colour-space operators found.'}</p>
              {fullAnalysis.outline.length > 0 && (
                <ul className="space-y-1 mt-2">{fullAnalysis.outline.map((b, i) => <li key={i} className="font-mono">p.{b.page} — {b.title}</li>)}</ul>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
            <div className="font-bold uppercase tracking-wide text-[11px] mb-2">Size breakdown</div>
            {(() => {
              const b = fullAnalysis.sizeBreakdown;
              const rows: Array<[string, number]> = [['Images', b.images], ['Fonts', b.fonts], ['Page content', b.contentStreams], ['Other streams', b.otherStreams], ['Structure / overhead', b.overhead]];
              const max = Math.max(1, ...rows.map((r) => r[1]));
              return (
                <div className="space-y-1.5">
                  {rows.map(([label, v]) => (
                    <div key={label} className="flex items-center gap-2">
                      <span className="w-36 shrink-0 text-neutral-500">{label}</span>
                      <div className="h-3 flex-1 rounded bg-neutral-100 dark:bg-neutral-900 overflow-hidden"><div className="h-full bg-blue-500" style={{ width: `${Math.max(1, (v / max) * 100)}%` }} /></div>
                      <span className="w-20 text-right font-mono">{formatBytes(v)}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
          {analysis && <div className="rounded-lg bg-neutral-100 dark:bg-neutral-900 p-3">{analysis.recommendation}</div>}
        </div>
      )}
    </div>
  );
}
