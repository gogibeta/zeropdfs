# Muse fixes — 2026-12-05 (batch 7)

Seventh batch: the **Developer & Data family** — 97 tools (79 DEV + 23 Handoff-DEV
minus 5 UNPROVEN). The family was the worst echo-template offender in the
whole audit: three thin router components whose final `else` echoed the input
back under a tool name, so most "tools" did nothing at all. This batch replaces
the echo with real engines and real crypto.

See also the fix-pass plan (`muse changes/batch-4-plan.md`) and the living
audit (`muse changes/your-audit.md`).

## What was there before

- `JellykitDevDataTools.tsx` (jk-dev), `HandoffDataDevTools.tsx` (jk-hdev) and
  `ExtraWasmSeoTools.tsx` (jk-extra): one giant if/else chain each, ending in
  a fallback that echoed the input. `runAction`/`run()` had real branches for
  only a handful of slugs.
- `encrypt-text` / `decrypt-text` / `encrypt-file` / `decrypt-file`: no crypto
  at all — the audit found they "did NO crypto despite promising AES-256"
  (DEV-2). No password field, no ciphertext.
- `hash-generator`: SHA-256 only, one block, no options. `bcrypt`: SHA-256 hex
  labelled "bcrypt" — not a `$2b$` hash at all.
- `totp-generator`: output a random symbol string, not a 6-digit TOTP code.
- `semver-parser` / `semver-calculator` / `sql-insert-generator` / `curl-converter` /
  `git-branch-name` / `github-url-parser` / `gitignore-generator` / `json-path` /
  `json-schema` / `json-to-sql` / `json-unflatten` / `jwt-generator` /
  `query-string-builder` / `utm-builder` / `conventional-commit` / `unicode-*` /
  `xml-*` / `csv-*` / `ip-*` / `cidr-*` / `base32` / `binary` / `ascii` / `octal`:
  all echoed the input verbatim (or returned the input as the "result").
- `csv-sort-filter`: filter tested only the sort column.
- `cron-helper` / `cron-expression-parser`: field breakdown only, no
  plain-English sentence ("Runs every 15 minutes.").
- `yaml-viewer`: echoed the input (its tree printer printed plain `key: value`
  lines, indistinguishable from the input for flat YAML).
- `curl-to-code`: dropped `-H` headers and `-d` body.
- `docker-run-to-docker-compose-converter`: ignored `--name`, service always
  called `app`.
- `geojson-viewer`: pretty-printed JSON only — no map, no feature table.
- `csv-to-parquet`: preview only, no `.parquet` output.
- `duckdb-sql-playground`: query ignored, preview only.
- `aes-256-gcm-vault`: encrypt-only, no decrypt mode.
- `email-signature-builder`: echoed input, no signature fields or preview.
- `graphql-formatter` / `openapi-inspector` / `json-to-xml` / `xml-to-json` /
  `cron-next-runs` / `csv-sql-filter`: echoed input.
- `emoji-picker`: 24-emoji grid, no search despite "search + copy".
- `svg-placeholder-generator`: height 300 instead of the requested 400, no
  fields or preview.
- `ulid-generator`: generated valid ULIDs but ignored input, no decode.
- `bip39-generator`: generated 12 words but ignored input, no validity check.
- `phone-parser-and-formatter`: echoed input unchanged.
- `string-obfuscator`: middle-star masking only, no ROT mode despite the title.
- `list-converter`: echoed input. `math-evaluator`: "2+3*4" →
  "Sanitized Expression: 2+3*4", never computed 14.
- `toml-to-yaml` / `yaml-to-toml`: echoed the TOML/YAML back unchanged.
- `ascii-text-drawer`: echoed "HI", no FIGlet art.

## What changed

### New shared engine — `src/lib/devEngine2.ts` (~50 KB) + `src/lib/bip39Words.ts`

One engine behind all three DEV components, node-verified (esbuild bundle +
smoke test) before any wiring:

- CSV: `parseCsv` / `rowsToCsv` / `csvEscape`, `inferSqlType` / `sqlLiteral`,
  `csvToSql`, `csvAnalyze`, `csvValidate`.
- Encodings: `base32Encode` / `base32Decode`, `textToBinary` /
  `binaryToText`, `asciiTable`, `codePointTable`, `unicodeConvert`, `b64uEncode`.
- Network: `ipToInt` / `intToIp`, `subnetInfo`, `cidrSplit`, `ipRangeToCidr`,
  `ipv6Info`.
- Semver: `semverParse` / `semverCompare` / `semverBump`.
- JSON: `jsonToSql`, `unflattenJson`, `jsonSchemaFrom`, `jsonPathQuery`
  (subset: `$.a.b`, `[i]`, `[*]`, `..key`), `jsonToXml` / `xmlToJson`
  (DOMParser), `flattenJson` in `dataDevEngine.ts` fixed to flatten arrays
  with `[i]` indices.
- Text/code: `slugifyBranch`, `parseGithubUrl`, `gitignoreFor`,
  `formatXml` / `validateXml`, `formatHtml` / `minifyHtml`,
  `decodeHtmlEntities`, `queryStringBuild`, `parseQueryString`, `utmBuild`,
  `parseCurl` / `curlToCode` / `httpieCommand`, `evaluateMath` (recursive
  descent: `+ − * / % ^` parens, `sqrt`/`abs`/`sin`/`cos`/`tan`/`log`/`ln`/
  `exp`/`floor`/`ceil`/`round`, `pi`/`e`), `parseCron` / `cronExplain` /
  `cronNextRuns` / `cronPlainEnglish`, `totpCode` (RFC 6238, HMAC-SHA1),
  `parseToml` / `toToml`, `yamlTreeLines`, `formatGraphql`, `inspectOpenApi`,
  `parsePhone` (~40-country calling-code table), `rotTransform`
  (rot13/rot47/reverse/atbash), `ulidDecode`, `randomNames`, `listConvert`,
  `etaCalc`, `emailSignatureHtml`, `bip39Generate` / `bip39Validate`,
  `parseFigletFont` / `renderFiglet` / `loadFigletFont` (FIGlet Standard font
  fetched lazily from jsDelivr).
- `src/lib/bip39Words.ts`: the full 2048-word BIP39 list.
- Engine smoke test: `evaluateMath('(25 * 4) + sqrt(144) / 2') = 106` ✓;
  TOTP `JBSWY3DPEHPK3PXP` at t=0 → `282760` ✓; BIP39 vector
  "abandon"×11 + "about" VALID ✓.

### `JellykitDevDataTools.tsx` — fully wired (bundles OK)

- Module-level AES helpers `aesEncryptBytes` / `aesDecryptBytes` (PBKDF2
  100k SHA-256 + AES-GCM, packed bytes = salt16‖iv12‖ct — **the same format
  as `aes-256-gcm-vault`, so either tool decrypts the other's output**).
- New early-return branches: **totp-generator** (live TOTP, base32 secret,
  random-secret button, countdown), **encrypt-text/decrypt-text** (mode
  toggle + passphrase + real AES-GCM round-trip), **http-client**
  (method/URL/headers/body + fetch, honest CORS note),
  **javascript-playground** (`new Function` with captured console),
  **html-playground** (sandboxed iframe srcDoc), **batch-rename**
  (find/replace/prefix/suffix + preview + ZIP), **file-compare** (SHA-256
  both + text line-diff counts), **folder-inspector** (webkitdirectory +
  counts by extension + largest files).
- File branch: encrypt-file/decrypt-file do REAL crypto in `onFiles`
  (download `.enc` / decrypted file); zip drops store entries,
  zip-tool/zip-browser render per-file Extract/Download buttons.
- Password branch: passphrase-generator picks real BIP39 words; random-name
  uses `randomNames`; random-picker picks from a per-line list.
- Reference branch: http-headers-reference = ~39 real headers, mime-lookup
  ~60 types, regex-library 16 patterns; reference rows are click-to-copy.
- `runAction` rewritten async with real branches for: jwt-generator,
  cron-helper, conventional-commit, csv-delimiter-converter, json-unescape,
  json-unflatten, json-to-sql, json-schema, json-path, json-validator (VALID
  verdict), json-viewer (tree text), csv-to-sql/formatter/analyzer/validator/
  missing/sort-filter/merge-columns/split-column/studio/chart (SVG bar chart
  via `chartSvg` state), yaml-formatter → `toYaml`, sql-insert-generator
  (JSON-or-CSV detect), base32-encoder/decoder, binary-converter,
  ascii-converter, code-point-converter, octal-converter,
  query-string-builder/parser, utm-builder, html-decode/formatter/minifier,
  xml-formatter/validator, ip-converter, subnet-calculator, cidr-splitter,
  ip-range-to-cidr, ipv6-calculator, semver-parser/calculator, curl-converter,
  httpie-generator, git-branch-name, github-url-parser, gitignore-generator,
  unicode-converter/inspector, curl/fetch/axios generators, mock-* (schema-aware).
- Unified footer: Copy + **Download Result** buttons.

### `HandoffDataDevTools.tsx` — wired (bundles OK)

- Imports bcryptjs + devEngine2 helpers; state for eta/listMode/rotMode/svg/
  geoSvg/bipWords/emojiSearch. emoji-picker ~120 emojis with search.
- Dedicated branches: **eta-calculator**, **svg-placeholder-generator**
  (width/height/text/bg fields + live preview + Download/Copy).
- `run()` branches: **bcrypt** split from hmac (bcryptjs hash cost 10; if the
  Secret field holds a `$2…` hash, compare mode), **cron-expression-parser**
  (`cronExplain` + next 5), **math-evaluator** (`evaluateMath`),
  **list-converter** (`listConvert` + mode select), **toml-to-yaml**,
  **yaml-viewer** (`yamlTreeLines`), **yaml-to-toml**, **ascii-text-drawer**
  (figlet), **bip39-generator** (generate 12/24-word; validate if input looks
  like a mnemonic), **phone-parser-and-formatter** (`parsePhone`),
  **string-obfuscator** (`rotTransform` + rotMode select; middle-star mode
  kept), **ulid-generator** (decode if input is a 26-char ULID, else
  generate), **curl-to-code** (`curlToCode`), **docker-run-to-docker-compose-converter**
  (honours `--name` + image/ports/env/volumes), **geojson-viewer** (SVG map
  via `geoSvg` state + feature table), **csv-to-parquet** / **parquet-to-csv** /
  **parquet-viewer** (parquet-wasm + apache-arrow lazy import),
  **duckdb-sql-playground** (duckdb-wasm lazy load, `registerFileText`, run
  `sqlQuery` state). Footer: Copy + Download buttons. sqlite-viewer branch
  (sql.js from CDN) unchanged.
- **Dependencies added:** `bcryptjs ^3.0.3` (package.json).

### `ExtraWasmSeoTools.tsx` — wired (bundles OK)

- Imports devEngine2 helpers. **aes-256-gcm-vault**: Encrypt/Decrypt toggle
  (`vaultMode` state) + decrypt path in the same packed format (was
  encrypt-only). **email-signature-builder**: dedicated early-return branch
  (name/title/company/email/phone/website → `emailSignatureHtml` + live
  preview + Copy HTML + Download.html). `run()` branches added:
  **graphql-formatter** (`formatGraphql`), **openapi-inspector**
  (`inspectOpenApi`), **json-to-xml** (`jsonToXml`), **xml-to-json**
  (`xmlToJson`), **cron-next-runs** (`cronExplain` + `cronNextRuns`),
  **csv-sql-filter** (parse CSV, apply WHERE conditions split on AND:
  column `=`/`!=`/`>`/`<`/`>=`/`<=`/`LIKE` with quoted or numeric RHS).
  Footer: Download Result button added.
- Already working there (left alone): jwt-hs256-signer,
  subnet-cidr-visualizer, json-to-yaml, yaml-to-json, toml-to-json, luhn,
  iban, base58, ics generator, UPI QR tools, tailwind shades, svg wave/blob,
  markdown slides, har inspector, audio-trim-fade.

## The three fix-up rounds

### Round 1 — csv-sort-filter + cron-helper (deployment `eaf66aaa`)

- **csv-sort-filter** live re-test FAILED: filter "Mumbai" returned the
  header only. Root cause: the filter tested only `r[colIdx]` (the sort
  column; with no sort column `colIdx` defaulted to 0 = name) instead of any
  cell. **Fix:** the filter now matches ANY cell in the row. Re-test PASS
  (filter kept only Asha's row; age sort correct).
- **cron-helper** live re-test FAILED (partial): next runs correct, but
  `cronExplain` gave only the terse field breakdown, no plain-English
  sentence. **Fix:** new `cronPlainEnglish()` in devEngine2.ts prepends a
  sentence ("Runs every 15 minutes.", "Runs at 09:00 on weekdays (Mon–Fri).",
  "Runs daily at 08:30.", "Runs at 00:00 on Sundays." — node-verified).
  Re-test PASS.

### Round 2 — the DropZone stale-passphrase bug (deployment `39464b12`)

- **Discovery (offline verification, ~18:34 IST):** the first crypto test's
  downloaded `sample.txt.enc` (108 B, raw binary salt16‖iv12‖ct) did NOT
  decrypt offline with passphrase "test123" (node `createDecipheriv` AND node
  WebCrypto both failed auth; a node self-test with the same parameters
  passed, proving the method). It DID decrypt with the component's default
  passphrase `'my-local-passphrase'` (the `useState('my-local-passphrase')`
  initial value), yielding exactly sample.txt's contents. So the file had
  been encrypted with the default, not the typed passphrase.
- **Root cause:** `DropZone` in `src/components/Layout.tsx` registers its
  Ctrl+V paste listener in a `useEffect` with deps `[files, multiple]` —
  missing `onFiles` — so the listener keeps the MOUNT-time `onFiles` closure,
  whose closed-over state (e.g. `secret`) is the initial value. Any state
  read inside an `onFiles` handler is stale on the paste path (and the pattern
  is fragile generally). This affects every tool using DropZone + stateful
  `onFiles`, not just encrypt-file.
- **Fixes:** (1) Layout.tsx paste-effect deps now `[files, multiple, onFiles]`
  with an explanatory comment; (2) JellykitDevDataTools file branch reads the
  passphrase via `secretRef` (`useRef(secret)`, kept current) and uses
  `secretRef.current` in the encrypt-file/decrypt-file handler.
- **Proof:** live re-test (type "test123" FIRST, then upload) PASS in the
  browser; the new `.enc` was then verified OFFLINE — it decrypts with
  "test123" and NOT with the default. The in-browser status text alone was
  not treated as proof; decrypting the actual artifact was.

### Round 3 — the shadowed hdev branches (deployment `7630fd66`)

- **Discovery:** the hdev re-test showed 6 FAILs whose outputs matched
  PRE-batch-7 behaviour even though batch-7 code was live — the outputs
  were the old branches, not missing features.
- **Root cause:** `HandoffDataDevTools.tsx`'s `run()` chain had DUPLICATE
  branches for the same slug, and the OLD one came first in the if/else
  chain, so the new one never ran:
  - `geojson-viewer`: line 346 combined `geojson-viewer || geojson-to-csv`
    (pretty-print) shadowed the SVG-map branch at line 459.
  - `curl-to-code`: line 357 (old, drops `-H`/`-d`) shadowed `curlToCode`
    at line 449.
  - `docker-run-to-docker-compose-converter`: line 361 (old, hardcoded
    `app`) shadowed the `--name` branch at line 451.
  - `yaml-viewer` had only ONE branch — its failure was different: the
    first `yamlTreeLines` printed plain `key: value` lines, identical to the
    input for flat YAML. **Fix:** rewritten with real tree glyphs
    (`├─` / `└─` / `│`), node-verified on flat and nested input.
  - `csv-to-parquet`: `arrowTable.toIPCStream is not a function` — the
    apache-arrow +esm Table has no `toIPCStream()`. **Fix:** use the
    documented `arrow.tableToIPC(arrowTable, 'stream')`.
  - `duckdb-sql-playground`: `Do not know how to serialize a BigInt` —
    DuckDB returns BIGINT columns as JS BigInt, which breaks
    `JSON.stringify`. **Fix:** convert BigInt → Number before stringify.
- **Fixes:** deleted the three old branches (geojson combined branch now
  handles `geojson-to-csv` only), rewrote `yamlTreeLines`, switched the
  parquet write to `tableToIPC`, added BigInt-safe row serialisation.
- **Re-test:** all 7 tools PASS on deployment `7630fd66` (see below).

## Live re-test results (all cloud Environment 1, fresh loads)

Deployment `5dc6725a` / `eaf66aaa` / `39464b12` / `7630fd66`:

- **Crypto — 5/5 PASS.** encrypt-text + decrypt-text AES-GCM round-trips
  ("Hello World" → base64 → back); totp-generator live 6-digit code with 30s
  countdown and Base32 secret; hash-generator SHA-256("hello") =
  `2cf24dba…` ✓; encrypt-file encrypt step PASS (sample.txt 64 B →
  sample.txt.enc 108 B); encrypt-file round-trip PASS after the passphrase
  fix (browser PASS + offline decrypt with "test123" ✓, default fails ✓).
- **CSV — 8/8 PASS** (after the sort-filter fix). csv-to-sql (real CREATE
  TABLE + INSERTs), csv-analyzer (rows/cols + per-column min/max/avg),
  csv-validator (VALID verdict), csv-formatter, csv-chart (visible SVG bars),
  csv-missing, csv-to-json (note: age emitted as a string — pre-existing,
  accepted), csv-sort-filter (filter "Mumbai" keeps only Asha; age sort correct).
- **Converters — 16/16 PASS.** ip-converter (192.168.1.1 → 3232235777),
  subnet-calculator (network/broadcast/254 hosts), semver-parser,
  semver-calculator (OLDER + bumps), base32 (Hello → JBSWY3DP), binary,
  ascii, octal (8 → 10 with invalid-octal note), unicode (\u0041),
  xml-formatter, xml-validator (VALID + INVALID cases), json-to-sql,
  json-schema, json-path (`$.a.b[1]` → `[2]`), json-unflatten,
  curl-converter (fetch + Python, header and body included).
- **Misc — 20/20 PASS** (after the cron fix). html-formatter/decode/minifier,
  httpie-generator, gitignore-generator, jwt-generator (3-part token; note:
  no secret field on the page — signs with a built-in default secret; minor
  gap), yaml-formatter (YAML out, not JSON), json-validator (VALID),
  json-viewer (tree), query-string-builder (`?a=1&b=2`),
  query-string-parser (bare `?a=1&b=2` works), utm-builder,
  javascript-playground (sum 15), html-playground (live preview),
  conventional-commit, git-branch-name, github-url-parser, json-unescape,
  csv-delimiter-converter, cron-helper (plain-English sentence present).
- **Extra — 8/8 PASS.** aes-256-gcm-vault round-trip (encrypt "Secret note"/
  test123 → base64 → decrypt → "Secret note"), graphql-formatter (multi-line;
  minor: sibling fields stay on one line), openapi-inspector (title/version/
  GET /users), email-signature-builder (fields + live preview + Copy HTML),
  json-to-xml, xml-to-json (wraps in "root" key, numbers as strings —
  accepted), cron-next-runs (weekday 09:00 runs, plain-English sentence
  present), csv-sql-filter (WHERE city = 'Mumbai' → only Asha; WHERE age >
  30 → only Ravi).
- **Handoff-DEV — 20/20 PASS** (after round 3). bcrypt (`$2b$10$` hash +
  MATCH compare), cron-expression-parser (starts "Runs every 15 minutes."
  + next 5 runs), math-evaluator (= 106), toml-to-yaml, yaml-to-toml,
  ascii-text-drawer (real FIGlet art), bip39-generator (12 real words +
  VALID checksum on paste-back), phone-parser (E.164 +919876543210, India;
  cosmetic note: International grouping "+91 987 654 321 0" is oddly
  spaced), list-converter (sort+unique), string-obfuscator (ROT13 hello →
  uryyb), ulid-generator (generate + decode timestamp),
  svg-placeholder-generator (400×200 honoured), eta-calculator (120 km @ 60
  → arrive 12:00), yaml-viewer (`├─ name: ZeroPDF` / `└─ tools: 627`),
  curl-to-code (JS + Python both include the Content-Type header and the
  `{"a":1}` body), docker-run (service `myapp`, not `app`), geojson-viewer
  (visible SVG map, two red points, "2 feature(s), bounds lon 72.8000–
  77.2000, lat 19.1000–28.6000"), csv-to-parquet (real `.parquet` download,
  1137 B, PAR1 magic at both ends — verified offline), duckdb-sql-playground
  (`SELECT name, age FROM t WHERE age > 30` → Ravi, 34 only).
- **Parquet read-back — 2/2 PASS.** The 1137 B `.parquet` downloaded by
  csv-to-parquet was fed back in as a real fixture: **parquet-to-csv** produced
  the exact CSV (`name,age,city` / `Asha,28,Mumbai` / `Ravi,34,Delhi`) and
  **parquet-viewer** showed the same 2 rows × 3 columns (JSON preview rather
  than an HTML table — data fully visible). The CSV → Parquet → CSV
  round-trip is now proven end-to-end. Both tools leave UNPROVEN.

## Not live-verified in this batch (code written, re-test owed)

These tools got real code in this batch but no live browser re-test yet, so
their fix-list boxes stay FIXED (code done), not DONE:

- File-based: batch-rename, file-compare, folder-inspector, decrypt-file
  (encrypt side proven end-to-end by offline decrypt of the real artifact;
  the in-browser decrypt round-trip is still owed), zip-tool, zip-browser
  (UNPROVEN — needs a .zip fixture; Extract buttons added in code).
- CSV/data: csv-merge-columns, csv-split-column, csv-studio,
  sql-insert-generator, cidr-splitter, code-point-converter.
- Text/reference: json-escape, json-flatten, mime-lookup, mock-csv,
  mock-json, mock-data-generator, passphrase-generator, random-name,
  random-picker, regex-escape, regex-library, regex-match-extractor,
  regex-splitter, user-agent, unicode-inspector.
- HTTP: http-client, http-headers-reference, ip-range-to-cidr,
  ipv6-calculator, axios-generator.
- Handoff: emoji-picker (search wired, not live-tested), sqlite-viewer
  (UNPROVEN — needs a .db fixture).
- UNPROVEN (unchanged): tsv-to-csv, zip-browser, sqlite-viewer.

## Deployments

- `57919559` — batch-7 code (main chat).
- `5dc6725a` — watchdog QR build, built from the same working copy (includes
  the DEV code).
- `eaf66aaa` — round 1 (csv filter + cron plain English).
- `39464b12` — round 2 (DropZone stale-passphrase fix).
- `7630fd66` — round 3 (shadowed branches + tree glyphs + parquet +
  DuckDB BigInt).

## Pushes (GitHub gogibeta/zeropdfs)

- package.json (bcryptjs), `src/lib/devEngine2.ts`, `src/lib/bip39Words.ts`,
  `src/lib/dataDevEngine.ts`, `src/tools/JellykitDevDataTools.tsx`,
  `src/tools/HandoffDataDevTools.tsx`, `src/tools/ExtraWasmSeoTools.tsx`
  (2026-12-05 ~18:20 IST).
- Round-1 fix-ups: devEngine2.ts `3fedc122`, JellykitDevDataTools.tsx
  `fc3f898a`.
- Round-2 fix-ups: Layout.tsx `31d3cde0`, JellykitDevDataTools.tsx `6d3767d1`.
- Round-3 fix-ups: devEngine2.ts `f3a02a7e`, HandoffDataDevTools.tsx
  `c7c0d4fb`.

## Lessons

1. **A filter must say which column it tests.** The csv-sort-filter bug
   (tested only the sort column, default 0) passed code review because the
   filter "worked" on the sort column. Test filters against a non-sort
   column.
2. **Verify crypto by decrypting the actual artifact offline, not by the
   success message.** The encrypt-file page said "Encrypted … AES-256-GCM"
   while using the wrong passphrase. The 108 B download + node WebCrypto
   decrypt is the real proof.
3. **A stale closure is a silent wrong answer, not a crash.** The DropZone
   paste listener kept the mount-time `onFiles` and the initial passphrase.
   Any `useEffect` that registers a listener must list the callback in its
   deps — and any state read inside an `onFiles` handler should go through
   a ref.
4. **Duplicate branches in an if/else chain are silent shadowing.** Three
   hdev tools "failed" with pre-batch-7 output because the OLD branch came
   first. When replacing a branch, delete the old one in the same edit —
   never add a second branch for the same slug.
5. **A tree printer that prints plain lines is an echo.** `yamlTreeLines`
   v1 was indistinguishable from the input for flat YAML. If the output
   format is the point of the tool, the format must be visible in the output.
6. **Check the library's actual method names on the build you ship.**
   `Table.toIPCStream()` does not exist on the apache-arrow +esm bundle;
   `tableToIPC(table, 'stream')` does. And DuckDB BIGINT comes back as JS
   BigInt — `JSON.stringify` throws on it.
