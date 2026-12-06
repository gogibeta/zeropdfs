# 30th changes — Home page rebuilt to actually match backbencher (2026-12-06 22:13 IST)

## Why
The user disputed the batch-17 claim that the home page "looks like backbencher".
A proper browser study (both home pages, desktop 1920px) proved him right: only the
surface styling matched. The layout was a different animal — top-header landing
page vs sidebar app, no icons/stars/Quick actions/Recent/Favorites/marquee, and
the hero subtext + reassurance lines were copied word for word. This batch rebuilds
the home page (and the site shell) to actually match, with our own implementation
and our own words.

## What the browser study found (2026-12-06 ~22:07 IST)
- Backbencher: fixed ~250px left sidebar (logo, search, Home / All tools / Favorites /
  Recent, 12 categories with counts, "0 uploads. Ever."), cool-grey background,
  tight spacing. Ours: sticky top header, centred column, warm cream background,
  big empty bands. No sidebar at all.
- Most used: theirs 16 numbered cards, 4 across, coloured icon + favourite star +
  category label each. Ours: plain list, no icons, no stars.
- Tool cards: theirs bigger, coloured icon, star, hand-written descriptions. Ours:
  small, dense, icon-less, templated generic descriptions.
- Theirs has Quick actions pills, Recent, Favorites, a scrolling tool-name marquee.
  Ours had none of those.
- Hero copy was word-for-word identical (subtext + all three reassurance lines).
  Rewritten in our own words in this batch.

## What changed
- `src/layouts/BaseLayout.astro` — sidebar shell for EVERY page (desktop): fixed
  250px left sidebar with logo, search, Home (black pill when active), All tools
  (count), Favorites (live count), Recent (live count), 13 categories with counts
  and coloured letter icons, bottom "0 uploads. Ever." + language selector +
  theme toggle. Below lg the sidebar hides and a compact top bar (logo + search +
  Theme) shows. Page background changed warm cream `#f5f1e8` → cool grey `#f4f4f2`.
  Footer restyled minimal. Inline script wires favourite stars (capture-phase,
  so the star click never navigates), paints star states + sidebar counts, and
  records every tool-page visit into Recent (localStorage, this browser only).
- `src/components/ToolCard.astro` (new) — shared card: coloured rounded-square
  icon (per-category colour + tool initial), favourite star top-right, bold title,
  2-line description, uppercase category label at the bottom.
- `src/lib/favorites.ts` (new) — getFavs / isFav / toggleFav / getRecent /
  pushRecent over localStorage keys `zeropdf-favs` / `zeropdf-recent`.
- `src/lib/catMeta.ts` — added `CATEGORY_ICON_BG` (solid per-category colours).
- `src/index.css` — marquee keyframes, `.fav-star.is-fav` amber fill, thin
  sidebar scrollbar.
- `src/pages/index.astro` — full restructure in backbencher's home order:
  hero (own words), scrolling marquee strip of tool names, "Got a file?" as a
  light section with a grey dashed drop box + 13 file-type pills, Quick actions
  (12 pills), Recent + Favorites sections (client-rendered from localStorage,
  with empty states), Most used (16 numbered ToolCards, 4 across), Browse (13
  summary cards with big serif count + icon + name), 13 category sections with
  one-line subtitles + "N tools →" links and 8 ToolCards each (2 rows × 4),
  FAQ + closing CTA kept.

## Verification (live, deployment `ee9ae1d9`, 2026-12-06 22:14–22:17 IST)
- Desktop 1920px: ALL 10 sections PASS, seen and scrolled through.
- Star interaction PASS both ways: star turns amber/filled, sidebar Favorites
  0 → 1, tool appears in Favorites; un-star returns to empty state.
- Production domain `zeropdfs.pages.dev` shows the identical new page.
- Tool page `/merge-pdf/` loads with the same sidebar, drop area, Run button
  (correctly disabled until files added); visiting it set Recent count to 1.
- **Phone width (~390px) NOT VERIFIED.** Both cloud browsers have a fixed
  1920×1000 viewport and cannot resize (zoom, edge drag, DevTools all blocked);
  a headless-Chromium screenshot from the VM also failed (VM egress proxy
  refuses its tunnel). The mobile top bar, single-column stacking and overflow
  at 390px need a real phone check — user-side, still open.

## Still NOT DONE
- Phone-width check of the new home + tool pages (user-side).
- Per-tool UI comparison against backbencher's pages (the 6 named: pdf-organizer,
  photo-editor, image-resize, grayscale-image, color-tools, audio-trimmer) and
  the utils repo — the shared shell is done, the page-by-page comparison is not.
- Hand-written tool descriptions (cards still show the templated ones).
