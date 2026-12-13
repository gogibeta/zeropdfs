import { PDF_SECURITY_ALIAS } from '../lib/slugAliases';
import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import { scanPiiAndRedact, privacyScanPdf, loadPdfJs, renderPageToCanvas } from '../lib/pdfEngine';
import { decryptPdfLossless, probePdfEncryption, lockPdf, QpdfEngineLoadError, WrongPdfPasswordError, PdfPasswordRequiredError, type PdfEncryptionProbe } from '../lib/qpdfDecrypt';
import { inspectPdfSignatures, encryptPdfWithPassword, recognizePdfDocument, verifiedCopyEligibility, createVerifiedDisplayCopy, isPdfEncrypted, type PdfSignatureReport, type PdfEncryptOptions, type DocumentRecognition } from '../lib/pdfCryptoSign';
import { shaHex, md5Hex } from '../lib/cryptoEngine';
import { downloadBytes, formatBytes, stripExt } from '../lib/sanitize';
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
  const [meta, setMeta] = useState({ title: '', author: '', subject: '', keywords: '', creator: '' });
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
    if (selected[0] && (slug === 'remove-password' || slug === 'unlock-pdf')) {
      // Automatic removal first: restrictions-only and unencrypted PDFs
      // are unlocked and saved right away, no clicks, no password field.
      // Only a real open password stops it — then we ask.
      setProbing(true);
      setAutoState('working');
      try {
        const file = selected[0];
        const bytes = new Uint8Array(await file.arrayBuffer());
        const p = await probePdfEncryption(bytes);
        setProbe(p);
        if (p.requiresPassword) {
          setAutoState('needs-password');
        } else {
          const saved = p.encrypted
            ? await decryptPdfLossless(bytes)
            : await (async () => {
                const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
                return doc.save({ useObjectStreams: true });
              })();
          saveBytes(saved, `${stripExt(file.name)}_unlocked.pdf`);
          setAutoState('done');
          setStatus(p.encrypted
            ? `Password removed automatically (${formatBytes(bytes.byteLength)} → ${formatBytes(saved.byteLength)}) — original quality, text layer and vectors kept exactly.`
            : `This PDF had no password — saved a clean copy automatically (${formatBytes(saved.byteLength)}).`);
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
        const doc = await PDFDocument.load(new Uint8Array(await selected[0].arrayBuffer()), { ignoreEncryption: true });
        setMeta({
          title: doc.getTitle() || '',
          author: doc.getAuthor() || '',
          subject: doc.getSubject() || '',
          keywords: doc.getKeywords() || '',
          creator: doc.getCreator() || '',
        });
      } catch {}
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
        const res = await scanPiiAndRedact(bytes0, true);
        setPiiResults(res.findings);
        if (res.redactedBytes) {
          saveBytes(res.redactedBytes, `${base}_pii_redacted.pdf`);
          setStatus(`Found & destructively redacted ${res.findings.length} PII match(es).`);
        } else {
          setStatus('No Aadhaar, PAN, card, email, or phone patterns detected in text layer.');
        }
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
        const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
        doc.setTitle(meta.title);
        doc.setAuthor(meta.author);
        doc.setSubject(meta.subject);
        doc.setKeywords(meta.keywords.split(',').map((s) => s.trim()).filter(Boolean));
        doc.setCreator(meta.creator);
        const out = await doc.save({ useObjectStreams: true });
        saveBytes(out, `${base}_metadata.pdf`);
        setStatus(`Updated metadata (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'remove-password' || slug === 'unlock-pdf') {
        // Lossless unlock: QPDF decrypts the file structure itself, so the
        // output keeps the original quality, text layer, vectors and
        // images exactly. (The old path re-rendered pages to JPEG at
        // scale 1.5 / quality 0.85 — visible quality drop, text lost.)
        // Owner-password-only files (restrictions, empty user password)
        // unlock with an empty password, no prompt needed.
        const rawStr = new TextDecoder('latin1').decode(bytes0);
        const isEncrypted = /\/Encrypt\b/.test(rawStr);
        if (!isEncrypted) {
          const doc = await PDFDocument.load(bytes0, { ignoreEncryption: true });
          const saved = await doc.save({ useObjectStreams: true });
          saveBytes(saved, `${base}_unlocked.pdf`);
          setStatus(`Re-saved without encryption (${formatBytes(bytes0.byteLength)} → ${formatBytes(saved.byteLength)}) — original quality, text and vectors kept.`);
        } else {
          try {
            const saved = await decryptPdfLossless(bytes0, password || undefined);
            saveBytes(saved, `${base}_unlocked.pdf`);
            setAutoState('done');
            setStatus(probe && probe.encrypted && !probe.requiresPassword && !password
              ? `Auto-unblocked — restrictions removed with no password needed (${formatBytes(bytes0.byteLength)} → ${formatBytes(saved.byteLength)}). Original quality, text layer and vectors kept exactly.`
              : `Unlocked losslessly (${formatBytes(bytes0.byteLength)} → ${formatBytes(saved.byteLength)}) — original quality, text layer and vectors kept exactly.`);
          } catch (e) {
            if (e instanceof WrongPdfPasswordError || e instanceof PdfPasswordRequiredError) throw e;
            // Decrypt engine could not load/run (e.g. CDN unreachable):
            // fall back to a high-quality render rather than failing, and
            // say plainly that quality is reduced on this path.
            if (!password) throw new PdfPasswordRequiredError();
            const pdf = await loadPdfJs(bytes0, password);
            const out = await PDFDocument.create();
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const vp = page.getViewport({ scale: 1 });
              const canvas = await renderPageToCanvas(pdf, i, 3);
              const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]), (c) => c.charCodeAt(0));
              const img = await out.embedJpg(jpg);
              const p = out.addPage([vp.width, vp.height]);
              p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
            }
            const saved = await out.save({ useObjectStreams: true });
            saveBytes(saved, `${base}_unlocked.pdf`);
            setStatus(`Unlocked by re-rendering ${pdf.numPages} page(s) at high quality (${formatBytes(saved.byteLength)}) — the lossless decrypt engine could not load, so the text layer is not kept on this path. Retry on a better connection for a lossless unlock.`);
          }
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
      <DropZone files={files} onFiles={onFiles} accept=".pdf,application/pdf" label="Drop a PDF file here or click to browse" />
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
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
          {autoState === 'working' || probing
            ? 'Trying automatic password removal…'
            : autoState === 'done'
              ? 'Done — the unlocked PDF is ready below. Upload another file to remove its password automatically too.'
              : autoState === 'needs-password'
                ? 'Automatic removal failed — this PDF is protected by an open password. Enter the password below and run to unlock it.'
                : autoState === 'failed'
                  ? 'Automatic removal failed — enter the PDF password below (if it has one) and run to try again.'
                  : 'Upload a PDF and its password is removed automatically. If automatic removal fails, you will be asked for the password.'}
        </div>
      )}

      {['encrypt-pdf', 'pdf-restrict', 'remove-password', 'unlock-pdf'].includes(slug) && (
        <div className="space-y-3">
          {((slug === 'encrypt-pdf' || slug === 'pdf-restrict') || autoState === 'needs-password' || autoState === 'failed') && (
          <label className="block max-w-md text-xs space-y-1">
            <span className="font-medium">{(slug === 'encrypt-pdf' || slug === 'pdf-restrict') ? (isRestrict ? 'Open password (optional — leave empty for restrictions only)' : 'Set PDF Open Password') : 'Existing PDF Password'}</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" placeholder="Enter password..." />
          </label>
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
        <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <input value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} placeholder="Title" className="input-field" />
          <input value={meta.author} onChange={(e) => setMeta({ ...meta, author: e.target.value })} placeholder="Author" className="input-field" />
          <input value={meta.subject} onChange={(e) => setMeta({ ...meta, subject: e.target.value })} placeholder="Subject" className="input-field" />
          <input value={meta.keywords} onChange={(e) => setMeta({ ...meta, keywords: e.target.value })} placeholder="Keywords (comma separated)" className="input-field" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-3">
        <button type="button" disabled={!files.length || busy} onClick={run} className="btn-primary">
          {busy ? 'Running...' : slug === 'pdf-signature-checker' ? 'Re-Verify PDF Signatures' : `Run ${tool.name}`}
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
          <div className="font-semibold mb-2">Detected &amp; Redacted PII ({piiResults.length})</div>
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
