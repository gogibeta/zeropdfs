# Batch 189 — brokefounder pack 3: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 20 min (last beat 2026-12-16 07:12 IST,
batch 188), checked 07:32 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program.

Dedupe by function against our 1388 tools: social-character-counter
already covers character-counter-for-every-platform, spacing-calculator
already builds the spacing scale, url-parser covers link-inspector,
pem-cert-inspector covers ssl-certificate-decoder, css-pattern-generator
covers background-pattern-generator — all skipped, not duplicated.
Six PARTIAL gaps, building only the missing part, in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device with a
built-in sample:

- **cold-email-sequence-builder** — multi-step sequence with send days and fill-in personalisation across every step, Markdown export.
- **build-in-public-card-maker** — milestone metric card, 1200 × 630 SVG download.
- **team-capacity-planner** — focus-hour capacity from hours + focus %, against planned work, CSV export.
- **changelog-page-generator** — standalone changelog HTML page grouped by version.
- **link-preview-simulator** — X / LinkedIn / Slack / WhatsApp unfurl cards with per-platform truncation and warnings.
- **line-tools** — chained line pipeline: trim, remove empties/duplicates, sort, reverse, number.

1394 tools total.

## Proof
- Build exit 0 (3001 pages, sitemap 1541), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (ColdEmailSequenceTool189 /
  BuildInPublicCardTool189 / TeamCapacityTool189 /
  ChangelogPageTool189 / LinkPreviewTool189 / LineToolsTool189 and the
  EX189 constants) in the built chunks. All 6 pages in dist and sitemap.
- First deploy 6568ec78 live check FAILED 6/6 ("This tool is not
  available") — the switch cases had been inserted into the first
  `default:` in the file (the string-escape switch), not the DevRel
  tool switch. Fixed by anchoring on the unique unavailable-tool
  default, rebuilt, redeployed production ce5c7cc6.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  "Sequence ready — 4 emails over 14 days, first send Day 0, last Day
  14", "Card ready — $12,400 MRR for Acme Analytics, 1200 × 630 SVG",
  "Capacity ready — 172 focus hours over 2 weeks from 4 people, 150
  planned (87%)", "Changelog page ready — 5 entries across 2 releases
  for Acme, standalone HTML", "Previews ready — 4 platforms, title 45
  chars, description 109 chars, 0 warnings", "Lines processed — 6 lines
  in, 3 lines out, 3 removed". (First load of tool 1 briefly showed the
  old cached chunk; reloads mounted correctly.)
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
