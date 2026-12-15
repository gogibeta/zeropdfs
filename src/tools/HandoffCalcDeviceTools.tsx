import React, { useEffect, useRef, useState } from 'react';
import type { ToolDef } from '../data/tools';
import { downloadBlob } from '../lib/sanitize';
import NumField from '../components/NumField';

// X payout calculator — $ per 1,000 verified impressions, from 39 payouts
// creators posted Sep 25–Dec 4, 2026 (27 creators; newest data Dec 4, 2026).
// X publishes no rate; these are reported figures, not a promise.
// p25–p75 = the middle half of reports; median = the middle payout.
const XP_RATES: Record<'all' | 'tech' | 'finance' | 'other' | 'few', { label: string; short: string; n: number; min: number; p25: number; median: number; p75: number; max: number }> = {
  all: { label: 'All reports', short: 'All reports', n: 39, min: 0.07, p25: 0.52, median: 0.89, p75: 1.24, max: 4.82 },
  tech: { label: 'Tech, AI and builders', short: 'Tech, AI and builders', n: 17, min: 0.74, p25: 0.95, median: 1.23, p75: 1.47, max: 4.82 },
  finance: { label: 'Finance and investing', short: 'Finance and investing', n: 7, min: 0.47, p25: 0.52, median: 0.59, p75: 0.81, max: 0.97 },
  other: { label: 'Other topics', short: 'Other topics', n: 11, min: 0.28, p25: 0.51, median: 0.71, p75: 0.85, max: 2.9 },
  few: { label: 'Few verified viewers (under 15% of impressions)', short: 'Few verified viewers', n: 4, min: 0.07, p25: 0.08, median: 0.13, p75: 0.18, max: 0.2 },
};

function parseProbabilityCount(raw: string): { count: number | null; error: string } {
  const text = raw.trim();
  if (!text) return { count: null, error: 'This count is required.' };
  const digits = /^\+?(\d+)(?:\.0+)?$/.exec(text);
  if (!digits) return { count: null, error: 'Enter a non-negative whole number.' };
  const count = Number(digits[1]);
  if (!Number.isSafeInteger(count)) {
    return { count: null, error: 'Enter a whole number no larger than 9,007,199,254,740,991.' };
  }
  return { count, error: '' };
}

function ProbabilityCalculator() {
  const labels = ['Favorable Outcomes', 'Total Outcomes', 'Independent Trials'];
  const [raw, setRaw] = useState(['1', '6', '2']);
  const parsed = raw.map(parseProbabilityCount);
  const [favorable, total, trials] = parsed.map((entry) => entry.count);
  const errors = parsed.map((entry) => entry.error);
  if (total === 0) errors[1] = 'Total outcomes must be at least 1.';
  if (total !== null && total > 0 && favorable !== null && favorable > total) {
    errors[0] = 'Favorable outcomes cannot exceed total outcomes.';
  }

  let result = '';
  if (!errors.some(Boolean) && favorable !== null && total !== null && total > 0 && trials !== null) {
    const p = favorable / total;
    let all = 0;
    let any = 0;
    if (trials === 0) {
      all = 1;
    } else if (favorable === total) {
      all = 1;
      any = 1;
    } else if (favorable > 0) {
      // Use integral counts for the complement and avoid subtracting nearly
      // equal floating-point values when success or failure is rare.
      const q = (total - favorable) / total;
      const logP = p <= 0.5 ? Math.log(p) : Math.log1p(-q);
      const logQ = q <= 0.5 ? Math.log(q) : Math.log1p(-p);
      all = Math.exp(trials * logP);
      any = -Math.expm1(trials * logQ);
    }
    result = `Single Trial: ${(p * 100).toFixed(2)}% • All ${trials} trials: ${(all * 100).toFixed(3)}% • At least once: ${(any * 100).toFixed(2)}%`;
  }

  return (
    <div className="space-y-4 text-xs">
      <div className="grid gap-3 sm:grid-cols-3">
        {labels.map((label, i) => {
          const errorId = `probability-count-${i}-error`;
          return (
            <div key={label} className="min-w-0">
              <label>
                {label}
                <input type="text" inputMode="numeric" value={raw[i]}
                  className="input-field mt-1 font-mono"
                  aria-invalid={errors[i] ? true : undefined}
                  aria-describedby={errors[i] ? `${errorId} probability-count-rules` : 'probability-count-rules'}
                  onChange={(e) => {
                    const value = e.currentTarget.value;
                    setRaw((prev) => prev.map((old, j) => j === i ? value : old));
                  }} />
              </label>
              {errors[i] && <p id={errorId} className="mt-1 text-red-700 dark:text-red-300">{errors[i]}</p>}
            </div>
          );
        })}
      </div>
      <p id="probability-count-rules" className="text-neutral-600 dark:text-neutral-300">
        Enter three whole counts from 0 to 9,007,199,254,740,991. Total outcomes must be at least 1.
      </p>
      <div role="status" aria-atomic="true" className="rounded-xl border-2 border-[#1a1917]/20 dark:border-[#e8e2d5]/20 bg-neutral-50 dark:bg-[#191816] p-5 font-mono text-sm font-bold break-words">
        {result || 'Correct the counts above to calculate probabilities.'}
      </div>
      {result && trials === 0 && <p>No trials means no success occurred, so “at least once” is 0%. No trial failed, so “all 0 trials” is 100% by convention.</p>}
    </div>
  );
}

// Compare calendar labels, not the length of a local midnight interval.
function civilDayOrdinal(year: number, month: number, day: number): number | null {
  if (year < 1) return null;
  const utc = new Date(0);
  // setUTCFullYear also preserves four-digit years such as 0099.
  utc.setUTCFullYear(year, month - 1, day);
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) return null;
  return utc.getTime() / 86400000;
}

function parseWorkHour(raw: string): { units: bigint; places: number } | null {
  const text = raw.trim();
  if (text.length > 48) return null;
  const m = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i.exec(text);
  if (!m) return null;
  const fraction = m[3] ?? m[4] ?? '';
  const digits = (m[2] ?? '') + fraction;
  const exponent = Number(m[5] ?? '0');
  if (digits.length > 24 || Math.abs(exponent) > 24) return null;
  const places = fraction.length - exponent;
  let units = BigInt(digits) * (m[1] === '-' ? -1n : 1n);
  if (places < 0) units *= 10n ** BigInt(-places);
  return { units, places: Math.max(0, places) };
}

function WorkHoursCalculator() {
  const labels = ['Start Hour (24h, e.g. 9)', 'End Hour (24h, e.g. 17.5)', 'Unpaid Break (Hours)'];
  const [hours, setHours] = useState(['9', '17.5', '0.5']);
  const [start, end, pause] = hours.map(parseWorkHour);
  let total: { decimal: string; hours: string; minutes: string } | null = null;
  if (start && end && pause) {
    const places = Math.max(start.places, end.places, pause.places);
    const scale = 10n ** BigInt(places);
    const align = (part: NonNullable<ReturnType<typeof parseWorkHour>>) =>
      part.units * 10n ** BigInt(places - part.places);
    const net = align(end) - align(start) - align(pause);
    // Keep the existing same-day zero floor. Round before splitting minutes.
    const paid = net > 0n ? net : 0n;
    const round = (multiple: bigint) => (2n * multiple * paid + scale) / (2n * scale);
    const cents = round(100n);
    const minutes = round(60n);
    total = {
      decimal: String(cents / 100n) + '.' + String(cents % 100n).padStart(2, '0'),
      hours: String(minutes / 60n),
      minutes: String(minutes % 60n),
    };
  }
  const parsed = [start, end, pause];
  const invalid = hours.some((value, index) => !!value.trim() && !parsed[index]);

  return (
    <div className="space-y-4 text-xs">
      <div className="grid gap-3 sm:grid-cols-3">
        {labels.map((label, index) => (
          <label key={label}>{label}
            <input type="text" inputMode="decimal" value={hours[index]}
              onChange={(e) => {
                const value = e.currentTarget.value;
                setHours((previous) => previous.map((item, i) => i === index ? value : item));
              }}
              aria-invalid={!parsed[index] && !!hours[index].trim() ? true : undefined}
              aria-describedby="work-hours-result"
              className="input-field mt-1 font-mono" />
          </label>
        ))}
      </div>
      <div id="work-hours-result" role="status" className="rounded-xl border-2 border-[#1a1917]/20 dark:border-[#e8e2d5]/20 bg-neutral-50 dark:bg-[#191816] p-5 font-mono text-sm font-bold [overflow-wrap:anywhere]">
        {total
          ? <>Total Work Hours: {total.decimal} hrs ({total.hours}h {total.minutes}m)</>
          : invalid
            ? 'Enter decimal hours using up to 24 digits and an exponent between −24 and 24, if used.'
            : 'Enter a start hour, an end hour, and an unpaid break. Use 0 for no break.'}
      </div>
    </div>
  );
}

export default function HandoffCalcDeviceTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;

  // Device test states (§6)
  const [camActive, setCamActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micActive, setMicActive] = useState(false);
  // Batch 33 fix (2026-12-09): this state was NEVER declared — the mic/webcam
  // handlers called setStatus() and the render read `status`, both unbound.
  // esbuild ships unbound names as runtime globals with only a build warning,
  // so `status` silently read window.status ("") and setStatus() threw a
  // ReferenceError inside the async handler: the buttons did nothing at all.
  // Declared here, next to the other device-test state.
  const [status, setStatus] = useState('');
  const [reactState, setReactState] = useState<'idle' | 'wait' | 'go' | 'done'>('idle');
  const [reactMs, setReactMs] = useState<number[]>([]);
  const reactStartRef = useRef(0);
  const reactTimerRef = useRef<any>(null);
  const [mouseHz, setMouseHz] = useState(0);
  const [mouseClicks, setMouseClicks] = useState({ left: 0, middle: 0, right: 0 });
  const mouseTimesRef = useRef<number[]>([]);
  const [spaceCount, setSpaceCount] = useState(0);
  const [spaceTimer, setSpaceTimer] = useState(10);
  const [spaceRunning, setSpaceRunning] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Calculator inputs (§5) — smart defaults per tool
  const DEFAULTS: Record<string, [number, number, number]> = {
    'grade-calculator': [88, 92, 85],
    'gpa-calculator': [3.7, 3.3, 4.0],
    'test-grade-calculator': [42, 50, 0],
    'cgpa-calculator': [8.4, 8.8, 9.1],
    'macro-calculator': [2200, 30, 40],
    'bac-calculator': [3, 75, 2],
    'water-intake-calculator': [70, 30, 0],
    'one-rep-max-calculator': [80, 8, 0],
    'body-fat-calculator': [82, 38, 175],
    'pregnancy-calculator': [12, 0, 0],
    'ovulation-calculator': [28, 14, 0],
    'ohms-law-calculator': [12, 2, 0],
    'square-footage-calculator': [15, 20, 1],
    'debt-payoff-calculator': [15000, 18, 500],
    'retirement-calculator': [50000, 1000, 25],
    'rent-vs-buy-calculator': [400000, 2200, 6.5],
    'income-tax-calculator': [1400000, 0, 0],
    'gst-calculator': [10000, 18, 0],
    'hra-calculator': [600000, 240000, 200000],
    'gratuity-calculator': [60000, 7, 0],
    'fd-calculator': [100000, 7.2, 5],
    'ppf-calculator': [150000, 7.1, 15],
    'nps-pension-calculator': [10000, 10, 25],
    'days-until': [30, 0, 0],
    'amortization-schedule': [250000, 6.5, 30],
    'currency-converter': [100, 84.5, 0],
    'military-time-converter': [18, 30, 0],
    'etsy-fee-calculator': [35, 5, 0],
    'paypal-fee-calculator': [100, 3.49, 0.49],
    'amazon-fba-calculator': [29.99, 8, 4.75],
    'timezone-meeting-planner': [14, -5, 5.5],
  };
  const def = DEFAULTS[s] || [100, 10, 5];
  const [a, setA] = useState(def[0]);
  const [b, setB] = useState(def[1]);
  const [c, setC] = useState(def[2]);
  // Batch 8 branch state
  const [gpaRows, setGpaRows] = useState<Array<{ grade: string; credits: string }>>([
    { grade: 'A', credits: '3' }, { grade: 'B+', credits: '4' }, { grade: 'A-', credits: '3' }, { grade: '', credits: '' },
  ]);
  const [cgpaRows, setCgpaRows] = useState<Array<{ sgpa: string; credits: string }>>([
    { sgpa: '8.4', credits: '20' }, { sgpa: '8.8', credits: '22' }, { sgpa: '9.1', credits: '20' }, { sgpa: '', credits: '' },
  ]);
  const [pregLmp, setPregLmp] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 84); return d.toISOString().slice(0, 10); });
  const [ovuLmp, setOvuLmp] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 10); return d.toISOString().slice(0, 10); });
  const [ovuCycle, setOvuCycle] = useState(28);
  const [ohmSolve, setOhmSolve] = useState<'V' | 'I' | 'R' | 'P'>('R');
  const [ohmX, setOhmX] = useState('12');
  const [ohmY, setOhmY] = useState('2');
  const [debts, setDebts] = useState<Array<{ name: string; balance: string; apr: string; min: string }>>([
    { name: 'Credit Card', balance: '8000', apr: '24', min: '200' },
    { name: 'Personal Loan', balance: '12000', apr: '12', min: '300' },
    { name: '', balance: '', apr: '', min: '' },
  ]);
  const [debtExtra, setDebtExtra] = useState(200);
  const [debtMethod, setDebtMethod] = useState<'avalanche' | 'snowball'>('avalanche');
  const [gstMode, setGstMode] = useState<'add' | 'remove'>('add');
  const [ccFrom, setCcFrom] = useState('USD');
  const [ccTo, setCcTo] = useState('INR');
  const [ccRate, setCcRate] = useState<number | null>(null);
  const [ccLive, setCcLive] = useState(false);
  const [ccManual, setCcManual] = useState('');
  const [milMode, setMilMode] = useState<'to12' | 'to24'>('to12');
  const [milHour12, setMilHour12] = useState(6);
  const [milMin, setMilMin] = useState(30);
  const [milAmPm, setMilAmPm] = useState<'AM' | 'PM'>('PM');
  // Net Promoter Score states
  const [npsMode, setNpsMode] = useState<'counts' | 'scores'>('counts');
  const [npsProm, setNpsProm] = useState(120);
  const [npsPass, setNpsPass] = useState(50);
  const [npsDetr, setNpsDetr] = useState(30);
  const [npsScores, setNpsScores] = useState('10\n9\n10\n8\n7\n5\n10\n9\n6\n10');
  // X payout calculator states
  const [xpViews, setXpViews] = useState(250000);
  const [xpGroup, setXpGroup] = useState<'all' | 'tech' | 'finance' | 'other' | 'few'>('all');
  const [xpPlan, setXpPlan] = useState('');
  const [xpFollowers, setXpFollowers] = useState(0);
  const [xpViews90, setXpViews90] = useState(0);
  const [xpPaid, setXpPaid] = useState(0);
  const [xpPaidViews, setXpPaidViews] = useState(0);
  useEffect(() => {
    if (s !== 'currency-converter') return;
    let alive = true;
    setCcLive(false);
    setCcRate(null);
    fetch(`https://api.exchangerate-api.com/v4/latest/${ccFrom}`)
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        const rate = j?.rates?.[ccTo];
        if (typeof rate === 'number') { setCcRate(rate); setCcLive(true); }
      })
      .catch(() => { /* live rate unavailable — manual rate fallback below */ });
    return () => { alive = false; };
  }, [s, ccFrom, ccTo]);
  const [targetDate, setTargetDate] = useState('2026-12-31');

  useEffect(() => {
    if (!spaceRunning) return;
    const id = setInterval(() => {
      setSpaceTimer((t) => {
        if (t <= 1) { setSpaceRunning(false); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [spaceRunning]);

  useEffect(() => {
    if (s !== 'spacebar-counter') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!spaceRunning && spaceTimer === 10) setSpaceRunning(true);
        if (spaceTimer > 0) setSpaceCount((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [s, spaceRunning, spaceTimer]);

  // === §6 DEVICE TESTS ===
  // getUserMedia can hang forever when the browser neither grants nor denies
  // (headless/cloud browsers show no prompt and never settle) — the old
  // code then sat silent with no message. Race it against a 5 s timeout so
  // the page always answers honestly.
  const gumWithTimeout = (constraints: MediaStreamConstraints, ms = 5000): Promise<MediaStream> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      const e = new Error('mediaDevices unavailable') as Error & { name: string };
      e.name = 'NotSupportedError';
      return Promise.reject(e);
    }
    return Promise.race([
      navigator.mediaDevices.getUserMedia(constraints),
      new Promise<MediaStream>((_, rej) => setTimeout(() => {
        const e = new Error('permission request unanswered') as Error & { name: string };
        e.name = 'TimeoutError';
        rej(e);
      }, ms)),
    ]);
  };

  if (s === 'webcam-test') {
    return (
      <div className="space-y-4 text-xs">
        <button type="button" className="btn-primary" onClick={async () => {
          setStatus('');
          try {
            const st = await gumWithTimeout({ video: true });
            if (videoRef.current) { videoRef.current.srcObject = st; await videoRef.current.play(); }
            setCamActive(true);
          } catch (e) {
            // Batch 33: the old code swallowed the getUserMedia failure, so the
            // page sat on a black "Unable to play media." video with no message.
            // The timeout race (above) covers the hang case too.
            const name = (e as Error)?.name || 'permission denied';
            setStatus(name === 'TimeoutError'
              ? 'Camera did not answer within 5 seconds — this browser has no camera, or the permission request is blocked. Try Chrome on your device.'
              : `Camera unavailable (${name}) — allow camera access in your browser, or try Chrome on your device.`);
          }
        }}>{camActive ? 'Webcam Active' : 'Start Webcam Test'}</button>
        <video ref={videoRef} className="w-full max-w-xl rounded-xl border bg-black" playsInline muted />
        {status && <p className="text-xs font-medium text-red-600 dark:text-red-400">{status}</p>}
      </div>
    );
  }
  if (s === 'mic-test') {
    return (
      <div className="space-y-4 text-xs">
        <button type="button" className="btn-primary" onClick={async () => {
          setStatus('');
          try {
            const st = await gumWithTimeout({ audio: true });
            const ctx = new AudioContext();
            const src = ctx.createMediaStreamSource(st);
            const an = ctx.createAnalyser(); an.fftSize = 256; src.connect(an);
            const data = new Uint8Array(an.frequencyBinCount);
            setMicActive(true);
            const loop = () => { an.getByteFrequencyData(data); setMicLevel(Math.round(data.reduce((x, y) => x + y, 0) / data.length)); requestAnimationFrame(loop); };
            loop();
          } catch (e) {
            // Batch 33: the old code swallowed the getUserMedia failure, so the
            // meter sat at 0 dB with no message. The timeout race (above)
            // covers the hang case too.
            const name = (e as Error)?.name || 'permission denied';
            setStatus(name === 'TimeoutError'
              ? 'Microphone did not answer within 5 seconds — this browser has no microphone, or the permission request is blocked. Try Chrome on your device.'
              : `Microphone unavailable (${name}) — allow microphone access in your browser, or try Chrome on your device.`);
          }
        }}>{micActive ? 'Microphone Listening...' : 'Start Microphone Meter'}</button>
        <div className="h-6 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${Math.min(100, micLevel * 1.4)}%` }} />
        </div>
        <div className="font-mono">Live Input Level: {micLevel} dB</div>
        {status && <p className="text-xs font-medium text-red-600 dark:text-red-400">{status}</p>}
      </div>
    );
  }
  if (s === 'speaker-test') {
    const playTone = (pan: number) => {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator(); const panner = ctx.createStereoPanner(); const g = ctx.createGain();
      osc.frequency.value = pan < 0 ? 440 : pan > 0 ? 554 : 494;
      panner.pan.value = pan; g.gain.value = 0.2;
      osc.connect(panner); panner.connect(g); g.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.8);
    };
    return (
      <div className="flex flex-wrap gap-3 text-xs">
        <button type="button" className="btn-primary" onClick={() => playTone(-1)}>Test Left Channel</button>
        <button type="button" className="btn-primary" onClick={() => playTone(0)}>Test Stereo Center</button>
        <button type="button" className="btn-primary" onClick={() => playTone(1)}>Test Right Channel</button>
      </div>
    );
  }
  if (s === 'reaction-time-test') {
    const startRound = () => {
      setReactState('wait');
      reactTimerRef.current = setTimeout(() => { reactStartRef.current = performance.now(); setReactState('go'); }, 1200 + Math.random() * 2500);
    };
    const handleClick = () => {
      if (reactState === 'idle' || reactState === 'done') return startRound();
      if (reactState === 'wait') { clearTimeout(reactTimerRef.current); setReactState('idle'); return; }
      if (reactState === 'go') {
        const ms = Math.round(performance.now() - reactStartRef.current);
        setReactMs((p) => [...p, ms].slice(-5));
        setReactState('done');
      }
    };
    const avg = reactMs.length ? Math.round(reactMs.reduce((x, y) => x + y, 0) / reactMs.length) : 0;
    return (
      <div className="space-y-4">
        <button type="button" onClick={handleClick} className={`w-full py-16 rounded-2xl text-xl font-bold text-white transition ${reactState === 'go' ? 'bg-emerald-600' : reactState === 'wait' ? 'bg-rose-600' : 'bg-neutral-800'}`}>
          {reactState === 'idle' ? 'Click to Start Reaction Test' : reactState === 'wait' ? 'Wait for GREEN...' : reactState === 'go' ? 'CLICK NOW!' : `${reactMs[reactMs.length - 1]} ms — Click for Next Round`}
        </button>
        {reactMs.length > 0 && <div className="font-mono text-xs">Last 5 rounds: {reactMs.join('ms, ')}ms · Average: <strong>{avg} ms</strong></div>}
      </div>
    );
  }
  if (s === 'mouse-test') {
    return (
      <div
        onMouseMove={() => {
          const now = performance.now();
          mouseTimesRef.current.push(now);
          mouseTimesRef.current = mouseTimesRef.current.filter((t) => now - t <= 1000);
          setMouseHz(mouseTimesRef.current.length);
        }}
        onMouseDown={(e) => {
          e.preventDefault();
          setMouseClicks((p) => ({ ...p, left: p.left + (e.button === 0 ? 1 : 0), middle: p.middle + (e.button === 1 ? 1 : 0), right: p.right + (e.button === 2 ? 1 : 0) }));
        }}
        onContextMenu={(e) => e.preventDefault()}
        className="p-10 rounded-2xl border-2 border-dashed text-center space-y-2 select-none"
      >
        <div className="text-3xl font-mono font-bold">{mouseHz} Hz</div>
        <div className="text-xs opacity-70">Move mouse rapidly inside this box to measure polling rate & test buttons.</div>
        <div className="font-mono text-xs pt-2">Left: {mouseClicks.left} · Middle: {mouseClicks.middle} · Right: {mouseClicks.right}</div>
      </div>
    );
  }
  if (s === 'spacebar-counter') {
    return (
      <div className="text-center space-y-4">
        <div className="text-5xl font-mono font-black">{spaceCount}</div>
        <div className="text-xs font-mono">Time left: {spaceTimer}s · Speed: {(spaceCount / Math.max(1, 10 - spaceTimer)).toFixed(1)} hits/sec</div>
        <button type="button" className="btn-secondary text-xs" onClick={() => { setSpaceCount(0); setSpaceTimer(10); setSpaceRunning(false); }}>Reset (Press Spacebar to Start)</button>
      </div>
    );
  }

  // === §5 REAL DOMAIN-SPECIFIC CALCULATORS ===
  if (s === 'days-until') {
    const now = new Date();
    const today = civilDayOrdinal(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const parts = /^(\d{4,6})-(\d{2})-(\d{2})$/.exec(targetDate);
    const target = parts ? civilDayOrdinal(Number(parts[1]), Number(parts[2]), Number(parts[3])) : null;
    const diff = target !== null && today !== null ? target - today : null;
    return (
      <div className="space-y-4 text-xs">
        <label className="block max-w-xs">Target Date <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="input-field mt-1" /></label>
        <div role="status" className="rounded-xl border p-5 font-mono text-base font-bold">
          {diff === null ? 'Choose a valid target date.' : diff >= 0
            ? `${diff} ${diff === 1 ? 'day' : 'days'} remaining (${(diff / 7).toFixed(1)} weeks)`
            : `${Math.abs(diff)} ${diff === -1 ? 'day' : 'days'} ago`}
        </div>
      </div>
    );
  }

  if (s === 'hours-calculator') return <WorkHoursCalculator />;

  if (s === 'probability-calculator') return <ProbabilityCalculator />;

  if (s === 'attendance-calculator' || s === 'final-grade-calculator') {
    return <AcademicCalculator key={s} attendance={s === 'attendance-calculator'} />;
  }

  // ---- Batch 8: dedicated branches (were generic-template echoes) ----

  // GPA calculator — per-course grade + credit hours, EMPTY rows excluded
  // (was: (4.0+3.0)/3 = 2.33 — the empty third course counted as 0).
  if (s === 'gpa-calculator') {
    const POINTS: Record<string, number> = { 'A': 4.0, 'A-': 3.7, 'B+': 3.3, 'B': 3.0, 'B-': 2.7, 'C+': 2.3, 'C': 2.0, 'C-': 1.7, 'D': 1.0, 'F': 0 };
    const filled = gpaRows.filter((r) => r.grade && Number(r.credits) > 0);
    const totalCredits = filled.reduce((sum, r) => sum + Number(r.credits), 0);
    const totalPoints = filled.reduce((sum, r) => sum + POINTS[r.grade] * Number(r.credits), 0);
    const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
    return (
      <div className="space-y-4 text-xs">
        <div className="space-y-2">
          {gpaRows.map((r, i) => (
            <div key={i} className="grid gap-2 grid-cols-[1fr_1fr_1fr] items-center">
              <span>Course {i + 1}</span>
              <select value={r.grade} onChange={(e) => setGpaRows(gpaRows.map((x, j) => j === i ? { ...x, grade: e.target.value } : x))} className="input-field">
                <option value="">— no grade —</option>
                {Object.keys(POINTS).map((g) => <option key={g} value={g}>{g} ({POINTS[g].toFixed(1)})</option>)}
              </select>
              <input type="text" inputMode="decimal" value={r.credits} placeholder="Credits" onChange={(e) => setGpaRows(gpaRows.map((x, j) => j === i ? { ...x, credits: e.target.value } : x))} className="input-field font-mono" />
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={() => setGpaRows([...gpaRows, { grade: '', credits: '' }])}>+ Add Course</button>
          <button type="button" className="btn-secondary" onClick={() => setGpaRows(gpaRows.slice(0, -1))} disabled={gpaRows.length <= 1}>− Remove</button>
        </div>
        <div className="rounded-xl border p-5 font-mono text-sm font-bold">
          {filled.length === 0 ? 'Enter at least one course with a grade and credits.' : (
            <>Term GPA: <strong>{gpa.toFixed(2)} / 4.00</strong> over {totalCredits} credit hours ({filled.length} course{filled.length === 1 ? '' : 's'} counted; empty rows ignored) — {gpa >= 3.5 ? "Dean's List Standing" : gpa >= 2.0 ? 'Good Standing' : 'Academic Review'}</>
          )}
        </div>
      </div>
    );
  }

  // CGPA calculator — per-semester SGPA + credits, EMPTY semesters excluded.
  if (s === 'cgpa-calculator') {
    const filled = cgpaRows.filter((r) => r.sgpa !== '' && Number(r.credits) > 0);
    const totalCredits = filled.reduce((sum, r) => sum + Number(r.credits), 0);
    const cgpa = totalCredits > 0 ? filled.reduce((sum, r) => sum + Number(r.sgpa) * Number(r.credits), 0) / totalCredits : 0;
    return (
      <div className="space-y-4 text-xs">
        <div className="space-y-2">
          {cgpaRows.map((r, i) => (
            <div key={i} className="grid gap-2 grid-cols-[1fr_1fr_1fr] items-center">
              <span>Semester {i + 1}</span>
              <input type="text" inputMode="decimal" value={r.sgpa} placeholder="SGPA (0–10)" onChange={(e) => setCgpaRows(cgpaRows.map((x, j) => j === i ? { ...x, sgpa: e.target.value } : x))} className="input-field font-mono" />
              <input type="text" inputMode="decimal" value={r.credits} placeholder="Credits" onChange={(e) => setCgpaRows(cgpaRows.map((x, j) => j === i ? { ...x, credits: e.target.value } : x))} className="input-field font-mono" />
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={() => setCgpaRows([...cgpaRows, { sgpa: '', credits: '' }])}>+ Add Semester</button>
          <button type="button" className="btn-secondary" onClick={() => setCgpaRows(cgpaRows.slice(0, -1))} disabled={cgpaRows.length <= 1}>− Remove</button>
        </div>
        <div className="rounded-xl border p-5 font-mono text-sm font-bold">
          {filled.length === 0 ? 'Enter at least one semester with an SGPA and credits.' : (
            <>CGPA: <strong>{cgpa.toFixed(2)} / 10</strong> over {totalCredits} credits ({filled.length} semester{filled.length === 1 ? '' : 's'} counted; empty rows ignored) • Approx. Percentage (×9.5): {(cgpa * 9.5).toFixed(2)}%</>
          )}
        </div>
      </div>
    );
  }

  // Pregnancy calculator — LMP date in, real due date out (was: weeks only,
  // no date input, never a due date).
  if (s === 'pregnancy-calculator') {
    const lmp = new Date(pregLmp + 'T00:00:00');
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const valid = !Number.isNaN(lmp.getTime()) && lmp <= today;
    const gestDays = valid ? Math.floor((today.getTime() - lmp.getTime()) / 86400000) : 0;
    const gestWeeks = Math.floor(gestDays / 7);
    const due = new Date(lmp.getTime() + 280 * 86400000);
    const rem = Math.max(0, 280 - gestDays);
    const tri = gestWeeks <= 13 ? '1st Trimester' : gestWeeks <= 27 ? '2nd Trimester' : '3rd Trimester';
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    return (
      <div className="space-y-4 text-xs">
        <label className="block max-w-xs">First Day of Last Menstrual Period <input type="date" value={pregLmp} onChange={(e) => setPregLmp(e.target.value)} className="input-field mt-1" /></label>
        <div className="rounded-xl border p-5 font-mono text-sm font-semibold space-y-1">
          {!valid ? <span className="text-red-600">Pick a valid LMP date (today or earlier).</span> : (
            <>
              <div>Estimated Due Date: <strong>{fmt(due)}</strong></div>
              <div>Gestation: <strong>Week {gestWeeks} of 40</strong> ({tri}) — {gestDays} days in</div>
              <div>Time remaining: <strong>{rem} days ({Math.floor(rem / 7)} weeks)</strong></div>
            </>
          )}
        </div>
        <div className="text-neutral-500">Naegele&apos;s rule (LMP + 280 days). An estimate only — your clinician&apos;s dating scan is the authority.</div>
      </div>
    );
  }

  // Ovulation calculator — calendar dates out (was: day-of-month only).
  if (s === 'ovulation-calculator') {
    const lmp = new Date(ovuLmp + 'T00:00:00');
    const valid = !Number.isNaN(lmp.getTime());
    const ovDay = Math.max(1, Math.round(ovuCycle) - 14);
    const ov = new Date(lmp.getTime() + ovDay * 86400000);
    const fStart = new Date(ov.getTime() - 5 * 86400000);
    const fEnd = new Date(ov.getTime() + 1 * 86400000);
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>First Day of Last Period <input type="date" value={ovuLmp} onChange={(e) => setOvuLmp(e.target.value)} className="input-field mt-1" /></label>
          <NumField label="Average Cycle Length (Days)" value={ovuCycle} onChange={setOvuCycle} />
        </div>
        <div className="rounded-xl border p-5 font-mono text-sm font-semibold space-y-1">
          {!valid ? <span className="text-red-600">Pick a valid LMP date.</span> : (
            <>
              <div>Estimated Ovulation: <strong>{fmt(ov)}</strong> (Cycle Day {ovDay})</div>
              <div>Fertile Window: <strong>{fmt(fStart)} – {fmt(fEnd)}</strong></div>
              <div>Next Period (est.): <strong>{fmt(new Date(lmp.getTime() + Math.round(ovuCycle) * 86400000))}</strong></div>
            </>
          )}
        </div>
        <div className="text-neutral-500">Assumes a {Math.round(ovuCycle)}-day cycle with ovulation 14 days before the next period. An estimate only.</div>
      </div>
    );
  }

  // Ohm's Law — calculate only from complete, finite values.
  if (s === 'ohms-law-calculator') {
    const labels = {
      V: ['Current (A)', 'Resistance (Ω)'], I: ['Voltage (V)', 'Resistance (Ω)'],
      R: ['Voltage (V)', 'Current (A)'], P: ['Voltage (V)', 'Current (A)'],
    }[ohmSolve];
    const fields = [
      { raw: ohmX, set: setOhmX },
      { raw: ohmY, set: setOhmY },
    ];
    const text = fields.map(({ raw }) => raw.trim());
    const numbers = text.map((raw) => {
      if (!raw) return null;
      const n = Number(raw);
      // A nonzero decimal that underflows is not an explicitly entered zero.
      if (!Number.isFinite(n) || (n === 0 && /[1-9]/.test(raw.split(/[eE]/, 1)[0]))) return null;
      return n;
    });
    const [x, y] = numbers;
    const divisionByZero = y === 0 && (ohmSolve === 'I' || ohmSolve === 'R');
    let message = '';
    let result: Record<typeof ohmSolve, number | null> | null = null;
    if (text.some((raw) => !raw)) {
      message = 'Enter both values to calculate a result.';
    } else if (x === null || y === null) {
      message = 'Enter two numbers within the supported range.';
    } else if (divisionByZero) {
      message = ohmSolve === 'I' ? 'Current is undefined when resistance is zero.'
        : 'Resistance is undefined when current is zero.';
    } else {
      const V = ohmSolve === 'V' ? x * y : x;
      const I = ohmSolve === 'I' ? x / y : ohmSolve === 'V' ? x : y;
      const R = ohmSolve === 'P' || ohmSolve === 'R' ? (y === 0 ? null : x / y) : y;
      result = { V, I, R, P: V * I };
    }
    const answer = result?.[ohmSolve];
    const unit = { V: 'V', I: 'A', R: 'Ω', P: 'W' }[ohmSolve];
    const format = (value: number | null, digits: number, suffix: string) => {
      if (value === null) return 'undefined (zero current)';
      return Number.isFinite(value) ? value.toFixed(digits) + ' ' + suffix : 'out of range';
    };
    return (
      <div className="space-y-4 text-xs">
        <label>Solve for
          <select value={ohmSolve} onChange={(e) => setOhmSolve(e.target.value as 'V' | 'I' | 'R' | 'P')} className="input-field mt-1">
            <option value="V">Voltage (V)</option>
            <option value="I">Current (I)</option>
            <option value="R">Resistance (R)</option>
            <option value="P">Power (P)</option>
          </select>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map(({ raw, set }, index) => (
            <label key={index}>{labels[index]} <input type="text" inputMode="decimal" required value={raw}
              onChange={(e) => set(e.currentTarget.value)}
              aria-invalid={numbers[index] === null || (index === 1 && divisionByZero) || undefined}
              className="input-field mt-1 font-mono" /></label>
          ))}
        </div>
        <div role="status" aria-atomic="true" className="rounded-xl border p-5 font-mono text-sm font-semibold space-y-1 break-words">
          {result && answer !== undefined && answer !== null && Number.isFinite(answer) ? (
            <>
              <div>{ohmSolve} = <strong>{answer.toFixed(3)} {unit}</strong></div>
              <div>Voltage: {format(result.V, 2, 'V')} • Current: {format(result.I, 3, 'A')} • Resistance: {format(result.R, 2, 'Ω')} • Power: {format(result.P, 2, 'W')}</div>
            </>
          ) : (message || 'Result is outside the supported numeric range.')}
        </div>
      </div>
    );
  }

  // Debt payoff — multiple debts + avalanche/snowball (was: single debt only).
  if (s === 'debt-payoff-calculator') {
    const filled = debts.filter((d) => d.name && Number(d.balance) > 0 && Number(d.apr) >= 0 && Number(d.min) > 0);
    const totalMin = filled.reduce((sum, d) => sum + Number(d.min), 0);
    const monthlyBudget = totalMin + Math.max(0, debtExtra);
    let sim: { order: string[]; months: number; totalPaid: number; totalInterest: number } | null = null;
    let simErr = '';
    if (filled.length > 0) {
      const order = [...filled].sort((x, y) => debtMethod === 'avalanche' ? Number(y.apr) - Number(x.apr) : Number(x.balance) - Number(y.balance));
      const balances = order.map((d) => ({ name: d.name, bal: Number(d.balance), r: Number(d.apr) / 1200, min: Number(d.min) }));
      if (monthlyBudget <= totalMin) simErr = 'Monthly budget must exceed the sum of minimum payments.';
      else {
        let months = 0;
        let totalInterest = 0;
        let guard = 0;
        while (balances.some((b) => b.bal > 0.005) && guard < 600) {
          guard++;
          months++;
          let extra = monthlyBudget - totalMin;
          for (const b of balances) { if (b.bal <= 0) continue; const intr = b.bal * b.r; totalInterest += intr; b.bal += intr; }
          for (const b of balances) { if (b.bal <= 0) continue; const pay = Math.min(b.bal, b.min); b.bal -= pay; }
          for (const b of balances) {
            if (extra <= 0) break;
            if (b.bal <= 0) continue;
            const pay = Math.min(b.bal, extra);
            b.bal -= pay;
            extra -= pay;
          }
        }
        if (guard >= 600) simErr = 'Payoff takes over 50 years at this budget — raise the monthly payment.';
        else sim = { order: order.map((d) => d.name), months, totalPaid: filled.reduce((sum, d) => sum + Number(d.balance), 0) + totalInterest, totalInterest };
      }
    }
    return (
      <div className="space-y-4 text-xs">
        <div className="space-y-2">
          {debts.map((d, i) => (
            <div key={i} className="grid gap-2 grid-cols-2 sm:grid-cols-4">
              <input type="text" value={d.name} placeholder="Debt name" onChange={(e) => setDebts(debts.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} className="input-field font-mono" />
              <input type="text" inputMode="decimal" value={d.balance} placeholder="Balance" onChange={(e) => setDebts(debts.map((x, j) => j === i ? { ...x, balance: e.target.value } : x))} className="input-field font-mono" />
              <input type="text" inputMode="decimal" value={d.apr} placeholder="APR %" onChange={(e) => setDebts(debts.map((x, j) => j === i ? { ...x, apr: e.target.value } : x))} className="input-field font-mono" />
              <input type="text" inputMode="decimal" value={d.min} placeholder="Min /mo" onChange={(e) => setDebts(debts.map((x, j) => j === i ? { ...x, min: e.target.value } : x))} className="input-field font-mono" />
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={() => setDebts([...debts, { name: '', balance: '', apr: '', min: '' }])}>+ Add Debt</button>
          <button type="button" className="btn-secondary" onClick={() => setDebts(debts.slice(0, -1))} disabled={debts.length <= 1}>− Remove</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Strategy
            <select value={debtMethod} onChange={(e) => setDebtMethod(e.target.value as 'avalanche' | 'snowball')} className="input-field mt-1">
              <option value="avalanche">Avalanche — highest APR first (cheapest)</option>
              <option value="snowball">Snowball — smallest balance first (fastest win)</option>
            </select>
          </label>
          <NumField label="Extra payment / month (above minimums)" value={debtExtra} onChange={setDebtExtra} />
        </div>
        <div className="rounded-xl border p-5 font-mono text-sm font-semibold space-y-1">
          {filled.length === 0 ? 'Enter at least one debt with a name, balance, APR and minimum payment.' : simErr ? <span className="text-red-600">{simErr}</span> : sim ? (
            <>
              <div>Payoff order ({debtMethod}): <strong>{sim.order.join(' → ')}</strong></div>
              <div>Debt-free in <strong>{sim.months} months ({(sim.months / 12).toFixed(1)} years)</strong> at {monthlyBudget.toFixed(0)}/mo</div>
              <div>Total interest: <strong>{sim.totalInterest.toFixed(2)}</strong> • Total paid: <strong>{sim.totalPaid.toFixed(2)}</strong></div>
            </>
          ) : ''}
        </div>
      </div>
    );
  }

  // GST calculator — Add AND Remove modes (was: add-only).
  if (s === 'gst-calculator') {
    const rate = b / 100;
    const qty = Math.max(1, Math.round(c || 1));
    const gst = gstMode === 'add' ? a * rate : a - a / (1 + rate);
    const net = gstMode === 'add' ? a : a / (1 + rate);
    const total = gstMode === 'add' ? a + gst : a;
    return (
      <div className="space-y-4 text-xs">
        <div className="flex gap-2">
          <button type="button" className={gstMode === 'add' ? 'btn-primary' : 'btn-secondary'} onClick={() => setGstMode('add')}>Add GST (net → gross)</button>
          <button type="button" className={gstMode === 'remove' ? 'btn-primary' : 'btn-secondary'} onClick={() => setGstMode('remove')}>Remove GST (gross → net)</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <NumField label={gstMode === 'add' ? 'Base Amount (₹, excl. GST)' : 'Gross Amount (₹, incl. GST)'} value={a} onChange={setA} />
          <NumField label="GST Rate (%)" value={b} onChange={setB} />
          <NumField label="Quantity" value={c} onChange={setC} />
        </div>
        <div className="rounded-xl border p-5 font-mono text-sm font-semibold space-y-1">
          <div>Net: <strong>₹{net.toFixed(2)}</strong> • GST ({b}%): <strong>₹{gst.toFixed(2)}</strong> (CGST ₹{(gst / 2).toFixed(2)} + SGST ₹{(gst / 2).toFixed(2)}) • Total: <strong>₹{total.toFixed(2)}</strong></div>
          {qty > 1 && <div>For {qty} units: Net ₹{(net * qty).toFixed(2)} • GST ₹{(gst * qty).toFixed(2)} • Total ₹{(total * qty).toFixed(2)}</div>}
        </div>
      </div>
    );
  }

  // Currency converter — currency selectors + live rate, manual fallback
  // (was: manual rate only, no selectors).
  if (s === 'currency-converter') {
    const CURR = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'SGD', 'AED', 'CHF', 'CNY'];
    const manualRate = Number(ccManual);
    const rate = ccLive && ccRate ? ccRate : (Number.isFinite(manualRate) && manualRate > 0 ? manualRate : null);
    const fee = c / 100;
    const net = rate ? a * rate * (1 - fee) : null;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <NumField label="Amount" value={a} onChange={setA} />
          <label>From
            <select value={ccFrom} onChange={(e) => setCcFrom(e.target.value)} className="input-field mt-1">
              {CURR.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </label>
          <label>To
            <select value={ccTo} onChange={(e) => setCcTo(e.target.value)} className="input-field mt-1">
              {CURR.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </label>
          <NumField label="Bank Fee (%)" value={c} onChange={setC} />
        </div>
        <label className="block max-w-xs">Manual rate (1 {ccFrom} → {ccTo}) — used when the live rate is unavailable
          <input type="text" inputMode="decimal" value={ccManual} placeholder={ccRate ? String(ccRate) : 'e.g. 84.5'} onChange={(e) => setCcManual(e.target.value)} className="input-field mt-1 font-mono" />
        </label>
        <div className="rounded-xl border p-5 font-mono text-sm font-semibold space-y-1">
          {rate === null ? <span className="text-red-600">No rate available — enter a manual rate above.</span> : (
            <>
              <div>{a.toLocaleString()} {ccFrom} × {rate} = <strong>{net!.toFixed(2)} {ccTo}</strong>{fee > 0 ? ` (after ${c}% fee)` : ''}</div>
              <div className="text-neutral-500">{ccLive ? `Live rate from exchangerate-api.com (1 ${ccFrom} = ${ccRate} ${ccTo})` : `Manual rate (live rate unavailable right now)`}</div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Military time — both directions (was: 24h→12h only).
  if (s === 'military-time-converter') {
    const h24 = ((Math.floor(a) % 24) + 24) % 24;
    const mm = String(Math.min(59, Math.max(0, Math.floor(b)))).padStart(2, '0');
    const h12out = `${h24 % 12 || 12}:${mm} ${h24 >= 12 ? 'PM' : 'AM'}`;
    const h24out = ((milHour12 % 12) + (milAmPm === 'PM' ? 12 : 0));
    return (
      <div className="space-y-4 text-xs">
        <div className="flex gap-2">
          <button type="button" className={milMode === 'to12' ? 'btn-primary' : 'btn-secondary'} onClick={() => setMilMode('to12')}>24-hour → 12-hour</button>
          <button type="button" className={milMode === 'to24' ? 'btn-primary' : 'btn-secondary'} onClick={() => setMilMode('to24')}>12-hour → 24-hour</button>
        </div>
        {milMode === 'to12' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <NumField label="24-Hour (0–23)" value={a} onChange={setA} />
            <NumField label="Minutes (0–59)" value={b} onChange={setB} />
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            <NumField label="Hour (1–12)" value={milHour12} onChange={setMilHour12} />
            <NumField label="Minutes (0–59)" value={milMin} onChange={setMilMin} />
            <label>AM / PM
              <select value={milAmPm} onChange={(e) => setMilAmPm(e.target.value as 'AM' | 'PM')} className="input-field mt-1">
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </select>
            </label>
          </div>
        )}
        <div className="rounded-xl border p-5 font-mono text-sm font-semibold">
          {milMode === 'to12' ? `${String(h24).padStart(2, '0')}:${mm} (24h) = ${h12out} (12h)` : `${milHour12 % 12 || 12}:${String(Math.min(59, Math.max(0, Math.floor(milMin)))).padStart(2, '0')} ${milAmPm} (12h) = ${String(h24out).padStart(2, '0')}:${String(Math.min(59, Math.max(0, Math.floor(milMin)))).padStart(2, '0')} (24h)`}
        </div>
      </div>
    );
  }

  // Net Promoter Score — from promoter/passive/detractor counts or raw 0–10
  // scores. (Was: the Indian National Pension System under this name; that
  // moved to nps-pension-calculator.)
  if (s === 'nps-calculator') {
    const scores = npsMode === 'scores'
      ? npsScores.split(/[\s,;]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 0 && n <= 10)
      : [];
    const prom = npsMode === 'counts' ? Math.max(0, Math.round(npsProm)) : scores.filter((n) => n >= 9).length;
    const pass = npsMode === 'counts' ? Math.max(0, Math.round(npsPass)) : scores.filter((n) => n >= 7 && n <= 8).length;
    const detr = npsMode === 'counts' ? Math.max(0, Math.round(npsDetr)) : scores.filter((n) => n <= 6).length;
    const total = prom + pass + detr;
    const pctP = total ? (prom / total) * 100 : 0;
    const pctA = total ? (pass / total) * 100 : 0;
    const pctD = total ? (detr / total) * 100 : 0;
    const nps = pctP - pctD;
    // Margin of error: scores are +1 (promoter), 0 (passive), −1 (detractor);
    // NPS = mean × 100, so SE = 100 × sd / √n and 95% MOE = 1.96 × SE.
    const mean = total ? (prom - detr) / total : 0;
    const variance = total ? (prom + detr) / total - mean * mean : 0;
    const moe = total ? 1.96 * 100 * Math.sqrt(Math.max(0, variance) / total) : 0;
    const verdict = !total ? 'Enter responses to see your score' : nps < 0 ? 'Needs improvement' : nps < 30 ? 'Good' : nps < 50 ? 'Great' : nps < 70 ? 'Excellent' : 'World class';
    return (
      <div className="space-y-4 text-xs">
        <div className="flex gap-2">
          <button type="button" className={npsMode === 'counts' ? 'btn-primary' : 'btn-secondary'} onClick={() => setNpsMode('counts')}>Counts</button>
          <button type="button" className={npsMode === 'scores' ? 'btn-primary' : 'btn-secondary'} onClick={() => setNpsMode('scores')}>Raw 0–10 scores</button>
        </div>
        {npsMode === 'counts' ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <NumField label="Promoters (9–10)" value={npsProm} onChange={setNpsProm} />
            <NumField label="Passives (7–8)" value={npsPass} onChange={setNpsPass} />
            <NumField label="Detractors (0–6)" value={npsDetr} onChange={setNpsDetr} />
          </div>
        ) : (
          <label>Paste scores (0–10, one per line or comma-separated)
            <textarea value={npsScores} onChange={(e) => setNpsScores(e.target.value)} rows={5} className="input-field mt-1 font-mono" placeholder={'10\n9\n8\n7\n5\n10'} />
          </label>
        )}
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono space-y-2">
          <div className="text-2xl font-bold">NPS: {total ? nps.toFixed(1) : '—'}</div>
          <div>{verdict}{total ? ` · ${total} responses · ±${moe.toFixed(1)} margin of error (95%)` : ''}</div>
          {total > 0 && (
            <>
              <div className="flex h-4 overflow-hidden rounded-full">
                <div className="bg-emerald-500" style={{ width: `${pctP}%` }} title={`Promoters ${pctP.toFixed(1)}%`} />
                <div className="bg-amber-400" style={{ width: `${pctA}%` }} title={`Passives ${pctA.toFixed(1)}%`} />
                <div className="bg-red-500" style={{ width: `${pctD}%` }} title={`Detractors ${pctD.toFixed(1)}%`} />
              </div>
              <div>Promoters {prom} ({pctP.toFixed(1)}%) · Passives {pass} ({pctA.toFixed(1)}%) · Detractors {detr} ({pctD.toFixed(1)}%)</div>
            </>
          )}
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="font-semibold">Benchmark scale</div>
          <div className="mt-1 text-neutral-500">Below 0 — needs improvement · 0–30 — good · 30–50 — great · 50–70 — excellent · 70+ — world class. NPS = % promoters − % detractors, from −100 to +100.</div>
        </div>
      </div>
    );
  }

  if (s === 'x-payout-calculator') {
    const r = XP_RATES[xpGroup];
    const usd = (v: number) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const k = Math.max(0, xpViews) / 1000;
    const estLow = k * r.p25;
    const estMid = k * r.median;
    const estHigh = k * r.p75;
    const belowMin = xpViews > 0 && estMid < 30;
    // Eligibility: Premium Basic does NOT qualify; no subscription does not.
    const planOk = xpPlan === 'premium' || xpPlan === 'plus' || xpPlan === 'business' || xpPlan === 'subscription';
    const planKnown = xpPlan !== '';
    const follOk = xpFollowers >= 500;
    const viewsOk = xpViews90 >= 500000;
    const joinMissing: string[] = [];
    if (planKnown && !planOk) joinMissing.push(xpPlan === 'basic' ? 'an eligible plan (Premium Basic does not qualify)' : 'an eligible plan');
    if (!planKnown) joinMissing.push('a plan');
    if (!follOk) joinMissing.push('500 verified followers');
    if (!viewsOk) joinMissing.push('500,000 verified impressions in the last 90 days');
    const joinDone = planOk && follOk && viewsOk;
    const ownRate = xpPaid > 0 && xpPaidViews > 0 ? (xpPaid / xpPaidViews) * 1000 : 0;
    const ownVs = ownRate > 0 ? (ownRate > r.median ? 'above' : ownRate < r.median ? 'below' : 'equal to') : '';
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <NumField label="Verified impressions (this pay period)" value={xpViews} onChange={setXpViews} />
          <div>
            <label className="block font-medium">Topic group
              <select value={xpGroup} onChange={(e) => setXpGroup(e.target.value as typeof xpGroup)} className="input-field mt-1">
                {(Object.keys(XP_RATES) as (keyof typeof XP_RATES)[]).map((g) => (
                  <option key={g} value={g}>{XP_RATES[g].label} — {XP_RATES[g].n} reports</option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono space-y-2">
          <div className="text-2xl font-bold">{xpViews > 0 ? `${usd(estLow)} – ${usd(estHigh)}` : '—'}</div>
          <div>{xpViews > 0 ? `Middle estimate ${usd(estMid)} for ${Math.max(0, xpViews).toLocaleString('en-US')} verified impressions` : 'Enter your verified impressions to see the estimate'}</div>
          <div>Rate: {usd(r.median)} per 1,000 verified impressions (middle of {r.n} reports) · middle half {usd(r.p25)}–{usd(r.p75)} · lowest {usd(r.min)} · highest {usd(r.max)}</div>
          {xpViews > 0 && (
            <div>At this rate, a year of payouts (about 26 pay periods) would be roughly {usd(estMid * 26)} at the middle estimate — a projection, not a promise.</div>
          )}
          {belowMin && (
            <div className="text-amber-600 dark:text-amber-400">Below X's $30 minimum — an amount under $30 is not sent.</div>
          )}
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 space-y-3">
          <div className="font-semibold text-sm">Can you join yet?</div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-medium">Your plan
                <select value={xpPlan} onChange={(e) => setXpPlan(e.target.value)} className="input-field mt-1">
                  <option value="">Choose your plan</option>
                  <option value="none">No subscription</option>
                  <option value="basic">Premium Basic</option>
                  <option value="premium">Premium</option>
                  <option value="plus">Premium+</option>
                  <option value="business">Premium Business</option>
                  <option value="subscription">The X Subscription (Plus / Premium / Super / Ultra)</option>
                </select>
              </label>
            </div>
            <NumField label="Verified followers" value={xpFollowers} onChange={setXpFollowers} />
            <NumField label="Verified impressions, last 90 days" value={xpViews90} onChange={setXpViews90} />
          </div>
          <div>
            {joinDone ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">You meet the three requirements — apply in Creator Studio. X reviews the application.</span>
            ) : (
              <span>Still missing: {joinMissing.join(' · ')}. X needs an eligible plan, 500 verified followers and 500,000 verified Home-timeline impressions in the last 90 days (replies do not count).</span>
            )}
          </div>
          {planKnown && xpPlan === 'basic' && (
            <div className="text-amber-600 dark:text-amber-400">Premium Basic is not on X's list of qualifying plans — Premium, Premium+ or Premium Business (or The X Subscription) is needed.</div>
          )}
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 space-y-3">
          <div className="font-semibold text-sm">Check your own rate</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <NumField label="What X paid you ($)" value={xpPaid} onChange={setXpPaid} />
            <NumField label="Verified impressions for that payout" value={xpPaidViews} onChange={setXpPaidViews} />
          </div>
          {ownRate > 0 && (
            <div>Your rate: <span className="font-mono font-semibold">{usd(ownRate)} per 1,000 verified impressions</span> — {ownVs} the middle rate ({usd(r.median)}) for {r.short.toLowerCase()}.</div>
          )}
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="font-semibold">How X works it out</div>
          <div className="mt-1 text-neutral-500">X pays on qualified impressions: unique views from Premium subscribers on the Home timeline, where at least 50% of the post is visible. Repeat views, paid or promoted views and fraudulent ones are excluded — and X's analytics show verified impressions, a wider count, which is why the rate differs between accounts. X pays every two weeks from $30. These rates come from 39 payouts creators posted between Sep 25 and Dec 4, 2026; X publishes no rate, so treat every figure as an estimate, not a promise. Two creators with the same impressions can be paid very differently.</div>
        </div>
      </div>
    );
  }

  const LABELS: Record<string, [string, string, string]> = {
    'grade-calculator': ['Assignment 1 Score (%)', 'Assignment 2 Score (%)', 'Assignment 3 Score (%)'],
    'gpa-calculator': ['Course 1 GPA (0–4)', 'Course 2 GPA (0–4)', 'Course 3 GPA (0–4)'],
    'test-grade-calculator': ['Correct Answers', 'Total Questions', 'Bonus Points'],
    'cgpa-calculator': ['Semester 1 SGPA', 'Semester 2 SGPA', 'Semester 3 SGPA'],
    'macro-calculator': ['Daily Calories (kcal)', 'Protein (%)', 'Carbs (%)'],
    'bac-calculator': ['Standard Drinks', 'Body Weight (kg)', 'Hours Elapsed'],
    'water-intake-calculator': ['Body Weight (kg)', 'Exercise (min/day)', 'Warm Climate Bonus (0/1)'],
    'one-rep-max-calculator': ['Weight Lifted (kg/lb)', 'Reps Completed', 'Sets'],
    'body-fat-calculator': ['Waist (cm)', 'Neck (cm)', 'Height (cm)'],
    'pregnancy-calculator': ['Current Gestation (Weeks)', 'Cycle Length (Days)', 'Optional Offset'],
    'ovulation-calculator': ['Average Cycle Length (Days)', 'Luteal Phase (Days)', 'Last Period Day of Month'],
    'ohms-law-calculator': ['Voltage (V)', 'Current (A)', 'Resistance (Ω, optional)'],
    'square-footage-calculator': ['Length (ft)', 'Width (ft)', 'Cost per sq.ft ($)'],
    'debt-payoff-calculator': ['Total Debt Balance', 'Annual APR (%)', 'Monthly Payment'],
    'retirement-calculator': ['Current Savings', 'Monthly Contribution', 'Years to Retirement'],
    'rent-vs-buy-calculator': ['Home Price', 'Monthly Rent', 'Mortgage Rate (%)'],
    'income-tax-calculator': ['Annual Taxable Income (₹)', 'Standard Deduction (₹)', 'Other Deductions (₹)'],
    'gst-calculator': ['Base Amount (₹)', 'GST Rate (%)', 'Quantity'],
    'hra-calculator': ['Annual Basic Salary (₹)', 'Annual HRA Received (₹)', 'Annual Rent Paid (₹)'],
    'gratuity-calculator': ['Last Drawn Monthly Basic+DA (₹)', 'Years of Service', 'Bonus'],
    'fd-calculator': ['FD Principal (₹)', 'Annual Interest Rate (%)', 'Tenure (Years)'],
    'ppf-calculator': ['Annual PPF Deposit (₹)', 'Interest Rate (%)', 'Years (min 15)'],
    'nps-pension-calculator': ['Monthly NPS Contribution (₹)', 'Expected Return (%)', 'Investment Years'],
    'amortization-schedule': ['Loan Amount', 'Annual Interest Rate (%)', 'Loan Term (Years)'],
    'currency-converter': ['Amount', 'Exchange Rate (1 Base → Target)', 'Bank Fee (%)'],
    'military-time-converter': ['24-Hour (0–23)', 'Minutes (0–59)', 'Offset'],
    'etsy-fee-calculator': ['Item Sale Price ($)', 'Shipping Charged ($)', 'Item Cost ($)'],
    'paypal-fee-calculator': ['Transaction Amount ($)', 'Fee Rate (%)', 'Fixed Fee ($)'],
    'amazon-fba-calculator': ['Selling Price ($)', 'Product Cost ($)', 'FBA Fulfillment Fee ($)'],
    'timezone-meeting-planner': ['Your Local Hour (0–23)', 'Your UTC Offset (e.g. -5)', 'Guest UTC Offset (e.g. 5.5)'],
  };
  const [lblA, lblB, lblC] = LABELS[s] || ['Primary Input', 'Secondary Input', 'Third Input'];

  const compute = (): string => {
    if (s === 'grade-calculator') {
      const avg = (a + b + c) / 3;
      const letter = avg >= 93 ? 'A' : avg >= 90 ? 'A-' : avg >= 87 ? 'B+' : avg >= 83 ? 'B' : avg >= 80 ? 'B-' : avg >= 77 ? 'C+' : avg >= 73 ? 'C' : avg >= 60 ? 'D' : 'F';
      return `Average Grade: ${avg.toFixed(2)}% (Letter Grade: ${letter})`;
    }
    if (s === 'gpa-calculator') {
      const gpa = (a + b + c) / 3;
      return `Term GPA: ${gpa.toFixed(2)} / 4.00 (${gpa >= 3.5 ? "Dean's List Standing" : gpa >= 2.0 ? 'Good Standing' : 'Academic Review'})`;
    }
    if (s === 'test-grade-calculator') {
      const pct = b > 0 ? ((a + c) / b) * 100 : 0;
      const letter = pct >= 90 ? 'A' : pct >= 80 ? 'B' : pct >= 70 ? 'C' : pct >= 60 ? 'D' : 'F';
      return `Score: ${a + c} / ${b} = ${pct.toFixed(2)}% (Grade: ${letter})`;
    }
    if (s === 'cgpa-calculator') {
      const cgpa = (a + b + c) / 3;
      return `CGPA: ${cgpa.toFixed(2)} / 10 • Approx. Percentage (×9.5): ${(cgpa * 9.5).toFixed(2)}%`;
    }
    if (s === 'macro-calculator') {
      const pG = Math.round((a * (b / 100)) / 4);
      const cG = Math.round((a * (c / 100)) / 4);
      const fatPct = Math.max(0, 100 - b - c);
      const fG = Math.round((a * (fatPct / 100)) / 9);
      return `Daily Macros (${a} kcal): Protein ${pG}g (${b}%) • Carbs ${cG}g (${c}%) • Fat ${fG}g (${fatPct}%)`;
    }
    if (s === 'bac-calculator') {
      const bac = Math.max(0, ((a * 14) / (Math.max(30, b) * 1000 * 0.68)) * 100 - 0.015 * c);
      return `Est. BAC: ${bac.toFixed(3)}% (${bac >= 0.08 ? 'Over 0.08% US legal driving limit' : 'Under 0.08% reference'})`;
    }
    if (s === 'water-intake-calculator') {
      const liters = a * 0.033 + (b / 30) * 0.35 + (c > 0 ? 0.5 : 0);
      return `Recommended Daily Water: ${liters.toFixed(2)} Liters (~${Math.round(liters * 4.22)} cups)`;
    }
    if (s === 'one-rep-max-calculator') {
      const orm = a * (1 + b / 30);
      return `Est. 1RM (Epley): ${orm.toFixed(1)} • 85% (5 reps): ${(orm * 0.85).toFixed(1)} • 75% (10 reps): ${(orm * 0.75).toFixed(1)}`;
    }
    if (s === 'body-fat-calculator') {
      const bf = 495 / (1.0324 - 0.19077 * Math.log10(Math.max(10, a - b)) + 0.15456 * Math.log10(Math.max(100, c))) - 450;
      return `Est. Body Fat (US Navy): ${Math.max(3, Math.min(55, bf)).toFixed(1)}%`;
    }
    if (s === 'pregnancy-calculator') {
      const rem = Math.max(0, 40 - a);
      const tri = a <= 12 ? '1st Trimester' : a <= 27 ? '2nd Trimester' : '3rd Trimester';
      return `Week ${a} of 40 (${tri}) • ~${rem} weeks (${rem * 7} days) until estimated due date`;
    }
    if (s === 'ovulation-calculator') {
      const ovDay = Math.max(1, a - (b || 14));
      return `Estimated Ovulation: Cycle Day ${ovDay} • Fertile Window: Days ${Math.max(1, ovDay - 5)}–${ovDay + 1}`;
    }
    if (s === 'ohms-law-calculator') {
      const R = b > 0 ? a / b : c;
      const P = a * b;
      return `Resistance R = ${R.toFixed(2)} Ω • Power P = ${P.toFixed(2)} W (at ${a}V, ${b}A)`;
    }
    if (s === 'square-footage-calculator') {
      const sqft = a * b;
      return `Area: ${sqft.toFixed(2)} sq.ft (${(sqft * 0.092903).toFixed(2)} sq.m)${c > 0 ? ` • Est. Cost: $${(sqft * c).toFixed(2)}` : ''}`;
    }
    if (s === 'debt-payoff-calculator') {
      const r = b / 1200;
      if (c <= a * r) return 'Monthly payment is too low to cover monthly interest!';
      const months = Math.ceil(-Math.log(1 - (r * a) / c) / Math.log(1 + r));
      return `Debt-Free in ${months} months (${(months / 12).toFixed(1)} years) • Total Paid: ${(months * c).toFixed(2)}`;
    }
    if (s === 'retirement-calculator') {
      const r = 0.07 / 12, n = c * 12;
      const fv = a * Math.pow(1 + r, n) + b * ((Math.pow(1 + r, n) - 1) / r);
      return `Projected Corpus (@ 7% real return over ${c} yrs): ${Math.round(fv).toLocaleString()} • 4% Safe Withdrawal: ${Math.round((fv * 0.04) / 12).toLocaleString()}/mo`;
    }
    if (s === 'rent-vs-buy-calculator') {
      const r = c / 1200, n = 360, loan = a * 0.8;
      const mort = r > 0 ? (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : loan / n;
      return `Est. Monthly Mortgage (20% down): ${mort.toFixed(0)} vs Rent: ${b.toFixed(0)} • Price-to-Rent Ratio: ${(a / Math.max(1, b * 12)).toFixed(1)}x`;
    }
    if (s === 'income-tax-calculator') {
      const inc = Math.max(0, a - b - c);
      const slabs: [number, number][] = [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [1e12, 0.30]];
      let tax = 0, prev = 0;
      for (const [lim, r] of slabs) { if (inc <= prev) break; tax += (Math.min(inc, lim) - prev) * r; prev = lim; }
      if (inc <= 1200000) tax = 0;
      return `FY26 New Regime Tax: ₹${Math.round(tax).toLocaleString('en-IN')} + 4% Cess ₹${Math.round(tax * 0.04).toLocaleString('en-IN')} = ₹${Math.round(tax * 1.04).toLocaleString('en-IN')}`;
    }
    if (s === 'gst-calculator') {
      const gst = (a * b) / 100;
      return `GST (${b}%): ₹${gst.toFixed(2)} (CGST ₹${(gst / 2).toFixed(2)} + SGST ₹${(gst / 2).toFixed(2)}) • Total: ₹${(a + gst).toFixed(2)}`;
    }
    if (s === 'hra-calculator') {
      const exempt = Math.max(0, Math.min(b, c - a * 0.1, a * 0.5));
      return `Estimated HRA Exemption (Metro 50%): ₹${Math.round(exempt).toLocaleString('en-IN')}/yr`;
    }
    if (s === 'gratuity-calculator') {
      const grat = (15 * a * b) / 26;
      return `Estimated Gratuity (${b} yrs): ₹${Math.round(grat).toLocaleString('en-IN')}`;
    }
    if (s === 'fd-calculator') {
      const mat = a * Math.pow(1 + b / 400, c * 4);
      return `FD Maturity (Quarterly Compounded): ₹${Math.round(mat).toLocaleString('en-IN')} • Interest: ₹${Math.round(mat - a).toLocaleString('en-IN')}`;
    }
    if (s === 'ppf-calculator') {
      const r = b / 100;
      const mat = a * ((Math.pow(1 + r, c) - 1) / r) * (1 + r);
      return `PPF Maturity (${c} yrs @ ${b}%): ₹${Math.round(mat).toLocaleString('en-IN')} • Invested: ₹${Math.round(a * c).toLocaleString('en-IN')}`;
    }
    if (s === 'nps-pension-calculator') {
      const r = b / 1200, n = c * 12;
      const mat = a * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
      return `NPS Pension Corpus: ₹${Math.round(mat).toLocaleString('en-IN')} • 60% Lump Sum: ₹${Math.round(mat * 0.6).toLocaleString('en-IN')} • 40% Annuity: ₹${Math.round(mat * 0.4).toLocaleString('en-IN')}`;
    }
    if (s === 'currency-converter') {
      const net = a * b * (1 - c / 100);
      return `${a.toLocaleString()} × ${b} = ${net.toFixed(2)}${c > 0 ? ` (after ${c}% fee)` : ''}`;
    }
    if (s === 'military-time-converter') {
      const h = ((Math.floor(a) % 24) + 24) % 24;
      const m = String(Math.min(59, Math.max(0, Math.floor(b)))).padStart(2, '0');
      return `${String(h).padStart(2, '0')}:${m} Military = ${h % 12 || 12}:${m} ${h >= 12 ? 'PM' : 'AM'}`;
    }
    if (s === 'etsy-fee-calculator') {
      const gross = a + b;
      const fees = 0.20 + gross * 0.065 + gross * 0.03 + 0.25;
      return `Etsy Fees: $${fees.toFixed(2)} • Net Profit: $${(gross - fees - c).toFixed(2)} (Margin: ${gross ? (((gross - fees - c) / gross) * 100).toFixed(1) : 0}%)`;
    }
    if (s === 'paypal-fee-calculator') {
      const fee = a * (b / 100) + c;
      return `PayPal Fee: $${fee.toFixed(2)} • You Receive: $${(a - fee).toFixed(2)} • To Receive $${a}: Request $${((a + c) / (1 - b / 100)).toFixed(2)}`;
    }
    if (s === 'amazon-fba-calculator') {
      const ref = a * 0.15;
      const net = a - ref - b - c;
      return `Referral Fee (15%): $${ref.toFixed(2)} • Net Profit: $${net.toFixed(2)} • Margin: ${a ? ((net / a) * 100).toFixed(1) : 0}%`;
    }
    if (s === 'timezone-meeting-planner') {
      const guestH = ((a - b + c) % 24 + 24) % 24;
      return `Your Time ${String(Math.floor(a)).padStart(2, '0')}:00 (UTC${b >= 0 ? '+' : ''}${b}) = Guest Time ${String(Math.floor(guestH)).padStart(2, '0')}:${guestH % 1 ? '30' : '00'} (UTC${c >= 0 ? '+' : ''}${c})`;
    }
    if (s === 'amortization-schedule') {
      const r = b / 1200, n = Math.max(1, c * 12);
      const pmt = r > 0 ? (a * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : a / n;
      return `Monthly Payment: ${pmt.toFixed(2)} × ${n} months • Total Interest: ${(pmt * n - a).toFixed(2)}`;
    }
    return `Result: ${(a + b + c).toFixed(2)}`;
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="grid gap-3 sm:grid-cols-3">
        <NumField label={lblA} value={a} onChange={setA} />
        <NumField label={lblB} value={b} onChange={setB} />
        <NumField label={lblC} value={c} onChange={setC} />
      </div>
      <div className="rounded-xl border-2 border-[#1a1917]/20 dark:border-[#e8e2d5]/20 bg-neutral-50 dark:bg-[#191816] p-5 font-mono text-sm font-bold">
        {compute()}
      </div>
      {s === 'amortization-schedule' && (() => {
        const r = b / 1200, n = Math.max(1, c * 12);
        const pmt = r > 0 ? (a * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : a / n;
        const rows: Array<[number, number, number, number, number]> = [];
        let bal = a;
        for (let i = 1; i <= Math.min(360, n); i++) {
          const intr = bal * r, prin = pmt - intr; bal = Math.max(0, bal - prin);
          rows.push([i, pmt, prin, intr, bal]);
        }
        const shown = rows.length <= 24 ? rows : [...rows.slice(0, 12), ...rows.slice(-12)];
        return (
          <div className="rounded-xl border p-4">
            <div className="font-bold mb-2">Payment Schedule {rows.length > 24 ? `(first 12 + last 12 of ${rows.length} months — full schedule in the CSV)` : `(${rows.length} months)`}</div>
            <div className="max-h-96 overflow-auto font-mono">
              <table className="w-full text-left">
                <thead><tr><th className="pr-2">Month</th><th className="pr-2">Payment</th><th className="pr-2">Principal</th><th className="pr-2">Interest</th><th>Balance</th></tr></thead>
                <tbody>
                  {shown.map(([m, pay, prin, intr, balance], i) => (
                    <tr key={i} className={m === rows[rows.length - 1][0] && rows.length > 24 && i === shown.length - 1 ? 'border-t' : ''}>
                      <td className="pr-2">{m}</td><td className="pr-2">{pay.toFixed(2)}</td><td className="pr-2">{prin.toFixed(2)}</td><td className="pr-2">{intr.toFixed(2)}</td><td>{balance.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}
      {s === 'amortization-schedule' && (
        <button type="button" className="btn-secondary" onClick={() => {
          const rows = ['Month,Payment,Principal,Interest,Balance'];
          let bal = a, r = b / 1200, n = Math.max(1, c * 12);
          const pmt = r > 0 ? (a * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : a / n;
          for (let i = 1; i <= Math.min(360, n); i++) {
            const intr = bal * r, prin = pmt - intr; bal = Math.max(0, bal - prin);
            rows.push(`${i},${pmt.toFixed(2)},${prin.toFixed(2)},${intr.toFixed(2)},${bal.toFixed(2)}`);
          }
          downloadBlob(new Blob([rows.join('\n')], { type: 'text/csv' }), 'amortization_schedule.csv');
        }}>Export Amortization CSV</button>
      )}
    </div>
  );
}

type AcademicPercent = { numerator: bigint; scale: bigint };

// Keep raw inputs in these two calculators. Percent arithmetic remains exact
// through comparisons and rounding, even at 0/100 or a decimal threshold.
function academicPercent(raw: string): AcademicPercent | null {
  const text = raw.trim();
  if (text.length > 32) return null;
  const m = /^([+-]?)(?:(\d+)(?:\.(\d+))?|\.(\d+))$/.exec(text);
  if (!m) return null;
  const fraction = m[3] ?? m[4] ?? '';
  const scale = 10n ** BigInt(fraction.length);
  const numerator = (BigInt(m[2] ?? '0') * scale + BigInt(fraction || '0')) * (m[1] === '-' ? -1n : 1n);
  return numerator >= 0n && numerator <= 100n * scale ? { numerator, scale } : null;
}

function academicCount(raw: string): bigint | null {
  const text = raw.trim();
  if (text.length > 32 || !/^\+?\d+$/.test(text)) return null;
  const n = BigInt(text);
  return n <= BigInt(Number.MAX_SAFE_INTEGER) ? n : null;
}

function AcademicCalculator({ attendance }: { attendance: boolean }) {
  const labels = attendance
    ? ['Classes Attended', 'Total Classes Held', 'Required Attendance (%)']
    : ['Current Grade (%)', 'Desired Final Grade (%)', 'Final Exam Weight (%)'];
  const [raw, setRaw] = useState(attendance ? ['32', '40', '75'] : ['84', '90', '30']);
  const errors = raw.map((v, i) => !v.trim()
    ? 'Enter ' + labels[i].replace(/ \(%\)$/, '').toLowerCase() + '.'
    : attendance && i < 2
      ? academicCount(v) === null ? 'Enter a non-negative whole class count up to 9,007,199,254,740,991.' : ''
      : academicPercent(v) === null ? 'Enter a decimal percentage from 0 to 100 (up to 32 characters).' : '');
  const lastLabel = raw[2].trim().replace(/^\+/, '').replace(/^\./, '0.');
  let result = '';
  let roundingNote = false;

  if (!errors.some(Boolean)) {
    if (attendance) {
      const attended = academicCount(raw[0])!;
      const held = academicCount(raw[1])!;
      const target = academicPercent(raw[2])!;
      const numerator = target.numerator;
      const denominator = 100n * target.scale;
      if (attended > held) {
        errors[0] = 'Classes attended cannot exceed classes held.';
      } else if (held === 0n) {
        result = 'No attendance history yet. A percentage is unavailable until at least one class has been held.';
      } else {
        const pctHundredths = (2n * attended * 10_000n + held) / (2n * held);
        const pct = `${pctHundredths / 100n}.${String(pctHundredths % 100n).padStart(2, '0')}`;
        const delta = attended * denominator - held * numerator;
        let advice: string;
        if (numerator === 0n) {
          advice = 'A 0% target has no attendance minimum.';
        } else if (numerator === denominator && delta < 0n) {
          advice = 'You cannot reach 100% attendance after missing a class, regardless of how many future classes you attend.';
        } else if (delta >= 0n) {
          advice = `You can safely miss ${delta / numerator} more class(es).`;
        } else {
          const improvement = denominator - numerator;
          const needed = (-delta + improvement - 1n) / improvement;
          advice = `Attend next ${needed} consecutive class(es) to reach ${lastLabel}%.`;
        }
        result = `Current Attendance: ${pct}% (${attended}/${held}) • ${advice}`;
        roundingNote = attendance && numerator > 0n && numerator < denominator;
      }
    } else {
      const current = academicPercent(raw[0])!;
      const target = academicPercent(raw[1])!;
      const weight = academicPercent(raw[2])!;
      const fullWeight = 100n * weight.scale;
      const combinedScales = current.scale * target.scale;
      const remaining = target.numerator * current.scale * fullWeight
        - current.numerator * (fullWeight - weight.numerator) * target.scale;
      const examFactor = weight.numerator * combinedScales;
      if (weight.numerator === 0n) {
        result = remaining <= 0n
          ? 'Target already met. A 0% exam weight leaves your current grade unchanged.'
          : 'Target cannot be reached through this exam. A 0% exam weight leaves your current grade unchanged.';
      } else if (remaining <= 0n) {
        result = 'Target already met even with a score of 0% on the final exam.';
      } else if (remaining > 100n * examFactor) {
        result = 'Target cannot be reached even with a score of 100% on the final exam.';
      } else {
        // Round up to a tenth: a displayed minimum must actually meet the target.
        const tenths = (remaining * 10n + examFactor - 1n) / examFactor;
        result = `Score Needed on Final Exam (${lastLabel}% weight): at least ${tenths / 10n}.${tenths % 10n}%`;
      }
    }
  }

  return (
    <div className="space-y-4 text-xs">
      <div className="grid gap-3 sm:grid-cols-3">
        {labels.map((label, i) => {
          const errorId = `academic-${attendance ? 'attendance' : 'final'}-${i}-error`;
          return (
            <div key={label} className="min-w-0">
              <label>
                {label}
                <input
                  type="text"
                  inputMode={attendance && i < 2 ? 'numeric' : 'decimal'}
                  className="input-field mt-1 font-mono"
                  aria-invalid={errors[i] ? true : undefined}
                  aria-describedby={errors[i] ? errorId : undefined}
                  value={raw[i]}
                  onChange={(e) => {
                    const next = e.currentTarget.value;
                    setRaw((prev) => prev.map((v, j) => j === i ? next : v));
                  }}
                />
              </label>
              {errors[i] && <p id={errorId} className="mt-1 text-red-700 dark:text-red-300">{errors[i]}</p>}
            </div>
          );
        })}
      </div>
      <div role="status" aria-atomic="true" className="rounded-xl border-2 border-[#1a1917]/20 dark:border-[#e8e2d5]/20 bg-neutral-50 dark:bg-[#191816] p-5 font-mono text-sm font-bold break-words">
        {result || 'Enter valid values above to calculate a result.'}
      </div>
      {roundingNote && <p>Advice is based on the exact attendance rate before rounding.</p>}
    </div>
  );
}
