import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as L from '../src/logic';
import type { Ingredient, Recipe } from '../src/types';

const recipes: Recipe[] = JSON.parse(readFileSync('public/data/recipes.json', 'utf8'));
const ingredients: Ingredient[] = JSON.parse(readFileSync('public/data/ingredients.json', 'utf8'));
const ix = L.buildIndex(recipes, new Map(ingredients.map((i) => [i.id, i])));
const find = (f: Partial<L.Filters>) => recipes.filter((r) => L.matches(r, { ...L.noFilters, ...f }, ix));
const line = (text: string, more = {}, k = 1) => L.ingredientLine({ id: 'x', name: '', qty: null, unit: '', note: null, optional: false, pantry: false, group: null, grams: null, text, ...more }, k);

describe('amounts', () => {
  it('rounds to what people measure', () => {
    expect(L.formatQty(233, 'g')).toBe('235 g');
    expect(L.formatQty(1.5, 'piece')).toBe('1½');
    expect(L.formatQty(0.1, 'tbsp')).toBe('½ tbsp');
  });
  it('splits and scales ingredient lines', () => {
    expect(line('3 eggs', { qty: 3 }, 2)).toEqual({ amount: '6', name: 'eggs', note: '' });
    expect(line('750 g packet rösti (1 1/2 packs)', { qty: 750 })).toEqual({ amount: '750 g', name: 'packet rösti', note: '1 1/2 packs' });
    expect(line('750 g packet rösti (1 1/2 packs)', { qty: 750 }, 2).note).toBe('');
    expect(line('tinned tuna (2 tins)', {}, 1.5)).toEqual({ amount: '3 tins', name: 'tinned tuna', note: '' });
    expect(line('halloumi (1 pack)', {}, 1.5).amount).toBe('1½ packs');
    expect(L.formatQty(1000, 'ml')).toBe('1 l');
    expect(line('cooked ham (150 to 200 g)', { grams: 180 }).amount).toBe('180 g');
    expect(line('parsley (a small handful)', { qty: 2 })).toEqual({ amount: '', name: 'parsley', note: 'a small handful' });
    expect(line('1/2 lemon', { qty: 0.5 }).amount).toBe('½');
    expect(line('1 garlic clove, optional', { qty: 1, optional: true })).toEqual({ amount: '1', name: 'garlic clove', note: 'optional' });
  });
  it('gives every ingredient in the book a name, and no stray brackets', () => {
    for (const r of recipes) for (const i of r.ingredients) for (const k of [1, 2]) {
      const l = L.ingredientLine(i, k);
      expect(l.name, i.text).toMatch(/\p{L}/u);
      expect(l.amount + l.name, i.text).not.toMatch(/NaN|undefined|^\)/);
    }
  });
  it('scales water in steps but not temperatures', () => {
    expect(L.scaleText('Pour 270 ml water, heat to 200 °C for 5 minutes', 2)).toBe('Pour 540 ml water, heat to 200 °C for 5 minutes');
  });
});

describe('search and filters', () => {
  it('finds without accents, in English and Slovak', () => {
    expect(find({ text: 'privarok' }).length).toBe(3);
    expect(find({ text: 'kuskus' }).length).toBeGreaterThan(5);
    expect(find({ text: 'lentil carrot' }).every((r) => /lentil/i.test(JSON.stringify(r.ingredients)))).toBe(true);
  });
  it('hides tomatoes, and can bring back dishes with a swap', () => {
    const tomato = new Set(ingredients.filter((i) => i.contains_tomato).map((i) => i.id));
    const strict = find({ noTomato: true });
    expect(strict.some((r) => r.ingredients.some((i) => tomato.has(i.id)))).toBe(false);
    const swaps = find({ noTomato: true, tomatoSwaps: true });
    expect(swaps.length).toBeGreaterThan(strict.length);
    expect(swaps.filter((r) => r.tomato !== 'none').every((r) => r.tomato_note)).toBe(true);
  });
  it('combines ingredients to use and to avoid', () => {
    const r = find({ include: ['courgette'], exclude: ['bacon'] });
    expect(r.length).toBeGreaterThan(3);
    expect(r.every((x) => x.ingredients.some((i) => i.id === 'courgette') && !x.ingredients.some((i) => i.id === 'bacon'))).toBe(true);
  });
  it('keeps every recipe when sorting', () => {
    for (const s of Object.keys(L.sortLabel) as L.Sort[]) expect(new Set(L.sortRecipes(recipes, s)).size).toBe(recipes.length);
  });
});

describe('groups and ideas', () => {
  it('fills every group', () => { for (const g of L.groups) expect(recipes.filter(g.test).length, g.id).toBeGreaterThan(1); });
  it('ids never clash with routes', () => {
    const ids = [...recipes.map((r) => r.id)];
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.some((i) => /^(home|all|saved|kitchen|plan|shopping|settings)$|^group-|-cook$/.test(i))).toBe(false);
  });
  it('knows the seasons', () => {
    expect(L.seasonOf(new Date(2026, 11, 29))).toBe('winter');
    expect(L.seasonOf(new Date(2026, 2, 1))).toBe('spring');
    expect(L.seasonOf(new Date(2026, 8, 1))).toBe('autumn');
  });
  it('suggests different dinners in a row', () => {
    const d = new Date(2026, 11, 29);
    expect(new Set([0, 1, 2, 3, 4, 5, 6, 7].map((t) => L.ideaFor(recipes, d, t)!.id)).size).toBe(8);
  });
});
