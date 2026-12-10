export type OutfitTab = 'men' | 'women' | 'children';

export interface PassportOutfit {
  id: string;
  tab: OutfitTab;
  label: string;
  svg: string;
}

function suitSvg(jacket: string, lapel: string, shirt: string, tie?: string): string {
  const tiePath = tie
    ? `<polygon points="100,34 94,46 100,118 106,46" fill="${tie}"/><polygon points="94,30 106,30 103,40 97,40" fill="${tie}"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" preserveAspectRatio="none">
    <path d="M8,120 C12,68 38,44 74,34 L82,22 L118,22 L126,34 C162,44 188,68 192,120 Z" fill="${jacket}"/>
    <polygon points="78,24 122,24 100,104" fill="${shirt}"/>
    <polygon points="74,34 86,24 98,96 76,72" fill="${lapel}"/>
    <polygon points="126,34 114,24 102,96 124,72" fill="${lapel}"/>
    ${tiePath}
  </svg>`;
}

function shirtSvg(body: string, collar: string, trim: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" preserveAspectRatio="none">
    <path d="M10,120 C16,70 40,46 74,36 L82,22 L118,22 L126,36 C160,46 184,70 190,120 Z" fill="${body}"/>
    <polygon points="82,22 100,44 72,44" fill="${collar}" stroke="${trim}" stroke-width="1.5"/>
    <polygon points="118,22 100,44 128,44" fill="${collar}" stroke="${trim}" stroke-width="1.5"/>
    <line x1="100" y1="44" x2="100" y2="120" stroke="${trim}" stroke-width="1.5"/>
  </svg>`;
}

function blouseSvg(outer: string, inner: string, lapel: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" preserveAspectRatio="none">
    <path d="M12,120 C18,68 42,46 74,36 L84,26 C92,38 108,38 116,26 L126,36 C158,46 182,68 188,120 Z" fill="${outer}"/>
    <path d="M80,28 C90,46 110,46 120,28 L108,92 L92,92 Z" fill="${inner}"/>
    <polygon points="74,36 84,26 95,90 78,70" fill="${lapel}"/>
    <polygon points="126,36 116,26 105,90 122,70" fill="${lapel}"/>
  </svg>`;
}

export const PASSPORT_OUTFITS: PassportOutfit[] = [
  { id: 'men-navy-suit', tab: 'men', label: 'Navy Suit', svg: suitSvg('#1b2a4a', '#13203b', '#f8fafc', '#8b1e2d') },
  { id: 'men-charcoal-suit', tab: 'men', label: 'Charcoal Suit', svg: suitSvg('#2d333b', '#1f242b', '#ffffff', '#1e3a5f') },
  { id: 'men-black-suit', tab: 'men', label: 'Black Blazer', svg: suitSvg('#18181b', '#09090b', '#f8fafc', '#334155') },
  { id: 'men-white-shirt', tab: 'men', label: 'White Shirt', svg: shirtSvg('#f8fafc', '#ffffff', '#cbd5e1') },
  { id: 'women-navy-blazer', tab: 'women', label: 'Navy Blazer', svg: blouseSvg('#1e2f50', '#f8fafc', '#15223b') },
  { id: 'women-black-blazer', tab: 'women', label: 'Black Blazer', svg: blouseSvg('#1c1c21', '#f8fafc', '#0e0e11') },
  { id: 'women-burgundy-blazer', tab: 'women', label: 'Burgundy Jacket', svg: blouseSvg('#5c1d2e', '#fdf2f4', '#431320') },
  { id: 'women-white-blouse', tab: 'women', label: 'White Blouse', svg: shirtSvg('#f8fafc', '#ffffff', '#cbd5e1') },
  { id: 'child-school-shirt', tab: 'children', label: 'School Shirt', svg: shirtSvg('#f8fafc', '#ffffff', '#94a3b8') },
  { id: 'child-navy-polo', tab: 'children', label: 'Navy Polo', svg: shirtSvg('#1e3a5f', '#172c48', '#3b5984') },
  { id: 'child-sweater', tab: 'children', label: 'Collared Sweater', svg: suitSvg('#334155', '#1e293b', '#f8fafc') },
];

const outfitImgCache = new Map<string, Promise<HTMLImageElement | null>>();

function loadOutfitImage(svg: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

export async function drawOutfit(
  ctx: CanvasRenderingContext2D,
  outfitId: string,
  x: number,
  y: number,
  w: number,
  h: number
): Promise<void> {
  if (!outfitId || outfitId === 'none' || w <= 0 || h <= 0) return;
  const item = PASSPORT_OUTFITS.find((o) => o.id === outfitId);
  if (!item) return;
  let promise = outfitImgCache.get(outfitId);
  if (!promise) {
    promise = loadOutfitImage(item.svg);
    outfitImgCache.set(outfitId, promise);
  }
  const img = await promise;
  if (!img) return;
  ctx.drawImage(img, x, y, w, h);
}

