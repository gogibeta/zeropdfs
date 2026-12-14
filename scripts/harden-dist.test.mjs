import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { auditRelease } from './harden-dist.mjs';

function fixture(t, entries) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zeropdf-release-test-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const dist = path.join(root, 'dist');
  fs.mkdirSync(dist);
  for (const [name, contents] of Object.entries(entries)) {
    const file = path.join(dist, name);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, contents);
  }
  return {root, dist};
}
const tick = String.fromCharCode(96);
const dollar = String.fromCharCode(36);

test('ignore JS/CSS literals and preserve exact bytes, tiny WASM and vendor notices', t => {
  const entries = {
    '_astro/alpha.js': 'export const quoted = "//# sourceMappingURL=literal.map";' +
      ' const re = /[/*]# sourceMappingURL=/; const tmpl = ' + tick + '//# sourceMappingURL=raw.map' + tick + ';',
    '_astro/style.css': 'a::after{content:"/*# sourceMappingURL=literal.map */";}' +
      'b{background:url(data:text/plain,sourceMappingURL=fake.map);}',
    '_astro/module.wasm': Buffer.from([0, 97, 115, 109, 1, 0, 0, 0]),
    'vendor/demo/LICENSE': 'Synthetic licence fixture.\n',
    'index.html': '<!doctype html><h1>Local fixture</h1>',
    'public-proof.txt': 'offline-test-only',
  };
  const {dist} = fixture(t, entries);
  assert.deepEqual(auditRelease(dist), {
    problems: [],
    stats: {files: 6, js: 1, css: 1, wasm: 1},
  });
  assert.deepEqual(auditRelease(dist).problems, []);
  for (const [f, raw] of Object.entries(entries)) assert.deepEqual(fs.readFileSync(path.join(dist, f)), Buffer.from(raw));
});

test('catch real JS annotations, even after code, in blocks, and inside template expressions', t => {
  const {dist} = fixture(t, {
    '_astro/old.js': 'const marker = 1; //# sourceMappingURL=source.map',
    '_astro/vendor.mjs': 'export default 0; /*# sourceMappingURL=data:application/json;base64,e30= */',
    'nested/worker.cjs': 'exports.ok=true; \n//@ sourceMappingURL=release.map\n',
    'nested/tmpl.js': 'const value=' + tick + dollar + '{(()=>{/*# sourceMappingURL=inner.map*/return 1;})()}' + tick + ';',
  });
  assert.deepEqual(auditRelease(dist).problems.map(x => x.file),
    ['_astro/old.js', '_astro/vendor.mjs', 'nested/tmpl.js', 'nested/worker.cjs']);
});

test('catch CSS trailing comments, distinguishing them from strings, URL tokens and licences', t => {
  const {dist} = fixture(t, {
    'keep.css': '/*! licence */ a{content:"/*# sourceMappingURL=quoted */";}',
    'url.css': 'a{--doc:url(data:sourceMappingURL=marker);}',
    'reject.css': 'a{margin:0} /*@ sourceMappingURL=main.css.map */',
  });
  assert.deepEqual(auditRelease(dist).problems.map(x => x.file), ['reject.css']);
});

test('reject every .map, including historical marker strings and compressed filenames', t => {
  const {dist} = fixture(t, {
    '_astro/decoy.js.map': '{"sources":["enclave://hardware-attestation/runtime-seal.ts"]}',
    'hidden.css.MAP': '{}',
    'nested/worker.js.map.br': Buffer.from([1, 2, 3]),
  });
  for (const row of auditRelease(dist).problems) assert.match(row.reason, /source-map file/);
  assert.equal(auditRelease(dist).problems.length, 3);
});

test('reject named private folders, flat files and links without reading their payloads', t => {
  const {root, dist} = fixture(t, {
    '.env.production': 'SYNTHETIC_TEST_VALUE_NEVER_LOGGED',
    '.git/config': 'test only',
    'nested/.npmrc': 'test only',
    'vendor/widget/LICENSE.txt': 'license',
  });
  fs.writeFileSync(path.join(root, 'outside.txt'), 'test only');
  fs.symlinkSync(path.join(root, 'outside.txt'), path.join(dist, 'link.txt'));
  const found = auditRelease(dist).problems;
  assert.deepEqual(found.map(x => x.file), ['.env.production', '.git', 'link.txt', 'nested/.npmrc']);
  assert.ok(found.every(x => !JSON.stringify(x).includes('SYNTHETIC_TEST_VALUE_NEVER_LOGGED')));
});

test('fail closed on suspicious unparsable assets', t => {
  const {dist} = fixture(t, {
    'broken.mjs': 'const x = ; /*# sourceMappingURL=suspicious */',
    'broken.css': 'a{color:red} /*# sourceMappingURL=not-closed',
    'broken.js': Buffer.from([0xff,0xfe]),
  });
  assert.deepEqual(auditRelease(dist).problems.map(x => x.file), ['broken.css', 'broken.js', 'broken.mjs']);
});

test('CLI fails a private artifact with metadata only; never outputs credential values', t => {
  const {root} = fixture(t, {'.env': 'INERT_SYNTHETIC_FIXTURE_ONLY'});
  const cmd = spawnSync(process.execPath, [fileURLToPath(new URL('./harden-dist.mjs', import.meta.url))],
    {cwd: root, encoding: 'utf8'});
  assert.equal(cmd.status, 1);
  assert.match(cmd.stderr, /\.env/);
  assert.doesNotMatch(cmd.stdout + cmd.stderr, /INERT_SYNTHETIC_FIXTURE_ONLY/);
});


test('fail on existing but empty release directories', t => {
  const {dist} = fixture(t, {});
  assert.deepEqual(auditRelease(dist).problems, [{file: '.', reason: 'release directory is empty'}]);
});
