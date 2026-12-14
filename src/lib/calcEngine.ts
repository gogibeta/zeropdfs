// Shared calculator engine (batch 8) — pure functions, node-verifiable.
// Used by ZeroCalcTimeTools (zp-calc) and HandoffCalcDeviceTools (zp-hcalc).

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

export function numberToWords(n: number): string {
  if (!Number.isFinite(n)) throw new Error('Not a finite number.');
  if (n === 0) return 'zero';
  if (n < 0) return 'minus ' + numberToWords(-n);
  const intPart = Math.floor(n);
  const frac = n - intPart;
  let out = wordsBelowTrillion(intPart);
  if (frac > 0) {
    const digits = String(n).split('.')[1] || '';
    out += ' point ' + digits.split('').map((d) => ONES[Number(d)] || 'zero').join(' ');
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
  const units: Record<string, [string, string, string, string]> = {
    USD: ['dollar', 'dollars', 'cent', 'cents'], INR: ['rupee', 'rupees', 'paisa', 'paise'], EUR: ['euro', 'euros', 'cent', 'cents'], GBP: ['pound', 'pounds', 'penny', 'pennies'],
  };
  const [unitS, unitP, subS, subP] = units[currency];
  const sign = n < 0 ? 'minus ' : '';
  const abs = Math.abs(n);
  const whole = Math.floor(abs);
  const cents = Math.round((abs - whole) * 100);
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
  if (!/^[MDCLXVI]+$/.test(t)) throw new Error('Not a Roman numeral (letters M D C L X V I only).');
  const val: Record<string, number> = { M: 1000, D: 500, C: 100, L: 50, X: 10, V: 5, I: 1 };
  let total = 0;
  for (let i = 0; i < t.length; i++) {
    const cur = val[t[i]];
    const next = i + 1 < t.length ? val[t[i + 1]] : 0;
    total += cur < next ? -cur : cur;
  }
  if (intToRoman(total) !== t) throw new Error(`"${t}" is not a standard Roman numeral (did you mean ${intToRoman(total)}?).`);
  return total;
}

// ----------------------------------------------------------------- Fractions
export function gcd2(a: number, b: number): number {
  a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
  while (b) { const t = a % b; a = b; b = t; }
  return a;
}
export function gcdN(nums: number[]): number { return nums.reduce((g, n) => gcd2(g, n), 0); }
export function lcm2(a: number, b: number): number {
  const g = gcd2(a, b);
  return g === 0 ? 0 : Math.abs(Math.round(a) * Math.round(b)) / g;
}
export function lcmN(nums: number[]): number { return nums.reduce((l, n) => lcm2(l, n), 1); }

export interface Frac { num: bigint; den: bigint }
export const FRACTION_INPUT_LIMIT = 128;

export function parseFraction(s: string): Frac {
  const t = s.trim();
  if (!t) throw new Error('Enter both operands.');
  if (t.length > FRACTION_INPUT_LIMIT) throw new Error(`Enter at most ${FRACTION_INPUT_LIMIT} characters per operand.`);

  const mixed = t.match(/^([+-]?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const den = BigInt(mixed[4]);
    const sign = mixed[1] === '-' ? -1n : 1n;
    return simplifyFrac({ num: sign * (BigInt(mixed[2]) * den + BigInt(mixed[3])), den });
  }

  const ratio = t.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
  if (ratio) return simplifyFrac({ num: BigInt(ratio[1]), den: BigInt(ratio[2]) });

  // Parse the decimal digits as integers before doing any arithmetic. The
  // exponent is bounded independently so short inputs cannot create huge values.
  const decimal = t.match(/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i);
  if (!decimal) throw new Error('Enter a fraction, mixed number, whole number, or decimal.');
  const [, sign, whole = '', tail, leadingTail, power] = decimal;
  const fractional = tail ?? leadingTail ?? '';
  const exponent = Number(power ?? '0');
  if (Math.abs(exponent) > FRACTION_INPUT_LIMIT) {
    throw new Error(`Enter an exponent from −${FRACTION_INPUT_LIMIT} to ${FRACTION_INPUT_LIMIT}.`);
  }
  const n = (sign === '-' ? -1n : 1n) * BigInt(whole + fractional);
  const scale = fractional.length - exponent;
  return scale >= 0
    ? simplifyFrac({ num: n, den: 10n ** BigInt(scale) })
    : { num: n * (10n ** BigInt(-scale)), den: 1n };
}
export function simplifyFrac({ num, den }: Frac): Frac {
  if (den === 0n) throw new Error('Denominator cannot be zero.');
  if (den < 0n) { num = -num; den = -den; }
  let a = num < 0n ? -num : num;
  let b = den;
  while (b !== 0n) [a, b] = [b, a % b];
  return { num: num / a, den: den / a };
}
export function fracOp(a: Frac, b: Frac, op: '+' | '-' | '*' | '/'): Frac {
  if (op === '+') return simplifyFrac({ num: a.num * b.den + b.num * a.den, den: a.den * b.den });
  if (op === '-') return simplifyFrac({ num: a.num * b.den - b.num * a.den, den: a.den * b.den });
  if (op === '*') return simplifyFrac({ num: a.num * b.num, den: a.den * b.den });
  if (b.num === 0n) throw new Error('Cannot divide by zero.');
  return simplifyFrac({ num: a.num * b.den, den: a.den * b.num });
}
export function fracToString({ num, den }: Frac): string {
  if (den === 1n) return String(num);
  const sign = num < 0n ? '-' : '';
  const abs = num < 0n ? -num : num;
  const whole = abs / den;
  const rem = abs % den;
  return `${sign}${whole ? `${whole} ` : ''}${rem}/${den}`;
}

export function fracToDecimal({ num, den }: Frac): { text: string; exact: boolean } {
  const unit = 1000000n;
  const scaled = (num < 0n ? -num : num) * unit;
  const remainder = scaled % den;
  const rounded = scaled / den + (2n * remainder >= den ? 1n : 0n);
  const text = `${num < 0n ? '-' : ''}${rounded / unit}.${String(rounded % unit).padStart(6, '0')}`;
  return { text, exact: remainder === 0n };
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
  if (start <= 0 || years <= 0) throw new Error('Investment and years held must be above zero.');
  return (Math.pow(end / start, 1 / years) - 1) * 100;
}

// ------------------------------------------------------------------- Dates
export function parseDuration(s: string): number {
  // "1:30:00" or "90m" or "5400" (seconds) → seconds
  const t = s.trim();
  if (/^\d+:\d{2}(:\d{2})?$/.test(t)) {
    const parts = t.split(':').map(Number);
    return parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1];
  }
  const m = t.match(/^([\d.]+)\s*(h|m|s)?$/);
  if (!m) throw new Error('Enter a duration like 1:30:00, 90m or 5400.');
  const v = Number(m[1]);
  return m[2] === 'h' ? v * 3600 : m[2] === 'm' ? v * 60 : v;
}
export function formatDuration(totalSeconds: number): string {
  const sign = totalSeconds < 0 ? '-' : '';
  const s = Math.abs(Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${sign}${h > 0 ? `${h}h ` : ''}${m}m ${sec}s`;
}
function toISODate(d: Date): string {
  // Local date, NOT toISOString() (UTC) — that shifts the day for IST users.
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDaysISO(isoDate: string, days: number): string {
  const d = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(d.getTime())) throw new Error('Pick a valid start date.');
  d.setDate(d.getDate() + Math.round(days));
  return toISODate(d);
}
export function addBusinessDaysISO(isoDate: string, days: number): string {
  const d = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(d.getTime())) throw new Error('Pick a valid start date.');
  let left = Math.round(days);
  const step = left >= 0 ? 1 : -1;
  while (left !== 0) {
    d.setDate(d.getDate() + step);
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) left -= step;
  }
  return toISODate(d);
}
export function relativePhrase(fromISO: string, toISO: string): string {
  const from = new Date(fromISO + 'T00:00:00').getTime();
  const to = new Date(toISO + 'T00:00:00').getTime();
  if (Number.isNaN(from) || Number.isNaN(to)) throw new Error('Pick valid dates.');
  const days = Math.round((to - from) / 86400000);
  const abs = Math.abs(days);
  const when = days > 0 ? 'in' : days < 0 ? 'ago' : 'today';
  if (days === 0) return 'today (same day)';
  const unit = abs === 1 ? 'day' : abs < 30 ? `${abs} days` : abs < 365 ? `${(abs / 30).toFixed(1)} months` : `${(abs / 365).toFixed(1)} years`;
  return days > 0 ? `in ${unit}` : `${unit} ago`;
}
export function convertTimezone(dateISO: string, timeHHMM: string, fromTz: string, toTz: string): { out: string; offset: string } {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(dateISO) || !/^\d{2}:\d{2}$/.test(timeHHMM)) {
    throw new RangeError('Enter a valid date and time.');
  }
  const wallLabel = dateISO + 'T' + timeHHMM;
  const wall = new Date(wallLabel + ':00Z');
  if (Number.isNaN(wall.getTime()) || wall.toISOString().slice(0, 16) !== wallLabel) {
    throw new RangeError('Enter a valid date and time.');
  }
  const wallMs = wall.getTime();
  const clock: Intl.DateTimeFormatOptions = {
    calendar: 'gregory', numberingSystem: 'latn', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  };
  const source = new Intl.DateTimeFormat('en-US', { ...clock, timeZone: fromTz, second: '2-digit', era: 'short' });
  const offsetAt = (instant: number) => {
    const p = Object.fromEntries(source.formatToParts(instant).map(({ type, value }) => [type, value]));
    const day = new Date(0);
    // setUTCFullYear preserves years 1–99, and the offset can cross an era boundary.
    day.setUTCFullYear(p.era === 'BC' ? 1 - Number(p.year) : Number(p.year), Number(p.month) - 1, Number(p.day));
    day.setUTCHours(Number(p.hour), Number(p.minute), Number(p.second), 0);
    return day.getTime() - instant;
  };

  // Sample on both sides of any offset change near the wall time. For each
  // possible offset, verify that the candidate instant actually shows that
  // wall time in the source zone. Guessing a single offset is wrong around DST.
  const offsets = new Set([-36, -24, -12, 0, 12, 24, 36].map(h => offsetAt(wallMs + h * 3_600_000)));
  const candidates = [...offsets].map(offset => wallMs - offset)
    .filter(instant => instant + offsetAt(instant) === wallMs);
  if (candidates.length === 0) {
    throw new RangeError('This local time does not exist in the source time zone because the clock jumps forward. Choose a time before or after the jump.');
  }
  if (candidates.length > 1) {
    throw new RangeError('This local time occurs twice in the source time zone because the clock moves backward. Choose a time outside the repeated hour, or use UTC if you know the intended offset.');
  }

  const target = new Intl.DateTimeFormat('en-US', { ...clock, timeZone: toTz, timeZoneName: 'shortOffset' });
  const parts = target.formatToParts(candidates[0]);
  const offset = parts.find(p => p.type === 'timeZoneName')?.value || '';
  const out = parts.filter(p => p.type !== 'timeZoneName').map(p => p.value).join('').trim();
  return { out, offset };
}

export const TIMEZONES = ['UTC', 'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Sao_Paulo', 'Africa/Cairo', 'Pacific/Auckland'];
