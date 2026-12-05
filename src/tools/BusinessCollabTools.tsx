import { BUSINESS_ALIAS } from '../lib/slugAliases';
import React, { useRef, useState } from 'react';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import LoadingState, { yieldToPaint } from '../components/LoadingState';
import { mergePdfs, compressPdf, addPageNumbersOrHeaders } from '../lib/pdfEngine';
import { textToPdf, imagesToPdf } from '../lib/convertEngine';
import { downloadBlob, downloadBytes, formatBytes } from '../lib/sanitize';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export default function BusinessCollabTools({ tool }: { tool: ToolDef }) {
  const slug = BUSINESS_ALIAS[tool.slug] || tool.slug;

  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // GST Invoice / POS / Receipt state
  const [seller, setSeller] = useState('Acme Retail Pvt Ltd');
  const [gstin, setGstin] = useState('19ABCDE1234F1Z5');
  const [buyer, setBuyer] = useState('Customer Name');
  const [interState, setInterState] = useState(false);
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

  const exportInvoicePdf = async () => {
    setBusy(true);
    await yieldToPaint();
    setError('');
    try {
      const gstValid = GSTIN_REGEX.test(gstin.trim().toUpperCase());
      const lines = [
        slug === 'pos-billing' ? 'POS THERMAL RECEIPT' : slug === 'receipt-packing-slip' ? 'RECEIPT / PACKING SLIP' : 'TAX INVOICE (GST)',
        `Seller: ${seller}`,
        `GSTIN: ${gstin.toUpperCase()} (${gstValid ? 'Valid Format' : 'Check Format'})`,
        `Buyer: ${buyer}`,
        `Date: ${new Date().toLocaleDateString()}`,
        '------------------------------------------------------------',
        ...items.map((it, i) => `${i + 1}. ${it.desc} [HSN: ${it.hsn}] | Qty ${it.qty} x ${it.rate} | GST ${it.gstPct}% = ${(it.qty * it.rate * (1 + it.gstPct / 100)).toFixed(2)}`),
        '------------------------------------------------------------',
        `Taxable Subtotal: INR ${subtotal.toFixed(2)}`,
        interState ? `IGST: INR ${totalTax.toFixed(2)}` : `CGST: INR ${(totalTax / 2).toFixed(2)} | SGST: INR ${(totalTax / 2).toFixed(2)}`,
        `GRAND TOTAL: INR ${grandTotal.toFixed(2)}`,
      ];
      const out = await textToPdf(lines.join('\n'), { title: seller, monospace: slug === 'pos-billing' });
      downloadBytes(out, `${slug}_${Date.now()}.pdf`);
      setStatus(`Generated PDF (${formatBytes(out.byteLength)}).`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const runGstFilingPrep = async () => {
    if (!files.length) return;
    setBusy(true);
    await yieldToPaint();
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
      setBusy(false);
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

  if (['gst-invoice', 'pos-billing', 'receipt-packing-slip'].includes(slug)) {
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <input value={seller} onChange={(e) => setSeller(e.target.value)} placeholder="Business / Seller Name" className="input-field" />
          <input value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="GSTIN (15 chars)" className="input-field font-mono" />
          <input value={buyer} onChange={(e) => setBuyer(e.target.value)} placeholder="Buyer / Customer" className="input-field" />
        </div>
        <label className="flex items-center gap-2"><input type="checkbox" checked={interState} onChange={(e) => setInterState(e.target.checked)} /> Inter-state supply (IGST instead of CGST + SGST)</label>
        <div className="space-y-2">
          {items.map((it, idx) => (
            <div key={idx} className="grid gap-2 sm:grid-cols-5">
              <input value={it.desc} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, desc: e.target.value } : x))} placeholder="Description" className="input-field sm:col-span-2" />
              <input value={it.hsn} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, hsn: e.target.value } : x))} placeholder="HSN/SAC" className="input-field" />
              <input type="number" value={it.qty} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, qty: Number(e.target.value) } : x))} placeholder="Qty" className="input-field" />
              <input type="number" value={it.rate} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, rate: Number(e.target.value) } : x))} placeholder="Rate" className="input-field" />
            </div>
          ))}
          <button type="button" className="btn-secondary" onClick={() => setItems([...items, { desc: 'New Item', hsn: '998313', qty: 1, rate: 500, gstPct: 18 }])}>+ Add Line Item</button>
        </div>
        <div className="rounded-xl bg-neutral-100 dark:bg-neutral-900 p-4 flex flex-wrap justify-between gap-3 font-mono">
          <span>Subtotal: ₹{subtotal.toFixed(2)}</span>
          <span>Tax: ₹{totalTax.toFixed(2)}</span>
          <span className="font-bold">Grand Total: ₹{grandTotal.toFixed(2)}</span>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" disabled={busy} onClick={exportInvoicePdf} className="btn-primary">Download Invoice PDF</button>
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
          <button type="button" className="btn-secondary" onClick={() => wbRef.current?.getContext('2d')?.clearRect(0, 0, 900, 460)}>Clear</button>
          <button type="button" className="btn-primary" onClick={() => wbRef.current?.toBlob((b) => b && downloadBlob(b, 'whiteboard.png'))}>Export PNG</button>
        </div>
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
              c.toBlob((b) => b && setCaptures((prev) => [...prev, new File([b], `scan_${prev.length + 1}.jpg`, { type: 'image/jpeg' })]), 'image/jpeg', 0.9);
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
