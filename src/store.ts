import { computed, effect, signal } from '@preact/signals';
import { buildIndex, countFilters, matches, noFilters, sortRecipes, type Filters, type Index, type Sort } from './logic';
import type { Ingredient, Recipe } from './types';

/* Saved on this device only. Shared favourites follow with the login. */
const KEY = 'cookbook:';
function saved<T>(name: string, start: T) {
  let first = start;
  try { const v = localStorage.getItem(KEY + name); if (v) first = JSON.parse(v); } catch { /* private mode */ }
  const s = signal<T>(first);
  effect(() => { try { localStorage.setItem(KEY + name, JSON.stringify(s.value)); } catch { /* full or blocked */ } });
  return s;
}

export const recipes = signal<Recipe[]>([]);
export const ingredients = signal<Map<string, Ingredient>>(new Map());
let index: Index = new Map();
export const byId = computed(() => new Map(recipes.value.map((r) => [r.id, r])));

export async function load() {
  const get = async (f: string) => {
    const r = await fetch(`./data/${f}.json`);
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return r.json();
  };
  const [r, i] = (await Promise.all([get('recipes'), get('ingredients')])) as [Recipe[], Ingredient[]];
  ingredients.value = new Map(i.map((x) => [x.id, x]));
  index = buildIndex(r, ingredients.value);
  recipes.value = r;
}

export const filters = signal<Filters>(noFilters);
export const sort = signal<Sort>('mixed');
export const setFilters = (f: Partial<Filters>) => { filters.value = { ...filters.value, ...f }; };
export const clearFilters = () => { filters.value = { ...noFilters, text: filters.value.text }; };
export const activeCount = computed(() => countFilters(filters.value));
const pass = (f: Filters) => recipes.value.filter((r) => matches(r, f, index));
export const results = computed(() => sortRecipes(pass(filters.value), sort.value));
/** How many more dishes appear if tomato dishes with a swap are let back in. */
export const swapExtra = computed(() => {
  const f = filters.value;
  return f.noTomato && !f.tomatoSwaps ? pass({ ...f, tomatoSwaps: true }).length - results.value.length : 0;
});

export const favourites = saved<string[]>('favourites', []);
export const toggleFavourite = (id: string) => {
  const f = favourites.value;
  favourites.value = f.includes(id) ? f.filter((x) => x !== id) : [id, ...f];
};
export const view = saved<'full' | 'tabs'>('view', 'full');
/** Light unless dark is chosen in the settings; the device's own theme plays no part. */
export const mode = saved<'light' | 'dark'>('mode', 'light');
effect(() => {
  document.documentElement.dataset.mode = mode.value;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', mode.value === 'dark' ? '#121212' : '#ffffff');
});
export const portions = saved<Record<string, number>>('portions', {});
export const ticked = signal<Record<string, boolean>>({});
export const ideaTurn = signal(0);
export const cookPage = signal(0);

/* ---------- where we are: #home, #all, #saved, #settings, #group-x, #recipe, #recipe-cook ---------- */
const read = () => decodeURIComponent(location.hash.slice(1)) || 'home';
export const route = signal(read());
const scrolls = new Map<string, number>();
let last = route.value;
export const go = (to: string) => { location.hash = to; };
addEventListener('scroll', () => { if (!last.endsWith('-cook')) scrolls.set(last, scrollY); }, { passive: true });
const trail = [last];
addEventListener('hashchange', () => {
  const to = read();
  if (to === trail.at(-2)) trail.pop(); else if (to !== trail.at(-1)) trail.push(to);
  route.value = to; last = to;
  const keeps = /^(home|all|saved|settings|group-.*)$/.test(to) || trail.length > 1 && from(to);
  if (!to.endsWith('-cook')) requestAnimationFrame(() => scrollTo({ top: keeps ? scrolls.get(to) ?? 0 : 0, behavior: 'instant' }));
});
const closedCook = signal('');
const from = (to: string) => closedCook.peek() === to;
/** Returns to the page before this one, or to `fallback` when the app was opened right here. */
export const goBack = (fallback: string) => {
  const here = read(), prev = trail.at(-2);
  closedCook.value = here.endsWith('-cook') ? here.slice(0, -5) : '';
  if (prev && !prev.endsWith('-cook')) history.back();
  else { trail.length = 0; trail.push(here); location.replace(`#${fallback}`); trail.pop(); }
};

/* ---------- timers keep running across pages ---------- */
export interface Timer { id: number; name: string; end: number; rang: boolean }
export const timers = signal<Timer[]>([]);
export const now = signal(Date.now());
let audio: AudioContext | undefined;
export function startTimer(name: string, minutes: number) {
  try { audio ??= new AudioContext(); void audio.resume(); } catch { /* no sound */ }
  now.value = Date.now();
  timers.value = [...timers.value, { id: Date.now(), name, end: Date.now() + minutes * 60_000, rang: false }];
}
export const stopTimer = (id: number) => { timers.value = timers.value.filter((t) => t.id !== id); };
function ring() {
  navigator.vibrate?.([300, 150, 300]);
  if (!audio) return;
  for (let i = 0; i < 4; i++) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 880; g.gain.value = 0.18; o.connect(g).connect(audio.destination);
    o.start(audio.currentTime + i * 0.35); o.stop(audio.currentTime + i * 0.35 + 0.2);
  }
}
setInterval(() => {
  if (!timers.value.length) return;
  now.value = Date.now();
  if (timers.value.some((t) => !t.rang && t.end <= now.value)) {
    ring();
    timers.value = timers.value.map((t) => (t.end <= now.value ? { ...t, rang: true } : t));
  }
}, 500);

// The hosting page may reload for a new version: keep what is in progress.
interface Hot { snapshot?: (f: () => unknown) => void; ready?: (f: (d: unknown) => void) => void }
const hot = (globalThis as { claude?: { hot?: Hot } }).claude?.hot;
hot?.snapshot?.(() => ({ filters: filters.value, sort: sort.value, timers: timers.value, ticked: ticked.value, page: cookPage.value }));
hot?.ready?.((d) => {
  const s = d as { filters?: Filters; sort?: Sort; timers?: Timer[]; ticked?: Record<string, boolean>; page?: number } | undefined;
  if (s?.filters) filters.value = { ...noFilters, ...s.filters };
  if (s?.sort) sort.value = s.sort;
  if (s?.timers) timers.value = s.timers;
  if (s?.ticked) ticked.value = s.ticked;
  if (s?.page) cookPage.value = s.page;
});
