import React, { useState } from 'react';
import { ToolDef } from '../data/tools';
import { wcagContrastRatio } from '../lib/imageEngine';
import { downloadBlob } from '../lib/sanitize';

export default function JellykitDesignCssTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const [c1, setC1] = useState('#111827');
  const [c2, setC2] = useState('#4f46e5');
  const [c3, setC3] = useState('#ffffff');
  const [angle, setAngle] = useState(135);
  const [radius, setRadius] = useState(16);
  const [blur, setBlur] = useState(24);
  const [offsetY, setOffsetY] = useState(12);
  const [px, setPx] = useState(16);
  const [basePx, setBasePx] = useState(16);
  const [w, setW] = useState(1920);
  const [h, setH] = useState(1080);
  const [svgInput, setSvgInput] = useState('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#111"/></svg>');
  const [favText, setFavText] = useState('ZP');
  const [copied, setCopied] = useState(false);

  const copy = (txt: string) => { navigator.clipboard.writeText(txt); setCopied(true); setTimeout(() => setCopied(false), 1200); };

  if (s === 'contrast-checker') {
    const ratio = wcagContrastRatio(c1, c3);
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Foreground <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="block h-10 w-full rounded border" /></label>
          <label>Background <input type="color" value={c3} onChange={(e) => setC3(e.target.value)} className="block h-10 w-full rounded border" /></label>
        </div>
        <div style={{ backgroundColor: c3, color: c1 }} className="rounded-xl border p-8 text-center">
          <div className="text-3xl font-bold">{ratio.toFixed(2)}:1</div>
          <div className="mt-1">AA Normal: {ratio >= 4.5 ? 'PASS' : 'FAIL'} • AAA: {ratio >= 7 ? 'PASS' : 'FAIL'} • AA Large: {ratio >= 3 ? 'PASS' : 'FAIL'}</div>
        </div>
      </div>
    );
  }

  if (s.startsWith('svg-')) {
    const minified = svgInput.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').replace(/>\s+</g, '><').trim();
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={6} value={svgInput} onChange={(e) => setSvgInput(e.target.value)} className="input-field font-mono" />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => copy(minified)}>Copy Optimized SVG ({minified.length} B)</button>
          <button type="button" className="btn-secondary" onClick={() => {
            const img = new Image();
            const url = URL.createObjectURL(new Blob([svgInput], { type: 'image/svg+xml' }));
            img.onload = () => {
              const c = document.createElement('canvas'); c.width = 512; c.height = 512;
              c.getContext('2d')!.drawImage(img, 0, 0, 512, 512);
              c.toBlob((b) => b && downloadBlob(b, 'svg_export.png'), 'image/png');
              URL.revokeObjectURL(url);
            };
            img.src = url;
          }}>Export as 512px PNG</button>
        </div>
        <pre className="rounded-xl border p-3 font-mono overflow-auto">{minified}</pre>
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

  if (s === 'px-to-rem' || s === 'clamp-generator' || s === 'type-scale' || s === 'spacing-calculator' || s === 'responsive-font-calculator') {
    const rem = (px / Math.max(1, basePx)).toFixed(4);
    const clampCss = `font-size: clamp(${(px * 0.85 / basePx).toFixed(2)}rem, 2.5vw, ${(px * 1.35 / basePx).toFixed(2)}rem);`;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Target Size (px) <input type="number" value={px} onChange={(e) => setPx(Number(e.target.value))} className="input-field" /></label>
          <label>Root Font Size (px) <input type="number" value={basePx} onChange={(e) => setBasePx(Number(e.target.value))} className="input-field" /></label>
        </div>
        <div className="rounded-xl border p-4 font-mono space-y-1">
          <div>{px}px = <strong>{rem}rem</strong></div>
          <div>Fluid Clamp: <strong>{clampCss}</strong></div>
        </div>
        <button type="button" className="btn-primary" onClick={() => copy(s === 'px-to-rem' ? `${rem}rem` : clampCss)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
      </div>
    );
  }

  if (s === 'aspect-ratio' || s === 'resolution-calculator' || s === 'viewport-calculator' || s === 'dpi-calculator' || s === 'grid-calculator') {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const g = gcd(Math.max(1, w), Math.max(1, h));
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Width (px) <input type="number" value={w} onChange={(e) => setW(Number(e.target.value))} className="input-field" /></label>
          <label>Height (px) <input type="number" value={h} onChange={(e) => setH(Number(e.target.value))} className="input-field" /></label>
        </div>
        <div className="rounded-xl border p-4 font-mono">
          Aspect Ratio: <strong>{w / g}:{h / g}</strong> • Megapixels: <strong>{((w * h) / 1e6).toFixed(2)} MP</strong> • Viewport: {window.innerWidth}×{window.innerHeight} (DPR {window.devicePixelRatio})
        </div>
      </div>
    );
  }

  if (s === 'css-formatter' || s === 'css-minifier') {
    return (
      <div className="space-y-3 text-xs">
        <textarea rows={7} value={svgInput} onChange={(e) => setSvgInput(e.target.value)} placeholder="Paste CSS..." className="input-field font-mono" />
        <button type="button" className="btn-primary" onClick={() => copy(s === 'css-minifier' ? svgInput.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim() : svgInput.replace(/;/g, ';\n  ').replace(/\{/g, ' {\n  ').replace(/\}/g, '\n}\n'))}>
          {copied ? 'Copied!' : `Copy ${s === 'css-minifier' ? 'Minified' : 'Formatted'} CSS`}
        </button>
      </div>
    );
  }

  // Visual CSS / Color / Gradient / Glassmorphism / Neumorphism / Shadow / Palette studio
  const cssCode =
    s === 'glassmorphism-generator'
      ? `background: rgba(255, 255, 255, 0.18);\nbackdrop-filter: blur(${blur}px);\nborder-radius: ${radius}px;\nborder: 1px solid rgba(255, 255, 255, 0.3);`
      : s === 'neo-brutalism-generator'
      ? `background: ${c2};\nborder: 3px solid #000000;\nborder-radius: ${radius}px;\nbox-shadow: 6px 6px 0px #000000;`
      : s === 'text-shadow-generator'
      ? `text-shadow: 0 ${offsetY}px ${blur}px ${c1};`
      : `border-radius: ${radius}px;\nbackground: linear-gradient(${angle}deg, ${c1}, ${c2});\nbox-shadow: 0 ${offsetY}px ${blur}px rgba(0, 0, 0, 0.25);`;

  return (
    <div className="grid gap-6 md:grid-cols-2 text-xs">
      <div className="space-y-3">
        <div className="flex gap-3">
          <label>Color 1 <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="block h-9 w-16" /></label>
          <label>Color 2 <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className="block h-9 w-16" /></label>
        </div>
        <label className="block">Angle ({angle}°) <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full" /></label>
        <label className="block">Border Radius ({radius}px) <input type="range" min={0} max={64} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" /></label>
        <label className="block">Blur ({blur}px) <input type="range" min={0} max={80} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" /></label>
        <label className="block">Offset Y ({offsetY}px) <input type="range" min={0} max={50} value={offsetY} onChange={(e) => setOffsetY(Number(e.target.value))} className="w-full" /></label>
        <pre className="rounded-xl border p-3 font-mono whitespace-pre-wrap">{cssCode}</pre>
        <button type="button" className="btn-primary" onClick={() => copy(cssCode)}>{copied ? 'Copied!' : 'Copy CSS'}</button>
      </div>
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
  );
}
