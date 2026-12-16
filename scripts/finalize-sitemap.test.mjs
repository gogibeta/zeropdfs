import test from 'node:test';
import assert from 'node:assert/strict';
import { inventory, renderSitemap } from './finalize-sitemap.mjs';

const site = 'https://zeropdf.cv';
const route = '/merge-pdf/';
const file = 'merge-pdf/index.html';
const paths = ['/', '/pt-br/', '/category/essential-pdf/', '/guides/', '/tools/', route];
const tools = [{ slug: 'merge-pdf', category: 'Essential PDF' }];
const link = p => '<link href="' + site + p + '" rel="canonical">';
const page = p => '<!doctype html><head><title>Real page</title>' + link(p) +
  '<meta content="index,follow" name="robots"></head><body><main><h1>Merge PDF</h1></main></body>';
const base = page(route);
const head = extra => base.replace('</head>', extra + '</head>');

function render(overrides = {}, routes = paths) {
  const files = {
    'robots.txt': 'User-agent: *\nAllow: /\nDisallow: /*?utm_\nDisallow: /*?ref=\n',
    '_redirects': '/tools/:slug/ /:slug/ 301\n/qr-code-generator/ /qr-generator/ 301\n/tools /tools/ 308',
    '_headers': '/*\n  Cache-Control: public\n/assets/*\n  X-Robots-Tag: noindex',
    'search-index.json': JSON.stringify([{ s: 'merge-pdf', c: 'Essential PDF' }]),
    ...Object.fromEntries(paths.map(p => [p.slice(1) + 'index.html', page(p)])),
    'tools/merge-pdf/index.html': '<meta http-equiv="refresh" content="0;url=/merge-pdf/"><meta name=robots content=noindex>' + link(route),
    'qr-code-generator/index.html': page('/qr-generator/'),
    'settings/index.html': page('/settings/'), // never opt in, even on an older indexable rendering
    '404.html': page('/'),
    'unlisted/index.html': page('/unlisted/'),
    ...overrides,
  };
  return renderSitemap({ tools, paths: routes }, key => {
    if (files[key] === undefined) throw Object.assign(Error(key), { code: 'ENOENT' });
    return files[key];
  });
}

test('real source has one tool and one route per canonical slug', () => {
  const authored = inventory(process.cwd());
  assert.equal(authored.paths.length, new Set(authored.paths).size);
  assert.ok(authored.paths.includes('/category/audio-and-video/'));
  assert.ok(!authored.paths.includes('/category/media-and-audio/'));
  assert.equal(authored.tools.find(t => t.slug === 'subtitle-case-converter').category, 'Audio & Video');
  assert.equal(authored.paths.filter(p => p === '/pdf-editor-pro/').length, 1);
  assert.ok(authored.paths.every(p => !/^\/(?:settings|404)\/|^\/tools\/.+/.test(p)));
});

test('root, language hub, category, guide, directory and tool only; stable, no fabricated dates', () => {
  const xml = render();
  assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]), paths.map(p => site + p));
  assert.equal(xml, render());
  assert.doesNotMatch(xml, /lastmod|changefreq|priority|settings|qr-code-generator|tools\/merge-pdf|404|unlisted/);
  assert.equal(render({ [file]: head('<!-- <meta name=robots content=noindex> --><script type="application/json">"noindex"</script>') }), xml);
});

for (const [name, html, reason] of [
  ['missing', undefined, /missing rendered/],
  ['meta refresh (live-style prefixed tool shell)', head('<meta content="0;url=/merge-pdf/" http-equiv="refresh"><meta name=robots content=noindex>'), /meta refresh/],
  ['script-only relay', head('<script>location.replace("/elsewhere/")</script>'), /script redirect/],
  ['nonself 200 alias', page('/qr-generator/'), /self-canonical/],
  ['no canonical', base.replace(link(route), ''), /self-canonical/],
  ['duplicate canonical', head(link(route)), /self-canonical/],
  ['canonical outside head', base.replace(link(route), '').replace('</body>', link(route) + '</body>'), /self-canonical/],
  ['wrong host', base.replace(site, 'https://other.invalid'), /self-canonical/],
  ['wrong protocol', base.replace(site, 'http://zeropdf.cv'), /self-canonical/],
  ['wrong slash', page('/merge-pdf'), /self-canonical/],
  ['query', page(route + '?x=y'), /self-canonical/],
  ['fragment', page(route + '#a'), /self-canonical/],
  ['conflicting meta', head('<META CoNtEnT="follow, NOINDEX" NAME=Robots>'), /meta noindex/],
  ['crawler none', head('<meta content=none name=Googlebot>'), /meta noindex/],
  ['bing noindex', head('<meta content=noindex name=Bingbot>'), /meta noindex/],
  ['missing body', base.split('<body>')[0], /stub/],
  ['empty content', base.replace(/<h1>.*?<\/h1>/, ''), /stub/],
  ['soft 404 title', base.replace('Real page', 'Page not found — ZeroPDF'), /stub/],
  ['soft 404 heading', base.replace('Merge PDF', "That page doesn't exist"), /stub/],
]) test(name + ' blocks the full output', () => assert.throws(() => render({ [file]: html }), reason));

for (const [name, key, rules, reason] of [
  ['real 308', '_redirects', '/tools/ /some-other-page/ 308', /Pages redirect/],
  ['exact', '_redirects', '/merge-pdf/ /target/ 301', /Pages redirect/],
  ['splat', '_redirects', '/category/* /new/:splat 302', /Pages redirect/],
  ['placeholder', '_redirects', '/category/:slug/ /new/:slug/', /Pages redirect/],
  ['proxy', '_redirects', '/merge-pdf/ /target/ 200', /Pages redirect/],
  ['global header', '_headers', '/*\n  X-Robots-Tag: noindex', /X-Robots-Tag/],
  ['targeted header', '_headers', 'https://zeropdf.cv/merge-pdf/\n  x-robots-tag: googlebot: none', /X-Robots-Tag/],
  ['named header', '_headers', '/category/:name/\n  X-Robots-Tag: noindex', /X-Robots-Tag/],
  ['HTTP refresh', '_headers', '/merge-pdf/\n  Refresh: 0;url=/elsewhere/', /HTTP refresh/],
  ['HTTP canonical', '_headers', '/merge-pdf/\n  Link: </alias/>; rel="canonical"', /HTTP canonical/],
  ['crawler block', 'robots.txt', 'User-agent: *\nAllow: /\nDisallow: /merge-pdf/', /robots.txt/],
  ['crawler wildcard', 'robots.txt', 'User-agent: Bingbot\nDisallow: /*-pdf/$', /robots.txt/],
  ['crawler scoped block', 'robots.txt', 'User-agent: *\nAllow: /\nUser-agent: Googlebot\nDisallow: /guides', /robots.txt/],
  ['stale search', 'search-index.json', '[]', /Search catalog/],
  ['stale category', 'search-index.json', '[{"s":"merge-pdf","c":"Media & Audio"}]', /Search catalog/],
  ['duplicate search', 'search-index.json', '[{"s":"merge-pdf","c":"Essential PDF"},{"s":"merge-pdf","c":"Essential PDF"}]', /Search catalog/],
]) test(name + ' blocks mismatched static delivery', () => assert.throws(() => render({ [key]: rules }), reason));

test('specific allow and query-only blocks preserve clean paths', () => {
  assert.equal(render({ 'robots.txt': 'User-agent: *\nDisallow: /merge\nAllow: /merge-pdf/\nDisallow: /*?ref=' }), render());
});
test('ghost category and duplicate registry entries fail closed', () => {
  assert.throws(() => render({}, [...paths, '/category/media-and-audio/']), /missing rendered HTML/);
  assert.throws(() => render({}, [...paths, route]), /Duplicate/);
  assert.throws(() => render({}, paths.slice(0, -1)), /Tool missing/);
});
for (const path of ['/tools', '/tools/merge-pdf/', '/404/', '/settings/', '//double/', '/a/../', '/%66/', '/a/?q=1', '/a/#hash', site + '/'])
  test('reject reserved or noncanonical ' + path, () => assert.throws(() => render({}, [...paths, path]), /Invalid or reserved/));
