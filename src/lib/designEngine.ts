import { clampChroma, converter, formatCss as culoriFormatCss, formatHex } from 'culori';

const toOklch = converter('oklch');
const toP3 = converter('p3');
// Shared design engine — pure functions for the CSS & Color Design family (batch 9).
// Written from first principles (colour maths, WCAG, CSS grammar) — no copied
// snippets, no new dependencies. Everything runs locally; nothing fetches.

export interface Rgb { r: number; g: number; b: number }

export function hexToRgb(hex: string): Rgb | null {
  const m = hex.trim().replace(/^#/, '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
export function rgbToHex(r: number, g: number, b: number): string {
  const p = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${p(r)}${p(g)}${p(b)}`;
}
export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return { h, s: s * 100, l: l * 100 };
}
export function hslToRgb(h: number, s: number, l: number): Rgb {
  const hn = ((h % 360) + 360) % 360 / 360;
  const sn = s / 100, ln = l / 100;
  if (sn === 0) return { r: ln * 255, g: ln * 255, b: ln * 255 };
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const f = (t: number) => {
    const tt = ((t % 1) + 1) % 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return { r: f(hn + 1 / 3) * 255, g: f(hn) * 255, b: f(hn - 1 / 3) * 255 };
}

/** #AABBCC → #ABC when every pair repeats; leaves other hexes alone. */
export type PaletteScheme = 'analogous' | 'complementary' | 'triadic' | 'split' | 'mono';
/** 5-colour palette from one base colour, via HSL rotation / lightness steps. */
export function toOklchCss(color: string): string {
  const ok = toOklch(color);
  if (!ok) return color;
  const l = (ok.l * 100).toFixed(2);
  const c = ok.c.toFixed(4);
  const h = (ok.h ?? 0).toFixed(2);
  return `oklch(${l}% ${c} ${h})`;
}

export function toDisplayP3Css(color: string): string {
  const p3 = toP3(color);
  return p3 ? culoriFormatCss(p3) : color;
}

/** 5-colour palette from one base colour, using perceptually uniform OKLCH rotation & gamut clamping via culori. */
export function paletteFrom(base: string, scheme: PaletteScheme): string[] {
  const ok = toOklch(base);
  if (!ok) return [base];
  const h = ok.h ?? 0;
  const c = ok.c;
  const l = ok.l;
  const at = (hh: number, cc = c, ll = l) => {
    const safe = clampChroma({ mode: 'oklch', l: Math.max(0.08, Math.min(0.96, ll)), c: Math.max(0, cc), h: ((hh % 360) + 360) % 360 }, 'oklch');
    return formatHex(safe) || base;
  };
  switch (scheme) {
    case 'analogous': return [-36, -18, 0, 18, 36].map((d) => at(h + d));
    case 'complementary': return [at(h), at(h, c * 0.85, Math.min(0.92, l + 0.18)), at(h + 180), at(h + 180, c * 0.85, Math.min(0.92, l + 0.18)), at(h, c * 0.6, Math.max(0.18, l - 0.18))];
    case 'triadic': return [at(h), at(h + 120), at(h + 240), at(h, c * 0.85, Math.min(0.92, l + 0.18)), at(h + 120, c * 0.85, Math.max(0.18, l - 0.18))];
    case 'split': return [at(h), at(h + 150), at(h + 210), at(h, c * 0.85, Math.min(0.92, l + 0.18)), at(h + 150, c * 0.85, Math.max(0.18, l - 0.18))];
    case 'mono': return [0.25, 0.42, 0.58, 0.74, 0.88].map((ll) => at(h, c, ll));
  }
}

type ColorVisionPreview = 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';

// Full-severity Machado model coefficients, recorded in Colour's reference tables.
// Apply only on linear-light sRGB before gamut clipping and sRGB encoding.
const MACHADO = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
} as const;

const srgbToLinear = (channel: number) => {
  const x = channel / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};

const linearToSrgb = (channel: number) => {
  const x = Math.max(0, Math.min(1, channel));
  return 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
};

export function simulateColorBlindness(hex: string, type: ColorVisionPreview): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  if (type === 'tritanopia') {
    // Legacy illustrative blue–yellow approximation on display RGB, not Machado.
    return rgbToHex(0.95 * rgb.r + 0.05 * rgb.g, 0.433 * rgb.g + 0.567 * rgb.b, 0.475 * rgb.g + 0.525 * rgb.b);
  }
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map(srgbToLinear);
  if (type === 'achromatopsia') {
    const gray = linearToSrgb(0.2126 * r + 0.7152 * g + 0.0722 * b);
    return rgbToHex(gray, gray, gray);
  }
  const [red, green, blue] = MACHADO[type].map(([x, y, z]) => linearToSrgb(x * r + y * g + z * b));
  return rgbToHex(red, green, blue);
}

export { formatCss, minifyCss } from './cssFormatting';

export interface SvgOptimizeResult {
  svg: string;
  inBytes: number;
  outBytes: number;
  savedPercent: number;
  removed: string[];
}
/** Remove only actual XML comment tokens, preserving all element and text content. */
function withoutSvgComments(svg: string): string {
  const out: string[] = [];
  let pos = 0;
  while (pos < svg.length) {
    const start = svg.indexOf('<', pos);
    if (start < 0) {
      out.push(svg.slice(pos));
      break;
    }
    out.push(svg.slice(pos, start));
    if (svg.startsWith('<!--', start)) {
      const end = svg.indexOf('-->', start + 4);
      if (end < 0) return svg;
      pos = end + 3;
      continue;
    }
    if (svg.startsWith('<![CDATA[', start) || svg.startsWith('<?', start)) {
      const cdata = svg.startsWith('<![CDATA[', start);
      const close = cdata ? ']]>' : '?>';
      const end = svg.indexOf(close, start + (cdata ? 9 : 2));
      if (end < 0) return svg;
      pos = end + close.length;
      out.push(svg.slice(start, pos));
      continue;
    }
    // Do not rewrite declarations or markup we cannot confidently tokenize.
    if (svg.startsWith('<!', start)) return svg;
    let end = start + 1;
    let quote = '';
    while (end < svg.length) {
      const ch = svg[end];
      if (quote) {
        if (ch === quote) quote = '';
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        break;
      } else if (ch === '<') {
        return svg;
      }
      end += 1;
    }
    if (end === svg.length) return svg;
    pos = end + 1;
    out.push(svg.slice(start, pos));
  }
  return out.join('');
}

export function optimizeSvg(svg: string): SvgOptimizeResult {
  const noComments = withoutSvgComments(svg);
  const out = noComments.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, '');
  const removed = [
    ...(noComments !== svg ? ['comments'] : []),
    ...(out !== noComments ? ['outer whitespace'] : []),
  ];
  const inBytes = new Blob([svg]).size;
  const outBytes = new Blob([out]).size;
  return {
    svg: out,
    inBytes,
    outBytes,
    savedPercent: inBytes ? Math.round(((inBytes - outBytes) / inBytes) * 1000) / 10 : 0,
    removed,
  };
}

export interface SvgElementInfo {
  tag: string;
  depth: number;
  attrs: Record<string, string>;
}
export interface SvgInspectResult {
  elements: SvgElementInfo[];
  counts: Record<string, number>;
  total: number;
  viewBox: string | null;
  width: string | null;
  height: string | null;
}
/** Tokenizer-based SVG inspection — no DOM dependency, node-verifiable. */
export function inspectSvg(svg: string): SvgInspectResult {
  const tagRe = /<(\/?)([a-zA-Z][\w-]*)\s*((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  const attrRe = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  const elements: SvgElementInfo[] = [];
  const counts: Record<string, number> = {};
  let depth = 0;
  let viewBox: string | null = null;
  let width: string | null = null;
  let height: string | null = null;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(svg))) {
    const [, closing, tag, attrStr, selfClose] = m;
    if (closing) {
      depth = Math.max(0, depth - 1);
      continue;
    }
    const attrs: Record<string, string> = {};
    let am: RegExpExecArray | null;
    while ((am = attrRe.exec(attrStr))) attrs[am[1]] = am[2] ?? am[3] ?? '';
    if (tag === 'svg') {
      viewBox = attrs.viewBox ?? null;
      width = attrs.width ?? null;
      height = attrs.height ?? null;
    }
    elements.push({ tag, depth, attrs });
    counts[tag] = (counts[tag] || 0) + 1;
    if (!selfClose && !['circle', 'rect', 'line', 'path', 'polygon', 'polyline', 'ellipse', 'use', 'image'].includes(tag)) depth++;
  }
  return { elements, counts, total: elements.length, viewBox, width, height };
}

/** PPI from resolution + diagonal size; print size at 300 DPI. */
export function ppiCalc(w: number, h: number, diagonalIn: number): { ppi: number; printWIn: number; printHIn: number } {
  const ppi = diagonalIn > 0 ? Math.sqrt(w * w + h * h) / diagonalIn : 0;
  return { ppi, printWIn: ppi ? w / 300 : 0, printHIn: ppi ? h / 300 : 0 };
}

export function gridCalc(container: number, columns: number, gap: number): { colWidth: number; css: string } {
  const cols = Math.max(1, Math.floor(columns));
  const colWidth = (container - gap * (cols - 1)) / cols;
  return {
    colWidth,
    css: `display: grid;\ngrid-template-columns: repeat(${cols}, 1fr);\ngap: ${gap}px;`,
  };
}

export interface TypeScaleStep { name: string; px: number; rem: number; clamp: string }
export function typeScale(base: number, ratio: number): TypeScaleStep[] {
  const steps: Array<[string, number]> = [
    ['Display', 4], ['H1', 3], ['H2', 2], ['H3', 1], ['H4', 0.5],
    ['Body', 0], ['Small', -1],
  ];
  return steps.map(([name, exp]) => {
    const px = base * Math.pow(ratio, exp);
    const rem = px / 16;
    const min = (px * 0.85).toFixed(1);
    const max = (px * 1.15).toFixed(1);
    return {
      name,
      px: Math.round(px * 10) / 10,
      rem: Math.round(rem * 100) / 100,
      clamp: `clamp(${min}px, ${(px / 16).toFixed(2)}rem + 1vw, ${max}px)`,
    };
  });
}

export interface SpacingToken { name: string; px: number; rem: number }
export function spacingScale(base: number): SpacingToken[] {
  return [0.25, 0.5, 1, 1.5, 2, 3, 4, 6, 8, 12].map((m) => ({
    name: `--space-${m === 0.25 ? 'xs' : m === 0.5 ? 'sm' : m === 1 ? 'md' : m === 1.5 ? 'lg' : m === 2 ? 'xl' : m + 'x'}`,
    px: base * m,
    rem: (base * m) / 16,
  }));
}

/** Blob border-radius from four corner percentages. */
export function blobCss(tl: number, tr: number, br: number, bl: number): string {
  return `${tl}% ${100 - tl}% ${100 - br}% ${br}% / ${100 - bl}% ${bl}% ${100 - tr}% ${tr}%`;
}

/** SVG feTurbulence noise as a data-URI background. */
export function noiseDataUri(freq: number, octaves: number, seed: number, opacity: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${seed}"/><feColorMatrix type="saturate" values="0"/></filter><rect width="200" height="200" filter="url(#n)" opacity="${opacity}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export type PatternKind = 'dots' | 'grid' | 'stripes' | 'checker' | 'diagonal';
type PatternStyle = {
  backgroundColor: string;
  backgroundImage: string;
  backgroundSize?: string;
  backgroundPosition?: string;
};

function patternStyle(kind: PatternKind, size: number, color: string, bg: string): PatternStyle {
  const fill = { backgroundColor: bg };
  const tile = `${size}px ${size}px`;
  const half = size / 2;
  switch (kind) {
    case 'dots': {
      const dot = Math.max(1, size / 8);
      return { ...fill, backgroundImage: `radial-gradient(${color} ${dot}px, transparent ${dot}px)`, backgroundSize: tile };
    }
    case 'grid':
      return { ...fill, backgroundImage: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`, backgroundSize: tile };
    case 'stripes':
      return { ...fill, backgroundImage: `repeating-linear-gradient(45deg, ${color} 0 ${half}px, transparent ${half}px ${size}px)` };
    case 'checker':
      return { ...fill,
        backgroundImage: `linear-gradient(45deg, ${color} 25%, transparent 25%), linear-gradient(-45deg, ${color} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${color} 75%), linear-gradient(-45deg, transparent 75%, ${color} 75%)`,
        backgroundSize: tile, backgroundPosition: `0 0, 0 ${half}px, ${half}px -${half}px, -${half}px 0`,
      };
    case 'diagonal':
      return { ...fill, backgroundImage: `repeating-linear-gradient(-45deg, ${color} 0 2px, transparent 2px ${size}px)` };
  }
}

export function patternDesign(kind: PatternKind, size: number, color: string, bg: string) {
  const style = patternStyle(kind, size, color, bg);
  const { backgroundColor, backgroundImage, backgroundSize, backgroundPosition } = style;
  const css = [
    `background-color: ${backgroundColor};`,
    `background-image: ${backgroundImage};`,
    ...(backgroundSize ? [`background-size: ${backgroundSize};`] : []),
    ...(backgroundPosition ? [`background-position: ${backgroundPosition};`] : []),
  ].join('\n');
  return { style, css };
}

export function meshGradientDesign(base: string, stops: Array<{ color: string; x: number; y: number; size: number }>) {
  const style = {
    backgroundColor: base,
    backgroundImage: stops
      .map((s) => `radial-gradient(at ${s.x}% ${s.y}%, ${s.color} 0, transparent ${s.size}%)`)
      .join(',\n'),
  };
  return { style, css: `background-color: ${style.backgroundColor};\nbackground-image: ${style.backgroundImage};` };
}

export function neumorphismCss(bg: string, distance: number, blur: number, intensity: number, inset: boolean): string {
  const rgb = hexToRgb(bg) || { r: 255, g: 255, b: 255 };
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const light = hslToRgb(h, s, Math.min(100, l + intensity));
  const dark = hslToRgb(h, s, Math.max(0, l - intensity));
  const li = rgbToHex(light.r, light.g, light.b);
  const da = rgbToHex(dark.r, dark.g, dark.b);
  const inStr = inset ? 'inset ' : '';
  return `background: ${bg};\nborder-radius: 24px;\nbox-shadow: ${inStr}${distance}px ${distance}px ${blur}px ${da}, ${inStr}-${distance}px -${distance}px ${blur}px ${li};`;
}

export function glassCss(opacity: number, blur: number, radius: number): string {
  return `background: rgba(255, 255, 255, ${opacity});\nbackdrop-filter: blur(${blur}px);\n-webkit-backdrop-filter: blur(${blur}px);\nborder-radius: ${radius}px;\nborder: 1px solid rgba(255, 255, 255, 0.3);\nbox-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);`;
}

export function neoBrutalismCss(color: string, x: number, y: number, blur: number, radius: number, border: number): string {
  return `background: ${color};\nborder: ${border}px solid #000000;\nborder-radius: ${radius}px;\nbox-shadow: ${x}px ${y}px ${blur}px #000000;`;
}

export function buttonCss(
  bg1: string,
  bg2: string,
  text: string,
  px: number,
  py: number,
  radius: number,
  darken: number
): { css: string; hoverCss: string } {
  const css = `background: linear-gradient(135deg, ${bg1}, ${bg2});\ncolor: ${text};\npadding: ${py}px ${px}px;\nborder: none;\nborder-radius: ${radius}px;\nfont-weight: 600;\ncursor: pointer;`;
  const rgb = hexToRgb(bg1) || { r: 0, g: 0, b: 0 };
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const darker = hslToRgb(h, s, Math.max(0, l - darken));
  const hoverCss = `background: linear-gradient(135deg, ${rgbToHex(darker.r, darker.g, darker.b)}, ${bg2});\ntransform: translateY(-1px);\nbox-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);`;
  return { css, hoverCss };
}

export interface ShadowLayer { x: number; y: number; blur: number; color: string }
export function textShadowCss(layers: ShadowLayer[]): string {
  return `text-shadow: ${layers.map((l) => `${l.x}px ${l.y}px ${l.blur}px ${l.color}`).join(', ')};`;
}

export const FONT_PAIRINGS: Array<{ name: string; heading: string; body: string }> = [
  { name: 'Classic Serif', heading: 'Georgia, serif', body: 'Georgia, serif' },
  { name: 'Modern Sans', heading: 'system-ui, sans-serif', body: 'system-ui, sans-serif' },
  { name: 'Editorial', heading: '"Playfair Display", Georgia, serif', body: '"Source Sans 3", system-ui, sans-serif' },
  { name: 'Tech Mono', heading: 'ui-monospace, monospace', body: 'ui-monospace, monospace' },
  { name: 'Friendly Rounded', heading: 'Trebuchet MS, sans-serif', body: 'Verdana, sans-serif' },
  { name: 'Elegant', heading: 'Didot, Georgia, serif', body: 'Helvetica Neue, sans-serif' },
  { name: 'Bold Impact', heading: 'Impact, Haettenschweiler, sans-serif', body: 'Arial, sans-serif' },
  { name: 'Clean Minimal', heading: 'Helvetica Neue, Arial, sans-serif', body: 'Helvetica Neue, Arial, sans-serif' },
];

/** Fluid clamp() from min/max sizes and viewport range — the honest formula. */
export function clampCss(minPx: number, maxPx: number, minVw: number, maxVw: number): { clamp: string; slope: number; intercept: number } {
  const slope = ((maxPx - minPx) / (maxVw - minVw)) * 100;
  const intercept = minPx - (slope * minVw) / 100;
  return {
    clamp: `clamp(${minPx}px, ${intercept.toFixed(2)}px + ${slope.toFixed(2)}vw, ${maxPx}px)`,
    slope,
    intercept,
  };
}
