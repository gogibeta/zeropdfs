import React, { useMemo, useState } from 'react';
import {
  Seg, SeedRow, ExportRow, SheetView, Recent, useRecent, makeRng, makePerson,
  cap, clean, SETTINGS, labelCls, inputCls, btnCls, btnOff,
  type Sheet, type Setting, type Rng,
} from './GtaRoleplayNameTools';
import { ALIASES, WORLDS, NICKNAMES, GANG_TERRITORIES, GANG_RANKS, GANG_LOOKS, GANG_MOTTOS } from './rpNameData';

/**
 * GTA roleplay character/crew generators (batch 82): character creator,
 * appearance, quirks, backstory, heist crew and full gang sheet.
 * Inputs, outputs and sheet structure follow the gtatools.net roleplay
 * tools in the CLI download; data banks and text are reimplemented
 * natively in ZeroPDF's theme with the same seeded RNG, copy/.txt/.md/
 * JSON exports and Recent list as batch 81. The source AI Pro modes are
 * paid server features and are not reproduced; the free generators are
 * complete.
 */

export const RP2_SLUGS = [
  'gta-character-creator',
  'gta-character-appearance-generator',
  'gta-character-quirks-generator',
  'gta-backstory-generator',
  'gta-crew-generator',
  'gta-gang-generator',
];

const places = (s: Setting): string[] => WORLDS[s].places.map((pl: { name: string }) => pl.name);
const city = (s: Setting) => WORLDS[s].city;

/* ---------------- character creator ---------------- */

interface Archetype {
  id: string; label: string; tagline: string; ages: [number, number];
  jobs: string[]; origins: string[]; traits: string[]; flaws: string[];
  hooks: string[]; voices: string[]; outfits: string[]; secrets: string[]; goals: string[];
}

const ARCHETYPES: Archetype[] = [
  { id: 'lspd', label: 'LSPD Officer', tagline: 'Rookie to sergeant, holding the line in Los Santos.', ages: [24, 38],
    jobs: ['Patrol Officer', 'Field Training Officer', 'Motor Unit', 'K9 Handler', 'Detective'],
    origins: ['Los Santos native', 'Transferred from San Fierro PD', 'Ex-military, now LSPD', 'Grew up in Mission Row'],
    traits: ['disciplined', 'observant', 'calm under pressure', 'quick-witted', 'by-the-book'],
    flaws: ['takes work home', 'quick temper with repeat offenders', 'overly suspicious', 'workaholic'],
    hooks: ['Partner was killed last year', 'Internal Affairs is watching', 'Knows a gang boss personally', 'A sibling runs with the wrong crowd in Davis'],
    voices: ['Professional and curt on radio', 'Law-enforcement jargon, naturally', 'Code-switches when stressed'],
    outfits: ['LSPD uniform, vest and duty belt', 'Off-duty plain clothes, concealed carry'],
    secrets: ['Once let a suspect walk and never filed it', 'Keeps a second phone for one informant'],
    goals: ['Make detective before forty', 'Clean up one neighbourhood properly'] },
  { id: 'bcso', label: 'BCSO Deputy', tagline: 'County roads, long shifts and longer memories.', ages: [23, 45],
    jobs: ['Patrol Deputy', 'Highway Interdiction', 'Rural Response', 'Jail Transport', 'Search and Rescue'],
    origins: ['Raised in Paleto Bay', 'Grapeseed farm kid', 'Came down from Liberty City', 'Sandy Shores born and raised'],
    traits: ['patient', 'dry-humoured', 'self-reliant', 'unshakeable', 'fair'],
    flaws: ['holds grudges for years', 'drinks after hard shifts', 'trusts locals too much'],
    hooks: ['Found something buried off Route 68', 'Owes a favour to a biker club', 'A cousin is wanted in three counties'],
    voices: ['Slow drawl, few words', 'Radio-short even in person', 'Calls everyone by their surname'],
    outfits: ['Tan uniform, campaign hat in the truck', 'Boots, vest and a worn duty belt'],
    secrets: ['Knows where a meth lab used to be and said nothing', 'Covers shifts for a deputy who does not exist'],
    goals: ['Retire to a ranch outside Grapeseed', 'Become sheriff one day'] },
  { id: 'ems', label: 'EMS / Medic', tagline: 'First through the door when the night goes wrong.', ages: [22, 40],
    jobs: ['Paramedic', 'EMT', 'Flight Medic', 'ER Nurse', 'Trauma Surgeon'],
    origins: ['Pillbox Hill local', 'Moved for the hospital job', 'Ex-combat medic', 'Grew up above a Vespucci clinic'],
    traits: ['steady hands', 'dark humour', 'compassionate', 'fast-thinking', 'tireless'],
    flaws: ['cannot switch off', 'gallows humour at the wrong time', 'skips meals on shift'],
    hooks: ['Saved a crime boss and he remembers', 'A patient vanished from the ward', 'Someone keeps leaving cash in the ambulance'],
    voices: ['Calm, clear, counts out loud', 'Soft with patients, blunt with staff'],
    outfits: ['EMS uniform, gloves always in a pocket', 'Scrubs and running shoes'],
    secrets: ['Treats gang members off the books', 'Stole morphine once, for a friend'],
    goals: ['Open a free clinic in Davis', 'Survive the job without burning out'] },
  { id: 'gang-leader', label: 'Gang Leader', tagline: 'Runs a block, answers to nobody.', ages: [26, 48],
    jobs: ['Set Leader', 'OG', 'Shot-Caller', 'Corner Captain'],
    origins: ['Grove Street raised', 'Forum Drive since childhood', 'Came up through a cousin\u2019s set', 'Vice City transplant'],
    traits: ['charismatic', 'calculating', 'loyal to the set', 'patient', 'ruthless when crossed'],
    flaws: ['paranoid', 'cannot let an insult slide', 'trusts family over judgement'],
    hooks: ['A rival put a price on the crown', 'Police have a mole somewhere close', 'A younger brother wants the throne'],
    voices: ['Quiet until it matters', 'Speaks in parables and warnings'],
    outfits: ['Set colours, clean sneakers, gold chain', 'Plain hoodie when moving low-key'],
    secrets: ['Wants out but cannot say so', 'Has a legitimate business nobody knows about'],
    goals: ['Take the whole district', 'Get the family out of the life'] },
  { id: 'hacker', label: 'Hacker', tagline: 'Every locked door is just a slow door.', ages: [20, 36],
    jobs: ['Freelance Hacker', 'Darknet Broker', 'Heist Tech', 'IT Contractor by day'],
    origins: ['La Puerta apartment hermit', 'Dropped out of ULSA', 'Ex-bank security analyst', 'Grew up in internet cafés'],
    traits: ['curious', 'meticulous', 'sarcastic', 'nocturnal', 'paranoid about cameras'],
    flaws: ['bored by anything legal', 'forgets to eat', 'cannot resist a challenge'],
    hooks: ['Stole data worth killing for', 'An old crew wants one last job', 'The FIB has a file with a photo'],
    voices: ['Fast, technical, half-finished sentences', 'Types while talking'],
    outfits: ['Hoodie, cargo pants, three phones', 'Blazer over a graphic tee for cover jobs'],
    secrets: ['Runs a botnet from a storage unit', 'Once wiped a hospital\u2019s records by accident'],
    goals: ['One score big enough to disappear', 'Build a tool nobody can trace'] },
  { id: 'mechanic', label: 'Mechanic', tagline: 'If it has wheels, it can be fixed or hidden.', ages: [24, 52],
    jobs: ['Shop Owner', 'Street Racer Mechanic', 'Chop Shop Operator', 'Tow Driver'],
    origins: ['LS Customs apprentice', 'Family garage in Strawberry', 'Ex-stunt driver', 'Came from a Vice City marina'],
    traits: ['hands-on', 'generous', 'superstitious about engines', 'loyal', 'blunt'],
    flaws: ['gambling debts', 'cannot say no to a friend', 'drinks on the job'],
    hooks: ['A stolen supercar is in the back bay', 'A racer owes serious money', 'Police keep driving past slowly'],
    voices: ['Talks to cars like people', 'Swears in two languages'],
    outfits: ['Oil-stained coveralls, cap backwards', 'Clean shirt for customers, always ruined by noon'],
    secrets: ['Stamps VINs for a crew', 'Keeps a getaway car ready, always'],
    goals: ['Own the best shop in the city', 'Build one perfect car'] },
  { id: 'dealer', label: 'Street Dealer', tagline: 'Small corners, big ambitions.', ages: [19, 34],
    jobs: ['Corner Dealer', 'Runner', 'Supplier\u2019s Right Hand', 'Trap House Manager'],
    origins: ['Ran packages at fourteen', 'Davis block kid', 'Moved from Liberty City with nothing', 'Expelled from school, never looked back'],
    traits: ['street-smart', 'charming', 'quick on foot', 'reads people fast'],
    flaws: ['flashy with money', 'samples the product', 'talks too much when drunk'],
    hooks: ['Supplier went missing with the stash', 'A detective knows the corner by heart', 'A rival crew is moving in'],
    voices: ['Slang-heavy, always selling', 'Whispers prices like secrets'],
    outfits: ['Designer sneakers, plain hoodie', 'Gold teeth, cheap watch, expensive phone'],
    secrets: ['Skims every package a little', 'Has a kid nobody on the block knows about'],
    goals: ['Move up to wholesale', 'Buy a house outside the city'] },
  { id: 'lawyer', label: 'Lawyer', tagline: 'Guilt is a matter of paperwork.', ages: [30, 58],
    jobs: ['Criminal Defence Attorney', 'Corporate Fixer', 'Public Defender', 'Mob Lawyer'],
    origins: ['Rockford Hills upbringing', 'Scholarship kid from Davis', 'Disbarred once, reinstated', 'Vice City law school'],
    traits: ['silver-tongued', 'ruthless', 'charming', 'detail-obsessed'],
    flaws: ['cannot resist a losing case', 'cocaine on weekends', 'owes dangerous people favours'],
    hooks: ['A client confessed to something unsolved', 'The DA wants a scalp', 'A witness changed their story overnight'],
    voices: ['Courtroom cadence everywhere', 'Never answers a direct question directly'],
    outfits: ['Tailored suit, pocket square', 'Loosened tie after midnight'],
    secrets: ['Launders money through a shell firm', 'Bribed a juror once, years ago'],
    goals: ['Never lose a headline case', 'Retire before the past catches up'] },
  { id: 'influencer', label: 'Influencer', tagline: 'Famous in Vinewood, broke everywhere else.', ages: [19, 32],
    jobs: ['Streamer', 'Lifeinvader Star', 'Brand Ambassador', 'Reality TV Reject'],
    origins: ['Vinewood Hills rental', 'Moved from the Midwest for fame', 'Child actor, washed up at sixteen'],
    traits: ['magnetic', 'relentless', 'thin-skinned', 'funny on camera'],
    flaws: ['lives beyond their means', 'cannot be offline', 'fake friendships'],
    hooks: ['A leaked video is about to drop', 'A sponsor is a front for something', 'A stalker knows the home address'],
    voices: ['Always performing', 'Catchphrases for everything'],
    outfits: ['Sponsored streetwear, ring light tan', 'Sunglasses indoors'],
    secrets: ['Bought most of the followers', 'The mansion is rented by the hour'],
    goals: ['Ten million followers', 'A real acting role, just once'] },
  { id: 'smuggler', label: 'Smuggler', tagline: 'Borders are suggestions with paperwork.', ages: [27, 50],
    jobs: ['Boat Runner', 'Pilot', 'Tunnel Guide', 'Customs Briber'],
    origins: ['Grew up on the Leonida coast', 'Ex-coast guard', 'Fishing family, darker cargo now'],
    traits: ['cool-headed', 'navigates by stars', 'quiet', 'superstitious'],
    flaws: ['trusts the sea more than people', 'old injury aches before storms'],
    hooks: ['A shipment went down with the boat', 'A cartel wants a new route', 'Customs has a new scanner'],
    voices: ['Few words, long silences', 'Nautical terms for everything'],
    outfits: ['Salt-stained jacket, deck shoes', 'Cap with no logo, ever'],
    secrets: ['Has a second passport and a second life', 'Once dumped a cargo worth millions to save a crewman'],
    goals: ['One last run, then a beach bar', 'Pay off the boat for good'] },
  { id: 'business', label: 'Business Owner', tagline: 'Legit on paper, flexible in practice.', ages: [28, 55],
    jobs: ['Club Owner', 'Restaurant Owner', 'Laundromat Chain Owner', 'Car Dealership Owner'],
    origins: ['Inherited the family shop', 'Started with a food truck', 'Bought in with dirty money'],
    traits: ['hospitable', 'sharp with numbers', 'well-connected', 'proud'],
    flaws: ['cannot delegate', 'keeps two sets of books', 'soft spot for strays'],
    hooks: ['A gang wants protection money', 'Health inspector found the back room', 'A partner is skimming'],
    voices: ['Warm host voice, steel underneath', 'Remembers every regular\u2019s order'],
    outfits: ['Pressed shirt, sleeves rolled by evening', 'Apron over everything'],
    secrets: ['The business washes money for a crew', 'A safe in the office holds more than cash'],
    goals: ['Open a second location', 'Hand it to the kids clean'] },
  { id: 'racer', label: 'Street Racer', tagline: 'Pink slips and midnight highways.', ages: [20, 38],
    jobs: ['Street Racer', 'Getaway Driver', 'Drift Instructor', 'Courier'],
    origins: ['Grew up at Los Santos Customs meets', 'Ex-motocross kid', 'Stole a first car at fifteen'],
    traits: ['fearless', 'precise', 'cocky', 'loyal to the crew'],
    flaws: ['cannot refuse a race', 'speeding tickets in three counties'],
    hooks: ['Lost a car that was not theirs to lose', 'A rival crew sabotaged the last race', 'Police know the car by sound'],
    voices: ['Talks in gears and revs', 'Laughs at danger'],
    outfits: ['Racing jacket, driving gloves in a pocket', 'Sneakers worn thin on the right foot'],
    secrets: ['Drives getaway for a heist crew', 'A crash years ago still haunts every corner'],
    goals: ['Win the midnight championship', 'Own a garage of legends'] },
];

function genCharacter(seed: string, archId: string, gender: string, nameInput: string, rerolls: Record<string, number>): Sheet {
  const arch = ARCHETYPES.find((a) => a.id === archId) ?? ARCHETYPES[0];
  const rng = makeRng(`${seed}:creator:${arch.id}`);
  const person = makePerson(rng, { gender });
  const name = clean(nameInput) || person.full;
  const first = name.split(' ')[0];
  const pickField = (field: string, bank: string[]) =>
    makeRng(`${seed}:creator:${arch.id}:${field}:${rerolls[field] ?? 0}`).pick(bank);
  const age = rng.int(arch.ages[0], arch.ages[1]);
  const job = pickField('job', arch.jobs);
  const origin = pickField('origin', arch.origins);
  const traits = rng.pickN(arch.traits, 3);
  const flaw = pickField('flaw', arch.flaws);
  const hook = pickField('hook', arch.hooks);
  const voice = pickField('voice', arch.voices);
  const outfit = pickField('outfit', arch.outfits);
  const secret = pickField('secret', arch.secrets);
  const goal = pickField('goal', arch.goals);
  const home = rng.pick(places('los-santos'));
  const pron = person.gender === 'male' ? ['he', 'his'] : ['she', 'her'];
  const bio = `${name}, ${age}, is a ${job.toLowerCase()} based around ${home}. ${origin}, ${first} is ${traits.join(', ')} — though ${pron[0]} ${flaw}. ${hook}. What ${pron[0]} wants most: ${goal.toLowerCase()}.`;
  return {
    title: name,
    kicker: `${arch.label} · ${arch.tagline}`,
    lead: bio,
    tags: [arch.label, person.gender === 'male' ? 'Male' : 'Female', `Age ${age}`],
    blocks: [
      { type: 'fields', title: 'Character sheet', rows: [
        { label: 'Name', value: name }, { label: 'Age', value: String(age) },
        { label: 'Job', value: job }, { label: 'Origin', value: origin },
        { label: 'Home turf', value: home }, { label: 'Traits', value: traits.join(', ') },
        { label: 'Flaw', value: cap(flaw) }, { label: 'RP hook', value: hook },
        { label: 'Voice', value: voice }, { label: 'Outfit', value: outfit },
        { label: 'Secret', value: secret }, { label: 'Goal', value: goal },
      ] },
      { type: 'text', title: 'Server bio', text: bio },
    ],
    short: `${name} · ${arch.label}`,
    data: { name, archetype: arch.label, age, gender: person.gender, job, origin, home, traits, flaw, hook, voice, outfit, secret, goal, bio },
  };
}

function CharacterCreatorTool() {
  const [seed, setSeed] = useState('creator1');
  const [arch, setArch] = useState('lspd');
  const [gender, setGender] = useState('any');
  const [name, setName] = useState('');
  const [rerolls, setRerolls] = useState<Record<string, number>>({});
  const sheet = useMemo(() => genCharacter(seed, arch, gender, name, rerolls), [seed, arch, gender, name, rerolls]);
  const recent = useRecent(seed, sheet.short);
  const bump = (f: string) => setRerolls((r) => ({ ...r, [f]: (r[f] ?? 0) + 1 }));
  return (
    <div className="space-y-4">
      <Seg label="Archetype" value={arch} onChange={(v) => { setArch(v); setRerolls({}); }}
        options={ARCHETYPES.map((a) => [a.id, a.label] as [string, string])} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Gender" value={gender} onChange={setGender}
          options={[['any', 'Any'], ['male', 'Male'], ['female', 'Female']]} />
        <label className="block">
          <span className={labelCls}>Name (optional)</span>
          <input className={inputCls} value={name} placeholder="Leave blank for a fitting name"
            aria-label="Character name" onChange={(e) => setName(e.target.value)} />
        </label>
      </div>
      <SeedRow seed={seed} setSeed={(s) => { setSeed(s); setRerolls({}); }} />
      <SheetView sheet={sheet} />
      <div>
        <span className={labelCls}>Reroll one field, keep the rest</span>
        <div className="flex flex-wrap gap-2">
          {['job', 'origin', 'flaw', 'hook', 'voice', 'outfit', 'secret', 'goal'].map((f) => (
            <button key={f} type="button" className={`${btnCls} ${btnOff}`} onClick={() => bump(f)}>
              Reroll {f}
            </button>
          ))}
        </div>
      </div>
      <ExportRow sheet={sheet} fileBase="character" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- appearance ---------------- */

const BUILDS = [
  { label: 'lean and wiry', bmi: 21 }, { label: 'broad-shouldered', bmi: 26 },
  { label: 'stocky', bmi: 28 }, { label: 'athletic', bmi: 24 },
  { label: 'rail-thin', bmi: 19 }, { label: 'heavyset', bmi: 32 },
  { label: 'muscular', bmi: 27 }, { label: 'soft around the middle', bmi: 29 },
  { label: 'tall and lanky', bmi: 21 }, { label: 'compact and muscular', bmi: 26 },
];
const HAIR: Record<string, string[]> = {
  male: ['buzz cut', 'skin fade with a short top', 'shoulder-length locs', 'cornrows', 'slicked-back undercut', 'messy curls', 'shaved head', 'short twists', 'mullet', 'ponytail', 'high-top fade', 'close crop over a receding hairline'],
  female: ['box braids', 'sleek ponytail', 'long beach waves', 'pixie cut', 'high bun', 'shoulder-length curls', 'blunt bob', 'long locs', 'buzz cut', 'wet-look ponytail', 'curtain bangs', 'undercut hidden under long hair'],
};
const HAIR_COLORS = ['jet-black', 'dark brown', 'chestnut', 'dirty-blond', 'bleached-blond', 'auburn', 'copper-red', 'dyed pink', 'dyed teal', 'platinum'];
const EYES = ['dark brown', 'hazel', 'green', 'grey-blue', 'amber', 'nearly black', 'pale blue', 'one brown, one hazel'];
const SKIN = ['deep brown', 'warm tan', 'olive', 'fair and freckled', 'sun-weathered', 'rich mahogany', 'pale, burns easily', 'golden brown'];
const MARKS = ['a scar through the left eyebrow', 'a faded neck tattoo', 'a chipped front tooth', 'a birthmark on the jaw', 'calloused knuckles', 'a small tattoo behind one ear', 'a burn scar on the forearm', 'a nose broken more than once', 'freckles across the shoulders', 'a gold tooth that catches the light', 'ink creeping up one wrist', 'a mole at the corner of the mouth'];
const OUTFITS: Record<string, string[]> = {
  street: ['oversized hoodie, cargo shorts and clean sneakers', 'plain tee, jeans and a fitted cap', 'tracksuit and a cross-body bag'],
  beach: ['open linen shirt, swim shorts and sandals', 'tank top, board shorts and a straw hat', 'sundress over a swimsuit, barefoot by choice'],
  business: ['tailored blazer, pressed shirt and loafers', 'charcoal suit with no tie', 'pencil skirt, blouse and pointed heels'],
  biker: ['worn leather vest over a black tee', 'denim cut with club patches', 'leather jacket, boots and chain wallet'],
  club: ['sequined top and leather pants', 'silk shirt unbuttoned low, gold chain', 'little black dress and strappy heels'],
  outdoors: ['flannel shirt, hiking boots and a cap', 'cargo pants and a sun-faded tee', 'fishing vest over a long-sleeve shirt'],
};
const NOTICED = ['a raspy voice from too many menthols', 'always smells like cocoa butter and gasoline', 'a cheap digital watch set to the wrong time zone', 'chews toothpicks down to splinters', 'a laugh that carries across a parking lot', 'reading glasses hooked in the collar', 'a rosary that moves from car to car', 'never without a cold energy drink', 'a fresh manicure, even after a long night', 'a slight limp that gets worse when it rains', 'keys on a carabiner that announce every step', 'a phone with a cracked screen, two cases deep'];

function genAppearance(seed: string, setting: Setting, gender: string, style: string, nameInput: string): Sheet {
  const rng = makeRng(`${seed}:appearance:${setting}:${style}`);
  const person = makePerson(rng, { gender });
  const first = clean(nameInput).split(' ')[0] || person.first;
  const build = rng.pick(BUILDS);
  const heightIn = person.gender === 'male' ? rng.int(66, 76) : rng.int(61, 71);
  const weight = Math.round(build.bmi * (heightIn * 0.0254) ** 2 * 2.20462);
  const height = `${Math.floor(heightIn / 12)}'${heightIn % 12}"`;
  const hairStyle = rng.pick(HAIR[person.gender]);
  const hair = hairStyle === 'shaved head' ? hairStyle : `${rng.pick(HAIR_COLORS)} ${hairStyle}`;
  const eyes = rng.pick(EYES);
  const skin = rng.pick(SKIN);
  const marks = rng.pickN(MARKS, 2);
  const outfit = rng.pick(OUTFITS[style] ?? OUTFITS.street);
  const noticed = rng.pickN(NOTICED, 3);
  const pron = person.gender === 'male' ? 'He' : 'She';
  const para = `${first} is ${build.label}, ${height} and about ${weight} lb, with ${skin} skin and ${eyes} eyes. ${pron} wears ${hair === 'shaved head' ? 'a shaved head' : hair} and is usually seen in ${outfit}. Look closer and you will spot ${marks[0]} and ${marks[1]}. Around ${city(setting)}, people remember ${first} for ${noticed[0]}.`;
  return {
    title: `${first} — appearance`,
    kicker: `${cap(style)} style · ${city(setting)}`,
    lead: para,
    tags: [person.gender === 'male' ? 'Male' : 'Female', cap(style), height],
    blocks: [
      { type: 'fields', title: 'The look', rows: [
        { label: 'Build', value: cap(build.label) }, { label: 'Height', value: height },
        { label: 'Weight', value: `${weight} lb` }, { label: 'Hair', value: cap(hair) },
        { label: 'Eyes', value: cap(eyes) }, { label: 'Skin', value: cap(skin) },
        { label: 'Marks', value: marks.map(cap).join('; ') }, { label: 'Outfit', value: cap(outfit) },
      ] },
      { type: 'text', title: 'Bio paragraph', text: para },
      { type: 'options', title: 'Details people notice', items: noticed.map((n) => ({ name: cap(n) })) },
    ],
    short: `${first} · ${build.label}`,
    data: { name: first, gender: person.gender, setting, style, build: build.label, height, weightLb: weight, hair, eyes, skin, marks, outfit, noticed, paragraph: para },
  };
}

function AppearanceTool() {
  const [seed, setSeed] = useState('looks123');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [gender, setGender] = useState('any');
  const [style, setStyle] = useState('street');
  const [name, setName] = useState('');
  const sheet = useMemo(() => genAppearance(seed, setting, gender, style, name), [seed, setting, gender, style, name]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Gender" value={gender} onChange={setGender}
          options={[['any', 'Any'], ['male', 'Male'], ['female', 'Female']]} />
      </div>
      <Seg label="Style" value={style} onChange={setStyle}
        options={[['street', 'Street'], ['beach', 'Beach'], ['business', 'Business'], ['biker', 'Biker'], ['club', 'Club'], ['outdoors', 'Outdoors']]} />
      <label className="block max-w-sm">
        <span className={labelCls}>First name (optional)</span>
        <input className={inputCls} value={name} placeholder="Leave blank for a random name"
          aria-label="First name" onChange={(e) => setName(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="appearance" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- quirks ---------------- */

const QUIRKS: Array<{ group: string; text: string; play: string }> = [
  { group: 'habits', text: 'Orders a cortadito everywhere, then lets it go cold', play: 'Order one in every café scene and never touch it. Someone will ask.' },
  { group: 'habits', text: 'Cracks every knuckle twice before a fight', play: 'Use a /me for it right before anything gets tense; it becomes a warning sign.' },
  { group: 'habits', text: 'Talks to the car like it is a person', play: 'Thank the car out loud after a chase. Name it if anyone asks.' },
  { group: 'habits', text: 'Lets every call ring exactly twice before answering', play: 'Count the rings out loud when people are around.' },
  { group: 'habits', text: 'Carries three burner phones, each marked with nail polish', play: 'Check the right phone before answering: red for work, blue for family.' },
  { group: 'habits', text: 'Always sits facing the door', play: 'Ask someone to swap seats in every restaurant or office scene.' },
  { group: 'habits', text: 'Flips a coin for any decision under $500', play: 'Settle small choices with a coin flip, even when other people disagree.' },
  { group: 'habits', text: 'Wears sunglasses indoors, even at night', play: 'Only take them off for people who matter. It says more than words.' },
  { group: 'habits', text: 'Writes down licence plates in a pocket notebook', play: 'Note plates in scenes; the notebook becomes evidence one day.' },
  { group: 'habits', text: 'Counts exits in every new room', play: 'Mention the exits when you enter somewhere new.' },
  { group: 'speech', text: 'Ends threats with “respectfully”', play: 'Keep it polite right up to the line. The contrast is the menace.' },
  { group: 'speech', text: 'Calls everyone “cousin”, related or not', play: 'Use it for strangers and cops alike; watch reactions.' },
  { group: 'speech', text: 'Quotes old movies instead of answering', play: 'Keep two or three lines ready for tense moments.' },
  { group: 'speech', text: 'Never says a name on the phone', play: 'Use descriptions: “the tall one”, “your friend from the docks”.' },
  { group: 'speech', text: 'Whispers when angry, shouts when happy', play: 'Flip the volume people expect; it unsettles a room.' },
  { group: 'speech', text: 'Answers questions with questions', play: 'Deflect twice before ever answering straight.' },
  { group: 'speech', text: 'Swears only in another language', play: 'Keep the English clean; the other language does the work.' },
  { group: 'speech', text: 'Gives everyone a nickname within a minute', play: 'Name people by what they do; never use the real name again.' },
  { group: 'superstition', text: 'Never does a job on a full moon', play: 'Refuse work on those nights and let people wonder why.' },
  { group: 'superstition', text: 'Knocks twice on the dashboard before driving', play: 'Do it every time, even in a hurry. Especially in a hurry.' },
  { group: 'superstition', text: 'Keeps a lucky bullet that was never fired', play: 'Show it once, to one person. It matters later.' },
  { group: 'superstition', text: 'Will not step on a crack outside a hospital', play: 'Small detours in walk scenes sell it.' },
  { group: 'superstition', text: 'Burns a dollar after every big score', play: 'A ritual others can witness and question.' },
  { group: 'superstition', text: 'Never whistles at night', play: 'Stop others whistling too; explain nothing.' },
  { group: 'street', text: 'Knows every alley shortcut in the district', play: 'Offer routes in chases; be right most of the time.' },
  { group: 'street', text: 'Tips the corner kids to watch the car', play: 'Pay small, often. Loyalty is cheaper than repairs.' },
  { group: 'street', text: 'Reads a room by who is not drinking', play: 'Point out the sober one in every bar scene.' },
  { group: 'street', text: 'Never carries more cash than can be lost', play: 'Stash the rest; mention the habit when robbed.' },
  { group: 'street', text: 'Memorises faces, forgets names on purpose', play: 'Describe people, never name them to police.' },
  { group: 'street', text: 'Parks two blocks away from every meeting', play: 'Walk the last stretch; arrive unhurried.' },
  { group: 'social', text: 'Remembers everyone\u2019s coffee order', play: 'Order for people before they ask. Instant warmth.' },
  { group: 'social', text: 'Always brings food to a negotiation', play: 'Nobody shoots over empanadas. Usually.' },
  { group: 'social', text: 'Hugs with one arm, pats twice', play: 'A signature greeting others can copy or mock.' },
  { group: 'social', text: 'Never leaves a party without thanking the host\u2019s mother', play: 'Old-school manners in rough rooms stand out.' },
  { group: 'social', text: 'Keeps a spare shirt in the car for friends', play: 'Offer it after fights, rain or bad dates.' },
  { group: 'social', text: 'Sends voice notes instead of texts', play: 'Long, rambling, impossible to screenshot.' },
  { group: 'superstition', text: 'Will not drive a car with a cracked mirror', play: 'Refuse the car, offer to walk. Let people ask why.' },
  { group: 'superstition', text: 'Refuses to start a job on the 13th', play: 'Reschedule with total seriousness; offer the 14th instead.' },
  { group: 'street', text: 'Never uses the same route home twice in a week', play: 'Vary the drive; mention it when someone rides along.' },
  { group: 'street', text: 'Keeps small bills separate for bribes and tips', play: 'Two pockets, two purposes. Never mix them in a scene.' },
  { group: 'social', text: 'Toast is always to absent friends', play: 'Raise the glass, name nobody, drink. Others will join in.' },
  { group: 'social', text: 'Never says goodbye, only “see you around”', play: 'Goodbyes are final; this character does not do final.' },
];

function genQuirks(seed: string, count: number, kind: string): Sheet {
  const rng = makeRng(`${seed}:quirks:${kind}`);
  const bank = kind === 'any' ? QUIRKS : QUIRKS.filter((q) => q.group === kind);
  const picked = rng.pickN(bank, count);
  return {
    title: `${picked.length} character quirks`,
    kicker: kind === 'any' ? 'A mix of kinds' : cap(kind === 'street' ? 'street smarts' : kind),
    blocks: [{ type: 'options', title: 'Quirks', items: picked.map((q) => ({ name: q.text, note: q.play, tag: q.group })) }],
    short: picked[0]?.text ?? 'Quirks',
    data: { count: picked.length, kind, quirks: picked },
  };
}

function QuirksTool() {
  const [seed, setSeed] = useState('quirks42');
  const [count, setCount] = useState('4');
  const [kind, setKind] = useState('any');
  const sheet = useMemo(() => genQuirks(seed, Number(count), kind), [seed, count, kind]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="How many" value={count} onChange={setCount}
          options={[2, 3, 4, 5, 6, 7, 8].map((n) => [String(n), String(n)] as [string, string])} />
        <Seg label="Kind" value={kind} onChange={setKind}
          options={[['any', 'Any'], ['habits', 'Habits'], ['speech', 'Speech'], ['superstition', 'Superstition'], ['street', 'Street smarts'], ['social', 'Social']]} />
      </div>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="quirks" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- backstory ---------------- */

const ENGINES = [
  { id: 'lost', label: 'The Lost One', tone: 'melancholic' },
  { id: 'climb', label: 'The Climb', tone: 'gritty' },
  { id: 'debt', label: 'The Debt', tone: 'dark' },
  { id: 'second', label: 'Second Chance', tone: 'hopeful' },
  { id: 'exile', label: 'The Exile', tone: 'melancholic' },
  { id: 'hustle', label: 'The Hustle', tone: 'comedic' },
  { id: 'badge', label: 'The Badge', tone: 'gritty' },
  { id: 'family', label: 'Family Business', tone: 'dark' },
  { id: 'comeback', label: 'The Comeback', tone: 'hopeful' },
  { id: 'ghost', label: 'The Ghost', tone: 'dark' },
];
const TROUBLES = ['a debt that kept doubling', 'a brother who vanished', 'a fire nobody explained', 'a witness who changed their story', 'a job that went loud', 'a name on the wrong list', 'a promise made to the wrong person', 'a car that was never found'];
const JOBS_NOW = ['tow-truck driver', 'nightclub bouncer', 'taxi driver', 'dock worker', 'food-truck cook', 'security guard', 'mechanic', 'bartender', 'courier', 'pawn-shop clerk'];
const HANGOUTS = ['a diner booth that is always free', 'the pier at closing time', 'a rooftop above the market', 'the last stool at the bar', 'a bench facing the water', 'the garage after hours'];

function genBackstory(seed: string, engineId: string, nameInput: string): Sheet {
  const engine = ENGINES.find((e) => e.id === engineId) ?? ENGINES[0];
  const rng = makeRng(`${seed}:backstory:${engine.id}`);
  const person = makePerson(rng);
  const name = clean(nameInput) || person.full;
  const first = name.split(' ')[0];
  const home = rng.pick(places('los-santos'));
  const home2 = rng.pick(places('leonida'));
  const trouble = rng.pick(TROUBLES);
  const job = rng.pick(JOBS_NOW);
  const hangout = rng.pick(HANGOUTS);
  const eventAge = rng.int(9, 16);
  const startAge = rng.int(19, 25);
  const years = rng.int(5, 14);
  const sibling = rng.pick(['an older sister', 'a younger brother', 'a cousin raised like a sibling', 'a twin nobody talks about']);
  const paras: Record<string, string[]> = {
    lost: [
      `${name} grew up around ${home}, the kind of kid teachers described as “quiet” because nobody looked closer. At ${eventAge}, ${trouble} took the floor out of the family, and ${first} learned early that adults disappear in stages.`,
      `By ${startAge}, ${first} was working whatever paid in cash and sleeping wherever the rent was forgiving. ${cap(sibling)} tried to help; pride made that complicated. The city did not care either way, which almost felt like kindness.`,
      `${years} years of drifting later, a stranger in ${home2} said a name ${first} had not heard since childhood. It was not an answer. It was a direction, and directions are enough when you have been lost this long.`,
      `Now ${first} works as a ${job}, keeps to ${hangout}, and is building a life with the deliberate care of someone who knows exactly how fast one can come apart.`,
    ],
    climb: [
      `${name} started with nothing in ${home} except a reputation for showing up. At ${eventAge}, ${trouble} taught ${first} the first rule of the street: nobody is coming to save you, so be useful to people who can.`,
      `The climb was unglamorous — errands, lookouts, debts collected with a smile. At ${startAge}, ${first} ran a corner of their own and learned the second rule: the higher you go, the more people count your money.`,
      `${years} years on, rivals test the edges and old friends ask for favours that sound like traps. ${cap(sibling)} warns that the top is just a smaller target. ${first} hears it, and keeps climbing anyway.`,
      `These days the cover is a ${job} job and ${hangout} is the office. What ${first} wants next is not more money. It is a name people say carefully.`,
    ],
    debt: [
      `Every story in ${home} starts with a number. For ${name}, it was ${trouble}, signed for at ${eventAge} by someone who loved ${first} and understood nothing.`,
      `At ${startAge}, collectors stopped knocking and started waiting. ${first} worked double shifts as a ${job}, paid what could be paid, and learned which smiles in this city are invoices.`,
      `${years} years later the debt is smaller and the creditor is dead, but debts outlive people here. ${cap(sibling)} holds one page of the ledger. ${first} holds the rest, and neither talks about it sober.`,
      `Now ${first} keeps to ${hangout}, pays everything in cash, and is saving for the one payment that ends the story instead of extending it.`,
    ],
    second: [
      `${name} burned a first life down in ${home} — ${trouble} saw to that by the time ${first} was ${eventAge}. What followed was not redemption. It was paperwork, patience and people who answered the phone.`,
      `At ${startAge}, a ${job} job became an anchor. Small money, honest hours, a boss who judged ${first} on Tuesdays instead of history. It felt insultingly normal, and then it felt like mercy.`,
      `${years} years on, the old life still sends messages. ${cap(sibling)} deletes most of them. The ones that get through are the test, and so far ${first} keeps passing.`,
      `You will find ${first} at ${hangout} most evenings, building the second life brick by boring brick, grateful for every ordinary day.`,
    ],
    exile: [
      `${name} did not leave ${home}; ${home} left ${first}. At ${eventAge}, ${trouble} made the family name unusable, and exile was dressed up as opportunity.`,
      `The new city — ${home2} — spoke the same language with different rules. At ${startAge}, ${first} worked as a ${job} and studied those rules like a second tongue.`,
      `${years} years of exile teach a person two homes and no home. ${cap(sibling)} writes letters that say everything except come back. ${first} reads them twice, answers once.`,
      `Now ${first} keeps to ${hangout}, sends money without a return address, and waits for the day the old city says the name without spitting.`,
    ],
    hustle: [
      `${name} has sold everything legal in ${home} at least twice, and a few things that were legal only on Tuesdays. At ${eventAge}, ${trouble} turned a schoolyard hustle into a family necessity.`,
      `By ${startAge}, ${first} had a ${job} job for cover and three side incomes for rent. ${cap(sibling)} calls it “the portfolio”. The tax office would call it other things.`,
      `${years} years of schemes later, the wins are legendary and the losses are funnier. A food truck, a boat share, a wedding DJ business that only did funerals — ${first} has the receipts and the scars.`,
      `These days ${hangout} is headquarters. The next big idea is already circled on a napkin, and this time, ${first} swears, it is almost entirely legal.`,
    ],
    badge: [
      `${name} joined up believing the badge meant something in ${home}. At ${eventAge}, ${trouble} had already shown ${first} what happens when nobody comes.`,
      `At ${startAge}, the academy polished that belief into procedure. The street then spent ${years} years sanding it down — partners who cut corners, bosses who counted headlines, cases that died in filing cabinets.`,
      `${cap(sibling)} asks why ${first} stays. The honest answer changes by the week: habit, hope, or the one victim a year who gets justice because ${first} would not let go.`,
      `Off duty, ${first} is just another regular at ${hangout}. On duty, the badge still means something — even if ${first} has to be the one who makes it true.`,
    ],
    family: [
      `In ${home}, the family business was never discussed at dinner, which is how ${name} knew it mattered. At ${eventAge}, ${trouble} pulled ${first} from the edge of the table to the centre of it.`,
      `At ${startAge}, ${first} was trusted with routes, names and the kind of arithmetic that never reaches paper. ${cap(sibling)} ran the books. Trust was the whole security system.`,
      `${years} years later, the business is bigger and the family is smaller. Every funeral adds a chair nobody sits in. ${first} counts those chairs and does the maths nobody else will.`,
      `The cover is a ${job} job; the office is ${hangout}. What ${first} wants is an exit the family can survive — or a crown nobody else can take.`,
    ],
    comeback: [
      `${name} was somebody in ${home} once — then ${trouble} made ${first} a cautionary tale by ${eventAge}. The fall was public. The years after were not.`,
      `At ${startAge}, rock bottom turned out to have a floor and a door. A ${job} job, a rented room, ${sibling} who showed up with groceries and no lectures. ${first} rebuilt in silence.`,
      `${years} years on, the comeback is not loud. It is a reputation repaired one kept promise at a time, in a city that respects results more than apologies.`,
      `Find ${first} at ${hangout}, planning the next step with the patience of someone who has already lost everything once and did not enjoy it.`,
    ],
    ghost: [
      `Officially, ${name} stopped existing in ${home} years ago. At ${eventAge}, ${trouble} gave ${first} a choice between a grave and a disappearance, and ${first} chose the paperwork.`,
      `At ${startAge}, a new name, a ${job} job and a cash-only life in ${home2} completed the vanishing. ${cap(sibling)} is the only person who knows both names, and the knowledge sits heavy.`,
      `${years} years as a ghost teach strange skills: leaving rooms unnoticed, paying without traces, loving people at a distance that keeps them safe.`,
      `Now ${first} haunts ${hangout} and watches the old life from across the street of it — close enough to miss it, far enough to survive it.`,
    ],
  };
  const story = paras[engine.id];
  return {
    title: name,
    kicker: `${engine.label} · ${engine.tone} tone`,
    lead: story[0],
    tags: [engine.label, cap(engine.tone), home],
    blocks: [
      ...story.slice(1).map((p, i) => ({ type: 'text' as const, title: `Part ${i + 2}`, text: p })),
      { type: 'fields', title: 'Quick facts', rows: [
        { label: 'From', value: home }, { label: 'Now works as', value: cap(job) },
        { label: 'Hangs out', value: cap(hangout) }, { label: 'Family', value: cap(sibling) },
        { label: 'The trouble', value: cap(trouble) }, { label: 'Engine', value: `${engine.label} (${engine.tone})` },
      ] },
    ],
    short: `${name} · ${engine.label}`,
    data: { name, engine: engine.label, tone: engine.tone, paragraphs: story, from: home, job, hangout, sibling, trouble },
  };
}

function BackstoryTool() {
  const [seed, setSeed] = useState('story123');
  const [engine, setEngine] = useState('lost');
  const [name, setName] = useState('');
  const sheet = useMemo(() => genBackstory(seed, engine, name), [seed, engine, name]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <Seg label="Narrative engine" value={engine} onChange={setEngine}
        options={ENGINES.map((e) => [e.id, `${e.label} (${e.tone})`] as [string, string])} />
      <label className="block max-w-sm">
        <span className={labelCls}>Character name (optional)</span>
        <input className={inputCls} value={name} placeholder="Leave blank and one is picked"
          aria-label="Character name" onChange={(e) => setName(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="backstory" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- heist crew ---------------- */

const TARGETS: Record<string, { label: string; take: [number, number]; objective: string; steps: string[] }> = {
  bank: { label: 'Bank', take: [400, 1200], objective: 'Empty the vault and the safety-deposit wall before the silent alarm cycle ends.',
    steps: ['Case the branch for a week; note the armoured-truck window.', 'Cut the camera feed and loop the lobby view.', 'Control the floor, open the vault, bag the cash.', 'Swap cars twice and split at the base.'] },
  jewelry: { label: 'Jewelry store', take: [250, 800], objective: 'Take the display cases and the back-room safe in under four minutes.',
    steps: ['Pose as buyers; map the case locks and guard rotation.', 'Jam the alarm panel during the lunch changeover.', 'Smash, bag and weigh nothing — speed over selection.', 'Fence through the usual buyer within 48 hours.'] },
  truck: { label: 'Armored truck', take: [600, 1800], objective: 'Stop the truck on the quiet stretch and take the cash cages.',
    steps: ['Track the route for three runs; pick the blind corner.', 'Block the road with a staged breakdown.', 'Force the rear doors; move cages to the van.', 'Burn the van and scatter before roadblocks set.'] },
  yacht: { label: 'Yacht', take: [500, 2000], objective: 'Board at anchor, take the safe, art and cash, leave by water.',
    steps: ['Rent a slip nearby; learn the crew\u2019s shore-leave pattern.', 'Board from the swim platform after midnight.', 'Secure the owner\u2019s cabin and the safe.', 'Dinghy to the cove, cars waiting, no lights.'] },
  casino: { label: 'Casino', take: [1000, 4000], objective: 'Hit the count room during the shift change and walk out as staff.',
    steps: ['Get one member hired; learn the count-room routine.', 'Clone badges and time the camera blind spots.', 'Take the count during the changeover window.', 'Leave through the service tunnels in uniform.'] },
  warehouse: { label: 'Warehouse', take: [300, 900], objective: 'Take the unmarked crates before inventory night.',
    steps: ['Bribe a forklift driver for the manifest.', 'Enter through the damaged fence line.', 'Load only the marked crates; leave the decoys.', 'Store at the base until the heat cools.'] },
};
const SPECIALTIES = ['Getaway driver', 'Hacker', 'Safecracker', 'Marksman', 'Pilot', 'Inside man', 'Demolitions', 'Face / negotiator', 'Medic', 'Locksmith'];
const BASES = ['a shuttered auto shop with a pit', 'a rented house with blackout curtains', 'a storage unit row nobody checks', 'a boat shed on the quiet marina', 'the back rooms of a failing bar', 'a farmhouse off the county road'];
const WEAK_LINKS = ['The driver owes money to the target\u2019s owner.', 'The hacker cannot resist bragging online.', 'The inside man is being watched by a jealous ex.', 'One member is skimming and the others suspect it.', 'The medic has a record and a parole check-in that night.', 'The face was recognised on a previous job.'];

function genCrew(seed: string, setting: Setting, targetId: string, nameInput: string): Sheet {
  const rng = makeRng(`${seed}:crew:${setting}:${targetId}`);
  const targetKey = targetId === 'any' ? rng.pick(Object.keys(TARGETS)) : targetId;
  const target = TARGETS[targetKey];
  const count = rng.int(4, 6);
  const specs = rng.pickN(SPECIALTIES, count);
  const weights = specs.map((_, i) => (i === 0 ? rng.int(28, 38) : rng.int(10, 22)));
  const totalW = weights.reduce((a, b) => a + b, 0);
  let cuts = weights.map((w) => Math.round((w / totalW) * 100));
  cuts[0] += 100 - cuts.reduce((a, b) => a + b, 0);
  const members = specs.map((spec, i) => {
    const p = makePerson(rng);
    const nick = rng.pick(NICKNAMES.criminal).name;
    return { name: p.full, nickname: nick, specialty: i === 0 ? 'Crew leader' : spec, cut: cuts[i] };
  });
  const crewName = clean(nameInput) || `The ${rng.pick(['Second Shift', 'Quiet Ones', 'Night Ledger', 'Glasshouse', 'Low Tide', 'Paper Kings'])}`;
  const take = rng.int(target.take[0], target.take[1]) * 1000;
  const base = rng.pick(BASES);
  const weak = rng.pick(WEAK_LINKS);
  const place = rng.pick(places(setting));
  return {
    title: crewName,
    kicker: `${target.label} job · ${city(setting)}`,
    lead: target.objective,
    tags: [target.label, `${count} members`, `Est. take $${take.toLocaleString('en-US')}`],
    blocks: [
      { type: 'fields', title: 'The job', rows: [
        { label: 'Target', value: `${target.label} near ${place}` },
        { label: 'Estimated take', value: `$${take.toLocaleString('en-US')}` },
        { label: 'Base of operations', value: cap(base) },
        { label: 'Members', value: String(count) },
      ] },
      { type: 'options', title: 'Crew and cuts (adds to 100%)', items: members.map((m) => ({
        name: `${m.name} “${m.nickname}”`, tag: `${m.cut}%`, note: m.specialty,
      })) },
      { type: 'options', title: 'Four-step plan', items: target.steps.map((s, i) => ({ name: `Step ${i + 1}`, note: s })) },
      { type: 'text', title: 'The weak link', text: weak },
    ],
    short: `${crewName} · ${target.label}`,
    data: { crew: crewName, setting, target: target.label, place, estimatedTake: take, base, members, objective: target.objective, plan: target.steps, weakLink: weak },
  };
}

function CrewTool() {
  const [seed, setSeed] = useState('crew1234');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [target, setTarget] = useState('any');
  const [name, setName] = useState('');
  const sheet = useMemo(() => genCrew(seed, setting, target, name), [seed, setting, target, name]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Target" value={target} onChange={setTarget}
          options={[['any', 'Any'], ...Object.entries(TARGETS).map(([id, t]) => [id, t.label] as [string, string])]} />
      </div>
      <label className="block max-w-sm">
        <span className={labelCls}>Crew name (optional)</span>
        <input className={inputCls} value={name} placeholder="Leave blank and one is generated"
          aria-label="Crew name" onChange={(e) => setName(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="crew" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- full gang ---------------- */

const GANG_TYPES: Record<string, { label: string; styleKey: string; specialty: string[]; vehicles: string[]; signs: string[] }> = {
  street: { label: 'Street gang', styleKey: 'street',
    specialty: ['corner drug trade', 'car theft ring', 'protection on the block', 'chop-shop supply'],
    vehicles: ['lowriders and stolen sedans', 'dirt bikes and a battered van', 'muscle cars in set colours'],
    signs: ['two fingers crossed over the chest', 'a hand sign thrown from car windows', 'colours tied to the left side'] },
  cartel: { label: 'Cartel', styleKey: 'cartel',
    specialty: ['import pipeline', 'money laundering fronts', 'wholesale distribution', 'port corruption'],
    vehicles: ['black SUVs with tinted glass', 'armoured trucks on rural routes', 'speedboats at the marina'],
    signs: ['a saint\u2019s medal worn by every member', 'a single word tattooed on the wrist', 'gold rings with the same stone'] },
  biker: { label: 'Biker MC', styleKey: 'motor',
    specialty: ['gun running', 'meth distribution', 'protection for rural businesses', 'stolen bike export'],
    vehicles: ['choppers in club colours', 'a support van with no plates', 'pickup trucks for runs'],
    signs: ['the patch, earned and never touched', 'a one-percenter diamond', 'club rings on the right hand'] },
  mafia: { label: 'Crime family', styleKey: 'mafia',
    specialty: ['gambling rooms', 'loan sharking', 'union rackets', 'restaurant fronts'],
    vehicles: ['black luxury sedans', 'classic cars kept spotless', 'unmarked town cars'],
    signs: ['a pinky ring for made men', 'a specific knot in the tie', 'never sitting with a back to the door'] },
  smugglers: { label: 'Smugglers', styleKey: 'custom',
    specialty: ['coastal runs', 'tunnel logistics', 'customs bribery', 'air drops'],
    vehicles: ['fast boats with false hulls', 'seaplanes on quiet coves', 'trucks with hidden compartments'],
    signs: ['a compass tattoo pointing home', 'a knot bracelet in crew colours', 'whistling a tune only members know'] },
};
const RIVAL_NAMES = ['the Eastside Kings', 'Los Santos Vagos splinter', 'the Canal Street crew', 'a rival MC chapter', 'the harbour syndicate', 'the old guard who never retired'];
const HANGOUTS_GANG = ['a liquor-store parking lot', 'the back of a barbershop', 'a cul-de-sac with one way in', 'a warehouse by the tracks', 'a beach house nobody owns on paper'];

function genGang(seed: string, setting: Setting, typeId: string, nameInput: string): Sheet {
  const rng = makeRng(`${seed}:gang:${setting}:${typeId}`);
  const key = typeId === 'any' ? rng.pick(Object.keys(GANG_TYPES)) : typeId;
  const type = GANG_TYPES[key];
  const territories = GANG_TERRITORIES[setting === 'leonida' ? 'vc' : 'ls'];
  const turf = rng.pick(territories);
  const ranks = GANG_RANKS[type.styleKey as keyof typeof GANG_RANKS] ?? GANG_RANKS.street;
  const looks = GANG_LOOKS[type.styleKey as keyof typeof GANG_LOOKS] ?? GANG_LOOKS.street;
  const mottos = GANG_MOTTOS[type.styleKey as keyof typeof GANG_MOTTOS] ?? GANG_MOTTOS.street;
  const name = clean(nameInput) || `${turf.area} ${rng.pick(['Soldiers', 'Kings', 'Syndicate', 'Family', 'Collective', 'Brotherhood'])}`;
  const founded = rng.int(1978, 2019);
  const size = rng.int(18, 240);
  const specialty = rng.pick(type.specialty);
  const rival = rng.pick(RIVAL_NAMES);
  const colors = rng.pick(looks);
  const motto = rng.pick(mottos).replace('{territory}', turf.name);
  const roster = Array.from({ length: 6 }, (_, i) => {
    const p = makePerson(rng);
    const alias = rng.pick(ALIASES).name;
    const rank = ranks[Math.min(ranks.length - 1, Math.floor((i / 6) * ranks.length))];
    return { name: `${p.first} “${alias}” ${p.last}`, rank: i === 0 ? ranks[ranks.length - 1] : rank };
  });
  const vehicles = rng.pick(type.vehicles);
  const sign = rng.pick(type.signs);
  const hangout = rng.pick(HANGOUTS_GANG);
  return {
    title: name,
    kicker: `${type.label} · founded ${founded} · ${city(setting)}`,
    lead: `“${motto}”`,
    tags: [type.label, turf.name, `${size} members`],
    blocks: [
      { type: 'fields', title: 'Gang sheet', rows: [
        { label: 'Founded', value: String(founded) }, { label: 'Turf', value: turf.name === turf.area ? turf.name : `${turf.name}, ${turf.area}` },
        { label: 'Size', value: `${size} members` }, { label: 'Specialises in', value: cap(specialty) },
        { label: 'Main rival', value: cap(rival) }, { label: 'Colours / look', value: colors },
        { label: 'Sign', value: cap(sign) }, { label: 'Hangout', value: cap(hangout) },
        { label: 'Vehicles', value: cap(vehicles) }, { label: 'Motto', value: motto },
      ] },
      { type: 'options', title: 'Roster (six of the inner circle)', items: roster.map((r) => ({ name: r.name, tag: r.rank })) },
      { type: 'text', title: 'Rank ladder (ready for job grades)', text: ranks.join(' › ') },
    ],
    short: `${name} · ${type.label}`,
    data: { name, type: type.label, setting, founded, turf, size, specialty, rival, colors, sign, hangout, vehicles, motto, roster, ranks },
  };
}

function GangTool() {
  const [seed, setSeed] = useState('gang1234');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [type, setType] = useState('any');
  const [name, setName] = useState('');
  const sheet = useMemo(() => genGang(seed, setting, type, name), [seed, setting, type, name]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Gang type" value={type} onChange={setType}
          options={[['any', 'Any'], ...Object.entries(GANG_TYPES).map(([id, t]) => [id, t.label] as [string, string])]} />
      </div>
      <label className="block max-w-sm">
        <span className={labelCls}>Gang name (optional)</span>
        <input className={inputCls} value={name} placeholder="Leave blank and one is generated"
          aria-label="Gang name" onChange={(e) => setName(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="gang" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- router ---------------- */

export default function GtaRoleplay2Tools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'gta-character-creator': return <CharacterCreatorTool />;
    case 'gta-character-appearance-generator': return <AppearanceTool />;
    case 'gta-character-quirks-generator': return <QuirksTool />;
    case 'gta-backstory-generator': return <BackstoryTool />;
    case 'gta-crew-generator': return <CrewTool />;
    case 'gta-gang-generator': return <GangTool />;
    default: return null;
  }
}
