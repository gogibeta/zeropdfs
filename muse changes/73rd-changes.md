# Batch 73 — GTM + Clarity, speed-optimised (2026-12-12, user order 23:48 IST)

- GTM-5T6FFDBD + Clarity zs160b2592 added site-wide in BaseLayout.
- Speed optimisation: only preconnect hints in head; dataLayer/gtag
  stub inline (tiny); both tag scripts load on first interaction
  (pointerdown/keydown/touchstart/scroll) or requestIdleCallback
  (2.5s cap) — never block render, LCP or INP.
- CSP script-src extended: googletagmanager.com, clarity.ms, *.clarity.ms.
- Build exit 0; production a5acd434; verified live in zeropdf.cv HTML
  (GTM id + Clarity id present exactly once each).
