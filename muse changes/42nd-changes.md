# 42nd Changes — Deploy GitHub main HEAD 75dd505 to Cloudflare (2026-12-10)

## What this batch is

Not a code batch. The code was already written and pushed to `gogibeta/zeropdfs` (main,
HEAD `75dd505`) by the qwenpaw session: build fixes plus the remove-background CDN
lazy-load. Its deploy was left undone because `wrangler` was unauthenticated there.
Satwik asked in chat to deploy the leftover + latest GitHub to Cloudflare. This batch
is the sync → rebuild → deploy → live-verify of that HEAD.

## Code shipped in HEAD 75dd505 (from the other session, verified here, not re-written)

- `82c2d8f` — restored missing build modules: `src/components/PdfPreview.tsx`
  (live PDF thumbnail preview, lazy pagination, page-range select, reorder/rotate/delete
  across all 6 PDF tool suites), `src/lib/passportOutfits.ts` (vector SVG outfit overlays
  for men/women/children + cached canvas renderer), `inspectPemCertificate` in
  `src/lib/cryptoEngine.ts` (zero-dependency X.509 ASN.1 DER inspector).
- `75dd505` — `src/lib/imageEngine.ts` loads `onnxruntime-web@1.21.0/dist/ort.webgpu.min.mjs`
  from jsDelivr on demand; the 23 MB `ort-wasm-simd-threaded.jsep.*.wasm` no longer ships
  in `dist/`. `package.json` drops `@imgly/background-removal`, `@mediapipe/tasks-vision`,
  `html2canvas`; adds pinned `onnxruntime-web: 1.21.0`.
- `614a8d4` — third-party-named tool files renamed (`Jellykit*` → `Zero*` modules,
  `photobaer-studio` slug → `pro-photo-studio`).
- `gemini/changed-v1.md` updated in IST and UTC.

## Sync (local working copy was behind GitHub main)

- Downloaded the GitHub main tarball via the Gogibeta helper and rsynced it into
  `~/workspace/zeropdfs-site` (`--delete`, keeping `node_modules/`, `dist/`, and the
  local draft `muse changes/41st-changes.md`).
- Found and removed a stray literal `~` tree inside the working copy
  (`zeropdfs-site/~/workspace/zeropdfs-audit/dev/pdfTextEdit.cjs`, 996K, a batch-41
  dev artifact written through an unexpanded tilde). The real file at
  `~/workspace/zeropdfs-audit/dev/pdfTextEdit.cjs` was untouched.
- After sync: 0 `Jellykit*` files, 8 `Zero*.tsx` files, CDN loader present at
  `imageEngine.ts:420`, `inspectPemCertificate` present in `cryptoEngine.ts`.

## Build verification (rebuilt locally, not trusted from the other session)

- Command: `node scripts/gen-seo-assets.mjs && node node_modules/astro/astro.js build
  && node scripts/harden-dist.mjs` — exit 0.
- 1,854 pages built; 1,955–1,958 files in `dist/`; harden-dist: 0 real `.map` leaks,
  5 intentional Honey decoys.
- `dist/pro-photo-studio/index.html` and `dist/remove-background/index.html` present.
- 0 `*ort-wasm*` files in `dist/`; largest file 3,485,872 bytes (`avif_enc` wasm),
  well under the 25 MiB Pages limit.
- 0 `jellykit` and 0 `photobaer` references anywhere in `dist/`.
- Bare-name check on built chunks (a bare original name = unbound global = live crash):
  `PdfPreview(` 0, `drawOutfit(` 0, `PASSPORT_OUTFITS` 0, `inspectPemCertificate(` 0.
  Bundling proven by strings: `"Basic Constraints"` in `cryptoEngine.*.js`,
  `"outfit"` in `ViralTrendsTools.*.js`, `ort.webgpu.min.mjs` in `imageEngine.*.js`,
  canvas logic in `PdfPreview.*.js`.

## Deploy

- Tool: `cf_pages.py deploy ~/workspace/zeropdfs-site/dist` (Ahanmishra07 account).
- Deployment: `65eff3b1` (`65eff3b1-ab4f-4800-b7a3-2e394401fb3d`), 1,955 assets.
- URL: https://65eff3b1.zeropdfs.pages.dev — promoted to production immediately.

## Live verification

Curl (status + served HTML):

- `65eff3b1.zeropdfs.pages.dev/pro-photo-studio/` 200, `/remove-background/` 200, `/` 200.
- `zeropdf.cv/pro-photo-studio/` 200, `/remove-background/` 200, `/` 200.
- `zeropdfs.pages.dev/` 301 → `zeropdf.cv/` (path + query preserved; checked
  `/pro-photo-studio/` → `https://zeropdf.cv/pro-photo-studio/`).
- Production `/pro-photo-studio/` HTML contains the `ZeroPhotoStudio.*.js` chunk
  reference, proving production serves the new deployment, not a cached old page.

Browser render check (cloud browser, load-only, no uploads, 2026-12-10 ~16:03 IST):

- `/pro-photo-studio/` on the preview URL: full Pro Photo Studio UI renders
  (heading, Open Photo / New Canvas, Undo/Redo, rotate/flip, Before/After, zoom,
  PNG export, Move/Transform/Brush/Eraser/Text/Pick Color, RGB histogram,
  RAW / LAYERS / PRESETS tabs, all sliders). No visible console errors, no failed requests.
- `/remove-background/` on the preview URL: full tool UI renders (dropzone, Settings,
  Method: Auto, Preview pane). No visible errors. No file uploaded, so the CDN
  onnx loader firing on Run was not exercised in the browser.
- `zeropdf.cv/pro-photo-studio/`: renders identically to the preview deployment
  (same title, same 129-element structure).
- Browser-view limitation: chunk filenames and the jsDelivr `ort.webgpu.min.mjs`
  reference are not visible in rendered page text; both were already verified from
  the built chunks and the served HTML above.

## Still NOT DONE

- Batch 41 live verification (TJ-kern edit flow, crop, reorder, Page panel) is still
  blocked on the user approving the `word-style.pdf` upload card, pending since
  2026-12-09 17:06 IST.
- After batch 41: 12 older FIXED re-tests, 162 Toffeekit feature gaps, 106 genuinely
  missing tools (todo.md top unchecked still line 34, "Editor still open").
