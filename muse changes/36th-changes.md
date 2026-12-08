# 36th changes — Settings page (like Toffeekit settings) + batch-33 audio fixes

**Date:** 2026-12-09 04:22–05:04 IST · **Deployments:** `022f3ff1` (settings + first audio fixes) → `ca623e44` (mic/webcam root-cause fix) → `fb061208` (settings count IDs fix) → `d6994bbd` (recents denylist) → **`8bd14bda` (final, production)** · **Result:** Settings page live-verified; batch-33 audio/voice tools all live-verified (see `33rd-changes.md` for the batch-33 detail).

## 1. Settings page — what was built

User order 2026-12-09 04:22 IST: a Settings page like `https://toffeekit.com/settings`. New route `/settings/` (`src/pages/settings.astro`), in Toffeekit's section order, with original ZeroPDF wording:

- **Appearance** — Theme Light/Dark/System; Accent Blue/Green/Violet/Orange; Font Poppins/Inter/System; Corners Rounded/Sharp/Extra round; custom ring cursor toggle; interface sounds toggle.
- **AI** — Google Gemini selected (OpenAI/Anthropic disabled as "soon"); API key password input + Save + Remove + masked saved state; "Get a free key" link to AI Studio; "Check which models this key can use" (fetches the models list with the key, renders a radio list for the preferred model, stores the tested list + preferred model); Usage today count.
- **Offline and app** — Install ZeroPDF button (uses the captured `beforeinstallprompt` event, else browser-menu instructions); service-worker status; Clear offline copies (deletes caches).
- **Your data** — Favorites count + Clear favorites; Recent tools count + Clear recent; Clear everything (settings keys, Gemini key/model/models, usage counters, caches, then reload); "What's stored" details list.

Supporting work:

- `src/lib/settings.ts` (new) — keys, defaults (theme dark, accent blue, font poppins, radius rounded, cursor system, sounds off), `applySettings()` (dark class + `data-accent`/`data-font`/`data-radius`/`data-cursor` on `<html>`), `playBlip()` (WebAudio, only when sounds on), `bumpAiUsage()`/`getAiUsageToday()` (per-day key), `readList()`.
- `src/index.css` — `--accent`/`--accent-hover`/`--accent-soft`/`--card-radius` vars; accent choices with light/dark values; font + radius choices; `::selection` uses the accent; `.tool-card`, `.ad-slot`, `.btn-primary`, `.btn-secondary`, `.input-field` use `var(--card-radius)`; buttons/inputs focus uses the accent; `.accent-text`/`.accent-bg`/`.accent-hover`/`.accent-badge` helpers; custom-cursor CSS.
- Hardcoded `#3a95f5` removed site-wide (36 occurrences) — BaseLayout, ToolCard, index, [slug], category, tools, 404 — replaced with the accent var. The JellykitImageStudio default profile-ring colour was left alone (a user-chosen ring colour, not the site accent).
- `src/layouts/BaseLayout.astro` — head inline script applies theme (incl. `system`), accent, font, radius and cursor pre-paint; sidebar bottom gains a Settings link (gear icon) above "0 uploads. Ever."; captures `beforeinstallprompt` into `window.__zpBip`; custom-cursor DOM/JS (accent ring follows the mouse, enlarges over clickables, shrinks on mousedown; fine pointers only). Top-bar theme toggle still flips dark/light and stores an explicit choice.
- `src/tools/AiSmartTools.tsx` — API key now reads localStorage `zeropdf-gemini-key` first (sessionStorage fallback); `callGemini` uses the preferred model from `zeropdf-gemini-model` (default `gemini-2.0-flash`); successful calls increment usage via `bumpAiUsage()`.
- `src/lib/sanitize.ts` — `announceDownload` plays the confirmation blip when sounds are on.
- `public/manifest.json` — name "ZeroPDF — 875+ Local Browser PDF & Utility Tools"; background/theme colour `#1b1b1e`.

## 2. Live verification

**Deployment `022f3ff1`, 2026-12-09 04:32–04:43 IST: 5/8 PASS** (3 fails were the audio tools, covered in `33rd-changes.md`).
- Settings structure PASS — all four sections render; sidebar Settings link present on home and tool pages.
- Theme PASS — Light turns the page white, Dark returns it to dark.
- Accent PASS — Green turns logo tile, buttons and highlights green; Blue restores blue.
- AI key PASS — fake key `AIzaFakeTestKey123`: Save shows masked state "Key saved (AIza…y123). It stays in this browser only."; model check shows the honest red error "API key not valid. Please pass a valid API key."; Remove restores "No key saved." The fake key was removed; nothing stayed saved in that browser profile.
- Your data PASS — Favorites 0, Recent tools 0, all three clear buttons present.

**Recent-count bug (found in that run, fixed across three deploys):**
1. After visiting four tools the sidebar showed "Recent 4" but Settings showed "Recent tools 0". Cause: the settings page's count spans shared IDs with the sidebar (`fav-count`/`recent-count`) — `getElementById` returns the first match (the sidebar's), so the page's own spans stayed 0 forever. Fix: unique IDs `fav-count-settings`/`recent-count-settings` + refresh on `pageshow`/`focus` (deployment `fb061208`).
2. Re-check on `fb061208` showed 3 instead of 2 — the recents list recorded `/settings/` itself as a "tool". Cause: BaseLayout recorded every single-segment path. Fix: a non-tool denylist (settings/tools/about/alternatives + any path containing `/`) in BaseLayout (deployment `d6994bbd`).
3. Re-check on `d6994bbd` PASS — after visiting Merge PDF + Compress PDF, Settings shows "Recent tools 2" and the sidebar shows "Recent 2". The settings page no longer counts itself.
4. Cosmetic follow-up from that run: after clicking "Clear recent" the sidebar number did not refresh until the next navigation (the settings script cleared storage but nothing told the sidebar to repaint). Fix: BaseLayout now listens for `zeropdf:favs-changed` / `zeropdf:lists-changed` and repaints; the settings clear handlers dispatch them (deployment `8bd14bda`). Re-check on `8bd14bda` PASS — sidebar "Recent" drops 1 → 0 instantly on the same page.

## 3. Files changed

`src/lib/settings.ts` (new), `src/pages/settings.astro` (new), `src/index.css`, `src/layouts/BaseLayout.astro`, `src/components/ToolCard.astro`, `src/pages/index.astro`, `src/pages/[slug].astro`, `src/pages/category/[cat].astro`, `src/pages/tools.astro`, `src/pages/404.astro`, `src/tools/AiSmartTools.tsx`, `src/lib/sanitize.ts`, `public/manifest.json`, plus the batch-33 audio fixes (`src/lib/convertEngine.ts`, `src/tools/ConvertToPdfTools.tsx`, `src/tools/HandoffCalcDeviceTools.tsx` — see `33rd-changes.md`).

No Toffeekit code, CSS, JS, logos or copy was used. The page follows Toffeekit's section order; all wording and implementation are ZeroPDF's own.
