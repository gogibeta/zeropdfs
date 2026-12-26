import React, { useState, useEffect, useRef } from 'react';
import JSZip from 'jszip';
import { diffLines } from 'diff';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import { flattenJson, formatSql, sortJsonKeys } from '../lib/dataDevEngine';
import { decodeJwt, detectMagicBytes, generateNanoId, generateSecurePassword, md5Hex, shaHex } from '../lib/cryptoEngine';
import { shannonEntropy } from '../lib/wasmAccel';
import { downloadBlob, downloadBlobWithRevocation, escapeHtml, formatBytes } from '../lib/sanitize';
import { parseYamlSubset, toYaml } from '../lib/yamlMini';
import { BIP39_WORDS } from '../lib/bip39Words';
import {
  parseCsv, rowsToCsv, csvToSql, csvAnalyze, csvValidate,
  base32Encode, base32Decode, textToBinary, binaryToText, asciiTable, codePointTable,
  unicodeConvert, ipToInt, intToIp, subnetInfo, cidrSplit, ipRangeToCidr, ipv6Info,
  semverParse, semverCompare, semverBump, jsonToSql, unflattenJson, jsonSchemaFrom,
  jsonPathQuery, slugifyBranch, parseGithubUrl, gitignoreFor,
  formatXml, validateXml, jsonToXml, xmlToJson, formatHtml, minifyHtml, decodeHtmlEntities,
  jwtSign, queryStringBuild, parseQueryString, utmBuild,
  parseCurl, curlToCode, httpieCommand, evaluateMath,
  cronExplain, cronNextRuns, totpCode, parseToml, toToml, yamlTreeLines,
  parsePhone, rotTransform, ulidDecode, randomNames, listConvert, etaCalc,
} from '../lib/devEngine2';

// AES-256-GCM text/file crypto — PBKDF2 (100k, SHA-256) + AES-GCM.
// Packed format: base64(salt[16] || iv[12] || ciphertext), shared with the
// aes-256-gcm-vault tool so either tool can decrypt the other's output.
async function aesEncryptBytes(bytes: Uint8Array, passphrase: string): Promise<Uint8Array> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations: 100000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as unknown as BufferSource }, k, bytes as unknown as BufferSource));
  const packed = new Uint8Array(28 + ct.length);
  packed.set(salt, 0); packed.set(iv, 16); packed.set(ct, 28);
  return packed;
}
async function aesDecryptBytes(packed: Uint8Array, passphrase: string): Promise<Uint8Array> {
  if (packed.length < 29) throw new Error('Not an AES-256-GCM ciphertext (too short).');
  const salt = packed.slice(0, 16);
  const iv = packed.slice(16, 28);
  const ct = packed.slice(28);
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations: 100000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as unknown as BufferSource }, k, ct as unknown as BufferSource));
}
const b64encode = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes));
const b64decode = (str: string): Uint8Array => Uint8Array.from(atob(str.trim()), (c) => c.charCodeAt(0));

// File Hash helpers (batch 99): raw hex is the stored form; Hex/Base64 and
// uppercase are display transforms only, so verify/copy never drift.
const hexToBytes99 = (hex: string): Uint8Array => {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '');
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
};
const hashDisplay99 = (hex: string, format: 'hex' | 'base64', upper: boolean): string => {
  if (format === 'base64') return b64encode(hexToBytes99(hex));
  return upper ? hex.toUpperCase() : hex.toLowerCase();
};
async function hmacHex99(algorithm: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512', keyText: string, bytes: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(keyText), { name: 'HMAC', hash: algorithm }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, bytes as unknown as BufferSource));
  return Array.from(sig).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const HTTP_STATUS: Array<[number, string]> = [
  [200,'OK'],[201,'Created'],[204,'No Content'],[301,'Moved Permanently'],[302,'Found'],[304,'Not Modified'],
  [400,'Bad Request'],[401,'Unauthorized'],[403,'Forbidden'],[404,'Not Found'],[405,'Method Not Allowed'],
  [409,'Conflict'],[422,'Unprocessable Entity'],[429,'Too Many Requests'],[500,'Internal Server Error'],[502,'Bad Gateway'],[503,'Service Unavailable'],[504,'Gateway Timeout']
];

// Batch Rename helpers: these names are part of both the preview and the ZIP.
type BatchRenamePattern = { find: string; replace: string; prefix: string; suffix: string };

function splitBatchRenamePath(path: string) {
  const leafAt = path.lastIndexOf('/') + 1;
  const folder = path.slice(0, leafAt);
  const leaf = path.slice(leafAt);
  const dot = leaf.lastIndexOf('.');
  return { folder, stem: dot > 0 ? leaf.slice(0, dot) : leaf, ext: dot > 0 ? leaf.slice(dot) : '' };
}

function planBatchRename(original: readonly string[], { find, replace, prefix, suffix }: BatchRenamePattern) {
  const requested = original.map((originalName) => {
    const name = find ? originalName.split(find).join(replace) : originalName;
    const { folder, stem, ext } = splitBatchRenamePath(name);
    return prefix + folder + stem + suffix + ext;
  });
  // Treat case variants and canonical Unicode variants as shared output
  // names, even when the ZIP format itself could store both spellings.
  const key = (path: string) => path.normalize('NFC').toLowerCase().normalize('NFC');
  const folders = new Set<string>();
  for (let i = 0; i < requested.length; i++) {
    const path = requested[i];
    const parts = path.split('/');
    if (/[\\\u0000-\u001f\u007f]/.test(path) || parts.some((part) => !part.trim() || part === '.' || part === '..')) {
      return { names: [] as string[], collisions: 0, invalidIndex: i };
    }
    for (let p = 1; p < parts.length; p++) folders.add(key(parts.slice(0, p).join('/')));
  }
  // Reserve the whole batch first. A generated report_2.txt must not take
  // the requested name from a distinct file that appears later in the queue.
  const reserved = new Set([...requested.map(key), ...folders]);
  const kept = new Set<string>();
  const nextSuffix = new Map<string, number>();
  let collisions = 0;
  const names = requested.map((path) => {
    const lookup = key(path);
    if (!kept.has(lookup) && !folders.has(lookup)) {
      kept.add(lookup);
      return path;
    }
    const { folder, stem, ext } = splitBatchRenamePath(path);
    let n = nextSuffix.get(lookup) ?? 2;
    let unique: string;
    do {
      unique = folder + stem + '_' + n++ + ext;
    } while (reserved.has(key(unique)));
    reserved.add(key(unique));
    nextSuffix.set(lookup, n);
    collisions++;
    return unique;
  });
  return { names, collisions, invalidIndex: -1 };
}

type BatchRenameDownloadOwner = {
  inputGeneration: number;
  exportGeneration: number;
  retireReady: (() => void) | null;
};

function retireBatchRenameDownload(owner: BatchRenameDownloadOwner) {
  const retire = owner.retireReady;
  owner.retireReady = null;
  retire?.();
}

function invalidateBatchRenameInputs(owner: BatchRenameDownloadOwner) {
  owner.inputGeneration++;
  retireBatchRenameDownload(owner);
}

async function buildBatchRenameZip(files: readonly File[], names: readonly string[], isCurrent: () => boolean) {
  if (!isCurrent()) return null;
  if (names.length !== files.length) throw new Error('The rename preview no longer matches the selected files.');
  const zip = new JSZip();
  for (let i = 0; i < files.length; i++) {
    const bytes = await files[i].arrayBuffer();
    if (!isCurrent()) return null;
    zip.file(names[i], bytes);
  }
  // Folder records do not count as user files. Never offer a partial ZIP.
  const payloads = Object.values(zip.files).filter((entry) => !entry.dir).length;
  if (payloads !== files.length) throw new Error('The ZIP does not contain every selected file.');
  return zip.generateAsync({ type: 'blob' });
}

function validatePasswordLength(raw: string): number {
  if (!/^[0-9]+$/.test(raw)) throw new Error('Enter a whole password length between 8 and 128.');
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n < 8 || n > 128) throw new Error('Enter a whole password length between 8 and 128.');
  return n;
}

function generatePasswordBatch(rng: Pick<Crypto, 'getRandomValues'>, length: number, alphabet: string): string {
  if (!Number.isInteger(length) || length < 8 || length > 128 || !alphabet || alphabet.length > 256) throw new Error('Invalid password settings.');
  const limit = Math.floor(256 / alphabet.length) * alphabet.length;
  const buf = new Uint8Array(128);
  let index = buf.length;
  let fills = 0;
  const rows: string[] = [];
  try {
    for (let i = 0; i < 5; i++) {
      let row = '';
      while (row.length < length) {
        if (index === buf.length) {
          if (++fills > 32) throw new Error('Secure random generation could not finish.');
          rng.getRandomValues(buf);
          index = 0;
        }
        const value = buf[index++];
        if (value < limit) row += alphabet[value % alphabet.length];
      }
      rows.push(row);
    }
    return rows.join('\n');
  } finally {
    buf.fill(0);
  }
}

function PasswordGeneratorTool() {
  const [settings, setSettings] = useState({ length: '24', upper: true, lower: true, digits: true, symbols: true });
  const settingsRef = useRef(settings);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [copyBusy, setCopyBusy] = useState(false);
  const current = useRef('');
  const revision = useRef(0);
  const mounted = useRef(true);
  const copyLock = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      ++revision.current;
      current.current = '';
    };
  }, []);
  const clear = () => {
    ++revision.current;
    current.current = '';
    setOutput(''); setError(''); setStatus('');
  };
  const updateSettings = (next: typeof settings) => {
    settingsRef.current = next;
    setSettings(next);
    clear();
  };
  const generate = () => {
    if (!mounted.current) return;
    clear();
    const owner = revision.current;
    try {
      if (typeof globalThis.crypto?.getRandomValues !== 'function') throw new Error('Random generator unavailable.');
      const selected = settingsRef.current;
      const length = validatePasswordLength(selected.length);
      let alphabet = '';
      if (selected.upper) alphabet += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      if (selected.lower) alphabet += 'abcdefghijkmnopqrstuvwxyz';
      if (selected.digits) alphabet += '23456789';
      if (selected.symbols) alphabet += '!@#$%^&*()-_=+[]{}';
      if (!alphabet) throw new Error('Select at least one character set.');
      const next = generatePasswordBatch(globalThis.crypto, length, alphabet);
      if (!mounted.current || revision.current !== owner) return;
      current.current = next;
      setOutput(next);
      setStatus('Five passwords ready.');
    } catch (error) {
      if (mounted.current && revision.current === owner) setError(error instanceof Error ? error.message : 'Secure random generation failed. No passwords were kept.');
    }
  };
  const copy = async () => {
    if (!mounted.current || !current.current || copyLock.current) return;
    const owner = revision.current;
    const value = current.current;
    copyLock.current = true;
    setCopyBusy(true); setError(''); setStatus('');
    try {
      if (typeof navigator.clipboard?.writeText !== 'function') throw new Error('Clipboard unavailable.');
      await navigator.clipboard.writeText(value);
      if (mounted.current && revision.current === owner) setStatus('Copied to the clipboard.');
    } catch {
      if (mounted.current && revision.current === owner) setError('Could not copy. Select the displayed text manually.');
    } finally {
      copyLock.current = false;
      if (mounted.current) setCopyBusy(false);
    }
  };
  return (
    <div className="space-y-3 text-xs">
      <p>Generate five random passwords using browser-provided random values. Choosing a character class permits those characters; individual passwords are not guaranteed to contain every selected class.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <label>Password length (8–128)
          <input type="number" min={8} max={128} step={1} value={settings.length} onInput={e => updateSettings({ ...settingsRef.current, length: e.currentTarget.value })} className="input-field" />
        </label>
        <fieldset className="grid grid-cols-2 gap-2">
          <legend>Permitted characters</legend>
          <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={settings.upper} onChange={e => updateSettings({ ...settingsRef.current, upper: e.currentTarget.checked })} /> Uppercase</label>
          <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={settings.lower} onChange={e => updateSettings({ ...settingsRef.current, lower: e.currentTarget.checked })} /> Lowercase</label>
          <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={settings.digits} onChange={e => updateSettings({ ...settingsRef.current, digits: e.currentTarget.checked })} /> Digits</label>
          <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={settings.symbols} onChange={e => updateSettings({ ...settingsRef.current, symbols: e.currentTarget.checked })} /> Symbols</label>
        </fieldset>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={generate}>Generate passwords</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={clear}>Clear displayed passwords</button>
        {output && <button type="button" className="btn-secondary min-h-[44px]" disabled={copyBusy} onClick={copy}>Copy</button>}
      </div>
      {error && <p role="alert">{error}</p>}
      <p role="status">{status || 'Select Generate to create passwords.'}</p>
      {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap break-all max-h-80 overflow-auto">{output}</pre>}
      <p className="text-[#475569] dark:text-[#cbd5e1]">This generator does not save generated passwords in browser storage. Clearing this display does not erase clipboard contents. Check your service’s requirements and use a password manager.</p>
    </div>
  );
}

const SECRET_ALPHABET_75 = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*()-_=+[]{}';

function generatePinBatch(rng: Pick<Crypto, 'getRandomValues'>): string {
  // 2^32 = 4294967296; floor(2^32 / 900000) = 4772 exact preimages per residue (100000..999999).
  const RANGE = 900000;
  const LIMIT = 4772 * RANGE; // 4294800000
  const buf = new Uint32Array(16);
  let idx = buf.length;
  let fills = 0;
  const rows: string[] = [];
  try {
    while (rows.length < 5) {
      if (idx === buf.length) {
        if (++fills > 32) throw new Error('Secure random generation could not finish.');
        rng.getRandomValues(buf);
        idx = 0;
      }
      const v = buf[idx++];
      if (v < LIMIT) rows.push(String(100000 + (v % RANGE)));
    }
    return rows.join('\n');
  } finally {
    buf.fill(0);
  }
}

function generatePassphraseBatch(rng: Pick<Crypto, 'getRandomValues'>, words: readonly string[]): string {
  // BIP39_WORDS has 2048 distinct entries (2^11); Uint16Array gives exact 32 preimages per index.
  if (words.length !== 2048) throw new Error('Wordlist integrity check failed.');
  const buf = new Uint16Array(20);
  try {
    rng.getRandomValues(buf);
    const rows: string[] = [];
    for (let i = 0; i < 5; i++) {
      const base = i * 4;
      rows.push(`${words[buf[base] & 0x7ff]}-${words[buf[base + 1] & 0x7ff]}-${words[buf[base + 2] & 0x7ff]}-${words[buf[base + 3] & 0x7ff]}`);
    }
    return rows.join('\n');
  } finally {
    buf.fill(0);
  }
}

function PinGeneratorTool() {
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [copyBusy, setCopyBusy] = useState(false);
  const current = useRef('');
  const revision = useRef(0);
  const mounted = useRef(true);
  const copyLock = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; ++revision.current; current.current = ''; };
  }, []);
  const clear = () => { ++revision.current; current.current = ''; setOutput(''); setError(''); setStatus(''); };
  const generate = () => {
    if (!mounted.current) return;
    clear();
    const owner = revision.current;
    try {
      if (typeof globalThis.crypto?.getRandomValues !== 'function') throw new Error('Secure random generator unavailable.');
      const next = generatePinBatch(globalThis.crypto);
      if (!mounted.current || revision.current !== owner) return;
      current.current = next;
      setOutput(next);
      setStatus('Five 6-digit PINs ready.');
    } catch (e) {
      if (mounted.current && revision.current === owner) setError(e instanceof Error ? e.message : 'Secure random generation failed. No PINs were kept.');
    }
  };
  const copy = async () => {
    if (!mounted.current || !current.current || copyLock.current) return;
    const owner = revision.current;
    const value = current.current;
    copyLock.current = true; setCopyBusy(true); setError(''); setStatus('');
    try {
      if (typeof navigator.clipboard?.writeText !== 'function') throw new Error('Clipboard unavailable.');
      await navigator.clipboard.writeText(value);
      if (mounted.current && revision.current === owner) setStatus('Copied to the clipboard.');
    } catch {
      if (mounted.current && revision.current === owner) setError('Could not copy. Select the displayed text manually.');
    } finally {
      copyLock.current = false;
      if (mounted.current) setCopyBusy(false);
    }
  };
  return (
    <div className="space-y-3 text-xs">
      <p>Generate five unbiased six-digit numeric PINs (100000–999999) using Web Crypto rejection sampling. Nothing is saved to browser storage.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={generate}>Generate PINs</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={clear}>Clear</button>
        {output && <button type="button" className="btn-secondary min-h-[44px]" disabled={copyBusy} onClick={copy}>Copy</button>}
      </div>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      <p role="status">{status || 'Select Generate PINs to create values.'}</p>
      {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap break-all max-h-80 overflow-auto">{output}</pre>}
    </div>
  );
}

function PassphraseGeneratorTool() {
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [copyBusy, setCopyBusy] = useState(false);
  const current = useRef('');
  const revision = useRef(0);
  const mounted = useRef(true);
  const copyLock = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; ++revision.current; current.current = ''; };
  }, []);
  const clear = () => { ++revision.current; current.current = ''; setOutput(''); setError(''); setStatus(''); };
  const generate = () => {
    if (!mounted.current) return;
    clear();
    const owner = revision.current;
    try {
      if (typeof globalThis.crypto?.getRandomValues !== 'function') throw new Error('Secure random generator unavailable.');
      const next = generatePassphraseBatch(globalThis.crypto, BIP39_WORDS);
      if (!mounted.current || revision.current !== owner) return;
      current.current = next;
      setOutput(next);
      setStatus('Five 4-word passphrases ready.');
    } catch (e) {
      if (mounted.current && revision.current === owner) setError(e instanceof Error ? e.message : 'Secure random generation failed. No passphrases were kept.');
    }
  };
  const copy = async () => {
    if (!mounted.current || !current.current || copyLock.current) return;
    const owner = revision.current;
    const value = current.current;
    copyLock.current = true; setCopyBusy(true); setError(''); setStatus('');
    try {
      if (typeof navigator.clipboard?.writeText !== 'function') throw new Error('Clipboard unavailable.');
      await navigator.clipboard.writeText(value);
      if (mounted.current && revision.current === owner) setStatus('Copied to the clipboard.');
    } catch {
      if (mounted.current && revision.current === owner) setError('Could not copy. Select the displayed text manually.');
    } finally {
      copyLock.current = false;
      if (mounted.current) setCopyBusy(false);
    }
  };
  return (
    <div className="space-y-3 text-xs">
      <p>Generate five four-word hyphenated passphrases chosen uniformly with Web Crypto from the 2,048-word BIP-39 wordlist (~44 bits per phrase). Nothing is saved to browser storage.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={generate}>Generate passphrases</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={clear}>Clear</button>
        {output && <button type="button" className="btn-secondary min-h-[44px]" disabled={copyBusy} onClick={copy}>Copy</button>}
      </div>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      <p role="status">{status || 'Select Generate passphrases to create values.'}</p>
      {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap break-all max-h-80 overflow-auto">{output}</pre>}
    </div>
  );
}

function SecretGeneratorTool() {
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [copyBusy, setCopyBusy] = useState(false);
  const current = useRef('');
  const revision = useRef(0);
  const mounted = useRef(true);
  const copyLock = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; ++revision.current; current.current = ''; };
  }, []);
  const clear = () => { ++revision.current; current.current = ''; setOutput(''); setError(''); setStatus(''); };
  const generate = () => {
    if (!mounted.current) return;
    clear();
    const owner = revision.current;
    try {
      if (typeof globalThis.crypto?.getRandomValues !== 'function') throw new Error('Secure random generator unavailable.');
      const next = generatePasswordBatch(globalThis.crypto, 24, SECRET_ALPHABET_75);
      if (!mounted.current || revision.current !== owner) return;
      current.current = next;
      setOutput(next);
      setStatus('Five 24-character secrets ready.');
    } catch (e) {
      if (mounted.current && revision.current === owner) setError(e instanceof Error ? e.message : 'Secure random generation failed. No secrets were kept.');
    }
  };
  const copy = async () => {
    if (!mounted.current || !current.current || copyLock.current) return;
    const owner = revision.current;
    const value = current.current;
    copyLock.current = true; setCopyBusy(true); setError(''); setStatus('');
    try {
      if (typeof navigator.clipboard?.writeText !== 'function') throw new Error('Clipboard unavailable.');
      await navigator.clipboard.writeText(value);
      if (mounted.current && revision.current === owner) setStatus('Copied to the clipboard.');
    } catch {
      if (mounted.current && revision.current === owner) setError('Could not copy. Select the displayed text manually.');
    } finally {
      copyLock.current = false;
      if (mounted.current) setCopyBusy(false);
    }
  };
  return (
    <div className="space-y-3 text-xs">
      <p>Generate five unbiased 24-character secrets using Web Crypto rejection sampling over a 75-character alphabet. Nothing is saved to browser storage.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={generate}>Generate secrets</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={clear}>Clear</button>
        {output && <button type="button" className="btn-secondary min-h-[44px]" disabled={copyBusy} onClick={copy}>Copy</button>}
      </div>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      <p role="status">{status || 'Select Generate secrets to create values.'}</p>
      {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap break-all max-h-80 overflow-auto">{output}</pre>}
    </div>
  );
}

function TextCryptoTool({ initialMode }: { initialMode: 'encrypt' | 'decrypt' }) {
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>(initialMode);
  const [passphrase, setPassphrase] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ revision: number; value: string } | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [copyBusy, setCopyBusy] = useState(false);
  const draftRef = useRef({ mode: initialMode, passphrase: '', text: '' });
  const revisionRef = useRef(0);
  const mounted = useRef(true);
  const copyLock = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; ++revisionRef.current; };
  }, []);
  const retire = () => {
    ++revisionRef.current;
    setResult(null);
    setError('');
    setStatus('');
  };
  const updateMode = (next: 'encrypt' | 'decrypt') => {
    if (draftRef.current.mode === next) return;
    retire();
    draftRef.current.mode = next;
    setMode(next);
  };
  const updatePassphrase = (next: string) => {
    if (draftRef.current.passphrase === next) return;
    retire();
    draftRef.current.passphrase = next;
    setPassphrase(next);
  };
  const updateText = (next: string) => {
    if (draftRef.current.text === next) return;
    retire();
    draftRef.current.text = next;
    setText(next);
  };
  const runCrypto = async () => {
    if (!mounted.current) return;
    retire();
    const owner = revisionRef.current;
    const draft = { ...draftRef.current };
    if (draft.passphrase.length === 0) {
      setError('Enter a passphrase to encrypt or decrypt.');
      return;
    }
    if (draft.mode === 'decrypt' && !draft.text.trim()) {
      setError('Paste ciphertext to decrypt.');
      return;
    }
    setBusy(true);
    try {
      if (draft.mode === 'encrypt') {
        const packed = await aesEncryptBytes(new TextEncoder().encode(draft.text), draft.passphrase);
        const encoded = b64encode(packed);
        if (mounted.current && revisionRef.current === owner) {
          setResult({ revision: owner, value: encoded });
          setStatus('Text encrypted locally with AES-256-GCM.');
        }
      } else {
        const plain = await aesDecryptBytes(b64decode(draft.text), draft.passphrase);
        const decoded = new TextDecoder().decode(plain);
        if (mounted.current && revisionRef.current === owner) {
          setResult({ revision: owner, value: decoded });
          setStatus('Text decrypted locally.');
        }
      }
    } catch {
      if (mounted.current && revisionRef.current === owner) {
        setError(draft.mode === 'decrypt'
          ? 'Decryption failed. Check the passphrase and ciphertext.'
          : 'Encryption failed. Check your input and browser Web Crypto support.');
      }
    } finally {
      if (mounted.current && revisionRef.current === owner) setBusy(false);
    }
  };
  const visible = result && result.revision === revisionRef.current ? result : null;
  const copyResult = async () => {
    if (!mounted.current || !visible || copyLock.current) return;
    const owner = visible.revision;
    const value = visible.value;
    copyLock.current = true; setCopyBusy(true); setError(''); setStatus('');
    try {
      if (typeof navigator.clipboard?.writeText !== 'function') throw new Error('Clipboard unavailable.');
      await navigator.clipboard.writeText(value);
      if (mounted.current && revisionRef.current === owner) setStatus('Copied to the clipboard.');
    } catch {
      if (mounted.current && revisionRef.current === owner) setError('Could not copy. Select the displayed text manually.');
    } finally {
      copyLock.current = false;
      if (mounted.current) setCopyBusy(false);
    }
  };
  return (
    <div className="space-y-3 text-xs">
      <div className="flex gap-2">
        <button type="button" onClick={() => updateMode('encrypt')} className={`min-h-[44px] rounded-lg border px-3 py-1.5 ${mode === 'encrypt' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Encrypt</button>
        <button type="button" onClick={() => updateMode('decrypt')} className={`min-h-[44px] rounded-lg border px-3 py-1.5 ${mode === 'decrypt' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Decrypt</button>
      </div>
      <label className="block space-y-1">
        <span className="font-medium">Passphrase</span>
        <input type="password" value={passphrase} onInput={(e) => updatePassphrase(e.currentTarget.value)} autoComplete="off" placeholder="Enter passphrase (PBKDF2 100k + AES-256-GCM)" className="input-field max-w-md" />
      </label>
      <label className="block space-y-1">
        <span className="font-medium">{mode === 'encrypt' ? 'Plain text' : 'Base64 ciphertext'}</span>
        <textarea rows={6} value={text} onInput={(e) => updateText(e.currentTarget.value)} placeholder={mode === 'encrypt' ? 'Plain text to encrypt…' : 'Base64 ciphertext from this tool…'} className="input-field font-mono" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} className="btn-primary min-h-[44px]" onClick={runCrypto}>{busy ? 'Working…' : mode === 'encrypt' ? 'Encrypt text' : 'Decrypt text'}</button>
        {visible && <button type="button" disabled={copyBusy} className="btn-secondary min-h-[44px]" onClick={copyResult}>Copy Result</button>}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => { retire(); draftRef.current.text = ''; setText(''); }}>Clear</button>
      </div>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {status && <p role="status" className="text-emerald-600 dark:text-emerald-400">{status}</p>}
      {visible && <textarea rows={6} readOnly value={visible.value} className="input-field font-mono bg-neutral-50 dark:bg-[#171717]" />}
      <div className="text-neutral-500">Format: base64(salt 16B ‖ iv 12B ‖ ciphertext). Compatible with AES-256-GCM Vault. Nothing is saved to browser storage.</div>
    </div>
  );
}

function FileCryptoTool({ initialMode }: { initialMode: 'encrypt' | 'decrypt' }) {
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>(initialMode);
  const [passphrase, setPassphrase] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ revision: number; blob: Blob; filename: string; summary: string } | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const draftRef = useRef<{ mode: 'encrypt' | 'decrypt'; passphrase: string; file: File | null }>({ mode: initialMode, passphrase: '', file: null });
  const revisionRef = useRef(0);
  const mounted = useRef(true);
  const ownedUrl = useRef<string | null>(null);
  const revokeOwned = () => {
    const u = ownedUrl.current;
    ownedUrl.current = null;
    if (u) { try { URL.revokeObjectURL(u); } catch { /* ignore */ } }
  };
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; ++revisionRef.current; revokeOwned(); };
  }, []);
  const retire = () => {
    ++revisionRef.current;
    revokeOwned();
    setResult(null);
    setError('');
    setStatus('');
  };
  const updateMode = (next: 'encrypt' | 'decrypt') => {
    if (draftRef.current.mode === next) return;
    retire();
    draftRef.current.mode = next;
    setMode(next);
  };
  const updatePassphrase = (next: string) => {
    if (draftRef.current.passphrase === next) return;
    retire();
    draftRef.current.passphrase = next;
    setPassphrase(next);
  };
  const chooseFiles = (next: File[]) => {
    retire();
    const f = next[0] || null;
    draftRef.current.file = f;
    setFiles(f ? [f] : []);
  };
  const triggerPrivateDownload = (captured: { revision: number; blob: Blob; filename: string }) => {
    if (!mounted.current || revisionRef.current !== captured.revision) return;
    revokeOwned();
    let url: string | null = null;
    let a: HTMLAnchorElement | null = null;
    try {
      url = URL.createObjectURL(captured.blob);
      ownedUrl.current = url;
      a = document.createElement('a');
      a.href = url;
      a.download = captured.filename;
      document.body.appendChild(a);
      a.click();
    } catch {
      if (mounted.current && revisionRef.current === captured.revision) setError('Could not start local file download.');
    } finally {
      a?.remove();
      if (url) {
        const u = url;
        window.setTimeout(() => { if (ownedUrl.current === u) ownedUrl.current = null; try { URL.revokeObjectURL(u); } catch { /* ignore */ } }, 1000);
      }
    }
  };
  const runCrypto = async () => {
    if (!mounted.current) return;
    retire();
    const owner = revisionRef.current;
    const draft = { ...draftRef.current };
    if (!draft.file) { setError('Select a file first.'); return; }
    if (draft.passphrase.length === 0) { setError('Enter a passphrase to encrypt or decrypt.'); return; }
    setBusy(true);
    try {
      const bytes = new Uint8Array(await draft.file.arrayBuffer());
      if (!mounted.current || revisionRef.current !== owner) return;
      if (draft.mode === 'encrypt') {
        const packed = await aesEncryptBytes(bytes, draft.passphrase);
        if (!mounted.current || revisionRef.current !== owner) return;
        const filename = `${draft.file.name}.enc`;
        const blob = new Blob([packed.buffer as ArrayBuffer], { type: 'application/octet-stream' });
        const summary = `Encrypted ${draft.file.name} (${formatBytes(bytes.byteLength)}) → ${filename} (${formatBytes(packed.length)}). AES-256-GCM, PBKDF2 100k.`;
        const next = { revision: owner, blob, filename, summary };
        setResult(next);
        setStatus(summary);
      } else {
        const plain = await aesDecryptBytes(bytes, draft.passphrase);
        if (!mounted.current || revisionRef.current !== owner) return;
        const filename = draft.file.name.replace(/\.enc$/i, '') || 'decrypted.bin';
        const blob = new Blob([plain.buffer as ArrayBuffer], { type: 'application/octet-stream' });
        const summary = `Decrypted ${draft.file.name} (${formatBytes(bytes.byteLength)}) → ${filename} (${formatBytes(plain.length)}).`;
        const next = { revision: owner, blob, filename, summary };
        setResult(next);
        setStatus(summary);
      }
    } catch {
      if (mounted.current && revisionRef.current === owner) {
        setError(draft.mode === 'decrypt'
          ? 'Decryption failed. Check the passphrase and encrypted file.'
          : 'Encryption failed. Check your file and browser Web Crypto support.');
      }
    } finally {
      if (mounted.current && revisionRef.current === owner) setBusy(false);
    }
  };
  const visible = result && result.revision === revisionRef.current ? result : null;
  return (
    <div className="space-y-4 text-xs">
      <div className="flex gap-2">
        <button type="button" onClick={() => updateMode('encrypt')} className={`min-h-[44px] rounded-lg border px-3 py-1.5 ${mode === 'encrypt' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Encrypt</button>
        <button type="button" onClick={() => updateMode('decrypt')} className={`min-h-[44px] rounded-lg border px-3 py-1.5 ${mode === 'decrypt' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Decrypt</button>
      </div>
      <label className="block space-y-1">
        <span className="font-medium">AES-256 Passphrase</span>
        <input type="password" value={passphrase} onInput={(e) => updatePassphrase(e.currentTarget.value)} autoComplete="off" placeholder="Enter passphrase" className="input-field max-w-md" />
      </label>
      <DropZone multiple={false} accept="*/*" files={files} onFiles={chooseFiles} />
      {files[0] && <p className="text-neutral-500">Selected: {files[0].name} ({formatBytes(files[0].size)})</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || !files[0]} className="btn-primary min-h-[44px]" onClick={runCrypto}>{busy ? 'Working…' : mode === 'encrypt' ? 'Encrypt file' : 'Decrypt file'}</button>
        {visible && <button type="button" className="btn-secondary min-h-[44px]" onClick={() => triggerPrivateDownload(visible)}>Download {visible.filename}</button>}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => chooseFiles([])}>Clear</button>
      </div>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {status && <p role="status" className="text-emerald-600 dark:text-emerald-400">{status}</p>}
      <div className="text-neutral-500">Format: salt 16B ‖ iv 12B ‖ AES-256-GCM ciphertext (PBKDF2 100k SHA-256). Private local download only; nothing is broadcast to the shared download bar or saved to browser storage.</div>
    </div>
  );
}

export default function ZeroDevDataTools({ tool }: { tool: ToolDef }) {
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
    : s === 'ipv6-calculator' ? '2001:db8::/32'
    : s.includes('ip') || s.includes('cidr') || s.includes('subnet') ? '192.168.1.0/24'
    : s === 'cron-helper' ? '*/15 * * * *'
    : 'ZeroPDF local developer studio'
  );
  const [input2, setInput2] = useState('');
  const [output, setOutput] = useState('');
  const jsonFlatOutputRef = useRef('');
  const jsonFlatResultIdRef = useRef(0);
  const jsonFlatMountedRef = useRef(true);
  const [jsonFlatResultId, setJsonFlatResultId] = useState(0);
  const jsonFlatRevokeDownloadRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    jsonFlatMountedRef.current = true;
    return () => {
      jsonFlatMountedRef.current = false;
      jsonFlatResultIdRef.current += 1;
      jsonFlatOutputRef.current = '';
      const rev = jsonFlatRevokeDownloadRef.current;
      jsonFlatRevokeDownloadRef.current = null;
      rev?.();
    };
  }, []);
  const [secret, setSecret] = useState('my-local-passphrase');
  // Always-current passphrase for file handlers: the DropZone onFiles closure
  // can outlive the render that created it (paste path), so file crypto must
  // not read the closed-over `secret`. (Found 2026-12-05: an .enc made after
  // typing 'test123' was actually encrypted with the default passphrase.)
  const secretRef = useRef(secret);
  secretRef.current = secret;
  // File crypto mode (encrypt-file / decrypt-file): the onFiles closure
  // can outlive the render that created it, so the mode is read via ref —
  // same pattern as secretRef above.
  const [cryptoMode, setCryptoMode] = useState<'encrypt' | 'decrypt'>(s === 'decrypt-file' ? 'decrypt' : 'encrypt');
  const cryptoModeRef = useRef(cryptoMode);
  cryptoModeRef.current = cryptoMode;
  const [regexPat, setRegexPat] = useState('\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b');
  const [files, setFiles] = useState<File[]>([]);
  const [zipEntries, setZipEntries] = useState<Array<{ name: string; blob: Blob }>>([]);
  const [lastKey, setLastKey] = useState('');
  const [error, setError] = useState('');
  // Password generator options (was a fixed 24 chars, all sets on) + copy feedback.
  const [pwLen, setPwLen] = useState(24);
  const [pwUpper, setPwUpper] = useState(true);
  const [pwLower, setPwLower] = useState(true);
  const [pwDigits, setPwDigits] = useState(true);
  const [pwSymbols, setPwSymbols] = useState(true);
  const [copied, setCopied] = useState(false);
  // TOTP live state (only used on totp-generator; effect guards on slug).
  const [totpSecret, setTotpSecret] = useState('JBSWY3DPEHPK3PXP');
  const [totpCodeVal, setTotpCodeVal] = useState('');
  const [totpLeft, setTotpLeft] = useState(30);
  const [totpErr, setTotpErr] = useState('');
  useEffect(() => {
    if (s !== 'totp-generator') return;
    let alive = true;
    const tick = async () => {
      try {
        const r = await totpCode(totpSecret, 6, 30);
        if (alive) { setTotpCodeVal(r.code); setTotpLeft(r.secondsLeft); setTotpErr(''); }
      } catch (e) { if (alive) setTotpErr((e as Error).message); }
    };
    tick();
    const iv = window.setInterval(tick, 1000);
    return () => { alive = false; window.clearInterval(iv); };
  }, [s, totpSecret]);
  // HTTP client state
  const [httpMethod, setHttpMethod] = useState('GET');
  const [httpUrl, setHttpUrl] = useState('https://api.github.com/repos/gogibeta/zeropdfs');
  const [httpHeaders, setHttpHeaders] = useState('');
  const [httpBody, setHttpBody] = useState('');
  const [httpResult, setHttpResult] = useState('');
  const [httpBusy, setHttpBusy] = useState(false);
  // JS playground state
  const [jsCode, setJsCode] = useState('const nums = [1, 2, 3, 4, 5];\nconsole.log("sum:", nums.reduce((a, b) => a + b, 0));\nconsole.log("doubled:", nums.map((n) => n * 2));');
  const [jsOut, setJsOut] = useState('');
  // HTML playground state
  const [htmlCode, setHtmlCode] = useState('<h1 style="color:#4f46e5">Hello from ZeroPDF</h1>\n<p>Edit this HTML and see it live.</p>');
  // Batch rename state
  const [renameFind, setRenameFind] = useState('');
  const [renameReplace, setRenameReplace] = useState('');
  const [renamePrefix, setRenamePrefix] = useState('');
  const [renameSuffix, setRenameSuffix] = useState('');
  const batchRenameOwner = useRef<BatchRenameDownloadOwner>({ inputGeneration: 0, exportGeneration: 0, retireReady: null });
  useEffect(() => {
    if (s !== 'batch-rename') return;
    const owner = batchRenameOwner.current;
    return () => invalidateBatchRenameInputs(owner);
  }, [s]);
  // CSV tool options
  const [csvCol, setCsvCol] = useState('');
  const [csvDir, setCsvDir] = useState<'asc' | 'desc'>('asc');
  const [csvFilter, setCsvFilter] = useState('');
  const [csvCols, setCsvCols] = useState('');
  const [csvSep, setCsvSep] = useState(' ');
  const [csvNewName, setCsvNewName] = useState('combined');
  const [csvSplitSep, setCsvSplitSep] = useState(',');
  const [chartSvg, setChartSvg] = useState('');
  // Misc tool options
  const [uniMode, setUniMode] = useState<'escapes' | 'upoints' | 'utf8hex' | 'html'>('escapes');
  const [utmSource, setUtmSource] = useState('newsletter');
  const [utmMedium, setUtmMedium] = useState('email');
  const [utmCampaign, setUtmCampaign] = useState('launch');
  const [rotMode, setRotMode] = useState<'rot13' | 'rot47' | 'reverse' | 'atbash'>('rot13');
  const [listMode, setListMode] = useState<'lines-to-csv' | 'lines-to-json' | 'lines-to-bullets' | 'csv-to-lines' | 'json-to-lines' | 'sort-unique' | 'numbered'>('lines-to-csv');
  const [etaDist, setEtaDist] = useState('120');
  const [etaSpeed, setEtaSpeed] = useState('60');
  const [etaStart, setEtaStart] = useState('');
  // File Hash state (batch 99)
  const [hashMode99, setHashMode99] = useState<'file' | 'text'>('file');
  const [hashText99, setHashText99] = useState('hello');
  const [hashRows99, setHashRows99] = useState<Array<{ label: string; hex: string }>>([]);
  const [hashSource99, setHashSource99] = useState('');
  const [hashFormat99, setHashFormat99] = useState<'hex' | 'base64'>('hex');
  const [hashUpper99, setHashUpper99] = useState(false);
  const [hmacKey99, setHmacKey99] = useState('');
  const [hmacAlgo99, setHmacAlgo99] = useState<'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'>('SHA-256');
  const [expectedHash99, setExpectedHash99] = useState('');
  const [copiedHash99, setCopiedHash99] = useState('');
  const hashBytesRef99 = useRef<Uint8Array | null>(null);
  const computeHashes99 = async (bytes: Uint8Array, source: string) => {
    hashBytesRef99.current = bytes;
    const rows = [
      { label: 'MD5', hex: md5Hex(bytes) },
      { label: 'SHA-1', hex: await shaHex('SHA-1', bytes) },
      { label: 'SHA-256', hex: await shaHex('SHA-256', bytes) },
      { label: 'SHA-384', hex: await shaHex('SHA-384', bytes) },
      { label: 'SHA-512', hex: await shaHex('SHA-512', bytes) },
    ];
    if (hmacKey99) rows.push({ label: `HMAC-${hmacAlgo99}`, hex: await hmacHex99(hmacAlgo99, hmacKey99, bytes) });
    setHashRows99(rows);
    setHashSource99(source);
  };

  // Reference / Interactive system tools
  if (s === 'http-status' || s === 'http-headers-reference' || s === 'mime-lookup' || s === 'ascii-table' || s === 'git-commands' || s === 'regex-library') {
    const rows =
      s === 'http-status' ? HTTP_STATUS.map(([c, t]) => `${c} — ${t}`)
      : s === 'git-commands' ? ['git status', 'git switch -c feat/name', 'git add -p', 'git commit -m "feat: ..."', 'git rebase -i HEAD~3', 'git reflog', 'git stash pop']
      : s === 'http-headers-reference' ? [
          'Content-Type — media type of the body (text/html, application/json)',
          'Content-Length — body size in bytes',
          'Content-Encoding — gzip, br, deflate',
          'Authorization — credentials (Bearer <token>, Basic <base64>)',
          'Accept — media types the client understands',
          'Accept-Language — preferred languages (en-US, en;q=0.9)',
          'Accept-Encoding — gzip, deflate, br',
          'User-Agent — client software identification',
          'Cache-Control — no-cache, no-store, max-age=3600',
          'ETag — entity tag for conditional requests',
          'If-None-Match — conditional GET with an ETag',
          'If-Modified-Since — conditional GET by date',
          'Last-Modified — when the resource last changed',
          'Location — redirect target (3xx)',
          'Set-Cookie — server sets a cookie',
          'Cookie — client sends cookies',
          'Origin — request origin (CORS)',
          'Access-Control-Allow-Origin — CORS: allowed origins',
          'Access-Control-Allow-Methods — CORS: allowed methods',
          'Access-Control-Allow-Headers — CORS: allowed headers',
          'Content-Security-Policy — allowed sources (XSS mitigation)',
          'Strict-Transport-Security — force HTTPS (HSTS)',
          'X-Content-Type-Options — nosniff',
          'X-Frame-Options — DENY / SAMEORIGIN (clickjacking)',
          'Referrer-Policy — how much referrer to send',
          'Host — target host (required in HTTP/1.1)',
          'Connection — keep-alive / close',
          'Range — request part of a resource (bytes=0-1023)',
          'Content-Range — which part is returned (bytes 0-1023/4096)',
          'WWW-Authenticate — auth challenge (Basic realm=…)',
          'Retry-After — seconds to wait after 429/503',
          'Server — server software identification',
          'Date — when the message was generated',
          'Vary — which headers affect caching (Accept-Encoding)',
          'Transfer-Encoding — chunked',
          'Upgrade — switch protocol (websocket)',
          'X-Request-ID — request correlation ID',
          'X-RateLimit-Limit / X-RateLimit-Remaining — API rate limits',
        ]
      : s === 'regex-library' ? ['Email: \\b[\\w.%+-]+@[\\w.-]+\\.[A-Za-z]{2,}\\b', 'URL: https?://[^\\s]+', 'IPv4: \\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', 'UUID: [0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}', 'Date (YYYY-MM-DD): \\b\\d{4}-\\d{2}-\\d{2}\\b', 'Time (HH:MM): \\b([01]\\d|2[0-3]):[0-5]\\d\\b', 'Hex color: #[0-9a-fA-F]{6}\\b', 'Phone (US): \\(?\\d{3}\\)?[-. ]?\\d{3}[-. ]?\\d{4}', 'Slug: ^[a-z0-9]+(?:-[a-z0-9]+)*$', 'HTML tag: <([a-z]+)([^>]+)?>', 'Whitespace run: \\s+', 'Word boundary word: \\b\\w+\\b', 'Semver: \\bv?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\b', 'IP:port: \\b(?:\\d{1,3}\\.){3}\\d{1,3}:\\d+\\b', 'Markdown link: \\[([^\\]]+)\\]\\(([^)]+)\\)', 'Credit card (13-19 digits): \\b\\d{13,19}\\b']
      : s === 'mime-lookup' ? ['.pdf → application/pdf', '.png → image/png', '.jpg/.jpeg → image/jpeg', '.gif → image/gif', '.webp → image/webp', '.avif → image/avif', '.svg → image/svg+xml', '.ico → image/x-icon', '.bmp → image/bmp', '.tiff → image/tiff', '.json → application/json', '.xml → application/xml', '.html → text/html', '.css → text/css', '.js → text/javascript', '.mjs → text/javascript', '.ts → video/mp2t', '.wasm → application/wasm', '.zip → application/zip', '.tar → application/x-tar', '.gz → application/gzip', '.7z → application/x-7z-compressed', '.rar → application/vnd.rar', '.mp3 → audio/mpeg', '.wav → audio/wav', '.ogg → audio/ogg', '.m4a → audio/mp4', '.flac → audio/flac', '.mp4 → video/mp4', '.webm → video/webm', '.mov → video/quicktime', '.avi → video/x-msvideo', '.mkv → video/x-matroska', '.csv → text/csv', '.txt → text/plain', '.md → text/markdown', '.rtf → application/rtf', '.doc → application/msword', '.docx → application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.xls → application/vnd.ms-excel', '.xlsx → application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.ppt → application/vnd.ms-powerpoint', '.pptx → application/vnd.openxmlformats-officedocument.presentationml.presentation', '.epub → application/epub+zip', '.sqlite/.db → application/vnd.sqlite3', '.parquet → application/vnd.apache.parquet', '.ttf → font/ttf', '.otf → font/otf', '.woff → font/woff', '.woff2 → font/woff2', '.yaml/.yml → application/yaml', '.toml → application/toml', '.sh → application/x-sh', '.py → text/x-python', '.java → text/x-java-source', '.c → text/x-c', '.cpp → text/x-c++', '.rs → text/rust', '.go → text/x-go', '.php → application/x-httpd-php', '.exe → application/vnd.microsoft.portable-executable', '.apk → application/vnd.android.package-archive', '.dmg → application/x-apple-diskimage']
      : Array.from({ length: 95 }, (_, i) => `${i + 32} (0x${(i + 32).toString(16).toUpperCase()}) → ${String.fromCharCode(i + 32)}`);
    return (
      <div className="space-y-3 text-xs">
        <input value={input2} onChange={(e) => setInput2(e.target.value)} placeholder="Filter..." className="input-field" />
        <div className="grid gap-1.5 sm:grid-cols-2 md:grid-cols-3 font-mono max-h-96 overflow-auto">
          {rows.filter((r) => r.toLowerCase().includes(input2.toLowerCase())).map((r) => (
            <button key={r} type="button" onClick={() => { navigator.clipboard.writeText(s === 'regex-library' ? r.split(': ').slice(1).join(': ') : r); setCopied(true); setTimeout(() => setCopied(false), 1200); }} className="rounded-lg border border-neutral-200 dark:border-neutral-800 px-2.5 py-1.5 text-left hover:border-indigo-400" title="Click to copy">{r}</button>
          ))}
        </div>
        {copied && <div className="text-emerald-600 font-semibold">Copied!</div>}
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
          <>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={() => { navigator.clipboard.writeText(`User-Agent: ${navigator.userAgent}\nLanguage: ${navigator.language}\nPlatform: ${navigator.platform}\nCores: ${navigator.hardwareConcurrency || 'n/a'}\nScreen: ${window.screen.width}x${window.screen.height} (DPR ${window.devicePixelRatio})\nViewport: ${window.innerWidth}x${window.innerHeight}\nOnline: ${navigator.onLine}`); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>{copied ? 'Copied!' : 'Copy'}</button>
            {s === 'user-agent' && <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([navigator.userAgent], { type: 'text/plain' }), 'user-agent.txt')}>Download</button>}
          </div>
          <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap">
{`User-Agent: ${navigator.userAgent}
Language: ${navigator.language}
Platform: ${navigator.platform}
Cores: ${navigator.hardwareConcurrency || 'n/a'}
Screen: ${window.screen.width}x${window.screen.height} (DPR ${window.devicePixelRatio})
Viewport: ${window.innerWidth}x${window.innerHeight}
Online: ${navigator.onLine}`}
          </pre>
          </>
        )}
      </div>
    );
  }

  // TOTP — real RFC 6238 codes from a base32 secret, ticking live.
  // (Was: the password generator branch, which produced random passwords.)
  if (s === 'totp-generator') {
    const totpCode = totpCodeVal;
    const newSecret = () => {
      const bytes = crypto.getRandomValues(new Uint8Array(10));
      setTotpSecret(base32Encode(bytes).replace(/=+$/, ''));
    };
    return (
      <div className="space-y-3 text-xs">
        <label className="block space-y-1"><span className="font-semibold">Base32 secret</span>
          <input value={totpSecret} onChange={(e) => setTotpSecret(e.currentTarget.value.toUpperCase().replace(/\s/g, ''))} className="input-field font-mono" placeholder="JBSWY3DPEHPK3PXP" />
        </label>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={newSecret}>Generate random secret</button>
          {totpCode && <button type="button" className="btn-secondary" onClick={() => navigator.clipboard.writeText(totpCode)}>Copy code</button>}
        </div>
        {totpErr && <div className="text-red-600">{totpErr}</div>}
        {totpCode && (
          <div className="rounded-xl border p-4 text-center">
            <div className="font-mono text-3xl font-bold tracking-widest">{totpCode.slice(0, 3)} {totpCode.slice(3)}</div>
            <div className="text-neutral-500 mt-1">6-digit TOTP · refreshes in {totpLeft}s (30s window)</div>
            <div className="h-1.5 rounded bg-neutral-200 dark:bg-neutral-800 mt-3 overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${(totpLeft / 30) * 100}%` }} /></div>
            <div className="text-neutral-500 mt-2">Works with Google/Microsoft Authenticator — add this secret as a manual entry. Secret never leaves your browser.</div>
          </div>
        )}
      </div>
    );
  }

  // AES-256-GCM text & file encrypt / decrypt (dedicated revision-owned P0 components).
  if (s === 'encrypt-text' || s === 'decrypt-text') return <TextCryptoTool initialMode={s === 'encrypt-text' ? 'encrypt' : 'decrypt'} />;
  if (s === 'encrypt-file' || s === 'decrypt-file') return <FileCryptoTool initialMode={s === 'decrypt-file' ? 'decrypt' : 'encrypt'} />;

  if (s === 'password-generator') return <PasswordGeneratorTool />;
  if (s === 'pin-generator') return <PinGeneratorTool />;
  if (s === 'passphrase-generator') return <PassphraseGeneratorTool />;
  if (s === 'secret-generator') return <SecretGeneratorTool />;

  // Crypto / Password / UUID / Keys / Random / Dice
  if (s.includes('password') || s.includes('passphrase') || s.includes('pin-generator') || s.includes('secret-') || s.includes('uuid') || s.includes('nanoid') || s.startsWith('random-') || s === 'dice-roller' || s.includes('key-generator') || s === 'key-pair-generator' || s === 'totp-generator' || s === 'hash-generator') {
    const gen = async () => {
      setError('');
      try {
        if (s === 'dice-roller') setOutput(`Rolled 2d6: ${1 + Math.floor(Math.random() * 6)} + ${1 + Math.floor(Math.random() * 6)}`);
        else if (s === 'uuid-generator') setOutput(Array.from({ length: 5 }, () => crypto.randomUUID()).join('\n'));
        else if (s === 'nanoid-generator') setOutput(Array.from({ length: 5 }, () => generateNanoId(21)).join('\n'));
        else if (s === 'random-color') setOutput('#' + Array.from(crypto.getRandomValues(new Uint8Array(3))).map((b) => b.toString(16).padStart(2, '0')).join(''));
        else if (s === 'random-hex') setOutput(Array.from(crypto.getRandomValues(new Uint8Array(32))).map((b) => b.toString(16).padStart(2, '0')).join(''));
        else if (s === 'random-base64') setOutput(btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))));
        else if (s === 'random-number') setOutput(String(Math.floor(Math.random() * 1000000)));
        else if (s === 'random-name') setOutput(randomNames(5));
        else if (s === 'random-picker') {
          const items = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
          if (!items.length) throw new Error('Enter one item per line, then Generate to pick.');
          setOutput(items[Math.floor(Math.random() * items.length)]);
        }
        else if (s === 'rsa-key-generator' || s === 'ssh-key-generator' || s === 'key-pair-generator') {
          const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
          const pub = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('spki', kp.publicKey))));
          const priv = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey))));
          setOutput(`-----BEGIN PUBLIC KEY-----\n${pub}\n-----END PUBLIC KEY-----\n\n-----BEGIN PRIVATE KEY-----\n${priv}\n-----END PRIVATE KEY-----`);
        } else if (s === 'hash-generator') {
          const bytes = new TextEncoder().encode(input);
          setOutput(`SHA-256: ${await shaHex('SHA-256', bytes)}\nSHA-512: ${await shaHex('SHA-512', bytes)}\nSHA-1:   ${await shaHex('SHA-1', bytes)}\nMD5:     ${md5Hex(bytes)}`);
        } else {
          if (!Number.isInteger(pwLen) || pwLen < 4 || pwLen > 128) {
            throw new Error('Length must be a whole number between 4 and 128.');
          }
          if (!pwUpper && !pwLower && !pwDigits && !pwSymbols) {
            throw new Error('Select at least one character set (A–Z, a–z, 0–9, or symbols).');
          }
          setOutput(Array.from({ length: 5 }, () => generateSecurePassword(pwLen, { upper: pwUpper, lower: pwLower, digits: pwDigits, symbols: pwSymbols })).join('\n'));
        }
      } catch (e) { setOutput(''); setError(e instanceof Error && e.message ? e.message : 'Generation failed — please verify browser Web Crypto support and inputs.'); }
    };
    return (
      <div className="space-y-3 text-xs">
        {s === 'hash-generator' && <textarea rows={4} value={input} onChange={(e) => setInput(e.target.value)} className="input-field font-mono" />}
        {(s === 'random-string' || s.includes('password') || s.includes('passphrase')) && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
            <label>Length <input type="number" min={4} max={128} step={1} value={Number.isFinite(pwLen) ? pwLen : ''} onChange={(e) => { const raw = e.target.value.trim(); setPwLen(raw === '' ? Number.NaN : Number(raw)); }} className="input-field w-20 ml-1" /></label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={pwUpper} onChange={(e) => setPwUpper(e.target.checked)} /> A–Z</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={pwLower} onChange={(e) => setPwLower(e.target.checked)} /> a–z</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={pwDigits} onChange={(e) => setPwDigits(e.target.checked)} /> 0–9</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={pwSymbols} onChange={(e) => setPwSymbols(e.target.checked)} /> Symbols</label>
          </div>
        )}
        {(s === 'random-picker') && <textarea rows={5} value={input} onChange={(e) => setInput(e.target.value)} placeholder={'One item per line:\nAlice\nBob\nCarol'} className="input-field font-mono" />}
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={gen}>Generate ({tool.name})</button>
          {output && <button type="button" className="btn-secondary" onClick={() => { navigator.clipboard.writeText(output); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>{copied ? 'Copied!' : 'Copy'}</button>}
        </div>
        {error && <div role="alert" className="text-red-600">{error}</div>}
        {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap break-all max-h-80 overflow-auto">{output}</pre>}
      </div>
    );
  }

  // File Hash (batch 99): MD5/SHA-1/256/384/512 + optional HMAC, Hex or
  // Base64 output, uppercase toggle, expected-hash verify, per-hash copy,
  // and a text-input mode. Dedicated branch — must precede the generic
  // file-* handler below, which only printed a plain-text report.
  if (s === 'file-hash') {
    const expectedClean = expectedHash99.trim().replace(/[\s:]/g, '').toLowerCase();
    const matched = expectedClean
      ? hashRows99.find((r) => r.hex.toLowerCase() === expectedClean || hashDisplay99(r.hex, 'base64', false).toLowerCase() === expectedClean)
      : undefined;
    return (
      <div className="space-y-4 text-xs">
        <div className="flex gap-2" role="tablist" aria-label="Hash input mode">
          <button type="button" onClick={() => setHashMode99('file')} className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm ${hashMode99 === 'file' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Hash a file</button>
          <button type="button" onClick={() => setHashMode99('text')} className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm ${hashMode99 === 'text' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Hash text</button>
        </div>
        {hashMode99 === 'file' ? (
          <DropZone accept="*/*" files={files} label="Drop a file to hash"
            onFiles={async (fs) => {
              setFiles(fs); setError('');
              if (!fs[0]) return;
              const bytes = new Uint8Array(await fs[0].arrayBuffer());
              const sig = detectMagicBytes(bytes);
              await computeHashes99(bytes, `${fs[0].name} · ${formatBytes(bytes.byteLength)} · ${sig.type} (${sig.mime}) · entropy ${shannonEntropy(bytes).toFixed(4)} bits/byte`);
            }} />
        ) : (
          <div className="space-y-2">
            <label className="block text-sm font-medium" htmlFor="hash-text-99">Text to hash (UTF-8)</label>
            <textarea id="hash-text-99" rows={4} value={hashText99} onChange={(e) => setHashText99(e.currentTarget.value)} className="input-field font-mono" placeholder="Type or paste text…" />
            <button type="button" className="btn-primary min-h-[44px]" onClick={async () => {
              setError('');
              const bytes = new TextEncoder().encode(hashText99);
              await computeHashes99(bytes, `Text input · ${bytes.byteLength} byte(s) UTF-8`);
            }}>Hash text</button>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="hmac-key-99">HMAC key (optional)</label>
            <input id="hmac-key-99" value={hmacKey99} onChange={(e) => setHmacKey99(e.currentTarget.value)} placeholder="Leave empty for plain hashes" className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="hmac-algo-99">HMAC algorithm</label>
            <select id="hmac-algo-99" value={hmacAlgo99} onChange={(e) => setHmacAlgo99(e.currentTarget.value as typeof hmacAlgo99)} className="input-field min-h-[44px]">
              <option value="SHA-256">HMAC-SHA-256</option>
              <option value="SHA-384">HMAC-SHA-384</option>
              <option value="SHA-512">HMAC-SHA-512</option>
              <option value="SHA-1">HMAC-SHA-1</option>
            </select>
          </div>
        </div>
        {hmacKey99 && hashBytesRef99.current && (
          <button type="button" className="btn-secondary min-h-[44px]" onClick={async () => { if (hashBytesRef99.current) await computeHashes99(hashBytesRef99.current, hashSource99); }}>
            Recompute with HMAC-{hmacAlgo99}
          </button>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">Output:</span>
          <button type="button" onClick={() => setHashFormat99('hex')} className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm ${hashFormat99 === 'hex' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Hex</button>
          <button type="button" onClick={() => setHashFormat99('base64')} className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm ${hashFormat99 === 'base64' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Base64</button>
          <label className="ml-2 flex min-h-[44px] items-center gap-2 text-sm">
            <input type="checkbox" checked={hashUpper99} disabled={hashFormat99 === 'base64'} onChange={(e) => setHashUpper99(e.currentTarget.checked)} />
            Uppercase hex
          </label>
        </div>
        {error && <div className="text-red-600">{error}</div>}
        {hashRows99.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm text-neutral-500">{hashSource99}</div>
            {hashRows99.map((r) => {
              const shown = hashDisplay99(r.hex, hashFormat99, hashUpper99);
              return (
                <div key={r.label} className="flex items-start gap-2 rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{r.label}</div>
                    <div className="break-all font-mono text-xs">{shown}</div>
                  </div>
                  <button type="button" aria-label={`Copy ${r.label} hash`} className="btn-secondary min-h-[44px] shrink-0 px-3"
                    onClick={() => { navigator.clipboard.writeText(shown); setCopiedHash99(r.label); setTimeout(() => setCopiedHash99(''), 1500); }}>
                    {copiedHash99 === r.label ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              );
            })}
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="expected-hash-99">Verify against an expected hash</label>
              <input id="expected-hash-99" value={expectedHash99} onChange={(e) => setExpectedHash99(e.currentTarget.value)}
                placeholder="Paste the expected MD5 / SHA / HMAC hash (hex or Base64)" className="input-field font-mono" />
              {expectedClean && (
                matched
                  ? <div className="mt-2 rounded-lg border border-green-600 p-3 text-sm font-semibold text-green-700 dark:text-green-400">✓ Match — this is the {matched.label} hash. The {hashMode99 === 'file' ? 'file' : 'text'} is exactly what the expected hash was made from.</div>
                  : <div className="mt-2 rounded-lg border border-red-600 p-3 text-sm font-semibold text-red-700 dark:text-red-400">✗ No match — none of the hashes above equals the expected hash. The {hashMode99 === 'file' ? 'file' : 'text'} differs, or the expected hash uses another algorithm/key.</div>
              )}
            </div>
          </div>
        )}
        <p className="text-neutral-500">MD5 and SHA-1 are shown for checksum compatibility only — use SHA-256 or stronger (or HMAC with a secret key) for anything security-related. Everything is computed on your device; nothing is uploaded.</p>
      </div>
    );
  }

  // File / ZIP / Hash / Encrypt-File / Decrypt-File tools.
  // NOTE (batch 32): batch-rename, file-compare and folder-inspector have
  // their own dedicated branches below — they must NOT match here. The old
  // condition caught them first (file-compare via startsWith('file-')),
  // so the dedicated UIs never mounted and the pages showed only the
  // generic file-analysis report.
  if ((s.startsWith('file-') && s !== 'file-compare') || s.startsWith('zip-') || s === 'duplicate-files' || s === 'hex-viewer' || s === 'encrypt-file' || s === 'decrypt-file') {
    return (
      <div className="space-y-4 text-xs">
        {(s === 'encrypt-file' || s === 'decrypt-file') && (
          <>
            <div className="flex gap-2">
              <button type="button" onClick={() => setCryptoMode('encrypt')} className={`rounded-lg border px-3 py-1.5 ${cryptoMode === 'encrypt' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Encrypt</button>
              <button type="button" onClick={() => setCryptoMode('decrypt')} className={`rounded-lg border px-3 py-1.5 ${cryptoMode === 'decrypt' ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>Decrypt</button>
            </div>
            <input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="AES-256 Passphrase" className="input-field max-w-md" />
            <div className="text-neutral-500">Drop a file to {cryptoMode === 'encrypt' ? 'encrypt it (AES-256-GCM, .enc download)' : 'decrypt a .enc made by this tool (same passphrase)'} — or encrypt a file here first, then switch to Decrypt for the round-trip.</div>
          </>
        )}
        <DropZone
          multiple={s.startsWith('zip-') || s === 'duplicate-files' || s === 'file-compare' || s === 'batch-rename'}
          accept="*/*"
          files={files}
          onFiles={async (fs) => {
            setFiles(fs);
            setError('');
            if (!fs[0]) return;
            if (s === 'encrypt-file' || s === 'decrypt-file') {
              if (!secretRef.current) { setError('Enter a passphrase first.'); return; }
              try {
                const bytes = new Uint8Array(await fs[0].arrayBuffer());
                if (cryptoModeRef.current === 'encrypt') {
                  const packed = await aesEncryptBytes(bytes, secretRef.current);
                  downloadBlob(new Blob([packed.buffer as ArrayBuffer], { type: 'application/octet-stream' }), `${fs[0].name}.enc`);
                  setOutput(`Encrypted ${fs[0].name} (${formatBytes(bytes.byteLength)}) → ${fs[0].name}.enc (${formatBytes(packed.length)}). AES-256-GCM, PBKDF2 100k. Decrypt it with Decrypt File (same passphrase).`);
                } else {
                  const plain = await aesDecryptBytes(bytes, secretRef.current);
                  const name = fs[0].name.replace(/\.enc$/i, '') || 'decrypted.bin';
                  downloadBlob(new Blob([plain.buffer as ArrayBuffer], { type: 'application/octet-stream' }), name);
                  setOutput(`Decrypted ${fs[0].name} (${formatBytes(bytes.byteLength)}) → ${name} (${formatBytes(plain.length)}).`);
                }
              } catch (e) { setError(`Decryption failed: ${(e as Error).message} — wrong passphrase or not an encrypted file from this tool.`); }
              return;
            }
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
              const names = Object.keys(z.files).filter((n) => !z.files[n].dir);
              const entries = await Promise.all(names.map(async (n) => ({ name: n, blob: await z.files[n].async('blob') })));
              setZipEntries(entries);
              setOutput(`ZIP contents (${names.length} file(s), ${formatBytes(bytes.byteLength)}):\n${names.join('\n')}`);
            } else {
              const sig = detectMagicBytes(bytes);
              const ent = shannonEntropy(bytes);
              const sha256 = await shaHex('SHA-256', bytes);
              // File Hash shows the full set; other file-* tools keep the short output.
              const extra = s === 'file-hash'
                ? `\nSHA-512: ${await shaHex('SHA-512', bytes)}\nSHA-1: ${await shaHex('SHA-1', bytes)}`
                : '';
              setOutput(`File: ${fs[0].name}\nSize: ${formatBytes(bytes.byteLength)}\nType: ${sig.type} (${sig.mime})\nMagic: ${sig.hexHeader}\nEntropy: ${ent.toFixed(4)} bits/byte\nSHA-256: ${sha256}${extra}\nMD5: ${md5Hex(bytes)}`);
            }
          }}
          label={`Drop file(s) for ${tool.name}`}
        />
        {s.startsWith('zip-') && files.length > 0 && zipEntries.length === 0 && (
          <button type="button" className="btn-primary" onClick={async () => {
            const z = new JSZip();
            for (const f of files) z.file(f.name, await f.arrayBuffer());
            downloadBlob(await z.generateAsync({ type: 'blob' }), 'zeropdf_archive.zip');
          }}>Create ZIP from {files.length} File(s)</button>
        )}
        {zipEntries.length > 0 && (
          <div className="space-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
            <div className="font-semibold">Extract files ({zipEntries.length}) — click Download to save one, or extract them all at once.</div>
            {zipEntries.map((e) => (
              <div key={e.name} className="flex items-center justify-between gap-2">
                <span className="font-mono break-all">{e.name} ({formatBytes(e.blob.size)})</span>
                <button type="button" className="btn-secondary !py-1 shrink-0" onClick={() => downloadBlob(e.blob, e.name)}>Download</button>
              </div>
            ))}
            <button type="button" className="btn-primary" onClick={async () => {
              const z = new JSZip();
              for (const e of zipEntries) z.file(e.name, e.blob);
              downloadBlob(await z.generateAsync({ type: 'blob' }), 'extracted-files.zip');
            }}>Extract all as ZIP</button>
          </div>
        )}
        {error && <div className="text-red-600">{error}</div>}
        {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap break-all max-h-80 overflow-auto">{output}</pre>}
      </div>
    );
  }

  // HTTP Client — real fetch with method/URL/headers/body (was: no fields at all).
  if (s === 'http-client') {
    const send = async () => {
      setError('');
      setHttpResult('');
      const trimmedUrl = httpUrl.trim();
      if (!trimmedUrl) { setError('Enter a URL.'); return; }
      let parsedUrl: URL;
      try { parsedUrl = new URL(trimmedUrl); } catch { setError('Enter a valid http:// or https:// URL.'); return; }
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        setError(`Unsupported URL scheme "${parsedUrl.protocol}" — only http:// and https:// are allowed.`);
        return;
      }
      setHttpBusy(true);
      try {
        const headers: Record<string, string> = {};
        httpHeaders.split(/\r?\n/).forEach((l) => {
          const idx = l.indexOf(':');
          if (idx > 0) headers[l.slice(0, idx).trim()] = l.slice(idx + 1).trim();
        });
        const res = await fetch(httpUrl.trim(), { method: httpMethod, headers, body: ['GET', 'HEAD'].includes(httpMethod) ? undefined : httpBody || undefined });
        const text = await res.text();
        const hdrs = Array.from(res.headers.entries()).map(([k, v]) => `${k}: ${v}`).join('\n');
        setHttpResult(`HTTP ${res.status} ${res.statusText}\nURL: ${res.url}\n\nHeaders:\n${hdrs}\n\nBody (${text.length} chars):\n${text.slice(0, 8000)}`);
      } catch (e) {
        setHttpResult(`Request failed: ${(e as Error).message}\n\nNote: browsers block cross-origin requests unless the server sends CORS headers (Access-Control-Allow-Origin). Same-origin and CORS-enabled APIs work; most public sites will refuse — that is the browser's security model, not a tool bug.`);
      }
      setHttpBusy(false);
    };
    return (
      <div className="space-y-3 text-xs">
        <div className="flex gap-2">
          <select value={httpMethod} onChange={(e) => setHttpMethod(e.currentTarget.value)} className="input-field w-28">
            {['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].map((m) => <option key={m}>{m}</option>)}
          </select>
          <input value={httpUrl} onChange={(e) => setHttpUrl(e.currentTarget.value)} placeholder="https://api.example.com/…" className="input-field font-mono flex-1" />
        </div>
        <textarea rows={3} value={httpHeaders} onChange={(e) => setHttpHeaders(e.currentTarget.value)} placeholder={'Headers, one per line:\nAuthorization: Bearer …\nContent-Type: application/json'} className="input-field font-mono" />
        <textarea rows={4} value={httpBody} onChange={(e) => setHttpBody(e.currentTarget.value)} placeholder='Request body (JSON, …)' className="input-field font-mono" />
        <button type="button" disabled={httpBusy} className="btn-primary" onClick={send}>{httpBusy ? 'Sending…' : 'Send request'}</button>
        {error && <div className="text-red-600">{error}</div>}
        {httpResult && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap break-all max-h-96 overflow-auto">{httpResult}</pre>}
      </div>
    );
  }

  // JavaScript Playground — actually runs the code (was: never executed).
  // The user's own code, in their own browser, with console captured.
  if (s === 'javascript-playground') {
    const runJs = () => {
      const logs: string[] = [];
      const fakeConsole = { log: (...a: unknown[]) => logs.push(a.map((x) => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')), error: (...a: unknown[]) => logs.push('ERROR: ' + a.map(String).join(' ')), warn: (...a: unknown[]) => logs.push('WARN: ' + a.map(String).join(' ')), info: (...a: unknown[]) => logs.push(a.map(String).join(' ')) };
      try {
        const fn = new Function('console', jsCode);
        const ret = fn(fakeConsole);
        if (ret !== undefined) logs.push(`→ ${typeof ret === 'object' ? JSON.stringify(ret) : String(ret)}`);
        setJsOut(logs.length ? logs.join('\n') : '(Ran with no output.)');
        setError('');
      } catch (e) { setError((e as Error).message); setJsOut(''); }
    };
    return (
      <div className="space-y-3 text-xs">
        <textarea rows={10} value={jsCode} onChange={(e) => setJsCode(e.currentTarget.value)} className="input-field font-mono" spellCheck={false} />
        <button type="button" className="btn-primary" onClick={runJs}>Run JavaScript</button>
        {error && <div className="text-red-600">{error}</div>}
        {jsOut && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap max-h-80 overflow-auto">{jsOut}</pre>}
        <div className="text-neutral-500">Runs locally in your browser (no server, no eval of remote code). console.log / console.error are captured above.</div>
      </div>
    );
  }

  // HTML Playground — live preview (was: no preview at all).
  if (s === 'html-playground') {
    return (
      <div className="grid gap-3 md:grid-cols-2 text-xs">
        <textarea rows={14} value={htmlCode} onChange={(e) => setHtmlCode(e.currentTarget.value)} className="input-field font-mono" spellCheck={false} />
        <iframe title="HTML preview" sandbox="allow-scripts" srcDoc={htmlCode} className="w-full min-h-[320px] rounded-xl border bg-white" />
      </div>
    );
  }

  // Batch Rename — preview and export use the same exact paths.
  if (s === 'batch-rename') {
    const owner = batchRenameOwner.current;
    const inputGeneration = owner.inputGeneration;
    const onRenameInputsChange = () => {
      invalidateBatchRenameInputs(owner);
      setError('');
    };
    const planned = planBatchRename(files.map((f) => f.name), {
      find: renameFind, replace: renameReplace, prefix: renamePrefix, suffix: renameSuffix,
    });
    return (
      <div className="space-y-3 text-xs">
        <DropZone multiple accept="*/*" files={files} onFiles={(next) => { onRenameInputsChange(); setFiles(next); }} label="Drop files to rename" />
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={renameFind} onChange={(e) => { onRenameInputsChange(); setRenameFind(e.currentTarget.value); }} placeholder="Find text (empty = keep name)" className="input-field" />
          <input value={renameReplace} onChange={(e) => { onRenameInputsChange(); setRenameReplace(e.currentTarget.value); }} placeholder="Replace with" className="input-field" />
          <input value={renamePrefix} onChange={(e) => { onRenameInputsChange(); setRenamePrefix(e.currentTarget.value); }} placeholder="Prefix (optional)" className="input-field" />
          <input value={renameSuffix} onChange={(e) => { onRenameInputsChange(); setRenameSuffix(e.currentTarget.value); }} placeholder="Suffix (optional)" className="input-field" />
        </div>
        {files.length > 0 && (
          <>
            {planned.invalidIndex >= 0 ? (
              <p role="alert">The result for {files[planned.invalidIndex].name} is not a valid file path. Keep a file name and use forward slashes between folders.</p>
            ) : (
              <>
                {planned.collisions > 0 && (
                  <p role="status">Added a number to {planned.collisions} matching {planned.collisions === 1 ? 'name' : 'names'} to keep every file. The ZIP will use the names shown below.</p>
                )}
                <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap max-h-64 overflow-auto">{files.map((f, i) => f.name + '  →  ' + planned.names[i]).join('\n')}</pre>
              </>
            )}
            <button type="button" disabled={planned.invalidIndex >= 0} className="btn-primary" onClick={async () => {
              // A replaced selection can still have its previous inline button until paint.
              if (planned.invalidIndex >= 0 || owner.inputGeneration !== inputGeneration) return;
              const exportGeneration = ++owner.exportGeneration;
              const isCurrent = () => owner.inputGeneration === inputGeneration && owner.exportGeneration === exportGeneration;
              setError('');
              try {
                const zip = await buildBatchRenameZip(files, planned.names, isCurrent);
                if (!zip || !isCurrent()) return;
                const retire = downloadBlobWithRevocation(zip, 'renamed-files.zip');
                if (isCurrent()) owner.retireReady = retire;
                else retire(); // An input change during synchronous publication cannot leave this stale record ready.
              } catch (e) {
                if (!isCurrent()) return;
                retireBatchRenameDownload(owner);
                setError(e instanceof Error && e.message ? e.message : 'Could not create the renamed ZIP.');
              }
            }}>Download renamed files as ZIP ({files.length})</button>
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </div>
    );
  }

  // File Compare — hashes + verdict, line diff for text files (was: first file's metadata only).
  if (s === 'file-compare') {
    const compare = async () => {
      setError('');
      if (files.length < 2) { setError('Drop exactly two files to compare.'); return; }
      const [a, b] = files;
      const ab = new Uint8Array(await a.arrayBuffer());
      const bb = new Uint8Array(await b.arrayBuffer());
      const ha = await shaHex('SHA-256', ab);
      const hb = await shaHex('SHA-256', bb);
      const identical = ha === hb;
      let out = `${a.name} (${formatBytes(ab.byteLength)})\nSHA-256: ${ha}\n\n${b.name} (${formatBytes(bb.byteLength)})\nSHA-256: ${hb}\n\nVerdict: ${identical ? 'IDENTICAL — same bytes, same hash.' : 'DIFFERENT — hashes differ.'}`;
      if (!identical) {
        try {
          const ta = new TextDecoder().decode(ab);
          const tb = new TextDecoder().decode(bb);
          if (!ta.includes('\uFFFD') && !tb.includes('\uFFFD')) {
            const parts = diffLines(ta, tb);
            const added = parts.filter((p) => p.added).length;
            const removed = parts.filter((p) => p.removed).length;
            out += `\nText diff: +${added} added chunk(s), -${removed} removed chunk(s).`;
          }
        } catch { /* binary files: hash verdict is enough */ }
      }
      setOutput(out);
    };
    return (
      <div className="space-y-3 text-xs">
        <DropZone multiple accept="*/*" files={files} onFiles={setFiles} label="Drop two files to compare" />
        <button type="button" disabled={files.length < 2} className="btn-primary" onClick={compare}>Compare files</button>
        {error && <div className="text-red-600">{error}</div>}
        {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap break-all">{output}</pre>}
      </div>
    );
  }

  // Folder Inspector — real folder picker (was: single-file metadata only).
  if (s === 'folder-inspector') {
    return (
      <div className="space-y-3 text-xs">
        <input type="file" multiple {...({ webkitdirectory: '' } as Record<string, unknown>)} onChange={(e) => {
          const fs = Array.from(e.currentTarget.files || []);
          setFiles(fs);
          if (!fs.length) return;
          const total = fs.reduce((a, f) => a + f.size, 0);
          const byExt = new Map<string, number>();
          fs.forEach((f) => { const ext = f.name.includes('.') ? f.name.split('.').pop()!.toLowerCase() : '(no ext)'; byExt.set(ext, (byExt.get(ext) || 0) + 1); });
          setOutput(`Folder: ${fs.length} file(s), ${formatBytes(total)} total\n\nBy extension:\n${Array.from(byExt.entries()).sort((a, b) => b[1] - a[1]).map(([e, n]) => `.${e}: ${n}`).join('\n')}\n\nLargest files:\n${[...fs].sort((a, b) => b.size - a.size).slice(0, 10).map((f) => `${formatBytes(f.size)}  ${f.webkitRelativePath || f.name}`).join('\n')}`);
        }} className="input-field" />
        {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap max-h-80 overflow-auto">{output}</pre>}
      </div>
    );
  }

  // CSV Studio — real editable table: load, filter, sort, edit cells,
  // add rows, download. (Was: a read-only text summary from the generic
  // runAction path — "3 rows × 3 columns" with no table or controls.)
  if (s === 'csv-studio') {
    const [studioRows, setStudioRows] = useState<string[][]>([]);
    const [studioFilter, setStudioFilter] = useState('');
    const [sortCol, setSortCol] = useState(-1);
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
    const loadCsv = () => {
      setError('');
      try {
        const rows = parseCsv(input);
        if (!rows.length) throw new Error('No CSV rows found — paste CSV text above first.');
        setStudioRows(rows);
        setSortCol(-1);
      } catch (e) { setError((e as Error).message); }
    };
    const headers = studioRows[0] || [];
    const body = studioRows.slice(1);
    const shownIdx = body
      .map((r, i) => i)
      .filter((i) => !studioFilter || body[i].some((c) => (c || '').toLowerCase().includes(studioFilter.toLowerCase())))
      .sort((a, b) => {
        if (sortCol < 0) return 0;
        const x = body[a][sortCol] || '', y = body[b][sortCol] || '';
        const nx = Number(x), ny = Number(y);
        const cmp = !Number.isNaN(nx) && !Number.isNaN(ny) && x !== '' && y !== '' ? nx - ny : x.localeCompare(y);
        return sortDir === 'asc' ? cmp : -cmp;
      });
    const setCell = (r: number, c: number, v: string) => {
      setStudioRows((rows) => rows.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? v : cell)) : row)));
    };
    return (
      <div className="space-y-3 text-xs">
        <textarea rows={5} value={input} onChange={(e) => setInput(e.target.value)} className="input-field font-mono" placeholder={'Paste CSV here, e.g.:\nid,name,role\n1,Alice,Engineer\n2,Bob,Designer'} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={loadCsv}>Load into table</button>
          {studioRows.length > 0 && (
            <>
              <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([rowsToCsv(studioRows)], { type: 'text/csv' }), 'csv-studio.csv')}>Download CSV</button>
              <button type="button" className="btn-secondary" onClick={() => setStudioRows([...studioRows, Array(headers.length || 1).fill('')])}>Add row</button>
              <button type="button" className="btn-secondary" onClick={() => { setStudioRows([]); setSortCol(-1); }}>Clear table</button>
            </>
          )}
        </div>
        {studioRows.length > 0 && (
          <input value={studioFilter} onChange={(e) => setStudioFilter(e.target.value)} placeholder="Filter: keep rows containing…" className="input-field max-w-md" />
        )}
        {studioRows.length > 0 && (
          <div className="overflow-auto rounded-xl border max-h-96">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  {headers.map((h, ci) => (
                    <th key={ci} className="border-b bg-neutral-50 dark:bg-[#171717] px-2 py-1.5 text-left">
                      <button type="button" className="font-semibold hover:underline" onClick={() => { if (sortCol === ci) setSortDir(sortDir === 'asc' ? 'desc' : 'asc'); else { setSortCol(ci); setSortDir('asc'); } }} title="Click to sort">
                        {h || `(col ${ci + 1})`}{sortCol === ci ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shownIdx.map((bi) => (
                  <tr key={bi}>
                    {body[bi].map((cell, ci) => (
                      <td key={ci} className="border-b px-1 py-1">
                        <input value={cell} onChange={(e) => setCell(bi + 1, ci, e.target.value)} className="w-full bg-transparent px-1 py-0.5 rounded focus:outline-none focus:ring-1 focus:ring-indigo-400" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {studioRows.length > 0 && <div className="text-neutral-500">{body.length} data rows × {headers.length} columns{studioFilter ? ` · ${shownIdx.length} shown after filter` : ''} — click a column header to sort, edit any cell inline.</div>}
        {error && <div className="text-red-600">{error}</div>}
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
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={() => navigator.clipboard.writeText(resText)}>Copy Result</button>
          <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([resText], { type: 'text/plain' }), `${s}-output.txt`)}>Download Result</button>
        </div>
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{resText}</pre>
      </div>
    );
  }

  // Unified fast transformer for JSON, CSV, SQL, JWT, URL, Base64/Hex/HTML, IP/CIDR, Chmod, Git, Mock
  // Every slug below computes real output — nothing echoes input back.
  const isJsonFlattenPair = s === 'json-flatten' || s === 'json-unflatten' || s === 'yaml-json' || s === 'yaml-to-json' || s === 'yaml-formatter' || s === 'yaml-viewer';
  const retireJsonFlattenOutput = () => {
    const rev = jsonFlatRevokeDownloadRef.current;
    jsonFlatRevokeDownloadRef.current = null;
    rev?.();
    jsonFlatResultIdRef.current += 1;
    jsonFlatOutputRef.current = '';
    setJsonFlatResultId(0);
    setOutput('');
  };
  const commitJsonFlattenOutput = (nextOut: string) => {
    const nextId = ++jsonFlatResultIdRef.current;
    jsonFlatOutputRef.current = nextOut;
    setJsonFlatResultId(nextId);
    setOutput(nextOut);
  };

  const runAction = async () => {
    setError('');
    setChartSvg('');
    if (isJsonFlattenPair) retireJsonFlattenOutput();
    try {
      if (s === 'jwt-decoder' || s === 'jwt-inspect') {
        const dec = decodeJwt(input);
        setOutput(JSON.stringify(dec, null, 2));
      } else if (s === 'cron-helper') {
        const next = cronNextRuns(input, 5);
        setOutput(`${cronExplain(input)}\n\nNext 5 runs (local time):\n${next.map((d) => d.toLocaleString()).join('\n')}`);
      } else if (s === 'conventional-commit') {
        const m = input.trim().match(/^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(?:\(([^)]+)\))?[!]?[:\s]+(.+)$/i);
        if (m) {
          const scope = m[2] ? `(${m[2].toLowerCase()})` : '';
          const breaking = /!\s*:/.test(input) || /^BREAKING/i.test(input) ? '!' : '';
          setOutput(`${m[1].toLowerCase()}${scope}${breaking}: ${m[3].trim()}\n\nType: ${m[1].toLowerCase()}${m[2] ? ` · Scope: ${m[2]}` : ''}${breaking ? ' · BREAKING CHANGE' : ''}`);
        } else {
          const words = input.trim().split(/\s+/);
          const type = /^(add|new|create)/i.test(words[0] || '') ? 'feat' : /^(fix|repair|resolve)/i.test(words[0] || '') ? 'fix' : 'chore';
          setOutput(`${type}: ${input.trim()}\n\n(Guessed type "${type}" — start with feat:, fix:, docs:, refactor: … for an exact parse.)`);
        }
      } else if (s === 'csv-delimiter-converter') {
        const rows = parseCsv(input);
        const delim = input.includes(';') && !input.includes(',') ? ';' : ',';
        const target = input2 || ';';
        setOutput(rows.map((r) => r.map((v) => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v).join(target)).join('\n') + `\n\n(Converted delimiter ${delim} → ${target} — ${rows.length} rows.)`);
      } else if (s === 'jwt-generator') {
        setOutput(await jwtSign(input, secret));
      } else if (s.startsWith('json')) {
        // json-escape must NOT parse first: its whole job is escaping plain
        // text, and JSON.parse throws on it ("Unexpected token 'H'…").
        const parsed = s === 'json-escape' ? undefined : JSON.parse(input);
        if (s === 'json-minifier') setOutput(JSON.stringify(parsed));
        else if (s === 'json-sort-keys') setOutput(JSON.stringify(sortJsonKeys(parsed), null, 2));
        else if (s === 'json-flatten') {
          commitJsonFlattenOutput(JSON.stringify(flattenJson(parsed), null, 2));
        } else if (s === 'json-unflatten') {
          commitJsonFlattenOutput(JSON.stringify(unflattenJson(parsed as Record<string, unknown>), null, 2));
        }
        else if (s === 'json-escape') setOutput(JSON.stringify(input));
        else if (s === 'json-unescape') {
          try {
            const un = JSON.parse(input);
            setOutput(typeof un === 'string' ? un : JSON.stringify(un));
          } catch { setOutput(input.replace(/\\"/g, '"').replace(/\\\\/g, '\\')); }
        }
        else if (s === 'json-to-sql') setOutput(jsonToSql(input));
        else if (s === 'json-schema') setOutput(JSON.stringify(jsonSchemaFrom(parsed), null, 2));
        else if (s === 'json-path') {
          const res = jsonPathQuery(parsed, input2 || '$.');
          setOutput(res.length ? JSON.stringify(res, null, 2) : '(No matches for this JSONPath.)');
        } else if (s === 'json-validator') {
          setOutput(`VALID JSON.\nType: ${Array.isArray(parsed) ? 'array' : typeof parsed}\nKeys: ${parsed && typeof parsed === 'object' ? Object.keys(parsed).length : 'n/a'}`);
        } else if (s === 'json-viewer') {
          const tree = (v: unknown, ind = 0): string[] => {
            const pad = '  '.repeat(ind);
            if (v === null || typeof v !== 'object') return [`${pad}${JSON.stringify(v)}`];
            if (Array.isArray(v)) return v.flatMap((x, i) => tree(x, ind).map((l, j) => (j === 0 ? `${pad}[${i}] ${l.slice(pad.length)}` : l)));
            return Object.entries(v as Record<string, unknown>).flatMap(([k, val]) => {
              if (val !== null && typeof val === 'object') return [`${pad}${k}:`, ...tree(val, ind + 1)];
              return [`${pad}${k}: ${JSON.stringify(val)}`];
            });
          };
          setOutput(tree(parsed).join('\n'));
        } else if (s === 'json-to-typescript') {
          const entries = Object.entries(parsed as Record<string, unknown>).map(([k, v]) => `  ${k}: ${Array.isArray(v) ? 'unknown[]' : typeof v};`).join('\n');
          setOutput(`export interface GeneratedType {\n${entries}\n}`);
        } else if (s === 'json-to-csv') {
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          const keys = Object.keys(arr[0] || {});
          setOutput([keys.join(','), ...arr.map((r: Record<string, unknown>) => keys.map((k) => JSON.stringify(r[k] ?? '')).join(','))].join('\n'));
        } else setOutput(JSON.stringify(parsed, null, 2));
      } else if (s.startsWith('csv') || s === 'tsv-to-csv') {
        const rows = parseCsv(input);
        if (!rows.length) throw new Error('No CSV rows found.');
        const headers = rows[0];
        const data = rows.slice(1);
        if (s === 'csv-to-sql') setOutput(csvToSql(input));
        else if (s === 'csv-duplicates' || s === 'csv-cleaner') setOutput(rowsToCsv([headers, ...Array.from(new Map(data.map((r) => [r.join('\u0001'), r])).values())]));
        else if (s === 'csv-to-tsv') setOutput(rows.map((r) => r.join('\t')).join('\n'));
        else if (s === 'tsv-to-csv') setOutput(input.split(/\r?\n/).map((l) => l.split('\t').map(csvEscape).join(',')).join('\n'));
        else if (s === 'csv-to-json') {
          setOutput(JSON.stringify(data.map((r) => Object.fromEntries(headers.map((k, i) => [k.trim(), (r[i] || '').trim()]))), null, 2));
        } else if (s === 'csv-formatter') setOutput(rowsToCsv(rows));
        else if (s === 'csv-analyzer') setOutput(csvAnalyze(input));
        else if (s === 'csv-validator') setOutput(csvValidate(input));
        else if (s === 'csv-missing') {
          const lines = headers.map((h, i) => {
            const miss = data.filter((r) => (r[i] || '') === '').length;
            return `${h}: ${miss} missing of ${data.length} (${data.length ? Math.round((miss / data.length) * 100) : 0}%)`;
          });
          setOutput(`Missing-value report (${data.length} rows):\n${lines.join('\n')}`);
        } else if (s === 'csv-sort-filter') {
          const colIdx = csvCol ? headers.findIndex((h) => h.trim().toLowerCase() === csvCol.trim().toLowerCase()) : 0;
          if (colIdx < 0) throw new Error(`Column not found: ${csvCol} (headers: ${headers.join(', ')})`);
          // Filter matches ANY cell in the row (was: only the sort column, so
          // filtering 'Mumbai' with no sort column — or a different sort column —
          // dropped every row).
          let out = data.filter((r) => !csvFilter || r.some((c) => (c || '').toLowerCase().includes(csvFilter.toLowerCase())));
          out = [...out].sort((a, b) => {
            const x = a[colIdx] || '', y = b[colIdx] || '';
            const nx = Number(x), ny = Number(y);
            const cmp = !Number.isNaN(nx) && !Number.isNaN(ny) && x !== '' && y !== '' ? nx - ny : x.localeCompare(y);
            return csvDir === 'asc' ? cmp : -cmp;
          });
          setOutput(rowsToCsv([headers, ...out]));
        } else if (s === 'csv-merge-columns') {
          const idxs = csvCols.split(',').map((c) => headers.findIndex((h) => h.trim().toLowerCase() === c.trim().toLowerCase()));
          if (idxs.some((i) => i < 0)) throw new Error(`One of the columns was not found (headers: ${headers.join(', ')})`);
          const merged = [ [...headers, csvNewName || 'combined'], ...data.map((r) => [...r, idxs.map((i) => r[i] || '').join(csvSep)]) ];
          setOutput(rowsToCsv(merged));
        } else if (s === 'csv-split-column') {
          const colIdx = csvCol ? headers.findIndex((h) => h.trim().toLowerCase() === csvCol.trim().toLowerCase()) : 0;
          if (colIdx < 0) throw new Error(`Column not found: ${csvCol}`);
          const maxParts = Math.max(...data.map((r) => (r[colIdx] || '').split(csvSplitSep).length));
          const newHeaders = [...headers.slice(0, colIdx), ...Array.from({ length: maxParts }, (_, i) => `${headers[colIdx]}_${i + 1}`), ...headers.slice(colIdx + 1)];
          const out = data.map((r) => [...r.slice(0, colIdx), ...(r[colIdx] || '').split(csvSplitSep), ...Array(Math.max(0, maxParts - (r[colIdx] || '').split(csvSplitSep).length)).fill(''), ...r.slice(colIdx + 1)]);
          setOutput(rowsToCsv([newHeaders, ...out]));
        } else if (s === 'csv-studio') {
          const preview = rows.slice(0, 21).map((r) => r.join(' | ')).join('\n');
          setOutput(`CSV Studio — ${data.length} rows × ${headers.length} columns\nHeaders: ${headers.join(', ')}\n\nFirst ${Math.min(20, data.length)} rows (pipe-separated preview):\n${preview}`);
        } else if (s === 'csv-chart') {
          const xIdx = csvCol ? headers.findIndex((h) => h.trim().toLowerCase() === csvCol.trim().toLowerCase()) : 0;
          const yIdx = csvCols ? headers.findIndex((h) => h.trim().toLowerCase() === csvCols.trim().toLowerCase()) : 1;
          if (xIdx < 0 || yIdx < 0) throw new Error(`Columns not found (headers: ${headers.join(', ')})`);
          const pts = data.map((r, rowIdx) => {
            const rawVal = (r[yIdx] ?? '').trim();
            const numVal = Number(rawVal);
            if (!rawVal || !Number.isFinite(numVal) || numVal < 0) {
              throw new Error(`Row ${rowIdx + 1} has a non-numeric or negative Y value: "${rawVal}"`);
            }
            return { label: r[xIdx] || '', value: numVal };
          });
          if (!pts.length) throw new Error('Add at least one data row to plot.');
          const max = Math.max(...pts.map((p) => p.value), 1);
          const W = 640, H = 300, bw = Math.max(12, Math.min(60, (W - 40) / Math.max(1, pts.length) - 6));
          const bars = pts.map((p, i) => {
            const h = Math.max(2, (p.value / max) * (H - 60));
            const x = 30 + i * (bw + 6);
            const safeFull = escapeHtml(p.label);
            const safeShort = escapeHtml(p.label.slice(0, 10));
            return `<rect x="${x}" y="${H - 30 - h}" width="${bw}" height="${h}" fill="#4f46e5"><title>${safeFull}: ${p.value}</title></rect><text x="${x + bw / 2}" y="${H - 12}" font-size="10" text-anchor="middle" fill="#666">${safeShort}</text><text x="${x + bw / 2}" y="${H - 36 - h}" font-size="10" text-anchor="middle" fill="#111">${p.value}</text>`;
          }).join('');
          setChartSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="width:100%;background:#fff"><line x1="30" y1="${H - 30}" x2="${W - 10}" y2="${H - 30}" stroke="#999"/>${bars}</svg>`);
          setOutput(`Bar chart: ${headers[yIdx]} by ${headers[xIdx]} (${pts.length} bars, max ${max}). Chart rendered below — right-click / save the image to download it.`);
        } else setOutput(`Rows: ${data.length}\nColumns: ${headers.length}\n\n${rows.map((r) => r.join(', ')).join('\n')}`);
      } else if (s === 'yaml-json' || s === 'yaml-to-json' || s === 'yaml-formatter' || s === 'yaml-viewer') {
        // yaml-formatter now emits reformatted YAML (was: JSON).
        if (s === 'yaml-formatter') commitJsonFlattenOutput(toYaml(parseYamlSubset(input)));
        else commitJsonFlattenOutput(JSON.stringify(parseYamlSubset(input), null, 2));
      } else if (s.startsWith('sql')) {
        if (s === 'sql-minifier') setOutput(input.replace(/\s+/g, ' ').trim());
        else if (s === 'sql-in-clause') setOutput(`IN (${input.split(/[\r\n,]+/).map((x) => `'${x.trim()}'`).filter((x) => x !== "''").join(', ')})`);
        else if (s === 'sql-insert-generator') {
          const t = input.trim();
          setOutput(t.startsWith('{') || t.startsWith('[') ? jsonToSql(t) : csvToSql(t));
        } else setOutput(formatSql(input));
      } else if (s === 'base64') setOutput(btoa(unescape(encodeURIComponent(input))));
      else if (s === 'base64-decode') setOutput(decodeURIComponent(escape(atob(input.trim()))));
      else if (s === 'base32-encoder') setOutput(base32Encode(new TextEncoder().encode(input)));
      else if (s === 'base32-decoder') setOutput(new TextDecoder().decode(base32Decode(input)));
      else if (s === 'hex-encoder') setOutput(Array.from(new TextEncoder().encode(input)).map((b) => b.toString(16).padStart(2, '0')).join(' '));
      else if (s === 'hex-decoder') setOutput(new TextDecoder().decode(new Uint8Array((input.match(/[0-9a-fA-F]{2}/g) || []).map((h) => parseInt(h, 16)))));
      else if (s === 'binary-converter') {
        setOutput(/^[01\s]+$/.test(input.trim()) && input.includes('0') ? binaryToText(input) : textToBinary(input));
      } else if (s === 'ascii-converter') setOutput(asciiTable(input));
      else if (s === 'code-point-converter') setOutput(codePointTable(input));
      else if (s === 'octal-converter') {
        const t = input.trim();
        if (/^\d+$/.test(t) && /^[0-7]+$/.test(t)) setOutput(`Decimal ${t} → octal ${(parseInt(t, 10)).toString(8)}\nOctal ${t} → decimal ${parseInt(t, 8)}`);
        else if (/^\d+$/.test(t)) setOutput(`Decimal ${t} → octal ${(parseInt(t, 10)).toString(8)} (note: ${t} is not valid octal — it contains 8 or 9)`);
        else throw new Error('Enter a whole number.');
      } else if (s === 'url-encoder') setOutput(encodeURIComponent(input));
      else if (s === 'url-decoder') setOutput(decodeURIComponent(input));
      else if (s === 'url-parser' || s === 'query-string-parser' || s === 'url-cleaner' || s === 'utm-cleaner') {
        if (s === 'query-string-parser') {
          setOutput(JSON.stringify(parseQueryString(input), null, 2));
        } else {
          const u = new URL(input.trim());
          if (s === 'url-cleaner' || s === 'utm-cleaner') {
            ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'ref'].forEach((k) => u.searchParams.delete(k));
            setOutput(u.toString());
          } else {
            setOutput(JSON.stringify({ origin: u.origin, pathname: u.pathname, params: Object.fromEntries(u.searchParams.entries()) }, null, 2));
          }
        }
      } else if (s === 'query-string-builder') setOutput(queryStringBuild(input));
      else if (s === 'utm-builder') setOutput(utmBuild(input, { utm_source: utmSource, utm_medium: utmMedium, utm_campaign: utmCampaign }));
      else if (s === 'html-entities') setOutput(escapeHtml(input));
      else if (s === 'html-decode') setOutput(decodeHtmlEntities(input));
      else if (s === 'html-formatter') setOutput(formatHtml(input));
      else if (s === 'html-minifier') setOutput(minifyHtml(input));
      else if (s === 'xml-formatter') setOutput(formatXml(input));
      else if (s === 'xml-validator') setOutput(validateXml(input));
      else if (s === 'chmod-calculator') {
        const map = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
        const digits = input.trim().slice(0, 3).split('').map((d) => map[Number(d)] || '---');
        setOutput(`Symbolic: ${digits.join('')}\nOwner: ${digits[0]} | Group: ${digits[1]} | Public: ${digits[2]}`);
      } else if (s === 'ip-converter') {
        const t = input.trim();
        if (/^\d+$/.test(t)) setOutput(`Integer ${t} → IPv4 ${intToIp(Number(t))}`);
        else setOutput(`IPv4 ${t} → integer ${ipToInt(t)} (${ipToInt(t).toString(16).toUpperCase()} hex)`);
      } else if (s === 'subnet-calculator') setOutput(subnetInfo(input));
      else if (s === 'cidr-splitter') {
        const pfxRaw = input2.trim();
        const pfx = pfxRaw === '' ? 25 : Number(pfxRaw);
        if (!Number.isInteger(pfx)) throw new Error('New prefix must be a whole number (1–32).');
        setOutput(cidrSplit(input, pfx));
      } else if (s === 'ip-range-to-cidr') setOutput(ipRangeToCidr(input, input2));
      else if (s === 'ipv6-calculator') {
        // Accept CIDR notation ("2001:db8::/32") — the parser works on the
        // bare address, so strip the prefix first and report it separately.
        const t = input.trim();
        const slashIdx = t.indexOf('/');
        let addr = t;
        let pfx: number | null = null;
        if (slashIdx >= 0) {
          addr = t.slice(0, slashIdx);
          const pfxStr = t.slice(slashIdx + 1);
          if (!/^\d{1,3}$/.test(pfxStr)) throw new Error('IPv6 prefix length must be an integer from 0 to 128.');
          pfx = Number(pfxStr);
          if (!Number.isInteger(pfx) || pfx < 0 || pfx > 128) throw new Error('IPv6 prefix length must be between 0 and 128.');
        }
        let out = ipv6Info(addr);
        if (pfx !== null) {
          out += `\nPrefix: /${pfx} (${(2n ** BigInt(128 - pfx)).toLocaleString('en-US')} addresses in this prefix)`;
        }
        setOutput(out);
      }
      else if (s === 'semver-parser') {
        const p = semverParse(input);
        setOutput(p.valid ? `Valid semver.\nMajor: ${p.major}\nMinor: ${p.minor}\nPatch: ${p.patch}\nPrerelease: ${p.prerelease || '(none)'}\nBuild: ${p.build || '(none)'}` : `INVALID semver: "${input}" — expected major.minor.patch, e.g. 1.4.2 or 2.0.0-beta.1+build.5`);
      } else if (s === 'semver-calculator') {
        const a = input.trim(), b = input2.trim();
        if (!b) throw new Error('Enter a second version in the second field to compare.');
        const cmp = semverCompare(a, b);
        setOutput(`${a} vs ${b}: ${cmp === 0 ? 'equal' : cmp < 0 ? `${a} is OLDER` : `${a} is NEWER`}\n\nBumps for ${a}:\n  major: ${semverBump(a, 'major')}\n  minor: ${semverBump(a, 'minor')}\n  patch: ${semverBump(a, 'patch')}\n  prerelease: ${semverBump(a, 'prerelease')}`);
      } else if (s === 'curl-converter') setOutput(curlToCode(input));
      else if (s === 'httpie-generator') {
        const t = input.trim();
        const m = t.match(/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(https?:\/\/\S+)/i);
        setOutput(httpieCommand(m ? m[1] : 'GET', m ? m[2] : t, [], ''));
      } else if (s === 'git-branch-name') setOutput(slugifyBranch(input));
      else if (s === 'github-url-parser') setOutput(parseGithubUrl(input));
      else if (s === 'gitignore-generator') setOutput(gitignoreFor(input));
      else if (s === 'unicode-converter') setOutput(unicodeConvert(input, uniMode));
      else if (s === 'unicode-inspector') setOutput(codePointTable(input));
      else if (s === 'curl-generator' || s === 'fetch-generator' || s === 'axios-generator') {
        // A leading METHOD in the input is honoured (was: left inside the URL).
        const m = input.trim().match(/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(\S+)/i);
        const method = m ? m[1].toUpperCase() : 'GET';
        const u = (m ? m[2] : input.trim()) || 'https://api.example.com/v1/items';
        setOutput(
          s === 'curl-generator' ? `curl -X ${method} "${u}" -H "Accept: application/json"`
          : s === 'axios-generator' ? `import axios from 'axios';\n\nconst res = await axios.${method.toLowerCase()}("${u}");`
          : `const res = await fetch("${u}", { method: "${method}", headers: { Accept: "application/json" } });\nconst data = await res.json();`
        );
      } else if (s.startsWith('mock-')) {
        // Schema-aware mock data: {"name":"string","age":"number"} → 5 rows.
        // Also accepts a plain column list: "name,email,age" or
        // "name:string,email:string,age:number" (column name doubles as the
        // type hint when no type is given, so "name" yields real names).
        // Falls back to the canned 5-user table only when the input is
        // neither a schema nor a column list.
        let rows: Record<string, unknown>[] | null = null;
        let schema: Record<string, unknown> | null = null;
        const trimmed = input.trim();
        try {
          const p = JSON.parse(trimmed);
          if (p && typeof p === 'object' && !Array.isArray(p)) schema = p as Record<string, unknown>;
        } catch { schema = null; }
        if (!schema && /^[\w\s,:\-]+$/.test(trimmed) && trimmed.includes(',')) {
          const entries = trimmed.split(',').map((c) => {
            const [n, t] = c.split(':').map((x) => x.trim());
            return [n, t || n] as [string, string];
          }).filter(([n]) => n);
          if (entries.length) schema = Object.fromEntries(entries);
        }
        if (schema) {
          const genVal = (type: string, i: number): unknown => {
            const ty = String(type).toLowerCase();
            if (ty.includes('email')) return `user${i + 1}@example.com`;
            if (ty.includes('name')) return ['Alice', 'Bob', 'Carol', 'Dave', 'Eve'][i % 5];
            if (ty.includes('bool')) return i % 2 === 0;
            if (ty.includes('int') || ty.includes('number') || ty.includes('age')) return 20 + i * 3;
            if (ty.includes('date')) return `2026-12-0${i + 1}`;
            return `Sample ${i + 1}`;
          };
          rows = Array.from({ length: 5 }, (_, i) => Object.fromEntries(Object.entries(schema as Record<string, unknown>).map(([k, v]) => [k, genVal(String(v), i)])));
        }
        if (!rows) rows = Array.from({ length: 5 }, (_, i) => ({ id: i + 1, name: `User ${i + 1}`, email: `user${i + 1}@example.com`, active: i % 2 === 0 }));
        if (s === 'mock-csv') {
          // CSV columns come from the schema actually used (was: hardcoded
          // id,name,email,active even for a user-supplied schema).
          const keys = Object.keys(rows[0] || {});
          const esc = (v: unknown) => { const str = String(v ?? ''); return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str; };
          setOutput([keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n'));
        } else setOutput(JSON.stringify(rows, null, 2));
      } else {
        setOutput(input.trim());
      }
    } catch (e) {
      if (isJsonFlattenPair) retireJsonFlattenOutput();
      else setOutput('');
      setError((e as Error).message || 'Invalid input format — please check that your text matches the expected encoding/syntax.');
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <textarea rows={6} value={input} onChange={(e) => { if (isJsonFlattenPair) { retireJsonFlattenOutput(); setError(''); } if (s === 'csv-chart') { setChartSvg(''); setOutput(''); setError(''); } setInput(e.target.value); }} onPaste={(e) => {
        if (isJsonFlattenPair) { retireJsonFlattenOutput(); setError(''); }
        if (s === 'csv-chart') { setChartSvg(''); setOutput(''); setError(''); }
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
      {s === 'json-path' && <input value={input2} onChange={(e) => setInput2(e.target.value)} placeholder='JSONPath, e.g. $.store.book[0].title or $.a..b' className="input-field font-mono" />}
      {s === 'semver-calculator' && <input value={input2} onChange={(e) => setInput2(e.target.value)} placeholder="Second version, e.g. 1.10.0" className="input-field font-mono" />}
      {s === 'ip-range-to-cidr' && <input value={input2} onChange={(e) => setInput2(e.target.value)} placeholder="End IP, e.g. 192.168.1.255" className="input-field font-mono" />}
      {s === 'cidr-splitter' && <input value={input2} onChange={(e) => setInput2(e.target.value)} placeholder="New prefix, e.g. 26" className="input-field font-mono" />}
      {s === 'unicode-converter' && (
        <select value={uniMode} onChange={(e) => setUniMode(e.currentTarget.value as typeof uniMode)} className="input-field max-w-xs">
          <option value="escapes">\u escapes (\u0041)</option>
          <option value="upoints">U+ code points (U+0041)</option>
          <option value="utf8hex">UTF-8 hex bytes</option>
          <option value="html">HTML entities (&amp;#65;)</option>
        </select>
      )}
      {s === 'utm-builder' && (
        <div className="grid gap-2 sm:grid-cols-3">
          <input value={utmSource} onChange={(e) => setUtmSource(e.currentTarget.value)} placeholder="utm_source" className="input-field" />
          <input value={utmMedium} onChange={(e) => setUtmMedium(e.currentTarget.value)} placeholder="utm_medium" className="input-field" />
          <input value={utmCampaign} onChange={(e) => setUtmCampaign(e.currentTarget.value)} placeholder="utm_campaign" className="input-field" />
        </div>
      )}
      {s === 'csv-sort-filter' && (
        <div className="grid gap-2 sm:grid-cols-3">
          <input value={csvCol} onChange={(e) => setCsvCol(e.target.value)} placeholder="Sort column (header name)" className="input-field" />
          <select value={csvDir} onChange={(e) => setCsvDir(e.currentTarget.value as typeof csvDir)} className="input-field">
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
          <input value={csvFilter} onChange={(e) => setCsvFilter(e.target.value)} placeholder="Filter: keep rows containing…" className="input-field" />
        </div>
      )}
      {s === 'csv-merge-columns' && (
        <div className="grid gap-2 sm:grid-cols-3">
          <input value={csvCols} onChange={(e) => setCsvCols(e.target.value)} placeholder="Columns, comma-separated (e.g. first,last)" className="input-field" />
          <input value={csvSep} onChange={(e) => setCsvSep(e.currentTarget.value)} placeholder="Separator (default: space)" className="input-field" />
          <input value={csvNewName} onChange={(e) => setCsvNewName(e.currentTarget.value)} placeholder="New column name" className="input-field" />
        </div>
      )}
      {s === 'csv-split-column' && (
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={csvCol} onChange={(e) => setCsvCol(e.target.value)} placeholder="Column to split (header name)" className="input-field" />
          <input value={csvSplitSep} onChange={(e) => setCsvSplitSep(e.currentTarget.value)} placeholder="Split on (default: ,)" className="input-field" />
        </div>
      )}
      {s === 'csv-delimiter-converter' && <input value={input2} onChange={(e) => setInput2(e.target.value)} placeholder="Target delimiter (default: ;)" className="input-field font-mono max-w-xs" />}
      {s === 'csv-chart' && (
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={csvCol} onChange={(e) => { setChartSvg(''); setOutput(''); setError(''); setCsvCol(e.target.value); }} placeholder="X column (label, default: first)" className="input-field" />
          <input value={csvCols} onChange={(e) => { setChartSvg(''); setOutput(''); setError(''); setCsvCols(e.target.value); }} placeholder="Y column (value, default: second)" className="input-field" />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={runAction}>Run {tool.name}</button>
        {output && (() => {
          const boundId = jsonFlatResultId;
          const boundOut = output;
          const isBoundCurrent = () =>
            !isJsonFlattenPair ||
            (jsonFlatMountedRef.current && boundId > 0 && boundId === jsonFlatResultIdRef.current && boundOut === jsonFlatOutputRef.current);
          return (
            <>
              <button type="button" className="btn-secondary" onClick={() => { if (!isBoundCurrent()) return; void navigator.clipboard.writeText(boundOut); }}>Copy Result</button>
              <button type="button" className="btn-secondary" onClick={() => {
                if (!isBoundCurrent()) return;
                const blob = new Blob([boundOut], { type: 'text/plain' });
                if (isJsonFlattenPair) {
                  const prevRev = jsonFlatRevokeDownloadRef.current;
                  jsonFlatRevokeDownloadRef.current = null;
                  prevRev?.();
                  jsonFlatRevokeDownloadRef.current = downloadBlobWithRevocation(blob, `${s}-output.txt`);
                } else {
                  downloadBlob(blob, `${s}-output.txt`);
                }
              }}>Download Result</button>
            </>
          );
        })()}
      </div>
      {error && <div className="text-red-600">{error}</div>}
      {chartSvg && <div className="rounded-xl border p-3 bg-white" dangerouslySetInnerHTML={{ __html: chartSvg }} />}
      {output && <textarea rows={8} readOnly value={output} className="input-field font-mono bg-neutral-50 dark:bg-[#171717]" />}
    </div>
  );
}
