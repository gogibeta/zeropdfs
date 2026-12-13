# Batch 96 — Jellykit invoice-generator, all features (2026-12-13)

Watchdog resume: heartbeat stale 30 min (last beat 17:02 IST, batch 95),
no browser task or subagent running. GitHub todo matched local exactly.
Top item (SignValid live positive test) is blocked on the user's genuine
CCA-signed PDF; GTA stays deleted (batch 89). Resumed Jellykit
invoice-generator. The other agent's newer `src/pages/[slug].astro`
(SEO guide wiring) was pulled from GitHub before editing.

## Gap found

Ours before: `invoice-generator` was only an alias to the GST invoice —
seller/GSTIN/buyer, line items with HSN, CGST/SGST/IGST, plain-text PDF.
Jellykit's invoice-generator (page copy + downloaded page analysed as a
feature spec, code reimplemented natively): logo, 3 templates, accent
colour, seller/client tax IDs, several taxes (CGST + SGST), multiple and
tax-inclusive taxes, per-line discount and tax, discounts, shipping,
part payments + balance due, 150+ currencies, total in words, UPI /
payment-link QR, signature, Paid/Unpaid stamp, custom fields, autosave,
saved invoice list, reusable clients/items, automatic next number,
backup file, CSV export, PDF or print.

## Change

New dedicated tool `/invoice-generator/` (`src/tools/InvoiceGenerator.tsx`,
817 lines, routed by slug; the alias to gst-invoice was removed from both
alias maps). The GST invoice, proforma and credit note stay as they are.

- Details: editable title/number/reference, issue + due dates, payment
  terms (due on receipt, Net 7/15/30/45/60, custom), currency from
  `Intl.supportedValuesOf('currency')` (150+), 3 templates (Classic /
  Minimal / Bold), accent colour, custom fields, logo upload.
- Parties: seller + client name/address/email/phone/tax label + tax ID,
  optional ship-to, save/reuse clients.
- Items: description, detail/HSN, qty, unit, rate, per-line discount %,
  per-line tax % (blank = invoice taxes), save/reuse items.
- Money: multiple named taxes with presets (GST CGST+SGST / IGST / 12% /
  5%, VAT, sales tax, none), tax-inclusive rates, overall discount
  (% or fixed, spread proportionally so per-line tax stays correct),
  shipping (optionally taxed), amount paid, balance due, auto
  Paid/Partial/Unpaid stamp (or forced/none), total in words in Indian
  (lakh/crore) or international style.
- Payment: UPI ID makes a scan-to-pay QR for the balance due
  (`upi://pay` with amount + invoice number), or a payment-link QR;
  payment instructions, notes, terms.
- Signature: upload or draw on a pad, name underneath.
- Saved: autosave of the current invoice, saved list (open / duplicate
  with next number / delete), new invoice keeps business details and
  increments the number, JSON backup + restore, CSV export.
- Output: live preview is the exact printable HTML (print uses it in an
  iframe); PDF via pdf-lib with template accent, logo, QR, signature,
  rotated stamp, multi-page items. PDF writes the currency code (built-in
  font has no ₹); print keeps the symbol — stated on the page.

Files: `src/tools/InvoiceGenerator.tsx` (new), `src/data/tools.ts`
(+1 tool, 887), `src/lib/slugAliases.ts` (alias removed),
`src/pages/[slug].astro` (slug route + pulled other agent's SEO wiring).

## Proof

- Offline maths (esbuild-extracted engine): mixed per-line tax + overall
  discount + shipping + part payment = 2484.10 total / 1984.10 balance,
  tax-inclusive 1180 @18% = 1000 base + 180 tax, words Indian
  ("One Lakh Twenty-Three Thousand…", "One Crore") and international.
- Build exit 0 (1982 pages, sitemap 1033), harden exit 0, bare-name 0
  for every new identifier in the built chunk.
- Deployed production 2a051acb; live curl 200 with the new chunk,
  sitemap + search index contain invoice-generator.
- Cloud browser live check 5/5 PASS: heading + buttons; Acme Studio /
  Riya Sharma / 2 × ₹1000 −10% → subtotal ₹1,800, CGST ₹162, SGST ₹162,
  total ₹2,124, words correct; amount paid 2124 → balance ₹0 + PAID
  stamp; real INV-001.pdf (3 KB) downloaded; Save → Saved (1) list shows
  INV-001 / Riya Sharma / PAID. Cosmetic fixes from the check (stamp
  overlapped the due line, saved amounts lacked separators) rebuilt and
  redeployed as production 4f43db8c, live curl 200.

## Todo item closed

Jellykit invoice-generator DONE — every listed feature is live, plus
drawn signature, Indian/international words and taxed-shipping option.
Next buildable item: Jellykit xlsx-to-pdf feature compare against our
excel-to-pdf (SignValid live test still blocked on the user's genuine
CCA PDF; GTA stays deleted).
