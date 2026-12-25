import { TOOLS, type ToolCategory, type ToolDef } from '../data/tools';
import { ENGINE_SPECS } from './catMeta';

export interface ToolSeoFaq {
  q: string;
  a: string;
}

export interface ToolSeoSection {
  h2: string;
  paragraphs: string[];
  bullets?: { heading: string; body: string }[];
  steps?: string[];
}

export interface ToolSeoGuide {
  title: string;
  description: string;
  schemaCategory: string;
  specs?: { engine: string; input: string; offline: string };
  featureList: string[];
  intro: string[];
  sections: ToolSeoSection[];
  faqs: ToolSeoFaq[];
  workflowLinks: { slug: string; name: string; reason: string }[];
}

interface DomainProfile {
  key: string;
  schemaCategory: string;
  inputNoun: string;
  outputNoun: string;
  privacySubject: string;
  standardsNote: string;
  step1: string;
  step2: string;
  step3: string;
  step4: string;
  useCases: [string, string, string];
  techDetails: [string, string, string];
  privacyComparison: [string, string];
  pitfalls: [
    { heading: string; body: string },
    { heading: string; body: string },
    { heading: string; body: string },
  ];
  extraFaqs: [ToolSeoFaq, ToolSeoFaq, ToolSeoFaq];
  features: string[];
  companionSlugs: string[];
}

function hashSlug(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick<T>(arr: readonly T[], seed: number, offset = 0): T {
  return arr[(seed + offset) % arr.length];
}

function cleanSentence(s: string): string {
  const t = (s || '').trim().replace(/\s+/g, ' ');
  if (!t) return '';
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function lowerFirst(s: string): string {
  if (!s) return s;
  if (/^[A-Z]{2,}/.test(s)) return s;
  return s.charAt(0).toLowerCase() + s.slice(1);
}

const PROFILES: Record<string, DomainProfile> = {
  'pdf-compress': {
    key: 'pdf-compress',
    schemaCategory: 'UtilitiesApplication',
    inputNoun: 'PDF file',
    outputNoun: 'smaller PDF document',
    privacySubject: 'tax returns, bank statements, visa paperwork, and scanned IDs',
    standardsNote: 'Standard PDF 1.4 through 2.0 files are supported, including multi-page scans, embedded vector fonts, and form layers. Lossless object-stream optimization runs first before any raster downsampling is applied.',
    step1: 'Drag your PDF into the dropzone above or click to pick a file from your computer or phone. Multi-page documents load directly into local browser memory without starting an upload.',
    step2: 'Choose a compression level or target file-size ceiling—such as 100 KB, 200 KB, or 500 KB—matching the exact upload rule of your portal, email client, or archive.',
    step3: 'Start the compression pass and compare the original size against the reduced byte count right inside the status panel so you can confirm the threshold is met.',
    step4: 'Download the compressed PDF and inspect a representative page at 100% zoom to confirm small body text, official stamps, and handwritten signatures remain readable.',
    useCases: [
      'Submitting applications to government portals, university admissions, scholarship forms, and HR onboarding systems that enforce strict 100 KB, 200 KB, or 500 KB upload caps.',
      'Shrinking multi-page scanned contracts, inspection reports, and lecture packets so they pass 10 MB or 25 MB email attachment limits without splitting the document apart.',
      'Archiving monthly invoices, bank statements, and course readings into lighter folders that sync quickly across laptops, tablets, and phones over limited mobile data.'
    ],
    techDetails: [
      'Lossless structural optimization removes duplicate internal objects, unused metadata streams, and uncompressed cross-reference tables before touching image pixels, which keeps vector text sharp.',
      'When a strict kilobyte ceiling is set on a photo-heavy scan, embedded raster images are selectively resampled to balance legibility and final file size rather than degrading vector fonts.',
      'Because processing runs inside your browser tab, speed scales with your local CPU and RAM rather than upload bandwidth, remote server queues, or peak-hour throttling.'
    ],
    privacyComparison: [
      'Uploaded PDFs on cloud converters often sit on third-party storage buckets for hours and pass through external logs. For bank statements, passport scans, medical bills, and signed NDAs, keeping every byte on your own machine removes that exposure completely.',
      'Local compression also skips the slow upload-and-download round trip on mobile data or office Wi-Fi, making repeated size adjustments immediate.'
    ],
    pitfalls: [
      { heading: 'File barely shrinks after compression', body: 'PDFs that already contain heavily compressed JPEG scans or pure vector text have little redundant space left. Try lowering the image DPI setting or stripping hidden embedded thumbnails when a strict portal cap applies.' },
      { heading: 'Password-protected PDFs fail to open', body: 'Encrypted files restrict structural rewriting by specification. Unlock the PDF first if you hold the owner password, run compression, and reapply password protection afterward if required.' },
      { heading: 'Blurry fine print on small scans', body: 'Aggressive kilobyte caps force lower image resolution on 300 DPI phone scans. If signatures or financial tables turn soft, step up one quality preset or split the packet into two smaller PDFs.' }
    ],
    extraFaqs: [
      { q: 'Will compressing a PDF ruin searchable text?', a: 'Structural compression preserves selectable vector text and embedded fonts. Only rasterized image pages are resampled when a strict file-size target requires it.' },
      { q: 'How small can a scanned PDF get?', a: 'Text-heavy PDFs often shrink by 30% to 70% losslessly, while high-resolution phone scans can drop by 80% or more once oversized photo layers are downsampled.' },
      { q: 'Does this work offline after the page loads?', a: 'Yes. Once your browser loads the page assets, you can disconnect from the internet and compress PDFs without any network request.' }
    ],
    features: ['Zero-upload local PDF compression', 'Strict target file-size controls', 'Lossless structural optimization', 'No watermarks or daily file caps'],
    companionSlugs: ['merge-pdf', 'split-pdf', 'pdf-to-word', 'protect-pdf']
  },
  'pdf-core': {
    key: 'pdf-core',
    schemaCategory: 'UtilitiesApplication',
    inputNoun: 'PDF document',
    outputNoun: 'updated PDF file',
    privacySubject: 'contracts, legal filings, financial packets, and academic transcripts',
    standardsNote: 'Compatible with standard PDF 1.4–2.0 documents, preserving original page dimensions (A4, Letter, Legal), vector text layers, bookmarks, and embedded typography.',
    step1: 'Select or drop one or more PDF files into the workspace above. Page thumbnails and page counts appear locally in seconds with zero server transfer.',
    step2: 'Configure the exact page order, range, rotation angle, margin, or layout option needed for your finished document.',
    step3: 'Run the operation inside your browser tab. Every page is rebuilt locally in memory without sending any bytes over the internet.',
    step4: 'Save the finished PDF to your device and open it in any standard viewer to confirm page sequence, orientation, and formatting.',
    useCases: [
      'Assembling multi-document application packets—such as combining a resume, cover letter, degree certificate, and ID proof—into one clean, properly ordered PDF.',
      'Extracting specific chapters, invoice pages, or signed signature sheets from a 100-page report before emailing only the relevant section to a client or reviewer.',
      'Cleaning up crooked mobile scans, blank divider pages, or mixed portrait-and-landscape layouts before printing, binding, or long-term archiving.'
    ],
    techDetails: [
      'Page geometry, MediaBox and CropBox coordinates, and embedded font subsets are copied directly when pages are reordered or split, preventing blurry bitmap rasterization.',
      'Large multi-file jobs execute in local browser memory, so there is no artificial 15 MB cloud upload wall or two-file-per-hour free tier lockout.',
      'Works identically across desktop Chrome, Firefox, Edge, Safari, and modern Android and iOS browsers without installing heavy desktop suites.'
    ],
    privacyComparison: [
      'Standard online PDF utilities upload your entire document to remote servers before performing simple operations like merging or rotating pages. Keeping those edits inside your browser prevents sensitive client or personal records from leaving your device.',
      'Teams working under NDA, healthcare staff, accountants, and students can process confidential packets even on restricted corporate networks or airplane Wi-Fi.'
    ],
    pitfalls: [
      { heading: 'Mixed page sizes after combining files', body: 'Combining an A4 invoice with a US Letter cover sheet keeps each page at its original physical dimension unless you normalize page size afterward. Preview page thumbnails before printing.' },
      { heading: 'Corrupted or non-standard scanner exports', body: 'Older office scanners occasionally write malformed cross-reference tables. If a PDF refuses to parse, run it through a PDF repair pass first to rebuild clean object pointers.' },
      { heading: 'Browser tab slows down on 300+ page files', body: 'Rendering hundreds of high-resolution thumbnails simultaneously uses RAM. Close unused browser tabs when working with very large architectural drawings or textbook PDFs.' }
    ],
    extraFaqs: [
      { q: 'Does this keep original PDF text selectable and sharp?', a: 'Yes. Structural PDF operations copy vector text and embedded fonts directly rather than flattening pages into bitmaps.' },
      { q: 'Is there a limit on how many PDFs I can process per day?', a: 'No. There are no hourly quotas, file-count paywalls, or watermarks stamped onto exported documents.' },
      { q: 'Will digital signatures stay valid after modifying pages?', a: 'Cryptographic PDF signatures seal the exact byte stream of a document, so any structural edit invalidates prior signatures by design. Apply signatures as the final step.' }
    ],
    features: ['100% client-side PDF processing', 'Preserves vector text and page quality', 'Unlimited files with no watermarks', 'Works on desktop and mobile browsers'],
    companionSlugs: ['compress-pdf-to-100kb', 'pdf-editor-pro', 'sign-pdf', 'pdf-to-word']
  },
  'pdf-edit': {
    key: 'pdf-edit',
    schemaCategory: 'BusinessApplication',
    inputNoun: 'PDF page',
    outputNoun: 'edited PDF document',
    privacySubject: 'signed forms, employment offers, leases, and annotated manuscripts',
    standardsNote: 'Supports standard AcroForm fields, text overlays, whiteout masks, vector annotations, and image stamps on PDF 1.4–2.0 documents.',
    step1: 'Load your PDF into the editor workspace above. Pages render at sharp display resolution so you can inspect margins, baselines, and alignment clearly.',
    step2: 'Pick the editing, annotation, text, whiteout, or signature control you need and click directly on the page where the change belongs.',
    step3: 'Adjust font size, ink color, placement, or box sizing until the new content sits naturally alongside the surrounding layout.',
    step4: 'Export the updated PDF directly to disk. Your original source file remains untouched on your computer so you always keep a backup.'
    ,
    useCases: [
      'Filling out non-interactive government, bank, or HR PDF forms that were exported flat without clickable form fields.',
      'Correcting a typo, date, invoice number, or mailing address on an existing PDF when the original Word or design source file is missing.',
      'Adding handwritten signatures, initials, reviewer comments, or highlight callouts to contracts, leases, and study notes before returning them.'
    ],
    techDetails: [
      'Text edits and annotations are embedded directly into the exported PDF page stream so they display consistently in Chrome, Preview, Acrobat, and mobile viewers.',
      'Coordinate mapping respects rotated pages and custom crop boxes so placed text and signatures land accurately where you dropped them.',
      'No subscription account, cloud sync folder, or desktop installer is required to make quick edits or fill multi-page forms.'
    ],
    privacyComparison: [
      'Forms and contracts almost always carry personal identifiers: home addresses, tax IDs, bank routing numbers, and handwritten signatures. Editing them inside a local browser session keeps that data off remote editing servers.',
      'Because nothing uploads over the network, page rendering and export remain responsive even when working on multi-page agreements.'
    ],
    pitfalls: [
      { heading: 'Text looks slightly different from an obscure custom font', body: 'When a PDF embeds a proprietary subset font, exact glyph replacement may fall back to a matching standard serif, sans-serif, or monospace face. Match the font size and color closely for clean alignment.' },

      { heading: 'Editing a scanned image PDF', body: 'Scanned pages contain flat pixels rather than editable text runs. Use whiteout plus new text placement, or run OCR first if you need a searchable text layer.' },
      { heading: 'Forgetting to verify the exported file', body: 'Always open the downloaded PDF once in a separate viewer to check line wrapping, ink contrast, and margins before submitting an official form.' }
    ],
    extraFaqs: [
      { q: 'Does the exported PDF include any ZeroPDF branding or watermark?', a: 'No. Exported PDFs contain only your document and your edits, with zero watermarks or footer stamps.' },
      { q: 'Can I edit PDFs on an iPhone, iPad, or Android phone?', a: 'Yes. The editor runs in modern mobile browsers, though a desktop screen gives finer precision for dense multi-column forms.' },
      { q: 'Does editing overwrite my original PDF?', a: 'No. Your browser saves a brand-new downloaded copy, leaving your original file intact.' }
    ],
    features: ['Direct in-browser PDF editing and annotation', 'Zero cloud storage or account login', 'Clean watermark-free PDF export', 'Compatible with all standard PDF viewers'],
    companionSlugs: ['merge-pdf', 'compress-pdf-to-100kb', 'sign-pdf', 'ocr-pdf']
  },
  'pdf-security': {
    key: 'pdf-security',
    schemaCategory: 'SecurityApplication',
    inputNoun: 'PDF or sensitive file',
    outputNoun: 'secured or verified document',
    privacySubject: 'legal discovery packets, HR files, medical records, and signed government PDFs',
    standardsNote: 'Applies standard PDF encryption, permission flags, permanent content redaction, or cryptographic signature checks locally inside your browser sandbox.',
    step1: 'Drop the PDF into the local security workspace above. No bytes are transmitted over the network at any stage of processing.',
    step2: 'Enter the required password, permission settings, redaction regions, or verification parameters for your document.',
    step3: 'Execute the security operation and review the verification readout or status summary displayed below the workspace.',
    step4: 'Download the protected, unlocked, or redacted file and test it in a clean PDF reader to confirm the expected lock or permanent removal.'
    ,
    useCases: [
      'Locking salary slips, medical reports, or investor decks with a strong open password before sending them over email or chat.',
      'Permanently redacting account numbers, phone numbers, or personal addresses from bank statements and legal exhibits before sharing.',
      'Inspecting digital signatures or stripping hidden author metadata and revision history before publishing a PDF publicly.'
    ],
    techDetails: [
      'True redaction removes underlying text tokens rather than merely drawing a black rectangle on top, preventing copy-paste recovery of hidden strings.',
      'Encryption and metadata scrubbing execute inside local browser memory so passphrases and plaintext content never traverse an external API.',
      'Works completely offline once loaded, which is useful in air-gapped or high-compliance legal and financial environments.'
    ],
    privacyComparison: [
      'Uploading a confidential document to a third-party website just to password-protect or redact it defeats the purpose of security. Local execution ensures both the unredacted source and your password stay strictly on your device.',
      'Even if your internet connection is monitored or restricted, zero document bytes leave your local browser tab.'
    ],
    pitfalls: [
      { heading: 'Drawing a black box instead of true redaction', body: 'A visual black rectangle over text still leaves the hidden words searchable in the PDF stream. Always use a dedicated redaction pass and test by pressing Ctrl+F on the exported file.' },
      { heading: 'Losing the document open password', body: 'Strong local encryption cannot be bypassed without the password. Store your passphrase in a password manager before deleting the unencrypted draft.' },
      { heading: 'Owner restrictions vs. open passwords', body: 'Print and copy restrictions stop casual editing in standard readers, while a user open password encrypts the document payload so it cannot be opened at all without the key.' }
    ],
    extraFaqs: [
      { q: 'Are my passwords or redacted files ever logged or sent to a server?', a: 'Never. Both your password and the original document stay inside your browser memory and are cleared when you close the tab.' },
      { q: 'Can I verify that redacted text is truly gone?', a: 'Yes. Open the exported PDF and run a text search (Ctrl+F) or drag-select over the blacked-out area to confirm no hidden characters remain.' },
      { q: 'Does unlocking a PDF work without knowing the password?', a: 'No. If a PDF is encrypted with a user open password, you must supply the valid password to decrypt and save an unlocked copy.' }
    ],
    features: ['Zero-knowledge local browser security', 'Passwords never leave your device', 'Permanent text removal and clean export', 'Offline-capable privacy architecture'],
    companionSlugs: ['sign-pdf', 'compress-pdf-to-100kb', 'pdf-editor-pro', 'merge-pdf']
  },
  'pdf-convert': {
    key: 'pdf-convert',
    schemaCategory: 'UtilitiesApplication',
    inputNoun: 'document or image file',
    outputNoun: 'converted file',
    privacySubject: 'business proposals, resumes, spreadsheets, study notes, and scanned receipts',
    standardsNote: 'Preserves text flow, page order, and resolution during conversion between PDF and office, image, Markdown, HTML, or plain-text formats.',
    step1: 'Drop your source file into the converter above or browse your local storage to select it.',
    step2: 'Pick any layout, DPI, page range, or formatting options relevant to the target format.',
    step3: 'Run the conversion locally. Progress updates live inside your browser without waiting on a remote upload queue.',
    step4: 'Download the converted file—or a neatly bundled ZIP archive for multi-page exports—and open it in your target app.'
    ,
    useCases: [
      'Extracting clean editable text, Word documents, or Markdown from locked PDF reports so you can quote, revise, or feed them into notes.',
      'Turning images, spreadsheets, HTML pages, or Markdown drafts into print-ready A4 or Letter PDFs with consistent margins.',
      'Exporting individual PDF slides or diagrams as crisp PNG, JPG, or WebP assets for presentations, documentation, and web publishing.'
    ],
    techDetails: [
      'Text-extraction conversions read embedded PDF character maps directly, keeping Unicode punctuation, paragraphs, and page breaks accurate.',
      'Image conversions let you control DPI and compression quality so charts and fine typography stay sharp without producing bloated multi-megabyte files.',
      'Everything executes locally inside your browser tab, avoiding server upload limits and per-day conversion paywalls.'
    ],
    privacyComparison: [
      'Document converters are one of the highest-risk categories for accidental data leaks because people routinely convert resumes, contracts, invoices, and transcripts. Running conversion locally keeps private text and images on your own hardware.',
      'You also avoid waiting in cloud job queues during peak hours and can convert batches offline.'
    ],
    pitfalls: [
      { heading: 'Scanned PDF produces empty text when converting to Word or TXT', body: 'A scanned PDF is a stack of images with no embedded character layer. Run OCR on the PDF first so the text becomes selectable before converting.' },
      { heading: 'Complex multi-column magazine layouts shift slightly', body: 'PDF stores absolute x/y coordinates rather than flowing paragraphs. After converting dense brochures to editable formats, review column breaks and tables once.' },
      { heading: 'Huge ZIP size when exporting 50+ pages to PNG', body: 'Lossless PNG at 300 DPI creates large files for photo-heavy PDFs. Switch to WebP or JPG at 150–200 DPI when sharing over email or web.' }
    ],
    extraFaqs: [
      { q: 'Does conversion work on multi-page documents?', a: 'Yes. Multi-page PDFs convert in full, and image exports automatically package every page into a single downloadable ZIP file.' },
      { q: 'Will fonts or layouts break when converting to PDF?', a: 'Standard typography, headings, tables, and embedded images are preserved cleanly. Check the page preview for wide tables that may benefit from landscape orientation.' },
      { q: 'Are converted files watermarked or restricted?', a: 'No. Every converted file is completely clean, unrestricted, and free to use for personal or commercial work.' }
    ],
    features: ['Fast local format conversion', 'Batch & multi-page ZIP export support', 'No upload limits or watermarks', 'Preserves text clarity and layout'],
    companionSlugs: ['ocr-pdf', 'compress-pdf-to-100kb', 'merge-pdf', 'pdf-to-text']
  },
  'image-studio': {
    key: 'image-studio',
    schemaCategory: 'MultimediaApplication',
    inputNoun: 'image file',
    outputNoun: 'processed image',
    privacySubject: 'personal portraits, passport photos, product photography, and unreleased design mockups',
    standardsNote: 'Supports PNG, JPEG, WebP, AVIF, GIF, BMP, and SVG workflows with accurate color-space handling, transparency preservation, and optional EXIF metadata removal.',
    step1: 'Drag your photo or graphic into the workspace above, or paste an image straight from your clipboard.',
    step2: 'Adjust dimensions, quality slider, crop ratio, filter, or output format while watching the live preview update.',
    step3: 'Check the live output size and visual clarity before exporting so you hit the exact balance between sharpness and kilobytes.',
    step4: 'Download the processed image directly to your device, ready for web publishing, print, or upload forms.'
    ,
    useCases: [
      'Shrinking hero banners, blog illustrations, and ecommerce product photos into fast-loading WebP or AVIF assets to improve Core Web Vitals and LCP.',
      'Preparing exact-dimension passport photos, LinkedIn banners, or social thumbnails without opening heavy desktop photo editors.',
      'Stripping hidden GPS coordinates and camera EXIF metadata from phone photos before posting them publicly or uploading to listings.'
    ],
    techDetails: [
      'Pixel operations run inside local browser canvas and native-speed codecs, keeping 24-bit RGB and 32-bit RGBA alpha transparency intact where the target format supports it.',
      'Converting PNG graphics with transparency to JPEG fills transparent areas cleanly with a solid background color instead of leaving black artifacts.',
      'Processing locally means full-resolution DSLR and smartphone images do not suffer double-compression from third-party upload pipelines.'
    ],
    privacyComparison: [
      'Photos often contain faces, family moments, ID documents, and embedded GPS location tags. Processing images locally inside your browser ensures personal photos never touch an external cloud bucket or AI training scrape.',
      'Designers and photographers can also edit unreleased brand campaigns without violating client confidentiality rules.'
    ],
    pitfalls: [
      { heading: 'Output file is larger after converting JPG to PNG', body: 'PNG uses lossless compression, which is ideal for sharp UI screenshots and transparent logos but much larger than JPEG or WebP for camera photographs.' },
      { heading: 'Colors look slightly washed out on wide-gamut displays', body: 'Photos shot in Display P3 on newer phones convert to standard sRGB for broad web compatibility. Preview skin tones and reds before final export.' },
      { heading: 'Blurry logos after aggressive resizing', body: 'Downscaling small text or icons below 1x display size softens edges. Export at 2x pixel dimensions for Retina and high-DPI screens.' }
    ],
    extraFaqs: [
      { q: 'Does this keep transparent backgrounds?', a: 'Yes, whenever you export to a transparency-capable format such as PNG, WebP, or AVIF. Formats like JPEG do not support alpha transparency.' },
      { q: 'Will my photos lose quality during resizing or compression?', a: 'You control the exact quality slider and dimensions with live feedback, so you can balance crisp detail against target file size.' },
      { q: 'Can I process multiple images quickly without signing up?', a: 'Yes. There are no account walls, daily export caps, or watermarks on any exported image.' }
    ],
    features: ['Zero-upload local image processing', 'Live quality and file-size preview', 'Supports PNG, JPG, WebP, AVIF & SVG', 'No watermarks or resolution paywalls'],
    companionSlugs: ['image-compress', 'remove-background', 'passport-photo-maker', 'heic-to-jpg']
  },
  'css-color': {
    key: 'css-color',
    schemaCategory: 'DesignApplication',
    inputNoun: 'color value or CSS rule',
    outputNoun: 'production-ready CSS or palette',
    privacySubject: 'brand design tokens, unreleased UI themes, and client style sheets',
    standardsNote: 'Follows modern CSS Color Level 4 (sRGB, HSL, OKLCH, Display P3) and WCAG 2.1/2.2 luminance contrast formulas for accessible web interfaces.',
    step1: 'Pick a base color, paste your CSS/SVG snippet, or adjust the visual sliders in the interactive studio above.',
    step2: 'Toggle harmony modes, contrast targets, breakpoints, or shadow layers while inspecting the live preview swatch.',
    step3: 'Check readability and gamut fit—especially when pairing foreground text with background surfaces in both light and dark themes.',
    step4: 'Copy the generated CSS custom properties, hex codes, or formatted stylesheet straight into your project.'
    ,
    useCases: [
      'Building perceptually uniform light and dark UI palettes where accent shades maintain equal visual brightness across hues.',
      'Verifying WCAG AA (4.5:1) and AAA (7:1) text contrast ratios before shipping buttons, badges, and navigation bars.',
      'Generating clean, copy-ready gradients, layered box shadows, fluid typography clamps, or minified CSS without manual math.'
    ],
    techDetails: [
      'Perceptual OKLCH color math avoids the muddy midtones and uneven lightness jumps common in legacy HSL hue rotations, clamping out-of-gamut colors cleanly to sRGB.',
      'Generated CSS uses standard syntax supported across modern Chrome, Safari, Firefox, and Edge without vendor-prefix bloat.',
      'All calculations update instantaneously on every slider movement inside your browser with zero latency.'
    ],
    privacyComparison: [
      'Designers frequently paste proprietary brand palettes, client SVGs, and production stylesheets into online utilities. Running the workspace locally ensures unreleased brand assets stay on your own workstation.',
      'It also works offline on flights or trains whenever you are tweaking frontend layouts.'
    ],
    pitfalls: [
      { heading: 'Text passes contrast on desktop but fails WCAG AA', body: 'Bright saturated blues and yellows often look vivid to the eye while failing the 4.5:1 luminance ratio for body text. Always verify contrast numerically.' },
      { heading: 'Colors shift across older monitors', body: 'Wide-gamut Display P3 colors look vivid on modern Apple and OLED screens but clip on standard sRGB displays. Provide sRGB hex fallbacks alongside modern CSS color functions.' },
      { heading: 'Overly heavy blur radii on box shadows', body: 'Stacking multiple subtle shadows with small offsets looks cleaner and renders faster on mobile GPUs than a single massive blur radius.' }
    ],
    extraFaqs: [
      { q: 'Can I copy the output directly into Tailwind or plain CSS?', a: 'Yes. Generated hex values, CSS variables, and rules paste cleanly into plain CSS, SCSS, Tailwind configs, or Figma.' },
      { q: 'Why do OKLCH palettes look more balanced than HSL?', a: 'In HSL, yellow at 50% lightness looks far brighter than blue at 50% lightness. OKLCH aligns numeric lightness with human vision so every swatch sits evenly.' },
      { q: 'Is the generated CSS free for commercial client projects?', a: 'Yes. All palettes, gradients, and CSS snippets you generate are yours to use in personal or commercial products.' }
    ],
    features: ['Perceptually accurate color & CSS math', 'Instant live visual preview', 'Copy-ready CSS custom properties & hex', '100% browser-local and offline-ready'],
    companionSlugs: ['palette-generator', 'color-converter', 'contrast-checker', 'gradient-generator']
  },
  'dev-crypto': {
    key: 'dev-crypto',
    schemaCategory: 'DeveloperApplication',
    inputNoun: 'token, hash, key, or payload',
    outputNoun: 'verified cryptographic output',
    privacySubject: 'JWT signing secrets, API tokens, password hashes, and authentication payloads',
    standardsNote: 'Implements RFC 7519 JWT parsing and verification, standard HMAC/SHA digest math, and Web Crypto / local native-speed hashing strictly inside your browser sandbox.',
    step1: 'Paste your JSON payload, JWT token, plaintext string, or hash into the input field above.',
    step2: 'Enter the signing secret, cost factor, salt, or verification hash required for your check.',
    step3: 'Run the operation to sign, hash, decode, or verify locally—zero characters are transmitted to any remote endpoint.',
    step4: 'Inspect the decoded header, claims, or verification badge and copy the output directly into your test suite or config.'
    ,
    useCases: [

      'Debugging production or staging JWT authentication failures by inspecting header algorithms, expiration (`exp`) timestamps, and HS256 signatures safely.',
      'Generating and verifying bcrypt, SHA-256, or HMAC hashes when seeding local development databases or validating webhook signatures.',
      'Testing API authorization headers, base64url encoding edge cases, and cryptographic checksums without writing one-off scripts.'
    ],
    techDetails: [
      'Cryptographic operations execute inside local browser Web Crypto and native-speed routines, avoiding network interception and server-side request logging.',
      'Strict RFC 7519 base64url decoding handles missing padding and UTF-8 claim characters accurately, while signature checks run in constant-time verification paths.',
      'No telemetry or payload analytics inspect your pasted secrets or tokens.'
    ],
    privacyComparison: [
      'Pasting live JWTs, HMAC secrets, or user passwords into cloud-hosted web debuggers is one of the fastest ways to leak credentials into third-party access logs. Running verification locally keeps secrets strictly inside browser memory.',
      'You can even open your browser Network tab while clicking Verify to confirm zero outbound requests occur.'
    ],
    pitfalls: [
      { heading: 'Valid JWT fails signature verification', body: 'Check for stray trailing spaces or newlines in your shared secret, and confirm the token header uses HS256 rather than an asymmetric algorithm like RS256 or ES256.' },
      { heading: 'Expired token still shows valid signature', body: 'Signature verification confirms the payload was not tampered with, while `exp` and `nbf` claims control time validity. Inspect both before debugging auth middleware.' },
      { heading: 'High bcrypt cost freezes older phones', body: 'Cost factors of 10 to 12 are standard for web apps; jumping to cost 14+ quadruples work per increment and can take several seconds on mobile CPUs.' }
    ],
    extraFaqs: [
      { q: 'Are my JWT secrets or passwords sent over the network?', a: 'Never. All signing, hashing, and verification run 100% inside your local browser tab with zero outbound requests.' },
      { q: 'Can I verify tokens offline?', a: 'Yes. Once the page loads, all cryptographic routines run without an internet connection.' },
      { q: 'Does this support both signing and verifying?', a: 'Yes—you can generate fresh signed outputs for testing and immediately paste existing tokens or hashes back in to verify integrity.' }
    ],
    features: ['Zero-network local cryptographic execution', 'Standards-compliant RFC 7519 & Web Crypto', 'Instant sign, hash, decode & verify', 'Safe for staging secrets and auth debugging'],
    companionSlugs: ['jwt-hs256-signer', 'bcrypt', 'json-studio', 'base64']
  },
  'dev-data': {
    key: 'dev-data',
    schemaCategory: 'DeveloperApplication',
    inputNoun: 'structured code or data payload',
    outputNoun: 'formatted, validated, or converted data',
    privacySubject: 'API responses, database dumps, environment configs, and proprietary schemas',
    standardsNote: 'Validates strict JSON (RFC 8259), YAML, TOML, XML, SQL, CSV (RFC 4180), and developer config specifications directly inside browser memory.',
    step1: 'Paste your raw data, config snippet, or drop a local file into the workspace above.',
    step2: 'Select the desired formatting, indentation, conversion target, or schema validation mode.',
    step3: 'Review inline syntax error line numbers or live transformed output immediately.',
    step4: 'Copy the clean result or download it as a formatted file ready to commit to your repository.'
    ,
    useCases: [
      'Prettifying minified API payloads, webhook logs, or HAR network captures to track down nested field mismatches during debugging.',
      'Converting between JSON, YAML, TOML, CSV, and SQL schemas when migrating configs across CI pipelines, Docker Compose, or Kubernetes manifests.',
      'Validating syntax, escaping special characters, or inspecting local database and structured files before deploying to production.'
    ],
    techDetails: [
      'Strict parsers pinpoint exact line and column numbers for trailing commas, unescaped quotes, or broken indentation rather than failing silently.',
      'UTF-8 characters, nested arrays, large numeric strings, and multi-line values are preserved cleanly during format conversion.',
      'Running locally lets you inspect multi-megabyte JSON or CSV exports without hitting cloud payload size caps.'
    ],
    privacyComparison: [
      'Developer payloads frequently include customer records, internal hostnames, SQL schemas, and API keys. Processing them inside your browser keeps production data out of third-party paste servers and analytics logs.',
      'Instant local parsing also feels noticeably faster than posting large files over HTTP.'
    ],
    pitfalls: [
      { heading: 'JSON parse fails on trailing commas or comments', body: 'Standard JSON (RFC 8259) forbids trailing commas and `//` comments, even though JavaScript and JSONC allow them. Remove trailing commas before validating strict JSON.' },
      { heading: 'YAML indentation errors from mixed tabs and spaces', body: 'YAML requires spaces for indentation and rejects literal tab characters. Convert tabs to two spaces before parsing.' },
      { heading: '64-bit integer precision loss in JavaScript', body: 'Numbers above 2^53 - 1 (such as Snowflake IDs) can round if treated as IEEE-754 floats. Keep large IDs quoted as strings in JSON APIs.' }
    ],
    extraFaqs: [
      { q: 'Is it safe to paste internal API responses or database rows here?', a: 'Yes. All parsing, formatting, and conversion execute locally in your browser with zero server uploads.' },
      { q: 'How large of a file can I format or convert?', a: 'Files up to tens of megabytes process smoothly on desktop browsers, bounded only by your local tab memory.' },
      { q: 'Does it preserve UTF-8 symbols and non-Latin text?', a: 'Yes. Full Unicode text—including accented characters, CJK scripts, and emojis—is preserved without corruption.' }
    ],
    features: ['Zero-upload local parsing and formatting', 'Exact syntax error diagnostics', 'Handles large payloads in browser memory', 'Clean copy and file download'],
    companionSlugs: ['json-studio', 'jwt-hs256-signer', 'mcp-config-builder', 'llms-txt-generator-validator']
  },
  'fivem-lua': {
    key: 'fivem-lua',
    schemaCategory: 'DeveloperApplication',
    inputNoun: 'FiveM server parameters',
    outputNoun: 'ready-to-drop Lua config or manifest',
    privacySubject: 'custom FiveM RP server economies, gang hierarchies, weapon tuning, and private resource configs',
    standardsNote: 'Outputs clean Lua 5.4 table syntax compatible with QBCore, Qbox, ESX, ox_lib, PolyZone, and standard FiveM `fxmanifest.lua` resource conventions.',
    step1: 'Fill in your resource names, job grades, coordinates, permissions, or balance values in the structured form above.',
    step2: 'Select your target framework convention (such as QBCore, ESX, or ox_lib) and toggle optional flags or nested entries.',
    step3: 'Inspect the live generated Lua block or server.cfg snippet to confirm brackets, quotes, and vector coordinates look right.',
    step4: 'Copy the generated Lua directly into your server resource folder and restart the resource with `ensure` to test in-game.'
    ,
    useCases: [
      'Setting up new RP server jobs, gang grades, paychecks, and boss menus without hunting down missing commas in 500-line Lua tables.',
      'Generating clean ACE permission blocks, vehicle handling presets, weapon shop inventories, or PolyZone boundary coordinates in minutes.',
      'Standardizing configuration files across development and live FiveM servers so junior staff can edit server rules safely.'
    ],
    techDetails: [
      'Every string, nested Lua table, and `vector3` / `vector4` coordinate is properly escaped and indented so FiveM parses it cleanly on resource startup.',
      'Boolean flags, numeric weights, and grade indices follow strict Lua typing rather than stringified values that break framework lookups.',
      'Runs 100% in your browser so you can edit server configs alongside your local TxAdmin panel or VS Code window with zero latency.'
    ],
    privacyComparison: [
      'Private RP communities guard their custom economy numbers, hidden stash coordinates, and ACE admin identifiers closely. Generating configs locally ensures your server structure never lands on a shared paste site.',
      'Everything works offline as well, which is handy when preparing major server wipe updates locally before pushing to production.'
    ],
    pitfalls: [
      { heading: 'Resource fails to start with a Lua syntax error', body: 'Check that you did not drop the generated table inside an unclosed outer bracket when pasting into an existing `shared/jobs.lua` or `config.lua` file.' },
      { heading: 'Job or gang name casing mismatch', body: 'QBCore and ESX keys are case-sensitive lowercase strings (for example, `police` rather than `Police`). Keep internal keys lowercase and use the `label` field for display names.' },
      { heading: 'ACE permissions not taking effect', body: 'Ensure `add_ace` and `add_principal` lines execute before the resource that checks them in `server.cfg`, and verify identifier prefixes (`license:`, `discord:`, `fivem:`).' }
    ],
    extraFaqs: [
      { q: 'Does the generated Lua work with QBCore, Qbox, and ESX?', a: 'Yes. The generator formats standard Lua tables and framework-compatible keys so you can paste straight into your resource config.' },
      { q: 'Are my server identifiers or coordinates stored anywhere?', a: 'No. All config generation runs locally in your browser and clears when you close or refresh the page.' },
      { q: 'Can I tweak the output after copying it?', a: 'Yes—the output is plain, cleanly indented Lua or CFG text that you can freely customize in VS Code or any text editor.' }
    ],
    features: ['Valid Lua 5.4 & FiveM config output', 'Clean indentation and escaped strings', 'Zero server upload for private RP configs', 'Copy-ready for QBCore, ESX & ox_lib'],
    companionSlugs: ['json-studio', 'discord-timestamp-generator', 'mcp-config-builder', 'base64']
  },
  'tax-finance': {
    key: 'tax-finance',
    schemaCategory: 'FinanceApplication',
    inputNoun: 'income, tax, or invoice figures',
    outputNoun: 'itemized calculation or printable document',
    privacySubject: 'personal salaries, business revenue, tax brackets, and client billing details',
    standardsNote: 'Uses published 2026 statutory tax slabs, standard deductions, marginal relief rules, or GST/VAT split logic with clear line-by-line breakdowns.',
    step1: 'Enter your gross income, invoice line items, tax regime, or filing status into the fields above.',
    step2: 'Toggle applicable deductions, allowances, surcharge options, or regional rates to match your exact scenario.',
    step3: 'Review the itemized slab-by-slab breakdown, effective rate, and net take-home or payable total updating live.',
    step4: 'Export, print, or save the calculation summary for budgeting, payroll verification, or sharing with your accountant.'
    ,
    useCases: [
      'Comparing net take-home pay across competing job offers or checking how a raise interacts with marginal tax brackets and statutory deductions.',
      'Generating clean, compliant GST invoices, credit notes, or expense summaries with automatic tax splits and grand totals.',
      'Estimating customs landed costs, property stamp duty, or quarterly tax liabilities before committing to a purchase or contract.'
    ],
    techDetails: [
      'All arithmetic runs locally in double-precision math with transparent intermediate lines so you can verify every bracket, cess, surcharge, or rounding step.',
      'No personal PAN, SSN, CPF, or salary figures are transmitted to ad networks or external financial lead-generation brokers.',
      'Printable invoice and summary views format cleanly onto standard A4 and Letter sheets via your browser print dialog.'
    ],
    privacyComparison: [
      'Many online salary and tax calculators act as lead-capture funnels that log your income figures or gate results behind an email signup. Running every calculation locally keeps your financial numbers completely private.',
      'You can run unlimited what-if scenarios side by side without pop-ups, logins, or tracking forms.'
    ],
    pitfalls: [
      { heading: 'Confusing marginal rate with effective tax rate', body: 'Moving into a higher bracket only taxes the income above that threshold at the higher percentage, not your entire income. Check the effective rate line for your true overall percentage.' },
      { heading: 'Forgetting employer vs. employee statutory shares', body: 'Payroll deductions like pension, social insurance, or health levies often split between employer and employee contributions. Confirm you entered gross base pay rather than total CTC.' },
      { heading: 'Using estimates as formal tax filings', body: 'Local calculators follow published 2026 statutory tables for planning and verification; always confirm special exemptions or regional surtaxes with a licensed tax professional before filing.' }
    ],
    extraFaqs: [
      { q: 'Are my salary or invoice numbers stored on any server?', a: 'No. Every calculation runs strictly inside your browser tab with zero server transmission.' },
      { q: 'Are the 2026 tax brackets and deductions up to date?', a: 'Yes. The calculation tables reflect the published 2026 statutory slabs and standard deductions noted in the tool header.' },
      { q: 'Can I print or save the result as a PDF?', a: 'Yes. Use the built-in export button or your browser Print → Save as PDF option for a clean paper or digital copy.' }
    ],
    features: ['Transparent line-by-line tax & finance math', 'Zero login or lead-capture forms', '100% private local browser calculation', 'Print and PDF-ready summaries'],
    companionSlugs: ['gst-invoice', 'us-2026-federal-tax-calculator', 'india-marginal-relief-calculator', 'calculadora-salario-liquido-2026']
  },
  'id-validator': {
    key: 'id-validator',
    schemaCategory: 'BusinessApplication',
    inputNoun: 'identification or banking code',
    outputNoun: 'checksum validation and decoded metadata',
    privacySubject: 'national IDs, tax registration numbers, IBANs, and corporate identifiers',
    standardsNote: 'Applies official statutory checksum algorithms (ISO 7064 Mod 97-10, Modulo-11, Modulo-23, 11-proef, or country-specific check-digit tables) entirely offline.',
    step1: 'Type or paste the identifier, tax code, or bank account number into the input box above (spaces and hyphens are stripped automatically).',
    step2: 'Run validation to check length, character format, and mathematical check digits in real time.',
    step3: 'Inspect the decoded metadata—such as country code, state or fiscal region, birth date, or embedded entity code where the standard encodes it.',
    step4: 'Copy the normalized string or QA test value straight into your form, spreadsheet, or automated test fixture.'
    ,
    useCases: [
      'Catching single-digit typos in supplier GSTINs, EU VAT numbers, IBANs, or corporate tax IDs before issuing invoices or wiring payments.',
      'Decoding embedded regional or structural fields from national tax codes during onboarding and compliance checks.',
      'Generating mathematically valid dummy identifiers for software QA, staging databases, and form-validation unit tests.'
    ],
    techDetails: [
      'Checksum verification catches over 98% of single-digit entry errors and adjacent digit transpositions instantaneously without calling any external government API.',
      'Strict structural parsing separates format errors (wrong length or illegal characters) from checksum failures so you know exactly what to fix.',
      'All validation executes offline inside your browser, keeping real customer and employee IDs strictly confidential.'
    ],
    privacyComparison: [
      'Sending real tax IDs, social security codes, or bank IBANs to an unknown validation API exposes personally identifiable information to third-party servers. Offline checksum math verifies structure with zero data transmission.',
      'Finance teams and developers can verify sensitive identifiers safely without breaching GDPR, LGPD, or internal data-handling rules.'
    ],
    pitfalls: [
      { heading: 'Valid checksum does not prove an active government registration', body: 'Mathematical validation confirms a number is structurally valid and free of typos, not whether the business is currently active or in good standing with tax authorities.' },
      { heading: 'Copy-paste formatting characters', body: 'Invisible Unicode spaces or dashes copied from PDFs can trip strict parsers. Use the normalized output string when pasting into banking or ERP portals.' },
      { heading: 'Using generated test IDs on live forms', body: 'QA-generated identifiers satisfy checksum math for software testing only and must never be submitted on real legal, banking, or government filings.' }
    ],
    extraFaqs: [
      { q: 'Does this send my ID or IBAN to an external server?', a: 'Never. All checksum math and decoding run 100% locally inside your browser.' },
      { q: 'Can this verify if a company is currently active?', a: 'No. It verifies official format and check-digit math offline; live registration status must be checked on the official government registry.' },
      { q: 'Why did my valid-looking number fail the check?', a: 'A single mistyped digit or swapped pair of digits breaks the official check digit. Double-check the source document for transposed characters.' }
    ],
    features: ['Offline statutory check-digit math', 'Instant structural and metadata decoding', 'Zero PII transmission or server logs', 'Safe for finance, ERP, and QA teams'],

    companionSlugs: ['iban-validator-calculator', 'india-gstin-validator-decoder', 'gerador-validador-cnpj-alfanumerico', 'gerador-validador-cpf']
  },
  'media-av': {
    key: 'media-av',
    schemaCategory: 'MultimediaApplication',
    inputNoun: 'audio, video, or subtitle file',
    outputNoun: 'processed media asset',
    privacySubject: 'unreleased podcasts, client video shoots, voice memos, and internal meeting recordings',
    standardsNote: 'Handles standard browser-native and local media formats (MP3, WAV, MP4, WebM, GIF, SRT/VTT) without uploading gigabytes of footage to cloud render farms.',
    step1: 'Drop your audio clip, video file, or subtitle track into the workspace above, or grant temporary local mic/camera access for hardware tests.',
    step2: 'Choose your trim range, output format, bitrate, frame rate, or playback option using the controls provided.',
    step3: 'Run the conversion or analysis locally—progress updates in real time inside your browser tab.',
    step4: 'Preview the output right on the page and download the clean file with zero watermarks.'
    ,
    useCases: [
      'Trimming podcast clips, converting voice memos, or extracting audio tracks without waiting 15 minutes to upload a 200 MB video.',
      'Checking microphone levels, webcam framing, speaker channels, or subtitle timing before joining an important call or publishing a video.',
      'Creating lightweight animated GIFs, thumbnails, or web-ready clips for documentation, bug reports, and social posts.'
    ],
    techDetails: [
      'Local audio and video pipelines process frames and PCM samples directly in browser memory, avoiding double transcoding and cloud queue delays.',
      'Hardware test tools read your browser MediaDevices stream locally and immediately release the mic or camera when you stop or leave the page.',
      'Works on modern desktop and mobile browsers without installing bloated desktop transcoders.'
    ],
    privacyComparison: [
      'Raw video footage, voice recordings, and meeting audio often include private conversations and unreleased material. Keeping media processing inside your own browser prevents raw recordings from ever leaving your machine.',
      'You also save substantial mobile or office bandwidth by skipping multi-hundred-megabyte uploads.'
    ],
    pitfalls: [
      { heading: 'Very large 4K videos hit browser memory limits', body: 'Browser tabs have a finite RAM ceiling (typically 2–4 GB). For multi-gigabyte 4K feature edits, trim into shorter clips first or use a desktop NLE.' },
      { heading: 'Browser blocks mic or camera access', body: 'Check the site permissions icon in your browser address bar and confirm no other video-conferencing app holds exclusive access to the device.' },
      { heading: 'Audio codec mismatch on older players', body: 'If a converted clip plays silently in a legacy media player, export to standard MP3/WAV for audio or H.264/AAC MP4 for universal playback.' }
    ],
    extraFaqs: [
      { q: 'Are my audio or video files uploaded to a cloud server?', a: 'No. Every conversion, trim, and hardware check runs strictly inside your browser.' },
      { q: 'Do exported videos or GIFs have watermarks?', a: 'Never. Your exported media is completely clean and unrestricted.' },
      { q: 'Does microphone or webcam testing record anything?', a: 'Only locally in temporary browser memory if you explicitly start a test recording; nothing is ever transmitted externally.' }
    ],
    features: ['Zero-upload local audio & video processing', 'No cloud render queues or watermarks', 'Supports common web media formats', 'Private local device testing'],
    companionSlugs: ['audio-to-pdf', 'text-to-speech', 'mic-test', 'webcam-test']
  },
  'text-social': {
    key: 'text-social',
    schemaCategory: 'UtilitiesApplication',
    inputNoun: 'text, Markdown, or social post',
    outputNoun: 'formatted, analyzed, or cleaned copy',
    privacySubject: 'unpublished articles, client drafts, internal memos, and social campaigns',
    standardsNote: 'Handles full UTF-8 Unicode graphemes (including compound emojis and non-Latin scripts), standard Markdown syntax, and platform character limits accurately.',
    step1: 'Paste or type your draft into the text editor above—counts, previews, and transformations update as you type.',
    step2: 'Choose your formatting rule, case style, diff comparison, or platform preview preset.',
    step3: 'Review the live output, truncation fold preview, or character breakdown right next to your input.',
    step4: 'Click copy to grab the clean output and paste it directly into your CMS, LinkedIn, X, Bluesky, or code editor.'
    ,
    useCases: [
      'Checking exact grapheme and character limits for X (280), Bluesky (300), Threads (500), and LinkedIn mobile "See More" folds before publishing.',
      'Cleaning messy copy-pasted text from PDFs or emails by stripping duplicate lines, stray line breaks, or invisible zero-width characters.',
      'Comparing two contract or article revisions side by side, converting Markdown to clean HTML, or measuring reading time accurately.'
    ],
    techDetails: [
      'Grapheme-aware counting treats multi-codepoint emojis (such as family or flag emojis) as single visual characters instead of inflating counts with raw UTF-16 code units.',
      'Real-time processing happens on every keystroke inside local memory with zero network round trips.',
      'Preserves intentional paragraph breaks, punctuation, and multilingual scripts cleanly.'
    ],
    privacyComparison: [
      'Draft press releases, confidential memos, and client copy should not be pasted into ad-heavy online text tools that log clipboard inputs. Running locally keeps every word inside your browser tab.',
      'Writers and marketers can also use the workspace offline while traveling.'
    ],
    pitfalls: [
      { heading: 'Unicode bold text hurts screen-reader accessibility', body: 'Mathematical bold Unicode characters look eye-catching in social feeds, but screen readers may spell them out awkwardly. Use them sparingly on short headings rather than full paragraphs.' },
      { heading: 'Smart quotes breaking code or CSV imports', body: 'Word processors turn straight quotes into curly typographic quotes. Run a clean-text pass before pasting prose into code, JSON, or CSV files.' },
      { heading: 'Mobile fold cuts off your hook mid-sentence', body: 'LinkedIn and social apps truncate posts earlier on phones than on desktop monitors. Place your main takeaway inside the first 120–140 characters.' }
    ],
    extraFaqs: [
      { q: 'Is the text I paste saved or used to train AI models?', a: 'Never. Your text stays strictly in local browser memory and disappears as soon as you clear or close the tab.' },
      { q: 'Does this handle non-English scripts and emojis accurately?', a: 'Yes. Full Unicode support ensures accented European, Indian, Arabic, CJK, and emoji characters count and format accurately.' },
      { q: 'Can I use this offline?', a: 'Yes. Once loaded, all text transformations and counters work without an internet connection.' }
    ],
    features: ['Instant real-time text & Markdown tools', 'Accurate Unicode grapheme handling', 'Zero clipboard logging or server uploads', 'Works offline on desktop and mobile'],
    companionSlugs: ['social-thread-grapheme-counter', 'linkedin-post-formatter', 'pdf-to-markdown', 'json-studio']
  },
  'calc-general': {
    key: 'calc-general',
    schemaCategory: 'UtilitiesApplication',
    inputNoun: 'numbers, units, or dates',
    outputNoun: 'instant computed result',
    privacySubject: 'personal budgets, engineering measurements, project schedules, and academic data',
    standardsNote: 'Uses high-precision IEEE-754 floating-point math, ISO 8601 date/time rules, and verified unit conversion factors directly in your browser.',
    step1: 'Enter your starting figures, dates, or unit values into the labeled input fields above.',
    step2: 'Adjust secondary parameters, timezones, precision settings, or comparison scenarios as needed.',
    step3: 'Read the instant computed answer along with any step-by-step intermediate values or visual charts.',
    step4: 'Copy the final numbers or share the formatted result in your spreadsheet, report, or message.'
    ,
    useCases: [
      'Double-checking engineering, science, or financial formulas quickly without building a throwaway spreadsheet.',
      'Planning project timelines, timezone overlaps, age/duration intervals, or loan and savings projections with instant slider feedback.',
      'Checking AI token budgets, GPU VRAM needs, or hardware readiness locally before provisioning cloud resources.'
    ],
    techDetails: [
      'Every formula recalculates instantaneously on input change with clean rounding controls and clear unit labels.',
      'Date and timestamp calculations honor leap years, month lengths, and UTC/local timezone offsets accurately.',
      'Zero server calls mean you get immediate answers even on spotty connections.'
    ],
    privacyComparison: [
      'Whether you are modeling personal savings, freelance rates, or internal infrastructure costs, local browser calculation ensures your numbers never leave your device or trigger retargeting ads.',
      'There are no login prompts, paywalled results, or rate limits.'
    ],
    pitfalls: [
      { heading: 'Mixing imperial and metric units', body: 'Double-check unit dropdowns before copying results into engineering or shipping specs—especially ounces vs. grams and miles vs. kilometers.' },
      { heading: 'Timezone daylight saving shifts', body: 'When scheduling future dates across regions, confirm whether either region crosses a Daylight Saving Time transition between now and the target date.' },
      { heading: 'Rounding intermediate steps too early', body: 'Keep full precision during multi-step calculations and round only the final reported figure to avoid cumulative drift.' }
    ],
    extraFaqs: [
      { q: 'Are my inputs saved anywhere?', a: 'No. All calculations happen locally in your browser memory and are not sent to any server.' },
      { q: 'Does this work on phones and tablets?', a: 'Yes. Every input field uses mobile-friendly numeric keyboards and responsive layouts.' },
      { q: 'Is there any limit on how many calculations I can run?', a: 'No—run as many scenarios and comparisons as you need completely free.' }
    ],
    features: ['Instant real-time browser calculation', 'Clear step-by-step breakdown', 'Zero tracking or login walls', 'Mobile-friendly and offline-capable'],
    companionSlugs: ['llm-token-cost-calculator', 'local-llm-vram-calculator', 'discord-timestamp-generator', 'us-2026-federal-tax-calculator']
  },
  'qr-business': {
    key: 'qr-business',
    schemaCategory: 'BusinessApplication',
    inputNoun: 'business, payment, or link details',
    outputNoun: 'scannable QR code or business document',
    privacySubject: 'merchant UPI/Pix/SEPA payment IDs, customer phone numbers, and invoice details',
    standardsNote: 'Follows ISO/IEC 18004 QR error-correction levels (L/M/Q/H), EMVCo / NPCI UPI / EPC-QR payment specs, and clean print-ready SVG/PNG output.',
    step1: 'Enter your URL, payment identifier, merchant name, amount, or business details into the form above.',
    step2: 'Select error-correction level, size, or layout options so the generated code scans reliably in print and on screens.',
    step3: 'Test-scan the live preview directly from your monitor using your smartphone camera before printing.',
    step4: 'Download the sharp PNG, SVG, or printable PDF—your QR codes never expire and never route through a paid redirect tracker.'
    ,
    useCases: [
      'Creating permanent UPI, Pix, or SEPA EPC-QR payment stands for retail counters, cafes, and freelance invoices with zero middleman fees.',
      'Printing high-contrast WhatsApp, Wi-Fi, vCard, or menu QR codes on flyers, packaging, and table tents that keep working indefinitely.',
      'Issuing clean GST invoices, quotations, proforma bills, and receipts directly from a browser without recurring accounting subscriptions.'
    ],
    techDetails: [
      'Generated QR codes encode your destination data directly (static QR), so they never break if a third-party URL shortener shuts down or demands a monthly renewal.',
      'SVG exports scale cleanly to any physical poster or billboard size without pixelation, while PNG exports drop straight into digital invoices.',
      'Payment QR payloads verify mandatory checksums (such as EMVCo CRC-16 or SEPA 331-byte UTF-8 caps) before rendering.'
    ],
    privacyComparison: [
      'Many free QR generators secretly wrap your link or payment string in a tracking redirect that logs every customer scan and later locks the code behind a paywall. Generating static codes locally guarantees full ownership and privacy.',
      'Your merchant bank IDs, client contact details, and invoice amounts stay strictly on your own device.'
    ],
    pitfalls: [
      { heading: 'QR code fails to scan on dark backgrounds', body: 'Always keep a bright, quiet-zone margin around the QR matrix and maintain high dark-on-light contrast. Inverted light-on-dark codes fail on many older scanner apps.' },
      { heading: 'Packing too much text into a small printed code', body: 'Long URLs create dense dot grids that blur when printed under 2 cm wide. Shorten tracking parameters or increase physical print size.' },
      { heading: 'Skipping a real phone scan test', body: 'Before printing 500 flyers or sending out an invoice batch, scan the preview with both an iPhone and an Android payment or camera app.' }
    ],
    extraFaqs: [
      { q: 'Will my QR codes ever expire or stop working?', a: 'Never. These are direct static QR codes generated locally with no redirect server in the middle, so they work forever.' },
      { q: 'Are there any scan limits or monthly fees?', a: 'No. Once downloaded, your QR code can be scanned an unlimited number of times for free.' },
      { q: 'Can I use SVG output for commercial printing?', a: 'Yes. Vector SVG files print razor-sharp at any size from business cards to storefront banners.' }
    ],
    features: ['Permanent static QR codes that never expire', 'Zero redirect tracking or scan caps', 'Print-ready PNG, SVG, and PDF exports', '100% browser-local business privacy'],
    companionSlugs: ['qr-generator', 'upi-qr-generator', 'gst-invoice', 'epc-qr-girocode-generator']
  },
  'business-collab': {
    key: 'business-collab',
    schemaCategory: 'BusinessApplication',
    inputNoun: 'event, team, or business details',
    outputNoun: 'ready-to-share document, agenda, or file',
    privacySubject: 'attendee lists, client names, internal plans, and unpublished event details',
    standardsNote: 'Exports use open, portable formats — Markdown for docs and wikis, iCalendar (.ics, RFC 5545) for calendar invites, and print-ready layouts sized in millimetres — so the result drops into the tools your team already uses.',
    step1: 'Enter your event, team, or business details into the form above — names, times, and lists stay in this browser tab.',
    step2: 'Adjust the options and watch the preview update live; totals, times, and layouts recalculate as you type.',
    step3: 'Check the preview once against your source details, especially names, dates, and anything you pasted in bulk.',
    step4: 'Copy the result or download the file and share it with your team, attendees, or clients — no account or watermark is added.',
    useCases: [
      'Planning meetups, workshops, and conference sessions with a run-of-show everyone can follow, then sending the agenda as Markdown or a calendar invite.',
      'Preparing attendee badges, packing slips, receipts, and other small business documents without a subscription design or accounting suite.',
      'Sharing plans and files with collaborators while keeping client names, attendee emails, and internal notes off third-party servers.',
    ],
    techDetails: [
      'Everything is computed locally with plain arithmetic and text formatting, so results are instant and identical every time you reopen the page.',
      'Calendar exports follow the iCalendar standard, which Google Calendar, Outlook, and Apple Calendar all import without conversion.',
      'Print layouts are sized in real millimetres with margins for home and office printers, so badges and slips come out at true size.',
    ],
    privacyComparison: [
      'Event platforms and document SaaS tools keep attendee lists, client details, and internal plans on their servers, often behind an account. Generating the same document locally keeps that information on your own device.',
      'There is no sign-up wall, per-seat pricing, or export limit between you and a finished agenda, badge sheet, or business document.',
    ],
    pitfalls: [
      { heading: 'Pasted lists with stray blank lines', body: 'When you paste names or agenda items in bulk, remove empty lines and trailing commas first so counts and times stay correct.' },
      { heading: 'Times in the wrong timezone', body: 'Double-check the start time and timezone before sending a calendar invite — attendees in other cities will see it converted to their local time.' },
      { heading: 'Printing at fit-to-page scale', body: 'For badges and slips, print at 100% scale rather than fit-to-page, or the physical size will shrink below the card or label stock.' },
    ],
    extraFaqs: [
      { q: 'Do I need an account to export my document?', a: 'No. Fill in the form, preview, and copy or download immediately — nothing is uploaded and no sign-up is required.' },
      { q: 'Can I share the result with my team?', a: 'Yes. Exports are standard files (Markdown, .ics calendar invites, printable sheets) that open in the tools your team already uses.' },
      { q: 'Is my attendee or client data stored anywhere?', a: 'No. Names, emails, and business details are processed only in your browser tab and are never sent to a server.' },
    ],
    features: ['No account or sign-up required', 'Portable Markdown, .ics, and print exports', 'Live preview as you type', 'Attendee and client data stays on-device'],
    companionSlugs: ['meetup-agenda-builder', 'conference-badge-maker', 'ics-calendar-generator', 'talk-timer'],
  },
  'graph-student': {
    key: 'graph-student',
    schemaCategory: 'EducationalApplication',
    inputNoun: 'data series, equations, or study material',
    outputNoun: 'publication-ready chart or study asset',
    privacySubject: 'lab measurements, thesis datasets, assignments, and exam notes',
    standardsNote: 'Generates crisp vector SVG charts, accurate mathematical plots, and clean citation or study outputs ready for Word, LaTeX, and PDF reports.',
    step1: 'Enter your X/Y data points, formula, or source text into the workspace above.',
    step2: 'Customize axis labels, titles, gridlines, scale, or formatting style to match your lab manual or assignment rubric.',
    step3: 'Inspect the live rendered plot or formatted output to verify units, data points, and legibility.',
    step4: 'Export as crisp SVG, PNG, or clean text to drop straight into your lab report, slides, or thesis.'
    ,
    useCases: [
      'Plotting physics, chemistry, and engineering lab data with clean axes, error bars, or trend lines for university practical submissions.',
      'Formatting citations, flashcards, or mathematical expressions cleanly without fighting finicky spreadsheet chart defaults.',
      'Generating publication-quality vector diagrams that stay sharp when printed on A4 lab sheets or projected in seminars.'
    ],
    techDetails: [
      'Vector SVG rendering keeps axis ticks, gridlines, and legends razor-sharp at any zoom level or print DPI.',
      'Real-time local updates let you spot outlier data points or mistyped decimal places immediately.',
      'Works on laptops, Chromebooks, and tablets in campus labs even without stable Wi-Fi.'
    ],

    privacyComparison: [
      'Unpublished lab results, student assignments, and research datasets remain completely on your device without requiring an institutional account or cloud upload.',
      'You can export unlimited figures with zero watermarks or student-trial expirations.'
    ],
    pitfalls: [
      { heading: 'Missing axis units on lab graphs', body: 'Always include physical units in parentheses on both axis titles (for example, "Time (s)" and "Voltage (mV)") before exporting for grading.' },
      { heading: 'Misaligned decimal separators in pasted CSV data', body: 'Check whether your lab spreadsheet uses commas or periods for decimals before pasting multi-row tables.' },
      { heading: 'Low-resolution screenshots instead of vector export', body: 'Avoid taking screenshots of plots; use the direct SVG or high-DPI PNG export so lines stay crisp in printed PDFs.' }
    ],
    extraFaqs: [
      { q: 'Can I paste the exported graph directly into Word, Google Docs, or LaTeX?', a: 'Yes. High-resolution PNG works everywhere in Word and Google Docs, while SVG scales cleanly for web and LaTeX workflows.' },
      { q: 'Is there any watermark on exported student charts?', a: 'No. Every chart and study export is completely clean and free of watermarks.' },
      { q: 'Do I need to create an account to save my work?', a: 'No account is required—open the page, plot your data, and download immediately.' }
    ],
    features: ['Crisp vector SVG & high-DPI PNG charts', 'Instant real-time plotting in browser', 'Zero watermarks or student paywalls', 'Offline-capable for labs and classrooms'],
    companionSlugs: ['merge-pdf', 'compress-pdf-to-100kb', 'pdf-to-markdown', 'ocr-pdf']
  }
};

function classifyTool(tool: ToolDef): DomainProfile {
  const s = tool.slug.toLowerCase();
  const c = tool.category;
  const m = tool.module;

  if (s.includes('fivem') || s.includes('qbcore') || s.includes('esx') || s.includes('polyzone') || s.includes('txadmin') || s.includes('ox-')) {
    return PROFILES['fivem-lua'];
  }
  if (s.includes('compress-pdf') || s.includes('pdf-to-100kb') || s.includes('pdf-to-200kb') || s.includes('pdf-to-500kb') || s.includes('shrink-pdf')) {
    return PROFILES['pdf-compress'];
  }
  if (c === 'Essential PDF') return PROFILES['pdf-core'];
  if (c === 'Edit & Annotate') return PROFILES['pdf-edit'];
  if (c === 'Security & Privacy') return PROFILES['pdf-security'];
  if (c === 'Convert to PDF' || c === 'Convert from PDF' || c === 'AI & Smart') return PROFILES['pdf-convert'];
  if (c === 'Image & Design') return PROFILES['image-studio'];
  if (c === 'CSS & Color Design') return PROFILES['css-color'];
  if (c === 'Audio & Video') return PROFILES['media-av'];
  if (c === 'Text & Markdown') return PROFILES['text-social'];
  if (m === 'graph-studio' || m === 'zp-hmisc') return PROFILES['graph-student'];

  if (s.includes('jwt') || s.includes('bcrypt') || s.includes('hash') || s.includes('hmac') || s.includes('sha') || s.includes('aes') || s.includes('rsa') || s.includes('password') || s.includes('totp') || s.includes('uuid') || s.includes('crypto')) {
    return PROFILES['dev-crypto'];
  }
  if (s.includes('validator') || s.includes('validador') || s.includes('verificateur') || s.includes('iban') || s.includes('cpf') || s.includes('cnpj') || s.includes('gstin') || s.includes('codice-fiscale') || s.includes('bsn') || s.includes('dni') || s.includes('houjin')) {
    return PROFILES['id-validator'];
  }
  if (s.includes('tax') || s.includes('irrf') || s.includes('salario') || s.includes('rescisao') || s.includes('ferias') || s.includes('decimo') || s.includes('stamp-duty') || s.includes('tariff') || s.includes('marginal-relief') || s.includes('insurance-salary') || s.includes('invoice') || s.includes('credit-note') || s.includes('expense-report') || s.includes('salary') || s.includes('gst')) {
    return PROFILES['tax-finance'];
  }
  if (s.includes('qr') || s.includes('pix') || s.includes('girocode') || s.includes('whatsapp') || s.includes('boleto')) {
    return PROFILES['qr-business'];
  }
  if (c === 'Business & Collab') return PROFILES['business-collab'];
  if (c === 'Developer & Data') return PROFILES['dev-data'];
  return PROFILES['calc-general'];
}

function buildTitle(tool: ToolDef, seed: number): string {
  const longSuffixes = [
    'Free Local Browser Tool | ZeroPDF',
    'Free Online Tool (No Upload) | ZeroPDF',
    'Private Browser Utility | ZeroPDF',
    'Free Online Tool | ZeroPDF',
    'Local Browser Tool | ZeroPDF',
    'No Upload Needed | ZeroPDF',
  ];
  for (let i = 0; i < longSuffixes.length; i++) {
    const suf = longSuffixes[(seed + i) % longSuffixes.length];
    const candidate = `${tool.name} — ${suf}`;
    if (candidate.length >= 32 && candidate.length <= 60) return candidate;
  }
  for (const suf of ['Free Online Tool | ZeroPDF', 'Private & Free | ZeroPDF', 'Online | ZeroPDF']) {
    const candidate = `${tool.name} — ${suf}`;
    if (candidate.length <= 60) return candidate;
  }
  const short = `${tool.name} | ZeroPDF`;
  if (short.length <= 60) return short;
  return `${tool.name.slice(0, 49).trim()} | ZeroPDF`;
}

function buildDescription(tool: ToolDef, profile: DomainProfile, seed: number): string {
  const base = cleanSentence(tool.desc);
  const tails = [
    `Runs privately inside your browser with zero file uploads.`,
    `Processes ${profile.inputNoun}s directly on your device with no sign-up.`,
    `Free to use locally with clean output and full offline support.`,
    `Fast browser execution keeps your ${profile.inputNoun}s off remote servers.`,
    `Works on desktop and mobile browsers without watermarks or daily caps.`,
    `No account required—everything executes inside your local tab.`,
  ];
  const tail = pick(tails, seed, 2);
  const combined = base.length + 1 + tail.length <= 155 ? `${base} ${tail}` : base;
  if (combined.length <= 155) return combined;
  return combined.slice(0, 152).replace(/\s+\S*$/, '').trim() + '...';
}


// Batch 129: hand-written top-level SEO guide for the merged metadata tool
// (replaces remove-metadata / exif-remover / exif-viewer / image-metadata /
// exif-gps-inspector). One canonical page targeting every query those five
// pages split between them.
function metadataRemoverGuide(): ToolSeoGuide {
  return {
    title: 'Metadata Remover & EXIF Viewer — Free, No Upload | ZeroPDF',
    description:
      'Remove EXIF, GPS, XMP & IPTC metadata from JPEG, PNG, HEIC, WebP, TIFF & PDF — lossless, no size limit, batch, verified clean. Free, 100% in-browser.',
    schemaCategory: 'UtilitiesApplication',
    featureList: [
      'View all EXIF, GPS, XMP, IPTC, ICC and C2PA metadata grouped like ExifTool',
      'Remove all metadata, or GPS / EXIF / XMP / IPTC / comments only',
      'Lossless cleaning — image data copied byte-for-byte, never re-encoded',
      'No file size limit and no upload — everything runs in your browser',
      'Batch clean many files at once with ZIP download',
      'Verified-clean proof: every cleaned file is re-read to show what remains',
      'JPEG, PNG, GIF, WebP, TIFF/DNG/RAW, HEIC/HEIF, AVIF, JPEG XL, BMP, ICO, PSD, SVG, EXR and PDF',
      'GPS coordinates with map link, searchable fields, JSON export',
      'Keep-ICC colour profile and keep-orientation options',
    ],
    intro: [
      'Metadata Remover & EXIF Viewer is the free online ExifTool-style tool that shows you everything hidden inside your photos and PDFs — camera make and model, lens, date and time, GPS location, author, copyright, editing history — and then removes exactly what you choose. It replaces our old Remove Metadata, EXIF Remover, EXIF Viewer, Image Metadata and EXIF GPS Inspector pages with one faster, complete tool.',
      'Unlike most online metadata removers, this tool never re-encodes your image. Cleaning is lossless byte-level surgery: the picture data is copied verbatim and only the metadata segments, chunks and boxes are dropped, so quality is bit-identical and even a 100 MB photo cleans in milliseconds. There is no file size limit, no sign-up, and zero upload — your files never leave this device.',
      'Drop one file or a whole batch. You first see every metadata field grouped by EXIF, GPS, XMP, IPTC, ICC and C2PA, with GPS coordinates linked to a map. Then clean all metadata at once, or remove only the GPS location, only EXIF, only XMP, only IPTC, or only comments — and download files that are re-read and verified clean before you share them.',
    ],
    sections: [
      {
        h2: 'How to Remove Metadata from a Photo or PDF',
        paragraphs: [
          'Removing EXIF and GPS data takes under a minute and works the same for a single screenshot or a batch of camera RAW files:',
        ],
        steps: [
          'Drop your images or PDFs into the tool — JPEG, PNG, HEIC, WebP, TIFF, RAW, AVIF and PDF are all accepted, any size, as many as you like.',
          'Review the metadata panel: every EXIF, GPS, XMP, IPTC, ICC and C2PA field found, grouped and searchable, with a red GPS warning and map link when location data is present.',
          'Choose what to remove — All metadata, GPS location only, EXIF only, XMP only, IPTC only, or Comments only — and optionally keep the ICC colour profile or the orientation tag.',
          'Click Clean, check the verified-clean badge on each file (the cleaned file is re-read to prove zero metadata remains), then download files individually or as one ZIP.',
        ],
      },
      {
        h2: 'What Metadata Reveals About You',
        paragraphs: [
          'Every photo from a phone or camera carries a hidden diary. EXIF data records the exact device, lens, exposure settings and the second the shutter fired. GPS tags store the precise coordinates where you stood — often your home, office or child\u2019s school. XMP and IPTC fields add your name, headline, keywords and full editing history, Photoshop data can embed thumbnails of earlier versions, and C2PA content credentials attach a signed provenance record. PDFs leak author, company, software and creation dates in their document info and XMP stream.',
          'Sharing the original file shares all of it. Social platforms strip some fields, but email, messaging apps, marketplaces, forums and direct downloads usually pass the original through untouched. Cleaning metadata before you share is the only reliable way to control what strangers can learn from your files.',
        ],
        bullets: [
          { heading: 'GPS location', body: 'Latitude, longitude and altitude accurate to a few metres, shown here in decimal degrees with a map link so you can see exactly what others would see.' },
          { heading: 'Device & identity', body: 'Camera make, model, serial numbers, lens, artist, copyright and owner names stored in EXIF, XMP and IPTC fields.' },
          { heading: 'History & thumbnails', body: 'Edit history, software names, original filenames, embedded thumbnails and C2PA provenance that can reveal cropped-out content and workflow.' },
        ],
      },
      {
        h2: 'Supported Formats — Every Image Type and PDF',
        paragraphs: [
          'One tool for every format, old and new. JPEG, PNG and APNG, GIF, WebP, TIFF and BigTIFF, Adobe DNG and camera RAW (Canon CR2/CR3, Nikon NEF, Sony ARW, Olympus ORF, Panasonic RW2, Pentax PEF, Fujifilm RAF), HEIC and HEIF from iPhones, AVIF, JPEG XL, BMP, ICO/CUR icons, Photoshop PSD, SVG, TGA, QOI, OpenEXR, Radiance HDR, Netpbm (PPM/PGM/PBM/PAM) and PDF documents.',
          'For each format the engine understands the real container structure — JPEG APP segments, PNG chunks, WebP RIFF chunks, TIFF IFD trees, HEIF meta items, JPEG XL boxes, PDF info dictionaries and XMP streams — the same structures ExifTool reads. That is why it finds fields simpler tools miss, including Photoshop IRB resources, MPF multi-picture data, PNG text chunks, GIF comment extensions and trailing data appended after the image.',
        ],
      },
      {
        h2: 'Lossless Cleaning vs. Re-Encoding (and vs. ExifTool)',
        paragraphs: [
          'Most websites "remove EXIF" by decoding your photo and saving it again as a new JPEG. That destroys quality, changes dimensions and colour, strips animation, and fails completely on HEIC, RAW and TIFF files. This tool works like ExifTool\u2019s -all= delete: it removes the metadata containers and copies the image data byte-for-byte, so the cleaned file is the same picture at the same quality, usually smaller by exactly the metadata removed.',
          'You get ExifTool-grade reading and deletion — grouped tags, GPS handling, selective group removal, thumbnail and C2PA stripping — without installing Perl or uploading private photos to a server. Where a format uses absolute internal offsets that must not move (HEIC/HEIF items, camera RAW), metadata payloads are overwritten in place so the file stays valid, and the tool tells you when it does this.',
        ],
      },
      {
        h2: 'Remove GPS Location from Photos Before Sharing',
        paragraphs: [
          'If you only care about location privacy, choose "GPS location only": the GPS IFD is rebuilt out of the EXIF block and GPS properties are stripped from XMP, while camera settings, dates and everything else stay intact. It is the right mode for photographers who want to keep their EXIF portfolio data but never publish where a shot was taken, and for anyone posting photos of home, family or valuables for sale.',
          'The viewer flags every file that contains GPS with a warning in the file list, so in a batch of hundreds you can spot the risky ones instantly, clean them, and verify the coordinates are gone before anything is uploaded anywhere.',
        ],
      },
      {
        h2: 'Common Issues and Quick Fixes',
        paragraphs: ['A few things to know for perfect results:'],
        bullets: [
          { heading: 'Portrait photo rotated after cleaning', body: 'Orientation lives in EXIF. Tick "Keep orientation tag only" and the tool rebuilds a minimal EXIF block containing just the orientation, so the photo displays correctly with everything else removed.' },
          { heading: 'Colours look different', body: 'Removing the ICC profile can shift colours in wide-gamut photos. Tick "Keep ICC colour profile" to preserve exact colour while still deleting all personal metadata.' },
          { heading: 'Password-protected PDF', body: 'Restricted PDFs are decrypted losslessly first. PDFs that need a user password to open must be unlocked first — the tool says so plainly instead of producing a broken file.' },
        ],
      },
    ],
    faqs: [
      {
        q: 'How do I remove EXIF data from a photo online for free?',
        a: 'Drop the photo into Metadata Remover & EXIF Viewer, review the EXIF fields it finds, keep "All metadata" selected, click Clean, and download the verified-clean file. It is free, unlimited, and nothing is uploaded.',
      },
      {
        q: 'Does removing metadata reduce image quality?',
        a: 'No. Cleaning is lossless: image data is copied byte-for-byte and only metadata is dropped. Unlike tools that re-encode to JPEG, your pixels, dimensions, animation and colour stay bit-identical.',
      },
      {
        q: 'Which file formats are supported?',
        a: 'JPEG, PNG/APNG, GIF, WebP, TIFF/BigTIFF, DNG and camera RAW (CR2, CR3, NEF, ARW, ORF, RW2, PEF, RAF), HEIC/HEIF, AVIF, JPEG XL, BMP, ICO, PSD, SVG, TGA, QOI, EXR, HDR, Netpbm and PDF — with no file size limit.',
      },
      {
        q: 'Can I remove only the GPS location and keep other EXIF?',
        a: 'Yes. Choose "GPS location only" and the GPS block plus XMP GPS properties are removed while camera make, settings and dates remain. The GPS warning and map link show you exactly what was exposed.',
      },
      {
        q: 'Is this an online alternative to ExifTool?',
        a: 'Yes — it reads and deletes metadata with ExifTool-style grouping (EXIF, GPS, XMP, IPTC, ICC, Photoshop, C2PA) and selective group removal, entirely in your browser with no installation and no upload.',
      },
      {
        q: 'Are my photos uploaded to a server?',
        a: 'Never. All reading and cleaning happens locally in your browser tab. Zero bytes leave your device, which you can verify in your browser\u2019s network inspector.',
      },
      {
        q: 'Can I clean many photos at once?',
        a: 'Yes. Drop a whole batch, clean everything in one click, see the verified-clean status and size saved per file, and download them individually or as a single ZIP.',
      },
      {
        q: 'How do I know the metadata is really gone?',
        a: 'Every cleaned file is automatically re-read with the same engine and the result is shown per file — "Verified clean — 0 metadata fields remain" — along with the list of exactly what was removed.',
      },
    ],
    workflowLinks: [
      { slug: 'edit-pdf-metadata', name: 'Edit PDF Metadata', reason: 'Edit individual PDF title, author and keyword fields instead of removing them all.' },
      { slug: 'privacy-scanner', name: 'PDF Privacy Scanner', reason: 'Audit a PDF for hidden metadata, scripts, attachments and revisions, then strip them.' },
      { slug: 'image-resize', name: 'Image Resize', reason: 'Resize the cleaned photo to exact dimensions or file-size targets for upload forms.' },
      { slug: 'remove-background', name: 'Remove Background', reason: 'Cut out the subject of your cleaned photo with a transparent background.' },
    ],
  };
}

function subtitleCaseGuide(): ToolSeoGuide {
  return {
    title: 'Subtitle Case Converter for SRT and WebVTT | ZeroPDF',
    description: 'Paste SRT or WebVTT subtitles, change the letter case, then copy or download the result. Timing lines stay as pasted.',
    schemaCategory: 'MultimediaApplication',
    specs: {
      engine: 'Local subtitle text conversion',
      input: 'Pasted SRT or WebVTT text',
      offline: 'Conversion runs on your device after the page loads',
    },
    featureList: [
      'Pasted SRT and WebVTT text',
      'Sentence, title, upper and lower case',
      'Copy output or download subtitles',
    ],
    intro: [
      'Use this tool to change the capitalization of pasted subtitles without retiming them. For example, sentence case changes “WELCOME BACK.” to “Welcome back.”',
    ],
    sections: [
      {
        h2: 'How to change the case of subtitle text',
        paragraphs: ['Paste the text from an SRT or WebVTT file, including its timing lines. Choose a case style and compare the output with your source.'],
        steps: [
          'Paste your captions into Subtitles (SRT or WebVTT).',
          'Choose sentence case, title case, uppercase, or lowercase.',
          'Copy the converted text or download it as a subtitle file.',
        ],
      },
      {
        h2: 'Check the output before replacing your subtitles',
        paragraphs: [
          'Numeric SRT cue numbers and lines containing the timestamp arrow are left as pasted. The converter does not check timing or fix invalid subtitle syntax.',
          'Review stylized WebVTT before publishing. Case conversion can also change written cue IDs, style blocks, comments, or inline tags. Keep the original if you need to restore those details.',
        ],
      },
    ],
    faqs: [
      { q: 'Can I change subtitle case without shifting the timing?', a: 'Yes. Standard timestamp lines are left as pasted. This tool does not shift or validate timestamps.' },
      { q: 'Will styled WebVTT stay identical apart from caption text?', a: 'Not always. Check written cue IDs, comments, style blocks, and inline tags before using the output.' },
      { q: 'Are my subtitles uploaded?', a: 'No. The text is processed in this browser. The editor can save a draft on this device; use Reset with the example to replace it when finished.' },
    ],
    workflowLinks: [],
  };
}

function subtitleTranslatorGuide(tool: ToolDef): ToolSeoGuide {
  return {
    title: 'Subtitle Translator and SRT or WebVTT Editor | ZeroPDF',
    description: tool.desc,
    schemaCategory: 'MultimediaApplication',
    specs: {
      engine: 'Local editing with optional public LibreTranslate',
      input: 'SRT and WebVTT subtitle files',
      offline: 'Automatic translation requires internet access',
    },
    featureList: ['Import, edit, and export SRT or WebVTT', 'Optional online translation with advance disclosure', 'Manual editing without sending captions'],
    intro: [
      'Open SRT or WebVTT subtitles, correct the wording or timing in the cue fields, and export the current cues. You can do that without sending caption text to a translation service.',
      'If you choose online translation, your browser sends each nonblank cue’s text to the public LibreTranslate service at translate.argosopentech.com after you acknowledge the disclosure and explicitly send it. Do not send confidential captions.',
    ],
    sections: [{
      h2: 'Translate subtitles or edit them manually',
      paragraphs: ['Choose a target language and review the count of cue texts before sending. Check your cue text before sending and keep your original file. Import and export can normalize cue timings and drop WebVTT cue IDs or settings; review any inline tags after translating.'],
      steps: ['Import an SRT or WebVTT file.', 'Edit cues manually, or choose Review online translation.', 'Acknowledge the disclosure and choose Send only if you want the service to receive the caption text.', 'Review the result and export the current cues as SRT or WebVTT.'],
    }],
    faqs: [
      { q: 'Does Subtitle Translator send my captions anywhere?', a: 'Manual editing and export do not send captions. Only after you confirm the disclosure and choose Send does the public LibreTranslate service receive cue text, a request to detect the source language, and the target language. It also receives normal request information such as your IP address.' },
      { q: 'Can I edit subtitles without the online service?', a: 'Yes. Import, edit, and export cues manually without choosing Send. Automatic translation requires internet access and depends on service availability.' },
      { q: 'Does Stop sending undo requests?', a: 'No. It stops further requests; anything already sent to the translation service cannot be recalled.' },
    ],
    workflowLinks: [],
  };
}

function pdfAiGuide(tool: ToolDef): ToolSeoGuide {
  const chat = tool.slug === 'chat-with-pdf';
  const action = chat ? 'answer questions about' : 'summarize';
  const local = chat ? 'Local text search' : 'Local extractive summary';
  const payload = chat ? 'up to 28,000 characters of extracted PDF text and your question' : 'up to 28,000 characters of extracted PDF text';
  return {
    title: chat ? 'Chat with PDF — Local Search or Connected AI | ZeroPDF' : 'Summarize PDF — Local Summary or Connected AI | ZeroPDF',
    description: tool.desc,
    schemaCategory: 'UtilitiesApplication',
    specs: {
      engine: local + ' or configured AI provider',
      input: 'PDF documents with selectable text',
      offline: 'Local mode with cached assets; connected AI needs a reachable provider',
    },
    featureList: ['Local PDF text extraction', local, 'Connected AI with a configured provider'],
    intro: [
      'Open a PDF to ' + action + ' its selectable text. Run locally uses ' + local.toLowerCase() + ' in your browser, even if an AI provider is configured.',
      'When a Gemini key or a supported custom provider is configured, you can review an online request and explicitly choose Send. That request includes ' + payload + ' for the provider shown in the review. The original PDF file is not posted. Do not send confidential content.',
    ],
    sections: [
      { h2: 'Check your processing mode before running', paragraphs: ['The tool can load a saved Gemini key from this browser or use the active custom provider. A custom provider with a configured model can make online review available even if this tool’s key field is empty. Run locally never sends document text.'], steps: ['Open a PDF with selectable text.', chat ? 'Enter your question.' : 'Choose local or online processing.', 'Run locally, or review the online request and choose Send only if you want to share the displayed content with the named provider.', 'Review the result.'] },
      { h2: 'What connected AI receives', paragraphs: ['Only choosing Send in the online review sends ' + payload + ' to Gemini or your configured custom endpoint, along with an API credential if required. The provider controls its handling of those requests. Canceling or running locally does not send document text to an AI provider.'] },
    ],
    faqs: [
      { q: 'Does this tool send my PDF contents anywhere?', a: 'Running locally does not send document text to an AI provider. If you review an online request and choose Send, the request includes ' + payload + ' for the provider shown; the original PDF file is not posted.' },
      { q: 'Can I use this tool without a key?', a: 'Yes. Run locally works with or without a configured AI connection. A configured custom provider may make online review available without a key.' },
      { q: 'Can I use a scanned PDF?', a: 'This tool extracts selectable text. Run OCR PDF first if your scan has no text layer.' },
    ],
    workflowLinks: [{ slug: 'ocr-pdf', name: 'OCR PDF', reason: 'Create selectable text from scanned pages before extracting text.' }],
  };
}

function pdfAudioGuide(tool: ToolDef): ToolSeoGuide {
  return {
    title: 'PDF to Audio — Read PDF Text Aloud | ZeroPDF',
    description: tool.desc,
    schemaCategory: 'MultimediaApplication',
    specs: {
      engine: 'Browser PDF text extraction and speech synthesis',
      input: 'PDF documents with selectable text',
      offline: 'Depends on cached assets and a browser-reported local voice',
    },
    featureList: ['Extract and review selectable PDF text', 'Read a bounded text excerpt with a selected browser-reported local voice', 'Copy or download extracted text'],
    intro: [
      'Open a PDF with selectable text. The tool extracts text for review before you choose to start speech. Scanned pages without a text layer need OCR first.',
      'Speech uses the browser speech synthesis interface with a voice explicitly reported as local by the browser. A local-voice report is not an independent guarantee of an operating system’s speech processing or network behavior. If no local voice is reported, speech is unavailable; you can still extract and save text.',
    ],
    sections: [
      { h2: 'Extract text and choose a local voice', paragraphs: ['Review the extracted text and choose a browser-reported local voice before starting speech. Voice availability and quality vary by browser, operating system, and installed voices. Speech reads a bounded excerpt, not an exported audio recording.'], steps: ['Open a PDF with selectable text.', 'Extract and review the text.', 'Choose an available browser-reported local voice and start reading when ready.', 'Stop speech when you finish; copy or download the extracted text if needed.'] },
      { h2: 'What speech and text export do', paragraphs: ['PDF text extraction and text export run in the browser. This tool does not intentionally select a remote or unverified voice for speech. The browser-reported local-service flag does not independently prove what your device or operating system does. The site may make separate requests for resources or analytics.'] },
    ],
    faqs: [
      { q: 'Does PDF to Audio upload my document for speech?', a: 'The tool extracts PDF text in the browser and uses only a voice that the browser reports as local. That report does not independently guarantee device or operating-system network behavior. No speech runs until you choose to start it.' },
      { q: 'What if no local voice is available?', a: 'Speech is unavailable if the browser does not report a local voice. You can still review, copy, and download extracted text.' },
      { q: 'Can I convert a scanned PDF or save an audio file?', a: 'A scan without selectable text needs OCR first. This tool offers browser speech playback and text export, not a downloadable audio recording.' },
    ],
    workflowLinks: [{ slug: 'ocr-pdf', name: 'OCR PDF', reason: 'Create selectable text from scanned pages before extracting text.' }],
  };
}

function passportPhotoGuide(): ToolSeoGuide {
  return {
    title: 'Passport & Visa Photo Maker — Non-Official 300 DPI Print Templates | ZeroPDF',
    description: 'Create non-official 300 DPI print-sized portrait templates and 4x6 printable sheets on-device in your browser with zero photo uploads. Verify official digital and print rules with your issuing agency.',
    schemaCategory: 'MultimediaApplication',
    specs: {
      engine: 'On-device image processing and AI models',
      input: 'JPG, PNG, WebP, HEIC/HEIF portrait photos',
      offline: 'First-time model download needs network; repeat runs can work offline only when all required page assets and cached models remain available in browser storage',
    },
    featureList: [
      '11 physical print-size templates at 300 DPI (US 2x2 in 600x600, India/UK/EU 35x45 mm 413x531, Canada 50x70 mm 590x826, and more — non-official)',
      'On-device browser processing with zero photo uploads — portrait pixels stay on your device',
      'Optional creative AI background removal, Colour Clean for plain backgrounds, or Keep Original background (cropping and re-encoding still modify the original file)',
      'Interactive drag, zoom, brightness, background colour picker, and manual erase/restore touch-up',
      'Exports a 300 DPI print-sized single JPEG plus an 1800x1200 (4x6 inch) multi-copy printable sheet with cut marks',
    ],
    intro: [
      'Passport & Visa Photo Maker creates non-official 300 DPI physical print-size portrait templates and 4x6 inch printable sheets directly on your device without uploading your portrait to a server.',
      'Official online digital passport rules differ from physical print templates and vary by country: US passports require an unaltered original with no software background edits; UK online digital applications require an uncropped, unaltered photo of at least 600x750 pixels (separate from the 35x45 mm print template); India online passport uploads require a 630x810 unaltered white-background photo (separate from 35x45 mm print templates and OCI/visa rules); Canada requires a commercial photographer and professional print (home-printed or self-edited photos are not accepted).',
      'Background segmentation and face-framing detection run locally in your browser using versioned, verified local models. On first visit or first run, the browser may download verified local model files over the network in any mode (AI Remove, Colour Clean, or Keep Original) for background warmup and/or face detection, then cache them locally.',
    ],
    sections: [
      {
        h2: 'How to prepare a 300 DPI print-sized portrait template on-device',
        paragraphs: [
          'Choose a physical print-size template, select a clear front-facing portrait, and pick AI Remove, Colour Clean, or Keep Original background before pressing Run. Always verify official digital or studio-print requirements with your issuing authority.',
        ],
        steps: [
          'Select one of the 11 physical print-size templates and choose AI Remove, Colour Clean, or Keep Original background.',
          'Drop or pick a well-lit, front-facing portrait photo and click Run Passport & Visa Photo Maker.',
          'Drag, zoom, adjust brightness, or use Touch Up Manually (erase/restore) to align your head inside the visual framing guide.',
          'Export the single 300 DPI print-sized JPEG and optional 1800x1200 (4x6 inch) printable sheet, then inspect the final photo against your issuing authority rules.',
        ],
      },
      {
        h2: 'Photo privacy, model downloads, and compliance notice',
        paragraphs: [
          'Your portrait pixels stay in local browser memory and are never uploaded to a server. Opening this page or running any mode may fetch verified local model files into browser cache on first use, alongside normal site page assets and standard site analytics. Repeat runs can work offline only when all required page assets and cached models remain available in browser storage.',
          'Framing guides, head-height estimates, 300 DPI print templates, and optional background/outfit/caption edits are non-official visual helpers and do not constitute official government approval. Cropping and re-encoding alter the original image even in Keep Original background mode—follow your issuing agency rules for official digital uploads or commercial studio prints.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Are my portrait photos uploaded to a server?',
        a: 'No. Background removal, face detection, framing, and JPEG export run on-device in your browser. Zero portrait bytes are uploaded.',
      },
      {
        q: 'Does Passport & Visa Photo Maker need a network connection?',
        a: 'Yes on first use: loading the page and warming or running local segmentation and face-detection models (which may occur in AI Remove, Colour Clean, and Keep Original modes) downloads verified model files into your browser cache. Repeat runs can work offline only if all required page assets and cached models remain available in browser storage.',
      },
      {
        q: 'Does the framing check or 300 DPI print template guarantee passport or visa acceptance?',
        a: 'No. The head-height and centering indicators and 300 DPI print templates are non-official visual helpers only. Official digital rules differ: US prohibits software background edits, UK online digital requires at least 600x750 uncropped/unaltered (separate from 35x45 mm print), India passport upload requires 630x810 unaltered white background (separate from OCI/visa), and Canada requires a commercial photographer rather than home prints or self-edits.',
      },
      {
        q: 'Does Keep Original background leave my photo completely unaltered?',
        a: 'No. Keeping the original background avoids background replacement, but cropping, resizing, and JPEG re-encoding still modify the original file. Use an unedited camera original when your issuing authority forbids cropping or software edits.',
      },
    ],
    workflowLinks: [
      { slug: 'image-compress', name: 'Image Compressor', reason: 'Reduce JPEG file size if an online visa portal enforces a strict KB cap.' },
      { slug: 'remove-background', name: 'Remove Background', reason: 'Create transparent cutouts for general non-passport graphics.' },
      { slug: 'heic-to-jpg', name: 'HEIC to JPG', reason: 'Convert iPhone HEIC photos to standard JPEG before editing.' },
    ],
  };
}

export function getToolSeoGuide(tool: ToolDef): ToolSeoGuide {
  if (tool.slug === 'passport-photo-maker') return passportPhotoGuide();
  if (tool.slug === 'metadata-remover') return metadataRemoverGuide();
  if (tool.slug === 'subtitle-case-converter') return subtitleCaseGuide();
  if (tool.slug === 'subtitle-translator') return subtitleTranslatorGuide(tool);
  if (tool.slug === 'pdf-to-audio') return pdfAudioGuide(tool);
  if (tool.slug === 'chat-with-pdf' || tool.slug === 'summarize-pdf') return pdfAiGuide(tool);
  const profile = classifyTool(tool);
  const seed = hashSlug(tool.slug);
  const specs = ENGINE_SPECS[tool.module] || ENGINE_SPECS.essential;
  const cleanDesc = cleanSentence(tool.desc);

  const presetEntries = tool.preset ? Object.entries(tool.preset) : [];
  const presetSentence = presetEntries.length > 0
    ? `This page comes pre-configured with ready-to-use defaults (${presetEntries.map(([k, v]) => `${k}: ${v}`).join(', ')}) so you can get your exact result without manually dialing settings every time.`
    : `All controls open directly in your browser workspace so you can adjust options, preview changes, and export the final ${profile.outputNoun} in one session.`;

  const openers = [
    `${tool.name} is a free, browser-based utility in the ${tool.category} collection designed for one focused job: ${lowerFirst(cleanDesc)}`,
    `Need a fast way to handle ${tool.name.toLowerCase()} without installing desktop software or uploading files to an external server? ${cleanDesc}`,
    `${cleanDesc} ${tool.name} runs directly inside your browser tab as part of ZeroPDF's ${tool.category} suite, keeping every input and output on your own device.`,
  ];

  const intro = [
    pick(openers, seed, 0),
    `${presetSentence} Unlike conventional web utilities that send your ${profile.inputNoun} to remote cloud queues and gate downloads behind sign-ups or watermarks, ${tool.name} executes locally on your CPU and memory. That gives you predictable speed, unlimited daily runs, and offline reliability on Windows, macOS, Linux, Android, and iOS.`,
  ];

  const toolBySlug = new Map(TOOLS.map((t) => [t.slug, t]));
  const sameCatPeers = TOOLS.filter((t) => t.category === tool.category && t.slug !== tool.slug);
  const companionCandidates: ToolDef[] = [];
  for (const slug of profile.companionSlugs) {
    const found = toolBySlug.get(slug);
    if (found && found.slug !== tool.slug) companionCandidates.push(found);
  }
  for (let i = 0; i < sameCatPeers.length && companionCandidates.length < 4; i++) {
    const peer = sameCatPeers[(seed + i * 7) % sameCatPeers.length];
    if (peer && !companionCandidates.some((x) => x.slug === peer.slug)) {
      companionCandidates.push(peer);
    }
  }
  const workflowLinks = companionCandidates.slice(0, 4).map((peer) => ({
    slug: peer.slug,
    name: peer.name,
    reason: cleanSentence(peer.desc),
  }));

  const h2HowTo = pick([
    `How to Use ${tool.name} Step by Step`,
    `Step-by-Step Guide to ${tool.name}`,
    `Using ${tool.name} in Four Quick Steps`,
  ], seed, 1);

  const h2UseCases = pick([
    `Where ${tool.name} Saves Time in Everyday Work`,
    `Practical Use Cases for ${tool.name}`,
    `Real-World Workflows Using ${tool.name}`,
  ], seed, 2);

  const h2Specs = pick([
    `Supported Formats, Precision, and Technical Details`,
    `Technical Behavior and Compatibility for ${tool.name}`,
    `Formats, Limits, and Standards Behind ${tool.name}`,
  ], seed, 3);

  const h2Privacy = pick([
    `Why Local Browser Processing Matters for ${tool.name}`,
    `On-Device Privacy vs. Cloud Upload Tools`,
    `Keeping Your Data Private with ${tool.name}`,
  ], seed, 4);

  const h2Troubleshoot = pick([
    `Common Issues and Quick Fixes`,
    `Troubleshooting ${tool.name} Results`,
    `Avoid These Common Mistakes`,
  ], seed, 5);

  const h2Workflow = pick([
    `Chaining ${tool.name} with Related ZeroPDF Tools`,
    `Next Steps After Using ${tool.name}`,
    `Building a Complete Local Workflow Around ${tool.name}`,
  ], seed, 6);

  const workflowSummary = workflowLinks.length > 0
    ? `Most tasks do not stop at a single step. After finishing with ${tool.name}, you can pass your ${profile.outputNoun} straight into ${workflowLinks.slice(0, 2).map((w) => w.name).join(' or ')} without ever leaving your browser or uploading files to a cloud drive.`
    : `Because every utility on ZeroPDF shares the same zero-upload browser model, you can move your ${profile.outputNoun} directly into another tool without breaking privacy.`;

  const sections: ToolSeoSection[] = [
    {
      h2: h2HowTo,
      paragraphs: [
        `Getting a clean ${profile.outputNoun} from ${tool.name} takes under a minute. Because the workspace runs inside your current tab, there is no registration screen, no email verification, and no waiting for a remote server to finish a queue.`,
        `Follow these four steps whenever you work with a new ${profile.inputNoun}:`,
      ],
      steps: [
        profile.step1,

        profile.step2,
        profile.step3,
        profile.step4,
      ],
    },
    {
      h2: h2UseCases,
      paragraphs: [
        `People reach for ${tool.name} when they need a reliable result right away without opening a heavy desktop suite or paying for a monthly subscription they only touch twice a month. In the ${tool.category} category, three scenarios come up most often:`,
      ],
      bullets: [
        { heading: 'Everyday individual tasks', body: profile.useCases[0] },
        { heading: 'Team and client delivery', body: profile.useCases[1] },
        { heading: 'Archival and repeat workflows', body: profile.useCases[2] },
      ],
    },
    {
      h2: h2Specs,
      paragraphs: [
        `${tool.name} is built around ${specs.engine.toLowerCase()} capabilities accepting ${specs.input.toLowerCase()}. ${profile.standardsNote}`,
        profile.techDetails[0],
        `${profile.techDetails[1]} ${profile.techDetails[2]}`,
      ],
    },
    {
      h2: h2Privacy,
      paragraphs: [
        `Most online tools in the ${tool.category} space work by uploading your ${profile.inputNoun} to a cloud server, running a background script, and sending a download link back. That architecture creates unnecessary risk whenever you handle ${profile.privacySubject}.`,
        profile.privacyComparison[0],
        `${profile.privacyComparison[1]} ZeroPDF never asks for an account, never writes your files to remote storage, and lets you verify zero network uploads directly in your browser developer tools.`,
      ],
    },
    {
      h2: h2Troubleshoot,
      paragraphs: [
        `If your ${profile.outputNoun} does not look quite right on the first try, the cause is usually an input formatting quirk or a browser setting rather than a broken file. Check these three common issues:`,
      ],
      bullets: profile.pitfalls,
    },
    {
      h2: h2Workflow,
      paragraphs: [
        workflowSummary,
        `On desktop browsers you can keep ${tool.name} pinned alongside your file manager or code editor and process repeated batches without reloading the page. On phones and tablets, every button and input adjusts to touch screens so you can finish quick edits on the go without hunting for a paid app store download. Whenever your browser caches the page assets, the same workspace stays available offline during flights, commutes, or restricted office sessions.`,
        `Keeping your entire ${tool.category.toLowerCase()} workflow inside one local browser session cuts out repeated downloads, temporary cloud links, and incompatible software versions across desktop and mobile devices. Bookmark this page or star it in the top navigation bar so it stays one click away in your Favorites list whenever you need to repeat the job.`,
      ],
    },
  ];

  const faqs: ToolSeoFaq[] = [
    {
      q: `Is ${tool.name} completely free to use?`,
      a: `Yes. ${tool.name} is 100% free with no account sign-up, no daily usage caps, and no watermarks added to your ${profile.outputNoun}.`,
    },
    {
      q: `Are my files or inputs uploaded to a server when I use ${tool.name}?`,
      a: `Never. Zero bytes of your ${profile.inputNoun} leave your device. Everything executes locally inside your browser tab and clears from memory when you close the page.`,
    },
    ...profile.extraFaqs,
  ];

  return {
    title: buildTitle(tool, seed),
    description: buildDescription(tool, profile, seed),
    schemaCategory: profile.schemaCategory,
    featureList: profile.features,
    intro,
    sections,
    faqs,
    workflowLinks,
  };
}

export interface CategorySeoInfo {
  title: string;
  description: string;
  heading: string;
  paragraphs: string[];
  highlights: string[];
}

export function getCategorySeoInfo(category: ToolCategory, count: number): CategorySeoInfo {
  const rawTitle = `${category} Tools (${count} Free) | ZeroPDF`;
  const title = rawTitle.length <= 60 ? rawTitle : `${category} (${count} Tools) | ZeroPDF`;
  const connected = category === 'AI & Smart' || category === 'Audio & Video';
  const rawDesc = connected ? `Browse ${count} free browser-based ${category.toLowerCase()} tools on ZeroPDF. Local tools and optional connected features; check each tool's data-sharing notice.` : `Browse ${count} free browser-based ${category.toLowerCase()} tools on ZeroPDF. Every utility runs locally on your device with no uploads or watermarks.`;
  const description = rawDesc.length <= 155 ? rawDesc : rawDesc.slice(0, 152).replace(/\s+\S*$/, '').trim() + '...';

  return {
    title,
    description,
    heading: `About ZeroPDF's ${category} Toolkit`,
    paragraphs: [
      connected ? `This hub brings together all ${count} browser-based utilities in the ${category} category, including local tools and connected features that may send content to a provider. Check each tool's data-sharing notice before running.` : `This hub brings together all ${count} browser-based utilities in the ${category} category. Every tool listed above runs directly on your own computer, tablet, or phone inside your current browser tab—so files, pasted data, and configuration details never travel to an external server.`,
      connected ? 'Many local operations work offline after their required assets are cached. Connected features need a reachable provider, and request handling or limits may depend on that service.' : `Because processing executes locally, you skip upload wait times, per-hour file caps, and watermarked trial exports. Open any tool in the grid above, adjust your settings, and save the finished result right away. Most tools also keep working offline once the page loads, making this collection dependable on restricted office networks, campus Wi-Fi, or travel connections.`,
      `Looking for a multi-step workflow? Start with any tool above, then jump straight into related utilities in the same category or use the top search bar to switch across all ${TOOLS.length} tools on ZeroPDF.`,
    ],
    highlights: [
      `${count} dedicated ${category.toLowerCase()} utilities in one directory`,
      connected ? 'Local processing and connected services with different data-sharing requirements' : 'Zero server uploads — files stay inside local browser memory',
      connected ? 'No ZeroPDF account required; connected services may have their own limits' : 'No account sign-ups, no daily limits, and no watermarks',
      'Works across Windows, macOS, Linux, iOS, and Android browsers',
    ],
  };
}

