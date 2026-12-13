# Batch 80 — GTA Tools XII: FiveM build tools, second set (2026-12-13, watchdog resume)

Heartbeat stale 21 min (04:57 → 05:18 IST), no browser task or subagent
running. Top todo item (SignValid live positive test) is user-blocked, so
resumed the GTA sequence per the heartbeat: the rest of the FiveM build
section. GitHub todo matched local exactly (no other-agent drift).

5 new tools (962 total, 2034 pages, sitemap 1009 URLs), datasets/defaults/
logic extracted from the gtatools.net download (static chunks 00027 ped
builder, 00045 models, 00030 weapon builder, 00036 YMAP, 00122 YTYP) and
reimplemented natively in `src/tools/FivemBuild2Tools.tsx`, reusing the
batch-79 datasets (88 peds, 120 props, 67 weapons):

- **fivem-ped-builder** — 6 presets (front desk cop, shop clerk,
  mechanic, doctor, gang lookout, guard dog), multiple peds per resource,
  88-model search by category, vector3/vector4 coords + heading, 33
  scenarios, 23 relationship groups, weapon, frozen/invincible/block
  events, ox_target/qb-target interaction (label/icon/event, warns when a
  label has no event), components 0–11 + props 0/1/2/6/7, saved look
  variations, spawn-near-players (ox_lib points, 50 m default) or always
  there, config/client/preview/fxmanifest .zip; freemode peds also get
  ESX + qb-clothing outfit files. Default: Front desk officer,
  s_m_y_cop_01, vector4(441.1, -982.1, 30.7, 0.0), guard scenario, COP.
  Spawner lowers coords 1 m (hip height → ground).
- **fivem-ped-model-viewer** — 88 peds, category filters with counts
  (police 11, medical 5, security 5, gangs 23, shops & work 20,
  civilians 11, freemode 2, animals 11), gender filter, starred
  (localStorage), hash hex/signed/backtick (joaat in-browser), spawn NPC /
  player model / outfit code in Lua, JavaScript or C#. Default:
  mp_m_freemode_01, 0x705E61F2, signed 1885233650.
- **fivem-weapon-builder** — 67 weapons in 9 groups, search, ammo
  (60/120/250 presets), attachments by slot (one magazine/optic/muzzle at
  a time, picking another swaps), tint 8 (32 for Mk II), stat editor
  (damage, RPM → TimeBetweenShots = 60 ÷ RPM, range, spread, recoil,
  headshot ×, reload ×, magazine size) writing weapons.meta /
  weaponcomponents.meta patch lines + fxmanifest, give-loadout code for
  Natives, QBCore (serie/quality/attachments info), Qbox/ox
  (components/tint + ammo item) or ESX. Default: Pistol, 0x1B06D571,
  120 ammo, flashlight fitted, QBCore.
- **fivem-ymap-editor** — presets (legion_roadworks 5 props,
  mrpd_checkpoint 6, blank), prop palette by category (120 props) +
  any model name, per-prop position/heading/pitch/roll/LOD, paste
  coordinates (standing points lowered 1 m, 4th number = heading),
  entity flags (default 1572864: static + dynamic shadows), prop size
  for extents, draggable top-down plan view (north up), CodeWalker
  .ymap.xml (streaming/entities extents from size + LOD, heading
  quaternion z=-sin(h/2), w=cos(h/2)), fxmanifest (this_is_a_map) and a
  spawn-script client.lua alternative, duplicate-spot warning.
- **fivem-ytyp-editor** — archetypes (add/duplicate/remove), .ydr/.yft,
  size + origin (bottom/middle) → bbMin/bbMax/bsCentre/bsRadius,
  textures (own/shared/embedded .ytd), collision (embedded/.ybn/none),
  LOD + HD texture distance, 7 archetype flags, stream-folder file list,
  .ytyp.xml + DLC_ITYP_REQUEST fxmanifest + /testprop client + README.
  Default: vc_props with vc_neon_sign_01 (2.4×0.2×1.1, flags 65568) and
  vc_beach_chair_01 (0.7×1.6×0.9, flags 32).

Proof: gen-seo exit 0 (sitemap 1009), build exit 0 (2034 pages), harden
0 leaks, bare-name check 0 for every new function, local headless-Chromium
mount 5/5 with exact defaults, production `894639e5`, cloud browser live
check 5/5 PASS on zeropdf.cv with cache-busting, including Guard dog
preset click (a_c_shepherd) and Animals filter click (11 of 88). The live
check found two bugs — Shops & work category id mismatch (count 0, groups
summed to 68) and YMAP plan view clustered at the bottom edge (grid
94.4 m) — both fixed, rebuilt, redeployed as production `bf6368e4` and
re-verified live (Shops & work 20, groups sum to 88; plan markers
centered, grid 1.8 m).

FiveM build section is now complete. Next GTA batches: roleplay, create
canvas makers, compare data, maps.
