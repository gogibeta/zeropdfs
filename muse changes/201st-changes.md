# Batch 201 — competitor gaps: 6 new tools (2026-12-16)

Watchdog resume: heartbeat stale 31 min (last beat 2026-12-16 14:46 IST,
batch 200), checked 15:17 IST, no browser task or subagent running.
GitHub todo (gogibeta/zeropdfs) fetched and matched the local copy
byte-for-byte. SignValid live test blocked on the user's genuine
CCA-signed PDF; GTA stays deleted (batch 89, never build); URL-to-PDF
CORS-blocked. Resumed the competitor dedupe-build program.

Dedupe by function against our 1460 tools: no social-media image-size
reference existed (school4geeks has one page per size); days-until is a
generic date input with no holiday calendar (toffeekit's six
days-until-<holiday> pages merged into one canonical tool);
grade-calculator only averages scores, so syllabus-weighted categories
were missing; html-to-text keeps links/structure and fancy-to-plain-text
is unicode fonts, so Markdown/HTML formatting removal was missing;
gpa-cgpa-to-percentage only goes forward, so percentage→CGPA (the
reverse direction) was missing; lumpsum-calculator is one-time only and
sip-calculator is monthly only, so a combined initial + monthly
investment projection was missing. Skipped as SAME: hourly-rate
(= salary-converter/freelance-rate), gross-profit (= profit-margin),
mean-median-mode (= mode-calculator), business-days (= working-days),
quote-card (= testimonial-card-maker), raffle/winner picker
(= random-picker/wheel-spinner), break-even-customers
(= break-even-calculator), resume-keyword-match (= resume-ats-checker),
youtube-chapters (= youtube-timestamp-chapters), link-inspector
(= url-parser), background-pattern (= css-pattern-generator),
button-css (= css-button-generator), business-name
(= startup-name-generator), spacing-scale (= spacing-calculator),
bmr/tdee (inside calorie-calculator), bulk-rename (= batch-rename),
chart-maker (= bar-chart-generator). Six genuinely missing tools, in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device with a
built-in sample, saved in the browser only:

- **social-media-image-sizes** — 20 recommended dimensions across
  Instagram, Facebook, X, LinkedIn, YouTube, TikTok, Pinterest,
  WhatsApp and Open Graph, filterable by platform, searchable, copyable.
- **days-until-holidays** — countdown to New Year, Valentine's Day,
  Easter (Gregorian computus), Mother's/Father's Day, Halloween,
  Thanksgiving (4th Thursday) and Christmas, nearest first from today.
- **weighted-grade-calculator** — category scores × syllabus weights
  with points breakdown, letter grade, and scaling when weights do not
  add to 100%.
- **remove-text-formatting** — strips Markdown and HTML formatting
  (headings, bold, links, lists, quotes, tags, entities) to clean plain
  text, optional blank-line collapsing, copy/download.
- **percentage-to-cgpa** — percentage back to 10-point CGPA (CBSE /9.5,
  inverse of (CGPA−0.75)×10, or /10) with 4.0 GPA equivalent.
- **investment-calculator** — initial amount plus monthly investment,
  monthly compounding, invested vs gain split and a year-by-year table,
  ₹/$/€/£.

1466 tools total.

## Proof
- Build exit 0 (3145 pages, sitemap 1613), harden exit 0 (0 map leaks),
  bare-name 0 for every new identifier (SocialSizesTool201 /
  HolidaysTool201 / WeightedGradeTool201 / RemoveFormattingTool201 /
  PercentageToCgpaTool201 / InvestmentTool201 and the EX201 constants)
  in the built chunks. All 6 pages in dist and sitemap.
- Deployed production 9210923f (assets uploaded 3286).
- Cloud browser live check with cache-busting (?v=201a), defaults only:
  PASS 6/6 — "Image sizes ready — 20 sizes listed, Instagram post is
  1080 × 1080 px", "Next holiday — Christmas Day in 9 days (25 Dec
  2026)", "Weighted grade ready — 85.3% (B) from 4 categories",
  "Formatting removed — 183 characters of plain text (54 formatting
  characters stripped)", "CGPA ready — 85% is about 8.95 CGPA (3.58 on
  a 4.0 scale)", "Investment ready — ₹13,00,000 invested grows to
  ₹26,30,426 in 10 years".
- Next: competitor dedupe-build (lists nearly exhausted) / feature gaps.
