import React, { useEffect, useMemo, useRef, useState } from 'react';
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


/* ---------------- Batch 102: remaining DevRel gaps ---------------- */

function wrapText(text: string, max: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    if (!para.trim()) { out.push(''); continue; }
    let line = '';
    for (const word of para.split(/\s+/)) {
      if ((line + ' ' + word).trim().length > max && line) { out.push(line); line = word; }
      else line = (line + ' ' + word).trim();
    }
    if (line) out.push(line);
  }
  return out;
}

/* Conference Badge Maker */
function ConfBadgeTool() {
  const [event, setEvent] = useState('DevConf 2026');
  const [color, setColor] = useState('#2563eb');
  const [people, setPeople] = useState([
    'Priya Sharma | Speaker | Acme Cloud',
    'Alex Chen | Attendee | Northwind',
    'Maria Garcia | Organiser | DevConf Team',
    'Sam Patel | Sponsor | Globex',
  ].join('\n'));
  const rows = useMemo(() => people.split('\n').filter((l) => l.trim()).map((l) => {
    const [name, role, org] = l.split('|').map((p) => (p || '').trim());
    return { name: name || l.trim(), role: role || 'Attendee', org: org || '' };
  }), [people]);
  const html = useMemo(() => {
    const cards = rows.map((r) => `<div class="badge"><div class="bar" style="background:${color}">${escXml(event)}</div><div class="name">${escXml(r.name)}</div><div class="role">${escXml(r.role)}</div><div class="org">${escXml(r.org)}</div></div>`).join('\n');
    return `<!doctype html><html><head><meta charset="utf-8"><title>${escXml(event)} badges</title><style>body{font-family:Arial,sans-serif;margin:16px}.badge{display:inline-block;width:85mm;height:55mm;border:1px solid #ccc;border-radius:4mm;margin:3mm;vertical-align:top;overflow:hidden;page-break-inside:avoid}.bar{color:#fff;padding:4mm;font-weight:bold}.name{font-size:22pt;font-weight:bold;padding:5mm 4mm 1mm}.role{font-size:12pt;padding:0 4mm;color:#333}.org{font-size:11pt;padding:1mm 4mm;color:#666}@media print{body{margin:0}}</style></head><body>\n${cards}\n</body></html>\n`;
  }, [rows, event, color]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Event name"><input className="input-field min-h-[44px]" value={event} onChange={(e) => setEvent((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Badge colour"><input type="color" className="input-field min-h-[44px] p-1" value={color} onChange={(e) => setColor((e.target as HTMLInputElement).value)} /></Field>
      </div>
      <Field label="Attendees — one per line: Name | Role | Organisation">
        <textarea className="input-field font-mono text-xs" rows={7} value={people} onChange={(e) => setPeople((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]" role="status">{rows.length} badges ready at 85 × 55 mm. Download the printable sheet and print it, or save it as PDF from your browser print dialog.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.slice(0, 6).map((r, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
            <div className="px-4 py-2 text-sm font-bold text-white" style={{ background: color }}>{event}</div>
            <div className="p-4"><p className="text-xl font-bold">{r.name}</p><p className="text-sm">{r.role}</p><p className="text-sm text-[#7b7f8a] dark:text-[#9a9aa0]">{r.org}</p></div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <DlBtn text={html} filename="conference-badges.html" label="Download printable badges (.html)" type="text/html" />
        <CopyBtn text={rows.map((r) => `${r.name} — ${r.role}${r.org ? `, ${r.org}` : ''}`).join('\n')} label="Copy attendee list" />
      </div>
    </div>
  );
}

/* Terminal Mockup */
function TerminalTool() {
  const [title, setTitle] = useState('zsh — my-project');
  const [theme, setTheme] = useState('dark');
  const [text, setText] = useState(['$ npm run build', '✓ built in 1.24s', '$ npm test', '42 passing, 0 failing', '$ git push origin main', 'Everything up-to-date'].join('\n'));
  const lines = text.split('\n');
  const dark = theme === 'dark';
  const svg = useMemo(() => {
    const w = 900; const h = 64 + lines.length * 30 + 24;
    const bg = dark ? '#16161a' : '#ffffff'; const fg = dark ? '#e6e6e6' : '#1a1a1a'; const bar = dark ? '#26262c' : '#e8e8ec';
    const body = lines.map((l, i) => `<text x="28" y="${96 + i * 30}" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="19" fill="${l.startsWith('$') ? '#4ade80' : fg}">${escXml(l) || ' '}</text>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" rx="14" fill="${bg}"/><rect width="${w}" height="52" rx="14" fill="${bar}"/><circle cx="28" cy="26" r="8" fill="#ff5f57"/><circle cx="54" cy="26" r="8" fill="#febc2e"/><circle cx="80" cy="26" r="8" fill="#28c840"/><text x="${w / 2}" y="33" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" fill="${fg}">${escXml(title)}</text>${body}</svg>`;
  }, [lines, title, dark]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Window title"><input className="input-field min-h-[44px]" value={title} onChange={(e) => setTitle((e.target as HTMLInputElement).value)} /></Field>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Theme</span>
          <div className="flex gap-2">{['dark', 'light'].map((t) => <button key={t} type="button" aria-pressed={theme === t} className={theme === t ? 'btn-primary min-h-[44px] capitalize' : 'btn-secondary min-h-[44px] capitalize'} onClick={() => setTheme(t)}>{t}</button>)}</div>
        </div>
      </div>
      <Field label="Terminal lines — lines starting with $ are shown as commands">
        <textarea className="input-field font-mono text-xs" rows={8} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className={`overflow-hidden rounded-xl border border-[#e6e7ea] dark:border-[#323238] ${dark ? 'bg-[#16161a] text-[#e6e6e6]' : 'bg-white text-[#1a1a1a]'}`}>
        <div className={`flex items-center gap-2 px-4 py-3 ${dark ? 'bg-[#26262c]' : 'bg-[#e8e8ec]'}`}>
          <span className="h-3 w-3 rounded-full bg-[#ff5f57]" /><span className="h-3 w-3 rounded-full bg-[#febc2e]" /><span className="h-3 w-3 rounded-full bg-[#28c840]" />
          <span className="mx-auto text-sm font-semibold">{title}</span>
        </div>
        <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed">{lines.map((l, i) => <div key={i} className={l.startsWith('$') ? 'text-[#4ade80]' : ''}>{l || ' '}</div>)}</pre>
      </div>
      <div className="flex flex-wrap gap-2">
        <DlBtn text={svg} filename="terminal-mockup.svg" label="Download terminal image (.svg)" type="image/svg+xml" />
        <CopyBtn text={text} label="Copy terminal text" />
      </div>
    </div>
  );
}

/* Code Diff Image */
function diffLines(a: string[], b: string[]): { kind: string; text: string }[] {
  const m = a.length; const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: { kind: string; text: string }[] = []; let i = 0; let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) { out.push({ kind: ' ', text: a[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push({ kind: '-', text: a[i] }); i++; }
    else { out.push({ kind: '+', text: b[j] }); j++; }
  }
  while (i < m) out.push({ kind: '-', text: a[i++] });
  while (j < n) out.push({ kind: '+', text: b[j++] });
  return out;
}
function CodeDiffTool() {
  const [before, setBefore] = useState(['function greet(name) {', '  return "Hello " + name;', '}', '', 'greet("world");'].join('\n'));
  const [after, setAfter] = useState(['function greet(name, punct = "!") {', '  return `Hello ${name}${punct}`;', '}', '', 'greet("world");', 'greet("ZeroPDF", ".");'].join('\n'));
  const rows = useMemo(() => diffLines(before.split('\n'), after.split('\n')), [before, after]);
  const added = rows.filter((r) => r.kind === '+').length;
  const removed = rows.filter((r) => r.kind === '-').length;
  const svg = useMemo(() => {
    const w = 1000; const h = 56 + rows.length * 28 + 20;
    const body = rows.map((r, i) => {
      const bg = r.kind === '+' ? '#12351f' : r.kind === '-' ? '#3d1620' : 'transparent';
      const fg = r.kind === '+' ? '#7ee2a0' : r.kind === '-' ? '#ff9db0' : '#d6d6d6';
      return `<rect x="0" y="${44 + i * 28}" width="${w}" height="28" fill="${bg}"/><text x="20" y="${64 + i * 28}" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="17" fill="${fg}">${escXml(r.kind + ' ' + r.text)}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" rx="12" fill="#141419"/><text x="20" y="32" font-family="Arial,sans-serif" font-size="16" fill="#ffffff">+${added} additions, -${removed} deletions</text>${body}</svg>`;
  }, [rows, added, removed]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Before"><textarea className="input-field font-mono text-xs" rows={8} value={before} onChange={(e) => setBefore((e.target as HTMLTextAreaElement).value)} /></Field>
        <Field label="After"><textarea className="input-field font-mono text-xs" rows={8} value={after} onChange={(e) => setAfter((e.target as HTMLTextAreaElement).value)} /></Field>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]" role="status">+{added} additions, −{removed} deletions across {rows.length} diff lines.</p>
      <pre className="overflow-x-auto rounded-xl bg-[#141419] p-4 font-mono text-xs leading-relaxed text-[#d6d6d6]">
        {rows.map((r, i) => <div key={i} className={r.kind === '+' ? 'bg-[#12351f] text-[#7ee2a0]' : r.kind === '-' ? 'bg-[#3d1620] text-[#ff9db0]' : ''}>{r.kind} {r.text || ' '}</div>)}
      </pre>
      <div className="flex flex-wrap gap-2">
        <DlBtn text={svg} filename="code-diff.svg" label="Download diff image (.svg)" type="image/svg+xml" />
        <CopyBtn text={rows.map((r) => `${r.kind} ${r.text}`).join('\n')} label="Copy unified diff" />
      </div>
    </div>
  );
}

/* LinkedIn Carousel Maker */
function CarouselTool() {
  const [color, setColor] = useState('#0a66c2');
  const [author, setAuthor] = useState('Your Name');
  const [idx, setIdx] = useState(0);
  const [text, setText] = useState([
    '5 lessons from shipping in public\n\nSwipe to see what actually worked →',
    '1. Ship small\n\nA tiny release every week beats a big launch every quarter.',
    '2. Write it down\n\nEvery decision you document saves a future argument.',
    '3. Talk to users\n\nTen real conversations beat a thousand dashboard views.',
    'Follow for more\n\nI share one build lesson every week.',
  ].join('\n---\n'));
  const slides = useMemo(() => text.split(/\n---\n/).map((s) => s.trim()).filter(Boolean), [text]);
  const cur = Math.min(idx, Math.max(0, slides.length - 1));
  const slideSvg = (slide: string, i: number) => {
    const parts = slide.split('\n').filter((l) => l.trim());
    const head = wrapText(parts[0] || '', 22);
    const body = wrapText(parts.slice(1).join('\n'), 34);
    const headSvg = head.map((l, k) => `<text x="80" y="${300 + k * 72}" font-family="Arial,sans-serif" font-weight="bold" font-size="58" fill="#ffffff">${escXml(l)}</text>`).join('');
    const bodySvg = body.map((l, k) => `<text x="80" y="${300 + head.length * 72 + 50 + k * 44}" font-family="Arial,sans-serif" font-size="32" fill="#e8f1fb">${escXml(l)}</text>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><rect width="1080" height="1350" fill="${color}"/>${headSvg}${bodySvg}<text x="80" y="1260" font-family="Arial,sans-serif" font-size="30" fill="#ffffff">${escXml(author)}</text><text x="1000" y="1260" text-anchor="end" font-family="Arial,sans-serif" font-size="30" fill="#ffffff">${i + 1}/${slides.length}</text></svg>`;
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name (shown on every slide)"><input className="input-field min-h-[44px]" value={author} onChange={(e) => setAuthor((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Slide colour"><input type="color" className="input-field min-h-[44px] p-1" value={color} onChange={(e) => setColor((e.target as HTMLInputElement).value)} /></Field>
      </div>
      <Field label="Slides — separate slides with a line containing only --- ; first line of each slide is its headline">
        <textarea className="input-field" rows={12} value={text} onChange={(e) => { setText((e.target as HTMLTextAreaElement).value); setIdx(0); }} />
      </Field>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]" role="status">{slides.length} slides at 1080 × 1350 (LinkedIn portrait). Slide {cur + 1} of {slides.length}: {(slides[cur] || '').length} characters.</p>
      <div className="mx-auto max-w-[420px] overflow-hidden rounded-xl text-white" style={{ background: color, aspectRatio: '4/5' }}>
        <div className="flex h-full flex-col p-8">
          <p className="text-2xl font-bold leading-tight">{(slides[cur] || '').split('\n').filter((l) => l.trim())[0]}</p>
          <p className="mt-4 whitespace-pre-wrap text-base text-[#e8f1fb]">{(slides[cur] || '').split('\n').filter((l) => l.trim()).slice(1).join('\n')}</p>
          <div className="mt-auto flex justify-between text-sm"><span>{author}</span><span>{cur + 1}/{slides.length}</span></div>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" disabled={cur === 0} onClick={() => setIdx(cur - 1)}>Previous slide</button>
        <button type="button" className="btn-secondary min-h-[44px]" disabled={cur >= slides.length - 1} onClick={() => setIdx(cur + 1)}>Next slide</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <DlBtn text={slideSvg(slides[cur] || '', cur)} filename={`linkedin-slide-${cur + 1}.svg`} label={`Download slide ${cur + 1} (.svg)`} type="image/svg+xml" />
        <CopyBtn text={slides.join('\n\n---\n\n')} label="Copy all slide text" />
      </div>
    </div>
  );
}

/* Social Post Mockup */
function PostMockupTool() {
  const [platform, setPlatform] = useState('X');
  const [name, setName] = useState('Priya Sharma');
  const [handle, setHandle] = useState('@priyabuilds');
  const [text, setText] = useState('We just shipped our biggest release yet — built in public, tested by 200 beta users, and live for everyone today. Thank you to everyone who gave feedback along the way.');
  const [likes, setLikes] = useState('1,248');
  const limit = platform === 'X' ? 280 : platform === 'LinkedIn' ? 3000 : 2200;
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || '?';
  const svg = useMemo(() => {
    const body = wrapText(text, 52);
    const h = 220 + body.length * 34;
    const bodySvg = body.map((l, i) => `<text x="40" y="${170 + i * 34}" font-family="Arial,sans-serif" font-size="24" fill="#14161c">${escXml(l)}</text>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${h}" viewBox="0 0 900 ${h}"><rect width="900" height="${h}" rx="16" fill="#ffffff" stroke="#e6e7ea"/><circle cx="76" cy="76" r="36" fill="#2563eb"/><text x="76" y="88" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="28" fill="#ffffff">${escXml(initials)}</text><text x="132" y="70" font-family="Arial,sans-serif" font-weight="bold" font-size="26" fill="#14161c">${escXml(name)}</text><text x="132" y="102" font-family="Arial,sans-serif" font-size="22" fill="#7b7f8a">${escXml(handle)} · ${escXml(platform)}</text>${bodySvg}<text x="40" y="${h - 28}" font-family="Arial,sans-serif" font-size="22" fill="#7b7f8a">♥ ${escXml(likes)} likes</text></svg>`;
  }, [text, name, handle, platform, likes, initials]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Platform">
        {['X', 'LinkedIn', 'Instagram'].map((p) => <button key={p} type="button" aria-pressed={platform === p} className={platform === p ? 'btn-primary min-h-[44px]' : 'btn-secondary min-h-[44px]'} onClick={() => setPlatform(p)}>{p}</button>)}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Display name"><input className="input-field min-h-[44px]" value={name} onChange={(e) => setName((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Handle"><input className="input-field min-h-[44px]" value={handle} onChange={(e) => setHandle((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Likes shown"><input className="input-field min-h-[44px]" value={likes} onChange={(e) => setLikes((e.target as HTMLInputElement).value)} /></Field>
      </div>
      <Field label="Post text">
        <textarea className="input-field" rows={5} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]" role="status">{text.length} / {limit} characters for {platform}{text.length > limit ? ' — over the limit' : ''}. This is a mockup for slides and docs; nothing is posted anywhere.</p>
      <div className="rounded-xl border border-[#e6e7ea] bg-white p-5 text-[#14161c] dark:border-[#323238]">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2563eb] font-bold text-white">{initials}</span>
          <span><span className="block font-bold">{name}</span><span className="block text-sm text-[#7b7f8a]">{handle} · {platform}</span></span>
        </div>
        <p className="mt-4 whitespace-pre-wrap">{text}</p>
        <p className="mt-4 text-sm text-[#7b7f8a]">♥ {likes} likes</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <DlBtn text={svg} filename="post-mockup.svg" label="Download post mockup (.svg)" type="image/svg+xml" />
        <CopyBtn text={text} label="Copy post text" />
      </div>
    </div>
  );
}

/* Screenshot Annotator */
interface Annot { kind: string; x1: number; y1: number; x2: number; y2: number; color: string }
function AnnotatorTool() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [toolKind, setToolKind] = useState('box');
  const [color, setColor] = useState('#ef4444');
  const [annots, setAnnots] = useState<Annot[]>([]);
  const [drag, setDrag] = useState<Annot | null>(null);
  const [fileName, setFileName] = useState('demo screenshot');
  const draw = (list: Annot[], extra: Annot | null) => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (imgRef.current) ctx.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height);
    else {
      const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      g.addColorStop(0, '#dbeafe'); g.addColorStop(1, '#bfdbfe');
      ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(60, 60, canvas.width - 120, canvas.height - 120);
      ctx.fillStyle = '#14161c'; ctx.font = 'bold 34px Arial'; ctx.fillText('Demo screenshot', 100, 140);
      ctx.font = '24px Arial'; ctx.fillStyle = '#4b505c';
      ctx.fillText('Upload your own screenshot, then drag', 100, 200);
      ctx.fillText('to draw boxes, arrows or redact areas.', 100, 240);
      ctx.fillStyle = '#2563eb'; ctx.fillRect(100, 300, 220, 56);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px Arial'; ctx.fillText('Get started', 132, 337);
    }
    const all = extra ? [...list, extra] : list;
    for (const a of all) {
      const x = Math.min(a.x1, a.x2); const y = Math.min(a.y1, a.y2);
      const w = Math.abs(a.x2 - a.x1); const h = Math.abs(a.y2 - a.y1);
      if (a.kind === 'redact') { ctx.fillStyle = '#111111'; ctx.fillRect(x, y, w, h); }
      else if (a.kind === 'arrow') {
        ctx.strokeStyle = a.color; ctx.fillStyle = a.color; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(a.x2, a.y2); ctx.stroke();
        const ang = Math.atan2(a.y2 - a.y1, a.x2 - a.x1);
        ctx.beginPath(); ctx.moveTo(a.x2, a.y2);
        ctx.lineTo(a.x2 - 24 * Math.cos(ang - 0.45), a.y2 - 24 * Math.sin(ang - 0.45));
        ctx.lineTo(a.x2 - 24 * Math.cos(ang + 0.45), a.y2 - 24 * Math.sin(ang + 0.45));
        ctx.closePath(); ctx.fill();
      } else { ctx.strokeStyle = a.color; ctx.lineWidth = 6; ctx.strokeRect(x, y, w, h); }
    }
  };
  useEffect(() => { draw(annots, drag); }, [annots, drag]);
  const pos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
  };
  const onFile = (f: File | undefined) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img; setFileName(f.name); setAnnots([]);
      const canvas = canvasRef.current;
      if (canvas) { const scale = Math.min(1, 1200 / img.naturalWidth); canvas.width = Math.round(img.naturalWidth * scale); canvas.height = Math.round(img.naturalHeight * scale); }
      draw([], null);
    };
    img.src = url;
  };
  const download = () => {
    const canvas = canvasRef.current; if (!canvas) return;
    canvas.toBlob((blob) => { if (blob) downloadBlob(blob, 'annotated-screenshot.png'); }, 'image/png');
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="btn-secondary flex min-h-[44px] cursor-pointer items-center px-4">
          Upload screenshot
          <input type="file" accept="image/*" className="sr-only" aria-label="Upload screenshot" onChange={(e) => onFile((e.target as HTMLInputElement).files?.[0])} />
        </label>
        {['box', 'arrow', 'redact'].map((k) => (
          <button key={k} type="button" aria-pressed={toolKind === k} className={toolKind === k ? 'btn-primary min-h-[44px] capitalize' : 'btn-secondary min-h-[44px] capitalize'} onClick={() => setToolKind(k)}>{k === 'redact' ? 'Redact (black out)' : k}</button>
        ))}
        <label className="flex min-h-[44px] items-center gap-2 text-sm">Colour
          <input type="color" className="h-11 w-14 p-1" value={color} onChange={(e) => setColor((e.target as HTMLInputElement).value)} />
        </label>
        <button type="button" className="btn-secondary min-h-[44px]" disabled={!annots.length} onClick={() => setAnnots(annots.slice(0, -1))}>Undo</button>
        <button type="button" className="btn-secondary min-h-[44px]" disabled={!annots.length} onClick={() => setAnnots([])}>Clear all</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]" role="status">Editing: {fileName}. {annots.length} annotation{annots.length === 1 ? '' : 's'}. Drag on the image to draw. Everything stays on your device.</p>
      <canvas
        ref={canvasRef} width={960} height={540}
        className="w-full touch-none rounded-xl border border-[#e6e7ea] dark:border-[#323238]"
        aria-label="Screenshot canvas — drag to annotate"
        onPointerDown={(e) => { const p = pos(e); setDrag({ kind: toolKind, x1: p.x, y1: p.y, x2: p.x, y2: p.y, color }); }}
        onPointerMove={(e) => { if (drag) { const p = pos(e); setDrag({ ...drag, x2: p.x, y2: p.y }); } }}
        onPointerUp={() => { if (drag && (Math.abs(drag.x2 - drag.x1) > 4 || Math.abs(drag.y2 - drag.y1) > 4)) setAnnots([...annots, drag]); setDrag(null); }}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={download}>Download annotated PNG</button>
      </div>
    </div>
  );
}

/* ---------------- Batch 103: last DevRel gaps ----------------
   stream-overlays + talk-timer. Captions is already covered by
   subtitle-generator (video/audio -> SRT/VTT) — not duplicated. */

const OVERLAY_KINDS: Record<string, { label: string; headline: string; countdown: boolean }> = {
  'lower-third': { label: 'Lower third', headline: '', countdown: false },
  'starting-soon': { label: 'Starting soon', headline: 'Starting soon', countdown: true },
  'be-right-back': { label: 'Be right back', headline: 'Be right back', countdown: true },
  ending: { label: 'Stream ending', headline: 'Thanks for watching', countdown: false },
};

function fmtClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(sec).padStart(2, '0')}`;
}

function StreamOverlayTool() {
  const [kind, setKind] = useState('starting-soon');
  const [name, setName] = useState('Priya Sharma');
  const [subtitle, setSubtitle] = useState('Building in public — live Q&A at the end');
  const [accent, setAccent] = useState('#2563eb');
  const [bg, setBg] = useState('dark');
  const [minutes, setMinutes] = useState(5);
  const [left, setLeft] = useState(5 * 60);
  const [running, setRunning] = useState(false);
  const meta = OVERLAY_KINDS[kind];
  const headline = meta.headline || name;

  useEffect(() => { setLeft(Math.max(0, minutes) * 60); setRunning(false); }, [minutes, kind]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((v) => {
      if (v <= 1) { setRunning(false); return 0; }
      return v - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [running]);

  const bgCss = bg === 'dark' ? '#101014' : bg === 'light' ? '#f4f4f6' : 'transparent';
  const fgCss = bg === 'light' ? '#14161c' : '#ffffff';
  const subCss = bg === 'light' ? '#4b505c' : '#c9ccd4';

  const obsHtml = useMemo(() => {
    const secs = Math.max(0, minutes) * 60;
    const timerJs = meta.countdown
      ? `<div id="t"></div><script>var end=Date.now()+${secs * 1000};function tick(){var s=Math.max(0,Math.ceil((end-Date.now())/1000));var m=Math.floor(s/60),r=s%60;document.getElementById('t').textContent=m+':'+String(r).padStart(2,'0');if(s>0)setTimeout(tick,250);}tick();<\/script>`
      : '';
    const lower = kind === 'lower-third';
    const body = lower
      ? `<div class="lower"><div class="bar"></div><div><div class="name">${escXml(name)}</div><div class="sub">${escXml(subtitle)}</div></div></div>`
      : `<div class="center"><div class="head">${escXml(headline)}</div>${timerJs}<div class="sub">${escXml(name)}${subtitle ? ` — ${escXml(subtitle)}` : ''}</div></div>`;
    return `<!doctype html><html><head><meta charset="utf-8"><title>${escXml(meta.label)} overlay</title><style>html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:${bgCss};font-family:Arial,Helvetica,sans-serif;color:${fgCss}}.center{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;text-align:center}.head{font-size:110px;font-weight:800}#t{font-size:150px;font-weight:800;color:${accent};font-variant-numeric:tabular-nums}.sub{font-size:40px;color:${subCss}}.lower{position:absolute;left:90px;bottom:90px;display:flex;gap:24px;align-items:stretch;background:rgba(16,16,20,.88);padding:28px 40px 28px 28px;border-radius:16px;color:#fff}.bar{width:14px;border-radius:7px;background:${accent}}.name{font-size:56px;font-weight:800}.lower .sub{font-size:34px;color:#c9ccd4;margin-top:6px}</style></head><body>${body}</body></html>\n`;
  }, [kind, name, subtitle, accent, bgCss, fgCss, subCss, minutes, meta, headline]);

  const downloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1920; canvas.height = 1080;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    if (bg !== 'transparent') { ctx.fillStyle = bgCss; ctx.fillRect(0, 0, 1920, 1080); }
    ctx.textAlign = 'center';
    if (kind === 'lower-third') {
      ctx.fillStyle = 'rgba(16,16,20,0.88)';
      ctx.beginPath(); ctx.roundRect(90, 830, 1100, 170, 16); ctx.fill();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(118, 858, 14, 114, 7); ctx.fill();
      ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.font = '800 56px Arial';
      ctx.fillText(name.slice(0, 34), 168, 918);
      ctx.fillStyle = '#c9ccd4'; ctx.font = '34px Arial';
      ctx.fillText(subtitle.slice(0, 52), 168, 966);
    } else {
      ctx.fillStyle = fgCss; ctx.font = '800 110px Arial';
      ctx.fillText(headline.slice(0, 30), 960, meta.countdown ? 430 : 520);
      if (meta.countdown) {
        ctx.fillStyle = accent; ctx.font = '800 150px Arial';
        ctx.fillText(fmtClock(left), 960, 620);
      }
      ctx.fillStyle = subCss; ctx.font = '40px Arial';
      ctx.fillText(`${name}${subtitle ? ` — ${subtitle}` : ''}`.slice(0, 70), 960, meta.countdown ? 730 : 620);
    }
    canvas.toBlob((blob) => { if (blob) downloadBlob(blob, `${kind}-overlay.png`); }, 'image/png');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Overlay type">
        {Object.entries(OVERLAY_KINDS).map(([k, v]) => (
          <button key={k} type="button" aria-pressed={kind === k} className={kind === k ? 'btn-primary min-h-[44px]' : 'btn-secondary min-h-[44px]'} onClick={() => setKind(k)}>{v.label}</button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name / channel"><input className="input-field min-h-[44px]" value={name} onChange={(e) => setName((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Subtitle / topic"><input className="input-field min-h-[44px]" value={subtitle} onChange={(e) => setSubtitle((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Accent colour"><input type="color" className="input-field min-h-[44px] p-1" value={accent} onChange={(e) => setAccent((e.target as HTMLInputElement).value)} /></Field>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Background</span>
          <div className="flex flex-wrap gap-2">
            {[['dark', 'Dark'], ['light', 'Light'], ['transparent', 'Transparent']].map(([v, l]) => (
              <button key={v} type="button" aria-pressed={bg === v} className={bg === v ? 'btn-primary min-h-[44px]' : 'btn-secondary min-h-[44px]'} onClick={() => setBg(v)}>{l}</button>
            ))}
          </div>
        </div>
      </div>
      {meta.countdown && (
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Countdown (minutes)">
            <input type="number" min={0} max={180} className="input-field min-h-[44px] w-32" value={minutes} onChange={(e) => setMinutes(Math.max(0, Math.min(180, Number((e.target as HTMLInputElement).value) || 0)))} />
          </Field>
          <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setRunning(!running)}>{running ? 'Pause countdown' : 'Start countdown'}</button>
          <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setLeft(Math.max(0, minutes) * 60); setRunning(false); }}>Reset countdown</button>
        </div>
      )}
      <div
        className="relative w-full overflow-hidden rounded-xl border border-[#e6e7ea] dark:border-[#323238]"
        style={{ aspectRatio: '16/9', background: bg === 'transparent' ? 'repeating-conic-gradient(#d8d8de 0% 25%, #f2f2f5 0% 50%) 0 0/28px 28px' : bgCss, color: fgCss }}
        aria-label={`${meta.label} overlay preview`}
      >
        {kind === 'lower-third' ? (
          <div className="absolute bottom-[8%] left-[5%] flex items-stretch gap-3 rounded-xl bg-black/85 px-5 py-4 text-white">
            <span className="w-2 rounded" style={{ background: accent }} />
            <span><span className="block text-xl font-extrabold sm:text-2xl">{name}</span><span className="block text-sm text-[#c9ccd4]">{subtitle}</span></span>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <p className="text-3xl font-extrabold sm:text-5xl">{headline}</p>
            {meta.countdown && <p className="text-4xl font-extrabold tabular-nums sm:text-6xl" style={{ color: accent }}>{fmtClock(left)}</p>}
            <p className="text-sm sm:text-base" style={{ color: subCss }}>{name}{subtitle ? ` — ${subtitle}` : ''}</p>
          </div>
        )}
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]" role="status">
        {meta.label} overlay at 1920 × 1080{meta.countdown ? `, countdown ${fmtClock(left)}${running ? ' running' : ''}` : ''}. For OBS: download the HTML file, add it as a Browser source at 1920 × 1080{bg === 'transparent' ? ' — the transparent background composites over your scene' : ''}. The PNG is a still frame of this preview.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={downloadPng}>Download overlay PNG (1920×1080)</button>
        <DlBtn text={obsHtml} filename={`${kind}-overlay.html`} label="Download OBS browser-source (.html)" type="text/html" />
      </div>
    </div>
  );
}

/* Talk Pacing Timer */
interface TalkSection { title: string; mins: number }
function TalkTimerTool() {
  const [plan, setPlan] = useState([
    '3 | Intro — who this is for',
    '7 | The problem, with numbers',
    '12 | Live demo',
    '5 | What we learned',
    '3 | Q&A',
  ].join('\n'));
  const sections: TalkSection[] = useMemo(() => plan.split('\n').filter((l) => l.trim()).map((l) => {
    const [dur, title] = l.split('|').map((p) => (p || '').trim());
    return { mins: Math.max(0.1, parseFloat(dur) || 5), title: title || dur };
  }), [plan]);
  const totalSecs = sections.reduce((a, s) => a + s.mins * 60, 0);
  const [idx, setIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0); // seconds in current section
  const [drift, setDrift] = useState(0); // + = behind schedule, - = ahead
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const startedAt = useRef<number | null>(null);
  const baseElapsed = useRef(0);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const cur = sections[Math.min(idx, Math.max(0, sections.length - 1))] || { title: 'Talk', mins: 5 };
  const planned = cur.mins * 60;
  const remaining = planned - elapsed;
  const donePlanned = sections.slice(0, idx).reduce((a, s) => a + s.mins * 60, 0);
  const overallLeft = totalSecs - donePlanned - elapsed;
  const warn = finished ? 'done' : remaining < 0 ? 'over' : remaining <= 30 ? 'red' : remaining <= planned * 0.25 ? 'amber' : 'green';
  const stageBg = warn === 'over' || warn === 'red' ? '#7f1d1d' : warn === 'amber' ? '#78350f' : warn === 'done' ? '#14532d' : '#101014';

  useEffect(() => {
    if (!running) return;
    startedAt.current = Date.now();
    const t = setInterval(() => {
      if (startedAt.current) setElapsed(baseElapsed.current + (Date.now() - startedAt.current) / 1000);
    }, 200);
    return () => { baseElapsed.current = baseElapsed.current + (startedAt.current ? (Date.now() - startedAt.current) / 1000 : 0); clearInterval(t); };
  }, [running]);

  const reset = () => { setRunning(false); setIdx(0); setElapsed(0); baseElapsed.current = 0; setDrift(0); setFinished(false); };
  const next = () => {
    setDrift((d) => d + (elapsed - planned));
    if (idx >= sections.length - 1) { setRunning(false); setFinished(true); return; }
    setIdx(idx + 1); setElapsed(0); baseElapsed.current = 0; startedAt.current = Date.now();
  };
  const paceText = Math.abs(drift) < 5
    ? 'On pace so far'
    : drift > 0 ? `Behind by ${fmtClock(drift)} from earlier sections` : `Ahead by ${fmtClock(-drift)} from earlier sections`;

  return (
    <div className="space-y-4">
      <Field label="Talk sections — one per line: minutes | section title">
        <textarea className="input-field font-mono text-xs" rows={6} value={plan} onChange={(e) => { setPlan((e.target as HTMLTextAreaElement).value); reset(); }} />
      </Field>
      <div ref={stageRef} className="rounded-xl px-6 py-8 text-center text-white transition-colors" style={{ background: stageBg }} aria-label="Speaker timer display">
        <p className="text-sm font-semibold uppercase tracking-wide text-white/70">
          {finished ? 'Talk complete' : `Section ${idx + 1} of ${sections.length}`}
        </p>
        <p className="mt-1 text-2xl font-bold sm:text-3xl">{finished ? 'You are done — take questions' : cur.title}</p>
        <p className="mt-3 text-6xl font-extrabold tabular-nums sm:text-7xl" role="timer" aria-label={finished ? 'Finished' : `${fmtClock(Math.abs(remaining))} ${remaining < 0 ? 'over' : 'left'} in this section`}>
          {finished ? fmtClock(totalSecs + drift) : `${remaining < 0 ? '+' : ''}${fmtClock(Math.abs(remaining))}`}
        </p>
        <p className="mt-2 text-sm text-white/80">
          {finished
            ? `Planned ${fmtClock(totalSecs)} · ${paceText.toLowerCase()}`
            : `${remaining < 0 ? 'Over time in this section' : 'Left in this section'} · ${fmtClock(Math.max(0, overallLeft))} left overall · ${paceText}`}
        </p>
        {!finished && sections[idx + 1] && <p className="mt-1 text-sm text-white/60">Next: {sections[idx + 1].title} ({sections[idx + 1].mins} min)</p>}
      </div>
      <div className="space-y-1.5" aria-label="Section progress">
        {sections.map((s, i) => {
          const pct = finished || i < idx ? 100 : i === idx ? Math.min(100, (elapsed / (s.mins * 60)) * 100) : 0;
          return (
            <div key={i} className="flex items-center gap-3 text-xs">
              <span className={`w-44 shrink-0 truncate ${i === idx && !finished ? 'font-bold' : 'text-[#7b7f8a] dark:text-[#9a9aa0]'}`}>{s.title}</span>
              <span className="h-2.5 flex-1 overflow-hidden rounded bg-[#e6e7ea] dark:bg-[#323238]">
                <span className="block h-full rounded" style={{ width: `${pct}%`, background: i === idx && remaining < 0 ? '#ef4444' : '#2563eb' }} />
              </span>
              <span className="w-14 shrink-0 text-right tabular-nums text-[#7b7f8a] dark:text-[#9a9aa0]">{s.mins} min</span>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]" role="status">
        {sections.length} sections, {fmtClock(totalSecs)} planned. The display turns amber in the last quarter of a section, red in the last 30 seconds, and dark red when you run over. Press Next section as you move on — the pace check carries your drift forward.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" disabled={finished} onClick={() => setRunning(!running)}>{running ? 'Pause timer' : elapsed > 0 ? 'Resume timer' : 'Start talk'}</button>
        <button type="button" className="btn-secondary min-h-[44px]" disabled={finished} onClick={next}>{idx >= sections.length - 1 ? 'Finish talk' : 'Next section'}</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={reset}>Reset</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { try { stageRef.current?.requestFullscreen(); } catch { /* fullscreen may be blocked */ } }}>Full screen</button>
      </div>
    </div>
  );
}

/* ---------------- Batch 104: DevyKit pack ----------------
   caesar-cipher, cubic-bezier, invisible-characters, remove-accents,
   word-frequency, screen-ppi. Dedupe by function: rot13 covers only
   shift 13 (caesar adds any shift + brute force); emoji-picker and
   grapheme counting do not find/remove hidden characters; no existing
   tool strips diacritics, counts word frequency, edits easing curves,
   or computes display PPI. */

function caesarShift(text: string, shift: number): string {
  const s = ((shift % 26) + 26) % 26;
  return text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + s) % 26) + base);
  });
}

function CaesarTool() {
  const [text, setText] = useState('Wkh txlfn eurzq ira mxpsv ryhu wkh odcb grj.');
  const [shift, setShift] = useState(3);
  const [mode, setMode] = useState<'decode' | 'encode'>('decode');
  const out = useMemo(() => caesarShift(text, mode === 'encode' ? shift : -shift), [text, shift, mode]);
  const candidates = useMemo(
    () => Array.from({ length: 25 }, (_, i) => ({ shift: i + 1, text: caesarShift(text, -(i + 1)) })),
    [text],
  );
  return (
    <div className="space-y-4">
      <Field label="Text to encode or decode">
        <textarea className="input-field font-mono text-xs" rows={4} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Shift amount: ${shift} (ROT13 is shift 13)`}>
          <input type="range" min={1} max={25} value={shift} aria-label="Shift amount" className="w-full min-h-[44px]" onChange={(e) => setShift(parseInt((e.target as HTMLInputElement).value, 10))} />
        </Field>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Direction</span>
          <div className="flex gap-2">
            <button type="button" aria-pressed={mode === 'decode'} className={`${mode === 'decode' ? 'btn-primary' : 'btn-secondary'} min-h-[44px] flex-1`} onClick={() => setMode('decode')}>Decode (shift back)</button>
            <button type="button" aria-pressed={mode === 'encode'} className={`${mode === 'encode' ? 'btn-primary' : 'btn-secondary'} min-h-[44px] flex-1`} onClick={() => setMode('encode')}>Encode (shift forward)</button>
          </div>
        </div>
      </div>
      <Output label={mode === 'decode' ? `Decoded with shift ${shift}` : `Encoded with shift ${shift}`} text={out} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={out} label="Copy result" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setText(out)}>Use result as input</button>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Unknown shift? Every decode candidate — tap one to select it</span>
        <div className="max-h-[360px] space-y-1 overflow-auto">
          {candidates.map((c) => (
            <button key={c.shift} type="button" onClick={() => { setShift(c.shift); setMode('decode'); }}
              className={`flex w-full items-baseline gap-3 rounded-lg border px-3 py-2 text-left font-mono text-xs ${c.shift === shift && mode === 'decode' ? 'border-blue-500 bg-blue-500/10' : 'border-[#e6e7ea] dark:border-[#323238]'}`}>
              <span className="w-14 shrink-0 font-bold">Shift {c.shift}</span>
              <span className="truncate">{c.text}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Only A–Z letters move; numbers, spaces and punctuation stay put, and letter case is preserved. A Caesar cipher is a puzzle, not security — anyone can try all 25 shifts, as shown above.</p>
    </div>
  );
}

const BEZIER_PRESETS: { name: string; v: [number, number, number, number] }[] = [
  { name: 'ease', v: [0.25, 0.1, 0.25, 1] },
  { name: 'linear', v: [0, 0, 1, 1] },
  { name: 'ease-in', v: [0.42, 0, 1, 1] },
  { name: 'ease-out', v: [0, 0, 0.58, 1] },
  { name: 'ease-in-out', v: [0.42, 0, 0.58, 1] },
  { name: 'Snappy', v: [0.2, 0.9, 0.25, 1.2] },
  { name: 'Back-out', v: [0.34, 1.56, 0.64, 1] },
  { name: 'Anticipate', v: [0.68, -0.55, 0.27, 1.55] },
];

function BezierTool() {
  const [pts, setPts] = useState<[number, number, number, number]>([0.25, 0.1, 0.25, 1]);
  const [duration, setDuration] = useState(700);
  const [runId, setRunId] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  const css = `cubic-bezier(${pts.map((n) => Math.round(n * 100) / 100).join(', ')})`;
  const setPt = (i: number, v: number) => setPts((p) => p.map((n, j) => (j === i ? v : n)) as [number, number, number, number]);
  const replay = () => { setAtEnd(false); setRunId((r) => r + 1); requestAnimationFrame(() => requestAnimationFrame(() => setAtEnd(true))); };
  const labels = ['x1 (time)', 'y1 (progress)', 'x2 (time)', 'y2 (progress)'];
  const W = 260; const H = 200; const pad = 24;
  const px = (x: number) => pad + x * (W - pad * 2);
  const py = (y: number) => H - pad - y * (H - pad * 2);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Easing presets">
        {BEZIER_PRESETS.map((p) => (
          <button key={p.name} type="button" className="btn-secondary min-h-[44px]" onClick={() => { setPts(p.v); replay(); }}>{p.name}</button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          {pts.map((v, i) => (
            <Field key={i} label={`${labels[i]}: ${Math.round(v * 100) / 100}`}>
              <input type="range" min={i % 2 === 0 ? 0 : -0.6} max={i % 2 === 0 ? 1 : 1.6} step={0.01} value={v} aria-label={labels[i]}
                className="w-full min-h-[44px]" onChange={(e) => setPt(i, parseFloat((e.target as HTMLInputElement).value))} />
            </Field>
          ))}
          <Field label={`Preview duration: ${duration} ms`}>
            <input type="range" min={200} max={2000} step={50} value={duration} aria-label="Preview duration in milliseconds" className="w-full min-h-[44px]" onChange={(e) => setDuration(parseInt((e.target as HTMLInputElement).value, 10))} />
          </Field>
        </div>
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] dark:border-[#323238] dark:bg-[#161618]" role="img" aria-label={`Easing curve ${css}`}>
            <line x1={px(0)} y1={py(0)} x2={px(1)} y2={py(1)} stroke="#9a9aa0" strokeDasharray="4 4" />
            <line x1={px(0)} y1={py(0)} x2={px(pts[0])} y2={py(pts[1])} stroke="#f59e0b" />
            <line x1={px(1)} y1={py(1)} x2={px(pts[2])} y2={py(pts[3])} stroke="#f59e0b" />
            <path d={`M ${px(0)} ${py(0)} C ${px(pts[0])} ${py(pts[1])}, ${px(pts[2])} ${py(pts[3])}, ${px(1)} ${py(1)}`} fill="none" stroke="#2563eb" strokeWidth="3" />
            <circle cx={px(pts[0])} cy={py(pts[1])} r="6" fill="#f59e0b" />
            <circle cx={px(pts[2])} cy={py(pts[3])} r="6" fill="#f59e0b" />
            <circle cx={px(0)} cy={py(0)} r="4" fill="#2563eb" />
            <circle cx={px(1)} cy={py(1)} r="4" fill="#2563eb" />
          </svg>
          <p className="mt-1.5 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Time runs left to right, progress bottom to top. y values outside 0–1 overshoot, which is how bounce and anticipate effects work; x values must stay within 0–1 in CSS.</p>
        </div>
      </div>
      <div className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]" aria-label="Motion preview">
        <div key={runId} className="h-10 w-10 rounded-lg bg-blue-600"
          style={{ transform: atEnd ? 'translateX(min(420px, 70vw))' : 'translateX(0)', transition: atEnd ? `transform ${duration}ms ${css}` : 'none' }} />
      </div>
      <Output label="CSS" text={`transition: all ${duration}ms ${css};\n/* or */\nanimation-timing-function: ${css};`} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={replay}>Replay preview</button>
        <CopyBtn text={css} label="Copy cubic-bezier()" />
        <CopyBtn text={`transition: all ${duration}ms ${css};`} label="Copy transition" />
      </div>
    </div>
  );
}

const INVISIBLE_NAMES: Record<number, string> = {
  0x00ad: 'Soft hyphen', 0x034f: 'Combining grapheme joiner', 0x061c: 'Arabic letter mark',
  0x115f: 'Hangul filler', 0x1160: 'Hangul filler', 0x17b4: 'Khmer inherent aq', 0x17b5: 'Khmer inherent aa',
  0x180e: 'Mongolian vowel separator', 0x200b: 'Zero-width space', 0x200c: 'Zero-width non-joiner',
  0x200d: 'Zero-width joiner', 0x200e: 'Left-to-right mark', 0x200f: 'Right-to-left mark',
  0x202a: 'Left-to-right embedding', 0x202b: 'Right-to-left embedding', 0x202c: 'Pop directional formatting',
  0x202d: 'Left-to-right override', 0x202e: 'Right-to-left override', 0x2060: 'Word joiner',
  0x2061: 'Function application', 0x2062: 'Invisible times', 0x2063: 'Invisible separator',
  0x2064: 'Invisible plus', 0x2066: 'Left-to-right isolate', 0x2067: 'Right-to-left isolate',
  0x2068: 'First strong isolate', 0x2069: 'Pop directional isolate', 0x206a: 'Inhibit symmetric swapping',
  0x206b: 'Activate symmetric swapping', 0x206c: 'Inhibit Arabic form shaping', 0x206d: 'Activate Arabic form shaping',
  0x206e: 'National digit shapes', 0x206f: 'Nominal digit shapes', 0x3000: 'Ideographic space',
  0x3164: 'Hangul filler', 0xfeff: 'Byte-order mark / zero-width no-break space', 0xffa0: 'Halfwidth Hangul filler',
  0x00a0: 'Non-breaking space', 0x1680: 'Ogham space mark', 0x2000: 'En quad', 0x2001: 'Em quad',
  0x2002: 'En space', 0x2003: 'Em space', 0x2004: 'Three-per-em space', 0x2005: 'Four-per-em space',
  0x2006: 'Six-per-em space', 0x2007: 'Figure space', 0x2008: 'Punctuation space', 0x2009: 'Thin space',
  0x200a: 'Hair space', 0x202f: 'Narrow no-break space', 0x205f: 'Medium mathematical space',
};

function InvisibleTool() {
  const [text, setText] = useState('Hello\u200b world\ufeff, this\u00ad text\u200d hides\u2060 characters.');
  const [keepNbsp, setKeepNbsp] = useState(true);
  const found = useMemo(() => {
    const counts = new Map<number, number>();
    for (const ch of text) {
      const cp = ch.codePointAt(0) || 0;
      if (INVISIBLE_NAMES[cp]) counts.set(cp, (counts.get(cp) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [text]);
  const total = found.reduce((a, [, n]) => a + n, 0);
  const cleaned = useMemo(() => [...text].filter((ch) => {
    const cp = ch.codePointAt(0) || 0;
    if (!INVISIBLE_NAMES[cp]) return true;
    if (keepNbsp && cp === 0x00a0) return true;
    return false;
  }).join(''), [text, keepNbsp]);
  return (
    <div className="space-y-4">
      <Field label="Paste text to inspect">
        <textarea className="input-field font-mono text-xs" rows={5} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <p className="text-sm" role="status">
        {total === 0
          ? 'No hidden characters found — this text is clean.'
          : `Found ${total} hidden character${total === 1 ? '' : 's'} of ${found.length} kind${found.length === 1 ? '' : 's'}:`}
      </p>
      {found.length > 0 && (
        <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="p-3">Code point</th><th className="p-3">Character</th><th className="p-3">Count</th></tr></thead>
            <tbody>
              {found.map(([cp, n]) => (
                <tr key={cp} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                  <td className="p-3 font-mono">U+{cp.toString(16).toUpperCase().padStart(4, '0')}</td>
                  <td className="p-3">{INVISIBLE_NAMES[cp]}</td>
                  <td className="p-3 tabular-nums">{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <label className="flex min-h-[44px] items-center gap-2 text-xs font-semibold">
        <input type="checkbox" checked={keepNbsp} onChange={(e) => setKeepNbsp((e.target as HTMLInputElement).checked)} />
        Keep non-breaking spaces (U+00A0) — they are often intentional in documents
      </label>
      <Output label="Cleaned text" text={cleaned} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={cleaned} label="Copy cleaned text" />
        <DlBtn text={cleaned} filename="cleaned.txt" label="Download cleaned.txt" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Hidden characters sneak in from web pages, PDFs and chat apps and can break search, sorting, passwords and code. Note: zero-width joiners are also part of some emoji sequences and Indic scripts — check the list before removing them from such text.</p>
    </div>
  );
}

const ACCENT_SPECIALS: Record<string, string> = {
  'æ': 'ae', 'Æ': 'AE', 'ø': 'o', 'Ø': 'O', 'ß': 'ss', 'ẞ': 'SS', 'đ': 'd', 'Đ': 'D',
  'ł': 'l', 'Ł': 'L', 'þ': 'th', 'Þ': 'Th', 'ð': 'd', 'Ð': 'D', 'œ': 'oe', 'Œ': 'OE',
  'ħ': 'h', 'Ħ': 'H', 'ı': 'i', 'ŋ': 'n', 'Ŋ': 'N', 'ŧ': 't', 'Ŧ': 'T', 'ƒ': 'f',
};

function stripAccents(text: string): string {
  return [...text].map((ch) => ACCENT_SPECIALS[ch] ?? ch).join('')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
}

function AccentsTool() {
  const [text, setText] = useState('Café naïve résumé — piñata, façade, Łódź, Straße, smörgåsbord, São Paulo.');
  const out = useMemo(() => stripAccents(text), [text]);
  const changed = useMemo(() => [...text].filter((ch, i) => stripAccents(ch) !== ch).length, [text]);
  return (
    <div className="space-y-4">
      <Field label="Text with accents">
        <textarea className="input-field text-xs" rows={5} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]" role="status">{changed} character{changed === 1 ? '' : 's'} simplified. Letters that do not decompose, like ß, æ, ø and ł, are mapped to their usual plain spellings (ss, ae, o, l).</p>
      <Output label="Without accents" text={out} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={out} label="Copy plain text" />
        <DlBtn text={out} filename="no-accents.txt" label="Download .txt" />
      </div>
    </div>
  );
}

const STOP_WORDS = new Set(('the of and a an in is it you that he was for on are as with his they i at be this have from or one had by word but not what all were we when your can said there use each which she do how their if will up other about out many then them these so some her would make like him into time has look two more write go see number no way could people my than first water been call who oil its now find long down day did get come made may part').split(' '));

function WordFreqTool() {
  const [text, setText] = useState('the quick brown fox jumps over the lazy dog. The dog was not amused, and the fox ran and ran.');
  const [dropStop, setDropStop] = useState(false);
  const [minLen, setMinLen] = useState(1);
  const { rows, total, unique } = useMemo(() => {
    const words = (text.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu) || [])
      .filter((w) => w.length >= minLen && (!dropStop || !STOP_WORDS.has(w)));
    const counts = new Map<string, number>();
    for (const w of words) counts.set(w, (counts.get(w) || 0) + 1);
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return { rows: sorted, total: words.length, unique: counts.size };
  }, [text, dropStop, minLen]);
  const csv = 'word,count,percent\n' + rows.map(([w, n]) => `${w},${n},${total ? ((n / total) * 100).toFixed(2) : '0.00'}`).join('\n');
  return (
    <div className="space-y-4">
      <Field label="Text to analyse">
        <textarea className="input-field text-xs" rows={6} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex min-h-[44px] items-center gap-2 text-xs font-semibold">
          <input type="checkbox" checked={dropStop} onChange={(e) => setDropStop((e.target as HTMLInputElement).checked)} />
          Hide common stop words (the, and, of…)
        </label>
        <Field label={`Minimum word length: ${minLen}`}>
          <input type="range" min={1} max={8} value={minLen} aria-label="Minimum word length" className="min-h-[44px]" onChange={(e) => setMinLen(parseInt((e.target as HTMLInputElement).value, 10))} />
        </Field>
      </div>
      <p className="text-sm" role="status">{total} words counted, {unique} unique{rows.length ? ` — most frequent: “${rows[0][0]}” (${rows[0][1]}×)` : ''}.</p>
      <div className="max-h-[420px] overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-[#f8f9fb] dark:bg-[#161618]"><tr><th className="p-3">#</th><th className="p-3">Word</th><th className="p-3">Count</th><th className="p-3">Share</th><th className="p-3">Bar</th></tr></thead>
          <tbody>
            {rows.slice(0, 200).map(([w, n], i) => (
              <tr key={w} className="border-t border-[#e6e7ea] dark:border-[#323238]">
                <td className="p-3 tabular-nums">{i + 1}</td>
                <td className="p-3 font-semibold">{w}</td>
                <td className="p-3 tabular-nums">{n}</td>
                <td className="p-3 tabular-nums">{total ? ((n / total) * 100).toFixed(1) : '0.0'}%</td>
                <td className="p-3"><span className="block h-2.5 rounded bg-blue-600" style={{ width: `${rows.length ? (n / rows[0][1]) * 100 : 0}%`, minWidth: 2 }} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 200 && <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Showing the top 200 of {rows.length} words; the CSV copy includes all of them.</p>}
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={csv} label="Copy CSV" />
        <DlBtn text={csv} filename="word-frequency.csv" label="Download CSV" type="text/csv" />
      </div>
    </div>
  );
}

function gcdNum(a: number, b: number): number { return b === 0 ? a : gcdNum(b, a % b); }

const PPI_PRESETS: { name: string; w: number; h: number; d: number }[] = [
  { name: '27" 4K monitor', w: 3840, h: 2160, d: 27 },
  { name: '24" 1080p monitor', w: 1920, h: 1080, d: 24 },
  { name: '15.6" laptop 1080p', w: 1920, h: 1080, d: 15.6 },
  { name: '14" laptop 2560×1600', w: 2560, h: 1600, d: 14 },
  { name: '6.7" phone 2400×1080', w: 1080, h: 2400, d: 6.7 },
  { name: '11" tablet 2388×1668', w: 2388, h: 1668, d: 11 },
  { name: '65" 4K TV', w: 3840, h: 2160, d: 65 },
];

function PpiTool() {
  const [w, setW] = useState(3840);
  const [h, setH] = useState(2160);
  const [d, setD] = useState(27);
  const diagPx = Math.sqrt(w * w + h * h);
  const ppi = d > 0 ? diagPx / d : 0;
  const widthIn = ppi > 0 ? w / ppi : 0;
  const heightIn = ppi > 0 ? h / ppi : 0;
  const g = gcdNum(Math.round(w), Math.round(h)) || 1;
  const verdict = ppi >= 300 ? 'Retina-class at normal viewing distance' : ppi >= 200 ? 'Very sharp for a desktop display' : ppi >= 140 ? 'Sharp — text looks clean' : ppi >= 100 ? 'Typical desktop density' : ppi >= 70 ? 'Coarse — pixels are visible up close' : 'Very coarse — best viewed from far away, like a TV';
  const num = (v: string, set: (n: number) => void) => { const n = parseFloat(v); set(Number.isFinite(n) ? n : 0); };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Display presets">
        {PPI_PRESETS.map((p) => (
          <button key={p.name} type="button" className="btn-secondary min-h-[44px]" onClick={() => { setW(p.w); setH(p.h); setD(p.d); }}>{p.name}</button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Width (pixels)"><input type="number" min={1} className="input-field min-h-[44px]" value={w} onChange={(e) => num((e.target as HTMLInputElement).value, setW)} /></Field>
        <Field label="Height (pixels)"><input type="number" min={1} className="input-field min-h-[44px]" value={h} onChange={(e) => num((e.target as HTMLInputElement).value, setH)} /></Field>
        <Field label="Diagonal size (inches)"><input type="number" min={0.1} step={0.1} className="input-field min-h-[44px]" value={d} onChange={(e) => num((e.target as HTMLInputElement).value, setD)} /></Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="status">
        {[
          ['Pixel density', `${ppi.toFixed(1)} PPI`],
          ['Dot pitch', ppi > 0 ? `${(25.4 / ppi).toFixed(3)} mm` : '—'],
          ['Physical size', `${widthIn.toFixed(2)} × ${heightIn.toFixed(2)} in`],
          ['Physical size (cm)', `${(widthIn * 2.54).toFixed(1)} × ${(heightIn * 2.54).toFixed(1)} cm`],
          ['Aspect ratio', `${Math.round(w) / g}:${Math.round(h) / g}`],
          ['Total pixels', `${((w * h) / 1e6).toFixed(2)} megapixels`],
          ['Diagonal pixels', `${Math.round(diagPx).toLocaleString('en-IN')} px`],
          ['Sharpness', verdict],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 dark:border-[#323238] dark:bg-[#161618]">
            <p className="text-xs font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">{k}</p>
            <p className="mt-1 text-base font-bold">{v}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">PPI = diagonal pixels ÷ diagonal inches. The advertised diagonal is the viewable panel size, so results match the spec sheet; bezels are not included. Higher PPI means sharper text at the same viewing distance — phones run 400+ PPI, TVs under 100.</p>
    </div>
  );
}


/* ---------------- Batch 105: DevyKit / OddSockIt pack ----------------
   prefix-suffix-lines, wrap-text, remove-emojis, sum-numbers,
   reverse-text, download-time. Dedupe by function: line-numbers only
   numbers lines (no arbitrary prefix/suffix); reverse-lines and
   upside-down-text do not wrap or strip emoji; extract-numbers lists
   numbers but does not total them; reverse-lines flips line order,
   not characters; no existing tool
   estimates transfer time from size + speed. */

function PrefixSuffixTool() {
  const [text, setText] = useState('apple\nbanana\ncherry\ndate');
  const [prefix, setPrefix] = useState('- ');
  const [suffix, setSuffix] = useState(',');
  const [skipBlank, setSkipBlank] = useState(true);
  const [trim, setTrim] = useState(true);
  const lines = text.split('\n');
  const out = lines.map((l) => {
    const v = trim ? l.trim() : l;
    if (skipBlank && v === '') return l;
    return prefix + v + suffix;
  }).join('\n');
  const changed = lines.filter((l) => !(skipBlank && (trim ? l.trim() : l) === '')).length;
  return (
    <div className="space-y-4">
      <Field label="Lines to wrap — one item per line">
        <textarea className="input-field font-mono text-xs" rows={7} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prefix (added before every line)"><input className="input-field min-h-[44px] font-mono" value={prefix} onChange={(e) => setPrefix((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Suffix (added after every line)"><input className="input-field min-h-[44px] font-mono" value={suffix} onChange={(e) => setSuffix((e.target as HTMLInputElement).value)} /></Field>
      </div>
      <div className="flex flex-wrap gap-4">
        <label className="flex min-h-[44px] items-center gap-2 text-xs font-semibold">
          <input type="checkbox" checked={skipBlank} onChange={(e) => setSkipBlank((e.target as HTMLInputElement).checked)} />
          Leave blank lines untouched
        </label>
        <label className="flex min-h-[44px] items-center gap-2 text-xs font-semibold">
          <input type="checkbox" checked={trim} onChange={(e) => setTrim((e.target as HTMLInputElement).checked)} />
          Trim spaces from each line first
        </label>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Presets">
        {[
          ['SQL list', "'", "',"], ['Markdown list', '- ', ''], ['Quotes', '"', '"'],
          ['HTML list', '<li>', '</li>'], ['Array items', '  "', '",'],
        ].map(([name, p, s]) => (
          <button key={name} type="button" className="btn-secondary min-h-[44px]" onClick={() => { setPrefix(p); setSuffix(s); }}>{name}</button>
        ))}
      </div>
      <p className="text-sm" role="status">{changed} of {lines.length} lines wrapped.</p>
      <Output label="Result" text={out} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={out} label="Copy result" />
        <DlBtn text={out} filename="wrapped-lines.txt" label="Download .txt" />
      </div>
    </div>
  );
}

function wrapParagraph(text: string, width: number, indent: string): string {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const room = width - indent.length;
    if (cur === '') cur = word;
    else if (cur.length + 1 + word.length <= room) cur += ' ' + word;
    else { lines.push(indent + cur); cur = word; }
    while (cur.length > room && room > 0) {
      lines.push(indent + cur.slice(0, room));
      cur = cur.slice(room);
    }
  }
  if (cur) lines.push(indent + cur);
  return lines.join('\n');
}

function WrapTextTool() {
  const [text, setText] = useState('The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.\n\nHow vexingly quick daft zebras jump! Bright vixens jump; dozy fowl quack.');
  const [width, setWidth] = useState(40);
  const [indent, setIndent] = useState('');
  const out = useMemo(
    () => text.split(/\n\s*\n/).map((p) => wrapParagraph(p.replace(/\n/g, ' '), Math.max(10, width), indent)).join('\n\n'),
    [text, width, indent],
  );
  const longest = out.split('\n').reduce((a, l) => Math.max(a, l.length), 0);
  return (
    <div className="space-y-4">
      <Field label="Text to wrap — blank lines separate paragraphs">
        <textarea className="input-field text-xs" rows={6} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Line width: ${width} characters`}>
          <input type="range" min={20} max={120} step={1} value={width} aria-label="Line width in characters" className="w-full min-h-[44px]" onChange={(e) => setWidth(parseInt((e.target as HTMLInputElement).value, 10))} />
        </Field>
        <Field label="Indent each line with (optional, e.g. two spaces or &gt; )">
          <input className="input-field min-h-[44px] font-mono" value={indent} onChange={(e) => setIndent((e.target as HTMLInputElement).value)} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Width presets">
        {[40, 72, 80, 100].map((w) => (
          <button key={w} type="button" className="btn-secondary min-h-[44px]" onClick={() => setWidth(w)}>{w} chars{w === 72 ? ' (email)' : w === 80 ? ' (terminal)' : ''}</button>
        ))}
      </div>
      <p className="text-sm" role="status">Wrapped to {out.split('\n').filter(Boolean).length} lines; longest line is {longest} characters.</p>
      <Output label="Wrapped text" text={out} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={out} label="Copy wrapped text" />
        <DlBtn text={out} filename="wrapped.txt" label="Download .txt" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Words are never split unless a single word is longer than the line width. Handy for plain-text email (72), terminal output (80), commit messages and README files.</p>
    </div>
  );
}

const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;

function RemoveEmojisTool() {
  const [text, setText] = useState('Launch day 🚀🎉 Our new release is live ✅ Thanks to everyone who helped 🙏 #buildinpublic');
  const [tidy, setTidy] = useState(true);
  const removed = (text.match(EMOJI_RE) || []).length;
  const out = useMemo(() => {
    let t = text.replace(EMOJI_RE, '');
    if (tidy) t = t.replace(/[ \t]{2,}/g, ' ').replace(/ +([,.!?;:])/g, '$1').split('\n').map((l) => l.trim()).join('\n');
    return t;
  }, [text, tidy]);
  return (
    <div className="space-y-4">
      <Field label="Text with emojis">
        <textarea className="input-field text-xs" rows={5} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <label className="flex min-h-[44px] items-center gap-2 text-xs font-semibold">
        <input type="checkbox" checked={tidy} onChange={(e) => setTidy((e.target as HTMLInputElement).checked)} />
        Tidy leftover double spaces and spaces before punctuation
      </label>
      <p className="text-sm" role="status">{removed === 0 ? 'No emojis found — this text is already plain.' : `Removed ${removed} emoji character${removed === 1 ? '' : 's'} (joined sequences like family or flag emojis count as several).`}</p>
      <Output label="Without emojis" text={out} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={out} label="Copy plain text" />
        <DlBtn text={out} filename="no-emojis.txt" label="Download .txt" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Covers pictographs, symbols, dingbats, skin-tone modifiers, flags and keycap sequences. Letters, numbers, punctuation and accented characters are left alone.</p>
    </div>
  );
}

function SumNumbersTool() {
  const [text, setText] = useState('Groceries 1,250.50\nBus fare 60\nCoffee 149\nRefund -200\nRent 15000\nUtilities 2,340.75');
  const nums = useMemo(() => {
    const found = text.match(/-?\d[\d,]*(?:\.\d+)?/g) || [];
    return found.map((s) => parseFloat(s.replace(/,/g, ''))).filter((n) => Number.isFinite(n));
  }, [text]);
  const sum = nums.reduce((a, n) => a + n, 0);
  const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const stats: [string, string][] = nums.length ? [
    ['Count', String(nums.length)],
    ['Sum', fmt(sum)],
    ['Average', fmt(sum / nums.length)],
    ['Smallest', fmt(Math.min(...nums))],
    ['Largest', fmt(Math.max(...nums))],
    ['Range', fmt(Math.max(...nums) - Math.min(...nums))],
  ] : [];
  return (
    <div className="space-y-4">
      <Field label="Paste anything with numbers — bills, logs, a column from a sheet">
        <textarea className="input-field font-mono text-xs" rows={8} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      {nums.length === 0
        ? <p className="text-sm" role="status">No numbers found in that text yet.</p>
        : (
          <>
            <p className="text-sm" role="status">{nums.length} numbers found — sum is <strong>{fmt(sum)}</strong>, average {fmt(sum / nums.length)}.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {stats.map(([k, v]) => (
                <div key={k} className="rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 dark:border-[#323238] dark:bg-[#161618]">
                  <p className="text-xs font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">{k}</p>
                  <p className="mt-1 text-base font-bold tabular-nums">{v}</p>
                </div>
              ))}
            </div>
            <Output label="Numbers found, in order" text={nums.map(fmt).join(' + ')} />
            <div className="flex flex-wrap gap-2">
              <CopyBtn text={String(Math.round(sum * 100) / 100)} label="Copy sum" />
              <CopyBtn text={nums.join('\n')} label="Copy numbers, one per line" />
            </div>
          </>
        )}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Thousands commas (1,250.50), decimals and negative numbers (refunds, -200) are understood. Words around the numbers are ignored, so a pasted bill or expense list works as-is.</p>
    </div>
  );
}

function graphemes(text: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (Seg) return [...new Seg(undefined, { granularity: 'grapheme' }).segment(text)].map((s) => s.segment);
  return [...text];
}

function ReverseTextTool() {
  const [text, setText] = useState('ZeroPDF tools run in your browser');
  const [mode, setMode] = useState<'chars' | 'words' | 'each-line'>('chars');
  const out = useMemo(() => {
    if (mode === 'words') return text.split('\n').map((l) => l.split(/\s+/).filter(Boolean).reverse().join(' ')).join('\n');
    if (mode === 'each-line') return text.split('\n').map((l) => graphemes(l).reverse().join('')).join('\n');
    return graphemes(text).reverse().join('');
  }, [text, mode]);
  const isPalindrome = useMemo(() => {
    const clean = text.toLowerCase().replace(/[^a-z0-9]/g, '');
    return clean.length > 2 && clean === [...clean].reverse().join('');
  }, [text]);
  return (
    <div className="space-y-4">
      <Field label="Text to reverse">
        <textarea className="input-field text-xs" rows={5} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Reverse mode">
        {([['chars', 'Reverse characters'], ['words', 'Reverse word order'], ['each-line', 'Reverse each line']] as const).map(([m, label]) => (
          <button key={m} type="button" aria-pressed={mode === m} className={`${mode === m ? 'btn-primary' : 'btn-secondary'} min-h-[44px]`} onClick={() => setMode(m)}>{label}</button>
        ))}
      </div>
      <p className="text-sm" role="status">
        {graphemes(text).length} characters{isPalindrome ? ' — and it is a palindrome: it reads the same backwards (ignoring case, spaces and punctuation).' : '.'}
      </p>
      <Output label="Reversed" text={out} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={out} label="Copy reversed text" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setText(out)}>Use result as input</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Reversal is grapheme-aware, so emoji with skin tones, flags and accented letters stay intact instead of breaking into pieces. Reversing twice gives the original back.</p>
    </div>
  );
}

function fmtDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  if (seconds < 1) return 'under a second';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) {
    const m = Math.floor(seconds / 60); const s = Math.round(seconds % 60);
    return s ? `${m} min ${s} sec` : `${m} minutes`;
  }
  if (seconds < 86400) {
    const h = Math.floor(seconds / 3600); const m = Math.round((seconds % 3600) / 60);
    return m ? `${h} hr ${m} min` : `${h} hours`;
  }
  const d = Math.floor(seconds / 86400); const h = Math.round((seconds % 86400) / 3600);
  return h ? `${d} days ${h} hr` : `${d} days`;
}

function DownloadTimeTool() {
  const [size, setSize] = useState(700);
  const [sizeUnit, setSizeUnit] = useState<'MB' | 'GB' | 'KB'>('MB');
  const [speed, setSpeed] = useState(50);
  const [speedUnit, setSpeedUnit] = useState<'Mbps' | 'MBps' | 'Kbps'>('Mbps');
  const sizeMB = sizeUnit === 'GB' ? size * 1000 : sizeUnit === 'KB' ? size / 1000 : size;
  const speedMbps = speedUnit === 'MBps' ? speed * 8 : speedUnit === 'Kbps' ? speed / 1000 : speed;
  const seconds = speedMbps > 0 ? (sizeMB * 8) / speedMbps : 0;
  const num = (v: string, set: (n: number) => void) => { const n = parseFloat(v); set(Number.isFinite(n) ? n : 0); };
  const presets: [string, number][] = [
    ['4G / LTE (~20 Mbps)', 20], ['5G (~150 Mbps)', 150], ['Home broadband 100 Mbps', 100],
    ['Gigabit fibre (1000 Mbps)', 1000], ['Slow DSL (10 Mbps)', 10], ['2G / EDGE (0.2 Mbps)', 0.2],
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="File size">
          <span className="flex gap-2">
            <input type="number" min={0} step="any" className="input-field min-h-[44px] flex-1" value={size} aria-label="File size" onChange={(e) => num((e.target as HTMLInputElement).value, setSize)} />
            <select className="input-field min-h-[44px]" value={sizeUnit} aria-label="File size unit" onChange={(e) => setSizeUnit((e.target as HTMLSelectElement).value as 'MB' | 'GB' | 'KB')}>
              <option>KB</option><option>MB</option><option>GB</option>
            </select>
          </span>
        </Field>
        <Field label="Connection speed">
          <span className="flex gap-2">
            <input type="number" min={0} step="any" className="input-field min-h-[44px] flex-1" value={speed} aria-label="Connection speed" onChange={(e) => num((e.target as HTMLInputElement).value, setSpeed)} />
            <select className="input-field min-h-[44px]" value={speedUnit} aria-label="Speed unit" onChange={(e) => setSpeedUnit((e.target as HTMLSelectElement).value as 'Mbps' | 'MBps' | 'Kbps')}>
              <option>Mbps</option><option>MBps</option><option>Kbps</option>
            </select>
          </span>
        </Field>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Speed presets">
        {presets.map(([name, mbps]) => (
          <button key={name} type="button" className="btn-secondary min-h-[44px]" onClick={() => { setSpeed(mbps); setSpeedUnit('Mbps'); }}>{name}</button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3" role="status">
        {[
          ['Estimated time', fmtDuration(seconds)],
          ['At 80% real-world speed', fmtDuration(seconds / 0.8)],
          ['Data rate', speedMbps > 0 ? `${(speedMbps / 8).toFixed(2)} MB/s` : '—'],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 dark:border-[#323238] dark:bg-[#161618]">
            <p className="text-xs font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">{k}</p>
            <p className="mt-1 text-base font-bold">{v}</p>
          </div>
        ))}
      </div>
      <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-left text-xs">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="p-3">Speed</th><th className="p-3">Time for this file</th></tr></thead>
          <tbody>
            {[1, 5, 10, 25, 50, 100, 300, 1000].map((mbps) => (
              <tr key={mbps} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className="p-3 tabular-nums">{mbps} Mbps</td>
                <td className="p-3 tabular-nums">{fmtDuration(mbps > 0 ? (sizeMB * 8) / mbps : 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Internet speeds are sold in megabits (Mbps), file sizes in megabytes (MB) — 1 byte is 8 bits, so a 700 MB file on a 50 Mbps line takes about 112 seconds, not 14. Real downloads usually run at 70–90% of the advertised speed.</p>
    </div>
  );
}

/* ---------------- Batch 106: school4geeks / utils.sbs pack ---------------- */

function FibonacciTool() {
  const [count, setCount] = useState(15);
  const terms = useMemo(() => {
    const n = Math.max(1, Math.min(200, Math.floor(count) || 1));
    const out: bigint[] = [];
    let a = 0n; let b = 1n;
    for (let i = 0; i < n; i++) { out.push(a); const t = a + b; a = b; b = t; }
    return out;
  }, [count]);
  const sum = terms.reduce((x, y) => x + y, 0n);
  const last = terms[terms.length - 1];
  const prev = terms.length > 1 ? terms[terms.length - 2] : 0n;
  const ratio = prev > 0n ? Number(last) / Number(prev) : 0;
  const text = terms.map((t, i) => `F(${i}) = ${t.toString()}`).join('\n');
  return (
    <div className="space-y-4">
      <Field label={`How many terms: ${terms.length} (exact BigInt arithmetic, up to 200)`}>
        <input type="range" min={1} max={200} step={1} value={count} aria-label="Number of Fibonacci terms" className="w-full min-h-[44px]" onChange={(e) => setCount(parseInt((e.target as HTMLInputElement).value, 10))} />
      </Field>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Term presets">
        {[10, 15, 20, 50, 100].map((n) => (
          <button key={n} type="button" className="btn-secondary min-h-[44px]" onClick={() => setCount(n)}>{n} terms</button>
        ))}
      </div>
      <p className="text-sm" role="status">{terms.length} terms — last term F({terms.length - 1}) = <strong>{last.toString()}</strong>, sum of all terms = {sum.toString()}{ratio ? `, last ratio ${ratio.toFixed(6)} (golden ratio φ ≈ 1.618034)` : ''}.</p>
      <Output label="Sequence (F(0) = 0, F(1) = 1, each term is the sum of the two before it)" text={terms.map((t) => t.toString()).join(', ')} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={terms.map((t) => t.toString()).join(', ')} label="Copy sequence" />
        <DlBtn text={text} filename="fibonacci.txt" label="Download .txt (one term per line)" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Terms are computed with exact big-integer arithmetic, so F(100) = 354224848179261915075 is shown digit-perfect — no floating-point rounding. The ratio of consecutive terms converges to the golden ratio.</p>
    </div>
  );
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32Bytes(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function Crc32Tool() {
  const [text, setText] = useState('123456789');
  const [expected, setExpected] = useState('');
  const bytes = useMemo(() => new TextEncoder().encode(text), [text]);
  const crc = useMemo(() => crc32Bytes(bytes), [bytes]);
  const hex = crc.toString(16).toUpperCase().padStart(8, '0');
  const expClean = expected.trim().replace(/^0x/i, '').toUpperCase();
  return (
    <div className="space-y-4">
      <Field label="Text to checksum (UTF-8 bytes)">
        <textarea className="input-field font-mono text-xs" rows={5} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3" role="status">
        {[['CRC32 (hex)', hex], ['CRC32 (decimal)', String(crc)], ['Bytes', String(bytes.length)]].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 dark:border-[#323238] dark:bg-[#161618]">
            <p className="text-xs font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">{k}</p>
            <p className="mt-1 break-all font-mono text-base font-bold">{v}</p>
          </div>
        ))}
      </div>
      <Field label="Verify against an expected CRC32 (optional, hex)">
        <input className="input-field min-h-[44px] font-mono" value={expected} placeholder="e.g. CBF43926" onChange={(e) => setExpected((e.target as HTMLInputElement).value)} />
      </Field>
      {expClean && (
        <p className="text-sm" role="status">{expClean === hex ? `Match — the text checksums to ${hex}, exactly as expected.` : `No match — expected ${expClean}, computed ${hex}. The text differs from the original.`}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={hex} label="Copy hex CRC32" />
        <CopyBtn text={String(crc)} label="Copy decimal" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Standard IEEE CRC-32 (the ZIP/PNG polynomial 0xEDB88320). The classic check value: the text 123456789 always gives CBF43926. CRC32 catches accidental corruption — it is not a security hash; use SHA-256 for that.</p>
    </div>
  );
}

function DayOfYearTool() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const info = useMemo(() => {
    const m = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    const y = parseInt(m[1], 10); const mo = parseInt(m[2], 10); const d = parseInt(m[3], 10);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const yearDays = leap ? 366 : 365;
    const ordinal = Math.round((dt.getTime() - Date.UTC(y, 0, 1)) / 86400000) + 1;
    // ISO week: Thursday of this week decides the week-year.
    const thursday = new Date(dt.getTime());
    thursday.setUTCDate(dt.getUTCDate() + (4 - (dt.getUTCDay() || 7)));
    const isoYear = thursday.getUTCFullYear();
    const isoWeek = Math.ceil((((thursday.getTime() - Date.UTC(isoYear, 0, 1)) / 86400000) + 1) / 7);
    const weekday = dt.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
    const pretty = dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    return { y, leap, yearDays, ordinal, remaining: yearDays - ordinal, isoWeek, isoYear, weekday, pretty, pct: (ordinal / yearDays) * 100 };
  }, [date]);
  return (
    <div className="space-y-4">
      <Field label="Pick a date">
        <input type="date" className="input-field min-h-[44px]" value={date} onChange={(e) => setDate((e.target as HTMLInputElement).value)} />
      </Field>
      {info ? (
        <>
          <p className="text-sm" role="status">{info.pretty} is a {info.weekday} — <strong>day {info.ordinal} of {info.yearDays}</strong> in {info.y}{info.leap ? ' (a leap year)' : ''}, with {info.remaining} days left after it.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ['Day of year', `${info.ordinal} / ${info.yearDays}`],
              ['Days remaining', String(info.remaining)],
              ['ISO week', `Week ${info.isoWeek} of ${info.isoYear}`],
              ['Weekday', info.weekday],
              ['Year elapsed', `${info.pct.toFixed(1)}%`],
              ['Leap year', info.leap ? 'Yes — 366 days' : 'No — 365 days'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 dark:border-[#323238] dark:bg-[#161618]">
                <p className="text-xs font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">{k}</p>
                <p className="mt-1 text-base font-bold">{v}</p>
              </div>
            ))}
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-[#e6e7ea] dark:bg-[#323238]" role="img" aria-label={`${info.pct.toFixed(1)} percent of the year elapsed`}>
            <div className="h-full bg-[#3a95f5]" style={{ width: `${info.pct}%` }} />
          </div>
        </>
      ) : <p className="text-sm" role="status">Pick a valid date to see its day number.</p>}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Ordinal dates like 2026-347 are used in manufacturing, logistics and some file-naming schemes. ISO weeks start on Monday; week 1 is the week with the year's first Thursday.</p>
    </div>
  );
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function TeamGeneratorTool() {
  const [names, setNames] = useState(['Aarav', 'Priya', 'Rohan', 'Sneha', 'Karan', 'Ananya', 'Vikram', 'Meera', 'Arjun', 'Isha', 'Dev', 'Kavya'].join('\n'));
  const [teamCount, setTeamCount] = useState(3);
  const [seed, setSeed] = useState(42);
  const teams = useMemo(() => {
    const people = names.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
    const n = Math.max(1, Math.min(20, Math.floor(teamCount) || 1));
    const rand = mulberry32(seed);
    const shuffled = [...people];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const out: string[][] = Array.from({ length: n }, () => []);
    shuffled.forEach((p, i) => out[i % n].push(p));
    return out;
  }, [names, teamCount, seed]);
  const total = teams.reduce((a, t) => a + t.length, 0);
  const text = teams.map((t, i) => `Team ${i + 1} (${t.length}): ${t.join(', ')}`).join('\n');
  const num = (v: string, set: (n: number) => void) => { const x = parseInt(v, 10); set(Number.isFinite(x) ? x : 0); };
  return (
    <div className="space-y-4">
      <Field label="People — one name per line (or comma-separated)">
        <textarea className="input-field text-xs" rows={8} value={names} onChange={(e) => setNames((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Number of teams">
          <input type="number" min={1} max={20} className="input-field min-h-[44px]" value={teamCount} onChange={(e) => num((e.target as HTMLInputElement).value, setTeamCount)} />
        </Field>
        <Field label="Shuffle seed (same seed = same teams, so a draw can be re-checked)">
          <input type="number" className="input-field min-h-[44px]" value={seed} onChange={(e) => num((e.target as HTMLInputElement).value, setSeed)} />
        </Field>
      </div>
      <button type="button" className="btn-primary min-h-[44px]" onClick={() => setSeed((s) => s + 1)}>Shuffle again</button>
      <p className="text-sm" role="status">{total} people split into {teams.length} teams of {teams.map((t) => t.length).join(', ')} — sizes differ by at most one.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {teams.map((t, i) => (
          <div key={i} className="rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 dark:border-[#323238] dark:bg-[#161618]">
            <p className="text-xs font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">Team {i + 1} · {t.length} {t.length === 1 ? 'person' : 'people'}</p>
            <ul className="mt-2 space-y-1 text-sm">{t.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={text} label="Copy teams" />
        <DlBtn text={text} filename="teams.txt" label="Download .txt" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Names are shuffled, then dealt round-robin (1st to Team 1, 2nd to Team 2…) so team sizes stay balanced. The seed makes a draw reproducible — share the seed and anyone can verify the same split.</p>
    </div>
  );
}

function LumpsumTool() {
  const [principal, setPrincipal] = useState(100000);
  const [rate, setRate] = useState(12);
  const [years, setYears] = useState(10);
  const fv = principal * Math.pow(1 + rate / 100, years);
  const gain = fv - principal;
  const multiple = principal > 0 ? fv / principal : 0;
  const doubling = rate > 0 ? Math.LN2 / Math.log(1 + rate / 100) : 0;
  const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
  const num = (v: string, set: (n: number) => void) => { const x = parseFloat(v); set(Number.isFinite(x) ? x : 0); };
  const rows = useMemo(() => {
    const out: { year: number; value: number; gain: number }[] = [];
    const whole = Math.max(0, Math.min(50, Math.floor(years)));
    for (let y = 1; y <= whole; y++) {
      const value = principal * Math.pow(1 + rate / 100, y);
      out.push({ year: y, value, gain: value - principal });
    }
    return out;
  }, [principal, rate, years]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="One-time investment (₹)">
          <input type="number" min={0} step="any" className="input-field min-h-[44px]" value={principal} onChange={(e) => num((e.target as HTMLInputElement).value, setPrincipal)} />
        </Field>
        <Field label="Expected return (% per year)">
          <input type="number" min={0} step="any" className="input-field min-h-[44px]" value={rate} onChange={(e) => num((e.target as HTMLInputElement).value, setRate)} />
        </Field>
        <Field label="Years invested">
          <input type="number" min={0} max={50} step="any" className="input-field min-h-[44px]" value={years} onChange={(e) => num((e.target as HTMLInputElement).value, setYears)} />
        </Field>
      </div>
      <p className="text-sm" role="status">{inr(principal)} at {rate}% a year for {years} years grows to <strong>{inr(fv)}</strong> — a gain of {inr(gain)} ({multiple.toFixed(2)}× your money).</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {[['Maturity value', inr(fv)], ['Total gain', inr(gain)], ['Doubling time', doubling ? `${doubling.toFixed(1)} years` : '—']].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 dark:border-[#323238] dark:bg-[#161618]">
            <p className="text-xs font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">{k}</p>
            <p className="mt-1 text-base font-bold tabular-nums">{v}</p>
          </div>
        ))}
      </div>
      {rows.length > 0 && (
        <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="p-3">Year</th><th className="p-3">Value</th><th className="p-3">Gain so far</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.year} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                  <td className="p-3 tabular-nums">{r.year}</td>
                  <td className="p-3 tabular-nums">{inr(r.value)}</td>
                  <td className="p-3 tabular-nums">{inr(r.gain)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Formula: maturity = principal × (1 + rate)<sup>years</sup>, compounded yearly. This is an illustration at a steady assumed return — market returns vary year to year, and inflation, taxes and fees are not deducted.</p>
    </div>
  );
}

function MarksPercentageTool() {
  const [text, setText] = useState(['Maths 92/100', 'Physics 88/100', 'Chemistry 95/100', 'English 84/100', 'Computer Science 90/100'].join('\n'));
  const subjects = useMemo(() => {
    const out: { name: string; got: number; max: number; pct: number }[] = [];
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      const m = line.match(/^(.*?)[\s:,-]*(-?\d+(?:\.\d+)?)\s*(?:\/|out of)\s*(\d+(?:\.\d+)?)$/i)
        || line.match(/^(.*?)[\s:,-]*(-?\d+(?:\.\d+)?)$/);
      if (!m) continue;
      const got = parseFloat(m[2]);
      const max = m[3] ? parseFloat(m[3]) : 100;
      if (!Number.isFinite(got) || !Number.isFinite(max) || max <= 0) continue;
      out.push({ name: (m[1] || '').trim() || `Subject ${out.length + 1}`, got, max, pct: (got / max) * 100 });
    }
    return out;
  }, [text]);
  const totalGot = subjects.reduce((a, s) => a + s.got, 0);
  const totalMax = subjects.reduce((a, s) => a + s.max, 0);
  const pct = totalMax > 0 ? (totalGot / totalMax) * 100 : 0;
  const grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : pct >= 50 ? 'D' : pct >= 33 ? 'E' : 'F';
  const division = pct >= 60 ? 'First division' : pct >= 45 ? 'Second division' : pct >= 33 ? 'Third division' : 'Below pass mark';
  const best = subjects.length ? subjects.reduce((a, s) => (s.pct > a.pct ? s : a)) : null;
  const worst = subjects.length ? subjects.reduce((a, s) => (s.pct < a.pct ? s : a)) : null;
  return (
    <div className="space-y-4">
      <Field label="Marks — one subject per line, like “Maths 92/100” (maximum defaults to 100)">
        <textarea className="input-field text-xs" rows={7} value={text} onChange={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      {subjects.length === 0
        ? <p className="text-sm" role="status">Add at least one subject line with marks to see the percentage.</p>
        : (
          <>
            <p className="text-sm" role="status">Total <strong>{totalGot} / {totalMax}</strong> — <strong>{pct.toFixed(2)}%</strong>, grade {grade}, {division.toLowerCase()}.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['Percentage', `${pct.toFixed(2)}%`],
                ['Grade / division', `${grade} · ${division}`],
                ['Best / weakest', best && worst ? `${best.name} ${best.pct.toFixed(0)}% / ${worst.name} ${worst.pct.toFixed(0)}%` : '—'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 dark:border-[#323238] dark:bg-[#161618]">
                  <p className="text-xs font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">{k}</p>
                  <p className="mt-1 text-base font-bold">{v}</p>
                </div>
              ))}
            </div>
            <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
              <table className="w-full text-left text-xs">
                <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="p-3">Subject</th><th className="p-3">Marks</th><th className="p-3">Percentage</th></tr></thead>
                <tbody>
                  {subjects.map((s, i) => (
                    <tr key={i} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                      <td className="p-3">{s.name}</td>
                      <td className="p-3 tabular-nums">{s.got} / {s.max}</td>
                      <td className="p-3 tabular-nums">{s.pct.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Percentage = total marks obtained ÷ total maximum × 100, so subjects with different maximums (a 50-mark practical, a 100-mark theory paper) are weighted correctly. Divisions: First ≥ 60%, Second ≥ 45%, Third ≥ 33%.</p>
    </div>
  );
}

/* ---------------- Batch 107: brokefounder pack ---------------- */

function StatCards({ items }: { items: [string, string][] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map(([k, v]) => (
        <div key={k} className="rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 dark:border-[#323238] dark:bg-[#161618]">
          <p className="text-xs font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">{k}</p>
          <p className="mt-1 break-words text-base font-bold tabular-nums">{v}</p>
        </div>
      ))}
    </div>
  );
}

const money = (n: number) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const parseNum = (v: string, set: (n: number) => void) => { const x = parseFloat(v); set(Number.isFinite(x) ? x : 0); };

function AbSampleSizeTool() {
  const [baseline, setBaseline] = useState(10);
  const [lift, setLift] = useState(20);
  const [confidence, setConfidence] = useState(95);
  const [power, setPower] = useState(80);
  const [variants, setVariants] = useState(2);
  const [perDay, setPerDay] = useState(1000);
  const result = useMemo(() => {
    const p1 = baseline / 100;
    const p2 = p1 * (1 + lift / 100);
    if (p1 <= 0 || p1 >= 1 || p2 <= 0 || p2 >= 1 || p1 === p2) return null;
    const zAlpha: Record<number, number> = { 90: 1.645, 95: 1.96, 99: 2.576 };
    const zBeta: Record<number, number> = { 80: 0.842, 90: 1.282, 95: 1.645 };
    const pbar = (p1 + p2) / 2;
    const n = Math.pow(
      zAlpha[confidence] * Math.sqrt(2 * pbar * (1 - pbar))
      + zBeta[power] * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)),
      2,
    ) / Math.pow(p2 - p1, 2);
    const perVariant = Math.ceil(n);
    const total = perVariant * Math.max(2, Math.floor(variants) || 2);
    return { p1, p2, perVariant, total, days: perDay > 0 ? total / perDay : 0 };
  }, [baseline, lift, confidence, power, variants, perDay]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Current conversion rate (%)"><input type="number" min={0} max={99} step="any" className="input-field min-h-[44px]" value={baseline} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setBaseline)} /></Field>
        <Field label="Smallest lift worth detecting (% relative)"><input type="number" step="any" className="input-field min-h-[44px]" value={lift} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setLift)} /></Field>
        <Field label="Visitors per day (all variants)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={perDay} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPerDay)} /></Field>
        <Field label="Confidence level">
          <select className="input-field min-h-[44px]" value={confidence} onChange={(e) => setConfidence(parseInt((e.target as HTMLSelectElement).value, 10))}>
            <option value={90}>90%</option><option value={95}>95%</option><option value={99}>99%</option>
          </select>
        </Field>
        <Field label="Statistical power">
          <select className="input-field min-h-[44px]" value={power} onChange={(e) => setPower(parseInt((e.target as HTMLSelectElement).value, 10))}>
            <option value={80}>80%</option><option value={90}>90%</option><option value={95}>95%</option>
          </select>
        </Field>
        <Field label="Number of variants (including control)"><input type="number" min={2} max={10} className="input-field min-h-[44px]" value={variants} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setVariants)} /></Field>
      </div>
      {result ? (
        <>
          <p className="text-sm" role="status">To detect a move from {(result.p1 * 100).toFixed(2)}% to {(result.p2 * 100).toFixed(2)}% you need <strong>{result.perVariant.toLocaleString('en-US')} visitors per variant</strong> — {result.total.toLocaleString('en-US')} in total{result.days ? `, about ${result.days.toFixed(1)} days at ${perDay.toLocaleString('en-US')} visitors a day` : ''}.</p>
          <StatCards items={[
            ['Visitors per variant', result.perVariant.toLocaleString('en-US')],
            ['Total visitors', result.total.toLocaleString('en-US')],
            ['Estimated duration', result.days ? `${result.days.toFixed(1)} days` : '—'],
            ['Expected control conversions', Math.round(result.perVariant * result.p1).toLocaleString('en-US')],
            ['Expected variant conversions', Math.round(result.perVariant * result.p2).toLocaleString('en-US')],
            ['Target conversion rate', `${(result.p2 * 100).toFixed(2)}%`],
          ]} />
          <CopyBtn text={`A/B test: ${result.perVariant} visitors per variant, ${result.total} total, about ${result.days.toFixed(1)} days at ${perDay} visitors/day (${baseline}% baseline, ${lift}% relative lift, ${confidence}% confidence, ${power}% power).`} label="Copy plan" />
        </>
      ) : <p className="text-sm" role="status">Enter a baseline between 0% and 100% and a non-zero lift that keeps the target rate under 100%.</p>}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Two-proportion sample-size formula (normal approximation). Smaller lifts need far more traffic: halving the lift you want to detect roughly quadruples the sample. Run whole weeks where you can, so weekday and weekend traffic are both represented, and do not stop early just because a result looks significant.</p>
    </div>
  );
}

function normalCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327 * Math.exp(-x * x / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x > 0 ? 1 - p : p;
}

function AbSignificanceTool() {
  const [aVisitors, setAVisitors] = useState(1000);
  const [aConv, setAConv] = useState(100);
  const [bVisitors, setBVisitors] = useState(1000);
  const [bConv, setBConv] = useState(130);
  const [confidence, setConfidence] = useState(95);
  const result = useMemo(() => {
    if (aVisitors <= 0 || bVisitors <= 0 || aConv < 0 || bConv < 0 || aConv > aVisitors || bConv > bVisitors) return null;
    const pa = aConv / aVisitors;
    const pb = bConv / bVisitors;
    const pooled = (aConv + bConv) / (aVisitors + bVisitors);
    const sePooled = Math.sqrt(pooled * (1 - pooled) * (1 / aVisitors + 1 / bVisitors));
    const z = sePooled > 0 ? (pb - pa) / sePooled : 0;
    const pValue = 2 * (1 - normalCdf(Math.abs(z)));
    const seDiff = Math.sqrt(pa * (1 - pa) / aVisitors + pb * (1 - pb) / bVisitors);
    const zCrit: Record<number, number> = { 90: 1.645, 95: 1.96, 99: 2.576 };
    const margin = zCrit[confidence] * seDiff;
    return {
      pa, pb, z, pValue,
      lift: pa > 0 ? ((pb - pa) / pa) * 100 : 0,
      diffPp: (pb - pa) * 100,
      ciLow: (pb - pa - margin) * 100,
      ciHigh: (pb - pa + margin) * 100,
      significant: pValue < 1 - confidence / 100,
    };
  }, [aVisitors, aConv, bVisitors, bConv, confidence]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Visitors to A (control)"><input type="number" min={0} className="input-field min-h-[44px]" value={aVisitors} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setAVisitors)} /></Field>
        <Field label="Conversions in A"><input type="number" min={0} className="input-field min-h-[44px]" value={aConv} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setAConv)} /></Field>
        <Field label="Visitors to B (variant)"><input type="number" min={0} className="input-field min-h-[44px]" value={bVisitors} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setBVisitors)} /></Field>
        <Field label="Conversions in B"><input type="number" min={0} className="input-field min-h-[44px]" value={bConv} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setBConv)} /></Field>
        <Field label="Confidence level">
          <select className="input-field min-h-[44px]" value={confidence} onChange={(e) => setConfidence(parseInt((e.target as HTMLSelectElement).value, 10))}>
            <option value={90}>90%</option><option value={95}>95%</option><option value={99}>99%</option>
          </select>
        </Field>
      </div>
      {result ? (
        <>
          <p className="text-sm" role="status">{result.pb === result.pa ? 'A and B are tied' : result.pb > result.pa ? 'B wins' : 'A wins'} — {(result.pa * 100).toFixed(2)}% vs {(result.pb * 100).toFixed(2)}%, a {result.lift >= 0 ? '+' : ''}{result.lift.toFixed(1)}% relative lift. <strong>{result.significant ? `Significant at ${confidence}% confidence` : `Not significant at ${confidence}% confidence`}</strong> (p = {result.pValue.toFixed(4)}).</p>
          <StatCards items={[
            ['A conversion rate', `${(result.pa * 100).toFixed(2)}%`],
            ['B conversion rate', `${(result.pb * 100).toFixed(2)}%`],
            ['Relative lift', `${result.lift >= 0 ? '+' : ''}${result.lift.toFixed(1)}%`],
            ['Difference', `${result.diffPp >= 0 ? '+' : ''}${result.diffPp.toFixed(2)} points`],
            [`${confidence}% confidence interval`, `${result.ciLow.toFixed(2)} to ${result.ciHigh.toFixed(2)} points`],
            ['p-value (two-tailed)', result.pValue.toFixed(4)],
          ]} />
          <CopyBtn text={`A/B result: A ${(result.pa * 100).toFixed(2)}% (${aConv}/${aVisitors}) vs B ${(result.pb * 100).toFixed(2)}% (${bConv}/${bVisitors}), lift ${result.lift.toFixed(1)}%, p=${result.pValue.toFixed(4)}, ${result.significant ? 'significant' : 'not significant'} at ${confidence}%.`} label="Copy result" />
        </>
      ) : <p className="text-sm" role="status">Conversions cannot exceed visitors, and both variants need at least one visitor.</p>}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Two-proportion z-test with a pooled standard error; the confidence interval uses the unpooled error. A p-value under {(1 - confidence / 100).toFixed(2)} means a gap this large would be unlikely if A and B were truly equal — it does not prove the lift will hold at exactly this size, so read the interval too.</p>
    </div>
  );
}

function BurnRateTool() {
  const [expenses, setExpenses] = useState(80000);
  const [revenue, setRevenue] = useState(30000);
  const [cash, setCash] = useState(600000);
  const gross = expenses;
  const net = expenses - revenue;
  const runway = net > 0 ? cash / net : 0;
  const coverage = expenses > 0 ? (revenue / expenses) * 100 : 0;
  const zeroDate = useMemo(() => {
    if (net <= 0 || cash <= 0) return '';
    const d = new Date();
    d.setDate(d.getDate() + Math.round(runway * 30.44));
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }, [net, cash, runway]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Monthly expenses ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={expenses} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setExpenses)} /></Field>
        <Field label="Monthly revenue ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={revenue} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setRevenue)} /></Field>
        <Field label="Cash in the bank today ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={cash} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setCash)} /></Field>
      </div>
      <p className="text-sm" role="status">{net > 0
        ? <>Net burn is <strong>{money(net)} a month</strong> — {money(cash)} of cash lasts <strong>{runway.toFixed(1)} months</strong>{zeroDate ? `, running out around ${zeroDate}` : ''} if nothing changes.</>
        : <>Revenue covers expenses with {money(-net)} a month to spare — at this rate the cash balance grows instead of burning.</>}</p>
      <StatCards items={[
        ['Gross burn (expenses)', `${money(gross)} / month`],
        ['Net burn (expenses − revenue)', net > 0 ? `${money(net)} / month` : `${money(-net)} surplus / month`],
        ['Runway', net > 0 ? `${runway.toFixed(1)} months` : 'Cash-positive'],
        ['Revenue covers', `${coverage.toFixed(1)}% of expenses`],
        ['Annual net burn', net > 0 ? money(net * 12) : `${money(-net * 12)} surplus`],
        ['Cash-out date at this rate', net > 0 ? zeroDate || '—' : '—'],
      ]} />
      <CopyBtn text={`Burn rate: gross ${money(gross)}/month, net ${money(net)}/month, cash ${money(cash)}, runway ${net > 0 ? runway.toFixed(1) + ' months' : 'cash-positive'}.`} label="Copy summary" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Gross burn is everything going out; net burn is what the bank balance actually falls by after revenue. Runway = cash ÷ net burn. It assumes both lines stay flat — hiring plans, revenue growth or a tax bill move the date, so re-run it whenever either line changes.</p>
    </div>
  );
}

function NpvIrrTool() {
  const [initial, setInitial] = useState(100000);
  const [discount, setDiscount] = useState(10);
  const [flowsText, setFlowsText] = useState(['30000', '35000', '40000', '45000', '50000'].join('\n'));
  const result = useMemo(() => {
    const flows = flowsText.split(/[\n,]+/).map((s) => parseFloat(s.trim())).filter((n) => Number.isFinite(n));
    const r = discount / 100;
    const npvAt = (rate: number) => -initial + flows.reduce((sum, cf, i) => sum + cf / Math.pow(1 + rate, i + 1), 0);
    const npv = npvAt(r);
    let irr: number | null = null;
    if (flows.length && npvAt(-0.9) > 0 && npvAt(10) < 0) {
      let lo = -0.9; let hi = 10;
      for (let i = 0; i < 200; i++) {
        const mid = (lo + hi) / 2;
        if (npvAt(mid) > 0) lo = mid; else hi = mid;
      }
      irr = (lo + hi) / 2;
    }
    const payback = (discounted: boolean) => {
      let cum = -initial;
      for (let i = 0; i < flows.length; i++) {
        const cf = discounted ? flows[i] / Math.pow(1 + r, i + 1) : flows[i];
        if (cum + cf >= 0 && cf > 0) return i + (-cum / cf);
        cum += cf;
      }
      return null;
    };
    return {
      flows, npv, irr,
      totalIn: flows.reduce((a, b) => a + b, 0),
      pi: initial > 0 ? (npv + initial) / initial : 0,
      paybackYears: payback(false),
      discountedPayback: payback(true),
    };
  }, [initial, discount, flowsText]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Initial investment ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={initial} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setInitial)} /></Field>
        <Field label="Discount rate (% per year)"><input type="number" step="any" className="input-field min-h-[44px]" value={discount} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setDiscount)} /></Field>
      </div>
      <Field label="Cash flow each year ($) — one per line, year 1 first">
        <textarea className="input-field font-mono text-xs" rows={6} value={flowsText} onChange={(e) => setFlowsText((e.target as HTMLTextAreaElement).value)} />
      </Field>
      {result.flows.length === 0
        ? <p className="text-sm" role="status">Add at least one yearly cash flow.</p>
        : (
          <>
            <p className="text-sm" role="status">NPV at {discount}% is <strong>{money(result.npv)}</strong> — {result.npv >= 0 ? 'positive, so the project beats earning the discount rate elsewhere' : 'negative, so it returns less than the discount rate'}{result.irr !== null ? `, with an IRR of ${(result.irr * 100).toFixed(2)}%` : ''}.</p>
            <StatCards items={[
              ['Net present value', money(result.npv)],
              ['Internal rate of return', result.irr !== null ? `${(result.irr * 100).toFixed(2)}%` : 'No IRR in range'],
              ['Profitability index', result.pi.toFixed(2)],
              ['Total cash in', money(result.totalIn)],
              ['Payback period', result.paybackYears !== null ? `${result.paybackYears.toFixed(2)} years` : 'Not within these years'],
              ['Discounted payback', result.discountedPayback !== null ? `${result.discountedPayback.toFixed(2)} years` : 'Not within these years'],
            ]} />
            <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
              <table className="w-full text-left text-xs">
                <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="p-3">Year</th><th className="p-3">Cash flow</th><th className="p-3">Present value</th></tr></thead>
                <tbody>
                  {result.flows.map((cf, i) => (
                    <tr key={i} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                      <td className="p-3 tabular-nums">{i + 1}</td>
                      <td className="p-3 tabular-nums">{money(cf)}</td>
                      <td className="p-3 tabular-nums">{money(cf / Math.pow(1 + discount / 100, i + 1))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <CopyBtn text={`NPV ${money(result.npv)} at ${discount}% discount, IRR ${result.irr !== null ? (result.irr * 100).toFixed(2) + '%' : 'n/a'}, payback ${result.paybackYears !== null ? result.paybackYears.toFixed(2) + ' years' : 'not reached'} on ${money(initial)} invested.`} label="Copy summary" />
          </>
        )}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">NPV discounts each future cash flow back to today — money later is worth less than money now. IRR is the discount rate that makes NPV exactly zero; compare it with your cost of capital. Cash flows are assumed to arrive at each year-end.</p>
    </div>
  );
}

function TamSamSomTool() {
  const [customers, setCustomers] = useState(1000000);
  const [price, setPrice] = useState(50);
  const [perYear, setPerYear] = useState(2);
  const [serveShare, setServeShare] = useState(20);
  const [winShare, setWinShare] = useState(5);
  const tam = customers * price * perYear;
  const sam = tam * (serveShare / 100);
  const som = sam * (winShare / 100);
  const samCustomers = customers * (serveShare / 100);
  const somCustomers = samCustomers * (winShare / 100);
  const rows: [string, string, number, string][] = [
    ['TAM — total addressable market', 'Everyone who could buy', tam, '100%'],
    ['SAM — serviceable available market', 'The slice you can actually serve', sam, tam > 0 ? `${((sam / tam) * 100).toFixed(1)}% of TAM` : '—'],
    ['SOM — serviceable obtainable market', 'The slice you can realistically win', som, tam > 0 ? `${((som / tam) * 100).toFixed(2)}% of TAM` : '—'],
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Potential customers"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={customers} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setCustomers)} /></Field>
        <Field label="Price per purchase ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={price} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPrice)} /></Field>
        <Field label="Purchases per year"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={perYear} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPerYear)} /></Field>
        <Field label="Share you can serve — SAM (% of TAM)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={serveShare} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setServeShare)} /></Field>
        <Field label="Share of SAM you can win — SOM (%)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={winShare} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setWinShare)} /></Field>
      </div>
      <p className="text-sm" role="status">TAM <strong>{money(tam)}</strong> a year, SAM <strong>{money(sam)}</strong>, SOM <strong>{money(som)}</strong> — about {Math.round(somCustomers).toLocaleString('en-US')} customers to win first.</p>
      <div className="space-y-3">
        {rows.map(([label, note, value, share]) => (
          <div key={label}>
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">{label} <span className="font-normal text-[#7b7f8a] dark:text-[#9a9aa0]">— {note}</span></span>
              <span className="text-sm font-bold tabular-nums">{money(value)} <span className="text-xs font-normal text-[#7b7f8a] dark:text-[#9a9aa0]">({share})</span></span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-[#e6e7ea] dark:bg-[#323238]" role="img" aria-label={`${label}: ${money(value)}, ${share}`}>
              <div className="h-full bg-[#3a95f5]" style={{ width: `${tam > 0 ? Math.max(1, (value / tam) * 100) : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
      <StatCards items={[
        ['TAM customers', Math.round(customers).toLocaleString('en-US')],
        ['SAM customers', Math.round(samCustomers).toLocaleString('en-US')],
        ['SOM customers', Math.round(somCustomers).toLocaleString('en-US')],
        ['Revenue per customer / year', money(price * perYear)],
        ['SOM as share of TAM', tam > 0 ? `${((som / tam) * 100).toFixed(2)}%` : '—'],
        ['SOM monthly revenue', money(som / 12)],
      ]} />
      <CopyBtn text={`Market size: TAM ${money(tam)}/year (${customers.toLocaleString('en-US')} customers x ${money(price)} x ${perYear}/year), SAM ${money(sam)} (${serveShare}%), SOM ${money(som)} (${winShare}% of SAM).`} label="Copy summary" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Bottom-up sizing: customers × price × purchases a year. TAM is the whole pie, SAM is the part your product, geography and channels can reach, and SOM is what you can credibly win in the first years — investors test the SOM assumptions hardest, so keep them defensible.</p>
    </div>
  );
}

function MeetingCostTool() {
  const [people, setPeople] = useState(8);
  const [salary, setSalary] = useState(80000);
  const [overhead, setOverhead] = useState(25);
  const [minutes, setMinutes] = useState(60);
  const [perWeek, setPerWeek] = useState(2);
  const hourlyLoaded = salary * (1 + overhead / 100) / 2080;
  const perMeeting = hourlyLoaded * people * (minutes / 60);
  const perYearCost = perMeeting * perWeek * 52;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="People in the meeting"><input type="number" min={0} className="input-field min-h-[44px]" value={people} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPeople)} /></Field>
        <Field label="Average yearly salary ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={salary} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setSalary)} /></Field>
        <Field label="Taxes and benefits on top (%)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={overhead} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setOverhead)} /></Field>
        <Field label="Length (minutes)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={minutes} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setMinutes)} /></Field>
        <Field label="Times per week"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={perWeek} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPerWeek)} /></Field>
      </div>
      <p className="text-sm" role="status">One meeting costs <strong>{money(perMeeting)}</strong> in loaded salary time — {money(perMeeting * perWeek)} a week and <strong>{money(perYearCost)} a year</strong> at {perWeek}× a week.</p>
      <StatCards items={[
        ['Cost per meeting', money(perMeeting)],
        ['Cost per week', money(perMeeting * perWeek)],
        ['Cost per month', money(perYearCost / 12)],
        ['Cost per year', money(perYearCost)],
        ['Loaded cost per person / hour', money(hourlyLoaded)],
        ['Person-hours per year', (people * (minutes / 60) * perWeek * 52).toLocaleString('en-US')],
      ]} />
      <CopyBtn text={`Meeting cost: ${people} people x ${minutes} min at ${money(salary)} average salary (+${overhead}% loaded) = ${money(perMeeting)} per meeting, ${money(perYearCost)} per year at ${perWeek}x/week.`} label="Copy summary" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Loaded hourly cost = salary × (1 + overhead) ÷ 2,080 working hours a year. The real cost is higher still — context-switching before and after rarely shows up in the invite. If the yearly number surprises you, try half the people, half the length, or an async update instead.</p>
    </div>
  );
}

/* ---------------- Batch 108: brokefounder pack part 2 ---------------- */

function ActivationRateTool() {
  const [signups, setSignups] = useState(1000);
  const [activated, setActivated] = useState(350);
  const [target, setTarget] = useState(45);
  const [payRate, setPayRate] = useState(20);
  const [arpu, setArpu] = useState(50);
  const valid = signups > 0 && activated >= 0 && activated <= signups;
  const rate = valid ? (activated / signups) * 100 : 0;
  const targetActivated = signups * (target / 100);
  const gap = Math.max(0, Math.ceil(targetActivated - activated));
  const paying = activated * (payRate / 100);
  const targetPaying = targetActivated * (payRate / 100);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Signups"><input type="number" min={0} className="input-field min-h-[44px]" value={signups} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setSignups)} /></Field>
        <Field label="Reached the aha moment (activated)"><input type="number" min={0} className="input-field min-h-[44px]" value={activated} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setActivated)} /></Field>
        <Field label="Target activation rate (%)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={target} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setTarget)} /></Field>
        <Field label="Activated users who pay (%)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={payRate} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPayRate)} /></Field>
        <Field label="Revenue per customer / month ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={arpu} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setArpu)} /></Field>
      </div>
      {valid ? (
        <>
          <p className="text-sm" role="status">Activation rate is <strong>{rate.toFixed(1)}%</strong> — {activated.toLocaleString('en-US')} of {signups.toLocaleString('en-US')} signups reached the aha moment{gap > 0 ? `, ${gap.toLocaleString('en-US')} short of your ${target}% target` : ', at or above target'}.</p>
          <StatCards items={[
            ['Activation rate', `${rate.toFixed(1)}%`],
            ['Not activated', Math.round(signups - activated).toLocaleString('en-US')],
            ['Extra activations to hit target', gap.toLocaleString('en-US')],
            ['Paying customers from this cohort', Math.round(paying).toLocaleString('en-US')],
            ['Monthly revenue from cohort', money(paying * arpu)],
            ['Extra monthly revenue at target', money(Math.max(0, (targetPaying - paying) * arpu))],
          ]} />
          <CopyBtn text={`Activation: ${activated}/${signups} = ${rate.toFixed(1)}% (target ${target}%, gap ${gap}). At ${payRate}% of activated paying ${money(arpu)}/month, cohort revenue is ${money(paying * arpu)}/month.`} label="Copy summary" />
        </>
      ) : <p className="text-sm" role="status">Activated users cannot exceed signups, and signups must be above zero.</p>}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Activation rate = users who reached the aha moment ÷ signups. Define the aha moment as the one action that predicts retention (first project created, first invite sent), and measure every cohort over the same window so rates stay comparable.</p>
    </div>
  );
}

function AcvTcvTool() {
  const [seats, setSeats] = useState(50);
  const [price, setPrice] = useState(40);
  const [years, setYears] = useState(3);
  const [increase, setIncrease] = useState(5);
  const [discount, setDiscount] = useState(10);
  const [oneTime, setOneTime] = useState(8000);
  const term = Math.max(1, Math.min(10, Math.floor(years) || 1));
  const rows = Array.from({ length: term }, (_, i) => {
    const gross = seats * price * 12 * Math.pow(1 + increase / 100, i);
    return { year: i + 1, gross, net: gross * (1 - discount / 100) };
  });
  const acv = rows[0] ? rows[0].net : 0;
  const subscriptionTcv = rows.reduce((a, r) => a + r.net, 0);
  const tcv = subscriptionTcv + oneTime;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Seats"><input type="number" min={0} className="input-field min-h-[44px]" value={seats} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setSeats)} /></Field>
        <Field label="List price per seat / month ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={price} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPrice)} /></Field>
        <Field label="Term (years)"><input type="number" min={1} max={10} className="input-field min-h-[44px]" value={years} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setYears)} /></Field>
        <Field label="Yearly price increase (%)"><input type="number" step="any" className="input-field min-h-[44px]" value={increase} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setIncrease)} /></Field>
        <Field label="Discount (%)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={discount} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setDiscount)} /></Field>
        <Field label="One-time setup / onboarding fees ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={oneTime} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setOneTime)} /></Field>
      </div>
      <p className="text-sm" role="status">ACV is <strong>{money(acv)}</strong> a year after discount; over {term} {term === 1 ? 'year' : 'years'} the total contract value (TCV) is <strong>{money(tcv)}</strong> including one-time fees.</p>
      <StatCards items={[
        ['ACV (year 1, after discount)', money(acv)],
        ['TCV (whole term + one-time fees)', money(tcv)],
        ['Subscription TCV', money(subscriptionTcv)],
        ['Average yearly value', money(tcv / term)],
        ['Effective price per seat / month', seats > 0 ? money(acv / seats / 12) : '—'],
        ['List value before discount (year 1)', money(rows[0] ? rows[0].gross : 0)],
      ]} />
      <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-left text-xs">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="p-3">Year</th><th className="p-3">List value</th><th className="p-3">After discount</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.year} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className="p-3 tabular-nums">{r.year}</td>
                <td className="p-3 tabular-nums">{money(r.gross)}</td>
                <td className="p-3 tabular-nums">{money(r.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CopyBtn text={`ACV ${money(acv)}/year, TCV ${money(tcv)} over ${term} years (${seats} seats x ${money(price)}/seat/month, ${discount}% discount, ${increase}% yearly increase, ${money(oneTime)} one-time fees).`} label="Copy summary" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">ACV is one year of subscription value after discount; TCV is every year of the term (with the yearly increase applied) plus one-time fees. Quote ACV when comparing deal sizes and TCV when judging how much cash and commitment a signature actually locks in.</p>
    </div>
  );
}

function CacPaybackTool() {
  const [spend, setSpend] = useState(120000);
  const [customers, setCustomers] = useState(200);
  const [revenue, setRevenue] = useState(80);
  const [margin, setMargin] = useState(75);
  const cac = customers > 0 ? spend / customers : 0;
  const grossPerMonth = revenue * (margin / 100);
  const payback = grossPerMonth > 0 ? cac / grossPerMonth : 0;
  const verdict = payback === 0 ? '' : payback <= 12 ? 'healthy — under the 12-month mark most SaaS teams aim for' : payback <= 18 ? 'workable, but cash stays tied up for over a year per customer' : 'slow — over 18 months of gross profit to earn back each customer';
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Sales and marketing spend in the period ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={spend} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setSpend)} /></Field>
        <Field label="New customers won in that period"><input type="number" min={0} className="input-field min-h-[44px]" value={customers} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setCustomers)} /></Field>
        <Field label="Revenue per customer / month ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={revenue} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setRevenue)} /></Field>
        <Field label="Gross margin (%)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={margin} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setMargin)} /></Field>
      </div>
      {customers > 0 && grossPerMonth > 0 ? (
        <>
          <p className="text-sm" role="status">CAC is <strong>{money(cac)}</strong> per customer and payback takes <strong>{payback.toFixed(1)} months</strong> of gross profit — {verdict}.</p>
          <StatCards items={[
            ['Customer acquisition cost (CAC)', money(cac)],
            ['Gross profit per customer / month', money(grossPerMonth)],
            ['CAC payback period', `${payback.toFixed(1)} months`],
            ['Revenue per customer / year', money(revenue * 12)],
            ['Gross profit per customer / year', money(grossPerMonth * 12)],
            ['First-year gross profit minus CAC', money(grossPerMonth * 12 - cac)],
          ]} />
          <CopyBtn text={`CAC ${money(cac)} (${money(spend)} spend / ${customers} customers), gross profit ${money(grossPerMonth)}/month at ${margin}% margin on ${money(revenue)}/month, payback ${payback.toFixed(1)} months.`} label="Copy summary" />
        </>
      ) : <p className="text-sm" role="status">Enter at least one new customer and a positive revenue and margin.</p>}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Payback = CAC ÷ (monthly revenue per customer × gross margin). Use gross profit, not revenue — the cost of serving the customer is spent before the acquisition cost is earned back. Match the spend period to the customers it actually produced; sales cycles longer than the period need a lag.</p>
    </div>
  );
}

function CsatTool() {
  const [counts, setCounts] = useState([420, 280, 150, 90, 60]);
  const labels = ['5 — Very satisfied', '4 — Satisfied', '3 — Neutral', '2 — Unsatisfied', '1 — Very unsatisfied'];
  const total = counts.reduce((a, b) => a + Math.max(0, b), 0);
  const satisfied = Math.max(0, counts[0]) + Math.max(0, counts[1]);
  const dissatisfied = Math.max(0, counts[3]) + Math.max(0, counts[4]);
  const csat = total > 0 ? (satisfied / total) * 100 : 0;
  const average = total > 0 ? counts.reduce((a, c, i) => a + Math.max(0, c) * (5 - i), 0) / total : 0;
  const p = total > 0 ? satisfied / total : 0;
  const marginErr = total > 0 ? 1.96 * Math.sqrt(p * (1 - p) / total) * 100 : 0;
  const setCount = (i: number, v: string) => {
    const x = parseFloat(v);
    setCounts(counts.map((c, j) => (j === i ? (Number.isFinite(x) ? x : 0) : c)));
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {labels.map((label, i) => (
          <Field key={label} label={`${label} (responses)`}><input type="number" min={0} className="input-field min-h-[44px]" value={counts[i]} onChange={(e) => setCount(i, (e.target as HTMLInputElement).value)} /></Field>
        ))}
      </div>
      {total > 0 ? (
        <>
          <p className="text-sm" role="status">CSAT is <strong>{csat.toFixed(1)}%</strong> ({satisfied.toLocaleString('en-US')} of {total.toLocaleString('en-US')} responses were satisfied or very satisfied), average score {average.toFixed(2)} of 5, ±{marginErr.toFixed(1)} points at 95% confidence.</p>
          <StatCards items={[
            ['CSAT score', `${csat.toFixed(1)}%`],
            ['Average rating', `${average.toFixed(2)} / 5`],
            ['Total responses', total.toLocaleString('en-US')],
            ['95% confidence range', `${Math.max(0, csat - marginErr).toFixed(1)}% – ${Math.min(100, csat + marginErr).toFixed(1)}%`],
            ['Neutral', `${((Math.max(0, counts[2]) / total) * 100).toFixed(1)}%`],
            ['Dissatisfied', `${((dissatisfied / total) * 100).toFixed(1)}%`],
          ]} />
          <CopyBtn text={`CSAT ${csat.toFixed(1)}% (${satisfied}/${total} satisfied), average ${average.toFixed(2)}/5, 95% confidence ±${marginErr.toFixed(1)} points.`} label="Copy summary" />
        </>
      ) : <p className="text-sm" role="status">Enter at least one response.</p>}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">CSAT counts only the top two boxes (4 and 5) as satisfied. The margin of error shrinks with more responses — at 100 replies it is roughly ±10 points, so small samples swing a lot. Read the 1s and 2s for the reasons; the score only tells you where to look.</p>
    </div>
  );
}

function FunnelTool() {
  const [visitors, setVisitors] = useState(10000);
  const [signupRate, setSignupRate] = useState(12);
  const [activateRate, setActivateRate] = useState(40);
  const [payRate, setPayRate] = useState(25);
  const [revenue, setRevenue] = useState(50);
  const signups = visitors * (signupRate / 100);
  const activated = signups * (activateRate / 100);
  const paying = activated * (payRate / 100);
  const stages: [string, number, number][] = [
    ['Visitors', visitors, 100],
    ['Signups', signups, signupRate],
    ['Activated', activated, visitors > 0 ? (activated / visitors) * 100 : 0],
    ['Paying customers', paying, visitors > 0 ? (paying / visitors) * 100 : 0],
  ];
  const drops: [string, number][] = [
    ['visitor → signup', 100 - signupRate],
    ['signup → activated', 100 - activateRate],
    ['activated → paying', 100 - payRate],
  ];
  const biggest = drops.reduce((a, b) => (b[1] > a[1] ? b : a), drops[0]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Visitors"><input type="number" min={0} className="input-field min-h-[44px]" value={visitors} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setVisitors)} /></Field>
        <Field label="Visitors who sign up (%)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={signupRate} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setSignupRate)} /></Field>
        <Field label="Signups who activate (%)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={activateRate} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setActivateRate)} /></Field>
        <Field label="Activated users who pay (%)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={payRate} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPayRate)} /></Field>
        <Field label="Revenue per paying customer / month ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={revenue} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setRevenue)} /></Field>
      </div>
      <p className="text-sm" role="status">{visitors.toLocaleString('en-US')} visitors become <strong>{Math.round(paying).toLocaleString('en-US')} paying customers</strong> ({visitors > 0 ? ((paying / visitors) * 100).toFixed(2) : '0.00'}% end to end), worth {money(paying * revenue)} a month. The biggest leak is {biggest[0]}, losing {biggest[1].toFixed(0)}%.</p>
      <div className="space-y-3">
        {stages.map(([label, value, share]) => (
          <div key={label}>
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">{label}</span>
              <span className="text-sm font-bold tabular-nums">{Math.round(value).toLocaleString('en-US')} <span className="text-xs font-normal text-[#7b7f8a] dark:text-[#9a9aa0]">({share.toFixed(share < 10 ? 2 : 1)}% of visitors)</span></span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-[#e6e7ea] dark:bg-[#323238]" role="img" aria-label={`${label}: ${Math.round(value).toLocaleString('en-US')}, ${share.toFixed(2)}% of visitors`}>
              <div className="h-full bg-[#3a95f5]" style={{ width: `${visitors > 0 ? Math.max(1, (value / visitors) * 100) : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
      <StatCards items={[
        ['Overall visitor → paying', visitors > 0 ? `${((paying / visitors) * 100).toFixed(2)}%` : '—'],
        ['Monthly recurring revenue', money(paying * revenue)],
        ['Annual recurring revenue', money(paying * revenue * 12)],
        ['Revenue per visitor / month', visitors > 0 ? money((paying * revenue) / visitors) : '—'],
        ['Visitors needed per paying customer', paying > 0 ? (visitors / paying).toFixed(1) : '—'],
        ['Biggest drop-off', `${biggest[0]} (−${biggest[1].toFixed(0)}%)`],
      ]} />
      <CopyBtn text={`Funnel: ${visitors} visitors -> ${Math.round(signups)} signups (${signupRate}%) -> ${Math.round(activated)} activated (${activateRate}%) -> ${Math.round(paying)} paying (${payRate}%), ${money(paying * revenue)}/month at ${money(revenue)} per customer.`} label="Copy summary" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Each stage multiplies: small gains early compound through every later stage, so a point of signup conversion is usually worth more than a point at the paywall. Fix the biggest percentage leak first, then re-measure — the bottleneck moves.</p>
    </div>
  );
}

function BurnMultipleTool() {
  const [netBurn, setNetBurn] = useState(750000);
  const [netNewArr, setNetNewArr] = useState(600000);
  const multiple = netNewArr > 0 ? netBurn / netNewArr : 0;
  const rating = netBurn <= 0
    ? 'cash-generating — growth with no net burn is off the scale'
    : multiple < 1 ? 'amazing (under 1×)'
    : multiple < 1.5 ? 'great (1–1.5×)'
    : multiple < 2 ? 'good (1.5–2×)'
    : multiple < 3 ? 'suspect (2–3×)'
    : 'bad (over 3×)';
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Net burn in the period ($)"><input type="number" step="any" className="input-field min-h-[44px]" value={netBurn} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setNetBurn)} /></Field>
        <Field label="Net new ARR in the same period ($)"><input type="number" step="any" className="input-field min-h-[44px]" value={netNewArr} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setNetNewArr)} /></Field>
      </div>
      {netNewArr > 0 ? (
        <>
          <p className="text-sm" role="status">Burn multiple is <strong>{netBurn <= 0 ? 'negative' : `${multiple.toFixed(2)}×`}</strong> — {rating}. Every $1 of net new ARR cost {netBurn <= 0 ? 'nothing in net burn' : `$${multiple.toFixed(2)} of burn`} this period.</p>
          <StatCards items={[
            ['Burn multiple', netBurn <= 0 ? 'Negative (cash-generating)' : `${multiple.toFixed(2)}×`],
            ['Rating (Bessemer scale)', rating],
            ['Net new ARR per $1 burned', netBurn > 0 ? `$${(netNewArr / netBurn).toFixed(2)}` : '—'],
            ['Net new ARR needed for 1.0×', money(Math.max(0, netBurn))],
            ['Net burn allowed for 1.5×', money(netNewArr * 1.5)],
            ['Net burn allowed for 2.0×', money(netNewArr * 2)],
          ]} />
          <CopyBtn text={`Burn multiple ${multiple.toFixed(2)}x (${money(netBurn)} net burn / ${money(netNewArr)} net new ARR) — ${rating}.`} label="Copy summary" />
        </>
      ) : <p className="text-sm" role="status">Net new ARR must be above zero — with flat or shrinking ARR the multiple is not meaningful.</p>}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Burn multiple = net burn ÷ net new ARR over the same period (a quarter is standard). It prices growth in cash: lower is more efficient. Use net new ARR — new plus expansion minus churn and contraction — not gross bookings.</p>
    </div>
  );
}

/* ---------------- Batch 109: brokefounder pack part 3 ---------------- */

const money2 = (n: number) => (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function CashFlow13Tool() {
  const [opening, setOpening] = useState(58000);
  const [buffer, setBuffer] = useState(30000);
  const [weeklyIn, setWeeklyIn] = useState(11000);
  const [weeklyOut, setWeeklyOut] = useState(13500);
  const [oneIn, setOneIn] = useState(15000);
  const [oneInWeek, setOneInWeek] = useState(4);
  const [oneOut, setOneOut] = useState(20000);
  const [oneOutWeek, setOneOutWeek] = useState(9);
  const weeks = useMemo(() => {
    let bal = opening;
    return Array.from({ length: 13 }, (_, i) => {
      const week = i + 1;
      const inflow = weeklyIn + (week === oneInWeek ? oneIn : 0);
      const outflow = weeklyOut + (week === oneOutWeek ? oneOut : 0);
      const start = bal;
      bal = bal + inflow - outflow;
      return { week, start, inflow, outflow, closing: bal };
    });
  }, [opening, weeklyIn, weeklyOut, oneIn, oneInWeek, oneOut, oneOutWeek]);
  const lowest = weeks.reduce((a, b) => (b.closing < a.closing ? b : a), weeks[0]);
  const belowBuffer = weeks.filter((w) => w.closing < buffer).length;
  const firstBelowZero = weeks.find((w) => w.closing < 0);
  const ending = weeks[12].closing;
  const weekOptions = Array.from({ length: 13 }, (_, i) => i + 1);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Opening cash ($)"><input type="number" step="any" className="input-field min-h-[44px]" value={opening} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setOpening)} /></Field>
        <Field label="Safety buffer ($)"><input type="number" step="any" className="input-field min-h-[44px]" value={buffer} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setBuffer)} /></Field>
        <Field label="Cash in every week ($)"><input type="number" step="any" className="input-field min-h-[44px]" value={weeklyIn} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setWeeklyIn)} /></Field>
        <Field label="Cash out every week ($)"><input type="number" step="any" className="input-field min-h-[44px]" value={weeklyOut} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setWeeklyOut)} /></Field>
        <Field label="One-off cash in ($)"><input type="number" step="any" className="input-field min-h-[44px]" value={oneIn} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setOneIn)} /></Field>
        <Field label="One-off cash in lands in">
          <select className="input-field min-h-[44px]" value={oneInWeek} onChange={(e) => setOneInWeek(parseInt((e.target as HTMLSelectElement).value, 10))}>
            {weekOptions.map((w) => <option key={w} value={w}>Week {w}</option>)}
          </select>
        </Field>
        <Field label="One-off cash out ($)"><input type="number" step="any" className="input-field min-h-[44px]" value={oneOut} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setOneOut)} /></Field>
        <Field label="One-off cash out leaves in">
          <select className="input-field min-h-[44px]" value={oneOutWeek} onChange={(e) => setOneOutWeek(parseInt((e.target as HTMLSelectElement).value, 10))}>
            {weekOptions.map((w) => <option key={w} value={w}>Week {w}</option>)}
          </select>
        </Field>
      </div>
      <p className="text-sm" role="status">Cash ends week 13 at <strong>{money(ending)}</strong>. The lowest week is week {lowest.week} at {money(lowest.closing)} — {belowBuffer} of 13 weeks close below your {money(buffer)} buffer{firstBelowZero ? `, and cash first goes below zero in week ${firstBelowZero.week}` : ', and cash never goes below zero'}.</p>
      <StatCards items={[
        ['Ending cash (week 13)', money(ending)],
        ['Lowest closing cash', `${money(lowest.closing)} in week ${lowest.week}`],
        ['Weeks below buffer', `${belowBuffer} of 13`],
        ['First week below zero', firstBelowZero ? `Week ${firstBelowZero.week}` : 'Never in 13 weeks'],
        ['Total cash in', money(weeks.reduce((s, w) => s + w.inflow, 0))],
        ['Total cash out', money(weeks.reduce((s, w) => s + w.outflow, 0))],
      ]} />
      <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-left text-xs">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="p-3">Week</th><th className="p-3">Opening</th><th className="p-3">Cash in</th><th className="p-3">Cash out</th><th className="p-3">Closing</th></tr></thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.week} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className="p-3 tabular-nums">{w.week}</td>
                <td className="p-3 tabular-nums">{money(w.start)}</td>
                <td className="p-3 tabular-nums">{money(w.inflow)}</td>
                <td className="p-3 tabular-nums">{money(w.outflow)}</td>
                <td className="p-3 font-semibold tabular-nums">{money(w.closing)}{w.closing < 0 ? ' — below zero' : w.closing < buffer ? ' — below buffer' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CopyBtn text={`13-week cash flow: opening ${money(opening)}, in ${money(weeklyIn)}/week, out ${money(weeklyOut)}/week, one-off in ${money(oneIn)} week ${oneInWeek}, one-off out ${money(oneOut)} week ${oneOutWeek}. Ending ${money(ending)}, lowest ${money(lowest.closing)} in week ${lowest.week}, ${belowBuffer} weeks below the ${money(buffer)} buffer.`} label="Copy summary" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Thirteen weeks is one quarter — short enough to forecast receipts and payments week by week, long enough to see a cash gap in time to chase an invoice or delay a payment. Enter payment dates, not invoice dates: this tracks when money actually lands in or leaves the bank. A common buffer is two to four weeks of cash out, or at least one payroll.</p>
    </div>
  );
}

function isoDay(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function ArAgingTool() {
  const [asOf, setAsOf] = useState(() => isoDay(0));
  const [defaultTerms, setDefaultTerms] = useState(30);
  const [limit, setLimit] = useState(10);
  const [csv, setCsv] = useState(() => [
    'Invoice,Customer,Due date,Amount,Paid',
    `INV-1001,Acme Studio,${isoDay(-100)},4000,0`,
    `INV-1002,Blue Co,${isoDay(-75)},3000,1000`,
    `INV-1003,Acme Studio,${isoDay(-45)},6000,0`,
    `INV-1004,Coral Clinic,${isoDay(-10)},2500,0`,
    `INV-1005,Delta Gym,${isoDay(15)},5000,0`,
    `INV-1006,Blue Co,${isoDay(-5)},1500,1500`,
  ].join('\n'));
  const result = useMemo(() => {
    const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;
    const split = (line: string) => line.split(/[,\t;]/).map((c) => c.trim().replace(/^"|"$/g, ''));
    const header = split(lines[0]).map((h) => h.toLowerCase());
    const col = (names: string[]) => header.findIndex((h) => names.some((n) => h.includes(n)));
    const cInv = col(['invoice', 'number', 'ref']);
    const cCust = col(['customer', 'client', 'name']);
    const cDue = col(['due']);
    const cInvDate = col(['invoice date', 'issued', 'date']);
    const cTerms = col(['terms']);
    const cAmt = col(['open balance', 'balance', 'amount', 'total']);
    const cPaid = col(['paid']);
    if (cAmt < 0 || (cDue < 0 && cInvDate < 0)) return null;
    const asOfMs = Date.parse(asOf);
    if (!Number.isFinite(asOfMs)) return null;
    const rows: { inv: string; cust: string; due: string; owed: number; daysLate: number }[] = [];
    for (const line of lines.slice(1)) {
      const cells = split(line);
      const amount = parseFloat((cells[cAmt] || '').replace(/[^0-9.\-]/g, ''));
      const paid = cPaid >= 0 ? parseFloat((cells[cPaid] || '').replace(/[^0-9.\-]/g, '')) || 0 : 0;
      if (!Number.isFinite(amount)) continue;
      const owed = amount - paid;
      if (owed <= 0) continue;
      let dueMs = cDue >= 0 ? Date.parse(cells[cDue] || '') : NaN;
      if (!Number.isFinite(dueMs) && cInvDate >= 0) {
        const invMs = Date.parse(cells[cInvDate] || '');
        if (!Number.isFinite(invMs)) continue;
        const termsText = cTerms >= 0 ? (cells[cTerms] || '') : '';
        const termsNum = /receipt/i.test(termsText) ? 0 : parseInt(termsText.replace(/[^0-9]/g, ''), 10);
        const terms = Number.isFinite(termsNum) && termsText.trim() ? termsNum : defaultTerms;
        dueMs = invMs + terms * 86400000;
      }
      if (!Number.isFinite(dueMs)) continue;
      rows.push({
        inv: cInv >= 0 ? cells[cInv] || '—' : '—',
        cust: cCust >= 0 ? cells[cCust] || '—' : '—',
        due: new Date(dueMs).toISOString().slice(0, 10),
        owed,
        daysLate: Math.floor((asOfMs - dueMs) / 86400000),
      });
    }
    if (!rows.length) return null;
    const buckets: [string, (d: number) => boolean][] = [
      ['Current (not due yet)', (d) => d <= 0],
      ['1–30 days late', (d) => d >= 1 && d <= 30],
      ['31–60 days late', (d) => d >= 31 && d <= 60],
      ['61–90 days late', (d) => d >= 61 && d <= 90],
      ['Over 90 days late', (d) => d > 90],
    ];
    const totals = buckets.map(([label, test]) => {
      const inBucket = rows.filter((r) => test(r.daysLate));
      return { label, count: inBucket.length, total: inBucket.reduce((s, r) => s + r.owed, 0) };
    });
    const totalOwed = rows.reduce((s, r) => s + r.owed, 0);
    const over90 = totals[4].total;
    const oldest = [...rows].sort((a, b) => b.daysLate - a.daysLate).slice(0, 5);
    return { rows, totals, totalOwed, over90, over90Share: totalOwed > 0 ? (over90 / totalOwed) * 100 : 0, oldest };
  }, [csv, asOf, defaultTerms]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="As-of date"><input type="date" className="input-field min-h-[44px]" value={asOf} onChange={(e) => setAsOf((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Default payment terms (days)"><input type="number" min={0} className="input-field min-h-[44px]" value={defaultTerms} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setDefaultTerms)} /></Field>
        <Field label="Flag when over-90 share exceeds (%)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={limit} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setLimit)} /></Field>
      </div>
      <Field label="Open invoices CSV — Invoice, Customer, Due date (or Invoice date + Terms), Amount, Paid">
        <textarea className="input-field font-mono text-xs" rows={8} value={csv} onChange={(e) => setCsv((e.target as HTMLTextAreaElement).value)} />
      </Field>
      {result ? (
        <>
          <p className="text-sm" role="status">{money(result.totalOwed)} is still owed across {result.rows.length} open invoices. <strong>{money(result.over90)} ({result.over90Share.toFixed(1)}%) is over 90 days late</strong>{result.over90Share > limit ? ` — above your ${limit}% flag, chase the oldest first` : ` — within your ${limit}% flag`}.</p>
          <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
            <table className="w-full text-left text-xs">
              <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="p-3">Aging bucket</th><th className="p-3">Invoices</th><th className="p-3">Owed</th><th className="p-3">Share</th></tr></thead>
              <tbody>
                {result.totals.map((t) => (
                  <tr key={t.label} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                    <td className="p-3">{t.label}</td>
                    <td className="p-3 tabular-nums">{t.count}</td>
                    <td className="p-3 font-semibold tabular-nums">{money(t.total)}</td>
                    <td className="p-3 tabular-nums">{result.totalOwed > 0 ? ((t.total / result.totalOwed) * 100).toFixed(1) : '0.0'}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
            <table className="w-full text-left text-xs">
              <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="p-3">Chase first</th><th className="p-3">Customer</th><th className="p-3">Due</th><th className="p-3">Days late</th><th className="p-3">Owed</th></tr></thead>
              <tbody>
                {result.oldest.map((r) => (
                  <tr key={r.inv + r.due} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                    <td className="p-3">{r.inv}</td><td className="p-3">{r.cust}</td><td className="p-3 tabular-nums">{r.due}</td>
                    <td className="p-3 tabular-nums">{r.daysLate}</td><td className="p-3 font-semibold tabular-nums">{money(r.owed)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-3">
            <CopyBtn text={`AR aging as of ${asOf}: ${money(result.totalOwed)} owed, ${result.totals.map((t) => `${t.label} ${money(t.total)}`).join(', ')}. Over 90 days: ${result.over90Share.toFixed(1)}%.`} label="Copy report" />
            <DlBtn text={['Bucket,Invoices,Owed', ...result.totals.map((t) => `${t.label},${t.count},${t.total.toFixed(2)}`)].join('\n')} filename="ar-aging.csv" label="Download CSV" type="text/csv" />
          </div>
        </>
      ) : <p className="text-sm" role="status">Paste a CSV with a header row, an amount column, and a due date — or an invoice date plus terms. Fully paid invoices are excluded.</p>}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Buckets count days past the due date on the as-of date; a partly paid invoice counts only what is still owed. Without a due date, the invoice date plus its terms (Net 30, Due on receipt, or your default) sets it. Everything is read on your device — nothing is uploaded.</p>
    </div>
  );
}

function AppStoreFeeTool() {
  const [price, setPrice] = useState(9.99);
  const [store, setStore] = useState('Apple App Store');
  const [rateKey, setRateKey] = useState('30');
  const rate = rateKey === '30' ? 30 : 15;
  const [taxMode, setTaxMode] = useState('added');
  const [taxRate, setTaxRate] = useState(7);
  const [sales, setSales] = useState(1200);
  const [target, setTarget] = useState(10);
  const preTax = taxMode === 'included' ? price / (1 + taxRate / 100) : price;
  const fee = preTax * (rate / 100);
  const net = preTax - fee;
  const priceNeeded = rate < 100 ? (target / (1 - rate / 100)) * (taxMode === 'included' ? 1 + taxRate / 100 : 1) : 0;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Price the customer sees ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={price} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPrice)} /></Field>
        <Field label="Store">
          <select className="input-field min-h-[44px]" value={store} onChange={(e) => setStore((e.target as HTMLSelectElement).value)}>
            <option>Apple App Store</option><option>Google Play</option>
          </select>
        </Field>
        <Field label="Commission">
          <select className="input-field min-h-[44px]" value={rateKey} onChange={(e) => setRateKey((e.target as HTMLSelectElement).value)}>
            <option value="30">Standard, 30%</option>
            <option value="15-small">Small Business Program / first $1M, 15%</option>
            <option value="15-sub">Subscription after year one, 15%</option>
          </select>
        </Field>
        <Field label="Tax">
          <select className="input-field min-h-[44px]" value={taxMode} onChange={(e) => setTaxMode((e.target as HTMLSelectElement).value)}>
            <option value="added">Sales tax added on top (as in the US)</option>
            <option value="included">Price includes VAT or GST (EU, UK, AU)</option>
          </select>
        </Field>
        <Field label="Tax rate (%)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={taxRate} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setTaxRate)} /></Field>
        <Field label="Sales or paying subscribers / month"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={sales} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setSales)} /></Field>
        <Field label="Net you want per sale ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={target} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setTarget)} /></Field>
      </div>
      <p className="text-sm" role="status">On {store} at {rate}% you keep <strong>{money2(net)} of every {money2(price)} sale</strong> — {money(net * sales)} a month at {sales.toLocaleString('en-US')} sales. To net {money2(target)} a sale, price it at {money2(priceNeeded)}.</p>
      <StatCards items={[
        ['Price before tax', money2(preTax)],
        ['Store fee per sale', money2(fee)],
        ['You keep per sale', money2(net)],
        ['You keep per month', money(net * sales)],
        ['You keep per year', money(net * sales * 12)],
        [`Price needed to net ${money2(target)}`, money2(priceNeeded)],
      ]} />
      <CopyBtn text={`${store} fee: ${money2(price)} price, ${rate}% commission, tax ${taxMode} at ${taxRate}% — net ${money2(net)} per sale, ${money(net * sales)}/month at ${sales} sales. Price for ${money2(target)} net: ${money2(priceNeeded)}.`} label="Copy summary" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Where the price includes VAT or GST, the tax comes out first and the fee is charged on what is left — that is why a VAT-inclusive price nets less than the headline percentage. Apple charges 15% in its Small Business Program and on subscriptions after a subscriber's first year; Google Play charges 15% on the first $1M a year and on auto-renewing subscriptions. Store terms change by country, so treat this as an estimate.</p>
    </div>
  );
}

function CashConversionTool() {
  const [revenue, setRevenue] = useState(2400000);
  const [cogs, setCogs] = useState(1440000);
  const [ar, setAr] = useState(300000);
  const [inventory, setInventory] = useState(240000);
  const [ap, setAp] = useState(160000);
  const [gainDays, setGainDays] = useState(10);
  const dso = revenue > 0 ? (ar / revenue) * 365 : 0;
  const dio = cogs > 0 ? (inventory / cogs) * 365 : 0;
  const dpo = cogs > 0 ? (ap / cogs) * 365 : 0;
  const ccc = dso + dio - dpo;
  const tied = ar + inventory - ap;
  const freedCollect = (revenue / 365) * gainDays;
  const freedCogs = (cogs / 365) * gainDays;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Annual revenue ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={revenue} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setRevenue)} /></Field>
        <Field label="Annual cost of goods sold ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={cogs} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setCogs)} /></Field>
        <Field label="Accounts receivable ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={ar} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setAr)} /></Field>
        <Field label="Inventory ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={inventory} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setInventory)} /></Field>
        <Field label="Accounts payable ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={ap} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setAp)} /></Field>
        <Field label="What-if improvement (days)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={gainDays} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setGainDays)} /></Field>
      </div>
      <p className="text-sm" role="status">Your cash conversion cycle is <strong>{ccc.toFixed(1)} days</strong> — customers take {dso.toFixed(1)} days to pay, stock sits {dio.toFixed(1)} days, and you pay suppliers after {dpo.toFixed(1)} days. {money(tied)} of cash is tied up in the gap.</p>
      <StatCards items={[
        ['Days sales outstanding (DSO)', `${dso.toFixed(1)} days`],
        ['Days inventory outstanding (DIO)', `${dio.toFixed(1)} days`],
        ['Days payable outstanding (DPO)', `${dpo.toFixed(1)} days`],
        ['Cash conversion cycle', `${ccc.toFixed(1)} days`],
        ['Cash tied up (AR + stock − AP)', money(tied)],
        [`Collect ${gainDays} days faster frees`, money(freedCollect)],
        [`Hold ${gainDays} days less stock frees`, money(freedCogs)],
        [`Pay suppliers ${gainDays} days later frees`, money(freedCogs)],
        ['All three together free', money(freedCollect + freedCogs * 2)],
      ]} />
      <CopyBtn text={`Cash conversion cycle ${ccc.toFixed(1)} days (DSO ${dso.toFixed(1)} + DIO ${dio.toFixed(1)} - DPO ${dpo.toFixed(1)}), ${money(tied)} tied up. Collecting ${gainDays} days faster frees ${money(freedCollect)}.`} label="Copy summary" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">DSO = receivables ÷ revenue × 365, DIO = inventory ÷ COGS × 365, DPO = payables ÷ COGS × 365, and the cycle is DSO + DIO − DPO. Shorter is better, but normal depends on the industry — a grocer can run below zero while a manufacturer often sits above 60 days. A negative cycle means customers fund your stock. The what-if cash is freed once, as a lower balance, not every year. SaaS with no inventory has DIO of 0.</p>
    </div>
  );
}

function DepreciationTool() {
  const [cost, setCost] = useState(40000);
  const [salvage, setSalvage] = useState(4000);
  const [life, setLife] = useState(5);
  const [method, setMethod] = useState('straight');
  const [months, setMonths] = useState(12);
  const schedule = useMemo(() => {
    const years = Math.max(1, Math.floor(life) || 1);
    const depreciable = Math.max(0, cost - salvage);
    const full: number[] = [];
    if (method === 'straight') {
      for (let i = 0; i < years; i++) full.push(depreciable / years);
    } else if (method === 'syd') {
      const denom = (years * (years + 1)) / 2;
      for (let i = 0; i < years; i++) full.push((depreciable * (years - i)) / denom);
    } else {
      const multiple = method === 'declining200' ? 2 : 1.5;
      let book = cost;
      for (let i = 0; i < years; i++) {
        const remaining = years - i;
        const declining = book * (multiple / years);
        const straightRest = (book - salvage) / remaining;
        const charge = i === years - 1 ? book - salvage : Math.min(book - salvage, Math.max(declining, straightRest));
        full.push(Math.max(0, charge));
        book -= Math.max(0, charge);
      }
    }
    let charges = full;
    if (months < 12) {
      const f = months / 12;
      charges = [];
      for (let i = 0; i <= years; i++) {
        const cur = i < years ? full[i] * f : 0;
        const prev = i > 0 ? full[i - 1] * (1 - f) : 0;
        charges.push(cur + prev);
      }
    }
    let accumulated = 0;
    return charges.map((charge, i) => {
      accumulated += charge;
      return { year: i + 1, charge, accumulated, book: Math.max(salvage, cost - accumulated) };
    });
  }, [cost, salvage, life, method, months]);
  const methodLabel = method === 'straight' ? 'straight-line' : method === 'syd' ? "sum of the years' digits" : method === 'declining200' ? '200% declining balance' : '150% declining balance';
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Asset cost ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={cost} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setCost)} /></Field>
        <Field label="Salvage value ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={salvage} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setSalvage)} /></Field>
        <Field label="Useful life (years)"><input type="number" min={1} max={50} className="input-field min-h-[44px]" value={life} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setLife)} /></Field>
        <Field label="Method">
          <select className="input-field min-h-[44px]" value={method} onChange={(e) => setMethod((e.target as HTMLSelectElement).value)}>
            <option value="straight">Straight-line</option>
            <option value="declining150">Declining balance, 150%</option>
            <option value="declining200">Declining balance, 200%</option>
            <option value="syd">Sum of the years' digits</option>
          </select>
        </Field>
        <Field label="Months in service in year 1">
          <select className="input-field min-h-[44px]" value={months} onChange={(e) => setMonths(parseInt((e.target as HTMLSelectElement).value, 10))}>
            {Array.from({ length: 12 }, (_, i) => 12 - i).map((m) => <option key={m} value={m}>{m === 12 ? 'Full year (12 months)' : `${m} months`}</option>)}
          </select>
        </Field>
      </div>
      <p className="text-sm" role="status">{money(Math.max(0, cost - salvage))} is depreciable over {Math.max(1, Math.floor(life) || 1)} years by {methodLabel} — year 1 charges <strong>{money(schedule[0]?.charge || 0)}</strong> and the book value ends at the {money(salvage)} salvage value.</p>
      <StatCards items={[
        ['Depreciable amount', money(Math.max(0, cost - salvage))],
        ['Year 1 charge', money(schedule[0]?.charge || 0)],
        ['Final book value', money(schedule[schedule.length - 1]?.book || salvage)],
        ['Schedule length', `${schedule.length} years`],
        ['Total depreciation', money(schedule.reduce((s, r) => s + r.charge, 0))],
        ['Method', methodLabel],
      ]} />
      <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-left text-xs">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="p-3">Year</th><th className="p-3">Charge</th><th className="p-3">Accumulated</th><th className="p-3">Book value</th></tr></thead>
          <tbody>
            {schedule.map((r) => (
              <tr key={r.year} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className="p-3 tabular-nums">{r.year}</td>
                <td className="p-3 tabular-nums">{money(r.charge)}</td>
                <td className="p-3 tabular-nums">{money(r.accumulated)}</td>
                <td className="p-3 font-semibold tabular-nums">{money(r.book)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-3">
        <CopyBtn text={`Depreciation (${methodLabel}): cost ${money(cost)}, salvage ${money(salvage)}, life ${life} years. Charges: ${schedule.map((r) => `Y${r.year} ${money(r.charge)}`).join(', ')}.`} label="Copy summary" />
        <DlBtn text={['Year,Charge,Accumulated,Book value', ...schedule.map((r) => `${r.year},${r.charge.toFixed(2)},${r.accumulated.toFixed(2)},${r.book.toFixed(2)}`)].join('\n')} filename="depreciation-schedule.csv" label="Download CSV" type="text/csv" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Straight-line takes the same share every year. Declining balance takes a fixed rate of the shrinking book value and switches to straight-line over the remaining life once that gives a bigger charge, so the asset still reaches salvage. Sum of the years' digits weights the early years. A partial first year prorates each charge and adds one extra year at the end. This is book depreciation for planning — tax rules (MACRS, capital allowances) differ, so ask an accountant for tax figures.</p>
    </div>
  );
}

function DefaultAliveTool() {
  const [cash, setCash] = useState(180000);
  const [revenue, setRevenue] = useState(9000);
  const [revGrowth, setRevGrowth] = useState(8);
  const [expenses, setExpenses] = useState(24000);
  const [expGrowth, setExpGrowth] = useState(1);
  const result = useMemo(() => {
    const simulate = (growthPct: number, expenseCut: number) => {
      let bal = cash;
      let rev = revenue;
      let exp = Math.max(0, expenses - expenseCut);
      let lowest = bal;
      let lowestMonth = 0;
      if (rev >= exp) return { alive: true, profitMonth: 0, cashOutMonth: null as number | null, lowest, lowestMonth, endCash: bal };
      for (let m = 1; m <= 240; m++) {
        rev *= 1 + growthPct / 100;
        exp *= 1 + expGrowth / 100;
        bal += rev - exp;
        if (bal < lowest) { lowest = bal; lowestMonth = m; }
        if (bal < 0) return { alive: false, profitMonth: null as number | null, cashOutMonth: m, lowest, lowestMonth, endCash: bal };
        if (rev >= exp) return { alive: true, profitMonth: m, cashOutMonth: null as number | null, lowest, lowestMonth, endCash: bal };
      }
      return { alive: false, profitMonth: null as number | null, cashOutMonth: null as number | null, lowest, lowestMonth, endCash: bal };
    };
    const main = simulate(revGrowth, 0);
    let growthNeeded: number | null = null;
    if (simulate(0, 0).alive) growthNeeded = 0;
    else if (simulate(100, 0).alive) {
      let lo = 0; let hi = 100;
      for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (simulate(mid, 0).alive) hi = mid; else lo = mid; }
      growthNeeded = hi;
    }
    let cutNeeded: number | null = null;
    if (main.alive) cutNeeded = 0;
    else if (simulate(revGrowth, expenses).alive) {
      let lo = 0; let hi = expenses;
      for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (simulate(revGrowth, mid).alive) hi = mid; else lo = mid; }
      cutNeeded = hi;
    }
    return { ...main, growthNeeded, cutNeeded };
  }, [cash, revenue, revGrowth, expenses, expGrowth]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Cash in the bank ($)"><input type="number" step="any" className="input-field min-h-[44px]" value={cash} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setCash)} /></Field>
        <Field label="Monthly revenue now ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={revenue} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setRevenue)} /></Field>
        <Field label="Revenue growth (% / month)"><input type="number" step="any" className="input-field min-h-[44px]" value={revGrowth} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setRevGrowth)} /></Field>
        <Field label="Monthly expenses now ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={expenses} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setExpenses)} /></Field>
        <Field label="Expense growth (% / month)"><input type="number" step="any" className="input-field min-h-[44px]" value={expGrowth} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setExpGrowth)} /></Field>
      </div>
      <p className="text-sm" role="status">{result.alive
        ? <>You are <strong>default alive</strong> — revenue covers expenses in month {result.profitMonth} with {money(result.endCash)} still in the bank, and cash never drops below {money(result.lowest)} (month {result.lowestMonth}).</>
        : <>You are <strong>default dead</strong> on these numbers{result.cashOutMonth ? ` — cash runs out in month ${result.cashOutMonth}, before revenue covers expenses` : ' — revenue does not catch expenses within 20 years'}. {result.growthNeeded !== null ? `Growing revenue ${result.growthNeeded.toFixed(2)}% a month instead would keep you alive` : 'Even 100% monthly growth does not save it'}{result.cutNeeded !== null && result.cutNeeded > 0 ? `, or cutting ${money(result.cutNeeded)} a month of expenses at your current growth` : ''}.</>}</p>
      <StatCards items={[
        ['Verdict', result.alive ? 'Default alive' : 'Default dead'],
        ['Month revenue covers expenses', result.profitMonth !== null ? `Month ${result.profitMonth}` : 'Not before cash runs out'],
        ['Cash-out month', result.cashOutMonth ? `Month ${result.cashOutMonth}` : '—'],
        ['Lowest cash point', `${money(result.lowest)} in month ${result.lowestMonth}`],
        ['Monthly growth needed to survive', result.growthNeeded !== null ? `${result.growthNeeded.toFixed(2)}%` : 'Over 100%'],
        ['Monthly expense cut needed', result.cutNeeded !== null ? money(result.cutNeeded) : 'Not enough on its own'],
      ]} />
      <CopyBtn text={`Default ${result.alive ? 'alive' : 'dead'}: cash ${money(cash)}, revenue ${money(revenue)}/month growing ${revGrowth}%, expenses ${money(expenses)}/month growing ${expGrowth}%. ${result.alive ? `Profitable in month ${result.profitMonth}, lowest cash ${money(result.lowest)}.` : `Cash out in month ${result.cashOutMonth ?? '—'}; growth needed ${result.growthNeeded !== null ? result.growthNeeded.toFixed(2) + '%/month' : 'over 100%'}, cut needed ${result.cutNeeded !== null ? money(result.cutNeeded) + '/month' : 'n/a'}.`}`} label="Copy summary" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Paul Graham's test: if revenue keeps growing at its recent rate and expenses stay on their path, do you reach profitability on the money you have, with no new funding? Use your average month-over-month growth over the last three to six months, and try a lower rate too — early numbers are noisy. Set expense growth to 0% for the strict version from the essay.</p>
    </div>
  );
}

/* ---------------- Batch 110: brokefounder pack part 4 ---------------- */

function AffiliateCommissionTool() {
  const [price, setPrice] = useState(299);
  const [margin, setMargin] = useState(95);
  const [fees, setFees] = useState(3.5);
  const [refunds, setRefunds] = useState(5);
  const [rate, setRate] = useState(30);
  const [flat, setFlat] = useState(50);
  const [target, setTarget] = useState(100);
  const [kind, setKind] = useState('one-time');
  const [months, setMonths] = useState(12);
  const [commKind, setCommKind] = useState('percent');
  const r = useMemo(() => {
    const m = kind === 'subscription' ? Math.max(1, months) : 1;
    const revenue = price * m;
    const keptShare = 1 - refunds / 100;
    const kept = revenue * keptShare;
    const feeCost = revenue * (fees / 100);
    const productCost = kept * (1 - margin / 100);
    const before = kept - feeCost - productCost;
    const payoutKept = commKind === 'percent' ? revenue * (rate / 100) : flat;
    const expectedComm = payoutKept * keptShare;
    const profit = before - expectedComm;
    const maxRate = revenue * keptShare > 0 ? ((before - target) / (revenue * keptShare)) * 100 : 0;
    const breakEvenRate = revenue * keptShare > 0 ? (before / (revenue * keptShare)) * 100 : 0;
    const table = [10, 20, 30, 40, 50].map((x) => ({
      x,
      payout: revenue * (x / 100),
      profit: before - revenue * (x / 100) * keptShare,
    }));
    return { revenue, kept, feeCost, productCost, before, payoutKept, expectedComm, profit, maxRate, breakEvenRate, table };
  }, [price, margin, fees, refunds, rate, flat, target, kind, months, commKind]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="What you sell">
          <select className="input-field min-h-[44px]" value={kind} onChange={(e) => setKind((e.target as HTMLSelectElement).value)}>
            <option value="one-time">One-time sale</option>
            <option value="subscription">Subscription (monthly price)</option>
          </select>
        </Field>
        <Field label={kind === 'subscription' ? 'Monthly price ($)' : 'Sale price ($)'}><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={price} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPrice)} /></Field>
        {kind === 'subscription' && <Field label="Months a subscriber stays"><input type="number" min={1} step="any" className="input-field min-h-[44px]" value={months} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setMonths)} /></Field>}
        <Field label="Gross margin (%)"><input type="number" step="any" className="input-field min-h-[44px]" value={margin} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setMargin)} /></Field>
        <Field label="Payment fees (%)"><input type="number" step="any" className="input-field min-h-[44px]" value={fees} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setFees)} /></Field>
        <Field label="Refund rate (%)"><input type="number" step="any" className="input-field min-h-[44px]" value={refunds} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setRefunds)} /></Field>
        <Field label="Commission type">
          <select className="input-field min-h-[44px]" value={commKind} onChange={(e) => setCommKind((e.target as HTMLSelectElement).value)}>
            <option value="percent">Percentage of price</option>
            <option value="flat">Flat amount per sale</option>
          </select>
        </Field>
        {commKind === 'percent'
          ? <Field label="Commission rate (%)"><input type="number" step="any" className="input-field min-h-[44px]" value={rate} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setRate)} /></Field>
          : <Field label="Flat commission ($)"><input type="number" step="any" className="input-field min-h-[44px]" value={flat} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setFlat)} /></Field>}
        <Field label="Profit you want to keep per sale ($)"><input type="number" step="any" className="input-field min-h-[44px]" value={target} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setTarget)} /></Field>
      </div>
      <p className="text-sm" role="status">At {commKind === 'percent' ? `${rate}%` : money2(flat)} you pay <strong>{money2(r.payoutKept)} per kept sale</strong> and keep <strong>{money2(r.profit)} profit</strong> per sale on average. The most you can pay and still keep {money2(target)} is <strong>{r.maxRate.toFixed(1)}%</strong>.</p>
      <StatCards items={[
        ['Payout per kept sale', money2(r.payoutKept)],
        ['Your profit per sale', money2(r.profit)],
        ['Profit before commission', money2(r.before)],
        ['Highest rate keeping your target', `${r.maxRate.toFixed(1)}%`],
        ['Break-even commission rate', `${r.breakEvenRate.toFixed(1)}%`],
        ['Revenue per sale', money2(r.revenue)],
      ]} />
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] text-left dark:border-[#323238]"><th className="p-3">Commission rate</th><th className="p-3">Payout per kept sale</th><th className="p-3">Your profit per sale</th></tr></thead>
          <tbody>{r.table.map((row) => (
            <tr key={row.x} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]"><td className="p-3">{row.x}%</td><td className="p-3">{money2(row.payout)}</td><td className="p-3">{money2(row.profit)}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <CopyBtn text={`Affiliate commission: pay ${money2(r.payoutKept)} per kept sale, keep ${money2(r.profit)} profit per sale. Highest rate keeping ${money2(target)} profit: ${r.maxRate.toFixed(1)}%. Break-even: ${r.breakEvenRate.toFixed(1)}%.`} label="Copy result" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Refunds take back their share and pay no commission, payment fees apply to everything billed, and gross margin applies to what you keep. A percentage commission on a subscription pays every month it runs; a flat commission is paid once.</p>
    </div>
  );
}

function AnnualDiscountTool() {
  const [monthly, setMonthly] = useState(29);
  const [mode, setMode] = useState('months-free');
  const [monthsFree, setMonthsFree] = useState(2);
  const [percentOff, setPercentOff] = useState(20);
  const [annualPrice, setAnnualPrice] = useState(290);
  const r = useMemo(() => {
    const fullYear = monthly * 12;
    const annual = mode === 'months-free' ? monthly * (12 - monthsFree) : mode === 'percent-off' ? fullYear * (1 - percentOff / 100) : annualPrice;
    const discount = fullYear > 0 ? (1 - annual / fullYear) * 100 : 0;
    return {
      fullYear, annual, discount,
      effectiveMonthly: annual / 12,
      saving: fullYear - annual,
      equivMonthsFree: monthly > 0 ? 12 - annual / monthly : 0,
    };
  }, [monthly, mode, monthsFree, percentOff, annualPrice]);
  const table = [0, 1, 2, 3].map((mf) => ({ mf, annual: monthly * (12 - mf), discount: (mf / 12) * 100 }));
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Monthly price ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={monthly} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setMonthly)} /></Field>
        <Field label="Annual offer">
          <select className="input-field min-h-[44px]" value={mode} onChange={(e) => setMode((e.target as HTMLSelectElement).value)}>
            <option value="months-free">Months free</option>
            <option value="percent-off">Percentage off</option>
            <option value="price">Set the annual price</option>
          </select>
        </Field>
        {mode === 'months-free' && <Field label="Months free"><input type="number" min={0} max={11} step="any" className="input-field min-h-[44px]" value={monthsFree} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setMonthsFree)} /></Field>}
        {mode === 'percent-off' && <Field label="Percentage off (%)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={percentOff} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPercentOff)} /></Field>}
        {mode === 'price' && <Field label="Annual price ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={annualPrice} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setAnnualPrice)} /></Field>}
      </div>
      <p className="text-sm" role="status">Charge <strong>{money2(r.annual)} a year</strong> — that is <strong>{r.discount.toFixed(1)}% off</strong> a full year at {money2(monthly)} a month, an effective {money2(r.effectiveMonthly)} a month, saving the customer {money2(r.saving)}.</p>
      <StatCards items={[
        ['Annual price', money2(r.annual)],
        ['Effective monthly price', money2(r.effectiveMonthly)],
        ['Discount vs monthly', `${r.discount.toFixed(1)}%`],
        ['Customer saving per year', money2(r.saving)],
        ['Full year at monthly price', money2(r.fullYear)],
        ['Same as months free', r.equivMonthsFree.toFixed(2)],
      ]} />
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] text-left dark:border-[#323238]"><th className="p-3">Months free</th><th className="p-3">Annual price</th><th className="p-3">Discount</th><th className="p-3">Effective monthly</th></tr></thead>
          <tbody>{table.map((row) => (
            <tr key={row.mf} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]"><td className="p-3">{row.mf}</td><td className="p-3">{money2(row.annual)}</td><td className="p-3">{row.discount.toFixed(1)}%</td><td className="p-3">{money2(row.annual / 12)}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <CopyBtn text={`Annual plan: ${money2(r.annual)}/year (${r.discount.toFixed(1)}% off, effective ${money2(r.effectiveMonthly)}/month vs ${money2(monthly)}/month monthly).`} label="Copy pricing" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Two months free is 12 months for the price of 10 — a 16.7% discount, not 20%. 15–20% off is the common range; bigger discounts hurt if most customers would have stayed a year anyway.</p>
    </div>
  );
}

function AntiDilutionTool() {
  const [cp1, setCp1] = useState(1);
  const [newPrice, setNewPrice] = useState(0.5);
  const [newShares, setNewShares] = useState(2000000);
  const [broad, setBroad] = useState(10000000);
  const [narrow, setNarrow] = useState(3000000);
  const [pref, setPref] = useState(2000000);
  const [founders, setFounders] = useState(6000000);
  const rows = useMemo(() => {
    const newMoney = newPrice * newShares;
    const b = cp1 > 0 ? newMoney / cp1 : 0;
    const methods: [string, number][] = [
      ['Broad-based weighted average', broad + newShares > 0 ? cp1 * ((broad + b) / (broad + newShares)) : cp1],
      ['Narrow-based weighted average', narrow + newShares > 0 ? cp1 * ((narrow + b) / (narrow + newShares)) : cp1],
      ['Full ratchet', newPrice],
    ];
    return methods.map(([name, cp2]) => {
      const ratio = cp2 > 0 ? cp1 / cp2 : 1;
      const prefConverted = pref * ratio;
      const extra = prefConverted - pref;
      const total = broad + newShares + extra;
      return {
        name, cp2, ratio, extra, total,
        founderPct: total > 0 ? (founders / total) * 100 : 0,
        prefPct: total > 0 ? (prefConverted / total) * 100 : 0,
        newPct: total > 0 ? (newShares / total) * 100 : 0,
      };
    });
  }, [cp1, newPrice, newShares, broad, narrow, pref, founders]);
  const fmtShares = (n: number) => Math.round(n).toLocaleString('en-US');
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Original price per share, CP1 ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={cp1} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setCp1)} /></Field>
        <Field label="New round price per share ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={newPrice} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setNewPrice)} /></Field>
        <Field label="New shares issued in the round"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={newShares} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setNewShares)} /></Field>
        <Field label="Shares before the round, fully diluted (broad base)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={broad} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setBroad)} /></Field>
        <Field label="Narrow base shares"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={narrow} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setNarrow)} /></Field>
        <Field label="Protected preferred shares"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={pref} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setPref)} /></Field>
        <Field label="Founder shares"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={founders} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setFounders)} /></Field>
      </div>
      <p className="text-sm" role="status">Broad-based weighted average moves the conversion price to <strong>${rows[0].cp2.toFixed(4)}</strong> ({fmtShares(rows[0].extra)} extra shares); a full ratchet drops it to <strong>${rows[2].cp2.toFixed(4)}</strong> ({fmtShares(rows[2].extra)} extra shares) and founders fall to {rows[2].founderPct.toFixed(1)}%.</p>
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] text-left dark:border-[#323238]"><th className="p-3">Method</th><th className="p-3">New conversion price</th><th className="p-3">Extra shares</th><th className="p-3">Founders</th><th className="p-3">Protected investors</th><th className="p-3">New investors</th></tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={row.name} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]"><td className="p-3">{row.name}</td><td className="p-3">${row.cp2.toFixed(4)}</td><td className="p-3">{fmtShares(row.extra)}</td><td className="p-3">{row.founderPct.toFixed(1)}%</td><td className="p-3">{row.prefPct.toFixed(1)}%</td><td className="p-3">{row.newPct.toFixed(1)}%</td></tr>
          ))}</tbody>
        </table>
      </div>
      <CopyBtn text={rows.map((row) => `${row.name}: CP2 $${row.cp2.toFixed(4)}, ${fmtShares(row.extra)} extra shares, founders ${row.founderPct.toFixed(1)}%.`).join('\n')} label="Copy comparison" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Weighted average: CP2 = CP1 × (A + B) ÷ (A + C), where B is the shares the new money would have bought at the old price and C is the shares actually issued. A smaller A (narrow base) drops the price further; a full ratchet resets it to the new price whatever the round size, which is why it is rare.</p>
    </div>
  );
}

function ArrMultipleTool() {
  const [kind, setKind] = useState('arr');
  const [revenue, setRevenue] = useState(1200000);
  const [growth, setGrowth] = useState(150);
  const [nrr, setNrr] = useState(110);
  const [margin, setMargin] = useState(78);
  const [profit, setProfit] = useState(-60);
  const [low, setLow] = useState(6);
  const [mid, setMid] = useState(10);
  const [high, setHigh] = useState(15);
  const [test, setTest] = useState(15000000);
  const r = useMemo(() => {
    const arr = kind === 'mrr' ? revenue * 12 : revenue;
    const forwardArr = arr * (1 + growth / 100);
    return {
      arr, forwardArr,
      lowVal: arr * low, midVal: arr * mid, highVal: arr * high,
      implied: arr > 0 ? test / arr : 0,
      forwardMultiple: forwardArr > 0 ? test / forwardArr : 0,
      nrrArr: arr * (nrr / 100),
      grossProfit: arr * (margin / 100),
      rule40: growth + profit,
    };
  }, [kind, revenue, growth, nrr, margin, profit, low, mid, high, test]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Your revenue number is">
          <select className="input-field min-h-[44px]" value={kind} onChange={(e) => setKind((e.target as HTMLSelectElement).value)}>
            <option value="arr">ARR (annual)</option>
            <option value="mrr">MRR (monthly)</option>
          </select>
        </Field>
        <Field label={kind === 'mrr' ? 'MRR ($)' : 'ARR ($)'}><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={revenue} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setRevenue)} /></Field>
        <Field label="ARR growth rate, per year (%)"><input type="number" step="any" className="input-field min-h-[44px]" value={growth} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setGrowth)} /></Field>
        <Field label="Net revenue retention (%)"><input type="number" step="any" className="input-field min-h-[44px]" value={nrr} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setNrr)} /></Field>
        <Field label="Gross margin (%)"><input type="number" step="any" className="input-field min-h-[44px]" value={margin} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setMargin)} /></Field>
        <Field label="Profit margin (%)"><input type="number" step="any" className="input-field min-h-[44px]" value={profit} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setProfit)} /></Field>
        <Field label="Low multiple (× ARR)"><input type="number" step="any" className="input-field min-h-[44px]" value={low} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setLow)} /></Field>
        <Field label="Mid multiple (× ARR)"><input type="number" step="any" className="input-field min-h-[44px]" value={mid} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setMid)} /></Field>
        <Field label="High multiple (× ARR)"><input type="number" step="any" className="input-field min-h-[44px]" value={high} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setHigh)} /></Field>
        <Field label="A valuation to test ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={test} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setTest)} /></Field>
      </div>
      <p className="text-sm" role="status">At {mid}× your {money(r.arr)} ARR is worth <strong>{money(r.midVal)}</strong> (range {money(r.lowVal)}–{money(r.highVal)}). The {money(test)} valuation you are testing is <strong>{r.implied.toFixed(1)}× ARR</strong>, or {r.forwardMultiple.toFixed(1)}× forward ARR.</p>
      <StatCards items={[
        [`Low valuation (${low}×)`, money(r.lowVal)],
        [`Mid valuation (${mid}×)`, money(r.midVal)],
        [`High valuation (${high}×)`, money(r.highVal)],
        ['Implied multiple of tested valuation', `${r.implied.toFixed(1)}×`],
        ['Forward ARR (next year)', money(r.forwardArr)],
        ['Forward multiple', `${r.forwardMultiple.toFixed(1)}×`],
        ['ARR from today’s customers in 12 months (NRR)', money(r.nrrArr)],
        ['Gross profit', money(r.grossProfit)],
        ['Rule of 40 (growth + profit margin)', `${r.rule40.toFixed(0)}${r.rule40 >= 40 ? ' — passes' : ' — below 40'}`],
      ]} />
      <CopyBtn text={`ARR ${money(r.arr)}: valuation range ${money(r.lowVal)} (${low}x) to ${money(r.highVal)} (${high}x), mid ${money(r.midVal)} (${mid}x). Tested ${money(test)} = ${r.implied.toFixed(1)}x ARR, ${r.forwardMultiple.toFixed(1)}x forward ARR. Rule of 40: ${r.rule40.toFixed(0)}.`} label="Copy valuation" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">There is no single right multiple — it moves with growth, net retention, gross margin and the market. Use the range you hear in your own investor or buyer talks, and test the low end. The forward multiple shows how much of a price depends on growth actually happening.</p>
    </div>
  );
}

function BudgetPacingTool() {
  const [budget, setBudget] = useState(10000);
  const [spent, setSpent] = useState(6200);
  const [day, setDay] = useState(15);
  const [days, setDays] = useState(30);
  const r = useMemo(() => {
    const elapsed = days > 0 ? Math.min(day, days) / days : 0;
    const shouldBe = budget * elapsed;
    const pacing = shouldBe > 0 ? (spent / shouldBe) * 100 : 0;
    const daysLeft = Math.max(0, days - day);
    const remaining = budget - spent;
    return {
      shouldBe, pacing, daysLeft, remaining,
      variance: spent - shouldBe,
      forecast: elapsed > 0 ? spent / elapsed : spent,
      dailySoFar: day > 0 ? spent / day : 0,
      dailyNeeded: daysLeft > 0 ? remaining / daysLeft : 0,
      status: pacing > 110 ? 'Overspending' : pacing < 90 ? 'Underspending' : 'On pace',
    };
  }, [budget, spent, day, days]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Monthly budget ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={budget} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setBudget)} /></Field>
        <Field label="Spent so far ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={spent} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setSpent)} /></Field>
        <Field label="Days gone"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={day} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setDay)} /></Field>
        <Field label="Days in the month"><input type="number" min={1} step="any" className="input-field min-h-[44px]" value={days} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setDays)} /></Field>
      </div>
      <p className="text-sm" role="status"><strong>{r.status}</strong> — you have spent {money(spent)} of {money(budget)} with {r.daysLeft} days left. Spend <strong>{money2(Math.max(0, r.dailyNeeded))} a day</strong> from here to land on budget; at the current rate you will finish at {money(r.forecast)}.</p>
      <StatCards items={[
        ['Pacing', `${r.pacing.toFixed(0)}%`],
        ['Where you should be by now', money(r.shouldBe)],
        ['Over / under that mark', `${r.variance >= 0 ? '+' : '−'}${money(Math.abs(r.variance))}`],
        ['Forecast month-end spend', money(r.forecast)],
        ['Budget remaining', money(r.remaining)],
        ['Daily spend needed from now', r.daysLeft > 0 ? money2(Math.max(0, r.dailyNeeded)) : 'No days left'],
        ['Average daily spend so far', money2(r.dailySoFar)],
        ['Days left', String(r.daysLeft)],
        ['Status', r.status],
      ]} />
      <CopyBtn text={`Budget pacing: spent ${money(spent)} of ${money(budget)} (${r.pacing.toFixed(0)}% pacing, ${r.status.toLowerCase()}). Forecast ${money(r.forecast)}. Spend ${money2(Math.max(0, r.dailyNeeded))}/day for the remaining ${r.daysLeft} days to land on budget.`} label="Copy pacing" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Where you should be is the budget times the share of the month that has passed; within 10% either way counts as on pace. Overspending early leaves nothing for the end of the month — lower daily budgets to the figure above, or pause your weakest campaigns first.</p>
    </div>
  );
}

interface BvaRow { name: string; planned: string; actual: string }
function BudgetVsActualTool() {
  const [threshold, setThreshold] = useState(10);
  const [month, setMonth] = useState('This month');
  const [csv, setCsv] = useState('');
  const [rows, setRows] = useState<BvaRow[]>([
    { name: 'Payroll', planned: '48000', actual: '47500' },
    { name: 'Contractors', planned: '6000', actual: '6400' },
    { name: 'Cloud hosting', planned: '3500', actual: '4300' },
    { name: 'Software and tools', planned: '1900', actual: '2050' },
    { name: 'Paid ads', planned: '10000', actual: '12600' },
    { name: 'Coworking', planned: '2400', actual: '2400' },
    { name: 'Travel', planned: '1500', actual: '900' },
    { name: 'Legal and accounting', planned: '2000', actual: '2150' },
  ]);
  const computed = useMemo(() => rows.map((row) => {
    const planned = parseFloat(row.planned);
    const hasActual = row.actual.trim() !== '' && Number.isFinite(parseFloat(row.actual));
    const actual = hasActual ? parseFloat(row.actual) : 0;
    const variance = hasActual && Number.isFinite(planned) ? actual - planned : 0;
    const pct = hasActual && planned > 0 ? (variance / planned) * 100 : null;
    const flag = !hasActual ? 'Not reported yet' : planned <= 0 && actual > 0 ? 'Over budget — no plan' : pct !== null && pct > threshold ? 'Over budget' : pct !== null && pct > 0 ? 'Slightly over' : pct !== null && pct < -threshold ? 'Well under plan' : 'On plan';
    return { ...row, planned: Number.isFinite(planned) ? planned : 0, actual, hasActual, variance, pct, flag };
  }), [rows, threshold]);
  const totals = useMemo(() => {
    const reported = computed.filter((c) => c.hasActual);
    const planned = reported.reduce((a, c) => a + c.planned, 0);
    const actual = reported.reduce((a, c) => a + c.actual, 0);
    const variance = actual - planned;
    return { planned, actual, variance, pct: planned > 0 ? (variance / planned) * 100 : 0, flagged: computed.filter((c) => c.flag.startsWith('Over budget')).length };
  }, [computed]);
  const update = (i: number, key: keyof BvaRow, value: string) => setRows(rows.map((row, j) => (j === i ? { ...row, [key]: value } : row)));
  const importCsv = () => {
    const parsed: BvaRow[] = [];
    for (const line of csv.split('\n')) {
      const parts = line.split(',').map((p) => p.trim());
      if (parts.length < 3 || /category/i.test(parts[parts.length - 3])) continue;
      const [name, planned, actual] = parts.slice(-3);
      if (name) parsed.push({ name, planned, actual: actual || '' });
    }
    if (parsed.length) setRows(parsed);
  };
  const reportCsv = ['category,planned,actual,variance,variance_pct,flag',
    ...computed.map((c) => `"${c.name.replace(/"/g, '""')}",${c.planned},${c.hasActual ? c.actual : ''},${c.hasActual ? c.variance : ''},${c.pct === null ? '' : c.pct.toFixed(1)},${c.flag}`),
  ].join('\n');
  const summary = `${month}: planned ${money(totals.planned)}, actual ${money(totals.actual)}, variance ${totals.variance >= 0 ? '+' : '−'}${money(Math.abs(totals.variance))} (${totals.pct >= 0 ? '+' : ''}${totals.pct.toFixed(1)}%). ${totals.flagged} categor${totals.flagged === 1 ? 'y' : 'ies'} over budget past the ${threshold}% threshold.`;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Period label"><input className="input-field min-h-[44px]" value={month} onChange={(e) => setMonth((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Flag overruns above (%)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={threshold} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setThreshold)} /></Field>
      </div>
      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-[1fr_110px_110px_44px] items-end gap-2">
            <Field label={i === 0 ? 'Category' : ''}><input aria-label={`Category ${i + 1}`} className="input-field min-h-[44px]" value={row.name} onChange={(e) => update(i, 'name', (e.target as HTMLInputElement).value)} /></Field>
            <Field label={i === 0 ? 'Planned ($)' : ''}><input aria-label={`${row.name} planned`} type="number" step="any" className="input-field min-h-[44px]" value={row.planned} onChange={(e) => update(i, 'planned', (e.target as HTMLInputElement).value)} /></Field>
            <Field label={i === 0 ? 'Actual ($)' : ''}><input aria-label={`${row.name} actual`} type="number" step="any" placeholder="not yet" className="input-field min-h-[44px]" value={row.actual} onChange={(e) => update(i, 'actual', (e.target as HTMLInputElement).value)} /></Field>
            <button type="button" aria-label={`Remove ${row.name}`} className="btn-secondary min-h-[44px]" onClick={() => setRows(rows.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
      </div>
      <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setRows([...rows, { name: 'New category', planned: '0', actual: '' }])}>Add category</button>
      <p className="text-sm" role="status">{summary}</p>
      <StatCards items={[
        ['Total planned (reported lines)', money(totals.planned)],
        ['Total actual', money(totals.actual)],
        ['Variance', `${totals.variance >= 0 ? '+' : '−'}${money(Math.abs(totals.variance))} (${totals.pct >= 0 ? '+' : ''}${totals.pct.toFixed(1)}%)`],
        ['Categories over budget', String(totals.flagged)],
        ['Verdict', totals.pct > threshold ? 'Over budget' : totals.pct > 0 ? 'Slightly over' : totals.pct < -threshold ? 'Well under plan' : 'On plan'],
        ['Lines not reported yet', String(computed.filter((c) => !c.hasActual).length)],
      ]} />
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] text-left dark:border-[#323238]"><th className="p-3">Category</th><th className="p-3">Planned</th><th className="p-3">Actual</th><th className="p-3">Variance</th><th className="p-3">Flag</th></tr></thead>
          <tbody>{computed.map((c, i) => (
            <tr key={i} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]"><td className="p-3">{c.name}</td><td className="p-3">{money(c.planned)}</td><td className="p-3">{c.hasActual ? money(c.actual) : '—'}</td><td className="p-3">{c.hasActual ? `${c.variance >= 0 ? '+' : '−'}${money(Math.abs(c.variance))}${c.pct === null ? '' : ` (${c.pct >= 0 ? '+' : ''}${c.pct.toFixed(1)}%)`}` : '—'}</td><td className="p-3">{c.flag}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <Field label="Or paste CSV — category, planned, actual (a leading month column is fine)">
        <textarea className="input-field font-mono text-xs" rows={4} value={csv} onChange={(e) => setCsv((e.target as HTMLTextAreaElement).value)} placeholder={'category,planned,actual\nPayroll,48000,47500'} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={importCsv}>Import CSV rows</button>
        <CopyBtn text={summary} label="Copy summary" />
        <DlBtn text={reportCsv} filename="budget-vs-actual.csv" label="Download CSV report" type="text/csv" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Variance is actual minus planned, as money and as a share of the plan. Leave Actual blank for spend not reported yet — those lines stay out of the totals. A category well under plan often means something slipped, not a saving.</p>
    </div>
  );
}


/* ---------------- Batch 111: brokefounder pack part 5 ---------------- */

interface BundleRow { name: string; price: string; cost: string }
function BundlePricingTool() {
  const [bundlePrice, setBundlePrice] = useState(79);
  const [bundles, setBundles] = useState(200);
  const [cannibal, setCannibal] = useState(30);
  const [rows, setRows] = useState<BundleRow[]>([
    { name: 'Core plan', price: '49', cost: '6' },
    { name: 'Analytics add-on', price: '19', cost: '2' },
    { name: 'Priority support', price: '29', cost: '9' },
  ]);
  const r = useMemo(() => {
    const items = rows.map((row) => {
      const price = parseFloat(row.price) || 0;
      const cost = parseFloat(row.cost) || 0;
      return { ...row, price, cost };
    });
    const separate = items.reduce((a, i) => a + i.price, 0);
    const costs = items.reduce((a, i) => a + i.cost, 0);
    const saving = separate - bundlePrice;
    const marginBundle = bundlePrice - costs;
    const marginSeparate = separate - costs;
    const fullPriceBuyers = bundles * (cannibal / 100);
    const newBuyers = bundles - fullPriceBuyers;
    const givenAway = fullPriceBuyers * saving;
    const gained = newBuyers * marginBundle;
    return {
      items: items.map((i) => {
        const allocated = separate > 0 ? bundlePrice * (i.price / separate) : 0;
        return { ...i, allocated, marginInBundle: allocated - i.cost };
      }),
      separate, costs, saving,
      savingPct: separate > 0 ? (saving / separate) * 100 : 0,
      marginBundle, marginSeparate,
      marginBundlePct: bundlePrice > 0 ? (marginBundle / bundlePrice) * 100 : 0,
      marginSeparatePct: separate > 0 ? (marginSeparate / separate) * 100 : 0,
      coverSales: marginBundle > 0 ? saving / marginBundle : 0,
      givenAway, gained, net: gained - givenAway,
      breakEvenShare: marginBundle + saving > 0 ? (marginBundle / (marginBundle + saving)) * 100 : 0,
    };
  }, [rows, bundlePrice, bundles, cannibal]);
  const update = (i: number, key: keyof BundleRow, value: string) =>
    setRows(rows.map((row, j) => (j === i ? { ...row, [key]: value } : row)));
  const summary = `Bundle at ${money2(bundlePrice)} vs ${money2(r.separate)} separately: customers save ${money2(r.saving)} (${r.savingPct.toFixed(1)}%), you keep ${money2(r.marginBundle)} margin a bundle. Net gain ${money(r.net)} on ${bundles} bundles if ${cannibal}% would have bought everything anyway; it pays off below ${r.breakEvenShare.toFixed(0)}%.`;
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-[1fr_110px_110px_44px] items-end gap-2">
            <Field label={i === 0 ? 'Product in the bundle' : ''}><input aria-label={`Product ${i + 1}`} className="input-field min-h-[44px]" value={row.name} onChange={(e) => update(i, 'name', (e.target as HTMLInputElement).value)} /></Field>
            <Field label={i === 0 ? 'Price alone ($)' : ''}><input aria-label={`${row.name} price alone`} type="number" step="any" className="input-field min-h-[44px]" value={row.price} onChange={(e) => update(i, 'price', (e.target as HTMLInputElement).value)} /></Field>
            <Field label={i === 0 ? 'Unit cost ($)' : ''}><input aria-label={`${row.name} unit cost`} type="number" step="any" className="input-field min-h-[44px]" value={row.cost} onChange={(e) => update(i, 'cost', (e.target as HTMLInputElement).value)} /></Field>
            <button type="button" aria-label={`Remove ${row.name}`} className="btn-secondary min-h-[44px]" onClick={() => setRows(rows.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
      </div>
      <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setRows([...rows, { name: 'New product', price: '10', cost: '2' }])}>Add a product</button>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Bundle price ($)"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={bundlePrice} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setBundlePrice)} /></Field>
        <Field label="Bundles you expect to sell"><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={bundles} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setBundles)} /></Field>
        <Field label="Buyers who would have bought everything anyway (%)"><input type="number" min={0} max={100} step="any" className="input-field min-h-[44px]" value={cannibal} onChange={(e) => parseNum((e.target as HTMLInputElement).value, setCannibal)} /></Field>
      </div>
      <p className="text-sm" role="status">{r.net >= 0 ? 'Pays off' : 'Does not pay off'} — customers pay <strong>{money2(bundlePrice)}</strong> instead of {money2(r.separate)}, saving {money2(r.saving)} ({r.savingPct.toFixed(1)}%). You keep <strong>{money2(r.marginBundle)} a bundle</strong> ({r.marginBundlePct.toFixed(1)}% margin) against {money2(r.marginSeparate)} ({r.marginSeparatePct.toFixed(1)}%) sold separately. Net gain <strong>{money(r.net)}</strong>.</p>
      <StatCards items={[
        ['Customer saving', `${money2(r.saving)} (${r.savingPct.toFixed(1)}% off)`],
        ['Margin per bundle', `${money2(r.marginBundle)} (${r.marginBundlePct.toFixed(1)}%)`],
        ['Margin sold separately', `${money2(r.marginSeparate)} (${r.marginSeparatePct.toFixed(1)}%)`],
        ['New sales to cover one full-price buyer', r.coverSales.toFixed(2)],
        ['Margin given away to full-price buyers', `−${money(r.givenAway)}`],
        ['Margin from new bundle buyers', `+${money(r.gained)}`],
        ['Net gain', money(r.net)],
        ['Pays off if full-price share is below', `${r.breakEvenShare.toFixed(0)}%`],
        ['You entered', `${cannibal}%`],
      ]} />
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] text-left dark:border-[#323238]"><th className="p-3">Product</th><th className="p-3">Alone</th><th className="p-3">Unit cost</th><th className="p-3">Margin alone</th><th className="p-3">In the bundle</th><th className="p-3">Margin in bundle</th></tr></thead>
          <tbody>{r.items.map((i, k) => (
            <tr key={k} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]"><td className="p-3">{i.name}</td><td className="p-3">{money2(i.price)}</td><td className="p-3">{money2(i.cost)}</td><td className="p-3">{i.price > 0 ? `${(((i.price - i.cost) / i.price) * 100).toFixed(0)}%` : '—'}</td><td className="p-3">{money2(i.allocated)}</td><td className="p-3">{money2(i.marginInBundle)}{i.allocated > 0 ? ` (${((i.marginInBundle / i.allocated) * 100).toFixed(0)}%)` : ''}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <CopyBtn text={summary} label="Copy result" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">The bundle price is split across products in proportion to their standalone prices. A buyer who would have bought everything anyway gives up the saving; a new buyer brings the full bundle margin. Someone who would have bought one product anyway sits in between, so treat the net as a range.</p>
    </div>
  );
}

function CapTableTool() {
  const [founderA, setFounderA] = useState('Maya');
  const [founderB, setFounderB] = useState('Leo');
  const [sharesA, setSharesA] = useState(4500000);
  const [sharesB, setSharesB] = useState(4500000);
  const [poolShares, setPoolShares] = useState(1000000);
  const [safe1Amount, setSafe1Amount] = useState(500000);
  const [safe1Cap, setSafe1Cap] = useState(8000000);
  const [safe1Discount, setSafe1Discount] = useState(0);
  const [safe1Kind, setSafe1Kind] = useState('post');
  const [safe2Amount, setSafe2Amount] = useState(1000000);
  const [safe2Cap, setSafe2Cap] = useState(0);
  const [safe2Discount, setSafe2Discount] = useState(20);
  const [safe2Kind, setSafe2Kind] = useState('post');
  const [seedPre, setSeedPre] = useState(14000000);
  const [seedRaised, setSeedRaised] = useState(3500000);
  const [seedPool, setSeedPool] = useState(10);
  const [aPre, setAPre] = useState(48000000);
  const [aRaised, setARaised] = useState(12000000);
  const [aPool, setAPool] = useState(10);
  const r = useMemo(() => {
    const safes = [
      { name: 'Angels SAFE', amount: safe1Amount, cap: safe1Cap, discount: safe1Discount, kind: safe1Kind },
      { name: 'Pre-seed fund SAFE', amount: safe2Amount, cap: safe2Cap, discount: safe2Discount, kind: safe2Kind },
    ].filter((s) => s.amount > 0);
    interface Holder { name: string; shares: number }
    const runRound = (holders: Holder[], pool: number, pre: number, raised: number, poolTargetPct: number, converting: typeof safes) => {
      const existing = holders.reduce((a, h) => a + h.shares, 0) + pool;
      const investorFrac = pre + raised > 0 ? raised / (pre + raised) : 0;
      const poolFrac = Math.min(0.9, Math.max(0, poolTargetPct / 100));
      let safeShares = converting.map(() => 0);
      let total = existing;
      let topup = 0;
      let price = 0;
      for (let iter = 0; iter < 200; iter++) {
        const safeTotal = safeShares.reduce((a, x) => a + x, 0);
        const denom = 1 - poolFrac - investorFrac;
        total = denom > 0 ? (existing - pool + safeTotal) / denom : existing + safeTotal;
        topup = Math.max(0, poolFrac * total - pool);
        const beforeMoney = existing + topup + safeTotal;
        price = beforeMoney > 0 ? pre / beforeMoney : 0;
        const next = converting.map((s) => {
          const candidates = [price];
          if (s.cap > 0) candidates.push(s.kind === 'post' ? s.cap / Math.max(1, existing + safeTotal) : s.cap / Math.max(1, existing + topup));
          if (s.discount > 0) candidates.push(price * (1 - s.discount / 100));
          const convPrice = Math.min(...candidates.filter((c) => c > 0));
          return convPrice > 0 ? s.amount / convPrice : 0;
        });
        const delta = next.reduce((a, x, i) => a + Math.abs(x - safeShares[i]), 0);
        safeShares = next;
        if (delta < 0.01) break;
      }
      const safeTotal = safeShares.reduce((a, x) => a + x, 0);
      const denom = 1 - poolFrac - investorFrac;
      total = denom > 0 ? (existing - pool + safeTotal) / denom : existing + safeTotal;
      topup = Math.max(0, poolFrac * total - pool);
      price = existing + topup + safeTotal > 0 ? pre / (existing + topup + safeTotal) : 0;
      const newShares = price > 0 ? raised / price : 0;
      const finalTotal = existing + topup + safeTotal + newShares;
      const safeDetail = converting.map((s, i) => ({
        name: s.name, amount: s.amount, shares: safeShares[i],
        price: safeShares[i] > 0 ? s.amount / safeShares[i] : 0,
        pct: finalTotal > 0 ? (safeShares[i] / finalTotal) * 100 : 0,
      }));
      return { price, topup, newShares, total: finalTotal, poolAfter: pool + topup, safeDetail };
    };
    const todayTotal = sharesA + sharesB + poolShares;
    const seed = runRound(
      [{ name: founderA, shares: sharesA }, { name: founderB, shares: sharesB }],
      poolShares, seedPre, seedRaised, seedPool, safes,
    );
    const afterSeedHolders = [
      { name: founderA, shares: sharesA }, { name: founderB, shares: sharesB },
      ...seed.safeDetail.map((s) => ({ name: s.name.replace(' SAFE', ''), shares: s.shares })),
      { name: 'Seed investors', shares: seed.newShares },
    ];
    const seriesA = runRound(afterSeedHolders, seed.poolAfter, aPre, aRaised, aPool, []);
    const pct = (shares: number, total: number) => (total > 0 ? (shares / total) * 100 : 0);
    const rows = [
      { name: founderA, today: pct(sharesA, todayTotal), seed: pct(sharesA, seed.total), a: pct(sharesA, seriesA.total) },
      { name: founderB, today: pct(sharesB, todayTotal), seed: pct(sharesB, seed.total), a: pct(sharesB, seriesA.total) },
      { name: 'Option pool', today: pct(poolShares, todayTotal), seed: pct(seed.poolAfter, seed.total), a: pct(seriesA.poolAfter, seriesA.total) },
      ...seed.safeDetail.map((s) => ({ name: s.name.replace(' SAFE', ''), today: 0, seed: s.pct, a: pct(s.shares, seriesA.total) })),
      { name: 'Seed investors', today: 0, seed: pct(seed.newShares, seed.total), a: pct(seed.newShares, seriesA.total) },
      { name: 'Series A investors', today: 0, seed: 0, a: pct(seriesA.newShares, seriesA.total) },
    ];
    return {
      todayTotal, seed, seriesA, rows,
      foundersToday: pct(sharesA + sharesB, todayTotal),
      foundersSeed: pct(sharesA + sharesB, seed.total),
      foundersA: pct(sharesA + sharesB, seriesA.total),
    };
  }, [founderA, founderB, sharesA, sharesB, poolShares, safe1Amount, safe1Cap, safe1Discount, safe1Kind, safe2Amount, safe2Cap, safe2Discount, safe2Kind, seedPre, seedRaised, seedPool, aPre, aRaised, aPool]);
  const fmtShares = (n: number) => Math.round(n).toLocaleString('en-US');
  const numField = (label: string, value: number, set: (n: number) => void) => (
    <Field label={label}><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={value} onChange={(e) => parseNum((e.target as HTMLInputElement).value, set)} /></Field>
  );
  const summary = `Cap table: founders ${r.foundersToday.toFixed(1)}% today, ${r.foundersSeed.toFixed(1)}% after Seed, ${r.foundersA.toFixed(1)}% after Series A. Seed price $${r.seed.price.toFixed(4)}, Series A price $${r.seriesA.price.toFixed(4)}. Total shares ${fmtShares(r.todayTotal)} → ${fmtShares(r.seed.total)} → ${fmtShares(r.seriesA.total)}.`;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Founder 1 name"><input className="input-field min-h-[44px]" value={founderA} onChange={(e) => setFounderA((e.target as HTMLInputElement).value)} /></Field>
        {numField(`${founderA} shares today`, sharesA, setSharesA)}
        <Field label="Founder 2 name"><input className="input-field min-h-[44px]" value={founderB} onChange={(e) => setFounderB((e.target as HTMLInputElement).value)} /></Field>
        {numField(`${founderB} shares today`, sharesB, setSharesB)}
        {numField('Option pool today (shares)', poolShares, setPoolShares)}
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        {numField('Angels SAFE amount ($)', safe1Amount, setSafe1Amount)}
        {numField('Angels SAFE cap ($, 0 = none)', safe1Cap, setSafe1Cap)}
        {numField('Angels SAFE discount (%)', safe1Discount, setSafe1Discount)}
        <Field label="Angels SAFE cap is"><select className="input-field min-h-[44px]" value={safe1Kind} onChange={(e) => setSafe1Kind((e.target as HTMLSelectElement).value)}><option value="post">Post-money</option><option value="pre">Pre-money</option></select></Field>
        {numField('Pre-seed fund SAFE amount ($)', safe2Amount, setSafe2Amount)}
        {numField('Pre-seed SAFE cap ($, 0 = none)', safe2Cap, setSafe2Cap)}
        {numField('Pre-seed SAFE discount (%)', safe2Discount, setSafe2Discount)}
        <Field label="Pre-seed SAFE cap is"><select className="input-field min-h-[44px]" value={safe2Kind} onChange={(e) => setSafe2Kind((e.target as HTMLSelectElement).value)}><option value="post">Post-money</option><option value="pre">Pre-money</option></select></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {numField('Seed pre-money ($)', seedPre, setSeedPre)}
        {numField('Seed amount raised ($)', seedRaised, setSeedRaised)}
        {numField('Seed pool target after (%)', seedPool, setSeedPool)}
        {numField('Series A pre-money ($)', aPre, setAPre)}
        {numField('Series A amount raised ($)', aRaised, setARaised)}
        {numField('Series A pool target after (%)', aPool, setAPool)}
      </div>
      <p className="text-sm" role="status">After Series A, founders together own <strong>{r.foundersA.toFixed(2)}%</strong> fully diluted, down from {r.foundersToday.toFixed(0)}% today. Seed price <strong>${r.seed.price.toFixed(4)}</strong> a share; Series A price <strong>${r.seriesA.price.toFixed(4)}</strong>.</p>
      <StatCards items={[
        ['Founders today', `${r.foundersToday.toFixed(1)}%`],
        ['Founders after Seed', `${r.foundersSeed.toFixed(1)}%`],
        ['Founders after Series A', `${r.foundersA.toFixed(2)}%`],
        ['Seed price per share', `$${r.seed.price.toFixed(4)}`],
        ['Series A price per share', `$${r.seriesA.price.toFixed(4)}`],
        ['Total shares after Series A', fmtShares(r.seriesA.total)],
      ]} />
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] text-left dark:border-[#323238]"><th className="p-3">Holder</th><th className="p-3">Today</th><th className="p-3">After Seed</th><th className="p-3">After Series A</th></tr></thead>
          <tbody>
            {r.rows.map((row) => (
              <tr key={row.name} className="border-b border-[#e6e7ea] dark:border-[#323238]"><td className="p-3">{row.name}</td><td className="p-3">{row.today ? `${row.today.toFixed(2)}%` : '—'}</td><td className="p-3">{row.seed ? `${row.seed.toFixed(2)}%` : '—'}</td><td className="p-3">{row.a ? `${row.a.toFixed(2)}%` : '—'}</td></tr>
            ))}
            <tr><td className="p-3 font-semibold">Total shares</td><td className="p-3">{fmtShares(r.todayTotal)}</td><td className="p-3">{fmtShares(r.seed.total)}</td><td className="p-3">{fmtShares(r.seriesA.total)}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] text-left dark:border-[#323238]"><th className="p-3">Round</th><th className="p-3">Pre-money</th><th className="p-3">Raised</th><th className="p-3">Post-money</th><th className="p-3">Price per share</th><th className="p-3">New shares</th><th className="p-3">Pool top-up</th></tr></thead>
          <tbody>
            <tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><td className="p-3">Seed</td><td className="p-3">{money(seedPre)}</td><td className="p-3">{money(seedRaised)}</td><td className="p-3">{money(seedPre + seedRaised)}</td><td className="p-3">${r.seed.price.toFixed(4)}</td><td className="p-3">{fmtShares(r.seed.newShares)}</td><td className="p-3">{fmtShares(r.seed.topup)}</td></tr>
            <tr><td className="p-3">Series A</td><td className="p-3">{money(aPre)}</td><td className="p-3">{money(aRaised)}</td><td className="p-3">{money(aPre + aRaised)}</td><td className="p-3">${r.seriesA.price.toFixed(4)}</td><td className="p-3">{fmtShares(r.seriesA.newShares)}</td><td className="p-3">{fmtShares(r.seriesA.topup)}</td></tr>
          </tbody>
        </table>
      </div>
      {r.seed.safeDetail.length > 0 && (
        <p className="text-sm">{r.seed.safeDetail.map((s) => `${s.name}: ${money(s.amount)} converts at $${s.price.toFixed(4)} into ${fmtShares(s.shares)} shares (${s.pct.toFixed(2)}% after Seed)`).join('. ')}.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <DlBtn text={['holder,today_pct,after_seed_pct,after_series_a_pct', ...r.rows.map((row) => `${row.name},${row.today.toFixed(2)},${row.seed.toFixed(2)},${row.a.toFixed(2)}`)].join('\n')} filename="cap-table.csv" label="Download CSV" type="text/csv" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Fully diluted throughout; the pool counts every option, granted or not. Each round price is pre-money divided by shares before the money, including converting SAFEs and the pool top-up (the pool shuffle), so new investors own exactly raised ÷ post-money. SAFEs convert at the lowest of cap price, discounted price and round price. Estimates, not legal or financial advice.</p>
    </div>
  );
}

interface SplitFactor { name: string; weight: string; a: string; b: string }
function CofounderSplitTool() {
  const [nameA, setNameA] = useState('Maya');
  const [nameB, setNameB] = useState('Leo');
  const [factors, setFactors] = useState<SplitFactor[]>([
    { name: 'The idea', weight: '5', a: '7', b: '5' },
    { name: 'Full-time commitment', weight: '20', a: '10', b: '10' },
    { name: 'Capital put in', weight: '10', a: '9', b: '3' },
    { name: 'Domain expertise', weight: '10', a: '8', b: '5' },
    { name: 'Building the product', weight: '20', a: '3', b: '10' },
    { name: 'Sales and fundraising', weight: '20', a: '9', b: '3' },
    { name: 'Risk taken or salary given up', weight: '15', a: '7', b: '8' },
  ]);
  const r = useMemo(() => {
    const totalWeight = factors.reduce((acc, f) => acc + (parseFloat(f.weight) || 0), 0);
    const rows = factors.map((f) => {
      const weight = totalWeight > 0 ? ((parseFloat(f.weight) || 0) / totalWeight) * 100 : 0;
      const a = parseFloat(f.a) || 0;
      const b = parseFloat(f.b) || 0;
      const shareA = a + b > 0 ? weight * (a / (a + b)) : weight / 2;
      return { name: f.name, weight, shareA, shareB: weight - shareA };
    });
    const totalA = rows.reduce((acc, x) => acc + x.shareA, 0);
    return { rows, totalA, totalB: 100 - totalA, totalWeight };
  }, [factors]);
  const update = (i: number, key: keyof SplitFactor, value: string) =>
    setFactors(factors.map((f, j) => (j === i ? { ...f, [key]: value } : f)));
  const verdict = Math.abs(r.totalA - 50) <= 5
    ? 'That is close to equal: many teams round it to an even split and move on.'
    : Math.abs(r.totalA - 50) <= 15
      ? 'A clear but not extreme tilt — talk through the biggest factors before signing.'
      : 'A big tilt. Make sure the lower share still motivates, and use vesting either way.';
  const summary = `Suggested split: ${nameA} ${r.totalA.toFixed(1)}% (rounded ${Math.round(r.totalA)}%), ${nameB} ${r.totalB.toFixed(1)}% (rounded ${Math.round(r.totalB)}%).`;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Founder 1 name"><input className="input-field min-h-[44px]" value={nameA} onChange={(e) => setNameA((e.target as HTMLInputElement).value)} /></Field>
        <Field label="Founder 2 name"><input className="input-field min-h-[44px]" value={nameB} onChange={(e) => setNameB((e.target as HTMLInputElement).value)} /></Field>
      </div>
      <div className="space-y-2">
        {factors.map((f, i) => (
          <div key={i} className="grid grid-cols-[1fr_90px_90px_90px] items-end gap-2">
            <Field label={i === 0 ? 'Factor' : ''}><input aria-label={`Factor ${i + 1}`} className="input-field min-h-[44px]" value={f.name} onChange={(e) => update(i, 'name', (e.target as HTMLInputElement).value)} /></Field>
            <Field label={i === 0 ? 'Weight (%)' : ''}><input aria-label={`${f.name} weight`} type="number" min={0} step="any" className="input-field min-h-[44px]" value={f.weight} onChange={(e) => update(i, 'weight', (e.target as HTMLInputElement).value)} /></Field>
            <Field label={i === 0 ? `${nameA} (0–10)` : ''}><input aria-label={`${f.name} score for ${nameA}`} type="number" min={0} max={10} step="any" className="input-field min-h-[44px]" value={f.a} onChange={(e) => update(i, 'a', (e.target as HTMLInputElement).value)} /></Field>
            <Field label={i === 0 ? `${nameB} (0–10)` : ''}><input aria-label={`${f.name} score for ${nameB}`} type="number" min={0} max={10} step="any" className="input-field min-h-[44px]" value={f.b} onChange={(e) => update(i, 'b', (e.target as HTMLInputElement).value)} /></Field>
          </div>
        ))}
      </div>
      <p className="text-sm" role="status">Suggested split: <strong>{nameA} / {nameB} {Math.round(r.totalA)} / {Math.round(r.totalB)}</strong> — {nameA} {r.totalA.toFixed(1)}%, {nameB} {r.totalB.toFixed(1)}%. {verdict}</p>
      <StatCards items={[
        [`${nameA} share`, `${r.totalA.toFixed(1)}% (rounded ${Math.round(r.totalA)}%)`],
        [`${nameB} share`, `${r.totalB.toFixed(1)}% (rounded ${Math.round(r.totalB)}%)`],
        ['Weights entered', `${r.totalWeight.toFixed(0)}%${Math.abs(r.totalWeight - 100) > 0.01 ? ' (normalised to 100%)' : ''}`],
      ]} />
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] text-left dark:border-[#323238]"><th className="p-3">Factor</th><th className="p-3">Weight</th><th className="p-3">{nameA}</th><th className="p-3">{nameB}</th></tr></thead>
          <tbody>
            {r.rows.map((row) => (
              <tr key={row.name} className="border-b border-[#e6e7ea] dark:border-[#323238]"><td className="p-3">{row.name}</td><td className="p-3">{row.weight.toFixed(1)}%</td><td className="p-3">{row.shareA.toFixed(1)}%</td><td className="p-3">{row.shareB.toFixed(1)}%</td></tr>
            ))}
            <tr><td className="p-3 font-semibold">Total</td><td className="p-3">100%</td><td className="p-3 font-semibold">{r.totalA.toFixed(1)}%</td><td className="p-3 font-semibold">{r.totalB.toFixed(1)}%</td></tr>
          </tbody>
        </table>
      </div>
      <CopyBtn text={summary} label="Copy split" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Each factor's weight is split in proportion to the two scores, then the shares add up. Equal splits are common and fine. Always use vesting — usually 4 years with a 1-year cliff — so someone who leaves early does not keep it all. A conversation aid, not legal advice: score separately, compare, talk through the gaps, then put it in writing with a lawyer.</p>
    </div>
  );
}

const COHORT_SAMPLE = [
  'user_id,event,occurred_at',
  'u01,signed_up,2026-01-03', 'u01,login,2026-02-10', 'u01,login,2026-03-08', 'u01,login,2026-05-02',
  'u02,signed_up,2026-01-05', 'u02,login,2026-02-01',
  'u03,signed_up,2026-01-09', 'u03,login,2026-03-15', 'u03,login,2026-04-20',
  'u04,signed_up,2026-01-20',
  'u05,signed_up,2026-02-02', 'u05,login,2026-03-03', 'u05,login,2026-04-03', 'u05,login,2026-05-03',
  'u06,signed_up,2026-02-11', 'u06,login,2026-03-20',
  'u07,signed_up,2026-02-18', 'u07,login,2026-04-01',
  'u08,signed_up,2026-03-04', 'u08,login,2026-04-09', 'u08,login,2026-05-09',
  'u09,signed_up,2026-03-14', 'u09,login,2026-04-14',
  'u10,signed_up,2026-03-25',
  'u11,signed_up,2026-04-06', 'u11,login,2026-05-06',
  'u12,signed_up,2026-04-19',
].join('\n');

function CohortRetentionTool() {
  const [csv, setCsv] = useState(COHORT_SAMPLE);
  const [mode, setMode] = useState('percent');
  const r = useMemo(() => {
    const byUser = new Map<string, Set<number>>();
    let rowsKept = 0;
    for (const line of csv.split('\n')) {
      const parts = line.split(',').map((p) => p.trim());
      if (parts.length < 2 || /user/i.test(parts[0])) continue;
      const dateStr = parts[parts.length - 1];
      const m = dateStr.match(/(\d{4})-(\d{2})/);
      if (!m || !parts[0]) continue;
      const monthIndex = parseInt(m[1], 10) * 12 + (parseInt(m[2], 10) - 1);
      if (!byUser.has(parts[0])) byUser.set(parts[0], new Set());
      byUser.get(parts[0])!.add(monthIndex);
      rowsKept++;
    }
    const cohorts = new Map<number, { users: number; active: Map<number, number> }>();
    let maxOffset = 0;
    for (const months of byUser.values()) {
      const signup = Math.min(...months);
      if (!cohorts.has(signup)) cohorts.set(signup, { users: 0, active: new Map() });
      const cohort = cohorts.get(signup)!;
      cohort.users++;
      for (const month of months) {
        const offset = month - signup;
        if (offset < 0) continue;
        cohort.active.set(offset, (cohort.active.get(offset) || 0) + 1);
        if (offset > maxOffset) maxOffset = offset;
      }
    }
    const sorted = [...cohorts.entries()].sort((a, b) => a[0] - b[0]);
    const lastMonth = sorted.length ? Math.max(...[...byUser.values()].flatMap((s) => [...s])) : 0;
    const monthName = (idx: number) => new Date(Math.floor(idx / 12), idx % 12, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    const rows = sorted.map(([signup, cohort]) => ({
      label: monthName(signup),
      users: cohort.users,
      cells: Array.from({ length: maxOffset + 1 }, (_, k) => (
        signup + k <= lastMonth ? (cohort.active.get(k) || 0) : null
      )),
    }));
    const average = Array.from({ length: maxOffset + 1 }, (_, k) => {
      let active = 0;
      let users = 0;
      let cohortCount = 0;
      for (const [signup, cohort] of sorted) {
        if (signup + k <= lastMonth) {
          active += cohort.active.get(k) || 0;
          users += cohort.users;
          cohortCount++;
        }
      }
      return { pct: users > 0 ? (active / users) * 100 : 0, active, users, cohortCount };
    });
    return { rows, average, maxOffset, users: byUser.size, rowsKept, cohortCount: sorted.length };
  }, [csv]);
  const cell = (active: number | null, users: number) => {
    if (active === null) return '—';
    return mode === 'percent' ? `${users > 0 ? Math.round((active / users) * 100) : 0}%` : String(active);
  };
  const m1 = r.average[1];
  const reportCsv = [
    ['cohort', 'users', ...Array.from({ length: r.maxOffset + 1 }, (_, k) => `month_${k}_pct`)].join(','),
    ...r.rows.map((row) => [row.label, row.users, ...row.cells.map((c) => (c === null ? '' : ((c / row.users) * 100).toFixed(1)))].join(',')),
    ['Average (weighted)', r.users, ...r.average.map((a) => a.pct.toFixed(1))].join(','),
  ].join('\n');
  return (
    <div className="space-y-4">
      <Field label="Event log CSV — one row per activity: user ID and a date (an event column in between is fine)">
        <textarea className="input-field font-mono text-xs" rows={10} value={csv} onChange={(e) => setCsv((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Show cells as">
          <select className="input-field min-h-[44px]" value={mode} onChange={(e) => setMode((e.target as HTMLSelectElement).value)}>
            <option value="percent">Percent of cohort</option>
            <option value="count">Active users</option>
          </select>
        </Field>
        <div className="flex items-end"><button type="button" className="btn-secondary min-h-[44px]" onClick={() => setCsv(COHORT_SAMPLE)}>Load sample data</button></div>
      </div>
      <p className="text-sm" role="status">{r.users} users in {r.cohortCount} monthly cohorts from {r.rowsKept} rows.{m1 ? <> On average <strong>{m1.pct.toFixed(1)}%</strong> were active again the month after signup (month 1, weighted by cohort size, {m1.users} users behind it).</> : null}</p>
      <StatCards items={[
        ['Users', String(r.users)],
        ['Cohorts', String(r.cohortCount)],
        ['Month 1 retention (weighted)', m1 ? `${m1.pct.toFixed(1)}%` : '—'],
        ['Latest month tracked', `Month ${r.maxOffset}`],
        ['Average at latest month', r.average[r.maxOffset] ? `${r.average[r.maxOffset].pct.toFixed(1)}% (${r.average[r.maxOffset].cohortCount} cohort${r.average[r.maxOffset].cohortCount === 1 ? '' : 's'})` : '—'],
        ['Rows read', String(r.rowsKept)],
      ]} />
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] text-left dark:border-[#323238]"><th className="p-3">Cohort</th><th className="p-3">Users</th>{Array.from({ length: r.maxOffset + 1 }, (_, k) => <th key={k} className="p-3">M{k}</th>)}</tr></thead>
          <tbody>
            {r.rows.map((row) => (
              <tr key={row.label} className="border-b border-[#e6e7ea] dark:border-[#323238]"><td className="p-3">{row.label}</td><td className="p-3">{row.users}</td>{row.cells.map((c, k) => <td key={k} className="p-3">{cell(c, row.users)}</td>)}</tr>
            ))}
            <tr><td className="p-3 font-semibold">Average (weighted)</td><td className="p-3">{r.users}</td>{r.average.map((a, k) => <td key={k} className="p-3 font-semibold">{mode === 'percent' ? `${Math.round(a.pct)}%` : a.active}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <DlBtn text={reportCsv} filename="cohort-retention.csv" label="Download CSV" type="text/csv" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">A user's signup is the first date they appear; they count once per month however many rows they have. Month 0 is the signup month. The weighted average for month k adds the active users of every cohort that has reached month k and divides by their combined size — later months rest on older cohorts only, so the end of the curve is noisier. Read on your device, never uploaded.</p>
    </div>
  );
}

function ContractorVsEmployeeTool() {
  const [salary, setSalary] = useState(150000);
  const [employerTax, setEmployerTax] = useState(8);
  const [benefitsMonthly, setBenefitsMonthly] = useState(1500);
  const [equipment, setEquipment] = useState(4000);
  const [recruiting, setRecruiting] = useState(20000);
  const [stayYears, setStayYears] = useState(3);
  const [workingDays, setWorkingDays] = useState(260);
  const [daysOff, setDaysOff] = useState(25);
  const [rampMonths, setRampMonths] = useState(3);
  const [rate, setRate] = useState(100);
  const [rateKind, setRateKind] = useState('hour');
  const [hoursPerDay, setHoursPerDay] = useState(8);
  const [billableDays, setBillableDays] = useState(220);
  const [agencyFee, setAgencyFee] = useState(0);
  const [onboardingDays, setOnboardingDays] = useState(5);
  const [engagementMonths, setEngagementMonths] = useState(12);
  const r = useMemo(() => {
    const taxes = salary * (employerTax / 100);
    const benefits = benefitsMonthly * 12;
    const recruitingYear = stayYears > 0 ? recruiting / stayYears : recruiting;
    const employeeYear = salary + taxes + benefits + equipment + recruitingYear;
    const daysWorked = Math.max(0, workingDays - daysOff);
    const rampLost = stayYears > 0 ? ((daysWorked / 12) * rampMonths * 0.5) / stayYears : 0;
    const employeeProductive = Math.max(0, daysWorked - rampLost);
    const dayRate = rateKind === 'hour' ? rate * hoursPerDay : rate;
    const engagementsPerYear = engagementMonths > 0 ? 12 / engagementMonths : 1;
    const onboardingLost = onboardingDays * engagementsPerYear;
    const contractorBase = dayRate * billableDays;
    const fee = contractorBase * (agencyFee / 100);
    const contractorYear = contractorBase + fee;
    const contractorProductive = Math.max(0, billableDays - onboardingLost);
    const employeePerDay = employeeProductive > 0 ? employeeYear / employeeProductive : 0;
    const contractorPerDay = contractorProductive > 0 ? contractorYear / contractorProductive : 0;
    const breakEvenDayRate = billableDays > 0
      ? (employeePerDay * contractorProductive) / (billableDays * (1 + agencyFee / 100))
      : 0;
    return {
      taxes, benefits, recruitingYear, employeeYear, daysWorked, rampLost, employeeProductive,
      dayRate, contractorBase, fee, contractorYear, onboardingLost, contractorProductive,
      employeePerDay, contractorPerDay, breakEvenDayRate,
      diffPct: employeePerDay > 0 ? ((contractorPerDay - employeePerDay) / employeePerDay) * 100 : 0,
    };
  }, [salary, employerTax, benefitsMonthly, equipment, recruiting, stayYears, workingDays, daysOff, rampMonths, rate, rateKind, hoursPerDay, billableDays, agencyFee, onboardingDays, engagementMonths]);
  const numField = (label: string, value: number, set: (n: number) => void) => (
    <Field label={label}><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={value} onChange={(e) => parseNum((e.target as HTMLInputElement).value, set)} /></Field>
  );
  const cheaper = r.contractorPerDay <= r.employeePerDay ? 'Contractor cheaper' : 'Employee cheaper';
  const summary = `${cheaper}: employee ${money(r.employeeYear)}/year (${money(r.employeePerDay)} per productive day), contractor ${money(r.contractorYear)}/year (${money(r.contractorPerDay)} per productive day). Break-even contractor day rate ${money(r.breakEvenDayRate)}.`;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {numField('Employee yearly salary ($)', salary, setSalary)}
        {numField('Employer taxes on salary (%)', employerTax, setEmployerTax)}
        {numField('Benefits per month ($)', benefitsMonthly, setBenefitsMonthly)}
        {numField('Equipment and software per year ($)', equipment, setEquipment)}
        {numField('Recruiting cost, paid once ($)', recruiting, setRecruiting)}
        {numField('Expected stay (years)', stayYears, setStayYears)}
        {numField('Working days a year', workingDays, setWorkingDays)}
        {numField('Paid holidays and days off', daysOff, setDaysOff)}
        {numField('Ramp-up time (months, half output)', rampMonths, setRampMonths)}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {numField('Contractor rate ($)', rate, setRate)}
        <Field label="Rate is per"><select className="input-field min-h-[44px]" value={rateKind} onChange={(e) => setRateKind((e.target as HTMLSelectElement).value)}><option value="hour">Hour</option><option value="day">Day</option></select></Field>
        {numField('Hours in a working day', hoursPerDay, setHoursPerDay)}
        {numField('Billable days a year', billableDays, setBillableDays)}
        {numField('Platform or agency fee (%)', agencyFee, setAgencyFee)}
        {numField('Onboarding days per engagement', onboardingDays, setOnboardingDays)}
        {numField('Engagement length (months)', engagementMonths, setEngagementMonths)}
      </div>
      <p className="text-sm" role="status"><strong>{cheaper}</strong> — a productive day costs about <strong>{money(r.employeePerDay)}</strong> with the employee and <strong>{money(r.contractorPerDay)}</strong> with the contractor, so the contractor is {Math.abs(r.diffPct).toFixed(0)}% {r.diffPct <= 0 ? 'cheaper' : 'dearer'}. Below <strong>{money(r.breakEvenDayRate)} a day</strong> ({money2(hoursPerDay > 0 ? r.breakEvenDayRate / hoursPerDay : 0)} an hour) the contractor costs less per day of real work.</p>
      <StatCards items={[
        ['Employee per year', money(r.employeeYear)],
        ['Contractor per year', money(r.contractorYear)],
        ['Break-even contractor day rate', money(r.breakEvenDayRate)],
        ['Employee productive days', `${r.employeeProductive.toFixed(1)} (${r.daysWorked} worked, ${r.rampLost.toFixed(1)} lost to ramp-up)`],
        ['Contractor productive days', `${r.contractorProductive.toFixed(0)} (${billableDays} billed, ${r.onboardingLost.toFixed(0)} onboarding)`],
        ['Cost per productive day', `Employee ${money(r.employeePerDay)} · Contractor ${money(r.contractorPerDay)}`],
      ]} />
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] text-left dark:border-[#323238]"><th className="p-3">Side by side, per year</th><th className="p-3">Employee</th><th className="p-3">Contractor</th></tr></thead>
          <tbody>
            {[
              ['Salary', money(salary), '—'],
              ['Employer taxes', money(r.taxes), '—'],
              ['Benefits', money(r.benefits), '—'],
              ['Equipment and software', money(equipment), '—'],
              ['Recruiting, spread over the stay', money(r.recruitingYear), '—'],
              ['Rate times billable days', '—', money(r.contractorBase)],
              ['Platform or agency fee', '—', money(r.fee)],
              ['Total cost', money(r.employeeYear), money(r.contractorYear)],
              ['Days worked or billed', String(r.daysWorked), String(billableDays)],
              ['Lost to ramp-up or onboarding', r.rampLost.toFixed(1), r.onboardingLost.toFixed(0)],
              ['Productive days', r.employeeProductive.toFixed(1), r.contractorProductive.toFixed(0)],
              ['Per productive day', money(r.employeePerDay), money(r.contractorPerDay)],
              ['Per productive hour', money2(hoursPerDay > 0 ? r.employeePerDay / hoursPerDay : 0), money2(hoursPerDay > 0 ? r.contractorPerDay / hoursPerDay : 0)],
            ].map(([label, emp, con]) => (
              <tr key={label} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]"><td className="p-3">{label}</td><td className="p-3">{emp}</td><td className="p-3">{con}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <CopyBtn text={summary} label="Copy result" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Recruiting and ramp-up are spread over the expected stay; contractor onboarding repeats with each engagement. Tax and benefit figures are rough — check real rates with your payroll provider. Misclassification rules differ by country: if a contractor works like an employee, a tax authority can treat them as one, and IP usually belongs to a contractor unless a signed contract assigns it. An estimate, not legal or tax advice.</p>
    </div>
  );
}

function ConvertibleNoteTool() {
  const [principal, setPrincipal] = useState(250000);
  const [interestRate, setInterestRate] = useState(6);
  const [interestKind, setInterestKind] = useState('simple');
  const [yearsToConversion, setYearsToConversion] = useState(1.5);
  const [yearsToMaturity, setYearsToMaturity] = useState(2);
  const [cap, setCap] = useState(6000000);
  const [discount, setDiscount] = useState(20);
  const [preMoney, setPreMoney] = useState(12000000);
  const [sharesBefore, setSharesBefore] = useState(10000000);
  const [newMoney, setNewMoney] = useState(3000000);
  const r = useMemo(() => {
    const accrue = (years: number) => interestKind === 'compound'
      ? principal * Math.pow(1 + interestRate / 100, years)
      : principal * (1 + (interestRate / 100) * years);
    const converting = accrue(yearsToConversion);
    const interest = converting - principal;
    const roundPrice = sharesBefore > 0 ? preMoney / sharesBefore : 0;
    const capPrice = cap > 0 && sharesBefore > 0 ? cap / sharesBefore : null;
    const discountedPrice = discount > 0 ? roundPrice * (1 - discount / 100) : null;
    const candidates: [string, number][] = [['Round price', roundPrice]];
    if (capPrice !== null) candidates.push(['Cap price', capPrice]);
    if (discountedPrice !== null) candidates.push(['Discounted price', discountedPrice]);
    const [winner, conversionPrice] = candidates.reduce((best, c) => (c[1] > 0 && c[1] < best[1] ? c : best), candidates[0]);
    const noteShares = conversionPrice > 0 ? converting / conversionPrice : 0;
    const newShares = roundPrice > 0 ? newMoney / roundPrice : 0;
    const totalShares = sharesBefore + noteShares + newShares;
    const maturityDebt = accrue(yearsToMaturity);
    return {
      converting, interest, roundPrice, capPrice, discountedPrice, winner, conversionPrice,
      noteShares, newShares, totalShares,
      notePct: totalShares > 0 ? (noteShares / totalShares) * 100 : 0,
      existingPct: totalShares > 0 ? (sharesBefore / totalShares) * 100 : 0,
      newPct: totalShares > 0 ? (newShares / totalShares) * 100 : 0,
      worth: noteShares * roundPrice,
      multiple: principal > 0 ? (noteShares * roundPrice) / principal : 0,
      postMoney: preMoney + converting + newMoney,
      maturityDebt,
      maturityCapShares: capPrice && capPrice > 0 ? maturityDebt / capPrice : null,
      priceRows: candidates.map(([name, price]) => ({ name, price, shares: price > 0 ? converting / price : 0 })),
    };
  }, [principal, interestRate, interestKind, yearsToConversion, yearsToMaturity, cap, discount, preMoney, sharesBefore, newMoney]);
  const fmtShares = (n: number) => Math.round(n).toLocaleString('en-US');
  const numField = (label: string, value: number, set: (n: number) => void) => (
    <Field label={label}><input type="number" min={0} step="any" className="input-field min-h-[44px]" value={value} onChange={(e) => parseNum((e.target as HTMLInputElement).value, set)} /></Field>
  );
  const summary = `Convertible note: ${money(principal)} plus ${money(r.interest)} interest converts at $${r.conversionPrice.toFixed(4)} (${r.winner.toLowerCase()}) into ${fmtShares(r.noteShares)} shares, ${r.notePct.toFixed(2)}% after the round, worth ${money(r.worth)} at the round price.`;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {numField('Note principal ($)', principal, setPrincipal)}
        {numField('Interest rate per year (%)', interestRate, setInterestRate)}
        <Field label="Interest"><select className="input-field min-h-[44px]" value={interestKind} onChange={(e) => setInterestKind((e.target as HTMLSelectElement).value)}><option value="simple">Simple</option><option value="compound">Compounded yearly</option></select></Field>
        {numField('Years from issue to conversion', yearsToConversion, setYearsToConversion)}
        {numField('Years from issue to maturity', yearsToMaturity, setYearsToMaturity)}
        {numField('Valuation cap ($, 0 = no cap)', cap, setCap)}
        {numField('Discount (%, 0 = none)', discount, setDiscount)}
        {numField('Round pre-money valuation ($)', preMoney, setPreMoney)}
        {numField('Fully diluted shares before the round', sharesBefore, setSharesBefore)}
        {numField('New money in the round ($)', newMoney, setNewMoney)}
      </div>
      <p className="text-sm" role="status">{r.winner} applies — the note converts into <strong>{fmtShares(r.noteShares)} shares</strong>. {money(principal)} plus {money(r.interest)} of interest over {yearsToConversion} years converts at <strong>${r.conversionPrice.toFixed(4)} a share</strong> against a round price of ${r.roundPrice.toFixed(4)}. The note holder owns <strong>{r.notePct.toFixed(2)}%</strong> after the round.</p>
      <StatCards items={[
        ['Conversion price', `$${r.conversionPrice.toFixed(4)} (${r.winner.toLowerCase()})`],
        ['Accrued interest', `${money(r.interest)} — ${money(r.converting)} converts`],
        ['Ownership after the round', `${r.notePct.toFixed(2)}% fully diluted`],
        ['Worth at the round price', `${money(r.worth)} (${r.multiple.toFixed(2)}× the principal)`],
        ['Existing holders after', `${r.existingPct.toFixed(2)}%`],
        ['New investors after', `${r.newPct.toFixed(2)}%`],
      ]} />
      <div className="overflow-x-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] text-left dark:border-[#323238]"><th className="p-3">Price</th><th className="p-3">Per share</th><th className="p-3">Shares for the note</th></tr></thead>
          <tbody>{r.priceRows.map((row) => (
            <tr key={row.name} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]"><td className="p-3">{row.name}{row.name === r.winner ? ' — applies' : ''}</td><td className="p-3">${row.price.toFixed(4)}</td><td className="p-3">{fmtShares(row.shares)}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <p className="text-sm">Maturity case: if no priced round closes by maturity ({yearsToMaturity} years from issue), the note is a debt of <strong>{money(r.maturityDebt)}</strong> (principal plus interest). The holder can usually ask for repayment, agree to extend, or convert at a set valuation{r.maturityCapShares ? <> — at the cap that would be about {fmtShares(r.maturityCapShares)} shares</> : null}. Your note's wording decides.</p>
      <CopyBtn text={summary} label="Copy result" />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Interest converts with the principal. The cap price is the cap divided by shares before the round; the round price is pre-money divided by the same shares, and the note's shares come on top (post-money about {money(r.postMoney)}). Some term sheets count the note in the pre-money instead, which lowers the price for everyone. A SAFE is not debt — no interest, no maturity. Estimates, not legal or financial advice.</p>
    </div>
  );
}


/* ---------------- Batch 112: brokefounder pack part 6 ---------------- */

function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  const src = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); cell = ''; if (row.some((c) => c.trim() !== '')) rows.push(row); row = []; }
    else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}
function toCsvText(rows: string[][]): string {
  return rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(',')).join('\n');
}
function csvNum(v: string): number {
  let s = (v || '').trim();
  if (!s) return NaN;
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  s = s.replace(/[$€£¥\s]/g, '').replace(/%$/, '');
  if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? (neg ? -n : n) : NaN;
}
const inputCls = 'input-field min-h-[44px] w-full';
const tableWrapCls = 'overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]';
const thCls = 'p-3 text-left text-xs font-semibold';
const tdCls = 'p-3 tabular-nums';

/* ---------------- Cookie Banner Generator ---------------- */

function CookieBannerTool() {
  const [position, setPosition] = useState('bar');
  const [bg, setBg] = useState('#ffffff');
  const [fg, setFg] = useState('#1f2328');
  const [btn, setBtn] = useState('#2340e0');
  const [btnText, setBtnText] = useState('#ffffff');
  const [title, setTitle] = useState('We use cookies');
  const [message, setMessage] = useState('We use necessary cookies to make this site work. With your consent, we also use analytics cookies to improve the site and marketing cookies to measure our ads. You can change your choice at any time.');
  const [policyText, setPolicyText] = useState('Cookie policy');
  const [policyUrl, setPolicyUrl] = useState('/privacy');
  const [acceptText, setAcceptText] = useState('Accept all');
  const [rejectText, setRejectText] = useState('Reject all');
  const [prefsText, setPrefsText] = useState('Preferences');
  const [saveText, setSaveText] = useState('Save choices');
  const [cats, setCats] = useState<Record<string, boolean>>({ analytics: true, marketing: true, preferences: false });
  const [months, setMonths] = useState(6);
  const [cookieName, setCookieName] = useState('cookie_consent');
  const [reopen, setReopen] = useState(true);
  const [consentMode, setConsentMode] = useState(true);
  const [previewState, setPreviewState] = useState<'banner' | 'prefs' | 'done'>('banner');
  const [choice, setChoice] = useState<Record<string, boolean>>({ analytics: false, marketing: false, preferences: false });

  const activeCats = Object.keys(cats).filter((c) => cats[c]);
  const maxAge = Math.round(months * 30.44 * 24 * 3600);
  const safeName = /^[A-Za-z0-9_-]+$/.test(cookieName) ? cookieName : 'cookie_consent';

  const snippet = useMemo(() => {
    const catRows = activeCats.map((c) =>
      '      <label style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" data-ccb-cat="' + c + '" style="width:18px;height:18px;margin-top:2px"><span><strong style="text-transform:capitalize">' + c + ' cookies</strong><br><small style="opacity:.8">Scripts marked data-category="' + c + '" run only if this is on.</small></span></label>'
    ).join('\n');
    const lines = [
      '<!-- Cookie consent banner: no third parties, nothing loaded from elsewhere. -->',
      '<!-- Paste before your analytics/tag scripts. Give optional scripts type="text/plain" data-category="analytics" (or marketing, preferences). -->',
      '<div id="ccb" role="dialog" aria-label="' + title.replace(/"/g, '&quot;') + '" hidden style="position:fixed;z-index:2147483000;font:14px/1.5 system-ui,sans-serif;' +
        (position === 'bar' ? 'left:0;right:0;bottom:0' : position === 'left' ? 'left:16px;bottom:16px;width:min(400px,calc(100vw - 32px))' : position === 'right' ? 'right:16px;bottom:16px;width:min(400px,calc(100vw - 32px))' : 'inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.5)') + '">',
      '  <div style="background:' + bg + ';color:' + fg + ';padding:18px 20px;border:1px solid rgba(127,127,127,.35);border-radius:' + (position === 'bar' ? '0' : '12px') + ';box-shadow:0 8px 28px rgba(0,0,0,.18);max-height:calc(100vh - 32px);overflow:auto;' + (position === 'center' ? 'width:min(480px,100%)' : '') + '">',
      title ? '    <p style="margin:0 0 4px;font-size:16px;font-weight:700">' + title + '</p>' : '',
      '    <p style="margin:0">' + message + ' <a href="' + policyUrl + '" style="color:inherit;text-decoration:underline">' + policyText + '</a></p>',
      '    <div id="ccb-prefs" hidden style="display:grid;gap:10px;margin-top:14px">',
      '      <label style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" checked disabled style="width:18px;height:18px;margin-top:2px"><span><strong>Necessary</strong><br><small style="opacity:.8">Always on. Needed for the site to work.</small></span></label>',
      catRows,
      '    </div>',
      '    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">',
      '      <button id="ccb-accept" style="flex:1 1 0;min-width:110px;min-height:44px;padding:8px 14px;border:2px solid ' + btn + ';border-radius:8px;background:' + btn + ';color:' + btnText + ';font:inherit;font-weight:600;cursor:pointer">' + acceptText + '</button>',
      '      <button id="ccb-reject" style="flex:1 1 0;min-width:110px;min-height:44px;padding:8px 14px;border:2px solid ' + btn + ';border-radius:8px;background:' + btn + ';color:' + btnText + ';font:inherit;font-weight:600;cursor:pointer">' + rejectText + '</button>',
      '      <button id="ccb-show-prefs" style="flex:1 1 0;min-width:110px;min-height:44px;padding:8px 14px;border:2px solid currentColor;border-radius:8px;background:transparent;color:' + fg + ';font:inherit;font-weight:600;cursor:pointer">' + prefsText + '</button>',
      '      <button id="ccb-save" hidden style="flex:1 1 0;min-width:110px;min-height:44px;padding:8px 14px;border:2px solid ' + btn + ';border-radius:8px;background:' + btn + ';color:' + btnText + ';font:inherit;font-weight:600;cursor:pointer">' + saveText + '</button>',
      '    </div>',
      '  </div>',
      '</div>',
      reopen ? '<button id="ccb-reopen" hidden style="position:fixed;z-index:2147482999;bottom:16px;' + (position === 'left' ? 'left:16px' : 'right:16px') + ';padding:8px 14px;border:1px solid rgba(127,127,127,.5);border-radius:999px;background:' + bg + ';color:' + fg + ';font:13px system-ui,sans-serif;cursor:pointer">Cookie settings</button>' : '',
      '<script>',
      '(function () {',
      '  var NAME = "' + safeName + '", MAX_AGE = ' + maxAge + '; // ' + months + ' months',
      '  var CATS = ' + JSON.stringify(activeCats) + ';',
      consentMode ? '  window.dataLayer = window.dataLayer || [];\n  function gtag(){ dataLayer.push(arguments); }\n  gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied", functionality_storage: "denied" });' : '',
      '  function read() { var m = document.cookie.match(new RegExp("(?:^|; )" + NAME + "=([^;]*)")); try { return m ? JSON.parse(decodeURIComponent(m[1])) : null; } catch (e) { return null; } }',
      '  function apply(choice) {',
      '    document.querySelectorAll(\'script[type="text/plain"][data-category]\').forEach(function (s) {',
      '      if (!choice[s.dataset.category]) return;',
      '      var n = document.createElement("script");',
      '      if (s.src) n.src = s.src; else n.textContent = s.textContent;',
      '      document.head.appendChild(n); s.remove();',
      '    });',
      consentMode ? '    gtag("consent", "update", { analytics_storage: choice.analytics ? "granted" : "denied", ad_storage: choice.marketing ? "granted" : "denied", ad_user_data: choice.marketing ? "granted" : "denied", ad_personalization: choice.marketing ? "granted" : "denied", functionality_storage: choice.preferences ? "granted" : "denied" });' : '',
      '  }',
      '  function save(choice) { document.cookie = NAME + "=" + encodeURIComponent(JSON.stringify(choice)) + "; max-age=" + MAX_AGE + "; path=/; SameSite=Lax"; apply(choice); hide(); }',
      '  var box = document.getElementById("ccb");',
      reopen ? '  var reopenBtn = document.getElementById("ccb-reopen");' : '',
      '  function hide() { box.hidden = true;' + (reopen ? ' reopenBtn.hidden = false;' : '') + ' }',
      '  function show() { box.hidden = false;' + (reopen ? ' reopenBtn.hidden = true;' : '') + ' }',
      '  document.getElementById("ccb-accept").onclick = function () { var c = {}; CATS.forEach(function (k) { c[k] = true; }); save(c); };',
      '  document.getElementById("ccb-reject").onclick = function () { var c = {}; CATS.forEach(function (k) { c[k] = false; }); save(c); };',
      '  document.getElementById("ccb-show-prefs").onclick = function () { document.getElementById("ccb-prefs").hidden = false; document.getElementById("ccb-save").hidden = false; this.hidden = true; };',
      '  document.getElementById("ccb-save").onclick = function () { var c = {}; document.querySelectorAll("[data-ccb-cat]").forEach(function (i) { c[i.dataset.ccbCat] = i.checked; }); save(c); };',
      reopen ? '  reopenBtn.onclick = show;' : '',
      '  var existing = read();',
      '  if (existing) { apply(existing);' + (reopen ? ' reopenBtn.hidden = false;' : '') + ' } else show();',
      '})();',
      '<' + '/script>',
    ];
    return lines.filter((l) => l !== '').join('\n');
  }, [position, bg, fg, btn, btnText, title, message, policyText, policyUrl, acceptText, rejectText, prefsText, saveText, activeCats.join(','), months, safeName, reopen, consentMode]);

  const decide = (c: Record<string, boolean>) => { setChoice(c); setPreviewState('done'); };
  const allOn = Object.fromEntries(activeCats.map((c) => [c, true]));
  const allOff = Object.fromEntries(activeCats.map((c) => [c, false]));

  return (
    <div className="space-y-4">
      <p className="text-sm">Design a cookie consent banner, preview it live, and copy one small snippet of HTML, CSS and JavaScript. No account, no external script, no tracking. Accept and reject always look the same and sit side by side — European regulators expect refusing to be as easy as accepting.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Position">
          <select className={inputCls} value={position} onChange={(e) => setPosition(e.target.value)}>
            <option value="bar">Bottom bar</option><option value="left">Bottom left</option><option value="right">Bottom right</option><option value="center">Center</option>
          </select>
        </Field>
        <Field label="Remember the choice for (months)"><input type="number" className={inputCls} value={months} onChange={(e) => parseNum(e.target.value, setMonths)} /></Field>
        <Field label="Background"><input type="color" className={inputCls} value={bg} onChange={(e) => setBg(e.target.value)} /></Field>
        <Field label="Text"><input type="color" className={inputCls} value={fg} onChange={(e) => setFg(e.target.value)} /></Field>
        <Field label="Buttons"><input type="color" className={inputCls} value={btn} onChange={(e) => setBtn(e.target.value)} /></Field>
        <Field label="Button text"><input type="color" className={inputCls} value={btnText} onChange={(e) => setBtnText(e.target.value)} /></Field>
        <Field label="Title (optional)"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Cookie name"><input className={inputCls} value={cookieName} onChange={(e) => setCookieName(e.target.value)} /></Field>
      </div>
      <Field label="Message — say what each kind of cookie is for, in plain words">
        <textarea rows={3} className={inputCls} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Policy link text"><input className={inputCls} value={policyText} onChange={(e) => setPolicyText(e.target.value)} /></Field>
        <Field label="Policy link"><input className={inputCls} value={policyUrl} onChange={(e) => setPolicyUrl(e.target.value)} /></Field>
        <Field label="Accept button"><input className={inputCls} value={acceptText} onChange={(e) => setAcceptText(e.target.value)} /></Field>
        <Field label="Reject button"><input className={inputCls} value={rejectText} onChange={(e) => setRejectText(e.target.value)} /></Field>
        <Field label="Preferences button"><input className={inputCls} value={prefsText} onChange={(e) => setPrefsText(e.target.value)} /></Field>
        <Field label="Save button"><input className={inputCls} value={saveText} onChange={(e) => setSaveText(e.target.value)} /></Field>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {['analytics', 'marketing', 'preferences'].map((c) => (
          <label key={c} className="flex min-h-[44px] items-center gap-2 text-sm capitalize">
            <input type="checkbox" className="h-5 w-5" checked={!!cats[c]} onChange={(e) => setCats({ ...cats, [c]: e.target.checked })} />
            {c} cookies
          </label>
        ))}
        <label className="flex min-h-[44px] items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={reopen} onChange={(e) => setReopen(e.target.checked)} />
          Show a Cookie settings button after a choice
        </label>
        <label className="flex min-h-[44px] items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={consentMode} onChange={(e) => setConsentMode(e.target.checked)} />
          Send Google consent mode v2 signals
        </label>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Live preview — try the buttons; nothing is saved here</span>
        <div className="relative min-h-[220px] overflow-hidden rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 dark:border-[#323238] dark:bg-[#161618]">
          <p className="text-sm text-[#7b7f8a]">Your page content sits behind the banner.</p>
          {previewState !== 'done' ? (
            <div style={{ background: bg, color: fg, borderRadius: position === 'bar' ? 0 : 12, width: position === 'bar' || position === 'center' ? '100%' : 'min(400px,100%)', marginLeft: position === 'right' ? 'auto' : undefined, marginTop: 24 }} className="border border-black/10 p-5 shadow-lg">
              {title && <p className="mb-1 text-base font-bold">{title}</p>}
              <p className="text-sm">{message} <a href={policyUrl} onClick={(e) => e.preventDefault()} className="underline">{policyText}</a></p>
              {previewState === 'prefs' && (
                <div className="mt-3 grid gap-2 text-sm">
                  <label className="flex items-start gap-2"><input type="checkbox" checked disabled className="mt-0.5 h-5 w-5" /><span><strong>Necessary</strong> — always on</span></label>
                  {activeCats.map((c) => (
                    <label key={c} className="flex items-start gap-2 capitalize"><input type="checkbox" className="mt-0.5 h-5 w-5" checked={!!choice[c]} onChange={(e) => setChoice({ ...choice, [c]: e.target.checked })} /><span><strong>{c} cookies</strong></span></label>
                  ))}
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => decide(allOn)} style={{ background: btn, color: btnText, borderColor: btn }} className="min-h-[44px] flex-1 rounded-lg border-2 px-3 font-semibold">{acceptText}</button>
                <button type="button" onClick={() => decide(allOff)} style={{ background: btn, color: btnText, borderColor: btn }} className="min-h-[44px] flex-1 rounded-lg border-2 px-3 font-semibold">{rejectText}</button>
                {previewState === 'banner'
                  ? <button type="button" onClick={() => setPreviewState('prefs')} style={{ color: fg }} className="min-h-[44px] flex-1 rounded-lg border-2 border-current px-3 font-semibold">{prefsText}</button>
                  : <button type="button" onClick={() => decide(choice)} style={{ background: btn, color: btnText, borderColor: btn }} className="min-h-[44px] flex-1 rounded-lg border-2 px-3 font-semibold">{saveText}</button>}
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-2 text-sm">
              <p>Choice saved in cookie <strong>{safeName}</strong> for {months} months. Scripts allowed to run: <strong>{activeCats.filter((c) => choice[c]).join(', ') || 'none — necessary only'}</strong>.</p>
              {consentMode && <p>Google consent signal: analytics_storage {choice.analytics ? 'granted' : 'denied'}, ad_storage {choice.marketing ? 'granted' : 'denied'}.</p>}
              <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setPreviewState('banner'); setChoice(allOff); }}>Start over</button>
            </div>
          )}
        </div>
      </div>
      <Output label="Your banner snippet — paste before your analytics or tag scripts" text={snippet} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={snippet} label="Copy snippet" />
        <DlBtn text={snippet} filename="cookie-banner.html" label="Download cookie-banner.html" type="text/html" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Six months is common, and what France's CNIL recommends. Give optional scripts type="text/plain" and data-category="analytics" (or marketing, preferences) and the snippet activates only the ones the visitor allowed. This is a starting point, not legal advice.</p>
    </div>
  );
}

/* ---------------- Cost per Hire Calculator ---------------- */

type HireChannel = { name: string; mode: string; amount: number; hires: number };
function CostPerHireTool() {
  const [salary, setSalary] = useState(95000);
  const [channels, setChannels] = useState<HireChannel[]>([
    { name: 'LinkedIn job ads', mode: 'total', amount: 3600, hires: 2 },
    { name: 'Recruiting agency', mode: 'pct', amount: 20, hires: 1 },
    { name: 'Employee referrals', mode: 'per', amount: 2000, hires: 2 },
    { name: 'Careers page', mode: 'total', amount: 0, hires: 1 },
  ]);
  const [software, setSoftware] = useState(2400);
  const [checks, setChecks] = useState(300);
  const [travel, setTravel] = useState(1800);
  const [otherExt, setOtherExt] = useState(0);
  const [recHours, setRecHours] = useState(120);
  const [recRate, setRecRate] = useState(75);
  const [intHours, setIntHours] = useState(180);
  const [intRate, setIntRate] = useState(70);
  const [onboardPer, setOnboardPer] = useState(1500);

  const spendOf = (c: HireChannel) => c.mode === 'pct' ? (salary * c.amount / 100) * c.hires : c.mode === 'per' ? c.amount * c.hires : c.amount;
  const hires = channels.reduce((a, c) => a + c.hires, 0);
  const channelSpend = channels.reduce((a, c) => a + spendOf(c), 0);
  const external = channelSpend + software + checks + travel + otherExt;
  const recruiter = recHours * recRate, interviewer = intHours * intRate, onboarding = onboardPer * hires;
  const internal = recruiter + interviewer + onboarding;
  const total = external + internal;
  const perHire = hires > 0 ? total / hires : 0;
  const share = salary > 0 ? (perHire / salary) * 100 : 0;
  const sharedPer = hires > 0 ? (total - channelSpend) / hires : 0;
  const verdict = share < 10 ? 'Lean' : share <= 20 ? 'Moderate' : 'Expensive';
  const breakdown: [string, number][] = [
    ['Sourcing channels', channelSpend], ['Interviewer time (internal)', interviewer],
    ['Recruiter time (internal)', recruiter], ['Onboarding (internal)', onboarding],
    ['Recruiting software', software], ['Travel and relocation', travel],
    ['Background checks', checks], ['Other external', otherExt],
  ].filter(([, v]) => v > 0) as [string, number][];
  const summary = 'Cost per hire: ' + money(perHire) + ' — ' + hires + ' hires cost ' + money(total) + ' in total (' + money(external) + ' external, ' + money(internal) + ' internal), ' + share.toFixed(1) + '% of a ' + money(salary) + ' first-year salary (' + verdict.toLowerCase() + ').';
  const csv = toCsvText([['Channel', 'Hires', 'Spend', 'Per hire', 'With shared costs'],
    ...channels.map((c) => [c.name, String(c.hires), String(Math.round(spendOf(c))), c.hires ? String(Math.round(spendOf(c) / c.hires)) : '', c.hires ? String(Math.round(spendOf(c) / c.hires + sharedPer)) : ''])]);

  const upd = (i: number, patch: Partial<HireChannel>) => setChannels(channels.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  return (
    <div className="space-y-4">
      <p className="text-sm">What does each new hire really cost you? Add what you spent on channels, tools and team time over a period to see the cost per hire and which channels earn their keep. Every amount covers the same period, like a quarter or a year.</p>
      <StatCards items={[
        ['Cost per hire (' + verdict + ')', money(perHire)],
        ['Total hiring cost', money(total)],
        ['Share of first-year salary', share.toFixed(1) + '% of ' + money(salary)],
        ['External per hire', money(hires ? external / hires : 0)],
        ['Internal per hire', money(hires ? internal / hires : 0)],
        ['Hires in period', String(hires)],
      ]} />
      <p className="text-sm">{summary}</p>
      <Field label="Average first-year salary ($)"><input type="number" className={inputCls} value={salary} onChange={(e) => parseNum(e.target.value, setSalary)} /></Field>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Sourcing channels — agencies usually charge a % of salary; referral bonuses are per hire; add free channels too</span>
        <div className="space-y-2">
          {channels.map((c, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              <input aria-label="Channel name" className={inputCls} value={c.name} onChange={(e) => upd(i, { name: e.target.value })} />
              <select aria-label="Paid as" className={inputCls} value={c.mode} onChange={(e) => upd(i, { mode: e.target.value })}>
                <option value="total">Total spend $</option><option value="per">Per hire $</option><option value="pct">% of salary</option>
              </select>
              <input aria-label="Amount" type="number" className={inputCls} value={c.amount} onChange={(e) => parseNum(e.target.value, (n) => upd(i, { amount: n }))} />
              <input aria-label="Hires" type="number" className={inputCls} value={c.hires} onChange={(e) => parseNum(e.target.value, (n) => upd(i, { hires: n }))} />
              <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setChannels(channels.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
        </div>
        <button type="button" className="btn-secondary mt-2 min-h-[44px]" onClick={() => setChannels([...channels, { name: 'New channel', mode: 'total', amount: 0, hires: 0 }])}>Add a channel</button>
      </div>
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className={thCls}>Channel</th><th className={thCls}>Hires</th><th className={thCls}>Spend</th><th className={thCls}>Per hire</th><th className={thCls}>With shared costs</th></tr></thead>
          <tbody>{channels.map((c, i) => (
            <tr key={i} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
              <td className={tdCls}>{c.name}</td><td className={tdCls}>{c.hires}</td><td className={tdCls}>{money(spendOf(c))}</td>
              <td className={tdCls}>{c.hires ? money(spendOf(c) / c.hires) : '—'}</td>
              <td className={tdCls}>{c.hires ? money(spendOf(c) / c.hires + sharedPer) : '—'}</td>
            </tr>))}</tbody>
        </table>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Shared costs ({money(sharedPer)} per hire) are everything that is not channel spend — software, checks, travel, other and team time — spread evenly over every hire.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Recruiting software ($)"><input type="number" className={inputCls} value={software} onChange={(e) => parseNum(e.target.value, setSoftware)} /></Field>
        <Field label="Background checks ($)"><input type="number" className={inputCls} value={checks} onChange={(e) => parseNum(e.target.value, setChecks)} /></Field>
        <Field label="Travel and relocation ($)"><input type="number" className={inputCls} value={travel} onChange={(e) => parseNum(e.target.value, setTravel)} /></Field>
        <Field label="Other external ($)"><input type="number" className={inputCls} value={otherExt} onChange={(e) => parseNum(e.target.value, setOtherExt)} /></Field>
        <Field label="Recruiter hours"><input type="number" className={inputCls} value={recHours} onChange={(e) => parseNum(e.target.value, setRecHours)} /></Field>
        <Field label="Recruiter cost an hour ($)"><input type="number" className={inputCls} value={recRate} onChange={(e) => parseNum(e.target.value, setRecRate)} /></Field>
        <Field label="Interviewer hours"><input type="number" className={inputCls} value={intHours} onChange={(e) => parseNum(e.target.value, setIntHours)} /></Field>
        <Field label="Interviewer cost an hour ($)"><input type="number" className={inputCls} value={intRate} onChange={(e) => parseNum(e.target.value, setIntRate)} /></Field>
        <Field label="Onboarding, per hire ($)"><input type="number" className={inputCls} value={onboardPer} onChange={(e) => parseNum(e.target.value, setOnboardPer)} /></Field>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Where the money goes</span>
        <div className="space-y-1.5">
          {breakdown.map(([k, v]) => (
            <div key={k} className="flex items-center gap-3 text-sm">
              <span className="w-52 shrink-0">{k}</span>
              <span className="h-3 rounded bg-[#3a95f5]" style={{ width: Math.max(2, total ? (v / total) * 40 : 0) + '%' }} />
              <span className="tabular-nums">{money(v)}, {total ? Math.round((v / total) * 100) : 0}%</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <DlBtn text={csv} filename="cost-per-hire.csv" label="Download CSV" type="text/csv" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Under 10% of first-year salary is lean, 10–20% moderate, over 20% expensive — about what an agency charges. Cost per hire is external plus internal costs divided by hires, the ANSI/SHRM formula. Internal cost an hour is pay plus overhead, divided by hours worked.</p>
    </div>
  );
}

/* ---------------- CSP Header Builder ---------------- */

function CspTool() {
  const [feat, setFeat] = useState<Record<string, boolean>>({ own: true, gtm: true, ga: true, stripe: true, youtube: true, fonts: true, dataImg: true, strictDynamic: false, unsafeEval: false, inlineStyles: true, upgrade: true, reportOnly: true });
  const [inlineScripts, setInlineScripts] = useState('nonce');
  const [imgHosts, setImgHosts] = useState('images.example.com');
  const [apiHosts, setApiHosts] = useState('api.example.com');
  const [frameHosts, setFrameHosts] = useState('');
  const [frameAncestors, setFrameAncestors] = useState("'self'");
  const [reportUri, setReportUri] = useState('https://example.com/csp-reports');
  const [extra, setExtra] = useState('');
  const [format, setFormat] = useState('header');
  const [paste, setPaste] = useState('');

  const hosts = (s: string, scheme = 'https://') => s.split(/[,\s]+/).map((h) => h.trim()).filter(Boolean).map((h) => (/^https?:\/\//.test(h) ? h : scheme + h));
  const directives: [string, string[]][] = [];
  const add = (name: string, srcs: string[]) => { const u = [...new Set(srcs.filter(Boolean))]; if (u.length) directives.push([name, u]); };
  const script: string[] = [], style: string[] = [], img: string[] = [], font: string[] = [], connect: string[] = [], frame: string[] = [];
  if (feat.own) { script.push("'self'"); style.push("'self'"); img.push("'self'"); font.push("'self'"); connect.push("'self'"); frame.push("'self'"); }
  if (inlineScripts === 'nonce') script.push("'nonce-{RANDOM}'");
  if (inlineScripts === 'hashes') script.push("'sha256-REPLACE_WITH_YOUR_HASH'");
  if (inlineScripts === 'unsafe') script.push("'unsafe-inline'");
  if (feat.strictDynamic) script.push("'strict-dynamic'");
  if (feat.unsafeEval) script.push("'unsafe-eval'");
  if (feat.gtm) { script.push('https://www.googletagmanager.com'); img.push('https://www.googletagmanager.com'); connect.push('https://*.googletagmanager.com'); }
  if (feat.ga) { script.push('https://*.googletagmanager.com'); img.push('https://*.google-analytics.com', 'https://*.googletagmanager.com'); connect.push('https://*.google-analytics.com', 'https://*.analytics.google.com'); }
  if (feat.stripe) { script.push('https://js.stripe.com', 'https://*.js.stripe.com', 'https://maps.googleapis.com'); connect.push('https://api.stripe.com', 'https://maps.googleapis.com'); frame.push('https://js.stripe.com', 'https://*.js.stripe.com', 'https://hooks.stripe.com'); }
  if (feat.youtube) frame.push('https://www.youtube.com', 'https://www.youtube-nocookie.com');
  if (feat.fonts) { style.push('https://fonts.googleapis.com'); font.push('https://fonts.gstatic.com'); }
  if (feat.inlineStyles) style.push("'unsafe-inline'");
  if (feat.dataImg) img.push('data:');
  img.push(...hosts(imgHosts));
  const api = hosts(apiHosts);
  connect.push(...api, ...api.map((h) => h.replace('https://', 'wss://')));
  frame.push(...hosts(frameHosts));
  add('default-src', ["'self'"]);
  add('script-src', script); add('style-src', style); add('img-src', img);
  add('font-src', font); add('connect-src', connect); add('frame-src', frame);
  add('object-src', ["'none'"]); add('base-uri', ["'self'"]); add('form-action', ["'self'"]);
  if (frameAncestors) add('frame-ancestors', [frameAncestors]);
  if (extra.trim()) {
    for (const part of extra.split(';')) {
      const bits = part.trim().split(/\s+/).filter(Boolean);
      if (bits.length > 1) {
        const existing = directives.find(([n]) => n === bits[0]);
        if (existing) existing[1] = [...new Set([...existing[1], ...bits.slice(1)])];
        else directives.push([bits[0], bits.slice(1)]);
      }
    }
  }
  let policy = directives.map(([n, s]) => n + ' ' + s.join(' ')).join('; ');
  if (feat.upgrade) policy += '; upgrade-insecure-requests';
  if (reportUri.trim()) policy += '; report-uri ' + reportUri.trim() + '; report-to csp-endpoint';
  const headerName = feat.reportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy';
  const formats: Record<string, string> = {
    header: headerName + ': ' + policy + (reportUri.trim() ? '\nReporting-Endpoints: csp-endpoint="' + reportUri.trim() + '"' : ''),
    nginx: 'add_header ' + headerName + ' "' + policy + '" always;',
    apache: 'Header set ' + headerName + ' "' + policy + '"',
    netlify: '/*\n  ' + headerName + ': ' + policy,
    vercel: JSON.stringify({ headers: [{ source: '/(.*)', headers: [{ key: headerName, value: policy }] }] }, null, 2),
    cloudflare: 'addEventListener("fetch", (event) => {\n  event.respondWith((async () => {\n    const res = await fetch(event.request);\n    const headers = new Headers(res.headers);\n    headers.set("' + headerName + '", ' + JSON.stringify(policy) + ');\n    return new Response(res.body, { ...res, headers });\n  })());\n});',
    meta: '<meta http-equiv="Content-Security-Policy" content="' + policy.replace(/"/g, '&quot;') + '">',
  };
  const notes: string[] = [];
  if (inlineScripts === 'nonce') notes.push('Replace {RANDOM} with a new random value (16 bytes or more, base64) on every response, and put the same value in nonce="..." on each inline script. A static site cannot do this: use hashes there.');
  if (inlineScripts === 'unsafe') notes.push("'unsafe-inline' in script-src lets any injected script run — it removes most of CSP's XSS protection. Move to nonces or hashes.");
  if (feat.unsafeEval) notes.push("'unsafe-eval' allows eval() and friends. Some older libraries and GTM custom JavaScript variables need it; drop it if you can.");
  if (feat.reportOnly) notes.push('Report-only: nothing is blocked yet. Watch the reports for a week or two, fix what you missed, then switch to the enforced header.');
  if (feat.reportOnly && feat.upgrade) notes.push('Browsers ignore upgrade-insecure-requests in a report-only policy. It starts working when you switch to the enforced header.');
  notes.push('Third-party domain lists change. Check each provider\'s CSP guidance before you ship, and watch for violation reports.');

  const risks: string[] = [];
  if (paste.trim()) {
    const p = paste.toLowerCase();
    const dir = (name: string) => { const m = p.match(new RegExp(name + '\\s+([^;]+)')); return m ? m[1] : ''; };
    const scriptSrc = dir('script-src') || dir('default-src');
    if (!dir('default-src')) risks.push('No default-src: directives you forget fall back to allowing everything.');
    if (scriptSrc.includes("'unsafe-inline'")) risks.push("script-src allows 'unsafe-inline': injected inline scripts will run.");
    if (scriptSrc.includes("'unsafe-eval'")) risks.push("script-src allows 'unsafe-eval': eval() and string timers are permitted.");
    if (/(^|\s)\*(\s|$)/.test(scriptSrc)) risks.push('script-src contains a bare *: scripts can load from any host.');
    if (scriptSrc.includes('data:')) risks.push('script-src allows data: URLs, a classic injection route.');
    if (scriptSrc.includes('http:')) risks.push('script-src allows plain http: — scripts can be tampered with in transit.');
    if (!dir('object-src')) risks.push("No object-src 'none': plugins/embeds are not locked down.");
    if (!dir('base-uri')) risks.push("No base-uri: an injected <base> tag can redirect your relative URLs.");
    if (!dir('frame-ancestors')) risks.push('No frame-ancestors: other sites can iframe your pages (clickjacking).');
    if (!risks.length) risks.push('No obvious risks found in the pasted policy. Still test in report-only mode first.');
  }

  const toggle = (key: string, label: string, hint: string) => (
    <label key={key} className="flex min-h-[44px] items-start gap-2 text-sm">
      <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={!!feat[key]} onChange={(e) => setFeat({ ...feat, [key]: e.target.checked })} />
      <span>{label}<span className="block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{hint}</span></span>
    </label>
  );

  return (
    <div className="space-y-4">
      <p className="text-sm">Tick what your site loads and get a Content-Security-Policy with every source explained, ready for your server or host. Paste an existing policy at the bottom to see what is risky in it.</p>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">1. What your site loads</span>
        <div className="grid gap-2 sm:grid-cols-2">
          {toggle('own', 'Scripts hosted on your own domain', 'Your app bundle, framework files')}
          {toggle('gtm', 'Google Tag Manager', 'Loads tags from googletagmanager.com')}
          {toggle('ga', 'Google Analytics 4', 'gtag.js and the analytics hits')}
          {toggle('stripe', 'Stripe.js', 'Stripe.js, Elements and 3D Secure frames')}
          {toggle('youtube', 'YouTube embeds', 'Video players in iframes')}
          {toggle('fonts', 'Google Fonts', 'Stylesheet and font files from Google')}
          {toggle('dataImg', 'Images written into the page (data: URLs)', 'Inline SVG icons, small placeholders')}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="2. Inline script tags">
          <select className={inputCls} value={inlineScripts} onChange={(e) => setInlineScripts(e.target.value)}>
            <option value="none">None</option><option value="nonce">Nonce</option><option value="hashes">Hashes</option><option value="unsafe">Allow all (unsafe)</option>
          </select>
        </Field>
        <Field label="Who may put your pages in an iframe">
          <select className={inputCls} value={frameAncestors} onChange={(e) => setFrameAncestors(e.target.value)}>
            <option value="'none'">Nobody</option><option value="'self'">Only my site</option><option value="">Anyone (no directive)</option>
          </select>
        </Field>
        <Field label="Image hosts (comma separated)"><input className={inputCls} value={imgHosts} onChange={(e) => setImgHosts(e.target.value)} /></Field>
        <Field label="API or WebSocket hosts"><input className={inputCls} value={apiHosts} onChange={(e) => setApiHosts(e.target.value)} /></Field>
        <Field label="Other sites in iframes"><input className={inputCls} value={frameHosts} onChange={(e) => setFrameHosts(e.target.value)} placeholder="booking.example.com, maps.example.com" /></Field>
        <Field label="Report endpoint (optional)"><input className={inputCls} value={reportUri} onChange={(e) => setReportUri(e.target.value)} /></Field>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {toggle('strictDynamic', "'strict-dynamic'", 'Scripts your trusted scripts load are trusted too. Good for tag managers and bundlers.')}
        {toggle('unsafeEval', 'Code that needs eval()', "Some older libraries, GTM custom JavaScript variables. Adds 'unsafe-eval'.")}
        {toggle('inlineStyles', 'Inline styles', '<style> tags or style attributes, which many frameworks and widgets use')}
        {toggle('upgrade', 'upgrade-insecure-requests', 'Load http:// assets over https://')}
        {toggle('reportOnly', 'Report-only mode', 'Reports what would be blocked without blocking it. The safe way to start.')}
      </div>
      <Field label="Extra sources per directive (e.g. media-src https://cdn.example.com; worker-src blob:)">
        <input className={inputCls} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="script-src https://cdn.example.com" />
      </Field>
      <StatCards items={[['Mode', feat.reportOnly ? 'Report only' : 'Enforced'], ['Directives', String(policy.split(';').length)], ['Header', headerName]]} />
      <Output label="Your policy" text={policy} />
      <div className="space-y-1.5 text-sm">
        {notes.map((n) => <p key={n}><strong>Note:</strong> {n}</p>)}
      </div>
      <Field label="Copy it for">
        <select className={inputCls} value={format} onChange={(e) => setFormat(e.target.value)}>
          <option value="header">HTTP header</option><option value="nginx">Nginx</option><option value="apache">Apache</option>
          <option value="netlify">Netlify</option><option value="vercel">Vercel</option><option value="cloudflare">Cloudflare Worker</option><option value="meta">Meta tag</option>
        </select>
      </Field>
      <Output label="Ready to paste" text={formats[format]} />
      <CopyBtn text={formats[format]} label="Copy policy" />
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Each directive, explained</span>
        <div className={tableWrapCls}>
          <table className="w-full text-sm"><tbody>
            {directives.map(([n, s]) => (
              <tr key={n} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className={tdCls + ' font-mono font-semibold'}>{n}</td><td className={tdCls + ' font-mono text-xs'}>{s.join(' ')}</td>
              </tr>
            ))}
          </tbody></table>
        </div>
        <p className="mt-2 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">default-src is the fallback for every fetch directive you do not set; 'self' means your own origin. object-src 'none' and base-uri 'self' close two classic injection routes.</p>
      </div>
      <Field label="Check an existing policy — paste it here">
        <textarea rows={3} className={inputCls + ' font-mono'} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="default-src 'self'; script-src 'self' 'unsafe-inline'" />
      </Field>
      {risks.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm">{risks.map((r) => <li key={r}>{r}</li>)}</ul>
      )}
    </div>
  );
}

/* ---------------- CSV Anonymizer ---------------- */

const ANON_SAMPLE = [
  'customer_id,full_name,email,phone,street_address,postcode,city,date_of_birth,signup_date,last_login_ip,plan,mrr',
  'C-1001,Zane Yilmaz,zane.yilmaz@example.com,+44 20 7946 0958,214 Market Court,SW1A 1AA,Silverton,1987-04-12,2025-03-02,203.0.113.47,Team,79',
  'C-1002,Emma Nakamura,emma.n@example.org,(555) 010-0132,132 Garden Place,94110,Bayview,1979-11-03,2025-03-05,198.51.100.23,Solo,19',
  'C-1003,Umar Fischer,umar.f@example.net,+49 30 901820 4567,980 Rose Street,10115,Berlin,1992-01-25,2025-04-11,192.0.2.140,Team,79',
  'C-1004,Bilal Petrov,bilal.p@example.com,+33 1 42 68 5678,49 River Way,75001,Paris,1990-08-19,2025-04-19,203.0.113.9,Solo,19',
  'C-1005,Jonas Martin,jonas.m@example.de,+49 89 1234 3210,428 Harbor Place,80331,Munich,1985-06-30,2025-05-01,198.51.100.77,Team,79',
].join('\n');

function anonHash(s: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}
function detectPersonal(header: string, values: string[]): string {
  const h = header.toLowerCase();
  const sample = values.filter(Boolean).slice(0, 20);
  const frac = (re: RegExp) => sample.length ? sample.filter((v) => re.test(v)).length / sample.length : 0;
  if (/e-?mail/.test(h) || frac(/^[^\s@]+@[^\s@]+\.[^\s@]+$/) > 0.5) return 'email';
  if (/phone|mobile|tel/.test(h)) return 'phone';
  if (/ip/.test(h) || frac(/^\d{1,3}(\.\d{1,3}){3}$/) > 0.5) return 'ip';
  if (/birth|dob/.test(h)) return 'dob';
  if (/name/.test(h)) return 'name';
  if (/address|street/.test(h)) return 'address';
  if (/post|zip/.test(h)) return 'postcode';
  if (/city|town/.test(h)) return 'city';
  if (/_id$|^id$|uuid|account|user/.test(h)) return 'id';
  if (/date|time/.test(h) || frac(/^\d{4}-\d{2}-\d{2}/) > 0.5) return 'date';
  return '';
}
function anonValue(kind: string, treatment: string, v: string, rowIdx: number): string {
  if (!v || treatment === 'keep') return v;
  if (treatment === 'hash') return anonHash(v).slice(0, 12);
  if (treatment === 'fake') {
    const names = ['Alex Rivera', 'Sam Chen', 'Priya Nair', 'Tom Becker', 'Mia Rossi', 'Leo Novak', 'Ana Silva', 'Ben Carter'];
    if (kind === 'email') return 'user' + (rowIdx + 1) + '@example.com';
    if (kind === 'name') return names[parseInt(anonHash(v).slice(0, 4), 16) % names.length];
    if (kind === 'phone') return '+1 555 010 ' + String(1000 + (parseInt(anonHash(v).slice(0, 4), 16) % 9000));
    if (kind === 'ip') return '192.0.2.' + (1 + (parseInt(anonHash(v).slice(0, 4), 16) % 250));
    return 'REDACTED-' + (rowIdx + 1);
  }
  if (treatment === 'generalise') {
    if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 4);
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) return v.replace(/\.\d+$/, '.0/24');
    if (kind === 'postcode') return v.slice(0, 3);
    const n = csvNum(v);
    if (Number.isFinite(n)) { const step = Math.pow(10, Math.max(1, Math.floor(Math.log10(Math.abs(n) || 1)))); return Math.floor(n / step) * step + '–' + (Math.floor(n / step) * step + step); }
    return v.slice(0, 1) + '…';
  }
  // mask
  if (kind === 'email') { const [a, b] = v.split('@'); return (a ? a[0] : '') + '***@' + (b || ''); }
  if (v.length <= 4) return '****';
  return '*'.repeat(Math.min(8, v.length - 4)) + v.slice(-4);
}

function CsvAnonymizerTool() {
  const [text, setText] = useState(ANON_SAMPLE);
  const [treatments, setTreatments] = useState<Record<string, string>>({});
  const [showBefore, setShowBefore] = useState(false);
  const rows = useMemo(() => parseCsvText(text), [text]);
  const headers = rows[0] || [];
  const body = rows.slice(1);
  const kinds = headers.map((h, i) => detectPersonal(h, body.map((r) => r[i] || '')));
  const defaultTreatment = (kind: string) => kind === 'email' || kind === 'id' ? 'hash' : kind === 'name' || kind === 'address' ? 'fake' : kind === 'phone' ? 'mask' : kind === 'ip' || kind === 'dob' || kind === 'postcode' ? 'generalise' : 'keep';
  const treatmentOf = (i: number) => treatments[headers[i]] ?? defaultTreatment(kinds[i]);
  const personalIdx = kinds.map((k, i) => (k && k !== 'date' && k !== 'city' ? i : -1)).filter((i) => i >= 0);
  const untreated = personalIdx.filter((i) => treatmentOf(i) === 'keep');
  const outRows = [headers.filter((_, i) => treatmentOf(i) !== 'remove'),
    ...body.map((r, ri) => headers.map((_, i) => anonValue(kinds[i], treatmentOf(i), r[i] || '', ri)).filter((_, i) => treatmentOf(i) !== 'remove'))];
  const outCsv = toCsvText(outRows);
  const preview = showBefore ? rows : outRows;

  return (
    <div className="space-y-4">
      <p className="text-sm">Drop a CSV and see which columns hold personal data. Choose how to treat each one, check the preview and download a copy that is safer to share. Everything runs on your device.</p>
      <Field label="Your CSV (sample loaded — replace with your own)">
        <textarea rows={7} className={inputCls + ' font-mono'} value={text} onChange={(e) => { setText(e.target.value); setTreatments({}); }} />
      </Field>
      <label className="btn-secondary inline-flex min-h-[44px] cursor-pointer items-center px-4">
        Load a CSV file
        <input type="file" accept=".csv,text/csv" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setText(await f.text()); setTreatments({}); } }} />
      </label>
      <StatCards items={[
        ['Rows', String(body.length)], ['Columns', String(headers.length)],
        ['Personal columns', personalIdx.length + (untreated.length ? ' (' + untreated.length + ' untreated)' : ' — all treated')],
      ]} />
      <p className="text-sm">{untreated.length
        ? 'Warning: ' + untreated.map((i) => headers[i]).join(', ') + ' still kept as-is.'
        : 'All ' + personalIdx.length + ' personal columns are masked, hashed, faked, generalised or removed. Safer to share, but still pseudonymised data, not anonymous.'}</p>
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className={thCls}>Column</th><th className={thCls}>Detected</th><th className={thCls}>Treatment</th></tr></thead>
          <tbody>{headers.map((h, i) => (
            <tr key={h + i} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
              <td className={tdCls + ' font-mono'}>{h}</td>
              <td className={tdCls}>{kinds[i] || '—'}</td>
              <td className={tdCls}>
                <select aria-label={'Treatment for ' + h} className="input-field min-h-[44px]" value={treatmentOf(i)} onChange={(e) => setTreatments({ ...treatments, [h]: e.target.value })}>
                  <option value="keep">Keep</option><option value="mask">Mask</option><option value="hash">Hash</option>
                  <option value="fake">Fake</option><option value="generalise">Generalise</option><option value="remove">Remove</option>
                </select>
              </td>
            </tr>))}</tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={(showBefore ? 'btn-primary' : 'btn-secondary') + ' min-h-[44px]'} onClick={() => setShowBefore(true)}>Before</button>
        <button type="button" className={(!showBefore ? 'btn-primary' : 'btn-secondary') + ' min-h-[44px]'} onClick={() => setShowBefore(false)}>After</button>
        <CopyBtn text={outCsv} label="Copy CSV" />
        <DlBtn text={outCsv} filename="anonymized.csv" label="Download anonymized CSV" type="text/csv" />
      </div>
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">{(preview[0] || []).map((h, i) => <th key={i} className={thCls + ' font-mono'}>{h}</th>)}</tr></thead>
          <tbody>{preview.slice(1, 11).map((r, ri) => (
            <tr key={ri} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">{r.map((c, ci) => <td key={ci} className={tdCls}>{c}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Hashing is one-way but the same input always gives the same output, so rows can still be joined across files — that is pseudonymisation, not anonymisation. Check free-text columns by eye before sharing.</p>
    </div>
  );
}

/* ---------------- CSV Merger ---------------- */

const MERGE_A = ['Date,Customer,Email,Plan,Amount', '2026-01-03,Lumenly,ops@lumenly.example,Pro,49.00', '2026-01-05,Northwind,hello@northwind.example,Team,199.00', '2026-01-12,Harborline,team@harborline.example,Pro,49.00', '2026-01-20,TallyHQ,hi@tallyhq.example,Starter,19.00'].join('\n');
const MERGE_B = ['Date,Customer,Email,Plan,Amount,coupon', '2026-02-03,Lumenly,ops@lumenly.example,Pro,49.00,', '2026-02-05,Northwind,hello@northwind.example,Team,199.00,', '2026-02-09,Harborline,team@harborline.example,Pro,39.20,LAUNCH20', '2026-02-14,Fern Studio,fern@studio.example,Starter,19.00,', '2026-02-20,TallyHQ,hi@tallyhq.example,Starter,19.00,'].join('\n');

function CsvMergerTool() {
  const [files, setFiles] = useState<{ name: string; text: string }[]>([
    { name: 'sales-january', text: MERGE_A }, { name: 'sales-february', text: MERGE_B },
  ]);
  const [mode, setMode] = useState('stack');
  const [withSource, setWithSource] = useState(true);
  const [joinKey, setJoinKey] = useState('Email');
  const [joinType, setJoinType] = useState('left');

  const parsed = files.map((f) => ({ name: f.name, rows: parseCsvText(f.text) })).filter((f) => f.rows.length);
  let outRows: string[][] = [], note = '';
  if (mode === 'stack' && parsed.length) {
    const cols: string[] = [];
    for (const f of parsed) for (const h of f.rows[0]) if (!cols.includes(h)) cols.push(h);
    const missing = cols.filter((c) => parsed.some((f) => !f.rows[0].includes(c)));
    outRows = [[...(withSource ? ['Source file'] : []), ...cols]];
    for (const f of parsed) {
      const idx = cols.map((c) => f.rows[0].indexOf(c));
      for (const r of f.rows.slice(1)) outRows.push([...(withSource ? [f.name] : []), ...idx.map((i) => (i >= 0 ? r[i] || '' : ''))]);
    }
    note = parsed.length + ' files stacked into ' + (outRows.length - 1) + ' rows and ' + outRows[0].length + ' columns.' +
      (missing.length ? ' ' + missing.length + ' column(s) missing from some files and left empty there: ' + missing.join(', ') + '.' : ' Every file had the same columns.');
  } else if (mode === 'join' && parsed.length >= 2) {
    const [left, right] = parsed;
    const lk = left.rows[0].indexOf(joinKey), rk = right.rows[0].indexOf(joinKey);
    if (lk < 0 || rk < 0) note = 'Join column "' + joinKey + '" must exist in both of the first two files.';
    else {
      const rightCols = right.rows[0].map((h, i) => ({ h, i })).filter(({ h }) => h !== joinKey);
      const rightMap = new Map<string, string[]>();
      for (const r of right.rows.slice(1)) if (!rightMap.has(r[rk])) rightMap.set(r[rk], r);
      outRows = [[...left.rows[0], ...rightCols.map(({ h }) => left.rows[0].includes(h) ? h + ' (right)' : h)]];
      let matched = 0;
      const seenKeys = new Set<string>();
      for (const r of left.rows.slice(1)) {
        const m = rightMap.get(r[lk]);
        if (m) { matched++; seenKeys.add(r[lk]); }
        if (m || joinType === 'left') outRows.push([...r, ...rightCols.map(({ i }) => (m ? m[i] || '' : ''))]);
      }
      const rightOnly = [...rightMap.keys()].filter((k) => !seenKeys.has(k)).length;
      note = matched + ' of ' + (left.rows.length - 1) + ' left rows matched on ' + joinKey + '; ' + rightOnly + ' right-only keys not included.';
    }
  }
  const outCsv = toCsvText(outRows);
  const commonCols = parsed.length >= 2 ? parsed[0].rows[0].filter((h) => parsed[1].rows[0].includes(h)) : [];

  return (
    <div className="space-y-4">
      <p className="text-sm">Stack two or more CSV files into one, or join them on a shared column such as a customer ID, with counts of what matched and what did not. Files are read on your device, never uploaded.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Mode">
          <select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="stack">Stack rows</option><option value="join">Join on a column</option>
          </select>
        </Field>
        {mode === 'join' && (
          <>
            <Field label="Join column">
              <select className={inputCls} value={joinKey} onChange={(e) => setJoinKey(e.target.value)}>
                {commonCols.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Join type">
              <select className={inputCls} value={joinType} onChange={(e) => setJoinType(e.target.value)}>
                <option value="left">Left (keep all left rows)</option><option value="inner">Inner (matched only)</option>
              </select>
            </Field>
          </>
        )}
        {mode === 'stack' && (
          <label className="flex min-h-[44px] items-center gap-2 self-end text-sm">
            <input type="checkbox" className="h-5 w-5" checked={withSource} onChange={(e) => setWithSource(e.target.checked)} />
            Add a Source file column
          </label>
        )}
      </div>
      {files.map((f, i) => (
        <div key={i} className="space-y-2">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <input aria-label="File name" className={inputCls} value={f.name} onChange={(e) => setFiles(files.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            {files.length > 2 && <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setFiles(files.filter((_, j) => j !== i))}>Remove</button>}
          </div>
          <textarea aria-label={'CSV ' + (i + 1)} rows={5} className={inputCls + ' font-mono'} value={f.text} onChange={(e) => setFiles(files.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setFiles([...files, { name: 'file-' + (files.length + 1), text: '' }])}>Add another CSV</button>
        <label className="btn-secondary inline-flex min-h-[44px] cursor-pointer items-center px-4">
          Load CSV files
          <input type="file" accept=".csv,text/csv" multiple className="hidden" onChange={async (e) => {
            const list = [...(e.target.files || [])];
            if (list.length) setFiles(await Promise.all(list.map(async (f) => ({ name: f.name.replace(/\.csv$/i, ''), text: await f.text() }))));
          }} />
        </label>
      </div>
      <StatCards items={[
        ['Files', String(parsed.length)],
        ['Rows out', String(Math.max(0, outRows.length - 1))],
        ['Columns out', String(outRows[0]?.length || 0)],
      ]} />
      <p className="text-sm">{note}</p>
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">{(outRows[0] || []).map((h, i) => <th key={i} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>{outRows.slice(1, 16).map((r, ri) => (
            <tr key={ri} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">{r.map((c, ci) => <td key={ci} className={tdCls}>{c}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={outCsv} label="Copy CSV" />
        <DlBtn text={outCsv} filename="merged.csv" label="Download merged .csv" type="text/csv" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Stacking aligns columns by header name, so column order can differ between files. Joining uses the first two files and the first match per key on the right.</p>
    </div>
  );
}

/* ---------------- CSV Pivot Table ---------------- */

const PIVOT_SAMPLE = [
  'order_id,region,channel,product,revenue,units',
  '1,North America,Online,Widget,249.00,5', '2,Europe,Online,Widget,189.50,4',
  '3,North America,Retail,Gadget,320.00,8', '4,Asia Pacific,Online,Widget,210.75,4',
  '5,North America,Online,Gadget,410.25,9', '6,Europe,Retail,Widget,156.00,3',
  '7,Asia Pacific,Online,Gadget,298.40,6', '8,Latin America,Online,Widget,95.00,2',
  '9,North America,Retail,Widget,275.60,6', '10,Europe,Online,Gadget,340.00,7',
  '11,Asia Pacific,Retail,Widget,180.20,4', '12,North America,Online,Widget,229.99,5',
].join('\n');

function CsvPivotTool() {
  const [text, setText] = useState(PIVOT_SAMPLE);
  const [groupCol, setGroupCol] = useState('region');
  const [valueCol, setValueCol] = useState('revenue');
  const [agg, setAgg] = useState('sum');
  const rows = useMemo(() => parseCsvText(text), [text]);
  const headers = rows[0] || [];
  const body = rows.slice(1);
  const gi = Math.max(0, headers.indexOf(groupCol));
  const vi = Math.max(0, headers.indexOf(valueCol));
  const groups = new Map<string, number[]>();
  let notNumbers = 0;
  for (const r of body) {
    const key = r[gi] || '(empty)';
    if (!groups.has(key)) groups.set(key, []);
    if (agg === 'count') groups.get(key)!.push(1);
    else { const n = csvNum(r[vi] || ''); if (Number.isFinite(n)) groups.get(key)!.push(n); else notNumbers++; }
  }
  const aggOf = (vals: number[]) => !vals.length ? 0 : agg === 'count' ? vals.length : agg === 'avg' ? vals.reduce((a, b) => a + b, 0) / vals.length : agg === 'min' ? Math.min(...vals) : agg === 'max' ? Math.max(...vals) : vals.reduce((a, b) => a + b, 0);
  const result = [...groups.entries()].map(([k, vals]) => ({ key: k, value: aggOf(vals), count: vals.length })).sort((a, b) => b.value - a.value);
  const grand = aggOf(result.flatMap((r) => groups.get(r.key) || []));
  const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: agg === 'count' ? 0 : 2, maximumFractionDigits: 2 });
  const aggLabel = agg === 'count' ? 'Count of rows' : (agg === 'sum' ? 'Sum' : agg === 'avg' ? 'Average' : agg === 'min' ? 'Min' : 'Max') + ' of ' + headers[vi];
  const biggest = result[0];
  const outCsv = toCsvText([[headers[gi] || 'group', aggLabel, 'Rows'], ...result.map((r) => [r.key, String(Math.round(r.value * 100) / 100), String(r.count)]), ['Grand total', String(Math.round(grand * 100) / 100), String(body.length)]]);
  const markdown = '| ' + (headers[gi] || 'group') + ' | ' + aggLabel + ' |\n|---|---|\n' + result.map((r) => '| ' + r.key + ' | ' + fmt(r.value) + ' |').join('\n');

  return (
    <div className="space-y-4">
      <p className="text-sm">Group a CSV like a spreadsheet pivot: revenue by region, orders by channel, customers per product — with totals, a chart and an export. Numbers are read with currency signs, thousands separators, 1.234,56 and (negatives) handled.</p>
      <Field label="Your CSV (sample loaded — replace with your own)">
        <textarea rows={7} className={inputCls + ' font-mono'} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <label className="btn-secondary inline-flex min-h-[44px] cursor-pointer items-center px-4">
        Load a CSV file
        <input type="file" accept=".csv,text/csv" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Group by">
          <select className={inputCls} value={headers[gi] || ''} onChange={(e) => setGroupCol(e.target.value)}>
            {headers.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </Field>
        <Field label="Value column">
          <select className={inputCls} value={headers[vi] || ''} onChange={(e) => setValueCol(e.target.value)}>
            {headers.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </Field>
        <Field label="Aggregation">
          <select className={inputCls} value={agg} onChange={(e) => setAgg(e.target.value)}>
            <option value="sum">Sum</option><option value="count">Count</option><option value="avg">Average</option><option value="min">Min</option><option value="max">Max</option>
          </select>
        </Field>
      </div>
      <StatCards items={[
        ['Rows read', String(body.length)], ['Groups', String(result.length)],
        ['Grand total (' + aggLabel + ')', fmt(grand)],
      ]} />
      {biggest && <p className="text-sm">{aggLabel} by {headers[gi]}, from {body.length} rows. Biggest: <strong>{biggest.key}</strong> with {fmt(biggest.value)}{agg === 'sum' && grand ? ' (' + Math.round((biggest.value / grand) * 100) + '% of the total)' : ''}.{notNumbers ? ' ' + notNumbers + ' values were not numbers and were skipped.' : ' Every value read as a number.'}</p>}
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className={thCls}>{headers[gi]}</th><th className={thCls}>{aggLabel}</th><th className={thCls}>Rows</th></tr></thead>
          <tbody>
            {result.map((r) => (
              <tr key={r.key} className="border-b border-[#e6e7ea] dark:border-[#323238]"><td className={tdCls}>{r.key}</td><td className={tdCls}>{fmt(r.value)}</td><td className={tdCls}>{r.count}</td></tr>
            ))}
            <tr className="font-bold"><td className={tdCls}>Grand total</td><td className={tdCls}>{fmt(grand)}</td><td className={tdCls}>{body.length}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="space-y-1.5">
        {result.slice(0, 8).map((r) => (
          <div key={r.key} className="flex items-center gap-3 text-sm">
            <span className="w-40 shrink-0 truncate">{r.key}</span>
            <span className="h-3 rounded bg-[#3a95f5]" style={{ width: Math.max(2, biggest && biggest.value ? (r.value / biggest.value) * 45 : 0) + '%' }} />
            <span className="tabular-nums">{fmt(r.value)}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <DlBtn text={outCsv} filename="pivot.csv" label="Download pivot CSV" type="text/csv" />
        <CopyBtn text={markdown} label="Copy as Markdown" />
        <CopyBtn text={outCsv} label="Copy for a spreadsheet" />
      </div>
    </div>
  );
}


/* ---------------- Batch 113: brokefounder pack part 7 ---------------- */

function parseDelimited(text: string): { rows: string[][]; delim: string } {
  const firstLine = (text.split(/\r?\n/).find((l) => l.trim()) || '');
  const counts: [string, number][] = [',', ';', '\t'].map((d) => [d, firstLine.split(d).length - 1]);
  counts.sort((a, b) => b[1] - a[1]);
  const delim = counts[0][1] > 0 ? counts[0][0] : ',';
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  const src = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); cell = ''; if (row.some((c) => c.trim() !== '')) rows.push(row); row = []; }
    else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return { rows, delim };
}
function toDelimited(rows: string[][], delim: string): string {
  return rows.map((r) => r.map((c) => (c.includes(delim) || /["\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(delim)).join('\n');
}
const slugifyName = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'blank';

/* ---------------- CSV Splitter ---------------- */

const SPLIT_SAMPLE = (() => {
  const lines = ['order_id,date,customer,country,plan,amount'];
  const names = ['Lumenly', 'Northwind', 'Brightpath', 'TallyHQ', 'Cobalt Works', 'Harborline', 'Fern Studio', 'Quiet Metrics', 'Paper Kite', 'Orbit Labs', 'Sunday Bakery', 'Kumo'];
  const countries = ['France', 'United States', 'United Kingdom', 'India', 'France', 'Japan', 'Germany', 'United States'];
  const plans: [string, string][] = [['Pro', '49.00'], ['Team', '199.00'], ['Starter', '19.00']];
  for (let i = 0; i < 24; i++) {
    const p = plans[i % 3];
    lines.push(['A-' + (1001 + i), '2026-02-' + String(2 + Math.floor(i * 0.8)).padStart(2, '0'), names[i % names.length], countries[i % countries.length], p[0], p[1]].join(','));
  }
  return lines.join('\n');
})();

function CsvSplitterTool() {
  const [text, setText] = useState(SPLIT_SAMPLE);
  const [baseName, setBaseName] = useState('orders');
  const [mode, setMode] = useState('rows');
  const [perFile, setPerFile] = useState(10);
  const [fileCount, setFileCount] = useState(3);
  const [byCol, setByCol] = useState('country');
  const [repeatHeader, setRepeatHeader] = useState(true);
  const [outDelim, setOutDelim] = useState('keep');
  const [previewIdx, setPreviewIdx] = useState(0);
  const [nextIdx, setNextIdx] = useState(0);

  const { rows, delim } = useMemo(() => parseDelimited(text), [text]);
  const headers = rows[0] || [];
  const body = rows.slice(1);
  const colIdx = Math.max(0, headers.indexOf(byCol));
  const effDelim = outDelim === 'keep' ? delim : outDelim === 'semicolon' ? ';' : outDelim === 'tab' ? '\t' : ',';
  const ext = effDelim === '\t' ? 'tsv' : 'csv';

  const parts: { name: string; rows: string[][]; range: string }[] = [];
  if (body.length) {
    if (mode === 'value') {
      const groups = new Map<string, string[][]>();
      for (const r of body) {
        const key = (r[colIdx] || '').trim();
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(r);
      }
      for (const [key, rs] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        parts.push({ name: baseName + '-' + slugifyName(key) + '.' + ext, rows: rs, range: key || '(blank)' });
      }
    } else {
      const size = mode === 'files'
        ? Math.max(1, Math.ceil(body.length / Math.max(1, fileCount)))
        : Math.max(1, perFile || 1);
      const chunks: string[][][] = [];
      for (let i = 0; i < body.length; i += size) chunks.push(body.slice(i, i + size));
      const pad = String(chunks.length).length > 1 ? 2 : 2;
      chunks.forEach((rs, i) => {
        const start = i * size;
        parts.push({
          name: baseName + '-part-' + String(i + 1).padStart(pad, '0') + '.' + ext,
          rows: rs,
          range: 'rows ' + (start + 2) + ' to ' + (start + rs.length + 1) + ' of the file',
        });
      });
    }
  }
  const partText = (p: { rows: string[][] }) => toDelimited(repeatHeader ? [headers, ...p.rows] : p.rows, effDelim);
  const preview = parts[Math.min(previewIdx, Math.max(0, parts.length - 1))];
  const biggest = parts.reduce((m, p) => Math.max(m, p.rows.length), 0);
  const smallest = parts.length ? parts.reduce((m, p) => Math.min(m, p.rows.length), Infinity) : 0;
  const downloadPart = (i: number) => {
    const p = parts[i];
    if (p) downloadBlob(new Blob([partText(p)], { type: 'text/csv' }), p.name);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm">Cut a CSV that is too big for an import limit into smaller files, each ready to open on its own. Commas, semicolons and tabs are detected; rows keep their order and content.</p>
      <Field label="Your CSV (sample: 24 orders — replace with your own)">
        <textarea rows={7} className={inputCls + ' font-mono'} value={text} onChange={(e) => { setText(e.target.value); setPreviewIdx(0); setNextIdx(0); }} />
      </Field>
      <label className="btn-secondary inline-flex min-h-[44px] cursor-pointer items-center px-4">
        Load a CSV file
        <input type="file" accept=".csv,.tsv,text/csv" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) { setText(await f.text()); setBaseName(f.name.replace(/\.[^.]+$/, '') || 'data'); setPreviewIdx(0); setNextIdx(0); }
        }} />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="How to split">
          <select className={inputCls} value={mode} onChange={(e) => { setMode(e.target.value); setPreviewIdx(0); setNextIdx(0); }}>
            <option value="rows">Rows per file</option>
            <option value="files">Number of files</option>
            <option value="value">By column value</option>
          </select>
        </Field>
        {mode === 'rows' && (
          <Field label="Rows per file (not counting the header)">
            <input type="number" min={1} className={inputCls} value={perFile} onChange={(e) => setPerFile(Math.max(1, parseInt(e.target.value) || 1))} />
          </Field>
        )}
        {mode === 'files' && (
          <Field label="Number of files (rows shared out evenly)">
            <input type="number" min={1} className={inputCls} value={fileCount} onChange={(e) => setFileCount(Math.max(1, parseInt(e.target.value) || 1))} />
          </Field>
        )}
        {mode === 'value' && (
          <Field label="One file per value of">
            <select className={inputCls} value={headers[colIdx] || ''} onChange={(e) => setByCol(e.target.value)}>
              {headers.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </Field>
        )}
        <Field label="Delimiter in the files">
          <select className={inputCls} value={outDelim} onChange={(e) => setOutDelim(e.target.value)}>
            <option value="keep">Keep ({delim === '\t' ? 'tabs' : delim === ';' ? 'semicolons' : 'commas'})</option>
            <option value="comma">Comma</option>
            <option value="semicolon">Semicolon</option>
            <option value="tab">Tab</option>
          </select>
        </Field>
      </div>
      {mode === 'rows' && (
        <div className="flex flex-wrap gap-2">
          {[1000, 10000, 50000, 100000].map((n) => (
            <button key={n} type="button" className="btn-secondary min-h-[44px]" onClick={() => setPerFile(n)}>{n.toLocaleString('en-US')} rows</button>
          ))}
        </div>
      )}
      <label className="flex min-h-[44px] items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5" checked={repeatHeader} onChange={(e) => setRepeatHeader(e.target.checked)} />
        Repeat the header in every file, so each opens on its own with named columns
      </label>
      <StatCards items={[
        ['Rows', String(body.length)], ['Files', String(parts.length)],
        ['Biggest / smallest file', parts.length ? biggest + ' / ' + smallest + ' rows' : '—'],
      ]} />
      <p className="text-sm" role="status">{body.length} rows go into {parts.length} file{parts.length === 1 ? '' : 's'}{parts.length ? ' of ' + smallest + ' to ' + biggest + ' rows' : ''}{repeatHeader ? ', with the header row at the top of each' : ''}. There is no zip: each file downloads on its own click, and the main button moves to the next file each time.</p>
      {parts.length > 0 && (
        <button type="button" className="btn-primary min-h-[44px]" onClick={() => { downloadPart(nextIdx % parts.length); setNextIdx((nextIdx + 1) % parts.length); }}>
          Download file {(nextIdx % parts.length) + 1} of {parts.length}: {parts[nextIdx % parts.length].name}
        </button>
      )}
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className={thCls}>File</th><th className={thCls}>Rows</th><th className={thCls}>Covers</th><th className={thCls}> </th></tr></thead>
          <tbody>
            {parts.map((p, i) => (
              <tr key={p.name} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className={tdCls + ' font-mono text-xs'}>{p.name}</td>
                <td className={tdCls}>{p.rows.length} rows</td>
                <td className={tdCls}>{p.range}</td>
                <td className={tdCls}>
                  <span className="flex flex-wrap gap-2">
                    <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setPreviewIdx(i)}>Preview</button>
                    <button type="button" className="btn-secondary min-h-[44px]" onClick={() => downloadPart(i)}>Download</button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {preview && (
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Preview — {preview.name}: first {Math.min(10, preview.rows.length)} of {preview.rows.length} rows</span>
          <div className={tableWrapCls}>
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">{headers.map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
              <tbody>
                {preview.rows.slice(0, 10).map((r, i) => (
                  <tr key={i} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                    {headers.map((_, ci) => <td key={ci} className={tdCls}>{r[ci] || ''}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">File names follow your file: {baseName}-part-01.{ext}, or {baseName}-france.{ext} when splitting by value (blanks go to {baseName}-blank.{ext}). Fields are quoted again only where the delimiter you pick needs it.</p>
    </div>
  );
}

/* ---------------- Customer Feedback Tagger ---------------- */

interface FeedbackTheme { name: string; keywords: string }
const STARTER_THEMES: FeedbackTheme[] = [
  { name: 'Pricing', keywords: 'pricing, expensive, overpriced, cheap, cheaper, cost, costly, afford*, discount, tier, free plan, paid plan, value for money, too much money' },
  { name: 'Bugs', keywords: "bug, buggy, broken, crash, glitch, error, freeze, froze, fail*, doesn't work, does not work, not working, stopped working, didn't work, logged me out" },
  { name: 'Performance', keywords: 'slow, slowly, slower, lag, laggy, sluggish, speed, faster, load time, page load, takes forever, timeout, time out, performance' },
  { name: 'Onboarding', keywords: 'onboarding, setup, set up, getting started, tutorial, walkthrough, sign up, signup, first time, learning curve, how to start' },
  { name: 'Integrations', keywords: 'integration, integrat*, api, zapier, slack, hubspot, salesforce, quickbooks, xero, google calendar, outlook, webhook, sync*, import, export' },
  { name: 'UI and design', keywords: 'ui, ux, design, interface, layout, button, font, dark mode, cluttered, ugly, navigation, menu, colour, color, look and feel, hard to find' },
  { name: 'Support', keywords: 'support, customer service, help desk, response time, reply, respond*, ticket, support team, live chat, got back to me' },
  { name: 'Feature request', keywords: 'wish, would love, would be nice, would be great, please add, feature request, can you add, could you add, add support for, need a way, roadmap, is missing, missing feature, would help, would be a big help' },
  { name: 'Billing', keywords: 'billing, invoice, charge, refund, receipt, credit card, payment, subscription, cancel*, renew*, vat, double charged' },
  { name: 'Mobile', keywords: 'mobile, iphone, android, ios, ipad, tablet, phone, mobile app, app store, play store, push notification*' },
];
const FEEDBACK_SAMPLE = [
  'Love how easy it is to swap shifts, my team picked it up in a day.',
  'The price jumped from $4 to $6 per user and nobody told us. Too expensive for a 40 person cafe.',
  'App crashes every time I open the schedule on my iPhone.',
  'Please add a way to export timesheets to QuickBooks, we copy them by hand every Friday.',
  'Support replied in 10 minutes and fixed my problem. Great team.',
  'The week view is so slow to load when we have more than 30 staff.',
  "Setup was confusing, I didn't know where to add my locations first.",
  'Would love a dark mode for the night shift managers.',
  'Got charged twice this month, still waiting on a refund.',
  'Push notifications on Android arrive hours late, people miss their shift changes.',
  'The new layout is much cleaner, finally I can find the time off requests.',
  'Not great value for money compared to what we paid last year.',
  'Sync with Google Calendar stopped working after the last update.',
  'The tutorial videos made onboarding painless for our managers.',
  "Can't figure out how to cancel my subscription.",
  'Everything works, no complaints so far.',
  'The mobile app is fine but the tablet layout cuts off names.',
  'Error message when I try to publish the rota, no idea what it means.',
  'Would be nice to have a free plan for teams under 5 people.',
  'Your support team never got back to me about the invoice with the wrong VAT number.',
  'Loading the reports page takes forever on Mondays.',
  'We switched from spreadsheets and it saved us hours every week.',
  'The buttons are tiny and the menu is hard to find on small screens.',
  'Zapier integration would make this perfect for us.',
  'Our staff in Spain see the interface in English only.',
  'I never had a problem with payroll exports, they just work.',
  'Signup asked for a credit card even for the trial, that put me off.',
  'Shift reminders by SMS would be a big help.',
  'Prices are fair for what you get.',
  'The app logged me out three times today.',
].join('\n');

function keywordRegex(kw: string): RegExp | null {
  const k = kw.trim().toLowerCase();
  if (!k) return null;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (k.endsWith('*')) return new RegExp('\\b' + esc(k.slice(0, -1)) + '[a-z]*', 'i');
  const words = k.split(/\s+/).map(esc);
  const last = words[words.length - 1];
  words[words.length - 1] = last + '(?:s|es|d|ed|ing)?';
  return new RegExp('\\b' + words.join('\\s+') + '\\b', 'i');
}
const POS_WORDS = ['love', 'great', 'easy', 'cleaner', 'painless', 'fair', 'perfect', 'help', 'finally', 'fine', 'works', 'saved', 'good', 'nice', 'fast', 'happy', 'excellent', 'smooth'];
const NEG_WORDS = ['expensive', 'crash', 'slow', 'confusing', 'charged', 'late', 'error', 'tiny', 'hard', 'never', 'problem', 'forever', 'wrong', 'broken', 'missing', 'difficult', 'frustrating', 'useless', 'annoying', 'stopped', 'fails', 'fail'];
function sentimentOf(line: string): string {
  const words = line.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);
  let score = 0;
  words.forEach((w, i) => {
    const negated = i > 0 && ['not', 'never', 'no', "n't"].some((n) => words[i - 1] === n || words[i - 1].endsWith("n't"));
    const stem = w.replace(/(s|es|d|ed|ing)$/, '');
    let s = 0;
    if (POS_WORDS.includes(w) || POS_WORDS.includes(stem)) s = 1;
    if (NEG_WORDS.includes(w) || NEG_WORDS.includes(stem)) s = -1;
    score += negated ? -s : s;
  });
  return score > 0 ? 'positive' : score < 0 ? 'negative' : 'neutral';
}

function FeedbackTaggerTool() {
  const [text, setText] = useState(FEEDBACK_SAMPLE);
  const [format, setFormat] = useState('lines');
  const [csvCol, setCsvCol] = useState('');
  const [themes, setThemes] = useState<FeedbackTheme[]>(STARTER_THEMES);
  const [filter, setFilter] = useState('All lines');

  const csvRows = useMemo(() => (format === 'csv' ? parseDelimited(text).rows : []), [format, text]);
  const csvHeaders = csvRows[0] || [];
  const effCol = csvHeaders.includes(csvCol) ? csvCol : (csvHeaders.find((h) => /feedback|comment|review|message|text/i.test(h)) || csvHeaders[0] || '');
  const lines = format === 'csv'
    ? csvRows.slice(1).map((r) => (r[csvHeaders.indexOf(effCol)] || '').trim()).filter(Boolean)
    : text.split('\n').map((l) => l.trim()).filter(Boolean);

  const matchers = themes.map((t) => ({
    name: t.name,
    res: t.keywords.split(',').map(keywordRegex).filter(Boolean) as RegExp[],
  }));
  const tagged = lines.map((line) => ({
    line,
    themes: matchers.filter((m) => m.res.some((re) => re.test(line))).map((m) => m.name),
    sentiment: sentimentOf(line),
  }));
  const counts = themes.map((t) => {
    const mine = tagged.filter((x) => x.themes.includes(t.name));
    return {
      name: t.name, count: mine.length,
      pos: mine.filter((x) => x.sentiment === 'positive').length,
      neg: mine.filter((x) => x.sentiment === 'negative').length,
      neu: mine.filter((x) => x.sentiment === 'neutral').length,
      examples: mine.slice(0, 3),
    };
  }).sort((a, b) => b.count - a.count);
  const untagged = tagged.filter((x) => !x.themes.length);
  const taggedCount = tagged.length - untagged.length;
  const top = counts.find((c) => c.count > 0);
  const shown = filter === 'All lines' ? tagged
    : filter === 'Untagged' ? untagged
    : tagged.filter((x) => x.themes.includes(filter));
  const outCsv = toCsvText([['feedback', 'themes', 'sentiment'],
    ...tagged.map((x) => [x.line, x.themes.join('; '), x.sentiment])]);
  const summary = 'Feedback by theme (' + tagged.length + ' lines, ' + taggedCount + ' tagged)\n' +
    counts.filter((c) => c.count).map((c) => c.name + ': ' + c.count + ' (' + Math.round((c.count / Math.max(1, tagged.length)) * 100) + '%), ' + c.pos + ' positive, ' + c.neg + ' negative, ' + c.neu + ' neutral').join('\n') +
    '\nUntagged: ' + untagged.length;

  return (
    <div className="space-y-4">
      <p className="text-sm">Paste feedback from surveys, reviews or support tickets and see what people talk about most: every line tagged by theme, counted and ready to export. A line can count for several themes, so shares can add up to more than 100%.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Format">
          <select className={inputCls} value={format} onChange={(e) => setFormat(e.target.value)}>
            <option value="lines">One per line</option>
            <option value="csv">CSV with a header row</option>
          </select>
        </Field>
        {format === 'csv' && (
          <Field label="Feedback column">
            <select className={inputCls} value={effCol} onChange={(e) => setCsvCol(e.target.value)}>
              {csvHeaders.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </Field>
        )}
      </div>
      <Field label="Your feedback (sample loaded — replace with your own)">
        <textarea rows={9} className={inputCls} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <StatCards items={[
        ['Lines', String(tagged.length)],
        ['Tagged', tagged.length ? Math.round((taggedCount / tagged.length) * 100) + '% (' + taggedCount + ' of ' + tagged.length + ')' : '—'],
        ['Top theme', top ? top.name + ' (' + top.count + ')' : '—'],
      ]} />
      <p className="text-sm" role="status">{untagged.length} untagged line{untagged.length === 1 ? '' : 's'}. Sentiment is a rough cue from short word lists, with not/never flipping the next word — it misses sarcasm, so read the lines before quoting a number.</p>
      <div className="space-y-1.5">
        {counts.filter((c) => c.count > 0).map((c) => (
          <div key={c.name} className="flex items-center gap-3 text-sm">
            <span className="w-40 shrink-0 truncate">{c.name}</span>
            <span className="h-3 rounded bg-[#3a95f5]" style={{ width: Math.max(2, top ? (c.count / top.count) * 45 : 0) + '%' }} />
            <span className="tabular-nums">{c.count}, {Math.round((c.count / Math.max(1, tagged.length)) * 100)}% · {c.pos} positive, {c.neg} negative, {c.neu} neutral</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <DlBtn text={outCsv} filename="feedback-tagged.csv" label="Download CSV" type="text/csv" />
        <CopyBtn text={summary} label="Copy summary" />
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Examples by theme</span>
        <div className="space-y-3">
          {counts.filter((c) => c.count > 0).map((c) => (
            <div key={c.name} className="rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
              <p className="text-sm font-semibold">{c.name} <span className="font-normal text-[#7b7f8a] dark:text-[#9a9aa0]">{c.pos} positive, {c.neg} negative, {c.neu} neutral or mixed</span></p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {c.examples.map((x, i) => <li key={i}>{x.line}</li>)}
              </ul>
            </div>
          ))}
          {untagged.length > 0 && (
            <div className="rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
              <p className="text-sm font-semibold">Untagged ({untagged.length})</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {untagged.slice(0, 5).map((x, i) => <li key={i}>{x.line}</li>)}
              </ul>
              <p className="mt-1 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Add a keyword to a theme, or a new theme, to catch these.</p>
            </div>
          )}
        </div>
      </div>
      <Field label="Show">
        <select className={inputCls} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option>All lines</option>
          {counts.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.count})</option>)}
          <option value="Untagged">Untagged ({untagged.length})</option>
        </select>
      </Field>
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className={thCls}>#</th><th className={thCls}>Feedback</th><th className={thCls}>Themes</th><th className={thCls}>Sentiment</th></tr></thead>
          <tbody>
            {shown.slice(0, 100).map((x, i) => (
              <tr key={i} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className={tdCls}>{i + 1}</td><td className={tdCls}>{x.line}</td>
                <td className={tdCls}>{x.themes.join(', ') || 'None'}</td><td className={tdCls}>{x.sentiment}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Themes and keywords</span>
        <p className="mb-2 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Keywords are separated by commas and match whole words in any case. Plurals and -ing/-ed forms match too (crash finds crashes). Several words make a phrase; end a word with * to match its start (integrat* finds integration).</p>
        <div className="space-y-3">
          {themes.map((t, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[180px_1fr_auto]">
              <input className={inputCls} value={t.name} aria-label="Theme name" onChange={(e) => setThemes(themes.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              <input className={inputCls} value={t.keywords} aria-label={'Keywords for ' + t.name} onChange={(e) => setThemes(themes.map((x, j) => (j === i ? { ...x, keywords: e.target.value } : x)))} />
              <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setThemes(themes.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setThemes([...themes, { name: 'New theme', keywords: '' }])}>Add a theme</button>
          <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setThemes(STARTER_THEMES)}>Starter themes</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Customer Health Score ---------------- */

interface HealthSignal { name: string; weight: number; worst: number; best: number }
const DEFAULT_SIGNALS: HealthSignal[] = [
  { name: 'Product usage %', weight: 25, worst: 0, best: 100 },
  { name: 'Logins (30 days)', weight: 20, worst: 0, best: 30 },
  { name: 'Open tickets', weight: 15, worst: 10, best: 0 },
  { name: 'NPS (0 to 10)', weight: 15, worst: 0, best: 10 },
  { name: 'Payment', weight: 15, worst: 0, best: 1 },
  { name: 'Seats used %', weight: 10, worst: 0, best: 100 },
];
const DEFAULT_CUSTOMERS: { name: string; values: string[] }[] = [
  { name: 'Acme Corp', values: ['92', '28', '1', '9', 'paid', '88'] },
  { name: 'Brightside', values: ['58', '13', '4', '6', 'paid', '50'] },
  { name: 'Cobalt Labs', values: ['8', '1', '7', '0', 'failed', '0'] },
  { name: 'Dunmore', values: ['75', '21', '2', '8', 'paid', '67'] },
  { name: 'Evergreen', values: ['33', '8', '9', '', 'late', '17'] },
  { name: 'Fieldnote', values: ['88', '26', '0', '10', 'paid', '100'] },
  { name: 'Gristmill', values: ['42', '9', '5', '4', 'paid', '42'] },
  { name: 'Harbor & Co', values: ['64', '18', '3', '7', 'late', '72'] },
];
function healthRaw(v: string): number {
  const s = (v || '').trim().toLowerCase();
  if (!s) return NaN;
  if (['paid', 'yes', 'true', 'ok', 'current'].includes(s)) return 1;
  if (['late', 'overdue', 'partial'].includes(s)) return 0.5;
  if (['failed', 'no', 'false', 'unpaid', 'churned'].includes(s)) return 0;
  return csvNum(s);
}
function signalScore(sig: HealthSignal, v: string): number {
  const raw = healthRaw(v);
  if (!Number.isFinite(raw) || sig.best === sig.worst) return NaN;
  const t = (raw - sig.worst) / (sig.best - sig.worst);
  return Math.max(0, Math.min(1, t)) * 100;
}

function HealthScoreTool() {
  const [signals, setSignals] = useState<HealthSignal[]>(DEFAULT_SIGNALS);
  const [customers, setCustomers] = useState(DEFAULT_CUSTOMERS);
  const [sortLow, setSortLow] = useState(true);
  const [paste, setPaste] = useState('');

  const scored = customers.map((c) => {
    const per = signals.map((s, i) => signalScore(s, c.values[i] || ''));
    let num = 0, den = 0;
    per.forEach((sc, i) => { if (Number.isFinite(sc)) { num += sc * signals[i].weight; den += signals[i].weight; } });
    const score = den ? num / den : NaN;
    const band = !Number.isFinite(score) ? 'No data' : score >= 70 ? 'Healthy' : score >= 40 ? 'Watch' : 'At risk';
    return { ...c, per, score, band };
  }).sort((a, b) => (sortLow ? (a.score || 0) - (b.score || 0) : (b.score || 0) - (a.score || 0)));
  const valid = scored.filter((c) => Number.isFinite(c.score));
  const avg = valid.length ? valid.reduce((a, c) => a + c.score, 0) / valid.length : NaN;
  const atRisk = scored.filter((c) => c.band === 'At risk');
  const watch = scored.filter((c) => c.band === 'Watch');
  const healthy = scored.filter((c) => c.band === 'Healthy');
  const weightTotal = signals.reduce((a, s) => a + s.weight, 0);
  const outCsv = toCsvText([['customer', 'score', 'band', ...signals.map((s) => s.name + ' score')],
    ...scored.map((c) => [c.name, Number.isFinite(c.score) ? String(Math.round(c.score)) : '', c.band,
      ...c.per.map((p) => (Number.isFinite(p) ? String(Math.round(p)) : ''))])]);
  const summary = 'Customer health: average ' + (Number.isFinite(avg) ? Math.round(avg) : '—') + ' of 100. ' +
    atRisk.length + ' at risk' + (atRisk.length ? ' (' + atRisk.map((c) => c.name).join(', ') + ')' : '') + ', ' +
    watch.length + ' to watch, ' + healthy.length + ' healthy.';

  const importCsv = () => {
    const { rows } = parseDelimited(paste);
    if (rows.length < 2) return;
    const headers = rows[0].map((h) => h.trim());
    const nameIdx = Math.max(0, headers.findIndex((h) => /customer|account|company|name/i.test(h)));
    const colFor = signals.map((s) => headers.findIndex((h) => h.toLowerCase() === s.name.toLowerCase() ||
      s.name.toLowerCase().startsWith(h.toLowerCase().split(' ')[0]) && h.length > 2));
    setCustomers(rows.slice(1).map((r) => ({
      name: r[nameIdx] || 'Customer',
      values: signals.map((_, i) => (colFor[i] >= 0 ? (r[colFor[i]] || '') : '')),
    })));
  };

  return (
    <div className="space-y-4">
      <p className="text-sm">Spot the accounts about to churn before they do. Pick your signals, weight them, and score every customer from 0 to 100 — typed in or pasted from a CSV export. A missing value is left out and the other weights count for more.</p>
      <StatCards items={[
        ['Average health score', Number.isFinite(avg) ? Math.round(avg) + ' / 100' : '—'],
        ['At risk (under 40)', String(atRisk.length) + (atRisk.length ? ': ' + atRisk.map((c) => c.name).join(', ') : '')],
        ['Healthy / Watch', healthy.length + ' healthy (70+), ' + watch.length + ' watch (40–69)'],
      ]} />
      <p className="text-sm" role="status">{summary} Signal columns show each signal's own score out of 100 before weighting.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setSortLow(!sortLow)}>{sortLow ? 'Lowest first' : 'Highest first'}</button>
        <DlBtn text={outCsv} filename="customer-health.csv" label="Download CSV" type="text/csv" />
        <CopyBtn text={summary} label="Copy results" />
      </div>
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
            <th className={thCls}>Customer</th><th className={thCls}>Score</th><th className={thCls}>Band</th>
            {signals.map((s) => <th key={s.name} className={thCls}>{s.name}</th>)}
          </tr></thead>
          <tbody>
            {scored.map((c) => (
              <tr key={c.name} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className={tdCls + ' font-semibold'}>{c.name}</td>
                <td className={tdCls + ' font-bold'}>{Number.isFinite(c.score) ? Math.round(c.score) : '—'}</td>
                <td className={tdCls}>{c.band}</td>
                {c.per.map((p, i) => <td key={i} className={tdCls}>{Number.isFinite(p) ? Math.round(p) : 'n/a'}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Signals and weights</span>
        <p className="mb-2 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">A signal scores 0 at Worst and 100 at Best, in a straight line between. When lower is better, like tickets, put Best below Worst. Words work too: paid or yes counts as 1, late as 0.5, failed or no as 0. Weights add up to {weightTotal}{weightTotal === 100 ? ' as they should' : ' — the score divides by the total, so they do not have to reach 100'}.</p>
        <div className="space-y-2">
          {signals.map((s, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_90px_90px_90px_auto]">
              <input className={inputCls} value={s.name} aria-label="Signal name" onChange={(e) => setSignals(signals.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              <label className="text-xs">Weight<input type="number" className={inputCls} value={s.weight} onChange={(e) => setSignals(signals.map((x, j) => (j === i ? { ...x, weight: parseFloat(e.target.value) || 0 } : x)))} /></label>
              <label className="text-xs">Worst<input type="number" className={inputCls} value={s.worst} onChange={(e) => setSignals(signals.map((x, j) => (j === i ? { ...x, worst: parseFloat(e.target.value) || 0 } : x)))} /></label>
              <label className="text-xs">Best<input type="number" className={inputCls} value={s.best} onChange={(e) => setSignals(signals.map((x, j) => (j === i ? { ...x, best: parseFloat(e.target.value) || 0 } : x)))} /></label>
              <button type="button" className="btn-secondary min-h-[44px] self-end" onClick={() => {
                setSignals(signals.filter((_, j) => j !== i));
                setCustomers(customers.map((c) => ({ ...c, values: c.values.filter((_, j) => j !== i) })));
              }}>Remove</button>
            </div>
          ))}
        </div>
        <button type="button" className="btn-secondary mt-3 min-h-[44px]" onClick={() => {
          setSignals([...signals, { name: 'New signal', weight: 10, worst: 0, best: 100 }]);
          setCustomers(customers.map((c) => ({ ...c, values: [...c.values, ''] })));
        }}>Add signal</button>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Customers ({customers.length})</span>
        <div className={tableWrapCls}>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
              <th className={thCls}>Customer</th>
              {signals.map((s) => <th key={s.name} className={thCls}>{s.name}</th>)}
              <th className={thCls}> </th>
            </tr></thead>
            <tbody>
              {customers.map((c, ci) => (
                <tr key={ci} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                  <td className={tdCls}><input className={inputCls} value={c.name} aria-label="Customer name" onChange={(e) => setCustomers(customers.map((x, j) => (j === ci ? { ...x, name: e.target.value } : x)))} /></td>
                  {signals.map((s, si) => (
                    <td key={si} className={tdCls}>
                      <input className={inputCls} value={c.values[si] || ''} aria-label={s.name + ' for ' + c.name}
                        onChange={(e) => setCustomers(customers.map((x, j) => j === ci
                          ? { ...x, values: signals.map((_, k) => (k === si ? e.target.value : (x.values[k] || ''))) } : x))} />
                    </td>
                  ))}
                  <td className={tdCls}><button type="button" className="btn-secondary min-h-[44px]" onClick={() => setCustomers(customers.filter((_, j) => j !== ci))}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setCustomers([...customers, { name: 'New customer', values: signals.map(() => '') }])}>Add customer</button>
          <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setSignals(DEFAULT_SIGNALS); setCustomers(DEFAULT_CUSTOMERS); }}>Reset to the example</button>
        </div>
      </div>
      <Field label="Paste a CSV export (one row per customer; columns matched to signals by name)">
        <textarea rows={4} className={inputCls + ' font-mono'} value={paste} onChange={(e) => setPaste(e.target.value)}
          placeholder={'customer,Product usage %,Logins (30 days),Open tickets,NPS (0 to 10),Payment,Seats used %\nAcme Corp,92,28,1,9,paid,88'} />
      </Field>
      <button type="button" className="btn-primary min-h-[44px]" onClick={importCsv}>Import (replaces the list)</button>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Scores of 70 or more are healthy, 40 to 69 need watching and under 40 are at risk. A falling score is often a better warning than a low one — rescore monthly, weekly near renewal.</p>
    </div>
  );
}

/* ---------------- Customer Interview Script ---------------- */

const INTERVIEW_GOALS: Record<string, { label: string; blurb: string; core: [string, string][] }> = {
  discovery: {
    label: 'Problem discovery',
    blurb: 'Learn how they handle the problem today, how often it happens, what it costs them and what they have already tried.',
    core: [
      ['When was the last time you dealt with {topic}? Walk me through what happened.', 'What happened right before that? And after?'],
      ['How do you handle it today, step by step?', 'Can you show me the spreadsheet, tool or message thread you use?'],
      ['Who else is involved when it comes up?', 'What does each of them do? Who makes the final call?'],
      ['What is the hardest part about it?', 'Why is that part hard? What makes it worse?'],
      ['How often does it come up? When was the time before that?', ''],
      ['What did it cost you the last time it went wrong: time, money, customers, stress?', 'Can you put a number on it?'],
      ['What have you already tried to fix it?', 'Why did you stop using that? What was missing?'],
      ['Have you looked for or paid for anything to solve it? What happened?', 'Where did you look? What did you search for?'],
    ],
  },
  validation: {
    label: 'Solution validation',
    blurb: 'Test whether the problem is real and urgent before showing anything. Past behaviour beats opinions about a demo.',
    core: [
      ['Tell me about the last time {topic} came up. What did you do?', 'What did you try first?'],
      ['What have you already spent — money or hours — trying to fix it?', 'Who approved that spend?'],
      ['If this stayed exactly as it is for a year, what would that cost you?', ''],
      ['Who else feels this problem? How do they cope?', ''],
      ['What would a fix have to do for you to switch from what you use now?', 'What would make you not switch?'],
      ['When did you last look for a better way? What did you find?', 'Why did none of it stick?'],
      ['If I could wave a wand, what would you ask for first?', 'Why that one?'],
      ['What would you need to see to try something new next week?', 'Who else would need to agree?'],
    ],
  },
  churn: {
    label: 'Churn interview',
    blurb: 'Understand why a customer left: the trigger, the moment they decided, and what they use now.',
    core: [
      ['Take me back to when you first signed up. What were you hoping it would do?', ''],
      ['When did you first think about leaving? What happened around then?', 'Was there one moment, or did it build up?'],
      ['What were you using it for in the last month before you cancelled?', 'What had you stopped using?'],
      ['Did you look at alternatives? Which ones, and what did you pick?', 'What did the new thing do better?'],
      ['Was there anything we could have done at that point to keep you?', 'Did you tell anyone here? What happened?'],
      ['How does {topic} work for you now, day to day?', 'What do you miss, if anything?'],
      ['What would have to change for you to come back?', ''],
      ['Who else should I talk to who is in the same spot you were?', ''],
    ],
  },
  pricing: {
    label: 'Pricing',
    blurb: 'Learn what they pay today, how the decision was made, and what value looks like in their numbers.',
    core: [
      ['What do you pay today for handling {topic}, including tools and people time?', 'How did you arrive at that number?'],
      ['Walk me through the last purchase like this. Who was involved?', 'What nearly stopped it?'],
      ['What budget does this come from? Who signs it off?', 'What else competes for that budget?'],
      ['When a price feels too high, what do you compare it against?', ''],
      ['What would make this clearly worth paying for, in your numbers?', 'How would you measure it?'],
      ['Have you ever cancelled something over price? What happened?', ''],
      ['How do you prefer to pay: per seat, flat, usage-based? Why?', 'What annoys you about how tools charge?'],
      ['If the price doubled but it saved you a day a week, what would you do?', 'Why?'],
    ],
  },
  onboarding: {
    label: 'Onboarding feedback',
    blurb: 'Find where new users get stuck: first impressions, the first win, and what nearly made them quit.',
    core: [
      ['Think back to your first day with it. What do you remember?', 'What did you expect to happen?'],
      ['What was the first thing you tried to do? How did it go?', 'Where did you get stuck, if anywhere?'],
      ['When did it first feel useful — the first real win?', 'How long did that take?'],
      ['Was there a moment you nearly gave up?', 'What got you past it?'],
      ['What did you have to figure out on your own?', 'Where did you look for help?'],
      ['Who else did you bring in, and how did that go?', ''],
      ['What do you wish someone had told you at the start?', ''],
      ['How does {topic} fit into your week now compared with before?', ''],
    ],
  },
};
const FOLLOW_UPS = ['Can you tell me more about that?', 'Can you give me a specific example?', 'Why was that important to you?', 'What happened next?', 'What did you do about it?', 'How did that affect your week?', 'Is there anything else?'];
const AVOID_QUESTIONS: [string, string][] = [
  ['Would you use a product that does this?', 'A hypothetical. People are optimistic about their future selves. Ask what they did the last time instead.'],
  ['How much would you pay for this?', 'People guess, often to be nice. Ask what they pay today and how they decided.'],
  ['Do you think this is a good idea?', 'You get politeness, not data. Talk about their problem, not your idea.'],
  ["Wouldn't it be great if…? / Don't you hate it when…?", 'Leading questions put the answer in their mouth.'],
  ['Would you buy it if we built it?', 'A promise about the future costs nothing. Ask for something real now: time, an intro, a pre-order.'],
  ['What features do you want?', 'Customers know their problems, not your solution. Ask what they tried and why it fell short.'],
  ['Two questions in one breath', 'They answer the easier one. Ask one thing, then stop talking.'],
];

function InterviewScriptTool() {
  const [goal, setGoal] = useState('discovery');
  const [product, setProduct] = useState('Rota');
  const [audience, setAudience] = useState('independent cafe owners');
  const [topic, setTopic] = useState('planning staff shifts');
  const [name, setName] = useState('Sam');
  const [length, setLength] = useState(30);
  const [off, setOff] = useState<Record<string, boolean>>({});
  const [own, setOwn] = useState<Record<string, string[]>>({});
  const [draft, setDraft] = useState<Record<string, string>>({});

  const fill = (s: string) => s.replace(/\{topic\}/g, topic || 'this');
  const g = INTERVIEW_GOALS[goal];
  const introMin = 2, wrapMin = Math.max(2, Math.round(length * 0.1));
  const warmMin = Math.max(3, Math.round(length * 0.17));
  const coreMin = Math.max(5, length - introMin - warmMin - wrapMin);
  const sections: { id: string; title: string; mins: number; items: [string, string][] }[] = [
    {
      id: 'intro', title: 'Intro and consent', mins: introMin,
      items: [[
        "Hi, thanks for making time. I'm " + (name || '…') + ", and I'm working on " + (product || 'a new product') +
        ". I'm trying to learn how " + (audience || 'people like you') + ' deal with ' + (topic || 'this') +
        ". I'm not selling anything, and there are no wrong answers. This will take about " + length +
        ' minutes. Is it okay if I record this call so I can listen instead of taking notes? The recording stays with our team, and I\'ll delete it whenever you ask.',
        '',
      ]],
    },
    {
      id: 'warmup', title: 'Warm-up', mins: warmMin,
      items: [
        ['To start, tell me a bit about your role. What does a typical week look like?', ''],
        ['How long have you been doing this?', ''],
        ['What are your biggest priorities at the moment?', 'Where does ' + (topic || 'this') + ' rank among them?'],
        ['How is your team set up? Who does what?', ''],
      ],
    },
    { id: 'core', title: 'Core questions', mins: coreMin, items: g.core.map(([q, d]) => [fill(q), fill(d)] as [string, string]) },
    {
      id: 'wrapup', title: 'Wrap-up', mins: wrapMin,
      items: [
        ["Is there anything I should have asked but didn't?", ''],
        ['Who else deals with ' + (topic || 'this') + ' that I should talk to? Could you introduce me?', 'An intro is a small commitment. A yes means the problem is real to them.'],
        ['Can I follow up with you as we work on this? Thanks again. Here is what happens next: [what you will send or do, and when].', ''],
      ],
    },
  ];
  const allItems = sections.flatMap((s) => [
    ...s.items.map((it, i) => ({ sec: s.id, key: s.id + '-' + i, q: it[0], dig: it[1] })),
    ...(own[s.id] || []).map((q, i) => ({ sec: s.id, key: s.id + '-own-' + i, q, dig: '' })),
  ]);
  const ticked = allItems.filter((it) => !off[it.key]);
  const md = [
    '# ' + g.label + ' interview script — ' + (product || 'product'),
    '',
    'Talking to: ' + audience + ' · Topic: ' + topic + ' · About ' + length + ' minutes',
    '',
    ...sections.flatMap((s, si) => [
      '## ' + (si + 1) + '. ' + s.title + ' (' + s.mins + ' min)', '',
      ...allItems.filter((it) => it.sec === s.id && !off[it.key])
        .flatMap((it) => ['- ' + it.q, ...(it.dig ? ['  - Dig deeper: ' + it.dig] : [])]),
      '',
    ]),
    '## Follow-up prompts', '',
    ...FOLLOW_UPS.map((f) => '- ' + f),
    '- Stay quiet for a few seconds after each answer. People often add the most useful detail next.',
    '',
    '## Questions to avoid', '',
    ...AVOID_QUESTIONS.map(([q, why]) => '- **' + q + '** ' + why),
    '',
  ].join('\n');

  return (
    <div className="space-y-4">
      <p className="text-sm">Pick what you want to learn and get a ready-to-use interview script built on The Mom Test: real stories about the past, not polite opinions about your idea.</p>
      <Field label="What do you want to learn?">
        <select className={inputCls} value={goal} onChange={(e) => { setGoal(e.target.value); setOff({}); }}>
          {Object.entries(INTERVIEW_GOALS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </Field>
      <p className="text-sm">{g.blurb}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Your product"><input className={inputCls} value={product} onChange={(e) => setProduct(e.target.value)} /></Field>
        <Field label="Your name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Who you are talking to (plural)"><input className={inputCls} value={audience} onChange={(e) => setAudience(e.target.value)} /></Field>
        <Field label="Problem or topic (fits: the last time you dealt with …)"><input className={inputCls} value={topic} onChange={(e) => setTopic(e.target.value)} /></Field>
        <Field label="Length">
          <select className={inputCls} value={length} onChange={(e) => setLength(parseInt(e.target.value))}>
            {[20, 30, 45, 60].map((n) => <option key={n} value={n}>{n} min</option>)}
          </select>
        </Field>
      </div>
      <StatCards items={[
        ['Script', g.label], ['Questions ticked', ticked.length + ' of ' + allItems.length],
        ['About', length + ' minutes'],
      ]} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={md} label="Copy Markdown" />
        <DlBtn text={md} filename="interview-script.md" label="Download .md" />
      </div>
      {sections.map((s, si) => (
        <div key={s.id} className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
          <p className="text-sm font-bold">{si + 1}. {s.title} <span className="font-normal text-[#7b7f8a] dark:text-[#9a9aa0]">({s.mins} min)</span></p>
          <div className="mt-2 space-y-2">
            {allItems.filter((it) => it.sec === s.id).map((it) => (
              <label key={it.key} className="flex min-h-[44px] items-start gap-2 text-sm">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={!off[it.key]}
                  onChange={(e) => setOff({ ...off, [it.key]: !e.target.checked })} />
                <span className={off[it.key] ? 'opacity-50 line-through' : ''}>
                  {it.q}
                  {it.dig && <span className="block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Dig deeper: {it.dig}</span>}
                </span>
              </label>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <input className={inputCls} placeholder={'Add your own ' + s.title.toLowerCase() + ' question'}
              value={draft[s.id] || ''} onChange={(e) => setDraft({ ...draft, [s.id]: e.target.value })} />
            <button type="button" className="btn-secondary min-h-[44px] shrink-0" onClick={() => {
              const q = (draft[s.id] || '').trim();
              if (q) { setOwn({ ...own, [s.id]: [...(own[s.id] || []), q] }); setDraft({ ...draft, [s.id]: '' }); }
            }}>Add</button>
          </div>
        </div>
      ))}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
          <p className="text-sm font-bold">Follow-up prompts</p>
          <p className="mt-1 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Use these after any answer to get to specifics.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {FOLLOW_UPS.map((f) => <li key={f}>{f}</li>)}
          </ul>
          <p className="mt-2 text-sm">Stay quiet for a few seconds after each answer. People often add the most useful detail next.</p>
        </div>
        <div className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
          <p className="text-sm font-bold">Questions to avoid</p>
          <ul className="mt-2 space-y-2 text-sm">
            {AVOID_QUESTIONS.map(([q, why]) => (
              <li key={q}><strong>{q}</strong><span className="block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{why}</span></li>
            ))}
          </ul>
        </div>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Keep interviewing until you stop hearing new things — for one clear segment that is often 5 to 15 conversations. Always ask before recording; the script includes the consent line.</p>
    </div>
  );
}

/* ---------------- Customer RFM Segmenter ---------------- */

const RFM_GRID: string[][] = [
  ['Lost', 'Lost', 'At risk', 'Cannot lose them', 'Cannot lose them'],
  ['Hibernating', 'Hibernating', 'At risk', 'At risk', 'At risk'],
  ['About to sleep', 'Need attention', 'Need attention', 'Loyal customers', 'Loyal customers'],
  ['Promising', 'Potential loyalists', 'Loyal customers', 'Champions', 'Champions'],
  ['New customers', 'Potential loyalists', 'Loyal customers', 'Champions', 'Champions'],
];
const RFM_ACTIONS: Record<string, [string, string]> = {
  'Champions': ['Bought recently, buy often and spend the most.', 'Thank them, ask for reviews and referrals, and give them early access to new products.'],
  'Loyal customers': ['Buy regularly and spend well.', 'Offer a loyalty perk or a higher tier, and ask what would make them buy more.'],
  'Potential loyalists': ['Recent customers with a few orders.', 'Give them a reason for the next order: a bundle, a membership or a useful follow-up.'],
  'New customers': ['Their first and only order was very recent.', 'Welcome them: onboarding emails, how-to tips and a reason to come back.'],
  'Promising': ['Bought recently, but little so far.', 'Build the habit: a helpful follow-up and a small incentive for a second order.'],
  'Need attention': ['Average customers who have not bought for a while.', 'Send a limited-time offer or recommendations based on what they bought before.'],
  'About to sleep': ['Small spend and no recent order.', 'Remind them with your best sellers or a small discount before they drift off.'],
  'At risk': ['Used to buy often and spend well, but not lately.', 'Send a personal win-back email, ask what changed and make a strong offer.'],
  'Cannot lose them': ['Among your biggest customers, but gone the longest.', 'Reach out one to one: find out why they stopped and win them back.'],
  'Hibernating': ['Few orders, small spend, last order long ago.', 'Cheap reminders only, like new products or a seasonal offer. Skip big discounts.'],
  'Lost': ['The lowest scores on all three.', 'One last win-back try, then stop spending on them.'],
};
const RFM_SAMPLE = (() => {
  let seed = 42;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const first = ['umar', 'yusuf', 'hugo', 'sam', 'wes', 'elena', 'kira', 'dina', 'dev', 'jonah', 'olive', 'maya', 'zoe', 'priya', 'ben', 'nico', 'tara', 'leo', 'ava', 'grace', 'vera', 'quinn', 'isla', 'amir', 'tomas', 'nina', 'oleg', 'ruth', 'ivan', 'mira'];
  const lines = ['order_id,customer_email,order_date,total'];
  let oid = 1001;
  const start = Date.UTC(2025, 0, 5);
  for (let c = 0; c < 60; c++) {
    const email = first[c % first.length] + '.' + String.fromCharCode(97 + (c % 26)) + (c >= 30 ? c : '') + '@example.com';
    const loyalty = rnd();
    const orders = loyalty > 0.8 ? 6 + Math.floor(rnd() * 7) : loyalty > 0.55 ? 3 + Math.floor(rnd() * 3) : loyalty > 0.3 ? 2 : 1;
    const lastOffset = loyalty > 0.55 ? 620 + rnd() * 70 : loyalty > 0.3 ? 380 + rnd() * 220 : rnd() * 420;
    for (let o = 0; o < orders; o++) {
      const day = Math.max(0, Math.round(lastOffset - (orders - 1 - o) * (25 + rnd() * 55)));
      const d = new Date(start + day * 86400000);
      const amount = (24 + rnd() * 85 + (loyalty > 0.8 ? 35 : 0)).toFixed(2);
      lines.push('#' + (oid++) + ',' + email + ',' + d.toISOString().slice(0, 10) + ',' + amount);
    }
  }
  return lines.join('\n');
})();

function parseOrderDate(v: string): number {
  const s = (v || '').trim();
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (m) {
    const a = +m[1], b = +m[2];
    return a > 12 ? Date.UTC(+m[3], b - 1, a) : Date.UTC(+m[3], a - 1, b);
  }
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : NaN;
}

function RfmTool() {
  const [text, setText] = useState(RFM_SAMPLE);
  const [asOf, setAsOf] = useState('');
  const [filter, setFilter] = useState('Every segment');

  const { rows } = useMemo(() => parseDelimited(text), [text]);
  const headers = rows[0] || [];
  const findCol = (re: RegExp, fallback: number) => {
    const i = headers.findIndex((h) => re.test(h));
    return i >= 0 ? i : fallback;
  };
  const custIdx = findCol(/customer|email|buyer|account|user/i, 1);
  const dateIdx = findCol(/date|time|created/i, 2);
  const amtIdx = findCol(/total|amount|revenue|price|value|spent/i, 3);
  const idIdx = headers.findIndex((h) => /order.*id|^id$|invoice/i.test(h));

  interface RfmCustomer { name: string; last: number; orders: number; revenue: number; days: number; r: number; f: number; m: number; segment: string }
  const byCustomer = new Map<string, { name: string; last: number; orderIds: Set<string>; orderCount: number; revenue: number }>();
  let rowsRead = 0, rowsSkipped = 0, maxDate = 0;
  for (const r of rows.slice(1)) {
    const name = (r[custIdx] || '').trim();
    const when = parseOrderDate(r[dateIdx] || '');
    const amount = csvNum(r[amtIdx] || '');
    if (!name || !Number.isFinite(when) || !Number.isFinite(amount)) { rowsSkipped++; continue; }
    rowsRead++;
    maxDate = Math.max(maxDate, when);
    const key = name.toLowerCase();
    if (!byCustomer.has(key)) byCustomer.set(key, { name, last: 0, orderIds: new Set(), orderCount: 0, revenue: 0 });
    const c = byCustomer.get(key)!;
    c.last = Math.max(c.last, when);
    c.revenue += amount;
    const oid = idIdx >= 0 ? (r[idIdx] || '').trim() : '';
    if (oid) c.orderIds.add(oid); else c.orderCount++;
  }
  const asOfMs = asOf ? parseOrderDate(asOf) : maxDate + 86400000;
  const base = [...byCustomer.values()].map((c) => ({
    name: c.name, last: c.last,
    orders: c.orderIds.size + c.orderCount,
    revenue: c.revenue,
    days: Math.max(0, Math.round((asOfMs - c.last) / 86400000)),
  }));
  const quintile = (values: number[], v: number, lowerBetter: boolean) => {
    if (!values.length) return 1;
    const worse = values.filter((x) => (lowerBetter ? x > v : x < v)).length;
    return Math.min(5, 1 + Math.floor((worse / values.length) * 5));
  };
  const allDays = base.map((c) => c.days), allOrders = base.map((c) => c.orders), allRev = base.map((c) => c.revenue);
  const customers: RfmCustomer[] = base.map((c) => {
    const r = quintile(allDays, c.days, true);
    const f = quintile(allOrders, c.orders, false);
    const m = quintile(allRev, c.revenue, false);
    const fm = Math.max(1, Math.min(5, Math.round((f + m) / 2)));
    return { ...c, r, f, m, segment: RFM_GRID[r - 1][fm - 1] };
  }).sort((a, b) => b.revenue - a.revenue);

  const totalRevenue = customers.reduce((a, c) => a + c.revenue, 0);
  const totalOrders = customers.reduce((a, c) => a + c.orders, 0);
  const repeat = customers.filter((c) => c.orders >= 2).length;
  const segments = Object.keys(RFM_ACTIONS).map((name) => {
    const mine = customers.filter((c) => c.segment === name);
    const revenue = mine.reduce((a, c) => a + c.revenue, 0);
    return {
      name, count: mine.length, revenue,
      share: totalRevenue ? revenue / totalRevenue : 0,
      avgDays: mine.length ? mine.reduce((a, c) => a + c.days, 0) / mine.length : 0,
      avgOrders: mine.length ? mine.reduce((a, c) => a + c.orders, 0) / mine.length : 0,
    };
  }).filter((s) => s.count > 0);
  const riskSegs = segments.filter((s) => s.name === 'At risk' || s.name === 'Cannot lose them');
  const riskRevenue = riskSegs.reduce((a, s) => a + s.revenue, 0);
  const riskShare = totalRevenue ? riskRevenue / totalRevenue : 0;
  const riskCount = riskSegs.reduce((a, s) => a + s.count, 0);
  const champLoyal = segments.filter((s) => s.name === 'Champions' || s.name === 'Loyal customers');
  const champCount = champLoyal.reduce((a, s) => a + s.count, 0);
  const champShare = champLoyal.reduce((a, s) => a + s.share, 0);
  const shown = filter === 'Every segment' ? customers : customers.filter((c) => c.segment === filter);
  const moneyFmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  const outCsv = toCsvText([['customer', 'last_order', 'days_ago', 'orders', 'revenue', 'R', 'F', 'M', 'segment'],
    ...customers.map((c) => [c.name, new Date(c.last).toISOString().slice(0, 10), String(c.days), String(c.orders),
      c.revenue.toFixed(2), String(c.r), String(c.f), String(c.m), c.segment])]);

  return (
    <div className="space-y-4">
      <p className="text-sm">Drop an orders export and every customer gets an R, F and M score from 1 to 5 and a segment, from Champions to Lost, with what each segment is worth and what to do next. Rows with the same order ID count as one order; refunds (negative amounts) come off the total.</p>
      <Field label="Your orders CSV (sample loaded — one row per order: customer, date, amount)">
        <textarea rows={7} className={inputCls + ' font-mono'} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <div className="flex flex-wrap items-end gap-3">
        <label className="btn-secondary inline-flex min-h-[44px] cursor-pointer items-center px-4">
          Load an orders file
          <input type="file" accept=".csv,.tsv,text/csv" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
        </label>
        <Field label="Score as of (blank = day after the last order)">
          <input type="date" className={inputCls} value={asOf} onChange={(e) => setAsOf(e.target.value)} />
        </Field>
      </div>
      <p className="text-sm" role="status">
        {Math.round(riskShare * 100)}% of revenue ({moneyFmt(riskRevenue)}) sits with {riskCount} At risk / Cannot lose them customers who used to buy well and have gone quiet — reach them before they slip into Lost.
        {' '}Champions and loyal customers are {champCount} customers ({customers.length ? Math.round((champCount / customers.length) * 100) : 0}%) and bring {Math.round(champShare * 100)}% of revenue.
        {' '}Scored as of {new Date(asOfMs).toISOString().slice(0, 10)} from {rowsRead} rows{rowsSkipped ? ' (' + rowsSkipped + ' skipped: missing customer, date or amount)' : ''}.
      </p>
      <StatCards items={[
        ['Customers', String(customers.length) + (customers.length ? ' · ' + Math.round((repeat / customers.length) * 100) + '% ordered twice or more' : '')],
        ['Orders', String(totalOrders) + (customers.length ? ' · ' + (totalOrders / customers.length).toFixed(1) + ' per customer' : '')],
        ['Revenue', moneyFmt(totalRevenue) + (customers.length ? ' · ' + (totalRevenue / customers.length).toFixed(2) + ' per customer' : '')],
      ]} />
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
            <th className={thCls}>Segment</th><th className={thCls}>Customers</th><th className={thCls}>Share</th>
            <th className={thCls}>Revenue</th><th className={thCls}>Share of revenue</th>
            <th className={thCls}>Days since last order</th><th className={thCls}>Orders each</th>
          </tr></thead>
          <tbody>
            {segments.map((s) => (
              <tr key={s.name} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className={tdCls + ' font-semibold'}>{s.name}</td>
                <td className={tdCls}>{s.count}</td>
                <td className={tdCls}>{customers.length ? Math.round((s.count / customers.length) * 100) : 0}%</td>
                <td className={tdCls}>{moneyFmt(s.revenue)}</td>
                <td className={tdCls}>{Math.round(s.share * 100)}%</td>
                <td className={tdCls}>{Math.round(s.avgDays)}</td>
                <td className={tdCls}>{s.avgOrders.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">What to do with each segment</span>
        <div className="space-y-2">
          {segments.map((s) => (
            <p key={s.name} className="text-sm"><strong>{s.name}</strong> — {s.count} customers, {Math.round(s.share * 100)}% of revenue. {RFM_ACTIONS[s.name][0]} {RFM_ACTIONS[s.name][1]}</p>
          ))}
        </div>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">How customers are scored</span>
        <p className="mb-2 text-sm">R, F and M go from 1 to 5 by quintile: 1 plus how many fifths of your customers have a worse value, so each score holds about a fifth of them. Ties share the lower score, so every one-order customer gets F 1. FM is the average of F and M, rounded half up. R is days since the last order (fewer is better), F is number of orders, M is total spent with refunds taken off.</p>
        <div className={tableWrapCls}>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
              <th className={thCls}>Score</th>{[1, 2, 3, 4, 5].map((fm) => <th key={fm} className={thCls}>FM {fm}</th>)}
            </tr></thead>
            <tbody>
              {[5, 4, 3, 2, 1].map((r) => (
                <tr key={r} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                  <td className={tdCls + ' font-semibold'}>R {r}</td>
                  {[1, 2, 3, 4, 5].map((fm) => {
                    const seg = RFM_GRID[r - 1][fm - 1];
                    const n = customers.filter((c) => c.r === r && Math.round((c.f + c.m) / 2) === fm).length;
                    return <td key={fm} className={tdCls}>{seg} <strong>{n}</strong></td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Show">
          <select className={inputCls} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>Every segment</option>
            {segments.map((s) => <option key={s.name} value={s.name}>{s.name} ({s.count})</option>)}
          </select>
        </Field>
        <DlBtn text={outCsv} filename="rfm-customers.csv" label="Download all customers" type="text/csv" />
      </div>
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
            <th className={thCls}>Customer</th><th className={thCls}>Last order</th><th className={thCls}>Days ago</th>
            <th className={thCls}>Orders</th><th className={thCls}>Revenue</th>
            <th className={thCls}>R</th><th className={thCls}>F</th><th className={thCls}>M</th><th className={thCls}>Segment</th>
          </tr></thead>
          <tbody>
            {shown.slice(0, 100).map((c) => (
              <tr key={c.name} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className={tdCls}>{c.name}</td>
                <td className={tdCls}>{new Date(c.last).toISOString().slice(0, 10)}</td>
                <td className={tdCls}>{c.days}</td><td className={tdCls}>{c.orders}</td>
                <td className={tdCls}>{c.revenue.toFixed(2)}</td>
                <td className={tdCls}>{c.r}</td><td className={tdCls}>{c.f}</td><td className={tdCls}>{c.m}</td>
                <td className={tdCls}>{c.segment}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown.length > 100 && <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Showing the first 100 of {shown.length}, sorted by revenue. The download has them all.</p>}
    </div>
  );
}

/* ---------------- Dark Mode Palette Generator ---------------- */

const PALETTE_KEYS = ['background', 'surface', 'text', 'muted', 'border', 'primary', 'accent', 'success', 'warning', 'danger'] as const;
type PaletteKey = typeof PALETTE_KEYS[number];
const PALETTE_LABELS: Record<PaletteKey, string> = {
  background: 'Background', surface: 'Surface', text: 'Text', muted: 'Muted text', border: 'Border',
  primary: 'Primary', accent: 'Accent', success: 'Success', warning: 'Warning', danger: 'Danger',
};
const PALETTE_PRESETS: Record<string, Record<PaletteKey, string>> = {
  'Cobalt SaaS': { background: '#ffffff', surface: '#f4f5f9', text: '#14161f', muted: '#5a6073', border: '#e2e5ef', primary: '#2340e0', accent: '#e8590c', success: '#15803d', warning: '#b45309', danger: '#d92d20' },
  'Warm paper': { background: '#fdf8f0', surface: '#f6ecdd', text: '#2b2118', muted: '#7a6a58', border: '#e8dcc8', primary: '#b45309', accent: '#0f766e', success: '#3f7d2c', warning: '#c2410c', danger: '#b91c1c' },
  'Forest': { background: '#f7faf7', surface: '#eaf2ea', text: '#16241a', muted: '#55665a', border: '#d7e4d7', primary: '#166534', accent: '#ca8a04', success: '#15803d', warning: '#b45309', danger: '#dc2626' },
  'Violet': { background: '#fbf9ff', surface: '#f1eafd', text: '#211433', muted: '#6b5b85', border: '#e3d8f5', primary: '#7c3aed', accent: '#db2777', success: '#059669', warning: '#d97706', danger: '#e11d48' },
};
function hexToHsl(hex: string): [number, number, number] {
  const m = hex.replace('#', '');
  const r = parseInt(m.slice(0, 2), 16) / 255, g = parseInt(m.slice(2, 4), 16) / 255, b = parseInt(m.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return [h, s * 100, l * 100];
}
function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360 / 360, ss = Math.max(0, Math.min(100, s)) / 100, ll = Math.max(0, Math.min(100, l)) / 100;
  const f = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const to = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0');
  return '#' + to(f(p, q, hh + 1 / 3)) + to(f(p, q, hh)) + to(f(p, q, hh - 1 / 3));
}
function luminance(hex: string): number {
  const m = hex.replace('#', '');
  const ch = [0, 2, 4].map((i) => {
    const v = parseInt(m.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
function contrastRatio(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
const contrastLabel = (r: number) => (r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA large' : 'below AA');

function DarkPaletteTool() {
  const [light, setLight] = useState<Record<PaletteKey, string>>(PALETTE_PRESETS['Cobalt SaaS']);
  const [bgLightness, setBgLightness] = useState(9);
  const [strength, setStrength] = useState(90);
  const [tint, setTint] = useState(true);
  const [overrides, setOverrides] = useState<Partial<Record<PaletteKey, string>>>({});
  const [exportKind, setExportKind] = useState('css');

  const derived = useMemo(() => {
    const [ph] = hexToHsl(light.primary);
    const neutral = (l: number, sat: number) => hslToHex(tint ? ph : 220, tint ? sat : 4, l);
    const bg = neutral(bgLightness, 14);
    const out: Record<PaletteKey, string> = {
      background: bg,
      surface: neutral(Math.min(96, bgLightness + 4.5), 13),
      text: neutral(92, 18),
      muted: neutral(66, 12),
      border: neutral(Math.min(96, bgLightness + 10), 12),
      primary: light.primary, accent: light.accent, success: light.success, warning: light.warning, danger: light.danger,
    };
    (['primary', 'accent', 'success', 'warning', 'danger'] as PaletteKey[]).forEach((k) => {
      const [h, s, l] = hexToHsl(light[k]);
      let nl = Math.max(l, 55);
      let hex = hslToHex(h, s * (strength / 100), nl);
      while (contrastRatio(hex, bg) < 4.5 && nl < 92) {
        nl += 2;
        hex = hslToHex(h, s * (strength / 100), nl);
      }
      out[k] = hex;
    });
    return out;
  }, [light, bgLightness, strength, tint]);
  const dark: Record<PaletteKey, string> = { ...derived, ...overrides };
  const onPrimary = (pal: Record<PaletteKey, string>) =>
    contrastRatio(pal.background, pal.primary) >= contrastRatio(pal.text, pal.primary) ? pal.background : pal.text;
  const pairs: [string, PaletteKey | 'onPrimary', PaletteKey][] = [
    ['Text on background', 'text', 'background'],
    ['Text on surface', 'text', 'surface'],
    ['Muted text on background', 'muted', 'background'],
    ['Muted text on surface', 'muted', 'surface'],
    ['Primary links on background', 'primary', 'background'],
    ['Button label on primary', 'onPrimary', 'primary'],
    ['Accent on surface', 'accent', 'surface'],
    ['Success on surface', 'success', 'surface'],
    ['Warning on surface', 'warning', 'surface'],
    ['Danger on surface', 'danger', 'surface'],
  ];
  const pairRatio = (pal: Record<PaletteKey, string>, fg: PaletteKey | 'onPrimary', bg: PaletteKey) =>
    contrastRatio(fg === 'onPrimary' ? onPrimary(pal) : pal[fg], pal[bg]);
  const belowAA = pairs.filter(([, fg, bg]) => pairRatio(dark, fg, bg) < 4.5).length;
  const varName = (k: PaletteKey) => '--' + (k === 'muted' ? 'text-muted' : k);
  const exports: Record<string, string> = {
    css: '/* Light by default. Put data-theme="dark" on <html> for the dark theme. */\n:root {\n  color-scheme: light;\n' +
      PALETTE_KEYS.map((k) => '  ' + varName(k) + ': ' + light[k] + ';').join('\n') +
      '\n  --on-primary: ' + onPrimary(light) + ';\n}\n[data-theme="dark"] {\n  color-scheme: dark;\n' +
      PALETTE_KEYS.map((k) => '  ' + varName(k) + ': ' + dark[k] + ';').join('\n') +
      '\n  --on-primary: ' + onPrimary(dark) + ';\n}',
    lightdark: ':root {\n  color-scheme: light dark;\n' +
      PALETTE_KEYS.map((k) => '  ' + varName(k) + ': light-dark(' + light[k] + ', ' + dark[k] + ');').join('\n') +
      '\n  --on-primary: light-dark(' + onPrimary(light) + ', ' + onPrimary(dark) + ');\n}',
    tailwind: '@import "tailwindcss";\n@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));\n\n@theme inline {\n' +
      PALETTE_KEYS.map((k) => '  --color-' + (k === 'muted' ? 'muted' : k) + ': var(' + varName(k) + ');').join('\n') +
      '\n}\n\n:root {\n' + PALETTE_KEYS.map((k) => '  ' + varName(k) + ': ' + light[k] + ';').join('\n') +
      '\n}\n[data-theme="dark"] {\n' + PALETTE_KEYS.map((k) => '  ' + varName(k) + ': ' + dark[k] + ';').join('\n') + '\n}',
    json: JSON.stringify({ light: { ...light, onPrimary: onPrimary(light) }, dark: { ...dark, onPrimary: onPrimary(dark) } }, null, 2),
  };
  const mock = (pal: Record<PaletteKey, string>, label: string) => (
    <div className="flex-1 rounded-xl border p-4" style={{ backgroundColor: pal.background, color: pal.text, borderColor: pal.border }}>
      <p className="text-xs font-semibold" style={{ color: pal.muted }}>{label}</p>
      <div className="mt-2 flex items-center justify-between">
        <span className="font-bold">Acme Docs</span>
        <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ backgroundColor: pal.accent, color: pal.background }}>New</span>
      </div>
      <div className="mt-3 rounded-lg border p-3" style={{ backgroundColor: pal.surface, borderColor: pal.border }}>
        <p className="text-xs" style={{ color: pal.muted }}>Monthly revenue</p>
        <p className="text-xl font-bold">$48,200 <span className="text-sm" style={{ color: pal.success }}>+12.4%</span></p>
        <p className="text-xs" style={{ color: pal.muted }}>Updated 2 minutes ago</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-md px-3 py-2 text-sm font-semibold" style={{ backgroundColor: pal.primary, color: onPrimary(pal) }}>Upgrade plan</span>
          <span className="rounded-md border px-3 py-2 text-sm font-semibold" style={{ borderColor: pal.border, color: pal.primary }}>View report</span>
        </div>
        <p className="mt-3 text-xs" style={{ color: pal.warning }}>Card expires in 5 days</p>
        <p className="text-xs" style={{ color: pal.danger }}>2 payments failed</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <p className="text-sm">Enter the ten colours of your light theme and get a matching dark theme, checked for contrast, with a small screen in both themes side by side. Neutrals flip while keeping their contrast, text stops short of pure white, and brand and status colours keep their hue while getting lighter until they reach AA on the dark background.</p>
      <div className="flex flex-wrap gap-2">
        {Object.keys(PALETTE_PRESETS).map((name) => (
          <button key={name} type="button" className="btn-secondary min-h-[44px]"
            onClick={() => { setLight(PALETTE_PRESETS[name]); setOverrides({}); }}>Start from {name}</button>
        ))}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        {mock(light, 'Light')}
        {mock(dark, 'Dark')}
      </div>
      <p className="text-sm" role="status">{belowAA === 0
        ? 'Every checked pair in the dark theme reaches AA (4.5:1) or better.'
        : belowAA + ' of ' + pairs.length + ' checked pairs in the dark theme are below AA for body text — see the table. Status colours on surface often only need AA large (3:1).'}</p>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Your light palette</span>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PALETTE_KEYS.map((k) => (
            <label key={k} className="block text-xs font-semibold">{PALETTE_LABELS[k]}
              <span className="mt-1 flex items-center gap-2">
                <input type="color" className="h-11 w-12 shrink-0 rounded border" value={light[k]}
                  onChange={(e) => { setLight({ ...light, [k]: e.target.value }); setOverrides({}); }} />
                <input className={inputCls + ' font-mono'} value={light[k]} aria-label={PALETTE_LABELS[k] + ' hex'}
                  onChange={(e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { setLight({ ...light, [k]: e.target.value }); setOverrides({}); } }} />
              </span>
            </label>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={'Dark background lightness: ' + bgLightness + '%'}>
          <input type="range" min={4} max={24} value={bgLightness} className="min-h-[44px] w-full"
            onChange={(e) => { setBgLightness(parseInt(e.target.value)); setOverrides({}); }} />
        </Field>
        <Field label={'Colour strength: ' + strength + '%'}>
          <input type="range" min={40} max={110} value={strength} className="min-h-[44px] w-full"
            onChange={(e) => { setStrength(parseInt(e.target.value)); setOverrides({}); }} />
        </Field>
        <label className="flex min-h-[44px] items-center gap-2 self-end text-sm">
          <input type="checkbox" className="h-5 w-5" checked={tint}
            onChange={(e) => { setTint(e.target.checked); setOverrides({}); }} />
          Tint the neutrals with the primary hue
        </label>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Dark palette (each colour editable — checks and exports follow)</span>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PALETTE_KEYS.map((k) => (
            <label key={k} className="block text-xs font-semibold">{PALETTE_LABELS[k]}
              <span className="mt-1 flex items-center gap-2">
                <input type="color" className="h-11 w-12 shrink-0 rounded border" value={dark[k]}
                  onChange={(e) => setOverrides({ ...overrides, [k]: e.target.value })} />
                <input className={inputCls + ' font-mono'} value={dark[k]} aria-label={'Dark ' + PALETTE_LABELS[k] + ' hex'}
                  onChange={(e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setOverrides({ ...overrides, [k]: e.target.value }); }} />
              </span>
              <span className="mt-1 block font-normal text-[#7b7f8a] dark:text-[#9a9aa0]">
                {k === 'background' ? 'Lightness flipped to ' + bgLightness + '%.'
                  : k === 'surface' ? 'Raised above the background, ' + contrastRatio(dark.surface, dark.background).toFixed(2) + ':1, so cards still stand out.'
                  : k === 'text' ? contrastRatio(dark.text, dark.background).toFixed(2) + ':1 here, softer than pure white to cut glare.'
                  : k === 'muted' ? contrastRatio(dark.muted, dark.background).toFixed(2) + ':1 on the background.'
                  : k === 'border' ? contrastRatio(dark.border, dark.background).toFixed(2) + ':1 on the background.'
                  : 'Hue kept, ' + contrastRatio(dark[k], dark.background).toFixed(2) + ':1 on the background.'}
              </span>
            </label>
          ))}
        </div>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Contrast checks (WCAG 2: AA needs 4.5:1 for body text, 3:1 for large text, AAA needs 7:1)</span>
        <div className={tableWrapCls}>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
              <th className={thCls}>Pair</th><th className={thCls}>Light</th><th className={thCls}>Dark</th>
            </tr></thead>
            <tbody>
              {pairs.map(([label, fg, bg]) => (
                <tr key={label} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                  <td className={tdCls}>{label}</td>
                  <td className={tdCls}>{pairRatio(light, fg, bg).toFixed(2)}:1 {contrastLabel(pairRatio(light, fg, bg))}</td>
                  <td className={tdCls}>{pairRatio(dark, fg, bg).toFixed(2)}:1 {contrastLabel(pairRatio(dark, fg, bg))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Field label="Export">
        <select className={inputCls} value={exportKind} onChange={(e) => setExportKind(e.target.value)}>
          <option value="css">CSS + data-theme</option>
          <option value="lightdark">CSS light-dark()</option>
          <option value="tailwind">Tailwind v4</option>
          <option value="json">JSON</option>
        </select>
      </Field>
      <Output label="Ready to paste" text={exports[exportKind]} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={exports[exportKind]} label="Copy export" />
        <DlBtn text={exports[exportKind]} filename={exportKind === 'json' ? 'theme.json' : 'theme.css'} label="Download" />
        <button type="button" className="btn-secondary min-h-[44px]"
          onClick={() => { setLight(PALETTE_PRESETS['Cobalt SaaS']); setOverrides({}); setBgLightness(9); setStrength(90); setTint(true); }}>
          Reset the palette and settings
        </button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Why not just invert? Inverting turns white into pure black, makes text glare and turns saturated brand colours muddy or neon. Surfaces stay lighter than the background in dark mode because raised things read as closer when they are lighter — shadows barely show. Switch themes with document.documentElement.dataset.theme = "dark".</p>
    </div>
  );
}


/* ---------------- Batch 114: brokefounder pack part 8 ---------------- */

/* ---------------- Data Room Checklist ---------------- */

interface RoomItem { id: string; title: string; why: string; stage: 'seed' | 'a' }
interface RoomSection { name: string; items: RoomItem[] }
const room = (id: string, title: string, why: string, stage: 'seed' | 'a' = 'seed'): RoomItem => ({ id, title, why, stage });
const ROOM_SECTIONS: RoomSection[] = [
  { name: 'Company and legal', items: [
    room('deck', 'Latest pitch deck and a one-page company summary', 'Usually the first file opened. Its numbers must match the rest of the room, or the gaps become the questions.'),
    room('incorporation', 'Certificate of incorporation, amendments and name changes', 'Confirms the company exists, its exact legal name and where it is registered — the entity investors buy shares in.'),
    room('bylaws', 'Current bylaws or articles of association', 'They set the rules on share issues, board seats and votes that the new round has to fit into.'),
    room('approvals', 'Board and shareholder approvals: minutes and written consents', 'Share issues, option grants and other big decisions usually need formal approval; lawyers check each one was given.'),
    room('subsidiaries', 'Subsidiaries, branches and where the company is registered to operate', 'Investors need the full entity picture, including dormant companies and foreign registrations.', 'a'),
    room('litigation', 'Litigation, disputes and regulatory correspondence', 'Anything that could cost money or block the round has to be disclosed, not discovered.', 'a'),
  ] },
  { name: 'Cap table and equity', items: [
    room('captable', 'Fully diluted cap table: shares, options, SAFEs, notes and warrants', 'The first thing a lead investor’s lawyer checks. It must match the signed documents line by line.'),
    room('safes', 'Signed SAFEs and convertible notes, with caps, discounts and MFN clauses', 'They convert in this round and change what everyone ends up with. Model the conversion before negotiating.'),
    room('past-issues', 'Signed documents for every past share issue', 'Subscription or purchase agreements and the approvals behind them, so every cap-table line has paper behind it.'),
    room('founder-vesting', 'Founder share agreements with vesting', 'Investors want founder shares to vest, so a cofounder who leaves early does not keep a large stake.'),
    room('83b', '83(b) election copies for founders with vesting shares (US taxpayers)', 'The election must be filed within 30 days of the grant and cannot be filed late; without it tax can fall due as shares vest.'),
    room('option-plan', 'Option plan, its board approval and every grant made under it', 'Options promised in an offer letter but never board-approved lead to disputes; investors check each grant.'),
    room('option-ledger', 'Option ledger: grants, exercises, cancellations and the pool left', 'Series A investors reconcile the pool they are being asked to top up against every past grant.', 'a'),
  ] },
  { name: 'Financials', items: [
    room('pnl', 'Monthly profit and loss since you started', 'Investors read trends month by month, not yearly totals. If the books are behind, catch up before opening the room.'),
    room('burn', 'Current bank balance, monthly burn and runway', 'Shows how long you can last without new money and how urgent the round is. Use the same numbers as the deck.'),
    room('model', 'Financial model: 18 to 36 months of projections and the assumptions behind them', 'Hiring, pricing, conversion and churn assumptions get more questions than the totals. Make them easy to find and change.'),
    room('use-of-funds', 'Use of funds: what this round pays for and the milestones it reaches', 'Links the amount asked for to hires, months of runway and what must be shown before the next round.'),
    room('debt', 'Loans, credit lines, grants and any security over company assets', 'Debt is repaid before shareholders, and grants can carry conditions on how the money is used.'),
    room('audited', 'Annual accounts, tax filings and any audit or review reports', 'At Series A the monthly numbers get checked against filed accounts and tax returns.', 'a'),
    room('unit-econ', 'Unit economics: CAC, LTV, payback and gross margin by cohort', 'Later investors price the round on whether each customer makes money, not just on growth.', 'a'),
  ] },
  { name: 'Metrics and customers', items: [
    room('metrics', 'Key metrics by month: revenue or MRR, growth and active users', 'One table investors can trust beats numbers scattered across slides. Define each metric once and keep the definition.'),
    room('retention', 'Retention: users or customers still active after 1, 3 and 6 months', 'Growth without retention is a leaky bucket; investors look at both together.'),
    room('top-customers', 'Top customers, pilots or letters of intent', 'Shows who pays or is about to, and what each one is worth.'),
    room('references', 'Two or three customers happy to take a reference call', 'Investors often call customers before committing. Ask first and brief them so the call is easy.'),
    room('pipeline', 'Sales pipeline with stages and expected close dates', 'Shows whether the growth forecast has real deals behind it.'),
    room('cohorts', 'Cohort tables: revenue and logo retention by signup month', 'Series A diligence goes cohort by cohort to see whether newer customers stick better than older ones.', 'a'),
    room('concentration', 'Customer concentration: share of revenue from the top 1, 5 and 10', 'One customer at 40% of revenue is a risk investors will price, so show it before they find it.', 'a'),
  ] },
  { name: 'Product and tech', items: [
    room('demo', 'Product demo or a test account investors can try', 'Many investors want to click through the product themselves, not only watch a video.'),
    room('roadmap', 'Product roadmap for the next 12 to 18 months', 'Shows what the round builds and how it connects to the milestones in your use of funds.'),
    room('moat', 'One page on what is hard to copy', 'Explains the technology, data or know-how a competitor would struggle to rebuild. Keep the jargon out.'),
    room('security', 'Security posture: access controls, backups, pen tests, SOC 2 or ISO 27001 status', 'Enterprise customers and Series A investors both ask; a short honest summary beats silence.', 'a'),
    room('open-source', 'Open-source licences used in the product, and any copyleft exposure', 'Copyleft code in a shipped product can create obligations investors’ lawyers will hunt for.', 'a'),
  ] },
  { name: 'Team and HR', items: [
    room('bios', 'Founder and key team bios', 'Early investors back people. Show why this team can win this market.'),
    room('team-list', 'Team list: roles, start dates, location, salary and equity', 'Shows what payroll adds to the burn and who already holds shares or options.'),
    room('contracts', 'Signed employment and contractor agreements', 'Checks everyone has signed terms, including confidentiality and the clauses that give the company their work.'),
    room('hiring-plan', 'Hiring plan: the roles this round pays for and when', 'People are usually the biggest cost a round pays for; investors check the plan matches the budget.'),
    room('handbook', 'Employee handbook, benefits and any contractor misclassification risk', 'Misclassified contractors can turn into back-tax and benefits liabilities at diligence.', 'a'),
  ] },
  { name: 'IP and contracts', items: [
    room('ip-assignment', 'IP assignment agreements from founders, employees and contractors', 'The company, not the people who built it, must own the code, designs and brand. Without a signed assignment a contractor may still own what they made.'),
    room('domains', 'Domains, trademarks and any patents or applications, in the company’s name', 'A domain or trademark registered to a founder personally should move to the company before the round.'),
    room('terms', 'Terms of service and privacy policy', 'Shows clear terms with customers and that the privacy policy matches what the product really does.'),
    room('customer-agreement', 'Standard customer agreement or order form', 'Shows the terms you usually sell on: length, payment, renewals and limits on liability.'),
    room('material-contracts', 'Material contracts: top customers, key suppliers, leases, insurance', 'Anything with a change-of-control clause, exclusivity or a large commitment gets read at Series A.', 'a'),
    room('dpa', 'Data processing agreements and sub-processor list', 'Shows personal data is handled under contract, which enterprise buyers and investors both check.', 'a'),
  ] },
];
type RoomStatus = 'have' | 'progress' | 'skip';
interface RoomCustom { id: string; section: string; title: string }

function DataRoomTool() {
  const [company, setCompany] = useState('');
  const [stage, setStage] = useState<'seed' | 'a'>('seed');
  const [status, setStatus] = useState<Record<string, RoomStatus>>({});
  const [custom, setCustom] = useState<RoomCustom[]>([]);
  const [deleted, setDeleted] = useState<string[]>([]);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [showWhy, setShowWhy] = useState(true);
  const [hideDone, setHideDone] = useState(false);
  const [editing, setEditing] = useState('');
  const [newDoc, setNewDoc] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('zp-data-room');
      if (raw) {
        const s = JSON.parse(raw);
        if (s.company) setCompany(s.company);
        if (s.stage) setStage(s.stage);
        if (s.status) setStatus(s.status);
        if (s.custom) setCustom(s.custom);
        if (s.deleted) setDeleted(s.deleted);
        if (s.titles) setTitles(s.titles);
      }
    } catch { /* storage unavailable */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem('zp-data-room', JSON.stringify({ company, stage, status, custom, deleted, titles })); } catch { /* ignore */ }
  }, [loaded, company, stage, status, custom, deleted, titles]);

  const visible = (it: RoomItem) => (stage === 'a' || it.stage === 'seed') && !deleted.includes(it.id);
  const allItems: { section: string; item: RoomItem }[] = [];
  for (const sec of ROOM_SECTIONS) for (const it of sec.items) if (visible(it)) allItems.push({ section: sec.name, item: it });
  for (const c of custom) if (!deleted.includes(c.id)) allItems.push({ section: c.section, item: { id: c.id, title: c.title, why: 'Added by you.', stage: 'seed' } });
  const counted = allItems.filter(({ item }) => status[item.id] !== 'skip');
  const have = counted.filter(({ item }) => status[item.id] === 'have').length;
  const pct = counted.length ? Math.round((have / counted.length) * 100) : 100;
  const next = counted.find(({ item }) => status[item.id] !== 'have');
  const titleOf = (it: RoomItem) => titles[it.id] || it.title;

  const md = useMemo(() => {
    const lines = [`# ${company.trim() || 'Company'} — data room checklist (${stage === 'a' ? 'Series A' : 'Seed'})`, '',
      `${have} of ${counted.length} documents in place (${pct}%).`, ''];
    for (const sec of ROOM_SECTIONS) {
      const mine = allItems.filter((x) => x.section === sec.name);
      if (!mine.length) continue;
      lines.push(`## ${sec.name}`, '');
      for (const { item } of mine) {
        const st = status[item.id];
        const box = st === 'have' ? '[x]' : st === 'skip' ? '[~]' : '[ ]';
        lines.push(`- ${box} ${titleOf(item)}${st === 'progress' ? ' (in progress)' : st === 'skip' ? ' (not needed)' : ''}`);
      }
      lines.push('');
    }
    return lines.join('\n');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company, stage, status, custom, deleted, titles]);

  const statusBtn = (it: RoomItem, value: RoomStatus, label: string) => (
    <button type="button" aria-pressed={status[it.id] === value}
      className={(status[it.id] === value ? 'btn-primary' : 'btn-secondary') + ' min-h-[44px] px-3'}
      onClick={() => setStatus({ ...status, [it.id]: value })}>{label}</button>
  );

  return (
    <div className="space-y-4">
      <p className="text-sm">The documents investors tend to ask for in due diligence, from the cap table and SAFEs to IP assignments and customer contracts, sorted by section and stage. Mark each one as you gather it. This is the list, not the data room — no files are uploaded, and your marks are saved in this browser only.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company name (optional, used as the export title)">
          <input className={inputCls} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Inc." />
        </Field>
        <Field label="Raising">
          <select className={inputCls} value={stage} onChange={(e) => setStage(e.target.value as 'seed' | 'a')}>
            <option value="seed">Seed</option>
            <option value="a">Series A</option>
          </select>
        </Field>
      </div>
      <p className="text-sm">{counted.length + allItems.filter(({ item }) => status[item.id] === 'skip').length} documents {stage === 'a' ? 'Series A' : 'seed'} investors tend to ask for{stage === 'a' ? ', including the Series A extras marked below' : ''}. A checklist, not legal or financial advice — your lawyer and lead investor decide what the final room needs.</p>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={showWhy} onChange={(e) => setShowWhy(e.target.checked)} /> Show why each document matters</label>
        <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} /> Hide what you have or do not need</label>
      </div>
      <p className="text-sm" role="status"><strong>Data room ready {pct}%</strong> — {have} of {counted.length} documents in place{next ? `. Next up: ${titleOf(next.item)}` : '. Everything on the list is in place.'}</p>
      <div className="h-3 overflow-hidden rounded-full bg-[#e6e7ea] dark:bg-[#323238]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-[#2b8bf2]" style={{ width: pct + '%' }} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {ROOM_SECTIONS.map((sec) => {
          const mine = allItems.filter((x) => x.section === sec.name && status[x.item.id] !== 'skip');
          const done = mine.filter((x) => status[x.item.id] === 'have').length;
          return (
            <div key={sec.name} className="rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
              <p className="text-sm font-semibold">{sec.name} <span className="font-normal text-[#7b7f8a] dark:text-[#9a9aa0]">{done} of {mine.length}</span></p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e6e7ea] dark:bg-[#323238]">
                <div className="h-full bg-[#2b8bf2]" style={{ width: (mine.length ? (done / mine.length) * 100 : 100) + '%' }} />
              </div>
            </div>
          );
        })}
      </div>
      {ROOM_SECTIONS.map((sec) => {
        const mine = allItems.filter((x) => x.section === sec.name)
          .filter(({ item }) => !hideDone || (status[item.id] !== 'have' && status[item.id] !== 'skip'));
        const secCounted = allItems.filter((x) => x.section === sec.name && status[x.item.id] !== 'skip');
        const secHave = secCounted.filter((x) => status[x.item.id] === 'have').length;
        return (
          <section key={sec.name} className="space-y-2">
            <h3 className="text-base font-bold">{sec.name} <span className="text-sm font-normal text-[#7b7f8a] dark:text-[#9a9aa0]">{secHave} / {secCounted.length}</span></h3>
            {mine.map(({ item }) => (
              <div key={item.id} className="rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
                {editing === item.id ? (
                  <input className={inputCls} aria-label="Document title" value={titleOf(item)}
                    onChange={(e) => setTitles({ ...titles, [item.id]: e.target.value })} />
                ) : (
                  <p className="text-sm font-semibold">{titleOf(item)}{item.stage === 'a' ? <span className="ml-2 rounded bg-[#e6e7ea] px-1.5 py-0.5 text-xs dark:bg-[#323238]">Series A</span> : null}</p>
                )}
                {showWhy ? <p className="mt-1 text-sm text-[#4b505c] dark:text-[#b4b6be]">{item.why}</p> : null}
                <div className="mt-2 flex flex-wrap gap-2">
                  {statusBtn(item, 'have', 'Have it')}
                  {statusBtn(item, 'progress', 'In progress')}
                  {statusBtn(item, 'skip', 'Not needed')}
                  <button type="button" className="btn-secondary min-h-[44px] px-3" onClick={() => setEditing(editing === item.id ? '' : item.id)}>{editing === item.id ? 'Done editing' : 'Edit'}</button>
                  <button type="button" className="btn-secondary min-h-[44px] px-3" onClick={() => setDeleted([...deleted, item.id])}>Delete</button>
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <input className={inputCls + ' max-w-md'} aria-label={'Add a document to ' + sec.name} placeholder="Add a document…"
                value={newDoc[sec.name] || ''} onChange={(e) => setNewDoc({ ...newDoc, [sec.name]: e.target.value })} />
              <button type="button" className="btn-secondary min-h-[44px]" onClick={() => {
                const t = (newDoc[sec.name] || '').trim();
                if (!t) return;
                setCustom([...custom, { id: 'custom-' + Date.now(), section: sec.name, title: t }]);
                setNewDoc({ ...newDoc, [sec.name]: '' });
              }}>Add a document</button>
            </div>
          </section>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={md} label="Copy as Markdown" />
        <DlBtn text={md} filename="data-room-checklist.md" label="Download .md" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setStatus({})}>Clear every status</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setStatus({}); setCustom([]); setDeleted([]); setTitles({}); setCompany(''); setStage('seed'); }}>Reset to the starter list</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Have it counts as in place. In progress stays open. Not needed leaves the total, so the percentage only counts what you really have to gather. Set the room up before the first investor meetings — tracking down missing signatures can take weeks.</p>
    </div>
  );
}

/* ---------------- Decision Matrix ---------------- */

interface MatrixExample { label: string; criteria: [string, number][]; options: [string, number[]][] }
const MATRIX_EXAMPLES: MatrixExample[] = [
  { label: 'Pick a first market', criteria: [['Pain', 30], ['Ability to pay', 25], ['Easy to reach', 25], ['Product fit', 20]],
    options: [['Agencies', [7, 7, 7, 7]], ['Freelancers', [6, 8, 6, 7]], ['In-house teams', [7, 5, 6, 7]]] },
  { label: 'Hire or outsource', criteria: [['Speed to start', 25], ['Cost', 30], ['Quality control', 25], ['Scales later', 20]],
    options: [['Hire full-time', [4, 4, 9, 9]], ['Contractor', [8, 7, 6, 5]], ['Agency', [7, 5, 7, 8]]] },
  { label: 'Choose a pricing model', criteria: [['Revenue per customer', 35], ['Easy to understand', 25], ['Grows with usage', 25], ['Low churn risk', 15]],
    options: [['Flat monthly', [5, 10, 3, 7]], ['Per seat', [7, 8, 8, 6]], ['Usage-based', [9, 5, 10, 4]]] },
];

function DecisionMatrixTool() {
  const [criteria, setCriteria] = useState<{ name: string; weight: number }[]>(
    MATRIX_EXAMPLES[0].criteria.map(([name, weight]) => ({ name, weight })));
  const [options, setOptions] = useState<{ name: string; scores: number[] }[]>(
    MATRIX_EXAMPLES[0].options.map(([name, scores]) => ({ name, scores: [...scores] })));

  const totalWeight = criteria.reduce((a, c) => a + Math.max(0, c.weight), 0);
  const scored = options.map((o, i) => ({
    name: o.name, idx: i,
    score: totalWeight ? criteria.reduce((a, c, j) => a + Math.max(0, c.weight) * (o.scores[j] || 0), 0) / totalWeight : 0,
  })).sort((a, b) => b.score - a.score);
  const winner = scored[0];
  const runner = scored[1];
  const gap = winner && runner ? winner.score - runner.score : 0;
  const closeCall = !!runner && gap < 0.5;

  // Tipping point per criterion: weight w (others fixed) where a challenger ties the winner.
  const tips = criteria.map((c, j) => {
    if (!winner) return null;
    const wOpt = options[winner.idx];
    const restWinner = criteria.reduce((a, cc, k) => (k === j ? a : a + Math.max(0, cc.weight) * (wOpt.scores[k] || 0)), 0);
    let best: { w: number; name: string } | null = null;
    options.forEach((o, i) => {
      if (i === winner.idx) return;
      const rest = criteria.reduce((a, cc, k) => (k === j ? a : a + Math.max(0, cc.weight) * (o.scores[k] || 0)), 0);
      const denom = (o.scores[j] || 0) - (wOpt.scores[j] || 0);
      if (!denom) return;
      const w = (restWinner - rest) / denom;
      if (w <= 0 || !Number.isFinite(w)) return;
      // Only count if moving from the current weight to w actually crosses into a flip.
      if (Math.abs(w - c.weight) < 1e-9) return;
      if (!best || Math.abs(w - c.weight) < Math.abs(best.w - c.weight)) best = { w, name: o.name };
    });
    return best ? { criterion: c.name, weight: c.weight, ...(best as { w: number; name: string }) } : null;
  });
  const flips = tips.filter(Boolean) as { criterion: string; weight: number; w: number; name: string }[];
  const smallest = flips.length ? flips.reduce((a, b) => (Math.abs(b.w - b.weight) < Math.abs(a.w - a.weight) ? b : a)) : null;
  const shareAt = (critName: string, w: number) => {
    const others = criteria.filter((c) => c.name !== critName).reduce((a, c) => a + Math.max(0, c.weight), 0);
    return others + w ? Math.round((w / (others + w)) * 100) : 0;
  };

  const loadExample = (ex: MatrixExample) => {
    setCriteria(ex.criteria.map(([name, weight]) => ({ name, weight })));
    setOptions(ex.options.map(([name, scores]) => ({ name, scores: [...scores] })));
  };
  const csv = toCsvText([['option', ...criteria.map((c) => `${c.name} (weight ${c.weight})`), 'score'],
    ...scored.map((s) => [s.name, ...options[s.idx].scores.map(String), s.score.toFixed(2)])]);
  const summary = winner ? `${winner.name} wins with ${winner.score.toFixed(2)} / 10${runner ? `, ${gap.toFixed(2)} points ahead of ${runner.name}` : ''}.${smallest ? ` Smallest flip: ${smallest.w > smallest.weight ? 'raise' : 'lower'} the weight of ${smallest.criterion} from ${smallest.weight} to ${smallest.w > smallest.weight ? 'above' : 'below'} ${smallest.w.toFixed(1)} and ${smallest.name} wins.` : ' No single weight change flips the result.'}` : '';

  return (
    <div className="space-y-4">
      <p className="text-sm">Stuck between options? Weight what matters, score each option from 1 to 10, and see the winner, how close the runner-up is and how much a weight would have to move to change the answer. 10 is always best — for cost, 10 means cheapest; for risk, 10 means safest.</p>
      {winner ? (
        <p className="text-sm" role="status">
          {closeCall ? <strong>Close call. </strong> : null}
          <strong>{winner.name}</strong> scores {winner.score.toFixed(2)} out of 10
          {runner ? `, ${gap.toFixed(2)} points ahead of ${runner.name} (${runner.score.toFixed(2)})` : ''}.
          {smallest ? ` ${smallest.w > smallest.weight ? 'Raise' : 'Lower'} the weight of ${smallest.criterion} from ${smallest.weight} to ${smallest.w > smallest.weight ? 'above' : 'below'} ${smallest.w.toFixed(1)} (${shareAt(smallest.criterion, smallest.weight)}% to ${shareAt(smallest.criterion, smallest.w)}% of the total) and ${smallest.name} wins — no smaller change to a single weight flips it.` : ' No single change to one weight flips the result, so the winner is robust.'}
        </p>
      ) : null}
      <ol className="space-y-1 text-sm">
        {scored.map((s, i) => <li key={s.idx}><strong>{i + 1}. {s.name}</strong> — {s.score.toFixed(2)} / 10</li>)}
      </ol>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Criteria and weights (only their share of the total counts)</span>
        <div className="space-y-2">
          {criteria.map((c, j) => (
            <div key={j} className="flex flex-wrap items-center gap-2">
              <input className={inputCls + ' max-w-xs'} aria-label="Criterion" value={c.name}
                onChange={(e) => setCriteria(criteria.map((x, k) => (k === j ? { ...x, name: e.target.value } : x)))} />
              <input type="number" min={0} className={inputCls + ' w-24'} aria-label={'Weight for ' + c.name} value={c.weight}
                onChange={(e) => setCriteria(criteria.map((x, k) => (k === j ? { ...x, weight: Math.max(0, parseFloat(e.target.value) || 0) } : x)))} />
              <span className="text-sm tabular-nums">{totalWeight ? Math.round((Math.max(0, c.weight) / totalWeight) * 100) : 0}%</span>
              <button type="button" className="btn-secondary min-h-[44px] px-3" disabled={criteria.length <= 1}
                onClick={() => { setCriteria(criteria.filter((_, k) => k !== j)); setOptions(options.map((o) => ({ ...o, scores: o.scores.filter((_, k) => k !== j) }))); }}>Remove</button>
            </div>
          ))}
        </div>
        <button type="button" className="btn-secondary mt-2 min-h-[44px]"
          onClick={() => { setCriteria([...criteria, { name: 'New criterion', weight: 10 }]); setOptions(options.map((o) => ({ ...o, scores: [...o.scores, 5] }))); }}>Add a criterion</button>
      </div>
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
            <th className={thCls}>Option</th>
            {criteria.map((c, j) => <th key={j} className={thCls}>{c.name} (weight {totalWeight ? Math.round((Math.max(0, c.weight) / totalWeight) * 100) : 0}%)</th>)}
            <th className={thCls}>Score</th><th className={thCls}><span className="sr-only">Remove</span></th>
          </tr></thead>
          <tbody>
            {options.map((o, i) => (
              <tr key={i} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className={tdCls}><input className={inputCls + ' min-w-[140px]'} aria-label="Option" value={o.name}
                  onChange={(e) => setOptions(options.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} /></td>
                {criteria.map((c, j) => (
                  <td key={j} className={tdCls}>
                    <input type="number" min={1} max={10} step={0.5} className={inputCls + ' w-20'}
                      aria-label={`${o.name} score for ${c.name}`} value={o.scores[j] ?? 5}
                      onChange={(e) => setOptions(options.map((x, k) => k === i
                        ? { ...x, scores: x.scores.map((s, m) => (m === j ? Math.min(10, Math.max(1, parseFloat(e.target.value) || 1)) : s)) } : x))} />
                  </td>
                ))}
                <td className={tdCls + ' font-bold'}>{(scored.find((s) => s.idx === i)?.score || 0).toFixed(2)}</td>
                <td className={tdCls}><button type="button" className="btn-secondary min-h-[44px] px-3" disabled={options.length <= 1}
                  onClick={() => setOptions(options.filter((_, k) => k !== i))}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn-secondary min-h-[44px]"
        onClick={() => setOptions([...options, { name: 'New option', scores: criteria.map(() => 5) }])}>Add an option</button>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Tipping point for each weight</span>
        <div className={tableWrapCls}>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
              <th className={thCls}>Criterion</th><th className={thCls}>Weight</th><th className={thCls}>Share</th>
              <th className={thCls}>Winner changes if</th><th className={thCls}>New winner</th>
            </tr></thead>
            <tbody>
              {criteria.map((c, j) => {
                const tip = tips[j];
                return (
                  <tr key={j} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                    <td className={tdCls + ' font-semibold'}>{c.name}</td>
                    <td className={tdCls}>{c.weight}</td>
                    <td className={tdCls}>{totalWeight ? Math.round((Math.max(0, c.weight) / totalWeight) * 100) : 0}%</td>
                    <td className={tdCls}>{tip ? `${tip.w > tip.weight ? 'Raised above' : 'Lowered below'} ${tip.w.toFixed(1)}` : 'No single change'}</td>
                    <td className={tdCls}>{tip ? tip.name : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm">Each line moves one weight and keeps the others fixed. At the number shown the two options tie; go past it and the new winner takes first place. A gap under 0.5 points is a close call — small changes in your scores could swap the order. If the result feels wrong, a score is off, a criterion is missing, or a weight does not match what you really care about.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <DlBtn text={csv} filename="decision-matrix.csv" label="Download CSV" type="text/csv" />
        {MATRIX_EXAMPLES.map((ex) => (
          <button key={ex.label} type="button" className="btn-secondary min-h-[44px]" onClick={() => loadExample(ex)}>Try: {ex.label}</button>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => loadExample(MATRIX_EXAMPLES[0])}>Reset</button>
      </div>
    </div>
  );
}

/* ---------------- Dilution Calculator ---------------- */

const DILUTION_CURRENCIES: Record<string, string> = { USD: '$', EUR: '€', GBP: '£' };
function DilutionTool() {
  const [currency, setCurrency] = useState('USD');
  const [own, setOwn] = useState(50);
  const [raise, setRaise] = useState(500000);
  const [pre, setPre] = useState(4500000);
  const [pool, setPool] = useState(0);
  const sym = DILUTION_CURRENCIES[currency] || '$';
  const fmtMoney = (n: number) => (n < 0 ? '-' : '') + sym + Math.abs(Math.round(n)).toLocaleString('en-US');
  const post = pre + raise;
  const investorShare = post > 0 ? raise / post : 0;
  const poolShare = Math.min(100, Math.max(0, pool)) / 100;
  const keep = 1 - investorShare - poolShare;
  const newOwn = own * keep;
  const otherExisting = (100 - own) * keep;
  const dilutedBy = own > 0 ? (1 - newOwn / own) * 100 : 0;
  const valueNow = (newOwn / 100) * post;
  const valueBefore = (own / 100) * pre;
  const invalid = keep <= 0 || own <= 0 || own > 100 || pre <= 0 || raise < 0;
  const summary = `After raising ${fmtMoney(raise)} at a ${fmtMoney(pre)} pre-money valuation (${fmtMoney(post)} post-money), investors own ${(investorShare * 100).toFixed(1)}%${pool ? ` and the new option pool takes ${pool}%` : ''}. My stake goes from ${own}% to ${newOwn.toFixed(1)}%, worth ${fmtMoney(valueNow)} on paper.`;

  return (
    <div className="space-y-4">
      <p className="text-sm">How much of your company will you own after this round? Enter your stake today, the raise, the valuation and any new option pool. The pool is assumed to be carved out before the money comes in (the usual term-sheet ask), so only existing holders are diluted by it. SAFEs or notes converting in the round dilute you further.</p>
      {invalid ? (
        <p className="text-sm" role="status">Those numbers cannot all be true at once — the investors’ share plus the new pool must leave something for existing holders, and your stake must be between 0 and 100%. Check the raise against the pre-money valuation.</p>
      ) : (
        <p className="text-sm" role="status">Your ownership after the round is <strong>{newOwn.toFixed(1)}%</strong>. Investors get {(investorShare * 100).toFixed(1)}% for {fmtMoney(raise)}. You go from {own}% to {newOwn.toFixed(1)}%, worth {fmtMoney(valueNow)} on paper (was {fmtMoney(valueBefore)} of the pre-money valuation).</p>
      )}
      <StatCards items={[
        ['Post-money valuation', fmtMoney(post)],
        ['Investors own', (investorShare * 100).toFixed(1) + '%'],
        ['You were diluted by', dilutedBy.toFixed(1) + '% of your stake'],
      ]} />
      {!invalid ? (
        <div>
          <div className="flex h-8 overflow-hidden rounded-xl text-xs font-semibold text-white" role="img"
            aria-label={`Ownership after the round: you ${newOwn.toFixed(1)}%, other existing holders ${otherExisting.toFixed(1)}%, new investors ${(investorShare * 100).toFixed(1)}%, option pool ${pool}%`}>
            <div className="flex items-center justify-center bg-[#2b8bf2]" style={{ width: newOwn + '%' }}>{newOwn >= 8 ? 'You ' + newOwn.toFixed(1) + '%' : ''}</div>
            <div className="flex items-center justify-center bg-[#7b7f8a]" style={{ width: otherExisting + '%' }}>{otherExisting >= 8 ? 'Others ' + otherExisting.toFixed(1) + '%' : ''}</div>
            <div className="flex items-center justify-center bg-[#e8590c]" style={{ width: investorShare * 100 + '%' }}>{investorShare * 100 >= 8 ? 'Investors ' + (investorShare * 100).toFixed(1) + '%' : ''}</div>
            {poolShare > 0 ? <div className="flex items-center justify-center bg-[#2f9e44]" style={{ width: poolShare * 100 + '%' }}>{pool >= 8 ? 'Pool ' + pool + '%' : ''}</div> : null}
          </div>
          <p className="mt-1.5 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">You {newOwn.toFixed(1)}% · other existing holders {otherExisting.toFixed(1)}% · new investors {(investorShare * 100).toFixed(1)}%{pool ? ` · new option pool ${pool}%` : ''}. Most priced rounds sell 15–25% of the company; add a pool and founders often lose 20–30% of their stake in one round.</p>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Currency">
          <select className={inputCls} value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {Object.keys(DILUTION_CURRENCIES).map((c) => <option key={c} value={c}>{c} {DILUTION_CURRENCIES[c]}</option>)}
          </select>
        </Field>
        <Field label="Your ownership today (%)">
          <input type="number" min={0} max={100} className={inputCls} value={own} onChange={(e) => parseNum(e.target.value, setOwn)} />
        </Field>
        <Field label={`Amount raised (${sym})`}>
          <input type="number" min={0} className={inputCls} value={raise} onChange={(e) => parseNum(e.target.value, setRaise)} />
        </Field>
        <Field label={`Pre-money valuation (${sym})`}>
          <input type="number" min={0} className={inputCls} value={pre} onChange={(e) => parseNum(e.target.value, setPre)} />
        </Field>
        <Field label="New option pool (% after the round, 0 if none)">
          <input type="number" min={0} max={90} className={inputCls} value={pool} onChange={(e) => parseNum(e.target.value, setPool)} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setOwn(80); setRaise(250000); setPre(2000000); setPool(0); }}>Try: Pre-seed</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setOwn(60); setRaise(1500000); setPre(8000000); setPool(10); }}>Try: Seed with pool</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setOwn(45); setRaise(10000000); setPre(40000000); setPool(5); }}>Try: Series A</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setOwn(50); setRaise(500000); setPre(4500000); setPool(0); setCurrency('USD'); }}>Reset</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Post-money is pre-money plus the raise. Investors own the raise divided by post-money. Your new stake is your old stake times what is left after the investors’ share and the new pool. A higher valuation means less dilution for the same raise — but one you cannot grow into makes the next round harder.</p>
    </div>
  );
}

/* ---------------- Database Schema Visualizer ---------------- */

interface SchemaColumn { name: string; type: string; pk: boolean; fk: boolean; uq: boolean; notNull: boolean }
interface SchemaTable { name: string; columns: SchemaColumn[] }
interface SchemaRelation { fromTable: string; fromCols: string[]; toTable: string; toCols: string[]; oneToOne: boolean }

const SCHEMA_SAMPLE_PG = `-- A small SaaS: workspaces, people, projects and billing
CREATE TABLE workspaces (
  id bigserial PRIMARY KEY,
  name text NOT NULL,
  slug varchar(60) NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE users (
  id bigserial PRIMARY KEY,
  workspace_id bigint NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text,
  role text NOT NULL DEFAULT 'member',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE projects (
  id bigserial PRIMARY KEY,
  workspace_id bigint NOT NULL REFERENCES workspaces,
  owner_id bigint REFERENCES users (id),
  name text NOT NULL,
  archived boolean NOT NULL DEFAULT false
);
CREATE TABLE tasks (
  id bigserial PRIMARY KEY,
  project_id bigint NOT NULL,
  assignee_id bigint,
  title text NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'todo',
  due_on date,
  CONSTRAINT tasks_project_fk FOREIGN KEY (project_id) REFERENCES projects (id)
);
CREATE TABLE "task_comments" (
  task_id bigint NOT NULL REFERENCES tasks (id),
  position int NOT NULL,
  author_id bigint NOT NULL REFERENCES users (id),
  body text NOT NULL,
  PRIMARY KEY (task_id, position)
);
CREATE TABLE plans (
  id text PRIMARY KEY,
  name text NOT NULL,
  price_cents integer NOT NULL,
  billing_interval text NOT NULL
);
CREATE TABLE subscriptions (
  id bigserial PRIMARY KEY,
  workspace_id bigint NOT NULL UNIQUE,
  plan_id text NOT NULL REFERENCES plans (id),
  status text NOT NULL,
  renews_on date
);
ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_workspace_fk FOREIGN KEY (workspace_id) REFERENCES workspaces (id);
ALTER TABLE tasks ADD FOREIGN KEY (assignee_id) REFERENCES users (id);
CREATE INDEX tasks_project_idx ON tasks (project_id);`;

const SCHEMA_SAMPLE_MYSQL = `CREATE TABLE \`customers\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`email\` varchar(190) NOT NULL,
  \`name\` varchar(120) DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`customers_email_uq\` (\`email\`)
) ENGINE=InnoDB;
CREATE TABLE \`orders\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`customer_id\` int NOT NULL,
  \`total_cents\` int NOT NULL DEFAULT 0,
  \`placed_at\` datetime NOT NULL,
  PRIMARY KEY (\`id\`),
  CONSTRAINT \`orders_customer_fk\` FOREIGN KEY (\`customer_id\`) REFERENCES \`customers\` (\`id\`)
) ENGINE=InnoDB;`;

const SCHEMA_SAMPLE_SQLITE = `CREATE TABLE authors (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  bio TEXT
);
CREATE TABLE books (
  id INTEGER PRIMARY KEY,
  author_id INTEGER NOT NULL REFERENCES authors(id),
  title TEXT NOT NULL,
  isbn TEXT UNIQUE,
  published_year INTEGER
);`;

const SCHEMA_SAMPLE_DBML = `Table workspaces {
  id bigint [pk]
  name varchar [not null]
  slug varchar [unique, not null]
}
Table users {
  id bigint [pk]
  workspace_id bigint [not null, ref: > workspaces.id]
  email varchar [unique, not null]
  full_name varchar
}
Table projects {
  id bigint [pk]
  workspace_id bigint [not null]
  owner_id bigint
  name varchar [not null]
}
Ref: projects.workspace_id > workspaces.id
Ref: projects.owner_id > users.id`;

function cleanIdent(s: string): string {
  return s.trim().replace(/^["`\[]|["`\]]$/g, '').split('.').pop()!.replace(/^["`\[]|["`\]]$/g, '');
}
function splitTopLevel(body: string): string[] {
  const parts: string[] = [];
  let depth = 0, cur = '', quote = '';
  for (const ch of body) {
    if (quote) { cur += ch; if (ch === quote) quote = ''; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; cur += ch; continue; }
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}
function parenList(s: string): string[] {
  const m = s.match(/\(([^)]*)\)/);
  return m ? m[1].split(',').map((x) => cleanIdent(x.trim().split(/\s+/)[0])).filter(Boolean) : [];
}

function parseSchema(text: string, mode: string): { tables: SchemaTable[]; relations: SchemaRelation[]; problems: string[] } {
  const tables: SchemaTable[] = [];
  const relations: SchemaRelation[] = [];
  const problems: string[] = [];
  const byName = new Map<string, SchemaTable>();
  const addTable = (name: string): SchemaTable => {
    const key = name.toLowerCase();
    if (!byName.has(key)) { const t = { name, columns: [] }; byName.set(key, t); tables.push(t); }
    return byName.get(key)!;
  };
  const isDbml = mode === 'dbml' || (mode === 'auto' && /^\s*Table\s+\w+\s*\{/m.test(text) && !/CREATE\s+TABLE/i.test(text));

  if (isDbml) {
    const aliases = new Map<string, string>();
    const tableRe = /Table\s+("?[\w.]+"?)(?:\s+as\s+(\w+))?\s*\{([\s\S]*?)\n\}/gi;
    let m: RegExpExecArray | null;
    while ((m = tableRe.exec(text))) {
      const t = addTable(cleanIdent(m[1]));
      if (m[2]) aliases.set(m[2].toLowerCase(), t.name);
      for (const rawLine of m[3].split('\n')) {
        const line = rawLine.trim();
        if (!line || line.startsWith('//') || /^(indexes|note)\b/i.test(line)) continue;
        const cm = line.match(/^("?[\w]+"?)\s+([\w()[\], ]+?)(?:\s*\[([^\]]*)\])?\s*$/);
        if (!cm) continue;
        const settings = (cm[3] || '').toLowerCase();
        const col: SchemaColumn = {
          name: cleanIdent(cm[1]), type: cm[2].trim(),
          pk: /\bpk\b|primary key/.test(settings), fk: false,
          uq: /\bunique\b/.test(settings), notNull: /not null/.test(settings),
        };
        t.columns.push(col);
        const ref = (cm[3] || '').match(/ref:\s*([<>-])\s*([\w.]+)\.([\w]+)/i);
        if (ref) {
          col.fk = ref[1] !== '<';
          relations.push(ref[1] === '<'
            ? { fromTable: cleanIdent(ref[2]), fromCols: [ref[3]], toTable: t.name, toCols: [col.name], oneToOne: false }
            : { fromTable: t.name, fromCols: [col.name], toTable: cleanIdent(ref[2]), toCols: [ref[3]], oneToOne: ref[1] === '-' });
        }
      }
    }
    const refRe = /Ref(?:\s+\w+)?:\s*([\w.]+)\.([\w]+)\s*(<>|>|<|-)\s*([\w.]+)\.([\w]+)/gi;
    while ((m = refRe.exec(text))) {
      const left = aliases.get(m[1].toLowerCase()) || cleanIdent(m[1]);
      const right = aliases.get(m[4].toLowerCase()) || cleanIdent(m[4]);
      if (m[3] === '<') relations.push({ fromTable: right, fromCols: [m[5]], toTable: left, toCols: [m[2]], oneToOne: false });
      else relations.push({ fromTable: left, fromCols: [m[2]], toTable: right, toCols: [m[5]], oneToOne: m[3] === '-' || m[3] === '<>' });
    }
  } else {
    const noComments = text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
    const statements = noComments.split(';');
    for (const stmt of statements) {
      const create = stmt.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?("[^"]+"|`[^`]+`|\[[\w ]+\]|[\w.]+)\s*\(/i);
      if (create) {
        const t = addTable(cleanIdent(create[1]));
        const start = stmt.indexOf('(', create.index);
        let depth = 0, end = stmt.length;
        for (let i = start; i < stmt.length; i++) {
          if (stmt[i] === '(') depth++;
          if (stmt[i] === ')') { depth--; if (!depth) { end = i; break; } }
        }
        for (const part of splitTopLevel(stmt.slice(start + 1, end))) {
          const line = part.trim();
          if (!line) continue;
          const fkMatch = line.match(/FOREIGN\s+KEY\s*\(([^)]*)\)\s*REFERENCES\s+("[^"]+"|`[^`]+`|[\w.]+)\s*(?:\(([^)]*)\))?/i);
          if (fkMatch) {
            relations.push({
              fromTable: t.name,
              fromCols: fkMatch[1].split(',').map((x) => cleanIdent(x)),
              toTable: cleanIdent(fkMatch[2]),
              toCols: fkMatch[3] ? fkMatch[3].split(',').map((x) => cleanIdent(x)) : [],
              oneToOne: false,
            });
            continue;
          }
          if (/^PRIMARY\s+KEY/i.test(line)) {
            for (const cn of parenList(line)) {
              const col = t.columns.find((c) => c.name.toLowerCase() === cn.toLowerCase());
              if (col) col.pk = true;
            }
            continue;
          }
          if (/^UNIQUE\b/i.test(line)) {
            const cols = parenList(line);
            if (cols.length === 1) {
              const col = t.columns.find((c) => c.name.toLowerCase() === cols[0].toLowerCase());
              if (col) col.uq = true;
            }
            continue;
          }
          if (/^(CONSTRAINT|KEY|INDEX|CHECK|EXCLUDE)\b/i.test(line)) continue;
          const cm = line.match(/^("[^"]+"|`[^`]+`|\[[\w ]+\]|[\w]+)\s+([\s\S]+)$/);
          if (!cm) continue;
          const rest = cm[2].trim();
          const typeMatch = rest.match(/^([\w]+(?:\s*\(\s*[\d, ]+\))?(?:\s+(?:precision|varying|with time zone|without time zone))?)/i);
          const col: SchemaColumn = {
            name: cleanIdent(cm[1]),
            type: typeMatch ? typeMatch[1].replace(/\s+/g, ' ') : rest.split(/\s+/)[0],
            pk: /PRIMARY\s+KEY/i.test(rest), fk: false,
            uq: /\bUNIQUE\b/i.test(rest), notNull: /NOT\s+NULL/i.test(rest),
          };
          t.columns.push(col);
          const ref = rest.match(/REFERENCES\s+("[^"]+"|`[^`]+`|[\w.]+)\s*(?:\(([^)]*)\))?/i);
          if (ref) {
            col.fk = true;
            relations.push({
              fromTable: t.name, fromCols: [col.name], toTable: cleanIdent(ref[1]),
              toCols: ref[2] ? ref[2].split(',').map((x) => cleanIdent(x)) : [], oneToOne: false,
            });
          }
        }
        continue;
      }
      const alter = stmt.match(/ALTER\s+TABLE\s+(?:ONLY\s+)?("[^"]+"|`[^`]+`|[\w.]+)[\s\S]*?FOREIGN\s+KEY\s*\(([^)]*)\)\s*REFERENCES\s+("[^"]+"|`[^`]+`|[\w.]+)\s*(?:\(([^)]*)\))?/i);
      if (alter) {
        relations.push({
          fromTable: cleanIdent(alter[1]),
          fromCols: alter[2].split(',').map((x) => cleanIdent(x)),
          toTable: cleanIdent(alter[3]),
          toCols: alter[4] ? alter[4].split(',').map((x) => cleanIdent(x)) : [],
          oneToOne: false,
        });
      }
    }
  }

  // Resolve FK flags, one-to-one, defaults and problems.
  for (const rel of relations) {
    const from = byName.get(rel.fromTable.toLowerCase());
    const to = byName.get(rel.toTable.toLowerCase());
    if (!from) { problems.push(`Relation from “${rel.fromTable}”, which is not in the pasted schema.`); continue; }
    if (!to) { problems.push(`“${rel.fromTable}” references “${rel.toTable}”, which is not in the pasted schema — that relation cannot be drawn.`); continue; }
    rel.fromTable = from.name; rel.toTable = to.name;
    if (!rel.toCols.length) {
      const pk = to.columns.find((c) => c.pk);
      if (pk) rel.toCols = [pk.name];
    }
    for (const cn of rel.fromCols) {
      const col = from.columns.find((c) => c.name.toLowerCase() === cn.toLowerCase());
      if (col) col.fk = true;
      else problems.push(`“${from.name}” has no column “${cn}” for its relation to “${to.name}”.`);
    }
    for (const cn of rel.toCols) {
      if (!to.columns.some((c) => c.name.toLowerCase() === cn.toLowerCase())) {
        problems.push(`“${to.name}” has no column “${cn}” that “${from.name}” points at.`);
      }
    }
    const fromCols = rel.fromCols.map((cn) => from.columns.find((c) => c.name.toLowerCase() === cn.toLowerCase())).filter(Boolean) as SchemaColumn[];
    const pkCols = from.columns.filter((c) => c.pk);
    if (fromCols.length === 1 && (fromCols[0].uq || (pkCols.length === 1 && pkCols[0] === fromCols[0]))) rel.oneToOne = true;
  }
  if (!tables.length) problems.push('No tables found. Paste CREATE TABLE statements or DBML Table blocks.');
  return { tables, relations: relations.filter((r) => byName.has(r.fromTable.toLowerCase()) && byName.has(r.toTable.toLowerCase())), problems };
}

function SchemaVizTool() {
  const [text, setText] = useState(SCHEMA_SAMPLE_PG);
  const [mode, setMode] = useState('auto');
  const [zoom, setZoom] = useState(100);
  const [dark, setDark] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { tables, relations, problems } = useMemo(() => parseSchema(text, mode), [text, mode]);
  const colCount = tables.reduce((a, t) => a + t.columns.length, 0);

  // Layout: referenced tables left, referencing tables right; unlinked in a row underneath.
  const linked = new Set<string>();
  relations.forEach((r) => { linked.add(r.fromTable); linked.add(r.toTable); });
  const depthOf = new Map<string, number>();
  const depth = (name: string, seen: Set<string>): number => {
    if (depthOf.has(name)) return depthOf.get(name)!;
    if (seen.has(name)) return 0;
    seen.add(name);
    const refs = relations.filter((r) => r.fromTable === name && r.toTable !== name);
    const d = refs.length ? 1 + Math.max(...refs.map((r) => depth(r.toTable, seen))) : 0;
    depthOf.set(name, d);
    return d;
  };
  const BOX_W = 230, HEAD_H = 30, ROW_H = 21, GAP_X = 90, GAP_Y = 26;
  const boxH = (t: SchemaTable) => HEAD_H + Math.max(1, t.columns.length) * ROW_H + 8;
  const columns = new Map<number, SchemaTable[]>();
  const unlinked: SchemaTable[] = [];
  for (const t of tables) {
    if (!linked.has(t.name)) { unlinked.push(t); continue; }
    const d = depth(t.name, new Set());
    if (!columns.has(d)) columns.set(d, []);
    columns.get(d)!.push(t);
  }
  const pos = new Map<string, { x: number; y: number; h: number }>();
  let mainH = 0;
  [...columns.keys()].sort((a, b) => a - b).forEach((d) => {
    let y = 10;
    for (const t of columns.get(d)!) {
      pos.set(t.name, { x: 10 + d * (BOX_W + GAP_X), y, h: boxH(t) });
      y += boxH(t) + GAP_Y;
    }
    mainH = Math.max(mainH, y);
  });
  const maxDepth = columns.size ? Math.max(...columns.keys()) : 0;
  let unlinkedY = mainH + 10, unlinkedX = 10, rowH = 0;
  const totalW = Math.max(10 + (maxDepth + 1) * (BOX_W + GAP_X) - GAP_X + 10, 320);
  for (const t of unlinked) {
    if (unlinkedX + BOX_W > totalW && unlinkedX > 10) { unlinkedX = 10; unlinkedY += rowH + GAP_Y; rowH = 0; }
    pos.set(t.name, { x: unlinkedX, y: unlinkedY, h: boxH(t) });
    unlinkedX += BOX_W + GAP_X;
    rowH = Math.max(rowH, boxH(t));
  }
  const totalH = (unlinked.length ? unlinkedY + rowH : mainH) + 10;
  const colY = (t: SchemaTable, colName: string) => {
    const p = pos.get(t.name)!;
    const i = Math.max(0, t.columns.findIndex((c) => c.name.toLowerCase() === colName.toLowerCase()));
    return p.y + HEAD_H + i * ROW_H + ROW_H / 2;
  };
  const ink = dark ? '#f2f2f4' : '#14161c';
  const paper = dark ? '#161618' : '#ffffff';
  const line = dark ? '#9a9aa0' : '#7b7f8a';
  const headBg = dark ? '#323238' : '#eef3fb';

  const svgString = () => {
    if (!svgRef.current) return '';
    const clone = svgRef.current.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(totalW));
    clone.setAttribute('height', String(totalH));
    return new XMLSerializer().serializeToString(clone);
  };
  const downloadPng = () => {
    const svg = svgString();
    if (!svg) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = totalW * 2; canvas.height = totalH * 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = paper; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => { if (blob) downloadBlob(blob, 'schema.png'); }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };

  const samples: [string, string][] = [
    ['PostgreSQL sample', SCHEMA_SAMPLE_PG], ['MySQL sample', SCHEMA_SAMPLE_MYSQL],
    ['SQLite sample', SCHEMA_SAMPLE_SQLITE], ['DBML sample', SCHEMA_SAMPLE_DBML],
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm">Paste your schema and get a diagram of every table, its keys and how the tables point at each other. PostgreSQL, MySQL and SQLite CREATE TABLE statements work as they are — indexes, views and inserts are skipped — and so does DBML. Tables that others point at sit on the left; a fork marks the many side and a bar the one side.</p>
      <div className="flex flex-wrap gap-2">
        {samples.map(([label, sample]) => (
          <button key={label} type="button" className="btn-secondary min-h-[44px]" onClick={() => setText(sample)}>{label}</button>
        ))}
      </div>
      <Field label="Your schema (CREATE TABLE statements or DBML)">
        <textarea rows={12} className={inputCls + ' font-mono'} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Read as">
          <select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="auto">Auto</option>
            <option value="sql">SQL</option>
            <option value="dbml">DBML</option>
          </select>
        </Field>
        <Field label={`Zoom ${zoom}%`}>
          <input type="range" min={40} max={200} step={10} className="min-h-[44px]" value={zoom}
            onChange={(e) => setZoom(parseInt(e.target.value, 10))} />
        </Field>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setZoom(100)}>Fit 100%</button>
        <button type="button" className="btn-secondary min-h-[44px]" aria-pressed={dark} onClick={() => setDark(!dark)}>{dark ? 'Light diagram' : 'Dark diagram'}</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => downloadBlob(new Blob([svgString()], { type: 'image/svg+xml' }), 'schema.svg')}>Download SVG</button>
        <button type="button" className="btn-primary min-h-[44px]" onClick={downloadPng}>Download PNG</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setText(SCHEMA_SAMPLE_PG)}>Reset to the sample</button>
      </div>
      <p className="text-sm" role="status">Tables {tables.length} · Columns {colCount} · Relations {relations.length} · Problems {problems.length}. PK is a primary key, FK a foreign key, UQ a unique column. A foreign key on a unique column (or the whole primary key) is drawn one-to-one.</p>
      {problems.length ? (
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {problems.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      ) : null}
      <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]" style={{ background: paper }}>
        <svg ref={svgRef} viewBox={`0 0 ${totalW} ${totalH}`} width={Math.round(totalW * zoom / 100)} height={Math.round(totalH * zoom / 100)}
          role="img" aria-label={`Entity diagram: ${tables.length} tables, ${relations.length} relations`}>
          <rect x={0} y={0} width={totalW} height={totalH} fill={paper} />
          {relations.map((r, i) => {
            const from = tables.find((t) => t.name === r.fromTable)!;
            const to = tables.find((t) => t.name === r.toTable)!;
            const fp = pos.get(r.fromTable)!, tp = pos.get(r.toTable)!;
            const y1 = colY(from, r.fromCols[0] || '');
            const y2 = colY(to, r.toCols[0] || '');
            const selfRef = r.fromTable === r.toTable;
            const x1 = selfRef ? fp.x + BOX_W : fp.x;
            const x2 = tp.x + BOX_W;
            const midX = selfRef ? x1 + 36 : (x1 + x2) / 2;
            const path = selfRef
              ? `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x1} ${y2}`
              : `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
            return (
              <g key={i} stroke={line} fill="none" strokeWidth={1.4}>
                <path d={path} />
                {r.oneToOne
                  ? <path d={`M ${x1 - 8} ${y1 - 6} L ${x1 - 8} ${y1 + 6}`} />
                  : <path d={`M ${x1} ${y1} L ${x1 - 11} ${y1 - 6} M ${x1} ${y1} L ${x1 - 11} ${y1} M ${x1} ${y1} L ${x1 - 11} ${y1 + 6}`} />}
                <path d={`M ${x2 + 8} ${y2 - 6} L ${x2 + 8} ${y2 + 6}`} />
              </g>
            );
          })}
          {tables.map((t) => {
            const p = pos.get(t.name)!;
            return (
              <g key={t.name}>
                <rect x={p.x} y={p.y} width={BOX_W} height={p.h} rx={8} fill={paper} stroke={line} />
                <path d={`M ${p.x} ${p.y + HEAD_H} L ${p.x + BOX_W} ${p.y + HEAD_H}`} stroke={line} />
                <rect x={p.x + 1} y={p.y + 1} width={BOX_W - 2} height={HEAD_H - 2} rx={7} fill={headBg} />
                <text x={p.x + 10} y={p.y + 20} fontSize={13} fontWeight={700} fill={ink} fontFamily="ui-monospace, monospace">{t.name}</text>
                {t.columns.map((c, i) => {
                  const y = p.y + HEAD_H + i * ROW_H + 15;
                  const badges = [c.pk ? 'PK' : '', c.fk ? 'FK' : '', c.uq ? 'UQ' : ''].filter(Boolean).join(' ');
                  return (
                    <g key={c.name + i}>
                      <text x={p.x + 10} y={y} fontSize={12} fill={ink} fontFamily="ui-monospace, monospace">
                        {c.name}{c.notNull ? ' *' : ''}
                      </text>
                      <text x={p.x + BOX_W - 10} y={y} fontSize={11} fill={line} textAnchor="end" fontFamily="ui-monospace, monospace">
                        {c.type}{badges ? '  ' + badges : ''}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Inline REFERENCES, FOREIGN KEY clauses and ALTER TABLE … ADD FOREIGN KEY are all read, with quoted names, schema-qualified names and composite keys. DBML Table blocks, inline refs and Ref lines (&gt;, &lt;, -, &lt;&gt;) work too; enums, notes and indexes are skipped. A missing relation usually means the referenced table was not pasted, or its name is spelled differently. * means NOT NULL.</p>
    </div>
  );
}

/* ---------------- Database Size Estimator ---------------- */

interface DbTableInput { name: string; rows: number; perMonth: number; columns: string; indexes: string }
const DB_SAAS: DbTableInput[] = [
  { name: 'users', rows: 50000, perMonth: 4000,
    columns: ['id uuid', 'email text 26', 'name text 14', 'password_hash text 60', 'plan smallint', 'is_active boolean', 'settings jsonb 180', 'created_at timestamptz', 'updated_at timestamptz'].join('\n'),
    indexes: ['id', 'email'].join('\n') },
  { name: 'events', rows: 12000000, perMonth: 3000000,
    columns: ['id bigint', 'user_id uuid', 'name text 18', 'properties jsonb 220', 'created_at timestamptz'].join('\n'),
    indexes: ['id', 'user_id, created_at'].join('\n') },
];
const DB_SHOP: DbTableInput[] = [
  { name: 'orders', rows: 800000, perMonth: 60000,
    columns: ['id bigint', 'customer_id bigint', 'status text 9', 'total_cents integer', 'notes text 80', 'placed_at timestamptz'].join('\n'),
    indexes: ['id', 'customer_id, placed_at'].join('\n') },
  { name: 'order_items', rows: 2400000, perMonth: 180000,
    columns: ['id bigint', 'order_id bigint', 'sku text 12', 'quantity smallint', 'price_cents integer'].join('\n'),
    indexes: ['id', 'order_id'].join('\n') },
];

interface DbColumn { name: string; type: string; size: number; align: number; header: number }
function parseDbColumn(line: string): DbColumn | null {
  const clean = line.trim().replace(/,$/, '');
  if (!clean || clean.startsWith('--')) return null;
  const m = clean.match(/^"?([\w]+)"?\s+(.+)$/);
  if (!m) return null;
  const name = m[1];
  let rest = m[2].trim().toLowerCase();
  const avgMatch = rest.match(/\s(\d+(?:\.\d+)?)\s*$/);
  let avg = avgMatch ? parseFloat(avgMatch[1]) : NaN;
  if (avgMatch) rest = rest.slice(0, avgMatch.index).trim();
  rest = rest.replace(/\b(not null|null|primary key|unique|default.*|references.*)$/, '').trim();
  const varchar = rest.match(/^(?:var)?char\((\d+)\)/);
  let type = rest.replace(/\(.*\)/, '').trim();
  const aliases: Record<string, string> = {
    int: 'integer', int4: 'integer', int8: 'bigint', int2: 'smallint', bool: 'boolean',
    timestamptz: 'timestamp', 'timestamp with time zone': 'timestamp', 'timestamp without time zone': 'timestamp',
    float4: 'real', float8: 'double precision', serial: 'integer', bigserial: 'bigint', varchar: 'text', char: 'text',
  };
  if (aliases[type]) type = aliases[type];
  if (varchar && !Number.isFinite(avg)) avg = Math.min(parseInt(varchar[1], 10), 40);
  const fixed: Record<string, [number, number]> = {
    smallint: [2, 2], integer: [4, 4], bigint: [8, 8], real: [4, 4],
    'double precision': [8, 8], uuid: [16, 1], boolean: [1, 1], timestamp: [8, 8], date: [4, 4],
  };
  if (fixed[type]) return { name, type, size: fixed[type][0], align: fixed[type][1], header: 0 };
  if (type === 'numeric' || type === 'decimal') {
    const digits = Number.isFinite(avg) ? avg : 10;
    const size = 2 * Math.ceil(digits / 4) + 3;
    return { name, type: `numeric (${digits} digits)`, size, align: 1, header: size <= 126 ? 1 : 4 };
  }
  // text, jsonb, json, bytea and anything else variable-length
  const size = Number.isFinite(avg) ? avg : 20;
  const big = size > 126;
  return { name, type, size, align: big ? 4 : 1, header: big ? 4 : 1 };
}
function dbRowLayout(cols: DbColumn[]): { bytes: number; padding: number } {
  let offset = 24; // tuple header
  let data = 0;
  for (const c of cols) {
    const aligned = Math.ceil(offset / c.align) * c.align;
    offset = aligned + c.header + c.size;
    data += c.header + c.size;
  }
  const rounded = Math.ceil(offset / 8) * 8;
  return { bytes: rounded + 4, padding: rounded - 24 - data }; // +4 page line pointer
}
function dbTableBytes(rows: number, bytesPerRow: number, fillPct: number): { bytes: number; rowsPerPage: number } {
  const usable = Math.floor((8192 - 24) * Math.min(100, Math.max(10, fillPct)) / 100);
  const rowsPerPage = Math.max(1, Math.min(291, Math.floor(usable / Math.max(1, bytesPerRow))));
  const pages = rows > 0 ? Math.ceil(rows / rowsPerPage) : 0;
  return { bytes: pages * 8192, rowsPerPage };
}
function dbIndexBytes(rows: number, entryBytes: number, fillPct: number): number {
  if (rows <= 0) return 8192;
  const leafCap = Math.max(1, Math.floor((8192 - 24) * Math.min(100, Math.max(10, fillPct)) / 100 / entryBytes));
  let level = Math.ceil(rows / leafCap);
  let pages = level;
  const fanout = Math.max(2, Math.floor((8192 - 24) * 0.7 / entryBytes));
  while (level > 1) { level = Math.ceil(level / fanout); pages += level; }
  return (pages + 1) * 8192; // + metapage
}
const fmtBytes = (n: number): string => {
  if (n >= 1024 ** 3) return (n / 1024 ** 3).toFixed(1) + ' GB';
  if (n >= 1024 ** 2) return (n / 1024 ** 2).toFixed(n >= 100 * 1024 ** 2 ? 0 : 1) + ' MB';
  if (n >= 1024) return (n / 1024).toFixed(0) + ' kB';
  return Math.round(n) + ' B';
};

function DbSizeTool() {
  const [tables, setTables] = useState<DbTableInput[]>(DB_SAAS);
  const [tableFill, setTableFill] = useState(100);
  const [indexFill, setIndexFill] = useState(90);

  const computed = tables.map((t) => {
    const cols = t.columns.split('\n').map(parseDbColumn).filter(Boolean) as DbColumn[];
    const layout = dbRowLayout(cols);
    const sorted = dbRowLayout([...cols].sort((a, b) => b.align - a.align || b.size - a.size));
    const indexLines = t.indexes.split('\n').map((s) => s.trim()).filter(Boolean);
    const indexes = indexLines.map((line) => {
      const names = line.split(',').map((s) => s.trim()).filter(Boolean);
      const keyBytes = names.reduce((a, n) => {
        const col = cols.find((c) => c.name.toLowerCase() === n.toLowerCase());
        return a + (col ? col.header + col.size : 8);
      }, 0);
      const entry = Math.ceil((8 + keyBytes) / 8) * 8 + 4;
      return { line, entry, unknown: names.filter((n) => !cols.some((c) => c.name.toLowerCase() === n.toLowerCase())) };
    });
    const at = (months: number) => {
      const rows = t.rows + t.perMonth * months;
      const table = dbTableBytes(rows, layout.bytes, tableFill);
      const index = indexes.reduce((a, ix) => a + dbIndexBytes(rows, ix.entry, indexFill), 0);
      return { rows, tableBytes: table.bytes, rowsPerPage: table.rowsPerPage, indexBytes: index, total: table.bytes + index };
    };
    return { input: t, cols, layout, sortedBytes: sorted.bytes, indexes, at };
  });
  const totalsAt = (months: number) => computed.reduce(
    (a, c) => { const v = c.at(months); return { rows: a.rows + v.rows, table: a.table + v.tableBytes, index: a.index + v.indexBytes, total: a.total + v.total }; },
    { rows: 0, table: 0, index: 0, total: 0 });
  const now = totalsAt(0), y1 = totalsAt(12), y2 = totalsAt(24), y3 = totalsAt(36);
  const perMonth = tables.reduce((a, t) => a + t.perMonth, 0);
  const biggest = computed.length ? computed.reduce((a, c) => (c.at(36).total > a.at(36).total ? c : a)) : null;
  const biggestShare = biggest && y3.total ? Math.round((biggest.at(36).total / y3.total) * 1000) / 10 : 0;
  const summary = `Estimated size in 36 months: ${fmtBytes(y3.total)}. Today the ${tables.length} tables and their indexes take about ${fmtBytes(now.total)}: ${fmtBytes(now.table)} of rows and ${fmtBytes(now.index)} of indexes. Adding ${perMonth.toLocaleString('en-US')} rows a month, that grows to about ${fmtBytes(y1.total)} in a year, ${fmtBytes(y2.total)} in two and ${fmtBytes(y3.total)} in three.`;
  const csv = toCsvText([['month', 'rows', 'tables', 'indexes', 'total'],
    ...[0, 6, 12, 18, 24, 30, 36].map((mo) => { const v = totalsAt(mo); return [String(mo), String(v.rows), fmtBytes(v.table), fmtBytes(v.index), fmtBytes(v.total)]; })]);
  const patch = (i: number, p: Partial<DbTableInput>) => setTables(tables.map((t, k) => (k === i ? { ...t, ...p } : t)));
  const maxBar = Math.max(1, y3.total);

  return (
    <div className="space-y-4">
      <p className="text-sm">Describe your tables, their columns and how many rows they gain each month, and get a PostgreSQL-style estimate of table and index size today and in 12, 24 and 36 months — row header, alignment and pages included. A rough guide for planning disk and instance size, not a measurement.</p>
      <p className="text-sm" role="status">{summary}{biggest ? ` ${biggest.input.name} is ${biggestShare}% of it by then.` : ''}</p>
      <StatCards items={[
        ['Today', `${fmtBytes(now.total)} · indexes ${fmtBytes(now.index)}`],
        ['In 12 months', `${fmtBytes(y1.total)} · ${y1.rows.toLocaleString('en-US')} rows`],
        ['In 36 months', `${fmtBytes(y3.total)} · indexes ${fmtBytes(y3.index)}`],
      ]} />
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Growth over 36 months (tables + indexes)</span>
        <div className="space-y-1.5">
          {[0, 12, 24, 36].map((mo) => {
            const v = totalsAt(mo);
            return (
              <div key={mo} className="flex items-center gap-2 text-sm">
                <span className="w-16 shrink-0 tabular-nums">{mo === 0 ? 'Today' : mo + ' mo'}</span>
                <div className="flex h-5 flex-1 overflow-hidden rounded bg-[#e6e7ea] dark:bg-[#323238]">
                  <div className="bg-[#2b8bf2]" style={{ width: (v.table / maxBar) * 100 + '%' }} />
                  <div className="bg-[#e8590c]" style={{ width: (v.index / maxBar) * 100 + '%' }} />
                </div>
                <span className="w-20 shrink-0 tabular-nums">{fmtBytes(v.total)}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-1 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Blue is table rows (and TOAST), orange is indexes.</p>
      </div>
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
            <th className={thCls}>Table</th><th className={thCls}>Bytes per row</th><th className={thCls}>Rows per page</th>
            <th className={thCls}>Today</th><th className={thCls}>In 12 months</th><th className={thCls}>In 36 months</th>
          </tr></thead>
          <tbody>
            {computed.map((c, i) => (
              <tr key={i} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className={tdCls + ' font-semibold'}>{c.input.name}</td>
                <td className={tdCls}>{c.layout.bytes}</td>
                <td className={tdCls}>{c.at(0).rowsPerPage}</td>
                <td className={tdCls}>{fmtBytes(c.at(0).total)}</td>
                <td className={tdCls}>{fmtBytes(c.at(12).total)}</td>
                <td className={tdCls}>{fmtBytes(c.at(36).total)}, {c.at(36).rows.toLocaleString('en-US')} rows</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
            <th className={thCls}>Table</th><th className={thCls}>Index on</th><th className={thCls}>Bytes per entry</th>
            <th className={thCls}>Today</th><th className={thCls}>In 36 months</th>
          </tr></thead>
          <tbody>
            {computed.flatMap((c, i) => c.indexes.map((ix, j) => (
              <tr key={i + '-' + j} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                <td className={tdCls}>{c.input.name}</td>
                <td className={tdCls}>{ix.line}{ix.unknown.length ? ` (unknown column: ${ix.unknown.join(', ')} — counted as 8 bytes)` : ''}</td>
                <td className={tdCls}>{ix.entry}</td>
                <td className={tdCls}>{fmtBytes(dbIndexBytes(c.at(0).rows, ix.entry, indexFill))}</td>
                <td className={tdCls}>{fmtBytes(dbIndexBytes(c.at(36).rows, ix.entry, indexFill))}</td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
      <div className={tableWrapCls}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
            <th className={thCls}>Every 6 months</th><th className={thCls}>Rows</th><th className={thCls}>Tables</th>
            <th className={thCls}>Indexes</th><th className={thCls}>Total</th>
          </tr></thead>
          <tbody>
            {[0, 6, 12, 18, 24, 30, 36].map((mo) => {
              const v = totalsAt(mo);
              return (
                <tr key={mo} className="border-b border-[#e6e7ea] last:border-0 dark:border-[#323238]">
                  <td className={tdCls + ' font-semibold'}>{mo === 0 ? 'Today' : 'Month ' + mo}</td>
                  <td className={tdCls}>{v.rows.toLocaleString('en-US')}</td>
                  <td className={tdCls}>{fmtBytes(v.table)}</td>
                  <td className={tdCls}>{fmtBytes(v.index)}</td>
                  <td className={tdCls}>{fmtBytes(v.total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Table fill factor (%)">
          <input type="number" min={10} max={100} className={inputCls} value={tableFill} onChange={(e) => parseNum(e.target.value, setTableFill)} />
        </Field>
        <Field label="Index fill factor (%)">
          <input type="number" min={10} max={100} className={inputCls} value={indexFill} onChange={(e) => parseNum(e.target.value, setIndexFill)} />
        </Field>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">PostgreSQL defaults are 100% for tables and 90% for B-tree indexes. Change them only if you changed them in the database.</p>
      {tables.map((t, i) => {
        const c = computed[i];
        return (
          <section key={i} className="space-y-3 rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Table name"><input className={inputCls} value={t.name} onChange={(e) => patch(i, { name: e.target.value })} /></Field>
              <Field label="Rows now"><input type="number" min={0} className={inputCls} value={t.rows} onChange={(e) => patch(i, { rows: Math.max(0, parseFloat(e.target.value) || 0) })} /></Field>
              <Field label="Added per month"><input type="number" min={0} className={inputCls} value={t.perMonth} onChange={(e) => patch(i, { perMonth: Math.max(0, parseFloat(e.target.value) || 0) })} /></Field>
            </div>
            <Field label="Columns, one per line: name, type, average bytes for text and jsonb (digits for numeric). Pasted SQL column lines work too.">
              <textarea rows={Math.max(4, t.columns.split('\n').length)} className={inputCls + ' font-mono'} value={t.columns}
                onChange={(e) => patch(i, { columns: e.target.value })} />
            </Field>
            <Field label="Indexes, one per line: the columns each covers">
              <textarea rows={Math.max(2, t.indexes.split('\n').length)} className={inputCls + ' font-mono'} value={t.indexes}
                onChange={(e) => patch(i, { indexes: e.target.value })} />
            </Field>
            <p className="text-sm">{c.layout.bytes} bytes a row with its pointer ({c.layout.padding} of padding), {c.at(0).rowsPerPage} rows per page.
              {c.sortedBytes < c.layout.bytes ? ` Listing wider types first would make it ${c.sortedBytes} bytes — column order changes the size because each fixed-size type is aligned.` : ''}
              {c.layout.bytes > 2032 ? ' A row this size moves its largest text or jsonb values to TOAST, counted here at full size; PostgreSQL compresses them first, so the real size is often smaller.' : ''}</p>
            <button type="button" className="btn-secondary min-h-[44px]" disabled={tables.length <= 1}
              onClick={() => setTables(tables.filter((_, k) => k !== i))}>Remove table</button>
          </section>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]"
          onClick={() => setTables([...tables, { name: 'new_table', rows: 10000, perMonth: 1000, columns: 'id bigint\nname text 20\ncreated_at timestamptz', indexes: 'id' }])}>Add table</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setTables(DB_SAAS)}>Example: SaaS users and events</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setTables(DB_SHOP)}>Example: Shop orders</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setTables(DB_SAAS); setTableFill(100); setIndexFill(90); }}>Reset</button>
        <CopyBtn text={summary} label="Copy summary" />
        <DlBtn text={csv} filename="database-size.csv" label="Download CSV" type="text/csv" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">What it assumes: each row has a 24-byte header and a 4-byte page pointer. Columns are stored in the order listed and aligned — smallint to 2 bytes, integer, real and date to 4, bigint, double precision and timestamp to 8, uuid and boolean not at all — and the row is rounded up to 8 bytes. Text, jsonb and numeric up to 126 bytes take a 1-byte header; longer values take a 4-byte header aligned to 4. Numeric takes about 2 bytes per 4 digits plus 3. Pages are 8 kB with a 24-byte header, filled to the table fill factor, at most 291 rows each. B-tree entries are an 8-byte header plus the key, rounded up to 8, plus a 4-byte pointer; leaf pages fill to the index fill factor, branch pages to 70%, plus one metapage. Left out: NULLs, dead rows and bloat, free-space and visibility maps, TOAST indexes, WAL, replicas and backups. Types: smallint, integer, bigint, real, double precision, uuid, boolean, timestamp, date, numeric, text, jsonb — aliases like int, int8, varchar(n), timestamptz and bool work too. Compare with pg_total_relation_size once you have real data.</p>
    </div>
  );
}

/* ---------------- Design Tokens Generator ---------------- */

function hexToOklch(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  const lin = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  const r = lin((n >> 16) & 255), g = lin((n >> 8) & 255), b = lin(n & 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  const C = Math.sqrt(a * a + bb * bb);
  let H = Math.atan2(bb, a) * 180 / Math.PI;
  if (H < 0) H += 360;
  return [L, C, H];
}
function oklchToHex(L: number, C: number, H: number): string {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
  const enc = (v: number) => {
    const c = Math.min(1, Math.max(0, v));
    const srgb = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(srgb * 255).toString(16).padStart(2, '0');
  };
  return '#' + enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)
    + enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)
    + enc(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);
}
const TOKEN_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const TOKEN_LIGHTNESS = [0.973, 0.933, 0.882, 0.805, 0.701, 0.619, 0.542, 0.474, 0.417, 0.37, 0.274];
const TOKEN_CHROMA_SCALE = [0.05, 0.13, 0.23, 0.39, 0.62, 0.81, 1, 0.95, 0.77, 0.6, 0.38];
function tokenScale(hex: string): { step: number; hex: string; oklch: string; exact: boolean }[] {
  const [L, C, H] = hexToOklch(hex);
  let closest = 0;
  TOKEN_LIGHTNESS.forEach((l, i) => { if (Math.abs(l - L) < Math.abs(TOKEN_LIGHTNESS[closest] - L)) closest = i; });
  return TOKEN_STEPS.map((step, i) => {
    if (i === closest) {
      return { step, hex: hex.toLowerCase(), oklch: `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})`, exact: true };
    }
    const c = Math.min(0.37, C * TOKEN_CHROMA_SCALE[i] / Math.max(0.05, TOKEN_CHROMA_SCALE[closest]));
    const l = TOKEN_LIGHTNESS[i];
    return { step, hex: oklchToHex(l, c, H), oklch: `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(3)} ${H.toFixed(1)})`, exact: false };
  });
}
const TOKEN_PRESETS: Record<string, [string, string, string]> = {
  Cobalt: ['#2b4bf2', '#f2602b', '#5b6472'],
  Forest: ['#1e7a46', '#d97706', '#5f6b5f'],
  Grape: ['#7c3aed', '#db2777', '#625b73'],
  Ocean: ['#0369a1', '#0d9488', '#54626e'],
};
const TYPE_RATIOS: [string, number][] = [
  ['Minor second, 1.067', 1.067], ['Major second, 1.125', 1.125], ['Minor third, 1.2', 1.2],
  ['Major third, 1.25', 1.25], ['Perfect fourth, 1.333', 1.333], ['Augmented fourth, 1.414', 1.414],
  ['Perfect fifth, 1.5', 1.5], ['Golden ratio, 1.618', 1.618],
];

function DesignTokensTool() {
  const [primary, setPrimary] = useState(TOKEN_PRESETS.Cobalt[0]);
  const [secondary, setSecondary] = useState(TOKEN_PRESETS.Cobalt[1]);
  const [neutral, setNeutral] = useState(TOKEN_PRESETS.Cobalt[2]);
  const [spaceUnit, setSpaceUnit] = useState(4);
  const [radiusMd, setRadiusMd] = useState(8);
  const [baseFont, setBaseFont] = useState(16);
  const [ratio, setRatio] = useState(1.25);
  const [shadowKind, setShadowKind] = useState('soft');
  const [fontStack, setFontStack] = useState('"Inter", system-ui, sans-serif');
  const [exportKind, setExportKind] = useState('css');
  const [colourFormat, setColourFormat] = useState('oklch');

  const scales: Record<string, ReturnType<typeof tokenScale>> = {
    primary: tokenScale(primary), secondary: tokenScale(secondary), neutral: tokenScale(neutral),
  };
  const spaceSteps = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32];
  const radii: [string, number][] = [['sm', radiusMd / 2], ['md', radiusMd], ['lg', radiusMd * 1.5], ['xl', radiusMd * 2], ['2xl', radiusMd * 3]];
  const typeNames: [string, number][] = [['xs', -2], ['sm', -1], ['base', 0], ['lg', 1], ['xl', 2], ['2xl', 3], ['3xl', 4], ['4xl', 5], ['5xl', 6]];
  const typeSizes = typeNames.map(([name, exp]) => {
    const px = Math.round(baseFont * Math.pow(ratio, exp));
    const leading = exp <= 0 ? 1.5 : Math.max(1.1, 1.5 - exp * 0.0667);
    return { name, px, leading: Math.round(leading * 100) / 100 };
  });
  const shadowInk = scales.neutral[9].hex;
  const shadows: [string, string][] = shadowKind === 'soft' ? [
    ['sm', `0 1px 2px 0 ${shadowInk}14, 0 1px 3px 0 ${shadowInk}1a`],
    ['md', `0 2px 4px -1px ${shadowInk}14, 0 4px 8px -2px ${shadowInk}1a`],
    ['lg', `0 4px 6px -2px ${shadowInk}0d, 0 12px 20px -4px ${shadowInk}1f`],
    ['xl', `0 8px 10px -6px ${shadowInk}14, 0 24px 40px -8px ${shadowInk}2e`],
  ] : [
    ['sm', `2px 2px 0 0 ${shadowInk}`], ['md', `4px 4px 0 0 ${shadowInk}`],
    ['lg', `6px 6px 0 0 ${shadowInk}`], ['xl', `8px 8px 0 0 ${shadowInk}`],
  ];
  const rem = (px: number) => (px / 16).toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + 'rem';
  const colourValue = (s: { hex: string; oklch: string }) => (colourFormat === 'oklch' ? s.oklch : s.hex);
  const tokenCount = 33 + spaceSteps.length + radii.length + 1 + typeSizes.length * 2 + shadows.length + 1;

  const cssVars = (indent: string) => {
    const lines: string[] = [];
    for (const [name, scale] of Object.entries(scales)) {
      for (const s of scale) lines.push(`${indent}--color-${name}-${s.step}: ${colourValue(s)};`);
    }
    for (const n of spaceSteps) lines.push(`${indent}--space-${n}: ${n === 0 ? '0' : rem(n * spaceUnit)};`);
    for (const [name, px] of radii) lines.push(`${indent}--radius-${name}: ${rem(px)};`);
    lines.push(`${indent}--radius-full: 9999px;`);
    lines.push(`${indent}--font-sans: ${fontStack};`);
    for (const t of typeSizes) {
      lines.push(`${indent}--text-${t.name}: ${rem(t.px)};`);
      lines.push(`${indent}--leading-${t.name}: ${t.leading};`);
    }
    for (const [name, v] of shadows) lines.push(`${indent}--shadow-${name}: ${v};`);
    return lines.join('\n');
  };
  const exportsMap: Record<string, { label: string; filename: string; text: string }> = {
    css: { label: 'CSS variables', filename: 'tokens.css', text: `:root {\n${cssVars('  ')}\n}\n` },
    tailwind4: { label: 'Tailwind v4', filename: 'theme.css', text: `@theme {\n${cssVars('  ')}\n  --spacing: ${rem(spaceUnit)};\n}\n` },
    tailwind3: {
      label: 'Tailwind v3', filename: 'tailwind.tokens.js',
      text: `/** @type {import('tailwindcss').Config} */\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n${Object.entries(scales).map(([name, scale]) => `        ${name}: { ${scale.map((s) => `${s.step}: '${colourValue(s)}'`).join(', ')} },`).join('\n')}\n      },\n      spacing: { ${spaceSteps.map((n) => `${n}: '${n === 0 ? '0' : rem(n * spaceUnit)}'`).join(', ')} },\n      borderRadius: { ${radii.map(([n, px]) => `${n}: '${rem(px)}'`).join(', ')}, full: '9999px' },\n      fontFamily: { sans: [${fontStack.split(',').map((f) => `'${f.trim().replace(/^"|"$/g, '')}'`).join(', ')}] },\n      fontSize: {\n${typeSizes.map((t) => `        ${t.name}: ['${rem(t.px)}', { lineHeight: '${t.leading}' }],`).join('\n')}\n      },\n      boxShadow: {\n${shadows.map(([n, v]) => `        ${n}: '${v}',`).join('\n')}\n      },\n    },\n  },\n};\n`,
    },
    w3c: {
      label: 'W3C tokens JSON', filename: 'tokens.json',
      text: JSON.stringify({
        color: Object.fromEntries(Object.entries(scales).map(([name, scale]) => [name,
          Object.fromEntries(scale.map((s) => [String(s.step), { $value: colourValue(s), $type: 'color' }]))])),
        space: Object.fromEntries(spaceSteps.map((n) => [String(n), { $value: n === 0 ? '0' : rem(n * spaceUnit), $type: 'dimension' }])),
        radius: { ...Object.fromEntries(radii.map(([n, px]) => [n, { $value: rem(px), $type: 'dimension' }])), full: { $value: '9999px', $type: 'dimension' } },
        font: { sans: { $value: fontStack, $type: 'fontFamily' } },
        text: Object.fromEntries(typeSizes.map((t) => [t.name, { $value: rem(t.px), $type: 'dimension' }])),
        leading: Object.fromEntries(typeSizes.map((t) => [t.name, { $value: t.leading, $type: 'number' }])),
        shadow: Object.fromEntries(shadows.map(([n, v]) => [n, { $value: v, $type: 'shadow' }])),
      }, null, 2) + '\n',
    },
  };
  const colourField = (label: string, value: string, set: (v: string) => void, hint: string) => (
    <Field label={`${label} — ${hint}`}>
      <span className="flex items-center gap-2">
        <input type="color" aria-label={label + ' colour'} className="h-11 w-14 shrink-0 cursor-pointer rounded border border-[#e6e7ea] dark:border-[#323238]"
          value={value} onChange={(e) => set(e.target.value)} />
        <input className={inputCls} aria-label={label + ' hex'} value={value}
          onChange={(e) => { if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) set(e.target.value); }} />
      </span>
    </Field>
  );
  const ratioName = TYPE_RATIOS.find(([, v]) => v === ratio)?.[0] || String(ratio);

  return (
    <div className="space-y-4">
      <p className="text-sm">Pick three brand colours and a few sizes, and get a full set of design tokens — {tokenCount} tokens: 50–950 colour scales built in OKLCH (your exact colour lands on its closest step, marked with a dot), spacing, radii, a type scale and shadows — ready to paste into CSS, Tailwind or a design tool.</p>
      <div className="flex flex-wrap gap-2">
        {Object.entries(TOKEN_PRESETS).map(([name, [p, s, n]]) => (
          <button key={name} type="button" className="btn-secondary min-h-[44px]"
            onClick={() => { setPrimary(p); setSecondary(s); setNeutral(n); }}>Preset: {name}</button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {colourField('Primary', primary, setPrimary, 'buttons, links, focus rings')}
        {colourField('Secondary', secondary, setSecondary, 'highlights, badges, charts')}
        {colourField('Neutral', neutral, setNeutral, 'text, borders, backgrounds')}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Spacing unit (${spaceUnit}px — space-1 is ${spaceUnit}px, space-4 is ${spaceUnit * 4}px)`}>
          <input type="number" min={1} max={16} className={inputCls} value={spaceUnit} onChange={(e) => parseNum(e.target.value, setSpaceUnit)} />
        </Field>
        <Field label={`Corner radius, medium (${radiusMd}px — sm is half, lg 1.5×, xl 2×, 2xl 3×)`}>
          <input type="number" min={0} max={32} className={inputCls} value={radiusMd} onChange={(e) => parseNum(e.target.value, setRadiusMd)} />
        </Field>
        <Field label="Base font size (px)">
          <input type="number" min={10} max={24} className={inputCls} value={baseFont} onChange={(e) => parseNum(e.target.value, setBaseFont)} />
        </Field>
        <Field label="Type scale ratio (each size is the one below times this)">
          <select className={inputCls} value={ratio} onChange={(e) => setRatio(parseFloat(e.target.value))}>
            {TYPE_RATIOS.map(([label, v]) => <option key={label} value={v}>{label}</option>)}
          </select>
        </Field>
        <Field label="Shadows">
          <select className={inputCls} value={shadowKind} onChange={(e) => setShadowKind(e.target.value)}>
            <option value="soft">Soft, blurred</option>
            <option value="hard">Hard, offset</option>
          </select>
        </Field>
        <Field label="Font stack (becomes --font-sans; the font itself is not loaded here)">
          <input className={inputCls} value={fontStack} onChange={(e) => setFontStack(e.target.value)} />
        </Field>
      </div>
      <div className="rounded-xl border border-[#e6e7ea] p-5 dark:border-[#323238]"
        style={{ background: scales.neutral[0].hex, color: scales.neutral[9].hex, fontFamily: fontStack }}>
        <p className="text-xs font-semibold" style={{ color: scales.primary[6].hex }}>Specimen · {tokenCount} tokens</p>
        <p style={{ fontSize: typeSizes[6].px, lineHeight: typeSizes[6].leading, fontWeight: 800 }}>Ship your launch page tonight</p>
        <p style={{ fontSize: typeSizes[3].px, lineHeight: typeSizes[3].leading, color: scales.neutral[7].hex }}>Every colour, space and shadow from one set of tokens.</p>
        <p style={{ fontSize: typeSizes[2].px, lineHeight: typeSizes[2].leading }}>Body text sits at the base size, {typeSizes[2].px}px with a line height of {typeSizes[2].leading}. Small print uses sm, {typeSizes[1].px}px.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="inline-flex min-h-[44px] items-center px-4 font-semibold text-white"
            style={{ background: scales.primary[6].hex, borderRadius: radiusMd, boxShadow: shadows[1][1] }}>Start free</span>
          <span className="inline-flex min-h-[44px] items-center px-4 font-semibold"
            style={{ background: scales.secondary[1].hex, color: scales.secondary[8].hex, borderRadius: radiusMd * 1.5 }}>See pricing</span>
          <span className="inline-flex min-h-[44px] items-center px-4 font-semibold underline" style={{ color: scales.primary[7].hex }}>Read the docs</span>
        </div>
      </div>
      {Object.entries(scales).map(([name, scale]) => (
        <div key={name}>
          <span className="mb-1.5 block text-xs font-semibold capitalize text-[#4b505c] dark:text-[#b4b6be]">{name} scale</span>
          <div className="grid grid-cols-11 gap-1">
            {scale.map((s) => (
              <div key={s.step} className="min-w-0">
                <div className="h-10 rounded" style={{ background: s.hex }} title={`${name}-${s.step} ${s.hex}`} />
                <p className="mt-1 text-center text-xs tabular-nums">{s.step}{s.exact ? ' ●' : ''}</p>
                <p className="break-all text-center text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{s.hex}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Type scale — {baseFont}px × {ratio} ({ratioName}), rounded to whole pixels; line height eases from 1.5 at the base to 1.1 at the largest</span>
        <div className="space-y-1">
          {[...typeSizes].reverse().map((t) => (
            <p key={t.name} className="flex items-baseline gap-3">
              <span className="w-24 shrink-0 text-sm tabular-nums">{t.name} · {t.px}px</span>
              <span style={{ fontSize: Math.min(t.px, 40), lineHeight: t.leading, fontFamily: fontStack }}>Launch day</span>
            </p>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Spacing</span>
          <p className="text-sm tabular-nums">{spaceSteps.filter((n) => n > 0).map((n) => `${n} = ${n * spaceUnit}px`).join(' · ')}</p>
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Radius</span>
          <div className="flex flex-wrap gap-2">
            {radii.map(([name, px]) => (
              <span key={name} className="inline-flex h-11 items-center border border-[#7b7f8a] px-3 text-sm" style={{ borderRadius: px }}>{name} {px}px</span>
            ))}
            <span className="inline-flex h-11 items-center border border-[#7b7f8a] px-3 text-sm" style={{ borderRadius: 9999 }}>full</span>
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Shadows</span>
          <div className="flex flex-wrap gap-3">
            {shadows.map(([name, v]) => (
              <span key={name} className="inline-flex h-11 items-center bg-white px-3 text-sm text-[#14161c]" style={{ borderRadius: radiusMd, boxShadow: v }}>{name}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Export">
          <select className={inputCls} value={exportKind} onChange={(e) => setExportKind(e.target.value)}>
            {Object.entries(exportsMap).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </Field>
        <Field label="Colour values">
          <select className={inputCls} value={colourFormat} onChange={(e) => setColourFormat(e.target.value)}>
            <option value="oklch">OKLCH (like Tailwind v4)</option>
            <option value="hex">HEX</option>
          </select>
        </Field>
      </div>
      <Output label={exportsMap[exportKind].label} text={exportsMap[exportKind].text} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={exportsMap[exportKind].text} label="Copy export" />
        <DlBtn text={exportsMap[exportKind].text} filename={exportsMap[exportKind].filename} label={'Download ' + exportsMap[exportKind].filename} />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => {
          setPrimary(TOKEN_PRESETS.Cobalt[0]); setSecondary(TOKEN_PRESETS.Cobalt[1]); setNeutral(TOKEN_PRESETS.Cobalt[2]);
          setSpaceUnit(4); setRadiusMd(8); setBaseFont(16); setRatio(1.25); setShadowKind('soft');
          setFontStack('"Inter", system-ui, sans-serif');
        }}>Reset the tokens</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Tailwind v4 reads theme variables from @theme: --color-primary-600 gives bg-primary-600, and --spacing sets the unit that p-4 and gap-2 multiply. The W3C format gives every token a $value and $type, which Style Dictionary and Tokens Studio read. A modular type scale divides as well as multiplies, so sizes below the base shrink fast at big ratios — pick a smaller ratio if you need larger small sizes.</p>
    </div>
  );
}

/* ---------------- Batch 115: brokefounder pack part 9 ---------------- */

const csvCell115 = (v: string | number) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const parseCsv115 = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
};

/* Directory Submission Tracker */

interface DirPlace { id: string; name: string; link: string; type: string; status: string; date: string; live: string; cost: string; notes: string }

const DIR_STARTER: [string, string, string][] = [
  ['Product Hunt', 'producthunt.com', 'Launch site'], ['Show HN (Hacker News)', 'news.ycombinator.com', 'Community'],
  ['LaunchIt', 'launchit.example', 'Launch site'], ['BetaList', 'betalist.com', 'Launch site'],
  ['Uneed', 'uneed.best', 'Launch site'], ['Microlaunch', 'microlaunch.net', 'Launch site'],
  ['Fazier', 'fazier.com', 'Launch site'], ['DevHunt', 'devhunt.org', 'Launch site'],
  ['Peerlist', 'peerlist.io', 'Launch site'], ['Launching Next', 'launchingnext.com', 'Launch site'],
  ['Indie Hackers', 'indiehackers.com', 'Community'], ['r/SideProject', 'reddit.com', 'Community'],
  ['r/alphaandbetausers', 'reddit.com', 'Community'], ['r/SaaS', 'reddit.com', 'Community'],
  ['r/roastmystartup', 'reddit.com', 'Community'], ['DEV Community', 'dev.to', 'Community'],
  ['SideProjectors', 'sideprojectors.com', 'Community'], ['SaaSHub', 'saashub.com', 'Directory'],
  ['Startup Stash', 'startupstash.com', 'Directory'], ['SaaSworthy', 'saasworthy.com', 'Directory'],
  ['Crunchbase', 'crunchbase.com', 'Directory'], ['Wellfound', 'wellfound.com', 'Directory'],
  ["There's An AI For That", 'theresanaiforthat.com', 'Directory'], ['Futurepedia', 'futurepedia.io', 'Directory'],
  ['AlternativeTo', 'alternativeto.net', 'Alternatives'], ['OpenAlternative', 'openalternative.co', 'Alternatives'],
  ['Slant', 'slant.co', 'Alternatives'], ['G2', 'g2.com', 'Reviews'],
  ['Capterra', 'capterra.com', 'Reviews'], ['StackShare', 'stackshare.io', 'Reviews'],
];
const dirStarter = (): DirPlace[] => DIR_STARTER.map(([name, link, type], i) => ({
  id: 's' + i, name, link, type,
  status: name === 'Show HN (Hacker News)' || name === 'Indie Hackers' || name === 'r/SideProject' ? 'live'
    : name === 'LaunchIt' || name === 'BetaList' || name === 'Uneed' || name === 'SaaSHub' || name === 'AlternativeTo' ? 'submitted' : 'todo',
  date: name === 'Indie Hackers' ? '2026-11-18' : name === 'r/SideProject' ? '2026-11-25' : name === 'SaaSHub' ? '2026-11-27' : name === 'AlternativeTo' ? '2026-11-21' : '',
  live: '', cost: '',
  notes: name === 'Indie Hackers' ? 'Shared the build story' : name === 'AlternativeTo' ? 'Asked for more public info. Try again after launch.' : '',
}));

function DirectoryTrackerTool() {
  const [places, setPlaces] = useState<DirPlace[]>(dirStarter);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState('');
  const [newName, setNewName] = useState('');
  const [currency, setCurrency] = useState('$');
  const [importMode, setImportMode] = useState('add');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    try {
      const raw = localStorage.getItem('zp-directory-tracker');
      if (raw) { const d = JSON.parse(raw); if (Array.isArray(d.places) && d.places.length) setPlaces(d.places); if (d.currency) setCurrency(d.currency); }
    } catch { /* fresh start */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem('zp-directory-tracker', JSON.stringify({ places, currency })); } catch { /* storage full */ }
  }, [places, currency]);
  const counts = { todo: 0, submitted: 0, live: 0, rejected: 0 } as Record<string, number>;
  places.forEach((p) => { counts[p.status] = (counts[p.status] || 0) + 1; });
  const done = counts.submitted + counts.live + counts.rejected;
  const pct = places.length ? Math.round((done / places.length) * 100) : 0;
  const spent = places.reduce((a, p) => a + (parseFloat(p.cost) || 0), 0);
  const shown = places.filter((p) =>
    (filter === 'all' || p.status === filter) &&
    (p.name + ' ' + p.type + ' ' + p.notes).toLowerCase().includes(search.trim().toLowerCase()));
  const patch = (id: string, part: Partial<DirPlace>) => setPlaces((ps) => ps.map((p) => {
    if (p.id !== id) return p;
    const next = { ...p, ...part };
    if (part.status && part.status !== 'todo' && !next.date) next.date = new Date().toISOString().slice(0, 10);
    return next;
  }));
  const csv = ['Name,Link,Type,Status,Date submitted,Live link,Cost,Notes',
    ...places.map((p) => [p.name, p.link, p.type, p.status, p.date, p.live, p.cost, p.notes].map(csvCell115).join(','))].join('\n');
  const importCsv = async (file: File) => {
    const rows = parseCsv115(await file.text());
    if (!rows.length) { setMsg('That file had no rows.'); return; }
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const col = (names: string[]) => head.findIndex((h) => names.includes(h));
    const ci = { name: col(['name', 'place', 'directory']), link: col(['link', 'url', 'homepage']), type: col(['type', 'category']), status: col(['status']), date: col(['date submitted', 'date']), live: col(['live link', 'live url']), cost: col(['cost', 'price']), notes: col(['notes', 'note']) };
    if (ci.name < 0) { setMsg('No Name column found — the CSV needs a header row with Name.'); return; }
    const get = (r: string[], i: number) => (i >= 0 ? (r[i] || '').trim() : '');
    const incoming: DirPlace[] = rows.slice(1).filter((r) => get(r, ci.name)).map((r, i) => ({
      id: 'i' + Date.now() + '-' + i, name: get(r, ci.name), link: get(r, ci.link), type: get(r, ci.type) || 'Directory',
      status: ['todo', 'submitted', 'live', 'rejected'].includes(get(r, ci.status).toLowerCase().replace(' ', '')) ? get(r, ci.status).toLowerCase().replace(' ', '') : 'todo',
      date: get(r, ci.date), live: get(r, ci.live), cost: get(r, ci.cost), notes: get(r, ci.notes),
    }));
    if (importMode === 'replace') { setPlaces(incoming); setMsg(`Imported ${incoming.length} places, replacing your list.`); }
    else {
      const have = new Set(places.map((p) => p.name.toLowerCase()));
      const fresh = incoming.filter((p) => !have.has(p.name.toLowerCase()));
      setPlaces((ps) => [...ps, ...fresh]);
      setMsg(`Imported ${fresh.length} new places (${incoming.length - fresh.length} already on your list).`);
    }
  };
  return (
    <div className="space-y-4">
      <p className="text-sm">Track every launch site, directory and community you submit to. Change a status as you go — the date fills itself in when you first mark a place submitted — and keep the live link, cost and notes with each row.</p>
      <p className="text-sm" role="status">Progress: <strong>{done} of {places.length} places</strong> ({pct}%) — {counts.live} live, {counts.submitted} submitted, {counts.todo} still to do, {counts.rejected} rejected{spent ? `, ${currency}${spent.toLocaleString('en-US')} spent` : ''}.</p>
      <div className="h-3 overflow-hidden rounded-full bg-[#e6e7ea] dark:bg-[#323238]" role="img" aria-label={`Submission progress ${pct}%`}>
        <div className="h-full bg-[#2b8bf2]" style={{ width: pct + '%' }} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Search places"><input className={inputCls} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, type or note" /></Field>
        <Field label="Filter by status">
          <select className={inputCls} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All statuses</option><option value="todo">To do</option><option value="submitted">Submitted</option><option value="live">Live</option><option value="rejected">Rejected</option>
          </select>
        </Field>
      </div>
      <div className="space-y-2">
        {shown.map((p) => (
          <div key={p.id} className="rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{p.name}</p>
                <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{p.type}{p.link ? `, ${p.link}` : ''}{p.date ? ` · submitted ${p.date}` : ''}{p.notes ? ` · ${p.notes}` : ''}</p>
              </div>
              <select aria-label={`Status of ${p.name}`} className="input-field min-h-[44px] w-auto" value={p.status} onChange={(e) => patch(p.id, { status: e.target.value })}>
                <option value="todo">To do</option><option value="submitted">Submitted</option><option value="live">Live</option><option value="rejected">Rejected</option>
              </select>
              <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setOpenId(openId === p.id ? '' : p.id)}>{openId === p.id ? 'Close' : 'Details'}</button>
              <button type="button" className="btn-secondary min-h-[44px]" aria-label={`Remove ${p.name}`} onClick={() => setPlaces((ps) => ps.filter((x) => x.id !== p.id))}>Remove</button>
            </div>
            {openId === p.id ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label="Name"><input className={inputCls} value={p.name} onChange={(e) => patch(p.id, { name: e.target.value })} /></Field>
                <Field label="Homepage link"><input className={inputCls} value={p.link} onChange={(e) => patch(p.id, { link: e.target.value })} /></Field>
                <Field label="Type"><input className={inputCls} value={p.type} onChange={(e) => patch(p.id, { type: e.target.value })} /></Field>
                <Field label="Date submitted"><input type="date" className={inputCls} value={p.date} onChange={(e) => patch(p.id, { date: e.target.value })} /></Field>
                <Field label="Live link"><input className={inputCls} value={p.live} onChange={(e) => patch(p.id, { live: e.target.value })} placeholder="https://…" /></Field>
                <Field label={`Cost (${currency})`}><input type="number" min={0} step="any" className={inputCls} value={p.cost} onChange={(e) => patch(p.id, { cost: e.target.value })} /></Field>
                <Field label="Notes"><input className={inputCls} value={p.notes} onChange={(e) => patch(p.id, { notes: e.target.value })} placeholder="Rules, who to follow up with…" /></Field>
              </div>
            ) : null}
          </div>
        ))}
        {shown.length === 0 ? <p className="text-sm">No places match that search and filter.</p> : null}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[220px] flex-1"><Field label="Add a place"><input className={inputCls} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Directory or community name" /></Field></div>
        <button type="button" className="btn-primary min-h-[44px]" onClick={() => { if (!newName.trim()) return; setPlaces((ps) => [...ps, { id: 'n' + Date.now(), name: newName.trim(), link: '', type: 'Directory', status: 'todo', date: '', live: '', cost: '', notes: '' }]); setNewName(''); }}>Add place</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="When importing a CSV">
          <select className={inputCls} value={importMode} onChange={(e) => setImportMode(e.target.value)}>
            <option value="add">Add new places to my list</option><option value="replace">Replace my list</option>
          </select>
        </Field>
        <Field label="Import a CSV (needs a Name column)">
          <input type="file" accept=".csv,text/csv" className={inputCls} onChange={(e) => { const f = e.target.files && e.target.files[0]; if (f) void importCsv(f); }} />
        </Field>
        <Field label="Currency symbol"><input className={inputCls} value={currency} maxLength={3} onChange={(e) => setCurrency(e.target.value)} /></Field>
      </div>
      {msg ? <p className="text-sm" role="status">{msg}</p> : null}
      <div className="flex flex-wrap gap-2">
        <DlBtn text={csv} filename="directory-submissions.csv" label="Download CSV" type="text/csv" />
        <CopyBtn text={csv} label="Copy CSV" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setPlaces((ps) => ps.map((p) => ({ ...p, status: 'todo', date: '', live: '', cost: '', notes: '' })))}>Clear all progress</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setPlaces(dirStarter()); setMsg('Back to the starter list of 30 places.'); }}>Reset to the starter list</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Your list is saved in this browser only and never sent anywhere. The starter list has names and homepages only — traffic and prices change too often to print; note the cost and what each place gave you as you go. Start where your future users already look, and read each community's rules first.</p>
    </div>
  );
}

/* Eisenhower Matrix */

interface EisTask { id: string; text: string; urgent: boolean; important: boolean; done: boolean; when: string; who: string }
const eisExample = (): EisTask[] => [
  ['Fix the checkout bug two customers reported', true, true, false, '', ''],
  ['Send payroll before Friday', true, true, false, '', ''],
  ['Reply to the investor who asked for the deck', true, true, true, '', ''],
  ['Call five churned customers', false, true, false, 'Tuesday', ''],
  ['Write the hiring plan for Q1', false, true, false, 'Thursday morning', ''],
  ['Plan the pricing test', false, true, false, '', ''],
  ['Book travel for the conference', true, false, false, '', 'Office manager'],
  ['Answer the partnership form emails', true, false, false, '', ''],
  ['Collect receipts for the accountant', true, false, false, '', ''],
  ['Redesign the logo', false, false, false, '', ''],
  ['Try the new project management app', false, false, false, '', ''],
].map(([text, urgent, important, done, when, who], i) => ({ id: 'e' + i, text: text as string, urgent: urgent as boolean, important: important as boolean, done: done as boolean, when: when as string, who: who as string }));

function EisenhowerTool() {
  const [tasks, setTasks] = useState<EisTask[]>(eisExample);
  const [quick, setQuick] = useState('');
  const [quickUrgent, setQuickUrgent] = useState(false);
  const [quickImportant, setQuickImportant] = useState(false);
  const [listName, setListName] = useState("Founder's week");
  const [hideDone, setHideDone] = useState(false);
  const [quadAdd, setQuadAdd] = useState<Record<string, string>>({});
  useEffect(() => {
    try {
      const raw = localStorage.getItem('zp-eisenhower');
      if (raw) { const d = JSON.parse(raw); if (Array.isArray(d.tasks)) setTasks(d.tasks); if (d.listName) setListName(d.listName); }
    } catch { /* fresh start */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem('zp-eisenhower', JSON.stringify({ tasks, listName })); } catch { /* storage full */ }
  }, [tasks, listName]);
  const quads = [
    { key: 'do', title: 'Do first', sub: 'Urgent and important', hint: 'Deadlines, fires, the customer who is waiting. Do these today.', urgent: true, important: true },
    { key: 'schedule', title: 'Schedule', sub: 'Important, not urgent', hint: 'The work that grows the company. Give each one a slot in your calendar.', urgent: false, important: true },
    { key: 'delegate', title: 'Delegate', sub: 'Urgent, not important', hint: 'Someone else can do it, or a tool can. Hand it off and say who.', urgent: true, important: false },
    { key: 'drop', title: 'Drop', sub: 'Neither urgent nor important', hint: 'Say no, cancel it, or let it go. Keep it here so you know you decided.', urgent: false, important: false },
  ];
  const inQuad = (q: typeof quads[number]) => tasks.filter((t) => t.urgent === q.urgent && t.important === q.important);
  const patch = (id: string, part: Partial<EisTask>) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...part } : t)));
  const addTask = (text: string, urgent: boolean, important: boolean) => {
    const clean = text.trim();
    if (!clean) return;
    setTasks((ts) => [...ts, { id: 't' + Date.now() + Math.random(), text: clean.slice(0, 200), urgent, important, done: false, when: '', who: '' }]);
  };
  const addQuick = () => {
    let text = quick.trim();
    let urgent = quickUrgent, important = quickImportant;
    const marks = text.match(/([!*]+)\s*$/);
    if (marks) { if (marks[1].includes('!')) urgent = true; if (marks[1].includes('*')) important = true; text = text.slice(0, marks.index).trim(); }
    addTask(text, urgent, important);
    setQuick('');
  };
  const nextUp = inQuad(quads[0]).find((t) => !t.done) || inQuad(quads[1]).find((t) => !t.done);
  const noWho = inQuad(quads[2]).filter((t) => !t.done && !t.who.trim()).length;
  const noWhen = inQuad(quads[1]).filter((t) => !t.done && !t.when.trim()).length;
  const dropOpen = inQuad(quads[3]).filter((t) => !t.done).length;
  const doneCount = tasks.filter((t) => t.done).length;
  const md = ['# ' + (listName || 'Eisenhower matrix'), '', ...quads.flatMap((q) => [
    `## ${q.title} (${q.sub.toLowerCase()})`,
    ...inQuad(q).map((t) => `- [${t.done ? 'x' : ' '}] ${t.text}${t.when ? ` — ${t.when}` : ''}${t.who ? ` — ${t.who}` : ''}`),
    '',
  ])].join('\n');
  const downloadPng = () => {
    const W = 1600, pad = 48, colW = (W - pad * 3) / 2;
    const lines = quads.map((q) => inQuad(q).length);
    const rowH = 120 + Math.max(lines[0], lines[1], 1) * 44;
    const row2H = 120 + Math.max(lines[2], lines[3], 1) * 44;
    const H = pad * 2 + 70 + rowH + pad + row2H;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#14161c'; ctx.font = 'bold 40px sans-serif';
    ctx.fillText(listName || 'Eisenhower matrix', pad, pad + 40);
    const fills = ['#fde8e0', '#e3f0fd', '#fff4d6', '#ececf0'];
    quads.forEach((q, qi) => {
      const x = pad + (qi % 2) * (colW + pad);
      const y = pad + 70 + (qi < 2 ? 0 : rowH + pad);
      const h = qi < 2 ? rowH : row2H;
      ctx.fillStyle = fills[qi]; ctx.fillRect(x, y, colW, h);
      ctx.fillStyle = '#14161c'; ctx.font = 'bold 30px sans-serif';
      ctx.fillText(q.title, x + 24, y + 46);
      ctx.font = '22px sans-serif'; ctx.fillStyle = '#4b505c';
      ctx.fillText(q.sub, x + 24, y + 80);
      ctx.font = '24px sans-serif';
      inQuad(q).forEach((t, i) => {
        ctx.fillStyle = t.done ? '#7b7f8a' : '#14161c';
        const label = (t.done ? '✓ ' : '• ') + t.text + (t.when ? ` (${t.when})` : '') + (t.who ? ` (${t.who})` : '');
        ctx.fillText(label.slice(0, 52), x + 24, y + 128 + i * 44, colW - 48);
      });
    });
    canvas.toBlob((blob) => { if (blob) downloadBlob(blob, 'eisenhower-matrix.png'); }, 'image/png');
  };
  return (
    <div className="space-y-4">
      <p className="text-sm">Sort your to-do list by what is urgent and what is important, so you know what to do now, what to plan, what to hand off and what to drop.</p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[240px] flex-1">
          <Field label="New task (end with ! for urgent, * for important)">
            <input className={inputCls} value={quick} maxLength={203} placeholder="What needs doing?" onChange={(e) => setQuick(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addQuick(); }} />
          </Field>
        </div>
        <button type="button" className="btn-primary min-h-[44px]" onClick={addQuick}>Add</button>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={quickUrgent} onChange={(e) => setQuickUrgent(e.target.checked)} /> Urgent</label>
        <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={quickImportant} onChange={(e) => setQuickImportant(e.target.checked)} /> Important</label>
        <span className="flex min-h-[44px] items-center text-[#7b7f8a] dark:text-[#9a9aa0]">Goes to {quads.find((q) => q.urgent === quickUrgent && q.important === quickImportant)?.title}</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="List name (shown on the image)"><input className={inputCls} value={listName} onChange={(e) => setListName(e.target.value)} placeholder="This week" /></Field>
        <div className="flex flex-wrap items-end gap-2">
          <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setTasks(eisExample()); setListName("Founder's week"); }}>Founder's week</button>
          <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setListName('Launch week'); setTasks([
            { id: 'l1', text: 'Fix the signup crash on mobile', urgent: true, important: true, done: false, when: '', who: '' },
            { id: 'l2', text: 'Write the launch post', urgent: false, important: true, done: false, when: 'Wednesday', who: '' },
            { id: 'l3', text: 'Answer directory listing questions', urgent: true, important: false, done: false, when: '', who: '' },
            { id: 'l4', text: 'Pick a new logo font', urgent: false, important: false, done: false, when: '', who: '' },
          ]); }}>Launch week</button>
          <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setTasks([])}>Empty</button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} /> Hide done tasks</label>
        <button type="button" className="btn-secondary min-h-[44px]" disabled={doneCount === 0} onClick={() => setTasks((ts) => ts.filter((t) => !t.done))}>Clear {doneCount} done</button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {quads.map((q) => {
          const list = inQuad(q);
          const open = list.filter((t) => !t.done).length;
          return (
            <section key={q.key} className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]" aria-label={q.title}>
              <h3 className="text-base font-bold">{q.title} <span className="text-sm font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">{open} open{list.length - open ? `, ${list.length - open} done` : ''}</span></h3>
              <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{q.sub}. {q.hint}</p>
              <div className="mt-3 space-y-2">
                {list.filter((t) => !hideDone || !t.done).map((t) => (
                  <div key={t.id} className="rounded-lg bg-[#f8f9fb] p-2.5 dark:bg-[#161618]">
                    <div className="flex items-start gap-2">
                      <input type="checkbox" className="mt-1 h-5 w-5 flex-none" checked={t.done} aria-label={`Done: ${t.text}`} onChange={(e) => patch(t.id, { done: e.target.checked })} />
                      <input className={`min-w-0 flex-1 bg-transparent text-sm ${t.done ? 'text-[#7b7f8a] line-through' : ''}`} value={t.text} maxLength={200} aria-label="Task" onChange={(e) => patch(t.id, { text: e.target.value })} />
                      <button type="button" className="min-h-[44px] px-2 text-sm" aria-label={`Remove ${t.text}`} onClick={() => setTasks((ts) => ts.filter((x) => x.id !== t.id))}>Remove</button>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 pl-7">
                      <button type="button" className="btn-secondary min-h-[44px] px-3 text-xs" aria-pressed={t.urgent} onClick={() => patch(t.id, { urgent: !t.urgent })}>Urgent</button>
                      <button type="button" className="btn-secondary min-h-[44px] px-3 text-xs" aria-pressed={t.important} onClick={() => patch(t.id, { important: !t.important })}>Important</button>
                      {q.key === 'schedule' ? <input className="input-field min-h-[44px] w-40 text-sm" value={t.when} maxLength={40} placeholder="When?" aria-label={`When to do ${t.text}`} onChange={(e) => patch(t.id, { when: e.target.value })} /> : null}
                      {q.key === 'delegate' ? <input className="input-field min-h-[44px] w-40 text-sm" value={t.who} maxLength={60} placeholder="Who?" aria-label={`Who does ${t.text}`} onChange={(e) => patch(t.id, { who: e.target.value })} /> : null}
                    </div>
                  </div>
                ))}
                {list.length === 0 ? <p className="text-sm text-[#7b7f8a] dark:text-[#9a9aa0]">Nothing here yet.</p> : null}
              </div>
              <div className="mt-3 flex gap-2">
                <input className="input-field min-h-[44px] min-w-0 flex-1" value={quadAdd[q.key] || ''} maxLength={200} placeholder={`Add to ${q.title}`} aria-label={`Add a task to ${q.title}`}
                  onChange={(e) => setQuadAdd((s) => ({ ...s, [q.key]: e.target.value }))}
                  onKeyDown={(e) => { if (e.key === 'Enter') { addTask(quadAdd[q.key] || '', q.urgent, q.important); setQuadAdd((s) => ({ ...s, [q.key]: '' })); } }} />
                <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { addTask(quadAdd[q.key] || '', q.urgent, q.important); setQuadAdd((s) => ({ ...s, [q.key]: '' })); }}>Add</button>
              </div>
            </section>
          );
        })}
      </div>
      <p className="text-sm" role="status">Next up: <strong>{nextUp ? nextUp.text : 'nothing open in Do first or Schedule'}</strong>{nextUp ? ` (from ${nextUp.urgent ? 'Do first' : 'Schedule'})` : ''}. {quads.map((q) => `${q.title} ${inQuad(q).filter((t) => !t.done).length} open`).join(' · ')}.</p>
      <div className="space-y-1 text-sm">
        {noWho ? <p>Check: {noWho} task{noWho === 1 ? '' : 's'} to delegate {noWho === 1 ? 'has' : 'have'} nobody named yet.</p> : null}
        {noWhen ? <p>Note: {noWhen} scheduled task{noWhen === 1 ? '' : 's'} {noWhen === 1 ? 'has' : 'have'} no day yet. Put {noWhen === 1 ? 'it' : 'them'} in the calendar.</p> : null}
        {dropOpen ? <p>Note: {dropOpen} task{dropOpen === 1 ? '' : 's'} to drop. Tell whoever was waiting, then tick {dropOpen === 1 ? 'it' : 'them'} off.</p> : null}
        {!noWho && !noWhen && !dropOpen ? <p>Checks: every delegated task has a name, every scheduled task has a day, and nothing is waiting to be dropped.</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={downloadPng}>Download PNG</button>
        <CopyBtn text={md} label="Copy Markdown" />
        <DlBtn text={md} filename="eisenhower-matrix.md" label="Download .md" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setTasks(eisExample()); setListName("Founder's week"); }}>Reset to the example</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">The image is 1600 pixels wide with all four quadrants, done tasks ticked. Markdown uses task lists that paste into GitHub, Notion and Obsidian. Tasks are saved in this browser only; nothing is uploaded.</p>
    </div>
  );
}

/* Email List Cleaner */

const EMAIL_TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'googlemail.con': 'googlemail.com',
  'hotmial.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com', 'outlook.co': 'outlook.com', 'outlook.con': 'outlook.com',
  'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'icloud.co': 'icloud.com', 'icloud.con': 'icloud.com',
  'protonmail.co': 'protonmail.com', 'aol.con': 'aol.com', 'live.con': 'live.com', 'msn.con': 'msn.com',
};
const EMAIL_ROLE = new Set(['info', 'hello', 'sales', 'support', 'admin', 'contact', 'team', 'office', 'help', 'billing', 'marketing', 'noreply', 'no-reply', 'donotreply', 'postmaster', 'webmaster', 'abuse', 'privacy', 'legal', 'hr', 'jobs', 'careers', 'press', 'enquiries', 'inquiries', 'orders', 'service', 'customerservice', 'feedback', 'newsletter']);
const EMAIL_DISPOSABLE = new Set(['mailinator.com', '10minutemail.com', 'guerrillamail.com', 'yopmail.com', 'trashmail.com', 'tempmail.com', 'temp-mail.org', 'throwawaymail.com', 'getnada.com', 'maildrop.cc', 'dispostable.com', 'fakeinbox.com', 'sharklasers.com', 'grr.la', 'guerrillamailblock.com', 'pokemail.net', 'spam4.me', 'bccto.me', 'chacuo.net', 'mailnesia.com', 'mailcatch.com', 'mohmal.com', 'emailondeck.com', 'tempr.email', 'discard.email', 'spambog.com', 'mytrashmail.com', 'thankyou2010.com', 'trash-mail.com', 'wegwerfmail.de', 'einrot.com', 'cuvox.de', 'dayrep.com', 'fleckens.hu', 'gustr.com', 'jourrapide.com', 'rhyta.com', 'superrito.com', 'teleworm.us', 'armyspy.com', 'objectmail.com', 'proxymail.eu', 'rcpt.at', 'trashmail.at', 'trashmail.io', 'trashmail.me', 'trashmail.net', 'wegwerfmail.net', 'wegwerfmail.org', 'wh4f.org', 'wuzup.net', 'wuzupmail.net', 'xagloo.com', 'xemaps.com', 'xents.com', 'xmaily.com', 'xoxy.net', 'yapped.net', 'yep.it', 'yogamaven.com', 'yopmail.fr', 'yopmail.net', 'yuurok.com', 'zehnminutenmail.de', 'zippymail.info', 'zoaxe.com', 'zoemail.com', 'zomg.info']);
const EMAIL_SAMPLE = `email,first_name,signed_up,source
maya.chen@lumenly.io,Maya,2026-10-02,producthunt
" Sam.Taylor@Gmail.com ",Sam,2026-10-02,twitter
samtaylor@gmail.com,Sam,2026-10-05,newsletter
sam.taylor+waitlist@gmail.com,Sam,2026-10-09,landing
priya.n@gmial.com,Priya,2026-10-02,producthunt
leo.varga@hotmial.com,Leo,2026-10-03,twitter
info@brightpath.co,,2026-10-03,landing
hello@northwind-studio.com,,2026-10-04,landing
jordan.lee.gmail.com,Jordan,2026-10-04,landing
dana@@outlook.com,Dana,2026-10-04,newsletter
test@example.com,Test,2026-10-05,landing
kai.moreno@mailinator.com,Kai,2026-10-05,landing
free.trial@10minutemail.com,,2026-10-06,landing
ravi.shah@foundrylabs.com,Ravi,2026-10-06,producthunt
RAVI.SHAH@FOUNDRYLABS.COM,Ravi,2026-10-07,twitter
alex.romero@yahoo.con,Alex,2026-10-07,producthunt
hana.ito@outlok.com,Hana,2026-10-07,newsletter
tom@kitebase.app,Tom,2026-10-08,landing
support@kitebase.app,,2026-10-08,landing
anna smith@gmail.com,Anna,2026-10-08,landing
chris@.com,Chris,2026-10-09,landing
mike@company,Mike,2026-10-09,landing
lucia.ferraro@gmail.co,Lucia,2026-10-09,producthunt
noah.kim@icloud.com,Noah,2026-10-10,twitter
Olivia Brown <olivia@mosaicgoods.com>,Olivia,2026-10-10,landing
ethan.wright@outlook.com,Ethan,2026-10-10,newsletter
sales@greenleaf-coffee.com,,2026-10-11,landing
zoe.martin@protonmail.com,Zoe,2026-10-11,producthunt
,Grace,2026-10-11,landing
liam.oconnor@fastmail.com,Liam,2026-10-12,twitter
mia.rossi@yopmail.com,Mia,2026-10-12,landing
ben.adler@gnail.com,Ben,2026-10-12,newsletter
sofia.garcia@hotmail.com,Sofia,2026-10-13,producthunt
sofia.garcia@hotmail.com,Sofia,2026-10-14,newsletter
omar.haddad@sparkline.dev,Omar,2026-10-14,landing
admin@sparkline.dev,,2026-10-14,landing
emma.johansson@gmail.com.,Emma,2026-10-15,twitter
mailto:yuki.tanaka@lumenly.io,Yuki,2026-10-15,landing
daniel.okoro@guerrillamail.com,Daniel,2026-10-16,landing
isabel.silva@outlook.com,Isabel,2026-10-16,producthunt
jack..wilson@gmail.com,Jack,2026-10-16,landing
chloe.dubois@orange.fr,Chloé,2026-10-17,newsletter
lucas.meyer@gmx.de,Lucas,2026-10-17,newsletter
ava.patel@brightpath.co,Ava,2026-10-18,landing
henry.clark@yahoo.com,Henry,2026-10-18,twitter
henry.clark@yaho.com,Henry,2026-10-19,twitter
noreply@notify.lumenly.io,,2026-10-19,landing
ella.nguyen@gmail.com,Ella,2026-10-20,producthunt
e.l.l.a.nguyen@gmail.com,Ella,2026-10-21,landing
finn.becker@web.de,Finn,2026-10-21,newsletter
grace.hall@mosaicgoods.com,Grace,2026-10-22,landing
victor.lima@hotmail.co,Victor,2026-10-22,producthunt
nina.park@outlook.com,Nina,2026-10-23,twitter
ruby.evans@company.con,Ruby,2026-10-23,landing
oscar.lind@trashmail.com,Oscar,2026-10-24,landing`;

function cleanEmailList(text: string, opts: { gmail: boolean; typos: boolean; role: boolean; disposable: boolean }) {
  const rows = parseCsv115(text);
  const head = rows.length ? rows[0].map((h) => h.trim().toLowerCase()) : [];
  const emailCol = head.findIndex((h) => ['email', 'e-mail', 'email address', 'address'].includes(h));
  const rawList: string[] = [];
  if (emailCol >= 0) {
    rows.slice(1).forEach((r) => rawList.push((r[emailCol] || '').trim()));
  } else {
    text.split(/[\n,;]+/).forEach((part) => { const s = part.trim(); if (s) rawList.push(s); });
  }
  const clean: { email: string; note: string }[] = [];
  const removed: { input: string; reason: string }[] = [];
  const fixes: string[] = [];
  const seen = new Map<string, string>();
  for (const raw of rawList) {
    let s = raw.trim().replace(/^["']|["']$/g, '').trim();
    const angle = s.match(/<([^>]+)>/);
    if (angle) s = angle[1].trim();
    s = s.replace(/^mailto:/i, '').trim().toLowerCase().replace(/\.+$/, '');
    if (!s) { removed.push({ input: raw || '(blank)', reason: 'blank' }); continue; }
    const validShape = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && !s.includes('..') && !s.startsWith('.') && !s.split('@')[0].endsWith('.') && !s.split('@')[1].startsWith('.') && !s.split('@')[1].startsWith('-');
    if (!validShape) { removed.push({ input: raw, reason: 'invalid syntax' }); continue; }
    let [local, domain] = s.split('@');
    if (['example.com', 'example.org', 'example.net', 'test.com', 'domain.com', 'yourdomain.com'].includes(domain) || local === 'test' && domain.startsWith('example')) {
      removed.push({ input: raw, reason: 'test address' }); continue;
    }
    if (opts.typos && EMAIL_TYPOS[domain]) {
      fixes.push(`${s} → ${local}@${EMAIL_TYPOS[domain]}`);
      domain = EMAIL_TYPOS[domain];
      s = local + '@' + domain;
    } else if (opts.typos && /\.(con|comm|cmo|ocm)$/.test(domain)) {
      const fixed = domain.replace(/\.(con|comm|cmo|ocm)$/, '.com');
      fixes.push(`${s} → ${local}@${fixed}`);
      domain = fixed; s = local + '@' + domain;
    }
    const baseLocal = local.split('+')[0];
    if (opts.role && EMAIL_ROLE.has(baseLocal)) { removed.push({ input: raw, reason: 'role address' }); continue; }
    if (opts.disposable && (EMAIL_DISPOSABLE.has(domain) || [...EMAIL_DISPOSABLE].some((d) => domain.endsWith('.' + d)))) {
      removed.push({ input: raw, reason: 'disposable inbox' }); continue;
    }
    let key = s;
    if (opts.gmail && (domain === 'gmail.com' || domain === 'googlemail.com')) {
      key = baseLocal.replace(/\./g, '') + '@gmail.com';
    }
    if (seen.has(key)) { removed.push({ input: raw, reason: `duplicate of ${seen.get(key)}` }); continue; }
    seen.set(key, s);
    clean.push({ email: s, note: opts.role === false && EMAIL_ROLE.has(baseLocal) ? 'role address (kept)' : '' });
  }
  return { total: rawList.length, clean, removed, fixes };
}

function EmailListCleanerTool() {
  const [text, setText] = useState(EMAIL_SAMPLE);
  const [gmail, setGmail] = useState(true);
  const [typos, setTypos] = useState(true);
  const [role, setRole] = useState(true);
  const [disposable, setDisposable] = useState(true);
  const result = useMemo(() => cleanEmailList(text, { gmail, typos, role, disposable }), [text, gmail, typos, role, disposable]);
  const cleanText = result.clean.map((c) => c.email).join('\n');
  const cleanCsv = ['email,note', ...result.clean.map((c) => [c.email, c.note].map(csvCell115).join(','))].join('\n');
  const removedCsv = ['input,reason', ...result.removed.map((r) => [r.input, r.reason].map(csvCell115).join(','))].join('\n');
  const byReason = new Map<string, number>();
  result.removed.forEach((r) => { const k = r.reason.startsWith('duplicate') ? 'duplicate' : r.reason; byReason.set(k, (byReason.get(k) || 0) + 1); });
  return (
    <div className="space-y-4">
      <p className="text-sm">Paste or drop an email list to dedupe it, fix domain typos like gmial.com, and drop invalid, role and disposable addresses. Nothing is looked up online, so a well-formed address on a real domain can still bounce.</p>
      <p className="text-sm" role="status"><strong>{result.clean.length} clean</strong> of {result.total} rows · {result.removed.length} removed{result.fixes.length ? ` · ${result.fixes.length} typo fixes` : ''}{byReason.size ? ` (${[...byReason.entries()].map(([k, v]) => `${v} ${k}`).join(', ')})` : ''}.</p>
      <Field label="Drop a CSV or text file, or paste addresses below">
        <input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" className={inputCls} onChange={async (e) => { const f = e.target.files && e.target.files[0]; if (f) setText(await f.text()); }} />
      </Field>
      <Field label="Your list (one per line, Name <address>, or a CSV with an Email column)">
        <textarea className={inputCls + ' font-mono text-sm'} rows={10} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} placeholder="ada@example.org" />
      </Field>
      <div className="grid gap-2 sm:grid-cols-2 text-sm">
        <label className="flex min-h-[44px] items-start gap-2"><input type="checkbox" className="mt-1 h-5 w-5" checked={gmail} onChange={(e) => setGmail(e.target.checked)} /> Merge Gmail dots and +tags (same inbox)</label>
        <label className="flex min-h-[44px] items-start gap-2"><input type="checkbox" className="mt-1 h-5 w-5" checked={typos} onChange={(e) => setTypos(e.target.checked)} /> Fix common domain typos (gmial.com → gmail.com)</label>
        <label className="flex min-h-[44px] items-start gap-2"><input type="checkbox" className="mt-1 h-5 w-5" checked={role} onChange={(e) => setRole(e.target.checked)} /> Remove role addresses (info@, sales@, support@)</label>
        <label className="flex min-h-[44px] items-start gap-2"><input type="checkbox" className="mt-1 h-5 w-5" checked={disposable} onChange={(e) => setDisposable(e.target.checked)} /> Remove disposable addresses (throwaway inboxes)</label>
      </div>
      {result.fixes.length ? <Output label="Typo fixes applied" text={result.fixes.join('\n')} /> : null}
      <Output label={`Clean list (${result.clean.length})`} text={cleanText || 'No clean addresses yet.'} />
      <Output label={`Removed (${result.removed.length})`} text={result.removed.map((r) => `${r.input} — ${r.reason}`).join('\n') || 'Nothing removed.'} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={cleanText} label="Copy clean list" />
        <DlBtn text={cleanText} filename="clean-emails.txt" label="Download .txt" />
        <DlBtn text={cleanCsv} filename="clean-emails.csv" label="Download clean CSV" type="text/csv" />
        <DlBtn text={removedCsv} filename="removed-emails.csv" label="Download removed CSV" type="text/csv" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setText(EMAIL_SAMPLE)}>Load sample</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setGmail(true); setTypos(true); setRole(true); setDisposable(true); }}>Reset the options</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">The list is cleaned in your browser and never leaves your device, and it is not saved. The disposable list is built in and covers well-known throwaway services, sub-domains included — new ones appear all the time. Send to the clean list and remove hard bounces afterwards.</p>
    </div>
  );
}

/* Email Metrics Calculator */

function EmailMetricsTool() {
  const [currency, setCurrency] = useState('$');
  const [sent, setSent] = useState(12000);
  const [bounced, setBounced] = useState(96);
  const [opens, setOpens] = useState(5200);
  const [clicks, setClicks] = useState(410);
  const [unsubs, setUnsubs] = useState(24);
  const [complaints, setComplaints] = useState(3);
  const [conversions, setConversions] = useState(18);
  const [revenue, setRevenue] = useState(1620);
  const delivered = Math.max(0, sent - bounced);
  const pct = (n: number, d: number, digits = 2) => (d > 0 ? (n / d * 100).toFixed(digits) + '%' : '—');
  const bounceRate = sent > 0 ? bounced / sent * 100 : 0;
  const complaintRate = delivered > 0 ? complaints / delivered * 100 : 0;
  const rpe = sent > 0 ? revenue / sent : 0;
  const flags: string[] = [];
  if (bounceRate > 2) flags.push(`Bounce rate ${bounceRate.toFixed(2)}% is above 2% — a list hygiene problem. Remove hard bounces and check where the addresses came from.`);
  if (complaintRate > 0.3) flags.push(`Spam complaint rate ${complaintRate.toFixed(3)}% is at or above the 0.3% limit Gmail and Yahoo set for bulk senders — mail can land in spam or be rejected.`);
  else if (complaintRate > 0.1) flags.push(`Spam complaint rate ${complaintRate.toFixed(3)}% is above the 0.1% Gmail and Yahoo ask bulk senders to stay under.`);
  if (opens > delivered && delivered > 0) flags.push('Unique opens are higher than delivered emails — check whether your tool counts total opens instead of unique opens.');
  if (clicks > opens && opens > 0) flags.push('Unique clicks are higher than unique opens — clicks are usually counted per person who opened, so check the numbers.');
  const summary = `Sent ${sent.toLocaleString('en-US')}, delivered ${delivered.toLocaleString('en-US')} (${pct(delivered, sent, 1)} delivery, ${pct(bounced, sent)} bounce). Open rate ${pct(opens, delivered, 1)}, click rate ${pct(clicks, delivered)}, click-to-open ${pct(clicks, opens, 1)}, unsubscribe ${pct(unsubs, delivered)}, complaints ${pct(complaints, delivered, 3)}, conversion ${pct(conversions, delivered)}, revenue per email ${currency}${rpe.toFixed(3)} (${currency}${(rpe * 1000).toFixed(2)} per 1,000 sent).`;
  const numField = (label: string, value: number, set: (n: number) => void, hint?: string) => (
    <Field label={label}><input type="number" min={0} step="any" className={inputCls} value={value} onChange={(e) => parseNum(e.target.value, set)} />{hint ? <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{hint}</span> : null}</Field>
  );
  return (
    <div className="space-y-4">
      <p className="text-sm">Open, click, click-to-open, bounce, unsubscribe and spam complaint rates from one send, plus revenue per email — with the deliverability lines Gmail and Yahoo enforce.</p>
      <p className="text-sm" role="status">Delivered <strong>{delivered.toLocaleString('en-US')}</strong> of {sent.toLocaleString('en-US')} sent. Open rate <strong>{pct(opens, delivered, 1)}</strong>, click rate <strong>{pct(clicks, delivered)}</strong>, click-to-open <strong>{pct(clicks, opens, 1)}</strong>, revenue per email <strong>{currency}{rpe.toFixed(3)}</strong>.</p>
      <StatCards items={[
        ['Delivery rate', pct(delivered, sent, 1)],
        ['Bounce rate', pct(bounced, sent)],
        ['Open rate', pct(opens, delivered, 1)],
        ['Click rate', pct(clicks, delivered)],
        ['Click-to-open rate', pct(clicks, opens, 1)],
        ['Unsubscribe rate', pct(unsubs, delivered)],
        ['Spam complaint rate', pct(complaints, delivered, 3)],
        ['Conversion rate', pct(conversions, delivered)],
        ['Revenue per 1,000 sent', currency + (rpe * 1000).toFixed(2)],
      ]} />
      {flags.length ? <div className="space-y-1 text-sm">{flags.map((f) => <p key={f}>Check: {f}</p>)}</div>
        : <p className="text-sm">Checks: bounce rate is under 2% and complaints are under 0.1% — inside the lines Gmail and Yahoo set for bulk senders.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Currency">
          <select className={inputCls} value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="$">USD $</option><option value="€">EUR €</option><option value="£">GBP £</option><option value="₹">INR ₹</option>
          </select>
        </Field>
        {numField('Emails sent', sent, setSent)}
        {numField('Bounced', bounced, setBounced, 'Hard and soft bounces together.')}
        {numField('Unique opens', opens, setOpens, 'People who opened, not total opens.')}
        {numField('Unique clicks', clicks, setClicks, 'People who clicked at least one link.')}
        {numField('Unsubscribes', unsubs, setUnsubs)}
        {numField('Spam complaints', complaints, setComplaints, 'Keep under 0.1% of delivered; 0.3% is the bulk-sender limit.')}
        {numField('Conversions', conversions, setConversions)}
        {numField(`Revenue (${currency})`, revenue, setRevenue, 'Revenue attributed to this send.')}
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setSent(12000); setBounced(96); setOpens(5200); setClicks(410); setUnsubs(24); setComplaints(3); setConversions(18); setRevenue(1620); setCurrency('$'); }}>Reset</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Delivered is sent minus bounces. Bounce and delivery rates divide by sent; open, click, unsubscribe, complaint and conversion rates divide by delivered. Apple Mail Privacy Protection inflates opens, so clicks are the more reliable signal. A click-to-open rate around 5–15% is commonly quoted — compare each send with your own past sends.</p>
    </div>
  );
}

/* Email Subject Line Preview */

function EmailSubjectTool() {
  const [from, setFrom] = useState('Asha at Northwind');
  const [subject, setSubject] = useState('Your weekly report is ready to view');
  const [preview, setPreview] = useState('Sales, signups and churn in one page. Open it before the Monday standup.');
  const [bodyStart, setBodyStart] = useState('View this email in your browser. Hi Sam, here is your week in numbers.');
  const [padded, setPadded] = useState(false);
  const [dark, setDark] = useState(false);
  const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)).trimEnd() + '…' : s);
  const previewLine = (limit: number) => {
    const joined = padded ? preview : (preview + (preview && bodyStart ? ' ' : '') + bodyStart).trim();
    return cut(joined, limit);
  };
  const words = subject.trim() ? subject.trim().split(/\s+/).length : 0;
  const emoji = (subject.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length;
  const spamWords = ['free', 'act now', 'guaranteed', 'winner', 'cash', 'urgent', 'limited time', 'buy now', 'click here', 'risk-free', 'no cost', 'earn money', 'miracle', '100% free'];
  const foundSpam = spamWords.filter((w) => subject.toLowerCase().includes(w));
  const checks: { level: string; text: string }[] = [];
  if (!subject.trim()) checks.push({ level: 'Check', text: 'The subject is empty — inboxes show "(no subject)" and most people skip it.' });
  else if (subject.length > 60) checks.push({ level: 'Check', text: `The subject is ${subject.length} characters. Phones show about 35 to 40, so the end will be cut everywhere.` });
  else if (subject.length > 40) checks.push({ level: 'Worth a tweak', text: `The subject is ${subject.length} characters — fine on desktop, cut on most phones. Keep the important words in the first 30 or so.` });
  else checks.push({ level: 'OK', text: `The subject is ${subject.length} characters, short enough for most phones.` });
  if (/^(re|fwd|fw)\s*:/i.test(subject.trim())) checks.push({ level: 'Check', text: 'It starts with Re: or Fwd: — if this is not really a reply or forward, that reads as a trick and filters notice.' });
  if (/\{\{.*\}\}|%[A-Z_]+%|\[first.?name\]/i.test(subject + preview)) checks.push({ level: 'Check', text: 'A merge tag like {{first_name}} is still in the text — make sure your sender replaces it, with a fallback when the name is missing.' });
  if (subject.length > 8 && subject === subject.toUpperCase()) checks.push({ level: 'Check', text: 'The subject is ALL CAPITALS, which reads as shouting and adds to a spam score.' });
  if (/[!?]{2,}/.test(subject)) checks.push({ level: 'Worth a tweak', text: 'Repeated punctuation (!! or ??) puts readers off — one mark is enough.' });
  if (foundSpam.length) checks.push({ level: 'Worth a tweak', text: `Spammy wording: ${foundSpam.join(', ')}. Modern filters weigh reputation more, but readers still flinch.` });
  if (!preview.trim()) checks.push({ level: 'Check', text: 'No preview text — inboxes show the start of your email instead, often a "view in browser" link. That wastes the second-best spot to win the open.' });
  else if (preview.length < 40) checks.push({ level: 'Worth a tweak', text: `Preview text is only ${preview.length} characters, so the start of your email runs on after it in most inboxes.` });
  else if (!padded && preview.length < 90) checks.push({ level: 'Worth a tweak', text: `Apple Mail on iPhone shows about 90 characters, so the start of your email follows your ${preview.length}-character preview text. Pad it with hidden spacers to stop that.` });
  else checks.push({ level: 'OK', text: `Preview text is ${preview.length} characters${padded ? ' and padded, so email text will not run on after it' : ''}.` });
  if (emoji > 1) checks.push({ level: 'Worth a tweak', text: `${emoji} emoji in the subject — one can help, a row of them looks like spam.` });
  const paddedHtml = `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:transparent;opacity:0;">${preview.replace(/&/g, '&amp;').replace(/</g, '&lt;')}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>`;
  const rowCls = dark ? 'bg-[#1c1c1e] text-[#f2f2f4]' : 'bg-white text-[#14161c]';
  const subCls = dark ? 'text-[#b4b6be]' : 'text-[#5f6368]';
  return (
    <div className="space-y-4">
      <p className="text-sm">See your sender, subject and preview text the way Gmail, Apple Mail and Outlook cut them, in light or dark mode, before you hit send.</p>
      <p className="text-sm" role="status">Subject <strong>{subject.length} characters</strong>, {words} words — {subject.length <= 40 ? 'fits most phones' : 'cut on phones'}. Preview text {preview.length} characters{padded ? ', padded' : ', not padded'}.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setFrom('Asha at Northwind'); setSubject('Your weekly report is ready to view'); setPreview('Sales, signups and churn in one page. Open it before the Monday standup.'); }}>Try: Product update</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setFrom('The Sunday Letter'); setSubject('Three ideas for a calmer Monday'); setPreview('A short one this week: planning, pricing, and saying no kindly.'); }}>Try: Newsletter</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setFrom('Deals Team'); setSubject('FREE!!! Act now — guaranteed cash winner, buy now'); setPreview(''); }}>Try: Too pushy</button>
        <button type="button" className="btn-secondary min-h-[44px]" aria-pressed={dark} onClick={() => setDark(!dark)}>{dark ? 'Light inboxes' : 'Dark inboxes'}</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="From name"><input className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label={`Subject (${subject.length} characters, ${words} words)`}><input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
        <Field label={`Preview text (${preview.length} characters; inboxes show about 40 to 90)`}><textarea className={inputCls} rows={3} value={preview} onChange={(e) => setPreview(e.target.value)} /></Field>
        <Field label="Your email starts with (shown when preview is missing or short)"><textarea className={inputCls} rows={3} value={bodyStart} onChange={(e) => setBodyStart(e.target.value)} /></Field>
      </div>
      <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={padded} onChange={(e) => setPadded(e.target.checked)} /> Preview text is padded (hidden spacers stop the email text running on)</label>
      <div className="space-y-3">
        <div className={`rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238] ${rowCls}`}>
          <p className={`text-xs font-semibold ${subCls}`}>Gmail, desktop</p>
          <p className="mt-1 truncate text-sm"><strong>{from}</strong> <span>{cut(subject, 70)}</span> <span className={subCls}>- {previewLine(Math.max(10, 110 - subject.length))}</span> <span className={`float-right ${subCls}`}>10:24 AM</span></p>
        </div>
        <div className={`rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238] ${rowCls}`}>
          <p className={`text-xs font-semibold ${subCls}`}>Gmail app, phone</p>
          <p className="mt-1 text-sm"><strong>{cut(from, 28)}</strong> <span className={`float-right ${subCls}`}>10:24 AM</span></p>
          <p className="truncate text-sm">{cut(subject, 38)}</p>
          <p className={`truncate text-sm ${subCls}`}>{previewLine(42)}</p>
        </div>
        <div className={`rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238] ${rowCls}`}>
          <p className={`text-xs font-semibold ${subCls}`}>Apple Mail, iPhone</p>
          <p className="mt-1 text-sm"><strong>{cut(from, 28)}</strong> <span className={`float-right ${subCls}`}>10:24</span></p>
          <p className="truncate text-sm">{cut(subject, 38)}</p>
          <p className={`text-sm ${subCls}`}>{previewLine(90)}</p>
        </div>
        <div className={`rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238] ${rowCls}`}>
          <p className={`text-xs font-semibold ${subCls}`}>Outlook, desktop</p>
          <p className="mt-1 text-sm"><strong>{cut(from, 32)}</strong> <span className={`float-right ${subCls}`}>10:24 AM</span></p>
          <p className="truncate text-sm">{cut(subject, 45)}</p>
          <p className={`truncate text-sm ${subCls}`}>{previewLine(52)}</p>
        </div>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Lookalike inbox rows with approximate cuts for a typical screen. Every app cuts by pixel width and changes its layout from time to time, so wide letters, bigger text settings and narrow windows show less.</p>
      <StatCards items={[
        ['Subject', subject.length + ' chars'],
        ['Words', String(words)],
        ['Emoji', String(emoji)],
        ['Preview text', preview.length + ' chars'],
        ['Padded', padded ? 'Yes' : 'Not padded'],
        ['Phone fit', subject.length <= 40 ? 'Fits most phones' : 'Cut on phones'],
      ]} />
      <div className="space-y-1 text-sm">
        {checks.map((c) => <p key={c.text}><strong>{c.level}:</strong> {c.text}</p>)}
      </div>
      <Output label="Padded preview text for your HTML (paste right after the opening body tag)" text={paddedHtml} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={subject} label="Copy subject" />
        <CopyBtn text={preview} label="Copy preview text" />
        <CopyBtn text={paddedHtml} label="Copy padded HTML" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setFrom('Asha at Northwind'); setSubject('Your weekly report is ready to view'); setPreview('Sales, signups and churn in one page. Open it before the Monday standup.'); setBodyStart('View this email in your browser. Hi Sam, here is your week in numbers.'); setPadded(false); setDark(false); }}>Reset</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Most email tools also have a preview text field; use that if yours does. Everything stays in this browser and nothing is sent anywhere.</p>
    </div>
  );
}

/* Email Warm-up Planner */

function EmailWarmupTool() {
  const [inboxes, setInboxes] = useState(3);
  const [startDate, setStartDate] = useState('');
  const [startVol, setStartVol] = useState(10);
  const [target, setTarget] = useState(40);
  const [mode, setMode] = useState('fixed');
  const [step, setStep] = useState(3);
  const [weekdaysOnly, setWeekdaysOnly] = useState(true);
  const [stagger, setStagger] = useState(0);
  const plan = useMemo(() => {
    const n = Math.max(1, Math.min(50, Math.round(inboxes) || 1));
    const from = Math.max(1, Math.round(startVol) || 1);
    const to = Math.max(from, Math.round(target) || from);
    const volumeOn = (sendingDay: number) => {
      if (sendingDay < 0) return 0;
      let v: number;
      if (mode === 'percent') v = Math.round(from * Math.pow(1 + Math.max(0, step) / 100, sendingDay));
      else v = from + Math.round(step) * sendingDay;
      return Math.min(to, Math.max(from, v));
    };
    let daysToTarget = 0;
    while (volumeOn(daysToTarget) < to && daysToTarget < 365) daysToTarget++;
    const staggerDays = Math.max(0, Math.round(stagger) || 0);
    const totalSendingDays = daysToTarget + 1 + staggerDays * (n - 1);
    const start = startDate ? new Date(startDate + 'T12:00:00') : new Date();
    start.setHours(12, 0, 0, 0);
    const rows: { date: Date; per: number[]; total: number; cumulative: number }[] = [];
    let cumulative = 0;
    const cursor = new Date(start);
    let sendingIndex = 0;
    let guard = 0;
    while (sendingIndex < totalSendingDays && guard < 800) {
      guard++;
      const dow = cursor.getDay();
      if (!weekdaysOnly || (dow >= 1 && dow <= 5)) {
        const per = Array.from({ length: n }, (_, i) => volumeOn(sendingIndex - i * staggerDays));
        const total = per.reduce((a, b) => a + b, 0);
        cumulative += total;
        rows.push({ date: new Date(cursor), per, total, cumulative });
        sendingIndex++;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return { n, from, to, daysToTarget, rows, cumulative };
  }, [inboxes, startDate, startVol, target, mode, step, weekdaysOnly, stagger]);
  const fmtDate = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const iso = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const last = plan.rows[plan.rows.length - 1];
  const maxTotal = Math.max(1, ...plan.rows.map((r) => r.total));
  const csv = [['Date', ...Array.from({ length: plan.n }, (_, i) => 'Inbox ' + (i + 1)), 'Total', 'Cumulative'].join(','),
    ...plan.rows.map((r) => [iso(r.date), ...r.per, r.total, r.cumulative].join(','))].join('\n');
  const summary = `Warm-up plan: ${plan.n} inbox${plan.n === 1 ? '' : 'es'} from ${plan.from} to ${plan.to} emails per inbox per day (${mode === 'percent' ? `+${step}%` : `+${step}`} each sending day${weekdaysOnly ? ', weekdays only' : ''}${stagger ? `, new inbox every ${stagger} sending days` : ''}). Target reached ${last ? fmtDate(last.date) : '—'} after ${plan.rows.length} sending days, ${plan.cumulative.toLocaleString('en-US')} emails in total.`;
  return (
    <div className="space-y-4">
      <p className="text-sm">Plan how many emails each new inbox sends a day, from a start volume to a target, rising by a fixed step or a percentage. These numbers are an example to adjust, not safe sending limits — check your provider's own limits.</p>
      <p className="text-sm" role="status">Target of <strong>{plan.to} per inbox per day</strong> reached on <strong>{last ? fmtDate(last.date) : '—'}</strong> after {plan.rows.length} sending days. {plan.cumulative.toLocaleString('en-US')} emails sent across the plan; the last day sends {last ? last.total : 0} in total.</p>
      <StatCards items={[
        ['Sending days', String(plan.rows.length)],
        ['Target date', last ? fmtDate(last.date) : '—'],
        ['Total emails', plan.cumulative.toLocaleString('en-US')],
      ]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Inboxes warming up"><input type="number" min={1} max={50} className={inputCls} value={inboxes} onChange={(e) => parseNum(e.target.value, setInboxes)} /></Field>
        <Field label="Start date (blank = today)"><input type="date" className={inputCls} value={startDate} onChange={(e) => setStartDate(e.target.value)} /></Field>
        <Field label="Start volume (per inbox per day)"><input type="number" min={1} className={inputCls} value={startVol} onChange={(e) => parseNum(e.target.value, setStartVol)} /></Field>
        <Field label="Target volume (per inbox per day)"><input type="number" min={1} className={inputCls} value={target} onChange={(e) => parseNum(e.target.value, setTarget)} /></Field>
        <Field label="Ramp">
          <select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="fixed">Add a fixed number each sending day</option>
            <option value="percent">Grow by a percentage each sending day</option>
          </select>
        </Field>
        <Field label={mode === 'percent' ? 'Growth (% per sending day)' : 'Step (emails added per sending day)'}><input type="number" min={0} step="any" className={inputCls} value={step} onChange={(e) => parseNum(e.target.value, setStep)} /></Field>
        <Field label="Days between new inboxes (0 = all start together)"><input type="number" min={0} className={inputCls} value={stagger} onChange={(e) => parseNum(e.target.value, setStagger)} /></Field>
        <label className="flex min-h-[44px] items-end gap-2 pb-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={weekdaysOnly} onChange={(e) => setWeekdaysOnly(e.target.checked)} /> Weekdays only (skip Saturday and Sunday)</label>
      </div>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Total emails per sending day</p>
        <div className="flex h-28 items-end gap-1" role="img" aria-label={`Daily total rises from ${plan.rows[0]?.total ?? 0} to ${last?.total ?? 0} emails`}>
          {plan.rows.map((r, i) => (
            <div key={i} className="min-w-[4px] flex-1 rounded-t bg-[#2b8bf2]" style={{ height: Math.max(4, (r.total / maxTotal) * 100) + '%' }} title={`${fmtDate(r.date)}: ${r.total}`} />
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
            <th className="py-2 pr-3">Date</th>
            {Array.from({ length: plan.n }, (_, i) => <th key={i} className="py-2 pr-3">Inbox {i + 1}</th>)}
            <th className="py-2 pr-3">Total</th><th className="py-2">Cumulative</th>
          </tr></thead>
          <tbody>
            {plan.rows.map((r, i) => (
              <tr key={i} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-1.5 pr-3">{fmtDate(r.date)}</td>
                {r.per.map((v, j) => <td key={j} className="py-1.5 pr-3">{v || '—'}</td>)}
                <td className="py-1.5 pr-3 font-semibold">{r.total}</td>
                <td className="py-1.5">{r.cumulative.toLocaleString('en-US')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy plan summary" />
        <DlBtn text={csv} filename="email-warm-up-plan.csv" label="Download CSV" type="text/csv" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setInboxes(3); setStartDate(''); setStartVol(10); setTarget(40); setMode('fixed'); setStep(3); setWeekdaysOnly(true); setStagger(0); }}>Reset</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Before warming up, authenticate the domain with SPF, DKIM and DMARC, use a real sender name and a reply address someone reads, and start with people likely to open and reply. Adjust the numbers as you watch bounces, replies and spam complaints. The plan is worked out in this browser; nothing is uploaded.</p>
    </div>
  );
}


/* ---------------- Batch 116: brokefounder pack part 10 ---------------- */
/* Employee Turnover Calculator */

function TurnoverTool() {
  const [months, setMonths] = useState(3);
  const [start, setStart] = useState(40);
  const [end, setEnd] = useState(46);
  const [hires, setHires] = useState(8);
  const [vol, setVol] = useState(1);
  const [invol, setInvol] = useState(1);
  const [joinedLeft, setJoinedLeft] = useState(0);
  const [salary, setSalary] = useState(95000);
  const [replacePct, setReplacePct] = useState(33);
  const [cur, setCur] = useState('$');
  const r = useMemo(() => {
    const m = Math.max(0.25, months || 1);
    const leavers = Math.max(0, vol) + Math.max(0, invol);
    const avg = Math.max(0, (start + end) / 2);
    const rate = avg > 0 ? (leavers / avg) * 100 : 0;
    const annual = rate * (12 / m);
    const stayed = Math.max(0, start - Math.max(0, leavers - Math.max(0, joinedLeft)));
    const retention = start > 0 ? (stayed / start) * 100 : 0;
    const cost = leavers * Math.max(0, salary) * (Math.max(0, replacePct) / 100);
    const expectedEnd = start + hires - leavers;
    const band = annual <= 10 ? 'Low' : annual <= 20 ? 'Moderate' : 'High';
    return { m, leavers, avg, rate, annual, stayed, retention, cost, expectedEnd, band };
  }, [months, start, end, hires, vol, invol, joinedLeft, salary, replacePct]);
  const fmtM = (n: number) => cur + Math.round(n).toLocaleString('en-US');
  const summary = `Employee turnover: ${r.leavers} people left over ${r.m} month${r.m === 1 ? '' : 's'}, ${r.rate.toFixed(1)}% of average headcount (${r.avg}), ${r.annual.toFixed(1)}% annualised (${r.band.toLowerCase()}). Retention ${r.retention.toFixed(0)}% (${r.stayed} of ${start} starters stayed). Estimated replacement cost ${fmtM(r.cost)} (${fmtM(r.cost * (12 / r.m))} a year at this pace).`;
  const preset = (p: number[]) => { setMonths(p[0]); setStart(p[1]); setEnd(p[2]); setHires(p[3]); setVol(p[4]); setInvol(p[5]); setJoinedLeft(p[6]); setSalary(p[7]); setReplacePct(p[8]); };
  return (
    <div className="space-y-4">
      <p className="text-sm">See how fast people are leaving over a month, a quarter, a year or any span, how many of your starting team stayed, and roughly what replacing leavers costs.</p>
      <p className="text-sm" role="status"><strong>{r.band} — annualised turnover {r.annual.toFixed(1)}%.</strong> {r.leavers} people left over {r.m} month{r.m === 1 ? '' : 's'}, {r.rate.toFixed(1)}% of your average headcount. {r.retention.toFixed(0)}% of the people you started with are still here. Replacing the leavers costs roughly {fmtM(r.cost)}.</p>
      <StatCards items={[
        ['Turnover over the period', r.rate.toFixed(1) + '%'],
        ['Annualised turnover', r.annual.toFixed(1) + '%'],
        ['Retention', r.retention.toFixed(0) + '%'],
        ['Voluntary turnover', (r.avg ? (vol / r.avg) * 100 : 0).toFixed(1) + '% (' + (r.avg ? ((vol / r.avg) * 100 * 12 / r.m).toFixed(1) : '0') + '% a year)'],
        ['Involuntary turnover', (r.avg ? (invol / r.avg) * 100 : 0).toFixed(1) + '% (' + (r.avg ? ((invol / r.avg) * 100 * 12 / r.m).toFixed(1) : '0') + '% a year)'],
        ['Average headcount', String(r.avg)],
        ['Estimated cost of turnover', fmtM(r.cost)],
        ['Cost at this pace, per year', fmtM(r.cost * (12 / r.m))],
        ['Headcount check', start + ' start + ' + hires + ' hired − ' + r.leavers + ' left = ' + r.expectedEnd + (r.expectedEnd === end ? ' (matches end)' : ' (end says ' + end + ')')],
      ]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Period (months)"><input type="number" min={0.25} step="any" className={inputCls} value={months} onChange={(e) => parseNum(e.target.value, setMonths)} /></Field>
        <Field label="Currency">
          <select className={inputCls} value={cur} onChange={(e) => setCur(e.target.value)}>
            <option value="$">USD $</option><option value="€">EUR €</option><option value="£">GBP £</option><option value="₹">INR ₹</option>
          </select>
        </Field>
        <Field label="Headcount at the start"><input type="number" min={0} className={inputCls} value={start} onChange={(e) => parseNum(e.target.value, setStart)} /></Field>
        <Field label="Headcount at the end"><input type="number" min={0} className={inputCls} value={end} onChange={(e) => parseNum(e.target.value, setEnd)} /></Field>
        <Field label="Hires during the period"><input type="number" min={0} className={inputCls} value={hires} onChange={(e) => parseNum(e.target.value, setHires)} /></Field>
        <Field label="Voluntary leavers (resigned or retired)"><input type="number" min={0} className={inputCls} value={vol} onChange={(e) => parseNum(e.target.value, setVol)} /></Field>
        <Field label="Involuntary leavers (let go, laid off, contract ended)"><input type="number" min={0} className={inputCls} value={invol} onChange={(e) => parseNum(e.target.value, setInvol)} /></Field>
        <Field label="Leavers who joined during the period (optional)"><input type="number" min={0} className={inputCls} value={joinedLeft} onChange={(e) => parseNum(e.target.value, setJoinedLeft)} /></Field>
        <Field label="Average annual salary"><input type="number" min={0} className={inputCls} value={salary} onChange={(e) => parseNum(e.target.value, setSalary)} /></Field>
        <Field label="Cost to replace one person (% of salary)"><input type="number" min={0} step="any" className={inputCls} value={replacePct} onChange={(e) => parseNum(e.target.value, setReplacePct)} /></Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset([3, 40, 46, 8, 1, 1, 0, 95000, 33])}>Example: startup, last quarter</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset([12, 200, 215, 45, 22, 8, 4, 72000, 33])}>Example: company, last year</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset([1, 60, 58, 5, 6, 1, 2, 34000, 20])}>Example: shop floor, last month</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Turnover is leavers divided by average headcount (start + end, divided by 2). Annualised turnover multiplies by 12 and divides by the months in the period, assuming the same pace all year. Retention follows only the people on the team on day one, so leavers who joined during the period do not count against it. The cost is leavers × average salary × replacement percentage; 33% is a rough industry rule of thumb and senior or specialist roles often cost far more. Bands (up to 10% a year low, up to 20% moderate, above that high) are a rough guide for office and tech teams; retail, hospitality and seasonal work run much higher. Everything stays in this browser.</p>
    </div>
  );
}

/* .env Diff Checker */

interface EnvEntry { key: string; value: string; line: number }
function parseEnv116(text: string): { entries: EnvEntry[]; invalid: { line: number; text: string }[]; dupes: { key: string; lines: number[] }[] } {
  const entries: EnvEntry[] = [];
  const invalid: { line: number; text: string }[] = [];
  const lines = text.split('\n');
  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const lineNo = i + 1;
    i++;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const m = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*=\s*(.*)$/);
    if (!m) { invalid.push({ line: lineNo, text: trimmed.slice(0, 80) }); continue; }
    let v = m[2];
    const q = v[0];
    if (q === '"' || q === "'" || q === '`') {
      let val = v.slice(1);
      while (!val.includes(q) && i < lines.length) { val += '\n' + lines[i]; i++; }
      const close = val.indexOf(q);
      v = close >= 0 ? val.slice(0, close) : val;
      if (q === '"') v = v.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
    } else {
      v = v.replace(/\s+#.*$/, '').trim();
    }
    entries.push({ key: m[1], value: v, line: lineNo });
  }
  const byKey = new Map<string, number[]>();
  for (const e of entries) byKey.set(e.key, [...(byKey.get(e.key) || []), e.line]);
  const dupes = [...byKey.entries()].filter(([, ls]) => ls.length > 1).map(([key, ls]) => ({ key, lines: ls }));
  return { entries, invalid, dupes };
}
function envMap116(entries: EnvEntry[]): Map<string, EnvEntry> {
  const map = new Map<string, EnvEntry>();
  for (const e of entries) map.set(e.key, e);
  return map;
}
function looksSecret116(key: string, value: string): string | null {
  if (!value) return null;
  const pats: [RegExp, string][] = [
    [/^sk_(live|test)_/, 'starts with sk_live_/sk_test_, like a real API key'],
    [/^(ghp|gho|github_pat)_/, 'looks like a GitHub token'],
    [/^AKIA[0-9A-Z]{16}$/, 'looks like an AWS access key id'],
    [/^xox[baprs]-/, 'looks like a Slack token'],
    [/-----BEGIN/, 'contains a private key'],
    [/^[a-z][a-z0-9+.-]*:\/\/[^/@\s]+:[^/@\s]+@/, 'a connection URL with a password in it'],
    [/^eyJ[A-Za-z0-9_-]+\./, 'looks like a JWT'],
  ];
  for (const [re, why] of pats) if (re.test(value)) return why;
  if (/(SECRET|TOKEN|PASSWORD|PRIVATE|API_KEY)/i.test(key) && value.length >= 16 && !/^(your|example|change|placeholder|xxx|<)/i.test(value)) return 'a long value on a secret-sounding key';
  return null;
}
function safeToKeep116(value: string): boolean {
  return /^(\d+(\.\d+)?|true|false|development|production|staging|test|debug|info|warn|error|localhost(:\d+)?|https?:\/\/localhost(:\d+)?(\/\S*)?)$/i.test(value.trim());
}

const ENV_A_DEFAULT = ['# App', 'NODE_ENV=development', 'PORT=3000', 'APP_URL=http://localhost:3000', '# Database', 'DATABASE_URL=postgres://app:secretpw@db.example.com:5432/app', 'REDIS_URL=', '# Payments', 'STRIPE_SECRET_KEY=sk_test_4eC39HqLyjWDarjtT1zdp7dc', 'STRIPE_WEBHOOK_SECRET=whsec_examplevalue123456', '# Email and errors', 'MAIL_FROM="Penny <hello@example.com>"', 'SENTRY_DSN=https://4f2a9c@errors.example.com/12', 'FEATURE_FLAGS=beta,new-billing # comma separated', 'PORT=4000'].join('\n');
const ENV_B_DEFAULT = ['NODE_ENV=development', 'PORT=3000', 'APP_URL=http://localhost:3000', 'DATABASE_URL=postgres://app:secretpw@db.example.com:5432/app', 'REDIS_URL=redis://localhost:6379', 'STRIPE_SECRET_KEY=sk_test_4eC39HqLyjWDarjtT1zdp7dc', 'STRIPE_WEBHOOK_SECRET=', 'MAILGUN_API_KEY=', 'FEATURE_FLAGS='].join('\n');

function EnvDiffTool() {
  const [aText, setAText] = useState(ENV_A_DEFAULT);
  const [bText, setBText] = useState(ENV_B_DEFAULT);
  const [bKind, setBKind] = useState('example');
  const [show, setShow] = useState(false);
  const [keepSafe, setKeepSafe] = useState(false);
  const a = useMemo(() => parseEnv116(aText), [aText]);
  const b = useMemo(() => parseEnv116(bText), [bText]);
  const aMap = useMemo(() => envMap116(a.entries), [a]);
  const bMap = useMemo(() => envMap116(b.entries), [b]);
  const bLabel = bKind === 'example' ? '.env.example' : 'the second .env';
  const missingFromB = [...aMap.keys()].filter((k) => !bMap.has(k));
  const missingFromA = [...bMap.keys()].filter((k) => !aMap.has(k));
  const emptyInA = [...aMap.values()].filter((e) => e.value === '').map((e) => e.key);
  const allKeys = [...new Set([...aMap.keys(), ...bMap.keys()])];
  const realInB = bKind === 'example' ? [...bMap.values()].map((e) => {
    const why = looksSecret116(e.key, e.value);
    const same = aMap.get(e.key)?.value === e.value && e.value !== '';
    if (why) return { key: e.key, line: e.line, why: why + (same ? ', and the same as in .env' : '') };
    if (same && /(SECRET|TOKEN|PASSWORD|KEY)/i.test(e.key)) return { key: e.key, line: e.line, why: 'the same value as in .env on a secret-sounding key' };
    return null;
  }).filter(Boolean) as { key: string; line: number; why: string }[] : [];
  const generated = useMemo(() => aText.split('\n').map((raw) => {
    const commented = raw.match(/^(\s*#\s*)([A-Za-z_][A-Za-z0-9_.-]*)\s*=.*$/);
    if (commented) return commented[1] + commented[2] + '=';
    const m = raw.match(/^(\s*(?:export\s+)?)([A-Za-z_][A-Za-z0-9_.-]*)(\s*=\s*)(.*)$/);
    if (!m) return raw;
    const parsed = envMap116(parseEnv116(raw).entries).get(m[2]);
    const value = parsed ? parsed.value : '';
    const comment = /\s+#/.test(m[4]) && !/^["'`]/.test(m[4].trim()) ? ' #' + m[4].split(/\s+#/)[1] : '';
    return m[1] + m[2] + '=' + (keepSafe && safeToKeep116(value) ? value : '') + comment;
  }).join('\n'), [aText, keepSafe]);
  const statusOf = (k: string) => {
    const ea = aMap.get(k); const eb = bMap.get(k);
    if (ea && !eb) return 'Not in ' + bLabel;
    if (!ea && eb) return 'Missing from .env';
    if (ea && ea.value === '') return 'Empty in .env';
    if (ea && eb && ea.value === eb.value) return 'Same value';
    return 'Set (values differ)';
  };
  const cell = (e: EnvEntry | undefined) => !e ? 'missing' : e.value === '' ? 'empty' : show ? e.value : '••••••••';
  const readFile = (set: (s: string) => void) => (ev: React.ChangeEvent<HTMLInputElement>) => {
    const f = ev.target.files?.[0];
    if (f) f.text().then(set).catch(() => undefined);
  };
  return (
    <div className="space-y-4">
      <p className="text-sm">Paste your .env and your .env.example to see which keys are missing on each side, which values are empty and which lines are broken, with values hidden until you ask. Nothing is saved or sent; both files stay in this tab and are gone when you close or reload it.</p>
      <p className="text-sm" role="status">.env has {missingFromB.length} key{missingFromB.length === 1 ? '' : 's'} that {bLabel} does not, and {bLabel} has {missingFromA.length} that .env does not. {emptyInA.length} key{emptyInA.length === 1 ? ' is' : 's are'} empty in .env.</p>
      <StatCards items={[
        ['Missing from ' + bLabel, String(missingFromB.length)],
        ['Missing from .env', String(missingFromA.length)],
        ['Empty in .env', String(emptyInA.length)],
        ['Look real in the example', String(realInB.length)],
        ['Repeated keys', String(a.dupes.length + b.dupes.length)],
        ['Invalid lines', String(a.invalid.length + b.invalid.length)],
      ]} />
      <Field label="The second file is">
        <select className={inputCls} value={bKind} onChange={(e) => setBKind(e.target.value)}>
          <option value="example">A .env.example</option>
          <option value="env">Another .env</option>
        </select>
      </Field>
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <Field label={'.env — your real file, with values (' + aMap.size + ' keys)'}>
            <textarea className="input-field w-full font-mono text-xs" rows={14} value={aText} onChange={(e) => setAText(e.target.value)} spellCheck={false} />
          </Field>
          <label className="btn-secondary mt-2 inline-flex min-h-[44px] cursor-pointer items-center">Open a file<input type="file" className="sr-only" onChange={readFile(setAText)} /></label>
        </div>
        <div>
          <Field label={bLabel + ' (' + bMap.size + ' keys)'}>
            <textarea className="input-field w-full font-mono text-xs" rows={14} value={bText} onChange={(e) => setBText(e.target.value)} spellCheck={false} />
          </Field>
          <label className="btn-secondary mt-2 inline-flex min-h-[44px] cursor-pointer items-center">Open a file<input type="file" className="sr-only" onChange={readFile(setBText)} /></label>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setAText(bText); setBText(aText); }}>Swap the two</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setAText(ENV_A_DEFAULT); setBText(ENV_B_DEFAULT); setBKind('example'); }}>Example: .env vs .env.example</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setAText('NODE_ENV=production\nAPP_URL=https://app.example.com\nDATABASE_URL=postgres://app:pw@prod.example.com/app\nFEATURE_FLAGS=beta'); setBText('NODE_ENV=staging\nAPP_URL=https://staging.example.com\nDATABASE_URL=postgres://app:pw@staging.example.com/app\nDEBUG=true'); setBKind('env'); }}>Example: staging vs production</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setAText(''); setBText(''); }}>Clear my files</button>
      </div>
      {missingFromB.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm"><strong>In .env, missing from {bLabel} ({missingFromB.length}):</strong> {missingFromB.join(', ')}. Add them to the example with empty values so the next person knows they exist.</p>
          <CopyBtn text={missingFromB.map((k) => k + '=').join('\n')} label="Copy as KEY= lines" />
        </div>
      )}
      {missingFromA.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm"><strong>In {bLabel}, missing from .env ({missingFromA.length}):</strong> {missingFromA.join(', ')}. Your app may expect these; set them in .env, or remove them from the example if they are gone.</p>
          <CopyBtn text={missingFromA.map((k) => k + '=').join('\n')} label="Copy as KEY= lines" />
        </div>
      )}
      {realInB.length > 0 && (
        <div className="space-y-1 text-sm">
          <p><strong>Values in the example that look real:</strong></p>
          {realInB.map((x) => <p key={x.key}>{x.key} (line {x.line}): {x.why}. Anyone who can read the repo can read the example; replace these with empty values or placeholders, and rotate any key that was ever committed.</p>)}
        </div>
      )}
      {(a.dupes.length > 0 || b.dupes.length > 0 || a.invalid.length > 0 || b.invalid.length > 0) && (
        <div className="space-y-1 text-sm">
          <p><strong>Line by line:</strong></p>
          {a.dupes.map((d) => <p key={'a' + d.key}>.env: {d.key} is set {d.lines.length} times (lines {d.lines.join(', ')}); the last one wins in most loaders.</p>)}
          {b.dupes.map((d) => <p key={'b' + d.key}>{bLabel}: {d.key} is set {d.lines.length} times (lines {d.lines.join(', ')}); the last one wins in most loaders.</p>)}
          {a.invalid.map((x) => <p key={'ai' + x.line}>.env line {x.line} is not a KEY=value line: {x.text}</p>)}
          {b.invalid.map((x) => <p key={'bi' + x.line}>{bLabel} line {x.line} is not a KEY=value line: {x.text}</p>)}
        </div>
      )}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold">Every key ({allKeys.length})</p>
          <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show values</label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Key</th><th className="py-2 pr-3">.env</th><th className="py-2 pr-3">{bLabel}</th><th className="py-2">Status</th></tr></thead>
            <tbody>
              {allKeys.map((k) => (
                <tr key={k} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                  <td className="py-1.5 pr-3 font-mono text-xs">{k}</td>
                  <td className="max-w-[220px] truncate py-1.5 pr-3 font-mono text-xs">{cell(aMap.get(k))}</td>
                  <td className="max-w-[220px] truncate py-1.5 pr-3 font-mono text-xs">{cell(bMap.get(k))}</td>
                  <td className="py-1.5">{statusOf(k)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Values are hidden until you tick Show values, in case someone is looking at your screen. Parsing follows dotenv loaders: comments, export, quotes, multi-line values and inline comments; {'${VARIABLES}'} are compared as written, not expanded.</p>
      </div>
      <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={keepSafe} onChange={(e) => setKeepSafe(e.target.checked)} /> Keep values that look safe (numbers, true/false, environment names, log levels, localhost URLs)</label>
      <Output label="A .env.example built from your .env — same order, comments and blank lines, every value emptied" text={generated} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={generated} label="Copy .env.example" />
        <DlBtn text={generated} filename=".env.example" label="Download .env.example" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Commented-out values are emptied too. Comments are otherwise copied as they are, so read them once before you commit.</p>
    </div>
  );
}

/* Error Budget Calculator */

function fmtDur116(mins: number): string {
  if (!Number.isFinite(mins)) return '—';
  const neg = mins < 0;
  const totalSec = Math.round(Math.abs(mins) * 60);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const parts = d ? [d + 'd', h + 'h', m + 'min'] : h ? [h + 'h', m + 'min'] : [m + ' min', s + ' sec'];
  return (neg ? '-' : '') + parts.join(' ');
}

function ErrorBudgetTool() {
  const [slo, setSlo] = useState(99.9);
  const [windowDays, setWindowDays] = useState(30);
  const [daysIn, setDaysIn] = useState(12);
  const [mode, setMode] = useState('downtime');
  const [downtime, setDowntime] = useState(22);
  const [failed, setFailed] = useState(4200);
  const [totalReq, setTotalReq] = useState(2400000);
  const r = useMemo(() => {
    const allowedShare = Math.max(0, 1 - Math.min(100, Math.max(0, slo)) / 100);
    const win = Math.max(1, windowDays || 30);
    const into = Math.min(win, Math.max(0.01, daysIn || win));
    const allowedMins = allowedShare * win * 1440;
    let usedShare: number; let badShare: number; let leftMins: number; let usedLabel: string;
    if (mode === 'requests') {
      badShare = totalReq > 0 ? Math.max(0, failed) / totalReq : 0;
      const projectedTotal = totalReq * (win / into);
      const allowedReq = allowedShare * projectedTotal;
      usedShare = allowedReq > 0 ? Math.max(0, failed) / allowedReq : 0;
      leftMins = allowedMins * (1 - usedShare);
      usedLabel = Math.max(0, failed).toLocaleString('en-US') + ' failed of ' + Math.max(0, totalReq).toLocaleString('en-US') + ' requests';
    } else {
      badShare = Math.max(0, downtime) / (into * 1440);
      usedShare = allowedMins > 0 ? Math.max(0, downtime) / allowedMins : 0;
      leftMins = allowedMins - Math.max(0, downtime);
      usedLabel = fmtDur116(Math.max(0, downtime)) + ' of downtime';
    }
    const burn = allowedShare > 0 ? badShare / allowedShare : 0;
    const pacePerDay = usedShare / into;
    const runsOutIn = pacePerDay > 0 ? Math.max(0, 1 - usedShare) / pacePerDay : Infinity;
    const stamp = usedShare >= 1 ? 'Budget spent' : burn > 2 ? 'Burning very fast' : burn > 1 ? 'Burning fast' : burn > 0.5 ? 'On track' : 'Comfortable';
    return { allowedShare, win, into, allowedMins, usedShare, badShare, leftMins, burn, runsOutIn, stamp, usedLabel };
  }, [slo, windowDays, daysIn, mode, downtime, failed, totalReq]);
  const summary = `Error budget: ${slo}% SLO over ${r.win} days allows ${fmtDur116(r.allowedMins)} of downtime. After ${r.into} days, ${r.usedLabel} has used ${(r.usedShare * 100).toFixed(0)}% of the budget; burn rate ${r.burn.toFixed(2)}x. ${r.usedShare >= 1 ? 'The budget is spent.' : Number.isFinite(r.runsOutIn) ? 'At this pace it runs out in ' + r.runsOutIn.toFixed(1) + ' days.' : 'Nothing spent yet.'}`;
  const preset = (s: number, w: number, d: number, m: string, down: number, f: number, t: number) => { setSlo(s); setWindowDays(w); setDaysIn(d); setMode(m); setDowntime(down); setFailed(f); setTotalReq(t); };
  return (
    <div className="space-y-4">
      <p className="text-sm">How much unreliability can you still afford this window? Enter your SLO and what has gone wrong so far, in minutes of downtime or failed requests.</p>
      <p className="text-sm" role="status"><strong>{r.stamp} — error budget left {fmtDur116(Math.max(0, r.leftMins))}.</strong> At {slo}% over {r.win} days you can be down {fmtDur116(r.allowedMins)}. After {r.into} days you have used {(r.usedShare * 100).toFixed(0)}% of the budget{Number.isFinite(r.runsOutIn) && r.usedShare < 1 ? `; at this pace it runs out in ${r.runsOutIn.toFixed(1)} days, with ${(r.win - r.into).toFixed(0)} days of the window still to go` : ''}.</p>
      <StatCards items={[
        ['Allowed downtime', fmtDur116(r.allowedMins) + ' per ' + r.win + ' days'],
        ['Budget used', (r.usedShare * 100).toFixed(0) + '%'],
        ['Window passed', ((r.into / r.win) * 100).toFixed(0) + '% (' + r.into + ' of ' + r.win + ' days)'],
        ['Burn rate', r.burn.toFixed(2) + 'x'],
        ['Runs out in', r.usedShare >= 1 ? 'Already spent' : Number.isFinite(r.runsOutIn) ? r.runsOutIn.toFixed(1) + ' days' : '—'],
        ['Bad share so far', (r.badShare * 100).toFixed(3) + '%'],
      ]} />
      <div>
        <p className="mb-1.5 text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Budget spent against time passed</p>
        <div className="space-y-2" role="img" aria-label={`Budget used ${(r.usedShare * 100).toFixed(0)} percent, window passed ${((r.into / r.win) * 100).toFixed(0)} percent`}>
          <div className="flex items-center gap-2 text-sm"><span className="w-32">Budget used</span><div className="h-4 flex-1 rounded bg-[#e6e7ea] dark:bg-[#323238]"><div className="h-4 rounded bg-[#d64545]" style={{ width: Math.min(100, r.usedShare * 100) + '%' }} /></div><span className="tabular-nums">{(r.usedShare * 100).toFixed(0)}%</span></div>
          <div className="flex items-center gap-2 text-sm"><span className="w-32">Window passed</span><div className="h-4 flex-1 rounded bg-[#e6e7ea] dark:bg-[#323238]"><div className="h-4 rounded bg-[#2b8bf2]" style={{ width: Math.min(100, (r.into / r.win) * 100) + '%' }} /></div><span className="tabular-nums">{((r.into / r.win) * 100).toFixed(0)}%</span></div>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="SLO target (%)"><input type="number" min={0} max={100} step="any" className={inputCls} value={slo} onChange={(e) => parseNum(e.target.value, setSlo)} /></Field>
        <Field label="SLO window">
          <select className={inputCls} value={windowDays} onChange={(e) => setWindowDays(parseFloat(e.target.value))}>
            <option value={7}>7 days</option><option value={28}>28 days (rolling 4 weeks)</option><option value={30}>30 days</option><option value={90}>Quarter (90 days)</option>
          </select>
        </Field>
        <Field label="Days into the window"><input type="number" min={0} step="any" className={inputCls} value={daysIn} onChange={(e) => parseNum(e.target.value, setDaysIn)} /></Field>
        <Field label="Count bad events as">
          <select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="downtime">Minutes of downtime</option>
            <option value="requests">Failed requests out of total</option>
          </select>
        </Field>
        {mode === 'downtime'
          ? <Field label="Downtime so far (minutes, all incidents added up)"><input type="number" min={0} step="any" className={inputCls} value={downtime} onChange={(e) => parseNum(e.target.value, setDowntime)} /></Field>
          : <>
              <Field label="Failed requests so far"><input type="number" min={0} className={inputCls} value={failed} onChange={(e) => parseNum(e.target.value, setFailed)} /></Field>
              <Field label="Total requests so far"><input type="number" min={0} className={inputCls} value={totalReq} onChange={(e) => parseNum(e.target.value, setTotalReq)} /></Field>
            </>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Burn rate</th><th className="py-2 pr-3">Whole budget gone in</th><th className="py-2 pr-3">Spent per hour</th><th className="py-2">Spent per day</th></tr></thead>
          <tbody>
            {[r.burn, 1, 2, 6, 14.4].map((b, i) => (
              <tr key={i} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-1.5 pr-3">{b.toFixed(2).replace(/\.?0+$/, '')}x{i === 0 ? ' (yours)' : ''}</td>
                <td className="py-1.5 pr-3">{b > 0 ? (r.win / b).toFixed(1) + ' days' : '—'}</td>
                <td className="py-1.5 pr-3">{(b / (r.win * 24) * 100).toFixed(2)}%</td>
                <td className="py-1.5">{(b / r.win * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset(99.9, 30, 12, 'downtime', 22, 4200, 2400000)}>Example: mid-month check</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset(99.95, 28, 14, 'requests', 0, 9000, 12000000)}>Example: API requests</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset(99.9, 90, 45, 'downtime', 18, 0, 0)}>Example: quiet quarter</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset(99.9, 30, 3, 'downtime', 95, 0, 0)}>Example: big outage</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">The error budget is 1 minus the SLO. Burn rate is your bad share so far divided by the allowed share: at 1x the budget lasts exactly to the end of the window, at 2x it is gone halfway. Common alerts from Google's SRE workbook: page someone at 14.4x over 1 hour (2% of a 30-day budget) or 6x over 6 hours (5%), and open a ticket at 1x over 3 days (10%). Request counts are projected over the window from the traffic so far. Everything stays in this browser.</p>
    </div>
  );
}

/* ESOP Pool Sizer */

interface EsopRow116 { name: string; hires: number; grant: number; unit: string }
const ESOP_DEFAULT: EsopRow116[] = [
  { name: 'Head of engineering', hires: 1, grant: 1, unit: 'pct' },
  { name: 'Senior engineer', hires: 3, grant: 0.4, unit: 'pct' },
  { name: 'Engineer', hires: 4, grant: 0.2, unit: 'pct' },
  { name: 'Designer', hires: 1, grant: 0.25, unit: 'pct' },
  { name: 'Sales', hires: 2, grant: 0.15, unit: 'pct' },
];

function EsopTool() {
  const [fd, setFd] = useState(10000000);
  const [poolLeft, setPoolLeft] = useState(300000);
  const [bufferPct, setBufferPct] = useState(20);
  const [rows, setRows] = useState<EsopRow116[]>(ESOP_DEFAULT);
  const r = useMemo(() => {
    const fdSafe = Math.max(1, fd || 1);
    const calc = rows.map((row) => {
      const perHire = row.unit === 'pct' ? (Math.max(0, row.grant) / 100) * fdSafe : Math.max(0, row.grant);
      return { ...row, perHire, options: perHire * Math.max(0, row.hires) };
    });
    const planOptions = calc.reduce((a, x) => a + x.options, 0);
    const buffer = planOptions * (Math.max(0, bufferPct) / 100);
    const needed = planOptions + buffer;
    const hires = calc.reduce((a, x) => a + Math.max(0, x.hires), 0);
    const shortfall = needed - Math.max(0, poolLeft);
    const poolAfterPct = shortfall > 0
      ? ((Math.max(0, poolLeft) + shortfall) / (fdSafe + shortfall)) * 100
      : (Math.max(0, poolLeft) / fdSafe) * 100;
    return { fdSafe, calc, planOptions, buffer, needed, hires, shortfall, poolAfterPct };
  }, [fd, poolLeft, bufferPct, rows]);
  const num = (n: number) => Math.round(n).toLocaleString('en-US');
  const pct = (n: number) => (n / r.fdSafe * 100).toFixed(2).replace(/\.?0+$/, '') + '%';
  const csv = ['Level,Hires,Grant each,Unit,Options,% of fully diluted',
    ...r.calc.map((x) => [x.name, x.hires, x.grant, x.unit === 'pct' ? '%' : 'shares', Math.round(x.options), (x.options / r.fdSafe * 100).toFixed(3)].join(',')),
    ['Buffer', '', bufferPct, '%', Math.round(r.buffer), (r.buffer / r.fdSafe * 100).toFixed(3)].join(','),
    ['Total', r.hires, '', '', Math.round(r.needed), (r.needed / r.fdSafe * 100).toFixed(3)].join(',')].join('\n');
  const summary = `Option pool: ${r.hires} hires need ${num(r.planOptions)} options, ${num(r.needed)} with a ${bufferPct}% buffer (${pct(r.needed)} of today's fully diluted shares). The pool has ${num(poolLeft)} left, so it is ${r.shortfall > 0 ? num(r.shortfall) + ' options short; adding them takes the pool to ' + r.poolAfterPct.toFixed(2) + '% of the company' : num(-r.shortfall) + ' options more than the plan needs'}.`;
  const setRow = (i: number, patch: Partial<EsopRow116>) => setRows(rows.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <div className="space-y-4">
      <p className="text-sm">Size your employee option pool from the people you actually plan to hire, not from a round number. List each role with its grant, add a buffer, and compare with what is left in the pool.</p>
      <p className="text-sm" role="status"><strong>{r.shortfall > 0 ? 'Pool is short' : 'Pool covers the plan'} — options the plan needs: {num(r.needed)}.</strong> {r.hires} hires need {num(r.planOptions)} options, {num(r.needed)} with a {bufferPct}% buffer: {pct(r.needed)} of today's fully diluted shares. The pool has {num(poolLeft)} left{r.shortfall > 0 ? `, so it is ${num(r.shortfall)} options short. Adding them takes the pool to ${r.poolAfterPct.toFixed(2)}% of the company.` : `, ${num(-r.shortfall)} more than the plan needs.`}</p>
      <StatCards items={[
        ['Pool needed', pct(r.needed) + ' of fully diluted'],
        ['Left in the pool today', num(poolLeft) + ' (' + pct(Math.max(0, poolLeft)) + ')'],
        [r.shortfall > 0 ? 'Shortfall' : 'Surplus', num(Math.abs(r.shortfall)) + ' options'],
        ['Pool after a top-up', r.poolAfterPct.toFixed(2) + '%'],
        ['Hires in the plan', String(r.hires)],
        ['Buffer', num(r.buffer) + ' options'],
      ]} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Fully diluted shares today"><input type="number" min={1} className={inputCls} value={fd} onChange={(e) => parseNum(e.target.value, setFd)} /></Field>
        <Field label="Options left in the pool (not yet granted)"><input type="number" min={0} className={inputCls} value={poolLeft} onChange={(e) => parseNum(e.target.value, setPoolLeft)} /></Field>
        <Field label="Refresh and buffer (% on top of the plan)"><input type="number" min={0} step="any" className={inputCls} value={bufferPct} onChange={(e) => parseNum(e.target.value, setBufferPct)} /></Field>
      </div>
      <div className="space-y-3">
        <p className="text-sm font-semibold">Hiring plan — one row per role or level. A grant in % is a % of today's fully diluted shares.</p>
        {rows.map((row, i) => (
          <div key={i} className="grid gap-2 rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238] sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
            <Field label="Role or level"><input className={inputCls} value={row.name} onChange={(e) => setRow(i, { name: e.target.value })} /></Field>
            <Field label="Hires"><input type="number" min={0} className={inputCls} value={row.hires} onChange={(e) => parseNum(e.target.value, (n) => setRow(i, { hires: n }))} /></Field>
            <Field label="Grant each"><input type="number" min={0} step="any" className={inputCls} value={row.grant} onChange={(e) => parseNum(e.target.value, (n) => setRow(i, { grant: n }))} /></Field>
            <Field label="Grant unit">
              <select className={inputCls} value={row.unit} onChange={(e) => setRow(i, { unit: e.target.value })}>
                <option value="pct">% of fully diluted</option>
                <option value="shares">Shares</option>
              </select>
            </Field>
            <div className="flex items-end"><button type="button" className="btn-secondary min-h-[44px]" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={'Remove ' + row.name}>Remove</button></div>
          </div>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setRows([...rows, { name: 'New role', hires: 1, grant: 0.1, unit: 'pct' }])}>Add a role</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Level</th><th className="py-2 pr-3">Hires</th><th className="py-2 pr-3">Per hire</th><th className="py-2 pr-3">Per hire %</th><th className="py-2 pr-3">Options</th><th className="py-2">% of fully diluted</th></tr></thead>
          <tbody>
            {r.calc.map((x, i) => (
              <tr key={i} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-1.5 pr-3">{x.name}</td><td className="py-1.5 pr-3">{x.hires}</td>
                <td className="py-1.5 pr-3">{num(x.perHire)}</td><td className="py-1.5 pr-3">{pct(x.perHire)}</td>
                <td className="py-1.5 pr-3">{num(x.options)}</td><td className="py-1.5">{pct(x.options)}</td>
              </tr>
            ))}
            <tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><td className="py-1.5 pr-3">Buffer</td><td className="py-1.5 pr-3">—</td><td className="py-1.5 pr-3">—</td><td className="py-1.5 pr-3">—</td><td className="py-1.5 pr-3">{num(r.buffer)}</td><td className="py-1.5">{pct(r.buffer)}</td></tr>
            <tr className="font-semibold"><td className="py-1.5 pr-3">Total</td><td className="py-1.5 pr-3">{r.hires}</td><td className="py-1.5 pr-3">—</td><td className="py-1.5 pr-3">—</td><td className="py-1.5 pr-3">{num(r.needed)}</td><td className="py-1.5">{pct(r.needed)}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <DlBtn text={csv} filename="esop-pool-plan.csv" label="Download CSV" type="text/csv" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setFd(10000000); setPoolLeft(300000); setBufferPct(20); setRows(ESOP_DEFAULT); }}>Example: seed hiring plan</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setFd(25000000); setPoolLeft(1200000); setBufferPct(25); setRows([{ name: 'VP Sales', hires: 1, grant: 0.8, unit: 'pct' }, { name: 'Senior engineer', hires: 6, grant: 0.25, unit: 'pct' }, { name: 'Engineer', hires: 10, grant: 0.1, unit: 'pct' }, { name: 'Account executive', hires: 8, grant: 0.06, unit: 'pct' }]); }}>Example: Series A plan</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setFd(8000000); setPoolLeft(500000); setBufferPct(15); setRows([{ name: 'Lead engineer', hires: 2, grant: 60000, unit: 'shares' }, { name: 'Engineer', hires: 5, grant: 20000, unit: 'shares' }, { name: 'Designer', hires: 2, grant: 15000, unit: 'shares' }]); }}>Example: grants in shares</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">A pool of 10 to 20% of the company is a common rule of thumb, not a rule: a pool sized to a real hiring plan is easier to defend, and every extra option dilutes someone. Who pays for a new pool depends on when it is created — before a round's money, only existing holders pay. The buffer covers refresh grants, promotions and hires you have not planned yet, and a top-up adds new options to the share count. An estimate, not legal or financial advice. Everything stays in this browser.</p>
    </div>
  );
}

/* EU VAT Number Format Checker */

interface VatRule116 { name: string; pattern: RegExp; shape: string; checkName: string; check?: (body: string) => boolean | null }
const digs116 = (s: string) => s.split('').map((c) => parseInt(c, 10));
const wsum116 = (s: string, w: number[]) => digs116(s).reduce((a, c, i) => a + c * (w[i] || 0), 0);
function iso7064_116(s: string): boolean {
  let p = 10;
  for (const c of digs116(s.slice(0, -1))) { let x = (c + p) % 10; if (x === 0) x = 10; p = (2 * x) % 11; }
  return (11 - p) % 10 === parseInt(s.slice(-1), 10);
}
const VAT_RULES: Record<string, VatRule116> = {
  AT: { name: 'Austria', pattern: /^U\d{8}$/, shape: 'U + 8 digits', checkName: 'format only here' },
  BE: { name: 'Belgium', pattern: /^[01]\d{9}$/, shape: '10 digits, starting with 0 or 1', checkName: 'mod 97', check: (b) => 97 - (parseInt(b.slice(0, 8), 10) % 97) === parseInt(b.slice(8), 10) },
  BG: { name: 'Bulgaria', pattern: /^\d{9,10}$/, shape: '9 or 10 digits', checkName: '9-digit numbers only', check: (b) => { if (b.length !== 9) return null; let s = wsum116(b.slice(0, 8), [1, 2, 3, 4, 5, 6, 7, 8]) % 11; if (s === 10) s = wsum116(b.slice(0, 8), [3, 4, 5, 6, 7, 8, 9, 10]) % 11; return s !== 10 && s === parseInt(b[8], 10); } },
  CY: { name: 'Cyprus', pattern: /^\d{8}[A-Z]$/, shape: '8 digits + 1 letter', checkName: 'format only here' },
  CZ: { name: 'Czechia', pattern: /^\d{8,10}$/, shape: '8, 9 or 10 digits', checkName: '8-digit numbers only', check: (b) => b.length !== 8 ? null : (11 - (wsum116(b.slice(0, 7), [8, 7, 6, 5, 4, 3, 2]) % 11)) % 10 === parseInt(b[7], 10) },
  DE: { name: 'Germany', pattern: /^\d{9}$/, shape: '9 digits', checkName: 'ISO 7064 mod 11,10', check: iso7064_116 },
  DK: { name: 'Denmark', pattern: /^\d{8}$/, shape: '8 digits', checkName: 'mod 11', check: (b) => wsum116(b, [2, 7, 6, 5, 4, 3, 2, 1]) % 11 === 0 },
  EE: { name: 'Estonia', pattern: /^10\d{7}$/, shape: '9 digits, starting with 10', checkName: 'check digit', check: (b) => (10 - (wsum116(b.slice(0, 8), [3, 7, 1, 3, 7, 1, 3, 7]) % 10)) % 10 === parseInt(b[8], 10) },
  EL: { name: 'Greece', pattern: /^\d{9}$/, shape: '9 digits', checkName: 'check digit', check: (b) => (wsum116(b.slice(0, 8), [256, 128, 64, 32, 16, 8, 4, 2]) % 11) % 10 === parseInt(b[8], 10) },
  ES: { name: 'Spain', pattern: /^[A-Z0-9]\d{7}[A-Z0-9]$/, shape: 'a letter or digit, 7 digits, a letter or digit', checkName: 'check character', check: (b) => {
    const s = digs116(b.slice(1, 8)).reduce((a, c, i) => { const v = c * (i % 2 ? 1 : 2); return a + Math.floor(v / 10) + (v % 10); }, 0);
    const d = (10 - (s % 10)) % 10;
    const letter = 'JABCDEFGHI'[d];
    if ('ABEH'.includes(b[0])) return b[8] === String(d);
    if ('KLMNPQS'.includes(b[0])) return b[8] === letter;
    return b[8] === String(d) || b[8] === letter;
  } },
  FI: { name: 'Finland', pattern: /^\d{8}$/, shape: '8 digits', checkName: 'mod 11', check: (b) => { const c = 11 - (wsum116(b.slice(0, 7), [7, 9, 10, 5, 8, 4, 2]) % 11); return c !== 10 && c % 11 === parseInt(b[7], 10); } },
  FR: { name: 'France', pattern: /^[A-Z0-9]{2}\d{9}$/, shape: '2 characters + 9-digit SIREN', checkName: 'numeric keys only', check: (b) => /^\d{2}$/.test(b.slice(0, 2)) ? (12 + 3 * (parseInt(b.slice(2), 10) % 97)) % 97 === parseInt(b.slice(0, 2), 10) : null },
  HR: { name: 'Croatia', pattern: /^\d{11}$/, shape: '11 digits', checkName: 'ISO 7064 mod 11,10', check: iso7064_116 },
  HU: { name: 'Hungary', pattern: /^\d{8}$/, shape: '8 digits', checkName: 'check digit', check: (b) => (10 - (wsum116(b.slice(0, 7), [9, 7, 3, 1, 9, 7, 3]) % 10)) % 10 === parseInt(b[7], 10) },
  IE: { name: 'Ireland', pattern: /^(\d{7}[A-Z]{1,2}|\d[A-Z]\d{5}[A-Z])$/, shape: '7 digits + 1 or 2 letters (or the old style)', checkName: 'check letter', check: (b) => {
    if (!/^\d{7}/.test(b)) return null;
    let s = wsum116(b.slice(0, 7), [8, 7, 6, 5, 4, 3, 2]);
    if (b.length === 9) s += 9 * (b.charCodeAt(8) - 64);
    const idx = s % 23;
    return b[7] === (idx === 0 ? 'W' : String.fromCharCode(64 + idx));
  } },
  IT: { name: 'Italy', pattern: /^\d{11}$/, shape: '11 digits', checkName: 'Luhn check digit', check: (b) => {
    let s = 0;
    digs116(b.slice(0, 10)).forEach((c, i) => { if (i % 2 === 0) s += c; else { const v = c * 2; s += v > 9 ? v - 9 : v; } });
    return (10 - (s % 10)) % 10 === parseInt(b[10], 10);
  } },
  LT: { name: 'Lithuania', pattern: /^(\d{9}|\d{12})$/, shape: '9 or 12 digits', checkName: 'check digit', check: (b) => {
    if (b.length !== 9) return null;
    let s = wsum116(b.slice(0, 8), [1, 2, 3, 4, 5, 6, 7, 8]) % 11;
    if (s === 10) s = wsum116(b.slice(0, 8), [3, 4, 5, 6, 7, 8, 9, 1]) % 11;
    return (s === 10 ? 0 : s) === parseInt(b[8], 10);
  } },
  LU: { name: 'Luxembourg', pattern: /^\d{8}$/, shape: '8 digits', checkName: 'mod 89', check: (b) => parseInt(b.slice(0, 6), 10) % 89 === parseInt(b.slice(6), 10) },
  LV: { name: 'Latvia', pattern: /^\d{11}$/, shape: '11 digits', checkName: 'format only here' },
  MT: { name: 'Malta', pattern: /^\d{8}$/, shape: '8 digits', checkName: 'format only here' },
  NL: { name: 'Netherlands', pattern: /^\d{9}B\d{2}$/, shape: '9 digits, B, 2 digits', checkName: '11-test', check: (b) => (wsum116(b.slice(0, 8), [9, 8, 7, 6, 5, 4, 3, 2]) - parseInt(b[8], 10)) % 11 === 0 },
  PL: { name: 'Poland', pattern: /^\d{10}$/, shape: '10 digits', checkName: 'check digit', check: (b) => wsum116(b.slice(0, 9), [6, 5, 7, 2, 3, 4, 5, 6, 7]) % 11 === parseInt(b[9], 10) },
  PT: { name: 'Portugal', pattern: /^\d{9}$/, shape: '9 digits', checkName: 'check digit', check: (b) => { let c = 11 - (wsum116(b.slice(0, 8), [9, 8, 7, 6, 5, 4, 3, 2]) % 11); if (c > 9) c = 0; return c === parseInt(b[8], 10); } },
  RO: { name: 'Romania', pattern: /^\d{2,10}$/, shape: '2 to 10 digits', checkName: 'format only here' },
  SE: { name: 'Sweden', pattern: /^\d{10}01$/, shape: '10 digits + 01', checkName: 'Luhn check digit', check: (b) => {
    let s = 0;
    digs116(b.slice(0, 9)).forEach((c, i) => { const v = i % 2 === 0 ? c * 2 : c; s += Math.floor(v / 10) + (v % 10); });
    return (10 - (s % 10)) % 10 === parseInt(b[9], 10);
  } },
  SI: { name: 'Slovenia', pattern: /^\d{8}$/, shape: '8 digits', checkName: 'check digit', check: (b) => { const c = 11 - (wsum116(b.slice(0, 7), [8, 7, 6, 5, 4, 3, 2]) % 11); return c !== 10 && c % 11 === parseInt(b[7], 10); } },
  SK: { name: 'Slovakia', pattern: /^\d{10}$/, shape: '10 digits', checkName: 'divisible by 11', check: (b) => parseInt(b, 10) % 11 === 0 },
  XI: { name: 'Northern Ireland', pattern: /^\d{9}$/, shape: '9 digits', checkName: 'mod 97', check: (b) => { const s = wsum116(b.slice(0, 7), [8, 7, 6, 5, 4, 3, 2]); const c = parseInt(b.slice(7), 10); return 97 - (s % 97) === c || 97 - ((s + 55) % 97) === c; } },
};
const VAT_SAMPLE = ['DE 284 719 353', 'FR27284719352', 'NL827419351B01', 'ESB85742138', 'IT02847130453', 'BE 0471.829.576', 'PL 527-418-39-61', 'IE8274139SA', 'SE556827419401', 'XI827419317', 'FRXK284719352', 'ATU48271534', 'GR804715293', 'DK3172946', 'GB284719352', '284719353'].join('\n');

function checkVat116(raw: string, fallback: string) {
  const typed = raw.trim();
  const compact = typed.toUpperCase().replace(/[\s.\-]/g, '');
  let prefix = compact.slice(0, 2);
  let body = compact.slice(2);
  let note = '';
  if (!/^[A-Z]{2}/.test(compact)) {
    if (fallback && VAT_RULES[fallback]) { prefix = fallback; body = compact; note = 'No prefix typed; checked as ' + fallback + '.'; }
    else return { typed, normalized: compact, country: '', status: 'Wrong format', detail: 'No country prefix. Start with the two letters of the country, like DE or FR, or choose a default country.' };
  }
  if (prefix === 'GR') { prefix = 'EL'; note = 'Greece uses the prefix EL for VAT, not GR.'; }
  if (prefix === 'GB') return { typed, normalized: compact, country: 'United Kingdom', status: 'Wrong format', detail: 'GB numbers are UK VAT numbers. They are not in the EU system since 2021 (Northern Ireland traders use XI); HMRC checks them.' };
  const rule = VAT_RULES[prefix];
  if (!rule) return { typed, normalized: compact, country: '', status: 'Wrong format', detail: prefix + ' is not an EU VAT prefix.' };
  if (!rule.pattern.test(body)) return { typed, normalized: prefix + body, country: rule.name, status: 'Wrong format', detail: 'Expected ' + rule.shape + ' after ' + prefix + ', got ' + body + '.' + (note ? ' ' + note : '') };
  const chk = rule.check ? rule.check(body) : null;
  if (chk === false) return { typed, normalized: prefix + body, country: rule.name, status: 'Wrong check digit', detail: 'The check digit does not match: a typo, or not a real number.' + (note ? ' ' + note : '') };
  if (chk === null) return { typed, normalized: prefix + body, country: rule.name, status: 'Format only', detail: 'Format only: this kind of number has no check digit test here.' + (note ? ' ' + note : '') };
  return { typed, normalized: prefix + body, country: rule.name, status: 'Check digit OK', detail: note };
}

function VatTool() {
  const [text, setText] = useState(VAT_SAMPLE);
  const [fallback, setFallback] = useState('');
  const results = useMemo(() => text.split('\n').filter((l) => l.trim()).map((l) => checkVat116(l, fallback)), [text, fallback]);
  const formatOk = results.filter((x) => x.status !== 'Wrong format').length;
  const checkOk = results.filter((x) => x.status === 'Check digit OK').length;
  const formatOnly = results.filter((x) => x.status === 'Format only').length;
  const toFix = results.filter((x) => x.status === 'Wrong format' || x.status === 'Wrong check digit').length;
  const csv = ['Typed,Normalized,Country,Status,Detail', ...results.map((x) => [x.typed, x.normalized, x.country, x.status, '"' + x.detail.replace(/"/g, '""') + '"'].join(','))].join('\n');
  const good = results.filter((x) => x.status === 'Check digit OK' || x.status === 'Format only').map((x) => x.normalized).join('\n');
  return (
    <div className="space-y-4">
      <p className="text-sm">Paste a list of EU VAT numbers and see which ones have the right shape for their country and, where the rule is known, a correct check digit. It runs offline: it says whether a number could exist, not whether it is registered.</p>
      <p className="text-sm" role="status"><strong>{toFix} to fix.</strong> {toFix} of {results.length} numbers have a wrong format, a wrong check digit or no EU prefix. Each one says why below.</p>
      <StatCards items={[
        ['Numbers', String(results.length)],
        ['Format OK', String(formatOk)],
        ['Check digit OK', String(checkOk) + (formatOnly ? ' (+' + formatOnly + ' format only)' : '')],
        ['To fix', String(toFix)],
      ]} />
      <Field label="VAT numbers — one per line, with or without spaces, dots and dashes">
        <textarea className="input-field w-full font-mono text-sm" rows={12} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      </Field>
      <Field label="Country when the prefix is missing">
        <select className={inputCls} value={fallback} onChange={(e) => setFallback(e.target.value)}>
          <option value="">None: flag numbers without a prefix</option>
          {Object.entries(VAT_RULES).map(([code, rule]) => <option key={code} value={code}>{code} {rule.name}</option>)}
        </select>
      </Field>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setText(VAT_SAMPLE)}>Load the sample list</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setText('')}>Clear</button>
        <CopyBtn text={good} label="Copy the good ones" />
        <DlBtn text={csv} filename="vat-numbers-checked.csv" label="Download CSV" type="text/csv" />
      </div>
      <p className="text-sm"><strong>A valid format is not a registration.</strong> This page only checks the shape of each number and its check digit. Whether a business is really registered for VAT, and under which name, is answered by the EU's VIES service. This page never contacts it, and no number is sent anywhere.</p>
      <ol className="space-y-2">
        {results.map((x, i) => (
          <li key={i} className="rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
            <p className="text-sm"><span className="text-[#7b7f8a]">{i + 1}.</span> <strong className="font-mono">{x.normalized}</strong>{x.country ? ' — ' + x.country : ''} · <strong>{x.status}</strong>{x.typed.replace(/[\s.\-]/g, '').toUpperCase() !== x.normalized ? ' · typed ' + x.typed : ''}</p>
            {x.detail && <p className="mt-1 text-sm text-[#4b505c] dark:text-[#b4b6be]">{x.detail}</p>}
          </li>
        ))}
      </ol>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Prefix</th><th className="py-2 pr-3">Country</th><th className="py-2 pr-3">After the prefix</th><th className="py-2">Check</th></tr></thead>
          <tbody>
            {Object.entries(VAT_RULES).map(([code, rule]) => (
              <tr key={code} className="border-b border-[#e6e7ea] dark:border-[#323238]"><td className="py-1.5 pr-3 font-mono">{code}</td><td className="py-1.5 pr-3">{rule.name}</td><td className="py-1.5 pr-3">{rule.shape}</td><td className="py-1.5">{rule.checkName}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* Exit Waterfall Calculator */

interface WfClass116 { name: string; shares: number; invested: number; multiple: number; rank: number; kind: string; cap: number }
const WF_DEFAULT: WfClass116[] = [
  { name: 'Series B', shares: 3000000, invested: 15000000, multiple: 1, rank: 1, kind: 'nonpart', cap: 0 },
  { name: 'Series A', shares: 4000000, invested: 6000000, multiple: 1, rank: 2, kind: 'nonpart', cap: 0 },
];

function waterfall116(exit: number, debt: number, feePct: number, classes: WfClass116[], commonShares: number, options: number, strike: number) {
  const fees = Math.max(0, exit) * (Math.max(0, feePct) / 100);
  const net = Math.max(0, exit - fees - Math.max(0, debt));
  const prefs = classes.map((c) => Math.max(0, c.invested) * Math.max(0, c.multiple));
  const choosers = classes.map((c, i) => (c.kind === 'nonpart' || (c.kind === 'part' && c.cap > 0) ? i : -1)).filter((i) => i >= 0);

  const payoutFor = (converted: Set<number>) => {
    const gets = classes.map(() => 0);
    let remaining = net;
    const ranks = [...new Set(classes.map((c) => c.rank))].sort((a, b) => a - b);
    for (const rank of ranks) {
      const idx = classes.map((c, i) => i).filter((i) => classes[i].rank === rank && !converted.has(i));
      const owed = idx.reduce((a, i) => a + prefs[i], 0);
      if (owed <= 0 || remaining <= 0) continue;
      const pay = Math.min(remaining, owed);
      for (const i of idx) gets[i] += (prefs[i] / owed) * pay;
      remaining -= pay;
    }
    // Residual shared per share: common + converted + participating (uncapped or capped) + in-money options.
    let residual = remaining;
    let commonGet = 0;
    let optionsGet = 0;
    let perShare = 0;
    const partIdx = classes.map((c, i) => i).filter((i) => !converted.has(i) && classes[i].kind === 'part');
    const convIdx = [...converted];
    const cappedAt = new Map<number, number>();
    for (let iter = 0; iter < 12; iter++) {
      const activePart = partIdx.filter((i) => !cappedAt.has(i));
      const shareBase = Math.max(0, commonShares)
        + convIdx.reduce((a, i) => a + Math.max(0, classes[i].shares), 0)
        + activePart.reduce((a, i) => a + Math.max(0, classes[i].shares), 0);
      const cappedTotal = [...cappedAt.values()].reduce((a, b) => a + b, 0);
      const pool = residual - cappedTotal;
      // Options exercise only if a share is worth more than the strike.
      let ps = shareBase + Math.max(0, options) > 0 ? (pool + Math.max(0, options) * Math.max(0, strike)) / (shareBase + Math.max(0, options)) : 0;
      let optIn = options > 0 && ps > strike;
      if (!optIn) ps = shareBase > 0 ? pool / shareBase : 0;
      perShare = Math.max(0, ps);
      let newlyCapped = false;
      for (const i of activePart) {
        if (classes[i].cap > 0) {
          const capTotal = classes[i].cap * Math.max(0, classes[i].invested);
          const wouldGet = gets[i] + perShare * Math.max(0, classes[i].shares);
          if (wouldGet > capTotal) { cappedAt.set(i, Math.max(0, capTotal - gets[i])); newlyCapped = true; }
        }
      }
      if (!newlyCapped) {
        commonGet = perShare * Math.max(0, commonShares);
        optionsGet = optIn ? (perShare - Math.max(0, strike)) * Math.max(0, options) : 0;
        for (const i of convIdx) gets[i] = perShare * Math.max(0, classes[i].shares);
        for (const i of partIdx) gets[i] += cappedAt.has(i) ? cappedAt.get(i)! : perShare * Math.max(0, classes[i].shares);
        break;
      }
    }
    return { gets, commonGet, optionsGet, perShare };
  };

  // Solve conversion choices together: a set where no chooser gains by flipping.
  let best: { converted: Set<number>; out: ReturnType<typeof payoutFor> } | null = null;
  const subsets = 1 << Math.min(choosers.length, 10);
  for (let mask = 0; mask < subsets && !best; mask++) {
    const converted = new Set(choosers.filter((_, j) => (mask >> j) & 1));
    const out = payoutFor(converted);
    let stable = true;
    for (const i of choosers) {
      const flipped = new Set(converted);
      if (flipped.has(i)) flipped.delete(i); else flipped.add(i);
      if (payoutFor(flipped).gets[i] > out.gets[i] + 1) { stable = false; break; }
    }
    if (stable) best = { converted, out };
  }
  if (!best) {
    const converted = new Set<number>();
    best = { converted, out: payoutFor(converted) };
  }
  return { fees, net, prefs, converted: best.converted, ...best.out };
}

function WaterfallTool() {
  const [exit, setExit] = useState(60000000);
  const [debt, setDebt] = useState(0);
  const [feePct, setFeePct] = useState(3);
  const [classes, setClasses] = useState<WfClass116[]>(WF_DEFAULT);
  const [commonShares, setCommonShares] = useState(10000000);
  const [options, setOptions] = useState(2000000);
  const [strike, setStrike] = useState(0.5);
  const [cur, setCur] = useState('$');
  const r = useMemo(() => waterfall116(exit, debt, feePct, classes, commonShares, options, strike), [exit, debt, feePct, classes, commonShares, options, strike]);
  const totalShares = commonShares + options + classes.reduce((a, c) => a + Math.max(0, c.shares), 0);
  const prefStack = r.prefs.reduce((a, b) => a + b, 0);
  const commonZeroBelow = prefStack + Math.max(0, debt) > 0 && feePct < 100 ? (prefStack + Math.max(0, debt)) / (1 - Math.max(0, feePct) / 100) : 0;
  const fmtM = (n: number) => cur + Math.round(n).toLocaleString('en-US');
  const short = (n: number) => Math.abs(n) >= 1e6 ? cur + (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : Math.abs(n) >= 1e3 ? cur + (n / 1e3).toFixed(0) + 'K' : fmtM(n);
  const convertedNames = classes.filter((_, i) => r.converted.has(i)).map((c) => c.name);
  const scenarios = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 5, 10].map((m) => {
    const v = exit * m;
    return { v, out: waterfall116(v, debt, feePct, classes, commonShares, options, strike) };
  });
  const csv = ['Holder,Gets,Per share,Share of exit,Owns,How',
    ...classes.map((c, i) => [c.name, Math.round(r.gets[i]), c.shares ? (r.gets[i] / c.shares).toFixed(4) : '', exit ? (r.gets[i] / exit * 100).toFixed(1) + '%' : '', totalShares ? (c.shares / totalShares * 100).toFixed(1) + '%' : '', r.converted.has(i) ? 'Converted to common' : c.kind === 'part' ? 'Preference + participating' : 'Preference'].join(',')),
    ['Common', Math.round(r.commonGet), r.perShare.toFixed(4), exit ? (r.commonGet / exit * 100).toFixed(1) + '%' : '', totalShares ? (commonShares / totalShares * 100).toFixed(1) + '%' : '', 'Common'].join(','),
    ['Vested options', Math.round(r.optionsGet), options ? (r.optionsGet / options).toFixed(4) : '', exit ? (r.optionsGet / exit * 100).toFixed(1) + '%' : '', totalShares ? (options / totalShares * 100).toFixed(1) + '%' : '', 'Exercised, net of strike'].join(','),
    ['Fees and debt', Math.round(r.fees + Math.max(0, debt)), '', exit ? ((r.fees + Math.max(0, debt)) / exit * 100).toFixed(1) + '%' : '', '', 'Paid first'].join(',')].join('\n');
  const summary = `Exit waterfall at ${fmtM(exit)}: net proceeds ${fmtM(r.net)} after ${fmtM(r.fees + Math.max(0, debt))} of fees and debt. ${classes.map((c, i) => c.name + ' gets ' + fmtM(r.gets[i]) + (r.converted.has(i) ? ' (converted)' : ' (preference)')).join('; ')}. Common gets ${fmtM(r.commonGet)} (${cur}${r.perShare.toFixed(2)} a share); vested options ${fmtM(r.optionsGet)}. Common gets nothing below an exit of about ${fmtM(commonZeroBelow)}.`;
  const setCls = (i: number, patch: Partial<WfClass116>) => setClasses(classes.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <div className="space-y-4">
      <p className="text-sm">A big sale price does not mean a big payout for common shareholders. Enter the exit, the debt, the fees and each share class to see the payout per class, per share, and when each investor converts.</p>
      <p className="text-sm" role="status"><strong>Common shareholders get {fmtM(r.commonGet)}.</strong> Common gets nothing below an exit of about {fmtM(commonZeroBelow)}. At {fmtM(exit)}{convertedNames.length ? ', ' + convertedNames.join(' and ') + ' convert' + (convertedNames.length === 1 ? 's' : '') + ' to common' : ', nobody converts'}, and common is {cur}{r.perShare.toFixed(2)} a share.</p>
      <StatCards items={[
        ['Net proceeds', fmtM(r.net)],
        ['Common, per share', cur + r.perShare.toFixed(2)],
        ['Preference stack', fmtM(prefStack)],
        ['Converted', convertedNames.length ? convertedNames.join(', ') : 'Nobody'],
        ['Fees and debt', fmtM(r.fees + Math.max(0, debt))],
        ['Common share of exit', exit ? (r.commonGet / exit * 100).toFixed(0) + '%' : '—'],
      ]} />
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Holder</th><th className="py-2 pr-3">Gets</th><th className="py-2 pr-3">Per share</th><th className="py-2 pr-3">Share of exit</th><th className="py-2 pr-3">Owns</th><th className="py-2">How</th></tr></thead>
          <tbody>
            {classes.map((c, i) => (
              <tr key={i} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-1.5 pr-3">{c.name}</td><td className="py-1.5 pr-3">{fmtM(r.gets[i])}</td>
                <td className="py-1.5 pr-3">{c.shares ? cur + (r.gets[i] / c.shares).toFixed(2) : '—'}</td>
                <td className="py-1.5 pr-3">{exit ? (r.gets[i] / exit * 100).toFixed(1) + '%' : '—'}</td>
                <td className="py-1.5 pr-3">{totalShares ? (c.shares / totalShares * 100).toFixed(1) + '%' : '—'}</td>
                <td className="py-1.5">{r.converted.has(i) ? 'Converted to common' : c.kind === 'part' ? 'Preference + participating' + (c.cap > 0 ? ' (cap ' + c.cap + 'x)' : '') : 'Preference'}</td>
              </tr>
            ))}
            <tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><td className="py-1.5 pr-3">Common</td><td className="py-1.5 pr-3">{fmtM(r.commonGet)}</td><td className="py-1.5 pr-3">{cur}{r.perShare.toFixed(2)}</td><td className="py-1.5 pr-3">{exit ? (r.commonGet / exit * 100).toFixed(1) + '%' : '—'}</td><td className="py-1.5 pr-3">{totalShares ? (commonShares / totalShares * 100).toFixed(1) + '%' : '—'}</td><td className="py-1.5">Common</td></tr>
            <tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><td className="py-1.5 pr-3">Vested options</td><td className="py-1.5 pr-3">{fmtM(r.optionsGet)}</td><td className="py-1.5 pr-3">{options ? cur + (r.optionsGet / options).toFixed(2) : '—'}</td><td className="py-1.5 pr-3">{exit ? (r.optionsGet / exit * 100).toFixed(1) + '%' : '—'}</td><td className="py-1.5 pr-3">{totalShares ? (options / totalShares * 100).toFixed(1) + '%' : '—'}</td><td className="py-1.5">{r.optionsGet > 0 ? 'Exercised, net of the ' + cur + strike.toFixed(2) + ' strike' : 'Underwater, not exercised'}</td></tr>
            <tr><td className="py-1.5 pr-3">Fees and debt</td><td className="py-1.5 pr-3">{fmtM(r.fees + Math.max(0, debt))}</td><td className="py-1.5 pr-3">—</td><td className="py-1.5 pr-3">{exit ? ((r.fees + Math.max(0, debt)) / exit * 100).toFixed(1) + '%' : '—'}</td><td className="py-1.5 pr-3">—</td><td className="py-1.5">Paid first</td></tr>
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Exit value (sale price of the company)"><input type="number" min={0} className={inputCls} value={exit} onChange={(e) => parseNum(e.target.value, setExit)} /></Field>
        <Field label="Currency">
          <select className={inputCls} value={cur} onChange={(e) => setCur(e.target.value)}>
            <option value="$">USD $</option><option value="€">EUR €</option><option value="£">GBP £</option><option value="₹">INR ₹</option>
          </select>
        </Field>
        <Field label="Debt repaid first"><input type="number" min={0} className={inputCls} value={debt} onChange={(e) => parseNum(e.target.value, setDebt)} /></Field>
        <Field label="Transaction fees (% of exit)"><input type="number" min={0} step="any" className={inputCls} value={feePct} onChange={(e) => parseNum(e.target.value, setFeePct)} /></Field>
        <Field label="Common shares (founders, employees)"><input type="number" min={0} className={inputCls} value={commonShares} onChange={(e) => parseNum(e.target.value, setCommonShares)} /></Field>
        <Field label="Vested options"><input type="number" min={0} className={inputCls} value={options} onChange={(e) => parseNum(e.target.value, setOptions)} /></Field>
        <Field label="Weighted strike (per option)"><input type="number" min={0} step="any" className={inputCls} value={strike} onChange={(e) => parseNum(e.target.value, setStrike)} /></Field>
      </div>
      <div className="space-y-3">
        <p className="text-sm font-semibold">Preferred share classes — rank 1 is paid first; give two classes the same rank to make them pari passu. Cap is the most a participating class can take, as a multiple of what it invested; 0 for no cap.</p>
        {classes.map((c, i) => (
          <div key={i} className="grid gap-2 rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238] sm:grid-cols-3">
            <Field label="Class name"><input className={inputCls} value={c.name} onChange={(e) => setCls(i, { name: e.target.value })} /></Field>
            <Field label="Shares"><input type="number" min={0} className={inputCls} value={c.shares} onChange={(e) => parseNum(e.target.value, (n) => setCls(i, { shares: n }))} /></Field>
            <Field label="Invested"><input type="number" min={0} className={inputCls} value={c.invested} onChange={(e) => parseNum(e.target.value, (n) => setCls(i, { invested: n }))} /></Field>
            <Field label="Preference multiple (x)"><input type="number" min={0} step="any" className={inputCls} value={c.multiple} onChange={(e) => parseNum(e.target.value, (n) => setCls(i, { multiple: n }))} /></Field>
            <Field label="Seniority rank"><input type="number" min={1} className={inputCls} value={c.rank} onChange={(e) => parseNum(e.target.value, (n) => setCls(i, { rank: Math.max(1, Math.round(n) || 1) }))} /></Field>
            <Field label="Participation">
              <select className={inputCls} value={c.kind} onChange={(e) => setCls(i, { kind: e.target.value })}>
                <option value="nonpart">Non-participating</option>
                <option value="part">Participating</option>
              </select>
            </Field>
            {c.kind === 'part' && <Field label="Cap (x invested, 0 = no cap)"><input type="number" min={0} step="any" className={inputCls} value={c.cap} onChange={(e) => parseNum(e.target.value, (n) => setCls(i, { cap: n }))} /></Field>}
            <div className="flex items-end"><button type="button" className="btn-secondary min-h-[44px]" onClick={() => setClasses(classes.filter((_, j) => j !== i))} aria-label={'Remove ' + c.name}>Remove</button></div>
          </div>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setClasses([...classes, { name: 'Series ' + String.fromCharCode(65 + classes.length), shares: 1000000, invested: 2000000, multiple: 1, rank: classes.length + 1, kind: 'nonpart', cap: 0 }])}>Add share class</button>
      </div>
      <div className="overflow-x-auto">
        <p className="mb-2 text-sm font-semibold">Payouts across exit values</p>
        <table className="w-full text-left text-sm tabular-nums">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Exit value</th>{classes.map((c, i) => <th key={i} className="py-2 pr-3">{c.name}</th>)}<th className="py-2 pr-3">Common</th><th className="py-2 pr-3">Options</th><th className="py-2 pr-3">Fees and debt</th><th className="py-2">Common per share</th></tr></thead>
          <tbody>
            {scenarios.map((s, i) => (
              <tr key={i} className={'border-b border-[#e6e7ea] dark:border-[#323238]' + (s.v === exit ? ' font-semibold' : '')}>
                <td className="py-1.5 pr-3">{short(s.v)}{s.v === exit ? ' (your exit)' : ''}</td>
                {s.out.gets.map((g, j) => <td key={j} className="py-1.5 pr-3">{short(g)}</td>)}
                <td className="py-1.5 pr-3">{short(s.out.commonGet)}</td>
                <td className="py-1.5 pr-3">{short(s.out.optionsGet)}</td>
                <td className="py-1.5 pr-3">{short(s.out.fees + Math.max(0, debt))}</td>
                <td className="py-1.5">{s.out.perShare ? cur + s.out.perShare.toFixed(4).replace(/0+$/, '').replace(/\.$/, '') : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <DlBtn text={csv} filename="exit-waterfall.csv" label="Download CSV" type="text/csv" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setExit(60000000); setDebt(0); setFeePct(3); setClasses(WF_DEFAULT); setCommonShares(10000000); setOptions(2000000); setStrike(0.5); }}>Example: stacked Series A and B</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setExit(25000000); setDebt(0); setFeePct(2); setClasses([{ name: 'Seed', shares: 2000000, invested: 3000000, multiple: 1, rank: 1, kind: 'nonpart', cap: 0 }]); setCommonShares(8000000); setOptions(1000000); setStrike(0.2); }}>Example: seed, 1x non-participating</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setExit(80000000); setDebt(2000000); setFeePct(2); setClasses([{ name: 'Series A', shares: 3000000, invested: 10000000, multiple: 1, rank: 1, kind: 'part', cap: 3 }]); setCommonShares(7000000); setOptions(1500000); setStrike(0.4); }}>Example: participating, 3x cap</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Fees come off the exit first, then debt. Preferences are paid by rank, 1 first; classes with the same rank share pari passu, in proportion to their preferences. What is left is shared per share by common, converted classes and participating classes; a capped class stops at its cap (preference included) and the rest goes to the others. Each non-participating or capped class converts only when that pays more, and the choices are solved together, because one class converting changes what the others get. Vested options exercise only when a common share is worth more than the strike; unvested options, warrants, dividends, escrows, earn-outs and management carve-outs are left out. Real deals follow the exact words of your charter, so this is an estimate, not legal, financial or tax advice. Everything stays in this browser.</p>
    </div>
  );
}

/* ---------------- Batch 117: brokefounder pack part 11 ---------------- */
/* Expense Splitter */

interface Expense117 { desc: string; amount: number; payer: number; mode: 'everyone' | 'some' | 'shares' | 'exact'; included: boolean[]; weights: string; exact: string }
const EXP_PEOPLE0 = ['Ana', 'Ben', 'Chloe', 'Dev', 'Emma'];
const EXP0: Expense117[] = [
  { desc: 'Hotel', amount: 1240, payer: 0, mode: 'everyone', included: [true, true, true, true, true], weights: '1,1,1,1,1', exact: '' },
  { desc: 'Groceries', amount: 186.45, payer: 1, mode: 'everyone', included: [true, true, true, true, true], weights: '1,1,1,1,1', exact: '' },
  { desc: 'Taxi', amount: 150, payer: 3, mode: 'some', included: [true, true, false, true, true], weights: '1,1,1,1,1', exact: '' },
  { desc: 'Dinner', amount: 238.17, payer: 4, mode: 'shares', included: [true, true, true, true, true], weights: '1,1,2,0,1', exact: '' },
  { desc: 'Tickets', amount: 160, payer: 1, mode: 'exact', included: [true, true, true, false, false], weights: '1,1,1,1,1', exact: '45,45,70,0,0' },
];

function splitCents117(totalCents: number, weights: number[], payer: number): number[] {
  const sumW = weights.reduce((a, b) => a + b, 0);
  if (sumW <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (totalCents * w) / sumW);
  const out = raw.map((x) => Math.floor(x));
  let left = totalCents - out.reduce((a, b) => a + b, 0);
  const order = weights.map((w, i) => i).filter((i) => weights[i] > 0)
    .sort((a, b) => (a === payer ? -1 : b === payer ? 1 : (raw[b] - out[b]) - (raw[a] - out[a]) || a - b));
  let k = 0;
  while (left > 0 && order.length) { out[order[k % order.length]]++; left--; k++; }
  while (left < 0 && order.length) { const i = order[k % order.length]; if (out[i] > 0) { out[i]--; left++; } k++; if (k > 10000) break; }
  return out;
}

function ExpenseSplitterTool() {
  const [people, setPeople] = useState<string[]>(EXP_PEOPLE0);
  const [expenses, setExpenses] = useState<Expense117[]>(EXP0);
  const [cur, setCur] = useState('$');
  const [decimals, setDecimals] = useState(2);
  const unit = Math.pow(10, decimals);
  const fmt = (cents: number) => cur + (cents / unit).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const r = useMemo(() => {
    const paid = people.map(() => 0); const share = people.map(() => 0); const warnings: string[] = [];
    let total = 0;
    for (const ex of expenses) {
      const cents = Math.round(Math.max(0, ex.amount || 0) * unit);
      if (!cents) continue;
      total += cents;
      const payer = Math.min(Math.max(0, ex.payer), people.length - 1);
      paid[payer] += cents;
      let shares: number[] = people.map(() => 0);
      if (ex.mode === 'exact') {
        const vals = ex.exact.split(',').map((x) => Math.round((parseFloat(x) || 0) * unit));
        shares = people.map((_, i) => Math.max(0, vals[i] || 0));
        const s = shares.reduce((a, b) => a + b, 0);
        if (s !== cents) warnings.push(`"${ex.desc || 'Expense'}": exact amounts add to ${fmt(s)}, not ${fmt(cents)} — balances will not settle to zero until they match.`);
      } else if (ex.mode === 'shares') {
        const w = ex.weights.split(',').map((x) => Math.max(0, parseFloat(x) || 0));
        shares = splitCents117(cents, people.map((_, i) => w[i] || 0), payer);
        if (!w.some((x) => x > 0)) warnings.push(`"${ex.desc || 'Expense'}": all shares are zero, so nobody is charged for it.`);
      } else {
        const w = people.map((_, i) => (ex.mode === 'everyone' || ex.included[i] ? 1 : 0));
        shares = splitCents117(cents, w, payer);
        if (!w.some((x) => x > 0)) warnings.push(`"${ex.desc || 'Expense'}": nobody is included, so nobody is charged for it.`);
      }
      shares.forEach((s, i) => { share[i] += s; });
    }
    const balance = people.map((_, i) => paid[i] - share[i]);
    // Settlement: exact matches first, then largest debtor pays largest creditor.
    const bal = [...balance]; const transfers: { from: number; to: number; cents: number }[] = [];
    for (let i = 0; i < bal.length; i++) for (let j = 0; j < bal.length; j++) {
      if (bal[i] < 0 && bal[j] > 0 && -bal[i] === bal[j]) { transfers.push({ from: i, to: j, cents: bal[j] }); bal[i] = 0; bal[j] = 0; }
    }
    let guard = 0;
    while (guard++ < 1000) {
      let debtor = -1; let creditor = -1;
      bal.forEach((b, i) => { if (b < 0 && (debtor < 0 || b < bal[debtor])) debtor = i; if (b > 0 && (creditor < 0 || b > bal[creditor])) creditor = i; });
      if (debtor < 0 || creditor < 0) break;
      const cents = Math.min(-bal[debtor], bal[creditor]);
      transfers.push({ from: debtor, to: creditor, cents });
      bal[debtor] += cents; bal[creditor] -= cents;
    }
    return { paid, share, balance, transfers, total, warnings };
  }, [people, expenses, unit]); // eslint-disable-line react-hooks/exhaustive-deps
  const summary = [`Expense split: ${people.length} people spent ${fmt(r.total)} in total.`,
    ...r.transfers.map((t) => `${people[t.from]} pays ${people[t.to]} ${fmt(t.cents)}`),
    r.transfers.length ? `${r.transfers.length} transfer${r.transfers.length === 1 ? '' : 's'} settle every balance.` : 'Everyone is already square — no transfers needed.'].join('\n');
  const setEx = (i: number, patch: Partial<Expense117>) => setExpenses(expenses.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  const resize = (next: string[]) => {
    setPeople(next);
    setExpenses(expenses.map((e) => ({ ...e, payer: Math.min(e.payer, next.length - 1), included: next.map((_, i) => e.included[i] ?? true) })));
  };
  const preset = (kind: string) => {
    if (kind === 'dinner') {
      resize(['Ana', 'Ben', 'Chloe', 'Dev']);
      setExpenses([
        { desc: 'Dinner', amount: 186.40, payer: 0, mode: 'everyone', included: [true, true, true, true], weights: '1,1,1,1', exact: '' },
        { desc: 'Wine (Ana, Chloe, Dev)', amount: 54, payer: 2, mode: 'some', included: [true, false, true, true], weights: '1,1,1,1', exact: '' },
        { desc: 'Taxi home', amount: 32.50, payer: 1, mode: 'everyone', included: [true, true, true, true], weights: '1,1,1,1', exact: '' },
      ]);
    } else if (kind === 'trip') {
      resize(['Ana', 'Ben', 'Chloe']);
      setExpenses([
        { desc: 'Flights', amount: 642, payer: 0, mode: 'everyone', included: [true, true, true], weights: '1,1,1', exact: '' },
        { desc: 'Hotel (Chloe took the bigger room)', amount: 480, payer: 1, mode: 'shares', included: [true, true, true], weights: '1,1,2', exact: '' },
        { desc: 'Car hire', amount: 210.75, payer: 2, mode: 'everyone', included: [true, true, true], weights: '1,1,1', exact: '' },
      ]);
    } else { resize(EXP_PEOPLE0); setExpenses(EXP0); }
  };
  return (
    <div className="space-y-4">
      <p className="text-sm">Back from a trip or dinner with a pile of receipts? Add who paid for what and how each expense splits, and get the shortest list of who pays whom so everyone is square.</p>
      <p className="text-sm" role="status"><strong>{r.transfers.length} transfer{r.transfers.length === 1 ? '' : 's'} settle {fmt(r.total)} spent by {people.length} people</strong> ({fmt(people.length ? Math.round(r.total / people.length) : 0)} each on average).</p>
      {r.transfers.length > 0 && (
        <ul className="space-y-1 text-sm">
          {r.transfers.map((t, i) => <li key={i}><strong>{people[t.from]} pays {people[t.to]} {fmt(t.cents)}</strong></li>)}
        </ul>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Person</th><th className="py-2 pr-3">Paid</th><th className="py-2 pr-3">Share</th><th className="py-2">Balance</th></tr></thead>
          <tbody>
            {people.map((p, i) => (
              <tr key={i} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-2 pr-3 font-semibold">{p || `Person ${i + 1}`}</td>
                <td className="py-2 pr-3 tabular-nums">{fmt(r.paid[i])}</td>
                <td className="py-2 pr-3 tabular-nums">{fmt(r.share[i])}</td>
                <td className="py-2 tabular-nums">{r.balance[i] > 0 ? `gets back ${fmt(r.balance[i])}` : r.balance[i] < 0 ? `owes ${fmt(-r.balance[i])}` : 'square'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {r.warnings.map((w, i) => <p key={i} className="text-sm text-[#b45309] dark:text-[#fbbf24]">{w}</p>)}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Currency symbol"><input className={inputCls} value={cur} onChange={(e) => setCur(e.target.value.slice(0, 4))} /></Field>
        <Field label="Decimals (0 for yen or won)">
          <select className={inputCls} value={decimals} onChange={(e) => setDecimals(parseInt(e.target.value, 10))}>
            <option value={2}>2, like 12.50</option><option value={0}>0, like 1250</option>
          </select>
        </Field>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">People</span>
        <div className="flex flex-wrap gap-2">
          {people.map((p, i) => (
            <span key={i} className="flex items-center gap-1">
              <input aria-label={`Person ${i + 1} name`} className="input-field min-h-[44px] w-32" value={p} onChange={(e) => resize(people.map((x, j) => (j === i ? e.target.value : x)))} />
              {people.length > 2 && <button type="button" aria-label={`Remove ${p}`} className="btn-secondary min-h-[44px] px-3" onClick={() => resize(people.filter((_, j) => j !== i))}>×</button>}
            </span>
          ))}
          <button type="button" className="btn-secondary min-h-[44px]" onClick={() => resize([...people, `Person ${people.length + 1}`])}>Add a person</button>
        </div>
      </div>
      <div className="space-y-3">
        {expenses.map((ex, i) => (
          <div key={i} className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
            <div className="grid gap-3 sm:grid-cols-4">
              <Field label="What for"><input className={inputCls} value={ex.desc} onChange={(e) => setEx(i, { desc: e.target.value })} /></Field>
              <Field label={`Amount (${cur})`}><input type="number" min={0} step="any" className={inputCls} value={ex.amount} onChange={(e) => { const x = parseFloat(e.target.value); setEx(i, { amount: Number.isFinite(x) ? x : 0 }); }} /></Field>
              <Field label="Paid by">
                <select className={inputCls} value={ex.payer} onChange={(e) => setEx(i, { payer: parseInt(e.target.value, 10) })}>
                  {people.map((p, j) => <option key={j} value={j}>{p || `Person ${j + 1}`}</option>)}
                </select>
              </Field>
              <Field label="Split">
                <select className={inputCls} value={ex.mode} onChange={(e) => setEx(i, { mode: e.target.value as Expense117['mode'] })}>
                  <option value="everyone">Everyone equally</option><option value="some">Some people equally</option>
                  <option value="shares">By shares</option><option value="exact">Exact amounts</option>
                </select>
              </Field>
            </div>
            {ex.mode === 'some' && (
              <div className="mt-3 flex flex-wrap gap-3">
                {people.map((p, j) => (
                  <label key={j} className="flex min-h-[44px] items-center gap-2 text-sm">
                    <input type="checkbox" className="h-5 w-5" checked={!!ex.included[j]} onChange={(e) => setEx(i, { included: people.map((_, k) => (k === j ? e.target.checked : !!ex.included[k])) })} />{p}
                  </label>
                ))}
              </div>
            )}
            {ex.mode === 'shares' && <div className="mt-3"><Field label={`Shares, one per person in order (${people.join(', ')}) — 2 means double`}><input className={inputCls} value={ex.weights} onChange={(e) => setEx(i, { weights: e.target.value })} /></Field></div>}
            {ex.mode === 'exact' && <div className="mt-3"><Field label={`Exact amount per person in order (${people.join(', ')})`}><input className={inputCls} value={ex.exact} onChange={(e) => setEx(i, { exact: e.target.value })} /></Field></div>}
            <button type="button" className="btn-secondary mt-3 min-h-[44px]" onClick={() => setExpenses(expenses.filter((_, j) => j !== i))}>Remove expense</button>
          </div>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setExpenses([...expenses, { desc: '', amount: 0, payer: 0, mode: 'everyone', included: people.map(() => true), weights: people.map(() => '1').join(','), exact: '' }])}>Add an expense</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy summary" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset('offsite')}>Example: team offsite</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset('dinner')}>Example: team dinner</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset('trip')}>Example: conference trip</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Amounts are worked out in whole minor units (cents), so the shares of every expense add up to exactly what was paid. When an amount does not divide evenly, leftover cents go first to whoever paid, then by largest remainder down the list. Transfers match exact debts first, then pay the largest debts to the largest creditors, so a group never needs more transfers than people minus one. Nothing is saved or sent.</p>
    </div>
  );
}

/* FAQ Page Builder */

function escHtml117(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function sanitizeAnswer117(raw: string): { html: string; notes: string[] } {
  const notes: string[] = [];
  const allowed = new Set(['a', 'b', 'strong', 'i', 'em', 'ul', 'ol', 'li', 'br']);
  let out = '';
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^<>]*?)?)>/g;
  let last = 0; let m: RegExpExecArray | null;
  const pushText = (t: string) => { out += escHtml117(t); };
  while ((m = re.exec(raw))) {
    pushText(raw.slice(last, m.index));
    last = re.lastIndex;
    const tag = m[2].toLowerCase();
    if (!allowed.has(tag)) { notes.push(`<${tag}> is not kept — it shows as text.`); pushText(m[0]); continue; }
    if (tag === 'br') { out += '<br>'; continue; }
    if (m[1] === '/') { out += `</${tag}>`; continue; }
    if (tag === 'a') {
      const href = (m[3].match(/href\s*=\s*"([^"]*)"|href\s*=\s*'([^']*)'/i) || [])[1] || (m[3].match(/href\s*=\s*'([^']*)'/i) || [])[1] || '';
      if (!/^(https?:\/\/|\/|#|mailto:)/i.test(href)) { notes.push('A link with an unsafe or missing address was dropped (its text stays).'); continue; }
      out += `<a href="${escHtml117(href)}">`;
    } else {
      out += tag === 'b' ? '<strong>' : tag === 'i' ? '<em>' : `<${tag}>`;
    }
  }
  pushText(raw.slice(last));
  // Close b/i renamed tags: normalise closers too.
  out = out.replace(/<\/b>/g, '</strong>').replace(/<\/i>/g, '</em>');
  // Paragraphs: blank lines split, unless block already starts with a list.
  const paras = out.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .map((p) => (/^<(ul|ol)>/.test(p) ? p : `<p>${p.replace(/\n/g, '<br>')}</p>`));
  return { html: paras.join('\n'), notes };
}
function stripTags117(html: string): string {
  return html.replace(/<br>/g, '\n').replace(/<\/p>/g, '\n\n').replace(/<li>/g, '- ').replace(/<\/li>/g, '\n').replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\n{3,}/g, '\n\n').trim();
}

interface Faq117 { q: string; a: string }
const FAQ0: Faq117[] = [
  { q: 'Is there a free trial?', a: 'Yes. Every plan starts with a <b>14-day free trial</b>, and you do not need a card to start. See <a href="/pricing">pricing</a> for what each plan includes.' },
  { q: 'Can I cancel at any time?', a: 'Yes. Cancel from Settings, then Billing. You keep access until the end of the period you paid for, and we do not charge you again.' },
  { q: 'Which payment methods do you take?', a: '<ul>\n<li>Visa, Mastercard and American Express</li>\n<li>PayPal</li>\n<li>Bank transfer on yearly plans</li>\n</ul>' },
  { q: 'Where is my data stored?', a: 'On servers in the EU, in Frankfurt. You can export everything as CSV at any time.\n\nRead the <a href="https://example.com/security">security page</a> for the details.' },
];

function FaqPageBuilderTool() {
  const [title, setTitle] = useState('Frequently asked questions');
  const [intro, setIntro] = useState('Straight answers about plans, billing and your data.');
  const [level, setLevel] = useState(2);
  const [openOne, setOpenOne] = useState(false);
  const [items, setItems] = useState<Faq117[]>(FAQ0);
  const [tab, setTab] = useState<'accordion' | 'plain' | 'jsonld' | 'markdown'>('accordion');
  const built = useMemo(() => {
    const notes: string[] = [];
    const seen = new Set<string>();
    const clean = items.map((it, i) => {
      const q = it.q.trim(); const { html, notes: n } = sanitizeAnswer117(it.a.trim());
      n.forEach((x) => notes.push(`Question ${i + 1}: ${x}`));
      if (q && seen.has(q.toLowerCase())) notes.push(`Question ${i + 1} repeats an earlier question.`);
      seen.add(q.toLowerCase());
      return { q, html, raw: it.a.trim() };
    });
    const used = clean.filter((c) => c.q && c.raw);
    const leftOut = clean.length - used.length;
    if (leftOut) notes.push(`${leftOut} question${leftOut === 1 ? '' : 's'} left out (empty question or answer).`);
    const h = `h${level}`; const qh = `h${Math.min(6, level + 1)}`;
    const head = [title.trim() ? `<${h} id="faq-title">${escHtml117(title.trim())}</${h}>` : '', intro.trim() ? `<p>${escHtml117(intro.trim())}</p>` : ''].filter(Boolean);
    const indent = (s: string, n: number) => s.split('\n').map((l) => ' '.repeat(n) + l).join('\n');
    const accordion = ['<section class="faq"' + (title.trim() ? ' aria-labelledby="faq-title"' : '') + '>', ...head.map((l) => indent(l, 2)),
      ...used.flatMap((c) => ['  <details' + (openOne ? ' name="faq"' : '') + '>', `    <summary>${escHtml117(c.q)}</summary>`, '    <div>', indent(c.html, 6), '    </div>', '  </details>']),
      '</section>'].join('\n');
    const plain = ['<section class="faq"' + (title.trim() ? ' aria-labelledby="faq-title"' : '') + '>', ...head.map((l) => indent(l, 2)),
      ...used.flatMap((c) => [`  <${qh}>${escHtml117(c.q)}</${qh}>`, indent(c.html, 2)]),
      '</section>'].join('\n');
    const jsonld = '<script type="application/ld+json">\n' + JSON.stringify({
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: used.map((c) => ({ '@type': 'Question', name: c.q, acceptedAnswer: { '@type': 'Answer', text: c.html.replace(/\n/g, '') } })),
    }, null, 2) + '\n</' + 'script>';
    const markdown = [title.trim() ? `${'#'.repeat(level)} ${title.trim()}` : '', intro.trim(),
      ...used.flatMap((c) => [`${'#'.repeat(Math.min(6, level + 1))} ${c.q}`, stripTags117(c.html)])].filter(Boolean).join('\n\n') + '\n';
    return { used, leftOut, notes, accordion, plain, jsonld, markdown };
  }, [title, intro, level, openOne, items]);
  const outputs = { accordion: built.accordion, plain: built.plain, jsonld: built.jsonld, markdown: built.markdown } as const;
  const filenames = { accordion: 'faq.html', plain: 'faq.html', jsonld: 'faq-jsonld.html', markdown: 'faq.md' } as const;
  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= items.length) return;
    const next = [...items]; [next[i], next[j]] = [next[j], next[i]]; setItems(next);
  };
  const preset = (kind: string) => {
    if (kind === 'shop') {
      setTitle('Delivery and returns'); setIntro('Everything about shipping, returns and refunds.');
      setItems([
        { q: 'How long does delivery take?', a: 'Orders leave within <b>one working day</b>. Standard delivery takes 2–4 working days; express is next day if you order before 2pm.' },
        { q: 'Can I return an item?', a: 'Yes, within 30 days, unused and in its original packaging. Start a return from <a href="/returns">your account</a> and we email a prepaid label.' },
        { q: 'When do I get my refund?', a: 'Refunds go back to the original payment method within 5 working days of the parcel reaching us.' },
      ]);
    } else if (kind === 'messy') {
      setTitle('Frequently asked questions'); setIntro('');
      setItems([
        { q: 'Do you support <script>alert(1)</script>?', a: 'No. <script>alert("x")</script> and <img src=x onerror=alert(1)> show as text, never run. A <a href="javascript:alert(1)">bad link</a> loses its address.' },
        { q: '', a: 'This answer has no question, so it is left out and noted.' },
        { q: 'Do you support <script>alert(1)</script>?', a: 'A repeated question is flagged in the notes.' },
      ]);
    } else { setTitle('Frequently asked questions'); setIntro('Straight answers about plans, billing and your data.'); setItems(FAQ0); }
  };
  return (
    <div className="space-y-4">
      <p className="text-sm">Write your questions and answers once and get an FAQ section for your site: an accordion that works without JavaScript, a plain version, Markdown, and FAQPage JSON-LD that says exactly what the page shows.</p>
      <p className="text-sm" role="status"><strong>{built.used.length} question{built.used.length === 1 ? '' : 's'} ready</strong>, {built.leftOut} left out, {built.notes.length} note{built.notes.length === 1 ? '' : 's'}.</p>
      {built.notes.map((n, i) => <p key={i} className="text-sm text-[#b45309] dark:text-[#fbbf24]">{n}</p>)}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Section title (optional)"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Title heading level">
          <select className={inputCls} value={level} onChange={(e) => setLevel(parseInt(e.target.value, 10))}>
            <option value={2}>h2</option><option value={3}>h3</option><option value={4}>h4</option>
          </select>
        </Field>
      </div>
      <Field label="Intro (optional, one or two sentences)"><input className={inputCls} value={intro} onChange={(e) => setIntro(e.target.value)} /></Field>
      <label className="flex min-h-[44px] items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5" checked={openOne} onChange={(e) => setOpenOne(e.target.checked)} />
        Open one answer at a time (shared name on the accordion; current browsers close the others)
      </label>
      <div className="space-y-3">
        {items.map((it, i) => (
          <div key={i} className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
            <Field label={`Question ${i + 1}`}>
              <input className={inputCls} value={it.q} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
            </Field>
            <div className="mt-3">
              <Field label="Answer — links, bold, italic and lists are kept; anything else shows as text. A blank line starts a new paragraph.">
                <textarea className="input-field font-mono text-xs" rows={4} value={it.a} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} />
              </Field>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-secondary min-h-[44px]" aria-label={`Move question ${i + 1} up`} onClick={() => move(i, -1)}>Move up</button>
              <button type="button" className="btn-secondary min-h-[44px]" aria-label={`Move question ${i + 1} down`} onClick={() => move(i, 1)}>Move down</button>
              <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setItems(items.filter((_, j) => j !== i))}>Remove</button>
            </div>
          </div>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setItems([...items, { q: '', a: '' }])}>Add a question</button>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Preview</span>
        <div className="rounded-xl border border-[#e6e7ea] bg-[#f8f9fb] p-4 text-sm dark:border-[#323238] dark:bg-[#161618]">
          {title.trim() && <p className="text-base font-bold">{title.trim()}</p>}
          {intro.trim() && <p className="mt-1">{intro.trim()}</p>}
          {built.used.map((c, i) => (
            <details key={i} className="mt-3" {...(openOne ? { name: 'faq-preview' } : {})}>
              <summary className="min-h-[44px] cursor-pointer font-semibold">{c.q}</summary>
              <div className="mt-1" dangerouslySetInnerHTML={{ __html: c.html }} />
            </details>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Output format">
        {(['accordion', 'plain', 'jsonld', 'markdown'] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={(tab === t ? 'btn-primary' : 'btn-secondary') + ' min-h-[44px]'} onClick={() => setTab(t)}>
            {t === 'accordion' ? 'Accordion HTML' : t === 'plain' ? 'Plain HTML' : t === 'jsonld' ? 'JSON-LD' : 'Markdown'}
          </button>
        ))}
      </div>
      <Output label={tab === 'accordion' ? 'Accordion: one <details> per question — works without JavaScript and with a keyboard' : tab === 'plain' ? 'Plain HTML: each question one heading level below the title' : tab === 'jsonld' ? 'FAQPage JSON-LD built from the same visible text' : 'Markdown'} text={outputs[tab]} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={outputs[tab]} label="Copy" />
        <DlBtn text={outputs[tab]} filename={filenames[tab]} label={`Download ${filenames[tab]}`} />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset('saas')}>Example: SaaS pricing</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset('shop')}>Example: online shop</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset('messy')}>Example: messy paste</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Since August 2023 Google shows FAQ rich results only for well-known, authoritative government and health sites; on other sites the markup does no harm, but do not expect the dropdowns in Google. The JSON-LD is built from the same questions and answers as the HTML, because structured data must describe what readers can see. Answers keep only links (http, https, site-relative, anchors, mailto), bold, italic, lists and line breaks — anything else is escaped and flagged. Nothing is sent anywhere.</p>
    </div>
  );
}

/* Follower Growth Projector */

function FollowerGrowthTool() {
  const [platform, setPlatform] = useState('X');
  const [today, setToday] = useState(2400);
  const [mode, setMode] = useState<'pct' | 'weekly'>('pct');
  const [growthPct, setGrowthPct] = useState(8);
  const [weekly, setWeekly] = useState(60);
  const [churnPct, setChurnPct] = useState(1);
  const [milestones, setMilestones] = useState('1000, 10000, 100000, 1000000');
  const [goal, setGoal] = useState(10000);
  const [goalDate, setGoalDate] = useState('');
  const r = useMemo(() => {
    const start = Math.max(0, today);
    const c = Math.max(0, churnPct) / 100;
    const g = growthPct / 100;
    const w = Math.max(0, weekly);
    const step = (f: number) => (mode === 'pct' ? f * (1 - c + g) : f * (1 - c) + w * 4.35);
    const months: number[] = [start];
    let f = start;
    for (let i = 1; i <= 600; i++) { f = step(f); months.push(f); if (!Number.isFinite(f) || f > 1e12) break; }
    const at = (m: number) => months[Math.min(m, months.length - 1)];
    const timeTo = (target: number): number | null => {
      if (target <= start) return 0;
      for (let i = 1; i < months.length; i++) {
        if (months[i] >= target) {
          const prev = months[i - 1]; const cur = months[i];
          if (cur === prev) return i;
          // Log interpolation fits compounding; linear is fine for fixed gains.
          if (mode === 'pct' && prev > 0 && cur > 0) return (i - 1) + Math.log(target / prev) / Math.log(cur / prev);
          return (i - 1) + (target - prev) / (cur - prev);
        }
      }
      return null;
    };
    const ms = milestones.split(',').map((x) => parseFloat(x.replace(/[^0-9.]/g, ''))).filter((x) => x > 0).slice(0, 8);
    const netPct = mode === 'pct' ? (growthPct - churnPct) : (start > 0 ? ((step(start) - start) / start) * 100 : 0);
    const doubling = timeTo(start * 2);
    const ceiling = mode === 'weekly' && c > 0 ? (w * 4.35) / c : null;
    const goalMonths = goalDate
      ? Math.max(0.1, (new Date(goalDate + 'T00:00:00').getTime() - Date.now()) / (30.4 * 86400000))
      : 12;
    // Solve the pace that lands on the goal: pct factor per month, or weekly gain.
    let needPct: number | null = null; let needWeekly: number | null = null;
    if (goal > 0 && start > 0) {
      needPct = (Math.pow(goal / start, 1 / goalMonths) - 1 + c) * 100;
      const keep = Math.pow(1 - c, goalMonths);
      needWeekly = c > 0
        ? ((goal - start * keep) * c) / (4.35 * (1 - keep))
        : (goal - start) / (4.35 * goalMonths);
    }
    return { start, months, at, timeTo, ms, netPct, doubling, ceiling, goalMonths, needPct, needWeekly, nextChange: step(start) - start };
  }, [today, mode, growthPct, weekly, churnPct, milestones, goal, goalDate]);
  const fmtN = (n: number) => Math.round(n).toLocaleString('en-US');
  const fmtT = (m: number | null) => (m === null ? 'not at this pace' : m === 0 ? 'already there' : m < 24 ? `${m.toFixed(1)} months` : `${(m / 12).toFixed(1)} years`);
  const cal = (m: number) => new Date(Date.now() + m * 30.4 * 86400000).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const headline = r.ms.find((m) => m > r.start) ?? 10000;
  const csv = ['month,calendar,followers,change', ...r.months.slice(0, 25).map((f, i) => `${i},${i === 0 ? 'Today' : cal(i)},${Math.round(f)},${i === 0 ? 0 : Math.round(f - r.months[i - 1])}`)].join('\n');
  const summary = `${platform} followers: from ${fmtN(r.start)} today at ${mode === 'pct' ? `${growthPct}% growth` : `${weekly} new a week`} minus ${churnPct}% unfollows a month, you reach ${fmtN(headline)} in ${fmtT(r.timeTo(headline))}. In 12 months: ${fmtN(r.at(12))}. To hit ${fmtN(goal)} in ${r.goalMonths.toFixed(1)} months you need about ${r.needWeekly !== null ? Math.ceil(Math.max(0, r.needWeekly)) + ' new followers a week' : '—'} (or ${r.needPct !== null ? r.needPct.toFixed(1) + '% growth a month' : '—'}).`;
  const preset = (p: [string, number, 'pct' | 'weekly', number, number, number]) => {
    setPlatform(p[0]); setToday(p[1]); setMode(p[2]); setGrowthPct(p[3]); setWeekly(p[4]); setChurnPct(p[5]);
  };
  return (
    <div className="space-y-4">
      <p className="text-sm">When do you hit 10k followers? Enter what you have today and how fast it grows — a monthly percentage or new followers a week — and see the month you reach each milestone and the pace a goal date needs.</p>
      <p className="text-sm" role="status"><strong>Time to {fmtN(headline)} followers: {fmtT(r.timeTo(headline))}.</strong> At {mode === 'pct' ? `${growthPct}% new followers a month` : `${weekly} new followers a week`} minus {churnPct}% who leave, you go from {fmtN(r.start)} to {fmtN(headline)}{r.timeTo(headline) ? ` around ${cal(r.timeTo(headline) || 0)}` : ''}.</p>
      <StatCards items={[
        ['Followers in 12 months', `${fmtN(r.at(12))} (+${fmtN(r.at(12) - r.start)} from today)`],
        ['Net change next month', `${r.nextChange >= 0 ? '+' : ''}${fmtN(r.nextChange)} (${r.netPct.toFixed(1)}% a month after churn)`],
        ['Doubling time', r.doubling === null ? 'not at this pace' : `${fmtT(r.doubling)} at this net rate`],
        [`Weekly gain for ${fmtN(goal)} in ${r.goalMonths.toFixed(1)} months`, r.needWeekly === null ? '—' : `${Math.ceil(Math.max(0, r.needWeekly)).toLocaleString('en-US')} a week`],
        ['Or monthly growth for that goal', r.needPct === null ? '—' : `${r.needPct.toFixed(1)}% a month`],
        ...(r.ceiling !== null ? [['Where growth levels off', `${fmtN(r.ceiling)} followers (new = leaving)`] as [string, string]] : []),
      ]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Platform (only a label)">
          <select className={inputCls} value={platform} onChange={(e) => setPlatform(e.target.value)}>
            {['X', 'LinkedIn', 'YouTube', 'Instagram', 'TikTok', 'Threads', 'Bluesky', 'Newsletter', 'Podcast', 'Other'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
        <Field label="Followers today"><input type="number" min={0} className={inputCls} value={today} onChange={(e) => parseNum(e.target.value, setToday)} /></Field>
        <Field label="How you grow">
          <select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value as 'pct' | 'weekly')}>
            <option value="pct">% a month</option><option value="weekly">New per week</option>
          </select>
        </Field>
        {mode === 'pct'
          ? <Field label="New followers a month, as a % of what you have"><input type="number" step="any" className={inputCls} value={growthPct} onChange={(e) => parseNum(e.target.value, setGrowthPct)} /></Field>
          : <Field label="New followers a week"><input type="number" min={0} step="any" className={inputCls} value={weekly} onChange={(e) => parseNum(e.target.value, setWeekly)} /></Field>}
        <Field label="Unfollows a month (%)"><input type="number" min={0} step="any" className={inputCls} value={churnPct} onChange={(e) => parseNum(e.target.value, setChurnPct)} /></Field>
        <Field label="Milestones (comma separated, up to 8)"><input className={inputCls} value={milestones} onChange={(e) => setMilestones(e.target.value)} /></Field>
        <Field label="Goal, in followers"><input type="number" min={0} className={inputCls} value={goal} onChange={(e) => parseNum(e.target.value, setGoal)} /></Field>
        <Field label="Goal date (empty means a year from today)"><input type="date" className={inputCls} value={goalDate} onChange={(e) => setGoalDate(e.target.value)} /></Field>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Time to each milestone</span>
        <ul className="space-y-1 text-sm">
          {r.ms.map((m) => <li key={m}><strong>{fmtN(m)} followers</strong> — {m <= r.start ? 'reached' : `${fmtT(r.timeTo(m))}${r.timeTo(m) !== null ? ` (around ${cal(r.timeTo(m) || 0)})` : ''}`}</li>)}
        </ul>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Month</th><th className="py-2 pr-3">Calendar</th><th className="py-2 pr-3">Followers</th><th className="py-2">Change that month</th></tr></thead>
          <tbody>
            {r.months.slice(0, 25).map((f, i) => (
              <tr key={i} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-1.5 pr-3">{i === 0 ? 'Today' : `Month ${i}`}</td>
                <td className="py-1.5 pr-3">{i === 0 ? '—' : cal(i)}</td>
                <td className="py-1.5 pr-3 tabular-nums">{fmtN(f)}</td>
                <td className="py-1.5 tabular-nums">{i === 0 ? '—' : `${f - r.months[i - 1] >= 0 ? '+' : ''}${fmtN(f - r.months[i - 1])}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <DlBtn text={csv} filename="follower-growth.csv" label="Download CSV" type="text/csv" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset(['X', 2400, 'pct', 8, 60, 1])}>Example: X, 8% a month</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset(['Newsletter', 850, 'weekly', 8, 60, 0.8])}>Example: newsletter, 60 a week</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset(['YouTube', 12400, 'pct', 5, 60, 0.5])}>Example: YouTube, 5% a month</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset(['LinkedIn', 3200, 'weekly', 8, 150, 0.3])}>Example: LinkedIn, 150 a week</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Each month you lose the unfollow share of the followers you start the month with, then gain your growth: a percentage of your audience, or your weekly new followers times 4.35 weeks. Percentage growth compounds; a fixed weekly gain does not, and since unfollows grow with your audience it levels off where new followers equal the ones who leave. Dates use an average month of 30.4 days. Real growth comes in bursts, so read this as a pace check, not a promise. Nothing is sent anywhere.</p>
    </div>
  );
}

/* Freemium Conversion Calculator */

function FreemiumTool() {
  const [target, setTarget] = useState(10000);
  const [plan, setPlan] = useState(15);
  const [conv, setConv] = useState(3);
  const [signups, setSignups] = useState(1500);
  const [cur, setCur] = useState('$');
  const r = useMemo(() => {
    const paying = plan > 0 ? Math.ceil(Math.max(0, target) / plan) : 0;
    const free = conv > 0 ? Math.ceil(paying / (conv / 100)) : 0;
    const months = signups > 0 ? free / signups : 0;
    const perMonthYear = Math.ceil(free / 12);
    const signupValue = plan * (conv / 100);
    const band = conv < 2 ? 'below the usual 2–5% range' : conv <= 5 ? 'inside the usual 2–5% range' : conv <= 25 ? 'above typical freemium — closer to a trial' : 'trial-with-card territory, not freemium';
    return { paying, free, months, perMonthYear, signupValue, band };
  }, [target, plan, conv, signups]);
  const fmtM = (n: number) => cur + Math.round(n).toLocaleString('en-US');
  const summary = `Freemium: to reach ${fmtM(target)} MRR at ${fmtM(plan)} a month you need ${r.paying.toLocaleString('en-US')} paying customers. At ${conv}% free-to-paid conversion that takes ${r.free.toLocaleString('en-US')} free users — about ${Math.ceil(r.months)} months at ${signups.toLocaleString('en-US')} signups a month, ignoring churn. Each free signup is worth ${cur}${r.signupValue.toFixed(2)} in MRR.`;
  const preset = (p: [number, number, number, number]) => { setTarget(p[0]); setPlan(p[1]); setConv(p[2]); setSignups(p[3]); };
  return (
    <div className="space-y-4">
      <p className="text-sm">How many free users does your MRR goal take? Enter your target, your average paid plan and your free-to-paid conversion rate.</p>
      <p className="text-sm" role="status"><strong>Free users needed: {r.free.toLocaleString('en-US')}.</strong> To reach {fmtM(target)} MRR at {fmtM(plan)} a month you need {r.paying.toLocaleString('en-US')} paying customers. At {conv}% conversion that takes {r.free.toLocaleString('en-US')} free users, about {Math.ceil(r.months)} months of signups at today&apos;s pace.</p>
      <StatCards items={[
        ['Paying customers needed', r.paying.toLocaleString('en-US')],
        ['Months at your signup rate', `${Math.ceil(r.months)} months (ignoring churn)`],
        ['Signups needed per month', `${r.perMonthYear.toLocaleString('en-US')} to get there in a year`],
        ['Value of a free signup', `${cur}${r.signupValue.toFixed(2)} in MRR`],
        ['Conversion rate', `${conv}% — ${r.band}`],
        ['MRR if every free user converted', fmtM(r.free * plan)],
      ]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Currency">
          <select className={inputCls} value={cur} onChange={(e) => setCur(e.target.value)}>
            <option value="$">USD $</option><option value="€">EUR €</option><option value="£">GBP £</option><option value="₹">INR ₹</option>
          </select>
        </Field>
        <Field label={`Target MRR (${cur})`}><input type="number" min={0} className={inputCls} value={target} onChange={(e) => parseNum(e.target.value, setTarget)} /></Field>
        <Field label={`Average paid plan, per month (${cur})`}><input type="number" min={0} step="any" className={inputCls} value={plan} onChange={(e) => parseNum(e.target.value, setPlan)} /></Field>
        <Field label="Free to paid conversion (%)"><input type="number" min={0} step="any" className={inputCls} value={conv} onChange={(e) => parseNum(e.target.value, setConv)} /></Field>
        <Field label="Free signups per month"><input type="number" min={0} className={inputCls} value={signups} onChange={(e) => parseNum(e.target.value, setSignups)} /></Field>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">If conversion were</th><th className="py-2 pr-3">Free users needed</th><th className="py-2">Months at your signup rate</th></tr></thead>
          <tbody>
            {[1, 2, 3, 5, 10].map((c) => {
              const free = Math.ceil(r.paying / (c / 100));
              return (
                <tr key={c} className={'border-b border-[#e6e7ea] dark:border-[#323238]' + (c === conv ? ' font-bold' : '')}>
                  <td className="py-1.5 pr-3">{c}%{c === conv ? ' (yours)' : ''}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{free.toLocaleString('en-US')}</td>
                  <td className="py-1.5 tabular-nums">{signups > 0 ? Math.ceil(free / signups) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset([10000, 15, 3, 1500])}>Example: indie SaaS</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset([50000, 49, 4, 3000])}>Example: B2B freemium</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset([25000, 8, 1.5, 20000])}>Example: consumer app</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Paying customers needed is target MRR divided by the average paid plan, rounded up. Free users needed is that divided by the conversion rate; months is free users divided by monthly signups. Typical free-to-paid conversion is 2% to 5% for self-serve freemium; free trials with a card upfront convert far higher but get fewer signups. Measure conversion as the share of a signup cohort that ever pays, not a monthly snapshot. Churn is not included — paying customers who leave have to be replaced, so treat the timeline as a best case.</p>
    </div>
  );
}

/* Fully Loaded Employee Cost */

function FullyLoadedTool() {
  const [salary, setSalary] = useState(120000);
  const [taxPct, setTaxPct] = useState(8);
  const [benefitPct, setBenefitPct] = useState(12);
  const [equip, setEquip] = useState(2500);
  const [equipYears, setEquipYears] = useState(3);
  const [software, setSoftware] = useState(200);
  const [office, setOffice] = useState(250);
  const [recruiting, setRecruiting] = useState(15000);
  const [stayYears, setStayYears] = useState(3);
  const [hires, setHires] = useState(1);
  const [hours, setHours] = useState(2080);
  const [cur, setCur] = useState('$');
  const r = useMemo(() => {
    const rows: [string, number][] = [
      ['Salary', Math.max(0, salary)],
      ['Employer taxes', Math.max(0, salary) * Math.max(0, taxPct) / 100],
      ['Benefits', Math.max(0, salary) * Math.max(0, benefitPct) / 100],
      ['Equipment', Math.max(0, equip) / Math.max(0.25, equipYears)],
      ['Software', Math.max(0, software) * 12],
      ['Office and other', Math.max(0, office) * 12],
      ['Recruiting', Math.max(0, recruiting) / Math.max(0.25, stayYears)],
    ];
    const total = rows.reduce((a, [, v]) => a + v, 0);
    const firstYear = rows[0][1] + rows[1][1] + rows[2][1] + Math.max(0, equip) + rows[4][1] + rows[5][1] + Math.max(0, recruiting);
    return { rows, total, firstYear, multiple: salary > 0 ? total / salary : 0, onTop: total - Math.max(0, salary) };
  }, [salary, taxPct, benefitPct, equip, equipYears, software, office, recruiting, stayYears]);
  const fmtM = (n: number) => cur + Math.round(n).toLocaleString('en-US');
  const summary = `Fully loaded cost: a ${fmtM(salary)} salary really costs about ${fmtM(r.total)} a year per hire (${fmtM(r.total / 12)} a month, ${r.multiple.toFixed(2)}x the salary, ${fmtM(r.onTop)} on top). First-year cash is ${fmtM(r.firstYear)} with equipment and recruiting paid up front. For ${hires} hire${hires === 1 ? '' : 's'}: ${fmtM(r.total * hires)} a year.`;
  const preset = (p: number[]) => {
    setSalary(p[0]); setTaxPct(p[1]); setBenefitPct(p[2]); setEquip(p[3]); setEquipYears(p[4]);
    setSoftware(p[5]); setOffice(p[6]); setRecruiting(p[7]); setStayYears(p[8]); setHires(p[9]);
  };
  return (
    <div className="space-y-4">
      <p className="text-sm">A salary is only part of what a hire costs. Add employer taxes, benefits, kit, software and hiring costs to see the real monthly and yearly cost.</p>
      <p className="text-sm" role="status"><strong>Fully loaded cost per hire: {fmtM(r.total)} a year.</strong> A {fmtM(salary)} salary really costs about {fmtM(r.total)} a year, or {fmtM(r.total / 12)} a month — {r.multiple.toFixed(2)} times the salary.</p>
      <StatCards items={[
        ['Per month, per hire', fmtM(r.total / 12)],
        ['Multiple of salary', `${r.multiple.toFixed(2)}x (${fmtM(r.onTop)} a year on top)`],
        ['First-year cash, per hire', `${fmtM(r.firstYear)} (equipment and recruiting up front)`],
        ['Per paid hour', `${cur}${(hours > 0 ? r.total / hours : 0).toFixed(2)} (${hours.toLocaleString('en-US')} hours a year)`],
        [`Total for ${hires} hire${hires === 1 ? '' : 's'}`, `${fmtM(r.total * hires)} a year, ${fmtM(r.total * hires / 12)} a month`],
        ['First-year cash, all hires', fmtM(r.firstYear * hires)],
      ]} />
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Cost per hire</th><th className="py-2 pr-3">Per month</th><th className="py-2 pr-3">Per year</th><th className="py-2">Share</th></tr></thead>
          <tbody>
            {r.rows.map(([k, v]) => (
              <tr key={k} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-1.5 pr-3">{k}</td>
                <td className="py-1.5 pr-3 tabular-nums">{fmtM(v / 12)}</td>
                <td className="py-1.5 pr-3 tabular-nums">{fmtM(v)}</td>
                <td className="py-1.5 tabular-nums">{r.total > 0 ? Math.round((v / r.total) * 100) : 0}%</td>
              </tr>
            ))}
            <tr className="font-bold"><td className="py-1.5 pr-3">Total</td><td className="py-1.5 pr-3 tabular-nums">{fmtM(r.total / 12)}</td><td className="py-1.5 pr-3 tabular-nums">{fmtM(r.total)}</td><td className="py-1.5">100%</td></tr>
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Currency">
          <select className={inputCls} value={cur} onChange={(e) => setCur(e.target.value)}>
            <option value="$">USD $</option><option value="€">EUR €</option><option value="£">GBP £</option><option value="₹">INR ₹</option>
          </select>
        </Field>
        <Field label={`Yearly salary, gross (${cur})`}><input type="number" min={0} className={inputCls} value={salary} onChange={(e) => parseNum(e.target.value, setSalary)} /></Field>
        <Field label="Employer taxes (% of salary)"><input type="number" min={0} step="any" className={inputCls} value={taxPct} onChange={(e) => parseNum(e.target.value, setTaxPct)} /></Field>
        <Field label="Benefits (% of salary)"><input type="number" min={0} step="any" className={inputCls} value={benefitPct} onChange={(e) => parseNum(e.target.value, setBenefitPct)} /></Field>
        <Field label={`Equipment per hire, paid once (${cur})`}><input type="number" min={0} className={inputCls} value={equip} onChange={(e) => parseNum(e.target.value, setEquip)} /></Field>
        <Field label="Equipment lasts (years)"><input type="number" min={0.25} step="any" className={inputCls} value={equipYears} onChange={(e) => parseNum(e.target.value, setEquipYears)} /></Field>
        <Field label={`Software per month (${cur})`}><input type="number" min={0} className={inputCls} value={software} onChange={(e) => parseNum(e.target.value, setSoftware)} /></Field>
        <Field label={`Office and other per month (${cur})`}><input type="number" min={0} className={inputCls} value={office} onChange={(e) => parseNum(e.target.value, setOffice)} /></Field>
        <Field label={`Recruiting cost, paid once (${cur})`}><input type="number" min={0} className={inputCls} value={recruiting} onChange={(e) => parseNum(e.target.value, setRecruiting)} /></Field>
        <Field label="Expected stay (years)"><input type="number" min={0.25} step="any" className={inputCls} value={stayYears} onChange={(e) => parseNum(e.target.value, setStayYears)} /></Field>
        <Field label="Hires like this"><input type="number" min={1} className={inputCls} value={hires} onChange={(e) => parseNum(e.target.value, setHires)} /></Field>
        <Field label="Paid hours a year"><input type="number" min={1} className={inputCls} value={hours} onChange={(e) => parseNum(e.target.value, setHours)} /></Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset([120000, 8, 12, 2500, 3, 200, 250, 15000, 3, 1])}>Example: typical US (rough)</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset([80000, 13, 8, 2000, 3, 150, 300, 10000, 3, 1])}>Example: typical UK (rough)</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset([70000, 35, 5, 2000, 3, 150, 250, 9000, 4, 1])}>Example: EU, high charges (rough)</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => preset([90000, 8, 6, 1800, 3, 120, 100, 3000, 3, 3])}>Example: lean remote team of 3</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Equipment is spread over the years it lasts and recruiting over the expected stay; first-year cash counts both in full. Tax and benefit rates in the presets are rough typical figures — very roughly US employer taxes 7–10%, UK 11–15%, much of the EU 15–45% — and real rates vary by country, state, salary level and plan, with some taxes stopping at a salary cap. This is an estimate, not tax, legal or financial advice; check with your payroll provider or accountant.</p>
    </div>
  );
}

/* GDPR Checklist */

interface GdprStep117 { title: string; why: string }
const GDPR117: [string, GdprStep117[]][] = [
  ['Map your data', [
    { title: 'List the personal data you collect and where it lives', why: 'App database, analytics, email, support desk, payments, spreadsheets and backups. You cannot protect, export or delete data you do not know you have.' },
    { title: 'Write down the purpose of each use', why: 'Data collected for one purpose cannot simply be reused for an unrelated one. Clear purposes make every later step easier.' },
    { title: 'Cut the data you do not need', why: 'Data minimisation: collect only what each purpose needs. Every field you drop is one less thing to secure, explain and delete.' },
    { title: 'Keep a record of processing activities (Article 30)', why: 'The under-250 exemption only helps if processing is occasional, low-risk and free of special category or criminal data — most SaaS does not qualify.' },
    { title: 'Keep a processor record for customer data', why: 'If business customers put their users\u2019 data in your product, you process it for them and Article 30 asks processors for their own record.' },
    { title: 'Set a retention period for each kind of data', why: 'Keep personal data no longer than its purpose needs. Some records, such as invoices, have minimum periods set by tax law.' },
    { title: 'Delete or anonymise data on schedule', why: 'A retention period only counts if something enforces it: a scheduled job, a reminder, or the settings in each tool.' },
  ]],
  ['Lawful basis and consent', [
    { title: 'Choose a lawful basis for each purpose (Article 6)', why: 'There are six. Running the account usually rests on contract; fraud prevention and security often on legitimate interests.' },
    { title: 'Write a balancing test for legitimate interests', why: 'You must show your interest is not overridden by people\u2019s interests and rights, and regulators expect that reasoning written down.' },
    { title: 'Make consent freely given, specific and easy to withdraw', why: 'No pre-ticked boxes or consent bundled into the terms, withdrawing as easy as giving, and a record of who agreed to what and when.' },
    { title: 'Get consent for marketing emails, or check the soft opt-in', why: 'Marketing to individuals generally needs prior consent; existing customers may be emailable about similar products with an opt-out at collection and in every email. Business-address rules vary by country.' },
    { title: 'Check for special category data and children', why: 'Health, biometric, religious and similar data need an extra Article 9 condition. Where consent covers children, the age is 13 to 16 depending on the country.' },
  ]],
  ['Privacy notice', [
    { title: 'Publish a privacy notice in plain language', why: 'Articles 13 and 14 list what it must cover: who you are, purposes and lawful bases, recipients, transfers, retention, rights and complaining to a regulator.' },
    { title: 'Link it where you collect data', why: 'Sign-up, forms, the app and emails — people should get the information when data is collected, not only from a footer page.' },
    { title: 'Name your legitimate interests and privacy contact', why: 'The notice must say which legitimate interests you rely on and how to reach you (and your DPO, if you have one).' },
    { title: 'Update the notice when things change', why: 'A new tool, purpose or country makes an old notice wrong in itself, and business customers read it during security reviews.' },
  ]],
  ['Cookies and tracking', [
    { title: 'Audit cookies, pixels, SDKs and local storage', why: 'The ePrivacy rules cover storing or reading any information on a device, not only cookies. Tag managers and embedded videos often add their own.' },
    { title: 'Ask before setting anything not strictly necessary', why: 'Analytics and advertising cookies need prior consent. Login or basket cookies that a requested service needs do not.' },
    { title: 'Make refusing as easy as accepting', why: 'Pre-ticked boxes are not valid consent, and many regulators expect reject to be as visible as accept, with nothing optional loaded before the choice.' },
    { title: 'Let people change their choice and keep consent records', why: 'A cookie settings link in the footer and a log of consents let you prove what each visitor agreed to.' },
    { title: 'Check analytics against your regulator\u2019s guidance', why: 'Some regulators, such as France\u2019s CNIL, allow narrow exemptions for privacy-friendly measurement. Most analytics and ad tools still need consent.' },
  ]],
  ['Processors and DPAs', [
    { title: 'List every vendor that handles personal data', why: 'Hosting, email, analytics, support, payments, CRM and AI tools — and whether each is your processor or a separate controller.' },
    { title: 'Sign a data processing agreement with each processor (Article 28)', why: 'The contract must cover instructions, confidentiality, security, sub-processors, help with requests and deletion at the end. Most vendors offer a standard DPA.' },
    { title: 'Check each vendor\u2019s security first', why: 'You may only use processors giving sufficient guarantees. A security page, SOC 2 or ISO 27001 report, or a questionnaire helps decide.' },
    { title: 'Offer your own DPA to business customers', why: 'When customers put their users\u2019 data in your product you are their processor, and they need an Article 28 contract with you.' },
    { title: 'Publish a sub-processor list and warn before changes', why: 'Under a general authorisation, customers must get a chance to object before a sub-processor changes.' },
  ]],
  ['International transfers', [
    { title: 'Find out where each vendor stores and accesses data', why: 'A transfer includes remote access, such as a support team in another country viewing your users\u2019 data.' },
    { title: 'Rely on adequacy decisions where they exist', why: 'The European Commission recognises some countries, such as Switzerland and Japan, as adequately protective; transfers there need no extra safeguards.' },
    { title: 'For US vendors, check Data Privacy Framework certification', why: 'The EU–US Data Privacy Framework covers US companies that self-certify — check the vendor is listed as active on the official DPF list.' },
    { title: 'Use Standard Contractual Clauses for other transfers', why: 'Most vendor DPAs include the Commission\u2019s SCCs; you also need a transfer impact assessment of the destination\u2019s laws.' },
    { title: 'Say in the privacy notice where data goes', why: 'People have a right to know their data leaves the EEA and which safeguard covers it.' },
  ]],
  ['People\u2019s rights', [
    { title: 'Give people a clear way to make a request', why: 'An email address or form in the privacy notice. Requests also arrive through support and social media, so the team must recognise them.' },
    { title: 'Answer requests within one month', why: 'Extend by two more months for complex or numerous requests if you tell the person within the first month. Requests are free unless manifestly unfounded or excessive.' },
    { title: 'Check identity before handing over or deleting data', why: 'Ask only for what confirms it is really them, such as a reply from the account\u2019s email address.' },
    { title: 'Be able to export a user\u2019s data', why: 'Access (Article 15) gives people a copy of their data; portability (Article 20) a structured, commonly used, machine-readable file.' },
    { title: 'Be able to correct and delete data everywhere', why: 'Including every tool it was copied to. For backups, many teams let them expire on a fixed schedule and re-apply deletions after a restore.' },
    { title: 'Stop direct marketing as soon as someone objects', why: 'The right to object to direct marketing is absolute — unsubscribe links must work, every time.' },
  ]],
  ['Security and breaches', [
    { title: 'Encrypt personal data in transit and at rest', why: 'Article 32 asks for security appropriate to the risk and names encryption and pseudonymisation as examples.' },
    { title: 'Limit access, with MFA on admin accounts', why: 'Least privilege, individual accounts and multi-factor authentication make a stolen password far less dangerous.' },
    { title: 'Back up, and test that restores work', why: 'Article 32 includes being able to restore access to personal data in good time after an incident.' },
    { title: 'Write a breach response plan', why: 'Who decides, who investigates, who tells customers. A breach includes data lost, leaked, wrongly changed or made unavailable — not only hacks.' },
    { title: 'Report breaches to the regulator within 72 hours where required', why: 'Notify within 72 hours of becoming aware unless the breach is unlikely to risk people. Tell affected people without undue delay when risk is high; as a processor, tell customers without undue delay.' },
    { title: 'Log every breach, reported or not', why: 'Article 33 asks you to document the facts, the effects and what you did, so the regulator can check your decisions.' },
  ]],
  ['Accountability', [
    { title: 'Decide whether you need a Data Protection Officer', why: 'Required for public bodies and where core activities involve large-scale regular monitoring or large-scale special category or criminal data. Some countries, such as Germany, add thresholds.' },
    { title: 'If you appoint a DPO, publish contact details and tell your regulator', why: 'Article 37 asks for both, and the DPO must be able to work independently and report to the highest management level.' },
    { title: 'Run a DPIA before high-risk processing', why: 'Article 35 requires a data protection impact assessment for processing likely to result in high risk — new tracking, profiling or large-scale sensitive data.' },
    { title: 'Build privacy into new features (Article 25)', why: 'Data protection by design and by default: the most private setting is the starting point, not an option buried in settings.' },
    { title: 'Train everyone who touches personal data', why: 'Support, sales and engineering all handle requests, exports and deletions. A short yearly refresher beats a policy nobody has read.' },
    { title: 'Review the whole checklist on a schedule', why: 'Vendors, purposes and countries change. A quarterly review keeps the record, notice and DPAs matching reality.' },
  ]],
];

function GdprChecklistTool() {
  const [product, setProduct] = useState('');
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [na, setNa] = useState<Record<string, boolean>>({});
  const [own, setOwn] = useState<{ section: number; title: string }[]>([]);
  const [draft, setDraft] = useState<Record<number, string>>({});
  const [showWhy, setShowWhy] = useState(true);
  const [hideDone, setHideDone] = useState(false);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('zp-gdpr-checklist-117');
      if (raw) { const s = JSON.parse(raw); setProduct(s.product || ''); setDone(s.done || {}); setNa(s.na || {}); setOwn(s.own || []); }
    } catch { /* storage unavailable */ }
  }, []);
  useEffect(() => {
    try { window.localStorage.setItem('zp-gdpr-checklist-117', JSON.stringify({ product, done, na, own })); } catch { /* storage unavailable */ }
  }, [product, done, na, own]);
  const all = GDPR117.flatMap(([section, steps], si) => [
    ...steps.map((s, i) => ({ key: `${si}-${i}`, section, si, title: s.title, why: s.why })),
    ...own.filter((o) => o.section === si).map((o, i) => ({ key: `own-${si}-${i}`, section, si, title: o.title, why: 'Your own step.' })),
  ]);
  const applicable = all.filter((s) => !na[s.key]);
  const doneCount = applicable.filter((s) => done[s.key]).length;
  const pct = applicable.length ? Math.round((doneCount / applicable.length) * 100) : 100;
  const next = applicable.find((s) => !done[s.key]);
  const md = [`# GDPR checklist${product.trim() ? ` — ${product.trim()}` : ''}`, '', `${doneCount} of ${applicable.length} steps done (${pct}%).`, '',
    ...GDPR117.flatMap(([section], si) => [`## ${section}`, '',
      ...all.filter((s) => s.si === si).map((s) => `- [${done[s.key] ? 'x' : ' '}] ${s.title}${na[s.key] ? ' (not needed)' : ''}`), ''])].join('\n');
  return (
    <div className="space-y-4">
      <p className="text-sm">A step-by-step GDPR checklist for small SaaS teams, from mapping your data to DPAs, cookie consent, data requests and breach reporting. Each step says why it matters.</p>
      <p className="text-sm" role="status"><strong>{pct}% done — {doneCount} of {applicable.length} steps.</strong>{next ? ` Next up: ${next.title}.` : ' Every applicable step is ticked.'}</p>
      <div className="h-3 overflow-hidden rounded-full bg-[#e6e7ea] dark:bg-[#323238]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist progress">
        <div className="h-full bg-[#2b8bf2]" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Product or company (optional, used as the export title)"><input className={inputCls} value={product} onChange={(e) => setProduct(e.target.value)} /></Field>
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={showWhy} onChange={(e) => setShowWhy(e.target.checked)} />Show why each step matters</label>
          <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} />Hide steps that are done</label>
        </div>
      </div>
      <p className="text-sm"><strong>Deadlines to know:</strong> one month to answer a request to access, correct, delete or export data (extendable by two months for complex requests), and 72 hours from becoming aware of a personal data breach to notify the regulator, unless it is unlikely to put people at risk. A practical checklist, not legal advice — for anything high risk or unclear, ask a data protection lawyer or your regulator.</p>
      {GDPR117.map(([section], si) => {
        const steps = all.filter((s) => s.si === si);
        const secApplicable = steps.filter((s) => !na[s.key]);
        const secDone = secApplicable.filter((s) => done[s.key]).length;
        return (
          <div key={section} className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
            <h3 className="text-base font-bold">{section} <span className="text-sm font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">{secDone} of {secApplicable.length}</span></h3>
            <ul className="mt-2 space-y-2">
              {steps.filter((s) => !(hideDone && done[s.key] && !na[s.key])).map((s) => (
                <li key={s.key} className="flex flex-wrap items-start gap-2">
                  <label className="flex min-h-[44px] flex-1 items-start gap-2 text-sm">
                    <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={!!done[s.key]} disabled={!!na[s.key]}
                      onChange={(e) => setDone({ ...done, [s.key]: e.target.checked })} />
                    <span>
                      <span className={done[s.key] ? 'line-through opacity-60' : 'font-semibold'}>{s.title}</span>
                      {na[s.key] && <span className="opacity-60"> (not needed)</span>}
                      {showWhy && <span className="block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{s.why}</span>}
                    </span>
                  </label>
                  <button type="button" className="btn-secondary min-h-[44px] px-3 text-xs" onClick={() => setNa({ ...na, [s.key]: !na[s.key] })}>
                    {na[s.key] ? 'Needed after all' : 'Not needed'}
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <input aria-label={`Add a step to ${section}`} className="input-field min-h-[44px] flex-1" placeholder="Add your own step…" value={draft[si] || ''}
                onChange={(e) => setDraft({ ...draft, [si]: e.target.value })} />
              <button type="button" className="btn-secondary min-h-[44px]" onClick={() => {
                const t = (draft[si] || '').trim(); if (!t) return;
                setOwn([...own, { section: si, title: t }]); setDraft({ ...draft, [si]: '' });
              }}>Add a step</button>
            </div>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={md} label="Copy as Markdown" />
        <DlBtn text={md} filename="gdpr-checklist.md" label="Download .md" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setDone({})}>Untick everything</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setDone({}); setNa({}); setOwn([]); setProduct(''); }}>Reset to the starter checklist</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Some steps only apply in certain cases, such as a DPO or an EU representative — mark those Not needed and they leave the total. Your ticks and own steps are saved in this browser only; nothing is sent anywhere.</p>
    </div>
  );
}


/* ---------------- Batch 118: brokefounder pack part 12 ---------------- */
/* Google Ads Preview (responsive search ad) */

const wideLen118 = (s: string) => [...s].reduce((a, ch) => a + (/[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/.test(ch) ? 2 : 1), 0);
const csvCell118 = (v: string | number) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

interface AdPart118 { text: string; pin: number }
const ADS_H0: AdPart118[] = [
  'Invoicing That Chases Itself', 'Get Paid 2x Faster', 'Simple Invoicing Software',
  'Automatic Payment Reminders', 'Invoicing Software for Teams', 'Card Payments Built In',
  'Stop Chasing Late Payments', 'Free for 10 Invoices', 'Set Up in 5 Minutes',
].map((text, i) => ({ text, pin: i === 0 ? 1 : 0 }));
const ADS_D0: AdPart118[] = [
  'Send invoices that follow up on their own. Reminders stop the moment a client pays.',
  'Take card and bank payments on every invoice. See who paid and who is late at a glance.',
  'Free for your first 10 invoices, then $12 a month. Cancel any time, no card to start.',
].map((text) => ({ text, pin: 0 }));

function pickCombo118(parts: AdPart118[], slots: number, shuffle: boolean): number[] {
  const filled = parts.map((p, i) => ({ p, i })).filter((x) => x.p.text.trim());
  const out: number[] = [];
  for (let pos = 1; pos <= slots; pos++) {
    const pinned = filled.filter((x) => x.p.pin === pos && !out.includes(x.i));
    const pool = pinned.length ? pinned : filled.filter((x) => x.p.pin === 0 && !out.includes(x.i));
    if (!pool.length) break;
    out.push(shuffle ? pool[Math.floor(Math.random() * pool.length)].i : pool[0].i);
  }
  return out;
}

function GoogleAdsPreviewTool() {
  const [finalUrl, setFinalUrl] = useState('https://acme.com/invoicing');
  const [path1, setPath1] = useState('invoicing');
  const [path2, setPath2] = useState('freelancers');
  const [business, setBusiness] = useState('Acme');
  const [keyword, setKeyword] = useState('invoicing software');
  const [heads, setHeads] = useState<AdPart118[]>(() => [...ADS_H0, ...Array.from({ length: 6 }, () => ({ text: '', pin: 0 }))]);
  const [descs, setDescs] = useState<AdPart118[]>(() => [...ADS_D0, { text: '', pin: 0 }]);
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop');
  const [combo, setCombo] = useState(1);
  const [hPick, setHPick] = useState<number[]>(() => pickCombo118([...ADS_H0, ...Array.from({ length: 6 }, () => ({ text: '', pin: 0 }))], 3, false));
  const [dPick, setDPick] = useState<number[]>(() => pickCombo118([...ADS_D0, { text: '', pin: 0 }], 2, false));

  const r = useMemo(() => {
    const h = heads.filter((x) => x.text.trim());
    const d = descs.filter((x) => x.text.trim());
    const checks: { level: 'Fix' | 'Check' | 'OK'; text: string }[] = [];
    const dup = (arr: AdPart118[], label: string) => {
      const seen = new Map<string, number>();
      arr.forEach((x) => { const k = x.text.trim().toLowerCase(); if (k) seen.set(k, (seen.get(k) || 0) + 1); });
      seen.forEach((n, k) => { if (n > 1) checks.push({ level: 'Fix', text: `Duplicate ${label}: "${k}" appears ${n} times. Google rejects duplicate headlines and descriptions.` }); });
    };
    dup(heads, 'headline'); dup(descs, 'description');
    heads.forEach((x, i) => {
      if (!x.text.trim()) return;
      if (wideLen118(x.text) > 30) checks.push({ level: 'Fix', text: `Headline ${i + 1} is ${wideLen118(x.text)} of 30 characters — too long to save.` });
      if (x.text.includes('!')) checks.push({ level: 'Fix', text: `Headline ${i + 1} has an exclamation mark. Google does not allow them in headlines.` });
    });
    descs.forEach((x, i) => {
      if (!x.text.trim()) return;
      if (wideLen118(x.text) > 90) checks.push({ level: 'Fix', text: `Description ${i + 1} is ${wideLen118(x.text)} of 90 characters — too long to save.` });
      if ((x.text.match(/!/g) || []).length > 1) checks.push({ level: 'Fix', text: `Description ${i + 1} has more than one exclamation mark. One per description is the limit.` });
    });
    [...heads, ...descs].forEach((x) => {
      const caps = x.text.split(/\s+/).filter((w) => /^[A-Z]{3,}$/.test(w.replace(/[^A-Za-z]/g, '')));
      if (caps.length) checks.push({ level: 'Check', text: `Capitals for emphasis (${caps.join(', ')}) in "${x.text.trim()}". Google can reject that; use normal case.` });
      if (/([!?.])\1|(\$)\2/.test(x.text)) checks.push({ level: 'Check', text: `Repeated punctuation in "${x.text.trim()}" — a common rejection reason.` });
    });
    if (wideLen118(path1) > 15) checks.push({ level: 'Fix', text: `Path 1 is ${wideLen118(path1)} of 15 characters.` });
    if (wideLen118(path2) > 15) checks.push({ level: 'Fix', text: `Path 2 is ${wideLen118(path2)} of 15 characters.` });
    if (!/^https?:\/\/[^\s]+\.[^\s]+/.test(finalUrl.trim())) checks.push({ level: 'Fix', text: 'The final URL does not look like a full web address (it needs https:// and a domain).' });
    if (h.length < 3) checks.push({ level: 'Fix', text: `Only ${h.length} headline${h.length === 1 ? '' : 's'} — a responsive search ad needs at least 3.` });
    if (d.length < 2) checks.push({ level: 'Fix', text: `Only ${d.length} description${d.length === 1 ? '' : 's'} — at least 2 are required.` });
    if (d.length >= 2 && d.length < 4) checks.push({ level: 'Check', text: `${d.length} descriptions. Adding all 4 gives Google more to combine.` });
    if (h.length >= 3 && h.length < 9) checks.push({ level: 'Check', text: `${h.length} headlines. More headlines (up to 15) give Google more combinations to test.` });
    const kw = keyword.trim().toLowerCase();
    if (kw) {
      const n = h.filter((x) => x.text.toLowerCase().includes(kw)).length;
      checks.push(n
        ? { level: 'OK', text: `${n} headline${n === 1 ? '' : 's'} contain "${keyword.trim()}".` }
        : { level: 'Check', text: `No headline contains your main keyword "${keyword.trim()}". Matching the search tends to lift click rate.` });
    }
    const pinned = heads.filter((x) => x.text.trim() && x.pin > 0).length + descs.filter((x) => x.text.trim() && x.pin > 0).length;
    const pinPerPos = [1, 2, 3].map((pos) => heads.filter((x) => x.text.trim() && x.pin === pos).length);
    if (pinPerPos.every((n) => n === 1)) checks.push({ level: 'Check', text: 'One headline is pinned to each position, so only one combination can ever show. Pin two or three to a position to keep some rotation.' });
    else if (pinned >= 4) checks.push({ level: 'Check', text: `${pinned} parts are pinned. Every pin cuts the combinations Google can test — pin only what must always show.` });
    let domain = finalUrl.trim().replace(/^https?:\/\//, '').split('/')[0];
    const display = domain + (path1.trim() ? '/' + path1.trim() : '') + (path2.trim() ? '/' + path2.trim() : '');
    // Desktop third headline: estimate rendered width at 20px Arial.
    const shownH = hPick.map((i) => heads[i]?.text.trim()).filter(Boolean) as string[];
    let thirdFits = true;
    if (typeof document !== 'undefined' && shownH.length === 3) {
      const cv = document.createElement('canvas'); const ctx = cv.getContext('2d');
      if (ctx) { ctx.font = '20px Arial, sans-serif'; thirdFits = ctx.measureText(shownH.join(' | ')).width <= 600; }
    }
    const visibleH = device === 'desktop' && shownH.length === 3 && !thirdFits ? shownH.slice(0, 2) : shownH;
    const shownD = dPick.map((i) => descs[i]?.text.trim()).filter(Boolean) as string[];
    const fixes = checks.filter((c) => c.level === 'Fix').length;
    return { h, d, checks, pinned, display, shownH, visibleH, shownD, thirdFits, fixes };
  }, [heads, descs, path1, path2, finalUrl, keyword, hPick, dPick, device]);

  const shuffle = () => { setHPick(pickCombo118(heads, 3, true)); setDPick(pickCombo118(descs, 2, true)); setCombo((c) => c + 1); };
  const exportRow = useMemo(() => {
    const cols: string[] = []; const vals: string[] = [];
    heads.forEach((x, i) => { cols.push(`Headline ${i + 1}`, `Headline ${i + 1} position`); vals.push(x.text.trim(), x.text.trim() && x.pin ? String(x.pin) : ''); });
    descs.forEach((x, i) => { cols.push(`Description ${i + 1}`, `Description ${i + 1} position`); vals.push(x.text.trim(), x.text.trim() && x.pin ? String(x.pin) : ''); });
    cols.push('Path 1', 'Path 2', 'Final URL'); vals.push(path1.trim(), path2.trim(), finalUrl.trim());
    return { csv: cols.map(csvCell118).join(',') + '\n' + vals.map(csvCell118).join(',') + '\n', tsv: cols.join('\t') + '\n' + vals.join('\t') + '\n' };
  }, [heads, descs, path1, path2, finalUrl]);

  const partRows = (parts: AdPart118[], set: (p: AdPart118[]) => void, label: string, limit: number, maxPin: number) => (
    <div className="space-y-2">
      {parts.map((p, i) => (
        <div key={i} className="flex flex-wrap items-end gap-2">
          <div className="min-w-[220px] flex-1">
            <Field label={`${label} ${i + 1} — ${wideLen118(p.text)} / ${limit}`}>
              <input className={inputCls} value={p.text} aria-label={`${label} ${i + 1}`}
                onChange={(e) => { const next = [...parts]; next[i] = { ...p, text: e.target.value }; set(next); }} />
            </Field>
          </div>
          <Field label="Pin">
            <select className={inputCls} value={p.pin} aria-label={`Pin for ${label.toLowerCase()} ${i + 1}`}
              onChange={(e) => { const next = [...parts]; next[i] = { ...p, pin: parseInt(e.target.value, 10) }; set(next); }}>
              <option value={0}>No pin</option>
              {Array.from({ length: maxPin }, (_, k) => <option key={k + 1} value={k + 1}>Pin {k + 1}</option>)}
            </select>
          </Field>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <p className="text-sm">Write a responsive search ad and see how Google might show it on desktop and phone. Shuffle combinations, catch what gets ads rejected, and export it for Google Ads Editor.</p>
      <p className="text-sm" role="status"><strong>{r.h.length} headlines, {r.d.length} descriptions.</strong> {r.fixes ? `${r.fixes} thing${r.fixes === 1 ? '' : 's'} to fix before Google will accept this ad.` : 'Nothing likely to be rejected. A few things could make the ad stronger.'}</p>
      <div className="rounded-xl border border-[#e6e7ea] bg-white p-4 dark:border-[#323238] dark:bg-[#161618]">
        <p className="text-xs font-semibold text-[#7b7f8a] dark:text-[#9a9aa0]">{device === 'desktop' ? 'Desktop' : 'Phone'}, combination {combo} · headlines {hPick.map((i) => i + 1).join(', ')} · descriptions {dPick.map((i) => i + 1).join(', ')}</p>
        <p className="mt-2 text-xs font-bold">Sponsored</p>
        <p className="text-sm"><span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#e8f0fe] font-bold text-[#1a56db]">{(business.trim()[0] || 'A').toUpperCase()}</span><strong>{business.trim() || 'Your business'}</strong></p>
        <p className="text-xs text-[#4b505c] dark:text-[#b4b6be]">{r.display}</p>
        <p className="mt-1 text-lg leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">{r.visibleH.join(' | ') || 'Your headlines will show here'}</p>
        <p className="text-sm text-[#4b505c] dark:text-[#b4b6be]">{r.shownD.join(' ')}</p>
        {device === 'desktop' && r.shownH.length === 3 && !r.thirdFits && <p className="mt-1 text-xs">The third headline does not fit the desktop line (about 600 px), so Google would drop it here.</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={shuffle}>Shuffle combination</button>
        <button type="button" className="btn-secondary min-h-[44px]" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Desktop</button>
        <button type="button" className="btn-secondary min-h-[44px]" aria-pressed={device === 'phone'} onClick={() => setDevice('phone')}>Phone</button>
        <DlBtn text={exportRow.csv} filename="responsive-search-ad.csv" label="Download CSV for Google Ads Editor" type="text/csv" />
        <CopyBtn text={exportRow.tsv} label="Copy row for pasting" />
      </div>
      <StatCards items={[
        ['Headlines', `${r.h.length} of 15 — at least 3; more gives Google room`],
        ['Descriptions', `${r.d.length} of 4 — at least 2`],
        ['Pinned', `${r.pinned} — fewer pins, more combinations`],
      ]} />
      <div>
        <h3 className="mb-2 text-sm font-bold">Checks</h3>
        <ul className="space-y-1 text-sm">
          {r.checks.map((c, i) => <li key={i}><strong>{c.level}:</strong> {c.text}</li>)}
        </ul>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Final URL"><input className={inputCls} value={finalUrl} onChange={(e) => setFinalUrl(e.target.value)} /></Field>
        <Field label="Business name (preview only)"><input className={inputCls} value={business} onChange={(e) => setBusiness(e.target.value)} /></Field>
        <Field label={`Path 1 — ${wideLen118(path1)} / 15`}><input className={inputCls} value={path1} onChange={(e) => setPath1(e.target.value)} /></Field>
        <Field label={`Path 2 — ${wideLen118(path2)} / 15`}><input className={inputCls} value={path2} onChange={(e) => setPath2(e.target.value)} /></Field>
        <Field label="Main keyword (checked against your headlines)"><input className={inputCls} value={keyword} onChange={(e) => setKeyword(e.target.value)} /></Field>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-bold">Headlines ({r.h.length} of 15, up to 30 characters each)</h3>
        {partRows(heads, setHeads, 'Headline', 30, 3)}
      </div>
      <div>
        <h3 className="mb-2 text-sm font-bold">Descriptions ({r.d.length} of 4, up to 90 characters each)</h3>
        {partRows(descs, setDescs, 'Description', 90, 2)}
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Google picks and orders the parts itself, so every search can show a different mix. Pins fix a part to a position — use them only when something must always show there, like a brand name or a disclaimer. Wide characters (Chinese, Japanese, Korean) count as two. The export has Headline 1 to 15, Description 1 to 4, a position column after each, Path 1, Path 2 and Final URL; check the column names in your version of Google Ads Editor and add Campaign and Ad group columns before importing. This preview is a lookalike, not a screenshot: layouts change and extras like sitelinks are left out. Everything runs in your browser.</p>
    </div>
  );
}

/* Google Ads Search Terms Analyzer */

interface TermRow118 { term: string; campaign: string; clicks: number; cost: number; conv: number; value: number; added: boolean }
const ST_SAMPLE118: TermRow118[] = [
  // Converting terms (value = conversions x 108 in this sample)
  ['invoicing software for freelancers', 'Search | Invoicing | US', 84, 302.40, 11, true],
  ['invoice software small business', 'Search | Invoicing | US', 76, 268.10, 7, true],
  ['invoice app', 'Search | Invoicing | US', 52, 168.90, 6, false],
  ['online invoicing', 'Search | Invoicing | US', 44, 152.10, 4, true],
  ['invoicing software', 'Search | Invoicing | US', 68, 244.40, 4, true],
  ['freshbooks alternative', 'Search | Competitors', 48, 156.60, 3, true],
  ['best invoicing software', 'Search | Invoicing | US', 50, 171.60, 3, false],
  ['freelance invoice tool', 'Search | Invoicing | US', 18, 59.40, 2, false],
  ['recurring invoice software', 'Search | Invoicing | US', 20, 64.40, 2, false],
  ['simple invoicing software', 'Search | Invoicing | US', 26, 81.90, 2, false],
  ['invoice generator', 'Search | Invoicing | US', 46, 158.40, 2, true],
  ['invoicing app for contractors', 'Search | Invoicing | US', 14, 41.80, 1, false],
  ['send invoices online', 'Search | Invoicing | US', 16, 52.80, 1, false],
  ['invoice', 'Search | Invoicing | US', 20, 62.50, 1, false],
  ['quickbooks alternative for freelancers', 'Search | Competitors', 22, 66.00, 1, false],
  // Wasted: $35 or more, no conversion
  ['free invoice generator', 'Search | Invoicing | US', 96, 172.80, 0, false],
  ['freshbooks login', 'Search | Competitors', 37, 92.50, 0, false],
  ['free invoicing app', 'Search | Invoicing | US', 31, 89.90, 0, false],
  ['free invoice software for small business', 'Search | Invoicing | US', 19, 68.40, 0, false],
  ['quickbooks login', 'Search | Competitors', 24, 64.80, 0, false],
  ['freshbooks pricing', 'Search | Competitors', 15, 63.00, 0, false],
  ['invoice template word', 'Search | Invoicing | US', 41, 61.50, 0, false],
  ['stripe invoicing', 'Search | Invoicing | US', 14, 56.00, 0, false],
  ['how to write an invoice', 'Search | Invoicing | US', 26, 54.60, 0, false],
  ['invoice template excel', 'Search | Invoicing | US', 33, 49.50, 0, false],
  ['invoice factoring companies', 'Search | Invoicing | US', 13, 48.10, 0, false],
  ['invoice software reviews', 'Search | Invoicing | US', 11, 47.30, 0, false],
  ['how to invoice as a freelancer', 'Search | Invoicing | US', 18, 46.80, 0, false],
  ['invoice maker free pdf', 'Search | Invoicing | US', 22, 39.60, 0, false],
  ['invoicing jobs remote', 'Search | Invoicing | US', 14, 35.00, 0, false],
  // Under the threshold, still no conversion
  ['wave invoicing login', 'Search | Competitors', 9, 21.60, 0, false],
  ['template for invoice', 'Search | Invoicing | US', 12, 34.90, 0, false],
  ['invoice template google docs', 'Search | Invoicing | US', 11, 30.00, 0, false],
  ['excel invoice template download', 'Search | Invoicing | US', 8, 13.50, 0, false],
  ['how to make an invoice in excel', 'Search | Invoicing | US', 10, 19.80, 0, false],
  ['what is invoice factoring', 'Search | Invoicing | US', 9, 26.40, 0, false],
  ['what is an invoice', 'Search | Invoicing | US', 12, 21.60, 0, false],
  ['billing specialist jobs', 'Search | Invoicing | US', 8, 22.40, 0, false],
  ['accounts receivable jobs near me', 'Search | Invoicing | US', 6, 16.20, 0, false],
  ['invoice meaning', 'Search | Invoicing | US', 7, 12.30, 0, false],
  ['proforma invoice meaning', 'Search | Invoicing | US', 7, 12.30, 0, false],
  ['payroll software trial', 'Search | Invoicing | US', 6, 31.40, 0, false],
  ['receipt scanner app', 'Search | Invoicing | US', 5, 30.70, 0, false],
  ['expense tracker tool', 'Search | Invoicing | US', 6, 30.70, 0, false],
].map(([term, campaign, clicks, cost, conv, added]) => ({
  term: term as string, campaign: campaign as string, clicks: clicks as number,
  cost: cost as number, conv: conv as number, value: (conv as number) * 108, added: added as boolean,
}));

const ST_STOP118 = new Set(['a', 'an', 'the', 'for', 'in', 'of', 'on', 'near', 'me', 'my', 'with', 'at', 'by', 'and', 'or']);
const stTokens118 = (term: string) => term.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
const stMoney118 = (n: number) => (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function parseTerms118(text: string): { rows: TermRow118[]; error: string } {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return { rows: [], error: 'Nothing to read yet — paste the report or drop the CSV file.' };
  const splitLine = (line: string, delim: string) => {
    const out: string[] = []; let cur = ''; let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quoted) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else quoted = false; } else cur += ch; }
      else if (ch === '"') quoted = true;
      else if (ch === delim) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out.map((s) => s.trim());
  };
  let headerIdx = -1; let cols: string[] = []; let delim = ',';
  for (let i = 0; i < Math.min(lines.length, 15); i++) {
    const d = lines[i].includes('\t') ? '\t' : ',';
    const cells = splitLine(lines[i], d).map((s) => s.toLowerCase());
    if (cells.some((c) => c.includes('search term')) && cells.some((c) => c === 'cost' || c.startsWith('cost')) && cells.some((c) => c.includes('conversion'))) {
      headerIdx = i; cols = cells; delim = d; break;
    }
  }
  if (headerIdx < 0) return { rows: [], error: 'No header row found. The report needs Search term, Cost and Conversions columns — download it from Insights and reports, then Search terms, with those columns ticked.' };
  const find = (...names: string[]) => cols.findIndex((c) => names.some((n) => c === n || c.startsWith(n)));
  const iTerm = find('search term'); const iCost = find('cost'); const iConv = cols.findIndex((c) => c === 'conversions' || c === 'conv.' || c === 'all conv.');
  const iClicks = find('clicks'); const iValue = cols.findIndex((c) => c.includes('conv. value') || c.includes('conversion value') || c === 'value');
  const iCamp = find('campaign'); const iAdded = cols.findIndex((c) => c.includes('added') || c.includes('keyword status') || c === 'status');
  const num = (s: string | undefined) => { const x = parseFloat(String(s || '').replace(/[^0-9.\-]/g, '')); return Number.isFinite(x) ? x : 0; };
  const byTerm = new Map<string, TermRow118>();
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cells = splitLine(lines[i], delim);
    const term = (cells[iTerm] || '').trim();
    if (!term || /^(total|search terms report|--)/i.test(term)) continue;
    const key = term.toLowerCase();
    const prev = byTerm.get(key);
    const row: TermRow118 = {
      term, campaign: iCamp >= 0 ? (cells[iCamp] || '') : '',
      clicks: iClicks >= 0 ? num(cells[iClicks]) : 0,
      cost: num(cells[iCost]), conv: iConv >= 0 ? num(cells[iConv]) : 0,
      value: iValue >= 0 ? num(cells[iValue]) : 0,
      added: iAdded >= 0 ? /added|enabled/i.test(cells[iAdded] || '') : false,
    };
    if (prev) { prev.clicks += row.clicks; prev.cost += row.cost; prev.conv += row.conv; prev.value += row.value; prev.added = prev.added || row.added; }
    else byTerm.set(key, row);
  }
  const rows = [...byTerm.values()];
  return rows.length ? { rows, error: '' } : { rows: [], error: 'The header was found but no search term rows followed it. Check the date range and download again.' };
}

function SearchTermsTool() {
  const [rows, setRows] = useState<TermRow118[]>(ST_SAMPLE118);
  const [source, setSource] = useState('Sample data — a small invoicing app, November 2026. Drop your own report to replace it.');
  const [paste, setPaste] = useState('');
  const [error, setError] = useState('');
  const [threshold, setThreshold] = useState('');
  const [maxWords, setMaxWords] = useState(2);
  const [minTerms, setMinTerms] = useState(2);
  const [matchType, setMatchType] = useState<'phrase' | 'exact' | 'broad'>('phrase');
  const [addExact, setAddExact] = useState(true);
  const [unticked, setUnticked] = useState<Set<string>>(new Set());

  const r = useMemo(() => {
    const spend = rows.reduce((a, x) => a + x.cost, 0);
    const clicks = rows.reduce((a, x) => a + x.clicks, 0);
    const conv = rows.reduce((a, x) => a + x.conv, 0);
    const value = rows.reduce((a, x) => a + x.value, 0);
    const cpa = conv > 0 ? spend / conv : 0;
    const thr = threshold.trim() === '' ? Math.ceil(cpa / 2 / 5) * 5 : Math.max(0, parseFloat(threshold) || 0);
    const leakingRows = rows.filter((x) => x.conv <= 0);
    const leaking = leakingRows.reduce((a, x) => a + x.cost, 0);
    const wasted = leakingRows.filter((x) => x.cost >= thr).sort((a, b) => b.cost - a.cost);
    const wastedSum = wasted.reduce((a, x) => a + x.cost, 0);
    const converting = rows.filter((x) => x.conv > 0).sort((a, b) => b.conv - a.conv || b.cost - a.cost);
    const convTokenSets = converting.map((x) => stTokens118(x.term));
    // Candidate negative phrases: n-grams in non-converting terms, never in a converting term.
    const convTokens = new Set(convTokenSets.flat());
    const cand = new Map<string, { phrase: string; terms: TermRow118[]; spend: number }>();
    for (const row of leakingRows) {
      const toks = stTokens118(row.term);
      const seenHere = new Set<string>();
      for (let n = 1; n <= maxWords; n++) {
        for (let i = 0; i + n <= toks.length; i++) {
          const gram = toks.slice(i, i + n);
          if (ST_STOP118.has(gram[0]) || ST_STOP118.has(gram[gram.length - 1])) continue;
          const phrase = gram.join(' ');
          if (seenHere.has(phrase)) continue;
          seenHere.add(phrase);
          const inConverting = gram.some((g) => convTokens.has(g));
          if (inConverting) continue;
          const entry = cand.get(phrase) || { phrase, terms: [], spend: 0 };
          entry.terms.push(row); entry.spend += row.cost;
          cand.set(phrase, entry);
        }
      }
    }
    const ranked = [...cand.values()]
      .filter((c) => c.terms.length >= minTerms)
      .sort((a, b) => b.spend - a.spend || b.phrase.split(' ').length - a.phrase.split(' ').length || a.phrase.localeCompare(b.phrase));
    const ideas: typeof ranked = [];
    for (const c of ranked) {
      const key = c.terms.map((t) => t.term).sort().join('|');
      if (ideas.some((s) => s.terms.map((t) => t.term).sort().join('|') === key)) continue;
      if (ideas.some((s) => (' ' + c.phrase + ' ').includes(' ' + s.phrase + ' ') || (' ' + s.phrase + ' ').includes(' ' + c.phrase + ' '))) continue;
      ideas.push(c);
    }
    const selected = ideas.filter((c) => !unticked.has(c.phrase));
    const coveredBy = (row: TermRow118) => selected.find((c) => (' ' + stTokens118(row.term).join(' ') + ' ').includes(' ' + c.phrase + ' '));
    const exacts = addExact ? wasted.filter((x) => !coveredBy(x)) : [];
    const blockedRows = leakingRows.filter((x) => coveredBy(x) || exacts.includes(x));
    const blocked = blockedRows.reduce((a, x) => a + x.cost, 0);
    const wrap = (p: string) => (matchType === 'phrase' ? `"${p}"` : matchType === 'exact' ? `[${p}]` : p);
    const negativeList = [...selected.map((c) => wrap(c.phrase)), ...exacts.map((x) => `[${x.term}]`)].join('\n');
    return { spend, clicks, conv, value, cpa, thr, leaking, wasted, wastedSum, converting, ideas, selected, exacts, blocked, negativeList, coveredBy };
  }, [rows, threshold, maxWords, minTerms, matchType, addExact, unticked]);

  const load = (text: string, label: string) => {
    const parsed = parseTerms118(text);
    if (parsed.error) { setError(parsed.error); return; }
    setError(''); setRows(parsed.rows); setSource(label); setUnticked(new Set());
  };

  return (
    <div className="space-y-4">
      <p className="text-sm">Drop the search terms report from Google Ads and see which searches ate your budget without converting, with a ready-to-paste list of negative keywords. The file is read on your device and never uploaded.</p>
      <p className="text-sm" role="status"><strong>Leaking spend: {stMoney118(r.leaking)} on search terms with zero conversions</strong> — {r.spend > 0 ? Math.round((r.leaking / r.spend) * 100) : 0}% of {stMoney118(r.spend)}. {r.wasted.length} search terms spent {stMoney118(r.thr)} or more without a conversion ({stMoney118(r.wastedSum)} in all). The {r.selected.length + r.exacts.length} negatives below would have blocked {stMoney118(r.blocked)}.</p>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{source}</p>
      <StatCards items={[
        ['Spend', `${stMoney118(r.spend)} · ${r.clicks.toLocaleString('en-US')} clicks`],
        ['Conversions', `${r.conv} · ${r.conv ? stMoney118(r.cpa) + ' each' : 'none yet'}`],
        ['Search terms', `${rows.length} · ${r.converting.length} converted`],
        ['Conversion value', `${stMoney118(r.value)}${r.spend > 0 && r.value > 0 ? ` · ROAS ${(r.value / r.spend).toFixed(2)}x` : ''}`],
        ['Wasted threshold', `${stMoney118(r.thr)}${threshold.trim() === '' ? ' (half your cost per conversion)' : ''}`],
        ['Would have blocked', stMoney118(r.blocked)],
      ]} />
      <div>
        <h3 className="mb-2 text-sm font-bold">Negative keyword ideas</h3>
        <p className="mb-2 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Words and phrases found in several search terms that never converted, and in no term that did — so a negative cannot block sales you already get. Untick any you want to keep.</p>
        <ul className="space-y-2 text-sm">
          {r.ideas.map((c) => (
            <li key={c.phrase}>
              <label className="flex min-h-[44px] items-start gap-2">
                <input type="checkbox" className="mt-1" checked={!unticked.has(c.phrase)}
                  onChange={(e) => { const next = new Set(unticked); if (e.target.checked) next.delete(c.phrase); else next.add(c.phrase); setUnticked(next); }} />
                <span><strong>{c.phrase}</strong> — {c.terms.length} terms, {stMoney118(c.spend)} with no conversion. For example: {c.terms.slice(0, 3).map((t) => t.term).join(', ')}</span>
              </label>
            </li>
          ))}
          {!r.ideas.length && <li>No repeated words in non-converting terms. A longer date range gives more to work with.</li>}
        </ul>
      </div>
      <Output label="Negative keywords to paste (one per line into a negative keyword list or a campaign's negative keywords)" text={r.negativeList || 'Nothing selected.'} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={r.negativeList} label="Copy negative keywords" />
        <DlBtn text={r.negativeList + '\n'} filename="negative-keywords.txt" label="Download negative-keywords.txt" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Quotes make them phrase match; wasted terms no phrase covers are added as exact match in brackets. Check that none of them is a word your buyers use.</p>
      <div className="overflow-x-auto">
        <h3 className="mb-2 text-sm font-bold">Wasted search terms ({stMoney118(r.thr)}+ and no conversion)</h3>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Search term</th><th className="py-2 pr-3">Campaign</th><th className="py-2 pr-3">Clicks</th><th className="py-2 pr-3">Cost</th><th className="py-2">Blocked by</th></tr></thead>
          <tbody>
            {r.wasted.map((x) => {
              const cov = r.coveredBy(x);
              return (
                <tr key={x.term} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                  <td className="py-1.5 pr-3">{x.term}</td><td className="py-1.5 pr-3">{x.campaign}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{x.clicks}</td><td className="py-1.5 pr-3 tabular-nums">{stMoney118(x.cost)}</td>
                  <td className="py-1.5">{cov ? `"${cov.phrase}"` : r.exacts.includes(x) ? 'exact match' : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="mt-2 flex flex-wrap gap-2">
          <DlBtn text={'Search term,Campaign,Clicks,Cost\n' + r.wasted.map((x) => [x.term, x.campaign, x.clicks, x.cost.toFixed(2)].map(csvCell118).join(',')).join('\n') + '\n'} filename="wasted-search-terms.csv" label="Download wasted terms CSV" type="text/csv" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <h3 className="mb-2 text-sm font-bold">Top converting search terms</h3>
        <p className="mb-2 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Terms that are not keywords yet are worth adding as exact match, with their own ad.</p>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Search term</th><th className="py-2 pr-3">Conv.</th><th className="py-2 pr-3">Cost</th><th className="py-2 pr-3">Cost / conv.</th><th className="py-2 pr-3">Value</th><th className="py-2">Keyword</th></tr></thead>
          <tbody>
            {r.converting.slice(0, 25).map((x) => (
              <tr key={x.term} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-1.5 pr-3">{x.term}</td><td className="py-1.5 pr-3 tabular-nums">{x.conv}</td>
                <td className="py-1.5 pr-3 tabular-nums">{stMoney118(x.cost)}</td>
                <td className="py-1.5 pr-3 tabular-nums">{x.conv ? stMoney118(x.cost / x.conv) : '—'}</td>
                <td className="py-1.5 pr-3 tabular-nums">{stMoney118(x.value)}</td>
                <td className="py-1.5">{x.added ? 'Added' : 'Not yet'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your report — CSV from Google Ads (title lines and totals are skipped)">
          <input type="file" accept=".csv,.tsv,.txt" className={inputCls} aria-label="Upload search terms report"
            onChange={async (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) load(await f.text(), `Your report: ${f.name} — read on this device only.`); }} />
        </Field>
        <Field label="Wasted when a term spends at least ($) — blank means half your cost per conversion">
          <input type="number" min={0} step="any" className={inputCls} value={threshold} placeholder={r.cpa ? (r.cpa / 2).toFixed(2) : ''} onChange={(e) => setThreshold(e.target.value)} />
        </Field>
        <Field label="Longest negative phrase">
          <select className={inputCls} value={maxWords} onChange={(e) => setMaxWords(parseInt(e.target.value, 10))}>
            <option value={1}>1 word</option><option value={2}>2 words</option><option value={3}>3 words</option>
          </select>
        </Field>
        <Field label="Seen in at least">
          <select className={inputCls} value={minTerms} onChange={(e) => setMinTerms(parseInt(e.target.value, 10))}>
            <option value={2}>2 terms</option><option value={3}>3 terms</option><option value={5}>5 terms</option>
          </select>
        </Field>
        <Field label="Match type for the list">
          <select className={inputCls} value={matchType} onChange={(e) => setMatchType(e.target.value as 'phrase' | 'exact' | 'broad')}>
            <option value="phrase">Phrase "..."</option><option value="exact">Exact [...]</option><option value="broad">Broad</option>
          </select>
        </Field>
        <label className="flex min-h-[44px] items-center gap-2 text-sm">
          <input type="checkbox" checked={addExact} onChange={(e) => setAddExact(e.target.checked)} />
          Add wasted terms as exact negatives (only ones no phrase already blocks)
        </label>
      </div>
      <Field label="Or paste the report (header row included)">
        <textarea className="input-field font-mono text-xs" rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'Search term,Campaign,Clicks,Cost,Conversions,Conv. value\nfree invoice generator,Search | Invoicing | US,96,172.80,0,0'} />
      </Field>
      {error && <p className="text-sm font-semibold" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={() => load(paste, 'Your pasted report — read on this device only.')}>Analyse pasted text</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setRows(ST_SAMPLE118); setSource('Sample data — a small invoicing app, November 2026. Drop your own report to replace it.'); setError(''); setUnticked(new Set()); }}>Load sample</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">In Google Ads, open Insights and reports, then Search terms. Pick at least 30 days, make sure Cost and Conversions are among the columns, and download as CSV. The plain CSV and the Excel CSV (tab separated) both work, with or without title lines. A term that shows up in several ad groups is added up. Phrase match blocks searches containing the words in that order; exact blocks only that search; a broad negative blocks searches containing all its words in any order. Nothing is uploaded.</p>
    </div>
  );
}

/* Gross Margin by Product */

interface Product118 { name: string; revenue: number; units: number; hosting: number; feePct: number; support: number; third: number }
const GM0: Product118[] = [
  { name: 'Starter', revenue: 8700, units: 300, hosting: 900, feePct: 3.2, support: 1200, third: 300 },
  { name: 'Pro', revenue: 23520, units: 240, hosting: 1800, feePct: 2.9, support: 1100, third: 600 },
  { name: 'Business', revenue: 29850, units: 75, hosting: 2400, feePct: 2.9, support: 1500, third: 1200 },
  { name: 'Free plan', revenue: 0, units: 2000, hosting: 1400, feePct: 0, support: 400, third: 0 },
];

function GrossMarginTool() {
  const [products, setProducts] = useState<Product118[]>(GM0);
  const [target, setTarget] = useState(70);
  const [cur, setCur] = useState('$');
  const [period, setPeriod] = useState('month');
  const [importError, setImportError] = useState('');
  const fmt = (n: number) => (n < 0 ? '-' + cur : cur) + Math.abs(Math.round(n)).toLocaleString('en-US');
  const fmt2 = (n: number) => (n < 0 ? '-' + cur : cur) + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const r = useMemo(() => {
    const rows = products.map((p) => {
      const fees = (Math.max(0, p.revenue) * Math.max(0, p.feePct)) / 100;
      const costs = Math.max(0, p.hosting) + fees + Math.max(0, p.support) + Math.max(0, p.third);
      const profit = p.revenue - costs;
      const margin = p.revenue > 0 ? (profit / p.revenue) * 100 : null;
      return { ...p, fees, costs, profit, margin, perUnit: p.units > 0 ? profit / p.units : null, under: margin === null ? costs > 0 : margin < target };
    });
    const revenue = rows.reduce((a, x) => a + x.revenue, 0);
    const costs = rows.reduce((a, x) => a + x.costs, 0);
    const profit = revenue - costs;
    const blended = revenue > 0 ? (profit / revenue) * 100 : 0;
    const units = rows.reduce((a, x) => a + Math.max(0, x.units), 0);
    const sorted = [...rows].sort((a, b) => (b.margin ?? -Infinity) - (a.margin ?? -Infinity));
    const under = rows.filter((x) => x.under);
    return { rows, sorted, revenue, costs, profit, blended, units, under };
  }, [products, target]);
  const lead = r.sorted.find((x) => x.margin !== null);
  const trail = [...r.sorted].reverse().find((x) => x.margin !== null);
  const summary = `Blended gross margin ${r.blended.toFixed(1)}% across ${products.length} products this ${period}: ${fmt(r.revenue)} revenue, ${fmt(r.costs)} direct costs, ${fmt(r.profit)} gross profit. ${r.under.length} of ${products.length} under the ${target}% target${r.under.length ? ' (' + r.under.map((x) => x.name).join(', ') + ')' : ''}.`;
  const csvOut = 'product,revenue,units,hosting or COGS,payment fees %,support,third-party\n'
    + products.map((p) => [p.name, p.revenue, p.units, p.hosting, p.feePct, p.support, p.third].map(csvCell118).join(',')).join('\n') + '\n';
  const setP = (i: number, patch: Partial<Product118>) => setProducts(products.map((p, k) => (k === i ? { ...p, ...patch } : p)));
  const importCsv = (text: string) => {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) { setImportError('That file has no product rows. Download the CSV here, fill it in, and import it back.'); return; }
    const delim = lines[0].includes('\t') ? '\t' : ',';
    const head = lines[0].split(delim).map((s) => s.trim().toLowerCase());
    const col = (...names: string[]) => head.findIndex((h) => names.some((n) => h.includes(n)));
    const iName = col('product', 'plan', 'name'); const iRev = col('revenue'); const iUnits = col('units', 'customers');
    const iHost = col('hosting', 'cogs'); const iFee = col('fee'); const iSup = col('support'); const iThird = col('third');
    if (iName < 0 || iRev < 0) { setImportError('Columns are matched by name: product, revenue, units, hosting or COGS, payment fees %, support, third-party. Product and revenue are required.'); return; }
    const num = (s: string | undefined) => { const x = parseFloat(String(s || '').replace(/[^0-9.\-]/g, '')); return Number.isFinite(x) ? x : 0; };
    const next: Product118[] = [];
    for (const line of lines.slice(1)) {
      const cells = line.split(delim).map((s) => s.trim().replace(/^"|"$/g, ''));
      if (!cells[iName]) continue;
      next.push({
        name: cells[iName], revenue: num(cells[iRev]), units: iUnits >= 0 ? num(cells[iUnits]) : 0,
        hosting: iHost >= 0 ? num(cells[iHost]) : 0, feePct: iFee >= 0 ? num(cells[iFee]) : 0,
        support: iSup >= 0 ? num(cells[iSup]) : 0, third: iThird >= 0 ? num(cells[iThird]) : 0,
      });
    }
    if (!next.length) { setImportError('No product rows could be read from that file.'); return; }
    setImportError(''); setProducts(next);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm">Which products actually make money? Enter revenue and direct costs for each product or plan to see its gross margin, its contribution per customer, and which ones fall under your target.</p>
      <p className="text-sm" role="status"><strong>Blended gross margin {r.blended.toFixed(1)}%.</strong> Across {products.length} products, you keep {fmt2((r.blended / 100) * 100)} of every {cur}100 of revenue after direct costs.{lead && trail && lead !== trail ? ` ${lead.name} leads at ${lead.margin!.toFixed(1)}%; ${trail.name} trails at ${trail.margin!.toFixed(1)}%${trail.under ? `, under your ${target}% target` : ''}.` : ''}{r.rows.filter((x) => x.revenue <= 0 && x.costs > 0).map((x) => ` ${x.name} costs ${fmt(x.costs)} with no revenue.`).join('')}</p>
      <StatCards items={[
        ['Revenue', `${fmt(r.revenue)} this ${period}`],
        ['Direct costs', `${fmt(r.costs)}${r.revenue > 0 ? ` · ${((r.costs / r.revenue) * 100).toFixed(1)}% of revenue` : ''}`],
        ['Gross profit', fmt(r.profit)],
        ['Under target', `${r.under.length} of ${products.length} below ${target}% gross margin`],
        ['Blended margin', `${r.blended.toFixed(1)}%`],
        ['Per unit overall', r.units > 0 ? fmt2(r.profit / r.units) : '—'],
      ]} />
      <div>
        <h3 className="mb-2 text-sm font-bold">Gross margin by product, highest first</h3>
        <div className="space-y-2">
          {r.sorted.map((x) => (
            <div key={x.name} className="text-sm">
              <div className="flex justify-between gap-2"><span>{x.name}</span><span className="tabular-nums">{x.margin === null ? `no revenue, ${fmt(x.costs)} cost` : x.margin.toFixed(1) + '%'}</span></div>
              <div className="h-3 overflow-hidden rounded bg-[#e6e7ea] dark:bg-[#323238]" role="img" aria-label={`${x.name} gross margin ${x.margin === null ? 'not applicable' : x.margin.toFixed(1) + '%'}`}>
                <div className={'h-full ' + (x.under ? 'bg-[#d93025]' : 'bg-[#188038]')} style={{ width: `${Math.max(0, Math.min(100, x.margin ?? 0))}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-1 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Red bars are under your {target}% target.</p>
      </div>
      <div className="overflow-x-auto">
        <h3 className="mb-2 text-sm font-bold">Per product, this {period}</h3>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Product</th><th className="py-2 pr-3">Revenue</th><th className="py-2 pr-3">Direct costs</th><th className="py-2 pr-3">Gross profit</th><th className="py-2 pr-3">Margin</th><th className="py-2 pr-3">Per unit</th><th className="py-2">Flag</th></tr></thead>
          <tbody>
            {r.sorted.map((x) => (
              <tr key={x.name} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-1.5 pr-3">{x.name}</td><td className="py-1.5 pr-3 tabular-nums">{fmt(x.revenue)}</td>
                <td className="py-1.5 pr-3 tabular-nums">{fmt(x.costs)}</td><td className="py-1.5 pr-3 tabular-nums">{fmt(x.profit)}</td>
                <td className="py-1.5 pr-3 tabular-nums">{x.margin === null ? 'n/a' : x.margin.toFixed(1) + '%'}</td>
                <td className="py-1.5 pr-3 tabular-nums">{x.perUnit === null ? '—' : fmt2(x.perUnit)}</td>
                <td className="py-1.5">{x.under ? 'Under target' : 'OK'}</td>
              </tr>
            ))}
            <tr className="font-bold"><td className="py-1.5 pr-3">Blended</td><td className="py-1.5 pr-3 tabular-nums">{fmt(r.revenue)}</td><td className="py-1.5 pr-3 tabular-nums">{fmt(r.costs)}</td><td className="py-1.5 pr-3 tabular-nums">{fmt(r.profit)}</td><td className="py-1.5 pr-3 tabular-nums">{r.blended.toFixed(1)}%</td><td className="py-1.5 pr-3 tabular-nums">{r.units > 0 ? fmt2(r.profit / r.units) : '—'}</td><td /></tr>
          </tbody>
        </table>
      </div>
      <div className="overflow-x-auto">
        <h3 className="mb-2 text-sm font-bold">Direct costs as a share of revenue</h3>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Product</th><th className="py-2 pr-3">Hosting or COGS</th><th className="py-2 pr-3">Payment fees</th><th className="py-2 pr-3">Support</th><th className="py-2 pr-3">Third-party</th><th className="py-2">Total</th></tr></thead>
          <tbody>
            {r.sorted.map((x) => {
              const share = (n: number) => (x.revenue > 0 ? ((n / x.revenue) * 100).toFixed(1) + '%' : 'n/a');
              return (
                <tr key={x.name} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                  <td className="py-1.5 pr-3">{x.name}</td><td className="py-1.5 pr-3 tabular-nums">{share(x.hosting)}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{share(x.fees)}</td><td className="py-1.5 pr-3 tabular-nums">{share(x.support)}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{share(x.third)}</td><td className="py-1.5 tabular-nums">{share(x.costs)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Currency">
          <select className={inputCls} value={cur} onChange={(e) => setCur(e.target.value)}>
            <option value="$">USD $</option><option value="€">EUR €</option><option value="£">GBP £</option><option value="₹">INR ₹</option>
          </select>
        </Field>
        <Field label="Numbers for one">
          <select className={inputCls} value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="month">Month</option><option value="quarter">Quarter</option><option value="year">Year</option>
          </select>
        </Field>
        <Field label="Flag products under this gross margin (%) — 70% is a common bar for software; shops and services run lower">
          <input type="number" min={0} step="any" className={inputCls} value={target} onChange={(e) => parseNum(e.target.value, setTarget)} />
        </Field>
      </div>
      <div className="space-y-4">
        {products.map((p, i) => (
          <fieldset key={i} className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
            <legend className="px-1 text-sm font-bold">Product {i + 1}</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Name"><input className={inputCls} value={p.name} onChange={(e) => setP(i, { name: e.target.value })} /></Field>
              <Field label={`Revenue (${cur})`}><input type="number" min={0} step="any" className={inputCls} value={p.revenue} onChange={(e) => parseNum(e.target.value, (n) => setP(i, { revenue: n }))} /></Field>
              <Field label="Units or customers"><input type="number" min={0} step="any" className={inputCls} value={p.units} onChange={(e) => parseNum(e.target.value, (n) => setP(i, { units: n }))} /></Field>
              <Field label={`Hosting or COGS (${cur})`}><input type="number" min={0} step="any" className={inputCls} value={p.hosting} onChange={(e) => parseNum(e.target.value, (n) => setP(i, { hosting: n }))} /></Field>
              <Field label="Payment fees (% of revenue)"><input type="number" min={0} step="any" className={inputCls} value={p.feePct} onChange={(e) => parseNum(e.target.value, (n) => setP(i, { feePct: n }))} /></Field>
              <Field label={`Support cost (${cur})`}><input type="number" min={0} step="any" className={inputCls} value={p.support} onChange={(e) => parseNum(e.target.value, (n) => setP(i, { support: n }))} /></Field>
              <Field label={`Third-party costs (${cur})`}><input type="number" min={0} step="any" className={inputCls} value={p.third} onChange={(e) => parseNum(e.target.value, (n) => setP(i, { third: n }))} /></Field>
            </div>
            {products.length > 1 && <button type="button" className="btn-secondary mt-3 min-h-[44px]" onClick={() => setProducts(products.filter((_, k) => k !== i))}>Remove {p.name || 'product'}</button>}
          </fieldset>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Import a CSV (product, revenue, units, hosting or COGS, payment fees %, support, third-party) — stays on your device">
          <input type="file" accept=".csv,.tsv,.txt" className={inputCls} aria-label="Import products CSV"
            onChange={async (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) importCsv(await f.text()); }} />
        </Field>
      </div>
      {importError && <p className="text-sm font-semibold" role="alert">{importError}</p>}
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy results" />
        <DlBtn text={csvOut} filename="gross-margin-by-product.csv" label="Download CSV" type="text/csv" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setProducts([...products, { name: `Product ${products.length + 1}`, revenue: 0, units: 0, hosting: 0, feePct: 0, support: 0, third: 0 }])}>Add product</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setProducts(GM0); setTarget(70); }}>Example: SaaS plans</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setTarget(40); setProducts([
          { name: 'Candles', revenue: 18400, units: 920, hosting: 7360, feePct: 2.9, support: 600, third: 1100 },
          { name: 'Gift sets', revenue: 9600, units: 240, hosting: 4320, feePct: 2.9, support: 350, third: 700 },
          { name: 'Wholesale', revenue: 12500, units: 25, hosting: 7500, feePct: 1.5, support: 400, third: 300 },
        ]); }}>Example: online shop</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setTarget(55); setProducts([
          { name: 'Retainers', revenue: 42000, units: 14, hosting: 16800, feePct: 0, support: 2100, third: 1400 },
          { name: 'Projects', revenue: 28500, units: 6, hosting: 14250, feePct: 0, support: 900, third: 2600 },
          { name: 'Audits', revenue: 9000, units: 9, hosting: 2700, feePct: 2.9, support: 300, third: 200 },
        ]); }}>Example: agency services</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Gross margin counts only the costs of delivering each product: hosting or cost of goods, payment fees, support and third-party costs. Salaries outside support, marketing and rent stay out, so this is not your profit. The blended margin is total gross profit over total revenue, so big products weigh more. Per unit is gross profit divided by units or customers — what each one adds before fixed costs. Software often aims for 70–80% or more; shops selling physical goods usually run 30–50%. Download CSV gives a file in the same format the import reads. An estimate, not financial advice.</p>
    </div>
  );
}

/* Hacker News Title Checker */

const HN_CLICKBAIT118 = ['you won\'t believe', 'you wont believe', 'will blow your mind', 'mind-blowing', 'mind blowing', 'shocking', 'secret trick', 'one weird trick', 'doctors hate', 'what happened next', 'gone wrong', 'incredible', 'unbelievable', 'jaw-dropping', 'game-changer', 'game changer', 'revolutionary', 'disruptive', 'next level', 'hack your', 'supercharge', '10x your', 'crush it', 'ultimate guide'];
const HN_FILLER118 = ['amazing', 'awesome', 'fantastic', 'incredible', 'revolutionary', 'groundbreaking', 'cutting-edge', 'state-of-the-art', 'world-class', 'best-in-class', 'seamless', 'effortless', 'powerful', 'supercharged', 'blazing-fast', 'lightning-fast', 'stunning', 'beautiful', 'simple', 'easy', 'just', 'really', 'very', 'truly', 'ultimate', 'perfect', 'magical'];
const HN_SHOW_CHECKS118 = [
  'I made it, or I am one of the people who made it.',
  'People can try it right now: a live demo, a download or a repo.',
  'No signup, email or payment is needed to try it, or there is a demo account.',
  'It is not a landing page, waitlist, fundraiser, blog post, newsletter or list.',
  'It is new, or a major overhaul, not a small version update.',
  'I will post a first comment with the backstory and stay around to answer questions.',
];

function hnClean118(title: string, domain: string): string {
  let t = title.trim();
  const prefixMatch = t.match(/^(show|ask|tell)\s*hn\s*[:\-–]?\s*/i);
  const prefix = prefixMatch ? prefixMatch[1][0].toUpperCase() + prefixMatch[1].slice(1).toLowerCase() + ' HN: ' : '';
  if (prefixMatch) t = t.slice(prefixMatch[0].length);
  t = t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, ' ');
  t = t.replace(/!+/g, '');
  t = t.replace(/\bI (built|made|created|wrote|launched)\b\s*/i, '');
  if (domain) {
    const site = domain.replace(/^www\./, '').split('.')[0];
    if (site) t = t.replace(new RegExp('\\s*[-|–—]\\s*' + site + '(\\.[a-z]+)?\\s*$', 'i'), '');
  }
  for (const w of HN_FILLER118) t = t.replace(new RegExp('\\b' + w.replace(/[-]/g, '\\-') + '\\b\\s*', 'gi'), '');
  t = t.replace(/\b[A-Z]{3,}\b/g, (w) => w[0] + w.slice(1).toLowerCase());
  t = t.replace(/\s+/g, ' ').replace(/\s+([,.:;])/g, '$1').trim();
  t = t.replace(/^(a|an|the)\s+/i, (m) => m[0].toUpperCase() + m.slice(1));
  if (t && !prefix) t = t[0].toUpperCase() + t.slice(1);
  if (prefix && t && /^[a-z]/.test(t) && !/^(a|an|the)\s/i.test(t)) t = t[0].toUpperCase() + t.slice(1);
  // "open-source invoicing app" reads better with an article after the prefix.
  if (prefix && /^[A-Z][a-z]+-/.test(t)) t = 'An ' + t[0].toLowerCase() + t.slice(1);
  return (prefix + t).trim();
}

function HnTitleTool() {
  const [title, setTitle] = useState('Show HN: I built an AMAZING open-source invoicing app for freelancers!');
  const [url, setUrl] = useState('https://github.com/ana/ledgerly');
  const [ticked, setTicked] = useState<boolean[]>(HN_SHOW_CHECKS118.map(() => false));
  const r = useMemo(() => {
    const checks: { level: 'Fix' | 'Check' | 'OK'; text: string }[] = [];
    const t = title.trim();
    let domain = ''; let displayDomain = '';
    try {
      const u = new URL(url.trim().startsWith('http') ? url.trim() : 'https://' + url.trim());
      domain = u.hostname.replace(/^www\./, '');
      displayDomain = domain;
      if (['github.com', 'gitlab.com'].includes(domain)) {
        const seg = u.pathname.split('/').filter(Boolean)[0];
        if (seg) displayDomain = domain + '/' + seg;
      }
    } catch { domain = ''; }
    const prefix = t.match(/^(show|ask|tell)\s*hn\b\s*[:\-–]?/i);
    const isShow = !!prefix && prefix[1].toLowerCase() === 'show';
    if (/^(show|ask|tell)\s*hn\b/i.test(t) && !/^(Show|Ask|Tell) HN:/.test(t)) {
      checks.push({ level: 'Fix', text: 'Write the prefix as "Show HN:", "Ask HN:" or "Tell HN:" — capitalised, with a colon.' });
    }
    if (t.length > 80) checks.push({ level: 'Fix', text: `${t.length} of 80 characters — HN will not accept a title over 80. Cut ${t.length - 80} character${t.length - 80 === 1 ? '' : 's'}.` });
    const caps = t.split(/\s+/).map((w) => w.replace(/[^A-Za-z]/g, '')).filter((w) => /^[A-Z]{3,}$/.test(w) && !['HN'].includes(w));
    if (caps.length) checks.push({ level: 'Fix', text: `Capitals for emphasis: ${caps.join(', ')}. Write them in normal case.` });
    if (t.includes('!')) checks.push({ level: 'Fix', text: 'Remove the exclamation mark. HN asks titles not to use them to stand out.' });
    const emoji = t.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu);
    if (emoji) checks.push({ level: 'Fix', text: `Emoji in the title (${emoji.join(' ')}). HN titles are plain text; moderators strip them.` });
    const lower = t.toLowerCase();
    const bait = HN_CLICKBAIT118.filter((p) => lower.includes(p));
    if (bait.length) checks.push({ level: 'Check', text: `Clickbait phrasing: "${bait.join('", "')}". Say plainly what the thing is or does.` });
    const filler = HN_FILLER118.filter((w) => new RegExp('\\b' + w.replace(/-/g, '\\-') + '\\b', 'i').test(t));
    if (filler.length) checks.push({ level: 'Check', text: `Gratuitous adjectives: ${filler.join(', ')}. Cut them and let the thing speak.` });
    if (/^\d+\s+(ways|tips|tricks|reasons|things|steps|lessons|mistakes)\b/i.test(t.replace(/^(show|ask|tell) hn:\s*/i, ''))) {
      checks.push({ level: 'Check', text: 'A number at the start of a list title. The guidelines ask you to crop gratuitous numbers — "10 ways to do X" becomes "How to do X". Keep a number only when it is meaningful.' });
    }
    if (domain) {
      const site = domain.split('.')[0];
      if (site && new RegExp('[-|–—]\\s*' + site + '(\\.[a-z]+)?\\s*$', 'i').test(t)) {
        checks.push({ level: 'Check', text: `The site name (${site}) is in the title. HN shows the domain next to the title already, so drop it.` });
      }
    }
    if (isShow && /\bI (built|made|created|wrote|launched)\b/i.test(t)) {
      checks.push({ level: 'Check', text: 'Show HN already says you made it. Use the space to say what it does.' });
    }
    if (isShow) {
      const rest = t.replace(/^show hn:\s*/i, '');
      if (rest.split(/\s+/).length <= 2) checks.push({ level: 'Check', text: 'A bare product name tells readers nothing. Add what it does: "Show HN: Ledgerly – open-source invoicing for freelancers".' });
      if (!url.trim()) checks.push({ level: 'Check', text: 'No URL. Show HN is for things people can try — link the live demo, download or repo.' });
    }
    if (prefix && prefix[1].toLowerCase() !== 'show' && url.trim()) {
      checks.push({ level: 'Check', text: `${prefix[1][0].toUpperCase() + prefix[1].slice(1).toLowerCase()} HN posts are text posts; the URL field is usually left empty.` });
    }
    if (t.length <= 80) checks.push({ level: 'OK', text: `${t.length} of 80 characters.` });
    const cleaned = hnClean118(title, domain);
    const fixes = checks.filter((c) => c.level === 'Fix').length;
    const looks = checks.filter((c) => c.level !== 'OK').length;
    return { checks, cleaned, displayDomain, isShow, fixes, looks };
  }, [title, url]);
  const tickedCount = ticked.filter(Boolean).length;
  const examples: [string, string, string][] = [
    ['Show HN', 'Show HN: I built an AMAZING open-source invoicing app for freelancers!', 'https://github.com/ana/ledgerly'],
    ['Ask HN', 'Ask HN: How do you price a tool for freelancers?', ''],
    ['Blog post', 'Why we rewrote our billing engine in Rust – Ledgerly Blog', 'https://ledgerly.example.com/blog/rust'],
    ['Clickbait', '10 shocking invoicing tricks you won\'t believe!!', 'https://example.com/invoicing-tricks'],
  ];
  return (
    <div className="space-y-4">
      <p className="text-sm">Check your title before you post to Hacker News. It flags what the guidelines ask you to avoid and shows how the post will look in the list. Nothing is posted anywhere.</p>
      <p className="text-sm" role="status"><strong>{r.looks === 0 ? 'This title follows the HN guidelines.' : r.fixes ? 'Fix the title before posting.' : `${r.looks} thing${r.looks === 1 ? '' : 's'} to look at against the HN guidelines.`}</strong> {title.trim().length} / 80 characters.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Title — ${title.trim().length} / 80`}>
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="URL (leave empty for Ask HN and Tell HN)">
          <input className={inputCls} value={url} placeholder="https://" onChange={(e) => setUrl(e.target.value)} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        {examples.map(([label, t, u]) => (
          <button key={label} type="button" className="btn-secondary min-h-[44px]" onClick={() => { setTitle(t); setUrl(u); }}>Example: {label}</button>
        ))}
      </div>
      <div className="rounded-xl border border-[#e6e7ea] bg-[#f6f6ef] p-4 text-[#14161c] dark:border-[#323238]">
        <p className="text-sm"><span className="mr-2 inline-flex h-5 w-5 items-center justify-center bg-[#ff6600] font-bold text-white">Y</span><strong>Hacker News</strong> <span className="text-xs">new | past | comments | ask | show | jobs | submit</span></p>
        <p className="mt-2 text-sm">1. {title.trim() || 'Your title'} {r.displayDomain && <span className="text-xs text-[#828282]">({r.displayDomain})</span>}</p>
        <p className="text-xs text-[#828282]">1 point by you 0 minutes ago | hide | discuss</p>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-bold">Checks</h3>
        <ul className="space-y-1 text-sm">
          {r.checks.map((c, i) => <li key={i}><strong>{c.level}:</strong> {c.text}</li>)}
        </ul>
      </div>
      <Output label="Cleaned-up title (fixes prefix, capitals, exclamation marks, emoji, site name and filler adjectives — claims and clickbait are yours to rewrite)" text={r.cleaned} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={r.cleaned} label="Copy cleaned title" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setTitle(r.cleaned)}>Use cleaned title</button>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-bold">Is it a Show HN?</h3>
        <p className="mb-2 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Show HN is for things people can try. Tick what is true.</p>
        <ul className="space-y-1 text-sm">
          {HN_SHOW_CHECKS118.map((label, i) => (
            <li key={label}>
              <label className="flex min-h-[44px] items-start gap-2">
                <input type="checkbox" className="mt-1" checked={ticked[i]}
                  onChange={(e) => setTicked(ticked.map((v, k) => (k === i ? e.target.checked : v)))} />
                <span>{label}</span>
              </label>
            </li>
          ))}
        </ul>
        <p className="text-sm" role="status">{tickedCount} of 6 ticked. {tickedCount === 6 ? 'That fits Show HN — post it with a first comment.' : 'The unticked ones need sorting out first, or post it as a normal story.'}</p>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">These checks follow the public HN guidelines and Show HN rules: plain titles, no capitals or exclamation marks for emphasis, no clickbait, no site names, and Show HN only for things people can try. Landing pages, waitlists, fundraisers, blog posts, newsletters and lists do not qualify as Show HN. Moderators may still edit any title.</p>
    </div>
  );
}

/* Headcount Plan */

interface Hire118 { role: string; dept: string; start: number; salary: number; employerPct: number; equipment: number; feePct: number }
const HC0: Hire118[] = [
  { role: 'Senior backend engineer', dept: 'Engineering', start: 1, salary: 140000, employerPct: 20, equipment: 3000, feePct: 0 },
  { role: 'Product designer', dept: 'Product', start: 2, salary: 115000, employerPct: 20, equipment: 2500, feePct: 0 },
  { role: 'Account executive', dept: 'Sales', start: 3, salary: 90000, employerPct: 20, equipment: 2000, feePct: 20 },
  { role: 'Customer success manager', dept: 'Customer success', start: 5, salary: 75000, employerPct: 20, equipment: 2000, feePct: 0 },
  { role: 'Frontend engineer', dept: 'Engineering', start: 7, salary: 125000, employerPct: 20, equipment: 3000, feePct: 0 },
  { role: 'Marketing lead', dept: 'Marketing', start: 9, salary: 120000, employerPct: 20, equipment: 2000, feePct: 20 },
  { role: 'Data engineer', dept: 'Engineering', start: 13, salary: 130000, employerPct: 20, equipment: 3000, feePct: 0 },
  { role: 'Second account executive', dept: 'Sales', start: 15, salary: 90000, employerPct: 20, equipment: 2000, feePct: 20 },
];
const MONTHS118 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function HeadcountTool() {
  const [planStart, setPlanStart] = useState('');
  const [peopleToday, setPeopleToday] = useState(6);
  const [payrollToday, setPayrollToday] = useState(62000);
  const [other, setOther] = useState(18000);
  const [revenue, setRevenue] = useState(15000);
  const [growth, setGrowth] = useState(0);
  const [cash, setCash] = useState('1400000');
  const [cur, setCur] = useState('$');
  const [hires, setHires] = useState<Hire118[]>(HC0);
  const fmt = (n: number) => (n < 0 ? '-' + cur : cur) + Math.abs(Math.round(n)).toLocaleString('en-US');

  const r = useMemo(() => {
    const now = new Date();
    let startY = now.getFullYear(); let startM = now.getMonth() + 1;
    if (startM > 11) { startM = 0; startY++; }
    const m = planStart.trim().match(/^(\d{4})-(\d{1,2})$/);
    if (m) { startY = parseInt(m[1], 10); startM = Math.min(11, Math.max(0, parseInt(m[2], 10) - 1)); }
    const label = (i: number) => `${MONTHS118[(startM + i) % 12]} ${startY + Math.floor((startM + i) / 12)}`;
    const monthly = (h: Hire118) => (Math.max(0, h.salary) / 12) * (1 + Math.max(0, h.employerPct) / 100);
    const oneOff = (h: Hire118) => Math.max(0, h.equipment) + (Math.max(0, h.salary) * Math.max(0, h.feePct)) / 100;
    const cashNum = cash.trim() === '' ? null : Math.max(0, parseFloat(cash) || 0);
    const simulate = (list: Hire118[]) => {
      const months = [];
      let balance = cashNum;
      for (let i = 0; i < 24; i++) {
        const active = list.filter((h) => h.start <= i);
        const payroll = Math.max(0, payrollToday) + active.reduce((a, h) => a + monthly(h), 0);
        const one = list.filter((h) => h.start === i).reduce((a, h) => a + oneOff(h), 0);
        const rev = Math.max(0, revenue) * Math.pow(1 + growth / 100, i);
        const total = payroll + Math.max(0, other) + one;
        const burn = total - rev;
        if (balance !== null) balance -= burn;
        months.push({ i, label: label(i), headcount: Math.max(0, peopleToday) + active.length, payroll, one, total, burn, rev, balance });
      }
      // Runway: fractional months until cash crosses zero; past month 24 costs stay flat.
      let runway: number | null = null;
      if (cashNum !== null) {
        let bal = cashNum; runway = Infinity;
        for (let i = 0; i < 24; i++) {
          const burn = months[i].burn;
          if (burn > 0 && bal - burn < 0) { runway = i + bal / burn; break; }
          bal -= burn;
        }
        if (runway === Infinity) {
          const burn24 = months[23].burn;
          runway = burn24 > 0 ? 24 + bal / burn24 : Infinity;
        }
      }
      return { months, runway };
    };
    const withPlan = simulate(hires);
    const without = simulate([]);
    const addedMonthly = hires.reduce((a, h) => a + monthly(h), 0);
    const oneOffTotal = hires.reduce((a, h) => a + oneOff(h), 0);
    const perHire = hires.map((h, idx) => {
      const monthsPaid = Math.max(0, 24 - h.start);
      const cost24 = monthly(h) * monthsPaid + oneOff(h);
      const withoutThis = simulate(hires.filter((_, k) => k !== idx)).runway;
      const takes = withPlan.runway !== null && withoutThis !== null && Number.isFinite(withoutThis) && Number.isFinite(withPlan.runway)
        ? withoutThis - withPlan.runway : null;
      const startsAfterCash = withPlan.runway !== null && Number.isFinite(withPlan.runway) && h.start >= withPlan.runway;
      return { ...h, monthly: monthly(h), oneOff: oneOff(h), cost24, takes, startsAfterCash, startLabel: label(h.start) };
    });
    const byDept = new Map<string, { monthly: number; count: number }>();
    perHire.forEach((h) => {
      const d = byDept.get(h.dept || 'Other') || { monthly: 0, count: 0 };
      d.monthly += h.monthly; d.count++; byDept.set(h.dept || 'Other', d);
    });
    return { label, withPlan, without, addedMonthly, oneOffTotal, perHire, byDept: [...byDept.entries()].sort((a, b) => b[1].monthly - a[1].monthly), cashNum };
  }, [planStart, peopleToday, payrollToday, other, revenue, growth, cash, hires]);

  const runwayText = (runway: number | null) => {
    if (runway === null) return 'add cash in the bank to see runway';
    if (!Number.isFinite(runway)) return 'cash does not run out on these numbers';
    return `${Math.round(runway)} months, until about ${r.label(Math.floor(runway))}`;
  };
  const last = r.withPlan.months[23];
  const summary = `Headcount plan: ${peopleToday} people today costing ${fmt(payrollToday)} a month, burning ${fmt(r.without.months[0].burn)} a month. ${hires.length} hires add ${fmt(r.addedMonthly)} a month once all have started, plus ${fmt(r.oneOffTotal)} of one-off costs, taking monthly cost to ${fmt(last.payroll + Math.max(0, other))} by ${last.label} with ${last.headcount} people. Runway ${runwayText(r.withPlan.runway)} with the plan, ${runwayText(r.without.runway)} without the hires.`;
  const csvOut = 'Month,Headcount,Payroll,Other,One-off,Total cost,Net burn,Cash at month end\n'
    + r.withPlan.months.map((x) => [x.label, x.headcount, Math.round(x.payroll), Math.round(Math.max(0, other)), Math.round(x.one), Math.round(x.total), Math.round(x.burn), x.balance === null ? '' : Math.round(x.balance)].map(csvCell118).join(',')).join('\n') + '\n';
  const setH = (i: number, patch: Partial<Hire118>) => setHires(hires.map((h, k) => (k === i ? { ...h, ...patch } : h)));

  return (
    <div className="space-y-4">
      <p className="text-sm">List the people you plan to hire and when, and see month by month what the team costs, how much each hire adds to the burn and how long your cash lasts.</p>
      <p className="text-sm" role="status"><strong>Runway with the plan: {runwayText(r.withPlan.runway)}.</strong> Today {peopleToday} people cost {fmt(payrollToday)} a month and the business burns {fmt(r.without.months[0].burn)} a month. {hires.length} hires add {fmt(r.addedMonthly)} a month in salary and employer costs by {last.label}, plus {fmt(r.oneOffTotal)} of one-off costs, so monthly cost goes from {fmt(r.withPlan.months[0].payroll + Math.max(0, other))} to {fmt(last.payroll + Math.max(0, other))}.{r.cashNum !== null ? ` Cash lasts ${runwayText(r.without.runway)} without the hires and ${runwayText(r.withPlan.runway)} with them.${r.withPlan.runway !== null && Number.isFinite(r.withPlan.runway) && r.withPlan.runway < 24 ? ' That is before the plan ends, so the later hires need new money or more revenue.' : ''}` : ''}</p>
      <StatCards items={[
        ['Headcount', `${peopleToday} to ${last.headcount} by ${last.label}`],
        ['Monthly burn', `${fmt(last.burn)} by ${last.label}, from ${fmt(r.without.months[0].burn)} today`],
        ['Added payroll', `${fmt(r.addedMonthly)} a month once all ${hires.length} have started`],
        ['Runway with plan', runwayText(r.withPlan.runway)],
        ['Runway without hires', runwayText(r.without.runway)],
        ['One-off hiring costs', fmt(r.oneOffTotal)],
      ]} />
      <div className="overflow-x-auto">
        <h3 className="mb-2 text-sm font-bold">Each hire&apos;s effect on burn</h3>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Role</th><th className="py-2 pr-3">Starts</th><th className="py-2 pr-3">Adds a month</th><th className="py-2 pr-3">One-off</th><th className="py-2 pr-3">Cost in 24 months</th><th className="py-2">Runway it takes</th></tr></thead>
          <tbody>
            {r.perHire.map((h, i) => (
              <tr key={i} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-1.5 pr-3">{h.role}</td><td className="py-1.5 pr-3">{h.startLabel}</td>
                <td className="py-1.5 pr-3 tabular-nums">{fmt(h.monthly)}</td><td className="py-1.5 pr-3 tabular-nums">{fmt(h.oneOff)}</td>
                <td className="py-1.5 pr-3 tabular-nums">{fmt(h.cost24)}</td>
                <td className="py-1.5">{h.startsAfterCash ? 'starts after cash runs out' : h.takes === null ? '—' : `${h.takes.toFixed(1)} months`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-bold">Added monthly cost by department</h3>
        <ul className="space-y-1 text-sm">
          {r.byDept.map(([dept, d]) => <li key={dept}><strong>{dept}:</strong> {fmt(d.monthly)} a month, {d.count} hire{d.count === 1 ? '' : 's'}</li>)}
        </ul>
      </div>
      <div className="overflow-x-auto">
        <h3 className="mb-2 text-sm font-bold">24 months</h3>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Month</th><th className="py-2 pr-3">Headcount</th><th className="py-2 pr-3">Payroll</th><th className="py-2 pr-3">Other</th><th className="py-2 pr-3">One-off</th><th className="py-2 pr-3">Total cost</th><th className="py-2 pr-3">Net burn</th><th className="py-2">Cash at month end</th></tr></thead>
          <tbody>
            {r.withPlan.months.map((x) => (
              <tr key={x.i} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-1.5 pr-3">{x.label}</td><td className="py-1.5 pr-3 tabular-nums">{x.headcount}</td>
                <td className="py-1.5 pr-3 tabular-nums">{fmt(x.payroll)}</td><td className="py-1.5 pr-3 tabular-nums">{fmt(Math.max(0, other))}</td>
                <td className="py-1.5 pr-3 tabular-nums">{x.one ? fmt(x.one) : '—'}</td><td className="py-1.5 pr-3 tabular-nums">{fmt(x.total)}</td>
                <td className="py-1.5 pr-3 tabular-nums">{fmt(x.burn)}</td>
                <td className="py-1.5 tabular-nums">{x.balance === null ? '—' : fmt(x.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={summary} label="Copy summary" />
        <DlBtn text={csvOut} filename="headcount-plan.csv" label="Download CSV" type="text/csv" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Currency">
          <select className={inputCls} value={cur} onChange={(e) => setCur(e.target.value)}>
            <option value="$">USD $</option><option value="€">EUR €</option><option value="£">GBP £</option><option value="₹">INR ₹</option>
          </select>
        </Field>
        <Field label="Plan starts (YYYY-MM, blank means next month)">
          <input className={inputCls} value={planStart} placeholder="2027-01" onChange={(e) => setPlanStart(e.target.value)} />
        </Field>
        <Field label="People today"><input type="number" min={0} className={inputCls} value={peopleToday} onChange={(e) => parseNum(e.target.value, setPeopleToday)} /></Field>
        <Field label={`Their monthly cost (${cur}, salaries plus employer costs)`}><input type="number" min={0} step="any" className={inputCls} value={payrollToday} onChange={(e) => parseNum(e.target.value, setPayrollToday)} /></Field>
        <Field label={`Other monthly costs (${cur} — tools, rent, marketing)`}><input type="number" min={0} step="any" className={inputCls} value={other} onChange={(e) => parseNum(e.target.value, setOther)} /></Field>
        <Field label={`Monthly revenue (${cur})`}><input type="number" min={0} step="any" className={inputCls} value={revenue} onChange={(e) => parseNum(e.target.value, setRevenue)} /></Field>
        <Field label="Revenue growth (% per month, 0 keeps it flat)"><input type="number" step="any" className={inputCls} value={growth} onChange={(e) => parseNum(e.target.value, setGrowth)} /></Field>
        <Field label={`Cash in the bank (${cur}, blank skips runway)`}><input type="number" min={0} step="any" className={inputCls} value={cash} onChange={(e) => setCash(e.target.value)} /></Field>
      </div>
      <div className="space-y-4">
        {hires.map((h, i) => (
          <fieldset key={i} className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
            <legend className="px-1 text-sm font-bold">Hire {i + 1}</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Role"><input className={inputCls} value={h.role} onChange={(e) => setH(i, { role: e.target.value })} /></Field>
              <Field label="Department"><input className={inputCls} value={h.dept} onChange={(e) => setH(i, { dept: e.target.value })} /></Field>
              <Field label="Starts">
                <select className={inputCls} value={h.start} onChange={(e) => setH(i, { start: parseInt(e.target.value, 10) })}>
                  {Array.from({ length: 24 }, (_, k) => <option key={k} value={k}>{r.label(k)} (M{k + 1})</option>)}
                </select>
              </Field>
              <Field label={`Yearly salary (${cur})`}><input type="number" min={0} step="any" className={inputCls} value={h.salary} onChange={(e) => parseNum(e.target.value, (n) => setH(i, { salary: n }))} /></Field>
              <Field label="Employer costs (% on top)"><input type="number" min={0} step="any" className={inputCls} value={h.employerPct} onChange={(e) => parseNum(e.target.value, (n) => setH(i, { employerPct: n }))} /></Field>
              <Field label={`Equipment, one-off (${cur})`}><input type="number" min={0} step="any" className={inputCls} value={h.equipment} onChange={(e) => parseNum(e.target.value, (n) => setH(i, { equipment: n }))} /></Field>
              <Field label="Recruiting fee (% of salary, 0 for direct)"><input type="number" min={0} step="any" className={inputCls} value={h.feePct} onChange={(e) => parseNum(e.target.value, (n) => setH(i, { feePct: n }))} /></Field>
            </div>
            <p className="mt-2 text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Adds {fmt(r.perHire[i]?.monthly || 0)} a month from {r.label(h.start)}, plus {fmt(r.perHire[i]?.oneOff || 0)} once.</p>
            <button type="button" className="btn-secondary mt-2 min-h-[44px]" onClick={() => setHires(hires.filter((_, k) => k !== i))}>Remove {h.role || 'hire'}</button>
          </fieldset>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setHires([...hires, { role: `Hire ${hires.length + 1}`, dept: 'Engineering', start: 0, salary: 100000, employerPct: 20, equipment: 2500, feePct: 0 }])}>Add hire</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setHires(HC0)}>Reset example hires</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">How it counts: each hire costs their yearly salary divided by 12, plus the employer costs you enter, every month from the month they start (a full month, even if they join mid-month). Equipment and the recruiting fee are paid once, in the start month. Salaries, other costs and the team today stay flat; revenue grows by the monthly rate you set. Runway counts months from the start of the plan, and after month 24 costs stay at the month 24 level. "Runway it takes" is how much shorter the runway gets because of that one hire. Employer costs depend on the country and the benefits you offer, so use your own figures. Estimate, not financial advice.</p>
    </div>
  );
}

/* Headline Analyzer */

const HL_COMMON118 = new Set(('the a an and or but if then else of at by for with about into through after over between out against during without before under around among to from up down in on off again further once here there when where why how all any both each few more most other some such no nor not only own same so than too very can will just should now i you he she it we they me him her us them my your his its our their this that these those am is are was were be been being have has had do does did would could shall may might must as what which who whom whose first second third new one two three get got make made use using used way ways thing things lot lots many much also even still back well really actually basically literally').split(' '));
const HL_EMOTIONAL118 = new Set(('painful pain honest surprising surprise shocking fear afraid scared angry anger hate love loved joy happy sad worry worried stress stressful hard difficult struggle struggling fail failure failing mistake mistakes wrong broken lost win winning success successful proud shame guilt regret secret hidden truth lie lies myth myths danger dangerous risk risky safe safety free freedom stuck tired exhausted lonely boring exciting thrilled amazed curious confused doubt trust betrayal revenge jealous envy greedy cheap expensive rich poor broke money cost costs save saving waste wasted').split(' '));
const HL_POWER118 = new Set(('proven proof simple easy fast quick instant ultimate complete essential critical crucial powerful effective guaranteed exclusive limited bonus secret insider expert professional advanced premium quality best top leading trusted reliable secure accurate precise step-by-step checklist template toolkit blueprint framework system method strategy guide playbook hacks tips tricks shortcuts results growth boost increase double triple maximize optimize unlock discover learn master build create launch grow scale convert sell earn profit revenue customers audience traffic leads sales pricing').split(' '));
const HL_VAGUE118 = new Set(['stuff', 'thing', 'things', 'something', 'anything', 'everything', 'various', 'etc', 'somehow', 'somewhat', 'maybe', 'perhaps', 'probably', 'generally', 'usually', 'often', 'sometimes', 'many', 'much', 'lot', 'lots', 'really', 'very', 'just', 'actually', 'basically']);

interface HlScore118 {
  text: string; score: number; chars: number; words: string[];
  tags: { word: string; kind: 'common' | 'uncommon' | 'emotional' | 'power' }[];
  shares: { common: number; uncommon: number; emotional: number; power: number };
  formats: string[]; hasNumber: boolean; vague: string[];
  parts: { label: string; got: number; max: number; note: string; verdict: string }[];
  tip: string;
}

function scoreHeadline118(text: string): HlScore118 {
  const clean = text.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const tags = words.map((w) => {
    const bare = w.toLowerCase().replace(/[^a-z0-9\-']/g, '');
    let kind: HlScore118['tags'][number]['kind'] = 'uncommon';
    if (/^\d/.test(bare) || HL_COMMON118.has(bare)) kind = 'common';
    else if (HL_EMOTIONAL118.has(bare)) kind = 'emotional';
    else if (HL_POWER118.has(bare)) kind = 'power';
    return { word: w, kind };
  });
  const n = Math.max(1, words.length);
  const count = (k: string) => tags.filter((t) => t.kind === k).length;
  const shares = {
    common: Math.round((count('common') / n) * 100),
    uncommon: Math.round((count('uncommon') / n) * 100),
    emotional: Math.round((count('emotional') / n) * 100),
    power: Math.round((count('power') / n) * 100),
  };
  const chars = clean.length;
  const lengthPts = !clean ? 0 : chars >= 40 && chars <= 70 ? 15 : (chars >= 30 && chars < 40) || (chars > 70 && chars <= 80) ? 11 : (chars >= 20 && chars < 30) || (chars > 80 && chars <= 90) ? 6 : 3;
  const wordPts = !clean ? 0 : words.length >= 6 && words.length <= 12 ? 10 : (words.length >= 4 && words.length < 6) || (words.length > 12 && words.length <= 15) ? 6 : 3;
  const commonPts = shares.common >= 20 && shares.common <= 40 ? 10 : shares.common > 40 && shares.common <= 50 ? 8 : shares.common > 50 && shares.common <= 60 ? 6 : shares.common > 60 && shares.common <= 70 ? 4 : shares.common < 20 ? 6 : 2;
  const uncommonPts = shares.uncommon >= 20 ? 8 : shares.uncommon >= 10 ? 5 : shares.uncommon > 0 ? 2 : 0;
  const emotionalPts = count('emotional') >= 1 ? 6 : 0;
  const powerPts = count('power') >= 1 ? 6 : 0;
  const balancePts = clean ? commonPts + uncommonPts + emotionalPts + powerPts : 0;
  const formats: string[] = [];
  if (/^how\b/i.test(clean) || /\bhow to\b/i.test(clean)) formats.push('How-to');
  if (/^\d+\b/.test(clean)) formats.push('List');
  if (clean.includes('?')) formats.push('Question');
  if (/^why\b/i.test(clean)) formats.push('Why');
  if (/\b(guide|tutorial|handbook)\b/i.test(clean)) formats.push('Guide');
  if (/\b(vs\.?|versus|compared|comparison|better than)\b/i.test(clean)) formats.push('Comparison');
  const hasNumber = /\d/.test(clean);
  const formatPts = clean ? Math.min(15, (formats.length ? 10 : 4) + (formats.length > 1 ? 3 : 0) + (hasNumber ? 5 : 0)) : 0;
  const vague = words.map((w) => w.toLowerCase().replace(/[^a-z]/g, '')).filter((w) => HL_VAGUE118.has(w));
  const capsWords = words.filter((w) => /^[A-Z]{3,}$/.test(w.replace(/[^A-Za-z]/g, '')));
  let clarityPts = clean ? 20 : 0;
  clarityPts -= Math.min(10, vague.length * 4);
  clarityPts -= capsWords.length ? 4 : 0;
  clarityPts -= clean.includes('!') ? 4 : 0;
  clarityPts -= /\(.*\)/.test(clean) ? 3 : 0;
  clarityPts = Math.max(0, clarityPts);
  const substantive = (slice: typeof tags) => slice.some((t) => t.kind !== 'common');
  const endsPts = clean ? (substantive(tags.slice(0, 3)) ? 5 : 0) + (substantive(tags.slice(-3)) ? 5 : 0) : 0;
  const verdict = (got: number, max: number) => (got >= max * 0.85 ? 'Good' : got >= max * 0.5 ? 'Fair' : 'Weak');
  const parts = [
    { label: 'Length', got: lengthPts, max: 15, note: `${chars} characters. 40 to 70 is the target: search results cut titles at roughly 60.`, verdict: verdict(lengthPts, 15) },
    { label: 'Word count', got: wordPts, max: 10, note: `${words.length} words. 6 to 12 is the target.`, verdict: verdict(wordPts, 10) },
    { label: 'Word balance', got: balancePts, max: 30, note: `Common ${shares.common}% (target 20 to 40), uncommon ${shares.uncommon}% (20 or more), emotional ${shares.emotional}% (at least one word), power ${shares.power}% (at least one word).`, verdict: verdict(balancePts, 30) },
    { label: 'Format', got: formatPts, max: 15, note: formats.length ? `Reads as: ${formats.join(', ').toLowerCase()}.${hasNumber ? ' Has a number.' : ' No number — a specific number tends to earn clicks.'}` : `No recognised format (how-to, list, question, why, guide, comparison).${hasNumber ? ' Has a number.' : ''}`, verdict: verdict(formatPts, 15) },
    { label: 'Clarity', got: clarityPts, max: 20, note: vague.length ? `Vague words: ${[...new Set(vague)].join(', ')}. Swap them for specifics.` : capsWords.length ? `Capitals for emphasis: ${capsWords.join(', ')}.` : clean.includes('!') ? 'An exclamation mark reads as shouting; let the words do the work.' : 'No vague words.', verdict: verdict(clarityPts, 20) },
    { label: 'First and last 3 words', got: endsPts, max: 10, note: words.length ? `Readers skim the start and end: "${words.slice(0, 3).join(' ')}" ... "${words.slice(-3).join(' ')}".` : 'Nothing to skim yet.', verdict: verdict(endsPts, 10) },
  ];
  const tips: string[] = [];
  if (shares.common > 40) tips.push('Too many glue words: swap some for specific ones.');
  if (!count('power')) tips.push('Add a power word, like proven, simple or checklist.');
  if (!count('emotional')) tips.push('Add an emotional word, like painful, honest or surprising.');
  if (!hasNumber) tips.push('A specific number (a count, a price, a timeframe) makes the promise concrete.');
  if (chars < 40) tips.push('It is short — say who it is for or what they get.');
  if (chars > 70) tips.push('It will be cut off in search results — front-load the subject and trim the tail.');
  return {
    text: clean, score: parts.reduce((a, p) => a + p.got, 0), chars, words, tags, shares,
    formats, hasNumber, vague, parts, tip: tips.join(' ') || 'Balanced on every rule — trust your ear from here.',
  };
}

function HeadlineTool() {
  const [headlines, setHeadlines] = useState<string[]>([
    '7 painful pricing mistakes that cost us our first 100 customers',
    'How to price your SaaS',
    'Why most founders underprice their product (and how to fix it)',
  ]);
  const [shown, setShown] = useState(0);
  const scored = useMemo(() => headlines.map(scoreHeadline118), [headlines]);
  const best = scored.reduce((bi, s, i) => (s.score > scored[bi].score ? i : bi), 0);
  const cur = scored[Math.min(shown, scored.length - 1)];
  const band = (score: number) => (score >= 75 ? 'STRONG' : score >= 55 ? 'DECENT' : 'NEEDS WORK');
  const breakdown = cur ? `Headline ${Math.min(shown, scored.length - 1) + 1}: ${cur.score} / 100 (${band(cur.score)})\n"${cur.text}"\n`
    + cur.parts.map((p) => `${p.label}: ${p.got} / ${p.max} — ${p.note}`).join('\n')
    + `\nWord balance: common ${cur.shares.common}%, uncommon ${cur.shares.uncommon}%, emotional ${cur.shares.emotional}%, power ${cur.shares.power}%.\nTip: ${cur.tip}` : '';
  const examples: [string, string[]][] = [
    ['Blog post', ['7 painful pricing mistakes that cost us our first 100 customers', 'How to price your SaaS', 'Why most founders underprice their product (and how to fix it)']],
    ['Landing page', ['Invoicing that chases late payments for you', 'The simple invoicing tool for freelancers', 'Get paid 2x faster with automatic reminders']],
    ['Launch post', ['Show HN: Ledgerly – open-source invoicing for freelancers', 'I built an invoicing app', 'We launched our amazing new product today!!']],
  ];
  return (
    <div className="space-y-4">
      <p className="text-sm">Write a few versions of your headline and see which one is strongest. Every point comes from a rule you can read, not a black box.</p>
      <p className="text-sm" role="status"><strong>Headline {best + 1} scores highest: {scored[best].score} / 100 ({band(scored[best].score)}).</strong> 75 or more is strong, 55 to 74 is decent, under 55 needs work.</p>
      <div className="space-y-3">
        {headlines.map((h, i) => (
          <div key={i}>
            <Field label={`Headline ${i + 1}${i === shown ? ' (shown)' : ''} — ${scored[i].score} / 100`}>
              <textarea className="input-field" rows={2} value={h} aria-label={`Headline ${i + 1}`}
                onChange={(e) => setHeadlines(headlines.map((x, k) => (k === i ? e.target.value : x)))} />
            </Field>
            <div className="mt-1 flex flex-wrap gap-2">
              <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setShown(i)}>Show breakdown {i + 1}</button>
              {headlines.length > 1 && <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setHeadlines(headlines.filter((_, k) => k !== i)); setShown(0); }}>Remove headline {i + 1}</button>}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {headlines.length < 5 && <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setHeadlines([...headlines, ''])}>Add a headline (up to 5)</button>}
        {examples.map(([label, hs]) => (
          <button key={label} type="button" className="btn-secondary min-h-[44px]" onClick={() => { setHeadlines(hs); setShown(0); }}>Example: {label}</button>
        ))}
      </div>
      {cur && (
        <div className="space-y-3">
          <p className="text-sm"><strong>{band(cur.score)} — Headline {Math.min(shown, scored.length - 1) + 1} score {cur.score} / 100.</strong> {cur.text}</p>
          <p className="text-sm" aria-label="Word by word classification">
            {cur.tags.map((t, i) => <span key={i} className="mr-2 inline-block"><strong>{t.word}</strong> <span className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{t.kind}</span></span>)}
          </p>
          <p className="text-sm"><strong>Word balance:</strong> {cur.tip}</p>
          <div>
            <h3 className="mb-2 text-sm font-bold">How the score adds up</h3>
            <ul className="space-y-2 text-sm">
              {cur.parts.map((p) => (
                <li key={p.label}><strong>{p.verdict} — {p.label}: {p.got} / {p.max}.</strong> {p.note}</li>
              ))}
            </ul>
          </div>
          <CopyBtn text={breakdown} label="Copy the breakdown" />
        </div>
      )}
      <div className="overflow-x-auto">
        <h3 className="mb-2 text-sm font-bold">Side by side</h3>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]"><th className="py-2 pr-3">Measure</th>{scored.map((_, i) => <th key={i} className="py-2 pr-3">Headline {i + 1}</th>)}</tr></thead>
          <tbody>
            {([
              ['Score', (s: HlScore118) => String(s.score)],
              ['Characters', (s: HlScore118) => String(s.chars)],
              ['Words', (s: HlScore118) => String(s.words.length)],
              ['Common', (s: HlScore118) => s.shares.common + '%'],
              ['Uncommon', (s: HlScore118) => s.shares.uncommon + '%'],
              ['Emotional', (s: HlScore118) => s.shares.emotional + '%'],
              ['Power', (s: HlScore118) => s.shares.power + '%'],
              ['Format', (s: HlScore118) => s.formats.join(', ') || '—'],
              ['Number', (s: HlScore118) => (s.hasNumber ? 'Yes' : 'No')],
              ['Vague words', (s: HlScore118) => String(s.vague.length)],
            ] as [string, (s: HlScore118) => string][]).map(([label, fn]) => (
              <tr key={label} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="py-1.5 pr-3 font-semibold">{label}</td>
                {scored.map((s, i) => <td key={i} className={'py-1.5 pr-3 tabular-nums' + (label === 'Score' && i === best ? ' font-bold' : '')}>{fn(s)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Scored with fixed word lists and the rules above, so the same headline always gets the same score. Length is scored in characters (40 to 70) and words (6 to 12); each word is sorted into common, uncommon, emotional or power; formats that tend to get clicks are detected (how-to, list, question, why, guide, comparison) plus any number; vague words, capitals and exclamation marks cost clarity points. No AI and no guessing about your audience: use it to compare versions, then trust your own ear. A clear, specific headline beats one stuffed with power words.</p>
    </div>
  );
}

/* ---------------- Batch 119: brokefounder pack part 13 ---------------- */
/* Dedupe: hidden-character-finder PARTIAL vs invisible-characters,
   hourly-rate-calculator PARTIAL vs freelance-rate-calculator,
   http-status-code-reference PARTIAL vs http-status — skipped, not
   duplicated. Six genuinely missing tools below. */

const num119 = (v: string, fallback = 0) => {
  const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : fallback;
};
const lines119 = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
const joinList119 = (items: string[]) =>
  items.length <= 1 ? (items[0] || '') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
const lowerFirst119 = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/* ---- Hiring funnel calculator ---- */
function HiringFunnelTool() {
  const [hires, setHires] = useState('2');
  const [screen, setScreen] = useState('15');
  const [finalRate, setFinalRate] = useState('30');
  const [offerRate, setOfferRate] = useState('35');
  const [acceptRate, setAcceptRate] = useState('75');
  const [hoursEach, setHoursEach] = useState('6');
  const h = Math.max(0, num119(hires));
  const rate = (v: string) => Math.min(100, Math.max(0.1, num119(v, 0.1))) / 100;
  const offers = h / rate(acceptRate);
  const finals = offers / rate(offerRate);
  const screened = finals / rate(finalRate);
  const applicants = screened / rate(screen);
  const interviewHours = finals * Math.max(0, num119(hoursEach));
  const stages: [string, number][] = [
    ['Applicants', applicants], ['Pass screening', screened], ['Final interviews', finals],
    ['Offers', offers], ['Hires', h],
  ];
  const summary = `To make ${Math.round(h)} hire${Math.round(h) === 1 ? '' : 's'} you need about ${Math.ceil(applicants)} applicants, ${Math.ceil(finals)} final interviews and ${Math.ceil(offers)} offers.`;
  const copyText = [
    summary,
    `Applicants per hire: ${h > 0 ? Math.round(applicants / h) : 0}`,
    `Interview hours (final rounds): ${Math.round(interviewHours)}`,
    `Applicant-to-hire conversion: ${applicants > 0 ? ((h / applicants) * 100).toFixed(2) : '0.00'}%`,
    ...stages.map(([label, n]) => `${label}: ${Math.ceil(n)}`),
  ].join('\n');
  const rateField = (label: string, value: string, set: (v: string) => void) => (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input type="range" min={1} max={100} value={Math.min(100, Math.max(1, num119(value, 1)))} aria-label={label}
          className="min-h-[44px] flex-1" onChange={(e) => set((e.target as HTMLInputElement).value)} />
        <input inputMode="decimal" aria-label={label + ' percent'} className="input-field min-h-[44px] w-20 text-right tabular-nums"
          value={value} onChange={(e) => set((e.target as HTMLInputElement).value)} />
        <span className="text-xs font-semibold">%</span>
      </div>
    </Field>
  );
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]" role="status">
        <p className="text-xs font-semibold text-[#4b505c] dark:text-[#b4b6be]">Applicants you need</p>
        <p className="text-4xl font-bold tabular-nums">{Math.ceil(applicants)}</p>
        <p className="mt-1 text-sm">{summary}</p>
        <div className="mt-3 grid grid-cols-3 gap-3 text-center">
          <div><p className="text-lg font-bold tabular-nums">{h > 0 ? Math.round(applicants / h) : 0}</p><p className="text-xs">Applicants per hire</p></div>
          <div><p className="text-lg font-bold tabular-nums">{Math.round(interviewHours)}</p><p className="text-xs">Interview hours, final rounds</p></div>
          <div><p className="text-lg font-bold tabular-nums">{applicants > 0 ? ((h / applicants) * 100).toFixed(2) : '0.00'}%</p><p className="text-xs">Applicant to hire</p></div>
        </div>
      </div>
      <div className="space-y-2" aria-label="Your funnel">
        {stages.map(([label, n]) => (
          <div key={label} className="flex items-center gap-3">
            <span className="w-36 shrink-0 text-xs font-semibold">{label}</span>
            <div className="h-6 flex-1 rounded bg-[#eef0f3] dark:bg-[#232329]">
              <div className="h-6 rounded bg-blue-600" style={{ width: `${applicants > 0 ? Math.max(2, (n / applicants) * 100) : 0}%` }} />
            </div>
            <span className="w-14 text-right text-sm font-bold tabular-nums">{Math.ceil(n)}</span>
          </div>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="People to hire">
          <input inputMode="decimal" className="input-field min-h-[44px] tabular-nums" value={hires} onChange={(e) => setHires((e.target as HTMLInputElement).value)} />
        </Field>
        <Field label="Interview hours per final candidate (whole panel)">
          <input inputMode="decimal" className="input-field min-h-[44px] tabular-nums" value={hoursEach} onChange={(e) => setHoursEach((e.target as HTMLInputElement).value)} />
        </Field>
        {rateField('Applicants who pass screening', screen, setScreen)}
        {rateField('Screened who reach final interviews', finalRate, setFinalRate)}
        {rateField('Final interviews that get an offer', offerRate, setOfferRate)}
        {rateField('Offers accepted', acceptRate, setAcceptRate)}
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={copyText} label="Copy results" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setHires('2'); setScreen('15'); setFinalRate('30'); setOfferRate('35'); setAcceptRate('75'); setHoursEach('6'); }}>Engineer example</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { setHires('3'); setScreen('25'); setFinalRate('40'); setOfferRate('40'); setAcceptRate('80'); setHoursEach('4'); }}>Sales rep example</button>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Worked backwards: offers are hires divided by the acceptance rate, and each earlier stage divides by its pass rate. For engineering roles, often 10–20% of applicants pass screening, about a third of those reach final rounds, a third of finalists get offers and 70–85% of offers are accepted. Referrals and targeted outreach convert far better than job boards, and a clear salary range filters out poor fits early.</p>
    </div>
  );
}

/* ---- Hook templates ---- */
const HOOK_STYLES119 = ['Contrarian', 'Story', 'Numbers', 'How-to', 'Mistake', 'Question', 'List', 'Before and after', 'Behind the scenes'] as const;
const HOOKS119: Record<string, string[]> = {
  Contrarian: [
    'Most {audience} do {topic} backwards. Here is the order that actually works.',
    'You do not need {tool} to get {result}. You need a tighter offer.',
    'The standard advice on {topic} is fine for big teams. It breaks for everyone else.',
    'I stopped chasing {goal} and started fixing one boring step in {topic}.',
    'Nobody wants more {topic}. They want {result} with less effort.',
    'Hot take: {mistake} is not a discipline problem, it is a system problem.',
    'If {topic} feels hard, you are probably measuring the wrong thing.',
  ],
  Story: [
    '{timeframe} ago I knew nothing about {topic}. Then one small test changed it.',
    'A customer said one sentence about {topic} that I still think about weekly.',
    'My first attempt at {topic} flopped. The second one brought {result}.',
    'I almost gave up on {goal}. One change to {topic} turned it around.',
    'The week we got {result}, I wrote down exactly what we had done differently.',
    'I used to think {topic} was only for big companies. A tiny team proved me wrong.',
    'Here is the conversation that changed how I approach {topic}.',
  ],
  Numbers: [
    '{number} lessons from {timeframe} of doing {topic} in public.',
    'We reached {result} in {timeframe}. Here is the breakdown, line by line.',
    'I tracked every hour spent on {topic} for {timeframe}. The total surprised me.',
    '{number} {audience} told me the same thing about {topic}.',
    'It took {number} attempts to get {result}. Most of them failed quietly.',
    'The {number} numbers I check every week before touching {topic}.',
    '{result} in {timeframe} cost less than {tool}. Here is what we spent instead.',
  ],
  'How-to': [
    'How to get {result} without {mistake}.',
    'How I would learn {topic} from zero if I started again today.',
    'A plain way to reach {goal} in {timeframe}, one step at a time.',
    'How to explain {topic} to {audience} in a single sentence.',
    'The {number}-step process behind our {topic}, start to finish.',
    'How to tell whether {topic} is working before it is too late to fix.',
    'If you want {goal}, start with this one habit in {topic}.',
  ],
  Mistake: [
    'The {topic} mistake I see {audience} make most: {mistake}.',
    'I wasted {timeframe} {mistake}. Learn from that instead of repeating it.',
    'Stop {mistake}. Do this instead and watch {topic} get easier.',
    '{number} {topic} mistakes I made so you do not have to.',
    'If {topic} is not working, check for {mistake} first.',
    'One quiet mistake was costing us {result}: {mistake}.',
    'Most {audience} are {mistake} without noticing. Here is the fix.',
  ],
  Question: [
    'Why do so many {audience} struggle with {topic}?',
    'What if {topic} took half the time it takes you now?',
    'Be honest: are you {mistake}?',
    'What is the one thing standing between you and {goal}?',
    'Have you ever wondered why some {audience} get {result} and others do not?',
    'Would you still do {topic} the same way if you started over today?',
    'Is {tool} really the best answer for {topic}?',
  ],
  List: [
    '{number} things I wish I had known before starting {topic}:',
    '{number} free ways to improve {topic} this week:',
    '{number} signs your {topic} needs fixing:',
    '{number} questions to ask before spending money on {topic}:',
    '{number} ways to reach {goal} this quarter:',
    'My {topic} checklist, in {number} lines:',
    '{number} {topic} ideas you can borrow this week:',
  ],
  'Before and after': [
    'Before: {mistake}. After: {result}. Here is what changed.',
    '{timeframe} ago: no system for {topic}. Today: {result}.',
    'What our {topic} looked like before and after one small change.',
    'Old way: {tool}. New way: something simpler. Result: {result}.',
    'Same product, same price, different {topic}. The difference was {result}.',
    'We used to spend hours on {topic}. Now it takes minutes.',
    'The before and after of our {topic}, with the real numbers.',
  ],
  'Behind the scenes': [
    'What {topic} really looks like behind the scenes:',
    'A look inside how we plan {topic} each week:',
    'The unglamorous spreadsheet behind {result}:',
    'What I check every morning before working on {topic}:',
    'Inside the messy first draft of our {topic}:',
    'The tools, notes and false starts behind {result}:',
    'How a small team actually runs {topic}, day to day:',
  ],
};
const HOOK_BLANKS119: [string, string, string][] = [
  ['topic', 'Your topic', 'cold email'], ['audience', 'Audience (plural)', 'B2B founders'],
  ['number', 'Number', '5'], ['result', 'Result', '12 sales calls'],
  ['mistake', 'Mistake (-ing phrase)', 'sending the same email to everyone'],
  ['timeframe', 'Timeframe', '30 days'], ['goal', 'Goal', 'your first 10 customers'],
  ['tool', 'Tool or old way', 'a paid outreach tool'],
];
function HookTemplatesTool() {
  const defaults = Object.fromEntries(HOOK_BLANKS119.map(([k, , v]) => [k, v])) as Record<string, string>;
  const [blanks, setBlanks] = useState<Record<string, string>>(defaults);
  const [style, setStyle] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [favs, setFavs] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('zp-hook-favs') || '[]'); } catch { return []; }
  });
  const fill = (tpl: string) => tpl.replace(/\{(\w+)\}/g, (_, k) => blanks[k]?.trim() || `[${k}]`);
  const toggleFav = (id: string) => {
    const next = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id];
    setFavs(next);
    try { localStorage.setItem('zp-hook-favs', JSON.stringify(next)); } catch { /* storage may be blocked */ }
  };
  const all = HOOK_STYLES119.flatMap((s) => HOOKS119[s].map((tpl, i) => ({ id: `${s}-${i}`, style: s, text: fill(tpl) })));
  const shown = all.filter((h) =>
    (style === 'All' || (style === 'Favourites' ? favs.includes(h.id) : h.style === style)) &&
    (!query.trim() || h.text.toLowerCase().includes(query.trim().toLowerCase())));
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {HOOK_BLANKS119.map(([k, label]) => (
          <Field key={k} label={label}>
            <input className="input-field min-h-[44px]" value={blanks[k] || ''} aria-label={label}
              onChange={(e) => setBlanks({ ...blanks, [k]: (e.target as HTMLInputElement).value })} />
          </Field>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setBlanks(defaults)}>Example words</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setBlanks(Object.fromEntries(HOOK_BLANKS119.map(([k]) => [k, ''])))}>Clear all blanks</button>
        <CopyBtn text={shown.map((h) => h.text).join('\n')} label={`Copy all ${shown.length} shown`} />
      </div>
      <Field label="Search hooks">
        <input className="input-field min-h-[44px]" value={query} placeholder="Search the filled-in lines" onChange={(e) => setQuery((e.target as HTMLInputElement).value)} />
      </Field>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Hook style">
        {['All', ...HOOK_STYLES119, 'Favourites'].map((s) => {
          const count = s === 'All' ? all.length : s === 'Favourites' ? favs.length : HOOKS119[s].length;
          return (
            <button key={s} type="button" aria-pressed={style === s}
              className={`${style === s ? 'btn-primary' : 'btn-secondary'} min-h-[44px]`} onClick={() => setStyle(s)}>
              {s} {count}
            </button>
          );
        })}
      </div>
      <p className="text-sm" role="status">{shown.length} hooks shown. Favourites ({favs.length} saved) are kept in this browser only and fill in with your words when copied.</p>
      <div className="space-y-2">
        {shown.map((h) => (
          <div key={h.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
            <span className="text-xs font-bold">{h.style}</span>
            <p className="min-w-[220px] flex-1 text-sm">{h.text}</p>
            <button type="button" aria-pressed={favs.includes(h.id)} className="btn-secondary min-h-[44px]" onClick={() => toggleFav(h.id)}>
              {favs.includes(h.id) ? 'Saved' : 'Save'}
            </button>
            <CopyBtn text={h.text} label="Copy" />
          </div>
        ))}
        {shown.length === 0 && <p className="text-sm">No hooks match. Clear the search or pick another style.</p>}
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">63 opening lines in 9 styles for LinkedIn and X posts. Leave a blank empty to keep its [placeholder]. Pick one, make it sound like you, then write the rest — a hook earns the next line, it does not replace the post.</p>
    </div>
  );
}

/* ---- hreflang tag generator + checker ---- */
const LANGS119 = new Set(('aa ab ae af ak am an ar as av ay az ba be bg bh bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu').split(' '));
const SCRIPTS119 = new Set(('Latn Cyrl Arab Hans Hant Armn Beng Deva Ethi Geor Grek Gujr Guru Hang Hebr Jpan Kana Khmr Knda Laoo Mlym Mong Mymr Orya Sinh Taml Telu Thai Tibt').split(' '));
interface HlVersion119 { code: string; url: string }
interface HlSet119 { name: string; versions: HlVersion119[] }
function hlCodeProblem119(code: string): string | null {
  const c = code.trim();
  if (!c) return 'empty code';
  if (c.toLowerCase() === 'x-default') return null;
  const parts = c.split('-');
  if (!LANGS119.has(parts[0].toLowerCase())) return `"${parts[0]}" is not an ISO 639-1 language code`;
  let i = 1;
  if (parts[i] && /^[A-Za-z]{4}$/.test(parts[i])) {
    if (!SCRIPTS119.has(parts[i][0].toUpperCase() + parts[i].slice(1).toLowerCase())) return `"${parts[i]}" is not a known script code`;
    i++;
  }
  if (parts[i]) {
    const region = parts[i].toUpperCase();
    if (['UK', 'EU', 'UN'].includes(region)) return `${region} is not an assigned country code (the United Kingdom is GB)`;
    if (!/^[A-Z]{2}$/.test(region) && !/^\d{3}$/.test(region)) return `"${parts[i]}" is not an ISO 3166-1 country code`;
    i++;
  }
  if (parts[i]) return 'too many parts — use language, optional script, optional country';
  return null;
}
const HL_DEFAULT119: HlSet119[] = [
  { name: 'Home', versions: [
    { code: 'en-US', url: 'https://example.com/' }, { code: 'en-GB', url: 'https://example.com/uk/' },
    { code: 'de-DE', url: 'https://example.com/de/' }, { code: 'fr-FR', url: 'https://example.com/fr/' },
    { code: 'x-default', url: 'https://example.com/' }] },
  { name: 'Pricing', versions: [
    { code: 'en-US', url: 'https://example.com/pricing' }, { code: 'en-GB', url: 'https://example.com/uk/pricing' },
    { code: 'de-DE', url: 'https://example.com/de/preise' }, { code: 'fr-FR', url: 'https://example.com/fr/tarifs' },
    { code: 'x-default', url: 'https://example.com/pricing' }] },
];
function HreflangTool() {
  const [sets, setSets] = useState<HlSet119[]>(() => JSON.parse(JSON.stringify(HL_DEFAULT119)));
  const [format, setFormat] = useState<'html' | 'sitemap' | 'headers'>('html');
  const [checkUrl, setCheckUrl] = useState('https://example.com/de/');
  const [checkTags, setCheckTags] = useState('<link rel="alternate" hreflang="en" href="https://example.com/" />\n<link rel="alternate" hreflang="de" href="https://example.com/de/" />\n<link rel="alternate" hreflang="fr" href="https://example.com/fr/" />');
  const [paste, setPaste] = useState('');
  const setSet = (i: number, next: HlSet119) => setSets(sets.map((s, j) => (j === i ? next : s)));
  const problems: string[] = [];
  let versionCount = 0;
  sets.forEach((s) => {
    const codes = new Set<string>();
    let hasDefault = false;
    s.versions.forEach((v) => {
      versionCount++;
      const p = hlCodeProblem119(v.code);
      if (p) problems.push(`${s.name || 'Set'}: ${v.code || '(blank)'} — ${p}.`);
      const key = v.code.trim().toLowerCase();
      if (key && codes.has(key)) problems.push(`${s.name}: code ${v.code} is used twice.`);
      codes.add(key);
      if (key === 'x-default') hasDefault = true;
      if (!/^https:\/\//i.test(v.url.trim())) problems.push(`${s.name}: ${v.code} URL must be a full https:// address.`);
    });
    if (!hasDefault) problems.push(`${s.name}: no x-default for visitors whose language you do not cover.`);
  });
  const renderSet = (s: HlSet119) => {
    if (format === 'html') return s.versions.map((v) => `<link rel="alternate" hreflang="${v.code.trim()}" href="${v.url.trim()}" />`).join('\n');
    if (format === 'headers') return s.versions.map((v) => `Link: <${v.url.trim()}>; rel="alternate"; hreflang="${v.code.trim()}"`).join('\n');
    return s.versions.map((v) => `<url>\n  <loc>${v.url.trim()}</loc>\n${s.versions.map((w) => `  <xhtml:link rel="alternate" hreflang="${w.code.trim()}" href="${w.url.trim()}"/>`).join('\n')}\n</url>`).join('\n');
  };
  const checked = useMemo(() => {
    const tags = [...checkTags.matchAll(/hreflang=["']([^"']+)["'][^>]*href=["']([^"']+)["']|href=["']([^"']+)["'][^>]*hreflang=["']([^"']+)["']/gi)]
      .map((m) => ({ code: m[1] || m[4], url: m[2] || m[3] }));
    const notes: string[] = [];
    if (!tags.length) notes.push('No hreflang tags found in the pasted text.');
    tags.forEach((t) => { const p = hlCodeProblem119(t.code); if (p) notes.push(`${t.code}: ${p}.`); });
    if (tags.length && !tags.some((t) => t.code.toLowerCase() === 'x-default')) notes.push('No x-default. Add one for visitors whose language you do not cover.');
    if (tags.length && checkUrl.trim() && !tags.some((t) => t.url === checkUrl.trim())) notes.push('The page does not list itself — every version must include its own tag.');
    const seen = new Set<string>();
    tags.forEach((t) => { const k = t.code.toLowerCase(); if (seen.has(k)) notes.push(`Code ${t.code} appears more than once.`); seen.add(k); });
    return { tags, notes };
  }, [checkTags, checkUrl]);
  return (
    <div className="space-y-4">
      <p className="text-sm" role="status">
        {problems.length === 0
          ? `Valid: ${sets.length} page sets, ${versionCount} versions, 0 problems. Every code and URL is valid, and each set has an x-default.`
          : `${problems.length} problem${problems.length === 1 ? '' : 's'} to fix across ${sets.length} page sets (${versionCount} versions).`}
      </p>
      {problems.length > 0 && (
        <ul className="list-disc space-y-1 rounded-xl border border-amber-300 bg-amber-50 p-4 pl-8 text-sm dark:border-amber-800 dark:bg-amber-950">
          {problems.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      )}
      {sets.map((s, si) => (
        <div key={si} className="space-y-3 rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[200px] flex-1">
              <Field label={`Page set ${si + 1} — which page (same page in every language)`}>
                <input className="input-field min-h-[44px]" value={s.name} onChange={(e) => setSet(si, { ...s, name: (e.target as HTMLInputElement).value })} />
              </Field>
            </div>
            {sets.length > 1 && (
              <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setSets(sets.filter((_, j) => j !== si))}>Remove set</button>
            )}
          </div>
          {s.versions.map((v, vi) => (
            <div key={vi} className="grid gap-2 sm:grid-cols-[160px_1fr_auto]">
              <input aria-label={`Version ${vi + 1} language code`} className="input-field min-h-[44px] font-mono" value={v.code} placeholder="en-GB or x-default"
                onChange={(e) => setSet(si, { ...s, versions: s.versions.map((w, j) => (j === vi ? { ...w, code: (e.target as HTMLInputElement).value } : w)) })} />
              <input aria-label={`Version ${vi + 1} URL`} className="input-field min-h-[44px] font-mono" value={v.url} placeholder="https://example.com/de/"
                onChange={(e) => setSet(si, { ...s, versions: s.versions.map((w, j) => (j === vi ? { ...w, url: (e.target as HTMLInputElement).value } : w)) })} />
              <button type="button" aria-label={`Remove version ${vi + 1}`} className="btn-secondary min-h-[44px]"
                onClick={() => setSet(si, { ...s, versions: s.versions.filter((_, j) => j !== vi) })}>Remove</button>
            </div>
          ))}
          <button type="button" className="btn-secondary min-h-[44px]"
            onClick={() => setSet(si, { ...s, versions: [...s.versions, { code: '', url: 'https://' }] })}>Add a version</button>
        </div>
      ))}
      <Field label="Paste rows into the last set (one per line: code, URL — comma, tab or space separated)">
        <textarea className="input-field font-mono text-xs" rows={3} value={paste} placeholder={'es-ES, https://example.com/es/\nit-IT https://example.com/it/'}
          onChange={(e) => setPaste((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => {
          const rows = lines119(paste).map((line) => {
            const m = line.split(/[\s,;\t]+/).filter(Boolean);
            return { code: m[0] || '', url: m[1] || '' };
          }).filter((r) => r.code);
          if (rows.length) { const last = sets[sets.length - 1]; setSet(sets.length - 1, { ...last, versions: [...last.versions, ...rows] }); setPaste(''); }
        }}>Add pasted rows</button>
        <button type="button" className="btn-secondary min-h-[44px]"
          onClick={() => setSets([...sets, { name: 'New page', versions: [{ code: 'en', url: 'https://example.com/new' }, { code: 'x-default', url: 'https://example.com/new' }] }])}>Add another page</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setSets(JSON.parse(JSON.stringify(HL_DEFAULT119)))}>Reset to the example</button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Output format">
        {([['html', 'HTML head'], ['sitemap', 'XML sitemap'], ['headers', 'HTTP headers']] as const).map(([k, label]) => (
          <button key={k} type="button" aria-pressed={format === k} className={`${format === k ? 'btn-primary' : 'btn-secondary'} min-h-[44px]`} onClick={() => setFormat(k)}>{label}</button>
        ))}
      </div>
      {sets.map((s, si) => (
        <div key={si} className="space-y-2">
          <Output label={`${s.name || `Set ${si + 1}`}: the same tags on all ${s.versions.filter((v) => v.code.trim().toLowerCase() !== 'x-default').length} pages`} text={renderSet(s)} />
          <div className="flex flex-wrap gap-2">
            <CopyBtn text={renderSet(s)} label={`Copy ${s.name || 'set'} tags`} />
            <DlBtn text={renderSet(s)} filename={`hreflang-${si + 1}.${format === 'sitemap' ? 'xml' : format === 'headers' ? 'txt' : 'html'}`} label={`Download hreflang-${si + 1}`} />
          </div>
        </div>
      ))}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Every version lists every version, itself included, and the links must go both ways or the pair is ignored. Codes are a language (ISO 639-1), optionally a script and a country: en, en-GB, zh-Hant-TW. en-UK is wrong — the United Kingdom is GB. Use one method per page set.</p>
      <div className="space-y-3 rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
        <p className="text-sm font-bold">Check a live page</p>
        <Field label="The page's own URL">
          <input className="input-field min-h-[44px] font-mono" value={checkUrl} onChange={(e) => setCheckUrl((e.target as HTMLInputElement).value)} />
        </Field>
        <Field label="Its hreflang tags (paste the link tags from the page source)">
          <textarea className="input-field font-mono text-xs" rows={4} value={checkTags} onChange={(e) => setCheckTags((e.target as HTMLTextAreaElement).value)} />
        </Field>
        <p className="text-sm" role="status">
          {checked.tags.length} hreflang tag{checked.tags.length === 1 ? '' : 's'} found{checked.tags.length ? `: ${checked.tags.map((t) => t.code).join(', ')}` : ''}.
          {checked.notes.length ? ' ' + checked.notes.join(' ') : ' No problems found.'}
        </p>
      </div>
    </div>
  );
}

/* ---- ICP builder ---- */
interface Icp119 { product: string; industry: string; size: string; region: string; revenue: string; stack: string; buyer: string; user: string; champion: string; pains: string; triggers: string; gather: string; must: string; objections: string; walkaway: string }
const ICP_DEFAULT119: Icp119 = {
  product: 'Automatic invoice reminders', industry: 'B2B wholesale and distribution', size: '20 to 200',
  region: 'the UK and Ireland', revenue: '£2M to £25M', stack: 'Xero\nQuickBooks Online\nHubSpot',
  buyer: 'Finance director', user: 'Accounts receivable team', champion: 'Credit controller',
  pains: 'Chasing late payments by hand\nNo clear view of who owes what\nCash flow surprises at month end',
  triggers: 'A large customer paying 60 days late\nA new finance director joining\nA bank asking about debtor days',
  gather: 'Accounting software user groups\nCredit management association events\nNewsletters for finance leaders',
  must: 'Two-way sync with Xero or QuickBooks\nReminders that can be edited before they go out\nA monthly plan with no annual lock-in',
  objections: 'Will automatic reminders annoy our best customers?\nWe already have a credit controller\nAnother tool to log in to',
  walkaway: 'Fewer than 50 invoices a month\nBusinesses paid upfront by card\nAn in-house ERP with no API',
};
const ICP_SAAS119: Icp119 = {
  product: 'Usage analytics for SaaS teams', industry: 'B2B software', size: '10 to 100', region: 'North America and Europe',
  revenue: '$1M to $10M ARR', stack: 'Segment\nSlack\nHubSpot', buyer: 'Head of Product', user: 'Product managers',
  champion: 'Growth lead', pains: 'No idea which features drive retention\nDashboards nobody opens\nRoadmap arguments settled by opinion',
  triggers: 'Churn ticking up two quarters in a row\nA new head of product joining\nA pricing change that needs evidence',
  gather: 'Product management communities\nSaaS founder groups\nGrowth newsletters',
  must: 'Installs in under an hour\nCohorts without SQL\nSlack alerts for key accounts',
  objections: 'We already have a BI tool\nEngineering has no time to instrument events\nAnother dashboard to maintain',
  walkaway: 'Pre-revenue with under 100 users\nNo web product\nNeeds on-premise hosting',
};
const ICP_SERVICE119: Icp119 = {
  product: 'Bookkeeping for trades businesses', industry: 'Construction and trades', size: '5 to 40', region: 'the South East',
  revenue: '£500k to £5M', stack: 'Xero\nDext\nWhatsApp', buyer: 'Owner', user: 'Office manager', champion: 'Site foreman',
  pains: 'Receipts in van glove boxes\nVAT returns done at midnight\nNo idea which jobs make money',
  triggers: 'A tax investigation letter\nHiring a second crew\nThe current bookkeeper retiring',
  gather: 'Trade association breakfasts\nBuilders merchant counters\nLocal business Facebook groups',
  must: 'Fixed monthly fee\nPhoto receipts from a phone\nJob-by-job profit reports',
  objections: 'My partner does the books\nAccountants are all the same\nToo small to need help',
  walkaway: 'Cash-only with no records\nUnder £100k turnover\nWants help hiding income',
};
function IcpTool() {
  const [f, setF] = useState<Icp119>(ICP_DEFAULT119);
  const set = (k: keyof Icp119) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: (e.target as HTMLInputElement).value });
  const answered = (Object.keys(f) as (keyof Icp119)[]).filter((k) => f[k].trim()).length;
  const stack = lines119(f.stack.replace(/,/g, '\n'));
  const pains = lines119(f.pains); const triggers = lines119(f.triggers); const gather = lines119(f.gather);
  const must = lines119(f.must); const objections = lines119(f.objections); const walkaway = lines119(f.walkaway);
  const paragraph = [
    `We sell ${lowerFirst119(f.product) || '[what you sell]'} to teams in ${f.industry || '[industry]'}, with ${f.size || '[size]'} employees, based in ${f.region || '[region]'}, with ${f.revenue || '[revenue]'} in annual revenue${stack.length ? `, usually already using ${joinList119(stack)}` : ''}.`,
    f.buyer && `Sign-off comes from the ${lowerFirst119(f.buyer)}.`,
    f.user && `Day-to-day use sits with the ${lowerFirst119(f.user)}.`,
    f.champion && `The push from inside comes from the ${lowerFirst119(f.champion)}.`,
    pains.length && `Their biggest pains are ${joinList119(pains.map(lowerFirst119))}.`,
    triggers.length && `They usually start looking after ${joinList119(triggers.map(lowerFirst119))}.`,
    gather.length && `You find them in ${joinList119(gather.map(lowerFirst119))}.`,
    must.length && `To buy, they need ${joinList119(must.map(lowerFirst119))}.`,
    walkaway.length && `Not a fit: ${walkaway.map(lowerFirst119).join('; ')}.`,
  ].filter(Boolean).join(' ');
  const questions: [string, string][] = [
    ['What do you sell, and who do you sell it to?', f.industry],
    ['How many people work at the company today?', f.size ? `${f.size} employees` : ''],
    ['Where are you and most of your customers based?', f.region],
    ['Roughly what is your annual revenue?', f.revenue],
    [`Which tools do you use today?${stack.length ? ` Is ${joinList119(stack)} among them?` : ''}`, stack.length ? `Uses ${joinList119(stack)}` : ''],
    ...pains.map((p): [string, string] => [`Does "${lowerFirst119(p)}" sound familiar? How do you handle it today?`, 'A problem they feel, with a cost they can name']),
    ...triggers.map((t): [string, string] => [`Has anything like ${lowerFirst119(t)} happened recently?`, 'Yes, recently: the timing is right']),
    ['Who signs off on a purchase like this, and who else needs to agree?', f.buyer ? `The ${lowerFirst119(f.buyer)} signs off` : ''],
    ['Who would use it every day?', f.user ? `The ${lowerFirst119(f.user)}` : ''],
    ['Who on the team feels this problem most?', f.champion ? `The ${lowerFirst119(f.champion)}, ready to push for it` : ''],
    ...must.map((m): [string, string] => [`Before you could buy, would you need ${lowerFirst119(m)}?`, 'Something you can offer']),
    ['Is fixing this a priority this quarter? What happens if nothing changes?', 'A date or a cost of waiting'],
  ];
  const md = [
    `# Ideal customer profile: ${f.product || 'Untitled'}`, '',
    '## Company', `- Industry: ${f.industry}`, `- Company size (employees): ${f.size}`, `- Region: ${f.region}`,
    `- Revenue range: ${f.revenue}`, `- Tech stack: ${stack.join(', ')}`, '',
    '## People', `- Economic buyer: ${f.buyer}`, `- User: ${f.user}`, `- Champion: ${f.champion}`, '',
    '## Pains', ...pains.map((x) => `- ${x}`), '',
    '## Triggers that start a search', ...triggers.map((x) => `- ${x}`), '',
    '## Where they gather', ...gather.map((x) => `- ${x}`), '',
    '## Must-haves to buy', ...must.map((x) => `- ${x}`), '',
    '## Objections', ...objections.map((x) => `- ${x}`), '',
    '## Walk away if', ...walkaway.map((x) => `- ${x}`), '',
    '## Who we sell to', paragraph, '',
    '## Qualifying questions', ...questions.map(([q, good]) => `- ${q}${good ? ` (Good sign: ${good})` : ''}`), '',
  ].join('\n');
  const textField = (label: string, k: keyof Icp119) => (
    <Field label={label}><input className="input-field min-h-[44px]" value={f[k]} onChange={set(k)} /></Field>
  );
  const listField = (label: string, k: keyof Icp119) => (
    <Field label={label}><textarea className="input-field text-xs" rows={3} value={f[k]} onChange={set(k)} /></Field>
  );
  return (
    <div className="space-y-4">
      <p className="text-sm" role="status">Ideal customer profile — {answered} of 15 answered. Edit the answers and the profile, paragraph and questions rebuild as you type.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setF(ICP_DEFAULT119)}>Example profile</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setF(ICP_SAAS119)}>B2B SaaS example</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setF(ICP_SERVICE119)}>Service business example</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setF(Object.fromEntries(Object.keys(f).map((k) => [k, ''])) as unknown as Icp119)}>Blank</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {textField('What you sell (product or service)', 'product')}
        {textField('Industry', 'industry')}
        {textField('Company size (employees)', 'size')}
        {textField('Region', 'region')}
        {textField('Revenue range (annual)', 'revenue')}
        {textField('Economic buyer (signs off, owns the budget)', 'buyer')}
        {textField('User (uses it every day)', 'user')}
        {textField('Champion (pushes for it inside)', 'champion')}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {listField('Tech stack — one per line', 'stack')}
        {listField('Pains — one per line, short phrases', 'pains')}
        {listField('Triggers that start a search — one per line', 'triggers')}
        {listField('Where they gather — one per line', 'gather')}
        {listField('Must-haves to buy — one per line', 'must')}
        {listField('Objections — one per line', 'objections')}
        {listField('Walk away if — one per line', 'walkaway')}
      </div>
      <Output label="Who we sell to" text={paragraph} />
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={paragraph} label="Copy paragraph" />
        <CopyBtn text={md} label="Copy as Markdown" />
        <DlBtn text={md} filename="icp.md" label="Download .md" />
        <CopyBtn text={questions.map(([q, good]) => `${q}${good ? `\n  Good sign: ${good}` : ''}`).join('\n')} label="Copy qualifying questions" />
      </div>
      <div className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
        <p className="text-sm font-bold">Qualifying questions</p>
        <p className="mb-2 text-xs">Built from your answers, for a first call. Each comes with what a good answer sounds like.</p>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm">
          {questions.map(([q, good], i) => (
            <li key={i}>{q}{good && <span className="block text-xs text-[#4b505c] dark:text-[#b4b6be]">Good sign: {good}</span>}</li>
          ))}
        </ol>
      </div>
      <Output label="One-page profile (Markdown)" text={md} />
    </div>
  );
}

/* ---- Idea validation scorecard ---- */
const IDEA_CRITERIA119: [string, string, string, string][] = [
  ['Pain severity', 'a mild annoyance people shrug off', 'a costly, urgent problem they already try to fix', 'Interview 5 people who have it and ask what it cost them last month.'],
  ['Frequency', 'it comes up once a year or less', 'it comes up every day or week', 'Ask how often it happens and what they do each time.'],
  ['Willingness to pay', 'nobody spends money on it today', 'people already pay for a worse fix', 'Ask for a pre-order, a deposit or a paid pilot, not a compliment.'],
  ['Market size', 'too few buyers to build a business on', 'plenty of buyers at your price to reach your goal', 'Count reachable buyers bottom-up: channels x audience x realistic conversion.'],
  ['Competition', 'crowded with strong products people love', 'only weak options or spreadsheet workarounds', 'List every alternative and read their bad reviews for the gap you would fill.'],
  ['Ability to reach buyers', 'no idea where to find them', 'you could get them on calls this week', 'Try to book 10 calls through one channel in one week.'],
  ['Founder fit', 'a new field, no contacts, no edge', 'you lived the problem and know the buyers', 'Write down your unfair edge in one sentence; if you cannot, borrow one via a partner.'],
  ['Build effort', 'years of work or deep tech before launch', 'a first version in a few weeks', 'Cut scope until a testable version fits in two weeks, then re-score.'],
];
function IdeaScoreTool() {
  const [names, setNames] = useState<string[]>(['Invoice chasing for freelancers', 'AI pitch deck reviewer', 'Marketplace for used lab gear']);
  const [weights, setWeights] = useState<number[]>([20, 10, 20, 10, 10, 15, 10, 5]);
  const [scores, setScores] = useState<number[][]>([
    [5, 4, 4, 4, 3, 4, 4, 5], [3, 2, 2, 3, 1, 3, 3, 4], [4, 2, 4, 3, 4, 2, 2, 3],
  ]);
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  const totals = scores.map((row) => Math.round(row.reduce((a, s, i) => a + ((s - 1) / 4) * (weights[i] / totalWeight) * 100, 0)));
  const verdict = (i: number) => {
    const t = totals[i];
    if (t >= 70 && !scores[i].includes(1)) return 'Build it';
    if (t >= 50 || (t >= 70 && scores[i].includes(1))) return 'Test more';
    return 'Park it';
  };
  const ranked = names.map((_, i) => i).sort((a, b) => totals[b] - totals[a]);
  const testNext = (i: number) => IDEA_CRITERIA119
    .map(([name, , , advice], ci) => ({ name, advice, score: scores[i][ci], cost: weights[ci] * (5 - scores[i][ci]) }))
    .filter((c) => c.score <= 3).sort((a, b) => b.cost - a.cost).slice(0, 2);
  const best = ranked[0];
  const summary = names.length > 1
    ? `${names[best]} scores ${totals[best]} out of 100, ${totals[best] - totals[ranked[1]]} points ahead of ${names[ranked[1]]}.${testNext(best)[0] ? ` Test ${lowerFirst119(testNext(best)[0].name)} next.` : ''}`
    : `${names[best]} scores ${totals[best]} out of 100.`;
  const csv = [
    ['Criterion', 'Weight', ...names].join(','),
    ...IDEA_CRITERIA119.map(([name], ci) => [name, weights[ci], ...scores.map((row) => row[ci])].join(',')),
    ['Total out of 100', totalWeight, ...totals].join(','),
  ].join('\n');
  const copyText = [summary, ...ranked.map((i, r) => `${String.fromCharCode(65 + i)}. ${names[i]} — ${totals[i]}/100, rank ${r + 1} of ${names.length}, ${verdict(i)}`)].join('\n');
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]" role="status">
        <p className="text-xs font-semibold">{verdict(best)} — best bet</p>
        <p className="text-2xl font-bold">{names[best]}</p>
        <p className="text-sm">{summary}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {ranked.map((i, r) => (
          <div key={i} className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
            <p className="text-xs font-bold">{String.fromCharCode(65 + i)} · Rank {r + 1} of {names.length}</p>
            <p className="font-bold">{names[i]}</p>
            <p className="text-3xl font-bold tabular-nums">{totals[i]} <span className="text-sm font-semibold">/ 100</span></p>
            <p className="text-sm font-semibold">{verdict(i)}</p>
            {testNext(i).map((c) => (
              <p key={c.name} className="mt-1 text-xs">What to test next — {c.name} ({c.score}/5): {c.advice}</p>
            ))}
          </div>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {names.map((name, i) => (
          <div key={i} className="flex items-end gap-2">
            <div className="flex-1">
              <Field label={`Idea ${String.fromCharCode(65 + i)}`}>
                <input className="input-field min-h-[44px]" value={name}
                  onChange={(e) => setNames(names.map((n, j) => (j === i ? (e.target as HTMLInputElement).value : n)))} />
              </Field>
            </div>
            {names.length > 1 && (
              <button type="button" className="btn-secondary min-h-[44px]" aria-label={`Remove idea ${String.fromCharCode(65 + i)}`}
                onClick={() => { setNames(names.filter((_, j) => j !== i)); setScores(scores.filter((_, j) => j !== i)); }}>Remove</button>
            )}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {names.length < 3 && (
          <button type="button" className="btn-secondary min-h-[44px]"
            onClick={() => { setNames([...names, 'New idea']); setScores([...scores, Array(8).fill(3)]); }}>Add an idea</button>
        )}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setWeights([20, 10, 20, 10, 10, 15, 10, 5])}>Balanced weights</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setWeights([25, 10, 25, 5, 10, 15, 5, 5])}>Bootstrapped weights</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setWeights([15, 10, 15, 30, 5, 10, 10, 5])}>Venture-scale weights</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => {
          setNames(['Invoice chasing for freelancers', 'AI pitch deck reviewer', 'Marketplace for used lab gear']);
          setWeights([20, 10, 20, 10, 10, 15, 10, 5]);
          setScores([[5, 4, 4, 4, 3, 4, 4, 5], [3, 2, 2, 3, 1, 3, 3, 4], [4, 2, 4, 3, 4, 2, 2, 3]]);
        }}>Reset to the example</button>
      </div>
      <p className="text-xs">Weights add up to {totalWeight}. Each counts as its share of the total; edit any weight below.</p>
      <div className="space-y-3">
        {IDEA_CRITERIA119.map(([name, low, high], ci) => (
          <div key={name} className="rounded-xl border border-[#e6e7ea] p-3 dark:border-[#323238]">
            <div className="flex flex-wrap items-center gap-2">
              <p className="flex-1 text-sm font-bold">{name}</p>
              <label className="flex items-center gap-1 text-xs font-semibold">Weight
                <input inputMode="numeric" aria-label={`${name} weight`} className="input-field min-h-[44px] w-16 text-right tabular-nums" value={weights[ci]}
                  onChange={(e) => setWeights(weights.map((w, j) => (j === ci ? Math.max(0, num119((e.target as HTMLInputElement).value)) : w)))} />
              </label>
            </div>
            <p className="text-xs">1 = {low}. 5 = {high}.</p>
            {names.map((idea, ii) => (
              <div key={ii} className="mt-1 flex flex-wrap items-center gap-1">
                <span className="min-w-[180px] flex-1 text-xs font-semibold">{String.fromCharCode(65 + ii)} {idea}</span>
                {[1, 2, 3, 4, 5].map((v) => (
                  <button key={v} type="button" aria-pressed={scores[ii][ci] === v} aria-label={`${idea} ${name} score ${v}`}
                    className={`${scores[ii][ci] === v ? 'btn-primary' : 'btn-secondary'} min-h-[44px] min-w-[44px]`}
                    onClick={() => setScores(scores.map((row, j) => (j === ii ? row.map((s, k) => (k === ci ? v : s)) : row)))}>{v}</button>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="overflow-auto rounded-xl border border-[#e6e7ea] dark:border-[#323238]">
        <table className="w-full text-left text-xs">
          <thead><tr className="border-b border-[#e6e7ea] dark:border-[#323238]">
            <th className="p-3">Criterion</th><th className="p-3">Weight</th>
            {names.map((n, i) => <th key={i} className="p-3">{String.fromCharCode(65 + i)}</th>)}
          </tr></thead>
          <tbody>
            {IDEA_CRITERIA119.map(([name], ci) => (
              <tr key={name} className="border-b border-[#e6e7ea] dark:border-[#323238]">
                <td className="p-3 font-semibold">{name}</td><td className="p-3 tabular-nums">{weights[ci]}</td>
                {scores.map((row, i) => <td key={i} className="p-3 tabular-nums">{row[ci]}</td>)}
              </tr>
            ))}
            <tr><td className="p-3 font-bold">Total out of 100</td><td className="p-3 tabular-nums">{totalWeight}</td>
              {totals.map((t, i) => <td key={i} className="p-3 font-bold tabular-nums">{t}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={copyText} label="Copy results" />
        <DlBtn text={csv} filename="idea-scorecard.csv" label="Download CSV" type="text/csv" />
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Total is the weighted average of the scores, mapped so a 1 counts as 0 and a 5 as 100. 70 or more is build it, 50 to 69 is test more and under 50 is park it, and a 1 on any criterion holds an idea at test more. What to test next is the criteria scored 3 or lower that cost the most points (weight x (5 - score)). Score what you have evidence for, not what you hope.</p>
    </div>
  );
}

/* ---- Incident message templates ---- */
function fmtWhen119(dt: string, tz: string): string {
  if (!dt) return '[time]';
  const [date, time] = dt.split('T');
  if (!time) return dt;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [, m, d] = date.split('-').map(Number);
  return `${time.slice(0, 5)} ${tz} on ${months[(m || 1) - 1]} ${d}`;
}
function fmtDur119(mins: number): string {
  if (!Number.isFinite(mins) || mins < 0) return '';
  const h = Math.floor(mins / 60); const m = Math.round(mins % 60);
  if (h && m) return `${h} hour${h === 1 ? '' : 's'} ${m} minute${m === 1 ? '' : 's'}`;
  if (h) return `${h} hour${h === 1 ? '' : 's'}`;
  return `${m} minute${m === 1 ? '' : 's'}`;
}
function IncidentTool() {
  const [service, setService] = useState('Quillbase');
  const [affected, setAffected] = useState('card payments at checkout');
  const [impact, setImpact] = useState('Partial outage');
  const [tz, setTz] = useState('UTC');
  const [started, setStarted] = useState('2026-12-03T14:02');
  const [nextUpdate, setNextUpdate] = useState('14:45');
  const [workaround, setWorkaround] = useState('You can still pay by bank transfer from the invoice page.');
  const [action, setAction] = useState('We are rolling back a database change made earlier today.');
  const [resolved, setResolved] = useState('2026-12-03T15:47');
  const [cause, setCause] = useState('A database change locked the payments table, so card payments timed out instead of going through.');
  const [promisePostmortem, setPromisePostmortem] = useState(true);
  const [postmortemLink, setPostmortemLink] = useState('');
  const [maintStart, setMaintStart] = useState('2026-12-12T02:00');
  const [maintEnd, setMaintEnd] = useState('2026-12-12T03:30');
  const [channel, setChannel] = useState<'status' | 'email' | 'x' | 'banner'>('status');
  const [tone, setTone] = useState<'short' | 'detailed'>('detailed');
  const duration = fmtDur119((new Date(resolved).getTime() - new Date(started).getTime()) / 60000);
  const maintDur = fmtDur119((new Date(maintEnd).getTime() - new Date(maintStart).getTime()) / 60000);
  const capAffected = affected ? affected.charAt(0).toUpperCase() + affected.slice(1) : 'The service';
  const impactLine = impact === 'Major outage' ? 'The service is unavailable for most customers.'
    : impact === 'Degraded performance' ? 'Some customers are seeing slowness.' : 'Some customers are seeing errors.';
  const nextLine = nextUpdate ? `We will post the next update by ${nextUpdate} ${tz}.` : '';
  const stages: { title: string; status: string; body: string }[] = [
    { title: `Issues with ${affected}`, status: 'Investigating', body: [
      `We are investigating issues with ${affected} on ${service}, starting at ${fmtWhen119(started, tz)}.`,
      impactLine, workaround && `Workaround: ${workaround}`, nextLine].filter(Boolean).join(' ') },
    { title: `Issues with ${affected}`, status: 'Identified', body: [
      `We have found the cause of the issues with ${affected} that started at ${fmtWhen119(started, tz)}.`,
      action, 'Some customers are still seeing errors.', workaround && `Workaround: ${workaround}`,
      nextUpdate && `Next update by ${nextUpdate} ${tz}.`].filter(Boolean).join(' ') },
    { title: `Issues with ${affected}`, status: 'Monitoring', body: [
      `We have put a fix in place for the issues with ${affected} and are monitoring the results.`,
      `${capAffected} should be back to normal now. If you still see problems, please contact support.`,
      nextUpdate && `Next update by ${nextUpdate} ${tz}.`].filter(Boolean).join(' ') },
    { title: `Issues with ${affected}`, status: 'Resolved', body: [
      `This incident has been resolved as of ${fmtWhen119(resolved, tz)}, and ${affected} should be working normally.`,
      duration && `It lasted ${duration} (from ${started.slice(11, 16)} to ${resolved.slice(11, 16)} ${tz}).`,
      cause && `What happened: ${cause}`,
      'We are sorry for the trouble this caused.',
      promisePostmortem && 'We will publish a postmortem with the details and what we are changing so it does not happen again.'].filter(Boolean).join(' ') },
    { title: `Postmortem: issues with ${affected}`, status: 'Postmortem', body: [
      `We have published the postmortem for the incident on ${fmtWhen119(started, tz).split(' on ')[1] || ''} that affected ${affected}${duration ? ` for ${duration}` : ''}.`,
      'It explains what happened, why, and what we are changing so it does not happen again.',
      cause && `In short: ${cause}`,
      `Read it here: ${postmortemLink || '[link to the postmortem]'}`].filter(Boolean).join(' ') },
    { title: `Scheduled maintenance: ${affected}`, status: 'Scheduled', body: [
      `We will carry out scheduled maintenance on ${service} from ${maintStart.slice(11, 16)} to ${maintEnd.slice(11, 16)} ${tz} on ${fmtWhen119(maintStart, tz).split(' on ')[1] || ''}${maintDur ? ` (about ${maintDur})` : ''}.`,
      `${capAffected} may be briefly unavailable during this window.`,
      workaround && `Workaround: ${workaround}`,
      'There is nothing you need to do. We will post an update here when the work is complete.'].filter(Boolean).join(' ') },
  ];
  const renderStage = (s: { title: string; status: string; body: string }, ch: typeof channel) => {
    if (ch === 'email') return `Subject: [${s.status}] ${s.title} — ${service}\n\nHi there,\n\n${s.body}\n\nThanks for your patience,\nThe ${service} team`;
    if (ch === 'banner') {
      const first = s.body.split('. ')[0] + '.';
      return `${s.status}: ${first}`;
    }
    if (ch === 'x') {
      const text = `${s.status}: ${s.body}`;
      return text.length <= 280 ? text : text.slice(0, 277).trimEnd() + '…';
    }
    return tone === 'short' ? s.body.split('. ').slice(0, 2).join('. ') + '.' : s.body;
  };
  const channelLabel = { status: 'status page', email: 'email', x: 'X post', banner: 'in-app banner' }[channel];
  const allMd = (['status', 'email', 'x', 'banner'] as const).map((ch) =>
    `## ${{ status: 'Status page', email: 'Email', x: 'X post', banner: 'In-app banner' }[ch]}\n\n` +
    stages.map((s, i) => `### ${i + 1}. ${s.status} — ${s.title}\n\n${renderStage(s, ch)}`).join('\n\n')).join('\n\n');
  const field = (label: string, value: string, set: (v: string) => void, type = 'text') => (
    <Field label={label}>
      <input type={type} className="input-field min-h-[44px]" value={value} onChange={(e) => set((e.target as HTMLInputElement).value)} />
    </Field>
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {field('Service or product', service, setService)}
        {field('What is affected (lower case, mid-sentence)', affected, setAffected)}
        <Field label="Impact">
          <select className="input-field min-h-[44px]" value={impact} onChange={(e) => setImpact((e.target as HTMLSelectElement).value)}>
            {['Degraded performance', 'Partial outage', 'Major outage'].map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Field>
        {field('Time zone (every time below is in this zone)', tz, setTz)}
        {field('Started at', started, setStarted, 'datetime-local')}
        {field('Next update by (optional, HH:MM)', nextUpdate, setNextUpdate)}
        {field('Resolved at', resolved, setResolved, 'datetime-local')}
        {field('Postmortem link (optional)', postmortemLink, setPostmortemLink)}
        {field('Maintenance starts', maintStart, setMaintStart, 'datetime-local')}
        {field('Maintenance ends', maintEnd, setMaintEnd, 'datetime-local')}
      </div>
      <p className="text-sm" role="status">{duration ? `The incident lasted ${duration}.` : 'Set a resolved time after the start to see the duration.'}</p>
      <Field label="Workaround (optional, shown from the first message)">
        <textarea className="input-field text-xs" rows={2} value={workaround} onChange={(e) => setWorkaround((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <Field label="What you are doing about it (for the identified stage)">
        <textarea className="input-field text-xs" rows={2} value={action} onChange={(e) => setAction((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <Field label="Root cause (plain sentences for customers, no internal names)">
        <textarea className="input-field text-xs" rows={2} value={cause} onChange={(e) => setCause((e.target as HTMLTextAreaElement).value)} />
      </Field>
      <label className="flex min-h-[44px] items-center gap-2 text-xs font-semibold">
        <input type="checkbox" checked={promisePostmortem} onChange={(e) => setPromisePostmortem((e.target as HTMLInputElement).checked)} />
        Promise a postmortem in the resolved message
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Channel">
        {([['status', 'Status page'], ['email', 'Email'], ['x', 'X post'], ['banner', 'In-app banner']] as const).map(([k, label]) => (
          <button key={k} type="button" aria-pressed={channel === k} className={`${channel === k ? 'btn-primary' : 'btn-secondary'} min-h-[44px]`} onClick={() => setChannel(k)}>{label}</button>
        ))}
        {([['short', 'Short'], ['detailed', 'Detailed']] as const).map(([k, label]) => (
          <button key={k} type="button" aria-pressed={tone === k} className={`${tone === k ? 'btn-primary' : 'btn-secondary'} min-h-[44px]`} onClick={() => setTone(k)}>{label}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={stages.map((s, i) => `${i + 1}. ${s.status} — ${s.title}\n${renderStage(s, channel)}`).join('\n\n')} label={`Copy all ${channelLabel} messages`} />
        <DlBtn text={allMd} filename="incident-messages.md" label="Download every channel (.md)" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => {
          setService(''); setAffected(''); setWorkaround(''); setAction(''); setCause(''); setPostmortemLink(''); setNextUpdate('');
        }}>Blank</button>
      </div>
      <div className="space-y-3">
        {stages.map((s, i) => {
          const msg = renderStage(s, channel);
          return (
            <div key={s.status} className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
              <p className="text-sm font-bold">{i + 1} {s.status}</p>
              <p className="text-xs">Incident title: {s.title}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm">{msg}</p>
              <p className="mt-1 text-xs">{msg.length} characters</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <CopyBtn text={msg} label="Copy message" />
                <CopyBtn text={s.title} label="Copy incident title" />
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Words in square brackets are fields still empty: fill them in above or edit them after pasting. Times are written exactly as you enter them, in the zone you name. Posting a next-update time and keeping to it calms people down more than any wording trick.</p>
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
    case 'conference-badge-maker': return <ConfBadgeTool />;
    case 'terminal-mockup': return <TerminalTool />;
    case 'code-diff-image': return <CodeDiffTool />;
    case 'linkedin-carousel': return <CarouselTool />;
    case 'post-mockup': return <PostMockupTool />;
    case 'screenshot-annotator': return <AnnotatorTool />;
    case 'stream-overlays': return <StreamOverlayTool />;
    case 'talk-timer': return <TalkTimerTool />;
    case 'caesar-cipher': return <CaesarTool />;
    case 'cubic-bezier': return <BezierTool />;
    case 'invisible-characters': return <InvisibleTool />;
    case 'remove-accents': return <AccentsTool />;
    case 'word-frequency': return <WordFreqTool />;
    case 'screen-ppi': return <PpiTool />;
    case 'prefix-suffix-lines': return <PrefixSuffixTool />;
    case 'wrap-text': return <WrapTextTool />;
    case 'remove-emojis': return <RemoveEmojisTool />;
    case 'sum-numbers': return <SumNumbersTool />;
    case 'reverse-text': return <ReverseTextTool />;
    case 'download-time': return <DownloadTimeTool />;
    case 'fibonacci-calculator': return <FibonacciTool />;
    case 'crc32-generator': return <Crc32Tool />;
    case 'day-of-year-calculator': return <DayOfYearTool />;
    case 'team-generator': return <TeamGeneratorTool />;
    case 'lumpsum-calculator': return <LumpsumTool />;
    case 'marks-percentage-calculator': return <MarksPercentageTool />;
    case 'a-b-test-sample-size-calculator': return <AbSampleSizeTool />;
    case 'a-b-test-significance-calculator': return <AbSignificanceTool />;
    case 'burn-rate-calculator': return <BurnRateTool />;
    case 'npv-and-irr-calculator': return <NpvIrrTool />;
    case 'tam-sam-som-calculator': return <TamSamSomTool />;
    case 'meeting-cost-calculator': return <MeetingCostTool />;
    case 'activation-rate-calculator': return <ActivationRateTool />;
    case 'acv-and-tcv-calculator': return <AcvTcvTool />;
    case 'cac-payback-calculator': return <CacPaybackTool />;
    case 'csat-calculator': return <CsatTool />;
    case 'funnel-calculator': return <FunnelTool />;
    case 'burn-multiple-calculator': return <BurnMultipleTool />;
    case '13-week-cash-flow': return <CashFlow13Tool />;
    case 'accounts-receivable-aging': return <ArAgingTool />;
    case 'app-store-fee-calculator': return <AppStoreFeeTool />;
    case 'cash-conversion-cycle': return <CashConversionTool />;
    case 'depreciation-calculator': return <DepreciationTool />;
    case 'default-alive-calculator': return <DefaultAliveTool />;
    case 'affiliate-commission-calculator': return <AffiliateCommissionTool />;
    case 'annual-discount-calculator': return <AnnualDiscountTool />;
    case 'anti-dilution-calculator': return <AntiDilutionTool />;
    case 'arr-multiple-valuation': return <ArrMultipleTool />;
    case 'budget-pacing-calculator': return <BudgetPacingTool />;
    case 'budget-vs-actual': return <BudgetVsActualTool />;
    case 'bundle-pricing-calculator': return <BundlePricingTool />;
    case 'cap-table-simulator': return <CapTableTool />;
    case 'co-founder-equity-split-calculator': return <CofounderSplitTool />;
    case 'cohort-retention-table': return <CohortRetentionTool />;
    case 'contractor-vs-employee-cost': return <ContractorVsEmployeeTool />;
    case 'convertible-note-calculator': return <ConvertibleNoteTool />;
    case 'cookie-banner-generator': return <CookieBannerTool />;
    case 'cost-per-hire-calculator': return <CostPerHireTool />;
    case 'csp-header-builder': return <CspTool />;
    case 'csv-anonymizer': return <CsvAnonymizerTool />;
    case 'csv-merger': return <CsvMergerTool />;
    case 'csv-pivot-table': return <CsvPivotTool />;
    case 'csv-splitter': return <CsvSplitterTool />;
    case 'customer-feedback-tagger': return <FeedbackTaggerTool />;
    case 'customer-health-score': return <HealthScoreTool />;
    case 'customer-interview-script': return <InterviewScriptTool />;
    case 'customer-rfm-segmenter': return <RfmTool />;
    case 'dark-mode-palette-generator': return <DarkPaletteTool />;
    case 'data-room-checklist': return <DataRoomTool />;
    case 'database-schema-visualizer': return <SchemaVizTool />;
    case 'database-size-estimator': return <DbSizeTool />;
    case 'decision-matrix': return <DecisionMatrixTool />;
    case 'design-tokens-generator': return <DesignTokensTool />;
    case 'dilution-calculator': return <DilutionTool />;
    case 'directory-submission-tracker': return <DirectoryTrackerTool />;
    case 'eisenhower-matrix': return <EisenhowerTool />;
    case 'email-list-cleaner': return <EmailListCleanerTool />;
    case 'email-metrics-calculator': return <EmailMetricsTool />;
    case 'email-subject-preview': return <EmailSubjectTool />;
    case 'email-warm-up-planner': return <EmailWarmupTool />;
    case 'employee-turnover-calculator': return <TurnoverTool />;
    case 'env-diff-checker': return <EnvDiffTool />;
    case 'error-budget-calculator': return <ErrorBudgetTool />;
    case 'esop-pool-sizer': return <EsopTool />;
    case 'eu-vat-number-format-checker': return <VatTool />;
    case 'exit-waterfall-calculator': return <WaterfallTool />;
    case 'expense-splitter': return <ExpenseSplitterTool />;
    case 'faq-page-builder': return <FaqPageBuilderTool />;
    case 'follower-growth-projector': return <FollowerGrowthTool />;
    case 'freemium-conversion-calculator': return <FreemiumTool />;
    case 'fully-loaded-employee-cost': return <FullyLoadedTool />;
    case 'gdpr-checklist': return <GdprChecklistTool />;
    case 'google-ads-preview': return <GoogleAdsPreviewTool />;
    case 'google-ads-search-terms-analyzer': return <SearchTermsTool />;
    case 'gross-margin-by-product': return <GrossMarginTool />;
    case 'hacker-news-title-checker': return <HnTitleTool />;
    case 'headcount-plan': return <HeadcountTool />;
    case 'headline-analyzer': return <HeadlineTool />;
    case 'hiring-funnel-calculator': return <HiringFunnelTool />;
    case 'hook-templates': return <HookTemplatesTool />;
    case 'hreflang-tag-generator': return <HreflangTool />;
    case 'icp-builder': return <IcpTool />;
    case 'idea-validation-scorecard': return <IdeaScoreTool />;
    case 'incident-message-templates': return <IncidentTool />;
    default: return <p className="text-sm">This tool is not available.</p>;
  }
}
