# Batch 167 — utils.sbs pack part 17: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 21 min (last beat 2026-12-15 16:11 IST,
batch 166), checked 16:32 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 17.

Dedupe by function against our 1256 tools: no alt-text writer exists
(metadata tools read files, they do not draft alt text);
blog-outline-generator outlines sections, it does not write an
introduction; essay-writer writes a whole essay, not standalone
conclusions; cover-letter-generator writes letters, not resume
bullets; linkedin-post-generator writes posts, not profile headlines;
story-generator writes stories, not writing prompts. Six genuinely
missing tools in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all
on-device, generators seeded so a set can be re-checked:

- **alt-text-generator** — three alt-text options from subject,
  setting and action, in descriptive / short / keyword styles.
- **blog-intro-generator** — six opening paragraphs from topic,
  audience, promise and tone (friendly / bold / curious), seeded.
- **conclusion-generator** — six closing paragraphs restating the
  main point with a call to action, seeded.
- **resume-bullet-generator** — six resume bullets from role,
  achievement, measurable result and skills, seeded.
- **linkedin-headline-generator** — six profile headlines from role,
  specialty, audience and value, with character counts.
- **writing-prompt-generator** — story prompts by genre (mystery /
  fantasy / romance / sci-fi) and theme, seeded, no repeats.

1262 tools total.

## Proof
- Build exit 0 (2737 pages, sitemap 1408), harden exit 0, bare-name 0
  for every new identifier (AltTextTool167 / BlogIntroTool167 /
  ConclusionTool167 / ResumeBulletTool167 / LinkedinHeadlineTool167 /
  WritingPromptTool167 / altTexts167 / blogIntros167 / conclusions167 /
  resumeBullets167 / linkedinHeadlines167 / writingPrompts167 /
  unique167 / clean167 / cap167) in the built chunks. All 6 pages in
  dist and sitemap.
- Deployed production f7969279; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Alt text ready — 3 options
  generated, shortest is 74 characters"; "Blog intros ready — 6
  introductions generated, first is 34 words"; "Conclusions ready — 6
  conclusions generated, first is 41 words"; "Resume bullets ready — 6
  bullets generated"; "LinkedIn headlines ready — 6 headlines
  generated, longest is 95 characters"; "Writing prompts ready — 6
  prompts generated".
- Next: utils.sbs part 18 / devykit / oddsockit dedupe-build.
