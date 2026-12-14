// Invoice Generator (batch 96, 2026-12-13) — full generic invoice maker,
// built to cover every feature Jellykit's invoice-generator lists, in our
// own code/UI: logo, 3 templates, accent colour, seller/client tax IDs,
// multiple + tax-inclusive taxes, per-line discount and tax, overall
// discount, shipping, amount paid + balance due, 150+ currencies,
// total in words (international + Indian), UPI/payment-link QR,
// signature (upload or draw), Paid/Unpaid/Partial stamp, custom fields,
// autosave, saved invoices, reusable clients/items, auto next number,
// JSON backup/restore, CSV export, PDF download and print.
// Everything stays in this browser (localStorage); nothing is uploaded.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { downloadBlob, downloadBytes, escapeHtml } from '../lib/sanitize';

type Item = { desc: string; detail: string; qty: number; unit: string; rate: number; discPct: number; taxPct: string };
type Tax = { name: string; rate: number };
type CustomField = { label: string; value: string };
type Invoice = {
  title: string; number: string; reference: string; issueDate: string; dueDate: string; terms: string;
  currency: string; template: 'classic' | 'minimal' | 'bold'; accent: string;
  logo: string; signature: string; signName: string;
  seller: string; sellerAddr: string; sellerEmail: string; sellerPhone: string; sellerTaxLabel: string; sellerTaxId: string;
  client: string; clientAddr: string; clientEmail: string; clientPhone: string; clientTaxLabel: string; clientTaxId: string;
  shipTo: string; showShipTo: boolean;
  items: Item[]; taxes: Tax[]; taxInclusive: boolean;
  discountKind: 'pct' | 'fixed'; discountValue: number;
  shipping: number; shippingTaxed: boolean; amountPaid: number;
  stamp: 'auto' | 'none' | 'paid' | 'unpaid' | 'partial';
  upiId: string; paymentLink: string; paymentNote: string;
  notes: string; termsText: string; wordsStyle: 'international' | 'indian';
  customFields: CustomField[];
};

const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (iso: string, days: number) => {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

function blankInvoice(number = 'INV-001'): Invoice {
  return {
    title: 'Invoice', number, reference: '', issueDate: today(), dueDate: plusDays(today(), 30), terms: '30',
    currency: 'INR', template: 'classic', accent: '#2563eb', logo: '', signature: '', signName: '',
    seller: '', sellerAddr: '', sellerEmail: '', sellerPhone: '', sellerTaxLabel: 'GSTIN', sellerTaxId: '',
    client: '', clientAddr: '', clientEmail: '', clientPhone: '', clientTaxLabel: 'GSTIN', clientTaxId: '',
    shipTo: '', showShipTo: false,
    items: [{ desc: '', detail: '', qty: 1, unit: '', rate: 0, discPct: 0, taxPct: '' }],
    taxes: [{ name: 'CGST', rate: 9 }, { name: 'SGST', rate: 9 }],
    taxInclusive: false, discountKind: 'pct', discountValue: 0,
    shipping: 0, shippingTaxed: false, amountPaid: 0, stamp: 'auto',
    upiId: '', paymentLink: '', paymentNote: '', notes: '', termsText: '',
    wordsStyle: 'indian', customFields: [],
  };
}

const LS_CURRENT = 'zp-invoice-current-v1';
const LS_SAVED = 'zp-invoice-saved-v1';
const LS_CLIENTS = 'zp-invoice-clients-v1';
const LS_ITEMS = 'zp-invoice-items-v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}

// ---------- money + words ----------
function currencyList(): string[] {
  try {
    const list = (Intl as any).supportedValuesOf?.('currency') as string[] | undefined;
    if (list && list.length > 100) return list;
  } catch { /* fall through */ }
  return ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'AUD', 'CAD', 'JPY', 'CNY', 'CHF', 'NZD', 'ZAR', 'BDT', 'PKR', 'LKR', 'NPR'];
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function under1000(n: number): string {
  const parts: string[] = [];
  if (n >= 100) { parts.push(ONES[Math.floor(n / 100)] + ' Hundred'); n %= 100; }
  if (n >= 20) { parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '')); }
  else if (n > 0) parts.push(ONES[n]);
  return parts.join(' ');
}
export function amountInWords(amount: number, style: 'international' | 'indian', currency: string): string {
  const neg = amount < 0;
  const abs = Math.abs(amount);
  const whole = Math.floor(abs);
  const cents = Math.round((abs - whole) * 100);
  let words = '';
  if (whole === 0) words = 'Zero';
  else if (style === 'indian') {
    const scales: Array<[number, string]> = [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand']];
    let n = whole;
    const parts: string[] = [];
    for (const [v, name] of scales) {
      if (n >= v) { parts.push(under1000(Math.floor(n / v)) + ' ' + name); n %= v; }
    }
    if (n > 0) parts.push(under1000(n));
    words = parts.join(' ');
  } else {
    const scales: Array<[number, string]> = [[1e12, 'Trillion'], [1e9, 'Billion'], [1e6, 'Million'], [1000, 'Thousand']];
    let n = whole;
    const parts: string[] = [];
    for (const [v, name] of scales) {
      if (n >= v) { parts.push(under1000(Math.floor(n / v)) + ' ' + name); n %= v; }
    }
    if (n > 0) parts.push(under1000(n));
    words = parts.join(' ');
  }
  const sub = currency === 'INR' ? 'Paise' : 'Cents';
  return `${neg ? 'Minus ' : ''}${currency} ${words}${cents ? ` and ${under1000(cents)} ${sub}` : ''} Only`;
}

// ---------- totals ----------
export type Totals = {
  lineNet: number[]; subtotal: number; lineDiscount: number;
  overallDiscount: number; taxable: number;
  taxBreakdown: Array<{ name: string; rate: number; amount: number }>;
  taxTotal: number; shipping: number; total: number; paid: number; balance: number;
};

export function computeTotals(inv: Invoice): Totals {
  const globalRate = inv.taxes.reduce((a, t) => a + (Number(t.rate) || 0), 0);
  let subtotal = 0; // after line discounts, before overall discount, tax-exclusive base
  let lineDiscount = 0;
  const lineBase: number[] = [];
  const lineTaxRate: number[] = [];
  for (const it of inv.items) {
    const gross = (Number(it.qty) || 0) * (Number(it.rate) || 0);
    const disc = gross * ((Number(it.discPct) || 0) / 100);
    lineDiscount += disc;
    const afterDisc = gross - disc;
    const rate = it.taxPct.trim() === '' ? globalRate : Number(it.taxPct) || 0;
    lineTaxRate.push(rate);
    // Tax-inclusive rates: strip the tax out to get the taxable base.
    const base = inv.taxInclusive && rate > 0 ? afterDisc / (1 + rate / 100) : afterDisc;
    lineBase.push(base);
    subtotal += base;
  }
  const overallDiscount = inv.discountKind === 'pct'
    ? subtotal * ((Number(inv.discountValue) || 0) / 100)
    : Math.min(Number(inv.discountValue) || 0, subtotal);
  const taxable = subtotal - overallDiscount;
  const shipBase = inv.shippingTaxed ? Number(inv.shipping) || 0 : 0;
  // Overall discount + taxed shipping are spread over lines in proportion
  // to each line's base, so per-line tax rates stay correct.
  const breakdownMap = new Map<string, { name: string; rate: number; amount: number }>();
  let taxTotal = 0;
  inv.items.forEach((it, i) => {
    const share = subtotal > 0 ? lineBase[i] / subtotal : 0;
    const lineTaxable = lineBase[i] - overallDiscount * share + shipBase * share;
    if (it.taxPct.trim() !== '') {
      const rate = Number(it.taxPct) || 0;
      const amt = lineTaxable * rate / 100;
      taxTotal += amt;
      const key = `Line tax ${rate}%`;
      const cur = breakdownMap.get(key) || { name: key, rate, amount: 0 };
      cur.amount += amt; breakdownMap.set(key, cur);
    } else {
      for (const t of inv.taxes) {
        const amt = lineTaxable * (Number(t.rate) || 0) / 100;
        taxTotal += amt;
        const key = `${t.name} ${t.rate}%`;
        const cur = breakdownMap.get(key) || { name: t.name, rate: Number(t.rate) || 0, amount: 0 };
        cur.amount += amt; breakdownMap.set(key, cur);
      }
    }
  });
  const shipping = Number(inv.shipping) || 0;
  const total = taxable + taxTotal + shipping;
  const paid = Number(inv.amountPaid) || 0;
  return {
    lineNet: lineBase, subtotal, lineDiscount, overallDiscount, taxable,
    taxBreakdown: [...breakdownMap.values()].filter((t) => Math.abs(t.amount) > 0.0001 || t.rate > 0),
    taxTotal, shipping, total, paid, balance: total - paid,
  };
}

function nextNumber(num: string): string {
  const m = num.match(/^(.*?)(\d+)(\D*)$/);
  if (!m) return num + '-2';
  const next = String(parseInt(m[2], 10) + 1).padStart(m[2].length, '0');
  return m[1] + next + m[3];
}

function fmtDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------- printable HTML (preview + print share this exact markup) ----------
function stampText(inv: Invoice, t: Totals): string {
  if (inv.stamp === 'none') return '';
  if (inv.stamp !== 'auto') return inv.stamp.toUpperCase();
  if (t.total > 0 && t.balance <= 0.005) return 'PAID';
  if (t.paid > 0) return 'PARTIAL';
  return 'UNPAID';
}

function invoiceHtml(inv: Invoice, t: Totals, qr: string, fmt: (n: number) => string): string {
  const e = escapeHtml;
  const accent = /^#[0-9a-fA-F]{6}$/.test(inv.accent) ? inv.accent : '#2563eb';
  const stamp = stampText(inv, t);
  const stampColor = stamp === 'PAID' ? '#15803d' : stamp === 'PARTIAL' ? '#b45309' : '#b91c1c';
  const headStyle = inv.template === 'bold'
    ? `background:${accent};color:#fff;padding:22px 26px;border-radius:10px`
    : inv.template === 'minimal'
      ? `border-bottom:2px solid ${accent};padding:6px 2px 14px`
      : `border-top:8px solid ${accent};padding:16px 2px 6px`;
  const rows = inv.items.map((it, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${e(it.desc || '—')}</strong>${it.detail ? `<div class="muted">${e(it.detail)}</div>` : ''}</td>
      <td class="r">${e(String(it.qty))}${it.unit ? ' ' + e(it.unit) : ''}</td>
      <td class="r">${fmt(Number(it.rate) || 0)}</td>
      <td class="r">${it.discPct ? e(String(it.discPct)) + '%' : '—'}</td>
      <td class="r">${it.taxPct.trim() !== '' ? e(it.taxPct) + '%' : inv.taxes.length ? inv.taxes.map((x) => e(String(x.rate))).join('+') + '%' : '—'}</td>
      <td class="r"><strong>${fmt(t.lineNet[i])}</strong></td>
    </tr>`).join('');
  const taxRows = t.taxBreakdown.map((x) => `<tr><td>${e(x.name)} (${x.rate}%)</td><td class="r">${fmt(x.amount)}</td></tr>`).join('');
  const custom = inv.customFields.filter((c) => c.label || c.value)
    .map((c) => `<div><span class="muted">${e(c.label)}:</span> <strong>${e(c.value)}</strong></div>`).join('');
  const party = (name: string, addr: string, email: string, phone: string, taxLabel: string, taxId: string) => `
    <div><strong>${e(name || '—')}</strong></div>
    ${addr ? `<div class="pre">${e(addr)}</div>` : ''}
    ${email ? `<div>${e(email)}</div>` : ''}${phone ? `<div>${e(phone)}</div>` : ''}
    ${taxId ? `<div>${e(taxLabel || 'Tax ID')}: <strong>${e(taxId)}</strong></div>` : ''}`;
  return `
  <style>
    .zp-inv{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#14161c;background:#fff;padding:26px;position:relative;font-size:13px;line-height:1.5}
    .zp-inv .muted{color:#6b7280}.zp-inv .pre{white-space:pre-line}.zp-inv .r{text-align:right}
    .zp-inv table{width:100%;border-collapse:collapse;margin:14px 0}
    .zp-inv th{text-align:left;font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:#6b7280;border-bottom:2px solid ${accent};padding:6px 8px}
    .zp-inv td{padding:7px 8px;border-bottom:1px solid #e5e7eb;vertical-align:top}
    .zp-inv .totals{width:300px;margin-left:auto}.zp-inv .totals td{border-bottom:none;padding:4px 8px}
    .zp-inv .grand{font-size:16px;font-weight:800;color:${accent};border-top:2px solid ${accent}}
    .zp-inv .stamp{position:absolute;top:190px;right:36px;transform:rotate(-12deg);border:3px solid ${stampColor};color:${stampColor};font-weight:900;font-size:26px;letter-spacing:.12em;padding:4px 18px;border-radius:8px;opacity:.85}
    .zp-inv .grid{display:flex;gap:24px;flex-wrap:wrap}.zp-inv .grid>div{flex:1;min-width:200px}
    .zp-inv h2{font-size:26px;margin:0;letter-spacing:-.02em}.zp-inv h3{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#6b7280;margin:0 0 4px}
  </style>
  <div class="zp-inv">
    ${stamp ? `<div class="stamp">${stamp}</div>` : ''}
    <div style="${headStyle}">
      <div style="display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;align-items:flex-start">
        <div>${inv.logo ? `<img src="${inv.logo}" alt="" style="max-height:64px;max-width:220px;object-fit:contain"/>` : `<strong style="font-size:18px">${e(inv.seller || 'Your business')}</strong>`}</div>
        <div style="text-align:right">
          <h2>${e(inv.title || 'Invoice')}</h2>
          <div>${e(inv.number)}${inv.reference ? ` · Ref: ${e(inv.reference)}` : ''}</div>
          <div>Issued: ${e(fmtDate(inv.issueDate))}</div>
          <div>Due: ${e(fmtDate(inv.dueDate))}</div>
          ${custom}
        </div>
      </div>
    </div>
    <div class="grid" style="margin-top:18px">
      <div><h3>From</h3>${party(inv.seller, inv.sellerAddr, inv.sellerEmail, inv.sellerPhone, inv.sellerTaxLabel, inv.sellerTaxId)}</div>
      <div><h3>Billed to</h3>${party(inv.client, inv.clientAddr, inv.clientEmail, inv.clientPhone, inv.clientTaxLabel, inv.clientTaxId)}</div>
      ${inv.showShipTo && inv.shipTo ? `<div><h3>Ship to</h3><div class="pre">${e(inv.shipTo)}</div></div>` : ''}
    </div>
    <table>
      <thead><tr><th>#</th><th>Item</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Disc.</th><th class="r">Tax</th><th class="r">Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <table class="totals">
      <tr><td>Subtotal${inv.taxInclusive ? ' (tax removed)' : ''}</td><td class="r">${fmt(t.subtotal)}</td></tr>
      ${t.lineDiscount > 0 ? `<tr><td class="muted">Line discounts included above</td><td class="r muted">-${fmt(t.lineDiscount)}</td></tr>` : ''}
      ${t.overallDiscount > 0 ? `<tr><td>Discount</td><td class="r">-${fmt(t.overallDiscount)}</td></tr>` : ''}
      ${taxRows}
      ${t.shipping ? `<tr><td>Shipping</td><td class="r">${fmt(t.shipping)}</td></tr>` : ''}
      <tr class="grand"><td>Total</td><td class="r">${fmt(t.total)}</td></tr>
      ${t.paid ? `<tr><td>Amount paid</td><td class="r">-${fmt(t.paid)}</td></tr><tr><td><strong>Balance due</strong></td><td class="r"><strong>${fmt(t.balance)}</strong></td></tr>` : ''}
    </table>
    <p><span class="muted">Total in words:</span> <strong>${e(amountInWords(t.total, inv.wordsStyle, inv.currency))}</strong></p>
    <div class="grid">
      <div>
        ${inv.paymentNote ? `<h3>Payment</h3><div class="pre">${e(inv.paymentNote)}</div>` : ''}
        ${inv.upiId ? `<div>UPI: <strong>${e(inv.upiId)}</strong></div>` : ''}
        ${inv.paymentLink ? `<div>Pay online: ${e(inv.paymentLink)}</div>` : ''}
        ${inv.notes ? `<h3 style="margin-top:12px">Notes</h3><div class="pre">${e(inv.notes)}</div>` : ''}
        ${inv.termsText ? `<h3 style="margin-top:12px">Terms</h3><div class="pre">${e(inv.termsText)}</div>` : ''}
      </div>
      <div style="text-align:right">
        ${qr ? `<img src="${qr}" alt="Payment QR code" style="width:120px;height:120px"/><div class="muted">Scan to pay ${fmt(Math.max(t.balance, 0))}</div>` : ''}
        ${inv.signature ? `<div style="margin-top:14px"><img src="${inv.signature}" alt="" style="max-height:64px;max-width:220px;object-fit:contain"/></div>` : ''}
        ${inv.signName ? `<div><strong>${e(inv.signName)}</strong></div>` : ''}
        ${inv.signature || inv.signName ? `<div class="muted">Authorised signature</div>` : ''}
      </div>
    </div>
  </div>`;
}

// ---------- PDF export (pdf-lib, currency code — built-in fonts have no ₹) ----------
async function buildInvoicePdf(inv: Invoice, t: Totals, qr: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const accentHex = /^#[0-9a-fA-F]{6}$/.test(inv.accent) ? inv.accent : '#2563eb';
  const accent = rgb(parseInt(accentHex.slice(1, 3), 16) / 255, parseInt(accentHex.slice(3, 5), 16) / 255, parseInt(accentHex.slice(5, 7), 16) / 255);
  const money = (n: number) => `${inv.currency} ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const clean = (s: string) => (s || '').replace(/[^\x20-\x7E]/g, '');
  let page = doc.addPage([595, 842]);
  let y = 842;
  const W = 595; const M = 42;
  const ensure = (need: number) => { if (y - need < M) { page = doc.addPage([595, 842]); y = 842 - M; } };
  const text = (s: string, x: number, size = 10, f = font, color = rgb(0.08, 0.09, 0.11)) => {
    page.drawText(clean(s), { x, y, size, font: f, color });
  };
  const right = (s: string, size = 10, f = font, color = rgb(0.08, 0.09, 0.11)) => {
    const w = f.widthOfTextAtSize(clean(s), size);
    page.drawText(clean(s), { x: W - M - w, y, size, font: f, color });
  };
  const wrap = (s: string, x: number, maxW: number, size = 10, f = font) => {
    for (const para of clean(s).split('\n')) {
      const words = para.split(/\s+/).filter(Boolean);
      let line = '';
      for (const w of words) {
        if (f.widthOfTextAtSize(line + ' ' + w, size) > maxW && line) { ensure(14); text(line, x, size, f); y -= 14; line = w; }
        else line = line ? line + ' ' + w : w;
      }
      ensure(14); text(line, x, size, f); y -= 14;
    }
  };
  const embedImg = async (dataUrl: string) => {
    if (!dataUrl.startsWith('data:image/')) return null;
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1] || ''), (c) => c.charCodeAt(0));
    try { return dataUrl.includes('image/png') ? await doc.embedPng(bytes) : await doc.embedJpg(bytes); }
    catch { return null; }
  };

  if (inv.template === 'bold') page.drawRectangle({ x: 0, y: 842 - 118, width: W, height: 118, color: accent });
  else if (inv.template === 'classic') page.drawRectangle({ x: 0, y: 842 - 10, width: W, height: 10, color: accent });
  y = 842 - 52;
  const headColor = inv.template === 'bold' ? rgb(1, 1, 1) : rgb(0.08, 0.09, 0.11);
  const logo = await embedImg(inv.logo);
  if (logo) {
    const s = Math.min(160 / logo.width, 52 / logo.height, 1);
    page.drawImage(logo, { x: M, y: y - logo.height * s + 14, width: logo.width * s, height: logo.height * s });
  } else text(inv.seller || 'Your business', M, 15, bold, headColor);
  right(inv.title || 'Invoice', 24, bold, inv.template === 'bold' ? rgb(1, 1, 1) : accent); y -= 20;
  right(inv.number, 11, bold, headColor); y -= 15;
  if (inv.reference) { right('Ref: ' + inv.reference, 10, font, headColor); y -= 14; }
  right('Issued: ' + fmtDate(inv.issueDate), 10, font, headColor); y -= 14;
  right('Due: ' + fmtDate(inv.dueDate), 10, font, headColor); y -= 14;
  for (const c of inv.customFields.filter((x) => x.label || x.value)) { right(`${c.label}: ${c.value}`, 10, font, headColor); y -= 14; }
  y = Math.min(y, 842 - 132);
  const stamp = stampText(inv, t);
  if (stamp) {
    const sc = stamp === 'PAID' ? rgb(0.08, 0.5, 0.24) : stamp === 'PARTIAL' ? rgb(0.71, 0.33, 0.04) : rgb(0.73, 0.11, 0.11);
    page.drawText(stamp, { x: W - M - 150, y: y - 6, size: 26, font: bold, color: sc, rotate: degrees(-12), opacity: 0.85 });
  }
  const partyBlock = (label: string, name: string, addr: string, email: string, phone: string, taxLabel: string, taxId: string, x: number) => {
    let yy = y;
    const keep = y;
    y = yy; text(label.toUpperCase(), x, 8, bold, rgb(0.42, 0.45, 0.5)); y -= 15;
    text(name || '-', x, 11, bold); y -= 14;
    if (addr) wrap(addr, x, 230);
    if (email) { text(email, x); y -= 14; }
    if (phone) { text(phone, x); y -= 14; }
    if (taxId) { text(`${taxLabel || 'Tax ID'}: ${taxId}`, x); y -= 14; }
    yy = y; y = keep;
    return yy;
  };
  const y1 = partyBlock('From', inv.seller, inv.sellerAddr, inv.sellerEmail, inv.sellerPhone, inv.sellerTaxLabel, inv.sellerTaxId, M);
  const y2 = partyBlock('Billed to', inv.client, inv.clientAddr, inv.clientEmail, inv.clientPhone, inv.clientTaxLabel, inv.clientTaxId, 320);
  y = Math.min(y1, y2) - 16;
  if (inv.showShipTo && inv.shipTo) { text('SHIP TO', M, 8, bold, rgb(0.42, 0.45, 0.5)); y -= 15; wrap(inv.shipTo, M, 460); y -= 6; }

  const cols = [M, M + 22, 300, 356, 412, 452];
  const header = () => {
    ensure(30);
    page.drawLine({ start: { x: M, y: y + 12 }, end: { x: W - M, y: y + 12 }, thickness: 2, color: accent });
    ['#', 'Item', 'Qty', 'Rate', 'Disc/Tax', 'Amount'].forEach((h, i) => text(h, cols[i], 8, bold, rgb(0.42, 0.45, 0.5)));
    y -= 8;
    page.drawLine({ start: { x: M, y: y + 4 }, end: { x: W - M, y: y + 4 }, thickness: 0.6, color: rgb(0.9, 0.9, 0.92) });
    y -= 12;
  };
  header();
  inv.items.forEach((it, i) => {
    ensure(34);
    text(String(i + 1), cols[0]);
    const descY = y;
    wrap(it.desc || '-', cols[1], 262, 10, bold);
    if (it.detail) wrap(it.detail, cols[1], 262, 9);
    const afterDesc = y;
    y = descY;
    text(`${it.qty}${it.unit ? ' ' + it.unit : ''}`, cols[2]);
    text(money(Number(it.rate) || 0), cols[3], 9);
    text(`${it.discPct ? it.discPct + '% / ' : ''}${it.taxPct.trim() !== '' ? it.taxPct + '%' : inv.taxes.map((x) => x.rate).join('+') + '%'}`, cols[4], 9);
    right(money(t.lineNet[i]), 10, bold);
    y = Math.min(afterDesc, descY - 14) - 4;
    page.drawLine({ start: { x: M, y: y + 6 }, end: { x: W - M, y: y + 6 }, thickness: 0.6, color: rgb(0.92, 0.92, 0.94) });
    y -= 8;
  });
  const totalRow = (label: string, value: string, f = font, size = 10, color = rgb(0.08, 0.09, 0.11)) => {
    ensure(18); text(label, 330, size, f, color); right(value, size, f, color); y -= 16;
  };
  y -= 4;
  totalRow('Subtotal', money(t.subtotal));
  if (t.overallDiscount > 0) totalRow('Discount', '-' + money(t.overallDiscount));
  for (const x of t.taxBreakdown) totalRow(`${x.name} (${x.rate}%)`, money(x.amount));
  if (t.shipping) totalRow('Shipping', money(t.shipping));
  page.drawLine({ start: { x: 330, y: y + 12 }, end: { x: W - M, y: y + 12 }, thickness: 2, color: accent });
  totalRow('Total', money(t.total), bold, 14, accent);
  if (t.paid) { totalRow('Amount paid', '-' + money(t.paid)); totalRow('Balance due', money(t.balance), bold, 11); }
  y -= 6; ensure(30);
  wrap('Total in words: ' + amountInWords(t.total, inv.wordsStyle, inv.currency), M, W - 2 * M, 10, bold);
  y -= 8;
  if (inv.paymentNote) { text('PAYMENT', M, 8, bold, rgb(0.42, 0.45, 0.5)); y -= 15; wrap(inv.paymentNote, M, 300); }
  if (inv.upiId) { text('UPI: ' + inv.upiId, M); y -= 14; }
  if (inv.paymentLink) { wrap('Pay online: ' + inv.paymentLink, M, 300, 9); }
  if (inv.notes) { y -= 4; text('NOTES', M, 8, bold, rgb(0.42, 0.45, 0.5)); y -= 15; wrap(inv.notes, M, 300); }
  if (inv.termsText) { y -= 4; text('TERMS', M, 8, bold, rgb(0.42, 0.45, 0.5)); y -= 15; wrap(inv.termsText, M, 300); }
  const qrImg = await embedImg(qr);
  if (qrImg) {
    ensure(140);
    page.drawImage(qrImg, { x: W - M - 110, y: y - 110, width: 110, height: 110 });
    page.drawText(clean('Scan to pay ' + money(Math.max(t.balance, 0))), { x: W - M - 110, y: y - 124, size: 8, font, color: rgb(0.42, 0.45, 0.5) });
    y -= 140;
  }
  const sig = await embedImg(inv.signature);
  if (sig || inv.signName) {
    ensure(90);
    if (sig) {
      const s = Math.min(180 / sig.width, 56 / sig.height, 1);
      page.drawImage(sig, { x: W - M - sig.width * s, y: y - sig.height * s, width: sig.width * s, height: sig.height * s });
      y -= sig.height * s + 6;
    }
    if (inv.signName) { right(inv.signName, 11, bold); y -= 14; }
    right('Authorised signature', 8, font, rgb(0.42, 0.45, 0.5));
  }
  return doc.save();
}

// ---------- UI ----------
const TAX_PRESETS: Array<{ label: string; taxes: Tax[] }> = [
  { label: 'GST 18% (CGST+SGST)', taxes: [{ name: 'CGST', rate: 9 }, { name: 'SGST', rate: 9 }] },
  { label: 'GST 18% (IGST)', taxes: [{ name: 'IGST', rate: 18 }] },
  { label: 'GST 12% (CGST+SGST)', taxes: [{ name: 'CGST', rate: 6 }, { name: 'SGST', rate: 6 }] },
  { label: 'GST 5% (CGST+SGST)', taxes: [{ name: 'CGST', rate: 2.5 }, { name: 'SGST', rate: 2.5 }] },
  { label: 'VAT 20%', taxes: [{ name: 'VAT', rate: 20 }] },
  { label: 'Sales tax 8%', taxes: [{ name: 'Sales tax', rate: 8 }] },
  { label: 'No tax', taxes: [] },
];

export default function InvoiceGenerator() {
  const [inv, setInv] = useState<Invoice>(() => blankInvoice());
  const [hydrated, setHydrated] = useState(false);
  const [saved, setSaved] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Array<Record<string, string>>>([]);
  const [catalog, setCatalog] = useState<Item[]>([]);
  const [qr, setQr] = useState('');
  const [status, setStatus] = useState('');
  const [showSaved, setShowSaved] = useState(false);
  const sigRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const currencies = useMemo(currencyList, []);

  // Restore autosave + libraries once, on mount.
  useEffect(() => {
    const cur = loadJson<Invoice | null>(LS_CURRENT, null);
    if (cur && Array.isArray(cur.items)) setInv({ ...blankInvoice(), ...cur });
    setSaved(loadJson(LS_SAVED, []));
    setClients(loadJson(LS_CLIENTS, []));
    setCatalog(loadJson(LS_ITEMS, []));
    setHydrated(true);
  }, []);
  // Autosave current invoice.
  useEffect(() => {
    if (!hydrated) return;
    const id = setTimeout(() => { try { localStorage.setItem(LS_CURRENT, JSON.stringify(inv)); } catch { /* quota */ } }, 400);
    return () => clearTimeout(id);
  }, [inv, hydrated]);

  const set = (patch: Partial<Invoice>) => setInv((v) => ({ ...v, ...patch }));
  const totals = useMemo(() => computeTotals(inv), [inv]);
  const fmt = (n: number) => {
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: inv.currency }).format(n); }
    catch { return `${inv.currency} ${n.toFixed(2)}`; }
  };

  // Payment QR: UPI (with balance) wins, else the payment link.
  useEffect(() => {
    const payload = inv.upiId.trim()
      ? `upi://pay?pa=${encodeURIComponent(inv.upiId.trim())}&pn=${encodeURIComponent(inv.seller || 'Invoice')}&am=${Math.max(totals.balance, 0).toFixed(2)}&cu=INR&tn=${encodeURIComponent(inv.number)}`
      : inv.paymentLink.trim();
    if (!payload) { setQr(''); return; }
    let live = true;
    QRCode.toDataURL(payload, { width: 320, margin: 1 }).then((u) => { if (live) setQr(u); }).catch(() => { if (live) setQr(''); });
    return () => { live = false; };
  }, [inv.upiId, inv.paymentLink, inv.seller, inv.number, totals.balance]);

  const readImage = (file: File | undefined, apply: (url: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => apply(String(reader.result));
    reader.readAsDataURL(file);
  };

  const persistSaved = (list: Invoice[]) => { setSaved(list); try { localStorage.setItem(LS_SAVED, JSON.stringify(list)); } catch { /* quota */ } };
  const saveInvoice = () => {
    const list = [...saved.filter((s) => s.number !== inv.number), inv];
    persistSaved(list);
    setStatus(`Saved ${inv.number} — ${list.length} invoice(s) in this browser.`);
  };
  const newInvoice = () => {
    setInv((v) => ({ ...blankInvoice(nextNumber(v.number)), seller: v.seller, sellerAddr: v.sellerAddr, sellerEmail: v.sellerEmail, sellerPhone: v.sellerPhone, sellerTaxLabel: v.sellerTaxLabel, sellerTaxId: v.sellerTaxId, logo: v.logo, signature: v.signature, signName: v.signName, currency: v.currency, template: v.template, accent: v.accent, taxes: v.taxes, upiId: v.upiId, paymentNote: v.paymentNote, wordsStyle: v.wordsStyle }));
    setStatus('New invoice started with the next number. Your business details were kept.');
  };
  const saveClient = () => {
    if (!inv.client.trim()) { setStatus('Type a client name first, then save the client.'); return; }
    const entry = { client: inv.client, clientAddr: inv.clientAddr, clientEmail: inv.clientEmail, clientPhone: inv.clientPhone, clientTaxLabel: inv.clientTaxLabel, clientTaxId: inv.clientTaxId };
    const list = [...clients.filter((c) => c.client !== inv.client), entry];
    setClients(list); try { localStorage.setItem(LS_CLIENTS, JSON.stringify(list)); } catch { /* quota */ }
    setStatus(`Client “${inv.client}” saved for reuse.`);
  };
  const saveItemToCatalog = (it: Item) => {
    if (!it.desc.trim()) { setStatus('Type an item description first.'); return; }
    const list = [...catalog.filter((c) => c.desc !== it.desc), it];
    setCatalog(list); try { localStorage.setItem(LS_ITEMS, JSON.stringify(list)); } catch { /* quota */ }
    setStatus(`Item “${it.desc}” saved to your item list.`);
  };
  const exportBackup = () => {
    downloadBlob(new Blob([JSON.stringify({ current: inv, saved, clients, catalog }, null, 2)], { type: 'application/json' }), 'zeropdf-invoices-backup.json');
    setStatus('Backup downloaded — it holds every saved invoice, client and item.');
  };
  const importBackup = (file: File | undefined) => {
    if (!file) return;
    file.text().then((txt) => {
      const data = JSON.parse(txt);
      if (data.current) setInv({ ...blankInvoice(), ...data.current });
      if (Array.isArray(data.saved)) persistSaved(data.saved);
      if (Array.isArray(data.clients)) { setClients(data.clients); localStorage.setItem(LS_CLIENTS, JSON.stringify(data.clients)); }
      if (Array.isArray(data.catalog)) { setCatalog(data.catalog); localStorage.setItem(LS_ITEMS, JSON.stringify(data.catalog)); }
      setStatus('Backup restored.');
    }).catch(() => setStatus('That file is not a ZeroPDF invoice backup.'));
  };
  const exportCsv = () => {
    const rows = (saved.length ? saved : [inv]).map((s) => {
      const t = computeTotals(s);
      const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
      return [s.number, s.issueDate, s.dueDate, s.client, s.currency, t.total.toFixed(2), t.paid.toFixed(2), t.balance.toFixed(2), stampText(s, t) || ''].map(esc).join(',');
    });
    downloadBlob(new Blob([['Number,Issued,Due,Client,Currency,Total,Paid,Balance,Status', ...rows].join('\n')], { type: 'text/csv' }), 'invoices.csv');
    setStatus(`CSV exported (${rows.length} invoice(s)).`);
  };
  const downloadPdf = async () => {
    try {
      const bytes = await buildInvoicePdf(inv, totals, qr);
      downloadBytes(bytes, `${inv.number || 'invoice'}.pdf`);
      setStatus(`PDF downloaded (${inv.number}.pdf).`);
    } catch (e) { setStatus('PDF failed: ' + (e as Error).message); }
  };
  const printInvoice = () => {
    const frame = document.createElement('iframe');
    frame.style.position = 'fixed'; frame.style.right = '0'; frame.style.bottom = '0';
    frame.style.width = '0'; frame.style.height = '0'; frame.style.border = '0';
    document.body.appendChild(frame);
    const doc = frame.contentWindow?.document;
    if (!doc) { frame.remove(); return; }
    doc.open();
    doc.write(`<!doctype html><html><head><title>${escapeHtml(inv.number)}</title><style>@page{margin:12mm}body{margin:0}</style></head><body>${invoiceHtml(inv, totals, qr, fmt)}</body></html>`);
    doc.close();
    setTimeout(() => { frame.contentWindow?.focus(); frame.contentWindow?.print(); setTimeout(() => frame.remove(), 1000); }, 250);
  };

  const label = 'block text-xs font-semibold mb-1';
  const section = 'rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3';
  const h = 'text-sm font-bold';
  const updItem = (i: number, patch: Partial<Item>) => set({ items: inv.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });

  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-500">A full invoice maker: logo, templates, any currency, multiple taxes, discounts, shipping, part payments, payment QR and signature. It autosaves in this browser — nothing is uploaded.</p>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={downloadPdf}>Download PDF</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={printInvoice}>Print</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={saveInvoice}>Save invoice</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={newInvoice}>New invoice (next number)</button>
        <button type="button" className="btn-secondary min-h-[44px]" aria-expanded={showSaved} onClick={() => setShowSaved(!showSaved)}>Saved ({saved.length})</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={exportCsv}>Export CSV</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={exportBackup}>Back up to file</button>
        <label className="btn-secondary min-h-[44px] cursor-pointer">Restore backup
          <input type="file" accept="application/json" className="sr-only" onChange={(e) => importBackup(e.target.files?.[0])} />
        </label>
      </div>
      {status && <p role="status" className="text-emerald-600">{status}</p>}

      {showSaved && (
        <div className={section}>
          <h3 className={h}>Saved invoices (this browser only)</h3>
          {saved.length === 0 && <p className="text-neutral-500">None yet — “Save invoice” adds the current one here.</p>}
          {saved.map((s) => {
            const t = computeTotals(s);
            return (
              <div key={s.number} className="flex flex-wrap items-center gap-2 border-b border-neutral-100 dark:border-neutral-800 pb-2">
                <strong>{s.number}</strong><span>{s.client || '—'}</span>
                <span className="text-neutral-500">{fmtDate(s.issueDate)} · {s.currency} {t.total.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})} · balance {t.balance.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})} · {stampText(s, t)}</span>
                <span className="ml-auto flex flex-wrap gap-2">
                  <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setInv({ ...blankInvoice(), ...s }); setStatus(`Loaded ${s.number}.`); }}>Open</button>
                  <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setInv({ ...blankInvoice(nextNumber(s.number)), ...s, number: nextNumber(s.number), issueDate: today() }); setStatus(`Duplicated as ${nextNumber(s.number)}.`); }}>Duplicate</button>
                  <button type="button" className="btn-secondary min-h-[44px]" onClick={() => persistSaved(saved.filter((x) => x.number !== s.number))}>Delete</button>
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={section}>
          <h3 className={h}>Invoice details</h3>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={label} htmlFor="inv-title">Title</label><input id="inv-title" className="input-field" value={inv.title} onChange={(e) => set({ title: e.target.value })} /></div>
            <div><label className={label} htmlFor="inv-number">Invoice number</label><input id="inv-number" className="input-field" value={inv.number} onChange={(e) => set({ number: e.target.value })} /></div>
            <div><label className={label} htmlFor="inv-ref">Reference / PO</label><input id="inv-ref" className="input-field" value={inv.reference} onChange={(e) => set({ reference: e.target.value })} /></div>
            <div><label className={label} htmlFor="inv-currency">Currency ({currencies.length})</label>
              <select id="inv-currency" className="input-field" value={inv.currency} onChange={(e) => set({ currency: e.target.value })}>
                {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
              </select></div>
            <div><label className={label} htmlFor="inv-issue">Issue date</label><input id="inv-issue" type="date" className="input-field" value={inv.issueDate} onChange={(e) => { const v = e.target.value; set({ issueDate: v, dueDate: inv.terms === 'custom' ? inv.dueDate : plusDays(v, Number(inv.terms) || 0) }); }} /></div>
            <div><label className={label} htmlFor="inv-terms">Payment terms</label>
              <select id="inv-terms" className="input-field" value={inv.terms} onChange={(e) => { const v = e.target.value; set({ terms: v, dueDate: v === 'custom' ? inv.dueDate : plusDays(inv.issueDate, Number(v) || 0) }); }}>
                <option value="0">Due on receipt</option><option value="7">Net 7</option><option value="15">Net 15</option>
                <option value="30">Net 30</option><option value="45">Net 45</option><option value="60">Net 60</option>
                <option value="custom">Custom due date</option>
              </select></div>
            <div><label className={label} htmlFor="inv-due">Due date</label><input id="inv-due" type="date" className="input-field" value={inv.dueDate} onChange={(e) => set({ dueDate: e.target.value, terms: 'custom' })} /></div>
            <div><label className={label} htmlFor="inv-template">Template</label>
              <select id="inv-template" className="input-field" value={inv.template} onChange={(e) => set({ template: e.target.value as Invoice['template'] })}>
                <option value="classic">Classic</option><option value="minimal">Minimal</option><option value="bold">Bold</option>
              </select></div>
            <div><label className={label} htmlFor="inv-accent">Accent colour</label><input id="inv-accent" type="color" className="input-field h-[46px]" value={inv.accent} onChange={(e) => set({ accent: e.target.value })} /></div>
            <div><label className={label} htmlFor="inv-stamp">Status stamp</label>
              <select id="inv-stamp" className="input-field" value={inv.stamp} onChange={(e) => set({ stamp: e.target.value as Invoice['stamp'] })}>
                <option value="auto">Auto (from amount paid)</option><option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option><option value="partial">Partial</option><option value="none">No stamp</option>
              </select></div>
          </div>
          <div>
            <span className={label}>Custom fields</span>
            {inv.customFields.map((c, i) => (
              <div key={i} className="mb-2 flex gap-2">
                <input aria-label="Custom field label" className="input-field" placeholder="Label (e.g. Place of supply)" value={c.label} onChange={(e) => set({ customFields: inv.customFields.map((x, j) => j === i ? { ...x, label: e.target.value } : x) })} />
                <input aria-label="Custom field value" className="input-field" placeholder="Value" value={c.value} onChange={(e) => set({ customFields: inv.customFields.map((x, j) => j === i ? { ...x, value: e.target.value } : x) })} />
                <button type="button" className="btn-secondary min-h-[44px]" aria-label="Remove custom field" onClick={() => set({ customFields: inv.customFields.filter((_, j) => j !== i) })}>Remove</button>
              </div>
            ))}
            <button type="button" className="btn-secondary min-h-[44px]" onClick={() => set({ customFields: [...inv.customFields, { label: '', value: '' }] })}>+ Custom field</button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="btn-secondary min-h-[44px] cursor-pointer">Upload logo
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => readImage(e.target.files?.[0], (u) => set({ logo: u }))} />
            </label>
            {inv.logo && <><img src={inv.logo} alt="Your logo" className="h-10 object-contain" /><button type="button" className="btn-secondary min-h-[44px]" onClick={() => set({ logo: '' })}>Remove logo</button></>}
          </div>
        </div>

        <div className="space-y-4">
          <div className={section}>
            <h3 className={h}>From (your business)</h3>
            <input aria-label="Business name" className="input-field" placeholder="Business name" value={inv.seller} onChange={(e) => set({ seller: e.target.value })} />
            <textarea aria-label="Business address" className="input-field" rows={2} placeholder="Address" value={inv.sellerAddr} onChange={(e) => set({ sellerAddr: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <input aria-label="Business email" className="input-field" placeholder="Email" value={inv.sellerEmail} onChange={(e) => set({ sellerEmail: e.target.value })} />
              <input aria-label="Business phone" className="input-field" placeholder="Phone" value={inv.sellerPhone} onChange={(e) => set({ sellerPhone: e.target.value })} />
              <input aria-label="Your tax ID label" className="input-field" placeholder="Tax label (GSTIN/VAT…)" value={inv.sellerTaxLabel} onChange={(e) => set({ sellerTaxLabel: e.target.value })} />
              <input aria-label="Your tax ID" className="input-field" placeholder="Your tax ID" value={inv.sellerTaxId} onChange={(e) => set({ sellerTaxId: e.target.value })} />
            </div>
          </div>
          <div className={section}>
            <h3 className={h}>Billed to (client)</h3>
            {clients.length > 0 && (
              <select aria-label="Reuse a saved client" className="input-field" value="" onChange={(e) => { const c = clients.find((x) => x.client === e.target.value); if (c) set(c as Partial<Invoice>); }}>
                <option value="">Reuse a saved client…</option>
                {clients.map((c) => <option key={c.client} value={c.client}>{c.client}</option>)}
              </select>
            )}
            <input aria-label="Client name" className="input-field" placeholder="Client name" value={inv.client} onChange={(e) => set({ client: e.target.value })} />
            <textarea aria-label="Client address" className="input-field" rows={2} placeholder="Client address" value={inv.clientAddr} onChange={(e) => set({ clientAddr: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <input aria-label="Client email" className="input-field" placeholder="Client email" value={inv.clientEmail} onChange={(e) => set({ clientEmail: e.target.value })} />
              <input aria-label="Client phone" className="input-field" placeholder="Client phone" value={inv.clientPhone} onChange={(e) => set({ clientPhone: e.target.value })} />
              <input aria-label="Client tax ID label" className="input-field" placeholder="Tax label (GSTIN/VAT…)" value={inv.clientTaxLabel} onChange={(e) => set({ clientTaxLabel: e.target.value })} />
              <input aria-label="Client tax ID" className="input-field" placeholder="Client tax ID" value={inv.clientTaxId} onChange={(e) => set({ clientTaxId: e.target.value })} />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-secondary min-h-[44px]" onClick={saveClient}>Save client for reuse</button>
              <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={inv.showShipTo} onChange={(e) => set({ showShipTo: e.target.checked })} /> Different ship-to address</label>
            </div>
            {inv.showShipTo && <textarea aria-label="Ship to address" className="input-field" rows={2} placeholder="Ship to name and address" value={inv.shipTo} onChange={(e) => set({ shipTo: e.target.value })} />}
          </div>
        </div>
      </div>

      <div className={section}>
        <h3 className={h}>Line items</h3>
        {catalog.length > 0 && (
          <select aria-label="Add a saved item" className="input-field max-w-sm" value="" onChange={(e) => { const it = catalog.find((x) => x.desc === e.target.value); if (it) set({ items: [...inv.items, { ...it }] }); }}>
            <option value="">Add a saved item…</option>
            {catalog.map((c) => <option key={c.desc} value={c.desc}>{c.desc} — {c.rate}</option>)}
          </select>
        )}
        {inv.items.map((it, i) => (
          <div key={i} className="grid gap-2 rounded-lg bg-neutral-50 p-3 dark:bg-neutral-900 sm:grid-cols-12">
            <input aria-label="Item description" className="input-field sm:col-span-4" placeholder="Description" value={it.desc} onChange={(e) => updItem(i, { desc: e.target.value })} />
            <input aria-label="Item detail" className="input-field sm:col-span-3" placeholder="Detail / HSN (optional)" value={it.detail} onChange={(e) => updItem(i, { detail: e.target.value })} />
            <input aria-label="Quantity" type="number" className="input-field sm:col-span-1" placeholder="Qty" value={it.qty} onChange={(e) => updItem(i, { qty: Number(e.target.value) })} />
            <input aria-label="Unit" className="input-field sm:col-span-1" placeholder="Unit" value={it.unit} onChange={(e) => updItem(i, { unit: e.target.value })} />
            <input aria-label="Rate" type="number" className="input-field sm:col-span-1" placeholder="Rate" value={it.rate} onChange={(e) => updItem(i, { rate: Number(e.target.value) })} />
            <input aria-label="Line discount percent" type="number" className="input-field sm:col-span-1" placeholder="Disc %" value={it.discPct} onChange={(e) => updItem(i, { discPct: Number(e.target.value) })} />
            <input aria-label="Line tax percent, blank uses invoice taxes" className="input-field sm:col-span-1" placeholder="Tax %" value={it.taxPct} onChange={(e) => updItem(i, { taxPct: e.target.value })} />
            <div className="flex flex-wrap items-center gap-2 sm:col-span-12">
              <span className="font-mono font-bold">{fmt(totals.lineNet[i])}</span>
              <span className="text-xs text-neutral-500">Leave Tax % blank to use the invoice taxes below; fill it for a per-line rate.</span>
              <span className="ml-auto flex flex-wrap gap-2">
                <button type="button" className="btn-secondary min-h-[44px]" onClick={() => saveItemToCatalog(it)}>Save item</button>
                <button type="button" className="btn-secondary min-h-[44px]" aria-label="Remove line item" disabled={inv.items.length === 1} onClick={() => set({ items: inv.items.filter((_, j) => j !== i) })}>Remove</button>
              </span>
            </div>
          </div>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => set({ items: [...inv.items, { desc: '', detail: '', qty: 1, unit: '', rate: 0, discPct: 0, taxPct: '' }] })}>+ Add line item</button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={section}>
          <h3 className={h}>Taxes, discount, shipping, payment</h3>
          <div className="flex flex-wrap gap-2">
            {TAX_PRESETS.map((p) => (
              <button key={p.label} type="button" className="btn-secondary min-h-[44px]" onClick={() => set({ taxes: p.taxes.map((t) => ({ ...t })) })}>{p.label}</button>
            ))}
          </div>
          {inv.taxes.map((t, i) => (
            <div key={i} className="flex gap-2">
              <input aria-label="Tax name" className="input-field" placeholder="Tax name (CGST…)" value={t.name} onChange={(e) => set({ taxes: inv.taxes.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })} />
              <input aria-label="Tax rate percent" type="number" className="input-field max-w-[120px]" placeholder="%" value={t.rate} onChange={(e) => set({ taxes: inv.taxes.map((x, j) => j === i ? { ...x, rate: Number(e.target.value) } : x) })} />
              <button type="button" className="btn-secondary min-h-[44px]" aria-label="Remove tax" onClick={() => set({ taxes: inv.taxes.filter((_, j) => j !== i) })}>Remove</button>
            </div>
          ))}
          <button type="button" className="btn-secondary min-h-[44px]" onClick={() => set({ taxes: [...inv.taxes, { name: '', rate: 0 }] })}>+ Add another tax</button>
          <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={inv.taxInclusive} onChange={(e) => set({ taxInclusive: e.target.checked })} /> Rates already include tax (tax-inclusive)</label>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={label} htmlFor="inv-disc-kind">Overall discount</label>
              <select id="inv-disc-kind" className="input-field" value={inv.discountKind} onChange={(e) => set({ discountKind: e.target.value as Invoice['discountKind'] })}>
                <option value="pct">Percent %</option><option value="fixed">Fixed amount</option>
              </select></div>
            <div><label className={label} htmlFor="inv-disc">Discount value</label><input id="inv-disc" type="number" className="input-field" value={inv.discountValue} onChange={(e) => set({ discountValue: Number(e.target.value) })} /></div>
            <div><label className={label} htmlFor="inv-ship">Shipping</label><input id="inv-ship" type="number" className="input-field" value={inv.shipping} onChange={(e) => set({ shipping: Number(e.target.value) })} /></div>
            <div><label className={label} htmlFor="inv-paid">Amount paid</label><input id="inv-paid" type="number" className="input-field" value={inv.amountPaid} onChange={(e) => set({ amountPaid: Number(e.target.value) })} /></div>
          </div>
          <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={inv.shippingTaxed} onChange={(e) => set({ shippingTaxed: e.target.checked })} /> Charge tax on shipping too</label>
          <div className="rounded-xl bg-neutral-100 p-4 font-mono dark:bg-neutral-900">
            <div>Subtotal: {fmt(totals.subtotal)}</div>
            {totals.overallDiscount > 0 && <div>Discount: -{fmt(totals.overallDiscount)}</div>}
            {totals.taxBreakdown.map((x) => <div key={x.name + x.rate}>{x.name} ({x.rate}%): {fmt(x.amount)}</div>)}
            {totals.shipping > 0 && <div>Shipping: {fmt(totals.shipping)}</div>}
            <div className="text-base font-bold">Total: {fmt(totals.total)}</div>
            {totals.paid > 0 && <div>Paid: {fmt(totals.paid)} · <strong>Balance due: {fmt(totals.balance)}</strong></div>}
            <div className="mt-1 font-sans text-xs">{amountInWords(totals.total, inv.wordsStyle, inv.currency)}</div>
          </div>
          <div><label className={label} htmlFor="inv-words">Amount-in-words style</label>
            <select id="inv-words" className="input-field max-w-xs" value={inv.wordsStyle} onChange={(e) => set({ wordsStyle: e.target.value as Invoice['wordsStyle'] })}>
              <option value="indian">Indian (lakh / crore)</option><option value="international">International (million / billion)</option>
            </select></div>
        </div>

        <div className="space-y-4">
          <div className={section}>
            <h3 className={h}>How the client pays you</h3>
            <input aria-label="UPI ID" className="input-field" placeholder="UPI ID (name@bank) — makes a scan-to-pay QR for the balance" value={inv.upiId} onChange={(e) => set({ upiId: e.target.value })} />
            <input aria-label="Payment link" className="input-field" placeholder="Or a payment link (https://…)" value={inv.paymentLink} onChange={(e) => set({ paymentLink: e.target.value })} />
            <textarea aria-label="Payment instructions" className="input-field" rows={2} placeholder="Bank / payment instructions shown on the invoice" value={inv.paymentNote} onChange={(e) => set({ paymentNote: e.target.value })} />
            {qr && <div className="flex items-center gap-3"><img src={qr} alt="Payment QR code" className="h-24 w-24 bg-white p-1" /><span className="text-xs text-neutral-500">This QR goes on the invoice and asks for the balance due ({fmt(Math.max(totals.balance, 0))}).</span></div>}
          </div>
          <div className={section}>
            <h3 className={h}>Signature</h3>
            <div className="flex flex-wrap items-center gap-3">
              <label className="btn-secondary min-h-[44px] cursor-pointer">Upload signature
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => readImage(e.target.files?.[0], (u) => set({ signature: u }))} />
              </label>
              {inv.signature && <><img src={inv.signature} alt="Your signature" className="h-10 object-contain" /><button type="button" className="btn-secondary min-h-[44px]" onClick={() => set({ signature: '' })}>Remove</button></>}
            </div>
            <p className="text-xs text-neutral-500">Or draw it here:</p>
            <canvas ref={sigRef} width={480} height={140} aria-label="Draw your signature"
              className="w-full touch-none rounded-lg border border-neutral-300 bg-white"
              onPointerDown={(e) => { drawing.current = true; const c = e.currentTarget; const r = c.getBoundingClientRect(); const ctx = c.getContext('2d')!; ctx.strokeStyle = '#111'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(((e.clientX - r.left) / r.width) * 480, ((e.clientY - r.top) / r.height) * 140); }}
              onPointerMove={(e) => { if (!drawing.current) return; const c = e.currentTarget; const r = c.getBoundingClientRect(); const ctx = c.getContext('2d')!; ctx.lineTo(((e.clientX - r.left) / r.width) * 480, ((e.clientY - r.top) / r.height) * 140); ctx.stroke(); }}
              onPointerUp={() => { drawing.current = false; }} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { const c = sigRef.current; if (c) { set({ signature: c.toDataURL('image/png') }); setStatus('Drawn signature added to the invoice.'); } }}>Use drawn signature</button>
              <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { const c = sigRef.current; c?.getContext('2d')?.clearRect(0, 0, 480, 140); }}>Clear drawing</button>
            </div>
            <input aria-label="Signature name" className="input-field" placeholder="Name under the signature" value={inv.signName} onChange={(e) => set({ signName: e.target.value })} />
          </div>
          <div className={section}>
            <h3 className={h}>Notes and terms</h3>
            <textarea aria-label="Notes" className="input-field" rows={2} placeholder="Notes (thank-you, delivery details…)" value={inv.notes} onChange={(e) => set({ notes: e.target.value })} />
            <textarea aria-label="Terms" className="input-field" rows={2} placeholder="Terms (late fee, warranty…)" value={inv.termsText} onChange={(e) => set({ termsText: e.target.value })} />
          </div>
        </div>
      </div>

      <div className={section}>
        <h3 className={h}>Preview — exactly what prints</h3>
        <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-800"
          dangerouslySetInnerHTML={{ __html: invoiceHtml(inv, totals, qr, fmt) }} />
        <p className="text-xs text-neutral-500">The PDF writes the currency code (for example INR) because its built-in font has no ₹ symbol; Print keeps the symbol. For a GST tax invoice with CGST/SGST/IGST splits, the GST Invoice tool is still there.</p>
      </div>
    </div>
  );
}
