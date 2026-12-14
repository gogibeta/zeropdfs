/* Local GIF exports. Browser decoders provide composited pixels; container
 * metadata supplies exact timing and loop counts independent of playback clamping. */
const MAX_FILE_BYTES = 40 * 1024 * 1024;
const MAX_FRAME_PIXELS = 32_000_000;
const MAX_FRAMES = 500;

type Animation = { width: number; height: number; delays: number[]; repeat: number; animated?: boolean };
type ImageKind = 'image/gif' | 'image/webp';
type Pixels = Uint8ClampedArray<ArrayBuffer>;
type Palette = [number, number, number][];

function checkSize(width: number, height: number, frames: number) {
  if (width < 1 || height < 1 || frames < 1) throw new Error('This image has no complete frames.');
  if (frames > MAX_FRAMES || width * height * frames > MAX_FRAME_PIXELS) {
    throw new Error('This animation is too large to process safely in the browser. Try a shorter or smaller image.');
  }
}

async function readSource(file: File) {
  if (file.size > MAX_FILE_BYTES) throw new Error('This image exceeds the 40 MiB local processing limit.');
  return new Uint8Array(await file.arrayBuffer());
}

const word = (bytes: Uint8Array, offset: number, len: number) =>
  String.fromCharCode(...bytes.subarray(offset, offset + len));

function readGif(data: Uint8Array): Animation {
  if (data.length < 14 || !/^GIF8[79]a$/.test(word(data, 0, 6))) throw new Error('Choose a valid GIF file.');
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const width = view.getUint16(6, true), height = view.getUint16(8, true);
  if (!width || !height) throw new Error('This GIF has invalid dimensions.');
  const delays: number[] = [];
  let repeat = -1, delay = 0, hasTrailer = false;
  let pos = 13 + (data[10] & 0x80 ? 3 * (1 << ((data[10] & 7) + 1)) : 0);
  const take = (size: number) => {
    if (pos + size > data.length) throw new Error('This GIF ended before all its frames could be read.');
    const start = pos;
    pos += size;
    return start;
  };
  const skipBlocks = () => {
    for (;;) {
      const size = data[take(1)];
      if (!size) return;
      take(size);
    }
  };
  while (pos < data.length) {
    const marker = data[take(1)];
    if (marker === 0x3b) { hasTrailer = true; break; }
    if (marker === 0x21) {
      const label = data[take(1)];
      if (label === 0xf9) {
        const block = take(6);
        if (data[block] !== 4 || data[block + 5] !== 0) throw new Error('This GIF has invalid frame timing data.');
        delay = view.getUint16(block + 2, true) * 10;
      } else if (label === 0xff) {
        const length = data[take(1)];
        if (!length) continue;
        const app = word(data, take(length), length);
        if ((app === 'NETSCAPE2.0' || app === 'ANIMEXTS1.0') && pos + 4 <= data.length && data[pos] === 3 && data[pos + 1] === 1) {
          repeat = view.getUint16(pos + 2, true);
        }
        skipBlocks();
      } else if (label === 0x01) {
        throw new Error('This GIF contains a text-rendering block that this tool cannot safely preserve.');
      } else {
        skipBlocks();
      }
    } else if (marker === 0x2c) {
      const descriptor = take(9);
      const fw = view.getUint16(descriptor + 4, true), fh = view.getUint16(descriptor + 6, true);
      if (!fw || !fh || view.getUint16(descriptor, true) + fw > width || view.getUint16(descriptor + 2, true) + fh > height) {
        throw new Error('This GIF has an invalid frame size.');
      }
      const flags = data[descriptor + 8];
      if (flags & 0x80) take(3 * (1 << ((flags & 7) + 1)));
      take(1); // LZW minimum code size
      skipBlocks();
      delays.push(delay);
      delay = 0;
      if (delays.length > MAX_FRAMES) throw new Error('This GIF exceeds the 500-frame local processing limit.');
    } else {
      throw new Error('This GIF contains an unreadable frame block.');
    }
  }
  if (!hasTrailer || !delays.length) throw new Error('Could not read all the frames in this GIF.');
  return { width, height, delays, repeat };
}

function readWebp(data: Uint8Array): Animation {
  if (data.length < 20 || word(data, 0, 4) !== 'RIFF' || word(data, 8, 4) !== 'WEBP') {
    throw new Error('Choose a valid WebP file.');
  }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (view.getUint32(4, true) + 8 !== data.length) throw new Error('This WebP has an invalid file length.');
  const n24 = (pos: number) => data[pos] + data[pos + 1] * 256 + data[pos + 2] * 65536;
  let width = 0, height = 0, plays: number | undefined;
  let animated = false;
  const delays: number[] = [];
  for (let pos = 12; pos < data.length;) {
    if (pos + 8 > data.length) throw new Error('This WebP is incomplete.');
    const tag = word(data, pos, 4);
    const size = view.getUint32(pos + 4, true);
    const payload = pos + 8;
    pos = payload + size + (size & 1);
    if (pos > data.length) throw new Error('This WebP frame is incomplete.');
    if (tag === 'VP8X' && size >= 10) {
      animated = Boolean(data[payload] & 2);
      width = n24(payload + 4) + 1;
      height = n24(payload + 7) + 1;
    } else if (tag === 'ANIM' && size >= 6) {
      plays = view.getUint16(payload + 4, true);
    } else if (tag === 'ANMF' && size >= 16) {
      const delay = Math.round(n24(payload + 12) / 10) * 10;
      if (delay > 655350) throw new Error('A WebP frame lasts longer than GIF can represent. No GIF was created.');
      delays.push(delay);
      if (delays.length > MAX_FRAMES) throw new Error('This WebP exceeds the 500-frame local processing limit.');
    } else if (!width && tag === 'VP8L' && size >= 5 && data[payload] === 0x2f) {
      const bits = view.getUint32(payload + 1, true);
      width = (bits & 0x3fff) + 1;
      height = ((bits >>> 14) & 0x3fff) + 1;
    } else if (!width && tag === 'VP8 ' && size >= 10 && data[payload + 3] === 0x9d && data[payload + 4] === 1 && data[payload + 5] === 0x2a) {
      width = view.getUint16(payload + 6, true) & 0x3fff;
      height = view.getUint16(payload + 8, true) & 0x3fff;
    }
  }
  if (animated !== Boolean(delays.length) || animated !== (plays !== undefined)) {
    throw new Error('This WebP has inconsistent animation data. No GIF was created.');
  }
  // WebP stores total plays; GIF stores repeats after the first play.
  const repeat = !animated || plays === 1 ? -1 : plays === 0 ? 0 : plays! - 1;
  return { width, height, delays: animated ? delays : [0], repeat, animated };
}

async function canDecode(type: ImageKind) {
  return typeof ImageDecoder !== 'undefined' && await ImageDecoder.isTypeSupported(type).catch(() => false);
}

async function readFrames(data: Uint8Array<ArrayBuffer>, type: ImageKind, info: Animation): Promise<Pixels[]> {
  let { width, height } = info;
  const { delays } = info;
  checkSize(width, height, delays.length);
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not open a canvas for this image.');
  const read = (image: CanvasImageSource) => {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);
    return ctx.getImageData(0, 0, width, height).data;
  };
  if (type === 'image/webp' && !info.animated) {
    const still = await createImageBitmap(new Blob([data], { type }));
    try {
      if (still.width !== width || still.height !== height) {
        if (still.width !== height || still.height !== width) throw new Error('This WebP reports inconsistent dimensions.');
        // A still WebP may carry orientation data, so the display sides can swap.
        info.width = canvas.width = width = still.width;
        info.height = canvas.height = height = still.height;
      }
      return [read(still)];
    } finally { still.close(); }
  }
  const decoder = new ImageDecoder({ data, type, preferAnimation: true });
  let timedOut = false;
  const timer = window.setTimeout(() => { timedOut = true; decoder.close(); }, 20_000);
  try {
    await decoder.tracks.ready;
    if (decoder.tracks.selectedTrack?.frameCount !== delays.length) {
      throw new Error('The decoder could not verify every animation frame. No partial copy was exported.');
    }
    const frames: Pixels[] = [];
    for (let i = 0; i < delays.length; i++) {
      const { image, complete } = await decoder.decode({ frameIndex: i, completeFramesOnly: true });
      try {
        if (!complete || image.displayWidth !== width || image.displayHeight !== height) {
          throw new Error('The decoder did not return a complete animation frame. No partial copy was exported.');
        }
        frames.push(read(image));
      } finally { image.close(); }
    }
    return frames;
  } catch (error) {
    if (timedOut) throw new Error('This animation took too long to decode. No partial copy was exported.');
    throw error;
  } finally {
    window.clearTimeout(timer);
    if (!timedOut) decoder.close();
  }
}

function sampleFrame(frame: Pixels, oldW: number, oldH: number, width: number, height: number): Pixels {
  if (oldW === width && oldH === height) return frame;
  // Nearest-neighbor keeps GIF's existing colors and binary transparency.
  const out = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const off = Math.floor((y + 0.5) * oldH / height) * oldW;
    for (let x = 0; x < width; x++) {
      const from = (off + Math.floor((x + 0.5) * oldW / width)) * 4;
      const to = (y * width + x) * 4;
      out[to] = frame[from]; out[to + 1] = frame[from + 1]; out[to + 2] = frame[from + 2]; out[to + 3] = frame[from + 3];
    }
  }
  return out;
}

async function writeGif(frames: Pixels[], info: Animation, width: number, height: number, allowQuantize: boolean) {
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
  const gif = GIFEncoder();
  const clear = frames.some(frame => frame.some((n, i) => (i % 4 === 3) && n < 128));
  for (let n = 0; n < frames.length; n++) {
    const frame = sampleFrame(frames[n], info.width, info.height, width, height);
    if (clear && frame !== frames[n]) {
      const hasSubject = (rgba: Pixels) => rgba.some((n, i) => i % 4 === 3 && n >= 128);
      if (!hasSubject(frame) && hasSubject(frames[n])) return null;
    }
    const keys = new Map<number, number>();
    let palette: Palette = clear ? [[0, 0, 0]] : [];
    let indices = new Uint8Array(frame.length / 4);
    let exceedsPalette = false;
    for (let i = 0; i < indices.length; i++) {
      const j = i * 4;
      if (clear && frame[j + 3] < 128) continue;
      const key = (frame[j] << 16) | (frame[j + 1] << 8) | frame[j + 2];
      let index = keys.get(key);
      if (index === undefined) {
        if (palette.length === 256) { exceedsPalette = true; break; }
        index = palette.length;
        keys.set(key, index);
        palette.push([frame[j], frame[j + 1], frame[j + 2]]);
      }
      indices[i] = index;
    }
    if (exceedsPalette) {
      if (!allowQuantize) return null; // Don't introduce new color loss to an existing GIF.
      let visible = frame;
      if (clear) {
        visible = new Uint8ClampedArray(frame.length);
        let p = 0;
        for (let j = 0; j < frame.length; j += 4) if (frame[j + 3] >= 128) {
          visible[p++] = frame[j]; visible[p++] = frame[j + 1]; visible[p++] = frame[j + 2]; visible[p++] = 255;
        }
        visible = visible.subarray(0, p);
      }
      const matched = quantize(visible, clear ? 255 : 256, { format: 'rgb565' }) as Palette;
      indices = applyPalette(frame, matched, 'rgb565');
      if (clear) {
        for (let i = 0; i < indices.length; i++) indices[i] = frame[i * 4 + 3] < 128 ? 0 : indices[i] + 1;
      }
      palette = clear ? [[0, 0, 0], ...matched] : matched;
    }
    gif.writeFrame(indices, width, height, {
      palette, colorDepth: Math.max(2, Math.ceil(Math.log2(palette.length))),
      delay: info.delays[n], repeat: info.repeat,
      // Full frames are independent: clear the previous transparent layer
      // before compositing the next frame, even if this frame is all opaque.
      transparent: clear, transparentIndex: 0, dispose: clear ? 2 : 1,
    });
    if (n % 4 === 3) await new Promise(resolve => setTimeout(resolve, 0));
  }
  gif.finish();
  const blob = new Blob([gif.bytes()], { type: 'image/gif' });
  if (!blob.size) throw new Error('Could not encode a complete GIF.');
  return blob;
}

export async function compressAnimatedGif(file: File, mayResize: boolean) {
  const data = await readSource(file);
  const info = readGif(data);
  const { width, height, delays } = info;
  const original = (reason: string) => ({ blob: file, width, height, frames: delays.length, kept: true as const, reason });
  if (!(await canDecode('image/gif'))) return original('This browser cannot safely decode all GIF frames.');
  checkSize(width, height, delays.length);
  const frames = await readFrames(data, 'image/gif', info);
  const attempted = new Set<string>();
  for (const scale of mayResize ? [1, 0.75, 0.5, 0.35] : [1]) {
    const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
    const geometry = w + 'x' + h;
    if (attempted.has(geometry)) continue;
    attempted.add(geometry);
    const candidate = await writeGif(frames, info, w, h, false);
    if (candidate && candidate.size < file.size) {
      return { blob: candidate, width: w, height: h, frames: delays.length, kept: false as const, resized: w !== width || h !== height };
    }
  }
  return original('No smaller copy was found without changing the animation colors or timing.');
}

export async function convertWebpToGif(file: File) {
  const data = await readSource(file);
  const info = readWebp(data);
  if (info.animated && !(await canDecode('image/webp'))) {
    throw new Error('This browser cannot safely decode animated WebP. No GIF was created. Try a browser with animated image decoding.');
  }
  const frames = await readFrames(data, 'image/webp', info);
  const blob = await writeGif(frames, info, info.width, info.height, true);
  if (!blob) throw new Error('Could not encode a GIF from all the WebP frames.');
  return { blob, width: info.width, height: info.height, frames: frames.length };
}
