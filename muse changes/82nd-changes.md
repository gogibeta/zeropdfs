# Batch 82 — GTA Tools XIV: roleplay character & crew generators (2026-12-13, watchdog resume)

Heartbeat stale 26 min (06:21 → 06:47 IST), no browser task or subagent
running. Top todo item (SignValid live positive test) is user-blocked, so
resumed the GTA sequence per the heartbeat: rest of roleplay, character
group first. GitHub todo matched local exactly (no other-agent drift).

6 new tools (974 total, 2058 pages, sitemap 1021 URLs) in
`src/tools/GtaRoleplay2Tools.tsx`, reusing batch 81's seeded RNG, sheet
UI, copy/.txt/.md/JSON exports and Recent list (helpers now exported
from `GtaRoleplayNameTools.tsx`). Inputs, outputs and sheet structure
follow the gtatools.net roleplay tools in the CLI download; data banks
and text reimplemented natively. The source AI Pro modes are paid
server features and are not reproduced; the free generators are
complete.

- **gta-character-creator** — 12 archetypes (LSPD Officer, BCSO Deputy,
  EMS/Medic, Gang Leader, Hacker, Mechanic, Street Dealer, Lawyer,
  Influencer, Smuggler, Business Owner, Street Racer), gender, optional
  name; full sheet (age, job, origin, home turf, traits, flaw, RP hook,
  voice, outfit, secret, goal) plus a server bio; reroll single fields
  and keep the rest.
- **gta-character-appearance-generator** — Leonida/Los Santos, gender,
  six styles (Street, Beach, Business, Biker, Club, Outdoors), optional
  first name; build with BMI-derived weight, height, hair, eyes, skin,
  two marks, outfit, bio paragraph, details people notice.
- **gta-character-quirks-generator** — 2–8 quirks in five kinds
  (Habits, Speech, Superstition, Street smarts, Social) or Any, each
  with a tip for playing it. Every kind bank holds at least eight.
- **gta-backstory-generator** — 10 narrative engines with fixed tones
  (The Lost One, The Climb, The Debt, Second Chance, The Exile, The
  Hustle, The Badge, Family Business, The Comeback, The Ghost),
  optional name; four-part story in real GTA places plus quick facts.
- **gta-crew-generator** — Leonida/Los Santos, six targets (Bank,
  Jewelry store, Armored truck, Yacht, Casino, Warehouse) or Any,
  optional crew name; 4–6 members with specialties and cuts adding to
  exactly 100%, estimated take, base, objective, four-step plan, weak
  link.
- **gta-gang-generator** — Leonida/Los Santos, five types (Street gang,
  Cartel, Biker MC, Crime family, Smugglers) or Any, optional name;
  founding year, turf, size, specialty, six-person roster, main rival,
  colours, sign, hangout, vehicles, motto and rank ladder for job
  grades.

Proof: gen-seo exit 0 (sitemap 1021), build exit 0 (2058 pages),
harden 0 leaks, bare-name check 0 for every new function. First deploy
`f140e5b4` live check found real defects: WORLDS places are objects, so
character/backstory/crew sheets printed "[object Object]" for place
names, and the Superstition/Street/Social quirk banks held only six
entries for a count of eight. Fixed (place names mapped, banks topped
up to eight-plus, duplicate turf name collapsed), rebuilt, production
`09a11edc`, cloud browser re-check 4/4 PASS with exact text (Home turf
"Paleto Bay", heading "8 character quirks", From "Vinewood Hills",
Target "Yacht near Little Haiti"); appearance and gang had passed on
the first check, so 6/6 live.

Next GTA batches: rest of roleplay (lore generators, scenario
generators, document makers, business generator, dialogue/mission/job/
script tools), then create canvas makers, compare data, maps.
