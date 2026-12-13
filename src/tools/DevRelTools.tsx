import React, { useMemo, useState } from 'react';
import { ToolDef } from '../data/tools';
import { downloadBlob } from '../lib/sanitize';

// Batch 101 — DevRel pack (8-site competitor program, devrel.tools).
// Six tools that were genuinely missing by function, implemented natively:
// changelog-generator, readme-builder, secret-scrubber, cfp-helper,
// meetup-agenda-builder, badge-generator. Everything runs on-device.

function CopyBtn({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn-primary min-h-[44px]"
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch { /* clipboard may be blocked */ }
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
    >
      {done ? 'Copied' : label}
    </button>
  );
}

function DlBtn({ text, filename, label, type = 'text/plain' }: { text: string; filename: string; label: string; type?: string }) {
  return (
    <button type="button" className="btn-secondary min-h-[44px]" onClick={() => downloadBlob(new Blob([text], { type }), filename)}>
      {label}
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">{label}</span>
      {children}
    </label>
  );
}

function Output({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">{label}</span>
      <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 font-mono text-xs leading-relaxed text-[#14161c] dark:border-[#323238] dark:bg-[#161618] dark:text-[#f2f2f4]">{text}</pre>
    </div>
  );
}

/* ---------------- Changelog Generator ---------------- */

const CHANGE_GROUPS: Record<string, string> = {
  feat: 'Features', fix: 'Bug Fixes', perf: 'Performance', refactor: 'Refactoring',
  docs: 'Documentation', test: 'Tests', build: 'Build', ci: 'CI', chore: 'Chores',
  style: 'Styles', revert: 'Reverts',
};
const GROUP_ORDER = ['Features', 'Bug Fixes', 'Performance', 'Refactoring', 'Documentation', 'Tests', 'Build', 'CI', 'Chores', 'Styles', 'Reverts', 'Other Changes'];

function buildChangelog(version: string, date: string, log: string): { md: string; total: number; breaking: number } {
  const groups = new Map<string, string[]>();
  const breaking: string[] = [];
  let total = 0;
  for (const raw of log.split('\n')) {
    const line = raw.trim().replace(/^[*-]\s+/, '').replace(/^[0-9a-f]{7,40}\s+/i, '');
    if (!line) continue;
    const brk = line.match(/^BREAKING[ -]CHANGE:\s*(.+)$/i);
    if (brk) { breaking.push(brk[1]); continue; }
    const m = line.match(/^(\w+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/);
    total++;
    if (m && CHANGE_GROUPS[m[1].toLowerCase()]) {
      const g = CHANGE_GROUPS[m[1].toLowerCase()];
      const scope = m[2] ? `**${m[2]}:** ` : '';
      const desc = m[4].charAt(0).toUpperCase() + m[4].slice(1);
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g)!.push(`- ${scope}${desc}`);
      if (m[3] === '!') breaking.push(desc);
    } else {
      if (!groups.has('Other Changes')) groups.set('Other Changes', []);
      groups.get('Other Changes')!.push(`- ${line.charAt(0).toUpperCase() + line.slice(1)}`);
    }
  }
  const parts = [`## ${version || 'Unreleased'}${date ? ` (${date})` : ''}`, ''];
  if (breaking.length) {
    parts.push('### Breaking Changes', '', ...breaking.map((b) => `- ${b}`), '');
  }
  for (const g of GROUP_ORDER) {
    const items = groups.get(g);
    if (items && items.length) parts.push(`### ${g}`, '', ...items, '');
  }
  return { md: parts.join('\n').trim() + '\n', total, breaking: breaking.length };
}

function ChangelogTool() {
  const [version, setVersion] = useState('v1.4.0');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [log, setLog] = useState([
    'a1b2c3d feat(editor): add multi-cursor editing',
    'b2c3d4e feat: export to WebP',
    'c3d4e5f fix(upload): retry failed chunks instead of failing the file',
    'd4e5f6a perf: lazy-load the OCR engine',
    'e5f6a7b docs: document the plugin API',
    'f6a7b8c refactor(core)!: drop the legacy v1 config format',
    'BREAKING CHANGE: v1 config files are no longer read; run `migrate` once.',
    'a7b8c9d chore: bump dependencies',
    'tweak the landing page hero copy',
  ].join('\n'));
  const { md, total, breaking } = useMemo(() => buildChangelog(version, date, log), [version, date, log]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Version"><input className="input-field min-h-[44px]" value={version} onChange={(e) => setVersion((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Release date"><input type="date" className="input-field min-h-[44px]" value={date} onChange={(e) => setDate((e.target as HTMLInputElement).value)} /></Field>
      </div>
      <Field label="Git log — one commit per line (hashes optional, e.g. from git log --oneline)">
        <textarea className="input-field font-mono text-xs" rows={9} value={log} onChange={(e) => setLog((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{total} commits grouped{breaking ? `, ${breaking} breaking change${breaking === 1 ? '' : 's'} called out first` : ''}. Conventional Commits (feat/fix/perf/docs…) are grouped; anything else lands in Other Changes.</p>
      <Output label="Release notes (Markdown)" text={md} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={md} label="Copy release notes" />
        <DlBtn text={md} filename="CHANGELOG.md" label="Download CHANGELOG.md" />
      </div>
    </div>
  );
}

/* ---------------- README Builder ---------------- */

interface Section { id: string; title: string; on: boolean; body: string }
const DEFAULT_SECTIONS: Section[] = [
  { id: 'about', title: 'About', on: true, body: 'What this project does, who it is for, and why it exists — in two or three sentences.' },
  { id: 'features', title: 'Features', on: true, body: '- Fast, local processing\n- No account needed\n- Works offline' },
  { id: 'install', title: 'Installation', on: true, body: '```bash\nnpm install my-project\n```' },
  { id: 'usage', title: 'Usage', on: true, body: '```js\nimport { run } from "my-project";\nrun();\n```' },
  { id: 'config', title: 'Configuration', on: false, body: '| Option | Default | Description |\n| --- | --- | --- |\n| `debug` | `false` | Verbose logging |' },
  { id: 'api', title: 'API', on: false, body: '### `run(options)`\n\nRuns the thing. Returns a promise.' },
  { id: 'contributing', title: 'Contributing', on: true, body: 'Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.' },
  { id: 'license', title: 'License', on: true, body: '[MIT](LICENSE)' },
];

function ReadmeTool() {
  const [name, setName] = useState('my-project');
  const [tagline, setTagline] = useState('A short, honest one-liner about what this does.');
  const [repo, setRepo] = useState('owner/my-project');
  const [badges, setBadges] = useState(true);
  const [sections, setSections] = useState<Section[]>(DEFAULT_SECTIONS);
  const move = (i: number, dir: number) => {
    const next = [...sections];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setSections(next);
  };
  const patch = (i: number, p: Partial<Section>) => setSections(sections.map((s, k) => (k === i ? { ...s, ...p } : s)));
  const md = useMemo(() => {
    const parts = [`# ${name || 'Project'}`, ''];
    if (tagline.trim()) parts.push(tagline.trim(), '');
    if (badges && repo.trim()) {
      parts.push(
        `![Build](https://img.shields.io/github/actions/workflow/status/${repo.trim()}/ci.yml) ` +
        `![License](https://img.shields.io/github/license/${repo.trim()}) ` +
        `![Stars](https://img.shields.io/github/stars/${repo.trim()})`,
        '',
      );
    }
    for (const s of sections) {
      if (s.on && s.body.trim()) parts.push(`## ${s.title}`, '', s.body.trim(), '');
    }
    return parts.join('\n').trim() + '\n';
  }, [name, tagline, repo, badges, sections]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project name"><input className="input-field min-h-[44px]" value={name} onChange={(e) => setName((e.target as HTMLInputElement).value)} /></Field>
        <Field label="GitHub repo (owner/name, for badges)"><input className="input-field min-h-[44px]" value={repo} onChange={(e) => setRepo((e.target as HTMLInputElement).value)} /></Field>
      </div>
      <Field label="Tagline"><input className="input-field min-h-[44px]" value={tagline} onChange={(e) => setTagline((e.target as HTMLInputElement).value)} /></Field>
      <label className="flex min-h-[44px] items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5" checked={badges} onChange={(e) => setBadges((e.target as HTMLInputElement).checked)} />
        Include build / license / stars badges
      </label>
      <div className="space-y-3">
        {sections.map((s, i) => (
          <div key={s.id} className="rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold">
                <input type="checkbox" className="h-5 w-5" checked={s.on} onChange={(e) => patch(i, { on: (e.target as HTMLInputElement).checked })} />
                {s.title}
              </label>
              <span className="ml-auto flex gap-1">
                <button type="button" aria-label={`Move ${s.title} up`} className="btn-secondary min-h-[44px] min-w-[44px]" onClick={() => move(i, -1)}>↑</button>
                <button type="button" aria-label={`Move ${s.title} down`} className="btn-secondary min-h-[44px] min-w-[44px]" onClick={() => move(i, 1)}>↓</button>
              </span>
            </div>
            {s.on && (
              <textarea aria-label={`${s.title} section content`} className="input-field font-mono text-xs" rows={3} value={s.body} onChange={(e) => patch(i, { body: (e.target as HTMLTextAreaElement).value })} />
            )}
          </div>
        ))}
      </div>
      <Output label="README.md preview" text={md} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={md} label="Copy README" />
        <DlBtn text={md} filename="README.md" label="Download README.md" />
      </div>
    </div>
  );
}

/* ---------------- Secret Scrubber ---------------- */

interface Finding { type: string; line: number }
const SECRET_PATTERNS: { type: string; re: RegExp }[] = [
  { type: 'private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g },
  { type: 'AWS access key', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { type: 'GitHub token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/g },
  { type: 'OpenAI-style key', re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/g },
  { type: 'Slack token', re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { type: 'Google API key', re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { type: 'JWT', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
  { type: 'Bearer token', re: /\bBearer\s+[A-Za-z0-9._~+/=-]{16,}/g },
  { type: 'password / secret assignment', re: /\b(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*["']?[^\s"']{4,}["']?/gi },
  { type: 'internal URL', re: /\bhttps?:\/\/[^\s"']*\.(?:internal|local|corp|lan)\b[^\s"']*/gi },
];
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const IPV4_RE = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g;

function scrub(text: string, emails: boolean, ips: boolean): { out: string; findings: Finding[] } {
  const findings: Finding[] = [];
  let out = text;
  const apply = (type: string, re: RegExp) => {
    out = out.replace(re, (match, ...rest) => {
      const offset = rest[rest.length - 2] as number;
      const line = out.slice(0, offset).split('\n').length;
      findings.push({ type, line });
      // Keep the key name visible for assignments, mask only the value.
      const assign = match.match(/^([\w-]+\s*[:=]\s*)/);
      if (type === 'password / secret assignment' && assign) return `${assign[1]}[REDACTED]`;
      if (type === 'Bearer token') return 'Bearer [REDACTED]';
      return `[REDACTED:${type}]`;
    });
  };
  for (const p of SECRET_PATTERNS) apply(p.type, p.re);
  if (emails) apply('email', EMAIL_RE);
  if (ips) apply('IP address', IPV4_RE);
  findings.sort((a, b) => a.line - b.line);
  return { out, findings };
}

function ScrubberTool() {
  const [text, setText] = useState([
    'Deploy failed for alice@example.com from 192.168.1.40',
    'AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE',
    'Authorization: Bearer abcdef0123456789abcdef0123456789',
    'db password = hunter2hunter2',
    'internal dashboard: https://metrics.internal.corp/admin',
    'normal log line, nothing secret here',
  ].join('\n'));
  const [emails, setEmails] = useState(true);
  const [ips, setIps] = useState(true);
  const { out, findings } = useMemo(() => scrub(text, emails, ips), [text, emails, ips]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of findings) m.set(f.type, (m.get(f.type) || 0) + 1);
    return [...m.entries()];
  }, [findings]);
  return (
    <div className="space-y-4">
      <Field label="Paste logs, code or config — scrubbing happens on your device, nothing is uploaded">
        <textarea className="input-field font-mono text-xs" rows={9} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className="flex flex-wrap gap-4">
        <label className="flex min-h-[44px] items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={emails} onChange={(e) => setEmails((e.target as HTMLInputElement).checked)} /> Mask emails
        </label>
        <label className="flex min-h-[44px] items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={ips} onChange={(e) => setIps((e.target as HTMLInputElement).checked)} /> Mask IP addresses
        </label>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]" role="status">
        {findings.length === 0
          ? 'No secrets found. Still give it a human once-over before sharing — pattern matching cannot catch everything.'
          : `${findings.length} item${findings.length === 1 ? '' : 's'} masked: ${counts.map(([t, n]) => `${t} ×${n}`).join(', ')}. Found on line${findings.length === 1 ? '' : 's'} ${[...new Set(findings.map((f) => f.line))].join(', ')}.`}
      </p>
      <Output label="Scrubbed text — safe to paste into a slide, post or issue" text={out} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={out} label="Copy scrubbed text" />
        <DlBtn text={out} filename="scrubbed.txt" label="Download scrubbed.txt" />
      </div>
    </div>
  );
}

/* ---------------- CFP Helper ---------------- */

const CFP_TEMPLATES: Record<string, string> = {
  'Problem → Solution': 'Every team that ships [thing] eventually hits [painful problem]. In this talk I will show how we [approach] and cut [metric] from [before] to [after]. You will leave with [concrete takeaway 1], [takeaway 2] and a checklist you can apply the same week. This talk is for [audience] who already know [prerequisite].',
  'Story / Lessons': 'Last year our [system] fell over in the worst possible way: [incident]. This is the story of what broke, what we tried that did not work, and the [number] lessons that changed how we build. Attendees will learn [lesson themes] and how to spot the same failure modes in their own stack.',
  'Deep Dive': 'Under the hood of [technology] sits [mechanism] — and most of us never look at it. We will trace a real request end to end, measure where the time actually goes, and tune [knobs] live. You will leave able to [skill] and to explain [concept] to your team. Best for [audience] comfortable with [prerequisite].',
  'Workshop': 'Bring a laptop. In [duration] you will build [thing] from scratch: [step 1], [step 2], then [step 3]. By the end you will have a working [artifact] and the confidence to [next step]. No prior [topic] experience needed; [prerequisite] basics help.',
};

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length <= 3) return 1;
  const groups = w.replace(/e$/, '').match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

function CfpTool() {
  const [title, setTitle] = useState('How we cut our build time from 40 minutes to 4');
  const [abstract, setAbstract] = useState('Every team that ships a monorepo eventually hits the same wall: builds so slow that nobody runs them locally. In this talk I will show how we profiled our pipeline, found the three stages eating 80 percent of the time, and cut our build from 40 minutes to 4. You will leave with a profiling checklist, a caching strategy that actually hits, and the mistakes to avoid. This talk is for engineers who already know CI basics.');
  const words = abstract.trim() ? abstract.trim().split(/\s+/).length : 0;
  const chars = abstract.length;
  const sentences = Math.max(1, (abstract.match(/[.!?]+/g) || []).length);
  const flesch = words
    ? Math.round(206.835 - 1.015 * (words / sentences) - 84.6 * (abstract.split(/\s+/).reduce((a, w) => a + syllables(w), 0) / words))
    : 0;
  const checks: [string, boolean][] = [
    ['Names the audience', /\bfor (engineers|developers|teams|beginners|anyone|you)\b/i.test(abstract) || /\baudience\b/i.test(abstract)],
    ['Promises a concrete takeaway', /you will (leave|learn|be able)/i.test(abstract)],
    ['Has a specific number or result', /\d/.test(abstract)],
    ['Title is under 80 characters', title.length > 0 && title.length <= 80],
  ];
  const limit = (n: number, max: number, unit: string) => `${n} / ${max} ${unit}${n > max ? ' — over' : ''}`;
  return (
    <div className="space-y-4">
      <Field label="Talk title"><input className="input-field min-h-[44px]" value={title} onChange={(e) => setTitle((e.target as HTMLInputElement).value)} /></Field>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Start from a template:</span>
        {Object.keys(CFP_TEMPLATES).map((k) => (
          <button key={k} type="button" className="btn-secondary min-h-[44px]" onClick={() => setAbstract(CFP_TEMPLATES[k])}>{k}</button>
        ))}
      </div>
      <Field label="Abstract">
        <textarea className="input-field" rows={8} value={abstract} onChange={(e) => setAbstract((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
          <p className="text-xs font-semibold">Length</p>
          <p className="mt-1 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{limit(words, 150, 'words (short CFP)')}<br />{limit(words, 300, 'words (long CFP)')}<br />{limit(chars, 1000, 'characters')}</p>
        </div>
        <div className="rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
          <p className="text-xs font-semibold">Readability</p>
          <p className="mt-1 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Flesch reading ease {flesch} ({flesch >= 70 ? 'easy' : flesch >= 50 ? 'fairly easy' : flesch >= 30 ? 'difficult' : 'very difficult'})<br />{sentences} sentences, {words ? Math.round(words / sentences) : 0} words each</p>
        </div>
        <div className="rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
          <p className="text-xs font-semibold">Reviewer checks</p>
          <ul className="mt-1 space-y-1 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">
            {checks.map(([label, ok]) => <li key={label}>{ok ? '✓' : '○'} {label}</li>)}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={`${title}\n\n${abstract}`} label="Copy title + abstract" />
        <DlBtn text={`${title}\n\n${abstract}\n`} filename="cfp-abstract.txt" label="Download .txt" />
      </div>
    </div>
  );
}

/* ---------------- Meetup Agenda Builder ---------------- */

function fmtTime(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function AgendaTool() {
  const [title, setTitle] = useState('Community Meetup — December');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [start, setStart] = useState('18:30');
  const [items, setItems] = useState([
    '15 | Doors open + networking | Hosts',
    '45 | Building in public: lessons from a year of shipping | Priya',
    '10 | Break | ',
    '30 | Lightning talks | Community',
    '20 | Q&A and wrap-up | Everyone',
  ].join('\n'));
  const parsed = useMemo(() => {
    const [sh, sm] = start.split(':').map(Number);
    let cursor = (sh || 0) * 60 + (sm || 0);
    const rows: { from: number; to: number; mins: number; name: string; who: string }[] = [];
    for (const line of items.split('\n')) {
      if (!line.trim()) continue;
      const [dur, name, who] = line.split('|').map((p) => (p || '').trim());
      const mins = Math.max(1, parseInt(dur, 10) || 15);
      rows.push({ from: cursor, to: cursor + mins, mins, name: name || dur, who: who || '' });
      cursor += mins;
    }
    return { rows, end: cursor, total: rows.reduce((a, r) => a + r.mins, 0) };
  }, [items, start]);
  const md = useMemo(() => {
    const lines = [`# ${title}`, '', `${date} · starts ${start} · ends ${fmtTime(parsed.end)}`, '', '| Time | Session | Who |', '| --- | --- | --- |'];
    for (const r of parsed.rows) lines.push(`| ${fmtTime(r.from)}–${fmtTime(r.to)} | ${r.name} | ${r.who} |`);
    return lines.join('\n') + '\n';
  }, [title, date, start, parsed]);
  const ics = useMemo(() => {
    const stamp = (mins: number) => `${date.replace(/-/g, '')}T${fmtTime(mins).replace(':', '')}00`;
    const events = parsed.rows.map((r, i) => [
      'BEGIN:VEVENT',
      `UID:agenda-${date}-${i}@zeropdf.cv`,
      `DTSTART:${stamp(r.from)}`,
      `DTEND:${stamp(r.to)}`,
      `SUMMARY:${r.name}${r.who ? ` — ${r.who}` : ''}`,
      'END:VEVENT',
    ].join('\r\n'));
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ZeroPDF//Agenda//EN', ...events, 'END:VCALENDAR'].join('\r\n') + '\r\n';
  }, [date, parsed]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Event title"><input className="input-field min-h-[44px]" value={title} onChange={(e) => setTitle((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Date"><input type="date" className="input-field min-h-[44px]" value={date} onChange={(e) => setDate((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Start time"><input type="time" className="input-field min-h-[44px]" value={start} onChange={(e) => setStart((e.target as HTMLInputElement).value)} /></Field>
      </div>
      <Field label="Sessions — one per line: minutes | title | speaker">
        <textarea className="input-field font-mono text-xs" rows={7} value={items} onChange={(e) => setItems((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{parsed.rows.length} sessions, {parsed.total} minutes total, ends {fmtTime(parsed.end)}.</p>
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="p-3 text-xs font-semibold">Time</th><th className="p-3 text-xs font-semibold">Session</th><th className="p-3 text-xs font-semibold">Who</th></tr></thead>
          <tbody>
            {parsed.rows.map((r, i) => (
              <tr key={i} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className="whitespace-nowrap p-3 font-mono text-xs">{fmtTime(r.from)}–{fmtTime(r.to)}</td>
                <td className="p-3">{r.name}</td>
                <td className="p-3 text-[#7b7f8a] dark:text-[#9a9aa0]">{r.who}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={md} label="Copy agenda (Markdown)" />
        <DlBtn text={md} filename="agenda.md" label="Download agenda.md" />
        <DlBtn text={ics} filename="agenda.ics" label="Download calendar (.ics)" type="text/calendar" />
      </div>
    </div>
  );
}

/* ---------------- Badge Generator ---------------- */

function escXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function badgeSvg(label: string, message: string, labelColor: string, msgColor: string, style: string): string {
  const charW = 6.6;
  const lw = Math.max(30, Math.round(label.length * charW) + 12);
  const mw = Math.max(30, Math.round(message.length * charW) + 12);
  const w = lw + mw;
  const rx = style === 'flat-square' ? 0 : 3;
  const gloss = style === 'plastic'
    ? `<linearGradient id="g" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".1" stop-color="#aaa" stop-opacity=".1"/><stop offset=".9" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient><rect width="${w}" height="20" fill="url(#g)"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${escXml(label)}: ${escXml(message)}"><title>${escXml(label)}: ${escXml(message)}</title><clipPath id="r"><rect width="${w}" height="20" rx="${rx}"/></clipPath><g clip-path="url(#r)"><rect width="${lw}" height="20" fill="${labelColor}"/><rect x="${lw}" width="${mw}" height="20" fill="${msgColor}"/>${gloss}</g><g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><text x="${lw / 2}" y="14">${escXml(label)}</text><text x="${lw + mw / 2}" y="14">${escXml(message)}</text></g></svg>`;
}

function BadgeTool() {
  const [label, setLabel] = useState('build');
  const [message, setMessage] = useState('passing');
  const [labelColor, setLabelColor] = useState('#555555');
  const [msgColor, setMsgColor] = useState('#4c1');
  const [style, setStyle] = useState('flat');
  const svg = useMemo(() => badgeSvg(label || 'label', message || 'message', labelColor, msgColor, style), [label, message, labelColor, msgColor, style]);
  const presets: [string, string][] = [['passing', '#4c1'], ['failing', '#e05d44'], ['coverage 92%', '#97ca00'], ['v1.4.0', '#007ec6'], ['MIT', '#9f9f9f'], ['beta', '#fe7d37']];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Label (left side)"><input className="input-field min-h-[44px]" value={label} onChange={(e) => setLabel((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Message (right side)"><input className="input-field min-h-[44px]" value={message} onChange={(e) => setMessage((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Label colour"><input type="color" className="input-field min-h-[44px] p-1" value={labelColor.length === 7 ? labelColor : '#555555'} onChange={(e) => setLabelColor((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Message colour"><input type="color" className="input-field min-h-[44px] p-1" value={msgColor.length === 7 ? msgColor : '#44cc11'} onChange={(e) => setMsgColor((e.target as HTMLInputElement).value)} /></Field>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Style:</span>
        {['flat', 'flat-square', 'plastic'].map((s) => (
          <button key={s} type="button" aria-pressed={style === s} className={style === s ? 'btn-primary min-h-[44px]' : 'btn-secondary min-h-[44px]'} onClick={() => setStyle(s)}>{s}</button>
        ))}
        <span className="ml-2 text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Presets:</span>
        {presets.map(([m, c]) => (
          <button key={m} type="button" className="btn-secondary min-h-[44px]" onClick={() => { setMessage(m); setMsgColor(c); }}>{m}</button>
        ))}
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Preview — generated locally, no shields.io request</span>
        <div className="rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-6 dark:border-[#323238] dark:bg-[#161618]" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      <Output label="Markdown (save the SVG next to your README)" text={`![${label}: ${message}](badge.svg)`} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={svg} label="Copy SVG" />
        <DlBtn text={svg} filename="badge.svg" label="Download badge.svg" type="image/svg+xml" />
      </div>
    </div>
  );
}

export default function DevRelTools({ tool }: { tool: ToolDef }) {
  switch (tool.slug) {
    case 'changelog-generator': return <ChangelogTool />;
    case 'readme-builder': return <ReadmeTool />;
    case 'secret-scrubber': return <ScrubberTool />;
    case 'cfp-helper': return <CfpTool />;
    case 'meetup-agenda-builder': return <AgendaTool />;
    case 'badge-generator': return <BadgeTool />;
    default: return <p className="text-sm">This tool is not available.</p>;
  }
}
