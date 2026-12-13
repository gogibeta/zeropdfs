# Batch 95 — PDF unlock vs Jellykit (2026-12-13)

Watchdog resume: heartbeat stale 22 min (last beat 16:25 IST, batch 94),
no browser task or subagent running. GitHub todo matched local exactly.
Top item (SignValid live positive test) is blocked on the user's genuine
CCA-signed PDF; GTA stays deleted (batch 89). Resumed PDF unlock vs
Jellykit.

## Head-to-head (same files both sides)

Test PDFs made locally: RC4-40, AES-128, AES-256 (R6), owner-only
restrictions (empty open password, print/modify/copy/annotate blocked),
owner-password unlock, Unicode password, spaces password, 127/128/200-
char passwords.

- Jellykit live (jellykit.site/tools/pdf-unlock/): owner-only, AES-256
  and RC4-40 all PASS, instant. It auto-detects permissions-only (no
  password asked, one click to remove), shows algorithm badge +
  permission chips before password entry, show/hide toggle, owner
  password accepted. Limits: ONE file at a time (single-file picker, no
  batch), no page count, no proof the output is unencrypted, no
  auto-download, no government-password hints.
- Ours before this batch: same qpdf lossless engine (RC4-40/128,
  AES-128/256, owner-only auto-unlock with no prompt, owner password,
  Unicode — all verified offline, unlock 12–48 ms), but single-file,
  no encryption details shown, no show/hide, no Enter-to-run, no hints.
- Bug found by the harder-password tests: encrypting with a password
  over 127 bytes produced a file qpdf itself could not reopen (the PDF
  standard uses only the first 127 bytes). Lock now truncates to 127
  UTF-8 bytes and the UI says so.
- Bug found in passing: SecurityPrivacyTools used `downloadBlob`
  without importing it — the Download button would have crashed.
  Import added; bare-name chunk check 0 for every new identifier.

## Change

- Batch unlock: drop many PDFs at once. Every file is auto-unlocked
  immediately (restrictions-only/unencrypted need no password, no
  clicks); open-password files wait in a per-file list and one entered
  password is tried on each. Multiple outputs download as
  `unlocked-pdfs.zip`; each file also keeps its own Download button.
- Encryption details before password entry: `/Encrypt` dictionary is
  parsed directly (method, security revision, blocked permissions) —
  "AES-256 (security revision 6) open password", blocked list for
  restrictions. After unlock: method, page count, sizes, and
  "verified unencrypted" (output checked for `/Encrypt`).
- Password field: show/hide toggle, Enter runs the unlock, Indian
  government hints (e-Aadhaar/e-PAN/ITR-V/bank statements), owner
  password noted as accepted.
- Speed: qpdf wasm preloads on page mount for password tools, so the
  first upload does not wait on the engine download.
- Encrypt: 127-byte password truncation (above) + UI note.

Files: `src/lib/qpdfDecrypt.ts` (preload, inspect, truncate,
Encrypt-dict parser), `src/tools/SecurityPrivacyTools.tsx` (batch UI).

## Proof

- Offline engine matrix: RC4-40, AES-128, AES-256, owner-only,
  owner-password, Unicode, spaces — all unlock, output unencrypted,
  wrong password rejected as PdfPasswordError. Parser check:
  AES-256 R6, owner-only blocked list, RC4-40 R2, AES-128 R4.
- Build exit 0 (1981 pages), harden exit 0, bare-name 0.
- Local headless Chromium (dist): 3-file batch — owner-only
  auto-unlocked + downloaded, AES-256 + RC4-40 waited, Show toggle,
  Enter unlocked both, ZIP with both outputs, 0 exceptions. ZIP
  contents verified unencrypted byte-wise.
- Deployed production 490b5f7d, then 0051adad after fixing an
  over-escaped regex in the Encrypt-dict parser (needs-password card
  showed no scheme on first live check — caught live, fixed, parser
  unit-checked, rebuilt, redeployed).
- Live curl: /unlock-pdf/ + /remove-password/ 200, new chunk served.
- Cloud browser live check: batch upload PASS (owner-only auto-unlock
  with AES-256/3 pages/blocked/verified, aes256 needs-password, Enter
  unlocks losslessly, hints + Show toggle present); re-check after fix
  PASS ("AES-256 (security revision 6) open password" before entry).

## Todo item closed

PDF unlock vs Jellykit DONE: same files unlock both sides; ours now
also does batch + ZIP, auto-download, page count, verified-unencrypted
proof, government-password hints and engine preload — none of which
Jellykit has. Next buildable item: Jellykit invoice-generator features
(SignValid live test still blocked on the user's genuine CCA PDF; GTA
stays deleted).
