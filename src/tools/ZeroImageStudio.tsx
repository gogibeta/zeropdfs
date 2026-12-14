import React, { useEffect, useId, useRef, useState } from 'react';
import JSZip from 'jszip';
import { uniqueZipName } from '../lib/zipNames';
import QRCode from 'qrcode';
import type { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import QrGenerator from '../components/QrGenerator';
import { CaptionOverlay, CaptionControls, CaptionDragChip, burnCaptionIntoBlob, drawCaptionOnCanvas, preloadCaptionDrawing, defaultCaption, type CaptionState } from '../components/CaptionOverlay';
import { announceDownload, clearDownloadIfCurrent, downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';
import { validateImageCanvasSize, applyPixelOp, fileToImage, processImageCanvas, removeAutoBackground, removeFastBackground, removePortraitBackground, removeHdBackground, getCachedBgModels, extractPalette, decodeGif, encodeGif, parseExif, encodeIco, FILTER_PRESETS as ENGINE_FILTERS, EFFECTS_21, type PixelOp, type CutoutProgress } from '../lib/imageEngine';
import { encodeBarcode, validateBarcode, barcodeToSvg, BARCODE_FORMATS, type BarcodeFormat } from '../lib/barcode';
import jsQR from 'jsqr';
import { VideoToGif, BackgroundGenerator, WebcamPhoto, TextFavicon } from './ZeroImageSpecial';
import GeminiWatermarkRemover from '../components/GeminiWatermarkRemover';
import ScreenshotEditor from '../components/ScreenshotEditor';
import { warmupBgMethod, cutoutInWorker, isBgWorkerAvailable } from '../lib/bgRemoveClient';
import ManualErase from '../components/ManualErase';
import MetadataCleaner from './MetadataCleaner';

const SOCIAL_PRESETS: Record<string, [number, number]> = {
  'instagram-post-image': [1080, 1080],
  'instagram-story-image': [1080, 1920],
  'linkedin-banner-image': [1584, 396],
  'linkedin-post-image': [1200, 627],
  'x-header-image': [1500, 500],
  'x-post-image': [1200, 675],
  'youtube-banner-image': [2560, 1440],
  'youtube-thumbnail-image': [1280, 720],
  'og-image-maker': [1200, 630],
  // NOTE: profile-picture-maker is NOT here — it has its own circle-avatar
  // branch (ring presets, zoom, positioning); the square social maker was wrong for it.
};

const FILTER_PRESETS: Record<string, string> = {
  'grayscale-image': 'grayscale(100%)',
  'sepia-filter': 'sepia(100%)',
  'invert-image': 'invert(100%)',
  'blur-image': 'blur(4px)',
  'sharpen-image': 'contrast(135%) saturate(110%)',
  'gamma-correction': 'brightness(115%) contrast(110%)',
  'hue-shift': 'hue-rotate(90deg)',
  'solarize-image': 'invert(80%) contrast(160%)',
  'duotone-generator': 'grayscale(100%) sepia(100%) hue-rotate(190deg) saturate(300%)',
  'posterize-image': 'contrast(220%) saturate(180%)',
  'threshold-image': 'grayscale(100%) contrast(600%)',
  'emboss-image': 'grayscale(100%) contrast(180%) brightness(110%)',
  'edge-detection': 'grayscale(100%) invert(100%) contrast(300%)',
  'photo-to-sketch': 'grayscale(100%) contrast(240%) brightness(120%)',
  'halftone-generator': 'grayscale(100%) contrast(250%)',
  'colorize-image': 'sepia(100%) hue-rotate(300deg) saturate(250%)',
  'vignette-effect': 'contrast(115%) brightness(95%)',
  'film-grain': 'contrast(115%) sepia(15%)',
  'image-color-blindness': 'sepia(35%) hue-rotate(-20deg) saturate(70%)',
};

// Real pixel-op chains for the single-effect slugs. The old CSS `filter`
// strings only approximated these (sharpen/emboss/sobel were faked with
// contrast) and never changed the exported pixels for several tools.
const OP_CHAINS: Record<string, PixelOp[]> = {
  'grayscale-image': [{ kind: 'grayscale' }],
  'sepia-filter': [{ kind: 'sepia' }],
  'invert-image': [{ kind: 'invert' }],
  'blur-image': [{ kind: 'blur', radius: 4 }],
  'sharpen-image': [{ kind: 'sharpen' }],
  'gamma-correction': [{ kind: 'gamma', value: 0.85 }],
  'hue-shift': [{ kind: 'hueRotate', degrees: 90 }],
  'solarize-image': [{ kind: 'invert' }, { kind: 'contrast', amount: 60 }],
  'posterize-image': [{ kind: 'posterize', levels: 4 }],
  'threshold-image': [{ kind: 'threshold', level: 128 }],
  'emboss-image': [{ kind: 'emboss' }],
  'edge-detection': [{ kind: 'sobel' }],
  'photo-to-sketch': [{ kind: 'grayscale' }, { kind: 'contrast', amount: 60 }, { kind: 'brightness', amount: 20 }],
  'halftone-generator': [{ kind: 'halftone', cell: 6 }],
  'colorize-image': [{ kind: 'colorize', color: '#3b82f6', strength: 60 }],
  'vignette-effect': [{ kind: 'vignette', strength: 60 }],
  'film-grain': [{ kind: 'filmGrain', amount: 30 }],
  'image-color-blindness': [{ kind: 'colorblind', type: 'deuteranopia' }],
  'duotone-generator': [{ kind: 'duotone', shadow: '#111111', highlight: '#ffd84d', strength: 100 }],
};

const FORMAT_MAP: Record<string, 'image/png' | 'image/jpeg' | 'image/webp'> = {
  'jpg-to-png': 'image/png', 'webp-to-png': 'image/png', 'avif-to-png': 'image/png', 'bmp-to-png': 'image/png', 'gif-to-png': 'image/png',
  'png-to-jpg': 'image/jpeg', 'webp-to-jpg': 'image/jpeg', 'avif-to-jpg': 'image/jpeg',
  'image-compress': 'image/webp', 'batch-compress': 'image/webp',
  'jpg-to-webp': 'image/webp', 'png-to-webp': 'image/webp',
};

// Drag-to-draw rectangles over an image, in % coordinates. Single mode
// The overlay's own box is exactly the visible source image, not a
// full-width, object-fit letterbox. Percentages map to real source pixels.
type ImageRegion = { x: number; y: number; w: number; h: number };
function RegionOverlay({ img, rects, onRects, single, busy }: {
  img: string;
  rects: ImageRegion[];
  onRects: (r: ImageRegion[]) => void;
  single: boolean;
  busy: boolean;
}) {
  const [displayWidth, setDisplayWidth] = useState(0);
  const [draft, setDraft] = useState<ImageRegion | null>(null);
  const startRef = useRef<{ x: number; y: number; pointer: number } | null>(null);
  const pct = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, ((e.clientX - r.left) / Math.max(1, r.width)) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - r.top) / Math.max(1, r.height)) * 100)),
    };
  };
  const norm = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: Math.min(a.x, b.x), y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y),
  });
  const cancel = () => { startRef.current = null; setDraft(null); };
  return (
    <div
      className="relative mx-auto max-w-full cursor-crosshair touch-none select-none"
      style={displayWidth > 0 ? { width: displayWidth } : { maxHeight: 480 }}
      onPointerDown={(e) => {
        if (busy || displayWidth === 0 || e.button !== 0 || (e.target as Element).closest('button')) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        startRef.current = { ...pct(e), pointer: e.pointerId };
        setDraft(null);
      }}
      onPointerMove={(e) => {
        if (startRef.current?.pointer === e.pointerId) setDraft(norm(startRef.current, pct(e)));
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onPointerUp={(e) => {
        if (startRef.current?.pointer !== e.pointerId) return;
        const r = norm(startRef.current, pct(e));
        cancel();
        const box = e.currentTarget.getBoundingClientRect();
        if (busy || r.w * box.width < 200 || r.h * box.height < 200) return;
        onRects(single ? [r] : [...rects, r]);
      }}
    >
      <img src={img} alt="Select a region" className="checkerboard block h-auto max-h-[480px] w-full rounded-xl ring-1 ring-neutral-300"
        onLoad={(e) => {
          const { naturalWidth, naturalHeight } = e.currentTarget;
          setDisplayWidth(naturalWidth * Math.min(1, 480 / Math.max(1, naturalHeight)));
        }}
        draggable={false} />
      {rects.map((r, i) => single ? (
        <div
          key={i}
          className="pointer-events-none absolute border-2 border-dashed border-blue-500 bg-blue-500/10"
          style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }}
        />
      ) : (
        <button
          key={i}
          type="button"
          aria-label="Remove region"
          title="Click to remove this region"
          disabled={busy}
          onClick={() => onRects(rects.filter((_, j) => j !== i))}
          className="absolute border-2 border-dashed border-blue-500 bg-blue-500/10"
          style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }}
        />
      ))}
      {draft && (
        <div className="pointer-events-none absolute border-2 border-blue-500 bg-blue-500/20" style={{ left: `${draft.x}%`, top: `${draft.y}%`, width: `${draft.w}%`, height: `${draft.h}%` }} />
      )}
    </div>
  );
}

async function encodeShape(canvas: HTMLCanvasElement, format: 'image/png' | 'image/jpeg' | 'image/webp', quality: number): Promise<Blob> {
  if (format === 'image/jpeg') {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not open the image canvas.');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  return new Promise((resolve, reject) => canvas.toBlob((blob) => {
    if (!blob || blob.type !== format || !blob.size) {
      reject(new Error('Could not encode the selected format. Try a smaller image or PNG.'));
    } else resolve(blob);
  }, format, quality));
}

function regionPixels(region: ImageRegion, width: number, height: number) {
  const x = Math.min(width - 1, Math.floor(region.x * width / 100));
  const y = Math.min(height - 1, Math.floor(region.y * height / 100));
  const right = Math.min(width, Math.ceil((region.x + region.w) * width / 100));
  const bottom = Math.min(height, Math.ceil((region.y + region.h) * height / 100));
  return { x, y, w: Math.max(1, right - x), h: Math.max(1, bottom - y) };
}

export default function ZeroImageStudio({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const exportFilenameId = `${s}-export-filename-${useId()}`;
  const isViewer = s === 'image-viewer';
  const isAvatar = s === 'profile-picture-maker';
  const isRedaction = s === 'image-redact';
  const shapeExport = s === 'circle-crop' || s === 'rounded-corners' || s === 'image-border';
  const isBrowserMockup = s === 'browser-mockup';
  const fixedPng = s === 'screenshot-stitch-vertical' || s === 'contact-sheet' || isBrowserMockup;
  const pngOnly = s === 'remove-background' || isRedaction || fixedPng;
  const isRegionTool = isRedaction || s === 'image-pixelate' || s === 'image-crop' || s === 'batch-crop';
  // Batch 128/129: ExifTool-style metadata viewer + cleaner (lossless byte
  // surgery, all image formats + PDF). One canonical tool; the old
  // remove-metadata/exif-remover/exif-viewer/image-metadata slugs redirect
  // here (MERGED_SLUG_REDIRECTS).
  if (s === 'metadata-remover') {
    return <MetadataCleaner tool={tool} />;
  }
  // Social preset picker (social-image-maker / social-image-resizer): the
  // dimensions come from the chosen preset, not from the slug.
  const [socialPreset, setSocialPreset] = useState('instagram-post-image');
  // Profile Picture Maker keeps its own editing flow; expose only its
  // dimensions as a preset inside Social Image Maker.
  const makerDim: [number, number] = socialPreset === 'profile-picture-maker'
    ? [800, 800] : SOCIAL_PRESETS[socialPreset];
  const socialDim = SOCIAL_PRESETS[s] || (s === 'social-image-maker' ? makerDim : undefined);
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>(FORMAT_MAP[s] || 'image/png');
  const isCompression = s === 'image-compress' || s === 'batch-compress';
  const [quality, setQuality] = useState(isCompression ? 0.8 : 0.98);
  const [width, setWidth] = useState(socialDim ? socialDim[0] : s === 'placeholder-image' ? 800 : 0);
  const [height, setHeight] = useState(socialDim ? socialDim[1] : s === 'placeholder-image' ? 450 : 0);
  const [rotate, setRotate] = useState(0);
  const [flipH, setFlipH] = useState(s === 'image-flip');
  const [filter, setFilter] = useState(FILTER_PRESETS[s] || 'none');
  const [tolerance, setTolerance] = useState(42);
  // Remove-background: which color counts as background. "auto" samples the
  // image corners (works for any solid background, not just white).
  const [bgMode, setBgMode] = useState<'auto' | 'white' | 'green' | 'custom'>('auto');
  const [bgCustom, setBgCustom] = useState('#ffffff');
  // Remove-background method: AI person cutout (real photos, any background,
  // fastest, ~2 MB model once), AI general cutout (any object, ~30 MB once),
  // or the classic solid-color removal. AI is the default for person photos.
  const [removeMethod, setRemoveMethod] = useState<'auto' | 'fast' | 'portrait' | 'hd' | 'color'>('auto');
  const [lastCutoutMode, setLastCutoutMode] = useState<'color' | 'fast' | 'portrait' | 'hd' | null>(null);
  // IMG batch state: effects/filters, fit, crop + redact regions, split,
  // GIF maker, QR scan result, viewer, social maker, mockups, borders.
  const [effectName, setEffectName] = useState('Duotone');
  const [filterName, setFilterName] = useState('Original');
  const [duotoneShadow, setDuotoneShadow] = useState('#111111');
  const [duotoneHighlight, setDuotoneHighlight] = useState('#ffd84d');
  const [effectStrength, setEffectStrength] = useState(100);
  const [hueShiftDeg, setHueShiftDeg] = useState(90);
  const [edgeThreshold, setEdgeThreshold] = useState(0);
  const [halftoneCell, setHalftoneCell] = useState(6);
  const [vignetteStrength, setVignetteStrength] = useState(60);
  const [pixelArtSize, setPixelArtSize] = useState(16);
  const [batchCropAspect, setBatchCropAspect] = useState<'free' | '1:1' | '4:3' | '16:9' | '3:2'>('free');
  const [fitMode, setFitMode] = useState<'stretch' | 'contain' | 'cover'>('stretch');
  const [cropRect, setCropRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [redactRegions, setRedactRegions] = useState<{ x: number; y: number; w: number; h: number }[]>([]);
  const [redactMode, setRedactMode] = useState<'blur' | 'pixelate' | 'black'>(isRedaction ? 'black' : 'pixelate');
  const [redactStrength, setRedactStrength] = useState(15);
  const [splitCols, setSplitCols] = useState(3);
  const [splitRows, setSplitRows] = useState(1);
  const [gifDelay, setGifDelay] = useState(500);
  const [gifLoop, setGifLoop] = useState(0);
  const [gifColors, setGifColors] = useState(256);
  const [gifWidth, setGifWidth] = useState(480);
  const [qrResult, setQrResult] = useState('');
  const [viewerZoom, setViewerZoom] = useState(100);
  const [viewerBg, setViewerBg] = useState<'checker' | 'light' | 'dark'>('checker');
  const [socialHeadline, setSocialHeadline] = useState('');
  const [socialSub, setSocialSub] = useState('');
  const [socialBg, setSocialBg] = useState('#2563eb');
  const [socialFit, setSocialFit] = useState<'cover' | 'contain'>('cover');
  const [socialZoom, setSocialZoom] = useState(100);
  const [socialDarken, setSocialDarken] = useState(0);
  const [safeArea, setSafeArea] = useState(false);
  // Single-effect op controls (batch 32): the OP_CHAINS defaults were
  // fixed constants with no UI — each of these slugs now exposes its own
  // control in Settings and the Run path reads the state (see pixelOp).
  const [blurRadius, setBlurRadius] = useState(4);
  const [sharpenStrength, setSharpenStrength] = useState(100);
  const [posterizeLevels, setPosterizeLevels] = useState(4);
  const [thresholdLevel, setThresholdLevel] = useState(128);
  const [colorizeColor, setColorizeColor] = useState('#3b82f6');
  const [colorizeStrength, setColorizeStrength] = useState(60);
  const [colorblindType, setColorblindType] = useState<'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia'>('deuteranopia');
  // Sprite sheet grid (0 = auto-computed from the image count).
  const [spriteCols, setSpriteCols] = useState(0);
  const [spriteRows, setSpriteRows] = useState(0);
  const [mockupFrame, setMockupFrame] = useState<'macos' | 'windows' | 'browser' | 'phone' | 'laptop'>(s === 'laptop-mockup' ? 'laptop' : 'macos');
  const [borderWidth, setBorderWidth] = useState(24);
  const [watermarkPos, setWatermarkPos] = useState<'top' | 'center' | 'bottom'>('bottom');
  const [gifFrames, setGifFrames] = useState<{ delay: number }[]>([]);
  const [viewerIdx, setViewerIdx] = useState(0);
  const [viewerSources, setViewerSources] = useState<{ file: File; url: string }[]>([]);
  const shownViewer = viewerSources[viewerIdx]?.file === files[viewerIdx] ? viewerSources[viewerIdx] : undefined;
  useEffect(() => {
    if (!isViewer || !files.length) { setViewerSources([]); return; }
    const sources = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setViewerSources(sources);
    setViewerIdx(0);
    return () => sources.forEach(({ url }) => URL.revokeObjectURL(url));
  }, [isViewer, files]);

  const sampleCornerColor = async (file: File): Promise<[number, number, number]> => {
    const img = await fileToImage(file);
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0, 32, 32);
    const d = ctx.getImageData(0, 0, 32, 32).data;
    const pts = [[0, 0], [31, 0], [0, 31], [31, 31], [16, 0], [0, 16], [31, 16], [16, 31]];
    let r = 0, g = 0, b = 0;
    for (const [x, y] of pts) {
      const i = (y * 32 + x) * 4;
      r += d[i]; g += d[i + 1]; b += d[i + 2];
    }
    const n = pts.length;
    return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
  };
  const [textOverlay, setTextOverlay] = useState(s === 'meme-generator' ? 'TOP TEXT' : s === 'code-to-image' ? 'const fast = "ZeroPDF";' : 'ZeroPDF');
  const [bottomText, setBottomText] = useState('BOTTOM TEXT');
  const [bgColor, setBgColor] = useState('#111827');
  const [preview, setPreview] = useState('');
  const [regionSource, setRegionSource] = useState('');
  const regionVersion = useRef(0);
  const [asciiOut, setAsciiOut] = useState('');
  const [palette, setPalette] = useState<string[]>([]);
  const [metaText, setMetaText] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  // Detailed cutout progress (stage + MB + %) for the shared loading bar.
  // Null when no cutout is running, so other tools keep the indeterminate bar.
  const [cutoutProgress, setCutoutProgress] = useState<{ pct: number | null; detail: string } | null>(null);
  // Whether each AI model is already stored permanently on this device
  // (service-worker Cache Storage) — shown next to the method picker.
  const [modelCached, setModelCached] = useState<{ fast: boolean; portrait: boolean; hd: boolean }>({ fast: false, portrait: false, hd: false });
  useEffect(() => { getCachedBgModels().then(setModelCached); }, []);
  useEffect(() => {
    if (s !== 'remove-background') return;
    if (removeMethod === 'fast' || removeMethod === 'portrait') warmupBgMethod(removeMethod);
  }, [s, removeMethod]);
  const cutoutStage = (p: CutoutProgress, method: 'auto' | 'fast' | 'portrait' | 'hd') => {
    const label = method === 'portrait' ? 'Portrait studio' : method === 'hd' ? 'HD cutout' : method === 'fast' ? 'Fast cutout' : 'Smart cutout';
    if (p.stage === 'runtime') {
      setStatus(`Preparing ${label.toLowerCase()}…`);
      const hint = method === 'portrait'
        ? 'Portrait model ~13 MB · one-time download, saved on this device'
        : method === 'hd'
        ? 'HD model ~42 MB · one-time download, saved on this device'
        : method === 'fast'
        ? 'Fast model ~4.4 MB · one-time download, saved on this device'
        : 'Picking best cutout mode locally on your device';
      setCutoutProgress({ pct: null, detail: hint });
    } else if (p.stage === 'model') {
      setStatus(`Downloading ${label.toLowerCase()} model… ${p.pct}%`);
      setCutoutProgress({ pct: p.pct, detail: p.total > 0 ? `${formatBytes(p.loaded)} / ${formatBytes(p.total)} · saved on this device for future use` : 'Downloading model…' });
    } else {
      setStatus('Cutting out your photo…');
      setCutoutProgress({ pct: 100, detail: 'Running locally on your device — no upload' });
    }
  };
  const { busy, begin: beginJob, end: endJob } = useBusyJob();
  // Last produced file: rendered as a real Download button (a user gesture).
  // Auto-download from inside an async job is unreliable, so the button is
  // the primary path; the global DownloadBar is the fallback.
  const [dl, setDl] = useState<{ blob: Blob; name: string } | null>(null);
  // Use identity, not filename: successive uploads can have the same name.
  const photoResult = useRef<{ version: number; ready: number; download: Blob | null }>({ version: 0, ready: -1, download: null });
  const resetPhoto = () => {
    const last = photoResult.current;
    const version = last.version + 1;
    photoResult.current = { version, ready: -1, download: null };
    if (last.download) clearDownloadIfCurrent(last.download);
    return version;
  };
  useEffect(() => {
    if (!isViewer && !isAvatar) return;
    return () => { resetPhoto(); };
  }, [isViewer, isAvatar]);
  const beginPhotoSelection = (next: File[]) => {
    const version = resetPhoto();
    setFiles(next);
    setError('');
    setStatus('');
    return version;
  };
  const invalidateRegionResult = () => {
    regionVersion.current++;
    setDl(null);
    setPreview('');
    setStatus('');
    setError('');
  };
  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // When on, the caption is burned into every image download (saveBlob —
  // which also sets the dl blob the Download button re-downloads — the
  // QR/barcode PNGs, the profile picture, the manual-erase final output).
  // Zips, GIFs and ICOs pass through burnCaptionIntoBlob untouched, and
  // with the overlay off/empty the blob is returned as-is, so the normal
  // export is byte-identical unless the user actually added a caption.
  // Not wired: gif-maker (animated GIF preview — no per-frame burn path)
  // and the crop/pixelate/redact region previews (the region selector owns
  // the preview there; the caption still burns into the Run output).
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const saveBlob = async (blob: Blob, name: string) => {
    const out = await burnCaptionIntoBlob(blob, caption);
    setDl({ blob: out, name });
    downloadBlob(out, name);
  };
  // Download the current preview image (data/blob URL) with the caption
  // burned in — used by the QR and barcode PNG buttons, whose downloads
  // come from the preview rather than from saveBlob.
  const downloadPreviewPng = async (name: string) => {
    if (!preview) return;
    try {
      const blob = await (await fetch(preview)).blob();
      const out = await burnCaptionIntoBlob(blob, caption);
      downloadBlob(out, name);
      announceDownload(out, name);
    } catch {
      const a = document.createElement('a');
      a.href = preview;
      a.download = name;
      a.click();
    }
  };

  const saveRegionResult = async (blob: Blob, name: string, version: number, hasPreview = true) => {
    const out = await burnCaptionIntoBlob(blob, caption);
    if (regionVersion.current !== version) return false;
    if (hasPreview) setPreview(URL.createObjectURL(out));
    setDl({ blob: out, name });
    downloadBlob(out, name);
    return true;
  };
  // Copy the current preview to the clipboard (ZeroPDFs Copy
  // image button next to Download; falls back to an error, never a lie).
  const copyPreview = async () => {
    const version = photoResult.current.version;
    if (isViewer ? (!dl || dl.blob !== files[0] || photoResult.current.ready !== version) : !preview) return;
    try {
      const blob = isViewer ? dl!.blob : await (await fetch(preview)).blob();
      if (isViewer && version !== photoResult.current.version) return;
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob } as { [key: string]: Blob })]);
      if (!isViewer || version === photoResult.current.version) setStatus('Image copied to the clipboard.');
    } catch {
      if (!isViewer || version === photoResult.current.version) setError('Copying the image is not supported in this browser — download it instead.');
    }
  };
  // Manual eraser: Erase paints transparent, Restore paints the original
  // photo back. Opens after the AI cutout (touch-up) or before it
  // ("Erase manually first" — the edited image then feeds Run, or is
  // downloaded as-is). The original upload is the Restore source.
  const eraseOriginalRef = useRef<File | null>(null);
  // Profile-picture preview wrapper — the CaptionDragChip measures drags
  // against this box (hooks must stay top-level; the PP branch is conditional).
  const ppWrapRef = useRef<HTMLDivElement | null>(null);
  const [eraseOpen, setEraseOpen] = useState(false);
  const [eraseBase, setEraseBase] = useState<{ image: Blob; restore: Blob | null; mode: 'post-ai' | 'manual' } | null>(null);
  const applyErase = async (blob: Blob) => {
    const base = eraseBase;
    setEraseOpen(false);
    setEraseBase(null);
    if (!base) return;
    if (base.mode === 'manual') {
      // Working file, not the final output — do NOT burn the caption here;
      // it burns into the Run output via saveBlob instead.
      const f0 = files[0];
      const edited = new File([blob], f0 ? `${stripExt(f0.name)}_edited.png` : 'edited.png', { type: 'image/png' });
      setFiles([edited]);
      setPreview(URL.createObjectURL(blob));
      setDl({ blob, name: edited.name });
      setStatus('Edited image loaded — press Run to remove the background with AI, or Download to save it as-is.');
    } else {
      // Final output — burn the caption so preview and download match.
      const out = await burnCaptionIntoBlob(blob, caption);
      setPreview(URL.createObjectURL(out));
      setDl((d) => (d ? { blob: out, name: d.name } : { blob: out, name: `${stripExt(files[0]?.name || 'image')}_remove-background.png` }));
      setStatus('Touch-up applied — download the edited version below.');
    }
  };
  const saveBytes = (bytes: Uint8Array, name: string, mime?: string) => {
    setDl({ blob: new Blob([bytes], { type: mime || 'application/pdf' }), name });
    downloadBytes(bytes, name, mime);
  };

  const [comparePct, setComparePct] = useState(50);
  const [compareUrls, setCompareUrls] = useState<[string, string]>(['', '']);

  // QR / Barcode states
  const [qrInput, setQrInput] = useState(s === 'wifi-qr' ? 'WIFI:T:WPA;S:MyNetwork;P:SecretPass;;' : s === 'vcard-qr' ? 'BEGIN:VCARD\nVERSION:3.0\nN:Doe;Jane\nEMAIL:jane@example.com\nEND:VCARD' : 'https://zeropdf.pages.dev');
  const [barcodeVal, setBarcodeVal] = useState(s === 'ean-barcode' ? '4006381333931' : s === 'upc-barcode' ? '036000291452' : 'ZEROPDF-2026');
  const [barcodeFormat, setBarcodeFormat] = useState<BarcodeFormat>(s === 'ean-barcode' ? 'ean13' : s === 'upc-barcode' ? 'upca' : 'code128');
  const [barcodeWidth, setBarcodeWidth] = useState(2);
  const [barcodeHeight, setBarcodeHeight] = useState(120);
  const [barcodeQuiet, setBarcodeQuiet] = useState(10);
  const [barcodeColor, setBarcodeColor] = useState('#000000');
  const [barcodeBg, setBarcodeBg] = useState('#ffffff');
  const [showBarcodeText, setShowBarcodeText] = useState(true);
  const [code39Checksum, setCode39Checksum] = useState(false);
  const [barcodeText, setBarcodeText] = useState('');
  const [barcodeSvg, setBarcodeSvg] = useState('');
  // Profile picture maker states (real circle avatar — not the social maker)
  const [ppImg, setPpImg] = useState<HTMLImageElement | null>(null);
  const [ppZoom, setPpZoom] = useState(100);
  const [ppX, setPpX] = useState(0);
  const [ppY, setPpY] = useState(0);
  const [ppRing, setPpRing] = useState<'none' | 'clean' | 'story' | 'brand'>('clean');
  const [ppRingWidth, setPpRingWidth] = useState(4);
  const [ppRingColor, setPpRingColor] = useState('#3a95f5');
  const [ppRingGap, setPpRingGap] = useState(4);
  const [ppSize, setPpSize] = useState(800);
  const [ppFormat, setPpFormat] = useState<'png' | 'webp'>('png');
  // vCard field form (vcard-qr): builds a CRLF vCard into qrInput.
  const [vFirst, setVFirst] = useState('Jane');
  const [vLast, setVLast] = useState('Doe');
  const [vPhone, setVPhone] = useState('');
  const [vEmail, setVEmail] = useState('jane@example.com');
  const [vOrg, setVOrg] = useState('');

  useEffect(() => {
    if (s !== 'image-compare' || files.length < 2) { setCompareUrls(['', '']); return; }
    const u0 = URL.createObjectURL(files[0]);
    const u1 = URL.createObjectURL(files[1]);
    setCompareUrls([u0, u1]);
    return () => { URL.revokeObjectURL(u0); URL.revokeObjectURL(u1); };
  }, [s, files]);
  // Region edits are always measured on the original, never on the prior
  // output. A file or region change invalidates stale redacted downloads.
  useEffect(() => {
    if (!isRegionTool && s !== 'image-split') return;
    if (!files[0]) { setRegionSource(''); return; }
    const url = URL.createObjectURL(files[0]);
    if (s === 'image-split') setPreview(url);
    else setRegionSource(url);
    return () => URL.revokeObjectURL(url);
  }, [isRegionTool, s, files]);
  useEffect(() => () => {
    if (isRegionTool && preview.startsWith('blob:')) URL.revokeObjectURL(preview);
  }, [isRegionTool, preview]);

  // Special tools with their own UIs (ZeroImageSpecial.tsx).
  if (s === 'video-to-gif') return <VideoToGif tool={tool} />;
  if (s === 'gemini-watermark-remover') return <GeminiWatermarkRemover tool={tool} />;
  if (s === 'screenshot-editor') return <ScreenshotEditor tool={tool} />;
  if (s === 'background-generator') return <BackgroundGenerator />;
  if (s === 'webcam-photo') return <WebcamPhoto />;
  if (s === 'text-favicon') return <TextFavicon />;

  // QR generator — rebuilt top-level on qr-code-styling (TOP TO-DO #2).
  if (s === 'qr-generator') {
    return <QrGenerator />;
  }

  // WiFi QR / vCard QR — two-column shell (input left, result right).
  if (s === 'wifi-qr' || s === 'vcard-qr') {
    return (
      <div className="grid items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Input</div>
          {s === 'vcard-qr' && (
            <div className="space-y-2 rounded-xl border p-3">
              <div className="grid grid-cols-2 gap-2">
                <input value={vFirst} onChange={(e) => setVFirst(e.target.value)} placeholder="First name" className="input-field" />
                <input value={vLast} onChange={(e) => setVLast(e.target.value)} placeholder="Last name" className="input-field" />
              </div>
              <input value={vPhone} onChange={(e) => setVPhone(e.target.value)} placeholder="Phone" className="input-field" />
              <input value={vEmail} onChange={(e) => setVEmail(e.target.value)} placeholder="Email" className="input-field" />
              <input value={vOrg} onChange={(e) => setVOrg(e.target.value)} placeholder="Organisation" className="input-field" />
              <button type="button" className="btn-secondary w-full" onClick={() => {
                const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vLast};${vFirst}`, `FN:${vFirst} ${vLast}`.trim()];
                if (vOrg) lines.push(`ORG:${vOrg}`);
                if (vPhone) lines.push(`TEL:${vPhone}`);
                if (vEmail) lines.push(`EMAIL:${vEmail}`);
                lines.push('END:VCARD');
                setQrInput(lines.join('\r\n'));
              }}>Build vCard from fields</button>
            </div>
          )}
          <textarea rows={4} value={qrInput} onChange={(e) => setQrInput(e.target.value)} className="input-field font-mono" />
          <button type="button" className="btn-primary w-full" onClick={async () => setPreview(await QRCode.toDataURL(qrInput || 'ZeroPDF', { width: 512, margin: 2 }))}>Generate QR Code</button>
          {preview && <button type="button" className="btn-secondary w-full" onClick={() => downloadPreviewPng(`${s}.png`)}>Download PNG</button>}
          {preview && <CaptionControls caption={caption} onChange={setCaption} />}
        </div>
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Result</div>
          {preview ? (
            <CaptionOverlay src={preview} alt="QR Code" caption={caption} onChange={setCaption} className="relative inline-block rounded-xl border bg-white p-2 overflow-hidden" />
          ) : (
            <div className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 px-4 py-8 text-center text-neutral-500 dark:text-neutral-400">Enter the content and press Generate — the QR code appears here.</div>
          )}
        </div>
      </div>
    );
  }

  // Barcode generator — real symbologies (EAN-13 / UPC-A / EAN-8 / Code 128 /
  // Code 39 / ITF-14) with computed check digits, quiet zone, PNG + SVG
  // export and copy. The old branch drew fake bars from character codes
  // that no scanner could read.
  if (s.includes('barcode')) {
    const fmt = BARCODE_FORMATS.find((f) => f.id === barcodeFormat) || BARCODE_FORMATS[3];
    const err = validateBarcode(barcodeFormat, barcodeVal);
    const drawBarcode = () => {
      if (err) { setError(err); return; }
      setError('');
      const res = encodeBarcode(barcodeFormat, barcodeVal, { code39Checksum, quietZone: barcodeQuiet });
      setBarcodeText(res.text);
      const bw = barcodeWidth;
      const textH = showBarcodeText ? 24 : 0;
      const c = document.createElement('canvas');
      c.width = res.modules.length * bw;
      c.height = barcodeHeight + textH;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = barcodeBg; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = barcodeColor;
      res.modules.forEach((m, i) => { if (m) ctx.fillRect(i * bw, 0, bw, barcodeHeight); });
      if (showBarcodeText) {
        ctx.fillStyle = barcodeColor;
        ctx.font = '16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(res.text, c.width / 2, barcodeHeight + 18);
      }
      setPreview(c.toDataURL('image/png'));
      setBarcodeSvg(barcodeToSvg(res.modules, { barWidth: bw, height: barcodeHeight, barColor: barcodeColor, bgColor: barcodeBg, text: res.text, showText: showBarcodeText }));
      setStatus(`Generated ${fmt.label} — ${res.modules.length} modules, check digit included where the format needs one.`);
    };
    const copyBarcode = async () => {
      if (!preview) return;
      try {
        const blob = await (await fetch(preview)).blob();
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setStatus('Barcode image copied to clipboard.');
      } catch { setError('Copy failed — download the PNG instead.'); }
    };
    return (
      <div className="grid items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Input</div>
          <label>Format
            <select value={barcodeFormat} onChange={(e) => setBarcodeFormat(e.target.value as BarcodeFormat)} className="input-field mt-1">
              {BARCODE_FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </label>
          <input value={barcodeVal} onChange={(e) => setBarcodeVal(e.target.value)} placeholder={fmt.placeholder} className="input-field font-mono" />
          <div className="text-neutral-500">{fmt.hint}</div>
          {err && <div className="text-red-600 dark:text-red-400">{err}</div>}
          <label>Bar width ({barcodeWidth}px)
            <input type="range" min={1} max={4} step={1} value={barcodeWidth} onChange={(e) => setBarcodeWidth(Number(e.target.value))} className="w-full" />
          </label>
          <label>Height ({barcodeHeight}px)
            <input type="range" min={60} max={200} step={10} value={barcodeHeight} onChange={(e) => setBarcodeHeight(Number(e.target.value))} className="w-full" />
          </label>
          <label>Quiet zone ({barcodeQuiet} modules)
            <input type="range" min={0} max={20} step={1} value={barcodeQuiet} onChange={(e) => setBarcodeQuiet(Number(e.target.value))} className="w-full" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label>Bar colour <input type="color" value={barcodeColor} onChange={(e) => setBarcodeColor(e.target.value)} className="input-field mt-1 h-9 w-full p-1" /></label>
            <label>Background <input type="color" value={barcodeBg} onChange={(e) => setBarcodeBg(e.target.value)} className="input-field mt-1 h-9 w-full p-1" /></label>
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={showBarcodeText} onChange={(e) => setShowBarcodeText(e.target.checked)} /> Show numbers under the bars</label>
          {barcodeFormat === 'code39' && (
            <label className="flex items-center gap-2"><input type="checkbox" checked={code39Checksum} onChange={(e) => setCode39Checksum(e.target.checked)} /> Include check digit (mod 43)</label>
          )}
          <button type="button" className="btn-primary w-full" onClick={drawBarcode}>Generate Barcode</button>
          {preview && (
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-secondary flex-1" onClick={() => downloadPreviewPng(`${s}.png`)}>Download PNG</button>
              <button type="button" className="btn-secondary flex-1" onClick={() => { const blob = new Blob([barcodeSvg], { type: 'image/svg+xml' }); const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = `${s}.svg`; a.click(); announceDownload(blob, `${s}.svg`); setTimeout(() => URL.revokeObjectURL(u), 2000); }}>Download SVG</button>
              <button type="button" className="btn-secondary flex-1" onClick={copyBarcode}>Copy image</button>
            </div>
          )}
          {preview && <CaptionControls caption={caption} onChange={setCaption} />}
        </div>
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Result</div>
          {preview ? (
            <>
              <CaptionOverlay src={preview} alt="Barcode" caption={caption} onChange={setCaption} className="relative inline-block max-w-full rounded-xl border bg-white p-2 overflow-hidden" />
              {barcodeText && <div className="font-mono text-center">Encoded: {barcodeText} ({fmt.label})</div>}
            </>
          ) : (
            <div className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 px-4 py-8 text-center text-neutral-500 dark:text-neutral-400">Enter the value and press Generate — the barcode appears here.</div>
          )}
          {status && <div className="text-emerald-600 dark:text-emerald-400">{status}</div>}
          {error && <div className="text-red-600 dark:text-red-400">{error}</div>}
        </div>
      </div>
    );
  }

  // Profile picture maker — real circle avatar with ring presets, zoom and
  // face positioning, transparent outside the circle. (Was: the square
  // social-image maker — headline/subtitle, no circle at all.)
  if (isAvatar) {
    const drawPp = (canvas: HTMLCanvasElement, size: number) => {
      const img = ppImg;
      const ctx = canvas.getContext('2d')!;
      canvas.width = size; canvas.height = size;
      ctx.clearRect(0, 0, size, size);
      if (!img) return;
      const ringW = ppRing === 'none' ? 0 : Math.round((size * ppRingWidth) / 100);
      const gap = Math.round((size * ppRingGap) / 100);
      const innerR = size / 2 - ringW - gap;
      const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight) * (ppZoom / 100);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (size - dw) / 2 + (ppX / 100) * size;
      const dy = (size - dh) / 2 + (ppY / 100) * size;
      ctx.save();
      ctx.beginPath(); ctx.arc(size / 2, size / 2, Math.max(1, innerR), 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
      if (ringW > 0) {
        const r = size / 2 - ringW / 2;
        ctx.lineWidth = ringW;
        if (ppRing === 'story') {
          const g = (ctx as any).createConicGradient ? (ctx as any).createConicGradient(0, size / 2, size / 2) : null;
          if (g) {
            g.addColorStop(0, '#feda75'); g.addColorStop(0.25, '#d62976'); g.addColorStop(0.5, '#962fbf'); g.addColorStop(0.75, '#4f5bd5'); g.addColorStop(1, '#feda75');
            ctx.strokeStyle = g;
          } else ctx.strokeStyle = '#d62976';
        } else {
          ctx.strokeStyle = ppRingColor;
        }
        ctx.beginPath(); ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2); ctx.stroke();
      }
    };
    const onPpFiles = async (fl: File[]) => {
      const version = beginPhotoSelection(fl);
      setPpImg(null);
      if (!fl[0]) return;
      try {
        const img = await fileToImage(fl[0]);
        if (version !== photoResult.current.version) return;
        photoResult.current.ready = version;
        setPpImg(img);
      } catch {
        if (version === photoResult.current.version) setError('Could not read that image.');
      }
    };
    const downloadPp = async () => {
      const version = photoResult.current.version;
      if (!ppImg || photoResult.current.ready !== version) return;
      const c = document.createElement('canvas');
      drawPp(c, ppSize);
      await preloadCaptionDrawing(caption);
      if (version !== photoResult.current.version) return;
      drawCaptionOnCanvas(c.getContext('2d')!, caption, ppSize, ppSize);
      c.toBlob((blob) => {
        if (!blob || version !== photoResult.current.version) return;
        const ext = ppFormat === 'png' ? 'png' : 'webp';
        photoResult.current.download = blob;
        downloadBlob(blob, `profile-picture-${ppSize}x${ppSize}.${ext}`);
        setStatus(`Downloaded ${ppSize}×${ppSize} ${ext.toUpperCase()} profile picture (transparent outside the circle).`);
      }, ppFormat === 'png' ? 'image/png' : 'image/webp', 0.98);
    };
    const ringPreset = (p: 'none' | 'clean' | 'story' | 'brand') => {
      setPpRing(p);
      if (p === 'none') setPpRingWidth(0);
      if (p === 'clean') { setPpRingWidth(4); setPpRingColor('#ffffff'); }
      if (p === 'story') setPpRingWidth(8);
      if (p === 'brand') setPpRingWidth(6);
    };
    return (
      <div className="grid items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Photo</div>
          <DropZone accept="image/*" files={files} onFiles={onPpFiles} label="Drop a photo here or click to browse" />
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Ring preset</div>
          <div className="flex flex-wrap gap-2">
            {(['none', 'clean', 'story', 'brand'] as const).map((p) => (
              <button key={p} type="button" className={ppRing === p ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => ringPreset(p)}>
                {p === 'none' ? 'No ring' : p === 'clean' ? 'Clean circle' : p === 'story' ? 'Story ring' : 'Brand ring'}
              </button>
            ))}
          </div>
          <label>Zoom ({ppZoom}%)
            <input type="range" min={100} max={300} step={5} value={ppZoom} onChange={(e) => setPpZoom(Number(e.target.value))} className="w-full" />
          </label>
          <label>Horizontal ({ppX}%)
            <input type="range" min={-50} max={50} step={1} value={ppX} onChange={(e) => setPpX(Number(e.target.value))} className="w-full" />
          </label>
          <label>Vertical ({ppY}%)
            <input type="range" min={-50} max={50} step={1} value={ppY} onChange={(e) => setPpY(Number(e.target.value))} className="w-full" />
          </label>
          {ppRing !== 'none' && (
            <>
              <label>Ring width ({ppRingWidth}% of size)
                <input type="range" min={0} max={10} step={1} value={ppRingWidth} onChange={(e) => setPpRingWidth(Number(e.target.value))} className="w-full" />
              </label>
              <label>Gap ({ppRingGap}% of size)
                <input type="range" min={0} max={10} step={1} value={ppRingGap} onChange={(e) => setPpRingGap(Number(e.target.value))} className="w-full" />
              </label>
              {ppRing !== 'story' && (
                <label>Ring colour <input type="color" value={ppRingColor} onChange={(e) => setPpRingColor(e.target.value)} className="input-field mt-1 h-9 w-full p-1" /></label>
              )}
            </>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label>Export size
              <select value={ppSize} onChange={(e) => setPpSize(Number(e.target.value))} className="input-field mt-1">
                <option value={400}>400 × 400</option>
                <option value={800}>800 × 800</option>
                <option value={1080}>1080 × 1080</option>
              </select>
            </label>
            <label>Format
              <select value={ppFormat} onChange={(e) => setPpFormat(e.target.value as 'png' | 'webp')} className="input-field mt-1">
                <option value="png">PNG (transparent)</option>
                <option value="webp">WebP (transparent)</option>
              </select>
            </label>
          </div>
          <button type="button" disabled={!ppImg} className="btn-primary w-full" onClick={downloadPp}>Download Profile Picture</button>
          {ppImg && <CaptionControls caption={caption} onChange={setCaption} />}
          {error && <div className="text-red-600 dark:text-red-400">{error}</div>}
          {status && <div className="text-emerald-600 dark:text-emerald-400">{status}</div>}
        </div>
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Preview</div>
          {ppImg ? (
            <div ref={ppWrapRef} className="relative mx-auto w-fit max-w-full">
              <canvas ref={(el) => { if (el) { drawPp(el, 480); drawCaptionOnCanvas(el.getContext('2d')!, caption, 480, 480); } }} className="mx-auto max-h-[480px] w-auto rounded-xl checkerboard" />
              <CaptionDragChip caption={caption} onChange={setCaption} containerRef={ppWrapRef} />
            </div>
          ) : (
            <div role={files.length && !error ? 'status' : undefined} className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 px-4 py-8 text-center text-neutral-500 dark:text-neutral-400">
              {files.length && !error ? 'Reading the new photo…' : 'Upload a photo — the circle avatar preview appears here.'}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Placeholder image / Code-to-Image (no upload required)
  if (s === 'placeholder-image' || s === 'code-to-image') {
    const generate = async () => {
      const c = document.createElement('canvas');
      c.width = Math.max(200, width || 800);
      c.height = Math.max(120, height || 450);
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, c.width, c.height);
      if (s === 'code-to-image') {
        ctx.fillStyle = '#1e1e1e';
        ctx.fillRect(36, 36, c.width - 72, c.height - 72);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '18px monospace';
        textOverlay.split('\n').forEach((ln, idx) => ctx.fillText(ln, 58, 86 + idx * 26));
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 36px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(`${c.width} × ${c.height}`, c.width / 2, c.height / 2 + 12);
      }
      // Caption drawn here (preview + download from the same canvas) — NOT
      // via saveBlob, which would burn it a second time.
      await preloadCaptionDrawing(caption);
      drawCaptionOnCanvas(ctx, caption, c.width, c.height);
      setPreview(c.toDataURL('image/png'));
      c.toBlob((b) => {
        if (!b) return;
        setDl({ blob: b, name: `${s}.png` });
        downloadBlob(b, `${s}.png`);
      }, 'image/png');
    };
    return (
      <div className="grid items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Settings</div>
          <label className="block space-y-1"><span className="font-medium">Width</span><input type="number" value={width || 800} onChange={(e) => setWidth(Number(e.target.value))} placeholder="Width" className="input-field" /></label>
          <label className="block space-y-1"><span className="font-medium">Height</span><input type="number" value={height || 450} onChange={(e) => setHeight(Number(e.target.value))} placeholder="Height" className="input-field" /></label>
          <label className="block space-y-1"><span className="font-medium">Background</span><input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-full rounded border" /></label>
          {s === 'code-to-image' && <textarea rows={5} value={textOverlay} onChange={(e) => setTextOverlay(e.target.value)} className="input-field font-mono" />}
          <button type="button" className="btn-primary w-full" onClick={generate}>Generate &amp; Download PNG</button>
          {preview && <CaptionControls caption={caption} onChange={setCaption} />}
        </div>
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Result</div>
          {preview ? (
            <CaptionOverlay src={preview} alt="Generated" caption={caption} onChange={setCaption} className="relative inline-block max-w-full rounded-xl border overflow-hidden" />
          ) : (
            <div className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 px-4 py-8 text-center text-neutral-500 dark:text-neutral-400">Set the size and press Generate — the image appears here.</div>
          )}
        </div>
      </div>
    );
  }

  const isMulti = s.startsWith('batch-') || s.includes('stitch') || s === 'image-combine' || s === 'contact-sheet' || s === 'sprite-sheet-generator' || s === 'image-compare' || s === 'gif-maker';

  const run = async () => {
    if (!files.length) return;
    const editVersion = regionVersion.current;
    const viewerVersion = photoResult.current.version;
    await beginJob();
    try {
      if (isViewer && viewerVersion !== photoResult.current.version) return;
      setError('');
      setStatus('');
      setCutoutProgress(null);
      const f0 = files[0];
      const base = stripExt(f0.name);

      if (s === 'gif-frames') {
        const bytes = new Uint8Array(await f0.arrayBuffer());
        const dec = decodeGif(bytes);
        if (!dec.frames.length) throw new Error('No frames found in this GIF.');
        const zip = new JSZip();
        const c = document.createElement('canvas'); c.width = dec.width; c.height = dec.height;
        const ctx = c.getContext('2d')!;
        const delays: { delay: number }[] = [];
        for (let i = 0; i < dec.frames.length; i++) {
          const fr = dec.frames[i];
          ctx.putImageData(new ImageData(fr.data, fr.width, fr.height), 0, 0);
          const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
          zip.file(`frame-${String(i + 1).padStart(2, '0')}.png`, blob);
          delays.push({ delay: fr.delayMs });
        }
        setGifFrames(delays);
        setPreview(c.toDataURL('image/png'));
        const blob = await zip.generateAsync({ type: 'blob' });
        saveBlob(blob, `${base}_frames.zip`);
        const totalMs = dec.frames.reduce((a, f) => a + f.delayMs, 0);
        setStatus(`Extracted ${dec.frames.length} frames (${dec.width}×${dec.height}, ${(totalMs / 1000).toFixed(2)}s total) — ZIP downloaded.`);
      } else if (s === 'gif-maker') {
        const imgs = await Promise.all(files.map(fileToImage));
        const w = Math.max(64, Math.min(800, gifWidth));
        const h = Math.max(1, Math.round((imgs[0].naturalHeight / Math.max(1, imgs[0].naturalWidth)) * w));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d')!;
        const frames: { data: Uint8ClampedArray; width: number; height: number; delayMs: number }[] = [];
        for (const im of imgs) {
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(im, 0, 0, w, h);
          frames.push({ data: ctx.getImageData(0, 0, w, h).data, width: w, height: h, delayMs: gifDelay });
        }
        const bytes = encodeGif(frames, { loop: gifLoop, colors: gifColors as 64 | 128 | 256 });
        setPreview(URL.createObjectURL(new Blob([bytes], { type: 'image/gif' })));
        saveBytes(bytes, `${base}_animated.gif`, 'image/gif');
        setStatus(`Animated GIF made: ${frames.length} frames, ${w}×${h}, ${gifDelay} ms each (${formatBytes(bytes.length)}).`);
      } else if (s === 'qr-scanner') {
        const img = await fileToImage(f0);
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        const found = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
        setPreview(URL.createObjectURL(f0));
        if (found) {
          setQrResult(found.data);
          setStatus('QR code decoded.');
        } else {
          setQrResult('');
          setStatus(`No QR code found in ${f0.name}. Try a sharper or larger image.`);
        }
      } else if (s === 'image-split') {
        const img = await fileToImage(f0);
        const cols = Math.max(1, Math.min(8, Math.trunc(splitCols)));
        const rows = Math.max(1, Math.min(8, Math.trunc(splitRows)));
        const { naturalWidth: w, naturalHeight: h } = img;
        if (cols > w || rows > h) throw new Error(`This image is ${w}×${h} pixels. Choose fewer columns or rows so each tile contains at least one pixel.`);
        const zip = new JSZip();
        const c = document.createElement('canvas');
        const ctx = c.getContext('2d')!;
        // Round the shared edges, not each tile's size: the final edge
        // always lands on the image boundary, even for an uneven grid.
        for (let r = 0; r < rows; r++) {
          const y = Math.floor(r * h / rows);
          c.height = Math.floor((r + 1) * h / rows) - y;
          for (let col = 0; col < cols; col++) {
            const x = Math.floor(col * w / cols);
            c.width = Math.floor((col + 1) * w / cols) - x;
            ctx.drawImage(img, x, y, c.width, c.height, 0, 0, c.width, c.height);
            const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => b ? res(b) : rej(new Error('Could not encode a tile. Try a smaller image.')), 'image/png'));
            zip.file(`${base}_tile_${r + 1}x${col + 1}.png`, blob);
          }
        }
        setPreview(URL.createObjectURL(f0));
        const blob = await zip.generateAsync({ type: 'blob' });
        saveBlob(blob, `${base}_tiles_${cols}x${rows}.zip`);
        setStatus(`Split into ${cols * rows} tiles covering all ${w}×${h} pixels. Tile sizes may vary by one pixel.`);
      } else if (s === 'pixel-art-maker') {
        const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
        const res = await processImageCanvas(f0, { format, pixelOp: [{ kind: 'pixelate', block: pixelArtSize }] });
        setPreview(res.dataUrl);
        saveBlob(res.blob, `${base}_pixel_art.${ext}`);
        setStatus(`Pixel art made — ${pixelArtSize}px blocks, ${res.width}×${res.height}.`);
      } else if (s === 'batch-crop') {
        if (!cropRect) throw new Error('Drag a rectangle on the preview to choose the crop area, then press Run.');
        const aspect = batchCropAspect === 'free' ? null : batchCropAspect.split(':').map(Number);
        const zip = new JSZip();
        const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
        for (const f of files) {
          const img = await fileToImage(f);
          let rx = (cropRect.x / 100) * img.naturalWidth, ry = (cropRect.y / 100) * img.naturalHeight;
          let rw = Math.max(1, (cropRect.w / 100) * img.naturalWidth), rh = Math.max(1, (cropRect.h / 100) * img.naturalHeight);
          if (aspect) {
            const target = aspect[0] / aspect[1];
            if (rw / rh > target) { const nw = rh * target; rx += (rw - nw) / 2; rw = nw; }
            else { const nh = rw / target; ry += (rh - nh) / 2; rh = nh; }
          }
          const res = await processImageCanvas(f, { format, crop: { x: Math.round(rx), y: Math.round(ry), w: Math.round(rw), h: Math.round(rh) } });
          zip.file(uniqueZipName(zip, `${f.name.replace(/\.[^.]+$/, '')}_cropped.${ext}`), res.blob);
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        if (!await saveRegionResult(blob, `batch_cropped_${files.length}.zip`, editVersion, false)) return;
        setStatus(`Cropped ${files.length} image${files.length > 1 ? 's' : ''}${aspect ? ` to ${batchCropAspect}` : ''} — ZIP downloaded.`);
      } else if (s === 'image-crop') {
        if (!cropRect) throw new Error('Drag a rectangle on the preview to choose the crop area, then press Run.');
        const img = await fileToImage(f0);
        const crop = regionPixels(cropRect, img.naturalWidth, img.naturalHeight);
        const cropExt = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
        const res = await processImageCanvas(f0, { format, crop });
        URL.revokeObjectURL(res.dataUrl);
        if (!await saveRegionResult(res.blob, `${base}_cropped.${cropExt}`, editVersion)) return;
        setStatus(`Cropped to ${res.width}×${res.height}.`);
      } else if (s === 'image-pixelate' || s === 'image-redact') {
        if (!redactRegions.length) throw new Error('Drag rectangles on the preview to mark the areas to hide, then press Run.');
        const img = await fileToImage(f0);
        validateImageCanvasSize(img.naturalWidth, img.naturalHeight);
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        const ctx = c.getContext('2d');
        if (!ctx) throw new Error('Could not open the image canvas. Try a smaller source.');
        const outFormat = isRedaction ? 'image/png' : format;
        if (outFormat === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
        }
        ctx.drawImage(img, 0, 0);
        const bs = Math.max(4, Math.min(64, redactStrength));
        for (const rg of redactRegions) {
          const { x, y, w, h } = regionPixels(rg, c.width, c.height);
          if (redactMode === 'black') {
            ctx.fillStyle = '#000000'; ctx.fillRect(x, y, w, h);
          } else if (redactMode === 'pixelate') {
            const sw = Math.max(1, Math.floor(w / bs)), sh = Math.max(1, Math.floor(h / bs));
            const tiny = document.createElement('canvas'); tiny.width = sw; tiny.height = sh;
            tiny.getContext('2d')!.drawImage(c, x, y, w, h, 0, 0, sw, sh);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(tiny, 0, 0, sw, sh, x, y, w, h);
            ctx.imageSmoothingEnabled = true;
          } else {
            // Blur: draw the region small then back up (cheap box blur).
            const sw = Math.max(1, Math.floor(w / bs)), sh = Math.max(1, Math.floor(h / bs));
            const tiny = document.createElement('canvas'); tiny.width = sw; tiny.height = sh;
            tiny.getContext('2d')!.drawImage(c, x, y, w, h, 0, 0, sw, sh);
            ctx.drawImage(tiny, 0, 0, sw, sh, x, y, w, h);
          }
        }
        const ext = outFormat === 'image/png' ? 'png' : outFormat === 'image/webp' ? 'webp' : 'jpg';
        const redacted = await new Promise<Blob>((resolve, reject) => c.toBlob((blob) => {
          if (!blob || blob.type !== outFormat) return reject(new Error('Could not encode the edited image. Try a smaller size or PNG.'));
          resolve(blob);
        }, outFormat, quality));
        if (!await saveRegionResult(redacted, `${base}_${s}.${ext}`, editVersion)) return;
        setStatus(`${redactRegions.length} area${redactRegions.length > 1 ? 's' : ''} ${redactMode === 'black' ? 'covered with opaque black pixels' : 'visually obscured'}.`);
      } else if (s === 'remove-metadata' || s === 'exif-remover') {
        const tags = parseExif(new Uint8Array(await f0.arrayBuffer()));
        // Honour the selected output format (was: hardcoded JPEG, so the
        // file came back .jpg even with WebP selected).
        const stripExt = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
        const res = await processImageCanvas(f0, { format, quality });
        setPreview(res.dataUrl);
        saveBlob(res.blob, `${base}_stripped.${stripExt}`);
        if (tags.length) {
          setMetaText(`Removed ${tags.length} metadata field${tags.length > 1 ? 's' : ''}:\n` + tags.map((t) => `• ${t.label}: ${t.value}`).join('\n'));
          setStatus(`Stripped ${tags.length} metadata fields by re-encoding (EXIF does not survive the re-encode).`);
        } else {
          setMetaText('No EXIF/metadata fields found in this file — nothing to strip.');
          setStatus('No metadata found — re-encoded copy saved anyway.');
        }
      } else if (s === 'image-to-ico') {
        const sizes = [16, 32, 48, 256];
        const pngs: { size: number; png: Uint8Array }[] = [];
        for (const sz of sizes) {
          const r = await processImageCanvas(f0, { format: 'image/png', width: sz, height: sz, fit: 'contain', bg: 'transparent' });
          pngs.push({ size: sz, png: new Uint8Array(await r.blob.arrayBuffer()) });
        }
        const ico = encodeIco(pngs);
        saveBytes(ico, `${base}.ico`, 'image/x-icon');
        setPreview(URL.createObjectURL(f0));
        setStatus(`Real .ico built with 16/32/48/256 px PNG entries (${formatBytes(ico.length)}).`);
      } else if (s === 'color-extractor' || s === 'image-palette') {
        setPalette([]);
        const colors = await extractPalette(f0, 8);
        setPalette(colors);
        setStatus(colors.length ? 'Extracted dominant color palette.' : 'No visible colors to extract. Try an image with opaque pixels.');
      } else if (s === 'image-to-base64') {
        const reader = new FileReader();
        reader.onload = () => { setMetaText(String(reader.result || '')); setStatus('Encoded Base64 Data URI.'); };
        reader.readAsDataURL(f0);
      } else if (s === 'image-dimensions' || s === 'image-metadata' || s === 'exif-viewer' || s === 'image-viewer') {
        const img = await fileToImage(f0);
        if (!isViewer) {
          setPreview(URL.createObjectURL(f0));
          setDl({ blob: f0, name: f0.name });
        }
        const tags = parseExif(new Uint8Array(await f0.arrayBuffer()));
        if (isViewer) {
          if (viewerVersion !== photoResult.current.version) return;
          // Publish the original only after the current inspection completed.
          photoResult.current.ready = viewerVersion;
          setDl({ blob: f0, name: f0.name });
        }
        const modified = f0.lastModified ? new Date(f0.lastModified).toLocaleString() : 'unknown';
        const exifLines = tags.length
          ? '\nEXIF (' + tags.length + ' fields):\n' + tags.map((t) => `• ${t.label}: ${t.value}`).join('\n')
          : '\nEXIF: none found in this file.';
        setMetaText(`Filename: ${f0.name}\nMIME: ${f0.type || 'unknown'}\nSize: ${formatBytes(f0.size)}\nDimensions: ${img.naturalWidth} × ${img.naturalHeight} px\nAspect Ratio: ${(img.naturalWidth / Math.max(1, img.naturalHeight)).toFixed(3)}\nLast Modified: ${modified}${exifLines}`);
        setStatus(tags.length ? `Found ${tags.length} EXIF fields.` : 'Inspected image locally — no EXIF found.');
      } else if (s === 'image-to-ascii') {
        const img = await fileToImage(f0);
        const w = 80;
        const h = Math.max(20, Math.round((img.naturalHeight / img.naturalWidth) * w * 0.5));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0, w, h);
        const d = ctx.getImageData(0, 0, w, h).data;
        const ramp = '@%#*+=-:. ';
        let out = '';
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const lum = (0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]) / 255;
            out += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
          }
          out += '\n';
        }
        setAsciiOut(out);
        setStatus('Converted image to ASCII art.');
      } else if (s === 'favicon-generator' || s === 'app-icon-generator') {
        const zip = new JSZip();
        for (const sz of [16, 32, 48, 64, 180, 192, 512]) {
          const r = await processImageCanvas(f0, { format: 'image/png', width: sz, height: sz, fit: 'cover' });
          zip.file(`icon-${sz}x${sz}.png`, r.blob);
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        saveBlob(blob, `${base}_icons.zip`);
        setStatus(`Generated 7 icon sizes in ZIP (${formatBytes(blob.size)}).`);
      } else if (s.includes('stitch') || s === 'image-combine' || s === 'contact-sheet' || s === 'sprite-sheet-generator') {
        const imgs = await Promise.all(files.map(fileToImage));
        const vertical = s.includes('vertical');
        if (s === 'sprite-sheet-generator') {
          // Grid comes from the Columns/Rows controls (0 = auto: square-ish
          // grid from the image count). Was: always auto-computed, no UI.
          if (!Number.isInteger(spriteCols) || !Number.isInteger(spriteRows)) throw new Error('Use whole numbers for columns and rows.');
          const cols = spriteCols || (spriteRows ? Math.ceil(imgs.length / spriteRows) : Math.ceil(Math.sqrt(imgs.length)));
          const rows = spriteRows || Math.ceil(imgs.length / cols);
          if (rows * cols < imgs.length) throw new Error(`This grid only fits ${rows * cols} of ${imgs.length} images. Increase the grid or enter 0 for automatic sizing.`);
          const cellW = Math.max(...imgs.map((i) => i.naturalWidth));
          const cellH = Math.max(...imgs.map((i) => i.naturalHeight));
          const c = document.createElement('canvas'); c.width = cols * cellW; c.height = rows * cellH;
          const ctx = c.getContext('2d')!;
          const frames: Record<string, { x: number; y: number; w: number; h: number }> = Object.create(null);
          imgs.forEach((im, i) => {
            const x = (i % cols) * cellW, y = Math.floor(i / cols) * cellH;
            ctx.drawImage(im, x, y);
            const stem = stripExt(files[i].name) || 'sprite';
            let key = stem;
            for (let n = 2; key in frames; n++) key = `${stem}_${n}`;
            frames[key] = { x, y, w: im.naturalWidth, h: im.naturalHeight };
          });
          setPreview(c.toDataURL('image/png'));
          const zip = new JSZip();
          const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => b ? res(b) : rej(new Error('Could not encode the sprite sheet. Try a smaller grid.')), 'image/png'));
          zip.file('sprite-sheet.png', blob);
          zip.file('sprite.json', JSON.stringify({ frames, meta: { size: { w: c.width, h: c.height } } }, null, 2));
          const zblob = await zip.generateAsync({ type: 'blob' });
          saveBlob(zblob, `${base}_sprite_sheet.zip`);
          setStatus(`Sprite sheet: ${imgs.length} images in a ${cols}×${rows} grid (${c.width}×${c.height}) + sprite.json.`);
        } else if (s === 'contact-sheet') {
          const cols = 4;
          const cellW = 320, cellH = 240;
          const rows = Math.ceil(imgs.length / cols);
          const c = document.createElement('canvas'); c.width = cols * cellW; c.height = rows * cellH;
          const ctx = c.getContext('2d')!;
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
          imgs.forEach((im, i) => {
            const x = (i % cols) * cellW, y = Math.floor(i / cols) * cellH;
            const scale = Math.min(cellW / im.naturalWidth, (cellH - 24) / im.naturalHeight);
            const dw = im.naturalWidth * scale, dh = im.naturalHeight * scale;
            ctx.drawImage(im, x + (cellW - dw) / 2, y + (cellH - 24 - dh) / 2, dw, dh);
            ctx.fillStyle = '#111111'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
            ctx.fillText(files[i].name.slice(0, 34), x + cellW / 2, y + cellH - 8);
          });
          setPreview(c.toDataURL('image/png'));
          c.toBlob((b) => b && saveBlob(b, `${base}_contact_sheet.png`), 'image/png');
          setStatus(`Contact sheet: ${imgs.length} images in a ${cols}-column grid.`);
        } else {
          const totalW = vertical ? Math.max(...imgs.map((i) => i.naturalWidth)) : imgs.reduce((a, i) => a + i.naturalWidth, 0);
          const totalH = vertical ? imgs.reduce((a, i) => a + i.naturalHeight, 0) : Math.max(...imgs.map((i) => i.naturalHeight));
          const c = document.createElement('canvas'); c.width = totalW; c.height = totalH;
          const ctx = c.getContext('2d')!;
          let ox = 0, oy = 0;
          for (const im of imgs) {
            ctx.drawImage(im, ox, oy);
            if (vertical) oy += im.naturalHeight; else ox += im.naturalWidth;
          }
          setPreview(c.toDataURL('image/png'));
          c.toBlob((b) => b && saveBlob(b, `${base}_combined.png`), 'image/png');
          setStatus(`Combined ${imgs.length} images (${totalW}×${totalH}).`);
        }
      } else if (s.includes('mockup') || s.includes('window-frame') || s === 'screenshot-studio') {
        const img = await fileToImage(f0);
        // laptop-mockup gets a real laptop frame (was: fell through to the
        // macOS window default — no laptop option existed at all).
        const frame = s === 'phone-mockup' ? 'phone' : s === 'laptop-mockup' ? 'laptop' : mockupFrame;
        const pad = frame === 'phone' ? 28 : frame === 'laptop' ? 48 : 56;
        const bar = frame === 'phone' ? 26 : frame === 'laptop' ? 28 : 36;
        const baseH = frame === 'laptop' ? 30 : 0;
        const c = document.createElement('canvas'); c.width = img.naturalWidth + pad * 2; c.height = img.naturalHeight + pad * 2 + bar + baseH;
        const ctx = c.getContext('2d')!;
        const g = ctx.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#312e81');
        ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
        if (frame === 'laptop') {
          // Laptop: dark bezel with camera dot, screen, then a keyboard
          // deck (trapezoid base) with a trackpad notch below it.
          ctx.fillStyle = '#111827';
          ctx.beginPath(); ctx.roundRect(pad - 10, pad - 10, img.naturalWidth + 20, img.naturalHeight + 20 + bar, 12); ctx.fill();
          ctx.fillStyle = '#4b5563'; ctx.beginPath(); ctx.arc(c.width / 2, pad + 4, 3, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(img, pad, pad + bar);
          const baseY = pad + bar + img.naturalHeight + 10;
          ctx.fillStyle = '#1f2937';
          ctx.beginPath();
          ctx.moveTo(pad - 36, baseY);
          ctx.lineTo(pad + img.naturalWidth + 36, baseY);
          ctx.lineTo(pad + img.naturalWidth + 56, baseY + 22);
          ctx.lineTo(pad - 56, baseY + 22);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#374151';
          ctx.beginPath(); ctx.roundRect(c.width / 2 - 60, baseY + 5, 120, 8, 4); ctx.fill();
        } else if (frame === 'phone') {
          // Phone: rounded body, notch, no title bar.
          ctx.fillStyle = '#111111';
          ctx.beginPath(); ctx.roundRect(pad - 10, pad - 10, img.naturalWidth + 20, img.naturalHeight + 20, 28); ctx.fill();
          ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.roundRect(c.width / 2 - 50, pad - 8, 100, 16, 8); ctx.fill();
          ctx.drawImage(img, pad, pad);
        } else {
          const headerWidth = img.naturalWidth;
          if (isBrowserMockup) {
            // Clip only this route's chrome. Restore before placing the actual screenshot.
            ctx.save(); ctx.beginPath(); ctx.rect(pad, pad, headerWidth, bar); ctx.clip();
          }
          const drawLights = () => {
            ['#ef4444', '#f59e0b', '#22c55e'].forEach((col, i) => {
              const center = 18 + i * 18;
              if (isBrowserMockup && center + 5 + 3 > headerWidth) return;
              ctx.fillStyle = col; ctx.beginPath(); ctx.arc(pad + center, pad + 18, 5, 0, Math.PI * 2); ctx.fill();
            });
          };
          ctx.fillStyle = frame === 'windows' ? '#1f2937' : '#171717';
          ctx.fillRect(pad, pad, headerWidth, bar);
          if (frame === 'macos') {
            drawLights();
          } else if (frame === 'windows') {
            ctx.fillStyle = '#9ca3af'; ctx.font = '13px system-ui'; ctx.textAlign = 'left';
            const controls = '▢  ✕', title = 'ZeroPDF — window';
            const controlsX = pad + headerWidth - 44;
            const controlsFit = !isBrowserMockup || (controlsX >= pad + 4 && controlsX + ctx.measureText(controls).width <= pad + headerWidth - 4);
            if (controlsFit) ctx.fillText(controls, controlsX, pad + 22);
            const titleRight = controlsFit ? controlsX - 8 : pad + headerWidth - 4;
            if (!isBrowserMockup || pad + 12 + ctx.measureText(title).width <= titleRight) ctx.fillText(title, pad + 12, pad + 22);
          } else {
            const pillWidth = headerWidth - 110;
            // Below the minimum, leave a plain title bar instead of letting a
            // negative or tiny pill overlap decorations or spill outside the frame.
            if (!isBrowserMockup || pillWidth >= 64) {
              const pillX = pad + 90, pillY = pad + 8;
              ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(pillX, pillY, pillWidth, 20, 10); ctx.fill();
              const address = 'https://zeropdf.pages.dev';
              ctx.fillStyle = '#6b7280'; ctx.font = '12px system-ui'; ctx.textAlign = 'left';
              if (!isBrowserMockup || ctx.measureText(address).width <= pillWidth - 20) {
                if (isBrowserMockup) { ctx.save(); ctx.clip(); }
                ctx.fillText(address, pillX + 10, pad + 22);
                if (isBrowserMockup) ctx.restore();
              }
            }
            drawLights();
          }
          if (isBrowserMockup) ctx.restore();
          ctx.drawImage(img, pad, pad + bar);
        }
        setPreview(c.toDataURL('image/png'));
        c.toBlob((b) => b && saveBlob(b, `${base}_mockup_${frame}.png`), 'image/png');
        setStatus(`Exported ${frame} mockup PNG.`);
      } else if (shapeExport) {
        const img = await fileToImage(f0);
        const { naturalWidth: w, naturalHeight: h } = img;
        validateImageCanvasSize(w, h);
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not open the image canvas. Try a smaller image.');
        ctx.save();
        if (s === 'circle-crop') {
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
          ctx.clip();
        }
        ctx.drawImage(img, 0, 0);
        ctx.restore();
        if (s === 'rounded-corners') {
          const pixels = ctx.getImageData(0, 0, w, h);
          applyPixelOp(pixels.data, w, h, { kind: 'rounded', radius: Math.max(4, Math.min(200, borderWidth * 2)) });
          ctx.putImageData(pixels, 0, 0);
        }
        if (s === 'image-border') {
          // A canvas stroke straddles the edge, so half of strokeRect(0,...)
          // was clipped. Use fully inside integer bands instead.
          const bw = Math.max(1, Math.min(Math.round(borderWidth), w, h));
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, w, bw);
          ctx.fillRect(0, h - bw, w, bw);
          ctx.fillRect(0, 0, bw, h);
          ctx.fillRect(w - bw, 0, bw, h);
        }
        const out = await encodeShape(canvas, format, quality);
        const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/webp' ? 'webp' : 'png';
        setPreview(URL.createObjectURL(out));
        await saveBlob(out, base + '_' + s + '.' + ext);
        setStatus('Exported ' + w + '×' + h + ' ' + ext.toUpperCase() + (format === 'image/jpeg' ? ' with a white matte.' : '.'));
      } else if (s === 'meme-generator' || s === 'add-caption' || s === 'add-text-to-image') {
        const img = await fileToImage(f0);
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        ctx.font = '900 ' + Math.max(24, Math.round(c.width / 14)) + 'px Impact, system-ui, sans-serif';
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#000000'; ctx.lineWidth = 4; ctx.textAlign = 'center';
        ctx.strokeText(textOverlay, c.width / 2, 56); ctx.fillText(textOverlay, c.width / 2, 56);
        if (s === 'meme-generator') { ctx.strokeText(bottomText, c.width / 2, c.height - 24); ctx.fillText(bottomText, c.width / 2, c.height - 24); }
        setPreview(c.toDataURL('image/png'));
        c.toBlob((b) => b && saveBlob(b, base + '_' + s + '.png'), 'image/png');
        setStatus('Applied ' + tool.name + ' cleanly.');
      } else if (s.startsWith('batch-') && files.length > 1) {
        const zip = new JSZip();
        for (const f of files) {
          const r = await processImageCanvas(f, { format, quality, width: width || undefined, height: height || undefined, rotate, flipH });
          zip.file(uniqueZipName(zip, `${stripExt(f.name)}.${format.split('/')[1]}`), r.blob);
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        saveBlob(blob, `batch_${files.length}_images.zip`);
        setStatus(`Batch processed ${files.length} images (${formatBytes(blob.size)}).`);
      } else if (s === 'social-image-resizer') {
        // Resize to a chosen social preset size (was: plain converter —
        // no presets at all, just Width/Height 0=keep).
        const [pw, ph] = SOCIAL_PRESETS[socialPreset];
        const res = await processImageCanvas(f0, { format, quality, width: pw, height: ph, fit: socialFit });
        setPreview(res.dataUrl);
        const rsExt = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
        saveBlob(res.blob, `${base}_social_${pw}x${ph}.${rsExt}`);
        setStatus(`Resized to ${pw}×${ph} (${socialPreset}, ${socialFit}).`);
      } else if (socialDim) {
        // Real social-image maker: headline + subtitle, background colour,
        // photo Fill/Fit + zoom + darken, safe-area overlay for stories.
        const img = await fileToImage(f0);
        const [tw, th] = socialDim;
        const c = document.createElement('canvas'); c.width = tw; c.height = th;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = socialBg; ctx.fillRect(0, 0, tw, th);
        const scale = socialFit === 'cover'
          ? Math.max(tw / img.naturalWidth, th / img.naturalHeight)
          : Math.min(tw / img.naturalWidth, th / img.naturalHeight);
        const z = scale * (socialZoom / 100);
        const dw = img.naturalWidth * z, dh = img.naturalHeight * z;
        ctx.drawImage(img, (tw - dw) / 2, (th - dh) / 2, dw, dh);
        if (socialDarken > 0) {
          ctx.fillStyle = `rgba(0,0,0,${socialDarken / 100})`;
          ctx.fillRect(0, 0, tw, th);
        }
        const pad = Math.round(tw * 0.06);
        ctx.textAlign = 'center';
        if (socialHeadline) {
          ctx.font = `900 ${Math.round(tw / 14)}px system-ui, sans-serif`;
          ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 6;
          const lines = socialHeadline.split('\n');
          const startY = th * 0.42 - (lines.length - 1) * Math.round(tw / 14) * 0.6;
          lines.forEach((ln, i) => {
            const y = startY + i * Math.round(tw / 14) * 1.15;
            ctx.strokeText(ln, tw / 2, y); ctx.fillText(ln, tw / 2, y);
          });
        }
        if (socialSub) {
          ctx.font = `500 ${Math.round(tw / 28)}px system-ui, sans-serif`;
          ctx.fillStyle = '#f3f4f6';
          ctx.fillText(socialSub, tw / 2, th * 0.42 + Math.round(tw / 14) * 1.1);
        }
        if (safeArea && s === 'instagram-story-image') {
          ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.setLineDash([12, 8]); ctx.lineWidth = 3;
          ctx.strokeRect(pad, th * 0.12, tw - pad * 2, th * 0.76);
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = '16px system-ui';
          ctx.fillText('SAFE AREA — keep text inside', tw / 2, th * 0.12 - 10);
        }
        const socExt = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
        setPreview(c.toDataURL(format, quality));
        c.toBlob((b) => b && saveBlob(b, `${base}_${s}.${socExt}`), format, quality);
        setStatus(`Social image made at ${tw}×${th} (${socialFit}, zoom ${socialZoom}%).`);
      } else {
        const isRemoveBg = s.includes('remove-background') || s.includes('remove-white') || s === 'green-screen-remover' || s === 'signature-extractor';
        // AI cutout for real photos: segmentation understands the subject,
        // so a busy background is no problem. A decode error stops here —
        // the colour fallback would fail on the same file. A model-load
        // failure (e.g. a very slow connection) falls back to colour.
        const isDecodeError = (msg: string) =>
          /Failed to decode|Could not identify|JPEG XL|HEIC decoder/i.test(msg);
        if (isRemoveBg && s === 'remove-background' && removeMethod !== 'color') {
          const runCutout = (m: 'auto' | 'fast' | 'portrait' | 'hd') =>
            m === 'auto'
              ? removeAutoBackground(f0, (p) => cutoutStage(p, 'auto'))
              : m === 'portrait'
              ? removePortraitBackground(f0, (p) => cutoutStage(p, 'portrait'))
              : m === 'hd'
              ? removeHdBackground(f0, (p) => cutoutStage(p, 'hd'))
              : removeFastBackground(f0, (p) => cutoutStage(p, 'fast'));
          try {
            const r = isBgWorkerAvailable()
              ? await cutoutInWorker(f0, removeMethod, (p) => cutoutStage(p, removeMethod)).catch(() => runCutout(removeMethod))
              : await runCutout(removeMethod);
            const used = r.methodUsed || (removeMethod === 'auto' ? 'fast' : removeMethod);
            setLastCutoutMode(used);
            setCutoutProgress(null);
            getCachedBgModels().then(setModelCached);
            setPreview(r.dataUrl);
            saveBlob(r.blob, `${base}_${s}.png`);
            if (!eraseOriginalRef.current) eraseOriginalRef.current = f0;
            setEraseBase({ image: r.blob, restore: eraseOriginalRef.current, mode: 'post-ai' });
            setEraseOpen(true);
            const modeLabel = used === 'color' ? 'Solid color cutout' : used === 'portrait' ? 'Portrait studio' : used === 'hd' ? 'HD cutout' : 'Fast cutout';
            setStatus(`${modeLabel} complete (${(r.removed * 100).toFixed(1)}% transparent). ${formatBytes(f0.size)} → ${formatBytes(r.blob.size)} (${r.width}×${r.height}). Touch up any edge with the eraser below.`);
            return;
          } catch (e) {
            const msg = (e as Error).message;
            if (isDecodeError(msg)) {
              setError(msg);
              return;
            }
            setCutoutProgress(null);
            setStatus(`Smart cutout could not load (${msg}) — using solid color removal instead…`);
          }
        }
        let targetRGB: [number, number, number] | undefined;
        if (isRemoveBg) {
          if (s === 'green-screen-remover') {
            if (bgMode === 'custom') {
              const hex = bgCustom.replace('#', '');
              targetRGB = [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
            } else if (bgMode === 'white') targetRGB = [255, 255, 255];
            else if (bgMode === 'green') targetRGB = [0, 255, 0];
            else targetRGB = await sampleCornerColor(f0);
          } else if (bgMode === 'white') targetRGB = [255, 255, 255];
          else if (bgMode === 'custom') {
            const hex = bgCustom.replace('#', '');
            targetRGB = [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
          } else targetRGB = await sampleCornerColor(f0);
        }
        // Pixel ops: image-effects picks from the 21-effect panel (with
        // live duotone colours/strength), image-filters from the 12 named
        // presets, single-effect slugs from OP_CHAINS. Real pixels, not a
        // CSS filter string.
        let pixelOp: PixelOp[] | undefined;
        if (s === 'image-effects') {
          if (effectName === 'None' && filterName !== 'Original') {
            pixelOp = ENGINE_FILTERS[filterName] || [];
          } else {
            pixelOp = (EFFECTS_21[effectName] || []).map((op) => {
              if (op.kind === 'duotone') return { ...op, shadow: duotoneShadow, highlight: duotoneHighlight, strength: effectStrength };
              if (op.kind === 'vignette' || op.kind === 'filmGrain') return { ...op, strength: effectStrength } as PixelOp;
              return op;
            });
          }
        } else if (s === 'image-filters') {
          pixelOp = ENGINE_FILTERS[filterName] || [];
        } else if (s === 'hue-shift') {
          pixelOp = [{ kind: 'hueRotate', degrees: hueShiftDeg }];
        } else if (s === 'edge-detection') {
          pixelOp = [{ kind: 'sobel', threshold: edgeThreshold > 0 ? edgeThreshold : undefined }];
        } else if (s === 'halftone-generator') {
          pixelOp = [{ kind: 'halftone', cell: halftoneCell }];
        } else if (s === 'vignette-effect') {
          pixelOp = [{ kind: 'vignette', strength: vignetteStrength }];
        } else if (s === 'blur-image') {
          pixelOp = [{ kind: 'blur', radius: blurRadius }];
        } else if (s === 'sharpen-image') {
          pixelOp = [{ kind: 'sharpen', strength: sharpenStrength }];
        } else if (s === 'posterize-image') {
          pixelOp = [{ kind: 'posterize', levels: posterizeLevels }];
        } else if (s === 'threshold-image') {
          pixelOp = [{ kind: 'threshold', level: thresholdLevel }];
        } else if (s === 'colorize-image') {
          pixelOp = [{ kind: 'colorize', color: colorizeColor, strength: colorizeStrength }];
        } else if (s === 'duotone-generator') {
          pixelOp = [{ kind: 'duotone', shadow: duotoneShadow, highlight: duotoneHighlight, strength: effectStrength }];
        } else if (s === 'image-color-blindness') {
          pixelOp = [{ kind: 'colorblind', type: colorblindType }];
        } else if (OP_CHAINS[s]) {
          pixelOp = OP_CHAINS[s];
        }
        const res = await processImageCanvas(f0, {
          format,
          quality,
          width: width || undefined,
          height: height || undefined,
          rotate,
          flipH,
          filter: !pixelOp && filter !== 'none' ? filter : undefined,
          watermark: s === 'image-watermark' ? textOverlay : undefined,
          watermarkPos: s === 'image-watermark' ? watermarkPos : undefined,
          fit: width && height ? fitMode : undefined,
          pixelOp,
          removeBg: isRemoveBg ? { tolerance, targetRGB } : undefined,
        });
        setPreview(res.dataUrl);
        saveBlob(res.blob, `${base}_${s}.${res.blob.type.split('/')[1] || 'png'}`);
        if (isRemoveBg && res.removed !== undefined) {
          const pct = (res.removed * 100).toFixed(1);
          setStatus(res.removed < 0.01
            ? `Only ${pct}% of pixels removed — no solid background detected. Raise Tolerance or pick the background color. (${formatBytes(f0.size)} → ${formatBytes(res.blob.size)})`
            : `Background removed (${pct}% of pixels transparent). ${formatBytes(f0.size)} → ${formatBytes(res.blob.size)} (${res.width}×${res.height}).`);
        } else {
          const notice = isCompression && res.blob.size >= f0.size
            ? ' Output is not smaller. Keep the original or reduce quality or dimensions.'
            : '';
          setStatus(`Done! ${formatBytes(f0.size)} → ${formatBytes(res.blob.size)} (${res.width}×${res.height}).${notice}`);
        }
      }
    } catch (e) {
      if (!isViewer || viewerVersion === photoResult.current.version) setError((e as Error).message);
    } finally {
      endJob();
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <DropZone multiple={isMulti} accept="image/*" files={files} onFiles={(fs) => {
        if (isViewer) {
          beginPhotoSelection(fs);
          setMetaText('');
          setDl(null);
          return;
        }
        if (isRegionTool) { invalidateRegionResult(); setCropRect(null); setRedactRegions([]); }
        if (s === 'image-palette' || s === 'color-extractor') { setPalette([]); setStatus(''); setError(''); }
        setFiles(fs);
        if (fs[0]) eraseOriginalRef.current = fs[0];
      }} label={isMulti ? 'Drop multiple images here' : 'Drop an image here or click to browse'} />

      {(s === 'image-convert' || s === 'image-compress') && files.length > 0 && (
        <p role="note" className="text-neutral-600 dark:text-neutral-300">
          Still image export: animation and multi-page files are flattened to one frame.
          {files[0].name.toLowerCase().endsWith('.gif') && <> Use <a className="underline" href="/gif-frames/">GIF Frames</a> to keep each frame.</>}
        </p>
      )}
      {s === 'image-compare' && (
        <div className="space-y-2">
          <p className="text-neutral-600 dark:text-neutral-300">The first image is Before, the second is After. Use the slider to reveal the After image.</p>
          {compareUrls[0] && compareUrls[1] && <>
            <label htmlFor="image-compare-reveal" className="block font-medium">Reveal After image</label>
            <input id="image-compare-reveal" type="range" min={0} max={100} value={comparePct}
              aria-valuetext={comparePct + '% of After image revealed'}
              onChange={(e) => setComparePct(Number(e.currentTarget.value))} className="w-full" />
            <div className="relative overflow-hidden rounded-xl border checkerboard bg-white dark:bg-neutral-900">
              <img src={compareUrls[0]} alt="Before" className="block w-full max-h-96 object-contain" />
              {/* Clip the full-stage layer, not its layout box. Both images
                  stay fitted to the same coordinates at every slider value. */}
              <div className="absolute inset-0 checkerboard bg-white dark:bg-neutral-900" style={{ clipPath: 'inset(0 ' + (100 - comparePct) + '% 0 0)' }}>
                <img src={compareUrls[1]} alt="After" className="block h-full w-full object-contain" />
              </div>
              {comparePct > 0 && comparePct < 100 && (
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 border-l-2 border-white drop-shadow-[0_0_2px_black]" style={{ left: comparePct + '%' }} />
              )}
            </div>
          </>}
        </div>
      )}

      {s !== 'image-compare' && <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* LEFT — the grid item must shrink so a long export filename can truncate. */}
        <div className="min-w-0 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">Settings</div>
          <div className="space-y-3">
        <select aria-label="Output format" disabled={pngOnly} value={pngOnly ? 'image/png' : format} onChange={(e) => { if (isRegionTool) invalidateRegionResult(); setFormat(e.currentTarget.value as typeof format); }} className="input-field">
          {!pngOnly && <option value="image/webp">WebP</option>}
          {!pngOnly && <option value="image/jpeg">JPEG</option>}
          <option value="image/png">{s === 'remove-background' ? 'Transparent PNG' : isRedaction ? 'Flattened PNG' : 'PNG'}</option>
        </select>
        {shapeExport && format === 'image/jpeg' && <p role="note" className="text-neutral-600 dark:text-neutral-300">JPEG does not support transparency. Transparent areas will be filled with white.</p>}
        {!pngOnly && format !== 'image/png' && <label>Quality {Math.round(quality * 100)}%<input type="range" min={0.1} max={1} step={0.05} value={quality} onChange={(e) => { if (isRegionTool) invalidateRegionResult(); setQuality(Number(e.currentTarget.value)); }} className="w-full" /></label>}
        {!isRegionTool && !shapeExport && !fixedPng && <>
        <input type="number" value={width} onChange={(e) => setWidth(Number(e.target.value))} placeholder="Width px (0=keep)" className="input-field" />
        <input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))} placeholder="Height px (0=keep)" className="input-field" />
        <select value={rotate} onChange={(e) => setRotate(Number(e.target.value))} className="input-field">
          <option value={0}>Rotate 0°</option><option value={90}>90°</option><option value={180}>180°</option><option value={270}>270°</option>
        </select>
        <label className="flex items-center gap-2"><input type="checkbox" checked={flipH} onChange={(e) => setFlipH(e.target.checked)} /> Flip Horizontal</label>
        </>}
        {(s.includes('meme') || s.includes('caption') || s.includes('text-to-image') || s.includes('watermark')) && (
          <input value={textOverlay} onChange={(e) => setTextOverlay(e.target.value)} placeholder="Text overlay" className="input-field" />
        )}
        {s === 'meme-generator' && <input value={bottomText} onChange={(e) => setBottomText(e.target.value)} placeholder="Bottom text" className="input-field" />}
        {s === 'image-effects' && (
          <>
            <label>Effect
              <select value={effectName} onChange={(e) => { setEffectName(e.target.value); if (e.target.value !== 'None') setFilterName('Original'); }} className="input-field mt-1">
                {Object.keys(EFFECTS_21).map((k) => <option key={k}>{k}</option>)}
              </select>
            </label>
            <label>Filter preset (image-filters)
              <select value={filterName} onChange={(e) => { setFilterName(e.target.value); if (e.target.value !== 'Original') setEffectName('None'); }} className="input-field mt-1">
                {Object.keys(ENGINE_FILTERS).map((k) => <option key={k}>{k}</option>)}
              </select>
            </label>
            <p className="text-neutral-500">Pick an Effect or a Filter preset — choosing one clears the other. (image-filters lives here: it was merged into this tool.)</p>
            {effectName === 'Duotone' && (
              <>
                <label>Shadow colour <input type="color" value={duotoneShadow} onChange={(e) => setDuotoneShadow(e.target.value)} className="h-9 w-full rounded border mt-1" /></label>
                <label>Highlight colour <input type="color" value={duotoneHighlight} onChange={(e) => setDuotoneHighlight(e.target.value)} className="h-9 w-full rounded border mt-1" /></label>
              </>
            )}
            {(effectName === 'Duotone' || effectName === 'Vignette' || effectName === 'FilmGrain') && (
              <label>Strength ({effectStrength}%)<input type="range" min={0} max={100} value={effectStrength} onChange={(e) => setEffectStrength(Number(e.target.value))} className="w-full" /></label>
            )}
          </>
        )}
        {s === 'hue-shift' && (
          <label>Hue shift ({hueShiftDeg}°)<input type="range" min={-180} max={180} value={hueShiftDeg} onChange={(e) => setHueShiftDeg(Number(e.target.value))} className="w-full" /></label>
        )}
        {s === 'edge-detection' && (
          <label>Edge threshold ({edgeThreshold === 0 ? 'off — show all edges' : edgeThreshold})<input type="range" min={0} max={255} value={edgeThreshold} onChange={(e) => setEdgeThreshold(Number(e.target.value))} className="w-full" /></label>
        )}
        {s === 'halftone-generator' && (
          <label>Dot cell size ({halftoneCell}px)<input type="range" min={3} max={24} value={halftoneCell} onChange={(e) => setHalftoneCell(Number(e.target.value))} className="w-full" /></label>
        )}
        {s === 'vignette-effect' && (
          <label>Darkening ({vignetteStrength}%)<input type="range" min={0} max={100} value={vignetteStrength} onChange={(e) => setVignetteStrength(Number(e.target.value))} className="w-full" /></label>
        )}
        {s === 'blur-image' && (
          <label>Blur radius ({blurRadius}px)<input type="range" min={1} max={10} value={blurRadius} onChange={(e) => setBlurRadius(Number(e.target.value))} className="w-full" /></label>
        )}
        {s === 'sharpen-image' && (
          <label>Sharpen strength ({sharpenStrength}%)<input type="range" min={0} max={100} value={sharpenStrength} onChange={(e) => setSharpenStrength(Number(e.target.value))} className="w-full" /></label>
        )}
        {s === 'posterize-image' && (
          <label>Levels ({posterizeLevels}) — fewer levels = stronger banding<input type="range" min={2} max={16} value={posterizeLevels} onChange={(e) => setPosterizeLevels(Number(e.target.value))} className="w-full" /></label>
        )}
        {s === 'threshold-image' && (
          <label>Threshold ({thresholdLevel}) — pixels darker become black, lighter become white<input type="range" min={0} max={255} value={thresholdLevel} onChange={(e) => setThresholdLevel(Number(e.target.value))} className="w-full" /></label>
        )}
        {s === 'colorize-image' && (
          <>
            <label>Tint colour<input type="color" value={colorizeColor} onChange={(e) => setColorizeColor(e.target.value)} className="h-9 w-full rounded border mt-1" /></label>
            <label>Tint strength ({colorizeStrength}%)<input type="range" min={0} max={100} value={colorizeStrength} onChange={(e) => setColorizeStrength(Number(e.target.value))} className="w-full" /></label>
          </>
        )}
        {s === 'duotone-generator' && (
          <>
            <label>Shadow colour<input type="color" value={duotoneShadow} onChange={(e) => setDuotoneShadow(e.target.value)} className="h-9 w-full rounded border mt-1" /></label>
            <label>Highlight colour<input type="color" value={duotoneHighlight} onChange={(e) => setDuotoneHighlight(e.target.value)} className="h-9 w-full rounded border mt-1" /></label>
            <label>Strength ({effectStrength}%)<input type="range" min={0} max={100} value={effectStrength} onChange={(e) => setEffectStrength(Number(e.target.value))} className="w-full" /></label>
          </>
        )}
        {s === 'image-color-blindness' && (
          <label>Colour-vision type
            <select value={colorblindType} onChange={(e) => setColorblindType(e.target.value as typeof colorblindType)} className="input-field mt-1">
              <option value="protanopia">Protanopia (red-blind)</option>
              <option value="deuteranopia">Deuteranopia (green-blind)</option>
              <option value="tritanopia">Tritanopia (blue-blind)</option>
              <option value="achromatopsia">Achromatopsia (total colour blindness)</option>
            </select>
          </label>
        )}
        {s === 'sprite-sheet-generator' && (
          <div className="grid grid-cols-2 gap-2">
            <label>Columns (0 = auto)<input type="number" min={0} max={16} value={spriteCols} onChange={(e) => setSpriteCols(Math.max(0, Math.min(16, Number(e.target.value) || 0)))} className="input-field" /></label>
            <label>Rows (0 = auto)<input type="number" min={0} max={16} value={spriteRows} onChange={(e) => setSpriteRows(Math.max(0, Math.min(16, Number(e.target.value) || 0)))} className="input-field" /></label>
          </div>
        )}
        {s === 'image-filters' && (
          <label>Filter preset
            <select value={filterName} onChange={(e) => setFilterName(e.target.value)} className="input-field mt-1">
              {Object.keys(ENGINE_FILTERS).map((k) => <option key={k}>{k}</option>)}
            </select>
          </label>
        )}
        {s === 'image-resize' && width > 0 && height > 0 && (
          <label>Fit
            <select value={fitMode} onChange={(e) => setFitMode(e.target.value as typeof fitMode)} className="input-field mt-1">
              <option value="stretch">Stretch — exact size (may distort)</option>
              <option value="contain">Contain — letterbox, keeps ratio</option>
              <option value="cover">Cover — crop to fill</option>
            </select>
          </label>
        )}
        {s === 'image-resize' && <p className="text-neutral-500">Tip: set only width or only height to keep the aspect ratio.</p>}
        {s === 'image-crop' && (
          <p className="text-neutral-500">Drag a rectangle on the preview to choose the crop area.{cropRect ? ` Selected ${cropRect.w.toFixed(0)}% × ${cropRect.h.toFixed(0)}%.` : ''} {cropRect && <button type="button" className="text-blue-600 underline" onClick={() => { invalidateRegionResult(); setCropRect(null); }}>Clear</button>}</p>
        )}
        {(s === 'image-pixelate' || s === 'image-redact') && (
          <>
            <label>Hide with
              <select value={redactMode} onChange={(e) => { invalidateRegionResult(); setRedactMode(e.target.value as typeof redactMode); }} className="input-field mt-1">
                <option value="blur">Blur</option>
                <option value="pixelate">Pixelate</option>
                <option value="black">Black box</option>
              </select>
            </label>
            <p role="note" className="text-neutral-600 dark:text-neutral-300">Use Black box for sensitive details. Blur and pixelation are visual effects, not secure redaction.</p>
            {redactMode !== 'black' && <label>{redactMode === 'pixelate' ? 'Block size' : 'Blur strength'} ({redactStrength}px)<input type="range" min={4} max={64} value={redactStrength} onChange={(e) => { invalidateRegionResult(); setRedactStrength(Number(e.target.value)); }} className="w-full" /></label>}
            <p className="text-neutral-500">Drag rectangles on the preview to mark areas. {redactRegions.length} marked. {redactRegions.length > 0 && <button type="button" className="text-blue-600 underline" onClick={() => { invalidateRegionResult(); setRedactRegions([]); }}>Clear all</button>}</p>
          </>
        )}
        {s === 'image-split' && (
          <div className="grid grid-cols-2 gap-2">
            <label>Columns<input type="number" min={1} max={8} value={splitCols} onChange={(e) => setSplitCols(Math.max(1, Math.min(8, Number(e.target.value) || 1)))} className="input-field" /></label>
            <label>Rows<input type="number" min={1} max={8} value={splitRows} onChange={(e) => setSplitRows(Math.max(1, Math.min(8, Number(e.target.value) || 1)))} className="input-field" /></label>
          </div>
        )}
        {s === 'gif-maker' && (
          <>
            <label>Frame duration — {gifDelay} ms<input type="range" min={100} max={2000} step={100} value={gifDelay} onChange={(e) => setGifDelay(Number(e.target.value))} className="w-full" /></label>
            <label>Loop
              <select value={gifLoop} onChange={(e) => setGifLoop(Number(e.target.value))} className="input-field mt-1">
                <option value={0}>Loop forever</option><option value={1}>Play once</option><option value={3}>Repeat 3×</option>
              </select>
            </label>
            <label>Colours
              <select value={gifColors} onChange={(e) => setGifColors(Number(e.target.value))} className="input-field mt-1">
                <option value={256}>256 (best)</option><option value={128}>128</option><option value={64}>64 (smallest)</option>
              </select>
            </label>
            <label>Width — {gifWidth}px<input type="range" min={160} max={800} step={20} value={gifWidth} onChange={(e) => setGifWidth(Number(e.target.value))} className="w-full" /></label>
          </>
        )}
        {socialDim && (
          <>
            {s === 'social-image-maker' && (
              <label>Preset size — {makerDim[0]}×{makerDim[1]}
                <select value={socialPreset} onChange={(e) => setSocialPreset(e.target.value)} className="input-field mt-1">
                  <option value="instagram-post-image">Instagram post — 1080×1080</option>
                  <option value="instagram-story-image">Instagram story — 1080×1920</option>
                  <option value="x-post-image">X post — 1200×675</option>
                  <option value="x-header-image">X header — 1500×500</option>
                  <option value="linkedin-post-image">LinkedIn post — 1200×627</option>
                  <option value="linkedin-banner-image">LinkedIn banner — 1584×396</option>
                  <option value="youtube-thumbnail-image">YouTube thumbnail — 1280×720</option>
                  <option value="youtube-banner-image">YouTube banner — 2560×1440</option>
                  <option value="og-image-maker">Open Graph — 1200×630</option>
                  <option value="profile-picture-maker">Profile picture — 800×800</option>
                </select>
              </label>
            )}
            <input value={socialHeadline} onChange={(e) => setSocialHeadline(e.target.value)} placeholder="Headline (optional)" className="input-field" />
            <input value={socialSub} onChange={(e) => setSocialSub(e.target.value)} placeholder="Subtitle (optional)" className="input-field" />
            <label>Background<input type="color" value={socialBg} onChange={(e) => setSocialBg(e.target.value)} className="h-9 w-full rounded border mt-1" /></label>
            <label>Photo fit
              <select value={socialFit} onChange={(e) => setSocialFit(e.target.value as typeof socialFit)} className="input-field mt-1">
                <option value="cover">Fill — crop to cover</option>
                <option value="contain">Fit — letterbox</option>
              </select>
            </label>
            <label>Photo zoom — {socialZoom}%<input type="range" min={50} max={200} value={socialZoom} onChange={(e) => setSocialZoom(Number(e.target.value))} className="w-full" /></label>
            <label>Darken photo — {socialDarken}%<input type="range" min={0} max={70} value={socialDarken} onChange={(e) => setSocialDarken(Number(e.target.value))} className="w-full" /></label>
            {s === 'instagram-story-image' && <label className="flex items-center gap-2"><input type="checkbox" checked={safeArea} onChange={(e) => setSafeArea(e.target.checked)} /> Show safe-area overlay</label>}
          </>
        )}
        {s === 'social-image-resizer' && (
          <>
            <label>Preset size — {SOCIAL_PRESETS[socialPreset][0]}×{SOCIAL_PRESETS[socialPreset][1]}
              <select value={socialPreset} onChange={(e) => setSocialPreset(e.target.value)} className="input-field mt-1">
                <option value="instagram-post-image">Instagram post — 1080×1080</option>
                <option value="instagram-story-image">Instagram story — 1080×1920</option>
                <option value="x-post-image">X post — 1200×675</option>
                <option value="x-header-image">X header — 1500×500</option>
                <option value="linkedin-post-image">LinkedIn post — 1200×627</option>
                <option value="linkedin-banner-image">LinkedIn banner — 1584×396</option>
                <option value="youtube-thumbnail-image">YouTube thumbnail — 1280×720</option>
                <option value="youtube-banner-image">YouTube banner — 2560×1440</option>
                <option value="og-image-maker">Open Graph — 1200×630</option>
                <option value="profile-picture-maker">Profile picture — 800×800</option>
              </select>
            </label>
            <label>Photo fit
              <select value={socialFit} onChange={(e) => setSocialFit(e.target.value as typeof socialFit)} className="input-field mt-1">
                <option value="cover">Fill — crop to cover</option>
                <option value="contain">Fit — letterbox</option>
              </select>
            </label>
          </>
        )}
        {s === 'pixel-art-maker' && (
          <label>Pixel block size ({pixelArtSize}px)<input type="range" min={4} max={64} value={pixelArtSize} onChange={(e) => setPixelArtSize(Number(e.target.value))} className="w-full" /></label>
        )}
        {s === 'batch-crop' && (
          <>
            <label>Aspect ratio
              <select value={batchCropAspect} onChange={(e) => setBatchCropAspect(e.target.value as typeof batchCropAspect)} className="input-field mt-1">
                <option value="free">Free — use the dragged rectangle as-is</option><option value="1:1">1:1 square</option><option value="4:3">4:3</option><option value="16:9">16:9</option><option value="3:2">3:2</option>
              </select>
            </label>
            <p className="text-neutral-500">Drag one rectangle on the first image — the same crop (and aspect) is applied to every uploaded image, and you get a ZIP back.</p>
          </>
        )}
        {((s.includes('mockup') && s !== 'phone-mockup') || s.includes('window-frame') || s === 'screenshot-studio') && (
          <label>Frame style
            <select value={mockupFrame} onChange={(e) => setMockupFrame(e.target.value as typeof mockupFrame)} className="input-field mt-1">
              <option value="macos">macOS window</option><option value="windows">Windows window</option><option value="browser">Browser</option><option value="phone">Phone</option><option value="laptop">Laptop</option>
            </select>
          </label>
        )}
        {s === 'image-border' && (
          <>
            <label>Border width — {borderWidth}px<input type="range" min={4} max={120} value={borderWidth} onChange={(e) => setBorderWidth(Number(e.target.value))} className="w-full" /></label>
            <label>Border colour<input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-full rounded border mt-1" /></label>
          </>
        )}
        {s === 'rounded-corners' && (
          <label>Corner radius — {borderWidth * 2}px<input type="range" min={4} max={100} value={borderWidth} onChange={(e) => setBorderWidth(Number(e.target.value))} className="w-full" /></label>
        )}
        {s === 'image-watermark' && (
          <label>Watermark position
            <select value={watermarkPos} onChange={(e) => setWatermarkPos(e.target.value as typeof watermarkPos)} className="input-field mt-1">
              <option value="bottom">Bottom</option><option value="center">Centre</option><option value="top">Top</option>
            </select>
          </label>
        )}
        {s === 'image-viewer' && (
          <>
            <label>Zoom — {viewerZoom}%<input type="range" min={25} max={400} value={viewerZoom} onChange={(e) => setViewerZoom(Number(e.target.value))} className="w-full" /></label>
            <label>Background
              <select value={viewerBg} onChange={(e) => setViewerBg(e.target.value as typeof viewerBg)} className="input-field mt-1">
                <option value="checker">Checkerboard</option><option value="light">Light</option><option value="dark">Dark</option>
              </select>
            </label>
            <button type="button" className="btn-secondary w-full" onClick={() => { const el = document.getElementById('zeropdf-viewer-img'); if (el && (el as HTMLElement).requestFullscreen) (el as HTMLElement).requestFullscreen(); }}>Fullscreen</button>
          </>
        )}
        {s === 'remove-background' && (
          <label>Method
            <select value={removeMethod} onChange={(e) => setRemoveMethod(e.target.value as typeof removeMethod)} className="input-field mt-1">
              <option value="auto">Auto — picks best cutout for your image</option>
              <option value="fast">Fast cutout — general photos (~4 MB, once)</option>
              <option value="portrait">Portrait studio — people &amp; hair (~13 MB, once)</option>
              <option value="hd">HD cutout — complex scenes, best edges (~42 MB, once)</option>
              <option value="color">Solid color — logos, memes, white/green bg (instant)</option>
            </select>
            {removeMethod !== 'color' && (
              <span className="mt-1 block text-[11px] text-neutral-500">
                {removeMethod === 'auto'
                  ? 'Automatically selects instant solid-color, portrait, fast, or HD cutout locally.'
                  : (removeMethod === 'portrait' ? modelCached.portrait : removeMethod === 'fast' ? modelCached.fast : modelCached.hd)
                  ? '✓ Saved on this device — no download, runs instantly.'
                  : 'Downloads once and stays saved on this device for future cutouts.'}
              </span>
            )}
          </label>
        )}
        {(s.includes('remove-') || s.includes('green-screen') || s.includes('signature')) && !(s === 'remove-background' && removeMethod !== 'color') && (
          <label>Tolerance ({tolerance})<input type="range" min={5} max={120} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full" /></label>
        )}
        {(s.includes('remove-background') || s.includes('remove-white') || s.includes('signature') || s === 'green-screen-remover') && !(s === 'remove-background' && removeMethod !== 'color') && (
          <label>Background
            <select value={bgMode} onChange={(e) => setBgMode(e.target.value as typeof bgMode)} className="input-field mt-1">
              <option value="auto">Auto — detect from corners</option>
              <option value="white">White</option>
              <option value="green">Green screen</option>
              <option value="custom">Pick a color…</option>
            </select>
          </label>
        )}
        {bgMode === 'custom' && (s.includes('remove-background') || s.includes('remove-white') || s.includes('signature') || s === 'green-screen-remover') && !(s === 'remove-background' && removeMethod !== 'color') && (
          <label>Background color <input type="color" value={bgCustom} onChange={(e) => setBgCustom(e.target.value)} className="h-9 w-full rounded border mt-1" /></label>
        )}
          </div>
          {s !== 'image-compare' && (
            <div className="space-y-2 border-t border-neutral-200 dark:border-neutral-800 pt-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">Export</div>
              <button type="button" disabled={!files.length || busy} onClick={run} className="btn-primary w-full">{busy ? 'Working…' : `Run ${tool.name}`}</button>
              {s === 'remove-background' && files.length > 0 && !busy && (lastCutoutMode === 'fast' || lastCutoutMode === 'portrait') && (
                <button type="button" className="btn-secondary w-full" onClick={async () => {
                  if (!files[0] || !beginJob()) return;
                  setError('');
                  try {
                    const f0 = files[0];
                    const r = await removeHdBackground(f0, (p) => cutoutStage(p, 'hd'));
                    setLastCutoutMode('hd');
                    setCutoutProgress(null);
                    getCachedBgModels().then(setModelCached);
                    setPreview(r.dataUrl);
                    saveBlob(r.blob, `${stripExt(f0.name)}_${s}.png`);
                    if (!eraseOriginalRef.current) eraseOriginalRef.current = f0;
                    setEraseBase({ image: r.blob, restore: eraseOriginalRef.current, mode: 'post-ai' });
                    setEraseOpen(true);
                    setStatus(`HD cutout complete (${(r.removed * 100).toFixed(1)}% transparent). ${formatBytes(f0.size)} → ${formatBytes(r.blob.size)} (${r.width}×${r.height}).`);
                  } catch (e) {
                    setCutoutProgress(null);
                    setError((e as Error).message);
                  } finally {
                    endJob();
                  }
                }}>Not crisp enough? Re-run with HD Cutout</button>
              )}
              {s === 'remove-background' && files.length > 0 && !busy && (
                <button type="button" className="btn-secondary w-full" onClick={() => { eraseOriginalRef.current = files[0]; setEraseBase({ image: files[0], restore: files[0], mode: 'manual' }); setEraseOpen(true); }}>Erase manually first</button>
              )}
              {status && <p className="text-emerald-600">{status}</p>}
              {error && <p className="text-red-600">{error}</p>}
              {dl && (
                <>
                  <div id={exportFilenameId} className="truncate font-mono text-[11px] text-neutral-500 dark:text-neutral-400" title={dl.name}>{dl.name}</div>
                  <button type="button" className="btn-primary w-full" aria-describedby={exportFilenameId} onClick={() => {
                    if (isViewer) {
                      if (photoResult.current.ready !== photoResult.current.version || dl.blob !== files[0]) return;
                      photoResult.current.download = dl.blob;
                    }
                    downloadBlob(dl.blob, dl.name);
                  }}>
                    Download
                  </button>
                </>
              )}
              {(isViewer ? dl : preview) && (
                <button type="button" className="btn-secondary w-full" onClick={copyPreview}>Copy image</button>
              )}
              {files.length > 0 && s !== 'gif-maker' && (
                <CaptionControls caption={caption} onChange={(next) => { if (isRegionTool) invalidateRegionResult(); setCaption(next); }} />
              )}
            </div>
          )}
        </div>

        {/* RIGHT — preview card (ZeroPDFs: checkerboard, live result). */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">Preview</div>
            {(isViewer ? dl : preview) && <span className="rounded-full border px-2 py-0.5 text-[10px] font-mono text-neutral-500">Result</span>}
          </div>
          {busy && <LoadingState status={status || 'Working…'} progress={cutoutProgress?.pct ?? null} detail={cutoutProgress?.detail} variant="image" />}
          {isRegionTool && regionSource ? (
            <div className="space-y-3">
              <p className="text-neutral-500">Original image · mark a region here before exporting</p>
              <RegionOverlay key={regionSource} img={regionSource}
                rects={s === 'image-crop' || s === 'batch-crop' ? (cropRect ? [cropRect] : []) : redactRegions}
                onRects={(r) => {
                  invalidateRegionResult();
                  if (s === 'image-crop' || s === 'batch-crop') setCropRect(r[0] || null);
                  else setRedactRegions(r);
                }}
                single={s === 'image-crop' || s === 'batch-crop'} busy={busy} />
              {preview && <div className="space-y-2">
                <p className="text-neutral-500">Export preview · inspect before sharing</p>
                <img src={preview} alt="Result preview" className="checkerboard max-h-[480px] w-full rounded-xl object-contain" />
              </div>}
            </div>
          ) : isViewer && shownViewer ? (
            <div className={viewerBg === 'checker' ? 'checkerboard' : viewerBg === 'dark' ? 'bg-neutral-900' : 'bg-white'}>
              <div className="max-h-[480px] overflow-auto rounded-xl border">
                <img id="zeropdf-viewer-img" src={shownViewer.url} alt="Viewer" style={{ width: `${viewerZoom}%` }} className="max-w-none object-contain" />
              </div>
              {viewerSources.length > 1 && (
                <div className="mt-2 flex items-center justify-between">
                  <button type="button" className="btn-secondary !py-1" disabled={viewerIdx === 0} onClick={() => setViewerIdx(viewerIdx - 1)}>← Prev</button>
                  <span className="font-mono">{viewerIdx + 1} / {viewerSources.length} — {files[viewerIdx]?.name}</span>
                  <button type="button" className="btn-secondary !py-1" disabled={viewerIdx === viewerSources.length - 1} onClick={() => setViewerIdx(viewerIdx + 1)}>Next →</button>
                </div>
              )}
            </div>
          ) : preview ? (
            s === 'gif-maker' ? (
              <img src={preview} alt="Result preview" className="checkerboard max-h-[480px] w-full rounded-xl border object-contain" />
            ) : (
              <CaptionOverlay src={preview} alt="Result preview" caption={caption} onChange={setCaption} className="checkerboard relative block w-full max-w-full rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden" />
            )
          ) : (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 px-4 text-center text-neutral-400">
              Upload an image and press Run — the preview appears here.
            </div>
          )}
      {qrResult && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">Decoded QR content</div>
          <pre className="max-h-40 overflow-auto rounded-xl border p-3 font-mono whitespace-pre-wrap break-all">{qrResult}</pre>
          <button type="button" className="btn-secondary" onClick={() => navigator.clipboard.writeText(qrResult)}>Copy decoded text</button>
        </div>
      )}
      {gifFrames.length > 0 && (
        <p className="text-neutral-500">{gifFrames.length} frames extracted — delays: {gifFrames.map((f) => `${f.delay}ms`).slice(0, 8).join(', ')}{gifFrames.length > 8 ? '…' : ''}.</p>
      )}
      {s === 'remove-background' && dl && !eraseOpen && (
        <button type="button" className="btn-secondary" onClick={() => { setEraseBase({ image: dl.blob, restore: eraseOriginalRef.current, mode: 'post-ai' }); setEraseOpen(true); }}>Touch up manually (erase / restore)</button>
      )}
      {s === 'remove-background' && eraseOpen && eraseBase && (
        <ManualErase image={eraseBase.image} restoreImage={eraseBase.restore} onApply={applyErase} onCancel={() => { setEraseOpen(false); setEraseBase(null); }} />
      )}
      {metaText && <pre className="max-h-60 overflow-auto rounded-xl border p-3 font-mono whitespace-pre-wrap break-all">{metaText}</pre>}
      {asciiOut && <pre className="max-h-80 overflow-auto rounded-xl border p-3 font-mono text-[8px] leading-none">{asciiOut}</pre>}
      {palette.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {palette.map((hex) => (
            <button key={hex} type="button" onClick={() => navigator.clipboard.writeText(hex)} className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 font-mono">
              <span className="h-4 w-4 rounded" style={{ backgroundColor: hex }} /> {hex}
            </button>
          ))}
        </div>
      )}
        </div>
      </div>}
    </div>
  );
}
