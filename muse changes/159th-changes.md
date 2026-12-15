# Batch 159 — utils.sbs pack part 9: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 27 min (last beat 2026-12-15 11:35 IST,
batch 158), checked 12:02 IST, no browser task or subagent running.
GitHub todo.md, tools.ts, README and DevRelTools.tsx fetched via API and
identical to local (blob sha match). SignValid live test blocked on the
user's genuine CCA-signed PDF; GTA stays deleted (batch 89, never
build); URL-to-PDF CORS-blocked. Resumed the 8-site competitor program
at utils.sbs part 9.

Dedupe by function against our 1208 tools: rem-to-px is the reverse of
px-to-rem, html-entity-reference is covered by html-entities,
background-pattern-generator by css-pattern-generator, grid-generator
by grid-calculator, document-outline overlaps heading analysis (SAME /
partly, skipped). gradient-generator makes background gradients, not
clipped gradient text; password-generator makes passwords, not a
policy; startup-name-generator makes brand names, not usernames. Six
genuinely missing tools in `src/tools/DevRelTools.tsx` (module
`zp-devrel`), all on-device:

- **flexbox-generator** — direction, wrap, justify, align and gap with
  a live box preview, copyable CSS.
- **gradient-text-generator** — three-stop gradient clipped inside
  headline text (background-clip), angle/size/weight, live preview.
- **heading-analyzer** — HTML or Markdown headings: outline, H1–H6
  counts, skipped levels, empty/duplicate/over-long heading issues.
- **password-policy-generator** — length, character classes, expiry,
  history, lockout and breach screening to a plain-language policy plus
  validation regex, NIST SP 800-63B guidance baked in.
- **youtube-embed-code** — any YouTube URL/ID to responsive 16:9,
  nocookie, lazy-loaded embed code with start time and title.
- **username-generator** — name + keyword to stable seeded username
  ideas (same inputs, same list), separator/number/style options.

1214 tools total.

## Proof
- Build exit 0 (2641 pages, sitemap 1360), harden exit 0, bare-name 0
  for every new identifier (FlexboxTool159 / GradientTextTool159 /
  HeadingTool159 / PasswordPolicyTool159 / YoutubeEmbedTool159 /
  UsernameTool159 / flexbox159 / gradientText159 / heading159 /
  passwordPolicy159 / youtubeEmbed159 / usernames159 and the EX159
  constants) in the built chunks. All 6 pages in dist and sitemap.
- Deployed production 0839cfcc; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Flexbox CSS ready — row,
  space-between, gap 16px"; "Gradient text ready — 90°, 48px, weight
  800"; "Headings analysed — 7 headings, 1 H1, 0 issues"; "Password
  policy ready — minimum 12 characters, 3 character classes required";
  "Embed code ready — video aqz-KE-bpKQ, responsive 16:9"; "Usernames
  ready — 24 ideas for satwik".
- Next: utils.sbs part 10 / devykit / oddsockit dedupe-build.
  pii-redactor PARTIAL gap remains open.
