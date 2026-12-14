import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://zeropdf.cv';
const PUB = path.resolve('public');
const pdfjsVersion = JSON.parse(fs.readFileSync('package-lock.json', 'utf8')).packages['node_modules/pdfjs-dist'].version;
const pdfjsAssetPath = `/vendor/pdfjs/${pdfjsVersion}`;
const jpeg2000Codecs = ['openjpeg.wasm', 'openjpeg_nowasm_fallback.js'];
for (const name of [...jpeg2000Codecs, 'LICENSE_OPENJPEG', 'LICENSE_PDFJS_OPENJPEG']) {
  // Keep the versioned public files (which can be cached immutably) byte-for-byte
  // identical to the lockfile package. Failing here catches partial upgrades.
  const shipped = path.join(PUB, pdfjsAssetPath, name);
  const upstream = path.join('node_modules', 'pdfjs-dist', 'wasm', name);
  if (!fs.existsSync(shipped) || !fs.readFileSync(shipped).equals(fs.readFileSync(upstream))) {
    throw new Error(`Public PDF.js ${pdfjsVersion} asset must match the locked package: ${name}`);
  }
}
// Omit lastmod until a meaningful per-page change date is available.
// The build date is not the date every page was revised.

const toolsTs = fs.readFileSync(path.resolve('src/data/tools.ts'), 'utf8');
const match = toolsTs.match(/export const TOOLS: ToolDef\[\] = (\[[\s\S]*?\]);/);
const tools = JSON.parse(match[1]);
const toolSlugs = new Set(tools.map((t) => t.slug));

// Alias maps (src/lib/slugAliases.ts): 'alias-slug': 'canonical-slug' pairs.
// An alias slug is excluded from the sitemap when its canonical target is a
// real tool — the page still works, but search engines see one URL per
// function (~916 unique tools, not 929 duplicate URLs).
const aliasesTs = fs.readFileSync(path.resolve('src/lib/slugAliases.ts'), 'utf8');
const aliasPairs = [...aliasesTs.matchAll(/'([a-z0-9-]+)':\s*'([a-z0-9-]+)'/g)]
  .map((m) => [m[1], m[2]]);
const sitemapExcluded = new Set(
  aliasPairs.filter(([alias, canon]) => toolSlugs.has(canon) && alias !== canon).map(([alias]) => alias)
);

// Search synonyms (SEARCH_SYNONYMS in slugAliases.ts): phrases users type
// that don't appear in a tool's name/description, e.g. "qr code generator".
const synonyms = {};
for (const m of aliasesTs.matchAll(/'([a-z0-9-]+)':\s*\[([^\]]*)\]/g)) {
  const list = [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  if (list.length) synonyms[m[1]] = list;
}

const catSlug = (c) => c.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cats = [...new Set(tools.map((t) => t.category))];

// 1. Lazy search index (~25 KB gzipped) — includes synonym phrases so
// "qr code generator" finds QR Generator, "image to pdf" finds Images to PDF.
fs.writeFileSync(
  path.join(PUB, 'search-index.json'),
  JSON.stringify(tools.map((t) => ({ s: t.slug, n: t.name, d: t.desc, c: t.category, a: (synonyms[t.slug] || []).join(' ') })))
);

// 2. robots.txt welcoming Google, Bing & AI crawlers
fs.writeFileSync(
  path.join(PUB, 'robots.txt'),
  `# ZeroPDF robots.txt
User-agent: *
Allow: /
Disallow: /*?utm_
Disallow: /*?ref=

User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Google-Extended
User-agent: Applebot-Extended
Allow: /

Sitemap: ${SITE}/sitemap.xml
# Plain-text LLM directory: ${SITE}/llms.txt
`
);

// 3. Sitemap of canonical tools, guides, language hubs and categories.
const urls = [
  { loc: `${SITE}/`, prio: '1.0', freq: 'weekly' },
  ...['pt-br','pt','hi','es','de','fr','it','nl','ja','ko','zh','pl','sv','tr','ar','ru','id','bn','ur','ta','te','kn','ml','mr','el'].map((l) => ({ loc: `${SITE}/${l}/`, prio: '0.95', freq: 'weekly' })),
  ...cats.map((c) => ({ loc: `${SITE}/category/${catSlug(c)}/`, prio: '0.9', freq: 'weekly' })),
  { loc: `${SITE}/tools/`, prio: '0.95', freq: 'weekly' },
  { loc: `${SITE}/help/`, prio: '0.7', freq: 'monthly' },
  { loc: `${SITE}/about/`, prio: '0.7', freq: 'monthly' },
  { loc: `${SITE}/ilovepdf-alternative/`, prio: '0.8', freq: 'monthly' },
  { loc: `${SITE}/smallpdf-alternative/`, prio: '0.8', freq: 'monthly' },
  { loc: `${SITE}/adobe-acrobat-alternative/`, prio: '0.8', freq: 'monthly' },
  { loc: `${SITE}/guides/`, prio: '0.8', freq: 'monthly' },
  { loc: `${SITE}/guides/fix-validity-unknown-pdf/`, prio: '0.8', freq: 'monthly' },
  { loc: `${SITE}/guides/digilocker-pdf-signature-verify/`, prio: '0.8', freq: 'monthly' },
  { loc: `${SITE}/guides/certificate-authorities/`, prio: '0.8', freq: 'monthly' },
  // Document signature guides (batch 91) — slugs parsed from the data file
  // that also drives src/pages/guides/[slug].astro, so sitemap and pages
  // can never drift apart.
  ...[...fs.readFileSync(path.resolve('src/data/signGuides.ts'), 'utf8').matchAll(/slug: '([a-z0-9-]+)'/g)]
    .map((m) => ({ loc: `${SITE}/guides/${m[1]}/`, prio: '0.7', freq: 'monthly' })),
  // Upload-size guides (batch 92) — same data-driven pattern.
  ...[...fs.readFileSync(path.resolve('src/data/uploadGuides.ts'), 'utf8').matchAll(/slug: '([a-z0-9-]+)'/g)]
    .map((m) => ({ loc: `${SITE}/guides/upload/${m[1]}/`, prio: '0.7', freq: 'monthly' })),
  // State e-District guides (batch 93) — same data-driven pattern.
  ...[...fs.readFileSync(path.resolve('src/data/stateGuides.ts'), 'utf8').matchAll(/slug: '([a-z0-9-]+)'/g)]
    .map((m) => ({ loc: `${SITE}/guides/state/${m[1]}/`, prio: '0.7', freq: 'monthly' })),
  // Error-message guides (batch 94) — same data-driven pattern.
  ...[...fs.readFileSync(path.resolve('src/data/errorGuides.ts'), 'utf8').matchAll(/slug: '([a-z0-9-]+)'/g)]
    .map((m) => ({ loc: `${SITE}/guides/error/${m[1]}/`, prio: '0.7', freq: 'monthly' })),
  ...tools.filter((t) => !sitemapExcluded.has(t.slug)).map((t) => ({ loc: `${SITE}/${t.slug}/`, prio: '0.9', freq: 'monthly' })),
];
const seenLocs = new Set();
const uniqueUrls = urls.filter((u) => { if (seenLocs.has(u.loc)) return false; seenLocs.add(u.loc); return true; });
fs.writeFileSync(
  path.join(PUB, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${uniqueUrls
    .map((u) => `  <url><loc>${u.loc}</loc><changefreq>${u.freq}</changefreq><priority>${u.prio}</priority></url>`)
    .join('\n')}\n</urlset>\n`
);

// 4. Detailed llms.txt (llmstxt.org compliant, zero internal tech jargon)
const llms = [
  '# ZeroPDF — Browser tools and file processing',
  '',
  `> ZeroPDF (${SITE}/) is a free suite of ${tools.length} PDF, Pro Photo Studio, image, audio/video, developer, data, regional tax/payment, and calculator tools. Standard file conversions run in the browser. Some tools download models or codecs, and features such as automatic subtitle translation send text to external services.`,
  '',
  '## How processing works',
  '- **Processing choices**: Standard file processing is local. Optional external AI providers receive the text submitted for analysis.',
  '- **Access**: No account required. File limits depend on the tool and available browser memory.',
  '- **File suggestions**: Choose a file on the homepage to see suggested tools; select the file again in the tool.',
  '- [Help & support](https://zeropdf.cv/help/): Troubleshooting, file limits and reporting problems.',
  '- **26 Languages**: Dedicated localized hubs for English, Português (Brasil), Português, हिन्दी, Español, Deutsch, Français, Italiano, Nederlands, 日本語, 한국어, 中文, Polski, Svenska, Türkçe, العربية, Русский, Bahasa Indonesia, বাংলা, اردو, தமிழ், తెలుగు, ಕನ್ನಡ, മലയാളം, मराठी, and Ελληνικά.',
  '',
  '## Multilingual Hubs',
  `- [English (Global)](${SITE}/): Main directory of all ${tools.length} browser tools`,
  `- [Português — Brasil](${SITE}/pt-br/): Pix QR, CNPJ Alfanumérico 2026, CLT/FGTS, PDF e Editor de Fotos`,
  `- [Deutsch](${SITE}/de/): PDF-Tools, E-Rechnung ZUGFeRD/XRechnung, SEPA GiroCode & Foto-Studio`,
  `- [Français](${SITE}/fr/): Outils PDF, Factur-X, SIREN/TVA & Studio Photo`,
  `- [हिन्दी](${SITE}/hi/): मुफ्त PDF, पासपोर्ट फोटो, UPI QR और टैक्स कैलकुलेटर`,
  `- [Español](${SITE}/es/): Herramientas PDF, DNI/NIE, editor de fotos y convertidores`,
  `- [Italiano](${SITE}/it/): Strumenti PDF, Codice Fiscale, fatture XML e foto`,
  `- [Nederlands](${SITE}/nl/): PDF-tools, BSN 11-proef, SEPA QR en fotobewerker`,
  `- [日本語](${SITE}/ja/): 無料PDF・和暦西暦変換・法人番号・画像編集ツール`,
  `- [한국어](${SITE}/ko/): 무료 PDF, 2026 4대보험 계산기, 사진 편집기`,
  `- [中文](${SITE}/zh/): 免费本地 PDF、专业修图与开发者工具`,
  `- [বাংলা](${SITE}/bn/): বিনামূল্যে PDF, পাসপোর্ট ফটো, ফটো এডিটর ও কনভার্টার`,
  `- [اردو](${SITE}/ur/): مفت PDF، پاسپورٹ فوٹو، فوٹو ایڈیٹر اور کنورٹر`,
  `- [தமிழ்](${SITE}/ta/): இலவச PDF, பாஸ்போர்ட் புகைப்படம், புகைப்பட எடிட்டர்`,
  `- [తెలుగు](${SITE}/te/): ఉచిత PDF, పాస్‌పోర్ట్ ఫోటో, ఫోటో ఎడిటర్`,
  `- [ಕನ್ನಡ](${SITE}/kn/): ಉಚಿತ PDF, ಪಾಸ್‌ಪೋರ್ಟ್ ಫೋಟೋ, ಫೋಟೋ ಎಡಿಟರ್`,
  `- [മലയാളം](${SITE}/ml/): സൗജന്യ PDF, പാസ്‌പോർട്ട് ഫോട്ടോ, ഫോട്ടോ എഡിറ്റർ`,
  `- [मराठी](${SITE}/mr/): मोफत PDF, पासपोर्ट फोटो, फोटो एडिटर`,
  `- [Ελληνικά](${SITE}/el/): Δωρεάν PDF, φωτογραφία διαβατηρίου, επεξεργασία φωτογραφιών`,
  '',
  '## Flagship & High-Demand Workflows',
  `- [Pro Photo Editor Studio](${SITE}/photo-editor/): Dark multi-layer studio with blend modes, Camera Raw sliders, presets, RGB histogram, brush/text, and before/after split.`,
  `- [Merge PDF Pro](${SITE}/merge-pdf/): Unlimited PDF merge with page ranges, A4/Letter size standardization, blank-page separators, and duplex interleave.`,
  `- [Interactive PDF Text Editor](${SITE}/pdf-editor/): Live page canvas with clickable text-run editing and scanned-page detection.`,
  `- [Bulk UPI Split QR Generator](${SITE}/bulk-upi-qr/): Auto-splits large INR amounts into fee-free UPI QR batches.`,
  `- [Pix QR Code Generator (Brazil)](${SITE}/gerador-qr-code-pix/): Official EMVCo BR Code with CRC-16 verification.`,
  `- [E-Invoice XML Viewer (ZUGFeRD/Factur-X/XRechnung)](${SITE}/e-invoice-xml-viewer/): Inspect EU B2B electronic invoices privately.`,
  `- [2026 LLM Token & Cost Calculator](${SITE}/llm-token-cost-calculator/): Estimate token counts and 2026 API costs across major models.`,
  '',
];
for (const c of cats) {
  llms.push(`## ${c} (${SITE}/category/${catSlug(c)}/)`, '');
  for (const t of tools.filter((x) => x.category === c)) {
    llms.push(`- [${t.name}](${SITE}/${t.slug}/): ${t.desc}`);
  }
  llms.push('');
}
fs.writeFileSync(path.join(PUB, 'llms.txt'), llms.join('\n'));

// 5. Cloudflare Pages _headers (immutable /_astro/* caching + security)
fs.writeFileSync(
  path.join(PUB, '_headers'),
  `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  Content-Security-Policy: default-src 'self' https: data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://www.googletagmanager.com https://www.clarity.ms https://scripts.clarity.ms; worker-src 'self' blob: https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https: blob: data:; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(self), microphone=(self), geolocation=()
  Cross-Origin-Opener-Policy: same-origin
  Cache-Control: public, max-age=300, s-maxage=86400, stale-while-revalidate=604800

/_astro/*
  Cache-Control: public, max-age=31536000, immutable

${pdfjsAssetPath}/*
  Cache-Control: public, max-age=31536000, immutable

/search-index.json
  Cache-Control: public, max-age=3600, s-maxage=86400

/sw.js
  Cache-Control: public, max-age=0, must-revalidate
`
);

// 6. Service worker: a versioned public shell plus the existing durable
// runtime and AI caches. Only explicitly retired ZeroPDF names are deleted.
fs.writeFileSync(
  path.join(PUB, 'sw.js'),
  `const STATIC_CACHE = 'zeropdf-astro-v4';
const RUNTIME_CACHE = 'zeropdf-astro-rt-v3';
const AI_CACHE = 'zeropdf-ai-models-v1';
const RETIRED_CACHES = ['zeropdf-astro-v3'];
const PUBLIC_SHELL = new Set(['/', '/manifest.json', '/favicon.svg']);
const PDF_CODECS = new Set(${JSON.stringify(jpeg2000Codecs.map((name) => `${pdfjsAssetPath}/${name}`))});
const AI_PREFIXES = [
  'https://huggingface.co/edgetools/u2netp/resolve/main/',
  'https://huggingface.co/Xenova/modnet/resolve/main/onnx/',
  'https://huggingface.co/Orangebot/ormbg-ONNX/resolve/main/onnx/',
];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll([...PUBLIC_SHELL]))); });
self.addEventListener('activate', (e) => {
  e.waitUntil(Promise.all(RETIRED_CACHES.map((name) => caches.delete(name))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // Serve the three installed public shell responses only if the network is
  // unreachable. Online redirects and HTTP errors still come from the server.
  // Never add visited tool pages, query variants, or user input to this cache.
  if (u.origin === self.location.origin && PUBLIC_SHELL.has(u.pathname) && !u.search) {
    e.respondWith(fetch(e.request).catch(async (error) => {
      const cache = await caches.open(STATIC_CACHE).catch(() => null);
      const stored = cache && await cache.match(e.request).catch(() => undefined);
      if (stored) return stored;
      throw error;
    }));
    return;
  }
  // Never precache optional decoders. Keep a versioned same-origin copy only
  // after the browser actually asks for it, so a loaded tool can reuse it offline.
  if (u.origin === self.location.origin && PDF_CODECS.has(u.pathname) && !u.search) {
    e.respondWith((async () => {
      const cache = await caches.open(RUNTIME_CACHE).catch(() => null);
      const hit = cache && await cache.match(e.request).catch(() => undefined);
      if (hit) return hit;
      const r = await fetch(e.request);
      const mime = (r.headers.get('content-type') || '').split(';')[0].trim();
      const compatible = u.pathname.endsWith('.wasm')
        ? mime === 'application/wasm'
        : mime === 'application/javascript' || mime === 'text/javascript';
      if (cache && r.ok && !r.redirected && compatible) await cache.put(e.request, r.clone()).catch(() => {});
      return r;
    })());
    return;
  }
  if (AI_PREFIXES.some((p) => e.request.url.startsWith(p))) {
    e.respondWith(
      caches.open(AI_CACHE).then((cache) =>
        cache.match(e.request).then(
          (hit) =>
            hit ||
            fetch(e.request).then((r) => {
              if (r && (r.ok || r.type === 'opaque')) cache.put(e.request, r.clone());
              return r;
            })
        )
      )
    );
    return;
  }
  if (u.pathname.startsWith('/_astro/') || u.pathname.startsWith('/fonts/') || u.hostname.includes('fonts.gstatic.com') || u.hostname.includes('cdn.jsdelivr.net')) {
    let saved;
    const result = (async () => {
      // Another app's same-origin cache may contain the same URL. Read only
      // this worker's runtime cache, just as with the optional PDF codecs.
      const cache = await caches.open(RUNTIME_CACHE).catch(() => null);
      const stored = cache && await cache.match(e.request).catch(() => undefined);
      if (stored) return stored;
      const response = await fetch(e.request);
      if (cache && response.ok) saved = cache.put(e.request, response.clone()).catch(() => {});
      return response;
    })();
    e.respondWith(result);
    // Keep the asynchronous write alive without delaying the online response.
    e.waitUntil(result.then(() => saved, () => undefined));
  }
});`
);

console.log(`Generated search-index.json, sitemap.xml (${uniqueUrls.length} URLs), robots.txt, llms.txt, _headers, sw.js!`);
