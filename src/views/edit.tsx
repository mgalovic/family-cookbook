import { useEffect, useRef, useState } from 'preact/hooks';
import { draftOf, finish, newId, saveEdit, type Draft } from '../edits';
import { copy, Empty, Icon, Sheet } from '../parts';
import { byId, changeCount, comments, draft, dropEdit, edits, go, goBack, ingredients, markSent, published, recipes, saveVersion, setComment, unsent } from '../store';
import { changes, changesText, outdated, type Edit } from '../edits';
import type { Recipe } from '../types';

/** A text box that grows with its text. */
function Grow({ value, onInput, label, rows = 1, placeholder }: { value: string; onInput: (v: string) => void; label: string; rows?: number; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = ref.current!; t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; }, [value]);
  return <textarea ref={ref} rows={rows} value={value} aria-label={label} placeholder={placeholder} onInput={(e) => onInput(e.currentTarget.value)} />;
}

export function EditView({ r }: { r: Recipe }) {
  // What is typed is kept at once, so a closed app loses nothing.
  const start = useRef<Draft>(draftOf(r));
  const d = draft.value?.recipe === r.id ? draft.value : start.current;
  const set = (p: Partial<Draft>) => { draft.value = { ...d, ...p }; };
  const blank = published.value.find((x) => x.id === r.id)!;
  const swap = <T,>(list: T[], i: number, to: number) => { const l = [...list]; [l[i], l[to]] = [l[to], l[i]]; return l; };
  const now = finish(d, r, ingredients.value.values());
  const dirty = saveEdit(edits.value, blank, now, '')[r.id]?.id !== edits.value[r.id]?.id;
  const leave = () => { draft.value = null; goBack(r.id); };
  const line = (key: string, typed: string) => set({ lines: d.lines.map((l) => (l.key === key ? { ...l, typed } : l)) });
  const step = (key: string, p: Partial<Draft['steps'][number]>) => set({ steps: d.steps.map((s) => (s.key === key ? { ...s, ...p } : s)) });
  const num = (label: string, k: 'work' | 'wait' | 'serves') => <label><span>{label}</span><input inputMode="numeric" value={d[k]} onInput={(e) => set({ [k]: e.currentTarget.value })} /></label>;
  return (
    <main class="edit">
      <header class="wrap top"><button class="round" aria-label="Back" onClick={leave}><Icon name="back" /></button><h1>Edit</h1><p class="lead">{r.title}</p></header>
      <form class="wrap form" onSubmit={(e) => { e.preventDefault(); saveVersion(r.id, now); leave(); }}>
        <label><span>Name</span><input value={d.title} onInput={(e) => set({ title: e.currentTarget.value })} /></label>
        <div class="nums">{num('Work, min', 'work')}{num('Waiting, min', 'wait')}{num(r.meal === 'baking' ? 'Pieces' : 'Portions', 'serves')}</div>
        <section><h2>Ingredients</h2><p class="small">One per line, amount first, such as “400 g carrots”.</p>
          <ul>{d.lines.map((l) => <li key={l.key} class="edit-line"><Grow value={l.typed} label="Ingredient" onInput={(v) => line(l.key, v)} /><button type="button" class="round" aria-label={`Remove ${l.typed || 'this line'}`} onClick={() => set({ lines: d.lines.filter((x) => x.key !== l.key) })}><Icon name="close" /></button></li>)}</ul>
          <button type="button" class="line" onClick={() => set({ lines: [...d.lines, { key: newId(), typed: '', old: null }] })}><Icon name="plus" />Add ingredient</button></section>
        <section><h2>Method</h2>
          <ol>{d.steps.map((s, i) => <li key={s.key} class="edit-step">
            <div class="edit-head"><b>Step {i + 1}</b><button type="button" class="round" aria-label={`Move step ${i + 1} up`} disabled={!i} onClick={() => set({ steps: swap(d.steps, i, i - 1) })}><Icon name="up" /></button><button type="button" class="round" aria-label={`Move step ${i + 1} down`} disabled={i === d.steps.length - 1} onClick={() => set({ steps: swap(d.steps, i, i + 1) })}><Icon name="down" /></button><button type="button" class="round" aria-label={`Remove step ${i + 1}`} onClick={() => set({ steps: d.steps.filter((x) => x.key !== s.key) })}><Icon name="close" /></button></div>
            <input value={s.title} aria-label={`Title of step ${i + 1}`} placeholder="Short title" onInput={(e) => step(s.key, { title: e.currentTarget.value })} />
            <Grow rows={2} value={s.text} label={`Text of step ${i + 1}`} placeholder="What to do" onInput={(text) => step(s.key, { text })} />
            <label class="mini"><span>Timer, min</span><input inputMode="numeric" value={s.timer} placeholder="none" onInput={(e) => step(s.key, { timer: e.currentTarget.value })} /></label>
          </li>)}</ol>
          <button type="button" class="line" onClick={() => set({ steps: [...d.steps, { key: newId(), title: '', text: '', timer: '', old: null }] })}><Icon name="plus" />Add step</button></section>
        <p class="small">Saved on this device. Health, calories and drawings stay as they were until the change is in the main cookbook.</p>
        <div class="edit-foot"><button type="button" class="line" onClick={leave}>Cancel</button><button class="solid" disabled={!dirty}>Save</button></div>
      </form>
    </main>
  );
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

/** The comments under a recipe, or under the whole book when `id` is empty. */
export function CommentBox({ id, label }: { id: string; label: string }) {
  const [text, setText] = useState(''), [open, setOpen] = useState<string>();
  const list = comments.value[id] ?? [];
  const save = (e: Event) => { e.preventDefault(); setComment(id, text, open); setText(''); setOpen(undefined); };
  return (
    <section class="comments"><h2>{label}</h2>
      {list.length > 0 && <ul>{list.filter((c) => c.id !== open).map((c) => <li key={c.id}><p>{c.text}</p><small>{day(c.at)}</small><button class="link" onClick={() => { setOpen(c.id); setText(c.text); }}>Change</button><button class="link" onClick={() => setComment(id, '', c.id)}>Delete</button></li>)}</ul>}
      <form onSubmit={save}><Grow rows={2} value={text} label={label} placeholder={id ? 'What worked, what to change next time' : 'A dish to add, something to improve'} onInput={setText} />
        {(text.trim() || open) && <div class="edit-foot"><button type="button" class="line" onClick={() => { setText(''); setOpen(undefined); }}>Cancel</button><button class="solid" disabled={!text.trim()}>Save comment</button></div>}</form>
    </section>
  );
}

/** Shown on a recipe that carries the family's own changes. */
export function EditedNote({ r }: { r: Recipe }) {
  const [open, setOpen] = useState(false);
  const e = edits.value[r.id], base = published.value.find((x) => x.id === r.id);
  if (!e || !base) return null;
  return <>
    <div class="edited"><p><b>Your version</b> {outdated(base, e) ? 'The cookbook has a newer version of this recipe.' : 'Changed by you on this device.'}</p><button class="link" onClick={() => setOpen(true)}>See changes</button></div>
    <Sheet open={open} onClose={() => setOpen(false)} title="Your changes" foot={<><button class="line" onClick={() => { dropEdit(r.id); setOpen(false); }}>Use the cookbook’s version</button><button class="solid" onClick={() => setOpen(false)}>Keep mine</button></>}><ChangeList e={e} /></Sheet>
  </>;
}
const ChangeList = ({ e }: { e: Edit }) => <ul class="diff">{changes(e).map((c) => <li><b>{c.what}{c.was === null ? ' added' : c.now === null ? ' removed' : ''}</b>{c.was !== null && <del>{c.was}</del>}{c.now !== null && <ins>{c.now}</ins>}</li>)}</ul>;

export function ChangesView() {
  const [said, say] = useState('');
  const text = () => changesText(byId.value, edits.value, comments.value);
  const ids = [...new Set([...Object.keys(edits.value), ...Object.keys(comments.value)])].filter((id) => id && (edits.value[id] || comments.value[id]?.length));
  const send = async () => {
    const t = text();
    if (await copy(t)) { markSent(); say('Copied. Paste it into the chat with Claude.'); } else say('Copying is blocked here.');
  };
  const share = async () => { try { await navigator.share({ title: 'Cookbook changes', text: text() }); markSent(); say('Shared.'); } catch (e) { if ((e as Error).name !== 'AbortError') await send(); } };
  const all = [...Object.values(edits.value), ...Object.values(comments.value).flat()];
  return (
    <main>
      <header class="wrap top"><h1>Your changes</h1><p class="lead">Your edits and comments are kept on this device only. Copy them and paste them into the chat with Claude, and they go into the main cookbook for everyone.</p>
        {changeCount.value > 0 && <div class="shop-bar"><button class="solid" onClick={send}>Copy all changes</button>{'share' in navigator && <button class="line" onClick={share}>Share</button>}</div>}
        <p class="small" role="status">{said || (changeCount.value > 0 && !unsent.value ? 'All of this has been copied or shared. It disappears from here once it is in the cookbook.' : unsent.value && unsent.value < all.length ? `${unsent.value} of ${all.length} not sent yet.` : '')}</p></header>
      <div class="wrap changes">
        {ids.map((id) => <section key={id}><h2><a href={`#${id}`}>{byId.value.get(id)?.title ?? edits.value[id]?.was.title ?? id}</a></h2>
          {edits.value[id] && <ChangeList e={edits.value[id]} />}
          {(comments.value[id] ?? []).map((c) => <p key={c.id} class="said">{c.text}</p>)}</section>)}
        <CommentBox id="" label="Wishes for the whole cookbook" />
        {!ids.length && <p class="small">To change a recipe, open it and tap “Edit recipe”. {recipes.value.length > 0 && <button class="link" onClick={() => go('all')}>Find a recipe</button>}</p>}
      </div>
    </main>
  );
}
export const NoRecipe = () => <Empty title="This recipe isn’t in the book"><button class="solid" onClick={() => go('home')}>Back to the start</button></Empty>;
