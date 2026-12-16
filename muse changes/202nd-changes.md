# Batch 202 — competitor gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-16 15:25 IST,
batch 201), checked 15:47 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the competitor dedupe-build program.

Dedupe by function against our 1466 tools: redirect-rules-generator and
the CSP generator only emit snippets, so a full Apache .htaccess builder
and a full Nginx server-block builder were missing; readme-builder does
not emit a LICENSE, so a license generator was missing; no resignation
letter, rent receipt (HRA), or EPF/PF projection existed (receipt-generator
is a sales receipt, salary tools do not split EPF/EPS). Skipped as SAME:
compound/simple interest, EMI/loan, sleep-cycle, random-number, QR,
color-picker, border-radius, css-grid, cron, subnet, meta-tag, robots-txt,
sitemap-xml, gitignore, og-image-maker, watermark, signature-maker,
favicon. Six genuinely missing tools, in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device with a built-in sample, saved in the
browser only:

- **htaccess-generator** — force HTTPS, add/remove www, gzip, expires
  caching, security headers, SPA fallback, custom 404; copy/download.
- **nginx-config-generator** — static site or reverse proxy server block
  with Let's Encrypt HTTPS, www redirect, gzip, security headers.
- **license-generator** — MIT, ISC, BSD 2-Clause and Unlicense full texts
  plus the Apache 2.0 notice, holder/year filled in; download as LICENSE.
- **resignation-letter-generator** — professional/grateful/short tones,
  optional handover paragraph, copy/download.
- **rent-receipt-generator** — HRA rent receipt with amount in words
  (Indian lakh/crore system), payment mode, optional landlord PAN.
- **epf-calculator** — EPF projection with employee 12%, employer split
  (EPS 8.33% capped at ₹15,000 wage, rest to EPF), wage hikes, interest.

1472 tools total.

## Proof
- Build exit 0 (3157 pages, sitemap 1619), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (HtaccessTool202 / NginxTool202 /
  LicenseTool202 / ResignationTool202 / RentReceiptTool202 / EpfTool202
  and the EX202 constants) in the built chunks. All 6 pages in dist and
  sitemap.
- Deployed production bfe1b7d3 (assets uploaded 3298).
- Cloud browser live check with cache-busting (?v=202a), defaults only:
  PASS 6/6 — "htaccess ready — 30 lines for example.com", "Nginx config
  ready — reverse proxy to port 3000 for example.com", "License ready —
  MIT License for Satwik Samanta", "Resignation letter ready — Your Name,
  last day 15 January 2027", "Rent receipt ready — ₹18,000 for December
  2026", "EPF ready — ₹55,87,905 projected in 20 years".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
