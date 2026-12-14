# Batch 117 — brokefounder pack part 11: 6 new tools (2026-12-14)

Watchdog resume: heartbeat stale 31 min (last beat 2026-12-14 05:46 IST,
batch 116), no browser task or subagent running. SignValid live test
blocked on the user's genuine CCA-signed PDF; GTA stays deleted
(batch 89); URL-to-PDF CORS-blocked. Resumed the 8-site competitor
program (brokefounder.com dedupe).

Dedupe by function against our 980 tools + slugAliases:
favicon-generator already ours; file-encryptor is the same function as
our encrypt-file/decrypt-file (password file encryption in-browser) —
SAME, not duplicated. split-bill only divides one bill + tip, so the
multi-expense who-owes-whom settlement was genuinely missing. Six new
tools built in `src/tools/DevRelTools.tsx` (module `zp-devrel`):

- **expense-splitter** — people add/remove/rename, expenses with payer
  and everyone/some/shares/exact splits, currency symbol + 0/2
  decimals, whole-cent maths (leftover cents to payer first, then
  largest remainder), exact-match-first then largest-debt settlement
  (never more than people−1 transfers), balances table, warnings when
  exact amounts do not add up, copy summary, 3 examples.
- **faq-page-builder** — title/intro/heading level, open-one-at-a-time
  accordion, question rows with reorder, answers keep only links
  (http/https/relative/anchor/mailto), bold, italic, lists and breaks
  (anything else escaped and flagged, unsafe hrefs dropped), empty and
  repeated questions noted and left out, live preview, accordion HTML /
  plain HTML / FAQPage JSON-LD (same visible text) / Markdown outputs
  with copy + download, 3 examples incl. messy paste.
- **follower-growth-projector** — platform label, % a month or new per
  week, unfollow %, up to 8 milestones with time + calendar month,
  24-month table, doubling time, fixed-gain ceiling where growth
  levels off, goal-by-date solved for weekly gain and monthly %,
  copy + CSV, 4 examples.
- **freemium-conversion-calculator** — target MRR, average plan,
  conversion %, monthly signups, currency; paying customers, free
  users, months at signup pace, signups for a year, value of a free
  signup, 2–5% band note, sensitivity table at 1/2/3/5/10%, 3 examples.
- **fully-loaded-employee-cost** — salary, employer tax %, benefits %,
  equipment over its life, software, office, recruiting over expected
  stay, hires, paid hours, currency; per month/year/hour, multiple of
  salary, first-year cash with one-offs up front, breakdown table with
  shares, US/UK/EU/lean-remote presets labelled rough.
- **gdpr-checklist** — 49 steps in 9 sections (map data 7, lawful
  basis 5, privacy notice 4, cookies 5, processors/DPAs 5, transfers 5,
  rights 6, security/breaches 6, accountability 6), each with why it
  matters, tick / not-needed (leaves the total), own steps per section,
  hide-done, progress + next-up, 1-month and 72-hour deadlines,
  Markdown copy/download, saved in this browser only.

986 tools total.

## Proof
- Build exit 0 (2180 pages, sitemap 1132), harden exit 0, bare-name 0
  for ExpenseSplitterTool / FaqPageBuilderTool / FollowerGrowthTool /
  FreemiumTool / FullyLoadedTool / GdprChecklistTool / splitCents117 /
  sanitizeAnswer117 / GDPR117. All 6 pages in dist and sitemap.
- First live check 5/6: expense-splitter default dinner shares were in
  the wrong person order (Dev/Emma swapped), giving Dev $220.42 /
  Emma $84.62. Fixed the default weights, rebuilt, redeployed.
- Deployed production 976a2d8c; zeropdf.cv serves the same
  DevRelTools.Baacig71.js chunk as the local build. Cloud browser live
  check with cache-busting, defaults only: expense 4 transfers settle
  $1,974.62, Chloe→Ana $450.56, Dev→Ana $172.79, Emma→Ana $132.26,
  Ben→Ana $68.97, Ana gets back $824.58; FAQ 4 questions ready, 0 left
  out, <details>/<summary> in output; follower 10,000 in 21.1 months,
  5,405 in 12 months, +168 next month; freemium 22,234 free users,
  667 paying, $0.45 per signup; fully loaded $155,233/year,
  $12,936/month, 1.29x, first-year $166,900; GDPR 0% — 0 of 49 steps,
  next up mapping personal data, Map 0/7, Accountability 0/6.
  PASS 6/6 after the fix re-check.
