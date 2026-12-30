import { fold } from './logic';
import type { Ingredient, Recipe, RecipeIngredient, Step } from './types';

/* The family's own changes. They live on the device, lie over the published recipe and
   leave by themselves once the published book lists their id in data/applied.json. */

/** The parts of a recipe that can be changed. */
export type Version = Pick<Recipe, 'title' | 'minutes_work' | 'minutes_wait' | 'serves' | 'ingredients' | 'steps'>;
export interface Edit { id: string; at: string; was: Version; now: Version; sent?: string }
export interface Comment { id: string; at: string; text: string; sent?: string }
export type Edits = Record<string, Edit>;
/** Comments by recipe id; the empty id holds wishes for the whole book. */
export type Comments = Record<string, Comment[]>;

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => (b % 36).toString(36)).join('') + Date.now().toString(36).slice(-4);
export const versionOf = ({ title, minutes_work, minutes_wait, serves, ingredients, steps }: Recipe): Version => ({ title, minutes_work, minutes_wait, serves, ingredients, steps });
const same = (was: Version, now: Version) => changes({ was, now }).length === 0;

export const withEdits = (recipes: Recipe[], edits: Edits): Recipe[] => recipes.map((r) => (edits[r.id] ? { ...r, ...edits[r.id].now, edited: edits[r.id].id } : r));
/** The published recipe is no longer the one that was edited. */
export const outdated = (r: Recipe, e: Edit) => !same(versionOf(r), e.was);

/** Drops what the published book has taken over. */
export function settle(edits: Edits, comments: Comments, applied: ReadonlySet<string>): { edits: Edits; comments: Comments } {
  return {
    edits: Object.fromEntries(Object.entries(edits).filter(([, e]) => !applied.has(e.id))),
    comments: Object.fromEntries(Object.entries(comments).map(([k, l]) => [k, l.filter((c) => !applied.has(c.id))] as const).filter(([, l]) => l.length)),
  };
}

/* ---------- reading what was typed ---------- */

const halves: Record<string, string> = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3' };
const tidy = (s: string) => s.replace(/(\d)?\s*([½¼¾⅓⅔])/g, (_, d, h) => (d ? `${d} ` : '') + halves[h]).replace(/(\d),(\d)/g, '$1.$2').replace(/\s+/g, ' ').trim();
const number = (s: string) => s.split(' ').reduce((n, p) => { const [a, b] = p.split('/'); return n + (b ? +a / +b : +a); }, 0);
const plain = (s: string) => fold(s).replace(/\([^)]*\)?/g, '').split(',')[0].trim();
const stem = (s: string) => plain(s).split(' ').map((w) => w.replace(/(oes|es|s)$/, (e) => (e === 'oes' ? 'o' : e === 'es' && !/[sxz]h?es$|ches$/.test(w) ? 'e' : ''))).join(' ');

/** Finds the known ingredient that a typed name means, if there is one. */
export function findIngredient(name: string, known: Iterable<Ingredient>): Ingredient | undefined {
  const w = stem(name);
  if (!w) return undefined;
  const all = [...known];
  return all.find((i) => stem(i.name) === w || (i.name_sk && plain(i.name_sk) === plain(name))) ?? all.filter((i) => ` ${w} `.includes(` ${stem(i.name)} `)).sort((a, b) => b.name.length - a.name.length)[0];
}

/** Turns a typed line such as "400 g carrots (peeled)" into an ingredient. `old` is the line it replaces. */
export function readIngredient(typed: string, old: RecipeIngredient | null, known: Iterable<Ingredient>): RecipeIngredient | null {
  if (old && typed.trim() === old.text) return old;
  let text = tidy(typed);
  if (!text) return null;
  text = text.replace(/^([\d./]+(?: \d+\/\d+)?) ?(kg|l|dl|cl)\b/i, (_, n, u: string) => { const f = { kg: [1000, 'g'], l: [1000, 'ml'], dl: [100, 'ml'], cl: [10, 'ml'] }[u.toLowerCase()]!; return `${+(number(n) * +f[0]).toFixed(1)} ${f[1]}`; }).replace(/^([\d.]+)(g|ml)\b/, '$1 $2');
  const optional = /, optional$/.test(text);
  const m = text.match(/^([\d./]+(?: \d+\/\d+)?) ?(?:(g|ml|tbsp|tsp) )?(.*)$/);
  const qty = m && Number.isFinite(number(m[1])) ? number(m[1]) : null, unit = m ? m[2] ?? 'piece' : old?.unit ?? 'piece';
  const name = (m ? m[3] : text).replace(/, optional$/, '').replace(/\s*\([^)]*\)$/, '').trim();
  const oldName = old?.text.replace(/^[\d./]+(?: \d+\/\d+)? ?(?:(?:g|ml|tbsp|tsp) )?/, '').replace(/, optional$/, '').replace(/\s*\([^)]*\)$/, '').trim();
  const kept = old && oldName !== undefined && stem(oldName) === stem(name) ? old : null, found = kept ? null : findIngredient(name, known);
  const grams = unit === 'g' || unit === 'ml' ? qty : kept && kept.grams && kept.qty && qty && kept.unit === unit ? Math.round((kept.grams / kept.qty) * qty) : qty && (unit === 'tbsp' || unit === 'tsp') ? Math.round(qty * (unit === 'tbsp' ? 15 : 5)) : null;
  return {
    id: kept?.id ?? found?.id ?? `own-${stem(name).replace(/[^a-z0-9]+/g, '-')}`, name: kept?.name ?? found?.name ?? (name ? name[0].toUpperCase() + name.slice(1) : text),
    qty, unit, note: text.match(/\(([^)]*)\)/)?.[1] ?? null, optional, pantry: kept?.pantry ?? found?.pantry ?? false, group: old?.group ?? null, grams, text,
  };
}

/** Which ingredients a step talks about. */
export const usedIn = (text: string, list: RecipeIngredient[]) => { const t = ` ${stem(text.replace(/[^\p{L}\s]/gu, ' '))} `; return list.filter((i) => { const w = stem(i.name).split(' '); return t.includes(` ${w.join(' ')} `) || t.includes(` ${w.at(-1)} `); }).map((i) => i.id); };

/* ---------- what the edit page holds ---------- */

export interface DraftLine { key: string; typed: string; old: RecipeIngredient | null }
export interface DraftStep { key: string; title: string; text: string; timer: string; old: Step | null }
export interface Draft { recipe: string; title: string; work: string; wait: string; serves: string; lines: DraftLine[]; steps: DraftStep[] }
export const draftOf = (r: Recipe): Draft => ({
  recipe: r.id, title: r.title, work: `${r.minutes_work}`, wait: `${r.minutes_wait}`, serves: `${r.serves}`,
  lines: r.ingredients.map((i) => ({ key: newId(), typed: i.text, old: i })),
  steps: r.steps.map((s) => ({ key: newId(), title: s.title, text: s.text, timer: s.timer_min ? `${s.timer_min}` : '', old: s })),
});
const count = (s: string, fallback: number, least = 0) => { if (s.trim() === `${fallback}`) return fallback; const n = Math.round(parseFloat(s.replace(',', '.'))); return Number.isFinite(n) && n >= least ? n : fallback; };

/** The recipe as typed; empty lines are left out. */
export function finish(d: Draft, r: Recipe, known: Iterable<Ingredient>): Version {
  const all = [...known], ingredients = d.lines.map((l) => readIngredient(l.typed, l.old, all)).filter((i) => i !== null);
  const steps = d.steps.filter((s) => s.text.trim()).map((s): Step => {
    const text = s.text.trim(), title = s.title.trim() || text.split(/[.,:;]/)[0].split(' ').slice(0, 5).join(' '), timer_min = count(s.timer, 0) || null;
    const uses = s.old && s.old.text === text ? s.old.uses : [...new Set([...(s.old?.uses ?? []), ...usedIn(text, ingredients)])].filter((id) => ingredients.some((i) => i.id === id));
    return { title, text, uses, timer_min, meanwhile: s.old?.meanwhile ?? false, picture: s.old?.picture ?? 'plate' };
  });
  return { title: d.title.trim() || r.title, minutes_work: count(d.work, r.minutes_work), minutes_wait: count(d.wait, r.minutes_wait), serves: count(d.serves, r.serves, 1), ingredients: ingredients.length ? ingredients : r.ingredients, steps: steps.length ? steps : r.steps };
}

/** Saves a version over the published recipe `r`; going back to the published text removes the edit. */
export function saveEdit(edits: Edits, r: Recipe, now: Version, at: string): Edits {
  const { [r.id]: old, ...rest } = edits;
  if (same(now, versionOf(r))) return rest;
  if (old && same(now, old.now)) return edits;
  return { ...rest, [r.id]: { id: newId(), at, was: versionOf(r), now } };
}

/* ---------- showing and sending ---------- */

export interface Change { what: string; was: string | null; now: string | null }
/** Lines that differ, in order; a changed line keeps its old and new text together. */
export function compare(was: string[], now: string[]): [string | null, string | null][] {
  const n = was.length, m = now.length, len = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i][j] = was[i] === now[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
  const out: [string | null, string | null][] = [];
  let gone: string[] = [], came: string[] = [], i = 0, j = 0;
  const flush = () => { for (let k = 0; k < Math.max(gone.length, came.length); k++) out.push([gone[k] ?? null, came[k] ?? null]); gone = []; came = []; };
  while (i < n || j < m) {
    if (i < n && j < m && was[i] === now[j]) { flush(); i++; j++; }
    else if (j >= m || (i < n && len[i + 1][j] >= len[i][j + 1])) gone.push(was[i++]);
    else came.push(now[j++]);
  }
  flush();
  return out;
}
const stepText = (s: Step) => `${s.title}: ${s.text}${s.timer_min ? ` [timer ${s.timer_min} min]` : ''}`;
export function changes(e: Pick<Edit, 'was' | 'now'>): Change[] {
  const { was, now } = e, one = (what: string, a: string, b: string): Change[] => (a === b ? [] : [{ what, was: a, now: b }]);
  const time = (v: Version) => `${v.minutes_work} min work, ${v.minutes_wait} min waiting`;
  return [
    ...one('Name', was.title, now.title), ...one('Time', time(was), time(now)), ...one('Portions', `${was.serves}`, `${now.serves}`),
    ...compare(was.ingredients.map((i) => i.text), now.ingredients.map((i) => i.text)).map(([a, b]) => ({ what: 'Ingredient', was: a, now: b })),
    ...compare(was.steps.map(stepText), now.steps.map(stepText)).map(([a, b]) => ({ what: 'Step', was: a, now: b })),
  ];
}

/** Everything as plain text for the chat. The ids let the next version of the book drop what it has taken over. */
export function changesText(recipes: ReadonlyMap<string, Recipe>, edits: Edits, comments: Comments): string {
  const ids = [...new Set([...Object.keys(edits), ...Object.keys(comments)])].filter((id) => edits[id] || comments[id]?.length).sort();
  const quote = (s: string) => s.replace(/\s*\n\s*/g, ' / ');
  return ['Please put these changes into our cookbook.', ...ids.map((id) => [
    id ? `## ${recipes.get(id)?.title ?? edits[id]?.was.title ?? id} (${id})` : '## Whole cookbook',
    ...(edits[id] ? [`Edit ${edits[id].id}`, ...changes(edits[id]).map((c) => c.was === null ? `- ${c.what} added: ${quote(c.now!)}` : c.now === null ? `- ${c.what} removed: ${quote(c.was)}` : `- ${c.what} was: ${quote(c.was)}\n  now: ${quote(c.now)}`)] : []),
    ...(comments[id] ?? []).map((c) => `Comment ${c.id}: ${quote(c.text)}`),
  ].join('\n'))].join('\n\n');
}
