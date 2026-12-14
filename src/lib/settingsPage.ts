import {
  SETTINGS_KEYS as keys, DEFAULTS, readSetting, writeSetting, clearSetting, applySettings, playBlip,
  getAiUsageToday, readList, readCustomProviders, writeCustomProviders, getActiveCustomProvider,
  fetchCustomModels, normalizeBaseUrl, type CustomProvider,
} from './settings';

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const buttons = (selector: string, parent: ParentNode = document) =>
  Array.from(parent.querySelectorAll<HTMLButtonElement>(selector));

let toastTimer = 0;
function notify(message: string) {
  const toast = el('prefs-toast');
  toast.textContent = message;
  toast.setAttribute('data-shown', '');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.removeAttribute('data-shown'), 2300);
}

const dialog = el<HTMLDialogElement>('prefs-confirm');
function confirmAction(title: string, message: string, action: string): Promise<boolean> {
  if (typeof dialog.showModal !== 'function') return Promise.resolve(window.confirm(title + '\n' + message));
  el('confirm-title').textContent = title;
  el('confirm-message').textContent = message;
  el('confirm-action').textContent = action;
  // Escape must not inherit a previous confirmation.
  dialog.returnValue = 'cancel';
  return new Promise(resolve => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
    dialog.showModal();
    el('confirm-cancel').focus();
  });
}

// Keep native anchors, back navigation, and an accurate indicator while scrolling.
const nav = document.querySelector<HTMLElement>('.prefs-nav')!;
const links = Array.from(nav.querySelectorAll('a'));
const sections = links.map(link => el(link.hash.slice(1)));
let current = -1;
function trackSection() {
  const underBar = nav.getBoundingClientRect().bottom + 55;
  let next = 0;
  sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= underBar) next = i; });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    // The last sections can share a scroll position on tall screens.
    const target = links.findIndex(link => link.hash === location.hash);
    next = target >= 0 && sections[target].getBoundingClientRect().top >= underBar - 56 ? target : sections.length - 1;
  }
  if (next === current) return;
  current = next;
  links.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  nav.style.setProperty('--marker', current * 100 + '%');
}
window.addEventListener('scroll', trackSection, { passive: true });
window.addEventListener('resize', trackSection);
window.addEventListener('load', trackSection);
window.addEventListener('hashchange', trackSection);
trackSection();

function press(button: HTMLButtonElement, pressed: boolean) {
  button.dataset.active = String(pressed);
  button.setAttribute('aria-pressed', String(pressed));
  const group = button.parentElement!;
  if (pressed && group.classList.contains('prefs-segments')) {
    group.style.setProperty('--options', String(group.children.length));
    group.style.setProperty('--marker', Array.from(group.children).indexOf(button) * 100 + '%');
  }
}

function choose(key: string, value: string) {
  writeSetting(key, value);
  if (readSetting(key, '') !== value) {
    notify('Could not save. Check your browser’s storage settings.');
    return false;
  }
  applySettings();
  refreshChoices();
  document.dispatchEvent(new CustomEvent('zeropdf:settings-changed'));
  playBlip();
  notify('Saved in this browser');
  return true;
}

const choices = ['theme', 'accent', 'font', 'radius'] as const;
const toggles = [['cursor', 'custom', 'system'], ['sounds', 'on', 'off']] as const;
function refreshChoices() {
  choices.forEach(name => {
    const attr = 'data-' + name + '-choice';
    const value = readSetting(keys[name], DEFAULTS[name]);
    buttons('[' + attr + ']').forEach(button => press(button, button.getAttribute(attr) === value));
    if (name === 'accent') el('accent-name').textContent = value[0].toUpperCase() + value.slice(1);
  });
  toggles.forEach(([name, active]) => {
    const button = el(name + '-toggle');
    button.dataset.active = String(readSetting(keys[name], DEFAULTS[name]) === active);
    button.setAttribute('aria-checked', button.dataset.active);
  });
}
choices.forEach(name => {
  const attr = 'data-' + name + '-choice';
  buttons('[' + attr + ']').forEach(button => {
    button.addEventListener('click', () => choose(keys[name], button.getAttribute(attr)!));
  });
});
toggles.forEach(([name, active, inactive]) => {
  el(name + '-toggle').addEventListener('click', () =>
    choose(keys[name], readSetting(keys[name], DEFAULTS[name]) === active ? inactive : active));
});
buttons('.theme-toggle').forEach(b => b.addEventListener('click', () => queueMicrotask(refreshChoices)));
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (readSetting(keys.theme, DEFAULTS.theme) === 'system') applySettings();
});

// AI settings. Changing sections never makes a provider request.
const providers = ['gemini', 'custom'] as const;
function refreshProviderChoice() {
  const active = readSetting(keys.aiProvider, 'gemini') === 'custom' ? 'custom' : 'gemini';
  providers.forEach(name => {
    const button = el<HTMLButtonElement>('provider-' + name);
    press(button, name === active);
    button.setAttribute('aria-expanded', String(name === active));
    el(name + '-panel').hidden = name !== active;
  });
}
providers.forEach(name => el('provider-' + name).addEventListener('click', () => {
  if (choose(keys.aiProvider, name)) refreshProviderChoice();
}));

function renderModels(box: HTMLElement, name: string, models: string[], preferred: string, pick: (model: string) => void) {
  box.replaceChildren();
  models.forEach(model => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = name;
    radio.checked = model === preferred;
    radio.addEventListener('change', () => pick(model));
    label.append(radio, model);
    box.append(label);
  });
}
const geminiInput = el<HTMLInputElement>('gemini-key');
const geminiLoad = el<HTMLButtonElement>('gemini-test');
const geminiBox = el('gemini-models');
function refreshGemini() {
  const saved = !!readSetting(keys.geminiKey, '');
  el('gemini-state').textContent = saved ? 'Key saved in this browser.' : 'No key saved.';
  geminiLoad.disabled = el<HTMLButtonElement>('gemini-remove').disabled = !saved;
  const models = saved ? readList(keys.geminiModels) : [];
  const preferred = readSetting(keys.geminiModel, '');
  renderModels(geminiBox, 'gemini-model', models, preferred, m => choose(keys.geminiModel, m));
  if (!models.length) {
    geminiBox.textContent = saved ? 'Load the list from Google to choose a model.' : 'Save a key to load the model list from Google.';
  }
}
function forgetModels() {
  clearSetting(keys.geminiModel);
  clearSetting(keys.geminiModels);
}
el('gemini-save').addEventListener('click', async () => {
  const value = geminiInput.value.trim();
  if (!value) {
    el('gemini-state').textContent = 'Paste a Gemini API key first.';
    geminiInput.focus();
    return;
  }
  const previous = readSetting(keys.geminiKey, '');
  if (previous && previous !== value &&
    !await confirmAction('Replace the saved key?', 'The old key and its model list will be removed from this browser.', 'Replace key')) return;
  if (!choose(keys.geminiKey, value)) return;
  if (value !== previous) forgetModels();
  geminiInput.value = '';
  refreshGemini();
});
el('gemini-remove').addEventListener('click', async () => {
  if (!await confirmAction('Remove the Gemini key?', 'This removes the saved key and model list from this browser. It does not revoke the key at Google.', 'Remove key')) return;
  clearSetting(keys.geminiKey);
  forgetModels();
  geminiInput.value = '';
  refreshGemini();
  geminiInput.focus();
  if (!readSetting(keys.geminiKey, '')) notify('Saved key removed');
  playBlip();
});
geminiLoad.addEventListener('click', async () => {
  const key = readSetting(keys.geminiKey, '');
  if (!key) return;
  geminiLoad.disabled = true;
  geminiBox.textContent = 'Loading models from Google…';
  try {
    const result = await fetch('https://generativelanguage.googleapis.com/v1beta/models', { headers: { 'x-goog-api-key': key } });
    if (!result.ok) throw new Error();
    const data: { models?: { name?: string; supportedGenerationMethods?: string[] }[] } = await result.json();
    if (key !== readSetting(keys.geminiKey, '')) return;
    const models = (data.models || []).filter(m => m.supportedGenerationMethods?.includes('generateContent'))
      .map(m => (m.name || '').replace(/^models\//, '')).filter(Boolean);
    if (!models.length) { geminiBox.textContent = 'Google returned no compatible text models.'; return; }
    writeSetting(keys.geminiModels, JSON.stringify(models));
    if (!models.includes(readSetting(keys.geminiModel, ''))) writeSetting(keys.geminiModel, models[0]);
    refreshGemini();
    playBlip();
  } catch {
    if (key === readSetting(keys.geminiKey, '')) geminiBox.textContent = 'Could not load models. Check your key and connection, then try again.';
  } finally {
    if (key === readSetting(keys.geminiKey, '')) geminiLoad.disabled = false;
  }
});

// Update one provider at a time so saving one form never discards another form’s unsaved edits.
const cards = el('custom-providers');
function showActiveProvider() {
  const activeId = getActiveCustomProvider()?.id;
  el('provider-empty').hidden = !!activeId;
  cards.querySelectorAll<HTMLElement>('.prefs-provider').forEach(card => {
    const active = card.dataset.id === activeId;
    card.querySelector<HTMLElement>('.cp-active')!.hidden = !active;
    card.querySelector<HTMLButtonElement>('.cp-use')!.disabled = active;
  });
}
function addProvider(provider: CustomProvider, fresh = false) {
  const template = el<HTMLTemplateElement>('provider-template');
  const card = template.content.firstElementChild!.cloneNode(true) as HTMLDetailsElement;
  const field = <T extends HTMLElement = HTMLElement>(name: string) => card.querySelector<T>('.cp-' + name)!;
  const input = (name: string) => field<HTMLInputElement>(name);
  const state = field('state');
  card.dataset.id = provider.id;
  card.open = fresh || provider.id === getActiveCustomProvider()?.id;
  field('title').textContent = provider.name || 'New provider';
  input('name').value = provider.name;
  input('url').value = provider.baseUrl;
  input('key').value = provider.apiKey;
  input('manual-input').value = provider.model;
  let format = provider.apiType;
  const formats = buttons('.cp-type', card);
  const setFormat = () => formats.forEach(button => press(button, button.dataset.type === format));
  setFormat();
  formats.forEach(button => button.addEventListener('click', () => {
    format = button.dataset.type === 'anthropic' ? 'anthropic' : 'openai';
    setFormat();
  }));
  function readForm() {
    const baseUrl = normalizeBaseUrl(input('url').value);
    if (!/^https?:\/\//i.test(baseUrl)) { state.textContent = 'Enter a base URL starting with https:// or http://.'; input('url').focus(); return; }
    const apiKey = input('key').value.trim();
    const changed = baseUrl !== provider.baseUrl || apiKey !== provider.apiKey || format !== provider.apiType;
    return {
      ...provider, name: input('name').value.trim() || 'Custom provider', baseUrl, apiKey, apiType: format,
      ...(changed ? { models: [] as string[], model: '' } : {}),
    };
  }
  function persist(next: CustomProvider, message: string) {
    const list = readCustomProviders();
    const index = list.findIndex(p => p.id === next.id);
    if (index < 0) list.push(next);
    else list[index] = next;
    writeCustomProviders(list);
    if (readSetting(keys.customProviders, '') !== JSON.stringify(list)) {
      state.textContent = 'Could not save. Check your browser’s storage settings.';
      return false;
    }
    provider = next;
    field('title').textContent = provider.name;
    state.textContent = message;
    showActiveProvider();
    playBlip();
    return true;
  }
  function showModels() {
    renderModels(field('models'), 'cp-model-' + provider.id, provider.models, provider.model,
      model => persist({ ...provider, model }, 'Preferred model saved.'));
  }
  showModels();
  field('save').addEventListener('click', () => {
    const next = readForm();
    if (!next) return;
    if (persist(next, 'Provider saved in this browser.')) showModels();
  });
  field('use').addEventListener('click', () => {
    const next = readForm();
    if (!next || !persist(next, 'Provider selected.')) return;
    writeSetting(keys.customActive, provider.id);
    showModels();
    showActiveProvider();
  });
  field('remove').addEventListener('click', async () => {
    if (!await confirmAction('Remove this provider?', 'Its settings, key and model list will be removed from this browser.', 'Remove provider')) return;
    const list = readCustomProviders().filter(p => p.id !== provider.id);
    writeCustomProviders(list);
    if (readCustomProviders().some(p => p.id === provider.id)) { state.textContent = 'Could not remove this provider.'; return; }
    if (readSetting(keys.customActive, '') === provider.id) clearSetting(keys.customActive);
    card.remove();
    showActiveProvider();
    el('custom-add').focus();
    notify('Provider removed');
  });
  const load = field<HTMLButtonElement>('load');
  load.addEventListener('click', async () => {
    const next = readForm();
    if (!next) return;
    field('manual').hidden = true;
    state.textContent = 'Loading models from the provider…';
    load.disabled = true;
    try {
      const models = await fetchCustomModels(next);
      if (!card.isConnected || JSON.stringify(next) !== JSON.stringify(readForm())) return;
      const model = models.includes(next.model) ? next.model : models[0];
      if (persist({ ...next, models, model }, 'Model list updated.')) showModels();
    } catch {
      state.textContent = 'Could not load models. Check the provider details or enter the model name below.';
      field('manual').hidden = false;
    } finally {
      load.disabled = false;
    }
  });
  field('manual-save').addEventListener('click', () => {
    const model = input('manual-input').value.trim();
    if (!model) { state.textContent = 'Enter a model name first.'; return; }
    const next = readForm();
    if (!next) return;
    const models = Array.from(new Set([model, ...next.models]));
    if (persist({ ...next, models, model }, 'Preferred model saved.')) {
      showModels();
      field('manual').hidden = true;
    }
  });
  cards.append(card);
  if (fresh) input('name').focus();
}
el('custom-add').addEventListener('click', () => {
  addProvider({ id: crypto.randomUUID(), name: '', baseUrl: '', apiKey: '', apiType: 'openai', models: [], model: '' }, true);
  showActiveProvider();
});

// Offline and browser data.
el('sw-state').textContent = 'serviceWorker' in navigator
  ? 'ZeroPDF can cache app files and models for reuse.' : 'Offline storage isn’t available in this browser.';
el<HTMLButtonElement>('clear-offline').disabled = !('caches' in window);
type InstallPrompt = { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
el('install-btn').addEventListener('click', async () => {
  const appWindow = window as Window & { __zpBip?: InstallPrompt | null };
  const install = appWindow.__zpBip;
  const state = el('install-state');
  state.textContent = 'Look for Install or Add to Home Screen in your browser menu.';
  if (!install) return;
  appWindow.__zpBip = null;
  try {
    await install.prompt();
    state.textContent = (await install.userChoice).outcome === 'accepted' ? 'Installing…' : 'Installation canceled.';
  } catch { /* Keep the browser menu instructions. */ }
});

async function clearOffline() {
  if (!('caches' in window)) return;
  const names = (await caches.keys()).filter(name => name.startsWith('zeropdf-'));
  await Promise.all(names.map(name => caches.delete(name)));
}
el('clear-offline').addEventListener('click', async () => {
  if (!await confirmAction('Clear offline copies?', 'ZeroPDF will need to download cached files and models again. Your preferences and drafts stay intact.', 'Clear copies')) return;
  try {
    await clearOffline();
    el('offline-state').textContent = 'Offline copies cleared.';
    playBlip();
  } catch { el('offline-state').textContent = 'Could not clear offline copies. Check browser storage permissions.'; }
});

function refreshCounts() {
  el('fav-count-settings').textContent = String(readList(keys.favs).length);
  el('recent-count-settings').textContent = String(readList(keys.recent).length);
  el('ai-usage').textContent = String(getAiUsageToday());
}
for (const [name, label, event] of [['favs', 'favorites', 'favs'], ['recent', 'recent tools', 'lists']] as const) {
  el('clear-' + name).addEventListener('click', async () => {
    if (!await confirmAction('Clear ' + label + '?', 'This removes the entire list from this browser. You can’t undo this.', 'Clear ' + label)) return;
    clearSetting(keys[name]);
    refreshCounts();
    document.dispatchEvent(new CustomEvent('zeropdf:' + event + '-changed'));
    notify(readList(keys[name]).length ? 'Could not clear this list.' : 'List cleared');
    playBlip();
  });
}
el('clear-all').addEventListener('click', async () => {
  if (!await confirmAction('Reset ZeroPDF?', 'This clears your preferences, AI settings and saved keys, usage counts, favorites, recent tools and offline copies. Tool drafts and downloaded files stay intact. You can’t undo this.', 'Reset settings & data')) return;
  try {
    await clearOffline();
    Object.values(keys).forEach(key => localStorage.removeItem(key));
    Object.keys(localStorage).filter(k => k.startsWith('zeropdf-ai-usage-')).forEach(k => localStorage.removeItem(k));
    window.location.reload();
  } catch {
    el('reset-state').textContent = 'Reset incomplete. Check browser storage permissions and try again.';
  }
});

function refresh() {
  refreshChoices();
  refreshProviderChoice();
  refreshGemini();
  refreshCounts();
  cards.replaceChildren();
  readCustomProviders().forEach(provider => addProvider(provider));
  showActiveProvider();
}
refresh();
window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
window.addEventListener('focus', refreshCounts);
