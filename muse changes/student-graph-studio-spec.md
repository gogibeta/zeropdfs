# Student Graph Studio — Full Product & Engineering Build Specification

**Document purpose:** A build-ready product, UX, architecture, and implementation specification for AI coding agents.

**Working product name:** Student Graph Studio (rename freely after checking domain/trademark availability)

**Product direction:** A polished, responsive, installable, browser-only graphing workspace for students. A student can enter paired X and Y values in bulk, inspect every parsed value, generate a correct graph, explore it, and export a clean PDF report — without an account, server, or upload.

**Architecture constraint:** No application backend. All parsing, plotting, calculations, local saving, and PDF generation run on the user's device. The app is deployed as static files and can work offline after its first successful load.

**Research snapshot:** 5 December 2026. Re-check package versions, API details, and licenses before pinning dependencies.

---

## 1. Product vision

Build more than a chart-maker. The app should help a student answer three questions:

1. **Did I enter the values correctly?** Show a row-by-row X/Y table, pair counts, validation messages, and the exact points that will be plotted.
2. **What should the graph look like?** Show a mathematically honest graph with appropriate axes, scales, labels, points, lines, units, and grid spacing.
3. **Can I submit or keep the result?** Export a clean PDF containing the graph and, when requested, the entered values and graph settings.

The main differentiator is the workflow: **paste all X values at once, paste all Y values at once, verify every pair, and create a classroom/lab-quality graph in seconds.** Do not bury that workflow behind a complicated graphing-calculator interface.

### Primary users

- School students learning coordinate geometry and basic graph plotting.
- Higher-secondary and university students plotting experimental/lab readings.
- Science students creating line graphs, calibration curves, frequency graphs, and reports.
- Teachers who need a fast demonstration graph or a printable example.

### Product principles

- Data entry is the first-class feature; the graph is the immediate result.
- Never silently change, sort, discard, or truncate student data.
- Make the graph understandable before making it decorative.
- Every graph should work with touch, mouse, keyboard, and screen readers as far as the rendering engine permits.
- No login, no cloud account, no server-side data processing, no tracking by default.
- Use local dependencies and local assets; do not depend on a third-party CDN at runtime.

---

## 2. Research: existing projects and what to reuse

The following are existing projects worth studying. Reuse mature engines rather than writing a plotting engine from scratch. The project should build its own user experience and a common data model around them.

| Project | What it is good at | License / commercial note | Recommendation |
|---|---|---|---|
| [JSXGraph](https://github.com/jsxgraph/jsxgraph) | Mathematics-first interactive graphs, points, curves, geometry, vectors, implicit curves, differential equations, statistics, 2D/3D and touch interaction | Dual-licensed LGPL or MIT; choose and comply with the applicable license, preserve notices | **Primary math/coordinate-plane engine.** Best match for school and university mathematics, function plots, and interactive coordinate work. |
| [Apache ECharts](https://github.com/apache/echarts) | Line, bar, scatter, pie, boxplot, heatmap, treemap, parallel, funnel, gauge, graph/network and custom series; responsive and mobile-oriented | Apache-2.0 | **Primary general/statistical chart engine.** Use for chart types that are not specifically mathematical coordinate constructions. |
| [Plotly.js](https://github.com/plotly/plotly.js) | Broad scientific and statistical charts, 3D plots, WebGL traces, interactive hover/zoom and SVG/PNG export | MIT | **Optional advanced engine.** Lazy-load for advanced 3D/scientific charts if the project genuinely needs them. It is not necessary for the first release. |
| [function-plot](https://github.com/mauriciopoppe/function-plot) | Lightweight 2D equation/function plotting, interactive line charts and scatterplots | MIT | Useful lightweight reference or fallback for a minimal equation plotter. Avoid adding it if JSXGraph already covers the needed function features. |
| [MathLive](https://github.com/arnog/mathlive) | Web-based mathematical formula input, LaTeX rendering, accessible math field, physical and virtual math keyboards | MIT | Add for the advanced equation editor, especially on phones. Not required for basic X/Y data entry. |
| [Math.js](https://github.com/josdejong/mathjs) | Parsing and evaluating mathematical expressions, matrices, units, complex values and numerical operations in JavaScript | Apache-2.0 | Use as the numeric expression parser/evaluator for equation plotting and derived calculations. Do not use JavaScript `eval`. |
| [Nerdamer](https://github.com/jiggzson/nerdamer) | Symbolic algebra, simplification, solving, calculus and exact symbolic results | Apache-2.0 | Optional later addition for symbolic features; not needed to draw ordinary graphs. |
| [jsPDF](https://github.com/parallax/jsPDF) | Browser-side PDF document creation, text, shapes, pages, images and downloadable PDF files | MIT | Use to build the PDF report in-browser. |
| [svg2pdf.js](https://github.com/yWorks/svg2pdf.js) | Converts supported SVG content to PDF in the browser through jsPDF | Check the repository's current license and supported SVG subset before adopting | Use for vector-quality SVG graph output where compatible. Keep a high-resolution raster fallback. |
| [GeoGebra](https://github.com/geogebra) | Full-featured math apps, geometry, graphing, statistics and calculus in the browser | GeoGebra's source is available, but the overall product has non-commercial restrictions for some uses; commercial users may need a license | Study its teaching UX, but do not assume the complete product or embed is free for a commercial service. |
| [Desmos Graphing Calculator API](https://www.desmos.com/) | Excellent graphing-calculator interaction and a familiar student experience | Commercial API plans apply; the 2026 commercial API documentation distinguishes basic and full integration, and feature access differs | Study interaction patterns. Do not make the product dependent on Desmos API unless the business is prepared for its commercial terms. |

### Research conclusions

**Recommended engine combination: JSXGraph + ECharts.** They solve different problems:

- JSXGraph is suited to a mathematical coordinate plane: axes, points, lines, functions, curves, geometry, vectors, and exploratory interaction.
- ECharts is suited to general data visualisation and statistical/categorical chart families.
- Plotly.js is an optional advanced module for future 3D/scientific features, not a required initial dependency.

Do not load every engine on the first page. Lazy-load an engine only when the selected graph type needs it. Keep a common internal graph specification so that the UI and export workflow do not depend on a particular chart library.

### Licensing process

Before release, create `THIRD_PARTY_NOTICES.md` and record the exact installed version, package URL, license, copyright notice, and any required attribution. Do not copy GeoGebra code, branded assets, or restricted components into the product without written licensing confirmation. JSXGraph's dual license should be handled deliberately rather than assumed. Re-check every package's actual installed license file during dependency review.

---

## 3. Scope and release priorities

### P0 — must ship in the first usable release

1. Responsive app shell for phone, tablet, laptop, and desktop.
2. X values bulk text area and Y values bulk text area.
3. One-value-per-line entry, with support for common pasted delimiters.
4. Pair X[i] with Y[i] by row/index.
5. Live pair count and parse/validation feedback.
6. Preview table containing every parsed pair before graph creation.
7. Scatter, line, and scatter-with-lines plotting on a labelled Cartesian coordinate plane.
8. Configurable graph title, X-axis label, Y-axis label, units, point colour, line colour, grid, and axis limits.
9. Pan, zoom, reset view, and point value inspection.
10. PDF export with graph, title, labels, and optional values table.
11. Download/import a local project file (JSON-based project format).
12. CSV/TSV paste/import, example data, clear/reset, keyboard navigation.
13. Local-first privacy and graceful offline support.
14. Error handling for mismatched arrays, invalid numbers, empty input, and extreme values.

### P1 — high-value student and lab features

- Multiple datasets/series on the same graph.
- Bar, horizontal bar, grouped/stacked bar, pie/doughnut, area, histogram, box plot, and frequency polygon.
- Frequency table, cumulative frequency table, and ogive.
- Linear regression and common curve fits, with equation and R-squared display where mathematically appropriate.
- Linear, logarithmic, semi-log, and log-log axes.
- Error bars and uncertainty columns.
- PDF options: graph only, graph + data table, or complete lab report.
- CSV download, graph image download, and copy graph as image.
- PWA install prompt and offline caching.
- Undo/redo for edits and local recent-project list.

### P2 — advanced graphing and differentiation

- Equation editor with `y = f(x)` and multiple expressions.
- Common function families: polynomial, rational, exponential, logarithmic, trigonometric, inverse trigonometric, piecewise, parametric and polar.
- Inequalities, implicit curves, vector fields, differential-equation visualisation, 3D scatter and 3D surfaces.
- Regression diagnostics and residual plot.
- Heatmap, contour plot, scientific error bars, and more advanced statistics.
- Worksheet/tutorial examples and teacher-friendly templates.
- Accessibility improvements, localisation, and optional classroom presets.

Do not delay P0 to implement every advanced chart type. Build the engine adapter architecture now, then add graph types incrementally.

---

## 4. Critical X/Y bulk-entry workflow

This is the most important feature. Build and test it before advanced chart types.

### Desktop layout

- Left panel: **X values** text area.
- Adjacent input panel: **Y values** text area.
- Below the input panels: parse status, number of values, and pair-count status.
- Main canvas: large graph preview.
- Under or beside the graph: row-by-row data table.
- A compact settings panel: graph style, labels, axis range, scale, grid, legend, export.

Suggested desktop split: a narrow input/settings rail around 30–36% of the workspace and a graph area around 64–70%. Use sensible min/max widths and let the graph remain the dominant visual area.

### Mobile layout

Never force two narrow text areas and a graph into one row on a phone.

- Place X and Y text areas in vertically stacked cards, or use a clear segmented `X values | Y values` tab while keeping value counts visible.
- Show a sticky bottom action row with `Preview graph` and `Export PDF` (PDF button becomes enabled only after a valid graph exists).
- Show graph preview in its own full-width panel. Data table can be collapsed below it.
- Use a comfortable text-entry size, large tap targets, and a mobile keyboard-friendly layout.
- On phones, allow the user to switch between Data, Graph, and Settings views without losing unsaved edits.

### Exact required interaction

1. User opens the app and sees an example or empty X/Y input.
2. User pastes all X values into X. Example: one value on each line.
3. User pastes all Y values into Y. Example: one value on each line.
4. The app parses both lists locally and immediately shows counts.
5. The app creates a pair preview by index: first X with first Y, second X with second Y, etc.
6. The user sees all rows and any errors before generating the graph.
7. User selects `Scatter`, `Line`, or `Scatter + line` and presses `Generate graph` (or enables live preview).
8. The graph appears with the same data and in the same row order.
9. User edits labels/range/style, then chooses `Generate PDF`.
10. A PDF is generated locally and downloaded; no server request is made.

### Example

X textarea:

```text
0
1
2
3
4
5
```

Y textarea:

```text
0
2
4
6
8
10
```

Expected pairs:

| Row | X | Y |
|---:|---:|---:|
| 1 | 0 | 0 |
| 2 | 1 | 2 |
| 3 | 2 | 4 |
| 4 | 3 | 6 |
| 5 | 4 | 8 |
| 6 | 5 | 10 |

Expected graph: six points on a straight rising line if `Scatter + line` is selected. The app must not invent additional measured points.

### Parsing rules

Implement a dedicated parser module, not parsing logic scattered through React components.

Accept:

- One number per line (primary format).
- Comma-separated values.
- Tab-separated values copied from spreadsheet cells.
- Semicolon-separated values.
- Space-separated values when a line contains multiple numbers.
- Decimal numbers, negative numbers, and scientific notation such as `-2.5`, `.75`, `1.2e-3`.

Trim whitespace around tokens. Ignore fully empty lines in the standard list mode. Reject non-numeric tokens, `NaN`, `Infinity`, and non-finite results. Return useful row/token positions in all validation messages.

Avoid ambiguous parser magic. If a pasted text includes two columns, offer an explicit `Paste two-column data` path that detects tab/CSV columns and fills X and Y. Do not guess whether a comma means a decimal separator or a delimiter; define the app's default as decimal point plus comma delimiter and state this in help text.

### Pair validation — never silently lose values

- If X count equals Y count, mark the dataset valid.
- If counts differ, show both counts and the exact unmatched trailing rows.
- Disable final graph/PDF generation by default until the mismatch is resolved.
- Offer explicit actions: `Add missing value`, `Remove extra value`, or `Use only first N complete pairs` after showing exactly which values would be excluded.
- Never silently truncate to `min(X.length, Y.length)`.
- If the user has blanks within a dataset, show a clear message. A later advanced mode may preserve blank rows as gaps; do not make blank handling unpredictable in P0.
- Keep entry order by default. Do not automatically sort by X because order is meaningful for time-series and parametric data. Offer `Sort by X` as an opt-in action and preview the reordered rows before applying it.

### Data table requirements

- Display row number, X, Y, and optional note/uncertainty columns.
- Preserve all valid values and their order.
- Make cells editable; edits should update parser state and graph preview.
- Allow add/delete row, copy table, paste table, undo/redo.
- Highlight invalid cells and the row number; show a readable explanation in text, not colour alone.
- On desktop, allow sticky column headers and comfortable scrolling.
- On mobile, use a horizontally scrollable table or row cards. Keep row number visible.

---

## 5. Graph types and mathematical correctness

The phrase “all kinds of graphs” should be translated into a growing, well-defined graph catalogue, not an unbounded promise. The UI should group types by how a student thinks about them.

### A. X/Y coordinate graphs

| Graph type | Use case | Default connection behaviour |
|---|---|---|
| Scatter | Plot independent measured coordinate pairs | Points only |
| Line | Show a sequence or trend, such as time vs distance | Connect points in entered order |
| Scatter + line | Show measured points and the connecting sequence | Points and straight segments |
| Step plot | Discrete/stepwise observations | Horizontal/vertical steps, with step position configurable |
| Smooth curve | Visual guide between points | Interpolation is visibly identified as an estimate, never as measured data |
| Multiple series | Compare two or more experiments | Separate colours and legend entries |

### B. School and university chart types

- Vertical and horizontal bar charts.
- Grouped and stacked bar charts.
- Pie and doughnut charts.
- Area charts.
- Histogram (requires bin rules and clear bin boundaries).
- Frequency polygon.
- Cumulative frequency graph / ogive.
- Box-and-whisker plot.
- Dot plot and strip plot.
- Stem-and-leaf display (can be a non-chart educational view).
- Error-bar chart for uncertainty measurements.

### C. Mathematics/function graphs

- Linear, quadratic, cubic, and higher polynomial functions.
- Rational functions, with discontinuities handled carefully.
- Exponential and logarithmic functions.
- Sine, cosine, tangent and related trigonometric functions.
- Inverse trigonometric functions.
- Absolute-value and root functions.
- Piecewise functions with domain restrictions.
- Parametric curves and polar curves.
- Implicit equations and inequalities where supported by the selected engine.
- Multiple functions on the same axes.

Use radians as the internal trigonometric convention, but make the angle-unit setting visible and support a degrees mode that converts correctly. Do not label a graph in degrees if the computation used radians without conversion.

### D. Scientific/statistical charts

- Linear-linear, semi-log and log-log axes.
- Linear and nonlinear regression/curve fitting with method named explicitly.
- Residual plots and regression diagnostics.
- Calibration curve.
- Error bars and uncertainty ranges.
- Heatmap, contour plot and vector field.
- 3D scatter and surface plot as later advanced modules.

### Important graph correctness rules

- A scatter plot must not connect points unless the selected graph type says so.
- A line graph connects in the chosen data order; do not sort automatically.
- A smooth curve must not imply that interpolated values were measured. Label it `interpolated` or `best-fit` as appropriate.
- A regression curve is not the same thing as connecting data points. Use a separate legend item and identify the regression method.
- Log axes cannot display zero or negative values. Show a validation error and identify the offending rows instead of quietly dropping them.
- Pie charts require non-negative values and meaningful categories; explain this in the UI.
- Histograms require numeric observations and a visible bin-width/bin-count choice.
- If the X-axis contains category labels, route the chart through a categorical chart mode, not the numeric Cartesian mode.
- Do not show roots, intercepts, trend lines, derivatives, or inferred points unless the user turns on the relevant analysis feature.

---

## 6. Equation/function workspace

This can be a separate tab named `Functions` or `Equation graphing` so ordinary X/Y users are not overwhelmed.

### Input examples

- `y = 2x + 3`
- `y = x^2 - 4`
- `f(x) = sin(x)`
- `y = exp(x)`
- `y = log(x)`

### Requirements

- Provide an expression field, a math keypad on mobile, and clear syntax examples.
- Support multiple functions, each with its own label, colour, visibility toggle and optional domain.
- Provide adjustable x-min, x-max, y-min and y-max.
- Offer radians/degrees for trigonometric expressions.
- Display a useful parse error beside the expression; do not crash or blank the entire graph.
- Sample adaptively or use the math engine's appropriate curve sampling so discontinuities are not drawn as false continuous lines.
- Prevent unsafe code execution. Never evaluate user-entered JavaScript with `eval`, `new Function`, or dynamically executed script strings.
- Use a dedicated expression parser with an allowlist of supported symbols and functions. For Math.js, configure and test a restricted expression surface; do not expose assignment/import or arbitrary execution features to untrusted input.

MathLive can be introduced for rich keyboard-friendly equation entry. For P0, a normal equation text input with a clear example may be enough.

---

## 7. Graph editing and student learning UX

### Graph controls

- Zoom in/out, fit all data, reset view.
- Pan by mouse drag or touch drag.
- Pinch zoom on mobile.
- Crosshair or coordinate readout.
- Hover/tap a point to show `(x, y)` and row number.
- Toggle points, connecting line, grid, minor grid, axes, tick labels, legend, and value labels.
- Axis title, axis unit, graph title and optional subtitle.
- Axis range: Auto or Manual min/max.
- Tick interval: Auto or Manual.
- Linear/log scale selector where valid.
- Aspect-ratio option: independent axes or equal scale for geometry.
- Colour and line-width controls with colour-blind-friendly defaults.

### Teaching-focused helpers

- Show a table row when a graph point is selected, and highlight a graph point when a table row is selected.
- Explain why the graph is currently invalid (for example: log axis with a zero value).
- Optional slope/gradient tool between selected points in a future release.
- Optional best-fit line and equation, clearly distinguished from the original data.
- Optional coordinate readout under the cursor.
- Short beginner hints: `X values are horizontal`, `Y values are vertical`, `Rows are paired by position`.

Keep explanations factual. Do not claim that a graph is “correct” merely because it renders; the software can validate formatting and pairing, but it cannot know whether the student's measured data is scientifically correct.

---

## 8. PDF export — a core product feature

The PDF is part of the product, not an afterthought. It must be legible when printed in black and white as well as viewed on a phone.

### Export dialog

Provide three preset options:

1. **Graph only** — large clean graph with title, axis labels, scale and legend.
2. **Graph + values** — graph plus the complete paired X/Y table.
3. **Lab report page** — title, optional student/experiment metadata, graph, labels, table, graph type, scale details and optional notes.

### PDF settings

- Page: A4 portrait, A4 landscape, and optionally Letter.
- Margins: consistent print-safe margins.
- Graph size: fit to page without distorting scale.
- Include/exclude data table, legend, notes, date, units and settings.
- Multi-page table when data is longer than one page; repeat table headers.
- Keep table values in their original entered order.
- Avoid splitting a row across pages.
- Use a readable embedded font where possible; test mathematical symbols, superscripts and minus signs.
- Provide a clear filename, e.g. `student-graph-2026-12-05.pdf` or a sanitized graph title.

### Export implementation

- Generate the PDF entirely in the browser.
- Use jsPDF as the base document builder.
- Use SVG-to-PDF conversion for supported SVG graphs to preserve vector quality.
- Prefer a dedicated graph export adapter for each rendering engine.
- Keep a high-resolution PNG/JPEG fallback for Canvas/WebGL output or unsupported SVG features.
- For a hybrid graph, use SVG for axes/text/lines where possible and high-resolution raster only for WebGL/canvas layers that cannot be represented as vectors.
- Do not simply screenshot the entire application page: it can capture buttons, menus, mobile layout, or clipped text.
- Build the PDF from graph settings + data, not by printing the DOM as-is.
- Provide a preview or at minimum a clear export status/error. Do not show a fake success state before the PDF has been generated.

### PDF acceptance checks

- PDF opens in Chrome, Edge, Firefox, Android PDF viewers and common desktop readers.
- Graph remains sharp at 200–400% zoom when vector output is available.
- No clipped axis titles, legends or page-edge labels.
- Large data tables continue cleanly to subsequent pages.
- Negative numbers, decimals, scientific notation, superscripts and units render properly.
- Empty graph titles/labels do not create awkward blank placeholders.

---

## 9. Import, export, and local projects

### Input formats

P0:
- Direct X textarea and Y textarea.
- Two-column paste from Excel/Google Sheets/LibreOffice (TSV/CSV).
- CSV and TSV file import.

P1:
- XLSX import through SheetJS Community Edition only after checking current CE licensing and package provenance.
- Optional JSON import from this app's own project format.

### Output formats

- PDF.
- PNG and SVG where the selected graph engine can export them reliably.
- CSV/TSV for the data table.
- Project file, e.g. `.graphstudio.json`, containing values, graph settings, metadata and schema version.

### Project file design

The project file must include a schema version and be forward-migration-friendly. Never store executable code in it.

```json
{
  "schemaVersion": 1,
  "app": "Student Graph Studio",
  "title": "Distance versus time",
  "createdAt": "2026-12-05T00:00:00.000Z",
  "updatedAt": "2026-12-05T00:00:00.000Z",
  "graph": {
    "type": "scatter-line",
    "xAxis": { "label": "Time", "unit": "s", "scale": "linear", "min": null, "max": null },
    "yAxis": { "label": "Distance", "unit": "m", "scale": "linear", "min": null, "max": null },
    "showGrid": true,
    "showLegend": false,
    "connectInInputOrder": true
  },
  "datasets": [
    {
      "id": "series-1",
      "name": "Experiment 1",
      "x": [0, 1, 2, 3, 4, 5],
      "y": [0, 2, 4, 6, 8, 10]
    }
  ]
}
```

Validate imported JSON against a schema and enforce sensible size/row limits. Ignore unknown fields safely; never execute content from a project file.

### Local storage

- Use IndexedDB for saved projects and larger datasets.
- Dexie is a suitable wrapper if desired; raw IndexedDB is also acceptable.
- Use localStorage only for small preferences (theme, last-selected workspace, display settings).
- Provide `Clear local data` in settings with a confirmation dialog.
- Make it obvious that projects are stored on this device/browser and are not synced to an account.

---

## 10. Offline-first / no-backend architecture

### Runtime architecture

```text
Browser / Installed PWA
│
├── React + TypeScript UI
│   ├── Data entry workspace
│   ├── Pair validation + preview table
│   ├── Graph settings
│   ├── Graph viewport
│   └── PDF/export dialogs
│
├── Domain layer (engine-independent)
│   ├── Parser
│   ├── Data validation
│   ├── Pairing + transformations
│   ├── Graph document model
│   └── Export document model
│
├── Rendering adapters (lazy loaded)
│   ├── JSXGraph adapter — mathematical coordinate graphs
│   ├── ECharts adapter — statistics/general charts
│   └── Plotly adapter — optional advanced scientific/3D charts
│
├── Web Worker(s)
│   ├── Large dataset parsing/validation
│   ├── Regression/statistics calculations
│   └── Expensive sampling/transforms
│
├── Browser storage
│   ├── IndexedDB — saved graph projects
│   └── localStorage — preferences only
│
├── Export layer
│   ├── jsPDF
│   ├── SVG-to-PDF adapter
│   └── PNG/SVG/CSV/project-file downloads
│
└── Service worker / PWA
    └── Cached app shell and bundled dependencies
```

### Suggested technology stack

| Layer | Recommended option | Why |
|---|---|---|
| App | React + TypeScript | Mature ecosystem, predictable component boundaries, good AI-agent support |
| Build | Vite | Fast development and static production builds |
| Styling | CSS variables + Tailwind or a small tokenised CSS system | Consistent responsive design and easy theme support |
| Components | Accessible headless primitives or shadcn/ui-derived components | Good forms, dialogs, tabs and menus without forcing a chart UI |
| Math plotting | JSXGraph | Mathematics-specific interaction and geometry |
| Statistical/general charts | Apache ECharts | Broad chart catalogue and responsive rendering |
| Advanced 3D (later) | Plotly.js or ECharts GL after a proof-of-concept | WebGL-based advanced visualisation |
| Expression parsing | Math.js | Browser-side numeric expression parsing/evaluation |
| Formula entry (later) | MathLive | Math input and mobile virtual keypad |
| PDF | jsPDF + SVG-to-PDF adapter | Browser-only report generation |
| CSV | Papa Parse or a carefully tested small parser | Reliable local CSV/TSV parsing |
| Local database | IndexedDB; optionally Dexie | Browser-local project storage |
| PWA | `vite-plugin-pwa` / Workbox | Static app shell caching and installability |
| Tests | Vitest + React Testing Library + Playwright | Parser/component/browser/device-flow testing |

Pin tested versions in the lockfile. Bundle packages with the app; do not load them from an unpkg/jsDelivr CDN in production. Use dynamic imports for optional graph engines and export modules.

### Is C++ / WebAssembly needed?

**No, not for the first version.** Graph rendering is already well served by JavaScript, SVG, Canvas, and WebGL. JSXGraph, ECharts, Math.js and Plotly run in the browser. Use Web Workers to keep expensive parsing and statistics work off the UI thread. Consider C++/WASM only if profiling later demonstrates a real bottleneck in a specific numerical operation. Do not add a C++ toolchain merely to plot a few thousand student points.

### Deployment

- Build to static assets.
- Host on GitHub Pages, Cloudflare Pages, or any static host.
- No Worker, API, database service or server function is needed for the core product.
- Service worker caches the app shell and required local chunks after first visit.
- The app should explain the offline state and show a retry/update action when a new release is available.

---

## 11. Data model and domain boundaries

Keep graph data and chart-library configuration separate. Do not store ECharts option objects or JSXGraph object references as the canonical user document.

### Core TypeScript model (illustrative)

```ts
export type GraphType =
  | "scatter"
  | "line"
  | "scatter-line"
  | "step"
  | "bar"
  | "horizontal-bar"
  | "pie"
  | "area"
  | "histogram"
  | "boxplot"
  | "frequency-polygon"
  | "ogive"
  | "function";

export interface Dataset {
  id: string;
  name: string;
  x: number[];
  y: number[];
  color?: string;
  visible: boolean;
}

export interface AxisConfig {
  label: string;
  unit?: string;
  scale: "linear" | "log";
  min: number | null;
  max: number | null;
  tickInterval?: number | null;
}

export interface GraphDocument {
  schemaVersion: 1;
  id: string;
  title: string;
  graphType: GraphType;
  datasets: Dataset[];
  xAxis: AxisConfig;
  yAxis: AxisConfig;
  showGrid: boolean;
  showLegend: boolean;
  showPointLabels: boolean;
  connectInInputOrder: boolean;
  notes?: string;
}
```

Expand types as features are added. For chart families that do not have numeric X/Y pairs (pie/category bars/histogram), introduce typed categorical or distribution datasets rather than forcing every dataset into the same shape.

### Domain services

Create small pure functions/services:

- `parseNumericList(text, options)`
- `parseTwoColumnText(text, options)`
- `validateDataset(dataset, graphType, axisConfig)`
- `pairXY(xResult, yResult)`
- `sortDatasetByX(dataset)` — called only after an explicit user action
- `buildGraphDocument(formState)`
- `calculateRegression(dataset, method)`
- `buildPdfReport(graphDocument, exportOptions)`
- `migrateProjectFile(input)`

Each service should have unit tests. Keep UI-specific formatting out of parsing and math functions.

---

## 12. Rendering adapter interface

Create a rendering abstraction so the rest of the app never calls chart-library APIs directly.

Illustrative interface:

```ts
export interface GraphRenderer {
  mount(container: HTMLElement, document: GraphDocument): Promise<void> | void;
  update(document: GraphDocument): Promise<void> | void;
  resize(): void;
  exportSvg?(): Promise<string | null>;
  exportPng?(pixelRatio?: number): Promise<Blob | null>;
  destroy(): void;
}
```

The JSXGraph adapter and ECharts adapter both implement this interface. An optional Plotly adapter can implement it later. Keep callbacks for point selection and data-table linking in a separate event interface.

### Rendering lifecycle rules

- Mount one renderer per active graph panel.
- Call `resize()` when the graph container changes size, orientation changes, or a side panel opens/closes.
- Destroy renderers and listeners when switching engines or unmounting the graph.
- Avoid re-mounting the chart for every keystroke; debounce where needed and use the engine's update API.
- Keep the graph viewport state separate from the data document where possible.
- Ensure hidden mobile tabs do not cause zero-width graph initialisation; render/resize when the graph tab becomes visible.

---

## 13. UI/visual design direction

The design should feel like a modern education/science tool, not a generic analytics dashboard.

### Visual language

- Clean warm-neutral or light background with a strong readable graph canvas.
- One primary accent colour for actions and selection; use a limited chart palette for datasets.
- Clear typography and compact but comfortable controls.
- Graph grid lines should be light; axes should remain visually distinct.
- Avoid heavy shadows, neon gradients, excessive glass effects, and tiny labels.
- Dark theme optional, but PDF output should default to a print-friendly white background.

### App structure

Top bar:
- Product mark and name.
- Workspace switch: `Plot data` / `Functions` / `Examples`.
- Save project / Open project.
- Theme control and Help.

Main workspace:
- `Data` section with X and Y inputs.
- `Preview table` section.
- `Graph` workspace.
- `Graph settings` section or collapsible drawer.

Action hierarchy:
- Primary: `Generate graph`.
- Secondary: `Add series`, `Load example`, `Import data`.
- Export action: `Generate PDF` / `Download PDF` once valid.

Empty state:
- Show a short instruction and a working sample action.
- Do not show a blank graph with cryptic toolbar buttons.

Error state:
- Tell the user which value/row needs attention.
- Keep the entered text intact after an error.

### Mobile-specific acceptance

- No horizontal page overflow at 320 CSS px width.
- Textareas and buttons remain usable with the on-screen keyboard visible.
- Graph canvas has a practical minimum height and does not get squeezed to a thin strip.
- Controls can be reached without precision tapping.
- No hover-only interactions; every point interaction has a tap equivalent.
- PDF generation does not depend on a desktop-only print dialog.

---

## 14. Accessibility and localisation

- Use semantic headings, labels, buttons, fieldsets and accessible dialogs.
- Every textarea has a persistent visible label and a short format hint.
- Do not communicate validation only through red/green colour.
- Keyboard: Tab/Shift+Tab, arrow keys in tables where sensible, Enter/Space on actions, Escape to close dialogs.
- Provide textual data table equivalent for every graph.
- Ensure focus is visible and returned sensibly after dialogs.
- Verify contrast in light and dark themes.
- Respect reduced-motion preferences.
- Use screen-reader announcements for parse results and validation state without announcing every keystroke excessively.
- Keep labels ready for translation. Start with English; do not hard-code text in dozens of unrelated components.

---

## 15. Performance and large data handling

The first release is for student datasets, not a billion-point research dashboard. Still, avoid blocking the UI.

- Keep initial page code small and load JSXGraph/ECharts modules only when required.
- Lazy-load jsPDF and SVG-to-PDF packages only when export is requested.
- For small/medium datasets, parsing can be synchronous if it stays fast; move large imports, statistics and regression to a Web Worker.
- Consider a worker threshold after measuring real devices; do not create worker complexity without a reason.
- Use typed arrays only where they provide a measured benefit.
- Use Canvas/WebGL-capable chart modes for high-volume chart types when suitable.
- Debounce expensive redraws, but keep feedback immediate for small lists.
- Avoid storing duplicate large arrays in multiple state layers.
- Test on a low/mid-range Android phone and a modest Windows laptop.

Suggested test datasets:

- 6 points — ordinary school exercise.
- 100 points — routine lab data.
- 5,000 points — large classroom dataset.
- 50,000 points — stress test, with clear UI progress/worker behaviour if supported.

Do not promise that every graph type will render 50,000 points smoothly on every phone.

---

## 16. Security and privacy

- No login or user profile in the first release.
- No backend endpoint for values, projects, screenshots or PDFs.
- Do not add analytics or advertising trackers by default.
- Do not use `eval`, `new Function`, or script execution for formulas or imported files.
- Validate imported project JSON and CSV size before processing.
- Avoid rendering untrusted text as HTML. Use normal text nodes and safe math rendering.
- Keep dependency versions locked and run dependency audits.
- Provide a visible privacy statement: `Your graph data is processed in this browser and is not uploaded by this app.` This must remain true after every feature addition.
- If a future share feature uploads anything, it changes the privacy promise and requires a separate architecture/product decision.

---

## 17. Testing strategy and release gates

### Unit tests

Parser tests must include:

- Newline list.
- Comma list.
- Tab-separated list.
- Semicolon list.
- Space-separated list.
- Negative, decimal, leading-dot and scientific-notation values.
- Trailing whitespace and empty lines.
- Empty input.
- Invalid token with exact row/token location.
- `NaN`, `Infinity`, `-Infinity` and overflow.
- Mismatched X/Y lengths.
- Explicit removal/use-first-N mismatch resolution.
- Input order preservation.

Domain tests:

- Correct X/Y index pairing.
- Sort by X only after explicit request.
- Log axis rejects zero/negative values.
- Scatter does not connect points.
- Line uses entered order.
- Project JSON validates and migrates.
- PDF page/table pagination calculations.

### Component tests

- X and Y textareas retain data on errors.
- Counts update correctly.
- Pair table is accurate.
- Mismatch blocks Generate until resolved.
- Selecting chart type updates preview appropriately.
- Changing labels updates the graph document.
- Point selection highlights the corresponding data row.
- Mobile tabs preserve unsaved text.
- Export buttons are disabled when invalid.

### End-to-end tests (Playwright)

1. Open the app on a desktop viewport.
2. Paste X and Y sample values.
3. Verify six correct pairs.
4. Generate scatter+line graph.
5. Change title and axis labels.
6. Export a PDF and verify a file was downloaded.
7. Reload and import a saved project file.
8. Repeat on a narrow mobile viewport.
9. Simulate offline after first load and verify that the app shell opens.
10. Confirm no graph dataset is sent to a network endpoint.

### Browser/device matrix

- Chrome/Chromium desktop.
- Firefox desktop.
- Edge desktop.
- Safari on iOS where available.
- Chrome on Android.
- A narrow phone viewport and a tablet viewport.

### Release gates

Do not ship until:

- X/Y pairing is correct and mismatch handling is safe.
- Graphs preserve source data and order.
- PDF output contains the correct graph and all requested values.
- Mobile interaction is usable without horizontal page scrolling.
- App works without a backend and can reopen offline after caching.
- All third-party licenses and notices are reviewed.

---

## 18. Suggested repository structure

```text
student-graph-studio/
├── public/
│   ├── icons/
│   ├── examples/
│   └── manifest.webmanifest
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── routes.tsx
│   │   └── providers/
│   ├── components/
│   │   ├── layout/
│   │   ├── forms/
│   │   ├── dialogs/
│   │   └── data-table/
│   ├── features/
│   │   ├── data-entry/
│   │   ├── data-import/
│   │   ├── graph-workspace/
│   │   ├── graph-settings/
│   │   ├── examples/
│   │   ├── projects/
│   │   └── export/
│   ├── domain/
│   │   ├── models/
│   │   ├── parsing/
│   │   ├── validation/
│   │   ├── pairing/
│   │   ├── statistics/
│   │   └── migrations/
│   ├── renderers/
│   │   ├── contracts.ts
│   │   ├── jsxgraph/
│   │   ├── echarts/
│   │   └── plotly/          # optional/later
│   ├── workers/
│   ├── storage/
│   ├── pdf/
│   ├── hooks/
│   ├── styles/
│   └── main.tsx
├── tests/
│   ├── unit/
│   ├── components/
│   └── e2e/
├── THIRD_PARTY_NOTICES.md
├── README.md
├── package.json
├── vite.config.ts
└── tsconfig.json
```

This is a guide, not a reason to create hundreds of empty files. Build a small vertical slice first and expand only when a module is real.

---

## 19. Implementation plan for AI coding agents

Agents should build in small tested milestones. Do not ask one agent to implement every feature in one uncontrolled pass.

### Milestone 0 — repository and design system

- Create the React + TypeScript + Vite project.
- Add formatting, linting, TypeScript strict mode, test runner and a basic CI build.
- Define spacing, typography, colour tokens, buttons, cards, labels, dialogs and responsive breakpoints.
- Create a first responsive shell with empty states.
- No graph engine yet.

**Done when:** app builds, is responsive, has reusable form primitives, and has no console errors.

### Milestone 1 — X/Y parser and validation (highest priority)

- Implement pure numeric-list parser.
- Implement two-column TSV/CSV parser.
- Implement X/Y pairing and mismatch resolution model.
- Build X/Y textareas and parsed data preview.
- Add complete unit tests before graph integration.

**Done when:** sample X/Y arrays produce exact pairs; mismatches and invalid tokens are explained; no value is silently lost.

### Milestone 2 — first graph using JSXGraph

- Add JSXGraph as a lazy-loaded dependency.
- Implement scatter, line and scatter+line renderers.
- Add labels, grid, point tooltip, range and reset view.
- Add data-row ↔ graph-point selection.
- Verify renderer cleanup and resize behaviour.

**Done when:** the graph exactly matches the input values, is usable on touch, and updates after valid edits.

### Milestone 3 — PDF export

- Add jsPDF and SVG-to-PDF export adapter.
- Implement Graph only and Graph + values presets.
- Implement data table pagination.
- Add raster fallback and error reporting.
- Test exported files on multiple PDF viewers.

**Done when:** PDF contents match the on-screen graph and table, with no clipping or wrong values.

### Milestone 4 — import, project save, and offline support

- Add CSV/TSV imports.
- Add versioned project JSON import/export.
- Add IndexedDB for local projects.
- Add service worker/PWA and offline app shell.
- Add privacy statement and clear-local-data action.

**Done when:** users can save, reopen, export, and work offline without any backend.

### Milestone 5 — ECharts general charts

- Add ECharts as a lazy-loaded engine.
- Implement bar, pie, area, histogram and box plot in sensible order.
- Add categorical dataset model and chart-specific validation.
- Extend PDF adapter and tests.

**Done when:** each chart type has a valid input model, clear settings, and a correct PDF representation.

### Milestone 6 — advanced maths and scientific features

- Add Math.js expression parsing with a restricted function allowlist.
- Add optional MathLive formula field.
- Add function graphs and multiple expressions.
- Add regression, frequency polygon, ogive and log-axis features.
- Consider Plotly.js/ECharts GL for 3D only after a bundle/performance proof-of-concept.

**Done when:** each advanced feature has a mathematical specification, edge-case tests and a visible explanation of assumptions.

### Milestone 7 — polish and launch

- Improve accessibility and screen-reader behaviour.
- Validate on Android/iOS/desktop.
- Add examples, onboarding, help, SEO metadata and documentation.
- Check every dependency's license.
- Measure bundle size and slow-device performance.
- Run final offline and privacy tests.

---

## 20. AI-agent execution rules

Paste these rules into the coding agent's task context:

1. Read this specification fully before changing files.
2. Implement one milestone at a time. Do not skip parser tests to reach the graph UI faster.
3. TypeScript strict mode must remain enabled. Do not solve type errors with broad `any` casts.
4. Never use `eval`, `new Function`, remote code execution, or untrusted HTML rendering.
5. Never silently drop, sort, truncate, or invent data points.
6. Keep chart engine APIs inside `src/renderers/`; components use only the shared domain model and renderer contract.
7. Lazy-load graph engines and PDF libraries.
8. Do not add a backend, login, cloud storage, analytics, paid API, or external CDN dependency.
9. Do not hard-code only the sample dataset. The parser and graph must support arbitrary valid user values within documented limits.
10. Every new graph type must define input requirements, invalid-data behaviour, default rendering semantics and PDF behaviour.
11. Every bug fix must add or update a regression test.
12. After each milestone: run type check, lint, unit tests, production build and relevant Playwright tests; report actual results rather than claiming unrun tests passed.
13. Keep UI responsive and keyboard-accessible. Do not accept a desktop-only implementation.
14. Use the current official documentation for libraries; check versions and licenses instead of guessing APIs.
15. Keep a `DECISIONS.md` entry for major architecture changes and explain why a recommended library was replaced.

---

## 21. Product quality checklist

### Data entry

- [ ] X values can be pasted in bulk.
- [ ] Y values can be pasted in bulk.
- [ ] One value per line works.
- [ ] Tab/CSV paste works.
- [ ] Value counts are visible.
- [ ] Every pair is shown in a table.
- [ ] Mismatched counts are explicit and block unsafe generation.
- [ ] Invalid token location is displayed.
- [ ] No entered text is lost on error.
- [ ] Input order is preserved.

### Graph

- [ ] Scatter, line and scatter+line are distinct.
- [ ] Axes are labelled and scaled correctly.
- [ ] Points map to the exact row values.
- [ ] Zoom, pan, reset and touch work.
- [ ] Selecting a point can identify its data row.
- [ ] No data is silently modified.

### Export

- [ ] PDF graph matches the selected graph type.
- [ ] Optional data table includes all rows.
- [ ] Multi-page tables work.
- [ ] PDF fonts and symbols render.
- [ ] Vector export is used where possible.
- [ ] Raster fallback remains sharp enough for print.

### Product/engineering

- [ ] Layout works at 320 px and up.
- [ ] App can run offline after caching.
- [ ] No backend/API is required.
- [ ] No dataset is sent over the network.
- [ ] All dependencies and licenses are documented.
- [ ] Tests cover parser, pairing, renderer and export.

---

## 22. Differentiation and growth opportunities

Avoid trying to beat Desmos or GeoGebra at every part of mathematics on day one. The clearest wedge is **the fastest way to turn classroom/lab X/Y values into an understandable and printable graph**.

Potential differentiators:

- Two-box bulk X/Y input that is obvious even to a first-time student.
- Pair-validation and row highlighting that help catch mistakes before plotting.
- A truly useful data table linked to graph points.
- High-quality A4 lab-report PDF in one action.
- Useful defaults for school and science practicals.
- Offline, private, no-account usage.
- Examples for distance-time, velocity-time, Ohm's law, calibration curves, simple pendulum, frequency distribution and other curriculum/lab topics.
- Explanations of graph types and common mistakes.

### Ethical monetisation paths (future, optional)

The core version can remain free and genuinely useful. Possible future paths include educational sponsorships, donations, institutional support, or clearly labelled ads that do not obstruct the graphing workflow. Keep the essential graphing and PDF export available without a paywall if the product's goal is student usefulness.

Because the app has no backend, do not build a fake-secure subscription system in the browser. Client-side feature flags can be inspected or bypassed. A real paid entitlement system would require a trusted verification mechanism and would change the no-backend constraint. Treat monetisation as a separate future architecture decision, not a P0 requirement.

### Search/content strategy

Create useful landing pages and examples for specific student intents, such as:

- Plot X and Y values online.
- Distance-time graph maker.
- Velocity-time graph maker.
- Scatter plot from two columns.
- Frequency polygon maker.
- Ogive graph maker.
- Histogram from raw data.
- Graph paper / coordinate plotter.
- Lab graph PDF maker.

Each page should use the same core application, provide a relevant sample dataset, and explain the chart's purpose. Do not generate thin duplicate SEO pages with no useful educational content.

---

## 23. Official references and project links

Use these links as the starting points for implementation research. API details and licensing can change; verify against the installed package version before coding.

### Engines and math input

- JSXGraph repository: https://github.com/jsxgraph/jsxgraph
- JSXGraph documentation: https://jsxgraph.org/docs/
- JSXGraph examples: https://jsxgraph.org/share/
- Apache ECharts repository: https://github.com/apache/echarts
- Apache ECharts features: https://echarts.apache.org/en/feature.html
- Apache ECharts renderer guide: https://github.com/apache/echarts-doc/blob/master/en/tutorial/renderer.md
- ECharts GL extension: https://github.com/ecomfe/echarts-gl
- Plotly.js repository: https://github.com/plotly/plotly.js
- Plotly JavaScript chart docs: https://plotly.com/javascript/
- Plotly static image export: https://plotly.com/javascript/static-image-export/
- function-plot repository: https://github.com/mauriciopoppe/function-plot
- MathLive repository: https://github.com/arnog/mathlive
- Math.js expression parsing docs: https://mathjs.org/docs/expressions/parsing.html
- Nerdamer: https://github.com/jiggzson/nerdamer

### PDF, local storage, import and PWA

- jsPDF repository: https://github.com/parallax/jsPDF
- svg2pdf.js repository: https://github.com/yWorks/svg2pdf.js
- Papa Parse repository: https://github.com/mholt/PapaParse
- Dexie repository: https://github.com/dexie/Dexie.js
- Vite PWA documentation: https://vite-pwa-org.netlify.app/
- SheetJS Community Edition license: https://docs.sheetjs.com/docs/miscellany/license/

### Products to study, not blindly embed

- GeoGebra integration examples: https://github.com/geogebra/integration
- GeoGebra licensing explanation: https://github.com/geogebra/legal/blob/main/geogebra_license.md
- Desmos commercial API plans (updated September 23, 2026): https://help.desmos.com/hc/en-us/articles/49078363315725-API-Plans-for-Commercial-Use

---

## 24. Final build brief

Build a responsive, polished, offline-capable student graphing website with no application backend. The main experience must let a student paste X values into one box and Y values into another, one value per line, instantly inspect their row-by-row pairs, correct any mismatch, and generate a mathematically accurate scatter/line graph. Make graph labels, axes, scale, grid, zoom and touch interaction easy to control. Export a professional A4 PDF locally with a graph-only or graph-plus-values option.

Use React + TypeScript + Vite, JSXGraph for maths/coordinate graphs, Apache ECharts for general/statistical charts, jsPDF + SVG-to-PDF for PDF reports, IndexedDB for local projects, and a PWA service worker for offline use. Load optional modules only when needed. Do not add C++, a backend, accounts, cloud storage or external runtime APIs unless a measured later requirement forces a deliberate architecture change.

**The first implementation milestone is not “support every graph.” It is to make bulk X/Y input, exact pairing, an accurate Cartesian graph and a flawless PDF export exceptionally reliable.** Build the rest on that foundation.
