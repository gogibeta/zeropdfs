import React, { useMemo, useState } from 'react';
import {
  Seg, SeedRow, ExportRow, SheetView, Recent, useRecent, makeRng, makePerson,
  cap, clean, SETTINGS, labelCls, inputCls, btnCls, btnOff,
  type Sheet, type Setting, type Rng,
} from './GtaRoleplayNameTools';
import { WORLDS, BIZ_TYPES, BIZ_ARCHETYPES, ORIGIN_LABELS, GANG_LOOKS, GANG_MOTTOS } from './rpNameData';

/**
 * GTA roleplay lore + business + scenario generators (batch 83):
 * business lore, city lore, family lore, gang lore, full business
 * sheet and RP scenario briefs. Inputs, outputs and sheet structure
 * follow the gtatools.net roleplay tools in the CLI download; data
 * banks and text are reimplemented natively in ZeroPDF's theme with
 * the same seeded RNG, copy/.txt/.md/JSON exports and Recent list as
 * batches 81-82. The source AI Pro modes are paid server features and
 * are not reproduced; the free generators are complete.
 */

export const RP3_SLUGS = [
  'gta-business-lore-generator',
  'gta-city-lore-generator',
  'gta-family-lore-generator',
  'gta-gang-lore-generator',
  'gta-business-generator',
  'gta-scenario-generator',
];

type Place = { name: string; area: string; type: string; spots: string[] };
const placesOf = (s: Setting): Place[] => WORLDS[s].places as unknown as Place[];
const money = (n: number) => `$${n.toLocaleString('en-US')}`;

/* ---------------- shared business core ---------------- */

interface BizArchetype {
  label: string; cat: string; names: string[]; taglines: string[];
  where: string[]; owners?: string[]; only?: string;
}
const ARCH = BIZ_ARCHETYPES as unknown as BizArchetype[];

function fillName(rng: Rng, tpl: string, owner: { first: string; last: string }, placeName: string): string {
  return tpl
    .replace(/\{pick:([^}]+)\}/g, (_m, opts: string) => rng.pick(opts.split('|')))
    .replace(/\{ownerFirst\}/g, owner.first)
    .replace(/\{ownerLast\}/g, owner.last)
    .replace(/\{first\}/g, owner.first)
    .replace(/\{last\}/g, owner.last)
    .replace(/\{place\}/g, placeName.replace(/^the /, ''));
}

const BIZ_HOURS: Record<string, string[]> = {
  bar: ['4 PM – 2 AM daily', '5 PM – 3 AM, closed Mondays', 'Noon – 2 AM daily'],
  food: ['6 AM – 10 PM daily', '7 AM – 3 PM, then 5 – 11 PM', 'Open 24 hours'],
  auto: ['8 AM – 6 PM, Mon–Sat', '9 AM – 7 PM daily', '8 AM – 5 PM weekdays, tow 24/7'],
  retail: ['9 AM – 9 PM daily', 'Open 24 hours', '10 AM – 8 PM, closed Sundays'],
  services: ['9 AM – 7 PM, Tue–Sat', '8 AM – 8 PM daily', 'By appointment, walk-ins till 6 PM'],
  marine: ['6 AM – 6 PM daily', 'Dawn – dusk, weather permitting', '7 AM – 5 PM, charters by booking'],
};
const BIZ_PAY = ['Cash and card; the card machine is "broken" after 10 PM', 'Cash only, exact change appreciated', 'Card, cash and phone pay', 'Cash up front, tabs for regulars only', 'Card only — the owner got robbed once too often'];
const BIZ_AGENDAS = [
  'The back room washes cash for a local crew; the front just has to look busy.',
  'Deliveries arrive twice a week with one crate that never goes on the shelf.',
  'The owner holds debts for half the block and collects in favours, not cash.',
  'A fixer rents the office upstairs and meets clients after closing.',
  'Staff quietly sell what the price list does not mention, to faces they know.',
  'The books show a loss every month, yet the owner just bought a boat.',
  'It is a listening post: a detective drinks free and hears everything.',
  'Nothing illegal — which on this block is the most suspicious thing of all.',
];
const BIZ_SCANDALS = [
  'A health inspector found the back room and had to be paid to forget it.',
  'The previous owner vanished owing three months of protection money.',
  'A viral video showed a fight at the counter; business doubled.',
  'Someone was arrested in the parking lot and the cameras "were off".',
  'A rival opened across the street and both places keep getting vandalised.',
  'The owner was caught watering down the stock — again.',
  'A regular won big, celebrated here, and was robbed walking to his car.',
  'The lease is in a dead man\'s name and the city just noticed.',
];
const BIZ_HOOKS = [
  'The owner needs a driver for one quiet delivery, no questions.',
  'A regular has stopped showing up and owes money all over the block.',
  'Someone is buying up leases on the street, one threat at a time.',
  'A new hire is asking questions a new hire should not ask.',
  'The back-room arrangement is up for renegotiation — violently.',
  'A journalist is writing about the street and wants the real story.',
  'Stock keeps going missing and the owner wants it handled quietly.',
  'A rival crew offered to "protect" the place. The answer is due Friday.',
];
const PRICE_LISTS: Record<string, Array<[string, number, number]>> = {
  bar: [['House lager', 4, 7], ['Well cocktail', 8, 14], ['Top-shelf pour', 15, 28], ['Bottle service', 120, 350], ['Cover charge', 0, 20], ['Bar snacks', 5, 12]],
  food: [['Coffee', 2, 5], ['Signature plate', 11, 19], ['Sandwich', 8, 14], ['Side dish', 4, 8], ['Dessert', 5, 9], ['Catering tray', 45, 90]],
  auto: [['Oil change', 45, 80], ['Brake pads', 140, 260], ['Full respray', 900, 2400], ['Tow across town', 75, 150], ['Diagnostics', 60, 120], ['Rims, set of four', 600, 1800]],
  retail: [['Phone case', 10, 25], ['Energy drink', 3, 6], ['Lottery ticket', 1, 5], ['Gift wrap', 3, 8], ['Store credit minimum', 20, 50], ['Special order fee', 15, 40]],
  services: [['Basic service', 25, 45], ['Premium package', 60, 120], ['Rush job', 40, 90], ['Monthly plan', 80, 160], ['Call-out fee', 35, 75], ['Gift card', 25, 100]],
  marine: [['Half-day charter', 350, 700], ['Full-day charter', 700, 1400], ['Bait bucket', 12, 25], ['Rod rental', 20, 45], ['Slip rental, monthly', 300, 800], ['Fuel, per gallon', 4, 7]],
};
const STAFF_ROLES: Record<string, string[]> = {
  bar: ['Bartender', 'Door security', 'Barback', 'DJ', 'Cleaner'],
  food: ['Cook', 'Server', 'Cashier', 'Dishwasher', 'Delivery driver'],
  auto: ['Lead mechanic', 'Mechanic', 'Tow driver', 'Front desk', 'Detailer'],
  retail: ['Cashier', 'Stock clerk', 'Night clerk', 'Manager'],
  services: ['Senior stylist', 'Technician', 'Receptionist', 'Apprentice'],
  marine: ['Captain', 'Deckhand', 'Dock hand', 'Booking clerk'],
};

interface BizCore {
  name: string; arch: BizArchetype; catLabel: string; owner: string;
  place: Place; opened: number; hours: string; pay: string; tagline: string;
}
function genBizCore(seed: string, setting: Setting, typeId: string, nameInput: string, salt: string): { core: BizCore; rng: Rng } {
  const rng = makeRng(`${seed}:${salt}`);
  const pool = ARCH.filter((a) => (!a.only || a.only === setting) && (typeId === 'any' || a.cat === typeId));
  const arch = rng.pick(pool.length ? pool : ARCH);
  const ownerPerson = makePerson(rng, arch.owners?.length ? { origins: arch.owners } : {});
  const typed = placesOf(setting).filter((p) => arch.where.includes(p.type));
  const place = rng.pick(typed.length ? typed : placesOf(setting));
  const name = clean(nameInput) || fillName(rng, rng.pick(arch.names), ownerPerson, place.name);
  const core: BizCore = {
    name, arch, owner: ownerPerson.full, place,
    catLabel: BIZ_TYPES.find((t) => t.id === arch.cat)?.label ?? arch.cat,
    opened: rng.int(1968, 2023),
    hours: rng.pick(BIZ_HOURS[arch.cat] ?? BIZ_HOURS.retail),
    pay: rng.pick(BIZ_PAY),
    tagline: rng.pick(arch.taglines),
  };
  return { core, rng };
}
const priceItems = (rng: Rng, cat: string) =>
  (PRICE_LISTS[cat] ?? PRICE_LISTS.retail).map(([item, lo, hi]) => ({ name: item, tag: money(rng.int(lo, hi)) }));
const staffRows = (rng: Rng, cat: string, withWages: boolean) =>
  rng.pickN(STAFF_ROLES[cat] ?? STAFF_ROLES.retail, Math.min(4, (STAFF_ROLES[cat] ?? []).length))
    .map((role) => {
      const p = makePerson(rng);
      return withWages
        ? { name: `${p.full} — ${role}`, tag: `${money(rng.int(16, 38) * 40)}/wk` }
        : { name: `${p.full} — ${role}`, note: rng.pick(['With the place since day one', 'Hired last month, still proving it', 'Knows every regular by name', 'Quiet, reliable, sees everything', 'The owner\'s cousin, for better or worse']) };
    });

/* ---------------- business lore ---------------- */

function genBizLore(seed: string, setting: Setting, typeId: string, nameInput: string): Sheet {
  const { core, rng } = genBizCore(seed, setting, typeId, nameInput, 'bizlore');
  const agenda = rng.pick(BIZ_AGENDAS);
  const scandal = rng.pick(BIZ_SCANDALS);
  const regulars = Array.from({ length: 4 }, () => {
    const p = makePerson(rng);
    return { name: p.full, note: rng.pick(['Same seat, same order, every day', 'Pays in cash and tips like it hurts', 'Was here before the current owner', 'Only comes in when it rains', 'Knows the owner from the old neighbourhood', 'Never stays past one drink — watching someone']) };
  });
  const story = `${core.name} opened in ${core.place.name} in ${core.opened} and has outlived every rival on the street. ${core.owner} runs it now, and the regulars will tell you the place has not changed in years — which is exactly how ${core.owner.split(' ')[0]} wants it to look.`;
  return {
    title: core.name,
    kicker: `${cap(core.arch.label)} · ${core.place.name}, ${WORLDS[setting].city}`,
    lead: core.tagline,
    tags: [core.catLabel, `Since ${core.opened}`, core.place.name],
    blocks: [
      { type: 'fields', title: 'On the door', rows: [
        { label: 'Owner', value: core.owner }, { label: 'Opened', value: String(core.opened) },
        { label: 'Hours', value: core.hours }, { label: 'Payment', value: core.pay },
        { label: 'Neighbourhood', value: `${core.place.name} (${core.place.area})` },
      ] },
      { type: 'text', title: 'The story', text: story },
      { type: 'text', title: 'The real agenda', text: agenda },
      { type: 'options', title: 'The regulars', items: regulars },
      { type: 'options', title: 'Staff', items: staffRows(rng, core.arch.cat, false) },
      { type: 'options', title: 'Price list', items: priceItems(rng, core.arch.cat) },
      { type: 'text', title: 'The scandal', text: scandal },
      { type: 'bullets', title: 'Story hooks', items: rng.pickN(BIZ_HOOKS, 3) },
    ],
    short: core.name,
    data: { name: core.name, type: core.arch.label, category: core.catLabel, owner: core.owner, opened: core.opened, hours: core.hours, payment: core.pay, neighbourhood: core.place.name, agenda, scandal },
  };
}

function BizLoreTool() {
  const [seed, setSeed] = useState('bizlore1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [type, setType] = useState('any');
  const [name, setName] = useState('');
  const sheet = useMemo(() => genBizLore(seed, setting, type, name), [seed, setting, type, name]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Business type" value={type} onChange={setType}
          options={[['any', 'Any'], ...BIZ_TYPES.map((t) => [t.id, t.label] as [string, string])]} />
      </div>
      <label className="block max-w-sm">
        <span className={labelCls}>Business name (optional)</span>
        <input className={inputCls} value={name} placeholder="Leave blank and one is generated"
          aria-label="Business name" onChange={(e) => setName(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="business-lore" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- full business ---------------- */

function genBizFull(seed: string, setting: Setting, typeId: string, nameInput: string): Sheet {
  const { core, rng } = genBizCore(seed, setting, typeId, nameInput, 'bizfull');
  const staff = staffRows(rng, core.arch.cat, true);
  const payroll = staff.reduce((sum, s) => sum + Number((s.tag ?? '').replace(/[^0-9]/g, '')), 0);
  const revenue = rng.int(60, 240) * 100;
  const rent = rng.int(12, 45) * 100;
  const stock = Math.round(revenue * rng.int(22, 38) / 100 / 10) * 10;
  const insurance = rng.int(3, 12) * 50;
  const profit = revenue - payroll - rent - stock - insurance;
  const offBooks = rng.int(0, 30) * 100;
  const scandal = rng.pick(BIZ_SCANDALS);
  const phone = `(${rng.int(200, 989)}) 555-${String(rng.int(1000, 9999))}`;
  const address = `${rng.int(12, 9899)} ${rng.pick(['Ocean', 'Palm', 'Bayshore', 'Vinewood', 'Del Perro', 'Causeway', 'Harbor', 'Sunset'])} ${rng.pick(['Ave', 'Blvd', 'St', 'Dr'])}, ${core.place.name}`;
  const fin = [
    { label: 'Revenue (week)', value: money(revenue) },
    { label: 'Payroll', value: `−${money(payroll)}` },
    { label: 'Rent & utilities', value: `−${money(rent)}` },
    { label: 'Stock', value: `−${money(stock)}` },
    { label: 'Insurance & licences', value: `−${money(insurance)}` },
    { label: 'Profit on paper', value: profit < 0 ? `−${money(-profit)}` : money(profit) },
    { label: 'Off the books', value: offBooks ? `~${money(offBooks)}/wk, cash` : 'None. Allegedly.' },
  ];
  return {
    title: core.name,
    kicker: `Full business sheet · ${cap(core.arch.label)} · ${core.place.name}`,
    lead: core.tagline,
    tags: [core.catLabel, `Since ${core.opened}`, profit >= 0 ? 'In the black' : 'Losing money'],
    blocks: [
      { type: 'fields', title: 'The business', rows: [
        { label: 'Owner', value: core.owner }, { label: 'Address', value: address },
        { label: 'Phone', value: phone }, { label: 'Hours', value: core.hours },
        { label: 'Payment', value: core.pay }, { label: 'Opened', value: String(core.opened) },
      ] },
      { type: 'options', title: 'Staff & wages', items: staff },
      { type: 'fields', title: 'A week of finances', rows: fin },
      { type: 'text', title: 'On paper', text: `${core.name} is registered to ${core.owner} as a ${core.arch.label} in ${core.place.name}. ${profit >= 0 ? 'The week ends in the black, which keeps the bank and the landlord calm.' : 'The week ends in the red, so something off the books is keeping the lights on.'} ${offBooks ? 'Roughly ' + money(offBooks) + ' a week never touches the register.' : 'Every dollar is accounted for — on paper, at least.'}` },
      { type: 'options', title: 'Price list', items: priceItems(rng, core.arch.cat) },
      { type: 'text', title: 'The scandal', text: scandal },
    ],
    short: core.name,
    data: { name: core.name, type: core.arch.label, owner: core.owner, address, phone, hours: core.hours, finances: { revenue, payroll, rent, stock, insurance, profit, offBooks }, scandal },
  };
}

function BizFullTool() {
  const [seed, setSeed] = useState('bizfull1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [type, setType] = useState('any');
  const [name, setName] = useState('');
  const sheet = useMemo(() => genBizFull(seed, setting, type, name), [seed, setting, type, name]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Business type" value={type} onChange={setType}
          options={[['any', 'Any'], ...BIZ_TYPES.map((t) => [t.id, t.label] as [string, string])]} />
      </div>
      <label className="block max-w-sm">
        <span className={labelCls}>Business name (optional)</span>
        <input className={inputCls} value={name} placeholder="Leave blank and one is generated"
          aria-label="Business name" onChange={(e) => setName(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="business" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- city lore ---------------- */

const PLACE_TYPE_LABELS: Record<string, string> = {
  beach: 'Beachfront', downtown: 'Downtown', neighborhood: 'Neighbourhood', port: 'Port',
  island: 'Island', keys: 'Keys', swamp: 'Swamp', smalltown: 'Small town', wilderness: 'Wilderness',
  hills: 'Hills', industrial: 'Industrial', desert: 'Desert',
};
const CITY_HISTORY = [
  'Built for the tourists, kept by the people who clean up after them.',
  'Was farmland until the highway came through and the money followed.',
  'Grew up around the docks; every family here has salt in its story.',
  'The developers promised a renaissance twice. The locals are still waiting.',
  'Old money on one side of the road, everybody else on the other.',
  'A storm wiped it flat a generation ago and it rebuilt meaner.',
  'Started as a smugglers\' landing and never entirely stopped.',
  'The factories left, the pawn shops stayed, the people adapted.',
];
const CITY_INCIDENTS = [
  'A shootout at the gas station last month; nobody will say who started it.',
  'A body was found by the water and the police called it an accident fast.',
  'The power went out for a night and three shops were emptied by morning.',
  'A street race ended in a storefront. The video is everywhere.',
  'Someone torched a rival\'s car on the main strip, in daylight.',
  'A missing teenager turned up two towns away with a story nobody believes.',
  'The mayor\'s nephew was arrested here and released within the hour.',
  'A sinkhole opened on the main road and swallowed a patrol car.',
];
const CITY_REPS = [
  'Safe by day, negotiable by night.', 'Tourists love it; locals lock up early.',
  'Quiet, unless you owe somebody money.', 'The police drive through, they do not stop.',
  'Everybody knows everybody, and everybody\'s business.', 'Rich on the hill, rough at the bottom.',
  'A good place to disappear, a bad place to be found.', 'On the way up, if the developers are to be believed.',
];
const CITY_HOOKS = [
  'A fixer is hiring drivers who do not ask what is in the trunk.',
  'Two crews both claim the corner by the market; a mediator could get rich or dead.',
  'A developer is buying buildings through shell companies — someone wants proof.',
  'The local gang\'s leader is in hospital and the succession is open.',
  'A witness to last month\'s incident is hiding somewhere on the block.',
  'An old stash from the smuggling days is buried under a building about to be demolished.',
  'The precinct\'s new captain wants a win, and this neighbourhood is the target.',
  'A beloved local business is about to be evicted; the street is organising.',
];

function genCityLore(seed: string, setting: Setting, typeId: string, nameInput: string): Sheet {
  const rng = makeRng(`${seed}:citylore`);
  const typed = placesOf(setting).filter((p) => typeId === 'any' || p.type === typeId);
  const place = rng.pick(typed.length ? typed : placesOf(setting));
  const name = clean(nameInput) || place.name;
  const gang = rng.pick(['the local set', 'a biker chapter', 'the harbour crew', 'a family outfit', 'nobody — and that is the problem', 'the old guard from the docks']);
  const fixer = makePerson(rng);
  const cop = makePerson(rng);
  const history = rng.pick(CITY_HISTORY);
  const incident = rng.pick(CITY_INCIDENTS);
  const rep = rng.pick(CITY_REPS);
  return {
    title: name,
    kicker: `${PLACE_TYPE_LABELS[place.type] ?? cap(place.type)} · ${place.area}, ${WORLDS[setting].city}`,
    lead: rep,
    tags: [PLACE_TYPE_LABELS[place.type] ?? cap(place.type), WORLDS[setting].label],
    blocks: [
      { type: 'text', title: 'History', text: `${name}: ${history.charAt(0).toLowerCase()}${history.slice(1)}` },
      { type: 'bullets', title: 'Notable spots', items: place.spots.map((s) => cap(s)) },
      { type: 'text', title: 'Recent incident', text: incident },
      { type: 'fields', title: 'Who runs it', rows: [
        { label: 'On the street', value: cap(gang) },
        { label: 'The fixer', value: `${fixer.full} — jobs, introductions, silence` },
        { label: 'The law', value: `${cop.full} — the officer everybody knows by name` },
        { label: 'Reputation', value: rep },
      ] },
      { type: 'bullets', title: 'Story hooks', items: rng.pickN(CITY_HOOKS, 3) },
    ],
    short: name,
    data: { name, type: place.type, area: place.area, history, spots: place.spots, incident, reputation: rep, fixer: fixer.full, officer: cop.full },
  };
}

function CityLoreTool() {
  const [seed, setSeed] = useState('citylore1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [type, setType] = useState('any');
  const [name, setName] = useState('');
  const types = useMemo(() => [...new Set(placesOf(setting).map((p) => p.type))], [setting]);
  const sheet = useMemo(() => genCityLore(seed, setting, type, name), [seed, setting, type, name]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => { setSetting(v as Setting); setType('any'); }} options={SETTINGS} />
        <Seg label="Place type" value={type} onChange={setType}
          options={[['any', 'Any'], ...types.map((t) => [t, PLACE_TYPE_LABELS[t] ?? cap(t)] as [string, string])]} />
      </div>
      <label className="block max-w-sm">
        <span className={labelCls}>Neighbourhood (optional)</span>
        <input className={inputCls} value={name} placeholder="Leave blank for a random one"
          aria-label="Neighbourhood" onChange={(e) => setName(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="city-lore" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- family lore ---------------- */

const FAMILY_LEGACIES = [
  'Ran the docks for thirty years and still gets a cut of everything that floats.',
  'Built half the strip, lost it twice, bought it back both times.',
  'Every wedding, funeral and bail bond on the block goes through them.',
  'Came with nothing, now the surname opens doors and closes mouths.',
  'Doctors, lawyers and one very successful criminal — the family does not discuss which pays best.',
  'The name is on a church, a gym and two arrest warrants.',
  'Smuggled through three decades and three different coast guards.',
  'Owns the land under businesses that think they own themselves.',
];
const FAMILY_FEUDS = [
  'A rival family took a warehouse in 2009; neither side has forgotten the address.',
  'Two brothers split the business and have not spoken in eleven years.',
  'A marriage was arranged, then called off, then avenged.',
  'The feud with the family across the river started over a boat and is now about honour.',
  'A cousin testified once. The family still sets him a place at Christmas — empty.',
  'Land, a will, and a signature nobody will admit to forging.',
];
const FAMILY_SECRETS = [
  'The patriarch\'s first fortune came from a partner who disappeared at sea.',
  'Half the family tree is adopted, bought or quietly rewritten.',
  'There is a second family two towns away, with the same surname.',
  'The matriarch keeps a ledger of every favour owed since 1987.',
  'The youngest is not who the birth certificate says.',
  'A locked room in the family house has not been opened since the funeral.',
];
const FAMILY_HOOKS = [
  'The old head is dying and the succession has three claimants.',
  'A family member wants out — and knows where the money is buried.',
  'The feud is heating up and both sides are hiring.',
  'A long-lost relative has returned with a claim and a lawyer.',
  'The family business needs a clean face for a very dirty expansion.',
  'Someone is blackmailing the matriarch with the old ledger.',
];

function genFamilyLore(seed: string, setting: Setting, originId: string, surnameInput: string): Sheet {
  const rng = makeRng(`${seed}:famlore`);
  const founder = makePerson(rng, { gender: 'male', origin: originId });
  const surname = clean(surnameInput) || founder.last;
  const originLabel = ORIGIN_LABELS[founder.origin];
  const base = rng.pick(placesOf(setting)).name;
  const person = (gender: string) => makePerson(rng, { gender, origin: founder.origin }).first;
  const gen1 = `${founder.first} ${surname} (founder, ${rng.int(1938, 1962)}–${rng.chance(0.5) ? rng.int(2010, 2024) : 'present'})`;
  const kids = Array.from({ length: rng.int(2, 4) }, () => person(rng.chance(0.5) ? 'male' : 'female'));
  const grandkids = Array.from({ length: rng.int(3, 5) }, () => person(rng.chance(0.5) ? 'male' : 'female'));
  const blackSheep = rng.pick([...kids, ...grandkids]);
  const legacy = rng.pick(FAMILY_LEGACIES);
  const feud = rng.pick(FAMILY_FEUDS);
  const secret = rng.pick(FAMILY_SECRETS);
  return {
    title: `The ${surname} Family`,
    kicker: `${originLabel} · based in ${base}, ${WORLDS[setting].city}`,
    lead: legacy,
    tags: [originLabel, base, `${1 + kids.length + grandkids.length} named members`],
    blocks: [
      { type: 'bullets', title: 'Family tree', items: [
        gen1,
        ...kids.map((k) => `  └ ${k} ${surname} (second generation)`),
        ...grandkids.map((g) => `      └ ${g} ${surname} (third generation)`),
      ] },
      { type: 'text', title: 'The legacy', text: legacy },
      { type: 'text', title: 'The black sheep', text: `${blackSheep} ${surname} is the one the family mentions last, if at all — ${rng.pick(['in and out of county jail since seventeen', 'ran off with a rival\'s daughter and came back alone', 'talks to reporters', 'owes money to people the family cannot pay off', 'wants nothing to do with the name, which makes the name want him more'])}.` },
      { type: 'text', title: 'The feud', text: feud },
      { type: 'text', title: 'The secret', text: secret },
      { type: 'bullets', title: 'Story hooks', items: rng.pickN(FAMILY_HOOKS, 3) },
    ],
    short: `The ${surname} Family`,
    data: { surname, background: originLabel, base, founder: founder.full, secondGeneration: kids, thirdGeneration: grandkids, blackSheep, legacy, feud, secret },
  };
}

function FamilyLoreTool() {
  const [seed, setSeed] = useState('famlore1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [origin, setOrigin] = useState('any');
  const [surname, setSurname] = useState('');
  const sheet = useMemo(() => genFamilyLore(seed, setting, origin, surname), [seed, setting, origin, surname]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Background" value={origin} onChange={setOrigin}
          options={[['any', 'Any'], ...Object.entries(ORIGIN_LABELS).map(([id, label]) => [id, label] as [string, string])]} />
      </div>
      <label className="block max-w-sm">
        <span className={labelCls}>Surname (optional)</span>
        <input className={inputCls} value={surname} placeholder="Leave blank and one is generated"
          aria-label="Surname" onChange={(e) => setSurname(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="family-lore" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- gang lore ---------------- */

const GANG_LORE_TYPES: Record<string, { label: string; lookKey: string; mottoKey: string; names: string[]; income: string[] }> = {
  street: { label: 'Street gang', lookKey: 'street', mottoKey: 'street',
    names: ['the {place} Kings', 'the {place} Set', '{place} Block Boys', 'the {place} Vipers'],
    income: ['Corner sales, taxed by the block', 'Protection from every shop on the strip', 'Stolen cars, stripped within the hour', 'Dice games and after-hours spots'] },
  cartel: { label: 'Cartel', lookKey: 'cartel', mottoKey: 'cartel',
    names: ['the {place} Cartel', 'Los {place}', 'the {place} Syndicate'],
    income: ['Wholesale shipments through the port', 'Front companies washing the money clean', 'Bribes paid upward, fear flowing down', 'Routes rented to smaller crews'] },
  biker: { label: 'Biker MC', lookKey: 'motor', mottoKey: 'motor',
    names: ['the {place} Reapers MC', '{place} Outlaws MC', 'the {place} Wolves MC'],
    income: ['Gun-running along the county roads', 'The clubhouse bar and the fights out back', 'Protection for truckers who pay on time', 'Chop work no questions asked'] },
  family: { label: 'Crime family', lookKey: 'mafia', mottoKey: 'mafia',
    names: ['the {place} Family', 'the {place} Outfit', 'House {place}'],
    income: ['Construction contracts, won before bidding', 'Loans at rates banks would blush at', 'A slice of every casino night in town', 'Unions, docks and silence'] },
  smugglers: { label: 'Smugglers', lookKey: 'custom', mottoKey: 'custom',
    names: ['the {place} Runners', '{place} Freight', 'the {place} Tide Crew'],
    income: ['Night runs across the water', 'Cargo that officially never existed', 'Routes sold to whoever pays cash', 'Salvage rights on other people\'s wrecks'] },
};
const GANG_BEEFS = [
  'A rival crew moved onto the corner two blocks over and is undercutting prices.',
  'The leader\'s brother was shot last spring; the debt is unpaid.',
  'A shipment was robbed and both sides blame each other\'s inside man.',
  'The old alliance broke over a woman, a car and a missing kilo — in that order.',
  'Police pressure is squeezing both gangs into the same shrinking turf.',
  'A young hothead tagged over their mural and the answer is being planned.',
];
const GANG_RULES = [
  'No talking to police. Ever. About anything.',
  'Family first, colours second, money third.',
  'Debts inside the gang are paid before debts outside it.',
  'Nobody moves product on the home block.',
  'The leader\'s word ends the argument.',
  'You leave in a box or not at all.',
  'No stealing from your own.',
  'Funerals are attended. Weddings are optional.',
];
const GANG_LORE_HOOKS = [
  'The leader wants a sit-down and needs a neutral driver.',
  'A member is skimming and the proof would start a war.',
  'The gang is hiring outside muscle for one loud night.',
  'An informant inside is feeding the police raid dates.',
  'A peace offering was stolen on its way to the rival.',
  'The youngest member wants out and will pay for the exit.',
];

function genGangLore(seed: string, setting: Setting, typeId: string, nameInput: string): Sheet {
  const rng = makeRng(`${seed}:ganglore`);
  const typeKey = typeId === 'any' ? rng.pick(Object.keys(GANG_LORE_TYPES)) : typeId;
  const type = GANG_LORE_TYPES[typeKey];
  const turf = rng.pick(placesOf(setting));
  const name = clean(nameInput) || rng.pick(type.names).replace('{place}', turf.name.replace(/^the /, ''));
  const leader = makePerson(rng);
  const second = makePerson(rng);
  const founded = rng.int(1975, 2018);
  const size = rng.int(12, 140);
  const looks = GANG_LOOKS[type.lookKey as keyof typeof GANG_LOOKS] as readonly string[];
  const mottos = GANG_MOTTOS[type.mottoKey as keyof typeof GANG_MOTTOS] as readonly string[];
  const beef = rng.pick(GANG_BEEFS);
  const history = `${name} took shape in ${turf.name} in ${founded}, when ${rng.pick(['a handful of friends decided the block needed owners', 'the old crew split and the young ones kept the name', 'one man came home from prison with a plan and a list', 'the docks closed and the men who worked them found new work'])}. ${size} strong today, they are ${rng.pick(['respected, feared and photographed by police weekly', 'quieter than they used to be, which worries everyone', 'growing faster than their rivals can answer', 'a shadow of the old days — or pretending to be'])}.`;
  return {
    title: cap(name),
    kicker: `${type.label} lore · ${turf.name}, ${WORLDS[setting].city}`,
    lead: rng.pick(mottos),
    tags: [type.label, `Since ${founded}`, `${size} members`],
    blocks: [
      { type: 'text', title: 'History', text: history },
      { type: 'fields', title: 'The gang today', rows: [
        { label: 'Turf', value: `${turf.name} (${turf.area})` },
        { label: 'Leader', value: leader.full },
        { label: 'Second', value: second.full },
        { label: 'Colours & sign', value: rng.pick(looks) },
        { label: 'Hangout', value: cap(rng.pick(turf.spots)) },
        { label: 'Size', value: `${size} members` },
      ] },
      { type: 'text', title: 'The current beef', text: beef },
      { type: 'bullets', title: 'How the money comes in', items: rng.pickN(type.income, 3) },
      { type: 'bullets', title: 'The rules', items: rng.pickN(GANG_RULES, 4) },
      { type: 'bullets', title: 'Story hooks', items: rng.pickN(GANG_LORE_HOOKS, 3) },
    ],
    short: cap(name),
    data: { name, type: type.label, turf: turf.name, founded, size, leader: leader.full, second: second.full, beef },
  };
}

function GangLoreTool() {
  const [seed, setSeed] = useState('ganglore1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [type, setType] = useState('any');
  const [name, setName] = useState('');
  const sheet = useMemo(() => genGangLore(seed, setting, type, name), [seed, setting, type, name]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Gang type" value={type} onChange={setType}
          options={[['any', 'Any'], ...Object.entries(GANG_LORE_TYPES).map(([id, t]) => [id, t.label] as [string, string])]} />
      </div>
      <label className="block max-w-sm">
        <span className={labelCls}>Gang name (optional)</span>
        <input className={inputCls} value={name} placeholder="Leave blank and one is generated"
          aria-label="Gang name" onChange={(e) => setName(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="gang-lore" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- scenario ---------------- */

interface ScenarioType {
  label: string; titles: string[]; motives: string[]; coreRoles: string[];
  extraRoles: string[]; openings: string[]; escalations: string[]; peaks: string[];
  best: string[]; worst: string[]; evidence: string[]; policeNote: string; crimNote: string;
}
const SCENARIOS: Record<string, ScenarioType> = {
  street: { label: 'Street Crime',
    titles: ['The Corner Tax', 'Wrong Car, Wrong Night', 'The Snatch'],
    motives: ['A debt collected in public so the block learns', 'A rival\'s stash house spotted by accident', 'Rent is due and the corner is the only bank'],
    coreRoles: ['Robber', 'Driver', 'Victim / shopkeeper', 'Witness'],
    extraRoles: ['Lookout', 'Responding officer', 'Second officer', 'Bystander with a phone', 'Gang member nearby'],
    openings: ['The robber walks in calm; the witness notices the gloves first.', 'A car idles outside with no plates and the engine running.'],
    escalations: ['The victim reaches under the counter — for what, nobody knows.', 'Sirens in the distance, real or imagined, change every decision.'],
    peaks: ['The driver panics and moves the car; the robber has ten seconds.', 'The witness starts filming and says the robber\'s street name out loud.'],
    best: ['Clean getaway, nobody hurt, the block respects the restraint.'],
    worst: ['Shots fired, a bystander down, and a manhunt by morning.'],
    evidence: ['Shell casings by the door', 'A dropped glove with DNA', 'CCTV still of the getaway car'],
    policeNote: 'Secure the scene, separate witnesses, get the car description out before memories blur.',
    crimNote: 'Gloves on, faces covered, route planned past two camera blind spots. Ditch the car fast.' },
  arrest: { label: 'Arrest Scenario',
    titles: ['The Warrant', 'Knock and Talk', 'The Takedown'],
    motives: ['A warrant from last month\'s robbery finally has an address', 'An informant traded a name for a shorter sentence', 'The suspect bragged to the wrong person'],
    coreRoles: ['Lead officer', 'Second officer', 'Suspect', 'Suspect\'s associate'],
    extraRoles: ['K9 handler', 'Negotiator', 'Neighbour', 'Detective', 'EMS on standby'],
    openings: ['Officers stack up outside; inside, a TV is loud enough to cover the knock.', 'The suspect steps out for a smoke and sees the unmarked car.'],
    escalations: ['The associate reaches for a phone — calling a lawyer or a crew?', 'A window opens at the back of the building.'],
    peaks: ['The suspect bolts for the alley where the second unit waits.', 'Hands go up slowly, and everybody breathes again.'],
    best: ['Cuffs on, no injuries, evidence bagged and logged.'],
    worst: ['A foot chase through traffic ends with a crash and a lawsuit.'],
    evidence: ['The warrant paperwork', 'A phone wiped mid-arrest', 'Contraband in plain sight'],
    policeNote: 'Announce clearly, control hands first, search incident to arrest, read rights on camera.',
    crimNote: 'Say nothing, ask for a lawyer, do not run unless the alley is truly clear.' },
  heist: { label: 'Heist Plan',
    titles: ['The Quiet Vault', 'Payday', 'Two Minutes'],
    motives: ['The take clears every debt the crew owes', 'Inside information: the safe is full on Fridays', 'One last job before somebody retires or dies'],
    coreRoles: ['Crew leader', 'Safecracker / hacker', 'Driver', 'Hostage negotiator (police)'],
    extraRoles: ['Lookout', 'Second gunman', 'SWAT lead', 'Bank manager', 'News helicopter'],
    openings: ['The crew enters in ones and twos, ten minutes apart.', 'The alarm test happens at noon; the crew moves at 12:01.'],
    escalations: ['A silent alarm trips early — the clock halves.', 'A hostage needs medication and the negotiator uses it.'],
    peaks: ['The vault opens with ninety seconds to spare.', 'The driver sees the roadblock and must choose a new route live.'],
    best: ['Gone before the cordon closes; the take splits clean.'],
    worst: ['A standoff, a breach, and names on the evening news.'],
    evidence: ['Dye packs in the cash', 'A burner phone left behind', 'Tyre tracks at the switch point'],
    policeNote: 'Contain, do not rush. Time and talk save hostages; the money is insured.',
    crimNote: 'Two minutes inside, no heroics, switch cars twice, burn the clothes.' },
  hostage: { label: 'Hostage Situation',
    titles: ['The Standoff', 'No Way Out', 'The Long Hour'],
    motives: ['A robbery went wrong and the door locked behind them', 'A desperate man wants his brother released', 'The crew needs a shield to reach the car'],
    coreRoles: ['Hostage taker', 'Lead hostage', 'Negotiator', 'SWAT lead'],
    extraRoles: ['Second hostage', 'Medic', 'Sniper', 'Family member outside', 'Reporter'],
    openings: ['The first call comes out shaky: demands, then silence.', 'A hostage is shown at the window, unharmed, for now.'],
    escalations: ['A deadline is set and the negotiator buys an hour with food.', 'Someone inside is hurt and needs a medic — a door opens, briefly.'],
    peaks: ['The taker agrees to walk out — or decides not to.', 'A sound inside is mistaken for a shot.'],
    best: ['Everyone walks out; the taker surrenders to the negotiator by name.'],
    worst: ['A breach under fire and a hospital waiting room full of families.'],
    evidence: ['Recorded negotiation calls', 'A demand note', 'Fingerprints on the door'],
    policeNote: 'One voice negotiates. Slow everything down; most standoffs end in surrender.',
    crimNote: 'Hostages are leverage only while unharmed. Every demand should buy an exit.' },
  traffic: { label: 'Traffic Stop',
    titles: ['The Routine Stop', 'Tail Light', 'Probable Cause'],
    motives: ['A tail light out, and a trunk that should stay closed', 'The car matches a description from last night', 'Speeding through a school zone at the wrong hour'],
    coreRoles: ['Officer', 'Driver', 'Passenger', 'Backup officer'],
    extraRoles: ['K9 unit', 'Tow driver', 'Passing motorist', 'Dispatcher (voice)'],
    openings: ['Lights in the mirror; the driver takes a block too long to stop.', 'The officer approaches on the passenger side, flashlight up.'],
    escalations: ['The passenger\'s story and the driver\'s story do not match.', 'A smell, a glimpse, a nervous hand — consent is asked for.'],
    peaks: ['The trunk opens — or the driver floors it.', 'The K9 arrives and circles the car once, twice.'],
    best: ['A warning, a ticket, and everyone drives home annoyed but free.'],
    worst: ['A pursuit, a crash, and charges that started as a tail light.'],
    evidence: ['Dashcam footage', 'Contraband in the trunk', 'A false ID in the glovebox'],
    policeNote: 'Call the stop in, watch hands, articulate probable cause before any search.',
    crimNote: 'Pull over promptly, hands visible, polite and brief. Consent is yours to refuse.' },
  civilian: { label: 'Civilian RP',
    titles: ['The New Neighbour', 'Lost and Found', 'The Favour'],
    motives: ['A stranger needs help and might be worth knowing', 'A lost wallet with too much cash inside', 'A small business opening needs its first customers'],
    coreRoles: ['Local', 'Newcomer', 'Shopkeeper', 'Friend'],
    extraRoles: ['Landlord', 'Taxi driver', 'Street musician', 'Off-duty officer', 'Local gossip'],
    openings: ['The newcomer\'s car dies exactly where the local always parks.', 'A wallet hits the pavement; two people see it fall.'],
    escalations: ['The favour asked is small — the one after will not be.', 'The gossip knows a version of the story already.'],
    peaks: ['A choice: hand it in, keep it, or use it as an introduction.', 'The whole street shows up for the opening — including trouble.'],
    best: ['A friendship, a regular table, a name people greet.'],
    worst: ['A reputation ruined before the first week ends.'],
    evidence: ['A receipt with a name', 'A phone full of missed calls', 'A key that fits somewhere'],
    policeNote: 'Most civilian scenes need no police — until somebody calls them.',
    crimNote: 'Civilian cover is built in scenes like these. Be memorable for the right reasons.' },
};
const TWISTS = [
  'A familiar face walks in — someone from a character\'s past.',
  'The power cuts out for exactly one minute.',
  'A phone rings with news that changes the motive.',
  'Rain starts hard; visibility and tempers drop.',
  'A news crew / streamer arrives and starts broadcasting.',
  'Someone\'s weapon jams at the worst moment.',
  'A child / dog wanders into the scene.',
  'The money / evidence is not where it was supposed to be.',
];

function genScenario(seed: string, typeId: string, sizeId: string, twistCount: number): Sheet {
  const rng = makeRng(`${seed}:scenario`);
  const type = SCENARIOS[typeId];
  const place = rng.pick(placesOf(rng.chance(0.5) ? 'leonida' : 'los-santos'));
  const title = rng.pick(type.titles);
  const roleCount = sizeId === 'small' ? 4 : sizeId === 'medium' ? 6 : 9;
  const roles = [...type.coreRoles, ...type.extraRoles].slice(0, Math.min(roleCount, type.coreRoles.length + type.extraRoles.length));
  const twists = Array.from({ length: twistCount }, (_v, i) => makeRng(`${seed}:twist:${i}`).pick(TWISTS));
  return {
    title,
    kicker: `${type.label} · ${place.name} · ${sizeId === 'small' ? '2–4 players' : sizeId === 'medium' ? '5–8 players' : '9+ players'}`,
    lead: rng.pick(type.motives),
    tags: [type.label, place.name, `${roles.length} roles`],
    blocks: [
      { type: 'fields', title: 'Setup', rows: [
        { label: 'Location', value: `${place.name} — ${rng.pick(place.spots)}` },
        { label: 'Time', value: rng.pick(['Dawn', 'Midday', 'Golden hour', 'Midnight', '2 AM, streets empty']) },
        { label: 'Motive', value: rng.pick(type.motives) },
      ] },
      { type: 'bullets', title: 'Roles to fill', items: roles },
      { type: 'text', title: 'How it opens', text: rng.pick(type.openings) },
      { type: 'text', title: 'How it escalates', text: rng.pick(type.escalations) },
      { type: 'text', title: 'The peak', text: rng.pick(type.peaks) },
      { type: 'fields', title: 'Two endings', rows: [
        { label: 'Best ending', value: rng.pick(type.best) },
        { label: 'Worst ending', value: rng.pick(type.worst) },
      ] },
      { type: 'bullets', title: 'Evidence left behind', items: type.evidence },
      ...(twists.length ? [{ type: 'bullets' as const, title: 'Twists rolled', items: twists }] : []),
      { type: 'text', title: 'Notes for police', text: type.policeNote },
      { type: 'text', title: 'Notes for criminals / civilians', text: type.crimNote },
    ],
    short: title,
    data: { title, type: type.label, location: place.name, roles, twists },
  };
}

function ScenarioTool() {
  const [seed, setSeed] = useState('scenario1');
  const [type, setType] = useState('street');
  const [size, setSize] = useState('medium');
  const [twists, setTwists] = useState(0);
  const sheet = useMemo(() => genScenario(seed, type, size, twists), [seed, type, size, twists]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Scenario type" value={type} onChange={(v) => { setType(v); setTwists(0); }}
          options={Object.entries(SCENARIOS).map(([id, t]) => [id, t.label] as [string, string])} />
        <Seg label="Group size" value={size} onChange={setSize}
          options={[['small', '2–4 players'], ['medium', '5–8 players'], ['large', '9+ players']]} />
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <SeedRow seed={seed} setSeed={(s) => { setSeed(s); setTwists(0); }} />
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => setTwists((t) => t + 1)}>
          Roll a twist{twists ? ` (${twists})` : ''}
        </button>
      </div>
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="scenario" />
      <Recent items={recent} onPick={(s) => { setSeed(s); setTwists(0); }} />
    </div>
  );
}

/* ---------------- router ---------------- */

export default function GtaRoleplay3Tools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'gta-business-lore-generator': return <BizLoreTool />;
    case 'gta-city-lore-generator': return <CityLoreTool />;
    case 'gta-family-lore-generator': return <FamilyLoreTool />;
    case 'gta-gang-lore-generator': return <GangLoreTool />;
    case 'gta-business-generator': return <BizFullTool />;
    case 'gta-scenario-generator': return <ScenarioTool />;
    default: return null;
  }
}
