
import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { ToolDef } from '../data/tools';
import { CaptionControls, CaptionDragChip, drawCaptionOnCanvas, preloadCaptionDrawing, defaultCaption, type CaptionState } from '../components/CaptionOverlay';

function dlText(text: string, filename: string, mime = 'text/plain') {
  const u = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a'); a.href = u; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}

/* ---------- CRC-16/CCITT-FALSE (Pix BR Code) ---------- */
function crc16Ccitt(str: string): string {
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tlv(id: string, val: string): string {
  return `${id}${String(val.length).padStart(2, '0')}${val}`;
}

/* ---------- Brazil 2026 Alphanumeric CNPJ (IN RFB 2.229) ---------- */
function calcCnpjDv(base12: string): string {
  const vals = base12.toUpperCase().split('').map((ch) => ch.charCodeAt(0) - 48);
  const mod11 = (arr: number[], weights: number[]) => {
    const sum = arr.reduce((acc, v, i) => acc + v * weights[i], 0);
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };
  const d1 = mod11(vals, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = mod11([...vals, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return `${d1}${d2}`;
}

/* ---------- Brazil 2026 INSS + IRRF (Lei 15.270/2025 R$ 5k Exemption) ---------- */
function calcInss2026(gross: number): number {
  const brackets: [number, number][] = [[1621.00, 0.075], [2902.84, 0.09], [4354.27, 0.12], [8475.55, 0.14]];
  let tax = 0, prev = 0;
  for (const [lim, rate] of brackets) {
    if (gross <= prev) break;
    tax += (Math.min(gross, lim) - prev) * rate;
    prev = lim;
  }
  return tax;
}

function calcIrrf2026(gross: number, inss: number, dependents = 0): number {
  if (gross <= 5000) return 0;
  const base = Math.max(0, gross - inss - dependents * 189.59);
  let stdTax = 0;
  if (base <= 2259.20) stdTax = 0;
  else if (base <= 2826.65) stdTax = base * 0.075 - 169.44;
  else if (base <= 3751.05) stdTax = base * 0.15 - 381.44;
  else if (base <= 4664.68) stdTax = base * 0.225 - 662.77;
  else stdTax = base * 0.275 - 896.00;
  stdTax = Math.max(0, stdTax);
  // Lei 15.270/2025 linear phase-out between R$ 5,000.01 and R$ 7,350.00
  if (gross <= 7350) {
    const factor = (gross - 5000) / (7350 - 5000);
    return Math.max(0, stdTax * factor);
  }
  return stdTax;
}

/* ---------- Brazil CPF ---------- */
function calcCpfDv(base9: string): string {
  const nums = base9.split('').map(Number);
  const d1 = (() => { const r = nums.reduce((a, v, i) => a + v * (10 - i), 0) % 11; return r < 2 ? 0 : 11 - r; })();
  const d2 = (() => { const r = [...nums, d1].reduce((a, v, i) => a + v * (11 - i), 0) % 11; return r < 2 ? 0 : 11 - r; })();
  return `${d1}${d2}`;
}

export default function TrendsGlobalTools({ tool }: { tool: ToolDef }) {
  const { slug, name } = tool;
  const [status, setStatus] = useState('');

  /* Generic inputs */
  const [textA, setTextA] = useState('');
  const [textB, setTextB] = useState('');
  const [numA, setNumA] = useState(5000);
  const [numB, setNumB] = useState(12);
  const [numC, setNumC] = useState(0);
  const [flagA, setFlagA] = useState(false);
  const [flagB, setFlagB] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  /* Pix / SEPA */
  const [pixKey, setPixKey] = useState('contato@exemplo.com.br');
  const [pixName, setPixName] = useState('JOAO SILVA');
  const [pixCity, setPixCity] = useState('SAO PAULO');
  const [pixAmt, setPixAmt] = useState('49.90');
  const [pixTxid, setPixTxid] = useState('PEDIDO123');
  const [epcIban, setEpcIban] = useState('DE89370400440532013000');
  const [epcBic, setEpcBic] = useState('COBADEFFXXX');
  const [epcRemit, setEpcRemit] = useState('Invoice 2026-001');

  /* Canada province + Codice Fiscale generator + Boleto generator */
  const [caProv, setCaProv] = useState('ON');
  const [cfMode, setCfMode] = useState<'decode' | 'generate'>('decode');
  const [cfSurname, setCfSurname] = useState('Rossi');
  const [cfName, setCfName] = useState('Mario');
  const [cfDob, setCfDob] = useState('1980-05-15');
  const [cfSex, setCfSex] = useState<'M' | 'F'>('M');
  const [cfPlace, setCfPlace] = useState('H501');
  const [bolMode, setBolMode] = useState<'read' | 'generate'>('read');
  const [bolBank, setBolBank] = useState('001');
  const [bolAmount, setBolAmount] = useState('150.00');
  const [bolDue, setBolDue] = useState('2026-12-31');

  /* LLM Token & Cost */
  const [llmText, setLlmText] = useState('Paste your prompt or document here to estimate tokens and 2026 API costs across Claude 5.5, Gemini 3.1/3.8, and GPT-5.6.');
  const [outTokens, setOutTokens] = useState(1000);
  const [batchMode, setBatchMode] = useState(false);

  /* Safe Zone Checker */
  const [szPlatform, setSzPlatform] = useState<'all' | 'reels' | 'tiktok' | 'shorts'>('all');
  const [szImgUrl, setSzImgUrl] = useState('');

  // Caption / signature overlay (user order 2026-12-05): OFF by default. Safe-zone only.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const szWrapRef = useRef<HTMLDivElement | null>(null);

  /* MCP Config Builder */
  const [mcpName, setMcpName] = useState('filesystem');
  const [mcpCmd, setMcpCmd] = useState('npx');
  const [mcpArgs, setMcpArgs] = useState('-y @modelcontextprotocol/server-filesystem /workspace');
  const [mcpTarget, setMcpTarget] = useState<'claude' | 'vscode'>('claude');

  /* Auto-generate QR for Pix / SEPA / WhatsApp */
  useEffect(() => {
    if (slug === 'gerador-qr-code-pix') {
      const cleanName = pixName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().slice(0, 25) || 'RECEBEDOR';
      const cleanCity = pixCity.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().slice(0, 15) || 'BRASILIA';
      const mai = tlv('00', 'BR.GOV.BCB.PIX') + tlv('01', pixKey.trim());
      let payload = tlv('00', '01') + tlv('26', mai) + tlv('52', '0000') + tlv('53', '986');
      const amtNum = parseFloat(pixAmt);
      if (!isNaN(amtNum) && amtNum > 0) payload += tlv('54', amtNum.toFixed(2));
      payload += tlv('58', 'BR') + tlv('59', cleanName) + tlv('60', cleanCity) + tlv('62', tlv('05', pixTxid.replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***')) + '6304';
      const full = payload + crc16Ccitt(payload);
      setTextB(full);
      QRCode.toDataURL(full, { width: 280, margin: 2 }).then(setQrDataUrl).catch(() => {});
    } else if (slug === 'epc-qr-girocode-generator') {
      const amt = parseFloat(pixAmt);
      const lines = ['BCD', '002', '1', 'SCT', epcBic.trim(), pixName.slice(0, 70), epcIban.replace(/\s+/g, '').toUpperCase(), !isNaN(amt) && amt > 0 ? `EUR${amt.toFixed(2)}` : '', '', '', epcRemit.slice(0, 140), ''];
      const payload = lines.join('\n');
      setTextB(payload);
      QRCode.toDataURL(payload, { width: 280, margin: 2, errorCorrectionLevel: 'M' }).then(setQrDataUrl).catch(() => {});
    } else if (slug === 'gerador-link-whatsapp-br') {
      const digits = (textA || '5511999999999').replace(/\D/g, '');
      const url = `https://wa.me/${digits}${pixRemitOrMsg(epcRemit)}`;
      setTextB(url);
      QRCode.toDataURL(url, { width: 260, margin: 2 }).then(setQrDataUrl).catch(() => {});
    }
  }, [slug, pixKey, pixName, pixCity, pixAmt, pixTxid, epcIban, epcBic, epcRemit, textA]);

  function pixRemitOrMsg(m: string) {
    return m.trim() ? `?text=${encodeURIComponent(m.trim())}` : '';
  }

  /* ============== BRAZIL TOOLS ============== */
  if (slug === 'gerador-validador-cnpj-alfanumerico') {
    const genAlpha = () => {
      const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      let base = '';
      for (let i = 0; i < 8; i++) base += chars[Math.floor(Math.random() * chars.length)];
      base += '0001';
      const dv = calcCnpjDv(base);
      const full = `${base.slice(0, 2)}.${base.slice(2, 5)}.${base.slice(5, 8)}/${base.slice(8, 12)}-${dv}`;
      setTextA(full);
    };
    const clean = textA.toUpperCase().replace(/[^0-9A-Z]/g, '');
    const valid = clean.length === 14 && /^\d{2}$/.test(clean.slice(12)) && calcCnpjDv(clean.slice(0, 12)) === clean.slice(12);
    return (
      <div className="space-y-4">
        <p className="text-xs opacity-75">Follows Receita Federal IN RFB 2.229 (2026) alphanumeric CNPJ Modulo-11 (`ASCII − 48`) algorithm.</p>
        <div className="flex flex-wrap gap-2">
          <input value={textA} onInput={(e) => setTextA(e.currentTarget.value)} className="input-field flex-1 font-mono" placeholder="Ex: 12.ABC.345/0001-XX" />
          <button className="btn-primary text-xs" onClick={genAlpha}>Generate 2026 Alphanumeric CNPJ</button>
          {textA && <button className="btn-secondary text-xs" onClick={() => navigator.clipboard?.writeText?.(textA)}>Copy</button>}
        </div>
        {clean.length > 0 && (
          <div className={`p-3 rounded-xl font-mono text-xs font-bold ${valid ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-500'}`}>
            {valid ? `✓ Valid 2026 CNPJ (${clean.slice(0, 12)}-${clean.slice(12)})` : `✕ Invalid CNPJ check digits (expected ${clean.length >= 12 ? calcCnpjDv(clean.slice(0, 12)) : '14 chars'})`}
          </div>
        )}
      </div>
    );
  }

  if (slug === 'gerador-qr-code-pix' || slug === 'epc-qr-girocode-generator') {
    const isPix = slug === 'gerador-qr-code-pix';
    return (
      <div className="grid md:grid-cols-2 gap-5 items-start">
        <div className="space-y-3 text-xs">
          {isPix ? (
            <>
              <label className="block">Chave Pix (CPF, CNPJ, Email, Telefone, Aleatória)<input value={pixKey} onInput={(e) => setPixKey(e.currentTarget.value)} className="input-field w-full font-mono mt-1" /></label>
              <label className="block">Nome do Beneficiário<input value={pixName} onInput={(e) => setPixName(e.currentTarget.value)} className="input-field w-full mt-1" /></label>
              <label className="block">Cidade<input value={pixCity} onInput={(e) => setPixCity(e.currentTarget.value)} className="input-field w-full mt-1" /></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">Valor (R$, opcional)<input value={pixAmt} onInput={(e) => setPixAmt(e.currentTarget.value)} className="input-field w-full font-mono mt-1" /></label>
                <label className="block">Identificador (TxID)<input value={pixTxid} onInput={(e) => setPixTxid(e.currentTarget.value)} className="input-field w-full font-mono mt-1" /></label>
              </div>
            </>
          ) : (
            <>
              <label className="block">Beneficiary Name (max 70)<input value={pixName} onInput={(e) => setPixName(e.currentTarget.value)} className="input-field w-full mt-1" /></label>
              <label className="block">IBAN<input value={epcIban} onInput={(e) => setEpcIban(e.currentTarget.value)} className="input-field w-full font-mono mt-1" /></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">BIC (optional in EEA)<input value={epcBic} onInput={(e) => setEpcBic(e.currentTarget.value)} className="input-field w-full font-mono mt-1" /></label>
                <label className="block">Amount (EUR)<input value={pixAmt} onInput={(e) => setPixAmt(e.currentTarget.value)} className="input-field w-full font-mono mt-1" /></label>
              </div>
              <label className="block">Remittance Info (max 140)<input value={epcRemit} onInput={(e) => setEpcRemit(e.currentTarget.value)} className="input-field w-full mt-1" /></label>
              <p className="text-[11px] font-mono opacity-70">UTF-8 Payload Size: {new TextEncoder().encode(textB).length} / 331 bytes (EPC069-12 v3.1)</p>
            </>
          )}
          <textarea readOnly value={textB} rows={4} className="input-field w-full font-mono text-[11px]" />
          <div className="flex gap-2">
            <button className="btn-primary text-xs" onClick={() => { navigator.clipboard?.writeText?.(textB); setStatus('Payload copied!'); }}>{isPix ? 'Copiar Pix Copia e Cola' : 'Copy EPC Payload'}</button>
            {qrDataUrl && <a href={qrDataUrl} download={isPix ? 'pix-qrcode.png' : 'sepa-epc-qr.png'} className="btn-secondary text-xs">Download QR PNG</a>}
          </div>
          {status && <p className="text-xs text-emerald-500">{status}</p>}
        </div>
        <div className="flex flex-col items-center justify-center p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white">
          {qrDataUrl && <img src={qrDataUrl} alt="Payment QR" className="w-60 h-60" />}
          <span className="text-xs font-mono text-neutral-700 mt-2">{isPix ? 'BR Code EMVCo · CRC-16 Verified' : 'SEPA GiroCode · EPC069-12 v3.1'}</span>
        </div>
      </div>
    );
  }

  if (['calculadora-salario-liquido-2026', 'calculadora-rescisao-clt', 'calculadora-decimo-terceiro-2026', 'calculadora-ferias-2026', 'simulador-irrf-2026'].includes(slug)) {
    const gross = Math.max(0, numA);
    const inss = calcInss2026(gross);
    const irrf = calcIrrf2026(gross, inss, numC);
    const net = gross - inss - irrf;
    let summary = '';
    if (slug === 'calculadora-salario-liquido-2026') {
      summary = `Bruto: R$ ${gross.toFixed(2)} | INSS 2026: −R$ ${inss.toFixed(2)} | IRRF 2026 (Lei 15.270/2025): −R$ ${irrf.toFixed(2)} → Líquido: R$ ${net.toFixed(2)}`;
    } else if (slug === 'calculadora-decimo-terceiro-2026') {
      const m = Math.min(12, Math.max(1, numB));
      const g13 = (gross / 12) * m;
      const p1 = g13 * 0.5;
      const inss13 = calcInss2026(g13), irrf13 = calcIrrf2026(g13, inss13, numC);
      summary = `13º Bruto (${m}/12): R$ ${g13.toFixed(2)} | 1ª Parcela (sem desc.): R$ ${p1.toFixed(2)} | 2ª Parcela Líquida: R$ ${(g13 - p1 - inss13 - irrf13).toFixed(2)}`;
    } else if (slug === 'calculadora-ferias-2026') {
      const days = Math.min(30, Math.max(5, numB || 30));
      const ferias = (gross / 30) * days;
      const terco = ferias / 3;
      const totalB = ferias + terco;
      const inssF = calcInss2026(totalB), irrfF = calcIrrf2026(totalB, inssF, numC);
      summary = `Férias (${days}d): R$ ${ferias.toFixed(2)} + 1/3: R$ ${terco.toFixed(2)} − INSS R$ ${inssF.toFixed(2)} − IRRF R$ ${irrfF.toFixed(2)} = Líquido R$ ${(totalB - inssF - irrfF).toFixed(2)}`;
    } else if (slug === 'calculadora-rescisao-clt') {
      const months = Math.max(1, numB);
      const aviso = gross * ((30 + Math.min(60, Math.floor(months / 12) * 3)) / 30);
      const dec13 = (gross / 12) * (months % 12 || 12);
      const ferProp = ((gross / 12) * (months % 12 || 12)) * 1.3333;
      const fgtsEst = gross * 0.08 * months;
      const multaFgts = fgtsEst * (flagA ? 0.2 : 0.4);
      summary = `Aviso Prévio: R$ ${aviso.toFixed(2)} + 13º Prop.: R$ ${dec13.toFixed(2)} + Férias+1/3: R$ ${ferProp.toFixed(2)} + Multa FGTS (${flagA ? '20%' : '40%'}): R$ ${multaFgts.toFixed(2)} → Total Est.: R$ ${(aviso + dec13 + ferProp + multaFgts).toFixed(2)}`;
    } else {
      const oldBase = Math.max(0, gross - inss - numC * 189.59);
      const oldIrrf = Math.max(0, oldBase <= 2259.2 ? 0 : oldBase <= 2826.65 ? oldBase * 0.075 - 169.44 : oldBase <= 3751.05 ? oldBase * 0.15 - 381.44 : oldBase <= 4664.68 ? oldBase * 0.225 - 662.77 : oldBase * 0.275 - 896);
      summary = `IRRF Regra Anterior: R$ ${oldIrrf.toFixed(2)}/mês | IRRF 2026 (Isenção R$ 5k): R$ ${irrf.toFixed(2)}/mês → Economia Anual: R$ ${((oldIrrf - irrf) * 13).toFixed(2)}`;
    }
    return (
      <div className="space-y-4 text-xs">
        <div className="grid sm:grid-cols-3 gap-3">
          <label>Salário Bruto (R$)<input type="number" value={numA} onInput={(e) => setNumA(Number(e.currentTarget.value))} className="input-field w-full font-mono mt-1" /></label>
          <label>{slug.includes('ferias') ? 'Dias de Férias' : 'Meses Trabalhados'}<input type="number" value={numB} onInput={(e) => setNumB(Number(e.currentTarget.value))} className="input-field w-full font-mono mt-1" /></label>
          <label>Dependentes<input type="number" min={0} value={numC} onInput={(e) => setNumC(Number(e.currentTarget.value))} className="input-field w-full font-mono mt-1" /></label>
        </div>
        {slug === 'calculadora-rescisao-clt' && (
          <label className="flex items-center gap-2"><input type="checkbox" checked={flagA} onChange={(e) => setFlagA(e.currentTarget.checked)} /> Acordo Mútuo (Multa FGTS 20% em vez de 40%)</label>
        )}
        <div className="p-4 rounded-xl border-2 border-emerald-500/30 bg-emerald-500/5 font-mono text-sm font-bold">{summary}</div>
      </div>
    );
  }

  if (slug === 'gerador-validador-cpf') {
    const genCpf = () => {
      const b = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join('');
      const dv = calcCpfDv(b);
      setTextA(`${b.slice(0, 3)}.${b.slice(3, 6)}.${b.slice(6, 9)}-${dv}`);
    };
    const d = textA.replace(/\D/g, '');
    const valid = d.length === 11 && !/^(\d)\1{10}$/.test(d) && calcCpfDv(d.slice(0, 9)) === d.slice(9);
    const regions = ['RS', 'DF/GO/MS/MT/TO', 'AC/AM/AP/PA/RO/RR', 'CE/MA/PI', 'AL/PB/PE/RN', 'BA/SE', 'MG', 'ES/RJ', 'SP', 'PR/SC'];
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          <input value={textA} onInput={(e) => setTextA(e.currentTarget.value)} className="input-field flex-1 font-mono" placeholder="000.000.000-00" />
          <button className="btn-primary text-xs" onClick={genCpf}>Gerar CPF Válido</button>
        </div>
        {d.length === 11 && (
          <div className={`p-3 rounded-xl font-mono text-xs font-bold ${valid ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>
            {valid ? `✓ CPF Válido · Região Fiscal: ${regions[Number(d[8])]}` : '✕ CPF Inválido (dígitos verificadores incorretos)'}
          </div>
        )}
      </div>
    );
  }

  if (slug === 'leitor-gerador-boleto-febraban') {
    const mod10 = (digits: string) => {
      let sum = 0;
      const rev = digits.split('').reverse();
      rev.forEach((ch, i) => {
        let prod = Number(ch) * (i % 2 === 0 ? 2 : 1);
        sum += prod > 9 ? prod - 9 : prod;
      });
      return (10 - (sum % 10)) % 10;
    };
    const mod11Barcode = (digits43: string) => {
      let sum = 0, w = 2;
      for (let i = digits43.length - 1; i >= 0; i--) { sum += Number(digits43[i]) * w; w = w === 9 ? 2 : w + 1; }
      const dv = 11 - (sum % 11);
      return dv === 0 || dv === 10 || dv === 11 ? 1 : dv;
    };
    const d = textA.replace(/\D/g, '');
    let info = 'Cole os 47 ou 48 dígitos da linha digitável de um boleto bancário ou arrecadação.';
    if (d.length === 47) {
      const bank = d.slice(0, 3);
      const factor = Number(d.slice(33, 37));
      const val = Number(d.slice(37, 47)) / 100;
      // Febraban: the 4-digit factor hit 10000 on 2025-02-22, so the
      // base reset that day and the factor restarts at 1000 (factors
      // below 1000 mean "no fixed due date"). A 4-digit factor is
      // ambiguous between the two bases, so pick the reading closest
      // to today — right for every live boleto, and for expired ones
      // whose old-base date is nearer than the far-future new-base one.
      const base1997 = new Date(Date.UTC(1997, 9, 7));
      const base2025 = new Date(Date.UTC(2025, 1, 22));
      const dueOld = new Date(base1997.getTime() + factor * 86400000);
      const dueNew = new Date(base2025.getTime() + (factor - 1000) * 86400000);
      const now = Date.now();
      const dueDate = Math.abs(dueOld.getTime() - now) <= Math.abs(dueNew.getTime() - now) ? dueOld : dueNew;
      const due = factor >= 1000 ? dueDate.toISOString().slice(0, 10) : 'Sem vencimento fixo';
      const ok1 = mod10(d.slice(0, 9)) === Number(d[9]);
      const ok2 = mod10(d.slice(10, 20)) === Number(d[20]);
      const ok3 = mod10(d.slice(21, 31)) === Number(d[31]);
      const verdict = ok1 && ok2 && ok3 ? '✓ Dígitos verificadores Mod-10 válidos' : `✕ Dígito verificador inválido (campo ${!ok1 ? '1' : !ok2 ? '2' : '3'})`;
      info = `Boleto Bancário (47d) · Banco: ${bank} · Vencimento: ${due} · Valor: R$ ${val.toFixed(2)} · ${verdict}`;
    } else if (d.length === 48) {
      const val = Number((d.slice(4, 11) + d.slice(12, 16))) / 100;
      info = `Guia de Arrecadação / Concessionária (48d) · Segmento: ${d[1]} · Valor Est.: R$ ${val.toFixed(2)} (dígito verificador Mod-11 não validado — guias usam regras por segmento)`;
    }
    // Generator: builds a valid 47-digit linha digitável (Febraban)
    const genBoleto = () => {
      const bank = (bolBank.replace(/\D/g, '') + '000').slice(0, 3);
      const cents = Math.round(Number(bolAmount || 0) * 100);
      const dueDate = new Date(bolDue + 'T00:00:00Z');
      // Febraban factor: days since 1997-10-07. The 4-digit field hit
      // 10000 on 2025-02-22, so from that date the base resets to
      // 2025-02-22 and the factor restarts at 1000 (otherwise the linha
      // grows to 48 digits and no bank will honour it).
      let factor = Math.floor((dueDate.getTime() - Date.UTC(1997, 9, 7)) / 86400000);
      if (factor > 9999) factor = 1000 + Math.floor((dueDate.getTime() - Date.UTC(2025, 1, 22)) / 86400000);
      factor = Math.max(0, factor);
      const free = '0000000000000000000000000'; // 25 digits (bank-specific; zeros = valid structure)
      const noDv = bank + '9' + '0' + String(factor).padStart(4, '0') + String(cents).padStart(10, '0') + free; // 43 digits, DV slot = '0'
      const dv = mod11Barcode(bank + '9' + String(factor).padStart(4, '0') + String(cents).padStart(10, '0') + free);
      const barcode = bank + '9' + dv + String(factor).padStart(4, '0') + String(cents).padStart(10, '0') + free;
      const f1 = bank + '9' + free.slice(0, 5);
      const f2 = free.slice(5, 15);
      const f3 = free.slice(15, 25);
      const linha = `${f1}${mod10(f1)} ${f2}${mod10(f2)} ${f3}${mod10(f3)} ${dv} ${String(factor).padStart(4, '0')}${String(cents).padStart(10, '0')}`;
      return { linha, barcode };
    };
    const gen = bolMode === 'generate' ? genBoleto() : null;
    return (
      <div className="space-y-4 text-xs">
        <div className="flex gap-2">
          <button className={bolMode === 'read' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setBolMode('read')}>Ler boleto</button>
          <button className={bolMode === 'generate' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setBolMode('generate')}>Gerar boleto</button>
        </div>
        {bolMode === 'read' ? (
          <>
            <input value={textA} onInput={(e) => setTextA(e.currentTarget.value)} className="input-field w-full font-mono text-xs" placeholder="Cole a linha digitável (47 ou 48 dígitos)..." />
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 font-mono text-xs">{info}</div>
          </>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <label>Código do banco (3 dígitos)<input value={bolBank} onInput={(e) => setBolBank(e.currentTarget.value)} className="input-field w-full font-mono mt-1" placeholder="001" /></label>
              <label>Valor (R$)<input type="number" step="0.01" value={bolAmount} onInput={(e) => setBolAmount(e.currentTarget.value)} className="input-field w-full font-mono mt-1" /></label>
              <label>Vencimento<input type="date" value={bolDue} onInput={(e) => setBolDue(e.currentTarget.value)} className="input-field w-full font-mono mt-1" /></label>
            </div>
            {gen && (
              <>
                <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 font-mono text-sm break-all">Linha digitável: <strong>{gen.linha}</strong></div>
                <div className="p-4 rounded-xl border font-mono text-xs break-all">Código de barras (44 dígitos): {gen.barcode}</div>
                <p className="text-neutral-500">Dígitos verificadores Mod-10 (campos 1–3) e Mod-11 (código de barras) calculados pela regra Febraban. O campo livre usa zeros — o banco preenche com seus próprios dados (agência/conta/nosso número).</p>
                <button className="btn-primary text-xs" onClick={() => { navigator.clipboard?.writeText?.(gen.linha); setStatus('Linha digitável copiada!'); }}>Copiar linha digitável</button>
                {status && <p className="text-emerald-500">{status}</p>}
              </>
            )}
          </>
        )}
      </div>
    );
  }

  if (slug === 'gerador-link-whatsapp-br') {
    return (
      <div className="grid md:grid-cols-2 gap-4 items-start">
        <div className="space-y-3 text-xs">
          <label className="block">Número WhatsApp com DDI/DDD<input value={textA} onInput={(e) => setTextA(e.currentTarget.value)} className="input-field w-full font-mono mt-1" placeholder="5511999999999" /></label>
          <label className="block">Mensagem Inicial<textarea value={epcRemit} onInput={(e) => setEpcRemit(e.currentTarget.value)} rows={3} className="input-field w-full mt-1" /></label>
          <input readOnly value={textB} className="input-field w-full font-mono text-xs" />
          <div className="flex gap-2">
            <button className="btn-primary text-xs" onClick={() => { navigator.clipboard?.writeText?.(textB); setStatus('Link copiado!'); }}>Copiar Link</button>
            <a href={textB} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs">Testar no WhatsApp</a>
          </div>
          {status && <p className="text-emerald-500">{status}</p>}
        </div>
        <div className="flex justify-center p-5 rounded-xl bg-white border">{qrDataUrl && <img src={qrDataUrl} alt="WhatsApp QR" className="w-52 h-52" />}</div>
      </div>
    );
  }

  /* ============== EU / UK / US / JP / KR / IN 2026 TOOLS ============== */
  if (slug === 'e-invoice-xml-viewer') {
    const parseXml = (raw: string) => {
      const getTag = (t: string) => raw.match(new RegExp(`<(?:[a-z0-9]+:)?${t}[^>]*>([^<]+)<`, 'i'))?.[1]?.trim() || '—';
      const profile = raw.includes('xrechnung') ? 'XRechnung 3.0' : raw.includes('factur-x') || raw.includes('zugferd') ? 'ZUGFeRD / Factur-X (EN 16931)' : raw.includes('Invoice') ? 'UBL 2.1 / CII E-Invoice' : 'XML Document';
      setTextB(`Format/Profile: ${profile}\nInvoice ID: ${getTag('ID')}\nIssue Date: ${getTag('IssueDate') !== '—' ? getTag('IssueDate') : getTag('DateTimeString')}\nCurrency: ${getTag('DocumentCurrencyCode') !== '—' ? getTag('DocumentCurrencyCode') : getTag('InvoiceCurrencyCode')}\nTotal Payable: ${getTag('PayableAmount') !== '—' ? getTag('PayableAmount') : getTag('GrandTotalAmount')}`);
    };
    return (
      <div className="space-y-4">
        <input type="file" accept=".xml,.pdf" onChange={async (e) => {
          const f = e.currentTarget.files?.[0]; if (!f) return;
          const raw = await f.text();
          const xmlMatch = raw.match(/<\?xml[\s\S]*?<\/(?:rsm:CrossIndustryInvoice|ubl:Invoice|Invoice)>/i);
          const xml = xmlMatch ? xmlMatch[0] : raw;
          setTextA(xml.slice(0, 15000)); parseXml(xml);
        }} className="input-field w-full text-xs" />
        {textB && <pre className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 font-mono text-xs whitespace-pre-wrap">{textB}</pre>}
        <textarea value={textA} onInput={(e) => { setTextA(e.currentTarget.value); parseXml(e.currentTarget.value); }} rows={8} className="input-field w-full font-mono text-xs" placeholder="Drop a ZUGFeRD / Factur-X PDF or paste XRechnung / UBL XML here..." />
      </div>
    );
  }

  if (['us-tariff-landed-cost-calculator', 'us-2026-federal-tax-calculator', 'uk-stamp-duty-calculator-2026', 'korea-4-major-insurance-salary-2026', 'canada-2026-income-tax-calculator', 'australia-2026-27-tax-calculator', 'india-marginal-relief-calculator'].includes(slug)) {
    let res = '';
    if (slug === 'us-tariff-landed-cost-calculator') {
      const val = numA, basePct = numB, extraPct = numC;
      const duty = val * ((basePct + extraPct) / 100);
      const mpf = Math.min(634.62, Math.max(32.71, val * 0.003464));
      const hmf = val * 0.00125;
      res = `Customs Value: $${val.toLocaleString()} | Duty (${basePct + extraPct}%): $${duty.toFixed(2)} | MPF: $${mpf.toFixed(2)} | HMF: $${hmf.toFixed(2)} → Total Landed Cost: $${(val + duty + mpf + hmf).toFixed(2)}`;
    } else if (slug === 'us-2026-federal-tax-calculator') {
      const std = flagA ? 32200 : 16100;
      const tx = Math.max(0, numA - std);
      const brackets: [number, number][] = flagA
        ? [[24800, 0.10], [100800, 0.12], [211400, 0.22], [403550, 0.24], [512450, 0.32], [768700, 0.35], [1e12, 0.37]]
        : [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [640600, 0.35], [1e12, 0.37]];
      let tax = 0, prev = 0;
      for (const [lim, r] of brackets) { if (tx <= prev) break; tax += (Math.min(tx, lim) - prev) * r; prev = lim; }
      res = `2026 Taxable Income: $${tx.toLocaleString()} (Std Ded: $${std.toLocaleString()}) → Est. Federal Tax: $${tax.toFixed(2)} (Effective: ${numA ? ((tax / numA) * 100).toFixed(1) : 0}%)`;
    } else if (slug === 'uk-stamp-duty-calculator-2026') {
      const p = numA;
      const bands: [number, number][] = flagA && p <= 500000
        ? [[300000, 0], [500000, 0.05]]
        : [[125000, 0], [250000, 0.02], [925000, 0.05], [1500000, 0.10], [1e12, 0.12]];
      let sdlt = 0, prev = 0;
      for (const [lim, r] of bands) { if (p <= prev) break; sdlt += (Math.min(p, lim) - prev) * r; prev = lim; }
      if (flagB) sdlt += p * 0.05; // Additional property surcharge
      res = `UK 2026/27 SDLT on £${p.toLocaleString()}: £${Math.round(sdlt).toLocaleString()} (${flagA ? 'First-Time Buyer' : 'Standard'}${flagB ? ' + 5% Additional Property' : ''})`;
    } else if (slug === 'korea-4-major-insurance-salary-2026') {
      const m = numA;
      const pen = m * 0.0475, hlth = m * 0.03595, ltc = hlth * 0.1314, emp = m * 0.009;
      const tot = pen + hlth + ltc + emp;
      res = `2026 4대보험 (Monthly ₩${m.toLocaleString()}): Pension ₩${Math.round(pen).toLocaleString()} + Health ₩${Math.round(hlth).toLocaleString()} + LTC ₩${Math.round(ltc).toLocaleString()} + Emp ₩${Math.round(emp).toLocaleString()} = Total Deductions ₩${Math.round(tot).toLocaleString()} → Net Pay (after 4대보험, before income tax): ₩${Math.round(m - tot).toLocaleString()}`;
    } else if (slug === 'canada-2026-income-tax-calculator') {
      const tx = Math.max(0, numA);
      const bands: [number, number][] = [[58523, 0.14], [117045, 0.205], [181440, 0.26], [258482, 0.29], [1e12, 0.33]];
      let tax = 0, prev = 0;
      for (const [lim, r] of bands) { if (tx <= prev) break; tax += (Math.min(tx, lim) - prev) * r; prev = lim; }
      tax = Math.max(0, tax - 16452 * 0.14);
      // Provincial brackets (2026 indexed estimates — verify with the province before filing)
      const provBands: Record<string, [number, number][]> = {
        ON: [[50127, 0.0505], [100251, 0.0915], [150000, 0.1116], [220000, 0.1216], [1e12, 0.1316]],
        BC: [[49235, 0.0506], [98470, 0.077], [113053, 0.105], [137260, 0.1229], [186624, 0.147], [259585, 0.168], [1e12, 0.205]],
        AB: [[151234, 0.10], [181246, 0.12], [220296, 0.13], [296548, 0.14], [1e12, 0.15]],
        QC: [[52775, 0.14], [105545, 0.19], [128500, 0.24], [1e12, 0.2575]],
        MB: [[47900, 0.108], [102000, 0.1275], [1e12, 0.174]],
        SK: [[54654, 0.105], [156714, 0.125], [1e12, 0.145]],
      };
      let provTax = 0;
      if (caProv !== 'FED') {
        let pprev = 0;
        for (const [lim, r] of provBands[caProv]) { if (tx <= pprev) break; provTax += (Math.min(tx, lim) - pprev) * r; pprev = lim; }
      }
      const total = tax + provTax;
      res = caProv === 'FED'
        ? `Canada 2026 Federal Tax (14% base bracket, $16,452 BPA): CAD $${tax.toFixed(2)} (Effective: ${numA ? ((tax / numA) * 100).toFixed(1) : 0}%)`
        : `Canada 2026 — ${caProv}: Federal CAD $${tax.toFixed(2)} + Provincial CAD $${provTax.toFixed(2)} = Total CAD $${total.toFixed(2)} (Effective: ${numA ? ((total / numA) * 100).toFixed(1) : 0}%) · Provincial brackets are 2026 estimates — verify before filing.`;
    } else if (slug === 'australia-2026-27-tax-calculator') {
      const tx = Math.max(0, numA);
      const bands: [number, number][] = [[18200, 0], [45000, 0.15], [135000, 0.30], [190000, 0.37], [1e12, 0.45]];
      let tax = 0, prev = 0;
      for (const [lim, r] of bands) { if (tx <= prev) break; tax += (Math.min(tx, lim) - prev) * r; prev = lim; }
      const med = tx > 26000 ? tx * 0.02 : 0;
      res = `Australia 2026–27 Resident Tax: AUD $${tax.toFixed(2)} + Medicare (2%): $${med.toFixed(2)} → Total: $${(tax + med).toFixed(2)}`;
    } else {
      // India FY 2026-27 Marginal Relief (Sec 156 / 87A ₹12L threshold)
      const inc = Math.max(0, numA);
      const slabs: [number, number][] = [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [1e12, 0.30]];
      let slabTax = 0, prev = 0;
      for (const [lim, r] of slabs) { if (inc <= prev) break; slabTax += (Math.min(inc, lim) - prev) * r; prev = lim; }
      let finalTax = inc <= 1200000 ? 0 : Math.min(slabTax, inc - 1200000);
      const relief = inc > 1200000 ? Math.max(0, slabTax - finalTax) : 0;
      const cess = finalTax * 0.04;
      res = `Income ₹${inc.toLocaleString('en-IN')} | Slab Tax: ₹${Math.round(slabTax).toLocaleString('en-IN')} | Sec 156 Marginal Relief: ₹${Math.round(relief).toLocaleString('en-IN')} | Final Tax + 4% Cess: ₹${Math.round(finalTax + cess).toLocaleString('en-IN')}`;
    }
    return (
      <div className="space-y-4 text-xs">
        <div className="grid sm:grid-cols-3 gap-3">
          <label>Primary Amount / Income / Value<input type="number" value={numA} onInput={(e) => setNumA(Number(e.currentTarget.value))} className="input-field w-full font-mono mt-1" /></label>
          {slug === 'us-tariff-landed-cost-calculator' && (
            <>
              <label>Base HTS Duty %<input type="number" value={numB} onInput={(e) => setNumB(Number(e.currentTarget.value))} className="input-field w-full font-mono mt-1" /></label>
              <label>Additional Tariff %<input type="number" value={numC} onInput={(e) => setNumC(Number(e.currentTarget.value))} className="input-field w-full font-mono mt-1" /></label>
            </>
          )}
        </div>
        {slug === 'canada-2026-income-tax-calculator' && (
          <label className="block max-w-xs">Province / Territory
            <select value={caProv} onChange={(e) => setCaProv(e.currentTarget.value)} className="input-field w-full mt-1">
              <option value="ON">Ontario</option>
              <option value="BC">British Columbia</option>
              <option value="AB">Alberta</option>
              <option value="QC">Quebec</option>
              <option value="MB">Manitoba</option>
              <option value="SK">Saskatchewan</option>
              <option value="FED">Federal only</option>
            </select>
          </label>
        )}
        {slug === 'us-2026-federal-tax-calculator' && <label className="flex items-center gap-2"><input type="checkbox" checked={flagA} onChange={(e) => setFlagA(e.currentTarget.checked)} /> Married Filing Jointly</label>}
        {slug === 'uk-stamp-duty-calculator-2026' && (
          <div className="flex gap-4">
            <label className="flex items-center gap-2"><input type="checkbox" checked={flagA} onChange={(e) => setFlagA(e.currentTarget.checked)} /> First-Time Buyer</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={flagB} onChange={(e) => setFlagB(e.currentTarget.checked)} /> Additional Property (+5%)</label>
          </div>
        )}
        <div className="p-4 rounded-xl border-2 border-emerald-500/30 bg-emerald-500/5 font-mono text-sm font-bold">{res}</div>
      </div>
    );
  }

  if (['iban-validator-calculator', 'wareki-seireki-converter', 'houjin-bangou-validator', 'calcolo-codice-fiscale', 'verificateur-siren-tva-nir', 'bsn-elfproef-validator', 'validador-dni-nie', 'india-gstin-validator-decoder'].includes(slug)) {
    let out = '';
    const v = textA.trim().toUpperCase();
    if (slug === 'wareki-seireki-converter') {
      // Reverse: "Reiwa 7", "R7", "令和7", "H31", "Showa 64" → CE year
      const eraMatch = v.match(/^(R|REIWA|令和|H|HEISEI|平成|S|SHOWA|昭和|T|TAISHO|大正|M|MEIJI|明治)\s*(\d{1,2})/);
      if (eraMatch) {
        const n = Number(eraMatch[2]);
        const base = /^(R|REIWA|令和)/.test(eraMatch[1]) ? 2018 : /^(H|HEISEI|平成)/.test(eraMatch[1]) ? 1988 : /^(S|SHOWA|昭和)/.test(eraMatch[1]) ? 1925 : /^(T|TAISHO|大正)/.test(eraMatch[1]) ? 1911 : 1867;
        const eraName = base === 2018 ? 'Reiwa' : base === 1988 ? 'Heisei' : base === 1925 ? 'Showa' : base === 1911 ? 'Taisho' : 'Meiji';
        out = `${eraName} ${n} = ${base + n} CE`;
      } else {
        const yr = Number(v) || 2026;
        const era = yr >= 2019 ? `令和${yr - 2018}年 (Reiwa ${yr - 2018})` : yr >= 1989 ? `平成${yr - 1988}年 (Heisei ${yr - 1988})` : yr >= 1926 ? `昭和${yr - 1925}年 (Showa ${yr - 1925})` : `Year ${yr}`;
        const eto = ['Monkey', 'Rooster', 'Dog', 'Boar', 'Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Sheep'][yr % 12];
        out = `${yr} CE = ${era} · Zodiac (干支): ${eto} · Try the reverse too: "Reiwa 7" or "R7" → 2025 CE.`;
      }
    } else if (slug === 'iban-validator-calculator') {
      const clean = v.replace(/\s+/g, '');
      if (clean.length >= 15) {
        const rearr = clean.slice(4) + clean.slice(0, 4);
        const numStr = rearr.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
        let rem = 0; for (const ch of numStr) rem = (rem * 10 + Number(ch)) % 97;
        out = rem === 1 ? `✓ Valid IBAN (${clean.slice(0, 2)}, ${clean.length} chars, Mod 97 = 1)` : `✕ Invalid IBAN (Mod 97 remainder = ${rem})`;
      } else out = 'Enter an IBAN (e.g. DE89370400440532013000) to validate via ISO 7064 Mod 97-10.';
    } else if (slug === 'houjin-bangou-validator') {
      const d = v.replace(/^T/, '').replace(/\D/g, '');
      if (d.length === 13) {
        const base = d.slice(1).split('').reverse().map(Number);
        const sum = base.reduce((a, n, i) => a + n * (i % 2 === 0 ? 1 : 2), 0);
        const expected = 9 - (sum % 9);
        out = Number(d[0]) === expected ? `✓ Valid Japan Corporate / T-Number (Check digit ${expected})` : `✕ Invalid check digit (expected ${expected}, got ${d[0]})`;
      } else out = 'Enter a 13-digit 法人番号 or T + 13-digit Qualified Invoice number.';
    } else if (slug === 'bsn-elfproef-validator') {
      const d = v.replace(/\D/g, '');
      if (d.length === 9) {
        const nums = d.split('').map(Number);
        const s = nums.slice(0, 8).reduce((a, n, i) => a + n * (9 - i), 0) - nums[8];
        out = s > 0 && s % 11 === 0 ? '✓ Valid Dutch BSN (passes 11-proef)' : '✕ Invalid BSN (fails 11-proef)';
      } else out = 'Enter a 9-digit Dutch BSN number.';
    } else if (slug === 'validador-dni-nie') {
      const m = v.match(/^([XYZ]?)(\d{7,8})([A-Z]?)$/);
      if (m) {
        const pre = m[1] === 'X' ? '0' : m[1] === 'Y' ? '1' : m[1] === 'Z' ? '2' : '';
        const letters = 'TRWAGMYFPDXBNJZSQVHLCKE';
        const expected = letters[Number(pre + m[2]) % 23];
        out = !m[3] ? `Expected Check Letter: ${expected} → ${m[1]}${m[2]}${expected}` : m[3] === expected ? `✓ Valid DNI/NIE (${v})` : `✕ Invalid letter (expected ${expected})`;
      } else out = 'Enter Spanish DNI (8 digits + letter) or NIE (X/Y/Z + 7 digits + letter).';
    } else if (slug === 'verificateur-siren-tva-nir') {
      const d = v.replace(/\s+/g, '');
      const luhnOk = (num: string) => {
        let sum = 0;
        const rev = num.split('').reverse().map(Number);
        rev.forEach((n, i) => { let x = i % 2 === 1 ? n * 2 : n; sum += x > 9 ? x - 9 : x; });
        return sum % 10 === 0;
      };
      if (/^\d{9}$/.test(d)) {
        if (!luhnOk(d)) { out = `✕ Invalid SIREN ${d} (fails the Luhn check — no such company number)`; }
        else {
          const tva = String((12 + 3 * (Number(d) % 97)) % 97).padStart(2, '0');
          out = `✓ Valid SIREN ${d} (Luhn OK) → French Intra-EU VAT (TVA): FR${tva}${d}`;
        }
      } else if (/^\d{14}$/.test(d)) {
        out = luhnOk(d)
          ? `✓ Valid SIRET ${d} (Luhn OK) · SIREN ${d.slice(0, 9)} · NIC (establishment) ${d.slice(9)}`
          : `✕ Invalid SIRET ${d} (fails the Luhn check)`;
      } else if (/^\d{15}$/.test(d)) {
        const key = 97 - (Number(d.slice(0, 13)) % 97);
        out = Number(d.slice(13)) === key ? `✓ Valid French NIR (Sécu key ${String(key).padStart(2, '0')})` : `✕ Invalid NIR key (expected ${String(key).padStart(2, '0')})`;
      } else out = 'Enter a 9-digit SIREN (validates + computes FR TVA), 14-digit SIRET, or 15-digit NIR (verifies Sécu key).';
    } else if (slug === 'india-gstin-validator-decoder') {
      const gstStates: Record<string, string> = { '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '25': 'Daman and Diu', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '28': 'Andhra Pradesh (pre-2019 code)', '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh', '97': 'Other Territory', '99': 'Centre' };
      if (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v)) {
        const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        let sum = 0;
        for (let i = 0; i < 14; i++) {
          const prod = alphabet.indexOf(v[i]) * (i % 2 === 0 ? 1 : 2);
          sum += Math.floor(prod / 36) + (prod % 36);
        }
        const check = (36 - (sum % 36)) % 36;
        const stateName = gstStates[v.slice(0, 2)] || 'Unknown state code';
        out = alphabet.indexOf(v[14]) === check
          ? `✓ Valid GSTIN · State: ${stateName} (${v.slice(0, 2)}) · PAN: ${v.slice(2, 12)} · Entity #${v[12]} · Check digit OK`
          : `✕ Invalid GSTIN — check digit mismatch (expected ${alphabet[check]}, got ${v[14]}). Structure is right but the number is not a real GSTIN.`;
      } else out = 'Enter a 15-character India GSTIN (e.g. 27AAPFU0939F1ZV).';
    } else {
      // Codice Fiscale inverse decoder
      if (/^[A-Z]{6}\d{2}[ABCDEHLMPRST]\d{2}[A-Z]\d{3}[A-Z]$/.test(v)) {
        const months: Record<string, string> = { A: 'Jan', B: 'Feb', C: 'Mar', D: 'Apr', E: 'May', H: 'Jun', L: 'Jul', M: 'Aug', P: 'Sep', R: 'Oct', S: 'Nov', T: 'Dec' };
        const dayRaw = Number(v.slice(9, 11));
        const sex = dayRaw > 40 ? 'Female' : 'Male';
        const day = dayRaw > 40 ? dayRaw - 40 : dayRaw;
        out = `✓ Valid Codice Fiscale Format · Born: ${day} ${months[v[8]]} '${v.slice(6, 8)} · Sex: ${sex} · Belfiore Code: ${v.slice(11, 15)}`;
      } else out = 'Enter a 16-character Italian Codice Fiscale to decode birth date, sex, and comune code.';
    }
    if (slug === 'calcolo-codice-fiscale') {
      // Generation (omocodia-free): surname/name codes + DOB + place + check char
      const code3 = (word: string, isName: boolean) => {
        const clean = word.toUpperCase().replace(/[^A-Z]/g, '');
        const cons = clean.replace(/[AEIOU]/g, '');
        const vows = clean.replace(/[^AEIOU]/g, '');
        if (isName && cons.length >= 4) return cons[0] + cons[2] + cons[3];
        return (cons + vows + 'XXX').slice(0, 3);
      };
      const months = 'ABCDEHLMPRST';
      const genCf = () => {
        const [y, m, d] = cfDob.split('-').map(Number);
        if (!y || !m || !d) return '';
        const day = cfSex === 'F' ? d + 40 : d;
        const base15 = code3(cfSurname, false) + code3(cfName, true) + String(y).slice(2) + months[m - 1] + String(day).padStart(2, '0') + cfPlace.toUpperCase().padStart(4, '0').slice(0, 4);
        const oddMap: Record<string, number> = { '0': 1, '1': 0, '2': 5, '3': 7, '4': 9, '5': 13, '6': 15, '7': 17, '8': 19, '9': 21, A: 1, B: 0, C: 5, D: 7, E: 9, F: 13, G: 15, H: 17, I: 19, J: 21, K: 2, L: 4, M: 18, N: 20, O: 11, P: 3, Q: 6, R: 8, S: 12, T: 14, U: 16, V: 10, W: 22, X: 25, Y: 24, Z: 23 };
        let sum = 0;
        for (let i = 0; i < 15; i++) {
          const ch = base15[i];
          sum += i % 2 === 0 ? oddMap[ch] : /\d/.test(ch) ? Number(ch) : ch.charCodeAt(0) - 65;
        }
        return base15 + String.fromCharCode(65 + (sum % 26));
      };
      const gen = cfMode === 'generate' ? genCf() : '';
      return (
        <div className="space-y-4 text-xs">
          <div className="flex gap-2">
            <button className={cfMode === 'decode' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setCfMode('decode')}>Decode / validate</button>
            <button className={cfMode === 'generate' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setCfMode('generate')}>Generate</button>
          </div>
          {cfMode === 'decode' ? (
            <>
              <input value={textA} onInput={(e) => setTextA(e.currentTarget.value)} className="input-field w-full font-mono text-sm" placeholder="Enter a 16-character Codice Fiscale..." />
              <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 font-mono text-xs font-bold">{out}</div>
            </>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label>Surname<input value={cfSurname} onInput={(e) => setCfSurname(e.currentTarget.value)} className="input-field w-full mt-1" /></label>
                <label>First name<input value={cfName} onInput={(e) => setCfName(e.currentTarget.value)} className="input-field w-full mt-1" /></label>
                <label>Date of birth<input type="date" value={cfDob} onInput={(e) => setCfDob(e.currentTarget.value)} className="input-field w-full mt-1" /></label>
                <label>Sex<select value={cfSex} onChange={(e) => setCfSex(e.currentTarget.value as 'M' | 'F')} className="input-field w-full mt-1"><option value="M">Male</option><option value="F">Female</option></select></label>
                <label className="sm:col-span-2">Place of birth — Belfiore code (4 chars, e.g. H501 Roma, A001 Milano, F205 Napoli)<input value={cfPlace} onInput={(e) => setCfPlace(e.currentTarget.value)} className="input-field w-full font-mono mt-1" maxLength={4} /></label>
              </div>
              {gen && <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 font-mono text-base font-bold">Codice Fiscale: {gen}</div>}
              <p className="text-neutral-500">Generated with the official algorithm (surname/name consonant rules, month letters, +40 for women, check character). Omocodia substitutions are not applied — rare collisions get a letter-substituted variant from the Agenzia delle Entrate.</p>
              {gen && <button className="btn-primary text-xs" onClick={() => { navigator.clipboard?.writeText?.(gen); setStatus('Copied!'); }}>Copy</button>}
              {status && <p className="text-emerald-500">{status}</p>}
            </>
          )}
        </div>
      );
    }
    return (
      <div className="space-y-4">
        <input value={textA} onInput={(e) => setTextA(e.currentTarget.value)} className="input-field w-full font-mono text-sm" placeholder={`Enter value for ${name}...`} />
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 font-mono text-xs font-bold">{out}</div>
      </div>
    );
  }

  /* ============== 2025-2026 AI, CREATOR & DEV TOOLS ============== */
  if (slug === 'llm-token-cost-calculator') {
    const tokens = Math.max(1, Math.round(llmText.length / 3.8));
    const mult = batchMode ? 0.5 : 1.0;
    const models = [
      { m: 'GPT-4o mini', inP: 0.15, outP: 0.60 },
      { m: 'GPT-4o', inP: 2.50, outP: 10.00 },
      { m: 'Claude Haiku 5.5', inP: 0.10, outP: 0.50 },
      { m: 'Gemini 3.1 Flash-Lite', inP: 0.25, outP: 1.50 },
      { m: 'Gemini 3.8 Flash', inP: 0.75, outP: 3.75 },
      { m: 'Claude Sonnet 5.5', inP: 2.00, outP: 10.00 },
      { m: 'Gemini 3.1 Pro', inP: 2.00, outP: 12.00 },
      { m: 'Claude Opus 5.5', inP: 4.00, outP: 20.00 },
    ];
    return (
      <div className="space-y-4 text-xs">
        <textarea value={llmText} onInput={(e) => setLlmText(e.currentTarget.value)} rows={6} className="input-field w-full font-mono text-xs" />
        <div className="flex flex-wrap gap-4 items-center">
          <span className="font-mono font-bold">Est. Input Tokens: {tokens.toLocaleString()}</span>
          <label>Expected Output Tokens: <input type="number" value={outTokens} onInput={(e) => setOutTokens(Number(e.currentTarget.value))} className="input-field w-28 ml-1 font-mono" /></label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={batchMode} onChange={(e) => setBatchMode(e.currentTarget.checked)} /> Batch API (50% off)</label>
        </div>
        <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-xl">
          <table className="w-full text-xs">
            <thead className="bg-neutral-100 dark:bg-neutral-900"><tr><th className="p-2 text-left">2026 Model</th><th className="p-2 text-right">Input / 1M</th><th className="p-2 text-right">Output / 1M</th><th className="p-2 text-right">Est. Request Cost</th></tr></thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 font-mono">
              {models.map((x) => {
                const cost = ((tokens / 1e6) * x.inP + (outTokens / 1e6) * x.outP) * mult;
                return <tr key={x.m}><td className="p-2 font-sans font-semibold">{x.m}</td><td className="p-2 text-right">${(x.inP * mult).toFixed(2)}</td><td className="p-2 text-right">${(x.outP * mult).toFixed(2)}</td><td className="p-2 text-right text-emerald-600 dark:text-emerald-400">${cost.toFixed(6)}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (slug === 'mcp-config-builder') {
    const obj = mcpTarget === 'claude'
      ? { mcpServers: { [mcpName || 'my-server']: { command: mcpCmd, args: mcpArgs.split(/\s+/).filter(Boolean) } } }
      : { servers: { [mcpName || 'my-server']: { type: 'stdio', command: mcpCmd, args: mcpArgs.split(/\s+/).filter(Boolean) } } };
    const json = JSON.stringify(obj, null, 2);
    return (
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap gap-2">
          <button className={mcpTarget === 'claude' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setMcpTarget('claude')}>Claude Desktop / Cursor (.mcp.json)</button>
          <button className={mcpTarget === 'vscode' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setMcpTarget('vscode')}>VS Code (.vscode/mcp.json)</button>
        </div>
        <div className="grid sm:grid-cols-3 gap-2">
          <input value={mcpName} onInput={(e) => setMcpName(e.currentTarget.value)} className="input-field font-mono" placeholder="Server Name" />
          <input value={mcpCmd} onInput={(e) => setMcpCmd(e.currentTarget.value)} className="input-field font-mono" placeholder="Command (npx/uvx/node)" />
          <input value={mcpArgs} onInput={(e) => setMcpArgs(e.currentTarget.value)} className="input-field font-mono" placeholder="Space-separated args" />
        </div>
        <pre className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-950 text-emerald-400 font-mono overflow-auto">{json}</pre>
        <button className="btn-primary text-xs" onClick={() => dlText(json, mcpTarget === 'claude' ? 'mcp.json' : 'vscode-mcp.json', 'application/json')}>Download JSON Config</button>
      </div>
    );
  }

  if (slug === 'llms-txt-generator-validator') {
    const sample = textA || `# My Product\n\n> Concise summary of what this site offers for AI assistants.\n\n## Docs\n- [Quickstart](https://example.com/docs): Getting started guide\n- [API Reference](https://example.com/api): REST endpoints`;
    const hasH1 = /^#\s+.+/m.test(sample);
    const hasQuote = /^>\s+.+/m.test(sample);
    const links = (sample.match(/^- \[.+?\]\(https?:\/\/.+?\)/gm) || []).length;
    return (
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap gap-2">
          <span className={`px-2.5 py-1 rounded font-mono ${hasH1 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>{hasH1 ? '✓ H1 Title' : '✕ Missing H1'}</span>
          <span className={`px-2.5 py-1 rounded font-mono ${hasQuote ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>{hasQuote ? '✓ > Summary' : '! Add > Summary'}</span>
          <span className="px-2.5 py-1 rounded font-mono bg-sky-500/15 text-sky-500">{links} Indexed Link(s)</span>
          <button className="btn-primary text-xs ml-auto" onClick={() => dlText(sample, 'llms.txt')}>Download llms.txt</button>
        </div>
        <textarea value={sample} onInput={(e) => setTextA(e.currentTarget.value)} rows={12} className="input-field w-full font-mono text-xs" />
      </div>
    );
  }

  if (slug === 'reels-tiktok-shorts-safe-zone') {
    const topPx = szPlatform === 'shorts' ? 380 : szPlatform === 'reels' ? 180 : 150;
    const botPx = szPlatform === 'tiktok' ? 380 : 340;
    const rightPx = 140;
    // Batch 31: the tool only previewed — there was no export, and a
    // landscape upload was silently centre-cropped by object-cover. Export
    // draws the same 1080×1920 composition (cover-fit + overlay zones +
    // labels) to a PNG, and the note below says the crop out loud.
    const exportSafeZone = async () => {
      if (!szImgUrl) return;
      const img = new Image();
      img.src = szImgUrl;
      await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('Could not load the image.')); });
      const W = 1080, H = 1920;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, W, H);
      const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const sw = W / scale, sh = H / scale;
      ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, W, H);
      const drawZone = (x: number, y: number, w: number, h: number, fill: string, stroke: string, label: string) => {
        ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#ffffff'; ctx.font = '600 34px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(label, x + w / 2, y + h / 2 + 12);
      };
      drawZone(0, 0, W, topPx, 'rgba(244,63,94,0.40)', '#fb7185', `Top UI (${topPx}px)`);
      drawZone(0, H - botPx, W, botPx, 'rgba(244,63,94,0.40)', '#fb7185', `Captions / Nav (${botPx}px)`);
      drawZone(W - rightPx, topPx, rightPx, H - topPx - botPx, 'rgba(245,158,11,0.35)', '#fbbf24', 'Icons');
      // Burn the caption/signature into the export (zones stay as drawn).
      await preloadCaptionDrawing(caption);
      drawCaptionOnCanvas(ctx, caption, W, H);
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `safe-zone_${szPlatform}_1080x1920.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    return (
      <div className="grid md:grid-cols-2 gap-4 items-start text-xs">
        <div className="space-y-3">
          <input type="file" accept="image/*" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) setSzImgUrl(URL.createObjectURL(f)); }} className="input-field w-full" />
          <div className="flex flex-wrap gap-2">
            {(['all', 'reels', 'tiktok', 'shorts'] as const).map((p) => (
              <button key={p} className={szPlatform === p ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setSzPlatform(p)}>{p.toUpperCase()}</button>
            ))}
          </div>
          <p className="opacity-75">Red shaded zones indicate where captions, likes, profile icons, or search bars overlap on 1080×1920 vertical video. Keep vital text inside the green safe box.</p>
          <p className="opacity-75">The preview is a 9:16 crop — a landscape photo is centre-cropped to fill the frame, exactly as the export does.</p>
          <button type="button" disabled={!szImgUrl} className="btn-primary text-xs" onClick={exportSafeZone}>Export 1080×1920 PNG with safe zones</button>
          {szImgUrl && <CaptionControls caption={caption} onChange={setCaption} />}
        </div>
        <div ref={szWrapRef} className="relative mx-auto w-[240px] h-[426px] rounded-2xl overflow-hidden border-2 border-neutral-800 bg-neutral-900">
          {szImgUrl && <img src={szImgUrl} alt="Preview" className="w-full h-full object-cover" />}
          <div style={{ height: `${(topPx / 1920) * 100}%` }} className="absolute top-0 inset-x-0 bg-rose-500/40 border-b border-rose-400 text-[10px] text-white text-center pt-1 font-mono">Top UI ({topPx}px)</div>
          <div style={{ height: `${(botPx / 1920) * 100}%` }} className="absolute bottom-0 inset-x-0 bg-rose-500/40 border-t border-rose-400 text-[10px] text-white flex items-center justify-center font-mono">Captions / Nav ({botPx}px)</div>
          <div style={{ width: `${(rightPx / 1080) * 100}%`, top: `${(topPx / 1920) * 100}%`, bottom: `${(botPx / 1920) * 100}%` }} className="absolute right-0 bg-amber-500/35 border-l border-amber-400 text-[9px] text-white flex items-center justify-center font-mono">Icons</div>
          {szImgUrl && <CaptionDragChip caption={caption} onChange={setCaption} containerRef={szWrapRef} />}
        </div>
      </div>
    );
  }

  if (slug === 'local-llm-vram-calculator') {
    const paramsB = Math.max(1, numA || 8);
    const quantBits = Math.max(2, numB || 4);
    const ctxK = Math.max(2, numC || 8);
    const weightsGb = paramsB * (quantBits / 8);
    const kvGb = paramsB * (ctxK / 32) * 0.18;
    const overheadGb = 0.55 + 0.08 * paramsB;
    const totalGb = weightsGb + kvGb + overheadGb;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid sm:grid-cols-3 gap-3">
          <label>Model Size (Billions, e.g. 8, 32, 70)<input type="number" value={paramsB} onInput={(e) => setNumA(Number(e.currentTarget.value))} className="input-field w-full font-mono mt-1" /></label>
          <label>Quantization (Bits: 4=Q4, 8=Q8, 16=FP16)<input type="number" value={quantBits} onInput={(e) => setNumB(Number(e.currentTarget.value))} className="input-field w-full font-mono mt-1" /></label>
          <label>Context Window (K tokens)<input type="number" value={ctxK} onInput={(e) => setNumC(Number(e.currentTarget.value))} className="input-field w-full font-mono mt-1" /></label>
        </div>
        <div className="p-4 rounded-xl border-2 border-emerald-500/30 bg-emerald-500/5 font-mono text-sm font-bold">
          Weights: {weightsGb.toFixed(1)} GB + KV Cache: {kvGb.toFixed(1)} GB + Overhead: {overheadGb.toFixed(1)} GB → Total VRAM Needed: {totalGb.toFixed(1)} GB
        </div>
      </div>
    );
  }

  if (slug === 'webgpu-device-benchmark') {
    const probe = async () => {
      const gpu = (navigator as any).gpu;
      if (!gpu) return setStatus('WebGPU not enabled in this browser. Hardware acceleration falls back to WebGL2.');
      const ad = await gpu.requestAdapter();
      if (!ad) return setStatus('No WebGPU adapter available on this device.');
      const lim = ad.limits;
      setStatus(`WebGPU Ready! Max Buffer: ${Math.round((lim.maxBufferSize || 0) / (1024 * 1024))} MB · Max Texture 2D: ${lim.maxTextureDimension2D}px · Threads: ${navigator.hardwareConcurrency || 'N/A'} · Memory: ${(navigator as any).deviceMemory || 'N/A'} GB`);
    };
    return (
      <div className="space-y-4">
        <button className="btn-primary text-xs" onClick={probe}>Run Local Hardware & GPU Readiness Check</button>
        {status && <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 font-mono text-xs">{status}</div>}
      </div>
    );
  }

  if (slug === 'social-thread-grapheme-counter' || slug === 'linkedin-post-formatter') {
    const segs = typeof Intl !== 'undefined' && (Intl as any).Segmenter
      ? Array.from(new (Intl as any).Segmenter('en', { granularity: 'grapheme' }).segment(textA)).length
      : Array.from(textA).length;
    const toBold = (s: string) => s.replace(/[A-Za-z0-9]/g, (c) => {
      const code = c.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(0x1D5D4 + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(0x1D5EE + (code - 97));
      return String.fromCodePoint(0x1D7EC + (code - 48));
    });
    return (
      <div className="space-y-4 text-xs">
        <textarea value={textA} onInput={(e) => setTextA(e.currentTarget.value)} rows={7} className="input-field w-full text-sm" placeholder="Write your Bluesky, Threads, X, or LinkedIn post here..." />
        <div className="flex flex-wrap gap-2 font-mono">
          <span className={`px-2.5 py-1 rounded ${segs <= 300 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>Bluesky: {segs}/300</span>
          <span className={`px-2.5 py-1 rounded ${segs <= 280 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>X: {segs}/280</span>
          <span className={`px-2.5 py-1 rounded ${segs <= 500 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>Threads: {segs}/500</span>
          <span className="px-2.5 py-1 rounded bg-sky-500/15 text-sky-500">LinkedIn: {segs}/3000</span>
        </div>
        {slug === 'linkedin-post-formatter' && (
          <div className="space-y-2">
            <button className="btn-primary text-xs" onClick={() => setTextA(toBold(textA))}>Convert to Unicode Bold</button>
            <div className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900">
              <div className="text-[10px] font-mono uppercase opacity-60 mb-1">Mobile "See More" Fold Preview (~140 chars)</div>
              <p className="text-sm">{textA.slice(0, 140)}{textA.length > 140 ? ' ...see more' : ''}</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  return <div className="p-4 text-xs opacity-70">{name} ready.</div>;
}
