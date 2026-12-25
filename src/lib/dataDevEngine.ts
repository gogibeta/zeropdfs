/** Developer, Data, Text, Unit, Finance & Web Audio client-side utilities (ZeroPDFs client-side suite) */

export function formatSql(sql: string): string {
  // Dialect-safe conservative SQL lexer: opaque literals/comments/quoted-identifiers
  // are emitted verbatim without any global whitespace or newline rewriting.
  const isIdentChar = (ch: string) => /[\p{L}\p{M}\p{N}_$@#]/u.test(ch);
  const tokens: Array<{ opaque: boolean; text: string }> = [];
  let i = 0;
  let codeBuf = '';
  const flushCode = () => {
    if (codeBuf) { tokens.push({ opaque: false, text: codeBuf }); codeBuf = ''; }
  };
  const n = sql.length;
  while (i < n) {
    const ch = sql[i];
    const next = i + 1 < n ? sql[i + 1] : '';
    // Single-quoted or double-quoted string/identifier (SQL '' / "" and backslash escapes)
    if (ch === "'" || ch === '"') {
      flushCode();
      const q = ch;
      let j = i + 1;
      let closed = false;
      while (j < n) {
        if (sql[j] === '\\' && j + 1 < n) { j += 2; continue; }
        if (sql[j] === q) {
          if (j + 1 < n && sql[j + 1] === q) { j += 2; continue; }
          j++; closed = true; break;
        }
        j++;
      }
      if (!closed) return sql; // Unclosed quote: return unchanged safely
      tokens.push({ opaque: true, text: sql.slice(i, j) });
      i = j; continue;
    }
    // MySQL backtick identifier (`` escape)
    if (ch === '`') {
      flushCode();
      let j = i + 1;
      let closed = false;
      while (j < n) {
        if (sql[j] === '`') {
          if (j + 1 < n && sql[j + 1] === '`') { j += 2; continue; }
          j++; closed = true; break;
        }
        j++;
      }
      if (!closed) return sql;
      tokens.push({ opaque: true, text: sql.slice(i, j) });
      i = j; continue;
    }
    // SQL Server bracket identifier ([...] with ]] escape)
    if (ch === '[') {
      flushCode();
      let j = i + 1;
      let closed = false;
      while (j < n) {
        if (sql[j] === ']') {
          if (j + 1 < n && sql[j + 1] === ']') { j += 2; continue; }
          j++; closed = true; break;
        }
        j++;
      }
      if (!closed) return sql;
      tokens.push({ opaque: true, text: sql.slice(i, j) });
      i = j; continue;
    }
    // PostgreSQL dollar-quoted string ($tag$...$tag$)
    if (ch === '$') {
      const m = sql.slice(i).match(/^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/);
      if (m) {
        flushCode();
        const tag = m[0];
        const closeIdx = sql.indexOf(tag, i + tag.length);
        if (closeIdx < 0) return sql;
        tokens.push({ opaque: true, text: sql.slice(i, closeIdx + tag.length) });
        i = closeIdx + tag.length; continue;
      }
    }
    // Line comment (-- ... to newline, only when not ambiguous subtract)
    if (ch === '-' && next === '-') {
      const prev = i > 0 ? sql[i - 1] : ' ';
      const after2 = i + 2 < n ? sql[i + 2] : '';
      if (after2 && !/[\s-]/.test(after2) && /[\p{L}\p{M}\p{N}_)\]]/u.test(prev)) {
        return sql; // Ambiguous -- (could be minus-negation or comment)
      }
      flushCode();
      const nl = sql.indexOf('\n', i + 2);
      const end = nl < 0 ? n : nl + 1;
      tokens.push({ opaque: true, text: sql.slice(i, end) });
      i = end; continue;
    }
    // MySQL # line comment vs PostgreSQL JSON #> / #>> or SQL Server #temp: leave unchanged if ambiguous
    if (ch === '#' && next !== '>' && (i === 0 || /\s/.test(sql[i - 1]))) {
      return sql;
    }
    // Block comment /* ... */ (supports PostgreSQL nested block comments)
    if (ch === '/' && next === '*') {
      flushCode();
      let depth = 1;
      let j = i + 2;
      while (j < n && depth > 0) {
        if (sql[j] === '/' && j + 1 < n && sql[j + 1] === '*') { depth++; j += 2; }
        else if (sql[j] === '*' && j + 1 < n && sql[j + 1] === '/') { depth--; j += 2; }
        else j++;
      }
      if (depth !== 0) return sql;
      tokens.push({ opaque: true, text: sql.slice(i, j) });
      i = j; continue;
    }
    codeBuf += ch;
    i++;
  }
  flushCode();

  const clauses = [
    'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INSERT INTO', 'DELETE FROM',
    'GROUP BY', 'ORDER BY', 'SELECT', 'FROM', 'WHERE', 'JOIN', 'ON',
    'HAVING', 'LIMIT', 'VALUES', 'UPDATE', 'SET', 'AND', 'OR',
  ];
  const kwPattern = new RegExp(
    `(?<![\\p{L}\\p{M}\\p{N}_$@#])(?:${clauses.map((c) => c.replace(/ /g, '\\s+')).join('|')})(?![\\p{L}\\p{M}\\p{N}_$@#])`,
    'giu'
  );

  let out = '';
  for (let t = 0; t < tokens.length; t++) {
    const tok = tokens[t];
    if (tok.opaque) {
      out += tok.text;
      continue;
    }
    const prevOpaque = t > 0 && tokens[t - 1].opaque;
    const nextOpaque = t + 1 < tokens.length && tokens[t + 1].opaque;
    let seg = tok.text.replace(/[ \t\r\n]+/g, ' ');
    if (t === 0) seg = seg.replace(/^ +/, '');
    if (t === tokens.length - 1) seg = seg.replace(/ +$/, '');
    seg = seg.replace(kwPattern, (match, offset: number, full: string) => {
      // Do not split if immediately adjacent to an opaque identifier/token without whitespace
      if (offset === 0 && prevOpaque) return match;
      if (offset + match.length === full.length && nextOpaque) return match;
      const canonical = match.replace(/\s+/g, ' ').toUpperCase();
      return `\n${canonical}`;
    });
    // Clean spaces right before/after clause newlines inside code tokens ONLY
    seg = seg.replace(/ +\n/g, '\n').replace(/\n +/g, '\n');
    // If this code token starts with a clause newline right after an opaque token, trim trailing spaces before it
    if (seg.startsWith('\n') && out.endsWith(' ')) {
      out = out.replace(/ +$/, '');
    }
    out += seg;
  }
  return out.replace(/^\n+/, '').replace(/\n+$/, '');
}

function setOwnProp(obj: Record<string, unknown>, key: string, value: unknown): void {
  Object.defineProperty(obj, key, { value, enumerable: true, writable: true, configurable: true });
}

function escapeFlatKey(seg: string, isRootKey = false): string {
  if (seg === '') return '""';
  const escaped = seg.replace(/([\\.\[\]"])/g, '\\$1');
  if (isRootKey && escaped === '$') return '\\$';
  return escaped;
}

function setUniqueFlat(res: Record<string, unknown>, key: string, value: unknown): void {
  if (Object.prototype.hasOwnProperty.call(res, key)) {
    throw new Error(`Flattened JSON key collision at "${key}".`);
  }
  setOwnProp(res, key, value);
}

export function flattenJson(obj: unknown, prefix = '', res: Record<string, unknown> = {}): Record<string, unknown> {
  const isRoot = prefix === '';
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => {
      const key = `${prefix}[${i}]`;
      if (v && typeof v === 'object') flattenJson(v, key, res);
      else setUniqueFlat(res, key, v);
    });
    if (!obj.length) setUniqueFlat(res, isRoot ? '$' : prefix, []);
  } else if (obj && typeof obj === 'object') {
    const entries = Object.entries(obj as Record<string, unknown>);
    if (!entries.length) {
      setUniqueFlat(res, isRoot ? '$' : prefix, {});
    } else {
      for (const [k, v] of entries) {
        const seg = escapeFlatKey(k, isRoot);
        const key = isRoot ? seg : `${prefix}.${seg}`;
        if (v && typeof v === 'object') flattenJson(v, key, res);
        else setUniqueFlat(res, key, v);
      }
    }
  } else {
    setUniqueFlat(res, isRoot ? '$' : prefix, obj);
  }
  return res;
}

export function sortJsonKeys(obj: unknown): unknown {
  if (Array.isArray(obj)) return obj.map(sortJsonKeys);
  if (obj && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(obj as Record<string, unknown>).sort()) {
      setOwnProp(out, k, sortJsonKeys((obj as Record<string, unknown>)[k]));
    }
    return out;
  }
  return obj;
}

export function analyzeText(text: string) {
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, '').length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const lines = text ? text.split(/\r?\n/).length : 0;
  const sentences = text.trim() ? text.split(/[.!?]+/).filter((s) => s.trim()).length : 0;
  const readingMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));
  const emails = Array.from(new Set(text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g) || []));
  const urls = Array.from(new Set(text.match(/https?:\/\/[^\s"'<>]+/g) || []));
  const hashtags = Array.from(new Set(text.match(/#[A-Za-z0-9_]+/g) || []));
  return { chars, charsNoSpaces, words, lines, sentences, readingMinutes, emails, urls, hashtags };
}

/** Encode AudioBuffer to 16-bit PCM WAV Blob entirely in browser */
export function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numCh = buffer.numberOfChannels;
  if (!Number.isInteger(numCh) || numCh < 1 || numCh > 32) {
    throw new Error('Audio buffer must have between 1 and 32 channels.');
  }
  const sampleRate = Math.round(buffer.sampleRate);
  if (!Number.isFinite(buffer.sampleRate) || sampleRate <= 0 || sampleRate * numCh * 2 > 0xffffffff) {
    throw new Error('Audio buffer sampleRate is out of valid WAV uint32 range.');
  }
  if (!Number.isInteger(buffer.length) || buffer.length < 0) {
    throw new Error('Audio buffer length must be a non-negative integer.');
  }
  const dataBytes = buffer.length * numCh * 2;
  if (!Number.isSafeInteger(dataBytes) || dataBytes + 36 > 0xffffffff) {
    throw new Error('Audio buffer exceeds 4 GB RIFF WAV size limit.');
  }
  const length = dataBytes + 44;
  const out = new ArrayBuffer(length);
  const view = new DataView(out);
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, length - 8, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, buffer.length * numCh * 2, true);

  let offset = 44;
  const channels = Array.from({ length: numCh }, (_, c) => buffer.getChannelData(c));
  for (let i = 0; i < buffer.length; i++) {
    for (let c = 0; c < numCh; c++) {
      const raw = channels[c][i];
      const sample = Number.isFinite(raw) ? Math.max(-1, Math.min(1, raw)) : 0;
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}
