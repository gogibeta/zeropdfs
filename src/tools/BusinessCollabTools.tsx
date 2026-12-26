import { BUSINESS_ALIAS } from '../lib/slugAliases';
import React, { useEffect, useRef, useState } from 'react';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import { mergePdfs, compressPdf, addPageNumbersOrHeaders } from '../lib/pdfEngine';
import { textToPdf, imagesToPdf } from '../lib/convertEngine';
import { downloadBlob, downloadBytes, formatBytes } from '../lib/sanitize';
import { CaptionControls, CaptionDragChip, drawCaptionOnCanvas, preloadCaptionDrawing, defaultCaption, type CaptionState } from '../components/CaptionOverlay';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export default function BusinessCollabTools({ tool }: { tool: ToolDef }) {
  const slug = BUSINESS_ALIAS[tool.slug] || tool.slug;

  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const { busy, begin: beginJob, end: endJob } = useBusyJob();

  // GST Invoice / POS / Receipt state
  const [seller, setSeller] = useState('Acme Retail Pvt Ltd');
  const [gstin, setGstin] = useState('19ABCDE1234F1Z5');
  const [buyer, setBuyer] = useState('Customer Name');
  const [interState, setInterState] = useState(false);
  const [docRef, setDocRef] = useState('INV-2026-001');
  const [items, setItems] = useState([
    { desc: 'Consulting / Product Item', hsn: '998313', qty: 1, rate: 1000, gstPct: 18 },
  ]);

  // GST Filing Prep files
  const [files, setFiles] = useState<File[]>([]);
  const [annexurePrefix, setAnnexurePrefix] = useState('Annexure-');

  // Whiteboard canvas
  const wbRef = useRef<HTMLCanvasElement | null>(null);
  const wbDrawing = useRef(false);
  const [wbColor, setWbColor] = useState('#111111');
  const [wbSize, setWbSize] = useState(3);

  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // Applies ONLY to collab-whiteboard (the one raster-image export here);
  // the invoice/PDF tools stay untouched. The caption is drawn onto a
  // COPY at export time so the live board is never defaced.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const wbWrapRef = useRef<HTMLDivElement | null>(null);
  const wbExportOwnerRef = useRef(0);
  const wbMountedRef = useRef(true);

  useEffect(() => {
    wbMountedRef.current = true;
    return () => {
      wbMountedRef.current = false;
      wbExportOwnerRef.current += 1;
    };
  }, [slug]);

  const exportWhiteboardPng = async () => {
    const c = wbRef.current;
    if (!c) return;
    const ownerRev = ++wbExportOwnerRef.current;
    setError('');
    setStatus('');
    try {
      await preloadCaptionDrawing(caption);
      if (!wbMountedRef.current || wbExportOwnerRef.current !== ownerRev) return;
      const off = document.createElement('canvas');
      off.width = 900;
      off.height = 460;
      const octx = off.getContext('2d');
      if (!octx) throw new Error('Could not initialize 2D canvas context for whiteboard export.');
      octx.fillStyle = '#ffffff';
      octx.fillRect(0, 0, 900, 460);
      octx.drawImage(c, 0, 0);
      drawCaptionOnCanvas(octx, caption, 900, 460);
      off.toBlob((b) => {
        if (!wbMountedRef.current || wbExportOwnerRef.current !== ownerRev) return;
        if (!b || b.size === 0) {
          setStatus('');
          setError('Could not encode whiteboard PNG — please try exporting again.');
          return;
        }
        downloadBlob(b, 'whiteboard.png');
        setError('');
        setStatus('Whiteboard PNG exported.');
      }, 'image/png');
    } catch (e) {
      if (!wbMountedRef.current || wbExportOwnerRef.current !== ownerRev) return;
      setStatus('');
      setError((e as Error).message || 'Whiteboard PNG export failed.');
    }
  };

  // Shared whiteboard: a #wb=<data-url> hash in the URL restores the drawing.
  useEffect(() => {
    if (slug !== 'collab-whiteboard') return;
    const h = window.location.hash;
    if (!h.startsWith('#wb=')) return;
    const img = new Image();
    img.onload = () => {
      const ctx = wbRef.current?.getContext('2d');
      if (ctx) { ctx.clearRect(0, 0, 900, 460); ctx.drawImage(img, 0, 0); setStatus('Shared board loaded from the link.'); }
    };
    img.onerror = () => setError('Could not load the shared board from this link.');
    try { img.src = decodeURIComponent(h.slice(4)); } catch { setError('Could not load the shared board from this link.'); }
  }, [slug]);

  // P2P WebRTC serverless SDP signaling
  const [sdpLocal, setSdpLocal] = useState('');
  const [sdpRemote, setSdpRemote] = useState('');
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);

  // Camera Scan
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [camActive, setCamActive] = useState(false);
  const [captures, setCaptures] = useState<File[]>([]);

  const subtotal = items.reduce((acc, it) => acc + it.qty * it.rate, 0);
  const totalTax = items.reduce((acc, it) => acc + (it.qty * it.rate * it.gstPct) / 100, 0);
  const grandTotal = subtotal + totalTax;
  const fmtMoney = (n: number) => (Number.isFinite(n) ? n.toFixed(2) : '—');

  const exportInvoicePdf = async () => {
    await beginJob();
    setError('');
    setStatus('');
    try {
      if (!items.length) throw new Error('Add at least one line item before exporting.');
      if (slug === 'packing-slip') {
        let qSum = 0;
        for (let idx = 0; idx < items.length; idx++) {
          const q = items[idx].qty;
          if (!Number.isFinite(q) || q < 0) throw new Error(`Item #${idx + 1}: quantity must be a finite non-negative number.`);
          qSum += q;
          if (!Number.isFinite(qSum)) throw new Error('Total quantity exceeds finite numeric range.');
        }
      } else if (slug === 'expense-report') {
        let eSum = 0;
        for (let idx = 0; idx < items.length; idx++) {
          const { qty, rate } = items[idx];
          if (!Number.isFinite(qty) || qty < 0 || !Number.isFinite(rate) || rate < 0) {
            throw new Error(`Item #${idx + 1}: quantity and rate must be finite non-negative numbers.`);
          }
          const lineAmt = qty * rate;
          if (!Number.isFinite(lineAmt)) throw new Error(`Item #${idx + 1}: line amount exceeds finite range.`);
          eSum += lineAmt;
          if (!Number.isFinite(eSum)) throw new Error('Total expenses exceed finite numeric range.');
        }
      } else {
        for (let idx = 0; idx < items.length; idx++) {
          const { qty, rate, gstPct } = items[idx];
          if (!Number.isFinite(qty) || qty < 0 || !Number.isFinite(rate) || rate < 0 || !Number.isFinite(gstPct) || gstPct < 0 || gstPct > 100) {
            throw new Error(`Item #${idx + 1}: quantity, rate, and GST % (0–100) must be finite non-negative numbers.`);
          }
          const lineTotal = qty * rate * (1 + gstPct / 100);
          if (!Number.isFinite(lineTotal)) throw new Error(`Item #${idx + 1}: line total exceeds finite numeric range.`);
        }
        if (!Number.isFinite(subtotal) || !Number.isFinite(totalTax) || !Number.isFinite(grandTotal)) {
          throw new Error('Invoice totals exceed finite numeric range.');
        }
      }
      const gstValid = GSTIN_REGEX.test(gstin.trim().toUpperCase());
      const dateStr = new Date().toLocaleDateString();
      const itemLines = items.map((it, i) => `${i + 1}. ${it.desc} [HSN: ${it.hsn}] | Qty ${it.qty} x ${it.rate} | GST ${it.gstPct}% = ${(it.qty * it.rate * (1 + it.gstPct / 100)).toFixed(2)}`);
      const taxLine = interState ? `IGST: INR ${totalTax.toFixed(2)}` : `CGST: INR ${(totalTax / 2).toFixed(2)} | SGST: INR ${(totalTax / 2).toFixed(2)}`;
      let lines: string[];
      if (slug === 'credit-note') {
        // Credit note: NEGATIVE amounts — it reverses the original invoice.
        lines = [
          'CREDIT NOTE (GST)',
          `Seller: ${seller}`,
          `GSTIN: ${gstin.toUpperCase()} (${gstValid ? 'Valid Format' : 'Check Format'})`,
          `Buyer: ${buyer}`,
          `Against Original Tax Invoice: ${docRef}`,
          `Date: ${dateStr}`,
          '------------------------------------------------------------',
          ...items.map((it, i) => `${i + 1}. ${it.desc} [HSN: ${it.hsn}] | Qty ${it.qty} x ${it.rate} | GST ${it.gstPct}% = -${(it.qty * it.rate * (1 + it.gstPct / 100)).toFixed(2)}`),
          '------------------------------------------------------------',
          `Taxable Value (credit): INR -${subtotal.toFixed(2)}`,
          interState ? `IGST (credit): INR -${totalTax.toFixed(2)}` : `CGST (credit): INR -${(totalTax / 2).toFixed(2)} | SGST (credit): INR -${(totalTax / 2).toFixed(2)}`,
          `CREDIT TOTAL: INR -${grandTotal.toFixed(2)}`,
          'This credit note reduces the tax liability of the original invoice.',
        ];
      } else if (slug === 'expense-report') {
        // Expense report: amounts AS SPENT — no GST is added on top.
        const expTotal = items.reduce((a, it) => a + it.qty * it.rate, 0);
        lines = [
          'EXPENSE REPORT',
          `Employee: ${buyer}`,
          `Company: ${seller}`,
          `Date: ${dateStr}`,
          '------------------------------------------------------------',
          ...items.map((it, i) => `${i + 1}. ${it.desc} | Qty ${it.qty} x ${it.rate} = ${(it.qty * it.rate).toFixed(2)}`),
          '------------------------------------------------------------',
          `TOTAL EXPENSES: INR ${expTotal.toFixed(2)}`,
          'Amounts are as spent (any tax already included in the receipt). No GST has been added.',
        ];
      } else if (slug === 'packing-slip') {
        // Packing slip: quantities ONLY — no prices, no tax.
        const totalQty = items.reduce((a, it) => a + it.qty, 0);
        lines = [
          'PACKING SLIP',
          `Ship From: ${seller}`,
          `Ship To: ${buyer}`,
          `Order No.: ${docRef}`,
          `Date: ${dateStr}`,
          '------------------------------------------------------------',
          ...items.map((it, i) => `${i + 1}. ${it.desc} | Qty ${it.qty}`),
          '------------------------------------------------------------',
          `Total items: ${items.length} · Total quantity: ${totalQty}`,
          'No prices on this slip — it lists only what is in the box.',
        ];
      } else if (slug === 'proforma-invoice') {
        lines = [
          'PROFORMA INVOICE — NOT A TAX INVOICE',
          `Seller: ${seller}`,
          `GSTIN: ${gstin.toUpperCase()} (${gstValid ? 'Valid Format' : 'Check Format'})`,
          `Buyer: ${buyer}`,
          `Quotation Ref.: ${docRef}`,
          `Date: ${dateStr}`,
          '------------------------------------------------------------',
          ...itemLines,
          '------------------------------------------------------------',
          `Taxable Subtotal: INR ${subtotal.toFixed(2)}`,
          `Estimated ${taxLine}`,
          `PROFORMA TOTAL: INR ${grandTotal.toFixed(2)}`,
          'This is a quotation only. No input tax credit can be claimed on a proforma invoice.',
        ];
      } else if (slug === 'purchase-order') {
        lines = [
          'PURCHASE ORDER',
          `Buyer: ${buyer}`,
          `Supplier: ${seller}`,
          `Supplier GSTIN: ${gstin.toUpperCase()} (${gstValid ? 'Valid Format' : 'Check Format'})`,
          `PO No.: ${docRef}`,
          `Date: ${dateStr}`,
          '------------------------------------------------------------',
          ...itemLines,
          '------------------------------------------------------------',
          `Taxable Subtotal: INR ${subtotal.toFixed(2)}`,
          taxLine,
          `ORDER TOTAL: INR ${grandTotal.toFixed(2)}`,
          'Please confirm acceptance of this order and the delivery schedule.',
        ];
      } else {
        lines = [
          slug === 'pos-billing' ? 'POS THERMAL RECEIPT' : slug === 'receipt-packing-slip' ? 'RECEIPT / PACKING SLIP' : 'TAX INVOICE (GST)',
          `Seller: ${seller}`,
          `GSTIN: ${gstin.toUpperCase()} (${gstValid ? 'Valid Format' : 'Check Format'})`,
          `Buyer: ${buyer}`,
          `Date: ${dateStr}`,
          '------------------------------------------------------------',
          ...itemLines,
          '------------------------------------------------------------',
          `Taxable Subtotal: INR ${subtotal.toFixed(2)}`,
          taxLine,
          `GRAND TOTAL: INR ${grandTotal.toFixed(2)}`,
        ];
      }
      const out = await textToPdf(lines.join('\n'), { title: seller, monospace: slug === 'pos-billing' });
      downloadBytes(out, `${slug}_${Date.now()}.pdf`);
      setStatus(`Generated PDF (${formatBytes(out.byteLength)}).`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      endJob();
    }
  };

  const runGstFilingPrep = async () => {
    if (!files.length) return;
    await beginJob();
    setError('');
    try {
      let merged = files.length > 1 ? await mergePdfs(files) : new Uint8Array(await files[0].arrayBuffer());
      merged = await addPageNumbersOrHeaders(merged, { headerRight: `${annexurePrefix}{page}`, footerCenter: 'Page {page} of {total}' });
      const fitted = await compressPdf(merged, { quality: 0.72, scale: 1.25, targetKB: 4950 });
      downloadBytes(fitted, 'gst_portal_ready_under_5mb.pdf');
      setStatus(`Prepared GST portal bundle: ${formatBytes(fitted.byteLength)} (under 5 MB cap).`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      endJob();
    }
  };

  const createP2POffer = async () => {
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    pcRef.current = pc;
    const dc = pc.createDataChannel('zeropdf-transfer');
    dcRef.current = dc;
    dc.onopen = () => setStatus('P2P WebRTC DataChannel connected! Drop a file to send directly.');
    pc.onicecandidate = (ev) => {
      if (!ev.candidate && pc.localDescription) {
        setSdpLocal(btoa(JSON.stringify(pc.localDescription)));
      }
    };
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    setStatus('Share the generated Offer Code with your peer, then paste their Answer Code below.');
  };

  const acceptP2PCode = async () => {
    try {
      const desc = JSON.parse(atob(sdpRemote.trim()));
      if (desc.type === 'offer') {
        const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
        pcRef.current = pc;
        pc.ondatachannel = (ev) => {
          const ch = ev.channel;
          dcRef.current = ch;
          ch.onmessage = (m) => {
            if (m.data instanceof ArrayBuffer) {
              downloadBlob(new Blob([m.data]), `p2p_received_${Date.now()}.bin`);
              setStatus(`Received ${formatBytes(m.data.byteLength)} directly over WebRTC!`);
            }
          };
        };
        pc.onicecandidate = (ev) => {
          if (!ev.candidate && pc.localDescription) setSdpLocal(btoa(JSON.stringify(pc.localDescription)));
        };
        await pc.setRemoteDescription(desc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        setStatus('Answer Code generated — send it back to the sender to complete P2P link.');
      } else if (desc.type === 'answer' && pcRef.current) {
        await pcRef.current.setRemoteDescription(desc);
        setStatus('Connected! WebRTC P2P tunnel active.');
      }
    } catch (e) {
      setError('Invalid SDP code: ' + (e as Error).message);
    }
  };

  if (['gst-invoice', 'pos-billing', 'receipt-packing-slip', 'credit-note', 'expense-report', 'proforma-invoice', 'purchase-order', 'packing-slip'].includes(slug)) {
    const isPacking = slug === 'packing-slip';
    const isExpense = slug === 'expense-report';
    const isTaxDoc = !isPacking && !isExpense;
    const docLabel: Record<string, string> = { 'credit-note': 'Credit Note', 'expense-report': 'Expense Report', 'proforma-invoice': 'Proforma Invoice', 'purchase-order': 'Purchase Order', 'packing-slip': 'Packing Slip' };
    const refLabel: Record<string, string> = { 'credit-note': 'Original invoice no.', 'proforma-invoice': 'Quotation ref.', 'purchase-order': 'PO no.', 'packing-slip': 'Order no.' };
    const expTotal = items.reduce((a, it) => a + it.qty * it.rate, 0);
    const totalQty = items.reduce((a, it) => a + it.qty, 0);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <input value={seller} onChange={(e) => setSeller(e.target.value)} placeholder={isExpense ? 'Company' : isPacking ? 'Ship From' : 'Business / Seller Name'} className="input-field" />
          {isTaxDoc && <input value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="GSTIN (15 chars)" className="input-field font-mono" />}
          <input value={buyer} onChange={(e) => setBuyer(e.target.value)} placeholder={isExpense ? 'Employee' : isPacking ? 'Ship To' : 'Buyer / Customer'} className="input-field" />
          {refLabel[slug] && <input value={docRef} onChange={(e) => setDocRef(e.target.value)} placeholder={refLabel[slug]} className="input-field font-mono" />}
        </div>
        {isTaxDoc && <label className="flex items-center gap-2"><input type="checkbox" checked={interState} onChange={(e) => setInterState(e.target.checked)} /> Inter-state supply (IGST instead of CGST + SGST)</label>}
        {isPacking && <p className="text-neutral-500">A packing slip lists only what is in the box — no prices, no tax.</p>}
        {isExpense && <p className="text-neutral-500">Enter amounts exactly as spent — no GST is added on top.</p>}
        {slug === 'credit-note' && <p className="text-neutral-500">A credit note reverses the original invoice — amounts come out negative.</p>}
        {slug === 'proforma-invoice' && <p className="text-neutral-500">A proforma invoice is a quotation, not a tax invoice — no ITC can be claimed on it.</p>}
        <div className="space-y-2">
          {items.map((it, idx) => (
            <div key={idx} className="grid gap-2 sm:grid-cols-5">
              <input value={it.desc} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, desc: e.target.value } : x))} placeholder="Description" className="input-field sm:col-span-2" />
              {isTaxDoc && <input value={it.hsn} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, hsn: e.target.value } : x))} placeholder="HSN/SAC" className="input-field" />}
              <input type="number" value={it.qty} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, qty: Number(e.target.value) } : x))} placeholder="Qty" className="input-field" />
              {!isPacking && <input type="number" value={it.rate} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, rate: Number(e.target.value) } : x))} placeholder="Rate" className="input-field" />}
            </div>
          ))}
          <button type="button" className="btn-secondary" onClick={() => setItems([...items, { desc: 'New Item', hsn: '998313', qty: 1, rate: 500, gstPct: 18 }])}>+ Add Line Item</button>
        </div>
        <div className="rounded-xl bg-neutral-100 dark:bg-neutral-900 p-4 flex flex-wrap justify-between gap-3 font-mono break-all">
          {isPacking ? (
            <><span>Items: {items.length}</span><span className="font-bold">Total quantity: {Number.isFinite(totalQty) ? totalQty : '—'}</span></>
          ) : isExpense ? (
            <span className="font-bold">Total expenses: ₹{fmtMoney(expTotal)} (no GST added)</span>
          ) : slug === 'credit-note' ? (
            <><span>Credit value: -₹{fmtMoney(subtotal)}</span><span>Tax credit: -₹{fmtMoney(totalTax)}</span><span className="font-bold">Credit Total: -₹{fmtMoney(grandTotal)}</span></>
          ) : (
            <><span>Subtotal: ₹{fmtMoney(subtotal)}</span><span>Tax: ₹{fmtMoney(totalTax)}</span><span className="font-bold">Grand Total: ₹{fmtMoney(grandTotal)}</span></>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button type="button" disabled={busy} onClick={exportInvoicePdf} className="btn-primary">Download {docLabel[slug] || 'Invoice'} PDF</button>
          {status && <span className="text-emerald-600">{status}</span>}
          {error && <span className="text-red-600">{error}</span>}
        </div>
      </div>
    );
  }

  if (slug === 'gst-filing-prep') {
    return (
      <div className="space-y-4">
        <DropZone multiple files={files} onFiles={setFiles} label="Upload SCN reply & annexure PDFs" />
        <input value={annexurePrefix} onChange={(e) => setAnnexurePrefix(e.target.value)} placeholder="Annexure label prefix" className="input-field max-w-xs" />
        <div className="flex items-center gap-3">
          <button type="button" disabled={!files.length || busy} onClick={runGstFilingPrep} className="btn-primary">Merge, Label &amp; Fit Under 5 MB</button>
          {status && <span className="text-xs text-emerald-600">{status}</span>}
        </div>
        {busy && <LoadingState status={status || 'Preparing your filing…'} variant="document" />}
      </div>
    );
  }

  if (slug === 'collab-whiteboard') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <input type="color" value={wbColor} onChange={(e) => setWbColor(e.target.value)} className="h-8 w-10 rounded border" />
          <input type="range" min={1} max={18} value={wbSize} onChange={(e) => setWbSize(Number(e.target.value))} />
          <button type="button" className="btn-secondary" onClick={() => { wbExportOwnerRef.current += 1; setStatus(''); setError(''); wbRef.current?.getContext('2d')?.clearRect(0, 0, 900, 460); }}>Clear</button>
          <button type="button" className="btn-primary" onClick={exportWhiteboardPng}>Export PNG</button>
          <button type="button" className="btn-secondary" onClick={() => {
            const c = wbRef.current; if (!c) return;
            const link = `${window.location.origin}${window.location.pathname}#wb=${encodeURIComponent(c.toDataURL('image/png'))}`;
            navigator.clipboard?.writeText?.(link)
              .then(() => setStatus('Share link copied — opening it loads this exact board.'))
              .catch(() => setStatus('Copy blocked by the browser — use Export PNG to share the board as a file instead.'));
          }}>Copy share link</button>
          {status && <span className="text-emerald-600">{status}</span>}
          {error && <span className="text-red-600">{error}</span>}
        </div>
        <p className="text-xs text-neutral-500">Sharing is snapshot-based, not live: the link carries a picture of the board as it is now. Anyone opening it sees your drawing, but their strokes do not come back to you — for live co-drawing use the P2P transfer tool below. Long links can be trimmed by some chat apps; Export PNG always works.</p>
        <CaptionControls caption={caption} onChange={setCaption} />
        <div ref={wbWrapRef} className="relative">
        <canvas
          ref={wbRef}
          width={900}
          height={460}
          className="w-full rounded-xl border border-neutral-300 bg-white cursor-crosshair touch-none"
          onPointerDown={(e) => {
            wbDrawing.current = true;
            const ctx = e.currentTarget.getContext('2d')!;
            const r = e.currentTarget.getBoundingClientRect();
            ctx.strokeStyle = wbColor;
            ctx.lineWidth = wbSize;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(((e.clientX - r.left) / r.width) * 900, ((e.clientY - r.top) / r.height) * 460);
          }}
          onPointerMove={(e) => {
            if (!wbDrawing.current) return;
            const ctx = e.currentTarget.getContext('2d')!;
            const r = e.currentTarget.getBoundingClientRect();
            ctx.lineTo(((e.clientX - r.left) / r.width) * 900, ((e.clientY - r.top) / r.height) * 460);
            ctx.stroke();
          }}
          onPointerUp={() => { wbDrawing.current = false; }}
        />
          <CaptionDragChip caption={caption} onChange={setCaption} containerRef={wbWrapRef} />
        </div>
      </div>
    );
  }

  if (slug === 'p2p-share') {
    return (
      <div className="space-y-4 text-xs">
        <p className="text-neutral-600 dark:text-neutral-400">Zero-server WebRTC P2P file transfer. Exchange the SDP code over chat/QR to open a direct encrypted peer-to-peer tunnel.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={createP2POffer} className="btn-primary">1. Create Offer Code (Sender)</button>
          <button type="button" onClick={acceptP2PCode} className="btn-secondary">2. Accept Remote Code</button>
        </div>
        {sdpLocal && <textarea rows={3} readOnly value={sdpLocal} className="input-field font-mono text-[11px]" placeholder="Your local SDP code" />}
        <textarea rows={3} value={sdpRemote} onChange={(e) => setSdpRemote(e.target.value)} className="input-field font-mono text-[11px]" placeholder="Paste peer's Offer or Answer code here..." />
        <DropZone files={files} onFiles={async (fs) => {
          setFiles(fs);
          if (fs[0] && dcRef.current?.readyState === 'open') {
            const buf = await fs[0].arrayBuffer();
            dcRef.current.send(buf);
            setStatus(`Sent ${fs[0].name} (${formatBytes(buf.byteLength)}) over WebRTC!`);
          }
        }} accept="*/*" label="Drop file to send once P2P tunnel is open" />
        {status && <div className="text-emerald-600">{status}</div>}
        {error && <div className="text-red-600">{error}</div>}
      </div>
    );
  }

  // Scan to PDF
  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-primary"
          onClick={async () => {
            try {
              const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
              if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
                setCamActive(true);
              }
            } catch (e) {
              setError('Camera unavailable — you can still upload document photos below. ' + (e as Error).message);
            }
          }}
        >
          Start Camera
        </button>
        {camActive && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              const v = videoRef.current!;
              const c = document.createElement('canvas');
              c.width = v.videoWidth || 1280;
              c.height = v.videoHeight || 720;
              const ctx = c.getContext('2d')!;
              ctx.filter = 'contrast(1.25) brightness(1.05)';
              ctx.drawImage(v, 0, 0, c.width, c.height);
              c.toBlob((b) => b && setCaptures((prev) => [...prev, new File([b], `scan_${prev.length + 1}.png`, { type: 'image/png' })]), 'image/png');
            }}
          >
            Capture Page ({captures.length})
          </button>
        )}
        {captures.length > 0 && (
          <button type="button" className="btn-primary" onClick={async () => {
            const pdf = await imagesToPdf(captures, 'a4');
            downloadBytes(pdf, 'scanned_document.pdf');
            setStatus(`Exported ${captures.length} scanned page(s) to PDF.`);
          }}>
            Export Scanned PDF
          </button>
        )}
      </div>
      <video ref={videoRef} className={`w-full max-w-lg rounded-xl border ${camActive ? 'block' : 'hidden'}`} playsInline muted />
      <DropZone multiple accept="image/*" files={captures} onFiles={setCaptures} label="Or drop camera photos of documents to compile into PDF" />
      {status && <div className="text-emerald-600">{status}</div>}
      {error && <div className="text-red-600">{error}</div>}
    </div>
  );
}
