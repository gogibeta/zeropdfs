# Batch 158 — utils.sbs pack part 8: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale ~25 min (last beat 2026-12-15 10:53 IST,
batch 157), checked 11:17 IST, no browser task or subagent running.
GitHub todo.md, tools.ts, README and DevRelTools.tsx fetched via API and
identical to local (blob sha match). SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never
build); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
at utils.sbs part 8.

Dedupe by function against our 1202 tools: twitter-card-generator is
covered by meta-tag-generator / open-graph-generator, list-shuffler by
shuffle-lines, team-picker by team-generator, sort-words /
reverse-words by sort-lines / reverse-text, hreflang-generator by
hreflang-tag-generator, invisible-character by invisible-characters,
password-entropy-calculator by password-entropy-analyzer (SAME,
skipped). Six genuinely missing tools in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device:

- **css-variables-generator** — design tokens (name: value per line) to
  CSS custom properties with optional prefix and :root / dark / light
  scope, plus a var() usage list.
- **responsive-breakpoint-generator** — Tailwind / Bootstrap / Material
  / custom media queries, mobile-first min-width or desktop-first
  max-width, px or em.
- **z-index-manager** — layers listed bottom to top become a named
  z-index scale as CSS variables and utility classes.
- **json-size-analyzer** — bytes, minified size and whitespace share,
  depth, key/value/type counts, heaviest top-level keys.
- **special-character-picker** — 72 symbols across punctuation, maths,
  arrows, currency, marks and Greek; search, tap to copy, code point
  and HTML entity shown.
- **meeting-notes-formatter** — agenda, decisions and action items
  (task @owner by YYYY-MM-DD) become clean Markdown minutes.

1208 tools total.

## Proof
- Build exit 0 (2629 pages, sitemap 1354), harden exit 0, bare-name 0
  for every new identifier (CssVariablesTool158 / BreakpointsTool158 /
  ZIndexTool158 / JsonSizeTool158 / SpecialCharTool158 /
  MeetingNotesTool158 / cssVars158 / breakpoints158 / zIndex158 /
  jsonSize158 / meetingNotes158 / CHARS158) in the built chunks.
  All 6 pages in dist and sitemap.
- Deployed production 258237c2; cloud browser live check with
  cache-busting, defaults only: PASS 5/6 — css-variables FAILED live
  ("0 tokens, 8 line(s) skipped": the token regex `/^--?/` required a
  leading hyphen). Fixed to `/^(?:--)?/`, rebuilt (exit 0, 2629 pages,
  sitemap 1354, harden 0, bare-name 0), redeployed production
  b3877d23, re-verified live PASS ("CSS variables ready — 8 tokens").
- Final live lines: breakpoints "5 media queries (min-width,
  mobile-first)"; z-index "8 layers, top layer at 80"; json-size
  "343 bytes, depth 5, 17 keys"; special characters "72 symbols";
  meeting notes "2 decisions, 3 action items".
- Next: utils.sbs part 9 / devykit / oddsockit dedupe-build.
  pii-redactor PARTIAL gap remains open.
