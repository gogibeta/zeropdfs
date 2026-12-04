import React, { useState } from 'react';
import JSZip from 'jszip';
import { diffLines } from 'diff';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import { flattenJson, formatSql, sortJsonKeys } from '../lib/dataDevEngine';
import { decodeJwt, detectMagicBytes, generateNanoId, generateSecurePassword, md5Hex, shaHex } from '../lib/cryptoEngine';
import { shannonEntropy } from '../lib/wasmAccel';
import { downloadBlob, escapeHtml, formatBytes } from '../lib/sanitize';
import { parseYamlSubset } from '../lib/yamlMini';

const HTTP_STATUS: Array<[number, string]> = [
  [200,'OK'],[201,'Created'],[204,'No Content'],[301,'Moved Permanently'],[302,'Found'],[304,'Not Modified'],
  [400,'Bad Request'],[401,'Unauthorized'],[403,'Forbidden'],[404,'Not Found'],[405,'Method Not Allowed'],
  [409,'Conflict'],[422,'Unprocessable Entity'],[429,'Too Many Requests'],[500,'Internal Server Error'],[502,'Bad Gateway'],[503,'Service Unavailable'],[504,'Gateway Timeout']
];

export default function JellykitDevDataTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const [input, setInput] = useState(
    s.startsWith('json') ? '{"name":"ZeroPDF","tools":627,"edge":"cloudflare","fast":true}'
    : s.startsWith('csv') || s === 'tsv-to-csv' ? 'id,name,role\n1,Alice,Engineer\n2,Bob,Designer\n1,Alice,Engineer'
    : s.startsWith('sql') ? 'select id, name from users where active = 1 order by id desc limit 20'
    : s.startsWith('url') || s.startsWith('utm') || s.startsWith('query-string') ? 'https://zeropdf.pages.dev/merge-pdf?utm_source=demo&ref=123'
    : s.startsWith('xml') ? '<root><tool name="ZeroPDF"><fast>true</fast></tool></root>'
    : s.startsWith('yaml') ? 'name: ZeroPDF\ntools: 627\nserver: none'
    : s.startsWith('semver') ? '1.4.2'
    : s === 'chmod-calculator' ? '755'
    : s.includes('ip') || s.includes('cidr') || s.includes('subnet') ? '192.168.1.0/24'
    : s === 'cron-helper' ? '*/15 * * * *'
    : 'ZeroPDF local developer studio'
  );
  const [input2, setInput2] = useState('');
  const [output, setOutput] = useState('');
  const [secret, setSecret] = useState('my-local-passphrase');
  const [regexPat, setRegexPat] = useState('\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b');
  const [files, setFiles] = useState<File[]>([]);
  const [lastKey, setLastKey] = useState('');
  const [error, setError] = useState('');
  // Password generator options (was a fixed 24 chars, all sets on) + copy feedback.
  const [pwLen, setPwLen] = useState(24);
  const [pwUpper, setPwUpper] = useState(true);
  const [pwLower, setPwLower] = useState(true);
  const [pwDigits, setPwDigits] = useState(true);
  const [pwSymbols, setPwSymbols] = useState(true);
  const [copied, setCopied] = useState(false);

  // Reference / Interactive system tools
  if (s === 'http-status' || s === 'http-headers-reference' || s === 'mime-lookup' || s === 'ascii-table' || s === 'git-commands' || s === 'regex-library') {
    const rows =
      s === 'http-status' ? HTTP_STATUS.map(([c, t]) => `${c} — ${t}`)
      : s === 'git-commands' ? ['git status', 'git switch -c feat/name', 'git add -p', 'git commit -m "feat: ..."', 'git rebase -i HEAD~3', 'git reflog', 'git stash pop']
      : s === 'regex-library' ? ['Email: \\b[\\w.%+-]+@[\\w.-]+\\.[A-Za-z]{2,}\\b', 'URL: https?://[^\\s]+', 'IPv4: \\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', 'UUID: [0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}']
      : s === 'mime-lookup' ? ['.pdf → application/pdf', '.png → image/png', '.webp → image/webp', '.json → application/json', '.wasm → application/wasm', '.zip → application/zip', '.svg → image/svg+xml']
      : Array.from({ length: 95 }, (_, i) => `${i + 32} (0x${(i + 32).toString(16).toUpperCase()}) → ${String.fromCharCode(i + 32)}`);
    return (
      <div className="space-y-3 text-xs">
        <input value={input2} onChange={(e) => setInput2(e.target.value)} placeholder="Filter..." className="input-field" />
        <div className="grid gap-1.5 sm:grid-cols-2 md:grid-cols-3 font-mono max-h-96 overflow-auto">
          {rows.filter((r) => r.toLowerCase().includes(input2.toLowerCase())).map((r) => (
            <div key={r} className="rounded-lg border border-neutral-200 dark:border-neutral-800 px-2.5 py-1.5">{r}</div>
          ))}
        </div>
      </div>
    );
  }

  if (s === 'browser-info' || s === 'user-agent' || s === 'keyboard-tester') {
    return (
      <div className="space-y-4 text-xs" tabIndex={0} onKeyDown={(e) => { if (s === 'keyboard-tester') { e.preventDefault(); setLastKey(`key="${e.key}" code="${e.code}" keyCode=${e.keyCode}`); } }}>
        {s === 'keyboard-tester' ? (
          <div className="rounded-xl border-2 border-dashed p-10 text-center font-mono">
            <div className="text-neutral-500 mb-2">Click here and press any key on your keyboard</div>
            <div className="text-lg font-bold">{lastKey || 'Waiting for key press...'}</div>
          </div>
        ) : (
          <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap">
{`User-Agent: ${navigator.userAgent}
Language: ${navigator.language}
Platform: ${navigator.platform}
Cores: ${navigator.hardwareConcurrency || 'n/a'}
Screen: ${window.screen.width}x${window.screen.height} (DPR ${window.devicePixelRatio})
Viewport: ${window.innerWidth}x${window.innerHeight}
Online: ${navigator.onLine}`}
          </pre>
        )}
      </div>
    );
  }

  // Crypto / Password / UUID / Keys / Random / Dice
  if (s.includes('password') || s.includes('passphrase') || s.includes('pin-generator') || s.includes('secret-') || s.includes('uuid') || s.includes('nanoid') || s.startsWith('random-') || s === 'dice-roller' || s.includes('key-generator') || s === 'key-pair-generator' || s === 'totp-generator' || s === 'hash-generator') {
    const gen = async () => {
      setError('');
      try {
        if (s === 'dice-roller') setOutput(`Rolled 2d6: ${1 + Math.floor(Math.random() * 6)} + ${1 + Math.floor(Math.random() * 6)}`);
        else if (s === 'uuid-generator') setOutput(Array.from({ length: 5 }, () => crypto.randomUUID()).join('\n'));
        else if (s === 'nanoid-generator') setOutput(Array.from({ length: 5 }, () => generateNanoId(21)).join('\n'));
        else if (s === 'pin-generator') setOutput(Array.from({ length: 5 }, () => String(Math.floor(100000 + Math.random() * 900000))).join('\n'));
        else if (s === 'random-color') setOutput('#' + Array.from(crypto.getRandomValues(new Uint8Array(3))).map((b) => b.toString(16).padStart(2, '0')).join(''));
        else if (s === 'random-hex') setOutput(Array.from(crypto.getRandomValues(new Uint8Array(32))).map((b) => b.toString(16).padStart(2, '0')).join(''));
        else if (s === 'random-base64') setOutput(btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))));
        else if (s === 'random-number') setOutput(String(Math.floor(Math.random() * 1000000)));
        else if (s === 'rsa-key-generator' || s === 'ssh-key-generator' || s === 'key-pair-generator') {
          const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
          const pub = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('spki', kp.publicKey))));
          const priv = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey))));
          setOutput(`-----BEGIN PUBLIC KEY-----\n${pub}\n-----END PUBLIC KEY-----\n\n-----BEGIN PRIVATE KEY-----\n${priv}\n-----END PRIVATE KEY-----`);
        } else if (s === 'hash-generator') {
          const bytes = new TextEncoder().encode(input);
          setOutput(`SHA-256: ${await shaHex('SHA-256', bytes)}\nSHA-512: ${await shaHex('SHA-512', bytes)}\nSHA-1:   ${await shaHex('SHA-1', bytes)}\nMD5:     ${md5Hex(bytes)}`);
        } else {
          setOutput(Array.from({ length: 5 }, () => generateSecurePassword(pwLen, { upper: pwUpper, lower: pwLower, digits: pwDigits, symbols: pwSymbols && !s.includes('passphrase') })).join('\n'));
        }
      } catch (e) { setError('Invalid input format — please check that your text matches the expected encoding/syntax.'); }
    };
    return (
      <div className="space-y-3 text-xs">
        {s === 'hash-generator' && <textarea rows={4} value={input} onChange={(e) => setInput(e.target.value)} className="input-field font-mono" />}
        {(s.includes('password') || s.includes('passphrase')) && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
            <label>Length <input type="number" min={8} max={128} value={pwLen} onChange={(e) => setPwLen(Math.max(4, Math.min(128, Number(e.target.value) || 16)))} className="input-field w-20 ml-1" /></label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={pwUpper} onChange={(e) => setPwUpper(e.target.checked)} /> A–Z</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={pwLower} onChange={(e) => setPwLower(e.target.checked)} /> a–z</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={pwDigits} onChange={(e) => setPwDigits(e.target.checked)} /> 0–9</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={pwSymbols} onChange={(e) => setPwSymbols(e.target.checked)} /> Symbols</label>
          </div>
        )}
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={gen}>Generate ({tool.name})</button>
          {output && <button type="button" className="btn-secondary" onClick={() => { navigator.clipboard.writeText(output); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>{copied ? 'Copied!' : 'Copy'}</button>}
        </div>
        {error && <div className="text-red-600">{error}</div>}
        {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap break-all max-h-80 overflow-auto">{output}</pre>}
      </div>
    );
  }

  // File / ZIP / Hash / Encrypt-File / Decrypt-File tools
  if (s.startsWith('file-') || s.startsWith('zip-') || s === 'folder-inspector' || s === 'duplicate-files' || s === 'batch-rename' || s === 'hex-viewer' || s === 'encrypt-file' || s === 'decrypt-file') {
    return (
      <div className="space-y-4 text-xs">
        {(s === 'encrypt-file' || s === 'decrypt-file') && (
          <input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="AES-256 Passphrase" className="input-field max-w-md" />
        )}
        <DropZone
          multiple={s.startsWith('zip-') || s === 'duplicate-files' || s === 'file-compare' || s === 'batch-rename'}
          accept="*/*"
          files={files}
          onFiles={async (fs) => {
            setFiles(fs);
            setError('');
            if (!fs[0]) return;
            const bytes = new Uint8Array(await fs[0].arrayBuffer());
            if (s === 'hex-viewer') {
              const slice = bytes.slice(0, 512);
              setOutput(Array.from(slice).map((b, i) => b.toString(16).padStart(2, '0').toUpperCase() + ((i + 1) % 16 === 0 ? '\n' : ' ')).join(''));
            } else if (s === 'duplicate-files') {
              const map = new Map<string, string[]>();
              for (const f of fs) {
                const h = await shaHex('SHA-256', new Uint8Array(await f.arrayBuffer()));
                map.set(h, [...(map.get(h) || []), f.name]);
              }
              setOutput(Array.from(map.entries()).map(([h, names]) => `${names.length > 1 ? '[DUPLICATE] ' : ''}${names.join(', ')} (${h.slice(0, 12)})`).join('\n'));
            } else if (s.startsWith('zip-') && fs[0].name.endsWith('.zip')) {
              const z = await JSZip.loadAsync(bytes);
              setOutput(Object.keys(z.files).join('\n'));
            } else {
              const sig = detectMagicBytes(bytes);
              const ent = shannonEntropy(bytes);
              const sha256 = await shaHex('SHA-256', bytes);
              setOutput(`File: ${fs[0].name}\nSize: ${formatBytes(bytes.byteLength)}\nType: ${sig.type} (${sig.mime})\nMagic: ${sig.hexHeader}\nEntropy: ${ent.toFixed(4)} bits/byte\nSHA-256: ${sha256}\nMD5: ${md5Hex(bytes)}`);
            }
          }}
          label={`Drop file(s) for ${tool.name}`}
        />
        {s.startsWith('zip-') && files.length > 0 && (
          <button type="button" className="btn-primary" onClick={async () => {
            const z = new JSZip();
            for (const f of files) z.file(f.name, await f.arrayBuffer());
            downloadBlob(await z.generateAsync({ type: 'blob' }), 'zeropdf_archive.zip');
          }}>Create ZIP from {files.length} File(s)</button>
        )}
        {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap break-all max-h-80 overflow-auto">{output}</pre>}
      </div>
    );
  }

  // Diff Checker / JSON Diff
  if (s === 'diff-checker' || s === 'json-diff') {
    const parts = diffLines(input, input2);
    return (
      <div className="space-y-3 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <textarea rows={7} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Original..." className="input-field font-mono" />
          <textarea rows={7} value={input2} onChange={(e) => setInput2(e.target.value)} placeholder="Modified..." className="input-field font-mono" />
        </div>
        <pre className="rounded-xl border p-3 font-mono max-h-72 overflow-auto">
          {parts.map((p, i) => <div key={i} className={p.added ? 'bg-emerald-200/60 dark:bg-emerald-900/50' : p.removed ? 'bg-red-200/60 dark:bg-red-900/50' : ''}>{p.added ? '+ ' : p.removed ? '- ' : '  '}{p.value}</div>)}
        </pre>
      </div>
    );
  }

  // Regex Tester / Extractor / Splitter
  if (s.startsWith('regex-')) {
    let resText = '';
    try {
      if (s === 'regex-escape') resText = input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      else if (s === 'regex-splitter') resText = input.split(new RegExp(regexPat)).join('\n');
      else resText = Array.from(input.matchAll(new RegExp(regexPat, 'g'))).map((m) => m[0]).join('\n') || '(No matches)';
    } catch (e) { resText = 'Error: ' + (e as Error).message; }
    return (
      <div className="space-y-3 text-xs">
        {s !== 'regex-escape' && <input value={regexPat} onChange={(e) => setRegexPat(e.target.value)} className="input-field font-mono" placeholder="Regex pattern..." />}
        <textarea rows={5} value={input} onChange={(e) => setInput(e.target.value)} className="input-field font-mono" />
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{resText}</pre>
      </div>
    );
  }

  // Unified fast transformer for JSON, CSV, SQL, JWT, URL, Base64/Hex/HTML, IP/CIDR, Chmod, Git, Mock
  const runAction = () => {
    setError('');
    try {
      if (s === 'jwt-decoder' || s === 'jwt-inspect') {
        const dec = decodeJwt(input);
        setOutput(JSON.stringify(dec, null, 2));
      } else if (s.startsWith('json')) {
        const parsed = JSON.parse(input);
        if (s === 'json-minifier') setOutput(JSON.stringify(parsed));
        else if (s === 'json-sort-keys') setOutput(JSON.stringify(sortJsonKeys(parsed), null, 2));
        else if (s === 'json-flatten') setOutput(JSON.stringify(flattenJson(parsed), null, 2));
        else if (s === 'json-escape') setOutput(JSON.stringify(input));
        else if (s === 'json-to-typescript') {
          const entries = Object.entries(parsed as Record<string, unknown>).map(([k, v]) => `  ${k}: ${Array.isArray(v) ? 'unknown[]' : typeof v};`).join('\n');
          setOutput(`export interface GeneratedType {\n${entries}\n}`);
        } else if (s === 'json-to-csv') {
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          const keys = Object.keys(arr[0] || {});
          setOutput([keys.join(','), ...arr.map((r: Record<string, unknown>) => keys.map((k) => JSON.stringify(r[k] ?? '')).join(','))].join('\n'));
        } else setOutput(JSON.stringify(parsed, null, 2));
      } else if (s.startsWith('csv') || s === 'tsv-to-csv') {
        // Treat literal "\n" (backslash-n) in pasted text as a line break too
        // — pasted CSV sometimes arrives with escaped newlines.
        const lines = input.replace(/\\n/g, '\n').trim().split(/\r?\n/).filter(Boolean);
        if (s === 'csv-duplicates' || s === 'csv-cleaner') setOutput(Array.from(new Set(lines)).join('\n'));
        else if (s === 'csv-to-tsv') setOutput(lines.map((l) => l.split(',').join('\t')).join('\n'));
        else if (s === 'tsv-to-csv') setOutput(lines.map((l) => l.split('\t').join(',')).join('\n'));
        else if (s === 'csv-to-json') {
          const h = lines[0].split(',');
          setOutput(JSON.stringify(lines.slice(1).map((l) => Object.fromEntries(h.map((k, i) => [k.trim(), (l.split(',')[i] || '').trim()]))), null, 2));
        } else setOutput(`Rows: ${lines.length}\nColumns: ${(lines[0] || '').split(',').length}\n\n${lines.join('\n')}`);
      } else if (s === 'yaml-json' || s === 'yaml-to-json' || s === 'yaml-formatter' || s === 'yaml-viewer') {
        // Real YAML parsing (mappings, nested maps, lists, scalars) — this
        // used to echo the input back unchanged.
        setOutput(JSON.stringify(parseYamlSubset(input), null, 2));
      } else if (s.startsWith('sql')) {
        if (s === 'sql-minifier') setOutput(input.replace(/\s+/g, ' ').trim());
        else if (s === 'sql-in-clause') setOutput(`IN (${input.split(/[\r\n,]+/).map((x) => `'${x.trim()}'`).filter((x) => x !== "''").join(', ')})`);
        else setOutput(formatSql(input));
      } else if (s === 'base64') setOutput(btoa(unescape(encodeURIComponent(input))));
      else if (s === 'base64-decode') setOutput(decodeURIComponent(escape(atob(input.trim()))));
      else if (s === 'hex-encoder') setOutput(Array.from(new TextEncoder().encode(input)).map((b) => b.toString(16).padStart(2, '0')).join(' '));
      else if (s === 'hex-decoder') setOutput(new TextDecoder().decode(new Uint8Array((input.match(/[0-9a-fA-F]{2}/g) || []).map((h) => parseInt(h, 16)))));
      else if (s === 'url-encoder') setOutput(encodeURIComponent(input));
      else if (s === 'url-decoder') setOutput(decodeURIComponent(input));
      else if (s === 'url-parser' || s === 'query-string-parser' || s === 'url-cleaner' || s === 'utm-cleaner') {
        const u = new URL(input.trim());
        if (s === 'url-cleaner' || s === 'utm-cleaner') {
          ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','fbclid','gclid','ref'].forEach((k) => u.searchParams.delete(k));
          setOutput(u.toString());
        } else {
          setOutput(JSON.stringify({ origin: u.origin, pathname: u.pathname, params: Object.fromEntries(u.searchParams.entries()) }, null, 2));
        }
      } else if (s === 'html-entities') setOutput(escapeHtml(input));
      else if (s === 'html-minifier') setOutput(input.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim());
      else if (s === 'chmod-calculator') {
        const map = ['---','--x','-w-','-wx','r--','r-x','rw-','rwx'];
        const digits = input.trim().slice(0, 3).split('').map((d) => map[Number(d)] || '---');
        setOutput(`Symbolic: ${digits.join('')}\nOwner: ${digits[0]} | Group: ${digits[1]} | Public: ${digits[2]}`);
      } else if (s.startsWith('mock-')) {
        const rows = Array.from({ length: 5 }, (_, i) => ({ id: i + 1, name: `User ${i + 1}`, email: `user${i + 1}@example.com`, active: i % 2 === 0 }));
        setOutput(s === 'mock-csv' ? ['id,name,email,active', ...rows.map((r) => `${r.id},${r.name},${r.email},${r.active}`)].join('\n') : JSON.stringify(rows, null, 2));
      } else if (s === 'curl-generator' || s === 'fetch-generator' || s === 'axios-generator') {
        const u = input.trim() || 'https://api.example.com/v1/items';
        setOutput(
          s === 'curl-generator' ? `curl -X GET "${u}" -H "Accept: application/json"`
          : s === 'axios-generator' ? `const res = await axios.get("${u}");`
          : `const res = await fetch("${u}", { headers: { Accept: "application/json" } });\nconst data = await res.json();`
        );
      } else {
        setOutput(input.trim());
      }
    } catch (e) {
      setError('Invalid input format — please check that your text matches the expected encoding/syntax.');
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <textarea rows={6} value={input} onChange={(e) => setInput(e.target.value)} onPaste={(e) => {
        // Paste verbatim: the default paste path in some browsers/automation
        // collapses newlines, which turned a pasted multi-line CSV into one
        // line ("a,b1,2" -> output "[]"). Insert the clipboard text as-is.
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
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={runAction}>Run {tool.name}</button>
        {output && <button type="button" className="btn-secondary" onClick={() => navigator.clipboard.writeText(output)}>Copy Result</button>}
      </div>
      {error && <div className="text-red-600">{error}</div>}
      {output && <textarea rows={8} readOnly value={output} className="input-field font-mono bg-neutral-50 dark:bg-[#171717]" />}
    </div>
  );
}
