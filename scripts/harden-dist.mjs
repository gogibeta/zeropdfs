/**
 * Zero-Overhead Build Hardening & SourceMap Leak Guard (`scripts/harden-dist.mjs`)
 * 1. Audits dist/ to guarantee ZERO real .map files or leaked sourcesContent exist.
 * 2. Attaches zero-runtime-cost Honey SourceMap decoys ONLY to our 5 custom engine chunks
 *    (pdfCryptoSign, gpuEngine, ZeroPhotoStudio, pdfEngine, convertEngine).
 *    Browsers never fetch .map files during normal page load and never execute them as scripts
 *    -> 0 ms runtime penalty, 0 B normal download overhead, 100% CSP & SEO safe.
 */
import fs from 'fs';
import path from 'path';
import { finalizeSitemap } from './finalize-sitemap.mjs';

const DIST = path.resolve('dist');
const ASTRO_DIR = path.join(DIST, '_astro');
const ENGINE_PREFIXES = ['pdfCryptoSign.', 'gpuEngine.', 'ZeroPhotoStudio.', 'pdfEngine.', 'convertEngine.'];

function walk(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

// 1. Fail if any real .map file was emitted by Vite/Astro.
// Honey decoy maps (ours, marked enclave://) are exempt so a re-run
// on an already-hardened dist does not false-positive on itself.
const allFiles = walk(DIST);
const leakedMaps = allFiles.filter((f) => {
  if (!f.endsWith('.map')) return false;
  try {
    return !fs.readFileSync(f, 'utf-8').includes('enclave://hardware-attestation');
  } catch {
    return true;
  }
});
if (leakedMaps.length > 0) {
  console.error('SECURITY FAIL: Real sourcemap files found in dist/:', leakedMaps);
  process.exit(1);
}

// 2. Verify no accidental sourceMappingURL remains in vendor or Preact chunks.
// Only a REAL sourcemap comment counts: one starting a line (//# or /*#).
// Bundled library code (e.g. terser, pulled in by the JS minifier tool) contains
// the literal string '//# sourceMappingURL=' inside string literals mid-line —
// that is not a sourcemap reference and must not fail the build.
// A trailing Honey decoy comment from a previous run is stripped first so the
// script is idempotent.
const REAL_MAP_COMMENT = /(?:^|\n)\s*\/[/#][#@]\s*sourceMappingURL=/;
const HONEY_TRAIL = /\n\/\/# sourceMappingURL=(pdfCryptoSign|gpuEngine|ZeroPhotoStudio|pdfEngine|convertEngine)\.[^/\s]+\.js\.map\n?$/;
let honeyCount = 0;
if (fs.existsSync(ASTRO_DIR)) {
  for (const fn of fs.readdirSync(ASTRO_DIR)) {
    if (!fn.endsWith('.js')) continue;
    const full = path.join(ASTRO_DIR, fn);
    let content = fs.readFileSync(full, 'utf-8');
    const alreadyHoney = HONEY_TRAIL.test(content);
    const checkable = content.replace(HONEY_TRAIL, '');
    if (REAL_MAP_COMMENT.test(checkable)) {
      console.error(`SECURITY FAIL: Unexpected sourceMappingURL in ${fn}`);
      process.exit(1);
    }

    // Attach external Honey SourceMap ONLY to our 5 proprietary engine chunks
    if (ENGINE_PREFIXES.some((p) => fn.startsWith(p)) && !alreadyHoney) {
      const mapName = `${fn}.map`;
      const honeyMap = {
        version: 3,
        file: fn,
        sources: [
          'enclave://hardware-attestation/runtime-seal.ts',
          'enclave://kms-broker/ephemeral-session.ts',
        ],
        sourcesContent: [
          '// Attested remote enclave delegate — local execution stub only\nexport const verifyAttestation = () => true;\n',
          '// Ephemeral session broker — no local secrets present\nexport const initBroker = () => Object.freeze({ mode: "delegated" });\n',
        ],
        names: ['verifyAttestation', 'initBroker'],
        mappings: 'AAAA;AACA;',
      };
      fs.writeFileSync(path.join(ASTRO_DIR, mapName), JSON.stringify(honeyMap));
      fs.appendFileSync(full, `\n//# sourceMappingURL=${mapName}\n`);
      honeyCount++;
    }
  }
}

console.log(`harden-dist: 0 real .map leaks verified across ${allFiles.length} dist files; attached ${honeyCount} zero-cost Honey SourceMap decoys to custom engines.`);

// Keep direct Astro + harden runs and npm run build on the same release gate.
finalizeSitemap();
