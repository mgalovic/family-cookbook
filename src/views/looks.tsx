import { look, type Look } from '../store';

const looks: [Look, string, string][] = [
  ['poster', 'Poster', 'Loud flat colour, one per kind of dish. Heavy tight lettering and dishes cropped at the edge.'],
  ['gallery', 'Gallery', 'White and calm with a single red accent. Fine magazine lettering, and each dish shown alone like an object.'],
  ['night', 'Night menu', 'Always dark, in deep plum. Huge condensed capitals, and dishes in a list you run down like a menu.'],
  ['picnic', 'Picnic', 'Soft pastel cards with round corners. Friendly round lettering, and two dishes side by side on a phone.'],
];
const screens: [string, string][] = [['home', 'Start page'], ['find', 'List of dishes'], ['recipe', 'Recipe'], ['cook', 'Step by step']];

export const Looks = () => (
  <main>
    <header class="wrap top"><h1>Four looks</h1><p class="lead">Swipe through the pictures, then switch the whole app to try one. You can change it here at any time.</p></header>
    <div class="wrap looks">{looks.map(([id, name, line]) => (
      <section class="look" key={id} aria-labelledby={`l-${id}`}>
        <header><div><h2 id={`l-${id}`}>{name}</h2><p>{line}</p></div>
          <button class="solid" aria-pressed={look.value === id} onClick={() => { look.value = id; }}>{look.value === id ? 'In use now' : `Try ${name}`}</button></header>
        <ul tabIndex={0} aria-label={`Pictures of ${name}`}>{screens.map(([s, label]) => <li><img src={`./looks/${id}-${s}.jpg`} width="390" height="800" loading="lazy" alt={`${name}: ${label.toLowerCase()}`} /></li>)}</ul>
      </section>))}</div>
  </main>
);
