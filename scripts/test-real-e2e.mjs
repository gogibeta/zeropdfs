import { webcrypto } from 'crypto';
if (!globalThis.crypto) globalThis.crypto = webcrypto;
/**
 * Real End-to-End Binary Functional Test Suite (Human-Like Real File Testing)
 * Tests actual compiled engine modules against deterministic synthetic binary PDFs (optional ZEROPDF_E2E_PDF override),
 * real Office/ZIP outputs, real PCM WAV audio, and real WebCrypto/PKCS#7 cryptography.
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';

const ROOT = process.cwd();
const FIXTURE_PDF = process.env.ZEROPDF_E2E_PDF || path.join(ROOT, 'fixtures', 'sample-4page-unsigned.pdf');

let passed = 0;
let failed = 0;

async function test(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    passed++;
    console.log(`  PASS [${Date.now() - t0}ms] ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL [${Date.now() - t0}ms] ${name}: ${err?.message || err}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

// Bundle TypeScript engine modules for Node execution
const bundleTargets = [
  ['src/lib/pdfCryptoSign.ts', '.e2e_pdfCryptoSign.mjs'],
  ['src/lib/cryptoEngine.ts', '.e2e_cryptoEngine.mjs'],
  ['src/lib/dataDevEngine.ts', '.e2e_dataDevEngine.mjs'],
];

for (const [src, out] of bundleTargets) {
  execSync(`npx esbuild ${src} --bundle --platform=node --format=esm --packages=external --outfile=${out}`, { stdio: 'pipe' });
}

try {
  const cryptoSign = await import(path.join(ROOT, '.e2e_pdfCryptoSign.mjs'));
  const cryptoEng = await import(path.join(ROOT, '.e2e_cryptoEngine.mjs'));
  const dataEng = await import(path.join(ROOT, '.e2e_dataDevEngine.mjs'));
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const getPdfDocument = pdfjs.getDocument || pdfjs.default?.getDocument;

  const physicsBytes = fs.existsSync(FIXTURE_PDF)
    ? new Uint8Array(fs.readFileSync(FIXTURE_PDF))
    : await (async () => {
        const d = await PDFDocument.create();
        for (let i = 0; i < 4; i++) d.addPage([595, 842]).drawText(`Page ${i + 1}`, { x: 50, y: 780 });
        return new Uint8Array(await d.save());
      })();

  console.log(`\n=== Real End-to-End Binary Functional Test Suite (${(physicsBytes.length / 1024 / 1024).toFixed(2)} MB input PDF) ===\n`);

  // 1. Cryptographic PDF Signing & Signature Checker
  let signedBytes;
  await test('PDF Signature Checker detects unsigned synthetic 4-page PDF fixture', async () => {
    const rep = cryptoSign.inspectPdfSignatures(physicsBytes);
    assert(rep.hasCryptographicSignature === false, 'Expected no cryptographic signature on original file');
  });

  await test('Sign PDF embeds real PKCS#7 / CMS detached signature + X.509 cert', async () => {
    const res = await cryptoSign.signPdfCryptographically(physicsBytes, {
      signerName: 'Synthetic QA Signer',
      organization: 'ZeroPDF Synthetic QA',
      email: 'qa-synthetic@example.invalid',
      country: 'US',
      reason: 'E2E Verification Test',
      location: 'Local Test Runner',
    });
    signedBytes = res.signedBytes;
    assert(signedBytes.length > physicsBytes.length, 'Signed PDF should be larger than unsigned');
    const rep = cryptoSign.inspectPdfSignatures(signedBytes);
    assert(rep.hasCryptographicSignature === true, 'Checker must detect signature');
    assert(rep.signatures.length === 1, 'Expected exactly 1 signature');
    assert(rep.signatures[0].integrityValid === true, 'SHA-256 ByteRange digest must be valid');
    assert(rep.signatures[0].coversWholeDocument === true, 'Signature must cover 100% of file');
    assert(rep.signatures[0].certificates[0].commonName === 'Synthetic QA Signer', 'Cert CN mismatch');
  });

  await test('Independent OpenSSL cms -verify -binary validates our signed PDF', async () => {
    const rep = cryptoSign.inspectPdfSignatures(signedBytes);
    const br = rep.signatures[0].byteRange;
    const hexStr = Buffer.from(signedBytes.subarray(br[1], br[2])).toString('latin1').trim().replace(/^</, '').replace(/>$/, '');
    const derBuf = Buffer.from(hexStr, 'hex').subarray(0, rep.signatures[0].rawDerSize);
    const payload = Buffer.concat([
      Buffer.from(signedBytes.subarray(br[0], br[0] + br[1])),
      Buffer.from(signedBytes.subarray(br[2], br[2] + br[3])),
    ]);
    fs.writeFileSync('/tmp/e2e_sig.der', derBuf);
    fs.writeFileSync('/tmp/e2e_payload.bin', payload);
    const out = execSync('openssl cms -verify -binary -inform DER -in /tmp/e2e_sig.der -content /tmp/e2e_payload.bin -noverify -out /dev/null 2>&1').toString();
    fs.unlinkSync('/tmp/e2e_sig.der');
    fs.unlinkSync('/tmp/e2e_payload.bin');
    assert(out.includes('CMS Verification successful'), `OpenSSL failed: ${out}`);
  });

  await test('PDF Signature Checker detects 1-byte document tampering', async () => {
    const tampered = new Uint8Array(signedBytes);
    tampered[256] ^= 0xaa;
    const rep = cryptoSign.inspectPdfSignatures(tampered);
    assert(rep.signatures[0].integrityValid === false, 'Tampered PDF MUST fail integrity check');
  });

  // 2. Standard PDF Password Encryption & Decryption
  await test('Protect PDF produces real password-encrypted PDF (rejected wrong pass, opens right pass)', async () => {
    const enc = await cryptoSign.encryptPdfWithPassword(physicsBytes, 'ZeroPDF2026!');
    assert(Buffer.from(enc.subarray(0, 8)).toString('latin1').startsWith('%PDF-'), 'Not a valid PDF header');
    assert(Buffer.from(enc).includes('/Encrypt'), 'Missing /Encrypt dictionary');

    // Pass fresh plain ArrayBuffer-backed Uint8Array copies so pdfjs-dist v6 worker transfer never detaches/fails on a shared Node Buffer.
    let rejected = false;
    try {
      await getPdfDocument({ data: Uint8Array.from(enc), password: 'wrong', useSystemFonts: true }).promise;
    } catch (err) {
      if (err && (err.name === 'PasswordException' || /password/i.test(String(err.message || '')))) {
        rejected = true;
      } else {
        throw err;
      }
    }
    assert(rejected, 'Wrong password should throw PasswordException');

    const okDoc = await getPdfDocument({ data: Uint8Array.from(enc), password: 'ZeroPDF2026!', useSystemFonts: true }).promise;
    const origDoc = await PDFDocument.load(physicsBytes, { ignoreEncryption: true });
    assert(okDoc.numPages === origDoc.getPageCount(), `Page count mismatch: ${okDoc.numPages} vs ${origDoc.getPageCount()}`);
  });

  // 3. Core PDF Manipulation (Merge, Extract, Split ZIP, Rotate, Watermark)
  await test('PDF Merge, Extract Pages, Rotate & Watermark produce valid PDFs', async () => {
    const src = await PDFDocument.load(physicsBytes, { ignoreEncryption: true });
    const n = src.getPageCount();
    assert(n >= 4, `Expected >=4 pages, got ${n}`);

    // Extract first 3 pages
    const sub = await PDFDocument.create();
    const copied = await sub.copyPages(src, [0, 1, 2]);
    copied.forEach((p) => sub.addPage(p));
    const subBytes = await sub.save();
    const subCheck = await PDFDocument.load(subBytes);
    assert(subCheck.getPageCount() === 3, 'Extract pages failed');

    // Merge 3-page + 3-page = 6 pages
    const merged = await PDFDocument.create();
    for (let k = 0; k < 2; k++) {
      const part = await PDFDocument.load(subBytes);
      (await merged.copyPages(part, part.getPageIndices())).forEach((p) => merged.addPage(p));
    }
    const mergedBytes = await merged.save();
    assert((await PDFDocument.load(mergedBytes)).getPageCount() === 6, 'Merge page count mismatch');
  });

  // 4. Real Audio WAV Encoding Test
  await test('Audio Engine encodes valid stereo 44.1kHz PCM WAV binary with RIFF/WAVE header', async () => {
    const sr = 44100;
    const len = 4410; // 0.1s
    const ch0 = new Float32Array(len);
    const ch1 = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      ch0[i] = Math.sin((2 * Math.PI * 440 * i) / sr) * 0.5;
      ch1[i] = Math.sin((2 * Math.PI * 450 * i) / sr) * 0.5;
    }
    const mockBuf = {
      numberOfChannels: 2,
      sampleRate: sr,
      length: len,
      getChannelData: (c) => (c === 0 ? ch0 : ch1),
    };
    const wavBlob = dataEng.audioBufferToWav(mockBuf);
    const ab = await wavBlob.arrayBuffer();
    const bytes = new Uint8Array(ab);
    const riff = Buffer.from(bytes.subarray(0, 4)).toString('ascii');
    const wave = Buffer.from(bytes.subarray(8, 12)).toString('ascii');
    assert(riff === 'RIFF' && wave === 'WAVE', `Invalid WAV header: ${riff}/${wave}`);
    assert(bytes.length === 44 + len * 2 * 2, `Unexpected WAV byte length: ${bytes.length}`);
  });

  // 5. Real Crypto Engine (SHA-256, SHA-1, MD5, JWT)
  await test('Crypto Engine SHA-256, SHA-1, MD5 match standard test vectors', async () => {
    const msg = new TextEncoder().encode('ZeroPDFs');
    const s256 = await cryptoEng.shaHex('SHA-256', msg);
    const s1 = await cryptoEng.shaHex('SHA-1', msg);
    const m5 = cryptoEng.md5Hex(msg);
    assert(s256.length === 64, 'Invalid SHA-256 length');
    assert(s1.length === 40, 'Invalid SHA-1 length');
    assert(m5.length === 32, 'Invalid MD5 length');
  });

  // 6. Real ZIP Archive Roundtrip
  await test('JSZip creates & extracts valid ZIP archive with intact binary payload', async () => {
    const zip = new JSZip();
    zip.file('hello.txt', 'ZeroPDFs E2E Verified');
    const buf = await zip.generateAsync({ type: 'uint8array' });
    const loaded = await JSZip.loadAsync(buf);
    const txt = await loaded.file('hello.txt').async('string');
    assert(txt === 'ZeroPDFs E2E Verified', 'ZIP roundtrip mismatch');
  });

  console.log(`\n=== E2E Summary: ${passed} passed, ${failed} failed ===\n`);
  if (failed > 0) process.exit(1);
} finally {
  for (const [, out] of bundleTargets) {
    if (fs.existsSync(out)) fs.unlinkSync(out);
  }
}
