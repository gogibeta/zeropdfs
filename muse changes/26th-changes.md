# 26th changes — Discord Timestamp Generator rebuilt

Research: `~/workspace/research_notes/gta-discord-20261206/discord-timestamp.md`.

## What was wrong

The old tool (`ViralTrendsTools.tsx` ~line 117) had 7 formats (R first,
non-standard order), local timezone only, no timezone selector, and the
R preview was a hardcoded example ("in 1 hour / 5 minutes ago") — not
computed. No preview, composer, reverse decode, presets, share link,
history, Unix input, 12h/24h toggle, natural language, or FAQ.

## The rebuild (`src/tools/DiscordTimestamp.tsx`, new file)

- **All 9 formats in Discord doc order** (t, T, d, D, f, F, s, S, R),
  each with a live preview + per-format Copy. R is computed from now
  and ticks every second.
- **Timezone**: named IANA select (default browser local), DST-safe via
  Intl; changing the zone **preserves the instant** — the wall clock
  shifts. DST gap-hour warning when a wall time doesn't exist in the
  zone. Share links use `?t=UNIX&tz=IANA`; deprecated aliases
  (Asia/Calcutta → Asia/Kolkata, US/Eastern, …) normalise on load.
- **Inputs**: date+time + a seconds field (0–59 — the old input
  truncated to the minute); direct Unix input (10-digit seconds /
  13-digit ms auto-detect); natural-language parser ("tomorrow 8pm",
  "in 3 hours", "next fri 19:00", "25/11 20:00", "dec 25 6pm").
- **Combo copy** `<t:F> (<t:R>)` + Copy all 9 + Copy share link.
- **Discord preview**: dark chat-bubble mock with the composed message
  rendered, "Viewing from" zone switcher + 6-city strip (click a city
  to see the reader's clock).
- **Message composer**: editable text with `{F}`, `{R}`, `{t}`…
  placeholders, live rendered preview, 4 templates (Event, Deadline,
  Raid, Giveaway), "Copy message with codes".
- **Reverse decode**: Unix / `<t:…>` / 18–19-digit Snowflake ID →
  local, UTC, relative; loads the decoded instant back into the
  generator. Snowflake decode = Discord epoch + ID >> 22.
- **Presets**: Now, +15m, +1h, +3h, Tonight 8pm, Tomorrow 9am,
  Next Friday 7pm. **History**: last 5 epochs in localStorage,
  one-tap restore. **Toggles**: 12h/24h, MM/DD vs DD/MM.
- **Tabs**: Bulk generator (up to 500 lines, `Label — tomorrow 8pm`,
  per-line parse status, Copy all / Download .txt), Event schedule
  builder (up to 10 events in one message, rendered preview + code
  version), Webhook embed JSON builder (title/description/colour/URL,
  timestamp from the generator, dark embed preview, Copy embed JSON;
  notes that &lt;t:…&gt; doesn't render in embed titles/field names).
- **FAQ**: why a friend sees a different time, 13-digit ms showing
  year 58970, where codes don't render, pre-1970 dates, lowercase :r.
- `ViralTrendsTools.tsx` now just delegates; the old 7-format branch
  and `dtLocal` state are gone. tools.ts description updated 7 → 9.

## Live verification (deployment `80bfcb8b`, 2026-12-06 20:08–20:10 IST)

7 of 8 PASS. **Timezone FAILED**: changing the zone re-interpreted
the wall clock in the new zone (Unix jumped +10.5h) — the design stored
a wall-clock string + a zone separately, so the instant moved. Also
noted: seconds truncated to the minute (no seconds field), the
`?tz=Asia/Calcutta` share link left the selector blank (alias not in
the list), and the page subtitle still said "all 7".

## Fix + re-verification (deployment `1d546a36`, 20:13–20:14 IST)

- Timezone change now re-renders the **same epoch** in the new zone's
  wall clock (`changeTz`), so the Unix never moves.
- Seconds input added next to the date/time field; `setFromMs` sets it
  from the epoch (share-link seconds survive the round-trip).
- Alias normalisation on load (`normTz`); tools.ts subtitle 7 → 9.
- **Re-verification: all three steps PASS** — Unix 1796571780 unchanged
  through Local → New York (10:43 AM) → London (3:43 PM) → Local
  (9:13 PM); seconds 20 → Unix …800 exactly; `?t=1790000000&tz=
  Asia/Calcutta` loads with the selector showing Asia/Kolkata.

## Still pending (unchanged — next in line)

- IMG batch (engine part 2 + component wiring), PDF/MISC, final sweep
  — all in todo.md.
