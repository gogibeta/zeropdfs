/** Small, dependency-free helpers for the audited CSV round-trip tools. */
const BOM = '\uFEFF';

function validateDelimiter(delimiter: string) {
  if (delimiter.length !== 1 || /["\r\n]/.test(delimiter)) {
    throw new Error('Choose a single delimiter character other than a quote or line break.');
  }
}

/** Read the first logical record, counting separators only outside quoted cells. */
export function detectDelimiter(text: string): string {
  const candidates = [',', ';', '\t'];
  const counts = [0, 0, 0];
  let quoted = false;
  let hasRecord = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      hasRecord = true;
      if (quoted && text[i + 1] === '"') i++;
      else quoted = !quoted;
    } else if (!quoted) {
      if (c === '\n' || c === '\r') {
        if (hasRecord) break;
      } else {
        const column = candidates.indexOf(c);
        if (column >= 0) { counts[column]++; hasRecord = true; }
        else if (c.trim()) hasRecord = true;
      }
    }
  }
  return candidates[counts.indexOf(Math.max(...counts))];
}

/** Preserve field data verbatim. The initial UTF-8 BOM is not a header character. */
export function readDelimited(text: string, delimiter = ','): string[][] {
  validateDelimiter(delimiter);
  const source = text.startsWith(BOM) ? text.slice(1) : text;
  const rows: string[][] = [];
  let line: string[] = [];
  let field = '';
  let quoted = false;
  let afterQuote = false;
  let present = false;
  const pushCell = () => { line.push(field); field = ''; present = false; afterQuote = false; };
  const pushRow = () => {
    if (line.length || present) { pushCell(); rows.push(line); }
    line = [];
  };
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (source[i + 1] === '"') { field += '"'; i++; }
      else { quoted = false; afterQuote = true; }
      continue;
    }
    if (c === delimiter) { pushCell(); continue; }
    if (c === '\n' || c === '\r') {
      pushRow();
      if (c === '\r' && source[i + 1] === '\n') i++;
      continue;
    }
    if (afterQuote || (c === '"' && present)) {
      throw new Error(`Invalid quote in CSV record ${rows.length + 1}.`);
    }
    present = true;
    if (c === '"') quoted = true;
    else field += c;
  }
  if (quoted) throw new Error(`Unclosed quoted field in CSV record ${rows.length + 1}.`);
  pushRow();
  return rows;
}

export function writeDelimited(rows: readonly (readonly string[])[], delimiter = ',', withBom = false): string {
  validateDelimiter(delimiter);
  const escape = (cell: string) =>
    cell.includes(delimiter) || /["\r\n]|^\s|\s$/.test(cell)
      ? '"' + cell.replace(/"/g, '""') + '"'
      : cell;
  return (withBom ? BOM : '') + rows.map(row => row.length === 1 && row[0] === '' ? '""' : row.map(escape).join(delimiter)).join('\n');
}

export function csvRecords(text: string): Record<string, string>[] {
  const [headers, ...data] = readDelimited(text);
  if (!headers?.length || headers.some(h => !h.trim())) throw new Error('Use a nonempty name for every CSV column.');
  if (new Set(headers).size !== headers.length) throw new Error('Give every CSV column a unique name.');
  return data.map((row, index) => {
    if (row.length !== headers.length) {
      throw new Error(`CSV record ${index + 2} has ${row.length} fields; the header has ${headers.length}.`);
    }
    return Object.fromEntries(headers.map((key, i) => [key, row[i]]));
  });
}

/** JSON scalar values become cells; arrays and objects become compact JSON text. */
export function jsonTable(value: unknown): string[][] {
  const list = Array.isArray(value) ? value : [value];
  const rows = list.map((row, index) => {
    if (row === null || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error(`Use a JSON object for record ${index + 1}.`);
    }
    return row as Record<string, unknown>;
  });
  const fields = Array.from(new Set(rows.flatMap(row => Object.keys(row))));
  if (!fields.length) return [];
  return [
    fields,
    ...rows.map(row => fields.map(key => {
      const cell = Object.prototype.hasOwnProperty.call(row, key) ? row[key] : undefined;
      if (cell == null) return '';
      return typeof cell === 'object' ? JSON.stringify(cell) : String(cell);
    })),
  ];
}

export function parseJsonLines(input: string): unknown[] {
  const source = input.startsWith(BOM) ? input.slice(1) : input;
  return source.split(/\r\n|\n|\r/).flatMap((line, index) => {
    if (!line.trim()) return [];
    try {
      return [JSON.parse(line)];
    } catch {
      throw new Error(`Invalid JSON on line ${index + 1}.`);
    }
  });
}
