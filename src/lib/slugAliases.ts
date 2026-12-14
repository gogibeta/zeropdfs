/** Maps ZeroPDFs PDF/Business tool slugs to canonical engine handlers + extra modes */
export const PDF_ESSENTIAL_ALIAS: Record<string, string> = {
  'pdf-merge': 'merge-pdf',
  'pdf-compress': 'compress-pdf',
  'pdf-split': 'split-pdf',
  'pdf-extract': 'extract-pdf-pages',
  'pdf-delete-pages': 'delete-pdf-pages',
  'pdf-reorder': 'organize-pages',
  'pdf-organizer': 'organize-pages',
  'pdf-rotate': 'rotate-pdf',
  'pdf-crop': 'crop-resize-pdf',
  'pdf-resize': 'crop-resize-pdf',
  'pdf-margins': 'crop-resize-pdf',
  'pdf-n-up': 'multiple-pages-per-sheet',
  'pdf-interleave': 'alternate-mix-pdf',
  'pdf-inspector': 'pdf-size-analyzer',
  'pdf-structure': 'pdf-size-analyzer',
  'pdf-version': 'pdf-size-analyzer',
  'pdf-fonts': 'pdf-size-analyzer',
  'pdf-attachments': 'pdf-size-analyzer',
  'pdf-page-counter': 'pdf-size-analyzer',
  'pdf-page-dimensions': 'pdf-size-analyzer',
  'pdf-word-counter': 'pdf-size-analyzer',
  'pdf-color-space': 'pdf-size-analyzer',
  'pdf-studio': 'workflow',
  'pdf-viewer': 'organize-pages',
  'pdf-presentation': 'organize-pages',
  'pdf-booklet': 'multiple-pages-per-sheet',
  'pdf-reverse': 'pdf-reverse',
  'pdf-duplicate': 'pdf-duplicate',
  'pdf-delete-blank': 'delete-pdf-pages',
  'pdf-extract-odd-even': 'extract-pdf-pages',
};

export const PDF_EDIT_ALIAS: Record<string, string> = {
  'edit-pdf-text': 'pdf-editor',
  'pdf-annotate': 'pdf-editor',
  'pdf-add-date': 'headers-footers',
  'pdf-sign': 'sign-pdf',
  'pdf-watermark': 'add-watermark',
  'pdf-page-numbers': 'page-numbers',
  'pdf-header-footer': 'headers-footers',
  'pdf-bates': 'bates-numbering',
  'pdf-flatten': 'flatten-pdf',
  'pdf-redact': 'redact-pdf',
};

export const PDF_SECURITY_ALIAS: Record<string, string> = {
  'pdf-protect': 'encrypt-pdf',
  'pdf-change-password': 'encrypt-pdf',
  'pdf-unlock': 'unlock-pdf',
  'pdf-remove-metadata': 'privacy-scanner',
  'pdf-signature-inspector': 'pdf-signature-checker',
};

export const PDF_AI_ALIAS: Record<string, string> = {
  'pdf-compare': 'compare-pdfs',
};

export const PDF_TO_ALIAS: Record<string, string> = {
  'docx-to-pdf': 'word-to-pdf',
  'text-to-pdf': 'txt-to-pdf',
  'image-to-pdf': 'images-to-pdf',
};

export const PDF_FROM_ALIAS: Record<string, string> = {
  'pdf-to-images': 'pdf-to-jpg',
  'pdf-to-text': 'extract-text',
  'pdf-images': 'extract-images',
  'pdf-screenshot': 'pdf-to-png',
};

export const BUSINESS_ALIAS: Record<string, string> = {
  'invoice-hours': 'gst-invoice',
  'bill-generator': 'pos-billing',
  'receipt-generator': 'receipt-packing-slip',
};

/** Dead slugs that used to 404 / bounce home. Served by public/_redirects
 * (Cloudflare Pages 301s) AND listed here so search and in-app links can
 * resolve them too. */
export const DEAD_SLUG_REDIRECTS: Record<string, string> = {
  'qr-code-generator': 'qr-generator',
  // Dedupe merges (batch 12): identical tools, one canonical page each.
  'yaml-json': 'yaml-to-json',
  'gif-maker-media': 'gif-maker',
  'image-filters': 'image-effects',
  'utm-cleaner': 'url-cleaner',
  'image-to-pdf': 'images-to-pdf',
  'xlsx-to-pdf': 'excel-to-pdf',
  'bill-generator': 'pos-billing',
  'docx-to-pdf': 'word-to-pdf',
  'edit-pdf-text': 'pdf-editor',
  'invoice-hours': 'gst-invoice',
  'pdf-add-date': 'headers-footers',
  'pdf-annotate': 'pdf-editor',
  'pdf-attachments': 'pdf-size-analyzer',
  'pdf-bates': 'bates-numbering',
  'pdf-booklet': 'multiple-pages-per-sheet',
  'pdf-change-password': 'encrypt-pdf',
  'pdf-color-space': 'pdf-size-analyzer',
  'pdf-compare': 'compare-pdfs',
  'pdf-compress': 'compress-pdf',
  'pdf-crop': 'crop-resize-pdf',
  'pdf-delete-blank': 'delete-pdf-pages',
  'pdf-delete-pages': 'delete-pdf-pages',
  'pdf-extract': 'extract-pdf-pages',
  'pdf-extract-odd-even': 'extract-pdf-pages',
  'pdf-flatten': 'flatten-pdf',
  'pdf-fonts': 'pdf-size-analyzer',
  'pdf-header-footer': 'headers-footers',
  'pdf-images': 'extract-images',
  'pdf-inspector': 'pdf-size-analyzer',
  'pdf-interleave': 'alternate-mix-pdf',
  'pdf-margins': 'crop-resize-pdf',
  'pdf-merge': 'merge-pdf',
  'pdf-n-up': 'multiple-pages-per-sheet',
  'pdf-organizer': 'organize-pages',
  'pdf-page-counter': 'pdf-size-analyzer',
  'pdf-page-dimensions': 'pdf-size-analyzer',
  'pdf-page-numbers': 'page-numbers',
  'pdf-presentation': 'organize-pages',
  'pdf-protect': 'encrypt-pdf',
  'pdf-redact': 'redact-pdf',
  'pdf-remove-metadata': 'privacy-scanner',
  'pdf-reorder': 'organize-pages',
  'pdf-resize': 'crop-resize-pdf',
  'pdf-rotate': 'rotate-pdf',
  'pdf-screenshot': 'pdf-to-png',
  'pdf-sign': 'sign-pdf',
  'pdf-signature-inspector': 'pdf-signature-checker',
  'pdf-split': 'split-pdf',
  'pdf-structure': 'pdf-size-analyzer',
  'pdf-studio': 'workflow',
  'pdf-to-images': 'pdf-to-jpg',
  'pdf-to-text': 'extract-text',
  'pdf-unlock': 'unlock-pdf',
  'pdf-version': 'pdf-size-analyzer',
  'pdf-viewer': 'organize-pages',
  'pdf-watermark': 'add-watermark',
  'pdf-word-counter': 'pdf-size-analyzer',
  'text-to-pdf': 'txt-to-pdf',
};

/** Search synonyms: phrases users actually type that don't appear in a
 * tool's name or description (e.g. "qr code generator" never matched
 * "QR Generator"). Consumed by scripts/gen-seo-assets.mjs into
 * search-index.json. */
/** Batch 129 (user order): duplicate tools merged into ONE canonical page.
 *  These old slugs get a real redirect page (meta-refresh + canonical +
 *  JS replace, generated in [slug].astro) instead of rendering the tool,
 *  so users and search engines land on the single merged tool. */
export const MERGED_SLUG_REDIRECTS: Record<string, string> = {
  'remove-metadata': 'metadata-remover',
  'exif-remover': 'metadata-remover',
  'exif-viewer': 'metadata-remover',
  'image-metadata': 'metadata-remover',
  'exif-gps-inspector': 'metadata-remover',
};

export const SEARCH_SYNONYMS: Record<string, string[]> = {
  'metadata-remover': ['remove metadata', 'metadata remover', 'metadata cleaner', 'clean metadata', 'strip metadata', 'exif remover', 'remove exif', 'exif viewer', 'view exif', 'exif data viewer', 'image metadata', 'photo metadata', 'metadata viewer', 'exif gps inspector', 'gps inspector', 'remove gps', 'remove gps from photo', 'remove location from photo', 'photo location remover', 'exiftool online', 'exif tool', 'strip exif', 'delete exif', 'metadata editor', 'image exif', 'check exif', 'exif checker', 'remove xmp', 'remove iptc', 'c2pa remover', 'content credentials remover'],
  'qr-generator': ['qr code generator', 'qr code maker', 'create qr code', 'qr code'],
  'images-to-pdf': ['image to pdf', 'jpg to pdf', 'photo to pdf', 'convert image to pdf', 'png to pdf'],
  'merge-pdf': ['pdf merge', 'combine pdf', 'join pdf'],
  'pdf-editor': ['pdf editor', 'edit pdf', 'sejda alternative', 'pdf text editor'],
  'compress-pdf': ['pdf compress', 'reduce pdf size', 'shrink pdf'],
  'split-pdf': ['pdf split', 'split pdf pages'],
  'rotate-pdf': ['pdf rotate', 'rotate pdf pages'],
  'pdf-to-word': ['pdf to word', 'convert pdf to docx', 'pdf to doc'],
  'extract-text': ['pdf to text', 'extract pdf text'],
  'ocr-pdf': ['ocr', 'scanned pdf to text', 'searchable pdf', 'ocr pdf'],
  'remove-background': ['remove bg', 'background remover', 'transparent background'],
  'case-converter': ['change case', 'upper lower case', 'text case'],
  'unit-converter': ['convert units', 'unit conversion'],
  'yaml-json': ['yaml to json', 'yaml converter'],
  'jwt-hs256-signer': ['jwt signer', 'jwt token', 'create jwt'],
  'sign-pdf': ['pdf sign', 'digital signature', 'sign document'],
  'unlock-pdf': ['pdf unlock', 'remove pdf password'],
  'pdf-to-jpg': ['pdf to jpg', 'pdf to image', 'convert pdf to jpg'],
  'pdf-to-excel': ['pdf to excel', 'pdf to xlsx', 'pdf to spreadsheet'],
};
