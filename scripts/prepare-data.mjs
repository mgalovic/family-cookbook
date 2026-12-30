// Copies the recipe collection into public/data, keeping only what the app reads.
// Usage: node scripts/prepare-data.mjs <folder with recipes.json and ingredients.json>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const from = process.argv[2] ?? 'data-source';
const read = (f) => JSON.parse(readFileSync(`${from}/${f}`, 'utf8'));
const lines = (a) => '[\n' + a.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n';
const recipes = read('recipes.json').map(({ id, meal = 'dinner', ...r }) => ({ id, meal, ...r }));
const ingredients = read('ingredients.json').map(({ id, name, name_sk, section, pantry, contains_tomato }) => ({ id, name, name_sk, section, pantry, contains_tomato }));
const known = new Set(ingredients.map((i) => i.id));
for (const r of recipes) for (const i of r.ingredients) if (!known.has(i.id)) throw new Error(`${r.id}: unknown ingredient ${i.id}`);
for (const r of recipes) for (const s of r.steps) for (const id of s.uses) if (!known.has(id)) throw new Error(`${r.id}: step uses unknown ${id}`);
// Edits and comments the book has taken over: the app then drops the phone's own copy.
const applied = existsSync(`${from}/applied.json`) ? read('applied.json') : [];
if (!Array.isArray(applied) || applied.some((x) => typeof x !== 'string')) throw new Error('applied.json must be a list of ids');
writeFileSync('public/data/applied.json', JSON.stringify(applied) + '\n');
if (existsSync(`${from}/guide.json`)) {
  const guide = read('guide.json'), ids = new Set(recipes.map((r) => r.id));
  for (const id of [...guide.week.flatMap((d) => [d.breakfast, d.dinner]), ...guide.comparisons.flatMap((c) => [c.better.recipe, c.worse.recipe])]) if (id && !ids.has(id)) throw new Error(`guide.json: unknown recipe ${id}`);
  for (const s of guide.sources) if (!s.url.startsWith('https://')) throw new Error(`guide.json: ${s.url}`);
  writeFileSync('public/data/guide.json', JSON.stringify(guide, null, 1) + '\n');
}
writeFileSync('public/data/recipes.json', lines(recipes));
writeFileSync('public/data/ingredients.json', lines(ingredients));
console.log(`${recipes.length} recipes, ${ingredients.length} ingredients`);
