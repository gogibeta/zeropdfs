// Favorites + Recent, stored only in this browser (localStorage).
// Used by the sidebar (counts), the tool-card stars, and the home
// page's Recent / Favorites sections. No account, no server.
const FAV_KEY = 'zeropdf-favs';
const RECENT_KEY = 'zeropdf-recent';

function readList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeList(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* storage full or blocked — favorites just don't persist */
  }
}

export function getFavs(): string[] {
  return readList(FAV_KEY);
}

export function isFav(slug: string): boolean {
  return getFavs().includes(slug);
}

export function toggleFav(slug: string): boolean {
  const list = getFavs();
  const i = list.indexOf(slug);
  if (i >= 0) list.splice(i, 1);
  else list.unshift(slug);
  writeList(FAV_KEY, list);
  return i < 0;
}

export function getRecent(): string[] {
  return readList(RECENT_KEY);
}

export function pushRecent(slug: string) {
  if (!slug || slug === 'home') return;
  const list = getRecent().filter((s) => s !== slug);
  list.unshift(slug);
  writeList(RECENT_KEY, list.slice(0, 8));
}
