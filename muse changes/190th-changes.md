# Batch 190 — brokefounder pack 4 + utils.sbs gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 26 min (last beat 2026-12-16 07:52 IST,
batch 189), checked 08:17 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program; todo fetched from GitHub
(gogibeta/zeropdfs) and matched the local copy.

Dedupe by function against our 1394 tools: nps-calculator is a single
generic score (no team breakdown or response rate), cap-table-simulator
shows ownership not founder exit proceeds, profile-picture-maker crops
a photo (no initials avatar), csv-cleaner only drops duplicate rows
(empty rows/columns stay), strip-html-tags mashes text into one block
(no structure or link URLs), case-converter has no alternating/inverse
mode. Six PARTIAL gaps, building only the missing part, in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device with a
built-in sample:

- **enps-calculator** — employee NPS by team with response rates, band and CSV export.
- **bootstrapped-vs-vc-outcome** — founder take-home bootstrapping at 100% vs a diluted VC exit, with the break-even exit valuation.
- **avatar-maker** — initials avatar (circle/rounded/square), SVG download at any size.
- **remove-empty-rows** — drop fully empty CSV rows and columns.
- **html-to-text** — structure-preserving HTML to plain text: paragraphs, list dashes, link URLs kept.
- **toggle-case-converter** — alternating (aLtErNaTiNg) and inverse case conversion.

1400 tools total.

## Proof
- Build exit 0 (3013 pages, sitemap 1547), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (EnpsTool190 /
  BootstrappedVsVcTool190 / AvatarMakerTool190 / RemoveEmptyRowsTool190 /
  HtmlToTextTool190 / ToggleCaseTool190 and the EX190 constants) in the
  built chunks. All 6 pages in dist and sitemap.
- First cut also built code-screenshot and document-outline; caught as
  duplicates against prior judgments (code-screenshot = code-to-image,
  batch 187; document-outline = heading-analyzer, batches 182/183/185),
  removed and replaced with remove-empty-rows + html-to-text, rebuilt
  and redeployed. One deploy attempt failed with a Cloudflare 502 on
  asset upload; retry succeeded.
- Live check then found the remove-empty-rows example wrong (its
  "notes" header made that column non-empty, so 0 columns removed —
  tool correct, example wrong). Example fixed, rebuilt, redeployed
  production 2a09cab1.
- Cloud browser live check with cache-busting, defaults only: PASS 6/6 —
  "eNPS ready — +31 overall (good) from 68 responses across 3 teams,
  81% response rate", "Outcome ready — VC path wins: VC $8,180,000 vs
  bootstrapped $3,660,000 over 7 years; VC needs an exit above
  $14,888,889", "Avatar ready — SS initials on #3a95f5, 512 × 512 circle
  SVG", "CSV cleaned — 2 empty rows and 1 empty columns removed, 4 rows
  × 3 columns left", "Text ready — 26 words extracted, 1 links kept with
  their URLs", "Toggle case ready — 30 letters converted, alternating
  mode".
- Next: competitor dedupe-build (lists nearly exhausted) / toffeekit
  feature gaps.
