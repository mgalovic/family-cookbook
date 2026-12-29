import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { artUrl, dishArt } from './art';
import { levelLabel, totalMinutes } from './logic';
import { favourites, filters, go, now, stopTimer, timers, toggleFavourite } from './store';
import type { Recipe } from './types';

const paths = {
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21',
  filter: 'M4 7h16M7 12h10M10 17h4',
  heart: 'M12 20S3.5 15 3.5 9A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20.5 9c0 6-8.5 11-8.5 11Z',
  home: 'M4 11.5 12 4l8 7.5V20h-5.5v-5.5h-5V20H4Z',
  back: 'M20 12H5M11 5.5 4.5 12l6.5 6.5',
  close: 'M6 6l12 12M18 6 6 18',
  shuffle: 'M4 7h3c5 0 5 10 10 10h3M4 17h3c1.6 0 2.7-1 3.6-2.4M13.4 9.4C14.3 8 15.4 7 17 7h3M17.5 4 20.5 7l-3 3M17.5 14l3 3-3 3',
  look: 'M4 4h7v7H4ZM16.500 4a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7ZM4 20l3.500-7 3.500 7ZM13.500 13.500h6.500v6.500h-6.500Z',
  minus: 'M6 12h12', plus: 'M6 12h12M12 6v12', check: 'M5 12.5 10 17.5 19.5 7',
};
export const Icon = ({ name, fill }: { name: keyof typeof paths; fill?: boolean }) => (
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} fill={fill ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
);

/** Longest word of a title, so that big lettering can shrink just enough to fit it. */
export const longest = (t: string) => ({ '--w': Math.max(...t.split(/[\s-]+/).map((w) => w.length)) });
export const colourOf = (r: Recipe) => `c-${r.category.split(/[ ,]/)[0].toLowerCase()}`;
export const Dish = ({ r, lazy }: { r: Recipe; lazy?: boolean }) =>
  r.image ? <img class="dish photo" src={r.image.file} alt="" loading={lazy ? 'lazy' : 'eager'} />
    : lazy ? <LazyDish r={r} /> : <img class="dish" src={artUrl(r.id, () => dishArt(r))} alt="" />;

/** Draws the dish only when its card comes near the screen. */
function LazyDish({ r }: { r: Recipe }) {
  const ref = useRef<HTMLImageElement>(null);
  const [src, set] = useState<string>();
  useEffect(() => {
    set(undefined);
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { set(artUrl(r.id, () => dishArt(r))); io.disconnect(); } }, { rootMargin: '400px' });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [r.id]);
  return <img ref={ref} class="dish" src={src} alt="" style={src ? undefined : { visibility: 'hidden' }} />;
}

const petals = Array.from({ length: 10 }, (_, i) => i * 36);
export const Winner = () => (
  <svg class="rosette" viewBox="0 0 24 24" aria-hidden="true">
    {petals.map((a) => <circle cx="12" cy="3.6" r="3.2" transform={`rotate(${a} 12 12)`} fill="var(--winner)" />)}
    <circle cx="12" cy="12" r="8.6" fill="var(--winner)" /><path d="M7.8 12.300l3 3 5.4-6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
);
export const Health = ({ r }: { r: Recipe }) => (
  <span class="pill">
    {r.health.winner ? <Winner /> : <i class={`dot h-${r.health.level}`} />}
    {r.health.winner ? 'Healthy winner' : `Health ${r.health.score}`}
    {!r.health.winner && <span class="sr"> of 100, {levelLabel[r.health.level]}</span>}
  </span>
);
export const timeText = (r: Recipe) => (r.minutes_wait ? `${r.minutes_work} + ${r.minutes_wait} min` : `${totalMinutes(r)} min`);

export const Heart = ({ r }: { r: Recipe }) => {
  const on = favourites.value.includes(r.id);
  return <button class="round heart" aria-pressed={on} aria-label={`${on ? 'Remove from' : 'Add to'} favourites: ${r.title}`} onClick={() => toggleFavourite(r.id)}><Icon name="heart" fill={on} /></button>;
};

export function Card({ r }: { r: Recipe }) {
  const t = filters.value.noTomato && r.tomato !== 'none';
  return (
    <article class={`card ${colourOf(r)}`}>
      <a href={`#${r.id}`}>
        <Dish r={r} lazy />
        <h3 style={longest(r.title)}>{r.title}</h3>
        <span class="tags"><Health r={r} /><span class="pill">{timeText(r)}</span>{t && <span class="pill">{r.tomato === 'split' ? 'White portion' : 'Tomato swap'}</span>}</span>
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

const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const Timers = () => timers.value.length === 0 ? null : (
  <div class="timers">
    {timers.value.map((t) => <button key={t.id} class={t.rang ? 'rang' : ''} onClick={() => stopTimer(t.id)} aria-label={`Stop timer: ${t.name}`}>
      {t.name} <b>{t.rang ? 'is ready' : clock(t.end - now.value)}</b><Icon name="close" />
    </button>)}
  </div>
);

export const Empty = ({ title, children }: { title: string; children: ComponentChildren }) => <div class="empty wrap"><h2>{title}</h2><div>{children}</div></div>;
export const TabBar = ({ at }: { at: string }) => (
  <nav class="tabbar" aria-label="Main">
    {([['home', 'home', 'Home'], ['all', 'search', 'Find'], ['saved', 'heart', 'Favourites'], ['looks', 'look', 'Looks']] as const).map(([to, icon, label]) =>
      <button aria-current={at === to ? 'page' : undefined} onClick={() => go(to)}><Icon name={icon} />{label}</button>)}
  </nav>
);
