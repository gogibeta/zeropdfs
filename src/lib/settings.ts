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
