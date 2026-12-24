// Copies pinned onnxruntime-web@1.21.0 WASM SIMD assets from node_modules
// into public/vendor/ort-1.21.0/, enforces Cloudflare Pages <=25 MiB per-asset
// cap, and writes a SHA-256 manifest. Run before `astro build`.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ORT_VERSION = '1.21.0';
const MAX_ASSET_BYTES = 25 * 1024 * 1024;
const PKG_DIR = path.resolve('node_modules/onnxruntime-web');
const SRC_DIR = path.join(PKG_DIR, 'dist');
const LOCAL_NOTICE_DIR = path.resolve(`licenses/onnxruntime-web-${ORT_VERSION}`);
const DST_DIR = path.resolve(`public/vendor/ort-${ORT_VERSION}`);
const LICENSE_FILES = ['LICENSE', 'NOTICE.txt', 'ThirdPartyNotices.txt'];
const REQUIRED_ASSETS = [
  'ort.wasm.min.mjs',
  'ort-wasm-simd-threaded.wasm',
  'ort-wasm-simd-threaded.mjs',
];

fs.mkdirSync(DST_DIR, { recursive: true });
const manifest = { package: 'onnxruntime-web', version: ORT_VERSION, maxBytes: MAX_ASSET_BYTES, files: {} };

for (const name of REQUIRED_ASSETS) {
  const src = path.join(SRC_DIR, name);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing locked onnxruntime-web asset: ${src}`);
  }
  const bytes = fs.readFileSync(src);
  if (bytes.byteLength > MAX_ASSET_BYTES) {
    throw new Error(`Asset ${name} exceeds 25 MiB cap (${bytes.byteLength} B)`);
  }
  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  fs.writeFileSync(path.join(DST_DIR, name), bytes);
  manifest.files[name] = { bytes: bytes.byteLength, sha256 };
}

manifest.notices = {};
for (const noticeName of LICENSE_FILES) {
  const candidates = [
    path.join(LOCAL_NOTICE_DIR, noticeName),
    path.join(PKG_DIR, noticeName),
  ];
  const noticeSrc = candidates.find((p) => fs.existsSync(p));
  if (!noticeSrc) {
    if (noticeName === 'LICENSE' || noticeName === 'NOTICE.txt') {
      throw new Error(`Missing required onnxruntime-web notice ${noticeName} in ${LOCAL_NOTICE_DIR}`);
    }
    continue;
  }
  const bytes = fs.readFileSync(noticeSrc);
  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  fs.writeFileSync(path.join(DST_DIR, noticeName), bytes);
  manifest.notices[noticeName] = { bytes: bytes.byteLength, sha256 };
}

fs.writeFileSync(path.join(DST_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Synced onnxruntime-web@${ORT_VERSION} self-hosted WASM assets to ${DST_DIR}`);
