// Screenshot Editor — REBUILT (batch 52, 2026-12-12).
//
// The previous editor (ClearCrowds-style, batch 43) is FULLY REMOVED by the
// user's order (2026-12-12 00:43 IST). This is a native re-implementation of
// the photo-text-editor repo (THRISHAL12345/photo-text-editor, MIT) — every
// feature, same logic, optimised where the port allows:
//   - OCR: Tesseract.js, two passes (plain grayscale + region ink), sparse
//     (psm 11) for screenshots, document (psm 3) for paragraphs, region
//     re-read (psm 6) for the + Region tool.
//   - Pixel analysis: background/text colour from a ring median, ink mask,
//     centred-in-shape detection, erase by flat fill or inpainting + grain.
//   - Font matching: two-stage render-and-compare (blurred softIoU shortlist,
//     then exact-pixel refine of size + sub-pixel offset) over system fonts,
//     Google Fonts and user-uploaded fonts.
//   - Editing: per-line font/weight/size/spacing/colour/align/nudge/italic,
//     drag to move, find & replace, undo/redo (200 deep, merged rapid edits),
//     + Region for missed text, hold-to-compare, zoom, copy, Download PNG.
//   - UI is ZeroPDF's own tool-page UI (DropZone, Tailwind toolbar + side
//     panel), not the repo's stylesheet. No repo file was pasted in; the
//     algorithms live in src/lib/photoText*.ts, ported from the repo as a spec.
//
// Dropped with the old editor (not in the repo's feature set): add-text,
// shapes, blur/pixelate, crop presets, filters, caption overlay, JPG export.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ToolDef } from '../data/tools';
import { DropZone } from './Layout';
import { downloadBlob } from '../lib/sanitize';
import { analyze, applyErase, colors, measure, setSpacing, toHex, hasLetterSpacing, type Rgb } from '../lib/photoTextAnalyze';
import { detect, groupLines, overlapRatio, warmUp, type OcrLine, type OcrWord } from '../lib/photoTextOcr';
import { addFontFile, fontStr, getAll, getAvailable, isFontFile, ready as fontsReady, type FontCandidate } from '../lib/photoTextFonts';
import { match as fontMatch, type MatchResult } from '../lib/photoTextFontMatch';

const SAMPLE_URL = '/screenshot-editor-sample.png';

interface TextStyle {
  family: string;
  weight: number;
  italic: boolean;
  size: number;
  letterSpacing: number;
  color: string;
  align: 'left' | 'center' | 'right';
  dx: number;
  dy: number;
}

interface TextItem {
  id: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  text: string;
  conf: number;
  newText: string;
  words: { text: string; x0: number; x1: number }[];
  edited: boolean;
  match: MatchResult | null;
  style: TextStyle | null;
  drawn: { x0: number; y0: number; x1: number; y1: number } | null;
  // analysis fields (from photoTextAnalyze)
  bg?: Rgb;
  color?: Rgb;
  bgUniform?: boolean;
  ink?: { x0: number; y0: number; x1: number; y1: number };
  alpha?: Float32Array;
  eraseBox?: { x0: number; y0: number; x1: number; y1: number };
  autoAlign?: 'left' | 'center';
  contrast?: number;
  erase?: { idx: Int32Array; rgb: Uint8ClampedArray } | null;
}

interface HistorySnap {
  items: TextItem[];
  vals: { it: TextItem; newText: string; edited: boolean; style: TextStyle | null }[];
}

const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const nextTick = () => new Promise<void>((r) => setTimeout(r, 0));
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Site styling (batch 53) + de-slop pass (batch 54, ui-ux-pro-max + no-ai-slop):
// shared .btn-primary/.btn-secondary/.input-field; accent is var(--accent).
// 44px min touch targets, visible focus rings, 12px sentence-case labels,
// tabular numbers on numeric fields. No text glyphs as icons (see toolbar SVGs).
const BTN =
  'btn-secondary min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]';
const BTN_ICON =
  'btn-secondary min-h-11 min-w-11 !px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]';
const BTN_PRIMARY =
  'btn-primary min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]';
const INPUT = 'input-field min-h-11 tabular-nums';
const LABEL = 'text-xs font-medium text-[#71717a] dark:text-[#9a9aa0]';

export default function ScreenshotEditor({ tool }: { tool: ToolDef }) {
  const viewRef = useRef<HTMLCanvasElement>(null);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fontInputRef = useRef<HTMLInputElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  const itemsRef = useRef<TextItem[]>([]);
  const nextIdRef = useRef(1);
  const selectedRef = useRef<TextItem | null>(null);
  // Item deselected by an undo (e.g. undo of a + Region add) — a redo that
  // brings it back re-selects it, so its editor panel returns (batch 56).
  const lastSelectedRef = useRef<TextItem | null>(null);
  const modeRef = useRef<'sparse' | 'auto'>('sparse');
  const loadGuardRef = useRef(false);
  const pendingDetectRef = useRef(false);
  // True while the user is on the fit zoom; cleared by manual zoom in/out
  // so a resize never yanks their zoom back. The stage re-fits itself
  // when its column narrows (e.g. the editor panel opens) while fit.
  const fitRef = useRef(true);
  const historyRef = useRef<{ undo: HistorySnap[]; redo: HistorySnap[]; lastKey: string | null; lastTime: number }>({
    undo: [],
    redo: [],
    lastKey: null,
    lastTime: 0,
  });
  const stateRef = useRef<{
    name: string;
    W: number;
    H: number;
    src: HTMLCanvasElement | null;
    orig: ImageData | null;
    erased: ImageData | null;
    erasedKey: string | null;
    zoom: number;
    adding: boolean;
    busy: boolean;
    renderQueued: boolean;
    matchRun: number;
  }>({
    name: 'image',
    W: 0,
    H: 0,
    src: null,
    orig: null,
    erased: null,
    erasedKey: null,
    zoom: 1,
    adding: false,
    busy: false,
    renderQueued: false,
    matchRun: 0,
  });
  const suppressClickRef = useRef(false);
  const boxDragRef = useRef<{
    it: TextItem;
    start: { x: number; y: number };
    cx: number;
    cy: number;
    moved: boolean;
    id: number;
    dx0: number;
    dy0: number;
  } | null>(null);
  const regionDragRef = useRef<{ start: { x: number; y: number }; end: { x: number; y: number } | null } | null>(null);

  const [version, setVersion] = useState(0);
  const [hasImage, setHasImage] = useState(false);
  const [imageTick, setImageTick] = useState(0);
  const [status, setStatus] = useState('Waiting for an image…');
  const [progress, setProgress] = useState<number | null>(null);
  const [selected, setSelected] = useState<TextItem | null>(null);
  const [mode, setMode] = useState<'sparse' | 'auto'>('sparse');
  const [showBoxes, setShowBoxes] = useState(true);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fontFamilies, setFontFamilies] = useState<string[]>(() => getAll().map((f) => f.family));
  const [findQuery, setFindQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [filter, setFilter] = useState('');
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const st = stateRef.current;

  // ---------- candidates / fonts ----------
  const candidates = useCallback((): FontCandidate[] => {
    const a = getAvailable();
    return a.length ? a : getAll();
  }, []);

  useEffect(() => {
    setFontFamilies(candidates().map((f) => f.family));
    fontsReady().then(() => {
      setFontFamilies(candidates().map((f) => f.family));
      rematchUnedited();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- undo / redo ----------
  const updateHistoryButtons = useCallback(() => {
    setCanUndo(historyRef.current.undo.length > 0);
    setCanRedo(historyRef.current.redo.length > 0);
  }, []);

  const snapshot = useCallback((): HistorySnap => {
    return {
      items: [...itemsRef.current],
      vals: itemsRef.current.map((it) => ({
        it,
        newText: it.newText,
        edited: it.edited,
        style: it.style && { ...it.style },
      })),
    };
  }, []);

  const checkpoint = useCallback(
    (key: string | null = null) => {
      const now = Date.now();
      const h = historyRef.current;
      if (key && key === h.lastKey && now - h.lastTime < 1000) {
        h.lastTime = now;
        return;
      }
      h.undo.push(snapshot());
      if (h.undo.length > 200) h.undo.shift();
      h.redo = [];
      // New branch: the redo stack is gone, so a remembered deselected
      // item can never come back — forget it (batch 56).
      lastSelectedRef.current = null;
      h.lastKey = key;
      h.lastTime = now;
      updateHistoryButtons();
    },
    [snapshot, updateHistoryButtons],
  );

  const restore = useCallback(
    (snap: HistorySnap) => {
      const prevSel = selectedRef.current;
      itemsRef.current = snap.items;
      for (const v of snap.vals) {
        v.it.newText = v.newText;
        v.it.edited = v.edited;
        v.it.style = v.style && { ...v.style };
      }
      if (prevSel && itemsRef.current.includes(prevSel)) {
        // Selection survived the undo/redo — re-match it if its match was
        // cleared meanwhile, so its editor panel keeps its fields.
        if (!prevSel.match || !prevSel.style) ensureMatched(prevSel);
      } else if (prevSel) {
        // The selected item was removed (e.g. undo of a + Region add):
        // remember it so a redo that brings it back can re-select it.
        lastSelectedRef.current = prevSel;
        selectedRef.current = null;
        setSelected(null);
      } else if (lastSelectedRef.current) {
        const back = itemsRef.current.find((it) => it.id === lastSelectedRef.current!.id);
        if (back) {
          lastSelectedRef.current = null;
          selectedRef.current = back;
          setSelected(back);
          if (!back.match || !back.style) ensureMatched(back);
        }
      }
      bump();
      scheduleRender();
    },
    // NOTE: ensureMatched/scheduleRender are declared below this block; the
    // body only runs from event handlers, after the first render has
    // initialised them — same as the existing scheduleRender() call here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bump],
  );

  const undo = useCallback(() => {
    const h = historyRef.current;
    if (!h.undo.length) return;
    h.redo.push(snapshot());
    restore(h.undo.pop()!);
    h.lastKey = null;
    updateHistoryButtons();
    setStatus(`Undid the last change — ${plural(itemsRef.current.length, 'text line')} on the image.`);
  }, [restore, snapshot, updateHistoryButtons]);

  const redo = useCallback(() => {
    const h = historyRef.current;
    if (!h.redo.length) return;
    h.undo.push(snapshot());
    restore(h.redo.pop()!);
    h.lastKey = null;
    updateHistoryButtons();
    setStatus(`Redid the last change — ${plural(itemsRef.current.length, 'text line')} on the image.`);
  }, [restore, snapshot, updateHistoryButtons]);

  const clearHistory = useCallback(() => {
    historyRef.current = { undo: [], redo: [], lastKey: null, lastTime: 0 };
    updateHistoryButtons();
  }, [updateHistoryButtons]);

  // ---------- rendering ----------
  const drawText = useCallback((ctx: CanvasRenderingContext2D, it: TextItem) => {
    const s = it.style!;
    const text = it.newText;
    if (!text) return null;
    ctx.save();
    ctx.font = fontStr(s.family, s.weight, s.size, s.italic);
    setSpacing(ctx, s.letterSpacing);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = s.color;
    const m = measure(ctx, text);
    let x = it.match!.originX;
    if (s.align === 'right') x = it.ink!.x1 - m.right;
    else if (s.align === 'center') x = (it.ink!.x0 + it.ink!.x1) / 2 - (m.right - m.left) / 2;
    x += s.dx;
    const y = it.match!.baseline + s.dy;
    ctx.fillText(text, x, y);
    setSpacing(ctx, 0);
    ctx.restore();
    return { x0: x - m.left, x1: x + m.right, y0: y - m.asc, y1: y + m.desc };
  }, []);

  const render = useCallback(() => {
    const canvas = viewRef.current;
    if (!canvas || !st.orig) return;
    const vctx = canvas.getContext('2d')!;
    const edited = itemsRef.current.filter((it) => it.edited);
    const key = edited.map((it) => it.id).join(',');
    if (key !== st.erasedKey) {
      const data = new Uint8ClampedArray(st.orig.data);
      for (const it of edited) applyErase(it, st.orig, data);
      st.erased = new ImageData(data, st.W, st.H);
      st.erasedKey = key;
    }
    vctx.putImageData(st.erased!, 0, 0);
    for (const it of itemsRef.current) {
      it.drawn = it.edited ? drawText(vctx, it) : null;
    }
    bump();
  }, [bump, drawText, st]);

  const scheduleRender = useCallback(() => {
    if (st.renderQueued) return;
    st.renderQueued = true;
    requestAnimationFrame(() => {
      st.renderQueued = false;
      render();
    });
  }, [render, st]);

  // ---------- font matching ----------
  const resetStyle = useCallback((it: TextItem) => {
    const m = it.match!;
    it.style = {
      family: m.family,
      weight: m.weight,
      italic: m.italic,
      size: round(m.size),
      letterSpacing: m.letterSpacing,
      color: toHex(it.color!),
      align: it.autoAlign || 'left',
      dx: 0,
      dy: 0,
    };
  }, []);

  // Median size of the other lines (matched size, else the ink-height
  // estimate) — the cap for an empty region's fallback size, so a loosely
  // dragged box doesn't default to a 300px+ font (batch 56).
  const medianSize = useCallback((except?: TextItem): number | undefined => {
    const sizes = itemsRef.current
      .filter((o) => o !== except)
      .map((o) => o.match?.size ?? (o.ink ? (o.ink.y1 - o.ink.y0) / 0.72 : 0))
      .filter((s) => s > 0)
      .sort((a, b) => a - b);
    if (!sizes.length) return undefined;
    const mid = Math.floor(sizes.length / 2);
    return sizes.length % 2 ? sizes[mid] : (sizes[mid - 1] + sizes[mid]) / 2;
  }, []);

  const ensureMatched = useCallback(
    (it: TextItem) => {
      if (!it.match) it.match = fontMatch(it as any, candidates(), { capSize: medianSize(it) });
      if (!it.style) resetStyle(it);
    },
    [candidates, medianSize, resetStyle],
  );

  const backgroundMatch = useCallback(async () => {
    await fontsReady();
    const run = ++st.matchRun;
    for (const it of itemsRef.current) {
      if (run !== st.matchRun) return; // superseded (new image, new fonts)
      if (!it.match) ensureMatched(it);
      await nextTick();
    }
    bump();
  }, [bump, ensureMatched, st]);

  const rematchUnedited = useCallback(() => {
    for (const it of itemsRef.current)
      if (!it.edited) {
        it.match = null;
        it.style = null;
      }
    // Re-match the selected line right away so its editor panel never
    // vanishes while the background pass works through the rest.
    const sel = selectedRef.current;
    if (sel && !sel.edited) ensureMatched(sel);
    bump();
    backgroundMatch();
  }, [backgroundMatch, bump, ensureMatched]);

  // ---------- loading ----------
  const loadFile = useCallback(
    async (file: File | undefined | null) => {
      if (!file || !file.type.startsWith('image/')) return;
      if (st.busy || loadGuardRef.current) return;
      loadGuardRef.current = true;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
      } catch {
        setStatus('Could not read that image.');
        loadGuardRef.current = false;
        return;
      }
      try {
        st.name = (file.name || 'screenshot').replace(/\.[^.]+$/, '') || 'screenshot';
        const W = img.naturalWidth;
        const H = img.naturalHeight;
        st.W = W;
        st.H = H;
        const src = document.createElement('canvas');
        src.width = W;
        src.height = H;
        const sctx = src.getContext('2d', { willReadFrequently: true })!;
        sctx.drawImage(img, 0, 0);
        st.src = src;
        st.orig = sctx.getImageData(0, 0, W, H);
        st.erased = null;
        st.erasedKey = null;
        itemsRef.current = [];
        selectedRef.current = null;
        setSelected(null);
        clearHistory();
        // The visible canvas only mounts once hasImage is true, so it is
        // sized + drawn in the mount effect below — never touch viewRef here
        // (it is null on first load and the crash used to brick the guard).
        pendingDetectRef.current = true;
        setHasImage(true);
        setImageTick((t) => t + 1);
        bump();
      } catch (err: any) {
        console.error(err);
        setStatus(`Could not load that image: ${err.message || err}`);
      } finally {
        loadGuardRef.current = false;
        URL.revokeObjectURL(url);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bump, clearHistory],
  );

  const addFonts = useCallback(
    async (files: File[]) => {
      const fonts = files.filter((f) => isFontFile(f));
      if (!fonts.length) return;
      const added: string[] = [];
      for (const f of fonts) {
        try {
          const r = await addFontFile(f);
          added.push(`${r.family} ${r.weight}${r.italic ? ' italic' : ''}`);
        } catch (err: any) {
          console.error(err);
          setStatus(`Couldn't load font "${f.name}": ${err.message || err}`);
          return;
        }
      }
      setFontFamilies(candidates().map((f) => f.family));
      const n = itemsRef.current.filter((it) => !it.edited).length;
      setStatus(
        `Added ${added.join(', ')}.${n ? ` Re-matching ${plural(n, 'unedited line')}. Use "Re-match font" for lines you already edited.` : ''}`,
      );
      await fontsReady();
      rematchUnedited();
    },
    [candidates, rematchUnedited],
  );

  // ---------- detection ----------
  const makeItem = useCallback((line: OcrLine): TextItem => {
    const it: TextItem = {
      id: nextIdRef.current++,
      x0: line.x0,
      y0: line.y0,
      x1: line.x1,
      y1: line.y1,
      text: line.text,
      conf: line.conf,
      newText: line.text,
      words: line.words || [],
      edited: false,
      match: null,
      style: null,
      drawn: null,
    };
    analyze(it, st.orig!);
    return it;
  }, []);

  const runOCR = useCallback(
    async (
      rect: { x: number; y: number; w: number; h: number },
      opts: { psm?: number; passes?: ('normal' | 'region')[]; regionMode?: boolean; onProgress?: (p: number) => void },
    ): Promise<OcrLine[]> => {
      const words: OcrWord[] = await detect(st.src!, rect, opts);
      for (const w of words) w.color = colors(w, st.orig!).color;
      return groupLines(words);
    },
    [st],
  );

  const detectAll = useCallback(async () => {
    st.busy = true;
    setBusy(true);
    setStatus('Loading OCR engine…');
    setProgress(0);
    try {
      // The loader reports its phases (core / language data) through this
      // callback, and gives up after a timeout instead of hanging forever.
      await warmUp((msg) => setStatus(msg));
      setStatus('Detecting text…');
      const psm = modeRef.current === 'auto' ? 3 : 11;
      const lines = await runOCR({ x: 0, y: 0, w: st.W, h: st.H }, { psm, onProgress: setProgress });
      itemsRef.current = lines.map(makeItem);
      bump();
      setStatus(
        itemsRef.current.length
          ? `Found ${plural(itemsRef.current.length, 'text line')}. Click one to edit it. Use "+ Region" for anything that was missed.`
          : 'No text detected. Use "+ Region" to drag a box around the text.',
      );
      backgroundMatch();
    } catch (err: any) {
      console.error(err);
      setStatus(`Detection failed: ${String(err.message || err).replace(/\.+$/, '')}. Check your internet connection (the OCR engine loads from a CDN).`);
    } finally {
      setProgress(null);
      st.busy = false;
      setBusy(false);
    }
  }, [backgroundMatch, bump, makeItem, runOCR, st]);

  const detectRegion = useCallback(
    async (rect: { x: number; y: number; w: number; h: number }) => {
      st.busy = true;
      setBusy(true);
      setStatus('Reading the selected region…');
      setProgress(0);
      try {
        let lines = await runOCR(rect, { psm: 6, regionMode: true, onProgress: setProgress });
        if (!lines.length)
          lines = [{ x0: rect.x, y0: rect.y, x1: rect.x + rect.w, y1: rect.y + rect.h, text: '', conf: 0, words: [] }];
        const fresh = lines.map(makeItem);
        checkpoint();
        // Replace any existing items this region covers.
        itemsRef.current = itemsRef.current.filter((it) => !fresh.some((f) => overlapRatio(f, it) > 0.5));
        itemsRef.current.push(...fresh);
        itemsRef.current.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
        st.erasedKey = null;
        bump();
        setStatus(fresh[0].text ? `Added ${plural(fresh.length, 'line')}.` : 'No text recognized there; added an empty box you can type into.');
        select(fresh[0]);
        scheduleRender();
      } catch (err: any) {
        console.error(err);
        setStatus(`Region detection failed: ${err.message || err}`);
      } finally {
        setProgress(null);
        st.busy = false;
        setBusy(false);
      }
    },
    [bump, checkpoint, makeItem, runOCR, scheduleRender, st],
  );

  // ---------- selection & editor ----------
  const select = useCallback(
    async (it: TextItem) => {
      selectedRef.current = it;
      setSelected(it);
      if (!it.match) await fontsReady();
      ensureMatched(it);
      bump();
      textInputRef.current?.focus();
    },
    [bump, ensureMatched],
  );

  const deselect = useCallback(() => {
    selectedRef.current = null;
    setSelected(null);
  }, []);

  // Applies a change to the selected item. `kind` groups rapid edits into one undo step.
  const edit = useCallback(
    (mutator: (it: TextItem, s: TextStyle) => void, kind: string | null = null) => {
      const it = selectedRef.current;
      if (!it) return;
      ensureMatched(it);
      checkpoint(kind && `${it.id}:${kind}`);
      mutator(it, it.style!);
      it.edited = true;
      bump();
      scheduleRender();
    },
    [bump, checkpoint, ensureMatched, scheduleRender],
  );

  const nudge = useCallback(
    (dx: number, dy: number) => {
      edit((it, s) => {
        s.dx = round(s.dx + dx);
        s.dy = round(s.dy + dy);
      }, 'nudge');
    },
    [edit],
  );

  // ---------- find & replace ----------
  const findRe = useCallback(() => {
    return new RegExp(escapeRe(findQuery), matchCase ? 'g' : 'gi');
  }, [findQuery, matchCase]);

  const findMatches = useCallback((): { total: number; lines: number; ids: Set<number> } => {
    let total = 0;
    let lines = 0;
    const ids = new Set<number>();
    if (findQuery) {
      for (const it of itemsRef.current) {
        const n = (it.newText.match(findRe()) || []).length;
        if (n) {
          total += n;
          lines++;
          ids.add(it.id);
        }
      }
    }
    return { total, lines, ids };
  }, [findQuery, findRe]);

  const replaceAll = useCallback(async () => {
    if (!findQuery) return;
    const targets = itemsRef.current.filter((it) => findRe().test(it.newText));
    if (!targets.length) return;
    await fontsReady();
    checkpoint();
    let total = 0;
    for (const [i, it] of targets.entries()) {
      if (!it.match) {
        setStatus(`Matching fonts… ${i + 1}/${targets.length}`);
        await nextTick();
      }
      ensureMatched(it);
      total += (it.newText.match(findRe()) || []).length;
      it.newText = it.newText.replace(findRe(), () => replaceText);
      it.edited = true;
    }
    bump();
    scheduleRender();
    setStatus(`Replaced ${plural(total, 'occurrence')} in ${plural(targets.length, 'line')}.`);
  }, [bump, checkpoint, ensureMatched, findQuery, findRe, replaceText, scheduleRender]);

  // ---------- compare / zoom ----------
  const showOriginal = useCallback(() => {
    const canvas = viewRef.current;
    if (canvas && st.orig) canvas.getContext('2d')!.putImageData(st.orig, 0, 0);
  }, [st]);

  const applyZoom = useCallback(() => {
    if (stageRef.current) stageRef.current.style.width = `${Math.max(1, st.W * st.zoom)}px`;
  }, [st]);

  const fitZoom = useCallback(() => {
    const wrap = stageWrapRef.current;
    if (!wrap || !st.W) return;
    // clientWidth/clientHeight, NOT getBoundingClientRect: the rect
    // includes the wrap's 1px border, so it overstates the space by 2px
    // and the canvas overflows by exactly that on width-limited (mobile)
    // layouts — a visible horizontal scrollbar.
    const avW = Math.max(100, wrap.clientWidth - 48);
    const avH = Math.max(100, wrap.clientHeight - 48);
    st.zoom = Math.min(1, avW / st.W, avH / st.H);
    fitRef.current = true;
    applyZoom();
  }, [applyZoom, st]);

  // Size + draw the visible canvas once it has mounted (it only exists
  // after hasImage is true), then run OCR for the freshly loaded image.
  // NOTE: this effect must stay AFTER detectAll/fitZoom are defined —
  // its dependency array is evaluated at render time, so referencing them
  // any earlier throws a TDZ error and kills hydration.
  useEffect(() => {
    if (!hasImage || !st.src || !st.orig) return;
    const canvas = viewRef.current;
    if (!canvas) return;
    canvas.width = st.W;
    canvas.height = st.H;
    canvas.getContext('2d')!.putImageData(st.orig, 0, 0);
    fitZoom();
    if (pendingDetectRef.current) {
      pendingDetectRef.current = false;
      detectAll();
    }
  }, [hasImage, imageTick, detectAll, fitZoom, st]);

  // Re-fit when the stage column narrows while on the fit zoom — opening
  // the editor panel shrinks the stage, and without this the canvas keeps
  // its old width and a horizontal scrollbar appears (seen live).
  // Only width changes re-fit, so a height change can't loop.
  useEffect(() => {
    const wrap = stageWrapRef.current;
    if (!wrap || typeof ResizeObserver === 'undefined') return;
    let lastW = wrap.getBoundingClientRect().width;
    const ro = new ResizeObserver(() => {
      const w = wrap.getBoundingClientRect().width;
      if (w !== lastW) {
        lastW = w;
        if (fitRef.current) fitZoom();
      }
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [fitZoom]);

  // ---------- input sources ----------
  // Paste after an image is loaded (DropZone owns paste before that).
  useEffect(() => {
    if (!hasImage) return;
    const onPaste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith('image/'));
      if (file) {
        e.preventDefault();
        loadFile(file);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [hasImage, loadFile]);

  // Keyboard shortcuts (same as the repo's).
  useEffect(() => {
    const isTyping = (el: Element | null) =>
      !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
    const ARROWS: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const onKey = (e: KeyboardEvent) => {
      const active = document.activeElement;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const ownsUndo = !isTyping(active) || active === textInputRef.current;
      if (mod && key === 'z' && ownsUndo && st.orig) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && key === 'y' && ownsUndo && st.orig) {
        e.preventDefault();
        redo();
      } else if (mod && key === 'c' && !isTyping(active) && !String(window.getSelection())) {
        if (st.orig) {
          e.preventDefault();
          copyImage();
        }
      } else if (ARROWS[e.key] && selectedRef.current && (e.altKey || !isTyping(active))) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        nudge(ARROWS[e.key][0] * step, ARROWS[e.key][1] * step);
      } else if (e.key === 'Escape' && !isTyping(active)) {
        deselect();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deselect, nudge, redo, undo]);

  // Start downloading the OCR engine early so the first detection is faster.
  useEffect(() => {
    const t = setTimeout(() => warmUp().catch(() => {}), 500);
    return () => clearTimeout(t);
  }, []);

  // ---------- export ----------
  const pngBlob = useCallback(() => {
    return new Promise<Blob | null>((resolve) => {
      render();
      viewRef.current!.toBlob(resolve, 'image/png');
    });
  }, [render]);

  const copyImage = useCallback(async () => {
    setStatus('Copying…');
    try {
      if (!navigator.clipboard || !window.ClipboardItem)
        throw new Error('your browser does not allow copying images here');
      // Passing a promise keeps Safari happy (the write must start inside the click).
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob() })]);
      setStatus('Copied the edited image. Paste it anywhere with Ctrl+V.');
    } catch (err: any) {
      setStatus(`Couldn't copy: ${err.message || err}. Use Download PNG instead.`);
    }
  }, [pngBlob]);

  const downloadPng = useCallback(async () => {
    const blob = await pngBlob();
    if (!blob) return;
    downloadBlob(blob, `${st.name}-edited.png`);
  }, [pngBlob, st]);

  const trySample = useCallback(async () => {
    try {
      const res = await fetch(SAMPLE_URL);
      if (!res.ok) throw new Error(`sample image missing (HTTP ${res.status})`);
      const blob = await res.blob();
      loadFile(new File([blob], 'sample.png', { type: 'image/png' }));
    } catch (err: any) {
      setStatus(`Could not load the sample image: ${err.message || err}`);
    }
  }, [loadFile]);

  // ---------- drag helpers ----------
  const toImageCoords = useCallback(
    (e: { clientX: number; clientY: number }) => {
      const r = viewRef.current!.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(st.W, ((e.clientX - r.left) / r.width) * st.W)),
        y: Math.max(0, Math.min(st.H, ((e.clientY - r.top) / r.height) * st.H)),
      };
    },
    [st],
  );

  const startBoxDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, it: TextItem) => {
      if (adding || e.button !== 0) return;
      e.stopPropagation();
      const d = {
        it,
        start: toImageCoords(e),
        cx: e.clientX,
        cy: e.clientY,
        moved: false,
        id: e.pointerId,
        dx0: 0,
        dy0: 0,
      };
      boxDragRef.current = d;
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    },
    [adding, toImageCoords],
  );

  const moveBoxDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const d = boxDragRef.current;
      if (!d || e.pointerId !== d.id) return;
      if (!d.moved) {
        if (Math.hypot(e.clientX - d.cx, e.clientY - d.cy) < 4) return;
        d.moved = true;
        ensureMatched(d.it);
        if (selectedRef.current !== d.it) {
          selectedRef.current = d.it;
          setSelected(d.it);
        }
        checkpoint();
        d.dx0 = d.it.style!.dx;
        d.dy0 = d.it.style!.dy;
      }
      const p = toImageCoords(e);
      const s = d.it.style!;
      s.dx = Math.round((d.dx0 + p.x - d.start.x) * 2) / 2;
      s.dy = Math.round((d.dy0 + p.y - d.start.y) * 2) / 2;
      d.it.edited = true;
      bump();
      scheduleRender();
    },
    [bump, checkpoint, ensureMatched, scheduleRender, toImageCoords],
  );

  const endBoxDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const d = boxDragRef.current;
    if (!d || e.pointerId !== d.id) return;
    if (d.moved) {
      suppressClickRef.current = true;
      textInputRef.current?.blur(); // so plain arrow keys fine-tune the position next
    }
    boxDragRef.current = null;
  }, []);

  const onBoxClick = useCallback(
    (e: React.MouseEvent, it: TextItem) => {
      e.stopPropagation();
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        return;
      }
      select(it);
    },
    [select],
  );

  // Region-tool drag on the stage.
  const onStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!adding || st.busy) return;
      e.preventDefault();
      regionDragRef.current = { start: toImageCoords(e), end: null };
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
      bump();
    },
    [adding, bump, st, toImageCoords],
  );

  const onStagePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const d = regionDragRef.current;
      if (!d) return;
      d.end = toImageCoords(e);
      bump();
    },
    [bump, toImageCoords],
  );

  const onStagePointerUp = useCallback(() => {
    const d = regionDragRef.current;
    regionDragRef.current = null;
    if (!d || !d.end) return;
    const x0 = Math.floor(Math.min(d.start.x, d.end.x));
    const y0 = Math.floor(Math.min(d.start.y, d.end.y));
    const x1 = Math.ceil(Math.max(d.start.x, d.end.x));
    const y1 = Math.ceil(Math.max(d.start.y, d.end.y));
    if (x1 - x0 < 4 || y1 - y0 < 4) return;
    setAdding(false);
    st.adding = false;
    detectRegion({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  }, [detectRegion, st]);

  // ---------- derived render data ----------
  const items = itemsRef.current;
  const find = findMatches();
  const selStyle = selected?.style || null;
  const q = filter.trim().toLowerCase();
  const visibleItems = items.filter((it) => {
    if (!q) return true;
    const label =
      it.edited && it.newText !== it.text ? `${it.text} → ${it.newText || '(erased)'}` : it.text || '(empty box)';
    return label.toLowerCase().includes(q);
  });
  const regionRect = regionDragRef.current?.end
    ? {
        x0: Math.min(regionDragRef.current.start.x, regionDragRef.current.end.x),
        y0: Math.min(regionDragRef.current.start.y, regionDragRef.current.end.y),
        x1: Math.max(regionDragRef.current.start.x, regionDragRef.current.end.x),
        y1: Math.max(regionDragRef.current.start.y, regionDragRef.current.end.y),
      }
    : null;

  const boxStyleFor = (it: TextItem): React.CSSProperties => {
    const s = it.style;
    const r = it.drawn
      ? {
          x0: Math.min(it.drawn.x0, it.x0 + (s ? s.dx : 0)),
          y0: Math.min(it.drawn.y0, it.y0 + (s ? s.dy : 0)),
          x1: it.drawn.x1,
          y1: Math.max(it.drawn.y1, it.y1 + (s ? s.dy : 0)),
        }
      : it;
    const pad = 2;
    return {
      left: `${((r.x0 - pad) / st.W) * 100}%`,
      top: `${((r.y0 - pad) / st.H) * 100}%`,
      width: `${((r.x1 - r.x0 + 2 * pad) / st.W) * 100}%`,
      height: `${((r.y1 - r.y0 + 2 * pad) / st.H) * 100}%`,
    };
  };

  const itemLabel = (it: TextItem) =>
    it.edited && it.newText !== it.text ? `${it.text} → ${it.newText || '(erased)'}` : it.text || '(empty box)';

  // Test handle (same idea as the repo's window.__app).
  useEffect(() => {
    (window as any).__screenshotEditor = {
      get items() {
        return itemsRef.current;
      },
      get selected() {
        return selectedRef.current;
      },
      loadFile,
      select,
      render,
      undo,
      redo,
      addFonts,
    };
  }, [loadFile, select, render, undo, redo, addFonts]);

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar — grouped by intent (upload+detect | region+font | undo/redo |
          view | zoom | reset+copy | download), one primary CTA at a time. */}
      <div className="flex flex-nowrap items-center gap-x-3 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0">
        <span className="flex shrink-0 items-center gap-2">
          <button
            className={(hasImage ? BTN : BTN_PRIMARY) + ' whitespace-nowrap'}
            onClick={() => fileInputRef.current?.click()}
            title="Upload an image"
          >
            Upload image
          </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            loadFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <select
          className={INPUT}
          style={{ width: 'auto' }}
          value={mode}
          aria-label="Detection mode"
          onChange={(e) => {
            const m = e.target.value as 'sparse' | 'auto';
            modeRef.current = m;
            setMode(m);
            if (st.orig && !st.busy) {
              st.erasedKey = null;
              selectedRef.current = null;
              setSelected(null);
              clearHistory();
              viewRef.current!.getContext('2d')!.putImageData(st.orig, 0, 0);
              detectAll();
            }
          }}
          title="Detection mode"
        >
          <option value="sparse">Screenshot / UI</option>
          <option value="auto">Document / paragraphs</option>
        </select>
        </span>
        <span className="flex shrink-0 items-center gap-2">
        <button
          className={`${BTN} ${adding ? '!border-[var(--accent)] bg-[var(--accent-soft)]' : ''}`}
          disabled={!hasImage || busy}
          onClick={() => {
            const next = !adding;
            setAdding(next);
            st.adding = next;
            if (next) setStatus('Drag a box around the text you want to edit.');
          }}
          title="Drag a box around text that wasn't detected"
        >
          + Region
        </button>
        <button
          className={BTN}
          onClick={() => fontInputRef.current?.click()}
          title="Upload .ttf / .otf / .woff fonts to match, e.g. SF Pro for Mac and iPhone screenshots. You can also drop font files on the page."
        >
          + Font
        </button>
        <input
          ref={fontInputRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          multiple
          hidden
          onChange={(e) => {
            addFonts([...(e.target.files || [])]);
            e.target.value = '';
          }}
        />
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <button className={BTN_ICON} disabled={!canUndo} onClick={undo} title="Undo (Ctrl+Z)" aria-label="Undo (Ctrl+Z)">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 7v6h6" />
              <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
            </svg>
          </button>
          <button className={BTN_ICON} disabled={!canRedo} onClick={redo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo (Ctrl+Shift+Z)">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 7v6h-6" />
              <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
            </svg>
          </button>
        </span>
        <span className="flex shrink-0 items-center gap-2">
        <label className="inline-flex items-center gap-1.5 text-sm cursor-pointer">
          <input type="checkbox" className="accent-[var(--accent)]" checked={showBoxes} onChange={(e) => setShowBoxes(e.target.checked)} /> Boxes
        </label>
        <button
          className={BTN}
          disabled={!hasImage}
          onPointerDown={showOriginal}
          onPointerUp={scheduleRender}
          onPointerLeave={scheduleRender}
          onPointerCancel={scheduleRender}
          title="Hold to view the original"
        >
          Hold to compare
        </button>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <button className={BTN_ICON} onClick={() => { fitRef.current = false; st.zoom = Math.max(0.05, st.zoom / 1.25); applyZoom(); }} title="Zoom out" aria-label="Zoom out">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M5 12h14" />
            </svg>
          </button>
          <button className={BTN_ICON} onClick={fitZoom} title="Fit to screen" aria-label="Fit to screen">
            Fit
          </button>
          <button className={BTN_ICON} onClick={() => { fitRef.current = false; st.zoom = Math.min(8, st.zoom * 1.25); applyZoom(); }} title="Zoom in" aria-label="Zoom in">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
          </button>
        </span>
        <span className="flex shrink-0 items-center gap-2">
        <button
          className={BTN}
          disabled={!hasImage}
          onClick={() => {
            checkpoint();
            for (const it of itemsRef.current) {
              it.newText = it.text;
              it.edited = false;
              if (it.match) resetStyle(it);
            }
            bump();
            scheduleRender();
          }}
        >
          Reset all
        </button>
        <button className={BTN} disabled={!hasImage} onClick={copyImage} title="Copy the edited image to the clipboard (Ctrl+C)">
          Copy
        </button>
        </span>
        <span className="flex shrink-0 items-center gap-2 order-first lg:order-none">
          <button className={BTN_PRIMARY} disabled={!hasImage} onClick={downloadPng}>
            Download PNG
          </button>
        </span>
      </div>

      <div className="flex flex-col lg:flex-row gap-3 items-start">
        {/* Stage */}
        <div
          ref={stageWrapRef}
          className="flex-1 w-full overflow-auto border border-[#e6e7ea] dark:border-[#323238] bg-[#f4f4f5] dark:bg-[#161618] rounded-xl relative p-6 min-h-[45vh]"
          onDragEnter={(e) => e.preventDefault()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const files = [...e.dataTransfer.files];
            if (files.some((f) => isFontFile(f))) addFonts(files);
            const img = files.find((f) => f.type.startsWith('image/'));
            if (img) loadFile(img);
          }}
        >
          {!hasImage ? (
            <div>
              <DropZone
                accept="image/*"
                label="Drop an image, paste a screenshot (Ctrl+V), or click Upload"
                files={[]}
                onFiles={(files) => loadFile(files[0])}
              />
              <div className="text-center mt-2">
                <button className="accent-text font-medium underline underline-offset-2 text-sm bg-none border-none cursor-pointer" onClick={trySample}>
                  No screenshot handy? Try a sample
                </button>
              </div>
            </div>
          ) : (
            <div
              ref={stageRef}
              className={`relative mx-auto leading-none ring-1 ring-black/10 dark:ring-white/10 ${adding ? 'cursor-crosshair' : ''}`}
              style={{ width: `${Math.max(1, st.W * st.zoom)}px` }}
              onPointerDown={onStagePointerDown}
              onPointerMove={onStagePointerMove}
              onPointerUp={onStagePointerUp}
            >
              <canvas ref={viewRef} className="w-full h-auto block" />
              <div
                className="absolute inset-0"
                onClick={() => {
                  if (!adding) deselect();
                }}
              >
                {showBoxes &&
                  items.map((it) => {
                    const cls = [
                      'absolute border rounded-[2px] cursor-pointer',
                      it.edited
                        ? 'border-transparent bg-transparent hover:border-green-600/70 hover:bg-green-600/5'
                        : 'border-[color-mix(in_srgb,var(--accent)_55%,transparent)] bg-[color-mix(in_srgb,var(--accent)_6%,transparent)] hover:bg-[color-mix(in_srgb,var(--accent)_16%,transparent)]',
                      it === selected ? '!border-2 !border-[var(--accent)] bg-transparent cursor-move' : '',
                      find.ids.has(it.id) ? '!border-2 !border-amber-500 bg-amber-500/10' : '',
                    ].join(' ');
                    return (
                      <div
                        key={it.id}
                        title={it.text}
                        className={cls}
                        style={{ ...boxStyleFor(it), touchAction: 'none' }}
                        onPointerDown={(e) => startBoxDrag(e, it)}
                        onPointerMove={moveBoxDrag}
                        onPointerUp={endBoxDrag}
                        onPointerCancel={endBoxDrag}
                        onClick={(e) => onBoxClick(e, it)}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          select(it).then(() => textInputRef.current?.select());
                        }}
                      />
                    );
                  })}
                {regionRect && (
                  <div
                    className="absolute border-[1.5px] border-dashed border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] pointer-events-none"
                    style={{
                      left: `${(regionRect.x0 / st.W) * 100}%`,
                      top: `${(regionRect.y0 / st.H) * 100}%`,
                      width: `${((regionRect.x1 - regionRect.x0) / st.W) * 100}%`,
                      height: `${((regionRect.y1 - regionRect.y0) / st.H) * 100}%`,
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Side panel */}
        <aside className="w-full lg:w-[360px] shrink-0 bg-white dark:bg-[#1b1b1e] border border-[#e6e7ea] dark:border-[#323238] rounded-xl flex flex-col min-h-0 lg:max-h-[80vh]">
          <div className="px-4 pt-3 pb-2 text-[13px] leading-snug text-[#71717a] dark:text-[#9a9aa0]">{status}</div>
          {progress !== null && (
            <div className="h-[3px] mx-4 mb-2 bg-[#e6e7ea] dark:bg-[#323238] rounded overflow-hidden">
              <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          )}

          {selected && selStyle && (
            <div className="px-4 py-3 border-t border-[#e6e7ea] dark:border-[#323238] flex flex-col gap-3">
              <div>
                <div className={LABEL}>
                  Original{' '}
                  <span className="text-[#71717a] dark:text-[#9a9aa0]">
                    {selected.text ? `· ${Math.round(selected.conf)}% confident` : ''}
                  </span>
                </div>
                <div className="text-[13px] px-2 py-2 border border-[#e6e7ea] dark:border-[#323238] bg-[#f6f6f7] dark:bg-[#161618] rounded-lg break-words mt-1">
                  {selected.text || '(nothing recognized)'}
                </div>
              </div>
              <div>
                <label className={LABEL} htmlFor="pte-text">
                  New text
                </label>
                <input
                  id="pte-text"
                  ref={textInputRef}
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  className={INPUT}
                  value={selected.newText}
                  onChange={(e) => edit((it) => { it.newText = e.target.value; }, 'text')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Tab') {
                      e.preventDefault();
                      const i = itemsRef.current.indexOf(selected);
                      const next =
                        itemsRef.current[(i + (e.shiftKey ? -1 : 1) + itemsRef.current.length) % itemsRef.current.length];
                      if (next) select(next);
                    } else if (e.key === 'Escape') {
                      deselect();
                      textInputRef.current?.blur();
                    }
                  }}
                />
              </div>
              <div className="flex gap-2">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <label className={LABEL}>
                    Font{' '}
                    <span className="text-[#71717a] dark:text-[#9a9aa0]">
                      {selected.text ? `· auto-matched ${Math.round((selected.match?.iou || 0) * 100)}%` : ''}
                    </span>
                  </label>
                  <select
                    className={INPUT}
                    value={selStyle.family}
                    onChange={(e) => edit((it, s) => { s.family = e.target.value; })}
                  >
                    {fontFamilies.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                    {!fontFamilies.includes(selStyle.family) && <option value={selStyle.family}>{selStyle.family}</option>}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className={LABEL}>Weight</label>
                  <select
                    className={INPUT}
                    value={String(selStyle.weight)}
                    onChange={(e) => edit((it, s) => { s.weight = +e.target.value; })}
                  >
                    {[300, 400, 500, 600, 700, 800].map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                    {![300, 400, 500, 600, 700, 800].includes(selStyle.weight) && (
                      <option value={selStyle.weight}>{selStyle.weight}</option>
                    )}
                  </select>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <label className={LABEL}>Size (px)</label>
                  <input
                    type="number"
                    step="0.25"
                    min="1"
                    className={INPUT}
                    value={round(selStyle.size)}
                    onChange={(e) => edit((it, s) => { const v = +e.target.value; if (v > 0) s.size = v; }, 'size')}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={LABEL}>Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      className="w-12 h-11 p-0.5 rounded-lg border border-[#e6e7ea] dark:border-[#323238] bg-white dark:bg-[#212124]"
                      value={selStyle.color}
                      onChange={(e) => edit((it, s) => { s.color = e.target.value; }, 'color')}
                    />
                    <span className="text-[13px] tabular-nums text-[#71717a] dark:text-[#9a9aa0]">{selStyle.color.toUpperCase()}</span>
                  </div>
                </div>
              </div>
              {/* Advanced: progressive disclosure — the fine-tuning controls most
                  edits never need, kept out of the way until asked for. */}
              <details className="rounded-lg border border-[#e6e7ea] dark:border-[#323238]">
                <summary className="px-3 py-2 text-sm font-semibold cursor-pointer select-none tracking-tight">Advanced</summary>
                <div className="px-3 pb-3 flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <label className={LABEL}>Spacing</label>
                    <input
                      type="number"
                      step="0.05"
                      className={INPUT}
                      disabled={!hasLetterSpacing}
                      value={round(selStyle.letterSpacing)}
                      onChange={(e) => edit((it, s) => { s.letterSpacing = +e.target.value || 0; }, 'spacing')}
                    />
                  </div>
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className={LABEL}>Align</span>
                    <div className="flex">
                      {(['left', 'center', 'right'] as const).map((a, i) => (
                        <button
                          key={a}
                          className={`flex-1 whitespace-nowrap text-xs px-2 py-2 min-h-11 border border-[#e6e7ea] dark:border-[#323238] bg-white dark:bg-[#212124] ${
                            i === 0 ? 'rounded-l-lg' : ''
                          } ${i === 2 ? 'rounded-r-lg' : ''} ${i > 0 ? 'border-l-0' : ''} ${
                            selStyle.align === a ? 'bg-[var(--accent-soft)] !border-[var(--accent)] accent-text' : ''
                          }`}
                          onClick={() => edit((it, s) => { s.align = a; })}
                        >
                          {a[0].toUpperCase() + a.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex flex-col gap-1 flex-1 min-w-0">
                      <label className={LABEL}>Nudge X</label>
                      <input
                        type="number"
                        step="0.5"
                        className={INPUT}
                        value={round(selStyle.dx)}
                        onChange={(e) => edit((it, s) => { s.dx = +e.target.value || 0; }, 'move')}
                      />
                    </div>
                    <div className="flex flex-col gap-1 flex-1 min-w-0">
                      <label className={LABEL}>Nudge Y</label>
                      <input
                        type="number"
                        step="0.5"
                        className={INPUT}
                        value={round(selStyle.dy)}
                        onChange={(e) => edit((it, s) => { s.dy = +e.target.value || 0; }, 'move')}
                      />
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      className="accent-[var(--accent)]"
                      checked={selStyle.italic}
                      onChange={(e) => edit((it, s) => { s.italic = e.target.checked; })}
                    />{' '}
                    Italic
                  </label>
                </div>
              </details>
              <div className="flex gap-2">
                <button
                  className={`${BTN} flex-1 !px-1`}
                  onClick={async () => {
                    const it = selectedRef.current;
                    if (!it) return;
                    await fontsReady();
                    checkpoint();
                    const keepColor = it.style && it.style.color;
                    it.match = fontMatch(it as any, candidates(), { capSize: medianSize(it) });
                    resetStyle(it);
                    if (keepColor) it.style.color = keepColor;
                    bump();
                    if (it.edited) scheduleRender();
                  }}
                >
                  Re-match font
                </button>
                <button
                  className={`${BTN} flex-1 !px-1`}
                  onClick={() => {
                    edit((it) => { it.newText = ''; });
                    if (textInputRef.current) textInputRef.current.value = '';
                  }}
                >
                  Erase text
                </button>
                <button
                  className={`${BTN} flex-1 !px-1`}
                  onClick={() => {
                    const it = selectedRef.current;
                    if (!it) return;
                    checkpoint();
                    it.newText = it.text;
                    it.edited = false;
                    resetStyle(it);
                    bump();
                    scheduleRender();
                  }}
                >
                  Reset
                </button>
              </div>
            </div>
          )}

          {hasImage && (
            <details className="border-t border-[#e6e7ea] dark:border-[#323238]">
              <summary className="px-4 py-2.5 font-semibold cursor-pointer select-none text-sm tracking-tight">Find &amp; replace</summary>
              <div className="px-4 pb-3 flex flex-col gap-2">
                <input
                  type="text"
                  placeholder="Find"
                  autoComplete="off"
                  spellCheck={false}
                  className={INPUT}
                  value={findQuery}
                  onChange={(e) => setFindQuery(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Replace with"
                  autoComplete="off"
                  spellCheck={false}
                  className={INPUT}
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') replaceAll();
                  }}
                />
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-sm cursor-pointer">
                    <input type="checkbox" className="accent-[var(--accent)]" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} /> Match case
                  </label>
                  <span className="flex-1 text-xs text-[#71717a] dark:text-[#9a9aa0]">
                    {findQuery
                      ? find.total
                        ? `${plural(find.total, 'match')} in ${plural(find.lines, 'line')}`
                        : 'No matches'
                      : ''}
                  </span>
                  <button className={BTN_PRIMARY} disabled={!find.total || busy} onClick={replaceAll}>
                    Replace all
                  </button>
                </div>
              </div>
            </details>
          )}

          <div className="flex items-center gap-2 px-4 py-2.5 font-semibold text-sm tracking-tight">
            <span className="whitespace-nowrap">Detected text</span>
            <input
              type="search"
              placeholder="Filter…"
              className={INPUT}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <ul className="list-none m-0 px-2 pb-4 overflow-auto flex-1">
            {visibleItems.map((it) => (
              <li
                key={it.id}
                className={`px-2 py-2 rounded-lg cursor-pointer flex gap-2 items-baseline whitespace-nowrap overflow-hidden text-ellipsis text-sm hover:bg-[#f6f6f7] dark:hover:bg-[#222225] ${
                  it === selected ? 'bg-[var(--accent-soft)]' : ''
                }`}
                onClick={() => select(it)}
              >
                <span className={`w-[7px] h-[7px] rounded-full shrink-0 ${it.edited ? 'bg-green-600' : 'bg-[#d4d4d8] dark:bg-[#323238]'}`} />
                <span className="overflow-hidden text-ellipsis">{itemLabel(it)}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <p className="text-xs text-[#71717a] dark:text-[#9a9aa0]">
        Shortcuts: Ctrl+V paste · Enter/Tab next line · Ctrl+Z undo · arrows nudge (Shift = 10px) · Ctrl+C copy. Font matching
        rebuilt from the photo-text-editor project (MIT).
      </p>
    </div>
  );
}
