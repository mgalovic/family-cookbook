import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { artUrl, dishArt } from './art';
import { levelLabel, totalMinutes } from './logic';
import { book, favourites, filters, go, guide, meal, now, recipes, setMeal, stopTimer, timers, toggleFavourite } from './store';
import type { Recipe } from './types';

const paths = {
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21',
  filter: 'M4 7h16M7 12h10M10 17h4',
  heart: 'M12 20S3.5 15 3.5 9A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20.5 9c0 6-8.5 11-8.5 11Z',
  home: 'M4 11.5 12 4l8 7.5V20h-5.5v-5.5h-5V20H4Z',
  back: 'M20 12H5M11 5.5 4.5 12l6.5 6.5',
  close: 'M6 6l12 12M18 6 6 18',
  shuffle: 'M4 7h3c5 0 5 10 10 10h3M4 17h3c1.6 0 2.7-1 3.6-2.4M13.4 9.4C14.3 8 15.4 7 17 7h3M17.5 4 20.5 7l-3 3M17.5 14l3 3-3 3',
  settings: 'M10.2 5.6L10.4 2.8L13.6 2.8L13.8 5.6L15.3 6.3L17.4 4.4L19.6 6.6L17.7 8.7L18.4 10.2L21.2 10.4L21.2 13.6L18.4 13.8L17.7 15.3L19.6 17.4L17.4 19.6L15.3 17.7L13.8 18.4L13.6 21.2L10.4 21.2L10.2 18.4L8.7 17.7L6.6 19.6L4.4 17.4L6.3 15.3L5.6 13.8L2.8 13.6L2.8 10.4L5.6 10.2L6.3 8.7L4.4 6.6L6.6 4.4L8.7 6.3ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  kitchen: 'M6 3h12v18H6ZM6 10h12M9 6v1.500M9 13v3',
  plan: 'M4 6h16v14H4ZM4 10.500h16M8.500 3.500v4M15.500 3.500v4',
  forward: 'M4 12h15M13 5.500 19.500 12 13 18.500',
  up: 'M12 19.500V5M5.500 11.500 12 5l6.500 6.500', down: 'M12 4.500V19M5.500 12.500 12 19l6.500-6.500',
  edit: 'M4 20l1-4.500L16.500 4 20 7.500 8.500 19ZM14 6.500 17.500 10',
  leaf: 'M4.500 20 13 11M7 17.300C2.500 9.500 9 4 20 4c.6 10.500-5 16.500-13 13.300Z',
  minus: 'M6 12h12', plus: 'M6 12h12M12 6v12', check: 'M5 12.5 10 17.5 19.5 7',
};
export const Icon = ({ name, fill }: { name: keyof typeof paths; fill?: boolean }) => (
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} fill={fill ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
);

export const Dish = ({ r, lazy }: { r: Recipe; lazy?: boolean }) =>
  r.image ? <img class="dish photo" src={r.image.file} alt="" loading={lazy ? 'lazy' : 'eager'} />
    : lazy ? <LazyDish r={r} /> : <img class="dish" src={artUrl(r.id + (r.edited ?? ''), () => dishArt(r))} alt="" />;

/** Draws the dish only when its card comes near the screen. */
function LazyDish({ r }: { r: Recipe }) {
  const ref = useRef<HTMLImageElement>(null);
  const [src, set] = useState<string>();
  useEffect(() => {
    set(undefined);
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { set(artUrl(r.id + (r.edited ?? ''), () => dishArt(r))); io.disconnect(); } }, { rootMargin: '400px' });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [r.id, r.edited]);
  return <img ref={ref} class="dish" src={src} alt="" style={src ? undefined : { visibility: 'hidden' }} />;
}

const petals = Array.from({ length: 10 }, (_, i) => i * 36);
export const Winner = () => (
  <svg class="rosette" viewBox="0 0 24 24" aria-hidden="true">
    {petals.map((a) => <circle cx="12" cy="3.6" r="3.2" transform={`rotate(${a} 12 12)`} fill="var(--winner)" />)}
    <circle cx="12" cy="12" r="8.6" fill="var(--winner)" /><path d="M7.8 12.300l3 3 5.4-6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
);
/** Cakes and biscuits are treats, so they carry no rating. */
export const Health = ({ r }: { r: Recipe }) => r.meal === 'baking' ? null : (
  <span class="pill">
    {r.health.winner ? <Winner /> : <i class={`dot h-${r.health.level}`} />}
    {r.health.winner ? 'Healthy winner' : `Health ${r.health.score}`}
    {!r.health.winner && <span class="sr"> of 100, {levelLabel[r.health.level]}</span>}
  </span>
);
export const timeText = (r: Recipe) => r.tags.includes('make-ahead') && !r.minutes_wait ? `${r.minutes_work} min + overnight` : (r.minutes_wait ? `${r.minutes_work} + ${r.minutes_wait} min` : `${totalMinutes(r)} min`);

export const Heart = ({ r }: { r: Recipe }) => {
  const on = favourites.value.includes(r.id);
  return <button class="round heart" aria-pressed={on} aria-label={`${on ? 'Remove from' : 'Add to'} favourites: ${r.title}`} onClick={() => toggleFavourite(r.id)}><Icon name="heart" fill={on} /></button>;
};

export function Card({ r, note }: { r: Recipe; note?: string }) {
  const t = filters.value.noTomato && r.tomato !== 'none';
  return (
    <article class="card">
      <a href={`#${r.id}`}>
        <span class="plate"><Dish r={r} lazy /></span>
        <h3>{r.title}</h3>
        <span class="tags"><Health r={r} /><span class="pill">{timeText(r)}</span>{t && <span class="pill">{r.tomato === 'split' ? 'White portion' : 'Tomato swap'}</span>}</span>
        {note && <span class="missing">{note}</span>}
      </a>
      <Heart r={r} />
    </article>
  );
}
export const Grid = ({ list }: { list: Recipe[] }) => <div class="cards">{list.map((r) => <Card key={r.id} r={r} />)}</div>;

/** A dialog that slides in; closes with Escape, the button or a tap outside. */
export function Sheet({ open, onClose, title, children, foot }: { open: boolean; onClose: () => void; title: string; children: ComponentChildren; foot?: ComponentChildren }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) { d.showModal(); document.documentElement.classList.add('held'); }
    if (!open && d.open) d.close();
    return () => document.documentElement.classList.remove('held');
  }, [open]);
  return (
    <dialog ref={ref} class="sheet" aria-label={title} onClose={() => { document.documentElement.classList.remove('held'); onClose(); }} onClick={(e) => { if (e.target === ref.current) ref.current!.close(); }}>
      {open && <div class="sheet-in">
        <header><h2>{title}</h2><button class="round" aria-label="Close" onClick={() => ref.current!.close()}><Icon name="close" /></button></header>
        <div class="sheet-body">{children}</div>
        {foot && <footer>{foot}</footer>}
      </div>}
    </dialog>
  );
}

const show = (n: number) => (n % 1 ? `${Math.floor(n)}½` : `${n}`);
/** Portions go up one by one; `batch` counts pieces in half batches of that size. */
export const Portions = ({ n, set, batch }: { n: number; set: (n: number) => void; batch?: number }) => {
  const by = batch ? Math.max(1, Math.round(batch / 2)) : 1, word = batch ? 'piece' : 'portion';
  const to = (v: number) => set(Math.min(batch ? batch * 4 : 16, Math.max(by, v)));
  return <div class="portions"><button class="round" aria-label={`Fewer ${word}s`} onClick={() => to(Math.ceil(n) - by)}><Icon name="minus" /></button><span aria-live="polite"><b>{show(n)}</b> {n === 1 ? word : `${word}s`}</span><button class="round" aria-label={`More ${word}s`} onClick={() => to(Math.floor(n) + by)}><Icon name="plus" /></button></div>;
};

const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const Timers = () => timers.value.length === 0 ? null : (
  <div class="timers">
    {timers.value.map((t) => <button key={t.id} class={t.rang ? 'rang' : ''} onClick={() => stopTimer(t.id)} aria-label={`Stop timer: ${t.name}`}>
      {t.name} <b>{t.rang ? 'is ready' : clock(t.end - now.value)}</b><Icon name="close" />
    </button>)}
  </div>
);

const mealName = { dinner: 'Dinner', breakfast: 'Breakfast', baking: 'Baking' };
/** Switches the page between dinners, breakfasts and baking. */
export const MealSwitch = () => recipes.value.length === book.value.length ? null : (
  <div class="meal" role="group" aria-label="Meal">{(['dinner', 'breakfast', 'baking'] as const).filter((m) => recipes.value.some((r) => r.meal === m)).map((m) => <button aria-pressed={meal.value === m} onClick={() => setMeal(m)}>{mealName[m]}</button>)}</div>
);

export const Empty = ({ title, children }: { title: string; children: ComponentChildren }) => <div class="empty wrap"><h2>{title}</h2><div>{children}</div></div>;
export const TabBar = ({ at }: { at: string }) => (
  <nav class="tabbar" aria-label="Main">
    {([['home', 'home', 'Home'], ['all', 'search', 'Find'], ['healthy', 'leaf', 'Eat well'], ['kitchen', 'kitchen', 'At home'], ['plan', 'plan', 'Plan'], ['saved', 'heart', 'Favourites'], ['settings', 'settings', 'Settings']] as const).filter(([to]) => to !== 'healthy' || guide.value).map(([to, icon, label]) =>
      <button class={to === 'settings' ? 'only-wide' : ''} aria-current={at === to || (at === 'shopping' && to === 'plan') ? 'page' : undefined} onClick={() => go(to)}><Icon name={icon} />{label}</button>)}
  </nav>
);

/** Copies text, also where the modern way is blocked. */
export async function copy(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* blocked in some frames */ }
  const t = document.createElement('textarea');
  t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
  const ok = document.execCommand('copy');
  t.remove();
  return ok;
}
