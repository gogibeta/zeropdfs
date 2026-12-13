# Batch 93 — SignValid state e-District guides (2026-12-13)

Watchdog resume: heartbeat stale 32 min (last beat 15:00 IST, batch 92),
no browser task or subagent running. GitHub todo matched local exactly
(44 unchecked), and every file this batch touches matched GitHub.
Top item (SignValid live positive test) is blocked on the user's
genuine CCA-signed PDF — cannot be fabricated — so resumed the next
buildable item, todo line 34 (SignValid guide pages), taking the
state e-District half. GTA not touched (deleted batch 89, user order).

## Before

37 guide pages live (3 core + 17 document + 16 upload-size + index)
of the 100+ target. Nothing answered the per-state question: my
certificate came from MeeSeva / Aaple Sarkar / Digital Gujarat /
Saral Haryana / e-Sevai — who signed it, and why does Adobe question
a genuine state certificate?

## Change

- `src/data/stateGuides.ts` (new): data for 36 state/UT guides —
  all 28 states and 8 union territories. Each entry: the citizen-
  service portal brand certificates come from (MeeSeva in Andhra
  Pradesh and Telangana, Aaple Sarkar in Maharashtra, Digital
  Gujarat, Saral Haryana, Seva Sindhu/Nadakacheri in Karnataka,
  e-Sevai in Tamil Nadu, RTPS/ServicePlus in Bihar, JharSeva in
  Jharkhand, e-Mitra/SSO in Rajasthan, Goa Online, Sewa Setu in
  Assam, e-District elsewhere), how that state delivers the service,
  the certificates commonly issued, a state-specific note (niwas /
  mool niwas / nativity / community / bonafide Himachali naming,
  Maharashtra caste validity as a separate signed document, J&K
  domicile, Ladakh and DNH-DD merger history, MeeSeva name shared
  by two states), 3 watch-outs and 3 FAQs. No portal URLs listed
  (state portals move) and no per-state certificate authority
  claimed — the signer is the issuing officer or state e-governance
  system, and genuineness is the chain to a CCA India root plus
  unchanged bytes, which is what the checker tests.
- `src/pages/guides/state/[slug].astro` (new): one template renders
  every state guide — who signed it, the state note, the 3-step
  verify flow, watch-outs, FAQ cards + FAQPage JSON-LD, checker /
  general e-District / neighbour-state buttons, 44px targets,
  focus rings.
- `src/pages/guides/index.astro`: new "Verify by state —
  e-District certificates" section with all 36 cards.
- `scripts/gen-seo-assets.mjs`: sitemap now also parses
  `stateGuides.ts` slugs, so sitemap and pages cannot drift.
  Sitemap 967 → 1003 URLs.

## Proof

- Data check: 36 unique slugs, 108 FAQs, 36 watch-out blocks.
- Build exit 0 (1952 pages, was 1916), harden exit 0, sitemap 1003
  URLs with 36 state-guide URLs; dist pages contain their state
  content, no `[object Object]`, guides index carries all 36 cards.
- Deployed production 613dca1c. Live curl (cache-busting
  `?v=batch93check`): /guides/, Uttar Pradesh, Maharashtra and
  Delhi state guides all 200 with correct titles; live sitemap
  carries all 36 state URLs (1003 total).
- Cloud browser live check 4/4 PASS (guides index state section
  with 36 cards counted, Uttar Pradesh guide via card click-through
  with who-signed-it box + steps + FAQs + buttons, Maharashtra
  naming Aaple Sarkar, Ladakh guide with neighbour buttons). No
  layout defects.

## Still open on this todo item

73 guide pages live of the 100+ target (37 + 36 state). Remaining:
27+ more pages (e.g. per-certificate-type deep dives or error-message
guides) to reach 100+. Item stays unchecked in todo.md. Next after
that: PDF unlock vs Jellykit.
