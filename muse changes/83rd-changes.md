# Batch 83 — GTA Tools XV: roleplay lore, full business & scenario generators (2026-12-13, watchdog resume)

Heartbeat stale 27 min (07:05 → 07:32 IST), no browser task or subagent
running. Top todo item (SignValid live positive test) is user-blocked, so
resumed the GTA sequence per the heartbeat: rest of roleplay, lore group
first. GitHub todo, tools.ts and ViralTrendsTools matched local exactly
(no other-agent drift).

6 new tools (980 total, 2070 pages, sitemap 1027 URLs) in
`src/tools/GtaRoleplay3Tools.tsx`, reusing batch 81's seeded RNG, sheet
UI, copy/.txt/.md/JSON exports and Recent list. Inputs, outputs and
sheet structure follow the gtatools.net roleplay tools in the CLI
download; data banks and text reimplemented natively. The source AI
character generator and AI Pro modes are paid server features and are
not reproduced; the free generators are complete.

- **gta-business-lore-generator** — Leonida/Los Santos, six business
  types (Bar & club, Food, Auto, Shop, Services, Marine) or Any,
  optional name; opened year, hours, payment, story, the real agenda,
  regulars, staff, price list, scandal, story hooks. Names come from
  the 21 batch-81 business archetypes.
- **gta-city-lore-generator** — setting, optional neighbourhood, place
  type from the world data (Beachfront, Downtown, Port, Swamp, Keys,
  Desert and more); history, notable spots, recent incident,
  reputation, gang/fixer/officer who run it, three story hooks.
- **gta-family-lore-generator** — setting, optional surname, eight
  backgrounds; three-generation family tree, legacy, black sheep,
  feud, secret, story hooks.
- **gta-gang-lore-generator** — setting, five gang types or Any,
  optional name; history, turf, leadership, colours/sign, hangout,
  current beef, income streams, rules, story hooks. Distinct from
  batch 82's gang sheet (roster/ranks) — this is the lore/history tool.
- **gta-business-generator** — full business sheet: owner, address,
  phone, hours, staff with weekly wages, a week of finances that add
  up (revenue, payroll, rent, stock, insurance, profit, off-the-books),
  price list, scandal.
- **gta-scenario-generator** — six types (Street Crime, Arrest, Heist
  Plan, Hostage, Traffic Stop, Civilian RP), group size 2–4 / 5–8 / 9+
  scaling the role list, setup, opening/escalation/peak phases, best
  and worst endings, evidence, notes for police and criminals, and a
  Roll-a-twist button for mid-scene twists.

Proof: gen-seo exit 0 (sitemap 1027), build exit 0 (2070 pages),
harden 0 leaks, bare-name check 0 for every new function. First deploy
`3210dbd8` live check: 5/6 PASS; business lore printed the unresolved
`{place}` name-template placeholder ("{place} Hand Wash") — the batch-81
archetype name templates also use `{place}`, `{ownerLast}`, `{first}`
and `{last}`, which the new fillName did not substitute. Fixed (all
placeholders substituted, place chosen before naming), rebuilt,
production `e31e0f85`, cloud browser re-check PASS with exact text
(heading "Sparkle Car Wash", after Reroll "Little Haiti Auto Sales", no
placeholders), so 6/6 live.

Next GTA batches: rest of roleplay (scenario variants: arrest/crime/
heist/hostage/medical, document makers: police report/court/warrant/
rental/medical chart, dialogue/job/mission/script/phone/text tools,
canvas card makers: id/business-card/mugshot/newspaper), then create
canvas makers, compare data, maps (~174 tools left).
