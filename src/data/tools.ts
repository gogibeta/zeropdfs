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
  | 'zp-social' | 'zp-hmisc' | 'zp-trends' | 'zp-studio' | 'zp-hmedia' | 'zp-hcalc' | 'zp-hdev' | 'graph-studio' | 'zp-devrel';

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
  'Calculators & Time'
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
    "module": "zp-devrel"
  },
  {
    "slug": "unit-economics-dashboard",
    "name": "Unit Economics Dashboard",
    "desc": "Enter ARPA, gross margin, churn and CAC to see LTV, LTV:CAC, CAC payback and margin, each rated healthy, watch or problem.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "uptime-and-sla-calculator",
    "name": "Uptime and SLA Calculator",
    "desc": "Turn 99.9%, 99.95%, 99.99% or any uptime target into allowed downtime per day, week, month, quarter and year, before you promise it.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "usage-based-pricing-simulator",
    "name": "Usage-based Pricing Simulator",
    "desc": "Compare per-seat pricing, graduated and volume tiers, and a flat fee with overage on your own customers: each bill, revenue totals and who pays more.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "user-persona-builder",
    "name": "User Persona Builder",
    "desc": "Build user persona cards with goals, frustrations, jobs to be done, tools and buying power. Add initials or a photo, then download a PNG or copy Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "user-story-builder",
    "name": "User Story Builder",
    "desc": "Write user stories as As a, I want, so that, with Given, When, Then acceptance criteria, points and priority. Quality hints, Markdown and Jira CSV export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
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
    "slug": "x-analytics-analyzer",
    "name": "X Analytics Analyzer",
    "desc": "Drop your X post analytics CSV to see your best posts, the best day and hour to post in your time zone, and weekly engagement trends.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "x-feed-preview",
    "name": "X Feed Preview",
    "desc": "See your post in a light, dim or dark X feed, where Show more cuts it, the weighted count, and how X crops 1 to 4 images in the grid.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "x-post-formatter",
    "name": "X Post Formatter",
    "desc": "Make words bold, italic or monospace with Unicode for X, keep your line breaks, check the 280 weighted count and preview the post.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "youtube-thumbnail-previewer",
    "name": "YouTube Thumbnail Previewer",
    "desc": "Preview your YouTube thumbnail and title in a lookalike home grid, search results, sidebar and phone feed, light or dark, next to competitors.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "bill-of-sale-generator",
    "name": "Bill of Sale Generator",
    "desc": "Write a bill of sale for a car, bike or anything sold privately \u2014 price in figures and words, as-is and lien-free clauses, PDF to sign.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "purchase-agreement-generator",
    "name": "Purchase Agreement Generator",
    "desc": "Draft a purchase agreement with price, deposit, completion date and inspection, financing and clear-title conditions, balance worked out.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "real-estate-description-generator",
    "name": "Real Estate Description Generator",
    "desc": "Turn beds, baths, area, price and true features into a listing headline, full description and short social version in four tones.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "trivia-generator",
    "name": "Trivia Generator",
    "desc": "Build a multiple-choice or open-answer trivia quiz from a built-in bank across seven categories, with a separate answer key.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "poll-generator",
    "name": "Poll Generator",
    "desc": "Write a poll and check option counts and character limits for X, LinkedIn, Instagram, Discord and WhatsApp before you post it.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "grammar-fixer",
    "name": "Grammar Fixer",
    "desc": "Fix common typos, missing apostrophes, capitalisation, spacing, repeated words and a/an \u2014 every change listed, text stays in your browser.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "business-slogan-generator",
    "name": "Business Slogan Generator",
    "desc": "Turn what your business does, who it is for and the words you want to own into 24 slogan ideas in four tones, ready to shortlist.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "cold-email-generator",
    "name": "Cold Email Generator",
    "desc": "Draft a short cold email from the pain, one piece of proof and one small ask \u2014 five subject lines, a follow-up and a spam-word check.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "content-brief-generator",
    "name": "Content Brief Generator",
    "desc": "Write a writer-ready content brief: keyword, audience, search intent, structure with a word budget, title options and meta copy.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "blog-outline-generator",
    "name": "Blog Outline Generator",
    "desc": "Turn a topic into a heading-by-heading blog outline \u2014 how-to, listicle, guide, comparison or mistakes \u2014 with words per section.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "landing-page-copy-generator",
    "name": "Landing Page Copy Generator",
    "desc": "Draft a full landing page from your facts: five hero headlines, subheadline, feature blocks, objection FAQ and closing section.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "press-release-generator",
    "name": "Press Release Generator",
    "desc": "Write a press release in the format journalists expect \u2014 headline, dateline lead, quote, boilerplate and media contact, PDF included.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "meta-description-generator",
    "name": "Meta Description Generator",
    "desc": "Draft meta descriptions from what the page offers, each measured against the 120\u2013155 characters Google usually shows and checked for your keyword.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "instagram-caption-generator",
    "name": "Instagram Caption Generator",
    "desc": "Five ready-to-post Instagram captions from what is in the photo \u2014 hook first, call to action, and a hashtag block built from your topics.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "facebook-ad-headline-generator",
    "name": "Facebook Ad Headline Generator",
    "desc": "Facebook ad headlines, primary text and a description line from your real offer and proof, each headline checked against the 40-character truncation point.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "content-planner",
    "name": "Content Planner",
    "desc": "Turn content pillars into a dated posting calendar with rotating formats and a brief for every post, downloadable as CSV for any scheduler.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "business-plan-generator",
    "name": "Business Plan Generator",
    "desc": "A lender-readable business plan from your own numbers \u2014 break-even customers, startup payback and a 12-month ramp that adds up.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "faq-generator",
    "name": "FAQ Generator",
    "desc": "Draft an FAQ page from your real price, trial, delivery, refund and support terms, with a question per feature and missing answers flagged.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "instagram-story-ideas",
    "name": "Instagram Story Ideas",
    "desc": "Plan a week or two of Instagram stories from your topics \u2014 poll, question, quiz and behind-the-scenes frames with on-screen text and shooting notes.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "linkedin-post-generator",
    "name": "LinkedIn Post Generator",
    "desc": "Three LinkedIn drafts from your own story and lesson \u2014 story-first, opinion-first and list-first, hooks measured against the see-more cutoff.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "tiktok-script-generator",
    "name": "TikTok Script Generator",
    "desc": "A timed TikTok script from your points \u2014 three-second hook, on-screen text per beat, proof, call to action and a caption with hashtags.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "youtube-script-generator",
    "name": "YouTube Script Generator",
    "desc": "A YouTube script plan with a promise-first hook, timed sections from your points, recap, end screen and paste-ready description chapters.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "podcast-script-generator",
    "name": "Podcast Script Generator",
    "desc": "A podcast episode script from your segments \u2014 cold open, intro, timed segments with questions, lightning round, outro and show notes.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "listicle-generator",
    "name": "Listicle Generator",
    "desc": "Turn your items into a numbered listicle with title options whose count matches the list, an intro from your angle and clean Markdown.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "text-summarizer",
    "name": "Text Summarizer",
    "desc": "Paste an article or report and keep only its key sentences \u2014 scored by the words your text repeats, in original order, nothing rewritten.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "explain-like-im-five",
    "name": "Explain Like I'm Five",
    "desc": "Turn complicated text into plain words \u2014 hard words swapped for simple ones, long sentences split, very long words flagged.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "tweet-generator",
    "name": "Tweet Generator",
    "desc": "Five X post drafts from your own points \u2014 opinion, list, question, lesson and short versions measured against 280 characters, plus a thread.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "story-generator",
    "name": "Story Generator",
    "desc": "A three-act fiction outline from your hero, setting, want, obstacle and twist \u2014 eight scenes with what each must do.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "essay-writer",
    "name": "Essay Writer",
    "desc": "An essay scaffold from your question, thesis and arguments \u2014 evidence per point, counterargument and conclusion, your parts marked.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "title-rewriter",
    "name": "Title Rewriter",
    "desc": "Ten rewrites of your title \u2014 how-to, number list, mistakes, question and checklist versions, measured for search length and keyword.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "ai-detector",
    "name": "AI Detector",
    "desc": "Check text for AI-like writing signals \u2014 even sentence lengths, stock formal phrases, missing contractions and repetition. Signals only, never proof.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "article-writer",
    "name": "Article Writer",
    "desc": "Turn your topic and points into a full article scaffold \u2014 opening hooks, a section per point with a word budget, and a closing call to action.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "paragraph-writer",
    "name": "Paragraph Writer",
    "desc": "Build one solid paragraph from your main point, supporting points and an example \u2014 standard, short and formal versions in your own words.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "post-ideas-generator",
    "name": "Post Ideas Generator",
    "desc": "Brainstorm post ideas from your content pillars \u2014 every pillar crossed with eight angles: mistake, checklist, myth, before/after, question, teardown, story, quick win.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "shorten-content",
    "name": "Shorten Content",
    "desc": "Make text shorter without losing the point \u2014 filler phrases cut first, then the lowest-value sentences dropped to reach your target length.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "youtube-summary-generator",
    "name": "YouTube Summary Generator",
    "desc": "Summarize a YouTube video from its transcript \u2014 the key point of each timestamped section, with the time it was said.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-to-xml",
    "name": "CSV to XML",
    "desc": "Convert CSV to XML in your browser \u2014 quoted cells, escaped characters and header names cleaned into valid XML tags.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "xml-to-csv",
    "name": "XML to CSV",
    "desc": "Convert XML to CSV in your browser \u2014 the repeating record element is found for you and attributes become @columns.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "paragraph-completer",
    "name": "Paragraph Completer",
    "desc": "Finish a paragraph you already started \u2014 direct, example-led and short completions built only from your points.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "tone-of-voice",
    "name": "Tone of Voice",
    "desc": "Measure a draft's tone \u2014 formal, friendly, hedging or neutral \u2014 then shift it towards the register you want.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "content-improver",
    "name": "Content Improver",
    "desc": "A clarity pass for your draft \u2014 filler shortened, weak words and repeats removed, long sentences split, every change listed.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "sentence-rewriter",
    "name": "Sentence Rewriter",
    "desc": "Rewrite one sentence four ways \u2014 concise, formal, friendly and plain words, each measured in words.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "loan-eligibility-calculator",
    "name": "Loan Eligibility Calculator",
    "desc": "Work back from your income, existing EMIs and the FOIR cap to the highest EMI and loan a lender is likely to allow.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "rd-calculator",
    "name": "RD Calculator",
    "desc": "Recurring deposit maturity value for a fixed monthly saving, with quarterly compounding, deposits and interest split out.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "rate-card-maker",
    "name": "Creator Rate Card Maker",
    "desc": "Make the rate card you send brands \u2014 followers, average views, engagement, deliverables and prices in one copyable block.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "instagram-line-breaks",
    "name": "Instagram Line Breaks",
    "desc": "Keep blank lines in Instagram captions so paragraphs don't collapse \u2014 invisible separators placed for you, ready to paste.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "hashtag-generator",
    "name": "Hashtag Generator",
    "desc": "Build a deduplicated hashtag set from your topics \u2014 exact tags plus community and tips variants, up to Instagram's 30.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "event-countdown",
    "name": "Event Countdown",
    "desc": "Count down live to a named date and time \u2014 days, hours, minutes and seconds, with a share line ready to paste.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "acronym-generator",
    "name": "Acronym Generator",
    "desc": "Turn a phrase or organisation name into its acronym, with small words like and, of and the dropped if you want.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "angle-converter",
    "name": "Angle Converter",
    "desc": "Convert angles between degrees, radians, gradians, turns, arcminutes and arcseconds in one table.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "cooking-converter",
    "name": "Cooking Converter",
    "desc": "Convert cups, tablespoons, teaspoons, millilitres and grams — grams worked out by ingredient density.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "circle-calculator",
    "name": "Circle Calculator",
    "desc": "Give radius, diameter, circumference or area and get the other three circle measurements worked out.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "cylinder-calculator",
    "name": "Cylinder Calculator",
    "desc": "Cylinder volume, base area, curved surface and total surface from radius and height, with litres for cm.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "triangle-calculator",
    "name": "Triangle Calculator",
    "desc": "Three side lengths in — area, perimeter, all three angles, height, inradius and circumradius out.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "pythagorean-calculator",
    "name": "Pythagorean Calculator",
    "desc": "Solve a right-angled triangle \u2014 hypotenuse from two legs, or the missing leg from a leg and the hypotenuse.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "slope-calculator",
    "name": "Slope Calculator",
    "desc": "Slope between two points with angle, percentage grade, distance, midpoint and the line equation y = mx + c.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "rectangle-calculator",
    "name": "Rectangle Calculator",
    "desc": "Rectangle area, perimeter, diagonal and aspect ratio from length and width.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "sphere-calculator",
    "name": "Sphere Calculator",
    "desc": "Give radius, diameter, circumference, surface or volume and get every other sphere measurement worked out.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "permutation-combination-calculator",
    "name": "Permutation & Combination Calculator",
    "desc": "Exact nPr and nCr answers, with and without repetition \u2014 committees, orders and lottery-style picks.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "prime-factorization",
    "name": "Prime Factorisation",
    "desc": "Break a whole number into prime factors, with divisor count, divisor sum and Euler's totient.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "heart-rate-zones",
    "name": "Heart Rate Zones Calculator",
    "desc": "Five training heart-rate zones by the Karvonen method from age and resting heart rate.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "waist-hip-ratio",
    "name": "Waist-Hip Ratio Calculator",
    "desc": "Waist-hip ratio with WHO risk bands, plus waist-to-height ratio.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "lean-body-mass",
    "name": "Lean Body Mass Calculator",
    "desc": "Lean body mass by the Boer, James and Hume formulas, with implied fat mass.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "calories-burned-calculator",
    "name": "Calories Burned Calculator",
    "desc": "Calories burned by activity, weight and minutes using standard MET values.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "distance-calculator",
    "name": "Distance Calculator",
    "desc": "Distance between two points in 2D or 3D, or between two latitude/longitude places.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "credit-card-payoff-calculator",
    "name": "Credit Card Payoff Calculator",
    "desc": "Months to clear a credit-card balance at a fixed payment, and the total interest it costs.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "ideal-weight-calculator",
    "name": "Ideal Weight Calculator",
    "desc": "Ideal weight from height by the Devine, Robinson, Miller and Hamwi formulas, with the healthy BMI range.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "time-card-calculator",
    "name": "Time Card Calculator",
    "desc": "Hours worked and pay from clock-in and clock-out times, with break, overtime and weekly totals.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "steps-to-distance",
    "name": "Steps to Distance Calculator",
    "desc": "Convert a step count into kilometres and miles using stride from height, with time and calories.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "protein-intake-calculator",
    "name": "Protein Intake Calculator",
    "desc": "Daily protein in grams from body weight and activity level, split per meal.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "crypto-profit-calculator",
    "name": "Crypto Profit Calculator",
    "desc": "Crypto trade profit or loss after exchange fees on both sides, with return and break-even price.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "auto-loan-calculator",
    "name": "Auto Loan Calculator",
    "desc": "Car loan EMI from price and down payment, with total interest and the true cost of the car.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "midpoint-calculator",
    "name": "Midpoint Calculator",
    "desc": "Midpoint between two points, with the distance between them and the quarter points along the line.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "leap-year-checker",
    "name": "Leap Year Checker",
    "desc": "Check whether a year is a leap year and why, with February days and a leap-year list for any range.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "lottery-number-generator",
    "name": "Lottery Number Generator",
    "desc": "Sorted lottery lines with no duplicate numbers, plus an optional bonus ball, for any draw format.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "playing-card-draw",
    "name": "Playing Card Draw",
    "desc": "Draw cards from a shuffled 52-card deck without replacement — up to the full deck.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-to-markdown",
    "name": "CSV to Markdown Table",
    "desc": "Turn CSV into a clean Markdown table for READMEs and docs, with quoted commas and pipes handled.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-transpose",
    "name": "CSV Transpose",
    "desc": "Swap rows and columns in a CSV table and download the transposed result.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-to-html",
    "name": "CSV to HTML Table",
    "desc": "Turn CSV into a semantic HTML table with thead, tbody and an optional caption, special characters escaped.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-to-yaml",
    "name": "CSV to YAML",
    "desc": "Turn CSV rows into a YAML list of records for config files, with numbers kept as numbers and tricky text quoted.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "canonical-url-generator",
    "name": "Canonical URL Generator",
    "desc": "Clean a URL into its canonical form \u2014 https, no tracking parameters, no fragment \u2014 with the canonical link tag ready to paste.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "bulk-password-generator",
    "name": "Bulk Password Generator",
    "desc": "Generate a whole batch of strong passwords at once with cryptographic randomness, any length and count.",
    "category": "Security & Privacy",
    "module": "zp-devrel"
  },
  {
    "slug": "color-mixer",
    "name": "Color Mixer",
    "desc": "Mix two colours in any ratio and get the in-between steps as a HEX ramp plus a CSS gradient.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "css-unit-converter",
    "name": "CSS Unit Converter",
    "desc": "Convert between CSS units \u2014 px, rem, em, pt, cm, vw, vh \u2014 with your own root font size and viewport.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "signature-maker",
    "name": "Signature Maker",
    "desc": "Draw your signature or type your name in a script style and download a transparent PNG for documents.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "random-date-generator",
    "name": "Random Date Generator",
    "desc": "Generate random dates inside any range, with weekday or weekend filters, for test data and draws.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "remove-null-json",
    "name": "Remove Null from JSON",
    "desc": "Strip null values from JSON at every depth, with optional empty string, array and object removal.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "json-to-query-string",
    "name": "JSON to Query String",
    "desc": "Turn a JSON object into a percent-encoded URL query string, with bracket keys for nested data.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "css-reset-generator",
    "name": "CSS Reset Generator",
    "desc": "Generate a modern, minimal or strict CSS reset to start a project from a clean slate.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "meta-viewport-generator",
    "name": "Meta Viewport Generator",
    "desc": "Build the viewport meta tag for correct mobile layout, plus a theme-color tag and zoom guidance.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "css-variables-generator",
    "name": "CSS Variables Generator",
    "desc": "Turn design tokens into CSS custom properties with a var() usage list — colours, spacing and radii in one paste.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "responsive-breakpoint-generator",
    "name": "Responsive Breakpoint Generator",
    "desc": "Generate Tailwind, Bootstrap, Material or custom media queries, mobile-first or desktop-first, in px or em.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "z-index-manager",
    "name": "Z-Index Manager",
    "desc": "List layers bottom to top and get a named z-index scale as CSS variables, with room between each layer.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "json-size-analyzer",
    "name": "JSON Size Analyzer",
    "desc": "See what JSON really weighs — bytes, minified size, depth, key counts and the heaviest top-level keys.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "special-character-picker",
    "name": "Special Character Picker",
    "desc": "Find dashes, arrows, maths, currency and marks your keyboard lacks — tap to copy, with code point and HTML entity.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "meeting-notes-formatter",
    "name": "Meeting Notes Formatter",
    "desc": "Turn rough jottings into clean Markdown minutes — agenda, decisions and action items with owners and due dates.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "flexbox-generator",
    "name": "Flexbox Generator",
    "desc": "Pick direction, wrapping, alignment and gap, watch the boxes move, then copy clean flexbox CSS.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "gradient-text-generator",
    "name": "Gradient Text Generator",
    "desc": "Clip a three-stop colour gradient inside headline text and copy the background-clip CSS.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "heading-analyzer",
    "name": "Heading Analyzer",
    "desc": "Check a page heading outline from HTML or Markdown — H1 count, skipped levels, empty and duplicate headings.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "password-policy-generator",
    "name": "Password Policy Generator",
    "desc": "Set length, classes, expiry, history and lockout; get a plain-language policy and validation regex with NIST guidance.",
    "category": "Security & Privacy",
    "module": "zp-devrel"
  },
  {
    "slug": "youtube-embed-code",
    "name": "YouTube Embed Code Generator",
    "desc": "Turn any YouTube link into responsive, privacy-enhanced, lazy-loaded embed code.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "username-generator",
    "name": "Username Generator",
    "desc": "Turn your name and a keyword into stable username ideas for GitHub, Instagram, X and more.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "domain-name-generator",
    "name": "Domain Name Generator",
    "desc": "Turn keywords into domain name combinations with prefixes, suffixes and your choice of extensions.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "line-endings",
    "name": "Line Endings Converter",
    "desc": "Detect CRLF, LF and CR line endings in text or a file and convert everything to one style.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "payment-reminder-generator",
    "name": "Payment Reminder Generator",
    "desc": "Write a polite, firm or final overdue-invoice reminder with the days overdue counted for you.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "quoted-printable",
    "name": "Quoted-Printable Encoder",
    "desc": "Encode text to quoted-printable (=XX) email format or decode it back, UTF-8 handled properly.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "share-links",
    "name": "Share Link Generator",
    "desc": "Build ready-to-post share links for X, Facebook, LinkedIn, WhatsApp, Telegram, Reddit and email.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "subtitle-stats",
    "name": "Subtitle Statistics",
    "desc": "Count SRT/VTT cues, words and reading speed, with cues over 20 characters per second flagged.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "subtitle-merger",
    "name": "Subtitle Merger",
    "desc": "Merge two SRT or VTT files into one, shifting the second part and renumbering every cue.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "subtitle-fps-converter",
    "name": "Subtitle FPS Converter",
    "desc": "Convert subtitle timing between frame rates (23.976, 24, 25, 29.97, 30) to fix growing drift.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "subtitle-cleaner",
    "name": "Subtitle Cleaner",
    "desc": "Strip SDH sound effects, speaker labels, tags and repeated lines from SRT or VTT subtitles.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "json-key-extractor",
    "name": "JSON Key Extractor",
    "desc": "List every key in a JSON payload with counts, value types and an example path for each.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-column-picker",
    "name": "CSV Column Picker",
    "desc": "Keep only the CSV columns you name, in your order, and download the trimmed file.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "cover-letter-generator",
    "name": "Cover Letter Generator",
    "desc": "Build a sendable cover letter from your role, company, skills and one real achievement.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "subtitle-splitter",
    "name": "Subtitle Splitter",
    "desc": "Split one SRT or VTT file into two at a chosen second, with part 2 optionally restarting at zero.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "subtitle-search-replace",
    "name": "Subtitle Search & Replace",
    "desc": "Find and replace a word across every subtitle cue at once, with case and whole-word options.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "srt-to-plain-text",
    "name": "SRT to Plain Text",
    "desc": "Turn SRT or VTT subtitles into a clean readable transcript, with optional [mm:ss] markers.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "srt-to-json",
    "name": "SRT to JSON",
    "desc": "Convert SRT or VTT cues to a JSON array with timestamps as text and as seconds.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "json-to-srt",
    "name": "JSON to SRT",
    "desc": "Convert a JSON cue list back into a standard SRT file, sorted and renumbered.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "subtitle-line-breaker",
    "name": "Subtitle Line Breaker",
    "desc": "Rewrap over-long subtitle lines to a readable width with balanced two-line splits.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-head-tail",
    "name": "CSV Head & Tail",
    "desc": "Keep the header plus the first rows, last rows, or both from a CSV and download that slice.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-rename-columns",
    "name": "CSV Rename Columns",
    "desc": "Rename CSV headers in bulk with old = new lines, without touching any data row.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "add-column-csv",
    "name": "Add Column to CSV",
    "desc": "Add a new column to every CSV row — a fixed value or a template from the row itself.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-trim-whitespace",
    "name": "CSV Trim Whitespace",
    "desc": "Strip stray spaces inside CSV cells so values match cleanly in pivots and joins.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-search-replace",
    "name": "CSV Search & Replace",
    "desc": "Find and replace a value across CSV cells, optionally limited to one named column.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "dedupe-paragraphs",
    "name": "Dedupe Paragraphs",
    "desc": "Remove repeated paragraphs from pasted text, keeping the first copy and the original order.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "remove-punctuation",
    "name": "Remove Punctuation",
    "desc": "Strip commas, quotes and brackets from text while leaving words and numbers.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "remove-numbers",
    "name": "Remove Numbers",
    "desc": "Delete digits or whole numbers from text, leaving the words readable.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "add-line-breaks",
    "name": "Add Line Breaks",
    "desc": "Put each sentence on its own line or wrap text at a set character width.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "merge-text-files",
    "name": "Merge Text Files",
    "desc": "Combine up to three text documents into one merged file with your separator.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "random-letter-generator",
    "name": "Random Letter Generator",
    "desc": "Draw seeded random letters — all, vowels or consonants — for games and tests.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "random-time-generator",
    "name": "Random Time Generator",
    "desc": "Generate seeded random times of day inside a window, 12-hour or 24-hour.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "fake-address-generator",
    "name": "Fake Address Generator",
    "desc": "Generate clearly fictional street addresses for forms, demos and test data.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "fake-company-generator",
    "name": "Fake Company Generator",
    "desc": "Generate fictional company names by industry for mockups and test data.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "fake-email-generator",
    "name": "Fake Email Generator",
    "desc": "Generate fake email addresses on reserved example domains for form testing.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "fake-phone-generator",
    "name": "Fake Phone Generator",
    "desc": "Generate fictional phone numbers in reserved 555 test ranges for demos.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "expand-text",
    "name": "Expand Text",
    "desc": "Expand contractions and abbreviations into full forms for formal writing.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "emoji-adder",
    "name": "Emoji Adder",
    "desc": "Add a fitting emoji to the end of each sentence for social posts.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "job-title-generator",
    "name": "Job Title Generator",
    "desc": "Generate plausible job titles by industry and seniority for org charts and test data.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "team-name-generator",
    "name": "Team Name Generator",
    "desc": "Find team names for leagues, quiz nights and hackathons by theme and style.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "project-name-generator",
    "name": "Project Name Generator",
    "desc": "Generate codenames, release names and repo slugs for projects.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "keyword-extractor",
    "name": "Keyword Extractor",
    "desc": "Pull likely keywords and two-word phrases out of a page of text, ranked by frequency.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "headline-generator",
    "name": "Headline Generator",
    "desc": "Generate headline variations for an article from a topic, audience and tone.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "social-bio-generator",
    "name": "Social Bio Generator",
    "desc": "Generate short social profile bios from your name, role and interests, with character counts.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "alt-text-generator",
    "name": "Alt Text Generator",
    "desc": "Draft alt text for an image from its subject, setting and action, with three options to pick from.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "blog-intro-generator",
    "name": "Blog Intro Generator",
    "desc": "Generate opening paragraphs for a blog post from its topic, audience and promise.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "conclusion-generator",
    "name": "Conclusion Generator",
    "desc": "Generate closing paragraphs that restate your main point and end with a call to action.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "resume-bullet-generator",
    "name": "Resume Bullet Generator",
    "desc": "Turn one achievement into strong resume bullets with action verbs and a measurable result.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "linkedin-headline-generator",
    "name": "LinkedIn Headline Generator",
    "desc": "Generate LinkedIn profile headlines from your role, specialty and who you help.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "writing-prompt-generator",
    "name": "Writing Prompt Generator",
    "desc": "Get story prompts by genre and theme — a character, a place and a twist to start from.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "mission-statement-generator",
    "name": "Mission Statement Generator",
    "desc": "Draft mission statements from who you serve, your purpose and your core value.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "elevator-pitch-generator",
    "name": "Elevator Pitch Generator",
    "desc": "Turn your product, audience, problem and proof into a 30-second pitch.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "product-description-generator",
    "name": "Product Description Generator",
    "desc": "Write product descriptions from the product, audience, best feature and material.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "email-subject-generator",
    "name": "Email Subject Generator",
    "desc": "Generate email subject lines with character counts from your topic and offer.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "call-to-action-generator",
    "name": "Call To Action Generator",
    "desc": "Write call-to-action copy for buttons, banners and links.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "ad-copy-generator",
    "name": "Ad Copy Generator",
    "desc": "Draft ad headlines with matching body copy from your product and offer.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "proposal-generator",
    "name": "Proposal Generator",
    "desc": "Draft a client proposal with overview, deliverables, timeline, fixed price and next step.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "reddit-title-generator",
    "name": "Reddit Title Generator",
    "desc": "Write Reddit post titles — story, question or discussion — with character counts.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "pinterest-description-generator",
    "name": "Pinterest Description Generator",
    "desc": "Write Pinterest pin descriptions with search keywords, counted against the 500-character limit.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "youtube-description-generator",
    "name": "YouTube Description Generator",
    "desc": "Build the full YouTube description box — hook, contents, chapter placeholders and links.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "seo-title-generator",
    "name": "SEO Title Generator",
    "desc": "Write keyword-first SEO titles with a brand suffix, measured against the 60 characters Google shows.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "email-rewriter",
    "name": "Email Rewriter",
    "desc": "Rewrite a whole email formal, friendly or concise — greeting, body and sign-off rebuilt.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "tiktok-caption-writer",
    "name": "TikTok Caption Writer",
    "desc": "Write TikTok captions with hooks and hashtags from what the video shows.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "youtube-tag-generator",
    "name": "YouTube Tag Generator",
    "desc": "Build a YouTube tag list from your topic and keywords, inside the 500-character limit.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "seo-title-checker",
    "name": "SEO Title Checker",
    "desc": "Check a title for length, pixel width, truncation risk and keyword position.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "seo-meta-checker",
    "name": "SEO Meta Checker",
    "desc": "Check a meta description for length, pixel width, keyword and call to action.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "invoice-total-calculator",
    "name": "Invoice Total Calculator",
    "desc": "Total invoice line items with discount, tax and a flat fee.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "random-decimal-generator",
    "name": "Random Decimal Generator",
    "desc": "Generate seeded random decimals in a chosen range at a chosen precision.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "css-filter-generator",
    "name": "CSS Filter Generator",
    "desc": "Build a CSS filter chain — blur, brightness, contrast, hue, sepia — with live preview.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "base32-decoder",
    "name": "Base32 Decoder",
    "desc": "Decode Base32 (RFC 4648) back to plain text, padding optional.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "html-entity-encoder",
    "name": "HTML Entity Encoder",
    "desc": "Encode text as HTML entities, with decimal or hex for non-ASCII characters.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "sort-words",
    "name": "Sort Words",
    "desc": "Sort the words in a text A to Z, Z to A or shortest first, duplicates optional.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "random-emoji-generator",
    "name": "Random Emoji Generator",
    "desc": "Generate a seeded random emoji set by category — faces, food, nature, objects.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "online-notepad",
    "name": "Online Notepad",
    "desc": "An autosaved notepad in your browser with word counts and .txt download.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "reverse-words",
    "name": "Reverse Words",
    "desc": "Reverse the order of the words in a text, line by line or across the whole text.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "random-yes-no",
    "name": "Random Yes or No",
    "desc": "Ask a yes-or-no question and flip for it, once or best-of several flips.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "youtube-timestamp-link",
    "name": "YouTube Timestamp Link",
    "desc": "Make a YouTube link that starts at an exact time, with watch and embed versions.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "split-text",
    "name": "Split Text",
    "desc": "Split a long text into numbered parts by words, characters or lines.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "text-randomizer",
    "name": "Text Randomizer",
    "desc": "Shuffle a text word by word or character by character, seeded and repeatable.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "faq-schema-generator",
    "name": "FAQ Schema Generator",
    "desc": "Turn question-and-answer pairs into FAQPage JSON-LD for search engines.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
      "slug": "workdays-calculator",
      "name": "Workdays Calculator",
      "desc": "Count weekdays between two dates and add workdays to a date, weekends skipped.",
      "category": "Calculators & Time",
      "module": "zp-devrel"
  },
  {
      "slug": "finish-time-calculator",
      "name": "Finish Time Calculator",
      "desc": "Start time plus work and break time gives your finish clock time.",
      "category": "Calculators & Time",
      "module": "zp-devrel"
  },
  {
      "slug": "box-shadow-generator",
      "name": "Box Shadow Generator",
      "desc": "Build a CSS box-shadow with live preview \u2014 offset, blur, spread, colour and inset.",
      "category": "CSS & Color Design",
      "module": "zp-devrel"
  },
  {
      "slug": "cmyk-converter",
      "name": "CMYK Converter",
      "desc": "Convert print CMYK to RGB and hex, or hex back to CMYK percentages.",
      "category": "CSS & Color Design",
      "module": "zp-devrel"
  },
  {
      "slug": "json-to-javascript",
      "name": "JSON to JavaScript",
      "desc": "Turn JSON into a runnable JavaScript object literal ready to paste.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "screen-ruler",
      "name": "Screen Ruler",
      "desc": "A calibratable centimetre ruler on your screen for measuring small objects.",
      "category": "Calculators & Time",
      "module": "zp-devrel"
  },
  {
      "slug": "gzip-compress",
      "name": "Gzip Compress",
      "desc": "Compress text or a file into a standard .gz gzip archive on your device.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "gzip-decompress",
      "name": "Gzip Decompress",
      "desc": "Open a .gz gzip archive from a file or base64 and recover the original.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "create-tar",
      "name": "Create TAR",
      "desc": "Pack text entries and files into a standard ustar .tar archive.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "extract-tar",
      "name": "Extract TAR",
      "desc": "List and extract a .tar or .tar.gz archive, one download per file.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "file-splitter",
      "name": "File Splitter",
      "desc": "Split a file into numbered .part001 pieces of a size you choose.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "file-joiner",
      "name": "File Joiner",
      "desc": "Join numbered .part001 pieces back into the original file.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "tar-to-zip",
      "name": "TAR to ZIP",
      "desc": "Convert a .tar or .tar.gz archive into a standard .zip on your device.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "zip-to-tar",
      "name": "ZIP to TAR",
      "desc": "Convert a .zip archive into a standard ustar .tar on your device.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "csv-to-xlsx",
      "name": "CSV to XLSX",
      "desc": "Turn CSV data into a real Excel .xlsx workbook, numbers kept as numbers.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "xlsx-to-json",
      "name": "XLSX to JSON",
      "desc": "Convert an Excel .xlsx sheet into JSON objects using the header row as keys.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "file-info",
      "name": "File Info",
      "desc": "Inspect any file: real type from its signature, size, SHA-256 and a preview.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "quote-estimate-generator",
      "name": "Quote / Estimate Generator",
      "desc": "Build a quotation with line items, discount, tax and validity, totals live.",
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
    "desc": "Combine multiple PDFs into one file with drag-to-reorder.",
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
    "desc": "Shrink PDF size up to 80% offline with quality & target-KB solver.",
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
    "desc": "Split into individual pages or custom ranges like 1-3, 5, 7-10.",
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
    "desc": "Split a large PDF into measured parts at or below your exact KB byte cap (pages individually larger than the cap are kept as standalone parts).",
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
    "desc": "Auto-fit your PDF under 50 KB for portals and forms.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 50
    }
  },
  {
    "slug": "compress-pdf-to-100kb",
    "name": "Compress PDF to 100KB",
    "desc": "Auto-fit your PDF under 100 KB locally.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 100
    }
  },
  {
    "slug": "compress-pdf-to-200kb",
    "name": "Compress PDF to 200KB",
    "desc": "Auto-fit your PDF under 200 KB for exam & job portals.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 200
    }
  },
  {
    "slug": "compress-pdf-to-300kb",
    "name": "Compress PDF to 300KB",
    "desc": "Auto-fit your PDF under 300 KB for admission portals.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 300
    }
  },
  {
    "slug": "compress-pdf-to-500kb",
    "name": "Compress PDF to 500KB",
    "desc": "Auto-fit your PDF under 500 KB while keeping quality high.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 500
    }
  },
  {
    "slug": "compress-pdf-to-1mb",
    "name": "Compress PDF to 1MB",
    "desc": "Auto-fit your PDF under 1 MB for email attachments.",
    "category": "Essential PDF",
    "module": "essential",
    "preset": {
      "targetKB": 1024
    }
  },
  {
    "slug": "compress-pdf-to-2mb",
    "name": "Compress PDF to 2MB",
    "desc": "Auto-fit your PDF or CV under 2 MB locally.",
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
    "desc": "Auto-detect Aadhaar, PAN, cards, emails & phones and permanently redact.",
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
    "desc": "Search PDF text locally, or use a configured AI provider that receives extracted text and your question.",
    "category": "AI & Smart",
    "module": "ai",
    "badge": "BYOK"
  },
  {
    "slug": "summarize-pdf",
    "name": "Summarize PDF",
    "desc": "Summarize PDF text locally, or use a configured AI provider that receives extracted text.",
    "category": "AI & Smart",
    "module": "ai"
  },
  {
    "slug": "ocr-pdf",
    "name": "OCR PDF",
    "desc": "Extract searchable text from scanned PDFs locally right inside your browser.",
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
    "desc": "Convert PDF pages into an editable .docx file locally.",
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
    "desc": "Extract tables and text rows into an editable .xlsx workbook.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-csv",
    "name": "PDF to CSV",
    "desc": "Extract tabular PDF rows into formula-safe CSV.",
    "category": "Convert from PDF",
    "module": "from-pdf"
  },
  {
    "slug": "pdf-to-pptx",
    "name": "PDF to PowerPoint",
    "desc": "Convert every PDF page into a PowerPoint .pptx slide.",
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
    "desc": "Extract PDF text and read an excerpt aloud with a browser-reported local voice.",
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
    "desc": "100% browser-based Add Caption — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "add-days",
    "name": "Add Days",
    "desc": "Instant offline Add Days calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "add-text-to-image",
    "name": "Add Text To Image",
    "desc": "100% browser-based Add Text To Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "age-calculator",
    "name": "Age Calculator",
    "desc": "Instant offline Age Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "amount-in-words",
    "name": "Amount In Words",
    "desc": "Instant offline Amount In Words calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "app-icon-generator",
    "name": "App Icon Generator",
    "desc": "100% browser-based App Icon Generator — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "area-converter",
    "name": "Area Converter",
    "desc": "Instant offline Area Converter calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "ascii-converter",
    "name": "ASCII Converter",
    "desc": "Fast local ASCII Converter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ascii-table",
    "name": "ASCII Table",
    "desc": "Fast local ASCII Table developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "aspect-ratio",
    "name": "Aspect Ratio",
    "desc": "Interactive Aspect Ratio generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "audio-converter",
    "name": "Audio Converter",
    "desc": "Zero-upload browser Audio Converter running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-fade",
    "name": "Audio Fade",
    "desc": "Zero-upload browser Audio Fade running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-inspector",
    "name": "Audio Inspector",
    "desc": "Zero-upload browser Audio Inspector running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-joiner",
    "name": "Audio Joiner",
    "desc": "Zero-upload browser Audio Joiner running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-pitch",
    "name": "Audio Pitch",
    "desc": "Zero-upload browser Audio Pitch running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-spectrogram",
    "name": "Audio Spectrogram",
    "desc": "Zero-upload browser Audio Spectrogram running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-speed",
    "name": "Audio Speed",
    "desc": "Zero-upload browser Audio Speed running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-tempo",
    "name": "Audio Tempo",
    "desc": "Zero-upload browser Audio Tempo running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-trimmer",
    "name": "Audio Trimmer",
    "desc": "Zero-upload browser Audio Trimmer running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-volume",
    "name": "Audio Volume",
    "desc": "Zero-upload browser Audio Volume running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "audio-waveform",
    "name": "Audio Waveform",
    "desc": "Zero-upload browser Audio Waveform running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "average-calculator",
    "name": "Average Calculator",
    "desc": "Instant offline Average Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "avif-to-jpg",
    "name": "AVIF To JPG",
    "desc": "100% browser-based AVIF To JPG — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "avif-to-png",
    "name": "AVIF To PNG",
    "desc": "100% browser-based AVIF To PNG — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "axios-generator",
    "name": "Axios Generator",
    "desc": "Fast local Axios Generator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "background-generator",
    "name": "Background Generator",
    "desc": "100% browser-based Background Generator — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "barcode-generator",
    "name": "Barcode Generator",
    "desc": "100% browser-based Barcode Generator — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "base32-encoder",
    "name": "Base32 Encoder",
    "desc": "Fast local Base32 Encoder developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "base64",
    "name": "Base64",
    "desc": "Fast local Base64 developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "base64-decode",
    "name": "Base64 Decode",
    "desc": "Fast local Base64 Decode developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "batch-compress",
    "name": "Batch Compress",
    "desc": "100% browser-based Batch Compress — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "batch-convert",
    "name": "Batch Convert",
    "desc": "100% browser-based Batch Convert — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "batch-crop",
    "name": "Batch Crop",
    "desc": "100% browser-based Batch Crop — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "batch-images",
    "name": "Batch Images",
    "desc": "100% browser-based Batch Images — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "batch-rename",
    "name": "Batch Rename",
    "desc": "Fast local Batch Rename developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "batch-resize",
    "name": "Batch Resize",
    "desc": "100% browser-based Batch Resize — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "batch-rotate",
    "name": "Batch Rotate",
    "desc": "100% browser-based Batch Rotate — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "binary-converter",
    "name": "Binary Converter",
    "desc": "Fast local Binary Converter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "binaural-beats",
    "name": "Binaural Beats",
    "desc": "Zero-upload browser Binaural Beats running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "blur-image",
    "name": "Blur Image",
    "desc": "100% browser-based Blur Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "bmi-calculator",
    "name": "BMI Calculator",
    "desc": "Instant offline BMI Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "bmp-to-png",
    "name": "BMP To PNG",
    "desc": "100% browser-based BMP To PNG — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "bold-text-generator",
    "name": "Bold Text Generator",
    "desc": "Instant client-side Bold Text Generator utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "border-radius",
    "name": "Border Radius",
    "desc": "Interactive Border Radius generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "break-even-calculator",
    "name": "Break Even Calculator",
    "desc": "Instant offline Break Even Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "browser-info",
    "name": "Browser Info",
    "desc": "Fast local Browser Info developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "browser-mockup",
    "name": "Browser Mockup",
    "desc": "100% browser-based Browser Mockup — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "bubble-text",
    "name": "Bubble Text",
    "desc": "Instant client-side Bubble Text utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "bytes-converter",
    "name": "Bytes Converter",
    "desc": "Instant offline Bytes Converter calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "cagr-calculator",
    "name": "CAGR Calculator",
    "desc": "Instant offline CAGR Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "calorie-calculator",
    "name": "Calorie Calculator",
    "desc": "Instant offline Calorie Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "camel-case",
    "name": "Camel Case",
    "desc": "Instant client-side Camel Case utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "caption-formatter",
    "name": "Caption Formatter",
    "desc": "Instant client-side Caption Formatter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "case-converter",
    "name": "Case Converter",
    "desc": "Instant client-side Case Converter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "character-counter",
    "name": "Character Counter",
    "desc": "Instant client-side Character Counter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "chmod-calculator",
    "name": "Chmod Calculator",
    "desc": "Fast local Chmod Calculator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "cidr-splitter",
    "name": "CIDR Splitter",
    "desc": "Fast local CIDR Splitter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "circle-crop",
    "name": "Circle Crop",
    "desc": "100% browser-based Circle Crop — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "clamp-generator",
    "name": "Clamp Generator",
    "desc": "Interactive Clamp Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "code-point-converter",
    "name": "Code Point Converter",
    "desc": "Fast local Code Point Converter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "code-to-image",
    "name": "Code To Image",
    "desc": "100% browser-based Code To Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "color-blindness-simulator",
    "name": "Color Blindness Simulator",
    "desc": "Interactive Color Blindness Simulator generator with live preview and instant copy.",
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
    "desc": "Interactive Color Tools generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "colorize-image",
    "name": "Colorize Image",
    "desc": "100% browser-based Colorize Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "commission-calculator",
    "name": "Commission Calculator",
    "desc": "Instant offline Commission Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "compound-interest",
    "name": "Compound Interest",
    "desc": "Instant offline Compound Interest calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "constant-case",
    "name": "Constant Case",
    "desc": "Instant client-side Constant Case utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "contact-sheet",
    "name": "Contact Sheet",
    "desc": "100% browser-based Contact Sheet — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "contrast-checker",
    "name": "Contrast Checker",
    "desc": "Interactive Contrast Checker generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "conventional-commit",
    "name": "Conventional Commit",
    "desc": "Fast local Conventional Commit developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "conversion-rate",
    "name": "Conversion Rate",
    "desc": "Instant offline Conversion Rate calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "countdown-timer",
    "name": "Countdown Timer",
    "desc": "Instant offline Countdown Timer calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "cpc-calculator",
    "name": "CPC Calculator",
    "desc": "Instant offline CPC Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "cpm-calculator",
    "name": "CPM Calculator",
    "desc": "Instant offline CPM Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "cron-helper",
    "name": "Cron Helper",
    "desc": "Fast local Cron Helper developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "css-blob-generator",
    "name": "CSS Blob Generator",
    "desc": "Interactive CSS Blob Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-button-generator",
    "name": "CSS Button Generator",
    "desc": "Interactive CSS Button Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-formatter",
    "name": "CSS Formatter",
    "desc": "Interactive CSS Formatter generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-minifier",
    "name": "CSS Minifier",
    "desc": "Interactive CSS Minifier generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-noise-generator",
    "name": "CSS Noise Generator",
    "desc": "Interactive CSS Noise Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-pattern-generator",
    "name": "CSS Pattern Generator",
    "desc": "Interactive CSS Pattern Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-playground",
    "name": "CSS Playground",
    "desc": "Interactive CSS Playground generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "css-shadow",
    "name": "CSS Shadow",
    "desc": "Interactive CSS Shadow generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "csv-analyzer",
    "name": "CSV Analyzer",
    "desc": "Fast local CSV Analyzer developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-chart",
    "name": "CSV Chart",
    "desc": "Fast local CSV Chart developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-cleaner",
    "name": "CSV Cleaner",
    "desc": "Fast local CSV Cleaner developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-delimiter-converter",
    "name": "CSV Delimiter Converter",
    "desc": "Fast local CSV Delimiter Converter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-duplicates",
    "name": "CSV Duplicates",
    "desc": "Fast local CSV Duplicates developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-formatter",
    "name": "CSV Formatter",
    "desc": "Fast local CSV Formatter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-merge-columns",
    "name": "CSV Merge Columns",
    "desc": "Fast local CSV Merge Columns developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-missing",
    "name": "CSV Missing",
    "desc": "Fast local CSV Missing developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-sort-filter",
    "name": "CSV Sort Filter",
    "desc": "Fast local CSV Sort Filter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-split-column",
    "name": "CSV Split Column",
    "desc": "Fast local CSV Split Column developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-studio",
    "name": "CSV Studio",
    "desc": "Fast local CSV Studio developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-to-json",
    "name": "CSV To JSON",
    "desc": "Fast local CSV To JSON developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-to-sql",
    "name": "CSV To SQL",
    "desc": "Fast local CSV To SQL developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-to-tsv",
    "name": "CSV To TSV",
    "desc": "Fast local CSV To TSV developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "csv-validator",
    "name": "CSV Validator",
    "desc": "Fast local CSV Validator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ctr-calculator",
    "name": "CTR Calculator",
    "desc": "Instant offline CTR Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "curl-converter",
    "name": "Curl Converter",
    "desc": "Fast local Curl Converter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "curl-generator",
    "name": "Curl Generator",
    "desc": "Fast local Curl Generator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "cursive-text-generator",
    "name": "Cursive Text Generator",
    "desc": "Instant client-side Cursive Text Generator utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "date-difference",
    "name": "Date Difference",
    "desc": "Instant offline Date Difference calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "decrypt-file",
    "name": "Decrypt File",
    "desc": "Cryptographic browser-only Decrypt File privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "decrypt-text",
    "name": "Decrypt Text",
    "desc": "Cryptographic browser-only Decrypt Text privately on your device.",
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
    "desc": "Fast local Diff Checker developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "discount-calculator",
    "name": "Discount Calculator",
    "desc": "Instant offline Discount Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "dot-case",
    "name": "Dot Case",
    "desc": "Instant client-side Dot Case utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "dpi-calculator",
    "name": "DPI Calculator",
    "desc": "Interactive DPI Calculator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "dtmf-generator",
    "name": "DTMF Generator",
    "desc": "Zero-upload browser DTMF Generator running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "duotone-generator",
    "name": "Duotone Generator",
    "desc": "100% browser-based Duotone Generator — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "duplicate-files",
    "name": "Duplicate Files",
    "desc": "Fast local Duplicate Files developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "duplicate-word-finder",
    "name": "Duplicate Word Finder",
    "desc": "Instant client-side Duplicate Word Finder utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "duration-calculator",
    "name": "Duration Calculator",
    "desc": "Instant offline Duration Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "ean-barcode",
    "name": "EAN Barcode",
    "desc": "100% browser-based EAN Barcode — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "edge-detection",
    "name": "Edge Detection",
    "desc": "100% browser-based Edge Detection — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "electricity-cost-calculator",
    "name": "Electricity Cost Calculator",
    "desc": "Instant offline Electricity Cost Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "emboss-image",
    "name": "Emboss Image",
    "desc": "100% browser-based Emboss Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "emi-calculator",
    "name": "EMI Calculator",
    "desc": "Instant offline EMI Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "encrypt-file",
    "name": "Encrypt File",
    "desc": "Cryptographic browser-only Encrypt File privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "encrypt-text",
    "name": "Encrypt Text",
    "desc": "Cryptographic browser-only Encrypt Text privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "exponent-calculator",
    "name": "Exponent Calculator",
    "desc": "Instant offline Exponent Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "extract-audio",
    "name": "Extract Audio",
    "desc": "Zero-upload browser Extract Audio running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "extract-emails",
    "name": "Extract Emails",
    "desc": "Instant client-side Extract Emails utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "extract-hashtags",
    "name": "Extract Hashtags",
    "desc": "Instant client-side Extract Hashtags utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "extract-mentions",
    "name": "Extract Mentions",
    "desc": "Instant client-side Extract Mentions utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "extract-numbers",
    "name": "Extract Numbers",
    "desc": "Instant client-side Extract Numbers utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "extract-phone-numbers",
    "name": "Extract Phone Numbers",
    "desc": "Instant client-side Extract Phone Numbers utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "extract-urls",
    "name": "Extract Urls",
    "desc": "Instant client-side Extract Urls utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "factorial-calculator",
    "name": "Factorial Calculator",
    "desc": "Instant offline Factorial Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "fancy-text-generator",
    "name": "Fancy Text Generator",
    "desc": "Instant client-side Fancy Text Generator utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "fancy-to-plain-text",
    "name": "Fancy To Plain Text",
    "desc": "Instant client-side Fancy To Plain Text utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "favicon-generator",
    "name": "Favicon Generator",
    "desc": "100% browser-based Favicon Generator — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "fetch-generator",
    "name": "Fetch Generator",
    "desc": "Fast local Fetch Generator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "file-compare",
    "name": "File Compare",
    "desc": "Fast local File Compare developer & data tool.",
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
    "desc": "Fast local File Inspector developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "file-size-analyzer",
    "name": "File Size Analyzer",
    "desc": "Fast local File Size Analyzer developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "file-type-detector",
    "name": "File Type Detector",
    "desc": "Fast local File Type Detector developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "film-grain",
    "name": "Film Grain",
    "desc": "100% browser-based Film Grain — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "find-replace",
    "name": "Find Replace",
    "desc": "Instant client-side Find Replace utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "folder-inspector",
    "name": "Folder Inspector",
    "desc": "Fast local Folder Inspector developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "font-inspector",
    "name": "Font Inspector",
    "desc": "Interactive Font Inspector generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "font-pairing",
    "name": "Font Pairing",
    "desc": "Interactive Font Pairing generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "fraction-calculator",
    "name": "Fraction Calculator",
    "desc": "Instant offline Fraction Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "freelance-rate-calculator",
    "name": "Freelance Rate Calculator",
    "desc": "Instant offline Freelance Rate Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "frequency-sweep",
    "name": "Frequency Sweep",
    "desc": "Zero-upload browser Frequency Sweep running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "fuel-cost-calculator",
    "name": "Fuel Cost Calculator",
    "desc": "Instant offline Fuel Cost Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "gamma-correction",
    "name": "Gamma Correction",
    "desc": "100% browser-based Gamma Correction — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "gcd-lcm",
    "name": "GCD LCM",
    "desc": "Instant offline GCD LCM calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "gif-frames",
    "name": "GIF Frames",
    "desc": "100% browser-based GIF Frames — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "gif-maker",
    "name": "GIF Maker",
    "desc": "100% browser-based GIF Maker — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "gif-to-png",
    "name": "GIF To PNG",
    "desc": "100% browser-based GIF To PNG — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "git-branch-name",
    "name": "Git Branch Name",
    "desc": "Fast local Git Branch Name developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "git-commands",
    "name": "Git Commands",
    "desc": "Fast local Git Commands developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "github-url-parser",
    "name": "Github URL Parser",
    "desc": "Fast local Github URL Parser developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "gitignore-generator",
    "name": "Gitignore Generator",
    "desc": "Fast local Gitignore Generator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "glassmorphism-generator",
    "name": "Glassmorphism Generator",
    "desc": "Interactive Glassmorphism Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "golden-ratio",
    "name": "Golden Ratio",
    "desc": "Instant offline Golden Ratio calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "gradient-generator",
    "name": "Gradient Generator",
    "desc": "Interactive Gradient Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "grayscale-image",
    "name": "Grayscale Image",
    "desc": "100% browser-based Grayscale Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "green-screen-remover",
    "name": "Green Screen Remover",
    "desc": "100% browser-based Green Screen Remover — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "grid-calculator",
    "name": "Grid Calculator",
    "desc": "Interactive Grid Calculator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "halftone-generator",
    "name": "Halftone Generator",
    "desc": "100% browser-based Halftone Generator — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "hash-generator",
    "name": "Hash Generator",
    "desc": "Cryptographic browser-only Hash Generator privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "hashtag-formatter",
    "name": "Hashtag Formatter",
    "desc": "Instant client-side Hashtag Formatter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "hex-decoder",
    "name": "Hex Decoder",
    "desc": "Fast local Hex Decoder developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "hex-encoder",
    "name": "Hex Encoder",
    "desc": "Fast local Hex Encoder developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "hex-viewer",
    "name": "Hex Viewer",
    "desc": "Fast local Hex Viewer developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-decode",
    "name": "HTML Decode",
    "desc": "Fast local HTML Decode developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-entities",
    "name": "HTML Entities",
    "desc": "Fast local HTML Entities developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-formatter",
    "name": "HTML Formatter",
    "desc": "Fast local HTML Formatter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-minifier",
    "name": "HTML Minifier",
    "desc": "Fast local HTML Minifier developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-playground",
    "name": "HTML Playground",
    "desc": "Fast local HTML Playground developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "html-to-markdown",
    "name": "HTML To Markdown",
    "desc": "Instant client-side HTML To Markdown utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "http-client",
    "name": "HTTP Client",
    "desc": "Fast local HTTP Client developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "http-headers-reference",
    "name": "HTTP Headers Reference",
    "desc": "Fast local HTTP Headers Reference developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "http-status",
    "name": "HTTP Status",
    "desc": "Fast local HTTP Status developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "httpie-generator",
    "name": "Httpie Generator",
    "desc": "Fast local Httpie Generator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "hue-shift",
    "name": "Hue Shift",
    "desc": "100% browser-based Hue Shift — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-border",
    "name": "Image Border",
    "desc": "100% browser-based Image Border — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-color-blindness",
    "name": "Image Color Blindness",
    "desc": "100% browser-based Image Color Blindness — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-combine",
    "name": "Image Combine",
    "desc": "100% browser-based Image Combine — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-compare",
    "name": "Image Compare",
    "desc": "100% browser-based Image Compare — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-compress",
    "name": "Image Compress",
    "desc": "100% browser-based Image Compress — instant local processing, zero upload.",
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
    "desc": "100% browser-based Image Convert — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-crop",
    "name": "Image Crop",
    "desc": "100% browser-based Image Crop — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-dimensions",
    "name": "Image Dimensions",
    "desc": "100% browser-based Image Dimensions — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-effects",
    "name": "Image Effects",
    "desc": "100% browser-based Image Effects — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-flip",
    "name": "Image Flip",
    "desc": "100% browser-based Image Flip — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-optimizer",
    "name": "Image Optimizer",
    "desc": "100% browser-based Image Optimizer — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-palette",
    "name": "Image Palette",
    "desc": "100% browser-based Image Palette — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-pixelate",
    "name": "Image Pixelate",
    "desc": "100% browser-based Image Pixelate — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-redact",
    "name": "Image Redact",
    "desc": "100% browser-based Image Redact — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-resize",
    "name": "Image Resize",
    "desc": "100% browser-based Image Resize — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-rotate",
    "name": "Image Rotate",
    "desc": "100% browser-based Image Rotate — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-split",
    "name": "Image Split",
    "desc": "100% browser-based Image Split — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-to-ascii",
    "name": "Image To ASCII",
    "desc": "100% browser-based Image To ASCII — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-to-base64",
    "name": "Image To Base64",
    "desc": "100% browser-based Image To Base64 — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-to-ico",
    "name": "Image To ICO",
    "desc": "100% browser-based Image To ICO — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-transform",
    "name": "Image Transform",
    "desc": "100% browser-based Image Transform — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-viewer",
    "name": "Image Viewer",
    "desc": "100% browser-based Image Viewer — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "image-watermark",
    "name": "Image Watermark",
    "desc": "100% browser-based Image Watermark — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "inflation-calculator",
    "name": "Inflation Calculator",
    "desc": "Instant offline Inflation Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "instagram-post-image",
    "name": "Instagram Post Image",
    "desc": "100% browser-based Instagram Post Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "instagram-story-image",
    "name": "Instagram Story Image",
    "desc": "100% browser-based Instagram Story Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "invert-image",
    "name": "Invert Image",
    "desc": "100% browser-based Invert Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "ip-converter",
    "name": "IP Converter",
    "desc": "Fast local IP Converter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ip-range-to-cidr",
    "name": "IP Range To CIDR",
    "desc": "Fast local IP Range To CIDR developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ipv6-calculator",
    "name": "IPV6 Calculator",
    "desc": "Fast local IPV6 Calculator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "iso-8601-formatter",
    "name": "ISO 8601 Formatter",
    "desc": "Instant offline ISO 8601 Formatter calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "italic-text-generator",
    "name": "Italic Text Generator",
    "desc": "Instant client-side Italic Text Generator utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "javascript-playground",
    "name": "Javascript Playground",
    "desc": "Fast local Javascript Playground developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "jpg-to-png",
    "name": "JPG To PNG",
    "desc": "100% browser-based JPG To PNG — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "jpg-to-webp",
    "name": "JPG To WEBP",
    "desc": "100% browser-based JPG To WEBP — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "json-diff",
    "name": "JSON Diff",
    "desc": "Fast local JSON Diff developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-escape",
    "name": "JSON Escape",
    "desc": "Fast local JSON Escape developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-flatten",
    "name": "JSON Flatten",
    "desc": "Fast local JSON Flatten developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-formatter",
    "name": "JSON Formatter",
    "desc": "Fast local JSON Formatter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-minifier",
    "name": "JSON Minifier",
    "desc": "Fast local JSON Minifier developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-path",
    "name": "JSON Path",
    "desc": "Fast local JSON Path developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-schema",
    "name": "JSON Schema",
    "desc": "Fast local JSON Schema developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-sort-keys",
    "name": "JSON Sort Keys",
    "desc": "Fast local JSON Sort Keys developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-studio",
    "name": "JSON Studio",
    "desc": "Fast local JSON Studio developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-to-csv",
    "name": "JSON To CSV",
    "desc": "Fast local JSON To CSV developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-to-sql",
    "name": "JSON To SQL",
    "desc": "Fast local JSON To SQL developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-to-typescript",
    "name": "JSON To Typescript",
    "desc": "Fast local JSON To Typescript developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-unescape",
    "name": "JSON Unescape",
    "desc": "Fast local JSON Unescape developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-unflatten",
    "name": "JSON Unflatten",
    "desc": "Fast local JSON Unflatten developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-validator",
    "name": "JSON Validator",
    "desc": "Fast local JSON Validator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "json-viewer",
    "name": "JSON Viewer",
    "desc": "Fast local JSON Viewer developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "jwt-decoder",
    "name": "JWT Decoder",
    "desc": "Cryptographic browser-only JWT Decoder privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "jwt-generator",
    "name": "JWT Generator",
    "desc": "Cryptographic browser-only JWT Generator privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "jwt-inspect",
    "name": "JWT Inspect",
    "desc": "Cryptographic browser-only JWT Inspect privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "kebab-case",
    "name": "Kebab Case",
    "desc": "Instant client-side Kebab Case utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "key-pair-generator",
    "name": "Key Pair Generator",
    "desc": "Cryptographic browser-only Key Pair Generator privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "keyboard-tester",
    "name": "Keyboard Tester",
    "desc": "Fast local Keyboard Tester developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "laptop-mockup",
    "name": "Laptop Mockup",
    "desc": "100% browser-based Laptop Mockup — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "length-converter",
    "name": "Length Converter",
    "desc": "Instant offline Length Converter calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "line-break-formatter",
    "name": "Line Break Formatter",
    "desc": "Instant client-side Line Break Formatter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "line-counter",
    "name": "Line Counter",
    "desc": "Instant client-side Line Counter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "line-numbers",
    "name": "Line Numbers",
    "desc": "Instant client-side Line Numbers utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "linkedin-banner-image",
    "name": "Linkedin Banner Image",
    "desc": "100% browser-based Linkedin Banner Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "linkedin-post-image",
    "name": "Linkedin Post Image",
    "desc": "100% browser-based Linkedin Post Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "loan-calculator",
    "name": "Loan Calculator",
    "desc": "Instant offline Loan Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "logarithm-calculator",
    "name": "Logarithm Calculator",
    "desc": "Instant offline Logarithm Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "lorem-ipsum",
    "name": "Lorem Ipsum",
    "desc": "Instant client-side Lorem Ipsum utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "lowercase",
    "name": "Lowercase",
    "desc": "Instant client-side Lowercase utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "macos-window-frame",
    "name": "MACOS Window Frame",
    "desc": "100% browser-based MACOS Window Frame — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "markdown-diff",
    "name": "Markdown Diff",
    "desc": "Instant client-side Markdown Diff utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-editor",
    "name": "Markdown Editor",
    "desc": "Instant client-side Markdown Editor utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-formatter",
    "name": "Markdown Formatter",
    "desc": "Instant client-side Markdown Formatter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-link-extractor",
    "name": "Markdown Link Extractor",
    "desc": "Instant client-side Markdown Link Extractor utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-preview",
    "name": "Markdown Preview",
    "desc": "Instant client-side Markdown Preview utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-to-html",
    "name": "Markdown To HTML",
    "desc": "Instant client-side Markdown To HTML utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markdown-toc",
    "name": "Markdown Toc",
    "desc": "Instant client-side Markdown Toc utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "markup-calculator",
    "name": "Markup Calculator",
    "desc": "Instant offline Markup Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "meme-generator",
    "name": "Meme Generator",
    "desc": "100% browser-based Meme Generator — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "mesh-gradient-generator",
    "name": "Mesh Gradient Generator",
    "desc": "Interactive Mesh Gradient Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "metronome",
    "name": "Metronome",
    "desc": "Zero-upload browser Metronome running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "mime-lookup",
    "name": "Mime Lookup",
    "desc": "Fast local Mime Lookup developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "mock-csv",
    "name": "Mock CSV",
    "desc": "Fast local Mock CSV developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "mock-data-generator",
    "name": "Mock Data Generator",
    "desc": "Fast local Mock Data Generator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "mock-json",
    "name": "Mock JSON",
    "desc": "Fast local Mock JSON developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "modulo-calculator",
    "name": "Modulo Calculator",
    "desc": "Instant offline Modulo Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "morse-code",
    "name": "Morse Code",
    "desc": "Instant client-side Morse Code utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "mortgage-calculator",
    "name": "Mortgage Calculator",
    "desc": "Instant offline Mortgage Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "mute-video",
    "name": "Mute Video",
    "desc": "Zero-upload browser Mute Video running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "nanoid-generator",
    "name": "Nanoid Generator",
    "desc": "Fast local Nanoid Generator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "neo-brutalism-generator",
    "name": "Neo Brutalism Generator",
    "desc": "Interactive Neo Brutalism Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "neumorphism-generator",
    "name": "Neumorphism Generator",
    "desc": "Interactive Neumorphism Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "noise-generator",
    "name": "Noise Generator",
    "desc": "Zero-upload browser Noise Generator running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "noise-texture-generator",
    "name": "Noise Texture Generator",
    "desc": "Interactive Noise Texture Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "normalize-audio",
    "name": "Normalize Audio",
    "desc": "Zero-upload browser Normalize Audio running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "number-base-converter",
    "name": "Number Base Converter",
    "desc": "Instant offline Number Base Converter calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "number-to-words",
    "name": "Number To Words",
    "desc": "Instant offline Number To Words calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "octal-converter",
    "name": "Octal Converter",
    "desc": "Fast local Octal Converter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "og-image-maker",
    "name": "OG Image Maker",
    "desc": "100% browser-based OG Image Maker — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "pace-calculator",
    "name": "Pace Calculator",
    "desc": "Instant offline Pace Calculator calculator & converter.",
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
    "desc": "Interactive Palette Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "paragraph-counter",
    "name": "Paragraph Counter",
    "desc": "Instant client-side Paragraph Counter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "pascal-case",
    "name": "Pascal Case",
    "desc": "Instant client-side Pascal Case utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "passphrase-generator",
    "name": "Passphrase Generator",
    "desc": "Cryptographic browser-only Passphrase Generator privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "password-generator",
    "name": "Password Generator",
    "desc": "Cryptographic browser-only Password Generator privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "path-case",
    "name": "Path Case",
    "desc": "Instant client-side Path Case utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "pattern-generator",
    "name": "Pattern Generator",
    "desc": "Interactive Pattern Generator generator with live preview and instant copy.",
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
    "desc": "Instant offline Percentage Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "percentage-change",
    "name": "Percentage Change",
    "desc": "Instant offline Percentage Change calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "percentile-calculator",
    "name": "Percentile Calculator",
    "desc": "Instant offline Percentile Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "phone-mockup",
    "name": "Phone Mockup",
    "desc": "100% browser-based Phone Mockup — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "photo-editor",
    "name": "Photo Editor",
    "desc": "100% browser-based Photo Editor — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-studio"
  },
  {
    "slug": "photo-to-sketch",
    "name": "Photo To Sketch",
    "desc": "100% browser-based Photo To Sketch — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "pin-generator",
    "name": "PIN Generator",
    "desc": "Cryptographic browser-only PIN Generator privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "pixel-art-maker",
    "name": "Pixel Art Maker",
    "desc": "100% browser-based Pixel Art Maker — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "placeholder-image",
    "name": "Placeholder Image",
    "desc": "100% browser-based Placeholder Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "png-to-jpg",
    "name": "PNG To JPG",
    "desc": "100% browser-based PNG To JPG — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "png-to-webp",
    "name": "PNG To WEBP",
    "desc": "100% browser-based PNG To WEBP — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "pomodoro-timer",
    "name": "Pomodoro Timer",
    "desc": "Instant offline Pomodoro Timer calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "posterize-image",
    "name": "Posterize Image",
    "desc": "100% browser-based Posterize Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "prime-checker",
    "name": "Prime Checker",
    "desc": "Instant offline Prime Checker calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "profile-picture-maker",
    "name": "Profile Picture Maker",
    "desc": "100% browser-based Profile Picture Maker — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "profit-margin",
    "name": "Profit Margin",
    "desc": "Instant offline Profit Margin calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "proportion-calculator",
    "name": "Proportion Calculator",
    "desc": "Instant offline Proportion Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "px-to-rem",
    "name": "PX To REM",
    "desc": "Interactive PX To REM generator with live preview and instant copy.",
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
    "desc": "100% browser-based QR Scanner — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "quadratic-solver",
    "name": "Quadratic Solver",
    "desc": "Instant offline Quadratic Solver calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "query-string-builder",
    "name": "Query String Builder",
    "desc": "Fast local Query String Builder developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "query-string-parser",
    "name": "Query String Parser",
    "desc": "Fast local Query String Parser developer & data tool.",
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
    "desc": "Fast local Random Base64 developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-color",
    "name": "Random Color",
    "desc": "Fast local Random Color developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-hex",
    "name": "Random Hex",
    "desc": "Fast local Random Hex developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-name",
    "name": "Random Name",
    "desc": "Fast local Random Name developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-number",
    "name": "Random Number",
    "desc": "Fast local Random Number developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-picker",
    "name": "Random Picker",
    "desc": "Fast local Random Picker developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "random-string",
    "name": "Random String",
    "desc": "Fast local Random String developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ratio-calculator",
    "name": "Ratio Calculator",
    "desc": "Instant offline Ratio Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "reading-time",
    "name": "Reading Time",
    "desc": "Instant client-side Reading Time utility with copy & download.",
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
    "desc": "Fast local Regex Escape developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "regex-library",
    "name": "Regex Library",
    "desc": "Fast local Regex Library developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "regex-match-extractor",
    "name": "Regex Match Extractor",
    "desc": "Fast local Regex Match Extractor developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "regex-splitter",
    "name": "Regex Splitter",
    "desc": "Fast local Regex Splitter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "regex-tester",
    "name": "Regex Tester",
    "desc": "Fast local Regex Tester developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "relative-time",
    "name": "Relative Time",
    "desc": "Instant offline Relative Time calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "remove-background",
    "name": "Remove Background",
    "desc": "100% browser-based Remove Background — instant local processing, zero upload.",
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
    "desc": "Instant client-side Remove Duplicate Lines utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "remove-empty-lines",
    "name": "Remove Empty Lines",
    "desc": "Instant client-side Remove Empty Lines utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "remove-extra-spaces",
    "name": "Remove Extra Spaces",
    "desc": "Instant client-side Remove Extra Spaces utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "remove-silence",
    "name": "Remove Silence",
    "desc": "Zero-upload browser Remove Silence running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "remove-white-background",
    "name": "Remove White Background",
    "desc": "100% browser-based Remove White Background — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "repeated-phrase-finder",
    "name": "Repeated Phrase Finder",
    "desc": "Instant client-side Repeated Phrase Finder utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "resolution-calculator",
    "name": "Resolution Calculator",
    "desc": "Interactive Resolution Calculator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "responsive-font-calculator",
    "name": "Responsive Font Calculator",
    "desc": "Interactive Responsive Font Calculator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "revenue-calculator",
    "name": "Revenue Calculator",
    "desc": "Instant offline Revenue Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "reverse-audio",
    "name": "Reverse Audio",
    "desc": "Zero-upload browser Reverse Audio running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "reverse-lines",
    "name": "Reverse Lines",
    "desc": "Instant client-side Reverse Lines utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "roas-calculator",
    "name": "ROAS Calculator",
    "desc": "Instant offline ROAS Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "roi-calculator",
    "name": "ROI Calculator",
    "desc": "Instant offline ROI Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "roman-numerals",
    "name": "Roman Numerals",
    "desc": "Instant offline Roman Numerals calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "rot13",
    "name": "Rot13",
    "desc": "Instant client-side Rot13 utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "rounded-corners",
    "name": "Rounded Corners",
    "desc": "100% browser-based Rounded Corners — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "rsa-key-generator",
    "name": "RSA Key Generator",
    "desc": "Cryptographic browser-only RSA Key Generator privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "rule-of-72",
    "name": "Rule Of 72",
    "desc": "Instant offline Rule Of 72 calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "salary-calculator",
    "name": "Salary Calculator",
    "desc": "Instant offline Salary Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "savings-goal",
    "name": "Savings Goal",
    "desc": "Instant offline Savings Goal calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "scientific-calculator",
    "name": "Scientific Calculator",
    "desc": "Instant offline Scientific Calculator calculator & converter.",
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
    "desc": "Zero-upload browser Screen Recorder running privately in your browser.",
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
    "desc": "100% browser-based Screenshot Stitch Horizontal — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "screenshot-stitch-vertical",
    "name": "Screenshot Stitch Vertical",
    "desc": "100% browser-based Screenshot Stitch Vertical — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "screenshot-studio",
    "name": "Screenshot Studio",
    "desc": "100% browser-based Screenshot Studio — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "secret-generator",
    "name": "Secret Generator",
    "desc": "Cryptographic browser-only Secret Generator privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "semver-calculator",
    "name": "Semver Calculator",
    "desc": "Fast local Semver Calculator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "semver-parser",
    "name": "Semver Parser",
    "desc": "Fast local Semver Parser developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "sentence-case",
    "name": "Sentence Case",
    "desc": "Instant client-side Sentence Case utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "sentence-counter",
    "name": "Sentence Counter",
    "desc": "Instant client-side Sentence Counter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "sepia-filter",
    "name": "Sepia Filter",
    "desc": "100% browser-based Sepia Filter — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "sharpen-image",
    "name": "Sharpen Image",
    "desc": "100% browser-based Sharpen Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "shuffle-lines",
    "name": "Shuffle Lines",
    "desc": "Instant client-side Shuffle Lines utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "signature-extractor",
    "name": "Signature Extractor",
    "desc": "100% browser-based Signature Extractor — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "simple-interest",
    "name": "Simple Interest",
    "desc": "Instant offline Simple Interest calculator & converter.",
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
    "desc": "Instant client-side Slug Generator utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "small-caps-text",
    "name": "Small Caps Text",
    "desc": "Instant client-side Small Caps Text utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "smart-quotes",
    "name": "Smart Quotes",
    "desc": "Instant client-side Smart Quotes utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "snake-case",
    "name": "Snake Case",
    "desc": "Instant client-side Snake Case utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "social-character-counter",
    "name": "Social Character Counter",
    "desc": "Instant client-side Social Character Counter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "social-image-maker",
    "name": "Social Image Maker",
    "desc": "100% browser-based Social Image Maker — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "social-image-resizer",
    "name": "Social Image Resizer",
    "desc": "100% browser-based Social Image Resizer — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "solarize-image",
    "name": "Solarize Image",
    "desc": "100% browser-based Solarize Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "sort-lines",
    "name": "Sort Lines",
    "desc": "Instant client-side Sort Lines utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "spacing-calculator",
    "name": "Spacing Calculator",
    "desc": "Interactive Spacing Calculator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "speed-converter",
    "name": "Speed Converter",
    "desc": "Instant offline Speed Converter calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "split-bill",
    "name": "Split Bill",
    "desc": "Instant offline Split Bill calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "sprite-sheet-generator",
    "name": "Sprite Sheet Generator",
    "desc": "100% browser-based Sprite Sheet Generator — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "sql-formatter",
    "name": "SQL Formatter",
    "desc": "Fast local SQL Formatter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "sql-in-clause",
    "name": "SQL In Clause",
    "desc": "Fast local SQL In Clause developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "sql-insert-generator",
    "name": "SQL Insert Generator",
    "desc": "Fast local SQL Insert Generator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "sql-minifier",
    "name": "SQL Minifier",
    "desc": "Fast local SQL Minifier developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "ssh-key-generator",
    "name": "SSH Key Generator",
    "desc": "Cryptographic browser-only SSH Key Generator privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "standard-deviation",
    "name": "Standard Deviation",
    "desc": "Instant offline Standard Deviation calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "statistics-calculator",
    "name": "Statistics Calculator",
    "desc": "Instant offline Statistics Calculator calculator & converter.",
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
    "desc": "Instant offline Stopwatch calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "strikethrough-text",
    "name": "Strikethrough Text",
    "desc": "Instant client-side Strikethrough Text utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "strip-html-tags",
    "name": "Strip HTML Tags",
    "desc": "Instant client-side Strip HTML Tags utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "subnet-calculator",
    "name": "Subnet Calculator",
    "desc": "Fast local Subnet Calculator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "svg-inspector",
    "name": "SVG Inspector",
    "desc": "Interactive SVG Inspector generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "svg-optimizer",
    "name": "SVG Optimizer",
    "desc": "Interactive SVG Optimizer generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "svg-to-png",
    "name": "SVG To PNG",
    "desc": "100% browser-based SVG To PNG — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "svg-tools",
    "name": "SVG Tools",
    "desc": "Interactive SVG Tools generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "temperature-converter",
    "name": "Temperature Converter",
    "desc": "Instant offline Temperature Converter calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "text-analyzer",
    "name": "Text Analyzer",
    "desc": "Instant client-side Text Analyzer utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "text-cleaner",
    "name": "Text Cleaner",
    "desc": "Instant client-side Text Cleaner utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "text-diff",
    "name": "Text Diff",
    "desc": "Instant client-side Text Diff utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "text-favicon",
    "name": "Text Favicon",
    "desc": "100% browser-based Text Favicon — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "text-redactor",
    "name": "Text Redactor",
    "desc": "Instant client-side Text Redactor utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "text-shadow-generator",
    "name": "Text Shadow Generator",
    "desc": "Interactive Text Shadow Generator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "thread-splitter",
    "name": "Thread Splitter",
    "desc": "Instant client-side Thread Splitter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "threshold-image",
    "name": "Threshold Image",
    "desc": "100% browser-based Threshold Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "time-calculator",
    "name": "Time Calculator",
    "desc": "Instant offline Time Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "timer",
    "name": "Timer",
    "desc": "Instant offline Timer calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "timestamp-converter",
    "name": "Timestamp Converter",
    "desc": "Instant offline Timestamp Converter calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "timezone-converter",
    "name": "Timezone Converter",
    "desc": "Instant offline Timezone Converter calculator & converter.",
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
    "desc": "Instant client-side Title Case utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "tone-generator",
    "name": "Tone Generator",
    "desc": "Zero-upload browser Tone Generator running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "totp-generator",
    "name": "TOTP Generator",
    "desc": "Cryptographic browser-only TOTP Generator privately on your device.",
    "category": "Security & Privacy",
    "module": "zp-dev"
  },
  {
    "slug": "trim-whitespace",
    "name": "Trim Whitespace",
    "desc": "Instant client-side Trim Whitespace utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "tsv-to-csv",
    "name": "TSV To CSV",
    "desc": "Fast local TSV To CSV developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "type-scale",
    "name": "Type Scale",
    "desc": "Interactive Type Scale generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "unicode-converter",
    "name": "Unicode Converter",
    "desc": "Fast local Unicode Converter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "unicode-inspector",
    "name": "Unicode Inspector",
    "desc": "Fast local Unicode Inspector developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "unit-converter",
    "name": "Unit Converter",
    "desc": "Instant offline Unit Converter calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "unit-price",
    "name": "Unit Price",
    "desc": "Instant offline Unit Price calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "unix-timestamp",
    "name": "Unix Timestamp",
    "desc": "Instant offline Unix Timestamp calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "upc-barcode",
    "name": "UPC Barcode",
    "desc": "100% browser-based UPC Barcode — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "uppercase",
    "name": "Uppercase",
    "desc": "Instant client-side Uppercase utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "upside-down-text",
    "name": "Upside Down Text",
    "desc": "Instant client-side Upside Down Text utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "url-cleaner",
    "name": "URL Cleaner",
    "desc": "Fast local URL Cleaner developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "url-decoder",
    "name": "URL Decoder",
    "desc": "Fast local URL Decoder developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "url-encoder",
    "name": "URL Encoder",
    "desc": "Fast local URL Encoder developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "url-parser",
    "name": "URL Parser",
    "desc": "Fast local URL Parser developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "user-agent",
    "name": "User Agent",
    "desc": "Fast local User Agent developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "utm-builder",
    "name": "UTM Builder",
    "desc": "Fast local UTM Builder developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "uuid-generator",
    "name": "UUID Generator",
    "desc": "Fast local UUID Generator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "vat-calculator",
    "name": "VAT Calculator",
    "desc": "Instant offline VAT Calculator calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "vcard-qr",
    "name": "Vcard QR",
    "desc": "100% browser-based Vcard QR — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "video-compress",
    "name": "Video Compress",
    "desc": "Zero-upload browser Video Compress running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-converter",
    "name": "Video Converter",
    "desc": "Zero-upload browser Video Converter running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-crop",
    "name": "Video Crop",
    "desc": "Zero-upload browser Video Crop running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-frames",
    "name": "Video Frames",
    "desc": "Zero-upload browser Video Frames running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-inspector",
    "name": "Video Inspector",
    "desc": "Zero-upload browser Video Inspector running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-resize",
    "name": "Video Resize",
    "desc": "Zero-upload browser Video Resize running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-rotate",
    "name": "Video Rotate",
    "desc": "Zero-upload browser Video Rotate running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-speed",
    "name": "Video Speed",
    "desc": "Zero-upload browser Video Speed running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-thumbnails",
    "name": "Video Thumbnails",
    "desc": "Zero-upload browser Video Thumbnails running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "video-to-gif",
    "name": "Video To GIF",
    "desc": "100% browser-based Video To GIF — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "video-trim",
    "name": "Video Trim",
    "desc": "Zero-upload browser Video Trim running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "viewport-calculator",
    "name": "Viewport Calculator",
    "desc": "Interactive Viewport Calculator generator with live preview and instant copy.",
    "category": "CSS & Color Design",
    "module": "zp-design"
  },
  {
    "slug": "vignette-effect",
    "name": "Vignette Effect",
    "desc": "100% browser-based Vignette Effect — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "voice-recorder",
    "name": "Voice Recorder",
    "desc": "Zero-upload browser Voice Recorder running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "volume-converter",
    "name": "Volume Converter",
    "desc": "Instant offline Volume Converter calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "webcam-photo",
    "name": "Webcam Photo",
    "desc": "100% browser-based Webcam Photo — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "webcam-recorder",
    "name": "Webcam Recorder",
    "desc": "Zero-upload browser Webcam Recorder running privately in your browser.",
    "category": "Audio & Video",
    "module": "zp-media"
  },
  {
    "slug": "webp-to-jpg",
    "name": "WEBP To JPG",
    "desc": "100% browser-based WEBP To JPG — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "webp-to-png",
    "name": "WEBP To PNG",
    "desc": "100% browser-based WEBP To PNG — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "week-number",
    "name": "Week Number",
    "desc": "Instant offline Week Number calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "weight-converter",
    "name": "Weight Converter",
    "desc": "Instant offline Weight Converter calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "weighted-average",
    "name": "Weighted Average",
    "desc": "Instant offline Weighted Average calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "whitespace-visualizer",
    "name": "Whitespace Visualizer",
    "desc": "Instant client-side Whitespace Visualizer utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "wifi-qr",
    "name": "Wifi QR",
    "desc": "100% browser-based Wifi QR — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "windows-window-frame",
    "name": "Windows Window Frame",
    "desc": "100% browser-based Windows Window Frame — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "word-counter",
    "name": "Word Counter",
    "desc": "Instant client-side Word Counter utility with copy & download.",
    "category": "Text & Markdown",
    "module": "zp-text"
  },
  {
    "slug": "working-days",
    "name": "Working Days",
    "desc": "Instant offline Working Days calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "world-clock",
    "name": "World Clock",
    "desc": "Instant offline World Clock calculator & converter.",
    "category": "Calculators & Time",
    "module": "zp-calc"
  },
  {
    "slug": "x-header-image",
    "name": "X Header Image",
    "desc": "100% browser-based X Header Image — instant local processing, zero upload.",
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
    "desc": "100% browser-based X Post Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "xml-formatter",
    "name": "XML Formatter",
    "desc": "Fast local XML Formatter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "xml-validator",
    "name": "XML Validator",
    "desc": "Fast local XML Validator developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "yaml-formatter",
    "name": "YAML Formatter",
    "desc": "Fast local YAML Formatter developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "youtube-banner-image",
    "name": "Youtube Banner Image",
    "desc": "100% browser-based Youtube Banner Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "youtube-thumbnail-image",
    "name": "Youtube Thumbnail Image",
    "desc": "100% browser-based Youtube Thumbnail Image — instant local processing, zero upload.",
    "category": "Image & Design",
    "module": "zp-image"
  },
  {
    "slug": "zip-browser",
    "name": "ZIP Browser",
    "desc": "Fast local ZIP Browser developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "zip-create",
    "name": "ZIP Create",
    "desc": "Fast local ZIP Create developer & data tool.",
    "category": "Developer & Data",
    "module": "zp-dev"
  },
  {
    "slug": "zip-tool",
    "name": "ZIP Tool",
    "desc": "Fast local ZIP Tool developer & data tool.",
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
    "desc": "Create non-official 300 DPI print-sized portrait templates (2x2 in, 35x45mm, 50x70mm) locally in your browser. Verify official digital and print rules with your issuing agency.",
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
    "desc": "Humanize AI-sounding text and documents in place (.docx .xlsx .zip code): 14 rewrite controls, fact audit, C2PA/metadata scrub, deterministic local browser engine, zero uploads.",
    "category": "AI & Smart",
    "module": "zp-viral",
    "badge": "ProseForge"
  },
  {
    "slug": "ai-pattern-checker",
    "name": "AI Pattern & Signature Checker",
    "desc": "AI writing risk score with tell families, burstiness, TTR, compression ratio, risky spans and sentence heatmap. Runs locally in your browser.",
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
    "desc": "Free browser-based Transcribe Audio / Speech to Text. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "subtitle-generator",
    "name": "Auto Subtitle Generator (video/audio → SRT/VTT)",
    "desc": "Free browser-based Auto Subtitle Generator (video/audio → SRT/VTT). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "add-subtitles-to-video",
    "name": "Add/Burn Subtitles to Video",
    "desc": "Free browser-based Add/Burn Subtitles to Video. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "srt-to-vtt",
    "name": "SRT to VTT",
    "desc": "Free browser-based SRT to VTT. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "vtt-to-srt",
    "name": "VTT to SRT",
    "desc": "Free browser-based VTT to SRT. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "subtitle-editor",
    "name": "Subtitle Editor / Sync Shifter",
    "desc": "Free browser-based Subtitle Editor / Sync Shifter. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "subtitle-translator",
    "name": "Subtitle Translator",
    "desc": "Edit SRT and WebVTT subtitles in your browser. Optional online translation sends caption text to the public LibreTranslate service only after you confirm.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "text-to-speech",
    "name": "Text to Speech",
    "desc": "Free browser-based Text to Speech. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Mic"
  },
  {
    "slug": "json-to-go",
    "name": "JSON to Go struct",
    "desc": "Free browser-based JSON to Go struct. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-python",
    "name": "JSON to Python (dataclass/Pydantic)",
    "desc": "Free browser-based JSON to Python (dataclass/Pydantic). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-rust",
    "name": "JSON to Rust (serde)",
    "desc": "Free browser-based JSON to Rust (serde). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-java",
    "name": "JSON to Java",
    "desc": "Free browser-based JSON to Java. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-csharp",
    "name": "JSON to C#",
    "desc": "Free browser-based JSON to C#. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-kotlin",
    "name": "JSON to Kotlin",
    "desc": "Free browser-based JSON to Kotlin. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-swift",
    "name": "JSON to Swift (Codable)",
    "desc": "Free browser-based JSON to Swift (Codable). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-dart",
    "name": "JSON to Dart",
    "desc": "Free browser-based JSON to Dart. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-php",
    "name": "JSON to PHP",
    "desc": "Free browser-based JSON to PHP. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-zod",
    "name": "JSON to Zod schema",
    "desc": "Free browser-based JSON to Zod schema. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-graphql",
    "name": "JSON to GraphQL schema",
    "desc": "Free browser-based JSON to GraphQL schema. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-html-table",
    "name": "JSON to HTML Table",
    "desc": "Free browser-based JSON to HTML Table. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-markdown-table",
    "name": "JSON to Markdown Table",
    "desc": "Free browser-based JSON to Markdown Table. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "jsonl-viewer",
    "name": "JSONL Viewer",
    "desc": "Free browser-based JSONL Viewer. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "json-to-jsonl",
    "name": "JSON to JSONL",
    "desc": "Free browser-based JSON to JSONL. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "jsonl-to-json",
    "name": "JSONL to JSON",
    "desc": "Free browser-based JSONL to JSON. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "jsonl-to-csv",
    "name": "JSONL to CSV",
    "desc": "Free browser-based JSONL to CSV. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "csv-to-jsonl",
    "name": "CSV to JSONL",
    "desc": "Free browser-based CSV to JSONL. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "openai-fine-tune-validator",
    "name": "OpenAI Fine-tune JSONL Validator",
    "desc": "Free browser-based OpenAI Fine-tune JSONL Validator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "anthropic-fine-tune-validator",
    "name": "Anthropic Fine-tune Validator",
    "desc": "Free browser-based Anthropic Fine-tune Validator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "geojson-viewer",
    "name": "GeoJSON Viewer/Editor",
    "desc": "Free browser-based GeoJSON Viewer/Editor. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "geojson-to-csv",
    "name": "GeoJSON to CSV",
    "desc": "Free browser-based GeoJSON to CSV. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "csv-to-geojson",
    "name": "CSV to GeoJSON",
    "desc": "Free browser-based CSV to GeoJSON. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "toml-to-yaml",
    "name": "TOML to YAML",
    "desc": "Free browser-based TOML to YAML. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "yaml-to-toml",
    "name": "YAML to TOML",
    "desc": "Free browser-based YAML to TOML. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "env-to-json",
    "name": ".env to JSON / JSON to .env",
    "desc": "Free browser-based .env to JSON / JSON to .env. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "csv-to-vcf",
    "name": "CSV to vCard",
    "desc": "Free browser-based CSV to vCard. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "android-strings-to-csv",
    "name": "Android strings.xml to CSV",
    "desc": "Free browser-based Android strings.xml to CSV. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "curl-to-code",
    "name": "cURL to Code (Python/JS/Go/PHP)",
    "desc": "Free browser-based cURL to Code (Python/JS/Go/PHP). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Code2"
  },
  {
    "slug": "sqlite-viewer",
    "name": "SQLite Viewer (.db browser + SQL)",
    "desc": "Free browser-based SQLite Viewer (.db browser + SQL). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Database"
  },
  {
    "slug": "parquet-viewer",
    "name": "Parquet Viewer",
    "desc": "Free browser-based Parquet Viewer. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Database"
  },
  {
    "slug": "parquet-to-csv",
    "name": "Parquet to CSV",
    "desc": "Free browser-based Parquet to CSV. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Database"
  },
  {
    "slug": "csv-to-parquet",
    "name": "CSV to Parquet",
    "desc": "Free browser-based CSV to Parquet. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Database"
  },
  {
    "slug": "duckdb-sql-playground",
    "name": "DuckDB SQL Playground (CSV/JSON/Parquet)",
    "desc": "Free browser-based DuckDB SQL Playground (CSV/JSON/Parquet). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Database"
  },
  {
    "slug": "docker-run-to-docker-compose-converter",
    "name": "Docker Run → Docker Compose",
    "desc": "Free browser-based Docker Run → Docker Compose. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "bip39-generator",
    "name": "BIP39 Mnemonic Generator/Checker",
    "desc": "Free browser-based BIP39 Mnemonic Generator/Checker. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "bcrypt",
    "name": "Bcrypt Hash & Compare",
    "desc": "Free browser-based Bcrypt Hash & Compare. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "hmac-generator",
    "name": "HMAC Generator",
    "desc": "Free browser-based HMAC Generator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "basic-auth-generator",
    "name": "Basic Auth Header Generator",
    "desc": "Free browser-based Basic Auth Header Generator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "ulid-generator",
    "name": "ULID Generator + Decoder",
    "desc": "Free browser-based ULID Generator + Decoder. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "safelink-decoder",
    "name": "Outlook Safelink Decoder",
    "desc": "Free browser-based Outlook Safelink Decoder. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "phone-parser-and-formatter",
    "name": "Phone Parser & Formatter",
    "desc": "Free browser-based Phone Parser & Formatter. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "email-normalizer",
    "name": "Email Normalizer",
    "desc": "Free browser-based Email Normalizer. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "mac-address-generator",
    "name": "MAC Address Generator",
    "desc": "Free browser-based MAC Address Generator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "random-port-generator",
    "name": "Random Port Generator",
    "desc": "Free browser-based Random Port Generator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "ipv6-ula-generator",
    "name": "IPv6 ULA Generator",
    "desc": "Free browser-based IPv6 ULA Generator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "text-to-nato-alphabet",
    "name": "Text to NATO Alphabet",
    "desc": "Free browser-based Text to NATO Alphabet. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "ascii-text-drawer",
    "name": "ASCII Text Banner (figlet)",
    "desc": "Free browser-based ASCII Text Banner (figlet). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "string-obfuscator",
    "name": "String Obfuscator (ROT/middle-star)",
    "desc": "Free browser-based String Obfuscator (ROT/middle-star). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "numeronym-generator",
    "name": "Numeronym Generator (i18n style)",
    "desc": "Free browser-based Numeronym Generator (i18n style). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "emoji-picker",
    "name": "Emoji Picker (search + copy)",
    "desc": "Free browser-based Emoji Picker (search + copy). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "keycode-info",
    "name": "Keycode Info (JS keyboard event)",
    "desc": "Free browser-based Keycode Info (JS keyboard event). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "math-evaluator",
    "name": "Math Evaluator",
    "desc": "Free browser-based Math Evaluator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "eta-calculator",
    "name": "ETA / Pace Calculator",
    "desc": "Free browser-based ETA / Pace Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "svg-placeholder-generator",
    "name": "SVG Placeholder Generator",
    "desc": "Free browser-based SVG Placeholder Generator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "yaml-viewer",
    "name": "YAML Viewer (tree)",
    "desc": "Free browser-based YAML Viewer (tree). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "list-converter",
    "name": "List Converter (column ops)",
    "desc": "Free browser-based List Converter (column ops). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "meta-tag-generator",
    "name": "Meta Tag Generator (full set)",
    "desc": "Free browser-based Meta Tag Generator (full set). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "open-graph-generator",
    "name": "Open Graph Tag Generator",
    "desc": "Free browser-based Open Graph Tag Generator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "cron-expression-parser",
    "name": "Cron Expression Parser/Explainer",
    "desc": "Free browser-based Cron Expression Parser/Explainer. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hdev",
    "icon": "Terminal"
  },
  {
    "slug": "gpa-calculator",
    "name": "GPA Calculator (semester grade entry)",
    "desc": "Free browser-based GPA Calculator (semester grade entry). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "grade-calculator",
    "name": "Grade Calculator",
    "desc": "Free browser-based Grade Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "test-grade-calculator",
    "name": "Test Grade Calculator (EZ grader)",
    "desc": "Free browser-based Test Grade Calculator (EZ grader). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "final-grade-calculator",
    "name": "Final Grade Calculator (needed score)",
    "desc": "Free browser-based Final Grade Calculator (needed score). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "macro-calculator",
    "name": "Macro Calculator (protein/carbs/fat)",
    "desc": "Free browser-based Macro Calculator (protein/carbs/fat). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "bac-calculator",
    "name": "BAC Calculator (blood alcohol)",
    "desc": "Free browser-based BAC Calculator (blood alcohol). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "water-intake-calculator",
    "name": "Water Intake Calculator",
    "desc": "Free browser-based Water Intake Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "one-rep-max-calculator",
    "name": "One Rep Max Calculator",
    "desc": "Free browser-based One Rep Max Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "body-fat-calculator",
    "name": "Body Fat Calculator (Navy method)",
    "desc": "Free browser-based Body Fat Calculator (Navy method). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "pregnancy-calculator",
    "name": "Pregnancy Due Date Calculator",
    "desc": "Free browser-based Pregnancy Due Date Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "ovulation-calculator",
    "name": "Ovulation Calculator",
    "desc": "Free browser-based Ovulation Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "ohms-law-calculator",
    "name": "Ohm's Law Calculator",
    "desc": "Free browser-based Ohm's Law Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "square-footage-calculator",
    "name": "Square Footage Calculator",
    "desc": "Free browser-based Square Footage Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "probability-calculator",
    "name": "Probability Calculator",
    "desc": "Free browser-based Probability Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "debt-payoff-calculator",
    "name": "Debt Payoff Calculator (avalanche/snowball)",
    "desc": "Free browser-based Debt Payoff Calculator (avalanche/snowball). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "retirement-calculator",
    "name": "Retirement Calculator",
    "desc": "Free browser-based Retirement Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "rent-vs-buy-calculator",
    "name": "Rent vs Buy Calculator",
    "desc": "Free browser-based Rent vs Buy Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "income-tax-calculator",
    "name": "Income Tax Calculator (generic + India new regime FY26)",
    "desc": "Free browser-based Income Tax Calculator (generic + India new regime FY26). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "gst-calculator",
    "name": "GST Calculator (add/remove GST)",
    "desc": "Free browser-based GST Calculator (add/remove GST). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "hra-calculator",
    "name": "HRA Exemption Calculator",
    "desc": "Free browser-based HRA Exemption Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "gratuity-calculator",
    "name": "Gratuity Calculator",
    "desc": "Free browser-based Gratuity Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "fd-calculator",
    "name": "FD Calculator",
    "desc": "Free browser-based FD Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "ppf-calculator",
    "name": "PPF Calculator",
    "desc": "Free browser-based PPF Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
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
    "desc": "Free browser-based CGPA Calculator (semester entry, India). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "attendance-calculator",
    "name": "Attendance Calculator (75% bunk planner)",
    "desc": "Free browser-based Attendance Calculator (75% bunk planner). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "hours-calculator",
    "name": "Work Hours / Timesheet Calculator",
    "desc": "Free browser-based Work Hours / Timesheet Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "days-until",
    "name": "Days Until / Countdown to Date",
    "desc": "Free browser-based Days Until / Countdown to Date. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "amortization-schedule",
    "name": "Loan Amortization Schedule",
    "desc": "Free browser-based Loan Amortization Schedule. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "currency-converter",
    "name": "Currency Converter + pair pages (usd-to-inr...)",
    "desc": "Free browser-based Currency Converter + pair pages (usd-to-inr...). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "military-time-converter",
    "name": "Military Time Converter",
    "desc": "Free browser-based Military Time Converter. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "etsy-fee-calculator",
    "name": "Etsy Fee Calculator",
    "desc": "Free browser-based Etsy Fee Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "paypal-fee-calculator",
    "name": "PayPal Fee Calculator",
    "desc": "Free browser-based PayPal Fee Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "amazon-fba-calculator",
    "name": "Amazon FBA Fee Calculator",
    "desc": "Free browser-based Amazon FBA Fee Calculator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "timezone-meeting-planner",
    "name": "Timezone Meeting Planner",
    "desc": "Free browser-based Timezone Meeting Planner. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Calculator"
  },
  {
    "slug": "webcam-test",
    "name": "Webcam Test",
    "desc": "Free browser-based Webcam Test. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "mic-test",
    "name": "Microphone Test",
    "desc": "Free browser-based Microphone Test. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "speaker-test",
    "name": "Speaker/Headphone Test",
    "desc": "Free browser-based Speaker/Headphone Test. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "reaction-time-test",
    "name": "Reaction Time Test",
    "desc": "Free browser-based Reaction Time Test. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "mouse-test",
    "name": "Mouse Test (buttons + polling rate)",
    "desc": "Free browser-based Mouse Test (buttons + polling rate). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "spacebar-counter",
    "name": "Spacebar Counter / CPS by key",
    "desc": "Free browser-based Spacebar Counter / CPS by key. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hcalc",
    "icon": "Monitor"
  },
  {
    "slug": "mp4-to-mp3",
    "name": "MP4 to MP3",
    "desc": "Free browser-based MP4 to MP3. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "video-to-mp3",
    "name": "Video to MP3",
    "desc": "Free browser-based Video to MP3. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "m4a-to-mp3",
    "name": "M4A to MP3",
    "desc": "Free browser-based M4A to MP3. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "video-joiner",
    "name": "Video Joiner / Merger",
    "desc": "Free browser-based Video Joiner / Merger. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "gif-to-mp4",
    "name": "GIF to MP4",
    "desc": "Free browser-based GIF to MP4. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "webp-to-gif",
    "name": "WebP to GIF",
    "desc": "Free browser-based WebP to GIF. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "gif-compressor",
    "name": "GIF Compressor (target size)",
    "desc": "Free browser-based GIF Compressor (target size). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "compress-video-for-discord",
    "name": "Compress Video for Discord (8/25MB targets)",
    "desc": "Free browser-based Compress Video for Discord (8/25MB targets). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "compress-video-for-email",
    "name": "Compress Video for Email",
    "desc": "Free browser-based Compress Video for Email. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "add-audio-to-video",
    "name": "Add Audio to Video (replace/mix)",
    "desc": "Free browser-based Add Audio to Video (replace/mix). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "audio-noise-remover",
    "name": "Audio Noise Remover",
    "desc": "Free browser-based Audio Noise Remover. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "vocal-remover",
    "name": "Vocal Remover (karaoke)",
    "desc": "Free browser-based Vocal Remover (karaoke). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "bpm-detector",
    "name": "BPM + Song Key Detector",
    "desc": "Free browser-based BPM + Song Key Detector. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "mp3-to-midi",
    "name": "MP3 to MIDI (melody)",
    "desc": "Free browser-based MP3 to MIDI (melody). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Audio & Video",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "image-upscaler",
    "name": "Image Upscaler 2x/4x",
    "desc": "Free browser-based Image Upscaler 2x/4x. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "png-to-svg",
    "name": "PNG to SVG",
    "desc": "Free browser-based PNG to SVG. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "jpg-to-svg",
    "name": "JPG to SVG",
    "desc": "Free browser-based JPG to SVG. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "image-to-svg",
    "name": "Image to SVG (color layers)",
    "desc": "Free browser-based Image to SVG (color layers). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "jxl-to-jpg",
    "name": "JPEG XL to JPG",
    "desc": "Free browser-based JPEG XL to JPG. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "jpg-to-jxl",
    "name": "JPG to JPEG XL",
    "desc": "Free browser-based JPG to JPEG XL. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "photo-collage-maker",
    "name": "Photo Collage Maker",
    "desc": "Free browser-based Photo Collage Maker. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "Film"
  },
  {
    "slug": "psd-to-png",
    "name": "PSD to PNG / PSD Viewer + layer export",
    "desc": "Free browser-based PSD to PNG / PSD Viewer + layer export. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "step-viewer",
    "name": "STEP/IGES CAD Viewer",
    "desc": "Free browser-based STEP/IGES CAD Viewer. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "dwg-viewer",
    "name": "DWG Viewer",
    "desc": "Free browser-based DWG Viewer. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "dxf-viewer",
    "name": "DXF Viewer / DXF to PDF",
    "desc": "Free browser-based DXF Viewer / DXF to PDF. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "stl-viewer",
    "name": "STL/OBJ/3MF Viewer (3D model viewer)",
    "desc": "Free browser-based STL/OBJ/3MF Viewer (3D model viewer). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "dicom-viewer",
    "name": "DICOM Viewer",
    "desc": "Free browser-based DICOM Viewer. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "nifti-viewer",
    "name": "NIfTI (.nii) Viewer",
    "desc": "Free browser-based NIfTI (.nii) Viewer. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "gpx-viewer",
    "name": "GPX/TCX/FIT Viewer",
    "desc": "Free browser-based GPX/TCX/FIT Viewer. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "geojson-editor",
    "name": "GeoJSON Editor",
    "desc": "Free browser-based GeoJSON Editor. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "gerber-viewer",
    "name": "Gerber (PCB) Viewer",
    "desc": "Free browser-based Gerber (PCB) Viewer. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "epub-reader",
    "name": "EPUB Reader",
    "desc": "Free browser-based EPUB Reader. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "epub-to-pdf",
    "name": "EPUB to PDF",
    "desc": "Free browser-based EPUB to PDF. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Convert to PDF",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "cbz-to-pdf",
    "name": "CBZ/CBR Comic to PDF",
    "desc": "Free browser-based CBZ/CBR Comic to PDF. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Convert to PDF",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "rar-extractor",
    "name": "RAR Extractor",
    "desc": "Free browser-based RAR Extractor. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "7z-extractor",
    "name": "7Z Extractor",
    "desc": "Free browser-based 7Z Extractor. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "bank-statement-to-csv",
    "name": "Bank Statement PDF to CSV",
    "desc": "Free browser-based Bank Statement PDF to CSV. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Convert from PDF",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "xlsx-to-csv",
    "name": "XLSX to CSV",
    "desc": "Free browser-based XLSX to CSV. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "xlsx-viewer",
    "name": "Excel Viewer + Excel to JSON",
    "desc": "Free browser-based Excel Viewer + Excel to JSON. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "json-to-excel",
    "name": "JSON to Excel",
    "desc": "Free browser-based JSON to Excel. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "docx-to-markdown",
    "name": "DOCX to Markdown",
    "desc": "Free browser-based DOCX to Markdown. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "markdown-to-docx",
    "name": "Markdown to Word",
    "desc": "Free browser-based Markdown to Word. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "pdf-to-pdfa",
    "name": "PDF to PDF/A",
    "desc": "Free browser-based PDF to PDF/A. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Convert from PDF",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "barcode-scanner",
    "name": "Barcode Scanner (camera, all formats)",
    "desc": "Free browser-based Barcode Scanner (camera, all formats). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "youtube-thumbnail-downloader",
    "name": "YouTube Thumbnail Downloader (HD)",
    "desc": "Free browser-based YouTube Thumbnail Downloader (HD). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "font-viewer",
    "name": "Font File Viewer (TTF/OTF/WOFF2)",
    "desc": "Free browser-based Font File Viewer (TTF/OTF/WOFF2). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmedia",
    "icon": "FileCode"
  },
  {
    "slug": "citation-generator",
    "name": "Citation Generator (APA/MLA/Chicago)",
    "desc": "Free browser-based Citation Generator (APA/MLA/Chicago). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "plagiarism-checker",
    "name": "Plagiarism Checker",
    "desc": "Free browser-based Plagiarism Checker. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "flashcard-maker",
    "name": "Flashcard Maker (Anki export)",
    "desc": "Free browser-based Flashcard Maker (Anki export). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "resume-builder",
    "name": "Resume Builder (ATS templates, local)",
    "desc": "Free browser-based Resume Builder (ATS templates, local). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "coin-flip",
    "name": "Coin Flip / Decision tools",
    "desc": "Free browser-based Coin Flip / Decision tools. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "random-word-generator",
    "name": "Random Word Generator",
    "desc": "Free browser-based Random Word Generator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "wheel-spinner",
    "name": "Wheel of Names Spinner",
    "desc": "Free browser-based Wheel of Names Spinner. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "anagram-solver",
    "name": "Anagram Solver",
    "desc": "Free browser-based Anagram Solver. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "remove-line-breaks",
    "name": "Remove Line Breaks",
    "desc": "Free browser-based Remove Line Breaks. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "text-repeater",
    "name": "Text Repeater",
    "desc": "Free browser-based Text Repeater. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Text & Markdown",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "image-color-picker",
    "name": "Image Color Picker",
    "desc": "Free browser-based Image Color Picker. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "javascript-minifier",
    "name": "JavaScript Minifier",
    "desc": "Free browser-based JavaScript Minifier. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Developer & Data",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "alarm-clock",
    "name": "Online Alarm Clock",
    "desc": "Free browser-based Online Alarm Clock. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Calculators & Time",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "bar-chart-generator",
    "name": "Chart Maker (bar/line/pie → PNG/SVG)",
    "desc": "Free browser-based Chart Maker (bar/line/pie → PNG/SVG). Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
    "category": "Image & Design",
    "module": "zp-hmisc",
    "icon": "Sparkles"
  },
  {
    "slug": "api-key-generator",
    "name": "API Key Generator",
    "desc": "Free browser-based API Key Generator. Process files and data 100% locally on your device with zero uploads, zero watermarks, and instant results.",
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
  },
  {
    "slug": "subtitle-case-converter",
    "name": "Subtitle Case Converter",
    "desc": "Convert subtitle cue text to sentence, title, upper or lower case, timestamps untouched.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "text-encoding-converter",
    "name": "Text Encoding Converter",
    "desc": "Compare text as UTF-8, UTF-16, ISO-8859-1 and Windows-1252 bytes, hex and base64.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "secret-scanner",
    "name": "Secret Scanner",
    "desc": "Scan pasted code for leaked API keys, tokens and private keys before you share it.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "essay-outline-generator",
    "name": "Essay Outline Generator",
    "desc": "Turn a topic, thesis and main points into a full essay outline with counterargument.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "tint-shade-generator",
    "name": "Tint & Shade Generator",
    "desc": "Generate tint and shade scales from any hex colour with CSS variables.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "writing-title-generator",
    "name": "Writing Title Generator",
    "desc": "Title ideas for a story, essay or poem from a short description of what it is about.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "base64-to-image",
    "name": "Base64 to Image",
    "desc": "Decode a base64 string or data URI back into an image with preview and download.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "base64-to-pdf",
    "name": "Base64 to PDF",
    "desc": "Decode base64 PDF data from APIs into a real PDF, header and pages checked.",
    "category": "Convert to PDF",
    "module": "zp-devrel"
  },
  {
    "slug": "audio-to-base64",
    "name": "Audio to Base64",
    "desc": "Encode an audio file to base64 or a data URI with a playable preview.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "pdf-to-base64",
    "name": "PDF to Base64",
    "desc": "Encode a PDF to base64 or a data URI for APIs, email and storage.",
    "category": "Convert from PDF",
    "module": "zp-devrel"
  },
  {
    "slug": "words-to-number",
    "name": "Words to Number",
    "desc": "Convert written amounts like two lakh fifty thousand back into digits.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "date-formatter",
    "name": "Date Formatter",
    "desc": "Format a date as ISO, US, European, long form, RFC 2822 or your own pattern.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "base64-to-audio",
    "name": "Base64 to Audio",
    "desc": "Decode a base64 string or data URI back into audio with playable preview and download.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "mode-calculator",
    "name": "Mode Calculator",
    "desc": "Find the most frequent value in a list, with frequency table, mean and median.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "energy-converter",
    "name": "Energy Converter",
    "desc": "Convert energy between joules, calories, kilowatt-hours, BTU and electronvolts.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "pressure-converter",
    "name": "Pressure Converter",
    "desc": "Convert pressure between psi, bar, kilopascals, atmospheres and mmHg.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "power-converter",
    "name": "Power Converter",
    "desc": "Convert power between watts, kilowatts, horsepower, PS and BTU per hour.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "fraction-to-decimal",
    "name": "Fraction to Decimal",
    "desc": "Convert a fraction to a decimal with repeating digits shown, plus percent and mixed form.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "force-converter",
    "name": "Force Converter",
    "desc": "Convert force between newtons, kilogram-force, pound-force, kips and dynes.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "torque-converter",
    "name": "Torque Converter",
    "desc": "Convert torque between newton metres, pound-feet, pound-inches and kgf·m.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "frequency-converter",
    "name": "Frequency Converter",
    "desc": "Convert frequency between hertz, kHz, MHz, GHz, rpm and radians per second.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "fuel-economy-converter",
    "name": "Fuel Economy Converter",
    "desc": "Convert between US mpg, imperial mpg, litres per 100 km and km per litre.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "acceleration-converter",
    "name": "Acceleration Converter",
    "desc": "Convert acceleration between m/s², g-force, ft/s² and mph per second.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "density-converter",
    "name": "Density Converter",
    "desc": "Convert density between kg/m³, g/cm³, kg/L and pounds per cubic foot.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "tshirt-mockup",
    "name": "T-Shirt Mockup",
    "desc": "Print artwork or a headline onto a clean t-shirt mockup and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "book-cover-mockup",
    "name": "Book Cover Mockup",
    "desc": "Wrap cover art or a title onto a standing book mockup and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "business-card-mockup",
    "name": "Business Card Mockup",
    "desc": "Drop a card design onto a studio business-card mockup and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "billboard-mockup",
    "name": "Billboard Mockup",
    "desc": "Show a campaign headline or image on a roadside billboard and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "packaging-box-mockup",
    "name": "Packaging Box Mockup",
    "desc": "Place artwork on a standing product box mockup and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "tote-bag-mockup",
    "name": "Tote Bag Mockup",
    "desc": "Show a logo or illustration on a canvas tote bag mockup and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "app-store-screenshot-mockup",
    "name": "App Store Screenshot Mockup",
    "desc": "Frame an app screenshot in a phone on an App Store style listing card and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "play-store-screenshot-mockup",
    "name": "Play Store Screenshot Mockup",
    "desc": "Frame an app screenshot in a phone on a Google Play style listing card and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "desktop-monitor-mockup",
    "name": "Desktop Monitor Mockup",
    "desc": "Show a screenshot or artwork on a desktop monitor mockup and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "dual-monitor-mockup",
    "name": "Dual Monitor Mockup",
    "desc": "Show a screenshot or artwork across a dual-monitor desk setup and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "poster-wall-mockup",
    "name": "Poster Wall Mockup",
    "desc": "Hang poster art in a frame on a gallery wall mockup and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "tablet-mockup",
    "name": "Tablet Mockup",
    "desc": "Show a screenshot, ebook page or artwork on a tablet mockup and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "polaroid-frame",
    "name": "Polaroid Frame",
    "desc": "Drop a photo into a classic instant-film frame with a handwritten caption, date line and film look, then download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "instagram-story-mockup",
    "name": "Instagram Story Mockup",
    "desc": "Place artwork into a phone-sized Instagram story frame with progress bars, handle and reply box, then download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "ringtone-maker",
    "name": "Ringtone Maker",
    "desc": "Trim a song to a 15, 30 or 40 second phone ringtone with fade in and out, and export it as WAV.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "audio-equalizer",
    "name": "Audio Equalizer",
    "desc": "Apply low, mid and high shelf adjustments with presets like bass boost and podcast voice, then export WAV.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "caption-generator",
    "name": "Caption Generator",
    "desc": "Create caption options in warm, playful, short and question-hook tones from what your post is about.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "story-starter-generator",
    "name": "Story Starter Generator",
    "desc": "Generate eight story opening lines from a genre, hero, setting and one charged object.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "twitter-card-generator",
    "name": "Twitter Card Generator",
    "desc": "Generate Twitter / X card meta tags with a live preview and title and description length checks.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "team-picker",
    "name": "Team Picker",
    "desc": "Split a roster into balanced teams with a snake-style deal, then reshuffle, copy or download the split.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "fake-name-generator",
    "name": "Fake Name Generator",
    "desc": "Generate one complete fictional identity with reserved example email and 555 phone for test data.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "vintage-photo",
    "name": "Vintage Photo",
    "desc": "Apply an old-film look with fade, grain, vignette and warmth, using decade presets, and download a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "unicode-lookup",
    "name": "Unicode Lookup",
    "desc": "Look up Unicode characters by name, group or code point, with HTML entity and JavaScript escape.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "youtube-title-generator",
    "name": "YouTube Title Generator",
    "desc": "Generate ten YouTube title options from a topic and keyword, with character counts for truncation.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "subtract-days-from-date",
    "name": "Subtract Days From Date",
    "desc": "Count backwards from a date by days, weeks, months or years, with a business-days option and milestones.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "password-strength-checker",
    "name": "Password Strength Checker",
    "desc": "Score a password out of 100 with entropy, crack-time estimate and exact fixes, checked on your device only.",
    "category": "Security & Privacy",
    "module": "zp-devrel"
  },
  {
    "slug": "wifi-password-generator",
    "name": "Wi-Fi Password Generator",
    "desc": "Generate WPA-length Wi-Fi passphrases as memorable word phrases or fully random strings, 8 to 63 characters.",
    "category": "Security & Privacy",
    "module": "zp-devrel"
  },
  {
    "slug": "file-to-base64",
    "name": "File to Base64",
    "desc": "Convert any file to Base64 text or a data URI on your device, with 76-character wrapping for email and PEM.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "html-entity-reference",
    "name": "HTML Entity Reference",
    "desc": "Search HTML entities by name, description or character, with named, decimal and hexadecimal forms.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-column-stats",
    "name": "CSV Column Stats",
    "desc": "Profile each CSV column with filled, empty and unique counts plus min, max, average and sum for numbers.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "docx-to-html",
    "name": "DOCX to HTML",
    "desc": "Convert a Word .docx to clean semantic HTML with headings, lists and links kept, entirely on your device.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "email-qr-code",
    "name": "Email QR Code",
    "desc": "Make a QR code that opens a ready-to-send email with address, subject and message pre-filled, as a PNG.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "pdf-page-count",
    "name": "PDF Page Count",
    "desc": "Count a PDF's pages and see every page size, rotation, title and author without opening an editor.",
    "category": "Essential PDF",
    "module": "zp-devrel"
  },
  {
    "slug": "images-to-video",
    "name": "Images to Video",
    "desc": "Turn images into a slideshow WebM video in the browser, with seconds per image and 16:9, square or vertical sizes.",
    "category": "Audio & Video",
    "module": "zp-devrel"
  },
  {
    "slug": "docx-to-text",
    "name": "DOCX to Text",
    "desc": "Extract plain text from a Word .docx with paragraphs and line breaks kept, entirely on your device.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "text-to-docx",
    "name": "Text to DOCX",
    "desc": "Turn plain text into a real Word .docx with headings from # lines, generated on your device.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "compress-image-to-size",
    "name": "Compress Image to Size",
    "desc": "Compress an image to any exact KB target by searching JPEG quality first and resizing only if needed.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "image-grid-splitter",
    "name": "Image Grid Splitter",
    "desc": "Split an image into any rows by columns grid of equal PNG tiles, downloaded as a ZIP.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "code-playground",
    "name": "Code Playground",
    "desc": "Combined HTML, CSS and JavaScript playground with a live sandboxed preview and single-file export.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "pdf-form-fields",
    "name": "PDF Form Fields",
    "desc": "Inspect a PDF form's field names, types and values, and export the definitions as JSON.",
    "category": "Essential PDF",
    "module": "zp-devrel"
  },
  {
    "slug": "string-escape",
    "name": "String Escape",
    "desc": "Escape or unescape strings for JavaScript, JSON, SQL, HTML, URL, regex or shell in one tool.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "salary-converter",
    "name": "Salary Converter",
    "desc": "Convert salary between hourly, daily, weekly, monthly and annual with your real hours and paid weeks.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "csv-viewer",
    "name": "CSV Viewer",
    "desc": "Open a CSV as a searchable, sortable table, filter rows and download just the rows you see.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "bulk-find-and-replace",
    "name": "Bulk Find and Replace",
    "desc": "Apply many find-and-replace pairs in one pass, with a replacement count for every pair.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "beta-invite-code-generator",
    "name": "Beta Invite Code Generator",
    "desc": "Generate a batch of unique beta invite codes with a prefix, copyable or as a CSV download.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "accessibility-checklist",
    "name": "Accessibility Checklist",
    "desc": "A practical WCAG checklist by the four principles, with progress and Markdown export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "business-model-canvas",
    "name": "Business Model Canvas",
    "desc": "Map a business on the classic nine-block canvas and export it as Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "calendar-analyzer",
    "name": "Calendar Analyzer",
    "desc": "Parse an .ics calendar export to see meeting hours, people-hours, longest meeting and busiest day.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
   },
  {
    "slug": "ad-budget-planner",
    "name": "Ad Budget Planner",
    "desc": "Split a monthly ad budget across channels and forecast clicks, conversions and blended cost per acquisition.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "a-b-test-plan-template",
    "name": "A/B Test Plan Template",
    "desc": "Write a complete experiment plan with hypothesis, guardrail, sample size, run time and decision rule.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "bank-statement-categorizer",
    "name": "Bank Statement Categorizer",
    "desc": "Paste statement lines and sort them into income, food, shopping, transport and more, with period totals.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "canned-responses-library",
    "name": "Canned Responses Library",
    "desc": "Keep reusable replies with fill-in variables, pick one, fill the blanks and copy the finished message.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "competitor-comparison-table",
    "name": "Competitor Comparison Table",
    "desc": "Build a feature-by-feature comparison grid against rivals and export it as a Markdown table.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "cold-email-checker",
    "name": "Cold Email Checker",
    "desc": "Score a cold email on subject, length, personalization, ask, links and spam-trigger words before sending.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "cold-email-sequence-builder",
    "name": "Cold Email Sequence Builder",
    "desc": "Build a multi-step cold email sequence with send days, subjects and fill-in personalisation for every step.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "build-in-public-card-maker",
    "name": "Build in Public Card Maker",
    "desc": "Turn a milestone metric into a 1200 \u00d7 630 shareable card for X and LinkedIn, downloadable as SVG.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "team-capacity-planner",
    "name": "Team Capacity Planner",
    "desc": "Work out real focus-hour capacity from team size, hours and focus percent, against planned work.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "changelog-page-generator",
    "name": "Changelog Page Generator",
    "desc": "Turn release entries into a standalone changelog HTML page grouped by version, ready to host anywhere.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "link-preview-simulator",
    "name": "Link Preview Simulator",
    "desc": "Preview how a link unfurls on X, LinkedIn, Slack and WhatsApp, with each platform's truncation applied.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "line-tools",
    "name": "Line Tools",
    "desc": "Clean a list in one pipeline: trim, remove empties and duplicates, sort, reverse and number lines.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "enps-calculator",
    "name": "eNPS Calculator",
    "desc": "Employee Net Promoter Score by team from promoters, passives and detractors, with response rates and CSV export.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "bootstrapped-vs-vc-outcome",
    "name": "Bootstrapped vs VC Outcome",
    "desc": "Compare founder take-home bootstrapping at 100% against a VC exit at diluted ownership, with the break-even exit.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "avatar-maker",
    "name": "Avatar Maker",
    "desc": "Make a clean initials avatar in circle, rounded or square shape and download it as a sharp SVG at any size.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "remove-empty-rows",
    "name": "Remove Empty Rows",
    "desc": "Remove fully empty rows and columns from a CSV, keeping every row and column that holds even one value.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "html-to-text",
    "name": "HTML to Text",
    "desc": "Convert HTML to readable plain text keeping paragraphs, list dashes and link URLs, with scripts and styles dropped.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "toggle-case-converter",
    "name": "Toggle Case Converter",
    "desc": "Convert text to alternating toggle case or flip every letter's case, keeping spaces and punctuation in place.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "ad-metrics-calculator",
    "name": "Ad Metrics Calculator",
    "desc": "Read a finished campaign as one funnel: CTR, CPC, CPM, conversion rate, cost per conversion and ROAS from actual results.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "churn-calculator",
    "name": "Churn Calculator",
    "desc": "Customer churn, revenue churn, gross and net revenue retention from one period of churn, contraction and expansion.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "lorem-sentences-generator",
    "name": "Lorem Sentences Generator",
    "desc": "Placeholder lorem ipsum by exact sentence count, with a seed so the same text comes back for screenshots and tests.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "random-token-generator",
    "name": "Random Token Generator",
    "desc": "Batch crypto-random tokens in base64url, hex, alphanumeric or numeric format, with prefix and entropy per token.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "social-post-formatter",
    "name": "Social Post Formatter",
    "desc": "Clean a draft post for X, LinkedIn and Instagram: hashtags gathered to the end and length checked against each limit.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "readability-improver",
    "name": "Readability Improver",
    "desc": "Flag long and passive sentences one by one and swap heavy words for plain ones in an improved draft.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "bingo-card-generator",
    "name": "Bingo Card Generator",
    "desc": "Printable 5x5 bingo cards from your own word list or classic 1-75 numbers, every card different, free centre.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "clip-path-generator",
    "name": "CSS Clip-Path Generator",
    "desc": "Hexagon, arrow, star, circle and more shapes as one CSS clip-path line, with live preview and copyable CSS.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "css-grid-generator",
    "name": "CSS Grid Generator",
    "desc": "Columns, rows and gap into copyable CSS grid code with matching HTML cells and a responsive minimum cell width.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "css-loader-generator",
    "name": "CSS Loader Generator",
    "desc": "Pure-CSS loading spinners - ring, bouncing dots, bars or pulse - sized and coloured, keyframes included.",
    "category": "CSS & Color Design",
    "module": "zp-devrel"
  },
  {
    "slug": "late-fee-calculator",
    "name": "Late Fee Calculator",
    "desc": "Flat fee plus monthly interest on a late invoice after the grace period, with the cost of each extra day.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "recipe-scaler",
    "name": "Recipe Scaler",
    "desc": "Scale ingredient quantities between serving counts, fractions kept as kitchen fractions, other lines untouched.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "bingo-caller",
    "name": "Bingo Caller",
    "desc": "Call a 1-75 bingo game: seeded draws that never repeat, last call announced, full B-I-N-G-O board of called numbers.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "secret-santa-generator",
    "name": "Secret Santa Generator",
    "desc": "Pair givers and receivers so nobody draws themselves or an excluded partner, with a seed for a fresh draw.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "oven-temperature-converter",
    "name": "Oven Temperature Converter",
    "desc": "Convert oven temperatures between Celsius, Fahrenheit, fan oven and gas mark, with the full gas-mark chart.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "shoe-size-converter",
    "name": "Shoe Size Converter",
    "desc": "Convert US shoe sizes to UK and EU with foot length in centimetres, men's and women's charts included.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "percent-error-calculator",
    "name": "Percent Error Calculator",
    "desc": "Percent error of a measured value against the accepted value, absolute error and high/low direction with working.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "compare-two-lists",
    "name": "Compare Two Lists",
    "desc": "What is in both lists and what is only in one - case-insensitive, duplicates and order ignored.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "rock-paper-scissors",
    "name": "Rock Paper Scissors",
    "desc": "Play rock paper scissors against the computer with queued throws, a running score and a seed that replays the same game.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "determinant-calculator",
    "name": "Determinant Calculator",
    "desc": "Determinant of a 2x2 to 5x5 square matrix by cofactor expansion, with the singular-matrix check.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "sig-fig-calculator",
    "name": "Significant Figures Calculator",
    "desc": "Count significant figures exactly as written and round a measurement to the number of figures you need.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "scientific-notation-converter",
    "name": "Scientific Notation Converter",
    "desc": "Convert between decimal, scientific, E and engineering notation, in both directions.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "rounding-calculator",
    "name": "Rounding Calculator",
    "desc": "Round to decimal places or the nearest ten, hundred or thousand in half-up, half-to-even, floor, ceiling and truncation modes.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "system-of-equations-calculator",
    "name": "System of Equations Calculator",
    "desc": "Solve two or three linear equations at once by elimination, with the no-unique-solution check.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "apr-calculator",
    "name": "APR Calculator",
    "desc": "True APR of a loan with upfront fees included, monthly payment and total cost of credit.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "capital-gains-tax-calculator",
    "name": "Capital Gains Tax Calculator",
    "desc": "Gain on a sale with short-term and long-term tax rates, tax owed and after-tax proceeds.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "decimal-to-fraction",
    "name": "Decimal to Fraction",
    "desc": "Exact fraction in lowest terms from a decimal, mixed-number form, repeating decimals included.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "derivative-calculator",
    "name": "Derivative Calculator",
    "desc": "Differentiate a polynomial with the power rule and read the tangent slope at any x.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "engagement-rate-calculator",
    "name": "Engagement Rate Calculator",
    "desc": "Social engagement rate by followers and by reach from likes, comments, shares and saves.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "stock-average-calculator",
    "name": "Stock Average Calculator",
    "desc": "Weighted average cost per share across multiple buys, with profit or loss at the current price.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "integral-calculator",
    "name": "Integral Calculator",
    "desc": "Integrate a polynomial term by term and evaluate the definite integral between two limits.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "401k-calculator",
    "name": "401(k) Calculator",
    "desc": "Project a 401(k) balance with your contribution and the employer match up to its cap.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "roth-ira-calculator",
    "name": "Roth IRA Calculator",
    "desc": "Project a Roth IRA from monthly contributions, with the pre-tax equivalent for comparison.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "variance-calculator",
    "name": "Variance Calculator",
    "desc": "Population and sample variance with standard deviation and the full squared-deviation working.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "paycheck-calculator",
    "name": "Paycheck Calculator",
    "desc": "Take-home pay per paycheck from annual salary, withholding percent and other deductions.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "pay-stub-generator",
    "name": "Pay Stub Generator",
    "desc": "Make a clean pay stub with gross, withholding, deductions, net and year-to-date totals.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "matrix-calculator",
    "name": "Matrix Calculator",
    "desc": "Add, subtract and multiply matrices, plus transpose, determinant and inverse up to 3x3.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "graphing-calculator",
    "name": "Graphing Calculator",
    "desc": "Plot y as a function of x with trig, log and power functions, over any x range.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "cube-root-calculator",
    "name": "Cube Root Calculator",
    "desc": "Cube root of any number including negatives, with perfect-cube check and nearest cubes.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "square-root-calculator",
    "name": "Square Root Calculator",
    "desc": "Square root with simplified radical form and the nearest perfect squares.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "equation-solver",
    "name": "Equation Solver",
    "desc": "Solve a linear equation a x + b = c x + d step by step with the check.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "volume-calculator",
    "name": "Volume Calculator",
    "desc": "Volume of a box, sphere, cylinder, cone, pyramid or capsule, also in litres and gallons.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "area-calculator",
    "name": "Area Calculator",
    "desc": "Area of a rectangle, circle, triangle, trapezoid, ellipse or parallelogram, also in square metres and feet.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "cd-calculator",
    "name": "CD Calculator",
    "desc": "Certificate of deposit maturity value, APY and early-withdrawal penalty for any term and compounding.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "harvard-referencing-generator",
    "name": "Harvard Referencing Generator",
    "desc": "Harvard author-date reference for a book, journal article or web page, with in-text citations.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "student-loan-calculator",
    "name": "Student Loan Calculator",
    "desc": "Student loan repayment with in-school interest accrual for unsubsidized loans, capitalised into the balance.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "test-data-generator",
    "name": "Test Data Generator",
    "desc": "Seeded fake rows (name, email, city, age, signup date) as CSV or JSON for reproducible tests.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "todo-list",
    "name": "Todo List",
    "desc": "A simple to-do list in your browser: add, tick off, delete and copy tasks as plain text.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "habit-tracker",
    "name": "Habit Tracker",
    "desc": "Tick daily habits across the week, see streaks and copy the week as text. Saved in your browser.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "goal-tracker",
    "name": "Goal Tracker",
    "desc": "Set a target, log progress and see the daily pace needed to finish each goal on time.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "daily-planner",
    "name": "Daily Planner",
    "desc": "Plan the day in time blocks, tick them off as you go and copy the plan as plain text.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "weekly-planner",
    "name": "Weekly Planner",
    "desc": "One focus per day for the week ahead plus your top priority, copyable as plain text.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "checklist-maker",
    "name": "Checklist Maker",
    "desc": "Build a checklist from a packing, moving, grocery or launch template and export it as Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "online-sticky-notes",
    "name": "Online Sticky Notes",
    "desc": "A board of colour-coded sticky notes in your browser for quick reminders, copyable as text.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "mind-map-maker",
    "name": "Mind Map Maker",
    "desc": "Turn an indented outline into a mind map with branches and sub-branches, exportable as Markdown.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "would-you-rather",
    "name": "Would You Rather",
    "desc": "Would-you-rather questions by category with tap-to-vote percentages, copyable to share.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "sgpa-to-cgpa",
    "name": "SGPA to CGPA Calculator",
    "desc": "Convert semester SGPAs to overall CGPA, credit-weighted or simple average, with approximate percentage.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "weighted-gpa-calculator",
    "name": "Weighted GPA Calculator",
    "desc": "Weighted GPA with Honors +0.5 and AP/IB +1.0 bonuses, shown next to your unweighted GPA.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "cumulative-gpa-calculator",
    "name": "Cumulative GPA Calculator",
    "desc": "Project your cumulative GPA after this term from your current GPA, credits and expected grades.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "json-repair",
    "name": "JSON Repair",
    "desc": "Fix broken JSON: trailing commas, single quotes, unquoted keys, comments and Python literals.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "social-media-image-sizes",
    "name": "Social Media Image Sizes",
    "desc": "Recommended image dimensions for Instagram, Facebook, X, LinkedIn, YouTube, TikTok and Open Graph, filterable and copyable.",
    "category": "Image & Design",
    "module": "zp-devrel"
  },
  {
    "slug": "days-until-holidays",
    "name": "Days Until Holidays",
    "desc": "Countdown to Christmas, Easter, Halloween, Thanksgiving, Valentine's Day and New Year, nearest first, from today.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "weighted-grade-calculator",
    "name": "Weighted Grade Calculator",
    "desc": "Final grade from category scores and syllabus weights, with a points breakdown and letter grade.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "remove-text-formatting",
    "name": "Remove Text Formatting",
    "desc": "Strip Markdown and HTML formatting to clean plain text, keeping the words and paragraph breaks.",
    "category": "Text & Markdown",
    "module": "zp-devrel"
  },
  {
    "slug": "percentage-to-cgpa",
    "name": "Percentage to CGPA Calculator",
    "desc": "Convert percentage back to 10-point CGPA and 4.0 GPA with CBSE and other common formulas.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "investment-calculator",
    "name": "Investment Calculator",
    "desc": "Growth of an upfront amount plus monthly investments with monthly compounding and a year-by-year table.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "htaccess-generator",
    "name": "htaccess Generator",
    "desc": "Build an Apache .htaccess file with HTTPS and www redirects, gzip, caching, security headers and SPA fallback.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "nginx-config-generator",
    "name": "Nginx Config Generator",
    "desc": "Generate an Nginx server block for a static site or reverse proxy, with HTTPS, www redirect, gzip and security headers.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "license-generator",
    "name": "License Generator",
    "desc": "Generate a ready-to-commit LICENSE file: MIT, ISC, BSD 2-Clause, Unlicense or the Apache 2.0 notice, with your name and year.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "resignation-letter-generator",
    "name": "Resignation Letter Generator",
    "desc": "Write a clean resignation letter in a professional, grateful or short tone, with an optional handover paragraph.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "rent-receipt-generator",
    "name": "Rent Receipt Generator",
    "desc": "Generate a monthly rent receipt for HRA claims with the amount in words and an optional landlord PAN line.",
    "category": "Business & Collab",
    "module": "zp-devrel"
  },
  {
    "slug": "epf-calculator",
    "name": "EPF Calculator",
    "desc": "Project your Employees Provident Fund balance with the employee and employer split, EPS pension share and yearly wage hikes.",
    "category": "Calculators & Time",
    "module": "zp-devrel"
  },
  {
    "slug": "dockerfile-generator",
    "name": "Dockerfile Generator",
    "desc": "Generate a production Dockerfile for Node, Python, Go or a static site, with a slim base image, non-root user and healthcheck.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "docker-compose-generator",
    "name": "Docker Compose Generator",
    "desc": "Generate a docker-compose.yml for your app with Postgres, MySQL or Redis, named volumes, restart policy and a database healthcheck.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "systemd-service-generator",
    "name": "systemd Service Generator",
    "desc": "Generate a systemd service unit with restart policy, environment file and sandbox hardening, plus install commands.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "github-actions-generator",
    "name": "GitHub Actions Generator",
    "desc": "Generate a GitHub Actions CI workflow for Node, Python or Go with cached setup, install, build and test steps.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "editorconfig-generator",
    "name": "EditorConfig Generator",
    "desc": "Generate an .editorconfig with indentation, line endings and whitespace rules, including Markdown and Makefile exceptions.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "tsconfig-generator",
    "name": "tsconfig Generator",
    "desc": "Generate a tsconfig.json with strict mode, bundler module resolution, JSON imports and an optional @/ path alias.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "makefile-generator",
    "name": "Makefile Generator",
    "desc": "Generate a Makefile with install, dev, build, test and lint targets for Node, Python, Go or Rust, with real tab indentation.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "prettier-config-generator",
    "name": "Prettier Config Generator",
    "desc": "Generate a .prettierrc.json with print width, indentation, quotes, semicolons and trailing-comma style.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "eslint-config-generator",
    "name": "ESLint Config Generator",
    "desc": "Generate a modern flat eslint.config.js for React, Vue, Next.js or plain JavaScript, with TypeScript and Prettier support.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "gitattributes-generator",
    "name": ".gitattributes Generator",
    "desc": "Generate a .gitattributes that normalizes line endings, marks binary files and adds LFS and Linguist rules.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "kubernetes-deployment-generator",
    "name": "Kubernetes Deployment Generator",
    "desc": "Generate a Kubernetes Deployment, Service and Ingress manifest with health probes, replicas and resource limits.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "gitlab-ci-generator",
    "name": "GitLab CI Generator",
    "desc": "Generate a .gitlab-ci.yml pipeline for Node, Python or Go with test, build and deploy stages and dependency caching.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "apache-config-generator",
    "name": "Apache Config Generator",
    "desc": "Generate an Apache virtual host for a static site or reverse proxy, with HTTPS redirect and Let's Encrypt paths.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "caddyfile-generator",
    "name": "Caddyfile Generator",
    "desc": "Generate a Caddyfile for a static site or reverse proxy with automatic HTTPS, compression and a www redirect.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "vite-config-generator",
    "name": "Vite Config Generator",
    "desc": "Generate a vite.config.ts with the React, Vue or Svelte plugin, an @ path alias and an /api dev proxy.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "tailwind-config-generator",
    "name": "Tailwind Config Generator",
    "desc": "Generate a Tailwind v3 config or v4 CSS-first theme with your brand color, font and dark-mode strategy.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "dependabot-config-generator",
    "name": "Dependabot Config Generator",
    "desc": "Generate a .github/dependabot.yml for npm, GitHub Actions, Docker and pip with grouped minor updates.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "codeowners-generator",
    "name": "CODEOWNERS Generator",
    "desc": "Generate a CODEOWNERS file that routes frontend, backend, docs and infrastructure reviews to the right teams.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "webpack-config-generator",
    "name": "Webpack Config Generator",
    "desc": "Generate a webpack 5 config with framework loaders, hashed output, an @ alias and a hot-reload dev server.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "babel-config-generator",
    "name": "Babel Config Generator",
    "desc": "Generate a Babel config with preset-env browser targets, React and TypeScript presets and core-js polyfills.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "jest-config-generator",
    "name": "Jest Config Generator",
    "desc": "Generate a Jest config for jsdom or Node with ts-jest, an @ alias and coverage thresholds.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "playwright-config-generator",
    "name": "Playwright Config Generator",
    "desc": "Generate a Playwright config with Chromium, Firefox and WebKit projects, CI retries and traces on failure.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "rollup-config-generator",
    "name": "Rollup Config Generator",
    "desc": "Generate a Rollup library config in ES module, CommonJS or UMD format with TypeScript and terser.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "pm2-config-generator",
    "name": "PM2 Config Generator",
    "desc": "Generate a PM2 ecosystem.config.js with cluster instances, memory restart limit, logs and production env.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "cypress-config-generator",
    "name": "Cypress Config Generator",
    "desc": "Generate a Cypress config for e2e or component tests with viewport, retries, video and failure screenshots.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "vitest-config-generator",
    "name": "Vitest Config Generator",
    "desc": "Generate a Vitest config with test environment, globals, an @ alias and v8 coverage thresholds.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "storybook-config-generator",
    "name": "Storybook Config Generator",
    "desc": "Generate a Storybook main config with framework, story globs, addons and autodocs.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "nextjs-config-generator",
    "name": "Next.js Config Generator",
    "desc": "Generate a Next.js config with standalone or static-export output, image hosts and strict mode.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "nuxt-config-generator",
    "name": "Nuxt Config Generator",
    "desc": "Generate a Nuxt config with SSR, devtools, Tailwind or Pinia modules and a public API base.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "svelte-config-generator",
    "name": "SvelteKit Config Generator",
    "desc": "Generate a SvelteKit config with deployment adapter, path aliases and CSRF origin checking.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "astro-config-generator",
    "name": "Astro Config Generator",
    "desc": "Generate an Astro config with site URL, static or server output, adapter and integrations.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "vercel-config-generator",
    "name": "Vercel Config Generator",
    "desc": "Generate a vercel.json with framework preset, SPA rewrite, clean URLs and asset caching.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "netlify-config-generator",
    "name": "Netlify Config Generator",
    "desc": "Generate a netlify.toml with build command, publish directory, SPA redirect and caching.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "firebase-config-generator",
    "name": "Firebase Config Generator",
    "desc": "Generate a firebase.json with Hosting, SPA rewrite, clean URLs and Firestore or Storage rules.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "postcss-config-generator",
    "name": "PostCSS Config Generator",
    "desc": "Generate a PostCSS config with Tailwind, Autoprefixer, nesting and production minification.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "stylelint-config-generator",
    "name": "Stylelint Config Generator",
    "desc": "Generate a Stylelint config with standard presets, kebab-case classes and nesting limits.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "gatsby-config-generator",
    "name": "Gatsby Config Generator",
    "desc": "Generate a gatsby-config.js with site metadata, image, sitemap, manifest and offline plugins.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "hugo-config-generator",
    "name": "Hugo Config Generator",
    "desc": "Generate a hugo.toml with base URL, theme, taxonomies, highlighting and RSS outputs.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "jekyll-config-generator",
    "name": "Jekyll Config Generator",
    "desc": "Generate a Jekyll _config.yml with theme, permalink style and feed, SEO and sitemap plugins.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "eleventy-config-generator",
    "name": "Eleventy Config Generator",
    "desc": "Generate an eleventy.config.js with folders, template formats, passthrough assets and dev server.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "docusaurus-config-generator",
    "name": "Docusaurus Config Generator",
    "desc": "Generate a docusaurus.config.js with title, baseUrl, GitHub Pages names and the classic preset.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "mkdocs-config-generator",
    "name": "MkDocs Config Generator",
    "desc": "Generate an mkdocs.yml with Material theme, palette, search plugin and Markdown extensions.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "angular-config-generator",
    "name": "Angular Config Generator",
    "desc": "Generate an angular.json with application builder, budgets, dev-server targets and optional SSR.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "remix-config-generator",
    "name": "Remix Config Generator",
    "desc": "Generate a Remix vite.config.ts with the Remix plugin, path aliases, Tailwind and SSR options.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "terraform-config-generator",
    "name": "Terraform Config Generator",
    "desc": "Generate a Terraform main.tf with provider pins and a starter VM for AWS, Google Cloud or Azure.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "ansible-playbook-generator",
    "name": "Ansible Playbook Generator",
    "desc": "Generate an Ansible playbook.yml with apt, nginx, Docker and UFW firewall tasks.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "vagrantfile-generator",
    "name": "Vagrantfile Generator",
    "desc": "Generate a Vagrantfile with base box, port forwarding, VirtualBox resources and provisioning.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "fly-toml-generator",
    "name": "Fly.io Config Generator",
    "desc": "Generate a fly.toml with HTTP service, health check, auto-stop machines and VM size.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "railway-config-generator",
    "name": "Railway Config Generator",
    "desc": "Generate a railway.toml with builder, build and start commands, healthcheck and restart policy.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "render-yaml-generator",
    "name": "Render YAML Generator",
    "desc": "Generate a render.yaml Blueprint web service with runtime, plan, region and health check.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "procfile-generator",
    "name": "Procfile Generator",
    "desc": "Generate a Heroku-style Procfile with web, worker and release-phase processes.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "helm-chart-generator",
    "name": "Helm Chart Generator",
    "desc": "Generate a Helm Chart.yaml with version, app version, kube constraint and optional Redis dependency.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "kustomize-generator",
    "name": "Kustomize Generator",
    "desc": "Generate a kustomization.yaml with namespace, name prefix, image tag, replicas and ConfigMap.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "pulumi-config-generator",
    "name": "Pulumi Config Generator",
    "desc": "Generate a Pulumi.yaml with project name, language runtime and default cloud region.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "circleci-config-generator",
    "name": "CircleCI Config Generator",
    "desc": "Generate a CircleCI 2.1 config with Docker executor, dependency cache and test results.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "travis-ci-generator",
    "name": "Travis CI Generator",
    "desc": "Generate a .travis.yml with language version, cache, install and test commands.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "azure-pipelines-generator",
    "name": "Azure Pipelines Generator",
    "desc": "Generate an azure-pipelines.yml with Node setup, install, test, build and artifacts.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "bitbucket-pipelines-generator",
    "name": "Bitbucket Pipelines Generator",
    "desc": "Generate a bitbucket-pipelines.yml with Docker image, cache, test and build steps.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "jenkinsfile-generator",
    "name": "Jenkinsfile Generator",
    "desc": "Generate a declarative Jenkinsfile with Node tool, install, test and build stages.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "drone-ci-generator",
    "name": "Drone CI Generator",
    "desc": "Generate a .drone.yml Docker pipeline with branch trigger, cache, install and test steps.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "buildkite-pipeline-generator",
    "name": "Buildkite Pipeline Generator",
    "desc": "Generate a Buildkite pipeline.yml with Docker plugin step, branch filter and artifacts.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "appveyor-config-generator",
    "name": "AppVeyor Config Generator",
    "desc": "Generate an appveyor.yml with build image, Node version, cache, install and test scripts.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "woodpecker-ci-generator",
    "name": "Woodpecker CI Generator",
    "desc": "Generate a .woodpecker.yml with event and branch conditions plus install and test steps.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "concourse-pipeline-generator",
    "name": "Concourse Pipeline Generator",
    "desc": "Generate a Concourse pipeline.yml with a git resource and a test task in a registry image.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "gitpod-config-generator",
    "name": "Gitpod Config Generator",
    "desc": "Generate a .gitpod.yml with workspace image, init and start tasks, port and prebuilds.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "devcontainer-generator",
    "name": "Devcontainer Generator",
    "desc": "Generate a devcontainer.json with image, forwarded port, post-create command and extensions.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "tekton-pipeline-generator",
    "name": "Tekton Pipeline Generator",
    "desc": "Generate a Tekton Pipeline YAML with a source workspace and a test task in your image.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "argo-workflows-generator",
    "name": "Argo Workflows Generator",
    "desc": "Generate an Argo Workflows Workflow YAML with a container install and test template.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "skaffold-generator",
    "name": "Skaffold Generator",
    "desc": "Generate a skaffold.yaml with Docker build, kubectl deploy and port forwarding.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "tiltfile-generator",
    "name": "Tiltfile Generator",
    "desc": "Generate a Tiltfile with docker_build, k8s_yaml and port forwarding.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "garden-config-generator",
    "name": "Garden Config Generator",
    "desc": "Generate a garden.yml project with Kubernetes provider and container Deploy action.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "devspace-generator",
    "name": "DevSpace Generator",
    "desc": "Generate a devspace.yaml with image build, sync, port forwarding and dev terminal.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "flux-kustomization-generator",
    "name": "Flux Kustomization Generator",
    "desc": "Generate Flux GitRepository and Kustomization YAML with branch, path, namespace and prune.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "argocd-application-generator",
    "name": "Argo CD Application Generator",
    "desc": "Generate an Argo CD Application YAML with repo, path, namespace and automated sync.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "waypoint-hcl-generator",
    "name": "Waypoint HCL Generator",
    "desc": "Generate a waypoint.hcl with Docker build, registry image and Kubernetes deploy port.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "earthfile-generator",
    "name": "Earthfile Generator",
    "desc": "Generate an Earthfile with base image, install, test and build targets.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "dagger-pipeline-generator",
    "name": "Dagger Pipeline Generator",
    "desc": "Generate a Dagger Python pipeline that runs install and test in a container.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "bazel-build-generator",
    "name": "Bazel BUILD Generator",
    "desc": "Generate a Bazel BUILD file with a Python binary, library and test targets.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "packer-template-generator",
    "name": "Packer Template Generator",
    "desc": "Generate a Packer HCL template for an Amazon EBS AMI with region, instance type and provisioner.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "nomad-job-generator",
    "name": "Nomad Job Generator",
    "desc": "Generate a Nomad job spec running a Docker image as a service with a health check.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "keda-scaledobject-generator",
    "name": "KEDA ScaledObject Generator",
    "desc": "Generate a KEDA ScaledObject that autoscales a Deployment on CPU utilisation.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "cert-manager-certificate-generator",
    "name": "cert-manager Certificate Generator",
    "desc": "Generate a cert-manager Certificate YAML with DNS name, ClusterIssuer and TLS secret.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "prometheus-config-generator",
    "name": "Prometheus Config Generator",
    "desc": "Generate a prometheus.yml scrape config with job, target, interval and metrics path.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "grafana-dashboard-generator",
    "name": "Grafana Dashboard Generator",
    "desc": "Generate importable Grafana dashboard JSON with a PromQL time-series panel and up stat.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "consul-config-generator",
    "name": "Consul Config Generator",
    "desc": "Generate a Consul agent HCL config registering a service with an HTTP health check.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "vault-policy-generator",
    "name": "Vault Policy Generator",
    "desc": "Generate a Vault ACL policy with read-only KV access and token self-renewal.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "alertmanager-config-generator",
    "name": "Alertmanager Config Generator",
    "desc": "Generate an Alertmanager YAML routing grouped alerts to email with inhibition rules.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "loki-config-generator",
    "name": "Loki Config Generator",
    "desc": "Generate a Grafana Loki YAML with S3 storage, TSDB schema and retention.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "vector-config-generator",
    "name": "Vector Config Generator",
    "desc": "Generate a Vector TOML pipeline tailing logs and shipping JSON to Loki.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "envoy-config-generator",
    "name": "Envoy Config Generator",
    "desc": "Generate an Envoy YAML listener and cluster routing to an upstream service.",
    "category": "Developer & Data",
    "module": "zp-devrel"  },
  {
    "slug": "mimir-config-generator",
    "name": "Mimir Config Generator",
    "desc": "Generate a Grafana Mimir YAML with S3 blocks storage and compactor retention.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "promtail-config-generator",
    "name": "Promtail Config Generator",
    "desc": "Generate a Promtail YAML tailing a log path and shipping labelled entries to Loki.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "fluent-bit-config-generator",
    "name": "Fluent Bit Config Generator",
    "desc": "Generate a Fluent Bit config tailing JSON logs and forwarding tagged records.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "haproxy-config-generator",
    "name": "HAProxy Config Generator",
    "desc": "Generate an HAProxy config with HTTP frontend, round-robin backend and health checks.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "traefik-config-generator",
    "name": "Traefik Config Generator",
    "desc": "Generate a Traefik file-provider dynamic config with host routing, TLS and health checks.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "istio-virtualservice-generator",
    "name": "Istio VirtualService Generator",
    "desc": "Generate an Istio VirtualService YAML routing a host to a service with retries.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "kong-config-generator",
    "name": "Kong Config Generator",
    "desc": "Generate a Kong declarative YAML routing a host and path to an upstream with rate limiting.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "fluentd-config-generator",
    "name": "Fluentd Config Generator",
    "desc": "Generate a Fluentd config tailing JSON logs and forwarding tagged records with a file buffer.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "filebeat-config-generator",
    "name": "Filebeat Config Generator",
    "desc": "Generate a Filebeat YAML harvesting log files into an Elasticsearch service index.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "opentelemetry-collector-generator",
    "name": "OpenTelemetry Collector Generator",
    "desc": "Generate an OpenTelemetry Collector YAML receiving OTLP traces, metrics and logs.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "tempo-config-generator",
    "name": "Tempo Config Generator",
    "desc": "Generate a Grafana Tempo YAML receiving OTLP traces with S3 block storage and retention.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "thanos-config-generator",
    "name": "Thanos Config Generator",
    "desc": "Generate a Thanos S3 object-store YAML with sidecar, store and compactor commands.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "alloy-config-generator",
    "name": "Grafana Alloy Config Generator",
    "desc": "Generate a Grafana Alloy River config scraping Prometheus targets and remote-writing metrics.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "pyroscope-config-generator",
    "name": "Pyroscope Config Generator",
    "desc": "Generate a Grafana Pyroscope YAML with S3 storage and retention for continuous profiling.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "jaeger-config-generator",
    "name": "Jaeger Config Generator",
    "desc": "Generate a Jaeger all-in-one config receiving OTLP traces with Badger storage and retention.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "redis-config-generator",
    "name": "Redis Config Generator",
    "desc": "Generate a redis.conf with AOF persistence, maxmemory eviction and a requirepass placeholder.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "kafka-config-generator",
    "name": "Kafka Config Generator",
    "desc": "Generate a Kafka KRaft server.properties with listeners, log retention and replication defaults.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "elasticsearch-config-generator",
    "name": "Elasticsearch Config Generator",
    "desc": "Generate an elasticsearch.yml single-node config with heap notes, data path and security toggles.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "postgresql-config-generator",
    "name": "PostgreSQL Config Generator",
    "desc": "Generate a postgresql.conf with listen address, shared buffers, connections and WAL settings.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "mysql-config-generator",
    "name": "MySQL Config Generator",
    "desc": "Generate a my.cnf with InnoDB buffer pool, connections, binary logging and slow-query settings.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "mongodb-config-generator",
    "name": "MongoDB Config Generator",
    "desc": "Generate a mongod.conf YAML with bind IP, replica set, WiredTiger cache and authorization.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "rabbitmq-config-generator",
    "name": "RabbitMQ Config Generator",
    "desc": "Generate a rabbitmq.conf with AMQP and management ports, memory watermark and disk limits.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "nats-config-generator",
    "name": "NATS Config Generator",
    "desc": "Generate a nats-server.conf with client and monitoring ports and JetStream storage.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "etcd-config-generator",
    "name": "etcd Config Generator",
    "desc": "Generate an etcd config YAML with client and peer URLs, data directory and compaction retention.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "cassandra-config-generator",
    "name": "Cassandra Config Generator",
    "desc": "Generate a cassandra.yaml with cluster name, native transport port, seeds and data directories.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "clickhouse-config-generator",
    "name": "ClickHouse Config Generator",
    "desc": "Generate a ClickHouse config.xml with HTTP and native ports, data path and memory limits.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "memcached-config-generator",
    "name": "Memcached Config Generator",
    "desc": "Generate a memcached.conf with memory limit, port, max connections and thread count.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "varnish-config-generator",
    "name": "Varnish Config Generator",
    "desc": "Generate a Varnish VCL with a backend, cache TTL, grace period and health probe.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "squid-config-generator",
    "name": "Squid Config Generator",
    "desc": "Generate a squid.conf forward-proxy config with port, cache directory and ACLs.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "wireguard-config-generator",
    "name": "WireGuard Config Generator",
    "desc": "Generate a WireGuard wg0.conf with interface address, listen port and a peer block.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "openvpn-config-generator",
    "name": "OpenVPN Config Generator",
    "desc": "Generate an OpenVPN server.conf with port, tunnel subnet, DNS push and keepalive.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "postfix-config-generator",
    "name": "Postfix Config Generator",
    "desc": "Generate a Postfix main.cf with hostname, domain, relay networks and message size limit.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "dovecot-config-generator",
    "name": "Dovecot Config Generator",
    "desc": "Generate a Dovecot dovecot.conf with IMAP/POP3 protocols, Maildir location and TLS.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "bind9-config-generator",
    "name": "BIND9 Config Generator",
    "desc": "Generate a BIND9 named.conf.options with forwarders, listen networks and recursion ACL.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "isc-dhcp-config-generator",
    "name": "ISC DHCP Config Generator",
    "desc": "Generate an ISC dhcpd.conf with subnet, address pool, gateway and DNS servers.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "fail2ban-config-generator",
    "name": "Fail2ban Config Generator",
    "desc": "Generate a Fail2ban jail.local with ban time, retry limit, find time and ignored IPs.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "ssh-config-generator",
    "name": "SSH Config Generator",
    "desc": "Generate an SSH client config Host block with alias, hostname, user, port and keepalive.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "ufw-config-generator",
    "name": "UFW Config Generator",
    "desc": "Generate a UFW setup script with default-deny incoming, rate-limited SSH, web ports and a trusted-network app port.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "iptables-config-generator",
    "name": "iptables Config Generator",
    "desc": "Generate an iptables rules.v4 (iptables-restore format) with default DROP, rate-limited SSH and web ports.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "nftables-config-generator",
    "name": "nftables Config Generator",
    "desc": "Generate an nftables.conf inet table with drop policy, rate-limited SSH, web ports and a trusted-network app port.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "chrony-config-generator",
    "name": "Chrony Config Generator",
    "desc": "Generate a chrony.conf NTP config with pool sources, client allow network, makestep and RTC sync.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "logrotate-config-generator",
    "name": "Logrotate Config Generator",
    "desc": "Generate a logrotate stanza with frequency, rotation count, size trigger and compression.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "systemd-timer-generator",
    "name": "systemd Timer Generator",
    "desc": "Generate a systemd .timer unit with calendar schedule, randomized delay and persistence.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "supervisor-config-generator",
    "name": "Supervisor Config Generator",
    "desc": "Generate a Supervisor program config with command, user, process count and log files.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "rsyslog-config-generator",
    "name": "rsyslog Config Generator",
    "desc": "Generate an rsyslog forwarding rule with facility filter, remote host and disk-assisted queue.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "samba-config-generator",
    "name": "Samba Config Generator",
    "desc": "Generate a Samba smb.conf share with group write access and trusted-network restriction.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "dnsmasq-config-generator",
    "name": "dnsmasq Config Generator",
    "desc": "Generate a dnsmasq.conf with local domain, DHCP pool, gateway and upstream DNS.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "unbound-config-generator",
    "name": "Unbound Config Generator",
    "desc": "Generate an Unbound unbound.conf recursive resolver with access control and a local zone.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "telegraf-config-generator",
    "name": "Telegraf Config Generator",
    "desc": "Generate a Telegraf telegraf.conf agent with CPU, memory, disk and network inputs to InfluxDB.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "vsftpd-config-generator",
    "name": "vsftpd Config Generator",
    "desc": "Generate a vsftpd.conf with local users only, chroot jail and a fixed passive port range.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "freeradius-config-generator",
    "name": "FreeRADIUS Config Generator",
    "desc": "Generate a FreeRADIUS clients.conf block for a Wi-Fi access point or NAS.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "openldap-config-generator",
    "name": "OpenLDAP Config Generator",
    "desc": "Generate an OpenLDAP slapd.conf with an MDB database, indexes and password-safe ACLs.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "kea-dhcp-config-generator",
    "name": "Kea DHCP Config Generator",
    "desc": "Generate a Kea DHCPv4 kea-dhcp4.conf JSON config with subnet, pool, gateway and DNS.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "sysctl-config-generator",
    "name": "sysctl Config Generator",
    "desc": "Generate a sysctl.d tuning file with swappiness, backlog, file limits and TCP timeouts.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "mosquitto-config-generator",
    "name": "Mosquitto Config Generator",
    "desc": "Generate a Mosquitto MQTT mosquitto.conf with anonymous access off, password file and persistence.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "zabbix-agent-config-generator",
    "name": "Zabbix Agent Config Generator",
    "desc": "Generate a Zabbix agent zabbix_agentd.conf with passive and active checks to your server.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "snmpd-config-generator",
    "name": "snmpd Config Generator",
    "desc": "Generate a Net-SNMP snmpd.conf with read-only community restricted to the monitoring network.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "collectd-config-generator",
    "name": "collectd Config Generator",
    "desc": "Generate a collectd.conf with CPU, memory, disk and network plugins to a collectd server.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "keepalived-config-generator",
    "name": "Keepalived Config Generator",
    "desc": "Generate a Keepalived VRRP keepalived.conf for a floating virtual IP between two nodes.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "strongswan-config-generator",
    "name": "strongSwan Config Generator",
    "desc": "Generate a strongSwan swanctl.conf IKEv2 VPN with EAP clients and an address pool.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "proftpd-config-generator",
    "name": "ProFTPD Config Generator",
    "desc": "Generate a ProFTPD proftpd.conf with chrooted homes, passive ports and login denied until TLS is on.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "pure-ftpd-config-generator",
    "name": "Pure-FTPd Config Generator",
    "desc": "Generate a Pure-FTPd pure-ftpd.conf with chrooted users, anonymous off and per-IP limits.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "exim-config-generator",
    "name": "Exim Config Generator",
    "desc": "Generate Exim main-section settings relaying only for your trusted network.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "kibana-config-generator",
    "name": "Kibana Config Generator",
    "desc": "Generate a Kibana kibana.yml bound to localhost pointing at Elasticsearch.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "logstash-config-generator",
    "name": "Logstash Config Generator",
    "desc": "Generate a Logstash Beats-to-Elasticsearch pipeline with daily indices.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "gitea-config-generator",
    "name": "Gitea Config Generator",
    "desc": "Generate a Gitea app.ini with registration off, sign-in required and SQLite storage.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "lighttpd-config-generator",
    "name": "Lighttpd Config Generator",
    "desc": "Generate a lighttpd.conf for a static site with access logging and a connection cap.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "minio-config-generator",
    "name": "MinIO Config Generator",
    "desc": "Generate a MinIO environment file with placeholder root credentials and separate API and console ports.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "keycloak-config-generator",
    "name": "Keycloak Config Generator",
    "desc": "Generate a Keycloak keycloak.conf backed by PostgreSQL behind a TLS reverse proxy.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "authelia-config-generator",
    "name": "Authelia Config Generator",
    "desc": "Generate an Authelia configuration.yml with deny-by-default access control and placeholder secrets.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "headscale-config-generator",
    "name": "Headscale Config Generator",
    "desc": "Generate a Headscale config.yaml for a self-hosted Tailscale control server with MagicDNS.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
    "slug": "mattermost-config-generator",
    "name": "Mattermost Config Generator",
    "desc": "Generate a Mattermost config.json with PostgreSQL storage and a closed server.",
    "category": "Developer & Data",
    "module": "zp-devrel"
  },
  {
      "slug": "nextcloud-config-generator",
      "name": "Nextcloud Config Generator",
      "desc": "Generate a Nextcloud config.php with PostgreSQL storage and a trusted domain.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "immich-config-generator",
      "name": "Immich Config Generator",
      "desc": "Generate an Immich .env for Docker Compose with a separate upload location.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "jellyfin-config-generator",
      "name": "Jellyfin Config Generator",
      "desc": "Generate a Jellyfin network.xml with UPnP off and a trusted local proxy.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "vaultwarden-config-generator",
      "name": "Vaultwarden Config Generator",
      "desc": "Generate a Vaultwarden .env with signups closed by default.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "forgejo-config-generator",
      "name": "Forgejo Config Generator",
      "desc": "Generate a Forgejo app.ini with PostgreSQL storage and registration closed.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "authentik-config-generator",
      "name": "Authentik Config Generator",
      "desc": "Generate an Authentik .env for Docker Compose with PostgreSQL storage.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "paperless-ngx-config-generator",
      "name": "Paperless-ngx Config Generator",
      "desc": "Generate a Paperless-ngx .env with PostgreSQL storage and a media root.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "home-assistant-config-generator",
      "name": "Home Assistant Config Generator",
      "desc": "Generate a Home Assistant configuration.yaml with a trusted reverse proxy.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "adguard-home-config-generator",
      "name": "AdGuard Home Config Generator",
      "desc": "Generate an AdGuard Home YAML config with encrypted upstream DNS.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "uptime-kuma-config-generator",
      "name": "Uptime Kuma Config Generator",
      "desc": "Generate an Uptime Kuma .env with a persistent data directory.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "ghost-config-generator",
      "name": "Ghost Config Generator",
      "desc": "Generate a Ghost config.production.json with MySQL storage and SMTP mail.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "bookstack-config-generator",
      "name": "BookStack Config Generator",
      "desc": "Generate a BookStack .env with MySQL storage and a public app URL.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "wikijs-config-generator",
      "name": "Wiki.js Config Generator",
      "desc": "Generate a Wiki.js config.yml with PostgreSQL storage and a data path.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "outline-config-generator",
      "name": "Outline Config Generator",
      "desc": "Generate an Outline .env with PostgreSQL, Redis and local file storage.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "n8n-config-generator",
      "name": "n8n Config Generator",
      "desc": "Generate an n8n .env with PostgreSQL storage, webhook URL and time zone.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "directus-config-generator",
      "name": "Directus Config Generator",
      "desc": "Generate a Directus .env with PostgreSQL storage and local file storage.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "umami-config-generator",
      "name": "Umami Config Generator",
      "desc": "Generate an Umami .env with PostgreSQL storage and telemetry off.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "freshrss-config-generator",
      "name": "FreshRSS Config Generator",
      "desc": "Generate a FreshRSS Docker .env with feed refresh cron and an admin user.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "wallabag-config-generator",
      "name": "Wallabag Config Generator",
      "desc": "Generate a Wallabag .env with PostgreSQL storage and registration closed.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "linkwarden-config-generator",
      "name": "Linkwarden Config Generator",
      "desc": "Generate a Linkwarden .env with PostgreSQL storage and sign-ups closed.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "mealie-config-generator",
      "name": "Mealie Config Generator",
      "desc": "Generate a Mealie .env with PostgreSQL storage and sign-ups closed.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "grocy-config-generator",
      "name": "Grocy Config Generator",
      "desc": "Generate a Grocy .env with production mode, culture and currency.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "calibre-web-config-generator",
      "name": "Calibre-Web Config Generator",
      "desc": "Generate a Calibre-Web .env with a books path and time zone.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "navidrome-config-generator",
      "name": "Navidrome Config Generator",
      "desc": "Generate a Navidrome .env with music and data folders and hourly scans.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "firefly-iii-config-generator",
      "name": "Firefly III Config Generator",
      "desc": "Generate a Firefly III .env with PostgreSQL storage and a public app URL.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "vikunja-config-generator",
      "name": "Vikunja Config Generator",
      "desc": "Generate a Vikunja .env with PostgreSQL storage and registration closed.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "gotify-config-generator",
      "name": "Gotify Config Generator",
      "desc": "Generate a Gotify .env with SQLite storage and an admin user.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "ntfy-config-generator",
      "name": "ntfy Config Generator",
      "desc": "Generate an ntfy .env with a message cache and deny-all default access.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "changedetection-config-generator",
      "name": "changedetection.io Config Generator",
      "desc": "Generate a changedetection.io .env with a data folder and time zone.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "filebrowser-config-generator",
      "name": "File Browser Config Generator",
      "desc": "Generate a File Browser .env with a root folder and database path.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "actual-budget-config-generator",
      "name": "Actual Budget Config Generator",
      "desc": "Generate an Actual Budget .env with a data folder and upload limit.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "syncthing-config-generator",
      "name": "Syncthing Config Generator",
      "desc": "Generate a Syncthing .env with config and data folders and no auto-upgrade.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "hedgedoc-config-generator",
      "name": "HedgeDoc Config Generator",
      "desc": "Generate a HedgeDoc .env with PostgreSQL storage and anonymous editing off.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "miniflux-config-generator",
      "name": "Miniflux Config Generator",
      "desc": "Generate a Miniflux .env with PostgreSQL storage and an admin user.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "linkding-config-generator",
      "name": "Linkding Config Generator",
      "desc": "Generate a Linkding .env with PostgreSQL storage and a superuser.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "komga-config-generator",
      "name": "Komga Config Generator",
      "desc": "Generate a Komga .env with a config folder and startup library scan.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "audiobookshelf-config-generator",
      "name": "Audiobookshelf Config Generator",
      "desc": "Generate an Audiobookshelf .env with config and metadata folders.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "photoprism-config-generator",
      "name": "PhotoPrism Config Generator",
      "desc": "Generate a PhotoPrism .env with an admin user and originals folder.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "frigate-config-generator",
      "name": "Frigate Config Generator",
      "desc": "Generate a Frigate .env with the RTSP password kept out of config.yml.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "coolify-config-generator",
      "name": "Coolify Config Generator",
      "desc": "Generate a Coolify .env with PostgreSQL storage and dashboard URL.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "dokploy-config-generator",
      "name": "Dokploy Config Generator",
      "desc": "Generate a Dokploy .env with advertised address and database URL.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "memos-config-generator",
      "name": "Memos Config Generator",
      "desc": "Generate a Memos .env in production mode with a data folder.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "portainer-config-generator",
      "name": "Portainer Config Generator",
      "desc": "Generate a Portainer .env with a data folder and time zone.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "pi-hole-config-generator",
      "name": "Pi-hole Config Generator",
      "desc": "Generate a Pi-hole .env with upstream DNS and admin port.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "wg-easy-config-generator",
      "name": "wg-easy Config Generator",
      "desc": "Generate a wg-easy .env with public host and WireGuard port.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "stirling-pdf-config-generator",
      "name": "Stirling PDF Config Generator",
      "desc": "Generate a Stirling PDF .env with login security enabled.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "plane-config-generator",
      "name": "Plane Config Generator",
      "desc": "Generate a Plane .env with PostgreSQL storage and web URL.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "appwrite-config-generator",
      "name": "Appwrite Config Generator",
      "desc": "Generate an Appwrite .env with domain and MariaDB settings.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "supabase-config-generator",
      "name": "Supabase Config Generator",
      "desc": "Generate a Supabase .env with Postgres host and public URLs.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "pocketbase-config-generator",
      "name": "PocketBase Config Generator",
      "desc": "Generate a PocketBase .env with data folder and time zone.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "metabase-config-generator",
      "name": "Metabase Config Generator",
      "desc": "Generate a Metabase .env with PostgreSQL application storage.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "searxng-config-generator",
      "name": "SearXNG Config Generator",
      "desc": "Generate a SearXNG .env with instance name and base URL.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "mastodon-config-generator",
      "name": "Mastodon Config Generator",
      "desc": "Generate a Mastodon .env.production with domain and database.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  },
  {
      "slug": "nocodb-config-generator",
      "name": "NocoDB Config Generator",
      "desc": "Generate a NocoDB .env with public URL and database settings.",
      "category": "Developer & Data",
      "module": "zp-devrel"
  }
];

export const TOOL_MAP = new Map<string, ToolDef>(TOOLS.map((t) => [t.slug, t]));
