import { useState } from 'preact/hooks';
import { fold } from '../logic';
import { Card, Icon, MealSwitch, Sheet } from '../parts';
import { cookable, sections, type Match } from '../planning';
import { book, home, homeSet, ingredients, meal, noun, toggleHome } from '../store';
import type { Ingredient } from '../types';

/** Ingredients that recipes really ask for, the most used first. */
function useful(): Ingredient[] {
  const n = new Map<string, number>();
  for (const r of book.value) for (const i of r.ingredients) n.set(i.id, (n.get(i.id) ?? 0) + 1);
  return [...ingredients.value.values()].filter((i) => !i.pantry && n.has(i.id)).sort((a, b) => n.get(b.id)! - n.get(a.id)!);
}
const Chip = ({ i }: { i: Ingredient }) => { const on = homeSet.value.has(i.id); return <button type="button" aria-pressed={on} onClick={() => toggleHome(i.id)}>{i.name}</button>; };

function PickSheet({ open, close, ready }: { open: boolean; close: () => void; ready: number }) {
  const [q, setQ] = useState('');
  const w = fold(q.trim()), all = useful().filter((i) => !w || fold(`${i.name} ${i.name_sk ?? ''}`).includes(w));
  return (
    <Sheet open={open} onClose={() => { setQ(''); close(); }} title="What’s at home?" foot={<><button class="line" disabled={!home.value.length} onClick={() => { home.value = []; }}>Clear all</button><button class="solid" onClick={close}>{ready ? `Show ${noun(ready)}` : 'Done'}</button></>}>
      <div class="searchbar small-bar"><Icon name="search" /><input id="home-pick" type="search" value={q} placeholder="Eggs, courgette, rice" aria-label="Find an ingredient" onInput={(e) => setQ(e.currentTarget.value)} /></div>
      {sections.map((s) => { const list = all.filter((i) => i.section === s); return list.length > 0 && <section class="pick-group"><h3>{s}</h3><div class="chips">{list.map((i) => <Chip key={i.id} i={i} />)}</div></section>; })}
      {!all.length && <p>No ingredient called “{q}”. Oil, flour, spices and other basics are always assumed.</p>}
    </Sheet>
  );
}

function Part({ title, list }: { title: string; list: Match[] }) {
  const [all, setAll] = useState(false);
  if (!list.length) return null;
  const name = (id: string) => ingredients.value.get(id)?.name ?? id;
  return (
    <section class="part wrap"><h2>{title}</h2>
      <div class="cards">{(all ? list : list.slice(0, 8)).map((m) => <Card key={m.r.id} r={m.r} note={m.missing.length ? `Missing: ${m.missing.map(name).join(' and ')}` : undefined} />)}</div>
      {!all && list.length > 8 && <button class="link" onClick={() => setAll(true)}>Show all {list.length}</button>}
    </section>
  );
}

export function Kitchen() {
  const [open, setOpen] = useState(false);
  const found = cookable(book.value, homeSet.value), chosen = home.value.map((id) => ingredients.value.get(id)).filter((i) => i !== undefined);
  const missing = (n: number) => found.filter((m) => m.missing.length === n);
  return (
    <main>
      <header class="wrap top"><h1>What’s at home?</h1>
        <MealSwitch />
        <p class="lead">{chosen.length ? 'Tap something to take it away when it is used up.' : 'Tap what you have and see what you can cook. Oil, flour, spices and other basics are assumed.'}</p>
        <div class="chips">{chosen.length ? chosen.map((i) => <button key={i.id} aria-pressed="true" aria-label={`Remove ${i.name}`} onClick={() => toggleHome(i.id)}>{i.name}<Icon name="close" /></button>) : useful().slice(0, 14).map((i) => <Chip key={i.id} i={i} />)}</div>
        <div><button class="solid" onClick={() => setOpen(true)}><Icon name="plus" />Add ingredients</button></div>
      </header>
      {chosen.length > 0 && <>
        <Part title={meal.value === 'dinner' ? 'Ready to cook' : 'Ready to make'} list={missing(0)} />
        <Part title="One thing missing" list={missing(1)} />
        <Part title="Two things missing" list={missing(2)} />
        {!found.length && <p class="wrap part">Nothing comes close yet. Add a few more things.</p>}
        <div class="part" />
      </>}
      <PickSheet open={open} close={() => setOpen(false)} ready={found.length} />
    </main>
  );
}
