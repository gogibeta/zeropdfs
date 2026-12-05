// Student Graph Studio engine — pure functions (batch 9, P0).
// Parser, pair validation, axis ticks, project JSON. No dependencies, no
// network, no engine downloads — the fastest path for a few thousand points
// is local pure functions + SVG (see the spec's own section 10: C++/WASM is
// not needed for the first version; the slow part in other tools is engine
// downloads and server round-trips, which we skip entirely).

export interface ParseError {
  token: string;
  line: number;
  col: number;
  reason: string;
}
export interface ParseResult {
  values: number[];
  errors: ParseError[];
}

const NUM_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

function parseToken(token: string, line: number, col: number, errors: ParseError[]): number | null {
  const t = token.trim();
  if (!t) return null;
  if (!NUM_RE.test(t)) {
    errors.push({ token: t, line, col, reason: 'not a number' });
    return null;
  }
  const v = Number(t);
  if (!Number.isFinite(v)) {
    errors.push({ token: t, line, col, reason: 'not finite (NaN / Infinity)' });
    return null;
  }
  return v;
}

/**
 * Parse a bulk numeric list. Accepts one value per line, or comma / tab /
 * semicolon / space separated values on a line. Decimals, negatives and
 * scientific notation are accepted. Empty lines are ignored. Every bad token
 * is reported with its line and column — nothing is silently dropped.
 */
export function parseNumericList(text: string): ParseResult {
  const values: number[] = [];
  const errors: ParseError[] = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  lines.forEach((line, li) => {
    if (!line.trim()) return;
    const tokens = line.split(/[,;\t ]+/).filter((t) => t.trim() !== '');
    tokens.forEach((tok, ti) => {
      const v = parseToken(tok, li + 1, ti + 1, errors);
      if (v !== null) values.push(v);
    });
  });
  return { values, errors };
}

/**
 * Parse two-column pasted data (TSV/CSV from a spreadsheet): each line must
 * hold exactly two numbers. Lines with one number go to the single-column
 * error list so the user can see what failed.
 */
export function parseTwoColumnText(text: string): { x: number[]; y: number[]; errors: ParseError[] } {
  const x: number[] = [];
  const y: number[] = [];
  const errors: ParseError[] = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  lines.forEach((line, li) => {
    if (!line.trim()) return;
    const tokens = line.split(/[,;\t]+/).map((t) => t.trim()).filter(Boolean);
    if (tokens.length !== 2) {
      errors.push({ token: line.trim(), line: li + 1, col: 1, reason: `expected 2 columns, found ${tokens.length}` });
      return;
    }
    const xv = parseToken(tokens[0], li + 1, 1, errors);
    const yv = parseToken(tokens[1], li + 1, 2, errors);
    if (xv !== null && yv !== null) {
      x.push(xv);
      y.push(yv);
    }
  });
  return { x, y, errors };
}

export interface PairValidation {
  valid: boolean;
  xCount: number;
  yCount: number;
  pairCount: number;
  unmatchedSide: 'x' | 'y' | null;
  unmatchedValues: number[];
  message: string;
}

/**
 * Pair validation — never silently truncate. A mismatch blocks generation
 * until the user picks an explicit action (remove extras / use first N).
 */
export function validatePairs(x: number[], y: number[]): PairValidation {
  const n = Math.min(x.length, y.length);
  if (x.length === y.length) {
    return {
      valid: x.length > 0,
      xCount: x.length,
      yCount: y.length,
      pairCount: x.length,
      unmatchedSide: null,
      unmatchedValues: [],
      message: x.length > 0 ? `${x.length} pairs — ready` : 'Enter X and Y values first',
    };
  }
  const side = x.length > y.length ? 'x' : 'y';
  const unmatched = side === 'x' ? x.slice(n) : y.slice(n);
  return {
    valid: false,
    xCount: x.length,
    yCount: y.length,
    pairCount: n,
    unmatchedSide: side,
    unmatchedValues: unmatched,
    message: `Mismatch: ${x.length} X values but ${y.length} Y values — ${unmatched.length} extra ${side.toUpperCase()} value(s) at the end (${unmatched.join(', ')}) have no pair. Generation is blocked until you fix it.`,
  };
}

/** Nice axis ticks (1/2/5 × 10^n steps) for a range. */
export function niceTicks(min: number, max: number, count = 6): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [min, max];
  const span = max - min;
  const step0 = span / Math.max(1, count - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const norm = step0 / mag;
  const step = norm < 1.5 ? mag : norm < 3.5 ? 2 * mag : norm < 7.5 ? 5 * mag : 10 * mag;
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-9; v += step) {
    ticks.push(Math.round(v / step) * step);
  }
  return ticks.length ? ticks : [min, max];
}

/** Data bounds with 8% padding; manual min/max override auto when given. */
export function computeBounds(
  xs: number[],
  ys: number[],
  xMin: number | null,
  xMax: number | null,
  yMin: number | null,
  yMax: number | null
): { x0: number; x1: number; y0: number; y1: number } {
  const pad = (lo: number, hi: number) => {
    const span = hi - lo || 1;
    return { lo: lo - span * 0.08, hi: hi + span * 0.08 };
  };
  const dx = pad(Math.min(...xs), Math.max(...xs));
  const dy = pad(Math.min(...ys), Math.max(...ys));
  return {
    x0: xMin ?? dx.lo,
    x1: xMax ?? dx.hi,
    y0: yMin ?? dy.lo,
    y1: yMax ?? dy.hi,
  };
}

/** Short human number: up to 6 significant digits, no trailing zeros. */
export function formatNum(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e6 || abs < 1e-3) return n.toExponential(2);
  const s = n.toPrecision(6);
  return Number(s).toString();
}

export interface GraphProject {
  schemaVersion: 1;
  app: 'Student Graph Studio';
  title: string;
  createdAt: string;
  updatedAt: string;
  graph: {
    type: 'scatter' | 'line' | 'scatter-line';
    xAxis: { label: string; unit: string; min: number | null; max: number | null };
    yAxis: { label: string; unit: string; min: number | null; max: number | null };
    showGrid: boolean;
    showLegend: boolean;
  };
  datasets: Array<{ id: string; name: string; x: number[]; y: number[] }>;
  notes?: string;
}

export function projectToJson(p: GraphProject): string {
  return JSON.stringify({ ...p, updatedAt: new Date().toISOString() }, null, 2);
}

export function projectFromJson(text: string): { project: GraphProject | null; error: string | null } {
  try {
    const raw = JSON.parse(text) as Record<string, unknown>;
    if (raw.schemaVersion !== 1) return { project: null, error: `Unsupported project version: ${String(raw.schemaVersion)} (expected 1)` };
    const ds = raw.datasets as Array<{ x?: unknown; y?: unknown }> | undefined;
    if (!Array.isArray(ds) || !ds.length) return { project: null, error: 'Project has no datasets' };
    const x = ds[0].x;
    const y = ds[0].y;
    if (!Array.isArray(x) || !Array.isArray(y) || x.some((v) => typeof v !== 'number' || !Number.isFinite(v)) || y.some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
      return { project: null, error: 'Dataset X/Y must be arrays of finite numbers' };
    }
    const g = (raw.graph as GraphProject['graph']) || ({} as GraphProject['graph']);
    const project: GraphProject = {
      schemaVersion: 1,
      app: 'Student Graph Studio',
      title: typeof raw.title === 'string' ? raw.title : 'Untitled graph',
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      graph: {
        type: g.type === 'line' || g.type === 'scatter-line' ? g.type : 'scatter',
        xAxis: { label: g.xAxis?.label || 'X', unit: g.xAxis?.unit || '', min: g.xAxis?.min ?? null, max: g.xAxis?.max ?? null },
        yAxis: { label: g.yAxis?.label || 'Y', unit: g.yAxis?.unit || '', min: g.yAxis?.min ?? null, max: g.yAxis?.max ?? null },
        showGrid: g.showGrid !== false,
        showLegend: g.showLegend === true,
      },
      datasets: [{ id: 'series-1', name: 'Experiment 1', x: x as number[], y: y as number[] }],
      notes: typeof raw.notes === 'string' ? raw.notes : '',
    };
    return { project, error: null };
  } catch {
    return { project: null, error: 'Not a valid JSON project file' };
  }
}
