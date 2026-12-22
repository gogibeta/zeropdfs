/**
 * ZeroPDF settings — everything lives in this browser only (localStorage).
 * Nothing is ever sent to a server: the site has no backend at all.
 *
 * Keys (all localStorage unless noted):
 * - zeropdf-theme: 'dark' | 'light' | 'system' (dark is the default)
 * - zeropdf-accent: 'blue' | 'green' | 'violet' | 'orange'
 * - zeropdf-font: 'poppins' | 'inter' | 'system'
 * - zeropdf-radius: 'rounded' | 'sharp' | 'round'
 * - zeropdf-cursor: 'system' | 'custom'
 * - zeropdf-sounds: 'off' | 'on'
 * - zeropdf-gemini-key: the user's Google Gemini API key (persistent;
 *   AiSmartTools reads this first, then the per-session key)
 * - zeropdf-gemini-model: preferred Gemini model for AI tools
 * - zeropdf-gemini-models: JSON list of models tested OK with the key
 * - zeropdf-ai-provider: 'gemini' | 'custom' — which provider AI tools use
 * - zeropdf-custom-providers: JSON list of user-added OpenAI-compatible /
 *   Anthropic-compatible providers {id, name, baseUrl, apiKey, apiType,
 *   model, models[]}. A key here goes ONLY to that provider's own base URL,
 *   when an AI tool runs — never to ZeroPDF (there is no server).
 * - zeropdf-custom-active: id of the custom provider AI tools should use
 * - zeropdf-ai-usage-YYYY-MM-DD: AI calls made that day (this browser)
 */

export type ThemeChoice = 'dark' | 'light' | 'system';
export type AccentChoice = 'blue' | 'green' | 'violet' | 'orange';
export type FontChoice = 'poppins' | 'inter' | 'system';
export type RadiusChoice = 'rounded' | 'sharp' | 'round';
export type CursorChoice = 'system' | 'custom';

export const SETTINGS_KEYS = {
  theme: 'zeropdf-theme',
  accent: 'zeropdf-accent',
  font: 'zeropdf-font',
  radius: 'zeropdf-radius',
  cursor: 'zeropdf-cursor',
  sounds: 'zeropdf-sounds',
  geminiKey: 'zeropdf-gemini-key',
  geminiModel: 'zeropdf-gemini-model',
  geminiModels: 'zeropdf-gemini-models',
  aiProvider: 'zeropdf-ai-provider',
  customProviders: 'zeropdf-custom-providers',
  customActive: 'zeropdf-custom-active',
  favs: 'zeropdf-favs',
  recent: 'zeropdf-recent',
  sidebar: 'zeropdf-sidebar',
} as const;

export const DEFAULTS = {
  theme: 'dark' as ThemeChoice,
  accent: 'blue' as AccentChoice,
  font: 'poppins' as FontChoice,
  radius: 'rounded' as RadiusChoice,
  cursor: 'system' as CursorChoice,
  sounds: 'off' as const,
};

export function readSetting(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export function writeSetting(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode — settings just don't persist */
  }
}

export function clearSetting(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Apply every saved setting to <html>: theme class, accent/font/radius/cursor datasets. */
export function applySettings(): void {
  const root = document.documentElement;
  const theme = readSetting(SETTINGS_KEYS.theme, DEFAULTS.theme) as ThemeChoice;
  const dark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', dark);
  root.dataset.accent = readSetting(SETTINGS_KEYS.accent, DEFAULTS.accent);
  root.dataset.font = readSetting(SETTINGS_KEYS.font, DEFAULTS.font);
  root.dataset.radius = readSetting(SETTINGS_KEYS.radius, DEFAULTS.radius);
  root.dataset.cursor = readSetting(SETTINGS_KEYS.cursor, DEFAULTS.cursor);
}

/** Soft confirmation blip (WebAudio, no files). Only plays when sounds are on. */
let audioCtx: AudioContext | null = null;
export function playBlip(): void {
  if (readSetting(SETTINGS_KEYS.sounds, DEFAULTS.sounds) !== 'on') return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  } catch {
    /* no audio — silent */
  }
}

function todayKey(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `zeropdf-ai-usage-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function bumpAiUsage(): void {
  try {
    const k = todayKey();
    const n = parseInt(localStorage.getItem(k) || '0', 10) || 0;
    localStorage.setItem(k, String(n + 1));
  } catch {
    /* ignore */
  }
}

export function getAiUsageToday(): number {
  try {
    return parseInt(localStorage.getItem(todayKey()) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

/** Read a JSON array from localStorage (favorites, recents, tested models). */
export function readList(key: string): string[] {
  try {
    const a = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}

// ---------- Custom AI providers (user order 2026-12-09) ----------
// A custom provider is any OpenAI-compatible (chat completions) or
// Anthropic-compatible (messages) API: the user types a name, a base URL
// and an API key, loads the model list from the provider, picks a model —
// and if the load fails they get the error plus a manual model field.
// Everything is stored only in this browser's localStorage, exactly like
// the Gemini key. Nothing is ever sent to ZeroPDF (no server exists); the
// key goes only to the provider's own base URL, when an AI tool runs.

export type CustomApiType = 'openai' | 'anthropic';

export interface CustomProvider {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  apiType: CustomApiType;
  model: string;
  models: string[];
}

export function readCustomProviders(): CustomProvider[] {
  try {
    const a = JSON.parse(localStorage.getItem(SETTINGS_KEYS.customProviders) || '[]');
    if (!Array.isArray(a)) return [];
    return a
      .filter((p) => p && typeof p === 'object')
      .map((p) => ({
        id: String(p.id || ''),
        name: String(p.name || 'Custom provider'),
        baseUrl: String(p.baseUrl || ''),
        apiKey: String(p.apiKey || ''),
        apiType: p.apiType === 'anthropic' ? ('anthropic' as const) : ('openai' as const),
        model: String(p.model || ''),
        models: Array.isArray(p.models) ? p.models.map(String).filter(Boolean) : [],
      }))
      .filter((p) => p.id);
  } catch {
    return [];
  }
}

export function writeCustomProviders(list: CustomProvider[]): void {
  writeSetting(SETTINGS_KEYS.customProviders, JSON.stringify(list));
}

export function getActiveCustomProvider(): CustomProvider | null {
  const list = readCustomProviders();
  if (!list.length) return null;
  const activeId = readSetting(SETTINGS_KEYS.customActive, '');
  return list.find((p) => p.id === activeId) || list[0];
}

/** Strip trailing slashes and a trailing /chat/completions or /messages path — the user may paste either. */
export function normalizeBaseUrl(raw: string): string {
  let u = (raw || '').trim().replace(/\/+$/, '');
  u = u.replace(/\/(chat\/completions|messages)$/, '');
  return u;
}

/**
 * Admission for the explicit reviewed PDF AI send only. Existing provider
 * storage and model discovery are not changed. Do not echo the supplied URL
 * on failure (user information or a query may contain credentials).
 */
export function reviewedCustomEndpoint(raw: string, apiType: CustomProvider['apiType']): { endpoint: string; localHttpWarning: boolean } {
  const invalid = () => new Error('Use an absolute HTTPS provider URL without embedded credentials, query or fragment. HTTP is supported only for explicit loopback hosts.');
  const value = (raw || '').trim();
  const authority = /^https?:\/\/([^/?#]+)/i.exec(value)?.[1];
  if (!authority || authority.includes('@') || /[?#\\\s]/.test(value)) throw invalid();
  const explicitLoopback = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]+)?$/i.test(authority);
  const base = normalizeBaseUrl(value);
  const operation = apiType === 'anthropic' ? '/messages' : '/chat/completions';
  let target: URL;
  try { target = new URL(base + operation); } catch { throw invalid(); }
  if (target.username || target.password || target.search || target.hash ||
      (target.protocol !== 'https:' && !(target.protocol === 'http:' && explicitLoopback))) throw invalid();
  return { endpoint: target.href, localHttpWarning: target.protocol === 'http:' };
}

function modelsUrl(p: CustomProvider): string {
  return `${normalizeBaseUrl(p.baseUrl)}/models`;
}

function authHeaders(p: CustomProvider): Record<string, string> {
  if (p.apiType === 'anthropic') {
    return {
      'x-api-key': p.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    };
  }
  return p.apiKey ? { Authorization: `Bearer ${p.apiKey}` } : {};
}

/** Parse a model list from any common shape: OpenAI {data:[{id}]},
 * Anthropic {data:[{id}]}, Ollama {models:[{name}]}, or a plain array. */
export function parseModelList(data: unknown): string[] {
  const out: string[] = [];
  const push = (v: unknown) => {
    if (typeof v === 'string' && v) out.push(v);
    else if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      const id = o.id || o.name;
      if (typeof id === 'string' && id) out.push(id);
    }
  };
  if (Array.isArray(data)) data.forEach(push);
  else if (data && typeof data === 'object') {
    const o = data as Record<string, unknown>;
    if (Array.isArray(o.data)) o.data.forEach(push);
    else if (Array.isArray(o.models)) o.models.forEach(push);
  }
  return [...new Set(out)];
}

/** Load the model list from the provider. Throws a readable Error on any
 * failure — the Settings page shows it and offers the manual model field. */
export async function fetchCustomModels(p: CustomProvider): Promise<string[]> {
  const base = normalizeBaseUrl(p.baseUrl);
  if (!base || !/^https?:\/\//i.test(base)) throw new Error('Enter a base URL starting with https:// — e.g. https://api.example.com/v1');
  let res: Response;
  try {
    res = await fetch(modelsUrl(p), { headers: { ...authHeaders(p), 'Content-Type': 'application/json' } });
  } catch {
    throw new Error(`Could not reach ${base} — check the base URL and your connection.`);
  }
  let data: unknown = null;
  try { data = await res.json(); } catch { /* non-JSON body */ }
  if (!res.ok) {
    const msg = (data as { error?: { message?: string } } | null)?.error?.message
      || (data as { message?: string } | null)?.message
      || `The provider answered ${res.status} — check the API key and base URL.`;
    throw new Error(msg);
  }
  const models = parseModelList(data);
  if (!models.length) throw new Error('The provider answered, but returned no models. Type the model name manually below.');
  return models;
}

/** One chat call through a custom provider. `keyOverride` lets an AI tool's
 * own key field win over the saved provider key when the user typed one. */
export async function callCustomChat(p: CustomProvider, prompt: string, keyOverride?: string, redirect?: RequestRedirect, reviewedEndpoint?: string): Promise<string> {
  const reviewed = reviewedEndpoint !== undefined;
  const target = reviewed ? reviewedCustomEndpoint(p.baseUrl, p.apiType) : null;
  if (target && target.endpoint !== reviewedEndpoint) throw new Error('Provider destination changed. Review the request again before sending.');
  const base = normalizeBaseUrl(p.baseUrl);
  const key = (keyOverride || '').trim() || p.apiKey;
  const model = p.model.trim();
  if (!model) throw new Error(`Pick a model for ${p.name} in Settings first.`);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  let url: string;
  let body: unknown;
  if (p.apiType === 'anthropic') {
    if (!key) throw new Error(`Save an API key for ${p.name} in Settings first.`);
    url = `${base}/messages`;
    headers['x-api-key'] = key;
    headers['anthropic-version'] = '2023-06-01';
    headers['anthropic-dangerous-direct-browser-access'] = 'true';
    body = { model, max_tokens: 4096, messages: [{ role: 'user', content: prompt }] };
  } else {
    url = `${base}/chat/completions`;
    if (key) headers.Authorization = `Bearer ${key}`;
    body = { model, messages: [{ role: 'user', content: prompt }] };
  }
  let res: Response;
  try {
    // The reviewed endpoint must be the actual fetch target, not merely a
    // display string. Refuse redirects for this single-send consent.
    res = await fetch(target?.endpoint || url, { method: 'POST', headers, body: JSON.stringify(body), ...(reviewed ? { redirect: 'error' as const } : redirect ? { redirect } : {}) });
  } catch {
    if (reviewed) throw new Error('Could not reach the reviewed provider. Check the endpoint and connection.');
    throw new Error(`Could not reach ${base} — check the base URL and your connection.`);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (reviewed) throw new Error(`Reviewed AI request failed (HTTP ${res.status}).`);
    const msg = (data as { error?: { message?: string } } | null)?.error?.message
      || (data as { error?: { type?: string } } | null)?.error?.type
      || (data as { message?: string } | null)?.message
      || `AI request failed (${res.status}).`;
    throw new Error(msg);
  }
  if (p.apiType === 'anthropic') {
    const blocks = (data as { content?: Array<{ type?: string; text?: string }> } | null)?.content || [];
    const text = blocks.filter((b) => b.type === 'text').map((b) => b.text || '').join('');
    if (text) return text;
  } else {
    const text = (data as { choices?: Array<{ message?: { content?: string } }> } | null)?.choices?.[0]?.message?.content;
    if (text) return text;
  }
  return 'No response returned.';
}
