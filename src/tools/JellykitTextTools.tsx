import React, { useState } from 'react';
import { marked } from 'marked';
import { diffLines } from 'diff';
import { ToolDef } from '../data/tools';
import { analyzeText } from '../lib/dataDevEngine';
import { sanitizeHtml, downloadBlob } from '../lib/sanitize';

const MORSE: Record<string, string> = { a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.' };

function transformBySlug(slug: string, text: string, findStr = '', repStr = ''): string {
  const words = text.trim().split(/[\s_\-]+/).filter(Boolean);
  switch (slug) {
    case 'uppercase': return text.toUpperCase();
    case 'lowercase': return text.toLowerCase();
    case 'title-case': return text.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
    case 'sentence-case': return text.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
    case 'camel-case': return words.map((w, i) => i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
    case 'pascal-case': return words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
    case 'snake-case': return words.map((w) => w.toLowerCase()).join('_');
    case 'kebab-case': case 'slug-generator': return words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean).join('-');
    case 'constant-case': return words.map((w) => w.toUpperCase()).join('_');
    case 'dot-case': return words.map((w) => w.toLowerCase()).join('.');
    case 'path-case': return words.map((w) => w.toLowerCase()).join('/');
    case 'sort-lines': return text.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join('\n');
    case 'reverse-lines': return text.split(/\r?\n/).reverse().join('\n');
    case 'shuffle-lines': return text.split(/\r?\n/).sort(() => Math.random() - 0.5).join('\n');
    case 'remove-duplicate-lines': return Array.from(new Set(text.split(/\r?\n/))).join('\n');
    case 'remove-empty-lines': return text.split(/\r?\n/).filter((l) => l.trim()).join('\n');
    case 'remove-extra-spaces': case 'trim-whitespace': return text.replace(/[ \t]+/g, ' ').split(/\r?\n/).map((l) => l.trim()).join('\n');
    case 'line-numbers': return text.split(/\r?\n/).map((l, i) => `${i + 1}. ${l}`).join('\n');
    case 'line-break-formatter': return text.replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim();
    case 'whitespace-visualizer': return text.replace(/ /g, '·').replace(/\t/g, '→').replace(/\n/g, '↵\n');
    case 'find-replace': return findStr ? text.split(findStr).join(repStr) : text;
    case 'strip-html-tags': return text.replace(/<[^>]*>/g, '');
    case 'smart-quotes': return text.replace(/(^|\s)"/g, '$1“').replace(/"/g, '”').replace(/(^|\s)'/g, '$1‘').replace(/'/g, '’');
    case 'rot13': return text.replace(/[a-zA-Z]/g, (c) => String.fromCharCode((c <= 'Z' ? 90 : 122) >= (c.charCodeAt(0) + 13) ? c.charCodeAt(0) + 13 : c.charCodeAt(0) - 13));
    case 'morse-code': return text.toLowerCase().split('').map((c) => MORSE[c] || (c === ' ' ? '/' : '')).filter(Boolean).join(' ');
    case 'strikethrough-text': return text.split('').map((c) => c + '\u0336').join('');
    case 'upside-down-text': return text.split('').reverse().join('');
    case 'bold-text-generator': case 'fancy-text-generator': return text.replace(/[A-Za-z]/g, (c) => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 0x1D400 - 65 : 0x1D41A - 97)));
    case 'italic-text-generator': case 'cursive-text-generator': return text.replace(/[A-Za-z]/g, (c) => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 0x1D434 - 65 : 0x1D44E - 97)));
    case 'bubble-text': return text.replace(/[A-Za-z]/g, (c) => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 0x24B6 - 65 : 0x24D0 - 97)));
    case 'fancy-to-plain-text': return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    case 'extract-emails': return Array.from(new Set(text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g) || [])).join('\n');
    case 'extract-urls': return Array.from(new Set(text.match(/https?:\/\/[^\s"'<>]+/g) || [])).join('\n');
    case 'extract-hashtags': return Array.from(new Set(text.match(/#[A-Za-z0-9_]+/g) || [])).join('\n');
    case 'extract-mentions': return Array.from(new Set(text.match(/@[A-Za-z0-9_]+/g) || [])).join('\n');
    case 'extract-numbers': return (text.match(/-?\d+(\.\d+)?/g) || []).join('\n');
    case 'extract-phone-numbers': return Array.from(new Set(text.match(/(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4}/g) || [])).join('\n');
    case 'text-redactor': return text.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED EMAIL]').replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED ID]');
    case 'thread-splitter': {
      const chunks: string[] = [];
      for (let i = 0; i < text.length; i += 270) chunks.push(`[${chunks.length + 1}] ${text.slice(i, i + 270).trim()}`);
      return chunks.join('\n\n');
    }
    case 'hashtag-formatter': return words.map((w) => '#' + w.replace(/[^a-zA-Z0-9]/g, '')).filter((w) => w.length > 1).join(' ');
    case 'lorem-ipsum': return 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';
    case 'html-to-markdown': return text.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n').replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n').replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**').replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*').replace(/<[^>]+>/g, '');
    case 'markdown-toc': return text.split(/\r?\n/).filter((l) => /^#{1,4}\s/.test(l)).map((l) => `- ${l.replace(/^#+\s*/, '')}`).join('\n');
    case 'markdown-link-extractor': return Array.from(text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)).map((m) => `${m[1]}: ${m[2]}`).join('\n');
    default: return text;
  }
}

export default function JellykitTextTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const [text, setText] = useState(
    s.startsWith('markdown-')
      ? '# ZeroPDF Markdown\n\nWrite **clean** docs with [instant preview](https://zeropdf.pages.dev).\n\n## Features\n- 100% browser-side\n- Sanitized HTML preview'
      : s === 'lorem-ipsum'
      ? 'Click Transform or Copy to generate Lorem Ipsum placeholder copy.'
      : 'ZeroPDF runs 627 tools locally in your browser! Contact hello@example.com or visit https://zeropdf.pages.dev #privacy'
  );
  const [text2, setText2] = useState('ZeroPDF runs 627 super-fast tools locally in your browser!');
  const [findStr, setFindStr] = useState('');
  const [repStr, setRepStr] = useState('');
  const [copied, setCopied] = useState(false);
  // Case Converter mode: the slug has no transform of its own, so the user
  // picks one of the working case transforms below.
  const [caseMode, setCaseMode] = useState('lowercase');

  if (s === 'markdown-editor' || s === 'markdown-preview' || s === 'markdown-to-html' || s === 'markdown-formatter') {
    const rawHtml = marked.parse(text, { async: false }) as string;
    const safe = sanitizeHtml(rawHtml);
    return (
      <div className="space-y-3 text-xs">
        <div className="grid gap-4 md:grid-cols-2">
          <textarea rows={14} value={text} onChange={(e) => setText(e.target.value)} className="input-field font-mono" />
          {s === 'markdown-to-html' ? (
            <textarea rows={14} readOnly value={safe} className="input-field font-mono" />
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none rounded-xl border p-4 overflow-auto" dangerouslySetInnerHTML={{ __html: safe }} />
          )}
        </div>
        <button type="button" className="btn-primary" onClick={() => { navigator.clipboard.writeText(safe); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>
          {copied ? 'Copied HTML!' : 'Copy Sanitized HTML'}
        </button>
      </div>
    );
  }

  if (s === 'text-diff' || s === 'markdown-diff') {
    const parts = diffLines(text, text2);
    return (
      <div className="space-y-3 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} className="input-field font-mono" />
          <textarea rows={7} value={text2} onChange={(e) => setText2(e.target.value)} className="input-field font-mono" />
        </div>
        <pre className="rounded-xl border p-3 font-mono max-h-72 overflow-auto">
          {parts.map((p, i) => <div key={i} className={p.added ? 'bg-emerald-200/60 dark:bg-emerald-900/50' : p.removed ? 'bg-red-200/60 dark:bg-red-900/50' : ''}>{p.added ? '+ ' : p.removed ? '- ' : '  '}{p.value}</div>)}
        </pre>
      </div>
    );
  }

  const stats = analyzeText(text);
  const transformed = s === 'case-converter' ? transformBySlug(caseMode, text) : transformBySlug(s, text, findStr, repStr);

  return (
    <div className="space-y-4 text-xs">
      {s === 'case-converter' && (
        <div className="flex flex-wrap gap-2">
          {['uppercase', 'lowercase', 'title-case', 'sentence-case', 'camel-case', 'pascal-case', 'snake-case', 'kebab-case', 'constant-case', 'dot-case', 'path-case'].map((m) => (
            <button key={m} type="button" className={caseMode === m ? 'btn-primary' : 'btn-secondary'} onClick={() => setCaseMode(m)}>{m}</button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 font-mono">
        <div>Words: <strong>{stats.words}</strong></div>
        <div>Chars: <strong>{stats.chars}</strong></div>
        <div>Lines: <strong>{stats.lines}</strong></div>
        <div>Sentences: <strong>{stats.sentences}</strong></div>
        <div>Read: <strong>{stats.readingMinutes} min</strong></div>
      </div>

      {s === 'find-replace' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={findStr} onChange={(e) => setFindStr(e.target.value)} placeholder="Find text..." className="input-field" />
          <input value={repStr} onChange={(e) => setRepStr(e.target.value)} placeholder="Replace with..." className="input-field" />
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste or type input text..." className="input-field font-mono" />
        <textarea rows={9} readOnly value={transformed} className="input-field font-mono bg-neutral-50 dark:bg-[#171717]" />
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={() => { navigator.clipboard.writeText(transformed); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>
          {copied ? 'Copied!' : 'Copy Output'}
        </button>
        <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([transformed], { type: 'text/plain' }), 'converted.txt')}>Download .txt</button>
        <button type="button" className="btn-secondary" onClick={() => setText(transformed)}>Apply to Input</button>
      </div>
    </div>
  );
}
