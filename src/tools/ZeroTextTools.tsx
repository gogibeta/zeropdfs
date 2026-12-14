import React, { useState } from 'react';
import { marked } from 'marked';
import { diffLines } from 'diff';
import type { ToolDef } from '../data/tools';
import { analyzeText } from '../lib/dataDevEngine';
import { sanitizeHtml, downloadBlob } from '../lib/sanitize';
import {
  toTitleCase, toSnake, toConstant, toDot, toPath, toKebab, findDuplicateWords, findRepeatedPhrases,
  formatLineBreaks, formatCaption, toSmallCaps, cleanText, DEFAULT_CLEAN, type CleanOptions,
  QUOTES, randomQuote, loremIpsum, extractMentions, extractPhones, FANCY_STYLES, fancyText,
  htmlToMarkdown, formatMarkdown, markdownToc, analyzeTextDeep, countParagraphs, redactText,
  splitThread, SOCIAL_LIMITS,
} from '../lib/textEngine';

const MORSE: Record<string, string> = { a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'--.',q:'--.-',r:'-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.' };

// Upside-down flip map — the old tool only reversed the string, no flipping.
const FLIP: Record<string, string> = {
  a:'ɐ',b:'q',c:'ɔ',d:'p',e:'ǝ',f:'ɟ',g:'ƃ',h:'ɥ',i:'ᴉ',j:'ɾ',k:'ʞ',l:'l',m:'ɯ',n:'u',o:'o',p:'d',q:'b',r:'ɹ',s:'s',t:'ʇ',u:'n',v:'ʌ',w:'ʍ',x:'x',y:'ʎ',z:'z',
  A:'∀',B:'ᗺ',C:'Ɔ',D:'ᗡ',E:'Ǝ',F:'Ⅎ',G:'⅁',H:'H',I:'I',J:'ſ',K:'ʞ',L:'˥',M:'W',N:'N',O:'O',P:'Ԁ',Q:'Ό',R:'ᴚ',S:'S',T:'⊥',U:'∩',V:'Λ',W:'M',X:'X',Y:'⅄',Z:'Z',
  '0':'0','1':'Ɩ','2':'ᄅ','3':'Ɛ','4':'ㄣ','5':'ϛ','6':'9','7':'ㄥ','8':'8','9':'6',
  '.':'˙',',':"'",'!':'¡','?':'¿','(':')',')':'(','[':']',']':'[','{':'}','}':'{','<':'>','>':'<','&':'⅋','_':'‾','"':'„',"'":',',
};

const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : undefined;
function textClusters(text: string): string[] {
  // Native graphemes retain joined emoji and combining marks. Even the
  // fallback keeps whole code points instead of splitting surrogate pairs.
  return segmenter ? Array.from(segmenter.segment(text), item => item.segment) : Array.from(text);
}

function transformBySlug(slug: string, text: string, findStr = '', repStr = '', extra = ''): string {
  const words = text.trim().split(/[\s_\-]+/).filter(Boolean);
  switch (slug) {
    case 'uppercase': return text.toUpperCase();
    case 'lowercase': return text.toLowerCase();
    case 'title-case': return toTitleCase(text);
    case 'sentence-case': return text.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
    case 'camel-case': return words.map((w, i) => i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
    case 'pascal-case': return words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
    // Case transforms now strip punctuation per word (the old split kept
    // "hello_world,_this_is_a_zeropdf_test_123!" half-punctuated).
    case 'snake-case': return toSnake(text);
    case 'kebab-case': case 'slug-generator': return toKebab(text);
    case 'constant-case': return toConstant(text);
    case 'dot-case': return toDot(text);
    case 'path-case': return toPath(text);
    case 'sort-lines': return text.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join('\n');
    case 'reverse-lines': return text.split(/\r?\n/).reverse().join('\n');
    case 'shuffle-lines': return text.split(/\r?\n/).sort(() => Math.random() - 0.5).join('\n');
    case 'remove-duplicate-lines': return Array.from(new Set(text.split(/\r?\n/))).join('\n');
    case 'remove-empty-lines': return text.split(/\r?\n/).filter((l) => l.trim()).join('\n');
    case 'remove-extra-spaces': case 'trim-whitespace': return text.replace(/[ \t]+/g, ' ').split(/\r?\n/).map((l) => l.trim()).join('\n');
    case 'line-numbers': return text.split(/\r?\n/).map((l, i) => `${i + 1}. ${l}`).join('\n');
    // Single newlines become spaces; paragraph breaks (\n\n) survive.
    case 'line-break-formatter': return formatLineBreaks(text);
    case 'caption-formatter': return formatCaption(text);
    case 'whitespace-visualizer': return text.replace(/ /g, '·').replace(/\t/g, '→').replace(/\n/g, '↵\n');
    case 'find-replace': return findStr ? text.split(findStr).join(repStr) : text;
    case 'strip-html-tags': return text.replace(/<[^>]*>/g, '');
    case 'smart-quotes': return text.replace(/(^|\s)"/g, '$1“').replace(/"/g, '”').replace(/(^|\s)'/g, '$1‘').replace(/'/g, '’');
    case 'rot13': return text.replace(/[a-zA-Z]/g, (c) => String.fromCharCode((c <= 'Z' ? 90 : 122) >= (c.charCodeAt(0) + 13) ? c.charCodeAt(0) + 13 : c.charCodeAt(0) - 13));
    case 'morse-code': return text.toLowerCase().split('').map((c) => MORSE[c] || (c === ' ' ? '/' : '')).filter(Boolean).join(' ');
    case 'strikethrough-text': return textClusters(text).map((c) => c + '\u0336').join('');
    case 'upside-down-text': return textClusters(text).map((c) => FLIP[c] ?? c).reverse().join('');
    case 'bold-text-generator': return text.replace(/[A-Za-z]/g, (c) => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 0x1D400 - 65 : 0x1D41A - 97)));
    case 'fancy-text-generator': return fancyText(text, extra || 'bold');
    case 'cursive-text-generator': return fancyText(text, 'script');
    case 'italic-text-generator': return text.replace(/[A-Za-z]/g, (c) => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 0x1D434 - 65 : 0x1D44E - 97)));
    case 'bubble-text': return text.replace(/[A-Za-z]/g, (c) => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 0x24B6 - 65 : 0x24D0 - 97)));
    case 'small-caps-text': return toSmallCaps(text);
    case 'fancy-to-plain-text': return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    case 'extract-emails': return Array.from(new Set(text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g) || [])).join('\n');
    case 'extract-urls': return Array.from(new Set(text.match(/https?:\/\/[^\s"'<>]+/g) || [])).join('\n');
    case 'extract-hashtags': return Array.from(new Set(text.match(/#[A-Za-z0-9_]+/g) || [])).join('\n');
    // @example inside an email address is not a mention — emails are
    // stripped first.
    case 'extract-mentions': return extractMentions(text).join('\n');
    case 'extract-numbers': {
      // Retain Unicode minus, and read .5/-.5 as decimals without treating
      // the next component of a dot-separated version like 1.2.3 as .3.
      return Array.from(text.matchAll(/[-−]?\d+(?:\.\d+)?|[-−]\.\d+|(?:^|[^\d.])(\.\d+)/g), m => m[1] ?? m[0]).join('\n');
    }
    // US 3-3-4, Indian +91 5+5, and international formats.
    case 'extract-phone-numbers': return extractPhones(text).join('\n');
    // Emails, phones, cards (13–19 digits), IPv4, plus a custom pattern.
    case 'text-redactor': return redactText(text, extra, repStr || '[REDACTED]');
    case 'thread-splitter': return splitThread(text, Number(extra) || 280).map((c, i) => `[${i + 1}] ${c}`).join('\n\n');
    case 'hashtag-formatter': return words.map((w) => '#' + w.replace(/[^a-zA-Z0-9]/g, '')).filter((w) => w.length > 1).join(' ');
    case 'lorem-ipsum': return loremIpsum(3, 50);
    case 'html-to-markdown': return htmlToMarkdown(text);
    case 'markdown-toc': return markdownToc(text);
    case 'markdown-link-extractor': {
      const found: string[] = [];
      marked.walkTokens(marked.lexer(text), token => {
        // Only explicit inline links: exclude reference links, autolinks, code and images.
        if (token.type === 'link' && token.raw.startsWith('[') && token.raw.endsWith(')')) {
          found.push(`${token.text}: ${token.href}`);
        }
      });
      return found.join('\n');
    }
    default: return text;
  }
}

export default function ZeroTextTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const [text, setText] = useState(
    s.startsWith('markdown-')
      ? '# ZeroPDF Markdown\n\nWrite **clean** docs with [instant preview](https://zeropdf.cv/).\n\n## Features\n- 100% browser-side\n- Sanitized HTML preview'
      : s === 'lorem-ipsum'
      ? 'Click Generate to create Lorem Ipsum placeholder copy.'
      : 'ZeroPDF runs tools in your browser. Contact hello@example.com or visit https://zeropdf.cv/ #privacy'
  );
  const [text2, setText2] = useState('ZeroPDF runs PDF and image tools in your browser.');
  const [findStr, setFindStr] = useState('');
  const [repStr, setRepStr] = useState('');
  const [copied, setCopied] = useState(false);
  // Case Converter mode: the slug has no transform of its own, so the user
  // picks one of the working case transforms below.
  const [caseMode, setCaseMode] = useState('lowercase');
  const [loremParas, setLoremParas] = useState(3);
  const [loremWords, setLoremWords] = useState(50);
  const [fancyStyle, setFancyStyle] = useState('bold');
  const [cleanOpts, setCleanOpts] = useState<CleanOptions>(DEFAULT_CLEAN);
  const [redactCustom, setRedactCustom] = useState('');
  const [redactReplacement, setRedactReplacement] = useState('[REDACTED]');
  const [threadLimit, setThreadLimit] = useState(280);
  const [quote, setQuote] = useState(() => randomQuote());
  const [loremOut, setLoremOut] = useState('');

  const copy = (txt: string) => { navigator.clipboard.writeText(txt); setCopied(true); setTimeout(() => setCopied(false), 1200); };
  const dl = (txt: string, name: string) => downloadBlob(new Blob([txt], { type: 'text/plain' }), name);

  if (s === 'markdown-editor' || s === 'markdown-preview' || s === 'markdown-to-html' || s === 'markdown-formatter') {
    const rawHtml = marked.parse(text, { async: false }) as string;
    const safe = sanitizeHtml(rawHtml);
    const formatted = formatMarkdown(text);
    return (
      <div className="space-y-3 text-xs">
        <div className="grid gap-4 md:grid-cols-2">
          <textarea rows={14} value={text} onChange={(e) => setText(e.target.value)} className="input-field font-mono" />
          {s === 'markdown-to-html' ? (
            <textarea rows={14} readOnly value={safe} className="input-field font-mono" />
          ) : s === 'markdown-formatter' ? (
            <textarea rows={14} readOnly value={formatted} className="input-field font-mono" />
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none rounded-xl border p-4 overflow-auto" dangerouslySetInnerHTML={{ __html: safe }} />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(s === 'markdown-formatter' ? formatted : safe)}>
            {copied ? 'Copied!' : s === 'markdown-formatter' ? 'Copy Formatted Markdown' : 'Copy Sanitized HTML'}
          </button>
          {s === 'markdown-formatter' && (
            <button type="button" className="btn-secondary" onClick={() => setText(formatted)}>Apply formatting to input</button>
          )}
        </div>
        {s === 'markdown-formatter' && <p className="text-neutral-500">Formatting: blank line after headings, blank line before lists, list continuation indented, trailing spaces trimmed. The formatted source is on the right — the old version showed only a preview.</p>}
      </div>
    );
  }

  if (s === 'text-diff' || s === 'markdown-diff') {
    const parts = diffLines(text, text2);
    const plain = parts.map((p) => `${p.added ? '+ ' : p.removed ? '- ' : '  '}${p.value}`).join('');
    return (
      <div className="space-y-3 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} className="input-field font-mono" />
          <textarea rows={7} value={text2} onChange={(e) => setText2(e.target.value)} className="input-field font-mono" />
        </div>
        <pre className="rounded-xl border p-3 font-mono max-h-72 overflow-auto">
          {parts.map((p, i) => <div key={i} className={p.added ? 'bg-emerald-200/60 dark:bg-emerald-900/50' : p.removed ? 'bg-red-200/60 dark:bg-red-900/50' : ''}>{p.added ? '+ ' : p.removed ? '- ' : '  '}{p.value}</div>)}
        </pre>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(plain)}>{copied ? 'Copied!' : 'Copy diff'}</button>
          <button type="button" className="btn-secondary" onClick={() => dl(plain, 'diff.txt')}>Download diff (.txt)</button>
        </div>
      </div>
    );
  }

  if (s === 'duplicate-word-finder') {
    const dups = findDuplicateWords(text);
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} className="input-field font-mono" placeholder="Paste text…" />
        {dups.length === 0 ? (
          <div className="rounded-xl border p-4 text-neutral-500">No repeated words found.</div>
        ) : (
          <div className="rounded-xl border divide-y max-h-72 overflow-auto">
            {dups.map((d) => (
              <div key={d.word} className="flex justify-between p-2.5 font-mono"><span>{d.word}</span><strong>×{d.count}</strong></div>
            ))}
          </div>
        )}
        <button type="button" className="btn-primary" onClick={() => copy(dups.map((d) => `${d.word}: ${d.count}`).join('\n'))}>{copied ? 'Copied!' : 'Copy list'}</button>
      </div>
    );
  }

  if (s === 'repeated-phrase-finder') {
    const phrases = findRepeatedPhrases(text);
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} className="input-field font-mono" placeholder="Paste text…" />
        {phrases.length === 0 ? (
          <div className="rounded-xl border p-4 text-neutral-500">No phrase of 3–5 words repeats twice or more.</div>
        ) : (
          <div className="rounded-xl border divide-y max-h-72 overflow-auto">
            {phrases.map((p) => (
              <div key={p.phrase} className="flex justify-between gap-3 p-2.5"><span>“{p.phrase}”</span><strong className="font-mono shrink-0">×{p.count}</strong></div>
            ))}
          </div>
        )}
        <button type="button" className="btn-primary" onClick={() => copy(phrases.map((p) => `"${p.phrase}": ${p.count}`).join('\n'))}>{copied ? 'Copied!' : 'Copy list'}</button>
      </div>
    );
  }

  if (s === 'text-cleaner') {
    const cleaned = cleanText(text, cleanOpts);
    const labels: Array<[keyof CleanOptions, string]> = [
      ['trimLines', 'Trim each line'],
      ['collapseSpaces', 'Collapse multiple spaces'],
      ['removeEmptyLines', 'Remove empty lines'],
      ['removeDuplicateLines', 'Remove duplicate lines'],
      ['fixPunctuationSpacing', 'Fix spacing around punctuation'],
      ['normalizeQuotes', 'Normalize quotes to straight'],
    ];
    return (
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap gap-4">
          {labels.map(([key, label]) => (
            <label key={key} className="flex items-center gap-1.5">
              <input type="checkbox" checked={cleanOpts[key]} onChange={(e) => setCleanOpts({ ...cleanOpts, [key]: e.target.checked })} /> {label}
            </label>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} className="input-field font-mono" placeholder="Paste messy text…" />
          <textarea rows={9} readOnly value={cleaned} className="input-field font-mono bg-neutral-50 dark:bg-[#171717]" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(cleaned)}>{copied ? 'Copied!' : 'Copy cleaned text'}</button>
          <button type="button" className="btn-secondary" onClick={() => dl(cleaned, 'cleaned.txt')}>Download .txt</button>
          <button type="button" className="btn-secondary" onClick={() => setText(cleaned)}>Apply to Input</button>
        </div>
      </div>
    );
  }

  // Motivational quotes — their own slug (random-quote-generator). The old
  // quote-generator slug served this by mistake; a "quote generator" is a
  // price quote / estimate, which GST Invoice and Proforma Invoice already do.
  if (s === 'random-quote-generator') {
    return (
      <div className="space-y-4 text-xs">
        <div className="rounded-xl border p-6 text-center">
          <div className="text-lg font-serif italic">“{quote.text}”</div>
          <div className="mt-2 text-neutral-500">— {quote.author}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => setQuote(randomQuote())}>New quote</button>
          <button type="button" className="btn-secondary" onClick={() => copy(`"${quote.text}" — ${quote.author}`)}>{copied ? 'Copied!' : 'Copy quote'}</button>
        </div>
        <div className="rounded-xl border divide-y max-h-64 overflow-auto">
          {QUOTES.map((q, i) => (
            <button key={i} type="button" onClick={() => setQuote(q)} className="block w-full text-left p-2.5 hover:bg-neutral-100 dark:hover:bg-neutral-800">“{q.text}” <span className="text-neutral-500">— {q.author}</span></button>
          ))}
        </div>
      </div>
    );
  }

  // Price quote / estimate. The function is already done properly by GST
  // Invoice and Proforma Invoice — this page routes there instead of
  // building a third quote tool.
  if (s === 'quote-generator') {
    return (
      <div className="space-y-4 text-xs">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-5">
          <div className="font-semibold text-sm">Make a price quote or estimate</div>
          <p className="mt-1 text-neutral-500">A price quote is an invoice-style document — quote number, dates, line items, tax, discount, and a PDF. That tool already exists here, so pick the one that fits instead of a duplicate:</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <a href="/gst-invoice" className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-5 hover:border-blue-500">
            <div className="font-semibold text-sm">GST Invoice</div>
            <p className="mt-1 text-neutral-500">Full quote/invoice with line items, GST tax, discount and PDF download.</p>
            <div className="mt-3 font-semibold text-blue-600 dark:text-blue-400">Open GST Invoice →</div>
          </a>
          <a href="/proforma-invoice" className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-5 hover:border-blue-500">
            <div className="font-semibold text-sm">Proforma Invoice</div>
            <p className="mt-1 text-neutral-500">A proforma quote/estimate — same line items and PDF, without tax filing.</p>
            <div className="mt-3 font-semibold text-blue-600 dark:text-blue-400">Open Proforma Invoice →</div>
          </a>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-neutral-500">
          Looking for motivational quotes? They moved to <a href="/random-quote-generator" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">Random Quote Generator</a>.
        </div>
      </div>
    );
  }

  if (s === 'lorem-ipsum') {
    const out = loremOut || loremIpsum(loremParas, loremWords);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Paragraphs <input type="number" min={1} max={20} value={loremParas} onChange={(e) => setLoremParas(Math.max(1, Number(e.target.value)))} className="input-field" /></label>
          <label>Words per paragraph <input type="number" min={5} max={200} value={loremWords} onChange={(e) => setLoremWords(Math.max(5, Number(e.target.value)))} className="input-field" /></label>
        </div>
        <button type="button" className="btn-primary" onClick={() => setLoremOut(loremIpsum(loremParas, loremWords))}>Generate Lorem Ipsum</button>
        <textarea rows={10} readOnly value={out} className="input-field font-mono" />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(out)}>{copied ? 'Copied!' : 'Copy text'}</button>
          <button type="button" className="btn-secondary" onClick={() => dl(out, 'lorem-ipsum.txt')}>Download .txt</button>
        </div>
      </div>
    );
  }

  if (s === 'social-character-counter') {
    const len = text.length;
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} className="input-field font-mono" placeholder="Type or paste your post…" />
        <div className="rounded-xl border divide-y">
          {SOCIAL_LIMITS.map((p) => {
            const remaining = p.limit - len;
            const pct = Math.min(100, (len / p.limit) * 100);
            return (
              <div key={p.platform} className="p-3">
                <div className="flex justify-between font-mono"><span>{p.platform} ({p.note})</span><span className={remaining < 0 ? 'text-red-600 font-bold' : ''}>{len} / {p.limit} • {remaining >= 0 ? `${remaining} left` : `${-remaining} over`}</span></div>
                <div className="mt-1 h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                  <div className={`h-full ${remaining < 0 ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (s === 'text-analyzer') {
    const a = analyzeTextDeep(text);
    const fleschLabel = a.flesch >= 90 ? 'Very easy' : a.flesch >= 80 ? 'Easy' : a.flesch >= 70 ? 'Fairly easy' : a.flesch >= 60 ? 'Standard' : a.flesch >= 50 ? 'Fairly difficult' : a.flesch >= 30 ? 'Difficult' : 'Very difficult';
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} className="input-field font-mono" placeholder="Paste text to analyze…" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-xl border p-3 font-mono">
          <div>Avg word: <strong>{a.avgWordLength.toFixed(1)} chars</strong></div>
          <div>Avg sentence: <strong>{a.avgSentenceLength.toFixed(1)} words</strong></div>
          <div>Reading ease: <strong>{a.flesch.toFixed(0)} ({fleschLabel})</strong></div>
          <div>Unique words: <strong>{a.uniquePercent.toFixed(1)}%</strong></div>
          <div>Longest word: <strong>{a.longestWord || '—'}</strong></div>
          <div>Paragraphs: <strong>{a.paragraphs}</strong></div>
        </div>
        {a.topWords.length > 0 && (
          <div className="rounded-xl border divide-y">
            <div className="p-2.5 font-bold">Most frequent words</div>
            {a.topWords.map((w) => (
              <div key={w.word} className="flex justify-between p-2.5 font-mono"><span>{w.word}</span><strong>×{w.count}</strong></div>
            ))}
          </div>
        )}
        <button type="button" className="btn-primary" onClick={() => copy(`Avg word ${a.avgWordLength.toFixed(1)} chars, avg sentence ${a.avgSentenceLength.toFixed(1)} words, Flesch ${a.flesch.toFixed(0)} (${fleschLabel}), unique ${a.uniquePercent.toFixed(1)}%, paragraphs ${a.paragraphs}`)}>{copied ? 'Copied!' : 'Copy analysis'}</button>
      </div>
    );
  }

  if (s === 'paragraph-counter') {
    const n = countParagraphs(text);
    const stats = analyzeText(text);
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} className="input-field font-mono" placeholder="Paste text…" />
        <div className="rounded-xl border p-6 text-center">
          <div className="text-4xl font-bold">{n}</div>
          <div className="text-neutral-500 mt-1">paragraph{n === 1 ? '' : 's'} • {stats.words} words • {stats.lines} lines • {stats.sentences} sentences</div>
        </div>
        <p className="text-neutral-500">Paragraphs are separated by a blank line. Single line breaks inside a paragraph do not count.</p>
      </div>
    );
  }

  const stats = analyzeText(text);
  const extra = s === 'fancy-text-generator' ? fancyStyle : s === 'text-redactor' ? redactCustom : s === 'thread-splitter' ? String(threadLimit) : '';
  const transformed = s === 'case-converter' ? transformBySlug(caseMode, text) : transformBySlug(s, text, findStr, s === 'text-redactor' ? redactReplacement : repStr, extra);

  return (
    <div className="space-y-4 text-xs">
      {s === 'case-converter' && (
        <div className="flex flex-wrap gap-2">
          {['uppercase', 'lowercase', 'title-case', 'sentence-case', 'camel-case', 'pascal-case', 'snake-case', 'kebab-case', 'constant-case', 'dot-case', 'path-case'].map((m) => (
            <button key={m} type="button" className={caseMode === m ? 'btn-primary' : 'btn-secondary'} onClick={() => setCaseMode(m)}>{m}</button>
          ))}
        </div>
      )}
      {s === 'fancy-text-generator' && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(FANCY_STYLES).map(([key, st]) => (
            <button key={key} type="button" className={fancyStyle === key ? 'btn-primary' : 'btn-secondary'} onClick={() => setFancyStyle(key)}>{st.label}</button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 font-mono">
        <div>Words: <strong>{stats.words}</strong></div>
        <div>Chars: <strong>{stats.chars}</strong></div>
        <div>Lines: <strong>{stats.lines}</strong></div>
        <div>Paragraphs: <strong>{countParagraphs(text)}</strong></div>
        <div>Sentences: <strong>{stats.sentences}</strong></div>
        <div>Read: <strong>{stats.readingMinutes} min</strong></div>
      </div>

      {s === 'find-replace' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={findStr} onChange={(e) => setFindStr(e.target.value)} placeholder="Find text..." className="input-field" />
          <input value={repStr} onChange={(e) => setRepStr(e.target.value)} placeholder="Replace with..." className="input-field" />
        </div>
      )}

      {s === 'text-redactor' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={redactCustom} onChange={(e) => setRedactCustom(e.target.value)} placeholder="Custom pattern (regex, optional) e.g. SECRET-\d+" className="input-field font-mono" />
          <input value={redactReplacement} onChange={(e) => setRedactReplacement(e.target.value)} placeholder="Replacement text" className="input-field" />
        </div>
      )}

      {s === 'thread-splitter' && (
        <label className="block">Max characters per post <input type="number" value={threadLimit} onChange={(e) => setThreadLimit(Math.max(50, Number(e.target.value)))} className="input-field w-32" /></label>
      )}
      {s === 'text-redactor' && <p className="text-neutral-500">Redacts emails, phone numbers (US, Indian +91, international), card numbers (13–19 digits), IPv4 addresses — plus your custom pattern. An invalid pattern is ignored, never crashes.</p>}
      {s === 'thread-splitter' && <p className="text-neutral-500">Splits at word boundaries — never mid-word. Numbered [1], [2]… so a thread reads in order.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        <textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste or type input text..." className="input-field font-mono" />
        <textarea rows={9} readOnly value={transformed} className="input-field font-mono bg-neutral-50 dark:bg-[#171717]" />
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={() => copy(transformed)}>
          {copied ? 'Copied!' : 'Copy Output'}
        </button>
        <button type="button" className="btn-secondary" onClick={() => dl(transformed, 'converted.txt')}>Download .txt</button>
        <button type="button" className="btn-secondary" onClick={() => setText(transformed)}>Apply to Input</button>
      </div>
    </div>
  );
}
