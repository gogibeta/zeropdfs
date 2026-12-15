import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { PDFDocument, StandardFonts, degrees, rgb, type PDFPage, type PDFFont } from 'pdf-lib';
import type { PageViewport, PDFDocumentLoadingTask, PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import type { ToolDef } from '../data/tools';
import { DropZone } from './Layout';
import { createPdfJsLoadingTask, renderPageToCanvas } from '../lib/pdfEngine';
import { downloadBlob, downloadBytes, formatBytes } from '../lib/sanitize';
import { delta, extent, finiteView, hasLegacy, inPdf, makeStroke, makeText, paths, rawLength,
  readMarks, scene, segmentDistance, translate, turnOf, writeMarks,
  type AnnotType, type Mark, type MarkMap, type Point, type Scene, type Turn } from '../lib/pdfViewerGeometry';

const SAMPLE_URL = 'https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf';
const MAX_THUMBS = 40;
const PALETTE = ['#facc15', '#4ade80', '#f472b6', '#60a5fa', '#ef4444', '#fb923c', '#c084fc', '#1f2937'];
const WIDTHS = [1, 2, 4, 8];
const TEXT_SIZES: Record<string, number> = { S: 0.018, M: 0.028, L: 0.04 };
const uid = () => Math.random().toString(36).slice(2, 10);

type Frame = {
  pdf: PDFDocumentProxy; source: Uint8Array; page: number; rotation: Turn;
  zoom: number; fitMode: 'width'|'page'; viewport: PageViewport;
};
type Gesture = { frame: Frame; pointer: number; start: Point; current: Point; changed: boolean }
  & ({ type: 'move'; original: Mark } | { type: 'draw'; tool: Exclude<AnnotType,'text'>;
      id: string; color: string; width: number; points: Point[] });
type TextDraft = { frame: Frame; top: Point; value: string; color: string; width: number; logicalSize: number };
type Recovery = { kind: 'legacy'|'unreadable'; raw: string };
type Persistence = { source: Uint8Array; digest?: string; initial: MarkMap; recovery: Recovery[]; notice: string };

async function readPersistence(source: Uint8Array, legacyId: string, pages: number): Promise<Persistence> {
  const store: Persistence={ source,initial:{},recovery:[],notice:'' };
  try {
    const old=localStorage.getItem('zeropdf-reader-annots:'+legacyId);
    if (old!==null && hasLegacy(old)) store.recovery.push({ kind:'legacy',raw:old });
    const bytes=source.buffer instanceof ArrayBuffer && source.byteOffset===0 && source.byteLength===source.buffer.byteLength
      ? source.buffer : Uint8Array.from(source).buffer;
    const sum=await globalThis.crypto.subtle.digest('SHA-256',bytes);
    const digest=Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('');
    const raw=localStorage.getItem('zeropdf-reader-annots:v2:'+digest);
    if (raw!==null) {
      const parsed=readMarks(raw,digest,pages);
      if (parsed===null) {
        store.recovery.push({ kind:'unreadable',raw });
        store.notice='The unreadable saved record is protected. New marks will only last for this session.';
        return store;
      }
      store.initial=parsed;
    }
    store.digest=digest;
  } catch {
    store.notice='Browser storage is unavailable. New marks will only last for this session.';
  }
  return store;
}

async function renderView(page: PDFPageProxy, v: PageViewport, density: number): Promise<HTMLCanvasElement> {
  if (!finiteView(v)) throw new Error('Invalid page viewport');
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(v.width*density);
  canvas.height=Math.ceil(v.height*density);
  const ctx=canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create canvas');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  await page.render({ canvas,canvasContext:ctx,viewport:v,
    transform:[canvas.width/v.width,0,0,canvas.height/v.height,0,0] }).promise;
  return canvas;
}

const previewFont=(size:number)=>'600 '+size+'px system-ui, sans-serif';

function drawScene(ctx:CanvasRenderingContext2D,s:Scene) {
  ctx.save();
  ctx.strokeStyle=s.color;ctx.fillStyle=s.color;ctx.lineWidth=s.width;
  ctx.lineCap='round';ctx.lineJoin='round';
  if (s.kind==='paths') {
    ctx.beginPath();
    for (const ln of s.lines) {
      if (!ln.length) continue;
      ctx.moveTo(...ln[0]);
      for (let i=1;i<ln.length;i++) ctx.lineTo(...ln[i]);
    }
    ctx.stroke();
  } else if (s.kind==='text') {
    ctx.translate(...s.origin);ctx.rotate(s.angle);
    ctx.font=previewFont(s.size);ctx.fillText(s.value,0,0);
  } else {
    const [l,t,r,b]=s.box;
    if (s.type==='highlight') { ctx.globalAlpha=.35;ctx.fillRect(l,t,r-l,b-t); }
    else if (s.type==='rect') ctx.strokeRect(l,t,r-l,b-t);
    else {
      ctx.beginPath();ctx.ellipse((l+r)/2,(t+b)/2,(r-l)/2,(b-t)/2,0,0,2*Math.PI);ctx.stroke();
    }
  }
  ctx.restore();
}

function sceneBounds(ctx:CanvasRenderingContext2D,s:Scene):[number,number,number,number] {
  if (s.kind==='box') return s.box;
  if (s.kind==='paths') return extent(s.lines.flat());
  ctx.save();ctx.font=previewFont(s.size);
  const m=ctx.measureText(s.value);
  ctx.restore();
  const left=-(m.actualBoundingBoxLeft || 0), right=(m.actualBoundingBoxRight || m.width);
  const top=-(m.actualBoundingBoxAscent || s.size), bottom=(m.actualBoundingBoxDescent || 0);
  const sin=Math.sin(s.angle), cos=Math.cos(s.angle);
  const pts:Point[]=[[left,top],[right,top],[right,bottom],[left,bottom]];
  return extent(pts.map(([x,y])=>[s.origin[0]+cos*x-sin*y,s.origin[1]+sin*x+cos*y]));
}

function sceneHit(ctx:CanvasRenderingContext2D,s:Scene,p:Point,halo:number):boolean {
  if (s.kind==='paths') return s.lines.some(ln=>ln.some((q,i)=>i>0 && segmentDistance(p,ln[i-1],q)<=halo+s.width/2));
  const [l,t,r,b]=sceneBounds(ctx,s);
  return p[0]>=l-halo && p[0]<=r+halo && p[1]>=t-halo && p[1]<=b+halo;
}

function drawVector(page:PDFPage,mark:Mark,font:PDFFont) {
  const n=parseInt(mark.color.slice(1),16);
  const color=rgb((n>>16)/255,((n>>8)&255)/255,(n&255)/255);
  if (mark.type==='pen' || mark.type==='arrow' || mark.type==='underline') {
    for (const line of paths(mark)) for (let i=1;i<line.length;i++) {
      const [x1,y1]=line[i-1], [x2,y2]=line[i];
      page.drawLine({ start:{ x:x1,y:y1 },end:{ x:x2,y:y2 },color,thickness:mark.width });
    }
  } else if (mark.type==='text') {
    const [x,y]=mark.origin;
    page.drawText(mark.value,{ x,y,size:mark.size,font,color,rotate:degrees(Math.atan2(mark.right[1],mark.right[0])*180/Math.PI) });
  } else {
    const [x,y]=mark.min, [r,t]=mark.max, w=r-x, h=t-y;
    if (mark.type==='highlight') page.drawRectangle({ x,y,width:w,height:h,color,opacity:.35,borderWidth:0 });
    else if (mark.type==='rect') page.drawRectangle({ x,y,width:w,height:h,borderColor:color,borderWidth:mark.width });
    else page.drawEllipse({ x:x+w/2,y:y+h/2,xScale:w/2,yScale:h/2,borderColor:color,borderWidth:mark.width });
  }
}

export default function PdfViewer({ tool }: { tool: ToolDef }) {
  const [url, setUrl] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadLabel, setLoadLabel] = useState('');
  const [error, setError] = useState('');
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [previewZoom, setPreviewZoom] = useState<number | null>(null);
  const [zoomText, setZoomText] = useState('100');
  const [fitMode, setFitMode] = useState<'width' | 'page'>('width');
  const [rotation, setRotation] = useState<Turn>(0);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [showThumbs, setShowThumbs] = useState(true);
  const [needPassword, setNeedPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [sourceSize, setSourceSize] = useState(0);
  const [jumpText, setJumpText] = useState('1');
  const [rendering, setRendering] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [offer, setOffer] = useState<{ source:Uint8Array; marks:MarkMap } | null>(null);

  const [annotMode, setAnnotMode] = useState(false);
  const [annotTool, setAnnotTool] = useState<AnnotType | 'select'>('highlight');
  const [annotColor, setAnnotColor] = useState(PALETTE[0]);
  const [annotWidth, setAnnotWidth] = useState(2);
  const [textSizeKey, setTextSizeKey] = useState<'S' | 'M' | 'L'>('M');
  const [annotations, setAnnotations] = useState<MarkMap>({});
  const annotationsRef=useRef<MarkMap>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ frame:Frame; mark:Mark; replace?:string } | null>(null);
  const [textDraft, setTextDraft] = useState<TextDraft | null>(null);
  const textDraftRef=useRef<TextDraft|null>(null);
  const histRef=useRef<{ undo:MarkMap[]; redo:MarkMap[] }>({undo:[],redo:[]});
  const [,setHistVersion]=useState(0);
  const [store,setStore]=useState<Persistence|null>(null);
  const storeRef=useRef<Persistence|null>(null);
  const setPersistence=useCallback((next:Persistence|null)=>{storeRef.current=next;setStore(next);},[]);
  const [storageFailed,setStorageFailed]=useState(false);
  const [recoveryAccepted,setRecoveryAccepted]=useState(false);
  const [sourceId,setSourceId]=useState('');

  const stageRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const bytesRef = useRef<Uint8Array | null>(null);
  const exportOwner = useRef<symbol | null>(null);
  const loadOwner = useRef<symbol | null>(null);
  const renderToken = useRef(0);
  const thumbsToken = useRef(0);
  const [frame,setFrame]=useState<Frame|null>(null);
  const drawState=useRef<Gesture|null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null);
  const dragStart = useRef<{ x: number; y: number; sl: number; st: number; t: number } | null>(null);
  const lastTap = useRef(0);

  const annotCount=Object.values(annotations).reduce((n,arr)=>n+arr.length,0);
  const currentFrame=frame && frame.pdf===pdf && frame.source===bytesRef.current && frame.page===page
    && frame.rotation===rotation && frame.zoom===zoom && frame.fitMode===fitMode ? frame : null;
  const recoveryBlocked=!!store?.recovery.length && !recoveryAccepted;
  const rasterReady=!!offer && offer.source===bytesRef.current && offer.marks===annotations && !recoveryBlocked;

  const setSourceBytes=useCallback((bytes:Uint8Array|null)=>{
    exportOwner.current=null;
    bytesRef.current=bytes;
    setDownloading(false);
    setOffer(null);
  },[]);
  const applyAnnotations=useCallback((next:MarkMap)=>{
    annotationsRef.current=next;
    setAnnotations(next);
  },[]);
  const setNote=useCallback((note:TextDraft|null)=>{
    textDraftRef.current=note;
    setTextDraft(note);
  },[]);
  const cancelGesture=useCallback(()=>{
    drawState.current=null;
    setDraft(null);
  },[]);

  useLayoutEffect(()=>()=>{ exportOwner.current=null;loadOwner.current=null;++renderToken.current; },[]);
  useLayoutEffect(()=>{ cancelGesture();setNote(null); },[pdf,page,rotation,fitMode,zoom,cancelGesture,setNote]);
  useLayoutEffect(()=>{ if (previewZoom!==null) { cancelGesture();setNote(null); } },[previewZoom,cancelGesture,setNote]);

  const closeDoc=useCallback((pending: symbol | null=null)=>{
    loadOwner.current=pending;
    ++renderToken.current;
    ++thumbsToken.current;
    setPdf(null);setFrame(null);setNumPages(0);setPage(1);setThumbs({});
    setZoom(1);setZoomText('100');setPreviewZoom(null);setRotation(0);
    setSourceBytes(null);
    setSourceName('');setSourceSize(0);setNeedPassword(false);setPassword('');setSourceId('');
    setPersistence(null);setStorageFailed(false);setRecoveryAccepted(false);
    applyAnnotations({});setSelectedId(null);cancelGesture();setNote(null);
    pointers.current.clear();pinchStart.current=null;dragStart.current=null;
    histRef.current={undo:[],redo:[]};setHistVersion(v=>v+1);
    setRendering(false);
  },[applyAnnotations,cancelGesture,setNote,setSourceBytes,setPersistence]);

  useEffect(()=>()=>{ if (pdf) void pdf.loadingTask.destroy().catch(()=>{}); },[pdf]);

  const openBytes=useCallback(async(bytes:Uint8Array,name:string,id:string,pwd?:string,intent?:symbol)=>{
    const owner=intent ?? Symbol();
    if (intent && loadOwner.current!==owner) return;
    loadOwner.current=owner;
    setError('');setNeedPassword(false);setLoading(true);setLoadLabel('Opening PDF…');
    let task:PDFDocumentLoadingTask|undefined;
    let installed=false;
    try {
      task=createPdfJsLoadingTask(bytes,pwd);
      const doc=await task.promise;
      if (loadOwner.current!==owner) return;
      const storage=await readPersistence(bytes,id,doc.numPages);
      if (loadOwner.current!==owner) return;
      setSourceBytes(bytes);setPdf(doc);installed=true;setNumPages(doc.numPages);setPage(1);
      setJumpText('1');setZoom(1);setZoomText('100');setPreviewZoom(null);setRotation(0);setThumbs({});
      setSourceName(name);setSourceSize(bytes.length);setSourceId(id);
      applyAnnotations(storage.initial);setPersistence(storage);setStorageFailed(false);setRecoveryAccepted(false);
      setSelectedId(null);histRef.current={undo:[],redo:[]};setHistVersion(v=>v+1);
    } catch (e: any) {
      if (loadOwner.current!==owner) return;
      if (e && (e.name==='PasswordException' || /password/i.test(String(e.message || '')))) {
        setSourceBytes(bytes);setSourceName(name);setSourceSize(bytes.length);setSourceId(id);
        setNeedPassword(true);setError('');
      } else setError('Could not open this PDF. It may be damaged, or not a PDF at all.');
    } finally {
      if (!installed && task) void task.destroy().catch(()=>{});
      if (loadOwner.current===owner) setLoading(false);
    }
  },[applyAnnotations,setSourceBytes,setPersistence]);

  const persist=useCallback((marks:MarkMap)=>{
    const current=storeRef.current;
    if (!current?.digest || current.source!==bytesRef.current) return;
    try {
      localStorage.setItem('zeropdf-reader-annots:v2:'+current.digest,writeMarks(current.digest,marks));
      setStorageFailed(false);
    } catch { setStorageFailed(true); }
  },[]);

  const loadFromUrl=useCallback(async(rawUrl:string)=>{
    const target=rawUrl.trim();
    if (!target) { setError('Paste a PDF link first.');return; }
    let parsed:URL;
    try { parsed=new URL(target); }
    catch { setError('That does not look like a valid URL — it must start with http:// or https://.');return; }
    if (parsed.protocol!=='http:' && parsed.protocol!=='https:') {
      setError('Only http:// and https:// links can be loaded.');return;
    }
    const owner=Symbol();
    loadOwner.current=owner;
    setError('');setLoading(true);setLoadLabel('Fetching PDF…');
    const ctrl=new AbortController();
    const timer=window.setTimeout(()=>ctrl.abort(),20000);
    try {
      const res=await fetch(target,{mode:'cors',signal:ctrl.signal});
      if (loadOwner.current!==owner) return;
      if (!res.ok) { setError('The server answered '+res.status+' for that link. Check the URL, or upload the PDF here instead.');return; }
      const bytes=new Uint8Array(await res.arrayBuffer());
      if (loadOwner.current!==owner) return;
      if (new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-') {
        setError('That link did not return a PDF.');return;
      }
      closeDoc(owner);
      await openBytes(bytes,parsed.pathname.split('/').pop() || 'document.pdf','url:'+target,undefined,owner);
    } catch (e:any) {
      if (loadOwner.current!==owner) return;
      setError(e?.name==='AbortError'
        ? 'The server took too long to answer (20s). Try again, or upload the PDF here instead.'
        : 'Could not fetch that link. The server may block cross-site fetching (CORS) — upload the PDF here instead.');
    } finally {
      window.clearTimeout(timer);
      if (loadOwner.current===owner) setLoading(false);
    }
  },[closeDoc,openBytes]);
  const loadSample=useCallback(()=>{ setUrl(SAMPLE_URL);void loadFromUrl(SAMPLE_URL); },[loadFromUrl]);

  useEffect(()=>{
    const f=files[0];
    if (!f) return;
    const owner=Symbol();
    loadOwner.current=owner;
    setLoading(true);setLoadLabel('Opening PDF…');
    (async()=>{
      try {
        const bytes=new Uint8Array(await f.arrayBuffer());
        if (loadOwner.current!==owner) return;
        closeDoc(owner);
        await openBytes(bytes,f.name,'file:'+f.name+':'+f.size,undefined,owner);
      } catch {
        if (loadOwner.current===owner) setError('Could not read that file.');
      } finally { if (loadOwner.current===owner) setLoading(false); }
    })();
    return ()=>{ if (loadOwner.current===owner) loadOwner.current=null; };
  },[files,closeDoc,openBytes]);

  // Pixels and the coordinate frame are published by the same render.
  useEffect(()=>{
    const source=bytesRef.current;
    if (!pdf || !source || !canvasRef.current || !wrapRef.current) return;
    const token=++renderToken.current;
    const active=()=>token===renderToken.current && bytesRef.current===source;
    setRendering(true);
    (async()=>{
      try {
        const p=await pdf.getPage(page);
        if (!active() || !wrapRef.current) return;
        const absolute=turnOf(p.rotate,rotation);
        const natural=p.getViewport({scale:1,rotation:absolute});
        const cw=Math.max(200,wrapRef.current.clientWidth-4);
        const maxH=Math.max(320,Math.round(window.innerHeight*.72));
        const fit=fitMode==='width' ? cw/natural.width : Math.min(cw/natural.width,maxH/natural.height);
        const viewport=p.getViewport({scale:fit*zoom,rotation:absolute});
        const c=await renderView(p,viewport,Math.min(window.devicePixelRatio || 1,2));
        if (!active() || !canvasRef.current) return;
        const target=canvasRef.current;
        target.width=c.width;target.height=c.height;
        target.style.width=viewport.width+'px';target.style.height=viewport.height+'px';
        target.getContext('2d')!.drawImage(c,0,0);
        setFrame({pdf,source,page,rotation,zoom,fitMode,viewport});
      } catch {
        if (active()) {
          if (canvasRef.current) canvasRef.current.width=canvasRef.current.width;
          setFrame(null);setError('Could not render this page.');
        }
      } finally { if (active()) setRendering(false); }
    })();
    return ()=>{ if (token===renderToken.current) ++renderToken.current; };
  },[pdf,page,rotation,zoom,fitMode]);

  useLayoutEffect(()=>{
    const ov=overlayRef.current;
    if (!ov) return;
    const ctx=ov.getContext('2d');
    if (!ctx) return;
    if (!currentFrame) {
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,ov.width,ov.height);return;
    }
    const v=currentFrame.viewport, density=Math.min(window.devicePixelRatio || 1,2);
    const w=Math.ceil(v.width*density),h=Math.ceil(v.height*density);
    if (ov.width!==w) ov.width=w;
    if (ov.height!==h) ov.height=h;
    ov.style.width=v.width+'px';ov.style.height=v.height+'px';
    ctx.setTransform(ov.width/v.width,0,0,ov.height/v.height,0,0);
    ctx.clearRect(0,0,v.width,v.height);
    const transient=draft?.frame===currentFrame ? draft : null;
    const draw=(mark:Mark)=>{
      const s=scene(mark,v);
      drawScene(ctx,s);
      if (mark.id===selectedId) {
        const [l,t,r,b]=sceneBounds(ctx,s);
        ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle='#2b8bf2';ctx.lineWidth=1.5;
        ctx.strokeRect(l-4,t-4,r-l+8,b-t+8);ctx.restore();
      }
    };
    for (const a of annotations[page] || []) if (a.id!==transient?.replace) draw(a);
    if (transient) draw(transient.mark);
  },[currentFrame,annotations,page,draft,selectedId]);

  useEffect(()=>{
    if (!pdf) return;
    const token=++thumbsToken.current;
    let cancelled=false;
    setThumbs({});
    (async()=>{
      for (let i=1;i<=Math.min(numPages,MAX_THUMBS);i++) {
        if (cancelled || token!==thumbsToken.current) return;
        try {
          const p=await pdf.getPage(i);
          if (cancelled || token!==thumbsToken.current) return;
          const v=p.getViewport({scale:.16,rotation:turnOf(p.rotate,rotation)});
          const c=await renderView(p,v,1);
          if (cancelled || token!==thumbsToken.current) return;
          setThumbs(prev=>({...prev,[i]:c.toDataURL('image/jpeg',.7)}));
        } catch { /* A single unavailable thumbnail must not stop the rest. */ }
      }
    })();
    return ()=>{cancelled=true;};
  },[pdf,numPages,rotation]);

  const goTo=useCallback((n:number)=>{
    if (!numPages) return;
    const next=Math.max(1,Math.min(numPages,n));
    setPage(next);setJumpText(String(next));setSelectedId(null);cancelGesture();setNote(null);
    wrapRef.current?.scrollTo({top:0,left:0});
  },[numPages,cancelGesture,setNote]);

  const edit=useCallback((make:(prev:MarkMap)=>MarkMap)=>{
    const prev=annotationsRef.current, next=make(prev);
    if (prev===next) return;
    const h=histRef.current;
    h.undo.push(prev);
    if (h.undo.length>50) h.undo.shift();
    h.redo=[];
    applyAnnotations(next);persist(next);setHistVersion(v=>v+1);setOffer(null);
  },[applyAnnotations,persist]);
  const undo=useCallback(()=>{
    const h=histRef.current, prev=h.undo.pop();
    if (!prev) return;
    h.redo.push(annotationsRef.current);applyAnnotations(prev);persist(prev);
    cancelGesture();setNote(null);setSelectedId(null);setOffer(null);setHistVersion(v=>v+1);
  },[applyAnnotations,cancelGesture,setNote,persist]);
  const redo=useCallback(()=>{
    const h=histRef.current, next=h.redo.pop();
    if (!next) return;
    h.undo.push(annotationsRef.current);applyAnnotations(next);persist(next);
    cancelGesture();setNote(null);setSelectedId(null);setOffer(null);setHistVersion(v=>v+1);
  },[applyAnnotations,cancelGesture,setNote,persist]);
  const deleteSelected=useCallback(()=>{
    if (!selectedId) return;
    edit(prev=>({...prev,[page]:(prev[page] || []).filter(a=>a.id!==selectedId)}));
    setSelectedId(null);
  },[selectedId,page,edit]);
  const clearPage=()=>{
    if (!(annotations[page] || []).length) return;
    cancelGesture();setNote(null);edit(prev=>({...prev,[page]:[]}));setSelectedId(null);
  };
  const clearAll=()=>{
    if (!annotCount) return;
    cancelGesture();setNote(null);edit(()=>({}));setSelectedId(null);
  };

  function position(e:React.PointerEvent<HTMLElement>,v:PageViewport):Point|null {
    const rect=overlayRef.current?.getBoundingClientRect();
    if (!rect || rect.width<=0 || rect.height<=0) return null;
    const clamp=(x:number)=>Math.max(0,Math.min(1,x));
    return [clamp((e.clientX-rect.left)/rect.width)*v.width,clamp((e.clientY-rect.top)/rect.height)*v.height];
  }
  const onOverlayPointerDown=(e:React.PointerEvent<HTMLElement>)=>{
    if (!currentFrame || previewZoom!==null || pointers.current.size || e.button!==0) return;
    const v=currentFrame.viewport, pos=position(e,v);
    if (!pos) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const initial={ frame:currentFrame,pointer:e.pointerId,start:pos,current:pos,changed:false };
    if (annotTool==='select') {
      const overlay=overlayRef.current, ctx=overlay?.getContext('2d');
      const ratio=(overlay?.getBoundingClientRect().width || v.width)/v.width;
      const hit=ctx && [...(annotationsRef.current[page] || [])].reverse().find(a=>sceneHit(ctx,scene(a,v),pos,8/ratio));
      setSelectedId(hit ? hit.id : null);
      if (hit) {
        setAnnotColor(hit.color);
        drawState.current={...initial,type:'move',original:hit};
      } else drawState.current=null;
      return;
    }
    if (annotTool==='text') {
      setNote({ frame:currentFrame,top:pos,value:'',color:annotColor,width:rawLength(v,annotWidth),logicalSize:TEXT_SIZES[textSizeKey]*v.width });
      return;
    }
    drawState.current={ ...initial,type:'draw',tool:annotTool,id:uid(),color:annotColor,
      width:rawLength(v,annotWidth),points:[pos] };
  };

  function gestureMark(st:Gesture):Mark {
    const v=st.frame.viewport;
    return st.type==='move'
      ? translate(st.original,delta(inPdf(v,st.current),inPdf(v,st.start)))
      : makeStroke(v,st.tool,{ id:st.id,color:st.color,width:st.width },st.start,st.current,st.points);
  }

  const onOverlayPointerMove=(e:React.PointerEvent<HTMLElement>)=>{
    const st=drawState.current;
    if (pointers.current.size>1 || pinchStart.current || !st || st.pointer!==e.pointerId) return;
    if (st.frame!==currentFrame) { cancelGesture();return; }
    e.stopPropagation();
    const pos=position(e,st.frame.viewport);
    if (!pos) return;
    st.current=pos;
    if (st.type==='draw' && st.tool==='pen') st.points.push(pos);
    if (Math.hypot(...delta(pos,st.start))>=2) st.changed=true;
    if (st.changed) setDraft({frame:st.frame,mark:gestureMark(st),replace:st.type==='move'?st.original.id:undefined});
  };

  const onOverlayPointerUp=(e:React.PointerEvent<HTMLElement>)=>{
    if (pointers.current.size>1 || pinchStart.current) return;
    const st=drawState.current;
    pointers.current.delete(e.pointerId);
    if (!st || st.pointer!==e.pointerId) return;
    e.stopPropagation();
    cancelGesture();
    if (e.type==='pointercancel' || st.frame!==currentFrame || !st.changed) return;
    const v=st.frame.viewport, end=position(e,v);
    if (end) {
      st.current=end;
      if (st.type==='draw' && st.tool==='pen') st.points.push(end);
    }
    const [dx,dy]=delta(st.current,st.start);
    if (st.type==='draw' && (st.tool==='highlight' ? Math.abs(dx)<.005*v.width
      : Math.abs(dx)<.005*v.width && Math.abs(dy)<.005*v.height && (st.tool!=='pen' || st.points.length<3))) return;
    const mark=gestureMark(st), n=st.frame.page;
    edit(prev=>({...prev,[n]:st.type==='move'
      ? (prev[n] || []).map(a=>a.id===mark.id ? mark : a)
      : [...(prev[n] || []),mark]}));
  };

  const commitTextDraft=useCallback(()=>{
    const td=textDraftRef.current;
    if (!td) return;
    setNote(null);
    if (td.frame!==currentFrame || !td.value.trim()) return;
    const m=makeText(td.frame.viewport,{id:uid(),color:td.color,width:td.width},td.top,td.logicalSize,td.value.trim());
    const n=td.frame.page;
    edit(prev=>({...prev,[n]:[...(prev[n] || []),m]}));
  },[currentFrame,edit,setNote]);

  // ---- stage gestures: swipe / double-tap / pinch / pan (pointer events) ----
  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      cancelGesture();setNote(null);
      const [a, b] = [...pointers.current.values()];
      pinchStart.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
      dragStart.current = null;
    } else if (pointers.current.size === 1) {
      const w = wrapRef.current;
      dragStart.current = { x: e.clientX, y: e.clientY, sl: w ? w.scrollLeft : 0, st: w ? w.scrollTop : 0, t: Date.now() };
    }
  };
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinchStart.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist > 10) commitZoom(pinchStart.current.zoom * (dist / pinchStart.current.dist));
      return;
    }
    if (pointers.current.size === 1 && dragStart.current && wrapRef.current) {
      const w = wrapRef.current;
      // Vertical drag always pans (a tall page at fit-width still needs
      // scrolling on a phone). Horizontal drag pans only when zoomed in;
      // at fit width a horizontal flick is a page swipe (pointerup decides).
      w.scrollTop = dragStart.current.st - (e.clientY - dragStart.current.y);
      if (zoom > 1) w.scrollLeft = dragStart.current.sl - (e.clientX - dragStart.current.x);
    }
  };
  const onPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const wasSingle = pointers.current.size === 1;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (e.type==='pointercancel' || !wasSingle || !dragStart.current) { dragStart.current = null; return; }
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    const dt = Date.now() - dragStart.current.t;
    dragStart.current = null;
    // Double-tap toggles zoom (fit ↔ 2x).
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 300) {
      const now = Date.now();
      if (now - lastTap.current < 350) {
        commitZoom(zoom > 1.2 ? 1 : 2);
        lastTap.current = 0;
        return;
      }
      lastTap.current = now;
      return;
    }
    // Horizontal swipe changes page — only when not zoomed in and not annotating.
    if (!annotMode && zoom === 1 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) goTo(page + 1);
      else goTo(page - 1);
    }
  };

  // Both export kinds share W25's synchronous owner. A manual view turn is
  // not an operation on the original PDF, so it never enters either writer.
  const saveAnnotated=async(kind:'vector'|'image')=>{
    const source=bytesRef.current;
    if (!pdf || !source || recoveryBlocked || exportOwner.current) return;
    commitTextDraft();
    const marks=annotationsRef.current;
    if (!Object.values(marks).some(arr=>arr.length)) return;
    if (kind==='image' && (offer?.source!==source || offer.marks!==marks)) return;
    const owner=Symbol();
    exportOwner.current=owner;
    const isCurrent=()=>exportOwner.current===owner && bytesRef.current===source;
    setDownloading(true);setError('');
    if (kind==='vector') setOffer(null);
    const base=(sourceName || 'document.pdf').replace(/\.pdf$/i,'');
    try {
      if (kind==='vector') {
        const doc=await PDFDocument.load(source.slice());
        if (!isCurrent()) return;
        const font=await doc.embedFont(StandardFonts.Helvetica);
        if (!isCurrent()) return;
        const pages=doc.getPages();
        if (pages.length!==numPages) throw new Error('Page count changed');
        for (let i=0;i<pages.length;i++) for (const mark of marks[i+1] || []) drawVector(pages[i],mark,font);
        const out=await doc.save();
        if (isCurrent()) downloadBytes(out,base+'-annotated.pdf','application/pdf');
      } else {
        const doc=await PDFDocument.create();
        const scale=numPages>50 ? 2 : 3;
        if (!isCurrent()) return;
        for (let i=1;i<=numPages;i++) {
          const p=await pdf.getPage(i);
          if (!isCurrent()) return;
          const physical=p.getViewport({scale:1});
          const v=p.getViewport({scale});
          if (!finiteView(v) || !finiteView(physical)) throw new Error('Invalid authored frame');
          // Reuse the existing missing-image guard; this renderer also
          // uses the authored viewport, never the viewer's manual turn.
          const canvas=await renderPageToCanvas(pdf,i,scale);
          if (!isCurrent()) return;
          const ctx=canvas.getContext('2d')!;
          for (const mark of marks[i] || []) drawScene(ctx,scene(mark,v));
          const blob:Blob|null=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.95));
          if (!isCurrent()) return;
          if (!blob) throw new Error('Canvas export failed');
          const bytes=await blob.arrayBuffer();
          if (!isCurrent()) return;
          const img=await doc.embedJpg(new Uint8Array(bytes));
          if (!isCurrent()) return;
          const pg=doc.addPage([physical.width,physical.height]);
          pg.drawImage(img,{x:0,y:0,width:physical.width,height:physical.height});
        }
        const out=await doc.save();
        if (isCurrent()) {
          downloadBytes(out,base+'-annotated-image-only.pdf','application/pdf');
          setOffer(null);
        }
      }
    } catch {
      if (!isCurrent()) return;
      if (kind==='vector') {
        if (annotationsRef.current===marks) setOffer({source,marks});
        setError('Could not write the annotations into this PDF as vectors. No file was exported.');
      } else setError('Could not write the annotations into this PDF. No image-only file was exported. You can still download the original.');
    } finally {
      if (exportOwner.current===owner) {
        exportOwner.current=null;
        setDownloading(false);
      }
    }
  };

  const commitZoom=useCallback((z:number)=>{
    const next=Math.min(4,Math.max(.5,Number.isFinite(z)?z:1));
    setZoom(next);setPreviewZoom(null);setZoomText(String(Math.round(next*100)));
  },[]);

  const zoomPct=Math.round((previewZoom ?? zoom)*100);
  const selectedAnnot=selectedId ? (annotations[page] || []).find(a=>a.id===selectedId) || null : null;
  const updateSelected=(patch:{ color?:string; logicalWidth?:number })=>{
    if (!selectedId || !currentFrame) return;
    const w=patch.logicalWidth===undefined ? undefined : rawLength(currentFrame.viewport,patch.logicalWidth);
    edit(prev=>({...prev,[page]:(prev[page] || []).map(a=>a.id===selectedId
      ? {...a,color:patch.color ?? a.color,width:w ?? a.width} : a)}));
  };
  useEffect(()=>{
    if (previewZoom===null) return;
    const t=window.setTimeout(()=>commitZoom(previewZoom),600);
    return ()=>window.clearTimeout(t);
  },[previewZoom,commitZoom]);

  // Keyboard: arrows/space/PageUp/PageDown/Home/End navigate; Delete /
  // Backspace removes the selected mark; Ctrl/Cmd+Z undoes, Ctrl/Cmd+Y
  // (or Ctrl/Cmd+Shift+Z) redoes. (Restored 2026-12-11: the batch-45b
  // history refactor dropped this whole effect along with commitZoom, which
  // is why the Delete key did nothing while the toolbar Delete button —
  // which calls deleteSelected directly — worked fine. The on-page hint
  // promises "Delete key to remove", so this must stay.)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!pdf) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) { e.preventDefault(); deleteSelected(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')) { e.preventDefault(); redo(); return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); goTo(Math.min(numPages, page + 1)); return; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); goTo(Math.max(1, page - 1)); return; }
      if (e.key === 'Home') { e.preventDefault(); goTo(1); return; }
      if (e.key === 'End') { e.preventDefault(); goTo(numPages); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pdf, page, numPages, goTo, selectedId, undo, redo, deleteSelected]);

  const toolButtons: Array<{ key: AnnotType | 'select'; label: string }> = [
    { key: 'select', label: 'Select' },
    { key: 'highlight', label: 'Highlight' },
    { key: 'underline', label: 'Underline' },
    { key: 'circle', label: 'Circle' },
    { key: 'rect', label: 'Rectangle' },
    { key: 'arrow', label: 'Arrow' },
    { key: 'pen', label: 'Pen' },
    { key: 'text', label: 'Text' },
  ];

  return (
    <div className="space-y-4">
      {!pdf && !needPassword && (
        <div className="space-y-3">
          <label className="block text-sm font-medium">PDF link</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              inputMode="url"
              value={url}
              onInput={(e) => setUrl((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => { if (e.key === 'Enter') loadFromUrl(url); }}
              placeholder="https://example.com/document.pdf"
              className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
            <button
              type="button"
              onClick={() => loadFromUrl(url)}
              disabled={loading}
              className="rounded-lg bg-[#2b8bf2] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {loading ? 'Loading…' : 'Open PDF'}
            </button>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Paste any public PDF link. Some servers block cross-site fetching — if a link will not load, download the PDF and upload it here instead.
            {' '}<button type="button" className="underline" onClick={loadSample}>Try a sample PDF</button>
          </p>
          <DropZone accept=".pdf,application/pdf" label="OR DROP A PDF HERE TO VIEW IT" files={files} onFiles={setFiles} />
        </div>
      )}

      {loading && (
        <div className="rounded-xl border border-neutral-300 bg-white px-4 py-6 text-center text-sm dark:border-neutral-700 dark:bg-neutral-900" role="status">
          {loadLabel || 'Loading…'}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-400/50 bg-red-500/10 px-4 py-3 text-sm" role="alert">{error}</div>
      )}

      {needPassword && (
        <div className="space-y-3 rounded-xl border border-neutral-300 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-sm font-medium">This PDF is password-protected.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="password"
              value={password}
              onInput={(e) => setPassword((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && bytesRef.current) openBytes(bytesRef.current, sourceName || 'document.pdf', sourceId || 'unknown', password); }}
              placeholder="PDF password"
              className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
            <button
              type="button"
              onClick={() => bytesRef.current && openBytes(bytesRef.current, sourceName || 'document.pdf', sourceId || 'unknown', password)}
              className="rounded-lg bg-[#2b8bf2] px-4 py-2 text-sm font-semibold text-white"
            >
              Unlock &amp; view
            </button>
          </div>
          <button type="button" className="text-xs underline" onClick={() => { closeDoc();setError('');setLoading(false); }}>Cancel</button>
        </div>
      )}

      {pdf && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="font-medium break-all">{sourceName}</span>
            <span className="text-neutral-500 dark:text-neutral-400">{numPages} page{numPages === 1 ? '' : 's'}{sourceSize ? ` · ${formatBytes(sourceSize)}` : ''}{annotCount ? ` · ${annotCount} mark${annotCount === 1 ? '' : 's'}` : ''}</span>
            <button type="button" className="ml-auto text-xs underline" onClick={() => { closeDoc(); setError('');setLoading(false);setUrl('');setFiles([]);setAnnotMode(false); }}>Close &amp; open another</button>
          </div>

          {!!store?.recovery.length && (
            <section aria-label="Saved annotations recovery" className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
              {store.recovery.some(r=>r.kind==='legacy') && (
                <p>Older saved marks were left unchanged. Their original view was not recorded, so they cannot be placed safely and will not appear in exports.</p>
              )}
              {store.recovery.some(r=>r.kind==='unreadable') && (
                <p>This file has an unreadable saved marks record. It will not be overwritten or included in exports.</p>
              )}
              <div className="flex flex-wrap gap-3">
                {store.recovery.map(r=>(
                  <button key={r.kind} type="button" className="underline" onClick={()=>{
                    const label=r.kind==='legacy' ? 'legacy' : 'unreadable';
                    downloadBlob(new Blob([r.raw],{type:'application/json'}),'reader-'+label+'-marks.json');
                  }}>{r.kind==='legacy'?'Download legacy annotation JSON':'Download unreadable annotation JSON'}</button>
                ))}
                {!recoveryAccepted && (
                  <button type="button" className="underline" onClick={()=>setRecoveryAccepted(true)}>
                    I understand: export new marks only
                  </button>
                )}
                {recoveryAccepted && <span>Exports exclude the saved marks above.</span>}
              </div>
            </section>
          )}
          {(store?.notice || storageFailed) && <p role="status" className="text-sm text-amber-800 dark:text-amber-300">
            {store?.notice || 'Browser storage could not save these changes. Download a copy before closing.'}
          </p>}

          {showThumbs && numPages > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Page thumbnails">
              {Array.from({ length: Math.min(numPages, MAX_THUMBS) }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => goTo(n)}
                  className={`shrink-0 rounded-lg border p-1 text-center ${n === page ? 'border-[#2b8bf2] bg-[#2b8bf2]/10' : 'border-neutral-300 dark:border-neutral-700'}`}
                  aria-label={`Go to page ${n}`}
                >
                  {thumbs[n]
                    ? <img src={thumbs[n]} alt="" className="h-16 w-auto rounded" />
                    : <span className="flex h-16 w-12 items-center justify-center text-xs text-neutral-500">…</span>}
                  <span className="block text-[11px]">{n}</span>
                </button>
              ))}
              {numPages > MAX_THUMBS && <span className="self-center shrink-0 text-xs text-neutral-500">+{numPages - MAX_THUMBS} more — use the page box below</span>}
            </div>
          )}

          <div
            ref={stageRef}
            className="touch-none select-none overflow-hidden rounded-xl border border-neutral-300 bg-neutral-500 dark:border-neutral-700 dark:bg-neutral-600"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div ref={wrapRef} className="max-h-[72vh] overflow-auto">
              <div className="relative flex min-h-[200px] items-start justify-center p-1">
                {rendering && <span className="absolute z-10 mt-4 rounded bg-black/60 px-2 py-1 text-xs text-white">Rendering…</span>}
                <div className="relative" style={previewZoom !== null ? { transform: `scale(${previewZoom / zoom})`, transformOrigin: '0 0' } : undefined}>
                  <canvas ref={canvasRef} className="block max-w-none rounded bg-white shadow-lg" />
                  <canvas
                    ref={overlayRef}
                    className="absolute left-0 top-0 rounded"
                    style={{ pointerEvents: annotMode ? 'auto' : 'none', touchAction: 'none' }}
                    onPointerDown={onOverlayPointerDown}
                    onPointerMove={onOverlayPointerMove}
                    onPointerUp={onOverlayPointerUp}
                    onPointerCancel={onOverlayPointerUp}
                  />
                  {textDraft && textDraft.frame===currentFrame && (
                    <input
                      autoFocus
                      value={textDraft.value}
                      onInput={(e)=>{const td=textDraftRef.current;if(td)setNote({...td,value:(e.target as HTMLInputElement).value});}}
                      onKeyDown={(e)=>{if(e.key==='Enter')commitTextDraft();if(e.key==='Escape')setNote(null);}}
                      onBlur={commitTextDraft}
                      onPointerDown={(e) => e.stopPropagation()}
                      placeholder="Type a note…"
                      aria-label="Annotation text"
                      className="absolute z-20 w-40 rounded border border-[#2b8bf2] bg-white px-2 py-1 text-sm shadow-lg dark:bg-neutral-900"
                      style={{ left:textDraft.top[0]+'px',top:textDraft.top[1]+'px',fontSize:Math.max(12,textDraft.logicalSize)+'px' }}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
          <p className="text-center text-xs text-neutral-500 dark:text-neutral-400">
            {annotMode
              ? 'Annotate mode: drag on the page to draw. Tap a mark to select it, drag it to move, Delete key to remove.'
              : 'Swipe left / right to change page · pinch or double-tap to zoom · drag to pan when zoomed · ← → keys work too'}
          </p>

          <div className="sticky bottom-0 z-10 rounded-xl border border-neutral-300 bg-white p-2 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
              <button type="button" onClick={() => goTo(page - 1)} disabled={page <= 1} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-neutral-700" aria-label="Previous page">‹ Prev</button>
              <label className="flex items-center gap-1 text-sm">
                Page
                <input
                  type="number"
                  min={1}
                  max={numPages}
                  value={jumpText}
                  onInput={(e) => setJumpText((e.target as HTMLInputElement).value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') goTo(parseInt(jumpText, 10) || page); }}
                  onBlur={() => goTo(parseInt(jumpText, 10) || page)}
                  className="w-14 rounded border border-neutral-300 bg-white px-2 py-1 text-center text-sm dark:border-neutral-700 dark:bg-neutral-900"
                  aria-label="Page number"
                />
                / {numPages}
              </label>
              <button type="button" onClick={() => goTo(page + 1)} disabled={page >= numPages} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-neutral-700" aria-label="Next page">Next ›</button>
              <span className="mx-1 hidden h-6 w-px bg-neutral-300 sm:block dark:bg-neutral-700" />
              <button type="button" onClick={() => commitZoom(zoom - 0.25)} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700" aria-label="Zoom out">−</button>
              <input
                type="range"
                min={50}
                max={400}
                step={5}
                value={zoomPct}
                onInput={(e) => setPreviewZoom(Number((e.target as HTMLInputElement).value) / 100)}
                onPointerUp={(e) => commitZoom(Number((e.target as HTMLInputElement).value) / 100)}
                onKeyUp={(e) => commitZoom(Number((e.target as HTMLInputElement).value) / 100)}
                className="w-28 sm:w-48"
                aria-label="Zoom slider"
              />
              <label className="flex items-center gap-0.5 text-sm">
                <input
                  type="number"
                  min={50}
                  max={400}
                  value={zoomText}
                  onInput={(e) => setZoomText((e.target as HTMLInputElement).value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') commitZoom(Number(zoomText) / 100); }}
                  onBlur={() => commitZoom(Number(zoomText) / 100)}
                  className="w-16 rounded border border-neutral-300 bg-white px-2 py-1 text-center text-sm dark:border-neutral-700 dark:bg-neutral-900"
                  aria-label="Zoom percent"
                />
                %
              </label>
              <button type="button" onClick={() => commitZoom(zoom + 0.25)} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700" aria-label="Zoom in">+</button>
              <button type="button" onClick={() => { setFitMode('width'); commitZoom(1); }} className={`rounded-lg border px-3 py-2 text-sm ${fitMode === 'width' ? 'border-[#2b8bf2] bg-[#2b8bf2]/10' : 'border-neutral-300 dark:border-neutral-700'}`}>Fit width</button>
              <button type="button" onClick={() => { setFitMode('page'); commitZoom(1); }} className={`rounded-lg border px-3 py-2 text-sm ${fitMode === 'page' ? 'border-[#2b8bf2] bg-[#2b8bf2]/10' : 'border-neutral-300 dark:border-neutral-700'}`}>Fit page</button>
              <button type="button" onClick={() => setRotation((r) => ((r + 90) % 360) as 0 | 90 | 180 | 270)} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700" aria-label="Rotate page">Rotate view ⟳</button>
              <button type="button" onClick={() => setShowThumbs((s) => !s)} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700">{showThumbs ? 'Hide pages' : 'Show pages'}</button>
              <button type="button" onClick={() => { setAnnotMode((m) => !m);setSelectedId(null);cancelGesture();setNote(null);if (!annotMode) setAnnotTool('highlight'); }} className={`rounded-lg border px-3 py-2 text-sm ${annotMode ? 'border-[#2b8bf2] bg-[#2b8bf2] text-white' : 'border-neutral-300 dark:border-neutral-700'}`}>Annotate</button>
              {bytesRef.current && (
                <button type="button" onClick={() => bytesRef.current && downloadBlob(new Blob([bytesRef.current as any], { type: 'application/pdf' }), sourceName || 'document.pdf')} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700">Download original</button>
              )}
            </div>

            {annotMode && (
              <div className="mt-2 border-t border-neutral-200 pt-2 dark:border-neutral-800">
                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
                  {toolButtons.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => { setAnnotTool(t.key);setSelectedId(null);cancelGesture();setNote(null); }}
                      className={`rounded-lg border px-2.5 py-1.5 text-sm ${annotTool === t.key ? 'border-[#2b8bf2] bg-[#2b8bf2]/10' : 'border-neutral-300 dark:border-neutral-700'}`}
                    >
                      {t.label}
                    </button>
                  ))}
                  <span className="mx-1 hidden h-6 w-px bg-neutral-300 sm:block dark:bg-neutral-700" />
                  {PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => { setAnnotColor(c); if (selectedAnnot) updateSelected({ color: c }); }}
                      aria-label={`Colour ${c}`}
                      className={`h-6 w-6 rounded-full border ${annotColor === c ? 'ring-2 ring-[#2b8bf2] ring-offset-1' : 'border-black/20'}`}
                      style={{ background: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={annotColor}
                    onInput={(e) => { const v = (e.target as HTMLInputElement).value; setAnnotColor(v); if (selectedAnnot) updateSelected({ color: v }); }}
                    aria-label="Custom colour"
                    className="h-6 w-8 cursor-pointer rounded border border-neutral-300 bg-white p-0.5 dark:border-neutral-700 dark:bg-neutral-900"
                  />
                  {annotTool !== 'text' && (
                    <label className="flex items-center gap-1 text-sm">
                      Width
                      <select
                        value={annotWidth}
                        onChange={(e) => { const v = Number((e.target as HTMLSelectElement).value); setAnnotWidth(v); if (selectedAnnot) updateSelected({ logicalWidth: v }); }}
                        className="rounded border border-neutral-300 bg-white px-1 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                        aria-label="Line width"
                      >
                        {WIDTHS.map((w) => <option key={w} value={w}>{w}px</option>)}
                      </select>
                    </label>
                  )}
                  {annotTool === 'text' && (
                    <label className="flex items-center gap-1 text-sm">
                      Size
                      <select
                        value={textSizeKey}
                        onChange={(e) => setTextSizeKey((e.target as HTMLSelectElement).value as 'S' | 'M' | 'L')}
                        className="rounded border border-neutral-300 bg-white px-1 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                        aria-label="Text size"
                      >
                        <option value="S">Small</option>
                        <option value="M">Medium</option>
                        <option value="L">Large</option>
                      </select>
                    </label>
                  )}
                  <span className="mx-1 hidden h-6 w-px bg-neutral-300 sm:block dark:bg-neutral-700" />
                  <button type="button" onClick={undo} disabled={!histRef.current.undo.length} className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-sm disabled:opacity-40 dark:border-neutral-700">Undo</button>
                  <button type="button" onClick={redo} disabled={!histRef.current.redo.length} className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-sm disabled:opacity-40 dark:border-neutral-700">Redo</button>
                  <button type="button" onClick={deleteSelected} disabled={!selectedId} className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-sm disabled:opacity-40 dark:border-neutral-700">Delete</button>
                  <button type="button" onClick={clearPage} disabled={!(annotations[page] || []).length} className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-sm disabled:opacity-40 dark:border-neutral-700">Clear page</button>
                  <button type="button" onClick={clearAll} disabled={!annotCount} className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-sm disabled:opacity-40 dark:border-neutral-700">Clear all</button>
                  <button
                    type="button"
                    onClick={() => void saveAnnotated('vector')}
                    disabled={!annotCount || downloading || recoveryBlocked}
                    className="rounded-lg bg-[#2b8bf2] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {downloading ? 'Preparing…' : `Download annotated${annotCount ? ` (${annotCount})` : ''}`}
                  </button>
                </div>
                {recoveryBlocked && <p className="mt-2 text-center text-xs">
                  Acknowledge the saved marks notice above to export new marks.
                </p>}
                {rasterReady && (
                  <div className="mt-2 text-center text-xs" role="status">
                    <p>An image-only copy flattens text, links and forms. The original is unchanged.</p>
                    <button type="button" disabled={downloading} onClick={()=>void saveAnnotated('image')} className="mt-1 underline">
                      Download image-only copy
                    </button>
                  </div>
                )}
                <p className="mt-1.5 text-center text-xs text-neutral-500 dark:text-neutral-400">
                  Drag to draw · tap a mark to select it · drag to move · Delete to remove. Rotation changes the view, not the original PDF.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
