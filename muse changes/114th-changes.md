# Batch 114 — brokefounder pack part 8: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 32 min (last beat 2026-12-14 03:45 IST,
batch 113), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe; GitHub todo.md verified byte-identical
to local before building).

Dedupe by function against our 962 tools + slugAliases: anti-dilution
(down-round conversion price) is a different tool from plain round
dilution; palette-generator / dark-mode palette do not produce a token
system; json-schema / schema-jsonld do not draw ER diagrams. Six
genuinely missing tools built in `src/tools/DevRelTools.tsx`
(module `zp-devrel`):

- **data-room-checklist** — 31 seed documents in 7 sections (company
  and legal, cap table and equity, financials, metrics and customers,
  product and tech, team and HR, IP and contracts), each with why it
  matters; Series A adds 12 marked extras (43 total). Have it / in
  progress / not needed (not needed leaves the total), ready %,
  next-up item, per-section bars, show-why and hide-done toggles, edit /
  delete / add your own per section, company name, copy + download
  Markdown, clear statuses, reset; marks saved in this browser only.
- **database-schema-visualizer** — SQL (PostgreSQL/MySQL/SQLite) and
  DBML parsing: CREATE TABLE, inline REFERENCES, FOREIGN KEY clauses,
  ALTER TABLE ADD FOREIGN KEY, composite PKs, unique columns, quoted
  and schema-qualified names; DBML Table blocks, inline refs, Ref lines
  (>, <, -, <>), aliases. ER diagram as SVG: referenced tables left,
  referencing right, unlinked underneath, crow's-foot many / bar one,
  one-to-one when the FK is unique or the whole PK, PK/FK/UQ badges,
  NOT NULL marked, problems list (missing table/column), zoom,
  light/dark diagram, download SVG or PNG, 4 samples.
- **database-size-estimator** — PostgreSQL layout model: 24-byte tuple
  header, per-type alignment (smallint 2, integer/real/date 4,
  bigint/double/timestamp 8, uuid/boolean none), varlena headers
  (1 byte to 126, else 4 aligned), numeric 2 bytes per 4 digits + 3,
  row rounded to 8 + 4-byte line pointer, 8 kB pages, table/index fill
  factors (100/90 defaults), max 291 rows/page, B-tree entry 8 + key
  rounded to 8 + 4, branch pages 70%, metapage. Per-table rows +
  growth, columns and indexes as text (SQL column lines and aliases
  work), bytes/row with padding and widest-first saving, TOAST note,
  today / 12 / 24 / 36 months, growth bars, by-table and by-index
  tables, every-6-months table, copy summary + CSV, SaaS/shop examples.
- **decision-matrix** — weighted criteria (only shares count), options
  scored 1–10, ranking, close-call stamp under 0.5 points, tipping
  point per criterion (the single weight that ties the winner, others
  fixed) with the smallest flip called out, add/remove criteria and
  options, 3 examples, copy results + CSV.
- **design-tokens-generator** — primary/secondary/neutral colours
  (4 presets) to 11-step 50–950 scales built in OKLCH with the exact
  colour on its closest step (dotted), spacing scale, radii, modular
  type scale (8 ratios, line height easing 1.5 to 1.1), soft/hard
  shadows, font stack, live specimen, swatches, 76 tokens total;
  exports CSS variables, Tailwind v4 @theme, Tailwind v3 config and
  W3C tokens JSON, in OKLCH or HEX.
- **dilution-calculator** — ownership today, raise, pre-money
  valuation, new option pool (carved out pre-money), USD/EUR/GBP,
  post-money, investors' share, new stake, relative dilution, paper
  value before/after, ownership split bar (you / others / investors /
  pool), impossible-input warning, 3 examples, copy results.

968 tools total.

## Proof
- Build exit 0 (2144 pages, sitemap 1114), harden exit 0, bare-name 0
  for DataRoomTool / SchemaVizTool / DbSizeTool / DecisionMatrixTool /
  DesignTokensTool / DilutionTool / parseSchema / parseDbColumn /
  dbRowLayout / tokenScale / hexToOklch / oklchToHex in
  DevRelTools.DU_FtiG5.js. All 6 pages in dist and sitemap.
- Deployed production 6dfe4cc8; zeropdf.cv serves the same
  DevRelTools.DU_FtiG5.js chunk as the local build (fetched and
  checked). Cloud browser live check with cache-busting, defaults
  only: data room 31 documents, ready 0%, 0 of 31, next up pitch deck,
  Company and legal 0 of 4, Cap table 0 of 6; schema Tables 7 /
  Columns 34 / Relations 9 / Problems 0 with all 7 table names drawn;
  database size 42.3 GB at 36 months, 4.2 GB today, users 356
  bytes/row, events 308 bytes/row (defaults also recomputed in Python:
  3.5 GB tables + 723 MB indexes today, 35.3 + 7.0 GB at 36 months);
  decision matrix Close call, Agencies 7.00, Freelancers 6.70, smallest
  flip raise Ability to pay 25 to above 55.0 (the check brief wrongly
  expected 30.0 — my arithmetic error; (525-470)/(8-7) = 55, so the
  tool is right); tokens 76, scales 50–950, 5xl 61px, xs 10px,
  --color-primary-50 oklch export; dilution 45.0%, investors 10.0%,
  post-money $5,000,000, worth $2,250,000. PASS 6/6.
