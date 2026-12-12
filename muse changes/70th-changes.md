# Batch 70 — GTA Tools V: FiveM build config/code generators (2026-12-12)

Watchdog resume (heartbeat stale 28 min, nothing running; top todo item
SignValid live test is user-blocked, heartbeat said FiveM build/items
next). Data, defaults and logic extracted from the gtatools.net
download's JS chunks (00057 server.cfg, 00070 config pack, 00061
resource generator, 00120 hash generator) and reimplemented natively
in our theme (`src/tools/FivemBuildTools.tsx` + bundle/name data in
`src/tools/fivemData.ts`). 6 new tools, site now 912 tools, sitemap
958 URLs, 1934 pages.

- **fivem-server-cfg-generator** — framework bundles QBCore (45
  resources), Qbox (39), ESX (50), VORP/RedM (33), Standalone (16)
  with groups, locked cores and dependency warnings; endpoint/port,
  max players (48 default), OneSync, cfxk_ license key (masked in
  preview), game build (3889 default, RedM 1491), population,
  endpoint privacy, Steam auth, ScriptHook, pure mode, entity
  lockdown, private server, RCON, oxmysql connection string, framework
  convars (qb_locale/UseTarget, qbx locale/bridge/jobs/gangs, esx
  locale, ox_lib/ox_inventory, pma-voice), admins by identifier into
  each framework's staff groups with identifier validation, extra
  resources/lines, Cfx Portal listing note, live problem list, and
  paste-your-current-server.cfg import that fills every setting and
  lists outdated lines dropped with reasons (sv_hostname, sets
  sv_projectName/Desc, tags, locale, banners, load_server_icon,
  steam_webApiKey, onesync_enableInfinity).
- **fivem-config-generator** — server types Roleplay (QBCore/Qbox/ESX,
  64 slots), Racing (32, no population, vMenu car menus), Deathmatch
  (32, no population, pure level 1, relaxed lockdown), Freeroam (48,
  vMenu cars/weapons/outfits), Custom (48, Cfx base only); switching
  type keeps license key, port, build, database and admins. Split
  config pack (server.cfg execs voice/ox/permissions/vmenu/resources
  .cfg) or one server.cfg, vMenu everyone/staff-only menus and toggle
  key (M/F1/F2/F5), download all as .zip.
- **fivem-esx-resource-generator / fivem-qbcore-resource-generator /
  fivem-standalone-resource-generator** — one engine, framework preset
  switch (QBCore, Qbox, ESX Legacy, Standalone, VORP/RedM), Blank
  starter (chat command + server callback/event, framework player
  lookup) or NPC shop (24/7 clerk in Strawberry at vec4(24.47,
  -1346.62, 29.5, 271.66), blip sprite 52, ox_target/qb-target/[E]
  prompt, ox_lib menu, server re-checks item/distance/cash/carry
  space; framework shop items and prices), client/server/NUI/locales
  (lib.locale)/oxmysql + install.sql/escrow-ignore toggles with the
  source capability rules (Qbox locks ox_lib, shop forces
  client+server+ox_lib, locales need ox_lib, database needs server),
  computed dependencies + extras, fxmanifest (cerulean, lua54),
  live file preview, .zip download, ensure line.
- **fivem-hash-generator** — joaat (GetHashKey, lowercases), joaat
  case-sensitive, FNV-1, FNV-1a; one name per line, signed/unsigned/
  hex, backtick + GetHashKey snippets, reverse lookup of numeric/0x
  hashes against 814 known names (567 vehicles, 102 weapons, 20
  weapon parts, 67 peds, 37 props, 21 ammo/groups) with category
  filter and click-to-add, export Lua (backtick values for joaat) /
  JSON / CSV / C#.

De-slop pass applied while building: 12px sentence-case labels, 44px
touch targets, focus-visible rings, aria-pressed on bundles/types/
resources/menus, one primary CTA per tool, specific copy.

## Proof

- Offline hash proof: joaat('adder') = 0xB779A091 and
  joaat('weapon_pistol') = 0x1B06D571, the known GetHashKey values.
- Build exit 0 (1934 pages, sitemap 958 URLs), harden 0 leaks,
  bare-name chunk check 0 (the one `joaat(` match is inside the
  generated Lua string, verified in context).
- GitHub checked before deploy: latest commit still batch 69, no
  concurrent work to merge.
- Production deployment bc7f7922 live on zeropdf.cv. Cloud live check
  6/6 (22:26–22:27 IST, ?v=batch70check): hash adder signed
  -1216765807 / unsigned 3078201489 / 0xB779A091 with weapon_pistol
  row 453432689 / 0x1B06D571; server.cfg bundles + 41 resources on +
  sv_maxclients 48 + ensure qb-core; config generator Roleplay 64
  slots with server/voice/ox/permissions/resources tabs, Racing →
  vmenu.cfg tab + 32 slots; ESX/QBCore/Standalone resource generators
  with my-<framework>-resource defaults, fxmanifest/client/server/
  config/README tabs, zip download buttons, dependencies es_extended
  + ox_lib / qb-core + ox_lib / none. No errors on any page.
