import React, { useEffect, useRef, useState } from 'react';
import { ToolDef } from '../data/tools';
import { downloadBlob } from '../lib/sanitize';

export default function HandoffCalcDeviceTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;

  // Device test states (§6)
  const [camActive, setCamActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micActive, setMicActive] = useState(false);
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
    'final-grade-calculator': [84, 90, 30],
    'cgpa-calculator': [8.4, 8.8, 9.1],
    'attendance-calculator': [32, 40, 75],
    'macro-calculator': [2200, 30, 40],
    'bac-calculator': [3, 75, 2],
    'water-intake-calculator': [70, 30, 0],
    'one-rep-max-calculator': [80, 8, 0],
    'body-fat-calculator': [82, 38, 175],
    'pregnancy-calculator': [12, 0, 0],
    'ovulation-calculator': [28, 14, 0],
    'ohms-law-calculator': [12, 2, 0],
    'square-footage-calculator': [15, 20, 1],
    'probability-calculator': [1, 6, 2],
    'debt-payoff-calculator': [15000, 18, 500],
    'retirement-calculator': [50000, 1000, 25],
    'rent-vs-buy-calculator': [400000, 2200, 6.5],
    'income-tax-calculator': [1400000, 0, 0],
    'gst-calculator': [10000, 18, 0],
    'hra-calculator': [600000, 240000, 200000],
    'gratuity-calculator': [60000, 7, 0],
    'fd-calculator': [100000, 7.2, 5],
    'ppf-calculator': [150000, 7.1, 15],
    'nps-calculator': [10000, 10, 25],
    'hours-calculator': [9, 17.5, 0.5],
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
  if (s === 'webcam-test') {
    return (
      <div className="space-y-4 text-xs">
        <button type="button" className="btn-primary" onClick={async () => {
          try {
            const st = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoRef.current) { videoRef.current.srcObject = st; await videoRef.current.play(); }
            setCamActive(true);
          } catch {}
        }}>{camActive ? 'Webcam Active' : 'Start Webcam Test'}</button>
        <video ref={videoRef} className="w-full max-w-xl rounded-xl border bg-black" playsInline muted />
      </div>
    );
  }
  if (s === 'mic-test') {
    return (
      <div className="space-y-4 text-xs">
        <button type="button" className="btn-primary" onClick={async () => {
          try {
            const st = await navigator.mediaDevices.getUserMedia({ audio: true });
            const ctx = new AudioContext();
            const src = ctx.createMediaStreamSource(st);
            const an = ctx.createAnalyser(); an.fftSize = 256; src.connect(an);
            const data = new Uint8Array(an.frequencyBinCount);
            setMicActive(true);
            const loop = () => { an.getByteFrequencyData(data); setMicLevel(Math.round(data.reduce((x, y) => x + y, 0) / data.length)); requestAnimationFrame(loop); };
            loop();
          } catch {}
        }}>{micActive ? 'Microphone Listening...' : 'Start Microphone Meter'}</button>
        <div className="h-6 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${Math.min(100, micLevel * 1.4)}%` }} />
        </div>
        <div className="font-mono">Live Input Level: {micLevel} dB</div>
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
    const diff = Math.ceil((new Date(targetDate + 'T00:00:00').getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000);
    return (
      <div className="space-y-4 text-xs">
        <label className="block max-w-xs">Target Date <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="input-field mt-1" /></label>
        <div className="rounded-xl border p-5 font-mono text-base font-bold">
          {diff >= 0 ? `${diff} days remaining (${(diff / 7).toFixed(1)} weeks)` : `${Math.abs(diff)} days ago`}
        </div>
      </div>
    );
  }

  const LABELS: Record<string, [string, string, string]> = {
    'grade-calculator': ['Assignment 1 Score (%)', 'Assignment 2 Score (%)', 'Assignment 3 Score (%)'],
    'gpa-calculator': ['Course 1 GPA (0–4)', 'Course 2 GPA (0–4)', 'Course 3 GPA (0–4)'],
    'test-grade-calculator': ['Correct Answers', 'Total Questions', 'Bonus Points'],
    'final-grade-calculator': ['Current Grade (%)', 'Desired Final Grade (%)', 'Final Exam Weight (%)'],
    'cgpa-calculator': ['Semester 1 SGPA', 'Semester 2 SGPA', 'Semester 3 SGPA'],
    'attendance-calculator': ['Classes Attended', 'Total Classes Held', 'Required Attendance (%)'],
    'macro-calculator': ['Daily Calories (kcal)', 'Protein (%)', 'Carbs (%)'],
    'bac-calculator': ['Standard Drinks', 'Body Weight (kg)', 'Hours Elapsed'],
    'water-intake-calculator': ['Body Weight (kg)', 'Exercise (min/day)', 'Warm Climate Bonus (0/1)'],
    'one-rep-max-calculator': ['Weight Lifted (kg/lb)', 'Reps Completed', 'Sets'],
    'body-fat-calculator': ['Waist (cm)', 'Neck (cm)', 'Height (cm)'],
    'pregnancy-calculator': ['Current Gestation (Weeks)', 'Cycle Length (Days)', 'Optional Offset'],
    'ovulation-calculator': ['Average Cycle Length (Days)', 'Luteal Phase (Days)', 'Last Period Day of Month'],
    'ohms-law-calculator': ['Voltage (V)', 'Current (A)', 'Resistance (Ω, optional)'],
    'square-footage-calculator': ['Length (ft)', 'Width (ft)', 'Cost per sq.ft ($)'],
    'probability-calculator': ['Favorable Outcomes', 'Total Outcomes', 'Independent Trials'],
    'debt-payoff-calculator': ['Total Debt Balance', 'Annual APR (%)', 'Monthly Payment'],
    'retirement-calculator': ['Current Savings', 'Monthly Contribution', 'Years to Retirement'],
    'rent-vs-buy-calculator': ['Home Price', 'Monthly Rent', 'Mortgage Rate (%)'],
    'income-tax-calculator': ['Annual Taxable Income (₹)', 'Standard Deduction (₹)', 'Other Deductions (₹)'],
    'gst-calculator': ['Base Amount (₹)', 'GST Rate (%)', 'Quantity'],
    'hra-calculator': ['Annual Basic Salary (₹)', 'Annual HRA Received (₹)', 'Annual Rent Paid (₹)'],
    'gratuity-calculator': ['Last Drawn Monthly Basic+DA (₹)', 'Years of Service', 'Bonus'],
    'fd-calculator': ['FD Principal (₹)', 'Annual Interest Rate (%)', 'Tenure (Years)'],
    'ppf-calculator': ['Annual PPF Deposit (₹)', 'Interest Rate (%)', 'Years (min 15)'],
    'nps-calculator': ['Monthly NPS Contribution (₹)', 'Expected Return (%)', 'Investment Years'],
    'hours-calculator': ['Start Hour (24h, e.g. 9)', 'End Hour (24h, e.g. 17.5)', 'Unpaid Break (Hours)'],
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
    if (s === 'final-grade-calculator') {
      const w = Math.max(1, c) / 100;
      const req = (b - a * (1 - w)) / w;
      return `Score Needed on Final Exam (${c}% weight): ${req.toFixed(1)}%`;
    }
    if (s === 'cgpa-calculator') {
      const cgpa = (a + b + c) / 3;
      return `CGPA: ${cgpa.toFixed(2)} / 10 • Approx. Percentage (×9.5): ${(cgpa * 9.5).toFixed(2)}%`;
    }
    if (s === 'attendance-calculator') {
      const pct = b > 0 ? (a / b) * 100 : 0;
      const target = Math.max(1, Math.min(99, c)) / 100;
      const canBunk = Math.floor(a / target - b);
      const mustAttend = Math.ceil((target * b - a) / (1 - target));
      return `Current Attendance: ${pct.toFixed(2)}% (${a}/${b}) • ${pct >= c ? `You can safely miss ${Math.max(0, canBunk)} more class(es).` : `Attend next ${Math.max(1, mustAttend)} consecutive class(es) to reach ${c}%.`}`;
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
    if (s === 'probability-calculator') {
      const p = b > 0 ? a / b : 0;
      return `Single Trial: ${(p * 100).toFixed(2)}% • All ${c} trials: ${(Math.pow(p, c) * 100).toFixed(3)}% • At least once: ${((1 - Math.pow(1 - p, c)) * 100).toFixed(2)}%`;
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
    if (s === 'nps-calculator') {
      const r = b / 1200, n = c * 12;
      const mat = a * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
      return `NPS Corpus: ₹${Math.round(mat).toLocaleString('en-IN')} • 60% Lump Sum: ₹${Math.round(mat * 0.6).toLocaleString('en-IN')} • 40% Annuity: ₹${Math.round(mat * 0.4).toLocaleString('en-IN')}`;
    }
    if (s === 'hours-calculator') {
      const hrs = Math.max(0, b - a - c);
      return `Total Work Hours: ${hrs.toFixed(2)} hrs (${Math.floor(hrs)}h ${Math.round((hrs % 1) * 60)}m)`;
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
        <label>{lblA}<input type="number" step="0.1" value={a} onChange={(e) => setA(Number(e.target.value))} className="input-field font-mono mt-1" /></label>
        <label>{lblB}<input type="number" step="0.1" value={b} onChange={(e) => setB(Number(e.target.value))} className="input-field font-mono mt-1" /></label>
        <label>{lblC}<input type="number" step="0.1" value={c} onChange={(e) => setC(Number(e.target.value))} className="input-field font-mono mt-1" /></label>
      </div>
      <div className="rounded-xl border-2 border-[#1a1917]/20 dark:border-[#e8e2d5]/20 bg-neutral-50 dark:bg-[#191816] p-5 font-mono text-sm font-bold">
        {compute()}
      </div>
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
