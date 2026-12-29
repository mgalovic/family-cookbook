// Copies the recipe collection into public/data, keeping only what the app reads.
// Usage: node scripts/prepare-data.mjs <folder with recipes.json and ingredients.json>
import { readFileSync, writeFileSync } from 'node:fs';
const from = process.argv[2] ?? 'data-source';
const read = (f) => JSON.parse(readFileSync(`${from}/${f}`, 'utf8'));
const lines = (a) => '[\n' + a.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n';
const recipes = read('recipes.json').map(({ id, meal = 'dinner', ...r }) => ({ id, meal, ...r }));
const ingredients = read('ingredients.json').map(({ id, name, name_sk, section, pantry, contains_tomato }) => ({ id, name, name_sk, section, pantry, contains_tomato }));
const known = new Set(ingredients.map((i) => i.id));
for (const r of recipes) for (const i of r.ingredients) if (!known.has(i.id)) throw new Error(`${r.id}: unknown ingredient ${i.id}`);
writeFileSync('public/data/recipes.json', lines(recipes));
writeFileSync('public/data/ingredients.json', lines(ingredients));
console.log(`${recipes.length} recipes, ${ingredients.length} ingredients`);
