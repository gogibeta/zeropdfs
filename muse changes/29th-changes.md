# 29th changes — MISC batch: the leftover fix-list items, live-verified 30/30

Deployment chain: `1fc49c59` (all code, first verification 21/30) → `ae467e25` → `12d5a03d` (Trends import + text-state fixes) → `aceb44ea` (boleto factor, wrong base) → `edcb8c06` (boleto factor, correct base — all PASS). Final verification 2026-12-06 21:38–21:40 IST.

## What was wrong

The MISC fix-list lines (~956–1004) plus leftovers: tools that echoed input, shared mislabelled inputs, missing modes, or were silently aliased to a different tool. All rebuilt with real logic; every value below was node-verified against known values before the live run.

## ExtraWasmSeoTools.tsx

- **latex-math-renderer**: own branch — KaTeX 0.16.11 lazy-loaded from jsDelivr (script + CSS), `renderToString` displayMode, throwOnError:false, quadratic-formula and E=mc² presets. Was: echoed the input. Verified: proper KaTeX fraction with square root, "Typeset with KaTeX."
- **mermaid-diagram-editor**: Mermaid 10 lazy-loaded, `initialize({startOnLoad:false, securityLevel:'strict'})`, SVG preview + Download SVG + Flowchart/Sequence presets; errors surfaced.
- **git-diff-viewer**: unified-diff parser, coloured rendering, +adds/−dels per file. Verified: red −old line, green +new line, "+1 −1 across 1 file(s)".
- **meta-og-serp-preview**: added Facebook/OG card + X card previews + length advice (title 50–60, desc 140–160).
- **markdown-slide-deck**: slides render via new `renderMiniMd()` (escapes HTML; h1–h3, bold/italic/code/links, ul/ol, hr) instead of raw `<pre>`. Verified: "**very bold**" renders bold on slide 3.
- **exif-gps-inspector**: own branch — parseExif tags table + GPS decimal coords + Google Maps/OpenStreetMap links + honest no-EXIF/no-GPS states. Was silently optimising to WebP. Verified on photo.jpg (no EXIF): honest "No EXIF tags found", no WebP download offered.
- **password-entropy-analyzer**: 28-entry common-password set → "VERY WEAK — dictionary" verdict; crack times at 10/s, 1e10/s, 1e4/s, humanised. Verified: "password123" → VERY WEAK, 11 chars, 56.9 bits.
- **base58-codec**: `fromBase58()` (BigInt, leading-'1' → zero bytes) + Encode/Decode toggle. Verified: "hello" → "Cn8eVZg" → "hello".
- **ics-calendar-generator**: real fields (summary/date/start/end/location/desc), UTC DTSTART/DTEND, UID, ICS escaping. Was: hardcoded SUMMARY + fixed date. Verified: entered title/date/times appear verbatim in the .ics.
- Already real (no change): jwt-hs256-signer, aes-256-gcm-vault, email-signature-builder, audio-trim-fade, csv-sql-filter, subnet, cron.

## SocialCreatorCalcTools.tsx

- **youtube-timestamp-chapters**: `parseChapters()` — MM:SS/HH:MM:SS parse, validation (first must be 00:00, strictly increasing, ≥10 s gaps), Copy, ✓ valid state. Verified: both error cases fire, valid list copies formatted.
- **youtube-title-tag-optimizer**: `scoreTitle()` 0–100 (length 40–60, number, bracket hook, power words, ALL-CAPS and double-punct penalties), issue list, suggested tags + Copy. Verified: "7 Best Free PDF Tools [2026 Guide]" → 87/100 Strong; "pdf" → 47/100 with issues.
- **threads-x-thread-maker**: `splitPosts('x'|'threads')` — word-boundary chunks (limit−8 reserve), numbered i/total, Copy thread. Was: sliced every 265 chars mid-word. Verified: X → 3 posts, Threads → 2 posts, no mid-word cuts.
- **instagram-bio-formatter**: `formatBio()` — emoji / fancy (mathematical bold Unicode) / clean styles, char count vs 150 + over-limit warning + Copy. Verified: 45/150 emoji, 78/150 fancy, 258/150 over-limit warning.
- **x-tweet-card-maker**: `drawTweetCard()` — canvas 1200×560, avatar initial, name/handle, wrapped text, stats line, PNG download. Was: served the X/LinkedIn Post Formatter. Verified: card renders, tweet-card.png (59 KB). Note: the page heading still reads "X / LinkedIn Post Formatter" — cosmetic, the tool itself is the card maker.
- **solar-panel-roi-calculator**: own UI — gen = size kW × 1,500 kWh/kW/yr; savings = min(gen×tariff, annual bill); payback = cost/annualSavings; 25-year net. Was: reported 4,166.7 years from shared mislabelled inputs. Verified: defaults → 4,500 kWh, ₹36,000/yr savings, **Payback 5.0 years**, 25-year net ₹720,000.
- **ev-vs-petrol-calculator**: own UI — petrol ₹/mo = km×30/mileage×price; EV ₹/mo = km×30/eff×elec price; monthly/5-year totals + price-gap payback years. Verified: petrol ₹7,000/mo vs EV ₹1,371/mo, saves ₹5,629/mo, gap pays back in 4.4 years.
- **concrete-paint-tile-calculator**: mode tabs — paint (area×coats/350 gal), tiles (area/tile² +10% wastage + boxes), concrete (L×W×depth → m³, ~7.5 bags/m³ cement 1:2:4, sand, aggregate). Verified: paint 0.69 gal (2 coats, 120 sq.ft); tiles 33 (+10% wastage, 4 boxes); concrete 1.13 m³, ~9 bags, sand 0.48 m³, aggregate 0.95 m³.
- **sleep-cycle-calculator**: wakeTime input → bedtimes for 6/5/4/3 cycles (wake − cycles×90 min − 15 min fall-asleep), 5 cycles marked recommended. Verified: wake 07:00 → 21:45 (6), 23:15 (5, recommended), 00:45 (4), 02:15 (3).
- youtube-rpm / saas-mrr / cloudflare-egress / gpa keep the generic 3-input bottom UI (unchanged, working).
- **Fixed after first verification**: title-optimizer and bio-formatter shared the thread-maker's `threadText` state, so they opened prefilled with "Paste your long article or story here...". Now separate `bioText` / `titleText` state (bio defaults to "Coffee lover | Travel photographer | Mumbai", title opens empty). Verified: title box opens empty (35/100 Weak empty-state), bio box opens with the short sample.

## TrendsGlobalTools.tsx

- **canada-2026-income-tax**: province select (ON/BC/AB/QC/MB/SK/Federal-only) + provincial bracket tables added to the existing federal calc (14% base, $16,452 BPA); provincial brackets labelled "2026 estimates — verify before filing". Verified: ON, income 100000 → Federal $14,392.73 + Provincial $7,094.79 = $21,487.52 (21.5%).
- **korea-4-major-insurance**: result now appends Net Pay after 4대보험 (before income tax). Verified: ₩3,000,000 → deductions ₩291,521 → Net ₩2,708,479.
- **india-gstin-validator-decoder**: full state-name table (22 = Chhattisgarh etc.) + real mod-36 check-digit validation (factor 1/2 alternating, floor(p/36)+p%36). Node-verified: 27AAPFU0939F1ZV validates. Live: ✓ Valid, Maharashtra (27), PAN AAPFU0939F, check digit OK; 22AAPFU0939F1ZV correctly flagged "bad check digit (expected 5, got V)".
- **verificateur-siren-tva-nir**: Luhn verdicts — SIREN (✓/✕ + FR TVA key when valid), SIRET 14-digit (Luhn + SIREN/NIC split), NIR key check kept. Verified: 732829320 → valid, TVA FR95732829320; 123456789 → invalid.
- **wareki-seireki**: reverse conversion added (Reiwa 7 / R7 / 令和7 / H31 / Showa 64 → CE year; bases Reiwa 2018, Heisei 1988, Showa 1925, Taisho 1911, Meiji 1867). Verified: "Reiwa 7" → 2025 CE (Snake); 2026 → Reiwa 8 (Horse).
- **llm-token-cost**: GPT-4o ($2.50/$10.00) + GPT-4o mini ($0.15/$0.60) rows added at top of the model table. Verified present, plus GPT-4.1, GPT-5, Claude Sonnet 4.5, Gemini 2.5 Pro, Llama 3.3 70B, DeepSeek V3.1, Mistral Large 2.
- **calcolo-codice-fiscale**: Generate mode — surname/name consonant rules (name ≥4 consonants → 1st/3rd/4th), month letters ABCDEHLMPRST, +40 day for women, Belfiore place code input, check character (odd/even tables). Node-verified: Rossi Mario 1980-05-15 H501 → **RSSMRA80E15H501Q**. Live: exactly that.
- **leitor-gerador-boleto-febraban**: read mode validates the 3 field Mod-10 DVs on 47-digit lines (verdict names the failing field); 48-digit guia honestly notes Mod-11 not validated. Generate mode — bank code + amount + due date → valid 47-digit linha digitável (Mod-10 field DVs + Mod-11 barcode DV, due factor, free field zeros, Copy button). Node-verified: mod10('001905009') = 5 (Banco do Brasil sample).
- **Fixed after first verification (systemic — all 8 tools mounted empty)**: `TrendsGlobalTools.tsx` used `useState`/`useEffect` 37 times with NO React import — an unbound global, so the first render threw and every tool in the file showed an empty white workspace after the loading spinner (same class as the batch-16 `passportHasFace` bug; esbuild does not catch unbound globals). Fix: one line — `import React, { useEffect, useState } from 'react';`. All 8 tools verified PASS after it.
- **Boleto due-date factor (fixed twice)**: first fix used base 2022-02-22, which produced factor 1773 for 2026-12-31 — self-consistent but wrong against real bank boletos. The 4-digit factor actually hits 10000 on **2025-02-22** (verified by arithmetic: days since 1997-10-07 = 10000 exactly that day), so the FEBRABAN reset base is 2025-02-22 and the factor restarts at 1000. Correct factor for 2026-12-31 is **1677**. The reader disambiguates old-base vs new-base factors by closeness to today (right for every live boleto; verified against old boletos due 2020-06-15 and 2024-01-15, which still decode correctly). Live-verified: generate → 47-digit linha, factor 1677, barcode 44 digits, Mod-11 DV 6; read-back → "Boleto Bancário (47d) · Banco: 001 · Vencimento: 2026-12-31 · Valor: R$ 150.00 · ✓ Dígitos verificadores Mod-10 válidos".

## HandoffStudentMiscTools.tsx

- **citation-generator**: conditional punctuation — segments joined only when present; blank Publisher no longer leaves "..". Node-verified all styles/blank combos; live: APA/MLA/Chicago clean with Publisher blank.
- **plagiarism-checker**: score line now reads "4-Gram Overlap with the pasted reference: X% — this is NOT a plagiarism verdict and does NOT check the web". Live: 70% overlap (16 matching phrases), honestly labelled, header says local offline comparison.

## BusinessCollabTools.tsx

- **GST split**: `credit-note`, `expense-report`, `proforma-invoice`, `purchase-order` removed from BUSINESS_ALIAS **and** DEAD_SLUG_REDIRECTS (each appeared twice — both copies removed; verified 0 remaining); `packing-slip` removed from BUSINESS_ALIAS (already a real tools.ts entry). 4 new real tools.ts entries (module `business`, category "Business & Collab") → **874 tools total, all unique**. Per-document PDF generation: credit note = NEGATIVE amounts + "Against Original Tax Invoice: {docRef}" + tax-credit lines; expense report = amounts as spent, NO GST added; packing slip = quantities ONLY, no prices/tax, ship from/to + order no.; proforma = "PROFORMA INVOICE — NOT A TAX INVOICE" + estimated tax + no-ITC note; purchase order = PO no. + supplier + order total. UI: per-doc labels/placeholders, docRef input, GSTIN + inter-state hidden for expense/packing, HSN hidden for expense, rate hidden for packing, per-doc totals bar + button label. Kept aliases: invoice-generator, invoice-hours, bill-generator, receipt-generator.
- Live-verified, PDF bodies confirmed with `pdftotext`: credit note "CREDIT NOTE (GST)", CREDIT TOTAL −₹1,180.00; proforma "PROFORMA INVOICE NOT A TAX INVOICE", "No input tax credit can be claimed"; packing slip "PACKING SLIP", items + quantities only, "No prices on this slip".
- **collab-whiteboard**: share link added — "Copy share link" puts canvas PNG data URL in `#wb=` hash; useEffect on mount restores it; honest note: snapshot-based, NOT live co-drawing. Verified: stroke drawn, link copied, "Share link copied — opening it loads this exact board."

## ViralTrendsTools.tsx

- **cps-click-speed-test**: real timed test — 5 s/10 s selector, first click starts, live CPS + countdown, end panel "N clicks in Ts = X.XX clicks per second" + rating (Elite ≥10, Very fast ≥8, Fast ≥6, Average ≥4) + best score in localStorage `zeropdf-cps-best`. Was: bare click counter. Verified: 5 s test, "TIME UP! 1 clicks in 5s = 0.20 clicks per second Slow — keep practising Best on this device: 0.2 CPS".
- GTA slugs in this file already rebuilt in batch 25 — fix-list MISC-4/5 GTA entries predate batch 25, confirmed already-closed.

## JellykitImageStudio.tsx + imageEngine.ts

- **imageEngine sobel**: `threshold?: number` added to the PixelOp — magnitude below threshold → black. hueRotate verified exact in node (red 120° → (24,42,255)). NOTE: `applyPixelOp(data,w,h,op)` takes a SINGLE PixelOp, not an array (an earlier array test "failure" was a test bug).
- New states + run() overrides + settings sliders (placed as siblings AFTER the image-effects block — first attempt landed inside a conditional and broke JSX; fixed + re-verified): hue-shift → hueRotate(hueShiftDeg); edge-detection → sobel(threshold); halftone-generator → halftone(cell); vignette-effect → vignette(strength).
- **pixel-art-maker**: own branch — processImageCanvas pixelOp pixelate block=pixelArtSize + size slider (4–64). Verified: 16px blocks, visibly pixelated, photo_pixel_art.webp.
- **batch-crop**: own branch — RegionOverlay single rect, same crop % applied to ALL files with optional aspect (1:1/4:3/16:9/3:2, centred shrink), ZIP output. Verified: photo.jpg + person2.jpg → batch_cropped_2.zip with both cropped images.
- **phone-mockup**: mockup branch forces frame='phone' for this slug; frame select hidden. Verified: dark-navy rounded phone frame with notch, photo_mockup_phone.png.
- Live-verified sliders: hue-shift 120° (preview visibly shifted, photo_hue-shift.webp), edge threshold control (photo_edge-detection.webp), halftone dot cell 6px, vignette darkening 60%.

## JellykitDesignCssTools.tsx

- **mesh-gradient-generator**: per-blob controls — 3 blobs each with colour + X/Y/size sliders, base colour (meshBase '#0f172a'), Randomize button; CSS output includes background-color + gradient. Verified: moving Blob 1 X 20% → 91% changed CSS to `radial-gradient(at 91% 20%, #f472b6 0, transparent 70%)` and visibly moved the pink blob.

## Verification

30/30 MISC items PASS live (deployments `1fc49c59`, `12d5a03d`, `aceb44ea`, `edcb8c06`), plus the batch-28 re-checks in the same runs. Node-verified values: GSTIN 27AAPFU0939F1ZV, codice fiscale RSSMRA80E15H501Q, boleto mod10('001905009') = 5, hueRotate red 120°, boleto factor 1677 round-trip, old-boleto reader dates.
