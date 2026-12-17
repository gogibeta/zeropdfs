// Release gate for ZeroPDF's static, trailing-slash Cloudflare Pages output.
// This proves eligibility in the artifact, NOT a 200 response from the CDN.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'parse5';
import ts from 'typescript';

const SITE = 'https://zeropdf.cv';
const denied = /(?:^|[\s,:])(?:noindex|none)(?:$|[\s,;])/i;
const literal = (s) => s.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&');

// Read authored arrays, not regex hits in comments, and never execute data as code.
// A migration from literals to computed declarations must update this reader.
function declarations(source, file) {
  const ast = ts.createSourceFile(file, fs.readFileSync(path.join(source, file), 'utf8'), ts.ScriptTarget.Latest);
  if (ast.parseDiagnostics.length) throw Error('Cannot parse ' + file);
  return ast.statements.filter(ts.isVariableStatement).flatMap(s => [...s.declarationList.declarations]);
}

function data(source, file) {
  const vars = declarations(source, file);
  const string = node => {
    if (!node || !ts.isStringLiteral(node)) throw Error('Expected literal string in ' + file);
    return node.text;
  };
  return (name, fields = []) => {
    const a = vars.find(d => d.name.text === name)?.initializer;
    if (!a || !ts.isArrayLiteralExpression(a) || !a.elements.length) throw Error('Missing array: ' + name);
    return a.elements.map(row => {
      if (!fields.length) return string(row);
      if (!ts.isObjectLiteralExpression(row)) throw Error('Expected object in ' + name);
      return Object.fromEntries(fields.map(k => [k, string(row.properties.find(p => p.name?.text === k)?.initializer)]));
    });
  };
}

const slugify = c => c.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Only these authored destinations are eligible. Never harvest all *.html:
// /tools/<slug>/ relay pages, merged names, /settings/ and /404 are not pages to list.
export function inventory(source) {
  const catalog = data(source, 'src/data/tools.ts');
  const categories = catalog('CATEGORIES');
  const tools = catalog('TOOLS', ['slug', 'category']);
  const paths = data(source, 'src/data/i18n.ts')('LANGUAGES', ['path']).map(lang => lang.path);
  if (!paths.includes('/')) throw Error('Missing home hub');
  for (const category of categories) paths.push('/category/' + slugify(category) + '/');
  for (const page of ['tools', 'about', 'ilovepdf-alternative', 'smallpdf-alternative',
    'adobe-acrobat-alternative', 'guides', 'guides/fix-validity-unknown-pdf',
    'guides/digilocker-pdf-signature-verify', 'guides/certificate-authorities']) paths.push('/' + page + '/');
  for (const type of ['sign', 'upload', 'state', 'error']) {
    const rows = data(source, 'src/data/' + type + 'Guides.ts')(type.toUpperCase() + '_GUIDES', ['slug']);
    for (const { slug } of rows) paths.push('/guides/' + (type === 'sign' ? '' : type + '/') + slug + '/');
  }
  for (const { slug, category } of tools) {
    if (!/^[a-z0-9-]+$/.test(slug)) throw Error('Not a single tool slug: ' + slug);
    if (!categories.includes(category)) throw Error(slug + ': undeclared category ' + category);
    paths.push('/' + slug + '/');
  }
  // Engine aliases that remain catalog entries must never be promoted to canonical pages.
  const slugs = new Set(tools.map(t => t.slug));
  for (const { name, initializer } of declarations(source, 'src/lib/slugAliases.ts')) {
    if (!/_(ALIAS|REDIRECTS)$/.test(name.text)) continue;
    if (!ts.isObjectLiteralExpression(initializer)) throw Error('Expected alias map: ' + name.text);
    for (const entry of initializer.properties) {
      const alias = entry.name?.text, target = entry.initializer?.text;
      if (!alias || !target) throw Error('Invalid alias in ' + name.text);
      if (alias !== target && slugs.has(alias) && slugs.has(target))
        throw Error('Resolve alias in tool catalog: ' + alias + ' -> ' + target);
    }
  }
  return { paths, tools };
}

// Pages supports exact paths, :named segments and splats; a matching proxy
// rewrite is also not proof of serving the self-canonical static document.
function pagesPattern(pattern) {
  const re = new RegExp('^' + pattern.split(/(\*|:[a-zA-Z]\w*)/).map(part =>
    part === '*' ? '.*' : part.startsWith(':') ? '[^/]+' : literal(part)).join('') + '$');
  return route => re.test(pattern.startsWith('https://') ? SITE + route : route);
}

function policy(read) {
  const lines = name => read(name).split(/\r?\n/).map(l => l.replace(/#.*/, '')).filter(l => l.trim());
  const redirects = lines('_redirects').map(l => pagesPattern(l.trim().split(/\s+/)[0]));
  const headers = [];
  let applies;
  for (const line of lines('_headers')) {
    if (!/^\s/.test(line)) applies = pagesPattern(line.trim());
    else {
      const reason = /^\s*X-Robots-Tag\s*:/i.test(line) && denied.test(line) ? 'X-Robots-Tag' :
        /^\s*Refresh\s*:/i.test(line) ? 'HTTP refresh' :
        /^\s*Link\s*:.+rel\s*=\s*["']?canonical\b/i.test(line) ? 'HTTP canonical in addition to HTML' : null;
      if (reason && !applies) throw Error(reason + ' without path');
      if (reason) headers.push({ applies, reason });
    }
  }
  // Ignore the query-only restrictions in this project's robots.txt. Check
  // longest-match Allow/Disallow for * and the major search engine groups.
  const groups = [];
  for (const line of lines('robots.txt')) {
    const m = /^\s*(user-agent|allow|disallow)\s*:\s*(.*?)\s*$/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase(), value = m[2];
    if (key === 'user-agent') {
      if (!groups.length || groups.at(-1).rules.length) groups.push({ agents: [], rules: [] });
      groups.at(-1).agents.push(value.toLowerCase());
    } else if (value && groups.length) {
      const exact = value.endsWith('$');
      const pattern = (exact ? value.slice(0, -1) : value).split('*').map(literal).join('.*');
      groups.at(-1).rules.push({ re: new RegExp('^' + pattern + (exact ? '$' : '')),
        length: value.length, allow: key === 'allow' });
    }
  }
  const crawlerRules = ['*', 'googlebot', 'bingbot'].map(agent => {
    const own = groups.filter(g => g.agents.includes(agent));
    return (own.length ? own : groups.filter(g => g.agents.includes('*'))).flatMap(g => g.rules)
      .sort((a, b) => b.length - a.length || Number(b.allow) - Number(a.allow));
  });
  return route => {
    if (redirects.some(match => match(route))) return 'Pages redirect or rewrite';
    const blocked = headers.find(h => h.applies(route));
    if (blocked) return blocked.reason;
    if (crawlerRules.some(rules => rules.find(r => r.re.test(route))?.allow === false)) return 'robots.txt';
  };
}

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes || []) yield* elements(child);
}
const attr = (node, name) => node.attrs.find(a => a.name === name)?.value || '';
const contents = node => node.nodeName === '#text' ? node.value : (node.childNodes || []).map(contents).join('');
const soft404 = /^(?:404(?:$|\s|:)|(?:page )?not found\b|that page doesn['’]t exist\b|redirecting\b|coming soon$)/i;

function pageProblem(html, route) {
  const page = parse(html);
  const nodes = [...elements(page)];
  const canonical = [];
  let title, h1;
  for (const node of nodes) {
    if (node.tagName === 'meta') {
      if (attr(node, 'http-equiv').trim().toLowerCase() === 'refresh') return 'meta refresh';
      if (/^(robots|googlebot|bingbot)$/i.test(attr(node, 'name').trim()) && denied.test(attr(node, 'content'))) return 'meta noindex';
    }
    if (node.tagName === 'link' && attr(node, 'rel').toLowerCase().split(/\s+/).includes('canonical')) canonical.push(node);
    if (node.tagName === 'title' && node.parentNode?.tagName === 'head') title = contents(node).trim();
    if (node.tagName === 'main' && !h1) {
      const heading = [...elements(node)].find(n => n.tagName === 'h1');
      if (heading) h1 = contents(heading).trim();
    }
    if (node.tagName === 'script' && /^\s*(?:(?:window|document)\.)?location(?:\.(?:replace|assign)\s*\(|(?:\.href)?\s*=)/.test(contents(node)))
      return 'script redirect';
  }
  if (canonical.length !== 1 || canonical[0].parentNode?.tagName !== 'head' ||
    attr(canonical[0], 'href') !== SITE + route) return 'expected one exact self-canonical';
  if (!title || !h1 || soft404.test(title) || soft404.test(h1))
    return 'empty, stub or not-found template';
}

// Failed required pages block the release, never publish a silent partial list.
// This site's URL grammar also excludes dot segments, percent aliases,
// alternate origins, query strings, fragments and missing/doubled slashes.
export function renderSitemap({ paths, tools }, read) {
  const checks = policy(read);
  const index = JSON.parse(read('search-index.json'));
  const toolMap = new Map(tools.map(t => [t.slug, t.category]));
  if (toolMap.size !== tools.length || index.length !== tools.length ||
    new Set(index.map(t => t.s)).size !== tools.length || index.some(t => !toolMap.has(t.s) || toolMap.get(t.s) !== t.c))
    throw Error('Search catalog does not match distinct authored tools and categories');
  const seen = new Set();
  const issues = [];
  for (const route of paths) {
    if (!/^\/(?:[a-z0-9-]+\/)*$/.test(route) || /^\/(?:404|settings)(?:\/|$)|^\/tools\/.+/.test(route))
      throw Error('Invalid or reserved sitemap route: ' + route);
    if (seen.has(route)) throw Error('Duplicate sitemap route: ' + route);
    seen.add(route);
    let problem = checks(route);
    if (!problem) {
      try { problem = pageProblem(read(route.slice(1) + 'index.html'), route); }
      catch (e) { if (e.code !== 'ENOENT') throw e; problem = 'missing rendered HTML'; }
    }
    if (problem) issues.push(route + ': ' + problem);
  }
  if (issues.length) throw Error(issues.length + ' blocked sitemap routes: ' + issues.slice(0, 15).join('; '));
  if (tools.some(t => !seen.has('/' + t.slug + '/'))) throw Error('Tool missing from route inventory');
  if (!seen.has('/') || !tools.length || seen.size > 50000) throw Error('Invalid inventory size or missing home');
  // Path grammar contains no XML metacharacters. Do not manufacture per-URL
  // lastmod dates on every build: no page-level edit history exists here.
  const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...[...seen].map(route => '  <url><loc>' + SITE + route + '</loc></url>'), '</urlset>', ''].join('\n');
  if (Buffer.byteLength(xml) > 50 * 1024 * 1024) throw Error('Sitemap requires sharding');
  return xml;
}

export function finalizeSitemap(root = process.cwd()) {
  const dist = path.join(root, 'dist');
  const manifest = inventory(root);
  const xml = renderSitemap(manifest, file => fs.readFileSync(path.join(dist, file), 'utf8'));
  // Refresh the local dev mirror only from the validated deploy artifact.
  for (const dir of [dist, path.join(root, 'public')]) {
    const dest = path.join(dir, 'sitemap.xml');
    fs.writeFileSync(dest + '.tmp', xml, { flag: 'wx' });
    fs.renameSync(dest + '.tmp', dest);
  }
  console.log('Sitemap verified: ' + manifest.paths.length + ' canonical URLs (' +
    manifest.tools.length + ' tools, ' + (manifest.paths.length - manifest.tools.length) + ' other pages).');
}
