# Batch 74 — Project structure cleanup (2026-12-12, user order 23:54 IST)

Audit method: full import graph from every page/layout (static imports),
plus Worker-URL, dynamic-import, script and config greps. A file was
deleted only when every check agreed it is unused.

Deleted (confirmed unused every way):
- src/lib/favorites.ts — zero imports anywhere; home page does
  favorites inline via localStorage. Exports getFavs/isFav/toggleFav/
  getRecent/pushRecent referenced nowhere.
- package.json deps bcryptjs, ts-custom-error, wasm-feature-detect —
  zero imports (bcrypt tool uses hash-wasm).

Kept after checking (looked dead, actually used):
- src/lib/geminiWorker.ts — loaded via `new Worker(new URL(...))`.
- @zxing/library — peer of @zxing/browser.
- rust-wasm/ — Rust source mirrored by wasmAccel.ts.
- gemini/changed-v1.md — change notes. public/_redirects — wrangler path.
- Everything else in src/ is reachable from a page (146 files audited,
  0 unresolved imports).

README: added Project structure section (tree, build, deploy, rules)
above the batch history. Build exit 0, 1956 pages, deployed.
