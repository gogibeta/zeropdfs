# Batch 71 — ProseForge tools (2026-12-12, user order 22:40 IST)

Source downloaded from user's proseforge.pages.dev (same Cloudflare
account): index.html, app.js, styles.css, pkg/engine.js +
engine_bg.wasm (927,788 B Rust/WASM). Engine vendored self-hosted at
public/vendor/proseforge/; lib/proseforge.ts ports the app logic
(loader with cache-bust retry, ZIP/OOXML in-place editing, C2PA +
author-metadata scrub). Five separate pages, same logic, our theme:

- /ai-humanizer — Plagiarism & AI Humanizer (14 controls, presets,
  mode/dialect/protected terms/voice sample/alignment, docx/xlsx/zip/
  code files, fact audit, stages, word diff)
- /ai-pattern-checker — AI Pattern & Signature Checker (score,
  verdict, AI/refined/human split, tell families, risky spans, heatmap)
- /document-similarity — Pairwise Document Similarity (composite,
  Jaccard/Winnowing/TF-IDF/LCS/containment, shared passages highlight)
- /code-comment-humanizer — Code Comment & Docstring Humanizer
  (13 languages, persona, executable-tokens badge)
- /citation-inserter — Citation Inserter & BibTeX Generator
  (taxonomy picker, custom refs, BibTeX/LaTeX/IEEE/APA, manuscript insert)

Build exit 0, 1944 pages, sitemap 963, harden 0 leaks. Production
4e53b1e9. Live 5/5 (22:44–22:45 IST): humanizer 76→74 words, 19
changes, fact audit 100% PASS; checker score 69 verdict AI
(68.8/10.9/20.3); similarity composite 29.7% (engine-verified in
Node, exact); code badge 100% Untouched, 2 comments; BibTeX
@inproceedings{vaswani2017attention. Site 917 tools.
