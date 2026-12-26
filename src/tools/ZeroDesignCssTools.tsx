import React, { useState } from 'react';
import { ToolDef } from '../data/tools';
import { wcagContrastRatio } from '../lib/imageEngine';
import { downloadBlob } from '../lib/sanitize';
import { CaptionOverlay, CaptionControls, drawCaptionOnCanvas, preloadCaptionDrawing, defaultCaption, type CaptionState } from '../components/CaptionOverlay';
import {
  paletteFrom, simulateColorBlindness, formatCss, minifyCss, optimizeSvg, inspectSvg,
  ppiCalc, gridCalc, typeScale, spacingScale, blobCss, noiseDataUri, patternCss,
  meshGradientCss, neumorphismCss, glassCss, neoBrutalismCss, buttonCss, textShadowCss,
  FONT_PAIRINGS, clampCss, type PaletteScheme, type PatternKind, type ShadowLayer,
} from '../lib/designEngine';

const SAMPLE_CSS = `.card {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  padding: 24px;\n  border-radius: 16px;\n  background: #ffffff;\n  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);\n}`;
const SAMPLE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#111"/></svg>';

/** Editable hex field next to a native colour swatch — the swatch alone
 * cannot be typed into, so exact colours (#000000, #4f46e5) were
 * unenterable and untestable. Commits on blur/Enter when the value is a
 * valid 6-digit hex; otherwise restores the current value. */
function HexField({ value, onCommit }: { value: string; onCommit: (hex: string) => void }) {
  return (
    <input
      type="text"
      key={value}
      defaultValue={value}
      spellCheck={false}
      onBlur={(e) => {
        const v = e.target.value.trim();
        if (/^#?[0-9a-fA-F]{6}$/.test(v)) onCommit(v.startsWith('#') ? v : `#${v}`);
        else e.target.value = value;
      }}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
      className="input-field min-w-0 font-mono"
      aria-label="Hex color"
    />
  );
}

export default function ZeroDesignCssTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const [c1, setC1] = useState('#111827');
  const [c2, setC2] = useState('#4f46e5');
  const [c3, setC3] = useState('#ffffff');
  const [angle, setAngle] = useState(135);
  const [radius, setRadius] = useState(16);
  const [blur, setBlur] = useState(24);
  const [neoBlur, setNeoBlur] = useState(0);
  const [offsetY, setOffsetY] = useState(12);
  const [px, setPx] = useState(16);
  const [basePx, setBasePx] = useState(16);
  const [w, setW] = useState(1920);
  const [h, setH] = useState(1080);
  const [svgInput, setSvgInput] = useState(SAMPLE_SVG);
  const [cssInput, setCssInput] = useState(SAMPLE_CSS);
  const [favText, setFavText] = useState('ZP');
  const [copied, setCopied] = useState(false);
  const [copiedLine, setCopiedLine] = useState(-1);
  const [diag, setDiag] = useState(24);
  const [cols, setCols] = useState(12);
  const [gap, setGap] = useState(24);
  const [minPx, setMinPx] = useState(16);

  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // Applies ONLY to svg-tools → Export PNG (the one raster-image export
  // here); text-favicon is a 256px icon with no preview — skipped, and
  // every other tool here exports CSS/SVG text, not images.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const [maxPx, setMaxPx] = useState(32);
  const [minVw, setMinVw] = useState(320);
  const [maxVw, setMaxVw] = useState(1200);
  const [ratio, setRatio] = useState(1.25);
  const [spacingBase, setSpacingBase] = useState(8);
  const [blobTl, setBlobTl] = useState(30);
  const [blobTr, setBlobTr] = useState(70);
  const [blobBr, setBlobBr] = useState(60);
  const [blobBl, setBlobBl] = useState(40);
  const [noiseFreq, setNoiseFreq] = useState(0.9);
  const [noiseOct, setNoiseOct] = useState(4);
  const [noiseSeed, setNoiseSeed] = useState(1);
  const [noiseOp, setNoiseOp] = useState(0.5);
  const [patternKind, setPatternKind] = useState<PatternKind>('dots');
  const [patternSize, setPatternSize] = useState(24);
  const [mesh1, setMesh1] = useState('#f472b6');
  const [mesh2, setMesh2] = useState('#818cf8');
  const [mesh3, setMesh3] = useState('#34d399');
  const [meshBase, setMeshBase] = useState('#0f172a');
  const [meshBlobs, setMeshBlobs] = useState([{ x: 20, y: 20, size: 70 }, { x: 80, y: 30, size: 80 }, { x: 50, y: 85, size: 75 }]);
  const [neuDist, setNeuDist] = useState(12);
  const [neuBlur, setNeuBlur] = useState(24);
  const [neuInt, setNeuInt] = useState(12);
  const [neuInset, setNeuInset] = useState(false);
  const [glassOp, setGlassOp] = useState(0.18);
  const [neoX, setNeoX] = useState(6);
  const [neoY, setNeoY] = useState(6);
  const [neoBorder, setNeoBorder] = useState(3);
  const [btnText, setBtnText] = useState('Click me');
  const [btnPadX, setBtnPadX] = useState(24);
  const [btnPadY, setBtnPadY] = useState(12);
  const [shadowText, setShadowText] = useState('Hello');
  const [layers, setLayers] = useState<ShadowLayer[]>([
    { x: 0, y: 4, blur: 8, color: '#000000' },
    { x: 0, y: 0, blur: 2, color: '#4f46e5' },
  ]);
  const [paletteScheme, setPaletteScheme] = useState<PaletteScheme>('analogous');
  const [cvdType, setCvdType] = useState<'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia'>('deuteranopia');
  const [pairingIdx, setPairingIdx] = useState(0);
  const [playgroundCss, setPlaygroundCss] = useState('background: linear-gradient(135deg, #4f46e5, #ec4899);\ncolor: #ffffff;\nborder-radius: 16px;\npadding: 24px;');
  const [fontSample, setFontSample] = useState('The quick brown fox jumps over the lazy dog 1234567890');
  const [svgTab, setSvgTab] = useState<'optimize' | 'inspect' | 'export'>('optimize');

  const copy = (txt: string) => { navigator.clipboard.writeText(txt); setCopied(true); setTimeout(() => setCopied(false), 1200); };
  const dl = (txt: string, name: string, type = 'text/plain') => downloadBlob(new Blob([txt], { type }), name);

  if (s === 'contrast-checker') {
    const ratio = wcagContrastRatio(c1, c3);
    const verdict = `Contrast ${ratio.toFixed(2)}:1 — AA Normal ${ratio >= 4.5 ? 'PASS' : 'FAIL'} • AAA ${ratio >= 7 ? 'PASS' : 'FAIL'} • AA Large ${ratio >= 3 ? 'PASS' : 'FAIL'}`;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Foreground
            <span className="flex gap-2">
              <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="block h-10 w-14 shrink-0 rounded border" />
              <HexField value={c1} onCommit={setC1} />
            </span>
          </label>
          <label>Background
            <span className="flex gap-2">
              <input type="color" value={c3} onChange={(e) => setC3(e.target.value)} className="block h-10 w-14 shrink-0 rounded border" />
              <HexField value={c3} onCommit={setC3} />
            </span>
          </label>
        </div>
        <div style={{ backgroundColor: c3, color: c1 }} className="rounded-xl border p-8 text-center">
          <div className="text-3xl font-bold">{ratio.toFixed(2)}:1</div>
          <div className="mt-1">AA Normal: {ratio >= 4.5 ? 'PASS' : 'FAIL'} • AAA: {ratio >= 7 ? 'PASS' : 'FAIL'} • AA Large: {ratio >= 3 ? 'PASS' : 'FAIL'}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(verdict)}>{copied ? 'Copied!' : 'Copy result'}</button>
          <button type="button" className="btn-secondary" onClick={() => dl(`${verdict}\nForeground: ${c1}\nBackground: ${c3}\n`, 'contrast-report.txt')}>Download report</button>
        </div>
      </div>
    );
  }

  if (s === 'svg-optimizer' || s === 'svg-inspector' || s === 'svg-tools') {
    const opt = optimizeSvg(svgInput);
    const insp = inspectSvg(svgInput);
    const tab = s === 'svg-optimizer' ? 'optimize' : s === 'svg-inspector' ? 'inspect' : svgTab;
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={6} value={svgInput} onChange={(e) => setSvgInput(e.target.value)} className="input-field font-mono" placeholder="Paste SVG…" />
        {s === 'svg-tools' && (
          <div className="flex gap-2">
            {(['optimize', 'inspect', 'export'] as const).map((t) => (
              <button key={t} type="button" className={svgTab === t ? 'btn-primary' : 'btn-secondary'} onClick={() => setSvgTab(t)}>{t === 'optimize' ? 'Optimize' : t === 'inspect' ? 'Inspect' : 'Export PNG'}</button>
            ))}
          </div>
        )}
        {tab === 'optimize' && (
          <>
            <div className="rounded-xl border p-3 font-mono">
              In: <strong>{opt.inBytes} B</strong> → Out: <strong>{opt.outBytes} B</strong> • <strong>{opt.savedPercent}% smaller</strong>
              {opt.removed.length > 0 && <div className="mt-1 text-neutral-500">Removed: {opt.removed.join(', ')}</div>}
              {opt.removed.length === 0 && <div className="mt-1 text-neutral-500">Nothing to remove — already tight.</div>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={() => copy(opt.svg)}>{copied ? 'Copied!' : `Copy optimized SVG (${opt.outBytes} B)`}</button>
              <button type="button" className="btn-secondary" onClick={() => dl(opt.svg, 'optimized.svg', 'image/svg+xml')}>Download .svg</button>
            </div>
            <pre className="rounded-xl border p-3 font-mono overflow-auto max-h-64">{opt.svg}</pre>
          </>
        )}
        {tab === 'inspect' && (
          <div className="rounded-xl border p-3 font-mono space-y-1">
            <div>viewBox: {insp.viewBox || '—'} • size: {insp.width || '?'} × {insp.height || '?'}</div>
            <div>Elements: {Object.entries(insp.counts).map(([t, n]) => `${t} ×${n}`).join(', ') || 'none'}</div>
            <div className="max-h-64 overflow-auto">
              {insp.elements.map((el, i) => (
                <div key={i} style={{ paddingLeft: el.depth * 14 }}>
                  {'├─ '}{el.tag}{el.attrs.length > 0 && ` (${el.attrs.slice(0, 3).map((a) => `${a.name}=${a.value}`).join(' ')})`}
                </div>
              ))}
              {insp.elements.length === 0 && <div>No SVG elements found.</div>}
            </div>
          </div>
        )}
        {tab === 'export' && (
          <div className="space-y-3">
            <CaptionControls caption={caption} onChange={setCaption} />
            {/* Preview is a fixed 512×512 box (the export size) — the raw
                SVG data URL has no intrinsic dimensions, so without this the
                preview collapses to 0px and the caption chip has nothing to
                sit on. */}
            <CaptionOverlay src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgInput)}`} alt="SVG preview" caption={caption} onChange={setCaption} className="relative block w-full max-w-[512px] aspect-square rounded-xl border overflow-hidden bg-white" imgClassName="block h-full w-full object-contain" />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={() => {
                const img = new Image();
                const url = URL.createObjectURL(new Blob([svgInput], { type: 'image/svg+xml' }));
                img.onload = async () => {
                  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
                  const ctx = c.getContext('2d')!;
                  ctx.drawImage(img, 0, 0, 512, 512);
                  // Burn the caption/signature into the exported PNG.
                  await preloadCaptionDrawing(caption);
                  drawCaptionOnCanvas(ctx, caption, 512, 512);
                  c.toBlob((b) => b && downloadBlob(b, 'svg_export.png'), 'image/png');
                  URL.revokeObjectURL(url);
                };
                img.src = url;
              }}>Export as 512px PNG</button>
              <button type="button" className="btn-secondary" onClick={() => copy(`data:image/svg+xml,${encodeURIComponent(svgInput)}`)}>{copied ? 'Copied!' : 'Copy data URI'}</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (s === 'text-favicon') {
    const gen = () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = c1; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = c3; ctx.font = 'bold 120px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(favText.slice(0, 3), 128, 134);
      c.toBlob((b) => b && downloadBlob(b, 'favicon.png'), 'image/png');
    };
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <input value={favText} onChange={(e) => setFavText(e.target.value)} placeholder="Letters (e.g. ZP)" className="input-field" />
          <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="h-9 w-full" />
          <input type="color" value={c3} onChange={(e) => setC3(e.target.value)} className="h-9 w-full" />
        </div>
        <button type="button" className="btn-primary" onClick={gen}>Download 256×256 Favicon PNG</button>
      </div>
    );
  }

  if (s === 'px-to-rem' || s === 'clamp-generator') {
    const rem = (px / Math.max(1, basePx)).toFixed(4);
    const clamp = clampCss(px, Math.round(px * 2), 320, 1200);
    const out = s === 'px-to-rem' ? `${rem}rem` : clamp.clamp;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Target Size (px) <input type="number" value={px} onChange={(e) => setPx(Number(e.target.value))} className="input-field" /></label>
          <label>Root Font Size (px) <input type="number" value={basePx} onChange={(e) => setBasePx(Number(e.target.value))} className="input-field" /></label>
        </div>
        <div className="rounded-xl border p-4 font-mono space-y-1">
          <div>{px}px = <strong>{rem}rem</strong></div>
          <div>Fluid Clamp: <strong>{clamp.clamp}</strong> <span className="text-neutral-500">(slope {clamp.slope.toFixed(2)}vw, intercept {clamp.intercept.toFixed(2)}px — the real formula, not a guess)</span></div>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(out)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
          <button type="button" className="btn-secondary" onClick={() => dl(out, 'size.css', 'text/css')}>Download .css</button>
        </div>
      </div>
    );
  }

  if (s === 'type-scale') {
    const valid = Number.isFinite(basePx) && basePx > 0 && basePx <= 512 && Number.isFinite(ratio) && ratio > 1;
    const steps = valid ? typeScale(basePx, ratio) : [];
    const css = steps.map((st) => `.text-${st.name.toLowerCase()} { font-size: ${st.clamp}; /* ${st.px}px / ${st.rem}rem */ }`).join('\n');
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Base size (px) <input type="number" value={basePx} onChange={(e) => setBasePx(Number(e.target.value))} className="input-field" /></label>
          <label>Ratio
            <select value={ratio} onChange={(e) => setRatio(Number(e.target.value))} className="input-field mt-1">
              <option value={1.125}>1.125 — Minor second</option>
              <option value={1.25}>1.25 — Major third</option>
              <option value={1.333}>1.333 — Perfect fourth</option>
              <option value={1.5}>1.5 — Perfect fifth</option>
              <option value={1.618}>1.618 — Golden ratio</option>
            </select>
          </label>
        </div>
        {!valid ? (
          <div role="alert" className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/30 p-4 font-mono text-red-700 dark:text-red-300">
            Base size must be between 1px and 512px with a scale ratio above 1.
          </div>
        ) : (
          <div className="rounded-xl border divide-y">
            {steps.map((st) => (
              <div key={st.name} className="flex items-center justify-between gap-3 p-2.5">
                <span className="font-bold w-16">{st.name}</span>
                <span style={{ fontSize: Math.min(32, st.px) }} className="flex-1 truncate">Aa</span>
                <span className="font-mono text-neutral-500">{st.px}px / {st.rem}rem</span>
                <span className="font-mono hidden sm:inline">{st.clamp}</span>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <button type="button" className="btn-primary" disabled={!css} onClick={() => copy(css)}>{copied ? 'Copied!' : 'Copy scale CSS'}</button>
          <button type="button" className="btn-secondary" disabled={!css} onClick={() => dl(css, 'type-scale.css', 'text/css')}>Download .css</button>
        </div>
      </div>
    );
  }

  if (s === 'spacing-calculator') {
    const valid = Number.isFinite(spacingBase) && spacingBase > 0 && spacingBase <= 256;
    const tokens = valid ? spacingScale(spacingBase) : [];
    const css = valid ? `:root {\n${tokens.map((t) => `  ${t.name}: ${t.px}px; /* ${t.rem}rem */`).join('\n')}\n}` : '';
    return (
      <div className="space-y-4 text-xs">
        <label>Base spacing (px) <input type="number" value={spacingBase} onChange={(e) => setSpacingBase(Number(e.target.value))} className="input-field" /></label>
        {!valid ? (
          <div role="alert" className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/30 p-4 font-mono text-red-700 dark:text-red-300">
            Base spacing must be a finite number between 1px and 256px.
          </div>
        ) : (
          <div className="rounded-xl border divide-y">
            {tokens.map((t) => (
              <div key={t.name} className="flex items-center gap-3 p-2.5">
                <span className="font-mono w-24">{t.name}</span>
                <span className="inline-block rounded bg-indigo-500/20" style={{ width: Math.min(240, Math.max(4, t.px)), height: 12 }} />
                <span className="font-mono text-neutral-500">{t.px}px / {t.rem}rem</span>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <button type="button" className="btn-primary" disabled={!css} onClick={() => copy(css)}>{copied ? 'Copied!' : 'Copy CSS variables'}</button>
          <button type="button" className="btn-secondary" disabled={!css} onClick={() => dl(css, 'spacing.css', 'text/css')}>Download .css</button>
        </div>
      </div>
    );
  }

  if (s === 'responsive-font-calculator') {
    const c = clampCss(minPx, maxPx, minVw, maxVw);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Min font size (px) <input type="number" value={minPx} onChange={(e) => setMinPx(Number(e.target.value))} className="input-field" /></label>
          <label>Max font size (px) <input type="number" value={maxPx} onChange={(e) => setMaxPx(Number(e.target.value))} className="input-field" /></label>
          <label>Min viewport (px) <input type="number" value={minVw} onChange={(e) => setMinVw(Number(e.target.value))} className="input-field" /></label>
          <label>Max viewport (px) <input type="number" value={maxVw} onChange={(e) => setMaxVw(Number(e.target.value))} className="input-field" /></label>
        </div>
        <div className="rounded-xl border p-4 font-mono space-y-1">
          <div>font-size: <strong>{c.clamp}</strong></div>
          <div className="text-neutral-500">slope {c.slope.toFixed(2)}vw + intercept {c.intercept.toFixed(2)}px — at {minVw}px the font is {minPx}px, at {maxVw}px it is {maxPx}px.</div>
          <div style={{ fontSize: `clamp(${minPx}px, ${c.intercept.toFixed(2)}px + ${c.slope.toFixed(2)}vw, ${maxPx}px)` }}>Live preview — this text scales with your window.</div>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(`font-size: ${c.clamp};`)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
          <button type="button" className="btn-secondary" onClick={() => dl(`font-size: ${c.clamp};`, 'fluid-type.css', 'text/css')}>Download .css</button>
        </div>
      </div>
    );
  }

  if (s === 'aspect-ratio' || s === 'resolution-calculator') {
    const validRes = Number.isSafeInteger(w) && w >= 1 && Number.isSafeInteger(h) && h >= 1;
    const gcdBig = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcdBig(b, a % b));
    let ratioText = '—';
    let mpText = '—';
    let totalText = '—';
    let out = '';
    if (validRes) {
      const bw = BigInt(w);
      const bh = BigInt(h);
      const g = gcdBig(bw, bh);
      const totalPx = bw * bh;
      const mpScaled = (totalPx * 100n + 500000n) / 1000000n;
      const mpWhole = mpScaled / 100n;
      const mpFrac = String(mpScaled % 100n).padStart(2, '0');
      ratioText = `${(bw / g).toString()}:${(bh / g).toString()}`;
      mpText = `${mpWhole.toLocaleString('en-US')}.${mpFrac} MP`;
      totalText = totalPx.toLocaleString('en-US');
      out = `Aspect ratio ${ratioText} • ${mpText} • ${w}×${h}px (${totalText} px)`;
    }
    return (
      <div className="space-y-4 text-xs min-w-0">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0">Width (px) <input type="number" min={1} step={1} value={w} onChange={(e) => setW(Number(e.target.value))} className="input-field" /></label>
          <label className="min-w-0">Height (px) <input type="number" min={1} step={1} value={h} onChange={(e) => setH(Number(e.target.value))} className="input-field" /></label>
        </div>
        {validRes ? (
          <div className="rounded-xl border p-4 font-mono space-y-1 min-w-0 overflow-x-auto break-all [overflow-wrap:anywhere]">
            <div>Aspect Ratio: <strong>{ratioText}</strong></div>
            <div>Megapixels: <strong>{mpText}</strong></div>
            <div>Total pixels: <strong>{totalText}</strong></div>
          </div>
        ) : (
          <div className="rounded-xl border border-red-200 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30 p-3 text-red-700 dark:text-red-300">
            Enter positive whole-number dimensions (up to {Number.MAX_SAFE_INTEGER.toLocaleString('en-US')} px).
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!validRes} className="btn-primary disabled:opacity-50" onClick={() => validRes && copy(out)}>{copied ? 'Copied!' : 'Copy result'}</button>
          <button type="button" disabled={!validRes} className="btn-secondary disabled:opacity-50" onClick={() => validRes && dl(out, 'aspect-ratio.txt')}>Download report</button>
        </div>
      </div>
    );
  }

  if (s === 'viewport-calculator') {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio : 1;
    const pxVal = px;
    const toVw = vw > 0 ? ((pxVal / vw) * 100).toFixed(2) : '—';
    const toVh = vh > 0 ? ((pxVal / vh) * 100).toFixed(2) : '—';
    return (
      <div className="space-y-4 text-xs">
        <div className="rounded-xl border p-4 font-mono space-y-1">
          <div>Your viewport: <strong>{vw}×{vh}px</strong> • DPR: <strong>{dpr}</strong> • CSS pixels: <strong>{vw}×{vh}</strong></div>
        </div>
        <label>Pixels to convert <input type="number" value={px} onChange={(e) => setPx(Number(e.target.value))} className="input-field" /></label>
        <div className="rounded-xl border p-4 font-mono space-y-1">
          <div>{pxVal}px = <strong>{toVw}vw</strong> (of {vw}px width)</div>
          <div>{pxVal}px = <strong>{toVh}vh</strong> (of {vh}px height)</div>
          <div>100vw = {vw}px • 100vh = {vh}px</div>
        </div>
        <button type="button" className="btn-primary" onClick={() => copy(`${pxVal}px = ${toVw}vw = ${toVh}vh`)}>{copied ? 'Copied!' : 'Copy conversion'}</button>
      </div>
    );
  }

  if (s === 'dpi-calculator') {
    const r = ppiCalc(w, h, diag);
    const diagPx = Math.hypot(w, h);
    const validDpi =
      Number.isFinite(w) && w > 0 &&
      Number.isFinite(h) && h > 0 &&
      Number.isFinite(diag) && diag > 0 &&
      Number.isFinite(r.ppi) && r.ppi > 0 &&
      Number.isFinite(diagPx);
    const copyText = validDpi ? `${r.ppi.toFixed(1)} PPI — print ${r.printWIn.toFixed(2)} × ${r.printHIn.toFixed(2)} in at 300 DPI` : '';
    return (
      <div className="space-y-4 text-xs min-w-0">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="min-w-0">Width (px) <input type="number" min={1} value={w} onChange={(e) => setW(Number(e.target.value))} className="input-field" /></label>
          <label className="min-w-0">Height (px) <input type="number" min={1} value={h} onChange={(e) => setH(Number(e.target.value))} className="input-field" /></label>
          <label className="min-w-0">Diagonal (inches) <input type="number" min={0.1} step={0.1} value={diag} onChange={(e) => setDiag(Number(e.target.value))} className="input-field" /></label>
        </div>
        {validDpi ? (
          <div className="rounded-xl border p-4 font-mono space-y-1 break-all [overflow-wrap:anywhere]">
            <div>Pixels per inch: <strong>{r.ppi.toFixed(1)} PPI</strong></div>
            <div>Print size at 300 DPI: <strong>{r.printWIn.toFixed(2)} × {r.printHIn.toFixed(2)} in</strong></div>
            <div>Diagonal pixels: <strong>{Math.round(diagPx).toLocaleString('en-US')}px</strong></div>
          </div>
        ) : (
          <div className="rounded-xl border border-red-200 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30 p-3 text-red-700 dark:text-red-300">
            Enter positive finite values for width, height, and screen diagonal (inches).
          </div>
        )}
        <button type="button" disabled={!validDpi} className="btn-primary disabled:opacity-50" onClick={() => validDpi && copy(copyText)}>{copied ? 'Copied!' : 'Copy result'}</button>
      </div>
    );
  }

  if (s === 'grid-calculator') {
    const validGrid = Number.isFinite(w) && w > 0 && Number.isInteger(cols) && cols >= 1 && cols <= 64 && Number.isFinite(gap) && gap >= 0;
    const totalGap = validGrid ? (cols - 1) * gap : 0;
    const g = validGrid ? gridCalc(w, cols, gap) : null;
    const previewGap = Math.min(gap, 12);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <label>Container width (px) <input type="number" value={w} onChange={(e) => setW(Number(e.target.value))} className="input-field" /></label>
          <label>Columns (1–64) <input type="number" min={1} max={64} value={cols} onChange={(e) => setCols(Number(e.target.value))} className="input-field" /></label>
          <label>Gap (px) <input type="number" min={0} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="input-field" /></label>
        </div>
        {!validGrid || !g || !Number.isFinite(g.colWidth) ? (
          <div role="alert" className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/30 p-4 font-mono text-red-700 dark:text-red-300">
            Enter a positive container width, 1–64 integer columns, and a non-negative gap.
          </div>
        ) : (
          <>
            <div className="rounded-xl border p-4 font-mono space-y-1">
              <div>Column width: <strong>{g.colWidth.toFixed(1)}px</strong> each ({cols} columns, {gap}px gaps){g.colWidth <= 0 ? ' — gaps exceed container width' : ''}</div>
              <div>Total gaps: {totalGap}px</div>
            </div>
            <div className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{g.css}</div>
            <div className="flex gap-2">
              <button type="button" className="btn-primary" onClick={() => copy(g.css)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
              <button type="button" className="btn-secondary" onClick={() => dl(g.css, 'grid.css', 'text/css')}>Download .css</button>
            </div>
            <div className="w-full max-w-full overflow-x-auto rounded-xl border p-2">
              <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(24px, 1fr))`, gap: `${previewGap}px` }}>
                {Array.from({ length: cols }).map((_, i) => (
                  <div key={i} className="rounded bg-indigo-500/30 py-2 text-center font-mono text-[10px]">{i + 1}</div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  if (s === 'css-formatter' || s === 'css-minifier') {
    const isMin = s === 'css-minifier';
    const out = isMin ? minifyCss(cssInput) : formatCss(cssInput);
    const saved = Math.max(0, Math.round(((cssInput.length - out.length) / Math.max(1, cssInput.length)) * 100));
    return (
      <div className="space-y-3 text-xs">
        <textarea rows={7} value={cssInput} onChange={(e) => setCssInput(e.target.value)} placeholder="Paste CSS..." className="input-field font-mono" />
        <div className="rounded-xl border p-3 font-mono">
          {isMin ? `In ${cssInput.length} B → ${out.length} B • ${saved}% smaller` : `Formatted ${cssInput.length} B → ${out.length} B (one declaration per line, missing semicolons restored)`}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(out)}>{copied ? 'Copied!' : `Copy ${isMin ? 'Minified' : 'Formatted'} CSS`}</button>
          <button type="button" className="btn-secondary" onClick={() => dl(out, isMin ? 'minified.css' : 'formatted.css', 'text/css')}>Download .css</button>
        </div>
        <pre className="rounded-xl border p-3 font-mono overflow-auto max-h-64 whitespace-pre-wrap">{out}</pre>
      </div>
    );
  }

  if (s === 'palette-generator') {
    const palette = paletteFrom(c1, paletteScheme);
    const css = `:root {\n${palette.map((hex, i) => `  --color-${i + 1}: ${hex};`).join('\n')}\n}`;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Base color
            <span className="flex gap-2">
              <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="block h-10 w-14 shrink-0 rounded border" />
              <HexField value={c1} onCommit={setC1} />
            </span>
          </label>
          <label>Scheme
            <select value={paletteScheme} onChange={(e) => setPaletteScheme(e.target.value as PaletteScheme)} className="input-field mt-1">
              <option value="analogous">Analogous</option>
              <option value="complementary">Complementary</option>
              <option value="triadic">Triadic</option>
              <option value="split">Split complementary</option>
              <option value="mono">Monochrome</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {palette.map((hex) => (
            <button key={hex} type="button" onClick={() => copy(hex)} className="rounded-xl border p-2 text-center" title="Click to copy hex">
              <span className="block h-14 rounded-lg" style={{ backgroundColor: hex }} />
              <span className="font-mono mt-1 block">{hex}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(css)}>{copied ? 'Copied!' : 'Copy CSS variables'}</button>
          <button type="button" className="btn-secondary" onClick={() => dl(css, 'palette.css', 'text/css')}>Download .css</button>
        </div>
      </div>
    );
  }

  if (s === 'color-blindness-simulator') {
    const types = ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'] as const;
    return (
      <div className="space-y-4 text-xs">
        <label>Color to test
          <span className="flex gap-2">
            <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="block h-10 w-14 shrink-0 rounded border" />
            <HexField value={c1} onCommit={setC1} />
          </span>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border p-4 text-center">
            <div className="h-16 rounded-lg" style={{ backgroundColor: c1 }} />
            <div className="font-mono mt-2">Original {c1}</div>
          </div>
          {types.map((t) => (
            <div key={t} className="rounded-xl border p-4 text-center">
              <div className="h-16 rounded-lg" style={{ backgroundColor: simulateColorBlindness(c1, t) }} />
              <div className="font-mono mt-2 capitalize">{t}: {simulateColorBlindness(c1, t)}</div>
            </div>
          ))}
        </div>
        <p className="text-neutral-500">Simulated with the Machado matrices (protanopia / deuteranopia / tritanopia / achromatopsia). Check that text on this color stays readable in every view — pair it with the contrast checker.</p>
        <button type="button" className="btn-primary" onClick={() => copy(types.map((t) => `${t}: ${simulateColorBlindness(c1, t)}`).join('\n'))}>{copied ? 'Copied!' : 'Copy all simulations'}</button>
      </div>
    );
  }

  if (s === 'css-blob-generator') {
    const br = blobCss(blobTl, blobTr, blobBr, blobBl);
    const css = `border-radius: ${br};`;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Top-left ({blobTl}%) <input type="range" min={0} max={100} value={blobTl} onChange={(e) => setBlobTl(Number(e.target.value))} className="w-full" /></label>
          <label>Top-right ({blobTr}%) <input type="range" min={0} max={100} value={blobTr} onChange={(e) => setBlobTr(Number(e.target.value))} className="w-full" /></label>
          <label>Bottom-right ({blobBr}%) <input type="range" min={0} max={100} value={blobBr} onChange={(e) => setBlobBr(Number(e.target.value))} className="w-full" /></label>
          <label>Bottom-left ({blobBl}%) <input type="range" min={0} max={100} value={blobBl} onChange={(e) => setBlobBl(Number(e.target.value))} className="w-full" /></label>
        </div>
        <div className="flex items-center justify-center rounded-xl border bg-neutral-100 dark:bg-neutral-900 p-8">
          <div className="flex h-40 w-40 items-center justify-center bg-indigo-500 text-white font-bold" style={{ borderRadius: br }}>Blob</div>
        </div>
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{css}</pre>
        <button type="button" className="btn-primary" onClick={() => copy(css)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
      </div>
    );
  }

  if (s === 'css-noise-generator' || s === 'noise-texture-generator') {
    const uri = noiseDataUri(noiseFreq, noiseOct, noiseSeed, noiseOp);
    const css = `background-image: url("${uri}");`;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Frequency ({noiseFreq}) <input type="range" min={0.1} max={3} step={0.1} value={noiseFreq} onChange={(e) => setNoiseFreq(Number(e.target.value))} className="w-full" /></label>
          <label>Octaves ({noiseOct}) <input type="range" min={1} max={8} value={noiseOct} onChange={(e) => setNoiseOct(Number(e.target.value))} className="w-full" /></label>
          <label>Seed ({noiseSeed}) <input type="range" min={1} max={10} value={noiseSeed} onChange={(e) => setNoiseSeed(Number(e.target.value))} className="w-full" /></label>
          <label>Opacity ({noiseOp}) <input type="range" min={0.05} max={1} step={0.05} value={noiseOp} onChange={(e) => setNoiseOp(Number(e.target.value))} className="w-full" /></label>
        </div>
        <div className="h-40 rounded-xl border" style={{ backgroundImage: `url("${uri}")`, backgroundColor: '#e5e7eb' }} />
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap break-all">{css}</pre>
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(css)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
          <button type="button" className="btn-secondary" onClick={() => copy(uri)}>Copy data URI only</button>
        </div>
      </div>
    );
  }

  if (s === 'css-pattern-generator' || s === 'pattern-generator') {
    const css = patternCss(patternKind, patternSize, c1, c3);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <label>Pattern
            <select value={patternKind} onChange={(e) => setPatternKind(e.target.value as PatternKind)} className="input-field mt-1">
              <option value="dots">Dots</option>
              <option value="grid">Grid</option>
              <option value="stripes">Stripes</option>
              <option value="checker">Checker</option>
              <option value="diagonal">Diagonal</option>
            </select>
          </label>
          <label>Size ({patternSize}px) <input type="range" min={8} max={64} value={patternSize} onChange={(e) => setPatternSize(Number(e.target.value))} className="w-full" /></label>
          <label>Pattern color <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="block h-9 w-full" /></label>
        </div>
        <div className="h-40 rounded-xl border" style={{ background: css }} />
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{`background: ${css};`}</pre>
        <button type="button" className="btn-primary" onClick={() => copy(`background: ${css};`)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
      </div>
    );
  }

  if (s === 'mesh-gradient-generator') {
    const meshColors = [mesh1, mesh2, mesh3];
    const blobs = meshBlobs.map((b, i) => ({ color: meshColors[i], ...b }));
    const css = `background-color: ${meshBase};\nbackground: ${meshGradientCss(blobs)}`;
    const setBlob = (i: number, patch: Partial<{ x: number; y: number; size: number }>) =>
      setMeshBlobs((arr) => arr.map((b, j) => (j === i ? { ...b, ...patch } : b)));
    const randomizeMesh = () => {
      const rnd = () => '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
      setMesh1(rnd()); setMesh2(rnd()); setMesh3(rnd());
      setMeshBlobs((arr) => arr.map(() => ({ x: 10 + Math.round(Math.random() * 80), y: 10 + Math.round(Math.random() * 80), size: 50 + Math.round(Math.random() * 50) })));
    };
    return (
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-end gap-3">
          <label>Base colour <input type="color" value={meshBase} onChange={(e) => setMeshBase(e.target.value)} className="block h-9 w-16" /></label>
          <button type="button" className="btn-secondary" onClick={randomizeMesh}>Randomize</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {blobs.map((b, i) => (
            <div key={i} className="space-y-2 rounded-xl border p-3">
              <label className="flex items-center gap-2">Blob {i + 1} <input type="color" value={b.color} onChange={(e) => [setMesh1, setMesh2, setMesh3][i](e.target.value)} className="h-8 w-12 rounded border" /></label>
              <label>X ({b.x}%)<input type="range" min={0} max={100} value={b.x} onChange={(e) => setBlob(i, { x: Number(e.target.value) })} className="w-full" /></label>
              <label>Y ({b.y}%)<input type="range" min={0} max={100} value={b.y} onChange={(e) => setBlob(i, { y: Number(e.target.value) })} className="w-full" /></label>
              <label>Size ({b.size}%)<input type="range" min={20} max={120} value={b.size} onChange={(e) => setBlob(i, { size: Number(e.target.value) })} className="w-full" /></label>
            </div>
          ))}
        </div>
        <div className="h-48 rounded-xl border" style={{ backgroundColor: meshBase, backgroundImage: meshGradientCss(blobs).replace(/;\s*$/, '') }} />
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{css}</pre>
        <button type="button" className="btn-primary" onClick={() => copy(css)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
      </div>
    );
  }

  if (s === 'neumorphism-generator') {
    const css = neumorphismCss(c3, neuDist, neuBlur, neuInt, neuInset);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Background <input type="color" value={c3} onChange={(e) => setC3(e.target.value)} className="block h-10 w-full rounded border" /></label>
          <label>Distance ({neuDist}px) <input type="range" min={2} max={40} value={neuDist} onChange={(e) => setNeuDist(Number(e.target.value))} className="w-full" /></label>
          <label>Blur ({neuBlur}px) <input type="range" min={0} max={80} value={neuBlur} onChange={(e) => setNeuBlur(Number(e.target.value))} className="w-full" /></label>
          <label>Intensity ({neuInt}) <input type="range" min={2} max={30} value={neuInt} onChange={(e) => setNeuInt(Number(e.target.value))} className="w-full" /></label>
        </div>
        <label className="flex items-center gap-2"><input type="checkbox" checked={neuInset} onChange={(e) => setNeuInset(e.target.checked)} /> Pressed (inset shadows)</label>
        <div className="flex items-center justify-center rounded-xl border p-10" style={{ backgroundColor: c3 }}>
          <div className="flex h-32 w-48 items-center justify-center font-bold" style={{ background: c3, borderRadius: 24, boxShadow: neuInset ? `inset ${neuDist}px ${neuDist}px ${neuBlur}px rgba(0,0,0,0.15), inset -${neuDist}px -${neuDist}px ${neuBlur}px rgba(255,255,255,0.7)` : undefined, ...(neuInset ? {} : { boxShadow: css.split('box-shadow: ')[1]?.replace(';', '') }) }}>Neumorphic</div>
        </div>
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{css}</pre>
        <button type="button" className="btn-primary" onClick={() => copy(css)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
      </div>
    );
  }

  if (s === 'glassmorphism-generator') {
    const css = glassCss(glassOp, blur, radius);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <label>Opacity ({Math.round(glassOp * 100)}%) <input type="range" min={0.05} max={0.6} step={0.01} value={glassOp} onChange={(e) => setGlassOp(Number(e.target.value))} className="w-full" /></label>
          <label>Blur ({blur}px) <input type="range" min={0} max={40} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" /></label>
          <label>Radius ({radius}px) <input type="range" min={0} max={48} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" /></label>
        </div>
        <div className="flex items-center justify-center rounded-xl border p-10" style={{ background: 'linear-gradient(135deg, #f472b6, #818cf8, #34d399)' }}>
          <div className="flex h-32 w-64 items-center justify-center font-bold text-neutral-900" style={{ background: `rgba(255,255,255,${glassOp})`, backdropFilter: `blur(${blur}px)`, WebkitBackdropFilter: `blur(${blur}px)`, borderRadius: radius, border: '1px solid rgba(255,255,255,0.3)', boxShadow: '0 8px 32px rgba(0,0,0,0.15)' }}>Glass card — the color behind shows through</div>
        </div>
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{css}</pre>
        <button type="button" className="btn-primary" onClick={() => copy(css)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
      </div>
    );
  }

  if (s === 'neo-brutalism-generator') {
    const css = neoBrutalismCss(c2, neoX, neoY, neoBlur, radius, neoBorder);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Color <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className="block h-10 w-full rounded border" /></label>
          <label>Offset X ({neoX}px) <input type="range" min={0} max={20} value={neoX} onChange={(e) => setNeoX(Number(e.target.value))} className="w-full" /></label>
          <label>Offset Y ({neoY}px) <input type="range" min={0} max={20} value={neoY} onChange={(e) => setNeoY(Number(e.target.value))} className="w-full" /></label>
          <label>Blur ({neoBlur}px) <input type="range" min={0} max={20} value={neoBlur} onChange={(e) => setNeoBlur(Number(e.target.value))} className="w-full" /></label>
          <label>Radius ({radius}px) <input type="range" min={0} max={32} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" /></label>
          <label>Border ({neoBorder}px) <input type="range" min={1} max={6} value={neoBorder} onChange={(e) => setNeoBorder(Number(e.target.value))} className="w-full" /></label>
        </div>
        <div className="flex items-center justify-center rounded-xl border bg-amber-100 dark:bg-amber-950 p-10">
          <div className="flex h-24 w-48 items-center justify-center font-black" style={{ background: c2, border: `${neoBorder}px solid #000`, borderRadius: radius, boxShadow: `${neoX}px ${neoY}px ${neoBlur}px #000` }}>BRUTAL</div>
        </div>
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{css}</pre>
        <button type="button" className="btn-primary" onClick={() => copy(css)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
      </div>
    );
  }

  if (s === 'css-button-generator') {
    const b = buttonCss(c1, c2, '#ffffff', btnPadX, btnPadY, radius, 12);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Button text <input value={btnText} onChange={(e) => setBtnText(e.target.value)} className="input-field" /></label>
          <label>Radius ({radius}px) <input type="range" min={0} max={32} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" /></label>
          <label>Padding X ({btnPadX}px) <input type="range" min={4} max={48} value={btnPadX} onChange={(e) => setBtnPadX(Number(e.target.value))} className="w-full" /></label>
          <label>Padding Y ({btnPadY}px) <input type="range" min={4} max={32} value={btnPadY} onChange={(e) => setBtnPadY(Number(e.target.value))} className="w-full" /></label>
          <label>Gradient start <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="block h-9 w-full" /></label>
          <label>Gradient end <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className="block h-9 w-full" /></label>
        </div>
        <div className="flex items-center gap-4 rounded-xl border p-8">
          <button type="button" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})`, color: '#fff', padding: `${btnPadY}px ${btnPadX}px`, border: 'none', borderRadius: radius, fontWeight: 600, cursor: 'pointer' }}>{btnText}</button>
          <span className="text-neutral-500">Hover state darkens the gradient and lifts the button — see CSS below.</span>
        </div>
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{`.btn {\n${b.css}\n}\n.btn:hover {\n${b.hoverCss}\n}`}</pre>
        <button type="button" className="btn-primary" onClick={() => copy(`.btn {\n${b.css}\n}\n.btn:hover {\n${b.hoverCss}\n}`)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
      </div>
    );
  }

  if (s === 'text-shadow-generator') {
    const css = textShadowCss(layers);
    return (
      <div className="space-y-4 text-xs">
        <label>Text <input value={shadowText} onChange={(e) => setShadowText(e.target.value)} className="input-field" /></label>
        {layers.map((l, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2 rounded-xl border p-3">
            <span className="font-bold">Layer {i + 1}</span>
            <label>X <input type="number" value={l.x} onChange={(e) => setLayers(layers.map((x, j) => j === i ? { ...x, x: Number(e.target.value) } : x))} className="input-field w-16" /></label>
            <label>Y <input type="number" value={l.y} onChange={(e) => setLayers(layers.map((x, j) => j === i ? { ...x, y: Number(e.target.value) } : x))} className="input-field w-16" /></label>
            <label>Blur <input type="number" value={l.blur} onChange={(e) => setLayers(layers.map((x, j) => j === i ? { ...x, blur: Number(e.target.value) } : x))} className="input-field w-16" /></label>
            <input type="color" value={l.color} onChange={(e) => setLayers(layers.map((x, j) => j === i ? { ...x, color: e.target.value } : x))} className="h-9 w-12" />
            <button type="button" className="btn-secondary" onClick={() => setLayers(layers.filter((_, j) => j !== i))}>Remove</button>
          </div>
        ))}
        <button type="button" className="btn-secondary" onClick={() => setLayers([...layers, { x: 0, y: 2, blur: 4, color: '#000000' }])}>+ Add layer</button>
        <div className="rounded-xl border bg-neutral-100 dark:bg-neutral-900 p-8 text-center text-4xl font-black" style={{ textShadow: layers.map((l) => `${l.x}px ${l.y}px ${l.blur}px ${l.color}`).join(', ') }}>{shadowText}</div>
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{css}</pre>
        <button type="button" className="btn-primary" onClick={() => copy(css)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
      </div>
    );
  }

  if (s === 'font-pairing') {
    const p = FONT_PAIRINGS[pairingIdx];
    const css = `h1, h2, h3 { font-family: ${p.heading}; }\nbody { font-family: ${p.body}; }`;
    return (
      <div className="space-y-4 text-xs">
        <label>Pairing
          <select value={pairingIdx} onChange={(e) => setPairingIdx(Number(e.target.value))} className="input-field mt-1">
            {FONT_PAIRINGS.map((f, i) => <option key={f.name} value={i}>{f.name}</option>)}
          </select>
        </label>
        <div className="rounded-xl border p-6 space-y-2">
          <div className="text-3xl font-bold" style={{ fontFamily: p.heading }}>The quick brown fox</div>
          <div className="text-base" style={{ fontFamily: p.body }}>Jumps over the lazy dog. Body copy in {p.body} — readable at small sizes, pairs with the heading above.</div>
          <div className="font-mono text-neutral-500">Heading: {p.heading} • Body: {p.body}</div>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(css)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
          <button type="button" className="btn-secondary" onClick={() => dl(css, 'font-pairing.css', 'text/css')}>Download .css</button>
        </div>
      </div>
    );
  }

  if (s === 'font-inspector') {
    const p = FONT_PAIRINGS[pairingIdx];
    return (
      <div className="space-y-4 text-xs">
        <label>Sample text <input value={fontSample} onChange={(e) => setFontSample(e.target.value)} className="input-field" /></label>
        <label>Font stack
          <select value={pairingIdx} onChange={(e) => setPairingIdx(Number(e.target.value))} className="input-field mt-1">
            {FONT_PAIRINGS.map((f, i) => <option key={f.name} value={i}>{f.name} — {f.heading}</option>)}
          </select>
        </label>
        <div className="rounded-xl border p-6 space-y-3">
          <div style={{ fontFamily: p.heading, fontSize: 32, fontWeight: 700 }}>{fontSample}</div>
          <div style={{ fontFamily: p.body, fontSize: 18 }}>{fontSample}</div>
          <div style={{ fontFamily: p.body, fontSize: 14 }}>{fontSample}</div>
          <div style={{ fontFamily: p.body, fontSize: 12, fontStyle: 'italic' }}>{fontSample}</div>
          <div className="font-mono text-neutral-500">Heading stack: {p.heading} • Body stack: {p.body}</div>
        </div>
        <button type="button" className="btn-primary" onClick={() => copy(`font-family: ${p.body};`)}>{copied ? 'Copied!' : 'Copy body font CSS'}</button>
      </div>
    );
  }

  if (s === 'css-playground') {
    const styleObj: Record<string, string> = {};
    playgroundCss.split(';').forEach((decl) => {
      const [prop, ...rest] = decl.split(':');
      if (!prop || !rest.length) return;
      const camel = prop.trim().replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
      styleObj[camel] = rest.join(':').trim();
    });
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={7} value={playgroundCss} onChange={(e) => setPlaygroundCss(e.target.value)} className="input-field font-mono" placeholder="background: ...; color: ...; border-radius: ...;" />
        <div className="rounded-xl border p-8">
          <div className="p-6" style={styleObj as React.CSSProperties}>Live preview — edit the CSS above and watch this box change.</div>
        </div>
        <button type="button" className="btn-primary" onClick={() => copy(playgroundCss)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
      </div>
    );
  }

  // Visual CSS / Color / Gradient / Shadow studio (border-radius, color-tools,
  // css-shadow, gradient-generator — the slugs that already worked).
  const cssCode =
    s === 'glassmorphism-generator'
      ? `background: rgba(255, 255, 255, 0.18);\nbackdrop-filter: blur(${blur}px);\nborder-radius: ${radius}px;\nborder: 1px solid rgba(255, 255, 255, 0.3);`
      : s === 'neo-brutalism-generator'
      ? `background: ${c2};\nborder: 3px solid #000000;\nborder-radius: ${radius}px;\nbox-shadow: 6px 6px 0px #000000;`
      : s === 'text-shadow-generator'
      ? `text-shadow: 0 ${offsetY}px ${blur}px ${c1};`
      : `border-radius: ${radius}px;\nbackground: linear-gradient(${angle}deg, ${c1}, ${c2});\nbox-shadow: 0 ${offsetY}px ${blur}px rgba(0, 0, 0, 0.25);`;

  return (
    <div className="grid grid-cols-1 items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="space-y-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Settings</div>
        <div className="space-y-3">
          <label className="block space-y-1"><span className="font-medium">Color 1</span>
            <span className="flex gap-2">
              <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="block h-10 w-14 shrink-0 rounded border" />
              <HexField value={c1} onCommit={setC1} />
            </span>
          </label>
          <label className="block space-y-1"><span className="font-medium">Color 2</span>
            <span className="flex gap-2">
              <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className="block h-10 w-14 shrink-0 rounded border" />
              <HexField value={c2} onCommit={setC2} />
            </span>
          </label>
          <label className="block">Angle ({angle}°) <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full" /></label>
          <label className="block">Border Radius ({radius}px) <input type="range" min={0} max={64} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" /></label>
          <label className="block">Blur ({blur}px) <input type="range" min={0} max={80} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" /></label>
          <label className="block">Offset Y ({offsetY}px) <input type="range" min={0} max={50} value={offsetY} onChange={(e) => setOffsetY(Number(e.target.value))} className="w-full" /></label>
        </div>
      </div>
      <div className="space-y-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Values — copy any line</div>
        <div className="space-y-1.5">
          {cssCode.split('\n').map((line, i) => (
            <div key={i} className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 px-3 py-2">
              <code className="min-w-0 flex-1 font-mono [overflow-wrap:anywhere]">{line}</code>
              <button type="button" className="shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400" onClick={() => { copy(line); setCopiedLine(i); }}>{copied && copiedLine === i ? 'Copied!' : 'Copy'}</button>
            </div>
          ))}
        </div>
        <button type="button" className="btn-primary w-full" onClick={() => copy(cssCode)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
        <div className="flex items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-800 p-10 bg-neutral-100 dark:bg-neutral-950">
          <div
            style={{
              width: 210,
              height: 130,
              borderRadius: radius,
              background: `linear-gradient(${angle}deg, ${c1}, ${c2})`,
              boxShadow: s === 'neo-brutalism-generator' ? '6px 6px 0px #000' : `0 ${offsetY}px ${blur}px rgba(0,0,0,0.25)`,
              border: s === 'neo-brutalism-generator' ? '3px solid #000' : undefined,
            }}
            className="flex items-center justify-center text-white font-bold text-sm"
          >
            {tool.name}
          </div>
        </div>
      </div>
    </div>
  );
}
