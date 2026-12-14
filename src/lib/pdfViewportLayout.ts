import {
  PDFArray, PDFDict, PDFDocument, PDFName, PDFObjectCopier, PDFRawStream, PDFString,
  decodePDFRawStream, degrees, type PDFEmbeddedPage, type PDFPage,
} from 'pdf-lib';
import type { PageViewport, PDFDocumentProxy } from 'pdfjs-dist';
import { writeBookmarks, type BookmarkEntry } from './pdfBookmarks';

export interface PdfBounds { left: number; bottom: number; right: number; top: number }
interface ScreenBounds { left: number; top: number; right: number; bottom: number }
export interface Placement { dest: PDFPage; x: number; y: number; scale: number }

interface Link {
  rect: ScreenBounds;
  action: { uri: string } | { index: number };
}

export interface VisiblePageLayout {
  view: PageViewport;
  embedded: PDFEmbeddedPage | null;
  links: Link[];
}

function key(name: string) { return PDFName.of(name); }

/** PDF.js's viewport is the effective display region, including inherited
 * MediaBox/CropBox, rotation, and physical UserUnit. No pixels are copied. */
export function displayRectToPdf(
  view: PageViewport, left = 0, top = 0, right = view.width, bottom = view.height,
): PdfBounds {
  const a = view.convertToPdfPoint(left, top), b = view.convertToPdfPoint(right, bottom);
  return { left: Math.min(a[0], b[0]), bottom: Math.min(a[1], b[1]),
    right: Math.max(a[0], b[0]), top: Math.max(a[1], b[1]) };
}

export function assertUnsignedLayout(src: PDFDocument) {
  if (src.context.enumerateIndirectObjects().some(([, object]) => object instanceof PDFDict && object.has(key('ByteRange')))) {
    throw new Error('This PDF appears to be signed. Changing its page layout would invalidate the signature. No file was saved.');
  }
}

function layoutNotSupported(what: string): never {
  throw new Error(`This PDF has ${what} that cannot be preserved safely in a new layout. No file was saved.`);
}

function copySupportedCatalog(src: PDFDocument, out: PDFDocument) {
  assertUnsignedLayout(src);
  const acro = src.catalog.lookupMaybe(key('AcroForm'), PDFDict);
  if (acro?.has(key('XFA')) || (acro?.lookupMaybe(key('Fields'), PDFArray)?.size() ?? 0) > 0) {
    layoutNotSupported('interactive forms');
  }
  const names = src.catalog.lookupMaybe(key('Names'), PDFDict);
  if (names?.has(key('EmbeddedFiles')) || src.catalog.has(key('AF'))) layoutNotSupported('embedded attachments');
  if (src.catalog.has(key('StructTreeRoot'))) layoutNotSupported('accessibility tags');
  if (src.catalog.has(key('OCProperties'))) layoutNotSupported('optional layers');
  if (names?.has(key('JavaScript')) || src.catalog.has(key('OpenAction')) || src.catalog.has(key('AA'))) {
    layoutNotSupported('document-level actions');
  }
  const metadata = src.catalog.lookup(key('Metadata'));
  if (metadata) {
    if (!(metadata instanceof PDFRawStream)) layoutNotSupported('an unsupported metadata stream');
    const xml = new TextDecoder().decode(decodePDFRawStream(metadata).decode());
    if (/www\.aiim\.org\/pdf(?:a|ua)\/ns\/id\//i.test(xml)) layoutNotSupported('a PDF/A or PDF/UA identification label');
  }
  const copy = PDFObjectCopier.for(src.context, out.context);
  const info = src.context.trailerInfo.Info;
  if (info) out.context.trailerInfo.Info = copy.copy(info);
  for (const name of ['Metadata', 'OutputIntents']) {
    const obj = src.catalog.get(key(name));
    if (obj) out.catalog.set(key(name), copy.copy(obj));
  }
}

async function localDestination(pdf: PDFDocumentProxy, dest: unknown): Promise<number | null> {
  try {
    const values = typeof dest === 'string' ? await pdf.getDestination(dest) : dest;
    if (!Array.isArray(values) || values[0] == null) return null;
    const index = typeof values[0] === 'number' ? values[0] : await pdf.getPageIndex(values[0]);
    return Number.isInteger(index) && index >= 0 && index < pdf.numPages ? index : null;
  } catch {
    return null;
  }
}

async function readSimpleLinks(pdf: PDFDocumentProxy, index: number, view: PageViewport, src: PDFPage): Promise<Link[]> {
  const raw = src.node.Annots();
  const page = await pdf.getPage(index + 1);
  const shown = await page.getAnnotations({ intent: 'display' });
  if ((raw?.size() ?? 0) !== shown.length) layoutNotSupported(`unresolved annotations on page ${index + 1}`);
  const links: Link[] = [];
  for (let i = 0; i < shown.length; i++) {
    const a = shown[i];
    const r = raw?.lookupMaybe(i, PDFDict);
    if (!r || a.subtype !== 'Link' || r.has(key('AP')) || r.has(key('QuadPoints')) || (a.borderStyle?.width ?? 0) > 0) {
      layoutNotSupported(`annotations other than simple borderless links on page ${index + 1}`);
    }
    if (!Array.isArray(a.rect) || a.rect.length !== 4) layoutNotSupported(`an invalid link rectangle on page ${index + 1}`);
    const projected = [
      ...view.convertToViewportPoint(a.rect[0], a.rect[1]),
      ...view.convertToViewportPoint(a.rect[2], a.rect[3]),
    ];
    if (projected.length !== 4 || !projected.every(Number.isFinite)) layoutNotSupported(`an invalid link rectangle on page ${index + 1}`);
    const [x0, y0, x1, y1] = projected;
    const rect = { left: Math.max(0, Math.min(x0, x1)), top: Math.max(0, Math.min(y0, y1)),
      right: Math.min(view.width, Math.max(x0, x1)), bottom: Math.min(view.height, Math.max(y0, y1)) };
    if (!(rect.right > rect.left && rect.bottom > rect.top)) continue; // wholly outside the visible input
    if (typeof a.url === 'string' && /^(?:https?:\/\/|mailto:)/i.test(a.url)) {
      links.push({ rect, action: { uri: a.url } });
      continue;
    }
    const dest = await localDestination(pdf, a.dest);
    if (dest === null) layoutNotSupported(`an unsupported link destination on page ${index + 1}`);
    links.push({ rect, action: { index: dest } });
  }
  return links;
}

export async function readVisibleLayout(pdf: PDFDocumentProxy, src: PDFDocument, out: PDFDocument) {
  copySupportedCatalog(src, out);
  const pages: VisiblePageLayout[] = [];
  for (const [index, original] of src.getPages().entries()) {
    const pg = await pdf.getPage(index + 1);
    const view = pg.getViewport({ scale: 1 });
    if (![view.width, view.height].every(v => Number.isFinite(v) && v > 0)) {
      layoutNotSupported(`invalid displayed dimensions on page ${index + 1}`);
    }
    if (original.node.has(key('Group')) || original.node.has(key('AA'))) {
      layoutNotSupported(`a page-level action or transparency group on page ${index + 1}`);
    }
    const links = await readSimpleLinks(pdf, index, view, original);
    const embedded = original.node.Contents() ? await out.embedPage(original, displayRectToPdf(view)) : null;
    pages.push({ view, embedded, links });
  }

  const bookmarks: BookmarkEntry[] = [];
  const walk = async (items: NonNullable<Awaited<ReturnType<PDFDocumentProxy['getOutline']>>>, level: number): Promise<void> => {
    for (const item of items) {
      const index = await localDestination(pdf, item.dest);
      if (index === null) layoutNotSupported('bookmark destinations other than simple local pages');
      bookmarks.push({ title: item.title, page: index + 1, level, bold: item.bold, italic: item.italic });
      if (item.items.length) await walk(item.items, level + 1);
    }
  };
  if (src.catalog.has(key('Outlines'))) await walk(await pdf.getOutline() ?? [], 1);
  return { pages, bookmarks };
}

/** Draw a vector form relative to the bottom-left of its fitted display
 * rectangle. PDF page rotation is clockwise, drawPage rotation is not. */
export function drawVisibleLayout(page: VisiblePageLayout, place: Placement) {
  const { view, embedded } = page;
  if (!embedded) return;
  const { x, y, scale, dest } = place;
  const rot = ((view.rotation % 360) + 360) % 360;
  const dx = rot === 180 || rot === 270 ? view.width * scale : 0;
  const dy = rot === 90 || rot === 180 ? view.height * scale : 0;
  const rawScale = scale * view.userUnit;
  dest.drawPage(embedded, { x: x + dx, y: y + dy, xScale: rawScale, yScale: rawScale, rotate: degrees(-rot) });
}

export function writeVisibleNavigation(out: PDFDocument, pages: VisiblePageLayout[], places: Placement[], bookmarks: BookmarkEntry[]) {
  for (const [i, page] of pages.entries()) {
    const { x, y, scale, dest } = places[i];
    for (const { rect, action } of page.links) {
      const LinkRect = [x + rect.left * scale, y + (page.view.height - rect.bottom) * scale,
        x + rect.right * scale, y + (page.view.height - rect.top) * scale];
      const dictionaries = 'uri' in action
        ? { A: out.context.obj({ Type: 'Action', S: 'URI', URI: PDFString.of(action.uri) }) }
        : (() => {
          const target = places[action.index], view = pages[action.index].view;
          return { Dest: out.context.obj([target.dest.ref, key('FitR'), target.x, target.y,
            target.x + view.width * target.scale, target.y + view.height * target.scale]) };
        })();
      const annot = out.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: LinkRect, Border: [0, 0, 0], ...dictionaries });
      dest.node.addAnnot(out.context.register(annot));
    }
  }
  if (bookmarks.length) {
    const number = new Map(out.getPages().map((page, index) => [page.ref, index + 1]));
    writeBookmarks(out, bookmarks.map(b => ({ ...b, page: number.get(places[b.page - 1].dest.ref)! })));
  }
}
