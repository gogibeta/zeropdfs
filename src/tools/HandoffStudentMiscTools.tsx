import { useState, useRef, useEffect } from 'preact/hooks';

import { ToolDef } from '../data/tools';
type Props = { tool: ToolDef };

function dlText(text: string, filename: string, mime = 'text/plain') {
  const u = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a'); a.href = u; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}

const WORD_BANK = [
  'algorithm', 'anchor', 'aurora', 'beacon', 'breeze', 'canvas', 'cascade', 'cipher', 'cobalt', 'compass',
  'crystal', 'delta', 'dynamo', 'echo', 'ember', 'falcon', 'fjord', 'flux', 'forge', 'galaxy',
  'glacier', 'granite', 'harbor', 'horizon', 'ignite', 'indigo', 'ivory', 'jasper', 'kernel', 'kinetic',
  'lantern', 'lattice', 'lumen', 'magnet', 'matrix', 'meadow', 'meteor', 'mirage', 'monolith', 'mosaic',
  'nebula', 'nexus', 'nimbus', 'obsidian', 'octave', 'onyx', 'orbit', 'origin', 'osprey', 'paradox',
  'pebble', 'phantom', 'phoenix', 'pixel', 'plasma', 'prism', 'pulse', 'quantum', 'quartz', 'quiver',
  'radian', 'raven', 'redwood', 'rhythm', 'ripple', 'saffron', 'sapphire', 'sierra', 'signal', 'silver',
  'solstice', 'sonar', 'spark', 'spectra', 'sphinx', 'spiral', 'summit', 'sylvan', 'syntax', 'tempest',
  'timber', 'titan', 'topaz', 'torrent', 'tundra', 'umbra', 'vector', 'velvet', 'vertex', 'vortex',
  'whisper', 'wildfire', 'willow', 'zenith', 'zephyr', 'listen', 'silent', 'enlist', 'inlets', 'tinsel',
  'earth', 'heart', 'hater', 'rathe', 'stone', 'tones', 'notes', 'onset', 'steno', 'spare', 'pears', 'reaps',
  'parse', 'rapes', 'spear', 'pares', 'trace', 'crate', 'react', 'cater', 'caret', 'angle', 'angel', 'glean',
  'slate', 'stale', 'steal', 'least', 'tales', 'teals', 'alert', 'alter', 'later', 'ratel', 'artel', 'post', 'pots', 'spot', 'stop', 'tops', 'opts',
];

export default function HandoffStudentMiscTools({ tool }: Props) {
  const { slug, name } = tool;
  const [status, setStatus] = useState('');

  /* Citation Generator */
  const [citStyle, setCitStyle] = useState<'APA' | 'MLA' | 'Chicago'>('APA');
  const [citAuthor, setCitAuthor] = useState('Smith, J.');
  const [citTitle, setCitTitle] = useState('Modern Browser Security Architecture');
  const [citSite, setCitSite] = useState('Journal of Web Engineering');
  const [citYear, setCitYear] = useState('2026');
  const [citUrl, setCitUrl] = useState('https://example.org/browser-security');

  /* Plagiarism Checker */
  const [plagA, setPlagA] = useState('Paste your essay or draft text here to compare n-gram overlap against reference sources or detect self-duplication.');
  const [plagB, setPlagB] = useState('Paste reference source text here to compare n-gram overlap against your draft.');

  /* Flashcards */
  const [cards, setCards] = useState<{ q: string; a: string }[]>([
    { q: 'What is the speed of light in vacuum?', a: '299,792,458 m/s' },
    { q: 'What does HTTP 200 signify?', a: 'OK — Request succeeded' },
  ]);
  const [studyIdx, setStudyIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  /* Resume Builder */
  const [resName, setResName] = useState('Alex Rivera');
  const [resTitle, setResTitle] = useState('Senior Software Engineer');
  const [resContact, setResContact] = useState('alex@example.com · San Francisco, CA · github.com/alexrivera');
  const [resSummary, setResSummary] = useState('Full-stack engineer with 6+ years building fast, privacy-first web applications and distributed APIs.');
  const [resExp, setResExp] = useState('Lead Engineer — Acme Tech (2023–Present)\n• Reduced page load latency by 58% across 2M monthly users.\n• Architected zero-server client-side document workflows.\n\nSoftware Engineer — Nova Systems (2020–2023)\n• Built automated CI/CD pipelines and real-time analytics dashboards.');
  const [resSkills, setResSkills] = useState('TypeScript, Python, React, SQL, Cloud Architecture, Accessibility, Performance Tuning');

  /* Coin Flip */
  const [coinHistory, setCoinHistory] = useState<('Heads' | 'Tails')[]>([]);
  const [flipping, setFlipping] = useState(false);

  /* Random Word & Anagram */
  const [wordCount, setWordCount] = useState(8);
  const [randWords, setRandWords] = useState<string[]>(() => WORD_BANK.slice(0, 8));
  const [anagramIn, setAnagramIn] = useState('listen');

  /* Wheel Spinner */
  const [wheelItems, setWheelItems] = useState('Pizza\nSushi\nTacos\nRamen\nBurgers\nPasta');
  const [wheelAngle, setWheelAngle] = useState(0);
  const [wheelWinner, setWheelWinner] = useState('');
  const wheelCanvasRef = useRef<HTMLCanvasElement | null>(null);

  /* Text tools */
  const [textIn, setTextIn] = useState('Line one with\nwrapped line breaks\n\nParagraph two stays\ncleanly joined.');
  const [repCount, setRepCount] = useState(5);
  const [repSep, setRepSep] = useState('\\n');
  const [lbMode, setLbMode] = useState<'space' | 'keep-para' | 'none'>('keep-para');

  /* JavaScript Minifier (real Terser, not regex surgery) */
  const [minMangle, setMinMangle] = useState(true);
  const [minCompress, setMinCompress] = useState(true);
  const [minDropConsole, setMinDropConsole] = useState(false);
  const [minTarget, setMinTarget] = useState<'es5' | 'es2017' | 'es2020' | 'module'>('es2020');
  const [minOut, setMinOut] = useState('');
  const [minErr, setMinErr] = useState('');
  const [minStats, setMinStats] = useState<{ orig: number; min: number; gzip: number } | null>(null);
  const [minBusy, setMinBusy] = useState(false);

  /* Image Color Picker */
  const [pickedHex, setPickedHex] = useState('#d97757');
  const [palette, setPalette] = useState<string[]>([]);
  const imgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  /* Alarm Clock */
  const [alarmTime, setAlarmTime] = useState('07:30');
  const [alarmActive, setAlarmActive] = useState(false);
  const [nowStr, setNowStr] = useState(() => new Date().toLocaleTimeString());

  /* Bar/Line/Pie Chart Maker */
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie'>('bar');
  const [chartData, setChartData] = useState('Q1, 42\nQ2, 68\nQ3, 55\nQ4, 91');
  const [chartTitle, setChartTitle] = useState('Quarterly Performance');
  const chartCanvasRef = useRef<HTMLCanvasElement | null>(null);

  /* API Key Generator */
  const [keyPrefix, setKeyPrefix] = useState('zp_live_');
  const [keyLen, setKeyLen] = useState(32);
  const [keyQty, setKeyQty] = useState(5);
  const [apiKeys, setApiKeys] = useState<string[]>([]);

  /* Wheel drawing */
  useEffect(() => {
    if (slug !== 'wheel-spinner' || !wheelCanvasRef.current) return;
    const items = wheelItems.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!items.length) return;
    const c = wheelCanvasRef.current; const ctx = c.getContext('2d')!;
    const cx = c.width / 2, cy = c.height / 2, r = cx - 12;
    ctx.clearRect(0, 0, c.width, c.height);
    const colors = ['#d97757', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f43f5e'];
    const slice = (Math.PI * 2) / items.length;
    items.forEach((lbl, i) => {
      const a0 = wheelAngle + i * slice, a1 = a0 + slice;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath();
      ctx.fillStyle = colors[i % colors.length]; ctx.fill();
      ctx.strokeStyle = '#181715'; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a0 + slice / 2);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(lbl.slice(0, 16), r - 14, 5);
      ctx.restore();
    });
    // Pointer on right (angle 0)
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(c.width - 2, cy); ctx.lineTo(c.width - 22, cy - 10); ctx.lineTo(c.width - 22, cy + 10); ctx.closePath(); ctx.fill();
  }, [wheelItems, wheelAngle, slug]);

  /* Alarm clock tick */
  useEffect(() => {
    if (slug !== 'alarm-clock') return;
    const id = setInterval(() => {
      const d = new Date();
      setNowStr(d.toLocaleTimeString());
      const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      if (alarmActive && hhmm === alarmTime && d.getSeconds() === 0) {
        setStatus(`⏰ ALARM RINGING (${alarmTime})!`);
        try {
          const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const osc = ctx.createOscillator(); osc.frequency.value = 880;
          osc.connect(ctx.destination); osc.start(); setTimeout(() => osc.stop(), 1200);
        } catch {}
      }
    }, 1000);
    return () => clearInterval(id);
  }, [slug, alarmActive, alarmTime]);

  /* Chart drawing */
  useEffect(() => {
    if (slug !== 'bar-chart-generator' || !chartCanvasRef.current) return;
    const rows = chartData.split('\n').map((l) => l.split(',').map((s) => s.trim())).filter((r) => r.length >= 2 && !isNaN(Number(r[1])));
    const c = chartCanvasRef.current; const ctx = c.getContext('2d')!;
    const W = c.width, H = c.height;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#181715'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(chartTitle, W / 2, 32);
    if (!rows.length) return;
    const vals = rows.map((r) => Number(r[1]));
    const maxV = Math.max(1, ...vals);
    const paletteC = ['#d97757', '#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#0ea5e9'];
    if (chartType === 'pie') {
      const total = vals.reduce((a, b) => a + Math.max(0, b), 0) || 1;
      let start = -Math.PI / 2;
      rows.forEach((r, i) => {
        const ang = (Math.max(0, Number(r[1])) / total) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(W / 2, H / 2 + 16); ctx.arc(W / 2, H / 2 + 16, 120, start, start + ang); ctx.closePath();
        ctx.fillStyle = paletteC[i % paletteC.length]; ctx.fill();
        start += ang;
      });
    } else {
      const padL = 54, padB = 46, padT = 56, padR = 24;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      ctx.strokeStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, H - padB); ctx.lineTo(W - padR, H - padB); ctx.stroke();
      const step = plotW / rows.length;
      if (chartType === 'bar') {
        rows.forEach((r, i) => {
          const bh = (Number(r[1]) / maxV) * plotH;
          const x = padL + i * step + step * 0.18, bw = step * 0.64;
          ctx.fillStyle = paletteC[i % paletteC.length];
          ctx.fillRect(x, H - padB - bh, bw, bh);
          ctx.fillStyle = '#181715'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(r[0], x + bw / 2, H - padB + 18);
          ctx.fillText(r[1], x + bw / 2, H - padB - bh - 6);
        });
      } else {
        ctx.strokeStyle = '#d97757'; ctx.lineWidth = 3; ctx.beginPath();
        rows.forEach((r, i) => {
          const x = padL + i * step + step / 2, y = H - padB - (Number(r[1]) / maxV) * plotH;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
        rows.forEach((r, i) => {
          const x = padL + i * step + step / 2, y = H - padB - (Number(r[1]) / maxV) * plotH;
          ctx.fillStyle = '#181715'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
          ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(r[0], x, H - padB + 18); ctx.fillText(r[1], x, y - 10);
        });
      }
    }
  }, [slug, chartType, chartData, chartTitle]);

  /* ================= RENDERERS ================= */
  if (slug === 'citation-generator') {
    // Segments are joined only when present — a blank Publisher used to
    // leave a stray ".." in the middle of the citation.
    const authorTitle = [citAuthor, citTitle ? `"${citTitle}."` : ''].filter(Boolean).join(' ');
    const out = citStyle === 'APA'
      ? [citAuthor && citYear ? `${citAuthor} (${citYear})` : citAuthor || (citYear ? `(${citYear})` : ''), citTitle ? `${citTitle}.` : '', citSite ? `${citSite}.` : '', citUrl].filter(Boolean).join(' ')
      : citStyle === 'MLA'
      ? [authorTitle, [citSite, citYear].filter(Boolean).join(', '), citUrl ? `${citUrl}.` : ''].filter(Boolean).join(' ')
      : [authorTitle, citSite ? `${citSite}${citYear ? ` (${citYear})` : ''}` : citYear ? `(${citYear})` : '', citUrl ? `${citUrl}.` : ''].filter(Boolean).join(' ');
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          {(['APA', 'MLA', 'Chicago'] as const).map((s) => (
            <button key={s} className={citStyle === s ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setCitStyle(s)}>{s} Style</button>
          ))}
        </div>
        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <input value={citAuthor} onInput={(e) => setCitAuthor(e.currentTarget.value)} className="input-field" placeholder="Author (Last, F.)" />
          <input value={citYear} onInput={(e) => setCitYear(e.currentTarget.value)} className="input-field" placeholder="Year" />
          <input value={citTitle} onInput={(e) => setCitTitle(e.currentTarget.value)} className="input-field sm:col-span-2" placeholder="Article / Book Title" />
          <input value={citSite} onInput={(e) => setCitSite(e.currentTarget.value)} className="input-field" placeholder="Publisher / Journal / Website" />
          <input value={citUrl} onInput={(e) => setCitUrl(e.currentTarget.value)} className="input-field" placeholder="URL / DOI" />
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 font-serif text-sm">{out}</div>
        <button className="btn-primary text-xs" onClick={() => { navigator.clipboard?.writeText?.(out); setStatus('Citation copied!'); }}>Copy Citation</button>
        {status && <p className="text-xs text-emerald-500">{status}</p>}
      </div>
    );
  }

  if (slug === 'plagiarism-checker') {
    const ngrams = (s: string, n = 4) => {
      const w = s.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
      const set = new Set<string>();
      for (let i = 0; i <= w.length - n; i++) set.add(w.slice(i, i + n).join(' '));
      return set;
    };
    const setA = ngrams(plagA, 4), setB = ngrams(plagB, 4);
    const shared = Array.from(setA).filter((g) => setB.has(g));
    const pct = setA.size ? Math.round((shared.length / setA.size) * 100) : 0;
    return (
      <div className="space-y-4">
        <p className="text-xs opacity-75">Local N-gram overlap checker: compares your text against pasted reference text completely offline on your device.</p>
        <div className="grid md:grid-cols-2 gap-3">
          <textarea value={plagA} onInput={(e) => setPlagA(e.currentTarget.value)} rows={8} className="input-field text-xs" placeholder="Your draft text..." />
          <textarea value={plagB} onInput={(e) => setPlagB(e.currentTarget.value)} rows={8} className="input-field text-xs" placeholder="Reference source text..." />
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <span className="text-sm font-semibold">4-Gram Overlap with the pasted reference: <span className={pct > 25 ? 'text-rose-500' : 'text-emerald-500'}>{pct}%</span> ({shared.length} matching phrases) — this is NOT a plagiarism verdict and does NOT check the web; it only compares the two texts you pasted.</span>
        </div>
        {shared.length > 0 && <div className="text-xs font-mono opacity-80 space-y-1">{shared.slice(0, 12).map((s, i) => <div key={i}>• "{s}"</div>)}</div>}
      </div>
    );
  }

  if (slug === 'flashcard-maker') {
    const exportAnkiCsv = () => dlText(cards.map((c) => `"${c.q.replace(/"/g, '""')}","${c.a.replace(/"/g, '""')}"`).join('\n'), 'anki-flashcards.csv', 'text/csv');
    return (
      <div className="space-y-4">
        {cards.length > 0 && (
          <div onClick={() => setFlipped(!flipped)} className="cursor-pointer p-8 rounded-2xl border-2 border-neutral-900 dark:border-neutral-200 text-center min-h-[150px] flex flex-col justify-center bg-amber-50 dark:bg-neutral-900">
            <div className="text-[11px] font-mono uppercase opacity-60 mb-2">Card {studyIdx + 1} / {cards.length} · Click to flip ({flipped ? 'Answer' : 'Question'})</div>
            <div className="text-lg font-bold">{flipped ? cards[studyIdx]?.a : cards[studyIdx]?.q}</div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary text-xs" onClick={() => { setStudyIdx((i) => (i - 1 + cards.length) % cards.length); setFlipped(false); }}>← Prev</button>
          <button className="btn-secondary text-xs" onClick={() => { setStudyIdx((i) => (i + 1) % cards.length); setFlipped(false); }}>Next →</button>
          <button className="btn-secondary text-xs" onClick={() => setCards([...cards, { q: 'New question', a: 'New answer' }])}>+ Add Card</button>
          <button className="btn-primary text-xs" onClick={exportAnkiCsv}>Export Anki CSV</button>
        </div>
        <div className="space-y-2">
          {cards.map((c, i) => (
            <div key={i} className="grid grid-cols-11 gap-2 text-xs">
              <input value={c.q} onInput={(e) => { const n = [...cards]; n[i] = { ...c, q: e.currentTarget.value }; setCards(n); }} className="col-span-5 input-field" />
              <input value={c.a} onInput={(e) => { const n = [...cards]; n[i] = { ...c, a: e.currentTarget.value }; setCards(n); }} className="col-span-5 input-field" />
              <button className="col-span-1 text-rose-500" onClick={() => setCards(cards.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slug === 'resume-builder') {
    const escHtml = (s: string) => String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
    const printPdf = () => {
      const w = window.open('', '_blank', 'width=850,height=1050');
      if (!w) return;
      const safeName = escHtml(resName);
      const safeTitle = escHtml(resTitle);
      const safeContact = escHtml(resContact);
      const safeSummary = escHtml(resSummary);
      const safeExp = escHtml(resExp);
      const safeSkills = escHtml(resSkills);
      w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${safeName} — Resume</title><style>body{font-family:Georgia,serif;max-width:760px;margin:36px auto;color:#111;line-height:1.45}h1{margin:0;font-size:26px}h2{border-bottom:1.5px solid #222;font-size:13px;text-transform:uppercase;letter-spacing:1px;margin-top:20px;padding-bottom:3px}pre{font-family:inherit;white-space:pre-wrap;margin:6px 0}</style></head><body><h1>${safeName}</h1><div><strong>${safeTitle}</strong></div><div style="font-size:13px;color:#444;margin-top:4px">${safeContact}</div><h2>Summary</h2><p>${safeSummary}</p><h2>Experience</h2><pre>${safeExp}</pre><h2>Skills</h2><p>${safeSkills}</p></body></html>`);
      w.document.close();
      w.focus();
      w.print();
    };
    return (
      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-3 text-xs">
          <input value={resName} onInput={(e) => setResName(e.currentTarget.value)} className="input-field w-full" placeholder="Full Name" />
          <input value={resTitle} onInput={(e) => setResTitle(e.currentTarget.value)} className="input-field w-full" placeholder="Role / Headline" />
          <input value={resContact} onInput={(e) => setResContact(e.currentTarget.value)} className="input-field w-full" placeholder="Email · Location · Links" />
          <textarea value={resSummary} onInput={(e) => setResSummary(e.currentTarget.value)} rows={3} className="input-field w-full" placeholder="Professional Summary" />
          <textarea value={resExp} onInput={(e) => setResExp(e.currentTarget.value)} rows={6} className="input-field w-full" placeholder="Experience" />
          <input value={resSkills} onInput={(e) => setResSkills(e.currentTarget.value)} className="input-field w-full" placeholder="Skills" />
          <button className="btn-primary text-xs" onClick={printPdf}>Print / Save ATS PDF</button>
        </div>
        <div className="p-6 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-serif text-xs space-y-3">
          <div><div className="text-xl font-bold">{resName}</div><div className="font-semibold">{resTitle}</div><div className="text-[11px] text-neutral-600">{resContact}</div></div>
          <div><div className="font-bold uppercase tracking-wider border-b border-neutral-800 pb-0.5 mb-1">Summary</div><p>{resSummary}</p></div>
          <div><div className="font-bold uppercase tracking-wider border-b border-neutral-800 pb-0.5 mb-1">Experience</div><pre className="font-serif whitespace-pre-wrap">{resExp}</pre></div>
          <div><div className="font-bold uppercase tracking-wider border-b border-neutral-800 pb-0.5 mb-1">Skills</div><p>{resSkills}</p></div>
        </div>
      </div>
    );
  }

  if (slug === 'coin-flip') {
    const flip = () => {
      setFlipping(true);
      setTimeout(() => {
        const res = Math.random() < 0.5 ? 'Heads' : 'Tails';
        setCoinHistory((h) => [res, ...h]);
        setFlipping(false);
      }, 260);
    };
    const heads = coinHistory.filter((x) => x === 'Heads').length;
    const tails = coinHistory.length - heads;
    return (
      <div className="space-y-4 text-center">
        <div className={`mx-auto w-28 h-28 rounded-full border-4 border-amber-500 bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center text-xl font-black transition-transform ${flipping ? 'scale-90 rotate-180' : ''}`}>
          {coinHistory[0] || 'FLIP'}
        </div>
        <div className="flex justify-center gap-2">
          <button className="btn-primary text-xs" onClick={flip}>Flip Coin</button>
          <button className="btn-secondary text-xs" onClick={() => setCoinHistory([])}>Reset</button>
        </div>
        <p className="text-xs font-mono">Total: {coinHistory.length} · Heads: {heads} · Tails: {tails}</p>
      </div>
    );
  }

  if (slug === 'random-word-generator') {
    const roll = () => {
      const out: string[] = [];
      for (let i = 0; i < wordCount; i++) out.push(WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)]);
      setRandWords(out);
    };
    return (
      <div className="space-y-4">
        <div className="flex gap-2 items-center text-xs">
          <label>Count: <input type="number" min={1} max={50} value={wordCount} onInput={(e) => setWordCount(Number(e.currentTarget.value))} className="input-field w-20 ml-1" /></label>
          <button className="btn-primary text-xs" onClick={roll}>Generate Words</button>
          <button className="btn-secondary text-xs" onClick={() => navigator.clipboard?.writeText?.(randWords.join(' '))}>Copy</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {randWords.map((w, i) => <span key={i} className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 font-mono text-sm">{w}</span>)}
        </div>
      </div>
    );
  }

  if (slug === 'wheel-spinner') {
    const spin = () => {
      const items = wheelItems.split('\n').map((s) => s.trim()).filter(Boolean);
      if (!items.length) return;
      const next = wheelAngle + Math.PI * 6 + Math.random() * Math.PI * 2;
      setWheelAngle(next);
      const norm = ((Math.PI * 2 - (next % (Math.PI * 2))) + Math.PI * 2) % (Math.PI * 2);
      const idx = Math.floor(norm / ((Math.PI * 2) / items.length)) % items.length;
      setWheelWinner(items[idx]);
    };
    return (
      <div className="grid md:grid-cols-2 gap-4 items-center">
        <div className="space-y-3">
          <textarea value={wheelItems} onInput={(e) => setWheelItems(e.currentTarget.value)} rows={8} className="input-field w-full text-xs" placeholder="One choice per line..." />
          <button className="btn-primary text-xs w-full" onClick={spin}>Spin the Wheel!</button>
          {wheelWinner && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold text-center">Winner: {wheelWinner}</div>}
        </div>
        <canvas ref={wheelCanvasRef} width={320} height={320} className="mx-auto" />
      </div>
    );
  }

  if (slug === 'anagram-solver') {
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').split('').sort().join('');
    const key = norm(anagramIn);
    const matches = key ? WORD_BANK.filter((w) => norm(w) === key && w !== anagramIn.toLowerCase().trim()) : [];
    return (
      <div className="space-y-4">
        <input value={anagramIn} onInput={(e) => setAnagramIn(e.currentTarget.value)} className="input-field w-full text-sm" placeholder="Enter letters (e.g. listen, earth, spare, slate)..." />
        <div className="flex flex-wrap gap-2">
          {matches.length ? matches.map((m) => <span key={m} className="px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono text-sm">{m}</span>) : <p className="text-xs opacity-60">No dictionary anagrams found for "{anagramIn}".</p>}
        </div>
      </div>
    );
  }

  // JavaScript Minifier — real Terser (parse + mangle + compress), not regex
  // surgery. The old branch stripped comments with regexes and corrupted
  // code containing // or /* inside strings, template literals and regexes.
  if (slug === 'javascript-minifier') {
    const runMinify = async () => {
      setMinErr(''); setMinStats(null); setMinBusy(true);
      try {
        if (!textIn.trim()) throw new Error('Paste some JavaScript first.');
        const { minify } = await import('terser');
        const result = await minify(textIn, {
          module: minTarget === 'module',
          ecma: minTarget === 'es5' ? 5 : minTarget === 'es2017' ? 2017 : 2020,
          compress: minCompress ? (minDropConsole ? { drop_console: true } : {}) : false,
          mangle: minMangle,
        });
        if ((result as any).error) throw (result as any).error;
        const code = result.code || '';
        setMinOut(code);
        let gz = 0;
        try {
          if (typeof CompressionStream !== 'undefined') {
            const stream = new Blob([code]).stream().pipeThrough(new CompressionStream('gzip'));
            gz = (await new Response(stream).arrayBuffer()).byteLength;
          }
        } catch {}
        setMinStats({ orig: new Blob([textIn]).size, min: new Blob([code]).size, gzip: gz });
      } catch (e: any) {
        const line = typeof e?.line === 'number' ? e.line : 0;
        const col = typeof e?.col === 'number' ? e.col : 0;
        const srcLine = line > 0 ? (textIn.split('\n')[line - 1] || '') : '';
        setMinErr(
          (line > 0 ? `Syntax error at line ${line}, column ${col}: ` : 'Minify failed: ')
          + (e?.message || String(e))
          + (srcLine ? `\n${srcLine}\n${' '.repeat(Math.max(0, col - 1))}^` : ''),
        );
        setMinOut('');
      } finally { setMinBusy(false); }
    };
    const saved = minStats && minStats.orig > 0 ? Math.round((1 - minStats.min / minStats.orig) * 100) : 0;
    const savedGz = minStats && minStats.orig > 0 && minStats.gzip > 0 ? Math.round((1 - minStats.gzip / minStats.orig) * 100) : 0;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={minMangle} onChange={(e) => setMinMangle(e.target.checked)} /> Mangle names</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={minCompress} onChange={(e) => setMinCompress(e.target.checked)} /> Compress</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={minDropConsole} onChange={(e) => setMinDropConsole(e.target.checked)} /> Drop console.* calls</label>
          <label className="flex items-center gap-1.5">ES target
            <select value={minTarget} onChange={(e) => setMinTarget(e.target.value as typeof minTarget)} className="input-field py-1 ml-1">
              <option value="es5">ES5</option>
              <option value="es2017">ES2017</option>
              <option value="es2020">ES2020</option>
              <option value="module">ES module (import/export)</option>
            </select>
          </label>
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          <textarea value={textIn} onInput={(e) => setTextIn(e.currentTarget.value)} rows={10} className="input-field font-mono text-xs" placeholder={'// Paste JavaScript here…\nfunction hello(name) {\n  // a comment with // slashes and a "http://url" string\n  console.log(`Hello, ${name}!`);\n  return name;\n}'} />
          <textarea readOnly value={minOut} rows={10} className="input-field font-mono text-xs" placeholder="Minified output appears here…" />
        </div>
        {minErr && (
          <pre className="whitespace-pre-wrap rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/30 p-3 font-mono text-xs text-red-700 dark:text-red-300">{minErr}</pre>
        )}
        {minStats && (
          <div className="rounded-xl border p-4 font-mono text-sm font-semibold">
            Original: {minStats.orig.toLocaleString()} B · Minified: {minStats.min.toLocaleString()} B ({saved}% smaller)
            {minStats.gzip > 0 && <> · Gzipped: {minStats.gzip.toLocaleString()} B ({savedGz}% smaller)</>}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary text-xs" disabled={minBusy} onClick={runMinify}>{minBusy ? 'Minifying…' : 'Minify with Terser'}</button>
          <button type="button" className="btn-secondary text-xs" disabled={!minOut} onClick={() => { navigator.clipboard?.writeText?.(minOut); setStatus('Copied minified output!'); }}>Copy Minified ({minOut.length} chars)</button>
          <button type="button" className="btn-secondary text-xs" disabled={!minOut} onClick={() => dlText(minOut, 'minified.min.js', 'text/javascript')}>Download .min.js</button>
        </div>
        {status && <div className="text-xs text-emerald-600 dark:text-emerald-400">{status}</div>}
      </div>
    );
  }

  if (slug === 'remove-line-breaks' || slug === 'text-repeater') {
    let out = '';
    if (slug === 'remove-line-breaks') {
      out = lbMode === 'keep-para' ? textIn.replace(/\r?\n\r?\n/g, '§§').replace(/\r?\n/g, ' ').replace(/§§/g, '\n\n')
        : lbMode === 'space' ? textIn.replace(/\r?\n+/g, ' ') : textIn.replace(/\r?\n+/g, '');
    } else if (slug === 'text-repeater') {
      const sep = repSep.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
      out = Array.from({ length: Math.min(5000, Math.max(1, repCount)) }, () => textIn).join(sep);
    }
    return (
      <div className="space-y-4">
        {slug === 'remove-line-breaks' && (
          <div className="flex gap-2 text-xs">
            <button className={lbMode === 'keep-para' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setLbMode('keep-para')}>Preserve Paragraphs</button>
            <button className={lbMode === 'space' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setLbMode('space')}>Replace with Space</button>
            <button className={lbMode === 'none' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setLbMode('none')}>Strip All</button>
          </div>
        )}
        {slug === 'text-repeater' && (
          <div className="flex gap-3 text-xs">
            <label>Repeat: <input type="number" min={1} max={5000} value={repCount} onInput={(e) => setRepCount(Number(e.currentTarget.value))} className="input-field w-24 ml-1" /></label>
            <label>Separator: <input value={repSep} onInput={(e) => setRepSep(e.currentTarget.value)} className="input-field w-24 ml-1 font-mono" /></label>
          </div>
        )}
        <div className="grid md:grid-cols-2 gap-3">
          <textarea value={textIn} onInput={(e) => setTextIn(e.currentTarget.value)} rows={10} className="input-field font-mono text-xs" />
          <textarea readOnly value={out} rows={10} className="input-field font-mono text-xs" />
        </div>
        <button className="btn-primary text-xs" onClick={() => { navigator.clipboard?.writeText?.(out); setStatus('Copied output!'); }}>Copy Output ({out.length} chars)</button>
        {status && <p className="text-xs text-emerald-500">{status}</p>}
      </div>
    );
  }

  if (slug === 'image-color-picker') {
    const loadImg = (f: File) => {
      const im = new Image(); im.src = URL.createObjectURL(f);
      im.onload = () => {
        const c = imgCanvasRef.current!; const s = Math.min(1, 680 / im.width);
        c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        const ctx = c.getContext('2d')!; ctx.drawImage(im, 0, 0, c.width, c.height);
      };
    };
    const pick = (e: MouseEvent) => {
      const c = imgCanvasRef.current!; const rect = c.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rect.left) / rect.width) * c.width);
      const y = Math.floor(((e.clientY - rect.top) / rect.height) * c.height);
      const px = c.getContext('2d')!.getImageData(x, y, 1, 1).data;
      const hex = `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      setPickedHex(hex);
      setPalette((p) => [hex, ...p.filter((v) => v !== hex)].slice(0, 10));
    };
    return (
      <div className="space-y-4">
        <input type="file" accept="image/*" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) loadImg(f); }} className="input-field w-full text-xs" />
        <canvas ref={imgCanvasRef} width={520} height={260} onClick={pick} className="w-full cursor-crosshair rounded-xl border border-neutral-300 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900" />
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-10 h-10 rounded-lg border" style={{ background: pickedHex }} />
          <span className="font-mono font-bold">{pickedHex}</span>
          <button className="btn-secondary text-xs" onClick={() => navigator.clipboard?.writeText?.(pickedHex)}>Copy HEX</button>
          <div className="flex gap-1.5">{palette.map((c) => <button key={c} onClick={() => setPickedHex(c)} className="w-6 h-6 rounded border" style={{ background: c }} title={c} />)}</div>
        </div>
      </div>
    );
  }

  if (slug === 'alarm-clock') {
    return (
      <div className="space-y-4 text-center">
        <div className="text-4xl font-mono font-black">{nowStr}</div>
        <div className="flex justify-center gap-3 items-center">
          <input type="time" value={alarmTime} onInput={(e) => setAlarmTime(e.currentTarget.value)} className="input-field font-mono text-sm" />
          <button className={alarmActive ? 'btn-secondary text-xs' : 'btn-primary text-xs'} onClick={() => { setAlarmActive(!alarmActive); setStatus(!alarmActive ? `Alarm armed for ${alarmTime}` : 'Alarm disabled'); }}>
            {alarmActive ? 'Cancel Alarm' : 'Set Alarm'}
          </button>
        </div>
        {status && <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">{status}</p>}
      </div>
    );
  }

  if (slug === 'bar-chart-generator') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center text-xs">
          {(['bar', 'line', 'pie'] as const).map((t) => <button key={t} className={chartType === t ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setChartType(t)}>{t.toUpperCase()} Chart</button>)}
          <input value={chartTitle} onInput={(e) => setChartTitle(e.currentTarget.value)} className="input-field flex-1" placeholder="Chart Title" />
          <button className="btn-primary text-xs" onClick={() => chartCanvasRef.current?.toBlob((b) => { if (b) { const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = 'chart.png'; a.click(); } })}>Download PNG</button>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <textarea value={chartData} onInput={(e) => setChartData(e.currentTarget.value)} rows={8} className="input-field font-mono text-xs" placeholder="Label, Value" />
          <canvas ref={chartCanvasRef} width={560} height={340} className="md:col-span-2 w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white" />
        </div>
      </div>
    );
  }

  if (slug === 'api-key-generator') {
    const gen = () => {
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      const out: string[] = [];
      for (let q = 0; q < Math.min(50, Math.max(1, keyQty)); q++) {
        const bytes = new Uint8Array(keyLen);
        crypto.getRandomValues(bytes);
        let s = keyPrefix;
        for (const b of bytes) s += alphabet[b % alphabet.length];
        out.push(s);
      }
      setApiKeys(out);
    };
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center text-xs">
          <input value={keyPrefix} onInput={(e) => setKeyPrefix(e.currentTarget.value)} className="input-field w-32 font-mono" placeholder="Prefix" />
          <label>Length: <input type="number" min={12} max={128} value={keyLen} onInput={(e) => setKeyLen(Number(e.currentTarget.value))} className="input-field w-20 ml-1" /></label>
          <label>Count: <input type="number" min={1} max={50} value={keyQty} onInput={(e) => setKeyQty(Number(e.currentTarget.value))} className="input-field w-16 ml-1" /></label>
          <button className="btn-primary text-xs" onClick={gen}>Generate Secure Keys</button>
        </div>
        {apiKeys.length > 0 && (
          <textarea readOnly value={apiKeys.join('\n')} rows={Math.min(10, apiKeys.length + 1)} className="input-field w-full font-mono text-xs" />
        )}
      </div>
    );
  }

  return <div className="p-4 text-xs opacity-70">{name} ready.</div>;
}
