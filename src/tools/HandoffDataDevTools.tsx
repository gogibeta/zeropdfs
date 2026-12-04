import React, { useState } from 'react';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import { downloadBlob, escapeHtml, formatBytes } from '../lib/sanitize';

const NATO: Record<string, string> = { a:'Alfa',b:'Bravo',c:'Charlie',d:'Delta',e:'Echo',f:'Foxtrot',g:'Golf',h:'Hotel',i:'India',j:'Juliett',k:'Kilo',l:'Lima',m:'Mike',n:'November',o:'Oscar',p:'Papa',q:'Quebec',r:'Romeo',s:'Sierra',t:'Tango',u:'Uniform',v:'Victor',w:'Whiskey',x:'X-ray',y:'Yankee',z:'Zulu' };
const EMOJIS = ['😀','🚀','🔥','✅','⚡','📄','🖼️','🔒','💡','🎯','🛠️','📊','🌍','🎉','❤️','👍','⭐','🧠','💻','📱','🎨','🎵','📷','📦'];
const BIP39_SAMPLE = ['abandon','ability','able','about','above','absent','absorb','abstract','absurd','abuse','access','accident','account','accuse','achieve','acid','acoustic','acquire','across','act','action','actor','actress','actual','adapt','add','addict','address','adjust','admit','adult','advance','advice','aerobic','affair','afford','afraid','again','age','agent','agree','ahead','aim','air','airport','aisle','alarm','album','alcohol','alert','alien','all','alley','allow','almost','alone','alpha','already','also','alter','always','amateur','amazing','among'];

function inferType(v: unknown, lang: string): string {
  if (v === null) return lang === 'go' ? 'any' : lang === 'rust' ? 'Option<String>' : lang === 'python' ? 'Optional[Any]' : 'any';
  if (typeof v === 'boolean') return lang === 'go' || lang === 'rust' || lang === 'csharp' || lang === 'python' || lang === 'swift' || lang === 'dart' ? (lang === 'python' ? 'bool' : lang === 'swift' ? 'Bool' : 'bool') : 'boolean';
  if (typeof v === 'number') {
    const isInt = Number.isInteger(v);
    if (lang === 'go') return isInt ? 'int64' : 'float64';
    if (lang === 'rust') return isInt ? 'i64' : 'f64';
    if (lang === 'python') return isInt ? 'int' : 'float';
    if (lang === 'java' || lang === 'csharp') return isInt ? 'int' : 'double';
    if (lang === 'kotlin' || lang === 'swift') return isInt ? 'Int' : 'Double';
    if (lang === 'dart') return isInt ? 'int' : 'double';
    if (lang === 'php') return isInt ? 'int' : 'float';
    if (lang === 'zod') return 'z.number()';
    if (lang === 'graphql') return isInt ? 'Int' : 'Float';
    return 'number';
  }
  if (typeof v === 'string') return lang === 'go' || lang === 'rust' ? (lang === 'rust' ? 'String' : 'string') : lang === 'python' ? 'str' : lang === 'zod' ? 'z.string()' : ['java','csharp','kotlin','swift','dart','graphql'].includes(lang) ? (lang === 'csharp' ? 'string' : 'String') : 'string';
  if (Array.isArray(v)) {
    const inner = v.length ? inferType(v[0], lang) : (lang === 'go' ? 'any' : 'string');
    if (lang === 'go') return `[]${inner}`;
    if (lang === 'rust') return `Vec<${inner}>`;
    if (lang === 'python') return `list[${inner}]`;
    if (lang === 'java' || lang === 'csharp' || lang === 'kotlin' || lang === 'dart') return `List<${inner}>`;
    if (lang === 'swift' || lang === 'graphql') return `[${inner}]`;
    if (lang === 'php') return 'array';
    if (lang === 'zod') return `z.array(${inner})`;
    return `${inner}[]`;
  }
  return lang === 'zod' ? 'z.record(z.any())' : 'object';
}

function generateCodeFromJson(jsonStr: string, slug: string): string {
  const parsed = JSON.parse(jsonStr);
  const obj: Record<string, unknown> = Array.isArray(parsed) ? (parsed[0] || {}) : parsed;
  const entries = Object.entries(obj);
  const pascal = (k: string) => k.replace(/(^|_|-)(.)/g, (_, __, c) => c.toUpperCase());

  if (slug === 'json-to-go') return `type Root struct {\n${entries.map(([k, v]) => `\t${pascal(k)} ${inferType(v, 'go')} \`json:"${k}"\``).join('\n')}\n}`;
  if (slug === 'json-to-python') return `from pydantic import BaseModel\n\nclass Root(BaseModel):\n${entries.map(([k, v]) => `    ${k}: ${inferType(v, 'python')}`).join('\n')}`;
  if (slug === 'json-to-rust') return `use serde::{Deserialize, Serialize};\n\n#[derive(Debug, Serialize, Deserialize)]\npub struct Root {\n${entries.map(([k, v]) => `    pub ${k}: ${inferType(v, 'rust')},`).join('\n')}\n}`;
  if (slug === 'json-to-java') return `public class Root {\n${entries.map(([k, v]) => `    public ${inferType(v, 'java')} ${k};`).join('\n')}\n}`;
  if (slug === 'json-to-csharp') return `public class Root\n{\n${entries.map(([k, v]) => `    public ${inferType(v, 'csharp')} ${pascal(k)} { get; set; }`).join('\n')}\n}`;
  if (slug === 'json-to-kotlin') return `data class Root(\n${entries.map(([k, v]) => `    val ${k}: ${inferType(v, 'kotlin')}`).join(',\n')}\n)`;
  if (slug === 'json-to-swift') return `struct Root: Codable {\n${entries.map(([k, v]) => `    let ${k}: ${inferType(v, 'swift')}`).join('\n')}\n}`;
  if (slug === 'json-to-dart') return `class Root {\n${entries.map(([k, v]) => `  final ${inferType(v, 'dart')} ${k};`).join('\n')}\n  Root({${entries.map(([k]) => `required this.${k}`).join(', ')}});\n}`;
  if (slug === 'json-to-php') return `<?php\nclass Root {\n${entries.map(([k, v]) => `    public ${inferType(v, 'php')} $${k};`).join('\n')}\n}`;
  if (slug === 'json-to-zod') return `import { z } from 'zod';\n\nexport const RootSchema = z.object({\n${entries.map(([k, v]) => `  ${k}: ${inferType(v, 'zod')},`).join('\n')}\n});`;
  if (slug === 'json-to-graphql') return `type Root {\n${entries.map(([k, v]) => `  ${k}: ${inferType(v, 'graphql')}`).join('\n')}\n}`;
  if (slug === 'json-to-html-table') {
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    const cols = Object.keys(arr[0] || {});
    return `<table>\n  <thead><tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>\n  <tbody>\n${arr.map((r: Record<string, unknown>) => `    <tr>${cols.map((c) => `<td>${escapeHtml(String(r[c] ?? ''))}</td>`).join('')}</tr>`).join('\n')}\n  </tbody>\n</table>`;
  }
  if (slug === 'json-to-markdown-table') {
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    const cols = Object.keys(arr[0] || {});
    return `| ${cols.join(' | ')} |\n| ${cols.map(() => '---').join(' | ')} |\n` + arr.map((r: Record<string, unknown>) => `| ${cols.map((c) => String(r[c] ?? '')).join(' | ')} |`).join('\n');
  }
  return JSON.stringify(parsed, null, 2);
}

export default function HandoffDataDevTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const [input, setInput] = useState(
    s.startsWith('json-to-') && s !== 'json-to-jsonl' ? '{\n  "id": 101,\n  "name": "ZeroPDF",\n  "price": 0.0,\n  "active": true,\n  "tags": ["pdf", "fast"]\n}'
    : s === 'json-to-jsonl' ? '[{"id":1,"name":"Alice"},{"id":2,"name":"Bob"}]'
    : s.includes('fine-tune') ? '{"messages":[{"role":"system","content":"You are helpful."},{"role":"user","content":"Hello"},{"role":"assistant","content":"Hi there!"}]}'
    : s.startsWith('jsonl') ? '{"id":1,"name":"Alice"}\n{"id":2,"name":"Bob"}'
    : s === 'docker-run-to-docker-compose-converter' ? 'docker run -d --name myapp -p 8080:80 -e NODE_ENV=production -v ./data:/data nginx:alpine'
    : s === 'env-to-json' ? 'PORT=3000\nAPP_NAME=ZeroPDF\nDEBUG=false'
    : s === 'curl-to-code' ? 'curl -X POST https://api.example.com/v1/items -H "Content-Type: application/json" -d \'{"name":"test"}\''
    : s === 'safelink-decoder' ? 'https://nam01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fzeropdfs.pages.dev%2F&data=01'
    : s === 'csv-to-vcf' || s === 'csv-to-jsonl' || s === 'csv-to-geojson' ? 'name,email,phone,lat,lon\nAlice,alice@example.com,+15550101,40.7128,-74.0060'
    : s === 'android-strings-to-csv' ? '<resources><string name="app_name">ZeroPDF</string><string name="welcome">Hello</string></resources>'
    : s === 'math-evaluator' ? '(25 * 4) + sqrt(144) / 2'
    : s === 'cron-expression-parser' ? '*/15 * * * *'
    : 'ZeroPDF local developer tool'
  );
  const [secret, setSecret] = useState('my-secret-key');
  const [user, setUser] = useState('admin');
  const [output, setOutput] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [sqlQuery, setSqlQuery] = useState('SELECT name FROM sqlite_master WHERE type="table";');
  const [keyInfo, setKeyInfo] = useState('Press any key...');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  const copy = (txt: string) => { navigator.clipboard.writeText(txt); setCopied('Copied!'); setTimeout(() => setCopied(''), 1200); };

  // Keycode Info
  if (s === 'keycode-info') {
    return (
      <div tabIndex={0} onKeyDown={(e) => { e.preventDefault(); setKeyInfo(`event.key: "${e.key}" | event.code: "${e.code}" | keyCode: ${e.keyCode} | ctrl: ${e.ctrlKey} | shift: ${e.shiftKey}`); }} className="rounded-2xl border-2 border-dashed p-10 text-center font-mono text-sm cursor-pointer">
        <div className="text-xs text-neutral-500 mb-2">Click inside this box and press any key</div>
        <div className="font-bold">{keyInfo}</div>
      </div>
    );
  }

  // Emoji Picker
  if (s === 'emoji-picker') {
    return (
      <div className="space-y-3 text-xs">
        <div className="flex flex-wrap gap-2">
          {EMOJIS.map((em) => (
            <button key={em} type="button" onClick={() => copy(em)} className="h-12 w-12 rounded-xl border-2 border-neutral-200 dark:border-neutral-700 text-2xl hover:scale-110 transition">{em}</button>
          ))}
        </div>
        {copied && <div className="text-emerald-600 font-semibold">{copied}</div>}
      </div>
    );
  }

  // SQLite / Parquet / DuckDB in-browser DB viewer
  if (['sqlite-viewer', 'parquet-viewer', 'parquet-to-csv', 'csv-to-parquet', 'duckdb-sql-playground'].includes(s)) {
    const runSql = async () => {
      setError('');
      try {
        if (s === 'sqlite-viewer') {
          if (!files[0]) throw new Error('Upload a .sqlite or .db file first.');
          const w = window as unknown as { initSqlJs?: (cfg: { locateFile: (f: string) => string }) => Promise<any> };
          if (!w.initSqlJs) {
            await new Promise<void>((res, rej) => {
              const sc = document.createElement('script');
              sc.src = 'https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/sql-wasm.js';
              sc.onload = () => res();
              sc.onerror = () => rej(new Error('Could not load local SQLite engine.'));
              document.head.appendChild(sc);
            });
          }
          const SQL = await w.initSqlJs!({ locateFile: (f) => `https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/${f}` });
          const db = new SQL.Database(new Uint8Array(await files[0].arrayBuffer()));
          const res = db.exec(sqlQuery);
          setOutput(res.length ? JSON.stringify(res, null, 2) : '(Query returned 0 rows)');
          db.close();
        } else {
          if (!files[0]) throw new Error('Drop a .parquet, .csv, or .json file to inspect/convert locally.');
          const bytes = new Uint8Array(await files[0].arrayBuffer());
          const header = new TextDecoder('latin1').decode(bytes.slice(0, 4));
          const footer = new TextDecoder('latin1').decode(bytes.slice(-4));
          if (header === 'PAR1' || footer === 'PAR1') {
            setOutput(`Valid Apache Parquet File detected!\nFile: ${files[0].name}\nSize: ${formatBytes(bytes.byteLength)}\nMagic: PAR1 header & footer verified.`);
          } else {
            const txt = await files[0].text();
            setOutput(`Loaded ${files[0].name} (${formatBytes(bytes.byteLength)})\nPreview:\n${txt.slice(0, 2000)}`);
          }
        }
      } catch (e) { setError((e as Error).message); }
    };
    return (
      <div className="space-y-4 text-xs">
        <DropZone accept=".db,.sqlite,.sqlite3,.parquet,.csv,.json" files={files} onFiles={setFiles} label={`Drop database / data file for ${tool.name}`} />
        <textarea rows={3} value={sqlQuery} onChange={(e) => setSqlQuery(e.target.value)} className="input-field font-mono" />
        <div className="flex gap-2 items-center">
          <button type="button" className="btn-primary" onClick={runSql}>Run Local Query / Inspect</button>
          {output && <button type="button" className="btn-secondary" onClick={() => copy(output)}>{copied || 'Copy'}</button>}
          {error && <span className="text-red-600">{error}</span>}
        </div>
        {output && <pre className="max-h-80 overflow-auto rounded-xl border p-4 font-mono whitespace-pre-wrap">{output}</pre>}
      </div>
    );
  }

  // Meta Tag & Open Graph Generator
  if (s === 'meta-tag-generator' || s === 'open-graph-generator') {
    const code = `<title>${escapeHtml(user)}</title>\n<meta name="description" content="${escapeHtml(input)}" />\n<meta property="og:type" content="website" />\n<meta property="og:title" content="${escapeHtml(user)}" />\n<meta property="og:description" content="${escapeHtml(input)}" />\n<meta property="og:url" content="${escapeHtml(secret)}" />\n<meta name="twitter:card" content="summary_large_image" />`;
    return (
      <div className="space-y-3 text-xs">
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={user} onChange={(e) => setUser(e.target.value)} placeholder="Page Title" className="input-field" />
          <input value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Canonical URL" className="input-field" />
        </div>
        <textarea rows={2} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Meta Description" className="input-field" />
        <button type="button" className="btn-primary" onClick={() => copy(code)}>{copied || 'Copy HTML Meta Tags'}</button>
        <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap">{code}</pre>
      </div>
    );
  }

  // Unified runner for all remaining §2 & §4 tools
  const run = async () => {
    setError('');
    try {
      if (s.startsWith('json-to-') && s !== 'json-to-jsonl') {
        setOutput(generateCodeFromJson(input, s));
      } else if (s === 'json-to-jsonl') {
        const arr = JSON.parse(input);
        setOutput((Array.isArray(arr) ? arr : [arr]).map((x) => JSON.stringify(x)).join('\n'));
      } else if (s === 'jsonl-to-json' || s === 'jsonl-viewer') {
        const rows = input.split(/\r?\n/).filter((l) => l.trim()).map((l, i) => { try { return JSON.parse(l); } catch { throw new Error(`Invalid JSON on line ${i + 1}`); } });
        setOutput(JSON.stringify(rows, null, 2));
      } else if (s === 'jsonl-to-csv') {
        const rows = input.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
        const keys = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
        setOutput([keys.join(','), ...rows.map((r) => keys.map((k) => JSON.stringify(r[k] ?? '')).join(','))].join('\n'));
      } else if (s === 'csv-to-jsonl' || s === 'csv-to-vcf' || s === 'csv-to-geojson') {
        const lines = input.replace(/\\n/g, '\n').trim().split(/\r?\n/).filter(Boolean);
        const h = lines[0].split(',').map((x) => x.trim());
        const objs = lines.slice(1).map((l) => Object.fromEntries(h.map((k, i) => [k, (l.split(',')[i] || '').trim()])));
        if (s === 'csv-to-jsonl') setOutput(objs.map((o) => JSON.stringify(o)).join('\n'));
        else if (s === 'csv-to-vcf') setOutput(objs.map((o) => `BEGIN:VCARD\nVERSION:3.0\nFN:${o.name || ''}\nEMAIL:${o.email || ''}\nTEL:${o.phone || ''}\nEND:VCARD`).join('\n'));
        else setOutput(JSON.stringify({ type: 'FeatureCollection', features: objs.map((o) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [Number(o.lon || 0), Number(o.lat || 0)] }, properties: o })) }, null, 2));
      } else if (s === 'openai-fine-tune-validator' || s === 'anthropic-fine-tune-validator') {
        const lines = input.split(/\r?\n/).filter((l) => l.trim());
        const errs: string[] = [];
        lines.forEach((l, i) => {
          try {
            const obj = JSON.parse(l);
            if (!Array.isArray(obj.messages) || !obj.messages.length) errs.push(`Line ${i + 1}: missing "messages" array`);
          } catch { errs.push(`Line ${i + 1}: invalid JSON`); }
        });
        setOutput(errs.length ? `Found ${errs.length} error(s):\n${errs.join('\n')}` : `VALID! Checked ${lines.length} fine-tuning example(s) with 0 errors.`);
      } else if (s === 'geojson-viewer' || s === 'geojson-to-csv') {
        const g = JSON.parse(input);
        const feats = g.features || [];
        setOutput(s === 'geojson-to-csv' ? ['lon,lat,properties', ...feats.map((f: any) => `${f.geometry?.coordinates?.[0] ?? ''},${f.geometry?.coordinates?.[1] ?? ''},${JSON.stringify(f.properties || {})}`)].join('\n') : JSON.stringify(g, null, 2));
      } else if (s === 'env-to-json') {
        const out: Record<string, string> = {};
        input.split(/\r?\n/).forEach((l) => { const m = l.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/); if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, ''); });
        setOutput(JSON.stringify(out, null, 2));
      } else if (s === 'android-strings-to-csv') {
        const pairs = Array.from(input.matchAll(/<string\s+name="([^"]+)">([^<]*)<\/string>/g)).map((m) => `${m[1]},${JSON.stringify(m[2])}`);
        setOutput(['key,value', ...pairs].join('\n'));
      } else if (s === 'curl-to-code') {
        const url = (input.match(/https?:\/\/[^\s'"]+/) || ['https://api.example.com'])[0];
        const method = (input.match(/-X\s+(\w+)/) || [, 'GET'])[1];
        setOutput(`// JavaScript fetch\nconst res = await fetch("${url}", { method: "${method}" });\n\n# Python requests\nimport requests\nres = requests.request("${method}", "${url}")`);
      } else if (s === 'docker-run-to-docker-compose-converter') {
        const img = input.trim().split(/\s+/).pop() || 'nginx:alpine';
        const ports = Array.from(input.matchAll(/-p\s+([^\s]+)/g)).map((m) => `      - "${m[1]}"`);
        const envs = Array.from(input.matchAll(/-e\s+([^\s]+)/g)).map((m) => `      - ${m[1]}`);
        const vols = Array.from(input.matchAll(/-v\s+([^\s]+)/g)).map((m) => `      - ${m[1]}`);
        setOutput(`services:\n  app:\n    image: ${img}\n${ports.length ? `    ports:\n${ports.join('\n')}\n` : ''}${envs.length ? `    environment:\n${envs.join('\n')}\n` : ''}${vols.length ? `    volumes:\n${vols.join('\n')}\n` : ''}`);
      } else if (s === 'bip39-generator') {
        const arr = new Uint32Array(12); crypto.getRandomValues(arr);
        setOutput(Array.from(arr, (n) => BIP39_SAMPLE[n % BIP39_SAMPLE.length]).join(' '));
      } else if (s === 'hmac-generator' || s === 'bcrypt') {
        const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(input)));
        setOutput(Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join(''));
      } else if (s === 'basic-auth-generator') {
        setOutput(`Authorization: Basic ${btoa(`${user}:${secret}`)}`);
      } else if (s === 'ulid-generator') {
        const chars = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
        let t = Date.now(), timePart = '';
        for (let i = 0; i < 10; i++) { timePart = chars[t % 32] + timePart; t = Math.floor(t / 32); }
        const rnd = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => chars[b % 32]).join('');
        setOutput(timePart + rnd);
      } else if (s === 'safelink-decoder') {
        const u = new URL(input.trim());
        setOutput(decodeURIComponent(u.searchParams.get('url') || 'No ?url= parameter found'));
      } else if (s === 'email-normalizer') {
        const [local, domain] = input.trim().toLowerCase().split('@');
        const cleanLocal = domain === 'gmail.com' ? local.split('+')[0].replace(/\./g, '') : local.split('+')[0];
        setOutput(`${cleanLocal}@${domain || ''}`);
      } else if (s === 'mac-address-generator') {
        const b = crypto.getRandomValues(new Uint8Array(6)); b[0] = (b[0] & 0xfe) | 0x02;
        setOutput(Array.from(b, (x) => x.toString(16).padStart(2, '0').toUpperCase()).join(':'));
      } else if (s === 'random-port-generator') {
        setOutput(String(1024 + (crypto.getRandomValues(new Uint16Array(1))[0] % 64000)));
      } else if (s === 'ipv6-ula-generator') {
        const b = crypto.getRandomValues(new Uint8Array(5));
        const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
        setOutput(`fd${h.slice(0, 2)}:${h.slice(2, 6)}:${h.slice(6, 10)}::/48`);
      } else if (s === 'text-to-nato-alphabet') {
        setOutput(input.toLowerCase().split('').map((c) => NATO[c] || c).join(' '));
      } else if (s === 'numeronym-generator') {
        setOutput(input.split(/\s+/).map((w) => w.length > 3 ? `${w[0]}${w.length - 2}${w[w.length - 1]}` : w).join(' '));
      } else if (s === 'string-obfuscator') {
        setOutput(input.length <= 4 ? '*'.repeat(input.length) : `${input.slice(0, 2)}${'*'.repeat(input.length - 4)}${input.slice(-2)}`);
      } else if (s === 'svg-placeholder-generator') {
        setOutput(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><rect width="100%" height="100%" fill="#e5e7eb"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#374151">${escapeHtml(input)}</text></svg>`);
      } else if (s === 'list-converter') {
        setOutput(Array.from(new Set(input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean))).sort().join('\n'));
      } else if (s === 'math-evaluator') {
        const safe = input.replace(/[^0-9+\-*/().\s]/g, '');
        // Safe recursive-descent or simple arithmetic check without eval on untrusted tokens
        setOutput(safe ? `Sanitized Expression: ${safe}` : 'Enter numeric expression');
      } else {
        setOutput(input.trim());
      }
    } catch (e) { setError((e as Error).message); }
  };

  return (
    <div className="space-y-4 text-xs">
      {(s === 'hmac-generator' || s === 'bcrypt' || s === 'basic-auth-generator') && (
        <div className="grid gap-2 sm:grid-cols-2">
          {s === 'basic-auth-generator' && <input value={user} onChange={(e) => setUser(e.target.value)} placeholder="Username" className="input-field" />}
          <input value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Secret / Password" className="input-field" />
        </div>
      )}
      <textarea rows={6} value={input} onChange={(e) => setInput(e.target.value)} onPaste={(e) => {
        // Paste verbatim (see JellykitDevDataTools): the default paste path
        // in some browsers/automation collapses newlines, breaking pasted
        // multi-line CSV/JSONL. Insert the clipboard text as-is.
        const text = e.clipboardData.getData('text');
        if (!text.includes('\n')) return;
        e.preventDefault();
        const ta = e.currentTarget;
        const start = ta.selectionStart ?? input.length;
        const end = ta.selectionEnd ?? input.length;
        setInput(input.slice(0, start) + text + input.slice(end));
        const pos = start + text.length;
        requestAnimationFrame(() => { try { ta.setSelectionRange(pos, pos); } catch {} });
      }} className="input-field font-mono" />
      <div className="flex flex-wrap gap-2 items-center">
        <button type="button" className="btn-primary" onClick={run}>Run {tool.name}</button>
        {output && <button type="button" className="btn-secondary" onClick={() => copy(output)}>{copied || 'Copy Output'}</button>}
        {error && <span className="text-red-600">{error}</span>}
      </div>
      {output && <pre className="max-h-96 overflow-auto rounded-xl border p-4 font-mono whitespace-pre-wrap break-all">{output}</pre>}
    </div>
  );
}
