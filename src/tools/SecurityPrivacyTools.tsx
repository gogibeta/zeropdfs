import { PDF_SECURITY_ALIAS } from '../lib/slugAliases';
import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import { scanPiiAndRedact, privacyScanPdf, loadPdfJs, renderPageToCanvas } from '../lib/pdfEngine';
import { inspectPdfSignatures, encryptPdfWithPassword, type PdfSignatureReport } from '../lib/pdfCryptoSign';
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
  const [hashes, setHashes] = useState<{ sha256: string; sha1: string; md5: string } | null>(null);
  const [piiResults, setPiiResults] = useState<Array<{ page: number; type: string; value: string }>>([]);
  const [privacyReport, setPrivacyReport] = useState<Awaited<ReturnType<typeof privacyScanPdf>> | null>(null);
  const [sigReport, setSigReport] = useState<PdfSignatureReport | null>(null);
  const [meta, setMeta] = useState({ title: '', author: '', subject: '', keywords: '', creator: '' });

  const onFiles = async (selected: File[]) => {
    setFiles(selected);
    setHashes(null);
    setPiiResults([]);
    setPrivacyReport(null);
    setSigReport(null);
    setStatus('');
    setError('');
    if (selected[0] && slug === 'pdf-signature-checker') {
      try {
        const bytes = new Uint8Array(await selected[0].arrayBuffer());
        const rep = inspectPdfSignatures(bytes);
        setSigReport(rep);
        setStatus(rep.summary);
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
        const pdf = await loadPdfJs(bytes0, password || undefined);
        const out = await PDFDocument.create();
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const vp = page.getViewport({ scale: 1 });
          const canvas = await renderPageToCanvas(pdf, i, 2.0);
          const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.94).split(',')[1]), (c) => c.charCodeAt(0));
          const img = await out.embedJpg(jpg);
          const p = out.addPage([vp.width, vp.height]);
          p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
        }
        const saved = await out.save({ useObjectStreams: true });
        saveBytes(saved, `${base}_unlocked.pdf`);
        setStatus(`Unlocked PDF (${formatBytes(saved.byteLength)}).`);
      } else if (slug === 'encrypt-pdf') {
        if (!password || password.length < 4) throw new Error('Enter a password (at least 4 characters).');
        const protectedBytes = await encryptPdfWithPassword(bytes0, password);
        saveBytes(protectedBytes, `${base}_protected.pdf`, 'application/pdf');
        setStatus(`Password-protected PDF saved (${formatBytes(protectedBytes.byteLength)}) — opens with a native password prompt in Chrome, Adobe Acrobat, and Preview.`);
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
      {/* File bar (backbencher: name/size + Change file, above the workspace). */}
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
      {files[0] && <PdfPreview file={files[0]} title="Live preview" />}

      {['encrypt-pdf', 'remove-password', 'unlock-pdf'].includes(slug) && (
        <label className="block max-w-md text-xs space-y-1">
          <span className="font-medium">{slug === 'encrypt-pdf' ? 'Set PDF Open Password' : 'Existing PDF Password (if required)'}</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" placeholder="Enter password..." />
        </label>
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

          {sigReport.signatures.map((sig) => (
            <div key={sig.index} className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-2">
                <div className="font-bold text-sm">Signature #{sig.index}: {sig.name}</div>
                <span className={`rounded-full px-2.5 py-0.5 font-semibold ${sig.integrityValid === true ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' : sig.integrityValid === false ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300' : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'}`}>
                  {sig.integrityValid === true ? 'Hash Intact (Untampered)' : sig.integrityValid === false ? 'Tampered / Invalid Hash' : 'Certificate Parsed'}
                </span>
              </div>

              <p className="text-neutral-600 dark:text-neutral-400">{sig.integrityDetail}</p>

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
