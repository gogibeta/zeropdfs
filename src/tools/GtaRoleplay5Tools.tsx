import React, { useMemo, useState } from 'react';
import {
  Seg, SeedRow, ExportRow, SheetView, Recent, useRecent, makeRng, makePerson,
  cap, clean, SETTINGS, labelCls, inputCls,
  type Sheet, type Setting, type Rng,
} from './GtaRoleplayNameTools';
import { WORLDS } from './rpNameData';

/**
 * GTA roleplay document makers + dialogue builder (batch 85):
 * police report, court document, search warrant, rental agreement,
 * medical chart and the NPC dialogue builder. Inputs and document
 * structure follow the gtatools.net roleplay tools in the CLI
 * download (department/report type, filing type, investigation,
 * lease terms, chief complaint, scene); wording and data banks are
 * reimplemented natively with the shared seeded RNG, sheet UI,
 * copy/.txt/.md/JSON exports and Recent list. Paid AI modes on the
 * source are not reproduced.
 */

export const RP5_SLUGS = [
  'gta-police-report-generator',
  'gta-court-document-generator',
  'gta-search-warrant-generator',
  'gta-rental-agreement-generator',
  'gta-medical-chart-generator',
  'gta-dialogue-builder',
];

type Place = { name: string; area: string; type: string; spots: string[] };
const placesOf = (s: Setting): Place[] => WORLDS[s].places as unknown as Place[];
const money = (n: number) => `$${n.toLocaleString('en-US')}`;
const caseNo = (rng: Rng, prefix: string) =>
  `${prefix}-${rng.int(2024, 2026)}-${String(rng.int(1, 9999)).padStart(4, '0')}`;
const dateOf = (rng: Rng) =>
  `${rng.pick(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'])} ${rng.int(1, 28)}, ${rng.int(2025, 2026)}`;
const timeOf = (rng: Rng) =>
  `${rng.int(1, 12)}:${String(rng.pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])).padStart(2, '0')} ${rng.pick(['AM', 'PM'])}`;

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

/* ---------------- police report ---------------- */

const DEPARTMENTS: Record<string, { label: string; full: string; types: Record<string, { label: string; code: string; narrative: string[]; evidence: string[]; actions: string[]; charges: string[] }> }> = {
  lspd: { label: 'LSPD', full: 'Los Santos Police Department', types: {
    arrest: { label: 'Arrest report', code: 'PC 211', narrative: ['Officers responded to a robbery in progress and detained the subject fleeing on foot. The subject was identified by the victim at the scene and taken into custody without further incident.', 'A traffic stop revealed an outstanding felony warrant. The driver was detained, the warrant confirmed, and the subject transported for booking.'],
      evidence: ['Bodycam footage, unedited', 'Recovered cash, counted and bagged', 'Victim statement, signed'], actions: ['Subject Mirandized on camera', 'Vehicle towed and inventoried', 'Victim notified of arrest'], charges: ['PC 211 — Robbery', 'PC 148(a)(1) — Resisting arrest'] },
    incident: { label: 'Incident report', code: 'PC 459', narrative: ['Officers found forced entry at the rear of the premises and cleared the building. No suspects were located; the owner was contacted and a report taken for insurance and follow-up.', 'A disturbance call resulted in a verbal altercation only. Parties were separated, statements taken, and no arrests were made.'],
      evidence: ['Photographs of forced entry', 'CCTV exported to evidence drive'], actions: ['Premises secured', 'Area check for suspects, negative', 'Follow-up assigned to detectives'], charges: ['PC 459 — Burglary (suspect outstanding)'] },
    traffic: { label: 'Traffic collision', code: 'VC 22350', narrative: ['Two vehicles collided at the intersection. Both drivers were treated at scene for minor injuries; statements and measurements were taken and the roadway cleared.', 'A single vehicle left the roadway and struck a barrier. The driver was evaluated for impairment and the vehicle towed.'],
      evidence: ['Scene measurements and photos', 'Dashcam from involved vehicle'], actions: ['EMS requested and cleared', 'Tow ordered for both vehicles', 'Roadway reopened'], charges: ['VC 22350 — Unsafe speed'] },
  } },
  bcso: { label: 'BCSO', full: "Blaine County Sheriff's Office", types: {
    arrest: { label: 'Arrest report', code: 'PC 245', narrative: ['Deputies responded to an assault call at a rural address. The subject was detained after a short foot pursuit and booked on the charges listed below.', 'A warrant service at the listed address resulted in the subject being taken into custody without incident.'],
      evidence: ['Photographs of injuries', 'Recovered weapon, made safe and bagged'], actions: ['Subject Mirandized', 'Medical clearance obtained', 'Transported to county jail'], charges: ['PC 245(a)(1) — Assault with a deadly weapon'] },
    incident: { label: 'Incident report', code: 'PC 594', narrative: ['Deputies documented vandalism to county property. No suspects were identified; neighbouring properties were canvassed for cameras.'],
      evidence: ['Photographs of damage', 'Spray cans recovered at scene'], actions: ['Area canvass completed', 'Report forwarded to investigations'], charges: ['PC 594 — Vandalism (suspect outstanding)'] },
  } },
  sasp: { label: 'SASP', full: 'San Andreas State Police', types: {
    traffic: { label: 'Highway stop', code: 'VC 23103', narrative: ['Troopers stopped the vehicle for reckless driving on the highway. A records check revealed a suspended licence; the vehicle was impounded and the driver cited.'],
      evidence: ['In-car video', 'Licence and registration copies'], actions: ['Vehicle impounded, 30-day hold', 'Citation issued at roadside'], charges: ['VC 23103 — Reckless driving', 'VC 14601.1 — Driving on a suspended licence'] },
    arrest: { label: 'Arrest report', code: 'HS 11351', narrative: ['A highway interdiction stop led to a search with consent. Contraband was located in the trunk and the driver arrested for possession for sale.'],
      evidence: ['Contraband, weighed and bagged', 'Consent-to-search form, signed', 'In-car video'], actions: ['Subject Mirandized', 'Vehicle towed and inventoried'], charges: ['HS 11351 — Possession for sale'] },
  } },
  safd: { label: 'SAFD / EMS', full: 'San Andreas Fire Department', types: {
    medical: { label: 'Medical assist', code: 'EMS', narrative: ['Crews responded to a medical call and provided patient care on scene. The patient was transported to the receiving hospital with a full handover.'],
      evidence: ['Patient care record attached'], actions: ['Vitals taken and charted', 'Transported, lights and sirens'], charges: [] },
    fire: { label: 'Structure fire', code: 'FIRE', narrative: ['Crews arrived to smoke showing from the roof. An interior attack knocked the fire down; overhaul completed and the scene handed to investigators. No injuries reported.'],
      evidence: ['Scene photographs', 'Utility shutoff log'], actions: ['Utilities secured', 'Red Cross notified for occupants'], charges: [] },
  } },
  doc: { label: 'DOC', full: 'Department of Corrections', types: {
    incident: { label: 'Custody incident', code: 'DOC', narrative: ['During a routine cell search, contraband was located and confiscated. The inmate was placed in administrative segregation pending a disciplinary hearing.'],
      evidence: ['Contraband, bagged and logged', 'Cell search inventory'], actions: ['Inmate segregated', 'Disciplinary report filed'], charges: ['Institutional rule violation — contraband'] },
  } },
};

function genPoliceReport(seed: string, setting: Setting, deptId: string, typeId: string, officerInput: string, subjectInput: string): Sheet {
  const rng = makeRng(`${seed}:police-report`);
  const dept = DEPARTMENTS[deptId];
  const type = dept.types[typeId] ?? Object.values(dept.types)[0];
  const place = rng.pick(placesOf(setting));
  const officer = clean(officerInput) || `${makePerson(rng).full}, Badge ${rng.int(1000, 9999)}`;
  const subject = clean(subjectInput) || `${makePerson(rng).full}, DOB on file`;
  const cn = caseNo(rng, dept.label.replace(/[^A-Z]/g, ''));
  const disposition = type.charges.length
    ? rng.pick(['Booked into county jail', 'Cited and released', 'Referred to the District Attorney'])
    : 'Report closed, no further action';
  const mdt = [
    `${dept.full.toUpperCase()} — ${type.label.toUpperCase()}`,
    `Case: ${cn} | Classification: ${type.code}`,
    `Date/time: ${dateOf(rng)}, ${timeOf(rng)} | Location: ${cap(rng.pick(place.spots))}, ${place.name}`,
    `Reporting officer: ${officer}`,
    `Subject: ${subject}`,
    `Disposition: ${disposition}`,
  ].join('\n');
  return {
    title: `${type.label} ${cn}`,
    kicker: `${dept.full} · ${place.name}, ${WORLDS[setting].city}`,
    lead: rng.pick(type.narrative),
    tags: [dept.label, type.label, type.code],
    blocks: [
      { type: 'fields', title: 'Case details', rows: [
        { label: 'Case number', value: cn },
        { label: 'Department', value: dept.full },
        { label: 'Report type', value: type.label },
        { label: 'Classification / penal code', value: type.code },
        { label: 'Date and time', value: `${dateOf(rng)}, ${timeOf(rng)}` },
        { label: 'Location', value: `${cap(rng.pick(place.spots))}, ${place.name} (${place.area})` },
        { label: 'Reporting officer', value: officer },
        { label: 'Subject', value: subject },
      ] },
      { type: 'text', title: 'Narrative', text: rng.pick(type.narrative) },
      { type: 'bullets', title: 'Evidence logged', items: type.evidence },
      { type: 'bullets', title: 'Actions taken', items: type.actions },
      ...(type.charges.length ? [{ type: 'bullets' as const, title: 'Charges', items: type.charges }] : []),
      { type: 'fields', title: 'Disposition', rows: [
        { label: 'Outcome', value: disposition },
        { label: 'Follow-up', value: rng.pick(['Assigned to detectives', 'None — closed by arrest', 'Victim advocate referral made', 'Pending lab results']) },
      ] },
      { type: 'text', title: 'MDT header (copy-ready)', text: mdt },
      { type: 'text', title: 'Discord / forum version', text: `**${dept.label} ${type.label}** — Case \`${cn}\`\nLocation: ${place.name} · Code: ${type.code} · Disposition: ${disposition}\n[BBCode: [b]${dept.label} ${type.label}[/b] — Case ${cn}, ${place.name}, ${type.code}, ${disposition}]` },
    ],
    short: `${dept.label} ${type.label} ${cn}`,
    data: { caseNumber: cn, department: dept.full, reportType: type.label, code: type.code, location: place.name, officer, subject, charges: type.charges, disposition, mdt },
  };
}

function PoliceReportTool() {
  const [seed, setSeed] = useState('police-report1');
  const [setting, setSetting] = useState<Setting>('los-santos');
  const [dept, setDept] = useState('lspd');
  const [type, setType] = useState('arrest');
  const [officer, setOfficer] = useState('');
  const [subject, setSubject] = useState('');
  const sheet = useMemo(() => genPoliceReport(seed, setting, dept, type, officer, subject), [seed, setting, dept, type, officer, subject]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Department" value={dept} onChange={(v) => { setDept(v); setType(Object.keys(DEPARTMENTS[v].types)[0]); }}
          options={Object.entries(DEPARTMENTS).map(([id, d]) => [id, d.label] as [string, string])} />
      </div>
      <Seg label="Report type" value={type} onChange={setType}
        options={Object.entries(DEPARTMENTS[dept].types).map(([id, t]) => [id, t.label] as [string, string])} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Reporting officer (optional)" value={officer} onChange={setOfficer} placeholder="Name and badge" />
        <TextField label="Subject (optional)" value={subject} onChange={setSubject} placeholder="Subject name" />
      </div>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="police-report" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- court document ---------------- */

const COURT_DOCS: Record<string, { label: string; body: string[]; order: string[] }> = {
  suppress: { label: 'Motion to suppress', body: ['The defence moves to suppress all evidence obtained from the vehicle search, on the grounds that the stop was unlawfully prolonged beyond its traffic mission and no valid consent was given.', 'Counsel requests an evidentiary hearing at which the arresting officer testifies to the basis for the stop and the search.'],
    order: ['Hearing set within 14 days of filing', 'Prosecution response due 7 days before the hearing'] },
  limine: { label: 'Motion in limine', body: ['The defence moves to exclude any reference to the defendant\'s prior arrests not resulting in conviction, as unfairly prejudicial and lacking probative value.', 'Counsel further moves to exclude bodycam audio after the arrest, which contains statements made without Miranda warnings.'],
    order: ['Ruled on before jury selection', 'Counsel to approach the bench before raising excluded matters'] },
  or: { label: 'Release (OR) motion', body: ['The defendant requests release on their own recognisance, citing stable housing, full-time employment, no prior failures to appear, and surrender of travel documents.', 'The defence proposes GPS monitoring and weekly check-ins as conditions if the court requires them.'],
    order: ['Release hearing at arraignment', 'Conditions to be set on the record'] },
  arraignment: { label: 'Arraignment notice', body: ['The defendant is ordered to appear for arraignment, at which the charges will be read, a plea entered, and counsel appointed if the defendant qualifies.', 'Failure to appear will result in a bench warrant and forfeiture of any posted bail.'],
    order: ['Defendant to appear in person', 'Bring government identification and any bail paperwork'] },
  complaint: { label: 'Felony complaint', body: ['The People allege that the defendant committed the offences listed in the counts below, in the county named in the caption, on or about the date of the incident report.', 'Each count is supported by the attached police report and the declarations of the investigating officers.'],
    order: ['Preliminary hearing within 10 court days', 'Discovery to be exchanged before the hearing'] },
  judgment: { label: 'Judgment & sentence', body: ['The defendant, having been convicted by plea / verdict, is sentenced as set out below. Credit is given for time served, and fines and restitution are imposed as stated.', 'The defendant is advised of the right to appeal within 60 days and of the consequences of violating any condition of probation.'],
    order: ['Sentence to commence forthwith', 'Restitution hearing reserved if amount is disputed'] },
};
const COURT_CHARGES = ['PC 211 — Robbery', 'PC 245(a)(1) — Assault with a deadly weapon', 'PC 459 — Burglary', 'HS 11351 — Possession for sale', 'PC 148(a)(1) — Resisting arrest', 'VC 23152 — Driving under the influence'];

function genCourt(seed: string, docId: string, defendantInput: string, judgeInput: string, chargesInput: string): Sheet {
  const rng = makeRng(`${seed}:court`);
  const doc = docId === 'seed' ? COURT_DOCS[rng.pick(Object.keys(COURT_DOCS))] : COURT_DOCS[docId];
  const defendant = clean(defendantInput) || makePerson(rng).full;
  const judge = clean(judgeInput) || `Hon. ${makePerson(rng).full}`;
  const typedCharges = chargesInput.split('\n').map(clean).filter(Boolean);
  const charges = typedCharges.length ? typedCharges : rng.pickN(COURT_CHARGES, rng.int(1, 3));
  const cn = caseNo(rng, 'SA');
  const counts = charges.map((c, i) => ({ name: `Count ${i + 1}`, note: c }));
  return {
    title: `${doc.label} — People v. ${defendant}`,
    kicker: `San Andreas Superior Court · Case ${cn}`,
    lead: doc.body[0],
    tags: [doc.label, cn, `${charges.length} count${charges.length > 1 ? 's' : ''}`],
    blocks: [
      { type: 'fields', title: 'Caption', rows: [
        { label: 'Court', value: 'Superior Court of the State of San Andreas' },
        { label: 'Case number', value: cn },
        { label: 'People of the State of San Andreas', value: 'Plaintiff' },
        { label: 'Defendant', value: defendant },
        { label: 'Judge', value: judge },
        { label: 'Filing date', value: dateOf(rng) },
        { label: 'Document', value: doc.label },
      ] },
      { type: 'options', title: 'Counts / charges', items: counts },
      { type: 'text', title: 'Body of the filing', text: doc.body.join('\n\n') },
      { type: 'bullets', title: 'Orders & next steps', items: doc.order },
      { type: 'fields', title: 'Signatures', rows: [
        { label: 'Filed by', value: rng.pick(['Office of the District Attorney', 'Defence counsel of record', 'Clerk of the Court']) },
        { label: 'Signed', value: `${judge}, Judge of the Superior Court` },
        { label: 'Clerk stamp', value: `Filed ${dateOf(rng)} — Clerk of the Superior Court` },
      ] },
      { type: 'text', title: 'Pleading-paper note', text: 'Copy or export this filing as text, .txt, .md or JSON and paste it onto your server\'s pleading template; the caption, counts and signature block above are complete as generated.' },
    ],
    short: `${doc.label} — ${defendant}`,
    data: { document: doc.label, caseNumber: cn, defendant, judge, charges },
  };
}

function CourtTool() {
  const [seed, setSeed] = useState('court1');
  const [doc, setDoc] = useState('seed');
  const [defendant, setDefendant] = useState('');
  const [judge, setJudge] = useState('');
  const [charges, setCharges] = useState('');
  const sheet = useMemo(() => genCourt(seed, doc, defendant, judge, charges), [seed, doc, defendant, judge, charges]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <Seg label="Document type" value={doc} onChange={setDoc}
        options={[['seed', 'From seed'], ...Object.entries(COURT_DOCS).map(([id, d]) => [id, d.label] as [string, string])]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Defendant (optional)" value={defendant} onChange={setDefendant} placeholder="Defendant name" />
        <TextField label="Judge (optional)" value={judge} onChange={setJudge} placeholder="Hon. Name" />
      </div>
      <label className="block">
        <span className={labelCls}>Charges, one per line (optional)</span>
        <textarea className={inputCls} value={charges} rows={3} aria-label="Charges, one per line"
          placeholder="PC 211 — Robbery" onChange={(e) => setCharges(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="court-document" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- search warrant ---------------- */

const INVESTIGATIONS: Record<string, { label: string; crimes: string[]; seize: string[]; cause: string[]; scope: string }> = {
  narcotics: { label: 'Narcotics', crimes: ['HS 11351 — Possession for sale', 'HS 11352 — Transportation / sale'],
    seize: ['Controlled substances and packaging', 'Scales, baggies and cutting agents', 'Cash and pay/owe sheets', 'Phones and computers used in sales'],
    cause: ['Surveillance over three days showed repeated short-stay traffic consistent with hand-to-hand sales, and a controlled purchase was made from the premises by a confidential informant.', 'A trash pull from the premises recovered packaging with residue testing presumptive positive, and the occupant has two prior sales convictions.'],
    scope: 'All rooms, containers and vehicles on the premises capable of concealing the listed items, including locked containers.' },
  firearms: { label: 'Firearms', crimes: ['PC 29800 — Felon in possession of a firearm', 'PC 25400 — Carrying a concealed firearm'],
    seize: ['Firearms, magazines and ammunition', 'Holsters, cases and cleaning kits', 'Photographs and messages showing possession', 'Proof of residency / dominion and control'],
    cause: ['The named occupant is a convicted felon; a photograph posted publicly shows the occupant holding a handgun inside the premises, matched to the interior by distinctive features.', 'Ballistics from a recent shooting matched a firearm previously registered to an occupant of the premises, and surveillance places that occupant there nightly.'],
    scope: 'All areas where a firearm or ammunition could be stored, including safes and locked containers.' },
  stolen: { label: 'Stolen property', crimes: ['PC 496 — Receiving stolen property', 'PC 459 — Burglary'],
    seize: ['Property matching the attached stolen-property list', 'Tools used to remove serial numbers', 'Receipts, listings and resale records', 'Phones and computers used to sell the property'],
    cause: ['Items stolen in three recent burglaries were listed for sale from an account traced to the premises, and one item\'s serial number was visible in a listing photograph.', 'A pawn record and surveillance video place the occupant selling property stolen the previous night; the occupant\'s vehicle was seen at two burglary scenes.'],
    scope: 'Garages, storage areas and vehicles on the premises, and any container large enough to hold the listed property.' },
  homicide: { label: 'Homicide', crimes: ['PC 187 — Murder'],
    seize: ['Firearms, ammunition and spent casings', 'Clothing worn on the night in question', 'Phones, computers and location records', 'Blood or trace evidence, and cleaning supplies'],
    cause: ['The victim was last seen entering the premises; phone records place the occupant\'s device at the scene at the time of death, and the occupant gave materially inconsistent accounts.', 'Surveillance shows the occupant\'s vehicle leaving the scene minutes after shots were heard, and a witness identified the occupant as the driver.'],
    scope: 'The entire premises, including vehicles and outbuildings, for the items listed and any trace evidence.' },
};

function genWarrant(seed: string, setting: Setting, invId: string, premisesInput: string, suspectsInput: string, judgeInput: string, causeInput: string): Sheet {
  const rng = makeRng(`${seed}:warrant`);
  const inv = INVESTIGATIONS[invId];
  const place = rng.pick(placesOf(setting));
  const premises = clean(premisesInput) || `${rng.int(12, 9899)} ${place.name} ${rng.pick(['Ave', 'Blvd', 'St', 'Dr'])}, ${WORLDS[setting].city}`;
  const typedSuspects = suspectsInput.split('\n').map(clean).filter(Boolean);
  const suspects = typedSuspects.length ? typedSuspects : [makePerson(rng).full];
  const judge = clean(judgeInput) || `Hon. ${makePerson(rng).full}`;
  const cause = clean(causeInput) || rng.pick(inv.cause);
  const affiant = `${rng.pick(['Det.', 'Sgt.', 'Inv.'])} ${makePerson(rng).full}`;
  const agency = setting === 'leonida' ? 'Leonida State Police' : 'Los Santos Police Department';
  const cn = caseNo(rng, 'SW');
  return {
    title: `Search Warrant ${cn} — ${premises}`,
    kicker: `${inv.label} investigation · ${agency}`,
    lead: `To any peace officer in the county: you are commanded to search the premises below for the listed items. ${inv.scope}`,
    tags: [inv.label, cn, place.name],
    blocks: [
      { type: 'fields', title: 'The warrant', rows: [
        { label: 'Warrant number', value: cn },
        { label: 'Premises', value: premises },
        { label: 'Named occupants / suspects', value: suspects.join('; ') },
        { label: 'Affiant', value: `${affiant}, ${agency}` },
        { label: 'Issuing judge', value: judge },
        { label: 'Issued', value: `${dateOf(rng)}, ${timeOf(rng)}` },
        { label: 'Execution window', value: rng.pick(['Daytime service, within 10 days', 'Night service authorised — exigency stated in affidavit', 'Within 10 days, knock and announce']) },
      ] },
      { type: 'bullets', title: 'Crimes under investigation', items: inv.crimes },
      { type: 'text', title: 'Scope of the search', text: inv.scope },
      { type: 'bullets', title: 'Items to seize', items: inv.seize },
      { type: 'text', title: 'Probable cause affidavit (summary)', text: cause },
      { type: 'fields', title: 'Return / inventory', rows: [
        { label: 'Served', value: 'Date/time: __________  By: __________' },
        { label: 'Items seized', value: 'List each item with tag number; leave a copy at the premises' },
        { label: 'Persons present', value: 'Names of occupants present during service' },
        { label: 'Return due', value: 'File the return with the issuing court within 10 days of service' },
      ] },
      { type: 'text', title: 'Service notes for the scene', text: 'Announce clearly, secure occupants in one room, photograph before searching, and let the occupants roleplay shock, anger or a lawyer on the phone. The inventory you leave behind is the receipt — make it match what you took.' },
    ],
    short: `Search warrant — ${premises}`,
    data: { warrantNumber: cn, investigation: inv.label, premises, suspects, judge, affiant, agency, crimes: inv.crimes, seize: inv.seize, probableCause: cause },
  };
}

function WarrantTool() {
  const [seed, setSeed] = useState('warrant1');
  const [setting, setSetting] = useState<Setting>('los-santos');
  const [inv, setInv] = useState('narcotics');
  const [premises, setPremises] = useState('');
  const [suspects, setSuspects] = useState('');
  const [judge, setJudge] = useState('');
  const [cause, setCause] = useState('');
  const sheet = useMemo(() => genWarrant(seed, setting, inv, premises, suspects, judge, cause), [seed, setting, inv, premises, suspects, judge, cause]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Investigation" value={inv} onChange={setInv}
          options={Object.entries(INVESTIGATIONS).map(([id, d]) => [id, d.label] as [string, string])} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Premises address (optional)" value={premises} onChange={setPremises} placeholder="1234 Example Ave" />
        <TextField label="Issuing judge (optional)" value={judge} onChange={setJudge} placeholder="Hon. Name" />
      </div>
      <label className="block">
        <span className={labelCls}>Named suspects / occupants, one per line (optional)</span>
        <textarea className={inputCls} value={suspects} rows={2} aria-label="Named suspects, one per line"
          placeholder="One name per line" onChange={(e) => setSuspects(e.target.value)} />
      </label>
      <label className="block">
        <span className={labelCls}>Probable cause summary (optional)</span>
        <textarea className={inputCls} value={cause} rows={3} aria-label="Probable cause summary"
          placeholder="Leave blank and one is written for the investigation" onChange={(e) => setCause(e.target.value)} />
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="search-warrant" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- rental agreement ---------------- */

function genRental(seed: string, setting: Setting, landlordInput: string, tenantInput: string, propertyInput: string, rentInput: string, term: string, pets: string, parking: string): Sheet {
  const rng = makeRng(`${seed}:rental`);
  const place = rng.pick(placesOf(setting));
  const landlord = clean(landlordInput) || rng.pick(['Keys & Co. Property Group', 'Oceanview Rentals LLC', 'Palm Court Properties', `${makePerson(rng).last} Property Management`]);
  const tenant = clean(tenantInput) || makePerson(rng).full;
  const property = clean(propertyInput) || `Unit ${rng.int(1, 40)}${rng.pick(['A', 'B', 'C', ''])}, ${rng.int(100, 9899)} ${place.name} ${rng.pick(['Ave', 'Blvd', 'St'])}, ${WORLDS[setting].city}`;
  const typedRent = parseInt(rentInput.replace(/[^0-9]/g, ''), 10);
  const rent = Number.isFinite(typedRent) && typedRent > 0 ? typedRent : rng.int(18, 65) * 50;
  const months = parseInt(term, 10);
  const deposit = rent;
  const petDeposit = pets === 'allowed' ? 250 : 0;
  const parkingFee = parking === 'included' ? 0 : parking === 'paid' ? 100 : 0;
  const firstMonth = rent + parkingFee;
  const moveIn = firstMonth + deposit + petDeposit;
  const totalTerm = (rent + parkingFee) * months;
  const lateFee = Math.round(rent * 0.05);
  return {
    title: `Residential Lease — ${property}`,
    kicker: `${landlord} → ${tenant} · ${WORLDS[setting].city}`,
    lead: `${money(rent)} per month for ${months} months. Move-in total ${money(moveIn)} (first month ${money(firstMonth)}, deposit ${money(deposit)}${petDeposit ? `, pet deposit ${money(petDeposit)}` : ''}).`,
    tags: [`${money(rent)}/mo`, `${months} months`, pets === 'allowed' ? 'Pets allowed' : 'No pets'],
    blocks: [
      { type: 'fields', title: 'Parties & property', rows: [
        { label: 'Landlord', value: landlord },
        { label: 'Tenant', value: tenant },
        { label: 'Property', value: property },
        { label: 'Term', value: `${months} months, starting ${dateOf(rng)}` },
        { label: 'Monthly rent', value: money(rent) },
        { label: 'Parking', value: parking === 'included' ? 'One space included' : parking === 'paid' ? `One space, ${money(parkingFee)}/month` : 'No parking included' },
        { label: 'Pets', value: pets === 'allowed' ? `Allowed with ${money(petDeposit)} pet deposit` : 'No pets permitted' },
      ] },
      { type: 'fields', title: 'Move-in costs (adds up)', rows: [
        { label: 'First month (rent + parking)', value: money(firstMonth) },
        { label: 'Security deposit (one month)', value: money(deposit) },
        ...(petDeposit ? [{ label: 'Pet deposit', value: money(petDeposit) }] : []),
        { label: 'Total due at signing', value: money(moveIn) },
        { label: `Total over the ${months}-month term`, value: money(totalTerm) },
      ] },
      { type: 'bullets', title: 'House rules', items: [
        'Rent due on the 1st; 5-day grace period',
        `Late fee ${money(lateFee)} after the grace period`,
        'No smoking inside the unit',
        'Quiet hours 10 PM – 7 AM',
        pets === 'allowed' ? 'Pets must be registered with management; tenant liable for pet damage' : 'No pets, including visiting animals kept overnight',
        parking === 'none' ? 'No parking on the premises; street parking only' : 'Park only in the assigned space; unregistered vehicles may be towed',
      ] },
      { type: 'bullets', title: 'Standard clauses', items: [
        'Tenant is responsible for utilities unless stated otherwise in writing',
        'Landlord may enter with 24 hours written notice, except in emergency',
        'No subletting or assignment without written consent',
        'Deposit returned within 21 days of move-out, less lawful deductions with an itemised statement',
        'Early termination requires 60 days notice and a fee of one month\'s rent',
        'Either party may decline renewal with 30 days notice before the term ends',
      ] },
      { type: 'fields', title: 'Signatures', rows: [
        { label: 'Landlord', value: `${landlord} — Signature: __________  Date: __________` },
        { label: 'Tenant', value: `${tenant} — Signature: __________  Date: __________` },
      ] },
    ],
    short: `Lease — ${tenant}, ${money(rent)}/mo`,
    data: { landlord, tenant, property, rent, months, deposit, petDeposit, parkingFee, moveIn, totalTerm, pets, parking },
  };
}

function RentalTool() {
  const [seed, setSeed] = useState('rental1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [landlord, setLandlord] = useState('');
  const [tenant, setTenant] = useState('');
  const [property, setProperty] = useState('');
  const [rent, setRent] = useState('');
  const [term, setTerm] = useState('12');
  const [pets, setPets] = useState('allowed');
  const [parking, setParking] = useState('included');
  const sheet = useMemo(() => genRental(seed, setting, landlord, tenant, property, rent, term, pets, parking), [seed, setting, landlord, tenant, property, rent, term, pets, parking]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Landlord (optional)" value={landlord} onChange={setLandlord} placeholder="Property group or name" />
        <TextField label="Tenant (optional)" value={tenant} onChange={setTenant} placeholder="Tenant name" />
        <TextField label="Unit & address (optional)" value={property} onChange={setProperty} placeholder="Unit 4B, 1234 Example Ave" />
        <TextField label="Monthly rent in $ (optional)" value={rent} onChange={setRent} placeholder="e.g. 1850" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Seg label="Term" value={term} onChange={setTerm}
          options={[['6', '6 months'], ['12', '12 months'], ['24', '24 months']]} />
        <Seg label="Pets" value={pets} onChange={setPets}
          options={[['allowed', 'Allowed'], ['none', 'Not allowed']]} />
        <Seg label="Parking" value={parking} onChange={setParking}
          options={[['included', 'Included'], ['paid', 'Paid space'], ['none', 'None']]} />
      </div>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="rental-agreement" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- medical chart ---------------- */

const COMPLAINTS: Record<string, { label: string; icd: Array<[string, string]>; assessment: string[]; treatment: string[]; severity: [number, number] }> = {
  gunshot: { label: 'Gunshot wound', icd: [['S71.102A', 'Unspecified open wound, left thigh, initial encounter'], ['T14.90XA', 'Injury, unspecified, initial encounter']],
    assessment: ['Single GSW, bleeding controlled with tourniquet', 'Pale and tachycardic; signs of hypovolaemia'], treatment: ['Tourniquet high and tight, time marked', 'Large-bore IV x2, fluids running', 'Analgesia titrated; kept warm, nil by mouth'], severity: [2, 3] },
  stab: { label: 'Stab wound', icd: [['S31.109A', 'Unspecified open wound of abdominal wall'], ['T14.8XXA', 'Other injury of unspecified body region']],
    assessment: ['Single stab wound, object removed before arrival', 'Abdomen tender; FAST exam requested'], treatment: ['Wound packed and dressed', 'IV access, bloods taken, type & screen', 'Broad-spectrum antibiotics started'], severity: [2, 3] },
  crash: { label: 'Car crash', icd: [['S06.0X0A', 'Concussion without loss of consciousness'], ['S22.39XA', 'Fracture of one rib, unspecified side']],
    assessment: ['Restrained driver, airbag deployed', 'Seatbelt bruising; chest tender on palpation'], treatment: ['C-spine cleared clinically', 'Chest X-ray and CT head ordered', 'Analgesia and observation'], severity: [1, 2] },
  fall: { label: 'Fall', icd: [['S82.61XA', 'Displaced fracture of lateral malleolus, right fibula'], ['S00.83XA', 'Contusion of other part of head']],
    assessment: ['Fall from height onto concrete', 'Ankle deformed, neurovascularly intact'], treatment: ['Splinted in position found', 'X-ray ankle and pelvis', 'Ice, elevation, analgesia'], severity: [1, 2] },
  overdose: { label: 'Overdose', icd: [['T40.1X1A', 'Poisoning by heroin, accidental'], ['R40.20', 'Unspecified coma']],
    assessment: ['Pinpoint pupils, respiratory rate depressed', 'Responded to naloxone with improved breathing'], treatment: ['Naloxone administered, response charted', 'Continuous pulse oximetry', 'Observation for re-sedation; addiction referral offered'], severity: [2, 3] },
  chest: { label: 'Chest pain', icd: [['R07.9', 'Chest pain, unspecified'], ['I21.4', 'Non-ST elevation myocardial infarction']],
    assessment: ['Central crushing chest pain radiating to jaw', 'ECG changes noted; troponin sent'], treatment: ['Aspirin and GTN given', 'Cardiac monitoring, IV access', 'Cardiology referral; cath lab alerted'], severity: [2, 3] },
  assault: { label: 'Assault', icd: [['S01.81XA', 'Laceration without foreign body of other part of head'], ['S02.2XXA', 'Fracture of nasal bones']],
    assessment: ['Facial injuries consistent with assault', 'No loss of consciousness reported'], treatment: ['Laceration cleaned and sutured', 'CT facial bones ordered', 'Police liaison offered; photographs with consent'], severity: [1, 2] },
  burn: { label: 'Burn', icd: [['T23.201A', 'Burn of second degree of right hand'], ['T31.10', 'Burns involving 10-19% of body surface']],
    assessment: ['Partial-thickness burns, blistering present', 'Airway clear; no singed nasal hairs'], treatment: ['Cooled under running water 20 minutes', 'Sterile non-adherent dressings', 'Fluids calculated by TBSA; burns unit referral'], severity: [1, 3] },
};

function vitalsFor(rng: Rng, severity: number, improved: boolean) {
  const base = severity === 3
    ? { bp: [78, 95, 45, 58], hr: [118, 142], rr: [24, 32], spo2: [84, 91], temp: [35.8, 36.6] }
    : severity === 2
      ? { bp: [98, 118, 62, 78], hr: [98, 118], rr: [19, 25], spo2: [92, 95], temp: [36.4, 37.4] }
      : { bp: [116, 132, 72, 86], hr: [74, 94], rr: [14, 19], spo2: [96, 99], temp: [36.6, 37.2] };
  const lift = improved ? 1 : 0;
  return {
    bp: `${rng.int(base.bp[0] + lift * 8, base.bp[1] + lift * 8)}/${rng.int(base.bp[2] + lift * 5, base.bp[3] + lift * 5)} mmHg`,
    hr: `${rng.int(Math.max(60, base.hr[0] - lift * 12), base.hr[1] - lift * 12)} bpm`,
    rr: `${rng.int(Math.max(12, base.rr[0] - lift * 3), base.rr[1] - lift * 3)}/min`,
    spo2: `${Math.min(100, rng.int(base.spo2[0] + lift * 3, base.spo2[1] + lift * 3))}%`,
    temp: `${(base.temp[0] + rng.next() * (base.temp[1] - base.temp[0])).toFixed(1)} °C`,
    gcs: severity === 3 ? `${rng.int(8, 12) + lift * 2} / 15` : severity === 2 ? `${rng.int(13, 14) + lift} / 15` : '15 / 15',
  };
}

function genChart(seed: string, setting: Setting, complaintId: string, patientInput: string, hospitalInput: string): Sheet {
  const rng = makeRng(`${seed}:medical-chart`);
  const complaint = COMPLAINTS[complaintId];
  const person = makePerson(rng);
  const patient = clean(patientInput) || person.full;
  const age = rng.int(19, 78);
  const hospital = clean(hospitalInput) || (setting === 'leonida' ? rng.pick(['Leonida General Hospital', 'Vice City Medical Center']) : rng.pick(['Pillbox Hill Medical Center', 'Mount Zonah Medical Center', 'Sandy Shores Medical Center']));
  const severity = rng.int(complaint.severity[0], complaint.severity[1]);
  const field = vitalsFor(rng, severity, false);
  const ed = vitalsFor(rng, severity, true);
  const unit = `Medic ${rng.int(1, 24)}`;
  const disposition = severity === 3
    ? rng.pick(['Admitted — ICU', 'To theatre, then ICU', 'Admitted — high dependency unit'])
    : severity === 2
      ? rng.pick(['Admitted — surgical ward', 'Admitted for observation overnight', 'Transferred to specialist unit'])
      : rng.pick(['Discharged home with advice sheet', 'Discharged to GP follow-up', 'Discharged; return if symptoms worsen']);
  const vitalRows = (v: ReturnType<typeof vitalsFor>) => [
    { label: 'Blood pressure', value: v.bp }, { label: 'Heart rate', value: v.hr },
    { label: 'Respirations', value: v.rr }, { label: 'SpO2', value: v.spo2 },
    { label: 'Temperature', value: v.temp }, { label: 'GCS', value: v.gcs },
  ];
  return {
    title: `Patient Care Record — ${patient}`,
    kicker: `${hospital} · ${complaint.label} · ${unit}`,
    lead: `Chief complaint: ${complaint.label.toLowerCase()}. ${complaint.assessment[0]}.`,
    tags: [complaint.label, hospital, disposition],
    blocks: [
      { type: 'fields', title: 'Patient & call', rows: [
        { label: 'Patient', value: patient },
        { label: 'Age / sex', value: `${age} / ${person.gender === 'male' ? 'M' : 'F'}` },
        { label: 'Date of birth', value: dateOf(rng).replace(/202[56]/, String(2026 - age)) },
        { label: 'EMS unit', value: unit },
        { label: 'Receiving hospital', value: hospital },
        { label: 'Allergies', value: rng.pick(['NKDA', 'Penicillin', 'Latex', 'Unknown']) },
        { label: 'Chart number', value: caseNo(rng, 'PCR') },
      ] },
      { type: 'fields', title: 'Field vitals (on scene)', rows: vitalRows(field) },
      { type: 'fields', title: 'ED vitals (on arrival)', rows: vitalRows(ed) },
      { type: 'bullets', title: 'Assessment', items: complaint.assessment },
      { type: 'bullets', title: 'Treatment given', items: complaint.treatment },
      { type: 'options', title: 'ICD-10 codes', items: complaint.icd.map(([code, desc]) => ({ name: code, note: desc })) },
      { type: 'fields', title: 'Disposition', rows: [
        { label: 'Outcome', value: disposition },
        { label: 'Handover to', value: `${rng.pick(['Dr.', 'Nurse'])} ${makePerson(rng).full}, Emergency Department` },
        { label: 'Signed', value: `${unit} crew — ${dateOf(rng)}, ${timeOf(rng)}` },
      ] },
    ],
    short: `Chart — ${patient}, ${complaint.label}`,
    data: { patient, age, complaint: complaint.label, hospital, unit, severity, fieldVitals: field, edVitals: ed, icd10: complaint.icd.map(([code]) => code), disposition },
  };
}

function ChartTool() {
  const [seed, setSeed] = useState('medical-chart1');
  const [setting, setSetting] = useState<Setting>('los-santos');
  const [complaint, setComplaint] = useState('gunshot');
  const [patient, setPatient] = useState('');
  const [hospital, setHospital] = useState('');
  const sheet = useMemo(() => genChart(seed, setting, complaint, patient, hospital), [seed, setting, complaint, patient, hospital]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Chief complaint" value={complaint} onChange={setComplaint}
          options={Object.entries(COMPLAINTS).map(([id, c]) => [id, c.label] as [string, string])} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Patient name (optional)" value={patient} onChange={setPatient} placeholder="Patient name" />
        <TextField label="Receiving hospital (optional)" value={hospital} onChange={setHospital} placeholder="Hospital name" />
      </div>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="medical-chart" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- dialogue builder ---------------- */

const SCENES: Record<string, { label: string; npcRole: string; setup: string[]; lines: Array<[string, string]>; pushback: Array<[string, string]>; staging: string[] }> = {
  street: { label: 'Street encounter', npcRole: 'Street contact',
    setup: ['The player is approached outside a corner store by someone who clearly knows their face.', 'A stranger falls into step beside the player and starts talking like an old friend.'],
    lines: [['NPC', 'Hey. Hey — I know you. You run with the crew from the east side, right?'], ['PLAYER', 'Depends who is asking.'], ['NPC', '[glances around] Relax. I got work, the kind that pays cash and asks nothing.'], ['PLAYER', 'What kind of work?'], ['NPC', 'A car needs moving tonight. No questions, full tank, five hundred. You in or not?']],
    pushback: [['PLAYER', 'Sounds like a setup. Walk away.'], ['NPC', '[hands up, smiling] Smart. That is why I picked you. Here — [offers a burner phone] — when you change your mind.'], ['PLAYER', 'And if I do not?'], ['NPC', 'Then forget my face. I will forget yours.']],
    staging: ['NPC starts 10 metres away, closes distance slowly', 'Keep bystanders nearby — witnesses raise the stakes', 'End the scene the moment the player decides; do not oversell'] },
  traffic: { label: 'Traffic stop', npcRole: 'Police officer',
    setup: ['Lights in the mirror. The officer approaches on the driver side, hand near the belt.', 'The player is pulled over for a broken tail light that may or may not be broken.'],
    lines: [['OFFICER', 'Evening. Licence and registration, please.'], ['PLAYER', 'What did I do, officer?'], ['OFFICER', 'Tail light is out, and you rolled that stop sign back there. Step out of the vehicle for me.'], ['PLAYER', 'Am I under arrest?'], ['OFFICER', 'Not yet. Step out, keep your hands where I can see them, and we will keep it that way.']],
    pushback: [['PLAYER', 'I know my rights. I am not getting out.'], ['OFFICER', '[calm, into radio] Dispatch, send a second unit to my location. [to player] We can do this slow or fast. Slow involves a tow truck.'], ['PLAYER', 'Fine. Fine!'], ['OFFICER', 'Good choice. Hands on the roof.']],
    staging: ['Officer never turns their back on the car', 'Radio calls sell the scene — use them', 'Escalate only as fast as the player does'] },
  shop: { label: 'Shop counter', npcRole: 'Shopkeeper',
    setup: ['The bell over the door rings. The shopkeeper looks up from a magazine and does not smile.', 'A small store, late. The owner is counting the till and watching the player in the mirror.'],
    lines: [['SHOPKEEPER', 'We close in ten minutes. Whatever you need, make it quick.'], ['PLAYER', 'I need something that is not on the shelf.'], ['SHOPKEEPER', '[sets the magazine down] Then you need a different shop.'], ['PLAYER', 'Marco said you would help.'], ['SHOPKEEPER', '[long pause] Marco talks too much. Back room. Two minutes, no phone.']],
    pushback: [['PLAYER', 'I will pay double.'], ['SHOPKEEPER', 'Money is not the problem, friend. Attention is. Come back tomorrow, same time, alone.'], ['PLAYER', 'And then?'], ['SHOPKEEPER', 'Then we see if Marco was right about you.']],
    staging: ['Keep the counter between NPC and player until trust is earned', 'A second customer entering is a perfect interruption', 'Let silence do the work — pause before answers'] },
  deal: { label: 'The deal', npcRole: 'Fixer',
    setup: ['A parking structure, top floor. The fixer is already there, leaning on a car that is not theirs.', 'Two cars, engines off, windows down. Nobody gets out first.'],
    lines: [['FIXER', 'You brought it?'], ['PLAYER', 'Show me yours first.'], ['FIXER', '[laughs] Nobody trusts anybody anymore. Fine. [opens the trunk a crack] Count it.'], ['PLAYER', 'It is short.'], ['FIXER', 'It is exactly what we agreed, minus what you owe from last time. We good?']],
    pushback: [['PLAYER', 'We are not good. I want the rest.'], ['FIXER', '[closes the trunk] Then we have a problem, and problems here get loud. Walk away with what you have, or stay and explain to my friends.'], ['PLAYER', '...We are good.'], ['FIXER', 'Smart. Pleasure, as always.']],
    staging: ['Distance is tension — nobody stands close', 'Name a price and a consequence early', 'Have an exit line ready for either outcome'] },
  interrogation: { label: 'Interrogation', npcRole: 'Detective',
    setup: ['A bare room, a humming light, two coffees going cold. The detective sits down slowly.', 'The player has been waiting an hour. The detective enters with a thin folder and a friendly face.'],
    lines: [['DETECTIVE', 'Thanks for coming in. This is just a chat — you are free to leave.'], ['PLAYER', 'Then maybe I will.'], ['DETECTIVE', '[slides a photo across] Before you do. Recognise this car?'], ['PLAYER', 'Never seen it.'], ['DETECTIVE', 'Funny. It was seen outside your building, twice, the night your friend disappeared. Help me help you.']],
    pushback: [['PLAYER', 'I want a lawyer.'], ['DETECTIVE', '[closes the folder, stands] Your right. Interview over. [at the door] For what it is worth, I believed the first half of your story.'], ['PLAYER', 'What happens now?'], ['DETECTIVE', 'Now we both wait to see what the cameras say.']],
    staging: ['Friendly is scarier than shouting — stay pleasant', 'One prop only: the photo, the folder, the coffee', 'Respect the lawyer line instantly; it builds trust in the scene'] },
  hospital: { label: 'Hospital', npcRole: 'Doctor',
    setup: ['A curtained bay, monitors beeping. The doctor reads the chart before looking at the player.', 'The player wakes up in a hospital bed. A doctor is checking the drip.'],
    lines: [['DOCTOR', 'You are awake. Do not sit up yet — you lost a lot of blood.'], ['PLAYER', 'How long was I out?'], ['DOCTOR', 'Six hours. Whoever dropped you off did not stay for questions.'], ['PLAYER', 'Can I leave?'], ['DOCTOR', 'You can sign out against advice. I would not. And the police will want a word either way.']],
    pushback: [['PLAYER', 'I am leaving. Now.'], ['DOCTOR', '[steps back, hands up] Your body, your choice. Take the prescription, change the dressing daily, and if you spike a fever, come back or die — those are the options.'], ['PLAYER', '...Thanks, doc.'], ['DOCTOR', 'Thank me by not coming back like this.']],
    staging: ['Medical detail sells it: drip, dressing, monitor rhythm', 'The police mention is a hook, not a threat', 'Let the player choose to stay or go — both are good scenes'] },
  bar: { label: 'Bar', npcRole: 'Bartender',
    setup: ['A quiet bar, one regular asleep at the end. The bartender polishes a glass and waits.', 'Neon, low music, a bartender who has heard everything twice.'],
    lines: [['BARTENDER', 'What are you drinking?'], ['PLAYER', 'Information, if you are pouring.'], ['BARTENDER', '[pours a whiskey anyway] That costs more than the whiskey.'], ['PLAYER', 'Name it.'], ['BARTENDER', 'A favour. My nephew needs a ride out of the city tonight, no questions. Then I will tell you where your friend drinks now.']],
    pushback: [['PLAYER', 'I do not do favours for strangers.'], ['BARTENDER', '[shrugs, takes the glass back] Then drink somewhere else, stranger.'], ['PLAYER', 'Wait. What time?'], ['BARTENDER', '[smiles for the first time] Midnight. Back door. Do not be late.']],
    staging: ['The bar is neutral ground — enforce it in character', 'Regulars are scenery until they are not', 'Every answer costs something: money, time or a favour'] },
};

function genDialogue(seed: string, setting: Setting, sceneId: string): Sheet {
  const rng = makeRng(`${seed}:dialogue`);
  const scene = sceneId === 'any' ? SCENES[rng.pick(Object.keys(SCENES))] : SCENES[sceneId];
  const place = rng.pick(placesOf(setting));
  const npc = makePerson(rng);
  const script = scene.lines.map(([who, line]) => `${who}: ${line}`).join('\n');
  const branch = scene.pushback.map(([who, line]) => `${who}: ${line}`).join('\n');
  return {
    title: `${scene.label} — ${npc.full} (${scene.npcRole})`,
    kicker: `Dialogue script · ${place.name}, ${WORLDS[setting].city}`,
    lead: rng.pick(scene.setup),
    tags: [scene.label, scene.npcRole, place.name],
    blocks: [
      { type: 'fields', title: 'Setup', rows: [
        { label: 'Scene', value: scene.label },
        { label: 'NPC', value: `${npc.full} — ${scene.npcRole}` },
        { label: 'Location', value: `${cap(rng.pick(place.spots))}, ${place.name}` },
        { label: 'Time', value: rng.pick(['Dawn', 'Midday', 'Golden hour', 'Just after dark', 'Midnight']) },
      ] },
      { type: 'text', title: 'Main script', text: script },
      { type: 'text', title: 'Branch — the player pushes back', text: branch },
      { type: 'bullets', title: 'Staging notes for staff', items: scene.staging },
      { type: 'text', title: 'Playing the NPC', text: 'Learn the beats, not the exact words. If the player goes off-script, answer in character and steer back to the offer, the question or the choice — every scene here ends on a decision the player has to make.' },
    ],
    short: `${scene.label} dialogue — ${npc.full}`,
    data: { scene: scene.label, npc: npc.full, role: scene.npcRole, location: place.name, script, pushback: branch, staging: scene.staging },
  };
}

function DialogueTool() {
  const [seed, setSeed] = useState('dialogue1');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [scene, setScene] = useState('any');
  const sheet = useMemo(() => genDialogue(seed, setting, scene), [seed, setting, scene]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <Seg label="Scene" value={scene} onChange={setScene}
          options={[['any', 'Any'], ...Object.entries(SCENES).map(([id, s]) => [id, s.label] as [string, string])]} />
      </div>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="dialogue" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- router ---------------- */

export default function GtaRoleplay5Tools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'gta-police-report-generator': return <PoliceReportTool />;
    case 'gta-court-document-generator': return <CourtTool />;
    case 'gta-search-warrant-generator': return <WarrantTool />;
    case 'gta-rental-agreement-generator': return <RentalTool />;
    case 'gta-medical-chart-generator': return <ChartTool />;
    case 'gta-dialogue-builder': return <DialogueTool />;
    default: return null;
  }
}
