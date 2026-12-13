# Batch 81 — GTA Tools XIII: roleplay name generators (2026-12-13, watchdog resume)

Heartbeat stale 25 min (05:37 → 06:02 IST), no browser task or subagent
running. Top todo item (SignValid live positive test) is user-blocked, so
resumed the GTA sequence per the heartbeat: roleplay, name generators
first. GitHub todo matched local exactly (no other-agent drift).

6 new tools (968 total, 2046 pages, sitemap 1015 URLs). Data banks,
defaults and generation logic extracted from the gtatools.net download
(static chunks 00077 name pools/worlds, 00087 roleplay engine, 00107
gang generator) and reimplemented natively in
`src/tools/GtaRoleplayNameTools.tsx` + `src/tools/rpNameData.ts`. The
seeded RNG (FNV-1a hash + mulberry) and the source default seeds are
kept, so the same seed and options give the same result as the source
tools; every sheet copies as text, downloads .txt/.md, copies as JSON,
and keeps the last eight results under Recent.

- **gta-character-name-generator** — gender (Any/Male/Female), eight
  backgrounds (Cuban-American, Haitian-American, Latin American,
  African American, Southern, Italian-American, Asian-American with
  four sub-pools, Eastern European with feminine surname forms), street
  name on/off (30 aliases with the story behind each), six more names,
  three phone/social handles. Default seed result: Sung-ho "Creep"
  Choi.
- **gta-nickname-generator** — four vibes (criminal, official, street,
  luxury), eight nicknames each with its story; typing a character name
  adds two name-derived nicknames (initials, short form, Iron/Don/Mr.
  forms by vibe). Default first: Trigger.
- **gta-gang-name-generator** — six gangs per roll in six styles
  (street set, mafia family, motorcycle club, cartel, Asian
  organization, mixed/custom) on Los Santos or Vice City, optional word
  to build around, each with tag, territory, motto, what it runs, look
  and rank ladder; pin gangs and reroll only the unpinned; copy all,
  .txt, and "Add these gangs to your server" with QBCore gangs.lua
  (grades, isboss on the top rank) or ESX SQL (jobs + job_grades).
  Default first: Cypress Soldiers. The source tool's AI Pro mode is a
  paid server feature (2 credits) and is not reproduced; the free
  generator is complete.
- **gta-crew-name-generator** — Leonida/Los Santos, five styles (heist,
  street, racing, biker, smugglers), eight names with crew tags (up to
  four letters from initials) and style notes; a keyword puts
  "<word> Crew / The <word> Click / <word> Syndicate" on top. Default
  first: The Second Shift [SS].
- **gta-business-name-generator** — Leonida/Los Santos, six types (bar
  & club, food, auto, shop, services, marine) over 21 business
  archetypes with their name patterns, taglines, place words and owner
  origins; eight names with slogans; a keyword adds three names built
  around it. Default first: Bubbles Laundry.
- **gta-street-name-generator** — Leonida/Los Santos, five styles
  (coastal, downtown, residential, rural, numbered), street with
  directions from real place spots, cross street, full address with
  apartment, police dispatch line and eight more names. Default:
  Seagrape Boulevard, 2632, Leaf Links.

Proof: gen-seo exit 0 (sitemap 1015), build exit 0 (2046 pages),
harden 0 leaks, bare-name check 0 for every new function, local
headless-Chromium mount 6/6 with exact defaults and 0 console errors,
production `0b86fc07`, cloud browser live check 6/6 PASS on
zeropdf.cv with cache-busting, including No-street-name toggle,
name-derived nicknames (M.D. / Del), gang pin + reroll-unpinned +
QBCore export, keyword crew names, Marine business filter and
Numbered street style.

Next GTA batches: rest of roleplay (character/backstory/scenario/lore
generators, document makers), create canvas makers, compare data,
maps.
