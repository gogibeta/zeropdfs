# Batch 91 — SignValid document signature guides (2026-12-13)

Watchdog resume: heartbeat stale 24 min (last beat 13:08 IST, batch 90),
no browser task or subagent running. GitHub todo matched local exactly
(44 unchecked). Top item (SignValid live positive test) is blocked on
the user's genuine CCA-signed PDF — cannot be fabricated — so resumed
the next buildable item, todo line 34 (SignValid guide pages). GTA not
touched (deleted batch 89, user order). One guide file on GitHub was
newer than local (fix-validity title, other agent) — pulled before
editing, not regressed.

## Before

Only 3 signature guides existed (fix-validity-unknown,
digilocker-verify, certificate-authorities), with no index page, no
per-document pages, and no link to any guide from the signature
checker tool itself. Sitemap listed the 3 guides by hand.

## Change

- `src/data/signGuides.ts` (new): data for 17 document guides —
  e-Aadhaar, e-PAN, ITR-V, Form 16, GST registration, Udyam, CoWIN,
  Voter ID (EPIC), eCourts orders, CRS birth, CRS death, e-District,
  income, caste, domicile/residence, ration card, board marksheet.
  Each entry: issuer, how the checker recognises the document from its
  signature (matching `recognizePdfDocument`), PDF password format
  where the issuer sets one (e-Aadhaar / e-PAN / ITR-V), intro,
  document-specific failure points, 3 FAQs, related guides. Own words;
  no portal URLs listed (state portals move; the signature chain is
  what decides genuineness).
- `src/pages/guides/[slug].astro` (new): one template renders every
  document guide — who signed it, password note, 3-step verify flow,
  failure points, FAQ cards + FAQPage JSON-LD, related-guide buttons,
  44px targets, focus rings.
- `src/pages/guides/index.astro` (new): guides hub — 3 core guides +
  17 document cards.
- `scripts/gen-seo-assets.mjs`: sitemap now includes `/guides/` plus
  every document guide slug parsed from `signGuides.ts`, so sitemap
  and pages cannot drift. Sitemap 933 → 951 URLs.
- `src/tools/SecurityPrivacyTools.tsx`: signature checker now links to
  `/guides/` ("Read the signature guides by document").
- The 3 existing guides link back to `/guides/` and got 44px button
  targets (de-slop pass).

## Proof

- Data check: 17 unique slugs, every related slug resolves, 51 FAQs.
- Build exit 0 (1900 pages, was 1882), harden exit 0, sitemap 951
  URLs with 21 guide URLs; dist guide pages contain their document
  content, no `[object Object]`.
- Deployed production 36b31de6, then c0f2c5d4 after a live-found copy
  fix ("Verify a e-Aadhaar" → "Verify your e-Aadhaar PDF now").
- Cloud browser live check 4/4 PASS (guides index with 17 document
  cards, e-Aadhaar guide → checker click-through, checker guides link
  → /guides/, ITR-V guide password + related buttons) + fix re-check
  PASS. No layout defects.

## Still open on this todo item

21 guide pages live of the 100+ target. Remaining: state e-District
pages (per-state portal + signing chain — needs per-state facts, not
fabricated) and upload-size guides. Item stays unchecked in todo.md.
