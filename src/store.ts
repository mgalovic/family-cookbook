import { batch, computed, effect, signal } from '@preact/signals';
import { buildIndex, countFilters, isFor, matches, noFilters, sortRecipes, type Filters, type Index, type Sort } from './logic';
import { dayKey, shoppingItems, upcoming, type Dinner, type Plan } from './planning';
import { settle, withEdits, saveEdit, newId, type Comments, type Draft, type Edits, type Version } from './edits';
import type { Guide, Ingredient, Meal, Recipe } from './types';

/* Saved on this device only. New versions of the site never touch it. */
const KEY = 'cookbook:';
function saved<T>(name: string, start: T) {
  let first = start;
  try { const v = localStorage.getItem(KEY + name); if (v) first = JSON.parse(v); } catch { /* private mode */ }
  const s = signal<T>(first);
  effect(() => { try { localStorage.setItem(KEY + name, JSON.stringify(s.value)); } catch { /* full or blocked */ } });
  return s;
}

/** The published recipes, before the family's own changes. */
export const published = signal<Recipe[]>([]);
export const edits = saved<Edits>('edits', {});
export const comments = saved<Comments>('comments', {});
export const draft = saved<Draft | null>('draft', null);
export const recipes = computed(() => withEdits(published.value, edits.value));
const known = signal<Map<string, Ingredient>>(new Map());
/** All ingredients, with the ones that were typed into edited recipes. */
export const ingredients = computed(() => {
  const all = new Map(known.value);
  for (const e of Object.values(edits.value)) for (const i of e.now.ingredients) if (!all.has(i.id)) all.set(i.id, { id: i.id, name: i.name, name_sk: null, section: 'Your own ingredients', pantry: false, contains_tomato: false });
  return all;
});
const index = computed<Index>(() => buildIndex(recipes.value, ingredients.value));
export const guide = signal<Guide | null>(null);
export const byId = computed(() => new Map(recipes.value.map((r) => [r.id, r])));

export async function load() {
  const get = async (f: string) => {
    const r = await fetch(`./data/${f}.json`);
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return r.json();
  };
  const maybe = (f: string) => get(f).catch(() => null);
  const [r, i, applied, g] = (await Promise.all([get('recipes'), get('ingredients'), maybe('applied'), maybe('guide')])) as [Recipe[], Ingredient[], string[] | null, Guide | null];
  batch(() => {
    known.value = new Map(i.map((x) => [x.id, x]));
    published.value = r; guide.value = g;
    if (applied?.length) { const left = settle(edits.value, comments.value, new Set(applied)); edits.value = left.edits; comments.value = left.comments; }
  });
}

export const filters = signal<Filters>(noFilters);
export const sort = signal<Sort>('mixed');
export const setFilters = (f: Partial<Filters>) => { filters.value = { ...filters.value, ...f }; };
export const clearFilters = () => { filters.value = { ...noFilters, text: filters.value.text }; };
export const activeCount = computed(() => countFilters(filters.value));
/** Dinner or breakfast: which half of the book the pages show. */
export const meal = saved<Meal>('meal', 'dinner');
export const setMeal = (m: Meal) => { if (m !== meal.value) { filters.value = noFilters; meal.value = m; if (m === 'baking' && sort.value === 'healthy') sort.value = 'mixed'; } };
export const book = computed(() => recipes.value.filter((r) => isFor(r, meal.value)));
export const mealNoun: Record<Meal, string> = { dinner: 'dinner', breakfast: 'breakfast', baking: 'bake' };
export const noun = (n: number, m: Meal = meal.value) => `${n} ${mealNoun[m]}${n === 1 ? '' : 's'}`;
const pass = (f: Filters) => book.value.filter((r) => matches(r, f, index.value));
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

export const plans = { dinner: saved<Plan>('plan', {}), breakfast: saved<Plan>('breakfast-plan', {}), baking: saved<Plan>('baking-plan', {}) };
export const planned = { dinner: computed(() => upcoming(plans.dinner.value, today.value)), breakfast: computed(() => upcoming(plans.breakfast.value, today.value)), baking: computed(() => upcoming(plans.baking.value, today.value)) };
const allPlans = (): Record<Meal, Plan> => ({ dinner: plans.dinner.value, breakfast: plans.breakfast.value, baking: plans.baking.value });
const setPlans = (p: Record<Meal, Plan>) => { for (const m of ['dinner', 'breakfast', 'baking'] as const) plans[m].value = upcoming(p[m], today.value); };
/** The plans before the last change to several days, for the undo button. */
export const planBefore = signal<Record<Meal, Plan> | null>(null);
export const setPlanned = (m: Meal, day: string, d: Dinner | null) => {
  const { [day]: _, ...rest } = plans[m].value;
  planBefore.value = null;
  plans[m].value = upcoming(d ? { ...rest, [day]: d } : rest, today.value);
};
export const changePlans = (next: Partial<Record<Meal, Plan>>) => { planBefore.value = allPlans(); setPlans({ ...allPlans(), ...next }); };
export const undoPlans = () => { const b = planBefore.value; if (b) { setPlans(b); planBefore.value = null; } };

export interface OwnItem { id: string; name: string }
export const ownItems = saved<OwnItem[]>('own-items', []);
export const inBasket = saved<string[]>('basket', []);
/** Things that count as being at home, but are needed this time. */
export const buyAnyway = saved<string[]>('buy-anyway', []);
export const flip = (list: { value: string[] }, id: string) => { list.value = list.value.includes(id) ? list.value.filter((x) => x !== id) : [...list.value, id]; };
export const shopping = computed(() => {
  const all = shoppingItems([...Object.values(planned.breakfast.value), ...Object.values(planned.dinner.value), ...Object.values(planned.baking.value)], byId.value, ingredients.value);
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

/* ---------- own changes ---------- */
export const saveVersion = (id: string, v: Version) => {
  const r = published.value.find((x) => x.id === id);
  if (r) edits.value = saveEdit(edits.value, r, v, new Date().toISOString());
  // Portions chosen earlier belong to the old recipe.
  const { [id]: _, ...rest } = portions.value; portions.value = rest;
};
export const dropEdit = (id: string) => { const { [id]: _, ...rest } = edits.value; edits.value = rest; };
/** Adds a comment, changes the one with `at`, or removes it when the text is empty. */
export const setComment = (id: string, text: string, old?: string) => {
  const list = comments.value[id] ?? [], t = text.trim(), c = { id: newId(), at: new Date().toISOString(), text: t };
  const next = old ? list.flatMap((x) => (x.id !== old ? [x] : t ? [x.text === t ? x : c] : [])) : t ? [...list, c] : list;
  const { [id]: _, ...rest } = comments.value;
  comments.value = next.length ? { ...rest, [id]: next } : rest;
};
export const changeCount = computed(() => Object.keys(edits.value).length + Object.values(comments.value).reduce((n, l) => n + l.length, 0));
export const unsent = computed(() => [...Object.values(edits.value), ...Object.values(comments.value).flat()].filter((x) => !x.sent).length);
export const markSent = () => {
  const sent = new Date().toISOString();
  edits.value = Object.fromEntries(Object.entries(edits.value).map(([k, e]) => [k, { ...e, sent }]));
  comments.value = Object.fromEntries(Object.entries(comments.value).map(([k, l]) => [k, l.map((c) => ({ ...c, sent }))]));
};

export const ticked = signal<Record<string, boolean>>({});
export const ideaTurn = signal(0);
export const cookPage = signal(0);

/* ---------- where we are: #home, #all, #saved, #kitchen, #plan, #shopping, #settings, #changes, #healthy, #group-x, #recipe, #recipe-cook, #recipe-edit ---------- */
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
  const keeps = /^(home|all|saved|kitchen|plan|shopping|settings|changes|healthy|group-.*)$/.test(to) || trail.length > 1 && from(to);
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
