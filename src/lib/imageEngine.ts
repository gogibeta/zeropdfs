import { removeBackgroundRGBA } from './wasmAccel';

export async function fileToImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`Failed to decode ${file.name}`)); };
    img.src = url;
  });
}

export async function processImageCanvas(
  file: File,
  opts: {
    format?: 'image/jpeg' | 'image/png' | 'image/webp';
    quality?: number;
    width?: number;
    height?: number;
    rotate?: number;
    flipH?: boolean;
    flipV?: boolean;
    filter?: string;
    watermark?: string;
    removeBg?: { tolerance: number; targetRGB?: [number, number, number]; inkRGB?: [number, number, number] };
  }
): Promise<{ blob: Blob; width: number; height: number; dataUrl: string; removed?: number }> {
  const img = await fileToImage(file);
  const w = opts.width && opts.width > 0 ? opts.width : img.naturalWidth;
  const h = opts.height && opts.height > 0 ? opts.height : img.naturalHeight;
  const rot = ((opts.rotate || 0) % 360 + 360) % 360;
  const swap = rot === 90 || rot === 270;

  const canvas = document.createElement('canvas');
  canvas.width = swap ? h : w;
  canvas.height = swap ? w : h;
  const ctx = canvas.getContext('2d')!;
  if (opts.filter && opts.filter !== 'none') ctx.filter = opts.filter;

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.scale(opts.flipH ? -1 : 1, opts.flipV ? -1 : 1);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();

  let removed: number | undefined;
  if (opts.removeBg) {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const [tr, tg, tb] = opts.removeBg.targetRGB || [255, 255, 255];
    removeBackgroundRGBA(imgData.data, tr, tg, tb, opts.removeBg.tolerance, opts.removeBg.inkRGB);
    ctx.putImageData(imgData, 0, 0);
    // Report how much background was actually removed, so the UI can warn
    // when nothing matched (e.g. a photo with no solid background).
    let transparent = 0;
    for (let i = 3; i < imgData.data.length; i += 4) if (imgData.data[i] === 0) transparent++;
    removed = transparent / Math.max(1, imgData.data.length / 4);
  }

  if (opts.watermark && opts.watermark.trim()) {
    ctx.filter = 'none';
    ctx.font = `bold ${Math.max(18, Math.round(canvas.width / 20))}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    ctx.textAlign = 'center';
    ctx.strokeText(opts.watermark, canvas.width / 2, canvas.height - 28);
    ctx.fillText(opts.watermark, canvas.width / 2, canvas.height - 28);
  }

  const fmt = opts.removeBg ? 'image/png' : (opts.format || 'image/webp');
  const q = opts.quality ?? 0.85;
  const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), fmt, q));
  const dataUrl = URL.createObjectURL(blob);
  return { blob, width: canvas.width, height: canvas.height, dataUrl, removed };
}

export async function extractPalette(file: File, count = 6): Promise<string[]> {
  const img = await fileToImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, 64, 64);
  const data = ctx.getImageData(0, 0, 64, 64).data;
  const buckets = new Map<string, number>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = Math.round(data[i] / 24) * 24;
    const g = Math.round(data[i + 1] / 24) * 24;
    const b = Math.round(data[i + 2] / 24) * 24;
    const hex = `#${[r, g, b].map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('')}`;
    buckets.set(hex, (buckets.get(hex) || 0) + 1);
  }
  return Array.from(buckets.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([hex]) => hex);
}

export function wcagContrastRatio(hex1: string, hex2: string): number {
  const lum = (hex: string) => {
    const c = hex.replace('#', '');
    const rgb = [0, 2, 4].map((i) => {
      const v = parseInt(c.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const l1 = lum(hex1);
  const l2 = lum(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
