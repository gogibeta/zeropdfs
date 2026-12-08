# 34th changes — Toffeekit-style design rebuild (shell, home, cards, ad slots)

**Date:** 2026-12-08 23:48–2026-12-09 00:00 IST · **Deployment:** `6d0a0c25` (971 pages) · **Result:** the whole site now renders in the Toffeekit-style shell — dark Classic default, fixed top bar, 260px sidebar, new tool cards, empty ad-slot placeholders — live-verified 10/10 on the fresh deployment URL. Two cosmetic fixes (card-label wrap, theme icon) are in code and ship with the next deploy.

## 1. What changed (files)

- `src/layouts/BaseLayout.astro` — fixed 56px top bar on all widths (logo, sidebar toggle Ctrl+B, breadcrumb, search pill, favorites heart, theme toggle); sidebar 260px with Home / Recent / Favorites / All tools + 13 categories with counts + "0 uploads. Ever." + language selector; sidebar collapses to a 64px icon rail on desktop (persisted) and becomes a drawer on mobile; dark Classic is now the default theme (only an explicit `light` choice opts out); slim footer.
- `src/index.css` — Poppins body/display, JetBrains Mono; dark tokens `#1b1b1e` page / `#161618` sidebar / `#323238` border / `#3a95f5` accent; light tokens `#fff` / `#f4f4f5` / `#e6e7ea` / `#2b8bf2`; `.tool-card` restyle (no lift/shadow, hover lightens fill + arrow); `.ad-slot` dashed placeholder; `.side-nav-item` + `.sidebar-collapsed` rail rules; buttons/inputs re-tokened.
- `src/components/ToolCard.astro` — icon tile + small uppercase category label, bold 17px title, 2-line description, hover arrow bottom-right, favourite star top-right, optional badge chip.
- `src/components/AdSlot.astro` — NEW. Empty placeholder ("Your brand here / Ad slot N — open"). No ad network, no third-party code, no sponsor content.
- `src/pages/index.astro` — home rebuilt: hero (H1 "875 tools, right in your browser." with blue "browser.", stats, search, dashed dropzone) + right rail with 6 ad slots; Just added (8 newest, "New" badges); Start from a task (8 task cards); Quick actions; Recent/Favorites; Most used (16 numbered); banner ad slot (slot 7); Browse by shelf (13 category cards with top 3 tools + "and N more"); numbered category sections; Private by design panel; FAQ; CTA. Marquee removed.
- `src/pages/tools.astro` — NEW. All-tools index (`/tools/`): 13 numbered category sections, 8 cards each + "Show all" links. The sidebar "All tools" link now points here (was a `/#browse` anchor).
- `src/pages/category/[cat].astro` — now uses the shared `ToolCard` component; tokens updated.
- `src/pages/[slug].astro` — tool pages use the shared `ToolCard` for related tools; header, panels, FAQ and breadcrumb re-tokened to the new dark/light tokens.

No competitor code, CSS, JS, logos, brand assets or descriptions were copied. All copy is original; the design tokens were sampled from the live site's rendered output.

## 2. Live verification (cloud browser, deployment `6d0a0c25`, 1920×1000)

First check on the production domain showed the OLD homepage — the site's service worker precaches `/` and the browser profile served the stale copy (subpages were already new). Re-checked on the fresh deployment URL: **10/10 PASS**.

- Default theme dark, pixel-sampled exact: page `#1b1b1e`, sidebar `#161618`, top bar `#161618`-ish, hero blue `#3a95f5`.
- Top bar fixed at every scroll position; breadcrumb, search pill with ⌘K, favorites heart, moon toggle all present.
- Sidebar 260px, order Home / Recent / Favorites / All tools (875), 13 categories with counts summing to 875.
- Hero H1 + blue "browser.", search, dropzone, right rail with 6 dashed ad slots ("Ad slot 1–6 — open").
- Sections in order: Just added (8 "New" badges), Start from a task (8), Quick actions (12 pills), Recent/Favorites (empty states), Most used (16 numbered 01–16), banner ad slot 7, Browse by shelf (13 cards with top 3 tools), numbered category sections 01–13, Private by design (No uploads / No account / No cloud AI / Works offline), FAQ (6), CTA.
- Card hover: background lightens, title turns blue, ↗ arrow bottom-right, no lift/shadow.
- Sidebar toggle: collapses to ~64px icon rail, main column widens; restores on second click.
- Theme toggle: switches to light (white page) and back to dark.
- Full-page scroll: no overlap, clipping or unreadable text.
- `/tools/` and `/merge-pdf/` load with the same chrome; Merge PDF workspace renders (dropzone, "Choose files", disabled "Run Merge PDF" until files added, How-to, specs, FAQ, related tools).

## 3. Known issues found during verification (fixed in code, ship with next deploy)

- Long category labels truncated mid-word when a card also has a badge ("BUSINESS & COLL…"). Fixed: label row now wraps instead of truncating (ToolCard + client-rendered card HTML in `index.astro`).
- Theme toggle icon stayed a moon in light mode. Fixed: moon shows in light mode, sun in dark mode (BaseLayout).

## 4. Service-worker staleness (returning visitors)

The service worker precaches `/`, so a browser that visited before the deploy can show the old homepage until its service worker updates on the next visit (install re-fetches the precache; the activate handler clears old caches). New visitors and the deployment URL are unaffected. Not a build or deploy fault — recorded so a stale-looking homepage is diagnosed as cache first.

## 5. Build / deploy

**Build:** exit 0, 971 pages in 116s; harden-dist clean (0 map leaks, 5 decoys). **Deploy:** `6d0a0c25`, `https://6d0a0c25.zeropdfs.pages.dev`, 1073 assets.

## 6. Still NOT DONE (next)

- Batch 34b: the 10 BROKEN tools (html-to-pdf, barcode-generator, quote-generator, nps-calculator, video-converter, javascript-minifier, profile-picture-maker, time-calculator, timer, markup-calculator) — fix in code, live-verify, deploy.
- Then: 162 OURS-MISSING feature gaps, then 106 genuinely-missing new tools (see `~/workspace/toffeekit-research/overlap-gaps.md`), each batch built, deployed, live-verified, documented and pushed.
- Batch 33 (4 audio/voice tools: pdf-to-audio, mic-test, webcam-test, audio-to-pdf) still awaits the user's presence to approve a fresh browser upload card.
