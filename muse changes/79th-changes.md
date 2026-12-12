# Batch 79 — GTA Tools XI: FiveM dev reference tools (2026-12-13, watchdog resume)

Heartbeat stale 24 min (04:08 → 04:32 IST), no browser task or subagent
running. Top todo item (SignValid live positive test) is user-blocked, so
resumed the GTA sequence per the heartbeat: the next FiveM build tools.
GitHub todo/tools/README/audit files matched local exactly (no other-agent
drift to pull).

5 new tools (957 total, 2024 pages, sitemap 1004 URLs), datasets/defaults/
logic extracted from the gtatools.net download (static chunks 00076
animations, 00083 audio, 00092 MLO, 00045 models, 00018 natives) and
reimplemented natively in `src/tools/FivemDevTools.tsx` +
`src/tools/fivemDevData.ts` (compact tuples):

- **fivem-animation-dict-browser** — 278 entries in 10 categories
  (gestures 51, dances 18, sit & lie 22, idles 22, with props 30,
  police & crime 18, jobs & medical 21, two players 9, walk styles 48,
  scenarios 39), search, starred (localStorage), flag builder
  (1 loop / 2 hold / 16 upper body / 32 keep control / 128 stop when
  moving / 1048576 hide weapon; loop+move defaults to 49), duration
  until stopped / 5 s / 10 s, prop spawn+attach with bone/placement,
  two-player sides with offset, Lua/JS/C# code, optional Lua toggle
  command. Default: Hands up, missminuteman_1ig_2, flag 49.
- **fivem-audio-editor** (Custom Sound Builder) — sound effects mode
  (vc_sounds, door_knock 80% / cuffs 60% / phone_ring 50%, hear-within
  15 m; fxmanifest + client Play export/events with distance falloff +
  server whitelist/rate-limit + hidden NUI page + README, .zip) and
  engine sound pack mode (my_v8, amp+npc, dominator/gauntlet;
  AUDIO_GAMEDATA/SOUNDDATA/SYNTHDATA/WAVEPACK data_file lines dropping
  the .dat151.rel suffix, ForceUseAudioGameObject client + /enginesound,
  vehicles.meta audioNameHash lines, folder README). Validation mirrors
  the original (names, file types, duplicates, .wav size note).
- **fivem-mlo-previewer** (MLO Install Helper) — paste file list
  (names, relative or full Windows paths), classification into ytyp /
  streamed / interior proxies / timecycle / audio game+sound data /
  other, install-mistake checks (no .ytyp, no .ymap, .ytyp outside
  stream/, streamed-twice names, spaces, unhandled files), position +
  entity sets, fxmanifest (this_is_a_map, DLC_ITYP_REQUEST,
  INTERIOR_PROXY_ORDER_FILE, TIMECYCLEMOD_FILE, audio data_files) +
  preview.lua (/mlo_tp, /mlo_info, /mlo_set). Default vc_diner, 8 files.
  Fixed during local check: position parser read the "3" in vector3 as
  x — now parses inside the parentheses.
- **fivem-model-dictionary-browser** — 563 models (288 vehicles with
  class/brand/spawn type, 88 peds with category/gender, 120 props with
  group/source resource, 67 weapons with ammo/ox ammo/damage), group
  filters, search by name/label/hash, starred, hash in hex/signed/
  unsigned/backtick form (joaat computed in-browser), spawn code in
  Lua/JS/C# (vehicle client or OneSync server setter, ped NPC or player
  model, prop object, weapon give with 120 ammo / 1 melee).
  Default: police, Police Cruiser, 0x79FBB0C5.
- **fivem-native-db-search** — 206 natives in 17 namespaces (PLAYER 9
  … CFX 27), side filter (client/server, shared matches both), search
  by name/hash/description/tags with exact/prefix ranking, starred,
  signature with out-parameter marking, hash, Lua/JS/C# call generation
  (result naming, Vector3 destructuring, C# ref outs) and the Lua
  example where one exists. Default: PlayerPedId, 0xD80958FC74E988A6.

Proof: gen-seo exit 0 (sitemap 1004), build exit 0 (2024 pages), harden
0 leaks, bare-name check 0 for every new function (joaat hits are
generated Lua strings), local headless-Chromium mount 5/5 with exact
defaults (278 of 278 / flag 49, vc_sounds 3 sounds ready, vc_diner
8 files / teleport 0.0, 0.0, 0.0 after the parser fix, 288 of 563,
206 of 206), production deployment `b941cf66`, cloud browser live
check 5/5 PASS on zeropdf.cv with cache-busting, including Walk styles
click (48, Brave move_m@brave), Engine sound pack click (my_v8,
dominator/gauntlet), Weapons click (67, WEAPON_PISTOL) and native
search "blip" (17 matches, AddBlipForCoord first).

Next GTA batches: rest of FiveM build (5: ped-builder, ped-model-viewer,
weapon-builder, ymap-editor, ytyp-editor), then roleplay, create canvas
makers, compare data, maps.
