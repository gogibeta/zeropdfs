import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { downloadBlob } from '../lib/sanitize';
import { FRAMEWORK_BUNDLES, KNOWN_HASH_NAMES } from './fivemData';

/**
 * FiveM build tools (batch 70): server.cfg generator, FiveM config
 * generator (server-type presets + split config pack), ESX / QBCore /
 * Standalone resource generators and the GetHashKey hash generator.
 * Data, defaults and logic extracted from the gtatools.net download
 * (~/workspace/competitor-research/gtatools.net) and reimplemented
 * natively in ZeroPDF's theme — same bundles, same defaults, same
 * generated files as the source tools.
 */

const labelCls = 'block text-xs font-medium mb-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';
const hintCls = 'text-xs text-neutral-500 mt-1';

function CopyBtn({ text, label = 'Copy' }: { text: () => string; label?: string }) {
  const [msg, setMsg] = useState('');
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        className="btn-primary min-h-[44px] text-xs"
        onClick={async () => {
          try { await navigator.clipboard.writeText(text()); setMsg('Copied'); }
          catch { setMsg('Copy failed — clipboard unavailable'); }
          window.setTimeout(() => setMsg(''), 2500);
        }}
      >{label}</button>
      {msg && <span className="text-xs text-emerald-600 dark:text-emerald-400" role="status">{msg}</span>}
    </span>
  );
}

function Toggle({ label, hint, on, onChange, disabled }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button" aria-pressed={on} disabled={disabled}
      onClick={() => onChange(!on)}
      className="flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 px-3 py-2 text-left disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <span aria-hidden="true" className={`relative h-5 w-9 shrink-0 rounded-full ${on ? 'bg-blue-600' : 'bg-neutral-300 dark:bg-neutral-700'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold">{label}</span>
        {hint && <span className="block text-xs text-neutral-500">{hint}</span>}
      </span>
    </button>
  );
}

function CodeBlock({ code, maxH = 'max-h-[480px]' }: { code: string; maxH?: string }) {
  return (
    <pre className={`overflow-auto rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3 font-mono text-xs leading-relaxed whitespace-pre ${maxH}`}>{code}</pre>
  );
}

const cfgStr = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const luaStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`;
const comment = (line: string, note: string) => `${line.padEnd(Math.max(44, line.length + 2))}# ${note}`;

/* ================= server.cfg engine ================= */

export const GTA_BUILDS = [
  { id: '3889', label: '3889 · The Kortz Center Heist' },
  { id: '3751', label: '3751 · A Safehouse in the Hills' },
  { id: '3570', label: '3570 · Money Fronts' },
  { id: '3407', label: '3407 · Agents of Sabotage' },
  { id: '3258', label: '3258 · Bottom Dollar Bounties' },
  { id: '3095', label: '3095 · The Chop Shop' },
  { id: '2944', label: '2944 · San Andreas Mercenaries' },
  { id: '2802', label: '2802 · Los Santos Drug Wars' },
  { id: '2699', label: '2699 · The Criminal Enterprises' },
  { id: '2545', label: '2545 · The Contract' },
  { id: '2372', label: '2372 · Los Santos Tuners' },
  { id: '2189', label: '2189 · Cayo Perico Heist' },
  { id: 'none', label: "Don't pin a build (Enhanced)" },
];

const VMENU_MENUS: Array<[string, string]> = [
  ['vMenu.PlayerOptions.All', 'Player options'],
  ['vMenu.VehicleOptions.All', 'Vehicle options'],
  ['vMenu.VehicleSpawner.All', 'Vehicle spawner'],
  ['vMenu.SavedVehicles.Menu', 'Saved vehicles'],
  ['vMenu.PersonalVehicle.Menu', 'Personal vehicle'],
  ['vMenu.PlayerAppearance.Menu', 'Appearance'],
  ['vMenu.WeaponOptions.All', 'Weapons'],
  ['vMenu.WeaponLoadouts.Menu', 'Weapon loadouts'],
  ['vMenu.OnlinePlayers.Menu', 'Online players'],
  ['vMenu.VoiceChat.Menu', 'Voice chat'],
  ['vMenu.NoClip', 'Noclip'],
];

interface Admin { identifier: string; role: string }
interface CfgOptions {
  framework: string; ip: string; port: string; maxClients: string;
  licenseKey: string; onesync: string; build: string;
  population: boolean; steamAuth: boolean; scriptHook: boolean;
  endpointPrivacy: boolean; pureLevel: string; lockdown: string;
  privateServer: boolean; rconPassword: string;
  db: { host: string; port: string; user: string; password: string; database: string };
  locale: string; resources: Record<string, boolean>;
  extraResources: string; extraLines: string; admins: Admin[];
  vmenu?: { everyone: string[]; staffOnly: boolean; toggleKey: number };
}

function defaultCfg(framework: string): CfgOptions {
  const bundle = FRAMEWORK_BUNDLES[framework];
  const resources: Record<string, boolean> = {};
  for (const r of bundle.resources) resources[r.name] = !!(r.on || r.locked);
  return {
    framework, ip: '0.0.0.0', port: '30120', maxClients: '48',
    licenseKey: '', onesync: 'on',
    build: bundle.game === 'rdr3' ? '1491' : '3889',
    population: true, steamAuth: framework === 'vorp', scriptHook: false,
    endpointPrivacy: true, pureLevel: '', lockdown: 'inactive',
    privateServer: false, rconPassword: '',
    db: { host: 'localhost', port: '3306', user: 'root', password: '', database: bundle.dbName },
    locale: 'en', resources, extraResources: '', extraLines: '', admins: [],
  };
}

const IDENTIFIER_TYPES = [
  { id: 'license', label: 'Rockstar license', re: /^license:[0-9a-f]{40}$/, example: 'license:3f6c1e0b9a7d42c58e1f0a6b2d4c8e9f71a3b5c7' },
  { id: 'license2', label: 'Rockstar license 2', re: /^license2:[0-9a-f]{40}$/, example: 'license2:…' },
  { id: 'fivem', label: 'Cfx.re account', re: /^fivem:\d{1,12}$/, example: 'fivem:1234567' },
  { id: 'discord', label: 'Discord', re: /^discord:\d{17,20}$/, example: 'discord:123456789012345678' },
  { id: 'steam', label: 'Steam', re: /^steam:1100001[0-9a-f]{8}$/, example: 'steam:110000112345678' },
  { id: 'xbl', label: 'Xbox Live', re: /^xbl:\d{10,20}$/, example: 'xbl:2535412345678901' },
  { id: 'live', label: 'Microsoft', re: /^live:\d{10,20}$/, example: 'live:1055518112345678' },
];

function cleanIdentifier(raw: string): string {
  let t = raw.trim().replace(/^identifier\./i, '');
  const m = /^([a-z0-9]+):(.*)$/i.exec(t);
  if (m) {
    const type = m[1].toLowerCase();
    t = `${type}:${/^(license2?|steam)$/.test(type) ? m[2].toLowerCase() : m[2]}`;
  }
  return t;
}

function identifierProblem(raw: string): string | null {
  const t = cleanIdentifier(raw);
  if (!t) return 'is empty';
  if (/^ip:/i.test(t)) return 'is an IP address; IPs change, use the license or Discord identifier';
  const m = /^([a-z0-9]+):/.exec(t);
  if (!m) return 'needs a type prefix such as license: or discord:';
  const type = IDENTIFIER_TYPES.find((x) => x.id === m[1]);
  if (!type) return `has an unknown type "${m[1]}:"`;
  if (type.re.test(t)) return null;
  if (type.id === 'license' || type.id === 'license2') return 'should be 40 hex characters after license:';
  if (type.id === 'discord') return 'should be the 17–20 digit Discord user ID';
  if (type.id === 'steam') return 'should be steam:1100001 followed by 8 hex characters';
  return 'does not look like a valid identifier';
}

function connectionString(db: CfgOptions['db']): string {
  const user = encodeURIComponent(db.user.trim() || 'root');
  const pass = db.password ? `:${encodeURIComponent(db.password)}` : '';
  const host = db.host.trim() || 'localhost';
  const port = db.port.trim() && db.port.trim() !== '3306' ? `:${db.port.trim()}` : '';
  const name = encodeURIComponent(db.database.trim() || 'fivem');
  return `mysql://${user}${pass}@${host}${port}/${name}?charset=utf8mb4`;
}

interface CfgFile { name: string; code: string; display: string }
interface CfgResult { files: CfgFile[]; problems: Array<{ level: string; text: string }> }

function buildServerCfg(o: CfgOptions, split: boolean, header: string): CfgResult {
  const bundle = FRAMEWORK_BUNDLES[o.framework];
  const problems: Array<{ level: string; text: string }> = [];
  const warn = (text: string) => problems.push({ level: 'warning', text });
  const info = (text: string) => problems.push({ level: 'info', text });
  const on = (name: string) => {
    const r = bundle.resources.find((x) => x.name === name);
    return !!(r && (r.locked || o.resources[name]));
  };
  const extra = o.extraResources.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const validName = /^(\[[A-Za-z0-9_.\- ]+\]|[A-Za-z0-9_.\-]+)$/;
  for (const name of extra) if (!validName.test(name)) warn(`"${name}" is not a valid resource folder name.`);
  for (const r of bundle.resources) {
    if (!on(r.name)) continue;
    for (const need of r.needs || []) {
      if (!on(need) && !extra.includes(need)) warn(`${r.name} needs ${need}, which is not started. Turn ${need} on or add it to extra resources.`);
    }
  }

  const port = /^\d+$/.test(o.port.trim()) ? Number(o.port) : null;
  const portOk = port !== null && port >= 1 && port <= 65535;
  if (!portOk) warn('The port must be a number between 1 and 65535. 30120 is the FiveM default.');
  const ip = o.ip.trim() || '0.0.0.0';
  if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip) || ip.split('.').some((p) => Number(p) > 255)) {
    warn(`${ip} is not an IPv4 address. Use 0.0.0.0 to listen on every interface.`);
  }
  const endpoint = `${ip}:${portOk ? port : 30120}`;

  const slots = /^\d+$/.test(o.maxClients.trim()) ? Number(o.maxClients) : null;
  if (slots === null || slots < 1 || slots > 2048) warn('Max players must be a number between 1 and 2048.');
  else {
    if (slots >= 32 && o.onesync === 'off') warn(`${slots} slots need OneSync. Set OneSync to on (32 or more slots).`);
    if (slots > 64 && o.onesync === 'legacy') warn('More than 64 slots need OneSync on, not legacy.');
    if (slots > 48) info('Above 48 slots the key\'s account needs Element Club Argentum or higher; 48 is the free maximum.');
  }
  if (o.onesync === 'off' && (o.framework === 'qbcore' || o.framework === 'qbox')) warn(`${bundle.label} needs OneSync; turn it on.`);
  if (o.onesync === 'legacy') info('OneSync legacy is a compatibility mode for old scripts and stops at 64 slots. Use on unless an old script needs it.');

  const key = o.licenseKey.trim();
  if (!key) warn('No license key yet. Get one at portal.cfx.re → Server Registration Keys; it starts with cfxk_.');
  else if (!/^cfxk_/i.test(key)) warn('That license key does not start with cfxk_. Keys from portal.cfx.re → Server Registration Keys do.');

  const maskedKey = key ? `${key.slice(0, 5)}${'•'.repeat(Math.min(16, Math.max(0, key.length - 9)))}${key.slice(-4)}` : 'cfxk_••••••••';
  const serverLines: string[] = [];
  const serverDisplay: string[] = [];
  const pushBoth = (line: string, display?: string) => { serverLines.push(line); serverDisplay.push(display ?? line); };

  pushBoth(`# ${header}`);
  pushBoth('# Generated in your browser. Nothing you typed was uploaded.');
  pushBoth('');
  pushBoth(comment(`endpoint_add_tcp "${endpoint}"`, 'TCP endpoint'));
  pushBoth(comment(`endpoint_add_udp "${endpoint}"`, 'UDP endpoint'));
  pushBoth('');
  pushBoth(comment(`sv_maxclients ${slots ?? 48}`, slots !== null && slots > 48 ? 'above the 48 free maximum' : 'player slots'));
  pushBoth(
    comment(`sv_licenseKey ${cfgStr(key || 'cfxk_')}`, 'portal.cfx.re → Server Registration Keys'),
    comment(`sv_licenseKey ${cfgStr(maskedKey)}`, 'portal.cfx.re → Server Registration Keys'),
  );
  if (bundle.game === 'rdr3') {
    pushBoth(comment('set gamename rdr3', 'run as a RedM server'));
    pushBoth(comment(`sv_enforceGameBuild ${o.build || '1491'}`, 'current RedM build'));
  } else if (o.build !== 'none') {
    const buildLabel = GTA_BUILDS.find((b) => b.id === o.build)?.label.split('· ')[1] || '';
    pushBoth(comment(`sv_enforceGameBuild ${o.build}`, buildLabel || 'pinned game build'));
  } else {
    pushBoth('# No sv_enforceGameBuild line: the server uses the newest build.');
  }
  pushBoth(comment(`set onesync ${o.onesync}`, 'OneSync mode'));
  if (!o.population) pushBoth(comment('set onesync_population false', 'no ambient peds or traffic'));
  pushBoth(comment(`sv_endpointPrivacy ${o.endpointPrivacy ? 'true' : 'false'}`, o.endpointPrivacy ? 'hide player IPs in public reports' : 'player IPs shown in public reports'));
  pushBoth(comment(`sv_scriptHookAllowed ${o.scriptHook ? '1' : '0'}`, o.scriptHook ? 'lets clients use Script Hook V mods (not recommended)' : 'block Script Hook V mods'));
  if (o.steamAuth) pushBoth(comment('set sv_enforceSteamAuth true', 'players must link Steam to their Cfx.re account'));
  if (o.pureLevel) pushBoth(comment(`sv_pureLevel ${o.pureLevel}`, o.pureLevel === '2' ? 'block every modified client file' : 'block modified game files'));
  if (o.lockdown !== 'inactive') pushBoth(comment(`sv_entityLockdown ${o.lockdown}`, o.lockdown === 'strict' ? "clients can't create any networked entity" : "clients can't create script entities"));
  if (o.privateServer) pushBoth(comment('sv_master1 ""', 'hide the Connect button in the server browser'));
  if (o.rconPassword) {
    pushBoth(
      comment(`rcon_password ${cfgStr(o.rconPassword)}`, 'RCON is open on UDP; keep this long and secret'),
      comment(`rcon_password ${cfgStr('•'.repeat(8))}`, 'RCON is open on UDP; keep this long and secret'),
    );
    if (o.rconPassword.length < 12) warn('RCON password is short. Use at least 12 random characters, or leave it empty to keep RCON off.');
  }
  if (o.steamAuth) info('sv_enforceSteamAuth needs server version 38004 or newer.');
  if (o.scriptHook) warn('Script Hook is allowed: players can run single-player mod menus on your server.');
  if (o.lockdown === 'strict') info('sv_entityLockdown strict blocks every client-created entity. Scripts must spawn vehicles and objects on the server (e.g. CreateVehicleServerSetter).');

  // Framework convars
  const convars: string[] = [];
  if (on('chat')) convars.push(comment('setr chat_showOnChatOnly false', 'system messages in chat'));
  if (o.framework === 'qbcore') {
    convars.push(comment(`setr qb_locale ${cfgStr(o.locale)}`, 'qb-core language'));
    if (on('qb-target')) convars.push(comment('setr UseTarget true', 'qb resources use qb-target'));
    else convars.push(comment('setr UseTarget false', 'qb resources use markers instead of qb-target'));
  }
  if (o.framework === 'qbox') {
    convars.push(comment(`setr qbx:locale ${cfgStr(o.locale)}`, 'qbx_core language'));
    convars.push(comment('setr qbx:enableBridge true', 'lets qb-* scripts run on Qbox'));
    convars.push(comment('set qbx:max_jobs_per_player 1', 'jobs one character can hold'));
    convars.push(comment('set qbx:max_gangs_per_player 1', 'gangs one character can hold'));
  }
  if (o.framework === 'esx') convars.push(comment(`setr esx:locale ${cfgStr(o.locale)}`, 'ESX language'));
  const oxLines: string[] = [];
  if (on('ox_lib')) {
    oxLines.push(comment(`setr ox:locale ${cfgStr(o.locale)}`, 'ox_lib language'));
    oxLines.push(comment('setr ox:primaryColor blue', 'ox_lib menu colour'));
    oxLines.push(comment('setr ox:primaryShade 8', 'ox_lib menu shade'));
  }
  if (on('ox_inventory')) {
    oxLines.push(comment(`setr inventory:framework ${cfgStr(o.framework === 'qbox' ? 'qbx' : o.framework)}`, 'framework bridge'));
    oxLines.push(comment('setr inventory:slots 50', 'player slots'));
    oxLines.push(comment('setr inventory:weight 85000', 'max carry weight in grams'));
  }
  const voiceLines: string[] = [];
  if (on('pma-voice')) {
    voiceLines.push(comment('setr voice_useNativeAudio true', 'pma-voice native audio'));
    voiceLines.push(comment('setr voice_defaultVolume 0.3', 'default voice volume'));
    voiceLines.push(comment('setr voice_enableRadios 1', 'radio channel support'));
  }

  // Database
  const dbLines: string[] = [];
  const dbDisplay: string[] = [];
  if (on('oxmysql')) {
    dbLines.push(`set mysql_connection_string ${cfgStr(connectionString(o.db))}`);
    dbDisplay.push(`set mysql_connection_string ${cfgStr(connectionString({ ...o.db, password: o.db.password ? '••••••' : '' }))}`);
    if (!o.db.password) warn('The database password is empty. Set one before this goes on a public server.');
    if (!/^[A-Za-z0-9_$-]+$/.test(o.db.database.trim())) warn('The database name should only use letters, numbers, _ $ and -.');
  }

  // Permissions + admins
  const permLines: string[] = [];
  const roles = bundle.roles;
  for (const role of roles) {
    permLines.push(`add_ace ${role.principal} command allow`);
    permLines.push(`add_ace ${role.principal} command.quit deny`);
  }
  if (roles.length > 1) {
    for (let i = 1; i < roles.length; i++) permLines.push(`add_principal ${roles[i].principal} ${roles[i - 1].principal}`);
  }
  for (const admin of o.admins) {
    const id = cleanIdentifier(admin.identifier);
    const problem = identifierProblem(admin.identifier);
    if (problem) warn(`Admin identifier "${admin.identifier}" ${problem}.`);
    const role = roles.find((r) => r.id === admin.role) || roles[0];
    if (id) permLines.push(`add_principal identifier.${id} ${role.principal}`);
  }
  if (o.framework === 'qbcore') {
    for (const admin of o.admins) {
      const id = cleanIdentifier(admin.identifier);
      const role = roles.find((r) => r.id === admin.role) || roles[0];
      if (id) permLines.push(`add_ace identifier.${id} qbcore.${role.id} allow`);
    }
  }

  // vMenu
  const vmenuLines: string[] = [];
  const useVmenu = o.framework === 'standalone' && on('vMenu') && o.vmenu;
  if (useVmenu && o.vmenu) {
    vmenuLines.push(comment(`setr vmenu_toggle_menu_key ${o.vmenu.toggleKey}`, 'key that opens vMenu'));
    if (o.vmenu.staffOnly) {
      vmenuLines.push('# Staff only: every menu goes to group.admin.');
      for (const [perm] of VMENU_MENUS) vmenuLines.push(`add_ace group.admin ${perm} allow`);
    } else {
      for (const perm of o.vmenu.everyone) vmenuLines.push(`add_ace builtin.everyone ${perm} allow`);
      const rest = VMENU_MENUS.map(([p]) => p).filter((p) => !o.vmenu!.everyone.includes(p));
      for (const perm of rest) vmenuLines.push(`add_ace group.admin ${perm} allow`);
    }
  }

  // Resources in bundle order, grouped
  const resourceLines: string[] = [];
  let lastGroup = '';
  for (const r of bundle.resources) {
    if (!on(r.name)) continue;
    if (r.group !== lastGroup) { resourceLines.push('', `# ${r.group}`); lastGroup = r.group; }
    resourceLines.push(r.hint ? comment(`ensure ${r.name}`, r.hint) : `ensure ${r.name}`);
  }
  if (extra.length) {
    resourceLines.push('', '# Your resources');
    for (const name of extra) if (validName.test(name)) resourceLines.push(`ensure ${name}`);
  }

  const portalLines = [
    '# Server list',
    '# Name, tagline, description, tags, language, banner and icon are set on the',
    '# Cfx Portal (portal.cfx.re → Servers). sv_hostname, sets sv_projectName,',
    '# sets sv_projectDesc, sets tags, sets locale and load_server_icon no longer',
    '# change your listing.',
  ];
  const extraLines = o.extraLines.split(/\r?\n/).map((s) => s.trimEnd()).filter((s) => s.trim());

  const join = (parts: string[][]) => parts.filter((p) => p.length).map((p) => p.join('\n')).join('\n\n') + '\n';

  if (!split) {
    const code = join([serverLines, dbLines, convars, oxLines, voiceLines, permLines, vmenuLines, resourceLines, extraLines, portalLines]);
    const display = join([serverDisplay, dbDisplay, convars, oxLines, voiceLines, permLines, vmenuLines, resourceLines, extraLines, portalLines]);
    return { files: [{ name: 'server.cfg', code, display }], problems: dedupeProblems(problems) };
  }

  const files: CfgFile[] = [];
  const execs: string[] = [];
  const addFile = (name: string, lines: string[], display?: string[]) => {
    if (!lines.length) return;
    files.push({ name, code: lines.join('\n') + '\n', display: (display ?? lines).join('\n') + '\n' });
    execs.push(`exec ${name}`);
  };
  // Convar files must load before the resources that read them.
  const head = [...serverLines];
  const headDisplay = [...serverDisplay];
  const rest: CfgFile[] = [];
  const collect = (name: string, lines: string[], display?: string[]) => {
    if (!lines.length) return;
    rest.push({ name, code: lines.join('\n') + '\n', display: (display ?? lines).join('\n') + '\n' });
    execs.push(`exec ${name}`);
  };
  collect('voice.cfg', voiceLines);
  collect('ox.cfg', oxLines);
  collect('permissions.cfg', permLines);
  if (useVmenu) collect('vmenu.cfg', vmenuLines);
  collect('resources.cfg', [...dbLines, ...convars, ...resourceLines], [...dbDisplay, ...convars, ...resourceLines]);
  head.push('', ...execs);
  headDisplay.push('', ...execs);
  if (extraLines.length) { head.push('', ...extraLines); headDisplay.push('', ...extraLines); }
  head.push('', ...portalLines);
  headDisplay.push('', ...portalLines);
  files.push({ name: 'server.cfg', code: head.join('\n') + '\n', display: headDisplay.join('\n') + '\n' }, ...rest);
  return { files, problems: dedupeProblems(problems) };
}

function dedupeProblems(problems: Array<{ level: string; text: string }>) {
  const seen = new Set<string>();
  return problems.filter((p) => !seen.has(p.text) && (seen.add(p.text), true));
}

const OUTDATED_LINES: Array<{ re: RegExp; reason: string; portal?: boolean }> = [
  { re: /^\s*sv_hostname\b/i, reason: 'the server name is set on the Cfx Portal now', portal: true },
  { re: /^\s*sets?\s+sv_projectName\b/i, reason: 'the tagline is set on the Cfx Portal now', portal: true },
  { re: /^\s*sets?\s+sv_projectDesc\b/i, reason: 'the description is set on the Cfx Portal now', portal: true },
  { re: /^\s*sets?\s+tags\b/i, reason: 'tags are set on the Cfx Portal now', portal: true },
  { re: /^\s*sets?\s+locale\b/i, reason: 'the listing language is set on the Cfx Portal now', portal: true },
  { re: /^\s*sets?\s+banner_(detail|connecting)\b/i, reason: 'banners are set on the Cfx Portal now', portal: true },
  { re: /^\s*load_server_icon\b/i, reason: 'the server icon is set on the Cfx Portal now', portal: true },
  { re: /^\s*set\s+steam_webApiKey\b/i, reason: 'steam_webApiKey has had no effect since 4 Nov 2026; use sv_enforceSteamAuth' },
  { re: /^\s*set\s+onesync_enableInfinity\b/i, reason: 'replaced by `set onesync on`' },
];

function parseExistingCfg(text: string, base: CfgOptions): { options: CfgOptions; dropped: Array<{ line: string; reason: string }> } {
  const o: CfgOptions = { ...base, db: { ...base.db }, resources: { ...base.resources }, admins: [...base.admins] };
  const dropped: Array<{ line: string; reason: string }> = [];
  const known = new Set(FRAMEWORK_BUNDLES[o.framework].resources.map((r) => r.name));
  const extra: string[] = [];
  const unquote = (s: string) => s.trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const outdated = OUTDATED_LINES.find((x) => x.re.test(line));
    if (outdated) { dropped.push({ line, reason: outdated.reason }); continue; }
    let m: RegExpExecArray | null;
    if ((m = /^endpoint_add_(?:tcp|udp)\s+"?([\d.]+):(\d+)"?/i.exec(line))) { o.ip = m[1]; o.port = m[2]; }
    else if ((m = /^sv_maxclients\s+(\d+)/i.exec(line))) o.maxClients = m[1];
    else if ((m = /^sv_licenseKey\s+(\S+)/i.exec(line))) o.licenseKey = unquote(m[1]);
    else if ((m = /^(?:set\s+)?onesync\s+(on|off|legacy|true|false)/i.exec(line))) o.onesync = m[1].toLowerCase() === 'true' ? 'on' : m[1].toLowerCase() === 'false' ? 'off' : m[1].toLowerCase();
    else if ((m = /^sv_enforceGameBuild\s+(\d+)/i.exec(line))) o.build = m[1];
    else if (/^set\s+onesync_population\s+false/i.test(line)) o.population = false;
    else if ((m = /^sv_endpointPrivacy\s+(true|false)/i.exec(line))) o.endpointPrivacy = m[1] === 'true';
    else if ((m = /^sv_scriptHookAllowed\s+([01])/i.exec(line))) o.scriptHook = m[1] === '1';
    else if (/sv_enforceSteamAuth\s+true/i.test(line)) o.steamAuth = true;
    else if ((m = /^sv_pureLevel\s+([12])/i.exec(line))) o.pureLevel = m[1];
    else if ((m = /^sv_entityLockdown\s+(relaxed|strict)/i.exec(line))) o.lockdown = m[1];
    else if (/^sv_master1\s+""/i.test(line)) o.privateServer = true;
    else if ((m = /^rcon_password\s+(\S+)/i.exec(line))) o.rconPassword = unquote(m[1]);
    else if ((m = /^set\s+mysql_connection_string\s+"?mysql:\/\/([^:/?@]+)(?::([^@]*))?@([^/:?]+)(?::(\d+))?\/([^?"]+)/i.exec(line))) {
      o.db = { user: decodeURIComponent(m[1]), password: m[2] ? decodeURIComponent(m[2]) : '', host: m[3], port: m[4] || '3306', database: decodeURIComponent(m[5]) };
    }
    else if ((m = /^(?:ensure|start)\s+(\S+)/i.exec(line))) {
      if (known.has(m[1])) o.resources[m[1]] = true;
      else if (!extra.includes(m[1])) extra.push(m[1]);
    }
    else if ((m = /^add_principal\s+identifier\.(\S+)\s+(\S+)/i.exec(line))) {
      const role = FRAMEWORK_BUNDLES[o.framework].roles.find((r) => r.principal === m![2]);
      o.admins.push({ identifier: m[1], role: role ? role.id : FRAMEWORK_BUNDLES[o.framework].roles[0].id });
    }
  }
  if (extra.length) o.extraResources = extra.join(' ');
  return { options: o, dropped };
}

/* ================= shared config form ================= */

function CfgForm({ o, set, showVmenu }: { o: CfgOptions; set: (patch: Partial<CfgOptions>) => void; showVmenu?: boolean }) {
  const bundle = FRAMEWORK_BUNDLES[o.framework];
  const [adminId, setAdminId] = useState('');
  const [adminRole, setAdminRole] = useState(bundle.roles[0].id);
  const groups: Array<{ group: string; items: typeof bundle.resources }> = [];
  for (const r of bundle.resources) {
    const g = groups.find((x) => x.group === r.group);
    if (g) g.items.push(r); else groups.push({ group: r.group, items: [r] });
  }
  const onCount = bundle.resources.filter((r) => r.locked || o.resources[r.name]).length;
  const dbOn = bundle.resources.some((r) => r.name === 'oxmysql' && (r.locked || o.resources[r.name]));
  const vmenu = o.vmenu ?? { everyone: [], staffOnly: false, toggleKey: 244 };
  return (
    <div className="space-y-4">
      <section className={cardCls} aria-label="Server basics">
        <h3 className="mb-3 text-sm font-semibold">Server basics</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className={labelCls}>Endpoint IP</span>
            <input value={o.ip} onChange={(e) => set({ ip: e.currentTarget.value })} className="input-field w-full font-mono" /></label>
          <label><span className={labelCls}>Port</span>
            <input value={o.port} inputMode="numeric" onChange={(e) => set({ port: e.currentTarget.value })} className="input-field w-full font-mono" /></label>
          <label><span className={labelCls}>Max players</span>
            <input value={o.maxClients} inputMode="numeric" onChange={(e) => set({ maxClients: e.currentTarget.value })} className="input-field w-full" />
            <span className={hintCls}>48 is the free maximum; more needs Element Club Argentum or higher.</span></label>
          <label><span className={labelCls}>OneSync</span>
            <select value={o.onesync} onChange={(e) => set({ onesync: e.currentTarget.value })} className="input-field w-full">
              <option value="on">On</option><option value="legacy">Legacy (old scripts, max 64)</option><option value="off">Off (under 32 slots)</option>
            </select></label>
          <label className="sm:col-span-2"><span className={labelCls}>License key</span>
            <input value={o.licenseKey} onChange={(e) => set({ licenseKey: e.currentTarget.value })} placeholder="cfxk_…" autoComplete="off" className="input-field w-full font-mono" />
            <span className={hintCls}>From portal.cfx.re → Server Registration Keys. It stays in your browser and is masked in the preview.</span></label>
          {bundle.game === 'rdr3' ? (
            <label><span className={labelCls}>RedM game build</span>
              <input value={o.build} onChange={(e) => set({ build: e.currentTarget.value })} className="input-field w-full font-mono" /></label>
          ) : (
            <label><span className={labelCls}>Game build</span>
              <select value={o.build} onChange={(e) => set({ build: e.currentTarget.value })} className="input-field w-full">
                {GTA_BUILDS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
              </select></label>
          )}
          <label><span className={labelCls}>Framework language</span>
            <input value={o.locale} onChange={(e) => set({ locale: e.currentTarget.value })} className="input-field w-full font-mono" /></label>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Toggle label="Ambient peds and traffic" hint="Off sets onesync_population false — racing and deathmatch servers." on={o.population} onChange={(v) => set({ population: v })} />
          <Toggle label="Hide player IPs" hint="sv_endpointPrivacy, on by default." on={o.endpointPrivacy} onChange={(v) => set({ endpointPrivacy: v })} />
          <Toggle label="Require Steam" hint="Players must link Steam to their Cfx.re account." on={o.steamAuth} onChange={(v) => set({ steamAuth: v })} />
          <Toggle label="Allow Script Hook" hint="Lets single-player mods in. Keep off on RP servers." on={o.scriptHook} onChange={(v) => set({ scriptHook: v })} />
          <Toggle label="Private server" hint="Hides the Connect button in the server browser." on={o.privateServer} onChange={(v) => set({ privateServer: v })} />
          <label><span className={labelCls}>Pure mode</span>
            <select value={o.pureLevel} onChange={(e) => set({ pureLevel: e.currentTarget.value })} className="input-field w-full">
              <option value="">Off</option><option value="1">Level 1 — block modified game files</option><option value="2">Level 2 — block every modified client file</option>
            </select></label>
          <label><span className={labelCls}>Entity lockdown</span>
            <select value={o.lockdown} onChange={(e) => set({ lockdown: e.currentTarget.value })} className="input-field w-full">
              <option value="inactive">Inactive</option><option value="relaxed">Relaxed — no client script entities</option><option value="strict">Strict — no client networked entities</option>
            </select></label>
          <label><span className={labelCls}>RCON password (empty = off)</span>
            <input value={o.rconPassword} onChange={(e) => set({ rconPassword: e.currentTarget.value })} autoComplete="off" className="input-field w-full font-mono" /></label>
        </div>
      </section>

      <section className={cardCls} aria-label="Resources">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold">Resources</h3>
          <span className="text-xs text-neutral-500">{onCount} on</span>
        </div>
        {groups.map(({ group, items }) => (
          <div key={group} className="mb-3">
            <p className="mb-1.5 text-xs font-semibold text-neutral-500">{group}</p>
            <div className="flex flex-wrap gap-2">
              {items.map((r) => {
                const onRes = !!(r.locked || o.resources[r.name]);
                return (
                  <button
                    key={r.name} type="button" aria-pressed={onRes} disabled={r.locked}
                    title={r.locked ? `${r.name} is required` : r.hint}
                    onClick={() => set({ resources: { ...o.resources, [r.name]: !o.resources[r.name] } })}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${onRes ? 'border-blue-600 bg-blue-600/10 font-semibold' : 'border-neutral-200 dark:border-neutral-800 text-neutral-500'}`}
                  >
                    <span aria-hidden="true" className={`h-2 w-2 rounded-sm ${onRes ? 'bg-blue-600' : 'bg-neutral-300 dark:bg-neutral-700'}`} />
                    {r.name}{r.locked ? ' (required)' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <label className="block"><span className={labelCls}>Extra resources (space or comma separated)</span>
          <textarea value={o.extraResources} rows={2} spellCheck={false} placeholder="pma-voice scoreboard"
            onChange={(e) => set({ extraResources: e.currentTarget.value })} className="input-field w-full font-mono text-xs" />
          <span className={hintCls}>Your own scripts and maps, in the order they should start. Folders like [maps] work too.</span></label>
      </section>

      {dbOn && (
        <section className={cardCls} aria-label="Database">
          <h3 className="mb-3 text-sm font-semibold">Database (oxmysql)</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className={labelCls}>Host</span>
              <input value={o.db.host} onChange={(e) => set({ db: { ...o.db, host: e.currentTarget.value } })} className="input-field w-full font-mono" /></label>
            <label><span className={labelCls}>Port</span>
              <input value={o.db.port} inputMode="numeric" onChange={(e) => set({ db: { ...o.db, port: e.currentTarget.value } })} className="input-field w-full font-mono" /></label>
            <label><span className={labelCls}>User</span>
              <input value={o.db.user} onChange={(e) => set({ db: { ...o.db, user: e.currentTarget.value } })} className="input-field w-full font-mono" /></label>
            <label><span className={labelCls}>Password</span>
              <input value={o.db.password} type="password" autoComplete="off" onChange={(e) => set({ db: { ...o.db, password: e.currentTarget.value } })} className="input-field w-full font-mono" /></label>
            <label><span className={labelCls}>Database name</span>
              <input value={o.db.database} onChange={(e) => set({ db: { ...o.db, database: e.currentTarget.value } })} className="input-field w-full font-mono" /></label>
          </div>
          <p className="mt-2 break-all font-mono text-xs text-neutral-500">{connectionString({ ...o.db, password: o.db.password ? '******' : '' })}</p>
        </section>
      )}

      <section className={cardCls} aria-label="Admins">
        <h3 className="mb-1 text-sm font-semibold">Admins</h3>
        <p className="mb-3 text-xs text-neutral-500">Add admins by identifier into {bundle.label}&rsquo;s staff groups ({bundle.roles.map((r) => r.label).join(', ')}). Examples: {IDENTIFIER_TYPES.slice(0, 4).map((t) => t.example).join(' · ')}</p>
        {o.admins.length > 0 && (
          <ul className="mb-3 space-y-2">
            {o.admins.map((a, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono break-all">{cleanIdentifier(a.identifier)}</span>
                <span className="rounded-md bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5">{bundle.roles.find((r) => r.id === a.role)?.label || a.role}</span>
                {identifierProblem(a.identifier) && <span className="text-amber-600 dark:text-amber-400">{identifierProblem(a.identifier)}</span>}
                <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={() => set({ admins: o.admins.filter((_, x) => x !== i) })}>Remove</button>
              </li>
            ))}
          </ul>
        )}
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input value={adminId} onChange={(e) => setAdminId(e.currentTarget.value)} placeholder="license:… or discord:…" aria-label="Admin identifier" className="input-field w-full font-mono text-xs" />
          <select value={adminRole} onChange={(e) => setAdminRole(e.currentTarget.value)} aria-label="Admin role" className="input-field">
            {bundle.roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
          <button type="button" className="btn-secondary min-h-[44px] text-xs" disabled={!adminId.trim()}
            onClick={() => { set({ admins: [...o.admins, { identifier: adminId.trim(), role: adminRole }] }); setAdminId(''); }}>Add admin</button>
        </div>
      </section>

      {showVmenu && o.framework === 'standalone' && o.resources.vMenu && (
        <section className={cardCls} aria-label="vMenu">
          <h3 className="mb-3 text-sm font-semibold">vMenu</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Staff only" hint="Every menu goes to group.admin instead of everyone." on={vmenu.staffOnly}
              onChange={(v) => set({ vmenu: { ...vmenu, staffOnly: v } })} />
            <label><span className={labelCls}>Key that opens vMenu</span>
              <select value={vmenu.toggleKey} onChange={(e) => set({ vmenu: { ...vmenu, toggleKey: Number(e.currentTarget.value) } })} className="input-field w-full">
                <option value={244}>M</option><option value={288}>F1</option><option value={289}>F2</option><option value={166}>F5</option>
              </select></label>
          </div>
          {!vmenu.staffOnly && (
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-semibold text-neutral-500">Menus every player gets (the rest stay with admins)</p>
              <div className="flex flex-wrap gap-2">
                {VMENU_MENUS.map(([perm, label]) => {
                  const onPerm = vmenu.everyone.includes(perm);
                  return (
                    <button key={perm} type="button" aria-pressed={onPerm}
                      onClick={() => set({ vmenu: { ...vmenu, everyone: onPerm ? vmenu.everyone.filter((p) => p !== perm) : [...vmenu.everyone, perm] } })}
                      className={`inline-flex min-h-[44px] items-center rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${onPerm ? 'border-blue-600 bg-blue-600/10 font-semibold' : 'border-neutral-200 dark:border-neutral-800 text-neutral-500'}`}
                    >{label}</button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      <section className={cardCls} aria-label="Extra lines">
        <label className="block"><span className={labelCls}>Extra config lines (kept at the end, exactly as typed)</span>
          <textarea value={o.extraLines} rows={3} spellCheck={false} placeholder="setr my_convar true"
            onChange={(e) => set({ extraLines: e.currentTarget.value })} className="input-field w-full font-mono text-xs" /></label>
      </section>
    </div>
  );
}

function CfgOutput({ result, mask, setMask, zipName }: { result: CfgResult; mask: boolean; setMask: (v: boolean) => void; zipName: string }) {
  const [active, setActive] = useState(0);
  const file = result.files[Math.min(active, result.files.length - 1)];
  const downloadZip = async () => {
    const zip = new JSZip();
    for (const f of result.files) zip.file(f.name, f.code);
    downloadBlob(await zip.generateAsync({ type: 'blob' }), zipName);
  };
  return (
    <div className="space-y-3">
      {result.problems.length > 0 && (
        <section className={cardCls} aria-label="Problems">
          <h3 className="mb-2 text-sm font-semibold">Checked as you type</h3>
          <ul className="space-y-1.5 text-xs">
            {result.problems.map((p, i) => (
              <li key={i} className={p.level === 'warning' ? 'text-amber-700 dark:text-amber-400' : 'text-neutral-500'}>
                {p.level === 'warning' ? 'Warning: ' : 'Note: '}{p.text}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className={cardCls} aria-label="Generated config">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {result.files.map((f, i) => (
            <button key={f.name} type="button" aria-pressed={i === active} onClick={() => setActive(i)}
              className={`min-h-[44px] rounded-lg border px-3 py-1.5 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${i === active ? 'border-blue-600 bg-blue-600/10 font-semibold' : 'border-neutral-200 dark:border-neutral-800'}`}
            >{f.name}</button>
          ))}
        </div>
        <CodeBlock code={mask ? file.display : file.code} />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <CopyBtn text={() => file.code} label={`Copy ${file.name}`} />
          <button type="button" className="btn-secondary min-h-[44px] text-xs"
            onClick={() => downloadBlob(new Blob([file.code], { type: 'text/plain' }), file.name)}>Download {file.name}</button>
          {result.files.length > 1 && (
            <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={downloadZip}>Download all as .zip</button>
          )}
          <Toggle label="Mask secrets in preview" on={mask} onChange={setMask} />
        </div>
        <p className="mt-2 text-xs text-neutral-500">Save next to your resources/ folder, or paste server.cfg into txAdmin → Settings → CFG Editor. The server name, tagline, tags and language are set on the Cfx Portal now, not in these files.</p>
      </section>
    </div>
  );
}

/* ================= server.cfg generator ================= */

const BUNDLE_ORDER = ['qbcore', 'qbox', 'esx', 'vorp', 'standalone'];

function ServerCfgTool() {
  const [o, setO] = useState<CfgOptions>(() => defaultCfg('qbcore'));
  const [mask, setMask] = useState(true);
  const [paste, setPaste] = useState('');
  const [dropped, setDropped] = useState<Array<{ line: string; reason: string }>>([]);
  const set = (patch: Partial<CfgOptions>) => setO((prev) => ({ ...prev, ...patch }));
  const result = useMemo(
    () => buildServerCfg(o, false, `server.cfg · ${FRAMEWORK_BUNDLES[o.framework].label}`),
    [o],
  );
  const switchBundle = (framework: string) => {
    setO((prev) => {
      const next = defaultCfg(framework);
      next.licenseKey = prev.licenseKey; next.ip = prev.ip; next.port = prev.port;
      next.admins = prev.admins.map((a) => FRAMEWORK_BUNDLES[framework].roles.some((r) => r.id === a.role)
        ? a : { ...a, role: FRAMEWORK_BUNDLES[framework].roles[0].id });
      return next;
    });
    setDropped([]);
  };
  return (
    <div className="space-y-4 text-sm">
      <section className={cardCls} aria-label="Framework bundle">
        <h3 className="mb-2 text-sm font-semibold">Framework bundle</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Framework bundle">
          {BUNDLE_ORDER.map((id) => (
            <button key={id} type="button" aria-pressed={o.framework === id} onClick={() => switchBundle(id)}
              className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${o.framework === id ? 'border-blue-600 bg-blue-600/10 font-semibold' : 'border-neutral-200 dark:border-neutral-800'}`}
            >{FRAMEWORK_BUNDLES[id].label}</button>
          ))}
        </div>
        <p className="mt-2 text-xs text-neutral-500">{FRAMEWORK_BUNDLES[o.framework].hint}</p>
        <label className="mt-3 block"><span className={labelCls}>Or paste your current server.cfg to edit it</span>
          <textarea value={paste} rows={4} spellCheck={false} placeholder={'sv_maxclients 64\nensure qb-core\n...'}
            onChange={(e) => setPaste(e.currentTarget.value)} className="input-field w-full font-mono text-xs" /></label>
        <button type="button" className="btn-secondary mt-2 min-h-[44px] text-xs" disabled={!paste.trim()}
          onClick={() => { const parsed = parseExistingCfg(paste, o); setO(parsed.options); setDropped(parsed.dropped); }}>
          Read pasted config
        </button>
        {dropped.length > 0 && (
          <div className="mt-3 text-xs">
            <p className="font-semibold">Dropped as outdated:</p>
            <ul className="mt-1 space-y-1">
              {dropped.map((d, i) => <li key={i}><span className="font-mono">{d.line}</span> — {d.reason}.</li>)}
            </ul>
          </div>
        )}
      </section>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <CfgForm o={o} set={set} />
        <CfgOutput result={result} mask={mask} setMask={setMask} zipName="server-cfg.zip" />
      </div>
    </div>
  );
}

/* ================= FiveM config generator ================= */

const SERVER_TYPES = [
  { id: 'rp', label: 'Roleplay', hint: 'Framework, jobs, inventory and voice. 64 slots.' },
  { id: 'racing', label: 'Racing', hint: 'No traffic or NPCs. vMenu for cars, voice on.' },
  { id: 'pvp', label: 'Deathmatch', hint: 'No NPCs, pure mode and entity lockdown for fair fights.' },
  { id: 'freeroam', label: 'Freeroam', hint: 'Traffic on, vMenu with cars, weapons and outfits.' },
  { id: 'custom', label: 'Custom', hint: 'Only the Cfx base resources. Add your own.' },
];
const VMENU_RACING = ['vMenu.PlayerOptions.All', 'vMenu.VehicleOptions.All', 'vMenu.VehicleSpawner.All', 'vMenu.SavedVehicles.Menu', 'vMenu.PersonalVehicle.Menu', 'vMenu.OnlinePlayers.Menu', 'vMenu.VoiceChat.Menu'];
const VMENU_FREEROAM = [...VMENU_RACING, 'vMenu.PlayerAppearance.Menu', 'vMenu.WeaponOptions.All', 'vMenu.WeaponLoadouts.Menu'];

function presetFor(type: string, framework: string, keep?: CfgOptions): CfgOptions {
  const fw = type === 'rp' ? framework : 'standalone';
  const o = defaultCfg(fw);
  if (keep) {
    o.licenseKey = keep.licenseKey; o.ip = keep.ip; o.port = keep.port;
    o.build = keep.build; o.steamAuth = keep.steamAuth;
    o.db = { ...keep.db, database: keep.db.database === FRAMEWORK_BUNDLES[keep.framework].dbName ? FRAMEWORK_BUNDLES[fw].dbName : keep.db.database };
    const roles = FRAMEWORK_BUNDLES[fw].roles;
    o.admins = keep.admins.map((a) => roles.some((r) => r.id === a.role) ? a : { ...a, role: roles[0].id });
  }
  switch (type) {
    case 'rp': o.maxClients = '64'; break;
    case 'racing':
      o.maxClients = '32'; o.population = false;
      o.vmenu = { everyone: VMENU_RACING, staffOnly: false, toggleKey: 244 };
      o.resources['screenshot-basic'] = false;
      break;
    case 'pvp':
      o.maxClients = '32'; o.population = false; o.lockdown = 'relaxed'; o.pureLevel = '1';
      o.resources.vMenu = false; o.resources['screenshot-basic'] = false;
      break;
    case 'freeroam':
      o.maxClients = '48';
      o.vmenu = { everyone: VMENU_FREEROAM, staffOnly: false, toggleKey: 244 };
      break;
    case 'custom':
      o.maxClients = '48';
      for (const name of ['vMenu', 'pma-voice', 'screenshot-basic', 'bob74_ipl']) o.resources[name] = false;
      break;
  }
  return o;
}

function FivemConfigTool() {
  const [type, setType] = useState('rp');
  const [framework, setFramework] = useState('qbcore');
  const [o, setO] = useState<CfgOptions>(() => presetFor('rp', 'qbcore'));
  const [split, setSplit] = useState(true);
  const [mask, setMask] = useState(true);
  const set = (patch: Partial<CfgOptions>) => setO((prev) => ({ ...prev, ...patch }));
  const effective = o.framework === 'standalone' && o.resources.vMenu && !o.vmenu
    ? { ...o, vmenu: { everyone: VMENU_FREEROAM, staffOnly: false, toggleKey: 244 } } : o;
  const typeLabel = SERVER_TYPES.find((t) => t.id === type)?.label ?? '';
  const result = useMemo(
    () => buildServerCfg(effective, split, `server.cfg · ${typeLabel} server${type === 'rp' ? ` · ${FRAMEWORK_BUNDLES[effective.framework].label}` : ''}`),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(effective), split, type, typeLabel],
  );
  return (
    <div className="space-y-4 text-sm">
      <section className={cardCls} aria-label="Server type">
        <h3 className="mb-2 text-sm font-semibold">Server type</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Server type">
          {SERVER_TYPES.map((t) => (
            <button key={t.id} type="button" aria-pressed={type === t.id}
              onClick={() => { setType(t.id); setO((prev) => presetFor(t.id, framework, prev)); }}
              className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${type === t.id ? 'border-blue-600 bg-blue-600/10 font-semibold' : 'border-neutral-200 dark:border-neutral-800'}`}
            >{t.label}</button>
          ))}
        </div>
        <p className="mt-2 text-xs text-neutral-500">{SERVER_TYPES.find((t) => t.id === type)?.hint} Switching type keeps your license key, port, game build, database login and admins.</p>
        {type === 'rp' && (
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Roleplay framework">
            {['qbcore', 'qbox', 'esx'].map((id) => (
              <button key={id} type="button" aria-pressed={framework === id}
                onClick={() => { setFramework(id); setO((prev) => presetFor('rp', id, prev)); }}
                className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${framework === id ? 'border-blue-600 bg-blue-600/10 font-semibold' : 'border-neutral-200 dark:border-neutral-800'}`}
              >{FRAMEWORK_BUNDLES[id].label}</button>
            ))}
          </div>
        )}
        <div className="mt-3 max-w-sm">
          <Toggle label="Config pack (split files)" hint="Short server.cfg that execs resources.cfg, permissions.cfg and voice/ox/vmenu files. Off = one server.cfg." on={split} onChange={setSplit} />
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <CfgForm o={o} set={set} showVmenu />
        <CfgOutput result={result} mask={mask} setMask={setMask} zipName="fivem-config-pack.zip" />
      </div>
    </div>
  );
}

/* ================= resource generators ================= */

const RES_FRAMEWORKS: Record<string, { label: string; core: string | null; game: string }> = {
  qbcore: { label: 'QBCore', core: 'qb-core', game: 'gta5' },
  qbox: { label: 'Qbox', core: 'qbx_core', game: 'gta5' },
  esx: { label: 'ESX Legacy', core: 'es_extended', game: 'gta5' },
  standalone: { label: 'Standalone', core: null, game: 'gta5' },
  vorp: { label: 'VORP (RedM)', core: 'vorp_core', game: 'rdr3' },
};
const SHOP_ITEMS: Record<string, Array<{ name: string; label: string; price: number }>> = {
  qbcore: [
    { name: 'water_bottle', label: 'Bottle of Water', price: 5 },
    { name: 'sandwich', label: 'Sandwich', price: 8 },
    { name: 'bandage', label: 'Bandage', price: 25 },
  ],
  qbox: [
    { name: 'water', label: 'Water', price: 5 },
    { name: 'burger', label: 'Burger', price: 9 },
    { name: 'bandage', label: 'Bandage', price: 25 },
  ],
  esx: [
    { name: 'water', label: 'Water', price: 5 },
    { name: 'bread', label: 'Bread', price: 6 },
  ],
};

interface ResOptions {
  framework: string; name: string; description: string; author: string;
  version: string; starter: string; interaction: string;
  oxlib: boolean; client: boolean; server: boolean; nui: boolean;
  locales: boolean; database: boolean; escrow: boolean; extraDeps: string[];
}

function resCapabilities(framework: string) {
  return {
    oxlibLocked: framework === 'qbox',
    oxlibAvailable: framework !== 'vorp',
    shop: framework === 'qbcore' || framework === 'qbox' || framework === 'esx',
    interaction: framework !== 'vorp',
  };
}

function effectiveRes(o: ResOptions): ResOptions {
  const cap = resCapabilities(o.framework);
  const a = { ...o };
  if (cap.oxlibLocked) a.oxlib = true;
  if (!cap.oxlibAvailable) a.oxlib = false;
  if (!cap.shop) a.starter = 'blank';
  if (a.starter === 'shop') { a.client = true; a.server = true; a.oxlib = true; }
  if (!a.oxlib) a.locales = false;
  if (!a.client) a.nui = false;
  if (!a.server) a.database = false;
  return a;
}

function resDependencies(o: ResOptions): string[] {
  const deps: string[] = [];
  const core = RES_FRAMEWORKS[o.framework].core;
  if (core) deps.push(core);
  if (o.oxlib) deps.push('ox_lib');
  if (o.starter === 'shop' && o.interaction === 'ox_target') deps.push('ox_target');
  if (o.starter === 'shop' && o.interaction === 'qb-target') deps.push('qb-target');
  if (o.database) deps.push('oxmysql');
  for (const d of o.extraDeps) if (!deps.includes(d)) deps.push(d);
  return deps;
}

function validateRes(o: ResOptions): Array<{ level: string; text: string }> {
  const problems: Array<{ level: string; text: string }> = [];
  if (!/^[a-z][a-z0-9_-]*$/.test(o.name)) problems.push({ level: 'error', text: 'Resource name must start with a lowercase letter and use only lowercase letters, numbers, - and _. It is the folder name and prefixes your events.' });
  if (!o.client && !o.server) problems.push({ level: 'error', text: 'Pick at least one of client or server, or the resource does nothing.' });
  if (!o.description.trim()) problems.push({ level: 'warning', text: 'Add a description — it shows in the fxmanifest and resource lists.' });
  if (!/^\d+\.\d+\.\d+$/.test(o.version.trim())) problems.push({ level: 'warning', text: 'Version is usually three numbers, like 1.0.0.' });
  return problems;
}

interface ResFile { path: string; code: string; note: string }

function buildResource(raw: ResOptions): ResFile[] {
  const o = effectiveRes(raw);
  const fw = RES_FRAMEWORKS[o.framework];
  const deps = resDependencies(o);
  const files: ResFile[] = [];
  const localeUsed = new Map<string, string>();
  const L = (key: string, fallback: string, args: string[] = []) => {
    localeUsed.set(key, fallback);
    if (o.locales) return `locale(${[luaStr(key), ...args].join(', ')})`;
    return args.length ? `(${luaStr(fallback)}):format(${args.join(', ')})` : luaStr(fallback);
  };

  // fxmanifest.lua
  const manifest: string[] = ["fx_version 'cerulean'", `game '${fw.game}'`];
  if (fw.game === 'rdr3') manifest.push("rdr3_warning 'I acknowledge that this is a prerelease build of RedM, and I am aware my resources *will* become non-functional in the future.'");
  manifest.push("lua54 'yes'", '', `name ${luaStr(o.name)}`, `description ${luaStr(o.description)}`, `author ${luaStr(o.author)}`, `version ${luaStr(o.version)}`, '');
  const block = (title: string, items: string[]) => {
    if (!items.length) return;
    manifest.push(`${title} {`);
    for (const item of items) manifest.push(`    ${luaStr(item)},`);
    manifest.push('}', '');
  };
  block('shared_scripts', [...(o.oxlib ? ['@ox_lib/init.lua'] : []), ...(o.framework === 'esx' ? ['@es_extended/imports.lua'] : []), 'shared/config.lua']);
  if (o.client) block('client_scripts', [...(o.framework === 'qbox' ? ['@qbx_core/modules/playerdata.lua'] : []), 'client/main.lua']);
  if (o.server) block('server_scripts', [...(o.database ? ['@oxmysql/lib/MySQL.lua'] : []), 'server/main.lua']);
  if (o.nui) manifest.push("ui_page 'html/index.html'", '');
  block('files', [...(o.nui ? ['html/index.html', 'html/style.css', 'html/script.js'] : []), ...(o.locales ? ['locales/*.json'] : [])]);
  block('dependencies', deps);
  if (o.escrow) block('escrow_ignore', ['shared/config.lua', ...(o.locales ? ['locales/*.json'] : [])]);
  while (manifest[manifest.length - 1] === '') manifest.pop();
  files.push({ path: 'fxmanifest.lua', code: manifest.join('\n') + '\n', note: 'The resource manifest. FiveM reads this first.' });

  // shared/config.lua
  const config: string[] = ['Config = {}', '', '-- Print extra information to the F8 / server console while you build.', 'Config.Debug = false', ''];
  if (o.starter === 'blank') config.push('-- Chat command that runs this resource\'s test action.', `Config.Command = ${luaStr(o.name)}`, '');
  if (o.nui && o.starter === 'shop') config.push('-- Chat command that opens the NUI panel.', `Config.UiCommand = ${luaStr(`${o.name}_ui`)}`, '');
  if (o.starter === 'shop') {
    config.push('Config.Shop = {', "    label = '24/7 Supermarket',", "    ped = 'mp_m_shopkeep_01',",
      '    -- Clerk of the 24/7 on Innocence Blvd, Strawberry (x, y, z, heading).',
      '    coords = vec4(24.47, -1346.62, 29.5, 271.66),',
      '    blip = { sprite = 52, colour = 2, scale = 0.7 },',
      '    -- Item names must exist in your inventory. Prices are in cash.',
      '    items = {');
    for (const item of SHOP_ITEMS[o.framework] || []) {
      config.push(`        { name = ${luaStr(item.name)}, label = ${luaStr(item.label)}, price = ${item.price} },`);
    }
    config.push('    },', '}', '');
  }
  while (config[config.length - 1] === '') config.pop();

  const notifyLines = (expr: string): string[] => {
    if (o.nui) return [`    setUi(true, ${expr})`];
    if (o.oxlib) return ['    lib.notify({', `        title = ${luaStr(o.name)},`, `        description = ${expr},`, "        type = 'inform',", '    })'];
    switch (o.framework) {
      case 'qbcore': case 'qbox': return [`    QBCore.Functions.Notify(${expr}, 'primary', 5000)`];
      case 'esx': return [`    ESX.ShowNotification(${expr})`];
      case 'vorp': return [`    Core.NotifyRightTip(${expr}, 4000)`];
      default: return [`    notify(${expr})`];
    }
  };
  const loadedGuard = o.framework === 'qbcore' || o.framework === 'qbox'
    ? 'if not LocalPlayer.state.isLoggedIn then return end'
    : o.framework === 'esx' ? 'if not ESX.IsPlayerLoaded() then return end' : null;

  // client/main.lua
  if (o.client) {
    const c: string[] = [];
    if (o.framework === 'qbcore') c.push("local QBCore = exports['qb-core']:GetCoreObject()", '');
    if (o.framework === 'vorp') c.push("local Core = exports.vorp_core:GetCore()", '');
    if (!o.oxlib && !o.nui && o.framework === 'standalone') {
      c.push('local function notify(message)', "    BeginTextCommandThefeedPost('STRING')",
        '    AddTextComponentSubstringPlayerName(message)', '    EndTextCommandThefeedPostTicker(false, true)', 'end', '');
    }
    if (o.nui) {
      c.push('local function setUi(open, message)', '    SetNuiFocus(open, open)',
        "    SendNUIMessage({ action = open and 'open' or 'close', message = message })", 'end', '',
        "RegisterNUICallback('close', function(_, cb)", '    setUi(false)', "    cb('ok')", 'end)', '');
      if (o.starter === 'shop') {
        c.push('-- Chat command that opens the NUI panel.', 'RegisterCommand(Config.UiCommand, function()',
          `    setUi(true, ${L('ui_message', 'Hello from %s', [luaStr(o.name)])})`, 'end, false)', '');
      }
    }
    if (o.starter === 'shop') {
      c.push('-- Spawns the shop clerk, blip and interaction. The server re-checks');
      c.push('-- distance, cash and inventory space before every sale.');
      c.push('CreateThread(function()');
      c.push('    local coords = Config.Shop.coords');
      c.push('    local model = joaat(Config.Shop.ped)');
      c.push('    lib.requestModel(model)');
      c.push('    local ped = CreatePed(4, model, coords.x, coords.y, coords.z - 1.0, coords.w, false, true)');
      c.push('    SetEntityInvincible(ped, true)');
      c.push('    FreezeEntityPosition(ped, true)');
      c.push('    SetBlockingOfNonTemporaryEvents(ped, true)');
      c.push('    local blip = AddBlipForCoord(coords.x, coords.y, coords.z)');
      c.push('    SetBlipSprite(blip, Config.Shop.blip.sprite)');
      c.push('    SetBlipColour(blip, Config.Shop.blip.colour)');
      c.push('    SetBlipScale(blip, Config.Shop.blip.scale)');
      c.push('    SetBlipAsShortRange(blip, true)');
      c.push("    BeginTextCommandSetBlipName('STRING')");
      c.push('    AddTextComponentString(Config.Shop.label)');
      c.push('    EndTextCommandSetBlipName(blip)');
      c.push('    local function openShop()');
      c.push('        local options = {}');
      c.push('        for index, item in ipairs(Config.Shop.items) do');
      c.push('            options[#options + 1] = {');
      c.push("                title = ('%s — $%d'):format(item.label, item.price),");
      c.push("                description = 'Pay in cash',");
      c.push('                onSelect = function()');
      c.push(`                    local ok, message = lib.callback.await('${o.name}:server:buy', false, index)`);
      c.push(...notifyLines('message').map((l) => '    ' + l));
      c.push('                end,');
      c.push('            }');
      c.push('        end');
      c.push('        lib.registerContext({');
      c.push(`            id = '${o.name}_shop',`);
      c.push('            title = Config.Shop.label,');
      c.push('            options = options,');
      c.push('        })');
      c.push(`        lib.showContext('${o.name}_shop')`);
      c.push('    end');
      if (o.interaction === 'ox_target') {
        c.push("    exports.ox_target:addLocalEntity(ped, {");
        c.push('        {');
        c.push(`            name = '${o.name}_shop',`);
        c.push("            icon = 'fa-solid fa-basket-shopping',");
        c.push(`            label = ${L('open_shop', 'Open shop')},`);
        c.push('            distance = 2.0,');
        c.push('            onSelect = openShop,');
        c.push('        },');
        c.push('    })');
      } else if (o.interaction === 'qb-target') {
        c.push("    exports['qb-target']:AddTargetEntity(ped, {");
        c.push('        options = {');
        c.push('            {');
        c.push("                icon = 'fa-solid fa-basket-shopping',");
        c.push(`                label = ${L('open_shop', 'Open shop')},`);
        c.push('                action = openShop,');
        c.push('            },');
        c.push('        },');
        c.push('        distance = 2.0,');
        c.push('    })');
      } else {
        c.push('    local point = lib.points.new({ coords = vec3(coords.x, coords.y, coords.z), distance = 2.0 })');
        c.push('    function point:nearby()');
        c.push(`        lib.showTextUI(${L('open_shop_prompt', '[E] Open shop')})`);
        c.push('        if IsControlJustReleased(0, 38) then openShop() end');
        c.push('    end');
        c.push('    function point:onExit() lib.hideTextUI() end');
      }
      c.push('end)');
    } else if (o.server && o.oxlib) {
      c.push(`-- /${o.name}: asks the server for your character and shows it.`);
      c.push('RegisterCommand(Config.Command, function()');
      if (loadedGuard) c.push(`    ${loadedGuard}`);
      c.push(`    local info = lib.callback.await('${o.name}:server:getInfo', false)`);
      c.push('    if not info then return end');
      c.push(...notifyLines(L('you_are', 'You are %s', ['info.name'])));
      c.push('end, false)');
    } else if (o.server) {
      c.push(`-- /${o.name}: asks the server for your character, the answer arrives in the event below.`);
      c.push('RegisterCommand(Config.Command, function()');
      if (loadedGuard) c.push(`    ${loadedGuard}`);
      c.push(`    TriggerServerEvent('${o.name}:server:requestInfo')`);
      c.push('end, false)', '');
      c.push(`RegisterNetEvent('${o.name}:client:showInfo', function(info)`);
      c.push(...notifyLines(L('you_are', 'You are %s', ['info.name'])));
      c.push('end)');
    } else {
      c.push(`-- /${o.name}: shows where you are standing.`);
      c.push('RegisterCommand(Config.Command, function()');
      if (loadedGuard) c.push(`    ${loadedGuard}`);
      c.push('    local coords = GetEntityCoords(PlayerPedId())');
      c.push(...notifyLines(L('position', 'You are at %.2f, %.2f, %.2f', ['coords.x', 'coords.y', 'coords.z'])));
      c.push('end, false)');
    }
    files.push({ path: 'client/main.lua', code: c.join('\n') + '\n', note: "Runs on each player's game." });
  }

  // server/main.lua
  if (o.server) {
    const s: string[] = [];
    if (o.framework === 'qbcore') s.push("local QBCore = exports['qb-core']:GetCoreObject()", '');
    if (o.framework === 'qbox') s.push("local QBCore = exports['qb-core']:GetCoreObject() -- Qbox bridge", '');
    if (o.framework === 'vorp') s.push("local Core = exports.vorp_core:GetCore()", '');
    const infoBody: string[] = [];
    if (o.framework === 'qbcore' || o.framework === 'qbox') {
      infoBody.push('    local player = QBCore.Functions.GetPlayer(source)');
      infoBody.push('    if not player then return nil end');
      infoBody.push('    return {');
      infoBody.push("        name = player.PlayerData.charinfo.firstname .. ' ' .. player.PlayerData.charinfo.lastname,");
      infoBody.push('        cash = player.Functions.GetMoney(\'cash\'),');
      infoBody.push('    }');
    } else if (o.framework === 'esx') {
      infoBody.push('    local xPlayer = ESX.GetPlayerFromId(source)');
      infoBody.push('    if not xPlayer then return nil end');
      infoBody.push('    return {');
      infoBody.push('        name = xPlayer.getName(),');
      infoBody.push("        cash = xPlayer.getMoney(),");
      infoBody.push('    }');
    } else if (o.framework === 'vorp') {
      infoBody.push('    local user = Core.getUser(source)');
      infoBody.push('    if not user then return nil end');
      infoBody.push('    local character = user.getUsedCharacter');
      infoBody.push('    return {');
      infoBody.push("        name = character.firstname .. ' ' .. character.lastname,");
      infoBody.push('        cash = character.money,');
      infoBody.push('    }');
    } else {
      infoBody.push('    return {');
      infoBody.push('        name = GetPlayerName(source),');
      infoBody.push('        cash = 0,');
      infoBody.push('    }');
    }
    if (o.starter === 'shop') {
      s.push('-- Sells one item. Everything the client sends is re-checked here:');
      s.push('-- the item index, the distance to the clerk, cash and carry space.');
      s.push(`lib.callback.register('${o.name}:server:buy', function(source, index)`);
      s.push('    local item = Config.Shop.items[index]');
      s.push(`    if not item then return false, ${L('unknown_item', 'That item is not sold here.')} end`);
      s.push('    local ped = GetPlayerPed(source)');
      s.push('    local coords = GetEntityCoords(ped)');
      s.push('    local shop = Config.Shop.coords');
      s.push('    if #(coords - vec3(shop.x, shop.y, shop.z)) > 3.0 then');
      s.push(`        return false, ${L('too_far', 'You are too far from the shop.')}`);
      s.push('    end');
      if (o.framework === 'esx') {
        s.push('    local xPlayer = ESX.GetPlayerFromId(source)');
        s.push(`    if not xPlayer then return false, ${L('not_loaded', 'Your character is not loaded yet.')} end`);
        s.push('    if xPlayer.getMoney() < item.price then');
        s.push(`        return false, ${L('not_enough_cash', 'You need $%d in cash.', ['item.price'])}`);
        s.push('    end');
        s.push('    if not xPlayer.canCarryItem(item.name, 1) then');
        s.push(`        return false, ${L('no_space', 'You cannot carry any more.')}`);
        s.push('    end');
        s.push('    xPlayer.removeMoney(item.price)');
        s.push('    xPlayer.addInventoryItem(item.name, 1)');
      } else {
        s.push('    local player = QBCore.Functions.GetPlayer(source)');
        s.push(`    if not player then return false, ${L('not_loaded', 'Your character is not loaded yet.')} end`);
        s.push("    if player.Functions.GetMoney('cash') < item.price then");
        s.push(`        return false, ${L('not_enough_cash', 'You need $%d in cash.', ['item.price'])}`);
        s.push('    end');
        s.push("    if not player.Functions.AddItem(item.name, 1) then");
        s.push(`        return false, ${L('no_space', 'You cannot carry any more.')}`);
        s.push('    end');
        s.push("    player.Functions.RemoveMoney('cash', item.price, '" + o.name + "-shop')");
      }
      if (o.database) {
        s.push('    MySQL.insert.await(');
        s.push(`        'INSERT INTO ${o.name.replace(/-/g, '_')}_purchases (identifier, item, price) VALUES (?, ?, ?)',`);
        s.push('        { GetPlayerIdentifierByType(source, \'license\'), item.name, item.price }');
        s.push('    )');
      }
      s.push(`    return true, ${L('bought', 'Bought %s for $%d.', ['item.label', 'item.price'])}`);
      s.push('end)');
    } else if (o.client && o.oxlib) {
      s.push('-- Answers the client\'s /command. Only send the client what it needs.');
      s.push(`lib.callback.register('${o.name}:server:getInfo', function(source)`);
      if (o.database) {
        s.push('    MySQL.query.await(');
        s.push(`        'INSERT INTO ${o.name.replace(/-/g, '_')}_uses (identifier, uses) VALUES (?, 1) ON DUPLICATE KEY UPDATE uses = uses + 1',`);
        s.push('        { GetPlayerIdentifierByType(source, \'license\') }');
        s.push('    )');
      }
      s.push(...infoBody);
      s.push('end)');
    } else if (o.client) {
      s.push('-- Answers the client\'s /command with an event back to that player only.');
      s.push(`RegisterNetEvent('${o.name}:server:requestInfo', function()`);
      s.push('    local source = source');
      const body = infoBody.map((l) => l.replace('    return {', `    TriggerClientEvent('${o.name}:client:showInfo', source, {`));
      const last = body.lastIndexOf('    }');
      if (last >= 0) body[last] = '    })';
      s.push(...body);
      s.push('end)');
    } else {
      s.push('-- Server-only resource: a console / admin command (restricted by ACE).');
      s.push(`RegisterCommand(${luaStr(o.name)}, function(source)`);
      s.push(`    print(('[${o.name}] %d players online'):format(#GetPlayers()))`);
      s.push('end, true)');
    }
    if (o.client) {
      s.push('', "AddEventHandler('onResourceStart', function(resource)",
        '    if resource ~= GetCurrentResourceName() then return end',
        "    if Config.Debug then print(('[%s] started, version %s'):format(resource, GetResourceMetadata(resource, 'version', 0))) end",
        'end)');
    }
    files.push({ path: 'server/main.lua', code: s.join('\n') + '\n', note: 'Runs on the server. Validate everything the client sends here.' });
  }

  files.push({ path: 'shared/config.lua', code: config.join('\n') + '\n', note: 'Loaded on both sides. Server owners edit this file.' });

  if (o.nui) {
    files.push({
      path: 'html/index.html', note: 'The NUI panel page.',
      code: `<!DOCTYPE html>\n<html lang="en">\n<head>\n    <meta charset="utf-8" />\n    <title>${o.name}</title>\n    <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n    <main id="panel" class="hidden">\n        <header>\n            <h1>${o.name}</h1>\n            <button id="close" type="button">Close</button>\n        </header>\n        <p id="message"></p>\n    </main>\n    <script src="script.js"></script>\n</body>\n</html>\n`,
    });
    files.push({
      path: 'html/style.css', note: 'Panel styling.',
      code: `body { margin: 0; font-family: system-ui, sans-serif; }\n.hidden { display: none; }\n#panel {\n    position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);\n    width: min(420px, 90vw); padding: 20px; border-radius: 12px;\n    background: rgba(12, 12, 16, 0.92); color: #fff;\n}\n#panel header { display: flex; justify-content: space-between; align-items: center; }\n#panel h1 { font-size: 18px; margin: 0; }\n#close { min-height: 44px; padding: 0 14px; border: 0; border-radius: 8px; cursor: pointer; }\n`,
    });
    files.push({
      path: 'html/script.js', note: 'Panel open/close and the close callback.',
      code: `const panel = document.getElementById('panel');\nconst message = document.getElementById('message');\n\nwindow.addEventListener('message', (event) => {\n    const data = event.data || {};\n    if (data.action === 'open') {\n        message.textContent = data.message || '';\n        panel.classList.remove('hidden');\n    } else if (data.action === 'close') {\n        panel.classList.add('hidden');\n    }\n});\n\ndocument.getElementById('close').addEventListener('click', () => {\n    fetch(\`https://\${GetParentResourceName()}/close\`, { method: 'POST', body: '{}' });\n});\n\ndocument.addEventListener('keydown', (event) => {\n    if (event.key === 'Escape') {\n        fetch(\`https://\${GetParentResourceName()}/close\`, { method: 'POST', body: '{}' });\n    }\n});\n`,
    });
  }

  if (o.locales) {
    const entries = [...localeUsed.entries()].map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
    files.push({ path: 'locales/en.json', code: `{\n${entries.join(',\n')}\n}\n`, note: 'Read with lib.locale() from ox_lib.' });
  }

  if (o.database) {
    const table = o.name.replace(/-/g, '_');
    files.push({
      path: 'install.sql', note: 'Import once into your database.',
      code: o.starter === 'shop'
        ? `CREATE TABLE IF NOT EXISTS \`${table}_purchases\` (\n    \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,\n    \`identifier\` VARCHAR(64) NOT NULL,\n    \`item\` VARCHAR(64) NOT NULL,\n    \`price\` INT NOT NULL,\n    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,\n    PRIMARY KEY (\`id\`)\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n`
        : `CREATE TABLE IF NOT EXISTS \`${table}_uses\` (\n    \`identifier\` VARCHAR(64) NOT NULL,\n    \`uses\` INT UNSIGNED NOT NULL DEFAULT 0,\n    PRIMARY KEY (\`identifier\`)\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n`,
    });
  }

  files.push({
    path: 'README.md', note: 'Install steps for whoever unzips it.',
    code: `# ${o.name}\n\n${o.description}\n\n## Install\n\n1. Unzip \`${o.name}\` into your server's \`resources\` folder.\n2. Add to server.cfg${deps.length ? ` after ${deps.join(', ')}` : ''}:\n\n   \`\`\`\n   ensure ${o.name}\n   \`\`\`\n${o.database ? '3. Import `install.sql` into your database.\n' : ''}\n## Config\n\nEdit \`shared/config.lua\`.${o.starter === 'shop' ? ' Shop items, prices, clerk and blip live there; item names must exist in your inventory.' : ` The chat command is \`/${o.name}\`.`}\n`,
  });
  return files;
}

function ResourceTool({ initialFramework }: { initialFramework: string }) {
  const [framework, setFramework] = useState(initialFramework);
  const [name, setName] = useState(`my-${initialFramework}-resource`);
  const [description, setDescription] = useState(() => {
    const label = RES_FRAMEWORKS[initialFramework].label;
    return `${/^[AEIOU]/i.test(label) ? 'An' : 'A'} ${label} resource`;
  });
  const [version, setVersion] = useState('1.0.0');
  const [author, setAuthor] = useState('you');
  const [starter, setStarter] = useState('blank');
  const [interaction, setInteraction] = useState('ox_target');
  const [oxlib, setOxlib] = useState(initialFramework !== 'standalone');
  const [client, setClient] = useState(true);
  const [server, setServer] = useState(true);
  const [nui, setNui] = useState(false);
  const [locales, setLocales] = useState(false);
  const [database, setDatabase] = useState(false);
  const [escrow, setEscrow] = useState(false);
  const [extraDeps, setExtraDeps] = useState<string[]>([]);
  const [depInput, setDepInput] = useState('');
  const [activeFile, setActiveFile] = useState(0);

  const options: ResOptions = { framework, name, description, author, version, starter, interaction, oxlib, client, server, nui, locales, database, escrow, extraDeps };
  const effective = effectiveRes(options);
  const cap = resCapabilities(framework);
  const files = useMemo(() => buildResource(options), [JSON.stringify(options)]); // eslint-disable-line react-hooks/exhaustive-deps
  const deps = resDependencies(effective);
  const problems = validateRes(options);
  const hasError = problems.some((p) => p.level === 'error');
  const file = files[Math.min(activeFile, files.length - 1)];

  const switchFramework = (fw: string) => {
    setFramework(fw);
    if (name === `my-${framework}-resource`) setName(`my-${fw}-resource`);
    const label = RES_FRAMEWORKS[fw].label;
    setDescription(`${/^[AEIOU]/i.test(label) ? 'An' : 'A'} ${label} resource`);
    if (fw === 'standalone') setOxlib(false);
    if (fw === 'qbox') setOxlib(true);
  };
  const downloadZip = async () => {
    if (hasError) return;
    const zip = new JSZip();
    for (const f of files) zip.file(`${name}/${f.path}`, f.code);
    downloadBlob(await zip.generateAsync({ type: 'blob' }), `${name}.zip`);
  };
  const addDep = () => {
    const dep = depInput.trim().replace(/[^A-Za-z0-9_-]/g, '');
    if (dep && !extraDeps.includes(dep) && !deps.includes(dep)) setExtraDeps([...extraDeps, dep]);
    setDepInput('');
  };

  return (
    <div className="space-y-4 text-sm">
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <section className={cardCls} aria-label="Resource">
            <h3 className="mb-3 text-sm font-semibold">Resource</h3>
            <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Framework">
              {Object.entries(RES_FRAMEWORKS).map(([id, fw]) => (
                <button key={id} type="button" aria-pressed={framework === id} onClick={() => switchFramework(id)}
                  className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${framework === id ? 'border-blue-600 bg-blue-600/10 font-semibold' : 'border-neutral-200 dark:border-neutral-800'}`}
                >{fw.label}</button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className={labelCls}>Resource name (folder + event prefix)</span>
                <input value={name} onChange={(e) => setName(e.currentTarget.value)} className="input-field w-full font-mono" /></label>
              <label><span className={labelCls}>Version</span>
                <input value={version} onChange={(e) => setVersion(e.currentTarget.value)} className="input-field w-full font-mono" /></label>
              <label className="sm:col-span-2"><span className={labelCls}>Description</span>
                <input value={description} onChange={(e) => setDescription(e.currentTarget.value)} className="input-field w-full" /></label>
              <label><span className={labelCls}>Author</span>
                <input value={author} onChange={(e) => setAuthor(e.currentTarget.value)} className="input-field w-full" /></label>
              <label><span className={labelCls}>Starter</span>
                <select value={effective.starter} disabled={!cap.shop} onChange={(e) => setStarter(e.currentTarget.value)} className="input-field w-full">
                  <option value="blank">Blank — command + callback</option>
                  <option value="shop">NPC shop — 24/7 clerk in Strawberry</option>
                </select>
                {!cap.shop && <span className={hintCls}>The NPC shop needs an economy and inventory, so it is QBCore, Qbox and ESX only.</span>}</label>
              {effective.starter === 'shop' && (
                <label><span className={labelCls}>Interaction</span>
                  <select value={interaction} onChange={(e) => setInteraction(e.currentTarget.value)} className="input-field w-full">
                    <option value="ox_target">ox_target</option>
                    <option value="qb-target">qb-target</option>
                    <option value="prompt">[E] prompt (ox_lib)</option>
                  </select></label>
              )}
            </div>
          </section>
          <section className={cardCls} aria-label="Files and dependencies">
            <h3 className="mb-3 text-sm font-semibold">Files and dependencies</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <Toggle label="Client (client/main.lua)" on={effective.client} disabled={effective.starter === 'shop'} onChange={setClient} />
              <Toggle label="Server (server/main.lua)" on={effective.server} disabled={effective.starter === 'shop'} onChange={setServer} />
              <Toggle label="ox_lib" hint={cap.oxlibLocked ? 'Required by Qbox.' : cap.oxlibAvailable ? 'Callbacks, menus, notify, locales.' : 'Not available on RedM.'}
                on={effective.oxlib} disabled={cap.oxlibLocked || !cap.oxlibAvailable || effective.starter === 'shop'} onChange={setOxlib} />
              <Toggle label="NUI panel" hint="HTML, CSS and JS panel with focus handling and a close callback." on={effective.nui} disabled={!effective.client} onChange={setNui} />
              <Toggle label="Locales" hint="locales/en.json read with lib.locale()." on={effective.locales} disabled={!effective.oxlib} onChange={setLocales} />
              <Toggle label="Database (oxmysql)" hint={effective.starter === 'shop' ? 'Logs purchases; adds install.sql.' : 'Counts uses per player; adds install.sql.'}
                on={effective.database} disabled={!effective.server} onChange={setDatabase} />
              <Toggle label="Escrow ignore" hint="Keeps the config editable when you sell the script on Tebex." on={escrow} onChange={setEscrow} />
            </div>
            <div className="mt-3">
              <p className="text-xs font-semibold text-neutral-500">Dependencies (locked ones come from your choices)</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {deps.map((d) => (
                  <span key={d} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-neutral-200 dark:border-neutral-800 px-3 py-1.5 font-mono text-xs">
                    {d}
                    {extraDeps.includes(d) && (
                      <button type="button" aria-label={`Remove dependency ${d}`} className="text-neutral-500 hover:text-red-600"
                        onClick={() => setExtraDeps(extraDeps.filter((x) => x !== d))}>Remove</button>
                    )}
                  </span>
                ))}
                {deps.length === 0 && <span className="text-xs text-neutral-500">None — runs on any server.</span>}
              </div>
              <div className="mt-2 flex gap-2">
                <input value={depInput} onChange={(e) => setDepInput(e.currentTarget.value)} placeholder="extra dependency, e.g. ox_inventory"
                  aria-label="Extra dependency" className="input-field w-full font-mono text-xs" />
                <button type="button" className="btn-secondary min-h-[44px] text-xs" disabled={!depInput.trim()} onClick={addDep}>Add</button>
              </div>
            </div>
          </section>
          {problems.length > 0 && (
            <section className={cardCls} aria-label="Problems">
              <ul className="space-y-1.5 text-xs">
                {problems.map((p, i) => (
                  <li key={i} className={p.level === 'error' ? 'text-red-600 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'}>
                    {p.level === 'error' ? 'Error: ' : 'Warning: '}{p.text}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <section className={cardCls} aria-label="Generated resource">
          <div className="mb-3 flex flex-wrap gap-2">
            {files.map((f, i) => (
              <button key={f.path} type="button" aria-pressed={i === activeFile} onClick={() => setActiveFile(i)}
                className={`min-h-[44px] rounded-lg border px-3 py-1.5 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${i === activeFile ? 'border-blue-600 bg-blue-600/10 font-semibold' : 'border-neutral-200 dark:border-neutral-800'}`}
              >{f.path}</button>
            ))}
          </div>
          <p className="mb-2 text-xs text-neutral-500">{file.note}</p>
          <CodeBlock code={file.code} />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className="btn-primary min-h-[44px] text-xs" disabled={hasError} onClick={downloadZip}>
              Download {name || 'resource'}.zip
            </button>
            <CopyBtn text={() => file.code} label={`Copy ${file.path}`} />
            <CopyBtn text={() => `ensure ${name || 'my_resource'}`} label="Copy ensure line" />
          </div>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs text-neutral-500">
            <li>Unzip <span className="font-mono">{name}</span> into your server&rsquo;s resources folder.</li>
            <li>Add <span className="font-mono">ensure {name}</span> to server.cfg{deps.length ? ` after ${deps.join(', ')}` : ''}.</li>
            {effective.database && <li>Import install.sql into your database.</li>}
          </ol>
        </section>
      </div>
    </div>
  );
}

/* ================= hash generator ================= */

const HASH_ALGOS = [
  { id: 'joaat', label: 'joaat', hint: 'GetHashKey / backticks: lowercases A-Z first. Models, weapons, events.' },
  { id: 'joaat-cs', label: 'joaat (case-sensitive)', hint: 'Same hash without lowercasing, for names where case matters.' },
  { id: 'fnv1', label: 'FNV-1', hint: '32-bit FNV-1, used by some tools and file formats.' },
  { id: 'fnv1a', label: 'FNV-1a', hint: '32-bit FNV-1a.' },
];
const HASH_CATEGORIES = [
  { id: 'vehicle', label: 'Vehicles' },
  { id: 'weapon', label: 'Weapons' },
  { id: 'component', label: 'Weapon parts' },
  { id: 'ped', label: 'Peds' },
  { id: 'prop', label: 'Props' },
  { id: 'other', label: 'Ammo & groups' },
];

const textEncoder = new TextEncoder();
function hashBytes(name: string, lower: boolean): Uint8Array {
  const bytes = textEncoder.encode(name);
  if (lower) for (let i = 0; i < bytes.length; i++) if (bytes[i] >= 65 && bytes[i] <= 90) bytes[i] += 32;
  return bytes;
}
export function joaat(name: string, lower = true): number {
  let hash = 0;
  for (const byte of hashBytes(name, lower)) {
    hash = (hash + byte) >>> 0;
    hash = (hash + (hash << 10)) >>> 0;
    hash = (hash ^ (hash >>> 6)) >>> 0;
  }
  hash = (hash + (hash << 3)) >>> 0;
  hash = (hash ^ (hash >>> 11)) >>> 0;
  hash = (hash + (hash << 15)) >>> 0;
  return hash >>> 0;
}
function hashOf(name: string, algo: string): number {
  if (algo === 'joaat') return joaat(name, true);
  if (algo === 'joaat-cs') return joaat(name, false);
  let hash = 0x811c9dc5;
  for (const byte of hashBytes(name, false)) {
    hash = algo === 'fnv1a'
      ? Math.imul((hash ^ byte) >>> 0, 0x1000193) >>> 0
      : (Math.imul(hash, 0x1000193) >>> 0) ^ byte;
    hash = hash >>> 0;
  }
  return hash >>> 0;
}
const signedHash = (v: number) => v | 0;
const hexHash = (v: number) => `0x${(v >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
function parseHashNumber(raw: string): number | null {
  const t = raw.trim().replace(/[`'",;]/g, '');
  if (/^-?\d+$/.test(t)) {
    const n = Number(t);
    return n >= -0x80000000 && n <= 0xffffffff ? n >>> 0 : null;
  }
  const m = /^(?:0x)?([0-9a-f]{1,8})$/i.exec(t);
  return m && (/^0x/i.test(t) || (m[1].length === 8 && /[a-f]/i.test(m[1]))) ? parseInt(m[1], 16) >>> 0 : null;
}

interface HashRow { input: string; name: string | null; value: number; reverse: boolean; category?: string }

function exportHashes(rows: HashRow[], algo: string, format: string): string {
  if (format === 'json') {
    return JSON.stringify(rows.map((r) => ({ name: r.name, signed: signedHash(r.value), unsigned: r.value, hex: hexHash(r.value) })), null, 2) + '\n';
  }
  if (format === 'csv') {
    const cell = (s: string) => /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    return ['name,signed,unsigned,hex', ...rows.map((r) => `${cell(r.name ?? '')},${signedHash(r.value)},${r.value},${hexHash(r.value)}`)].join('\n') + '\n';
  }
  if (format === 'cs') {
    const used = new Set<string>();
    const lines = ['public static class Hashes', '{'];
    for (const r of rows) {
      let ident = (r.name ?? hexHash(r.value)).split(/[^A-Za-z0-9]+/).filter(Boolean)
        .map((p) => p[0].toUpperCase() + p.slice(1).toLowerCase()).join('');
      if (!ident || /^\d/.test(ident)) ident = `H${ident}`;
      let unique = ident;
      let n = 2;
      while (used.has(unique)) unique = `${ident}${n++}`;
      used.add(unique);
      lines.push(`    public const uint ${unique} = ${hexHash(r.value)}; // ${r.name ?? 'unknown'}, signed ${signedHash(r.value)}`);
    }
    lines.push('}', '');
    return lines.join('\n');
  }
  const algoLabel = HASH_ALGOS.find((a) => a.id === algo)?.label ?? algo;
  const lines = [
    algo === 'joaat' ? '-- joaat hashes, the same values GetHashKey returns (signed in Lua).' : `-- ${algoLabel} hashes.`,
    'local Hashes = {',
  ];
  for (const r of rows) {
    const key = r.name ?? hexHash(r.value);
    const luaKey = /^[A-Za-z_][A-Za-z0-9_]*$/.test(key) ? key : `['${key.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}']`;
    const value = algo === 'joaat' && r.name && !/[`\\]/.test(r.name) ? `\`${r.name}\`` : String(signedHash(r.value));
    lines.push(`    ${luaKey} = ${value}, -- ${signedHash(r.value)} / ${r.value} / ${hexHash(r.value)}`);
  }
  lines.push('}', '');
  return lines.join('\n');
}

function HashTool() {
  const [input, setInput] = useState('adder\nweapon_pistol');
  const [algo, setAlgo] = useState('joaat');
  const [format, setFormat] = useState('lua');
  const [filter, setFilter] = useState('');
  const [category, setCategory] = useState('all');
  const [shown, setShown] = useState(48);

  const known = useMemo(() => {
    const list: Array<{ name: string; category: string }> = [];
    for (const cat of HASH_CATEGORIES) {
      for (const name of KNOWN_HASH_NAMES[cat.id] || []) list.push({ name, category: cat.id });
    }
    return list;
  }, []);
  const byHash = useMemo(() => {
    const map = new Map<number, { name: string; category: string }>();
    for (const entry of known) if (!map.has(joaat(entry.name))) map.set(joaat(entry.name), entry);
    return map;
  }, [known]);

  const rows: HashRow[] = useMemo(() => input.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((line) => {
    const numeric = parseHashNumber(line);
    if (numeric !== null && algo === 'joaat') {
      const found = byHash.get(numeric);
      return { input: line, name: found?.name ?? null, value: numeric, reverse: true, category: found?.category };
    }
    const name = line.replace(/^[`'"]|[`'",;]$/g, '');
    const found = algo === 'joaat' ? byHash.get(joaat(name)) : undefined;
    return { input: line, name, value: hashOf(name, algo), reverse: false, category: found?.category };
  }), [input, algo, byHash]);

  const first = rows[0];
  const exportText = rows.length ? exportHashes(rows, algo, format) : '';
  const exportFile = { lua: 'hashes.lua', json: 'hashes.json', csv: 'hashes.csv', cs: 'Hashes.cs' }[format] || 'hashes.lua';
  const filterNum = parseHashNumber(filter);
  const filtered = known.filter((entry) =>
    (category === 'all' || entry.category === category)
    && (!filter.trim() || entry.name.toLowerCase().includes(filter.trim().toLowerCase())
      || (filterNum !== null && joaat(entry.name) === filterNum)));
  const categoryLabel = (id?: string) => HASH_CATEGORIES.find((c) => c.id === id)?.label ?? '';

  return (
    <div className="space-y-4 text-sm">
      <section className={cardCls} aria-label="Hash input">
        <label className="block"><span className={labelCls}>Names or hashes, one per line</span>
          <textarea value={input} rows={4} spellCheck={false} placeholder={'adder\nweapon_pistol\n0xB779A091'}
            onChange={(e) => setInput(e.currentTarget.value)} className="input-field w-full font-mono text-xs" />
          <span className={hintCls}>A number or 0x hex value is looked up against {known.length} known vehicle, weapon, ped and prop names.</span></label>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Algorithm">
          {HASH_ALGOS.map((a) => (
            <button key={a.id} type="button" aria-pressed={algo === a.id} title={a.hint} onClick={() => setAlgo(a.id)}
              className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${algo === a.id ? 'border-blue-600 bg-blue-600/10 font-semibold' : 'border-neutral-200 dark:border-neutral-800'}`}
            >{a.label}</button>
          ))}
        </div>
        <p className="mt-2 text-xs text-neutral-500">{HASH_ALGOS.find((a) => a.id === algo)?.hint}</p>
      </section>

      {first ? (
        <section className={cardCls} aria-label="Hash result">
          <h3 className="mb-3 text-sm font-semibold">
            {first.reverse
              ? first.name ? `${first.input} is the hash of ${first.name}` : `${first.input}: not in the built-in list`
              : `Hash of ${first.name}`}
            {first.category && <span className="ml-2 rounded-md bg-blue-600/10 px-2 py-0.5 text-xs">{categoryLabel(first.category)}</span>}
          </h3>
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              ['Signed · Lua, JS', String(signedHash(first.value))],
              ['Unsigned', String(first.value)],
              ['Hex', hexHash(first.value)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3">
                <div className="text-xs text-neutral-500">{label}</div>
                <div className="mt-0.5 break-all font-mono font-semibold">{value}</div>
              </div>
            ))}
          </div>
          {algo === 'joaat' && first.name && (
            <div className="mt-3 flex flex-wrap gap-2">
              {[`\`${first.name}\``, `GetHashKey('${first.name}')`, hexHash(first.value)].map((snippet) => (
                <CopyBtn key={snippet} text={() => snippet} label={snippet} />
              ))}
            </div>
          )}
          {first.reverse && !first.name && algo === 'joaat' && (
            <p className="mt-2 text-xs text-neutral-500">Hashes cannot be reversed by maths: names are matched against {known.length} common vehicles, weapons, peds and props.</p>
          )}
        </section>
      ) : (
        <section className={cardCls}><p className="text-xs text-neutral-500">Type a name above — a model, weapon, event or any string.</p></section>
      )}

      {rows.length > 1 && (
        <section className={`${cardCls} overflow-hidden !p-0`} aria-label="All hashes">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-neutral-200 dark:border-neutral-800 text-left">
                <th className="px-4 py-2.5 font-semibold">Name</th>
                <th className="px-3 py-2.5 font-semibold">Signed</th>
                <th className="px-3 py-2.5 font-semibold">Unsigned</th>
                <th className="px-3 py-2.5 font-semibold">Hex</th>
              </tr></thead>
              <tbody className="font-mono">
                {rows.map((r, i) => (
                  <tr key={`${r.input}-${i}`} className="border-b border-neutral-100 dark:border-neutral-800/60 last:border-0">
                    <td className="whitespace-nowrap px-4 py-2">
                      {r.name ?? <span className="text-neutral-500">{r.input} · unknown</span>}
                      {r.reverse && r.name && <span className="ml-2 text-neutral-500">from {r.input}</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{signedHash(r.value)}</td>
                    <td className="whitespace-nowrap px-3 py-2">{r.value}</td>
                    <td className="whitespace-nowrap px-3 py-2">{hexHash(r.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <section className={cardCls} aria-label="Export">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Export{rows.length > 1 ? ` ${rows.length} hashes` : ''}</h3>
            <div className="flex gap-2" role="group" aria-label="Export format">
              {[['lua', 'Lua'], ['json', 'JSON'], ['csv', 'CSV'], ['cs', 'C#']].map(([id, label]) => (
                <button key={id} type="button" aria-pressed={format === id} onClick={() => setFormat(id)}
                  className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${format === id ? 'border-blue-600 bg-blue-600/10 font-semibold' : 'border-neutral-200 dark:border-neutral-800'}`}
                >{label}</button>
              ))}
            </div>
          </div>
          {exportText ? <CodeBlock code={exportText} maxH="max-h-[420px]" /> : <p className="text-xs text-neutral-500">Type a name to export it.</p>}
          {exportText && (
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyBtn text={() => exportText} label={`Copy ${exportFile}`} />
              <button type="button" className="btn-secondary min-h-[44px] text-xs"
                onClick={() => downloadBlob(new Blob([exportText], { type: 'text/plain' }), exportFile)}>Download {exportFile}</button>
            </div>
          )}
        </section>

        <section className={cardCls} aria-label="Known names">
          <h3 className="mb-3 text-sm font-semibold">Common lookup <span className="font-normal text-neutral-500">{known.length} names</span></h3>
          <input value={filter} onChange={(e) => { setFilter(e.currentTarget.value); setShown(48); }}
            placeholder="Filter by name or hash…" aria-label="Filter the list" className="input-field w-full font-mono text-xs" />
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Category">
            {[{ id: 'all', label: 'All' }, ...HASH_CATEGORIES].map((c) => (
              <button key={c.id} type="button" aria-pressed={category === c.id}
                onClick={() => { setCategory(c.id); setShown(48); }}
                className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${category === c.id ? 'border-blue-600 bg-blue-600/10 font-semibold' : 'border-neutral-200 dark:border-neutral-800'}`}
              >{c.label}</button>
            ))}
          </div>
          <ul className="mt-3 max-h-[360px] divide-y divide-neutral-100 dark:divide-neutral-800/60 overflow-auto rounded-lg border border-neutral-200 dark:border-neutral-800">
            {filtered.slice(0, shown).map((entry) => (
              <li key={`${entry.category}-${entry.name}`}>
                <button type="button" title="Add to the input"
                  onClick={() => setInput((prev) => {
                    const lines = prev.split(/\r?\n/).filter((s) => s.trim());
                    return lines.includes(entry.name) ? prev : [...lines, entry.name].join('\n');
                  })}
                  className="flex min-h-[44px] w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <span className="w-20 shrink-0 text-xs text-neutral-500">{categoryLabel(entry.category)}</span>
                  <span className="min-w-0 flex-1 truncate font-mono text-xs">{entry.name}</span>
                  <span className="shrink-0 font-mono text-xs text-emerald-700 dark:text-emerald-400">{hexHash(joaat(entry.name))}</span>
                </button>
              </li>
            ))}
            {filtered.length === 0 && <li className="p-3 text-xs text-neutral-500">No matches.</li>}
          </ul>
          {filtered.length > shown && (
            <button type="button" className="btn-secondary mt-2 min-h-[44px] w-full text-xs" onClick={() => setShown(shown + 96)}>
              Show more ({filtered.length - shown} left)
            </button>
          )}
        </section>
      </div>
    </div>
  );
}

/* ================= dispatch ================= */

export default function FivemBuildTools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'fivem-server-cfg-generator': return <ServerCfgTool />;
    case 'fivem-config-generator': return <FivemConfigTool />;
    case 'fivem-esx-resource-generator': return <ResourceTool initialFramework="esx" />;
    case 'fivem-qbcore-resource-generator': return <ResourceTool initialFramework="qbcore" />;
    case 'fivem-standalone-resource-generator': return <ResourceTool initialFramework="standalone" />;
    case 'fivem-hash-generator': return <HashTool />;
    default: return null;
  }
}
