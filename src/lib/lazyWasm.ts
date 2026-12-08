/**
 * Lazy COEP-free on-device binary loaders (never bundled into main dist, loaded strictly on demand):
 * 1. Single-threaded @ffmpeg/ffmpeg@0.12.15 + @ffmpeg/core@0.12.10 (runs without COEP/SharedArrayBuffer!)
 *    Used ONLY for lossless `-c copy` instant video trim (0.02s vs 60s real-time) & MP4->MP3 (0.58s vs 60s).
 *    The ffmpeg PACKAGE files (index/worker) are served SAME-ORIGIN from /ffmpeg/
 *    (copied from the @ffmpeg/ffmpeg@0.12.15 npm package) — the package spawns
 *    its worker via `new URL('./worker.js', import.meta.url)`, which Chrome
 *    BLOCKS cross-origin (jsDelivr) with "Failed to construct 'Worker'".
 *    The CORE files (ffmpeg-core.js/.wasm) still load from jsDelivr via blob
 *    URLs: the .wasm is ~31 MB, over Cloudflare Pages' 25 MB file limit, so
 *    it cannot be bundled. Blob URLs work for the core; only the worker
 *    needed same-origin.
 * 2. 7z-wasm@1.2.0 (1.58 MB, 7-Zip 24.09, COEP-free) for real .7z / .rar / .tar / .xz extraction.
 */

let ffmpegPromise: Promise<any> | null = null;

async function toBlobUrl(url: string, mime: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url} (${res.status})`);
  const buf = await res.arrayBuffer();
  return URL.createObjectURL(new Blob([buf], { type: mime }));
}

export async function getLazyFFmpeg(onStatus?: (msg: string) => void): Promise<any> {
  if (ffmpegPromise) return ffmpegPromise;
  ffmpegPromise = (async () => {
    onStatus?.('Loading on-device media engine (cached after first use)...');
    const ffMod: any = await (new Function('u', 'return import(u)'))('/ffmpeg/index.js');
    const ffmpeg = new ffMod.FFmpeg();
    const base = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';
    const coreURL = await toBlobUrl(`${base}/ffmpeg-core.js`, 'text/javascript');
    const wasmURL = await toBlobUrl(`${base}/ffmpeg-core.wasm`, 'application/wasm');
    await ffmpeg.load({ coreURL, wasmURL });
    return ffmpeg;
  })().catch((err) => {
    ffmpegPromise = null;
    throw err;
  });
  return ffmpegPromise;
}

export async function extractArchiveWith7z(file: File): Promise<{ name: string; bytes: Uint8Array }[]> {
  const mod: any = await (new Function('u', 'return import(u)'))('https://cdn.jsdelivr.net/npm/7z-wasm@1.2.0/+esm');
  const factory = mod.default || mod;
  const sevenZip = await factory({
    locateFile: (p: string) => `https://cdn.jsdelivr.net/npm/7z-wasm@1.2.0/${p}`,
  });
  const data = new Uint8Array(await file.arrayBuffer());
  const inName = `/input_${Date.now()}${file.name.slice(file.name.lastIndexOf('.')) || '.7z'}`;
  const outDir = `/out_${Date.now()}`;
  sevenZip.FS.writeFile(inName, data);
  sevenZip.FS.mkdir(outDir);
  sevenZip.callMain(['x', inName, `-o${outDir}`, '-y']);

  const extracted: { name: string; bytes: Uint8Array }[] = [];
  const walk = (dir: string, prefix = '') => {
    const entries: string[] = sevenZip.FS.readdir(dir);
    for (const ent of entries) {
      if (ent === '.' || ent === '..') continue;
      const full = `${dir}/${ent}`;
      const stat = sevenZip.FS.stat(full);
      if (sevenZip.FS.isDir(stat.mode)) walk(full, prefix ? `${prefix}/${ent}` : ent);
      else extracted.push({ name: prefix ? `${prefix}/${ent}` : ent, bytes: sevenZip.FS.readFile(full) });
    }
  };
  walk(outDir);
  try { sevenZip.FS.unlink(inName); } catch {}
  return extracted;
}
