import React, { useEffect, useState } from 'react';
import { ToolDef } from '../data/tools';

export default function JellykitCalcTimeTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const [a, setA] = useState(s === 'bmi-calculator' ? 70 : s === 'discount-calculator' ? 200 : s === 'tip-calculator' || s === 'split-bill' ? 120 : s === 'percentage-calculator' ? 250 : 10000);
  const [b, setB] = useState(s === 'bmi-calculator' ? 175 : s === 'discount-calculator' ? 20 : s === 'tip-calculator' || s === 'split-bill' ? 15 : s === 'percentage-calculator' ? 20 : 10);
  const [c, setC] = useState(s === 'bmi-calculator' || s === 'calorie-calculator' ? 30 : s === 'tip-calculator' || s === 'split-bill' ? 4 : s === 'discount-calculator' ? 0 : 5);
  // Unit Converter state (a real converter, not the generic calculator below)
  const [unitCat, setUnitCat] = useState('length');
  const [unitFrom, setUnitFrom] = useState('m');
  const [unitTo, setUnitTo] = useState('km');
  const [textVal, setTextVal] = useState('10, 20, 30, 40, 50');
  const [date1, setDate1] = useState(s === 'age-calculator' ? '1999-05-15' : new Date().toISOString().slice(0, 10));
  const [date2, setDate2] = useState(new Date().toISOString().slice(0, 10));
  const [seconds, setSeconds] = useState(s === 'pomodoro-timer' ? 1500 : 0);
  const [running, setRunning] = useState(false);
  const [diceSides, setDiceSides] = useState(6);
  const [diceCount, setDiceCount] = useState(2);
  const [diceRolls, setDiceRolls] = useState<number[]>([4, 6]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((v) => (s === 'stopwatch' ? v + 1 : Math.max(0, v - 1))), 1000);
    return () => clearInterval(id);
  }, [running, s]);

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
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return (
      <div className="space-y-4 text-center">
        <div className="text-5xl font-mono font-bold">{mm}:{ss}</div>
        <div className="flex justify-center gap-2">
          <button type="button" className="btn-primary" onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Start'}</button>
          <button type="button" className="btn-secondary" onClick={() => { setRunning(false); setSeconds(s === 'pomodoro-timer' ? 1500 : 0); }}>Reset</button>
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

  // Date & Timestamp tools
  if (s.includes('date') || s.includes('timestamp') || s.includes('time') || s === 'add-days' || s === 'working-days' || s === 'week-number' || s === 'iso-8601-formatter') {
    const d1 = new Date(date1 + 'T00:00:00');
    const d2 = new Date(date2 + 'T00:00:00');
    const diffDays = Math.round((d2.getTime() - d1.getTime()) / 86400000);
    let workDays = 0;
    const step = diffDays >= 0 ? 1 : -1;
    for (let i = 0; i < Math.min(3650, Math.abs(diffDays)); i++) {
      const cur = new Date(d1.getTime() + i * step * 86400000);
      const dow = cur.getDay();
      if (dow !== 0 && dow !== 6) workDays++;
    }
    const startOfYear = new Date(d1.getFullYear(), 0, 1);
    const weekNum = Math.ceil((((d1.getTime() - startOfYear.getTime()) / 86400000) + startOfYear.getDay() + 1) / 7);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Start Date <input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className="input-field mt-1" /></label>
          <label>End Date <input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className="input-field mt-1" /></label>
        </div>
        <div className="rounded-xl border p-4 font-mono space-y-1">
          <div>Difference: <strong>{diffDays} days</strong> ({(diffDays / 7).toFixed(1)} weeks) · Business Days: <strong>{workDays}</strong></div>
          <div>ISO Week #: <strong>Week {weekNum}</strong> · Unix Timestamp: <strong>{Math.floor(d1.getTime() / 1000)}</strong></div>
          <div>ISO-8601: <strong>{d1.toISOString()}</strong></div>
        </div>
      </div>
    );
  }

  // Statistics / Average / StdDev
  if (['average-calculator', 'statistics-calculator', 'standard-deviation', 'percentile-calculator', 'weighted-average'].includes(s)) {
    const nums = textVal.split(/[\s,]+/).map(Number).filter((n) => !Number.isNaN(n)).sort((x, y) => x - y);
    const sum = nums.reduce((acc, x) => acc + x, 0);
    const mean = nums.length ? sum / nums.length : 0;
    const median = nums.length ? (nums.length % 2 ? nums[Math.floor(nums.length / 2)] : (nums[nums.length / 2 - 1] + nums[nums.length / 2]) / 2) : 0;
    const variance = nums.length ? nums.reduce((acc, x) => acc + (x - mean) ** 2, 0) / nums.length : 0;
    return (
      <div className="space-y-3 text-xs">
        <input value={textVal} onChange={(e) => setTextVal(e.target.value)} className="input-field font-mono" placeholder="Comma-separated numbers..." />
        <div className="grid gap-2 sm:grid-cols-5 rounded-xl border p-4 font-mono">
          <div>Count: <strong>{nums.length}</strong></div>
          <div>Sum: <strong>{sum.toFixed(2)}</strong></div>
          <div>Mean: <strong>{mean.toFixed(4)}</strong></div>
          <div>Median: <strong>{median.toFixed(2)}</strong></div>
          <div>Std Dev: <strong>{Math.sqrt(variance).toFixed(4)}</strong></div>
        </div>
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

  // Per-tool labeled inputs & exact domain formulas
  const LABELS: Record<string, [string, string, string]> = {
    'discount-calculator': ['Original Price', 'Discount (%)', 'Sales Tax (%)'],
    'tip-calculator': ['Bill Amount', 'Tip (%)', 'Split Between (People)'],
    'split-bill': ['Total Bill', 'Tip (%)', 'Number of People'],
    'percentage-calculator': ['Base Value (Y)', 'Percentage (X%)', 'Compare Value'],
    'percentage-change': ['Initial Value', 'New Value', 'Optional Multiplier'],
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
      return `Profit: ${profit.toFixed(2)} • Margin: ${b ? ((profit / b) * 100).toFixed(2) : 0}% • Markup: ${a ? ((profit / a) * 100).toFixed(2) : 0}%`;
    }
    if (s === 'roi-calculator') return `Net Gain: ${(b - a).toFixed(2)} • ROI: ${a ? (((b - a) / a) * 100).toFixed(2) : 0}%`;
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
    if (s === 'savings-goal') return `Months to Goal: ${b > 0 ? Math.ceil(a / b) : 0} months (${b > 0 ? (a / (b * 12)).toFixed(1) : 0} years)`;
    if (s === 'electricity-cost-calculator') { const kwh = (a * b) / 1000; return `Daily: ${kwh.toFixed(2)} kWh (${(kwh * c).toFixed(2)}) • Monthly (30d): ${(kwh * 30 * c).toFixed(2)}`; }
    if (s === 'fuel-cost-calculator') { const l = b > 0 ? a / b : 0; return `Fuel Needed: ${l.toFixed(2)} L • Total Trip Cost: ${(l * c).toFixed(2)}`; }
    if (s === 'calorie-calculator') { const bmr = 10 * a + 6.25 * b - 5 * c + 5; return `BMR: ${Math.round(bmr)} kcal/day • Maintenance (Moderate): ${Math.round(bmr * 1.55)} kcal/day • Fat Loss: ${Math.round(bmr * 1.55 - 500)} kcal/day`; }
    if (s === 'pace-calculator') { const mins = b + c / 60; const pace = a > 0 ? mins / a : 0; return `Pace: ${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, '0')} min/km • Speed: ${mins > 0 ? ((a / mins) * 60).toFixed(2) : 0} km/h`; }
    if (s === 'percentage-calculator') return `${b}% of ${a} = ${((a * b) / 100).toFixed(4)} • ${b} is ${c ? ((b / c) * 100).toFixed(2) : 0}% of ${c}`;
    if (s === 'percentage-change') return `Change from ${a} to ${b} = ${a ? (((b - a) / a) * 100).toFixed(2) : 0}% (Delta: ${(b - a).toFixed(2)})`;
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
      return `x₁ = ${((-b + Math.sqrt(disc)) / (2 * a)).toFixed(4)} • x₂ = ${((-b - Math.sqrt(disc)) / (2 * a)).toFixed(4)} (Δ = ${disc.toFixed(2)})`;
    }
    if (s === 'gcd-lcm') {
      const gcd = (x: number, y: number): number => y === 0 ? Math.abs(x) : gcd(y, x % y);
      const g = gcd(Math.round(a), Math.round(b));
      const l = g ? Math.abs(Math.round(a) * Math.round(b)) / g : 0;
      return `GCD(${Math.round(a)}, ${Math.round(b)}) = ${g} • LCM = ${l}`;
    }
    if (s === 'factorial-calculator') {
      const n = Math.min(170, Math.max(0, Math.floor(a)));
      let f = 1; for (let i = 2; i <= n; i++) f *= i;
      return `${n}! = ${f.toLocaleString()}`;
    }
    if (s === 'exponent-calculator') return `${a}^${b} = ${Math.pow(a, b).toPrecision(10)}`;
    if (s === 'logarithm-calculator') return `log₁₀(${a}) = ${Math.log10(Math.max(1e-12, a)).toFixed(6)} • ln(${a}) = ${Math.log(Math.max(1e-12, a)).toFixed(6)}`;
    if (s === 'modulo-calculator') return `${a} mod ${b} = ${b ? (((a % b) + b) % b) : 'undefined'}`;
    if (s === 'prime-checker') {
      const n = Math.floor(Math.abs(a));
      let prime = n > 1;
      for (let i = 2; i * i <= n; i++) if (n % i === 0) { prime = false; break; }
      return `${n} is ${prime ? 'a PRIME number' : 'NOT prime'}`;
    }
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
    if (s === 'ratio-calculator' || s === 'proportion-calculator') return `Simplified Ratio: ${a}:${b} • If first = ${c}, second = ${a ? ((b * c) / a).toFixed(3) : 0}`;
    return `Result (${a}, ${b}): ${(a * (1 + b / 100)).toFixed(2)} • Difference: ${(a - b).toFixed(2)} • Ratio: ${b ? (a / b).toFixed(4) : '0'}`;
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="grid gap-3 sm:grid-cols-3">
        <label>{lblA} <input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="input-field mt-1 font-mono" /></label>
        <label>{lblB} <input type="number" step="0.1" value={b} onChange={(e) => setB(Number(e.target.value))} className="input-field mt-1 font-mono" /></label>
        <label>{lblC} <input type="number" step="0.1" value={c} onChange={(e) => setC(Number(e.target.value))} className="input-field mt-1 font-mono" /></label>
      </div>
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-5 font-mono text-sm font-semibold">
        {computeResult()}
      </div>
    </div>
  );
}
