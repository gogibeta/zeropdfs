import { ToolCategory } from '../data/tools';

export function categoryToSlug(cat: ToolCategory): string {
  return cat.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}


export const CATEGORY_ICON_PATHS: Record<ToolCategory, readonly string[]> = {
  'Essential PDF': ['M6 3h9l5 5v13H6z', 'M15 3v5h5', 'M9 13h6', 'M9 17h4'],
  'Edit & Annotate': ['M4 20h4l11-11-4-4L4 16v4z', 'M13.5 6.5l4 4'],
  'Security & Privacy': ['M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z', 'M9.5 12.5l2 2 3.5-4'],
  'AI & Smart': ['M12 3v3', 'M12 18v3', 'M3 12h3', 'M18 12h3', 'M7.8 7.8l2.1 2.1', 'M14.1 14.1l2.1 2.1', 'M16.2 7.8l-2.1 2.1', 'M9.9 14.1l-2.1 2.1', 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6'],
  'Convert to PDF': ['M5 3h9l5 5v13H5z', 'M14 3v5h5', 'M12 18v-6', 'M9 15l3-3 3 3'],
  'Convert from PDF': ['M5 3h9l5 5v13H5z', 'M14 3v5h5', 'M12 12v6', 'M9 15l3 3 3-3'],
  'Business & Collab': ['M3 8h18v12H3z', 'M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2', 'M3 13h18'],
  'Image & Design': ['M3 5h18v14H3z', 'M7 15l3-3 3 3 3-4 3 4', 'M8.5 9.5a1 1 0 1 0 0-.01'],
  'CSS & Color Design': ['M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 12 3z', 'M7.5 10.5h.01', 'M10.5 7.5h.01', 'M14.5 7.5h.01'],
  'Developer & Data': ['M8 8l-4 4 4 4', 'M16 8l4 4-4 4', 'M13.5 5l-3 14'],
  'Text & Markdown': ['M4 6h16', 'M4 11h12', 'M4 16h16', 'M4 20h9'],
  'Audio & Video': ['M3 6h18v12H3z', 'M10 9.5l5 2.5-5 2.5v-5z'],
  'Calculators & Time': ['M5 3h14v18H5z', 'M8 7h8', 'M8 12h2', 'M14 12h2', 'M8 16h2', 'M14 16h2'],
};

export const CATEGORY_ICON_BG: Record<ToolCategory, string> = {
  'Essential PDF': 'bg-rose-500',
  'Edit & Annotate': 'bg-amber-500',
  'Security & Privacy': 'bg-emerald-500',
  'AI & Smart': 'bg-violet-500',
  'Convert to PDF': 'bg-sky-500',
  'Convert from PDF': 'bg-cyan-500',
  'Business & Collab': 'bg-teal-500',
  'Image & Design': 'bg-pink-500',
  'CSS & Color Design': 'bg-fuchsia-500',
  'Developer & Data': 'bg-indigo-600',
  'Text & Markdown': 'bg-orange-500',
  'Audio & Video': 'bg-purple-500',
  'Calculators & Time': 'bg-lime-600',
};

export const CATEGORY_ACCENT: Record<ToolCategory, string> = {
  'Essential PDF': 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  'Edit & Annotate': 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  'Security & Privacy': 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  'AI & Smart': 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
  'Convert to PDF': 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  'Convert from PDF': 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
  'Business & Collab': 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
  'Image & Design': 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20',
  'CSS & Color Design': 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/20',
  'Developer & Data': 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  'Text & Markdown': 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
  'Audio & Video': 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  'Calculators & Time': 'bg-lime-500/10 text-lime-700 dark:text-lime-400 border-lime-500/20',
};

export const ENGINE_SPECS: Record<string, { engine: string; offline: string; input: string }> = {
  essential: { engine: 'Private On-Device Document Engine', offline: 'Yes (Works Offline)', input: 'PDF documents' },
  edit: { engine: 'Private On-Device PDF Editor', offline: 'Yes (Works Offline)', input: 'PDF & Images' },
  security: { engine: 'On-Device Encryption & Privacy Engine', offline: 'Yes (Works Offline)', input: 'PDF & Local Files' },
  ai: { engine: 'Smart On-Device Text & Scan Engine', offline: 'OCR, Diff & Repair Offline', input: 'PDF documents' },
  'to-pdf': { engine: 'Private Local Document Converter', offline: 'Yes (Works Offline)', input: 'DOCX, XLSX, PPTX, Images, MD, HTML, EPUB' },
  'from-pdf': { engine: 'Private Local Format Extractor', offline: 'Yes (Works Offline)', input: 'PDF documents' },
  business: { engine: 'Local Business & Direct Transfer Engine', offline: 'Invoices, UPI & POS Offline', input: 'Form data, Camera, Files' },
  'zp-image': { engine: 'High-Speed Local Image Studio', offline: 'Yes (Works Offline)', input: 'JPG, PNG, WebP, GIF, BMP, SVG, AVIF' },
  'zp-design': { engine: 'Instant Local Design & Color Engine', offline: 'Yes (Works Offline)', input: 'Colors, CSS, SVG' },
  'zp-dev': { engine: 'Instant Local Developer & Data Engine', offline: 'Yes (Works Offline)', input: 'JSON, CSV, SQL, JWT, Files' },
  'zp-text': { engine: 'Instant Local Text & Markdown Engine', offline: 'Yes (Works Offline)', input: 'Plain Text & Markdown' },
  'graph-studio': { engine: 'Instant Local Graph Plotter (own SVG engine)', offline: 'Yes (Works Offline)', input: 'X and Y values' },
  'zp-media': { engine: 'Private Local Audio & Video Engine', offline: 'Yes (Works Offline)', input: 'MP3, WAV, MP4, WebM, Mic/Cam' },
  'zp-calc': { engine: 'High-Precision Instant Calculator', offline: 'Yes (Works Offline)', input: 'Numbers & Dates' },
  'zp-social': { engine: 'Private On-Device Creator & Batch Engine', offline: 'Yes (Works Offline)', input: 'PDF, Images, Office Files & Text' },
  'zp-viral': { engine: 'Private On-Device Utility Engine', offline: 'Yes (Works Offline)', input: 'Images, Text, Dates & Forms' },
  'zp-extra': { engine: 'Private On-Device Processing Engine', offline: 'Yes (Works Offline)', input: 'PDF, HAR, JSON, YAML, Images' },
  'zp-hdev': { engine: 'Private Local Developer & Database Engine', offline: 'Yes (Works Offline)', input: 'JSON, YAML, TOML, SQL, SQLite, Parquet, Code' },
  'zp-hcalc': { engine: 'High-Precision Instant Calculator & Device Engine', offline: 'Yes (Works Offline)', input: 'Numbers, Dates, Mic, Camera, Speaker' },
  'zp-hmedia': { engine: 'Private On-Device Media, Speech & Viewer Engine', offline: 'Yes (Works Offline)', input: 'Audio, Video, Subtitles, CAD, PSD, EPUB, XLSX' },
  'zp-studio': { engine: 'Pro Multi-Layer Local Photo Studio', offline: 'Yes (Works Offline)', input: 'PNG, JPG, WebP, GIF, BMP' },
  'zp-trends': { engine: '2026 Regional, Compliance & AI Local Engine', offline: 'Yes (Works Offline)', input: 'Numbers, Tax, Pix/SEPA, XML, Prompts' },
  'zp-devrel': { engine: 'Instant Local Developer Relations Engine', offline: 'Yes (Works Offline)', input: 'Git logs, Markdown, Logs & Text' },
  'zp-hmisc': { engine: 'Instant Local Student & Creator Toolkit', offline: 'Yes (Works Offline)', input: 'Text, Images, Citations, Charts' },
};
