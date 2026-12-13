# Batch 84 — GTA Tools XVI: roleplay scenario variants & full character sheet (2026-12-13, watchdog resume)

Heartbeat stale 30 min (07:47 → 08:17 IST), no browser task or subagent
running. Top todo item (SignValid live positive test) is user-blocked
(needs his genuine CCA-signed PDF), so resumed the GTA sequence per the
heartbeat: the deeper single-purpose scenario variants plus the
all-in-one character generator.

6 new tools (986 total, 2082 pages, sitemap 1033 URLs) in
`src/tools/GtaRoleplay4Tools.tsx`, reusing batch 81's seeded RNG, sheet
UI, copy/.txt/.md/JSON exports and Recent list. Inputs, outputs and
sheet structure follow the gtatools.net roleplay tools in the CLI
download; data banks and text reimplemented natively. Distinct from
batch 83's general scenario brief: each variant carries its own
dispatch/plan/vitals/demands detail. Paid AI modes not reproduced.

- **gta-arrest-scenario-generator** — felony stop / warrant service /
  fugitive call, suspect behaviour (compliant, argues, runs); suspect,
  charge, vehicle + plate, roles, five phases, twist, evidence,
  fair-play notes for both sides.
- **gta-crime-scenario-generator** — five crime types with penal codes
  (211/245/215/459/HS11350), priority; dispatch radio call text with
  unit, suspects, getaway vehicle + plate, witnesses, evidence,
  escalation, response plan.
- **gta-heist-scenario-generator** — bank / jewelry / armored truck /
  warehouse, quiet or loud; estimated take, named crew with roles,
  plan, escape + switch point, complication, two endings, evidence.
- **gta-hostage-scenario-generator** — barricade / crisis / ransom;
  named hostages with notes, demands, negotiator, SWAT roles,
  complications, two endings, how-to-play notes.
- **gta-medical-emergency-generator** — crash / overdose / gunshot /
  fall / cardiac, severity stable/serious/critical with matched vitals
  (BP, HR, RR, SpO2, GCS); EMS dispatch text, findings, good-care
  steps, playing-the-patient guidance, transport + handover line.
- **gta-character-generator** — full sheet in one roll: name + street
  name, age, background, looks, voice, personality + flaw, backstory,
  goal, secret, three contacts, scene hooks, copy-ready server bio.

Also folded in the batch-56 follow-up: screenshot editor OCR-failure
status no longer prints a doubled period ("connection.. Check") —
the error message's trailing periods are stripped before composing.

Proof: gen-seo exit 0 (sitemap 1033), build exit 0 (2082 pages),
harden 0 leaks, bare-name check 0 for every new function. First deploy
`fe06a9d0` live check 6/6 PASS (exact headings; arrest Reroll changed
the suspect). The check flagged one inconsistency — crime lead said
"lone gunman" while two suspects were listed; fixed, rebuilt,
production `eec75c6c`, cloud browser re-check PASS exact-text
("211 — Armed robbery in Little Havana", lead "A gunman took the
till…"), so 6/6 live.

Next GTA batches: rest of roleplay (document makers: police report/
court/warrant/rental/medical chart, dialogue/job/mission/script/phone/
text tools, canvas card makers: id/business-card/mugshot/newspaper —
15 left), then create canvas makers, compare data, maps (~158 tools
left).
