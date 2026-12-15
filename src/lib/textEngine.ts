// Shared text engine — pure functions for the Text & Markdown family (batch 9).
// Every function is node-verifiable; the component only renders their results.

/** Split text into clean words: punctuation stripped from each word. */
export function cleanWords(text: string): string[] {
  return text
    .trim()
    .split(/[\s_\-]+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean);
}

/** Uppercase the first letter of each whitespace-delimited word, including Unicode letters. */
export function toTitleCase(text: string): string {
  return text.replace(/[\p{L}\p{N}_]\S*/gu, word => word.toLowerCase().replace(/^./u, c => c.toUpperCase()));
}

export function toSnake(text: string): string {
  // Only snake case takes this Unicode-preserving path. Keep the legacy
  // separators and strip punctuation without deleting non-ASCII letters.
  return text.normalize('NFC').split(/[\s_-]+/)
    .map(word => (word.match(/[\p{L}\p{N}]\p{M}*(?:[\u200C\u200D]\p{L}\p{M}*)*/gu) ?? [])
      .join('').toLowerCase().normalize('NFC'))
    .filter(Boolean).join('_');
}
export function toConstant(text: string): string {
  return cleanWords(text).map((w) => w.toUpperCase()).join('_');
}
export function toDot(text: string): string {
  return cleanWords(text).map((w) => w.toLowerCase()).join('.');
}
export function toPath(text: string): string {
  return cleanWords(text).map((w) => w.toLowerCase()).join('/');
}
export function toKebab(text: string): string {
  return cleanWords(text).map((w) => w.toLowerCase()).join('-');
}

/** Words appearing 2+ times, most frequent first. */
export function findDuplicateWords(text: string): Array<{ word: string; count: number }> {
  const counts = new Map<string, number>();
  for (const w of text.toLowerCase().match(/[a-z0-9']+/g) || []) {
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));
}

/** Phrases of 3–5 words repeated 2+ times, longest/most frequent first. */
export function findRepeatedPhrases(
  text: string,
  minWords = 3,
  maxWords = 5
): Array<{ phrase: string; count: number }> {
  const words = (text.toLowerCase().match(/[a-z0-9']+/g) || []).filter(Boolean);
  const counts = new Map<string, number>();
  for (let n = minWords; n <= maxWords; n++) {
    for (let i = 0; i + n <= words.length; i++) {
      const phrase = words.slice(i, i + n).join(' ');
      counts.set(phrase, (counts.get(phrase) || 0) + 1);
    }
  }
  // Drop a shorter phrase that is entirely contained in a longer repeated one
  // with the same count (keeps the list readable).
  const out = [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .map(([phrase, count]) => ({ phrase, count }))
    .sort((a, b) => b.count - a.count || b.phrase.length - a.phrase.length);
  return out.filter(
    (p) => !out.some((q) => q !== p && q.count === p.count && q.phrase.includes(p.phrase))
  );
}

/**
 * Reflow hard-wrapped lines into flowing paragraphs: a single newline becomes
 * a space, a blank line (paragraph break) is preserved. Never glues words and
 * never deletes paragraph breaks — the old version did both.
 */
export function formatLineBreaks(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((para) => para.replace(/\n/g, ' ').replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n\n');
}

/** Caption formatting: trim each line, capitalize sentences, keep blank lines. */
export function formatCaption(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => {
      const t = line.replace(/[ \t]+/g, ' ').trim();
      if (!t) return '';
      return t.charAt(0).toUpperCase() + t.slice(1);
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

const SMALL_CAPS: Record<string, string> = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
  j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};
export function toSmallCaps(text: string): string {
  return text.replace(/[a-z]/g, (c) => SMALL_CAPS[c] || c);
}

export interface CleanOptions {
  trimLines: boolean;
  collapseSpaces: boolean;
  removeEmptyLines: boolean;
  removeDuplicateLines: boolean;
  fixPunctuationSpacing: boolean;
  normalizeQuotes: boolean;
}
export const DEFAULT_CLEAN: CleanOptions = {
  trimLines: true,
  collapseSpaces: true,
  removeEmptyLines: true,
  removeDuplicateLines: false,
  fixPunctuationSpacing: true,
  normalizeQuotes: true,
};

/** Real text cleaning — the old tool returned its input byte-identical. */
export function cleanText(text: string, opts: CleanOptions = DEFAULT_CLEAN): string {
  let lines = text.replace(/\r\n/g, '\n').split('\n');
  if (opts.trimLines) lines = lines.map((l) => l.trim());
  if (opts.collapseSpaces) lines = lines.map((l) => l.replace(/[ \t]+/g, ' '));
  if (opts.removeEmptyLines) lines = lines.filter((l) => l.length > 0);
  if (opts.removeDuplicateLines) lines = Array.from(new Set(lines));
  let out = lines.join('\n');
  if (opts.fixPunctuationSpacing) {
    // Protect emails and URLs first — the spacing rules would otherwise
    // break "hello@example.com" into "hello@example. com" (found live
    // 2026-12-05). The dot rule only fires before an uppercase letter, so
    // domains and decimals ("3.14") are left alone.
    const protectedParts: string[] = [];
    out = out.replace(/(https?:\/\/[^\s]+|[\w.+-]+@[\w-]+\.[\w.]+)/g, (m) => {
      protectedParts.push(m);
      return `\u0000${protectedParts.length - 1}\u0000`;
    });
    out = out
      .replace(/\s+([,.!?;:])/g, '$1')
      .replace(/([,;:])([A-Za-z0-9])/g, '$1 $2')
      .replace(/([!?])([A-Za-z0-9])/g, '$1 $2')
      .replace(/\.([A-Z])/g, '. $1')
      .replace(/\(\s+/g, '(')
      .replace(/\s+\)/g, ')');
    out = out.replace(/\u0000(\d+)\u0000/g, (_, n) => protectedParts[Number(n)]);
  }
  if (opts.normalizeQuotes) {
    out = out.replace(/[""]/g, '"').replace(/['']/g, "'");
  }
  return out.trim();
}

export const QUOTES: Array<{ text: string; author: string }> = [
  { text: 'The best way to predict the future is to invent it.', author: 'Alan Kay' },
  { text: 'Simplicity is the soul of efficiency.', author: 'Austin Freeman' },
  { text: 'First, solve the problem. Then, write the code.', author: 'John Johnson' },
  { text: 'It is not the strongest of the species that survives, but the most adaptable.', author: 'Charles Darwin' },
  { text: 'What we think, we become.', author: 'Buddha' },
  { text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs' },
  { text: 'In the middle of difficulty lies opportunity.', author: 'Albert Einstein' },
  { text: 'Whether you think you can or you think you can’t, you’re right.', author: 'Henry Ford' },
  { text: 'Action is the foundational key to all success.', author: 'Pablo Picasso' },
  { text: 'The journey of a thousand miles begins with one step.', author: 'Lao Tzu' },
  { text: 'Do what you can, with what you have, where you are.', author: 'Theodore Roosevelt' },
  { text: 'It always seems impossible until it’s done.', author: 'Nelson Mandela' },
  { text: 'Quality is not an act, it is a habit.', author: 'Aristotle' },
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'Everything should be made as simple as possible, but not simpler.', author: 'Albert Einstein' },
  { text: 'Stay hungry, stay foolish.', author: 'Stewart Brand' },
  { text: 'Knowledge is power.', author: 'Francis Bacon' },
  { text: 'The best time to plant a tree was twenty years ago. The second best time is now.', author: 'Chinese proverb' },
  { text: 'Well done is better than well said.', author: 'Benjamin Franklin' },
  { text: 'A little progress each day adds up to big results.', author: 'Unknown' },
  { text: 'Don’t watch the clock; do what it does. Keep going.', author: 'Sam Levenson' },
  { text: 'The future depends on what you do today.', author: 'Mahatma Gandhi' },
  { text: 'Believe you can and you’re halfway there.', author: 'Theodore Roosevelt' },
  { text: 'Strive not to be a success, but rather to be of value.', author: 'Albert Einstein' },
  { text: 'If you can dream it, you can do it.', author: 'Walt Disney' },
  { text: 'Success is not final, failure is not fatal: it is the courage to continue that counts.', author: 'Winston Churchill' },
  { text: 'Life is 10% what happens to us and 90% how we react to it.', author: 'Charles R. Swindoll' },
  { text: 'The only limit to our realization of tomorrow is our doubts of today.', author: 'Franklin D. Roosevelt' },
  { text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius' },
  { text: 'Everything you’ve ever wanted is on the other side of fear.', author: 'George Addair' },
];
export function randomQuote(): { text: string; author: string } {
  return QUOTES[Math.floor(Math.random() * QUOTES.length)];
}

const LOREM_SENTENCES = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
  'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  'Curabitur pretium tincidunt lacus, nulla gravida orci a odio.',
  'Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris.',
  'Integer in mauris eu nibh euismod gravida.',
  'Duis ac tellus et risus vulputate vehicula.',
  'Donec lobortis risus a elit, etiam tempor ut ullamcorper felis.',
  'Aenean commodo ligula eget dolor, aenean massa.',
  'Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus.',
  'Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem.',
  'Nulla consequat massa quis enim.',
  'Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu.',
  'In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo.',
  'Nullam dictum felis eu pede mollis pretium.',
  'Integer tincidunt, cras dapibus vivamus elementum semper nisi.',
  'Aenean vulputate eleifend tellus, aenean leo ligula, porttitor eu, consequat vitae, eleifend ac, enim.',
  'Aliquam lorem ante, dapibus in, viverra quis, feugiat a, tellus.',
];
export function loremIpsum(paragraphs: number, wordsPerParagraph: number): string {
  const out: string[] = [];
  for (let p = 0; p < paragraphs; p++) {
    const words: string[] = [];
    while (words.join(' ').split(/\s+/).length < wordsPerParagraph) {
      words.push(LOREM_SENTENCES[Math.floor(Math.random() * LOREM_SENTENCES.length)]);
    }
    out.push(words.join(' '));
  }
  return out.join('\n\n');
}

/** Extract literal mention labels, not an email domain or a shortened Unicode token. */
export function extractMentions(text: string): string[] {
  const stripped = text.replace(
    /(^|[^\p{L}\p{M}\p{N}._%+-])[\p{L}\p{M}\p{N}._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/gu,
    '$1 '
  );
  const matches = stripped.matchAll(
    /(?:^|[^\p{L}\p{M}\p{N}_@\u200C\u200D])(@[\p{L}\p{N}_][\p{L}\p{M}\p{N}_\u200C\u200D]*)/gu
  );
  const mentions = new Set<string>();
  for (const [, mention] of matches) {
    // Leave joiner-dependent labels out whole rather than returning a different prefix.
    if (!/[\u200C\u200D]/u.test(mention)) mentions.add(mention);
  }
  return Array.from(mentions);
}

/**
 * Phone numbers: US (555) 123-4567 / 555-123-4567, Indian +91 98765 43210,
 * and generic international +CC followed by 8–12 digits in 2 groups.
 */
export function extractPhones(text: string): string[] {
  const patterns = [
    /\+91[\s-]?\d{5}[\s-]?\d{5}/g,
    /(?:\+?1[\s-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g,
    /\+\d{1,3}[\s-]?\d{4,5}[\s-]?\d{4,5}/g,
  ];
  const found: string[] = [];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      const v = m[0].trim();
      if (!found.includes(v)) found.push(v);
    }
  }
  return found;
}

// Fancy text styles — Unicode code-point maps (bold/italic/mono/script/double-struck/circled).
function offsetMap(base: number, lower: number): (c: string) => string {
  return (c: string) => {
    const code = c.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(base + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(lower + code - 97);
    if (code >= 48 && code <= 57) return c;
    return c;
  };
}
export const FANCY_STYLES: Record<string, { label: string; map: (c: string) => string }> = {
  bold: { label: 'Bold', map: offsetMap(0x1d400, 0x1d41a) },
  italic: { label: 'Italic', map: offsetMap(0x1d434, 0x1d44e) },
  boldItalic: { label: 'Bold Italic', map: offsetMap(0x1d468, 0x1d482) },
  monospace: { label: 'Monospace', map: offsetMap(0x1d670, 0x1d68a) },
  script: { label: 'Script', map: offsetMap(0x1d4d0, 0x1d4ea) },
  doubleStruck: { label: 'Double-struck', map: offsetMap(0x1d538, 0x1d552) },
  circled: {
    label: 'Circled',
    map: (c: string) => {
      const code = c.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(0x24b6 + code - 65);
      if (code >= 97 && code <= 122) return String.fromCodePoint(0x24d0 + code - 97);
      return c;
    },
  },
};
export function fancyText(text: string, style: string): string {
  const fn = FANCY_STYLES[style]?.map || FANCY_STYLES.bold.map;
  return text.replace(/[A-Za-z]/g, fn);
}

/** HTML → Markdown: headings, bold/italic, links (keep the URL), lists, code, paragraphs. */
export function htmlToMarkdown(html: string): string {
  let md = html.replace(/\r\n/g, '\n');
  md = md.replace(/<!--[\s\S]*?-->/g, '');
  md = md.replace(/<h([1-6])[^>]*>(.*?)<\/h\1>/gi, (_, n, t) => `${'#'.repeat(Number(n))} ${t.trim()}\n\n`);
  md = md.replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**').replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**');
  md = md.replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*').replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*');
  md = md.replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`');
  md = md.replace(/<a[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gi, '[$2]($1)');
  md = md.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_, inner) => {
    let i = 0;
    return inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, t) => `${++i}. ${t.trim()}\n`) + '\n';
  });
  md = md.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_, inner) =>
    inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, t) => `- ${t.trim()}\n`).replace(/\s+$/, '') + '\n\n'
  );
  md = md.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, t) => `- ${t.trim()}\n`);
  md = md.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (_, t) => `${t.trim()}\n\n`);
  md = md.replace(/<br\s*\/?>/gi, '\n');
  md = md.replace(/<hr\s*\/?>/gi, '\n---\n\n');
  md = md.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, t) => `> ${t.trim()}\n\n`);
  md = md.replace(/<[^>]+>/g, '');
  md = md.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  md = md.replace(/\n{3,}/g, '\n\n').trim();
  return md;
}

/** Normalize Markdown source: blank line after headings, tidy lists, no trailing spaces. */
export function formatMarkdown(text: string): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let prevBlank = true;
  let prevHeading = false;
  let prevList = false;
  for (const raw of lines) {
    const line = raw.replace(/[ \t]+$/g, '');
    const isHeading = /^#{1,6}\s/.test(line);
    const isList = /^\s*([-*+]|\d+\.)\s/.test(line);
    const isBlank = line.trim() === '';
    if (isBlank) {
      if (!prevBlank) out.push('');
      prevBlank = true;
      prevHeading = false;
      prevList = false;
      continue;
    }
    // Blank line after a heading, before a heading that follows prose,
    // and before a list that follows prose.
    if ((!prevBlank && prevHeading) || (isHeading && !prevBlank) || (isList && !prevList && !prevBlank && !prevHeading)) {
      out.push('');
    }
    // Continuation lines under a list item get two-space indent.
    if (!isList && prevList) {
      out.push('  ' + line.trim());
    } else {
      out.push(line);
    }
    prevBlank = false;
    prevHeading = isHeading;
    prevList = isList;
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

/** Table of contents: indented by heading level, with GitHub-style anchor links. */
export function markdownToc(text: string): string {
  return text
    .split(/\r?\n/)
    .filter((l) => /^(#{1,6})\s+\S/.test(l))
    .map((l) => {
      const m = l.match(/^(#{1,6})\s+(.*)$/)!;
      const level = m[1].length;
      const title = m[2].trim();
      return `${'  '.repeat(level - 1)}- [${title}](#${slugifyHeading(title)})`;
    })
    .join('\n');
}

export interface TextAnalysis {
  topWords: Array<{ word: string; count: number }>;
  avgWordLength: number;
  avgSentenceLength: number;
  flesch: number;
  uniquePercent: number;
  longestWord: string;
  paragraphs: number;
}
export function analyzeTextDeep(text: string): TextAnalysis {
  const words = (text.toLowerCase().match(/[a-z0-9']+/g) || []).filter(Boolean);
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) || 0) + 1);
  const topWords = [...counts.entries()]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
  const sentences = text.trim() ? text.split(/[.!?]+/).filter((s) => s.trim()).length : 0;
  const syllables = words.reduce((acc, w) => {
    const m = w.toLowerCase().replace(/[^a-z]/g, '').match(/[aeiouy]+/g);
    return acc + Math.max(1, m ? m.length : 1);
  }, 0);
  const avgWordLength = words.length ? words.reduce((a, w) => a + w.length, 0) / words.length : 0;
  const avgSentenceLength = sentences ? words.length / sentences : 0;
  const flesch = words.length && sentences
    ? 206.835 - 1.015 * (words.length / sentences) - 84.6 * (syllables / words.length)
    : 0;
  const uniquePercent = words.length ? (counts.size / words.length) * 100 : 0;
  const longestWord = words.reduce((a, w) => (w.length > a.length ? w : a), '');
  const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
  return { topWords, avgWordLength, avgSentenceLength, flesch, uniquePercent, longestWord, paragraphs };
}

export function countParagraphs(text: string): number {
  return text.trim() ? text.trim().split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
}

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const CARD_RE = /\b(?:\d[ -]?){13,19}\b/g;
const IPV4_RE = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;

/** Redact emails, phones (US + Indian + intl), cards and IPs — plus a custom pattern. */
export function redactText(text: string, customPattern = '', replacement = '[REDACTED]'): string {
  let out = text.replace(EMAIL_RE, '[REDACTED EMAIL]');
  for (const p of extractPhones(text)) {
    out = out.split(p).join('[REDACTED PHONE]');
  }
  out = out.replace(CARD_RE, (m) => {
    const digits = m.replace(/\D/g, '');
    return digits.length >= 13 && digits.length <= 19 ? '[REDACTED CARD]' : m;
  });
  out = out.replace(IPV4_RE, '[REDACTED IP]');
  if (customPattern.trim()) {
    try {
      const re = new RegExp(customPattern, 'g');
      out = out.replace(re, replacement);
    } catch {
      // Invalid custom pattern: leave the text as-is rather than failing.
    }
  }
  return out;
}

/** Split into chunks of at most `limit` chars, never mid-word. */
export function splitThread(text: string, limit = 280): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > limit && cur) {
      chunks.push(cur.trim());
      cur = w;
    } else {
      cur = cur ? cur + ' ' + w : w;
    }
  }
  if (cur.trim()) chunks.push(cur.trim());
  return chunks;
}

export const SOCIAL_LIMITS: Array<{ platform: string; limit: number; note: string }> = [
  { platform: 'X (Twitter)', limit: 280, note: 'post' },
  { platform: 'Threads', limit: 500, note: 'post' },
  { platform: 'Bluesky', limit: 300, note: 'post' },
  { platform: 'Mastodon', limit: 500, note: 'toot' },
  { platform: 'Instagram caption', limit: 2200, note: 'caption' },
  { platform: 'LinkedIn post', limit: 3000, note: 'post' },
  { platform: 'Facebook post', limit: 63206, note: 'post' },
];
