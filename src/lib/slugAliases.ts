/** Maps Jellykit PDF/Business tool slugs to canonical engine handlers + extra modes */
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
  'pdf-editor': 'edit-pdf-text',
  'pdf-annotate': 'edit-pdf-text',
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
  'pdf-restrict': 'encrypt-pdf',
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
};

export const PDF_FROM_ALIAS: Record<string, string> = {
  'pdf-to-images': 'pdf-to-jpg',
  'pdf-to-webp': 'pdf-to-png',
  'pdf-to-text': 'extract-text',
  'pdf-images': 'extract-images',
  'pdf-screenshot': 'pdf-to-png',
};

export const BUSINESS_ALIAS: Record<string, string> = {
  'invoice-generator': 'gst-invoice',
  'invoice-hours': 'gst-invoice',
  'proforma-invoice': 'gst-invoice',
  'purchase-order': 'gst-invoice',
  'credit-note': 'gst-invoice',
  'expense-report': 'gst-invoice',
  'bill-generator': 'pos-billing',
  'receipt-generator': 'receipt-packing-slip',
  'packing-slip': 'receipt-packing-slip',
};
