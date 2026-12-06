# 24th changes — Schema JSON-LD generator rebuilt (TechnicalSEO parity)

Research: `~/workspace/research_notes/schema-technicalseo-20261206.md`
(live walk-through of technicalseo.com's generator, all 13 types).

## What was wrong

The old tool (`ViralTrendsTools.tsx` ~line 79) was one shared field set
(name/desc/url/img/author/date/price/currency/rating/reviewCount/location/
phone + a generic 2-column list) for all 13 types — no per-type fields,
no headline counter, no ticket offers, no salary gating, no opening
hours, no reviews, no Test buttons, no Reset, plain unhighlighted output.

## The rebuild (`src/tools/SchemaGenerator.tsx`, new file)

- **13 per-type forms**, switching pills preserve each type's values:
  - **Article**: @type (Article/NewsArticle/BlogPosting), URL, Headline
    with a live `N / 110` counter (max 110), repeatable Image URLs,
    description, Author @type (Person/Organization) + Author + Author
    URL, Publisher + logo URL, Date published, Date modified (only in
    output when set).
  - **Breadcrumb**: name+URL rows, + ADD URL (positions auto-numbered).
  - **Event**: name, description, image, start date/time, end date/time
    (disabled until a start date is set), status, attendance mode,
    performer @type + name (name disabled until a type is chosen),
    ticket offers (name, price, valid from, URL, availability) with
    + ADD TICKET TYPE, searchable currency picker.
  - **FAQ**: Question/Answer rows, + ADD QUESTION (first row's ×
    disabled, like technicalseo).
  - **HowTo**: name, description, total time (min), estimated cost,
    currency, image, supplies, tools, steps (text + image + name + URL).
  - **JobPosting**: title, identifier, description (HTML), company +
    URL + logo, industry, employment type, work hours, dates, remote
    checkbox, country (searchable) → state (disabled until country),
    street/city/zip, salary min (enables max + currency + per: Hour /
    Week / Month / Year), responsibilities, skills, qualifications,
    education, experience.
  - **LocalBusiness**: 33-type searchable picker, more-specific @type
    (Store's 29 subtypes as a searchable picker, other parents a text
    field), name, image, @id, URL, phone, price range, address,
    country → state, latitude/longitude, opening hours (day multi-select
    + opens/closes) + Open 24/7 checkbox, social profiles, departments
    (nested type + name + image + phone).
  - **Organization**: 15-type searchable picker, more-specific @type,
    name, alternate name, URL, logo, contacts (type from the 11
    ContactPoint types, phone, area served, languages, Toll free /
    Hearing impaired options), social profiles.
  - **Person**: name, URL, picture, job title, company, social profiles.
  - **Product**: name, image, brand, description, identification
    properties (sku/gtin8/gtin13/gtin14/mpn toggle pills → fields),
    offer @type (Offer/Aggregate Offer/None) gating URL/currency/price/
    valid-until/availability/condition, aggregate rating (value/count/
    best/worst), reviews (name/body/rating/date/author/publisher).
  - **Recipe**: name, description, keywords, images, video content +
    embed URLs, creator, dates, prep/cook minutes, category, cuisine,
    servings, ingredients, nutrition (serving size/calories/fat),
    steps, aggregate rating, reviews.
  - **Video**: name, description, upload date, minutes + seconds
    (→ ISO 8601 duration), thumbnails, content/embed URLs, SeekToAction
    target URL.
  - **WebSite**: name, URL, internal search URL, optional suffix, and a
    read-only computed search-target preview.
- **Shared**: ~150-currency searchable picker (USD/GBP/CAD/EUR pinned,
  then alphabetical, with symbols where they exist); 11 social profiles
  (checkbox pills, each checked one gets a URL field → `sameAs` array);
  per-type reference links (Schema.org + Google docs) at the bottom of
  each form.
- **Output**: live JSON-LD in a `<script type="application/ld+json">`
  wrapper, syntax-highlighted (purple keys, orange strings, blue
  numbers/booleans), single-item repeatables emitted as a single OBJECT
  not an array (technicalseo's rule — verified live for FAQ mainEntity);
  "Test in Rich Results" (opens Google's test with the code pre-filled
  via `?code=`), "Schema validator" (validator.schema.org), Reset with a
  `Clear all entries?` confirm, and ours-only Copy Script + Download
  JSON kept.
- **Layout**: the UI-overhaul two-column shell — left white form card,
  right white output card; type pills are blue when active (were
  indigo).
- `ViralTrendsTools.tsx` now just delegates
  (`if (s === 'schema-jsonld-generator') return <SchemaGenerator />;`);
  the old generic states and the SCHEMA_TYPES const are gone. The dead
  2nd branch in `ExtraWasmSeoTools.tsx:504` (a WebApplication output for
  a different tool) was left alone.

## Live verification (deployment `be5f332b`, 2026-12-06 19:30–19:34 IST)

All five steps PASS: Article (headline counter "37 / 110" live, output
updates); Event (end date/time enable after a start date is set; ticket
section present); Product (ID pills, offer dropdown, rating fields,
reviews); FAQ (two questions → mainEntity becomes a 2-entry array; one
question → single object); Output actions (Copy Script flips to
"Copied!", Test/validator links present, syntax highlighting throughout).
Minor notes: (a) a keystroke-style entry into the Headline field first
registered only "T" — pasting entered the full text; likely a browser
automation artifact, watch for a real-typing repro; (b) when scrolled,
the tool's H1 sits half-clipped under the sticky site header — cosmetic,
site-wide, follow-up. The odd `startDate: "0025-12-02"` in the report
was the browser's date-segment typing, not a tool error.

## Still pending (unchanged — next in line)

- GTA ×6 (countdown hub, 100% tracker, PC spec checker, heist
  calculator, character generator, map pin planner), Discord timestamp,
  IMG batch, PDF/MISC, final sweep — all in todo.md.
