import {
  PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNull, PDFNumber,
  PDFPage, PDFRef, PDFString, type PDFObject,
} from 'pdf-lib';

type View = 'XYZ' | 'Fit' | 'FitH' | 'FitV' | 'FitR' | 'FitB' | 'FitBH' | 'FitBV';
type Destination = { page: number; view: View; args: Array<number | null> };
type Outline = { title: string; flags: number; to?: Destination; kids: Outline[] };
type Link = { rect: readonly number[]; to: Destination };
export type NavigationReport = { outlines: number; links: number; skipped: number };
type MappedOutline = { title: string; flags: number; to: Destination; kids: MappedOutline[] };

const arity: Record<View, number> = { XYZ: 3, Fit: 0, FitH: 1, FitV: 1, FitR: 4, FitB: 0, FitBH: 1, FitBV: 1 };
const N = (s: string) => PDFName.of(s);

export function captureCopiedNavigation(doc: PDFDocument) {
  const lookup = (obj: PDFObject | undefined) => doc.context.lookup(obj);
  const dict = (obj: PDFObject | undefined) => {
    const found = lookup(obj);
    return found instanceof PDFDict ? found : undefined;
  };
  const text = (obj: PDFObject | undefined) => {
    const t = lookup(obj);
    if (t instanceof PDFName || t instanceof PDFHexString || t instanceof PDFString) {
      try { return t.decodeText(); } catch { return undefined; }
    }
  };
  const refs = new Map(doc.getPages().map((p, i) => [p.ref.toString(), i]));
  const names = new Map<string, PDFObject | null>();
  const remember = (name: string, value: PDFObject) => {
    // Never choose arbitrarily between colliding definitions.
    if (names.size < 20_000 || names.has(name)) names.set(name, names.has(name) ? null : value);
  };
  const legacy = dict(doc.catalog.get(N('Dests')));
  for (const [k, v] of legacy?.entries() ?? []) remember(k.decodeText(), v);
  const nameTree = dict(dict(doc.catalog.get(N('Names')))?.get(N('Dests')));
  const visitedNames = new Set<PDFDict>();
  const walkNames = (item: PDFDict | undefined, depth: number) => {
    if (!item || depth > 64 || visitedNames.size >= 20_000 || visitedNames.has(item)) return;
    visitedNames.add(item);
    const ns = lookup(item.get(N('Names')));
    if (ns instanceof PDFArray) {
      for (let i = 0; i + 1 < ns.size() && i < 40_000; i += 2) {
        const name = text(ns.get(i));
        if (name !== undefined) remember(name, ns.get(i + 1));
      }
    }
    const kids = lookup(item.get(N('Kids')));
    if (kids instanceof PDFArray) {
      for (let i = 0; i < kids.size() && i < 20_000 && visitedNames.size < 20_000; i++) walkNames(dict(kids.get(i)), depth + 1);
    }
  };
  walkNames(nameTree, 0);

  const decode = (ref: PDFObject | undefined, depth = 0): Destination | undefined => {
    if (depth > 12) return;
    const value = lookup(ref);
    if (value instanceof PDFDict) return decode(value.get(N('D')), depth + 1);
    if (!(value instanceof PDFArray)) {
      const key = text(value);
      const other = key === undefined ? undefined : names.get(key);
      return other ? decode(other, depth + 1) : undefined;
    }
    if (value.size() < 2 || value.size() > 6) return;
    const page = value.get(0);
    const kind = lookup(value.get(1));
    if (!(page instanceof PDFRef) || !(kind instanceof PDFName)) return;
    const index = refs.get(page.toString());
    const view = kind.decodeText() as View;
    if (index === undefined || !Object.hasOwn(arity, view) || value.size() !== arity[view] + 2) return;
    const args: Array<number | null> = [];
    for (let i = 2; i < value.size(); i++) {
      const x = lookup(value.get(i));
      if (x === PDFNull && view !== 'FitR') args.push(null);
      else if (x instanceof PDFNumber && Number.isFinite(x.asNumber())) args.push(x.asNumber());
      else return;
    }
    if (view === 'FitR' && !((args[0] as number) < (args[2] as number) &&
        (args[1] as number) < (args[3] as number))) return;
    if (view === 'XYZ' && args[2] !== null && args[2] < 0) return;
    return { page: index, view, args };
  };
  const local = (node: PDFDict): Destination | undefined => {
    const direct = node.get(N('Dest'));
    const actionRef = node.get(N('A'));
    if (direct && actionRef) return; // Conflicting action/dest; don't guess.
    if (direct) return decode(direct);
    const action = dict(actionRef);
    if (!action || lookup(action.get(N('S'))) !== N('GoTo')) return;
    return decode(action.get(N('D')));
  };

  const visited = new Set<PDFDict>();
  let rejectedOutlines = 0;
  const readOutline = (first: PDFObject | undefined, depth: number): Outline[] => {
    const rows: Outline[] = [];
    let item = dict(first);
    while (item) {
      if (visited.has(item) || visited.size >= 20_000 || depth > 64) {
        rejectedOutlines++; break;
      }
      visited.add(item);
      const title = text(item.get(N('Title')))?.trim() || '(untitled)';
      const flags = lookup(item.get(N('F')));
      const to = local(item);
      const kids = readOutline(item.get(N('First')), depth + 1);
      rows.push({ title, flags: flags instanceof PDFNumber ? flags.asNumber() & 3 : 0, to, kids });
      item = dict(item.get(N('Next')));
    }
    return rows;
  };
  const outline = readOutline(dict(doc.catalog.get(N('Outlines')))?.get(N('First')), 1);
  const isLink = (obj: PDFObject) => {
    const d = dict(obj);
    return d !== undefined && lookup(d.get(N('Subtype'))) === N('Link');
  };

  const linkData = new Map<number, { links: Link[]; count: number }>();
  function readLinks(idx: number, page: PDFPage) {
    if (linkData.has(idx)) return;
    const annots = lookup(page.node.get(N('Annots')));
    if (!(annots instanceof PDFArray)) {
      linkData.set(idx, { links: [], count: 0 }); return;
    }
    const links: Link[] = [];
    let count = 0;
    for (const raw of annots.asArray()) {
      if (!isLink(raw)) continue;
      count++;
      const item = dict(raw)!;
      const to = local(item);
      const r = lookup(item.get(N('Rect')));
      if (!to || !(r instanceof PDFArray) || r.size() !== 4) continue;
      const rect = r.asArray().map(x => lookup(x)).map(x => x instanceof PDFNumber ? x.asNumber() : NaN);
      if (!rect.every(Number.isFinite) || rect[0] === rect[2] || rect[1] === rect[3]) continue;
      links.push({ rect, to });
    }
    linkData.set(idx, { links, count });
  }

  // Detach just /Link entries for this copy call so pdf-lib never imports
  // their foreign destination objects or action chains. Leave all other
  // annotations to existing pdf-lib behavior and restore the exact source.
  async function copyPages(out: PDFDocument, indices: number[]) {
    const restore = new Map<PDFPage, PDFObject>();
    try {
      for (const idx of new Set(indices)) {
        const p = doc.getPage(idx);
        const raw = p.node.get(N('Annots'));
        readLinks(idx, p);
        const all = lookup(raw);
        if (!raw || !(all instanceof PDFArray) || !all.asArray().some(isLink)) continue;
        const kept = PDFArray.withContext(doc.context);
        for (const value of all.asArray()) if (!isLink(value)) kept.push(value);
        restore.set(p, raw);
        p.node.set(N('Annots'), kept);
      }
      return await out.copyPages(doc, indices);
    } finally {
      for (const [p, raw] of restore) p.node.set(N('Annots'), raw);
    }
  }

  function attach(out: PDFDocument, pageMap: ReadonlyMap<number, number>, sameGeometry: boolean, report: NavigationReport) {
    const translate = (to: Destination | undefined): Destination | undefined => {
      if (!to) return;
      const page = pageMap.get(to.page);
      if (page === undefined) return;
      return sameGeometry ? { ...to, page } : { page, view: 'Fit', args: [] };
    };
    report.skipped += rejectedOutlines;
    const promote = (children: Outline[]): MappedOutline[] => children.flatMap(item => {
      const kids = promote(item.kids);
      const to = translate(item.to);
      if (!to) {
        // Omitting a page by choice is normal; unsupported destinations are reported.
        if (!item.to) report.skipped++;
        return kids;
      }
      report.outlines++;
      return [{ title: item.title, flags: item.flags, to, kids }];
    });
    for (const [from, newPage] of pageMap) {
      const input = linkData.get(from);
      if (!input) continue;
      report.skipped += sameGeometry ? input.count - input.links.length : input.count;
      if (!sameGeometry) continue;
      const outPage = out.getPage(newPage);
      for (const raw of input.links) {
        const to = translate(raw.to);
        if (!to) {
          report.skipped++; // an explicitly excluded destination must not point elsewhere
          continue;
        }
        const note = PDFDict.withContext(out.context);
        note.set(N('Type'), N('Annot'));
        note.set(N('Subtype'), N('Link'));
        note.set(N('Rect'), out.context.obj([...raw.rect]));
        note.set(N('Border'), out.context.obj([0, 0, 0]));
        note.set(N('Dest'), newDestination(out, to));
        outPage.node.addAnnot(out.context.register(note));
        report.links++;
      }
    }
    return promote(outline);
  }
  return { copyPages, attach };
}

function newDestination(out: PDFDocument, to: Destination): PDFArray {
  const a = PDFArray.withContext(out.context);
  a.push(out.getPage(to.page).ref);
  a.push(N(to.view));
  for (const arg of to.args) a.push(arg === null ? PDFNull : PDFNumber.of(arg));
  return a;
}

/** Writes local bookmarks only; all link/action objects remain inert here. */
export function writeCopiedNavigation(out: PDFDocument, roots: MappedOutline[]): void {
  if (!roots.length) return;
  const ctx = out.context;
  const rootRef = ctx.nextRef();
  const root = PDFDict.withContext(ctx);
  root.set(N('Type'), N('Outlines'));
  const siblings = (items: MappedOutline[], parent: PDFRef) => {
    const refs = items.map(() => ctx.nextRef());
    let count = refs.length;
    for (let i = 0; i < refs.length; i++) {
      const item = items[i];
      const d = PDFDict.withContext(ctx);
      d.set(N('Parent'), parent);
      d.set(N('Title'), PDFHexString.fromText(item.title));
      d.set(N('Dest'), newDestination(out, item.to));
      if (i) d.set(N('Prev'), refs[i - 1]);
      if (i + 1 < refs.length) d.set(N('Next'), refs[i + 1]);
      if (item.flags) d.set(N('F'), PDFNumber.of(item.flags));
      if (item.kids.length) {
        const children = siblings(item.kids, refs[i]);
        d.set(N('First'), children.first);
        d.set(N('Last'), children.last);
        d.set(N('Count'), PDFNumber.of(children.count));
        count += children.count;
      }
      ctx.assign(refs[i], d);
    }
    return { first: refs[0], last: refs[refs.length - 1], count };
  };
  const result = siblings(roots, rootRef);
  root.set(N('First'), result.first);
  root.set(N('Last'), result.last);
  root.set(N('Count'), PDFNumber.of(result.count));
  ctx.assign(rootRef, root);
  out.catalog.set(N('Outlines'), rootRef);
}

export function navigationMessage(r: NavigationReport): string {
  if (!r.outlines && !r.links && !r.skipped) return '';
  return ' Kept ' + r.outlines + ' local bookmark(s) and ' + r.links + ' page link(s).'
    + (r.skipped ? ' Omitted ' + r.skipped + ' unsupported or unavailable navigation item(s).' : '');
}
