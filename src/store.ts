import { computed, effect, signal } from '@preact/signals';
import { buildIndex, countFilters, matches, noFilters, sortRecipes, type Filters, type Index, type Sort } from './logic';
import { dayKey, shoppingItems, upcoming, type Dinner, type Plan } from './planning';
import type { Ingredient, Meal, Recipe } from './types';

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
/** Dinner or breakfast: which half of the book the pages show. */
export const meal = saved<Meal>('meal', 'dinner');
export const setMeal = (m: Meal) => { if (m !== meal.value) { filters.value = noFilters; meal.value = m; } };
export const book = computed(() => recipes.value.filter((r) => r.meal === meal.value));
export const noun = (n: number, m: Meal = meal.value) => `${n} ${m}${n === 1 ? '' : 's'}`;
const pass = (f: Filters) => book.value.filter((r) => matches(r, f, index));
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

/* ---------- kitchen, plan and shopping ---------- */
export const today = signal(dayKey(new Date()));
document.addEventListener('visibilitychange', () => { today.value = dayKey(new Date()); });
export const home = saved<string[]>('home', []);
export const homeSet = computed(() => new Set(home.value));
export const toggleHome = (id: string) => { home.value = home.value.includes(id) ? home.value.filter((x) => x !== id) : [...home.value, id]; };

export const plans = { dinner: saved<Plan>('plan', {}), breakfast: saved<Plan>('breakfast-plan', {}) };
export const planned = { dinner: computed(() => upcoming(plans.dinner.value, today.value)), breakfast: computed(() => upcoming(plans.breakfast.value, today.value)) };
/** Both plans before the last change to several days, for the undo button. */
export const planBefore = signal<Record<Meal, Plan> | null>(null);
export const setPlanned = (m: Meal, day: string, d: Dinner | null) => {
  const { [day]: _, ...rest } = plans[m].value;
  planBefore.value = null;
  plans[m].value = upcoming(d ? { ...rest, [day]: d } : rest, today.value);
};
export const changePlans = (next: Record<Meal, Plan>) => {
  planBefore.value = { dinner: plans.dinner.value, breakfast: plans.breakfast.value };
  plans.dinner.value = upcoming(next.dinner, today.value); plans.breakfast.value = upcoming(next.breakfast, today.value);
};
export const undoPlans = () => { const b = planBefore.value; if (b) { plans.dinner.value = b.dinner; plans.breakfast.value = b.breakfast; planBefore.value = null; } };

export interface OwnItem { id: string; name: string }
export const ownItems = saved<OwnItem[]>('own-items', []);
export const inBasket = saved<string[]>('basket', []);
/** Things that count as being at home, but are needed this time. */
export const buyAnyway = saved<string[]>('buy-anyway', []);
export const flip = (list: { value: string[] }, id: string) => { list.value = list.value.includes(id) ? list.value.filter((x) => x !== id) : [...list.value, id]; };
export const shopping = computed(() => {
  const all = shoppingItems([...Object.values(planned.breakfast.value), ...Object.values(planned.dinner.value)], byId.value, ingredients.value);
  const atHome = (id: string, pantry: boolean) => (pantry || homeSet.value.has(id)) && !buyAnyway.value.includes(id);
  return { buy: all.filter((i) => !atHome(i.id, i.pantry)), have: all.filter((i) => atHome(i.id, i.pantry)) };
});
/** Bought things move into "At home" and leave the list. */
export function shoppingDone() {
  const bought = new Set(inBasket.value);
  const known = shopping.value.buy.filter((i) => bought.has(i.id));
  home.value = [...new Set([...home.value, ...known.filter((i) => !i.pantry).map((i) => i.id)])];
  buyAnyway.value = buyAnyway.value.filter((id) => !bought.has(id));
  ownItems.value = ownItems.value.filter((i) => !bought.has(i.id));
  inBasket.value = [];
}

export const ticked = signal<Record<string, boolean>>({});
export const ideaTurn = signal(0);
export const cookPage = signal(0);

/* ---------- where we are: #home, #all, #saved, #kitchen, #plan, #shopping, #settings, #group-x, #recipe, #recipe-cook ---------- */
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
  const keeps = /^(home|all|saved|kitchen|plan|shopping|settings|group-.*)$/.test(to) || trail.length > 1 && from(to);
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
