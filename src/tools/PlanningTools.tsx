import React, { useState } from 'react';
import type { ToolDef } from '../data/tools';
import { downloadBlob } from '../lib/sanitize';
import { DEVREL_CURRENCY_SYMBOLS, CopyBtn, DlBtn, Field, Output, inputCls, num120, lines120, money120, csvEsc120, useLocal120, Stat120, th120, td120, tableWrap120, row120 } from './DevRelPrimitives';

/* ---- Batch 140: brokefounder pack part 31 ---- */

const fmtInt140 = (n: number) => Math.round(n).toLocaleString('en-US');
const fmtBytes140 = (gb: number) => {
  if (gb >= 1000) { const v = gb / 1000; return (v >= 10 ? v.toFixed(v % 1 === 0 ? 0 : 1) : v.toFixed(1)) + ' TB'; }
  if (gb >= 1) return fmtInt140(gb) + ' GB';
  if (gb >= 0.001) return fmtInt140(gb * 1000) + ' MB';
  return fmtInt140(gb * 1000000) + ' KB';
};
const fmtRps140 = (n: number) => (n >= 100 ? fmtInt140(n) : n >= 10 ? String(Math.round(n)) : n.toFixed(1).replace(/\.0$/, ''));

function decimal140(value: unknown): number | null {
  const text = String(value ?? '').trim();
  if (!/^[+-]?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)$/.test(text)) return null;
  const n = Number(text.replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

function csvCell140(value: unknown): string {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function pricingFields140(line: string): string[] | null {
  // One customer per physical line. Recognize CSV, TSV and semicolons without
  // breaking delimiters inside quoted names or escaped quotes.
  let outside = '', inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') inQuotes = !inQuotes;
    else if (!inQuotes) outside += line[i];
  }
  if (inQuotes) return null;
  const sep = outside.includes('\t') ? '\t' : outside.includes(';') ? ';' : ',';
  const result = [];
  let value = '', closed = false;
  inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (!inQuotes && ch === sep) {
      result.push(value.trim()); value = ''; closed = false;
    } else if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { value += '"'; i++; }
      else if (inQuotes) { inQuotes = false; closed = true; }
      else if (!closed && !value.trim()) { value = ''; inQuotes = true; }
      else return null;
    } else if (closed && !/\s/.test(ch)) return null;
    else value += ch;
  }
  result.push(value.trim());
  return result.length === 3 ? result : null;
}

/* ---- Traffic and capacity estimator ---- */
const TRAFFIC_EX140: Record<string, any> = {
  'SaaS app': { dau: '20000', actions: '150', peak: '3', reads: '10', payload: '20', record: '2', copies: '3', retention: '0', growth: '100', years: '3' },
  'Social feed': { dau: '500000', actions: '300', peak: '4', reads: '20', payload: '50', record: '5', copies: '3', retention: '0', growth: '50', years: '3' },
  'Chat app': { dau: '100000', actions: '500', peak: '3', reads: '2', payload: '2', record: '1', copies: '3', retention: '2', growth: '80', years: '3' },
  'Analytics events': { dau: '5000', actions: '10000', peak: '2', reads: '1', payload: '1', record: '1', copies: '2', retention: '1', growth: '60', years: '3' },
};
function TrafficTool140() {
  const [st, setSt] = useLocal120('zp-traffic-140', TRAFFIC_EX140['SaaS app']);
  const set = (k: string, v: string) => setSt({ ...st, [k]: v });
  const dau = Math.max(0, num120(st.dau)), actions = Math.max(0, num120(st.actions));
  const peakF = Math.max(1, num120(st.peak, 1)), ratio = Math.max(0, num120(st.reads));
  const payload = Math.max(0, num120(st.payload)), record = Math.max(0, num120(st.record));
  const copies = Math.max(1, num120(st.copies, 1)), retention = Math.max(0, num120(st.retention));
  const enteredGrowth = decimal140(st.growth), enteredRetention = decimal140(st.retention);
  const growth = enteredGrowth ?? 0, years = Math.min(10, Math.max(1, Math.round(num120(st.years, 3)) || 1));
  const projecting = enteredGrowth !== null && growth >= -100 && enteredRetention !== null && enteredRetention >= 0;
  const growthFactor = projecting ? 1 + growth / 100 : 1;
  const reqDay = dau * actions, avg = reqDay / 86400, peak = avg * peakF;
  const writeShare = 1 / (ratio + 1);
  const avgReads = avg * (1 - writeShare), avgWrites = avg * writeShare;
  const peakReads = peak * (1 - writeShare), peakWrites = peak * writeShare;
  const bwPeak = (peak * payload * 1000 * 8) / 1e6, bwAvg = (avg * payload * 1000 * 8) / 1e6;
  const dataMonthGB = (reqDay * payload * 30.44) / 1e6;
  const rawMonthGB = (reqDay * writeShare * record * 30.44) / 1e6;
  const storeMonthGB = rawMonthGB * copies;
  const monthlyGrowth = Math.pow(growthFactor, 1 / 12);
  const rows: any[] = [{ label: 'Today', users: dau, peak, bw: bwPeak, data: dataMonthGB, storage: '+' + fmtBytes140(storeMonthGB) + ' a month' }];
  const monthlyStore: number[] = [];
  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) monthlyStore.push(storeMonthGB * Math.pow(monthlyGrowth, (y - 1) * 12 + m));
    const factor = Math.pow(growthFactor, y);
    const keepMonths = retention > 0 ? Math.min(retention * 12, monthlyStore.length) : monthlyStore.length;
    const wholeMonths = Math.floor(keepMonths);
    const firstWhole = monthlyStore.length - wholeMonths;
    const fraction = keepMonths - wholeMonths;
    const stored = monthlyStore.slice(firstWhole).reduce((a, b) => a + b, 0) +
      (monthlyStore[firstWhole - 1] ?? 0) * fraction;
    rows.push({
      label: 'End of year ' + y, users: dau * factor, peak: peak * factor, bw: bwPeak * factor,
      data: dataMonthGB * factor, storage: fmtBytes140(stored), storedGB: stored,
    });
  }
  const finalStored = rows[rows.length - 1].storedGB;
  const sizeOK = rows.every((row) => [row.users, row.peak, row.bw, row.data, row.storedGB ?? 0].every(Number.isFinite));
  const trafficOK = projecting && sizeOK;
  const summary = fmtInt140(dau) + ' users making ' + fmtInt140(actions) + ' requests each send ' +
    fmtInt140(reqDay) + ' requests a day: ' + fmtRps140(avg) + ' a second on average and about ' +
    fmtRps140(peak) + ' at the busiest time.';
  const copyText = 'Peak requests per second: ' + fmtRps140(peak) + '\n' + summary +
    '\nAverage per second: ' + fmtRps140(avg) + ' (' + fmtRps140(avgReads) + ' reads, ' + fmtRps140(avgWrites) + ' writes)' +
    '\nPeak bandwidth out: ' + fmtRps140(bwPeak) + ' Mbit/s\nData out per month: ' + fmtBytes140(dataMonthGB) +
    '\nNew storage per month: ' + fmtBytes140(storeMonthGB) + '\nStorage after ' + years + ' years: ' + fmtBytes140(finalStored);
  const numField = (label: string, key: string, hint?: string) => (
    <Field label={label}>
      <input className={inputCls} inputMode="decimal" value={st[key] ?? ''} aria-label={label}
        onChange={(e) => set(key, e.target.value)} />
      {hint ? <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{hint}</span> : null}
    </Field>
  );
  return (
    <div className="space-y-4">
      <p className="text-sm">The back-of-envelope maths from system design interviews, done for you. Enter your users and how they use the app to see the load and storage you need to plan for.</p>
      {!trafficOK ? <p className="text-sm" role="alert">{!projecting
        ? 'Enter annual growth of at least -100% and nonnegative retention. Zero retention keeps all data.'
        : 'These inputs are too large for a reliable projection. Use smaller values.'}</p> : <>
      <p className="text-sm" role="status"><strong>Peak requests per second: {fmtRps140(peak)}.</strong> {summary}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat120 label="Average per second" value={fmtRps140(avg)} sub={fmtRps140(avgReads) + ' reads, ' + fmtRps140(avgWrites) + ' writes'} />
        <Stat120 label="Peak per second" value={fmtRps140(peak)} sub={fmtRps140(peakReads) + ' reads, ' + fmtRps140(peakWrites) + ' writes'} />
        <Stat120 label="Peak bandwidth out" value={fmtRps140(bwPeak) + ' Mbit/s'} sub={fmtRps140(bwAvg) + ' Mbit/s on average'} />
        <Stat120 label="Data out per month" value={fmtBytes140(dataMonthGB)} sub="responses only" />
        <Stat120 label="New storage per month" value={fmtBytes140(storeMonthGB)} sub={copies + ' copies of ' + fmtBytes140(rawMonthGB)} />
        <Stat120 label={'Storage after ' + years + ' years'} value={fmtBytes140(finalStored)} sub={retention > 0 ? 'keeping ' + retention + ' years' : 'keeping everything'} />
      </div>
      <div className={tableWrap120}>
        <table className="w-full text-left text-sm">
          <thead><tr className={row120}>
            <th className={th120}>Year by year, with users growing {growth}% a year</th><th className={th120}>Daily users</th>
            <th className={th120}>Peak per second</th><th className={th120}>Peak bandwidth</th>
            <th className={th120}>Data out per month</th><th className={th120}>Storage</th>
          </tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.label} className={row120}>
              <td className={td120}><strong>{r.label}</strong></td><td className={td120}>{fmtInt140(r.users)}</td>
              <td className={td120}>{fmtRps140(r.peak)}</td><td className={td120}>{fmtRps140(r.bw)} Mbit/s</td>
              <td className={td120}>{fmtBytes140(r.data)}</td><td className={td120}>{r.storage}</td>
            </tr>))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Storage counts new data from today, so add what you already store. Sizes use decimal units (1 GB is 1,000 MB) and a month is 30.44 days. Bandwidth counts responses only: uploads, logs, backups and database indexes come on top, so leave headroom.</p>
      </>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {numField('Daily active users', 'dau')}
        {numField('Requests per user per day', 'actions', 'Page loads, API calls, messages: anything that hits your servers')}
        {numField('Peak-to-average factor', 'peak', 'Busiest hour against the daily average. 2 to 3 is typical, more for spiky apps.')}
        {numField('Reads for every write', 'reads', '10 means 10 reads for each request that saves data')}
        {numField('Average response size (KB)', 'payload')}
        {numField('Data saved per write (KB)', 'record', 'Row, document or file size')}
        {numField('Copies of each record', 'copies', 'Replicas and backups. 1 counts the raw data only.')}
        {numField('Keep data for (years)', 'retention', '0 keeps everything forever')}
        {numField('User growth per year (%)', 'growth')}
        {numField('Plan ahead (years, 1 to 10)', 'years')}
      </div>
      <div className="flex flex-wrap gap-2">
        {trafficOK ?         <CopyBtn text={copyText} label="Copy results" />
 : null}
        {Object.keys(TRAFFIC_EX140).map((name) => (
          <button key={name} type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt(TRAFFIC_EX140[name])}>{name}</button>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt(TRAFFIC_EX140['SaaS app'])}>Reset and forget my numbers</button>
      </div>
    </div>
  );
}

/* ---- Unit economics dashboard ---- */
const UNIT_EX140: Record<string, any> = {
  'B2B SaaS': { cur: 'USD', arpa: '99', margin: '80', churn: '2.5', cacMode: 'direct', cac: '900', spend: '45000', customers: '50' },
  'Mid-market, from spend': { cur: 'USD', arpa: '499', margin: '78', churn: '1.2', cacMode: 'spend', cac: '900', spend: '180000', customers: '30' },
  'Consumer app': { cur: 'USD', arpa: '9', margin: '70', churn: '6', cacMode: 'direct', cac: '25', spend: '45000', customers: '50' },
  'Leaky bucket': { cur: 'USD', arpa: '49', margin: '60', churn: '8', cacMode: 'direct', cac: '700', spend: '45000', customers: '50' },
};
function UnitEconTool140() {
  const [st, setSt] = useLocal120('zp-unit-econ-140', UNIT_EX140['B2B SaaS']);
  const set = (k: string, v: string) => setSt({ ...st, [k]: v });
  const cur = DEVREL_CURRENCY_SYMBOLS[st.cur] || '$';
  const arpa = decimal140(st.arpa), marginInput = decimal140(st.margin), churnInput = decimal140(st.churn);
  const customers = decimal140(st.customers), spend = decimal140(st.spend);
  const directCAC = decimal140(st.cac);
  const fromSpend = st.cacMode === 'spend';
  const missingCustomers = fromSpend && (customers === null || !Number.isSafeInteger(customers) || customers < 1);
  const margin = marginInput ?? 0, churn = churnInput ?? 0;
  const validCash = (n: number | null) => n !== null && n >= 0;
  const valid = validCash(arpa) && marginInput !== null && margin >= 0 && margin <= 100
    && churnInput !== null && churn >= 0 && churn <= 100 && !missingCustomers
    && (fromSpend ? validCash(spend) : validCash(directCAC));
  const cac = valid ? (fromSpend ? spend! / customers! : directCAC!) : 0;
  const gp = (arpa ?? 0) * (margin / 100);
  const lifetime = churn > 0 ? 100 / churn : null;
  const ltv = lifetime === null ? null : gp * lifetime;
  const ratio = cac > 0 && ltv !== null ? ltv / cac : null;
  const payback = cac === 0 ? 0 : gp > 0 ? cac / gp : null;
  const ltvText = ltv === null || !Number.isFinite(ltv) ? 'not estimable' : money120(cur, ltv);
  const ratioText = ratio === null || !Number.isFinite(ratio) ? 'not available' : ratio.toFixed(2) + ' : 1';
  const paybackText = payback === null || !Number.isFinite(payback) ? 'no payback' : Math.round(payback) + ' months';
  const rate = (ok: boolean, watch: boolean) => (ok ? 'Healthy' : watch ? 'Watch' : 'Problem');
  const ratings = [
    { name: 'LTV:CAC', yours: ratioText, rating: ratio === null ? 'Not available' : rate(ratio >= 3, ratio >= 1), rule: 'aim for 3:1 or more' },
    { name: 'CAC payback', yours: paybackText, rating: payback === null ? 'Problem' : rate(payback <= 12, payback <= 24), rule: 'aim for 12 months or less' },
    { name: 'Gross margin', yours: margin + '%', rating: rate(margin >= 70, margin >= 50), rule: '70% or more, under 50% is a problem' },
    { name: 'Monthly churn', yours: churn + '%', rating: rate(churn <= 2, churn <= 5), rule: '2% or less, over 5% is a problem' },
    { name: 'Gross profit per customer', yours: money120(cur, gp, 2) + ' a month', rating: rate(gp * 12 >= cac, gp * 24 >= cac), rule: '12 months of it covers CAC' },
    { name: 'LTV', yours: ltvText, rating: ltv === null || cac === 0 ? 'Not available' : rate(ltv >= 3 * cac, ltv >= cac), rule: 'at least 3 times CAC' },
    { name: 'CAC', yours: money120(cur, cac), rating: 'as entered', rule: fromSpend ? 'spend divided by new customers' : 'entered directly' },
    { name: 'Average lifetime', yours: lifetime === null ? 'not estimable' : Math.round(lifetime) + ' months', rating: '—', rule: '1 divided by monthly churn' },
  ];
  const core = ratings.slice(0, 4);
  const worst = core.some((r) => r.rating === 'Problem') ? 'Problem' : core.some((r) => r.rating === 'Not available')
    ? 'Incomplete estimate' : core.some((r) => r.rating === 'Watch') ? 'Watch it' : 'Healthy';
  const summary = 'Gross profit per customer: ' + money120(cur, gp, 2) + ' per month. ' +
    (churn === 0 ? 'Lifetime value is not estimable at 0% measured churn. ' : '') +
    (cac === 0 ? 'When acquisition cost is zero, LTV:CAC is not applicable. ' : '') +
    'Acquisition cost: ' + money120(cur, cac) + '; payback: ' + paybackText + '.';
  const copyText = 'Unit economics: ' + worst + '\nLTV ' + ltvText +
    ', LTV:CAC ' + ratioText + ', CAC payback ' + paybackText + ', gross margin ' + margin +
    '%, monthly churn ' + churn + '%.\n' + summary;
  const unitOK = valid && [gp, gp * 12, cac, cac * 3, ltv ?? 0, ratio ?? 0, payback ?? 0].every(Number.isFinite);
  const numField = (label: string, key: string, hint?: string) => (
    <Field label={label}>
      <input className={inputCls} inputMode="decimal" value={st[key] ?? ''} aria-label={label} onChange={(e) => set(key, e.target.value)} />
      {hint ? <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{hint}</span> : null}
    </Field>
  );
  return (
    <div className="space-y-4">
      <p className="text-sm">Are you making money on each customer? Enter four numbers and see LTV, LTV:CAC, payback and margin side by side, each rated against the usual rules of thumb.</p>
      {!unitOK ? <p className="text-sm" role="alert">{missingCustomers
        ? 'Enter at least one new customer from the same period as the spend to compute acquisition cost.'
        : 'Enter nonnegative amounts and gross margin and churn from 0% through 100%.'}</p> : <>
      <p className="text-sm" role="status"><strong>{worst} — customer lifetime value (LTV) {ltvText}.</strong> {summary}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat120 label="LTV:CAC" value={ratioText} sub={ratings[0].rating + ': aim for 3:1 or more'} />
        <Stat120 label="CAC payback" value={paybackText} sub={ratings[1].rating + ': aim for 12 months or less'} />
        <Stat120 label="Gross margin" value={margin + '%'} sub={ratings[2].rating + ': aim for 70% or more'} />
        <Stat120 label="Gross profit per customer" value={money120(cur, gp, 2) + ' a month'} sub={ratings[4].rating + ': a year of it covers CAC'} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat120 label="Cost to win (CAC)" value={money120(cur, cac)} />
        <Stat120 label="Gross profit in a year" value={money120(cur, gp * 12)} />
        <Stat120 label="LTV needed for 3:1" value={money120(cur, cac * 3)} />
        <Stat120 label="Your LTV" value={ltvText} />
      </div>
      <div className={tableWrap120}>
        <table className="w-full text-left text-sm">
          <thead><tr className={row120}><th className={th120}>Scorecard</th><th className={th120}>Yours</th><th className={th120}>Rating</th><th className={th120}>Rule of thumb</th></tr></thead>
          <tbody>{ratings.map((r) => (
            <tr key={r.name} className={row120}>
              <td className={td120}><strong>{r.name}</strong></td><td className={td120}>{r.yours}</td>
              <td className={td120}>{r.rating}</td><td className={td120}>{r.rule}</td>
            </tr>))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Ratings use commonly cited rules of thumb for subscription software, not laws: bigger deals often justify paybacks up to 24 months, and an LTV:CAC far above 5:1 can mean you are spending too little on growth. LTV is gross profit, not revenue: ARPA x gross margin / monthly churn. Payback is CAC / monthly gross profit per customer. An estimate, not financial advice.</p>
      </>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Currency">
          <select className={inputCls} value={st.cur} aria-label="Currency" onChange={(e) => set('cur', e.target.value)}>
            <option value="USD">USD $</option><option value="EUR">EUR €</option><option value="GBP">GBP £</option>
          </select>
        </Field>
        {numField('Average revenue per account (ARPA)', 'arpa', 'Per month, per paying customer')}
        {numField('Gross margin (%)', 'margin', 'Revenue left after hosting, support and payment fees')}
        {numField('Monthly churn (%)', 'churn', 'Share of customers who cancel each month')}
        <Field label="Customer acquisition cost (CAC)">
          <select className={inputCls} value={st.cacMode} aria-label="CAC mode" onChange={(e) => set('cacMode', e.target.value)}>
            <option value="direct">I know my CAC</option><option value="spend">Work it out from spend</option>
          </select>
        </Field>
        {st.cacMode === 'spend' ? numField('Sales and marketing spend', 'spend') : numField('CAC', 'cac', 'What it costs to win one new customer')}
        {st.cacMode === 'spend' ? numField('New customers won', 'customers', 'In the same period as the spend') : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {unitOK ?         <CopyBtn text={copyText} label="Copy results" />
 : null}
        {Object.keys(UNIT_EX140).map((name) => (
          <button key={name} type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt(UNIT_EX140[name])}>{name}</button>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt(UNIT_EX140['B2B SaaS'])}>Reset and forget my numbers</button>
      </div>
    </div>
  );
}

/* ---- Uptime and SLA calculator ---- */
const fmtDur140 = (sec: number) => {
  sec = Math.round(sec);
  if (sec < 60) return sec + ' sec';
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (d > 0) return d + ' d' + (h ? ' ' + h + ' h' : '');
  if (h > 0) return h + ' h' + (m ? ' ' + m + ' min' : '');
  return m + ' min' + (s ? ' ' + s + ' sec' : '');
};
function UptimeTool140() {
  const [st, setSt] = useLocal120('zp-uptime-140', { sla: '99.9' });
  const sla = decimal140(st.sla) ?? -1;
  const slaOK = sla >= 0 && sla <= 100;
  const down = 1 - sla / 100;
  const yearDays = 365.2425;
  const periods: [string, number][] = [
    ['Day', 1], ['Week', 7], ['Month', yearDays / 12], ['Quarter', yearDays / 4], ['Year', yearDays],
  ];
  const monthDown = (yearDays / 12) * 86400 * down, yearDown = yearDays * 86400 * down, dayDown = 86400 * down;
  const summary = sla + '% uptime allows ' + fmtDur140(yearDown) + ' of downtime a year, or ' + fmtDur140(dayDown) + ' a day.';
  const copyText = 'Allowed downtime at ' + sla + '% uptime\n' +
    periods.map(([n, d]) => n + ': ' + fmtDur140(d * 86400 * down)).join('\n');
  return (
    <div className="space-y-4">
      <p className="text-sm">What does 99.9% uptime really allow? Enter any target to see the downtime you can afford per day, month and year.</p>
      {!slaOK ? <p role="alert" className="text-sm">Enter an uptime percentage from 0 to 100.</p> : <>
      <p className="text-sm" role="status"><strong>Allowed downtime per month: {fmtDur140(monthDown)}.</strong> {summary}</p>
      <div className={tableWrap120}>
        <table className="w-full text-left text-sm">
          <thead><tr className={row120}><th className={th120}>Allowed downtime</th><th className={th120}>Downtime</th><th className={th120}>Uptime</th></tr></thead>
          <tbody>{periods.map(([n, d]) => (
            <tr key={n} className={row120}>
              <td className={td120}><strong>{n}</strong></td>
              <td className={td120}>{fmtDur140(d * 86400 * down)}</td>
              <td className={td120}>{fmtDur140(d * 86400 * (1 - down))}</td>
            </tr>))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">A month is the average Gregorian month (30.44 days). Many SLAs measure each calendar month instead, which gives slightly less downtime in February. Each extra nine cuts the allowed downtime by ten.</p>
      </>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Uptime percentage">
          <input className={inputCls} inputMode="decimal" value={st.sla} aria-label="Uptime percentage"
            onChange={(e) => setSt({ sla: e.target.value })} />
          <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Like 99.9 or 99.95</span>
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        {slaOK ?         <CopyBtn text={copyText} label="Copy results" />
 : null}
        {['99.9', '99.95', '99.99', '99.999'].map((v) => (
          <button key={v} type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt({ sla: v })}>{v}%</button>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt({ sla: '99.9' })}>Reset and forget my numbers</button>
      </div>
    </div>
  );
}

/* ---- Usage-based pricing simulator ---- */
const USAGE_CUSTOMERS140 = [
  'Paperkite Analytics, 4, 1200000', 'Copperline Studio, 12, 85000', 'Fieldnote Health, 30, 2400000',
  'Hollow Oak Games, 3, 4800000', 'Brightwater Legal, 18, 40000', 'Tandem Freight, 25, 650000',
  'Mossgrove Labs, 2, 15000', 'Quarry Lane Finance, 40, 900000', 'Pebble and Twine, 5, 220000',
  'Lanternfish Media, 8, 3100000', 'Saltbox Retail, 15, 300000', 'Wrenfield Robotics, 6, 7500000',
  'Kiteline Tutors, 10, 60000', 'Amberleaf Clinics, 22, 480000', 'Driftwood Apps, 1, 95000',
  'Ironbark Logistics, 35, 1800000', 'Velvet Moth Design, 4, 30000', 'Granary Foods, 9, 140000',
  'Bluefern Software, 14, 2000000', 'Cobalt Owl Security, 7, 10500000',
].join('\n');
const USAGE_EX140: Record<string, any> = {
  'API product': {
    cur: 'USD', unit: 'API calls', per: '1000', today: 'seat', compare: 'graduated', seatPrice: '29',
    tiers: [{ limit: '100000', price: '0.5' }, { limit: '1000000', price: '0.35' }, { limit: '10000000', price: '0.2' }, { limit: '', price: '0.12' }],
    flatFee: '149', flatIncluded: '500000', flatOverage: '0.15', customers: USAGE_CUSTOMERS140, example: '',
  },
  'Analytics SaaS': {
    cur: 'USD', unit: 'events', per: '1000', today: 'seat', compare: 'graduated', seatPrice: '49',
    tiers: [{ limit: '50000', price: '1.2' }, { limit: '500000', price: '0.8' }, { limit: '', price: '0.4' }],
    flatFee: '299', flatIncluded: '250000', flatOverage: '0.6', customers: USAGE_CUSTOMERS140, example: '',
  },
};
const USAGE_MODELS140: Record<string, string> = {
  seat: 'Per seat', graduated: 'Graduated tiers', volume: 'Volume tiers', flat: 'Flat fee + overage',
};
function UsagePricingTool140() {
  const [st, setSt] = useLocal120('zp-usage-pricing-140', USAGE_EX140['API product']);
  const set = (k: string, v: any) => setSt({ ...st, [k]: v });
  const cur = DEVREL_CURRENCY_SYMBOLS[st.cur] || '$';
  const per = Math.max(1, num120(st.per, 1000));
  const unit = String(st.unit || 'units');
  const rawTiers: Array<{limit: unknown; price: unknown}> = Array.isArray(st.tiers) ? st.tiers : [];
  const parsedTiers = rawTiers.map((t) => {
    const limit = String(t.limit ?? '').trim();
    return { limit: limit === '' ? Infinity : decimal140(limit) ?? NaN, price: decimal140(t.price) ?? NaN };
  });
  const tiersOK = parsedTiers.length > 0 &&
    parsedTiers.every((t, i) => Number.isFinite(t.price) && t.price >= 0 &&
      (i === parsedTiers.length - 1 ? t.limit === Infinity : Number.isFinite(t.limit) && t.limit > 0) &&
      (i === 0 || t.limit > parsedTiers[i - 1].limit));
  // Keep the editor mounted and never expose bills for the fallback table.
  const tiers = tiersOK ? parsedTiers : [{limit: Infinity, price: 0}];
  const seatPrice = Math.max(0, num120(st.seatPrice));
  const flatFee = Math.max(0, num120(st.flatFee)), flatIncluded = Math.max(0, num120(st.flatIncluded));
  const flatOverage = Math.max(0, num120(st.flatOverage));
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const graduatedBill = (usage: number) => {
    let bill = 0, prev = 0;
    for (const t of tiers) {
      const inTier = Math.max(0, Math.min(usage, t.limit) - prev);
      bill += (inTier / per) * t.price;
      prev = t.limit;
      if (usage <= t.limit) break;
    }
    return round2(bill);
  };
  const volumeTier = (usage: number) => tiers.find((t: any) => usage <= t.limit) || tiers[tiers.length - 1];
  const billFor = (model: string, seats: number, usage: number) => {
    if (model === 'seat') return round2(seats * seatPrice);
    if (model === 'graduated') return graduatedBill(usage);
    if (model === 'volume') return round2((usage / per) * volumeTier(usage).price);
    return round2(flatFee + (Math.max(0, usage - flatIncluded) / per) * flatOverage);
  };
  const rejected: number[] = [];
  const customers: {name: string; seats: number; usage: number; line: number; bills: Record<string, number>}[] = [];
  String(st.customers || '').split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const fields = pricingFields140(line);
    if (i === 0 && fields && /^(name|customer)$/i.test(fields[0]) && /^seats?$/i.test(fields[1])) return;
    const seats = decimal140(fields?.[1]), usage = decimal140(fields?.[2]);
    if (!fields?.[0] || seats === null || !Number.isSafeInteger(seats) || seats < 0 ||
        usage === null || usage < 0) { rejected.push(i + 1); return; }
    const bills = Object.fromEntries(Object.keys(USAGE_MODELS140).map((m) => [m, billFor(m, seats, usage)]));
    if (!Object.values(bills).every(Number.isFinite)) { rejected.push(i + 1); return; }
    customers.push({ name: fields[0], seats, usage, line: i + 1, bills });
  });
  const pricingOK = tiersOK && customers.length > 0 && rejected.length === 0;
  const today = USAGE_MODELS140[st.today] ? st.today : 'seat';
  const compare = USAGE_MODELS140[st.compare] && st.compare !== today ? st.compare : (today === 'graduated' ? 'volume' : 'graduated');
  const totals: Record<string, number> = {};
  for (const m of Object.keys(USAGE_MODELS140)) totals[m] = round2(customers.reduce((a, c) => a + c.bills[m], 0));
  const diff = round2(totals[compare] - totals[today]);
  const diffPct = totals[today] > 0 ? (diff / totals[today]) * 100 : 0;
  const changes = customers.map((c) => ({ ...c, change: round2(c.bills[compare] - c.bills[today]) }))
    .sort((a, b) => b.change - a.change);
  const payMore = changes.filter((c) => c.change > 0), payLess = changes.filter((c) => c.change < 0);
  const biggestUp = payMore[0], biggestDown = payLess[payLess.length - 1];
  const median = (vals: number[]) => {
    const s = [...vals].sort((a, b) => a - b);
    return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
  };
  const spread = Object.keys(USAGE_MODELS140).map((m) => {
    const bills = customers.map((c) => c.bills[m]);
    const top3 = [...bills].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
    return {
      model: m, revenue: totals[m],
      more: m === today ? null : customers.filter((c) => c.bills[m] > c.bills[today]).length,
      less: m === today ? null : customers.filter((c) => c.bills[m] < c.bills[today]).length,
      low: bills.length ? Math.min(...bills) : 0, med: median(bills), high: bills.length ? Math.max(...bills) : 0,
      top3: totals[m] > 0 ? Math.round((top3 / totals[m]) * 100) : 0,
    };
  });
  const medianUsage = median(customers.map((c) => c.usage));
  const exampleUsage = st.example === '' || st.example == null ? medianUsage : Math.max(0, num120(st.example));
  const exTier = volumeTier(exampleUsage);
  const exTierIdx = tiers.indexOf(exTier) + 1;
  const gradParts: string[] = [];
  { let prev = 0;
    for (const t of tiers) {
      const inTier = Math.max(0, Math.min(exampleUsage, t.limit) - prev);
      if (inTier > 0) gradParts.push(fmtInt140(inTier) + ' ' + unit + ' at ' + money120(cur, t.price, 2) + ' per ' + fmtInt140(per) + ' ' + unit + ' = ' + money120(cur, (inTier / per) * t.price, 2));
      prev = t.limit;
      if (exampleUsage <= t.limit) break;
    } }
  const cliffLimit = tiers.find((t: any) => Number.isFinite(t.limit))?.limit;
  const summary = 'With ' + USAGE_MODELS140[compare].toLowerCase() + ' the same ' + customers.length +
    ' customers would pay ' + money120(cur, totals[compare], 2) + ' a month, ' +
    (diff >= 0 ? '+' : '') + diffPct.toFixed(1) + '% (' + (diff >= 0 ? '+' : '-') + money120(cur, Math.abs(diff), 2) +
    ') against ' + money120(cur, totals[today], 2) + ' with ' + USAGE_MODELS140[today].toLowerCase() + ' today. ' +
    payMore.length + ' would pay more, ' + payLess.length + ' less.' +
    (biggestUp ? ' Biggest increase: ' + biggestUp.name + ', ' + money120(cur, biggestUp.change, 2) + ' more.' : '') +
    (biggestDown ? ' Biggest cut: ' + biggestDown.name + ', ' + money120(cur, Math.abs(biggestDown.change), 2) + ' less.' : '');
  const csv = ['Customer', 'Seats', 'Usage (' + unit + ')', ...Object.values(USAGE_MODELS140),
    'Change (' + USAGE_MODELS140[compare] + ' vs ' + USAGE_MODELS140[today] + ')'].map(csvCell140).join(',') + '\n' +
    customers.map((c) => [csvCell140(c.name), c.seats, c.usage, c.bills.seat.toFixed(2), c.bills.graduated.toFixed(2),
      c.bills.volume.toFixed(2), c.bills.flat.toFixed(2), round2(c.bills[compare] - c.bills[today]).toFixed(2)].join(',')).join('\n');
  const setTier = (i: number, k: string, v: string) => {
    const raw = (Array.isArray(st.tiers) ? st.tiers : []).map((t: any, j: number) => (j === i ? { ...t, [k]: v } : t));
    set('tiers', raw);
  };
  const numField = (label: string, key: string) => (
    <Field label={label}>
      <input className={inputCls} inputMode="decimal" value={st[key] ?? ''} aria-label={label} onChange={(e) => set(key, e.target.value)} />
    </Field>
  );
  return (
    <div className="space-y-4">
      <p className="text-sm">Price the same customers four ways, per seat, graduated tiers, volume tiers or a flat fee with overage, and see each bill, the revenue and who would pay more or less than today.</p>
      {pricingOK ? <p className="text-sm" role="status"><strong>Monthly revenue with {USAGE_MODELS140[compare].toLowerCase()}: {money120(cur, totals[compare], 2)}.</strong> {summary}</p> : null}
      {!tiersOK ? <p className="text-sm" role="alert">Use increasing tier limits and valid rates. Leave the last tier limit blank for unlimited usage.</p> : null}
      {rejected.length > 0 ? <p className="text-sm" role="alert">Fix customer {rejected.length === 1 ? 'line ' : 'lines '}{rejected.slice(0, 8).join(', ')}{rejected.length > 8 ? ' and ' + (rejected.length - 8) + ' more' : ''}: enter a name, whole seats and nonnegative usage.</p> : null}
      {rejected.length === 0 && !customers.length ? <p className="text-sm">Add a customer to calculate a bill.</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Model to compare with today">
          <select className={inputCls} value={compare} aria-label="Model to compare with today" onChange={(e) => set('compare', e.target.value)}>
            {Object.keys(USAGE_MODELS140).filter((m) => m !== today).map((m) => <option key={m} value={m}>{USAGE_MODELS140[m]}</option>)}
          </select>
        </Field>
        <Field label="Today you charge">
          <select className={inputCls} value={today} aria-label="Today you charge" onChange={(e) => set('today', e.target.value)}>
            {Object.keys(USAGE_MODELS140).map((m) => <option key={m} value={m}>{USAGE_MODELS140[m]}</option>)}
          </select>
        </Field>
      </div>
      {pricingOK ? <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Object.keys(USAGE_MODELS140).map((m) => (
          <Stat120 key={m} label={USAGE_MODELS140[m] + (m === today ? ' (today)' : '')} value={money120(cur, totals[m], 2)}
            sub={m === today ? 'charged today' : ((totals[m] - totals[today]) >= 0 ? '+' : '') +
              (totals[today] > 0 ? (((totals[m] - totals[today]) / totals[today]) * 100).toFixed(1) : '0') + '%, ' +
              customers.filter((c) => c.bills[m] > c.bills[today]).length + ' pay more'} />
        ))}
      </div>
      <div className={tableWrap120}>
        <table className="w-full text-left text-sm">
          <thead><tr className={row120}><th className={th120}>The spread of bills under each model</th><th className={th120}>Revenue</th><th className={th120}>Pay more</th><th className={th120}>Pay less</th><th className={th120}>Lowest bill</th><th className={th120}>Median bill</th><th className={th120}>Highest bill</th><th className={th120}>Top 3 share</th></tr></thead>
          <tbody>{spread.map((r) => (
            <tr key={r.model} className={row120}>
              <td className={td120}><strong>{USAGE_MODELS140[r.model]}{r.model === today ? ' (today)' : ''}</strong></td>
              <td className={td120}>{money120(cur, r.revenue, 2)}</td>
              <td className={td120}>{r.more == null ? '—' : r.more}</td><td className={td120}>{r.less == null ? '—' : r.less}</td>
              <td className={td120}>{money120(cur, r.low, 2)}</td><td className={td120}>{money120(cur, r.med, 2)}</td>
              <td className={td120}>{money120(cur, r.high, 2)}</td><td className={td120}>{r.top3}%</td>
            </tr>))}
          </tbody>
        </table>
      </div>
      <div className={tableWrap120}>
        <table className="w-full text-left text-sm">
          <thead><tr className={row120}><th className={th120}>Who pays more or less with {USAGE_MODELS140[compare].toLowerCase()}</th><th className={th120}>Change vs {USAGE_MODELS140[today].toLowerCase()}</th></tr></thead>
          <tbody>{changes.map((c) => (
            <tr key={c.line} className={row120}>
              <td className={td120}><strong>{c.name}</strong></td>
              <td className={td120}>{c.change >= 0 ? '+' : '-'}{money120(cur, Math.abs(c.change), 2)}
                {c.bills[today] > 0 ? ' (' + (c.change >= 0 ? '+' : '') + ((c.change / c.bills[today]) * 100).toFixed(1) + '%)' : ''}</td>
            </tr>))}
          </tbody>
        </table>
      </div>
      <div className={tableWrap120}>
        <table className="w-full text-left text-sm">
          <thead><tr className={row120}><th className={th120}>Every customer, monthly bill</th><th className={th120}>Seats</th><th className={th120}>Usage ({unit})</th>
            {Object.keys(USAGE_MODELS140).map((m) => <th key={m} className={th120}>{USAGE_MODELS140[m]}{m === today ? ' (today)' : ''}</th>)}
            <th className={th120}>Change</th></tr></thead>
          <tbody>{customers.map((c) => (
            <tr key={c.line} className={row120}>
              <td className={td120}><strong>{c.name}</strong></td><td className={td120}>{c.seats}</td>
              <td className={td120}>{fmtInt140(c.usage)}</td>
              {Object.keys(USAGE_MODELS140).map((m) => <td key={m} className={td120}>{money120(cur, c.bills[m], 2)}</td>)}
              <td className={td120}>{round2(c.bills[compare] - c.bills[today]) >= 0 ? '+' : '-'}{money120(cur, Math.abs(round2(c.bills[compare] - c.bills[today])), 2)}</td>
            </tr>))}
          </tbody>
        </table>
      </div>
      <div className="space-y-2 text-sm">
        <p><strong>Graduated or volume?</strong> Both use the same tiers. Graduated charges each unit at the price of the tier it falls in, like tax brackets. Volume finds the one tier the whole month's usage lands in and charges every unit at that price.</p>
        <p>Example usage {fmtInt140(exampleUsage)} {unit}{st.example ? '' : ' (the median customer)'} — graduated: <strong>{money120(cur, graduatedBill(exampleUsage), 2)}</strong> ({gradParts.join('; ')}). Volume: <strong>{money120(cur, billFor('volume', 0, exampleUsage), 2)}</strong> ({fmtInt140(exampleUsage)} {unit} land in tier {exTierIdx}, so all of them cost {money120(cur, exTier.price, 2)} per {fmtInt140(per)} {unit}).</p>
        {cliffLimit ? <p>Watch the cliff with volume: {fmtInt140(cliffLimit)} {unit} cost {money120(cur, billFor('volume', 0, cliffLimit), 2)}, but {fmtInt140(cliffLimit + per)} cost {money120(cur, billFor('volume', 0, cliffLimit + per), 2)}, because crossing a limit lowers the price of every unit. Graduated has no cliff: {money120(cur, graduatedBill(cliffLimit), 2)} then {money120(cur, graduatedBill(cliffLimit + per), 2)}.</p> : null}
        <p>Flat fee + overage charges {money120(cur, flatFee, 2)} a month with {fmtInt140(flatIncluded)} {unit} included, then {money120(cur, flatOverage, 2)} per {fmtInt140(per)} {unit} for the rest. Per seat ignores usage: {money120(cur, seatPrice, 2)} for each seat.</p>
        <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">How it counts: every bill is one month, worked out from the seats and usage you list, and rounded to the cent. Tier limits include the number itself and the last tier has no upper limit. It assumes customers keep the same usage and seats after a price change, and leaves out discounts, minimums, annual plans and taxes. Estimate, not financial advice.</p>
      </div>
      </> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Currency">
          <select className={inputCls} value={st.cur} aria-label="Currency" onChange={(e) => set('cur', e.target.value)}>
            <option value="USD">USD $</option><option value="EUR">EUR €</option><option value="GBP">GBP £</option>
          </select>
        </Field>
        <Field label="Usage unit">
          <input className={inputCls} value={st.unit ?? ''} aria-label="Usage unit" onChange={(e) => set('unit', e.target.value)} />
        </Field>
        <Field label="Prices are per">
          <select className={inputCls} value={String(per)} aria-label="Prices are per" onChange={(e) => set('per', e.target.value)}>
            <option value="1">1 unit</option><option value="1000">1,000 units</option><option value="1000000">1,000,000 units</option>
          </select>
        </Field>
        {numField('Price per seat, per month', 'seatPrice')}
        {numField('Flat monthly fee', 'flatFee')}
        {numField('Included ' + unit, 'flatIncluded')}
        {numField('Overage per ' + fmtInt140(per) + ' ' + unit, 'flatOverage')}
        <Field label="Example usage">
          <input className={inputCls} inputMode="decimal" value={st.example ?? ''} aria-label="Example usage" onChange={(e) => set('example', e.target.value)} />
          <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Blank uses the median customer: {fmtInt140(medianUsage)} {unit}</span>
        </Field>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold">Usage tiers — used by both graduated and volume. Leave the last limit blank for no limit.</p>
        {(Array.isArray(st.tiers) ? st.tiers : []).map((t: any, i: number) => (
          <div key={i} className="grid grid-cols-2 items-center gap-2 sm:grid-cols-3">
            <input className={inputCls} inputMode="decimal" value={t.limit ?? ''} aria-label={'Tier ' + (i + 1) + ' limit'}
              placeholder={'Up to (' + unit + ')'} onChange={(e) => setTier(i, 'limit', e.target.value)} />
            <input className={inputCls} inputMode="decimal" value={t.price ?? ''} aria-label={'Tier ' + (i + 1) + ' price'}
              placeholder={'Price per ' + fmtInt140(per) + ' ' + unit} onChange={(e) => setTier(i, 'price', e.target.value)} />
            <button type="button" className="btn-secondary min-h-[44px]" aria-label={'Remove tier ' + (i + 1)}
              onClick={() => set('tiers', st.tiers.filter((_: any, j: number) => j !== i))}>Remove tier</button>
          </div>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]"
          onClick={() => set('tiers', [...(st.tiers || []), { limit: '', price: '0.1' }])}>Add tier</button>
      </div>
      <Field label="Customers">
        <textarea className={inputCls} rows={10} value={st.customers ?? ''} aria-label="Customers"
          onChange={(e) => set('customers', e.target.value)} />
        <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">One per line: name, seats, {unit} per month. Paste comma-separated, semicolon-separated or tab-separated rows. Quote names containing the separator. {customers.length} valid customer rows.</span>
      </Field>
      <div className="flex flex-wrap gap-2">
        {pricingOK ? <>
          <CopyBtn text={summary} label="Copy summary" />
          <DlBtn text={csv} filename="usage-pricing-bills.csv" label="Download CSV" type="text/csv" />
        </> : null}
        {Object.keys(USAGE_EX140).map((name) => (
          <button key={name} type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt(USAGE_EX140[name])}>{name}</button>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt(USAGE_EX140['API product'])}>Reset and forget my pricing</button>
      </div>
    </div>
  );
}

/* ---- User persona builder ---- */
const PERSONA_COLORS140 = ['#2b8bf2', '#7c5cff', '#0e9f6e', '#e8590c', '#d6336c', '#0b7285', '#5f3dc4', '#a61e4d'];
const blankPersona140 = () => ({
  name: '', role: '', company: '', size: '', quote: '', goals: '', frustrations: '', jobs: '',
  channels: '', tools: '', buying: 'Decides and pays', budget: '', color: PERSONA_COLORS140[0], photo: '',
});
const PERSONA_EX140: Record<string, any> = {
  'Scheduling app': {
    product: 'Cafe scheduling app', selected: 0,
    personas: [
      {
        name: 'Maya Reyes', role: 'Owner-operator', company: 'Independent cafe group', size: '3 sites, 28 staff',
        quote: "I don't need an HR suite. I need my Sunday nights back.",
        goals: "Publish next week's rota before Sunday evening\nKeep labour cost in line with forecast sales\nStop being the only person who can fill a gap",
        frustrations: 'Shift swaps get lost in the staff group chat\nOnly sees overtime when payroll runs\nEvery scheduling tool she tried was built for chains with an HR team',
        jobs: 'When a barista calls in sick at 6am, find cover in minutes without phoning everyone\nBefore payroll, check the hours worked against the rota',
        channels: "Facebook groups for cafe owners\nHer coffee roaster's sales rep\nOther owners she meets at trade shows",
        tools: "A shared spreadsheet for the rota\nWhatsApp group with all staff\nThe till's sales reports",
        buying: 'Decides and pays', budget: 'Up to $30 a month per site, on the business card',
        color: PERSONA_COLORS140[0], photo: '',
      },
      {
        name: 'Leo Martins', role: 'Shift manager', company: 'Independent cafe group', size: '1 site, 9 staff on his shifts',
        quote: 'If the rota is wrong, I hear about it from everyone before I have had coffee.',
        goals: 'See who is on today without opening three chats\nSwap a shift without phoning the owner\nKnow his hours before payroll, not after',
        frustrations: 'Rota changes land in a group chat he cannot search\nTime off requests arrive on paper and get lost\nHe rebuilds the same week from scratch every Sunday',
        jobs: 'When someone asks for a day off, check cover before saying yes\nAt the end of a shift, hand over notes the next manager will actually read',
        channels: 'Other shift managers he knows\nInstagram and TikTok for hospitality tips',
        tools: 'WhatsApp group with all staff\nA printed rota pinned by the till\nNotes app on his phone',
        buying: 'Recommends, someone else signs', budget: 'No budget of his own; Maya signs off',
        color: PERSONA_COLORS140[2], photo: '',
      },
    ],
  },
  'Developer tool': {
    product: 'API monitoring tool', selected: 0,
    personas: [
      {
        name: 'Priya Nair', role: 'Platform engineer', company: 'Fintech scale-up', size: '120 engineers',
        quote: 'I do not want another dashboard. I want the page to tell me which deploy broke it.',
        goals: 'Catch a bad deploy before customers do\nCut alert noise so on-call stays sane\nProve uptime to enterprise buyers',
        frustrations: 'Alerts fire without the commit that caused them\nStatus page updates are manual and late\nEvery tool prices per seat, so nobody shares logins',
        jobs: 'When error rates spike after a deploy, roll back in one click\nBefore a sales call, pull a 90-day uptime report',
        channels: 'Hacker News and engineering blogs\nLocal platform-engineering meetup',
        tools: 'Grafana dashboards\nPagerDuty\nA status page nobody updates',
        buying: 'Recommends, someone else signs', budget: 'Can trial free; VP Engineering signs above $500 a month',
        color: PERSONA_COLORS140[1], photo: '',
      },
    ],
  },
  Blank: { product: '', selected: 0, personas: [blankPersona140()] },
};
const initials140 = (name: string) =>
  String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('') || '?';
function personaMd140(p: any) {
  const sec = (title: string, body: string) => {
    const items = lines120(body);
    return items.length ? '\n### ' + title + '\n' + items.map((x) => '- ' + x).join('\n') + '\n' : '';
  };
  return '## ' + (p.name || 'Unnamed persona') + '\n' +
    [p.role, p.company ? p.company + (p.size ? ' (' + p.size + ')' : '') : ''].filter(Boolean).join(', ') + '\n' +
    (p.quote ? '\n> ' + p.quote + '\n' : '') +
    sec('Goals', p.goals) + sec('Frustrations', p.frustrations) + sec('Jobs to be done', p.jobs) +
    sec('Where they look for tools', p.channels) + sec('Tools they use', p.tools) +
    '\n### Buying power\n- ' + p.buying + (p.budget ? '\n- ' + p.budget : '') + '\n';
}
function PersonaTool140() {
  const [st, setSt] = useLocal120('zp-persona-140', PERSONA_EX140['Scheduling app']);
  const [exportError, setExportError] = useState('');
  const personas: any[] = Array.isArray(st.personas) && st.personas.length ? st.personas : [blankPersona140()];
  const sel = Math.min(personas.length - 1, Math.max(0, num120(st.selected)));
  const p = { ...blankPersona140(), ...personas[sel] };
  const setPersona = (k: string, v: string) =>
    setSt({ ...st, personas: personas.map((x, i) => (i === sel ? { ...x, [k]: v } : x)) });
  const allMd = '# ' + (st.product || 'User personas') + '\n\n' + personas.map(personaMd140).join('\n');
  const onPhoto = (file: File | undefined) => {
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 240; c.height = 240;
      const ctx = c.getContext('2d'); if (!ctx) return;
      const side = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 240, 240);
      setPersona('photo', c.toDataURL('image/jpeg', 0.85));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  };
  const downloadPng = async () => {
    setExportError('');
    const W = 1200, pad = 64;
    const sections: [string, string[]][] = [
      ['Goals', lines120(p.goals)], ['Frustrations', lines120(p.frustrations)],
      ['Jobs to be done', lines120(p.jobs)], ['Where they look for tools', lines120(p.channels)],
      ['Tools they use', lines120(p.tools)],
      ['Buying power', [p.buying, p.budget].filter(Boolean)],
    ].filter(([, items]) => items.length) as [string, string[]][];
    const meas = document.createElement('canvas').getContext('2d');
    if (!meas) return;
    const wrap = (text: string, font: string, maxW: number) => {
      meas.font = font;
      const out: string[] = []; let line = '';
      for (const word of text.split(/\s+/)) {
        const trial = line ? line + ' ' + word : word;
        if (meas.measureText(trial).width > maxW && line) { out.push(line); line = word; } else line = trial;
        if (meas.measureText(line).width <= maxW) continue;
        let piece = '';
        for (const ch of line) {
          if (piece && meas.measureText(piece + ch).width > maxW) { out.push(piece); piece = ''; }
          piece += ch;
        }
        line = piece;
      }
      if (line) out.push(line);
      return out;
    };
    const titleFont = 'bold 52px system-ui, sans-serif';
    const subFont = '32px system-ui, sans-serif';
    const headerWidth = W - 2 * pad - 150;
    const names = wrap(p.name || 'Unnamed persona', titleFont, headerWidth);
    const role = [p.role, p.company ? p.company + (p.size ? ' (' + p.size + ')' : '') : ''].filter(Boolean).join(', ');
    const roles = wrap(role, subFont, headerWidth);
    const headerHeight = Math.max(150, 40 + names.length * 64 + roles.length * 42);
    let height = pad + headerHeight + 20;
    if (p.quote) height += wrap('“' + p.quote + '”', 'italic 34px system-ui, sans-serif', W - pad * 2).length * 46 + 30;
    for (const [, items] of sections) {
      height += 54;
      for (const item of items) height += wrap('• ' + item, '30px system-ui, sans-serif', W - pad * 2).length * 42 + 8;
      height += 18;
    }
    height += pad;
    if (height > 16000) {
      setExportError('This card is too tall for a reliable PNG export. Shorten the card or download the full Markdown.');
      return;
    }
    const c = document.createElement('canvas'); c.width = W; c.height = height;
    const ctx = c.getContext('2d'); if (!ctx) return;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, height);
    ctx.fillStyle = p.color || PERSONA_COLORS140[0]; ctx.fillRect(0, 0, W, 16);
    let y = pad + 20;
    if (p.photo) {
      const img = new Image();
      await new Promise((res) => { img.onload = res; img.onerror = res; img.src = p.photo; });
      ctx.save(); ctx.beginPath(); ctx.arc(pad + 60, y + 40, 60, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(img, pad, y - 20, 120, 120); ctx.restore();
    } else {
      ctx.fillStyle = p.color || PERSONA_COLORS140[0];
      ctx.beginPath(); ctx.arc(pad + 60, y + 40, 60, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 48px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(initials140(p.name), pad + 60, y + 58); ctx.textAlign = 'left';
    }
    ctx.fillStyle = '#14161c'; ctx.font = titleFont;
    for (const [i, name] of names.entries()) ctx.fillText(name, pad + 150, y + 40 + i * 64);
    ctx.fillStyle = '#4b505c'; ctx.font = subFont;
    for (const [i, part] of roles.entries()) ctx.fillText(part, pad + 150, y + 26 + names.length * 64 + i * 42);
    y += headerHeight;
    if (p.quote) {
      ctx.fillStyle = '#14161c'; ctx.font = 'italic 34px system-ui, sans-serif';
      for (const line of wrap('“' + p.quote + '”', ctx.font, W - pad * 2)) { ctx.fillText(line, pad, y); y += 46; }
      y += 30;
    }
    for (const [title, items] of sections) {
      ctx.fillStyle = p.color || PERSONA_COLORS140[0]; ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillText(title, pad, y); y += 54;
      ctx.fillStyle = '#14161c'; ctx.font = '30px system-ui, sans-serif';
      for (const item of items) {
        for (const line of wrap('• ' + item, ctx.font, W - pad * 2)) { ctx.fillText(line, pad, y); y += 42; }
        y += 8;
      }
      y += 18;
    }
    c.toBlob((blob) => {
      if (!blob) { setExportError('PNG export failed. Try a shorter card or download Markdown.'); return; }
      const filename = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 96);
      downloadBlob(blob, (filename || 'persona') + '-persona.png');
    }, 'image/png');
  };
  const textField = (label: string, key: string, hint?: string, rows = 3) => (
    <Field label={label}>
      <textarea className={inputCls} rows={rows} value={p[key] ?? ''} aria-label={label} onChange={(e) => setPersona(key, e.target.value)} />
      {hint ? <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{hint}</span> : null}
    </Field>
  );
  const inputField = (label: string, key: string, hint?: string) => (
    <Field label={label}>
      <input className={inputCls} value={p[key] ?? ''} aria-label={label} onChange={(e) => setPersona(key, e.target.value)} />
      {hint ? <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">{hint}</span> : null}
    </Field>
  );
  const cardSection = (title: string, body: string) => {
    const items = lines120(body);
    if (!items.length) return null;
    return (
      <div>
        <p className="text-xs font-semibold">{title}</p>
        <ul className="list-disc pl-5 text-sm">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
    );
  };
  return (
    <div className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
      <p className="text-sm">Turn what you learned in customer interviews into persona cards your team will actually read: goals, frustrations, jobs to be done, where they look for tools and who signs off on buying.</p>
      <p className="text-sm" role="status"><strong>{personas.length} persona{personas.length === 1 ? '' : 's'}{st.product ? ' for ' + st.product : ''}.</strong> {p.name || 'Unnamed persona'}{p.role ? ' — ' + p.role : ''}{p.quote ? ': “' + p.quote + '”' : ''}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Product">
          <input className={inputCls} value={st.product ?? ''} aria-label="Product"
            onChange={(e) => setSt({ ...st, product: e.target.value })} />
          <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Optional. Used as the title of the Markdown.</span>
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        {personas.map((x, i) => (
          <button key={i} type="button" className={(i === sel ? 'btn-primary' : 'btn-secondary') + ' min-h-[44px] max-w-full whitespace-normal [overflow-wrap:anywhere]'}
            onClick={() => setSt({ ...st, selected: i })}>{initials140(x.name)} {x.name || 'Unnamed'} — {x.role || 'no role'}</button>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]"
          onClick={() => setSt({ ...st, personas: [...personas, blankPersona140()], selected: personas.length })}>Add a persona</button>
        {Object.keys(PERSONA_EX140).map((name) => (
          <button key={name} type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt(PERSONA_EX140[name])}>{name}</button>
        ))}
      </div>
      <div className="rounded-xl border border-[#e6e7ea] p-4 dark:border-[#323238]">
        <div className="flex items-center gap-3">
          {p.photo
            ? <img src={p.photo} alt="" className="h-14 w-14 rounded-full object-cover" />
            : <span className="flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-white" style={{ background: p.color }}>{initials140(p.name)}</span>}
          <div>
            <p className="text-lg font-bold">{p.name || 'Unnamed persona'}</p>
            <p className="text-sm text-[#4b505c] dark:text-[#b4b6be]">{[p.role, p.company ? p.company + (p.size ? ' (' + p.size + ')' : '') : ''].filter(Boolean).join(', ')}</p>
          </div>
        </div>
        {p.quote ? <p className="mt-3 text-sm italic">“{p.quote}”</p> : null}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {cardSection('Goals', p.goals)}
          {cardSection('Frustrations', p.frustrations)}
          {cardSection('Jobs to be done', p.jobs)}
          {cardSection('Where they look for tools', p.channels)}
          {cardSection('Tools they use', p.tools)}
          <div>
            <p className="text-xs font-semibold">Buying power</p>
            <p className="text-sm">{p.buying}</p>
            {p.budget ? <p className="text-sm">{p.budget}</p> : null}
          </div>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {inputField('Name', 'name', 'A made-up name the team will remember')}
        {inputField('Role', 'role')}
        {inputField('Company type', 'company')}
        {inputField('Company size', 'size')}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold">Avatar colour</span>
        {PERSONA_COLORS140.map((c) => (
          <button key={c} type="button" aria-label={'Avatar colour ' + c}
            className="h-11 w-11 rounded-full border-2" style={{ background: c, borderColor: p.color === c ? '#14161c' : 'transparent' }}
            onClick={() => setPersona('color', c)} />
        ))}
        <label className="btn-secondary flex min-h-[44px] cursor-pointer items-center px-3">
          Add a photo
          <input type="file" accept="image/*" className="hidden" aria-label="Add a photo"
            onChange={(e) => onPhoto(e.target.files?.[0])} />
        </label>
        {p.photo ? <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setPersona('photo', '')}>Remove photo</button> : null}
      </div>
      {textField('A quote in their words', 'quote', 'Something they said, or would say, in an interview', 2)}
      <div className="grid gap-4 sm:grid-cols-2">
        {textField('Goals', 'goals', 'What they are trying to achieve at work. One per line.')}
        {textField('Frustrations', 'frustrations', 'What gets in the way today. One per line.')}
        {textField('Jobs to be done', 'jobs', 'When [situation], I want to [action], so I can [outcome]. One per line.')}
        {textField('Where they look for tools', 'channels', 'Communities, people, searches, events. One per line.')}
        {textField('Tools they use', 'tools', 'Including spreadsheets, paper and group chats. One per line.')}
        <div className="space-y-4">
          <Field label="Buying power">
            <select className={inputCls} value={p.buying} aria-label="Buying power" onChange={(e) => setPersona('buying', e.target.value)}>
              <option>Decides and pays</option>
              <option>Recommends, someone else signs</option>
              <option>Uses it, no say in buying</option>
            </select>
          </Field>
          {inputField('Budget and sign-off', 'budget', 'What they can spend alone, and who approves the rest')}
        </div>
      </div>
      {exportError ? <p role="alert" className="text-sm">{exportError}</p> : null}
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Export: the PNG is this card, 1200 pixels wide, drawn on your device. The Markdown holds all {personas.length} personas, without photos. Base personas on real interviews, sales calls and support tickets. A persona nobody has met is a guess with a name.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px]" onClick={downloadPng}>Download PNG</button>
        <CopyBtn text={personaMd140(p)} label="Copy this persona" />
        <CopyBtn text={allMd} label="Copy Markdown" />
        <DlBtn text={allMd} filename="personas.md" label="Download .md" />
        <button type="button" className="btn-secondary min-h-[44px]"
          onClick={() => setSt({ ...st, personas: [...personas.slice(0, sel + 1), { ...p, name: (p.name || 'Persona') + ' copy' }, ...personas.slice(sel + 1)], selected: sel + 1 })}>Duplicate</button>
        <button type="button" className="btn-secondary min-h-[44px]" disabled={personas.length <= 1}
          onClick={() => setSt({ ...st, personas: personas.filter((_, i) => i !== sel), selected: 0 })}>Delete</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt(PERSONA_EX140['Scheduling app'])}>Reset to the example</button>
      </div>
    </div>
  );
}

/* ---- User story builder ---- */
const STORY_EX140: Record<string, any> = {
  'Invoicing app': {
    project: 'Invoicing app', selected: 0, criteriaInDesc: true,
    stories: [
      { title: 'Send an invoice from a template', role: 'freelance designer', want: 'to create an invoice from a saved template', benefit: 'I can bill a client in under two minutes', points: '3', priority: 'High',
        criteria: [
          { g: 'I have a saved template with my bank details', w: 'I choose the template and pick a client', t: 'a draft opens with my details, the client\'s address and the next invoice number filled in' },
          { g: 'a draft invoice', w: 'I click Send', t: 'the client gets an email with a PDF and a pay link, and the invoice is marked Sent' },
        ] },
      { title: 'Automatic payment reminders', role: 'freelancer', want: 'reminders sent automatically when an invoice is overdue', benefit: 'I get paid without chasing clients myself', points: '5', priority: 'High',
        criteria: [
          { g: 'an invoice is 3 days past its due date', w: 'the daily reminder job runs', t: 'the client gets a reminder email with the amount due and the pay link' },
          { g: 'an invoice has been paid', w: 'the reminder job runs', t: 'no reminder is sent for that invoice' },
        ] },
      { title: 'Dashboard and reports', role: 'user', want: 'an easy and fast dashboard and reports and export', benefit: '', points: '13', priority: 'Medium',
        criteria: [{ g: '', w: 'I open the dashboard', t: 'it works correctly' }] },
      { title: 'Record a partial payment', role: 'freelance developer', want: 'to record a partial payment against an invoice', benefit: 'the balance due stays right when clients pay in instalments', points: '2', priority: 'Medium',
        criteria: [{ g: 'an invoice for $2,000', w: 'I record a payment of $500', t: 'the invoice shows $1,500 due and its status changes to Partly paid' }] },
      { title: 'Invoices in other currencies', role: 'freelancer with clients abroad', want: 'to invoice in my client\'s currency', benefit: 'they pay the exact amount with no conversion surprises', points: '', priority: 'Low', criteria: [] },
    ],
  },
  'Course platform': {
    project: 'Course platform', selected: 0, criteriaInDesc: true,
    stories: [
      { title: 'Resume where I left off', role: 'student', want: 'the course player to reopen at the lesson I last watched', benefit: 'I never hunt for my place again', points: '3', priority: 'High',
        criteria: [{ g: 'I watched half of lesson 4 yesterday', w: 'I open the course today', t: 'lesson 4 opens at the timestamp where I stopped' }] },
      { title: 'Certificate on completion', role: 'student', want: 'a downloadable certificate when I finish every lesson', benefit: 'I can show my employer proof of completion', points: '5', priority: 'Medium',
        criteria: [{ g: 'every lesson is marked complete', w: 'I open my profile', t: 'a Download certificate button appears with my name and the course title' }] },
    ],
  },
  Blank: {
    project: '', selected: 0, criteriaInDesc: true,
    stories: [{ title: '', role: '', want: '', benefit: '', points: '', priority: 'Medium', criteria: [{ g: '', w: '', t: '' }] }],
  },
};
const VAGUE140 = ['easy', 'fast', 'intuitive', 'user-friendly', 'user friendly', 'simple', 'quick', 'seamless', 'robust', 'flexible', 'efficient', 'nice', 'good', 'better'];
function storySentence140(s: any) {
  const want = String(s.want || '').trim();
  const wantText = /^to\s/i.test(want) ? want : want;
  let out = 'As a ' + (String(s.role || '').trim() || '…') + ', I want ' + (wantText || '…');
  if (String(s.benefit || '').trim()) out += ', so that ' + String(s.benefit).trim().replace(/\.$/, '');
  return out + '.';
}
function criterionSentence140(c: any) {
  const parts: string[] = [];
  if (String(c.g || '').trim()) parts.push('Given ' + String(c.g).trim().replace(/\.$/, ''));
  if (String(c.w || '').trim()) parts.push((parts.length ? 'when ' : 'When ') + String(c.w).trim().replace(/\.$/, ''));
  if (String(c.t || '').trim()) parts.push('then ' + String(c.t).trim().replace(/\.$/, ''));
  return parts.join(', ') + '.';
}
function storyHints140(s: any): string[] {
  const hints: string[] = [];
  if (!String(s.benefit || '').trim()) hints.push('Missing benefit: add the so that part, so the team knows why it matters and can find a simpler way to get there.');
  if (/^users?$/i.test(String(s.role || '').trim())) hints.push('Generic role: name a specific role instead of just user, so the story is for someone real.');
  const text = (String(s.want || '') + ' ' + String(s.benefit || '')).toLowerCase();
  const vague = VAGUE140.filter((v) => new RegExp('\\b' + v.replace('-', '[- ]') + '\\b').test(text));
  if (vague.length) hints.push('Vague word' + (vague.length > 1 ? 's' : '') + ' (' + vague.join(', ') + '): say what the user can do, in terms anyone could check.');
  const ands = (String(s.want || '').toLowerCase().match(/\band\b/g) || []).length;
  if (ands >= 2) hints.push('Several goals in one story (' + ands + ' ands): split it so each story ships on its own.');
  const criteria = Array.isArray(s.criteria) ? s.criteria : [];
  if (!criteria.length) hints.push('No acceptance criteria: add Given, When, Then lines that prove it is done.');
  criteria.forEach((c: any, i: number) => {
    if (!String(c.g || '').trim() || !String(c.w || '').trim() || !String(c.t || '').trim())
      hints.push('Criterion ' + (i + 1) + ' has an empty part: fill in Given, When and Then.');
    if (/\b(works correctly|works as expected|is fine|looks good|is shown correctly)\b/i.test(String(c.t || '')))
      hints.push('Criterion ' + (i + 1) + ' cannot be tested: replace "' + String(c.t).trim() + '" with a result anyone can check.');
  });
  if (!String(s.points || '').trim()) hints.push('No estimate: add story points, or split the story until the team can size it.');
  return hints;
}
function StoryTool140() {
  const [st, setSt] = useLocal120('zp-user-story-140', STORY_EX140['Invoicing app']);
  const stories: any[] = Array.isArray(st.stories) && st.stories.length ? st.stories : STORY_EX140.Blank.stories;
  const sel = Math.min(stories.length - 1, Math.max(0, num120(st.selected)));
  const s = stories[sel];
  const criteria: any[] = Array.isArray(s.criteria) ? s.criteria : [];
  const hintsAll = stories.map(storyHints140);
  const ready = hintsAll.filter((h) => h.length === 0).length;
  const totalPoints = stories.reduce((a, x) => a + (num120(x.points) || 0), 0);
  const unestimated = stories.filter((x) => !String(x.points || '').trim()).length;
  const nextFix = hintsAll.findIndex((h) => h.length > 0);
  const setStory = (k: string, v: any) =>
    setSt({ ...st, stories: stories.map((x, i) => (i === sel ? { ...x, [k]: v } : x)) });
  const setCriterion = (i: number, k: string, v: string) =>
    setStory('criteria', criteria.map((c, j) => (j === i ? { ...c, [k]: v } : c)));
  const storyMd = (x: any, i: number) =>
    '## ' + (i + 1) + '. ' + (x.title || x.want || 'Untitled story') + '\n' + storySentence140(x) +
    '\nPriority: ' + x.priority + '. Story points: ' + (x.points || 'not estimated') + '.\n### Acceptance criteria\n' +
    ((x.criteria || []).length
      ? x.criteria.map((c: any, j: number) => (j + 1) + '. ' + criterionSentence140(c)).join('\n')
      : '_None yet._');
  const allMd = '# ' + (st.project || 'User stories') + ': user stories\n' + stories.length + ' stories, ' +
    totalPoints + ' story points' + (unestimated ? ' (' + unestimated + ' not estimated)' : '') + '.\n\n' +
    stories.map(storyMd).join('\n\n') + '\n';
  const csv = 'Summary,Issue Type,Priority,Story Points,Description,Acceptance criteria\n' + stories.map((x) => {
    const crit = (x.criteria || []).map((c: any, j: number) => (j + 1) + '. ' + criterionSentence140(c)).join('\n');
    const desc = storySentence140(x) + (st.criteriaInDesc && crit ? '\nAcceptance criteria:\n' + crit : '');
    return [csvEsc120(x.title || x.want || 'Untitled story'), 'Story', x.priority, x.points || '', csvEsc120(desc), csvEsc120(crit)].join(',');
  }).join('\n');
  const slug = String(st.project || 'user').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'user';
  const move = (dir: number) => {
    const j = sel + dir;
    if (j < 0 || j >= stories.length) return;
    const next = [...stories]; [next[sel], next[j]] = [next[j], next[sel]];
    setSt({ ...st, stories: next, selected: j });
  };
  return (
    <div className="space-y-4">
      <p className="text-sm">Write user stories your team can build and test: who it is for, what they want, why it matters, and the acceptance criteria that prove it is done. Hints flag vague words and stories to split.</p>
      <p className="text-sm" role="status"><strong>{stories.length - ready} to fix — {stories.length} stories, {totalPoints} story points{unestimated ? ' (' + unestimated + ' not estimated)' : ''}, {ready} ready, {stories.length - ready} need work.</strong>
        {nextFix >= 0 ? ' Next to fix: story ' + (nextFix + 1) + ', ' + (stories[nextFix].title || 'untitled') + '. ' + hintsAll[nextFix][0] : ' Every story is ready for the sprint.'}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat120 label="Stories" value={String(stories.length)} />
        <Stat120 label="Story points" value={String(totalPoints)} sub={unestimated ? unestimated + ' not estimated' : undefined} />
        <Stat120 label="Ready" value={String(ready)} />
        <Stat120 label="Need work" value={String(stories.length - ready)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project name">
          <input className={inputCls} value={st.project ?? ''} aria-label="Project name"
            onChange={(e) => setSt({ ...st, project: e.target.value })} />
          <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Optional. Used as the title of the export.</span>
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        {stories.map((x, i) => (
          <button key={i} type="button" className={(i === sel ? 'btn-primary' : 'btn-secondary') + ' min-h-[44px]'}
            onClick={() => setSt({ ...st, selected: i })}>
            {i + 1}. {x.title || x.want || 'Untitled'} — {x.priority}{x.points ? ', ' + x.points + ' points' : ', no estimate'}, {hintsAll[i].length ? 'needs work' : 'ready'}
          </button>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]"
          onClick={() => setSt({ ...st, stories: [...stories, { title: '', role: '', want: '', benefit: '', points: '', priority: 'Medium', criteria: [{ g: '', w: '', t: '' }] }], selected: stories.length })}>Add a story</button>
        {Object.keys(STORY_EX140).map((name) => (
          <button key={name} type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt(STORY_EX140[name])}>{name}</button>
        ))}
      </div>
      <p className="text-sm"><strong>Story {sel + 1}: {s.title || s.want || 'Untitled'}</strong> — {storySentence140(s)} Priority: {s.priority}. {s.points ? s.points + ' points.' : 'No estimate.'} {hintsAll[sel].length ? 'Needs work.' : 'Ready.'}</p>
      {criteria.length ? (
        <div>
          <p className="text-xs font-semibold">Acceptance criteria</p>
          <ol className="list-decimal pl-5 text-sm">{criteria.map((c, i) => <li key={i}>{criterionSentence140(c)}</li>)}</ol>
        </div>
      ) : <p className="text-sm">No acceptance criteria yet.</p>}
      <div>
        <p className="text-xs font-semibold">Hints for this story</p>
        {hintsAll[sel].length
          ? <ul className="list-disc pl-5 text-sm">{hintsAll[sel].map((h, i) => <li key={i}>{h}</li>)}</ul>
          : <p className="text-sm">No hints: this story is ready for the sprint.</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title">
          <input className={inputCls} value={s.title ?? ''} aria-label="Title" onChange={(e) => setStory('title', e.target.value)} />
          <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Optional. The short name on the board; the goal is used when empty.</span>
        </Field>
        <Field label="As a">
          <input className={inputCls} value={s.role ?? ''} aria-label="As a" onChange={(e) => setStory('role', e.target.value)} />
          <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Who wants this: a specific role, not just user</span>
        </Field>
        <Field label="I want">
          <textarea className={inputCls} rows={2} value={s.want ?? ''} aria-label="I want" onChange={(e) => setStory('want', e.target.value)} />
          <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">One thing they want to do</span>
        </Field>
        <Field label="So that">
          <textarea className={inputCls} rows={2} value={s.benefit ?? ''} aria-label="So that" onChange={(e) => setStory('benefit', e.target.value)} />
          <span className="mt-1 block text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Why it matters to them</span>
        </Field>
        <Field label="Story points">
          <select className={inputCls} value={s.points ?? ''} aria-label="Story points" onChange={(e) => setStory('points', e.target.value)}>
            <option value="">None</option>
            {['1', '2', '3', '5', '8', '13', '21'].map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </Field>
        <Field label="Priority">
          <select className={inputCls} value={s.priority} aria-label="Priority" onChange={(e) => setStory('priority', e.target.value)}>
            {['Highest', 'High', 'Medium', 'Low', 'Lowest'].map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </Field>
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold">Acceptance criteria — given a starting situation, when someone acts, then a result anyone can check.</p>
        {criteria.map((c, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-3">
            <Field label={'#' + (i + 1) + ' Given'}>
              <input className={inputCls} value={c.g ?? ''} aria-label={'Criterion ' + (i + 1) + ' given'} onChange={(e) => setCriterion(i, 'g', e.target.value)} />
            </Field>
            <Field label="When">
              <input className={inputCls} value={c.w ?? ''} aria-label={'Criterion ' + (i + 1) + ' when'} onChange={(e) => setCriterion(i, 'w', e.target.value)} />
            </Field>
            <Field label="Then">
              <textarea className={inputCls} rows={2} value={c.t ?? ''} aria-label={'Criterion ' + (i + 1) + ' then'} onChange={(e) => setCriterion(i, 't', e.target.value)} />
            </Field>
            <button type="button" className="btn-secondary min-h-[44px]" aria-label={'Remove criterion ' + (i + 1)}
              onClick={() => setStory('criteria', criteria.filter((_, j) => j !== i))}>Remove</button>
          </div>
        ))}
        <button type="button" className="btn-secondary min-h-[44px]"
          onClick={() => setStory('criteria', [...criteria, { g: '', w: '', t: '' }])}>Add a criterion</button>
      </div>
      <label className="flex min-h-[44px] items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5" checked={!!st.criteriaInDesc}
          onChange={(e) => setSt({ ...st, criteriaInDesc: e.target.checked })} />
        Also write the criteria into Description (Linear's Jira CSV import skips custom fields, and Jira has no criteria field by default)
      </label>
      <Output label="All stories as Markdown" text={allMd} />
      <Output label="CSV for Jira or Linear" text={csv} />
      <p className="text-xs text-[#7b7f8a] dark:text-[#9a9aa0]">Columns: Summary, Issue Type (Story), Priority (Jira's Highest to Lowest), Story Points, Description and Acceptance criteria. In Jira, use the CSV importer and map each column to its field. In Linear, the Jira CSV import maps Summary, Description and Priority.</p>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={storyMd(s, sel)} label="Copy this story" />
        <CopyBtn text={allMd} label="Copy Markdown" />
        <DlBtn text={allMd} filename={slug + '-stories.md'} label={'Download ' + slug + '-stories.md'} />
        <CopyBtn text={csv} label="Copy CSV" />
        <DlBtn text={csv} filename={slug + '-stories.csv'} label={'Download ' + slug + '-stories.csv'} type="text/csv" />
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => move(-1)}>Move up</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => move(1)}>Move down</button>
        <button type="button" className="btn-secondary min-h-[44px]"
          onClick={() => setSt({ ...st, stories: [...stories.slice(0, sel + 1), JSON.parse(JSON.stringify(s)), ...stories.slice(sel + 1)], selected: sel + 1 })}>Duplicate</button>
        <button type="button" className="btn-secondary min-h-[44px]" disabled={stories.length <= 1}
          onClick={() => setSt({ ...st, stories: stories.filter((_, i) => i !== sel), selected: 0 })}>Delete</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setSt(STORY_EX140['Invoicing app'])}>Reset to the example</button>
      </div>
    </div>
  );
}

export default function PlanningTools({ tool }: { tool: ToolDef }) {
  switch (tool.slug) {
    case 'traffic-and-capacity-estimator': return <TrafficTool140 />;
    case 'unit-economics-dashboard': return <UnitEconTool140 />;
    case 'uptime-and-sla-calculator': return <UptimeTool140 />;
    case 'usage-based-pricing-simulator': return <UsagePricingTool140 />;
    case 'user-persona-builder': return <PersonaTool140 />;
    case 'user-story-builder': return <StoryTool140 />;
    default: return null;
  }
}
