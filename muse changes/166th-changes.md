# Batch 166 — utils.sbs pack part 16: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 23 min (last beat 2026-12-15 15:39 IST,
batch 165), checked 16:02 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 16.

Dedupe by function against our 1250 tools: job-description-builder
writes a full description, it does not generate title lists;
team-generator splits people into teams, it does not name them;
startup-name-generator makes brandable company names, not project
codenames; keyword-density-checker counts a keyword you give it, it
does not extract keywords from text; headline-analyzer scores a
headline and facebook-ad-headline-generator is ad-specific;
instagram-bio-formatter formats a bio you already wrote. Six genuinely
missing tools in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device, generators seeded so a set can be re-checked:

- **job-title-generator** — job titles by industry (tech / health /
  finance / education / retail) and seniority, seeded, no repeats.
- **team-name-generator** — team names by theme (animals / space /
  food / nature) and style (fun / fierce / clean), seeded.
- **project-name-generator** — project codenames, release names with
  versions, or kebab-case repo slugs, seeded.
- **keyword-extractor** — keywords and two-word phrases pulled from
  text, stop words ignored, ranked by frequency with percentages.
- **headline-generator** — article headline variations from topic,
  audience and tone (helpful / bold / curious), seeded order.
- **social-bio-generator** — short profile bios from name, role and
  interests in three tones, with character counts.

1256 tools total.

## Proof
- Build exit 0 (2725 pages, sitemap 1402), harden exit 0, bare-name 0
  for every new identifier (JobTitleTool166 / TeamNameTool166 /
  ProjectNameTool166 / KeywordExtractorTool166 /
  HeadlineGeneratorTool166 / SocialBioTool166 / jobTitles166 /
  teamNames166 / projectNames166 / extractKeywords166 / headlines166 /
  socialBios166 / unique166 / title166) in the built chunks. All 6
  pages in dist and sitemap.
- Deployed production 6da3fc7b; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Job titles ready — 6
  titles generated, first is Principal UX Designer"; "Team names
  ready — 6 names generated, first is Snacky Falcons"; "Project names
  ready — 6 names generated, first is Project Orbital Voyage";
  "Keywords ready — 10 keywords extracted from 33 content words, top
  is coffee"; "Headlines ready — 6 headlines generated, first is The
  Simple Home Coffee Brewing Checklist for Beginners"; "Bios ready —
  6 bios generated, shortest is 97 characters".
- Next: utils.sbs part 17 / devykit / oddsockit dedupe-build.
