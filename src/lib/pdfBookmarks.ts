import {
  PDFDocument, PDFName, PDFNumber, PDFDict, PDFArray, PDFHexString, PDFNull,
} from 'pdf-lib';
import JSZip from 'jszip';
import { stripExt } from './sanitize';
import { loadPdfJs, extractAllPagesText, splitPdfToZip } from './pdfEngine';

/**
 * PDF bookmarks (document outline) creator/editor — batch 98.
 *
 * pdf-lib has no outline API, so the outline tree is written with its
 * low-level object model: a /Outlines root in the catalog plus one
 * dictionary per bookmark linked Parent/Prev/Next/First/Last with an
 * open /Count, exactly as ISO 32000 §12.3.3 requires. Titles are stored
 * as UTF-16BE hex strings so non-Latin titles survive. Reading uses
 * pdf.js getOutline(), which resolves named destinations for us.
 */

export interface BookmarkEntry {
  title: string;
  /** 1-based target page. */
  page: number;
  /** 1 = top level (chapter), 2 = section, … */
  level: number;
  bold?: boolean;
  italic?: boolean;
}

interface OutlineItem {
  title: string;
  dest?: string | unknown[] | null;
  items?: OutlineItem[];
  bold?: boolean;
  italic?: boolean;
}

/** Read the existing outline (nested, with levels). Empty array = none. */
export async function readBookmarks(
  bytes: Uint8Array,
  password?: string,
  onlyResolved = false,
): Promise<{ entries: BookmarkEntry[]; pageCount: number }> {
  const pdf = await loadPdfJs(bytes, password);
  const entries: BookmarkEntry[] = [];
  const walk = async (items: OutlineItem[], level: number): Promise<void> => {
    for (const it of items || []) {
      let page = 0;
      try {
        const dest = typeof it.dest === 'string' ? await pdf.getDestination(it.dest) : it.dest;
        if (dest && dest[0] != null) {
          const index = typeof dest[0] === 'number' ? dest[0] : await pdf.getPageIndex(dest[0] as never);
          if (Number.isInteger(index) && index >= 0 && index < pdf.numPages) page = index + 1;
        }
      } catch { /* unresolved destinations belong in the editor only */ }
      if (!page && onlyResolved) {
        if (it.items?.length) await walk(it.items, level);
        continue;
      }
      entries.push({
        title: (it.title || '').trim() || '(untitled)',
        page: page || 1,
        level,
        bold: !!it.bold,
        italic: !!it.italic,
      });
      if (it.items?.length) await walk(it.items, level + 1);
    }
  };
  try {
    const outline = await pdf.getOutline().catch(() => null);
    if (outline) await walk(outline as OutlineItem[], 1);
    return { entries, pageCount: pdf.numPages };
  } finally {
    await pdf.loadingTask.destroy();
  }
}

/** Only copy local page destinations. External links and unsupported actions
 * must never become spurious bookmarks pointing to page 1. */
export async function copyableBookmarks(doc: PDFDocument, bytes: Uint8Array): Promise<BookmarkEntry[]> {
  if (!doc.catalog.has(PDFName.of('Outlines'))) return [];
  return (await readBookmarks(bytes, undefined, true)).entries;
}

/** Keys and values are one-based. Promote a child when its parent was
 * omitted, without accidentally nesting it under the preceding chapter. */
export function remapBookmarks(entries: BookmarkEntry[], map: Map<number, number>): BookmarkEntry[] {
  const out: BookmarkEntry[] = [];
  const kept: number[] = [];
  for (const e of entries) {
    while (kept.length && kept[kept.length - 1] >= e.level) kept.pop();
    const page = map.get(e.page);
    if (page === undefined) continue;
    out.push({ ...e, page, level: kept.length + 1 });
    kept.push(e.level);
  }
  return out;
}

/** By default, split at top-level local bookmarks. Keep nested navigation
 * inside each part, and optionally make its destinations split points too. */
export async function splitPdfAtBookmarks(
  bytes: Uint8Array, baseName: string, includeNested = false,
): Promise<{ zip: Blob; partCount: number }> {
  const { entries, pageCount } = await readBookmarks(bytes, undefined, true);
  const starts = [1, ...new Set(entries
    .filter(entry => entry.page > 1 && (includeNested || entry.level === 1))
    .map(entry => entry.page))].sort((a, b) => a - b);
  if (starts.length === 1) {
    const zip = new JSZip();
    zip.file(`${stripExt(baseName)}_part_01.pdf`, bytes);
    return { zip: await zip.generateAsync({ type: 'blob' }), partCount: 1 };
  }
  const parts = starts.map((page, i) => Array.from({ length: (starts[i + 1] ?? pageCount + 1) - page }, (_, j) => page + j));
  const zip = await splitPdfToZip(bytes, baseName, parts, (doc, pages) => {
    const map = new Map(pages.map((page, i) => [page, i + 1]));
    const retained = remapBookmarks(entries, map);
    if (retained.length) writeBookmarks(doc, retained);
  });
  return { zip, partCount: parts.length };
}

/**
 * Normalise a flat entry list so the tree is well-formed: drop blank
 * titles, clamp pages into range, first entry is level 1, and a level
 * may rise by at most one step at a time (a jump 1→3 would orphan the
 * entry — readers hide or crash on it).
 */
export function normalizeBookmarks(entries: BookmarkEntry[], pageCount: number): BookmarkEntry[] {
  const out: BookmarkEntry[] = [];
  let prevLevel = 0;
  for (const e of entries) {
    const title = (e.title || '').trim();
    if (!title) continue;
    const page = Math.min(Math.max(1, Math.round(e.page) || 1), Math.max(1, pageCount));
    let level = Math.min(Math.max(1, Math.round(e.level) || 1), 6);
    if (out.length === 0) level = 1;
    else if (level > prevLevel + 1) level = prevLevel + 1;
    out.push({ title, page, level, bold: !!e.bold, italic: !!e.italic });
    prevLevel = level;
  }
  return out;
}

/**
 * Parse a pasted table of contents. One bookmark per line; nesting from
 * leading spaces/tabs, "- " bullets or "# " heading marks; the page
 * number may trail as "Title | 12", "Title … 12", "Title - 12",
 * "Title (p. 12)" or a tab + number. Lines without a page number point
 * at page 1 so the user can fill them in.
 */
export function parseBookmarkText(text: string, pageCount: number): BookmarkEntry[] {
  const entries: BookmarkEntry[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    if (!rawLine.trim()) continue;
    let line = rawLine.replace(/\t/g, '  ');
    let level = 1;
    const indent = line.match(/^( +)/)?.[1].length || 0;
    if (indent >= 2) level = 1 + Math.floor(indent / 2);
    line = line.trim();
    const hashes = line.match(/^(#{1,6})\s+/)?.[1].length;
    if (hashes) { level = hashes; line = line.replace(/^#{1,6}\s+/, ''); }
    const bullets = line.match(/^((?:[-*•]\s+)+)/)?.[1];
    if (bullets) {
      level = Math.max(level, (bullets.match(/[-*•]/g) || []).length);
      line = line.replace(/^(?:[-*•]\s+)+/, '');
    }
    let page = 1;
    const pageMatch =
      line.match(/^(.*?)[\s.…·]*(?:\||-|–|—|:)?\s*\(?p\.?\s*(\d+)\)?\s*$/i) ||
      line.match(/^(.*?)\s*(?:\||\t)\s*(\d+)\s*$/) ||
      line.match(/^(.*?)[\s.…·]{2,}(\d+)\s*$/) ||
      line.match(/^(.*?)\s+[-–—]\s+(\d+)\s*$/);
    if (pageMatch && pageMatch[1].trim()) {
      line = pageMatch[1].trim();
      page = parseInt(pageMatch[2], 10) || 1;
    }
    if (line) entries.push({ title: line, page, level });
  }
  return normalizeBookmarks(entries, pageCount);
}

/** Serialise back to the paste format (round-trips through the parser). */
export function bookmarksToText(entries: BookmarkEntry[]): string {
  return entries
    .map((e) => `${'  '.repeat(Math.max(0, e.level - 1))}${e.title} | ${e.page}`)
    .join('\n');
}

interface TreeNode {
  entry: BookmarkEntry;
  children: TreeNode[];
}

function buildTree(entries: BookmarkEntry[]): TreeNode[] {
  const roots: TreeNode[] = [];
  const stack: TreeNode[] = [];
  for (const entry of entries) {
    const node: TreeNode = { entry, children: [] };
    while (stack.length >= entry.level) stack.pop();
    if (stack.length) stack[stack.length - 1].children.push(node);
    else roots.push(node);
    stack.push(node);
  }
  return roots;
}

function countDescendants(node: TreeNode): number {
  return node.children.reduce((n, c) => n + 1 + countDescendants(c), 0);
}

/**
 * Write `entries` as the document outline, replacing any existing one.
 * An empty list removes the outline. `openPanel` sets /PageMode
 * /UseOutlines so readers show the bookmarks sidebar on open.
 * Page content is untouched — this only adds outline objects.
 */
export async function applyBookmarks(
  bytes: Uint8Array,
  entries: BookmarkEntry[],
  openPanel = true,
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  writeBookmarks(doc, entries, openPanel);
  return doc.save({ useObjectStreams: true });
}

/** Attach an outline before saving a copied document; avoids a second parse. */
export function writeBookmarks(doc: PDFDocument, entries: BookmarkEntry[], openPanel = false): void {
  const pageCount = doc.getPageCount();
  const clean = normalizeBookmarks(entries, pageCount);
  const catalog = doc.catalog;
  if (!clean.length) {
    catalog.delete(PDFName.of('Outlines'));
    catalog.delete(PDFName.of('PageMode'));
    return;
  }
  const ctx = doc.context;
  const roots = buildTree(clean);
  const rootRef = ctx.nextRef();
  const root = PDFDict.withContext(ctx);
  root.set(PDFName.of('Type'), PDFName.of('Outlines'));

  const writeSiblings = (nodes: TreeNode[], parentRef: ReturnType<typeof ctx.nextRef>) => {
    const refs = nodes.map(() => ctx.nextRef());
    nodes.forEach((node, i) => {
      const dict = PDFDict.withContext(ctx);
      dict.set(PDFName.of('Title'), PDFHexString.fromText(node.entry.title));
      dict.set(PDFName.of('Parent'), parentRef);
      if (i > 0) dict.set(PDFName.of('Prev'), refs[i - 1]);
      if (i < nodes.length - 1) dict.set(PDFName.of('Next'), refs[i + 1]);
      const page = doc.getPage(node.entry.page - 1);
      const dest = PDFArray.withContext(ctx);
      dest.push(page.ref);
      dest.push(PDFName.of('XYZ'));
      dest.push(PDFNull);
      dest.push(PDFNumber.of(Math.round(page.getHeight())));
      dest.push(PDFNull);
      dict.set(PDFName.of('Dest'), dest);
      const flags = (node.entry.italic ? 1 : 0) + (node.entry.bold ? 2 : 0);
      if (flags) dict.set(PDFName.of('F'), PDFNumber.of(flags));
      if (node.children.length) {
        const { first, last } = writeSiblings(node.children, refs[i]);
        dict.set(PDFName.of('First'), first);
        dict.set(PDFName.of('Last'), last);
        // Positive Count = open: all descendants visible.
        dict.set(PDFName.of('Count'), PDFNumber.of(countDescendants(node)));
      }
      ctx.assign(refs[i], dict);
    });
    return { first: refs[0], last: refs[refs.length - 1] };
  };

  const { first, last } = writeSiblings(roots, rootRef);
  root.set(PDFName.of('First'), first);
  root.set(PDFName.of('Last'), last);
  root.set(PDFName.of('Count'), PDFNumber.of(clean.length));
  ctx.assign(rootRef, root);
  catalog.set(PDFName.of('Outlines'), rootRef);
  if (openPanel) catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
}

/**
 * Heuristic chapter detection from page text: lines that look like
 * "Chapter 3 …", "Part II …", "Section 2.1 …", "Appendix A …" or a
 * numbered heading "3.2 Title" near the top of a page. One bookmark per
 * match; duplicates on the same page keep the first.
 */
export async function detectChapterBookmarks(bytes: Uint8Array): Promise<BookmarkEntry[]> {
  const pages = await extractAllPagesText(bytes);
  const entries: BookmarkEntry[] = [];
  const seen = new Set<string>();
  const chapterRe = /^(chapter|part|unit|module|lesson|appendix|section)\s+([0-9]+|[ivxlc]+|[a-z])\b[:.\-–—]?\s*(.{0,80})$/i;
  const numberedRe = /^(\d+(?:\.\d+){0,2})\s+([A-Z][A-Za-z0-9 ,:;'()\-]{2,70})$/;
  pages.forEach((text, idx) => {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 12);
    for (const line of lines) {
      const cm = line.match(chapterRe);
      const nm = cm ? null : line.match(numberedRe);
      if (!cm && !nm) continue;
      const title = line.replace(/\s+/g, ' ').slice(0, 90);
      const key = `${idx + 1}:${title.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const level = cm
        ? (/^(section)$/i.test(cm[1]) ? 2 : 1)
        : Math.min(3, (nm![1].match(/\./g) || []).length + 1);
      entries.push({ title, page: idx + 1, level });
      break; // one heading per page keeps the list clean
    }
  });
  return normalizeBookmarks(entries, pages.length);
}
