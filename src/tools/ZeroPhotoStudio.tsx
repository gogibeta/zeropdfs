import { useState, useRef, useEffect } from 'preact/hooks';
import type { ToolDef } from '../data/tools';
import { downloadBlob } from '../lib/sanitize';
import { applyWebGL2CameraRaw } from '../lib/gpuEngine';
import { CaptionControls, CaptionDragChip, drawCaptionOnCanvas, preloadCaptionDrawing, defaultCaption, type CaptionState } from '../components/CaptionOverlay';

type BlendMode = 'source-over' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten' | 'difference';
type StudioTool = 'move' | 'crop' | 'brush' | 'eraser' | 'text' | 'eyedropper';

interface StudioLayer {
  id: string;
  name: string;
  type: 'image' | 'paint' | 'text' | 'fill';
  visible: boolean;
  opacity: number;
  blend: BlendMode;
  img?: HTMLImageElement;
  paintCanvas?: HTMLCanvasElement;
  text?: string;
  textX?: number;
  textY?: number;
  textSize?: number;
  textColor?: string;
  fillColor?: string;
}

interface Adjustments {
  exposure: number;
  contrast: number;
  saturation: number;
  temperature: number;
  vibrance: number;
  blur: number;
  sharpen: number;
  vignette: number;
  grayscale: number;
  sepia: number;
  invert: number;
  hue: number;
}

const DEFAULT_ADJ: Adjustments = {
  exposure: 100, contrast: 100, saturation: 100, temperature: 0, vibrance: 0,
  blur: 0, sharpen: 0, vignette: 0, grayscale: 0, sepia: 0, invert: 0, hue: 0,
};

const PRESETS: Record<string, Partial<Adjustments>> = {
  'Original': DEFAULT_ADJ,
  'Cinematic': { contrast: 118, saturation: 92, temperature: -8, vignette: 35, exposure: 96 },
  'Teal & Orange': { contrast: 115, saturation: 122, hue: -8, temperature: 14, vignette: 25 },
  'Vintage Film': { contrast: 92, saturation: 82, sepia: 32, exposure: 104, vignette: 40 },
  'B&W Noir': { grayscale: 100, contrast: 138, exposure: 94, vignette: 45 },
  'Vibrant Pop': { contrast: 112, saturation: 135, exposure: 104, sharpen: 30 },
  'Warm Sunset': { temperature: 28, saturation: 118, exposure: 105, sepia: 12 },
  'Cyberpunk': { contrast: 126, saturation: 142, hue: 18, vignette: 30 },
};

export default function ZeroPhotoStudio({ tool }: { tool: ToolDef }) {
  const [docSize, setDocSize] = useState({ w: 1200, h: 800 });
  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // Burned into the export only — the live canvas is never drawn on, so
  // the editing document stays clean. The chip floats over the canvas so
  // the caption can be dragged; positions are relative, so they map to the
  // full-resolution export (exact at 100% zoom).
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const [layers, setLayers] = useState<StudioLayer[]>([]);
  const [activeLayerId, setActiveLayerId] = useState<string>('');
  const [activeTool, setActiveTool] = useState<StudioTool>('move');
  const [rightTab, setRightTab] = useState<'adjust' | 'layers' | 'presets'>('adjust');
  const [adj, setAdj] = useState<Adjustments>(DEFAULT_ADJ);
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [splitCompare, setSplitCompare] = useState(false);
  const [splitPct, setSplitPct] = useState(50);

  // Brush & Text tool controls
  const [brushColor, setBrushColor] = useState('#d97757');
  const [brushSize, setBrushSize] = useState(14);
  const [pickedHex, setPickedHex] = useState('#d97757');
  const [newText, setNewText] = useState('Studio Title');
  const [exportFmt, setExportFmt] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [exportQuality, setExportQuality] = useState(98);
  const [history, setHistory] = useState<Adjustments[]>([DEFAULT_ADJ]);
  const [histIdx, setHistIdx] = useState(0);
  const [status, setStatus] = useState('Drop any photo (PNG, JPG, WebP, GIF, BMP) or create a blank canvas to start editing.');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const histCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const pushAdj = (next: Adjustments) => {
    setAdj(next);
    const trimmed = history.slice(0, histIdx + 1);
    setHistory([...trimmed, next].slice(-30));
    setHistIdx(Math.min(29, trimmed.length));
  };

  const undo = () => {
    if (histIdx > 0) { const ni = histIdx - 1; setHistIdx(ni); setAdj(history[ni]); }
  };
  const redo = () => {
    if (histIdx < history.length - 1) { const ni = histIdx + 1; setHistIdx(ni); setAdj(history[ni]); }
  };

  /* Photoshop-style keyboard shortcuts */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
      const k = e.key.toLowerCase();
      if (k === 'v') setActiveTool('move');
      else if (k === 'm' || k === 'c') setActiveTool('crop');
      else if (k === 'b') setActiveTool('brush');
      else if (k === 'e') setActiveTool('eraser');
      else if (k === 't') setActiveTool('text');
      else if (k === 'i') setActiveTool('eyedropper');
      else if (k === '=') setZoom((z) => Math.min(300, z + 15));
      else if (k === '-') setZoom((z) => Math.max(25, z - 15));
      else if (k === '0') setZoom(100);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [histIdx, history]);

  /* Open file into a new image layer */
  const openImageFile = (file: File) => {
    const im = new Image();
    im.src = URL.createObjectURL(file);
    im.onload = () => {
      const id = `layer_${Date.now()}`;
      const paintC = document.createElement('canvas');
      paintC.width = im.width; paintC.height = im.height;
      const paintId = `paint_${Date.now()}`;
      setDocSize({ w: im.width, h: im.height });
      setLayers((prev) => {
        if (prev.length === 0) {
          setActiveLayerId(paintId);
          return [
            { id, name: file.name, type: 'image', visible: true, opacity: 100, blend: 'source-over', img: im },
            { id: paintId, name: 'Retouch / Paint Layer', type: 'paint', visible: true, opacity: 100, blend: 'source-over', paintCanvas: paintC },
          ];
        }
        setActiveLayerId(id);
        return [...prev, { id, name: file.name, type: 'image', visible: true, opacity: 100, blend: 'source-over', img: im }];
      });
      setStatus(`Loaded ${file.name} (${im.width}×${im.height}px) — 100% on-device.`);
    };
  };

  const createBlankDoc = () => {
    const paintC = document.createElement('canvas');
    paintC.width = 1200; paintC.height = 800;
    const fillId = `fill_${Date.now()}`;
    const paintId = `paint_${Date.now() + 1}`;
    setDocSize({ w: 1200, h: 800 });
    setLayers([
      { id: fillId, name: 'Background Fill', type: 'fill', visible: true, opacity: 100, blend: 'source-over', fillColor: '#ffffff' },
      { id: paintId, name: 'Layer 1 (Paint)', type: 'paint', visible: true, opacity: 100, blend: 'source-over', paintCanvas: paintC },
    ]);
    setActiveLayerId(paintId);
    setAdj(DEFAULT_ADJ);
    setStatus('Created new 1200×800px document.');
  };

  /* Composite all layers + non-destructive Camera Raw adjustments + Histogram */
  const renderComposite = () => {
    const c = canvasRef.current;
    if (!c) return;
    // A 90°/270° rotation swaps the canvas dimensions — the old code kept
    // the 1200×800 canvas and rotated inside it, cropping the image and
    // leaving the status bar showing the pre-rotation size.
    const swap = rotation % 180 !== 0;
    const W = swap ? docSize.h : docSize.w;
    const H = swap ? docSize.w : docSize.h;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);

    const drawStack = (applyAdj: boolean) => {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      // Draw in document coordinates (docSize), centered after rotation,
      // so a 90° turn fills the swapped canvas instead of being cropped.
      ctx.translate(-docSize.w / 2, -docSize.h / 2);
      if (applyAdj) {
        ctx.filter = [
          `brightness(${adj.exposure}%)`,
          `contrast(${adj.contrast}%)`,
          `saturate(${adj.saturation}%)`,
          `hue-rotate(${adj.hue + adj.temperature * 0.6}deg)`,
          `grayscale(${adj.grayscale}%)`,
          `sepia(${adj.sepia + Math.max(0, adj.temperature * 0.4)}%)`,
          `invert(${adj.invert}%)`,
          adj.blur > 0 ? `blur(${adj.blur}px)` : '',
        ].filter(Boolean).join(' ');
      } else {
        ctx.filter = 'none';
      }
      for (const l of layers) {
        if (!l.visible) continue;
        ctx.save();
        ctx.globalAlpha = l.opacity / 100;
        ctx.globalCompositeOperation = l.blend;
        if (l.type === 'fill') {
          ctx.fillStyle = l.fillColor || '#ffffff';
          ctx.fillRect(0, 0, docSize.w, docSize.h);
        } else if (l.type === 'image' && l.img) {
          ctx.drawImage(l.img, 0, 0, docSize.w, docSize.h);
        } else if (l.type === 'paint' && l.paintCanvas) {
          ctx.drawImage(l.paintCanvas, 0, 0, docSize.w, docSize.h);
        } else if (l.type === 'text' && l.text) {
          ctx.fillStyle = l.textColor || '#ffffff';
          ctx.font = `bold ${l.textSize || 56}px "Space Grotesk", sans-serif`;
          ctx.fillText(l.text, l.textX || 80, l.textY || 140);
        }
        ctx.restore();
      }
      ctx.restore();
      ctx.filter = 'none';
      if (applyAdj && adj.vignette > 0) {
        const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.72);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, `rgba(0,0,0,${(adj.vignette / 100) * 0.85})`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
    };

    if (layers.length > 0 && adj.blur === 0) {
      drawStack(false);
      const gpuOut = applyWebGL2CameraRaw(c, adj);
      if (gpuOut) {
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(gpuOut, 0, 0, W, H);
      } else {
        ctx.clearRect(0, 0, W, H);
        drawStack(true);
      }
    } else {
      drawStack(true);
    }
    if (splitCompare) {
      const splitX = Math.round((splitPct / 100) * W);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, splitX, H); ctx.clip();
      ctx.clearRect(0, 0, splitX, H);
      drawStack(false);
      ctx.restore();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, W / 400);
      ctx.beginPath(); ctx.moveTo(splitX, 0); ctx.lineTo(splitX, H); ctx.stroke();
    }

    // Update live RGB histogram
    if (histCanvasRef.current && layers.length > 0) {
      const hc = histCanvasRef.current; const hctx = hc.getContext('2d')!;
      const sample = document.createElement('canvas'); sample.width = 160; sample.height = 100;
      const sctx = sample.getContext('2d')!; sctx.drawImage(c, 0, 0, 160, 100);
      const d = sctx.getImageData(0, 0, 160, 100).data;
      const rB = new Uint32Array(64), gB = new Uint32Array(64), bB = new Uint32Array(64);
      for (let i = 0; i < d.length; i += 4) { rB[d[i] >> 2]++; gB[d[i + 1] >> 2]++; bB[d[i + 2] >> 2]++; }
      const mx = Math.max(1, ...rB, ...gB, ...bB);
      hctx.fillStyle = '#111214'; hctx.fillRect(0, 0, hc.width, hc.height);
      const drawHist = (bins: Uint32Array, col: string) => {
        hctx.fillStyle = col;
        for (let i = 0; i < 64; i++) {
          const h = (bins[i] / mx) * hc.height;
          hctx.fillRect(i * (hc.width / 64), hc.height - h, hc.width / 64, h);
        }
      };
      drawHist(rB, 'rgba(239,68,68,0.55)'); drawHist(gB, 'rgba(34,197,94,0.55)'); drawHist(bB, 'rgba(59,130,246,0.55)');
    }
  };

  useEffect(() => { renderComposite(); }, [layers, adj, rotation, flipH, flipV, splitCompare, splitPct, docSize]);

  /* Canvas pointer handling (Brush, Eraser, Eyedropper, Text placement) */
  const getCanvasPt = (e: MouseEvent) => {
    const c = canvasRef.current!; const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  const paintAt = (x: number, y: number) => {
    let target = layers.find((l) => l.id === activeLayerId && l.type === 'paint') || layers.find((l) => l.type === 'paint');
    if (!target || !target.paintCanvas) return;
    const pctx = target.paintCanvas.getContext('2d')!;
    pctx.save();
    pctx.globalCompositeOperation = activeTool === 'eraser' ? 'destination-out' : 'source-over';
    pctx.fillStyle = brushColor;
    pctx.beginPath(); pctx.arc(x, y, brushSize, 0, Math.PI * 2); pctx.fill();
    pctx.restore();
    renderComposite();
  };

  const onCanvasDown = (e: MouseEvent) => {
    if (!layers.length) return;
    const pt = getCanvasPt(e);
    if (activeTool === 'eyedropper') {
      const px = canvasRef.current!.getContext('2d')!.getImageData(Math.floor(pt.x), Math.floor(pt.y), 1, 1).data;
      const hex = `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      setPickedHex(hex); setBrushColor(hex); setStatus(`Picked color ${hex}`);
      return;
    }
    if (activeTool === 'text') {
      const id = `txt_${Date.now()}`;
      setLayers((prev) => [...prev, { id, name: `Text: ${newText.slice(0, 14)}`, type: 'text', visible: true, opacity: 100, blend: 'source-over', text: newText, textX: pt.x, textY: pt.y, textSize: Math.max(24, Math.round(docSize.w * 0.05)), textColor: brushColor }]);
      setActiveLayerId(id); setActiveTool('move'); setStatus('Added text layer! Toggle visibility or blend mode in Layers.');
      return;
    }
    if (activeTool === 'brush' || activeTool === 'eraser') {
      drawingRef.current = true;
      paintAt(pt.x, pt.y);
    }
  };

  const onCanvasMove = (e: MouseEvent) => {
    if (!drawingRef.current) return;
    const pt = getCanvasPt(e);
    paintAt(pt.x, pt.y);
  };

  const exportImage = async () => {
    const c = canvasRef.current; if (!c) return;
    const ext = exportFmt === 'image/png' ? 'png' : exportFmt === 'image/jpeg' ? 'jpg' : 'webp';
    // Copy to an offscreen canvas — drawing the caption onto the live
    // canvas would pollute the editing document.
    const off = document.createElement('canvas');
    off.width = c.width; off.height = c.height;
    const octx = off.getContext('2d')!;
    octx.drawImage(c, 0, 0);
    await preloadCaptionDrawing(caption);
    drawCaptionOnCanvas(octx, caption, off.width, off.height);
    off.toBlob((b) => {
      if (!b) return;
      downloadBlob(b, `zeropdf-studio-export.${ext}`);
      setStatus(`Exported ${c.width}×${c.height} ${ext.toUpperCase()} (${(b.size / 1024).toFixed(1)} KB).`);
    }, exportFmt, exportQuality / 100);
  };

  const toolBtns: { id: StudioTool; key: string; label: string; glyph: string }[] = [
    { id: 'move', key: 'V', label: 'Move', glyph: '↖' },
    { id: 'crop', key: 'C', label: 'Transform', glyph: '⬚' },
    { id: 'brush', key: 'B', label: 'Brush', glyph: '✎' },
    { id: 'eraser', key: 'E', label: 'Eraser', glyph: '⌫' },
    { id: 'text', key: 'T', label: 'Text', glyph: 'T' },
    { id: 'eyedropper', key: 'I', label: 'Pick Color', glyph: '◎' },
  ];

  return (
    <div className="rounded-2xl overflow-hidden border-2 border-[#2a2d33] bg-[#141619] text-[#e5e7eb] shadow-2xl select-none">
      {/* Top Studio Menu & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#1c1f24] border-b border-[#2b2f36] text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono font-bold text-[#d97757] tracking-wider mr-2">PHOTO STUDIO</span>
          <label className="px-2.5 py-1 rounded bg-[#2a2e35] hover:bg-[#353a43] cursor-pointer font-medium">
            Open Photo
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) openImageFile(f); }} />
          </label>
          <button type="button" onClick={createBlankDoc} className="px-2.5 py-1 rounded bg-[#2a2e35] hover:bg-[#353a43]">New Canvas</button>
          <button type="button" onClick={undo} disabled={histIdx === 0} className="px-2 py-1 rounded bg-[#2a2e35] hover:bg-[#353a43] disabled:opacity-40" title="Ctrl+Z">↶ Undo</button>
          <button type="button" onClick={redo} disabled={histIdx >= history.length - 1} className="px-2 py-1 rounded bg-[#2a2e35] hover:bg-[#353a43] disabled:opacity-40" title="Ctrl+Shift+Z">↷ Redo</button>
          <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} className="px-2 py-1 rounded bg-[#2a2e35] hover:bg-[#353a43]">↻ 90°</button>
          <button type="button" onClick={() => setFlipH(!flipH)} className="px-2 py-1 rounded bg-[#2a2e35] hover:bg-[#353a43]">⇆ Flip H</button>
          <button type="button" onClick={() => setFlipV(!flipV)} className="px-2 py-1 rounded bg-[#2a2e35] hover:bg-[#353a43]">⇅ Flip V</button>
          <button type="button" onClick={() => setSplitCompare(!splitCompare)} className={`px-2.5 py-1 rounded font-medium ${splitCompare ? 'bg-[#d97757] text-white' : 'bg-[#2a2e35] hover:bg-[#353a43]'}`}>Before / After</button>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setZoom((z) => Math.max(25, z - 15))} className="px-2 py-1 rounded bg-[#2a2e35]">−</button>
          <span className="font-mono w-11 text-center">{zoom}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(300, z + 15))} className="px-2 py-1 rounded bg-[#2a2e35]">+</button>
          <select value={exportFmt} onChange={(e) => setExportFmt(e.currentTarget.value as any)} className="bg-[#2a2e35] rounded px-2 py-1 text-xs">
            <option value="image/png">PNG</option>
            <option value="image/jpeg">JPG</option>
            <option value="image/webp">WebP</option>
          </select>
          <button type="button" onClick={exportImage} disabled={!layers.length} className="px-3 py-1 rounded bg-[#d97757] hover:bg-[#e08262] text-white font-semibold disabled:opacity-40">Export As</button>
        </div>
      </div>

      {/* Main 3-Pane Photoshop/ZeroPhotoStudio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[54px_1fr_290px] min-h-[560px]">
        {/* Left Vertical Tool Rail */}
        <div className="flex lg:flex-col items-center gap-1 p-1.5 bg-[#191c21] border-b lg:border-b-0 lg:border-r border-[#2b2f36]">
          {toolBtns.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTool(t.id)}
              title={`${t.label} (${t.key})`}
              className={`w-10 h-10 rounded-lg flex flex-col items-center justify-center text-sm transition ${activeTool === t.id ? 'bg-[#d97757] text-white shadow' : 'text-neutral-300 hover:bg-[#2a2e35]'}`}
            >
              <span>{t.glyph}</span>
              <span className="text-[9px] font-mono opacity-75">{t.key}</span>
            </button>
          ))}
          <div className="lg:mt-auto flex lg:flex-col items-center gap-1.5 pt-2">
            <input type="color" value={brushColor} onInput={(e) => setBrushColor(e.currentTarget.value)} title="Foreground Color" className="w-8 h-8 rounded cursor-pointer border border-neutral-600 bg-transparent" />
            <span className="text-[9px] font-mono opacity-70">{pickedHex}</span>
          </div>
        </div>

        {/* Center Checkerboard Canvas Viewport */}
        <div
          className="relative flex flex-col items-center justify-center overflow-auto p-6"
          style={{
            backgroundImage: 'linear-gradient(45deg, #1b1e23 25%, transparent 25%), linear-gradient(-45deg, #1b1e23 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b1e23 75%), linear-gradient(-45deg, transparent 75%, #1b1e23 75%)',
            backgroundSize: '20px 20px',
            backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
            backgroundColor: '#121417',
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer?.files?.[0]; if (f) openImageFile(f); }}
        >
          {(activeTool === 'brush' || activeTool === 'eraser' || activeTool === 'text') && (
            <div className="absolute top-3 left-3 z-10 flex items-center gap-3 px-3 py-1.5 rounded-lg bg-[#1c1f24]/95 border border-[#32363f] text-xs">
              {(activeTool === 'brush' || activeTool === 'eraser') && (
                <label className="flex items-center gap-2">Size: {brushSize}px
                  <input type="range" min={2} max={80} value={brushSize} onInput={(e) => setBrushSize(Number(e.currentTarget.value))} />
                </label>
              )}
              {activeTool === 'text' && (
                <label className="flex items-center gap-2">Click canvas to place:
                  <input value={newText} onInput={(e) => setNewText(e.currentTarget.value)} className="bg-[#2a2e35] px-2 py-0.5 rounded text-xs" />
                </label>
              )}
            </div>
          )}

          {layers.length === 0 ? (
            <div className="text-center space-y-4 max-w-sm p-8 rounded-2xl border-2 border-dashed border-[#343841] bg-[#191c21]/90">
              <div className="text-3xl">🎨</div>
              <div className="text-sm font-bold tracking-wide uppercase">Drop Any Photo Into Studio</div>
              <p className="text-xs text-neutral-400">Multi-layer compositing, Camera Raw sliders, blend modes, retouch brush, RGB histogram & instant export — 100% private on your device.</p>
              <div className="flex justify-center gap-2">
                <label className="px-4 py-2 rounded-lg bg-[#d97757] hover:bg-[#e08262] text-white text-xs font-semibold cursor-pointer">
                  Open Photo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) openImageFile(f); }} />
                </label>
                <button type="button" onClick={createBlankDoc} className="px-4 py-2 rounded-lg bg-[#2a2e35] hover:bg-[#353a43] text-xs font-semibold">Blank 1200×800</button>
              </div>
            </div>
          ) : (
            <div ref={canvasWrapRef} className="relative" style={{ width: `${Math.min(100, zoom)}%` }}>
              <canvas
                ref={canvasRef}
                onMouseDown={onCanvasDown}
                onMouseMove={onCanvasMove}
                onMouseUp={() => { drawingRef.current = false; }}
                onMouseLeave={() => { drawingRef.current = false; }}
                className={`max-w-full h-auto mx-auto shadow-2xl border border-[#343841] ${activeTool === 'brush' || activeTool === 'eraser' ? 'cursor-crosshair' : activeTool === 'eyedropper' ? 'cursor-copy' : 'cursor-default'}`}
              />
              <CaptionDragChip caption={caption} onChange={setCaption} containerRef={canvasWrapRef} />
              {splitCompare && (
                <div className="mt-2 flex items-center gap-2 justify-center text-[11px] font-mono">
                  <span>Original</span>
                  <input type="range" min={5} max={95} value={splitPct} onInput={(e) => setSplitPct(Number(e.currentTarget.value))} className="w-48" />
                  <span>Edited</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Tabbed Inspector (Camera Raw Adjustments / Layers / Presets + Histogram) */}
        <div className="flex flex-col bg-[#191c21] border-t lg:border-t-0 lg:border-l border-[#2b2f36] text-xs">
          {/* Live RGB Histogram */}
          <div className="p-2.5 border-b border-[#2b2f36]">
            <div className="flex justify-between text-[10px] font-mono uppercase text-neutral-400 mb-1">
              <span>RGB Histogram</span>
              <span>{rotation % 180 === 90 ? `${docSize.h}×${docSize.w}` : `${docSize.w}×${docSize.h}`}</span>
            </div>
            <canvas ref={histCanvasRef} width={256} height={58} className="w-full h-14 rounded bg-[#111214] border border-[#2b2f36]" />
          </div>

          {/* Inspector Tabs */}
          <div className="grid grid-cols-3 border-b border-[#2b2f36] font-mono text-[11px]">
            {(['adjust', 'layers', 'presets'] as const).map((tab) => (
              <button key={tab} type="button" onClick={() => setRightTab(tab)} className={`py-2 uppercase ${rightTab === tab ? 'bg-[#252931] text-[#d97757] border-b-2 border-[#d97757] font-bold' : 'text-neutral-400 hover:text-white'}`}>
                {tab === 'adjust' ? 'Raw' : tab}
              </button>
            ))}
          </div>

          <div className="p-3 overflow-y-auto flex-1 space-y-3 max-h-[440px]">
            {rightTab === 'adjust' && (
              <>
                {[
                  { k: 'exposure', lbl: 'Exposure', min: 30, max: 200 },
                  { k: 'contrast', lbl: 'Contrast', min: 30, max: 220 },
                  { k: 'saturation', lbl: 'Saturation', min: 0, max: 220 },
                  { k: 'temperature', lbl: 'Temperature', min: -50, max: 50 },
                  { k: 'hue', lbl: 'Hue Shift', min: -180, max: 180 },
                  { k: 'vignette', lbl: 'Vignette', min: 0, max: 100 },
                  { k: 'blur', lbl: 'Gaussian Blur', min: 0, max: 16 },
                  { k: 'grayscale', lbl: 'Black & White', min: 0, max: 100 },
                  { k: 'sepia', lbl: 'Sepia Tone', min: 0, max: 100 },
                  { k: 'invert', lbl: 'Invert', min: 0, max: 100 },
                ].map((s) => (
                  <label key={s.k} className="block space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-neutral-300">{s.lbl}</span>
                      <span className="font-mono text-neutral-400">{(adj as any)[s.k]}</span>
                    </div>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      value={(adj as any)[s.k]}
                      onInput={(e) => pushAdj({ ...adj, [s.k]: Number(e.currentTarget.value) })}
                      className="w-full accent-[#d97757]"
                    />
                  </label>
                ))}
                <button type="button" onClick={() => pushAdj(DEFAULT_ADJ)} className="w-full py-1.5 rounded bg-[#2a2e35] hover:bg-[#353a43] text-neutral-300 font-medium">Reset All Adjustments</button>
              </>
            )}

            {rightTab === 'layers' && (
              <div className="space-y-2">
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => {
                    const pc = document.createElement('canvas'); pc.width = docSize.w; pc.height = docSize.h;
                    const id = `paint_${Date.now()}`;
                    setLayers((p) => [...p, { id, name: `Paint Layer ${p.length + 1}`, type: 'paint', visible: true, opacity: 100, blend: 'source-over', paintCanvas: pc }]);
                    setActiveLayerId(id);
                  }} className="flex-1 py-1.5 rounded bg-[#2a2e35] hover:bg-[#353a43]">+ Paint Layer</button>
                  <label className="flex-1 py-1.5 rounded bg-[#2a2e35] hover:bg-[#353a43] text-center cursor-pointer">
                    + Image
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) openImageFile(f); }} />
                  </label>
                </div>
                {[...layers].reverse().map((l) => (
                  <div key={l.id} onClick={() => setActiveLayerId(l.id)} className={`p-2 rounded-lg border cursor-pointer space-y-1.5 ${activeLayerId === l.id ? 'border-[#d97757] bg-[#252931]' : 'border-[#2b2f36] bg-[#1e2127]'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setLayers((p) => p.map((x) => x.id === l.id ? { ...x, visible: !x.visible } : x)); }} className="text-xs">{l.visible ? '👁' : '🚫'}</button>
                      <span className="truncate flex-1 font-medium">{l.name}</span>
                      <button type="button" onClick={(e) => { e.stopPropagation(); setLayers((p) => p.filter((x) => x.id !== l.id)); }} className="text-rose-400 hover:text-rose-300">✕</button>
                    </div>
                    <div className="flex items-center gap-2 text-[10px]">
                      <select value={l.blend} onChange={(e) => setLayers((p) => p.map((x) => x.id === l.id ? { ...x, blend: e.currentTarget.value as BlendMode } : x))} className="bg-[#141619] rounded px-1.5 py-0.5 flex-1">
                        <option value="source-over">Normal</option>
                        <option value="multiply">Multiply</option>
                        <option value="screen">Screen</option>
                        <option value="overlay">Overlay</option>
                        <option value="darken">Darken</option>
                        <option value="lighten">Lighten</option>
                        <option value="difference">Difference</option>
                      </select>
                      <input type="range" min={0} max={100} value={l.opacity} onInput={(e) => setLayers((p) => p.map((x) => x.id === l.id ? { ...x, opacity: Number(e.currentTarget.value) } : x))} className="w-20 accent-[#d97757]" />
                      <span className="font-mono w-7">{l.opacity}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {rightTab === 'presets' && (
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(PRESETS).map(([pName, pAdj]) => (
                  <button key={pName} type="button" onClick={() => pushAdj({ ...DEFAULT_ADJ, ...pAdj })} className="p-2.5 rounded-lg border border-[#2b2f36] bg-[#22252b] hover:border-[#d97757] text-left font-medium transition">
                    {pName}
                  </button>
                ))}
                <div className="col-span-2 pt-2 border-t border-[#2b2f36] space-y-1">
                  <div className="flex justify-between text-[11px] text-neutral-400"><span>Export Quality</span><span>{exportQuality}%</span></div>
                  <input type="range" min={40} max={100} value={exportQuality} onInput={(e) => setExportQuality(Number(e.currentTarget.value))} className="w-full accent-[#d97757]" />
                </div>
                <div className="col-span-2 pt-2 border-t border-[#2b2f36]">
                  <CaptionControls caption={caption} onChange={setCaption} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Studio Status Bar */}
      <div className="px-3 py-1.5 bg-[#1c1f24] border-t border-[#2b2f36] flex flex-wrap justify-between items-center text-[11px] font-mono text-neutral-400">
        <span>● {status}</span>
        <span>Shortcuts: V Move · B Brush · E Eraser · T Text · I Pick · Ctrl+Z Undo</span>
      </div>
    </div>
  );
}
