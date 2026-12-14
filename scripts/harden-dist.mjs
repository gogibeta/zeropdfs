/**
 * Read-only production artifact gate. Client JS and WASM are intentionally
 * public. This checks for unintended map/private build artifacts, not for
 * secrecy. Never change an asset after its hashed filename has been assigned.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'acorn';

const mapDirective = /^\s*[#@]\s*sourceMappingURL\s*=/;
const mapFile = /\.map(?:\.(?:gz|br|zst))?$/i;
const privateDir = new Set(['.git', '.github', '.svn', '.hg', '.cache', '.idea', '.vscode', 'node_modules', '__pycache__']);
const privateFile = /^(?:\.env(?:\..+)?|\.ds_store|thumbs\.db|desktop\.ini|\.gitignore|\.npmrc|\.netrc|\.pypirc)$/i;

/** Comment content without delimiters, as parsed by the same token rules as JS. */
function jsHasMapReference(source, extension) {
  const sourceTypes = extension === '.mjs' ? ['module'] : extension === '.cjs' ? ['script'] : ['module', 'script'];
  for (const sourceType of sourceTypes) {
    let found = false;
    try {
      parse(source, {
        ecmaVersion: 'latest',
        sourceType,
        allowHashBang: true,
        allowReturnOutsideFunction: sourceType === 'script' && extension === '.cjs',
        onComment(_block, comment) { found ||= mapDirective.test(comment); },
      });
      return found;
    } catch {
      // Retry possible classic/UMD JavaScript in script mode. Do not emit
      // parser errors containing source text or accept bytes we could not check.
    }
  }
  return null;
}

const cssSpace = /[ \t\n\f\r]/;
const cssIdent = /[_a-z0-9\u0080-\uffff\\-]/i;

/** CSS external map annotations are block comments, not string/URL contents. */
function cssHasMapReference(source) {
  let quote = '';
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === '\\') {
      i += source[i + 1] === '\r' && source[i + 2] === '\n' ? 2 : 1;
      continue;
    }
    if (quote) {
      if (quote === ch) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      if (end < 0) return null;
      if (mapDirective.test(source.slice(i + 2, end))) return true;
      i = end + 1;
      continue;
    }
    if ((ch === 'u' || ch === 'U') && source.slice(i, i + 4).toLowerCase() === 'url(' &&
        (i === 0 || !cssIdent.test(source[i - 1]))) {
      let j = i + 4;
      while (j < source.length && cssSpace.test(source[j])) j++;
      if (source[j] !== '"' && source[j] !== "'") {
        // Raw URLs consume slash/star and parentheses as part of a URL token
        // until an unescaped right parenthesis, not as standalone comments.
        for (; j < source.length; j++) {
          if (source[j] === '\\') j++;
          else if (source[j] === ')') break;
        }
        if (j >= source.length) return null;
        i = j;
      }
    }
  }
  return quote ? null : false;
}

function note(problems, file, reason) { problems.push({file, reason}); }

export function auditRelease(dist) {
  const root = path.resolve(dist);
  const rootEntry = fs.lstatSync(root);
  if (!rootEntry.isDirectory() || rootEntry.isSymbolicLink()) throw new Error('Release output must be a real directory.');

  const problems = [];
  const stats = {files: 0, js: 0, css: 0, wasm: 0};
  const walk = (dir, parent) => {
    const entries = fs.readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    for (const ent of entries) {
      const relative = parent ? parent + '/' + ent.name : ent.name;
      const full = path.join(dir, ent.name);
      const lower = ent.name.toLowerCase();
      if (ent.isSymbolicLink() || (!ent.isFile() && !ent.isDirectory())) {
        note(problems, relative, 'unexpected non-regular release artifact');
        continue;
      }
      if (ent.isDirectory()) {
        if (privateDir.has(lower)) note(problems, relative, 'private/development directory in release output');
        else walk(full, relative);
        continue;
      }
      stats.files++;
      if (privateFile.test(ent.name)) {
        note(problems, relative, 'private/development file in release output');
        continue;
      }
      if (mapFile.test(ent.name)) {
        note(problems, relative, 'source-map file in release output');
        continue;
      }
      const ext = path.extname(lower);
      if (ext === '.wasm') stats.wasm++;
      const js = ext === '.js' || ext === '.mjs' || ext === '.cjs';
      if (!js && ext !== '.css') continue;
      stats[js ? 'js' : 'css']++;
      let content;
      try {
        content = new TextDecoder('utf-8', {fatal: true}).decode(fs.readFileSync(full));
      } catch {
        note(problems, relative, 'asset is not readable UTF-8');
        continue;
      }
      if (!content.includes('sourceMappingURL')) continue;
      const hasMap = js ? jsHasMapReference(content, ext) : cssHasMapReference(content);
      if (hasMap === true) note(problems, relative, 'sourceMappingURL comment in an executable/style asset');
      if (hasMap === null) note(problems, relative, 'could not safely check possible source-map annotation');
    }
  };
  walk(root, '');
  if (!stats.files && !problems.length) note(problems, '.', 'release directory is empty');
  return {problems, stats};
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const {problems, stats} = auditRelease('dist');
    if (problems.length) {
      for (const {file, reason} of problems) console.error('Release check:', JSON.stringify(file), '-', reason);
      process.exitCode = 1;
    } else {
      console.log('Release check passed:', stats.files, 'files;', stats.js, 'JS modules,', stats.css,
        'CSS and', stats.wasm, 'WASM files; no source-map or named private artifacts found. No files modified.');
    }
  } catch {
    console.error('Release check could not read the build output. Build dist/ first and check its permissions.');
    process.exitCode = 1;
  }
}
