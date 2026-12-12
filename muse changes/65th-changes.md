# Batch 65 — Password remover: automatic removal on upload (2026-12-12)

User correction: upload must TRY automatic removal immediately; only
when automatic removal fails ask for the password, saying so.

- Remove Password / Unlock PDF on file select: probe + attempt unlock
  with empty password right away (pdfstudio qpdf WASM, self-hosted).
  Restrictions-only / unencrypted → unlocked file saved automatically,
  status "Password removed automatically (… → …)", no password field,
  no Run click needed.
- Real open password → banner "Automatic removal failed — this PDF is
  protected by an open password. Enter the password below and run to
  unlock it." + password field appears. Engine failure → same ask
  flow with generic failed text.
- Banner flips to Done after a successful password unlock too.
- Production fea27272 (+ banner polish). Live check 2/2
  (20:01–20:04 IST): auto-removal with zero clicks (935→707 B, no
  field); locked file → automatic-failed banner + field, secret123 →
  "Unlocked losslessly (934 B → 707 B)". Downloads 707 B each.
- Note: main in-page Download button does not start a download in the
  cloud test browser (toast button works) — likely duplicate-download
  blocking after the automatic save; still logged in todo.
