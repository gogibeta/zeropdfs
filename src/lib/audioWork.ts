/**
 * audioWork.ts — shared DSP + codec loaders for the batch-4 AV fixes.
 *
 * Everything here runs 100% in the browser, on demand (lazy CDN loads only
 * when the tool that needs them runs). No new npm dependencies: the site
 * already bundles pdf-lib/jszip/etc; the small single-purpose codecs below
 * (UTIF.js, gifuct-js, gif.js, lamejs, pako) load from jsDelivr only when
 * a tool needs them, exactly like @ffmpeg/7z-wasm in lazyWasm.ts.
 *
 * Sources (all open libraries, same techniques as the best in-browser tools):
 * - Phase vocoder: Laroche & Dolson STFT phase propagation (pitch shift =
 *   time-stretch + resample; tempo = time-stretch only).
 * - LUFS: ITU-R BS.1770 K-weighting (48 kHz biquads) + 400 ms block gating.
 * - Key: Krumhansl-Schmuckler chroma correlation.
 * - GIF decode: gifuct-js (LZW + deinterlace + disposal compositing).
 * - GIF encode: gif.js (NeuQuant + LZW, worker via blob URL).
 * - MP3 encode: lamejs (LAME port).
 * - TIFF decode: UTIF.js (Photopea's decoder; pako for DEFLATE strips).
 */

/* ---------- UMD script loader (cached) ---------- */
const scriptCache = new Map<string, Promise<void>>();
export function loadScript(src: string): Promise<void> {
  const hit = scriptCache.get(src);
  if (hit) return hit;
  const p = new Promise<void>((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = src;
    sc.onload = () => resolve();
    sc.onerror = () => reject(new Error(`Could not load helper library (${src.split('/').pop()}). Check your connection and try again.`));
    document.head.appendChild(sc);
  });
  scriptCache.set(src, p);
  return p;
}

const esmImport = (u: string) => (new Function('u', 'return import(u)') as (u: string) => Promise<any>)(u);

/* ---------- FFT (iterative radix-2, in place) ---------- */
export function fft(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr;
      const ti = im[i]; im[i] = im[j]; im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cwr = 1, cwi = 0;
      for (let j = 0; j < len / 2; j++) {
        const ur = re[i + j], ui = im[i + j];
        const vr = re[i + j + len / 2] * cwr - im[i + j + len / 2] * cwi;
        const vi = re[i + j + len / 2] * cwi + im[i + j + len / 2] * cwr;
        re[i + j] = ur + vr; im[i + j] = ui + vi;
        re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi;
        const nwr = cwr * wr - cwi * wi;
        cwi = cwr * wi + cwi * wr;
        cwr = nwr;
      }
    }
  }
}

export function ifft(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 0; i < n; i++) im[i] = -im[i];
  fft(re, im);
  for (let i = 0; i < n; i++) { re[i] /= n; im[i] = -im[i] / n; }
}

function hannWindow(n: number): Float32Array {
  const w = new Float32Array(n);
  for (let i = 0; i < n; i++) w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
  return w;
}

/* ---------- Phase vocoder: time-stretch (factor > 1 = longer/slower) ---------- */
export function timeStretch(input: Float32Array, factor: number): Float32Array {
  if (!(factor > 0) || !Number.isFinite(factor)) throw new Error('Invalid stretch factor.');
  if (input.length < 16) return input.slice();
  const N = 2048;
  const Ha = 512;
  const Hs = Math.max(1, Math.round(Ha * factor));
  const win = hannWindow(N);
  const frames = Math.max(1, Math.ceil((input.length - N) / Ha) + 1);
  const outLen = Math.ceil(frames * Hs + N);
  const out = new Float32Array(outLen);
  const env = new Float32Array(outLen);
  const prevPhase = new Float32Array(N / 2 + 1);
  const synthPhase = new Float32Array(N / 2 + 1);
  const expected = new Float32Array(N / 2 + 1);
  for (let k = 0; k <= N / 2; k++) expected[k] = (2 * Math.PI * Ha * k) / N;
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const outRe = new Float32Array(N);
  const outIm = new Float32Array(N);
  for (let f = 0; f < frames; f++) {
    const start = f * Ha;
    for (let i = 0; i < N; i++) {
      const s = start + i < input.length ? input[start + i] : 0;
      re[i] = s * win[i]; im[i] = 0;
    }
    fft(re, im);
    outRe.fill(0); outIm.fill(0);
    for (let k = 0; k <= N / 2; k++) {
      const mag = Math.hypot(re[k], im[k]);
      const phase = Math.atan2(im[k], re[k]);
      let delta = phase - prevPhase[k] - expected[k];
      delta -= 2 * Math.PI * Math.round(delta / (2 * Math.PI));
      const trueFreq = (expected[k] + delta) / Ha; // radians per sample
      synthPhase[k] += trueFreq * Hs;
      outRe[k] = mag * Math.cos(synthPhase[k]);
      outIm[k] = mag * Math.sin(synthPhase[k]);
      prevPhase[k] = phase;
    }
    for (let k = 1; k < N / 2; k++) { outRe[N - k] = outRe[k]; outIm[N - k] = -outIm[k]; }
    ifft(outRe, outIm);
    const ostart = f * Hs;
    for (let i = 0; i < N; i++) {
      out[ostart + i] += outRe[i] * win[i];
      env[ostart + i] += win[i] * win[i];
    }
  }
  const targetLen = Math.min(outLen, Math.max(1, Math.round(input.length * factor)));
  const res = new Float32Array(targetLen);
  for (let i = 0; i < targetLen; i++) res[i] = env[i] > 1e-6 ? out[i] / env[i] : 0;
  return res;
}

/** Linear-interpolation resample by a factor (factor > 1 = faster/shorter). */
export function resampleLinear(input: Float32Array, factor: number): Float32Array {
  const outLen = Math.max(1, Math.round(input.length / factor));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * factor;
    const i0 = Math.floor(pos);
    const frac = pos - i0;
    const a = input[Math.min(i0, input.length - 1)];
    const b = input[Math.min(i0 + 1, input.length - 1)];
    out[i] = a + (b - a) * frac;
  }
  return out;
}

/**
 * Real pitch shift (semitones, -24..+24) with duration preserved:
 * phase-vocoder stretch by P (longer, same pitch), then resample by P
 * (shorter, pitch multiplied by P). Net: same length, pitch x P.
 * A 440 Hz tone shifted +12 semitones comes out at 880 Hz at the same length.
 * (The old code stretched by 1/P instead — duration came out x 1/P^2,
 * e.g. +4 semitones turned 5.0s into 3.15s.)
 */
export function pitchShift(input: Float32Array, semitones: number): Float32Array {
  const p = Math.pow(2, semitones / 12);
  const stretched = timeStretch(input, p);
  return resampleLinear(stretched, p);
}

/** Pitch-preserving tempo change: rate 2 = twice as fast, same pitch. */
export function tempoStretch(input: Float32Array, rate: number): Float32Array {
  return timeStretch(input, 1 / rate);
}

/* ---------- Spectrogram + waveform rendering ---------- */
const MAGMA_STOPS: [number, number, number][] = [
  [0, 0, 0], [59, 15, 79], [126, 30, 91], [196, 61, 61],
  [249, 142, 9], [252, 253, 191],
];

function magmaColor(t: number): string {
  const x = Math.max(0, Math.min(1, t)) * (MAGMA_STOPS.length - 1);
  const i = Math.min(MAGMA_STOPS.length - 2, Math.floor(x));
  const f = x - i;
  const a = MAGMA_STOPS[i], b = MAGMA_STOPS[i + 1];
  const r = Math.round(a[0] + (b[0] - a[0]) * f);
  const g = Math.round(a[1] + (b[1] - a[1]) * f);
  const bl = Math.round(a[2] + (b[2] - a[2]) * f);
  return `rgb(${r},${g},${bl})`;
}

/** STFT magnitude spectrogram (log-frequency axis, 40 Hz–Nyquist). */
export function renderSpectrogram(data: Float32Array, sampleRate: number, width = 960, height = 384): HTMLCanvasElement {
  const N = 1024;
  const hop = 512;
  const win = hannWindow(N);
  const frames = Math.max(1, Math.floor((data.length - N) / hop) + 1);
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, width, height);
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const colW = Math.max(1, width / frames);
  const fMin = 40, fMax = sampleRate / 2;
  for (let f = 0; f < frames; f++) {
    const start = f * hop;
    for (let i = 0; i < N; i++) { re[i] = (data[start + i] || 0) * win[i]; im[i] = 0; }
    fft(re, im);
    const x = Math.floor((f / frames) * width);
    for (let y = 0; y < height; y++) {
      // log-frequency row -> bin
      const frac = 1 - y / height;
      const freq = fMin * Math.pow(fMax / fMin, frac);
      const bin = Math.max(1, Math.min(N / 2 - 1, Math.round((freq * N) / sampleRate)));
      const mag = Math.hypot(re[bin], im[bin]) / (N / 4);
      const db = 20 * Math.log10(mag + 1e-6); // ~ -120..0
      const t = Math.max(0, Math.min(1, (db + 90) / 90));
      ctx.fillStyle = magmaColor(t);
      ctx.fillRect(x, y, Math.ceil(colW), 1);
    }
  }
  return canvas;
}

/** Min/max peak waveform. */
export function renderWaveform(data: Float32Array, width = 960, height = 200): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.moveTo(0, height / 2); ctx.lineTo(width, height / 2); ctx.stroke();
  ctx.strokeStyle = '#38bdf8';
  const per = Math.max(1, Math.floor(data.length / width));
  ctx.beginPath();
  for (let x = 0; x < width; x++) {
    let mn = 1, mx = -1;
    const start = x * per;
    for (let i = start; i < Math.min(data.length, start + per); i += Math.max(1, Math.floor(per / 32))) {
      const v = data[i];
      if (v < mn) mn = v;
      if (v > mx) mx = v;
    }
    const y1 = (1 - mx) * (height / 2);
    const y2 = (1 - mn) * (height / 2);
    ctx.moveTo(x + 0.5, y1); ctx.lineTo(x + 0.5, Math.max(y1 + 1, y2));
  }
  ctx.stroke();
  return canvas;
}

/* ---------- Audio file header inspection (true rate, not the AudioContext rate) ---------- */
export interface AudioFileInfo {
  format: string;
  sampleRate: number | null;
  channels: number | null;
  bitDepth: number | null;
  bitrateKbps: number | null;
  durationSec: number | null;
  source: 'header' | 'decoded';
}

export function parseWavHeader(ab: ArrayBuffer): { sampleRate: number; channels: number; bitDepth: number; durationSec: number | null; bitrateKbps: number } | null {
  const v = new DataView(ab);
  if (ab.byteLength < 44) return null;
  const str = (off: number, len: number) => String.fromCharCode(...new Uint8Array(ab, off, len));
  if (str(0, 4) !== 'RIFF' || str(8, 4) !== 'WAVE') return null;
  let off = 12;
  let fmt: { channels: number; sampleRate: number; bitDepth: number } | null = null;
  let dataBytes: number | null = null;
  while (off + 8 <= ab.byteLength) {
    const id = str(off, 4);
    const size = v.getUint32(off + 4, true);
    if (id === 'fmt ' && size >= 16) {
      fmt = {
        channels: v.getUint16(off + 10, true),
        sampleRate: v.getUint32(off + 12, true),
        bitDepth: v.getUint16(off + 22, true),
      };
    } else if (id === 'data') {
      dataBytes = size;
    }
    off += 8 + size + (size % 2);
  }
  if (!fmt) return null;
  const bytesPerSec = fmt.sampleRate * fmt.channels * (fmt.bitDepth / 8);
  return {
    ...fmt,
    durationSec: dataBytes != null && bytesPerSec > 0 ? dataBytes / bytesPerSec : null,
    bitrateKbps: Math.round((bytesPerSec * 8) / 1000),
  };
}

const MP3_SR_TABLE: Record<number, number[]> = {
  3: [44100, 48000, 32000, 0], // MPEG-1
  2: [22050, 24000, 16000, 0], // MPEG-2
  0: [11025, 12000, 8000, 0], // MPEG-2.5
};
const MP3_BR_TABLE = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];

export function parseMp3Header(ab: ArrayBuffer): { sampleRate: number; channels: number; bitrateKbps: number } | null {
  const u = new Uint8Array(ab);
  const limit = Math.min(u.length - 4, 65536);
  for (let i = 0; i < limit; i++) {
    if (u[i] !== 0xFF || (u[i + 1] & 0xE0) !== 0xE0) continue;
    const version = (u[i + 1] >> 3) & 0x3;
    const layer = (u[i + 1] >> 1) & 0x3;
    if (version === 1 || layer !== 1) continue; // need MPEG-1/2/2.5 Layer III
    const srIdx = (u[i + 2] >> 2) & 0x3;
    const brIdx = (u[i + 2] >> 4) & 0xF;
    const sampleRate = MP3_SR_TABLE[version]?.[srIdx] || 0;
    const bitrateKbps = MP3_BR_TABLE[brIdx] || 0;
    if (!sampleRate || !bitrateKbps) continue;
    const mode = (u[i + 3] >> 6) & 0x3;
    return { sampleRate, channels: mode === 3 ? 1 : 2, bitrateKbps };
  }
  return null;
}

/** Best-effort true file info: WAV/MP3 headers first, decoded buffer as fallback. */
export async function getAudioFileInfo(file: File, decoded?: AudioBuffer | null): Promise<AudioFileInfo> {
  const head = await file.slice(0, 65536).arrayBuffer();
  const wav = parseWavHeader(head);
  if (wav) {
    return {
      format: 'WAV (PCM)',
      sampleRate: wav.sampleRate,
      channels: wav.channels,
      bitDepth: wav.bitDepth,
      bitrateKbps: wav.bitrateKbps,
      durationSec: wav.durationSec ?? decoded?.duration ?? null,
      source: 'header',
    };
  }
  const mp3 = parseMp3Header(head);
  if (mp3) {
    return {
      format: 'MP3',
      sampleRate: mp3.sampleRate,
      channels: mp3.channels,
      bitDepth: null,
      bitrateKbps: mp3.bitrateKbps,
      durationSec: decoded?.duration ?? null,
      source: 'header',
    };
  }
  const ext = file.name.split('.').pop()?.toLowerCase();
  return {
    format: ext ? ext.toUpperCase() : 'Audio',
    sampleRate: decoded?.sampleRate ?? null,
    channels: decoded?.numberOfChannels ?? null,
    bitDepth: null,
    bitrateKbps: null,
    durationSec: decoded?.duration ?? null,
    source: 'decoded',
  };
}

/* ---------- MP3 encode via lamejs (fallback when ffmpeg's libmp3lame fails) ---------- */
const LAME_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];
let lameLoaded: Promise<void> | null = null;

async function loadLame(): Promise<void> {
  if (!lameLoaded) {
    lameLoaded = loadScript('https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js').then(() => {
      if (!(window as any).lamejs) throw new Error('MP3 encoder library failed to initialise.');
    });
  }
  return lameLoaded;
}

/** Resample an AudioBuffer to a lamejs-supported rate via OfflineAudioContext. */
export async function resampleBufferTo(buf: AudioBuffer, targetRate: number): Promise<AudioBuffer> {
  if (buf.sampleRate === targetRate) return buf;
  const off = new OfflineAudioContext(buf.numberOfChannels, Math.ceil((buf.length * targetRate) / buf.sampleRate), targetRate);
  const src = off.createBufferSource();
  src.buffer = buf;
  src.connect(off.destination);
  src.start();
  return off.startRendering();
}

/**
 * Encode an AudioBuffer to real MP3 (lamejs). Returns a Blob of type audio/mpeg.
 * Resamples to 44100 Hz first when the source rate is one lamejs rejects.
 */
export async function encodeMp3(buf: AudioBuffer, kbps = 320): Promise<Blob> {
  await loadLame();
  let use = buf;
  if (!LAME_RATES.includes(buf.sampleRate)) use = await resampleBufferTo(buf, 44100);
  const channels = use.numberOfChannels;
  const encoder = new (window as any).lamejs.Mp3Encoder(channels, use.sampleRate, kbps);
  const left = use.getChannelData(0);
  const right = channels > 1 ? use.getChannelData(1) : null;
  const toInt16 = (f: Float32Array) => {
    const out = new Int16Array(f.length);
    for (let i = 0; i < f.length; i++) {
      const v = Math.max(-1, Math.min(1, f[i]));
      out[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
    }
    return out;
  };
  const l16 = toInt16(left);
  const r16 = right ? toInt16(right) : null;
  const chunks: Int8Array[] = [];
  const BLOCK = 1152;
  for (let i = 0; i < l16.length; i += BLOCK) {
    const l = l16.subarray(i, i + BLOCK);
    const r = r16 ? r16.subarray(i, i + BLOCK) : (undefined as any);
    const data = channels > 1 ? encoder.encodeBuffer(l, r) : encoder.encodeBuffer(l);
    if (data.length) chunks.push(data);
  }
  const tail = encoder.flush();
  if (tail.length) chunks.push(tail);
  return new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });
}

/* ---------- GIF decode via gifuct-js (ESM build from jsDelivr) ---------- */
export interface GifFrame {
  /** Fully composited RGBA frame at canvas size. */
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  /** Delay in milliseconds (gifuct already converts centiseconds → ms). */
  delayMs: number;
}

export async function decodeGifFrames(ab: ArrayBuffer): Promise<GifFrame[]> {
  const mod: any = await import('gifuct-js');
  const parseGIF = mod.parseGIF ?? mod.default?.parseGIF;
  const decompressFrames = mod.decompressFrames ?? mod.default?.decompressFrames;
  if (!parseGIF || !decompressFrames) throw new Error('GIF decoder library failed to initialise.');
  const gif = parseGIF(ab);
  const width = gif.lsd?.width || 0;
  const height = gif.lsd?.height || 0;
  if (!width || !height) throw new Error('Could not read this GIF — no image data found.');
  const frames = decompressFrames(gif, true);
  if (!frames.length) throw new Error('This GIF has no image frames.');
  // Composite with disposal handling so transparent deltas render correctly.
  const canvas = new Uint8ClampedArray(width * height * 4);
  const out: GifFrame[] = [];
  for (const f of frames) {
    const { dims } = f;
    const beforeFrame = f.disposalType === 3 ? canvas.slice() : null;
    const patch = f.patch as Uint8ClampedArray;
    for (let y = 0; y < dims.height; y++) {
      for (let x = 0; x < dims.width; x++) {
        const sp = (y * dims.width + x) * 4;
        if (patch[sp + 3] === 0) continue; // transparent pixel: keep what's underneath
        const dx = dims.left + x, dy = dims.top + y;
        if (dx < 0 || dy < 0 || dx >= width || dy >= height) continue;
        const dp = (dy * width + dx) * 4;
        canvas[dp] = patch[sp];
        canvas[dp + 1] = patch[sp + 1];
        canvas[dp + 2] = patch[sp + 2];
        canvas[dp + 3] = 255;
      }
    }
    out.push({ rgba: canvas.slice(), width, height, delayMs: f.delay || 100 });
    if (beforeFrame) {
      // Restore this frame's starting canvas only after displaying it.
      canvas.set(beforeFrame);
    } else if (f.disposalType === 2) {
      // restore to background: clear the frame's rect
      for (let y = 0; y < dims.height; y++) {
        for (let x = 0; x < dims.width; x++) {
          const dx = dims.left + x, dy = dims.top + y;
          if (dx < 0 || dy < 0 || dx >= width || dy >= height) continue;
          const dp = (dy * width + dx) * 4;
          canvas[dp + 3] = 0;
        }
      }
    }
  }
  return out;
}

/* ---------- GIF frames -> real MP4 via WebCodecs H.264 + mp4-muxer ---------- */
/** Lazy-load bundled mp4-muxer (MIT, zero CDN). */
export async function loadMp4Muxer(): Promise<any | null> {
  try {
    const m: any = await import('mp4-muxer');
    if (m?.Muxer && m?.ArrayBufferTarget) return m;
  } catch { /* unavailable */ }
  return null;
}

/**
 * Encode composited GIF frames to a real .mp4 (H.264 in an MP4 container)
 * using the browser's WebCodecs VideoEncoder and the mp4-muxer library —
 * no ffmpeg needed. Returns null when WebCodecs H.264 or the muxer library
 * is unavailable, so the caller can fall back to WebM and say so honestly.
 * (The old gif-to-mp4 tool always exported WebM while promising MP4.)
 */
export async function encodeGifFramesToMp4(frames: GifFrame[]): Promise<Blob | null> {
  try {
    if (typeof VideoEncoder === 'undefined' || !frames.length) return null;
    const w0 = frames[0].width, h0 = frames[0].height;
    // H.264 (4:2:0) needs even dimensions — pad up if odd.
    const width = w0 + (w0 % 2), height = h0 + (h0 % 2);
    const supported = await (VideoEncoder as any).isConfigSupported({
      codec: 'avc1.42001f', width, height, bitrate: 2_000_000, framerate: 24,
    });
    if (!supported?.supported) return null;
    const mod = await loadMp4Muxer();
    if (!mod) return null;
    const target = new mod.ArrayBufferTarget();
    const muxer = new mod.Muxer({
      target,
      video: { codec: 'avc', width, height },
      fastStart: 'in-memory',
    });
    const encoder = new VideoEncoder({
      output: (chunk: any, meta: any) => muxer.addVideoChunk(chunk, meta),
      error: (e: any) => { throw e; },
    });
    encoder.configure({ codec: 'avc1.42001f', width, height, bitrate: 2_000_000, framerate: 24 });
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    const ctx = c.getContext('2d')!;
    let t = 0;
    for (const fr of frames) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, width, height);
      ctx.putImageData(new ImageData(fr.rgba, fr.width, fr.height), 0, 0);
      const durUs = Math.max(20000, Math.round((fr.delayMs || 100) * 1000));
      const vf = new VideoFrame(c, { timestamp: t, duration: durUs });
      encoder.encode(vf, { keyFrame: t === 0 });
      vf.close();
      t += durUs;
    }
    await encoder.flush();
    encoder.close();
    muxer.finalize();
    return new Blob([target.buffer], { type: 'video/mp4' });
  } catch {
    return null;
  }
}

/* ---------- GIF encode via bundled gifenc (MIT, zero CDN, fast quantize + LZW) ---------- */
export async function encodeGif(
  frames: { canvas: HTMLCanvasElement; delayMs: number }[],
  opts: { quality?: number; width?: number; height?: number } = {},
): Promise<Blob> {
  if (!frames.length) throw new Error('No frames to encode.');
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
  const width = opts.width ?? frames[0].canvas.width;
  const height = opts.height ?? frames[0].canvas.height;
  const maxColors = opts.quality && opts.quality > 15 ? 128 : 256;
  const gif = GIFEncoder();

  // Reusable scratch canvas only if a frame differs from target dimensions
  let scratch: HTMLCanvasElement | null = null;
  let scratchCtx: CanvasRenderingContext2D | null = null;

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    let srcCanvas = f.canvas;
    if (srcCanvas.width !== width || srcCanvas.height !== height) {
      if (!scratch) {
        scratch = document.createElement('canvas');
        scratch.width = width;
        scratch.height = height;
        scratchCtx = scratch.getContext('2d', { willReadFrequently: true });
      }
      if (scratchCtx) {
        scratchCtx.clearRect(0, 0, width, height);
        scratchCtx.drawImage(srcCanvas, 0, 0, width, height);
        srcCanvas = scratch;
      }
    }
    const ctx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Could not read frame canvas pixels.');
    const rgba = ctx.getImageData(0, 0, width, height).data;
    const palette = quantize(rgba, maxColors, { format: 'rgba4444' });
    const index = applyPalette(rgba, palette, 'rgba4444');
    gif.writeFrame(index, width, height, {
      palette,
      delay: Math.max(20, Math.round(f.delayMs)),
      repeat: i === 0 ? 0 : undefined,
    });
    // Yield to the main thread every 4 frames so UI progress stays responsive
    if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
  }
  gif.finish();
  return new Blob([gif.bytesView()], { type: 'image/gif' });
}

/* ---------- TIFF decode via UTIF.js (Photopea) ---------- */
export interface TiffPage {
  width: number;
  height: number;
  rgba: Uint8Array;
  orientation?: number;
}

type TiffDecodeOptions = { requireEveryPage?: boolean };

export async function decodeTiffPages(ab: ArrayBuffer, options: TiffDecodeOptions = {}): Promise<TiffPage[]> {
  // Bundled pako + UTIF (MIT, zero CDN); expose pako on globalThis for DEFLATE strips.
  const pakoMod: any = await import('pako');
  (globalThis as any).pako = pakoMod.default ?? pakoMod;
  const utifMod: any = await import('utif');
  const UTIF = utifMod.default ?? utifMod;
  if (!UTIF) throw new Error('TIFF decoder library failed to initialise.');
  const ifds = UTIF.decode(ab);
  if (!ifds?.length) throw new Error('Could not read this TIFF — no image directories found.');
  const pages: TiffPage[] = [];
  let totalPixels = 0;
  // UTIF can return empty or blank RGBA data for unsupported codecs/layouts.
  // The dedicated TIFF export must refuse any unsupported page instead.
  const supportedCompression = new Set([1, 3, 4, 5, 6, 7, 8, 32773, 32809]);
  for (let n = 0; n < ifds.length; n++) {
    const ifd = ifds[n];
    if (!options.requireEveryPage) {
      // Preserve the previously shipped behavior of other callers.
      UTIF.decodeImage(ab, ifd);
      const rgba = UTIF.toRGBA8(ifd) as Uint8Array;
      if (rgba?.length) pages.push({ width: ifd.width, height: ifd.height, rgba });
      continue;
    }
    try {
      const w = Number(ifd.t256?.[0]);
      const h = Number(ifd.t257?.[0]);
      const compression = ifd.t259?.[0] ?? 1;
      const orientation = ifd.t274?.[0] ?? 1;
      if (!Number.isSafeInteger(w) || !Number.isSafeInteger(h) || w < 1 || h < 1 || w > 32_767 || h > 32_767) {
        throw new Error('Invalid or unsupported page dimensions.');
      }
      totalPixels += w * h;
      if (totalPixels > 64_000_000) throw new Error('The combined pages exceed 64 megapixels. Split the TIFF into smaller files before retrying.');
      if (!supportedCompression.has(compression)) throw new Error('This TIFF compression is not supported.');
      if (ifd.t284?.[0] === 2) throw new Error('TIFF with separate color planes is not supported.');
      if (!Number.isInteger(orientation) || orientation < 1 || orientation > 8) throw new Error('Unsupported page orientation.');
      if (ifd.t322) {
        const tw = Number(ifd.t322[0]), th = Number(ifd.t323?.[0]);
        if (!Number.isSafeInteger(tw) || !Number.isSafeInteger(th) || tw < 1 || th < 1 || tw * th > 64_000_000) {
          throw new Error('Unsupported TIFF tile dimensions.');
        }
      }
      UTIF.decodeImage(ab, ifd, ifds);
      const color = ifd.t262?.[0] ?? 2;
      const bits = ifd.t258?.[0] ?? 1;
      const channels = ifd.t258?.length ?? 3;
      const supportedColor = color === 0 ? [1, 4, 8].includes(bits)
        : color === 1 ? [1, 2, 8, 16].includes(bits)
        : color === 2 ? [8, 16].includes(bits) && [3, 4].includes(channels)
        : color === 3 ? bits === 8 && ifd.t320?.length === 768
        : color === 5 ? bits === 8 && [4, 5].includes(channels)
        : false;
      if (!supportedColor) throw new Error('This TIFF color layout is not supported.');
      const rgba = UTIF.toRGBA8(ifd) as Uint8Array;
      if (!rgba || rgba.length !== w * h * 4) throw new Error('Decoded page dimensions do not match.');
      delete ifd.data;
      pages.push({ width: w, height: h, rgba, orientation });
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Cannot decode the page.';
      throw new Error('TIFF page ' + (n + 1) + ' of ' + ifds.length + ': ' + detail + ' No files exported.');
    }
  }
  if (!pages.length) throw new Error('This TIFF has no decodable pages (it may use a compression UTIF.js cannot read).');
  return pages;
}

export function rgbaToCanvas(width: number, height: number, rgba: Uint8Array | Uint8ClampedArray): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = new ImageData(new Uint8ClampedArray(rgba), width, height);
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function isTiffFile(file: File | { name: string; type: string }, head?: ArrayBuffer): boolean {
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.tif') || name.endsWith('.tiff')) return true;
  if (head && head.byteLength >= 4) {
    const u = new Uint8Array(head);
    if ((u[0] === 0x49 && u[1] === 0x49 && u[2] === 0x2a && u[3] === 0x00) ||
        (u[0] === 0x4d && u[1] === 0x4d && u[2] === 0x00 && u[3] === 0x2a)) return true;
  }
  return false;
}

export function isGifFile(file: File | { name: string; type: string }, head?: ArrayBuffer): boolean {
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.gif')) return true;
  if (head && head.byteLength >= 6) {
    const u = new Uint8Array(head);
    const sig = String.fromCharCode(u[0], u[1], u[2], u[3], u[4], u[5]);
    if (sig === 'GIF87a' || sig === 'GIF89a') return true;
  }
  return false;
}

/* ---------- LUFS (ITU-R BS.1770, K-weighted, gated) ---------- */
// 48 kHz biquads (Direct Form I). Non-48 kHz audio is resampled to 48 kHz first.
const K_SHELF_B = [1.53512485958697, -2.69169618940638, 1.19839281085285];
const K_SHELF_A = [1, -1.69065929318241, 0.73248077421585];
const K_HP_B = [1, -2, 1];
const K_HP_A = [1, -1.99004745483398, 0.99007225036621];

function applyBiquad(x: Float32Array, b: number[], a: number[]): Float32Array {
  const out = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const x0 = x[i];
    const y0 = b[0] * x0 + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2;
    out[i] = y0;
    x2 = x1; x1 = x0; y2 = y1; y1 = y0;
  }
  return out;
}

function kWeight(channel: Float32Array): Float32Array {
  return applyBiquad(applyBiquad(channel, K_SHELF_B, K_SHELF_A), K_HP_B, K_HP_A);
}

/** Integrated loudness (LUFS) + true peak of a mono mix. */
export function measureLoudness(channels: Float32Array[], sampleRate: number): { lufs: number; peak: number } {
  let peak = 0;
  for (const c of channels) for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > peak) peak = a; }
  const TARGET = 48000;
  const weighted: Float32Array[] = channels.map((c) => {
    const res = sampleRate === TARGET ? c : resampleLinear(c, sampleRate / TARGET);
    return kWeight(res);
  });
  const sr = TARGET;
  const block = Math.round(sr * 0.4); // 400 ms
  const hop = Math.round(sr * 0.1); // 100 ms
  const len = weighted[0].length;
  const powers: number[] = [];
  for (let start = 0; start + block <= len; start += hop) {
    let p = 0;
    for (const w of weighted) {
      let sum = 0;
      for (let i = start; i < start + block; i++) sum += w[i] * w[i];
      p += sum / block;
    }
    powers.push(p);
  }
  if (!powers.length) return { lufs: -Infinity, peak };
  const absKept = powers.filter((p) => 10 * Math.log10(p + 1e-12) > -70);
  const ungated = absKept.reduce((a, b) => a + b, 0) / Math.max(1, absKept.length);
  const relThresh = ungated * Math.pow(10, -10 / 10);
  const kept = absKept.filter((p) => p > relThresh);
  const mean = kept.reduce((a, b) => a + b, 0) / Math.max(1, kept.length);
  const lufs = -0.691 + 10 * Math.log10(mean + 1e-12);
  return { lufs, peak };
}

/* ---------- Musical key: chroma + Krumhansl-Schmuckler ---------- */
const KEY_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

export function computeChroma(data: Float32Array, sampleRate: number): Float32Array {
  const N = 4096;
  const hop = 2048;
  const win = hannWindow(N);
  const chroma = new Float32Array(12);
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const frames = Math.max(1, Math.floor((data.length - N) / hop) + 1);
  for (let f = 0; f < frames; f++) {
    const start = f * hop;
    for (let i = 0; i < N; i++) { re[i] = (data[start + i] || 0) * win[i]; im[i] = 0; }
    fft(re, im);
    for (let k = 1; k < N / 2; k++) {
      const freq = (k * sampleRate) / N;
      if (freq < 55 || freq > 2000) continue;
      const mag = Math.hypot(re[k], im[k]);
      const midi = 69 + 12 * Math.log2(freq / 440);
      const pc = ((Math.round(midi) % 12) + 12) % 12;
      chroma[pc] += mag;
    }
  }
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += chroma[i];
  if (sum > 0) for (let i = 0; i < 12; i++) chroma[i] /= sum;
  return chroma;
}

function pearson(a: Float32Array | number[], b: number[]): number {
  const n = a.length;
  let ma = 0, mb = 0;
  for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; }
  ma /= n; mb /= n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) {
    const x = a[i] - ma, y = b[i] - mb;
    num += x * y; da += x * x; db += y * y;
  }
  return da > 0 && db > 0 ? num / Math.sqrt(da * db) : 0;
}

export interface KeyEstimate {
  key: string;
  confidence: number;
  /** False when the audio is a single tone / too sparse to trust the estimate. */
  reliable: boolean;
  reason: string;
}

export function estimateKey(chroma: Float32Array): KeyEstimate {
  let best = -2, bestIdx = -1, bestMinor = false, second = -2;
  const scored: { key: string; corr: number; minor: boolean }[] = [];
  for (let root = 0; root < 12; root++) {
    const maj = Array.from({ length: 12 }, (_, i) => MAJOR_PROFILE[(i - root + 12) % 12]);
    const min = Array.from({ length: 12 }, (_, i) => MINOR_PROFILE[(i - root + 12) % 12]);
    const cm = pearson(chroma, maj);
    const cn = pearson(chroma, min);
    scored.push({ key: KEY_NAMES[root] + ' major', corr: cm, minor: false });
    scored.push({ key: KEY_NAMES[root] + ' minor', corr: cn, minor: true });
  }
  scored.sort((a, b) => b.corr - a.corr);
  best = scored[0].corr;
  second = scored[1].corr;
  bestIdx = scored[0].key.indexOf(' ');
  bestMinor = scored[0].minor;
  void bestIdx; void bestMinor;
  const topPc = Math.max(...Array.from(chroma));
  const reliable = best > 0.5 && topPc < 0.65;
  return {
    key: scored[0].key,
    confidence: Math.max(0, Math.min(1, best)),
    reliable,
    reason: topPc >= 0.65
      ? `Chroma is dominated by one pitch class (${(topPc * 100).toFixed(0)}% in ${KEY_NAMES[chroma.indexOf(topPc)]}), so this is probably a single tone, not a chord progression — the key is a guess.`
      : best <= 0.5
        ? 'Chroma correlation is low — the audio may be noise, speech, or atonal.'
        : `Best match beats the next candidate by ${(best - second).toFixed(2)} correlation.`,
  };
}
