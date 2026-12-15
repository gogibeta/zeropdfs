# Batch 165 — utils.sbs pack part 15: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 25 min (last beat 2026-12-15 15:09 IST,
batch 164), checked 15:32 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 15.

Dedupe by function against our 1244 tools: no tool generates fake test
addresses, companies, emails or phone numbers (random-name only draws a
name; username-generator makes handles). shorten-content cuts text
down — expand-text is the opposite direction. emoji-picker only
searches/copies single emoji and remove-emojis strips them; neither
adds emoji to text. Six genuinely missing tools in
`src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device,
generators seeded so a set can be re-checked, every value clearly
fictional (reserved example domains, 555 / 07700 900 phone ranges):

- **fake-address-generator** — fictional street addresses, India / US /
  UK styles, seeded.
- **fake-company-generator** — fictional company names by industry
  (tech / food / retail / finance), seeded, no repeats in a set.
- **fake-email-generator** — fake emails on reserved example.com/.org/
  .net or test.local domains only, four name styles, seeded.
- **fake-phone-generator** — fictional numbers in the official test
  ranges (+91 55555, US 555-01xx, UK 07700 900xxx), seeded.
- **expand-text** — contractions and abbreviations expanded to full
  forms (can't → cannot, e.g. → for example), mode selectable.
- **emoji-adder** — a fitting emoji at the end of each sentence,
  keyword-matched first, style sets for plain sentences.

1250 tools total.

## Proof
- Build exit 0 (2713 pages, sitemap 1396), harden exit 0, bare-name 0
  for every new identifier (FakeAddressTool165 / FakeCompanyTool165 /
  FakeEmailTool165 / FakePhoneTool165 / ExpandTextTool165 /
  EmojiAdderTool165 / fakeAddresses165 / fakeCompanies165 /
  fakeEmails165 / fakePhones165 / expandText165 / addEmoji165 /
  rng165 / pick165 / count165 / emojiFor165 and the EX165/bank
  constants) in the built chunks. All 6 pages in dist and sitemap.
- Deployed production 2db2229c; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Fake addresses ready — 5
  addresses generated, first in Indore"; "Fake companies ready — 6
  names generated, first is Data Grid Technologies"; "Fake emails
  ready — 6 addresses generated, first is divya.gupta@example.com";
  "Fake phone numbers ready — 6 numbers generated, first is +91 55555
  01604"; "Expand text ready — 9 forms expanded, 32 words became 41";
  "Emoji adder ready — 3 emoji added to 3 sentences".
- Next: utils.sbs part 16 / devykit / oddsockit dedupe-build.
  pii-redactor PARTIAL gap remains open.
