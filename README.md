# ZeroPDFs — 900 Browser-Only PDF, Photo, Media & Utility Tools

ZeroPDFs is a 100% static, zero-server, zero-watermark multi-page web application offering **900 client-side tools across 2008 static pages** and **26 multilingual SEO hubs**, built with **Astro 4 + Preact** and deployed on **Cloudflare Pages Free Tier**.

Every file operation — cryptographic PDF signing, standard PDF password protection, WebGL2 photo editing, WebGPU speech-to-text, lossless video trimming, and archive extraction — runs locally inside the user's browser with zero server uploads.

---

## Project structure

```
src/
  pages/          Astro routes: [slug] (tool pages), tools/[slug], category/[cat],
                  [lang]/index (26 language hubs), index, about, settings, guides/,
                  pdf-editor-pro (standalone), *-alternative landing pages, 404
  layouts/        BaseLayout.astro — shell, SEO head, analytics (GTM+Clarity idle-loaded)
  data/           tools.ts (tool registry: slug/name/category/module), i18n.ts
  tools/          Tool UI components, grouped by module (routed from [slug].astro
                  by tool.module / slug prefix). One file per tool family.
  components/     Shared UI: PdfPreview, PdfViewer, ScreenshotEditor, SearchIsland,
                  CaptionOverlay, DownloadBar, ToolCard, AdSlot, NumField, ...
  lib/            Engines (no UI): pdfEngine, qpdfDecrypt (pdfstudio WASM),
                  proseforge (Rust/WASM), imageEngine, convertEngine, ccaTrust
                  (SignValid), pdfCryptoSign, photoText* (OCR), sanitize, slugAliases
  index.css       Tailwind + design tokens (dark Classic theme)
public/
  vendor/         Self-hosted WASM engines: pdfstudio/ (qpdf), proseforge/
  fonts/ ffmpeg/  Self-hosted webfonts, ffmpeg.wasm
  _headers        CSP + cache rules      _redirects  (wrangler deploys only)
  sitemap.xml robots.txt llms.txt search-index.json sw.js   (generated, see scripts/)
scripts/
  gen-seo-assets.mjs   Regenerates sitemap/robots/llms/search-index/_headers/sw.js
  harden-dist.mjs      Post-build source-map hardening
  test-all-tools.mjs test-real-e2e.mjs   Tool smoke tests
muse changes/     Numbered batch log (1st-changes.md ...), todo.md, audits
rust-wasm/        Rust source mirrored by src/lib/wasmAccel.ts (reference)
gemini/           Gemini watermark-remover change notes
```

**Build:** `node scripts/gen-seo-assets.mjs && node node_modules/astro/astro.js build && node scripts/harden-dist.mjs`
**Deploy:** Cloudflare Pages direct upload of `dist/` (project `zeropdfs`, canonical https://zeropdf.cv).
**Rules:** lossless by default; PDF-in→PDF-out structural (no rasterise); password
removal attempts automatic unlock on upload first; no duplicate tools (identify by
function); competitor downloads are a logic spec — reimplement natively, never paste.
Every batch: numbered file in `muse changes/`, todo/README/audit updated, pushed here,
deployed and live-verified before it counts as done.

---

## Muse fixes — 2026-12-17 (batch 238: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Supabase, PocketBase, Metabase, SearXNG, Mastodon, NocoDB), deduped by function against the existing 1682 tools, all on-device with built-in samples. Proof: build exit 0 (3589 pages, sitemap 1835), harden 0 leaks, bare-name 0; production `2e89c6cd`, cloud browser 6/6 PASS. Site now 1688 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/238th-changes.md`.

## Muse fixes — 2026-12-17 (batch 237: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Portainer, Pi-hole, wg-easy, Stirling PDF, Plane, Appwrite), deduped by function against the existing 1676 tools, all on-device with built-in samples. Proof: build exit 0 (3577 pages, sitemap 1829), harden 0 leaks, bare-name 0; production `d20c8e69`, cloud browser 6/6 PASS. Site now 1682 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/237th-changes.md`.

## Muse fixes — 2026-12-17 (batch 236: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Audiobookshelf, PhotoPrism, Frigate, Coolify, Dokploy, Memos), deduped by function against the existing 1670 tools, all on-device with built-in samples. Proof: build exit 0 (3565 pages, sitemap 1823), harden 0 leaks, bare-name 0; production `d837438b` (Frigate JSX-brace fix after first live check 5/6), cloud browser 6/6 PASS. Site now 1676 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/236th-changes.md`.

## Muse fixes — 2026-12-17 (batch 235: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Actual Budget, Syncthing, HedgeDoc, Miniflux, Linkding, Komga), deduped by function against the existing 1664 tools, all on-device with built-in samples. Proof: build exit 0 (3553 pages, sitemap 1817), harden 0 leaks, bare-name 0; production `0085f750`, cloud browser 6/6 PASS. Site now 1670 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/235th-changes.md`.

## Muse fixes — 2026-12-17 (batch 234: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Firefly III, Vikunja, Gotify, ntfy, changedetection.io, File Browser), deduped by function against the existing 1658 tools, all on-device with built-in samples. Proof: build exit 0 (3541 pages, sitemap 1811), harden 0 leaks, bare-name 0; production `bb84821e`, cloud browser 6/6 PASS. Site now 1664 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/234th-changes.md`.

## Muse fixes — 2026-12-17 (batch 233: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Wallabag, Linkwarden, Mealie, Grocy, Calibre-Web, Navidrome), deduped by function against the existing 1652 tools, all on-device with built-in samples. Proof: build exit 0 (3529 pages, sitemap 1805), harden 0 leaks, bare-name 0; production `8d9cd509`, cloud browser 6/6 PASS. Site now 1658 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/233rd-changes.md`.

## Muse fixes — 2026-12-17 (batch 232: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Wiki.js, Outline, n8n, Directus, Umami, FreshRSS), deduped by function against the existing 1646 tools, all on-device with built-in samples. Proof: build exit 0 (3517 pages, sitemap 1799), harden 0 leaks, bare-name 0; production `75ea1136`, cloud browser 6/6 PASS. Site now 1652 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/232nd-changes.md`.

## Muse fixes — 2026-12-17 (batch 231: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Paperless-ngx, Home Assistant, AdGuard Home, Uptime Kuma, Ghost, BookStack), deduped by function against the existing 1640 tools, all on-device with built-in samples. Proof: build exit 0 (3505 pages, sitemap 1793), harden 0 leaks, bare-name 0; production `a01b737d`, cloud browser 6/6 PASS. Site now 1646 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/231st-changes.md`.

## Muse fixes — 2026-12-17 (batch 230: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Nextcloud, Immich, Jellyfin, Vaultwarden, Forgejo, Authentik), deduped by function against the existing 1634 tools, all on-device with built-in samples. Proof: build exit 0 (3493 pages, sitemap 1787), harden 0 leaks, bare-name 0; production `5bae94f8`, cloud browser 6/6 PASS. Site now 1640 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/230th-changes.md`.

## Muse fixes — 2026-12-17 (batch 229: competitor gaps, 6 new tools)

Headlines: **six new config generators** (lighttpd, MinIO, Keycloak, Authelia, Headscale, Mattermost), deduped by function against the existing 1628 tools, all on-device with built-in samples. Proof: build exit 0 (3481 pages, sitemap 1781), harden 0 leaks, bare-name 0; production `8f8cd612`, cloud browser 6/6 PASS. Site now 1634 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/229th-changes.md`.

## Muse fixes — 2026-12-17 (batch 228: competitor gaps, 6 new tools)

Headlines: **six new config generators** (ProFTPD, Pure-FTPd, Exim, Kibana, Logstash, Gitea), deduped by function against the existing 1622 tools, all on-device with built-in samples. Proof: build exit 0 (3469 pages, sitemap 1775), harden 0 leaks, bare-name 0; production `a45e81bc`, cloud browser 6/6 PASS. Site now 1628 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/228th-changes.md`.

## Muse fixes — 2026-12-17 (batch 227: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Mosquitto, Zabbix agent, snmpd, collectd, Keepalived, strongSwan), deduped by function against the existing 1616 tools, all on-device with built-in samples. Proof: build exit 0 (3457 pages, sitemap 1769), harden 0 leaks, bare-name 0; production `0d5a7f7b`, cloud browser 6/6 PASS. Site now 1622 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/227th-changes.md`.

## Muse fixes — 2026-12-17 (batch 226: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Telegraf, vsftpd, FreeRADIUS, OpenLDAP, Kea DHCP, sysctl), deduped by function against the existing 1610 tools, all on-device with built-in samples. Proof: build exit 0 (3445 pages, sitemap 1763), harden 0 leaks, bare-name 0; production `bdfa6e2d`, cloud browser 6/6 PASS. Site now 1616 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/226th-changes.md`.

## Muse fixes — 2026-12-17 (batch 225: competitor gaps, 6 new tools)

Headlines: **six new config generators** (systemd timer, Supervisor, rsyslog, Samba, dnsmasq, Unbound), deduped by function against the existing 1604 tools, all on-device with built-in samples. Proof: build exit 0 (3433 pages, sitemap 1757), harden 0 leaks, bare-name 0; production `5e49b1fb`, cloud browser 6/6 PASS (first deploy failed 6/6 — switch cases inserted at the wrong `default:`; fixed and re-verified). Site now 1610 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/225th-changes.md`.

## Muse fixes — 2026-12-17 (batch 224: competitor gaps, 6 new tools)

Headlines: **six new config generators** (SSH client, UFW, iptables, nftables, Chrony, logrotate), deduped by function against the existing 1598 tools, all on-device with built-in samples. Proof: build exit 0 (3421 pages, sitemap 1751), harden 0 leaks, bare-name 0; production `566c75c2`, cloud browser 6/6 PASS. Site now 1604 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/224th-changes.md`.

## Muse fixes — 2026-12-17 (batch 223: competitor gaps, 6 new tools)

Headlines: **six new config generators** (OpenVPN, Postfix, Dovecot, BIND9, ISC DHCP, Fail2ban), deduped by function against the existing 1592 tools, all on-device with built-in samples. Proof: build exit 0 (3409 pages, sitemap 1745), harden 0 leaks, bare-name 0; production `15d833fe`, cloud browser 6/6 PASS. Site now 1598 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/223rd-changes.md`.

## Muse fixes — 2026-12-17 (batch 222: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Cassandra, ClickHouse, Memcached, Varnish, Squid, WireGuard), deduped by function against the existing 1586 tools, all on-device with built-in samples. Proof: build exit 0 (3397 pages, sitemap 1739), harden 0 leaks, bare-name 0; production `94501eb3`, cloud browser 6/6 PASS. Site now 1592 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/222nd-changes.md`.

## Muse fixes — 2026-12-17 (batch 221: competitor gaps, 6 new tools)

Headlines: **six new config generators** (PostgreSQL, MySQL, MongoDB, RabbitMQ, NATS, etcd), deduped by function against the existing 1580 tools, all on-device with built-in samples. Proof: build exit 0 (3385 pages, sitemap 1733), harden 0 leaks, bare-name 0; production `e0cc649c`, cloud browser 6/6 PASS. Site now 1586 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/221st-changes.md`.

## Muse fixes — 2026-12-17 (batch 220: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Grafana Alloy, Pyroscope, Jaeger, Redis, Kafka, Elasticsearch), deduped by function against the existing 1574 tools, all on-device with built-in samples. Proof: build exit 0 (3373 pages, sitemap 1727), harden 0 leaks, bare-name 0; production `728f738e`, cloud browser 6/6 PASS. Site now 1580 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/220th-changes.md`.

## Muse fixes — 2026-12-17 (batch 219: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Kong, Fluentd, Filebeat, OpenTelemetry Collector, Tempo, Thanos), deduped by function against the existing 1568 tools, all on-device with built-in samples. Proof: build exit 0 (3361 pages, sitemap 1721), harden 0 leaks, bare-name 0; production `de15fd02`, cloud browser 6/6 PASS. Site now 1574 tools. Next: competitor dedupe-build / feature gaps.

## Muse fixes — 2026-12-17 (batch 218: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Mimir, Promtail, Fluent Bit, HAProxy, Traefik, Istio VirtualService), deduped by function against the existing 1562 tools, all on-device with built-in samples. Proof: build exit 0 (3349 pages, sitemap 1715), harden 0 leaks, bare-name 0; production `33dbdc65`, cloud browser 6/6 PASS. Site now 1568 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/218th-changes.md`.

## Muse fixes — 2026-12-17 (batch 217: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Consul, Vault policy, Alertmanager, Loki, Vector, Envoy), deduped by function against the existing 1556 tools, all on-device with built-in samples. Proof: build exit 0 (3337 pages, sitemap 1709), harden 0 leaks, bare-name 0; production `8bbc90e9`, cloud browser 6/6 PASS. Site now 1562 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/217th-changes.md`.

## Muse fixes — 2026-12-17 (batch 216: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Packer template, Nomad job, KEDA ScaledObject, cert-manager Certificate, Prometheus config, Grafana dashboard), deduped by function against the existing 1550 tools, all on-device with built-in samples. Proof: build exit 0 (3325 pages, sitemap 1703), harden 0 leaks, bare-name 0; production `d69e0392`, cloud browser 6/6 PASS. Site now 1556 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/216th-changes.md`.

## Muse fixes — 2026-12-17 (batch 215: competitor gaps, 6 new tools)

Headlines: **six new config generators** (Flux Kustomization, Argo CD Application, Waypoint HCL, Earthfile, Dagger pipeline, Bazel BUILD), deduped by function against the existing 1544 tools, all on-device with built-in samples. Proof: build exit 0 (3313 pages, sitemap 1697), harden 0 leaks, bare-name 0; production `6bfcc2f2`, cloud browser 6/6 PASS. Site now 1550 tools. Next: competitor dedupe-build / feature gaps. Details: `muse changes/215th-changes.md`.

## Muse fixes — 2026-12-13 (batch 96: Jellykit invoice-generator, all features)

Headlines: **new dedicated Invoice Generator** at `/invoice-generator/` (was only an alias to the GST invoice), covering every Jellykit invoice-generator feature natively: logo, 3 templates, accent colour, seller/client tax IDs, ship-to, multiple + tax-inclusive taxes with GST/VAT presets, per-line discount and tax, overall discount, shipping, amount paid + balance due, 150+ currencies, total in words (Indian lakh/crore or international), UPI/payment-link QR for the balance, signature upload or draw, Paid/Partial/Unpaid stamp, custom fields, autosave, saved invoices (duplicate + automatic next number), reusable clients/items, JSON backup/restore, CSV export, PDF download and print. Proof: offline maths checks, build exit 0 (1982 pages, sitemap 1033), harden 0 leaks, bare-name 0; production `4f43db8c`, cloud browser 5/5 PASS (totals, words, PAID stamp, real PDF download, saved list). Site now 887 tools. Next: Jellykit xlsx-to-pdf feature compare. Details: `muse changes/96th-changes.md`.

## Muse fixes — 2026-12-13 (batch 88: GTA create tools, first set)

Headlines: **six create tools** opening the gtatools.net create section (93 left), reimplemented natively: 3D text generator (16 styles, transparent cut-out to 4000 px or full canvas, PNG/WebP/JPG), stream alert designer (follow/sub/cheer/raid × Mission Passed/Wasted/Neon/Banner, animated preview, 1920 × 1080 PNG, config .json, StreamElements widget), before/after thumbnail maker (1280 × 720 diagonal split + VS badge from your screenshots — native canvas, no AI credits, stated on the page), best time to post (7 × 24 heatmap, starred slots, weekly plan in your time zone, CSV), webcam frame maker (6 shapes, 5 borders, 7 themes, name plate + socials, OBS mask, HTML source) and caption generator (4 platforms with real limits, 6 categories, 5 captions from 14 formulas, swap/copy/.txt/history). Paid AI modes not reproduced; uploads never leave the browser. Proof: build exit 0 (2124 pages, sitemap 1054), harden 0 leaks, bare-name clean; production `52a00b18` after live-found fixes (cam-frame plate clipping, >100% audience scores), cloud browser 6/6 PASS with fix re-checks. Site now 886 tools. Next: create, compare, maps, sell. Details: `muse changes/88th-changes.md`.

## Muse fixes — 2026-12-13 (batch 87: GTA roleplay canvas makers)

Headlines: **four roleplay canvas makers** finishing the gtatools.net roleplay section (39/39), drawn natively on canvas: ID card maker (Leonida/San Andreas/Vice City × driver/state/commercial/motorcycle/firearms, photo zoom/offsets, 2024 × 1276 PNG, roleplay notice on every export), business card maker (7 looks, front/back/both PNG at 2100 × 1200 a side, logo or monogram, vCard/.vcf), mugshot generator (height board, booking sheet with felony/misdemeanour charges and fingerprint strip, Busted screen; 5 departments, reroll + undo, 1800 × 2400 PNG) and newspaper maker (Weazel News/LS Meteor/Vice City Gazette/LS Confidential, random articles, every line editable, 1240 px PNG + text exports). Paid AI modes not reproduced; photos never leave the browser. Proof: build exit 0 (2112 pages, sitemap 1048), harden 0 leaks, bare-name clean; production `01e77cce` after live-found layout fixes, cloud browser 4/4 PASS with fix re-checks. Site now 1001 tools. Next: create canvas makers, compare, maps, sell. Details: `muse changes/87th-changes.md`.

## Muse fixes — 2026-12-13 (batch 86: GTA roleplay job / mission / script / phone tools)

Headlines: **five roleplay tools** continuing the gtatools.net roleplay section, reimplemented natively on batch 81's seeded RNG and sheet UI: job builder (7 industries, duties/uniform/perks/off-the-record, pay that adds up), mission creator (6 types × difficulty, five steps, crew+fixer split summing to 100% and the total), script planner (6 genres, five-beat arc, cast, 5–8 session plan), phone contact generator (11 roles, fictional 555 number, notes, last text, real .vcf download) and text message generator (5 tones, strictly increasing timestamps). Paid AI modes not reproduced. Proof: build exit 0 (2104 pages, sitemap 1044), harden 0 leaks, bare-name 0; production `7a19ee9d`, cloud browser 5/5 PASS (job pay and mission split arithmetic verified live, Reroll verified). Site now 997 tools. Next: roleplay canvas makers (4), create, compare, maps. Details: `muse changes/86th-changes.md`.

## Muse fixes — 2026-12-13 (batch 85: GTA roleplay document makers & dialogue builder)

Headlines: **six roleplay document tools** continuing the gtatools.net roleplay section, reimplemented natively on batch 81's seeded RNG and sheet UI: police reports by department (LSPD/BCSO/SASP/SAFD/DOC, MDT + Discord + BBCode versions), court documents (motions, arraignment, felony complaint, judgment), search warrants by investigation (crimes, seize list, probable-cause affidavit, return inventory), rental agreements (move-in costs that add up, pets/parking options), medical charts by chief complaint (field + ED vitals, ICD-10 codes, disposition) and the NPC dialogue builder (main script, push-back branch, staging notes). Paid AI modes not reproduced. Proof: build exit 0 (2094 pages, sitemap 1039), harden 0 leaks, bare-name 0; production `a2807ac8`, cloud browser 6/6 PASS (rental totals verified, Reroll verified). Site now 992 tools. Next: rest of roleplay (9), create, compare, maps. Details: `muse changes/85th-changes.md`.

## Muse fixes — 2026-12-13 (batch 84: GTA roleplay scenario variants & full character sheet)

Headlines: **six roleplay generators** continuing the gtatools.net roleplay section, inputs/outputs/sheet structure reimplemented natively on batch 81's seeded RNG and sheet UI: arrest scenarios (felony stop/warrant/fugitive, suspect behaviour, plate, phases, fair-play notes), crime dispatch (penal codes, radio call text, suspects, witnesses, response plan), heist briefs (target, take, named crew, quiet/loud plan, escape), hostage scenes (barricade/crisis/ransom, demands, negotiator, complications), medical emergencies (severity-matched vitals, EMS dispatch, good-care steps, handover) and the all-in-one character generator (full sheet + copy-ready server bio). Also fixed the screenshot editor's doubled period in the OCR-failure status. Paid AI modes not reproduced. Proof: build exit 0 (2082 pages, sitemap 1033), harden 0 leaks, bare-name 0; production `eec75c6c` after a live-found wording fix, cloud browser 6/6 PASS. Site now 986 tools. Next: rest of roleplay (15), create, compare, maps. Details: `muse changes/84th-changes.md`.

## Muse fixes — 2026-12-13 (batch 83: GTA roleplay lore, full business & scenario generators)

Headlines: **six roleplay generators** continuing the gtatools.net roleplay section, inputs/outputs/sheet structure reimplemented natively on batch 81's seeded RNG and sheet UI: business lore (real agenda, regulars, price list, scandal, hooks), city lore (neighbourhood fact file, who runs it, hooks), family lore (three-generation tree, black sheep, feud, secret), gang lore (history, beef, income, rules), full business sheet (staff wages, a week of finances that add up, off-the-books) and RP scenario briefs (6 types, roles by group size, phases, two endings, evidence, roll-a-twist). Paid AI modes not reproduced. GitHub todo matched local exactly before building. Proof: build exit 0 (2070 pages, sitemap 1027), harden 0 leaks, bare-name 0; first live check caught an unresolved `{place}` name placeholder, fixed and redeployed, production `e31e0f85`, cloud browser 6/6 PASS. Site now 980 tools. Next: rest of roleplay, create, compare, maps. Details: `muse changes/83rd-changes.md`.

## Muse fixes — 2026-12-13 (batch 82: GTA roleplay character & crew generators)

Headlines: **six roleplay generators** continuing the gtatools.net roleplay section, inputs/outputs/sheet structure reimplemented natively on batch 81's seeded RNG and sheet UI: character creator (12 archetypes, full sheet + server bio, reroll single fields), appearance (6 styles, BMI-derived weight, bio paragraph), quirks (2–8 across 5 kinds, play tips), backstory (10 narrative engines, four-part story + quick facts), heist crew (roles, cuts adding to 100%, target, four-step plan, weak link) and full gang sheet (founding year, turf, roster, rival, colours, rank ladder). Paid AI Pro modes not reproduced. GitHub todo matched local exactly before building. Proof: build exit 0 (2058 pages, sitemap 1021), harden 0 leaks, bare-name 0; first live check caught "[object Object]" place names and short quirk banks, fixed and redeployed, production `09a11edc`, cloud browser 6/6 PASS. Site now 974 tools. Next: rest of roleplay, create, compare, maps. Details: `muse changes/82nd-changes.md`.

## Muse fixes — 2026-12-13 (batch 81: GTA roleplay name generators)

Headlines: **six roleplay name generators** starting the gtatools.net roleplay section, exact data banks/defaults/logic reimplemented natively with the source seeded RNG and default seeds: character name (8 backgrounds, street name with its story, six more, phone handles), nickname (4 vibes, eight with stories, name-derived forms), gang name (6 styles, 6 gangs with tag/territory/motto/look/ranks, pin + reroll unpinned, QBCore gangs.lua / ESX SQL export; the paid AI Pro mode is not reproduced), crew name (tags, keyword), business name (21 archetypes, slogans) and street name (directions, cross street, address, dispatch line). GitHub todo matched local exactly before building. Proof: build exit 0 (2046 pages, sitemap 1015), harden 0 leaks, bare-name 0, local mount 6/6 exact defaults 0 errors, production `0b86fc07`, cloud browser 6/6 PASS incl. toggles, pin/reroll, keyword and filters. Site now 968 tools. Next: rest of roleplay, create, compare, maps. Details: `muse changes/81st-changes.md`.

## Muse fixes — 2026-12-13 (batch 80: FiveM build tools, second set)

Headlines: **five FiveM build tools** completing the gtatools.net build section, exact datasets/defaults/logic reimplemented natively: ped builder (6 presets, 88 models, components/props, scenarios, ox_target/qb-target, spawn-near-players, preview commands, resource .zip), ped model viewer (88 peds by gender/group, joaat hashes, spawn/player/outfit code in Lua/JS/C#), weapon builder (67 weapons, attachments/tint/ammo for Natives/QBCore/Qbox-ox/ESX, weapons.meta stat lines), YMAP editor (draggable plan view, CodeWalker .ymap.xml with extents/quaternions, spawn-script alternative) and YTYP editor (archetype bounds/flags, .ytyp.xml, DLC_ITYP_REQUEST manifest, stream file list). GitHub todo matched local exactly before building. Proof: build exit 0 (2034 pages, sitemap 1009), harden 0 leaks, local mount 5/5 exact defaults, production `894639e5`, cloud browser 5/5 PASS incl. preset/filter clicks; two live-found bugs (Shops & work count 0, YMAP plan clustered) fixed and re-verified on production `bf6368e4`. Site now 962 tools. Next: roleplay, create, compare, maps. Details: `muse changes/80th-changes.md`.

## Muse fixes — 2026-12-13 (batch 79: FiveM dev reference tools)

Headlines: **five FiveM dev reference tools** from the gtatools.net build section, exact datasets/defaults/logic reimplemented natively: animation dict browser (278 entries, flag builder, prop/pair/walk/scenario code in Lua/JS/C#), custom sound builder (NUI sound effects with distance falloff + engine sound pack data_file wiring), MLO install helper (file-list classification, install-mistake checks, fxmanifest + /mlo_tp preview commands), model dictionary browser (563 models, joaat hashes in every form, spawn code) and NativeDB search (206 natives, signatures, Lua/JS/C# calls). GitHub matched local exactly before building. Proof: build exit 0 (2024 pages, sitemap 1004), harden 0 leaks, local mount 5/5 exact defaults (one vector3 parse bug found and fixed), production `b941cf66`, cloud browser 5/5 PASS incl. category/mode/search clicks. Site now 957 tools. Next: rest of FiveM build (5), roleplay, create, compare, maps. Details: `muse changes/79th-changes.md`.

## Muse fixes — 2026-12-13 (batch 78: FiveM script tools)

Headlines: **six FiveM script tools** from the gtatools.net build section, exact presets/defaults/logic reimplemented natively: map blip editor (109 sprites, 86 colours, radius/legend/route, map preview, Lua/JS resource), coord & heading finder + vector3 finder (9 formats, compass, 8 real spots, between-points distances), Lua + JS script builders (13/12 blocks, 4 sets, reorder, complete resource .zip) and script template generator (16 templates x QBCore/Qbox/ESX/Standalone, minimal/normal/verbose comments). Other agent's newer GitHub files pulled first so nothing regressed. Proof: build exit 0 (2014 pages, sitemap 999), harden 0 leaks, local mount 6/6 exact defaults, production `c819e4be`, cloud browser 6/6 PASS incl. spot/set/template clicks. Site now 952 tools. Next: rest of FiveM build (10), roleplay, create, compare, maps. Details: `muse changes/78th-changes.md`.

## Muse fixes — 2026-12-13 (batch 77: FiveM economy tools)

Seventy-seventh batch — see [`muse changes/77th-changes.md`](muse%20changes/77th-changes.md).
Headlines: **five FiveM economy tools** finishing the gtatools.net items section, exact presets/defaults/logic reimplemented natively (183-item catalogue + 52 map spots): clothing item generator (4 sets, male/female drawables, wear/restore resource, shop lines), prop item generator (14 presets, bone/offset/rotation/animation, body diagram), shop stock generator (10 shops at real locations, economy tiers, per-location markups, restock timer, import), inventory designer (framework-real defaults, 23 vehicle classes, themed preview, PNG/HTML mockups) and drug system designer (6 chains, supplier + labs + street sale, profit/hour and police-alert odds). Other agent's 6 student/PDF tools pulled from GitHub first so nothing regressed. Proof: build exit 0 (2002 pages, sitemap 992), harden 0 leaks, local mount 5/5 exact defaults, production `499155e4`, cloud browser 5/5 PASS incl. preset-click interactivity. Site now 946 tools. Next: rest of FiveM build (17), roleplay, create, compare, maps.

## Muse fixes — 2026-12-13 (batch 76: FiveM item icon makers)

Seventy-sixth batch — see [`muse changes/76th-changes.md`](muse%20changes/76th-changes.md).
Headlines: **six FiveM item icon makers** from the gtatools.net items section, exact presets/defaults reimplemented natively with our own SVG art: item (all 71 presets) / weapon / food / drug / tool / vehicle-key icon makers (category pages locked, exact weights/stack/descriptions), own-art upload alpha-trimmed to centre, 5 rarities, Clean/glow/tile/card backgrounds with the same frame geometry, line weight/lines/fill controls, 100–512 px PNG or WebP named after the item (ox weapons upper-case), Copy PNG, reroll, inventory-slot preview, and exact ox_inventory (items.lua/weapons.lua) / QBCore / ESX registration snippets. Proof: build exit 0 (1980 pages, sitemap 981), harden 0 leaks, bare-name 0, local mount 6/6 exact defaults, production `ef3cf577`, all six pages 200 live, search index 935, cloud browser 6/6 PASS incl. real lockpick.png download. Site now 935 tools. Next: rest of FiveM items (5) + build (17), roleplay, create, compare, maps.

## Muse fixes — 2026-12-13 (batch 75: FiveM item generators, crafting/drug recipes, loot tables)

Seventy-fifth batch — see [`muse changes/75th-changes.md`](muse%20changes/75th-changes.md).
Headlines: **six FiveM item tools** from the gtatools.net items section, exact presets/defaults reimplemented natively: QBCore/ox_inventory/ESX item generators (one engine, 33 presets, usable eat/drink/heal/armour/event, qb-smallresources/esx_basicneeds configs, VORP export, import-and-convert from existing item files, ready my_items resource), crafting + drug recipe generators (6 benches incl. Drug lab, tools with durability, chain balance, qb-crafting/ox_inventory/ESX export) and the loot table generator (11 scenarios, weighted/chance/ox modes, tier scaling, real odds, roll simulator, loot_tables resource or ox server.cfg loot). Proof: build exit 0 (1968 pages, sitemap 975), harden 0 leaks, bare-name 0, production `22839974`, all six pages 200 live, search index 929. Site now 929 tools. Next: rest of FiveM items + build, roleplay, create, compare, maps.

## Muse fixes — 2026-12-12 (batch 72: FiveM gang/job/permission/weapon/vehicle/PolyZone config generators)

Seventy-second batch — see [`muse changes/72nd-changes.md`](muse%20changes/72nd-changes.md).
Headlines: **six FiveM config generators** from the gtatools.net build section, exact presets/defaults reimplemented natively: gang (8 Los Santos presets, hideouts, territory resource, stashes), job (10 presets, pay ladders, jobs.lua/jobs.sql), ACE permissions (5 presets, inheritance, who-can-do-what table), weapon balance (3 presets, ready resource + shop lines), vehicle spawner/shop (5 fleets, server-checked job garage or shop lists) and PolyZone (polygon/box/circle, PolyZone/ox_lib/ox_target/qb-target export). Proof: build exit 0 (1956 pages, sitemap 969), harden 0 leaks, bare-name 0; first deploy live 5/6 (PolyZone coordinate parse bug), fixed and redeployed `bc48f670`, re-check 3/3 with exact coordinates. Site now 923 tools. Next: rest of FiveM build + items, roleplay, create, compare, maps.

## Muse fixes — 2026-12-12 (batch 56: screenshot editor quirks — empty-region size cap, undo/redo status + panel, colour hex)

Fifty-sixth batch — see [`muse changes/56th-changes.md`](muse%20changes/56th-changes.md).
Headlines: **the three batch-52 follow-up quirks are fixed** — an empty + Region box no longer defaults to a ~329 px font (its size is capped at the median detected size: 29.76 live against a 29.77 median); undo/redo of a region now refreshes the status ("Undid/Redid the last change — N text lines") and redo re-selects the restored region with its editor panel and fields; the colour hex (e.g. #93C5FD) is shown next to the swatch. Proof: offline `match()` test 6/6, build exit 0, bare-name 0, local CDP fixture flow 17/19 + 4/4 re-run with 0 exceptions; preview `9d715122` and production `7d663f6e` live on zeropdf.cv, verified by curl (new chunk `ZeroImageStudio.D35vs-jO.js` served); cloud live check 3/3 + sanity (12 lines detected, empty region Size 29.76, undo/redo status + panel, hex on every line, edit applied, real 689,513-byte 1200×920 PNG verified by byte inspection). Spotted, not fixed: the OCR-failure status has a doubled period ("connection.. Check"). Todo 51 done / 40 left. Next: GTA Tools.

## Muse fixes — 2026-12-12 (batch 55: screenshot editor mobile look + bugs, PDF Editor Pro blank page + search)

Fifty-fifth batch — see [`muse changes/55th-changes.md`](muse%20changes/55th-changes.md).
Headlines: **the mobile look is fixed and the live bugs are gone** — the screenshot-editor toolbar is one scrollable row with Download PNG first (was five wrapped rows on a phone); the OCR engine can no longer hang for minutes (30s script + 60s worker timeouts, load-phase progress shown, retry actually works because the dead cached promise is cleared); the stage re-fits when the editor panel narrows it (the fit measured the wrap's border — a 2px overflow — now uses clientWidth/clientHeight plus a ResizeObserver); the Size field is rounded at the source (56.07, not 56.06999969482422). **PDF Editor Pro no longer opens to a blank black page** — a static loading skeleton is in the first HTML and is removed on mount. **And it is finally in search**: the page is registered in `tools.ts`, so the site now has 881 tools and the search index finds it (it was the only tool missing — a sitemap line alone doesn't make a page findable). Proof: build exit 0, bare-name 0, local CDP 11/11 (real PDF upload opens the editor, mobile toolbar row + Download first, OCR fails fast offline, Size 56.07, no stage overflow mobile/desktop, 0 exceptions); deployment `ee80b2f4` live on zeropdf.cv, verified by curl (both pages 200, new chunks, live search index 881 with pdf-editor-pro). Cloud live checks PASSED: screenshot editor 5/5 on the device browser (one toolbar row + Download first, 12 lines in under 20s, no stage scrollbar, Size 56.07, edit + real 689 KB PNG verified) and PDF Editor Pro step 1 on the device (no blank page) + upload/edit/download on the cloud browser at the user's choice (test PDF → "Page 1 of 1", "Test note added" applied, real 1,961-byte PDF with the added text verified by byte inspection). Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — new tool + editor fixes, outside the counted region). Next: GTA Tools.

## Muse fixes — 2026-12-12 (batch 54: screenshot editor de-slopped with no-ai-slop + ui-ux-pro-max)

Fifty-fourth batch — see [`muse changes/54th-changes.md`](muse%20changes/54th-changes.md).
Headlines: **the editor was de-slopped against the two skills the user named** — 12px sentence-case labels instead of 11px tracked-out caps, 44px touch targets everywhere, SVG undo/redo/zoom icons instead of text glyphs, toolbar grouped by intent, one primary CTA at a time (Upload drops to secondary once an image loads), Spacing/Align/Nudge/Italic behind an Advanced disclosure, 4/8 spacing rhythm, light muted darkened to `#71717a` for 4.5:1 contrast, visible focus rings, aria-labels on icon-only buttons, repeated copy cut. The repos were read-only reference — their code was never run or installed (execution-risk check). Proof: build exit 0, bare-name 0, CDP 0 exceptions, 6 screenshots judged by eye incl. 390px mobile with no overflow; deployed live on `7a479bf8` and cloud-checked 4/4 on the device browser (540px: 12 lines, sentence-case labels, Advanced contents, edit to "Winter Launch 2026", real 689 KB PNG verified). The check also flagged one friction (tapping an unfiltered list item was blocked until filtered) and the user then reported the mobile look/bugs — both fixed in batch 55. Batch 54 is committed to GitHub and live on zeropdf.cv. Fix-list counts unchanged (DONE 416 · FIXED 12 of 428). Next: GTA Tools.

## Muse fixes — 2026-12-12 (batch 53: screenshot editor restyled to ZeroPDF's own theme)

Fifty-third batch — see [`muse changes/53rd-changes.md`](muse%20changes/53rd-changes.md).
Headlines: **the screenshot editor now looks like ours, not the repo's** — styling only, zero logic changed: the shared `.btn-primary` / `.btn-secondary` / `.input-field` classes, the dark Classic tokens, `var(--accent)` everywhere instead of hardcoded blue, eyebrow labels in the edit panel, hairline-bordered stage and panel, no gradients, no shadows, no emoji. The live check passed 5/5 on deployment `024af938` and judged the look native to the site — but caught the Align row truncating "Right" to "Righ" at desktop width; fixed with Align on its own full row and Nudge X/Y below, and the focused re-check passed 3/3 on deployment `5e0b2024` (Align fully visible, edit works, real 689 KB PNG download verified). Production deploy `5e0b2024`, live on zeropdf.cv. Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — editor restyle, outside the counted region). Next: GTA Tools.

## Muse fixes — 2026-12-12 (batch 52: screenshot editor rebuilt from THRISHAL12345/photo-text-editor)

Fifty-second batch — see [`muse changes/52nd-changes.md`](muse%20changes/52nd-changes.md).
Headlines: **the screenshot editor is fully rebuilt from the photo-text-editor repo — exact features, same logic, native TypeScript, our tool-page UI** — Tesseract line detection (plain + region-ink passes), two-stage font matching, per-line editing, find & replace, + Region for missed text, + Font uploads, undo/redo, copy and full-resolution Download PNG. The old editor's add-text/shapes/blur/crop/filters/caption/JPG export are gone on purpose (not in the repo's feature set). The first deployment failed the live check outright ("Try a sample" did nothing — the first upload dereferenced the canvas before it mounted and bricked the load guard); the fix (mount effect + try/finally + visible errors) plus a second bug the local browser check caught (a TDZ error in the effect's dependency array killing hydration) are both in, and the re-check passed 10/10 on deployment `bce40c70` — 12 lines detected, "Summer Launch 2026" matched as Poppins 700 / 56.07 px, edited and find-replaced to "Winter Release 2026", region + undo/redo + a real 690 KB PNG download all confirmed. Production deploy `bce40c70`, live on zeropdf.cv. Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — editor rebuild, outside the counted region). Next: GTA Tools.

## Muse fixes — 2026-12-12 (batch 51: SignValid parts 2–4 — verified display copy, password support, document recognition, guide pages)

Fifty-first batch — see [`muse changes/51st-changes.md`](muse%20changes/51st-changes.md).
Headlines: **the PDF Signature Checker now closes the SignValid gap** — a verified display copy downloads on a full pass of the four browser checks (green-tick banner with signer, signing date and CCA root drawn on page 1; revocation honestly "not checked"; the copy carries no signature by design), password-protected signed PDFs verify from the stored bytes with the password only unlocking the preview and recognition, the checker recognises e-Aadhaar / e-PAN / ITR-V / Form 16 / GST / CoWIN / EPIC / Udyam / eCourts / CRS / DigiLocker / e-District documents from their signature and file structure, and three guide pages (fix "Validity Unknown", DigiLocker signatures, the CCA trust store with all 7 roots) are live under `/guides/`. Offline proof passed 25/25, local browser proof 20/20, live check 4/4 on preview `c67b90d9`. Production deploy `5e3f3c53`, live on zeropdf.cv. Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — SignValid parity, outside the counted region). Next: GTA Tools.

## Muse fixes — 2026-12-11 (batch 50: self-hosted webfonts for the 6 Indic/Urdu scripts)

Fiftieth batch — see [`muse changes/50th-changes.md`](muse%20changes/50th-changes.md).
Headlines: **the 6 new language pages now render in their own scripts everywhere** — Google's own Noto woff2 subsets (Bengali, Nastaliq Urdu, Tamil, Telugu, Kannada, Malayalam — 701 KB total) are self-hosted in `public/fonts/`, wired with 12 `@font-face` rules (unicode-range, so each font downloads only when its script appears) plus per-language font stacks and a taller line-height for Nastaliq. The deploy script had to learn binary uploads first (base64 + `base64: true` flag — verified byte-identical on the live deployment). Local browser proof passed 6/6 and the live check confirmed all six headings render as real letters, no tofu boxes. Tool and category names stay English on the language pages, by design. Production deploy `0bbf0f4d`, live on zeropdf.cv. Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — webfonts, outside the counted region). Next: SignValid parts 2–4, GTA Tools.

## Muse fixes — 2026-12-11 (batch 48: 8 more languages)

Forty-eighth batch — see [`muse changes/48th-changes.md`](muse%20changes/48th-changes.md).
Headlines: **8 more languages live — site now has 26 locales** (Bangla, Urdu, Tamil, Telugu, Kannada, Malayalam, Marathi, Greek added to the existing 18). Each new locale got a full translated home (title, H1, subtitle, drop label, hub heading, badge) and its own route, sitemap entry and llms.txt hub line. Live check passed 8/8 on preview `4a5e842e` — every route rendered its localized H1, hub heading and 26-option language selector with the right locale selected, and / + /hi/ regressed clean. The check also caught a stale count: every subtitle said "930+ tools" while the live count is 880 — fixed in all 26 subtitles and re-verified 3/3 on preview `b501a1de` (no "930" left on any checked page). One open follow-up: Bangla/Urdu/Tamil/Telugu/Kannada/Malayalam show as tofu boxes in the cloud browser because the site ships no webfont for those scripts — real phones ship the fonts, so it needs a real-device check or a webfont decision (logged in todo.md). Production deploy `2ba2cc85`, live on zeropdf.cv. Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — new locales, outside the counted region). Next: SignValid, GTA Tools.

## Muse fixes — 2026-12-11 (batch 47: Scientific Calculator Pro — Jellykit parity)

Forty-seventh batch — see [`muse changes/47th-changes.md`](muse%20changes/47th-changes.md).
Headlines: **Scientific Calculator Pro now matches Jellykit's feature set and goes past it** — nCr/nPr, nth root, gamma, gcd/lcm, 10ˣ, 1/x, Ans and engineering notation added. The engine was proven offline first (27/27 correct values, 6 honest errors), then the live check passed 10/11 — the one failure was real (the Ans key stuck *5 onto the old sum instead of starting fresh; fixed so Ans starts a new sum with the answer, and typing `Ans` in the box works too), and the focused re-check passed 4/4. Production deploy `384cc71d`, live on zeropdf.cv. Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — calculator upgrade, outside the counted region). Next: 8 more languages, SignValid, GTA Tools.

## Muse fixes — 2026-12-11 (batch 46: Editor CropBox fix)

Forty-sixth batch — see [`muse changes/46th-changes.md`](muse%20changes/46th-changes.md).
Headlines: **Editor watermark/footer now respect the page CropBox, live-verified 5/5** on preview `fb088a79`, production deploy (live on zeropdf.cv): `addWatermark`, `addPageNumbersOrHeaders` and `addBatesNumbers` in `src/lib/pdfEngine.ts` position inside `page.getCropBox()` instead of the full page box, and the watermark font auto-shrinks to fit a short crop. The check cropped the top quarter of a page, turned on the CONFIDENTIAL watermark and page-number footer, and both sat fully inside the cropped area — proven visually and at the file level (downloaded PDF: CropBox [17.33, 9.48, 604, 596.15], watermark letters and "Page 1 of 1" all inside it). The first verification sat ~1h18m on an unapproved upload card for the new preview subdomain and was cancelled with the cron timeout; re-dispatched in chat and completed. Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — editor fix, outside the counted region). Next: Scientific Calculator Pro, 8 more languages.

## Muse fixes — 2026-12-11 (batch 45: PDF Reader advanced options)

Forty-fifth batch — see [`muse changes/45th-changes.md`](muse%20changes/45th-changes.md).
Headlines: **PDF Reader advanced options built, live-verified** (round 2 on preview `52832729`: 5/6 — highlight, select/move, undo/redo, export, red-underline regression all pass; Delete key failed) **+ Delete key fixed and re-verified 5/5** on preview `05c04ffe`: smooth zoom slider (live CSS-transform preview while dragging) + typed % input + ±25% buttons; annotation tools — highlight, underline, circle, rectangle, arrow, pen, text — with 8 colours + custom picker, line widths, text sizes, tap-to-select + drag-to-move, Delete key/button, undo/redo 50-deep, Clear page/all, marks saved per document in localStorage, and Download annotated that writes the marks into the PDF vector-style via pdf-lib (raster fallback). Three bugs found and fixed across the rounds: a dragged highlight stored as a ~3px hairline and was invisible (now snapped to a real line height at draw/export/hit-test/commit); the batch-45b history refactor accidentally deleted the `commitZoom` definition, so the whole Reader failed to mount on preview `ae1396f8` (7 failed loads, 3 browsers — restored, mount proven locally via headless Chromium + CDP); the same refactor dropped the window keydown effect, so the Delete key did nothing (restored, proven locally and re-verified 5/5 in the browser). Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — new tool, outside the counted region). Next: CropBox watermark/footer follow-up, Scientific Calculator Pro, 8 more languages.

## Muse fixes — 2026-12-11 (batch 44: PDF Reader)

Forty-fourth batch — see [`muse changes/44th-changes.md`](muse%20changes/44th-changes.md).
Headlines: **PDF Reader built, live-verified 9/9** on preview `dcc3d771`, production deploy (live on zeropdf.cv): paste a PDF link and read it — swipe pages, pinch/double-tap zoom, fit-to-width/page, rotate, thumbnails, page jump, keyboard nav, upload fallback, password-prompt support, download of the original. A blocked link (CORS) shows an honest error and offers the upload path instead of a spinner. Slug is `pdf-reader` — `pdf-viewer` was already an alias for the page organizer. Found in this batch: the watchdog's 13:40 run edited the alias file mid-build and dropped the /pdf-viewer/ page from one build (rebuilt fine); the reader's first draft used three CSS variables that don't exist (`--border`/`--panel`/`--muted` — only `--accent` does), fixed to Tailwind classes. Also noticed, not fixed: the sitemap generator still hardcodes the old pages.dev domain even though the canonical domain is zeropdf.cv. Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — new tool, outside the counted region). Next: CropBox watermark/footer follow-up, Scientific Calculator Pro, 8 more languages.

## Muse fixes — 2026-12-11 (batch 43: Screenshot editor)

Forty-third batch — see [`muse changes/43rd-changes.md`](muse%20changes/43rd-changes.md).
Headlines: **Screenshot editor built, live-verified 5/5** on preview `498a5090`, production deploy (live on zeropdf.cv): ClearCrowds-style OCR text editing — upload a screenshot, Tesseract.js finds the text fragments, click one and type the replacement (matched size/colour, inpainted background), plus add text, shapes (rectangle/ellipse/line/arrow), blur/pixelate, crop presets (incl. ID/passport), filters, undo/redo, watermark-free PNG/JPG export. Four bugs found and fixed across the verification rounds: OCR engine core file 404 (wrong CDN path), replacement colour picked from the background on dark screenshots (now most-different-from-background), phrase grouping that left "9" a lone fragment (scan-back merge) and then over-merged junk "GC" from the Play icon (height guard + median word height), and the font-size factor 0.78 → 1.2 (OCR boxes run ~0.84x the visual glyph span). Final proof on the user's own screenshot: "9 updates available" → "12 updates available" at 31px, white bold in place, old text fully erased, replacement glyph span 30px vs the original's 31px. Fix-list counts unchanged (DONE 416 · FIXED 12 of 428 — new tool, outside the counted region). Next: PDF viewer for mobile from URL, CropBox watermark/footer follow-up, Scientific Calculator Pro, 8 more languages.

## Muse fixes — 2026-12-11 (batch 41: Editor still open)

Forty-first batch — see [`muse changes/41st-changes.md`](muse%20changes/41st-changes.md).
Headlines: **Editor closed, live-verified 4/4** on preview `d5b662f4`, production `06daff30` (live on zeropdf.cv): TJ-kern Phase 2 in `src/lib/pdfTextEdit.ts` (kern-replace removed runs, partial-op rewrite, font metrics); editor gains per-page crop (drag rect, Clear crop), page reorder (Move ←/→), Page panel (crop status, watermark toggle, header/footer toggle, Document info Title/Author/Subject/Keywords); phone toolbar rows scroll horizontally under 640px. Live checks: 'world' removed from 'Hello world from Word' with no shift, mid-string 'remove' removed with no shift, crop + clear, reorder + Title + watermark/footer (watermark/footer proven from the downloaded file's content streams — CONFIDENTIAL at 45°, 'Page 1 of 2'/'Page 2 of 2'). Phone-width 390px still needs the user's phone. Fix-list counts unchanged (DONE 416 · FIXED 12 of 428).

## Muse fixes — 2026-12-09 (batch 40: UI leftovers)

Fortieth batch (watchdog resume — main work had stopped; heartbeat stale
12:47 → 13:18 IST) — see [`muse changes/40th-changes.md`](muse%20changes/40th-changes.md).
Headlines: **UI leftovers closed, live-verified 4/5** on deployment `8ae755b9`:
video/capture results restyled into "Your file is ready" cards with exact-
filename Download buttons (video export/frame, recording, webcam photo);
H1 half-clipped under the fixed header fixed site-wide (`scroll-padding-top:
4.5rem` + H1 `scroll-mt-20`); dropzone labels normalised to "Drop {what}
here" across all 28 usages (the ALL-CAPS default is gone); ManualErase 6px
checkerboard live-verified (erased stroke shows grey/white squares, not
solid white). Phone-width (390px) check still needs the user's phone — the
cloud browser cannot resize that narrow. Fix-list counts unchanged (DONE 416
· FIXED 12 of 428).

## Muse fixes — 2026-12-09 (batch 38: Caption / signature overlay everywhere)

Thirty-eighth batch — see [`muse changes/38th-changes.md`](muse%20changes/38th-changes.md).
Headlines: **caption/signature overlay wired into all visual-output tools,
live-verified 3/3 on the re-test** on deployment `c9ad802b`: shared
CaptionOverlay component (typed caption, script signature, hand-drawn pad,
size/color/opacity/font, drag anywhere, off by default), SVG export preview
fixed to a real 512px box with draggable caption, webcam-photo controls now
visible before the camera starts, passport 4×6 sheet drawn clean (caption
only on the single photo, verified by direct file inspection). Also: 6 older
FIXED PDF tools re-tested PASS and flipped to DONE (fix-list DONE 410 → 416,
FIXED 18 → 12 of 428).

## Muse fixes — 2026-12-09 (batch 39: Custom AI provider in Settings)

Thirty-ninth batch — see [`muse changes/39th-changes.md`](muse%20changes/39th-changes.md).
Headlines: **custom AI providers in Settings → AI, live-verified 6/6** on deployment
`8a0ac2e5`: add your own provider (name, base URL, API key) with a reply-format
selector (OpenAI chat `/chat/completions` vs Anthropic messages `/messages`);
Load models auto-loads from the provider's `/models` (OpenAI / Anthropic /
Ollama / plain-array shapes); on failure the error shows AND a manual model
field appears to type + save. Provider row is now Gemini / Custom only (the
"OpenAI — soon" / "Anthropic — soon" buttons are gone). AI tools use the
active provider; everything is stored only in this browser. Pollinations (no
key) loaded `openai-fast` and answered a real chat-with-pdf question
correctly. (Batch 38's caption-overlay closeout follows once its final
re-verification lands.)

## Muse fixes — 2026-12-09 (batch 37: X Payout Calculator)

Thirty-seventh batch — see [`muse changes/37th-changes.md`](muse%20changes/37th-changes.md).
Headlines: **new X Payout Calculator, live-verified 4/4** on deployment
`d6994bbd`: estimate from verified impressions + topic group using rates
from 39 payouts creators posted Sep 25–Dec 4, 2026 (all $0.89, tech $1.23,
finance $0.59, other $0.71, few $0.13 per 1,000 verified impressions;
p25–p75 range + middle estimate; $30 minimum note; yearly projection),
eligibility check (Premium Basic does NOT qualify; 500 verified followers;
500,000 verified impressions in 90 days), your-own-rate check. Research
saved in `~/workspace/postmoderno-research/` (Postmoderno page + all 14
assets it loads). Own code and words; nothing copied. Also in this deploy:
the recents denylist (settings/tools/about no longer count as "recent
tools") and the sidebar repaint on list clears.

## Muse fixes — 2026-12-09 (batch 36: Settings page)

Thirty-sixth batch — see [`muse changes/36th-changes.md`](muse%20changes/36th-changes.md).
Headlines: **new `/settings/` page (like Toffeekit settings), live-verified**
on deployment `8bd14bda`: Appearance (theme Light/Dark/System, accent
Blue/Green/Violet/Orange, font, corners, custom ring cursor, interface
sounds), AI (Gemini key stored only in this browser, test-key model list +
preferred model, usage today), Offline and app (Install, offline copies
status + clear), Your data (favorites/recent counts + clears, clear
everything, What's stored). Accent/font/radius are now CSS vars site-wide
(hardcoded `#3a95f5` removed); AiSmartTools reads the saved key + preferred
model and counts usage. Recent-count bug fixed in three steps (unique
`*-settings` IDs, recents denylist, sidebar repaint on clears).

## Muse fixes — 2026-12-09 (batch 33: the 36 UNPROVEN tools)

Thirty-third batch — see [`muse changes/33rd-changes.md`](muse%20changes/33rd-changes.md).
Headlines: **all 36 UNPROVEN tools live-verified 36/36** (deployments
`0ee0284e` → `55ad551f` → `9908665a` → `22624c03` → `ca623e44`): image/viewer
formats, archives, data/dev formats, hardware/recorders and audio/voice.
The last five closed 2026-12-09: text-to-speech + pdf-to-audio (honest
no-voices messages), audio-to-pdf (real waveform/metadata PDF, attachment
proven by byte inspection), mic-test + webcam-test (honest permission
messages after the root-cause fix — `status`/`setStatus` were never
declared, an unbound identifier the build never catches). Also fixed:
pdf-lib 1.17.1 drops EmbeddedFiles when saving with `useObjectStreams:
true`; `audioToPdf` now saves `false`. Fix-list recount: DONE 410 · FIXED
18 · UNPROVEN 0 · OPEN 0 of 428 (425 live tools + 3 MERGED aliases).

## Muse fixes — 2026-12-09 (batch 34b)

Thirty-fifth batch — see [`muse changes/35th-changes.md`](muse%20changes/35th-changes.md).
Headlines: **the 10 BROKEN Toffeekit tools fixed, live-verified 10/10** on deployment
`22624c03`: real barcode encoder (EAN-13/UPC-A/EAN-8/Code 128/Code 39/ITF-14)
with quiet-zone slider; html-to-pdf Exact-look mode that keeps CSS; video
converter with real on-device ffmpeg MP4/WebM/MOV/AVI (ffmpeg package now
served same-origin from `/ffmpeg/` — the jsDelivr cross-origin worker block
is gone); Terser JavaScript minifier; circle-avatar profile-picture-maker;
Net Promoter Score calculator; duration time-calculator; countdown timer;
forward markup-calculator; quote-generator now routes to GST/Proforma
invoices. Also shipped: a real 404 page and a `/tools/<slug>` redirect route
(ends the site-wide soft-404), and a deploy-script fix for duplicate-content
upload keys. First verification run was 9 PASS / 2 FAIL; both fails were
fixed in code and re-verified 2/2, with the MP4 checked independently by
magic bytes.

## Muse fixes — 2026-12-08 (batch 34)

Thirty-fourth batch — see [`muse changes/34th-changes.md`](muse%20changes/34th-changes.md).
Headlines: **Toffeekit-style design rebuild, live-verified 10/10** on deployment
`6d0a0c25`: dark Classic default (#1b1b1e / #161618 / #3a95f5), fixed 56px top
bar (logo, sidebar toggle, breadcrumb, search, favorites, theme), 260px
sidebar (collapses to a 64px icon rail), rebuilt home (hero + 6-slot ad rail,
Just added, Start from a task, Most used, Browse by shelf with top tools,
Private by design), new `/tools/` index page, shared ToolCard everywhere, and
empty ad-slot placeholders (no third-party ads). First production check showed
the old homepage because the service worker precaches `/` — the fresh
deployment URL proved the new design; returning visitors update on next visit.
Two cosmetic fixes (card-label wrap, theme sun/moon icon) are in code and ship
with the next deploy. Next: batch 34b, the 10 BROKEN tools.

---

## Muse fixes — 2026-12-07 (batch 32)

Thirty-second batch — see [`muse changes/32nd-changes.md`](muse%20changes/32nd-changes.md).
Headlines: **Final re-test sweep — all 68 FIXED tools resolved**: 43 re-tested
PASS as-is on production (batches 27/7/8/28); 24 fixed in code + live re-tested
PASS on deployment `6d44b8c6` — 13 image tools (blur/sharpen/posterize/threshold/
colorize/duotone/color-blindness sliders, social-image-maker + resizer presets,
laptop-mockup real laptop frame, remove-metadata format, image-viewer Download,
sprite-sheet grid) and 11 DEV tools (json-escape, mock-csv, zip-tool, emoji-picker,
batch-rename, csv-studio, decrypt-file, file-compare, folder-inspector,
ipv6-calculator, unicode-inspector); http-client PASS with CORS limitation
(works for CORS-enabled endpoints; example.com refused by browser CORS policy,
not a tool bug). Fixes confirmed live on production (deployment `b8d60af8`,
chunk inspection).
Fix-list Totals: DONE 371 · FIXED 18 · UNPROVEN 36 · OPEN 0 (of 425).

---

## Muse fixes — 2026-12-06 (batch 29)

Twenty-ninth batch — see [`muse changes/29th-changes.md`](muse%20changes/29th-changes.md).
Headlines: the MISC leftovers, 42 items, live-verified 30/30. Nine
ExtraWasmSeoTools (KaTeX math, Mermaid diagrams, git-diff viewer, OG/SERP
preview, markdown slide deck, EXIF-GPS inspector, password entropy,
base58 codec, ICS calendar generator); nine SocialCreatorCalcTools
(chapters, title scorer, thread maker, bio formatter, tweet-card maker,
solar-panel ROI, EV-vs-petrol, concrete/paint/tiles, sleep cycles); eight
TrendsGlobalTools (Canada 2026 income tax, Korea 4-major insurance, GSTIN
validator with real mod-36 check, SIREN/TVA/NIR, wareki↔seireki, LLM token
cost, codice fiscale, boleto reader/generator); citation + plagiarism
honesty; five business docs with the GST split (credit note, expense
report, proforma invoice, purchase order, packing slip); collab-whiteboard
share link; CPS click-speed test; seven image-tool sliders/branches;
mesh-gradient. Two systemic fixes: TrendsGlobalTools had no React import
(37 hook calls, blank workspace); the boleto due-date factor uses the
FEBRABAN reset base 2025-02-22, restarting at 1000 — factor 1677 for
2026-12-31 (the first fix used the wrong 2022-02-22 base, factor 1773).
Deployments `1fc49c59` → `12d5a03d` → `aceb44ea` → `edcb8c06` (live).
Fix-list Totals: DONE 291 · FIXED 86 · UNPROVEN 36 · OPEN 12 (of 425).

---

## Muse fixes — 2026-12-06 (batch 28)

Twenty-eighth batch — see [`muse changes/28th-changes.md`](muse%20changes/28th-changes.md).
Headlines: the PDF batch, 25 fix-list items, live-verified 19/19.
Inspector panel (version, metadata, per-page dimensions, words, fonts,
attachments, colour space, outline), delete-blank-pages, odd/even split,
booklet imposition, PDF to TIFF, vector unlock, redact-all, fill-PDF-form,
chat-with-PDF (local mode), PDF to PDF/A (XMP + sRGB OutputIntent, honest
unembedded-font note), split-by-bookmarks, compress-to-50kb (honest floor).
Four first-run FAILs fixed: pdf-to-webp and pdf-restrict were aliased to
other tools (both alias maps) and are now real pages; handwriting OCR
tesseract core path corrected to the package root (@5.1.0); extract-images
fixed in three rounds — the throw, the silent zero, then the real root
cause: in a browser pdf.js decodes images to an ImageBitmap, not `.data`
— 47 unique images extracted from the 34-page Polymers deck. Deployments
`a24e94dc` → `ae467e25` → `12d5a03d` → `aceb44ea` (live).

---

## Muse fixes — 2026-12-06 (batch 27)

Twenty-seventh batch — see [`muse changes/27th-changes.md`](muse%20changes/27th-changes.md).
Headlines: the IMG batch, 45 image tools on a real pixel engine
(`imageEngine.ts`, 36/36 node-verified — 21 pixel ops, filter presets,
effects, own GIF LZW encoder/decoder, EXIF parser, ICO encoder) plus a
new `JellykitImageSpecial.tsx` (VideoToGif, BackgroundGenerator,
WebcamPhoto, TextFavicon) and studio branches for crop, split, pixelate,
redact, QR scan, ICO, sprite/contact sheets, mockup frames, social maker
and green-screen. Live-verified 13/14; the one FAIL (image-filters
aliased to image-effects) was fixed the same evening and re-verified PASS
in the batch-28 run. Deployment `ed30f10e` (live).

---

## Muse fixes — 2026-12-06 (batch 26)

Twenty-sixth batch — see [`muse changes/26th-changes.md`](muse%20changes/26th-changes.md).
Headlines: the Discord Timestamp Generator is rebuilt in a new
`src/tools/DiscordTimestamp.tsx` — all 9 formats in Discord doc order
with a live ticking R preview, IANA timezone select that preserves the
instant (DST-safe, gap warning, alias normalisation), seconds input,
direct Unix input (10/13-digit auto-detect), natural-language parsing,
combo copy + share links, dark chat-bubble preview with a 6-city strip,
message composer with templates, reverse decode (Unix / &lt;t:…&gt; /
Snowflake), presets, recent history, 12h/24h + MM/DD toggles, FAQ, and
Bulk / Event schedule / Webhook embed tabs. Live-verified: 7/8 PASS
first run; the timezone step failed (zone change moved the instant
+10.5h) and was fixed — re-verification all three steps PASS.
Deployment `1d546a36` (live). Fix-list Totals unchanged: DONE 214 ·
FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 25)

Twenty-fifth batch — see [`muse changes/25th-changes.md`](muse%20changes/25th-changes.md).
Headlines: all six GTA 6 tools rebuilt in a new `src/tools/GtaTools.tsx`
— the countdown is now a launch hub ("OUT — released X days ago" +
live time-since counter, region picker, unlock table, timeline), the
tracker uses the real 35 requirements with numeric counters and a
weighted overall %, the PC checker has 48 GPUs + 25 CPUs with a
min(GPU, CPU) bottleneck model, the heist calculator has sourced Cartel
+ community-estimate chapter presets with NPC tiers and per-player
splits, the character generator has 12 archetypes + backstory engines,
and the map planner shows the real Leonida map (4×4 tile mosaic) with
7,761 built-in locations. Live-verified: 5/6 PASS first run; the map
visual failed (single tile was pure ocean) and was fixed by mapping
the real 4×4 grid — re-verification all three fixes PASS.
Deployment `3790b964` (live). Fix-list Totals unchanged: DONE 214 ·
FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 24)

Twenty-fourth batch — see [`muse changes/24th-changes.md`](muse%20changes/24th-changes.md).
Headlines: the Schema JSON-LD generator is rebuilt to TechnicalSEO
parity — a new `src/tools/SchemaGenerator.tsx` with 13 per-type forms
(Article headline 110-char counter, Event ticket offers, JobPosting
salary gating, LocalBusiness 33-type picker + subtypes + opening hours +
departments, Organization contacts, Product identification props +
offers + reviews, Recipe nutrition, Video duration, WebSite search-target
preview), ~150-currency searchable picker, 11 social profiles → sameAs,
live syntax-highlighted JSON-LD, Rich Results Test with the code
pre-filled, Reset with confirm, Copy Script + Download JSON kept.
Live-verified: all five steps PASS 19:30–19:34 IST (headline counter,
event date gating, FAQ single-object → array rule, Copy Script).
Deployment `be5f332b` (live). Fix-list Totals unchanged: DONE 214 ·
FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 23)

Twenty-third batch, UI overhaul part 7 — see [`muse changes/23rd-changes.md`](muse%20changes/23rd-changes.md).
Headlines: the "Your file is ready" toast is now a compact bottom-right
card (green ✓, truncated filename on its own line, short blue "Download"
button, × dismiss) instead of the wide centred card that wrapped the
filename mid-word and covered the preview and Touch up button; plain
anchor downloads (wifi-qr, barcode, audio waveform) now show the toast
too (`announceDownload` exported and wired in); the in-page EXPORT
Download buttons in the image and audio tools now say just "Download"
with the filename on a separate truncated line. Live-verified:
image-resize + wifi-qr PASS 19:17–19:18 IST, button re-test PASS
19:22–19:23 IST. Deployments `9dff4cef` then `aa7cbc55` (live — the first
deploy command was cut off by a runtime restart after the build and was
re-run cleanly). **The UI overhaul is now complete** — home, editor,
shared shell, image/PDF/audio shells, VALUES panels, DownloadBar. Fix-list
Totals unchanged: DONE 214 · FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 22)

Twenty-second batch, UI overhaul part 6 — see [`muse changes/22nd-changes.md`](muse%20changes/22nd-changes.md).
Headlines: VALUES panels for the no-file tools (JellykitDesignCssTools main
return — left SETTINGS card with swatches + typed hex fields + sliders,
right VALUES card with one Copy button per CSS line + full-width Copy CSS +
live preview; JellykitImageStudio wifi-qr/vcard-qr/barcode/placeholder/
code-to-image — two-column shells with empty states). Live-verified:
color-tools PASS 4/4 19:11–19:12 IST (per-line Copy works, #ff0000 updates
rows + preview), wifi-qr PASS (QR renders in the RESULT card, PNG
downloads, 9 KB). Minor quirks noted: Copy CSS also flips to "Copied!"
when a row is copied; the generator Download PNG is white, not blue, and
shows no toast (plain anchor download) — both are DownloadBar-redesign
items. Deployment `5278ca60` (live). Fix-list Totals unchanged: DONE 214 ·
FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 21)

Twenty-first batch, UI overhaul part 5 — see [`muse changes/21st-changes.md`](muse%20changes/21st-changes.md).
Headlines: audio tools rebuilt into the backbencher two-column shell
(JellykitMediaTools — left SETTINGS panel + EXPORT with full-width Process
and a new visible Download button, right RESULT card with the audio player
+ Ready badge; waveform/spectrogram get a white result card + full-width
blue Download PNG; inspector gets a file bar + white metadata card).
Live-verified: audio-trimmer PASS 3/3 19:06–19:07 IST ("Exported 5.00s
(48000 Hz, 1 ch) → 468.8 KB WAV.", download confirmed), audio-waveform
PASS (waveform rendered, PNG downloaded, 5,477 B). Note: the waveform PNG
is a plain anchor download so no "Your file is ready" toast appears —
unifying that is part of the DownloadBar redesign. Deployment `eaffc348`
(live). Fix-list Totals unchanged: DONE 214 · FIXED 54 · UNPROVEN 40 ·
OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 20)

Twentieth batch, UI overhaul part 4 — see [`muse changes/20th-changes.md`](muse%20changes/20th-changes.md).
Headlines: all five PDF components got the backbencher file-bar treatment
(white file bar with name/size + "✕ Change file" after upload, option
panels as white cards, Run row as a white strip — EssentialPdfTools,
ConvertToPdfTools, ConvertFromPdfTools, SecurityPrivacyTools, AiSmartTools).
The verification exposed a real bug: re-uploading the same file after
"Change file" did nothing — the shared DropZone reset the file input's value
via `e.currentTarget` inside a setTimeout, but React nulls currentTarget
after dispatch, so the reset silently failed and no change event fired;
fixed by capturing the input element first. Live-verified: compress-pdf
PASS 4/4 on re-test 19:00–19:01 IST ("Compressed 1.04 MB → 160.5 KB
(-85%).", download confirmed), pdf-to-png full PASS (200 DPI, 2.74 MB ZIP,
download confirmed). Deployments `b40bf850` → `fcc2e054` (live). Fix-list
Totals unchanged: DONE 214 · FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 19)

Nineteenth batch, UI overhaul part 3 — see [`muse changes/19th-changes.md`](muse%20changes/19th-changes.md).
Headlines: image tools rebuilt into the backbencher two-column shell
(left ~320px SETTINGS panel + EXPORT section with full-width Run/Download/
Copy image, right PREVIEW card on a checkerboard with an empty state —
JellykitImageStudio, all 153 image tools); `.checkerboard` CSS utility
added. The verification exposed a real pre-existing bug: image-resize (and
favicon/mockup/meme/stitch tools) called `processImageCanvas`,
`fileToImage` and `downloadBytes` without importing them — the build has no
type-check and Rollup ships unbound names as globals, so it went live
broken; fixed by adding the three imports, verified by zero bare references
in the built chunk. Live-verified: remove-background PASS 18:39–18:44 IST
(AI cutout 31.3% transparent, download confirmed), image-resize re-test
PASS 18:48–18:49 IST ("Done! 18.0 KB → 3.9 KB (400×600).", download
confirmed). Deployments `8463e191` → `0d20cf3f` (live). Fix-list Totals
unchanged: DONE 214 · FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 18)

Eighteenth batch, UI overhaul part 2 — see [`muse changes/18th-changes.md`](muse%20changes/18th-changes.md).
Headlines: shared tool-page shell restyled to the backbencher look — serif
tool titles with a coloured initial-letter icon square and a green-dot
"Runs on your device" pill (all 868 tools, one edit in `[slug].astro`),
dropzones rebuilt as white dashed cards with a blue icon in a light-blue
square (DropZone + SmartDropIsland), `.tool-card` changed from neo-brutalist
hard borders + offset shadows to white thin-border cards with a soft blue
hover shadow (site-wide), dead tactile CSS removed, "Related" renamed to
"KEEP GOING". Live-verified 2026-12-06 18:33–18:34 IST on merge-pdf,
image-resize and json-studio, all PASS, no breakage. Deployment `b91f7a0a`
(live). Fix-list Totals unchanged: DONE 214 · FIXED 54 · UNPROVEN 40 ·
OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 17)

Seventeenth batch, UI overhaul part 1 — see [`muse changes/17th-changes.md`](muse%20changes/17th-changes.md).
Headlines: PDF editor rebuilt to the backbencher look (file bar with size
+ Change file, sticky two-row toolbar with blue-pill active tool,
horizontal thumbnail strip above the canvas, centred canvas, right panel
card + one solid blue Apply button; old vertical rail gone); primary
buttons site-wide changed from black to solid blue `#2563eb` (including
both dropzone "Choose file" buttons and a new blue "Find a tool" button on
the hero search); home page rewritten as the best of utils.sbs +
backbencher (serif hero, black "Got a file?" band with SmartDrop, Most
used numbered cards, numbered category sections, FAQ accordion, CTA card).
Passport follow-ups: same-tab stale preview cleared (live-verified PASS),
new upload clears the old result at upload time, "(raw kps" debug text
removed from the status. Live-verified: editor 2026-12-06 18:09–18:10 IST
(edit + 1.0 MB download, text-extracted "COURSE NAME TEST"), home +
passport 18:23–18:25 IST, all PASS. Deployments `03dab094` → `649a0851` →
`450a8c24` → `ad001073` (live). Fix-list Totals unchanged: DONE 214 ·
FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 16)

Sixteenth batch, passport no-face fix — see [`muse changes/16th-changes.md`](muse%20changes/16th-changes.md).
Headlines: with no face in the photo the tool used to fake a passport
photo ("✓ Head height 70% · centred", head box + eye line + downloadable
600×600 of a yellow blob). Fixed: no face → plain "No face detected —
upload a clear front-facing photo.", no head box / eye line / head-height
claim / download; head box now hugs the detected face box; face detection
runs in every background mode; download + 4×6 sheet only when a face is
detected; compliance amber unless it starts with '✓'; ManualErase
checkerboard 12px → 6px. The first deployment (`1a416ed7`) hung at
"framing your photo…" — five debug builds narrowed it to the row-profiling
loop after a successful pixel read, but the real cause was a missing state
declaration: the fix used `passportHasFace` without declaring it, the
build has no type-check so it shipped, and the first render after Run
threw a ReferenceError inside Preact's render and froze everything. One
line fixed it (`const [passportHasFace, setPassportHasFace] =
useState(false)`). All debug code stripped; clean build exit 0 (969
pages), deployed `680c6dea`, live-verified PASS 3/3 on the live site
(person2 completes with eye line + head-hugging box + 52 KB download;
photo.jpg + phone screenshot show plain "No face detected" with nothing
faked). Fix-list Totals unchanged: DONE 214 · FIXED 54 · UNPROVEN 40 ·
OPEN 117 (of 425) — passport was already counted in DONE.

---

## Muse fixes — 2026-12-06 (batch 15)

Fifteenth batch, dead-code deletion (sign-pdf first, then the whole site)
— see [`muse changes/15th-changes.md`](muse%20changes/15th-changes.md).
Headlines: export scan of all 417 names across `src/` + `scripts/` found
87 unreferenced elsewhere, but 76 are used inside their own file (live
helpers/types — kept). 7 verified-dead items deleted: the three old
main-thread model warmups (`warmupFastModel` / `warmupPersonModel` /
`warmupGeneralModel`, replaced by the worker), the `U2NETP_SHA256` constant,
`shortenHex`, an unused `useRef` import, and the `lucide-react` dependency
(zero imports). Kept on purpose: `decodeGif`/`encodeIco`/`parseExif` (IMG
batch engines, wiring pending), `getStaticPaths` (Astro builds every page
through it), CaptionOverlay (final-sweep wiring pending), `jsPDF` (dynamic
import in Graph Studio). Sign-pdf itself has no dead code. Built exit 0
(969 pages), deployed `7d9d8f7e`, live-verified PASS 3/3 (home loads;
sign-pdf visual stamp → 183 KB download; remove-background loads, no
console errors). Also set up the 15-minute watchdog cron
`zeropdf-watchdog-15m` (heartbeat file; resumes the top pending todo from
GitHub if work has stopped 20+ minutes). Fix-list Totals unchanged: DONE
214 · FIXED 54 · UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 14)

Fourteenth batch, PDF live previews + sign-pdf drag + passport eye line —
see [`muse changes/14th-changes.md`](muse%20changes/14th-changes.md).
Headlines: every PDF tool now shows a live interactive preview below the
upload (`PdfPreview` on pdf.js thumbnails, wired into Essential,
ConvertFromPdf, SecurityPrivacy, AiSmart, ConvertToPdf, EditAnnotate);
sign-pdf lets you drag the signature on a live canvas preview (drag writes
X/Y, presets + inputs move the box). Passport eye line root cause found
after 6 live tests: the photo's width/height were read AFTER the photo was
closed (0×0), so real keypoints were multiplied by 0 — fixed, and the
re-test on `043842b6` PASSED (eyes 404, 498, dots on pupils, line through
the eyes). Multi-photo pass: person2 PASS; photo.jpg + a phone photo
exposed the no-face bug (tool fakes framing when no face is detected —
fix owed). Sign-pdf re-verified on the ORIGINAL eMudhra file: "2
cryptographic signature(s), integrity intact", both ByteRange digests
verified offline by hand. Fix-list Totals now: DONE 214 · FIXED 54 ·
UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 13)

Thirteenth batch, incremental PDF signing — see
[`muse changes/13th-changes.md`](muse%20changes/13th-changes.md). Headlines:
signing an already-signed PDF no longer destroys the earlier signatures —
the new signature is appended incrementally (ByteRange + xref `/Prev`,
same as Adobe), including files whose AcroForm is a direct dict inside the
catalog (the eMudhra original — it becomes a new object and the catalog gets
a new version pointing at it). One persistent self-signed certificate per
browser (localStorage), so trusting it once in Adobe makes every later file
tick green; a new "Why does Adobe show '?'" box explains the trust model and
offers a **Download my signing certificate (.cer)** button. Live-verified
PASS 7/7 on the user's eMudhra-signed Preview PDF (status "Signed
incrementally… the 1 earlier signature(s) still verify", panel "2
cryptographic signature(s), integrity intact", eMudhra ✅ and Satwik ✅)
and the downloaded file verified offline by independent digest check
(eMudhra ByteRangeEnd=210379/411445 digestMatch=true, Satwik
411445/411445 digestMatch=true). Fix-list Totals unchanged: DONE 213 ·
FIXED 55 · UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-06 (batch 12)

Twelfth batch, editor full width + duplicate-tool merges — see
[`muse changes/12th-changes.md`](muse%20changes/12th-changes.md). Headlines:
the PDF editor now uses the full browser width (the `max-w-5xl` wrapper is
conditional — only the edit module goes full width; canvas
`max-h-[480px]` → `calc(100vh-260px)`, base scale 1.35 → 1.5), live-verified
PASS 5/5 (shell ~97% of a 1920px viewport, page ~1,150px at 100% zoom).
Full duplicate audit of all 872 tools (script
`~/workspace/zeropdfs-audit/dedupe-audit.py`): no slug collisions, 4 true
duplicates merged — yaml-json → yaml-to-json, gif-maker-media → gif-maker,
image-filters → image-effects, utm-cleaner → url-cleaner — old URLs still
render the canonical tool (live-verified 200 with the canonical title).
**868 tools** now. file-hash fixed (was missing SHA-512 + SHA-1; all four
hashes now live-verified). Fix-list Totals now: DONE 213 · FIXED 55 ·
UNPROVEN 40 · OPEN 117 (of 425).

---

## Muse fixes — 2026-12-05 (batch 11)

Eleventh batch, the editor made Sejda-style — see
[`muse changes/11th-changes.md`](muse%20changes/11th-changes.md). Headlines:
the editor UI rebuilt the Sejda way (top bar with file name, Undo/Redo,
zoom and Apply changes; page thumbnails rail; icon + label tool rail grouped
EDIT / DRAW / INSERT / ERASE; hint bar; right properties panel with a
"How to use" guide, so no prompt is needed; footer page navigation) and
**drag any text line to move it** — a real move in the file (glyphs removed
at the original box, redrawn at the new spot, offline bbox-proven on the
user's chemistry PDF: the line moved 123pt right, 202pt down, old spot
empty), with a vacated-spot patch so the preview shows no ghost copy.
Live-verified PASS 8/8 plus ghost re-test PASS. Sign-PDF re-verified fresh
the same night on the live site: the Prantik PDF signs and shows the green
"Signed — verified automatically" tick, and the eMudhra-signed Preview PDF
shows "1 Cryptographic Digital Signature(s) Found, hash intact" in the
checker. Fix-list Totals unchanged: DONE 213 · FIXED 55 · UNPROVEN 40 ·
OPEN 120 (of 428).

---

## Muse fixes — 2026-12-05 (batch 10)

Tenth batch, the whole PDF-editor arc — see
[`muse changes/10th-changes.md`](muse%20changes/10th-changes.md). Headlines:
59 duplicate listings removed (931 → 872 tools, old URLs still render the
canonical tool); the editor rebuilt around true line removal from the content
stream (`src/lib/pdfTextEdit.ts`) with per-change Revert, Find & Replace and
an honest "truly removed" status; sign-PDF bugs fixed (auto-verify tick,
stale-signature detection, already-signed warning, amber checker heading);
Sejda-parity expansion (zoom, page ops, 20 tools, links/forms/images); link
crash + style-only-edit fixes; mobile optimisation; and Sejda-style in-place
text editing — click a line and type right on the page, on an opaque patch
sampled from the background, at the right display size, with bold
auto-detected by ink density — all live-verified PASS on the user's own
chemistry PDF (old line 0×, new text 1× in the file; replacement drawn with
Helvetica-Bold at 21.9pt). Fix-list Totals now: DONE 213 · FIXED 55 ·
UNPROVEN 40 · OPEN 120 (of 428).

---

## Muse fixes — 2026-12-05 (batch 9)

Ninth batch, the Design (CSS & Color) + Text & Markdown families — 56 tools
(30 jk-design + 26 jk-text) — see
[`muse changes/9th-changes.md`](muse%20changes/9th-changes.md). Headlines:
two new shared engines (`src/lib/textEngine.ts`,
`src/lib/designEngine.ts`, own dependency-free code, node-verified 45/45)
behind fully rewritten DESIGN and TEXT components; all 56 tools live-verified
PASS. Student Graph Studio built (TOP TO-DO #5, own SVG engine, PDF export
4.1 MB → 52 KB). Fast AI background cutout added (u2netp 4.4 MB model, now the
default; mask bug fixed, live-verified 41.3% transparent). Fix-list Totals
now: DONE 211 · FIXED 55 · UNPROVEN 40 · OPEN 122 (of 428).

## Muse fixes — 2026-12-05 (batch 8)

Eighth batch, the Calculators & Time family — 39 tools (28 jk-calc + 11
jk-hcalc) plus 1 new tool, `scientific-calculator-pro` — see
[`muse changes/8th-changes.md`](muse%20changes/8th-changes.md). Headlines:
a new shared engine (`src/lib/calcEngine.ts`) and a new `NumField` input
component that fixes the two silent input bugs behind the whole family —
negative numbers could not be typed (`-5` became `5`) and an empty field
silently counted as 0 (GPA 4.0+3.0 came out 2.33 instead of 3.50). Now:
real scientific calculators with keypad + expression + DEG/RAD + factorial,
number/amount-to-words, roman numerals both ways, fractions, durations,
timezone conversion, add-days, relative-time, timestamp both ways, real unit
converters, calorie/BMR with selectors, log-base, percentile + quartiles,
weighted mean, savings-goal with real compound interest (84 months, not
100), annualized ROI, GPA/CGPA with empty rows ignored, pregnancy and
ovulation dates, Ohm's law solve-for, debt payoff avalanche/snowball, GST
add AND remove, live currency rates with manual fallback, military time both
ways, and an on-page amortization table. 39 tools live-verified PASS
(deployment `488804d8`), including two cases where the tool caught errors
in the test brief itself (LCM(12,18,24) = 72, not 24; Dec 15 2026 is a
Tuesday). Fix-list Totals now: DONE 155 · FIXED 55 · UNPROVEN 40 · OPEN 178.

---

## Muse fixes — 2026-12-05 (batch 7)

Seventh batch, the Developer & Data family — 97 tools (79 DEV + 23
Handoff-DEV minus 5 UNPROVEN) — see
[`muse changes/7th-changes.md`](muse%20changes/7th-changes.md). Headlines:
a new shared engine (`src/lib/devEngine2.ts` + the 2048-word BIP39 list) now
powers real CSV/SQL, base32/binary/ascii/octal/unicode, IP/subnet/CIDR/IPv6,
semver, JSONPath/schema/SQL, XML, curl-to-code, cron plain-English + next
runs, TOTP, TOML, FIGlet, phone parsing, ROT, ULID, BIP39 and more; real
AES-256-GCM crypto (PBKDF2 100k) in encrypt/decrypt text and file, real
`$2b$` bcrypt, real Parquet write/read via parquet-wasm + Apache Arrow, and a
working DuckDB SQL playground. 75 tools live-verified PASS (deployments
`eaf66aaa` → `39464b12` → `7630fd66`), including three fix-up rounds: the
csv-sort-filter column bug, the cron plain-English sentence, a DropZone
stale-passphrase bug caught by decrypting the real artifact offline, and
three hdev tools that failed only because old if/else branches shadowed the
new ones. 32 more tools have code done and await a live re-test.

---

## Muse fixes — 2026-12-05 (batch 6)

Sixth batch, the QR generator rebuild (TOP TO-DO #2) — see
[`muse changes/6th-changes.md`](muse%20changes/6th-changes.md). Headlines:
the old one-textbox page is now a top-level QR generator on `qr-code-styling`
— 8 content types (Link/Text/Wi-Fi/Email/Phone/SMS/Contact/Location), error
correction levels, dot + corner styles, colours + gradients, quiet zone and
size controls, logo upload with automatic error-correction bump to H, frame
templates, live version/modules readout and a scan-safety check (decodes back
to the exact content, contrast, quiet zone). SVG + PNG downloads. Live-verified
PASS 5/5 on deployment `5dc6725a`.

---

## Muse fixes — 2026-12-05 (batch 5)

Fifth batch, the global loading animation (TOP TO-DO #1) — see
[`muse changes/5th-changes.md`](muse%20changes/5th-changes.md). Headlines:
one shared `LoadingState` component (shimmer skeleton in 5 variants, live
status line, progress bar, 150 ms fade-in, reduced-motion aware) plus a
`useBusyJob` hook that guarantees the loading UI shows for at least 600 ms,
wired into all 12 async tool families (20 run sites). Live-verified on
OCR PDF, Merge PDF and Audio Spectrogram — the spectrogram's 300 ms FFT
needed the yield + minimum-display fixes before its loading state was
visible at all.

## Muse fixes — 2026-12-05 (batch 4)

Fourth batch, the whole Audio & Video + Convert-to-PDF set — see
[`muse changes/4th-changes.md`](muse%20changes/4th-changes.md). Headlines:
every one of the 32 audio/video tools now passes live testing — real MP3
exports instead of WAV, a pitch shifter that keeps the length, a true
44100 Hz inspector, pitch-preserving tempo, and GIF-to-MP4 as a real MP4.
Video Compress was the hard one (five live re-tests): it used to export a
file 3.8× larger than the input; it now produces a real MP4 39% smaller,
verified with ffprobe. Convert-to-PDF: TIFF decodes, animated GIFs become
multi-page PDFs, and Word/PowerPoint exports now embed their images.

## Muse fixes — 2026-12-05 (batch 3)

Third batch, from live testing and the user's own phone — see
[`muse changes/3rd-changes.md`](muse%20changes/3rd-changes.md). Headlines:
the AI person cutout was shipping its mask **inverted** (person transparent,
background kept) — fixed with a centre-vote that works whatever values the
model emits; the Download button bar was a one-letter-wide vertical strip
on phones (an invalid `calc()` width) — fixed; images that would not decode
(HEIC, JPEG XL, mislabelled files) now get a real diagnosis and HEIC
photos convert on the fly; OCR now skips pages that already have text
(the biggest real speed win); a second AI cutout for any object (ISNet,
the model other removal sites use); and the PDF editor loads its first
page the moment a file arrives.

## Muse fixes — 2026-12-05 (batch 2)

Second batch, from the user's own live testing of batch 1 — see
[`muse changes/2nd-changes.md`](muse%20changes/2nd-changes.md). Headlines:
real AI person cutout for Remove Background (MediaPipe selfie segmentation,
works on busy photo backgrounds where colour removal fails), PDF OCR
optimised (3× HD render, PSM 6 layout, Otsu binarise option, per-page
confidence, and a true searchable PDF — original page images with an
invisible text layer), and the two dead slugs now served as real pages
(Cloudflare `_redirects` alone did not take effect on the live site).

## Muse fixes — 2026-12-05 (batch 1)

Muse fixed every problem found in the 2026-12-04 audit, in this repo, in
one batch — see [`muse changes/1st-changes.md`](muse%20changes/1st-changes.md)
for the full list. Headlines: a real Download button on every file tool
(the old auto-download fired from async code and was dropped by browsers),
the PDF editor rebuilt (edits kept across pages, Apply returns a file,
add-text on image pages, toolbar, search-and-redact), case/unit/YAML/JWT
converters actually working, PDF-to-Word keeping page images, background
removal that auto-detects the background colour, dead slugs redirected,
search synonyms, real descriptions for the 45 stub pages, and a loading
skeleton. Each later batch gets its own file in `muse changes/`. The full
live audit of all 929 tools — every verdict, every failure, and the fix list —
lives in [`muse changes/your-audit.md`](muse%20changes/your-audit.md) and is
updated as the fixes land.
(`2nd-changes.md`, …).

---

## Key Highlights

- **100% Local & Private:** Files never leave the user's device. Zero backend servers, zero file uploads, zero watermarks.
- **868 Tools / 969 Static Pages:** Covers PDF editing & security, Photo Studio (PhotoBaer-inspired dark workspace), Audio/Video processing, Image conversion, Developer/Data utilities, Global & Brazil (`pt-BR`) calculators, and 18 localized SEO hubs with `hreflang` + JSON-LD structured data.
- **Real Cryptographic PDF Signing & Verification:**
  - `/sign-pdf/` embeds ISO 32000-1 `/adbe.pkcs7.detached` PKCS#7/CMS digital signatures (auto-generated RSA-2048 X.509 certificate or custom `.p12`/`.pfx` upload) alongside visual drawn/typed/photo stamps.
  - `/pdf-signature-checker/` parses PKCS#7 ASN.1 certificates, verifies `/ByteRange` whole-file coverage, and validates SHA-256/SHA-384/SHA-512/SHA-1 tamper integrity.
  - `/encrypt-pdf/` & `/pdf-protect/` output standard password-encrypted PDFs (`/Encrypt` dictionary) compatible with Chrome, Adobe Acrobat, Preview, and `/unlock-pdf/`.
- **Hybrid GPU + Lazy WASM + Native C++ Architecture:** Zero `.wasm` binaries bundled in `dist/` (stays COEP-free and well under Cloudflare Pages' 25 MiB per-file cap).
- **Zero-Overhead Build Hardening:** Terser production minification (`module: true`, `sourcemap: false`), automated `.map`-leak guard, and zero-runtime-cost Honey SourceMap decoys on core engine chunks.

---

## Architecture Overview

```text
Browser (100% Local Execution)
├── Static HTML & SEO Shell (Astro 4 SSG — 964 pre-rendered HTML pages)
│   └── Zero client JS until an interactive Preact island hydrates
├── Interactive Tool Islands (Preact compat, code-split per category)
│   ├── Native Browser C++ APIs (Fastest Path)
│   │   ├── WebCrypto (AES-NI hardware encryption & SHA-256/SHA-1)
│   │   ├── CompressionStream (native GZIP/Deflate)
│   │   ├── WebAudio Nodes & MediaRecorder (EQ, audio synth, video re-encode)
│   │   └── Canvas2D single-pass toBlob() + ObjectURL
│   ├── Hardware GPU Acceleration (src/lib/gpuEngine.ts)
│   │   ├── WebGL2 Fragment Shader (Camera Raw photo filters — works on Safari/iOS)
│   │   ├── WebGL2 Hardware Z-Buffer Renderer (3D STL/STEP CAD meshes)
│   │   └── WebGPU AI Inference (@huggingface/transformers v4 Whisper + WASM fallback)
│   └── COEP-Free Lazy CDN WASM (src/lib/lazyWasm.ts — loaded only on click)
│       ├── Single-threaded @ffmpeg/ffmpeg + @ffmpeg/core (instant -c copy trim & MP3)
│       └── 7z-wasm (real .rar / .7z / .tar / .xz extraction)
└── Static Edge Delivery (Cloudflare Pages Free Tier)
    ├── dist/_headers (HSTS, CSP with 'wasm-unsafe-eval' & worker-src)
    ├── dist/robots.txt (Googlebot/Bingbot allowed; AI training crawlers disallowed)
    └── dist/sitemap.xml & dist/llms.txt
```

### Engine Routing & Performance Decisions

| Domain | Engine Used | Why |
| :--- | :--- | :--- |
| **Photo Studio** (`/photo-editor/`, `/photobaer-studio/`) | WebGL2 Fragment Shader (`gpuEngine.ts`) + Canvas2D fallback | Canvas2D `ctx.filter` is disabled by default on Safari/iOS; WebGL2 runs <2 ms/frame. |
| **3D STL/STEP Viewers** (`/stl-viewer/`, `/step-viewer/`) | WebGL2 Z-Buffer + Directional Shading (`gpuEngine.ts`) | Hardware depth buffering & shading for 10k–500k+ vertex meshes. |
| **Speech-to-Text** (`/transcribe-audio/`, `/subtitle-generator/`) | WebGPU (`@huggingface/transformers@4`) + WASM fallback | Checks `adapter.features.has('shader-f16')`, locks `encoder_model: 'fp32'` to avoid WebGPU `q8` regression. |
| **Lossless Video Trim & MP3** (`/video-trim/`, `/mp4-to-mp3/`) | Lazy single-threaded FFmpeg WASM (`lazyWasm.ts`) | Lossless `-c copy` cuts & `libmp3lame` MP3 extraction without COEP; full re-encodes stay on hardware `MediaRecorder`. |
| **RAR / 7Z Extraction** (`/rar-extractor/`, `/7z-extractor/`) | Lazy `7z-wasm@1.2.0` (`lazyWasm.ts`) | COEP-free 1.58 MB archive extractor repacking files into ZIP. |
| **PDF Core & Crypto** (`pdfEngine.ts`, `pdfCryptoSign.ts`) | `pdf-lib` + bundled `pdfjs-dist` worker + `node-forge` + `@pdfsmaller/pdf-encrypt-lite` | MIT/Apache-2.0 stack (avoids AGPL copyleft); real PKCS#7 detached signatures & standard PDF encryption. |

---

## Project Structure

```text
.
├── astro.config.mjs              # Astro 4 SSG, Preact compat, Terser production minification
├── package.json                  # Dependencies & build/test scripts
├── tailwind.config.mjs           # Tailwind CSS configuration
├── wrangler.toml                 # Cloudflare Pages config
├── public/                       # Static assets & generated SEO artifacts (sitemap, robots, _headers)
├── scripts/
│   ├── gen-seo-assets.mjs        # Generates search-index.json, sitemap.xml, robots.txt, llms.txt, _headers, sw.js
│   ├── harden-dist.mjs           # Post-build .map leak guard + zero-cost Honey SourceMap decoys for 5 engines
│   ├── test-all-tools.mjs        # 12,111 static HTML, canonical, JSON-LD, SEO & zero-jargon assertions
│   └── test-real-e2e.mjs         # Real binary E2E suite (OpenSSL CMS verify, PDF encrypt, WAV, Crypto, ZIP)
└── src/
    ├── components/
    │   ├── Layout.tsx            # Shared tool layout, DropZone, navigation
    │   ├── SearchIsland.tsx      # Instant client-side search across all 868 tools
    │   └── SmartDropIsland.tsx   # Auto-detect file drop router on homepage
    ├── data/
    │   └── tools.ts              # Master registry of all 872 tool definitions & categories
    ├── layouts/                  # Base Astro HTML layout & SEO metadata
    ├── lib/
    │   ├── pdfEngine.ts          # Merge, split, compress, rotate, n-up, watermark, redact, repair, pdf.js loader
    │   ├── pdfCryptoSign.ts      # ISO 32000-1 PKCS#7 digital signer, X.509 verifier, standard PDF encryptor
    │   ├── convertEngine.ts      # PDF ↔ DOCX / XLSX / CSV / PPTX / EPUB / HTML / Images
    │   ├── gpuEngine.ts          # WebGL2 Camera Raw shader & 3D mesh renderer
    │   ├── lazyWasm.ts           # COEP-free lazy CDN loaders for FFmpeg & 7z-wasm
    │   ├── imageEngine.ts        # Single-pass toBlob() + ObjectURL image processor
    │   ├── cryptoEngine.ts       # WebCrypto SHA-256/SHA-1, MD5, AES-GCM, JWT utilities
    │   ├── dataDevEngine.ts      # PCM WAV encoder, CSV/JSON/SQL/dev data helpers
    │   ├── slugAliases.ts        # Alias routing maps across tool modules
    │   ├── sanitize.ts           # Safe downloads, byte formatting, filename sanitization
    │   └── catMeta.ts            # Category metadata & labels
    ├── pages/
    │   ├── index.astro           # Homepage
    │   ├── [slug].astro          # Dynamic SSG route generating all 872 tool pages
    │   ├── [lang]/index.astro    # 18 multilingual SEO hub pages
    │   ├── category/[cat].astro  # Category directory pages
    │   └── *-alternative.astro   # Comparison landing pages
    └── tools/                    # Modular Preact tool islands (22 domain modules)
        ├── EssentialPdfTools.tsx
        ├── EditAnnotateTools.tsx
        ├── SecurityPrivacyTools.tsx
        ├── ConvertFromPdfTools.tsx
        ├── ConvertToPdfTools.tsx
        ├── PhotoBaerStudio.tsx
        ├── JellykitMediaTools.tsx
        ├── JellykitImageStudio.tsx
        ├── HandoffMediaViewerTools.tsx
        ├── TrendsGlobalTools.tsx
        └── ...
```

---

## Local Development & Testing

### Prerequisites
- **Node.js 18+** (Node 20/22 recommended)
- **OpenSSL** (optional, used by `scripts/test-real-e2e.mjs` for independent CMS detached signature verification)

### Install & Run Locally
```bash
npm install
npm run dev
```

### Production Build
```bash
# Optional: set custom domain before building
# export PUBLIC_SITE_URL=https://yourdomain.com
npm run build
```
The build pipeline runs three stages automatically:
1. `node scripts/gen-seo-assets.mjs` — regenerates `search-index.json`, `sitemap.xml`, `robots.txt`, `llms.txt`, `_headers`, and `sw.js`.
2. `astro build` — compiles all 964 static pages with Terser minification (`sourcemap: false`).
3. `node scripts/harden-dist.mjs` — verifies zero real `.map` leaks and attaches zero-cost Honey SourceMaps to the 5 core engine chunks.

### Automated Verification Suites
```bash
# 1. Static HTML, SEO, canonical, JSON-LD & zero-jargon audit (12,111 assertions)
node scripts/test-all-tools.mjs

# 2. Real binary end-to-end tests (PKCS#7 OpenSSL cms -verify, PDF encryption, WAV, Crypto, ZIP)
node scripts/test-real-e2e.mjs
```

---

## Deployment (Cloudflare Pages)

Deploy the `dist/` directory directly to **Cloudflare Pages** (Git integration or Direct Upload):
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Environment variable (when using a custom domain):** `PUBLIC_SITE_URL=https://yourdomain.com`

### Recommended Free-Tier Cloudflare Security Checklist (Custom Domain)
1. Attach your custom domain under **Workers & Pages → Custom domains** (Cloudflare Free DNS, no credit card required).
2. Add an account-level **HTTP 301 Bulk Redirect** from `*.pages.dev/*` to your custom domain so scrapers cannot bypass Zone WAF.
3. Enable **AI Labyrinth** and **AI Crawler Policies + Managed `robots.txt` (`Bot Preference Sync` ON)** with `Search: Allow` and `Training: Disallow`.
4. Add **WAF Custom Rule #1:** `(cf.client.bot)` → `Skip` all remaining custom rules so Googlebot/Bingbot crawl freely, and apply your free Rate Limiting Rule to `/_astro/*` with `and not cf.client.bot`.

## Batch 57 (2026-12-12) — canonical domain fixed

zeropdf.cv is the canonical domain everywhere again: sitemap (927 URLs), page canonicals and robots.txt all point at zeropdf.cv (they had regressed to zeropdfs.pages.dev). Production cd87feff, live-verified. Details: `muse changes/57th-changes.md`.

## Batch 58 (2026-12-12) — PDF quality: lossless unlock

Remove Password / Unlock PDF now decrypt losslessly with QPDF (WebAssembly): original quality, text layer and vectors kept exactly; restrictions-only files unlock without a password prompt. Flip PDF is structural, Repair has a lossless QPDF path, and every render-bound PDF tool renders at higher scale/quality. Production 8c747aed, live-verified. Details: `muse changes/58th-changes.md`.

## Batch 59 (2026-12-12) — Lossless by default, every tool

Every tool now outputs lossless unless you select a lossy format, quality or compression option: image tools default to PNG, JPG→PDF embeds your original JPEG untouched, JPG→JXL is lossless, generated page/slide images are PNG, video defaults to full bitrate, and selected lossy formats encode at maximum quality. Production e2ab59b4, live-verified. Details: `muse changes/59th-changes.md`.

## Batch 60 (2026-12-12) — PDF tools improvement I

Password-protected PDFs now work in merge/split/rotate/organize/compress and friends: restrictions-only files unlock automatically, protected files take the new password field, and a wrong password errors clearly instead of producing a broken file. Split PDF gained every-N-pages, custom-ranges and equal-parts modes; batch rotate and batch compress-to-target now process every file. Production 15601e4d, live-verified. Details: `muse changes/60th-changes.md`.

## Batch 61 (2026-12-12) — PDF tools improvement II

Merge queue: drag to reorder, remove files, page ranges follow their file. Crop: per-side margins and auto-trim white margins. Organize: duplicate page and insert blank page. Production 6e443a36, live-verified. Details: `muse changes/61st-changes.md`.

## Batch 62 (2026-12-12) — GTA Tools I: business calculators

9 new GTA Online tools: Nightclub, Bunker, MC Businesses, CEO, Agency, Arcade, Acid Lab and Hangar calculators plus a 12-business comparison — profit/hr, break-even, weekly/monthly income, buy-or-steal supplies, lobby bonus, your-numbers overrides. Site now 890 tools. Production 853ef940, live-verified. Details: `muse changes/62nd-changes.md`.

## Batch 63 (2026-12-12) — PDF password unblocker rebuilt on pdfstudio qpdf WASM

Remove Password / Unlock PDF probe the file first: restrictions-only PDFs auto-unblock with no password field; a real open password prompts; wrong password vs damaged file told apart. Encrypt PDF / PDF Restrict now AES-256 via qpdf. Production 2ed745fc, live-verified. Details: `muse changes/63rd-changes.md`.

## Batch 64 (2026-12-12) — Audit fixes: self-hosted qpdf, Tesseract 7, lossless compress

Password engine now served from our own domain (no CDN), OCR upgraded to Tesseract 7, PDF compress tries qpdf lossless structural compression first. Production c914ee9c, live-verified. Details: `muse changes/64th-changes.md`.

## Batch 65 (2026-12-12) — Automatic password removal on upload

Upload a PDF to Remove Password / Unlock PDF and removal is attempted automatically; only if that fails are you asked for the password. Production fea27272, live-verified. Details: `muse changes/65th-changes.md`.

## Batch 66 (2026-12-12) — pdf.js 6.5 upgrade

PDF rendering/text engine upgraded from pdf.js 3.11 (2023) to 6.5.438. Production f31b5e48, live-verified. Details: `muse changes/66th-changes.md`.

## Batch 67 (2026-12-12) — GTA Tools II: play calculators

5 new GTA Online tools: Heist Payout Calculator (all 10 heists, July 2026 payouts, secondary loot, crew cuts, weekly bonus, session planner), Race Calculator, Shark Card Calculator (cheapest card mix), AFK Grind Optimizer (all three safes), K/D Analyzer (browser-only session log). Site now 895 tools. Production 66cc6f0c, live-verified 5/5. Details: `muse changes/67th-changes.md`.

## Batch 68 (2026-12-12) — GTA Tools III: play trackers

5 new GTA Online tools: Achievement Tracker (53 goals, 11 categories), Daily Objectives Tracker and Weekly Content Tracker (same seeded rotation as the source), Level Tracker and Money Tracker (trend chart, target pace ETA). All browser-only storage with CSV/JSON export-import. Site now 900 tools. Production 8c5809f5, live-verified 5/5. Details: `muse changes/68th-changes.md`.

## Batch 69 (2026-12-12) — GTA Tools IV: play planners, crew, outfit, stat, K/D tracker

6 new GTA Online tools, completing the gtatools.net Play section: Crew Management Tool (10 roles, events, attendance/win rate), Heist Planner (11 heists incl. Kortz Center, cuts, preps, Discord plan), Mission Planner (8 money makers, most-efficient order + heist plan), Outfit Creator (60 items, 6 slots, 5 looks, wardrobe), Player Stat Tracker (lifetime K/D, money/hr, 14-day graph), K/D Tracker (ratio trend + target pace). All browser-only storage with export-import. Site now 906 tools. Production f0317633 (merged with perf(engines) Phase 2), live-verified 6/6. Details: `muse changes/69th-changes.md`.

## Batch 70 (2026-12-12) — GTA Tools V: FiveM build config/code generators

Watchdog resume (heartbeat stale 28 min; SignValid top item user-blocked). 6 new tools, 912 total, sitemap 958 URLs, 1934 pages: **fivem-server-cfg-generator** (QBCore/Qbox/ESX/VORP/Standalone bundles with exact resource lists, OneSync, masked cfxk_ key, game build 3889, oxmysql, admins by identifier, paste-import with outdated-line report), **fivem-config-generator** (roleplay/racing/deathmatch/freeroam/custom presets, split config pack or single file, vMenu menus + toggle key, .zip), **fivem-esx/qbcore/standalone-resource-generator** (Blank + NPC shop starters, ox_target/qb-target/[E], NUI, locales, oxmysql + install.sql, escrow ignore, computed dependencies, .zip), **fivem-hash-generator** (joaat/GetHashKey, case-sensitive joaat, FNV-1/1a, 814 known names reverse lookup, Lua/JSON/CSV/C# export). Data/defaults/logic extracted from the gtatools.net download chunks and reimplemented natively. Proof: joaat adder 0xB779A091 + weapon_pistol 0x1B06D571 offline, build exit 0, harden 0, bare-name 0, production bc7f7922, cloud live check 6/6. See `muse changes/70th-changes.md`. Next GTA batches: rest of FiveM build + items, roleplay, create, compare, maps (~231 tools).

## Batch 71 (2026-12-12) — ProseForge tools

Five ProseForge pages added with the vendored Rust/WASM engine: AI Humanizer, AI Pattern Checker, Document Similarity, Code Comment Humanizer, Citation Inserter. Production 4e53b1e9, live-verified. Details: `muse changes/71st-changes.md`.

## Batch 90 (2026-12-13) — Verified display copy for password-protected PDFs

Password-protected signed PDFs (e-Aadhaar/e-PAN/ITR-V) now get the verified display copy: decrypted losslessly in-browser via qpdf with the entered password, green stamp drawn on the original structure (never rasterised); missing/wrong password = clear error, no copy; unsigned files still get no tick. Production f980c2be, live-verified 5/5. Details: `muse changes/90th-changes.md`.

## Batch 91 (2026-12-13) — SignValid document signature guides

17 data-driven document guides (e-Aadhaar, e-PAN, ITR-V, Form 16, GST, Udyam, CoWIN, EPIC, eCourts, CRS birth/death, e-District, income, caste, domicile, ration card, marksheet) + `/guides/` index, each with issuer, recognition, password format, failure points and FAQs; sitemap auto-generated from the same data (951 URLs); signature checker links to the guides. Production c0f2c5d4, live-verified 4/4 + fix re-check. State/upload-size guides remain for the 100+ target. Details: `muse changes/91st-changes.md`.

## Batch 92 (2026-12-13) — SignValid upload-size guides

16 data-driven upload-size guides (20 KB–20 MB) under `/guides/upload/`, each covering where that cap appears, what fits, and why compressing/merging/unlocking a signed PDF voids its signature — with the verified-display-copy route instead; guides index gained the upload section; sitemap auto-generated from the same data (967 URLs). Production cfc7b6e9, live curl 4/4, cloud-browser live check 4/4 PASS. State e-District guides remain for the 100+ target (37 guide pages live). Details: `muse changes/92nd-changes.md`.

## Batch 93 (2026-12-13) — SignValid state e-District guides

36 data-driven state/UT guides (all 28 states + 8 union territories) under `/guides/state/`, each naming the portal brand certificates come from (MeeSeva, Aaple Sarkar, Digital Gujarat, Saral Haryana, Seva Sindhu, e-Sevai, RTPS, JharSeva, e-Mitra, e-District), the certificates commonly issued, a state-specific note, watch-outs and FAQs — no portal URLs, no per-state CA claimed; genuineness is the CCA chain plus unchanged bytes. Guides index gained the by-state section; sitemap auto-generated from the same data (1003 URLs). Production 613dca1c, live curl 4/4, cloud-browser live check 4/4 PASS. 73 guide pages live of the 100+ target. Details: `muse changes/93rd-changes.md`.

## Batch 94 (2026-12-13) — SignValid error-message guides

29 data-driven error-message guides under `/guides/error/` (viewer banners, expired/revoked/chain failures, signatures broken by compressing/merging/splitting/unlocking/editing/printing/WhatsApp, DigiLocker/e-Aadhaar/Form 16/GST cases), each with plain meaning, causes, fixes and FAQs — a viewer abstaining on the CCA India chain is not a broken signature, and revocation is reported as not checked. Guides index gained the error section; sitemap auto-generated from the same data (1032 URLs). Production 3390662f, live curl 4/4, cloud-browser live check 4/4 PASS. 102 guide pages live — the 100+ target is reached. Details: `muse changes/94th-changes.md`.

## Batch 95 (2026-12-13) — PDF unlock vs Jellykit

Head-to-head with the same files (RC4-40, AES-128, AES-256 R6, owner-only restrictions, owner-password, Unicode): both unlock everything losslessly; Jellykit is single-file only. Ours now batch-unlocks many PDFs at once — restrictions-only files auto-unlock with no password prompt, one entered password is tried on every waiting file, outputs download as a ZIP with per-file buttons — and shows scheme/security-revision/blocked permissions before password entry (parsed from the `/Encrypt` dictionary), page count and verified-unencrypted proof after, show/hide + Enter-to-run, e-Aadhaar/e-PAN/ITR-V password hints, and qpdf engine preload. Encrypt now truncates passwords to the 127-byte PDF standard (longer ones created files qpdf could not reopen). Production 0051adad, local CDP batch 3/3, cloud-browser live check PASS + fix re-check PASS. Details: `muse changes/95th-changes.md`.

## Batch 96 (2026-12-13) — Jellykit invoice-generator, all features

New dedicated `/invoice-generator/` tool (was an alias to the GST invoice): logo, 3 templates, accent colour, seller/client tax IDs, ship-to, multiple + tax-inclusive taxes with presets, per-line discount and tax, overall discount, shipping, amount paid + balance due, 150+ currencies, total in words (Indian/international), UPI/payment-link QR, signature upload or draw, Paid/Partial/Unpaid stamp, custom fields, autosave, saved invoices with next-number, reusable clients/items, JSON backup/restore, CSV export, PDF + print. 887 tools, sitemap 1033. Production 4f43db8c, live-verified 5/5. Details: `muse changes/96th-changes.md`.

## Batch 97 (2026-12-13) — Excel/CSV to PDF keeps formatting (Jellykit xlsx-to-pdf compare)

`excel-to-pdf` / `csv-to-pdf` rebuilt on an own .xlsx parser: number formats, dates, merged cells, colours, borders, column widths and pictures kept; sheet checkboxes, paper (A4/Letter/A3/Legal), orientation, fit-to-width or actual-size, margins, repeat header, gridlines and a live preview. CSV delimiter sniffing; old .xls as formatted text; charts not drawn (stated). Production 5c93c6b4, live-verified PASS. Details: `muse changes/97th-changes.md`.

## Batch 98 (2026-12-13) — PDF Bookmarks creator/editor

New `/pdf-bookmarks/` tool: reads the existing outline into an editable nested list (title/page/bold, reorder, indent/outdent, delete), paste-a-table-of-contents import, auto-detect chapters from page text, bookmark-list .txt export, remove-all. Writes a real ISO 32000 outline (UTF-16BE titles, open-on-load sidebar toggle) with page content untouched. Grayscale and split-down-the-middle were already covered as modes of existing tools, so they were not duplicated. 888 tools, sitemap 1034. Production c1700a0f, live-verified PASS (auto-detected 3 chapters, downloaded PDF outline re-read at pages 1/3/5). Details: `muse changes/98th-changes.md`.

## Batch 99 (2026-12-13) — File Hash additions

File Hash gained SHA-384, HMAC (SHA-256/384/512/1 with user key), Hex/Base64 output, uppercase toggle, expected-hash verify (hex or Base64), per-hash copy, and a text-input mode. Production f73ed515, live PASS. Deskew already existed (zp-viral) and rename is covered by batch-rename — neither duplicated. See `muse changes/99th-changes.md`.

## Batch 100 (2026-12-13) — PDF remove-metadata, fields-first

Edit PDF Metadata now lists every field first — Title, Author, Subject, Keywords, Creator, Producer, creation/modification dates, XMP stream and custom Info keys — with per-field Remove and Remove-all. Removed fields are deleted (including the XMP stream object), and pdf-lib no longer re-stamps Producer/Creator over them. Production 264ba56f, live PASS. PDF forms creator was already covered by the editor's Field tools, so it was not duplicated. See `muse changes/100th-changes.md`.

## Batch 101 (2026-12-13) — DevRel pack: 6 new tools

8-site competitor program, devrel.tools set: changelog-generator (Conventional Commits grouped, breaking changes first), readme-builder (toggle/reorder sections, badges, live Markdown), secret-scrubber (keys/tokens/passwords/emails/IPs/internal URLs masked on-device), cfp-helper (templates, CFP limits, Flesch readability, reviewer checks), meetup-agenda-builder (auto run-of-show times, Markdown + .ics), badge-generator (local shields-style SVG, no external request). Dedupe: ascii-banner, hashtag, raffle, OG cards and code-snippet already covered — not duplicated. 894 tools, sitemap 1040. Production 7c922611, live-verified PASS 6/6. See `muse changes/101st-changes.md`.

## Batch 102 (2026-12-13) — DevRel pack part 2: 6 new tools

conference-badge-maker (printable 85x55mm badges), terminal-mockup (dark/light SVG), code-diff-image (LCS diff, +/− counts, SVG), linkedin-carousel (1080x1350 slides), post-mockup (X/LinkedIn/Instagram limits), screenshot-annotator (box/arrow/redact, PNG). 900 tools, sitemap 1046. Production 1683be69, live-verified PASS 6/6. See `muse changes/102nd-changes.md`.

## Batch 103 (2026-12-13) — DevRel pack complete: stream-overlays + talk-timer

stream-overlays (OBS lower-third / starting-soon / be-right-back / ending screens, live countdown, 1920×1080 PNG + browser-source HTML export), talk-timer (sectioned speaker timer, amber/red colour warnings, pace drift, fullscreen). Captions already covered by subtitle-generator — not duplicated. 902 tools, sitemap 1048. Production 5cf32daf, live-verified PASS 4/4. See `muse changes/103rd-changes.md`.

## Batch 104 (2026-12-13) — DevyKit pack: 6 new tools + Business SEO fix

caesar-cipher (any shift + 25 decode candidates), cubic-bezier (easing editor, presets, motion preview), invisible-characters (50+ hidden chars, code-point table, cleaned export), remove-accents (NFD + specials map), word-frequency (ranked counts, stop words, CSV), screen-ppi (PPI/dot pitch/physical size, presets). Business & Collab tools no longer get the generic QR SEO article (new business-collab profile; meetup-agenda fixed). 908 tools, sitemap 1054. Production 1479b353, live-verified PASS. See `muse changes/104th-changes.md`.

## Batch 105 (2026-12-13) — DevyKit/OddSockIt pack: 6 new tools

prefix-suffix-lines (SQL/Markdown/HTML list presets), wrap-text (hard-wrap 20–120 chars, 72/80 presets, indent), remove-emojis (flags/skin tones/keycaps, space tidy), sum-numbers (total/average/min/max from pasted text), reverse-text (character/word/per-line, grapheme-aware, palindrome check), download-time (size + speed, Mbps/MBps, comparison table). utm-cleaner caught as duplicate of url-cleaner before deploy, not duplicated. 914 tools, sitemap 1060. Production 9db0f99e, live-verified PASS 6/6. See `muse changes/105th-changes.md`.

## Batch 106 (2026-12-13) — school4geeks/utils.sbs pack: 6 new tools

fibonacci-calculator (exact BigInt terms to F(199), sum, golden-ratio check), crc32-generator (IEEE CRC-32 hex/decimal + verify field), day-of-year-calculator (ordinal day, ISO week, leap year), team-generator (balanced random teams, reproducible seed), lumpsum-calculator (maturity/gain/doubling time, year table), marks-percentage-calculator (weighted total, grade, division). Most competitor slug-misses were duplicates under other names, not rebuilt. 920 tools, sitemap 1066. Production 9be32b87, live-verified PASS 6/6. See `muse changes/106th-changes.md`.

## Batch 107 (2026-12-13) — brokefounder pack: 6 new tools

a-b-test-sample-size-calculator (visitors/variant + duration), a-b-test-significance-calculator (z-test, p-value, confidence interval), burn-rate-calculator (gross/net burn, runway, cash-out date), npv-and-irr-calculator (NPV, IRR, payback), tam-sam-som-calculator (bottom-up market sizing with bars), meeting-cost-calculator (loaded-salary cost per meeting/year). Churn/MRR/LTV already covered by saas-mrr-arr-churn-calculator, not rebuilt. 926 tools, sitemap 1072. Production 1361348e, live-verified PASS 6/6. See `muse changes/107th-changes.md`.

## Batch 108 (2026-12-14) — brokefounder pack part 2: 6 new tools

activation-rate-calculator (rate, target gap, cohort revenue), acv-and-tcv-calculator (seats/term/discount, year table), cac-payback-calculator (CAC + payback months of gross profit), csat-calculator (top-two-box score, average, 95% range), funnel-calculator (visitors to paying, stage bars, biggest leak), burn-multiple-calculator (net burn / net new ARR, Bessemer rating). 932 tools, sitemap 1078. Production 8496e91c, live-verified PASS 6/6 + fix re-check. See `muse changes/108th-changes.md`.

## Batch 109 (2026-12-14) — brokefounder pack part 3: 6 new tools

13-week-cash-flow (weekly forecast, buffer flags, one-offs), accounts-receivable-aging (CSV buckets, over-90 flag, chase list), app-store-fee-calculator (Apple/Google 30%/15%, VAT-inclusive, target-net price), cash-conversion-cycle (DSO+DIO−DPO, cash tied up, what-ifs), depreciation-calculator (straight-line/declining/SYD, partial first year, CSV), default-alive-calculator (growth vs cash, growth/cut needed). 938 tools, sitemap 1084. Production b8e8679c, live-verified PASS 6/6. See `muse changes/109th-changes.md`.

## Batch 110 (2026-12-14) — brokefounder pack part 4: 6 new tools

affiliate-commission-calculator (margin/fees/refunds, max affordable rate, 10–50% table), annual-discount-calculator (months free / % off / set price), anti-dilution-calculator (broad/narrow weighted average vs full ratchet), arr-multiple-valuation (low/mid/high, implied + forward multiple, rule of 40), budget-pacing-calculator (pacing %, forecast, daily spend needed), budget-vs-actual (category variance, threshold flags, CSV import/report). 944 tools, sitemap 1090. Production 79f9ced0, live-verified PASS 6/6. See `muse changes/110th-changes.md`.

## Batch 111 (2026-12-14) — brokefounder pack part 5: 6 new tools

bundle-pricing-calculator (saving, margin vs separate, cannibalisation break-even), cap-table-simulator (founders, pool shuffle, SAFEs, Seed + Series A fully diluted), co-founder-equity-split-calculator (7 weighted factors, 0–10 scores), cohort-retention-table (event-log CSV, retention triangle, weighted average), contractor-vs-employee-cost (yearly + per productive day, break-even day rate), convertible-note-calculator (interest, cap vs discount, maturity case). 950 tools, sitemap 1096. Production b6e031ba, live-verified PASS 6/6. See `muse changes/111th-changes.md`.

## Batch 112 (2026-12-14) — brokefounder pack part 6: 6 new tools

cookie-banner-generator (equal accept/reject, categories, consent mode v2, live preview + snippet), cost-per-hire-calculator (channels by spend/per-hire/% salary, shared costs, salary-share verdict), csp-header-builder (tick-what-you-load policy, 7 output formats, existing-policy risk check), csv-anonymizer (auto-detect personal columns, mask/hash/fake/generalise/remove), csv-merger (stack by header name or join on a column, match counts), csv-pivot-table (group + sum/count/avg/min/max, totals, chart, exports). 956 tools, sitemap 1102. Production 6dd72c3f, live-verified PASS 6/6. See `muse changes/112th-changes.md`.

## Batch 113 (2026-12-14) — brokefounder pack part 7: 6 new tools

csv-splitter (rows/files/by-value split, delimiter detect + change, header repeat, preview, sequential downloads), customer-feedback-tagger (10 editable keyword themes, sentiment with negation, examples, untagged, CSV export), customer-health-score (weighted signals, word values, missing-value renormalise, churn bands, CSV import), customer-interview-script (Mom Test scripts for 5 goals, timings, tick/add questions, avoid list), customer-rfm-segmenter (orders CSV, R/F/M quintiles, 11 segments with revenue + actions, grid, export), dark-mode-palette-generator (10 light colours to contrast-checked dark theme, mock preview, CSS/light-dark()/Tailwind/JSON exports). 962 tools, sitemap 1108. Production f63139d0, live-verified PASS 6/6. See `muse changes/113th-changes.md`.

## Batch 114 (2026-12-14) — brokefounder pack part 8: 6 new tools

data-room-checklist (31 seed docs in 7 sections + 12 Series A extras, have/in-progress/not-needed, ready %, next-up, Markdown export, saved in browser), database-schema-visualizer (SQL PostgreSQL/MySQL/SQLite + DBML to ER diagram, PK/FK/UQ, crow's-foot/bar, one-to-one detection, problems list, SVG/PNG download), database-size-estimator (PostgreSQL tuple header/alignment/varlena/page model, fill factors, B-tree sizing, today to 36 months, by-table/by-index tables, CSV), decision-matrix (weighted criteria, 1-10 scores, close-call stamp, per-weight tipping points + smallest flip, examples, CSV), design-tokens-generator (3 brand colours to OKLCH 50-950 scales, spacing/radii/type scale/shadows, specimen, CSS/Tailwind v4/Tailwind v3/W3C JSON exports, 76 tokens), dilution-calculator (stake after a round with pre-money option pool, USD/EUR/GBP, split bar, paper value, examples). 968 tools, sitemap 1114. Production 6dfe4cc8, live-verified PASS 6/6. See `muse changes/114th-changes.md`.

## Batch 115 (2026-12-14) — brokefounder pack part 9: 6 new tools

directory-submission-tracker (30-place starter list, status/date/live-link/cost/notes, search + filter, progress meter, CSV import/export, saved in browser), eisenhower-matrix (! and * quick add, four quadrants, when/who fields, next-up + checks, presets, 1600px PNG + Markdown), email-list-cleaner (CSV/paste/file, typo fixes, Gmail dot/+tag dedupe, role + disposable removal, clean/removed exports), email-metrics-calculator (delivery/bounce/open/click/click-to-open/unsubscribe/complaint/conversion rates, revenue per email, Gmail/Yahoo limit flags), email-subject-preview (Gmail desktop/phone, Apple Mail, Outlook rows, light/dark, padded preheader HTML, length/spam/merge-tag checks), email-warm-up-planner (inboxes, fixed or % ramp, weekdays-only, stagger, target date, day table + chart, CSV). 974 tools, sitemap 1120. Production 18501c17, live-verified PASS 6/6. See `muse changes/115th-changes.md`.

## Batch 116 (2026-12-14) — brokefounder pack part 10: 6 new tools

employee-turnover-calculator (turnover/annualised/retention, voluntary/involuntary split, replacement cost, headcount cross-check), env-diff-checker (dotenv parsing, missing/empty/repeated/invalid, real-looking secrets in example, masked table, generated .env.example), error-budget-calculator (SLO budget left/used, burn rate, runs-out, downtime or request mode), esop-pool-sizer (hiring-plan rows in % or shares, buffer, shortfall, pool after top-up, CSV), eu-vat-number-format-checker (27 EU prefixes + XI formats, check digits, offline, CSV), exit-waterfall-calculator (preferences by rank/pari passu, participating + capped, conversion solved together, options net of strike, scenario table). enps-calculator skipped as SAME as nps-calculator. 980 tools, sitemap 1126. Production da519335, live-verified PASS 6/6. See `muse changes/116th-changes.md`.

## Batch 117 (2026-12-14) — brokefounder pack part 11: 6 new tools

expense-splitter (multi-expense who-owes-whom, everyone/some/shares/exact, whole-cent settlement), faq-page-builder (accordion/plain HTML/Markdown/FAQPage JSON-LD from one source, unsafe tags escaped), follower-growth-projector (% or weekly growth minus unfollows, milestones, goal-date pace), freemium-conversion-calculator (free users for an MRR goal, signup value, sensitivity table), fully-loaded-employee-cost (taxes/benefits/kit/software/office/recruiting, first-year cash, per paid hour), gdpr-checklist (49 steps in 9 sections, not-needed, own steps, Markdown export, saved in browser). file-encryptor skipped as SAME as encrypt-file. 986 tools, sitemap 1132. Production 976a2d8c, live-verified PASS 6/6 after a default-shares fix. See `muse changes/117th-changes.md`.

## Batch 118 (2026-12-14) — brokefounder pack part 12: 6 new tools

google-ads-preview (responsive search ad builder, pins, desktop/phone shuffle preview, rejection checks, Ads Editor export), google-ads-search-terms-analyzer (leaking spend, wasted terms, negative keyword ideas + exact list from your report CSV), gross-margin-by-product (blended/per-product margin, per-unit contribution, target flags, CSV in/out), hacker-news-title-checker (guideline checks, cleaned title, HN list preview, Show HN checklist), headcount-plan (24-month hiring plan, burn and runway with/without, per-hire marginal runway), headline-analyzer (rule-based 100-point scoring, word balance, side-by-side compare). gitignore-generator/gradient-generator/hash-generator skipped as SAME. 992 tools, sitemap 1138. Production a2b9d098, live-verified PASS 6/6. See `muse changes/118th-changes.md`.

## Batch 119 (2026-12-14) — brokefounder pack part 13: 6 new tools

hiring-funnel-calculator (applicants/finals/offers/interview hours worked back from hires), hook-templates (63 opening lines, 9 styles, live blanks, favourites), hreflang-tag-generator (page sets, ISO validation incl. en-UK, HTML/sitemap/header output, paste-tags checker), icp-builder (15 answers to profile Markdown, who-we-sell-to paragraph, qualifying questions), idea-validation-scorecard (3 ideas, 8 weighted criteria, verdicts, what to test next, CSV), incident-message-templates (6 stages x status/email/X/banner, duration maths). hidden-character-finder/hourly-rate-calculator/http-status-code-reference skipped as PARTIAL vs invisible-characters/freelance-rate-calculator/http-status. 998 tools, sitemap 1144. Production e6afcb19, live-verified PASS 6/6. See `muse changes/119th-changes.md`.

## Batch 120 (2026-12-14) — brokefounder pack part 14: 6 new tools

incident-postmortem-template (SEV1–4, detect/resolve maths, timeline, 5 whys, lessons, owned actions, Markdown), influencer-campaign-roi (CPM/CPC/cost-per-sale, ROAS vs break-even, profit after margin, break-even sales, CSV), interview-scorecard (weighted 1–4 rubric, verdict thresholds, knockout rule, best-first table, Markdown/CSV), investor-pipeline-tracker (8-stage board/table CRM, follow-ups due, committed vs target, CSV + JSON backup), investor-update-generator (metrics with change maths incl. percentage points, highlights/lowlights/asks, plain/Markdown email, next-month rollover), jargon-finder (192 buzzwords marked, per-100-words stamp, ignore/custom words, plain version). invoice-generator skipped as already ours. 1004 tools, sitemap 1150. Production ef4bd87c, live-verified PASS 6/6 after a word-count fix. See `muse changes/120th-changes.md`.

## Batch 121 (2026-12-14) — brokefounder pack part 15: 6 new tools

job-description-builder (salary/process post + inclusive language check), jobs-to-be-done-builder (checked job statements, functional/emotional/social jobs, four forces balance, PNG/Markdown), jsonl-validator (chat/prompt/objects per-line checks, duplicates, valid-lines download), kanban-board (offline columns/cards, WIP limits, overdue flags, Markdown/CSV/JSON backup), kano-model-analyzer (survey CSV wide/long, evaluation table, Better/Worse, chart, build-first order), keyword-density-checker (copy/HTML, target placement checks, top words and 2/3-word phrases, CSV). json-formatter/json-to-typescript/jwt-decoder already ours; json-ld-schema-generator = schema-jsonld-generator and json-schema-generator = json-schema — SAME, skipped. 1010 tools, sitemap 1156. Production 7803a157, live-verified PASS 6/6 after a JTBD verb-list fix. See `muse changes/121st-changes.md`.

## Batch 122 (2026-12-14) — brokefounder pack part 16: 6 new tools

keyword-match-type-formatter (clean + broad/phrase/exact or negatives, cleaned/duplicates tables, Campaign CSV), keyword-mixer (2–4 lists, every combination and order, all match types, TXT/CSV), late-payment-interest-calculator (EU/UK/France/custom statutory interest + fixed compensation, reminder, CSV), launch-checklist (40 tasks, 4 sections, why-it-matters, edit/add, Markdown), launch-day-timeline (tasks across time zones with DST, zone columns, .ics), lead-scoring-calculator (fit + engagement rules, MQL/SQL thresholds, CSV import/export). linkedin-post-formatter/markdown-editor/markdown-to-pdf already ours; lorem-ipsum-generator = lorem-ipsum — SAME, skipped. 1016 tools, sitemap 1162. Production 6f4a29c1, live-verified PASS 6/6. See `muse changes/122nd-changes.md`.

## Batch 123 (2026-12-14) — brokefounder pack part 17: 6 new tools

lead-value-calculator (close rate or MQL/SQL funnel, first-year/lifetime value, max pay per stage, close-rate table), lean-canvas-builder (9 boxes classic layout, examples, 1600px PNG/PDF/Markdown export), lifetime-deal-calculator (deal vs subscriptions, break-even month, serve cost, match price), lighthouse-report-viewer (JSON file/paste incl. PageSpeed responses, scores, core metrics, failed audits by savings, Markdown/CSV), loan-and-venture-debt-calculator (interest-only months, upfront/final fees, balloon, full schedule, IRR effective cost), ltv-calculator (gross-margin LTV, lifetime cap, LTV:CAC + payback, churn table). line-tools/llms-txt-generator/lorem-ipsum-generator SAME, skipped; link-inspector/link-preview-simulator PARTIAL, open gaps. 1022 tools, sitemap 1168. Production 8846b82d, live-verified PASS 6/6. See `muse changes/123rd-changes.md`.

## Batch 124 (2026-12-14) — brokefounder pack part 18: 6 new tools

magic-number-calculator (net new ARR ÷ prior-quarter S&M, verdict bands, margin-adjusted, implied CAC payback), mail-merge-previewer (CSV + {{column|fallback}} template, per-recipient previews, missing/duplicate/invalid warnings, merged CSV export), markdown-table-generator (editable grid, alignment, sort, transpose, spreadsheet/CSV/Markdown import, Markdown/HTML copy), max-cpa-calculator (revenue/margin/lifetime at target LTV:CAC, max CPC, payback), merge-tag-checker (unclosed/unknown/misspelled tags, missing fallbacks, Mailchimp/%%/${} styles, recipient previews), mrr-and-arr-calculator (new/expansion/contraction/churn, ending MRR, ARR, NRR/GRR, quick ratio). markdown-editor/markdown-to-pdf/meeting-cost/mock-data/meta-tags SAME, skipped. 1028 tools, sitemap 1174. Production df46ab2f, live-verified PASS 6/6. See `muse changes/124th-changes.md`.

## Batch 125 (2026-12-14) — brokefounder pack part 19: 6 new tools

mrr-growth-projector (months to target, 12-month MRR/ARR, growth needed within a year, month table), nda-generator (mutual/one-way plain-English NDA, optional clauses, PDF download), negative-keyword-list-builder (9 themes, industry presets, never-negate protection, match-type formatting), okr-builder (objectives/key results, progress + confidence stamp, mistake checks, Markdown export), on-call-schedule-builder (fair deficit-based rota around leave/holidays, backup, per-person .ics), onboarding-checklist-builder (engineer/sales/any-role 30-60-90 templates, owner + weekday due date per task). nps-calculator/npv-and-irr SAME, skipped; og-image-generator PARTIAL vs og-image-maker, open gap. 1034 tools, sitemap 1180. Production 54b792be, live-verified PASS 6/6. See `muse changes/125th-changes.md`.

## Batch 126 (2026-12-14) — brokefounder pack part 20: 6 new tools

option-pool-shuffle-calculator (effective pre-money, founders three ways), org-chart-maker (edit/paste people, PNG + SVG download), page-seo-audit-paste-html (20 checks on pasted source, Markdown report), passive-voice-checker (passive share + per-sentence rewrite tips), payment-fee-calculator (Stripe/Paddle/Lemon Squeezy comparison + gross-up), pipeline-coverage-calculator (coverage vs win rate, gap, new-opportunity pace). palette-from-image/placeholder-image-generator SAME, password-generator ours, password-strength-checker PARTIAL gap. 1040 tools, sitemap 1186. Production c7ad7a63, live-verified PASS 6/6. See `muse changes/126th-changes.md`.

## Batch 127 (2026-12-14) — brokefounder pack part 21: 6 new tools

poll-results-visualizer (votes/percentages, largest-remainder shares = 100%, bars/donut/stacked, PNG + SVG), positioning-statement-builder (five components, statement + elevator pitch, Markdown export), post-repurposer (thread to LinkedIn post and back, X counting), posting-time-zone-converter (audience times on your clock, week view, clock-change scan), prd-template (sections to Markdown, R1..Rn requirements table), pre-and-post-money-valuation-calculator (investors %, price per share, new shares). 1046 tools, sitemap 1192. Production 60895949, live-verified PASS 6/6 after Intl zone-name fix. See `muse changes/127th-changes.md`.

## Batch 128 (2026-12-14) — ExifTool-style metadata viewer + cleaner

remove-metadata, exif-remover, exif-viewer, image-metadata and exif-gps-inspector rebuilt on `src/lib/metadataEngine.ts` + `src/tools/MetadataCleaner.tsx`: grouped EXIF/GPS/IPTC/XMP/ICC/Photoshop/C2PA reading like ExifTool, then lossless byte-level removal (all/GPS/EXIF/XMP/IPTC/comments, keep-ICC/keep-orientation options) with a verified-clean re-read of every file. No re-encode, no size limit, batch + ZIP. Formats: JPEG, PNG/APNG, GIF, WebP, TIFF/BigTIFF/DNG/camera RAW, HEIC/HEIF/AVIF, JPEG XL, BMP, ICO/CUR, PSD, SVG, TGA, QOI, OpenEXR, Radiance HDR, Netpbm, PDF. 1046 tools, sitemap 1192. Production 8c039a15, live-verified PASS. See `muse changes/128th-changes.md`.

## Batch 129 (2026-12-14) — Metadata tools merged into one page

remove-metadata, exif-remover, exif-viewer, image-metadata and exif-gps-inspector merged into a single canonical tool: `/metadata-remover/` "Metadata Remover & EXIF Viewer". Old URLs redirect to it (MERGED_SLUG_REDIRECTS in src/lib/slugAliases.ts), home search finds it first by every old name (synonyms + ranked results), hand-written SEO guide with FAQPage schema. 1042 tools, sitemap 1188. Production 6b02c0aa, live-verified PASS. See `muse changes/129th-changes.md`.

## Batch 130 (2026-12-14) — Metadata Remover mobile fix

Mobile clean unresponsive fixed: file bytes cached (no second read), fast JPEG scan, cleaning status with UI yields, prominent result box, single-file auto-download; progressive JPEG truncation bug fixed. Production 65e69ef0, live-verified PASS. See `muse changes/130th-changes.md`.

## Batch 131 (2026-12-14) — brokefounder pack part 22: 6 new tools

price-increase-impact-calculator (MRR after churn, break-even churn), pricing-table-builder (2-4 tiers, monthly/yearly switch, phone/tablet/desktop preview, self-contained HTML export), privacy-policy-generator (GDPR/CCPA questionnaire to Markdown/HTML policy draft), pro-rata-rights-calculator (keep-your-stake amount, skip/partial/super scenarios), product-events-funnel (events CSV to step funnel with windows, strict/any order, median times, CSV exports), product-hunt-launch-kit (40/60/260 counters, DST-exact launch-day plan, first comment, image-size checker, checklists). 1048 tools, sitemap 1194. Production 4a5bfea3, live-verified PASS 6/6. See `muse changes/131st-changes.md`.

## Batch 132 (2026-12-14) — brokefounder pack part 23: 6 new tools

pto-tracker (balances, month calendar, overlap warnings, CSV/JSON backup), raci-matrix-builder (R/A/C/I grid with checks, PNG/CSV/Markdown export), redirect-rules-generator (Nginx/Apache/Netlify/Vercel/Cloudflare/Next.js/Caddy with loop/chain/duplicate checks), referral-program-calculator (viral coefficient K, cycle table, cost per referred user vs paid CAC), refund-policy-generator (window/renewals/trial/EU-UK questionnaire to Markdown/HTML draft), release-checklist (35 steps, progress, semver bump, Markdown export). 1054 tools, sitemap 1200. Production 44d5a51d, live-verified PASS 6/6. See `muse changes/132nd-changes.md`.

## Batch 133 (2026-12-14) — brokefounder pack part 24: 6 new tools

renewal-forecast (contracts CSV, health bands and renewal odds, 12-month and by-owner tables, CSV exports), revenue-based-financing-calculator (cap, revenue share, schedule, real APR via IRR), revenue-chart-beautifier (bars/line/area, themes, growth note, PNG at 2x, SVG, copy image), revenue-milestone-tracker (growth or net-new pace, hit-by-a-date maths, month table), revenue-recognition-schedule (ratable monthly revenue, billings, deferred by month/year/contract, CSV), rice-prioritization (reach/impact/confidence/effort ranking with bars, Markdown and CSV export). 1060 tools, sitemap 1206. Production 342a474e, live-verified PASS 6/6 after a chart hydration fix. See `muse changes/133rd-changes.md`.

## Batch 134 (2026-12-14) — brokefounder pack part 25: 6 new tools

risk-register (5x5 heat map, owners, review dates, top risks, Markdown/CSV/JSON backup), roadmap-builder (Now/Next/Later or quarters, themed cards, move/reorder, PNG and Markdown export), round-sizing-calculator (cash/burn/revenue/hiring plan to raise size, buffer, dilution, month-by-month cash table), rule-of-40-calculator (growth + margin score with needed growth/margin), runway-calculator (months of cash with revenue growth, zero-cash date, start-raising-by), saas-quick-ratio (MRR added vs lost, net new MRR, path to a ratio of 4). 1066 tools, sitemap 1212. Production b944eca0, live-verified PASS 6/6. See `muse changes/134th-changes.md`.

## Batch 135 (2026-12-14) — brokefounder pack part 26: 6 new tools

safe-conversion-calculator (post-money SAFE cap vs discount, ownership before/after the round), salary-band-builder (anchor midpoint ladder, step/spread overrides, overlaps, compa-ratio check, CSV), sales-capacity-planner (ARR target to reps to hire, ramp/attrition, delay table, month-by-month pace), scenario-planner (base/bull/bear 24-month cash, burn, runway, default-alive, chart and CSV), screenshot-beautifier (paste/drop, gradient/solid/two-colour/transparent, browser frame, shadow, Auto/16:9/square/4:5/OG PNG), search-console-analyzer (GSC zip/CSV/paste, page-two, low-CTR and losing-clicks lists with CSV exports). safe-zone-checker PARTIAL vs reels-tiktok-shorts-safe-zone, screen-recorder already ours, skipped. 1072 tools, sitemap 1218. Production 9ddfe0aa, live-verified PASS 6/6. See `muse changes/135th-changes.md`.

## Batch 136 (2026-12-14) — brokefounder pack part 27: 6 new tools

secondary-sale-calculator (founder share sale proceeds, placeholder tax, stake before/after), security-txt-generator (RFC 9116 builder with live checks, copy/download), sensitivity-table (runway/LTV/profit/MRR/CAC-payback presets + custom formula parser, thresholds, swings, CSV), server-log-analyzer (Nginx/Apache combined/common log file/paste/sample, hourly traffic, status, paths, 404s, referrers, bots, masked IPs, CSV), shopify-orders-analyzer (orders CSV grouped by Name, AOV, repeat rate, monthly revenue, products, codes, countries, CSV exports), sla-response-time-calculator (business hours, holidays, two time zones, first-response/resolution deadlines). semver/slug/sql/sitemap already ours, serp-snippet-preview PARTIAL, skipped. 1078 tools, sitemap 1224. Production 92803241, live-verified PASS 6/6 + fix re-check. See `muse changes/136th-changes.md`.

## Batch 137 (2026-12-14) — brokefounder pack part 28: 6 new tools

soc-2-readiness-checklist (Type I/II, criteria toggles, 62 default items, progress, edit/add, Markdown export), spf-and-dmarc-record-generator (20 sender services, lookup counting, DMARC builder, record checker), sprint-capacity-planner (days off, meetings scaled to presence, focus %, points, planned-load verdict, CSV), startup-name-generator (keywords, length, 5 styles, seeded list, starred shortlist), stock-option-value-calculator (dilution + preferences, low/mid/high exits, break-even, placeholder tax), stripe-export-analyzer (Subscriptions CSV/sample: MRR movements, churn, LTV, cohorts; Payments CSV: net revenue, refunds, top customers). spacing-scale-generator PARTIAL vs spacing-calculator, ssl-certificate-decoder PARTIAL vs pem-cert-inspector, skipped. 1084 tools, sitemap 1230. Production 6235607e, live-verified PASS 6/6. See `muse changes/137th-changes.md`.

## Batch 138 (2026-12-14) — brokefounder pack part 29: 6 new tools

structured-data-validator (paste JSON-LD/HTML, Google required/recommended rules, value-format checks, line/column syntax errors), subscription-cost-auditor (keep/cut, category spend, renewal months, yearly-billing savings, CSV import/export), support-staffing-calculator (Erlang C agents on the line and to schedule, shrinkage, occupancy cap), survey-results-analyzer (CSV/sample, per-question types incl. NPS and top words, click-to-filter), swot-builder (2x2 grid, prompts, TOWS strategies, 1600px PNG, Markdown), tech-debt-register (impact x risk / effort score, hours and cost per sprint/year, Markdown/CSV/JSON backup). subtitle-editor/tailwind-shade-generator already ours; team-capacity-planner PARTIAL vs sprint-capacity-planner, skipped. 1090 tools, sitemap 1236. Production aa42b6fe, live-verified PASS 6/6. See `muse changes/138th-changes.md`.

## Batch 139 (2026-12-14) — brokefounder pack part 30: 6 new tools

terms-of-service-generator (questionnaire, conditional sections, Preview/Markdown/HTML), testimonial-card-maker (canvas card, half-step stars, photo/initials/logo, 6 themes, 3 sizes, PNG), time-tracker (persistent timer, manual entries, rates, rounding, invoice summary, CSV), time-zone-meeting-planner (IANA zones, DST-aware overlap slots), total-comp-calculator (two offers, options/RSUs, low/mid/high exits, year table), tracking-plan-builder (event/property convention checker with fixes, Markdown + CSVs). teleprompter/text-diff-checker/text-to-speech/timestamp-converter/type-scale-generator already ours, skipped. 1096 tools, sitemap 1242. Production b23c1e53, live-verified PASS 6/6. See `muse changes/139th-changes.md`.

## Batch 140 (2026-12-14) — brokefounder pack part 31: 6 new tools

traffic-and-capacity-estimator (avg/peak rps, read/write split, bandwidth, storage growth table), unit-economics-dashboard (LTV, LTV:CAC, payback, margin rated healthy/watch/problem), uptime-and-sla-calculator (allowed downtime per day/week/month/quarter/year), usage-based-pricing-simulator (per seat vs graduated vs volume vs flat+overage, who pays more, CSV), user-persona-builder (persona cards, photo/initials, 1200px PNG, Markdown), user-story-builder (As a/I want/so that, Given/When/Then, quality hints, Markdown + Jira CSV). url-encoder-and-decoder (= url-encoder), utm-builder, uuid-generator, vat-calculator already ours, skipped. 1102 tools, sitemap 1248. Production 41f617d6, live-verified PASS 6/6. See `muse changes/140th-changes.md`.

## Batch 141 (2026-12-15) — brokefounder pack part 32: 6 new tools

value-proposition-canvas (jobs/pains/gains vs products/relievers/creators linked by P/G numbers, fit markers + check, 1600px PNG, Markdown), van-westendorp-price-analyzer (survey CSV/sample, sensitivity curves, PMC/OPP/IPP/PME, your-price check), vesting-schedule-visualizer (cliff, frequencies, yearly splits, step chart, month table, leave-date keep), web-app-manifest-generator (checked manifest + head tags, icon maker from a logo incl. maskable), webhook-signature-checker (Stripe/GitHub/Shopify/Slack/Svix/Paddle/Lemon/other HMAC, mismatch diagnosis, secret never saved), win-rate-and-sales-cycle-calculator (totals or deals CSV, velocity, 10%-lever table). video-frame-grabber (= video-frames), voice-recorder, watermark-tool, white-background-remover already ours, skipped. 1108 tools, sitemap 1254. Production a615ed2d, live-verified PASS 6/6 + fix re-check. See `muse changes/141st-changes.md`.

## Batch 142 (2026-12-15) — brokefounder pack part 33 (final): 4 new tools

x-analytics-analyzer (X export CSV/sample, best day/hour by median engagement, weekly trend, best-post tables, length/link/media splits, cleaned CSV), x-feed-preview (weighted count, Show more cut point, light/dim/dark feed card, 1–4 image grid crop notes, quote/link card), x-post-formatter (Unicode bold/italic/bold-italic/monospace on selection, Plain undo, 280 weighted counter, preview, Open in X), youtube-thumbnail-previewer (home/search/sidebar/phone placements light/dark, competitors, per-placement title cuts, squint test). word-and-character-counter (= word-counter), x-thread-splitter (= threads-x-thread-maker), yaml-to-json, youtube-chapters-generator (= youtube-timestamp-chapters) already ours, skipped; pii-redactor PARTIAL gap left open. Brokefounder list complete. 1112 tools, sitemap 1258. Production 72108187, live-verified PASS 4/4. See `muse changes/142nd-changes.md`.

## Batch 143 (2026-12-15) — tinywow pack part 1: 6 new tools

bill-of-sale-generator (price in figures and words, as-is/lien-free clauses, PDF), purchase-agreement-generator (deposit %, balance, completion countdown, inspection/financing/title conditions, PDF), real-estate-description-generator (four tones, price per sq ft, headline + full + short listing from true features only), trivia-generator (70-question bank, 7 categories, MC/open, seeded shuffle, answer key), poll-generator (X/LinkedIn/Instagram/Discord/WhatsApp option and character limits), grammar-fixer (rule-based typos/apostrophes/capitalisation/spacing/repeated words/a-an, every fix listed). Tinywow AI server writers skipped, not faked. 1118 tools, sitemap 1264. Production d69629b9, live-verified PASS 6/6. See `muse changes/143rd-changes.md`.

## Batch 144 (2026-12-15) — tinywow pack part 2: 6 new tools

business-slogan-generator (24 deduped ideas, four tones, seeded shuffle), cold-email-generator (five subject lines, ~100-word body, follow-up, spam-word check), content-brief-generator (keyword/intent, word-budget structure, meta within 60/155), blog-outline-generator (five post shapes, H2/H3 outline, words per section, FAQ), landing-page-copy-generator (five hero headlines, feature blocks, objection FAQ, closing), press-release-generator (dateline lead, quote, boilerplate, contact, PDF). Honest templates from user inputs; tinywow's server model not faked. 1124 tools, sitemap 1270. Production 8ab7013e, live-verified PASS 6/6. See `muse changes/144th-changes.md`.

## Batch 145 (2026-12-15) — tinywow pack part 3: 6 new tools

meta-description-generator (8 options measured against 120–155 chars, keyword check), instagram-caption-generator (5 hook-first captions, hashtag block), facebook-ad-headline-generator (8 headlines vs 40-char truncation, primary text), content-planner (dated pillar × format calendar, CSV), business-plan-generator (break-even, payback, 12-month ramp), faq-generator (Q&A from real terms, missing answers flagged). Honest templates from user inputs; tinywow's server model not faked. 1130 tools, sitemap 1276. Production b2db3e48, live-verified PASS 6/6. See `muse changes/145th-changes.md`.

## Batch 146 (2026-12-15) — tinywow pack part 4: 6 new tools

instagram-story-ideas (2/day rotating 7 sticker formats, on-screen text + shooting notes), linkedin-post-generator (3 drafts, hooks vs ~210-char see-more cutoff), tiktok-script-generator (timed beats, on-screen text, spoken-word estimate vs target, caption), youtube-script-generator (promise-first hook, timed sections, chapters, word budget), podcast-script-generator (cold open, timed segments, guest/solo, show notes), listicle-generator (title counts match items, Markdown, missing explanations flagged). Honest templates from user inputs; tinywow's server model not faked. 1136 tools, sitemap 1282. Production 2160bbd8, live-verified PASS 6/6. See `muse changes/146th-changes.md`.

## Batch 147 (2026-12-15) — tinywow pack part 5: 6 new tools

text-summarizer (extractive key sentences, keywords, word counts), explain-like-im-five (plain-word swaps, long-sentence splitting, long words flagged), tweet-generator (5 drafts vs 280 chars + thread), story-generator (8 scenes, 3 acts), essay-writer (thesis/argument/counterargument scaffold, missing evidence flagged), title-rewriter (10 variants vs 60 chars, keyword check). ai-humanizer already covers paraphrase/humanize/rephrase — skipped as SAME. Honest on-device logic/templates from user inputs; tinywow's server model not faked. 1142 tools, sitemap 1288. Production f7efddae, live-verified PASS 6/6 + fix re-check. See `muse changes/147th-changes.md`.

## Batch 148 (2026-12-15) — tinywow pack part 6: 6 new tools

ai-detector (AI-like signal score, never proof), article-writer (full scaffold with per-section word budget), paragraph-writer (standard/short/formal from your points), post-ideas-generator (pillars x 8 angles), shorten-content (filler cut first, sentences only if needed), youtube-summary-generator (key point per timestamped transcript section). business-name-generator = startup-name-generator, translate skipped rather than faked. Honest on-device logic/templates from user inputs; tinywow's server model not faked. 1148 tools, sitemap 1294. Production aa4cbdc5, live-verified PASS 6/6. See `muse changes/148th-changes.md`.

## Batch 149 (2026-12-15) — tinywow pack part 7: 6 new tools

csv-to-xml (quoted cells, escaped XML, valid tags), xml-to-csv (repeating record found, @attribute columns), paragraph-completer (direct/example-led/short completions from your points), tone-of-voice (register measured, then shifted friendly/plain/formal/confident), content-improver (filler/weak/repeated/long-sentence clarity pass, changes listed), sentence-rewriter (concise/formal/friendly/plain variants, measured). Remaining tinywow write tools SAME as existing tools, translate skipped rather than faked. 1154 tools, sitemap 1300. Production ec124b10, live-verified PASS 6/6. See `muse changes/149th-changes.md`.

## Batch 150 (2026-12-15) — school4geeks pack part 1: 6 new tools

loan-eligibility-calculator (income + FOIR back to max EMI and loan), rd-calculator (recurring deposit, quarterly compounding), rate-card-maker (creator brand-deal card with per-1,000-views cost), instagram-line-breaks (invisible separators keep caption paragraphs), hashtag-generator (deduplicated set built from topics, cap 30), event-countdown (live countdown to a named date with share text). Other school4geeks slug-missing tools checked are SAME under our slugs, skipped. 1160 tools, sitemap 1306. Production 93dae3fb, live-verified PASS 6/6. See `muse changes/150th-changes.md`.

## Batch 151 (2026-12-15) — utils.sbs pack: 6 new tools

acronym-generator (initials of a phrase, small words optional), angle-converter (degrees/radians/gradians/turns/arcminutes/arcseconds), cooking-converter (cups/spoons/ml/grams by ingredient density), circle-calculator (any one measurement in, the rest out), cylinder-calculator (volume and surface from radius + height), triangle-calculator (three sides in, area/angles/perimeter out). add-days-to-date dropped pre-deploy as a duplicate of add-days. 1166 tools, sitemap 1312. Production 3a62a3c7, live-verified PASS 6/6. See `muse changes/151st-changes.md`.

## Batch 152 (2026-12-15) — utils.sbs pack part 2: 6 new tools

pythagorean-calculator (legs or leg+hypotenuse, angles/area), slope-calculator (two points: slope/angle/grade/equation/distance/midpoint), rectangle-calculator (area/perimeter/diagonal/aspect), sphere-calculator (any one measurement in, the rest out), permutation-combination-calculator (exact BigInt nPr/nCr, with repetition), prime-factorization (factors, divisor count/sum, totient). quadratic/statistics/prime-checker/roman/nato twins already ours, skipped. 1172 tools, sitemap 1318. Production 0c1301aa, live-verified PASS 6/6. See `muse changes/152nd-changes.md`.

## Batch 153 (2026-12-15) — utils.sbs pack part 3: 6 new tools

heart-rate-zones (Karvonen five zones from age + resting HR), waist-hip-ratio (WHO risk bands + waist-to-height), lean-body-mass (Boer/James/Hume), calories-burned-calculator (MET-based, 10 activities), distance-calculator (2D/3D points + lat/long great-circle), credit-card-payoff-calculator (months + total interest at a fixed payment, never-clears warning). BMR/TDEE/bmi/body-fat/macro twins already ours, skipped. 1178 tools, sitemap 1324. Production f1ccab0d, live-verified PASS 6/6. See `muse changes/153rd-changes.md`.

## Batch 154 (2026-12-15) — utils.sbs pack part 4: 6 new tools

ideal-weight-calculator (Devine/Robinson/Miller/Hamwi + healthy BMI range), time-card-calculator (clock in/out, break, overtime 1.5x past 8h, weekly/monthly pay), steps-to-distance (stride from height, km/miles, time, calories), protein-intake-calculator (g/kg by activity, per-meal split), crypto-profit-calculator (fees both sides, return %, break-even price), auto-loan-calculator (price/down payment/fees to EMI, interest, true cost). Running-pace dropped pre-deploy as a duplicate of pace-calculator. 1184 tools, sitemap 1330. Production 18f5c039, live-verified PASS 6/6. See `muse changes/154th-changes.md`.

## Batch 155 (2026-12-15) — utils.sbs pack part 5: 6 new tools

midpoint-calculator (midpoint, distance, quarter points, slope), leap-year-checker (4/100/400 rule, February days, range list), lottery-number-generator (sorted unique picks, optional bonus ball, up to 20 lines), playing-card-draw (1–52 cards without replacement), csv-to-markdown (alignment choice, quoted commas/pipes handled), csv-transpose (swap rows and columns, download). Statistics/working-days/salary-hourly/savings-goal/percentage-change/week-number/standard-deviation/reading-time/password-entropy twins already ours, skipped. 1190 tools, sitemap 1336. Production a537c181, live-verified PASS 6/6. See `muse changes/155th-changes.md`.

## Batch 156 (2026-12-15) — utils.sbs / devykit pack part 6: 6 new tools

csv-to-html (semantic table, caption, escaping), csv-to-yaml (records list, typed scalars), canonical-url-generator (https, tracking/fragment removal, link tag), bulk-password-generator (up to 500 cryptographic passwords), color-mixer (ratio mix, ramp, gradient), css-unit-converter (px/rem/em/pt/cm/vw/vh with root + viewport). Base32/line-numbers/aspect-ratio/compound-interest/bytes/clamp/cron/curl/ohms-law/golden-ratio/split-bill/simple-interest/mortgage/conversion-rate/random-hex/secret/user-agent/query-string twins already ours, skipped. 1196 tools, sitemap 1342. Production 474cf843, live-verified PASS 6/6. See `muse changes/156th-changes.md`.

## Batch 157 (2026-12-15) — utils.sbs / school4geeks pack part 7: 6 new tools

signature-maker (draw or type, transparent PNG), random-date-generator (range + weekday filters), remove-null-json (deep null/empty strip with count), json-to-query-string (bracket keys, array styles), css-reset-generator (modern/minimal/strict), meta-viewport-generator (viewport + theme-color, zoom warning). Subtitle-shifter/hex-to-text/csv-stats/whatsapp/typing/flashcard/unit-price/weighted-average/duration/stopwatch/ascii/code-point/query-string/json-sort/border-radius/shadow/glassmorphism twins already ours, skipped. 1202 tools, sitemap 1348. Production 4119d5f3, live-verified PASS 6/6. See `muse changes/157th-changes.md`.

## Batch 158 (2026-12-15) — utils.sbs pack part 8: 6 new tools

css-variables-generator (tokens to custom properties + var() list), responsive-breakpoint-generator (Tailwind/Bootstrap/Material/custom media queries, px/em), z-index-manager (named layer scale as CSS variables), json-size-analyzer (bytes, minified size, depth, heaviest keys), special-character-picker (72 symbols, tap to copy, code points), meeting-notes-formatter (agenda/decisions/action items to Markdown minutes). Twitter-card/list-shuffler/team-picker/sort-words/reverse-words/hreflang/invisible-character/password-entropy twins already ours, skipped. 1208 tools, sitemap 1354. Production b3877d23 after a live-found regex fix, live-verified PASS 6/6. See `muse changes/158th-changes.md`.

## Batch 159 (2026-12-15) — utils.sbs pack part 9: 6 new tools

flexbox-generator (direction/wrap/justify/align/gap with live preview), gradient-text-generator (three-stop gradient clipped in text), heading-analyzer (HTML/Markdown outline + issues), password-policy-generator (policy + regex, NIST guidance), youtube-embed-code (responsive nocookie lazy embed), username-generator (stable seeded username ideas). Rem-to-px/html-entity-reference/background-pattern/grid/document-outline twins already ours, skipped. 1214 tools, sitemap 1360. Production 0839cfcc, live-verified PASS 6/6. See `muse changes/159th-changes.md`.

## Batch 160 (2026-12-15) — utils.sbs pack part 10: 6 new tools

domain-name-generator (keyword combinations with prefixes/suffixes/TLD sets), line-endings (CRLF/LF/CR detect + convert, file load), payment-reminder-generator (polite/firm/final overdue-invoice email), quoted-printable (RFC 2045 encode/decode, UTF-8), share-links (X/Facebook/LinkedIn/WhatsApp/Telegram/Reddit/email), subtitle-stats (SRT/VTT cues, words, reading speed, fast cues flagged). Finish-time/button-css/hashtag-extractor/keyword-extractor/email-signature twins already ours, skipped. 1220 tools, sitemap 1366. Production 29818414, live-verified PASS 6/6. See `muse changes/160th-changes.md`.

## Batch 161 (2026-12-15) — utils.sbs pack part 11: 6 new tools

subtitle-merger (two SRT/VTT files, second shifted, renumbered), subtitle-fps-converter (23.976/24/25/29.97/30 timing conversion), subtitle-cleaner (SDH/speaker/tag/repeat stripping), json-key-extractor (keys, counts, types, example paths), csv-column-picker (keep/reorder named columns), cover-letter-generator (honest template from user details, three tones). Subtitle-editor/csv-studio twins checked not SAME. 1226 tools, sitemap 1372. Production e9a6f960, live-verified PASS 6/6. See `muse changes/161st-changes.md`.

## Batch 162 (2026-12-15) — utils.sbs pack part 12: 6 new tools

subtitle-splitter (split at a chosen second, part 2 re-zeroed), subtitle-search-replace (literal find/replace across cues, case/whole-word), srt-to-plain-text (transcript, optional [mm:ss]), srt-to-json (cues with text + seconds), json-to-srt (seconds/timestamp/startSeconds input, skipped counted), subtitle-line-breaker (balanced rewrap to 42 chars). Subtitle-editor/merger/cleaner and csv filter/sort/dedupe twins checked not SAME / SAME-skipped. 1232 tools, sitemap 1378. Production c680be91, live-verified PASS 6/6. See `muse changes/162nd-changes.md`.

## Batch 163 (2026-12-15) — utils.sbs pack part 13: 6 new tools

csv-head-tail (header + first/last N rows), csv-rename-columns (old = new header mapping), add-column-csv (fixed or {row}/{header} templated column), csv-trim-whitespace (trim + collapse cell spaces), csv-search-replace (in-cell replace, optional single column), dedupe-paragraphs (repeated paragraphs removed, first kept). csv-studio/csv-cleaner/csv-column-picker/text-cleaner checked not SAME. 1238 tools, sitemap 1384. Production c827a2f0, live-verified PASS 6/6. See `muse changes/163rd-changes.md`.

## Batch 164 (2026-12-15) — utils.sbs pack part 14: 6 new tools

remove-punctuation (strip marks, keep apostrophes/hyphens optional), remove-numbers (digits or whole numbers), add-line-breaks (sentence-per-line or width wrap), merge-text-files (three parts, separator + headings), random-letter-generator (seeded, all/vowels/consonants), random-time-generator (seeded window, 12h/24h). text-cleaner/line-break-formatter/random-number checked not SAME. 1244 tools, sitemap 1390. Production 268e6c45, live-verified PASS 6/6. See `muse changes/164th-changes.md`.

## Batch 165 (2026-12-15) — utils.sbs pack part 15: 6 new tools

fake-address-generator (fictional addresses, India/US/UK, seeded), fake-company-generator (industry name banks, seeded), fake-email-generator (reserved example domains only), fake-phone-generator (555 / 07700 900 fictional ranges), expand-text (contractions + abbreviations to full forms), emoji-adder (keyword-matched sentence emoji). random-name/username-generator/shorten-content/emoji-picker/remove-emojis checked not SAME. 1250 tools, sitemap 1396. Production 2db2229c, live-verified PASS 6/6. See `muse changes/165th-changes.md`.

## Batch 166 (2026-12-15) — utils.sbs pack part 16: 6 new tools

job-title-generator (industry + seniority, seeded), team-name-generator (theme + style, seeded), project-name-generator (codename / release / repo slug, seeded), keyword-extractor (words + phrases ranked by frequency), headline-generator (topic + audience + tone), social-bio-generator (name/role/interests, character counts). job-description-builder/team-generator/startup-name-generator/keyword-density-checker/headline-analyzer/instagram-bio-formatter checked not SAME. 1256 tools, sitemap 1402. Production 6da3fc7b, live-verified PASS 6/6. See `muse changes/166th-changes.md`.

## Batch 167 (2026-12-15) — utils.sbs pack part 17: 6 new tools

alt-text-generator (subject/setting/action, 3 options), blog-intro-generator (topic/audience/promise/tone, seeded), conclusion-generator (main point + call to action, seeded), resume-bullet-generator (role/achievement/result/skills, seeded), linkedin-headline-generator (role/specialty/audience/value, character counts), writing-prompt-generator (genre + theme, seeded). blog-outline-generator/essay-writer/cover-letter-generator/linkedin-post-generator/story-generator checked not SAME. 1262 tools, sitemap 1408. Production f7969279, live-verified PASS 6/6. See `muse changes/167th-changes.md`.

## Batch 168 (2026-12-15) — utils.sbs pack part 18: 6 new tools

mission-statement-generator (company/audience/purpose/value, seeded), elevator-pitch-generator (product/audience/problem/benefit/proof, seeded), product-description-generator (product/audience/feature/material, tone), email-subject-generator (topic/audience/benefit, character counts), call-to-action-generator (button/banner/link), ad-copy-generator (headline + body, seeded). business-slogan-generator/email-subject-preview/google-ads-preview checked not SAME. 1268 tools, sitemap 1414. Production 9e7dfc4a, live-verified PASS 6/6. See `muse changes/168th-changes.md`.

## Batch 169 (2026-12-15) — utils.sbs pack part 19: 6 new tools

proposal-generator (client/service/outcome/price/timeline, 5 sections), reddit-title-generator (story/question/discussion, character counts), pinterest-description-generator (keywords worked in, 500-char counts), youtube-description-generator (hook/contents/chapters/links, 3 versions), seo-title-generator (keyword-first, brand suffix, 60-char check), email-rewriter (formal/friendly/concise whole-email rewrite). proforma-invoice/instagram-caption-generator/headline-generator/meta-description-generator/sentence-rewriter checked not SAME. 1274 tools, sitemap 1420. Production 7dd5e42f, live-verified PASS 6/6 after example fix. See `muse changes/169th-changes.md`.

## Batch 170 (2026-12-15) — utils.sbs pack part 20: 6 new tools

tiktok-caption-writer (hooks + hashtags, character counts), youtube-tag-generator (500-char limit), seo-title-checker (pixel width, truncation, keyword position, score), seo-meta-checker (pixel width, keyword, CTA, score), invoice-total-calculator (discount, tax, fee), random-decimal-generator (range, precision, seeded). tiktok-script-generator/youtube-title-tag-optimizer/seo-title-generator/meta-description-generator/invoice-generator/random-number checked not SAME. 1280 tools, sitemap 1426. Production f9263460, live-verified PASS 6/6. See `muse changes/170th-changes.md`.

## Batch 171 (2026-12-15) — utils.sbs pack part 21: 6 new tools

css-filter-generator (9 filter functions, neutral values omitted, live preview), base32-decoder (RFC 4648, padding optional), html-entity-encoder (named/decimal/hex), sort-words (A-Z/Z-A/length, dedupe), random-emoji-generator (seeded, by category), online-notepad (autosaved, counts, .txt download). css-shadow/sepia-filter/base32-encoder/html-decode/sort-lines/emoji-picker/meeting-notes-formatter checked not SAME. 1286 tools, sitemap 1432. Production 28429afa, live-verified PASS 6/6. See `muse changes/171st-changes.md`.

## Batch 172 (2026-12-15) — utils.sbs pack part 22: 6 new tools

reverse-words (per line or whole text), random-yes-no (seeded best-of flips), youtube-timestamp-link (share/watch/embed start-at links), split-text (numbered parts by words/chars/lines), text-randomizer (seeded word/character shuffle), faq-schema-generator (Q:/A: blocks to FAQPage JSON-LD). reverse-text/random-picker/youtube-timestamp-chapters/thread-splitter/shuffle-lines/schema-jsonld-generator checked not SAME; team-picker/html-entity-reference caught as duplicates of team-generator/special-character-picker and replaced pre-documentation. 1292 tools, sitemap 1438. Production 4c8b776a, live-verified PASS 6/6. See `muse changes/172nd-changes.md`.

## Batch 173 (2026-12-15) — utils.sbs pack part 23: 6 new tools

workdays-calculator (weekdays between dates + add workdays), finish-time-calculator (start + work + break), box-shadow-generator (live preview CSS), cmyk-converter (CMYK/RGB/hex both ways), json-to-javascript (runnable object literal), screen-ruler (calibratable cm ruler). date-difference/duration-calculator/border-radius/json-to-typescript checked not SAME; BMR/TDEE/add-days/css-button/salary-hourly skipped as already covered. 1298 tools, sitemap 1444. Production 0b20e611, live-verified PASS 6/6. See `muse changes/173rd-changes.md`.

## Batch 174 (2026-12-15) — utils.sbs pack part 24: 6 new tools

gzip-compress (text/file to .gz), gzip-decompress (.gz or base64 back to the original), create-tar (ustar archive from text entries + files), extract-tar (.tar/.tar.gz listing + per-file download, real sample), file-splitter (numbered .part001 pieces), file-joiner (parts back to the original). zip tools checked ZIP-only; csv/subtitle splitters and merge-text-files checked not SAME. 1304 tools, sitemap 1450. Production c83a56a7, live-verified PASS 6/6. See `muse changes/174th-changes.md`.

## Batch 175 (2026-12-15) — utils.sbs pack part 25: 6 new tools

tar-to-zip (.tar/.tar.gz to .zip, own CRC32/ZIP writer), zip-to-tar (.zip stored+deflated to ustar .tar), csv-to-xlsx (real OOXML workbook, numbers kept), xlsx-to-json (header row as keys, shared strings + inline text), file-info (real type from signature bytes, size, SHA-256, preview), quote-estimate-generator (line items, discount then tax, validity). json-to-xlsx dropped pre-build: json-to-excel is SAME. 1310 tools, sitemap 1456. Production ff4f3b53, live-verified PASS 6/6. See `muse changes/175th-changes.md`.

## Batch 176 (2026-12-15) — utils.sbs pack part 26: 6 new tools

subtitle-case-converter (cue text case only, timestamps untouched), text-encoding-converter (UTF-8/UTF-16/ISO-8859-1/Windows-1252 bytes, hex, base64), secret-scanner (report-only leaked-key scan with line numbers), essay-outline-generator (thesis + points to full outline), tint-shade-generator (tint/shade scales + CSS variables), writing-title-generator (title ideas by form). subtitle-shifter/document-outline dropped pre-deploy: duplicates of subtitle-editor/heading-analyzer. 1316 tools, sitemap 1463. Production ea22b502, live-verified PASS 6/6. See `muse changes/176th-changes.md`.

## Batch 177 (2026-12-15) — utils.sbs pack part 27: 6 new tools

base64-to-image (decode to image, type/dimensions from bytes, preview), base64-to-pdf (header/version/pages checked, sample), audio-to-base64 (playable preview, sample tone), pdf-to-base64 (header verified, sample), words-to-number (lakh/crore + million/billion, Indian/Western grouping), date-formatter (ISO/US/European/long/RFC 2822/Unix + custom pattern). html-entity-reference dropped pre-deploy: special-character-picker already covers it. 1322 tools, sitemap 1469. Production 16f31bae, live-verified PASS 6/6. See `muse changes/177th-changes.md`.

## Batch 178 (2026-12-15) — utils.sbs pack part 28: 6 new tools

base64-to-audio (format from bytes, playable preview), mode-calculator (frequency table, mean/median, no-mode handled), energy-converter (J/cal/kWh/BTU/eV), pressure-converter (psi/bar/kPa/atm/mmHg), power-converter (W/kW/hp/PS/BTU/h), fraction-to-decimal (repeating digits in brackets, percent, mixed form). 1328 tools, sitemap 1475. Production bbf00a7c, live-verified PASS 6/6. See `muse changes/178th-changes.md`.

## Batch 179 (2026-12-16) — utils.sbs pack part 29: 6 new tools

force-converter (N/kgf/lbf/kip/dyne), torque-converter (N·m/lbf·ft/kgf·m), frequency-converter (Hz/kHz/MHz/GHz/rpm/rad/s), fuel-economy-converter (mpg US/UK, L/100km, km/L — reciprocal, via L/100km), acceleration-converter (m/s²/g/ft/s²/Gal), density-converter (kg/m³/g/cm³/kg/L/lb/ft³). BMR/TDEE skipped, calorie-calculator covers them. 1334 tools, sitemap 1481. Production bc680d43, live-verified PASS 6/6. See `muse changes/179th-changes.md`.

## Batch 180 (2026-12-16) — utils.sbs pack part 30: 6 new tools

tshirt-mockup, book-cover-mockup, business-card-mockup, billboard-mockup, packaging-box-mockup, tote-bag-mockup — one native canvas scene renderer, built-in sample design or uploaded artwork, PNG download. social-font-generator skipped, fancy-text-generator covers it. 1340 tools, sitemap 1487. Production e36ae15a, live-verified PASS 6/6. See `muse changes/180th-changes.md`.

## Batch 181 (2026-12-16) — utils.sbs pack part 31: 6 new tools

app-store-screenshot-mockup, play-store-screenshot-mockup, desktop-monitor-mockup, dual-monitor-mockup, poster-wall-mockup, tablet-mockup — extended the batch-180 native canvas scene renderer, built-in sample design or uploaded artwork, PNG download. x/linkedin/instagram post mockups skipped (post-mockup covers them), youtube-thumbnail-mockup skipped (youtube-thumbnail-previewer covers it), browser-window-mockup skipped (browser-mockup covers it). 1346 tools, sitemap 1493. Production a80f2ba3, live-verified PASS 6/6. See `muse changes/181st-changes.md`.

## Batch 182 (2026-12-16) — utils.sbs pack part 32: 6 new tools

polaroid-frame, instagram-story-mockup, ringtone-maker, audio-equalizer, caption-generator, story-starter-generator — all on-device with built-in samples, PNG/WAV/text export. color-eyedropper/compare-files/youtube-thumbnail-grabber/handle-generator/hashtag-set-generator/grammar-cleanup skipped (image-color-picker/file-compare/youtube-thumbnail-downloader/username-generator/hashtag-generator/grammar-fixer cover them). 1352 tools, sitemap 1499. Production 6eb6f202, live-verified PASS 6/6. See `muse changes/182nd-changes.md`.

## Batch 183 (2026-12-16) — utils.sbs pack part 33: 6 new tools

twitter-card-generator, team-picker, fake-name-generator, vintage-photo, unicode-lookup, youtube-title-generator — all on-device with built-in samples, PNG/text export. excel-viewer/pdf-form-fields/document-outline/shorten-text/article-outline-generator/social-text-cleaner skipped (xlsx-viewer/fill-pdf-form/heading-analyzer/shorten-content/blog-outline-generator/text-cleaner cover them). 1358 tools, sitemap 1505. Production b351ca95, live-verified PASS 6/6. See `muse changes/183rd-changes.md`.

## Batch 184 (2026-12-16) — utils.sbs pack part 34: 6 new tools

subtract-days-from-date, password-strength-checker, wifi-password-generator, file-to-base64, html-entity-reference, csv-column-stats — all on-device with built-in samples, text export. add-days-to-date/bmr-calculator/tdee-calculator/median-calculator/bulk-rename/handle-generator/post-mockups skipped (add-days/calorie-calculator/mode-calculator/batch-rename/username-generator/post-mockup cover them). 1364 tools, sitemap 1511. Production f381a848, live-verified PASS 6/6. See `muse changes/184th-changes.md`.

## Batch 185 (2026-12-16) — utils.sbs pack part 35: 6 new tools

docx-to-html, email-qr-code, pdf-page-count, images-to-video, docx-to-text, text-to-docx — all on-device with built-in samples, HTML/PNG/WebM/text/DOCX export. csv-pivot/query-string-to-json/curl-to-fetch/hreflang/clamp/rem-to-px/number-lines/invisible-character/file-checksum/excel-viewer/css+html-beautifier/tone-analyzer/salary-hourly/random-token/subtitle-shifter/add-blank-page skipped (covered under other names); color-eyedropper/document-outline removed pre-deploy as already judged SAME in batches 182/183. 1370 tools, sitemap 1517. Production fd6684da, live-verified PASS 6/6. See `muse changes/185th-changes.md`.

## Batch 186 (2026-12-16) — devykit/utils.sbs/oddsockit pack: 6 new tools

compress-image-to-size, image-grid-splitter, code-playground, pdf-form-fields, string-escape, salary-converter — all on-device with built-in samples, JPG/ZIP/HTML/JSON/text export. Oddsockit pdf-* set skipped (booklet/n-up inside multiple-pages-per-sheet, interleave = alternate-mix-pdf, margins inside crop-resize-pdf, fonts/attachments/structure/version/word-counter inside pdf-size-analyzer). 1376 tools, sitemap 1523. Production b30079c8, live-verified PASS 6/6. See `muse changes/186th-changes.md`.

## Batch 187 (2026-12-16) — brokefounder pack: 6 new tools

csv-viewer, bulk-find-and-replace, beta-invite-code-generator, accessibility-checklist, business-model-canvas, calendar-analyzer — all on-device with built-in samples, CSV/text/Markdown export. Most brokefounder slugs skipped as already covered under other names (csv-deduplicator = csv-duplicates, hidden-character-finder = invisible-characters, hourly-rate = freelance-rate-calculator, chart-maker = bar-chart-generator, code-screenshot = code-to-image). 1382 tools, sitemap 1529. Production 9c3e63c1, live-verified PASS 6/6. See `muse changes/187th-changes.md`.

## Batch 188 (2026-12-16) — brokefounder pack 2: 6 new tools

ad-budget-planner, a-b-test-plan-template, bank-statement-categorizer, canned-responses-library, competitor-comparison-table, cold-email-checker — all on-device with built-in samples, CSV/Markdown/text export. Covered slugs skipped (working-days = business-days, profile-picture-maker = avatar-maker, image-compare = before-and-after, cpc/cpm/roas = ad-metrics). 1388 tools, sitemap 1535. Production 1d1c981b, live-verified PASS 6/6. See `muse changes/188th-changes.md`.

## Batch 189 (2026-12-16) — brokefounder pack 3: 6 new tools

cold-email-sequence-builder, build-in-public-card-maker, team-capacity-planner, changelog-page-generator, link-preview-simulator, line-tools — all on-device with built-in samples, Markdown/SVG/CSV/HTML/text export. Covered slugs skipped (social-character-counter = character-counter-for-every-platform, spacing-calculator = spacing-scale, url-parser = link-inspector, pem-cert-inspector = ssl-certificate-decoder). 1394 tools, sitemap 1541. Production ce5c7cc6, live-verified PASS 6/6. See `muse changes/189th-changes.md`.

## Batch 190 (2026-12-16) — brokefounder pack 4 + utils.sbs gaps: 6 new tools

enps-calculator, bootstrapped-vs-vc-outcome, avatar-maker, remove-empty-rows, html-to-text, toggle-case-converter — all on-device with built-in samples, CSV/SVG/text export. PARTIAL gaps only (nps-calculator has no team breakdown, cap-table shows ownership not exit proceeds, csv-cleaner only dedupes, strip-html-tags drops structure). code-screenshot/document-outline built first, caught as duplicates (code-to-image / heading-analyzer), removed and replaced. 1400 tools, sitemap 1547. Production 2a09cab1, live-verified PASS 6/6. See `muse changes/190th-changes.md`.

## Batch 191 (2026-12-16) — brokefounder + utils.sbs gaps: 6 new tools

ad-metrics-calculator, churn-calculator, lorem-sentences-generator, random-token-generator, social-post-formatter, readability-improver — all on-device with built-in samples. PARTIAL gaps only (single-metric ad calculators, SaaS churn tool has no GRR/NRR, lorem-ipsum has no sentence count, readability checker only scores). 1406 tools, sitemap 1553. Production 6b970570, live-verified PASS 6/6. See `muse changes/191st-changes.md`.

## Batch 192 (2026-12-16) — toffeekit gaps: 6 new tools

bingo-card-generator, clip-path-generator, css-grid-generator, css-loader-generator, late-fee-calculator, recipe-scaler — all on-device with built-in samples, text/CSS export. Genuinely missing by function (no bingo maker, no clip-path/grid/loader CSS generators, invoice tools do not compute late fees, no recipe quantity scaler). 1412 tools, sitemap 1559. Production 49599ce9, live-verified PASS 6/6. See `muse changes/192nd-changes.md`.

## Batch 193 (2026-12-16) — toffeekit gaps: 6 new tools

bingo-caller, secret-santa-generator, oven-temperature-converter, shoe-size-converter, percent-error-calculator, compare-two-lists — all on-device with built-in samples. Genuinely missing by function (cards but no caller, team splits but no secret-santa pairing, no fan/gas-mark oven scales, no shoe sizes, percentage-change is not percent error, text-diff is ordered not set membership). 1418 tools, sitemap 1565. Production 002a8aa1, live-verified PASS 6/6. See `muse changes/193rd-changes.md`.

## Batch 194 (2026-12-16) — toffeekit gaps: 6 new tools

rock-paper-scissors, determinant-calculator, sig-fig-calculator, scientific-notation-converter, rounding-calculator, system-of-equations-calculator — all on-device with built-in samples. Genuinely missing by function (no RPS game, planning matrices are not a determinant, no sig-fig counter, no scientific-notation converter, round-sizing is fundraising not number rounding, quadratic solver is not a linear system). 1424 tools, sitemap 1571. Production 827841ba, live-verified PASS 6/6. See `muse changes/194th-changes.md`.

## Batch 195 (2026-12-16) — toffeekit gaps: 6 new tools

apr-calculator, capital-gains-tax-calculator, decimal-to-fraction, derivative-calculator, engagement-rate-calculator, stock-average-calculator — all on-device with built-in samples. Genuinely missing by function (no fee-inclusive APR solver, no capital-gains-by-holding-period tax, fraction-to-decimal is the opposite direction, no derivative tool, no engagement rate, stock options are not average cost). 1430 tools, sitemap 1577. Production 66ef69ab, live-verified PASS 6/6. See `muse changes/195th-changes.md`.

## Batch 196 (2026-12-16) — toffeekit gaps: 6 new tools

integral-calculator, 401k-calculator, roth-ira-calculator, variance-calculator, paycheck-calculator, pay-stub-generator — all on-device with built-in samples. Genuinely missing by function (no integral tool, no employer-match 401(k), no Roth IRA, no population/sample variance working, no paycheck or pay-stub tool). 1436 tools, sitemap 1583. Production 52506456, live-verified PASS 6/6. See `muse changes/196th-changes.md`.

## Batch 197 (2026-12-16) — toffeekit gaps: 6 new tools

matrix-calculator, graphing-calculator, cube-root-calculator, square-root-calculator, equation-solver, volume-calculator — all on-device with built-in samples. Genuinely missing by function (determinant is not matrix arithmetic, no function plotter, no dedicated cube/square root with simplified radical, quadratic/system solvers are not a single linear equation, cone/pyramid/capsule volume was missing). 1442 tools, sitemap 1589. Production 79d02e18, live-verified PASS 6/6. See `muse changes/197th-changes.md`.

## Batch 198 (2026-12-16) — toffeekit gaps: 6 new tools

area-calculator, cd-calculator, harvard-referencing-generator, student-loan-calculator, test-data-generator, todo-list — all on-device with built-in samples. Genuinely missing by function (area-converter is units only, no CD tool, citation generator has no Harvard, generic loan calculator has no in-school accrual, fake generators make single values not seeded row sets, no to-do list). 1448 tools, sitemap 1595. Production d03fc1d2, live-verified PASS 6/6. See `muse changes/198th-changes.md`.

## Batch 199 (2026-12-16) — toffeekit gaps: 6 new tools

habit-tracker, goal-tracker, daily-planner, weekly-planner, checklist-maker, online-sticky-notes — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no habit tracker, savings-goal is finance-only, no time-block daily planner, content-planner is a posting calendar, existing checklists are fixed topic lists not a maker, notepad is a single note not a sticky board). 1454 tools, sitemap 1601. Production d150a610, live-verified PASS 6/6. See `muse changes/199th-changes.md`.

## Batch 200 (2026-12-16) — toffeekit gaps: 6 new tools

mind-map-maker, would-you-rather, sgpa-to-cgpa, weighted-gpa-calculator, cumulative-gpa-calculator, json-repair — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no mind-map or would-you-rather tool, SGPA→CGPA conversion absent, no Honors/AP weighting or cumulative projection in the GPA tools, JSON tools validated but never repaired). random-team-generator was caught as a duplicate of team-generator before deploy and swapped out. 1460 tools, sitemap 1607. Production a1902884, live-verified PASS 6/6. See `muse changes/200th-changes.md`.

## Batch 201 (2026-12-16) — competitor gaps: 6 new tools

social-media-image-sizes, days-until-holidays, weighted-grade-calculator, remove-text-formatting, percentage-to-cgpa, investment-calculator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no image-size reference, no holiday countdown calendar, grade-calculator only averages, Markdown/HTML formatting removal absent, percentage→CGPA reverse direction absent, lumpsum/SIP each cover only half of investment projection). 1466 tools, sitemap 1613. Production 9210923f, live-verified PASS 6/6. See `muse changes/201st-changes.md`.

## Batch 202 (2026-12-16) — competitor gaps: 6 new tools

htaccess-generator, nginx-config-generator, license-generator, resignation-letter-generator, rent-receipt-generator, epf-calculator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (full .htaccess and Nginx server-block builders absent — only redirect/CSP snippets existed; no LICENSE generator, resignation letter, HRA rent receipt, or EPF/EPS projection). 1472 tools, sitemap 1619. Production bfe1b7d3, live-verified PASS 6/6. See `muse changes/202nd-changes.md`.

## Batch 203 (2026-12-16) — competitor gaps: 6 new tools

dockerfile-generator, docker-compose-generator, systemd-service-generator, github-actions-generator, editorconfig-generator, tsconfig-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (docker-run converter only converts an existing command; no Dockerfile, from-scratch Compose, systemd unit, GitHub Actions workflow, .editorconfig or tsconfig generator existed). 1478 tools, sitemap 1625. Production c3f6bd62, live-verified PASS 6/6. See `muse changes/203rd-changes.md`.

## Batch 204 (2026-12-16) — competitor gaps: 6 new tools

makefile-generator, prettier-config-generator, eslint-config-generator, gitattributes-generator, kubernetes-deployment-generator, gitlab-ci-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no Makefile, Prettier, ESLint, .gitattributes, Kubernetes manifest or GitLab CI generator existed). 1484 tools, sitemap 1631. Production 6bba7342, live-verified PASS 6/6. See `muse changes/204th-changes.md`.

## Batch 205 (2026-12-16) — competitor gaps: 6 new tools

apache-config-generator, caddyfile-generator, vite-config-generator, tailwind-config-generator, dependabot-config-generator, codeowners-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no Apache virtual-host, Caddyfile, Vite config, Tailwind config, Dependabot config or CODEOWNERS generator existed). 1490 tools, sitemap 1637. Production e262093a, live-verified PASS 6/6. See `muse changes/205th-changes.md`.

## Batch 206 (2026-12-16) — competitor gaps: 6 new tools

webpack-config-generator, babel-config-generator, jest-config-generator, playwright-config-generator, rollup-config-generator, pm2-config-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no webpack, Babel, Jest, Playwright, Rollup or PM2 config generator existed). 1496 tools, sitemap 1643. Production 723913b9, live-verified PASS 6/6. See `muse changes/206th-changes.md`.

## Batch 207 (2026-12-16) — competitor gaps: 6 new tools

cypress-config-generator, vitest-config-generator, storybook-config-generator, nextjs-config-generator, nuxt-config-generator, svelte-config-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no Cypress, Vitest, Storybook, Next.js, Nuxt or SvelteKit config generator existed). 1502 tools, sitemap 1649. Production 3c614fb8, live-verified PASS 6/6. See `muse changes/207th-changes.md`.

## Batch 208 (2026-12-16) — competitor gaps: 6 new tools

astro-config-generator, vercel-config-generator, netlify-config-generator, firebase-config-generator, postcss-config-generator, stylelint-config-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no Astro, Vercel, Netlify, Firebase, PostCSS or Stylelint config generator existed). 1508 tools, sitemap 1655. Production b50fa4de, live-verified PASS 6/6. See `muse changes/208th-changes.md`.

## Batch 209 (2026-12-16) — competitor gaps: 6 new tools

gatsby-config-generator, hugo-config-generator, jekyll-config-generator, eleventy-config-generator, docusaurus-config-generator, mkdocs-config-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no Gatsby, Hugo, Jekyll, Eleventy, Docusaurus or MkDocs config generator existed). 1514 tools, sitemap 1661. Production b953a474, live-verified PASS 6/6. See `muse changes/209th-changes.md`.

## Batch 210 (2026-12-16) — competitor gaps: 6 new tools

angular-config-generator, remix-config-generator, terraform-config-generator, ansible-playbook-generator, vagrantfile-generator, fly-toml-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no Angular, Remix, Terraform, Ansible, Vagrant or Fly.io config generator existed). 1520 tools, sitemap 1667. Production b6fd5489, live-verified PASS 6/6. See `muse changes/210th-changes.md`.

## Batch 211 (2026-12-16) — competitor gaps: 6 new tools

railway-config-generator, render-yaml-generator, procfile-generator, helm-chart-generator, kustomize-generator, pulumi-config-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no Railway, Render, Procfile, Helm, Kustomize or Pulumi config generator existed). 1526 tools, sitemap 1673. Production a60b71fa, live-verified PASS 6/6. See `muse changes/211th-changes.md`.

## Batch 212 (2026-12-16) — competitor gaps: 6 new tools

circleci-config-generator, travis-ci-generator, azure-pipelines-generator, bitbucket-pipelines-generator, jenkinsfile-generator, drone-ci-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no CircleCI, Travis CI, Azure Pipelines, Bitbucket Pipelines, Jenkinsfile or Drone CI config generator existed). 1532 tools, sitemap 1679. Production 75050d04, live-verified PASS 6/6. See `muse changes/212th-changes.md`.

## Batch 213 (2026-12-16) — competitor gaps: 6 new tools

buildkite-pipeline-generator, appveyor-config-generator, woodpecker-ci-generator, concourse-pipeline-generator, gitpod-config-generator, devcontainer-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no Buildkite, AppVeyor, Woodpecker, Concourse, Gitpod or devcontainer config generator existed). 1538 tools, sitemap 1685. Production a4b61ae5, live-verified PASS 6/6. See `muse changes/213th-changes.md`.

## Batch 214 (2026-12-17) — competitor gaps: 6 new tools

tekton-pipeline-generator, argo-workflows-generator, skaffold-generator, tiltfile-generator, garden-config-generator, devspace-generator — all on-device with built-in samples, saved in the browser only. Genuinely missing by function (no Tekton, Argo Workflows, Skaffold, Tiltfile, Garden or DevSpace config generator existed). 1544 tools, sitemap 1691. Production 2267de5c, live-verified PASS 6/6. See `muse changes/214th-changes.md`.
