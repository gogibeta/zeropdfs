# Batch 160 — utils.sbs pack part 10: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 22 min (last beat 2026-12-15 12:10 IST,
batch 159), checked 12:32 IST, no browser task or subagent running.
GitHub todo.md, tools.ts, README and DevRelTools.tsx fetched via API and
identical to local (blob sha match). SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never
build); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
at utils.sbs part 10.

Dedupe by function against our 1214 tools: finish-time-calculator is
race pace (pace-calculator, SAME), button-css-generator is
css-button-generator, hashtag-extractor is extract-hashtags,
keyword-extractor is covered by keyword-density-checker,
email-signature-generator is email-signature-builder (all SAME,
skipped). startup-name-generator makes brand names, not domain
combinations with TLDs; subtitle-editor shifts timing, it does not
report reading-speed statistics; late-payment-interest-calculator
computes interest, it does not write the reminder. Six genuinely
missing tools in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device:

- **domain-name-generator** — 1–3 keywords to domain combinations:
  plain, hyphenated, get/try/use/go prefixes, hq/app/lab/tools/online
  suffixes, popular/classic/India/all TLD sets. Availability honestly
  not checked.
- **line-endings** — detect CRLF/LF/CR counts in pasted text or a
  loaded file (exact endings preserved), convert to LF, CRLF or CR,
  visible ␍␊ preview, download converted file.
- **payment-reminder-generator** — polite/firm/final overdue-invoice
  email with days overdue counted from the due date, currency,
  optional payment link.
- **quoted-printable** — RFC 2045 encode/decode, UTF-8 via
  TextEncoder/TextDecoder, soft breaks at 75 chars, trailing-space
  protection, underscores left alone (body, not header Q-encoding).
- **share-links** — share URLs for X, Facebook, LinkedIn, WhatsApp,
  Telegram, Reddit and email from one URL, title and hashtags.
- **subtitle-stats** — SRT/VTT cues, words, characters, span,
  on-screen time, average/fastest chars-per-second, cues over
  20 cps and overlaps flagged, per-cue table.

1220 tools total.

## Proof
- Build exit 0 (2653 pages, sitemap 1366), harden exit 0, bare-name 0
  for every new identifier (DomainNameTool160 / LineEndingsTool160 /
  PaymentReminderTool160 / QuotedPrintableTool160 / ShareLinksTool160 /
  SubtitleStatsTool160 / domainNames160 / lineEndings160 /
  paymentReminder160 / quotedPrintable160 / shareLinks160 /
  subtitleStats160 and the EX160 constants) in the built chunk. All 6
  pages in dist and sitemap.
- Deployed production 29818414; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Domain ideas ready — 44
  names for zeropdf"; "Line endings detected — 2 CRLF, 1 LF, 0 CR";
  "Payment reminder ready — invoice INV-1042, polite tone, 14 days
  overdue"; "Quoted-printable ready — encode, 86 characters out";
  "Share links ready — 7 platforms for zeropdf.cv"; "Subtitle stats
  ready — 4 cues, 28 words, fastest 14.5 chars/sec".
- Next: utils.sbs part 11 / devykit / oddsockit dedupe-build.
  pii-redactor PARTIAL gap remains open.
