# Batch 72 — GTA Tools VI: FiveM config generators (2026-12-12)

Watchdog resume (heartbeat stale 31 min, nothing running; top todo item
SignValid live test is user-blocked, heartbeat said FiveM build/items
next). Presets, defaults and output formats extracted from the
gtatools.net download's JS chunks (00022 gang, 00140 job, 00050
permissions, 00113 weapon) and reimplemented natively in our theme
(`src/tools/FivemConfigTools.tsx`). 6 new tools, site now 923 tools,
sitemap 969 URLs, 1956 pages.

- **fivem-gang-config-generator** — 8 Los Santos presets (Families,
  Ballas, Vagos, Aztecas, Marabunta, Lost MC, Triads, Madrazo Cartel)
  with exact colours/ranks/rivals, multi-gang editing, boss/bankAuth
  grades, hideouts (coords + territory radius), blip sprite/colour,
  members-only blips, ox_inventory stashes; gangs.lua (QBCore/Qbox,
  entries or whole file) or gangs.sql (ESX whitelisted jobs + society),
  plus gang_territories resource (config/client/server/fxmanifest).
- **fivem-job-config-generator** — 10 presets (LSPD, Sheriff, EMS,
  LS Customs, Taxi, Dynasty 8, PDM, Weazel News, Burger Shot, Lawyer)
  with exact grades/pay, pay ladder fill, boss/bankAuth, type,
  defaultDuty/offDutyPay/whitelisted, $/h from paycheck minutes
  (10 QBCore/Qbox, 7 ESX); jobs.lua or jobs.sql + society.lua,
  no-boss and pay-decrease warnings.
- **fivem-permission-config-generator** — Staff team / QBCore / Qbox /
  ESX / vMenu presets, groups with principal + inheritance +
  allow/deny permission lines, permission catalog picker, members by
  identifier with format check, who-can-do-what table including
  inheritance, self-inherit/loop/everyone-command/EasyAdmin warnings;
  permissions.cfg.
- **fivem-weapon-config-tool** — Serious RP / Police armory / Gun
  store presets with exact rows; damage multiplier, recoil degrees,
  job:grade access, license, price, headshot switch; resource
  (config/client/fxmanifest: SetWeaponDamageModifier,
  SetPedSuffersCriticalHits, half-second job/license check) +
  shops.lua (qb-shops/qb-policejob or ox_inventory).
- **fivem-vehicle-spawner-config** — job garage (LSPD/Sheriff/EMS/
  Taxi/Tow fleets, menu+spawn spots, jobs/ACE/plate prefix/fuel
  LegacyFuel/ox_fuel/cdn-fuel/game, keys, duty; server-checked spawn
  via CreateVehicleServerSetter, liveries/extras, AuthorizedVehicles
  for QBCore) or vehicle shop list (vehicles.lua / esx_vehicleshop
  SQL / JSON).
- **fivem-polyzone-generator** — polygon/box/circle on world
  coordinates with SVG preview, real-spot presets (LTD Davis, 24/7
  Strawberry, MRPD, Pillbox), minZ/maxZ defaults floor−1/+3, debug +
  enter/exit events; export PolyZone / ox_lib / ox_target / qb-target
  (BoxZone→ox_lib size/thickness conversion) as a resource .zip.

De-slop pass applied while building: 12px sentence-case labels, 44px
touch targets, focus-visible rings, aria-pressed on presets/shapes/
formats, one primary CTA per tool, specific copy.

## Proof

- Build exit 0 (1956 pages, sitemap 969 URLs), harden 0 leaks,
  bare-name chunk check 0 for every new component/helper.
- GitHub checked before deploy: latest commit still batch 71, no
  concurrent work to merge.
- First production deploy 2185cf1f: cloud live check 5/6 — PolyZone
  coordinates were shifted (parseVec read the "3" in vector3 as x).
  Fixed to read only numbers inside the parentheses (offline proof:
  vector3(-50.0, -1752.0, 29.4) → [-50, -1752, 29.4]), rebuilt,
  redeployed production bc48f670.
- Re-check 3/3 exact: PolyZone points vector3(-50.0, -1752.0, 29.4) …
  and MRPD sphere coords vector3(441.0, -982.0, 30.7) radius 2.5;
  vehicle MenuCoords vector3(441.0, -982.0, 30.7), SpawnCoords
  vector4(448.0, -984.0, 30.7, 90.0), PlatePrefix 'LSPD',
  police/police2/police3; gang Families grades + hideout
  coords vector3(-44.0, -1757.0, 29.4) radius 75.0 in
  gang_territories/config.lua. Job/permission/weapon pages passed the
  first check (LSPD Chief $300 isboss, permissions.cfg add_ace/
  add_principal + who-can-do-what table, Serious RP → Police armory
  WEAPON_STUNGUN).
