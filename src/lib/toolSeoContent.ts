import { TOOL_MAP, type ToolCategory, type ToolDef } from '../data/tools';

export interface ToolSeoFaq {
  q: string;
  a: string;
}

export interface ToolSeoSection {
  h2: string;
  paragraphs: string[];
  bullets?: { heading: string; body: string }[];
  steps?: string[];
}

export interface ToolSeoGuide {
  title: string;
  description: string;
  schemaCategory: string;
  featureList: string[];
  intro: string[];
  sections: ToolSeoSection[];
  faqs: ToolSeoFaq[];
  workflowLinks: { slug: string; name: string; reason: string }[];
}

function metadataRemoverGuide(): ToolSeoGuide {
  return {
    title: 'Metadata Remover & EXIF Viewer — Free, No Upload | ZeroPDF',
    description:
      'Remove EXIF, GPS, XMP & IPTC metadata from JPEG, PNG, HEIC, WebP, TIFF & PDF — lossless, no size limit, batch, verified clean. Free, 100% in-browser.',
    schemaCategory: 'UtilitiesApplication',
    featureList: [
      'View all EXIF, GPS, XMP, IPTC, ICC and C2PA metadata grouped like ExifTool',
      'Remove all metadata, or GPS / EXIF / XMP / IPTC / comments only',
      'Lossless cleaning — image data copied byte-for-byte, never re-encoded',
      'No file size limit and no upload — everything runs in your browser',
      'Batch clean many files at once with ZIP download',
      'Verified-clean proof: every cleaned file is re-read to show what remains',
      'JPEG, PNG, GIF, WebP, TIFF/DNG/RAW, HEIC/HEIF, AVIF, JPEG XL, BMP, ICO, PSD, SVG, EXR and PDF',
      'GPS coordinates with map link, searchable fields, JSON export',
      'Keep-ICC colour profile and keep-orientation options',
    ],
    intro: [
      'Metadata Remover & EXIF Viewer is the free online ExifTool-style tool that shows you everything hidden inside your photos and PDFs — camera make and model, lens, date and time, GPS location, author, copyright, editing history — and then removes exactly what you choose. It replaces our old Remove Metadata, EXIF Remover, EXIF Viewer, Image Metadata and EXIF GPS Inspector pages with one faster, complete tool.',
      'Unlike most online metadata removers, this tool never re-encodes your image. Cleaning is lossless byte-level surgery: the picture data is copied verbatim and only the metadata segments, chunks and boxes are dropped, so quality is bit-identical and even a 100 MB photo cleans in milliseconds. There is no file size limit, no sign-up, and zero upload — your files never leave this device.',
      'Drop one file or a whole batch. You first see every metadata field grouped by EXIF, GPS, XMP, IPTC, ICC and C2PA, with GPS coordinates linked to a map. Then clean all metadata at once, or remove only the GPS location, only EXIF, only XMP, only IPTC, or only comments — and download files that are re-read and verified clean before you share them.',
    ],
    sections: [
      {
        h2: 'How to Remove Metadata from a Photo or PDF',
        paragraphs: [
          'Removing EXIF and GPS data takes under a minute and works the same for a single screenshot or a batch of camera RAW files:',
        ],
        steps: [
          'Drop your images or PDFs into the tool — JPEG, PNG, HEIC, WebP, TIFF, RAW, AVIF and PDF are all accepted, any size, as many as you like.',
          'Review the metadata panel: every EXIF, GPS, XMP, IPTC, ICC and C2PA field found, grouped and searchable, with a red GPS warning and map link when location data is present.',
          'Choose what to remove — All metadata, GPS location only, EXIF only, XMP only, IPTC only, or Comments only — and optionally keep the ICC colour profile or the orientation tag.',
          'Click Clean, check the verified-clean badge on each file (the cleaned file is re-read to prove zero metadata remains), then download files individually or as one ZIP.',
        ],
      },
      {
        h2: 'What Metadata Reveals About You',
        paragraphs: [
          'Every photo from a phone or camera carries a hidden diary. EXIF data records the exact device, lens, exposure settings and the second the shutter fired. GPS tags store the precise coordinates where you stood — often your home, office or child\u2019s school. XMP and IPTC fields add your name, headline, keywords and full editing history, Photoshop data can embed thumbnails of earlier versions, and C2PA content credentials attach a signed provenance record. PDFs leak author, company, software and creation dates in their document info and XMP stream.',
          'Sharing the original file shares all of it. Social platforms strip some fields, but email, messaging apps, marketplaces, forums and direct downloads usually pass the original through untouched. Cleaning metadata before you share is the only reliable way to control what strangers can learn from your files.',
        ],
        bullets: [
          { heading: 'GPS location', body: 'Latitude, longitude and altitude accurate to a few metres, shown here in decimal degrees with a map link so you can see exactly what others would see.' },
          { heading: 'Device & identity', body: 'Camera make, model, serial numbers, lens, artist, copyright and owner names stored in EXIF, XMP and IPTC fields.' },
          { heading: 'History & thumbnails', body: 'Edit history, software names, original filenames, embedded thumbnails and C2PA provenance that can reveal cropped-out content and workflow.' },
        ],
      },
      {
        h2: 'Supported Formats — Every Image Type and PDF',
        paragraphs: [
          'One tool for every format, old and new. JPEG, PNG and APNG, GIF, WebP, TIFF and BigTIFF, Adobe DNG and camera RAW (Canon CR2/CR3, Nikon NEF, Sony ARW, Olympus ORF, Panasonic RW2, Pentax PEF, Fujifilm RAF), HEIC and HEIF from iPhones, AVIF, JPEG XL, BMP, ICO/CUR icons, Photoshop PSD, SVG, TGA, QOI, OpenEXR, Radiance HDR, Netpbm (PPM/PGM/PBM/PAM) and PDF documents.',
          'For each format the engine understands the real container structure — JPEG APP segments, PNG chunks, WebP RIFF chunks, TIFF IFD trees, HEIF meta items, JPEG XL boxes, PDF info dictionaries and XMP streams — the same structures ExifTool reads. That is why it finds fields simpler tools miss, including Photoshop IRB resources, MPF multi-picture data, PNG text chunks, GIF comment extensions and trailing data appended after the image.',
        ],
      },
      {
        h2: 'Lossless Cleaning vs. Re-Encoding (and vs. ExifTool)',
        paragraphs: [
          'Most websites "remove EXIF" by decoding your photo and saving it again as a new JPEG. That destroys quality, changes dimensions and colour, strips animation, and fails completely on HEIC, RAW and TIFF files. This tool works like ExifTool\u2019s -all= delete: it removes the metadata containers and copies the image data byte-for-byte, so the cleaned file is the same picture at the same quality, usually smaller by exactly the metadata removed.',
          'You get ExifTool-grade reading and deletion — grouped tags, GPS handling, selective group removal, thumbnail and C2PA stripping — without installing Perl or uploading private photos to a server. Where a format uses absolute internal offsets that must not move (HEIC/HEIF items, camera RAW), metadata payloads are overwritten in place so the file stays valid, and the tool tells you when it does this.',
        ],
      },
      {
        h2: 'Remove GPS Location from Photos Before Sharing',
        paragraphs: [
          'If you only care about location privacy, choose "GPS location only": the GPS IFD is rebuilt out of the EXIF block and GPS properties are stripped from XMP, while camera settings, dates and everything else stay intact. It is the right mode for photographers who want to keep their EXIF portfolio data but never publish where a shot was taken, and for anyone posting photos of home, family or valuables for sale.',
          'The viewer flags every file that contains GPS with a warning in the file list, so in a batch of hundreds you can spot the risky ones instantly, clean them, and verify the coordinates are gone before anything is uploaded anywhere.',
        ],
      },
      {
        h2: 'Common Issues and Quick Fixes',
        paragraphs: ['A few things to know for perfect results:'],
        bullets: [
          { heading: 'Portrait photo rotated after cleaning', body: 'Orientation lives in EXIF. Tick "Keep orientation tag only" and the tool rebuilds a minimal EXIF block containing just the orientation, so the photo displays correctly with everything else removed.' },
          { heading: 'Colours look different', body: 'Removing the ICC profile can shift colours in wide-gamut photos. Tick "Keep ICC colour profile" to preserve exact colour while still deleting all personal metadata.' },
          { heading: 'Password-protected PDF', body: 'Restricted PDFs are decrypted losslessly first. PDFs that need a user password to open must be unlocked first — the tool says so plainly instead of producing a broken file.' },
        ],
      },
    ],
    faqs: [
      {
        q: 'How do I remove EXIF data from a photo online for free?',
        a: 'Drop the photo into Metadata Remover & EXIF Viewer, review the EXIF fields it finds, keep "All metadata" selected, click Clean, and download the verified-clean file. It is free, unlimited, and nothing is uploaded.',
      },
      {
        q: 'Does removing metadata reduce image quality?',
        a: 'No. Cleaning is lossless: image data is copied byte-for-byte and only metadata is dropped. Unlike tools that re-encode to JPEG, your pixels, dimensions, animation and colour stay bit-identical.',
      },
      {
        q: 'Which file formats are supported?',
        a: 'JPEG, PNG/APNG, GIF, WebP, TIFF/BigTIFF, DNG and camera RAW (CR2, CR3, NEF, ARW, ORF, RW2, PEF, RAF), HEIC/HEIF, AVIF, JPEG XL, BMP, ICO, PSD, SVG, TGA, QOI, EXR, HDR, Netpbm and PDF — with no file size limit.',
      },
      {
        q: 'Can I remove only the GPS location and keep other EXIF?',
        a: 'Yes. Choose "GPS location only" and the GPS block plus XMP GPS properties are removed while camera make, settings and dates remain. The GPS warning and map link show you exactly what was exposed.',
      },
      {
        q: 'Is this an online alternative to ExifTool?',
        a: 'Yes — it reads and deletes metadata with ExifTool-style grouping (EXIF, GPS, XMP, IPTC, ICC, Photoshop, C2PA) and selective group removal, entirely in your browser with no installation and no upload.',
      },
      {
        q: 'Are my photos uploaded to a server?',
        a: 'The tool reads and edits the photo in this browser tab. The page can make separate requests for scripts, fonts and analytics.',
      },
      {
        q: 'Can I clean many photos at once?',
        a: 'Yes. Drop a whole batch, clean everything in one click, see the verified-clean status and size saved per file, and download them individually or as a single ZIP.',
      },
      {
        q: 'How do I know the metadata is really gone?',
        a: 'Every cleaned file is automatically re-read with the same engine and the result is shown per file — "Verified clean — 0 metadata fields remain" — along with the list of exactly what was removed.',
      },
    ],
    workflowLinks: [
      { slug: 'edit-pdf-metadata', name: 'Edit PDF Metadata', reason: 'Edit individual PDF title, author and keyword fields instead of removing them all.' },
      { slug: 'privacy-scanner', name: 'PDF Privacy Scanner', reason: 'Audit a PDF for hidden metadata, scripts, attachments and revisions, then strip them.' },
      { slug: 'image-resize', name: 'Image Resize', reason: 'Resize the cleaned photo to exact dimensions or file-size targets for upload forms.' },
      { slug: 'remove-background', name: 'Remove Background', reason: 'Cut out the subject of your cleaned photo with a transparent background.' },
    ],
  };
}

// Advice is opt-in per tool. A working utility with a precise description is
// preferable to a long generic tutorial or unrelated structured-data FAQ.
interface Note {
  title?: string;
  hint: string;
  check?: string;
  example?: string;
  faq?: [string, string];
  next?: [string, string][];
}
const notes: Record<string, Note> = {
  'merge-pdf': {
    title: 'Merge PDF Files in Order | ZeroPDF',
    hint: 'Add two or more PDFs. Put them in reading order, then choose the pages to keep from each file. Page numbers refer to the source PDF, not the finished document.',
    example: 'For a one-page cover followed by pages 2 and 3 of a report, put the cover first and select 2-3 on the report. With separators off, the download should have three pages.',
    check: 'Use the original page sizes for mixed scans unless you need a uniform paper size. Reopen the result and check the first and last page of each section.',
    faq: ['When should I interleave pages?', 'Use interleaving for separate scans of the fronts and backs of a stack. For a cover and a report, use ordinary merging instead.'],
    next: [['rotate-pdf','Turn a sideways scan before combining it.'],['split-pdf','Save chapters from the merged document separately.']],
  },
  'split-pdf': {
    hint: 'Choose individual pages for separate files, or ranges if each chapter should stay together. Number the pages from the first sheet of the PDF, even if the printed page numbers start later.',
    example: 'For a six-page handout with three two-page sections, use the ranges 1-2, 3-4 and 5-6. Open the ZIP and check for three PDFs with two pages each.',
    check: 'To remove a cover without creating multiple files, extract just the pages you need.',
    next: [['extract-pdf-pages','Keep selected pages in one PDF.'],['merge-pdf','Recombine the sections in a different order.']],
  },
  'rotate-pdf': {
    hint: 'Choose a quarter turn for a sideways scan or a half turn for an upside-down one. Select individual pages when only part of the document needs fixing.',
    example: 'If just the second page of a three-page PDF is sideways, select page 2. Check that the text on pages 1 and 3 has not turned.',
    check: 'A rotation changes which edge is at the top. A slightly crooked line of text needs straightening rather than a 90° turn.',
    next: [['deskew-pdf','Straighten a scan that is tilted by a few degrees.']],
  },
  'compress-pdf': {
    hint: 'A scan with large photos has more room to shrink than a short PDF made mostly of text. Start with a copy and compare the downloaded file size with the original.',
    check: 'Enlarge small print and try selecting a line of text. An image-based result can look similar while losing searchable text, links or form fields. Keep the original if those matter.',
    faq: ['Why is the new PDF larger?', 'The original images may already be compressed. Re-encoding them or drawing a whole page as a picture can add bytes. Keep the smaller version that still does what you need.'],
    next: [['pdf-size-analyzer','See how much space images occupy before changing quality.'],['split-pdf','Separate sections if the recipient accepts more than one file.']],
  },
  'ocr-pdf': {
    title: 'OCR PDF: Make Scanned Pages Searchable | ZeroPDF',
    hint: 'Try selecting a line in the original PDF. If the whole page behaves like a picture, choose the language printed on the scan and run OCR. The first use can require a language download.',
    example: 'Search the finished PDF for a distinctive word from the first page and another from the last. Copy a line into a text editor to check reading order.',
    check: 'Compare names, totals and similar characters such as O and 0 with the scan. The page image can look right even when the hidden text is wrong.',
    next: [['rotate-pdf','Make sideways text upright before recognition.'],['extract-text','Skip OCR if the source already has selectable text.']],
  },
  'image-compress': {
    title: 'Compress an Image to WebP or JPEG | ZeroPDF',
    hint: 'Start with WebP for a photo. Choose JPEG if the receiving form only accepts JPG. For screenshots with fine text or transparent edges, compare PNG and WebP at the same dimensions.',
    check: 'Compare actual bytes as well as the preview. Lowering quality does not guarantee a smaller file than a highly compressed original. Keep the original if it is smaller or clearer.',
    faq: ['Is a quality setting of 80% the same as an 80% reduction?', 'No. It controls the encoder, not the final byte count. Detail, noise, dimensions and format all affect file size.'],
    next: [['image-resize','Reduce pixel dimensions if changing quality is not enough.'],['compress-image-to-100kb','Try a byte target for a form with a size limit.']],
  },
  'image-convert': {
    hint: 'Choose the output format by what the destination accepts. PNG preserves transparent areas, JPEG suits photographs without transparency and WebP often reduces file size on websites.',
    check: 'Open the downloaded file and check its dimensions and edges. Saving an already compressed JPEG as PNG cannot restore fine detail that was lost earlier.',
    next: [['image-compress','Reduce file size while comparing formats.'],['image-resize','Change pixel dimensions instead of just the file type.']],
  },
  'remove-background': {
    hint: 'Use a solid-color cutout for a flat backdrop. For hair or an uneven background, try the portrait or general model instead. The first model download needs a connection.',
    check: 'Inspect fine edges against both dark and light backgrounds. Save a PNG to keep transparency. JPEG cannot store a transparent background.',
    next: [['image-crop','Trim extra space around the subject.'],['image-resize','Fit the cutout to its destination.']],
  },
  'passport-photo-maker': {
    hint: 'Match the preset to the dimensions requested by the application. A square crop and a 35 × 45 mm crop have different proportions. Reframe the face rather than stretching the photo.',
    example: 'The square preset outputs 600 × 600 pixels. The 35 × 45 mm preset outputs 413 × 531 pixels. Check the actual download before submitting it.',
    check: 'A matching size alone does not establish acceptance. Verify the required background, head position, permitted edits and file-size limit with the receiving authority.',
    next: [['image-dimensions','Confirm pixel width and height before submitting.']],
  },
  'factorial-calculator': {
    title: 'Factorial Calculator: Exact Values from 0! to 1000! | ZeroPDF',
    hint: 'Enter a whole number from 0 to 1000. A factorial counts how many ways you can arrange that many distinct objects in order.',
    example: 'Five different books fit on a shelf in 5 × 4 × 3 × 2 × 1 = 120 orders. By convention 0! = 1.',
    faq: ['Why does 171! break some calculators?', 'It exceeds the range of ordinary JavaScript floating-point numbers. This calculator uses whole-number arithmetic. As a check, 171! is exactly 171 times 170!, not the same result.'],
  },
  'chat-with-pdf': {
    hint: 'Start with a question containing a phrase from the document. Local search works on extracted text, so an image-only scan may need OCR first.',
    check: 'When an external AI provider is configured and active, the question and document text are sent to that provider. Check Settings before using a confidential document.',
    next: [['ocr-pdf','Add searchable text to an image-only PDF.']],
  },
  'summarize-pdf': {
    hint: 'Local mode picks sentences from the document. Check quotations and numbers against the original, particularly if the PDF has several columns.',
    check: 'If you enable an external AI provider, extracted document text is sent to it for summarization. A long document may be truncated. Check Settings before sharing sensitive material.',
    next: [['extract-text','See which text is available to summarize.']],
  },
  'pdf-editor-pro': {
    hint: 'Work on a copy. Check whether the source contains selectable text or only a page image before editing. Save the result under a different name and reopen it to review the changes.',
    faq: ['Is covering a line with a white box enough to remove it?', 'No. A box can leave the underlying text or image in the PDF. Use redaction for sensitive content and verify the exported file before sharing it.'],
    next: [['ocr-pdf','Make a scanned page searchable.'],['rotate-pdf','Correct the orientation of a page.']],
  },
  'pdf-to-word': {
    hint: 'This export combines extracted text with rendered page images. The image preserves diagrams, but it does not turn every part of a page into editable Word objects.',
    check: 'Compare tables, paragraphs and page breaks with the PDF. Run OCR before conversion if the document is an image-only scan.',
    next: [['ocr-pdf','Recognize text in a scan.']],
  },
  'pdf-to-pptx': {
    hint: 'Each PDF page becomes a picture on a slide. That keeps diagrams together, but text inside the picture is not an editable PowerPoint text box.',
    check: 'Inspect portrait pages on the wide slide canvas before presenting. Check that margins, labels and charts are still legible.',
  },
  'pdf-to-excel': {
    hint: 'The converter looks for cell boundaries in extracted lines of text. It cannot recover formulas or hidden sheets from a printed PDF.',
    check: 'Compare row counts and totals with the original. Watch for wrapped labels, missing spaces between columns and leading zeros on account numbers.',
  },
  'pdf-to-csv': {
    hint: 'The converter divides extracted text into rows and columns. Check a sample with commas, quotation marks and numbers before importing the entire result.',
    check: 'Scanned pages need a text layer first. Column boundaries inferred from spacing may need correction in a spreadsheet.',
  },
  'extract-text': {
    hint: 'Use this for a PDF that already contains selectable text. Extraction follows the text stored in the file, which can differ from the visual reading order.',
    check: 'If a page is empty, try selecting a word in the original. An image-only page needs recognition before extraction.',
    next: [['ocr-pdf','Recognize scanned text before copying it.']],
  },
  'image-resize': {
    hint: 'Resize to change the pixel dimensions. Crop first if the destination needs a different shape. Changing width and height independently can stretch the subject.',
    example: 'A 1600 × 1200 photo reduced to half its width should be 800 × 600. A square thumbnail needs a crop first.',
  },
  'image-crop': {
    hint: 'Use cropping to remove part of the frame. To keep the entire picture but make it smaller, resize it instead.',
    next: [['image-resize','Change the pixel dimensions without cutting away edges.']],
  },
  'png-to-jpg': {
    hint: 'JPEG cannot keep a transparent background. Inspect the area around the subject after conversion, especially near pale logos or fine lettering.',
    next: [['png-to-webp','Use a format that supports transparent areas.']],
  },
  'jpg-to-png': {
    hint: 'A PNG copy avoids adding another round of JPEG compression. It will not restore lost detail and may take more space than the source photo.',
  },
};
for (const format of ['jpg', 'png', 'webp']) {
  const label = format === 'webp' ? 'WebP' : format.toUpperCase();
  notes['heic-to-' + format] = {
    hint: 'Choose an HEIC photo from the device that took it. The converter may need to download a decoder the first time you use it.',
    check: 'Open the ' + label + ' and check its orientation, dimensions and colors. Keep the HEIC original if you need its metadata, motion or additional frames.',
    next: [['image-compress','Reduce the exported photo’s file size.']],
  };
}
function getNote(tool: ToolDef): Note | undefined {
  if (notes[tool.slug]) return notes[tool.slug];
  const target = tool.preset?.targetKB;
  if (target && tool.slug.startsWith('compress-pdf-to-')) return {
    hint: 'This preset starts with a target of ' + Number(target).toLocaleString('en-US') + ' KB. Compare the exported byte count with the upload limit. Dense scans may not reach it at a readable quality.',
    check: 'Zoom in on small print, signatures and stamps. If a portal accepts several documents, splitting a large PDF may be better than compressing every page further.',
    next: [['split-pdf','Separate sections before trying a smaller target.']],
  };
  const imageTarget = /^compress-image-to-(\d+)kb$/.exec(tool.slug);
  if (imageTarget) return {
    hint: 'The initial target is ' + imageTarget[1] + ' KB. The tool adjusts JPEG quality and may reduce the pixel dimensions. Check both the byte count and the dimensions after downloading.',
    check: 'For an application form, compare the result with its minimum pixel dimensions as well as its maximum file size.',
  };
}

const categories: Record<ToolCategory, [string, string, string]> = {
  'Essential PDF': ['Choose the right page operation', 'Merge combines files; split creates separate downloads. Extract pages if you want only selected sheets in one PDF.', 'Check the output page count and order before replacing the source.'],
  'Edit & Annotate': ['Choose between marking up and changing a PDF', 'Use annotations for review comments and a form tool for existing fields. A visual cover is not a substitute for redaction.', 'Keep an unedited copy and reopen the export to check the result.'],
  'Security & Privacy': ['Before sharing a file', 'A visible detail, a hidden text layer and stored metadata are different things. A metadata cleanup does not remove words printed on the page.', 'Check what remains in the exported copy before distributing it.'],
  'AI & Smart': ['Scans, searchable text or a summary?', 'Use OCR if you cannot select text on the page. If you can, try local search or a summary directly.', 'Check your provider settings before submitting text to an external AI service.'],
  'Convert to PDF': ['Start with the source format', 'Choose Images to PDF for a stack of photos and a document converter for a Word file. Page breaks and fonts can differ after conversion.', 'Compare the first and last pages with the originals.'],
  'Convert from PDF': ['Decide what must stay editable', 'Export text for reuse or a page image when preserving the visual layout matters more. A scan may need OCR before text extraction.', 'Check tables and columns after exporting to a spreadsheet.'],
  'Business & Collab': ['Before sending an invoice or a form', 'Check the currency, dates and recipient details in the final document, not only in the editor.', 'For a QR payment request, confirm the decoded recipient and amount before sharing.'],
  'Image & Design': ['Crop, resize or compress?', 'Crop to change the frame, resize to change pixel dimensions, and compress to reduce file size.', 'Use PNG or WebP if you need transparency. JPEG has no transparent pixels.'],
  'CSS & Color Design': ['Test the design in context', 'Check labels against the actual background colors, including hover and focus states.', 'Preview responsive sizes at both narrow and wide viewport widths.'],
  'Developer & Data': ['Pick a format before transforming data', 'A formatter changes layout. A validator checks syntax. A converter changes the data representation.', 'Test a sample with empty fields, quotes and Unicode before processing a full export.'],
  'Text & Markdown': ['Keep a copy before cleaning text', 'Removing line breaks can join paragraphs and change Markdown lists or code blocks. Compare the preview with the source.', 'Check whether the destination counts words, characters or bytes.'],
  'Audio & Video': ['Choose the edit before the format', 'Trim the unwanted part first, then convert the shorter clip. Browser support for codecs varies.', 'Play the start and end of the finished clip and check audio sync.'],
  'Calculators & Time': ['Check the units first', 'Distinguish a percentage from a percentage-point change and a clock time from an elapsed duration.', 'For a meeting across regions, include the date so daylight-saving changes are accounted for.'],
};

export function getToolSeoGuide(tool: ToolDef): ToolSeoGuide {
  if (tool.slug === 'metadata-remover') return metadataRemoverGuide();
  const note = getNote(tool);
  const sections: ToolSeoSection[] = [];
  if (note?.example) sections.push({ h2: 'Example', paragraphs: [note.example] });
  if (note?.check) sections.push({ h2: 'What to check', paragraphs: [note.check] });
  const workflowLinks = (note?.next || []).flatMap(([slug, reason]) => {
    const match = TOOL_MAP.get(slug);
    return match ? [{ slug, name: match.name, reason }] : [];
  });
  return {
    title: note?.title || tool.name + ' | ZeroPDF',
    description: tool.desc,
    schemaCategory: tool.category === 'Developer & Data' ? 'DeveloperApplication' : 'UtilitiesApplication',
    featureList: [],
    intro: note ? [note.hint] : [],
    sections,
    faqs: note?.faq ? [{ q: note.faq[0], a: note.faq[1] }] : [],
    workflowLinks,
  };
}
export function getCategorySeoInfo(category: ToolCategory, count: number) {
  const [heading, guidance, check] = categories[category];
  return {
    title: category + ' Tools (' + count + ') | ZeroPDF',
    description: 'Browse ' + count + ' ' + category.toLowerCase() + ' tools. ' + guidance,
    heading,
    paragraphs: [guidance],
    highlights: [check],
  };
}
