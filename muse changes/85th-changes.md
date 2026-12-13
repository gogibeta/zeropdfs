# Batch 85 — GTA Tools XVII: roleplay document makers & dialogue builder (2026-12-13, watchdog resume)

Heartbeat stale 28 min (08:34 → 09:02 IST), no browser task or subagent
running. Top todo item (SignValid live positive test) is user-blocked
(needs his genuine CCA-signed PDF), so resumed the GTA sequence per the
heartbeat: the roleplay document makers plus the dialogue builder.

6 new tools (992 total, 2094 pages, sitemap 1039 URLs) in
`src/tools/GtaRoleplay5Tools.tsx`, reusing batch 81's seeded RNG, sheet
UI, copy/.txt/.md/JSON exports and Recent list. Inputs, outputs and
document structure follow the gtatools.net roleplay tools in the CLI
download; wording and data banks reimplemented natively. Paid AI modes
not reproduced.

- **gta-police-report-generator** — department (LSPD / BCSO / SASP /
  SAFD-EMS / DOC), each with only its own report types; case number,
  classification/penal code, officer and subject fields, narrative,
  evidence, actions, charges, disposition, MDT header plus Discord
  and forum BBCode versions.
- **gta-court-document-generator** — San Andreas Superior Court
  filings (motion to suppress, motion in limine, OR release motion,
  arraignment notice, felony complaint, judgment & sentence, or from
  seed); defendant, judge and charges (one per line) editable;
  caption, counts, orders, signature block.
- **gta-search-warrant-generator** — investigation (narcotics,
  firearms, stolen property, homicide) sets crimes, items to seize,
  scope and probable cause; premises, named occupants, judge and an
  optional own probable-cause summary; return/inventory block.
- **gta-rental-agreement-generator** — landlord, tenant, unit/address,
  rent and term editable; pets and parking options drive the pet
  deposit and parking fee; move-in costs and whole-term total add up;
  house rules, clauses, signature lines.
- **gta-medical-chart-generator** — chief complaint (gunshot, stab,
  crash, fall, overdose, chest pain, assault, burn) drives
  assessment, treatment and ICD-10 codes; field vitals and improved
  ED vitals follow severity; patient and hospital editable;
  disposition and handover.
- **gta-dialogue-builder** — scene (street encounter, traffic stop,
  shop counter, the deal, interrogation, hospital, bar, or any) in
  Leonida or Los Santos; setup, main NPC-to-player script with stage
  directions, push-back branch, staging notes for staff.

Proof: gen-seo exit 0 (sitemap 1039), build exit 0 (2094 pages),
harden 0 leaks, bare-name check 0 for every new function, new chunk
present in dist/_astro. Deployed production `a2807ac8`; cloud browser
live check 6/6 PASS with exact headings (police "Arrest report
LSPD-2026-2534", Reroll changed it to LSPD-2026-9293; rental move-in
$2,900 + $2,900 + $250 = $6,050 as displayed), no placeholders or
error text.

Next GTA batches: rest of roleplay (9: job-builder, mission-creator,
script-planner, phone-contact, text-message, canvas makers
id-card/business-card/mugshot/newspaper), then create canvas makers,
compare data, maps (~152 tools left).
