export type ToolCategory =
  | 'Essential PDF'
  | 'Edit & Annotate'
  | 'Security & Privacy'
  | 'AI & Smart'
  | 'Convert to PDF'
  | 'Convert from PDF'
  | 'Business & Collab'
  | 'Image & Design'
  | 'CSS & Color Design'
  | 'Developer & Data'
  | 'Text & Markdown'
  | 'Audio & Video'
  | 'Calculators & Time';

export type ToolModule =
  | 'essential'
  | 'edit'
  | 'security'
  | 'ai'
  | 'to-pdf'
  | 'from-pdf'
  | 'business'
  | 'zp-image'
  | 'zp-design'
  | 'zp-dev'
  | 'zp-text'
  | 'zp-media'
  | 'zp-calc'
  | 'zp-extra'
  | 'zp-viral'
  | 'zp-social' | 'zp-hmisc' | 'zp-trends' | 'zp-studio' | 'zp-hmedia' | 'zp-hcalc' | 'zp-hdev' | 'graph-studio' | 'zp-devrel' | 'zp-devrel-planning';

export interface ToolDef {
  slug: string;
  name: string;
  desc: string;
  category: ToolCategory;
  module: ToolModule;
  preset?: Record<string, string | number>;
  badge?: string;
}

export const CATEGORIES: ToolCategory[] = [
  'Essential PDF',
  'Edit & Annotate',
  'Security & Privacy',
  'AI & Smart',
  'Convert to PDF',
  'Convert from PDF',
  'Business & Collab',
  'Image & Design',
  'CSS & Color Design',
  'Developer & Data',
  'Text & Markdown',
  'Audio & Video',
  'Calculators & Time',
];

export const TOOLS: ToolDef[] = [
  {
    "slug": "changelog-generator",
    "name": "Changelog Generator",
    "desc": "Paste your git log and get grouped, readable release notes from Conventional Commits, with breaking changes called out first.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "readme-builder",
    "name": "README Builder",
    "desc": "Pick and reorder README sections like install, usage, badges and contributing, fill them in and get clean Markdown with a live preview.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "secret-scrubber",
    "name": "Secret Scrubber",
    "desc": "Paste logs, code or config and mask API keys, tokens, passwords, emails, IPs and internal URLs before sharing — all on your device.",
    "category": "Security & Privacy",
    "module": "zp-devrel"
  },
  {
    "slug": "cfp-helper",
    "name": "CFP Abstract Helper",
    "desc": "Write conference talk proposals with proven templates, live word and character counts against common CFP limits, and a readability check.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "meetup-agenda-builder",
    "name": "Meetup Agenda Builder",
    "desc": "Plan a meetup or workshop run-of-show with auto-calculated times, then export the agenda as Markdown or a calendar (.ics) file.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "badge-generator",
    "name": "Badge Generator",
    "desc": "Create shields.io-style SVG badges for your README without an external service — pick colours and style, then copy the SVG or download it.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "conference-badge-maker",
    "name": "Conference Badge Maker",
    "desc": "Turn an attendee list into printable 85×55mm conference name badges with event, role and organisation — download a print-ready sheet.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "terminal-mockup",
    "name": "Terminal Mockup",
    "desc": "Make a clean terminal window image from your commands and output for docs, slides and posts — dark or light, download as SVG.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "code-diff-image",
    "name": "Code Diff Image",
    "desc": "Paste before and after code to get a coloured diff with addition/deletion counts, then download it as an image for posts and docs.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "linkedin-carousel",
    "name": "LinkedIn Carousel Maker",
    "desc": "Write carousel slides separated by --- and preview them at LinkedIn portrait size with your name and slide numbers, then download each slide.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "post-mockup",
    "name": "Social Post Mockup",
    "desc": "Preview how a post will look on X, LinkedIn or Instagram with character limits checked, and download a mockup image for slides.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "screenshot-annotator",
    "name": "Screenshot Annotator",
    "desc": "Upload a screenshot and drag to draw boxes and arrows or black out private areas, then download the annotated PNG — all on your device.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "stream-overlays",
    "name": "Stream Overlays for OBS",
    "desc": "Make OBS lower-thirds, starting-soon countdowns, be-right-back and ending screens — preview live, then download a 1920×1080 PNG or a browser-source HTML file.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "talk-timer",
    "name": "Talk Pacing Timer",
    "desc": "Full-screen speaker timer with talk sections, colour warnings as each section runs low, and a pace check showing whether you are ahead or behind.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "caesar-cipher",
    "name": "Caesar Cipher",
    "desc": "Shift letters by any amount to encode or decode a Caesar cipher, with all 25 decode candidates listed so you can crack an unknown shift at a glance.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "cubic-bezier",
    "name": "Cubic Bezier Editor",
    "desc": "Design a CSS cubic-bezier easing curve with sliders and presets, preview the motion live, then copy the transition or animation CSS.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "invisible-characters",
    "name": "Invisible Character Remover",
    "desc": "Find zero-width spaces, soft hyphens, byte-order marks and other hidden characters in pasted text, see exactly which ones are there, and copy a cleaned version.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "remove-accents",
    "name": "Remove Accents",
    "desc": "Strip accents and diacritics from text — café becomes cafe, naïve becomes naive — for filenames, URLs, search indexes and plain-ASCII systems.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "word-frequency",
    "name": "Word Frequency Counter",
    "desc": "Count how often each word appears in your text, ranked with percentages, with optional stop-word removal and a copyable CSV table.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "screen-ppi",
    "name": "Screen PPI Calculator",
    "desc": "Work out a display's pixel density (PPI), dot pitch and physical width and height from its resolution and diagonal size.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "prefix-suffix-lines",
    "name": "Prefix & Suffix Lines",
    "desc": "Add the same text before and after every line — build SQL lists, Markdown lists or HTML items from a plain column, with one-click presets.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "wrap-text",
    "name": "Wrap Text",
    "desc": "Hard-wrap text to a fixed line width for plain-text email, terminals and commit messages, keeping paragraphs separate.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "remove-emojis",
    "name": "Remove Emojis",
    "desc": "Strip emojis, flags, skin tones and symbol characters from text and tidy the leftover spaces, leaving plain readable copy.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "sum-numbers",
    "name": "Sum Numbers in Text",
    "desc": "Paste a bill, expense list or log and total every number in it — sum, average, smallest and largest, commas and negatives understood.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "reverse-text",
    "name": "Reverse Text",
    "desc": "Reverse text by character, by word order or line by line — grapheme-aware, so emojis and accented letters stay intact, with a palindrome check.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "download-time",
    "name": "Download Time Calculator",
    "desc": "How long will that file take? Enter the size and your connection speed for an estimate, with a table for common speeds from 1 Mbps to gigabit.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "fibonacci-calculator",
    "name": "Fibonacci Calculator",
    "desc": "Generate exact Fibonacci numbers up to 200 terms with big-integer arithmetic — F(100) digit-perfect — plus the sum and the golden-ratio check.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "crc32-generator",
    "name": "CRC32 Generator",
    "desc": "Compute the CRC32 checksum of any text (IEEE, the ZIP/PNG polynomial) in hex and decimal, and verify it against an expected value.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "day-of-year-calculator",
    "name": "Day of Year Calculator",
    "desc": "Find the ordinal day number for any date — day 347 of 365 — with days remaining, ISO week, weekday and leap-year status.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "team-generator",
    "name": "Random Team Generator",
    "desc": "Split a list of people into fair random teams with balanced sizes and a reproducible seed, so any draw can be re-checked.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "lumpsum-calculator",
    "name": "Lumpsum Calculator",
    "desc": "Growth of a one-time investment at a steady yearly return — maturity value, total gain, doubling time and a year-by-year table.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "marks-percentage-calculator",
    "name": "Marks Percentage Calculator",
    "desc": "Total, percentage, grade and division from your marks in each subject, weighted correctly when subjects have different maximums.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "a-b-test-sample-size-calculator",
    "name": "A/B Test Sample Size Calculator",
    "desc": "How many visitors does your A/B test need? Baseline rate, smallest lift worth detecting, confidence and power in — visitors per variant and days to run out.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "a-b-test-significance-calculator",
    "name": "A/B Test Significance Calculator",
    "desc": "Is that A/B result real? Visitors and conversions for A and B in — conversion rates, relative lift, p-value and confidence interval out.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "burn-rate-calculator",
    "name": "Burn Rate Calculator",
    "desc": "Gross and net monthly burn from expenses and revenue, plus runway in months and the cash-out date at the current rate.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "npv-and-irr-calculator",
    "name": "NPV and IRR Calculator",
    "desc": "Net present value, internal rate of return, profitability index and payback (plain and discounted) for an investment with yearly cash flows.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "tam-sam-som-calculator",
    "name": "TAM SAM SOM Calculator",
    "desc": "Size your market bottom-up: potential customers, price and purchases a year into TAM, SAM and SOM with customer counts and a chart.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "meeting-cost-calculator",
    "name": "Meeting Cost Calculator",
    "desc": "What a recurring meeting really costs in loaded salary time — per meeting, per week, per month and per year.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "activation-rate-calculator",
    "name": "Activation Rate Calculator",
    "desc": "What share of signups reach the aha moment? Activation rate, the gap to your target, and the paying customers and revenue that gap is worth.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "acv-and-tcv-calculator",
    "name": "ACV and TCV Calculator",
    "desc": "Annual and total contract value from seats, price, term, yearly increases, discount and one-time fees — with a year-by-year table.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "cac-payback-calculator",
    "name": "CAC Payback Calculator",
    "desc": "Months of gross profit needed to earn back what a customer cost to acquire, from sales and marketing spend, new customers, revenue and margin.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "csat-calculator",
    "name": "CSAT Calculator",
    "desc": "Customer satisfaction score from 1–5 survey responses — top-two-box CSAT, average rating and the 95% confidence range.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "funnel-calculator",
    "name": "Funnel Calculator",
    "desc": "Visitors to signups to activated to paying customers — stage counts, overall conversion, revenue and where the funnel leaks most.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "burn-multiple-calculator",
    "name": "Burn Multiple Calculator",
    "desc": "How efficiently you grow: net burn divided by net new ARR, rated on the Bessemer scale from amazing to bad.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "13-week-cash-flow",
    "name": "13-Week Cash Flow Forecast",
    "desc": "Forecast cash week by week for a quarter: opening cash, weekly in and out, one-off payments, the lowest week and weeks below your safety buffer.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "accounts-receivable-aging",
    "name": "Accounts Receivable Aging Report",
    "desc": "Paste open invoices as CSV and get the aging report: current, 1-30, 31-60, 61-90 and over-90 buckets, plus the oldest invoices to chase first.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "app-store-fee-calculator",
    "name": "App Store Fee Calculator",
    "desc": "What Apple and Google Play really leave you: 30% or 15% commission, VAT-inclusive pricing, net per sale and month, and the price needed to hit your target.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "cash-conversion-cycle",
    "name": "Cash Conversion Cycle Calculator",
    "desc": "DSO plus DIO minus DPO: how many days your cash is tied up between paying suppliers and getting paid, and what collecting faster would free.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "depreciation-calculator",
    "name": "Depreciation Calculator",
    "desc": "Straight-line, 150% and 200% declining balance and sum-of-the-years-digits schedules with salvage value and a partial first year, downloadable as CSV.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "default-alive-calculator",
    "name": "Default Alive Calculator",
    "desc": "Paul Graham's test: will revenue growth reach profitability on the cash you have, or do you run out first? Plus the growth or expense cut that flips it.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "affiliate-commission-calculator",
    "name": "Affiliate Commission Calculator",
    "desc": "What an affiliate rate really leaves you after margin, payment fees and refunds — payout per sale, your profit, the highest rate you can afford, and 10% to 50% compared.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "annual-discount-calculator",
    "name": "Annual Discount Calculator",
    "desc": "Turn a monthly price into an annual plan with months free, a percentage off, or a set price — effective discount, effective monthly price and customer saving.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "anti-dilution-calculator",
    "name": "Anti-Dilution Calculator",
    "desc": "Compare broad and narrow weighted average with a full ratchet in a down round: new conversion price, extra shares, and what founders and investors end up owning.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "arr-multiple-valuation",
    "name": "ARR Multiple Valuation Calculator",
    "desc": "Value a SaaS business at low, mid and high ARR multiples, test what multiple an offer implies, and see forward ARR, NRR revenue and the rule of 40.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "budget-pacing-calculator",
    "name": "Budget Pacing Calculator",
    "desc": "Are you over or under budget this month? Pacing percentage, forecast month-end spend, and the daily spend needed from here to land on budget.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "budget-vs-actual",
    "name": "Budget vs Actual",
    "desc": "Compare planned and actual spend by category: variance in money and percent, overrun flags past your threshold, CSV import and a downloadable CSV report.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "bundle-pricing-calculator",
    "name": "Bundle Pricing Calculator",
    "desc": "Price products sold together: customer saving, margin per bundle vs sold separately, margin given away to full-price buyers, and the share at which the bundle stops paying off.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "cap-table-simulator",
    "name": "Cap Table Simulator",
    "desc": "Who owns what after the next rounds: founders, option pool with the pool shuffle, SAFEs converting at cap or discount, and Seed plus Series A fully diluted.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "co-founder-equity-split-calculator",
    "name": "Co-founder Equity Split Calculator",
    "desc": "Weigh idea, commitment, capital, expertise, building, sales and risk; score each founder 0 to 10 and get a suggested split to start the conversation.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "cohort-retention-table",
    "name": "Cohort Retention Table",
    "desc": "Paste an event log of user IDs and dates and get a monthly retention triangle, weighted average curve values and a CSV download, all on your device.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "contractor-vs-employee-cost",
    "name": "Contractor vs Employee Cost Calculator",
    "desc": "Compare the real yearly cost and cost per productive day of a hire vs a contractor, with the break-even day rate where they cross.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "convertible-note-calculator",
    "name": "Convertible Note Calculator",
    "desc": "Accrued interest, cap vs discount vs round price, shares on conversion, ownership after the round, and what happens at maturity.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "cookie-banner-generator",
    "name": "Cookie Banner Generator",
    "desc": "Design a cookie consent banner with equal accept and reject, category preferences and Google consent mode v2, then copy one small self-contained snippet.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "cost-per-hire-calculator",
    "name": "Cost per Hire Calculator",
    "desc": "What each hire really costs: channel spend, software, checks, travel and team time, cost per hire by channel and as a share of first-year salary.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "csp-header-builder",
    "name": "CSP Header Builder",
    "desc": "Tick what your site loads and get a Content-Security-Policy for your server, Nginx, Apache, Netlify, Vercel or Cloudflare, plus a risk check for existing policies.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-anonymizer",
    "name": "CSV Anonymizer",
    "desc": "See which CSV columns hold personal data and mask, hash, fake, generalise or remove each one before sharing the file.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-merger",
    "name": "CSV Merger",
    "desc": "Stack several CSV files into one with columns aligned by name, or join two files on a shared column with match counts.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-pivot-table",
    "name": "CSV Pivot Table",
    "desc": "Group CSV data like a spreadsheet pivot: sum, count, average, min or max by any column, with totals, a chart and CSV or Markdown export.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-splitter",
    "name": "CSV Splitter",
    "desc": "Cut a large CSV into smaller files by rows per file, number of files or column value, with the header repeated and the delimiter kept or changed.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "customer-feedback-tagger",
    "name": "Customer Feedback Tagger",
    "desc": "Tag survey, review and ticket feedback by theme with editable keywords, sentiment counts, examples, untagged lines and a CSV export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "customer-health-score",
    "name": "Customer Health Score",
    "desc": "Weighted 0-100 health score per customer from usage, logins, tickets, NPS, payment and seats, with churn-risk bands and CSV import.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "customer-interview-script",
    "name": "Customer Interview Script",
    "desc": "Mom Test interview scripts for discovery, validation, churn, pricing and onboarding, with timings, dig-deeper prompts and questions to avoid.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "customer-rfm-segmenter",
    "name": "Customer RFM Segmenter",
    "desc": "Score customers 1-5 on recency, frequency and monetary value from an orders CSV, with segments from Champions to Lost and what to do next.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "dark-mode-palette-generator",
    "name": "Dark Mode Palette Generator",
    "desc": "Turn a light theme's ten colours into a contrast-checked dark theme with side-by-side preview and CSS, light-dark(), Tailwind or JSON export.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "data-room-checklist",
    "name": "Data Room Checklist",
    "desc": "The documents seed and Series A investors ask for, by section, with why each matters. Mark have it, in progress or not needed and export Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "database-schema-visualizer",
    "name": "Database Schema Visualizer",
    "desc": "Paste CREATE TABLE statements (PostgreSQL, MySQL, SQLite) or DBML and see tables, keys and relations as an ER diagram. Export SVG or PNG.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "database-size-estimator",
    "name": "Database Size Estimator",
    "desc": "Estimate PostgreSQL table and index size from rows, column types and monthly growth, today and in 12 to 36 months, with alignment and pages shown.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "decision-matrix",
    "name": "Decision Matrix",
    "desc": "Weighted decision matrix: score options 1 to 10 against weighted criteria, see the ranking, how close it is, and which weight would flip it.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "design-tokens-generator",
    "name": "Design Tokens Generator",
    "desc": "Turn three brand colours into 50 to 950 OKLCH scales, plus spacing, radii, a type scale and shadows. Export CSS, Tailwind v4, Tailwind v3 or W3C JSON.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "dilution-calculator",
    "name": "Dilution Calculator",
    "desc": "Enter your ownership, the raise, pre-money valuation and option pool to see your stake after the round and what it is worth on paper.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "directory-submission-tracker",
    "name": "Directory Submission Tracker",
    "desc": "Track every launch site, directory and community you submit to: status, date, live link, cost and notes. Starter list of 30 places, CSV import and export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "eisenhower-matrix",
    "name": "Eisenhower Matrix",
    "desc": "Sort tasks into do first, schedule, delegate and drop. Add from the keyboard with ! and *, tick tasks off, and export a PNG or Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "email-list-cleaner",
    "name": "Email List Cleaner",
    "desc": "Paste or drop an email list to dedupe it, fix domain typos like gmial.com, and drop invalid, role and disposable addresses — all in your browser.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "email-metrics-calculator",
    "name": "Email Metrics Calculator",
    "desc": "Open, click, click-to-open, bounce, unsubscribe and spam complaint rates from one send, plus revenue per email, with deliverability checks.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "email-subject-preview",
    "name": "Email Subject Line Preview",
    "desc": "See your sender, subject and preview text in Gmail, Apple Mail and Outlook inboxes, light or dark, with length and spam checks.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "email-warm-up-planner",
    "name": "Email Warm-up Planner",
    "desc": "Plan how many emails each new inbox sends a day, from a start volume to a target, rising by a fixed step or a percentage. Day-by-day table and CSV.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "employee-turnover-calculator",
    "name": "Employee Turnover Calculator",
    "desc": "Turnover and retention rate over any period, split voluntary and involuntary, annualised, with the estimated cost of replacing leavers.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "env-diff-checker",
    "name": ".env Diff Checker",
    "desc": "Compare .env with .env.example: keys missing on each side, empty values, repeated keys, broken lines, secrets that look real, and a fresh example file with values emptied.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "error-budget-calculator",
    "name": "Error Budget Calculator",
    "desc": "How much of your SLO error budget is left, the burn rate, and when it runs out — from downtime minutes or failed requests.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "esop-pool-sizer",
    "name": "ESOP Pool Sizer",
    "desc": "Size an employee option pool from your hiring plan: grants in % or shares, a refresh buffer, and the shortfall against what is left in the pool.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "eu-vat-number-format-checker",
    "name": "EU VAT Number Format Checker",
    "desc": "Check a list of EU VAT numbers offline: right shape for the country and, where known, a correct check digit. No VIES lookup, nothing sent.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "exit-waterfall-calculator",
    "name": "Exit Waterfall Calculator",
    "desc": "Who gets what in a sale: debt and fees first, liquidation preferences by seniority, participating and capped classes, conversion solved together, common and options per share.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "expense-splitter",
    "name": "Expense Splitter",
    "desc": "Who owes whom after a trip or dinner: add who paid for what, split equally, by shares or exact amounts, and get the shortest settlement list in exact cents.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "faq-page-builder",
    "name": "FAQ Page Builder",
    "desc": "Write questions and answers once and get an accessible accordion, plain HTML, Markdown and matching FAQPage JSON-LD, with unsafe tags escaped and flagged.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "follower-growth-projector",
    "name": "Follower Growth Projector",
    "desc": "When do you hit 10k? Project followers by monthly percentage or weekly gain minus unfollows, with milestone dates and the pace a goal date needs.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "freemium-conversion-calculator",
    "name": "Freemium Conversion Calculator",
    "desc": "How many free users your MRR goal takes: paying customers, free users at your conversion rate, months at your signup pace and the value of one signup.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "fully-loaded-employee-cost",
    "name": "Fully Loaded Employee Cost",
    "desc": "The real cost per hire: salary plus employer taxes, benefits, equipment, software, office and recruiting, per month, per year and per paid hour.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "gdpr-checklist",
    "name": "GDPR Checklist",
    "desc": "A 49-step GDPR checklist for small SaaS teams: data mapping, lawful basis, privacy notice, cookies, DPAs, transfers, rights, breaches and accountability.",
    "category": "Security & Privacy",
    "module": "zp-devrel"
  },
  {
    "slug": "google-ads-preview",
    "name": "Google Ads Preview",
    "desc": "Build a responsive search ad: 15 headlines, 4 descriptions, pins, desktop and phone previews, rejection checks and a Google Ads Editor export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "google-ads-search-terms-analyzer",
    "name": "Google Ads Search Terms Analyzer",
    "desc": "Drop your Google Ads search terms report and see the spend that never converted, with a ready-to-paste negative keyword list. Read on your device.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "gross-margin-by-product",
    "name": "Gross Margin by Product",
    "desc": "Which products actually make money? Revenue and direct costs per product or plan, blended margin, contribution per customer and target flags.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "hacker-news-title-checker",
    "name": "Hacker News Title Checker",
    "desc": "Check your Hacker News title against the guidelines: capitals, exclamation marks, clickbait, Show HN rules, a cleaned-up title and a list preview.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "headcount-plan",
    "name": "Headcount Plan",
    "desc": "Plan hires over 24 months: month-by-month payroll and burn, each hire's cost and runway effect, department totals and cash runway with or without.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "headline-analyzer",
    "name": "Headline Analyzer",
    "desc": "Compare up to 5 headlines with a rule-based score: length, word balance, format, clarity and first/last words — every point explained.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "hiring-funnel-calculator",
    "name": "Hiring Funnel Calculator",
    "desc": "Work back from the hires you need to the applicants, final interviews, offers and interview hours, using your pass rate at each stage.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "hook-templates",
    "name": "Hook Templates",
    "desc": "63 opening lines for LinkedIn and X posts in 9 styles, with blanks for your topic, audience and result that fill in as you type.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "hreflang-tag-generator",
    "name": "hreflang Tag Generator",
    "desc": "Build hreflang tags for every language version of a page as HTML, sitemap entries or HTTP headers, with checks for en-UK and missing x-default.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "icp-builder",
    "name": "ICP Builder",
    "desc": "Define your ideal customer profile — company, buyers, pains, triggers and walk-away signs — and get a one-page profile, a who-we-sell-to paragraph and qualifying questions.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "idea-validation-scorecard",
    "name": "Idea Validation Scorecard",
    "desc": "Score up to 3 startup ideas on pain, willingness to pay, market, competition and reach, with a verdict out of 100 and what to test next.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "incident-message-templates",
    "name": "Incident Message Templates",
    "desc": "Fill in what broke once and get every outage update — investigating to postmortem and maintenance — for your status page, email, X and in-app banner.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "incident-postmortem-template",
    "name": "Incident Postmortem Template",
    "desc": "Write a blameless outage postmortem — severity, key times, timeline, 5 whys, lessons and owned action items — and copy it as Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "influencer-campaign-roi",
    "name": "Influencer Campaign ROI",
    "desc": "See which creators paid for themselves: CPM, cost per click and sale, ROAS, profit after margin and the sales each one needed to break even.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "interview-scorecard",
    "name": "Interview Scorecard",
    "desc": "Score candidates 1–4 against a weighted rubric with written levels, verdict thresholds and a knockout rule, then compare everyone best-first.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "investor-pipeline-tracker",
    "name": "Investor Pipeline Tracker",
    "desc": "A small fundraising CRM on your device: stages from to-contact to committed, follow-ups due, committed money against your round target, CSV and JSON backup.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "investor-update-generator",
    "name": "Investor Update Generator",
    "desc": "Write your monthly investor update in ten minutes: metrics with the change worked out, highlights, lowlights and specific asks, as a clean email.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "jargon-finder",
    "name": "Jargon Finder",
    "desc": "Paste an email, job post or landing page and every buzzword is marked, counted per 100 words and paired with plainer words, plus a plain version.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "job-description-builder",
    "name": "Job Description Builder",
    "desc": "Write a job post with role, level, remote policy, salary range, must-haves and hiring process, plus an inclusive language check that flags gendered, age-coded and exclusionary wording.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "jobs-to-be-done-builder",
    "name": "Jobs to Be Done Builder",
    "desc": "Turn customer interviews into job statements with checks on each one, map functional, emotional and social jobs and the four forces of progress, then export PNG or Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "jsonl-validator",
    "name": "JSONL Validator",
    "desc": "Check every line of a fine-tuning file for OpenAI chat or prompt and completion format, find bad lines and repeats, and download the valid lines only.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "kanban-board",
    "name": "Kanban Board",
    "desc": "A free offline task board in your browser: columns, cards with labels and due dates, WIP limits and overdue flags, saved on your device with Markdown, CSV and JSON backup export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "kano-model-analyzer",
    "name": "Kano Model Analyzer",
    "desc": "Paste Kano survey answers as CSV to sort each feature into attractive, one-dimensional, must-be, indifferent or reverse, with Better and Worse scores and a satisfaction chart.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "keyword-density-checker",
    "name": "Keyword Density Checker",
    "desc": "Paste copy or a page's HTML to see your top words and 2 and 3 word phrases, and where your target keywords appear: first 100 words, title or headings, last paragraph.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "keyword-match-type-formatter",
    "name": "Keyword Match Type Formatter",
    "desc": "Clean a messy keyword list and wrap it for Google Ads or Microsoft Advertising: broad, \"phrase\" and [exact], or negatives with a minus, with duplicates and rejected characters removed.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "keyword-mixer",
    "name": "Keyword Mixer",
    "desc": "Put products, modifiers and audiences in separate lists and get every keyword combination in one go, in plain, phrase and exact match, ready to paste into your ad platform.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "late-payment-interest-calculator",
    "name": "Late Payment Interest Calculator",
    "desc": "Work out the statutory interest and fixed compensation a late-paying client owes under EU, UK or French rules, or your own terms, with a reminder ready to send.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "launch-checklist",
    "name": "Launch Checklist",
    "desc": "A 40-task launch checklist for SaaS and Product Hunt launches, from two weeks before to the week after, with why each task matters and Markdown export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "launch-day-timeline",
    "name": "Launch Day Timeline",
    "desc": "Plan launch day hour by hour across time zones: Product Hunt Pacific time, Europe, the US and your own clock side by side, with a calendar download.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "lead-scoring-calculator",
    "name": "Lead Scoring Calculator",
    "desc": "Score leads on fit and engagement with your own rules, split them into SQL, MQL and cold, and import or export your list as CSV.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "lead-value-calculator",
    "name": "Lead Value Calculator",
    "desc": "Use your close rate, or MQL and SQL rates, with customer value to see what a lead is worth and the most you can pay per lead.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "lean-canvas-builder",
    "name": "Lean Canvas Builder",
    "desc": "Fill the 9 Lean Canvas boxes in the classic layout, start from an example, then export a clean PNG, PDF or Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "lifetime-deal-calculator",
    "name": "Lifetime Deal Calculator",
    "desc": "Compare a one-off lifetime deal with the subscriptions you give up, see when subscriptions overtake it and what support keeps costing.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "lighthouse-report-viewer",
    "name": "Lighthouse Report Viewer",
    "desc": "Open a Lighthouse JSON report to see category scores, core metrics like LCP and CLS, and failed audits sorted by estimated savings.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "loan-and-venture-debt-calculator",
    "name": "Loan and Venture Debt Calculator",
    "desc": "See monthly payments, total interest, fees, balloon and the real yearly cost of a loan or venture debt deal, with a full repayment schedule.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "ltv-calculator",
    "name": "LTV Calculator",
    "desc": "Work out customer lifetime value from revenue per customer, gross margin and churn, and check your LTV:CAC ratio and payback.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "magic-number-calculator",
    "name": "SaaS Magic Number Calculator",
    "desc": "Divide net new ARR by last quarter's sales and marketing spend to see sales efficiency, a verdict and the implied CAC payback.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "mail-merge-previewer",
    "name": "Mail Merge Previewer",
    "desc": "Paste a CSV and a template with column tags and fallbacks, preview every personalized email, spot missing values and export the merged CSV.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "markdown-table-generator",
    "name": "Markdown Table Generator",
    "desc": "Edit cells in a grid, paste from a spreadsheet, CSV or Markdown, set alignment, sort or transpose, and copy Markdown or HTML.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "max-cpa-calculator",
    "name": "Max CPA Calculator",
    "desc": "Find the most you can pay to acquire a customer from revenue, margin and lifetime at your target LTV:CAC, plus your max CPC.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "merge-tag-checker",
    "name": "Merge Tag Checker",
    "desc": "Paste an email template to catch broken merge tags, missing fallbacks and misspelled fields in any syntax, then preview each recipient.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "mrr-and-arr-calculator",
    "name": "MRR and ARR Calculator",
    "desc": "Add new, expansion, contraction and churned MRR to get ending MRR, ARR, net new MRR, growth and net revenue retention.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "mrr-growth-projector",
    "name": "MRR Growth Projector",
    "desc": "Enter today's MRR and net monthly growth to see the month you hit your target, MRR and ARR in 12 months, and the growth needed within a year.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "nda-generator",
    "name": "NDA Generator",
    "desc": "Fill in a mutual or one-way non-disclosure agreement in plain English, toggle the optional clauses, and download it as a PDF to sign.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "negative-keyword-list-builder",
    "name": "Negative Keyword List Builder",
    "desc": "Build a Google Ads negative keyword list from industry themes, add your own words and locations, and protect the terms you sell on.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "okr-builder",
    "name": "OKR Builder",
    "desc": "Write objectives and key results, track progress and confidence per key result, and export the quarter as Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "on-call-schedule-builder",
    "name": "On-call Schedule Builder",
    "desc": "Build a fair on-call rotation around leave and holidays, with a backup, fairness totals and .ics calendar files for the team or each person.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "onboarding-checklist-builder",
    "name": "Onboarding Checklist Builder",
    "desc": "A 30-60-90 day new-hire plan from engineer, sales or any-role templates, with an owner and weekday due date on every task.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "option-pool-shuffle-calculator",
    "name": "Option Pool Shuffle Calculator",
    "desc": "See your real pre-money valuation when the option pool is created before the investment, and what founders keep three ways.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "org-chart-maker",
    "name": "Org Chart Maker",
    "desc": "Build an org chart from people, titles, teams and managers, or paste a list, and download it as PNG or SVG.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "page-seo-audit-paste-html",
    "name": "Page SEO Audit (paste HTML)",
    "desc": "Paste a page's HTML for 20 on-page SEO checks with pass, warning or fail and a one-line fix for each.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "passive-voice-checker",
    "name": "Passive Voice Checker",
    "desc": "Find passive sentences in your draft, see the passive share, and get a tip to name who does the action.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "payment-fee-calculator",
    "name": "Payment Fee Calculator",
    "desc": "Compare Stripe, Paddle and Lemon Squeezy fees per payment, what you receive, and what to charge to keep the full price.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "pipeline-coverage-calculator",
    "name": "Pipeline Coverage Calculator",
    "desc": "Check if your sales pipeline can hit quota at your win rate, the gap, and how many new opportunities you need.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "poll-results-visualizer",
    "name": "Poll Results Visualizer",
    "desc": "Turn poll votes or percentages into a shareable chart image with shares that add up to exactly 100%, sized for X, LinkedIn or Instagram.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "positioning-statement-builder",
    "name": "Positioning Statement Builder",
    "desc": "Work through the five components of positioning and get a classic statement plus an elevator pitch, updated as you type.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "post-repurposer",
    "name": "Post Repurposer",
    "desc": "Turn an X thread into a LinkedIn post, or split a LinkedIn post into a numbered thread that fits 280 characters a tweet.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "posting-time-zone-converter",
    "name": "Posting Time Zone Converter",
    "desc": "Set posting times where each audience lives and see them all on your own clock, with the week view and clock changes ahead.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "prd-template",
    "name": "PRD Template",
    "desc": "Fill in a product requirements doc section by section and copy it as Markdown, with numbered requirements your team can cite.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "pre-and-post-money-valuation-calculator",
    "name": "Pre and Post-Money Valuation Calculator",
    "desc": "See what investors get, the price per share and new shares issued, whether the valuation quoted was pre-money or post-money.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "price-increase-impact-calculator",
    "name": "Price Increase Impact Calculator",
    "desc": "See how a new price changes your MRR after the customers you expect to lose, and the most churn you can afford.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "pricing-table-builder",
    "name": "Pricing Table Builder",
    "desc": "Design 2 to 4 pricing tiers with monthly and yearly prices, features and a highlighted plan, preview them, and copy one self-contained HTML file.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "privacy-policy-generator",
    "name": "Privacy Policy Generator",
    "desc": "Answer a short questionnaire about your data, regions and providers, then copy a plain-language GDPR and CCPA policy draft in Markdown or HTML.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "pro-rata-rights-calculator",
    "name": "Pro-rata Rights Calculator",
    "desc": "See how much an investor puts into the next round to keep their stake, what they own if they skip it, and the super pro rata amount.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "product-events-funnel",
    "name": "Product Events Funnel",
    "desc": "Drop an events CSV and build a funnel: users at each step, conversion, drop-off and median time between steps, strict or any order.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "product-hunt-launch-kit",
    "name": "Product Hunt Launch Kit",
    "desc": "Check your Product Hunt name, tagline and description lengths, write the first comment, get image sizes and a launch-day plan in your time zone.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "pto-tracker",
    "name": "PTO Tracker",
    "desc": "Track who is off and how many leave days each person has left: balances, a month calendar, overlap warnings and CSV or JSON backup, all in your browser.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "raci-matrix-builder",
    "name": "RACI Matrix Builder",
    "desc": "Put tasks in rows and people in columns, mark Responsible, Accountable, Consulted and Informed, and get checks for missing owners plus PNG, CSV and Markdown exports.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "redirect-rules-generator",
    "name": "Redirect Rules Generator",
    "desc": "Paste old and new URLs once and get redirect rules for Nginx, Apache, Netlify, Vercel, Cloudflare, Next.js or Caddy, with loops, chains and duplicates caught.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "referral-program-calculator",
    "name": "Referral Program Calculator",
    "desc": "Work out your viral coefficient K, the users referrals add cycle by cycle, and what each referred user costs next to paid ads.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "refund-policy-generator",
    "name": "Refund Policy Generator",
    "desc": "Answer questions about your refund window, renewals, trials and EU/UK consumers, then copy a plain-language refund policy draft in Markdown or HTML.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "release-checklist",
    "name": "Release Checklist",
    "desc": "A calm software release checklist: green CI, migrations, rollback plan, staged rollout and smoke tests, with progress, your own steps and Markdown export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "renewal-forecast",
    "name": "Renewal Forecast",
    "desc": "Drop a contracts CSV to see 12 months of renewals, ARR or MRR at risk, expected renewals and the next 90 days by owner \u2014 read on your device, never uploaded.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "revenue-based-financing-calculator",
    "name": "Revenue-Based Financing Calculator",
    "desc": "Enter the advance, repayment cap, revenue share and growth to see months to repay, total cost and the real APR of revenue-based financing.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "revenue-chart-beautifier",
    "name": "Revenue Chart Beautifier",
    "desc": "Paste monthly revenue and get a clean bar, line or area chart with a tidy axis and growth note \u2014 download a sharp PNG or an SVG.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "revenue-milestone-tracker",
    "name": "Revenue Milestone Tracker",
    "desc": "See when you hit $1k, $10k, $100k and $1M MRR at your growth rate or net new MRR, and the pace needed to hit a milestone by a date.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "revenue-recognition-schedule",
    "name": "Revenue Recognition Schedule",
    "desc": "Spread annual and multi-year SaaS contracts into monthly recognised revenue, with billings and deferred revenue by month and CSV export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "rice-prioritization",
    "name": "RICE Prioritization",
    "desc": "Score features by reach, impact, confidence and effort, see them ranked with bars, then copy a Markdown table or download CSV.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "risk-register",
    "name": "Risk Register",
    "desc": "Score company risks by likelihood and impact on a 5x5 heat map, with owners, review dates, top risks and Markdown or CSV export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "roadmap-builder",
    "name": "Roadmap Builder",
    "desc": "Build a Now, Next, Later or quarterly product roadmap with themed cards, then download it as a PNG image or copy it as Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "round-sizing-calculator",
    "name": "Round Sizing Calculator",
    "desc": "Work out how much to raise for 18 or 24 months of runway from your cash, burn, revenue growth and hiring plan, with dilution and a month-by-month cash table.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "rule-of-40-calculator",
    "name": "Rule of 40 Calculator",
    "desc": "Add revenue growth and profit margin to check the SaaS rule of 40, and see the growth or margin needed to reach 40%.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "runway-calculator",
    "name": "Runway Calculator",
    "desc": "See how many months of cash you have left from your balance, expenses and revenue, with growth, a zero-cash date and when to start raising.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "saas-quick-ratio",
    "name": "SaaS Quick Ratio",
    "desc": "Divide MRR added by MRR lost to get your SaaS quick ratio, with net new MRR and what it takes to reach a ratio of 4.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "safe-conversion-calculator",
    "name": "SAFE Conversion Calculator",
    "desc": "See how a post-money SAFE converts at the cap or discount in the next priced round, and what it owns after the new money.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "salary-band-builder",
    "name": "Salary Band Builder",
    "desc": "Build pay ranges for every level from one anchor midpoint, with step, spread, overlaps, a compa-ratio check and CSV export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "sales-capacity-planner",
    "name": "Sales Capacity Planner",
    "desc": "Work out how many reps to hire for an ARR target from quota, attainment, ramp and attrition, and what each month of delay costs.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "scenario-planner",
    "name": "Scenario Planner",
    "desc": "Project revenue, burn, cash and runway for base, bull and bear cases over 24 months and see which ones run out of cash.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "screenshot-beautifier",
    "name": "Screenshot Beautifier",
    "desc": "Turn a plain screenshot into a polished image with a browser frame, gradient background, padding, rounded corners and shadow.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "search-console-analyzer",
    "name": "Search Console Analyzer",
    "desc": "Drop your Google Search Console export to find page-two keywords, low-CTR titles worth rewriting and pages losing clicks.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "secondary-sale-calculator",
    "name": "Secondary Sale Calculator",
    "desc": "Selling some founder shares? See the proceeds before and after a placeholder tax, and the stake you keep, at a discount to the last round or a set price.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "security-txt-generator",
    "name": "security.txt Generator",
    "desc": "Build an RFC 9116 security.txt so researchers can report problems to you, with every field checked as you type.",
    "category": "Security & Privacy",
    "module": "zp-devrel"
  },
  {
    "slug": "sensitivity-table",
    "name": "Sensitivity Table",
    "desc": "See which input matters most: pick a runway, LTV, profit, MRR or CAC payback model, or your own formula, and grid two inputs against each other.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "server-log-analyzer",
    "name": "Server Log Analyzer",
    "desc": "Drop an Nginx or Apache access log to see traffic by hour, status codes, top pages, broken links, referrers and bot share — nothing uploaded.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "shopify-orders-analyzer",
    "name": "Shopify Orders Analyzer",
    "desc": "Drop your Shopify orders CSV for average order value, repeat customer rate, revenue by month, best sellers, discount codes and top countries.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "sla-response-time-calculator",
    "name": "SLA Response Time Calculator",
    "desc": "When is that ticket really due? Business hours, holidays and two time zones turn SLA targets into exact first-response and resolution deadlines.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "soc-2-readiness-checklist",
    "name": "SOC 2 Readiness Checklist",
    "desc": "Everything to have in place before a SOC 2 audit: scope, policies, access reviews, change management, incidents and evidence, with progress per section.",
    "category": "Security & Privacy",
    "module": "zp-devrel"
  },
  {
    "slug": "spf-and-dmarc-record-generator",
    "name": "SPF and DMARC Record Generator",
    "desc": "Tick the services that send mail as your domain and copy ready SPF and DMARC TXT records, with lookup counting and a record checker.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "sprint-capacity-planner",
    "name": "Sprint Capacity Planner",
    "desc": "How much can the team really take on? Days off, meetings and focus per person become the hours and story points available this sprint.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "startup-name-generator",
    "name": "Startup Name Generator",
    "desc": "Turn a few keywords into brandable name ideas: compounds, prefixes, blends, misspellings and invented words, with a starred shortlist.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "stock-option-value-calculator",
    "name": "Stock Option Value Calculator",
    "desc": "What could your startup options be worth at low, mid and high exits, after future dilution and investor preferences, before and after tax.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "stripe-export-analyzer",
    "name": "Stripe Export Analyzer",
    "desc": "Drop a Stripe Subscriptions or Payments CSV for MRR, churn, cohort retention and LTV, or net revenue and top customers. Nothing is uploaded.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "structured-data-validator",
    "name": "Structured Data Validator",
    "desc": "Paste JSON-LD or a page's HTML and check every block against Google's rules: required properties, ISO dates, plain-number prices and relative URLs.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "subscription-cost-auditor",
    "name": "Subscription Cost Auditor",
    "desc": "List your SaaS subscriptions, mark cuts, and see monthly and yearly totals, category spend, renewal months and yearly-billing savings.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "support-staffing-calculator",
    "name": "Support Staffing Calculator",
    "desc": "Erlang C staffing: agents needed on the line and to schedule for your contact volume, handle time, service level, shrinkage and occupancy cap.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "survey-results-analyzer",
    "name": "Survey Results Analyzer",
    "desc": "Drop a Google Forms, Typeform or Tally CSV for counts per question: choices, ratings with NPS, numbers, top words and filters. Nothing is uploaded.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "swot-builder",
    "name": "SWOT Builder",
    "desc": "Build a 2 x 2 SWOT grid with prompts, turn it into TOWS strategies, and export a 1600px PNG or Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "tech-debt-register",
    "name": "Tech Debt Register",
    "desc": "Score tech debt by impact, risk and effort, track hours lost per sprint and yearly cost, and export Markdown, CSV or a JSON backup.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "terms-of-service-generator",
    "name": "Terms of Service Generator",
    "desc": "Answer a questionnaire about your product, plans and rules for a plain-language terms draft in Markdown or HTML. A starting point, not legal advice.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "testimonial-card-maker",
    "name": "Testimonial Card Maker",
    "desc": "Turn a customer quote into a shareable image: stars, photo or initials, logo, six themes, square, X post or portrait PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "time-tracker",
    "name": "Time Tracker",
    "desc": "Track hours by client and project with a timer that survives reloads, manual entries, per-client rates, rounding and an invoice summary.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "time-zone-meeting-planner",
    "name": "Time Zone Meeting Planner",
    "desc": "Add cities and working hours, pick a date, and find the overlap slots with the local time for everyone, daylight saving handled.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "total-comp-calculator",
    "name": "Total Comp Calculator",
    "desc": "Compare two offers on salary, bonus and equity: average yearly total comp and grant value at today's price and low, mid and high exits.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "tracking-plan-builder",
    "name": "Tracking Plan Builder",
    "desc": "Plan analytics events with when they fire, properties, owner and status; the checker flags names that break your convention and offers the fix.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "traffic-and-capacity-estimator",
    "name": "Traffic and Capacity Estimator",
    "desc": "Turn daily users and usage into average and peak requests per second, bandwidth, and storage per month and years ahead.",
    "category": "Developer & Data",
    "module": "zp-devrel-planning"
  },
  {
    "slug": "unit-economics-dashboard",
    "name": "Unit Economics Dashboard",
    "desc": "Enter ARPA, gross margin, churn and CAC to see LTV, LTV:CAC, CAC payback and margin, each rated healthy, watch or problem.",
    "category": "Business & Collab",
    "module": "zp-devrel-planning"
  },
  {
    "slug": "uptime-and-sla-calculator",
    "name": "Uptime and SLA Calculator",
    "desc": "Turn 99.9%, 99.95%, 99.99% or any uptime target into allowed downtime per day, week, month, quarter and year, before you promise it.",
    "category": "Developer & Data",
    "module": "zp-devrel-planning"
  },
  {
    "slug": "usage-based-pricing-simulator",
    "name": "Usage-based Pricing Simulator",
    "desc": "Compare per-seat pricing, graduated and volume tiers, and a flat fee with overage on your own customers: each bill, revenue totals and who pays more.",
    "category": "Business & Collab",
    "module": "zp-devrel-planning"
  },
  {
    "slug": "user-persona-builder",
    "name": "User Persona Builder",
    "desc": "Build user persona cards with goals, frustrations, jobs to be done, tools and buying power. Add initials or a photo, then download a PNG or copy Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel-planning"
  },
  {
    "slug": "user-story-builder",
    "name": "User Story Builder",
    "desc": "Write user stories as As a, I want, so that, with Given, When, Then acceptance criteria, points and priority. Quality hints, Markdown and Jira CSV export.",
    "category": "Business & Collab",
    "module": "zp-devrel-planning"
  },
  {
    "slug": "value-proposition-canvas",
    "name": "Value Proposition Canvas",
    "desc": "Map customer jobs, pains and gains against your products, pain relievers and gain creators. Link each one, see the gaps, export PNG or Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "van-westendorp-price-analyzer",
    "name": "Van Westendorp Price Analyzer",
    "desc": "Paste the four Van Westendorp survey answers and get the price sensitivity curves, PMC, OPP, IPP, PME and the acceptable price range.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "vesting-schedule-visualizer",
    "name": "Vesting Schedule Visualizer",
    "desc": "Enter your grant, start date, cliff and schedule to see every vest date, what is vested today and what you would keep if you left.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "web-app-manifest-generator",
    "name": "Web App Manifest Generator",
    "desc": "Fill in your app name, colours, URLs and icons and get a checked manifest.webmanifest, head tags and PNG icons drawn from your logo.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "webhook-signature-checker",
    "name": "Webhook Signature Checker",
    "desc": "Paste a webhook raw body, signature header and signing secret to check Stripe, GitHub, Shopify, Slack, Svix, Paddle and Lemon Squeezy signatures.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "win-rate-and-sales-cycle-calculator",
    "name": "Win Rate and Sales Cycle Calculator",
    "desc": "Work out win rate, sales cycle and sales velocity from four totals or a deals export, and see what 10% better on each lever does.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "credit-note",
    "name": "Credit Note",
    "desc": "Issue a GST credit note against an original tax invoice — reverses the tax liability, with CGST/SGST or IGST shown as credit.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "expense-report",
    "name": "Expense Report",
    "desc": "Build a printable expense report from your receipts — totals as spent, with no GST added.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "pdf-restrict",
    "name": "Restrict PDF",
    "desc": "Apply printing, copying and editing restrictions to a PDF — opens without a password.",
    "category": "Security & Privacy",
    "module": "security"
  },
  {
    "slug": "pdf-to-webp",
    "name": "PDF to WebP",
    "desc": "Export PDF pages as WebP images in ZIP.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "proforma-invoice",
    "name": "Proforma Invoice",
    "desc": "Send a proforma invoice / quotation — clearly marked not a tax invoice, with estimated GST shown.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "purchase-order",
    "name": "Purchase Order",
    "desc": "Raise a purchase order with line items, delivery details and order totals.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "workflow",
    "name": "PDF Workflow",
    "desc": "Chain compress, watermark, page numbers, and flatten into one run.",
    "category": "Essential PDF",
    "module": "essential",
    "badge": "Pipeline"
  },
  {
    "slug": "merge-pdf",
    "name": "Merge PDF",
    "desc": "Combine PDFs in a custom order. Choose a page range for each file and save the selected pages in one document.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "pdf-reader",
    "name": "PDF Reader",
    "desc": "Paste a PDF link and read it — swipe, zoom, highlight, underline, circle and notes, then download the annotated copy. 100% in your browser.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "compress-pdf",
    "name": "Compress PDF",
    "desc": "Reduce PDF size with quality controls or a target file size. Compare the result with the original before sharing.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "pdf-size-analyzer",
    "name": "PDF Size Analyzer",
    "desc": "See why a PDF is large: images, fonts, streams, and metadata.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "split-pdf",
    "name": "Split PDF",
    "desc": "Divide a PDF into separate pages, equal parts or selected ranges and download the resulting files.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "delete-pdf-pages",
    "name": "Delete PDF Pages",
    "desc": "Remove specific pages by clicking or typing page ranges.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "extract-pdf-pages",
    "name": "Extract PDF Pages",
    "desc": "Save chosen pages as a new PDF or separate ZIP.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "organize-pages",
    "name": "Organize PDF Pages",
    "desc": "Reorder, rotate, or delete pages with live controls.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "rotate-pdf",
    "name": "Rotate PDF",
    "desc": "Rotate all or selected pages by 90, 180, or 270 degrees.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "crop-resize-pdf",
    "name": "Crop & Resize PDF",
    "desc": "Crop margins or resize every page to A4 or US Letter.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "pdf-to-zip",
    "name": "PDF to ZIP",
    "desc": "Bundle multiple PDF files into one local ZIP archive.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "split-pdf-by-size",
    "name": "Split PDF by Size",
    "desc": "Split a large PDF into measured parts under your MB/KB cap.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "split-pdf-in-half",
    "name": "Split PDF in Half",
    "desc": "Split into two halves or slice scanned book spreads down the middle.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "split-pdf-by-bookmarks",
    "name": "Split by Bookmarks",
    "desc": "Split chapters automatically at PDF outline bookmarks.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "pdf-bookmarks",
    "name": "PDF Bookmarks",
    "desc": "Add, edit or remove PDF bookmarks (outline) — nested chapters, paste a table of contents, or auto-detect chapters. Page content untouched.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "split-pdf-by-text",
    "name": "Split PDF by Text",
    "desc": "Start a new PDF file whenever a specific keyword appears.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "multiple-pages-per-sheet",
    "name": "Multiple Pages Per Sheet",
    "desc": "Arrange 2, 4, 6, 9, or 16 pages per sheet (N-up printing).",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "flip-pdf",
    "name": "Flip / Mirror PDF",
    "desc": "Mirror every page horizontally, vertically, or both.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "alternate-mix-pdf",
    "name": "Alternate Mix PDF",
    "desc": "Interleave odd and even scanned PDFs into one document.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "compress-pdf-to-50kb",
    "name": "Compress PDF to 50KB",
    "desc": "Try to compress a PDF to 50 KB or less. Check the final size and legibility before submission.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 50
    }
  },
  {
    "slug": "compress-pdf-to-100kb",
    "name": "Compress PDF to 100KB",
    "desc": "Try to compress a PDF to 100 KB or less. Check the final size and legibility before submission.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 100
    }
  },
  {
    "slug": "compress-pdf-to-200kb",
    "name": "Compress PDF to 200KB",
    "desc": "Try to compress a PDF to 200 KB or less. Check the final size and legibility before submission.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 200
    }
  },
  {
    "slug": "compress-pdf-to-300kb",
    "name": "Compress PDF to 300KB",
    "desc": "Try to compress a PDF to 300 KB or less. Check the final size and legibility before submission.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 300
    }
  },
  {
    "slug": "compress-pdf-to-500kb",
    "name": "Compress PDF to 500KB",
    "desc": "Try to compress a PDF to 500 KB or less. Check the final size and legibility before submission.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 500
    }
  },
  {
    "slug": "compress-pdf-to-1mb",
    "name": "Compress PDF to 1MB",
    "desc": "Try to compress a PDF to 1024 KB or less. Check the final size and legibility before submission.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 1024
    }
  },
  {
    "slug": "compress-pdf-to-2mb",
    "name": "Compress PDF to 2MB",
    "desc": "Try to compress a PDF to 2048 KB or less. Check the final size and legibility before submission.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 2048
    }
  },
  {
    "slug": "sign-pdf",
    "name": "Sign PDF",
    "desc": "Draw, type, or upload a signature right onto any PDF.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "thumbmark-generator",
    "name": "Thumbmark Maker",
    "desc": "Convert thumbprint photo to transparent PNG in black/blue/red/violet ink.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "fill-pdf-form",
    "name": "Fill PDF Form",
    "desc": "Fill AcroForm fields and optionally lock/flatten answers.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "redact-pdf",
    "name": "Redact PDF",
    "desc": "Permanently destroy sensitive areas with destructive raster redaction.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "add-watermark",
    "name": "Add Watermark",
    "desc": "Stamp custom text watermarks with opacity, angle, and color.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "page-numbers",
    "name": "Page Numbers",
    "desc": "Add customizable page numbers to header or footer.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "headers-footers",
    "name": "Headers & Footers",
    "desc": "Insert dynamic {page}, {total}, {date}, or static text.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "flatten-pdf",
    "name": "Flatten PDF",
    "desc": "Make forms & annotations permanently non-editable and strip metadata.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "invert-pdf",
    "name": "Invert / Dark Mode PDF",
    "desc": "Smart dark mode keeping photos natural, B&W, sepia, or grayscale.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "bates-numbering",
    "name": "Bates Numbering",
    "desc": "Add continuous zero-padded legal Bates stamps across pages.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "encrypt-pdf",
    "name": "Encrypt / Protect PDF",
    "desc": "Protect PDFs locally with strong AES-256 encryption.",
    "category": "Security & Privacy",
    "module": "security"
  },
  {
    "slug": "remove-password",
    "name": "Remove Password",
    "desc": "Decrypt password-protected PDFs you own right in your browser.",
    "category": "Security & Privacy",
    "module": "security"
  },
  {
    "slug": "unlock-pdf",
    "name": "Unlock PDF",
    "desc": "Remove printing/copying/editing restrictions from PDFs you own.",
    "category": "Security & Privacy",
    "module": "security"
  },
  {
    "slug": "auto-redact-pii",
    "name": "Auto-Redact PII",
    "desc": "Mask supported patterns in selectable text, including emails and phone numbers. Review the saved pages before sharing.",
    "category": "Security & Privacy",
    "module": "security"
  },
  {
    "slug": "privacy-scanner",
    "name": "Privacy Scanner",
    "desc": "Audit hidden metadata, scripts, attachments & revisions and strip them.",
    "category": "Security & Privacy",
    "module": "security"
  },
  {
    "slug": "redaction-checker",
    "name": "Redaction Checker",
    "desc": "Verify whether hidden text or incremental saves survive in a PDF.",
    "category": "Security & Privacy",
    "module": "security"
  },
  {
    "slug": "pdf-signature-checker",
    "name": "PDF Signature Checker",
    "desc": "Verify PDF digital signatures against CCA India roots, recognise e-Aadhaar / e-PAN / DigiLocker documents, unlock password-protected files, and download a verified display copy — all locally.",
    "category": "Security & Privacy",
    "module": "security"
  },
  {
    "slug": "fingerprint-pdf",
    "name": "Fingerprint PDF",
    "desc": "Compute SHA-256, SHA-1, and MD5 integrity hashes locally.",
    "category": "Security & Privacy",
    "module": "security"
  },
  {
    "slug": "edit-pdf-metadata",
    "name": "Edit PDF Metadata",
    "desc": "See every metadata field first — Title, Author, Subject, Keywords, Creator, Producer, dates, XMP stream and custom keys — then edit or remove each one, or remove all. Removed fields are deleted, not blanked.",
    "category": "Security & Privacy",
    "module": "security"
  },
  {
    "slug": "chat-with-pdf",
    "name": "Chat with PDF",
    "desc": "Find passages locally using a question, or send the question and extracted text to your configured AI provider.",
    "category": "AI & Smart",
    "module": "ai",
    "badge": "BYOK"
  },
  {
    "slug": "summarize-pdf",
    "name": "Summarize PDF",
    "desc": "Create a local extractive summary or use a configured external AI service to summarize document text.",
    "category": "AI & Smart",
    "module": "ai"
  },
  {
    "slug": "ocr-pdf",
    "name": "OCR PDF",
    "desc": "Recognize text on scanned PDF pages, then search or copy it from the exported document.",
    "category": "AI & Smart",
    "module": "ai",
    "badge": "Private"
  },
  {
    "slug": "compare-pdfs",
    "name": "Compare PDFs",
    "desc": "Word-level diff highlighting changes, numbers & dates + redline PDF export.",
    "category": "AI & Smart",
    "module": "ai"
  },
  {
    "slug": "repair-pdf",
    "name": "Repair PDF",
    "desc": "Recover damaged or truncated PDFs with multi-strategy rebuild.",
    "category": "AI & Smart",
    "module": "ai"
  },
  {
    "slug": "images-to-pdf",
    "name": "Images to PDF",
    "desc": "Combine JPG, PNG, WebP, SVG, BMP, GIF into Fit, A4, or Letter PDF.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "word-to-pdf",
    "name": "Word to PDF",
    "desc": "Convert .docx files into clean PDFs locally.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "excel-to-pdf",
    "name": "Excel to PDF",
    "desc": "Convert .xlsx, .xls, and .csv to PDF keeping number formats, dates, merged cells, colours, borders and pictures — choose sheets, paper, orientation and fit to width.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "pptx-to-pdf",
    "name": "PowerPoint to PDF",
    "desc": "Convert .pptx slide decks into PDF locally.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "html-to-pdf",
    "name": "HTML to PDF",
    "desc": "Convert raw HTML or .html files into PDF offline.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "create-pdf",
    "name": "Create PDF",
    "desc": "Write and format a new PDF document from scratch.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "latex-resume",
    "name": "LaTeX Resume Builder",
    "desc": "ATS-friendly resume builder exporting clean PDF and .tex source.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "markdown-to-pdf",
    "name": "Markdown to PDF",
    "desc": "Convert Markdown notes and docs into clean PDFs.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "csv-to-pdf",
    "name": "CSV to PDF",
    "desc": "Turn CSV files into clean paginated PDF tables.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "txt-to-pdf",
    "name": "TXT to PDF",
    "desc": "Convert plain text files with optional monospace & line numbers.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "ebook-to-pdf",
    "name": "Ebook to PDF",
    "desc": "Convert EPUB, HTML, and TXT ebooks into PDF locally.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "audio-to-pdf",
    "name": "Audio to PDF",
    "desc": "Transcribe speech/audio to a formatted PDF transcript in browser.",
    "category": "Convert to PDF",
    "module": "to-pdf"
  },
  {
    "slug": "png-to-pdf",
    "name": "PNG to PDF",
    "desc": "Convert lossless PNG screenshots to PDF keeping sharpness.",
    "category": "Convert to PDF",
    "module": "to-pdf",
    "preset": {
      "accept": "image/png"
    }
  },
  {
    "slug": "tiff-to-pdf",
    "name": "TIFF to PDF",
    "desc": "Convert TIFF images to PDF locally.",
    "category": "Convert to PDF",
    "module": "to-pdf",
    "preset": {
      "accept": "image/tiff,.tif,.tiff"
    }
  },
  {
    "slug": "webp-to-pdf",
    "name": "WebP to PDF",
    "desc": "Combine WebP images into a single PDF.",
    "category": "Convert to PDF",
    "module": "to-pdf",
    "preset": {
      "accept": "image/webp"
    }
  },
  {
    "slug": "jfif-to-pdf",
    "name": "JFIF to PDF",
    "desc": "Convert JFIF photos to PDF without server upload.",
    "category": "Convert to PDF",
    "module": "to-pdf",
    "preset": {
      "accept": ".jfif,image/jpeg"
    }
  },
  {
    "slug": "svg-to-pdf",
    "name": "SVG to PDF",
    "desc": "Render crisp high-res SVG graphics into PDF.",
    "category": "Convert to PDF",
    "module": "to-pdf",
    "preset": {
      "accept": "image/svg+xml,.svg"
    }
  },
  {
    "slug": "bmp-to-pdf",
    "name": "BMP to PDF",
    "desc": "Convert uncompressed BMP images into compact PDF.",
    "category": "Convert to PDF",
    "module": "to-pdf",
    "preset": {
      "accept": "image/bmp,.bmp"
    }
  },
  {
    "slug": "gif-to-pdf",
    "name": "GIF to PDF",
    "desc": "Convert GIF frames into PDF pages locally.",
    "category": "Convert to PDF",
    "module": "to-pdf",
    "preset": {
      "accept": "image/gif,.gif"
    }
  },
  {
    "slug": "pdf-to-word",
    "name": "PDF to Word",
    "desc": "Create a Word document with extracted PDF text and page images so diagrams stay visible.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-jpg",
    "name": "PDF to JPG",
    "desc": "Export PDF pages as high-resolution JPGs (up to 300 DPI) in ZIP.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-png",
    "name": "PDF to PNG",
    "desc": "Export PDF pages as lossless PNGs in ZIP.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-tiff",
    "name": "PDF to TIFF",
    "desc": "Export PDF pages as high-res printable raster bundle.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "extract-images",
    "name": "Extract Images",
    "desc": "Extract page images from any PDF locally.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-excel",
    "name": "PDF to Excel",
    "desc": "Extract rows from PDF text into an Excel workbook. Review inferred column breaks and totals.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-csv",
    "name": "PDF to CSV",
    "desc": "Save text rows from a PDF as a CSV file that you can inspect in a spreadsheet.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-pptx",
    "name": "PDF to PowerPoint",
    "desc": "Turn PDF pages into full-page images in a PowerPoint presentation, one slide per page.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "extract-text",
    "name": "Extract Text",
    "desc": "Copy or download all text from a PDF preserving paragraphs.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-html",
    "name": "PDF to HTML",
    "desc": "Export PDF pages into a clean standalone HTML document.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-epub",
    "name": "PDF to EPUB",
    "desc": "Convert PDF into reflowable EPUB for Kindle, Kobo & Apple Books.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-audio",
    "name": "PDF to Audio",
    "desc": "Read any PDF aloud with browser neural speech controls.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-handwriting",
    "name": "PDF to Handwriting",
    "desc": "Convert PDF text onto realistic ruled notebook handwriting pages.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "text-to-handwriting",
    "name": "Text to Handwriting",
    "desc": "Turn typed notes into realistic handwritten A4 PDF assignments.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "handwriting-to-pdf",
    "name": "Handwriting to PDF",
    "desc": "OCR handwritten photo/PDF notes into clean typed PDF.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "invoice-generator",
    "name": "Invoice Generator",
    "desc": "Make a professional invoice with logo, templates, any currency, multiple taxes, discounts, shipping, part payments, payment QR and signature — saved in your browser.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "gst-invoice",
    "name": "GST Invoice Generator",
    "desc": "CGST/SGST/IGST auto-calc, GSTIN checksum validation & PDF export.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "gst-filing-prep",
    "name": "GST Filing Prep",
    "desc": "Label annexures, merge, and auto-compress under the 5 MB portal limit.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "pos-billing",
    "name": "POS Billing",
    "desc": "Thermal receipt PDFs, product catalog, and cart saved locally.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "p2p-share",
    "name": "P2P File Share",
    "desc": "Direct browser-to-browser direct peer-to-peer transfer via SDP code.",
    "category": "Business & Collab",
    "module": "business",
    "badge": "Private"
  },
  {
    "slug": "collab-whiteboard",
    "name": "Collab Whiteboard",
    "desc": "Real-time drawing canvas with PNG export.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "scan-to-pdf",
    "name": "Scan to PDF",
    "desc": "Capture pages via webcam/phone camera with contrast boost & PDF export.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "add-caption",
    "name": "Add Caption",
    "desc": "Put a bold caption over a photo and save the image as a PNG with the caption built in.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "add-days",
    "name": "Add Days",
    "desc": "Find the date and weekday a set number of calendar or business days before or after a starting date.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "add-text-to-image",
    "name": "Add Text To Image",
    "desc": "Turn a photo and a short line of text into one shareable PNG, with the text centered near the top.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "age-calculator",
    "name": "Age Calculator",
    "desc": "Calculate age on a date you choose and count the days until the next birthday.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "amount-in-words",
    "name": "Amount In Words",
    "desc": "Spell out a payment amount in rupees, US dollars, euros or British pounds.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "app-icon-generator",
    "name": "App Icon Generator",
    "desc": "Turn one source image into seven square PNG icons, from 16 px to 512 px, in a ZIP.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "area-converter",
    "name": "Area Converter",
    "desc": "Convert land or floor area between square metres, square feet, acres and other units.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "ascii-converter",
    "name": "ASCII Converter",
    "desc": "Compare plain-text characters with their numeric ASCII representations.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ascii-table",
    "name": "ASCII Table",
    "desc": "Look up ASCII characters and their code values in a reference table.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "aspect-ratio",
    "name": "Aspect Ratio",
    "desc": "Compare width and height or work out a missing dimension while preserving the proportions.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "audio-converter",
    "name": "Audio Converter",
    "desc": "Convert an audio file to a different format and preview the result.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-fade",
    "name": "Audio Fade",
    "desc": "Set fade-in and fade-out lengths to soften the start and end of a recording.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-inspector",
    "name": "Audio Inspector",
    "desc": "Check the duration, sample rate and channels of an audio file.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-joiner",
    "name": "Audio Joiner",
    "desc": "Combine several audio clips into one continuous track.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-pitch",
    "name": "Audio Pitch",
    "desc": "Shift a recording up or down in semitones without changing its length.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-spectrogram",
    "name": "Audio Spectrogram",
    "desc": "See how the frequencies in an audio recording change over time.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-speed",
    "name": "Audio Speed",
    "desc": "Play a recording faster or slower, shifting its pitch along with the speed.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-tempo",
    "name": "Audio Tempo",
    "desc": "Change the tempo of a recording while keeping its pitch.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-trimmer",
    "name": "Audio Trimmer",
    "desc": "Keep a selected portion of an audio recording and remove unwanted material at the ends.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-volume",
    "name": "Audio Volume",
    "desc": "Raise or lower the volume of an audio clip before exporting it.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-waveform",
    "name": "Audio Waveform",
    "desc": "View a waveform to find peaks, pauses and quieter sections in an audio clip.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "average-calculator",
    "name": "Average Calculator",
    "desc": "Paste a list of numbers to find the mean and see how it compares with the median.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "avif-to-jpg",
    "name": "AVIF To JPG",
    "desc": "Convert an AVIF image to JPEG for apps that do not support AVIF, with a quality control for the export.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "avif-to-png",
    "name": "AVIF To PNG",
    "desc": "Save an AVIF image as a still PNG for editing or use in apps that cannot open AVIF.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "axios-generator",
    "name": "Axios Generator",
    "desc": "Draft an Axios request snippet from an example URL and HTTP method.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "background-generator",
    "name": "Background Generator",
    "desc": "Make a PNG backdrop from shapes, grain, or a gradient. Set the colors and choose a phone, desktop, or tile size.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "barcode-generator",
    "name": "Barcode Generator",
    "desc": "Enter a value, choose a barcode format, and export the resulting bars as PNG or SVG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "base32-encoder",
    "name": "Base32 Encoder",
    "desc": "Represent a text sample with the Base32 alphabet.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "base64",
    "name": "Base64",
    "desc": "Convert text to or from a Base64 representation and compare both forms.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "base64-decode",
    "name": "Base64 Decode",
    "desc": "Recover readable text from a Base64 sample.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "batch-compress",
    "name": "Batch Compress",
    "desc": "Compress several images in one batch and check the file sizes before replacing your originals.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "batch-convert",
    "name": "Batch Convert",
    "desc": "Change the format of several images together and download the results as a ZIP archive.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "batch-crop",
    "name": "Batch Crop",
    "desc": "Draw a crop on the first photo, apply the same relative area to the batch, and download the results in a ZIP.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "batch-images",
    "name": "Batch Images",
    "desc": "Apply the same dimensions, format, rotation, or horizontal flip to several images and save the results together.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "batch-rename",
    "name": "Batch Rename",
    "desc": "Preview a naming pattern for several files before downloading renamed copies.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "batch-resize",
    "name": "Batch Resize",
    "desc": "Set the output dimensions for a group of images and download the resized copies in one ZIP.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "batch-rotate",
    "name": "Batch Rotate",
    "desc": "Turn several photos by the same quarter-turn and export the rotated copies together.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "binary-converter",
    "name": "Binary Converter",
    "desc": "Translate a value between binary notation and a more readable form.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "binaural-beats",
    "name": "Binaural Beats",
    "desc": "Play slightly different tones in each ear to hear a binaural beat through headphones.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "blur-image",
    "name": "Blur Image",
    "desc": "Soften a photo across the whole frame with an adjustable blur radius.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "bmi-calculator",
    "name": "BMI Calculator",
    "desc": "Enter height in centimetres and weight in kilograms to calculate body mass index.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "bmp-to-png",
    "name": "BMP To PNG",
    "desc": "Turn a BMP bitmap into a PNG you can use on websites and in image editors.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "bold-text-generator",
    "name": "Bold Text Generator",
    "desc": "Convert Latin letters to bold Unicode text you can paste into a bio or post.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "border-radius",
    "name": "Border Radius",
    "desc": "Round the corners of a box and copy the resulting CSS border-radius.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "break-even-calculator",
    "name": "Break Even Calculator",
    "desc": "Find the number of sales and revenue needed to cover fixed costs at a given price and unit cost.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "browser-info",
    "name": "Browser Info",
    "desc": "See which browser and device details this tab can report.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "browser-mockup",
    "name": "Browser Mockup",
    "desc": "Present a screenshot in a window frame with a colored backdrop, then export a PNG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "bubble-text",
    "name": "Bubble Text",
    "desc": "Wrap each letter in a circle for a playful heading or username.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "bytes-converter",
    "name": "Bytes Converter",
    "desc": "Convert a file size between bits, bytes, kilobytes, megabytes and larger units.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "cagr-calculator",
    "name": "CAGR Calculator",
    "desc": "Find the compound annual growth rate between two values over a given number of years.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "calorie-calculator",
    "name": "Calorie Calculator",
    "desc": "Estimate basal metabolic rate and daily maintenance calories for a selected activity level.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "camel-case",
    "name": "Camel Case",
    "desc": "Turn a phrase into a variable name like monthlySalesTotal.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "caption-formatter",
    "name": "Caption Formatter",
    "desc": "Trim caption lines, capitalize their first letters and tidy blank lines.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "case-converter",
    "name": "Case Converter",
    "desc": "Switch between 11 capitalization and naming styles, from title case to snake_case.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "character-counter",
    "name": "Character Counter",
    "desc": "Check the length of a message or headline against a character limit.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "chmod-calculator",
    "name": "Chmod Calculator",
    "desc": "Compare file permission checkboxes with their numeric representation.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "cidr-splitter",
    "name": "CIDR Splitter",
    "desc": "Compare sample address blocks and their smaller CIDR subdivisions.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "circle-crop",
    "name": "Circle Crop",
    "desc": "Clip an image to a centered circle and export a PNG with transparency around the circle.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "clamp-generator",
    "name": "Clamp Generator",
    "desc": "Set minimum and maximum text sizes to generate a fluid CSS clamp() rule.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "code-point-converter",
    "name": "Code Point Converter",
    "desc": "Match a character with its Unicode code point.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "code-to-image",
    "name": "Code To Image",
    "desc": "Paste a code snippet and render it in a dark monospace panel on a PNG of your chosen size.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "color-blindness-simulator",
    "name": "Color Blindness Simulator",
    "desc": "Preview how a color may look with different types of color vision deficiency.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "color-extractor",
    "name": "Color Extractor",
    "desc": "Upload any photo to extract its dominant color palette with HEX, RGB, and CSS codes locally.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "color-tools",
    "name": "Color Tools",
    "desc": "Pick colors and preview how they work together before using them in CSS.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "colorize-image",
    "name": "Colorize Image",
    "desc": "Tint a photo with a chosen color and adjust how strongly it blends with the original.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "commission-calculator",
    "name": "Commission Calculator",
    "desc": "Calculate sales commission and see total earnings after adding a base salary.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "compound-interest",
    "name": "Compound Interest",
    "desc": "Project a starting amount with annual compounding and see how much of the total is interest.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "constant-case",
    "name": "Constant Case",
    "desc": "Format words as uppercase constants like MAX_FILE_SIZE.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "contact-sheet",
    "name": "Contact Sheet",
    "desc": "Lay out several photos in a four-column PNG contact sheet with filenames under the thumbnails.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "contrast-checker",
    "name": "Contrast Checker",
    "desc": "Compare a foreground color with its background to check text contrast.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "conventional-commit",
    "name": "Conventional Commit",
    "desc": "Format a commit message with a type, scope and short description.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "conversion-rate",
    "name": "Conversion Rate",
    "desc": "Find the percentage of visitors who completed a purchase, signup or other conversion.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "countdown-timer",
    "name": "Countdown Timer",
    "desc": "Set a duration in minutes and seconds, then start, pause or reset the countdown.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "cpc-calculator",
    "name": "CPC Calculator",
    "desc": "Divide campaign spend by clicks to find the average cost per click.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "cpm-calculator",
    "name": "CPM Calculator",
    "desc": "Calculate the cost of 1,000 ad impressions from total spend and impressions.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "cron-helper",
    "name": "Cron Helper",
    "desc": "Draft a recurring schedule and review the corresponding cron fields.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "css-blob-generator",
    "name": "CSS Blob Generator",
    "desc": "Shape an irregular rounded blob and copy the CSS for your design.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-button-generator",
    "name": "CSS Button Generator",
    "desc": "Style a button and copy the CSS for the look you like.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-formatter",
    "name": "CSS Formatter",
    "desc": "Turn compact CSS into indented rules that are easier to read and edit.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-minifier",
    "name": "CSS Minifier",
    "desc": "Remove excess whitespace from CSS to make a more compact stylesheet.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-noise-generator",
    "name": "CSS Noise Generator",
    "desc": "Add a grainy texture to a background and preview the CSS effect.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-pattern-generator",
    "name": "CSS Pattern Generator",
    "desc": "Preview repeating CSS backgrounds and copy the pattern for your page.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-playground",
    "name": "CSS Playground",
    "desc": "Edit CSS and see the changes in a live preview.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-shadow",
    "name": "CSS Shadow",
    "desc": "Adjust the blur and offset of a box shadow and copy its CSS.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "csv-analyzer",
    "name": "CSV Analyzer",
    "desc": "Inspect a CSV table to understand its rows, columns and sample values.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-chart",
    "name": "CSV Chart",
    "desc": "Plot values from a CSV table to compare columns visually.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-cleaner",
    "name": "CSV Cleaner",
    "desc": "Tidy inconsistent fields in a CSV before importing it into a spreadsheet.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-delimiter-converter",
    "name": "CSV Delimiter Converter",
    "desc": "Change the separator between fields in a delimited text file.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-duplicates",
    "name": "CSV Duplicates",
    "desc": "Identify repeated records in a CSV for review before removing them.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-formatter",
    "name": "CSV Formatter",
    "desc": "Reformat pasted CSV data and inspect how rows and fields are separated.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-merge-columns",
    "name": "CSV Merge Columns",
    "desc": "Combine values from selected CSV columns into one field.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-missing",
    "name": "CSV Missing",
    "desc": "Find empty cells in a CSV table before using the data in a report.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-sort-filter",
    "name": "CSV Sort Filter",
    "desc": "Reorder CSV rows or narrow the table to matching records.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-split-column",
    "name": "CSV Split Column",
    "desc": "Separate a combined CSV field into multiple columns.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-studio",
    "name": "CSV Studio",
    "desc": "Inspect and transform a CSV table before saving the revised data.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-to-json",
    "name": "CSV To JSON",
    "desc": "Turn CSV rows into JSON objects for a data import or application fixture.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-to-sql",
    "name": "CSV To SQL",
    "desc": "Convert tabular CSV rows into draft SQL statements for review.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-to-tsv",
    "name": "CSV To TSV",
    "desc": "Convert a comma-separated file to tab-separated rows for a spreadsheet import.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-validator",
    "name": "CSV Validator",
    "desc": "Check a CSV for structural problems such as inconsistent field counts.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ctr-calculator",
    "name": "CTR Calculator",
    "desc": "See what percentage of ad impressions led to clicks.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "curl-converter",
    "name": "Curl Converter",
    "desc": "Reformat a sample cURL command as a request in another notation.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "curl-generator",
    "name": "Curl Generator",
    "desc": "Create a cURL example for HTTP request documentation.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "cursive-text-generator",
    "name": "Cursive Text Generator",
    "desc": "Convert plain letters into Unicode script characters for decorative text.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "date-difference",
    "name": "Date Difference",
    "desc": "Measure the gap between two calendar dates in days and weeks.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "decrypt-file",
    "name": "Decrypt File",
    "desc": "Open a compatible encrypted file. Keep your original until the restored copy is checked.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "decrypt-text",
    "name": "Decrypt Text",
    "desc": "Recover a readable message from a supported encrypted text format.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "dice-roller",
    "name": "Dice Roller",
    "desc": "Roll d4, d6, d8, d10, d12, d20, and d100 tabletop dice with instant totals.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "diff-checker",
    "name": "Diff Checker",
    "desc": "Compare two text versions and spot insertions, removals or changes.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "discount-calculator",
    "name": "Discount Calculator",
    "desc": "See how much a discount saves and what you pay after sales tax.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "dot-case",
    "name": "Dot Case",
    "desc": "Join words with periods to make labels like account.billing.email.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "dpi-calculator",
    "name": "DPI Calculator",
    "desc": "Calculate pixels per inch from image dimensions and diagonal size, and check print size at 300 DPI.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "dtmf-generator",
    "name": "DTMF Generator",
    "desc": "Generate the paired tones associated with telephone keypad digits.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "duotone-generator",
    "name": "Duotone Generator",
    "desc": "Choose separate shades for shadows and highlights, then blend a two-color treatment into your photo.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "duplicate-files",
    "name": "Duplicate Files",
    "desc": "Find possible duplicate files in a selected group without deleting the originals.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "duplicate-word-finder",
    "name": "Duplicate Word Finder",
    "desc": "Find repeated words and see how many times each appears in a draft.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "duration-calculator",
    "name": "Duration Calculator",
    "desc": "Add or subtract two lengths of time, or find the absolute difference between them.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "ean-barcode",
    "name": "EAN Barcode",
    "desc": "Generate EAN barcodes from product digits, check the input, and save the bars as PNG or SVG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "edge-detection",
    "name": "Edge Detection",
    "desc": "Trace brightness edges in a picture and raise the threshold to hide weaker outlines.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "electricity-cost-calculator",
    "name": "Electricity Cost Calculator",
    "desc": "Estimate daily energy use and 30-day running costs from appliance wattage, hours and price per kWh.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "emboss-image",
    "name": "Emboss Image",
    "desc": "Give a still image a raised relief look by highlighting the differences between neighboring pixels.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "emi-calculator",
    "name": "EMI Calculator",
    "desc": "Estimate the monthly instalment, total repayment and interest for a loan term in years.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "encrypt-file",
    "name": "Encrypt File",
    "desc": "Make an encrypted copy of a selected file without replacing the original.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "encrypt-text",
    "name": "Encrypt Text",
    "desc": "Create an encrypted representation of a text message and keep the source separately.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "exponent-calculator",
    "name": "Exponent Calculator",
    "desc": "Raise a base number to a power and see the result in exponential notation when needed.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "extract-audio",
    "name": "Extract Audio",
    "desc": "Save the sound from a video as a separate audio file.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "extract-emails",
    "name": "Extract Emails",
    "desc": "Pull email addresses from pasted text and list each distinct address once.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "extract-hashtags",
    "name": "Extract Hashtags",
    "desc": "Collect the unique hashtags in a caption or a batch of posts.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "extract-mentions",
    "name": "Extract Mentions",
    "desc": "List the @mentions in a post without copying the surrounding text.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "extract-numbers",
    "name": "Extract Numbers",
    "desc": "Pull out integers, negative numbers and decimals, one value per line.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "extract-phone-numbers",
    "name": "Extract Phone Numbers",
    "desc": "Find likely phone numbers in pasted text and review the matches together.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "extract-urls",
    "name": "Extract Urls",
    "desc": "Collect distinct HTTP and HTTPS links from notes, articles or messages.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "factorial-calculator",
    "name": "Factorial Calculator",
    "desc": "Calculate n! for whole numbers from 0 through 1000. See the full integer rather than a rounded value in scientific notation.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "fancy-text-generator",
    "name": "Fancy Text Generator",
    "desc": "Preview bold, script, circled and other Unicode styles before copying your text.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "fancy-to-plain-text",
    "name": "Fancy To Plain Text",
    "desc": "Convert stylized Unicode letters to plain text and strip common accent marks.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "favicon-generator",
    "name": "Favicon Generator",
    "desc": "Generate seven square favicon PNG sizes from a logo or picture and download the set as a ZIP.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "fetch-generator",
    "name": "Fetch Generator",
    "desc": "Draft a JavaScript fetch example for a URL and request method.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "file-compare",
    "name": "File Compare",
    "desc": "Check whether two selected files contain the same data.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "file-hash",
    "name": "File Hash",
    "desc": "MD5, SHA-1/256/384/512 and HMAC hashes for a file or text — Hex/Base64, uppercase, expected-hash verify, per-hash copy. On-device, zero upload.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "file-inspector",
    "name": "File Inspector",
    "desc": "Review a file’s name, type and size before processing it.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "file-size-analyzer",
    "name": "File Size Analyzer",
    "desc": "Inspect the byte size of selected files and compare storage requirements.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "file-type-detector",
    "name": "File Type Detector",
    "desc": "Compare a file’s reported format with the type suggested by its contents.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "film-grain",
    "name": "Film Grain",
    "desc": "Add a fine textured grain to the photo instead of smoothing its pixels.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "find-replace",
    "name": "Find Replace",
    "desc": "Replace every exact match for a word or phrase and preview the edited text.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "folder-inspector",
    "name": "Folder Inspector",
    "desc": "Browse the contents of a selected folder and review its files.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "font-inspector",
    "name": "Font Inspector",
    "desc": "Preview sample text and inspect the selected font’s appearance.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "font-pairing",
    "name": "Font Pairing",
    "desc": "Compare heading and body fonts together before styling a page.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "fraction-calculator",
    "name": "Fraction Calculator",
    "desc": "Calculate with fractions and simplify the result.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "freelance-rate-calculator",
    "name": "Freelance Rate Calculator",
    "desc": "Work out the hourly rate that matches an annual income target and your billable hours.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "frequency-sweep",
    "name": "Frequency Sweep",
    "desc": "Play a tone that sweeps between two frequencies over a chosen duration.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "fuel-cost-calculator",
    "name": "Fuel Cost Calculator",
    "desc": "Estimate litres of fuel and trip cost from distance, kilometres per litre and the local fuel price.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "gamma-correction",
    "name": "Gamma Correction",
    "desc": "Adjust a photo’s midtones with a gamma correction preset before downloading a new copy.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "gcd-lcm",
    "name": "GCD LCM",
    "desc": "Find the greatest common divisor and least common multiple of two or three integers.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "gif-frames",
    "name": "GIF Frames",
    "desc": "Extract animated GIF frames as numbered PNG files and download them together in a ZIP.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "gif-maker",
    "name": "GIF Maker",
    "desc": "Arrange still images into an animated GIF with a shared frame delay, loop setting, and output width.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "gif-to-png",
    "name": "GIF To PNG",
    "desc": "Save a GIF as one still PNG. To keep the individual animation frames, use GIF Frames instead.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "git-branch-name",
    "name": "Git Branch Name",
    "desc": "Turn a short task description into a consistent branch name.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "git-commands",
    "name": "Git Commands",
    "desc": "Look up common Git terms and commands by the task you want to perform.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "github-url-parser",
    "name": "Github URL Parser",
    "desc": "Separate a GitHub link into repository and path details.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "gitignore-generator",
    "name": "Gitignore Generator",
    "desc": "Draft ignore rules for files that do not belong in a project commit.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "glassmorphism-generator",
    "name": "Glassmorphism Generator",
    "desc": "Preview a frosted glass panel and copy its CSS blur and transparency settings.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "golden-ratio",
    "name": "Golden Ratio",
    "desc": "Find the longer and shorter dimensions that pair with a given length in the golden ratio.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "gradient-generator",
    "name": "Gradient Generator",
    "desc": "Blend colors in a gradient and copy the CSS background.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "grayscale-image",
    "name": "Grayscale Image",
    "desc": "Remove color from a photo to make a grayscale still image.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "green-screen-remover",
    "name": "Green Screen Remover",
    "desc": "Key out a solid green or chosen background color and adjust the tolerance to control the cutout.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "grid-calculator",
    "name": "Grid Calculator",
    "desc": "Calculate column widths for a layout with a chosen number of columns and gutters.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "halftone-generator",
    "name": "Halftone Generator",
    "desc": "Turn photo tones into a halftone dot pattern and set the cell size for finer or coarser dots.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "hash-generator",
    "name": "Hash Generator",
    "desc": "Compare digest values for sample input. A hash does not encrypt the original.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "hashtag-formatter",
    "name": "Hashtag Formatter",
    "desc": "Turn a list of words into a space-separated row of hashtags.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "hex-decoder",
    "name": "Hex Decoder",
    "desc": "Convert hexadecimal byte pairs back into text.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "hex-encoder",
    "name": "Hex Encoder",
    "desc": "Represent the bytes in a text sample as hexadecimal values.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "hex-viewer",
    "name": "Hex Viewer",
    "desc": "Inspect a selected file’s bytes in a hexadecimal view.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-decode",
    "name": "HTML Decode",
    "desc": "Turn HTML character references back into readable text.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-entities",
    "name": "HTML Entities",
    "desc": "Compare special characters with their escaped HTML equivalents.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-formatter",
    "name": "HTML Formatter",
    "desc": "Indent HTML elements to make nested markup easier to review.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-minifier",
    "name": "HTML Minifier",
    "desc": "Reduce extra whitespace in HTML and compare the result with the source.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-playground",
    "name": "HTML Playground",
    "desc": "Preview how a small HTML example renders as you edit its markup.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-to-markdown",
    "name": "HTML To Markdown",
    "desc": "Convert HTML headings, links and common formatting into editable Markdown.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "http-client",
    "name": "HTTP Client",
    "desc": "Compose a sample API request and review the response. Sending it contacts the selected service.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "http-headers-reference",
    "name": "HTTP Headers Reference",
    "desc": "Look up common HTTP header names and their roles in a request or response.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "http-status",
    "name": "HTTP Status",
    "desc": "Find the meaning of an HTTP response code in a status reference.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "httpie-generator",
    "name": "Httpie Generator",
    "desc": "Format an example HTTP request in HTTPie syntax.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "hue-shift",
    "name": "Hue Shift",
    "desc": "Rotate an image’s colors around the hue wheel by a chosen angle.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-border",
    "name": "Image Border",
    "desc": "Draw a border inside the edges of a photo and choose its width and color.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-color-blindness",
    "name": "Image Color Blindness",
    "desc": "Preview how a photo’s colors may appear under several color-vision deficiency simulations.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-combine",
    "name": "Image Combine",
    "desc": "Join multiple images side by side in file order and save them as one PNG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-compare",
    "name": "Image Compare",
    "desc": "Inspect two images side by side to check a crop, color adjustment or change in compression.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-compress",
    "name": "Image Compress",
    "desc": "Reduce photo file size with WebP or JPEG. Choose a quality setting, then compare the exported file with the original.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "gemini-watermark-remover",
    "name": "Gemini Watermark Remover",
    "desc": "Remove the visible Gemini watermark from AI-generated images with pixel-exact reverse alpha blending — 100% local, no upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-convert",
    "name": "Image Convert",
    "desc": "Convert images to PNG, JPEG or WebP. Choose the output format for each job and download the converted files.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-crop",
    "name": "Image Crop",
    "desc": "Select a rectangle to keep and remove the surrounding pixels from the exported photo.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-dimensions",
    "name": "Image Dimensions",
    "desc": "Check the width and height of a picture in pixels before uploading or printing it.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-effects",
    "name": "Image Effects",
    "desc": "Pick a photo effect such as duotone or vignette, or try a filter preset, and export the treated image.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-flip",
    "name": "Image Flip",
    "desc": "Mirror an image horizontally or vertically without rotating the entire canvas.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-optimizer",
    "name": "Image Optimizer",
    "desc": "Choose dimensions, format, and quality before re-encoding a photo, then compare the export with the original.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-palette",
    "name": "Image Palette",
    "desc": "Pick out up to eight dominant colors from a photo for a palette you can reuse.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-pixelate",
    "name": "Image Pixelate",
    "desc": "Mark image regions and cover them with pixel blocks. Use a solid block instead for sensitive text.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-redact",
    "name": "Image Redact",
    "desc": "Draw regions to cover in a copy of your image. Choose solid black rather than blur for sensitive details.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-resize",
    "name": "Image Resize",
    "desc": "Change the pixel width and height of an image to fit a thumbnail, document or upload field.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-rotate",
    "name": "Image Rotate",
    "desc": "Turn a photo that opens sideways or upside down and save the corrected version.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-split",
    "name": "Image Split",
    "desc": "Divide an image into a grid and save the tiles in a ZIP. Check the last row and column before discarding the original.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-to-ascii",
    "name": "Image To ASCII",
    "desc": "Translate a picture’s light and dark areas into an 80-column block of ASCII text.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-to-base64",
    "name": "Image To Base64",
    "desc": "Encode a picture as Base64 for use in a data field or embedded image.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-to-ico",
    "name": "Image To ICO",
    "desc": "Make an ICO with 16, 32, 48, and 256 px images from a source logo or picture.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-transform",
    "name": "Image Transform",
    "desc": "Rotate or mirror a picture, optionally change its pixel dimensions, and export a new image.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-viewer",
    "name": "Image Viewer",
    "desc": "Inspect an image with zoom, background controls, dimensions, and EXIF fields when available.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-watermark",
    "name": "Image Watermark",
    "desc": "Add a visible mark to a photo before sharing a preview or proof.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "inflation-calculator",
    "name": "Inflation Calculator",
    "desc": "Compare the future cost of an item with the purchasing power of the same amount at a chosen inflation rate.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "instagram-post-image",
    "name": "Instagram Post Image",
    "desc": "Fit a photo to a 1080 × 1080 square and add a headline for an Instagram feed image.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "instagram-story-image",
    "name": "Instagram Story Image",
    "desc": "Compose a 1080 × 1920 Instagram Story graphic with a photo, headline, and optional darkening.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "invert-image",
    "name": "Invert Image",
    "desc": "Swap light and dark and invert each color to create a negative-style image.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "ip-converter",
    "name": "IP Converter",
    "desc": "Compare numeric representations of a sample IP address.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ip-range-to-cidr",
    "name": "IP Range To CIDR",
    "desc": "Represent an example address range in CIDR notation.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ipv6-calculator",
    "name": "IPV6 Calculator",
    "desc": "Inspect how a sample IPv6 address and prefix are represented.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "iso-8601-formatter",
    "name": "ISO 8601 Formatter",
    "desc": "Turn a calendar date into an ISO 8601 timestamp and see its equivalent in Unix seconds.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "italic-text-generator",
    "name": "Italic Text Generator",
    "desc": "Create slanted Unicode letters for text fields without italic formatting.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "javascript-playground",
    "name": "Javascript Playground",
    "desc": "Try a short JavaScript example and inspect the result in the browser.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "jpg-to-png",
    "name": "JPG To PNG",
    "desc": "Convert JPEG photos to PNG for editing without adding another round of JPEG compression.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "jpg-to-webp",
    "name": "JPG To WEBP",
    "desc": "Re-encode a JPEG photo as WebP with a quality control to balance file size and detail.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "json-diff",
    "name": "JSON Diff",
    "desc": "Compare two JSON documents to see what changed between versions.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-escape",
    "name": "JSON Escape",
    "desc": "Encode quotation marks, backslashes and line breaks for inclusion in a JSON string.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-flatten",
    "name": "JSON Flatten",
    "desc": "Turn a nested JSON document into a set of paths and values.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-formatter",
    "name": "JSON Formatter",
    "desc": "Turn compact JSON into an indented document so nested objects and arrays are easier to inspect.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-minifier",
    "name": "JSON Minifier",
    "desc": "Remove unnecessary JSON whitespace while keeping spaces inside string values.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-path",
    "name": "JSON Path",
    "desc": "Select matching items from a JSON document using a path expression.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-schema",
    "name": "JSON Schema",
    "desc": "Infer a draft schema from JSON. Review field types and required properties before use.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-sort-keys",
    "name": "JSON Sort Keys",
    "desc": "Arrange the keys in a JSON object in a consistent order for comparison.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-studio",
    "name": "JSON Studio",
    "desc": "Inspect, format and validate a JSON sample in a single workspace.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-to-csv",
    "name": "JSON To CSV",
    "desc": "Convert JSON records into a CSV table that opens in a spreadsheet.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-to-sql",
    "name": "JSON To SQL",
    "desc": "Convert JSON records to draft SQL statements and check the column mapping.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-to-typescript",
    "name": "JSON To Typescript",
    "desc": "Generate starter TypeScript types from example JSON values.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-unescape",
    "name": "JSON Unescape",
    "desc": "Convert escaped JSON string sequences back into readable text.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-unflatten",
    "name": "JSON Unflatten",
    "desc": "Reconstruct nested JSON from a collection of path-based keys.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-validator",
    "name": "JSON Validator",
    "desc": "Check whether a JSON document parses before using it in a file or application.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-viewer",
    "name": "JSON Viewer",
    "desc": "Browse a JSON object to see how arrays and nested fields fit together.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "jwt-decoder",
    "name": "JWT Decoder",
    "desc": "View the fields in a sample token. Decoding alone does not verify authenticity.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "jwt-generator",
    "name": "JWT Generator",
    "desc": "Preview a token structure with dummy data. Do not use production signing material.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "jwt-inspect",
    "name": "JWT Inspect",
    "desc": "Inspect sample token fields and dates without relying on them as proof of identity.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "kebab-case",
    "name": "Kebab Case",
    "desc": "Convert a phrase to lowercase words joined by hyphens for names or filenames.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "key-pair-generator",
    "name": "Key Pair Generator",
    "desc": "Explore public and private key formats with disposable test examples only.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "keyboard-tester",
    "name": "Keyboard Tester",
    "desc": "Test how browser key events respond when you press different keys.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "laptop-mockup",
    "name": "Laptop Mockup",
    "desc": "Place a screenshot in a laptop frame on a gradient backdrop and export it as a PNG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "length-converter",
    "name": "Length Converter",
    "desc": "Convert distances between metric and imperial units, from millimetres to miles.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "line-break-formatter",
    "name": "Line Break Formatter",
    "desc": "Join lines broken by copying or wrapping while keeping paragraph breaks.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "line-counter",
    "name": "Line Counter",
    "desc": "Count the lines in pasted text alongside words, characters and paragraphs.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "line-numbers",
    "name": "Line Numbers",
    "desc": "Add a number to the start of every line to make a list easy to reference.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "linkedin-banner-image",
    "name": "Linkedin Banner Image",
    "desc": "Compose a 1584 × 396 LinkedIn profile banner with your image and optional overlaid text.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "linkedin-post-image",
    "name": "Linkedin Post Image",
    "desc": "Make a 1200 × 627 LinkedIn post graphic from a photo, with placement and text controls.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "loan-calculator",
    "name": "Loan Calculator",
    "desc": "Compare how a loan amount, annual rate and term affect monthly payments and total interest.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "logarithm-calculator",
    "name": "Logarithm Calculator",
    "desc": "Find a logarithm in a chosen base alongside the natural, base-10 and base-2 values.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "lorem-ipsum",
    "name": "Lorem Ipsum",
    "desc": "Generate placeholder text with your choice of paragraph and word counts.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "lowercase",
    "name": "Lowercase",
    "desc": "Change capital letters to lowercase in pasted text.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "macos-window-frame",
    "name": "MACOS Window Frame",
    "desc": "Frame a screenshot with macOS-style window controls and save it on a gradient backdrop.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "markdown-diff",
    "name": "Markdown Diff",
    "desc": "Compare Markdown drafts line by line and download the changes as text.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-editor",
    "name": "Markdown Editor",
    "desc": "Write Markdown, preview the result and copy the rendered HTML.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-formatter",
    "name": "Markdown Formatter",
    "desc": "Tidy Markdown heading spacing, list indentation and trailing spaces.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-link-extractor",
    "name": "Markdown Link Extractor",
    "desc": "Pair each inline Markdown link label with its destination for a quick review.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-preview",
    "name": "Markdown Preview",
    "desc": "Check how Markdown headings, lists, links and code blocks render before publishing.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-to-html",
    "name": "Markdown To HTML",
    "desc": "Turn Markdown headings, links and lists into HTML for a web page.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-toc",
    "name": "Markdown Toc",
    "desc": "Build a linked table of contents from the headings in a Markdown document.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markup-calculator",
    "name": "Markup Calculator",
    "desc": "Set a selling price from cost and markup, or work backwards from price to markup and margin.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "meme-generator",
    "name": "Meme Generator",
    "desc": "Add outlined top and bottom text to a photo and export the finished meme as a PNG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "mesh-gradient-generator",
    "name": "Mesh Gradient Generator",
    "desc": "Layer soft color gradients to create a mesh background for your page.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "metronome",
    "name": "Metronome",
    "desc": "Set a tempo in beats per minute and play a steady practice click.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "mime-lookup",
    "name": "Mime Lookup",
    "desc": "Compare common file extensions with their corresponding MIME types.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "mock-csv",
    "name": "Mock CSV",
    "desc": "Generate sample CSV rows for testing a spreadsheet layout or import.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "mock-data-generator",
    "name": "Mock Data Generator",
    "desc": "Create fictional example records for a prototype or demonstration.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "mock-json",
    "name": "Mock JSON",
    "desc": "Build sample JSON records for a mock response or interface.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "modulo-calculator",
    "name": "Modulo Calculator",
    "desc": "Enter a number and a divisor to find the remainder using modular arithmetic.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "morse-code",
    "name": "Morse Code",
    "desc": "Translate letters and numbers into Morse dots and dashes.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "mortgage-calculator",
    "name": "Mortgage Calculator",
    "desc": "Estimate monthly principal and interest payments and total interest over a home loan term.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "mute-video",
    "name": "Mute Video",
    "desc": "Remove sound from a clip while retaining the video.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "nanoid-generator",
    "name": "Nanoid Generator",
    "desc": "Create compact random identifiers for sample records.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "neo-brutalism-generator",
    "name": "Neo Brutalism Generator",
    "desc": "Build a bold panel with a hard shadow and thick border, then copy the CSS.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "neumorphism-generator",
    "name": "Neumorphism Generator",
    "desc": "Create a softly raised surface with paired light and dark CSS shadows.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "noise-generator",
    "name": "Noise Generator",
    "desc": "Generate a continuous noise signal and listen to different noise types.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "noise-texture-generator",
    "name": "Noise Texture Generator",
    "desc": "Preview a grain texture and adjust the noise for a background.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "normalize-audio",
    "name": "Normalize Audio",
    "desc": "Adjust the peak level of a recording while preserving relative volume changes.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "number-base-converter",
    "name": "Number Base Converter",
    "desc": "See a whole number written in decimal, binary, octal and hexadecimal.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "number-to-words",
    "name": "Number To Words",
    "desc": "Turn digits into written English for a form, document or report.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "octal-converter",
    "name": "Octal Converter",
    "desc": "Compare a number with its base-eight representation.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "og-image-maker",
    "name": "OG Image Maker",
    "desc": "Compose a 1200 × 630 social link preview with an image, headline, and optional subtitle.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "pace-calculator",
    "name": "Pace Calculator",
    "desc": "Convert a finish time and distance into average pace per kilometre and speed in km/h.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "packing-slip",
    "name": "Packing Slip",
    "desc": "Generate clean printable Packing Slip PDFs right in your browser.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "palette-generator",
    "name": "Palette Generator",
    "desc": "Build a coordinated color palette from a starting color.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "paragraph-counter",
    "name": "Paragraph Counter",
    "desc": "Count paragraphs separated by blank lines without counting every line break.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "pascal-case",
    "name": "Pascal Case",
    "desc": "Turn words into a class or component name like MonthlySalesReport.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "passphrase-generator",
    "name": "Passphrase Generator",
    "desc": "Preview randomly combined words in a passphrase format.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "password-generator",
    "name": "Password Generator",
    "desc": "Compare randomly generated strings of different lengths and character sets.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "path-case",
    "name": "Path Case",
    "desc": "Convert words to lowercase path segments separated by slashes.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "pattern-generator",
    "name": "Pattern Generator",
    "desc": "Choose and preview a repeating pattern for a background.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "pdf-duplicate",
    "name": "PDF Duplicate",
    "desc": "Duplicate every page in a PDF — each page appears twice, in order.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "pdf-editor",
    "name": "PDF Editor",
    "desc": "Free PDF editor: click text to rewrite it, add text, rectangles, highlights and whiteout — then download the edited file.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "pdf-editor-pro",
    "name": "PDF Editor Pro",
    "desc": "Full PDF editor: edit existing text, fill and create forms, sign, whiteout, redact permanently, OCR scans, organize pages — 100% on-device.",
    "category": "Edit & Annotate",
    "module": "edit"
  },
  {
    "slug": "pdf-reverse",
    "name": "PDF Reverse",
    "desc": "Reverse the page order of a PDF — last page first.",
    "category": "Essential PDF",
    "module": "essential"
  },
  {
    "slug": "percentage-calculator",
    "name": "Percentage Calculator",
    "desc": "Find a percentage of a number or express one amount as a percentage of another.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "percentage-change",
    "name": "Percentage Change",
    "desc": "Compare a starting value with a new value and express the increase or decrease as a percentage.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "percentile-calculator",
    "name": "Percentile Calculator",
    "desc": "Select a percentile to find the corresponding value in a list of numbers.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "phone-mockup",
    "name": "Phone Mockup",
    "desc": "Show a screenshot in a rounded phone frame and download the composition as a PNG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "photo-editor",
    "name": "Photo Editor",
    "desc": "Adjust exposure and color, stack image or text layers, and export the edited composition.",
    "category": "Image & Design",
    "module": "zp-studio"
  },
  {
    "slug": "photo-to-sketch",
    "name": "Photo To Sketch",
    "desc": "Convert a photo into a sketch-style image using grayscale and high-contrast tones.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "pin-generator",
    "name": "PIN Generator",
    "desc": "Generate a sample numeric PIN for a demonstration or prototype.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "pixel-art-maker",
    "name": "Pixel Art Maker",
    "desc": "Give a photo a blocky pixel-art look and pick the size of the color blocks.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "placeholder-image",
    "name": "Placeholder Image",
    "desc": "Generate a solid-color PNG with its dimensions printed in the center for a layout mockup.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "png-to-jpg",
    "name": "PNG To JPG",
    "desc": "Save a PNG as a JPEG for forms that require a JPG file. JPEG does not support transparent backgrounds.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "png-to-webp",
    "name": "PNG To WEBP",
    "desc": "Convert a PNG to WebP and adjust its quality before saving a copy.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "pomodoro-timer",
    "name": "Pomodoro Timer",
    "desc": "Start a 25-minute focus session and pause or reset the clock as needed.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "posterize-image",
    "name": "Posterize Image",
    "desc": "Reduce the number of tonal steps in a photo for the flat color bands of a poster.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "prime-checker",
    "name": "Prime Checker",
    "desc": "Check whether a whole number is prime or has a divisor other than one and itself.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "profile-picture-maker",
    "name": "Profile Picture Maker",
    "desc": "Make a circular avatar with adjustable zoom, positioning, and a border ring.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "profit-margin",
    "name": "Profit Margin",
    "desc": "Compare profit per sale, margin and markup from the unit cost and selling price.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "proportion-calculator",
    "name": "Proportion Calculator",
    "desc": "Find the missing fourth value when one pair of numbers scales in the same proportion as another.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "px-to-rem",
    "name": "PX To REM",
    "desc": "Convert a pixel length to rem units using the root font size of your page.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "qr-generator",
    "name": "QR Generator",
    "desc": "Custom QR codes in your browser — Link, Text, Wi-Fi, Email, Phone, SMS, Contact and Location types, error correction, dot and corner styles, colours and gradients, logo upload, frames, live version readout and scan-safety check, PNG + SVG download. 100% local, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "qr-scanner",
    "name": "QR Scanner",
    "desc": "Read the content encoded in a QR code from an image file, without opening the decoded link.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "quadratic-solver",
    "name": "Quadratic Solver",
    "desc": "Enter the coefficients of a quadratic equation to find its real or complex roots.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "query-string-builder",
    "name": "Query String Builder",
    "desc": "Combine parameter names and values into a URL query string.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "query-string-parser",
    "name": "Query String Parser",
    "desc": "Break a query string into individual names and values for review.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "quote-generator",
    "name": "Quote Generator",
    "desc": "Make a price quote or estimate — line items, tax, discount and PDF, via GST Invoice or Proforma Invoice.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "random-quote-generator",
    "name": "Random Quote Generator",
    "desc": "Motivational and inspirational quotes — get a random quote or browse the full list, copy any quote.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "random-base64",
    "name": "Random Base64",
    "desc": "Generate a Base64-formatted sample string for test data.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-color",
    "name": "Random Color",
    "desc": "Pick a random color as a starting point for a design.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-hex",
    "name": "Random Hex",
    "desc": "Produce a sample string of hexadecimal digits.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-name",
    "name": "Random Name",
    "desc": "Create example names for a demo form or fictional dataset.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-number",
    "name": "Random Number",
    "desc": "Draw a random number between the bounds you choose.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-picker",
    "name": "Random Picker",
    "desc": "Choose one item at random from a supplied list.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-string",
    "name": "Random String",
    "desc": "Make a sample string of a chosen length for a prototype.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ratio-calculator",
    "name": "Ratio Calculator",
    "desc": "Reduce two numbers to their simplest ratio and scale both sides to a new value.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "reading-time",
    "name": "Reading Time",
    "desc": "Estimate how many minutes a draft takes to read and check its word count.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "receipt-generator",
    "name": "Receipt Generator",
    "desc": "Generate clean printable Receipt Generator PDFs right in your browser.",
    "category": "Business & Collab",
    "module": "business"
  },
  {
    "slug": "regex-escape",
    "name": "Regex Escape",
    "desc": "Quote special characters so a regular expression treats them as literal text.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "regex-library",
    "name": "Regex Library",
    "desc": "Browse example regular expressions for common text patterns.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "regex-match-extractor",
    "name": "Regex Match Extractor",
    "desc": "Collect the parts of a text sample matched by a regular expression.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "regex-splitter",
    "name": "Regex Splitter",
    "desc": "Divide text into parts at each match of a regular expression.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "regex-tester",
    "name": "Regex Tester",
    "desc": "Check how a regular expression matches a sample string before using it in code.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "relative-time",
    "name": "Relative Time",
    "desc": "Describe how far apart two dates are in everyday words and see the difference in days.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "remove-background",
    "name": "Remove Background",
    "desc": "Separate a subject from its background and save a transparent PNG. Choose a solid-color cutout or an image model.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "metadata-remover",
    "name": "Metadata Remover & EXIF Viewer",
    "desc": "View and remove all metadata like ExifTool: EXIF, GPS location, XMP, IPTC, ICC and C2PA from JPEG, PNG, HEIC, WebP, TIFF/RAW, AVIF and PDF. Lossless, no size limit, batch clean with verified-clean proof — free, 100% in your browser, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "remove-duplicate-lines",
    "name": "Remove Duplicate Lines",
    "desc": "Remove repeated lines from a list and inspect the remaining entries.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "remove-empty-lines",
    "name": "Remove Empty Lines",
    "desc": "Delete blank rows from pasted text without merging the remaining lines.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "remove-extra-spaces",
    "name": "Remove Extra Spaces",
    "desc": "Collapse runs of spaces and tabs while preserving separate lines.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "remove-silence",
    "name": "Remove Silence",
    "desc": "Shorten long quiet gaps by setting a volume threshold and minimum pause length.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "remove-white-background",
    "name": "Remove White Background",
    "desc": "Choose white as the background color and use tolerance to pull a simple subject onto transparency.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "repeated-phrase-finder",
    "name": "Repeated Phrase Finder",
    "desc": "Spot recurring phrases in a draft and compare their frequency.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "resolution-calculator",
    "name": "Resolution Calculator",
    "desc": "Check the aspect ratio and pixel dimensions of a screen or image.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "responsive-font-calculator",
    "name": "Responsive Font Calculator",
    "desc": "Calculate a font size that scales with the viewport.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "revenue-calculator",
    "name": "Revenue Calculator",
    "desc": "Multiply price by units sold to find revenue, then add unit cost to see profit and margin.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "reverse-audio",
    "name": "Reverse Audio",
    "desc": "Reverse an audio clip and listen to it backwards before export.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "reverse-lines",
    "name": "Reverse Lines",
    "desc": "Flip the order of lines without reversing the words on each line.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "roas-calculator",
    "name": "ROAS Calculator",
    "desc": "Calculate revenue per unit of ad spend as a multiple and a percentage.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "roi-calculator",
    "name": "ROI Calculator",
    "desc": "Compare starting and ending values to see net gain, total return and annualized return.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "roman-numerals",
    "name": "Roman Numerals",
    "desc": "Convert numbers from 1 to 3,999 into Roman numerals or decode a Roman numeral.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "rot13",
    "name": "Rot13",
    "desc": "Shift letters by 13 places to encode a puzzle clue or restore the original text.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "rounded-corners",
    "name": "Rounded Corners",
    "desc": "Round a photo’s corners to a chosen radius and save a PNG with transparent corners.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "rsa-key-generator",
    "name": "RSA Key Generator",
    "desc": "Preview RSA key formats for educational use. Keep real private material out of browser forms.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "rule-of-72",
    "name": "Rule Of 72",
    "desc": "Estimate how long an amount takes to double at a given annual growth rate.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "salary-calculator",
    "name": "Salary Calculator",
    "desc": "Translate annual pay into monthly, weekly and hourly amounts using your work schedule.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "savings-goal",
    "name": "Savings Goal",
    "desc": "Estimate the months to a savings target and separate monthly contributions from interest.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "scientific-calculator",
    "name": "Scientific Calculator",
    "desc": "Evaluate expressions with powers, roots, logarithms and trigonometry in degrees or radians.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "scientific-calculator-pro",
    "name": "Scientific Calculator Pro",
    "desc": "Pro scientific calculator — inverse & hyperbolic trig, log base 2, cube root, nCr/nPr, nth root, gamma, gcd/lcm, 10^x, Ans, memory, history, degrees/radians, engineering notation.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "student-graph-studio",
    "name": "Student Graph Studio",
    "desc": "Paste X and Y values, plot scatter / line / scatter+line graphs, inspect points, export a lab-report PDF — all on your device.",
    "category": "Calculators & Time",
    "module": "graph-studio"
  },
  {
    "slug": "screen-recorder",
    "name": "Screen Recorder",
    "desc": "Choose a tab, window or screen to record and save the resulting video.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "screenshot-editor",
    "name": "Screenshot Editor",
    "desc": "Edit the text inside any screenshot — click a word, type the replacement, drawn back in the matched font, size and color. Find & replace, + Region for missed text, custom font upload, undo/redo, copy and Download PNG. 100% in your browser, free, no watermark.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "screenshot-stitch-horizontal",
    "name": "Screenshot Stitch Horizontal",
    "desc": "Place screenshots next to one another for a side-by-side comparison and export a single PNG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "screenshot-stitch-vertical",
    "name": "Screenshot Stitch Vertical",
    "desc": "Stack screenshots from top to bottom in selection order and save the strip as a PNG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "screenshot-studio",
    "name": "Screenshot Studio",
    "desc": "Frame a screenshot with desktop, browser, or device styling and export the composition as a PNG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "secret-generator",
    "name": "Secret Generator",
    "desc": "Generate example random strings for development placeholders.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "semver-calculator",
    "name": "Semver Calculator",
    "desc": "Compare the next major, minor and patch version numbers for a release.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "semver-parser",
    "name": "Semver Parser",
    "desc": "Split a semantic version into its number fields and optional labels.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "sentence-case",
    "name": "Sentence Case",
    "desc": "Capitalize sentence beginnings and lowercase the remaining letters.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "sentence-counter",
    "name": "Sentence Counter",
    "desc": "Estimate the number of sentences in a passage alongside words and lines.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "sepia-filter",
    "name": "Sepia Filter",
    "desc": "Apply the warm brown tones of a sepia print to a photo.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "sharpen-image",
    "name": "Sharpen Image",
    "desc": "Increase definition around photo edges with a strength control for sharpening.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "shuffle-lines",
    "name": "Shuffle Lines",
    "desc": "Reorder a list randomly, keeping each line together.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "signature-extractor",
    "name": "Signature Extractor",
    "desc": "Remove a light or selected background color from a photo of a signature to isolate the handwriting.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "simple-interest",
    "name": "Simple Interest",
    "desc": "Calculate interest on the original principal and the total at the end of the term.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "sip-calculator",
    "name": "SIP Calculator",
    "desc": "Calculate Systematic Investment Plan (SIP) future value, invested capital, and returns.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "slug-generator",
    "name": "Slug Generator",
    "desc": "Convert a page title into a short, lowercase URL slug with hyphens.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "small-caps-text",
    "name": "Small Caps Text",
    "desc": "Restyle ordinary letters as small capitals for headings or profile text.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "smart-quotes",
    "name": "Smart Quotes",
    "desc": "Replace straight quotation marks and apostrophes with curly punctuation.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "snake-case",
    "name": "Snake Case",
    "desc": "Format a phrase as a lowercase identifier like total_order_value.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "social-character-counter",
    "name": "Social Character Counter",
    "desc": "Compare a draft’s length with character limits for several social platforms.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "social-image-maker",
    "name": "Social Image Maker",
    "desc": "Use a platform size preset and add a headline to a fitted, zoomable photo for a social post.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "social-image-resizer",
    "name": "Social Image Resizer",
    "desc": "Resize a picture to a social preset and choose whether to fill the frame or keep the entire image visible.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "solarize-image",
    "name": "Solarize Image",
    "desc": "Make an inverted, high-contrast still image for a negative-style effect.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "sort-lines",
    "name": "Sort Lines",
    "desc": "Alphabetize a list of names, titles or other entries one line at a time.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "spacing-calculator",
    "name": "Spacing Calculator",
    "desc": "Build a consistent set of spacing values for padding, margins and gaps.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "speed-converter",
    "name": "Speed Converter",
    "desc": "Convert kilometres per hour into miles per hour and metres per second.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "split-bill",
    "name": "Split Bill",
    "desc": "Add a tip to the bill and divide the total equally among the people at the table.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "sprite-sheet-generator",
    "name": "Sprite Sheet Generator",
    "desc": "Pack multiple sprites into a grid and export a ZIP containing the sheet PNG and frame coordinates.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "sql-formatter",
    "name": "SQL Formatter",
    "desc": "Indent SQL clauses so a long statement is easier to review.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "sql-in-clause",
    "name": "SQL In Clause",
    "desc": "Format a list of values for a draft SQL IN expression.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "sql-insert-generator",
    "name": "SQL Insert Generator",
    "desc": "Arrange sample field values into a SQL INSERT statement for review.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "sql-minifier",
    "name": "SQL Minifier",
    "desc": "Reduce whitespace in SQL and inspect the compact statement.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ssh-key-generator",
    "name": "SSH Key Generator",
    "desc": "Inspect an example SSH key format. Do not paste an existing private key.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "standard-deviation",
    "name": "Standard Deviation",
    "desc": "Measure the spread of a list of numbers using population standard deviation.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "statistics-calculator",
    "name": "Statistics Calculator",
    "desc": "Summarize a data set with its count, sum, mean, median and population standard deviation.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "stereo-to-mono",
    "name": "Stereo To Mono",
    "desc": "Convert any stereo audio file to a mono WAV — true L+R channel mix, right in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "stopwatch",
    "name": "Stopwatch",
    "desc": "Time an activity from zero, pause to check elapsed time and reset for the next attempt.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "strikethrough-text",
    "name": "Strikethrough Text",
    "desc": "Add a visible strike through text you can paste into a message.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "strip-html-tags",
    "name": "Strip HTML Tags",
    "desc": "Remove HTML tags from a snippet to leave the text between them.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "subnet-calculator",
    "name": "Subnet Calculator",
    "desc": "Compare an example network prefix, mask and address count.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "svg-inspector",
    "name": "SVG Inspector",
    "desc": "Inspect an SVG’s markup and dimensions before using it in a layout.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "svg-optimizer",
    "name": "SVG Optimizer",
    "desc": "Reduce extra SVG markup and compare the cleaned code with the original.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "svg-to-png",
    "name": "SVG To PNG",
    "desc": "Rasterize an SVG into a PNG for use where vector images are not accepted.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "svg-tools",
    "name": "SVG Tools",
    "desc": "Paste SVG markup to preview the graphic and work with its code.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "temperature-converter",
    "name": "Temperature Converter",
    "desc": "Convert a temperature between Celsius, Fahrenheit and Kelvin.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "text-analyzer",
    "name": "Text Analyzer",
    "desc": "Check reading ease, sentence length, vocabulary variety and frequent words.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "text-cleaner",
    "name": "Text Cleaner",
    "desc": "Choose which extra spaces, empty lines, duplicates and punctuation to clean up.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "text-diff",
    "name": "Text Diff",
    "desc": "Highlight lines added or removed between two versions of plain text.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "text-favicon",
    "name": "Text Favicon",
    "desc": "Make a favicon from a short label, choose its shape and colors, and download the PNG and ICO pack.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "text-redactor",
    "name": "Text Redactor",
    "desc": "Mask matching emails, phone numbers or custom patterns, then review the result.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "text-shadow-generator",
    "name": "Text Shadow Generator",
    "desc": "Preview shadow offsets, blur and color on text and copy the CSS.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "thread-splitter",
    "name": "Thread Splitter",
    "desc": "Break a long post into numbered parts using a character limit you set.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "threshold-image",
    "name": "Threshold Image",
    "desc": "Turn a picture black and white using a brightness cutoff you can adjust.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "time-calculator",
    "name": "Time Calculator",
    "desc": "Work with hours, minutes and seconds when adding or subtracting time.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "timer",
    "name": "Timer",
    "desc": "Set a timer in hours, minutes and seconds, adjust the alarm and share a link to the duration.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "timestamp-converter",
    "name": "Timestamp Converter",
    "desc": "Convert a local date and time to Unix seconds, milliseconds, UTC and ISO 8601.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "timezone-converter",
    "name": "Timezone Converter",
    "desc": "Check what a meeting date and time in one time zone means in another.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "tip-calculator",
    "name": "Tip Calculator",
    "desc": "Calculate restaurant tips, total bill, and per-person split instantly offline.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "title-case",
    "name": "Title Case",
    "desc": "Capitalize the first letter of each word in a heading or title.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "tone-generator",
    "name": "Tone Generator",
    "desc": "Set a frequency and play a test tone through your audio output.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "totp-generator",
    "name": "TOTP Generator",
    "desc": "Preview a temporary code example. Never enter a real account’s setup secret.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "trim-whitespace",
    "name": "Trim Whitespace",
    "desc": "Trim both ends of every line and reduce repeated internal spaces.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "tsv-to-csv",
    "name": "TSV To CSV",
    "desc": "Convert tab-separated rows to CSV and check how fields containing commas are quoted.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "type-scale",
    "name": "Type Scale",
    "desc": "Generate a hierarchy of font sizes from a base size and scale ratio.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "unicode-converter",
    "name": "Unicode Converter",
    "desc": "Translate characters into Unicode representations and back.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "unicode-inspector",
    "name": "Unicode Inspector",
    "desc": "Inspect code points in a string to identify visually similar characters.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "unit-converter",
    "name": "Unit Converter",
    "desc": "Choose a measurement category and convert a value between two units, including temperature scales.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "unit-price",
    "name": "Unit Price",
    "desc": "Find the price per item or unit of weight to compare package sizes.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "unix-timestamp",
    "name": "Unix Timestamp",
    "desc": "Turn Unix seconds into local time, UTC, the day of the week and an ISO 8601 date.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "upc-barcode",
    "name": "UPC Barcode",
    "desc": "Encode a UPC value and download a barcode PNG or SVG with the checksum accounted for.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "uppercase",
    "name": "Uppercase",
    "desc": "Change letters in pasted text to capitals while keeping punctuation and numbers.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "upside-down-text",
    "name": "Upside Down Text",
    "desc": "Flip and reverse supported letters and symbols to make upside-down text.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "url-cleaner",
    "name": "URL Cleaner",
    "desc": "Remove common tracking parameters from a link and inspect the remaining URL.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "url-decoder",
    "name": "URL Decoder",
    "desc": "Make percent-encoded text in a URL readable.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "url-encoder",
    "name": "URL Encoder",
    "desc": "Represent spaces and special characters using URL percent encoding.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "url-parser",
    "name": "URL Parser",
    "desc": "Separate a link into its protocol, host, path, query and fragment.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "user-agent",
    "name": "User Agent",
    "desc": "View the browser’s user-agent string and the platform details it reports.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "utm-builder",
    "name": "UTM Builder",
    "desc": "Add campaign, source and medium parameters to a link for attribution.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "uuid-generator",
    "name": "UUID Generator",
    "desc": "Generate UUID examples for test records or software prototypes.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "vat-calculator",
    "name": "VAT Calculator",
    "desc": "Add VAT to a net price or work backwards from a tax-inclusive price using a rate you enter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "vcard-qr",
    "name": "Vcard QR",
    "desc": "Build a contact QR from name, phone, email, and organization fields and save the code as a PNG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "video-compress",
    "name": "Video Compress",
    "desc": "Reduce video file size by adjusting the export quality or resolution.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-converter",
    "name": "Video Converter",
    "desc": "Change video containers or re-encode a clip with your chosen quality settings.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-crop",
    "name": "Video Crop",
    "desc": "Select the part of a video frame to keep and remove unwanted edges.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-frames",
    "name": "Video Frames",
    "desc": "Capture PNG frames at a chosen interval and download them together as a ZIP.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-inspector",
    "name": "Video Inspector",
    "desc": "Check a video’s duration and frame dimensions before editing it.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-resize",
    "name": "Video Resize",
    "desc": "Scale a video down to a smaller frame size and save a new copy.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-rotate",
    "name": "Video Rotate",
    "desc": "Turn a sideways or upside-down clip to the correct orientation.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-speed",
    "name": "Video Speed",
    "desc": "Speed up or slow down a selected section of a video.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-thumbnails",
    "name": "Video Thumbnails",
    "desc": "Capture still images from a video to use as thumbnails.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-to-gif",
    "name": "Video To GIF",
    "desc": "Select part of a video and export it as a GIF with adjustable frame rate, width, and loop.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "video-trim",
    "name": "Video Trim",
    "desc": "Choose a start and end point to keep a shorter section of a video.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "viewport-calculator",
    "name": "Viewport Calculator",
    "desc": "Convert pixel measurements to vw and vh units using the current browser viewport.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "vignette-effect",
    "name": "Vignette Effect",
    "desc": "Darken the edges of a photo while leaving the center lighter, with adjustable strength.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "voice-recorder",
    "name": "Voice Recorder",
    "desc": "Record your microphone, review the take and save the audio.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "volume-converter",
    "name": "Volume Converter",
    "desc": "Convert litres to millilitres and US gallons for recipes, containers and other liquid measures.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "webcam-photo",
    "name": "Webcam Photo",
    "desc": "Open a camera preview with permission, capture a frame, and save a PNG on your device.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "webcam-recorder",
    "name": "Webcam Recorder",
    "desc": "Capture video from a webcam and save the recording in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "webp-to-jpg",
    "name": "WEBP To JPG",
    "desc": "Save a WebP image as a JPEG for tools that need JPG, with a quality setting for the output.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "webp-to-png",
    "name": "WEBP To PNG",
    "desc": "Convert a WebP image to a still PNG for use in other image editors and workflows.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "week-number",
    "name": "Week Number",
    "desc": "Look up a calendar date's week number and see its timestamp.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "weight-converter",
    "name": "Weight Converter",
    "desc": "Convert a weight in kilograms to pounds and ounces.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "weighted-average",
    "name": "Weighted Average",
    "desc": "Combine values with different weights, such as assignments worth different shares of a final grade.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "whitespace-visualizer",
    "name": "Whitespace Visualizer",
    "desc": "Reveal spaces, tabs and line breaks with visible editing marks.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "wifi-qr",
    "name": "Wifi QR",
    "desc": "Turn a Wi-Fi network string into a QR code that compatible devices can scan to join.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "windows-window-frame",
    "name": "Windows Window Frame",
    "desc": "Add a Windows-style title bar and a colored backdrop to a screenshot, then download a PNG.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "word-counter",
    "name": "Word Counter",
    "desc": "Count words in a draft before submitting an assignment or fitting an editorial limit.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "working-days",
    "name": "Working Days",
    "desc": "Count weekdays between two dates with Saturdays and Sundays excluded.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "world-clock",
    "name": "World Clock",
    "desc": "Compare the current time in Kolkata, London, New York, Tokyo and Sydney alongside UTC.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "x-header-image",
    "name": "X Header Image",
    "desc": "Make a 1500 × 500 profile header for X with a fitted image, optional text, and background color.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "x-payout-calculator",
    "name": "X Payout Calculator",
    "desc": "Estimate what X pays creators from verified impressions — middle rate and range per topic group, eligibility check and your own rate. Rates from 39 payouts creators posted Sep–Dec 2026; X publishes no rate, so this is an estimate.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "badge": "New"
  },
  {
    "slug": "x-post-image",
    "name": "X Post Image",
    "desc": "Create a 1200 × 675 post graphic for X, with controls for crop, zoom, and headline.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "xml-formatter",
    "name": "XML Formatter",
    "desc": "Indent nested XML elements to make document structure easier to read.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "xml-validator",
    "name": "XML Validator",
    "desc": "Check XML for parsing errors and mismatched elements.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "yaml-formatter",
    "name": "YAML Formatter",
    "desc": "Reformat supported YAML content and review its indentation.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "youtube-banner-image",
    "name": "Youtube Banner Image",
    "desc": "Compose a 2560 × 1440 YouTube channel banner with your photo and optional text.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "youtube-thumbnail-image",
    "name": "Youtube Thumbnail Image",
    "desc": "Make a 1280 × 720 YouTube thumbnail with a headline and photo fit, zoom, and darkness controls.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "zip-browser",
    "name": "ZIP Browser",
    "desc": "Inspect the names of files inside a ZIP before extracting them.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "zip-create",
    "name": "ZIP Create",
    "desc": "Package several selected files into one ZIP archive.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "zip-tool",
    "name": "ZIP Tool",
    "desc": "Work with ZIP archives and inspect the contents of a selected package.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "pdf-to-markdown",
    "name": "PDF to Markdown (LLM/RAG)",
    "desc": "Extract clean structured Markdown from any PDF for ChatGPT, Claude & RAG pipelines.",
    "category": "Convert from PDF",
    "module": "zp-extra",
    "badge": "AI Ready"
  },
  {
    "slug": "pdf-table-extractor",
    "name": "PDF Table Extractor",
    "desc": "Detect tabular rows in any PDF and export to CSV, JSON, or Markdown table.",
    "category": "Convert from PDF",
    "module": "zp-extra"
  },
  {
    "slug": "pdf-bookmark-viewer",
    "name": "PDF Bookmark Inspector",
    "desc": "Inspect PDF outline hierarchy and export table of contents as Markdown/JSON.",
    "category": "Essential PDF",
    "module": "zp-extra"
  },
  {
    "slug": "mermaid-diagram-editor",
    "name": "Mermaid Diagram Editor",
    "desc": "Write flowcharts & sequence diagrams with live SVG preview and export.",
    "category": "CSS & Color Design",
    "module": "zp-extra",
    "badge": "Diagrams"
  },
  {
    "slug": "latex-math-renderer",
    "name": "LaTeX Math Equation Studio",
    "desc": "Build mathematical expressions and export clean SVG/PNG formulas locally.",
    "category": "Text & Markdown",
    "module": "zp-extra"
  },
  {
    "slug": "json-to-yaml",
    "name": "JSON to YAML Converter",
    "desc": "Convert JSON objects into clean indented YAML locally.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "yaml-to-json",
    "name": "YAML to JSON Converter",
    "desc": "Parse YAML configs into formatted JSON instantaneously.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "xml-to-json",
    "name": "XML to JSON Converter",
    "desc": "Convert XML trees into structured JSON in your browser.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "json-to-xml",
    "name": "JSON to XML Converter",
    "desc": "Convert JSON payloads into clean XML documents locally.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "toml-to-json",
    "name": "TOML to JSON Converter",
    "desc": "Parse Cargo.toml / wrangler.toml configs into JSON locally.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "jwt-hs256-signer",
    "name": "JWT HS256 Signer & Verifier",
    "desc": "Sign and verify real HMAC-SHA256 JWT tokens privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-extra",
    "badge": "Private"
  },
  {
    "slug": "aes-256-gcm-vault",
    "name": "AES-256-GCM Text Vault",
    "desc": "Encrypt and decrypt sensitive text locally with PBKDF2 + AES-256-GCM.",
    "category": "Security & Privacy",
    "module": "zp-extra",
    "badge": "Private"
  },
  {
    "slug": "password-entropy-analyzer",
    "name": "Password Entropy Analyzer",
    "desc": "Calculate exact Shannon entropy bits and brute-force crack time locally.",
    "category": "Security & Privacy",
    "module": "zp-extra"
  },
  {
    "slug": "subnet-cidr-visualizer",
    "name": "Subnet & CIDR Visualizer",
    "desc": "Compute network address, broadcast, netmask, and usable IPv4 host range.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "cron-next-runs",
    "name": "Cron Schedule Inspector",
    "desc": "Explain cron expressions in plain English and preview upcoming run times.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "graphql-formatter",
    "name": "GraphQL Query Formatter",
    "desc": "Beautify or minify GraphQL queries and schemas locally.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "openapi-inspector",
    "name": "OpenAPI / Swagger Inspector",
    "desc": "Paste OpenAPI JSON to inspect endpoints, methods, and parameters.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "robots-txt-generator",
    "name": "SEO robots.txt Generator",
    "desc": "Generate search + AI crawler (GPTBot, ClaudeBot, PerplexityBot) robots.txt.",
    "category": "Developer & Data",
    "module": "zp-viral",
    "badge": "SEO"
  },
  {
    "slug": "sitemap-xml-generator",
    "name": "SEO Sitemap.xml Generator",
    "desc": "Generate valid XML sitemaps from a list of URLs instantaneously.",
    "category": "Developer & Data",
    "module": "zp-extra",
    "badge": "SEO"
  },
  {
    "slug": "meta-og-serp-preview",
    "name": "Google SERP & OG Card Preview",
    "desc": "Preview how your title, description & Open Graph card appear on Google & X.",
    "category": "Developer & Data",
    "module": "zp-extra",
    "badge": "SEO"
  },
  {
    "slug": "schema-jsonld-generator",
    "name": "JSON-LD Schema Generator",
    "desc": "Create valid Schema.org WebApplication, Article & Organization JSON-LD.",
    "category": "Developer & Data",
    "module": "zp-viral",
    "badge": "SEO"
  },
  {
    "slug": "svg-wave-generator",
    "name": "SVG Wave Divider Generator",
    "desc": "Generate smooth customizable SVG section waves for landing pages.",
    "category": "CSS & Color Design",
    "module": "zp-extra"
  },
  {
    "slug": "svg-blob-generator",
    "name": "SVG Blob Shape Generator",
    "desc": "Create organic vector SVG blobs with one-click copy & download.",
    "category": "CSS & Color Design",
    "module": "zp-extra"
  },
  {
    "slug": "tailwind-shade-generator",
    "name": "Tailwind 50-950 Shade Scale",
    "desc": "Generate a complete 11-step Tailwind CSS color palette from any hex.",
    "category": "CSS & Color Design",
    "module": "zp-extra"
  },
  {
    "slug": "har-network-inspector",
    "name": "HAR Network File Inspector",
    "desc": "Analyze browser .har recordings locally: status codes, sizes & slow URLs.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "ics-calendar-generator",
    "name": "ICS Calendar Invite Maker",
    "desc": "Create downloadable .ics calendar event files for Google/Apple/Outlook.",
    "category": "Business & Collab",
    "module": "zp-extra"
  },
  {
    "slug": "email-signature-builder",
    "name": "HTML Email Signature Builder",
    "desc": "Design a clean responsive HTML email signature with one-click copy.",
    "category": "Business & Collab",
    "module": "zp-extra"
  },
  {
    "slug": "upi-qr-generator",
    "name": "UPI Payment QR Generator",
    "desc": "Create scannable Indian UPI payment QR codes (GPay/PhonePe/Paytm) locally.",
    "category": "Business & Collab",
    "module": "zp-extra",
    "badge": "India"
  },
  {
    "slug": "luhn-card-validator",
    "name": "Luhn Checksum Validator",
    "desc": "Validate credit/debit card numbers offline using the Luhn mod-10 algorithm.",
    "category": "Security & Privacy",
    "module": "zp-extra"
  },
  {
    "slug": "iban-format-validator",
    "name": "IBAN Format Validator",
    "desc": "Verify IBAN country structure and mod-97 checksum locally.",
    "category": "Business & Collab",
    "module": "zp-extra"
  },
  {
    "slug": "git-diff-viewer",
    "name": "Git Unified Diff Viewer",
    "desc": "Paste any .diff or .patch file to inspect additions and deletions cleanly.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "base58-codec",
    "name": "Base58 Encoder & Decoder",
    "desc": "Encode and decode Bitcoin/Solana Base58 strings locally.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "punycode-converter",
    "name": "Punycode / IDN Converter",
    "desc": "Convert international Unicode domains to ASCII xn-- Punycode.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "pem-cert-inspector",
    "name": "PEM Certificate Inspector",
    "desc": "Inspect X.509 PEM certificate headers, length, and SHA-256 fingerprint.",
    "category": "Security & Privacy",
    "module": "zp-extra"
  },
  {
    "slug": "markdown-slide-deck",
    "name": "Markdown Slide Deck Studio",
    "desc": "Turn --- separated Markdown into an instant keyboard-navigable slide deck.",
    "category": "Text & Markdown",
    "module": "zp-extra"
  },
  {
    "slug": "csv-sql-filter",
    "name": "CSV Filter & Aggregator",
    "desc": "Filter CSV rows by column query and compute sum/avg/min/max locally.",
    "category": "Developer & Data",
    "module": "zp-extra"
  },
  {
    "slug": "webp-avif-optimizer",
    "name": "WebP / Next-Gen Optimizer",
    "desc": "Batch optimize photos to lightweight AVIF or WebP with a real size target and exact byte-savings badge.",
    "category": "Image & Design",
    "module": "zp-extra"
  },
  {
    "slug": "audio-trim-fade",
    "name": "Audio Trim & Fade Studio",
    "desc": "Trim start/end seconds and apply smooth fade-in/out to WAV locally.",
    "category": "Audio & Video",
    "module": "zp-extra"
  },
  {
    "slug": "bulk-upi-qr",
    "name": "Bulk UPI Split QR Generator",
    "desc": "Split large UPI amounts (e.g. ₹1,00,000) into multiple fee-free limit-compliant QR codes with Paid tracker, ZIP & PDF export.",
    "category": "Business & Collab",
    "module": "zp-extra",
    "badge": "India"
  },
  {
    "slug": "heic-to-jpg",
    "name": "HEIC to JPG Converter",
    "desc": "Convert iPhone HEIC/HEIF photos to universal JPG right in your browser with zero upload.",
    "category": "Image & Design",
    "module": "zp-viral",
    "badge": "iPhone"
  },
  {
    "slug": "heic-to-png",
    "name": "HEIC to PNG Converter",
    "desc": "Convert Apple HEIC images to lossless PNG locally with zero server upload.",
    "category": "Image & Design",
    "module": "zp-viral",
    "badge": "iPhone"
  },
  {
    "slug": "heic-to-webp",
    "name": "HEIC to WebP Converter",
    "desc": "Convert HEIC photos into lightweight WebP for fast websites.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "jpg-to-avif",
    "name": "JPG to AVIF / Next-Gen",
    "desc": "Optimize JPG photos into ultra-small modern web formats locally.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "png-to-avif",
    "name": "PNG to AVIF / Next-Gen",
    "desc": "Convert PNG graphics into lightweight next-gen web images.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "webp-to-avif",
    "name": "WebP to Next-Gen Image",
    "desc": "Convert and optimize WebP photos locally without quality loss.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "avif-to-webp",
    "name": "AVIF to WebP Converter",
    "desc": "Convert AVIF images into widely supported WebP locally.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "svg-to-webp",
    "name": "SVG to WebP Converter",
    "desc": "Render crisp vector SVGs into fast WebP images locally.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "svg-to-jpg",
    "name": "SVG to JPG Converter",
    "desc": "Convert SVG vector artwork into high-res JPG images.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "ico-to-png",
    "name": "ICO to PNG Converter",
    "desc": "Convert Windows .ico favicon files into crisp PNGs.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "tiff-to-jpg",
    "name": "TIFF to JPG Converter",
    "desc": "Convert TIFF scans into compact shareable JPG images.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "tiff-to-png",
    "name": "TIFF to PNG Converter",
    "desc": "Convert TIFF images into lossless PNGs locally.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "jfif-to-jpg",
    "name": "JFIF to JPG Converter",
    "desc": "Fix .jfif downloads by converting them to standard .jpg instantly.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "jfif-to-png",
    "name": "JFIF to PNG Converter",
    "desc": "Convert .jfif photos into lossless PNGs in one click.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "compress-image-to-50kb",
    "name": "Compress Image to 50KB",
    "desc": "Shrink any photo under 50 KB for exam, visa, and portal forms.",
    "category": "Image & Design",
    "module": "zp-viral",
    "badge": "Popular"
  },
  {
    "slug": "compress-image-to-100kb",
    "name": "Compress Image to 100KB",
    "desc": "Auto-fit photos under 100 KB locally without server upload.",
    "category": "Image & Design",
    "module": "zp-viral",
    "badge": "Popular"
  },
  {
    "slug": "compress-image-to-200kb",
    "name": "Compress Image to 200KB",
    "desc": "Compress JPG/PNG images under 200 KB for online applications.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "passport-photo-maker",
    "name": "Passport & Visa Photo Maker",
    "desc": "Crop a photo to a preset size, such as 600 × 600 or 413 × 531 pixels. Check your application’s requirements before submitting.",
    "category": "Image & Design",
    "module": "zp-viral",
    "badge": "Popular"
  },
  {
    "slug": "instagram-grid-splitter",
    "name": "Instagram 3x3 Grid Splitter",
    "desc": "Split any photo into a 9-tile 3x3 Instagram profile grid ZIP.",
    "category": "Image & Design",
    "module": "zp-viral"
  },
  {
    "slug": "discord-timestamp-generator",
    "name": "Discord Timestamp Generator",
    "desc": "Generate all 9 dynamic Discord <t:UNIX> timezone tags with live preview, timezones, composer and reverse decode.",
    "category": "Calculators & Time",
    "module": "zp-viral",
    "badge": "Popular"
  },
  {
    "slug": "whatsapp-link-generator",
    "name": "WhatsApp Direct Link & QR",
    "desc": "Create wa.me click-to-chat links with pre-filled messages and QR code.",
    "category": "Business & Collab",
    "module": "zp-viral",
    "badge": "Popular"
  },
  {
    "slug": "typing-speed-test",
    "name": "Typing Speed Test (WPM)",
    "desc": "Test your live Words-Per-Minute typing speed right in your browser.",
    "category": "Text & Markdown",
    "module": "zp-viral"
  },
  {
    "slug": "cps-click-speed-test",
    "name": "CPS Click Speed Test",
    "desc": "Measure your clicks per second for gaming right in your browser.",
    "category": "Calculators & Time",
    "module": "zp-viral"
  },
  {
    "slug": "teleprompter-online",
    "name": "Online Video Teleprompter",
    "desc": "Read scripts smoothly on camera with adjustable font size and dark backdrop.",
    "category": "Audio & Video",
    "module": "zp-viral"
  },
  {
    "slug": "screen-dead-pixel-test",
    "name": "Screen Dead Pixel Test",
    "desc": "Check your monitor or phone display for dead/stuck pixels with solid test colors.",
    "category": "Developer & Data",
    "module": "zp-viral"
  },
  {
    "slug": "resume-ats-checker",
    "name": "Resume ATS Keyword Checker",
    "desc": "Compare your resume against any job description for instant ATS match score.",
    "category": "Business & Collab",
    "module": "zp-viral",
    "badge": "Popular"
  },
  {
    "slug": "ai-humanizer",
    "name": "Plagiarism & AI Humanizer",
    "desc": "Humanize AI-sounding text and documents in place (.docx .xlsx .zip code): 14 rewrite controls, fact audit, C2PA/metadata scrub, deterministic Rust/WASM, zero uploads.",
    "category": "AI & Smart",
    "module": "zp-viral",
    "badge": "ProseForge"
  },
  {
    "slug": "ai-pattern-checker",
    "name": "AI Pattern & Signature Checker",
    "desc": "AI writing risk score with tell families, burstiness, TTR, compression ratio, risky spans and sentence heatmap. Local Rust/WASM.",
    "category": "AI & Smart",
    "module": "zp-viral",
    "badge": "ProseForge"
  },
  {
    "slug": "document-similarity",
    "name": "Pairwise Document Similarity",
    "desc": "Compare two documents: composite overlap, 5-gram Jaccard, Winnowing, TF-IDF cosine, LCS, containment and shared passages.",
    "category": "AI & Smart",
    "module": "zp-viral",
    "badge": "ProseForge"
  },
  {
    "slug": "code-comment-humanizer",
    "name": "Code Comment & Docstring Humanizer",
    "desc": "Rewrite AI-sounding code comments/docstrings in 13 languages with executable tokens verified 100% untouched.",
    "category": "AI & Smart",
    "module": "zp-viral",
    "badge": "ProseForge"
  },
  {
    "slug": "citation-inserter",
    "name": "Citation Inserter & BibTeX Generator",
    "desc": "Pick references, generate BibTeX/LaTeX/IEEE/APA citations and insert them into your manuscript by keyword match.",
    "category": "AI & Smart",
    "module": "zp-viral",
    "badge": "ProseForge"
  },
  {
    "slug": "anything-to-pdf",
    "name": "Anything to PDF (Universal Batch)",
    "desc": "Drop DOCX, XLSX, PPTX, MD, HTML, CSV, TXT, EPUB, or Images and batch convert to PDF locally.",
    "category": "Convert to PDF",
    "module": "zp-social",
    "badge": "Universal"
  },
  {
    "slug": "smart-pdf-parser",
    "name": "Smart PDF Layout Parser",
    "desc": "Inspect digital vs scanned PDFs and batch extract structured Markdown for AI & reading.",
    "category": "AI & Smart",
    "module": "zp-social",
    "badge": "Batch"
  },
  {
    "slug": "zero-ink-pdf",
    "name": "Zero-Ink Print Saver PDF",
    "desc": "Convert dark slides & heavy-background PDFs into crisp white ink-saving printouts (saves 70% ink).",
    "category": "Essential PDF",
    "module": "zp-social",
    "badge": "Ink Saver"
  },
  {
    "slug": "discord-embed-builder",
    "name": "Discord Embed & Webhook Builder",
    "desc": "Design rich Discord embed cards with live preview and 1-click JSON export.",
    "category": "Developer & Data",
    "module": "zp-social",
    "badge": "Discord"
  },
  {
    "slug": "discord-server-banner-resizer",
    "name": "Discord Server Banner Resizer",
    "desc": "Resize images to exact 960x540 Discord server banners locally.",
    "category": "Image & Design",
    "module": "zp-social",
    "badge": "Discord"
  },
  {
    "slug": "twitch-emote-resizer",
    "name": "Twitch Emote & Badge Resizer",
    "desc": "Generate all 6 exact Twitch emote (28/56/112px) & badge (18/36/72px) PNGs in one ZIP.",
    "category": "Image & Design",
    "module": "zp-social",
    "badge": "Twitch"
  },
  {
    "slug": "twitch-overlay-resizer",
    "name": "Twitch 1080p Overlay Resizer",
    "desc": "Resize stream overlays and scenes to exact 1920x1080 PNG locally.",
    "category": "Image & Design",
    "module": "zp-social",
    "badge": "Twitch"
  },
  {
    "slug": "telegram-sticker-maker",
    "name": "Telegram 512px Sticker Maker",
    "desc": "Convert any photo into an exact 512x512 WebP ready for Telegram Sticker Bot.",
    "category": "Image & Design",
    "module": "zp-social",
    "badge": "Telegram"
  },
  {
    "slug": "youtube-timestamp-chapters",
    "name": "YouTube Timestamp Chapter Builder",
    "desc": "Format and validate 00:00 YouTube video chapter descriptions cleanly.",
    "category": "Text & Markdown",
    "module": "zp-social",
    "badge": "YouTube"
  },
  {
    "slug": "youtube-title-tag-optimizer",
    "name": "YouTube Title Length Optimizer",
    "desc": "Check 70-character YouTube title truncation limits and optimize hooks.",
    "category": "Text & Markdown",
    "module": "zp-social",
    "badge": "YouTube"
  },
  {
    "slug": "instagram-carousel-splitter",
    "name": "Instagram Seamless Carousel Splitter",
    "desc": "Slice wide panoramas into 2 to 10 seamless 1080x1350 Instagram carousel slides in ZIP.",
    "category": "Image & Design",
    "module": "zp-social",
    "badge": "Instagram"
  },
  {
    "slug": "instagram-bio-formatter",
    "name": "Instagram & Threads Bio Formatter",
    "desc": "Format clean line-broken bios with character limit tracker.",
    "category": "Text & Markdown",
    "module": "zp-social",
    "badge": "Social"
  },
  {
    "slug": "threads-x-thread-maker",
    "name": "X & Threads Post Splitter",
    "desc": "Split long articles into numbered 280-char X or Threads posts automatically.",
    "category": "Text & Markdown",
    "module": "zp-social",
    "badge": "Social"
  },
  {
    "slug": "x-tweet-card-maker",
    "name": "X / LinkedIn Post Formatter",
    "desc": "Format punchy social posts with instant character limit counter.",
    "category": "Text & Markdown",
    "module": "zp-social",
    "badge": "Social"
  },
  {
    "slug": "youtube-rpm-earnings-calculator",
    "name": "YouTube RPM Earnings Calculator",
    "desc": "Estimate monthly & yearly YouTube AdSense income by views and niche RPM.",
    "category": "Calculators & Time",
    "module": "zp-social",
    "badge": "Creator"
  },
  {
    "slug": "saas-mrr-arr-churn-calculator",
    "name": "SaaS MRR, ARR & Churn Calculator",
    "desc": "Calculate SaaS ARR, customer lifetime months, and LTV instantly.",
    "category": "Calculators & Time",
    "module": "zp-social",
    "badge": "SaaS"
  },
  {
    "slug": "cloudflare-aws-egress-calculator",
    "name": "Cloud Egress Bandwidth Savings Calc",
    "desc": "Compare cloud egress fees against zero-egress static hosting.",
    "category": "Calculators & Time",
    "module": "zp-social",
    "badge": "DevOps"
  },
  {
    "slug": "solar-panel-roi-calculator",
    "name": "Solar Panel ROI & Payback Calc",
    "desc": "Estimate annual electricity savings and solar installation payback years.",
    "category": "Calculators & Time",
    "module": "zp-social",
    "badge": "Energy"
  },
  {
    "slug": "ev-vs-petrol-calculator",
    "name": "EV vs Petrol Cost Calculator",
    "desc": "Compare monthly and 5-year running costs of electric vs petrol vehicles.",
    "category": "Calculators & Time",
    "module": "zp-social",
    "badge": "Auto"
  },
  {
    "slug": "gpa-cgpa-to-percentage",
    "name": "CGPA to Percentage & US GPA Calc",
    "desc": "Convert 10-point CGPA to CBSE Percentage and 4.0 US GPA scale instantly.",
    "category": "Calculators & Time",
    "module": "zp-social",
    "badge": "Students"
  },
  {
    "slug": "concrete-paint-tile-calculator",
    "name": "Paint & Room Area Estimator",
    "desc": "Estimate exact paint gallons needed for 2-coat home wall painting.",
    "category": "Calculators & Time",
    "module": "zp-social",
    "badge": "Home"
  },
  {
    "slug": "sleep-cycle-calculator",
    "name": "90-Minute Sleep Cycle Calculator",
    "desc": "Find optimal REM sleep durations (4, 5, or 6 cycles) to wake up refreshed.",
    "category": "Calculators & Time",
    "module": "zp-social",
    "badge": "Health"
  },
  {
    "slug": "transcribe-audio",
    "name": "Transcribe Audio / Speech to Text",
    "desc": "Generate a draft transcript from recorded speech and check it against the original audio.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "subtitle-generator",
    "name": "Auto Subtitle Generator (video/audio → SRT/VTT)",
    "desc": "Turn speech into timed captions. Review the line breaks and timestamps before publishing.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "add-subtitles-to-video",
    "name": "Add/Burn Subtitles to Video",
    "desc": "Burn captions into video frames for a WebM download. This is not a separate subtitle track.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "srt-to-vtt",
    "name": "SRT to VTT",
    "desc": "Convert SubRip captions to WebVTT while retaining cue text and timing.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "vtt-to-srt",
    "name": "VTT to SRT",
    "desc": "Convert WebVTT subtitles to SRT cues for a player or editor that accepts SubRip files.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "subtitle-editor",
    "name": "Subtitle Editor / Sync Shifter",
    "desc": "Adjust cue text and timing, then export edited captions as SRT or WebVTT.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "subtitle-translator",
    "name": "Subtitle Translator",
    "desc": "Translate SRT or VTT cues using a public LibreTranslate service. Each cue’s text is sent to that service.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "text-to-speech",
    "name": "Text to Speech",
    "desc": "Choose a browser voice and listen to a passage before recording or publishing it.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "json-to-go",
    "name": "JSON to Go struct",
    "desc": "Infer a Go struct and JSON field tags from a sample object.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-python",
    "name": "JSON to Python (dataclass/Pydantic)",
    "desc": "Draft a Python Pydantic model from the keys and values in a JSON example.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-rust",
    "name": "JSON to Rust (serde)",
    "desc": "Generate a starter Rust struct with Serde derives for a JSON payload.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-java",
    "name": "JSON to Java",
    "desc": "Turn fields from a JSON object into a Java class with inferred types.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-csharp",
    "name": "JSON to C#",
    "desc": "Map sample JSON properties to a C# class with getters and setters.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-kotlin",
    "name": "JSON to Kotlin",
    "desc": "Build a Kotlin data class from a JSON sample and review the inferred property types.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-swift",
    "name": "JSON to Swift (Codable)",
    "desc": "Use the keys in a JSON object to draft a Swift Codable struct.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-dart",
    "name": "JSON to Dart",
    "desc": "Generate Dart fields and a constructor from a sample JSON response.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-php",
    "name": "JSON to PHP",
    "desc": "Convert a JSON object into a PHP class outline with public properties.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-zod",
    "name": "JSON to Zod schema",
    "desc": "Infer a starter Zod schema from example JSON. Review optional and nullable fields separately.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-graphql",
    "name": "JSON to GraphQL schema",
    "desc": "Draft GraphQL field names and types from a JSON object.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-html-table",
    "name": "JSON to HTML Table",
    "desc": "Display records from a JSON array as rows and columns in HTML.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-markdown-table",
    "name": "JSON to Markdown Table",
    "desc": "Format JSON records as a Markdown table for a README or report.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "jsonl-viewer",
    "name": "JSONL Viewer",
    "desc": "Inspect individual JSON records in a line-delimited file.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-jsonl",
    "name": "JSON to JSONL",
    "desc": "Convert an array of JSON records to one compact object per line.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "jsonl-to-json",
    "name": "JSONL to JSON",
    "desc": "Combine line-delimited objects into a single JSON array.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "jsonl-to-csv",
    "name": "JSONL to CSV",
    "desc": "Turn one-record-per-line JSON into a CSV table for spreadsheet review.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "csv-to-jsonl",
    "name": "CSV to JSONL",
    "desc": "Use CSV column names as keys and turn each row into a separate JSON line.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "openai-fine-tune-validator",
    "name": "OpenAI Fine-tune JSONL Validator",
    "desc": "Inspect JSONL message examples for basic formatting errors. A passing result does not guarantee acceptance.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "anthropic-fine-tune-validator",
    "name": "Anthropic Fine-tune Validator",
    "desc": "Check the structure of conversation records before reviewing them against your provider’s current requirements.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "geojson-viewer",
    "name": "GeoJSON Viewer/Editor",
    "desc": "Preview geographic features from a GeoJSON document and inspect the supplied geometry.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "geojson-to-csv",
    "name": "GeoJSON to CSV",
    "desc": "Extract GeoJSON feature properties into rows for spreadsheet analysis.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "csv-to-geojson",
    "name": "CSV to GeoJSON",
    "desc": "Make a GeoJSON feature collection from a table with coordinate columns.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "toml-to-yaml",
    "name": "TOML to YAML",
    "desc": "Represent a TOML configuration in YAML and check how nested values map.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "yaml-to-toml",
    "name": "YAML to TOML",
    "desc": "Convert supported YAML keys and values to TOML configuration syntax.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "env-to-json",
    "name": ".env to JSON / JSON to .env",
    "desc": "Reformat example environment variable assignments as a JSON object. Use placeholders for private values.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "csv-to-vcf",
    "name": "CSV to vCard",
    "desc": "Arrange a contacts table as vCard records for a compatible address book.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "android-strings-to-csv",
    "name": "Android strings.xml to CSV",
    "desc": "Extract Android string resource names and values for translation review.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "curl-to-code",
    "name": "cURL to Code (Python/JS/Go/PHP)",
    "desc": "Compare a sample cURL request with its equivalent source-code representation.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "sqlite-viewer",
    "name": "SQLite Viewer (.db browser + SQL)",
    "desc": "Open a SQLite database file and inspect its tables or query results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Database"
  },
  {
    "slug": "parquet-viewer",
    "name": "Parquet Viewer",
    "desc": "Inspect rows and columns from a Parquet file before converting it.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Database"
  },
  {
    "slug": "parquet-to-csv",
    "name": "Parquet to CSV",
    "desc": "Export tabular Parquet data as a CSV. Check dates and numeric types when reopening it.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Database"
  },
  {
    "slug": "csv-to-parquet",
    "name": "CSV to Parquet",
    "desc": "Convert CSV rows to column-oriented Parquet and review the inferred data types.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Database"
  },
  {
    "slug": "duckdb-sql-playground",
    "name": "DuckDB SQL Playground (CSV/JSON/Parquet)",
    "desc": "Try SQL queries in the browser with DuckDB. The engine needs a runtime download on first use.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Database"
  },
  {
    "slug": "docker-run-to-docker-compose-converter",
    "name": "Docker Run → Docker Compose",
    "desc": "Map a sample Docker run command to a Compose service definition for review.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "bip39-generator",
    "name": "BIP39 Mnemonic Generator/Checker",
    "desc": "View an example seed phrase format. Do not use browser demonstrations to store or protect real funds.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "bcrypt",
    "name": "Bcrypt Hash & Compare",
    "desc": "Explore bcrypt output with sample text only. Never paste your real account password.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "hmac-generator",
    "name": "HMAC Generator",
    "desc": "Compare message authentication values for test data. Keep real signing keys out of online tools.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "basic-auth-generator",
    "name": "Basic Auth Header Generator",
    "desc": "Preview the HTTP Basic authorization field with dummy values. Encoding does not keep secrets private.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "ulid-generator",
    "name": "ULID Generator + Decoder",
    "desc": "Generate sortable identifier examples for prototype records and test data.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "safelink-decoder",
    "name": "Outlook Safelink Decoder",
    "desc": "Inspect a wrapped URL as text before deciding whether to open it.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "phone-parser-and-formatter",
    "name": "Phone Parser & Formatter",
    "desc": "Compare phone-number formats and review the region before saving a contact.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "email-normalizer",
    "name": "Email Normalizer",
    "desc": "Normalize pasted email text for comparison. Check the result before changing saved contacts.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "mac-address-generator",
    "name": "MAC Address Generator",
    "desc": "Create example address strings for documentation and sample datasets.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "random-port-generator",
    "name": "Random Port Generator",
    "desc": "Pick a sample port number. A random choice does not establish availability.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "ipv6-ula-generator",
    "name": "IPv6 ULA Generator",
    "desc": "Preview an example IPv6 unique-local address prefix.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "text-to-nato-alphabet",
    "name": "Text to NATO Alphabet",
    "desc": "Spell text using phonetic words such as Alfa and Bravo.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "ascii-text-drawer",
    "name": "ASCII Text Banner (figlet)",
    "desc": "Draw a text banner from keyboard characters for a plain-text document.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "string-obfuscator",
    "name": "String Obfuscator (ROT/middle-star)",
    "desc": "Preview transformed text. Obfuscation is not a substitute for encryption.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "numeronym-generator",
    "name": "Numeronym Generator (i18n style)",
    "desc": "Shorten a long word to its first and last letters with the number of omitted characters between them.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "emoji-picker",
    "name": "Emoji Picker (search + copy)",
    "desc": "Find a symbol and copy it into a message, title or document.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "keycode-info",
    "name": "Keycode Info (JS keyboard event)",
    "desc": "Press a key to see how the browser identifies that keyboard event.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "math-evaluator",
    "name": "Math Evaluator",
    "desc": "Evaluate a written arithmetic expression and compare the result after changing the numbers.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "eta-calculator",
    "name": "ETA / Pace Calculator",
    "desc": "Estimate arrival time from a travel scenario rather than a live traffic feed.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "svg-placeholder-generator",
    "name": "SVG Placeholder Generator",
    "desc": "Design a placeholder graphic for a layout before the final image is available.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "yaml-viewer",
    "name": "YAML Viewer (tree)",
    "desc": "Inspect the structure of a YAML document, including its keys and nested values.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "list-converter",
    "name": "List Converter (column ops)",
    "desc": "Reformat a list as lines, bullets, CSV or a JSON array.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "meta-tag-generator",
    "name": "Meta Tag Generator (full set)",
    "desc": "Draft HTML metadata from a page title, description and other page details.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "open-graph-generator",
    "name": "Open Graph Tag Generator",
    "desc": "Prepare Open Graph tags for the title, summary and image in a shared link.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "cron-expression-parser",
    "name": "Cron Expression Parser/Explainer",
    "desc": "Read the schedule represented by a cron expression and check its timing fields.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "gpa-calculator",
    "name": "GPA Calculator (semester grade entry)",
    "desc": "Combine letter grades and course credits in a weighted GPA calculation.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "grade-calculator",
    "name": "Grade Calculator",
    "desc": "Compare three assignment scores and calculate their average percentage.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "test-grade-calculator",
    "name": "Test Grade Calculator (EZ grader)",
    "desc": "Convert correct answers and bonus points into a test score.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "final-grade-calculator",
    "name": "Final Grade Calculator (needed score)",
    "desc": "Find the exam score needed to reach a target grade for a given exam weight.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "macro-calculator",
    "name": "Macro Calculator (protein/carbs/fat)",
    "desc": "Convert example calorie and percentage inputs into a macronutrient breakdown, not a diet prescription.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "bac-calculator",
    "name": "BAC Calculator (blood alcohol)",
    "desc": "Explore a rough blood alcohol estimate. Never use it to decide whether you can drive.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "water-intake-calculator",
    "name": "Water Intake Calculator",
    "desc": "View a general water-intake estimate rather than a personalized hydration target.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "one-rep-max-calculator",
    "name": "One Rep Max Calculator",
    "desc": "Estimate a theoretical maximum from weight and repetitions. The result is not a safe lifting limit.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "body-fat-calculator",
    "name": "Body Fat Calculator (Navy method)",
    "desc": "See a rough body composition estimate from entered measurements, not a medical assessment.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "pregnancy-calculator",
    "name": "Pregnancy Due Date Calculator",
    "desc": "Estimate pregnancy dates from a cycle date. Confirm clinical dating with your care team.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "ovulation-calculator",
    "name": "Ovulation Calculator",
    "desc": "View estimated cycle dates. This calendar cannot confirm ovulation or reliably prevent pregnancy.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "ohms-law-calculator",
    "name": "Ohm's Law Calculator",
    "desc": "Calculate the relationship between voltage, current and resistance for a simple circuit.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "square-footage-calculator",
    "name": "Square Footage Calculator",
    "desc": "Estimate a rectangular area in square feet from its dimensions.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "probability-calculator",
    "name": "Probability Calculator",
    "desc": "Compare favorable outcomes with the total number of possible outcomes.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "debt-payoff-calculator",
    "name": "Debt Payoff Calculator (avalanche/snowball)",
    "desc": "Explore a repayment scenario from a balance, payment and assumed interest rate.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "retirement-calculator",
    "name": "Retirement Calculator",
    "desc": "Model how regular contributions could change a hypothetical balance over time.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "rent-vs-buy-calculator",
    "name": "Rent vs Buy Calculator",
    "desc": "Compare example rent and purchase costs using the calculator’s assumptions, not live property data.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "income-tax-calculator",
    "name": "Income Tax Calculator (generic + India new regime FY26)",
    "desc": "Preview an Indian income-tax estimate with built-in assumptions. Verify the year and rates before filing.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "gst-calculator",
    "name": "GST Calculator (add/remove GST)",
    "desc": "Calculate a GST amount and tax-inclusive total from a price and selected rate.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "hra-calculator",
    "name": "HRA Exemption Calculator",
    "desc": "Estimate a housing allowance exemption under a simplified metro-city assumption.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "gratuity-calculator",
    "name": "Gratuity Calculator",
    "desc": "Estimate a gratuity amount from pay and service inputs. Eligibility is not determined here.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "fd-calculator",
    "name": "FD Calculator",
    "desc": "Estimate fixed-deposit interest and maturity value with quarterly compounding.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "ppf-calculator",
    "name": "PPF Calculator",
    "desc": "Project the value of yearly PPF contributions using an assumed rate and term.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "nps-calculator",
    "name": "NPS Calculator",
    "desc": "Net Promoter Score from promoter, passive and detractor counts or raw 0–10 scores — with margin of error and benchmark scale. Runs 100% locally, zero uploads.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "nps-pension-calculator",
    "name": "NPS Pension Calculator",
    "desc": "National Pension System (India) — monthly contribution to retirement corpus, with 60% lump sum / 40% annuity split. Runs 100% locally, zero uploads.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "cgpa-calculator",
    "name": "CGPA Calculator (semester entry, India)",
    "desc": "Average three semester grade points and compare the result with your institution’s grading rules.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "attendance-calculator",
    "name": "Attendance Calculator (75% bunk planner)",
    "desc": "Compare your classes attended with the total held and a target attendance percentage.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "hours-calculator",
    "name": "Work Hours / Timesheet Calculator",
    "desc": "Calculate work time and read the result in decimal hours or hours and minutes.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "days-until",
    "name": "Days Until / Countdown to Date",
    "desc": "Count the days remaining until a chosen date.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "amortization-schedule",
    "name": "Loan Amortization Schedule",
    "desc": "Review the interest, principal and remaining balance across an example loan schedule.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "currency-converter",
    "name": "Currency Converter + pair pages (usd-to-inr...)",
    "desc": "Convert an amount with your own exchange rate and fee percentage. Rates are not live.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "military-time-converter",
    "name": "Military Time Converter",
    "desc": "Compare a 24-hour clock time with its 12-hour AM or PM equivalent.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "etsy-fee-calculator",
    "name": "Etsy Fee Calculator",
    "desc": "Estimate seller fees and net proceeds on a sample order. Check current marketplace rates separately.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "paypal-fee-calculator",
    "name": "PayPal Fee Calculator",
    "desc": "Model percentage and fixed transaction fees to see the estimated net payment.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "amazon-fba-calculator",
    "name": "Amazon FBA Fee Calculator",
    "desc": "Estimate proceeds after sample fulfillment costs and fees; actual seller charges can vary.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "timezone-meeting-planner",
    "name": "Timezone Meeting Planner",
    "desc": "Translate your meeting hour between two UTC offsets. Check daylight saving changes for the date.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "webcam-test",
    "name": "Webcam Test",
    "desc": "Preview the camera feed to check framing and lighting before joining a meeting.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "mic-test",
    "name": "Microphone Test",
    "desc": "Check whether the selected microphone picks up sound before a call or recording.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "speaker-test",
    "name": "Speaker/Headphone Test",
    "desc": "Play a test sound to check the active audio output on this device.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "reaction-time-test",
    "name": "Reaction Time Test",
    "desc": "Measure the delay between a visual cue and your response on this device.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "mouse-test",
    "name": "Mouse Test (buttons + polling rate)",
    "desc": "Check how the browser registers mouse clicks and button events.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "spacebar-counter",
    "name": "Spacebar Counter / CPS by key",
    "desc": "Count spacebar presses during a typing or keyboard test.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "mp4-to-mp3",
    "name": "MP4 to MP3",
    "desc": "Extract the sound from a compatible MP4 video as an MP3 track.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "video-to-mp3",
    "name": "Video to MP3",
    "desc": "Save a video’s audio track without its picture. Input support depends on the browser’s codecs.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "m4a-to-mp3",
    "name": "M4A to MP3",
    "desc": "Re-encode an M4A recording for players that need MP3 audio.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "video-joiner",
    "name": "Video Joiner / Merger",
    "desc": "Combine short clips into a single video. Check the audio and transitions after export.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "gif-to-mp4",
    "name": "GIF to MP4",
    "desc": "Create an MP4 from animation frames, with WebM as a fallback when MP4 encoding is unavailable.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "webp-to-gif",
    "name": "WebP to GIF",
    "desc": "Convert still or animated WebP to GIF. If your browser cannot decode every animation frame, no partial GIF is exported.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "gif-compressor",
    "name": "GIF Compressor",
    "desc": "Try to shrink a GIF, keeping its dimensions by default. If a smaller copy cannot be made safely, download the original.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "compress-video-for-discord",
    "name": "Compress Video for Discord (8/25MB targets)",
    "desc": "Make a smaller clip for sharing and check the final bytes against your current Discord upload limit.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "compress-video-for-email",
    "name": "Compress Video for Email",
    "desc": "Reduce a clip’s size for an email attachment. Allow extra space for email encoding.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "add-audio-to-video",
    "name": "Add Audio to Video (replace/mix)",
    "desc": "Pair a video clip with a sound track and review the timing in the exported file.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "audio-noise-remover",
    "name": "Audio Noise Remover",
    "desc": "Filter a recording to reduce background noise. Listen for changes to speech before keeping the export.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "vocal-remover",
    "name": "Vocal Remover (karaoke)",
    "desc": "Reduce centered vocals in a stereo track. Instruments in the same position can change too.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "bpm-detector",
    "name": "BPM + Song Key Detector",
    "desc": "Estimate a track’s tempo in beats per minute from its audio.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "mp3-to-midi",
    "name": "MP3 to MIDI (melody)",
    "desc": "Estimate notes from recorded audio for a draft MIDI track. Chords and dense mixes may need manual correction.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "image-upscaler",
    "name": "Image Upscaler 2x/4x",
    "desc": "Enlarge an image 2× or 4×, adjust sharpness and save the result as PNG.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "png-to-svg",
    "name": "PNG to SVG",
    "desc": "Trace the color regions in a PNG to create editable SVG paths.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "jpg-to-svg",
    "name": "JPG to SVG",
    "desc": "Convert a JPEG into a simplified vector approximation. Photos lose fine detail when traced.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "image-to-svg",
    "name": "Image to SVG (color layers)",
    "desc": "Choose the number of colors and trace an image into SVG paths.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "jxl-to-jpg",
    "name": "JPEG XL to JPG",
    "desc": "Decode a JPEG XL image and export a JPEG for wider viewer support.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "jpg-to-jxl",
    "name": "JPG to JPEG XL",
    "desc": "Encode a JPEG as a JPEG XL file. Confirm your target viewer supports JXL.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "photo-collage-maker",
    "name": "Photo Collage Maker",
    "desc": "Arrange several photos into one image for sharing or printing.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "psd-to-png",
    "name": "PSD to PNG / PSD Viewer + layer export",
    "desc": "Export a flattened PNG preview from a Photoshop document. Keep the PSD for editable layers.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "step-viewer",
    "name": "STEP/IGES CAD Viewer",
    "desc": "Preview Cartesian points extracted from a STEP file. The point cloud is not a solid CAD model.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "dwg-viewer",
    "name": "DWG Viewer",
    "desc": "Read binary DWG version and size details. For a vector preview, export an ASCII DXF from your CAD application.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "dxf-viewer",
    "name": "DXF Viewer / DXF to PDF",
    "desc": "Inspect a DXF drawing in the browser. Confirm dimensions in your CAD software.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "stl-viewer",
    "name": "STL/OBJ/3MF Viewer (3D model viewer)",
    "desc": "Examine the shape of an STL mesh before exporting or printing a model.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "dicom-viewer",
    "name": "DICOM Viewer",
    "desc": "Preview supported DICOM images for file inspection only, not clinical interpretation.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "nifti-viewer",
    "name": "NIfTI (.nii) Viewer",
    "desc": "Scroll through image slices in a NIfTI volume for a non-diagnostic file preview.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "gpx-viewer",
    "name": "GPX/TCX/FIT Viewer",
    "desc": "Review a recorded GPX route and its track points.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "geojson-editor",
    "name": "GeoJSON Editor",
    "desc": "Inspect and adjust the geographic features in a GeoJSON file.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "gerber-viewer",
    "name": "Gerber (PCB) Viewer",
    "desc": "Preview supported Gerber drawing data and check it with a dedicated viewer before production.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "epub-reader",
    "name": "EPUB Reader",
    "desc": "Open an EPUB and browse its chapters in the browser.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "epub-to-pdf",
    "name": "EPUB to PDF",
    "desc": "Create a PDF reading copy of an EPUB. Reflowable text can paginate differently.",
    "category": "Convert to PDF",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "cbz-to-pdf",
    "name": "CBZ/CBR Comic to PDF",
    "desc": "Turn the images in a comic-book ZIP into PDF pages and check the reading order.",
    "category": "Convert to PDF",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "rar-extractor",
    "name": "RAR Extractor",
    "desc": "Inspect a RAR archive and extract supported entries. Check the output against the original list.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "7z-extractor",
    "name": "7Z Extractor",
    "desc": "Open a 7z archive and review the extracted file list.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "bank-statement-to-csv",
    "name": "Bank Statement PDF to CSV",
    "desc": "Extract candidate transaction rows into CSV. Reconcile dates, signs and totals against the original.",
    "category": "Convert from PDF",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "xlsx-to-csv",
    "name": "XLSX to CSV",
    "desc": "Export spreadsheet rows as plain CSV. Formatting and formulas do not transfer as workbook features.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "xlsx-viewer",
    "name": "Excel Viewer + Excel to JSON",
    "desc": "Preview worksheet contents without launching a desktop spreadsheet application.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "json-to-excel",
    "name": "JSON to Excel",
    "desc": "Arrange records from JSON into rows and columns in an Excel workbook.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "docx-to-markdown",
    "name": "DOCX to Markdown",
    "desc": "Convert a Word document to Markdown text for review in a plain-text editor.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "markdown-to-docx",
    "name": "Markdown to Word",
    "desc": "Create an editable Word document from Markdown and check the rendered formatting.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "pdf-to-pdfa",
    "name": "PDF to PDF/A",
    "desc": "Prepare a PDF for archival review without claiming PDF/A conversion. Use a dedicated converter and validator when PDF/A is required.",
    "category": "Convert from PDF",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "barcode-scanner",
    "name": "Barcode Scanner (camera, all formats)",
    "desc": "Read a barcode from an image and check the decoded value against the printed label.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "youtube-thumbnail-downloader",
    "name": "YouTube Thumbnail Downloader (HD)",
    "desc": "View available thumbnail images for a YouTube link. The images load from an external service.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "font-viewer",
    "name": "Font File Viewer (TTF/OTF/WOFF2)",
    "desc": "Preview a font file with sample text to compare letter shapes.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "citation-generator",
    "name": "Citation Generator (APA/MLA/Chicago)",
    "desc": "Format a draft citation from publication details and verify it against your required style.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "plagiarism-checker",
    "name": "Plagiarism Checker",
    "desc": "Compare supplied passages for text overlap. This is not a search of the entire web.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "flashcard-maker",
    "name": "Flashcard Maker (Anki export)",
    "desc": "Create question-and-answer cards and export a CSV for flashcard review.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "resume-builder",
    "name": "Resume Builder (ATS templates, local)",
    "desc": "Organize your contact details, experience and education into a resume draft.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "coin-flip",
    "name": "Coin Flip / Decision tools",
    "desc": "Draw heads or tails for a simple random choice.",
    "category": "Calculators & Time",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "random-word-generator",
    "name": "Random Word Generator",
    "desc": "Pick words for a writing prompt, classroom activity or sample text.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "wheel-spinner",
    "name": "Wheel of Names Spinner",
    "desc": "Enter a list of options and spin to select one.",
    "category": "Calculators & Time",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "anagram-solver",
    "name": "Anagram Solver",
    "desc": "Explore letter combinations for a word puzzle.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "remove-line-breaks",
    "name": "Remove Line Breaks",
    "desc": "Join wrapped text into paragraphs after copying it from a document.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "text-repeater",
    "name": "Text Repeater",
    "desc": "Repeat a short passage a chosen number of times.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "image-color-picker",
    "name": "Image Color Picker",
    "desc": "Select a pixel in a picture to inspect its color value.",
    "category": "Image & Design",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "javascript-minifier",
    "name": "JavaScript Minifier",
    "desc": "Remove unnecessary spacing from JavaScript. Test the result before replacing your original script.",
    "category": "Developer & Data",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "alarm-clock",
    "name": "Online Alarm Clock",
    "desc": "Set a browser alarm and keep the tab open. Playback depends on browser permissions.",
    "category": "Calculators & Time",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "bar-chart-generator",
    "name": "Chart Maker (bar/line/pie → PNG/SVG)",
    "desc": "Plot labeled values as bars to compare categories visually.",
    "category": "Image & Design",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "api-key-generator",
    "name": "API Key Generator",
    "desc": "Create placeholder key strings for development samples. These do not grant access to any service.",
    "category": "Developer & Data",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "pro-photo-studio",
    "name": "Pro Photo Editor Studio (Layers & Raw)",
    "desc": "Full-featured dark studio photo editor with multi-layer compositing, blend modes, Camera Raw adjustments, presets, RGB histogram, brush/text tools, and before/after split.",
    "category": "Image & Design",
    "module": "zp-studio",
    "icon": "Layers"
  },
  {
    "slug": "gerador-validador-cnpj-alfanumerico",
    "name": "CNPJ Alfanumérico 2026 Generator & Validator",
    "desc": "Validate and generate 2026 Receita Federal alphanumeric CNPJ numbers (IN RFB 2.229) using Modulo-11 ASCII-48 check digits locally.",
    "category": "Developer & Data",
    "module": "zp-trends",
    "icon": "ShieldCheck"
  },
  {
    "slug": "gerador-qr-code-pix",
    "name": "Pix QR Code & Copia e Cola Generator (Brazil)",
    "desc": "Create official EMVCo BR Code Pix QR codes and Copia e Cola payloads with CRC-16 verification 100% locally in your browser.",
    "category": "Business & Collab",
    "module": "zp-trends",
    "icon": "QrCode"
  },
  {
    "slug": "calculadora-salario-liquido-2026",
    "name": "Calculadora de Salário Líquido 2026 (INSS + IRRF)",
    "desc": "Calculate 2026 Brazilian net salary with updated INSS brackets and Lei 15.270/2025 IRRF exemption up to R$ 5,000.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "calculadora-rescisao-clt",
    "name": "Calculadora de Rescisão CLT & Multa FGTS 40%",
    "desc": "Estimate Brazilian CLT termination payout including aviso prévio, proportional 13th salary, vacation + 1/3, and 40% or 20% FGTS fine.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "calculadora-decimo-terceiro-2026",
    "name": "Calculadora de 13º Salário 2026 (1ª e 2ª Parcela)",
    "desc": "Calculate 1st and 2nd installment of Brazil's 13th salary with 2026 INSS and IRRF deductions.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "gerador-validador-cpf",
    "name": "Gerador e Validador de CPF (Mod-11 + Região Fiscal)",
    "desc": "Validate or generate mathematically valid Brazilian CPF numbers for QA testing and inspect the issuing fiscal region.",
    "category": "Developer & Data",
    "module": "zp-trends",
    "icon": "ShieldCheck"
  },
  {
    "slug": "leitor-gerador-boleto-febraban",
    "name": "Leitor de Boleto FEBRABAN (Linha Digitável)",
    "desc": "Decode 47-digit bank boletos and 48-digit utility bills locally to inspect bank code, due date, and amount privately.",
    "category": "Business & Collab",
    "module": "zp-trends",
    "icon": "FileText"
  },
  {
    "slug": "gerador-link-whatsapp-br",
    "name": "Gerador de Link WhatsApp (wa.me) + QR Code",
    "desc": "Build click-to-chat WhatsApp links with pre-filled messages and downloadable QR codes for Brazilian businesses and creators.",
    "category": "Business & Collab",
    "module": "zp-trends",
    "icon": "MessageSquare"
  },
  {
    "slug": "calculadora-ferias-2026",
    "name": "Calculadora de Férias CLT 2026 + 1/3 Constitucional",
    "desc": "Calculate Brazilian CLT vacation pay, constitutional 1/3 bonus, and 2026 INSS/IRRF deductions instantly.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "simulador-irrf-2026",
    "name": "Simulador IRRF 2026 (Isenção até R$ 5.000)",
    "desc": "Compare 2025 vs 2026 Brazilian IRRF tax under Lei 15.270/2025 including the R$ 5,001–7,350 linear reduction zone.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "e-invoice-xml-viewer",
    "name": "E-Invoice XML Viewer (ZUGFeRD / Factur-X / XRechnung)",
    "desc": "Inspect ZUGFeRD 2.5, Factur-X 1.09, XRechnung, and UBL 2.1 electronic invoices directly in your browser with zero uploads.",
    "category": "Business & Collab",
    "module": "zp-trends",
    "icon": "FileCode"
  },
  {
    "slug": "epc-qr-girocode-generator",
    "name": "SEPA EPC-QR (GiroCode) Generator",
    "desc": "Generate EPC069-12 v3.1 SEPA instant payment QR codes for European invoices with live 331-byte UTF-8 verification.",
    "category": "Business & Collab",
    "module": "zp-trends",
    "icon": "QrCode"
  },
  {
    "slug": "us-tariff-landed-cost-calculator",
    "name": "US 2026 Import Tariff & Landed Cost Calculator",
    "desc": "Estimate US customs duty, additional tariffs, MPF, HMF, and total landed cost per shipment locally.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "us-2026-federal-tax-calculator",
    "name": "US 2026 Federal Income Tax Calculator",
    "desc": "Estimate 2026 US federal income tax using updated standard deductions ($16,100 Single / $32,200 MFJ) and 7 brackets.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "uk-stamp-duty-calculator-2026",
    "name": "UK Stamp Duty (SDLT) 2026/27 Calculator",
    "desc": "Calculate England & Northern Ireland Stamp Duty Land Tax with 2026/27 bands, First-Time Buyer relief, and 5% surcharge.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "iban-validator-calculator",
    "name": "IBAN Validator & Mod-97 Check-Digit Tool",
    "desc": "Validate international IBAN bank account numbers offline via ISO 7064 Mod 97-10 check digits.",
    "category": "Business & Collab",
    "module": "zp-trends",
    "icon": "ShieldCheck"
  },
  {
    "slug": "wareki-seireki-converter",
    "name": "Japanese Era Converter (Wareki / Seireki — Reiwa 8)",
    "desc": "Convert Western years to Japanese Imperial Eras (Reiwa, Heisei, Showa) and Chinese/Japanese Eto zodiac signs.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calendar"
  },
  {
    "slug": "houjin-bangou-validator",
    "name": "Japan Corporate Number (法人番号) & T-Number Validator",
    "desc": "Verify 13-digit Japanese Corporate Numbers and Qualified Invoice T-Numbers locally using official check-digit math.",
    "category": "Business & Collab",
    "module": "zp-trends",
    "icon": "ShieldCheck"
  },
  {
    "slug": "korea-4-major-insurance-salary-2026",
    "name": "South Korea 2026 4대보험 & Net Salary Calculator",
    "desc": "Calculate 2026 Korean National Pension (4.75%), Health Insurance (3.595%), Long-Term Care, and Employment deductions.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "calcolo-codice-fiscale",
    "name": "Italian Codice Fiscale Decoder & Validator",
    "desc": "Verify and decode 16-character Italian Codice Fiscale tax codes locally to extract birth date, gender, and Belfiore code.",
    "category": "Developer & Data",
    "module": "zp-trends",
    "icon": "ShieldCheck"
  },
  {
    "slug": "verificateur-siren-tva-nir",
    "name": "French SIREN / TVA Intracommunautaire / NIR Validator",
    "desc": "Compute French intra-EU VAT (TVA) from a 9-digit SIREN or validate 15-digit NIR Sécurité Sociale check keys.",
    "category": "Business & Collab",
    "module": "zp-trends",
    "icon": "ShieldCheck"
  },
  {
    "slug": "bsn-elfproef-validator",
    "name": "Dutch BSN (11-Proef) Validator",
    "desc": "Validate 9-digit Netherlands Burgerservicenummer (BSN) using the official 11-proef checksum completely offline.",
    "category": "Developer & Data",
    "module": "zp-trends",
    "icon": "ShieldCheck"
  },
  {
    "slug": "validador-dni-nie",
    "name": "Spanish DNI / NIE Check-Letter Calculator",
    "desc": "Verify or compute the official Modulo-23 control letter for Spanish DNI and NIE identification numbers.",
    "category": "Developer & Data",
    "module": "zp-trends",
    "icon": "ShieldCheck"
  },
  {
    "slug": "canada-2026-income-tax-calculator",
    "name": "Canada 2026 Federal Income Tax Calculator",
    "desc": "Estimate 2026 Canadian federal tax with the reduced 14% lowest bracket and $16,452 Basic Personal Amount.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "australia-2026-27-tax-calculator",
    "name": "Australia 2026–27 Resident Tax Calculator",
    "desc": "Calculate 2026–27 Australian resident income tax with the 15% lowest bracket plus 2% Medicare levy.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "india-gstin-validator-decoder",
    "name": "India GSTIN Validator & State/PAN Decoder",
    "desc": "Validate 15-character Indian GSTIN numbers locally and decode the state code, PAN, and entity number.",
    "category": "Business & Collab",
    "module": "zp-trends",
    "icon": "ShieldCheck"
  },
  {
    "slug": "india-marginal-relief-calculator",
    "name": "India FY 2026–27 ₹12L Marginal Relief Calculator",
    "desc": "Calculate New Regime tax and Section 156/87A marginal relief for incomes just above ₹12,00,000.",
    "category": "Calculators & Time",
    "module": "zp-trends",
    "icon": "Calculator"
  },
  {
    "slug": "llm-token-cost-calculator",
    "name": "2026 LLM Token Counter & API Cost Calculator",
    "desc": "Estimate prompt tokens and 2026 API costs across Claude 5.5, Gemini 3.1/3.8, and Batch 50% tiers privately on-device.",
    "category": "Developer & Data",
    "module": "zp-trends",
    "icon": "Cpu"
  },
  {
    "slug": "mcp-config-builder",
    "name": "MCP Server JSON Config Builder",
    "desc": "Generate valid Model Context Protocol JSON configs for Claude Desktop, Cursor (.mcp.json), and VS Code (.vscode/mcp.json).",
    "category": "Developer & Data",
    "module": "zp-trends",
    "icon": "Terminal"
  },
  {
    "slug": "llms-txt-generator-validator",
    "name": "llms.txt Generator & Spec Validator",
    "desc": "Author and validate llmstxt.org compliant Markdown directories for AI search and assistant crawlers.",
    "category": "Developer & Data",
    "module": "zp-trends",
    "icon": "FileCode"
  },
  {
    "slug": "reels-tiktok-shorts-safe-zone",
    "name": "Reels, TikTok & Shorts 9:16 Safe-Zone Checker",
    "desc": "Overlay 1080×1920 UI dead zones for Instagram Reels, TikTok, and YouTube Shorts onto your image before publishing.",
    "category": "Image & Design",
    "module": "zp-trends",
    "icon": "Smartphone"
  },
  {
    "slug": "local-llm-vram-calculator",
    "name": "Local LLM VRAM & GGUF Offload Calculator",
    "desc": "Calculate GPU VRAM needed for quantized Q4, Q8, or FP16 local language models including KV cache overhead.",
    "category": "Developer & Data",
    "module": "zp-trends",
    "icon": "Cpu"
  },
  {
    "slug": "webgpu-device-benchmark",
    "name": "Browser GPU & On-Device AI Readiness Checker",
    "desc": "Inspect your device's browser GPU adapter limits, max buffer size, CPU threads, and local memory readiness.",
    "category": "Developer & Data",
    "module": "zp-trends",
    "icon": "Monitor"
  },
  {
    "slug": "social-thread-grapheme-counter",
    "name": "Bluesky / Threads / X Grapheme Counter",
    "desc": "Count exact visual graphemes (including compound emojis) against Bluesky (300), X (280), Threads (500), and LinkedIn limits.",
    "category": "Text & Markdown",
    "module": "zp-trends",
    "icon": "Hash"
  },
  {
    "slug": "linkedin-post-formatter",
    "name": "LinkedIn Post Formatter & See More Fold Preview",
    "desc": "Format bold Unicode LinkedIn posts and preview the exact 140-character mobile 'See More' truncation point.",
    "category": "Text & Markdown",
    "module": "zp-trends",
    "icon": "Type"
  },
  {
    "slug": "deskew-pdf",
    "name": "Deskew PDF",
    "desc": "Automatically detect and straighten crooked or tilted scanned PDF pages right in your browser with live alignment preview.",
    "category": "Essential PDF",
    "module": "zp-viral",
    "icon": "RotateCw"
  },
  {
    "slug": "grayscale-pdf",
    "name": "Grayscale PDF",
    "desc": "Convert color PDF pages to print-ready grayscale, ink-saver high-contrast, or crisp black-and-white offline with zero uploads.",
    "category": "Essential PDF",
    "module": "zp-viral",
    "icon": "Contrast"
  },
  {
    "slug": "pdf-bookmarks-creator",
    "name": "PDF Bookmarks Creator",
    "desc": "Add, nest, reorder, or edit clickable sidebar outline bookmarks in any PDF losslessly without rasterizing a single page.",
    "category": "Edit & Annotate",
    "module": "zp-viral",
    "icon": "Bookmark"
  },
  {
    "slug": "study-timetable-builder",
    "name": "Weekly Study & Class Timetable Builder",
    "desc": "Build a color-coded Monday–Sunday class and study schedule with automatic saving, high-res PNG download, and printable PDF view.",
    "category": "Calculators & Time",
    "module": "zp-viral",
    "icon": "Calendar"
  },
  {
    "slug": "spaced-revision-planner",
    "name": "Exam Spaced Revision & Study Planner",
    "desc": "Generate a 1-3-7-14 spaced-repetition exam study calendar with countdown, one-click missed-day rebalancing, and CSV export.",
    "category": "Calculators & Time",
    "module": "zp-viral",
    "icon": "Calendar"
  },
  {
    "slug": "readability-score-checker",
    "name": "Readability & Essay Grade Checker",
    "desc": "Check Flesch Reading Ease, Flesch-Kincaid, Gunning Fog, SMOG, Coleman-Liau, ARI, long sentences, and passive voice privately.",
    "category": "Text & Markdown",
    "module": "zp-viral",
    "icon": "FileText"
  }
];

export const TOOL_MAP = new Map<string, ToolDef>(TOOLS.map((t) => [t.slug, t]));
