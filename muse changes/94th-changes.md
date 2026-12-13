# Batch 94 — SignValid error-message guides (2026-12-13)

Watchdog resume: heartbeat stale 32 min (last beat 15:45 IST, batch 93),
no browser task or subagent running. GitHub todo and every file this
batch touches matched local exactly. Top item (SignValid live positive
test) is blocked on the user's genuine CCA-signed PDF — cannot be
fabricated — so resumed the next buildable item, todo line 34
(SignValid guide pages), taking the final error-message set. GTA not
touched (deleted batch 89, user order).

## Before

73 guide pages live (3 core + 17 document + 16 upload-size + 36 state
+ index) of the 100+ target. Nothing answered the error-message
searches: "at least one signature has problems", expired/revoked
certificates, or a signature broken by compressing, merging, splitting,
unlocking, editing, printing/scanning, or WhatsApp/email processing.

## Change

- `src/data/errorGuides.ts` (new): data for 29 error-message guides —
  viewer banners (problems/invalid/altered/identity unknown), certificate
  states (expired, not yet valid, revoked, revocation check failed,
  chain building failed, untrusted/self-signed, unsupported algorithm,
  missing timestamp), breakage routes (compress, merge, split, unlock,
  edit, print/scan, WhatsApp/email), situations (no signature found,
  invisible in Chrome/mobile, multiple signatures, certified-document
  restrictions, too large to upload, valid-but-changed) and document
  cases (DigiLocker, e-Aadhaar in Adobe, Form 16/ITR-V, GST). Each:
  plain meaning, 3 usual causes, 3 fixes, 3 FAQs, in our own words.
  The honest line throughout: a viewer without the CCA India roots
  abstains on genuine Indian government PDFs, which is different from
  a broken signature; revocation is reported as not checked.
- `src/pages/guides/error/[slug].astro` (new): one template renders
  every error guide — meaning, honest-distinction box, causes, fixes
  plus checker step, FAQ cards + FAQPage JSON-LD, checker / validity-
  unknown / neighbour buttons, 44px targets, focus rings.
- `src/pages/guides/index.astro`: new "Signature errors, explained"
  section with all 29 cards.
- `scripts/gen-seo-assets.mjs`: sitemap now also parses
  `errorGuides.ts` slugs, so sitemap and pages cannot drift.
  Sitemap 1003 → 1032 URLs.

## Proof

- Data check: 29 unique slugs, 87 FAQs.
- Build exit 0 (1981 pages, was 1952), harden exit 0, sitemap 1032
  URLs with 29 error-guide URLs; dist pages contain their content,
  no `[object Object]`, guides index carries all 29 cards.
- Deployed production 3390662f. Live curl (cache-busting
  `?v=batch94check`): /guides/, at-least-one-signature-has-problems,
  signature-broken-after-compressing and
  e-aadhaar-signature-not-verified-in-adobe all 200 with correct
  titles; live sitemap carries all 29 error URLs (1032 total).
- Cloud browser live check 4/4 PASS (guides index error section with
  29 cards counted, problems guide via card click-through with causes
  + fixes + FAQs + buttons, compressing guide stating never compress
  the signed original, e-Aadhaar guide with neighbour buttons). No
  layout defects. Note: the browser report named two button labels
  that do not exist on the page; curl confirms the real neighbour
  ("Signature is invalid") and 29 unique error links, so the pass
  stands on the verified facts.

## Todo item closed

102 guide pages live (73 + 29), past the 100+ target — todo line 34
marked DONE. Next buildable item: PDF unlock vs Jellykit (GTA line
stays deleted per batch 89; SignValid live test still blocked on the
user's genuine CCA-signed PDF).
