import { formatQty, isFor, mix, seasonOf, totalMinutes } from './logic';
import type { Ingredient, Meal, Recipe } from './types';

/* ---------- what is at home ---------- */

/** What a recipe really needs: optional things and cupboard basics such as oil or flour do not count. */
export const needed = (r: Recipe) => [...new Set(r.ingredients.filter((i) => !i.optional && !i.pantry).map((i) => i.id))];

export interface Match { r: Recipe; missing: string[]; used: number }
/** Recipes that use something from home and miss at most `max` things, best matches first. */
export function cookable(recipes: Recipe[], home: ReadonlySet<string>, max = 2): Match[] {
  const sticks = ['carrot', 'cucumber', 'pepper'].some((id) => home.has(id));
  return recipes.map((r) => {
    const all = needed(r), missing = all.filter((id) => !home.has(id) && !(id === 'veg-sticks' && sticks));
    return { r, missing, used: all.length - missing.length };
  }).filter((m) => m.used > 0 && m.missing.length <= max)
    .sort((a, b) => a.missing.length - b.missing.length || b.used - a.used || totalMinutes(a.r) - totalMinutes(b.r));
}

/* ---------- days ---------- */

const two = (n: number) => String(n).padStart(2, '0');
/** Local calendar day as 2026-12-29; sorts and compares as text. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const daysFrom = (k: string, n: number) => Array.from({ length: n }, (_, i) => addDays(k, i));
export const isWeekend = (k: string) => [0, 6].includes(fromKey(k).getDay());
export const dayName = (k: string, today: string) =>
  k === today ? 'Today' : k === addDays(today, 1) ? 'Tomorrow' : fromKey(k).toLocaleDateString('en-GB', { weekday: 'long' });
export const dayDate = (k: string) => fromKey(k).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

/* ---------- the plan: one dinner and one breakfast a day ---------- */

export interface Dinner { id: string; serves: number }
export type Plan = Record<string, Dinner>;
export const upcoming = (plan: Plan, today: string): Plan => Object.fromEntries(Object.entries(plan).filter(([k]) => k >= today).sort(([a], [b]) => (a < b ? -1 : 1)));

/** The dish still left from an earlier day, if it was made for several. */
export function leftovers(plan: Plan, day: string, byId: ReadonlyMap<string, Recipe>): Recipe | undefined {
  if (plan[day]) return undefined;
  for (let n = 1; n < 4; n++) {
    const d = plan[addDays(day, -n)];
    if (d) { const r = byId.get(d.id); return r && r.makes_evenings > n ? r : undefined; }
  }
  return undefined;
}

/** Picks a quick, in-season dish for a day that differs from its neighbours. `turn` moves to the next choice. */
export function suggest(recipes: Recipe[], plan: Plan, day: string, turn = 0, meal: Meal = 'dinner'): Recipe | undefined {
  const all = recipes.filter((r) => isFor(r, meal));
  const near = [-3, -2, -1, 1, 2, 3].map((n) => plan[addDays(day, n)]?.id);
  // A breakfast may come back after a few days, a dinner is planned once.
  const taken = new Set(meal === 'dinner' ? Object.values(plan).map((d) => d.id) : near);
  const kinds = new Set(all.filter((r) => near.includes(r.id)).map((r) => r.category));
  const treats = all.some((r) => near.includes(r.id) && r.health.score < 45);
  const season = seasonOf(fromKey(day)), kind = isWeekend(day) ? 'weekend' : 'weekday';
  const fits = (r: Recipe) => !taken.has(r.id) && r.seasons.includes(season) && totalMinutes(r) <= 25 && (meal !== 'breakfast' || r.tags.includes(kind));
  const pools = [
    (r: Recipe) => fits(r) && (meal === 'breakfast' || !kinds.has(r.category)) && (!treats || r.health.score >= 45),
    fits,
    (r: Recipe) => !taken.has(r.id),
  ].map((f) => all.filter(f));
  const pool = mix(pools.find((p) => p.length) ?? []);
  if (!pool.length) return undefined;
  const d = fromKey(day);
  let step = 7;
  while (pool.length > 1 && pool.length % step === 0) step += 4;
  return pool[(d.getDate() * 13 + d.getMonth() * 31 + turn * step) % pool.length];
}
/** The same dish on every weekday among `days`. */
export const repeat = (plan: Plan, days: string[], d: Dinner): Plan => ({ ...plan, ...Object.fromEntries(days.filter((k) => !isWeekend(k)).map((k) => [k, d])) });

/** Fills the empty weekdays among `days`; weekends and leftover days stay free. Dinners vary, breakfast stays the same. */
export function fillWeek(recipes: Recipe[], plan: Plan, days: string[], byId: ReadonlyMap<string, Recipe>, meal: Meal = 'dinner'): Plan {
  const next = { ...plan };
  if (meal === 'breakfast') {
    const free = days.filter((k) => !next[k] && !isWeekend(k));
    const r = byId.get(days.map((k) => next[k]?.id).find((id, i) => id && !isWeekend(days[i])) ?? '') ?? (free[0] && suggest(recipes, next, free[0], 0, meal));
    return r ? repeat(next, free, { id: r.id, serves: r.serves }) : next;
  }
  for (const k of days) {
    if (next[k] || isWeekend(k) || leftovers(next, k, byId)) continue;
    const r = suggest(recipes, next, k, 0, meal);
    if (r) next[k] = { id: r.id, serves: r.serves };
  }
  return next;
}

/* ---------- shopping ---------- */

export const sections = ['Fruit and vegetables', 'Bread', 'Meat and fish', 'Dairy and eggs', 'Chilled ready-made', 'Dry goods and tins', 'Frozen', 'Cupboard', 'Your own ingredients'];
const counted: [string, string, string][] = [
  ['tin', 'tins', 'chickpeas kidney-beans white-beans tinned-lentils tinned-tomatoes tuna sweetcorn'],
  ['pack', 'packs', 'halloumi flammkuchen-dough shortcrust'],
  ['slice', 'slices', 'ham cheese-slices toast'],
  ['fillet', 'fillets', 'cod hake salmon'],
  ['jar', 'jars', 'sweet-sour-sauce'], ['ball', 'balls', 'mozzarella'], ['stick', 'sticks', 'celery'],
];
const nouns = new Map(counted.flatMap(([one, many, ids]) => ids.split(' ').map((id) => [id, [one, many]] as const)));
const byWeight = new Set(['fondue-mix']);
const bunch = new Set(['basil', 'chives', 'dill', 'mint', 'parsley', 'thyme', 'rosemary', 'coriander']);

const weight = (g: number, unit: string) => {
  const v = Math.ceil(g / 10 - 0.01) * 10;
  return v >= 1000 ? `${Math.round(v / 100) / 10} ${unit === 'ml' ? 'l' : 'kg'}` : formatQty(v, unit);
};
/** Adds up amounts for the shop: whole pieces are rounded up, mixed units become grams. */
export function buyAmount(id: string, parts: { qty: number | null; unit: string; grams: number | null }[]): string {
  if (bunch.has(id)) return 'a bunch';
  const units = new Set(parts.map((p) => p.unit));
  const unit = units.size === 1 && !byWeight.has(id) ? parts[0].unit : '';
  if (unit === 'piece' && parts.every((p) => p.qty !== null)) {
    const n = Math.ceil(parts.reduce((s, p) => s + p.qty!, 0) - 0.01), noun = nouns.get(id);
    return noun ? `${n} ${noun[n > 1 ? 1 : 0]}` : `${n}`;
  }
  if (unit === 'ml' && parts.every((p) => p.qty !== null)) return weight(parts.reduce((s, p) => s + p.qty!, 0), 'ml');
  const g = parts.reduce((s, p) => s + (p.grams ?? 0), 0);
  return g >= 0.5 ? weight(g, 'g') : parts.some((p) => p.grams !== null) ? 'a little' : '';
}

export interface Item { id: string; name: string; amount: string; section: string; dishes: string[]; pantry: boolean; optional: boolean }
export function shoppingItems(dinners: Dinner[], byId: ReadonlyMap<string, Recipe>, ingredients: ReadonlyMap<string, Ingredient>): Item[] {
  const all = new Map<string, { parts: { qty: number | null; unit: string; grams: number | null }[]; dishes: Set<string>; optional: boolean }>();
  for (const d of dinners) {
    const r = byId.get(d.id);
    if (!r) continue;
    const k = d.serves / r.serves;
    for (const i of r.ingredients) {
      if (i.id === 'water') continue;
      const e = all.get(i.id) ?? { parts: [], dishes: new Set<string>(), optional: true };
      e.parts.push({ qty: i.qty === null ? null : i.qty * k, unit: i.unit, grams: i.grams === null ? null : i.grams * k });
      e.dishes.add(r.title);
      e.optional &&= i.optional;
      all.set(i.id, e);
    }
  }
  return [...all].map(([id, e]) => {
    const g = ingredients.get(id);
    return { id, name: g?.name ?? id, section: g?.section ?? 'Cupboard', pantry: g?.pantry ?? false, amount: buyAmount(id, e.parts), dishes: [...e.dishes], optional: e.optional };
  }).sort((a, b) => sections.indexOf(a.section) - sections.indexOf(b.section) || a.name.localeCompare(b.name));
}
/** Plain text that Notion and most notes apps turn into tick boxes when pasted. */
export const listText = (items: Pick<Item, 'name' | 'amount'>[]) => items.map((i) => `- [ ] ${i.name}${i.amount ? `, ${i.amount}` : ''}`).join('\n');
