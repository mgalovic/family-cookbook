import { artUrl, shopArt } from '../art';
import { Dish, Empty, Health, Icon } from '../parts';
import { byId, go, goBack, guide } from '../store';
import type { Side } from '../types';

const Plate = ({ s, good, twin }: { s: Side; good: boolean; twin: Side }) => {
  const r = byId.value.get(s.recipe ?? ''), like = byId.value.get(twin.recipe ?? '');
  const shop = r ? null : shopArt(s.name);
  return (
    <div class={`side ${good ? 'yes' : 'no'}`}>
      <p class="verdict"><Icon name={good ? 'check' : 'close'} />{good ? 'Better' : 'Now and then'}</p>
      {r && <a href={`#${r.id}`} class="plate" aria-label={`Open ${r.title}`}><Dish r={r} lazy /></a>}
      {!r && <span class="plate">{shop ? <img class="dish" src={artUrl(`shop/${s.name}`, () => shop)} alt="" /> : like && <Dish r={like} lazy />}</span>}
      <h4>{r ? <a href={`#${r.id}`}>{s.name}</a> : s.name}</h4>
      <dl>{([['Calories', `${s.kcal} kcal`], ['Protein', `${s.protein_g} g`], ['Fibre', `${s.fibre_g} g`], ['Added sugar', `${s.sugar_added_g} g`]] as const).map(([a, b]) => <div><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <ul>{s.why.map((w) => <li>{w}</li>)}</ul>
    </div>
  );
};
const Meal = ({ id, text, label }: { id: string | null; text?: string | null; label: string }) => {
  const r = byId.value.get(id ?? '');
  return r ? <a class="dinner" href={`#${r.id}`}><span class="plate"><Dish r={r} lazy /></span><span><small>{label}</small><h3>{r.title}</h3><span class="tags"><Health r={r} /></span></span></a> : text ? <p><small>{label}</small> {text}</p> : null;
};

export function Healthy() {
  const g = guide.value;
  if (!g) return <Empty title="This part isn’t here yet"><button class="solid" onClick={() => go('home')}>Back to the start</button></Empty>;
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const parts = [...g.sections.map((s) => [`g-${s.id}`, s.title]), ['g-compare', 'Side by side'], ['g-avoid', 'What to eat less of'], ['g-week', 'A balanced week']];
  return (
    <main class="guide">
      <header class="wrap top"><button class="round" aria-label="Back" onClick={() => goBack('home')}><Icon name="back" /></button><h1>Eating well</h1><p class="lead">{g.intro}</p>
        <nav class="chips" aria-label="On this page">{parts.map(([id, t]) => <button onClick={() => jump(id)}>{t}</button>)}</nav></header>
      <div class="wrap">
        {g.sections.map((s) => <section id={`g-${s.id}`}><h2>{s.title}</h2>{s.text.map((t) => <p>{t}</p>)}
          {s.points.length > 0 && <ol class="points">{s.points.map((p) => <li><div><h3>{p.title}</h3><p>{p.text}</p></div></li>)}</ol>}</section>)}
        <section id="g-compare"><h2>Side by side</h2><p>Estimates for one adult portion. Added sugar includes honey and fruit juice, and shop products are typical values.</p>{g.comparisons.map((c) => <article class="versus"><h3>{c.title}</h3><div class="sides"><Plate s={c.better} twin={c.worse} good /><Plate s={c.worse} twin={c.better} good={false} /></div><p class="lesson">{c.lesson}</p></article>)}</section>
        <section id="g-avoid"><h2>What to eat less of</h2><ul class="avoid">{g.avoid.map((a) => <li><h3>{a.food}</h3><p>{a.why}</p><p><b>Instead: </b>{a.instead}</p></li>)}</ul></section>
        <section id="g-week"><h2>A balanced week</h2><ul class="rules">{g.week_rules.map((x) => <li><Icon name="check" />{x}</li>)}</ul>
          <ul class="days">{g.week.map((d) => <li><h2>{d.day}</h2><Meal id={d.breakfast} label="Breakfast" /><Meal id={d.dinner} text={d.dinner_text} label="Dinner" /><p class="small">{d.why}</p></li>)}</ul></section>
        <section class="small"><p>This is general guidance for a healthy family, not medical advice. Nutrition values are estimates.</p>
          <ul class="sources">{g.sources.map((s) => <li><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></li>)}</ul></section>
      </div>
    </main>
  );
}
