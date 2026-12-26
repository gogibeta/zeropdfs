import React, { useEffect, useRef, useState } from 'react';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import { downloadBlob, downloadBlobWithRevocation, escapeHtml, formatBytes } from '../lib/sanitize';
import {
  parseCsv, rowsToCsv, cronExplain, cronNextRuns, evaluateMath,
  parseToml, toToml, yamlTreeLines, parsePhone, rotTransform, ulidDecode,
  listConvert, etaCalc, bip39Generate, bip39Validate, loadFigletFont, renderFiglet,
  parseCurl, curlToCode,
} from '../lib/devEngine2';
import { parseYamlSubset } from '../lib/yamlMini';

const NATO: Record<string, string> = { a:'Alfa',b:'Bravo',c:'Charlie',d:'Delta',e:'Echo',f:'Foxtrot',g:'Golf',h:'Hotel',i:'India',j:'Juliett',k:'Kilo',l:'Lima',m:'Mike',n:'November',o:'Oscar',p:'Papa',q:'Quebec',r:'Romeo',s:'Sierra',t:'Tango',u:'Uniform',v:'Victor',w:'Whiskey',x:'X-ray',y:'Yankee',z:'Zulu' };
const EMOJIS = ['😀','😂','😍','🤔','😎','🥳','😴','🤯','😭','😡','🚀','🔥','✅','❌','⚡','⭐','💡','🎯','🔒','🔑','📄','📊','📈','📉','🖼️','🎨','🎵','🎬','📷','📱','💻','⌨️','🖱️','🌍','🌙','☀️','🌧️','❄️','🌈','⚽','🏀','🎮','🎲','🎉','🎁','❤️','💔','👍','👎','🙏','👋','🧠','💪','🦄','🐶','🐱','🦊','🦁','🐸','🍎','🍕','☕','🍺','🏠','🚗','✈️','🚢','🏥','🎓','💰','📦','🔧','🛠️','⚙️','🧪','🔬','📚','✏️','🖊️','📌','🔔','⏰','📅','🗓️','🔍','💾','📡','🛰️','🤖','👾','🎭','🎪','🏆','🥇','⚠️','🚫','♻️','☮️','✝️','🕉️','☪️','🔮','💎','👑','🎩','👓','🧢','👕','👟','👜','💍','🌹','🌻','🌵','🍀','🌊','⛰️','🏝️','🌋','🗻'];
// Search keywords per emoji (was: search filtered on the emoji character
// itself, so typing "heart" returned 0 results even though ❤️ was shown).
const EMOJI_NAMES: Record<string, string> = {
  '😀': 'grinning face smile happy', '😂': 'tears joy laugh funny', '😍': 'heart eyes love',
  '🤔': 'thinking think hmm', '😎': 'cool sunglasses', '🥳': 'party celebrate',
  '😴': 'sleep tired', '🤯': 'mind blown wow', '😭': 'cry sob sad tears', '😡': 'angry mad rage',
  '🚀': 'rocket launch', '🔥': 'fire hot flame', '✅': 'check yes done correct',
  '❌': 'cross no wrong', '⚡': 'lightning bolt fast zap', '⭐': 'star favorite',
  '💡': 'light bulb idea', '🎯': 'target goal dart', '🔒': 'lock locked secure',
  '🔑': 'key password', '📄': 'document page file', '📊': 'chart bar graph stats',
  '📈': 'chart up rising growth', '📉': 'chart down falling', '🖼️': 'frame picture image',
  '🎨': 'art palette paint', '🎵': 'music note song', '🎬': 'movie film clapper',
  '📷': 'camera photo', '📱': 'phone mobile', '💻': 'laptop computer',
  '⌨️': 'keyboard type', '🖱️': 'mouse computer click', '🌍': 'globe world earth',
  '🌙': 'moon night crescent', '☀️': 'sun sunny day', '🌧️': 'rain cloud weather',
  '❄️': 'snow snowflake winter cold', '🌈': 'rainbow', '⚽': 'soccer football ball',
  '🏀': 'basketball ball', '🎮': 'game controller gaming', '🎲': 'dice game random',
  '🎉': 'party confetti celebrate', '🎁': 'gift present', '❤️': 'red heart love',
  '💔': 'broken heart sad', '👍': 'thumbs up like good', '👎': 'thumbs down dislike bad',
  '🙏': 'pray thanks please', '👋': 'wave hello hi hand', '🧠': 'brain mind smart',
  '💪': 'muscle strong arm', '🦄': 'unicorn magic', '🐶': 'dog puppy', '🐱': 'cat kitten',
  '🦊': 'fox', '🦁': 'lion', '🐸': 'frog', '🍎': 'apple fruit red', '🍕': 'pizza food',
  '☕': 'coffee tea cup', '🍺': 'beer drink', '🏠': 'house home', '🚗': 'car drive',
  '✈️': 'airplane plane flight travel', '🚢': 'ship boat', '🏥': 'hospital health',
  '🎓': 'graduation cap school', '💰': 'money bag cash dollar', '📦': 'package box delivery',
  '🔧': 'wrench tool fix', '🛠️': 'hammer wrench tools', '⚙️': 'gear settings',
  '🧪': 'test tube science', '🔬': 'microscope science', '📚': 'books study read',
  '✏️': 'pencil write edit', '🖊️': 'pen write', '📌': 'pin pushpin location',
  '🔔': 'bell notification', '⏰': 'alarm clock time', '📅': 'calendar date',
  '🗓️': 'calendar schedule', '🔍': 'search magnifying glass find', '💾': 'floppy disk save',
  '📡': 'satellite signal', '🛰️': 'satellite space', '🤖': 'robot ai',
  '👾': 'alien monster game', '🎭': 'theater drama mask', '🎪': 'circus tent',
  '🏆': 'trophy win champion', '🥇': 'gold medal first', '⚠️': 'warning caution alert',
  '🚫': 'prohibited no forbidden', '♻️': 'recycle', '☮️': 'peace', '✝️': 'cross christian',
  '🕉️': 'om hindu', '☪️': 'crescent islam star', '🔮': 'crystal ball magic fortune',
  '💎': 'diamond gem', '👑': 'crown king queen royal', '🎩': 'hat magic top',
  '👓': 'glasses specs', '🧢': 'cap hat', '👕': 'shirt tshirt clothes',
  '👟': 'shoe sneaker run', '👜': 'handbag purse', '💍': 'ring wedding',
  '🌹': 'rose flower', '🌻': 'sunflower flower', '🌵': 'cactus plant desert',
  '🍀': 'clover luck four leaf', '🌊': 'wave water ocean', '⛰️': 'mountain',
  '🏝️': 'island beach', '🌋': 'volcano', '🗻': 'mountain fuji snow',
};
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

// Keep exact ID columns out of Float64 without changing ordinary CSV inference.
const parquetPlainInteger = /^(?:0|-?[1-9]\d*)$/;
const parquetDecimal = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;
const parquetPaddedInteger = /^[+-]?0\d+$/;
const parquetSafeLimit = 9007199254740991n;
type ParquetCsvColumn =
  | { kind: 'int64' | 'uint64'; values: (bigint | null)[] }
  | { kind: 'number'; values: (number | null)[] }
  | { kind: 'text'; values: (string | null)[]; reason?: string };

function parquetDigitsExceedSafeInteger(digits: string): boolean {
  return digits.length > 16 || (digits.length === 16 && digits > '9007199254740991');
}

function parquetCsvColumn(values: readonly string[]): ParquetCsvColumn {
  const text = (reason?: string): ParquetCsvColumn => ({
    kind: 'text', values: values.map(v => v === '' ? null : v), reason,
  });
  let plain = true;
  let numeric = true;
  let wideInteger = false;
  let wideDecimal = false;
  for (const v of values) {
    if (v === '') continue;
    if (parquetPaddedInteger.test(v)) return text('leading zeros');
    const isPlain = parquetPlainInteger.test(v);
    const isNumeric = isPlain || parquetDecimal.test(v);
    plain &&= isPlain;
    numeric &&= isNumeric;
    const unsigned = v.startsWith('-') ? v.slice(1) : v;
    if (isPlain) {
      wideInteger ||= parquetDigitsExceedSafeInteger(unsigned);
    } else if (isNumeric && unsigned.includes('.')) {
      const point = unsigned.indexOf('.');
      const integralDigits = unsigned.slice(0, point).replace(/^0+/, '');
      wideDecimal ||= parquetDigitsExceedSafeInteger(integralDigits)
        || (integralDigits === '9007199254740991' && /[1-9]/.test(unsigned.slice(point + 1)));
    }
  }
  if (wideDecimal) return text('decimal magnitude would lose precision');
  if (wideInteger) {
    if (!plain) return text('large integers mixed with other values');
    // A 64-bit decimal needs at most 20 digits; never parse bigger tokens as BigInt.
    if (values.some(v => v.length > (v.startsWith('-') ? 21 : 20))) return text('outside the 64-bit integer range');
    const integers = values.map(v => v === '' ? null : BigInt(v));
    if (integers.every(v => v === null || (v >= -9223372036854775808n && v <= 9223372036854775807n))) {
      return { kind: 'int64', values: integers };
    }
    if (integers.every(v => v === null || (v >= 0n && v <= 18446744073709551615n))) {
      return { kind: 'uint64', values: integers };
    }
    return text('outside a single signed or unsigned 64-bit range');
  }
  if (numeric) return { kind: 'number', values: values.map(v => v === '' ? null : Number(v)) };
  return text();
}

function parquetJsonPreview(rows: readonly Record<string, unknown>[]) {
  let wideNumbersAsText = false;
  const json = JSON.stringify(rows, (_, v: unknown) => {
    if (typeof v !== 'bigint') return v;
    if (v >= -parquetSafeLimit && v <= parquetSafeLimit) return Number(v);
    wideNumbersAsText = true;
    return v.toString();
  }, 2);
  return { json, wideNumbersAsText };
}

const DUCKDB_JSON_PREVIEW_LIMIT = 200;
const JSON_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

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
    : s === 'safelink-decoder' ? 'https://nam01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fzeropdf.cv%2F&data=01'
    : s === 'csv-to-vcf' || s === 'csv-to-jsonl' || s === 'csv-to-geojson' ? 'name,email,phone,lat,lon\nAlice,alice@example.com,+15550101,40.7128,-74.0060'
    : s === 'android-strings-to-csv' ? '<resources><string name="app_name">ZeroPDF</string><string name="welcome">Hello</string></resources>'
    : s === 'math-evaluator' ? '(25 * 4) + sqrt(144) / 2'
    : s === 'cron-expression-parser' ? '*/15 * * * *'
    : 'ZeroPDF local developer tool'
  );
  const [secret, setSecret] = useState('my-secret-key');
  const [user, setUser] = useState('admin');
  const [output, setOutput] = useState('');
  const isYamlRoute = s === 'toml-to-yaml' || s === 'yaml-to-toml' || s === 'yaml-viewer';
  const yamlOutputRef = useRef('');
  const yamlResultIdRef = useRef(0);
  const yamlRunTokenRef = useRef(0);
  const yamlMountedRef = useRef(true);
  const [yamlResultId, setYamlResultId] = useState(0);
  const yamlRevokeDownloadRef = useRef<(() => void) | null>(null);
  const retireYamlOutput = () => {
    yamlRunTokenRef.current += 1;
    const rev = yamlRevokeDownloadRef.current;
    yamlRevokeDownloadRef.current = null;
    rev?.();
    yamlResultIdRef.current += 1;
    yamlOutputRef.current = '';
    setYamlResultId(0);
    setCopied('');
    setOutput('');
  };
  const commitYamlOutput = (nextOut: string) => {
    const nextId = ++yamlResultIdRef.current;
    yamlOutputRef.current = nextOut;
    setYamlResultId(nextId);
    setOutput(nextOut);
  };
  useEffect(() => {
    yamlMountedRef.current = true;
    return () => {
      yamlMountedRef.current = false;
      yamlRunTokenRef.current += 1;
      yamlResultIdRef.current += 1;
      yamlOutputRef.current = '';
      const rev = yamlRevokeDownloadRef.current;
      yamlRevokeDownloadRef.current = null;
      rev?.();
    };
  }, []);
  const [files, setFiles] = useState<File[]>([]);
  const [sqlQuery, setSqlQuery] = useState('SELECT name FROM sqlite_master WHERE type="table";');
  const [duckRowCount, setDuckRowCount] = useState<number | null>(null);
  const [keyInfo, setKeyInfo] = useState('Press any key...');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [etaDist, setEtaDist] = useState('120');
  const [etaSpeed, setEtaSpeed] = useState('60');
  const [etaStart, setEtaStart] = useState('');
  const [listMode, setListMode] = useState<'lines-to-csv' | 'lines-to-json' | 'lines-to-bullets' | 'csv-to-lines' | 'json-to-lines' | 'sort-unique' | 'numbered'>('lines-to-csv');
  const [rotMode, setRotMode] = useState<'rot13' | 'rot47' | 'reverse' | 'atbash'>('rot13');
  const [svgW, setSvgW] = useState('600');
  const [svgH, setSvgH] = useState('400');
  const [svgText, setSvgText] = useState('Placeholder');
  const [svgBg, setSvgBg] = useState('#e5e7eb');
  const [geoSvg, setGeoSvg] = useState('');
  const [bipWords, setBipWords] = useState(12);
  const [emojiSearch, setEmojiSearch] = useState('');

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

  // Emoji Picker — search by NAME/keyword ("heart" finds ❤️ 💔) or paste an
  // emoji character to filter to it.
  if (s === 'emoji-picker') {
    const q = emojiSearch.trim().toLowerCase();
    const shown = EMOJIS.filter((em) => !q || em.includes(emojiSearch) || (EMOJI_NAMES[em] || '').includes(q));
    return (
      <div className="space-y-3 text-xs">
        <input value={emojiSearch} onChange={(e) => setEmojiSearch(e.currentTarget.value)} placeholder="Search emoji by name — try heart, rocket, fire… (or paste one to filter)" className="input-field max-w-md" />
        <div className="text-neutral-500">{shown.length} emoji — click any to copy.</div>
        <div className="flex flex-wrap gap-2">
          {shown.map((em) => (
            <button key={em} type="button" title={EMOJI_NAMES[em] || em} onClick={() => copy(em)} className="h-12 w-12 rounded-xl border-2 border-neutral-200 dark:border-neutral-700 text-2xl hover:scale-110 transition">{em}</button>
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
      if (s === 'duckdb-sql-playground') {
        setOutput('');
        setDuckRowCount(null);
      }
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
        } else if (s === 'duckdb-sql-playground') {
          // Real DuckDB in the browser (WASM, lazy-loaded from jsDelivr).
          // Was: query ignored, CSV preview only.
          if (!files[0]) throw new Error('Drop a .csv, .json or .parquet file first, then run a SQL query against it.');
          const duckdb = await import('https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.28.0/+esm');
          const bundle = await duckdb.selectBundle(duckdb.getJsDelivrBundles());
          const workerSrc = await (await fetch(bundle.mainWorker)).text();
          const worker = new Worker(URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' })));
          const db = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(), worker);
          await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
          const conn = await db.connect();
          try {
            const fname = files[0].name;
            if (/\.csv$/i.test(fname)) {
              await db.registerFileText('data.csv', await files[0].text());
              await conn.query(`CREATE OR REPLACE TABLE t AS SELECT * FROM read_csv_auto('data.csv')`);
            } else if (/\.json$/i.test(fname)) {
              await db.registerFileText('data.json', await files[0].text());
              await conn.query(`CREATE OR REPLACE TABLE t AS SELECT * FROM read_json_auto('data.json')`);
            } else if (/\.parquet$/i.test(fname)) {
              await db.registerFileBuffer('data.parquet', new Uint8Array(await files[0].arrayBuffer()));
              await conn.query(`CREATE OR REPLACE TABLE t AS SELECT * FROM read_parquet('data.parquet')`);
            } else throw new Error('Drop a .csv, .json or .parquet file.');
            const res = await conn.query(sqlQuery);
            const rows = res.slice(0, DUCKDB_JSON_PREVIEW_LIMIT).toArray()
              .map((r: Record<string, unknown>) => Object.fromEntries(Object.entries(r)));
            const json = JSON.stringify(rows, (_key, value: unknown) => {
              if (typeof value !== 'bigint') return value;
              // A bare JSON number outside the safe range rounds in standard JS parsers.
              return value < -JSON_SAFE_BIGINT || value > JSON_SAFE_BIGINT ? value.toString() : Number(value);
            }, 2);
            setOutput(json);
            setDuckRowCount(res.numRows);
          } finally {
            try { await conn.close(); } catch {}
            try { await db.terminate(); } catch {}
            worker.terminate();
          }
        } else {
          // Real Apache Parquet read/write (parquet-wasm + Apache Arrow,
          // lazy-loaded from jsDelivr). Was: magic-bytes check + text preview.
          const pq = await import('https://cdn.jsdelivr.net/npm/parquet-wasm@0.9.0/esm/parquet_wasm.js');
          await pq.default();
          const arrow = await import('https://cdn.jsdelivr.net/npm/apache-arrow@18.1.0/+esm');
          if (s === 'csv-to-parquet') {
            const csvText = files[0] ? await files[0].text() : input;
            if (!csvText.trim()) throw new Error('Drop a .csv file or paste CSV in the text field first.');
            const rows = parseCsv(csvText);
            if (rows.length < 2) throw new Error('Need a header row plus at least one data row.');
            const headers = rows[0].map((h, i) => (h.trim() || `col_${i + 1}`).replace(/[^A-Za-z0-9_]/g, '_'));
            const data = rows.slice(1);
            const cols: Record<string, ReturnType<typeof arrow.vectorFromArray>> = Object.create(null);
            const exactIntegers: string[] = [];
            const exactText: string[] = [];
            headers.forEach((h, i) => {
              const col = parquetCsvColumn(data.map(r => r[i] ?? ''));
              if (col.kind === 'int64' || col.kind === 'uint64') {
                const signed = col.kind === 'int64';
                cols[h] = arrow.vectorFromArray(col.values, signed ? new arrow.Int64() : new arrow.Uint64());
                exactIntegers.push(`${h} (${signed ? 'signed' : 'unsigned'})`);
              } else if (col.kind === 'text' && col.reason) {
                cols[h] = arrow.vectorFromArray(col.values, new arrow.Utf8());
                exactText.push(`${h} (${col.reason})`);
              } else {
                cols[h] = arrow.vectorFromArray(col.values);
              }
            });
            const arrowTable = new arrow.Table(cols);
            const wasmTable = pq.Table.fromIPCStream(arrow.tableToIPC(arrowTable, 'stream'));
            const bytes = pq.writeParquet(wasmTable);
            downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/octet-stream' }), `${(files[0]?.name || 'data').replace(/\.[^.]+$/, '')}.parquet`);
            const notes = [
              exactIntegers.length ? `Exact 64-bit integer columns: ${exactIntegers.join(', ')}.` : '',
              exactText.length ? `Kept as text to preserve exact values: ${exactText.join(', ')}.` : '',
            ].filter(Boolean).join('\n');
            setOutput(`Wrote ${bytes.length} bytes of Apache Parquet (${data.length} rows × ${headers.length} columns: ${headers.join(', ')}). Downloaded as .parquet — open it with the Parquet Viewer or any Parquet reader.${notes ? `\n\n${notes}` : ''}`);
          } else {
            if (!files[0]) throw new Error('Drop a .parquet file first.');
            const bytes = new Uint8Array(await files[0].arrayBuffer());
            const table = pq.readParquet(bytes);
            const arrowTable = arrow.tableFromIPC(table.intoIPCStream());
            const toRow = (r: { toJSON?: () => Record<string, unknown> }) => (typeof r.toJSON === 'function' ? r.toJSON() : { ...r });
            const fields = arrowTable.schema.fields.map((f: { name: string }) => f.name);
            if (s === 'parquet-to-csv') {
              const rows = arrowTable.toArray().map(toRow);
              const csv = rowsToCsv([fields, ...rows.map((r) => fields.map((f) => String(r[f] ?? '')))]);
              downloadBlob(new Blob([csv], { type: 'text/csv' }), `${files[0].name.replace(/\.[^.]+$/, '')}.csv`);
              setOutput(`Converted ${files[0].name} (${rows.length} rows × ${fields.length} columns) to CSV and downloaded it.\n\nPreview:\n${csv.split('\n').slice(0, 11).join('\n')}`);
            } else {
              const preview = parquetJsonPreview(arrowTable.slice(0, 10).toArray().map(toRow));
              const note = preview.wideNumbersAsText ? '\nLarge integers outside JavaScript’s safe range are displayed as exact decimal strings.' : '';
              setOutput(`Parquet file: ${files[0].name} (${formatBytes(bytes.byteLength)})\nColumns: ${fields.join(', ')}\nRows: ${arrowTable.numRows}${note}\n\nPreview:\n${preview.json}`);
            }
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
        {s === 'duckdb-sql-playground' && duckRowCount !== null && (
          <p className="text-sm">
            {duckRowCount === 0 ? 'Query returned 0 rows. ' : ''}
            {duckRowCount > DUCKDB_JSON_PREVIEW_LIMIT && `Showing the first ${DUCKDB_JSON_PREVIEW_LIMIT} of ${duckRowCount} rows. Copy copies this preview only. `}
            64-bit integers outside ±9,007,199,254,740,991 are shown and copied as exact decimal strings.
          </p>
        )}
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

  // ETA calculator — real numeric fields (was: no fields at all).
  if (s === 'eta-calculator') {
    return (
      <div className="space-y-3 text-xs">
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="space-y-1"><span className="font-semibold">Distance (km)</span><input type="number" min={0} value={etaDist} onChange={(e) => setEtaDist(e.currentTarget.value)} className="input-field" /></label>
          <label className="space-y-1"><span className="font-semibold">Speed (km/h)</span><input type="number" min={0} value={etaSpeed} onChange={(e) => setEtaSpeed(e.currentTarget.value)} className="input-field" /></label>
          <label className="space-y-1"><span className="font-semibold">Depart at (optional)</span><input type="datetime-local" value={etaStart} onChange={(e) => setEtaStart(e.currentTarget.value)} className="input-field" /></label>
        </div>
        <button type="button" className="btn-primary" onClick={() => {
          try { setOutput(etaCalc(Number(etaDist), Number(etaSpeed), etaStart)); setError(''); }
          catch (e) { setError((e as Error).message); }
        }}>Calculate ETA</button>
        {error && <span className="text-red-600">{error}</span>}
        {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap">{output}</pre>}
      </div>
    );
  }

  // SVG placeholder generator — width/height/text/bg fields + live preview
  // (was: fixed 600×300, height ignored, no fields or preview).
  if (s === 'svg-placeholder-generator') {
    const code = `<svg xmlns="http://www.w3.org/2000/svg" width="${Number(svgW) || 600}" height="${Number(svgH) || 400}"><rect width="100%" height="100%" fill="${svgBg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#374151">${escapeHtml(svgText || 'Placeholder')}</text></svg>`;
    return (
      <div className="space-y-3 text-xs">
        <div className="grid gap-2 sm:grid-cols-4">
          <label className="space-y-1"><span className="font-semibold">Width (px)</span><input type="number" value={svgW} onChange={(e) => setSvgW(e.currentTarget.value)} className="input-field" /></label>
          <label className="space-y-1"><span className="font-semibold">Height (px)</span><input type="number" value={svgH} onChange={(e) => setSvgH(e.currentTarget.value)} className="input-field" /></label>
          <label className="space-y-1"><span className="font-semibold">Text</span><input value={svgText} onChange={(e) => setSvgText(e.currentTarget.value)} className="input-field" /></label>
          <label className="space-y-1"><span className="font-semibold">Background</span><input type="color" value={svgBg} onChange={(e) => setSvgBg(e.currentTarget.value)} className="h-9 w-full rounded border" /></label>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={() => downloadBlob(new Blob([code], { type: 'image/svg+xml' }), `placeholder-${svgW}x${svgH}.svg`)}>Download SVG</button>
          <button type="button" className="btn-secondary" onClick={() => copy(code)}>{copied || 'Copy SVG'}</button>
        </div>
        <div className="rounded-xl border p-4 bg-neutral-50 dark:bg-neutral-950 flex justify-center">
          <img src={`data:image/svg+xml;utf8,${encodeURIComponent(code)}`} alt="SVG placeholder preview" className="max-w-full" style={{ maxHeight: 320 }} />
        </div>
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap break-all">{code}</pre>
      </div>
    );
  }

  // Unified runner for all remaining §2 & §4 tools
  const run = async () => {
    setError('');
    if (isYamlRoute) retireYamlOutput();
    const yamlRunToken = isYamlRoute ? ++yamlRunTokenRef.current : 0;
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
      } else if (s === 'geojson-to-csv') {
        // CSV only — the viewer has its own SVG-map branch further down.
        // (Was combined with geojson-viewer here, which shadowed that branch
        // and made the viewer echo pretty-printed JSON.)
        const g = JSON.parse(input);
        const feats = g.features || [];
        setOutput(['lon,lat,properties', ...feats.map((f: any) => `${f.geometry?.coordinates?.[0] ?? ''},${f.geometry?.coordinates?.[1] ?? ''},${JSON.stringify(f.properties || {})}`)].join('\n'));
      } else if (s === 'env-to-json') {
        const out: Record<string, string> = {};
        input.split(/\r?\n/).forEach((l) => { const m = l.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/); if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, ''); });
        setOutput(JSON.stringify(out, null, 2));
      } else if (s === 'android-strings-to-csv') {
        const pairs = Array.from(input.matchAll(/<string\s+name="([^"]+)">([^<]*)<\/string>/g)).map((m) => `${m[1]},${JSON.stringify(m[2])}`);
        setOutput(['key,value', ...pairs].join('\n'));
      } else if (s === 'bip39-generator') {
        const words = input.trim().split(/\s+/).filter(Boolean);
        if (words.length >= 12) setOutput(await bip39Validate(input));
        else {
          const mnemonic = await bip39Generate(bipWords === 24 ? 256 : 128);
          setOutput(`${mnemonic}\n\n${bipWords}-word mnemonic (${bipWords === 24 ? 256 : 128}-bit entropy). Store it safely — anyone with these words controls the wallet. Validate a phrase by pasting it here and running again.`);
        }
      } else if (s === 'bcrypt') {
        // Real bcrypt $2b$ (was: SHA-256 hex labelled bcrypt).
        // If the input looks like a bcrypt hash ($2b$…), compare secret against it;
        // otherwise hash the input with the secret as the password… no — the
        // password field IS the secret input, the text field is the password.
        const password = input.trim();
        const candidate = secret.trim();
        if (!password) throw new Error('Enter the password to hash in the text field.');
        const { bcrypt: wasmBcrypt, bcryptVerify } = await import('hash-wasm');
        if (candidate.startsWith('$2')) {
          const ok = await bcryptVerify({ password, hash: candidate });
          setOutput(ok ? `MATCH — "${password}" matches the given bcrypt hash.` : `NO MATCH — "${password}" does NOT match the given bcrypt hash.`);
        } else {
          const salt = crypto.getRandomValues(new Uint8Array(16));
          const hash = await wasmBcrypt({ password, salt, costFactor: 10, outputType: 'encoded' });
          setOutput(`${hash}\n\nBcrypt $2a$, cost 10 (WASM-accelerated). To verify later, paste this hash into the "Secret / Password" field above and run again with the same password.`);
        }
      } else if (s === 'hmac-generator') {
        const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(input)));
        setOutput(Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join(''));
      } else if (s === 'basic-auth-generator') {
        setOutput(`Authorization: Basic ${btoa(`${user}:${secret}`)}`);
      } else if (s === 'ulid-generator') {
        const trimmed = input.trim();
        if (trimmed) {
          setOutput(ulidDecode(trimmed));
        } else {
          const chars = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
          let t = Date.now(), timePart = '';
          for (let i = 0; i < 10; i++) { timePart = chars[t % 32] + timePart; t = Math.floor(t / 32); }
          const rnd = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => chars[b % 32]).join('');
          setOutput(timePart + rnd + '\n\nPaste a ULID here and run again to decode its timestamp.');
        }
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
        setOutput(rotMode === 'rot13' || rotMode === 'rot47' || rotMode === 'reverse' || rotMode === 'atbash' ? rotTransform(input, rotMode) : (input.length <= 4 ? '*'.repeat(input.length) : `${input.slice(0, 2)}${'*'.repeat(input.length - 4)}${input.slice(-2)}`));
      } else if (s === 'svg-placeholder-generator') {
        setOutput(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><rect width="100%" height="100%" fill="#e5e7eb"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#374151">${escapeHtml(input)}</text></svg>`);
      } else if (s === 'list-converter') {
        setOutput(listConvert(input, listMode));
      } else if (s === 'math-evaluator') {
        const value = evaluateMath(input);
        setOutput(`${input.trim()} = ${value}`);
      } else if (s === 'cron-expression-parser') {
        const next = cronNextRuns(input, 5);
        setOutput(`${cronExplain(input)}\n\nNext 5 runs (local time):\n${next.map((d) => d.toLocaleString()).join('\n')}`);
      } else if (s === 'toml-to-yaml') {
        const { toYaml } = await import('../lib/yamlMini');
        if (!yamlMountedRef.current || yamlRunTokenRef.current !== yamlRunToken) return;
        commitYamlOutput(toYaml(parseToml(input)));
      } else if (s === 'yaml-to-toml') {
        commitYamlOutput(toToml(parseYamlSubset(input)));
      } else if (s === 'yaml-viewer') {
        commitYamlOutput(yamlTreeLines(parseYamlSubset(input)).join('\n'));
      } else if (s === 'ascii-text-drawer') {
        const font = await loadFigletFont();
        setOutput(renderFiglet(input.slice(0, 40), font));
      } else if (s === 'phone-parser-and-formatter') {
        setOutput(parsePhone(input));
      } else if (s === 'curl-to-code') {
        setOutput(curlToCode(input));
      } else if (s === 'docker-run-to-docker-compose-converter') {
        const name = (input.match(/--name\s+(\S+)/) || [null, 'app'])[1];
        const img = input.trim().split(/\s+/).pop() || 'nginx:alpine';
        const ports = Array.from(input.matchAll(/-p\s+([^\s]+)/g)).map((m) => `      - "${m[1]}"`);
        const envs = Array.from(input.matchAll(/-e\s+([^\s]+)/g)).map((m) => `      - ${m[1]}`);
        const vols = Array.from(input.matchAll(/-v\s+([^\s]+)/g)).map((m) => `      - ${m[1]}`);
        const nets = Array.from(input.matchAll(/--network\s+(\S+)/g)).map((m) => `      - ${m[1]}`);
        setOutput(`services:\n  ${name}:\n    image: ${img}\n${ports.length ? `    ports:\n${ports.join('\n')}\n` : ''}${envs.length ? `    environment:\n${envs.join('\n')}\n` : ''}${vols.length ? `    volumes:\n${vols.join('\n')}\n` : ''}${nets.length ? `    networks:\n${nets.join('\n')}\n` : ''}`);
      } else if (s === 'geojson-viewer') {
        const g = JSON.parse(input);
        const feats = g.features || [];
        if (!feats.length) throw new Error('No features found in this GeoJSON.');
        let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
        const walk = (coords: unknown) => {
          if (Array.isArray(coords) && typeof coords[0] === 'number' && typeof coords[1] === 'number') {
            minLon = Math.min(minLon, coords[0]); maxLon = Math.max(maxLon, coords[0]);
            minLat = Math.min(minLat, coords[1]); maxLat = Math.max(maxLat, coords[1]);
          } else if (Array.isArray(coords)) coords.forEach(walk);
        };
        feats.forEach((f: { geometry?: { coordinates?: unknown } }) => walk(f.geometry?.coordinates));
        const W = 640, H = 360, pad = 20;
        const proj = (lon: number, lat: number): [number, number] => {
          const x = pad + ((lon - minLon) / Math.max(1e-9, maxLon - minLon)) * (W - 2 * pad);
          const y = H - pad - ((lat - minLat) / Math.max(1e-9, maxLat - minLat)) * (H - 2 * pad);
          return [x, y];
        };
        const shape = (geom: { type: string; coordinates: unknown }): string => {
          if (geom.type === 'Point') {
            const [x, y] = proj((geom.coordinates as number[])[0], (geom.coordinates as number[])[1]);
            return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#dc2626" />`;
          }
          const rings = (coords: unknown): string => {
            if (Array.isArray(coords) && typeof coords[0] === 'number') {
              const [x, y] = proj(coords[0], coords[1]);
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            }
            return (coords as unknown[]).map(rings).join(' ');
          };
          if (geom.type === 'Polygon') {
            const pts = (geom.coordinates as unknown[][]).map((ring) => (ring as number[][]).map((c) => { const [x, y] = proj(c[0], c[1]); return `${x.toFixed(1)},${y.toFixed(1)}`; }).join(' ')).join(' ');
            return `<polygon points="${pts}" fill="#4f46e533" stroke="#4f46e5" stroke-width="1.5" />`;
          }
          if (geom.type === 'LineString') {
            const pts = (geom.coordinates as number[][]).map((c) => { const [x, y] = proj(c[0], c[1]); return `${x.toFixed(1)},${y.toFixed(1)}`; }).join(' ');
            return `<polyline points="${pts}" fill="none" stroke="#059669" stroke-width="2" />`;
          }
          if (geom.type === 'MultiPoint') return (geom.coordinates as number[][]).map((c) => { const [x, y] = proj(c[0], c[1]); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#dc2626" />`; }).join('');
          return '';
        };
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="width:100%;background:#f8fafc"><rect x="0" y="0" width="${W}" height="${H}" fill="#f8fafc"/>${feats.map((f: { geometry?: { type: string; coordinates: unknown } }) => shape(f.geometry as { type: string; coordinates: unknown })).join('')}</svg>`;
        setGeoSvg(svg);
        const table = feats.map((f: { properties?: Record<string, unknown>; geometry?: { type: string } }, i: number) => `#${i + 1} ${f.geometry?.type || '?'} — ${JSON.stringify(f.properties || {})}`).join('\n');
        setOutput(`${feats.length} feature(s), bounds lon ${minLon.toFixed(4)}–${maxLon.toFixed(4)}, lat ${minLat.toFixed(4)}–${maxLat.toFixed(4)}. Map rendered below.\n\n${table}`);
      } else {
        setOutput(input.trim());
      }
    } catch (e) {
      if (isYamlRoute) {
        if (!yamlMountedRef.current || yamlRunTokenRef.current !== yamlRunToken) return;
        retireYamlOutput();
      } else {
        setOutput('');
      }
      setError((e as Error).message);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {(s === 'hmac-generator' || s === 'bcrypt' || s === 'basic-auth-generator') && (
        <div className="grid gap-2 sm:grid-cols-2">
          {s === 'basic-auth-generator' && <input value={user} onChange={(e) => setUser(e.target.value)} placeholder="Username" className="input-field" />}
          <input value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Secret / Password" className="input-field" />
        </div>
      )}
      {s === 'list-converter' && (
        <select value={listMode} onChange={(e) => setListMode(e.currentTarget.value as typeof listMode)} className="input-field max-w-xs">
          <option value="lines-to-csv">Lines → comma-separated</option>
          <option value="lines-to-json">Lines → JSON array</option>
          <option value="lines-to-bullets">Lines → bullet list</option>
          <option value="csv-to-lines">CSV → lines</option>
          <option value="json-to-lines">JSON array → lines</option>
          <option value="sort-unique">Sort + de-duplicate</option>
          <option value="numbered">Numbered list</option>
        </select>
      )}
      {s === 'string-obfuscator' && (
        <select value={rotMode} onChange={(e) => setRotMode(e.currentTarget.value as typeof rotMode)} className="input-field max-w-xs">
          <option value="rot13">ROT13 (letters)</option>
          <option value="rot47">ROT47 (all printable ASCII)</option>
          <option value="reverse">Reverse string</option>
          <option value="atbash">Atbash (a↔z)</option>
        </select>
      )}
      {s === 'bip39-generator' && (
        <select value={bipWords} onChange={(e) => setBipWords(Number(e.currentTarget.value))} className="input-field max-w-xs">
          <option value={12}>12 words (128-bit)</option>
          <option value={24}>24 words (256-bit)</option>
        </select>
      )}
      <textarea rows={6} value={input} onChange={(e) => { if (isYamlRoute) { retireYamlOutput(); setError(''); } setInput(e.target.value); }} onPaste={(e) => {
        if (isYamlRoute) { retireYamlOutput(); setError(''); }
        // Paste verbatim (see ZeroDevDataTools): the default paste path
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
        {output && (() => {
          const boundId = yamlResultId;
          const boundOut = output;
          const isBoundCurrent = () =>
            !isYamlRoute ||
            (yamlMountedRef.current && boundId > 0 && boundId === yamlResultIdRef.current && boundOut === yamlOutputRef.current);
          return (
            <>
              <button type="button" className="btn-secondary" onClick={() => { if (!isBoundCurrent()) return; copy(boundOut); }}>{copied || 'Copy Output'}</button>
              <button type="button" className="btn-secondary" onClick={() => {
                if (!isBoundCurrent()) return;
                const blob = new Blob([boundOut], { type: 'text/plain' });
                if (isYamlRoute) {
                  const prevRev = yamlRevokeDownloadRef.current;
                  yamlRevokeDownloadRef.current = null;
                  prevRev?.();
                  yamlRevokeDownloadRef.current = downloadBlobWithRevocation(blob, `${s}-output.txt`);
                } else {
                  downloadBlob(blob, `${s}-output.txt`);
                }
              }}>Download Result</button>
            </>
          );
        })()}
        {error && <span className="text-red-600">{error}</span>}
      </div>
      {geoSvg && <div className="rounded-xl border p-3 bg-white" dangerouslySetInnerHTML={{ __html: geoSvg }} />}
      {output && <pre className="max-h-96 overflow-auto rounded-xl border p-4 font-mono whitespace-pre-wrap break-all">{output}</pre>}
    </div>
  );
}
