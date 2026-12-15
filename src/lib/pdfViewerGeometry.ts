import type { PageViewport } from 'pdfjs-dist';

// Raw coordinates in the original page's default user space (not CropBox
// relative and not converted to physical inches). PageViewport owns all
// view/zoom/origin/UserUnit conversion.
export type Point = readonly [number, number];
export type Turn = 0 | 90 | 180 | 270;
export type AnnotType = 'highlight' | 'underline' | 'circle' | 'rect' | 'arrow' | 'pen' | 'text';
type StrokeKind = Exclude<AnnotType, 'text'>;

type Style = { id: string; color: string; width: number };
type Box = { type: 'highlight' | 'circle' | 'rect'; min: Point; max: Point };
export type Mark = Style & (Box | { type: 'underline'; from: Point; to: Point }
  | { type: 'arrow'; from: Point; to: Point; headMin: number }
  | { type: 'pen'; points: readonly Point[] }
  | { type: 'text'; origin: Point; right: Point; size: number; value: string });
export type MarkMap = Record<number, Mark[]>;

export function turnOf(authored: number, manual: Turn): Turn {
  return (((authored + manual) % 360 + 360) % 360) as Turn;
}
export const finiteView = (v: PageViewport) => Number.isFinite(v.width) && v.width > 0
  && Number.isFinite(v.height) && v.height > 0 && Number.isFinite(v.scale * v.userUnit)
  && v.scale * v.userUnit > 0;
export const inPdf = (v: PageViewport, [x,y]: Point): Point => v.convertToPdfPoint(x,y) as [number,number];
export const inView = (v: PageViewport, [x,y]: Point): Point => v.convertToViewportPoint(x,y) as [number,number];
export const rawLength = (v: PageViewport, logical: number) => logical / (v.scale * v.userUnit);
export const delta = (a: Point,b: Point): Point => [a[0]-b[0],a[1]-b[1]];
const add = (a: Point,b: Point): Point => [a[0]+b[0],a[1]+b[1]];

export function extent(points: readonly Point[]): [number,number,number,number] {
  let l=Infinity, t=Infinity, r=-Infinity, b=-Infinity;
  for (const [x,y] of points) { l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y); }
  return [l,t,r,b];
}

export function corners(a: Point,b: Point): Point[] {
  return [a,[a[0],b[1]],b,[b[0],a[1]]];
}

export function makeStroke(v: PageViewport, type: StrokeKind, style: Style,
  start: Point, end: Point, samples: readonly Point[]): Mark {
  if (type === 'pen') return { ...style,type,points:samples.map(p=>inPdf(v,p)) };
  if (type === 'arrow') return { ...style,type,from:inPdf(v,start),to:inPdf(v,end),headMin:rawLength(v,10) };
  if (type === 'underline') {
    const y=Math.max(start[1],end[1]);
    return { ...style,type,from:inPdf(v,[start[0],y]),to:inPdf(v,[end[0],y]) };
  }
  let a=start,b=end;
  if (type==='highlight' && Math.abs(b[1]-a[1])<v.height*.018) {
    const mid=(a[1]+b[1])/2, half=v.height*.011;
    a=[a[0],mid-half]; b=[b[0],mid+half];
  }
  const [x1,y1,x2,y2]=extent(corners(a,b).map(p=>inPdf(v,p)));
  return { ...style,type,min:[x1,y1],max:[x2,y2] };
}

export function makeText(v: PageViewport, style: Style, top: Point, logicalSize: number, value: string): Mark {
  const base: Point=[top[0],top[1]+logicalSize];
  const origin=inPdf(v,base);
  const size=rawLength(v,logicalSize);
  const rightVector=delta(inPdf(v,[base[0]+logicalSize,base[1]]),origin);
  const length=Math.hypot(...rightVector);
  return { ...style,type:'text',origin,right:[rightVector[0]/length,rightVector[1]/length],size,value };
}

export function translate(mark: Mark, by: Point): Mark {
  switch (mark.type) {
    case 'rect': case 'highlight': case 'circle': return { ...mark,min:add(mark.min,by),max:add(mark.max,by) };
    case 'underline': case 'arrow': return { ...mark,from:add(mark.from,by),to:add(mark.to,by) };
    case 'pen': return { ...mark,points:mark.points.map(p=>add(p,by)) };
    case 'text': return { ...mark,origin:add(mark.origin,by) };
  }
}

export function paths(mark: Extract<Mark,{ type:'underline'|'arrow'|'pen' }>): readonly (readonly Point[])[] {
  if (mark.type==='pen') return [mark.points];
  if (mark.type==='underline') return [[mark.from,mark.to]];
  const angle=Math.atan2(mark.to[1]-mark.from[1],mark.to[0]-mark.from[0]);
  const size=Math.max(mark.headMin,mark.width*5);
  const wing=(offset:number):Point=>[mark.to[0]-size*Math.cos(angle+offset),mark.to[1]-size*Math.sin(angle+offset)];
  return [[mark.from,mark.to],[wing(-.45),mark.to,wing(.45)]];
}

export function scene(mark: Mark,v: PageViewport) {
  const width=mark.width*v.scale*v.userUnit;
  const style={ width,color:mark.color };
  if (mark.type==='pen' || mark.type==='underline' || mark.type==='arrow') {
    return { ...style, kind:'paths' as const, lines:paths(mark).map(line=>line.map(p=>inView(v,p))) };
  }
  if (mark.type==='text') {
    const origin=inView(v,mark.origin);
    const end=inView(v,[mark.origin[0]+mark.right[0]*mark.size,mark.origin[1]+mark.right[1]*mark.size]);
    const d=delta(end,origin);
    return { ...style,kind:'text' as const,origin,angle:Math.atan2(d[1],d[0]),size:Math.hypot(...d),value:mark.value };
  }
  return { ...style,kind:'box' as const,type:mark.type,box:extent(corners(mark.min,mark.max).map(p=>inView(v,p))) };
}
export type Scene = ReturnType<typeof scene>;

export function segmentDistance(p: Point,a: Point,b: Point):number {
  const [x,y]=delta(b,a), [px,py]=delta(p,a);
  const q=Math.max(0,Math.min(1,(px*x+py*y)/(x*x+y*y || 1)));
  return Math.hypot(px-q*x,py-q*y);
}

const finite = (x: unknown): x is number => typeof x==='number' && Number.isFinite(x);
const point = (x:unknown):x is Point=>Array.isArray(x) && x.length===2 && x.every(finite);
function isMark(raw: unknown): raw is Mark {
  if (!raw || typeof raw!=='object') return false;
  const a=raw as Record<string,unknown>;
  if (typeof a.id!=='string' || !a.id || typeof a.color!=='string' || !/^#[0-9a-f]{6}$/i.test(a.color)
      || !finite(a.width) || a.width<=0) return false;
  switch (a.type) {
    case 'highlight': case 'circle': case 'rect': return point(a.min) && point(a.max) && a.min[0]<=a.max[0] && a.min[1]<=a.max[1];
    case 'underline': return point(a.from) && point(a.to);
    case 'arrow': return point(a.from) && point(a.to) && finite(a.headMin) && a.headMin>0;
    case 'pen': return Array.isArray(a.points) && a.points.length>=2 && a.points.every(point);
    case 'text': return point(a.origin) && point(a.right) && Math.abs(Math.hypot(...a.right)-1)<1e-6
      && finite(a.size) && a.size>0 && typeof a.value==='string' && !!a.value.trim();
    default: return false;
  }
}

export function readMarks(raw: string, digest: string, numPages: number): MarkMap | null {
  try {
    const doc=JSON.parse(raw);
    if (!doc || doc.version!==2 || doc.sha256!==digest || !doc.pages || typeof doc.pages!=='object' || Array.isArray(doc.pages)) return null;
    const ids=new Set<string>();
    for (const [key, marks] of Object.entries(doc.pages)) {
      if (!/^[1-9][0-9]*$/.test(key) || Number(key)>numPages || !Array.isArray(marks)) return null;
      for (const a of marks) {
        if (!isMark(a) || ids.has(a.id)) return null;
        ids.add(a.id);
      }
    }
    return doc.pages as MarkMap;
  } catch { return null; }
}

export const writeMarks=(sha256:string,pages:MarkMap)=>JSON.stringify({version:2,sha256,pages});

export function hasLegacy(raw: string):boolean {
  try {
    const data=JSON.parse(raw);
    if (!data || typeof data!=='object' || Array.isArray(data)) return true;
    return Object.values(data).some(v=>!Array.isArray(v) || v.length>0);
  } catch { return true; }
}
