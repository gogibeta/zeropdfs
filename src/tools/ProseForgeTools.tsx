import React, { useEffect, useState } from 'react';
import {
  pfHumanize, pfCheck, pfSimilarity, pfCode, pfCitations, pfInsertCitations, pfTaxonomy,
  pfProcessDocx, pfProcessXlsx, pfProcessZip, pfExtractDocxText, PF_CODE_EXT,
} from '../lib/proseforge';
import { downloadBlob } from '../lib/sanitize';

/**
 * ProseForge tools (user's proseforge.pages.dev, same Cloudflare account)
 * split into five separate ZeroPDF pages, same Rust/WASM engine and logic:
 * /ai-humanizer, /ai-pattern-checker, /document-similarity,
 * /code-comment-humanizer, /citation-inserter.
 */

const AI_SAMPLE = "Certainly! In today's fast-paced world, it is important to note that artificial intelligence plays a crucial role in the modern landscape. Furthermore, this comprehensive framework serves as a testament to robust innovation, and it delves into intricate data to utilize seamless tools. The system improved accuracy by 42.5% in 2024 (Smith, 2024), as shown in $E = mc^2$. Moreover, the loss landscape and financial leverage don't change, and researchers can visit https://example.com/research for more details [1].";

const CONTROLS: Array<[string, string, boolean]> = [
  ['synonym', '1 · Synonym Swapping', true], ['phrase', '2 · Phrase Rewriting', true], ['determiner', '3 · Determiner Swapping', false],
  ['voice_transform', '4 · Voice Transformations', false], ['sentence_fusion', '5 · Sentence Fusion', false], ['transition_injection', '6 · Transition Injection', false],
  ['clause_reorder', '7 · Clause & Word Reorder', false], ['nominalization', '8 · Nominalization / Verbalization', false], ['appositive', '9 · Appositive Insertion', false],
  ['discourse_rotation', '10 · Discourse Rotation', true], ['contractions', '11 · Contractions Swapping', true], ['ngram_breaking', '12 · N-Gram Chain Breaking', false],
  ['conceptual_bridging', '13 · Conceptual Bridging', false], ['info_reorder', '14 · Information Reordering', false],
];

function wordDiff(a: string, b: string): React.ReactNode {
  const A = a.split(/\s+/).filter(Boolean), B = b.split(/\s+/).filter(Boolean);
  if (A.length * Math.max(1, B.length) > 4e6) {
    const setB = new Set(B); const setA = new Set(A);
    return (<>
      <strong>Before:</strong> {A.map((w, i) => setB.has(w) ? <span key={i}>{w} </span> : <del key={i}>{w} </del>)}
      <br /><br />
      <strong>After:</strong> {B.map((w, i) => setA.has(w) ? <span key={i}>{w} </span> : <ins key={i}>{w} </ins>)}
    </>);
  }
  const dp = Array.from({ length: A.length + 1 }, () => new Uint32Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const left: React.ReactNode[] = [], right: React.ReactNode[] = []; let i = 0, j = 0, k = 0;
  while (i < A.length && j < B.length) {
    if (A[i] === B[j]) { left.push(<span key={k++}>{A[i]} </span>); right.push(<span key={k++}>{B[j]} </span>); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { left.push(<del key={k++}>{A[i]} </del>); i++; }
    else { right.push(<ins key={k++}>{B[j]} </ins>); j++; }
  }
  while (i < A.length) left.push(<del key={k++}>{A[i++]} </del>);
  while (j < B.length) right.push(<ins key={k++}>{B[j++]} </ins>);
  return (<><strong>Before:</strong> {left}<br /><br /><strong>After:</strong> {right}</>);
}

function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState('');
  return (
    <button type="button" className="btn-secondary text-xs" onClick={async () => {
      try { await navigator.clipboard.writeText(text); setDone('Copied ✓'); } catch { setDone('Copy failed'); }
      window.setTimeout(() => setDone(''), 1500);
    }}>{done || label}</button>
  );
}

function Humanizer() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [mode, setMode] = useState('Editorial');
  const [dialect, setDialect] = useState('keep');
  const [protectedTerms, setProtectedTerms] = useState('');
  const [voiceSample, setVoiceSample] = useState('');
  const [align, setAlign] = useState(100);
  const [ctl, setCtl] = useState<Record<string, boolean>>(() => Object.fromEntries(CONTROLS.map(([k, , on]) => [k, on])));
  const [zeroExpansion, setZeroExpansion] = useState(false);
  const [telemetry, setTelemetry] = useState('');
  const [stages, setStages] = useState<string[]>([]);
  const [diff, setDiff] = useState<React.ReactNode>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [blob, setBlob] = useState<{ blob: Blob; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const options = () => ({
    ...ctl,
    zero_expansion: zeroExpansion,
    mode, dialect,
    protected_terms: protectedTerms.split(',').map((s) => s.trim()).filter(Boolean),
    voice_sample: voiceSample,
    alignment_probability: align / 100,
  });
  const humanizeText = async (text: string) => (await pfHumanize(text, options())).output as string;

  const acceptFile = async (f: File | null) => {
    if (!f) return;
    setPendingFile(f);
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    if (['txt', 'md', 'tex', 'csv'].includes(ext)) setInput(await f.text());
    if (ext === 'docx') { try { setInput(await pfExtractDocxText(await f.arrayBuffer())); } catch { /* preview only */ } }
  };

  const run = async () => {
    setBusy(true); setError('');
    const t0 = performance.now();
    try {
      if (pendingFile) {
        const f = pendingFile;
        const ext = (f.name.split('.').pop() || '').toLowerCase();
        const fn = async (txt: string) => (txt.trim() ? humanizeText(txt) : txt);
        const codeFn = async (code: string, lang: string) => (await pfCode(code, lang, 'Intermediate', false)).output as string;
        let outBlob: Blob;
        if (ext === 'docx') outBlob = await pfProcessDocx(await f.arrayBuffer(), fn);
        else if (ext === 'xlsx') outBlob = await pfProcessXlsx(await f.arrayBuffer(), fn);
        else if (ext === 'zip') outBlob = await pfProcessZip(await f.arrayBuffer(), fn, codeFn);
        else if (PF_CODE_EXT[ext]) {
          const r = await pfCode(await f.text(), PF_CODE_EXT[ext], 'Intermediate', false);
          setOutput(r.output); outBlob = new Blob([r.output], { type: 'text/plain' });
        } else {
          const r = await pfHumanize(await f.text(), options());
          setOutput(r.output); outBlob = new Blob([r.output], { type: 'text/plain' });
        }
        const name = f.name.replace(/(\.[^.]+)$/, '-humanized$1');
        setBlob({ blob: outBlob, name });
        setTelemetry(`file=${f.name} · format=${ext} · processed in ${Math.round(performance.now() - t0)} ms · output ready as ${name} · C2PA/metadata scrubbed where present`);
        setPendingFile(null);
      } else {
        if (!input.trim()) { setOutput(''); return; }
        const r = await pfHumanize(input, options());
        setOutput(r.output);
        setBlob({ blob: new Blob([r.output], { type: 'text/plain' }), name: 'humanized.txt' });
        setTelemetry(`${Math.round(performance.now() - t0)} ms · words ${r.words_in} → ${r.words_out} · changes ${r.changes} · invisible removed ${r.invisible_removed} · fact audit: ${r.fact_audit_pass ? '100% PASS' : 'CHECK — facts differ'} (${(r.facts_before || []).length} fact tokens)`);
        setStages(r.stages || []);
        setDiff(wordDiff(input, r.output));
      }
    } catch (e) {
      setError((e as Error).message || 'Humanize failed.');
    } finally {
      setBusy(false);
    }
  };

  const words = input.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const AI_HINTS = ['delve', 'tapestry', 'landscape', 'realm', 'pivotal', 'crucial', 'intricate', 'showcase', 'underscore', 'underscores', 'highlight', 'vibrant', 'meticulous', 'comprehensive', 'robust', 'seamless', 'leverage', 'utilize', 'furthermore', 'moreover', 'additionally', 'notably', 'paramount', 'testament', 'beacon', 'elevate', 'foster', 'enhance', 'garner', 'enduring', 'renowned', 'versatile', 'holistic', 'synergy', 'paradigm', 'transformative', 'groundbreaking'];
  const tells = AI_HINTS.reduce((n, w) => n + words.filter((x) => x === w).length, 0);

  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">
        Paste text or drop a file (.docx .xlsx .csv .tex .md .txt .zip, source code). Documents are edited in place — layout, formulas and archives stay valid. Zero-width Unicode is purged and document author metadata (C2PA / core.xml) is scrubbed. Deterministic Rust/WASM engine, 100% in your browser.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <label className="text-xs font-medium">Input</label>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={12} className="input-field w-full" placeholder="Paste AI-sounding text here, or upload a file…" />
          <div className="text-xs text-neutral-500">{input.trim() ? `AI signals: ${tells} tell${tells === 1 ? '' : 's'} in ${words.length} words` : 'AI signals: —'}{pendingFile ? ` · file: ${pendingFile.name} (press Humanize)` : ''}</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary text-xs" onClick={() => setInput(AI_SAMPLE)}>Load AI sample</button>
            <label className="btn-secondary text-xs cursor-pointer">
              Upload file
              <input type="file" hidden accept=".docx,.xlsx,.csv,.tex,.md,.txt,.zip,.py,.c,.cpp,.java,.cs,.js,.ts,.go,.rs,.sql,.sh,.html,.css"
                onChange={(e) => { const f = e.target.files?.[0] || null; e.target.value = ''; void acceptFile(f); }} />
            </label>
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium">Output</label>
          <textarea value={output} readOnly rows={12} className="input-field w-full" placeholder="Humanized text appears here…" />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary text-xs" disabled={busy} onClick={run}>{busy ? 'Humanizing…' : 'Humanize'}</button>
            <CopyBtn text={output} />
            <button type="button" className="btn-secondary text-xs" disabled={!blob} onClick={() => blob && downloadBlob(blob.blob, blob.name)}>Download</button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-xs"><span className="font-medium">Mode</span>
          <select value={mode} onChange={(e) => setMode(e.target.value)} className="input-field w-full">
            {['Academic', 'Technical', 'Editorial', 'Executive', 'Casual', 'Email'].map((m) => <option key={m}>{m}</option>)}
          </select></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Dialect</span>
          <select value={dialect} onChange={(e) => setDialect(e.target.value)} className="input-field w-full">
            <option value="keep">Keep</option><option value="US">US</option><option value="UK">UK</option>
          </select></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Protected terms (comma separated)</span>
          <input value={protectedTerms} onChange={(e) => setProtectedTerms(e.target.value)} className="input-field w-full" placeholder="e.g. my product name, technical term" /></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Alignment probability ({align}%)</span>
          <input type="range" min={0} max={100} value={align} onChange={(e) => setAlign(Number(e.target.value))} className="w-full" /></label>
      </div>
      <label className="block space-y-1 text-xs"><span className="font-medium">Voice sample (optional — match this writing style)</span>
        <textarea value={voiceSample} onChange={(e) => setVoiceSample(e.target.value)} rows={2} className="input-field w-full" /></label>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary text-xs" onClick={() => {
          setCtl(Object.fromEntries(CONTROLS.map(([k]) => [k, ['synonym', 'discourse_rotation', 'contractions', 'determiner', 'clause_reorder', 'ngram_breaking', 'info_reorder'].includes(k)])));
          setZeroExpansion(true);
        }}>Zero-Expansion preset</button>
        <button type="button" className="btn-secondary text-xs" onClick={() => { setCtl(Object.fromEntries(CONTROLS.map(([k]) => [k, true]))); setZeroExpansion(false); }}>Max preset</button>
        <button type="button" className="btn-secondary text-xs" onClick={() => { setCtl(Object.fromEntries(CONTROLS.map(([k, , on]) => [k, on]))); setZeroExpansion(false); }}>Reset preset</button>
        {zeroExpansion && <span className="text-xs text-neutral-500">Zero-Expansion lock on: word count preserved.</span>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
        {CONTROLS.map(([k, label]) => (
          <label key={k} className="flex items-center gap-2">
            <input type="checkbox" checked={!!ctl[k]} onChange={(e) => setCtl({ ...ctl, [k]: e.target.checked })} /> {label}
          </label>
        ))}
      </div>

      {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
      {telemetry && <p className="text-xs font-mono text-neutral-500">{telemetry}</p>}
      {stages.length > 0 && <ul className="list-disc pl-5 text-xs text-neutral-500">{stages.map((s, i) => <li key={i}>{s}</li>)}</ul>}
      {diff && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 text-xs leading-relaxed">{diff}</div>}
    </div>
  );
}

function Checker() {
  const [input, setInput] = useState('');
  const [r, setR] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async () => {
    setBusy(true); setError('');
    try { setR(await pfCheck(input)); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">Score how strongly a text matches AI writing patterns and signatures: tell families, burstiness, type-token ratio, compression ratio, invisible characters, risky spans and a sentence heatmap. Runs locally in Rust/WASM.</p>
      <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={10} className="input-field w-full" placeholder="Paste text to check…" />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary text-xs" disabled={busy || !input.trim()} onClick={run}>{busy ? 'Checking…' : 'Check AI patterns'}</button>
        <button type="button" className="btn-secondary text-xs" onClick={() => setInput(AI_SAMPLE)}>Load AI sample</button>
      </div>
      {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
      {r && (
        <div className="space-y-3">
          <div className="flex items-end gap-3">
            <div className="text-5xl font-bold" style={{ color: r.score >= 60 ? '#B53B28' : r.score >= 32 ? '#B06F12' : '#0F5E43' }}>{Math.round(r.score)}</div>
            <div className="text-xs text-neutral-500">verdict: {r.verdict} (0–100 risk)</div>
          </div>
          <div className="flex h-3 overflow-hidden rounded-full">
            <div style={{ width: `${r.ai_percent}%`, background: '#B53B28' }} />
            <div style={{ width: `${r.ai_refined_percent}%`, background: '#B06F12' }} />
            <div style={{ width: `${r.human_percent}%`, background: '#0F5E43' }} />
          </div>
          <div className="text-xs">AI {r.ai_percent.toFixed(1)}% · AI-refined {r.ai_refined_percent.toFixed(1)}% · Human {r.human_percent.toFixed(1)}%</div>
          <div className="text-xs font-mono text-neutral-500">
            burstiness CV {r.burstiness_cv} · TTR {r.ttr} · ZipPy compression ratio {r.compression_ratio} · AI words {r.ai_word_count} · invisible chars {r.invisible_count} · sentences {r.sentence_count} · words {r.word_count}
          </div>
          <div className="text-xs">tell families: {(r.tell_families || []).map(([n, c]: [string, number]) => `${n} ×${c}`).join(' · ') || 'none'}</div>
          <div className="space-y-2">
            {(r.risky_spans || []).length ? r.risky_spans.map((s: any, i: number) => (
              <div key={i} className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3 text-xs">
                {s.sentence}
                <div className="mt-1 text-neutral-500">{s.reason} · severity: {s.severity}</div>
              </div>
            )) : <p className="text-xs text-neutral-500">No risky spans found.</p>}
          </div>
          <p className="text-xs leading-loose">
            {(r.heatmap || []).map((h: any, i: number) => (
              <span key={i} title={`score ${h.score}`} style={{ background: h.score >= 40 ? '#f3c1b6' : h.score >= 18 ? '#f3d9a4' : '#d9ecdf', color: '#1b1b1e' }}>{h.sentence} </span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}

function Similarity() {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [r, setR] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [hi, setHi] = useState('');
  const readFile = async (f: File | null, set: (s: string) => void) => {
    if (!f) return;
    if (f.name.toLowerCase().endsWith('.docx')) { try { set(await pfExtractDocxText(await f.arrayBuffer())); return; } catch { /* fall through */ } }
    set(await f.text());
  };
  const highlight = (src: string) => {
    if (!hi) return src;
    const idx = src.toLowerCase().indexOf(hi.toLowerCase());
    if (idx < 0) return src;
    return (<>{src.slice(0, idx)}<mark>{src.slice(idx, idx + hi.length)}</mark>{src.slice(idx + hi.length)}</>);
  };
  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">Compare two documents pairwise: composite overlap, 5-gram Jaccard, Winnowing fingerprints, TF-IDF cosine, LCS and containment, with the shared passages listed. Local Rust/WASM, nothing uploaded.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        {([['Document A', a, setA], ['Document B', b, setB]] as Array<[string, string, (s: string) => void]>).map(([label, val, set]) => (
          <div key={label} className="space-y-2">
            <label className="text-xs font-medium">{label}</label>
            <textarea value={val} onChange={(e) => set(e.target.value)} rows={9} className="input-field w-full" placeholder={`Paste ${label.toLowerCase()}…`} />
            <label className="btn-secondary text-xs cursor-pointer inline-block">Upload .txt/.md/.tex/.docx
              <input type="file" hidden accept=".txt,.md,.tex,.docx" onChange={(e) => { const f = e.target.files?.[0] || null; e.target.value = ''; void readFile(f, set); }} />
            </label>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary text-xs" disabled={busy || !a.trim() || !b.trim()} onClick={async () => {
          setBusy(true); setError('');
          try { setR(await pfSimilarity(a, b)); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
        }}>{busy ? 'Comparing…' : 'Compare documents'}</button>
        <button type="button" className="btn-secondary text-xs" onClick={() => {
          setA('The committee published its annual report on Friday morning. The report described revenue growth, new hiring plans, and a cautious outlook for the next quarter in plain language.');
          setB('Our local bakery won an award last week. Separately, the committee published its annual report on Friday morning, describing revenue growth and new hiring plans for the year ahead.');
        }}>Load sample pair</button>
      </div>
      {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
      {r && (
        <div className="space-y-3">
          <div className="text-sm font-semibold">Composite overlap {r.composite}%</div>
          <div className="text-xs font-mono text-neutral-500">
            5-gram Jaccard {r.jaccard_5gram}% · Winnowing {r.winnowing}% · TF-IDF cosine {r.tfidf_cosine}% · LCS {r.lcs_ratio}% · containment {r.containment}%
          </div>
          <div className="space-y-2">
            {(r.shared_passages || []).length ? r.shared_passages.map((p: string, i: number) => (
              <button key={i} type="button" onClick={() => setHi(p)} className="block w-full rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 text-left text-xs hover:border-blue-500">{p}</button>
            )) : <p className="text-xs text-neutral-500">No shared 5-word passages.</p>}
          </div>
          <div className="grid gap-4 lg:grid-cols-2 text-xs">
            <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3 whitespace-pre-wrap">{highlight(a)}</div>
            <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3 whitespace-pre-wrap">{highlight(b)}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function CodeHumanizer() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [lang, setLang] = useState('Python');
  const [persona, setPersona] = useState('Intermediate');
  const [docstring, setDocstring] = useState(false);
  const [badge, setBadge] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const LANGS = ['Python', 'C', 'C++', 'Java', 'C#', 'JavaScript', 'TypeScript', 'Go', 'Rust', 'SQL', 'Bash', 'HTML', 'CSS'];
  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">Rewrite AI-sounding code comments and docstrings in a human voice. Executable tokens are verified 100% untouched — only comments change.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1 text-xs"><span className="font-medium">Language</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)} className="input-field w-full">{LANGS.map((l) => <option key={l}>{l}</option>)}</select></label>
        <label className="space-y-1 text-xs"><span className="font-medium">Persona</span>
          <select value={persona} onChange={(e) => setPersona(e.target.value)} className="input-field w-full">{['Beginner', 'Intermediate', 'Senior'].map((p) => <option key={p}>{p}</option>)}</select></label>
        <label className="flex items-center gap-2 text-xs pt-5">
          <input type="checkbox" checked={docstring} onChange={(e) => setDocstring(e.target.checked)} /> Convert docstrings to comments
        </label>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={12} className="input-field w-full font-mono text-xs" placeholder="Paste code with AI-sounding comments…" />
        <textarea value={output} readOnly rows={12} className="input-field w-full font-mono text-xs" placeholder="Humanized code appears here…" />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary text-xs" disabled={busy || !input.trim()} onClick={async () => {
          setBusy(true); setError('');
          try {
            const r = await pfCode(input, lang, persona, docstring);
            setOutput(r.output);
            setBadge(`Executable tokens: ${r.executable_unchanged ? '100% Untouched ✓' : 'CHANGED ✗'} · comments rewritten: ${r.comments_rewritten}`);
          } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
        }}>{busy ? 'Rewriting…' : 'Humanize comments'}</button>
        <button type="button" className="btn-secondary text-xs" onClick={() => { setLang('Python'); setInput('def total(items):\n    """This function returns the sum. It utilize a loop in order to add values."""\n    s = "# not a comment"  # utilize this helper, it gets the total\n    return s\n'); }}>Load sample</button>
        <label className="btn-secondary text-xs cursor-pointer">Upload code file
          <input type="file" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setInput(await f.text()); }} />
        </label>
        <CopyBtn text={output} />
      </div>
      {badge && <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{badge}</p>}
      {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

function Citations() {
  const [taxonomy, setTaxonomy] = useState<any[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [custom, setCustom] = useState<any[]>([]);
  const [cu, setCu] = useState({ key: '', authors: '', year: '', title: '', venue: '', type: 'article' });
  const [style, setStyle] = useState('IEEE');
  const [insertStyle, setInsertStyle] = useState('IEEE');
  const [built, setBuilt] = useState<any>(null);
  const [manuscript, setManuscript] = useState('');
  const [inserted, setInserted] = useState('');
  const [insertInfo, setInsertInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { pfTaxonomy().then(setTaxonomy).catch((e) => setError((e as Error).message)); }, []);
  const groups: Record<string, any[]> = {};
  for (const r of taxonomy) (groups[r.discipline] = groups[r.discipline] || []).push(r);
  const toggle = (key: string) => setPicked((s) => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n; });
  const preview = built ? (style === 'IEEE' ? built.ieee : style === 'APA' ? built.apa : built.latex_intext).join('\n') : '';

  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">Pick references from the built-in taxonomy (or add your own), generate BibTeX + LaTeX bibliography + IEEE/APA in-text citations, and insert citations into your manuscript where the keywords match.</p>
      {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
      <div className="max-h-80 space-y-3 overflow-y-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
        {Object.entries(groups).map(([g, rs]) => (
          <div key={g}>
            <h3 className="text-xs font-bold uppercase tracking-wide">{g}</h3>
            {rs.map((r) => (
              <label key={r.key} className="flex items-start gap-2 py-1 text-xs">
                <input type="checkbox" checked={picked.has(r.key)} onChange={() => toggle(r.key)} className="mt-0.5" />
                <span><strong>{r.title}</strong> — {r.authors} ({r.year}), <em>{r.venue}</em> <span className="font-mono text-neutral-500">{r.key} · @{r.entry_type || 'article'}</span></span>
              </label>
            ))}
          </div>
        ))}
        {!taxonomy.length && !error && <p className="text-xs text-neutral-500">Loading reference taxonomy…</p>}
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wide">Add custom reference</div>
        <div className="flex flex-wrap gap-2">
          <input value={cu.key} onChange={(e) => setCu({ ...cu, key: e.target.value })} placeholder="key e.g. doe2024study" className="input-field text-xs" />
          <input value={cu.authors} onChange={(e) => setCu({ ...cu, authors: e.target.value })} placeholder="Authors" className="input-field text-xs" />
          <input value={cu.year} onChange={(e) => setCu({ ...cu, year: e.target.value })} placeholder="Year" className="input-field text-xs w-20" />
          <input value={cu.title} onChange={(e) => setCu({ ...cu, title: e.target.value })} placeholder="Title" className="input-field text-xs flex-1" />
          <input value={cu.venue} onChange={(e) => setCu({ ...cu, venue: e.target.value })} placeholder="Venue / publisher / booktitle" className="input-field text-xs" />
          <select value={cu.type} onChange={(e) => setCu({ ...cu, type: e.target.value })} className="input-field text-xs">
            <option value="article">Journal article</option><option value="book">Book</option><option value="inproceedings">Conference paper</option>
          </select>
          <button type="button" className="btn-secondary text-xs" onClick={() => {
            if (!cu.key.trim()) return;
            setCustom([...custom, { key: cu.key.trim(), authors: cu.authors.trim(), year: parseInt(cu.year, 10) || 0, title: cu.title.trim(), venue: cu.venue.trim(), discipline: 'Custom', doi: '', entry_type: cu.type }]);
            setCu({ key: '', authors: '', year: '', title: '', venue: '', type: 'article' });
          }}>Add reference</button>
        </div>
        {custom.length > 0 && <div className="text-xs text-neutral-500">Custom: {custom.map((c) => c.key).join(', ')}</div>}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary text-xs" disabled={busy} onClick={async () => {
          setBusy(true); setError('');
          try { setBuilt(await pfCitations([...picked], custom)); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
        }}>{busy ? 'Building…' : 'Build citations'}</button>
        <label className="text-xs">Preview style{' '}
          <select value={style} onChange={(e) => setStyle(e.target.value)} className="input-field text-xs">
            {['IEEE', 'APA', 'LaTeX'].map((s) => <option key={s}>{s}</option>)}
          </select></label>
      </div>
      {built && (
        <div className="grid gap-4 lg:grid-cols-2">
          {([['In-text preview', preview, 'citations.txt'], ['BibTeX', built.bibtex, 'references.bib'], ['LaTeX bibliography', built.latex_bibliography, 'bibliography.tex'], ['JSON', built.json, 'references.json']] as Array<[string, string, string]>).map(([label, val, name]) => (
            <div key={label} className="space-y-2">
              <label className="text-xs font-medium">{label}</label>
              <textarea value={val} readOnly rows={8} className="input-field w-full font-mono text-xs" />
              <div className="flex gap-2">
                <CopyBtn text={val} />
                <button type="button" className="btn-secondary text-xs" onClick={() => downloadBlob(new Blob([val], { type: 'text/plain' }), name)}>Download {name}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <label className="text-xs font-medium">Manuscript — insert citations where keywords match</label>
        <textarea value={manuscript} onChange={(e) => setManuscript(e.target.value)} rows={6} className="input-field w-full" placeholder="Paste your manuscript text…" />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary text-xs" disabled={busy} onClick={async () => {
            if (!picked.size) { setInsertInfo('Tick at least one reference to insert.'); return; }
            setBusy(true); setError('');
            try {
              const r = await pfInsertCitations(manuscript, [...picked], custom, insertStyle);
              setInserted(r.text);
              setInsertInfo(r.inserted.length ? `inserted: ${r.inserted.join(', ')}` : 'no keyword match found — nothing inserted');
            } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
          }}>Insert citations</button>
          <label className="text-xs">Style{' '}
            <select value={insertStyle} onChange={(e) => setInsertStyle(e.target.value)} className="input-field text-xs">
              {['IEEE', 'APA', 'LaTeX'].map((s) => <option key={s}>{s}</option>)}
            </select></label>
          {insertInfo && <span className="text-xs text-neutral-500">{insertInfo}</span>}
        </div>
        {inserted && <textarea value={inserted} readOnly rows={6} className="input-field w-full" />}
      </div>
    </div>
  );
}

export default function ProseForgeTools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'ai-humanizer': return <Humanizer />;
    case 'ai-pattern-checker': return <Checker />;
    case 'document-similarity': return <Similarity />;
    case 'code-comment-humanizer': return <CodeHumanizer />;
    case 'citation-inserter': return <Citations />;
    default: return <Humanizer />;
  }
}
