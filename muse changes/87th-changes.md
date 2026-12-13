# Batch 87 — GTA Tools XIX: roleplay canvas makers (2026-12-13, watchdog resume)

Heartbeat stale 30 min (10:02 → 10:32 IST), no browser task or subagent
running. GitHub todo.md verified identical to the local copy; top item
(SignValid live positive test) is user-blocked, so resumed the GTA
sequence per the heartbeat: the last 4 roleplay tools, all canvas
makers. Roleplay section is now complete (39/39).

4 new tools (1001 total, 2112 pages, sitemap 1048 URLs) in
`src/tools/GtaRoleplay7Tools.tsx`, drawn natively on canvas with
shared photo upload/zoom/offset, PNG download and clipboard copy.
States, card types, looks, layouts, departments, papers, fields and
export sizes follow the gtatools.net roleplay tools in the CLI
download; all drawing, wording and data banks reimplemented natively.
Paid AI modes not reproduced. Photos never leave the browser.

- **gta-id-card-maker** — Leonida / San Andreas / Vice City (number
  prefix LE/SA/VC follows the state), driver (C), state ID, commercial
  (A · T N), motorcycle (M) and firearms (CCW) cards; name, DOB,
  number, address, sex, height, weight, eyes, hair, issue/expiry,
  organ donor mark, character photo with zoom 50–300% and offsets,
  sample character until one is added, reroll. 2024 × 1276 PNG with
  transparent rounded corners. Fictional prop by design: no barcode,
  stripe, hologram or seal, and ROLEPLAY ID · NOT A GOVERNMENT
  DOCUMENT printed on every export.
- **gta-business-card-maker** — seven looks (Minimalist, Luxury,
  Criminal, Corporate, Department, Vice City, Custom colours), name /
  organisation / title / phone / email / web / tagline / address,
  logo upload or monogram, reroll fills a business that fits the look
  (555 numbers). Front, back or both-sides PNG at 2100 × 1200 per
  side, plus vCard copy and .vcf download.
- **gta-mugshot-generator** — height board with chart + letter-board
  placard + camera stamp, booking sheet (details, charges marked
  felony/misdemeanour, property, remarks, fingerprint strip) and the
  Busted screen; LSPD/BCSO/SASP/VCPD/LCPD with shield/star badges and
  department-prefixed booking numbers, 16 toggleable charges plus
  custom ones, reroll + undo. 1800 × 2400 PNG or clipboard copy.
- **gta-newspaper-maker** — The Weazel News, The LS Meteor, Vice City
  Gazette and LS Confidential, each with its masthead, tagline,
  edition, price, city and weather; random article bank (6 stories),
  every line editable (kicker, headline, byline, lede, body, pull
  quote, side headlines, date line, weather, ad). 1240 px-wide PNG,
  article text copy and .txt download.

Proof: gen-seo exit 0 (sitemap 1048), build exit 0 (2112 pages),
harden 0 leaks, bare-name check clean (the one `rr` hit is minifier
name reuse with definitions present), new pages in dist. Deployed
production `5b45c315`, then layout fixes from the live check
(ID address clipped by the notice band; booking-sheet charges
overlapping the details table; newspaper pull quote overlapping the
ad box; MISDEMEANOUR label touching the prints column; quote
attribution on the box edge) redeployed as `e4715513` and `01e77cce`.
Cloud browser live check 4/4 PASS (state switch changed LE→SA
prefix, Department look loaded the LSPD sample, BCSO switch changed
the booking prefix, Gazette switch changed the weather, rerolls
verified), fix re-checks PASS.

Next GTA batches: create canvas makers (99, shared canvas engine +
presets), compare data (23), maps (6), sell (17) — ~143 tools left.
