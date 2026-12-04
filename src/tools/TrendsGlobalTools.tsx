import { useState, useRef, useEffect } from 'preact/hooks';
import QRCode from 'qrcode';
import { ToolDef } from '../data/tools';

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

  /* LLM Token & Cost */
  const [llmText, setLlmText] = useState('Paste your prompt or document here to estimate tokens and 2026 API costs across Claude 5.5, Gemini 3.1/3.8, and GPT-5.6.');
  const [outTokens, setOutTokens] = useState(1000);
  const [batchMode, setBatchMode] = useState(false);

  /* Safe Zone Checker */
  const [szPlatform, setSzPlatform] = useState<'all' | 'reels' | 'tiktok' | 'shorts'>('all');
  const [szImgUrl, setSzImgUrl] = useState('');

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
    const d = textA.replace(/\D/g, '');
    let info = 'Cole os 47 ou 48 dígitos da linha digitável de um boleto bancário ou arrecadação.';
    if (d.length === 47) {
      const bank = d.slice(0, 3);
      const factor = Number(d.slice(33, 37));
      const val = Number(d.slice(37, 47)) / 100;
      const baseDate = new Date(Date.UTC(1997, 9, 7));
      const due = factor >= 1000 ? new Date(baseDate.getTime() + factor * 86400000).toISOString().slice(0, 10) : 'Sem vencimento fixo';
      info = `Boleto Bancário (47d) · Banco: ${bank} · Vencimento: ${due} · Valor: R$ ${val.toFixed(2)}`;
    } else if (d.length === 48) {
      const val = Number((d.slice(4, 11) + d.slice(12, 16))) / 100;
      info = `Guia de Arrecadação / Concessionária (48d) · Segmento: ${d[1]} · Valor Est.: R$ ${val.toFixed(2)}`;
    }
    return (
      <div className="space-y-4">
        <input value={textA} onInput={(e) => setTextA(e.currentTarget.value)} className="input-field w-full font-mono text-xs" placeholder="Cole a linha digitável (47 ou 48 dígitos)..." />
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 font-mono text-xs">{info}</div>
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
      res = `2026 4대보험 (Monthly ₩${m.toLocaleString()}): Pension ₩${Math.round(pen).toLocaleString()} + Health ₩${Math.round(hlth).toLocaleString()} + LTC ₩${Math.round(ltc).toLocaleString()} + Emp ₩${Math.round(emp).toLocaleString()} = Total Deductions ₩${Math.round(tot).toLocaleString()}`;
    } else if (slug === 'canada-2026-income-tax-calculator') {
      const tx = Math.max(0, numA);
      const bands: [number, number][] = [[58523, 0.14], [117045, 0.205], [181440, 0.26], [258482, 0.29], [1e12, 0.33]];
      let tax = 0, prev = 0;
      for (const [lim, r] of bands) { if (tx <= prev) break; tax += (Math.min(tx, lim) - prev) * r; prev = lim; }
      tax = Math.max(0, tax - 16452 * 0.14);
      res = `Canada 2026 Federal Tax (14% base bracket, $16,452 BPA): CAD $${tax.toFixed(2)} (Effective: ${tx ? ((tax / tx) * 100).toFixed(1) : 0}%)`;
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
      const yr = Number(v) || 2026;
      const era = yr >= 2019 ? `令和${yr - 2018}年 (Reiwa ${yr - 2018})` : yr >= 1989 ? `平成${yr - 1988}年 (Heisei ${yr - 1988})` : yr >= 1926 ? `昭和${yr - 1925}年 (Showa ${yr - 1925})` : `Year ${yr}`;
      const eto = ['Monkey', 'Rooster', 'Dog', 'Boar', 'Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Sheep'][yr % 12];
      out = `${yr} CE = ${era} · Zodiac (干支): ${eto}`;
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
      if (/^\d{9}$/.test(d)) {
        const tva = String((12 + 3 * (Number(d) % 97)) % 97).padStart(2, '0');
        out = `SIREN ${d} → French Intra-EU VAT (TVA): FR${tva}${d}`;
      } else if (/^\d{15}$/.test(d)) {
        const key = 97 - (Number(d.slice(0, 13)) % 97);
        out = Number(d.slice(13)) === key ? `✓ Valid French NIR (Sécu key ${String(key).padStart(2, '0')})` : `✕ Invalid NIR key (expected ${String(key).padStart(2, '0')})`;
      } else out = 'Enter a 9-digit SIREN (computes FR TVA) or 15-digit NIR (verifies Sécu key).';
    } else if (slug === 'india-gstin-validator-decoder') {
      if (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v)) {
        out = `✓ Valid GSTIN Structure · State Code: ${v.slice(0, 2)} · PAN: ${v.slice(2, 12)} · Entity #${v[12]}`;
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
        <div className="flex gap-2">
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
        </div>
        <div className="relative mx-auto w-[240px] h-[426px] rounded-2xl overflow-hidden border-2 border-neutral-800 bg-neutral-900">
          {szImgUrl && <img src={szImgUrl} alt="Preview" className="w-full h-full object-cover" />}
          <div style={{ height: `${(topPx / 1920) * 100}%` }} className="absolute top-0 inset-x-0 bg-rose-500/40 border-b border-rose-400 text-[10px] text-white text-center pt-1 font-mono">Top UI ({topPx}px)</div>
          <div style={{ height: `${(botPx / 1920) * 100}%` }} className="absolute bottom-0 inset-x-0 bg-rose-500/40 border-t border-rose-400 text-[10px] text-white flex items-center justify-center font-mono">Captions / Nav ({botPx}px)</div>
          <div style={{ width: `${(rightPx / 1080) * 100}%`, top: `${(topPx / 1920) * 100}%`, bottom: `${(botPx / 1920) * 100}%` }} className="absolute right-0 bg-amber-500/35 border-l border-amber-400 text-[9px] text-white flex items-center justify-center font-mono">Icons</div>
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
