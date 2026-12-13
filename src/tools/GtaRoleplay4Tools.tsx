import React, { useMemo, useState } from 'react';
import {
  Seg, SeedRow, ExportRow, SheetView, Recent, useRecent, makeRng, makePerson,
  cap, clean, SETTINGS, labelCls, inputCls,
  type Sheet, type Setting, type Rng,
} from './GtaRoleplayNameTools';
import { WORLDS, ORIGIN_LABELS, ALIASES } from './rpNameData';

/**
 * GTA roleplay scenario variants + full character sheet (batch 84):
 * arrest, crime dispatch, heist, hostage, medical emergency and the
 * all-in-one character generator. Each is the deeper single-purpose
 * version of a gtatools.net roleplay tool (dispatch text, plates,
 * vitals, demands, crew plan, server bio) — distinct from batch 83's
 * general scenario brief. Data banks and text are reimplemented
 * natively with the same seeded RNG, exports and Recent list.
 */

export const RP4_SLUGS = [
  'gta-arrest-scenario-generator',
  'gta-crime-scenario-generator',
  'gta-heist-scenario-generator',
  'gta-hostage-scenario-generator',
  'gta-medical-emergency-generator',
  'gta-character-generator',
];

type Place = { name: string; area: string; type: string; spots: string[] };
const placesOf = (s: Setting): Place[] => WORLDS[s].places as unknown as Place[];
const money = (n: number) => `$${n.toLocaleString('en-US')}`;
const plate = (rng: Rng) => {
  const L = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const pick = () => L[rng.int(0, L.length - 1)];
  return `${pick()}${pick()}${pick()}-${rng.int(100, 999)}`;
};
const VEHICLES = ['black Declasse Granger', 'silver Karin Sultan', 'red Bravado Buffalo', 'white Vapid Stanier', 'grey Ubermacht Oracle', 'blue Dinka Blista', 'matte-black Benefactor Schafter', 'rusty Albany Emperor', 'yellow Pegassi Vacca', 'dark-green Canis Mesa'];
const CLOTHES = ['dark hoodie and jeans', 'a hi-vis vest over work clothes', 'a red tracksuit', 'a suit with no tie', 'a floral shirt and shorts', 'all black with a cap pulled low', 'a delivery uniform', 'a leather jacket and boots'];
const TIMES = ['Dawn', 'Midday', 'Golden hour', 'Just after dark', 'Midnight', '2 AM, streets empty'];

/* ---------------- arrest scenario ---------------- */

const ARREST_TYPES: Record<string, { label: string; charges: string[]; approach: string[]; twist: string[] }> = {
  felony: { label: 'Felony stop', charges: ['Armed robbery (warrant)', 'Aggravated assault', 'Stolen vehicle, armed occupant'],
    approach: ['Units box the vehicle at the light; commands come over the PA, one voice only.', 'The stop is made on a wide, lit stretch with cover on both sides.'],
    twist: ['A second occupant was hidden in the back seat.', 'The plate comes back to a different car entirely.'] },
  warrant: { label: 'Warrant service', charges: ['Felony warrant — failure to appear', 'Warrant — burglary', 'Warrant — weapons offence'],
    approach: ['Knock and announce at the front while a unit covers the rear exit.', 'The team waits for the suspect to step out, then moves together.'],
    twist: ['A relative answers the door and will not say who is inside.', 'The suspect is not home — but his car just pulled up.'] },
  fugitive: { label: 'Fugitive call', charges: ['Escaped custody', 'Fugitive from another county', 'Bail jumper, armed and dangerous'],
    approach: ['A tip puts the fugitive at a known hangout; plain clothes confirm before uniforms move.', 'K9 tracks from the last sighting while units hold a loose perimeter.'],
    twist: ['The tipster is the fugitive\'s ex and may be settling a score.', 'He has a new name, a new look, and a job — and intends to keep all three.'] },
};

function genArrest(seed: string, setting: Setting, typeId: string, compliance: string): Sheet {
  const rng = makeRng(`${seed}:arrest`);
  const type = ARREST_TYPES[typeId];
  const suspect = makePerson(rng);
  const place = rng.pick(placesOf(setting));
  const charge = rng.pick(type.charges);
  const vehicle = rng.pick(VEHICLES);
  const pl = plate(rng);
  const outcome = compliance === 'compliant'
    ? 'Hands up, cuffs on, no injuries — the training-video ending.'
    : compliance === 'runner'
      ? 'A foot chase through two alleys ends at a fence he cannot climb.'
      : 'A tense standoff of shouted commands ends when backup arrives and he gives up.';
  return {
    title: `${type.label}: ${suspect.full}`,
    kicker: `Arrest scenario · ${place.name}, ${WORLDS[setting].city}`,
    lead: `${charge}. ${compliance === 'compliant' ? 'The suspect complies if commands are clear.' : compliance === 'runner' ? 'The suspect runs at the first chance.' : 'The suspect argues, stalls and tests every command.'}`,
    tags: [type.label, charge, place.name],
    blocks: [
      { type: 'fields', title: 'The call', rows: [
        { label: 'Suspect', value: `${suspect.full}, ${rng.int(21, 52)}` },
        { label: 'Charge / warrant', value: charge },
        { label: 'Last seen', value: `${cap(rng.pick(place.spots))}, ${place.name}` },
        { label: 'Vehicle', value: `${cap(vehicle)}, plate ${pl}` },
        { label: 'Wearing', value: cap(rng.pick(CLOTHES)) },
        { label: 'Time', value: rng.pick(TIMES) },
      ] },
      { type: 'bullets', title: 'Roles to fill', items: ['Lead officer (commands)', 'Cover officer', 'Suspect', 'Second unit / transport', 'Bystander with a phone'] },
      { type: 'text', title: 'The approach', text: rng.pick(type.approach) },
      { type: 'bullets', title: 'Phases', items: [
        '1. Confirm identity and warrant before contact',
        '2. One voice gives commands; hands visible at all times',
        '3. Cuff, search incident to arrest, read rights on camera',
        '4. Search the vehicle only with cause or consent — say which, out loud',
        '5. Transport, book, log evidence with photos',
      ] },
      { type: 'text', title: 'The twist', text: rng.pick(type.twist) },
      { type: 'text', title: 'How it ends', text: outcome },
      { type: 'bullets', title: 'Evidence to log', items: rng.pickN(['Bodycam footage, unedited', 'Contraband photographed in place', 'The warrant paperwork', 'A phone seized and bagged', 'Witness names taken before they drift away'], 3) },
      { type: 'text', title: 'Fair-play notes', text: 'Police: announce clearly, give real time to comply, and let the suspect roleplay fear or defiance. Suspect: react to commands, do not power-game an escape, and remember a good arrest scene beats a cheap getaway.' },
    ],
    short: `${type.label} — ${suspect.full}`,
    data: { type: type.label, suspect: suspect.full, charge, location: place.name, vehicle, plate: pl, compliance, outcome },
  };
}

function ArrestTool() {
  const [seed, setSeed] = useState('arrest1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [type, setType] = useState('felony');
  const [compliance, setCompliance] = useState('compliant');
  const sheet = useMemo(() => genArrest(seed, setting, type, compliance), [seed, setting, type, compliance]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Arrest type" value={type} onChange={setType}
          options={Object.entries(ARREST_TYPES).map(([id, t]) => [id, t.label] as [string, string])} />
      </div>
      <Seg label="Suspect behaviour" value={compliance} onChange={setCompliance}
        options={[['compliant', 'Compliant'], ['argues', 'Argues / stalls'], ['runner', 'Runs']]} />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="arrest-scenario" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- crime dispatch ---------------- */

const CRIME_TYPES: Record<string, { label: string; code: string; what: string[]; evidence: string[] }> = {
  robbery: { label: 'Armed robbery', code: '211', what: ['Two masked men hit the register and fled on foot toward the alley.', 'A gunman took the till and a customer\'s phone.'],
    evidence: ['Shell casing by the counter', 'A dropped glove', 'CCTV still of the getaway car'] },
  shooting: { label: 'Shots fired', code: '245', what: ['Multiple shots from a moving car; one person down, condition unknown.', 'An argument outside the bar ended in gunfire; shooter fled.'],
    evidence: ['Casings across the pavement', 'A blood trail to the alley', 'A witness who filmed it all'] },
  carjacking: { label: 'Carjacking', code: '215', what: ['Driver pulled out at the lights; car taken toward the highway.', 'Valet handed the keys to the wrong man — armed.'],
    evidence: ['Victim\'s phone still in the car', 'Fingerprints on the door handle', 'Traffic camera at the junction'] },
  burglary: { label: 'Burglary in progress', code: '459', what: ['Alarm trip and a smashed rear window; movement inside.', 'Neighbour reports two men loading a van at a dark house.'],
    evidence: ['Pry marks on the frame', 'A dropped crowbar', 'Van tyre tracks in the drive'] },
  drugs: { label: 'Drug deal', code: 'HS11350', what: ['Hand-to-hand deals from a parked car, steady stream of buyers.', 'A meet behind the warehouse, two cars, engines running.'],
    evidence: ['Baggies in the centre console', 'A burner phone with price lists', 'Cash in small bills, banded'] },
};

function genCrime(seed: string, setting: Setting, typeId: string, priority: string): Sheet {
  const rng = makeRng(`${seed}:crime`);
  const type = CRIME_TYPES[typeId];
  const place = rng.pick(placesOf(setting));
  const spot = rng.pick(place.spots);
  const vehicle = rng.pick(VEHICLES);
  const pl = plate(rng);
  const unit = `${rng.pick(['Adam', 'Boy', 'Charles', 'David'])}-${rng.int(1, 19)}`;
  const suspects = Array.from({ length: rng.int(1, 3) }, (_v, i) => ({
    name: `Suspect ${i + 1}`,
    note: `${rng.pick(CLOTHES)}, ${rng.pick(['mask pulled down as he ran', 'tattoo on the left hand', 'limping slightly', 'carrying a duffel bag', 'shouting into a phone'])}`,
  }));
  const witnesses = Array.from({ length: 2 }, () => {
    const p = makePerson(rng);
    return { name: p.full, note: rng.pick(['Saw the car, not the faces', 'Filmed it — will share if asked nicely', 'Knows one suspect by street name', 'Too shaken for a statement yet', 'Heard everything, saw nothing']) };
  });
  const radio = `"${unit}, respond Code ${priority === 'high' ? '3' : '2'} to a ${type.code}, ${type.label.toLowerCase()}, at ${spot}, ${place.name}. Suspects fled in a ${vehicle}, plate ${pl}. ${priority === 'high' ? 'Weapon seen — approach with caution.' : 'No weapon seen. Handle and advise.'}"`;
  return {
    title: `${type.code} — ${type.label} in ${place.name}`,
    kicker: `Crime dispatch · ${WORLDS[setting].city} · ${priority === 'high' ? 'High priority' : 'Standard priority'}`,
    lead: rng.pick(type.what),
    tags: [type.label, `Code ${type.code}`, place.name, pl],
    blocks: [
      { type: 'text', title: 'The radio call', text: radio },
      { type: 'fields', title: 'Dispatch details', rows: [
        { label: 'Location', value: `${cap(spot)}, ${place.name} (${place.area})` },
        { label: 'Getaway vehicle', value: `${cap(vehicle)}, plate ${pl}` },
        { label: 'Direction of travel', value: rng.pick(['Toward the highway', 'North, against traffic briefly', 'Into the side streets', 'Toward the water', 'Unknown — witnesses disagree']) },
        { label: 'Time', value: rng.pick(TIMES) },
        { label: 'Responding unit', value: unit },
      ] },
      { type: 'options', title: 'Suspects', items: suspects },
      { type: 'options', title: 'Witnesses', items: witnesses },
      { type: 'bullets', title: 'Evidence at scene', items: type.evidence },
      { type: 'text', title: 'Escalation', text: rng.pick([
        'A second call reports the same car two blocks away, driving slowly.',
        'One suspect is recognised: a local with a warrant and a known address.',
        'The victim\'s story changes in one detail that matters.',
        'A crowd gathers and someone starts livestreaming the officers.',
      ]) },
      { type: 'bullets', title: 'Response plan', items: [
        'First unit: scene safety, victim, witness names',
        'Second unit: area check for the vehicle and plate',
        'Broadcast the plate and descriptions city-wide',
        'Photograph evidence before anything is moved',
      ] },
    ],
    short: `${type.code} ${type.label} — ${place.name}`,
    data: { code: type.code, type: type.label, location: place.name, spot, vehicle, plate: pl, unit, radio, priority },
  };
}

function CrimeTool() {
  const [seed, setSeed] = useState('crime1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [type, setType] = useState('robbery');
  const [priority, setPriority] = useState('high');
  const sheet = useMemo(() => genCrime(seed, setting, type, priority), [seed, setting, type, priority]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Crime type" value={type} onChange={setType}
          options={Object.entries(CRIME_TYPES).map(([id, t]) => [id, t.label] as [string, string])} />
      </div>
      <Seg label="Priority" value={priority} onChange={setPriority}
        options={[['high', 'High — weapon seen'], ['standard', 'Standard']]} />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="crime-scenario" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- heist scenario ---------------- */

const HEIST_TARGETS: Record<string, { label: string; take: [number, number]; inside: string[]; complication: string[] }> = {
  bank: { label: 'Bank branch', take: [40000, 180000], inside: ['Tellers and a manager with the vault timer code', 'A guard who is braver than his pay grade'],
    complication: ['The vault is on a time lock with nine minutes left.', 'A customer is an off-duty officer.'] },
  jewelry: { label: 'Jewelry store', take: [60000, 300000], inside: ['Glass cases, a silent alarm under the counter', 'The owner\'s son doing inventory in the back'],
    complication: ['Half the stock is fake and the real pieces are tagged.', 'The street outside is closed for a parade.'] },
  armored: { label: 'Armored truck', take: [80000, 400000], inside: ['Two guards, one in the cab at all times', 'Cash cassettes that dye the money if forced'],
    complication: ['The route changed today; the truck is ten minutes early.', 'A second truck is following at a distance.'] },
  warehouse: { label: 'Warehouse stash', take: [30000, 150000], inside: ['Crates of product and a ledger worth more than both', 'Two lookouts and a dog'],
    complication: ['The stash belongs to a crew that will come looking.', 'The ledger names a police informant.'] },
};

function genHeist(seed: string, setting: Setting, targetId: string, approach: string): Sheet {
  const rng = makeRng(`${seed}:heist`);
  const target = HEIST_TARGETS[targetId];
  const place = rng.pick(placesOf(setting));
  const take = rng.int(target.take[0] / 1000, target.take[1] / 1000) * 1000;
  const roles = ['Crew leader', 'Driver', approach === 'quiet' ? 'Hacker / lock man' : 'Second gunman', 'Lookout'].map((role) => {
    const p = makePerson(rng);
    return { name: `${p.full} — ${role}`, note: rng.pick(['Calm, done this before', 'Nervous, first big job', 'Owes the leader money', 'Only here for the cut', 'Has a record and a temper']) };
  });
  const escapeCar = rng.pick(VEHICLES);
  return {
    title: `The ${place.name} ${target.label} Job`,
    kicker: `Heist brief · ${approach === 'quiet' ? 'Quiet approach' : 'Loud approach'} · ${WORLDS[setting].city}`,
    lead: `Estimated take ${money(take)}. ${approach === 'quiet' ? 'In and out before anyone knows — that is the plan.' : 'Fast, loud, gone before the cordon — that is the plan.'}`,
    tags: [target.label, approach === 'quiet' ? 'Quiet' : 'Loud', `Take ~${money(take)}`],
    blocks: [
      { type: 'fields', title: 'The hit', rows: [
        { label: 'Target', value: `${target.label} — ${cap(rng.pick(place.spots))}, ${place.name}` },
        { label: 'Estimated take', value: money(take) },
        { label: 'Window', value: rng.pick(['Shift change, 6 PM', 'Lunch hour, skeleton staff', 'Closing time, tills full', 'Delivery day, back door propped']) },
        { label: 'Inside', value: rng.pick(target.inside) },
      ] },
      { type: 'options', title: 'The crew', items: roles },
      { type: 'bullets', title: 'The plan', items: approach === 'quiet' ? [
        'Case the cameras for two days; note the blind spot',
        'Enter in ones and twos, ten minutes apart',
        'Control the room quietly; phones in a bag',
        'Two minutes inside, hard limit',
        'Walk out separately; meet at the switch car',
      ] : [
        'Block the street with a stolen van',
        'In loud, everyone down, one voice giving orders',
        'Grab, bag, ninety seconds — no speeches',
        'Out the back to the waiting car',
        'Switch cars twice before splitting up',
      ] },
      { type: 'fields', title: 'The escape', rows: [
        { label: 'Getaway car', value: `${cap(escapeCar)}, plate ${plate(rng)} (stolen)` },
        { label: 'Switch point', value: cap(rng.pick(placesOf(setting)).spots[0]) },
        { label: 'Heat', value: rng.pick(['Roadblocks on the bridges', 'Helicopter within five minutes', 'Every unit in the district responding', 'Slow response — shift change']) },
      ] },
      { type: 'text', title: 'The complication', text: rng.pick(target.complication) },
      { type: 'fields', title: 'Two endings', rows: [
        { label: 'Best ending', value: `Clean getaway, ${money(take)} split four ways, nobody hurt.` },
        { label: 'Worst ending', value: 'A standoff, a breach, and names on the evening news.' },
      ] },
      { type: 'bullets', title: 'Evidence left behind', items: rng.pickN(['Dye packs in the cash', 'A burner phone in the car', 'Tyre tracks at the switch point', 'A mask dropped in the alley', 'CCTV of one uncovered face'], 3) },
      { type: 'text', title: 'Notes for both sides', text: 'Crew: stick to the clock and give hostages a scene, not a beating. Police: contain and negotiate — the money is insured, the people are not.' },
    ],
    short: `${place.name} ${target.label} job`,
    data: { target: target.label, location: place.name, approach, take, crew: roles.map((r) => r.name) },
  };
}

function HeistTool() {
  const [seed, setSeed] = useState('heist1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [target, setTarget] = useState('bank');
  const [approach, setApproach] = useState('quiet');
  const sheet = useMemo(() => genHeist(seed, setting, target, approach), [seed, setting, target, approach]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Target" value={target} onChange={setTarget}
          options={Object.entries(HEIST_TARGETS).map(([id, t]) => [id, t.label] as [string, string])} />
      </div>
      <Seg label="Approach" value={approach} onChange={setApproach}
        options={[['quiet', 'Quiet'], ['loud', 'Loud']]} />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="heist-scenario" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- hostage scenario ---------------- */

const HOSTAGE_TYPES: Record<string, { label: string; setup: string[]; demands: string[] }> = {
  barricade: { label: 'Barricaded suspect', setup: ['A robbery went wrong and the door locked behind them.', 'A man with a warrant barricaded himself with his family inside.'],
    demands: ['A car with a full tank and no tracker', 'To talk to his brother before anyone moves', 'Food, water and one hour of no sirens'] },
  crisis: { label: 'Crisis / jumper', setup: ['A person in crisis on a rooftop, crowd gathering below.', 'An armed, distraught man in a parking structure, talking to nobody.'],
    demands: ['To be left alone', 'To speak to one specific person', 'For the cameras to go away'] },
  ransom: { label: 'Ransom kidnapping', setup: ['A business owner\'s daughter taken from the parking lot.', 'A crew member held over a debt that tripled overnight.'],
    demands: [`${money(250000)} in unmarked bills`, 'A prisoner released by midnight', 'The debt forgiven and a public apology'] },
};

function genHostage(seed: string, setting: Setting, typeId: string): Sheet {
  const rng = makeRng(`${seed}:hostage`);
  const type = HOSTAGE_TYPES[typeId];
  const place = rng.pick(placesOf(setting));
  const taker = makePerson(rng);
  const negotiator = makePerson(rng);
  const hostages = Array.from({ length: rng.int(1, 4) }, () => {
    const p = makePerson(rng);
    return { name: p.full, note: rng.pick(['Calm, keeping others calm', 'Needs medication within the hour', 'Filming secretly', 'Knows the taker personally', 'Panicking quietly']) };
  });
  return {
    title: `${type.label} — ${place.name}`,
    kicker: `Hostage scenario · ${WORLDS[setting].city}`,
    lead: rng.pick(type.setup),
    tags: [type.label, place.name, `${hostages.length} hostage${hostages.length > 1 ? 's' : ''}`],
    blocks: [
      { type: 'fields', title: 'The scene', rows: [
        { label: 'Location', value: `${cap(rng.pick(place.spots))}, ${place.name}` },
        { label: 'Hostage taker', value: `${taker.full}, ${rng.int(24, 55)}` },
        { label: 'Negotiator', value: negotiator.full },
        { label: 'Deadline given', value: rng.pick(['One hour', 'By dark', 'Midnight', 'No deadline — yet']) },
        { label: 'Time', value: rng.pick(TIMES) },
      ] },
      { type: 'options', title: 'Hostages', items: hostages },
      { type: 'bullets', title: 'Demands', items: rng.pickN(type.demands, Math.min(2, type.demands.length)) },
      { type: 'bullets', title: 'Roles to fill', items: ['Hostage taker', 'Lead hostage', 'Negotiator (one voice)', 'SWAT lead', 'Medic on standby', 'Family member outside'] },
      { type: 'bullets', title: 'Complications', items: rng.pickN([
        'A hostage needs medication — a door opens, briefly',
        'A streamer is broadcasting the police positions',
        'Someone inside is hurt and it is getting worse',
        'The taker\'s phone dies mid-negotiation',
        'A relative arrives and tries to rush the door',
        'A sound inside is mistaken for a shot',
      ], 3) },
      { type: 'fields', title: 'Two endings', rows: [
        { label: 'Best ending', value: 'Everyone walks out; the taker surrenders to the negotiator by name.' },
        { label: 'Worst ending', value: 'A breach under fire and a hospital waiting room full of families.' },
      ] },
      { type: 'text', title: 'How to play it', text: 'Negotiator: one voice, slow everything down, trade small things for time. Taker: hostages are leverage only while unharmed; every demand should buy an exit. Hostages: be people, not props — names, fears, small talk.' },
    ],
    short: `${type.label} — ${place.name}`,
    data: { type: type.label, location: place.name, taker: taker.full, negotiator: negotiator.full, hostages: hostages.map((h) => h.name) },
  };
}

function HostageTool() {
  const [seed, setSeed] = useState('hostage1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [type, setType] = useState('barricade');
  const sheet = useMemo(() => genHostage(seed, setting, type), [seed, setting, type]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Situation" value={type} onChange={setType}
          options={Object.entries(HOSTAGE_TYPES).map(([id, t]) => [id, t.label] as [string, string])} />
      </div>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="hostage-scenario" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- medical emergency ---------------- */

const MED_TYPES: Record<string, { label: string; complaint: string[]; findings: string[]; care: string[]; play: string }> = {
  crash: { label: 'Vehicle crash', complaint: ['Two-car collision, driver trapped by the dash', 'Motorcycle down, rider conscious and angry'],
    findings: ['Seatbelt bruising across the chest', 'A deformed wrist, pulse present', 'Glass cuts, no major bleeding'],
    care: ['Scene safety and traffic control first', 'C-spine precautions before moving', 'Splint, oxygen, rapid transport'],
    play: 'Play pain honestly: guard the injury, answer slowly, and let treatment change how you feel.' },
  overdose: { label: 'Overdose', complaint: ['Found unresponsive in a parked car', 'Collapsed at a party; friends called, then scattered'],
    findings: ['Pinpoint pupils, slow breathing', 'Needle marks, fresh and old', 'A pill bottle with no label'],
    care: ['Airway and breathing before anything', 'Naloxone if opioid signs, then monitor', 'Do not leave them alone — it wears off'],
    play: 'Wake up confused and embarrassed, not heroic. Refusing transport is a scene, not a win.' },
  gunshot: { label: 'Gunshot wound', complaint: ['Single GSW to the leg, bleeding controlled by a bystander', 'GSW to the abdomen, shooter gone'],
    findings: ['Entry wound, no exit found', 'Pale, sweaty, pulse racing', 'Blood loss estimated at half a litre'],
    care: ['Tourniquet high and tight for limb bleeding', 'Keep warm, nothing by mouth', 'Scoop and run — surgery is the treatment'],
    play: 'Shock creeps in: answers get shorter, hands shake. Let the medics work; fear is good RP.' },
  fall: { label: 'Fall from height', complaint: ['Fell from a second-floor balcony onto concrete', 'Scaffold collapse at a building site'],
    findings: ['Pain in the lower back, legs moving', 'A fractured ankle, swelling fast', 'Dazed, repeating questions'],
    care: ['Do not move without spinal precautions', 'Check pelvis and long bones', 'Neuro checks every few minutes'],
    play: 'You do not remember the fall. That gap is the most realistic part — keep it.' },
  cardiac: { label: 'Cardiac arrest', complaint: ['Collapsed in the gym, CPR in progress by staff', 'Found down at home; spouse called it in'],
    findings: ['No pulse, agonal gasps', 'AED attached, one shock advised', 'History of heart trouble, per family'],
    care: ['Compressions hard and fast, minimal pauses', 'AED as soon as it arrives', 'Airway, access, transport with CPR ongoing'],
    play: 'If you come back, come back slowly: confused, weak, and missing time. Nobody walks this off.' },
};

function genMedical(seed: string, setting: Setting, typeId: string, severity: string): Sheet {
  const rng = makeRng(`${seed}:medical`);
  const type = MED_TYPES[typeId];
  const place = rng.pick(placesOf(setting));
  const patient = makePerson(rng);
  const age = rng.int(19, 74);
  const vitals = severity === 'critical'
    ? { bp: `${rng.int(70, 90)}/${rng.int(40, 55)}`, hr: rng.int(120, 145), rr: rng.int(26, 34), spo2: rng.int(82, 90), gcs: rng.int(7, 11) }
    : severity === 'serious'
      ? { bp: `${rng.int(95, 115)}/${rng.int(60, 75)}`, hr: rng.int(100, 120), rr: rng.int(20, 26), spo2: rng.int(91, 95), gcs: rng.int(12, 14) }
      : { bp: `${rng.int(115, 130)}/${rng.int(70, 85)}`, hr: rng.int(75, 95), rr: rng.int(14, 19), spo2: rng.int(96, 99), gcs: 15 };
  const unit = `Medic ${rng.int(1, 24)}`;
  return {
    title: `${type.label} — ${place.name}`,
    kicker: `EMS call · ${severity === 'critical' ? 'Critical' : severity === 'serious' ? 'Serious' : 'Stable'} · ${WORLDS[setting].city}`,
    lead: rng.pick(type.complaint) + '.',
    tags: [type.label, severity, place.name],
    blocks: [
      { type: 'text', title: 'The dispatch', text: `"${unit}, respond to ${rng.pick(place.spots)}, ${place.name}, for a ${type.label.toLowerCase()}. Patient is ${age} years old. ${severity === 'critical' ? 'Fire and police en route; stage until cleared if needed.' : 'Caller is on scene and will flag you down.'}"` },
      { type: 'fields', title: 'The patient', rows: [
        { label: 'Name', value: `${patient.full}, ${age}` },
        { label: 'Found', value: cap(rng.pick(['on the ground, bystanders around', 'sitting against a wall, pale', 'in the driver\'s seat, door open', 'on a bench, a stranger holding their hand'])) },
        { label: 'Allergies', value: rng.pick(['None known', 'Penicillin — wears a bracelet', 'Unknown; wallet has no card']) },
        { label: 'History', value: rng.pick(['Nothing on file', 'Asthma since childhood', 'Old injury, same side', 'Diabetic, insulin in pocket']) },
      ] },
      { type: 'fields', title: 'Vitals', rows: [
        { label: 'Blood pressure', value: `${vitals.bp} mmHg` },
        { label: 'Heart rate', value: `${vitals.hr} bpm` },
        { label: 'Respirations', value: `${vitals.rr}/min` },
        { label: 'SpO2', value: `${vitals.spo2}%` },
        { label: 'GCS', value: `${vitals.gcs} / 15` },
      ] },
      { type: 'bullets', title: 'Findings', items: rng.pickN(type.findings, 2) },
      { type: 'bullets', title: 'What good care looks like', items: type.care },
      { type: 'text', title: 'Playing the patient', text: type.play },
      { type: 'fields', title: 'Transport & handover', rows: [
        { label: 'Destination', value: rng.pick(['County General, trauma bay', 'Pillbox Hill Medical', 'Nearest ED, lights and sirens', 'Nearest ED, routine']) },
        { label: 'Handover line', value: `"${age}-year-old, ${type.label.toLowerCase()}, vitals as charted, ${severity} on arrival."` },
      ] },
    ],
    short: `${type.label} — ${patient.full}`,
    data: { type: type.label, severity, location: place.name, patient: patient.full, age, vitals },
  };
}

function MedicalTool() {
  const [seed, setSeed] = useState('medical1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [type, setType] = useState('crash');
  const [severity, setSeverity] = useState('serious');
  const sheet = useMemo(() => genMedical(seed, setting, type, severity), [seed, setting, type, severity]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Call type" value={type} onChange={setType}
          options={Object.entries(MED_TYPES).map(([id, t]) => [id, t.label] as [string, string])} />
      </div>
      <Seg label="Severity" value={severity} onChange={setSeverity}
        options={[['stable', 'Stable'], ['serious', 'Serious'], ['critical', 'Critical']]} />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="medical-emergency" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- full character ---------------- */

const CHAR_JOBS = ['Tow truck driver', 'Bartender', 'Mechanic', 'Taxi driver', 'Real estate agent', 'Security guard', 'Fishing charter deckhand', 'Tattoo artist', 'Used car salesman', 'Nightclub bouncer', 'Food truck owner', 'Parole officer'];
const CHAR_TRAITS = ['loyal to a fault', 'quick with a joke under pressure', 'meticulous about money', 'generous when flush, vanish when broke', 'remembers every favour', 'calm in chaos, bored in peace', 'proud, hates asking for help', 'charming with strangers, blunt with friends'];
const CHAR_FLAWS = ['gambling debts', 'a temper that costs jobs', 'cannot leave a dare alone', 'drinks when the shift ends, then keeps going', 'trusts the wrong people fast', 'lies about small things for no reason'];
const CHAR_VOICES = ['Slow drawl, long pauses', 'Fast talker, hands always moving', 'Quiet until it matters', 'Formal, old-fashioned manners', 'Slang-heavy, code-switches at work', 'Dry sarcasm as a first language'];
const CHAR_LOOKS = ['Scar through one eyebrow', 'Sleeve tattoo, unfinished', 'Always in the same worn jacket', 'Gold tooth, quick grin', 'Buzz cut and a broken nose, twice', 'Immaculate nails, scuffed boots'];
const CHAR_GOALS = ['Buy the business they work for', 'Get a sibling out of the life', 'Own a house with a yard, legitimately', 'Be somebody the block respects', 'Pay off the debt and disappear for a year', 'Open a shop with their name on it'];
const CHAR_SECRETS = ['Witnessed a crime and said nothing', 'A second family in another state', 'Stole from an employer who trusts them', 'Informant once, years ago, still ashamed', 'The degree on the wall is fake', 'Owes a crew more than money'];
const CHAR_HOOKS = ['An old friend arrives with a job and a warning', 'A debt collector starts being polite, which is worse', 'Someone from the past recognises them in public', 'A chance at legit money needs one dirty favour first', 'Their workplace is about to be sold to criminals'];

function genCharacter(seed: string, setting: Setting, gender: string, origin: string, nameInput: string): Sheet {
  const rng = makeRng(`${seed}:character`);
  const person = makePerson(rng, { gender, origin });
  const alias = rng.pick(ALIASES as unknown as Array<{ name: string }>);
  const typed = clean(nameInput);
  const full = typed || person.full;
  const first = full.split(' ')[0];
  const age = rng.int(21, 58);
  const place = rng.pick(placesOf(setting));
  const job = rng.pick(CHAR_JOBS);
  const traits = rng.pickN(CHAR_TRAITS, 3);
  const flaw = rng.pick(CHAR_FLAWS);
  const goal = rng.pick(CHAR_GOALS);
  const secret = rng.pick(CHAR_SECRETS);
  const contacts = Array.from({ length: 3 }, () => {
    const p = makePerson(rng);
    return { name: p.full, note: rng.pick(['Cousin — bail money and bad advice', 'Old boss — still owes a favour', 'Neighbour — sees everything', 'Ex — complicated, useful', 'Fixer — introductions for a price', 'Friend from school — now a cop']) };
  });
  const bio = `${full}, ${age}, ${job.toLowerCase()} in ${place.name}. ${cap(traits[0])}, ${traits[1]}. Wants one thing: ${goal.charAt(0).toLowerCase()}${goal.slice(1)}. New in the city / back after years away — open to work, trouble and regulars.`;
  return {
    title: typed ? full : `${person.first} "${alias.name}" ${person.last}`,
    kicker: `${ORIGIN_LABELS[person.origin]} · ${age} · ${place.name}, ${WORLDS[setting].city}`,
    lead: `${job}. ${cap(traits[0])}; ${flaw}.`,
    tags: [job, place.name, `${age} years old`],
    blocks: [
      { type: 'fields', title: 'Basics', rows: [
        { label: 'Name', value: full },
        { label: 'Street name', value: alias.name },
        { label: 'Age', value: String(age) },
        { label: 'Background', value: ORIGIN_LABELS[person.origin] },
        { label: 'Home turf', value: `${place.name} (${place.area})` },
        { label: 'Job', value: job },
      ] },
      { type: 'fields', title: 'Looks & voice', rows: [
        { label: 'Look', value: rng.pick(CHAR_LOOKS) },
        { label: 'Usual clothes', value: cap(rng.pick(CLOTHES)) },
        { label: 'Voice', value: rng.pick(CHAR_VOICES) },
      ] },
      { type: 'bullets', title: 'Personality', items: [...traits.map(cap), `Flaw: ${flaw}`] },
      { type: 'text', title: 'Backstory', text: `${first} grew up ${rng.pick(['two streets from where they live now and never really left', 'in a small town and came to the city with one bag', 'around the docks, where every family had a side business', 'in a house that was always full and always loud'])}. ${rng.pick(['A stretch inside / a close call / a funeral', 'Losing the family business', 'One bad year of debts', 'Watching a friend get rich the wrong way'])} changed the plan. Now ${first} works as a ${job.toLowerCase()} in ${place.name}, known at ${rng.pick(place.spots)}, and is quietly working toward one goal.` },
      { type: 'fields', title: 'Goal & secret', rows: [
        { label: 'Goal', value: goal },
        { label: 'Secret', value: secret },
      ] },
      { type: 'options', title: 'Contacts', items: contacts },
      { type: 'bullets', title: 'Scene hooks', items: rng.pickN(CHAR_HOOKS, 3) },
      { type: 'text', title: 'Server bio (copy-ready)', text: bio },
    ],
    short: full,
    data: { name: full, alias: alias.name, age, background: ORIGIN_LABELS[person.origin], turf: place.name, job, traits, flaw, goal, secret, contacts: contacts.map((c) => c.name), bio },
  };
}

function CharacterTool() {
  const [seed, setSeed] = useState('character1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [gender, setGender] = useState('any');
  const [origin, setOrigin] = useState('any');
  const [name, setName] = useState('');
  const sheet = useMemo(() => genCharacter(seed, setting, gender, origin, name), [seed, setting, gender, origin, name]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Gender" value={gender} onChange={setGender}
          options={[['any', 'Any'], ['male', 'Male'], ['female', 'Female']]} />
      </div>
      <Seg label="Background" value={origin} onChange={setOrigin}
        options={[['any', 'Any'], ...Object.entries(ORIGIN_LABELS).map(([id, label]) => [id, label] as [string, string])]} />
      <label className="block max-w-sm">
        <span className={labelCls}>Character name (optional)</span>
        <input className={inputCls} value={name} placeholder="Leave blank and one is generated"
          aria-label="Character name" onChange={(e) => setName(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="character" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- router ---------------- */

export default function GtaRoleplay4Tools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'gta-arrest-scenario-generator': return <ArrestTool />;
    case 'gta-crime-scenario-generator': return <CrimeTool />;
    case 'gta-heist-scenario-generator': return <HeistTool />;
    case 'gta-hostage-scenario-generator': return <HostageTool />;
    case 'gta-medical-emergency-generator': return <MedicalTool />;
    case 'gta-character-generator': return <CharacterTool />;
    default: return null;
  }
}
