import { useState } from 'preact/hooks';
import { fold, groups, groupsFor, ideaFor, inGroup, levelLabel, levels, noFilters, sortLabel, type Filters, type Sort } from '../logic';
import { Card, Dish, Empty, Grid, Health, Icon, MealSwitch, Sheet, timeText } from '../parts';
import { activeCount, book, byId, clearFilters, favourites, filters, go, ideaTurn, guide, ingredients, meal, mealNoun, noun, planned, recipes, results, setFilters, sort, swapExtra, today, unsent } from '../store';
import type { Meal, Season } from '../types';

export function Home() {
  const m = meal.value, set = byId.value.get(planned[m].value[today.value]?.id ?? '');
  const idea = set ?? ideaFor(recipes.value, new Date(), ideaTurn.value, m);
  return (
    <main>
      <header class="wrap top">
        <div class="title-row"><h1>{m === 'baking' ? 'What shall we bake?' : `What’s for ${m}?`}</h1><button class="round only-phone" aria-label="Settings" onClick={() => go('settings')}><Icon name="settings" /></button></div>
        <MealSwitch />
        <form class="searchbar" role="search" onSubmit={(e) => { e.preventDefault(); go('all'); }}>
          <Icon name="search" />
          <input id="home-search" type="search" placeholder="Dish or ingredient" aria-label="Search dishes and ingredients" enterkeyhint="search"
            onInput={(e) => { const text = e.currentTarget.value; filters.value = { ...noFilters, text }; if (text.length > 1) go('all'); }} />
        </form>
      </header>
      {idea && <section class="idea" aria-label={m === 'dinner' ? 'Tonight' : 'Today'}>
        <div class="wrap">
          <div class="txt">
            <p>{set ? 'Planned' : 'An idea'} for {{ dinner: 'tonight', breakfast: 'the morning', baking: 'the weekend' }[m]}</p>
            <h2><a href={`#${idea.id}`}>{idea.title}</a></h2>
            <span class="tags"><Health r={idea} /><span class="pill">{timeText(idea)}</span></span>
            <div class="row"><button class="solid" onClick={() => go(idea.id)}>See the recipe</button>{set ? <button class="line" onClick={() => go('plan')}><Icon name="plan" />See the plan</button> : <button class="line" onClick={() => ideaTurn.value++}><Icon name="shuffle" />Another idea</button>}</div>
          </div>
          <Dish r={idea} />
        </div>
      </section>}
      {unsent.value > 0 && <a class="wrap strip" href="#changes"><span><b>{unsent.value === 1 ? 'One change' : `${unsent.value} changes`} to send</b> Your edits and comments are ready for the cookbook.</span><Icon name="forward" /></a>}
      {guide.value && m !== 'baking' && <a class="wrap strip" href="#healthy"><span><b>Eating well</b> What makes a good {m}, side by side, and a balanced week.</span><Icon name="forward" /></a>}
      {groupsFor(m, recipes.value).map((g) => { const list = inGroup(g, recipes.value); return (
        <section class="shelf" key={g.id} aria-labelledby={`g-${g.id}`}>
          <div class="wrap shelf-head"><div><h2 id={`g-${g.id}`}>{g.title}</h2><p>{g.line}</p></div><a class="more" href={`#group-${g.id}`}>All {list.length}</a></div>
          <div class="rail" tabIndex={0} aria-label={g.title}>{list.slice(0, 10).map((r) => <Card key={r.id} r={r} />)}</div>
        </section>); })}
      <p class="wrap small">{m === 'baking' ? 'These are the family’s own tested baking recipes. Nutrition values are estimates.' : 'Nutrition and health ratings are estimates from typical food values. Recipes from the family’s own book are tested, most others have not been test-cooked yet.'} The drawings stand in for photos.</p>
    </main>
  );
}

export function GroupView({ id }: { id: string }) {
  const g = groups.find((x) => x.id === id);
  if (!g) return <Empty title="This group doesn’t exist"><button class="solid" onClick={() => go('home')}>Back to the start</button></Empty>;
  const list = inGroup(g, recipes.value);
  return <main><header class="wrap top"><h1>{g.title}</h1><p class="lead">{g.line}, {noun(list.length, g.meal ?? 'dinner')}</p></header><Grid list={list} /></main>;
}

export function Saved() {
  const list = favourites.value.map((id) => byId.value.get(id)).filter((r) => r !== undefined);
  return <main><header class="wrap top"><h1>Favourites</h1><p class="lead">{list.length ? 'Saved on this device.' : ''}</p></header>
    {list.length ? <Grid list={list} /> : <Empty title="Nothing here yet"><p>Tap the heart on a recipe to keep it here.</p><button class="solid" onClick={() => go('home')}>Look around</button></Empty>}</main>;
}

const seasons: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const kinds: Record<Meal, [string, string][]> = { dinner: [['pasta', 'Pasta'], ['couscous', 'Couscous'], ['rice', 'Rice'], ['potatoes', 'Potatoes'], ['bread', 'Bread'], ['eggs', 'Eggs'], ['cheese', 'Cheese'], ['meaty', 'Meaty'], ['fish', 'Fish'], ['pulses', 'Beans and lentils'], ['soup', 'Soup'], ['sweet', 'Sweet'], ['asian', 'Asian'], ['casserole', 'Bakes'], ['steamer', 'Steamer'], ['oven', 'Oven'], ['one-pan', 'One pan'], ['bbq', 'Barbecue'], ['no-cook', 'No cooking'], ['childhood', 'From childhood']],
  breakfast: [['bowl', 'Bowl'], ['fruit', 'With fruit'], ['savoury', 'Savoury'], ['sweet', 'Sweet'], ['make-ahead', 'Evening before'], ['weekday', 'Weekday'], ['weekend', 'Weekend']],
  baking: [['cake', 'Cake'], ['biscuits', 'Biscuits'], ['fruit', 'With fruit'], ['chocolate', 'Chocolate'], ['nuts', 'With nuts'], ['no-bake', 'No baking'], ['christmas', 'Christmas'], ['childhood', 'From childhood']] };

type Choice<K extends keyof Filters> = [Filters[K], string];
function Pick<K extends keyof Filters>({ title, k, options }: { title: string; k: K; options: Choice<K>[] }) {
  const v = filters.value[k];
  return <fieldset><legend>{title}</legend><div class="chips">{options.map(([o, label]) =>
    <button type="button" aria-pressed={v === o} onClick={() => setFilters({ [k]: v === o ? noFilters[k] : o })}>{label}</button>)}</div></fieldset>;
}

function IngredientPicker() {
  const [q, setQ] = useState('');
  const f = filters.value, w = fold(q.trim());
  const used = new Set(book.value.flatMap((r) => r.ingredients.map((i) => i.id)));
  const found = w ? [...ingredients.value.values()].filter((i) => used.has(i.id) && fold(`${i.name} ${i.name_sk ?? ''}`).includes(w)).slice(0, 6) : [];
  const put = (id: string, key: 'include' | 'exclude') => {
    setFilters({ include: f.include.filter((x) => x !== id), exclude: f.exclude.filter((x) => x !== id), [key]: [...f[key].filter((x) => x !== id), id] });
    setQ('');
  };
  const drop = (id: string) => setFilters({ include: f.include.filter((x) => x !== id), exclude: f.exclude.filter((x) => x !== id) });
  const name = (id: string) => ingredients.value.get(id)?.name ?? id;
  return (
    <fieldset><legend>Ingredients</legend>
      <div class="searchbar small-bar"><Icon name="search" /><input id="ingredient-search" type="search" value={q} placeholder="Courgette, rice, bacon" aria-label="Find an ingredient" onInput={(e) => setQ(e.currentTarget.value)} /></div>
      {w && <ul class="found">{found.map((i) => <li><span>{i.name}</span><button type="button" onClick={() => put(i.id, 'include')}>With</button><button type="button" onClick={() => put(i.id, 'exclude')}>Without</button></li>)}{!found.length && <li><span>No ingredient called “{q}”</span></li>}</ul>}
      {f.include.length + f.exclude.length > 0 && <div class="chips picked">
        {f.include.map((id) => <button type="button" aria-pressed="true" onClick={() => drop(id)}>With {name(id)}<Icon name="close" /></button>)}
        {f.exclude.map((id) => <button type="button" aria-pressed="true" class="not" onClick={() => drop(id)}>Without {name(id)}<Icon name="close" /></button>)}
      </div>}
    </fieldset>
  );
}

function FilterSheet({ open, close }: { open: boolean; close: () => void }) {
  const f = filters.value, n = results.value.length;
  return (
    <Sheet open={open} onClose={close} title="Filters" foot={<><button class="line" onClick={clearFilters} disabled={!activeCount.value}>Clear all</button><button class="solid" onClick={close}>{n ? `Show ${noun(n)}` : 'Nothing fits, change something'}</button></>}>
      <Pick title="Ready in" k="maxTotal" options={[[15, '15 min'], [20, '20 min'], [30, '30 min'], [45, '45 min']]} />
      <Pick title="Work for you" k="maxWork" options={[[10, 'Up to 10 min'], [15, 'Up to 15 min'], [20, 'Up to 20 min']]} />
      {meal.value === 'dinner' && <fieldset><legend>Tomatoes</legend><div class="chips">
        <button type="button" aria-pressed={f.noTomato && !f.tomatoSwaps} onClick={() => setFilters({ noTomato: !(f.noTomato && !f.tomatoSwaps), tomatoSwaps: false })}>No tomatoes</button>
        <button type="button" aria-pressed={f.noTomato && f.tomatoSwaps} onClick={() => setFilters({ noTomato: !(f.noTomato && f.tomatoSwaps), tomatoSwaps: true })}>None, or easy to swap</button>
      </div></fieldset>}
      <IngredientPicker />
      <fieldset><legend>Kind of {mealNoun[meal.value]}</legend><div class="chips">{kinds[meal.value].filter(([t]) => book.value.some((r) => r.tags.includes(t))).map(([t, l]) => <button type="button" aria-pressed={f.tags.includes(t)} onClick={() => setFilters({ tags: f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t] })}>{l}</button>)}</div></fieldset>
      <Pick title="Season" k="season" options={seasons.map((s) => [s, cap(s)])} />
      <Pick title="Meat-free" k="diet" options={[['vegetarian', 'Vegetarian'], ['vegan', 'Vegan']]} />
      {meal.value !== 'baking' && <Pick title="Health rating" k="health" options={[['winner', 'Healthy winners'], ...levels.slice(0, 3).map((l): Choice<'health'> => [l, l === 'very-good' ? levelLabel[l] : `${levelLabel[l]} or better`])]} />}
      <Pick title="Calories per adult" k="maxKcal" options={[[450, 'Up to 450'], [550, 'Up to 550'], [650, 'Up to 650']]} />
      <Pick title="Difficulty" k="difficulty" options={[[1, 'Easy only'], [2, 'Easy or medium']]} />
      <Pick title="Mess" k="mess" options={[[1, 'Hardly any'], [2, 'Some is fine']]} />
    </Sheet>
  );
}

export function Find() {
  const [open, setOpen] = useState(false);
  const f = filters.value, list = results.value;
  const chip = (label: string, on: boolean, set: Partial<Filters>) => <button aria-pressed={on} onClick={() => setFilters(set)}>{label}</button>;
  return (
    <main>
      <header class="wrap top findbar">
        <h1 class="sr">Find a {mealNoun[meal.value]}</h1>
        <MealSwitch />
        <div class="searchbar"><Icon name="search" /><input id="find-search" type="search" value={f.text} placeholder="Dish or ingredient" aria-label="Search dishes and ingredients" ref={(el) => { if (el && f.text && document.activeElement === document.body) el.focus(); }} onInput={(e) => setFilters({ text: e.currentTarget.value })} />
          <button class="filterbtn" onClick={() => setOpen(true)}><Icon name="filter" />Filters{activeCount.value > 0 && <b>{activeCount.value}</b>}</button></div>
        <div class="chips slide">
          {chip('15 minutes', f.maxTotal === 15, { maxTotal: f.maxTotal === 15 ? null : 15 })}
          {meal.value === 'dinner' && chip('No tomatoes', f.noTomato, { noTomato: !f.noTomato, tomatoSwaps: false })}
          {chip('Vegetarian', f.diet === 'vegetarian', { diet: f.diet === 'vegetarian' ? null : 'vegetarian' })}
          {meal.value !== 'baking' && chip('Healthy winners', f.health === 'winner', { health: f.health === 'winner' ? null : 'winner' })}
          {{ dinner: ['pasta', 'fish', 'asian', 'casserole', 'steamer', 'couscous', 'sweet'], breakfast: ['bowl', 'fruit', 'savoury', 'weekend'], baking: ['cake', 'biscuits', 'fruit', 'chocolate', 'nuts', 'no-bake'] }[meal.value].filter((t) => book.value.some((r) => r.tags.includes(t))).map((t) => chip(t === 'casserole' ? 'Bakes' : t === 'no-bake' ? 'No baking' : cap(t), f.tags.includes(t), { tags: f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t] }))}
        </div>
        <div class="count"><p aria-live="polite"><b>{list.length}</b> {noun(list.length).replace(/^\d+ /, '')}</p>
          {activeCount.value > 0 && <button class="link" onClick={clearFilters}>Clear filters</button>}
          <label><span class="sr">Sort</span><select id="sort" value={sort.value} onChange={(e) => { sort.value = e.currentTarget.value as Sort; }}>{Object.entries(sortLabel).filter(([k]) => k !== 'healthy' || meal.value !== 'baking').map(([k, l]) => <option value={k}>{l}</option>)}</select></label></div>
        {swapExtra.value > 0 && <button class="note" onClick={() => setFilters({ tomatoSwaps: true })}>Show {swapExtra.value} more with a tomato swap or a white portion</button>}
      </header>
      {list.length ? <Grid list={list} /> : <Empty title="Nothing fits all of that"><p>Take away a filter or search for something shorter.</p><button class="solid" onClick={() => { filters.value = noFilters; }}>Start again</button></Empty>}
      <FilterSheet open={open} close={() => setOpen(false)} />
    </main>
  );
}
