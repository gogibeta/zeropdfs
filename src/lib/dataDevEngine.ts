/** Developer, Data, Text, Unit, Finance & Web Audio client-side utilities (ZeroPDFs client-side suite) */

export function formatSql(sql: string): string {
  const keywords = ['SELECT', 'FROM', 'WHERE', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'JOIN', 'ON', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'AND', 'OR'];
  let out = sql.replace(/\s+/g, ' ').trim();
  for (const kw of keywords) {
    out = out.replace(new RegExp(`\\b${kw}\\b`, 'gi'), `\n${kw}`);
  }
  return out.trim();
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
  const length = buffer.length * numCh * 2 + 44;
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
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, buffer.length * numCh * 2, true);

  let offset = 44;
  const channels = Array.from({ length: numCh }, (_, c) => buffer.getChannelData(c));
  for (let i = 0; i < buffer.length; i++) {
    for (let c = 0; c < numCh; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}
