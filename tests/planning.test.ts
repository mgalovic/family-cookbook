import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as P from '../src/planning';
import { totalMinutes } from '../src/logic';
import type { Ingredient, Recipe } from '../src/types';

const recipes: Recipe[] = JSON.parse(readFileSync('public/data/recipes.json', 'utf8'));
const list: Ingredient[] = JSON.parse(readFileSync('public/data/ingredients.json', 'utf8'));
const byId = new Map(recipes.map((r) => [r.id, r])), ingredients = new Map(list.map((i) => [i.id, i]));
const g = (qty: number | null, unit: string, grams: number | null) => ({ qty, unit, grams });

describe('what is at home', () => {
  it('ignores cupboard basics and optional things', () => {
    for (const r of recipes) for (const id of P.needed(r)) expect(ingredients.get(id)!.pantry).toBe(false);
  });
  it('sorts by what is missing and never exceeds the limit', () => {
    const r = byId.get('halloumi-couscous')!, all = P.needed(r);
    expect(P.cookable(recipes, new Set(all)).find((m) => m.r === r)!.missing).toEqual([]);
    const some = P.cookable(recipes, new Set(all.slice(1)));
    expect(some.find((m) => m.r === r)!.missing).toEqual([all[0]]);
    expect(some.every((m, i) => m.missing.length <= 2 && m.used > 0 && (!i || some[i - 1].missing.length <= m.missing.length))).toBe(true);
  });
  it('finds nothing in an empty kitchen, everything in a full one', () => {
    expect(P.cookable(recipes, new Set())).toEqual([]);
    expect(P.cookable(recipes, new Set(ingredients.keys())).length).toBe(recipes.length);
  });
});

describe('days', () => {
  it('counts over months, years and clock changes', () => {
    expect(P.addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(P.addDays('2027-03-27', 2)).toBe('2027-03-29');
    expect(P.daysFrom('2028-02-28', 3)).toEqual(['2028-02-28', '2028-02-29', '2028-03-01']);
  });
  it('names days', () => {
    expect(P.dayName('2026-12-30', '2026-12-29')).toBe('Tomorrow');
    expect(P.dayName('2027-01-01', '2026-12-29')).toBe('Friday');
    expect(P.isWeekend('2027-01-02')).toBe(true);
  });
});

describe('the plan', () => {
  const days = P.daysFrom('2026-12-28', 14);
  it('fills weekdays with different quick dinners and leaves weekends free', () => {
    const plan = P.fillWeek(recipes, {}, days, byId), ids = Object.values(plan).map((d) => d.id);
    expect(Object.keys(plan).some(P.isWeekend)).toBe(false);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(10);
    expect(ids.every((id) => totalMinutes(byId.get(id)!) <= 25)).toBe(true);
    for (const [k, d] of Object.entries(plan)) expect(byId.get(plan[P.addDays(k, 1)]?.id ?? '')?.category).not.toBe(byId.get(d.id)!.category);
  });
  it('keeps what is planned and leaves leftover evenings free', () => {
    const big = recipes.find((r) => r.makes_evenings > 1)!;
    const plan = P.fillWeek(recipes, { '2026-12-28': { id: big.id, serves: 6 } }, days, byId);
    expect(plan['2026-12-28'].id).toBe(big.id);
    expect(plan['2026-12-29']).toBeUndefined();
    expect(P.leftovers(plan, '2026-12-29', byId)).toBe(big);
  });
  it('keeps weekday breakfasts the same, and follows one already chosen', () => {
    const plan = P.fillWeek(recipes, {}, days.slice(0, 7), byId, 'breakfast');
    expect(Object.keys(plan).length).toBe(5);
    expect(new Set(Object.values(plan).map((d) => d.id)).size).toBe(1);
    const r = byId.get(plan['2026-12-28'].id)!;
    expect(r.meal).toBe('breakfast'); expect(r.tags).toContain('weekday'); expect(r.seasons).toContain('winter');
    const chosen = P.fillWeek(recipes, { '2026-12-30': { id: 'chia-mango', serves: 3 } }, days.slice(0, 7), byId, 'breakfast');
    expect(Object.values(chosen).every((d) => d.id === 'chia-mango')).toBe(true);
  });
  it('shows a dish that lasts three mornings on the next two', () => {
    const plan = { '2026-12-28': { id: 'birchermuesli-engadine', serves: 6 } };
    expect([1, 2, 3].map((n) => P.leftovers(plan, P.addDays('2026-12-28', n), byId)?.id)).toEqual(['birchermuesli-engadine', 'birchermuesli-engadine', undefined]);
  });
  it('never suggests a breakfast for the evening', () => {
    expect(Object.values(P.fillWeek(recipes, {}, days, byId)).every((d) => byId.get(d.id)!.meal === 'dinner')).toBe(true);
  });
  it('offers another dinner each turn', () => {
    expect(new Set([0, 1, 2, 3, 4].map((t) => P.suggest(recipes, {}, '2026-12-29', t)!.id)).size).toBe(5);
  });
});

describe('shopping', () => {
  it('adds up amounts', () => {
    expect(P.buyAmount('pasta', [g(350, 'g', 350), g(200, 'g', 200)])).toBe('550 g');
    expect(P.buyAmount('potato', [g(5, 'piece', 750), g(1, 'piece', 150)])).toBe('6');
    expect(P.buyAmount('lemon', [g(0.25, 'piece', 15), g(0.5, 'piece', 30)])).toBe('1');
    expect(P.buyAmount('chickpeas', [g(1, 'piece', 240)])).toBe('1 tin');
    expect(P.buyAmount('salmon', [g(3, 'piece', 375), g(350, 'g', 350)])).toBe('730 g');
    expect(P.buyAmount('milk', [g(1000, 'ml', 1000), g(400, 'ml', 400)])).toBe('1.4 l');
    expect(P.buyAmount('mint', [g(2, 'piece', 10)])).toBe('a bunch');
  });
  it('joins dinners, scales portions and leaves out water', () => {
    const r = byId.get('halloumi-couscous')!;
    const one = P.shoppingItems([{ id: r.id, serves: r.serves }], byId, ingredients);
    const two = P.shoppingItems([{ id: r.id, serves: r.serves }, { id: r.id, serves: r.serves }], byId, ingredients);
    expect(two).toEqual(P.shoppingItems([{ id: r.id, serves: r.serves * 2 }], byId, ingredients));
    expect(one.find((i) => i.id === 'couscous')!.amount).toBe('180 g');
    expect(two.find((i) => i.id === 'couscous')!.amount).toBe('350 g');
    expect(one.some((i) => i.id === 'water')).toBe(false);
  });
  it('knows a section and an amount for everything in the book', () => {
    for (const i of P.shoppingItems(recipes.map((r) => ({ id: r.id, serves: r.serves })), byId, ingredients)) {
      expect(P.sections, i.id).toContain(i.section);
      expect(i.amount, i.id).toMatch(/^\d[\d.]*( [a-z]+)?$|^a bunch$|^a little$/);
    }
  });
  it('writes tick boxes', () => { expect(P.listText([{ name: 'Rice', amount: '225 g' }, { name: 'Candles', amount: '' }])).toBe('- [ ] Rice, 225 g\n- [ ] Candles'); });
});
