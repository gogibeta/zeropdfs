type CssLayout = 'minify' | 'format';
export interface CssLayoutResult {
  text: string;
  issue: string | null;
}

const whitespace = (ch: string | undefined) => ch !== undefined && /[ \t\n\f\r]/.test(ch);
const newline = (ch: string | undefined) => ch === '\n' || ch === '\f' || ch === '\r';
const hex = (ch: string | undefined) => ch !== undefined && /[0-9a-f]/i.test(ch);
const ident = (ch: string | undefined) => !!ch && /[-_a-z0-9\u0080-\uffff\\]/i.test(ch);

function escapeEnd(css: string, at: number, inString: boolean): number {
  let i = at + 1;
  if (i >= css.length || (!inString && newline(css[i]))) return -1;
  if (hex(css[i])) {
    const limit = i + 6;
    while (i < limit && hex(css[i])) i++;
    if (!whitespace(css[i])) return i;
  }
  return css[i] === '\r' && css[i + 1] === '\n' ? i + 2 : i + 1;
}

function stringEnd(css: string, at: number): number {
  const quote = css[at];
  for (let i = at + 1; i < css.length;) {
    const ch = css[i];
    if (ch === quote) return i + 1;
    if (newline(ch)) return -1;
    i = ch === '\\' ? escapeEnd(css, i, true) : i + 1;
    if (i < 0) return -1;
  }
  return -1;
}

// Unquoted CSS URLs are tokens in their own right. Do not interpret their
// contents as comments or brace structure, and never try to load the URL.
function rawUrlEnd(css: string, at: number): number | undefined {
  let i = at + 4;
  while (whitespace(css[i])) i++;
  if (css[i] === '"' || css[i] === "'") return undefined;
  for (; i < css.length;) {
    const ch = css[i];
    if (ch === ')') return i + 1;
    if (whitespace(ch)) {
      while (whitespace(css[i])) i++;
      return css[i] === ')' ? i + 1 : -1;
    }
    if (ch === '(' || ch === '"' || ch === "'") return -1;
    i = ch === '\\' ? escapeEnd(css, i, false) : i + 1;
    if (i < 0) return -1;
  }
  return -1;
}

/**
 * Change whitespace only at statement boundaries. Preserve string, escape,
 * comment, group, URL and custom-value bytes. Not a CSS grammar validator.
 */
export function rewriteCss(css: string, mode: CssLayout): CssLayoutResult {
  const preserve = (issue: string): CssLayoutResult => ({ text: css, issue });
  if (css.includes('\0')) return preserve('Input contains a null character.');
  if (css.length > 2_000_000) return preserve('This stylesheet is too large for this editor. Try one section at a time.');

  const out: string[] = [];
  const stack: string[] = [];
  let braces = 0;
  let otherGroups = 0;
  let opaqueAt: number | undefined;
  let boundary = false; // Keep the original beginning, including BOM/@charset placement.
  let statement = 0;
  let sawColon = false;
  const nextStatement = (at: number) => {
    boundary = true;
    statement = at;
    sawColon = false;
  };

  for (let i = 0; i < css.length;) {
    const ch = css[i];
    const structure = otherGroups === 0 && opaqueAt === undefined;
    if (whitespace(ch)) {
      const start = i++;
      while (whitespace(css[i])) i++;
      if (!boundary || !structure) out.push(css.slice(start, i));
      continue;
    }
    if (boundary && structure && mode === 'format') {
      const depth = ch === '}' ? braces - 1 : braces;
      out.push('\n', '  '.repeat(Math.min(100, Math.max(0, depth))));
    }
    boundary = false;

    if (ch === '"' || ch === "'" || ch === '\\' || (ch === '/' && css[i + 1] === '*')) {
      const end = ch === '\\' ? escapeEnd(css, i, false)
        : ch === '/' ? css.indexOf('*/', i + 2) + 2
        : stringEnd(css, i);
      if (end <= i + 1)
        return preserve(ch === '/' ? 'A comment is not closed.'
          : ch === '\\' ? 'An escape could not be read safely.' : 'A quoted string is not closed.');
      out.push(css.slice(i, end));
      i = end;
      continue;
    }
    if ((ch === 'u' || ch === 'U') && !ident(css[i - 1]) && css.slice(i, i + 4).toLowerCase() === 'url(') {
      const end = rawUrlEnd(css, i);
      if (end === -1) return preserve('A URL could not be read safely.');
      if (end !== undefined) { out.push(css.slice(i, end)); i = end; continue; }
    }
    if (ch === ':' && structure && !sawColon) {
      sawColon = true;
      // An escaped name could be a custom property; err on the side of
      // retaining its whitespace. This also protects some complex selectors.
      const name = css.slice(statement, i).replace(/\/\*[\s\S]*?\*\//g, ' ').trim();
      if (name.startsWith('--') || name.includes('\\')) opaqueAt = braces;
    }
    if (ch === '{' || ch === '(' || ch === '[') {
      stack.push(ch);
      if (ch === '{') {
        braces++;
        if (structure) nextStatement(i + 1);
      } else otherGroups++;
    } else if (ch === '}' || ch === ')' || ch === ']') {
      const open = ch === '}' ? '{' : ch === ')' ? '(' : '[';
      if (stack.pop() !== open) return preserve('Delimiters are not balanced.');
      if (ch === '}') {
        if (opaqueAt === braces && otherGroups === 0) opaqueAt = undefined;
        braces--;
        if (otherGroups === 0 && opaqueAt === undefined) nextStatement(i + 1);
      } else otherGroups--;
    } else if (ch === ';' && otherGroups === 0) {
      if (opaqueAt === braces) opaqueAt = undefined;
      if (opaqueAt === undefined) nextStatement(i + 1);
    }
    out.push(ch);
    i++;
  }
  if (stack.length) return preserve('Delimiters are not balanced.');
  if (boundary && mode === 'format') out.push('\n');
  return { text: out.join(''), issue: null };
}

export function formatCss(css: string): string { return rewriteCss(css, 'format').text; }
export function minifyCss(css: string): string { return rewriteCss(css, 'minify').text; }
