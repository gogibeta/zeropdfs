import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import { fileToImage, processImageCanvas } from '../lib/imageEngine';
import { downloadBlob, formatBytes, stripExt } from '../lib/sanitize';

const SCHEMA_TYPES = [
  'Article', 'BreadcrumbList', 'Event', 'FAQPage', 'HowTo', 'JobPosting',
  'LocalBusiness', 'Organization', 'Person', 'Product', 'Recipe', 'VideoObject', 'WebSite',
] as const;
type SchemaType = typeof SCHEMA_TYPES[number];

const GTA_DEFAULT_TASKS = [
  { id: 'story-1', cat: 'Story Missions', title: 'Complete Main Storyline (All Chapters)', done: false },
  { id: 'story-2', cat: 'Story Missions', title: 'Complete All Major Heists & Finales', done: false },
  { id: 'strangers-1', cat: 'Strangers & Events', title: 'Complete 20 Strangers & Freaks Encounters', done: false },
  { id: 'strangers-2', cat: 'Strangers & Events', title: 'Complete 15 Random World Events', done: false },
  { id: 'collect-1', cat: 'Collectibles', title: 'Collect All Hidden Packages / Cards', done: false },
  { id: 'collect-2', cat: 'Collectibles', title: 'Complete 25 Stunt Jumps Across Leonida', done: false },
  { id: 'collect-3', cat: 'Collectibles', title: 'Discover All Landmarks & Points of Interest', done: false },
  { id: 'hobbies-1', cat: 'Hobbies & Side Ops', title: 'Win Street, Sea & Off-Road Races', done: false },
  { id: 'hobbies-2', cat: 'Hobbies & Side Ops', title: 'Purchase Safe Houses & Businesses', done: false },
  { id: 'misc-1', cat: 'Misc', title: 'Max Out Character Skills & Weapon Upgrades', done: false },
];

export default function ViralTrendsTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');
  const [copied, setCopied] = useState('');

  const copyText = (txt: string, label = 'Copied!') => {
    navigator.clipboard.writeText(txt);
    setCopied(label);
    setTimeout(() => setCopied(''), 1400);
  };

  // ==================== 1. FULL 12-TYPE SCHEMA MARKUP GENERATOR (TechnicalSEO.com parity) ====================
  const [schemaType, setSchemaType] = useState<SchemaType>('Article');
  const [scName, setScName] = useState('ZeroPDF Free Online Toolkit');
  const [scDesc, setScDesc] = useState('Free local browser tools for PDF, images, and developers with zero upload.');
  const [scUrl, setScUrl] = useState('https://zeropdfs.pages.dev/');
  const [scImg, setScImg] = useState('https://zeropdfs.pages.dev/og-image.svg');
  const [scAuthor, setScAuthor] = useState('ZeroPDF Team');
  const [scDate, setScDate] = useState(new Date().toISOString().slice(0, 10));
  const [scPrice, setScPrice] = useState('0');
  const [scCurrency, setScCurrency] = useState('USD');
  const [scRating, setScRating] = useState('4.9');
  const [scReviewCount, setScReviewCount] = useState('128');
  const [scLocation, setScLocation] = useState('New York, NY, USA');
  const [scPhone, setScPhone] = useState('+1-555-0100');
  const [scList, setScList] = useState<Array<{ a: string; b: string }>>([
    { a: 'Is it free?', b: 'Yes, completely free with zero watermark.' },
    { a: 'Are files uploaded?', b: 'Never — everything stays on your device.' },
  ]);

  if (s === 'schema-jsonld-generator') {
    const buildSchema = (): Record<string, unknown> => {
      const base = { '@context': 'https://schema.org', '@type': schemaType };
      switch (schemaType) {
        case 'Article': return { ...base, headline: scName, description: scDesc, image: scImg, author: { '@type': 'Person', name: scAuthor }, datePublished: scDate, mainEntityOfPage: scUrl };
        case 'BreadcrumbList': return { ...base, itemListElement: scList.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.a, item: it.b || scUrl })) };
        case 'Event': return { ...base, name: scName, description: scDesc, startDate: scDate, location: { '@type': 'Place', name: scLocation, address: scLocation }, image: scImg, offers: { '@type': 'Offer', price: scPrice, priceCurrency: scCurrency, url: scUrl } };
        case 'FAQPage': return { ...base, mainEntity: scList.map((it) => ({ '@type': 'Question', name: it.a, acceptedAnswer: { '@type': 'Answer', text: it.b } })) };
        case 'HowTo': return { ...base, name: scName, description: scDesc, image: scImg, step: scList.map((it, i) => ({ '@type': 'HowToStep', position: i + 1, name: it.a, text: it.b })) };
        case 'JobPosting': return { ...base, title: scName, description: scDesc, datePosted: scDate, hiringOrganization: { '@type': 'Organization', name: scAuthor, sameAs: scUrl }, jobLocation: { '@type': 'Place', address: scLocation }, baseSalary: { '@type': 'MonetaryAmount', currency: scCurrency, value: { '@type': 'QuantitativeValue', value: Number(scPrice) || 95000, unitText: 'YEAR' } } };
        case 'LocalBusiness': return { ...base, name: scName, description: scDesc, image: scImg, url: scUrl, telephone: scPhone, address: { '@type': 'PostalAddress', streetAddress: scLocation } };
        case 'Organization': return { ...base, name: scName, url: scUrl, logo: scImg, description: scDesc, contactPoint: { '@type': 'ContactPoint', telephone: scPhone, contactType: 'customer service' } };
        case 'Person': return { ...base, name: scAuthor, url: scUrl, image: scImg, jobTitle: scName, description: scDesc };
        case 'Product': return { ...base, name: scName, image: scImg, description: scDesc, brand: { '@type': 'Brand', name: scAuthor }, offers: { '@type': 'Offer', url: scUrl, priceCurrency: scCurrency, price: scPrice, availability: 'https://schema.org/InStock' }, aggregateRating: { '@type': 'AggregateRating', ratingValue: scRating, reviewCount: scReviewCount } };
        case 'Recipe': return { ...base, name: scName, image: scImg, description: scDesc, author: { '@type': 'Person', name: scAuthor }, datePublished: scDate, recipeIngredient: scList.map((x) => x.a), recipeInstructions: scList.map((x) => ({ '@type': 'HowToStep', text: x.b })) };
        case 'VideoObject': return { ...base, name: scName, description: scDesc, thumbnailUrl: scImg, uploadDate: scDate, contentUrl: scUrl };
        case 'WebSite': return { ...base, name: scName, url: scUrl, potentialAction: { '@type': 'SearchAction', target: `${scUrl.replace(/\/$/, '')}/?q={search_term_string}`, 'query-input': 'required name=search_term_string' } };
      }
    };
    const jsonLdText = `<script type="application/ld+json">\n${JSON.stringify(buildSchema(), null, 2)}\n</script>`;
    return (
      <div className="space-y-5 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {SCHEMA_TYPES.map((t) => (
            <button key={t} type="button" onClick={() => setSchemaType(t)} className={`rounded-full border px-3 py-1 font-medium transition ${schemaType === t ? 'bg-indigo-600 text-white border-indigo-600' : 'border-neutral-200 dark:border-neutral-800 hover:border-indigo-500'}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <input value={scName} onChange={(e) => setScName(e.currentTarget.value)} placeholder="Name / Headline / Job Title" className="input-field" />
            <textarea rows={2} value={scDesc} onChange={(e) => setScDesc(e.currentTarget.value)} placeholder="Description" className="input-field" />
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={scUrl} onChange={(e) => setScUrl(e.currentTarget.value)} placeholder="URL" className="input-field" />
              <input value={scImg} onChange={(e) => setScImg(e.currentTarget.value)} placeholder="Image / Logo URL" className="input-field" />
              <input value={scAuthor} onChange={(e) => setScAuthor(e.currentTarget.value)} placeholder="Author / Brand / Org" className="input-field" />
              <input type="date" value={scDate} onChange={(e) => setScDate(e.currentTarget.value)} className="input-field" />
              {['Product', 'Event', 'JobPosting'].includes(schemaType) && (
                <>
                  <input value={scPrice} onChange={(e) => setScPrice(e.currentTarget.value)} placeholder="Price / Salary" className="input-field" />
                  <input value={scCurrency} onChange={(e) => setScCurrency(e.currentTarget.value)} placeholder="Currency (USD/INR/EUR)" className="input-field" />
                </>
              )}
              {schemaType === 'Product' && (
                <>
                  <input value={scRating} onChange={(e) => setScRating(e.currentTarget.value)} placeholder="Rating (e.g. 4.9)" className="input-field" />
                  <input value={scReviewCount} onChange={(e) => setScReviewCount(e.currentTarget.value)} placeholder="Review Count" className="input-field" />
                </>
              )}
              {['Event', 'LocalBusiness', 'JobPosting'].includes(schemaType) && (
                <input value={scLocation} onChange={(e) => setScLocation(e.currentTarget.value)} placeholder="Address / Location" className="input-field" />
              )}
              {['LocalBusiness', 'Organization'].includes(schemaType) && (
                <input value={scPhone} onChange={(e) => setScPhone(e.currentTarget.value)} placeholder="Phone" className="input-field" />
              )}
            </div>
            {['FAQPage', 'HowTo', 'BreadcrumbList', 'Recipe'].includes(schemaType) && (
              <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <div className="font-semibold">{schemaType} Items</div>
                {scList.map((it, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-2">
                    <input value={it.a} onChange={(e) => setScList((l) => l.map((x, i) => i === idx ? { ...x, a: e.currentTarget.value } : x))} placeholder="Question / Step / Name" className="input-field" />
                    <input value={it.b} onChange={(e) => setScList((l) => l.map((x, i) => i === idx ? { ...x, b: e.currentTarget.value } : x))} placeholder="Answer / Details / URL" className="input-field" />
                  </div>
                ))}
                <button type="button" className="btn-secondary" onClick={() => setScList([...scList, { a: '', b: '' }])}>+ Add Row</button>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Live JSON-LD Markup ({schemaType})</span>
              <div className="flex gap-2">
                <button type="button" className="btn-primary !py-1.5 !text-xs" onClick={() => copyText(jsonLdText)}>{copied || 'Copy Script'}</button>
                <button type="button" className="btn-secondary !py-1.5" onClick={() => downloadBlob(new Blob([JSON.stringify(buildSchema(), null, 2)], { type: 'application/ld+json' }), `schema-${schemaType.toLowerCase()}.json`)}>Download JSON</button>
              </div>
            </div>
            <pre className="max-h-[420px] overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#111116] p-4 font-mono text-[11px]">{jsonLdText}</pre>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 2. ADVANCED ROBOTS.TXT GENERATOR ====================
  const [rbSitemap, setRbSitemap] = useState('https://zeropdfs.pages.dev/sitemap.xml');
  const [rbCrawlDelay, setRbCrawlDelay] = useState('0');
  const [rbAiPolicy, setRbAiPolicy] = useState<'allow' | 'disallow'>('allow');
  const [rbRules, setRbRules] = useState<Array<{ agent: string; type: 'Allow' | 'Disallow'; path: string }>>([
    { agent: '*', type: 'Allow', path: '/' },
    { agent: '*', type: 'Disallow', path: '/admin/' },
    { agent: '*', type: 'Disallow', path: '/*?utm_' },
  ]);

  if (s === 'robots-txt-generator') {
    const aiBots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'PerplexityBot', 'Google-Extended'];
    const txt = [
      '# Generated by ZeroPDF Advanced robots.txt Builder',
      ...rbRules.map((r) => `User-agent: ${r.agent}\n${r.type}: ${r.path}`),
      Number(rbCrawlDelay) > 0 ? `Crawl-delay: ${rbCrawlDelay}` : '',
      '',
      `# AI Search Crawlers (${rbAiPolicy.toUpperCase()})`,
      ...aiBots.map((b) => `User-agent: ${b}`),
      rbAiPolicy === 'allow' ? 'Allow: /' : 'Disallow: /',
      '',
      rbSitemap.trim() ? `Sitemap: ${rbSitemap.trim()}` : '',
    ].filter((x) => x !== '').join('\n');

    return (
      <div className="grid gap-5 lg:grid-cols-2 text-xs">
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="space-y-1"><span className="font-semibold">Sitemap URL</span><input value={rbSitemap} onChange={(e) => setRbSitemap(e.currentTarget.value)} className="input-field font-mono" /></label>
            <label className="space-y-1"><span className="font-semibold">Crawl-delay (sec, 0 = none)</span><input type="number" min={0} value={rbCrawlDelay} onChange={(e) => setRbCrawlDelay(e.currentTarget.value)} className="input-field" /></label>
          </div>
          <label className="block space-y-1">
            <span className="font-semibold">AI Search Crawlers (GPTBot, ClaudeBot, PerplexityBot)</span>
            <select value={rbAiPolicy} onChange={(e) => setRbAiPolicy(e.currentTarget.value as 'allow' | 'disallow')} className="input-field">
              <option value="allow">Allow AI Search Indexing (Recommended for GEO)</option>
              <option value="disallow">Block All AI Crawlers</option>
            </select>
          </label>
          <div className="space-y-2">
            {rbRules.map((r, i) => (
              <div key={i} className="grid grid-cols-3 gap-2">
                <input value={r.agent} onChange={(e) => setRbRules((arr) => arr.map((x, idx) => idx === i ? { ...x, agent: e.currentTarget.value } : x))} placeholder="User-agent" className="input-field font-mono" />
                <select value={r.type} onChange={(e) => setRbRules((arr) => arr.map((x, idx) => idx === i ? { ...x, type: e.currentTarget.value as 'Allow' | 'Disallow' } : x))} className="input-field">
                  <option value="Allow">Allow</option><option value="Disallow">Disallow</option>
                </select>
                <input value={r.path} onChange={(e) => setRbRules((arr) => arr.map((x, idx) => idx === i ? { ...x, path: e.currentTarget.value } : x))} placeholder="/path/" className="input-field font-mono" />
              </div>
            ))}
            <button type="button" className="btn-secondary" onClick={() => setRbRules([...rbRules, { agent: 'Googlebot', type: 'Allow', path: '/' }])}>+ Add Rule</button>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="font-semibold">robots.txt Preview</span>
            <div className="flex gap-2">
              <button type="button" className="btn-primary !py-1.5 !text-xs" onClick={() => copyText(txt)}>{copied || 'Copy'}</button>
              <button type="button" className="btn-secondary !py-1.5" onClick={() => downloadBlob(new Blob([txt], { type: 'text/plain' }), 'robots.txt')}>Download</button>
            </div>
          </div>
          <pre className="rounded-xl border bg-neutral-50 dark:bg-[#111116] p-4 font-mono whitespace-pre-wrap">{txt}</pre>
        </div>
      </div>
    );
  }

  // ==================== 3. DISCORD TIMESTAMP GENERATOR ====================
  const [dtLocal, setDtLocal] = useState(() => new Date(Date.now() + 3600000).toISOString().slice(0, 16));
  if (s === 'discord-timestamp-generator') {
    const unix = Math.floor(new Date(dtLocal).getTime() / 1000) || Math.floor(Date.now() / 1000);
    const d = new Date(unix * 1000);
    const formats = [
      ['R', 'Relative Time', 'in 1 hour / 5 minutes ago'],
      ['f', 'Short Date & Time', d.toLocaleString()],
      ['F', 'Long Date & Time', d.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) + ' ' + d.toLocaleTimeString()],
      ['t', 'Short Time', d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })],
      ['T', 'Long Time', d.toLocaleTimeString()],
      ['d', 'Short Date', d.toLocaleDateString()],
      ['D', 'Long Date', d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })],
    ];
    return (
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap gap-3 items-end">
          <label className="space-y-1"><span className="font-semibold">Pick Date &amp; Time (Your Local Timezone)</span><input type="datetime-local" value={dtLocal} onChange={(e) => setDtLocal(e.currentTarget.value)} className="input-field font-mono" /></label>
          <div className="rounded-xl border px-3.5 py-2.5 font-mono">Unix: <strong>{unix}</strong></div>
          {copied && <span className="text-emerald-600 font-semibold">{copied}</span>}
        </div>
        <div className="divide-y divide-neutral-200 dark:divide-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-800">
          {formats.map(([code, label, prev]) => {
            const tag = `<t:${unix}:${code}>`;
            return (
              <div key={code} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div><div className="font-semibold">{label}</div><div className="text-neutral-500">{prev}</div></div>
                <div className="flex items-center gap-2">
                  <code className="rounded bg-neutral-100 dark:bg-neutral-900 px-2.5 py-1 font-mono">{tag}</code>
                  <button type="button" className="btn-secondary !py-1" onClick={() => copyText(tag, `Copied ${tag}`)}>Copy</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================== 4. WHATSAPP DIRECT LINK & QR GENERATOR ====================
  const [waPhone, setWaPhone] = useState('919876543210');
  const [waMsg, setWaMsg] = useState('Hello! I have a quick question.');
  if (s === 'whatsapp-link-generator') {
    const clean = waPhone.replace(/\D/g, '');
    const waUrl = `https://wa.me/${clean}${waMsg.trim() ? `?text=${encodeURIComponent(waMsg.trim())}` : ''}`;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={waPhone} onChange={(e) => setWaPhone(e.currentTarget.value)} placeholder="Phone with country code (no +)" className="input-field font-mono" />
          <input value={waMsg} onChange={(e) => setWaMsg(e.currentTarget.value)} placeholder="Pre-filled message" className="input-field" />
        </div>
        <div className="rounded-xl border p-3 font-mono break-all">{waUrl}</div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => copyText(waUrl)}>{copied || 'Copy WhatsApp Link'}</button>
          <button type="button" className="btn-secondary" onClick={async () => setPreview(await QRCode.toDataURL(waUrl, { width: 380 }))}>Generate QR</button>
        </div>
        {preview && <img src={preview} alt="WhatsApp QR" className="h-48 w-48 rounded-xl border bg-white p-2" />}
      </div>
    );
  }

  // ==================== 5. LEGAL GTA 6 FAN UTILITIES ====================
  const [gtaDate, setGtaDate] = useState('2026-11-19T00:00:00Z');
  const [nowMs, setNowMs] = useState(Date.now());
  const [gtaTasks, setGtaTasks] = useState(() => {
    try { const saved = localStorage.getItem('zeropdf-gta6-100'); return saved ? JSON.parse(saved) : GTA_DEFAULT_TASKS; } catch { return GTA_DEFAULT_TASKS; }
  });
  const [gpuTier, setGpuTier] = useState('rtx4070');
  const [resChoice, setResChoice] = useState('1440p');
  const [heistTotal, setHeistTotal] = useState(2400000);
  const [heistCrew, setHeistCrew] = useState(4);
  const [heistFeePct, setHeistFeePct] = useState(12);
  const [pins, setPins] = useState<Array<{ label: string; coord: string; cat: string }>>([{ label: 'Ocean Beach Safehouse', coord: 'X: 412, Y: -890', cat: 'Safehouse' }]);
  const [pinLabel, setPinLabel] = useState('');
  const [pinCoord, setPinCoord] = useState('');

  useEffect(() => {
    if (s !== 'gta6-countdown-timer') return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [s]);

  if (s === 'gta6-countdown-timer') {
    const diff = Math.max(0, new Date(gtaDate).getTime() - nowMs);
    const days = Math.floor(diff / 86400000);
    const hrs = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    return (
      <div className="space-y-5 text-center text-xs">
        <div className="grid grid-cols-4 gap-3 max-w-xl mx-auto">
          {[['Days', days], ['Hours', hrs], ['Minutes', mins], ['Seconds', secs]].map(([l, v]) => (
            <div key={String(l)} className="rounded-2xl border p-4"><div className="text-3xl sm:text-4xl font-extrabold font-mono">{v}</div><div className="text-neutral-500 mt-1">{l}</div></div>
          ))}
        </div>
        <label className="inline-block space-y-1"><span>Target Launch Timestamp (editable)</span><input value={gtaDate} onChange={(e) => setGtaDate(e.currentTarget.value)} className="input-field font-mono text-center max-w-xs" /></label>
      </div>
    );
  }

  if (s === 'gta6-100-completion-tracker') {
    const doneCount = gtaTasks.filter((t: { done: boolean }) => t.done).length;
    const pct = Math.round((doneCount / Math.max(1, gtaTasks.length)) * 100);
    const toggle = (id: string) => {
      const next = gtaTasks.map((t: { id: string; done: boolean }) => t.id === id ? { ...t, done: !t.done } : t);
      setGtaTasks(next);
      try { localStorage.setItem('zeropdf-gta6-100', JSON.stringify(next)); } catch {}
    };
    return (
      <div className="space-y-4 text-xs">
        <div className="flex items-center justify-between font-mono">
          <span className="font-bold text-sm">Progress: {pct}% ({doneCount}/{gtaTasks.length})</span>
          <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([JSON.stringify(gtaTasks, null, 2)], { type: 'application/json' }), 'gta6-progress-backup.json')}>Export JSON Backup</button>
        </div>
        <div className="h-3 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden"><div style={{ width: `${pct}%` }} className="h-full bg-indigo-600 transition-all" /></div>
        <div className="space-y-2">
          {gtaTasks.map((t: { id: string; cat: string; title: string; done: boolean }) => (
            <label key={t.id} className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 cursor-pointer">
              <div className="flex items-center gap-2.5"><input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} /><span className={t.done ? 'line-through text-neutral-400' : 'font-medium'}>{t.title}</span></div>
              <span className="rounded-full bg-neutral-100 dark:bg-neutral-900 px-2 py-0.5 text-[10px]">{t.cat}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (s === 'gta6-pc-spec-checker') {
    const baseFps: Record<string, number> = { rtx3060: 48, rtx4060: 62, rtx4070: 88, rtx4080: 118, rtx5090: 165, rx7800xt: 84 };
    const mult: Record<string, number> = { '1080p': 1.25, '1440p': 1.0, '4K': 0.58 };
    const est = Math.round((baseFps[gpuTier] || 65) * (mult[resChoice] || 1));
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <select value={gpuTier} onChange={(e) => setGpuTier(e.currentTarget.value)} className="input-field">
            <option value="rtx3060">RTX 3060 / RX 6600 XT</option><option value="rtx4060">RTX 4060 / RX 7600</option>
            <option value="rtx4070">RTX 4070 Super</option><option value="rx7800xt">AMD RX 7800 XT</option>
            <option value="rtx4080">RTX 4080 Super</option><option value="rtx5090">RTX 5090 / Flagship</option>
          </select>
          <select value={resChoice} onChange={(e) => setResChoice(e.currentTarget.value)} className="input-field">
            <option value="1080p">1080p High + Upscaling</option><option value="1440p">1440p High + Upscaling</option><option value="4K">4K Ultra + Ray Tracing</option>
          </select>
        </div>
        <div className="rounded-xl border p-5 font-mono text-sm">
          Estimated Performance at {resChoice}: <strong className="text-indigo-500">~{est} FPS</strong> • Recommendation: {est >= 60 ? 'Smooth High/Ultra Ready' : 'Enable DLSS/FSR Balanced for 60+ FPS'}
        </div>
      </div>
    );
  }

  if (s === 'gta6-heist-payout-calculator') {
    const net = heistTotal * (1 - heistFeePct / 100);
    const each = net / Math.max(1, heistCrew);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <label>Gross Take ($)<input type="number" value={heistTotal} onChange={(e) => setHeistTotal(Number(e.currentTarget.value))} className="input-field font-mono" /></label>
          <label>Crew Size<input type="number" min={1} max={8} value={heistCrew} onChange={(e) => setHeistCrew(Number(e.currentTarget.value))} className="input-field font-mono" /></label>
          <label>Support / Fence Fee (%)<input type="number" min={0} max={50} value={heistFeePct} onChange={(e) => setHeistFeePct(Number(e.currentTarget.value))} className="input-field font-mono" /></label>
        </div>
        <div className="rounded-xl border p-4 font-mono">
          Net Crew Pool: <strong>${Math.round(net).toLocaleString()}</strong> • Equal Cut per Player: <strong className="text-emerald-600">${Math.round(each).toLocaleString()}</strong>
        </div>
      </div>
    );
  }

  if (s === 'gta6-character-bio-generator' || s === 'gta6-map-pin-planner') {
    if (s === 'gta6-character-bio-generator') {
      const names = ['Marco Vance', 'Elena Cruz', 'Devon Reyes', 'Talia Morales', 'Rico Vega'];
      const crews = ['Vice Midnight Syndicate', 'Leonida Keys Runners', 'Port Gellhorn Cartel', 'Neon Coast Crew'];
      return (
        <div className="space-y-3 text-xs">
          <button type="button" className="btn-primary" onClick={() => setStatus(`Character: ${names[Math.floor(Math.random() * names.length)]} • Crew: ${crews[Math.floor(Math.random() * crews.length)]} • Specialty: Getaway & Recon`)}>Generate RP Identity</button>
          {status && <div className="rounded-xl border p-4 font-mono">{status}</div>}
        </div>
      );
    }
    return (
      <div className="space-y-3 text-xs">
        <div className="grid gap-2 sm:grid-cols-3">
          <input value={pinLabel} onChange={(e) => setPinLabel(e.currentTarget.value)} placeholder="Pin Name" className="input-field" />
          <input value={pinCoord} onChange={(e) => setPinCoord(e.currentTarget.value)} placeholder="Coords (e.g. X: 120, Y: -45)" className="input-field font-mono" />
          <button type="button" className="btn-primary" onClick={() => { if (pinLabel) { setPins([...pins, { label: pinLabel, coord: pinCoord || 'Custom', cat: 'Loot' }]); setPinLabel(''); setPinCoord(''); } }}>Add Custom Pin</button>
        </div>
        <div className="space-y-1.5">
          {pins.map((p, i) => <div key={i} className="flex justify-between rounded-lg border p-2.5 font-mono"><span>{p.label}</span><span className="text-neutral-500">{p.coord}</span></div>)}
        </div>
      </div>
    );
  }

  // ==================== 6. VIRAL UTILITIES (Typing Test, CPS, Teleprompter, Dead Pixel, ATS Resume) ====================
  const samplePara = 'The quick brown fox jumps over the lazy dog while ZeroPDF processes your documents privately right inside your browser with zero server upload.';
  const [typed, setTyped] = useState('');
  const [startT, setStartT] = useState<number | null>(null);
  const [clicks, setClicks] = useState(0);
  const [deadColor, setDeadColor] = useState('#000000');
  const [resumeTxt, setResumeTxt] = useState('');
  const [jdTxt, setJdTxt] = useState('');
  const [teleText, setTeleText] = useState('Paste your video script here and click Scroll to read smoothly on camera...');
  const [teleSpeed, setTeleSpeed] = useState(32);
  const [telePlaying, setTelePlaying] = useState(false);
  const [teleScrollSpeed, setTeleScrollSpeed] = useState(30); // px per second
  const [teleMirror, setTeleMirror] = useState(false);
  const teleAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const teleRafRef = useRef<number | null>(null);

  const toggleTeleScroll = () => {
    if (telePlaying) {
      if (teleRafRef.current) cancelAnimationFrame(teleRafRef.current);
      teleRafRef.current = null;
      setTelePlaying(false);
      return;
    }
    const el = teleAreaRef.current;
    if (!el) return;
    setTelePlaying(true);
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      el.scrollTop += teleScrollSpeed * dt;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        setTelePlaying(false);
        teleRafRef.current = null;
        return;
      }
      teleRafRef.current = requestAnimationFrame(step);
    };
    teleRafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => () => { if (teleRafRef.current) cancelAnimationFrame(teleRafRef.current); }, []);

  if (s === 'typing-speed-test') {
    const mins = startT ? Math.max(0.02, (Date.now() - startT) / 60000) : 0;
    const wpm = mins ? Math.round((typed.trim().split(/\s+/).filter(Boolean).length) / mins) : 0;
    return (
      <div className="space-y-4 text-xs">
        <div className="rounded-xl border bg-neutral-50 dark:bg-neutral-900 p-4 font-mono leading-relaxed">{samplePara}</div>
        <textarea rows={4} value={typed} onChange={(e) => { if (!startT) setStartT(Date.now()); setTyped(e.currentTarget.value); }} placeholder="Start typing the sentence above..." className="input-field font-mono" />
        <div className="flex items-center justify-between font-mono">
          <span className="text-base font-bold">Live Speed: {wpm} WPM</span>
          <button type="button" className="btn-secondary" onClick={() => { setTyped(''); setStartT(null); }}>Reset</button>
        </div>
      </div>
    );
  }

  if (s === 'cps-click-speed-test') {
    return (
      <div className="space-y-4 text-center text-xs">
        <button type="button" onClick={() => setClicks((c) => c + 1)} className="w-full rounded-2xl border-2 border-indigo-500 bg-indigo-500/10 py-14 text-2xl font-extrabold hover:bg-indigo-500/20 active:scale-[0.99] transition">
          CLICK FAST! ({clicks})
        </button>
        <button type="button" className="btn-secondary" onClick={() => setClicks(0)}>Reset Counter</button>
      </div>
    );
  }

  if (s === 'screen-dead-pixel-test') {
    return (
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap gap-2">
          {[['Black', '#000000'], ['White', '#ffffff'], ['Red', '#ff0000'], ['Green', '#00ff00'], ['Blue', '#0000ff']].map(([n, c]) => (
            <button key={n} type="button" className="btn-secondary" onClick={() => setDeadColor(c)}>{n}</button>
          ))}
        </div>
        <div style={{ backgroundColor: deadColor }} className="h-72 w-full rounded-2xl border" />
      </div>
    );
  }

  if (s === 'teleprompter-online') {
    return (
      <div className="space-y-3 text-xs">
        <div className="flex flex-wrap gap-2 items-center">
          <button type="button" className="btn-primary" onClick={toggleTeleScroll}>{telePlaying ? '⏸ Pause' : '▶ Scroll'}</button>
          <button type="button" className="btn-secondary" onClick={() => { if (teleAreaRef.current) teleAreaRef.current.scrollTop = 0; }}>↺ Restart</button>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={teleMirror} onChange={(e) => setTeleMirror(e.target.checked)} /> Mirror (for teleprompter glass)</label>
        </div>
        <label className="block">Scroll Speed ({teleScrollSpeed} px/s)<input type="range" min={5} max={120} value={teleScrollSpeed} onChange={(e) => setTeleScrollSpeed(Number(e.currentTarget.value))} className="w-full" /></label>
        <label className="block">Font Size ({teleSpeed}px)<input type="range" min={18} max={64} value={teleSpeed} onChange={(e) => setTeleSpeed(Number(e.currentTarget.value))} className="w-full" /></label>
        <textarea ref={teleAreaRef} rows={8} value={teleText} onChange={(e) => setTeleText(e.currentTarget.value)} style={{ fontSize: `${teleSpeed}px`, lineHeight: 1.4, transform: teleMirror ? 'scaleX(-1)' : undefined }} className="input-field bg-black text-white" />
        <p className="opacity-70">Paste your script, set the scroll speed, press Scroll and read along. Mirror mode flips the text for use with a teleprompter glass.</p>
      </div>
    );
  }

  if (s === 'resume-ats-checker') {
    const jdWords = Array.from(new Set((jdTxt.toLowerCase().match(/[a-z]{4,}/g) || [])));
    const resLower = resumeTxt.toLowerCase();
    const matched = jdWords.filter((w) => resLower.includes(w));
    const missing = jdWords.filter((w) => !resLower.includes(w)).slice(0, 20);
    const score = jdWords.length ? Math.round((matched.length / jdWords.length) * 100) : 0;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <textarea rows={7} value={resumeTxt} onChange={(e) => setResumeTxt(e.currentTarget.value)} placeholder="Paste your Resume text..." className="input-field" />
          <textarea rows={7} value={jdTxt} onChange={(e) => setJdTxt(e.currentTarget.value)} placeholder="Paste target Job Description..." className="input-field" />
        </div>
        <div className="rounded-xl border p-4 space-y-2">
          <div className="text-base font-bold">ATS Keyword Match Score: <span className="text-indigo-500">{score}%</span> ({matched.length}/{jdWords.length} terms)</div>
          {missing.length > 0 && <div className="text-neutral-500"><strong>Missing keywords to consider:</strong> {missing.join(', ')}</div>}
        </div>
      </div>
    );
  }

  // ==================== 7. NEXT-GEN IMAGE CONVERTERS (HEIC, AVIF, WebP, Target-KB, Passport Photo, IG Grid) ====================
  const [passportPreset, setPassportPreset] = useState('us');
  const [passportBg, setPassportBg] = useState('#ffffff');
  const [passportRemoveBg, setPassportRemoveBg] = useState(true);
  const [passportTol, setPassportTol] = useState(48);
  const [passportBright, setPassportBright] = useState(105);
  const [passportSheetUrl, setPassportSheetUrl] = useState('');
  const [targetKB, setTargetKB] = useState(s === 'compress-image-to-50kb' ? 50 : s === 'compress-image-to-200kb' ? 200 : 100);

  const runImageAction = async () => {
    if (!files[0]) return;
    setError(''); setStatus('');
    try {
      let srcFile = files[0];
      const base = stripExt(srcFile.name);

      // On-demand HEIC decoding for iPhone photos
      if (s.startsWith('heic-') || srcFile.name.toLowerCase().endsWith('.heic') || srcFile.name.toLowerCase().endsWith('.heif')) {
        const w = window as unknown as { heic2any?: (opts: { blob: Blob; toType: string; quality: number }) => Promise<Blob> };
        if (!w.heic2any) {
          setStatus('Loading iPhone HEIC decoder...');
          await new Promise<void>((res, rej) => {
            const sc = document.createElement('script');
            sc.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
            sc.onload = () => res();
            sc.onerror = () => rej(new Error('Could not load HEIC decoder.'));
            document.head.appendChild(sc);
          });
        }
        const toMime = s === 'heic-to-png' ? 'image/png' : 'image/jpeg';
        const converted = await w.heic2any!({ blob: srcFile, toType: toMime, quality: 0.9 });
        srcFile = new File([converted], `${base}.${toMime === 'image/png' ? 'png' : 'jpg'}`, { type: toMime });
      }

      if (s === 'passport-photo-maker') {
        const sizeMap: Record<string, [number, number]> = {
          us: [600, 600], india: [413, 531], uk: [413, 531], eu: [413, 531], ca: [590, 826],
          au: [413, 531], cn: [390, 567], jp: [413, 531], br: [590, 826], ru: [413, 531], pan: [295, 413],
        };
        const [pw, ph] = sizeMap[passportPreset] || [600, 600];
        const clean = await processImageCanvas(srcFile, {
          format: 'image/png',
          width: pw,
          height: ph,
          filter: `brightness(${passportBright}%) contrast(106%)`,
          removeBg: passportRemoveBg ? { tolerance: passportTol, targetRGB: [255, 255, 255] } : undefined,
        });
        const cleanImg = await fileToImage(new File([clean.blob], 'p.png', { type: 'image/png' }));
        // Single digital photo with chosen official background color
        const sc = document.createElement('canvas'); sc.width = pw; sc.height = ph;
        const sctx = sc.getContext('2d')!;
        sctx.fillStyle = passportBg; sctx.fillRect(0, 0, pw, ph);
        sctx.drawImage(cleanImg, 0, 0, pw, ph);
        const singleUrl = sc.toDataURL('image/jpeg', 0.94);
        setPreview(singleUrl);
        sc.toBlob((b) => b && downloadBlob(b, `${base}_passport_${passportPreset}.jpg`), 'image/jpeg', 0.94);

        // Printable 4x6 inch (1800x1200 @ 300 DPI) multi-photo sheet with cut guides
        const sh = document.createElement('canvas'); sh.width = 1800; sh.height = 1200;
        const shctx = sh.getContext('2d')!;
        shctx.fillStyle = '#ffffff'; shctx.fillRect(0, 0, 1800, 1200);
        const cols = Math.max(2, Math.floor(1720 / (pw + 24)));
        const rows = Math.max(1, Math.floor(1120 / (ph + 24)));
        const ox = Math.floor((1800 - (cols * pw + (cols - 1) * 24)) / 2);
        const oy = Math.floor((1200 - (rows * ph + (rows - 1) * 24)) / 2);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = ox + c * (pw + 24), y = oy + r * (ph + 24);
            shctx.drawImage(sc, x, y, pw, ph);
            shctx.strokeStyle = '#d4d4d8'; shctx.lineWidth = 2; shctx.strokeRect(x, y, pw, ph);
          }
        }
        setPassportSheetUrl(sh.toDataURL('image/jpeg', 0.94));
        setStatus(`Created ${pw}×${ph}px ${passportPreset.toUpperCase()} passport photo + printable 4×6 sheet (${cols * rows} copies)!`);
      } else if (s === 'instagram-grid-splitter') {
        const img = await fileToImage(srcFile);
        const zip = new JSZip();
        const cw = Math.floor(img.naturalWidth / 3), ch = Math.floor(img.naturalHeight / 3);
        let n = 1;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
            cv.getContext('2d')!.drawImage(img, c * cw, r * ch, cw, ch, 0, 0, cw, ch);
            const blob = await new Promise<Blob>((res) => cv.toBlob((b) => res(b!), 'image/jpeg', 0.92));
            zip.file(`grid_${n++}.jpg`, blob);
          }
        }
        downloadBlob(await zip.generateAsync({ type: 'blob' }), `${base}_ig_3x3_grid.zip`);
        setStatus('Exported 9-tile 3×3 Instagram grid ZIP!');
      } else if (s.startsWith('compress-image-to-')) {
        const capBytes = targetKB * 1024;
        let best = await processImageCanvas(srcFile, { format: 'image/jpeg', quality: 0.8 });
        for (const q of [0.75, 0.6, 0.45, 0.32, 0.22, 0.15]) {
          const cur = await processImageCanvas(srcFile, { format: 'image/jpeg', quality: q });
          best = cur;
          if (cur.blob.size <= capBytes) break;
        }
        setPreview(best.dataUrl);
        downloadBlob(best.blob, `${base}_under_${targetKB}kb.jpg`);
        setStatus(`Compressed ${formatBytes(srcFile.size)} → ${formatBytes(best.blob.size)}.`);
      } else {
        const outFmt = s.endsWith('-png') ? 'image/png' : s.endsWith('-jpg') ? 'image/jpeg' : 'image/webp';
        const r = await processImageCanvas(srcFile, { format: outFmt, quality: 0.88 });
        setPreview(r.dataUrl);
        downloadBlob(r.blob, `${base}.${outFmt.split('/')[1]}`);
        setStatus(`Converted ${formatBytes(srcFile.size)} → ${formatBytes(r.blob.size)} (${outFmt}).`);
      }
    } catch (e) { setError((e as Error).message); }
  };

  return (
    <div className="space-y-4 text-xs">
      <DropZone accept="image/*,.heic,.heif,.jfif,.ico,.tif,.tiff,.svg" files={files} onFiles={setFiles} label={`Drop image(s) for ${tool.name}`} />
      {s === 'passport-photo-maker' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
          <select value={passportPreset} onChange={(e) => setPassportPreset(e.currentTarget.value)} className="input-field sm:col-span-2">
            <option value="us">USA Passport / Visa / Green Card (2×2 in • 600×600)</option>
            <option value="india">India Passport / OCI / Visa (35×45 mm • 413×531)</option>
            <option value="pan">India PAN / Exam Form Photo (25×35 mm • 295×413)</option>
            <option value="uk">UK Passport &amp; Visa (35×45 mm • 413×531)</option>
            <option value="eu">EU Schengen Visa (35×45 mm • 413×531)</option>
            <option value="ca">Canada Passport &amp; Visa (50×70 mm • 590×826)</option>
            <option value="au">Australia Passport (35×45 mm • 413×531)</option>
            <option value="cn">China Passport / Visa (33×48 mm • 390×567)</option>
            <option value="jp">Japan Passport (35×45 mm • 413×531)</option>
            <option value="br">Brazil Passport (50×70 mm • 590×826)</option>
            <option value="ru">Russia Passport (35×45 mm • 413×531)</option>
          </select>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium">BG:</span>
            {['#ffffff', '#dbeafe', '#f3f4f6', '#dc2626'].map((col) => (
              <button key={col} type="button" onClick={() => setPassportBg(col)} style={{ backgroundColor: col }} className={`h-6 w-6 rounded-full border-2 ${passportBg === col ? 'border-indigo-500 scale-110' : 'border-neutral-300'}`} />
            ))}
            <input type="color" value={passportBg} onChange={(e) => setPassportBg(e.currentTarget.value)} className="h-6 w-8 rounded border" />
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={passportRemoveBg} onChange={(e) => setPassportRemoveBg(e.target.checked)} /> Auto Clean BG</label>
          <label className="space-y-1">BG Tolerance ({passportTol})<input type="range" min={10} max={110} value={passportTol} onChange={(e) => setPassportTol(Number(e.currentTarget.value))} className="w-full" /></label>
          <label className="space-y-1">Brightness ({passportBright}%)<input type="range" min={80} max={135} value={passportBright} onChange={(e) => setPassportBright(Number(e.currentTarget.value))} className="w-full" /></label>
          {passportSheetUrl && (
            <div className="sm:col-span-2 flex items-center gap-2">
              <a href={passportSheetUrl} download="passport_4x6_printable_sheet.jpg" className="btn-secondary">Download 4×6 Printable Sheet (300 DPI)</a>
            </div>
          )}
        </div>
      )}
      {s.startsWith('compress-image-to-') && (
        <label className="block max-w-xs space-y-1"><span>Target Max Size (KB)</span><input type="number" min={10} value={targetKB} onChange={(e) => setTargetKB(Number(e.currentTarget.value))} className="input-field" /></label>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!files.length} onClick={runImageAction} className="btn-primary">Run {tool.name}</button>
        {status && <span className="text-emerald-600">{status}</span>}
        {error && <span className="text-red-600">{error}</span>}
      </div>
      {preview && <img src={preview} alt="Output preview" className="max-h-72 rounded-xl border object-contain" />}
    </div>
  );
}
