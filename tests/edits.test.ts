import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as E from '../src/edits';
import type { Ingredient, Recipe } from '../src/types';

const recipes = JSON.parse(readFileSync('public/data/recipes.json', 'utf8')) as Recipe[];
const known = JSON.parse(readFileSync('public/data/ingredients.json', 'utf8')) as Ingredient[];
const get = (id: string) => recipes.find((r) => r.id === id)!;
const rosti = get('roesti-bacon-egg'), at = '2026-12-30T07:00:00Z';
const edit = (change: (d: E.Draft) => void, r = rosti) => { const d = E.draftOf(r); change(d); return E.finish(d, r, known); };

describe('editing a recipe', () => {
  it('leaves every recipe exactly as it was when nothing is typed', () => {
    for (const r of recipes) expect(E.saveEdit({}, r, edit(() => {}, r), at), r.id).toEqual({});
  });
  it('reads typed amounts', () => {
    const read = (s: string, old = null as Recipe['ingredients'][number] | null) => { const i = E.readIngredient(s, old, known)!; return [i.id, i.qty, i.unit, i.grams]; };
    expect(read('1,5 kg potatoes')).toEqual(['potato', 1500, 'g', 1500]);
    expect(read('2 ½ dl milk')).toEqual(['milk', 250, 'ml', 250]);
    expect(read('½ cucumber', get('weisswurst').ingredients.find((i) => i.id === 'cucumber')!)).toEqual(['cucumber', 0.5, 'piece', 175]);
    expect(read('8 eggs', rosti.ingredients.find((i) => i.id === 'egg')!)).toEqual(['egg', 8, 'piece', 440]);
    expect(read('200g carrots')).toEqual(['carrot', 200, 'g', 200]);
    expect(read('2 tbsp dragon sauce')).toEqual(['own-dragon-sauce', 2, 'tbsp', 30]);
    expect(E.readIngredient('  ', null, known)).toBeNull();
  });
  it('shows the edit over the published recipe and names what changed', () => {
    const now = edit((d) => { d.steps[0].text = 'Oven on 7.'; d.steps[0].timer = '7'; d.lines.splice(1, 1); d.lines.push({ key: 'x', typed: '1 onion', old: null }); d.work = '15'; });
    const edits = E.saveEdit({}, rosti, now, at), shown = E.withEdits(recipes, edits).find((r) => r.id === rosti.id)!;
    expect(shown.edited).toBe(edits[rosti.id].id); expect(shown.steps[0].timer_min).toBe(7); expect(shown.health).toEqual(rosti.health);
    expect(E.changes(edits[rosti.id]).map((c) => [c.what, c.was === null, c.now === null])).toEqual([['Time', false, false], ['Ingredient', false, true], ['Ingredient', true, false], ['Step', false, false]]);
    const text = E.changesText(new Map(recipes.map((r) => [r.id, r])), edits, { [rosti.id]: [{ id: 'c1', at, text: 'Good\nwith salad' }], '': [{ id: 'c2', at, text: 'More fish' }] });
    expect(text).toContain(`(${rosti.id})`); expect(text).toContain(`Edit ${edits[rosti.id].id}`); expect(text).toContain('Comment c1: Good / with salad'); expect(text).toContain('## Whole cookbook\nComment c2: More fish');
  });
  it('keeps the first published text through several edits, and going back removes the edit', () => {
    const one = E.saveEdit({}, rosti, edit((d) => { d.title = 'A'; }), at), two = E.saveEdit(one, rosti, edit((d) => { d.title = 'B'; }), at);
    expect(two[rosti.id].was.title).toBe(rosti.title); expect(two[rosti.id].id).not.toBe(one[rosti.id].id);
    expect(E.saveEdit(two, rosti, E.versionOf(rosti), at)).toEqual({});
  });
  it('lets go only of what the book has taken over', () => {
    const edits = E.saveEdit({}, rosti, edit((d) => { d.title = 'A'; }), at), comments = { x: [{ id: 'c1', at, text: '1' }, { id: 'c2', at, text: '2' }], y: [{ id: 'c3', at, text: '3' }] };
    expect(E.settle(edits, comments, new Set())).toEqual({ edits, comments });
    expect(E.settle(edits, comments, new Set([edits[rosti.id].id, 'c1', 'c3']))).toEqual({ edits: {}, comments: { x: [comments.x[1]] } });
    expect(E.outdated({ ...rosti, title: 'New' }, edits[rosti.id])).toBe(true); expect(E.outdated(rosti, edits[rosti.id])).toBe(false);
  });
});
