// NumField — a number input that lets the user actually type what they mean.
// A plain <input type="number" value={n} onChange={e => setN(Number(e.target.value))}>
// has two silent bugs (batch 8):
//  - typing "-" gives Number("-") = NaN, so React wipes the minus — "-5" becomes "5"
//    (broke quadratic-solver negative coefficients and timezone-meeting-planner "-5" offsets);
//  - clearing the field gives Number("") = 0, so an empty field silently counts as 0
//    (broke GPA/CGPA averages: 4.0+3.0 over 3 courses = 2.33 instead of 3.5).
// NumField keeps its own text state: "-" and "" stay visible while typing, and the
// parent only receives real numbers (empty sends 0, and the caller can exclude
// empty rows by reading the text via onText when it needs to).
import React, { useEffect, useRef, useState } from 'react';

export default function NumField({ label, value, onChange, step, onText, placeholder }: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: string;
  onText?: (text: string) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState(String(value));
  const lastSent = useRef(value);
  useEffect(() => {
    // Sync only when the parent value changed from OUTSIDE this field
    // (e.g. a reset button) — never overwrite what the user is typing.
    if (value !== lastSent.current) {
      lastSent.current = value;
      setText(String(value));
    }
  }, [value]);
  const handle = (raw: string) => {
    setText(raw);
    if (onText) onText(raw);
    const t = raw.trim();
    if (t === '') { lastSent.current = 0; onChange(0); return; }
    if (t === '-' || t === '.' || t === '-.' || t === '+' || t === '-0') return;
    const n = Number(t);
    if (!Number.isNaN(n)) { lastSent.current = n; onChange(n); }
  };
  return (
    <label>{label} <input type="text" inputMode="decimal" value={text} placeholder={placeholder} onChange={(e) => handle(e.target.value)} className="input-field mt-1 font-mono" /></label>
  );
}
