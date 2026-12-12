# ZeroPDF Extras — GTA + non-student tools (separate file)

Written 2026-12-13 for Satwik. These are EXTRA tools, not student/PDF core. Main plan: zeropdf-handoff-guide.md. Same rules apply (exact logic, no duplicates, live-verify, batch docs).

## A1. GTA Tools — every pending tool by name

Source: gtatools.net, downloaded to
`~/workspace/competitor-research/gtatools.net/` (268 pages,
`pages/tools__<category>__<slug>.html`, JS chunks in `static/`).
Method per tool: open its page HTML, find its JS chunk(s), extract
exact data/presets/defaults/formulas, reimplement natively in
`src/tools/` (own component file per family), register in
`src/data/tools.ts` (module `zp-viral`, badge "GTA Online",
category by type), route in `src/tools/ViralTrendsTools.tsx`.
Dedupe by function against existing tools FIRST. ~6 tools/batch.

TOTAL gtatools.net inventory: 262 tools (build 28, compare 24,
create 99, items 17, maps 6, play 24, roleplay 39, sell 17).
Done from it: play 24/24, build 11/28, items 12/17 = 47 tools
(+ older GTA 6 tools already ours). Pending: 215 tools
(items 5 + build 17 + roleplay 39 + create 99 + compare 23 +
maps 6 + sell 17; compare-businesses done, 1 of 24).

DONE already: play section complete (business calculators x9,
heist/race/shark-card/afk/kd calculators, achievement/daily/weekly/
level/money trackers, crew/heist-planner/mission-planner/outfit/
stat/kd-tracker), FiveM server.cfg/config-pack/ESX/QBCore/Standalone
resource generators, hash generator, gang/job/permission/weapon/
vehicle/polyzone config generators, QBCore/ox/ESX item generators,
crafting/drug recipes, loot table, 6 item icon makers. Plus older
GTA 6 tools: countdown, 100% tracker, PC spec, heist payout,
character bio, map pins.

PENDING — FiveM items (5, batch 77 next):
clothing-item-generator, prop-item-generator, shop-stock-generator,
inventory-designer, drug-system-designer.

PENDING — FiveM build (17):
animation-dict-browser, audio-editor, blip-editor, coord-finder,
js-script-builder, lua-script-builder, mlo-previewer,
model-dictionary-browser, native-db-search, ped-builder,
ped-model-viewer, script-template-generator, vector3-finder,
weapon-builder, weapon-config-tool, ymap-editor, ytyp-editor.
Note: animation/model/native dictionaries are dataset browsers —
extract datasets from chunks; if data is server-fetched and not in
the download, say plainly and skip (user rule).

PENDING — Roleplay (39):
arrest-scenario-generator, backstory-generator, business-card-maker,
business-generator, business-lore-generator, business-name-generator,
character-appearance-generator, character-creator, character-generator,
character-name-generator, character-quirks-generator, city-lore-generator,
court-document-generator, crew-generator, crew-name-generator,
crime-scenario-generator, dialogue-builder, family-lore-generator,
gang-generator, gang-lore-generator, gang-name-generator,
heist-scenario-generator, hostage-scenario-generator, id-card-maker,
job-builder, medical-chart-generator, medical-emergency-generator,
mission-creator, mugshot-generator, newspaper-maker, nickname-generator,
phone-contact-generator, police-report-generator, rental-agreement-generator,
scenario-generator, script-planner, search-warrant-generator,
street-name-generator, text-message-generator.
Mostly template/text generators + canvas card makers (id-card,
business-card, mugshot, newspaper). Exact templates/wordlists from chunks.

PENDING — Create (99, canvas makers mostly):
3d-text-generator, alert-designer, before-after-thumbnail,
best-time-to-post, cam-frame-maker, caption-generator,
challenge-thumbnail, channel-art-maker, channel-logo-maker,
chat-command-builder, chrome-text-generator, clan-logo-maker,
clip-editor, comparison-thumbnail, competitor-analysis-tool,
crew-logo-maker, discord-emoji-pack-maker, discord-pfp-maker,
discord-profile-banner, discord-role-color-picker,
discord-server-banner, discord-server-icon-maker,
discord-server-template-builder, discord-welcome-message-generator,
ems-thumbnail, event-poster-maker, facebook-cover-maker,
fails-thumbnail, funny-moments-thumbnail, gaming-avatar-maker,
gang-war-thumbnail, glitch-mod-thumbnail, gold-text-generator,
gradient-text-generator, graffiti-text-generator,
growth-analytics-dashboard, gta-6-logo-generator,
gta-6-wallpaper-maker, gta-wasted-generator, hashtag-research-tool,
heist-thumbnail, instagram-caption-generator, intro-maker,
livestream-thumbnail, loading-screen-maker, lower-third-maker,
meme-generator, metal-text-generator, mission-thumbnail,
money-guide-thumbnail, movie-poster-maker, neon-text-generator,
outro-maker, overlay-maker, police-thumbnail, pricedown-generator,
roleplay-thumbnail, schedule-generator, server-logo-maker,
server-poster-maker, server-trailer-thumbnail, shorts-script-generator,
starting-soon-screen, stream-highlight-thumbnail, stream-logo-maker,
street-text-generator, text-generator, thumbnail-maker,
tier-list-thumbnail, tiktok-caption-writer, tiktok-clip-optimizer,
tiktok-cover-maker, tiktok-hook-generator, tiktok-trend-analyzer,
tournament-poster-maker, tutorial-thumbnail, twitch-avatar-maker,
twitch-banner-maker, twitch-category-art, twitch-extension-config,
twitch-panel-maker, twitch-schedule-widget, twitter-caption-generator,
twitter-header-maker, twitter-pfp-maker, twitter-pinned-tweet-optimizer,
twitter-thread-builder, update-news-thumbnail, video-idea-generator,
wanted-poster-maker, youtube-avatar-maker, youtube-banner-maker,
youtube-caption-generator, youtube-chapter-generator,
youtube-description-writer, youtube-script-generator, youtube-seo-tool,
youtube-tag-generator, youtube-thumbnail-ab-tester.
Pattern: shared canvas-maker engine (background, text layers, fonts,
effects, PNG export at exact sizes) + per-tool presets. Build the
engine once, then presets per tool. Caption overlay rule applies.

PENDING — Compare (24; compare-businesses done):
compare-apartments, compare-assault-rifles, compare-boats,
compare-heavy-weapons, compare-helicopters, compare-machine-guns,
compare-melee, compare-motorcycles, compare-muscle-cars,
compare-off-road, compare-pistols, compare-planes, compare-shotguns,
compare-smgs, compare-snipers, compare-sports-cars,
compare-sports-classic, compare-super-cars, compare-suvs,
compare-trucks, property-comparison, vehicle-comparison,
weapon-comparison. Datasets from chunks; sortable table pattern
exists in GtaBusinessTools compare.

PENDING — Maps (6):
business-location-db, interactive-map, jump-map, property-location-db,
route-planner, zone-map-editor. Map image + pin data from download;
if map tiles are server-only, use a static map image from the
download or say plainly and skip.

PENDING — Sell (17, FiveM store tools):
changelog-generator, feature-showcase-maker, license-generator,
mockup-generator, pricing-calculator, product-video-maker,
revenue-calculator, review-response-generator, roadmap-designer,
sales-analytics-dashboard, store-banner-maker, subscription-modeler,
tebex-category-designer, tebex-currency-converter,
tebex-discount-planner, tebex-listing-optimizer, tebex-package-generator.


## Other extras pending
- FiveM sell tools (17) listed in A1.
- Discord/streamer create tools are in GTA create list (A1).
- ProseForge AI tools already live (ai-humanizer etc.) — not pending.
- Background removal manual eraser; passport photo eye-line fix.
- Ad-slot placeholders (empty, no third-party ads).
