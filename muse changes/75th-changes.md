# Batch 75 — GTA Tools VII: FiveM item generators, crafting/drug recipes, loot tables (2026-12-13, watchdog resume)

Heartbeat stale 31 min (00:31 IST), no browser task or subagent running.
Top todo item (SignValid live positive test) is user-blocked, so resumed
the GTA batch the main agent had started (batch 75, items generators).

6 new tools (929 total, 1968 pages, sitemap 975 URLs), presets/defaults/
logic extracted from the gtatools.net download (static chunks 00068.js
items, 00052.js crafting, 00106.js loot) and reimplemented natively in
`src/tools/FivemItemsTools.tsx`:

- **fivem-qbcore-item-generator / fivem-ox-inventory-item-generator /
  fivem-esx-item-generator** — one shared item engine opening on each
  framework: 33 presets in 9 groups, defaults Burner Phone / Burger Shot
  Burger / Medkit, quick-add by name, label/name/weight(g)/image/description,
  use = nothing/eat/drink/heal/armour/event/another script with amount,
  event, use time, unique/close/consume/degrade/rare/can_remove/limit.
  Exports QBCore shared items + qb-smallresources consumables,
  ox_inventory data/items.lua (status/anim/prop/export/usetime),
  ESX INSERT IGNORE items.sql (grams→whole kg) + esx_basicneeds config,
  VORP items.sql; heal/armour/event items also get a ready my_items
  resource (fxmanifest/server/client). Import from qb-core/ox items.lua,
  INSERT INTO items, or one item per line (weapons skipped) — importing
  qb-core and switching to ox_inventory converts a server.
- **fivem-crafting-recipe-generator / fivem-drug-recipe-generator** —
  6 bench presets (Workbench, Weapon mods, Drug lab, Food, Mechanic,
  Jewelry) with exact recipes/times/xp; drug page opens on Drug lab.
  Ingredient editor with tools (kept, % durability), chain balance
  (materials at shop prices, crafted ingredients at their own material
  cost, margin, longest chain, below-cost flags), export qb-crafting
  config.lua (item/attachment bench, xpRequired/xpGain/requiredItems),
  ox_inventory crafting.lua bench (groups, points/zones from pasted
  vector3s, tool durability fractions), ESX via ox_inventory, JSON.
  Import qb-crafting recipes or the tool's JSON.
- **fivem-loot-table-generator** — 11 scenario presets (Bank vault
  fleeca_vault default, 24/7, House, Drug lab, Gang stash, Military
  crate, Evidence locker, Casino, Fishing, Dumpster (ox), Glovebox (ox)),
  weighted / chance-per-item / ox_inventory loot modes, tier scaling
  (Low/Mid/High/Elite amounts + rare odds), real odds (chance a roll,
  1-in-N searches, value/drops/empty per search, rarest drop), roll
  simulator (10/100/1000 searches), export loot_tables resource
  (config/server/fxmanifest, GiveLoot/RollLoot, rollloot console test,
  QBCore black_money→markedbills) or ox server.cfg dumpster/vehicle
  loot lines, JSON. Import Lua/JSON/ox lists.

Also pulled the other agent's newer `PdfEditorPro.tsx` from GitHub before
building so this deploy does not regress it.

Proof: gen-seo exit 0 (sitemap 975), build exit 0 (1968 pages), harden
0 leaks, bare-name 0 in the built chunk, production deployment
`22839974`, all six pages HTTP 200 on zeropdf.cv with cache-busting,
live search index 929 with the new slugs. Cloud browser live check:
see audit entry.

Next GTA batches: rest of FiveM items (11: icon makers, inventory
designer, shop stock, prop/clothing/drug-system), rest of FiveM build
(17), roleplay, create canvas makers, compare data, maps.
