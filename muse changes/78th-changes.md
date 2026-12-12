# Batch 78 — GTA Tools X: FiveM script tools (2026-12-13, watchdog resume)

Heartbeat stale 33 min (03:14 → 03:47 IST), no browser task or subagent
running. Top todo item (SignValid live positive test) is user-blocked, so
resumed the GTA sequence per the heartbeat: the next FiveM build tools.
Pulled the other agent's newer GitHub files before building
(`scripts/gen-seo-assets.mjs` GTM/Clarity CSP + sitemap dedupe,
`StudentPdfBatchTools.tsx` DropZone `files` fix); PdfEditorPro.tsx,
tools.ts, README and todo.md already matched GitHub.

6 new tools (952 total, 2014 pages, sitemap 999 URLs), presets/defaults/
logic extracted from the gtatools.net download (static chunks 00035
blips, 00133 coords, 00084/00108 script builders, 00024 templates) and
reimplemented natively in `src/tools/FivemScriptTools.tsx`:

- **fivem-blip-editor** — 3 starting blips (Mission Row Police sprite
  60/colour 29, Pillbox Hill Medical 61/2, 24/7 Supermarket 52/0) with
  exact coords/scales, 109 sprites in 5 categories with search by name
  or ID, 86 colours with swatches, scale/display (2/3/5/8)/legend
  group (0/2/10/11)/short-range/GPS-route/radius, add/duplicate/remove,
  coordinate paste (vector3/vector4/plain, unparsed blips left out with
  an error), relative map preview + legend, duplicate-label and
  sprite ≥670 game-build warnings, Lua or JavaScript blips resource +
  fxmanifest as a .zip.
- **fivem-coord-finder** + **fivem-vector3-finder** — same engine,
  different default format (vector4 vs vector3). Default point
  -151.89, -1592.97, 35.06 heading 42.0. Parses vector/vec calls, Lua
  tables, JSON, named x/y/z/heading/h/w/rot, C# and plain numbers, one
  per line, multi-line tables joined; 9 output formats, 2/3/4 decimals,
  as-one-list wrappers (JSON array / C# array / Config.Locations),
  draggable compass (0° north, counter-clockwise), 8 compass presets,
  turn around, heading-for-every-point toggle, 8 real spots (LSIA
  arrivals, Legion Square, Mission Row PD, Pink Cage Motel, Paleto Bay,
  24/7 Strawberry clerk, Pillbox check-in, ESX default spawn), and a
  between-points table (3D/flat distance, facing heading, total length,
  centre point).
- **fivem-lua-script-builder** + **fivem-js-script-builder** — same
  block engine, Lua (13 blocks incl. ox_lib menus) vs JS (12 blocks).
  Blocks: commands (client/server, ACE-restricted), client→server and
  server→client net events, threads, keybinds, exports, blips,
  marker + [E], ox_lib menu (Lua), oxmysql database, convars, NUI
  callbacks, ox_target zones — exact defaults, per-block fields,
  reorder up/down, duplicate-name suffixing (_2, _3), 4 sets (Admin
  command, Interaction point, Key action, Data + export), dependencies
  (ox_lib/oxmysql/ox_target) in fxmanifest, complete resource .zip.
  Starts with command + net event blocks ("Your script (2)").
- **fivem-script-template-generator** — 16 templates in 6 groups
  (teleport, vehicle spawner, give weapon, ox_lib menu, ped interaction,
  job clock-in, NUI HUD with html/css/js, notify wrapper, money check,
  target action, blip spawner, proximity key, death handler, inventory
  use item, server callback, NPC shop) × QBCore/Qbox/ESX/Standalone
  (money/inventory/shop templates framework-only with a plain message),
  identifier used for folder/command/events, Minimal/Normal/Verbose
  comment density via the same --1/--2 marker filtering, fxmanifest
  with shared scripts (ox_lib/ESX imports/config), ui_page + files for
  the HUD, dependencies, complete resource .zip. The NPC shop is a full
  clerk + blip + target + ox_lib menu with server-side cash/space
  checks per framework.

Proof: gen-seo exit 0 (sitemap 999), build exit 0 (2014 pages), harden
0 leaks, local headless-Chromium mount 6/6 with exact defaults (blips
3 / Sprite 109 of 109 / Colour 86, coord vector4(-151.89, -1592.97,
35.06, 42.00) facing north-west bearing 318.0°, vector3 default,
script (2) both builders, Template (16)), production deployment
`c819e4be`, cloud browser live check 6/6 PASS on zeropdf.cv with
cache-busting, including a Legion Square spot click
(vector4(195.17, -933.77, 29.70, 144.50)), an Interaction point set
click (script 3) and an NPC shop template click (client/server/config/
fxmanifest). Note: the browser report's secondary sprite/colour label
wording did not match the shipped UI; the core values above were
verified locally and live.

Next GTA batches: rest of FiveM build (10: animation-dict-browser,
audio-editor, mlo-previewer, model-dictionary-browser, native-db-search,
ped-builder, ped-model-viewer, weapon-builder, ymap-editor,
ytyp-editor), then roleplay, create canvas makers, compare data, maps.
