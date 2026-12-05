# 12th changes — editor full width + duplicate-tool audit & merges (2026-12-06)

User order 2026-12-05 23:52 IST: "give the pdf editor full width please man that much small redesign please and also audit our site all urls and find if we have any duplicate tools then merge them please".

## 1. PDF editor full width

Root cause: `[slug].astro` wraps every tool in `max-w-5xl` (1024px) and the editor canvas was capped at `max-h-[480px]` — the chemistry page displayed only ~480px wide.

- `src/pages/[slug].astro`: `<main>` and the tool-card div take conditional classes — `tool.module === 'edit'` → main `mx-auto w-full px-3 py-6 sm:px-4`, card `p-3 sm:p-4`; every other module unchanged (`max-w-5xl px-4 py-8 sm:px-6`, card `p-5 sm:p-7`).
- `src/tools/EditAnnotateTools.tsx`: desktop `baseScale` 1.35 → 1.5; canvas scroll container `max-h-[480px]` → `min-h-[480px] max-h-[calc(100vh-260px)]`; thumbnails rail `max-h-[560px]` → `max-h-[calc(100vh-260px)]`. Canvas already had `max-w-full` and %-based overlays, so they follow automatically.

**Live test (deployment `a218be1a`, 5/5 PASS, 1920px viewport):** editor shell ~1,853px wide (~97% of browser width), rendered PDF page ~1,150–1,170px at 100% zoom, tall portrait page filling the viewport height with vertical scroll, all three rails/panels render, in-place edit ("COURSE NAME: INORGANIC CHEMISTRY" → + "X") + Apply works, no overlap / no horizontal scroll / no cut-off buttons.

## 2. Duplicate-tool audit — 872 tools, 4 true duplicates merged

Script `~/workspace/zeropdfs-audit/dedupe-audit.py` (parses tools.ts; sections A exact-name / B generic-stripped / C slug near-dupes). Result: **872 tools parsed, NO slug collisions, section A empty** (batch-10 dedupe already removed exact duplicates). Every candidate in sections B/C was verified by reading the actual component branches — most are direction pairs or presets, NOT duplicates. **868 tools after the merges.**

### Merged (4) — tools.ts entry removed, alias → canonical in `src/lib/slugAliases.ts` (`DEAD_SLUG_REDIRECTS`, now 66 entries)

| Removed | Kept (canonical) | Proof of duplication |
|---|---|---|
| `yaml-json` (jk-dev) | `yaml-to-json` (jk-extra) | Both branches do exactly `JSON.stringify(parseYamlSubset(input), null, 2)` — same engine, same output |
| `gif-maker-media` (jk-image) | `gif-maker` (jk-image) | No branch for either in JellykitImageStudio — identical generic-converter behaviour |
| `image-filters` (jk-image) | `image-effects` (jk-image) | No branch for either, no FILTER_PRESETS entry — both just convert |
| `utm-cleaner` (jk-dev) | `url-cleaner` (jk-dev) | Same branch (`s === 'url-cleaner' \|\| s === 'utm-cleaner'`), same param-stripping, same output |

Alias URLs verified live (deployment `b10cdd33`, all 200): `/yaml-json/` → "YAML to JSON Converter", `/gif-maker-media/` → "GIF Maker", `/image-filters/` → "Image Effects", `/utm-cleaner/` → "URL Cleaner". Sitemap 907 → 903 URLs; pages stay 969 (alias pages replace the removed ones).

### Verified NOT duplicates (kept)

Direction pairs (base64/base64-decode, encrypt/decrypt-file & -text, url-encoder/decoder, hex-encoder/decoder, csv-to-pdf/pdf-to-csv and all other X-to-Y/Y-to-X pairs, csv-to-json vs csv-to-jsonl); `curl-converter` (curl→code via curlToCode) vs `curl-generator` (URL+method→curl/fetch/axios) — different; `file-hash` (file input) vs `hash-generator` (text textarea) — different; `compress-pdf-to-50kb/100kb/200kb/300kb/500kb/1mb/2mb` and `compress-image-to-50/100/200kb` — one tool with a `preset.targetKB` in tools.ts, but distinct target sizes = keep as separate pages; `split-pdf` vs `split-pdf-by-size/by-text/in-half/by-bookmarks` — different modes, keep; `scientific-calculator` vs `scientific-calculator-pro` — pro is the batch-8 upgrade, keep; `image-palette` vs `palette-generator`, `image-to-ascii` vs `ascii-converter`, `svg-to-pdf` vs `svg-tools`, all distinct calculators — keep. Section C output is mostly levenshtein noise on short calculator slugs.

### file-hash — fixed, not merged

The audit first flagged file-hash as unimplemented (no `file-hash` branch found by grep). Live test showed otherwise: a generic `s.startsWith('file-')` branch (JellykitDevDataTools line ~366) catches it — the page auto-hashes on upload and shows File / Size / Type / Magic / Entropy / SHA-256 / MD5. The gap was only SHA-512 and SHA-1 missing. Fix: the generic branch now appends SHA-512 + SHA-1 when `s === 'file-hash'` (other file-* tools keep the short output). A first attempt added a separate file-hash branch — it was dead code (the generic branch matches first) and was removed. **Live re-test (deployment `77bd128b`): all four hashes present** — SHA-256 `a8ba3872…`, SHA-512 `c0c1a8e0…`, SHA-1 `db451ce8…`, MD5 `15fdbbb8…`. Still open on file-hash/hash-generator (fix-list line 431): SHA-384, HMAC, Hex/Base64 output, Uppercase, expected-hash verify, per-hash copy, text-input mode for file-hash.

## Still open from this audit

The merged survivors still need their real depth work (IMG batch): gif-maker needs a real GIF encoder (frames, duration, loop, colours — fix-list line 464); image-effects needs the 21-effect panel + 12 named filter presets (line 351); yaml-to-json needs the JSON→YAML direction, indent choice, live conversion, validity badge, download (line 650); url-cleaner needs the removed-parameters list + parts breakdown (line 815). Merging the duplicates does not close those entries.
