// Shared calculator engine (batch 8) — pure functions, node-verifiable.
// Used by ZeroCalcTimeTools (zp-calc) and HandoffCalcDeviceTools (zp-hcalc).

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function expandDecimalDigits(n: number): string {
  const raw = String(n);
  const sci = raw.match(/^(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/);
  if (!sci) return raw.split('.')[1] || '';
  const exp = Number(sci[3]);
  const mant = sci[1] + (sci[2] || '');
  const pointPos = sci[1].length + exp;
  if (pointPos <= 0) return '0'.repeat(-pointPos) + mant;
  return pointPos >= mant.length ? '' : mant.slice(pointPos);
}

export function numberToWords(n: number): string {
  if (!Number.isFinite(n)) throw new Error('Not a finite number.');
  if (Math.abs(n) >= 1e15) throw new Error('Number must be below 1 quadrillion (1e15).');
  if (n === 0) return 'zero';
  if (n < 0) return 'minus ' + numberToWords(-n);
  const intPart = Math.floor(n);
  const frac = n - intPart;
  let out = intPart === 0 ? 'zero' : wordsBelowTrillion(intPart);
  if (frac > 0) {
    const digits = expandDecimalDigits(n).replace(/0+$/, '');
    if (digits.length > 20) throw new Error('Fractional precision exceeds 20 decimal places.');
    if (digits) {
      out += ' point ' + digits.split('').map((d) => ONES[Number(d)] || 'zero').join(' ');
    }
  }
  return out;
}

function wordsUnder1000(n: number): string {
  let out = '';
  if (n >= 100) {
    out += ONES[Math.floor(n / 100)] + ' hundred';
    n %= 100;
    if (n) out += ' ';
  }
  if (n >= 20) {
    out += TENS[Math.floor(n / 10)];
    if (n % 10) out += '-' + ONES[n % 10];
  } else if (n > 0) {
    out += ONES[n];
  }
  return out;
}

function wordsBelowTrillion(n: number): string {
  const scales: [number, string][] = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];
  for (const [v, name] of scales) {
    if (n >= v) {
      const hi = wordsBelowTrillion(Math.floor(n / v));
      const lo = n % v;
      return hi + ' ' + name + (lo ? ' ' + wordsBelowTrillion(lo) : '');
    }
  }
  return wordsUnder1000(n);
}

export function amountInWords(n: number, currency: 'USD' | 'INR' | 'EUR' | 'GBP'): string {
  if (!Number.isFinite(n)) throw new Error('Not a finite amount.');
  if (Math.abs(n) >= 1e13) throw new Error('Amount must be below 10 trillion (safe cent range).');
  const units: Record<string, [string, string, string, string]> = {
    USD: ['dollar', 'dollars', 'cent', 'cents'], INR: ['rupee', 'rupees', 'paisa', 'paise'], EUR: ['euro', 'euros', 'cent', 'cents'], GBP: ['pound', 'pounds', 'penny', 'pennies'],
  };
  const tuple = units[currency];
  if (!tuple) throw new Error(`Unsupported currency "${currency}".`);
  const [unitS, unitP, subS, subP] = tuple;
  const absVal = Math.abs(n);
  const decWhole = Math.floor(absVal);
  const fracStr = expandDecimalDigits(absVal);
  const c2 = Number((fracStr + '00').slice(0, 2));
  const roundUp = fracStr.length > 2 && Number(fracStr[2]) >= 5 ? 1 : 0;
  const totalCents = decWhole * 100 + c2 + roundUp;
  const sign = n < 0 && totalCents > 0 ? 'minus ' : '';
  const whole = Math.floor(totalCents / 100);
  const cents = totalCents % 100;
  const unitWord = whole === 1 ? unitS : unitP;
  let out = `${sign}${numberToWords(whole)} ${unitWord}`;
  if (cents > 0) out += ` and ${numberToWords(cents)} ${cents === 1 ? subS : subP}`;
  return out + ' only';
}

// ------------------------------------------------------------- Roman numerals
const ROMAN: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export function intToRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new Error('Roman numerals cover 1–3999.');
  let out = '';
  for (const [v, sym] of ROMAN) while (n >= v) { out += sym; n -= v; }
  return out;
}
export function romanToInt(s: string): number {
  const t = s.trim().toUpperCase();
  if (!t || t.length > 32 || !/^[MDCLXVI]+$/.test(t)) {
    throw new Error('Not a valid Roman numeral (use 1–32 letters from M, D, C, L, X, V, I).');
  }
  const val: Record<string, number> = { M: 1000, D: 500, C: 100, L: 50, X: 10, V: 5, I: 1 };
  let total = 0;
  for (let i = 0; i < t.length; i++) {
    const cur = val[t[i]];
    const next = i + 1 < t.length ? val[t[i + 1]] : 0;
    total += cur < next ? -cur : cur;
  }
  if (total < 1 || total > 3999) {
    throw new Error(`"${t}" is outside standard Roman numeral range (1–3999).`);
  }
  const canonical = intToRoman(total);
  if (canonical !== t) throw new Error(`"${t}" is not a standard Roman numeral (did you mean ${canonical}?).`);
  return total;
}

// ----------------------------------------------------------------- Fractions
export function gcd2(a: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error('GCD inputs must be finite numbers.');
  let x = Math.abs(Math.round(a)), y = Math.abs(Math.round(b));
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y)) throw new Error('GCD inputs exceed safe integer precision.');
  while (y !== 0) { const t = x % y; x = y; y = t; }
  return x;
}
export function gcdN(nums: number[]): number {
  if (!nums.length) throw new Error('Enter at least one integer.');
  return nums.reduce((g, n) => gcd2(g, n), 0);
}
export function lcm2(a: number, b: number): number {
  const g = gcd2(a, b);
  if (g === 0) return 0;
  const prod = (Math.abs(Math.round(a)) / g) * Math.abs(Math.round(b));
  if (!Number.isSafeInteger(prod)) throw new Error('LCM result exceeds safe integer precision.');
  return prod;
}
export function lcmN(nums: number[]): number {
  if (!nums.length) throw new Error('Enter at least one integer.');
  return nums.reduce((l, n) => lcm2(l, n), 1);
}

export interface Frac { num: number; den: number }
function parseStrictSafeInt(raw: string): number {
  const bi = BigInt(raw);
  if (bi < BigInt(-Number.MAX_SAFE_INTEGER) || bi > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error('Fraction integer exceeds JavaScript safe integer range.');
  }
  return Number(bi);
}
export function parseFraction(s: string): Frac {
  const t = s.trim();
  if (!t) throw new Error('Enter a fraction like 3/4, a mixed number like 1 1/2, or a decimal.');
  const mixed = t.match(/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const neg = mixed[1].startsWith('-');
    const wholeAbs = BigInt(mixed[1].replace(/^[+-]/, ''));
    const num = BigInt(mixed[2]);
    const den = BigInt(mixed[3]);
    if (den === 0n) throw new Error('Denominator cannot be zero.');
    const combined = wholeAbs * den + num;
    const signed = neg ? -combined : combined;
    if (signed < BigInt(-Number.MAX_SAFE_INTEGER) || signed > BigInt(Number.MAX_SAFE_INTEGER) || den > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error('Fraction integer exceeds JavaScript safe integer range.');
    }
    return simplifyFrac({ num: Number(signed), den: Number(den) });
  }
  const m = t.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
  if (m) {
    const num = parseStrictSafeInt(m[1]);
    const den = parseStrictSafeInt(m[2]);
    if (den === 0) throw new Error('Denominator cannot be zero.');
    return simplifyFrac({ num, den });
  }
  // Decimal or scientific notation: 1.25, .5, 1., -0.25, 1e-3, 2.5e2
  const dec = t.match(/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/);
  if (dec) {
    const neg = dec[1] === '-';
    const intDigits = dec[2] || '';
    const fracDigits = dec[3] ?? dec[4] ?? '';
    const exp = dec[5] ? parseInt(dec[5], 10) : 0;
    if (!Number.isSafeInteger(exp) || Math.abs(exp) > 15) {
      throw new Error('Scientific exponent is outside safe exact fraction range.');
    }
    const mantissa = (intDigits + fracDigits).replace(/^0+/, '') || '0';
    if (mantissa === '0') return { num: 0, den: 1 };
    const netShift = exp - fracDigits.length;
    let numBi = BigInt(mantissa);
    let denBi = 1n;
    if (netShift >= 0) {
      numBi *= 10n ** BigInt(netShift);
    } else {
      denBi = 10n ** BigInt(-netShift);
    }
    // Reduce by BigInt GCD before checking safe integer bounds
    let a = numBi, b = denBi;
    while (b !== 0n) { const r = a % b; a = b; b = r; }
    numBi /= a;
    denBi /= a;
    if (numBi > BigInt(Number.MAX_SAFE_INTEGER) || denBi > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error('Decimal fraction exceeds JavaScript safe integer range.');
    }
    return { num: neg ? -Number(numBi) : Number(numBi), den: Number(denBi) };
  }
  throw new Error('Enter a fraction like 3/4, a mixed number like 1 1/2, or a decimal.');
}
export function simplifyFrac(f: Frac): Frac {
  if (!Number.isSafeInteger(f.num) || !Number.isSafeInteger(f.den)) {
    throw new Error('Fraction numerator and denominator must be safe integers.');
  }
  if (f.den === 0) throw new Error('Denominator cannot be zero.');
  const g = gcd2(f.num, f.den) || 1;
  let num = f.num / g;
  let den = f.den / g;
  if (den < 0) { num = -num; den = -den; }
  return { num: num === 0 ? 0 : num, den };
}
export function fracOp(a: Frac, b: Frac, op: '+' | '-' | '*' | '/'): Frac {
  if (op === '+') return simplifyFrac({ num: a.num * b.den + b.num * a.den, den: a.den * b.den });
  if (op === '-') return simplifyFrac({ num: a.num * b.den - b.num * a.den, den: a.den * b.den });
  if (op === '*') return simplifyFrac({ num: a.num * b.num, den: a.den * b.den });
  if (b.num === 0) throw new Error('Cannot divide by zero.');
  return simplifyFrac({ num: a.num * b.den, den: a.den * b.num });
}
export function fracToString(f: Frac): string {
  if (f.den === 1) return String(f.num);
  const sign = f.num < 0 ? '-' : '';
  const abs = Math.abs(f.num);
  if (abs > f.den) {
    const whole = Math.floor(abs / f.den);
    const rem = abs % f.den;
    return rem === 0 ? `${sign}${whole}` : `${sign}${whole} ${rem}/${f.den}`;
  }
  return `${sign}${abs}/${f.den}`;
}

// ---------------------------------------------------------------- Statistics
export function percentile(sortedAsc: number[], p: number): number {
  if (!sortedAsc.length) throw new Error('Enter at least one number.');
  if (p < 0 || p > 100) throw new Error('Percentile must be 0–100.');
  const rank = (p / 100) * (sortedAsc.length - 1);
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  if (lo === hi) return sortedAsc[lo];
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (rank - lo);
}
export function weightedMean(values: number[], weights: number[]): number {
  if (values.length !== weights.length) throw new Error('Values and weights must have the same count.');
  const wSum = weights.reduce((s, w) => s + w, 0);
  if (wSum === 0) throw new Error('Weights add up to zero.');
  return values.reduce((s, v, i) => s + v * weights[i], 0) / wSum;
}
export function simplifyRatio(a: number, b: number): [number, number] {
  const g = gcd2(a, b) || 1;
  return [Math.round(a) / g, Math.round(b) / g];
}

// ------------------------------------------------------------------- Money
export function savingsMonths(target: number, monthly: number, annualRatePct: number): { months: number; contributed: number; interest: number } {
  if (monthly <= 0) throw new Error('Monthly savings must be above zero.');
  if (target <= 0) throw new Error('Target must be above zero.');
  const r = annualRatePct / 1200;
  let months: number;
  if (r <= 0) months = Math.ceil(target / monthly);
  else months = Math.ceil(Math.log(1 + (target * r) / monthly) / Math.log(1 + r));
  const contributed = months * monthly;
  const fv = r > 0 ? monthly * ((Math.pow(1 + r, months) - 1) / r) : contributed;
  return { months, contributed, interest: Math.max(0, Math.round(fv - contributed)) };
}
export function annualizedRoi(start: number, end: number, years: number): number {
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(years)) throw new Error('Investment values and years held must be finite numbers.');
  if (start <= 0 || years <= 0) throw new Error('Investment and years held must be above zero.');
  if (end < 0) throw new Error('Ending value cannot be negative for annualized ROI.');
  const roi = (Math.pow(end / start, 1 / years) - 1) * 100;
  if (!Number.isFinite(roi)) throw new Error('Annualized ROI exceeded finite floating-point range.');
  return roi;
}

// ------------------------------------------------------------------- Dates
export function parseDuration(s: string): number {
  // "1:30:00" or "90m" or "5400" (seconds) -> seconds
  const t = s.trim();
  if (/^\d+:\d{2}(:\d{2})?$/.test(t)) {
    const parts = t.split(':').map(Number);
    if (parts.length === 3 && (parts[1] >= 60 || parts[2] >= 60)) {
      throw new Error('Minutes and seconds must be below 60 in HH:MM:SS format.');
    }
    if (parts.length === 2 && parts[1] >= 60) {
      throw new Error('Seconds must be below 60 in MM:SS format.');
    }
    const total = parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1];
    if (!Number.isFinite(total)) throw new Error('Duration exceeds finite numeric range.');
    return total;
  }
  const m = t.match(/^(\d+(?:\.\d+)?|\.\d+)\s*(h|m|s)?$/i);
  if (!m) throw new Error('Enter a duration like 1:30:00, 90m or 5400.');
  const v = Number(m[1]);
  const unit = (m[2] || '').toLowerCase();
  const total = unit === 'h' ? v * 3600 : unit === 'm' ? v * 60 : v;
  if (!Number.isFinite(total)) throw new Error('Duration exceeds finite numeric range.');
  return total;
}
export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds)) throw new Error('Duration must be a finite number of seconds.');
  const sign = totalSeconds < 0 ? '-' : '';
  const s = Math.abs(Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${sign}${h > 0 ? `${h}h ` : ''}${m}m ${sec}s`;
}
function parseStrictIsoUtc(isoDate: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((isoDate || '').trim());
  if (!m) throw new Error('Pick a valid YYYY-MM-DD date (years 0001–9999).');
  const y = Number(m[1]), mo = Number(m[2]), day = Number(m[3]);
  if (y < 1 || y > 9999 || mo < 1 || mo > 12 || day < 1 || day > 31) {
    throw new Error('Date is outside supported 0001–9999 calendar range.');
  }
  const d = new Date(0);
  d.setUTCFullYear(y, mo - 1, day);
  d.setUTCHours(0, 0, 0, 0);
  if (d.getUTCFullYear() !== y || d.getUTCMonth() !== mo - 1 || d.getUTCDate() !== day) {
    throw new Error('Pick a valid calendar date.');
  }
  return d;
}
function toISODate(d: Date): string {
  const y = d.getUTCFullYear();
  if (!Number.isFinite(d.getTime()) || y < 1 || y > 9999) {
    throw new Error('Resulting date is outside supported 0001–9999 calendar range.');
  }
  return `${String(y).padStart(4, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}
export function addDaysISO(isoDate: string, days: number): string {
  if (!Number.isFinite(days) || Math.abs(days) > 3652425) {
    throw new Error('Day offset must be a finite number within supported calendar bounds.');
  }
  const d = parseStrictIsoUtc(isoDate);
  d.setUTCDate(d.getUTCDate() + Math.round(days));
  return toISODate(d);
}
export function addBusinessDaysISO(isoDate: string, days: number): string {
  const d = parseStrictIsoUtc(isoDate);
  if (!Number.isFinite(days) || Math.abs(days) > 365000) {
    throw new Error('Business days offset must be a finite number within ±365,000.');
  }
  let left = Math.round(days);
  if (left === 0) return toISODate(d);
  const step = left > 0 ? 1 : -1;
  // Move off a weekend first so whole-week jumps always start and end on a weekday.
  while (left !== 0 && (d.getUTCDay() === 0 || d.getUTCDay() === 6)) {
    d.setUTCDate(d.getUTCDate() + step);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) left -= step;
  }
  const fullWeeks = Math.trunc(Math.abs(left) / 5);
  if (fullWeeks > 0) {
    d.setUTCDate(d.getUTCDate() + step * fullWeeks * 7);
    left -= step * fullWeeks * 5;
  }
  while (left !== 0) {
    d.setUTCDate(d.getUTCDate() + step);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) left -= step;
  }
  return toISODate(d);
}
export function calendarDaysBetweenISO(fromISO: string, toISO: string): number {
  const parseDay = (iso: string): number => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso || '').trim());
    if (!m) throw new Error('Pick valid YYYY-MM-DD dates.');
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const dt = new Date(0);
    dt.setUTCFullYear(y, mo - 1, d);
    dt.setUTCHours(0, 0, 0, 0);
    if (y < 1 || y > 9999 || dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
      throw new Error('Pick valid calendar dates.');
    }
    return Math.round(dt.getTime() / 86400000);
  };
  return parseDay(toISO) - parseDay(fromISO);
}
export function relativePhrase(fromISO: string, toISO: string): string {
  const days = calendarDaysBetweenISO(fromISO, toISO);
  const abs = Math.abs(days);
  if (days === 0) return 'today (same day)';
  const unit = abs === 1 ? '1 day' : abs < 30 ? `${abs} days` : abs < 365 ? `${(abs / 30).toFixed(1)} months` : `${(abs / 365).toFixed(1)} years`;
  return days > 0 ? `in ${unit}` : `${unit} ago`;
}
export function convertTimezone(dateISO: string, timeHHMM: string, fromTz: string, toTz: string): { out: string; offset: string } {
  const [y, mo, d] = dateISO.split('-').map(Number);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  // Build the instant: interpret the wall time in fromTz by round-tripping through Intl.
  const guess = new Date(Date.UTC(y, mo - 1, d, hh, mm));
  const fmtFrom = new Intl.DateTimeFormat('en-US', { timeZone: fromTz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const parts = (dt: Date) => {
    const p: Record<string, string> = {};
    for (const x of fmtFrom.formatToParts(dt)) p[x.type] = x.value;
    return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute));
  };
  const shift = guess.getTime() - parts(guess);
  const instant = new Date(guess.getTime() + shift);
  const fmtTo = new Intl.DateTimeFormat('en-US', { timeZone: toTz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'shortOffset' });
  const out = fmtTo.format(instant);
  const off = (fmtTo.formatToParts(instant).find((x) => x.type === 'timeZoneName')?.value || '');
  return { out, offset: off };
}
export const TIMEZONES = ['UTC', 'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Sao_Paulo', 'Africa/Cairo', 'Pacific/Auckland'];
