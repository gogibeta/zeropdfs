import React, { useMemo, useState } from 'react';
import {
  Seg, SeedRow, ExportRow, SheetView, Recent, useRecent, makeRng, makePerson,
  cap, clean, SETTINGS, labelCls, inputCls, btnCls, btnOff,
  type Sheet, type Setting, type Rng,
} from './GtaRoleplayNameTools';
import { WORLDS } from './rpNameData';
import { downloadBlob } from '../lib/sanitize';

/**
 * GTA roleplay job / mission / script / phone tools (batch 86):
 * job builder, mission creator, script planner, phone contact
 * generator (with .vcf export) and text message generator. Inputs
 * and output structure follow the gtatools.net roleplay tools in the
 * CLI download (industry, mission type + difficulty, genre, contact
 * role, text tone); wording and data banks are reimplemented
 * natively with the shared seeded RNG, sheet UI, copy/.txt/.md/JSON
 * exports and Recent list. Paid AI modes on the source are not
 * reproduced.
 */

export const RP6_SLUGS = [
  'gta-job-builder',
  'gta-mission-creator',
  'gta-script-planner',
  'gta-phone-contact-generator',
  'gta-text-message-generator',
];

type Place = { name: string; area: string; type: string; spots: string[] };
const placesOf = (s: Setting): Place[] => WORLDS[s].places as unknown as Place[];
const money = (n: number) => `$${n.toLocaleString('en-US')}`;

function TextField({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder: string;
}) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      <input className={inputCls} value={value} placeholder={placeholder}
        aria-label={label} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/* ---------------- job builder ---------------- */

const INDUSTRIES: Record<string, { label: string; roles: string[]; employers: string[]; duties: string[]; uniform: string[]; requirements: string[]; perks: string[]; offRecord: string[]; pay: [number, number] }> = {
  food: { label: 'Food & bar', roles: ['Line Cook', 'Bartender', 'Server', 'Barista', 'Prep Cook'],
    employers: ['The Salty Anchor', 'Burger Shot — Downtown', 'Bean Machine Coffee', 'The Vanilla Unicorn Kitchen', 'Cluckin\' Bell Express'],
    duties: ['Run the pass during dinner rush and keep ticket times under twelve minutes', 'Open and close the bar, count the till with a second staff member', 'Take orders, run food and keep regulars\' usuals memorised', 'Prep station stocked before service; label and date everything'],
    uniform: ['Black shirt, apron provided, non-slip shoes', 'Branded tee and cap; apron for kitchen shifts', 'Smart black, name badge on the left'],
    requirements: ['Food handler card (or get one in your first week)', 'Can stay polite when the kitchen is three tickets behind', 'Weekend availability — that is when the money is'],
    perks: ['Free staff meal every shift', 'Tips split nightly, cash', 'Discount for friends on quiet nights'],
    offRecord: ['The owner pays cash on Fridays and does not ask about the name on your ID', 'There is a back door that is never locked; nobody mentions who uses it after close', 'Health inspector comes the first Tuesday of the month — be spotless that day'],
    pay: [16, 24] },
  auto: { label: 'Auto', roles: ['Mechanic', 'Tow Driver', 'Parts Runner', 'Detailer', 'Service Advisor'],
    employers: ['Los Santos Customs', 'Benny\'s Original Motor Works', 'Auto Exotic', 'Hayes Auto Body', 'Premium Deluxe Motorsport'],
    duties: ['Diagnose, quote and repair — no work starts without the customer signing off', 'Recover impounded and broken-down vehicles across the county', 'Keep the parts cage counted; every panel in or out gets logged', 'Full details to showroom standard, interiors included'],
    uniform: ['Coveralls provided, steel-toe boots required', 'Shop polo and work trousers; gloves and eye protection in the bay'],
    requirements: ['Own basic tool kit (specialist tools are in the shop)', 'Clean driving licence for road tests and recoveries', 'No joyriding customer cars — one strike and you are out'],
    perks: ['Use of a lift for your own car on Sundays', 'Parts at trade price', 'Overtime paid at time-and-a-half'],
    offRecord: ['Cash jobs after hours are split 60/40 with the shop and never written up', 'Some cars arrive with plates that do not match the VIN — you saw nothing', 'The boss will vouch for you with the police if you keep your mouth shut about the yard'],
    pay: [20, 34] },
  docks: { label: 'Docks', roles: ['Longshoreman', 'Crane Operator', 'Forklift Driver', 'Gate Clerk', 'Deckhand'],
    employers: ['Port of Los Santos Authority', 'Merryweather Logistics', 'Bilgeco Shipping', 'Elysian Island Terminals'],
    duties: ['Load and unload containers to the manifest — counts must match', 'Operate the crane under the signalman\'s direction only', 'Move pallets between berth and warehouse; log every move', 'Check seals and paperwork at the gate; turn away anything unsealed'],
    uniform: ['Hi-vis vest, hard hat and steel-toes at all times on the quay', 'Company overalls; gloves provided'],
    requirements: ['Forklift ticket for driving roles (training offered)', 'Physically fit — this is heavy work in all weather', 'Background check for the secure zone pass'],
    perks: ['Union rates with night-shift premium', 'Canteen meals at cost', 'Overtime whenever a ship is late, which is often'],
    offRecord: ['Certain containers are never opened and never counted — the foreman handles those himself', 'A man in a suit pays the night crew extra to be somewhere else for one hour', 'If customs asks, the seal was intact when it arrived. It always was.'],
    pay: [22, 38] },
  tourism: { label: 'Tourism', roles: ['Tour Guide', 'Boat Crew', 'Rental Agent', 'Concierge', 'Lifeguard'],
    employers: ['Vespucci Beach Rentals', 'Leonida Keys Boat Tours', 'The Richman Hotel', 'Del Perro Pier Attractions'],
    duties: ['Run the two-hour city tour twice daily; keep the group together and smiling', 'Crew the tour boat: lines, safety briefing, headcount before departure', 'Rent bikes, boards and boats; deposits taken and damage photographed', 'Answer anything a guest asks, or find someone who can'],
    uniform: ['Bright company shirt so guests can find you', 'Hotel uniform, pressed; name badge always on'],
    requirements: ['A second language is a strong plus', 'Swimming certificate for water roles', 'Patience with tourists who stop in the middle of the road'],
    perks: ['Free rentals on your days off', 'Tips in season can double your pay', 'Staff rates at partner hotels'],
    offRecord: ['Guests sometimes leave more than luggage in the rooms — lost property goes to the manager first', 'The sunset cruise occasionally carries one extra passenger who is not on the list', 'Commission from the jet-ski place is cash and undeclared'],
    pay: [15, 23] },
  retail: { label: 'Retail', roles: ['Sales Assistant', 'Cashier', 'Stockroom Lead', 'Shift Supervisor'],
    employers: ['Suburban Clothing', 'Binco', 'DigitalDen', '24/7 Supermarket', 'Ammu-Nation (counter staff)'],
    duties: ['Work the till, keep the queue moving and the shelves faced up', 'Receive deliveries, check them against the invoice, report shortages', 'Open and close: shutters, alarm, safe count with a second person'],
    uniform: ['Store polo and lanyard; your own trousers and shoes', 'Apron over smart clothes for counter roles'],
    requirements: ['Cash-handling experience preferred', 'Must be 18+ for age-restricted sales', 'Available for at least one weekend day'],
    perks: ['Staff discount of 25%', 'Extra hours in sale season', 'Free parking behind the store'],
    offRecord: ['Shrinkage above a threshold comes out of the bonus pool, so watch the fitting rooms', 'The manager runs a tab for certain customers that head office does not know about', 'Returned goods with no receipt sometimes go straight back on the shelf, tags and all'],
    pay: [15, 21] },
  security: { label: 'Security', roles: ['Door Supervisor', 'Static Guard', 'Cash-in-Transit Driver', 'CCTV Operator', 'Event Steward'],
    employers: ['Gruppe Sechs', 'Merryweather Security', 'Bahama Mamas (in-house)', 'Diamond Casino Security'],
    duties: ['Door work: ID checks, capacity counts, calm refusals', 'Patrol the site hourly and log every checkpoint', 'Watch the camera wall and radio anything unusual immediately', 'Escort cash movements between till, safe and collection van'],
    uniform: ['Black suit or company uniform, earpiece on shift', 'Hi-vis for event work; SIA-style badge displayed'],
    requirements: ['Door supervisor licence (or willingness to train)', 'De-escalation first — hands are the last resort', 'Clean record for cash-handling roles'],
    perks: ['Night premium on all hours after midnight', 'Free entry on your nights off', 'Gym membership through the company scheme'],
    offRecord: ['Certain regulars are never searched, whatever the policy says — the owner\'s list is final', 'Camera 6 has been broken for a year; nobody is in a hurry to fix it', 'If the police ask for footage, the manager reviews it first. Always.'],
    pay: [18, 30] },
  driving: { label: 'Driving', roles: ['Taxi Driver', 'Courier', 'Chauffeur', 'Delivery Driver', 'Bus Driver'],
    employers: ['Downtown Cab Co.', 'Go Postal', 'Pegasus Chauffeurs', 'Los Santos Transit', 'Post OP'],
    duties: ['Take fares as dispatched; keep the car clean and fuelled', 'Deliver parcels to the route sheet — signature or photo on every drop', 'Drive clients to schedule, doors opened, conversation optional'],
    uniform: ['Company shirt and ID badge visible', 'Smart dress for chauffeur work; cap optional'],
    requirements: ['Full driving licence, minimum two years', 'Know the city without leaning on the sat-nav', 'No more than three points on your licence'],
    perks: ['Keep all cash tips', 'Fuel card provided', 'Take the car home on late shifts'],
    offRecord: ['Some passengers pay triple to not be logged on the dispatch sheet', 'The glovebox is never checked; what clients leave there is between you and them', 'A regular books the same route every Friday and never gets in — the fare is still paid'],
    pay: [17, 27] },
};

function genJob(seed: string, setting: Setting, industryId: string, employerInput: string): Sheet {
  const rng = makeRng(`${seed}:job-builder`);
  const ind = industryId === 'any' ? INDUSTRIES[rng.pick(Object.keys(INDUSTRIES))] : INDUSTRIES[industryId];
  const place = rng.pick(placesOf(setting));
  const employer = clean(employerInput) || rng.pick(ind.employers);
  const role = rng.pick(ind.roles);
  const hourly = rng.int(ind.pay[0], ind.pay[1]);
  const hours = rng.pick([24, 32, 40, 40, 48]);
  const weekly = hourly * hours;
  const monthly = Math.round((weekly * 52) / 12);
  const shifts = rng.pickN([
    'Early shift, 6 AM – 2 PM', 'Late shift, 2 PM – 10 PM', 'Night shift, 10 PM – 6 AM',
    'Split shifts on weekends', 'Rotating rota, published two weeks ahead',
    'Four on, four off', 'Weekdays only, weekends by agreement',
  ], 2);
  const manager = makePerson(rng).full;
  return {
    title: `${role} wanted — ${employer}`,
    kicker: `${ind.label} · ${place.name}, ${WORLDS[setting].city}`,
    lead: `${employer} is hiring a ${role.toLowerCase()} in ${place.name}. ${money(hourly)}/hour, ${hours} hours a week (${money(weekly)} a week, about ${money(monthly)} a month), starting as soon as the right person walks in.`,
    tags: [ind.label, role, `${money(hourly)}/hr`],
    blocks: [
      { type: 'fields', title: 'The listing', rows: [
        { label: 'Employer', value: employer },
        { label: 'Role', value: role },
        { label: 'Industry', value: ind.label },
        { label: 'Location', value: `${cap(rng.pick(place.spots))}, ${place.name} (${place.area})` },
        { label: 'Pay', value: `${money(hourly)}/hour · ${hours} hrs/week · ${money(weekly)}/week · ~${money(monthly)}/month` },
        { label: 'Start', value: rng.pick(['Immediate', 'Next Monday', 'After a paid trial shift', 'When the rota turns over']) },
        { label: 'Reports to', value: manager },
      ] },
      { type: 'bullets', title: 'Duties', items: rng.pickN(ind.duties, Math.min(3, ind.duties.length)) },
      { type: 'bullets', title: 'Shifts', items: shifts },
      { type: 'fields', title: 'Uniform', rows: [{ label: 'Dress code', value: rng.pick(ind.uniform) }] },
      { type: 'bullets', title: 'Requirements', items: ind.requirements },
      { type: 'bullets', title: 'Perks', items: rng.pickN(ind.perks, Math.min(3, ind.perks.length)) },
      { type: 'text', title: 'How to apply', text: `Walk in during a quiet hour and ask for ${manager}, or leave your name and number at the counter. Bring ID and one reference. Trial shift is paid; if you no-show the trial, do not come back.` },
      { type: 'text', title: 'Off the record', text: rng.pick(ind.offRecord) },
    ],
    short: `${role} — ${employer}`,
    data: { employer, role, industry: ind.label, location: place.name, hourly, hoursPerWeek: hours, weekly, monthly, shifts, manager },
  };
}

function JobTool() {
  const [seed, setSeed] = useState('job-builder1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [industry, setIndustry] = useState('any');
  const [employer, setEmployer] = useState('');
  const sheet = useMemo(() => genJob(seed, setting, industry, employer), [seed, setting, industry, employer]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Industry" value={industry} onChange={setIndustry}
          options={[['any', 'Any'], ...Object.entries(INDUSTRIES).map(([id, d]) => [id, d.label] as [string, string])]} />
      </div>
      <TextField label="Employer (optional)" value={employer} onChange={setEmployer} placeholder="Your business's name" />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="rp-job" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- mission creator ---------------- */

const MISSION_TYPES: Record<string, { label: string; names: string[]; objective: string[]; steps: string[][]; fail: string[]; complications: string[]; reward: [number, number] }> = {
  heist: { label: 'Heist', names: ['Operation Glasshouse', 'The Quiet Withdrawal', 'Operation Low Tide', 'The Two-Minute Job'],
    objective: ['Empty the counting room safe during the shift change and be gone before the alarm cycle resets.', 'Lift the payroll shipment from the depot office without a single shot fired.'],
    steps: [
      ['Case the location at two different times of day and photograph every camera', 'Source a clean getaway car and park it one block away, engine cold', 'Enter during the shift change posing as maintenance; split up inside', 'Open the safe, bag everything, leave the decoy bag in its place', 'Walk out separately, regroup at the car, burn the overalls'],
      ['Buy the floor plan from the disgruntled ex-employee', 'Cut power to the block for exactly ninety seconds', 'Two inside, one on the roof watching the street', 'Load the take into laundry carts and wheel them to the van', 'Split up at the second junction; nobody drives home directly'],
    ],
    fail: ['The alarm is raised before the safe is open', 'Any crew member is identified on camera with their face uncovered', 'A bystander is harmed — the fixer walks away from the whole deal'],
    complications: ['A second crew has the same idea tonight', 'The safe combination was changed yesterday', 'An off-duty officer is inside as a customer', 'The getaway car has a flat tyre when you reach it'],
    reward: [40000, 180000] },
  theft: { label: 'Theft', names: ['Operation Borrowed Keys', 'The Vanishing Act', 'Operation Showroom'],
    objective: ['Steal the target vehicle from the locked compound and deliver it undamaged to the buyer.', 'Lift the prototype electronics from the warehouse before the morning inventory.'],
    steps: [
      ['Confirm the target is on site and note the guard rotation', 'Clone the access card from a careless employee', 'Enter through the service gate during the delivery window', 'Move the target out under cover of a legitimate delivery', 'Deliver to the drop point and collect payment in cash'],
      ['Photograph the lock and source the right tools', 'Disable the yard light on the blind side', 'Slip in, swap the target for a lookalike crate', 'Leave the way you came; relock everything behind you', 'Hand over at the meet and split the money the same night'],
    ],
    fail: ['The target is damaged during extraction', 'Guards raise the alarm before you are off the premises', 'The buyer refuses the goods because the serial numbers were not filed'],
    complications: ['The compound hired extra guards this week', 'A tracker is hidden in the target', 'The employee you cloned the card from reports it missing early'],
    reward: [8000, 60000] },
  delivery: { label: 'Delivery', names: ['Operation Fragile', 'The Long Haul', 'Operation Cold Chain'],
    objective: ['Move the sealed package across the county before dawn, unopened, whatever happens on the road.', 'Deliver the medical supplies to the clinic before the roadblocks go up.'],
    steps: [
      ['Collect the package and verify the seal in front of the sender', 'Take the back roads; avoid every checkpoint on the main highway', 'Swap vehicles at the halfway point — the first car is now hot', 'If stopped, the cover story is a courier run; paperwork is in the glovebox', 'Hand over, get the code word, leave immediately'],
      ['Load up at the warehouse and sign the manifest', 'Drive the coast road; a spotter rides two minutes ahead', 'Refuel once, cash only, no cameras', 'Drop the decoy package at the first address', 'Deliver the real one to the second address and confirm by phone'],
    ],
    fail: ['The seal is broken when the package arrives', 'You miss the dawn deadline', 'The package is opened by anyone, including you'],
    complications: ['A rival crew tries to intercept at the bridge', 'The spotter stops answering the radio', 'Roadworks force you onto the main highway', 'The recipient changes the drop point at the last minute'],
    reward: [5000, 45000] },
  rescue: { label: 'Rescue', names: ['Operation Second Chance', 'The Extraction', 'Operation Safe House'],
    objective: ['Get the hostage out of the farmhouse alive and deliver them to the safe house before sunrise.', 'Extract the informant from the motel before the crew holding them moves them.'],
    steps: [
      ['Confirm the hostage is alive — demand proof before anything else', 'Scout the location: exits, guards, dogs, lights', 'Create a diversion on the far side of the property', 'Enter quietly, cut the hostage free, keep them calm and low', 'Move to the vehicle in the dark; drive without headlights to the main road'],
      ['Pay the first half of the ransom to buy time and goodwill', 'Position one person where they can see every window', 'Negotiate a face-to-face handover in a public place', 'Swap the second half for the hostage simultaneously', 'Leave in opposite directions; check for a tail for ten minutes'],
    ],
    fail: ['The hostage is harmed during the extraction', 'The captors move the hostage before you arrive', 'Police arrive mid-rescue and treat everyone as suspects'],
    complications: ['The hostage refuses to leave without their brother', 'One captor wants to defect and come with you', 'The safe house address has been compromised'],
    reward: [10000, 80000] },
  smuggling: { label: 'Smuggling', names: ['Operation High Water', 'The Night Ferry', 'Operation Ballast'],
    objective: ['Bring the boat in through the marsh channel and land the cargo before the coast guard patrol turns.', 'Move the crates through the port inside a legitimate shipment, seals intact.'],
    steps: [
      ['Check the tide tables and the patrol schedule twice', 'Load in the dark; weight distributed low and even', 'Run without lights through the channel, engine at idle near the markers', 'Beach at the agreed cove and unload into the waiting trucks', 'Sink the packaging, scrub the boat, be a fishing crew by sunrise'],
      ['Bribe the gate clerk for the inspection slot after lunch', 'Pack the crates inside the legitimate load, manifest adjusted', 'Seals applied by your own man inside the warehouse', 'Trucks roll out with the regular convoy', 'Unload at the yard and burn the false manifest'],
    ],
    fail: ['The coast guard boards the boat', 'Cargo is lost overboard or soaked', 'The gate clerk talks to investigators'],
    complications: ['Fog closes in and the channel markers vanish', 'A patrol boat changes its route without warning', 'One crate is heavier than declared — someone added something'],
    reward: [25000, 150000] },
  escort: { label: 'Escort', names: ['Operation Bodyguard', 'The Motorcade', 'Operation Safe Passage'],
    objective: ['Escort the witness from the hotel to the courthouse alive, whatever the other side tries.', 'Move the celebrity through the city for one night without a single incident making the news.'],
    steps: [
      ['Sweep the route and pick two alternate streets', 'Decoy car leaves first, identical plates', 'Principal moves in the middle vehicle, windows up', 'No stops: fuel, food and arguments wait until arrival', 'Hand over at the secure entrance and log the time'],
      ['Meet the principal and set the rules: no improvising', 'Advance team checks every venue before arrival', 'Stay within arm\'s reach in crowds', 'If a threat appears, move the principal, not toward the threat', 'Debrief and rotate the team for the return trip'],
    ],
    fail: ['The principal is harmed or taken', 'The route leaks and a crowd blocks the street', 'The principal slips away from the team'],
    complications: ['The principal insists on an unscheduled stop', 'A fan with a camera gets too close and will not back off', 'One escort car breaks down mid-route'],
    reward: [6000, 50000] },
};

function genMission(seed: string, setting: Setting, typeId: string, difficulty: string, nameInput: string): Sheet {
  const rng = makeRng(`${seed}:mission`);
  const type = typeId === 'any' ? MISSION_TYPES[rng.pick(Object.keys(MISSION_TYPES))] : MISSION_TYPES[typeId];
  const place = rng.pick(placesOf(setting));
  const name = clean(nameInput) || rng.pick(type.names);
  const mult = difficulty === 'easy' ? 0.7 : difficulty === 'hard' ? 1.6 : 1;
  const total = Math.round((rng.int(type.reward[0], type.reward[1]) * mult) / 500) * 500;
  const crewSize = difficulty === 'hard' ? rng.int(4, 6) : difficulty === 'easy' ? rng.int(2, 3) : rng.int(3, 4);
  const fixerPct = rng.pick([10, 15, 20]);
  const crewPct = 100 - fixerPct;
  const perCrewPct = Math.floor(crewPct / crewSize);
  const leaderPct = crewPct - perCrewPct * (crewSize - 1);
  const fixerAmt = Math.round((total * fixerPct) / 100);
  const perCrewAmt = Math.round((total * perCrewPct) / 100);
  const leaderAmt = total - fixerAmt - perCrewAmt * (crewSize - 1);
  const steps = rng.pick(type.steps);
  const crew = Array.from({ length: crewSize }, (_, i) => {
    const p = makePerson(rng);
    return { name: `${p.full}${i === 0 ? ' (crew leader)' : ''}`, note: `${i === 0 ? leaderPct : perCrewPct}% — ${money(i === 0 ? leaderAmt : perCrewAmt)}` };
  });
  return {
    title: name,
    kicker: `${type.label} mission · ${place.name}, ${WORLDS[setting].city} · ${cap(difficulty)}`,
    lead: rng.pick(type.objective),
    tags: [type.label, cap(difficulty), `${crewSize} crew`, money(total)],
    blocks: [
      { type: 'fields', title: 'Briefing', rows: [
        { label: 'Mission', value: name },
        { label: 'Type', value: type.label },
        { label: 'Difficulty', value: cap(difficulty) },
        { label: 'Location', value: `${cap(rng.pick(place.spots))}, ${place.name} (${place.area})` },
        { label: 'Crew size', value: String(crewSize) },
        { label: 'Total reward', value: money(total) },
        { label: 'Window', value: rng.pick(['Tonight only', 'Within 48 hours', 'Before the weekend', 'When the shipment lands']) },
      ] },
      { type: 'options', title: 'The plan — five steps', items: steps.map((s, i) => ({ name: `Step ${i + 1}`, note: s })) },
      { type: 'options', title: `Reward split (adds up to ${money(total)})`, items: [
        ...crew,
        { name: 'The fixer', note: `${fixerPct}% — ${money(fixerAmt)}` },
      ] },
      { type: 'bullets', title: 'Fail conditions', items: type.fail },
      { type: 'bullets', title: 'Complications (staff: pick one mid-mission)', items: rng.pickN(type.complications, Math.min(3, type.complications.length)) },
      { type: 'text', title: 'Notes for staff', text: `Run it in one session. The crew should feel the plan working for the first two steps, then introduce one complication — not all of them. Difficulty is ${difficulty}: ${difficulty === 'hard' ? 'guards react fast, cameras are watched, and the escape window is tight.' : difficulty === 'easy' ? 'guards are slow, cameras have blind spots, and mistakes cost time, not the mission.' : 'guards react normally and one mistake can still be recovered.'} Pay out exactly the split above; arguing about money afterwards is good roleplay, short-changing is not.` },
    ],
    short: `${name} (${type.label})`,
    data: { name, type: type.label, difficulty, location: place.name, crewSize, totalReward: total, fixerPct, steps },
  };
}

function MissionTool() {
  const [seed, setSeed] = useState('mission1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [type, setType] = useState('any');
  const [difficulty, setDifficulty] = useState('normal');
  const [name, setName] = useState('');
  const sheet = useMemo(() => genMission(seed, setting, type, difficulty, name), [seed, setting, type, difficulty, name]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Mission type" value={type} onChange={setType}
          options={[['any', 'Any'], ...Object.entries(MISSION_TYPES).map(([id, d]) => [id, d.label] as [string, string])]} />
      </div>
      <Seg label="Difficulty" value={difficulty} onChange={setDifficulty}
        options={[['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']]} />
      <TextField label="Mission name (optional)" value={name} onChange={setName} placeholder="Leave blank for an operation name" />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="rp-mission" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- script planner ---------------- */

const GENRES: Record<string, { label: string; titles: string[]; setup: string[]; incident: string[]; midpoint: string[]; climax: string[]; resolution: string[]; themes: string[] }> = {
  crime: { label: 'Crime drama', titles: ['The Ledger', 'Low Water', 'What the River Keeps', 'A Debt in Full'],
    setup: ['A small-time earner with a clean front and a dirty ledger tries to keep both balanced.', 'Two old friends run a modest operation and tell themselves it hurts nobody.'],
    incident: ['A payment goes missing and every finger points at the protagonist.', 'A stranger arrives knowing a secret that should have stayed buried.'],
    midpoint: ['The protagonist discovers the betrayal came from inside the family.', 'A deal meant to fix everything doubles the debt instead.'],
    climax: ['A confrontation in a place that used to be safe, with nowhere left to run.', 'The protagonist must choose between the money and the person who trusted them.'],
    resolution: ['Survival, but the front is gone and the ledger is ash.', 'A quieter life, bought at a price nobody else will ever know.'],
    themes: ['Loyalty priced in cash', 'The cost of a clean front', 'Debts that are not money'] },
  heist: { label: 'Heist', titles: ['Ninety Seconds', 'The Glass Vault', 'Shift Change', 'One Last Job'],
    setup: ['A retired crew member is pulled back for a score too clean to refuse.', 'An insider with a grudge draws the map nobody else could.'],
    incident: ['The target changes its security the week of the job.', 'A crew member is arrested on an unrelated charge and starts talking.'],
    midpoint: ['The plan works — and reveals a second, bigger vault nobody mentioned.', 'The insider is playing both sides.'],
    climax: ['The alarm, the choice: the money or the crew member left inside.', 'A double-cross at the handover, in the open, with witnesses.'],
    resolution: ['Gone before dawn, shares split, friendships ended cleanly.', 'Rich, hunted, and already planning the next one.'],
    themes: ['Trust among thieves', 'Greed versus the plan', 'Retirement is a lie'] },
  revenge: { label: 'Revenge', titles: ['An Account Settled', 'The Long Memory', 'What Was Taken', 'Cold Trail'],
    setup: ['Years after the loss, the protagonist has built a quiet life on top of it.', 'A name in a newspaper reopens everything.'],
    incident: ['The person responsible walks free, smiling for cameras.', 'A witness from the old days turns up, frightened and willing to talk.'],
    midpoint: ['The protagonist learns their own hands are not clean in the story.', 'Revenge is within reach — and would destroy an innocent family too.'],
    climax: ['Face to face at last, with the whole truth on the table.', 'The trap closes, but the wrong person is standing in it.'],
    resolution: ['Justice, of a kind, and an empty chair at the table.', 'The protagonist walks away — the hardest ending of all.'],
    themes: ['What revenge actually costs', 'Memory versus truth', 'Who gets to forgive'] },
  rise: { label: 'Rise to power', titles: ['King of the Block', 'The Climb', 'New Management', 'Empire of Small Things'],
    setup: ['A nobody with nerve and a notebook starts keeping track of who owes whom.', 'The old order is weakening and everyone can smell it.'],
    incident: ['A vacancy opens at the top, violently.', 'The protagonist is offered a seat at the table — as the help.'],
    midpoint: ['Allies become rivals; the notebook becomes a weapon.', 'A victory that costs the protagonist their oldest friend.'],
    climax: ['The old boss and the new one, one room, one decision.', 'Everything the protagonist built is wagered on a single night.'],
    resolution: ['The chair at the head of the table, and nobody left to share it with.', 'Power kept, soul itemised in the notebook.'],
    themes: ['Ambition and its appetite', 'Loyalty on the way up', 'What the crown weighs'] },
  cop: { label: 'Cop drama', titles: ['The Thin File', 'Internal', 'Night Shift', 'Evidence Room'],
    setup: ['A detective who still believes in the job is handed a case nobody wants.', 'A patrol officer notices a pattern in calls that should not connect.'],
    incident: ['The prime suspect has friends in the department.', 'Evidence disappears from a locked room.'],
    midpoint: ['The investigation points at someone the protagonist trusts.', 'A confession that is too neat to be true.'],
    climax: ['An arrest that will end a career — possibly the protagonist\'s own.', 'A standoff where procedure and conscience disagree.'],
    resolution: ['The case closed, the department unchanged, the detective changed.', 'Justice filed under a case number nobody will reopen.'],
    themes: ['The badge versus the truth', 'Corruption in small doses', 'Who watches the watchers'] },
  family: { label: 'Family drama', titles: ['The House on the Hill', 'Sunday Dinner', 'What We Do Not Say', 'Inheritance'],
    setup: ['A family business, a house full of history, and a will nobody has read.', 'Siblings who only meet at funerals are forced back under one roof.'],
    incident: ['The matriarch falls ill and the question of who runs things can no longer wait.', 'A secret sibling appears with a claim and a photograph.'],
    midpoint: ['Old wounds reopen over money that was never really about money.', 'Someone sells their share to an outsider.'],
    climax: ['Sunday dinner, every truth said out loud at last.', 'A signature that decides whether the family survives.'],
    resolution: ['A smaller family, an honest one.', 'The house kept, the business sold, the photograph on the mantel.'],
    themes: ['Inheritance of more than money', 'The stories families tell', 'Forgiveness as work'] },
};

function genScript(seed: string, setting: Setting, genreId: string, heroInput: string): Sheet {
  const rng = makeRng(`${seed}:script-planner`);
  const genre = genreId === 'any' ? GENRES[rng.pick(Object.keys(GENRES))] : GENRES[genreId];
  const place = rng.pick(placesOf(setting));
  const hero = clean(heroInput) || makePerson(rng).full;
  const title = rng.pick(genre.titles);
  const sessions = rng.int(5, 8);
  const beats: Array<[string, string]> = [
    ['Setup', rng.pick(genre.setup)],
    ['Inciting incident', rng.pick(genre.incident)],
    ['Midpoint', rng.pick(genre.midpoint)],
    ['Climax', rng.pick(genre.climax)],
    ['Resolution', rng.pick(genre.resolution)],
  ];
  const castRoles = ['The ally who knows too much', 'The rival with a code', 'The family anchor', 'The wildcard', 'The authority figure'];
  const cast = rng.pickN(castRoles, 4).map((role) => ({ name: makePerson(rng).full, note: role }));
  const sessionPlan = Array.from({ length: sessions }, (_, i) => {
    const beatIdx = Math.min(4, Math.floor((i / sessions) * 5));
    return { name: `Session ${i + 1}`, note: `${beats[beatIdx][0]} — ${i === sessions - 1 ? 'finale: play the resolution and let the players write the last scene.' : i === 0 ? 'introduce the cast, the place and the normal that is about to break.' : 'advance the beat, end on a decision or a revelation.'}` };
  });
  return {
    title: `${title} — a ${genre.label.toLowerCase()} storyline`,
    kicker: `Starring ${hero} · ${place.name}, ${WORLDS[setting].city} · ${sessions} sessions`,
    lead: `${hero} at the centre of a ${sessions}-session ${genre.label.toLowerCase()} arc in ${place.name}. Theme: ${rng.pick(genre.themes).toLowerCase()}.`,
    tags: [genre.label, `${sessions} sessions`, place.name],
    blocks: [
      { type: 'fields', title: 'The story', rows: [
        { label: 'Title', value: title },
        { label: 'Genre', value: genre.label },
        { label: 'Protagonist', value: hero },
        { label: 'Setting', value: `${place.name} (${place.area}), ${WORLDS[setting].city}` },
        { label: 'Theme', value: rng.pick(genre.themes) },
        { label: 'Length', value: `${sessions} sessions` },
      ] },
      { type: 'options', title: 'Five-beat arc', items: beats.map(([name, note]) => ({ name, note })) },
      { type: 'options', title: 'Cast', items: [{ name: hero, note: 'Protagonist' }, ...cast] },
      { type: 'bullets', title: 'Key locations', items: rng.pickN(place.spots, Math.min(3, place.spots.length)).map((s) => `${cap(s)}, ${place.name}`) },
      { type: 'options', title: 'Session plan', items: sessionPlan },
      { type: 'text', title: 'Running it', text: 'One beat per session at minimum; stretch the midpoint if the players are hooked. End every session on a choice, not a cliffhanger you cannot pay off. If the players break the arc, keep the theme and let the beats move — the resolution should answer the theme, not the plot.' },
    ],
    short: `${title} (${genre.label})`,
    data: { title, genre: genre.label, protagonist: hero, location: place.name, sessions, beats: beats.map(([name, note]) => ({ name, note })), cast },
  };
}

function ScriptTool() {
  const [seed, setSeed] = useState('script-planner1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [genre, setGenre] = useState('any');
  const [hero, setHero] = useState('');
  const sheet = useMemo(() => genScript(seed, setting, genre, hero), [seed, setting, genre, hero]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Genre" value={genre} onChange={setGenre}
          options={[['any', 'Any'], ...Object.entries(GENRES).map(([id, d]) => [id, d.label] as [string, string])]} />
      </div>
      <TextField label="Protagonist name (optional)" value={hero} onChange={setHero} placeholder="Your character's name" />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="rp-script-plan" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- phone contact ---------------- */

const CONTACT_ROLES: Record<string, { label: string; nicknames: string[]; notes: string[]; lastText: string[]; hours: string }> = {
  connect: { label: 'The Connect', nicknames: ['Plug', 'The Plug', 'Connect', 'Source'],
    notes: ['Answers after 10 PM only. Code word changes weekly.', 'Never say the product name on the phone.', 'Cash up front, always. Owes me one favour.'],
    lastText: ['new number, same rules. dont save my name', 'tonight. usual place. come alone', 'price went up. not my fault. take it or leave it'],
    hours: 'Nights only, after 10 PM' },
  mechanic: { label: 'The Mechanic', nicknames: ['Wrench', 'Grease', 'Shop', 'Torque'],
    notes: ['No questions about plates or VINs.', 'Cash jobs after close, 60/40 split.', 'Can make a car disappear in an afternoon — legally or otherwise.'],
    lastText: ['your car is ready. bring cash not card', 'that noise is your gearbox. come in before it dies', 'i can do it tonight after close. dont tell the boss'],
    hours: 'Shop hours; cash jobs after close' },
  lawyer: { label: 'Dirty Lawyer', nicknames: ['Counsel', 'The Suit', 'Esquire', 'Fixer (Legal)'],
    notes: ['Retainer paid monthly; never discuss cases by text.', 'Knows which judges owe favours.', 'If arrested: say nothing, call this number, wait.'],
    lastText: ['do not talk to them. i am on my way', 'the hearing moved. stay out of trouble until friday', 'my invoice is not negotiable and neither am i'],
    hours: '24/7 for arrests; office hours otherwise' },
  fence: { label: 'Fence', nicknames: ['Pawn', 'The Buyer', 'No Questions', 'Market'],
    notes: ['Buys anything, pays 30% of value, no paperwork.', 'Jewellery and watches only on weekdays.', 'Never bring anything with a tracker.'],
    lastText: ['bring it round the back. knock twice', 'too hot right now. wait a week', 'i can move that by friday. 30 percent. final'],
    hours: 'Afternoons, back door only' },
  bail: { label: 'Bail Bondsman', nicknames: ['Bonds', 'Get Out', 'Freedom', 'Bail'],
    notes: ['10% down, collateral negotiable.', 'Answers at 3 AM, which is the whole point.', 'Do not skip town — he will find you before the police do.'],
    lastText: ['your boy is out. dont make me regret it', 'court is tuesday 9am. be there or i come get you', 'collateral or cash. those are the options'],
    hours: '24/7' },
  doorman: { label: 'Club Doorman', nicknames: ['Door', 'List', 'Big Man', 'Velvet Rope'],
    notes: ['Can get two people past the rope, no cover.', 'Friday nights he is unmovable; Thursdays he can be persuaded.', 'Knows who is inside before you ask.'],
    lastText: ['youre on the list. two max. dont embarrass me', 'not tonight. owner is in', 'your friend is inside. she looks fine. relax'],
    hours: 'Club nights, 9 PM – 3 AM' },
  medic: { label: 'Medic (Off the Books)', nicknames: ['Doc', 'Stitches', 'Night Nurse', 'Patch'],
    notes: ['Stitches, extractions and no hospital paperwork.', 'Pays in cash or favours; prefers cash.', 'Bring your own painkillers.'],
    lastText: ['come round the back of the clinic. knock on the blue door', 'keep pressure on it and stop texting me photos', 'that needs a real hospital. i mean it this time'],
    hours: 'Nights; emergencies anytime' },
  captain: { label: 'Boat Captain', nicknames: ['Skipper', 'Captain', 'Harbour', 'Tide'],
    notes: ['Runs the marsh channel blindfolded.', 'Cargo by weight, passengers by the head, no questions either way.', 'Weather calls are his alone.'],
    lastText: ['tide is right at 2am. be at the dock or dont', 'fog tonight. we go anyway. bring a jacket', 'coast guard changed patrol. new route, same price'],
    hours: 'Tide-dependent; usually after midnight' },
  landlord: { label: 'Landlord', nicknames: ['Rent', 'Keys', 'The Landlord', 'Unit 4B'],
    notes: ['Rent due the 1st; grace until the 5th, then the calls start.', 'Fixes nothing quickly, evicts slowly.', 'Cash discount if paid early.'],
    lastText: ['rent is due friday. dont be late again', 'someone complained about noise. keep it down', 'i can fix the leak next week. put a bucket under it'],
    hours: 'Business hours; emergencies by text' },
  cousin: { label: 'Cousin (Do Not Call)', nicknames: ['Cousin', 'Family', 'DO NOT CALL', 'Trouble'],
    notes: ['Every favour costs double.', 'Still owes money from the last scheme.', 'Family, so you cannot block him.'],
    lastText: ['cousin i have a business opportunity. guaranteed', 'can you lend me 500. just until friday. again', 'dont tell auntie about the car thing'],
    hours: 'Whenever he needs money' },
  tipline: { label: 'Police Tip Line', nicknames: ['Tip Line', 'Crime Stoppers', 'Anonymous', 'The Law'],
    notes: ['Anonymous, in theory. Use a burner anyway.', 'Rewards paid for information that leads to arrest.', 'Never call from your own phone.'],
    lastText: ['[automated] Thank you for your tip. Reference number saved.', '[automated] A detective may contact you. You may remain anonymous.'],
    hours: '24/7' },
};

function genContact(seed: string, setting: Setting, roleId: string, nameInput: string) {
  const rng = makeRng(`${seed}:phone-contact`);
  const role = roleId === 'any' ? CONTACT_ROLES[rng.pick(Object.keys(CONTACT_ROLES))] : CONTACT_ROLES[roleId];
  const place = rng.pick(placesOf(setting));
  const person = makePerson(rng);
  const name = clean(nameInput) || person.full;
  const nickname = rng.pick(role.nicknames);
  const area = setting === 'leonida' ? rng.pick(['305', '786', '954']) : rng.pick(['213', '310', '323', '424']);
  const number = `(${area}) 555-${String(rng.int(100, 999))}${rng.int(0, 9)}`;
  const notes = rng.pickN(role.notes, Math.min(2, role.notes.length));
  const lastText = rng.pick(role.lastText);
  const vcf = [
    'BEGIN:VCARD', 'VERSION:3.0',
    `FN:${name}`, `NICKNAME:${nickname}`,
    `TEL;TYPE=CELL:${number}`,
    `TITLE:${role.label}`,
    `NOTE:${notes.join(' ')} Hours: ${role.hours}.`,
    'END:VCARD', '',
  ].join('\r\n');
  const sheet: Sheet = {
    title: `${name} — ${role.label}`,
    kicker: `Saved as "${nickname}" · ${place.name}, ${WORLDS[setting].city}`,
    lead: `${number}. ${notes[0]}`,
    tags: [role.label, nickname, number],
    blocks: [
      { type: 'fields', title: 'Contact card', rows: [
        { label: 'Name', value: name },
        { label: 'Saved as', value: nickname },
        { label: 'Number', value: number },
        { label: 'Role', value: role.label },
        { label: 'Usual haunt', value: `${cap(rng.pick(place.spots))}, ${place.name}` },
        { label: 'Best hours', value: role.hours },
      ] },
      { type: 'bullets', title: 'Notes', items: notes },
      { type: 'text', title: 'Last text from them', text: `"${lastText}"` },
      { type: 'text', title: 'Importing', text: 'Use the .vcf button below to download this contact as a vCard and import it into your phone resource or real phone. The number uses the fictional 555 range, so it cannot reach a real person.' },
    ],
    short: `${name} (${role.label})`,
    data: { name, nickname, number, role: role.label, haunt: place.name, hours: role.hours, notes, lastText },
  };
  return { sheet, vcf, fileName: `${nickname.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-contact.vcf` };
}

function ContactTool() {
  const [seed, setSeed] = useState('phone-contact1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [role, setRole] = useState('any');
  const [name, setName] = useState('');
  const { sheet, vcf, fileName } = useMemo(() => genContact(seed, setting, role, name), [seed, setting, role, name]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Role" value={role} onChange={setRole}
          options={[['any', 'Any'], ...Object.entries(CONTACT_ROLES).map(([id, d]) => [id, d.label] as [string, string])]} />
      </div>
      <TextField label="Contact name (optional)" value={name} onChange={setName} placeholder="Leave blank for a generated name" />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <div className="flex flex-wrap items-center gap-2">
        <ExportRow sheet={sheet} fileBase="phone-contact" />
        <button type="button" className={`${btnCls} ${btnOff}`}
          onClick={() => downloadBlob(new Blob([vcf], { type: 'text/vcard' }), fileName)}>.vcf</button>
      </div>
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- text message ---------------- */

const TONES: Record<string, { label: string; threads: string[][]; context: string[] }> = {
  threat: { label: 'Threat', context: ['Someone who thinks you owe them — money, respect or both.'],
    threads: [
      ['you know what you did', 'i dont know what youre talking about', 'friday. bring what you owe or i come collect it myself', 'how much', 'you know how much. dont make me say it twice', 'friday then', 'smart. come alone'],
      ['nice car. shame if something happened to it', 'who is this', 'someone you crossed. check your driveway', '...what do you want', 'an apology. in person. tonight', 'where', 'you know where. 11pm. no friends'],
    ] },
  deal: { label: 'Drug deal', context: ['Kept deliberately vague — the way people actually text. For roleplay scenes and evidence props.'],
    threads: [
      ['you good?', 'always. how many', 'the usual. plus extra if the price is right', 'price is the price. tonight?', 'tonight. same spot', 'come alone. cash only', 'obviously'],
      ['my guy fell through. you holding?', 'maybe. who gave you this number', 'marco. he said youre solid', 'marco talks too much. what do you need', 'just a little. personal', 'fine. 9pm. dont be late and dont bring anyone'],
    ] },
  flirt: { label: 'Flirt', context: ['Two people who met at the club and are pretending to be casual about it.'],
    threads: [
      ['you left before i could get your name', 'maybe i like being mysterious', 'mysterious is overrated. coffee tomorrow?', 'coffee is boring. take me somewhere with a view', 'pier at sunset. dont be late', 'i am never late. you might be though', 'we will see'],
      ['still thinking about that dance', 'it was one song', 'best song of my year', 'smooth. does that line usually work', 'first time i have used it. is it working', '...maybe. friday. same place', 'i will be the one waiting by the bar'],
    ] },
  heist: { label: 'Heist plan', context: ['A crew coordinating the night before — names and places kept out of the thread.'],
    threads: [
      ['tomorrow still on?', 'on. 6am. dont be late', 'driver confirmed?', 'confirmed. clean car, full tank', 'and the inside man', 'he opens the side door at 6:10. two minutes only', 'two minutes is plenty', 'it better be'],
      ['change of plan', 'i hate those words', 'shift change moved to 7. we go at 6:40 instead', 'does everyone know', 'telling them now. burn this phone after', 'already bought a new one', 'good. see you at the spot'],
    ] },
  panic: { label: 'Panic', context: ['Something has gone wrong and the texts are getting shorter.'],
    threads: [
      ['call me', 'what happened', 'call me NOW', 'i am in a meeting. text it', 'police are at the warehouse', 'get out. leave everything', 'already gone. they have the van', 'new phone. new number. tonight'],
      ['i messed up', 'how bad', 'bad. he knows', 'knows what exactly', 'everything. he said my name. my real name', 'pack a bag. i will pick you up in 20', 'hurry'],
    ] },
};

function genTexts(seed: string, setting: Setting, toneId: string, contactInput: string): Sheet {
  const rng = makeRng(`${seed}:text-message`);
  const tone = TONES[toneId];
  const place = rng.pick(placesOf(setting));
  const contact = clean(contactInput) || makePerson(rng).full;
  const thread = rng.pick(tone.threads);
  let minutes = rng.int(18, 23) * 60 + rng.int(0, 50);
  const lines = thread.map((msg, i) => {
    minutes += i === 0 ? 0 : rng.int(1, 14);
    const h24 = Math.floor(minutes / 60) % 24;
    const h = h24 % 12 === 0 ? 12 : h24 % 12;
    const stamp = `${h}:${String(minutes % 60).padStart(2, '0')} ${h24 >= 12 ? 'PM' : 'AM'}`;
    const who = i % 2 === 0 ? contact : 'You';
    return { stamp, who, msg };
  });
  const rendered = lines.map((l) => `[${l.stamp}] ${l.who}: ${l.msg}`).join('\n');
  return {
    title: `Text thread with ${contact}`,
    kicker: `${tone.label} · ${place.name}, ${WORLDS[setting].city}`,
    lead: tone.context[0],
    tags: [tone.label, `${lines.length} messages`, contact],
    blocks: [
      { type: 'fields', title: 'Thread details', rows: [
        { label: 'Contact', value: contact },
        { label: 'Tone', value: tone.label },
        { label: 'Messages', value: String(lines.length) },
        { label: 'First message', value: lines[0].stamp },
        { label: 'Last message', value: lines[lines.length - 1].stamp },
      ] },
      { type: 'text', title: 'The thread', text: rendered },
      { type: 'text', title: 'Using it in a scene', text: 'Recreate it on the in-game phone message by message, or export it as a screenshot prop / evidence exhibit. Timestamps increase through the thread, and the contact speaks first — flip the names in your phone app if your character should open.' },
    ],
    short: `${tone.label} thread — ${contact}`,
    data: { contact, tone: tone.label, messages: lines },
  };
}

function TextMessageTool() {
  const [seed, setSeed] = useState('text-message1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [tone, setTone] = useState('threat');
  const [contact, setContact] = useState('');
  const sheet = useMemo(() => genTexts(seed, setting, tone, contact), [seed, setting, tone, contact]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Tone" value={tone} onChange={setTone}
          options={Object.entries(TONES).map(([id, d]) => [id, d.label] as [string, string])} />
      </div>
      <TextField label="Contact name (optional)" value={contact} onChange={setContact} placeholder="Who the thread is with" />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="text-thread" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- router ---------------- */

export default function GtaRoleplay6Tools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'gta-job-builder': return <JobTool />;
    case 'gta-mission-creator': return <MissionTool />;
    case 'gta-script-planner': return <ScriptTool />;
    case 'gta-phone-contact-generator': return <ContactTool />;
    case 'gta-text-message-generator': return <TextMessageTool />;
    default: return null;
  }
}
