import { useState } from 'preact/hooks';
import { fold, isFor, mix, seasonOf } from '../logic';
import { copy, Dish, Empty, Health, Icon, Portions, Sheet, timeText } from '../parts';
import { addDays, dayDate, dayName, daysFrom, fillWeek, fromKey, isWeekend, leftovers, listText, repeat, sections, suggest, type Item, type Plan } from '../planning';
import { buyAnyway, byId, changePlans, favourites, flip, go, inBasket, meal, mealNoun, noun, ownItems, planBefore, planned, plans, portions, recipes, setPlanned, shopping, shoppingDone, today, undoPlans } from '../store';
import type { Meal, Recipe } from '../types';

const Tabs = ({ at }: { at: 'plan' | 'shopping' }) => {
  const n = shopping.value.buy.length + ownItems.value.length;
  return <div class="wrap"><div class="tabs plan-tabs"><button aria-pressed={at === 'plan'} onClick={() => go('plan')}>Meals</button><button aria-pressed={at === 'shopping'} onClick={() => go('shopping')}>Shopping{n > 0 && ` (${n})`}</button></div></div>;
};
const servesOf = (r: Recipe) => portions.value[r.id] ?? r.serves;

interface Slot { day: string; meal: Meal }
const when = (m: Meal) => ({ dinner: 'evening', breakfast: 'morning', baking: 'day' }[m]);

function PickSheet({ slot, close }: { slot: Slot | null; close: () => void }) {
  const [q, setQ] = useState('');
  const words = fold(q).split(/\s+/).filter(Boolean), season = seasonOf(fromKey(slot?.day ?? today.value));
  const all = recipes.value.filter((r) => slot && isFor(r, slot.meal));
  const liked = favourites.value.map((id) => all.find((r) => r.id === id)).filter((r) => r !== undefined);
  const rest = mix(all.filter((r) => !favourites.value.includes(r.id)));
  const list = [...liked, ...rest.filter((r) => r.seasons.includes(season)), ...rest.filter((r) => !r.seasons.includes(season))]
    .filter((r) => { const t = fold(`${r.title} ${r.subtitle ?? ''} ${r.category} ${r.ingredients.map((i) => i.name).join(' ')}`); return words.every((w) => t.includes(w)); });
  const shut = () => { setQ(''); close(); };
  return (
    <Sheet open={slot !== null} onClose={shut} title={slot ? `${dayName(slot.day, today.value)}, ${slot.meal}` : ''}>
      <div class="searchbar small-bar"><Icon name="search" /><input id="plan-search" type="search" value={q} placeholder="Dish or ingredient" aria-label="Search dishes and ingredients" onInput={(e) => setQ(e.currentTarget.value)} /></div>
      <ul class="rows">{list.map((r) => <li key={r.id}><button class="row" onClick={() => { setPlanned(slot!.meal, slot!.day, { id: r.id, serves: servesOf(r) }); shut(); }}><span class="plate"><Dish r={r} lazy /></span><span><b>{r.title}</b><small>{timeText(r)}</small></span>{favourites.value.includes(r.id) && <Icon name="heart" fill />}</button></li>)}</ul>
      {!list.length && <p>No {slot?.meal} fits “{q}”.</p>}
    </Sheet>
  );
}

function MealSlot({ day: k, meal, choose, days }: Slot & { choose: () => void; days: string[] }) {
  const [turn, setTurn] = useState(1);
  const plan = plans[meal].value, d = plan[k], r = byId.value.get(d?.id ?? ''), left = leftovers(plan, k, byId.value);
  const other = () => { const { [k]: _, ...rest } = plan, s = suggest(recipes.value, rest, k, turn, meal); setTurn(turn + 1); if (s) setPlanned(meal, k, { id: s.id, serves: servesOf(s) }); };
  if (!r) return <div class="day-empty"><p>{left ? `Still some ${left.title}` : `No ${meal} yet`}</p><button class="link" aria-label={`Choose a ${meal}`} onClick={choose}>Choose</button><button class="link" aria-label={`Suggest a ${meal}`} onClick={other}>Suggest one</button></div>;
  return (
    <div class="slot">
      <a class="dinner" href={`#${r.id}`}><span class="plate"><Dish r={r} lazy /></span><span><h3>{r.title}</h3><span class="tags"><Health r={r} /><span class="pill">{timeText(r)}</span></span></span></a>
      <div class="day-tools"><Portions n={d.serves} batch={r.meal === 'baking' ? r.serves : undefined} set={(serves) => setPlanned(meal, k, { ...d, serves })} />
        <button class="round" aria-label={`Another ${meal} instead of ${r.title}`} onClick={other}><Icon name="shuffle" /></button>
        <button class="round" aria-label={`Remove ${r.title}`} onClick={() => setPlanned(meal, k, null)}><Icon name="close" /></button></div>
      {meal === 'breakfast' && !isWeekend(k) && days.some((x) => !isWeekend(x) && plan[x]?.id !== r.id) && <button class="link" onClick={() => changePlans({ breakfast: repeat(plan, days, d) })}>Same on all weekdays</button>}
    </div>
  );
}

export function PlanView() {
  const [week, setWeek] = useState(0);
  const [slot, setSlot] = useState<Slot | null>(null);
  const meals: Meal[] = recipes.value.some((r) => r.meal === 'breakfast') ? ['breakfast', 'dinner'] : ['dinner'];
  const days = daysFrom(addDays(today.value, week * 7), 7), any = days.some((k) => [...meals, 'baking' as const].some((m) => plans[m].value[k]));
  const fill = (m: Meal) => changePlans({ [m]: fillWeek(recipes.value, plans[m].value, days, byId.value, m) });
  const without = (p: Plan) => Object.fromEntries(Object.entries(p).filter(([k]) => !days.includes(k)));
  return (
    <main>
      <header class="wrap top"><h1>Meal plan</h1></header>
      <Tabs at="plan" />
      <div class="wrap">
        <div class="week"><button class="round" aria-label="Earlier days" disabled={!week} onClick={() => setWeek(week - 1)}><Icon name="back" /></button><p aria-live="polite">{dayDate(days[0])} to {dayDate(days[6])}</p><button class="round" aria-label="Later days" onClick={() => setWeek(week + 1)}><Icon name="forward" /></button></div>
        <div class="plan-foot">{meals.map((m) => <button class="line" onClick={() => fill(m)}>Fill weekday {m}s</button>)}
          {planBefore.value ? <button class="link" onClick={undoPlans}>Undo</button> : any && <button class="link" onClick={() => changePlans({ dinner: without(plans.dinner.value), breakfast: without(plans.breakfast.value), baking: without(plans.baking.value) })}>Clear these days</button>}</div>
        <ul class="days">{days.map((k) => <li key={k}><h2>{dayName(k, today.value)} <span>{dayDate(k)}</span></h2>{meals.map((m) => <MealSlot key={m} day={k} meal={m} days={days} choose={() => setSlot({ day: k, meal: m })} />)}{plans.baking.value[k] && <MealSlot day={k} meal="baking" days={days} choose={() => setSlot({ day: k, meal: 'baking' })} />}</li>)}</ul>
      </div>
      <PickSheet slot={slot} close={() => setSlot(null)} />
    </main>
  );
}

/** "Plan this dinner" on a recipe, with the next two weeks to choose from. */
export function PlanButton({ r, serves }: { r: Recipe; serves: number }) {
  const [open, setOpen] = useState(false);
  const [chosen, choose] = useState<Meal>();
  const both = r.also ? [r.meal, r.also.meal] : [r.meal];
  const m = chosen ?? (isFor(r, meal.value) ? meal.value : r.meal), plan = planned[m].value;
  const on = both.flatMap((x) => Object.keys(planned[x].value).filter((k) => planned[x].value[k].id === r.id)).sort()[0];
  return <>
    <button class="line" onClick={() => setOpen(true)}><Icon name={on ? 'check' : 'plan'} />{on ? `Planned: ${dayName(on, today.value)}` : both.length > 1 ? 'Plan this dish' : `Plan this ${mealNoun[m]}`}</button>
    <Sheet open={open} onClose={() => setOpen(false)} title={`Which ${when(m)}?`}>
      {both.length > 1 && <div class="chips" role="group" aria-label="Meal">{both.map((x) => <button aria-pressed={x === m} onClick={() => choose(x)}>{x === 'dinner' ? 'Dinner' : x === 'breakfast' ? 'Breakfast' : 'Baking'}</button>)}</div>}
      <ul class="rows">{daysFrom(today.value, 14).map((k) => { const there = byId.value.get(plan[k]?.id ?? ''), same = there?.id === r.id; return (
        <li key={k}><button class="row day-row" onClick={() => { setPlanned(m, k, same ? null : { id: r.id, serves }); if (!same) setOpen(false); }}><span><b>{dayName(k, today.value)}, {dayDate(k)}</b><small>{same ? `This ${mealNoun[m]}, tap to remove` : there ? `Replaces ${there.title}` : 'Free'}</small></span>{same && <Icon name="check" />}</button></li>); })}</ul>
    </Sheet>
  </>;
}

const Tick = ({ id, name, amount, sub }: { id: string; name: string; amount: string; sub: string }) =>
  <li><button class="tick" aria-pressed={inBasket.value.includes(id)} onClick={() => flip(inBasket, id)}><i><Icon name="check" /></i><span>{name}{sub && <small>{sub}</small>}</span><b>{amount}</b></button></li>;
const dishes = (i: Item) => `${i.dishes.slice(0, 2).join(', ')}${i.dishes.length > 2 ? ` and ${i.dishes.length - 2} more` : ''}${i.optional ? ', optional' : ''}`;

export function Shopping() {
  const [said, say] = useState('');
  const { buy, have } = shopping.value, own = ownItems.value;
  const count = (['breakfast', 'dinner', 'baking'] as const).map((m) => [Object.keys(planned[m].value).length, m] as const).filter(([n]) => n > 0);
  const days = [...Object.keys(planned.breakfast.value), ...Object.keys(planned.dinner.value), ...Object.keys(planned.baking.value)].sort(), last = days.at(-1);
  const left = [...buy, ...own.map((o) => ({ ...o, amount: '' }))].filter((i) => !inBasket.value.includes(i.id));
  const got = buy.length + own.length - left.length;
  const add = (e: SubmitEvent) => {
    e.preventDefault();
    const box = (e.currentTarget as HTMLFormElement).elements.namedItem('own') as HTMLInputElement, name = box.value.trim();
    if (name) ownItems.value = [...own, { id: `own-${Date.now()}`, name }];
    box.value = '';
  };
  const share = async () => { try { await navigator.share({ title: 'Shopping list', text: listText(left) }); } catch (e) { if ((e as Error).name !== 'AbortError') say(await copy(listText(left)) ? 'Copied instead, because sharing is blocked here.' : 'Sharing is blocked here.'); } };
  return (
    <main>
      <header class="wrap top"><h1>Shopping list</h1></header>
      <Tabs at="shopping" />
      <div class="wrap"><div class="shop">
        {last && <p class="week">For {count.map(([n, m]) => noun(n, m)).join(' and ')}, {dayDate(days[0])}{last !== days[0] && ` to ${dayDate(last)}`}</p>}
        {left.length > 0 && <div class="shop-bar"><button class="line" onClick={async () => say(await copy(listText(left)) ? 'Copied. Paste it into Notion and each line becomes a tick box.' : 'Copying is blocked here.')}>Copy the list</button>{'share' in navigator && <button class="line" onClick={share}>Share</button>}</div>}
        <p class="small" role="status">{said}</p>
        {sections.map((s) => { const list = buy.filter((i) => i.section === s); return list.length > 0 && <section><h2>{s}</h2><ul>{list.map((i) => <Tick key={i.id} id={i.id} name={i.name} amount={i.amount} sub={dishes(i)} />)}</ul></section>; })}
        {own.length > 0 && <section><h2>Your own things</h2><ul>{own.map((o) => <Tick key={o.id} id={o.id} name={o.name} amount="" sub="" />)}</ul></section>}
        <form class="searchbar own" onSubmit={add}><Icon name="plus" /><input id="own" name="own" placeholder="Add something else" aria-label="Add something else to the list" enterkeyhint="done" autocomplete="off" /><button class="link">Add</button></form>
        {have.length > 0 && <details class="have"><summary>Probably at home already ({have.length})</summary><ul>{have.map((i) => <li key={i.id}><span>{i.name} <small>{i.amount}</small></span><button class="link" onClick={() => flip(buyAnyway, i.id)}>Buy it</button></li>)}</ul></details>}
        {got > 0 && <div class="shop-end"><button class="solid" onClick={shoppingDone}>Shopping done</button><p class="small">{got === 1 ? 'The ticked thing moves' : `The ${got} ticked things move`} to “At home” and leave{got === 1 ? 's' : ''} the list.</p></div>}
        {!days.length && !own.length && <Empty title="Nothing to buy yet"><p>Plan a few meals and the list writes itself.</p><button class="solid" onClick={() => go('plan')}>Plan meals</button></Empty>}
        <div class="shop-end" />
      </div></div>
    </main>
  );
}
