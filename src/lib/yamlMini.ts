/**
 * Minimal YAML subset parser + emitter (no dependency).
 * Supports what config-style YAML actually uses: mappings (nested by
 * indentation), lists, lists of maps, quoted/plain scalars, numbers,
 * booleans, null, flow collections ([a, b], {k: v}) and literal/folded
 * block scalars (| and >). Throws Error on malformed input.
 */

type Line = { indent: number; text: string; raw: string; blank?: boolean; commentOnly?: boolean };

function setOwnProp(obj: Record<string, unknown>, key: string, value: unknown): void {
  if (Object.prototype.hasOwnProperty.call(obj, key)) {
    throw new Error(`Duplicate YAML mapping key: ${key}`);
  }
  Object.defineProperty(obj, key, { value, enumerable: true, writable: true, configurable: true });
}

function unescapeDoubleQuoted(inner: string): string {
  let out = '';
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch !== '\\') { out += ch; continue; }
    if (i + 1 >= inner.length) throw new Error('Unterminated escape in double-quoted string');
    const next = inner[++i];
    if (next === 'n') out += '\n';
    else if (next === 'r') out += '\r';
    else if (next === 't') out += '\t';
    else if (next === 'b') out += '\b';
    else if (next === 'f') out += '\f';
    else if (next === '"' || next === '\\' || next === '/') out += next;
    else if (next === 'u') {
      const hex = inner.slice(i + 1, i + 5);
      if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new Error(`Invalid unicode escape: \\u${hex}`);
      out += String.fromCharCode(parseInt(hex, 16));
      i += 4;
    } else {
      throw new Error(`Invalid escape sequence: \\${next}`);
    }
  }
  return out;
}

function unquoteKey(rawKey: string): string {
  const s = rawKey.trim();
  if (!s) throw new Error('Empty mapping key');
  if (s.startsWith('"')) {
    if (s.length < 2 || !s.endsWith('"')) throw new Error(`Unterminated double-quoted key: ${s}`);
    return unescapeDoubleQuoted(s.slice(1, -1));
  }
  if (s.startsWith("'")) {
    if (s.length < 2 || !s.endsWith("'")) throw new Error(`Unterminated single-quoted key: ${s}`);
    return s.slice(1, -1).replace(/''/g, "'");
  }
  return s;
}

function stripComment(line: string): string {
  let inS = false;
  let inD = false;
  let escaped = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inD) {
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === '"') inD = false;
    } else if (inS) {
      if (ch === "'") {
        if (line[i + 1] === "'") { i++; continue; }
        inS = false;
      }
    } else if (ch === "'") {
      inS = true;
    } else if (ch === '"') {
      inD = true;
    } else if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).trimEnd();
    }
  }
  return line;
}

function splitFlow(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let inS = false;
  let inD = false;
  let escaped = false;
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inD) {
      cur += ch;
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === '"') inD = false;
      continue;
    }
    if (inS) {
      cur += ch;
      if (ch === "'") {
        if (s[i + 1] === "'") { cur += s[++i]; continue; }
        inS = false;
      }
      continue;
    }
    if (ch === "'") { inS = true; cur += ch; continue; }
    if (ch === '"') { inD = true; cur += ch; continue; }
    if (ch === '[' || ch === '{') depth++;
    else if (ch === ']' || ch === '}') {
      depth--;
      if (depth < 0) throw new Error(`Unmatched closing bracket in flow collection: ${s}`);
    } else if (ch === ',' && depth === 0) {
      if (!cur.trim()) throw new Error(`Empty element in flow collection: ${s}`);
      out.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (inS || inD || depth !== 0) throw new Error(`Unterminated flow collection or quote: ${s}`);
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function splitKeyValue(text: string, allowFlowColon = false): [string, string] | null {
  let inS = false;
  let inD = false;
  let escaped = false;
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inD) {
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === '"') inD = false;
    } else if (inS) {
      if (ch === "'") {
        if (text[i + 1] === "'") { i++; continue; }
        inS = false;
      }
    } else if (ch === "'") {
      inS = true;
    } else if (ch === '"') {
      inD = true;
    } else if (ch === '[' || ch === '{') {
      depth++;
    } else if (ch === ']' || ch === '}') {
      depth--;
    } else if (ch === ':' && depth === 0 && (allowFlowColon || i === text.length - 1 || /\s/.test(text[i + 1]))) {
      return [unquoteKey(text.slice(0, i)), text.slice(i + 1).trim()];
    }
  }
  return null;
}

function parseScalar(raw: string): unknown {
  const s = raw.trim();
  if (s === '' || s === '~' || s === 'null' || s === 'Null' || s === 'NULL') return null;
  if (s === 'true' || s === 'True' || s === 'TRUE') return true;
  if (s === 'false' || s === 'False' || s === 'FALSE') return false;
  if (s.startsWith('"')) {
    if (s.length < 2 || !s.endsWith('"')) throw new Error(`Unterminated double-quoted string: ${s}`);
    return unescapeDoubleQuoted(s.slice(1, -1));
  }
  if (s.startsWith("'")) {
    if (s.length < 2 || !s.endsWith("'")) throw new Error(`Unterminated single-quoted string: ${s}`);
    return s.slice(1, -1).replace(/''/g, "'");
  }
  if (/^[&*!][^\s]/.test(s)) {
    throw new Error(`Unsupported YAML anchor, alias, or tag: ${s}`);
  }
  if (/^[+-]?0[xXoObB][0-9a-fA-F_]+$/.test(s)) {
    throw new Error(`Unsupported YAML non-decimal numeric literal: ${s}`);
  }
  if (/^[+-]?0\d+$/.test(s)) {
    throw new Error(`Ambiguous leading-zero numeric literal (quote as string): ${s}`);
  }
  if (/^[+-]?(?:\.inf|\.Inf|\.INF|\.nan|\.NaN|\.NAN)$/.test(s)) {
    throw new Error(`Unsupported YAML special float literal: ${s}`);
  }
  if (/^[+-]?(?:0|[1-9]\d*)$/.test(s)) {
    const n = Number(s);
    if (!Number.isSafeInteger(n)) {
      throw new Error(`Unsafe integer literal exceeds IEEE-754 safe range: ${s}`);
    }
    return n;
  }
  if (/^[+-]?(?:\d+\.\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s) || /^[+-]?\d+[eE][+-]?\d+$/.test(s)) {
    const n = Number(s);
    if (!Number.isFinite(n)) {
      throw new Error(`Floating-point literal overflows IEEE-754 finite range: ${s}`);
    }
    return n;
  }
  if (s.startsWith('[')) {
    if (!s.endsWith(']')) throw new Error(`Unterminated flow sequence: ${s}`);
    const inner = s.slice(1, -1).trim();
    return inner ? splitFlow(inner).map(parseScalar) : [];
  }
  if (s.startsWith('{')) {
    if (!s.endsWith('}')) throw new Error(`Unterminated flow mapping: ${s}`);
    const inner = s.slice(1, -1).trim();
    const obj: Record<string, unknown> = {};
    if (!inner) return obj;
    for (const part of splitFlow(inner)) {
      const kv = splitKeyValue(part, true);
      if (!kv) throw new Error(`Invalid mapping in flow: ${part}`);
      setOwnProp(obj, kv[0], parseScalar(kv[1]));
    }
    return obj;
  }
  if (s === ':' || /^:\s/.test(s) || /:\s/.test(s) || s.endsWith(':')) throw new Error(`Malformed unquoted colon in plain scalar: ${s}`);
  if (s.endsWith(']') || s.endsWith('}')) throw new Error(`Unexpected closing bracket: ${s}`);
  return s;
}

function isBlockScalarHeader(v: string): boolean {
  return v === '|' || v === '|-' || v === '|+' || v === '>' || v === '>-' || v === '>+';
}

function parseBlockScalar(lines: Line[], pos: { i: number }, parentIndent: number, header: string): string {
  const chomp = header.endsWith('-') ? 'strip' : header.endsWith('+') ? 'keep' : 'clip';
  const folded = header.startsWith('>');
  const collected: { text: string; raw: string; blank: boolean; moreIndented: boolean }[] = [];
  let contentIndent: number | null = null;
  while (pos.i < lines.length) {
    const ln = lines[pos.i];
    if (ln.blank) {
      collected.push({ text: '', raw: ln.raw, blank: true, moreIndented: false });
      pos.i++;
      continue;
    }
    if (ln.indent <= parentIndent) break;
    if (contentIndent === null) contentIndent = ln.indent;
    if (ln.indent < contentIndent) break;
    const rawBody = ln.raw.slice(contentIndent);
    collected.push({ text: rawBody, raw: ln.raw, blank: false, moreIndented: ln.indent > contentIndent });
    pos.i++;
  }
  // Preserve extra spaces on whitespace-only lines indented beyond contentIndent.
  if (contentIndent !== null) {
    for (const c of collected) {
      if (c.blank && c.raw.length > contentIndent) {
        c.text = c.raw.slice(contentIndent);
        c.blank = false;
        c.moreIndented = true;
      }
    }
  }
  let trailingBlanks = 0;
  while (collected.length > 0 && collected[collected.length - 1].blank) {
    collected.pop();
    trailingBlanks++;
  }
  let body = '';
  if (folded) {
    const out: string[] = [];
    let prevMoreIndented = false;
    for (let i = 0; i < collected.length; i++) {
      const cur = collected[i];
      if (cur.blank) {
        if (prevMoreIndented) out.push('\n');
        out.push('\n');
        prevMoreIndented = false;
      } else {
        if (out.length > 0 && out[out.length - 1] !== '\n') {
          out.push(prevMoreIndented || cur.moreIndented ? '\n' : ' ');
        }
        out.push(cur.text);
        prevMoreIndented = cur.moreIndented;
      }
    }
    body = out.join('');
  } else {
    body = collected.map((c) => (c.blank ? '' : c.text)).join('\n');
  }
  if (collected.length === 0) {
    return chomp === 'keep' ? '\n'.repeat(trailingBlanks) : '';
  }
  if (chomp === 'strip') return body;
  if (chomp === 'keep') return body + '\n' + '\n'.repeat(trailingBlanks);
  return body + '\n';
}

function parseBlock(lines: Line[], pos: { i: number }, minIndent: number): unknown {
  while (pos.i < lines.length && (lines[pos.i].blank || lines[pos.i].commentOnly)) pos.i++;
  if (pos.i >= lines.length) return null;
  const first = lines[pos.i];
  if (first.indent < minIndent) return null;
  const indent = first.indent;
  if (first.text.startsWith('- ') || first.text === '-') {
    const arr: unknown[] = [];
    while (pos.i < lines.length) {
      const ln = lines[pos.i];
      if (ln.blank || ln.commentOnly) { pos.i++; continue; }
      if (ln.indent !== indent || !(ln.text.startsWith('- ') || ln.text === '-')) break;
      const rest = ln.text === '-' ? '' : ln.text.slice(2);
      pos.i++;
      if (!rest.trim()) {
        arr.push(parseBlock(lines, pos, indent + 1));
        continue;
      }
      if (rest.startsWith('- ') || rest === '-') {
        // Nested inline sequence: "- - item"
        const synthetic: Line[] = [{ indent: indent + 2, text: rest, raw: ' '.repeat(indent + 2) + rest }];
        while (pos.i < lines.length && lines[pos.i].indent > indent) {
          synthetic.push(lines[pos.i++]);
        }
        const subPos = { i: 0 };
        arr.push(parseBlock(synthetic, subPos, indent + 2));
        continue;
      }
      const trimmedRest = rest.trim();
      if (isBlockScalarHeader(trimmedRest)) {
        arr.push(parseBlockScalar(lines, pos, indent, trimmedRest));
        continue;
      }
      const kv = splitKeyValue(rest);
      if (kv) {
        const obj: Record<string, unknown> = {};
        const [k, v] = kv;
        if (isBlockScalarHeader(v)) setOwnProp(obj, k, parseBlockScalar(lines, pos, indent + 2, v));
        else if (v !== '') setOwnProp(obj, k, parseScalar(v));
        else setOwnProp(obj, k, parseBlock(lines, pos, indent + 2));
        while (pos.i < lines.length) {
          const sub = lines[pos.i];
          if (sub.blank || sub.commentOnly) { pos.i++; continue; }
          if (sub.indent <= indent) break;
          const kv2 = splitKeyValue(sub.text);
          if (!kv2) break;
          const [k2, v2] = kv2;
          pos.i++;
          if (isBlockScalarHeader(v2)) setOwnProp(obj, k2, parseBlockScalar(lines, pos, sub.indent, v2));
          else setOwnProp(obj, k2, v2 !== '' ? parseScalar(v2) : parseBlock(lines, pos, sub.indent + 1));
        }
        arr.push(obj);
      } else {
        arr.push(parseScalar(rest));
      }
    }
    return arr;
  }
  if (splitKeyValue(first.text)) {
    const obj: Record<string, unknown> = {};
    while (pos.i < lines.length) {
      const ln = lines[pos.i];
      if (ln.blank || ln.commentOnly) { pos.i++; continue; }
      if (ln.indent !== indent) break;
      const kv = splitKeyValue(ln.text);
      if (!kv) throw new Error(`Expected "key: value" but got: ${ln.text}`);
      const [k, v] = kv;
      pos.i++;
      if (isBlockScalarHeader(v)) {
        setOwnProp(obj, k, parseBlockScalar(lines, pos, indent, v));
      } else if (v !== '') {
        setOwnProp(obj, k, parseScalar(v));
      } else {
        setOwnProp(obj, k, parseBlock(lines, pos, indent + 1));
      }
    }
    return obj;
  }
  const val = parseScalar(first.text);
  pos.i++;
  return val;
}

export function parseYamlSubset(src: string): unknown {
  const rawLines = src.split(/\r?\n/);
  if (rawLines.length > 0 && rawLines[rawLines.length - 1] === '' && /\r?\n$/.test(src)) {
    rawLines.pop();
  }
  const lines: Line[] = [];
  let sawDocStart = false;
  let sawDocEnd = false;
  let sawContent = false;
  for (const raw of rawLines) {
    const trimmed = raw.trim();
    if (trimmed === '---') {
      if (sawContent || sawDocStart) {
        throw new Error('Multiple YAML documents are not supported');
      }
      sawDocStart = true;
      continue;
    }
    if (trimmed === '...') {
      sawDocEnd = true;
      continue;
    }
    if (trimmed === '') {
      if (sawContent) lines.push({ indent: 0, text: '', raw, blank: true });
      continue;
    }
    const leading = raw.slice(0, raw.length - raw.trimStart().length);
    if (leading.includes('\t')) throw new Error('Tabs are not allowed for YAML indentation');
    const indent = leading.length;
    if (trimmed.startsWith('#')) {
      if (sawContent) lines.push({ indent, text: '', raw, commentOnly: true });
      continue;
    }
    if (sawDocEnd) {
      throw new Error('Multiple YAML documents are not supported');
    }
    const clean = stripComment(raw);
    if (clean.trim() === '') continue;
    sawContent = true;
    lines.push({ indent, text: clean.trim(), raw });
  }
  if (!lines.length) return null;
  const pos = { i: 0 };
  const out = parseBlock(lines, pos, lines[0].indent);
  while (pos.i < lines.length && (lines[pos.i].blank || lines[pos.i].commentOnly)) pos.i++;
  if (pos.i < lines.length) throw new Error(`Unexpected content at line: ${lines[pos.i].text}`);
  return out;
}

function yamlScalarOut(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'null';
  const s = String(v);
  if (
    s === '' ||
    /[:#\r\n\t]|^\s|\s$|^[\[\]{}"'\-+?&*!|>%@`]|^(?:true|false|null|~)$/i.test(s) ||
    /^[+-]?(?:\.inf|\.nan)$/i.test(s) ||
    /^[+-]?0[xXoObB][0-9a-fA-F_]+$/.test(s) ||
    /^[+-]?0\d+$/.test(s) ||
    /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s) ||
    /^[+-]?\d+[eE][+-]?\d+$/.test(s)
  ) {
    return JSON.stringify(s);
  }
  return s;
}

function yamlKeyOut(k: string): string {
  return yamlScalarOut(k);
}

export function toYaml(value: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (Array.isArray(value)) {
    if (!value.length) return '[]';
    return value
      .map((item) => {
        if (Array.isArray(item)) {
          if (!item.length) return `${pad}- []`;
          const inner = toYaml(item, indent + 1).split('\n');
          return `${pad}-\n${inner.join('\n')}`;
        }
        if (item !== null && typeof item === 'object') {
          const entries = Object.entries(item as Record<string, unknown>);
          if (!entries.length) return `${pad}- {}`;
          const inner = toYaml(item, indent + 1).split('\n');
          return inner.length > 1
            ? `${pad}- ${inner[0].trimStart()}\n${inner.slice(1).join('\n')}`
            : `${pad}- ${inner[0].trimStart()}`;
        }
        return `${pad}- ${yamlScalarOut(item)}`;
      })
      .join('\n');
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (!entries.length) return '{}';
    return entries
      .map(([k, v]) => {
        const keyOut = yamlKeyOut(k);
        if (Array.isArray(v)) {
          return v.length ? `${pad}${keyOut}:\n${toYaml(v, indent + 1)}` : `${pad}${keyOut}: []`;
        }
        if (v !== null && typeof v === 'object') {
          return Object.keys(v as Record<string, unknown>).length
            ? `${pad}${keyOut}:\n${toYaml(v, indent + 1)}`
            : `${pad}${keyOut}: {}`;
        }
        return `${pad}${keyOut}: ${yamlScalarOut(v)}`;
      })
      .join('\n');
  }
  return `${pad}${yamlScalarOut(value)}`;
}
