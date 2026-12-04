/**
 * Minimal YAML subset parser + emitter (no dependency).
 * Supports what config-style YAML actually uses: mappings (nested by
 * indentation), lists, lists of maps, quoted/plain scalars, numbers,
 * booleans, null, flow collections ([a, b], {k: v}) and literal/folded
 * block scalars (| and >). Throws Error on malformed input.
 */

type Line = { indent: number; text: string };

function stripComment(line: string): string {
  let inS = false;
  let inD = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "'" && !inD) inS = !inS;
    else if (ch === '"' && !inS) {
      if (i === 0 || line[i - 1] !== '\\') inD = !inD;
    } else if (ch === '#' && !inS && !inD && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).trimEnd();
    }
  }
  return line;
}

function parseScalar(raw: string): unknown {
  const s = raw.trim();
  if (s === '' || s === '~' || s === 'null' || s === 'Null' || s === 'NULL') return null;
  if (s === 'true' || s === 'True' || s === 'TRUE') return true;
  if (s === 'false' || s === 'False' || s === 'FALSE') return false;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    const inner = s.slice(1, -1);
    return s.startsWith('"') ? inner.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\') : inner.replace(/''/g, "'");
  }
  if (/^-?\d+$/.test(s)) return parseInt(s, 10);
  if (/^-?\d*\.\d+([eE][+-]?\d+)?$/.test(s)) return parseFloat(s);
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    return inner ? splitFlow(inner).map(parseScalar) : [];
  }
  if (s.startsWith('{') && s.endsWith('}')) {
    const inner = s.slice(1, -1).trim();
    const obj: Record<string, unknown> = {};
    if (!inner) return obj;
    for (const part of splitFlow(inner)) {
      const idx = part.indexOf(':');
      if (idx === -1) throw new Error(`Invalid mapping in flow: ${part}`);
      obj[part.slice(0, idx).trim()] = parseScalar(part.slice(idx + 1));
    }
    return obj;
  }
  return s;
}

function splitFlow(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let inS = false;
  let inD = false;
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "'" && !inD) inS = !inS;
    else if (ch === '"' && !inS) inD = !inD;
    else if (!inS && !inD) {
      if (ch === '[' || ch === '{') depth++;
      else if (ch === ']' || ch === '}') depth--;
      else if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function splitKeyValue(text: string): [string, string] | null {
  let inS = false;
  let inD = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "'" && !inD) inS = !inS;
    else if (ch === '"' && !inS) inD = !inD;
    else if (ch === ':' && !inS && !inD && (i === text.length - 1 || /\s/.test(text[i + 1]))) {
      return [text.slice(0, i).trim(), text.slice(i + 1).trim()];
    }
  }
  return null;
}

function parseBlock(lines: Line[], pos: { i: number }, indent: number): unknown {
  if (pos.i >= lines.length) return null;
  const first = lines[pos.i];
  if (first.indent < indent) return null;
  if (first.text.startsWith('- ') || first.text === '-') {
    const arr: unknown[] = [];
    while (pos.i < lines.length) {
      const ln = lines[pos.i];
      if (ln.indent !== indent || !(ln.text.startsWith('- ') || ln.text === '-')) break;
      const rest = ln.text === '-' ? '' : ln.text.slice(2);
      pos.i++;
      if (!rest.trim()) {
        arr.push(parseBlock(lines, pos, indent + 1));
        continue;
      }
      const kv = splitKeyValue(rest);
      if (kv) {
        // "- key: value" starts an inline map; following deeper lines belong to it
        const obj: Record<string, unknown> = {};
        const [k, v] = kv;
        if (v !== '') obj[k] = parseScalar(v);
        else obj[k] = parseBlock(lines, pos, indent + 2);
        while (pos.i < lines.length && lines[pos.i].indent > indent) {
          const sub = lines[pos.i];
          const kv2 = splitKeyValue(sub.text);
          if (!kv2) break;
          const [k2, v2] = kv2;
          pos.i++;
          obj[k2] = v2 !== '' ? parseScalar(v2) : parseBlock(lines, pos, sub.indent + 1);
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
      if (ln.indent !== indent) break;
      const kv = splitKeyValue(ln.text);
      if (!kv) throw new Error(`Expected "key: value" but got: ${ln.text}`);
      const [k, v] = kv;
      pos.i++;
      if (v === '|' || v === '>' || v === '|-' || v === '>-') {
        const parts: string[] = [];
        while (pos.i < lines.length && lines[pos.i].indent > indent) { parts.push(lines[pos.i].text); pos.i++; }
        obj[k] = v.startsWith('>') ? parts.join(' ').trim() : parts.join('\n');
      } else if (v !== '') {
        obj[k] = parseScalar(v);
      } else {
        obj[k] = parseBlock(lines, pos, indent + 1);
      }
    }
    return obj;
  }
  // Plain scalar document
  const val = parseScalar(first.text);
  pos.i++;
  return val;
}

export function parseYamlSubset(src: string): unknown {
  const rawLines = src.split(/\r?\n/);
  const lines: Line[] = [];
  for (const raw of rawLines) {
    if (raw.trim() === '' || raw.trim().startsWith('#')) continue;
    if (raw.trim() === '---' || raw.trim() === '...') continue;
    const clean = stripComment(raw);
    if (clean.trim() === '') continue;
    const indent = clean.length - clean.trimStart().length;
    lines.push({ indent, text: clean.trim() });
  }
  if (!lines.length) return null;
  const pos = { i: 0 };
  const out = parseBlock(lines, pos, lines[0].indent);
  if (pos.i < lines.length) throw new Error(`Unexpected content at line: ${lines[pos.i].text}`);
  return out;
}

function yamlScalarOut(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  const s = String(v);
  if (s === '' || /[:#\n]|^\s|\s$/.test(s) || /^(true|false|null|~|\d+(\.\d+)?)$/.test(s)) {
    return JSON.stringify(s);
  }
  return s;
}

export function toYaml(value: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (Array.isArray(value)) {
    if (!value.length) return '[]';
    return value
      .map((item) => {
        if (item !== null && typeof item === 'object') {
          const inner = toYaml(item, indent + 1).split('\n');
          return `${pad}- ${inner[0].trimStart()}\n${inner.slice(1).join('\n')}`;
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
        if (Array.isArray(v)) {
          return v.length ? `${pad}${k}:\n${toYaml(v, indent + 1)}` : `${pad}${k}: []`;
        }
        if (v !== null && typeof v === 'object') {
          return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
        }
        return `${pad}${k}: ${yamlScalarOut(v)}`;
      })
      .join('\n');
  }
  return `${pad}${yamlScalarOut(value)}`;
}
