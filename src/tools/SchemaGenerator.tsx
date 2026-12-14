import React, { useState } from 'react';
import { downloadBlob } from '../lib/sanitize';

/**
 * Schema Markup Generator — rebuilt to TechnicalSEO parity
 * (research: ~/workspace/research_notes/schema-technicalseo-20261206.md).
 * 13 per-type forms (not one shared field set), live JSON-LD output with
 * syntax highlighting, Rich Results Test (code pre-filled) + Schema
 * validator links, Reset with confirm, Copy Script + Download JSON (kept
 * from ours — technicalseo lacks them), per-type reference links.
 * Single-item repeatables are emitted as a single OBJECT, not an array
 * (technicalseo's rule); image / Breadcrumb itemListElement are arrays.
 */

const TYPES = [
  'Article', 'BreadcrumbList', 'Event', 'FAQPage', 'HowTo', 'JobPosting',
  'LocalBusiness', 'Organization', 'Person', 'Product', 'Recipe', 'VideoObject', 'WebSite',
] as const;
type SchemaType = typeof TYPES[number];

/** Pinned first (USD, GBP, CAD, EUR), then alphabetical — technicalseo's list. */
const CURRENCIES: Array<[string, string]> = [
  ['USD', '$'], ['GBP', '£'], ['CAD', '$'], ['EUR', '€'],
  ['AED', ''], ['AFN', ''], ['ALL', ''], ['AMD', ''], ['ANG', ''], ['AOA', ''], ['ARS', ''], ['AUD', ''], ['AWG', ''], ['AZN', ''],
  ['BAM', ''], ['BBD', ''], ['BDT', ''], ['BGN', ''], ['BHD', ''], ['BIF', ''], ['BMD', ''], ['BND', ''], ['BOB', ''], ['BRL', ''],
  ['BSD', ''], ['BTC', '₿'], ['BTN', ''], ['BWP', ''], ['BYN', ''], ['BZD', ''], ['CDF', ''], ['CHF', ''], ['CLF', ''], ['CLP', ''],
  ['CNH', ''], ['CNY', ''], ['COP', ''], ['CRC', ''], ['CUC', ''], ['CUP', ''], ['CVE', ''], ['CZK', ''], ['DJF', ''], ['DKK', ''],
  ['DOP', ''], ['DZD', ''], ['EGP', ''], ['ERN', ''], ['ETB', ''], ['FJD', ''], ['FKP', ''], ['GEL', ''], ['GGP', ''], ['GHS', ''],
  ['GIP', ''], ['GMD', ''], ['GNF', ''], ['GTQ', ''], ['GYD', ''], ['HKD', ''], ['HNL', ''], ['HRK', ''], ['HTG', ''], ['HUF', ''],
  ['IDR', ''], ['ILS', ''], ['IMP', ''], ['INR', '₹'], ['IQD', ''], ['IRR', ''], ['ISK', ''], ['JEP', ''], ['JMD', ''], ['JOD', ''],
  ['JPY', '¥'], ['KES', ''], ['KGS', ''], ['KHR', ''], ['KMF', ''], ['KPW', ''], ['KRW', ''], ['KWD', ''], ['KYD', ''], ['KZT', ''],
  ['LAK', ''], ['LBP', ''], ['LKR', ''], ['LRD', ''], ['LSL', ''], ['LYD', ''], ['MAD', ''], ['MDL', ''], ['MGA', ''], ['MKD', ''],
  ['MMK', ''], ['MNT', ''], ['MOP', ''], ['MRO', ''], ['MUR', ''], ['MVR', ''], ['MWK', ''], ['MXN', ''], ['MYR', ''], ['MZN', ''],
  ['NAD', ''], ['NGN', ''], ['NIO', ''], ['NOK', ''], ['NPR', ''], ['NZD', ''], ['OMR', ''], ['PAB', ''], ['PEN', ''], ['PGK', ''],
  ['PHP', ''], ['PKR', ''], ['PLN', ''], ['PYG', ''], ['QAR', ''], ['RON', ''], ['RSD', ''], ['RUB', ''], ['RWF', ''], ['SAR', ''],
  ['SBD', ''], ['SCR', ''], ['SDG', ''], ['SEK', ''], ['SGD', ''], ['SHP', ''], ['SLL', ''], ['SOS', ''], ['SRD', ''], ['SSP', ''],
  ['STD', ''], ['SVC', ''], ['SYP', ''], ['SZL', ''], ['THB', ''], ['TJS', ''], ['TMT', ''], ['TND', ''], ['TOP', ''], ['TRY', ''],
  ['TTD', ''], ['TWD', ''], ['TZS', ''], ['UAH', ''], ['UGX', ''], ['UYU', ''], ['UZS', ''], ['VEF', ''], ['VND', ''], ['VUV', ''],
  ['WST', ''], ['XAF', ''], ['XAG', ''], ['XAU', ''], ['XCD', ''], ['XDR', ''], ['XOF', ''], ['XPD', ''], ['XPF', ''], ['XPT', ''],
  ['YER', ''], ['ZAR', ''], ['ZMW', ''], ['ZWL', ''],
];

const SOCIALS = ['Facebook', 'Twitter', 'Instagram', 'YouTube', 'LinkedIn', 'Pinterest', 'SoundCloud', 'Tumblr', 'Wikipedia', 'Github', 'Website'];

const CONTACT_TYPES = ['Customer service', 'Technical support', 'Billing support', 'Bill payment', 'Sales', 'Reservations', 'Credit card support', 'Emergency', 'Baggage tracking', 'Roadside assistance', 'Package tracking'];

const LB_TYPES = ['LocalBusiness', 'AnimalShelter', 'ArchiveOrganization', 'AutomotiveBusiness', 'ChildCare', 'Dentist', 'DryCleaningOrLaundry', 'EmergencyService', 'EmploymentAgency', 'EntertainmentBusiness', 'FinancialService', 'FoodEstablishment', 'GovernmentOffice', 'HealthAndBeautyBusiness', 'HomeAndConstructionBusiness', 'InternetCafe', 'LegalService', 'Library', 'LodgingBusiness', 'MedicalBusiness', 'ProfessionalService', 'RadioStation', 'RealEstateAgent', 'RecyclingCenter', 'SelfStorage', 'ShoppingCenter', 'SportsActivityLocation', 'Store', 'TelevisionStation', 'TouristInformationCenter', 'TravelAgency'];

const STORE_SUBTYPES = ['BikeStore', 'BookStore', 'ClothingStore', 'ComputerStore', 'ConvenienceStore', 'DepartmentStore', 'ElectronicsStore', 'Florist', 'FurnitureStore', 'GardenStore', 'GroceryStore', 'HardwareStore', 'HobbyShop', 'HomeGoodsStore', 'JewelryStore', 'LiquorStore', 'MensClothingStore', 'MobilePhoneStore', 'MovieRentalStore', 'MusicStore', 'OfficeEquipmentStore', 'OutletStore', 'PawnShop', 'PetStore', 'ShoeStore', 'SportingGoodsStore', 'TireShop', 'ToyStore', 'WholesaleStore'];

const ORG_TYPES = ['Organization', 'Airline', 'Consortium', 'Corporation', 'EducationalOrganization', 'FundingScheme', 'GovernmentOrganization', 'LibrarySystem', 'MedicalOrganization', 'NGO', 'NewsMediaOrganization', 'PerformingGroup', 'Project', 'SportsOrganization', 'WorkersUnion'];

const AVAILABILITIES = ['InStock', 'OutOfStock', 'OnlineOnly', 'InStoreOnly', 'PreOrder', 'PreSale', 'LimitedAvailability', 'SoldOut', 'Discontinued', 'Not specified'];

const COUNTRIES = ['United States', 'Canada', 'United Kingdom', 'Ireland', 'Australia', 'New Zealand', 'India', 'Pakistan', 'Bangladesh', 'Sri Lanka', 'Nepal', 'Singapore', 'Malaysia', 'Indonesia', 'Philippines', 'Thailand', 'Vietnam', 'Japan', 'South Korea', 'China', 'Hong Kong', 'Taiwan', 'United Arab Emirates', 'Saudi Arabia', 'Israel', 'Egypt', 'South Africa', 'Nigeria', 'Kenya', 'Germany', 'France', 'Spain', 'Italy', 'Netherlands', 'Belgium', 'Switzerland', 'Austria', 'Sweden', 'Norway', 'Denmark', 'Finland', 'Poland', 'Portugal', 'Greece', 'Turkey', 'Brazil', 'Mexico', 'Argentina', 'Chile', 'Colombia', 'Peru', 'Russia', 'Ukraine'];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const EMP_TYPES = ['Full time', 'Part time', 'Contractor', 'Temporary', 'Intern', 'Volunteer', 'Per diem', 'Other'];
const EVENT_STATUSES = ['Scheduled', 'Postponed', 'Cancelled', 'Moved Online'];
const ATTENDANCE_MODES = ['Online', 'Offline', 'Mixed'];
const PERFORMER_TYPES = ['Person', 'PerformingGroup', 'MusicGroup', 'DanceGroup', 'TheaterGroup'];
const CONDITIONS = ['New', 'Used', 'Refurbished', 'Damaged'];
const RECIPE_CATEGORIES = ['Appetizer', 'Entree', 'Dessert'];

const REFS: Record<SchemaType, { schema: string; google: string; googleLabel: string }> = {
  Article: { schema: 'https://schema.org/Article', google: 'https://developers.google.com/search/docs/appearance/structured-data/article', googleLabel: 'Google: Article' },
  BreadcrumbList: { schema: 'https://schema.org/BreadcrumbList', google: 'https://developers.google.com/search/docs/appearance/structured-data/breadcrumb', googleLabel: 'Google: Breadcrumb' },
  Event: { schema: 'https://schema.org/Event', google: 'https://developers.google.com/search/docs/appearance/structured-data/event', googleLabel: 'Google: Event' },
  FAQPage: { schema: 'https://schema.org/FAQPage', google: 'https://developers.google.com/search/docs/appearance/structured-data/faqpage', googleLabel: 'Google: FAQ Page' },
  HowTo: { schema: 'https://schema.org/HowTo', google: 'https://developers.google.com/search/docs/appearance/structured-data/how-to', googleLabel: 'Google: How-to' },
  JobPosting: { schema: 'https://schema.org/JobPosting', google: 'https://developers.google.com/search/docs/appearance/structured-data/job-posting', googleLabel: 'Google: Job Posting' },
  LocalBusiness: { schema: 'https://schema.org/LocalBusiness', google: 'https://developers.google.com/search/docs/appearance/structured-data/local-business', googleLabel: 'Google: Local Business' },
  Organization: { schema: 'https://schema.org/Organization', google: 'https://developers.google.com/search/docs/appearance/structured-data/logo', googleLabel: 'Google: Logo' },
  Person: { schema: 'https://schema.org/Person', google: 'https://developers.google.com/search/docs/appearance/structured-data/search-gallery', googleLabel: 'Google: Structured data gallery' },
  Product: { schema: 'https://schema.org/Product', google: 'https://developers.google.com/search/docs/appearance/structured-data/product', googleLabel: 'Google: Product' },
  Recipe: { schema: 'https://schema.org/Recipe', google: 'https://developers.google.com/search/docs/appearance/structured-data/recipe', googleLabel: 'Google: Recipe' },
  VideoObject: { schema: 'https://schema.org/VideoObject', google: 'https://developers.google.com/search/docs/appearance/structured-data/video', googleLabel: 'Google: Video' },
  WebSite: { schema: 'https://schema.org/WebSite', google: 'https://developers.google.com/search/docs/appearance/structured-data/sitelinks-searchbox', googleLabel: 'Google: Sitelinks Searchbox' },
};

type F = Record<string, any>;
const DEFAULTS: F = {
  type: 'Article',
  artType: 'Article', artUrl: '', artHeadline: '', artImages: [''], artDesc: '', artAuthorType: 'Person', artAuthor: '', artAuthorUrl: '', artPublisher: '', artLogo: '', artDatePub: '', artDateMod: '',
  bc: [{ name: '', url: '' }, { name: '', url: '' }],
  evName: '', evDesc: '', evImg: '', evStartDate: '', evStartTime: '', evEndDate: '', evEndTime: '', evStatus: 'Scheduled', evAttend: '', evPerfType: '', evPerfName: '', evCurrency: 'USD',
  evOffers: [{ name: '', price: '', validFrom: '', url: '', avail: '' }],
  faq: [{ q: '', a: '' }],
  htName: '', htDesc: '', htTime: '', htCost: '', htCurrency: 'USD', htImg: '', htSupplies: [''], htTools: [''], htSteps: [{ text: '', img: '', name: '', url: '' }],
  jpTitle: '', jpId: '', jpDesc: '', jpCompany: '', jpCompanyUrl: '', jpLogo: '', jpIndustry: '', jpEmpType: 'Full time', jpHours: '', jpDatePosted: '', jpExpire: '', jpRemote: false, jpCountry: '', jpState: '', jpStreet: '', jpCity: '', jpZip: '', jpSalary: '', jpSalaryMax: '', jpCurrency: 'USD', jpPer: 'Year', jpResp: '', jpSkills: '', jpQual: '', jpEdu: '', jpExp: '',
  lbType: 'LocalBusiness', lbSub: '', lbName: '', lbImg: '', lbId: '', lbUrl: '', lbPhone: '', lbPriceRange: '', lbStreet: '', lbCity: '', lbZip: '', lbCountry: '', lbState: '', lbLat: '', lbLng: '', lbHours: [{ days: [] as string[], opens: '', closes: '' }], lb247: false, lbSocials: [] as string[], lbSocialUrls: {} as Record<string, string>, lbDepts: [] as any[],
  orgType: 'Organization', orgSub: '', orgName: '', orgAlt: '', orgUrl: '', orgLogo: '', orgContacts: [{ type: 'Customer service', phone: '', area: '', lang: '', opts: [] as string[] }], orgSocials: [] as string[], orgSocialUrls: {} as Record<string, string>,
  pName: '', pUrl: '', pImg: '', pJob: '', pCompany: '', pSocials: [] as string[], pSocialUrls: {} as Record<string, string>,
  prName: '', prImg: '', prBrand: '', prDesc: '', prIds: [] as string[], prSku: '', prGtin8: '', prGtin13: '', prGtin14: '', prMpn: '', prOfferType: '', prOfferUrl: '', prCurrency: 'USD', prPrice: '', prValidUntil: '', prAvail: '', prCond: '', prRating: '', prCount: '', prBest: '', prWorst: '',
  prReviews: [{ name: '', body: '', rating: '', date: '', author: '', publisher: '' }],
  rcName: '', rcDesc: '', rcKeywords: '', rcImages: [''], rcVideoUrl: '', rcVideoEmbed: '', rcCreator: '', rcDate: '', rcPrep: '', rcCook: '', rcCategory: '', rcCuisine: '', rcServings: '', rcIngredients: [''], rcServingSize: '', rcCalories: '', rcFat: '', rcSteps: [''], rcRating: '', rcCount: '', rcBest: '', rcWorst: '',
  rcReviews: [{ name: '', body: '', rating: '', date: '', author: '', publisher: '' }],
  vdName: '', vdDesc: '', vdDate: '', vdMin: '', vdSec: '', vdThumbs: [''], vdContent: '', vdEmbed: '', vdSeek: '',
  wsName: '', wsUrl: '', wsSearchUrl: '', wsSuffix: '',
};
const freshDefaults = (): F => JSON.parse(JSON.stringify(DEFAULTS));

/** Omit empty strings / empty arrays from the emitted object. */
function clean<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === '' || v === undefined || v === null) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return out;
}
/** One item → the object itself; several → the array (technicalseo's rule). */
function oneOrMany<T>(arr: T[]): T | T[] | undefined {
  const items = arr.filter((x) => x !== undefined && x !== null);
  if (items.length === 0) return undefined;
  return items.length === 1 ? items[0] : items;
}

/** Tiny JSON syntax highlighter: keys purple, strings orange, numbers/booleans blue. */
function highlightJson(json: string): React.ReactNode[] {
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?/g;
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(json))) {
    if (m.index > last) nodes.push(json.slice(last, m.index));
    if (m[1] !== undefined) {
      nodes.push(<span key={i++} className={m[2] ? 'text-purple-600 dark:text-purple-400' : 'text-orange-700 dark:text-orange-300'}>{m[1]}</span>);
      if (m[2]) nodes.push(m[2]);
    } else {
      nodes.push(<span key={i++} className="text-blue-600 dark:text-blue-400">{m[0]}</span>);
    }
    last = m.index + m[0].length;
  }
  if (last < json.length) nodes.push(json.slice(last));
  return nodes;
}

export default function SchemaGenerator() {
  const [f, setF] = useState<F>(freshDefaults);
  const [copied, setCopied] = useState('');
  const type = f.type as SchemaType;
  const set = (k: string, v: any) => setF((p) => ({ ...p, [k]: v }));
  const copyText = (txt: string, label = 'Copied!') => {
    navigator.clipboard.writeText(txt);
    setCopied(label);
    setTimeout(() => setCopied(''), 1400);
  };

  // ---------- small field helpers ----------
  const L = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => (
    <label className="block space-y-1">
      <span className="font-medium">{label}{hint ? <span className="ml-1 font-normal text-neutral-500 dark:text-neutral-400">{hint}</span> : null}</span>
      {children}
    </label>
  );
  const T = ({ k, ph, type: it = 'text', disabled }: { k: string; ph?: string; type?: string; disabled?: boolean }) => (
    <input type={it} value={f[k]} disabled={disabled} onChange={(e) => set(k, e.currentTarget.value)} placeholder={ph} className="input-field" />
  );
  const TA = ({ k, ph, rows = 2 }: { k: string; ph?: string; rows?: number }) => (
    <textarea rows={rows} value={f[k]} onChange={(e) => set(k, e.currentTarget.value)} placeholder={ph} className="input-field" />
  );
  const Sel = ({ k, options, disabled }: { k: string; options: string[]; disabled?: boolean }) => (
    <select value={f[k]} disabled={disabled} onChange={(e) => set(k, e.currentTarget.value)} className="input-field">
      {options.map((o) => <option key={o} value={o}>{o || '— none —'}</option>)}
    </select>
  );
  /** Searchable picker: text input + datalist (native, works on mobile). */
  const Pick = ({ k, options, ph, listId }: { k: string; options: string[]; ph?: string; listId: string }) => (
    <>
      <input list={listId} value={f[k]} onChange={(e) => set(k, e.currentTarget.value)} placeholder={ph} className="input-field" />
      <datalist id={listId}>{options.map((o) => <option key={o} value={o} />)}</datalist>
    </>
  );
  const Cur = ({ k }: { k: string }) => (
    <Pick k={k} listId={`cur-${k}`} ph="Currency — type to search (USD, EUR, INR…)" options={CURRENCIES.map(([c, s]) => s ? `${c} (${s})` : c)} />
  );
  /** Repeatable image-URL rows: first row's × disabled, added rows removable. */
  const ImgRows = ({ k, label }: { k: string; label: string }) => (
    <div className="space-y-2">
      <span className="font-medium">{label}</span>
      {(f[k] as string[]).map((v: string, i: number) => (
        <div key={i} className="flex gap-2">
          <input value={v} onChange={(e) => set(k, (f[k] as string[]).map((x: string, j: number) => j === i ? e.currentTarget.value : x))} placeholder={`Image URL #${i + 1}`} className="input-field" />
          <button type="button" disabled={i === 0} className="shrink-0 rounded-full border px-2 text-red-600 disabled:opacity-30" onClick={() => set(k, (f[k] as string[]).filter((_: string, j: number) => j !== i))} aria-label="Remove image">×</button>
        </div>
      ))}
      <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set(k, [...(f[k] as string[]), ''])}>+ IMAGE</button>
    </div>
  );
  /** Social profiles: checkbox multi-select; each checked one gets a URL field → sameAs. */
  const Socials = ({ listK, urlsK }: { listK: string; urlsK: string }) => (
    <div className="space-y-2">
      <span className="font-medium">Social profiles</span>
      <div className="flex flex-wrap gap-1.5">
        {SOCIALS.map((s) => {
          const on = (f[listK] as string[]).includes(s);
          return (
            <button key={s} type="button" onClick={() => set(listK, on ? (f[listK] as string[]).filter((x) => x !== s) : [...(f[listK] as string[]), s])}
              className={`rounded-full border px-2.5 py-1 font-medium ${on ? 'bg-blue-600 text-white border-blue-600' : 'border-neutral-300 dark:border-neutral-700'}`}>{s}</button>
          );
        })}
      </div>
      {(f[listK] as string[]).map((s) => (
        <input key={s} value={(f[urlsK] as Record<string, string>)[s] || ''} onChange={(e) => set(urlsK, { ...(f[urlsK] as Record<string, string>), [s]: e.currentTarget.value })} placeholder={`${s} profile URL`} className="input-field" />
      ))}
    </div>
  );
  const sameAs = (listK: string, urlsK: string): string[] =>
    (f[listK] as string[]).map((s) => (f[urlsK] as Record<string, string>)[s] || '').filter(Boolean);
  /** Review block (Product / Recipe): name, body, rating, date, author, publisher. */
  const ReviewRows = ({ k }: { k: string }) => (
    <div className="space-y-2">
      <span className="font-medium">Reviews</span>
      {(f[k] as any[]).map((r: any, i: number) => (
        <div key={i} className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
          <div className="flex items-center justify-between"><span className="font-semibold">Review #{i + 1}</span>
            <button type="button" className="rounded-full border px-2 text-red-600" onClick={() => set(k, (f[k] as any[]).filter((_: any, j: number) => j !== i))} aria-label="Remove review">×</button></div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={r.name} onChange={(e) => set(k, (f[k] as any[]).map((x: any, j: number) => j === i ? { ...x, name: e.currentTarget.value } : x))} placeholder="Review's name" className="input-field" />
            <input value={r.author} onChange={(e) => set(k, (f[k] as any[]).map((x: any, j: number) => j === i ? { ...x, author: e.currentTarget.value } : x))} placeholder="Author" className="input-field" />
            <input type="number" value={r.rating} onChange={(e) => set(k, (f[k] as any[]).map((x: any, j: number) => j === i ? { ...x, rating: e.currentTarget.value } : x))} placeholder="Rating" className="input-field" />
            <input type="date" value={r.date} onChange={(e) => set(k, (f[k] as any[]).map((x: any, j: number) => j === i ? { ...x, date: e.currentTarget.value } : x))} className="input-field" />
            <input value={r.publisher} onChange={(e) => set(k, (f[k] as any[]).map((x: any, j: number) => j === i ? { ...x, publisher: e.currentTarget.value } : x))} placeholder="Publisher" className="input-field sm:col-span-2" />
          </div>
          <textarea rows={2} value={r.body} onChange={(e) => set(k, (f[k] as any[]).map((x: any, j: number) => j === i ? { ...x, body: e.currentTarget.value } : x))} placeholder="Review's body" className="input-field" />
        </div>
      ))}
      <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set(k, [...(f[k] as any[]), { name: '', body: '', rating: '', date: '', author: '', publisher: '' }])}>+ ADD REVIEW</button>
    </div>
  );

  // ---------- output builder ----------
  const buildSchema = (): Record<string, unknown> => {
    const base = { '@context': 'https://schema.org', '@type': type };
    switch (type) {
      case 'Article': {
        const imgs = (f.artImages as string[]).filter(Boolean);
        return clean({
          ...base, '@type': f.artType, headline: f.artHeadline, description: f.artDesc,
          image: imgs.length ? imgs : undefined,
          author: f.artAuthor ? clean({ '@type': f.artAuthorType, name: f.artAuthor, url: f.artAuthorUrl }) : undefined,
          publisher: f.artPublisher ? clean({ '@type': 'Organization', name: f.artPublisher, logo: f.artLogo ? { '@type': 'ImageObject', url: f.artLogo } : undefined }) : undefined,
          datePublished: f.artDatePub, dateModified: f.artDateMod, mainEntityOfPage: f.artUrl,
        });
      }
      case 'BreadcrumbList':
        return { ...base, itemListElement: (f.bc as any[]).filter((r) => r.name || r.url).map((r, i) => clean({ '@type': 'ListItem', position: i + 1, name: r.name, item: r.url })) };
      case 'Event': {
        const start = f.evStartDate ? f.evStartDate + (f.evStartTime ? `T${f.evStartTime}` : '') : '';
        const end = f.evEndDate ? f.evEndDate + (f.evEndTime ? `T${f.evEndTime}` : '') : '';
        const offers = (f.evOffers as any[]).filter((o) => o.name || o.price).map((o) => clean({
          '@type': 'Offer', name: o.name, price: o.price, priceCurrency: f.evCurrency, validFrom: o.validFrom, url: o.url,
          availability: o.avail && o.avail !== 'Not specified' ? `https://schema.org/${o.avail}` : undefined,
        }));
        return clean({
          ...base, name: f.evName, description: f.evDesc, image: f.evImg, startDate: start, endDate: end,
          eventStatus: f.evStatus && f.evStatus !== 'Scheduled' ? `https://schema.org/Event${f.evStatus.replace(' ', '')}` : undefined,
          eventAttendanceMode: f.evAttend ? `https://schema.org/Event${f.evAttend}Only` : undefined,
          performer: f.evPerfName ? clean({ '@type': f.evPerfType || 'Person', name: f.evPerfName }) : undefined,
          offers: oneOrMany(offers),
        });
      }
      case 'FAQPage':
        return { ...base, mainEntity: oneOrMany((f.faq as any[]).filter((r) => r.q || r.a).map((r) => ({ '@type': 'Question', name: r.q, acceptedAnswer: { '@type': 'Answer', text: r.a } }))) };
      case 'HowTo': {
        const steps = (f.htSteps as any[]).filter((s) => s.text || s.name).map((s, i) => clean({ '@type': 'HowToStep', position: i + 1, name: s.name, text: s.text, image: s.img, url: s.url }));
        return clean({
          ...base, name: f.htName, description: f.htDesc, image: f.htImg,
          totalTime: f.htTime ? `PT${f.htTime}M` : undefined,
          estimatedCost: f.htCost ? clean({ '@type': 'MonetaryAmount', currency: f.htCurrency, value: f.htCost }) : undefined,
          supply: oneOrMany((f.htSupplies as string[]).filter(Boolean).map((s) => ({ '@type': 'HowToSupply', name: s }))),
          tool: oneOrMany((f.htTools as string[]).filter(Boolean).map((s) => ({ '@type': 'HowToTool', name: s }))),
          step: oneOrMany(steps),
        });
      }
      case 'JobPosting': {
        const salary = f.jpSalary ? clean({
          '@type': 'MonetaryAmount', currency: f.jpCurrency,
          value: clean({ '@type': 'QuantitativeValue', value: f.jpSalaryMax ? [Number(f.jpSalary) || 0, Number(f.jpSalaryMax) || 0] : Number(f.jpSalary) || 0, unitText: f.jpPer.toUpperCase() }),
        }) : undefined;
        return clean({
          ...base, title: f.jpTitle, identifier: f.jpId, description: f.jpDesc, datePosted: f.jpDatePosted, validThrough: f.jpExpire,
          employmentType: f.jpEmpType, industry: f.jpIndustry, workHours: f.jpHours,
          hiringOrganization: f.jpCompany ? clean({ '@type': 'Organization', name: f.jpCompany, sameAs: f.jpCompanyUrl, logo: f.jpLogo }) : undefined,
          jobLocation: clean({
            '@type': 'Place', address: clean({ '@type': 'PostalAddress', streetAddress: f.jpStreet, addressLocality: f.jpCity, postalCode: f.jpZip, addressRegion: f.jpState, addressCountry: f.jpCountry }),
          }),
          jobLocationType: f.jpRemote ? 'TELECOMMUTE' : undefined,
          baseSalary: salary,
          responsibilities: f.jpResp, skills: f.jpSkills, qualifications: f.jpQual,
          educationRequirements: f.jpEdu, experienceRequirements: f.jpExp,
        });
      }
      case 'LocalBusiness': {
        const hours = (f.lbHours as any[]).filter((h) => h.days.length || h.opens || h.closes).map((h) => clean({
          '@type': 'OpeningHoursSpecification', dayOfWeek: h.days.length === 1 ? h.days[0] : h.days, opens: h.opens, closes: h.closes,
        }));
        const depts = (f.lbDepts as any[]).filter((d) => d.name).map((d) => clean({
          '@type': d.sub || d.type || 'LocalBusiness', name: d.name, image: d.image, telephone: d.phone,
          openingHoursSpecification: oneOrMany((d.hours as any[]).filter((h: any) => h.days.length || h.opens || h.closes).map((h: any) => clean({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days.length === 1 ? h.days[0] : h.days, opens: h.opens, closes: h.closes }))),
        }));
        return clean({
          ...base, '@type': f.lbSub || f.lbType, name: f.lbName, image: f.lbImg, '@id': f.lbId, url: f.lbUrl, telephone: f.lbPhone, priceRange: f.lbPriceRange,
          address: clean({ '@type': 'PostalAddress', streetAddress: f.lbStreet, addressLocality: f.lbCity, postalCode: f.lbZip, addressRegion: f.lbState, addressCountry: f.lbCountry }),
          geo: f.lbLat && f.lbLng ? { '@type': 'GeoCoordinates', latitude: f.lbLat, longitude: f.lbLng } : undefined,
          openingHoursSpecification: f.lb247 ? { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '00:00', closes: '23:59' } : oneOrMany(hours),
          sameAs: sameAs('lbSocials', 'lbSocialUrls'),
          department: oneOrMany(depts),
        });
      }
      case 'Organization': {
        const contacts = (f.orgContacts as any[]).filter((c) => c.phone || c.type).map((c) => clean({
          '@type': 'ContactPoint', telephone: c.phone, contactType: c.type,
          areaServed: c.area, availableLanguage: c.lang,
          contactOption: c.opts.length ? c.opts : undefined,
        }));
        return clean({
          ...base, '@type': f.orgSub || f.orgType, name: f.orgName, alternateName: f.orgAlt, url: f.orgUrl, logo: f.orgLogo,
          contactPoint: oneOrMany(contacts),
          sameAs: sameAs('orgSocials', 'orgSocialUrls'),
        });
      }
      case 'Person':
        return clean({ ...base, name: f.pName, url: f.pUrl, image: f.pImg, jobTitle: f.pJob, worksFor: f.pCompany ? { '@type': 'Organization', name: f.pCompany } : undefined, sameAs: sameAs('pSocials', 'pSocialUrls') });
      case 'Product': {
        const ids: Record<string, string> = {};
        (f.prIds as string[]).forEach((id) => { const v = f[`pr${id[0].toUpperCase()}${id.slice(1)}`]; if (v) ids[id] = v; });
        const offer = f.prOfferType && f.prOfferType !== 'None' ? clean({
          '@type': f.prOfferType, url: f.prOfferUrl, priceCurrency: f.prCurrency, price: f.prPrice, priceValidUntil: f.prValidUntil,
          availability: f.prAvail && f.prAvail !== 'Not specified' ? `https://schema.org/${f.prAvail}` : undefined,
          itemCondition: f.prCond && f.prCond !== 'Not specified' ? `https://schema.org/${f.prCond}Condition` : undefined,
        }) : undefined;
        const rating = f.prRating || f.prCount ? clean({
          '@type': 'AggregateRating', ratingValue: f.prRating, reviewCount: f.prCount, bestRating: f.prBest, worstRating: f.prWorst,
        }) : undefined;
        const reviews = (f.prReviews as any[]).filter((r) => r.name || r.body).map((r) => clean({
          '@type': 'Review', name: r.name, reviewBody: r.body, reviewRating: r.rating ? { '@type': 'Rating', ratingValue: r.rating } : undefined,
          datePublished: r.date, author: r.author ? { '@type': 'Person', name: r.author } : undefined,
          publisher: r.publisher ? { '@type': 'Organization', name: r.publisher } : undefined,
        }));
        return clean({ ...base, name: f.prName, image: f.prImg, description: f.prDesc, brand: f.prBrand ? { '@type': 'Brand', name: f.prBrand } : undefined, ...ids, offers: offer, aggregateRating: rating, review: oneOrMany(reviews) });
      }
      case 'Recipe': {
        const imgs = (f.rcImages as string[]).filter(Boolean);
        const rating = f.rcRating || f.rcCount ? clean({ '@type': 'AggregateRating', ratingValue: f.rcRating, reviewCount: f.rcCount, bestRating: f.rcBest, worstRating: f.rcWorst }) : undefined;
        const reviews = (f.rcReviews as any[]).filter((r) => r.name || r.body).map((r) => clean({
          '@type': 'Review', name: r.name, reviewBody: r.body, reviewRating: r.rating ? { '@type': 'Rating', ratingValue: r.rating } : undefined,
          datePublished: r.date, author: r.author ? { '@type': 'Person', name: r.author } : undefined,
          publisher: r.publisher ? { '@type': 'Organization', name: r.publisher } : undefined,
        }));
        return clean({
          ...base, name: f.rcName, description: f.rcDesc, keywords: f.rcKeywords, image: imgs.length ? imgs : undefined,
          video: f.rcVideoUrl || f.rcVideoEmbed ? clean({ '@type': 'VideoObject', contentUrl: f.rcVideoUrl, embedUrl: f.rcVideoEmbed }) : undefined,
          author: f.rcCreator ? { '@type': 'Person', name: f.rcCreator } : undefined, datePublished: f.rcDate,
          prepTime: f.rcPrep ? `PT${f.rcPrep}M` : undefined, cookTime: f.rcCook ? `PT${f.rcCook}M` : undefined,
          totalTime: f.rcPrep || f.rcCook ? `PT${(Number(f.rcPrep) || 0) + (Number(f.rcCook) || 0)}M` : undefined,
          recipeCategory: f.rcCategory, recipeCuisine: f.rcCuisine, recipeYield: f.rcServings,
          recipeIngredient: (f.rcIngredients as string[]).filter(Boolean),
          nutrition: f.rcServingSize || f.rcCalories || f.rcFat ? clean({ '@type': 'NutritionInformation', servingSize: f.rcServingSize, calories: f.rcCalories ? `${f.rcCalories} calories` : undefined, fatContent: f.rcFat ? `${f.rcFat} g` : undefined }) : undefined,
          recipeInstructions: oneOrMany((f.rcSteps as string[]).filter(Boolean).map((s) => ({ '@type': 'HowToStep', text: s }))),
          aggregateRating: rating, review: oneOrMany(reviews),
        });
      }
      case 'VideoObject': {
        const thumbs = (f.vdThumbs as string[]).filter(Boolean);
        const dur = (Number(f.vdMin) || 0) * 60 + (Number(f.vdSec) || 0);
        return clean({
          ...base, name: f.vdName, description: f.vdDesc, uploadDate: f.vdDate,
          duration: dur ? `PT${Math.floor(dur / 60)}M${dur % 60}S` : undefined,
          thumbnailUrl: thumbs.length ? thumbs : undefined,
          contentUrl: f.vdContent, embedUrl: f.vdEmbed,
          potentialAction: f.vdSeek ? { '@type': 'SeekToAction', target: f.vdSeek } : undefined,
        });
      }
      case 'WebSite': {
        const target = f.wsSearchUrl ? `${f.wsSearchUrl.replace(/\/$/, '')}${f.wsSuffix || '?q='}{search_term_string}` : '';
        return clean({
          ...base, name: f.wsName, url: f.wsUrl,
          potentialAction: target ? { '@type': 'SearchAction', target, 'query-input': 'required name=search_term_string' } : undefined,
        });
      }
    }
  };
  const jsonText = JSON.stringify(buildSchema(), null, 2);
  const jsonLdText = `<script type="application/ld+json">\n${jsonText}\n</script>`;
  const testUrl = `https://search.google.com/test/rich-results?code=${encodeURIComponent(jsonLdText)}`;

  // ---------- per-type forms ----------
  const form = (() => {
    switch (type) {
      case 'Article': return (
        <div className="space-y-3">
          <L label="Article type"><Sel k="artType" options={['Article', 'NewsArticle', 'BlogPosting']} /></L>
          <L label="URL"><T k="artUrl" ph="https://example.com/article" /></L>
          <L label={`Headline`} hint={`${f.artHeadline.length} / 110`}><input value={f.artHeadline} maxLength={110} onChange={(e) => set('artHeadline', e.currentTarget.value)} placeholder="Headline" className="input-field" /></L>
          <ImgRows k="artImages" label="Image URLs" />
          <L label="Short description"><TA k="artDesc" ph="Short description" /></L>
          <div className="grid gap-2 sm:grid-cols-2">
            <L label="Author type"><Sel k="artAuthorType" options={['Person', 'Organization']} /></L>
            <L label="Author"><T k="artAuthor" ph="Author name" /></L>
            <L label="Author URL"><T k="artAuthorUrl" ph="https://example.com/author" /></L>
            <L label="Publisher"><T k="artPublisher" ph="Publisher name" /></L>
            <L label="Publisher logo URL"><T k="artLogo" ph="https://example.com/logo.png" /></L>
            <L label="Date published"><T k="artDatePub" type="date" /></L>
            <L label="Date modified"><T k="artDateMod" type="date" /></L>
          </div>
        </div>
      );
      case 'BreadcrumbList': return (
        <div className="space-y-2">
          {(f.bc as any[]).map((r: any, i: number) => (
            <div key={i} className="grid gap-2 sm:grid-cols-2">
              <input value={r.name} onChange={(e) => set('bc', (f.bc as any[]).map((x: any, j: number) => j === i ? { ...x, name: e.currentTarget.value } : x))} placeholder={`Page #${i + 1} name`} className="input-field" />
              <div className="flex gap-2">
                <input value={r.url} onChange={(e) => set('bc', (f.bc as any[]).map((x: any, j: number) => j === i ? { ...x, url: e.currentTarget.value } : x))} placeholder={`URL #${i + 1}`} className="input-field" />
                <button type="button" disabled={i < 2} className="shrink-0 rounded-full border px-2 text-red-600 disabled:opacity-30" onClick={() => set('bc', (f.bc as any[]).filter((_: any, j: number) => j !== i))} aria-label="Remove page">×</button>
              </div>
            </div>
          ))}
          <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set('bc', [...(f.bc as any[]), { name: '', url: '' }])}>+ ADD URL</button>
        </div>
      );
      case 'Event': return (
        <div className="space-y-3">
          <L label="Name"><T k="evName" ph="Event name" /></L>
          <L label="Description"><TA k="evDesc" ph="Event description" /></L>
          <L label="Image URL"><T k="evImg" ph="https://example.com/event.jpg" /></L>
          <div className="grid gap-2 sm:grid-cols-2">
            <L label="Start date"><T k="evStartDate" type="date" /></L>
            <L label="Start time" hint="e.g. 08:00"><T k="evStartTime" type="time" /></L>
            <L label="End date"><T k="evEndDate" type="date" disabled={!f.evStartDate} /></L>
            <L label="End time" hint="e.g. 17:30"><T k="evEndTime" type="time" disabled={!f.evStartDate} /></L>
            <L label="Event status"><Sel k="evStatus" options={[...EVENT_STATUSES, 'None']} /></L>
            <L label="Attendance mode"><Sel k="evAttend" options={['', ...ATTENDANCE_MODES]} /></L>
            <L label="Performer type"><Sel k="evPerfType" options={['', ...PERFORMER_TYPES]} /></L>
            <L label="Performer's name"><T k="evPerfName" ph="Performer name" disabled={!f.evPerfType} /></L>
          </div>
          <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
            <span className="font-medium">Ticket types</span>
            <p className="text-neutral-500 dark:text-neutral-400">Add an offer for each ticket type (e.g. "General admission", "Reserved seating", "VIP Package").</p>
            {(f.evOffers as any[]).map((o: any, i: number) => (
              <div key={i} className="space-y-2 rounded-lg border border-neutral-200 dark:border-neutral-800 p-2.5">
                <div className="flex items-center justify-between"><span className="font-semibold">Ticket #{i + 1}</span>
                  <button type="button" className="rounded-full border px-2 text-red-600" onClick={() => set('evOffers', (f.evOffers as any[]).filter((_: any, j: number) => j !== i))} aria-label="Remove ticket">×</button></div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input value={o.name} onChange={(e) => set('evOffers', (f.evOffers as any[]).map((x: any, j: number) => j === i ? { ...x, name: e.currentTarget.value } : x))} placeholder="Ticket name" className="input-field" />
                  <input type="number" value={o.price} onChange={(e) => set('evOffers', (f.evOffers as any[]).map((x: any, j: number) => j === i ? { ...x, price: e.currentTarget.value } : x))} placeholder="Price" className="input-field" />
                  <input type="date" value={o.validFrom} onChange={(e) => set('evOffers', (f.evOffers as any[]).map((x: any, j: number) => j === i ? { ...x, validFrom: e.currentTarget.value } : x))} placeholder="Available from" className="input-field" />
                  <input value={o.url} onChange={(e) => set('evOffers', (f.evOffers as any[]).map((x: any, j: number) => j === i ? { ...x, url: e.currentTarget.value } : x))} placeholder="Ticket URL" className="input-field" />
                  <select value={o.avail} onChange={(e) => set('evOffers', (f.evOffers as any[]).map((x: any, j: number) => j === i ? { ...x, avail: e.currentTarget.value } : x))} className="input-field sm:col-span-2">
                    {['Not specified', 'InStock', 'SoldOut', 'PreOrder'].map((a) => <option key={a} value={a}>{a === 'InStock' ? 'In stock' : a === 'SoldOut' ? 'Sold out' : a === 'PreOrder' ? 'Pre-order' : a}</option>)}
                  </select>
                </div>
              </div>
            ))}
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set('evOffers', [...(f.evOffers as any[]), { name: '', price: '', validFrom: '', url: '', avail: '' }])}>+ ADD TICKET TYPE</button>
            <L label="Currency"><Cur k="evCurrency" /></L>
          </div>
        </div>
      );
      case 'FAQPage': return (
        <div className="space-y-2">
          {(f.faq as any[]).map((r: any, i: number) => (
            <div key={i} className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
              <div className="flex items-center justify-between"><span className="font-semibold">Question #{i + 1}</span>
                <button type="button" disabled={i === 0} className="rounded-full border px-2 text-red-600 disabled:opacity-30" onClick={() => set('faq', (f.faq as any[]).filter((_: any, j: number) => j !== i))} aria-label="Remove question">×</button></div>
              <input value={r.q} onChange={(e) => set('faq', (f.faq as any[]).map((x: any, j: number) => j === i ? { ...x, q: e.currentTarget.value } : x))} placeholder="Question" className="input-field" />
              <textarea rows={2} value={r.a} onChange={(e) => set('faq', (f.faq as any[]).map((x: any, j: number) => j === i ? { ...x, a: e.currentTarget.value } : x))} placeholder="Answer" className="input-field" />
            </div>
          ))}
          <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set('faq', [...(f.faq as any[]), { q: '', a: '' }])}>+ ADD QUESTION</button>
        </div>
      );
      case 'HowTo': return (
        <div className="space-y-3">
          <L label="Name"><T k="htName" ph="How to…" /></L>
          <L label="Description"><TA k="htDesc" ph="What this guide covers" /></L>
          <div className="grid gap-2 sm:grid-cols-2">
            <L label="Total time (minutes)"><T k="htTime" type="number" ph="e.g. 30" /></L>
            <L label="Estimated cost"><T k="htCost" type="number" ph="e.g. 25" /></L>
            <L label="Currency"><Cur k="htCurrency" /></L>
            <L label="Image URL"><T k="htImg" ph="https://example.com/howto.jpg" /></L>
          </div>
          <div className="space-y-2">
            <span className="font-medium">Supplies</span>
            {(f.htSupplies as string[]).map((v: string, i: number) => (
              <div key={i} className="flex gap-2">
                <input value={v} onChange={(e) => set('htSupplies', (f.htSupplies as string[]).map((x: string, j: number) => j === i ? e.currentTarget.value : x))} placeholder={`Supply #${i + 1}`} className="input-field" />
                <button type="button" className="shrink-0 rounded-full border px-2 text-red-600" onClick={() => set('htSupplies', (f.htSupplies as string[]).filter((_: string, j: number) => j !== i))} aria-label="Remove supply">×</button>
              </div>
            ))}
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set('htSupplies', [...(f.htSupplies as string[]), ''])}>+ ADD SUPPLY</button>
          </div>
          <div className="space-y-2">
            <span className="font-medium">Tools</span>
            {(f.htTools as string[]).map((v: string, i: number) => (
              <div key={i} className="flex gap-2">
                <input value={v} onChange={(e) => set('htTools', (f.htTools as string[]).map((x: string, j: number) => j === i ? e.currentTarget.value : x))} placeholder={`Tool #${i + 1}`} className="input-field" />
                <button type="button" className="shrink-0 rounded-full border px-2 text-red-600" onClick={() => set('htTools', (f.htTools as string[]).filter((_: string, j: number) => j !== i))} aria-label="Remove tool">×</button>
              </div>
            ))}
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set('htTools', [...(f.htTools as string[]), ''])}>+ ADD TOOL</button>
          </div>
          <div className="space-y-2">
            <span className="font-medium">Steps</span>
            {(f.htSteps as any[]).map((s: any, i: number) => (
              <div key={i} className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <div className="flex items-center justify-between"><span className="font-semibold">Step #{i + 1}</span>
                  <button type="button" disabled={i === 0} className="rounded-full border px-2 text-red-600 disabled:opacity-30" onClick={() => set('htSteps', (f.htSteps as any[]).filter((_: any, j: number) => j !== i))} aria-label="Remove step">×</button></div>
                <textarea rows={2} value={s.text} onChange={(e) => set('htSteps', (f.htSteps as any[]).map((x: any, j: number) => j === i ? { ...x, text: e.currentTarget.value } : x))} placeholder="Instructions" className="input-field" />
                <div className="grid gap-2 sm:grid-cols-3">
                  <input value={s.name} onChange={(e) => set('htSteps', (f.htSteps as any[]).map((x: any, j: number) => j === i ? { ...x, name: e.currentTarget.value } : x))} placeholder="Step name" className="input-field" />
                  <input value={s.img} onChange={(e) => set('htSteps', (f.htSteps as any[]).map((x: any, j: number) => j === i ? { ...x, img: e.currentTarget.value } : x))} placeholder="Image URL" className="input-field" />
                  <input value={s.url} onChange={(e) => set('htSteps', (f.htSteps as any[]).map((x: any, j: number) => j === i ? { ...x, url: e.currentTarget.value } : x))} placeholder="URL" className="input-field" />
                </div>
              </div>
            ))}
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set('htSteps', [...(f.htSteps as any[]), { text: '', img: '', name: '', url: '' }])}>+ ADD STEP</button>
          </div>
        </div>
      );

      case 'JobPosting': return (
        <div className="space-y-3">
          <L label="Job's title"><T k="jpTitle" ph="e.g. Senior Frontend Engineer" /></L>
          <L label="Identifier"><T k="jpId" ph="e.g. JOB-1234" /></L>
          <L label="Job's description (in HTML)"><TA k="jpDesc" rows={3} ph="Describe the role…" /></L>
          <div className="grid gap-2 sm:grid-cols-2">
            <L label="Company"><T k="jpCompany" ph="Company name" /></L>
            <L label="Company URL"><T k="jpCompanyUrl" ph="https://example.com" /></L>
            <L label="Company logo"><T k="jpLogo" ph="https://example.com/logo.png" /></L>
            <L label="Industry"><T k="jpIndustry" ph="e.g. Software" /></L>
            <L label="Employment type"><Sel k="jpEmpType" options={EMP_TYPES} /></L>
            <L label="Work hours" hint="e.g. 8am-5pm, shift"><T k="jpHours" ph="8am-5pm" /></L>
            <L label="Date posted"><T k="jpDatePosted" type="date" /></L>
            <L label="Expire date"><T k="jpExpire" type="date" /></L>
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.jpRemote} onChange={(e) => set('jpRemote', e.currentTarget.checked)} className="h-4 w-4" /> Remote job</label>
          <div className="grid gap-2 sm:grid-cols-2">
            <L label="Country"><Pick k="jpCountry" listId="jp-country" ph="Search a country…" options={COUNTRIES} /></L>
            <L label="State / Province / Region"><T k="jpState" ph="State" disabled={!f.jpCountry} /></L>
            <L label="Street"><T k="jpStreet" ph="Street address" /></L>
            <L label="City"><T k="jpCity" ph="City" /></L>
            <L label="Zip code"><T k="jpZip" ph="Zip code" /></L>
          </div>
          <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
            <span className="font-medium">Salary</span>
            <div className="grid gap-2 sm:grid-cols-2">
              <L label="Salary (or min. salary)"><T k="jpSalary" type="number" ph="e.g. 95000" /></L>
              <L label="Max. salary"><T k="jpSalaryMax" type="number" ph="e.g. 120000" disabled={!f.jpSalary} /></L>
              <L label="Currency"><Cur k="jpCurrency" /></L>
              <L label="Per"><Sel k="jpPer" options={['Hour', 'Week', 'Month', 'Year']} /></L>
            </div>
          </div>
          <L label="Responsibilities"><TA k="jpResp" rows={2} ph="Key responsibilities" /></L>
          <L label="Skills"><TA k="jpSkills" rows={2} ph="Required skills" /></L>
          <L label="Qualifications"><TA k="jpQual" rows={2} ph="Qualifications" /></L>
          <L label="Education requirements"><TA k="jpEdu" rows={2} ph="Education" /></L>
          <L label="Experience requirements"><TA k="jpExp" rows={2} ph="Experience" /></L>
        </div>
      );
      case 'LocalBusiness': return (
        <div className="space-y-3">
          <L label="Local business type"><Pick k="lbType" listId="lb-type" ph="Search a local business type…" options={LB_TYPES} /></L>
          {f.lbType === 'Store'
            ? <L label="More specific type"><Pick k="lbSub" listId="lb-sub" ph="Search a store type…" options={STORE_SUBTYPES} /></L>
            : <L label="More specific type" hint="(optional)"><T k="lbSub" ph="e.g. BikeStore" disabled={!f.lbType} /></L>}
          <L label="Name"><T k="lbName" ph="Business name" /></L>
          <L label="Image URL"><T k="lbImg" ph="https://example.com/shop.jpg" /></L>
          <div className="grid gap-2 sm:grid-cols-2">
            <L label="@id (URL)"><T k="lbId" ph="https://example.com/#business" /></L>
            <L label="URL"><T k="lbUrl" ph="https://example.com" /></L>
            <L label="Phone"><T k="lbPhone" ph="+1-555-0100" /></L>
            <L label="Price range" hint="e.g. $$"><T k="lbPriceRange" ph="$$" /></L>
            <L label="Street"><T k="lbStreet" ph="Street address" /></L>
            <L label="City"><T k="lbCity" ph="City" /></L>
            <L label="Zip code"><T k="lbZip" ph="Zip code" /></L>
            <L label="Country"><Pick k="lbCountry" listId="lb-country" ph="Search a country…" options={COUNTRIES} /></L>
            <L label="State / Province / Region"><T k="lbState" ph="State" disabled={!f.lbCountry} /></L>
            <L label="Latitude"><T k="lbLat" ph="e.g. 40.7128" /></L>
            <L label="Longitude"><T k="lbLng" ph="e.g. -74.0060" /></L>
          </div>
          <div className="space-y-2">
            <span className="font-medium">Opening hours</span>
            {(f.lbHours as any[]).map((h: any, i: number) => (
              <div key={i} className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <div className="flex items-center justify-between"><span className="font-semibold">Hours #{i + 1}</span>
                  <button type="button" className="rounded-full border px-2 text-red-600" onClick={() => set('lbHours', (f.lbHours as any[]).filter((_: any, j: number) => j !== i))} aria-label="Remove hours">×</button></div>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d) => {
                    const on = (h.days as string[]).includes(d);
                    return <button key={d} type="button" onClick={() => set('lbHours', (f.lbHours as any[]).map((x: any, j: number) => j === i ? { ...x, days: on ? x.days.filter((y: string) => y !== d) : [...x.days, d] } : x))} className={`rounded-full border px-2.5 py-1 font-medium ${on ? 'bg-blue-600 text-white border-blue-600' : 'border-neutral-300 dark:border-neutral-700'}`}>{d.slice(0, 3)}</button>;
                  })}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <L label="Opens at" hint="e.g. 08:00"><input type="time" value={h.opens} onChange={(e) => set('lbHours', (f.lbHours as any[]).map((x: any, j: number) => j === i ? { ...x, opens: e.currentTarget.value } : x))} className="input-field" /></L>
                  <L label="Closes at" hint="e.g. 21:00"><input type="time" value={h.closes} onChange={(e) => set('lbHours', (f.lbHours as any[]).map((x: any, j: number) => j === i ? { ...x, closes: e.currentTarget.value } : x))} className="input-field" /></L>
                </div>
              </div>
            ))}
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set('lbHours', [...(f.lbHours as any[]), { days: [], opens: '', closes: '' }])}>+ ADD OPENING HOURS</button>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.lb247} onChange={(e) => set('lb247', e.currentTarget.checked)} className="h-4 w-4" /> Open 24/7</label>
          </div>
          <Socials listK="lbSocials" urlsK="lbSocialUrls" />
          <div className="space-y-2">
            <span className="font-medium">Departments</span>
            {(f.lbDepts as any[]).map((d: any, i: number) => (
              <div key={i} className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <div className="flex items-center justify-between"><span className="font-semibold">Department #{i + 1}</span>
                  <button type="button" className="rounded-full border px-2 text-red-600" onClick={() => set('lbDepts', (f.lbDepts as any[]).filter((_: any, j: number) => j !== i))} aria-label="Remove department">×</button></div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <L label="Type"><input list={`lb-dept-type-${i}`} value={d.type} onChange={(e) => set('lbDepts', (f.lbDepts as any[]).map((x: any, j: number) => j === i ? { ...x, type: e.currentTarget.value } : x))} placeholder="LocalBusiness" className="input-field" /><datalist id={`lb-dept-type-${i}`}>{LB_TYPES.map((o) => <option key={o} value={o} />)}</datalist></L>
                  <L label="More specific type"><input value={d.sub} onChange={(e) => set('lbDepts', (f.lbDepts as any[]).map((x: any, j: number) => j === i ? { ...x, sub: e.currentTarget.value } : x))} placeholder="e.g. BikeStore" className="input-field" /></L>
                </div>
                <input value={d.name} onChange={(e) => set('lbDepts', (f.lbDepts as any[]).map((x: any, j: number) => j === i ? { ...x, name: e.currentTarget.value } : x))} placeholder="Department name" className="input-field" />
                <div className="grid gap-2 sm:grid-cols-2">
                  <input value={d.image} onChange={(e) => set('lbDepts', (f.lbDepts as any[]).map((x: any, j: number) => j === i ? { ...x, image: e.currentTarget.value } : x))} placeholder="Image URL" className="input-field" />
                  <input value={d.phone} onChange={(e) => set('lbDepts', (f.lbDepts as any[]).map((x: any, j: number) => j === i ? { ...x, phone: e.currentTarget.value } : x))} placeholder="Phone" className="input-field" />
                </div>
              </div>
            ))}
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set('lbDepts', [...(f.lbDepts as any[]), { type: 'LocalBusiness', sub: '', name: '', image: '', phone: '', hours: [] }])}>+ ADD DEPARTMENT</button>
          </div>
        </div>
      );
      case 'Organization': return (
        <div className="space-y-3">
          <L label="Organization type"><Pick k="orgType" listId="org-type" ph="Search an organization type…" options={ORG_TYPES} /></L>
          <L label="More specific type" hint="(optional)"><T k="orgSub" ph="e.g. SportsClub" disabled={!f.orgType} /></L>
          <div className="grid gap-2 sm:grid-cols-2">
            <L label="Name"><T k="orgName" ph="Organization name" /></L>
            <L label="Alternate name"><T k="orgAlt" ph="Alternate name" /></L>
            <L label="URL"><T k="orgUrl" ph="https://example.com" /></L>
            <L label="Logo URL"><T k="orgLogo" ph="https://example.com/logo.png" /></L>
          </div>
          <div className="space-y-2">
            <span className="font-medium">Contacts</span>
            {(f.orgContacts as any[]).map((c: any, i: number) => (
              <div key={i} className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <div className="flex items-center justify-between"><span className="font-semibold">Contact #{i + 1}</span>
                  <button type="button" className="rounded-full border px-2 text-red-600" onClick={() => set('orgContacts', (f.orgContacts as any[]).filter((_: any, j: number) => j !== i))} aria-label="Remove contact">×</button></div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <select value={c.type} onChange={(e) => set('orgContacts', (f.orgContacts as any[]).map((x: any, j: number) => j === i ? { ...x, type: e.currentTarget.value } : x))} className="input-field">
                    {CONTACT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <input value={c.phone} onChange={(e) => set('orgContacts', (f.orgContacts as any[]).map((x: any, j: number) => j === i ? { ...x, phone: e.currentTarget.value } : x))} placeholder="Phone" className="input-field" />
                  <input list={`org-area-${i}`} value={c.area} onChange={(e) => set('orgContacts', (f.orgContacts as any[]).map((x: any, j: number) => j === i ? { ...x, area: e.currentTarget.value } : x))} placeholder="Area(s) served (country)" className="input-field" />
                  <datalist id={`org-area-${i}`}>{COUNTRIES.map((o) => <option key={o} value={o} />)}</datalist>
                  <input value={c.lang} onChange={(e) => set('orgContacts', (f.orgContacts as any[]).map((x: any, j: number) => j === i ? { ...x, lang: e.currentTarget.value } : x))} placeholder="Language(s), e.g. en, hi" className="input-field" />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['Toll free', 'Hearing impaired support'].map((o) => {
                    const on = (c.opts as string[]).includes(o);
                    return <button key={o} type="button" onClick={() => set('orgContacts', (f.orgContacts as any[]).map((x: any, j: number) => j === i ? { ...x, opts: on ? x.opts.filter((y: string) => y !== o) : [...x.opts, o] } : x))} className={`rounded-full border px-2.5 py-1 font-medium ${on ? 'bg-blue-600 text-white border-blue-600' : 'border-neutral-300 dark:border-neutral-700'}`}>{o}</button>;
                  })}
                </div>
              </div>
            ))}
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set('orgContacts', [...(f.orgContacts as any[]), { type: 'Customer service', phone: '', area: '', lang: '', opts: [] }])}>+ ADD CONTACT</button>
          </div>
          <Socials listK="orgSocials" urlsK="orgSocialUrls" />
        </div>
      );
      case 'Person': return (
        <div className="space-y-3">
          <L label="Name"><T k="pName" ph="Person's name" /></L>
          <L label="URL"><T k="pUrl" ph="https://example.com/person" /></L>
          <L label="Picture URL"><T k="pImg" ph="https://example.com/photo.jpg" /></L>
          <L label="Job title"><T k="pJob" ph="e.g. Software Engineer" /></L>
          <L label="Company"><T k="pCompany" ph="Company name" /></L>
          <Socials listK="pSocials" urlsK="pSocialUrls" />
        </div>
      );

      case 'Product': return (
        <div className="space-y-3">
          <L label="Name"><T k="prName" ph="Product name" /></L>
          <L label="Image URL"><T k="prImg" ph="https://example.com/product.jpg" /></L>
          <L label="Brand"><T k="prBrand" ph="Brand name" /></L>
          <L label="Product's description"><TA k="prDesc" ph="Product description" /></L>
          <div className="space-y-2">
            <span className="font-medium">Identification properties</span>
            <div className="flex flex-wrap gap-1.5">
              {['sku', 'gtin8', 'gtin13', 'gtin14', 'mpn'].map((id) => {
                const on = (f.prIds as string[]).includes(id);
                return <button key={id} type="button" onClick={() => set('prIds', on ? (f.prIds as string[]).filter((x) => x !== id) : [...(f.prIds as string[]), id])} className={`rounded-full border px-2.5 py-1 font-mono font-medium ${on ? 'bg-blue-600 text-white border-blue-600' : 'border-neutral-300 dark:border-neutral-700'}`}>{id}</button>;
              })}
            </div>
            {(f.prIds as string[]).map((id) => (
              <input key={id} value={f[`pr${id[0].toUpperCase()}${id.slice(1)}`]} onChange={(e) => set(`pr${id[0].toUpperCase()}${id.slice(1)}`, e.currentTarget.value)} placeholder={`${id} value`} className="input-field font-mono" />
            ))}
          </div>
          <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
            <L label="Offer type"><Sel k="prOfferType" options={['', 'Offer', 'AggregateOffer', 'None']} /></L>
            {f.prOfferType && f.prOfferType !== 'None' && (
              <div className="grid gap-2 sm:grid-cols-2">
                <L label="Offer URL"><T k="prOfferUrl" ph="https://example.com/buy" /></L>
                <L label="Price currency"><Cur k="prCurrency" /></L>
                <L label="Price"><T k="prPrice" type="number" ph="e.g. 29.99" /></L>
                <L label="Price valid until"><T k="prValidUntil" type="date" /></L>
                <L label="Availability"><Sel k="prAvail" options={AVAILABILITIES} /></L>
                <L label="Item condition"><Sel k="prCond" options={['Not specified', ...CONDITIONS]} /></L>
              </div>
            )}
          </div>
          <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
            <span className="font-medium">Aggregate rating</span>
            <div className="grid gap-2 sm:grid-cols-2">
              <L label="Rating value"><T k="prRating" type="number" ph="e.g. 4.9" /></L>
              <L label="Number of ratings"><T k="prCount" type="number" ph="e.g. 128" /></L>
              <L label="Highest value allowed"><T k="prBest" type="number" ph="e.g. 5" /></L>
              <L label="Lowest value allowed"><T k="prWorst" type="number" ph="e.g. 1" /></L>
            </div>
          </div>
          <ReviewRows k="prReviews" />
        </div>
      );
      case 'Recipe': return (
        <div className="space-y-3">
          <L label="Name"><T k="rcName" ph="Recipe name" /></L>
          <L label="Recipe's description"><TA k="rcDesc" ph="Description" /></L>
          <L label="Keywords"><T k="rcKeywords" ph="e.g. quick, vegetarian" /></L>
          <ImgRows k="rcImages" label="Image URLs" />
          <div className="grid gap-2 sm:grid-cols-2">
            <L label="Video: Content URL"><T k="rcVideoUrl" ph="https://example.com/video.mp4" /></L>
            <L label="Video: Embed URL"><T k="rcVideoEmbed" ph="https://example.com/embed" /></L>
            <L label="Creator"><T k="rcCreator" ph="Creator name" /></L>
            <L label="Date published"><T k="rcDate" type="date" /></L>
            <L label="Preparation (min)"><T k="rcPrep" type="number" ph="e.g. 15" /></L>
            <L label="Cooking (min)"><T k="rcCook" type="number" ph="e.g. 30" /></L>
            <L label="Category"><Sel k="rcCategory" options={['', ...RECIPE_CATEGORIES, 'Not specified']} /></L>
            <L label="Cuisine"><T k="rcCuisine" ph="e.g. Italian" /></L>
            <L label="Servings"><T k="rcServings" ph="e.g. 4 servings" /></L>
          </div>
          <div className="space-y-2">
            <span className="font-medium">Ingredients</span>
            {(f.rcIngredients as string[]).map((v: string, i: number) => (
              <div key={i} className="flex gap-2">
                <input value={v} onChange={(e) => set('rcIngredients', (f.rcIngredients as string[]).map((x: string, j: number) => j === i ? e.currentTarget.value : x))} placeholder={`Ingredient #${i + 1}`} className="input-field" />
                <button type="button" className="shrink-0 rounded-full border px-2 text-red-600" onClick={() => set('rcIngredients', (f.rcIngredients as string[]).filter((_: string, j: number) => j !== i))} aria-label="Remove ingredient">×</button>
              </div>
            ))}
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set('rcIngredients', [...(f.rcIngredients as string[]), ''])}>+ ADD INGREDIENT</button>
          </div>
          <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
            <span className="font-medium">Nutrition</span>
            <div className="grid gap-2 sm:grid-cols-3">
              <L label="Serving size"><T k="rcServingSize" ph="e.g. 1 slice" /></L>
              <L label="Calories"><T k="rcCalories" type="number" ph="e.g. 250" /></L>
              <L label="Fat (grams)"><T k="rcFat" type="number" ph="e.g. 12" /></L>
            </div>
          </div>
          <div className="space-y-2">
            <span className="font-medium">Steps</span>
            {(f.rcSteps as string[]).map((v: string, i: number) => (
              <div key={i} className="flex gap-2">
                <input value={v} onChange={(e) => set('rcSteps', (f.rcSteps as string[]).map((x: string, j: number) => j === i ? e.currentTarget.value : x))} placeholder={`Step #${i + 1}`} className="input-field" />
                <button type="button" className="shrink-0 rounded-full border px-2 text-red-600" onClick={() => set('rcSteps', (f.rcSteps as string[]).filter((_: string, j: number) => j !== i))} aria-label="Remove step">×</button>
              </div>
            ))}
            <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => set('rcSteps', [...(f.rcSteps as string[]), ''])}>+ ADD STEP</button>
          </div>
          <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
            <span className="font-medium">Aggregate rating</span>
            <div className="grid gap-2 sm:grid-cols-2">
              <L label="Rating value"><T k="rcRating" type="number" ph="e.g. 4.8" /></L>
              <L label="Number of ratings"><T k="rcCount" type="number" ph="e.g. 64" /></L>
              <L label="Highest value allowed"><T k="rcBest" type="number" ph="e.g. 5" /></L>
              <L label="Lowest value allowed"><T k="rcWorst" type="number" ph="e.g. 1" /></L>
            </div>
          </div>
          <ReviewRows k="rcReviews" />
        </div>
      );
      case 'VideoObject': return (
        <div className="space-y-3">
          <L label="Name"><T k="vdName" ph="Video title" /></L>
          <L label="Video's description"><TA k="vdDesc" ph="Video description" /></L>
          <L label="Upload date"><T k="vdDate" type="date" /></L>
          <div className="grid gap-2 sm:grid-cols-2">
            <L label="Minutes"><T k="vdMin" type="number" ph="e.g. 4" /></L>
            <L label="Seconds"><T k="vdSec" type="number" ph="e.g. 30" /></L>
          </div>
          <ImgRows k="vdThumbs" label="Thumbnail URLs" />
          <L label="Content URL"><T k="vdContent" ph="https://example.com/video.mp4" /></L>
          <L label="Embed URL"><T k="vdEmbed" ph="https://example.com/embed" /></L>
          <L label="SeekToAction target URL"><T k="vdSeek" ph="https://example.com/video?t={seek_to_second_number}" /></L>
        </div>
      );
      case 'WebSite': {
        const target = f.wsSearchUrl ? `${f.wsSearchUrl.replace(/\/$/, '')}${f.wsSuffix || '?q='}{search_term_string}` : '';
        return (
          <div className="space-y-3">
            <L label="Website's name"><T k="wsName" ph="e.g. ZeroPDF" /></L>
            <L label="URL"><T k="wsUrl" ph="https://example.com" /></L>
            <L label="Internal site search URL" hint="e.g. https://example.com/search?q="><T k="wsSearchUrl" ph="https://example.com/search?q=" /></L>
            <L label="Optional: string in the search URL after the query" hint="e.g. &lang=en"><T k="wsSuffix" ph="Optional suffix" /></L>
            <L label="Search target (computed)"><input value={target} readOnly disabled placeholder="Fill in the search URL above" className="input-field font-mono" /></L>
          </div>
        );
      }
    }
  })();

  const refs = REFS[type];
  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap gap-1.5">
        {TYPES.map((t) => (
          <button key={t} type="button" onClick={() => set('type', t)} className={`rounded-full border px-3 py-1 font-medium transition ${type === t ? 'bg-blue-600 text-white border-blue-600' : 'border-neutral-200 dark:border-neutral-800 hover:border-blue-500'}`}>
            {t}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">{type} — form</span>
            <button type="button" className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold text-red-600 hover:border-red-500" onClick={() => { if (window.confirm('Clear all entries?')) setF(freshDefaults()); }}>Reset</button>
          </div>
          {form}
          <div className="border-t border-neutral-200 dark:border-neutral-800 pt-3 text-neutral-500 dark:text-neutral-400">
            <span className="font-semibold text-neutral-700 dark:text-neutral-200">References:</span>{' '}
            <a href={refs.schema} target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Schema.org {type}</a>
            {' · '}
            <a href={refs.google} target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">{refs.googleLabel}</a>
          </div>
        </div>
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Live JSON-LD — {type}</span>
            <div className="flex flex-wrap gap-1.5">
              <a href={testUrl} target="_blank" rel="noreferrer" className="btn-secondary !py-1 !px-2 !text-[11px]">Test in Rich Results</a>
              <a href="https://validator.schema.org/" target="_blank" rel="noreferrer" className="btn-secondary !py-1 !px-2 !text-[11px]">Schema validator</a>
            </div>
          </div>
          <pre className="max-h-[480px] overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#111116] p-4 font-mono text-[11px] leading-relaxed">{highlightJson(jsonText)}</pre>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={() => copyText(jsonLdText)}>{copied || 'Copy Script'}</button>
            <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([jsonText], { type: 'application/ld+json' }), `schema-${type.toLowerCase()}.json`)}>Download JSON</button>
          </div>
        </div>
      </div>
    </div>
  );
}
