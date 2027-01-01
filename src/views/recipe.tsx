import { useEffect, useRef, useState } from 'preact/hooks';
import { artUrl, stepArt } from '../art';
import { stepGroups, ingredientLine, levelLabel, scaleText } from '../logic';
import { Dish, Heart, Icon, Portions, Sheet, Timers, timeText, Winner, Health } from '../parts';
import { CommentBox, EditedNote } from './edit';
import { PlanButton } from './plan';
import { cookPage, go, goBack, guide, portions, startTimer, ticked, view } from '../store';
import type { Recipe } from '../types';

const servesOf = (r: Recipe) => portions.value[r.id] ?? r.serves;
const scaleOf = (r: Recipe) => servesOf(r) / r.serves;
const difficulty = ['', 'Easy', 'Medium effort', 'Needs attention'];
const mess = ['', 'Hardly any mess', 'Some mess', 'Messy'];

function Ingredients({ r }: { r: Recipe }) {
  const k = scaleOf(r);
  let group: string | null = null;
  return <ul class="ing">{r.ingredients.flatMap((i) => {
    const l = ingredientLine(i, k), key = `${r.id}/${i.id}`, on = !!ticked.value[key];
    const head = i.group && i.group !== group ? [<li class="ing-group">{(group = i.group)}</li>] : [];
    return [...head, <li key={i.id}><button aria-pressed={on} onClick={() => { ticked.value = { ...ticked.value, [key]: !on }; }}><b>{l.amount}</b><span>{l.name}{l.note && <small>{l.note}</small>}</span></button></li>];
  })}</ul>;
}
const setPortions = (r: Recipe) => (n: number) => { portions.value = { ...portions.value, [r.id]: n }; };
const TimerButton = ({ r, i }: { r: Recipe; i: number }) => {
  const s = r.steps[i];
  return s.timer_min ? <button class="timerbtn" onClick={() => startTimer(s.title.replace(/^(either|or) (.)/i, (_, _word, c: string) => c.toUpperCase()), s.timer_min!)}>Start {s.timer_min} min timer</button> : null;
};
const Choice = ({ r, group }: { r: Recipe; group: number[] }) => <>{group.map((i) => <div class="option"><p><b>{r.steps[i].title}: </b>{scaleText(r.steps[i].text, scaleOf(r))}</p><TimerButton r={r} i={i} /></div>)}</>;
const Method = ({ r }: { r: Recipe }) => <ol class="steps">{stepGroups(r.steps).map((g) => { const s = r.steps[g[0]]; return (
  <li><div>{g.length > 1 ? <><p class="choose">Choose one</p><Choice r={r} group={g} /></> : <><p>{s.meanwhile && <b>Meanwhile: </b>}{scaleText(s.text, scaleOf(r))}</p><TimerButton r={r} i={g[0]} /></>}</div></li>); })}</ol>;
const Notes = ({ r }: { r: Recipe }) => (
  <div class="notes">
    {r.tomato_note && <p class="tomato"><b>{r.tomato === 'split' ? 'White portion' : 'Without tomatoes'}</b>{r.tomato_note}</p>}
    {r.swaps.length > 0 && <div><b>Swaps</b><ul>{r.swaps.map((s) => <li>{scaleText(s, 1)}</li>)}</ul></div>}
    {r.steamer && <div class="steamer"><b>In the steamer</b>{r.steamer.note && <p>{r.steamer.note}</p>}<ul>{r.steamer.items.map((i) => <li><span>{i.what}</span><b>{i.temp_c} °C</b><b>{i.minutes} min</b></li>)}</ul></div>}
    <CommentBox id={r.id} label="Your comments" />
    <div><button class="line" onClick={() => go(`${r.id}-edit`)}><Icon name="edit" />Edit recipe</button></div>
    <p class="small">{r.source}. {r.tested ? '' : 'Not test-cooked yet, so check times and amounts as you go.'}</p>
  </div>
);

const partNames: [string, string, number][] = [['vegetables', 'Vegetables and fruit', 25], ['nutri_score', 'Nutri-Score', 20], ['little_processing', 'Little processing', 15], ['protein', 'Protein', 10], ['fibre', 'Fibre', 10], ['saturated_fat', 'Little saturated fat', 10], ['salt', 'Little salt', 5], ['good_source', 'Pulses, fish or whole grains', 5]];
function HealthSheet({ r, open, close }: { r: Recipe; open: boolean; close: () => void }) {
  const n = r.nutrition, h = r.health;
  const facts: [string, string][] = [['Calories', `${n.kcal} kcal`], ['Vegetables and fruit', `${n.veg_portions} portions`], ['Protein', `${n.protein_g} g`], ['Fibre', `${n.fibre_g} g`], ['Saturated fat', `${n.satfat_g} g`], ['Added sugar', `${n.sugar_added_g} g`], ['Salt', `${n.salt_g} g`], ['Nutri-Score', n.nutri_score], ['Highly processed', `${Math.round(n.processed_share * 100)}% of calories`]];
  const minus = (h.parts.added_sugar ?? 0) + (h.parts.heavy_processing ?? 0);
  return (
    <Sheet open={open} onClose={close} title="How healthy is it?">
      <div class="score"><b>{h.score}</b><div><strong>{h.winner ? <><Winner />Healthy winner</> : <><i class={`dot h-${h.level}`} />{levelLabel[h.level]}</>}</strong><span>out of 100, per adult portion</span></div></div>
      <ul class="reasons">{h.reasons.map((x) => <li>{x}</li>)}</ul>
      <h3>Where the points come from</h3>
      <ul class="bars">{partNames.map(([k, l, max]) => <li><span>{l}</span><span class="bar"><i style={{ width: `${Math.max(0, (h.parts[k] ?? 0) / max) * 100}%` }} /></span><b>{h.parts[k] ?? 0} of {max}</b></li>)}
        {minus < 0 && <li class="minus"><span>Added sugar and heavy processing</span><span /><b>{'−' + Math.abs(minus)}</b></li>}</ul>
      <h3>Per adult portion</h3>
      <dl class="facts-list">{facts.map(([a, b]) => <div><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <p class="small">All values are estimates from typical food tables.{r.edited && ' They belong to the recipe before your changes.'}</p>
      {guide.value && <p><a class="link" href="#healthy">What eating well means</a></p>}
    </Sheet>
  );
}

export function RecipeView({ r }: { r: Recipe }) {
  const [health, setHealth] = useState(false);
  const [tab, setTab] = useState(0);
  const two = useRef<HTMLDivElement>(null);
  const mode = view.value;
  useEffect(() => { setTab(0); two.current?.scrollTo({ left: 0, behavior: 'instant' }); }, [r.id, mode]);
  const cook = () => { cookPage.value = 0; go(`${r.id}-cook`); };
  return (
    <main>
      <header class="hero"><div class="wrap">
        <div class="hero-bar"><button class="round" aria-label="Back" onClick={() => goBack('home')}><Icon name="back" /></button><span><button class="round" aria-label="Edit recipe" onClick={() => go(`${r.id}-edit`)}><Icon name="edit" /></button><Heart r={r} /></span></div>
        <div class="txt"><h1>{r.title}</h1>{r.subtitle && <p class="lead">{r.subtitle}</p>}
          <div class="tags">{r.meal !== 'baking' && <button class="plain" onClick={() => setHealth(true)} aria-label="Show health details"><Health r={r} /></button>}<span class="pill">{timeText(r)}</span><span class="pill">{r.nutrition.kcal} kcal</span></div>
          <p class="facts">{difficulty[r.difficulty]}, {mess[r.mess].toLowerCase()}</p><PlanButton r={r} serves={servesOf(r)} /></div>
        <Dish r={r} />
      </div></header>
      <nav class="modes" aria-label="Recipe view"><div class="wrap">
        <button aria-pressed={mode === 'full'} onClick={() => { view.value = 'full'; }}>Full recipe</button>
        <button aria-pressed={mode === 'tabs'} onClick={() => { view.value = 'tabs'; }}>Two tabs</button>
        <button onClick={cook}>Step by step</button></div></nav>
      <div class="wrap"><EditedNote r={r} /></div>
      {mode === 'full'
        ? <div class="wrap full"><section aria-label="Ingredients"><div class="split"><h2>Ingredients</h2><Portions n={servesOf(r)} batch={r.meal === 'baking' ? r.serves : undefined} set={setPortions(r)} /></div><Ingredients r={r} /></section><section aria-label="Method"><div class="split"><h2>Method</h2></div><Method r={r} /><button class="solid wide" onClick={cook}>Cook step by step</button><Notes r={r} /></section></div>
        : <div class="wrap"><div class="tabs">{['Ingredients', 'Method'].map((t, i) => <button aria-pressed={tab === i} onClick={() => two.current?.scrollTo({ left: i * two.current.clientWidth, behavior: 'smooth' })}>{t}</button>)}</div>
          <div class="two" ref={two} tabIndex={0} aria-label="Swipe between ingredients and method" onScroll={(e) => setTab(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}><section><Portions n={servesOf(r)} batch={r.meal === 'baking' ? r.serves : undefined} set={setPortions(r)} /><Ingredients r={r} /></section><section><Method r={r} /><button class="solid wide" onClick={cook}>Cook step by step</button><Notes r={r} /></section></div></div>}
      <HealthSheet r={r} open={health} close={() => setHealth(false)} />
    </main>
  );
}

export function CookView({ r }: { r: Recipe }) {
  const track = useRef<HTMLDivElement>(null);
  const page = cookPage.value, groups = stepGroups(r.steps), last = groups.length, k = scaleOf(r);
  const leave = () => goBack(r.id);
  const to = (n: number, smooth = true) => {
    if (n < 0) return;
    if (n > last) return leave();
    const t = track.current!;
    t.scrollTo({ left: n * t.clientWidth, behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' });
  };
  useEffect(() => {
    document.documentElement.classList.add('held');
    to(cookPage.value, false);
    track.current?.focus({ preventScroll: true });
    // Keep the screen on, and ask again after switching apps.
    let lock: WakeLockSentinel | undefined, gone = false;
    const hold = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => {}); };
    hold();
    const resize = () => to(cookPage.value, false);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); to(cookPage.value + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); to(cookPage.value - 1); }
      if (e.key === 'Escape') leave();
    };
    document.addEventListener('visibilitychange', hold); addEventListener('resize', resize); addEventListener('keydown', key);
    return () => { gone = true; void lock?.release(); document.documentElement.classList.remove('held'); document.removeEventListener('visibilitychange', hold); removeEventListener('resize', resize); removeEventListener('keydown', key); };
  }, [r.id]);
  return (
    <div class="cook" role="dialog" aria-modal="true" aria-label={`${r.title}, step by step`}>
      <div class="cook-bar"><button class="round" aria-label="Close step by step" onClick={leave}><Icon name="close" /></button>
        <div class="seg" aria-hidden="true">{Array.from({ length: last + 1 }, (_, i) => <i class={i <= page ? 'on' : ''} />)}</div><b aria-live="polite">{page ? `${page} of ${last}` : 'Start'}</b></div>
      <Timers />
      <div class="track" ref={track} tabIndex={0} onScroll={(e) => { const t = e.currentTarget; cookPage.value = Math.max(0, Math.min(last, Math.round(t.scrollLeft / t.clientWidth))); }}>
        <section class="page first"><div class="say"><h2>Get everything out</h2><Portions n={servesOf(r)} batch={r.meal === 'baking' ? r.serves : undefined} set={setPortions(r)} /><Ingredients r={r} /></div></section>
        {groups.map((g, n) => { const i = g[0], s = r.steps[i], several = g.length > 1; return <section class="page" key={i}>
          <div class="art"><img src={artUrl(`${r.id}/${i}/${r.edited ?? ''}`, () => stepArt(r, i))} alt="" /></div>
          <div class="say"><h2>{several ? 'Choose one' : s.title}</h2>{several ? <Choice r={r} group={g} /> : <><p>{s.meanwhile && <b>Meanwhile: </b>}{scaleText(s.text, k)}</p>
            <ul class="use">{s.uses.map((u) => r.ingredients.find((x) => x.id === u)).filter((x) => x !== undefined).map((x) => { const l = ingredientLine(x, k); return <li>{l.amount && <b>{l.amount} </b>}{l.name}</li>; })}</ul>
            <TimerButton r={r} i={i} /></>}{n === last - 1 && r.tomato_note && <p class="small">{r.tomato_note}</p>}</div>
        </section>; })}
      </div>
      <div class="cook-nav"><button class="line" disabled={!page} onClick={() => to(page - 1)}>Back</button><button class="solid" onClick={() => to(page + 1)}>{page === 0 ? 'Start cooking' : page === last ? 'Done, enjoy' : 'Next'}</button></div>
    </div>
  );
}
