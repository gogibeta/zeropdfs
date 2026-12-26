import { PDF_SECURITY_ALIAS } from '../lib/slugAliases';
import React, { useEffect, useState } from 'react';
import { PDFDocument, PDFName, PDFRef } from 'pdf-lib';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import { scanPiiAndRedact, privacyScanPdf, loadPdfJs, renderPageToCanvas } from '../lib/pdfEngine';
import { decryptPdfLossless, probePdfEncryption, inspectPdfEncryption, preloadQpdfEngine, truncatePdfPassword, lockPdf, QpdfEngineLoadError, WrongPdfPasswordError, PdfPasswordRequiredError, type PdfEncryptionProbe } from '../lib/qpdfDecrypt';
import { inspectPdfSignatures, encryptPdfWithPassword, recognizePdfDocument, verifiedCopyEligibility, createVerifiedDisplayCopy, isPdfEncrypted, type PdfSignatureReport, type PdfEncryptOptions, type DocumentRecognition } from '../lib/pdfCryptoSign';
import { shaHex, md5Hex } from '../lib/cryptoEngine';
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';
import LoadingState, { useBusyJob } from '../components/LoadingState';

export default function SecurityPrivacyTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_SECURITY_ALIAS[tool.slug] || tool.slug;

  const [files, setFiles] = useState<File[]>([]);
  const { busy, begin: beginJob, end: endJob } = useBusyJob();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  // Last produced file: rendered as a real Download button (a user gesture).
  // Auto-download from inside an async job is unreliable, so the button is
  // the primary path; the global DownloadBar is the fallback.
  const [dl, setDl] = useState<{ blob: Blob; name: string } | null>(null);
  const saveBlob = (blob: Blob, name: string) => { setDl({ blob, name }); downloadBlob(blob, name); };
  const saveBytes = (bytes: Uint8Array, name: string, mime?: string) => {
    setDl({ blob: new Blob([bytes], { type: mime || 'application/pdf' }), name });
    downloadBytes(bytes, name, mime);
  };

  const [password, setPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  // Restriction flags (pdf-restrict): the file opens without a prompt when
  // the open password is empty, but viewers must honour these flags.
  const [perm, setPerm] = useState<Required<PdfEncryptOptions>>({
    allowPrinting: true, allowModifying: false, allowCopying: false,
    allowAnnotating: false, allowFillingForms: true, allowExtraction: false,
    allowAssembly: false, allowHighQualityPrint: true,
  });
  const isRestrict = tool.slug === 'pdf-restrict';
  const [hashes, setHashes] = useState<{ sha256: string; sha1: string; md5: string } | null>(null);
  const [piiResults, setPiiResults] = useState<Array<{ page: number; type: string; value: string }>>([]);
  const [privacyReport, setPrivacyReport] = useState<Awaited<ReturnType<typeof privacyScanPdf>> | null>(null);
  const [sigReport, setSigReport] = useState<PdfSignatureReport | null>(null);
  const [meta, setMeta] = useState({ title: '', author: '', subject: '', keywords: '', creator: '', producer: '' });
  // Batch 100 (pdf-remove-metadata, fields-first): what the file actually
  // carries is shown BEFORE anything is removed — Producer, both dates,
  // the XMP stream and custom Info keys included — and each field can be
  // removed on its own. removeFlags keys: the six text fields + dates/xmp/custom.
  const [metaInfo, setMetaInfo] = useState<{ creation: string; modification: string; xmp: boolean; custom: string[] } | null>(null);
  const [metaRemove, setMetaRemove] = useState<Record<string, boolean>>({});
  // Batch 51 (SignValid parts 2-4): password unlock, document recognition,
  // verified display copy. The password is only ever used to open THIS file
  // in this tab (pdf.js) — it is never stored or uploaded.
  const [isEncryptedFile, setIsEncryptedFile] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [docRec, setDocRec] = useState<DocumentRecognition | null>(null);
  const [copyBusy, setCopyBusy] = useState(false);
  // Batch 63 (pdfstudio qpdf WASM): probe the file on select so the UI
  // auto-unblocks restrictions-only PDFs without asking for a password,
  // and only shows the password field when a real open password exists.
  const [probe, setProbe] = useState<PdfEncryptionProbe | null>(null);
  const [probing, setProbing] = useState(false);
  // User flow (2026-12-12): upload → automatic removal is attempted
  // immediately; only when that fails do we ask for the password.
  const [autoState, setAutoState] = useState<'idle' | 'working' | 'done' | 'needs-password' | 'failed'>('idle');
  const [copyMsg, setCopyMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  // Batch 95 (PDF unlock vs Jellykit): per-file results for batch unlock —
  // every selected PDF is auto-unlocked; only open-password files wait for
  // the password field, and the same password is tried on each of them.
  const [batchResults, setBatchResults] = useState<Array<{ name: string; state: 'done' | 'needs-password' | 'failed'; detail: string; blob?: Blob; outName?: string }>>([]);

  const isUnlockSlug = slug === 'remove-password' || slug === 'unlock-pdf';
  // Preload the qpdf wasm while the user picks a file, so unlocking starts
  // instantly instead of waiting on the engine download.
  useEffect(() => {
    if (isUnlockSlug || slug === 'encrypt-pdf' || slug === 'pdf-restrict') {
      const t = window.setTimeout(() => preloadQpdfEngine(), 300);
      return () => window.clearTimeout(t);
    }
  }, [slug]);

  const describeEncryption = (info: any): string => {
    const enc = info?.encryption;
    if (!enc) return '';
    const method = enc.method === 'AESv3' ? 'AES-256' : enc.method === 'AESv2' ? 'AES-128' : enc.method === 'RC4' ? `RC4-${enc.bits}` : `${enc.method || 'Encrypted'} ${enc.bits || ''}-bit`;
    const perms = enc.permissions || {};
    const blocked = ['print', 'modify', 'extract', 'annotate'].filter((k) => perms[k] === false);
    const pages = info.pageCount ? ` · ${info.pageCount} page${info.pageCount === 1 ? '' : 's'}` : '';
    const matched = enc.ownerPasswordMatched && !enc.userPasswordMatched ? ' · owner password matched' : '';
    return `${method}${pages}${blocked.length ? ` · blocked: ${blocked.join(', ')}` : ''}${matched}`;
  };

  const deliverUnlocked = async (done: Array<{ blob: Blob; outName: string }>) => {
    if (done.length === 1) {
      const bytes = new Uint8Array(await done[0].blob.arrayBuffer());
      saveBytes(bytes, done[0].outName);
    } else if (done.length > 1) {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      for (const d of done) zip.file(d.outName, d.blob);
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      saveBlob(zipBlob, 'unlocked-pdfs.zip');
    }
  };

  const runRecognition = async (bytes: Uint8Array, rep: PdfSignatureReport, pw?: string) => {
    let text = '';
    try {
      const pdf = await loadPdfJs(bytes, pw);
      const pages = Math.min(pdf.numPages, 3);
      const parts: string[] = [];
      for (let i = 1; i <= pages; i++) {
        const page = await pdf.getPage(i);
        const tc: any = await page.getTextContent();
        parts.push((tc.items || []).map((it: any) => it.str || '').join(' '));
      }
      try { pdf.destroy?.(); } catch {}
      text = parts.join(' ').slice(0, 4000);
    } catch { /* text is only a disambiguator — recognition still runs on the signature */ }
    setDocRec(recognizePdfDocument(bytes, rep, text));
  };

  const unlockWithPassword = async () => {
    if (!files[0] || !password) return;
    setError('');
    try {
      const bytes = new Uint8Array(await files[0].arrayBuffer());
      await loadPdfJs(bytes, password); // throws on a wrong password
      setUnlocked(true);
      setStatus('Password accepted — preview unlocked.');
      if (sigReport) await runRecognition(bytes, sigReport, password);
    } catch {
      setError('That password didn’t open the file.');
    }
  };

  const downloadVerifiedCopy = async () => {
    if (!files[0] || !sigReport) return;
    setCopyBusy(true);
    setCopyMsg('');
    setError('');
    try {
      const bytes = new Uint8Array(await files[0].arrayBuffer());
      // Batch 90: password-protected signed PDFs (e-Aadhaar/e-PAN/ITR-V)
      // decrypt losslessly with the password entered above, then stamp.
      const copy = await createVerifiedDisplayCopy(bytes, sigReport, password || undefined);
      saveBytes(copy.bytes, `${stripExt(files[0].name)}_verified_copy.pdf`);
      setCopyMsg(`Verified display copy downloaded (${copy.pages} page${copy.pages === 1 ? '' : 's'}${copy.wasEncrypted ? ', password removed losslessly for the copy' : ''}). The green tick is now part of the page — visible in any viewer and on paper. Keep the original PDF: it is the signed record.`);
    } catch (e) {
      setError((e as Error).message || 'Could not make a verified copy.');
    } finally {
      setCopyBusy(false);
    }
  };

  const onFiles = async (selected: File[]) => {
    setFiles(selected);
    setHashes(null);
    setPiiResults([]);
    setPrivacyReport(null);
    setSigReport(null);
    setStatus('');
    setError('');
    setIsEncryptedFile(false);
    setUnlocked(false);
    setDocRec(null);
    setCopyMsg('');
    setProbe(null);
    setAutoState('idle');
    setBatchResults([]);
    if (selected[0] && (slug === 'remove-password' || slug === 'unlock-pdf')) {
      // Automatic removal first, for EVERY selected PDF: restrictions-only
      // and unencrypted files are unlocked and saved right away, no clicks,
      // no password field. Only a real open password stops a file — those
      // wait in the list below and one entered password is tried on each.
      setProbing(true);
      setAutoState('working');
      const results: typeof batchResults = [];
      try {
        for (const file of selected) {
          try {
            const bytes = new Uint8Array(await file.arrayBuffer());
            const p = await probePdfEncryption(bytes);
            if (selected.length === 1) setProbe(p);
            if (p.requiresPassword) {
              const d = p.dictInfo;
              results.push({ name: file.name, state: 'needs-password', detail: d
                ? `${d.method}${d.revision ? ` (security revision ${d.revision})` : ''} open password${d.blocked.length ? ` · blocked: ${d.blocked.join(', ')}` : ''} — enter the password below.`
                : 'Protected by an open password — enter it below.' });
            } else {
              const saved = p.encrypted
                ? await decryptPdfLossless(bytes)
                : await (async () => {
                    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
                    return doc.save({ useObjectStreams: true });
                  })();
              const verified = !isPdfEncrypted(saved);
              const info = describeEncryption(p.info);
              results.push({
                name: file.name, state: 'done',
                detail: p.encrypted
                  ? `Password removed automatically${info ? ` (${info})` : ''} — ${formatBytes(bytes.byteLength)} → ${formatBytes(saved.byteLength)}${verified ? ', verified unencrypted' : ''}. Original quality, text and vectors kept.`
                  : `No password on this PDF — saved a clean copy (${formatBytes(saved.byteLength)}).`,
                blob: new Blob([saved as BlobPart], { type: 'application/pdf' }),
                outName: `${stripExt(file.name)}_unlocked.pdf`,
              });
            }
          } catch (e) {
            results.push({ name: file.name, state: 'failed', detail: (e as Error).message || 'Automatic removal failed for this file.' });
          }
          setBatchResults([...results]);
        }
        const done = results.filter((r) => r.state === 'done' && r.blob && r.outName)
          .map((r) => ({ blob: r.blob as Blob, outName: r.outName as string }));
        if (done.length) await deliverUnlocked(done);
        const waiting = results.filter((r) => r.state === 'needs-password').length;
        const failed = results.filter((r) => r.state === 'failed').length;
        if (waiting) {
          setAutoState('needs-password');
          setStatus(done.length
            ? `${done.length} unlocked automatically. ${waiting} still need${waiting === 1 ? 's' : ''} a password below.`
            : 'Automatic removal failed — this PDF is protected by an open password. Enter it below.');
        } else if (failed && !done.length) {
          setAutoState('failed');
        } else {
          setAutoState('done');
          setStatus(selected.length === 1
            ? results[0].detail
            : `${done.length} of ${selected.length} PDFs unlocked automatically${done.length > 1 ? ' — saved as unlocked-pdfs.zip' : ''}. Original quality, text layer and vectors kept exactly.`);
        }
      } catch {
        setProbe(null);
        setAutoState('failed');
      } finally {
        setProbing(false);
      }
    }
    if (selected[0] && slug === 'pdf-signature-checker') {
      try {
        const bytes = new Uint8Array(await selected[0].arrayBuffer());
        setIsEncryptedFile(isPdfEncrypted(bytes));
        // Signature inspection runs on the file AS STORED: a PDF that was
        // encrypted first and signed afterwards (how UIDAI/e-Aadhaar and
        // most issuers produce password-protected signed PDFs) verifies
        // directly — the password is not needed for the signature itself,
        // only for the preview and the text layer.
        const rep = inspectPdfSignatures(bytes);
        setSigReport(rep);
        setStatus(rep.summary);
        await runRecognition(bytes, rep);
      } catch (e) {
        setError((e as Error).message || 'Could not inspect PDF signatures.');
      }
    } else if (slug === 'edit-pdf-metadata' && selected[0]) {
      try {
        // updateMetadata:false — otherwise pdf-lib stamps its own Producer/
        // Creator/dates over the file's real values before we can show them.
        const doc = await PDFDocument.load(new Uint8Array(await selected[0].arrayBuffer()), { ignoreEncryption: true, updateMetadata: false });
        setMeta({
          title: doc.getTitle() || '',
          author: doc.getAuthor() || '',
          subject: doc.getSubject() || '',
          keywords: doc.getKeywords() || '',
          creator: doc.getCreator() || '',
          producer: doc.getProducer() || '',
        });
        const standard = ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer', 'CreationDate', 'ModDate', 'Trapped'];
        const infoRef = doc.context.trailerInfo.Info;
        const infoDict: any = infoRef ? doc.context.lookup(infoRef) : null;
        const custom = infoDict?.keys ? infoDict.keys().map((k: any) => k.decodeText()).filter((k: string) => !standard.includes(k)) : [];
        const fmt = (d?: Date) => (d ? d.toLocaleString() : '');
        setMetaInfo({
          creation: fmt(doc.getCreationDate()),
          modification: fmt(doc.getModificationDate()),
          xmp: !!doc.catalog.get(PDFName.of('Metadata')),
          custom,
        });
        setMetaRemove({});
      } catch { setMetaInfo(null); }
    }
  };

  const run = async () => {
    if (!files[0]) return;
    await beginJob();
    setError('');
    setStatus('');
    try {
      const f0 = files[0];
      const base = stripExt(f0.name);
      const bytes0 = new Uint8Array(await f0.arrayBuffer());

      if (slug === 'pdf-signature-checker') {
        const rep = inspectPdfSignatures(bytes0);
        setSigReport(rep);
        setStatus(rep.summary);
        setIsEncryptedFile(isPdfEncrypted(bytes0));
        await runRecognition(bytes0, rep, unlocked ? password : undefined);
      } else if (slug === 'fingerprint-pdf') {
        const [sha256, sha1] = await Promise.all([shaHex('SHA-256', bytes0), shaHex('SHA-1', bytes0)]);
        const md5 = md5Hex(bytes0);
        setHashes({ sha256, sha1, md5 });
        setStatus('Cryptographic fingerprints computed locally.');
      } else if (slug === 'auto-redact-pii') {
        // P0 safety hotfix: disable automated redacted-PDF export until occurrence-level validation ships.
        setPiiResults([]);
        setDl(null);
        setStatus('');
        const res = await scanPiiAndRedact(bytes0, false);
        setPiiResults(res.findings);
        setError(
          res.findings.length > 0
            ? `Automated redacted-PDF export is temporarily disabled for safety (found ${res.findings.length} text-layer pattern match(es); no PDF exported). Please use manual Redact PDF (/redact-pdf/) to verify and redact every match. Pattern scanning does not detect scanned images or all PII.`
            : 'Automated redacted-PDF export is temporarily disabled for safety (no PDF exported; 0 text-layer matches found for basic Aadhaar, PAN, card, email, or phone patterns). Use manual Redact PDF (/redact-pdf/) to inspect and redact sensitive content.'
        );
      } else if (slug === 'privacy-scanner' || slug === 'redaction-checker') {
        const rep = await privacyScanPdf(bytes0);
        setPrivacyReport(rep);
        if (slug === 'privacy-scanner') {
          const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
          doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]); doc.setCreator(''); doc.setProducer('');
          const clean = await doc.save({ useObjectStreams: true });
          saveBytes(clean, `${base}_privacy_cleaned.pdf`);
          setStatus(`Found ${rep.risks.length} item(s) and downloaded metadata-stripped copy.`);
        } else {
          setStatus(`Checked PDF: ${rep.eofCount} revision marker(s) found.`);
        }
      } else if (slug === 'edit-pdf-metadata') {
        // updateMetadata:false so removed Producer/Creator/dates are not
        // silently re-stamped by pdf-lib on load.
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true, updateMetadata: false });
        const infoRef = doc.context.trailerInfo.Info;
        const infoDict: any = infoRef ? doc.context.lookup(infoRef) : null;
        const removed: string[] = [];
        const applyField = (flag: string, key: string, value: string, setter: (v: string) => void) => {
          if (metaRemove[flag] || !value.trim()) {
            if (infoDict?.delete) infoDict.delete(PDFName.of(key));
            if (metaRemove[flag]) removed.push(key);
          } else setter(value.trim());
        };
        applyField('title', 'Title', meta.title, (v) => doc.setTitle(v));
        applyField('author', 'Author', meta.author, (v) => doc.setAuthor(v));
        applyField('subject', 'Subject', meta.subject, (v) => doc.setSubject(v));
        if (metaRemove.keywords || !meta.keywords.trim()) {
          if (infoDict?.delete) infoDict.delete(PDFName.of('Keywords'));
          if (metaRemove.keywords) removed.push('Keywords');
        } else doc.setKeywords(meta.keywords.split(',').map((x) => x.trim()).filter(Boolean));
        applyField('creator', 'Creator', meta.creator, (v) => doc.setCreator(v));
        applyField('producer', 'Producer', meta.producer, (v) => doc.setProducer(v));
        if (metaRemove.dates && infoDict?.delete) {
          infoDict.delete(PDFName.of('CreationDate'));
          infoDict.delete(PDFName.of('ModDate'));
          removed.push('Creation/Modification dates');
        }
        if (metaRemove.custom && infoDict?.keys) {
          const standard = ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer', 'CreationDate', 'ModDate', 'Trapped'];
          for (const k of infoDict.keys()) {
            if (!standard.includes(k.decodeText())) { infoDict.delete(k); removed.push(`custom /${k.decodeText()}`); }
          }
        }
        if (metaRemove.xmp) {
          const xmpRef = doc.catalog.get(PDFName.of('Metadata'));
          doc.catalog.delete(PDFName.of('Metadata'));
          // Delete the stream object too — an unreferenced XMP stream would
          // otherwise still be written into the file bytes.
          if (xmpRef instanceof PDFRef) doc.context.delete(xmpRef);
          removed.push('XMP metadata stream');
        }
        const out = await doc.save({ useObjectStreams: true });
        saveBytes(out, `${base}_metadata.pdf`);
        setStatus(removed.length
          ? `Removed ${removed.join(', ')} — saved ${base}_metadata.pdf (${formatBytes(out.byteLength)}). Page content untouched.`
          : `Updated metadata (${formatBytes(out.byteLength)}). Page content untouched.`);
      } else if (slug === 'remove-password' || slug === 'unlock-pdf') {
        // Lossless unlock: QPDF decrypts the file structure itself, so the
        // output keeps the original quality, text layer, vectors and
        // images exactly. The entered password is tried on every file
        // still waiting (batch unlock); the owner password works too.
        const waiting = files.filter((f) => {
          const r = batchResults.find((x) => x.name === f.name);
          return !r || r.state !== 'done';
        });
        const targets = waiting.length ? waiting : files;
        if (!password && targets.some((f) => batchResults.find((x) => x.name === f.name)?.state === 'needs-password')) {
          throw new PdfPasswordRequiredError();
        }
        const results = [...batchResults];
        const newlyDone: Array<{ blob: Blob; outName: string }> = [];
        let lastError: Error | null = null;
        for (const file of targets) {
          const bytes = new Uint8Array(await file.arrayBuffer());
          const idx = results.findIndex((x) => x.name === file.name);
          try {
            let saved: Uint8Array;
            let infoText = '';
            if (!isPdfEncrypted(bytes)) {
              const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
              saved = await doc.save({ useObjectStreams: true });
            } else {
              const info = password ? await inspectPdfEncryption(bytes, password) : null;
              infoText = describeEncryption(info);
              saved = await decryptPdfLossless(bytes, password || undefined);
            }
            const verified = !isPdfEncrypted(saved);
            const entry = {
              name: file.name, state: 'done' as const,
              detail: `Unlocked losslessly${infoText ? ` (${infoText})` : ''} — ${formatBytes(bytes.byteLength)} → ${formatBytes(saved.byteLength)}${verified ? ', verified unencrypted' : ''}. Original quality, text and vectors kept.`,
              blob: new Blob([saved as BlobPart], { type: 'application/pdf' }),
              outName: `${stripExt(file.name)}_unlocked.pdf`,
            };
            if (idx >= 0) results[idx] = entry; else results.push(entry);
            newlyDone.push({ blob: entry.blob, outName: entry.outName });
          } catch (e) {
            // Engine could not load (offline first visit): fall back to a
            // high-quality render with the password rather than failing,
            // and say plainly the text layer is not kept on this path.
            if (e instanceof QpdfEngineLoadError && password) {
              try {
                const pdf = await loadPdfJs(bytes, password);
                const out = await PDFDocument.create();
                for (let i = 1; i <= pdf.numPages; i++) {
                  const page = await pdf.getPage(i);
                  const vp = page.getViewport({ scale: 1 });
                  const canvas = await renderPageToCanvas(pdf, i, 3);
                  const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]), (c) => c.charCodeAt(0));
                  const img = await out.embedJpg(jpg);
                  const pg = out.addPage([vp.width, vp.height]);
                  pg.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
                }
                const saved = await out.save({ useObjectStreams: true });
                const entry = {
                  name: file.name, state: 'done' as const,
                  detail: `Unlocked by re-rendering ${pdf.numPages} page(s) at high quality (${formatBytes(saved.byteLength)}) — the lossless engine could not load, so the text layer is not kept. Retry on a better connection for a lossless unlock.`,
                  blob: new Blob([saved as BlobPart], { type: 'application/pdf' }),
                  outName: `${stripExt(file.name)}_unlocked.pdf`,
                };
                if (idx >= 0) results[idx] = entry; else results.push(entry);
                newlyDone.push({ blob: entry.blob, outName: entry.outName });
                setBatchResults([...results]);
                continue;
              } catch { /* fall through to the original error */ }
            }
            lastError = e as Error;
            const entry = {
              name: file.name,
              state: (e instanceof WrongPdfPasswordError || e instanceof PdfPasswordRequiredError ? 'needs-password' : 'failed') as 'needs-password' | 'failed',
              detail: (e as Error).message || 'Could not unlock this file.',
            };
            if (idx >= 0) results[idx] = entry; else results.push(entry);
          }
          setBatchResults([...results]);
        }
        if (newlyDone.length) await deliverUnlocked(newlyDone);
        const stillWaiting = results.filter((r) => r.state === 'needs-password').length;
        if (newlyDone.length) {
          setAutoState(stillWaiting ? 'needs-password' : 'done');
          setStatus(targets.length === 1 && newlyDone.length === 1
            ? results.find((r) => r.name === targets[0].name)?.detail || 'Unlocked.'
            : `${newlyDone.length} unlocked${newlyDone.length > 1 ? ' — saved as unlocked-pdfs.zip' : ''}${stillWaiting ? `; ${stillWaiting} still need a different password` : ''}.`);
        } else if (lastError) {
          throw lastError;
        }
      } else if (slug === 'encrypt-pdf' || slug === 'pdf-restrict') {
        if (!isRestrict && (!password || password.length < 4)) throw new Error('Enter a password (at least 4 characters).');
        let protectedBytes: Uint8Array;
        try {
          // qpdf AES-256 (R6) via pdfstudio WASM — the modern standard
          // every reader honours, permissions included.
          protectedBytes = await lockPdf(bytes0, {
            userPassword: password,
            ownerPassword: ownerPassword || undefined,
            allowPrinting: perm.allowPrinting,
            allowModifying: perm.allowModifying,
            allowCopying: perm.allowCopying,
            allowAnnotating: perm.allowAnnotating,
          });
        } catch (e) {
          if (!(e instanceof QpdfEngineLoadError)) throw e;
          protectedBytes = await encryptPdfWithPassword(bytes0, password, ownerPassword || undefined, perm);
        }
        saveBytes(protectedBytes, isRestrict ? `${base}_restricted.pdf` : `${base}_protected.pdf`, 'application/pdf');
        setStatus(isRestrict
          ? `Restrictions applied (${formatBytes(protectedBytes.byteLength)}) — printing ${perm.allowPrinting ? 'allowed' : 'blocked'}, copying ${perm.allowCopying ? 'allowed' : 'blocked'}, editing ${perm.allowModifying ? 'allowed' : 'blocked'}${password ? '; opens with a password prompt' : '; opens without a prompt (restrictions only)'}.`
          : `Password-protected PDF saved (${formatBytes(protectedBytes.byteLength)}) — opens with a native password prompt in Chrome, Adobe Acrobat, and Preview.`);
      }
    } catch (e) {
      setError((e as Error).message || 'Operation failed.');
    } finally {
      endJob();
    }
  };

  return (
    <div className="space-y-5">
      <DropZone files={files} onFiles={onFiles} multiple={isUnlockSlug} accept=".pdf,application/pdf" label={isUnlockSlug ? 'Drop PDF files here or click to browse — batch unlock supported' : 'Drop a PDF file here or click to browse'} />
      {slug === 'pdf-signature-checker' && (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Adobe says “Validity Unknown” on your e-Aadhaar, ITR-V or e-District certificate?{' '}
          <a href="/guides/" className="font-medium text-indigo-500 hover:underline">Read the signature guides by document</a>
          {' '}— who signed it, what password opens it, and how to prove it is genuine.
        </p>
      )}
      {/* File bar (ZeroPDFs: name/size + Change file, above the workspace). */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {files.map((f, i) => (
              <span key={`${f.name}-${i}`} className="truncate font-semibold">{f.name} <span className="font-mono font-normal text-neutral-500">({formatBytes(f.size)})</span></span>
            ))}
          </div>
          <button type="button" onClick={() => onFiles([])} className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400">✕ Change file</button>
        </div>
      )}

      {/* Live preview (batch 14): see the PDF before encrypting / unlocking / checking it. */}
      {files[0] && <PdfPreview file={files[0]} title="Live preview" password={slug === 'pdf-signature-checker' && unlocked ? password : undefined} />}

      {/* Batch 51: password-protected signed PDFs (e-Aadhaar, ITR-V, e-PAN).
          Inspection already ran on the file as stored; the password only
          unlocks the preview and the document recognition below. */}
      {slug === 'pdf-signature-checker' && files[0] && isEncryptedFile && !unlocked && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30 p-4 text-xs space-y-3">
          <div className="font-bold text-sm">This PDF is password-protected</div>
          <p className="text-neutral-700 dark:text-neutral-300">
            The signature check above already ran on the file as stored — a PDF that was encrypted first and signed
            afterwards (how most issuers produce these files) verifies without the password. Enter the password to
            unlock the preview, the document recognition, and the verified display copy download.
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <label className="block flex-1 min-w-52 space-y-1">
              <span className="font-medium">PDF password</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') unlockWithPassword(); }} className="input-field" placeholder="Enter password..." />
            </label>
            <button type="button" onClick={unlockWithPassword} disabled={!password || busy} className="btn-primary">Unlock &amp; validate</button>
          </div>
          <p className="text-neutral-500 dark:text-neutral-400">
            Common ones: e-Aadhaar — first 4 letters of your name in CAPITALS + birth year. e-PAN — your date of
            birth as DDMMYYYY. ITR-V — your PAN in small letters + date of birth (abcde1234f07031992). The password
            stays in this tab and is never stored or uploaded.
          </p>
        </div>
      )}
      {slug === 'pdf-signature-checker' && files[0] && isEncryptedFile && unlocked && (
        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Password accepted — preview unlocked.</p>
      )}

      {(slug === 'remove-password' || slug === 'unlock-pdf') && files[0] && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
            {autoState === 'working' || probing
              ? 'Trying automatic password removal…'
              : autoState === 'done'
                ? 'Done — the unlocked PDF is ready below. Upload more files to remove their passwords automatically too.'
                : autoState === 'needs-password'
                  ? 'Automatic removal failed — protected by an open password. Enter the password below; it is tried on every waiting file. The owner password works too.'
                  : autoState === 'failed'
                    ? 'Automatic removal failed — enter the PDF password below (if it has one) and run to try again.'
                    : 'Upload PDFs and their passwords are removed automatically. If automatic removal fails, you will be asked for the password.'}
          </div>
          {batchResults.length > 0 && (
            <ul className="space-y-2">
              {batchResults.map((r) => (
                <li key={r.name} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
                  <span className="min-w-0">
                    <span className="font-semibold">{r.name}</span>{' '}
                    <span className={r.state === 'done' ? 'text-emerald-600 dark:text-emerald-400' : r.state === 'needs-password' ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}>
                      {r.state === 'done' ? 'Unlocked' : r.state === 'needs-password' ? 'Needs password' : 'Failed'}
                    </span>
                    <span className="block text-neutral-500 dark:text-neutral-400">{r.detail}</span>
                  </span>
                  {r.state === 'done' && r.blob && r.outName && (
                    <button type="button" onClick={() => downloadBlob(r.blob as Blob, r.outName as string)} className="btn-secondary shrink-0" aria-label={`Download unlocked ${r.name}`}>
                      Download
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {['encrypt-pdf', 'pdf-restrict', 'remove-password', 'unlock-pdf'].includes(slug) && (
        <div className="space-y-3">
          {((slug === 'encrypt-pdf' || slug === 'pdf-restrict') || autoState === 'needs-password' || autoState === 'failed') && (
          <div className="max-w-md space-y-1 text-xs">
            <label htmlFor="security-pdf-password" className="block font-medium">{(slug === 'encrypt-pdf' || slug === 'pdf-restrict') ? (isRestrict ? 'Open password (optional — leave empty for restrictions only)' : 'Set PDF Open Password') : 'Existing PDF Password'}</label>
            <div className="flex items-center gap-2">
              <input id="security-pdf-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && isUnlockSlug) run(); }} className="input-field min-h-11 min-w-0 flex-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300" placeholder="Enter password..." autoComplete="off" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="btn-secondary min-h-11 min-w-11 shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {isUnlockSlug && (
              <p className="text-neutral-500 dark:text-neutral-400">
                Common ones: e-Aadhaar — first 4 letters of your name in CAPITALS + birth year. e-PAN — date of
                birth as DDMMYYYY. ITR-V — PAN in small letters + date of birth. Bank/card statements — often
                your date of birth or customer ID. The password stays in this tab and is never stored or uploaded.
              </p>
            )}
            {(slug === 'encrypt-pdf' || slug === 'pdf-restrict') && truncatePdfPassword(password) !== password && (
              <p className="text-amber-600 dark:text-amber-400">PDF passwords use at most the first 127 bytes — the rest is ignored by every reader, so it is trimmed here too.</p>
            )}
          </div>
          )}
          {(slug === 'encrypt-pdf' || slug === 'pdf-restrict') && (
            <div className="space-y-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
              <div className="font-bold uppercase tracking-wide text-[11px]">Permissions — what readers may do</div>
              <div className="grid gap-2 sm:grid-cols-2">
                {(Object.keys(perm) as Array<keyof typeof perm>).map((k) => (
                  <label key={k} className="flex items-center gap-2">
                    <input type="checkbox" checked={perm[k]} onChange={(e) => setPerm({ ...perm, [k]: e.target.checked })} />
                    <span className="capitalize">{k.replace('allow', 'Allow ').replace(/([A-Z])/g, ' $1').trim()}</span>
                  </label>
                ))}
              </div>
              <label className="block max-w-md space-y-1">
                <span className="font-medium">Owner password (optional — needed to change these restrictions later)</span>
                <input type="password" value={ownerPassword} onChange={(e) => setOwnerPassword(e.target.value)} className="input-field" placeholder="Owner password..." />
              </label>
              <p className="text-neutral-500">Permissions are enforced by compliant PDF readers (Acrobat, Chrome, Preview). With an empty open password the file opens freely but the restrictions still apply.</p>
            </div>
          )}
        </div>
      )}

      {slug === 'edit-pdf-metadata' && (
        <div className="space-y-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-sm">Metadata in this PDF — edit a field, or tick Remove to delete just that field</div>
            <button type="button" className="btn-secondary min-h-[44px]" disabled={!files.length}
              onClick={() => setMetaRemove({ title: true, author: true, subject: true, keywords: true, creator: true, producer: true, dates: true, xmp: true, custom: true })}>
              Remove all metadata
            </button>
          </div>
          {!files.length && <p className="text-neutral-500">Choose a PDF above — every metadata field it carries (including Producer, dates, XMP and custom keys) is listed here before anything is changed.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              ['title', 'Title'], ['author', 'Author'], ['subject', 'Subject'],
              ['keywords', 'Keywords (comma separated)'], ['creator', 'Creator (app that made it)'],
              ['producer', 'Producer (app that wrote the file)'],
            ] as const).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <label className="flex items-center justify-between gap-2 font-medium" htmlFor={`meta-${key}`}>
                  <span>{label}{files.length && !meta[key] ? ' — not set' : ''}</span>
                  <span className="flex items-center gap-1 font-normal">
                    <input type="checkbox" aria-label={`Remove ${label}`} checked={!!metaRemove[key]}
                      onChange={(e) => setMetaRemove({ ...metaRemove, [key]: e.target.checked })} /> Remove
                  </span>
                </label>
                <input id={`meta-${key}`} value={meta[key]} disabled={!!metaRemove[key]}
                  onChange={(e) => setMeta({ ...meta, [key]: e.target.value })} placeholder={label} className="input-field min-h-[44px] disabled:opacity-50" />
              </div>
            ))}
          </div>
          {metaInfo && (
            <div className="grid gap-2 sm:grid-cols-3">
              <label className="flex min-h-[44px] items-center gap-2 rounded-lg border border-neutral-200 dark:border-neutral-800 px-3 py-2">
                <input type="checkbox" checked={!!metaRemove.dates} onChange={(e) => setMetaRemove({ ...metaRemove, dates: e.target.checked })} />
                <span>Remove dates<br /><span className="text-neutral-500">Created {metaInfo.creation || '—'} · Modified {metaInfo.modification || '—'}</span></span>
              </label>
              <label className="flex min-h-[44px] items-center gap-2 rounded-lg border border-neutral-200 dark:border-neutral-800 px-3 py-2">
                <input type="checkbox" checked={!!metaRemove.xmp} disabled={!metaInfo.xmp} onChange={(e) => setMetaRemove({ ...metaRemove, xmp: e.target.checked })} />
                <span>Remove XMP stream<br /><span className="text-neutral-500">{metaInfo.xmp ? 'Present — can repeat title/author and editing history' : 'Not present in this PDF'}</span></span>
              </label>
              <label className="flex min-h-[44px] items-center gap-2 rounded-lg border border-neutral-200 dark:border-neutral-800 px-3 py-2">
                <input type="checkbox" checked={!!metaRemove.custom} disabled={!metaInfo.custom.length} onChange={(e) => setMetaRemove({ ...metaRemove, custom: e.target.checked })} />
                <span>Remove custom keys<br /><span className="text-neutral-500">{metaInfo.custom.length ? metaInfo.custom.map((c) => `/${c}`).join(', ') : 'None in this PDF'}</span></span>
              </label>
            </div>
          )}
          <p className="text-neutral-500">Removed fields are deleted from the file, not just blanked — including the XMP stream object itself. Nothing is re-stamped in their place.</p>
        </div>
      )}

      {slug === 'auto-redact-pii' && (
        <div role="alert" className="rounded-xl border border-amber-400 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/40 p-4 text-xs space-y-2">
          <div className="font-bold text-sm text-amber-900 dark:text-amber-200">Automated PII redaction export is temporarily unavailable</div>
          <p className="text-amber-900 dark:text-amber-200">
            To prevent incomplete redactions on split or rotated PDF text runs, automatic redacted-PDF export is temporarily disabled. You can still run a local text-layer pattern scan (detection only, zero file export), or redact pages directly with{' '}
            <a href="/redact-pdf/" className="font-semibold underline">manual Redact PDF</a>.
          </p>
          <p className="text-amber-800 dark:text-amber-300">
            Note: local pattern detection only checks selectable text for common email, phone, Aadhaar, PAN, and card/SSN formats; it cannot guarantee universal PII detection or inspect scanned image text.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-3">
        <button type="button" disabled={!files.length || busy} onClick={run} className="btn-primary">
          {busy ? 'Running...' : slug === 'pdf-signature-checker' ? 'Re-Verify PDF Signatures' : slug === 'auto-redact-pii' ? 'Scan Text Layer (Detection Only)' : `Run ${tool.name}`}
        </button>
        {status && <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{status}</span>}
        {status && dl && (
          <button type="button" className="btn-primary" onClick={() => downloadBlob(dl.blob, dl.name)}>
            Download {dl.name}
          </button>
        )}
        {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
      </div>

      {busy && <LoadingState status={status || 'Running…'} variant="document" />}

      {sigReport && (
        <div className="space-y-4 text-xs">
          <div className={`rounded-xl border p-4 ${sigReport.signatures.some((s) => s.integrityValid === false) ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30' : sigReport.hasCryptographicSignature ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30' : 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'}`}>
            <div className="font-bold text-sm">
              {sigReport.signatures.some((s) => s.integrityValid === false)
                ? `⚠️ ${sigReport.signatures.length} Cryptographic Digital Signature(s) Found — ${sigReport.signatures.filter((s) => s.integrityValid === false).length} Invalid`
                : sigReport.hasCryptographicSignature
                ? `✅ ${sigReport.signatures.length} Cryptographic Digital Signature(s) Found`
                : '⚠️ No Cryptographic Digital Signature Found'}
            </div>
            <p className="mt-1 text-neutral-700 dark:text-neutral-300">{sigReport.summary}</p>
            {!sigReport.hasCryptographicSignature && (
              <p className="mt-2 text-neutral-600 dark:text-neutral-400">
                Visual drawn or typed stamps alone are not cryptographic signatures. You can add a real verifiable digital signature using our{' '}
                <a href="/sign-pdf/" className="font-semibold text-indigo-600 dark:text-indigo-400 underline">Sign PDF tool</a>.
              </p>
            )}
          </div>

          {/* Batch 51: document-type recognition — from the signature and file
              structure, never from what is printed on the page alone. */}
          {docRec && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 dark:border-indigo-900 dark:bg-indigo-950/30 p-4 space-y-1">
              <div className="font-bold text-sm">Recognised as: {docRec.type}</div>
              <p className="text-neutral-700 dark:text-neutral-300">{docRec.detail}</p>
              <p className="text-neutral-600 dark:text-neutral-400">Signed for {docRec.signedFor} · Recognised from its signature and file structure, never from what is printed on the page.</p>
            </div>
          )}

          {/* Batch 51: verified display copy — only on a full pass. */}
          {(() => {
            const elig = verifiedCopyEligibility(sigReport);
            return (
              <div className={`rounded-xl border p-4 space-y-2 ${elig.ok ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30' : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10]'}`}>
                <div className="font-bold text-sm">Verified display copy</div>
                {elig.ok ? (
                  <>
                    <p className="text-neutral-700 dark:text-neutral-300">
                      All four browser checks passed for “{elig.signer}” (signed {elig.signingDate}, chain to {elig.rootName}).
                      Download a flattened copy with the green tick drawn on the first page — visible in any viewer and on paper,
                      exactly as a reader shows a validated signature. Revocation was not checked (it needs a network lookup to the CA).
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <button type="button" onClick={downloadVerifiedCopy} disabled={copyBusy || busy} className="btn-primary">
                        {copyBusy ? 'Preparing your copy…' : 'Download verified display copy'}
                      </button>
                      {copyMsg && <span className="text-emerald-600 dark:text-emerald-400 font-medium">{copyMsg}</span>}
                    </div>
                    {isEncryptedFile && !unlocked && (
                      <p className="text-amber-700 dark:text-amber-300 font-medium">This file is password-protected: enter its password in the box above first — the copy is then decrypted losslessly in your browser and stamped. Without the password no copy can be drawn.</p>
                    )}
                    <p className="text-neutral-500 dark:text-neutral-400">Keep the original PDF: it is the signed record. This copy carries no signature by design — validate the original instead.</p>
                  </>
                ) : (
                  <p className="text-neutral-600 dark:text-neutral-400">{elig.reason} If anything fails, you get a clear report and no tick, ever.</p>
                )}
              </div>
            );
          })()}

          {sigReport.signatures.map((sig) => (
            <div key={sig.index} className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-2">
                <div className="font-bold text-sm">Signature #{sig.index}: {sig.name}</div>
                <span className={`rounded-full px-2.5 py-0.5 font-semibold ${sig.integrityValid === true ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' : sig.integrityValid === false ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300' : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'}`}>
                  {sig.integrityValid === true ? 'Hash Intact (Untampered)' : sig.integrityValid === false ? 'Tampered / Invalid Hash' : 'Certificate Parsed'}
                </span>
              </div>

              <p className="text-neutral-600 dark:text-neutral-400">{sig.integrityDetail}</p>

              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 space-y-1.5">
                <div className="font-semibold text-neutral-700 dark:text-neutral-300">Five checks — verified in your browser, file never uploaded</div>
                <div className="flex items-start justify-between gap-2">
                  <span>1. File unchanged since signing</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 font-semibold ${sig.integrityValid === true ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' : sig.integrityValid === false ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300' : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'}`}>{sig.integrityValid === true ? 'Passed' : sig.integrityValid === false ? 'Failed' : 'Not assessed'}</span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span>2. Chain to a CCA India root {sig.chainTrusted === true && sig.chainRoot ? `(trusted through ${sig.chainRoot})` : ''}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 font-semibold ${sig.chainTrusted === true ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' : sig.chainTrusted === false ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300' : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'}`}>{sig.chainTrusted === true ? 'Passed' : sig.chainTrusted === false ? 'Failed' : 'Not assessed'}</span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span>3. No changes after signing</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 font-semibold ${sig.coversWholeDocument ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'}`}>{sig.coversWholeDocument ? 'Passed' : 'Note — incremental data exists after the signature'}</span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span>4. Certificate valid at signing time</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 font-semibold ${sig.chainTrusted === true ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' : sig.chainTrusted === false && /not valid at the checked date/i.test(sig.chainDetail) ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300' : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'}`}>{sig.chainTrusted === true ? 'Passed' : sig.chainTrusted === false && /not valid at the checked date/i.test(sig.chainDetail) ? 'Failed' : 'Not assessed'}</span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span>5. Revocation status</span>
                  <span className="shrink-0 rounded-full px-2 py-0.5 font-semibold bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">Not checked</span>
                </div>
                <p className="text-neutral-500 dark:text-neutral-400">Revocation is not checked in your browser — it needs a live lookup to the issuing CA. Integrity and chain were verified above; revocation status is unknown.</p>
                {sig.chainDetail && <p className="text-neutral-600 dark:text-neutral-400">{sig.chainDetail}</p>}
                {sig.chainTrusted === false && (
                  <p className="text-neutral-600 dark:text-neutral-400">Why Adobe says “Validity Unknown”: Adobe trusts its own AATL list, which does not include the CCA India root. A genuine Indian government signature can be cryptographically valid and still show “Validity Unknown” in Adobe — the chain check above is what actually decides whether the signer is trusted.</p>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 bg-neutral-50 dark:bg-neutral-900/60 rounded-lg p-3">
                <div><span className="text-neutral-500">Signer Name:</span> <strong>{sig.name}</strong></div>
                <div><span className="text-neutral-500">Signing Date:</span> <strong>{sig.signingTime}</strong></div>
                <div><span className="text-neutral-500">Digest Algorithm:</span> <strong>{sig.digestAlgorithm}</strong></div>
                <div><span className="text-neutral-500">Reason:</span> <strong>{sig.reason}</strong></div>
                <div><span className="text-neutral-500">Location:</span> <strong>{sig.location}</strong></div>
                <div><span className="text-neutral-500">SubFilter:</span> <strong className="font-mono">{sig.subFilter}</strong></div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <span className="text-neutral-500">ByteRange Coverage:</span>{' '}
                  <strong className="font-mono">[{sig.byteRange.join(', ')}]</strong>{' '}
                  <span className={sig.coversWholeDocument ? 'text-emerald-600 font-semibold' : 'text-amber-600 font-semibold'}>
                    ({sig.coversWholeDocument ? 'Covers 100% of file' : 'Partial file coverage — incremental data exists after signature'})
                  </span>
                </div>
              </div>

              {sig.certificates.length > 0 && (
                <div className="space-y-2">
                  <div className="font-semibold text-neutral-700 dark:text-neutral-300">Embedded X.509 Certificate(s) ({sig.certificates.length})</div>
                  {sig.certificates.map((c, ci) => (
                    <div key={ci} className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 grid gap-2 sm:grid-cols-2">
                      <div><span className="text-neutral-500">Common Name (CN):</span> <strong>{c.commonName}</strong></div>
                      <div><span className="text-neutral-500">Organization (O):</span> <strong>{c.organization}</strong></div>
                      <div><span className="text-neutral-500">Issuer:</span> <strong>{c.issuerCN}</strong> ({c.issuerOrg})</div>
                      <div><span className="text-neutral-500">Country / Email:</span> <strong>{c.country}</strong> • {c.email}</div>
                      <div><span className="text-neutral-500">Validity:</span> <strong>{c.validFrom} → {c.validTo}</strong> {c.isExpired && <span className="text-red-600 font-bold">(EXPIRED)</span>}</div>
                      <div><span className="text-neutral-500">Key / Type:</span> <strong>{c.keyBits ? `RSA-${c.keyBits}` : 'X.509'}</strong> {c.isSelfSigned ? '(Self-Signed)' : '(CA-Issued)'}</div>
                      <div className="sm:col-span-2 font-mono text-[11px] break-all"><span className="text-neutral-500 font-sans">Serial:</span> {c.serialNumber}</div>
                      <div className="sm:col-span-2 font-mono text-[11px] break-all"><span className="text-neutral-500 font-sans">SHA-256 Fingerprint:</span> {c.fingerprintSha256}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {hashes && (
        <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 font-mono text-xs break-all">
          <div><strong>SHA-256:</strong> {hashes.sha256}</div>
          <div><strong>SHA-1:</strong> {hashes.sha1}</div>
          <div><strong>MD5:</strong> {hashes.md5}</div>
        </div>
      )}

      {piiResults.length > 0 && (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs space-y-1">
          <div className="font-semibold mb-2">Detected Text-Layer Matches — NOT Redacted (Detection Only) ({piiResults.length})</div>
          {piiResults.slice(0, 30).map((r, i) => (
            <div key={i} className="font-mono">Page {r.page} • [{r.type}] {r.value}</div>
          ))}
        </div>
      )}

      {privacyReport && (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs space-y-2">
          <div className="font-semibold">Audit Findings ({privacyReport.risks.length})</div>
          {privacyReport.risks.length === 0 && <div className="text-emerald-600">Clean — no metadata, active scripts, or incremental revision leaks detected.</div>}
          {privacyReport.risks.map((r, i) => (
            <div key={i} className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-900 pb-1">
              <span><strong>{r.category}:</strong> {r.detail}</span>
              <span className="uppercase font-mono text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-900">{r.severity}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
