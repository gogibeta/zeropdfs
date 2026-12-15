import React, { useEffect, useRef, useState } from 'react';
import type { ToolDef } from '../data/tools';
import {
  numberToWords, amountInWords, intToRoman, romanToInt,
  parseFraction, fracOp, fracToString, fracToDecimal, FRACTION_INPUT_LIMIT, percentile, weightedMean,
  simplifyRatio, gcdN, lcmN, savingsMonths, annualizedRoi,
  parseDuration, formatDuration, addDaysISO, addBusinessDaysISO,
  relativePhrase, convertTimezone, TIMEZONES,
} from '../lib/calcEngine';
import { evaluateMath } from '../lib/devEngine2';
import NumField from '../components/NumField';

// Self-contained unit converter (area / bytes / length) — own value + selectors.
function UnitConv({ units, initial, label }: { units: Array<[string, string, number]>; initial: number; label: string }) {
  const [v, setV] = useState(initial);
  const [from, setFrom] = useState(units[0][1]);
  const [to, setTo] = useState(units[1] ? units[1][1] : units[0][1]);
  const fv = units.find((u) => u[1] === from) || units[0];
  const tv = units.find((u) => u[1] === to) || units[1] || units[0];
  const out = (v * fv[2]) / tv[2];
  const fmt = (n: number) => (Math.abs(n) >= 1e12 || (Math.abs(n) < 1e-9 && n !== 0) ? n.toExponential(6) : String(Number(n.toFixed(6))));
  return (
    <div className="space-y-4 text-xs">
      <div className="grid gap-3 sm:grid-cols-3">
        <NumField label={label} value={v} onChange={setV} />
        <label>From
          <select value={from} onChange={(e) => setFrom(e.target.value)} className="input-field mt-1">
            {units.map((u) => <option key={u[1]} value={u[1]}>{u[0]} ({u[1]})</option>)}
          </select>
        </label>
        <label>To
          <select value={to} onChange={(e) => setTo(e.target.value)} className="input-field mt-1">
            {units.map((u) => <option key={u[1]} value={u[1]}>{u[0]} ({u[1]})</option>)}
          </select>
        </label>
      </div>
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
        {fmt(v)} {fv[1]} = {fmt(out)} {tv[1]}
      </div>
    </div>
  );
}

// Scientific calculator keypad (shared by scientific-calculator and -pro).
// Engineering notation: exponent snapped to a multiple of 3 (12.345×10^3).
function formatEng(v: number): string {
  if (v === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(v)) / 3) * 3;
  const mant = v / Math.pow(10, exp);
  const m = String(Number(mant.toPrecision(12)));
  return exp === 0 ? m : `${m}×10^${exp}`;
}
function SciCalc({ pro }: { pro: boolean }) {
  const [expr, setExpr] = useState('');
  const [deg, setDeg] = useState(true);
  const [eng, setEng] = useState(false);
  const [result, setResult] = useState('');
  const [resultNum, setResultNum] = useState<number | null>(null);
  const [lastAns, setLastAns] = useState<number | null>(null);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [mem, setMem] = useState<number | null>(null);
  const append = (tok: string) => {
    // After =, a digit / function / constant starts a FRESH expression (the
    // old one is done); an operator continues it (2+3=5, then +1, = → 6).
    // (Fix 2026-12-11: Ans appended *5 to the old expression instead.)
    const startsFresh = /^[0-9.(a-z]/.test(tok) || tok === 'pi' || tok === 'e' || tok === '10^(' || tok === '1/(';
    if (justEvaluated && startsFresh) {
      setExpr(tok);
      setResult('');
      setResultNum(null);
      setJustEvaluated(false);
      return;
    }
    // Implicit multiplication: 2 followed by sin(/pi/( gets a * inserted.
    // Multi-char tokens starting with a digit (10^(, 1/() need it too.
    const needsMul = /[0-9.)!]$/.test(expr) && (/^[a-z(]/.test(tok) || tok === 'pi' || tok === 'e' || tok === '10^(' || tok === '1/(');
    setExpr(expr + (needsMul ? '*' : '') + tok);
    setResult('');
    setResultNum(null);
    setJustEvaluated(false);
  };
  const clearAll = () => { setExpr(''); setResult(''); setResultNum(null); setJustEvaluated(false); };
  const insertAns = () => {
    if (lastAns === null) return;
    // After =, Ans starts a NEW expression with the answer (2+3=5, Ans, +1, = → 6);
    // mid-expression it inserts the value (2+Ans → 2+5, 2 Ans → 2*5).
    if (justEvaluated) {
      setExpr(String(lastAns));
    } else {
      const a = String(lastAns);
      const needsMul = /[0-9.)!]$/.test(expr);
      setExpr(expr + (needsMul ? '*' : '') + a);
    }
    setResult('');
    setResultNum(null);
    setJustEvaluated(false);
  };
  const equals = () => {
    try {
      // "Ans" typed in the box means the last answer (evaluateMath is stateless).
      let e = expr;
      if (/\bAns\b/i.test(e)) {
        if (lastAns === null) throw new Error('No previous answer yet — calculate something first.');
        e = e.replace(/\bAns\b/gi, String(lastAns));
      }
      const v = evaluateMath(e, deg);
      const shown = String(Number(v.toPrecision(12)));
      setResult(shown);
      setResultNum(v);
      setLastAns(v);
      setJustEvaluated(true);
      setHistory((h) => [`${expr} = ${shown}`, ...h].slice(0, 5));
    } catch (e: any) { setResult('Error: ' + e.message); setResultNum(null); setJustEvaluated(false); }
  };
  const keys: Array<[string, string, string?]> = [
    ['7', '7'], ['8', '8'], ['9', '9'], ['÷', '/'],
    ['4', '4'], ['5', '5'], ['6', '6'], ['×', '*'],
    ['1', '1'], ['2', '2'], ['3', '3'], ['−', '-'],
    ['0', '0'], ['.', '.'], ['%', '%'], ['+', '+'],
    ['(', '('], [')', ')'], ['^', '^'], ['!', '!'],
    ['√', 'sqrt('], ['x²', '^2'], ['π', 'pi'], ['e', 'e'],
    ['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['log', 'log('],
    ['ln', 'ln('], ['abs', 'abs('], ['exp', 'exp('], ['⌫', 'back'],
  ];
  const proKeys: Array<[string, string]> = [
    ['sin⁻¹', 'asin('], ['cos⁻¹', 'acos('], ['tan⁻¹', 'atan('], ['log₂', 'log2('],
    ['sinh', 'sinh('], ['cosh', 'cosh('], ['tanh', 'tanh('], ['∛', 'cbrt('],
  ];
  // Batch 47 (Jellykit parity): combinations/permutations, nth root, gamma,
  // gcd/lcm, 10^x, reciprocal, Ans. Two-arg keys take (a, b): nCr(n,r), nPr(n,r),
  // gcd(a,b), lcm(a,b), nthroot(n, x).
  const proKeys2: Array<[string, string, boolean?]> = [
    ['nCr', 'nCr('], ['nPr', 'nPr('], ['ⁿ√', 'nthroot('], ['Γ', 'gamma('],
    ['gcd', 'gcd('], ['lcm', 'lcm('], ['10ˣ', '10^('], ['1/x', '1/('],
    ['Ans', 'ans', true],
  ];
  const shownResult = eng && resultNum !== null ? formatEng(resultNum) : (result || '—');
  return (
    <div className="space-y-3 text-xs">
      <div className="flex gap-2 items-center">
        <input value={expr} onChange={(e) => { setExpr(e.target.value); setResult(''); setResultNum(null); setJustEvaluated(false); }} onKeyDown={(e) => { if (e.key === 'Enter') equals(); }} placeholder="Type an expression, e.g. sin(30)+sqrt(16)" className="input-field font-mono flex-1" />
        <button type="button" className="btn-secondary" onClick={() => setDeg(!deg)}>{deg ? 'DEG' : 'RAD'}</button>
        <button type="button" className={`btn-secondary ${eng ? 'border-[#2b8bf2] bg-[#2b8bf2]/10' : ''}`} onClick={() => setEng(!eng)} title="Engineering notation (exponent in multiples of 3)">ENG</button>
        <button type="button" className="btn-primary" onClick={equals}>=</button>
      </div>
      <div className="rounded-xl border p-4 font-mono text-base font-bold min-h-[3rem]">{shownResult}</div>
      <div className="grid grid-cols-4 gap-2">
        {keys.map(([label, tok]) => (
          <button key={label} type="button" className="btn-secondary font-mono py-2" onClick={() => { if (tok === 'back') setExpr(expr.slice(0, -1)); else append(tok); }}>{label}</button>
        ))}
      </div>
      {pro && (
        <>
          <div className="grid grid-cols-4 gap-2">
            {proKeys.map(([label, tok]) => (
              <button key={label} type="button" className="btn-secondary font-mono py-2" onClick={() => append(tok)}>{label}</button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {proKeys2.map(([label, tok, isAns]) => (
              <button key={label} type="button" className="btn-secondary font-mono py-2" disabled={isAns ? lastAns === null : false} onClick={() => { if (isAns) insertAns(); else append(tok); }}>{label}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={() => { if (resultNum !== null) setMem(resultNum); }}>M+</button>
            <button type="button" className="btn-secondary" onClick={() => { if (mem !== null) append(String(mem)); }}>MR{mem !== null ? ` (${mem})` : ''}</button>
            <button type="button" className="btn-secondary" onClick={() => setMem(null)}>MC</button>
            <button type="button" className="btn-secondary" onClick={clearAll}>C</button>
          </div>
        </>
      )}
      {!pro && <button type="button" className="btn-secondary" onClick={clearAll}>Clear</button>}
      {history.length > 0 && (
        <div className="rounded-xl border p-3 font-mono space-y-1">
          <div className="text-neutral-500">History (tap to reuse)</div>
          {history.map((h, i) => (
            <button key={i} type="button" className="block w-full text-left hover:underline" onClick={() => { const e = h.split(' = ')[0]; setExpr(e); setResult(''); setResultNum(null); setJustEvaluated(false); }}>{h}</button>
          ))}
        </div>
      )}
      <div className="text-neutral-500">Functions: sqrt sin cos tan asin acos atan sinh cosh tanh log (base 10) ln log₂ exp cbrt abs floor ceil round, constants π e, ^ power, ! factorial, % modulo. Trig uses {deg ? 'degrees' : 'radians'}.{pro ? ' Pro adds: nCr(n,r) nPr(n,r) gcd(a,b) lcm(a,b) nthroot(n,x) gamma(x) 10ˣ 1/x Ans, memory M+/MR/MC, ENG notation.' : ''}</div>
    </div>
  );
}

function FactorialCalculator() {
  const [raw, setRaw] = useState('10');
  const digits = raw.trim();
  const n = Number(digits);
  const valid = /^\d+$/.test(digits) && n <= 1000;
  let result = BigInt(1);
  if (valid) {
    for (let i = 2; i <= n; i++) result *= BigInt(i);
  }
  return (
    <div className="min-w-0 space-y-3 text-sm">
      <label className="block">Number
        <input className="input-field mt-1 font-mono" type="text" inputMode="numeric"
          value={raw} onInput={(event) => setRaw(event.currentTarget.value)}
          aria-describedby="factorial-limit" aria-invalid={!valid} />
      </label>
      <p id="factorial-limit" className="text-xs">Enter a whole number from 0 to 1000. The result is exact.</p>
      {valid
        ? <output className="block rounded-xl border p-4 font-mono" style={{ overflowWrap: 'anywhere' }}>{n}! = {result.toString()}</output>
        : <p role="alert" className="font-medium text-red-600">Enter a whole number between 0 and 1000.</p>}
    </div>
  );
}

const DECIMAL_TOKEN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

function LogarithmCalculator() {
  const [value, setValue] = useState('10000');
  const [base, setBase] = useState('10');
  const read = (text: string) => DECIMAL_TOKEN.test(text.trim()) ? Number(text.trim()) : NaN;
  const v = read(value);
  const b = read(base);
  const valueInvalid = !Number.isFinite(v) || v <= 0;
  const baseInvalid = !Number.isFinite(b) || b <= 0 || b === 1;
  const message = valueInvalid ? 'Enter a finite value greater than 0.' :
    baseInvalid ? 'Enter a finite log base greater than 0 and not equal to 1.' : '';
  const ln = message ? 0 : Math.log(v);
  return (
    <div className="min-w-0 space-y-4 text-xs">
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Value <input type="text" inputMode="decimal" className="input-field mt-1 font-mono"
          value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={valueInvalid || undefined} /></label>
        <label>Log base <input type="text" inputMode="decimal" className="input-field mt-1 font-mono"
          value={base} onChange={(e) => setBase(e.target.value)} aria-invalid={baseInvalid || undefined} /></label>
      </div>
      <p className="text-neutral-600 dark:text-neutral-300">Results are approximate and rounded to six decimal places.</p>
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold space-y-1" style={{ overflowWrap: 'anywhere' }}>
        {message ? <span role="alert" className="text-red-700 dark:text-red-300">{message}</span> : (
          <>
            <div>log{base.trim()}({value.trim()}) = <strong>{(ln / Math.log(b)).toFixed(6)}</strong></div>
            <div>log₁₀({value.trim()}) = <strong>{Math.log10(v).toFixed(6)}</strong> • ln({value.trim()}) = <strong>{ln.toFixed(6)}</strong> • log₂({value.trim()}) = <strong>{Math.log2(v).toFixed(6)}</strong></div>
          </>
        )}
      </div>
    </div>
  );
}

function isPrime(n: number) {
  if (n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  // After 2 and 3, prime factors can only be 6k − 1 or 6k + 1.
  const limit = Math.floor(Math.sqrt(n));
  for (let f = 5; f <= limit; f += 6) {
    if (n % f === 0 || n % (f + 2) === 0) return false;
  }
  return true;
}

function PrimeChecker() {
  const [raw, setRaw] = useState('10000');
  const text = raw.trim();
  const n = Number(text);
  // Validate the text too: Number("13.00000000000000001") has already lost the fractional part.
  const validText = /^\+?\d+(?:\.0*)?$/.test(text);
  const message = !validText ? 'Enter a non-negative whole number.' :
    !Number.isSafeInteger(n) ? 'Enter a whole number no larger than 9,007,199,254,740,991.' : '';
  return (
    <div className="space-y-4 text-xs">
      <label>Whole number <input type="text" inputMode="numeric" value={raw} onChange={(e) => setRaw(e.target.value)}
        className="input-field mt-1 font-mono" aria-invalid={!!message || undefined} aria-describedby="prime-limit" /></label>
      <p id="prime-limit" className="text-neutral-600 dark:text-neutral-300">Supported range: 0 to 9,007,199,254,740,991.</p>
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
        {message ? <span role="alert" className="text-red-700 dark:text-red-300">{message}</span>
          : <output>{n} is {isPrime(n) ? 'a PRIME number' : 'NOT prime'}</output>}
      </div>
    </div>
  );
}

function parseWeightedList(raw: string, label: 'values' | 'weights'): number[] {
  if (!raw.trim()) throw new Error(`Enter at least one of the ${label}.`);
  const parts = raw.trim().split(',');
  if (parts.some((part) => !part.trim())) throw new Error(`The ${label} list has a missing entry.`);
  return parts.flatMap((part) => part.trim().split(/\s+/)).map((token) => {
    const n = Number(token);
    if (!DECIMAL_TOKEN.test(token) || !Number.isFinite(n)) {
      throw new Error(`Enter only finite numbers for ${label}.`);
    }
    if (Math.abs(n) > Number.MAX_SAFE_INTEGER) {
      throw new Error(`A number in the ${label} exceeds this calculator's precision range.`);
    }
    return n;
  });
}

// Represent the browser's local clock on a UTC scale. Keep historical offset
// seconds and years 1–99 (Date.UTC alone would interpret them as 1901–1999).
function localClock(instant: number): number {
  const d = new Date(instant);
  const clock = new Date(0);
  clock.setUTCFullYear(d.getFullYear(), d.getMonth(), d.getDate());
  return clock.setUTCHours(d.getHours(), d.getMinutes(), d.getSeconds(), 0);
}

// null: incomplete/invalid; []: skipped local time; multiple matches: fold.
function localTimestampChoices(date: string, time: string) {
  const iso = `${date}T${time}:00.000Z`;
  const wall = Date.parse(iso);
  if (!Number.isFinite(wall) || new Date(wall).toISOString() !== iso) return null;
  // Sample both sides of nearby clock changes, including half-hour transitions
  // and skipped calendar days. Never accept a normalized local time.
  const offsets = new Set<number>();
  for (let h = -36; h <= 36; h += 6) {
    const sample = wall + h * 3600000;
    offsets.add(localClock(sample) - sample);
  }
  return [...offsets].map(offset => wall - offset)
    .filter(instant => localClock(instant) === wall)
    .sort((a, b) => a - b);
}

function localOffsetLabel(instant: number) {
  const offset = (localClock(instant) - instant) / 1000;
  const seconds = Math.abs(offset);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `UTC${offset < 0 ? '-' : '+'}${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}`
    + (seconds % 60 ? ':' + pad(seconds % 60) : '');
}

export default function ZeroCalcTimeTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  if (s === 'factorial-calculator') return <FactorialCalculator />;
  if (s === 'logarithm-calculator') return <LogarithmCalculator />;
  if (s === 'prime-checker') return <PrimeChecker />;
  const [a, setA] = useState(s === 'bmi-calculator' || s === 'calorie-calculator' ? 70 : s === 'discount-calculator' ? 200 : s === 'tip-calculator' || s === 'split-bill' ? 120 : s === 'percentage-calculator' ? 250 : 10000);
  const [b, setB] = useState(s === 'bmi-calculator' || s === 'calorie-calculator' ? 175 : s === 'discount-calculator' ? 20 : s === 'tip-calculator' || s === 'split-bill' ? 15 : s === 'percentage-calculator' ? 20 : 10);
  const [c, setC] = useState(s === 'bmi-calculator' || s === 'calorie-calculator' ? 30 : s === 'tip-calculator' || s === 'split-bill' ? 4 : s === 'discount-calculator' || s === 'gcd-lcm' ? 0 : 5);
  // Unit Converter state (a real converter, not the generic calculator below)
  const [unitCat, setUnitCat] = useState('length');
  const [unitFrom, setUnitFrom] = useState('m');
  const [unitTo, setUnitTo] = useState('km');
  const [textVal, setTextVal] = useState(s === 'weighted-average' ? '80, 90' : '10, 20, 30, 40, 50');
  const [date1, setDate1] = useState(s === 'age-calculator' ? '1999-05-15' : new Date().toISOString().slice(0, 10));
  const [date2, setDate2] = useState(new Date().toISOString().slice(0, 10));
  const [seconds, setSeconds] = useState(s === 'pomodoro-timer' ? 1500 : 0);
  const [running, setRunning] = useState(false);
  const [diceSides, setDiceSides] = useState(6);
  const [diceCount, setDiceCount] = useState(2);
  const [diceRolls, setDiceRolls] = useState<number[]>([4, 6]);
  // Batch 8 branch state
  const [wordsNum, setWordsNum] = useState('1234');
  const [wordsCur, setWordsCur] = useState<'USD' | 'INR' | 'EUR' | 'GBP'>('INR');
  const [romanMode, setRomanMode] = useState<'to' | 'from'>('to');
  const [romanNum, setRomanNum] = useState('2026');
  const [fracA, setFracA] = useState('1/2');
  const [fracB, setFracB] = useState('1/3');
  const [fracOpSel, setFracOpSel] = useState<'+' | '-' | '*' | '/'>('+');
  const [durA, setDurA] = useState('1:30:00');
  const [durB, setDurB] = useState('0:45:00');
  const [durOp, setDurOp] = useState<'add' | 'subtract' | 'difference'>('add');
  // Time calculator (multi-row durations + clock time) states
  const [timeRows, setTimeRows] = useState<Array<{ h: number; m: number; s: number; sign: 1 | -1 }>>([
    { h: 1, m: 30, s: 0, sign: 1 },
    { h: 0, m: 45, s: 0, sign: 1 },
  ]);
  const [timeMode, setTimeMode] = useState<'durations' | 'clock'>('durations');
  const [clockStart, setClockStart] = useState('14:30');
  const [clockH, setClockH] = useState(2);
  const [clockM, setClockM] = useState(30);
  // Markup calculator states
  const [mkMode, setMkMode] = useState<'forward' | 'reverse'>('forward');
  const [mkCost, setMkCost] = useState(100);
  const [mkPct, setMkPct] = useState(25);
  const [mkPrice, setMkPrice] = useState(125);
  const [mkUnits, setMkUnits] = useState(1);
  // Countdown timer states
  const [timerH, setTimerH] = useState(0);
  const [timerM, setTimerM] = useState(5);
  const [timerS, setTimerS] = useState(0);
  const [timerTotal, setTimerTotal] = useState(300);
  const [timerVol, setTimerVol] = useState(0.8);
  const [timerRepeat, setTimerRepeat] = useState(false);
  const [timerDone, setTimerDone] = useState(false);
  const [timerMsg, setTimerMsg] = useState('');
  const timerBoxRef = useRef<HTMLDivElement | null>(null);
  const [tzDate, setTzDate] = useState(new Date().toISOString().slice(0, 10));
  const [tzTime, setTzTime] = useState('12:00');
  const [tzFrom, setTzFrom] = useState('Asia/Kolkata');
  const [tzTo, setTzTo] = useState('UTC');
  const [addDate, setAddDate] = useState(new Date().toISOString().slice(0, 10));
  const [addN, setAddN] = useState(10);
  const [addBiz, setAddBiz] = useState(false);
  const [relDate1, setRelDate1] = useState(new Date().toISOString().slice(0, 10));
  const [relDate2, setRelDate2] = useState(new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10));
  const [tsMode, setTsMode] = useState<'to-ts' | 'to-date'>('to-ts');
  const [tsDate, setTsDate] = useState(new Date().toISOString().slice(0, 10));
  const [tsTime, setTsTime] = useState('12:00');
  const [tsInput, setTsInput] = useState(String(Math.floor(Date.now() / 1000)));
  const [tsChoice, setTsChoice] = useState<number | null>(null);
  const [calGender, setCalGender] = useState<'male' | 'female'>('male');
  const [calActivity, setCalActivity] = useState(1.55);
  const [pct, setPct] = useState(90);
  const [weights, setWeights] = useState('3, 1');
  const [cdMin, setCdMin] = useState(5);
  const [cdSec, setCdSec] = useState(0);

  // Countdown alarm (WebAudio beeps — no audio file needed).
  const playTimerAlarm = (vol: number) => {
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      const ac: AudioContext = new AC();
      const gain = ac.createGain();
      gain.gain.value = Math.max(0, Math.min(1, vol));
      gain.connect(ac.destination);
      [0, 0.35, 0.7].forEach((t) => {
        const o = ac.createOscillator();
        o.type = 'sine'; o.frequency.value = 880;
        o.connect(gain);
        o.start(ac.currentTime + t);
        o.stop(ac.currentTime + t + 0.25);
      });
      setTimeout(() => ac.close().catch(() => {}), 1500);
    } catch {}
  };

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((v) => {
      if (s === 'stopwatch') return v + 1;
      return Math.max(0, v - 1); // timer / countdown-timer / pomodoro count down
    }), 1000);
    return () => clearInterval(id);
  }, [running, s]);

  // Timer hits zero: stop, sound the alarm, repeat if asked.
  useEffect(() => {
    if (s !== 'timer' || seconds !== 0 || !running) return;
    setRunning(false);
    setTimerDone(true);
    playTimerAlarm(timerVol);
    if (timerRepeat && timerTotal > 0) {
      setSeconds(timerTotal);
      setTimerDone(false);
      setRunning(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, running, s]);

  // Timer share link: ?duration=10m (also 90s, 1h, 1h30m, plain seconds).
  useEffect(() => {
    if (s !== 'timer') return;
    const q = new URLSearchParams(window.location.search).get('duration');
    if (!q) return;
    const m = q.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
    if (!m || (!m[1] && !m[2] && !m[3])) return;
    const total = Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
    if (total > 0 && total <= 99 * 3600) {
      setTimerTotal(total); setSeconds(total);
      setTimerH(Math.floor(total / 3600)); setTimerM(Math.floor((total % 3600) / 60)); setTimerS(total % 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dice Roller
  if (s === 'dice-roller') {
    const roll = () => setDiceRolls(Array.from({ length: Math.min(20, Math.max(1, diceCount)) }, () => Math.floor(Math.random() * diceSides) + 1));
    return (
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap gap-2 items-center">
          {[4, 6, 8, 10, 12, 20, 100].map((d) => (
            <button key={d} type="button" className={diceSides === d ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setDiceSides(d)}>d{d}</button>
          ))}
          <label className="ml-2">Dice: <input type="number" min={1} max={20} value={diceCount} onChange={(e) => setDiceCount(Number(e.target.value))} className="input-field w-16 ml-1" /></label>
          <button type="button" className="btn-primary text-xs" onClick={roll}>Roll Dice</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {diceRolls.map((r, i) => <div key={i} className="w-12 h-12 rounded-xl border-2 border-neutral-800 dark:border-neutral-200 flex items-center justify-center text-lg font-mono font-black">{r}</div>)}
        </div>
        <div className="font-mono font-bold text-sm">Total: {diceRolls.reduce((x, y) => x + y, 0)}</div>
      </div>
    );
  }

  // Timers / Stopwatch / Pomodoro / World Clock
  if (['stopwatch', 'timer', 'countdown-timer', 'pomodoro-timer', 'world-clock'].includes(s)) {
    if (s === 'world-clock') {
      const zones = ['UTC', 'Asia/Kolkata', 'America/New_York', 'Europe/London', 'Asia/Tokyo', 'Australia/Sydney'];
      return (
        <div className="grid gap-3 sm:grid-cols-3 text-xs font-mono">
          {zones.map((z) => (
            <div key={z} className="rounded-xl border p-4">
              <div className="text-neutral-500">{z}</div>
              <div className="text-base font-bold mt-1">{new Date().toLocaleTimeString('en-US', { timeZone: z })}</div>
            </div>
          ))}
        </div>
      );
    }
    const hh = Math.floor(seconds / 3600);
    const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    // Stopwatch keeps counting up past 60 minutes (61:01); the countdown
    // tools show hh:mm:ss once they pass an hour.
    const display = s === 'stopwatch'
      ? `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${ss}`
      : hh > 0 ? `${String(hh).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`;
    const setTimerFromHMS = (h: number, m: number, sec: number) => {
      const total = Math.max(1, Math.min(99 * 3600, Math.round(h) * 3600 + Math.round(m) * 60 + Math.round(sec)));
      setTimerTotal(total); setSeconds(total); setTimerDone(false);
    };
    const toggleTimerFs = () => {
      const el = timerBoxRef.current;
      if (!el) return;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else el.requestFullscreen?.().catch(() => {});
    };
    const shareTimer = async () => {
      const total = timerTotal;
      const dur = total >= 3600
        ? `${Math.floor(total / 3600)}h${Math.floor((total % 3600) / 60)}m`
        : total >= 60 ? `${Math.floor(total / 60)}m${total % 60 ? `${total % 60}s` : ''}` : `${total}s`;
      const url = `${window.location.origin}${window.location.pathname}?duration=${dur}`;
      try { await navigator.clipboard?.writeText?.(url); setTimerMsg(`Share link copied: ${url}`); }
      catch { setTimerMsg(`Share link: ${url}`); }
    };
    return (
      <div ref={timerBoxRef} className="space-y-4 text-center">
        <div className="text-5xl font-mono font-bold">{display}</div>
        {s === 'timer' && timerDone && <div className="font-bold text-emerald-600 dark:text-emerald-400">Time's up!</div>}
        {s === 'timer' && !running && (
          <>
            <div className="flex justify-center gap-3 text-xs">
              <NumField label="Hours (0–99)" value={timerH} onChange={setTimerH} />
              <NumField label="Minutes" value={timerM} onChange={setTimerM} />
              <NumField label="Seconds" value={timerS} onChange={setTimerS} />
              <button type="button" className="btn-secondary self-end" onClick={() => setTimerFromHMS(timerH, timerM, timerS)}>Set Duration</button>
            </div>
            <div className="flex flex-wrap justify-center gap-2 text-xs">
              {([[1, '1 min'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [30, '30 min'], [60, '1 hour']] as Array<[number, string]>).map(([mins, label]) => (
                <button key={label} type="button" className="btn-secondary text-xs" onClick={() => { setTimerH(0); setTimerM(mins); setTimerS(0); setTimerFromHMS(0, mins, 0); }}>{label}</button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
              <label className="flex items-center gap-2">Alarm volume ({Math.round(timerVol * 100)}%)
                <input type="range" min={0} max={1} step={0.1} value={timerVol} onChange={(e) => setTimerVol(Number(e.target.value))} className="w-24" />
              </label>
              <button type="button" className="btn-secondary text-xs" onClick={() => playTimerAlarm(timerVol)}>Test Alarm</button>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={timerRepeat} onChange={(e) => setTimerRepeat(e.target.checked)} /> Repeat (interval)</label>
              <button type="button" className="btn-secondary text-xs" onClick={toggleTimerFs}>Full screen</button>
              <button type="button" className="btn-secondary text-xs" onClick={shareTimer}>Share link</button>
            </div>
            {timerMsg && <div className="text-xs text-neutral-500 break-all">{timerMsg}</div>}
          </>
        )}
        {s === 'countdown-timer' && !running && (
          <div className="flex justify-center gap-3 text-xs">
            <NumField label="Minutes" value={cdMin} onChange={setCdMin} />
            <NumField label="Seconds" value={cdSec} onChange={setCdSec} />
            <button type="button" className="btn-secondary self-end" onClick={() => setSeconds(Math.max(0, Math.round(cdMin) * 60 + Math.round(cdSec)))}>Set Duration</button>
          </div>
        )}
        <div className="flex justify-center gap-2">
          <button type="button" className="btn-primary" onClick={() => { setTimerDone(false); if (s === 'timer' && seconds === 0 && !running) setSeconds(timerTotal); setRunning((r) => !r); }}>{running ? 'Pause' : 'Start'}</button>
          <button type="button" className="btn-secondary" onClick={() => { setRunning(false); setTimerDone(false); setSeconds(s === 'pomodoro-timer' ? 1500 : s === 'timer' ? timerTotal : 0); }}>Reset</button>
        </div>
      </div>
    );
  }

  // Exact Age Calculator (Years, Months, Days + Next Birthday)
  if (s === 'age-calculator') {
    const dob = new Date(date1 + 'T00:00:00');
    const asOf = new Date(date2 + 'T00:00:00');
    let yrs = asOf.getFullYear() - dob.getFullYear();
    let mos = asOf.getMonth() - dob.getMonth();
    let days = asOf.getDate() - dob.getDate();
    if (days < 0) {
      mos -= 1;
      days += new Date(asOf.getFullYear(), asOf.getMonth(), 0).getDate();
    }
    if (mos < 0) { yrs -= 1; mos += 12; }
    const totalDays = Math.max(0, Math.round((asOf.getTime() - dob.getTime()) / 86400000));
    const nextBday = new Date(asOf.getFullYear(), dob.getMonth(), dob.getDate());
    if (nextBday < asOf) nextBday.setFullYear(asOf.getFullYear() + 1);
    const daysToBday = Math.round((nextBday.getTime() - asOf.getTime()) / 86400000);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Date of Birth <input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className="input-field mt-1" /></label>
          <label>Calculate Age On <input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className="input-field mt-1" /></label>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono space-y-1.5">
          <div className="text-base font-bold">Age: {Math.max(0, yrs)} years, {Math.max(0, mos)} months, {Math.max(0, days)} days</div>
          <div>Total Months: {Math.max(0, yrs * 12 + mos).toLocaleString()} · Total Weeks: {Math.floor(totalDays / 7).toLocaleString()} · Total Days: {totalDays.toLocaleString()}</div>
          <div>Next Birthday: in <strong>{daysToBday} days</strong></div>
        </div>
      </div>
    );
  }

  // ---- Batch 8: dedicated branches (were generic-template echoes) ----

  // Scientific calculators — real keypad + expression evaluator (was: the
  // generic 3-input calculator, no keypad, no expression, no functions).
  if (s === 'scientific-calculator') return <SciCalc pro={false} />;
  if (s === 'scientific-calculator-pro') return <SciCalc pro={true} />;

  // Number to Words / Amount in Words (was: generic template, 1234 → "1357.40").
  if (s === 'number-to-words' || s === 'amount-in-words') {
    let words = '';
    let err = '';
    try { words = numberToWords(Number(wordsNum)); } catch (e: any) { err = e.message; }
    let amount = '';
    if (!err && s === 'amount-in-words') {
      try { amount = amountInWords(Number(wordsNum), wordsCur); } catch (e: any) { err = e.message; }
    }
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Number <input type="text" inputMode="decimal" value={wordsNum} onChange={(e) => setWordsNum(e.target.value)} className="input-field mt-1 font-mono" /></label>
          {s === 'amount-in-words' && (
            <label>Currency
              <select value={wordsCur} onChange={(e) => setWordsCur(e.target.value as 'USD' | 'INR' | 'EUR' | 'GBP')} className="input-field mt-1">
                <option value="INR">Indian Rupee (₹)</option>
                <option value="USD">US Dollar ($)</option>
                <option value="EUR">Euro (€)</option>
                <option value="GBP">British Pound (£)</option>
              </select>
            </label>
          )}
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
          {err ? <span className="text-red-600">{err}</span> : (
            <>
              <div><span className="first-letter:uppercase">{words}</span></div>
              {amount && <div className="mt-2 text-neutral-500">{amount}</div>}
            </>
          )}
        </div>
      </div>
    );
  }

  // Roman numerals — both directions (was: generic calculator, "MMXXVI" never appeared).
  if (s === 'roman-numerals') {
    let out = '';
    let err = '';
    try { out = romanMode === 'to' ? intToRoman(Math.floor(Number(romanNum))) : String(romanToInt(romanNum)); } catch (e: any) { err = e.message; }
    return (
      <div className="space-y-4 text-xs">
        <div className="flex gap-2">
          <button type="button" className={romanMode === 'to' ? 'btn-primary' : 'btn-secondary'} onClick={() => { setRomanMode('to'); setRomanNum('2026'); }}>Number → Roman</button>
          <button type="button" className={romanMode === 'from' ? 'btn-primary' : 'btn-secondary'} onClick={() => { setRomanMode('from'); setRomanNum('MMXXVI'); }}>Roman → Number</button>
        </div>
        <label>{romanMode === 'to' ? 'Number (1–3999)' : 'Roman numeral'} <input type="text" value={romanNum} onChange={(e) => setRomanNum(e.target.value)} className="input-field mt-1 font-mono" /></label>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
          {err ? <span className="text-red-600">{err}</span> : out}
        </div>
      </div>
    );
  }

  // Fraction calculator (was: generic template).
  if (s === 'fraction-calculator') {
    let out = '';
    let err = '';
    try {
      const r = fracOp(parseFraction(fracA), parseFraction(fracB), fracOpSel);
      const { text, exact } = fracToDecimal(r);
      out = `${fracToString(r)} ${exact ? '=' : '≈'} ${text}`;
    } catch (e: any) { err = e.message; }
    return (
      <div className="min-w-0 space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <label>First fraction <input type="text" value={fracA} onChange={(e) => setFracA(e.target.value)} placeholder="e.g. 1/2 or 1 1/2" className="input-field mt-1 font-mono" /></label>
          <label>Operation
            <select value={fracOpSel} onChange={(e) => setFracOpSel(e.target.value as '+' | '-' | '*' | '/')} className="input-field mt-1">
              <option value="+">Add (+)</option>
              <option value="-">Subtract (−)</option>
              <option value="*">Multiply (×)</option>
              <option value="/">Divide (÷)</option>
            </select>
          </label>
          <label>Second fraction <input type="text" value={fracB} onChange={(e) => setFracB(e.target.value)} placeholder="e.g. 1/3" className="input-field mt-1 font-mono" /></label>
        </div>
        <p className="text-neutral-600 dark:text-neutral-300">
          Enter a fraction, mixed number, whole number, or decimal. Limit: {FRACTION_INPUT_LIMIT} characters per operand.
          The fraction is exact; ≈ shows the decimal rounded to six places.
        </p>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold" style={{ overflowWrap: 'anywhere' }}>
          {err ? <span role="alert" className="text-red-700 dark:text-red-300">{err}</span> : <output>{out}</output>}
        </div>
      </div>
    );
  }

  // Duration calculator (was: generic template).
  if (s === 'duration-calculator') {
    let out = '';
    let err = '';
    try {
      const aSec = parseDuration(durA);
      const bSec = parseDuration(durB);
      const v = durOp === 'add' ? aSec + bSec : durOp === 'subtract' ? aSec - bSec : Math.abs(aSec - bSec);
      out = `${formatDuration(v)} (${v.toLocaleString()} seconds)`;
    } catch (e: any) { err = e.message; }
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <label>First duration <input type="text" value={durA} onChange={(e) => setDurA(e.target.value)} placeholder="1:30:00 or 90m" className="input-field mt-1 font-mono" /></label>
          <label>Operation
            <select value={durOp} onChange={(e) => setDurOp(e.target.value as 'add' | 'subtract' | 'difference')} className="input-field mt-1">
              <option value="add">Add (+)</option>
              <option value="subtract">Subtract (−)</option>
              <option value="difference">Difference (|a − b|)</option>
            </select>
          </label>
          <label>Second duration <input type="text" value={durB} onChange={(e) => setDurB(e.target.value)} placeholder="0:45:00 or 45m" className="input-field mt-1 font-mono" /></label>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
          {err ? <span className="text-red-600">{err}</span> : out}
        </div>
      </div>
    );
  }

  // Timezone converter (was: the date-difference tool — no timezone selectors).
  if (s === 'timezone-converter') {
    let out = '';
    let err = '';
    try {
      const r = convertTimezone(tzDate, tzTime, tzFrom, tzTo);
      out = `${tzTime} on ${tzDate} in ${tzFrom} = ${r.out}${r.offset ? ` (${r.offset})` : ''}`;
    } catch (e: any) { err = e.message; }
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label>Date <input type="date" value={tzDate} onChange={(e) => setTzDate(e.target.value)} className="input-field mt-1" /></label>
          <label>Time <input type="time" value={tzTime} onChange={(e) => setTzTime(e.target.value)} className="input-field mt-1" /></label>
          <label>From
            <select value={tzFrom} onChange={(e) => setTzFrom(e.target.value)} className="input-field mt-1">
              {TIMEZONES.map((z) => <option key={z} value={z}>{z}</option>)}
            </select>
          </label>
          <label>To
            <select value={tzTo} onChange={(e) => setTzTo(e.target.value)} className="input-field mt-1">
              {TIMEZONES.map((z) => <option key={z} value={z}>{z}</option>)}
            </select>
          </label>
        </div>
        <div role="status" className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
          {err ? <span className="text-red-600 dark:text-red-400">{err}</span> : out}
        </div>
      </div>
    );
  }

  // Add Days (was: really the date-difference tool — no add-N-days input).
  if (s === 'add-days') {
    let out = '';
    let err = '';
    try {
      const d = addBiz ? addBusinessDaysISO(addDate, addN) : addDaysISO(addDate, addN);
      const wd = new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' });
      out = `${addDate} ${addN >= 0 ? '+' : ''}${addN} day${Math.abs(addN) === 1 ? '' : 's'}${addBiz ? ' (business days)' : ''} = ${d} (${wd})`;
    } catch (e: any) { err = e.message; }
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <label>Start date <input type="date" value={addDate} onChange={(e) => setAddDate(e.target.value)} className="input-field mt-1" /></label>
          <NumField label="Days to add (negative subtracts)" value={addN} onChange={setAddN} />
          <label className="flex items-end gap-2 pb-1"><input type="checkbox" checked={addBiz} onChange={(e) => setAddBiz(e.target.checked)} /> Business days only</label>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
          {err ? <span className="text-red-600">{err}</span> : out}
        </div>
      </div>
    );
  }

  // Relative Time (was: date difference only, never "in 10 days" phrasing).
  if (s === 'relative-time') {
    let out = '';
    let err = '';
    try {
      const diffDays = Math.round((new Date(relDate2 + 'T00:00:00').getTime() - new Date(relDate1 + 'T00:00:00').getTime()) / 86400000);
      out = `${relDate2} is ${relativePhrase(relDate1, relDate2)} from ${relDate1} (${diffDays} days)`;
    } catch (e: any) { err = e.message; }
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>From date <input type="date" value={relDate1} onChange={(e) => setRelDate1(e.target.value)} className="input-field mt-1" /></label>
          <label>To date <input type="date" value={relDate2} onChange={(e) => setRelDate2(e.target.value)} className="input-field mt-1" /></label>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
          {err ? <span className="text-red-600">{err}</span> : out}
        </div>
      </div>
    );
  }

  // Timestamp / Unix Timestamp — both directions (was: date→Unix only).
  if (s === 'timestamp-converter' || s === 'unix-timestamp') {
    let out: React.ReactNode = '';
    if (tsMode === 'to-ts') {
      const choices = localTimestampChoices(tsDate, tsTime);
      const fold = choices && choices.length > 1;
      const instant = fold ? choices.find(t => t === tsChoice) : choices?.[0];
      const d = instant === undefined ? null : new Date(instant);
      out = !choices ? 'Pick a valid date and time.'
        : !choices.length ? 'This local time does not exist because the clock moved forward. Choose another time.'
        : <>
          {fold && <fieldset className="space-y-2 font-sans text-sm">
            <legend>This local time occurs twice. Choose an occurrence:</legend>
            <div className="flex flex-wrap gap-2">
              {choices.map((t, i) => (
                <button key={t} type="button" aria-pressed={tsChoice === t}
                  className={tsChoice === t ? 'btn-primary' : 'btn-secondary'}
                  onClick={() => setTsChoice(t)}>
                  {i === 0 ? 'Earlier' : 'Later'} ({localOffsetLabel(t)})
                </button>
              ))}
            </div>
          </fieldset>}
          {d && <>
            <div>Unix timestamp (seconds): <strong>{Math.floor(d.getTime() / 1000)}</strong></div>
            <div>Milliseconds: <strong>{d.getTime()}</strong></div>
            <div>ISO-8601: <strong>{d.toISOString()}</strong></div>
            <div>UTC: <strong>{d.toUTCString()}</strong></div>
          </>}
        </>;
    } else {
      const sec = tsInput.trim() === '' ? Number.NaN : Number(tsInput);
      const d = new Date(sec * 1000);
      out = Number.isFinite(sec) && !Number.isNaN(d.getTime()) ? (
        <>
          <div>Local time: <strong>{d.toLocaleString()}</strong></div>
          <div>UTC: <strong>{d.toUTCString()}</strong></div>
          <div>ISO-8601: <strong>{d.toISOString()}</strong></div>
          <div>Day: <strong>{d.toLocaleDateString('en-US', { weekday: 'long' })}</strong></div>
        </>
      ) : 'Enter a valid Unix timestamp in seconds.';
    }
    return (
      <div className="space-y-4 text-xs">
        <div className="flex gap-2">
          <button type="button" className={tsMode === 'to-ts' ? 'btn-primary' : 'btn-secondary'} onClick={() => setTsMode('to-ts')}>Date → Timestamp</button>
          <button type="button" className={tsMode === 'to-date' ? 'btn-primary' : 'btn-secondary'} onClick={() => setTsMode('to-date')}>Timestamp → Date</button>
        </div>
        {tsMode === 'to-ts' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Date <input type="date" value={tsDate} onChange={(e) => { setTsDate(e.target.value); setTsChoice(null); }} className="input-field mt-1" /></label>
            <label>Time <input type="time" value={tsTime} onChange={(e) => { setTsTime(e.target.value); setTsChoice(null); }} className="input-field mt-1" /></label>
          </div>
        ) : (
          <label>Unix timestamp (seconds) <input type="text" inputMode="numeric" value={tsInput} onChange={(e) => setTsInput(e.target.value)} className="input-field mt-1 font-mono" /></label>
        )}
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold space-y-1">{out}</div>
      </div>
    );
  }

  // Unit converters with real selectors (were: km-only / MB-only template lines).
  if (s === 'length-converter') {
    return <UnitConv label="Length" initial={10} units={[['Millimeter', 'mm', 0.001], ['Centimeter', 'cm', 0.01], ['Meter', 'm', 1], ['Kilometer', 'km', 1000], ['Inch', 'in', 0.0254], ['Foot', 'ft', 0.3048], ['Yard', 'yd', 0.9144], ['Mile', 'mi', 1609.344]]} />;
  }
  if (s === 'area-converter') {
    return <UnitConv label="Area" initial={100} units={[['Square millimeter', 'mm²', 0.000001], ['Square centimeter', 'cm²', 0.0001], ['Square meter', 'm²', 1], ['Hectare', 'ha', 10000], ['Square kilometer', 'km²', 1000000], ['Square inch', 'in²', 0.00064516], ['Square foot', 'ft²', 0.092903], ['Square yard', 'yd²', 0.836127], ['Acre', 'acre', 4046.86], ['Square mile', 'mi²', 2589988.11]]} />;
  }
  if (s === 'bytes-converter') {
    return <UnitConv label="Size" initial={1024} units={[['Bit', 'bit', 0.125], ['Byte', 'B', 1], ['Kilobyte', 'KB', 1024], ['Megabyte', 'MB', 1048576], ['Gigabyte', 'GB', 1073741824], ['Terabyte', 'TB', 1099511627776], ['Petabyte', 'PB', 1125899906842624]]} />;
  }

  // Calorie calculator — gender + activity selectors, sane defaults
  // (was: no selectors, absurd defaults 10000 kg / 10 cm).
  if (s === 'calorie-calculator') {
    const bmr = calGender === 'male' ? 10 * a + 6.25 * b - 5 * c + 5 : 10 * a + 6.25 * b - 5 * c - 161;
    const maint = Math.round(bmr * calActivity);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <NumField label="Weight (kg)" value={a} onChange={setA} />
          <NumField label="Height (cm)" value={b} onChange={setB} />
          <NumField label="Age (years)" value={c} onChange={setC} />
          <label>Gender
            <select value={calGender} onChange={(e) => setCalGender(e.target.value as 'male' | 'female')} className="input-field mt-1">
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </label>
          <label>Activity
            <select value={calActivity} onChange={(e) => setCalActivity(Number(e.target.value))} className="input-field mt-1">
              <option value={1.2}>Sedentary (×1.2)</option>
              <option value={1.375}>Light (×1.375)</option>
              <option value={1.55}>Moderate (×1.55)</option>
              <option value={1.725}>Active (×1.725)</option>
              <option value={1.9}>Very active (×1.9)</option>
            </select>
          </label>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold space-y-1">
          <div>BMR (Mifflin-St Jeor): <strong>{Math.round(bmr)} kcal/day</strong></div>
          <div>Maintenance: <strong>{maint} kcal/day</strong></div>
          <div>Fat loss (−500): <strong>{maint - 500} kcal/day</strong> • Muscle gain (+300): <strong>{maint + 300} kcal/day</strong></div>
        </div>
      </div>
    );
  }

  // Time calculator — add/subtract durations (multi-row) or add a duration
  // to a clock time. (Was: the date-difference tool — the wrong tool entirely.)
  if (s === 'time-calculator') {
    const totalSec = timeRows.reduce((acc, r) => acc + r.sign * (Math.round(r.h) * 3600 + Math.round(r.m) * 60 + Math.round(r.s)), 0);
    const fmtHMS = (sec: number) => {
      const sign = sec < 0 ? '-' : '';
      const a = Math.abs(Math.round(sec));
      return `${sign}${Math.floor(a / 3600)}:${String(Math.floor((a % 3600) / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
    };
    const [sh, sm] = clockStart.split(':').map(Number);
    const startSec = (Number.isFinite(sh) ? sh : 0) * 3600 + (Number.isFinite(sm) ? sm : 0) * 60;
    const addSec = Math.round(clockH) * 3600 + Math.round(clockM) * 60;
    const endSec = startSec + addSec;
    const days = Math.floor(endSec / 86400);
    const fmtClock = (sec: number) => `${String(Math.floor((sec % 86400) / 3600)).padStart(2, '0')}:${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}`;
    const setRow = (i: number, patch: Partial<{ h: number; m: number; s: number; sign: 1 | -1 }>) =>
      setTimeRows((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    return (
      <div className="space-y-4 text-xs">
        <div className="flex gap-2">
          <button type="button" className={timeMode === 'durations' ? 'btn-primary' : 'btn-secondary'} onClick={() => setTimeMode('durations')}>Add / subtract durations</button>
          <button type="button" className={timeMode === 'clock' ? 'btn-primary' : 'btn-secondary'} onClick={() => setTimeMode('clock')}>Time of day</button>
        </div>
        {timeMode === 'durations' ? (
          <>
            <div className="space-y-2">
              {timeRows.map((r, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <select value={r.sign} onChange={(e) => setRow(i, { sign: Number(e.target.value) as 1 | -1 })} className="input-field w-16 py-1">
                    <option value={1}>+</option>
                    <option value={-1}>−</option>
                  </select>
                  <NumField label="Hours" value={r.h} onChange={(v) => setRow(i, { h: v })} />
                  <NumField label="Minutes" value={r.m} onChange={(v) => setRow(i, { m: v })} />
                  <NumField label="Seconds" value={r.s} onChange={(v) => setRow(i, { s: v })} />
                  {timeRows.length > 1 && <button type="button" className="btn-secondary self-end" onClick={() => setTimeRows((rows) => rows.filter((_, j) => j !== i))}>Remove</button>}
                </div>
              ))}
            </div>
            <button type="button" className="btn-secondary" onClick={() => setTimeRows((rows) => [...rows, { h: 0, m: 0, s: 0, sign: 1 }])}>+ Add duration</button>
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold space-y-1">
              <div>Total: <strong>{fmtHMS(totalSec)}</strong> ({formatDuration(totalSec)})</div>
              <div>{(totalSec / 3600).toFixed(4)} decimal hours · {(totalSec / 60).toFixed(2)} minutes · {totalSec.toLocaleString()} seconds</div>
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <label>Start time <input type="time" value={clockStart} onChange={(e) => setClockStart(e.target.value)} className="input-field mt-1" /></label>
              <NumField label="Add hours" value={clockH} onChange={setClockH} />
              <NumField label="Add minutes" value={clockM} onChange={setClockM} />
            </div>
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
              {fmtClock(startSec)} + {formatDuration(addSec)} = <strong>{fmtClock(endSec)}</strong>{days > 0 ? ` (next day${days > 1 ? ` +${days} days` : ''})` : ''}
            </div>
          </>
        )}
      </div>
    );
  }

  // Date & Timestamp tools
  if (s.includes('date') || s.includes('timestamp') || s === 'add-days' || s === 'working-days' || s === 'week-number' || s === 'iso-8601-formatter') {
    const d1 = new Date(date1 + 'T00:00:00');
    // Count calendar dates rather than 24-hour periods across DST. Keep
    // local midnight (d1) for the existing timestamp and ISO string.
    const start = new Date(date1 + 'T00:00:00Z');
    const end = new Date(date2 + 'T00:00:00Z');
    const diffDays = (end.getTime() - start.getTime()) / 86400000;
    const valid = Number.isFinite(diffDays) && Number.isFinite(d1.getTime());
    const span = Math.abs(diffDays);
    // Include the start, exclude the end, in either direction. Full weeks
    // contribute five weekdays each, leaving at most six days to check.
    let workDays = Math.floor(span / 7) * 5;
    const step = diffDays >= 0 ? 1 : -1;
    for (let i = 0; i < span % 7; i++) {
      const dow = (start.getUTCDay() + i * step + 7) % 7;
      if (dow !== 0 && dow !== 6) workDays++;
    }
    // The Thursday of an ISO week always belongs to that week's ISO year.
    const thursday = new Date(start.getTime());
    thursday.setUTCDate(start.getUTCDate() + 4 - (start.getUTCDay() || 7));
    const isoYear = thursday.getUTCFullYear();
    const jan1 = new Date(thursday.getTime());
    jan1.setUTCMonth(0, 1);
    const weekNum = 1 + Math.floor((thursday.getTime() - jan1.getTime()) / 604800000);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Start Date <input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className="input-field mt-1" /></label>
          <label>End Date <input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className="input-field mt-1" /></label>
        </div>
        {valid ? <div className="rounded-xl border p-4 font-mono space-y-1">
          <div>Difference: <strong>{diffDays} days</strong> ({(diffDays / 7).toFixed(1)} weeks) · Business Days: <strong>{workDays}</strong></div>
          <div>ISO Week #: <strong>Week {weekNum} of {isoYear}</strong> · Unix Timestamp: <strong>{Math.floor(d1.getTime() / 1000)}</strong></div>
          <div>ISO-8601: <strong>{d1.toISOString()}</strong></div>
        </div> : <p role="status">Enter both dates to calculate the result.</p>}
      </div>
    );
  }

  // Statistics / Average / StdDev
  if (['average-calculator', 'statistics-calculator', 'standard-deviation', 'percentile-calculator', 'weighted-average'].includes(s)) {
    const stdDev = s === 'standard-deviation';
    const weightedMode = s === 'weighted-average';
    const values = textVal.split(/[\s,]+/);
    const tokens = stdDev ? values.filter(Boolean) : values;
    const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
    const stdInvalid = stdDev && tokens.some((value) => !decimal.test(value) || !Number.isFinite(Number(value)));
    let pairedValues: number[] = [];
    let weighted = '';
    let weightedErr = '';
    if (weightedMode) {
      try {
        pairedValues = parseWeightedList(textVal, 'values');
        const wts = parseWeightedList(weights, 'weights');
        const value = weightedMean(pairedValues, wts);
        if (!Number.isFinite(value)) throw new Error('The result exceeds this calculator’s numeric range.');
        weighted = value.toFixed(4);
      } catch (e: any) { weightedErr = e.message; }
    }
    // Percentiles and median need sorted values; weights match entry order.
    const nums = (weightedMode ? [...pairedValues] : stdInvalid ? [] : tokens.map(Number).filter((n) => !Number.isNaN(n)))
      .sort((x, y) => x - y);
    const stdMessage = stdInvalid ? 'Enter only finite numbers, separated by commas or spaces.' :
      stdDev && !nums.length ? 'Enter at least one number.' : '';
    const sum = nums.reduce((acc, x) => acc + x, 0);
    const mean = nums.length ? sum / nums.length : 0;
    const median = nums.length ? (nums.length % 2 ? nums[Math.floor(nums.length / 2)] : (nums[nums.length / 2 - 1] + nums[nums.length / 2]) / 2) : 0;
    const variance = nums.length ? nums.reduce((acc, x) => acc + (x - mean) ** 2, 0) / nums.length : 0;
    let pctVal = '';
    if (s === 'percentile-calculator' && nums.length) {
      try { pctVal = percentile(nums, pct).toFixed(4); } catch (e: any) { pctVal = '—'; }
    }
    return (
      <div className="space-y-3 text-xs">
        <label>Numbers (comma-separated) <input value={textVal} onChange={(e) => setTextVal(e.target.value)} aria-invalid={stdInvalid || undefined} aria-describedby={stdMessage ? "stddev-input-message" : undefined} className="input-field font-mono mt-1" placeholder="Comma-separated numbers..." /></label>
        {weightedMode && (
          <label>Weights (same order as numbers) <input value={weights} onChange={(e) => setWeights(e.target.value)} className="input-field font-mono mt-1" placeholder="3, 1" /></label>
        )}
        {s === 'percentile-calculator' && (
          <NumField label="Percentile (0–100)" value={pct} onChange={setPct} />
        )}
        {stdMessage ? (
          <p id="stddev-input-message" role={stdInvalid ? 'alert' : 'status'} className={stdInvalid ? 'text-red-700 dark:text-red-300' : 'text-neutral-600 dark:text-neutral-300'}>{stdMessage}</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-5 rounded-xl border p-4 font-mono">
            <div>Count: <strong>{nums.length}</strong></div>
            <div>Sum: <strong>{sum.toFixed(2)}</strong></div>
            <div>Mean: <strong>{mean.toFixed(4)}</strong></div>
            <div>Median: <strong>{median.toFixed(2)}</strong></div>
            <div>Std Dev: <strong>{Math.sqrt(variance).toFixed(4)}</strong></div>
          </div>
        )}
        {weightedMode && (
          <div className="rounded-xl border p-4 font-mono text-sm font-semibold">
            {weightedErr ? <span role="alert" className="text-red-700 dark:text-red-300">{weightedErr}</span>
              : <>Weighted Mean: <strong>{weighted}</strong> (plain mean would be {mean.toFixed(4)})</>}
          </div>
        )}
        {s === 'percentile-calculator' && nums.length > 0 && (
          <div className="rounded-xl border p-4 font-mono text-sm font-semibold space-y-1">
            <div>P{pct} = <strong>{pctVal}</strong></div>
            <div>Quartiles: Q1 = {percentile(nums, 25).toFixed(2)} • Median = {median.toFixed(2)} • Q3 = {percentile(nums, 75).toFixed(2)} • Min = {nums[0]} • Max = {nums[nums.length - 1]}</div>
          </div>
        )}
      </div>
    );
  }

  // Unit Converter — a real converter with categories and From/To units.
  // (Previously this slug fell through to the generic 3-input calculator
  // template, which had no unit selectors at all.)
  if (s === 'unit-converter') {
    const UNITS: Record<string, Array<[string, string, number]>> = {
      length: [['Millimeter', 'mm', 0.001], ['Centimeter', 'cm', 0.01], ['Meter', 'm', 1], ['Kilometer', 'km', 1000], ['Inch', 'in', 0.0254], ['Foot', 'ft', 0.3048], ['Yard', 'yd', 0.9144], ['Mile', 'mi', 1609.344]],
      mass: [['Milligram', 'mg', 0.000001], ['Gram', 'g', 0.001], ['Kilogram', 'kg', 1], ['Tonne', 't', 1000], ['Ounce', 'oz', 0.028349523125], ['Pound', 'lb', 0.45359237]],
      temperature: [['Celsius', 'C', 0], ['Fahrenheit', 'F', 0], ['Kelvin', 'K', 0]],
      time: [['Millisecond', 'ms', 0.001], ['Second', 's', 1], ['Minute', 'min', 60], ['Hour', 'h', 3600], ['Day', 'd', 86400], ['Week', 'wk', 604800]],
      data: [['Byte', 'B', 1], ['Kilobyte', 'KB', 1024], ['Megabyte', 'MB', 1048576], ['Gigabyte', 'GB', 1073741824], ['Terabyte', 'TB', 1099511627776]],
      volume: [['Milliliter', 'mL', 0.001], ['Liter', 'L', 1], ['Cubic meter', 'm3', 1000], ['US gallon', 'gal', 3.78541], ['US cup', 'cup', 0.236588], ['Fluid ounce', 'floz', 0.0295735]],
    };
    const cats = Object.keys(UNITS);
    const opts = UNITS[unitCat] || UNITS.length;
    const from = opts.find((u) => u[1] === unitFrom) || opts[0];
    const to = opts.find((u) => u[1] === unitTo) || opts[1] || opts[0];
    let out: number;
    if (unitCat === 'temperature') {
      const toC = unitFrom === 'C' ? a : unitFrom === 'F' ? (a - 32) * 5 / 9 : a - 273.15;
      out = unitTo === 'C' ? toC : unitTo === 'F' ? toC * 9 / 5 + 32 : toC + 273.15;
    } else {
      out = (a * from[2]) / to[2];
    }
    const fmt = (n: number) => (Math.abs(n) >= 1e9 || (Math.abs(n) < 1e-6 && n !== 0) ? n.toExponential(6) : String(Number(n.toFixed(6))));
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label>Category
            <select value={unitCat} onChange={(e) => { const nc = e.target.value; setUnitCat(nc); const nu = UNITS[nc]; setUnitFrom(nu[0][1]); setUnitTo(nu[1] ? nu[1][1] : nu[0][1]); }} className="input-field mt-1">
              {cats.map((k) => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}
            </select>
          </label>
          <label>Value <input type="number" step="any" value={a} onChange={(e) => setA(Number(e.target.value))} className="input-field mt-1 font-mono" /></label>
          <label>From
            <select value={from[1]} onChange={(e) => setUnitFrom(e.target.value)} className="input-field mt-1">
              {opts.map((u) => <option key={u[1]} value={u[1]}>{u[0]} ({u[1]})</option>)}
            </select>
          </label>
          <label>To
            <select value={to[1]} onChange={(e) => setUnitTo(e.target.value)} className="input-field mt-1">
              {opts.map((u) => <option key={u[1]} value={u[1]}>{u[0]} ({u[1]})</option>)}
            </select>
          </label>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
          {fmt(a)} {from[1]} = {fmt(out)} {to[1]}
        </div>
      </div>
    );
  }

  // Markup calculator — the headline direction is cost + markup% → selling
  // price. (Was: required the selling price as an input and worked the
  // markup out backwards — the answer was the input.)
  if (s === 'markup-calculator') {
    const cost = Math.max(0, mkCost);
    const units = Math.max(0, Math.round(mkUnits));
    const price = mkMode === 'forward' ? cost * (1 + mkPct / 100) : Math.max(0, mkPrice);
    const profit = price - cost;
    const markupPct = cost > 0 ? (profit / cost) * 100 : 0;
    const marginPct = price > 0 ? (profit / price) * 100 : 0;
    const common = [10, 20, 25, 30, 40, 50, 100];
    return (
      <div className="space-y-4 text-xs">
        <div className="flex gap-2">
          <button type="button" className={mkMode === 'forward' ? 'btn-primary' : 'btn-secondary'} onClick={() => setMkMode('forward')}>Cost + Markup% → Price</button>
          <button type="button" className={mkMode === 'reverse' ? 'btn-primary' : 'btn-secondary'} onClick={() => setMkMode('reverse')}>Cost + Price → Markup%</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <NumField label="Cost Price" value={mkCost} onChange={setMkCost} />
          {mkMode === 'forward' ? (
            <NumField label="Markup (%)" value={mkPct} onChange={setMkPct} />
          ) : (
            <NumField label="Selling Price" value={mkPrice} onChange={setMkPrice} />
          )}
          <NumField label="Units" value={mkUnits} onChange={setMkUnits} />
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold space-y-1">
          <div>Selling Price: <strong>{price.toFixed(2)}</strong></div>
          <div>Profit per sale: <strong>{profit.toFixed(2)}</strong> · Markup: <strong>{markupPct.toFixed(2)}%</strong> · Gross Margin: <strong>{marginPct.toFixed(2)}%</strong></div>
          {units > 0 && <div>{units} units: Total Profit <strong>{(profit * units).toFixed(2)}</strong> · Total Revenue <strong>{(price * units).toFixed(2)}</strong></div>}
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="font-semibold">Common markups for a cost of {cost.toFixed(2)}</div>
          <div className="mt-2 max-h-56 overflow-auto font-mono">
            <table className="w-full text-left">
              <thead><tr><th className="pr-2">Markup</th><th className="pr-2">Selling Price</th><th className="pr-2">Profit</th><th>Margin</th></tr></thead>
              <tbody>
                {common.map((p) => {
                  const pr = cost * (1 + p / 100);
                  const pf = pr - cost;
                  return (
                    <tr key={p} className={mkMode === 'forward' && Math.abs(p - mkPct) < 0.001 ? 'font-bold' : ''}>
                      <td className="pr-2">{p}%</td><td className="pr-2">{pr.toFixed(2)}</td><td className="pr-2">{pf.toFixed(2)}</td><td>{pr > 0 ? ((pf / pr) * 100).toFixed(1) : 0}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-neutral-500">
          Markup vs margin: markup is profit ÷ cost, margin is profit ÷ selling price. A 50% markup is only a 33.3% margin — the same sale, measured from the other side.
        </div>
      </div>
    );
  }

  if (s === 'percentage-change') return <PercentageChangeTool />;

  // Per-tool labeled inputs & exact domain formulas
  const LABELS: Record<string, [string, string, string]> = {
    'discount-calculator': ['Original Price', 'Discount (%)', 'Sales Tax (%)'],
    'tip-calculator': ['Bill Amount', 'Tip (%)', 'Split Between (People)'],
    'split-bill': ['Total Bill', 'Tip (%)', 'Number of People'],
    'percentage-calculator': ['Base Value (Y)', 'Percentage (X%)', 'Compare Value'],
    'bmi-calculator': ['Weight (kg)', 'Height (cm)', 'Age (years)'],
    'emi-calculator': ['Loan Principal', 'Annual Interest (%)', 'Tenure (Years)'],
    'loan-calculator': ['Loan Amount', 'Annual Interest (%)', 'Term (Years)'],
    'mortgage-calculator': ['Home Loan Amount', 'Annual Interest (%)', 'Term (Years)'],
    'compound-interest': ['Principal Amount', 'Annual Rate (%)', 'Time (Years)'],
    'simple-interest': ['Principal Amount', 'Annual Rate (%)', 'Time (Years)'],
    'sip-calculator': ['Monthly SIP Amount', 'Expected Annual Return (%)', 'Duration (Years)'],
    'profit-margin': ['Cost Price', 'Selling Price', 'Units Sold'],
    'markup-calculator': ['Cost Price', 'Selling Price', 'Units'],
    'vat-calculator': ['Net Amount', 'VAT Rate (%)', 'Quantity'],
    'roi-calculator': ['Initial Investment', 'Final Value', 'Years Held'],
    'roas-calculator': ['Ad Revenue', 'Ad Spend', 'Conversions'],
    'cagr-calculator': ['Beginning Value', 'Ending Value', 'Number of Years'],
    'break-even-calculator': ['Fixed Costs', 'Selling Price / Unit', 'Variable Cost / Unit'],
    'commission-calculator': ['Total Sales', 'Commission Rate (%)', 'Base Salary'],
    'conversion-rate': ['Conversions', 'Total Visitors', 'Revenue / Conversion'],
    'cpc-calculator': ['Total Ad Spend', 'Total Clicks', 'Conversions'],
    'cpm-calculator': ['Total Ad Spend', 'Impressions', 'Clicks'],
    'ctr-calculator': ['Total Clicks', 'Total Impressions', 'Ad Spend'],
    'inflation-calculator': ['Current Amount', 'Annual Inflation (%)', 'Years'],
    'salary-calculator': ['Annual Salary', 'Hours / Week', 'Weeks / Year'],
    'freelance-rate-calculator': ['Target Annual Income', 'Billable Hours / Week', 'Billable Weeks / Year'],
    'savings-goal': ['Target Goal Amount', 'Monthly Savings', 'Annual Interest (%)'],
    'revenue-calculator': ['Unit Price', 'Quantity Sold', 'Cost per Unit (optional)'],
    'electricity-cost-calculator': ['Appliance Watts', 'Hours / Day', 'Cost per kWh'],
    'fuel-cost-calculator': ['Trip Distance (km)', 'Fuel Efficiency (km/L)', 'Fuel Price / L'],
    'calorie-calculator': ['Weight (kg)', 'Height (cm)', 'Age (years)'],
    'pace-calculator': ['Distance (km)', 'Time (Minutes)', 'Seconds'],
    'quadratic-solver': ['Coefficient a', 'Coefficient b', 'Coefficient c'],
    'gcd-lcm': ['First Integer', 'Second Integer', 'Third (optional)'],
    'unit-price': ['Total Price', 'Quantity / Weight', 'Compare Qty'],
    'dpi-calculator': ['Width (px)', 'Height (px)', 'Diagonal (inches)'],
    'aspect-ratio': ['Width (px)', 'Height (px)', 'Target Width'],
  };
  const [lblA, lblB, lblC] = LABELS[s] || ['Primary Input', 'Rate / Secondary Input', 'Term / Third Input'];

  const computeResult = (): string => {
    if (s === 'discount-calculator') {
      const disc = (a * b) / 100;
      const afterDisc = a - disc;
      const tax = (afterDisc * c) / 100;
      return `Final Price: ${(afterDisc + tax).toFixed(2)} • You Save: ${disc.toFixed(2)} (${b}% off)${c > 0 ? ` • Tax: ${tax.toFixed(2)}` : ''}`;
    }
    if (s === 'tip-calculator' || s === 'split-bill') {
      const tip = (a * b) / 100;
      const total = a + tip;
      const people = Math.max(1, Math.round(c));
      return `Tip: ${tip.toFixed(2)} • Total Bill: ${total.toFixed(2)} • Per Person (${people}): ${(total / people).toFixed(2)}`;
    }
    if (s === 'vat-calculator') {
      const vat = (a * b) / 100;
      return `VAT (${b}%): ${vat.toFixed(2)} • Gross (Incl. VAT): ${(a + vat).toFixed(2)} • If ${a} is Gross → Net: ${(a / (1 + b / 100)).toFixed(2)}`;
    }
    if (s === 'bmi-calculator') { const hM = Math.max(0.5, b / 100); const bmi = a / (hM * hM); const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese'; return `BMI: ${bmi.toFixed(2)} (${cat}) — Weight ${a} kg, Height ${b} cm`; }
    if (s === 'compound-interest') return `Future Value: ${(a * Math.pow(1 + b / 100, c)).toFixed(2)} (Interest: ${(a * Math.pow(1 + b / 100, c) - a).toFixed(2)})`;
    if (s === 'simple-interest') return `Total: ${(a + (a * b * c) / 100).toFixed(2)} (Interest: ${((a * b * c) / 100).toFixed(2)})`;
    if (s === 'loan-calculator' || s === 'mortgage-calculator' || s === 'emi-calculator') {
      const r = b / 1200; const n = Math.max(1, c * 12);
      const emi = r > 0 ? (a * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : a / n;
      return `Monthly EMI: ${emi.toFixed(2)} • Total Payable: ${(emi * n).toFixed(2)} • Total Interest: ${(emi * n - a).toFixed(2)}`;
    }
    if (s === 'sip-calculator') {
      const r = b / 1200; const n = Math.max(1, c * 12);
      const fv = r > 0 ? a * ((Math.pow(1 + r, n) - 1) / r) * (1 + r) : a * n;
      return `SIP Future Value: ${fv.toFixed(2)} • Invested: ${(a * n).toFixed(2)} • Est. Returns: ${(fv - a * n).toFixed(2)}`;
    }
    if (s === 'profit-margin' || s === 'markup-calculator') {
      const profit = b - a;
      // Units (field 3) used to be ignored — totals now use them.
      const units = Math.max(0, Math.round(c));
      return `Profit: ${profit.toFixed(2)} • Margin: ${b ? ((profit / b) * 100).toFixed(2) : 0}% • Markup: ${a ? ((profit / a) * 100).toFixed(2) : 0}%${units > 0 ? ` • ${units} units: Total Profit ${((profit * units)).toFixed(2)} • Total Revenue ${(b * units).toFixed(2)}` : ''}`;
    }
    if (s === 'roi-calculator') {
      // Years Held (field 3) used to be ignored — annualized ROI now uses it.
      let ann = '';
      try { ann = ` • Annualized ROI: ${annualizedRoi(a, b, c).toFixed(2)}%/yr`; } catch { ann = ''; }
      return `Net Gain: ${(b - a).toFixed(2)} • ROI: ${a ? (((b - a) / a) * 100).toFixed(2) : 0}%${ann}`;
    }
    if (s === 'roas-calculator') return `ROAS: ${b ? (a / b).toFixed(2) : 0}x (${b ? ((a / b) * 100).toFixed(0) : 0}%)`;
    if (s === 'cagr-calculator') return `CAGR: ${a > 0 && c > 0 ? ((Math.pow(b / a, 1 / c) - 1) * 100).toFixed(2) : 0}% per year`;
    if (s === 'break-even-calculator') {
      const cm = b - c;
      return cm > 0 ? `Break-Even: ${Math.ceil(a / cm).toLocaleString()} units • Revenue Needed: ${(Math.ceil(a / cm) * b).toFixed(2)}` : 'Selling price must exceed variable cost.';
    }
    if (s === 'commission-calculator') return `Commission (${b}%): ${((a * b) / 100).toFixed(2)} • Total Earnings: ${(c + (a * b) / 100).toFixed(2)}`;
    if (s === 'conversion-rate') return `Conversion Rate: ${b ? ((a / b) * 100).toFixed(2) : 0}%`;
    if (s === 'cpc-calculator') return `CPC: ${b ? (a / b).toFixed(4) : 0} per click`;
    if (s === 'cpm-calculator') return `CPM: ${b ? ((a / b) * 1000).toFixed(2) : 0} per 1,000 impressions`;
    if (s === 'ctr-calculator') return `CTR: ${b ? ((a / b) * 100).toFixed(2) : 0}%`;
    if (s === 'inflation-calculator') return `Future Equivalent (${c} yrs @ ${b}%): ${(a * Math.pow(1 + b / 100, c)).toFixed(2)} • Purchasing Power: ${(a / Math.pow(1 + b / 100, c)).toFixed(2)}`;
    if (s === 'salary-calculator') { const hrs = Math.max(1, (b || 40) * (c || 52)); return `Hourly: ${(a / hrs).toFixed(2)} • Monthly: ${(a / 12).toFixed(2)} • Weekly: ${(a / (c || 52)).toFixed(2)}`; }
    if (s === 'freelance-rate-calculator') { const hrs = Math.max(1, (b || 30) * (c || 46)); return `Recommended Hourly Rate: ${(a / hrs).toFixed(2)}/hr (at ${hrs} billable hrs/yr)`; }
    if (s === 'savings-goal') {
      // Compound interest: the old formula was plain target ÷ monthly (100 months
      // claimed for ₹1,00,000 @ ₹1,000/mo at 5%; the correct answer is ~84).
      try {
        const r = savingsMonths(a, b, c);
        return `Months to Goal: ${r.months} months (${(r.months / 12).toFixed(1)} years) • You save ₹${r.contributed.toLocaleString()} • Interest earned: ₹${r.interest.toLocaleString()}${c > 0 ? ` @ ${c}% p.a.` : ''}`;
      } catch (e: any) { return e.message; }
    }
    if (s === 'revenue-calculator') {
      const revenue = a * b;
      const profit = (a - c) * b;
      return `Revenue: ${revenue.toFixed(2)} (${a} × ${b})${c > 0 ? ` • Profit: ${profit.toFixed(2)} • Margin: ${a ? (((a - c) / a) * 100).toFixed(2) : 0}%` : ''}`;
    }
    if (s === 'electricity-cost-calculator') { const kwh = (a * b) / 1000; return `Daily: ${kwh.toFixed(2)} kWh (${(kwh * c).toFixed(2)}) • Monthly (30d): ${(kwh * 30 * c).toFixed(2)}`; }
    if (s === 'fuel-cost-calculator') { const l = b > 0 ? a / b : 0; return `Fuel Needed: ${l.toFixed(2)} L • Total Trip Cost: ${(l * c).toFixed(2)}`; }
    if (s === 'calorie-calculator') { const bmr = 10 * a + 6.25 * b - 5 * c + 5; return `BMR: ${Math.round(bmr)} kcal/day • Maintenance (Moderate): ${Math.round(bmr * 1.55)} kcal/day • Fat Loss: ${Math.round(bmr * 1.55 - 500)} kcal/day`; }
    if (s === 'pace-calculator') { const mins = b + c / 60; const pace = a > 0 ? mins / a : 0; return `Pace: ${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, '0')} min/km • Speed: ${mins > 0 ? ((a / mins) * 60).toFixed(2) : 0} km/h`; }
    if (s === 'percentage-calculator') return `${b}% of ${a} = ${((a * b) / 100).toFixed(4)} • ${b} is ${c ? ((b / c) * 100).toFixed(2) : 0}% of ${c}`;
    if (s === 'rule-of-72') return `Doubling time at ${b}% = ${(72 / Math.max(0.01, b)).toFixed(2)} years`;
    if (s === 'temperature-converter') return `${a}°C = ${((a * 9) / 5 + 32).toFixed(2)}°F = ${(a + 273.15).toFixed(2)}K`;
    if (s === 'length-converter') return `${a} km = ${(a * 0.621371).toFixed(4)} mi = ${(a * 1000).toFixed(1)} m = ${(a * 3280.84).toFixed(1)} ft`;
    if (s === 'weight-converter') return `${a} kg = ${(a * 2.20462).toFixed(4)} lb = ${(a * 35.274).toFixed(2)} oz`;
    if (s === 'area-converter') return `${a} sq.m = ${(a * 10.7639).toFixed(2)} sq.ft = ${(a * 0.000247105).toFixed(4)} acres`;
    if (s === 'volume-converter') return `${a} L = ${(a * 0.264172).toFixed(4)} US gal = ${(a * 1000).toFixed(0)} mL`;
    if (s === 'speed-converter') return `${a} km/h = ${(a * 0.621371).toFixed(2)} mph = ${(a / 3.6).toFixed(2)} m/s`;
    if (s === 'bytes-converter') return `${a} MB = ${(a / 1024).toFixed(4)} GB = ${(a * 1024).toFixed(0)} KB`;
    if (s === 'unit-price') return `Price per unit: ${b ? (a / b).toFixed(4) : 0}`;
    if (s === 'quadratic-solver') {
      const disc = b * b - 4 * a * c;
      if (a === 0) return 'a must be non-zero for a quadratic equation.';
      if (disc < 0) return `Complex roots: ${(-b / (2 * a)).toFixed(3)} ± ${(Math.sqrt(-disc) / (2 * a)).toFixed(3)}i`;
      const sqrtDisc = Math.sqrt(disc);
      // Choose the numerator with matching signs, then use x₁x₂=c/a.
      // This avoids subtracting two nearly equal numbers for the small root.
      const q = -0.5 * (b + (b >= 0 ? sqrtDisc : -sqrtDisc));
      const same = -b / (2 * a);
      const big = disc === 0 || q === 0 ? same : q / a;
      const small = disc === 0 || q === 0 ? same : c / q;
      const [x1, x2] = b >= 0 ? [small, big] : [big, small];
      const formatRoot = (x: number) => {
        const fixed = x.toFixed(4);
        return x !== 0 && Number(fixed) === 0 ? x.toExponential(4) : fixed;
      };
      return `x₁ = ${formatRoot(x1)} • x₂ = ${formatRoot(x2)} (Δ = ${disc.toFixed(2)})`;
    }
    if (s === 'gcd-lcm') {
      // The third number used to be ignored — it now joins the calculation
      // (leave it 0 for a two-number result).
      const nums = c !== 0 ? [Math.round(a), Math.round(b), Math.round(c)] : [Math.round(a), Math.round(b)];
      return `GCD(${nums.join(', ')}) = ${gcdN(nums)} • LCM = ${lcmN(nums)}`;
    }
    if (s === 'exponent-calculator') return `${a}^${b} = ${Math.pow(a, b).toPrecision(10)}`;
    if (s === 'modulo-calculator') return `${a} mod ${b} = ${b ? (((a % b) + b) % b) : 'undefined'}`;
    if (s === 'number-base-converter') {
      const n = Math.floor(Math.abs(a));
      return `Dec: ${n} | Bin: ${n.toString(2)} | Oct: ${n.toString(8)} | Hex: 0x${n.toString(16).toUpperCase()}`;
    }
    if (s === 'dpi-calculator') return `PPI / DPI: ${c > 0 ? (Math.hypot(a, b) / c).toFixed(2) : 0} PPI (${a}×${b} on ${c}")`;
    if (s === 'aspect-ratio' || s === 'resolution-calculator') {
      const gcd = (x: number, y: number): number => y === 0 ? Math.abs(x) : gcd(y, x % y);
      const g = gcd(Math.round(a) || 1, Math.round(b) || 1);
      return `Aspect Ratio: ${Math.round(a) / g}:${Math.round(b) / g} • Megapixels: ${((a * b) / 1e6).toFixed(2)} MP`;
    }
    if (s === 'px-to-rem') return `${a}px = ${(a / Math.max(1, b || 16)).toFixed(4)}rem (base ${b || 16}px)`;
    if (s === 'golden-ratio') return `φ Ratio: Long = ${(a * 1.618034).toFixed(2)} • Short = ${(a / 1.618034).toFixed(2)}`;
    if (s === 'ratio-calculator' || s === 'proportion-calculator') {
      // "Simplified Ratio" used to echo the input unsimplified (2:4, 6:9).
      const [sa, sb] = simplifyRatio(a, b);
      return `Simplified Ratio: ${sa}:${sb} • If first = ${c}, second = ${a ? ((b * c) / a).toFixed(3) : 0}`;
    }
    return `Result (${a}, ${b}): ${(a * (1 + b / 100)).toFixed(2)} • Difference: ${(a - b).toFixed(2)} • Ratio: ${b ? (a / b).toFixed(4) : '0'}`;
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="grid gap-3 sm:grid-cols-3">
        <NumField label={lblA} value={a} onChange={setA} />
        <NumField label={lblB} value={b} onChange={setB} />
        <NumField label={lblC} value={c} onChange={setC} />
      </div>
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
        {computeResult()}
      </div>
    </div>
  );
}

// Keep this tool's raw values separate from shared NumField behavior. Exact
// decimal fractions preserve zeros and signs without overflow before display.
type PercentChangeInput = { numerator: bigint; denominator: bigint } | { error: string };
const PC_MAX = ((1n << 53n) - 1n) << 971n;
const PC_MIN_DENOMINATOR = 1n << 1074n;
const pcAbs = (n: bigint) => n < 0n ? -n : n;

function pcInRange(numerator: bigint, denominator: bigint): boolean {
  const abs = pcAbs(numerator);
  return abs === 0n || (abs <= PC_MAX * denominator && abs * PC_MIN_DENOMINATOR >= denominator);
}

function pcInput(raw: string): PercentChangeInput {
  const text = raw.trim();
  if (!text) return { error: 'Enter a value.' };
  const m = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(text);
  if (text.length > 64 || !m) return { error: 'Enter a finite decimal number, such as 25 or 1e3.' };
  const fraction = m[3] ?? m[4] ?? '';
  const digits = ((m[2] ?? '') + fraction).replace(/^0+/, '');
  if (!digits) return { numerator: 0n, denominator: 1n };
  const exponent = Number(m[5] ?? '0') - fraction.length;
  const order = exponent + digits.length - 1;
  const rangeError = 'Enter a value within the supported numeric range.';
  if (!Number.isSafeInteger(exponent) || order < -324 || order > 308) return { error: rangeError };
  const magnitude = BigInt(digits);
  const n = (m[1] === '-' ? -magnitude : magnitude) * (exponent >= 0 ? 10n ** BigInt(exponent) : 1n);
  const d = exponent < 0 ? 10n ** BigInt(-exponent) : 1n;
  return pcInRange(n, d) ? { numerator: n, denominator: d } : { error: rangeError };
}

function pcFormat(n: bigint, d: bigint, signed = false): string {
  const sign = n < 0n ? '-' : n > 0n && signed ? '+' : '';
  const a = pcAbs(n);
  const round = (x: bigint, y: bigint) => (2n * x + y) / (2n * y);
  const hundredths = round(100n * a, d);
  if (a === 0n || (hundredths > 0n && a < 1_000_000_000_000n * d)) {
    return `${sign}${hundredths / 100n}.${String(hundredths % 100n).padStart(2, '0')}`;
  }

  // Keep very small nonzero and very large results readable without
  // displaying a false 0.00 or stretching the calculator horizontally.
  let exponent = a.toString().length - d.toString().length;
  const below = exponent >= 0 ? a < d * 10n ** BigInt(exponent) : a * 10n ** BigInt(-exponent) < d;
  if (below) exponent--;
  const shift = 5 - exponent;
  let sig = shift >= 0 ? round(a * 10n ** BigInt(shift), d) : round(a, d * 10n ** BigInt(-shift));
  if (sig === 1_000_000n) { sig /= 10n; exponent++; }
  const tail = String(sig % 100_000n).padStart(5, '0').replace(/0+$/, '');
  return `${sign}${sig / 100_000n}${tail ? '.' + tail : ''}e${exponent >= 0 ? '+' : ''}${exponent}`;
}

function PercentageChangeTool() {
  const [raw, setRaw] = useState(['10000', '10']);
  const fields = raw.map(pcInput);
  const [initial, next] = fields;
  let result = 'Enter both values to calculate percentage change.';
  let delta = '';
  let negativeBaseline = false;

  if (!('error' in initial) && !('error' in next)) {
    const n = next.numerator * initial.denominator - initial.numerator * next.denominator;
    const d = next.denominator * initial.denominator;
    if (!pcInRange(n, d)) {
      result = 'The change is outside the supported numeric range.';
    } else {
      delta = pcFormat(n, d, true);
      const a = initial.numerator;
      negativeBaseline = a < 0n;
      if (a === 0n) {
        result = 'Percentage change is undefined when the initial value is zero.';
      } else {
        const pctNumerator = 100n * (a < 0n ? -n : n);
        const pctDenominator = next.denominator * pcAbs(a);
        result = pcInRange(pctNumerator, pctDenominator)
          ? `Relative change: ${pcFormat(pctNumerator, pctDenominator)}%`
          : 'The percentage change is outside the supported numeric range.';
      }
    }
  }

  return (
    <div className="space-y-4 text-xs">
      <div className="grid gap-3 sm:grid-cols-2">
        {['Initial Value', 'New Value'].map((label, i) => {
          const field = fields[i];
          const error = 'error' in field ? field.error : '';
          const errorId = `percentage-change-field-${i}-error`;
          return (
            <div className="min-w-0" key={label}>
              <label>
                {label}
                <input
                  type="text"
                  inputMode="decimal"
                  className="input-field mt-1 font-mono"
                  value={raw[i]}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  onChange={(e) => {
                    const value = e.currentTarget.value;
                    setRaw((prev) => prev.map((v, j) => j === i ? value : v));
                  }}
                />
              </label>
              {error && <p id={errorId} className="mt-1 text-red-700 dark:text-red-300">{error}</p>}
            </div>
          );
        })}
      </div>
      <div role="status" aria-atomic="true" className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold break-words">
        <div>{result}</div>
        {delta && <div>Change in units: {delta}</div>}
      </div>
      {negativeBaseline && (
        <p>The percentage uses the signed initial value. Use the change in units to tell whether the value rose or fell.</p>
      )}
    </div>
  );
}

