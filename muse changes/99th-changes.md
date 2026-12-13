# Batch 99 — File Hash additions (2026-12-13)

Watchdog resume: heartbeat stale 20 min (last beat 18:57 IST, batch 98),
no browser task or subagent running. Top item (SignValid live positive
test) blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89). Resumed the PDF competitor gaps item.

Dedupe check first (no-duplicates rule): deskew-pdf already exists
(zp-viral, StudentPdfBatchTools — built by the other agent), rename is
covered by batch-rename (find/replace + prefix/suffix + ZIP), so neither
was rebuilt. The file-hash additions from the todo spec were genuinely
missing: the tool only printed a plain-text MD5/SHA-1/256/512 report.

## Change

`src/tools/ZeroDevDataTools.tsx` — dedicated `file-hash` branch (before
the generic file-* handler) + tool description in `src/data/tools.ts`:

- File mode and text-input mode (UTF-8), both showing MD5, SHA-1,
  SHA-256, SHA-384 (new) and SHA-512 rows with per-hash Copy buttons.
- HMAC with a user key: HMAC-SHA-256/384/512/1, recompute button when
  the key/algorithm changes after hashing.
- Hex / Base64 output toggle and an Uppercase-hex toggle. Raw hex is
  the stored form; both are display transforms only, so copy and
  verify never drift from the real digest.
- Expected-hash verify: paste a hex (spaces/colons/case ignored) or
  Base64 hash; green match naming the algorithm, red no-match.
- File mode keeps the old report's context line (name, size, detected
  type, entropy). MD5/SHA-1 labelled checksum-compatibility only.
- De-slop: 44px targets, labelled inputs, one primary CTA in text mode.

## Proof

- Known vectors (Node crypto, "hello"): SHA-384 59e17487…, HMAC-SHA-256
  key="key" 9307b3b9…, SHA-256 Base64 LPJNul+wow4m… — all matched live.
- Build exit 0 (1984 pages, sitemap 1034), harden exit 0, bare-name 0
  for all new identifiers in the built ZeroDevDataTools chunk.
- Deployed production f73ed515.
- Cloud browser live check PASS all 6 steps at
  zeropdf.cv/file-hash/?v=batch99check: text "hello" rows exact
  (MD5/SHA-1/256/384/512), Base64 toggle, uppercase toggle, expected
  hash match (green, SHA-256) and mismatch (red), HMAC-SHA-256 row
  exact after typing key + recompute.

## Todo item progress

PDF competitor gaps: file-hash additions DONE; deskew already built by
the other agent, rename covered by batch-rename (noted, not duplicated).
Remaining gaps: pdf-forms creator, URL-to-PDF, pdf-remove-metadata
fields-first. SignValid live test still blocked on the user's genuine
CCA PDF; GTA stays deleted.
