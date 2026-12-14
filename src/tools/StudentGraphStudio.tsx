import React, { useMemo, useRef, useState } from 'react';
import type { ToolDef } from '../data/tools';
import { downloadBlob } from '../lib/sanitize';
import { CaptionControls, CaptionDragChip, drawCaptionOnCanvas, defaultCaption, type CaptionState } from '../components/CaptionOverlay';
import {
  parseNumericList, parseTwoColumnText, validatePairs, niceTicks,
  computeBounds, formatNum, projectToJson, projectFromJson, type GraphProject,
} from '../lib/graphStudio';

type GraphType = 'scatter' | 'line' | 'scatter-line';

const EXAMPLES: Record<string, { x: string; y: string }> = {
  'Linear (y = 2x)': { x: '0\n1\n2\n3\n4\n5', y: '0\n2\n4\n6\n8\n10' },
  'Quadratic (y = x²)': { x: '0\n1\n2\n3\n4\n5', y: '0\n1\n4\n9\n16\n25' },
  'Cooling curve': { x: '0\n1\n2\n3\n4\n5', y: '100\n80\n64\n51\n41\n33' },
  'Sine wave': { x: '0\n1\n2\n3\n4\n5\n6', y: '0\n0.84\n0.91\n0.14\n-0.76\n-0.96\n-0.28' },
};

const W = 640;
const H = 420;
const M = { l: 58, r: 18, t: 38, b: 50 };

async function svgToPng(svgEl: SVGSVGElement, scale = 2, format: 'png' | 'jpeg' = 'png', caption?: CaptionState): Promise<Blob> {
  const xml = new XMLSerializer().serializeToString(svgEl);
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
  const img = new Image();
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error('Could not rasterize the graph'));
    img.src = url;
  });
  const c = document.createElement('canvas');
  c.width = W * scale;
  c.height = H * scale;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  if (caption) drawCaptionOnCanvas(ctx, caption, c.width, c.height);
  URL.revokeObjectURL(url);
  return new Promise<Blob>((res, rej) =>
    c.toBlob((b) => (b ? res(b) : rej(new Error('Graph export failed'))), format === 'jpeg' ? 'image/jpeg' : 'image/png', 0.98)
  );
}

export default function StudentGraphStudio({ tool }: { tool: ToolDef }) {
  const [xText, setXText] = useState(EXAMPLES['Linear (y = 2x)'].x);
  const [yText, setYText] = useState(EXAMPLES['Linear (y = 2x)'].y);
  const [graphType, setGraphType] = useState<GraphType>('scatter-line');
  const [title, setTitle] = useState('Distance versus time');
  const [xLabel, setXLabel] = useState('Time');
  const [xUnit, setXUnit] = useState('s');
  const [yLabel, setYLabel] = useState('Distance');
  const [yUnit, setYUnit] = useState('m');
  const [pointColor, setPointColor] = useState('#4f46e5');
  const [lineColor, setLineColor] = useState('#0891b2');
  const [showGrid, setShowGrid] = useState(true);
  const [showPointLabels, setShowPointLabels] = useState(false);
  const [xMin, setXMin] = useState('');
  const [xMax, setXMax] = useState('');
  const [yMin, setYMin] = useState('');
  const [yMax, setYMax] = useState('');
  const [sortX, setSortX] = useState(false);
  const [limitToN, setLimitToN] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [view, setView] = useState<{ x0: number; x1: number; y0: number; y1: number } | null>(null);
  const [twoCol, setTwoCol] = useState('');
  const [studentName, setStudentName] = useState('');
  const [experiment, setExperiment] = useState('');
  const [notes, setNotes] = useState('');
  const [pdfPreset, setPdfPreset] = useState<'graph' | 'graph-values' | 'lab'>('graph-values');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const graphWrapRef = useRef<HTMLDivElement | null>(null);

  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // Burned into the PNG export and the PDF's embedded graph image via
  // svgToPng; the raw SVG download is vector text and stays as-is.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const panRef = useRef<{ sx: number; sy: number; v: { x0: number; x1: number; y0: number; y1: number } } | null>(null);

  const xParse = useMemo(() => parseNumericList(xText), [xText]);
  const yParse = useMemo(() => parseNumericList(yText), [yText]);
  const validation = useMemo(() => validatePairs(xParse.values, yParse.values), [xParse, yParse]);
  const allPairs = useMemo(() => {
    const n = validation.pairCount;
    const pairs = xParse.values.slice(0, n).map((x, i) => ({ x, y: yParse.values[i], row: i + 1 }));
    return sortX ? [...pairs].sort((a, b) => a.x - b.x) : pairs;
  }, [xParse, yParse, validation, sortX]);
  // When a mismatch is unresolved, generation is blocked — unless the user
  // explicitly chose "use only the first N complete pairs" (excluded values
  // are named in the validation panel, never silently dropped).
  const effectivePairs = limitToN && !validation.valid ? allPairs : allPairs;
  const canGenerate = validation.valid || (limitToN && validation.pairCount > 0);
  const shownPairs = canGenerate ? effectivePairs : [];

  const autoBounds = useMemo(() => {
    if (!shownPairs.length) return { x0: 0, x1: 10, y0: 0, y1: 10 };
    return computeBounds(
      shownPairs.map((p) => p.x),
      shownPairs.map((p) => p.y),
      xMin.trim() === '' ? null : Number(xMin),
      xMax.trim() === '' ? null : Number(xMax),
      yMin.trim() === '' ? null : Number(yMin),
      yMax.trim() === '' ? null : Number(yMax)
    );
  }, [shownPairs, xMin, xMax, yMin, yMax]);
  const vb = view || autoBounds;
  const px = (x: number) => M.l + ((x - vb.x0) / (vb.x1 - vb.x0 || 1)) * (W - M.l - M.r);
  const py = (y: number) => M.t + (H - M.t - M.b) * (1 - (y - vb.y0) / (vb.y1 - vb.y0 || 1));
  const xTicks = niceTicks(vb.x0, vb.x1, 7);
  const yTicks = niceTicks(vb.y0, vb.y1, 6);

  const rewriteLists = (pairs: Array<{ x: number; y: number }>) => {
    setXText(pairs.map((p) => String(p.x)).join('\n'));
    setYText(pairs.map((p) => String(p.y)).join('\n'));
    setLimitToN(false);
  };
  const editCell = (idx: number, which: 'x' | 'y', raw: string) => {
    const v = Number(raw);
    if (!Number.isFinite(v)) return;
    const next = allPairs.map((p) => ({ x: p.x, y: p.y }));
    next[idx][which] = v;
    rewriteLists(next);
  };

  const zoom = (factor: number) => {
    const cx = (vb.x0 + vb.x1) / 2;
    const cy = (vb.y0 + vb.y1) / 2;
    const hw = ((vb.x1 - vb.x0) / 2) * factor;
    const hh = ((vb.y1 - vb.y0) / 2) * factor;
    setView({ x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh });
  };

  const copy = (txt: string) => {
    navigator.clipboard.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const exportPdf = async () => {
    if (!svgRef.current || !canGenerate) return;
    setBusy(true);
    setStatus('Generating PDF…');
    try {
      const { jsPDF } = await import('jspdf');
      // NOTE: the PDF embeds the graph WITHOUT the caption — the PDF is a
      // clean lab document; the caption/signature applies to the PNG export.
      const png = await svgToPng(svgRef.current, 2, 'jpeg');
      const imgUrl = URL.createObjectURL(png);
      const landscape = pdfPreset === 'graph';
      const doc = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
      const pageW = landscape ? 297 : 210;
      const margin = 14;
      let y = margin;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text(title || 'Graph', margin, y);
      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      if (pdfPreset === 'lab') {
        if (studentName) { doc.text(`Student: ${studentName}`, margin, y); y += 6; }
        if (experiment) { doc.text(`Experiment: ${experiment}`, margin, y); y += 6; }
        doc.text(`Date: ${new Date().toLocaleDateString()}`, margin, y); y += 6;
        doc.text(`Graph type: ${graphType === 'scatter-line' ? 'Scatter + line' : graphType}`, margin, y); y += 8;
      } else {
        doc.text(`${xLabel}${xUnit ? ` (${xUnit})` : ''} vs ${yLabel}${yUnit ? ` (${yUnit})` : ''} — ${shownPairs.length} points`, margin, y);
        y += 8;
      }
      const imgW = pageW - margin * 2;
      const imgH = (imgW * H) / W;
      doc.addImage(imgUrl, 'JPEG', margin, y, imgW, imgH);
      y += imgH + 8;
      URL.revokeObjectURL(imgUrl);
      if (pdfPreset !== 'graph') {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('Data values', margin, y);
        y += 7;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        const colX = margin;
        const colY = margin + 45;
        const drawHeader = () => {
          doc.setFont('helvetica', 'bold');
          doc.text('Row', colX, y);
          doc.text('X', colX + 20, y);
          doc.text('Y', colY, y);
          doc.setFont('helvetica', 'normal');
          y += 6;
        };
        drawHeader();
        for (const p of shownPairs) {
          if (y > 280) { doc.addPage(); y = margin; drawHeader(); }
          doc.text(String(p.row), colX, y);
          doc.text(formatNum(p.x), colX + 20, y);
          doc.text(formatNum(p.y), colY, y);
          y += 6;
        }
        if (pdfPreset === 'lab' && notes.trim()) {
          y += 4;
          doc.setFont('helvetica', 'bold');
          doc.text('Notes', margin, y);
          y += 6;
          doc.setFont('helvetica', 'normal');
          const lines = doc.splitTextToSize(notes.trim(), pageW - margin * 2);
          for (const ln of lines) {
            if (y > 280) { doc.addPage(); y = margin; }
            doc.text(ln, margin, y);
            y += 6;
          }
        }
      }
      const fname = `${(title || 'student-graph').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'student-graph'}-${new Date().toISOString().slice(0, 10)}.pdf`;
      doc.save(fname);
      setStatus(`PDF downloaded: ${fname}`);
    } catch (e) {
      setStatus(`PDF export failed: ${e instanceof Error ? e.message : 'unknown error'}`);
    } finally {
      setBusy(false);
    }
  };

  const saveProject = () => {
    const project: GraphProject = {
      schemaVersion: 1,
      app: 'Student Graph Studio',
      title,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      graph: {
        type: graphType,
        xAxis: { label: xLabel, unit: xUnit, min: xMin.trim() === '' ? null : Number(xMin), max: xMax.trim() === '' ? null : Number(xMax) },
        yAxis: { label: yLabel, unit: yUnit, min: yMin.trim() === '' ? null : Number(yMin), max: yMax.trim() === '' ? null : Number(yMax) },
        showGrid,
        showLegend: false,
      },
      datasets: [{ id: 'series-1', name: 'Experiment 1', x: xParse.values, y: yParse.values }],
      notes,
    };
    downloadBlob(new Blob([projectToJson(project)], { type: 'application/json' }), 'student-graph.graphstudio.json');
    setStatus('Project file downloaded (.graphstudio.json, schema v1)');
  };

  const loadProjectFile = async (f: File) => {
    const text = await f.text();
    const { project, error } = projectFromJson(text);
    if (!project) { setStatus(`Could not load project: ${error}`); return; }
    setTitle(project.title);
    setGraphType(project.graph.type);
    setXLabel(project.graph.xAxis.label);
    setXUnit(project.graph.xAxis.unit);
    setYLabel(project.graph.yAxis.label);
    setYUnit(project.graph.yAxis.unit);
    setXMin(project.graph.xAxis.min == null ? '' : String(project.graph.xAxis.min));
    setXMax(project.graph.xAxis.max == null ? '' : String(project.graph.xAxis.max));
    setYMin(project.graph.yAxis.min == null ? '' : String(project.graph.yAxis.min));
    setYMax(project.graph.yAxis.max == null ? '' : String(project.graph.yAxis.max));
    setShowGrid(project.graph.showGrid);
    setNotes(project.notes || '');
    setXText(project.datasets[0].x.join('\n'));
    setYText(project.datasets[0].y.join('\n'));
    setLimitToN(false);
    setView(null);
    setStatus(`Project loaded: ${project.datasets[0].x.length} X values, ${project.datasets[0].y.length} Y values`);
  };

  const sel = selected != null ? shownPairs[selected] : null;
  const parseErrors = [...xParse.errors.map((e) => `X line ${e.line}: "${e.token}" — ${e.reason}`), ...yParse.errors.map((e) => `Y line ${e.line}: "${e.token}" — ${e.reason}`)];

  return (
    <div className="space-y-5 text-sm">
      {/* The graph first — the result is the first thing you see */}
      <div className="rounded-xl border p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-base">{title || 'Your graph'}{canGenerate ? ` — ${shownPairs.length} points` : ''}</div>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={() => zoom(0.8)}>Zoom in</button>
            <button type="button" className="btn-secondary" onClick={() => zoom(1.25)}>Zoom out</button>
            <button type="button" className="btn-secondary" onClick={() => setView(null)}>Fit</button>
          </div>
        </div>
        <p className="text-neutral-500">Drag the graph to pan. Tap a point to see its values.</p>
        {canGenerate ? (
          <div ref={graphWrapRef} className="relative">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="w-full rounded-lg border bg-white touch-none select-none"
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              panRef.current = { sx: e.clientX, sy: e.clientY, v: vb };
              (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const p = panRef.current;
              if (!p || !svgRef.current) return;
              const r = svgRef.current.getBoundingClientRect();
              const dx = ((e.clientX - p.sx) / r.width) * (p.v.x1 - p.v.x0);
              const dy = ((e.clientY - p.sy) / r.height) * (p.v.y1 - p.v.y0);
              setView({ x0: p.v.x0 - dx, x1: p.v.x1 - dx, y0: p.v.y0 + dy, y1: p.v.y1 + dy });
            }}
            onPointerUp={() => { panRef.current = null; }}
            onPointerLeave={() => { panRef.current = null; }}
          >
            <text x={W / 2} y={20} textAnchor="middle" fontSize={16} fontWeight={700} fill="#111827" fontFamily="system-ui, sans-serif">{title}</text>
            {showGrid && (
              <g stroke="#e5e7eb" strokeWidth={1}>
                {xTicks.map((t) => <line key={`gx${t}`} x1={px(t)} y1={M.t} x2={px(t)} y2={H - M.b} />)}
                {yTicks.map((t) => <line key={`gy${t}`} x1={M.l} y1={py(t)} x2={W - M.r} y2={py(t)} />)}
              </g>
            )}
            <line x1={M.l} y1={H - M.b} x2={W - M.r} y2={H - M.b} stroke="#111827" strokeWidth={1.5} />
            <line x1={M.l} y1={M.t} x2={M.l} y2={H - M.b} stroke="#111827" strokeWidth={1.5} />
            {xTicks.map((t) => (
              <text key={`tx${t}`} x={px(t)} y={H - M.b + 18} textAnchor="middle" fontSize={11} fill="#374151" fontFamily="system-ui, sans-serif">{formatNum(t)}</text>
            ))}
            {yTicks.map((t) => (
              <text key={`ty${t}`} x={M.l - 8} y={py(t) + 4} textAnchor="end" fontSize={11} fill="#374151" fontFamily="system-ui, sans-serif">{formatNum(t)}</text>
            ))}
            <text x={(M.l + W - M.r) / 2} y={H - 8} textAnchor="middle" fontSize={12} fontWeight={600} fill="#111827" fontFamily="system-ui, sans-serif">{xLabel}{xUnit ? ` (${xUnit})` : ''}</text>
            <text x={16} y={(M.t + H - M.b) / 2} textAnchor="middle" fontSize={12} fontWeight={600} fill="#111827" fontFamily="system-ui, sans-serif" transform={`rotate(-90 16 ${(M.t + H - M.b) / 2})`}>{yLabel}{yUnit ? ` (${yUnit})` : ''}</text>
            {graphType !== 'scatter' && (
              <polyline points={shownPairs.map((p) => `${px(p.x)},${py(p.y)}`).join(' ')} fill="none" stroke={lineColor} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            )}
            {shownPairs.map((p, i) => (
              <g key={p.row}>
                <circle
                  cx={px(p.x)} cy={py(p.y)} r={selected === i ? 8 : 4.5} fill={pointColor} stroke="#ffffff" strokeWidth={1.5}
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onMouseEnter={() => setSelected(i)}
                  onClick={() => setSelected(i)}
                />
                {showPointLabels && (
                  <text x={px(p.x) + 8} y={py(p.y) - 8} fontSize={10} fill="#111827" fontFamily="system-ui, sans-serif">({formatNum(p.x)}, {formatNum(p.y)})</text>
                )}
              </g>
            ))}
          </svg>
            <CaptionDragChip caption={caption} onChange={setCaption} containerRef={graphWrapRef} />
          </div>
        ) : (
          <div className="rounded-lg border border-dashed p-8 text-center text-neutral-500">Your graph appears here — paste numbers below and it draws itself.</div>
        )}
        <div className="rounded-lg bg-neutral-100 dark:bg-neutral-800 px-3 py-2 font-mono">
          {sel ? `Point row ${sel.row}: (${formatNum(sel.x)}, ${formatNum(sel.y)}) — ${xLabel} vs ${yLabel}` : 'Tap a point to see its values.'}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-neutral-500">PDF:</span>
          {([['graph', 'Graph only'], ['graph-values', 'Graph + values'], ['lab', 'Lab report']] as const).map(([v, label]) => (
            <button key={v} type="button" className={pdfPreset === v ? 'btn-primary' : 'btn-secondary'} onClick={() => setPdfPreset(v)}>{label}</button>
          ))}
        </div>
        {pdfPreset === 'lab' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">Student name <input value={studentName} onChange={(e) => setStudentName(e.target.value)} className="input-field mt-1" /></label>
            <label className="block">Experiment <input value={experiment} onChange={(e) => setExperiment(e.target.value)} className="input-field mt-1" /></label>
            <label className="block sm:col-span-2">Notes <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="input-field mt-1" /></label>
          </div>
        )}
        <CaptionControls caption={caption} onChange={setCaption} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" disabled={!canGenerate || busy} onClick={exportPdf}>{busy ? 'Generating…' : 'Download PDF'}</button>
          <button type="button" className="btn-secondary" disabled={!canGenerate} onClick={async () => {
            if (!svgRef.current) return;
            const blob = await svgToPng(svgRef.current, 2, 'png', caption);
            downloadBlob(blob, 'student-graph.png');
            setStatus('PNG downloaded (1280×840)');
          }}>Download PNG</button>
          <button type="button" className="btn-secondary" disabled={!canGenerate} onClick={() => {
            if (!svgRef.current) return;
            const xml = new XMLSerializer().serializeToString(svgRef.current);
            downloadBlob(new Blob([xml], { type: 'image/svg+xml' }), 'student-graph.svg');
            setStatus('SVG downloaded');
          }}>Download SVG</button>
          <button type="button" className="btn-secondary" onClick={saveProject}>Save project</button>
          <label className="btn-secondary cursor-pointer">Load project
            <input type="file" accept=".json" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) await loadProjectFile(f);
              e.target.value = '';
            }} />
          </label>
        </div>
        {status && <div className="rounded-lg bg-neutral-100 dark:bg-neutral-800 px-3 py-2">{status}</div>}
        <p className="text-neutral-500">Everything runs on your device — no upload, no account.</p>
      </div>

      {/* Your numbers */}
      <div className="rounded-xl border p-4 space-y-3">
        <div className="font-bold text-base">Your numbers</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">X values
            <textarea rows={7} value={xText} onChange={(e) => setXText(e.target.value)} className="input-field font-mono mt-1" placeholder={'0\n1\n2\n3'} />
          </label>
          <label className="block">Y values
            <textarea rows={7} value={yText} onChange={(e) => setYText(e.target.value)} className="input-field font-mono mt-1" placeholder={'0\n2\n4\n6'} />
          </label>
        </div>
        <p className="text-neutral-500">One number per line. Each X row pairs with the same Y row. Commas, tabs and spaces work too.</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 font-mono">X: {xParse.values.length} values</span>
          <span className="rounded-full bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 font-mono">Y: {yParse.values.length} values</span>
          <span className={`rounded-full px-2.5 py-1 font-medium ${validation.valid ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
            {validation.message}
          </span>
        </div>
        {parseErrors.length > 0 && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 p-2.5 text-red-800 dark:text-red-200">
            <div className="font-bold">Values that could not be parsed (not plotted):</div>
            {parseErrors.slice(0, 6).map((m, i) => <div key={i}>• {m}</div>)}
            {parseErrors.length > 6 && <div>• …and {parseErrors.length - 6} more</div>}
          </div>
        )}
        {!validation.valid && validation.unmatchedSide && (
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 p-2.5 space-y-2">
            <div>Extra {validation.unmatchedSide.toUpperCase()} values with no pair: <strong>{validation.unmatchedValues.join(', ')}</strong></div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={() => rewriteLists(allPairs)}>Remove extra values (keep first {validation.pairCount} pairs)</button>
              <button type="button" className={limitToN ? 'btn-primary' : 'btn-secondary'} onClick={() => setLimitToN(!limitToN)}>
                {limitToN ? '✓ Using only first ' + validation.pairCount + ' pairs' : `Use only first ${validation.pairCount} pairs (excluded: ${validation.unmatchedValues.join(', ')})`}
              </button>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-neutral-500">Examples:</span>
          {Object.keys(EXAMPLES).map((name) => (
            <button key={name} type="button" className="btn-secondary" onClick={() => { setXText(EXAMPLES[name].x); setYText(EXAMPLES[name].y); setLimitToN(false); setView(null); }}>{name}</button>
          ))}
          <button type="button" className="btn-secondary" onClick={() => { setXText(''); setYText(''); setLimitToN(false); setView(null); }}>Clear</button>
        </div>
        <details className="rounded-lg border p-3">
          <summary className="cursor-pointer font-medium">Paste two-column data (from a spreadsheet)</summary>
          <p className="mt-1 text-neutral-500">Paste tab- or comma-separated X&nbsp;Y rows (one pair per line). Decimal point + comma delimiter; a comma is never a decimal separator here.</p>
          <textarea rows={4} value={twoCol} onChange={(e) => setTwoCol(e.target.value)} className="input-field font-mono mt-2" placeholder={'0\t0\n1\t2\n2\t4'} />
          <button type="button" className="btn-primary mt-2" onClick={() => {
            const r = parseTwoColumnText(twoCol);
            if (r.x.length) { setXText(r.x.join('\n')); setYText(r.y.join('\n')); setLimitToN(false); setView(null); setStatus(`Two-column paste: ${r.x.length} pairs${r.errors.length ? `, ${r.errors.length} bad row(s) skipped` : ''}`); }
            else setStatus(`Two-column paste failed: ${r.errors[0]?.reason || 'no valid rows'}`);
          }}>Fill X and Y from two columns</button>
        </details>
        <div className="flex flex-wrap gap-2">
          <label className="btn-secondary cursor-pointer">Import CSV / TSV file
            <input type="file" accept=".csv,.tsv,.txt" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const text = await f.text();
              const r = parseTwoColumnText(text);
              if (r.x.length) { setXText(r.x.join('\n')); setYText(r.y.join('\n')); setStatus(`Imported ${r.x.length} pairs from ${f.name}`); }
              else { const s = parseNumericList(text); if (s.values.length) { setXText(s.values.join('\n')); setStatus(`Imported ${s.values.length} X values from ${f.name} (single column)`); } else setStatus(`Could not read ${f.name}: no numbers found`); }
              e.target.value = '';
            }} />
          </label>
        </div>
      </div>

      {/* Values table — hidden until needed */}
      <details className="rounded-xl border p-4">
        <summary className="cursor-pointer font-bold text-base">See and edit your values{shownPairs.length ? ` (${shownPairs.length} pairs)` : ''}</summary>
        <div className="space-y-3 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={sortX ? 'btn-primary' : 'btn-secondary'} onClick={() => setSortX(!sortX)} title="Order matters for time series — off by default">{sortX ? '✓ Sorted by X' : 'Sort by X (opt-in)'}</button>
            <button type="button" className="btn-secondary" onClick={() => copy(shownPairs.map((p) => `${p.x}\t${p.y}`).join('\n'))}>{copied ? 'Copied!' : 'Copy table (TSV)'}</button>
            <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([['x', 'y'].join(',') + '\n' + shownPairs.map((p) => `${p.x},${p.y}`).join('\n')], { type: 'text/csv' }), 'student-graph-data.csv')}>Download CSV</button>
          </div>
        </div>
        {shownPairs.length === 0 ? (
          <div className="text-neutral-500 py-4 text-center">No pairs to show yet — fix the mismatch above or paste values.</div>
        ) : (
          <div className="max-h-72 overflow-auto rounded-lg border">
            <table className="w-full font-mono">
              <thead className="sticky top-0 bg-neutral-100 dark:bg-neutral-800">
                <tr><th className="text-left p-2">#</th><th className="text-left p-2">X</th><th className="text-left p-2">Y</th><th className="p-2" /></tr>
              </thead>
              <tbody>
                {shownPairs.map((p, i) => (
                  <tr key={p.row} className={selected === i ? 'bg-indigo-100 dark:bg-indigo-900/50' : ''} onClick={() => setSelected(i)}>
                    <td className="p-1.5 pl-2">{p.row}</td>
                    <td className="p-1"><input value={p.x} onChange={(e) => editCell(i, 'x', e.target.value)} className="input-field !py-1 font-mono w-28" /></td>
                    <td className="p-1"><input value={p.y} onChange={(e) => editCell(i, 'y', e.target.value)} className="input-field !py-1 font-mono w-28" /></td>
                    <td className="p-1"><button type="button" className="btn-secondary !py-1" onClick={(e) => { e.stopPropagation(); rewriteLists(allPairs.filter((_, j) => j !== i)); }}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button type="button" className="btn-secondary" onClick={() => {
          const last = allPairs[allPairs.length - 1];
          rewriteLists([...allPairs.map((p) => ({ x: p.x, y: p.y })), { x: last ? last.x + 1 : 0, y: last ? last.y : 0 }]);
        }}>+ Add row</button>
        </div>
      </details>

      {/* Look & labels — hidden until needed */}
      <details className="rounded-xl border p-4">
        <summary className="cursor-pointer font-bold text-base">Make it look right</summary>
        <div className="space-y-3 pt-3">
        <div className="flex flex-wrap gap-2">
          {(['scatter', 'line', 'scatter-line'] as GraphType[]).map((t) => (
            <button key={t} type="button" className={graphType === t ? 'btn-primary' : 'btn-secondary'} onClick={() => setGraphType(t)}>
              {t === 'scatter' ? 'Scatter' : t === 'line' ? 'Line' : 'Scatter + line'}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block">Graph title <input value={title} onChange={(e) => setTitle(e.target.value)} className="input-field mt-1" /></label>
          <label className="block">X label <input value={xLabel} onChange={(e) => setXLabel(e.target.value)} className="input-field mt-1" /></label>
          <label className="block">X unit <input value={xUnit} onChange={(e) => setXUnit(e.target.value)} className="input-field mt-1" placeholder="e.g. s" /></label>
          <label className="block">Y label <input value={yLabel} onChange={(e) => setYLabel(e.target.value)} className="input-field mt-1" /></label>
          <label className="block">Y unit <input value={yUnit} onChange={(e) => setYUnit(e.target.value)} className="input-field mt-1" placeholder="e.g. m" /></label>
          <label className="block">Point colour <input type="color" value={pointColor} onChange={(e) => setPointColor(e.target.value)} className="block h-9 w-full mt-1" /></label>
          <label className="block">Line colour <input type="color" value={lineColor} onChange={(e) => setLineColor(e.target.value)} className="block h-9 w-full mt-1" /></label>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <label className="block">X min (auto) <input value={xMin} onChange={(e) => setXMin(e.target.value)} className="input-field mt-1 font-mono" placeholder="auto" /></label>
          <label className="block">X max (auto) <input value={xMax} onChange={(e) => setXMax(e.target.value)} className="input-field mt-1 font-mono" placeholder="auto" /></label>
          <label className="block">Y min (auto) <input value={yMin} onChange={(e) => setYMin(e.target.value)} className="input-field mt-1 font-mono" placeholder="auto" /></label>
          <label className="block">Y max (auto) <input value={yMax} onChange={(e) => setYMax(e.target.value)} className="input-field mt-1 font-mono" placeholder="auto" /></label>
        </div>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} /> Grid</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={showPointLabels} onChange={(e) => setShowPointLabels(e.target.checked)} /> Value labels on points</label>
        </div>
        </div>
      </details>

    </div>
  );
}
