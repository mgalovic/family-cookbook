import type { HealthLevel, Ingredient, Meal, Recipe, RecipeIngredient, Season } from './types';

/* ---------- amounts ---------- */

const parseNumber = (s: string) =>
  s.trim().split(/\s+/).reduce((sum, p) => sum + (p.includes('/') ? +p.split('/')[0] / +p.split('/')[1] : +p), 0);

/** Rounds to amounts a person would measure: 5 g steps, halves for pieces and spoons. */
export function formatQty(value: number, unit: string): string {
  if (unit === 'g' || unit === 'ml') {
    const v = value >= 50 ? Math.round(value / 5) * 5 : Math.max(1, Math.round(value));
    return unit === 'ml' && v >= 1000 ? `${Math.round(v / 100) / 10} l` : `${v} ${unit}`;
  }
  const v = Math.max(0.5, Math.round(value * 2) / 2);
  const whole = Math.floor(v);
  const n = v === whole ? `${whole}` : `${whole || ''}½`;
  return unit === 'piece' || !unit ? n : `${n} ${unit}`;
}

const plural = (unit: string, n: number) => (Math.round(n * 2) / 2 > 1 ? unit.replace(/s?$/, 's') : unit.replace(/s$/, ''));

export interface Line { amount: string; name: string; note: string }

/** Splits an ingredient into amount, name and note, scaled by `k`. */
export function ingredientLine(i: RecipeIngredient, k = 1): Line {
  const [, main = i.text, bracket = ''] = i.text.match(/^(.*?)(?:\s*\(([^)]*(?:\([^)]*\)[^)]*)*)\))?(?:, optional)?$/) ?? [];
  const extra = (note: string) => [note, i.optional ? 'optional' : ''].filter(Boolean).join(', ');
  // Notes that count something ("2 packs") are only true at the original portions.
  const steady = (n: string) => (k === 1 || !/\d/.test(n) || /each/.test(n) ? n : '');
  const lead = main.match(/^([\d./]+(?:\s+\d+\/\d+)?)\s*(?:(g|ml|tbsp|tsp)\s+)?(.*)$/);
  if (lead) {
    const unit = lead[2] ?? '';
    return { amount: formatQty((i.qty ?? parseNumber(lead[1])) * k, unit), name: lead[3], note: extra(steady(bracket)) };
  }
  const packs = bracket.match(/^([\d./]+(?:\s+\d+\/\d+)?)\s+(.*)$/);
  if (packs && /^(large |small )?(tins?|packs?|tubs?|round|sachets?|jars?)\b/.test(packs[2])) {
    const [unit, ...rest] = packs[2].split(', ');
    const n = parseNumber(packs[1]) * k;
    return { amount: `${formatQty(n, '')} ${plural(unit, n)}`, name: main, note: extra(rest.join(', ')) };
  }
  if (i.grams && /\d\s*g|tin|pack/.test(bracket)) return { amount: formatQty(i.grams * k, 'g'), name: main, note: extra(/\d/.test(bracket) ? '' : steady(bracket)) };
  return { amount: '', name: main, note: extra(bracket) };
}

/** Scales water and similar amounts written inside a step. Temperatures, times and tin sizes stay. */
export const scaleText = (text: string, k: number) =>
  k === 1 ? text : text.replace(/(\d+(?:\.\d+)?) (ml|g|tbsp|tsp)\b/g, (_, n, u) => formatQty(+n * k, u));

export const totalMinutes = (r: Recipe) => r.minutes_work + r.minutes_wait;

/* ---------- search and filters ---------- */

export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '');

export type Kind = 'all' | 'pasta' | 'couscous' | 'potatoes' | 'rice' | 'fish' | 'meaty' | 'pulses' | 'eggs' | 'bread' | 'soup' | 'cheese' | 'sweet';
export interface Filters {
  text: string; maxTotal: number | null; maxWork: number | null; season: Season | null; tags: string[];
  diet: 'vegetarian' | 'vegan' | null; health: HealthLevel | 'winner' | null; maxKcal: number | null;
  difficulty: number | null; mess: number | null; noTomato: boolean; tomatoSwaps: boolean;
  include: string[]; exclude: string[];
}
export const noFilters: Filters = {
  text: '', maxTotal: null, maxWork: null, season: null, tags: [], diet: null, health: null, maxKcal: null,
  difficulty: null, mess: null, noTomato: false, tomatoSwaps: false, include: [], exclude: [],
};
export const levels: HealthLevel[] = ['very-good', 'good', 'medium', 'sometimes', 'treat'];
export const levelLabel: Record<HealthLevel, string> = {
  'very-good': 'Very good', good: 'Good', medium: 'Medium', sometimes: 'Now and then', treat: 'Treat',
};

export type Index = Map<string, string>;
export function buildIndex(recipes: Recipe[], ingredients: Map<string, Ingredient>): Index {
  return new Map(recipes.map((r) => [r.id, fold([
    r.title, r.subtitle ?? '', r.category, r.also?.category ?? '', ...r.tags, ...r.diet, ...(r.seasons.length < 4 ? r.seasons : []),
    ...r.ingredients.flatMap((i) => [i.name, ingredients.get(i.id)?.name_sk ?? '']),
  ].join(' '))]));
}

const has = (r: Recipe, id: string) => r.ingredients.some((i) => i.id === id && !i.optional);
const uses = (r: Recipe, id: string) => r.ingredients.some((i) => i.id === id);

export function matches(r: Recipe, f: Filters, index: Index): boolean {
  const words = fold(f.text).split(/\s+/).filter(Boolean);
  const text = index.get(r.id) ?? '';
  return words.every((w) => text.includes(w))
    && (f.maxTotal === null || totalMinutes(r) <= f.maxTotal)
    && (f.maxWork === null || r.minutes_work <= f.maxWork)
    && (f.season === null || r.seasons.includes(f.season))
    && (!f.tags.length || f.tags.some((t) => r.tags.includes(t)))
    && (f.diet === null || r.diet.includes(f.diet))
    && (f.health === null || (f.health === 'winner' ? r.health.winner : levels.indexOf(r.health.level) <= levels.indexOf(f.health)))
    && (f.maxKcal === null || r.nutrition.kcal <= f.maxKcal)
    && (f.difficulty === null || r.difficulty <= f.difficulty)
    && (f.mess === null || r.mess <= f.mess)
    && (!f.noTomato || r.tomato === 'none' || (f.tomatoSwaps && r.tomato !== 'core'))
    && f.include.every((id) => has(r, id))
    && !f.exclude.some((id) => uses(r, id));
}

export type Sort = 'mixed' | 'quick' | 'healthy' | 'light' | 'name';
export const sortLabel: Record<Sort, string> = { mixed: 'Mixed', quick: 'Quickest', healthy: 'Healthiest', light: 'Fewest calories', name: 'A to Z' };

/** Deals the recipes out category by category so neighbours differ. */
export function mix(list: Recipe[]): Recipe[] {
  const piles = new Map<string, Recipe[]>();
  for (const r of list) piles.set(r.category, [...(piles.get(r.category) ?? []), r]);
  return list.length < 3 ? list : [...piles.values()]
    .flatMap((p) => p.map((r, i) => ({ r, at: (i + 0.5) / p.length })))
    .sort((a, b) => a.at - b.at).map((x) => x.r);
}
export function sortRecipes(list: Recipe[], by: Sort): Recipe[] {
  const s = [...list];
  if (by === 'quick') return s.sort((a, b) => totalMinutes(a) - totalMinutes(b) || a.minutes_work - b.minutes_work);
  if (by === 'healthy') return s.sort((a, b) => b.health.score - a.health.score);
  if (by === 'light') return s.sort((a, b) => a.nutrition.kcal - b.nutrition.kcal);
  if (by === 'name') return s.sort((a, b) => a.title.localeCompare(b.title));
  return mix(s);
}

export const countFilters = (f: Filters) =>
  [f.maxTotal, f.maxWork, f.season, f.diet, f.health, f.maxKcal, f.difficulty, f.mess].filter((x) => x !== null).length
  + f.tags.length + f.include.length + f.exclude.length + (f.noTomato ? 1 : 0);

/** Whether a recipe belongs to a meal; a few belong to two. */
export const isFor = (r: Recipe, meal: Meal) => r.meal === meal || r.also?.meal === meal;

/** Steps as they are shown: "Either …" and the "Or …" steps after it are one step with a choice. */
export function stepGroups(steps: { title: string }[]): number[][] {
  const out: number[][] = [];
  steps.forEach((s, i) => {
    const before = out.at(-1);
    if (/^or\b/i.test(s.title) && before && /^either\b/i.test(steps[before[0]].title)) before.push(i); else out.push([i]);
  });
  return out;
}

/* ---------- groups and ideas ---------- */

export interface Group { meal?: Meal; id: string; title: string; line: string; test: (r: Recipe) => boolean }
export const groups: Group[] = [
  { id: 'quick', title: 'Quick eats', line: 'On the table in 15 minutes', test: (r) => totalMinutes(r) <= 15 },
  { id: 'winners', title: 'Healthy winners', line: 'The best scores in the book', test: (r) => r.health.winner },
  { id: 'sweet-tooth', title: 'Sweet tooth', line: 'Dinner that feels like dessert', test: (r) => r.tags.includes('sweet') },
  { id: 'couscous', title: 'Couscous and friends', line: 'Small grains, bulgur, polenta and tarhoňa', test: (r) => r.tags.includes('couscous') || r.tags.includes('grains') },
  { id: 'childhood', title: 'From childhood', line: 'The ones we grew up with', test: (r) => r.tags.includes('childhood') },
  { id: 'one-pan', title: 'One pan', line: 'Hardly any washing-up', test: (r) => r.tags.includes('one-pan') && r.mess < 3 },
  { id: 'vegetarian', title: 'Vegetarian', line: 'No meat, no fish', test: (r) => r.diet.includes('vegetarian') },
  { id: 'vegan', title: 'Vegan', line: 'Nothing from animals', test: (r) => r.diet.includes('vegan') },
  { id: 'pulses', title: 'Beans and lentils', line: 'Pulses, at least once a week', test: (r) => r.tags.includes('pulses') },
  { id: 'fish', title: 'Fish night', line: 'Salmon, cod, tuna and prawns', test: (r) => r.tags.includes('fish') },
  { id: 'asian', title: 'Asian evenings', line: 'Teriyaki, hoisin, curry and stir-fries', test: (r) => r.tags.includes('asian') },
  { id: 'bakes', title: 'Out of the oven dish', line: 'Aufläufe, gratins and lasagne', test: (r) => r.tags.includes('casserole') },
  { id: 'steamer', title: 'With the steamer', line: 'Set it, leave it, eat it', test: (r) => r.tags.includes('steamer') || !!r.steamer },
  { id: 'soups', title: 'Soups', line: 'One pot and some bread', test: (r) => r.tags.includes('soup') },
  { id: 'summer', title: 'Made for summer', line: 'Cold, fresh or off the grill', test: (r) => r.seasons.length < 4 && r.seasons.includes('summer') },
  { id: 'cold-days', title: 'Cold days', line: 'Warm bowls for autumn and winter', test: (r) => r.seasons.length < 4 && r.seasons.includes('winter') },
  { id: 'oven', title: 'The oven does it', line: 'Little work, some waiting', test: (r) => r.tags.includes('oven') && r.minutes_work <= 15 },
  { id: 'two-evenings', title: 'Cook once, eat twice', line: 'Enough for a second evening', test: (r) => r.makes_evenings > 1 },
  { meal: 'breakfast', id: 'weekday-mornings', title: 'Weekday mornings', line: 'Ready before school', test: (r) => r.tags.includes('weekday') },
  { meal: 'breakfast', id: 'slow-weekends', title: 'Slow weekends', line: 'For when there is time', test: (r) => r.tags.includes('weekend') && !r.tags.includes('weekday') },
  { meal: 'breakfast', id: 'fruit-bowls', title: 'Bowls with fruit', line: 'Easy to spoon', test: (r) => r.tags.includes('bowl') && r.tags.includes('fruit') },
  { meal: 'breakfast', id: 'evening-before', title: 'Made the evening before', line: 'Nothing to cook in the morning', test: (r) => r.tags.includes('make-ahead') },
  { meal: 'breakfast', id: 'savoury-mornings', title: 'Not sweet', line: 'Eggs, bread and vegetables', test: (r) => r.tags.includes('savoury') },
  { meal: 'breakfast', id: 'best-mornings', title: 'Healthiest breakfasts', line: 'The best scores first', test: (r) => r.health.score >= 70 },
  { meal: 'baking', id: 'cakes', title: 'Cakes', line: 'From the family recipe book', test: (r) => /cake/i.test(r.category) },
  { meal: 'baking', id: 'small-bakes', title: 'Biscuits and small bakes', line: 'For the tin and the lunchbox', test: (r) => /biscuit/i.test(r.category) },
  { meal: 'baking', id: 'quick-bakes', title: 'Little work', line: 'Twenty minutes at the counter, then the oven', test: (r) => r.minutes_work <= 20 },
  { meal: 'baking', id: 'best-bakes', title: 'The lighter ones', line: 'Less sugar and fat per piece', test: (r) => r.nutrition.kcal <= 250 },
];
const mealOf = (g: Group): Meal => g.meal ?? 'dinner';
/** The dishes of a group; for Asian dishes and bakes the home-made ones come before the ready-made. */
export const inGroup = (g: Group, recipes: Recipe[]) => {
  const list = recipes.filter((r) => isFor(r, mealOf(g)) && g.test(r));
  return ['asian', 'bakes'].includes(g.id) ? list.sort((a, b) => Number(b.health.score >= 50) - Number(a.health.score >= 50)) : list;
};
export const groupsFor = (meal: Meal, recipes: Recipe[]) => groups.filter((g) => mealOf(g) === meal && inGroup(g, recipes).length > 1);

export const seasonOf = (d: Date): Season => (['winter', 'spring', 'summer', 'autumn'] as const)[Math.floor(((d.getMonth() + 1) % 12) / 3)];

/** A weekday idea for the date; `turn` moves on to the next one without repeats. */
export function ideaFor(recipes: Recipe[], d: Date, turn: number, meal: Meal = 'dinner'): Recipe | undefined {
  const kind = [0, 6].includes(d.getDay()) ? 'weekend' : 'weekday';
  const pool = recipes.filter((r) => isFor(r, meal) && r.seasons.includes(seasonOf(d)) && (meal === 'baking' || totalMinutes(r) <= 25) && (meal !== 'breakfast' || r.tags.includes(kind)));
  if (!pool.length) return undefined;
  const day = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
  let step = 37;
  while (pool.length > 1 && gcd(step, pool.length) !== 1) step++;
  return pool[(day * 7 + turn * step) % pool.length];
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
