# 39th changes — Custom AI provider in Settings (batch 39)

Ordered 2026-12-09 ~11:47 IST. Settings → AI now lets the user add their own AI provider instead of only Google Gemini.

## What was built

**Settings → AI → Custom providers** (`src/pages/settings.astro`, `src/lib/settings.ts`):

- Provider row is now **Google Gemini / Custom provider** only. The disabled
  "OpenAI — soon" and "Anthropic — soon" buttons are removed.
- **Add a custom provider** card: provider name, base URL, API key, and a
  **reply-format selector — "OpenAI chat" (`/chat/completions`) vs "Anthropic
  messages" (`/messages`)**. Multiple providers can be added; each card has
  Save, Remove, and "Use this provider" (the active one shows disabled
  "In use").
- **Load models**: fetches `{baseUrl}/models` (Bearer key for OpenAI format;
  `x-api-key` + `anthropic-version: 2023-06-01` for Anthropic format) and
  lists the models as radios. The parser accepts OpenAI `{data:[{id}]}`,
  Anthropic `{data:[{id}]}`, Ollama `{models:[{name}]}`, and plain arrays.
  The picked model is saved per provider.
- **On load failure the error is shown AND a manual model field appears**
  ("Model name — type it manually" + "Use this model"), so a provider whose
  `/models` endpoint is unreachable can still be used with a typed model name.
- Base URL is normalised (trailing slashes and a trailing
  `/chat/completions` or `/messages` are stripped) so a pasted endpoint URL
  still works.

**AI tools use the active provider** (`src/tools/AiSmartTools.tsx`):

- `callAi()` branches: Gemini path as before, or `callCustomChat()` for the
  active custom provider (OpenAI: `POST {base}/chat/completions` with
  `{model, messages}`, `choices[0].message.content`; Anthropic:
  `POST {base}/messages` with `{model, max_tokens: 4096, messages}`,
  `content[0].text`). The tool's own key field, when filled, overrides the
  saved provider key. Keyless providers work (no key required).
- The AI-vs-local gate now counts a custom provider with a saved model as
  available (previously only a filled key field counted, so a custom provider
  would never have been reached). Status lines name the provider
  ("Answered with Pollinations (your API key).").

**Everything is local.** New keys `zeropdf-ai-provider`,
`zeropdf-custom-providers`, `zeropdf-custom-active` in `SETTINGS_KEYS`
(clear-all covers them). Providers, keys and models live only in this
browser's localStorage; a key goes only to that provider's own base URL,
when an AI tool runs. The site has no server.

## Live verification (deployment `8a0ac2e5`, 2026-12-09 12:03–12:06 IST, 6/6 PASS)

1. Provider row shows exactly Gemini + Custom provider; a page-wide search
   for "soon" returns nothing. Custom becomes active on click.
2. Pollinations added (name "Pollinations", base
   `https://text.pollinations.ai/openai`, no key, OpenAI chat): Load models
   returns "1 model(s) loaded — using openai-fast." — exactly one model,
   `openai-fast`, radio checked.
3. Bad provider (`https://invalid.example.invalid/v1`, key `sk-fake`):
   Load models fails with "Could not reach https://invalid.example.invalid/v1
   — check the base URL and your connection." Manual model field appears;
   typing `my-model-123` + "Use this model" saves it (radio checked).
4. Same card switched to "Anthropic messages": Load models fails with the
   same clear error; manual field still offered, `my-model-123` retained.
5. Reload `/settings/`: both providers persist with saved values, key shown
   masked, Custom still active.
6. Real AI call — chat-with-pdf on `test.pdf` (3 pages), question "What is
   this document about?", Gemini key blank: **succeeded via Pollinations /
   openai-fast** (the free-limit 402 seen from the VM's curl earlier did not
   apply to the cloud browser's IP). Status: "Answered with Pollinations
   (your API key)." Answer correctly describes the test document (three-page
   audit test doc, invoice amount, redaction string, email, table, page
   footers). The Anthropic call shape itself is code-verified (same fetch
   pattern as the verified OpenAI path) — no Anthropic endpoint was available
   to test against without a key.

## Files changed

- `src/lib/settings.ts` — `CustomProvider` type, new keys, `readCustomProviders`
  / `writeCustomProviders` / `getActiveCustomProvider` / `normalizeBaseUrl` /
  `parseModelList` / `fetchCustomModels` / `callCustomChat`.
- `src/pages/settings.astro` — provider row, custom-provider cards, model
  load / manual model / use-this-provider logic, "What's stored" entry.
- `src/tools/AiSmartTools.tsx` — `callAi()` branch, `aiAvailable()` gate,
  provider-named status lines.
- `muse changes/todo.md` — new item added NOT DONE, checked off here.
- `README.md`, `muse changes/your-audit.md` — batch 39 noted.

Deployment: `8a0ac2e5` (production, via `zeropdf.cv` + `zeropdfs.pages.dev` 301).
