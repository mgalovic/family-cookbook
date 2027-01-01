/**
 * Overhead food drawings, built from the recipe data: a vessel, a base and the ingredients as pieces.
 * Light comes from the top left. Everything is a string, so drawings can become cached images.
 */
import type { Recipe, Step } from './types';

let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const n1 = (n: number) => n.toFixed(1);
const el = (x: number, y: number, rx: number, ry: number, c: string, a = 0) =>
  `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${c}"${a ? ` transform="rotate(${a | 0} ${n1(x)} ${n1(y)})"` : ''}/>`;
const box = (x: number, y: number, w: number, h: number, r: number, c: string, a = 0) =>
  `<rect x="${n1(x - w / 2)}" y="${n1(y - h / 2)}" width="${w}" height="${h}" rx="${r}" fill="${c}"${a ? ` transform="rotate(${a | 0} ${n1(x)} ${n1(y)})"` : ''}/>`;
const at = (x: number, y: number, a: number) => `transform="translate(${n1(x)} ${n1(y)}) rotate(${a | 0})"`;
const pa = (d: string, c: string, x = 0, y = 0, a = 0) => `<path d="${d}" fill="${c}" ${at(x, y, a)}/>`;
const ln = (d: string, c: string, w: number, x = 0, y = 0, a = 0) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${at(x, y, a)}/>`;
const SH = 'rgba(0,0,0,.2)';

/* ---------- pieces ---------- */

type Piece = (x: number, y: number, a: number) => string;
interface Food { draw: Piece; size: number; layer: number; per: number }
const food = (draw: Piece, size: number, layer: number, per: number): Food => ({ draw, size, layer, per });

// Shapes take main, dark and light colours. `per` is how many grams one drawn piece stands for.
const cube = (c: string, d: string, l: string, w = 28, h = 24): Piece => (x, y, a) => box(x + 2, y + 4, w, h, 6, d, a) + box(x, y, w, h, 6, c, a) + box(x - 3, y - 3, w * 0.5, h * 0.3, 3, l, a);
const ball = (c: string, d: string, l: string, r = 8): Piece => (x, y) => el(x + r * 0.15, y + r * 0.3, r, r, d) + el(x, y, r, r, c) + el(x - r * 0.3, y - r * 0.3, r * 0.35, r * 0.3, l);
const slice = (skin: string, flesh: string, seeds: string, r = 20): Piece => (x, y) => el(x + 2, y + 3, r, r, SH) + el(x, y, r, r, skin) + el(x, y, r * 0.84, r * 0.84, flesh) + [0, 1, 2, 3, 4].map((i) => el(x + Math.cos(i * 1.26) * r * 0.42, y + Math.sin(i * 1.26) * r * 0.42, 2.2, 1.6, seeds)).join('');
const half = (skin: string, flesh: string): Piece => (x, y, a) => pa('M-19 0A19 19 0 0 1 19 0Z', skin, x, y, a) + pa('M-15 0A15 15 0 0 1 15 0Z', flesh, x, y, a);
const strip = (c: string, l: string, w = 40, h = 11): Piece => (x, y, a) => box(x + 1, y + 3, w, h, h / 2, SH, a) + box(x, y, w, h, h / 2, c, a) + box(x, y - h * 0.18, w * 0.7, h * 0.22, 1, l, a);
const leafShape = 'M0 26Q-22 6-9-15 0-28 9-15 22 6 0 26Z';
const leaf = (c: string, d: string, l: string): Piece => (x, y, a) => pa(leafShape, d, x + 2, y + 3, a) + pa(leafShape, c, x, y, a) + ln('M0 24V-14M0 8L-9-1M0 8L9-1', l, 1.8, x, y, a);
const jag = 'M0 30Q-5 16-13 16-6 9-12 1-3 0-7-13 0-27 7-13 3 0 12 1 6 9 13 16 5 16 0 30Z';
const rocket: Piece = (x, y, a) => pa(jag, '#2f7a35', x + 2, y + 3, a) + pa(jag, '#55a63f', x, y, a) + ln('M0 28V-12', '#a8dc82', 1.6, x, y, a);
const frill = 'M0 34Q-14 26-24 28-20 14-32 6-22-2-26-16-12-16-8-30 2-24 14-30 16-16 28-12 22 0 30 12 18 16 18 28 8 26 0 34Z';
const lettuce: Piece = (x, y, a) => pa(frill, '#4d9a35', x + 2, y + 4, a) + pa(frill, '#93cf5a', x, y, a) + ln('M0 28V-14M0 8L-14 0M0 8L14 2M0-4L-9-12M0-4L10-12', '#d6f0ab', 2.2, x, y, a);
const small: Piece = (x, y, a) => pa('M0 15Q-13 0 0-16 13 0 0 15Z', '#218a5a', x, y, a) + ln('M0 12V-12', '#8fdcb3', 1.4, x, y, a);
const dill: Piece = (x, y, a) => ln('M0 18V-16M0 8L-10 0M0 8L10 0M0 0L-10-9M0 0L10-9M0-8L-7-16M0-8L7-16', '#3f8b3a', 2.4, x, y, a);
const grain = (c: string, d: string): Piece => (x, y) => el(x, y, 3.8, 3.1, c) + el(x + 1.5, y + 1.5, 2, 1.6, d);
const rice = (c: string, d: string): Piece => (x, y, a) => el(x + 1, y + 1.5, 7.5, 3.2, d, a) + el(x, y, 7.5, 3.2, c, a);
const tube = (c: string, d: string, l: string): Piece => (x, y, a) => ln('M-13 5Q0-9 13 5', d, 13, x + 1, y + 3, a) + ln('M-13 5Q0-9 13 5', c, 12, x, y, a) + ln('M-9 1Q0-7 9 1', l, 2.5, x, y, a);
const nugget = (c: string, d: string, l: string): Piece => (x, y, a) => pa('M-24 2Q-22-16-4-15 14-20 24-6 28 10 12 15-6 20-18 14-24 10-24 2Z', d, x + 2, y + 4, a) + pa('M-24 2Q-22-16-4-15 14-20 24-6 28 10 12 15-6 20-18 14-24 10-24 2Z', c, x, y, a) + el(x - 6, y - 5, 9, 4, l, a);
const dollop = (c = '#fff', s = '#dfe3e6'): Piece => (x, y) => el(x + 4, y + 6, 40, 34, SH) + el(x, y, 40, 34, c) + ln('M-20 4Q-10-20 12-12 26 0 6 10-6 12-4 0', s, 5, x, y);
const blob = (c: string, s: string): Piece => (x, y, a) => el(x + 2, y + 4, 18, 14, SH, a) + el(x, y, 18, 14, c, a) + el(x - 5, y - 4, 6, 4, s, a);
const shred = (c: string): Piece => (x, y, a) => box(x, y, 17, 4, 2, c, a);
const dot = (c: string, r = 2.2): Piece => (x, y) => el(x, y, r, r * 0.9, c);
const sausage = (c: string, d: string, l: string, w = 104, h = 27): Piece => (x, y, a) => box(x + 3, y + 5, w, h, h / 2, SH, a) + box(x, y, w, h, h / 2, c, a) + `<g ${at(x, y, a)}>${box(0, -h * 0.22, w * 0.72, 4, 2, l)}${[-26, 0, 26].map((q) => ln('M-5-8L5 8', d, 3.4, q, 0)).join('')}</g>`;
const fillet = (c: string, l: string, d: string): Piece => (x, y, a) => pa('M-50-14Q-20-30 30-24 56-14 50 8 34 28-10 26-52 22-50-14Z', d, x + 3, y + 6, a) + pa('M-50-14Q-20-30 30-24 56-14 50 8 34 28-10 26-52 22-50-14Z', c, x, y, a) + ln('M-32-13Q-24 4-32 17M-10-18Q-2 2-10 20M12-19Q20 2 12 20M33-15Q40 2 33 16', l, 3.5, x, y, a);
const finger: Piece = (x, y, a) => cube('#eda63c', '#a9661a', '#ffd58a', 72, 26)(x, y, a);
const bread = (c: string, crust: string, l: string): Piece => (x, y, a) => pa('M-44 34V-10Q-54-38-22-40H22Q54-38 44-10V34Q44 40 38 40H-38Q-44 40-44 34Z', SH, x + 4, y + 7, a) + pa('M-44 34V-10Q-54-38-22-40H22Q54-38 44-10V34Q44 40 38 40H-38Q-44 40-44 34Z', crust, x, y, a) + pa('M-37 30V-12Q-44-32-20-33H20Q44-32 37-12V30Q37 33 34 33H-34Q-37 33-37 30Z', c, x, y, a) + [[-18, -12], [8, -20], [20, 6], [-10, 14], [2, -2]].map(([p, q]) => `<g ${at(x, y, a)}>${el(p, q, 4, 2.6, l)}</g>`).join('');
const disc = (c: string, d: string, l: string, r = 54): Piece => (x, y, a) => el(x + 4, y + 7, r, r, SH) + el(x, y, r, r, d) + el(x - 1, y - 2, r * 0.93, r * 0.93, c) + [0, 1, 2, 3, 4, 5].map((i) => el(x + Math.cos(i * 1.9 + a) * r * 0.5, y + Math.sin(i * 1.9 + a) * r * 0.5, r * 0.16, r * 0.1, l, i * 50)).join('');
const wedge = (c: string, core: string, skin: string): Piece => (x, y, a) => pa('M-27-8Q0-30 27-8 18 14 0 15-18 14-27-8Z', skin, x + 1, y + 3, a) + pa('M-25-7Q0-27 25-7 17 11 0 12-17 11-25-7Z', c, x, y, a) + pa('M-9 3Q0-4 9 3 6 10 0 10-6 10-9 3Z', core, x, y, a);
const eggHalf: Piece = (x, y, a) => el(x + 4, y + 6, 36, 28, SH, a) + el(x, y, 36, 28, '#fff', a) + el(x + 3, y + 1, 17, 16, '#ffb21c') + el(x - 2, y - 5, 6, 4, '#ffd97a');
const eggFried: Piece = (x, y, a) => pa('M-52 4Q-50-34-14-40 24-52 46-22 62 8 40 32 14 52-18 42-54 36-52 4Z', SH, x + 4, y + 6, a) + pa('M-52 4Q-50-34-14-40 24-52 46-22 62 8 40 32 14 52-18 42-54 36-52 4Z', '#fff', x, y, a) + el(x + 2, y + 2, 22, 22, '#ffae17') + el(x - 5, y - 6, 8, 6, '#ffdc85');
const shell: Piece = (x, y, a) => el(x + 3, y + 5, 30, 23, SH, a) + el(x, y, 30, 23, '#e8b789', a) + el(x - 8, y - 7, 11, 6, '#f8dcc0', a);
const lemon: Piece = (x, y) => el(x + 4, y + 5, 32, 32, SH) + el(x, y, 32, 32, '#ffd91f') + el(x, y, 27, 27, '#fff6b8') + [0, 45, 90, 135].map((q) => box(x, y, 48, 3, 1, '#ffd91f', q)).join('');
const prawn: Piece = (x, y, a) => ln('M-20 10A22 22 0 1 1 18 14', '#e8633a', 17, x + 1, y + 3, a) + ln('M-20 10A22 22 0 1 1 18 14', '#ff9a76', 15, x, y, a) + ln('M-22-2L-14-1M-12-16L-7-9M5-19L4-11M18-8L11-5', '#fff0e6', 3, x, y, a);
const ring: Piece = (x, y, a) => ln('M-10 5Q0-10 10 5', '#fff', 4.5, x, y, a) + ln('M-7 7Q0-3 7 7', '#d9c6e8', 2.2, x, y, a);
const rings = (c: string, l: string): Piece => (x, y) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="7" fill="${l}" stroke="${c}" stroke-width="4"/>`;
const mushroom: Piece = (x, y, a) => pa('M-24 2Q-24-22 0-22 24-22 24 2 14 7 7 4V18Q0 24-7 18V4Q-14 7-24 2Z', '#9a714c', x + 1, y + 3, a) + pa('M-24 2Q-24-22 0-22 24-22 24 2 14 7 7 4V18Q0 24-7 18V4Q-14 7-24 2Z', '#efdcc4', x, y, a) + ln('M-14 0Q0-6 14 0', '#b98f68', 3, x, y, a);
const tree = (c: string, d: string, l: string, stem: string): Piece => (x, y, a) => `<g ${at(x, y, a)}>${box(0, 16, 12, 26, 5, stem)}${el(2, 0, 26, 19, SH)}${el(-13, -2, 14, 13, d)}${el(13, -2, 14, 13, d)}${el(0, -11, 16, 14, c)}${el(-12, -4, 11, 10, c)}${el(12, -4, 11, 10, c)}${el(-5, -14, 5, 4, l)}${el(-15, -7, 4, 3, l)}${el(9, -7, 4, 3, l)}</g>`;
const spear: Piece = (x, y, a) => ln('M0 60V-34', '#c9d68f', 15, x + 1, y + 3, a) + ln('M0 60V-34', '#f3f1d2', 14, x, y, a) + pa('M-8-34Q-8-60 0-66 8-60 8-34Z', '#b9c56f', x, y, a);
const drum: Piece = (x, y, a) => `<g ${at(x, y, a)}>${box(3, 44, 13, 40, 6, SH)}${box(0, 40, 13, 44, 6, '#f4e6d2')}${el(-5, 61, 7, 6, '#f4e6d2')}${el(5, 61, 7, 6, '#f4e6d2')}${el(4, 2, 32, 40, SH)}${el(0, -3, 32, 40, '#c8742a')}${el(-9, -14, 10, 15, '#eda65c')}</g>`;
const berry: Piece = (x, y, a) => ((a % 3 | 0) ? ball('#d92f4a', '#9c1a30', '#ff9aa8', 12) : ball('#4b4fa8', '#2b2e6e', '#a9adf0', 12))(x, y, a);
const corn: Piece = (x, y, a) => el(x + 1, y + 2, 7, 6, '#d08a00', a) + el(x, y, 7, 6, '#ffd23b', a);
const cob: Piece = (x, y, a) => `<g ${at(x, y, a)}>${box(3, 5, 88, 36, 18, SH)}${box(0, 0, 88, 36, 18, '#ffd23b')}${[-10, 0, 10].map((r) => [-32, -19, -6, 7, 20, 33].map((q) => el(q, r, 5, 4, '#e9a800')).join('')).join('')}</g>`;
const ham: Piece = (x, y, a) => box(x + 1, y + 3, 30, 20, 5, '#c96b7c', a) + box(x, y, 30, 20, 5, '#f7a9b4', a) + box(x - 3, y - 3, 16, 4, 2, '#ffd9de', a);
const bacon: Piece = (x, y, a) => box(x + 1, y + 2, 17, 12, 3, '#8f2f22', a) + box(x, y, 17, 12, 3, '#d9604a', a) + box(x, y + 1, 16, 3.4, 1, '#ffdcc8', a);
const mince: Piece = (x, y, a) => nugget('#8f5332', '#5d3019', '#bb7c55')(x, y, a).replace(/rotate\(([-\d]+)\)/g, 'rotate($1) scale(.5)');
const hall: Piece = (x, y, a) => box(x + 3, y + 4, 72, 27, 6, '#a8782f', a) + box(x, y, 72, 27, 6, '#fff3d0', a) + `<g ${at(x, y, a)}>${[-20, 0, 20].map((q) => box(q, 0, 6, 25, 3, '#c27a2c', 18)).join('')}</g>`;
const parcel = (c: string, d: string, l: string): Piece => (x, y, a) => box(x + 3, y + 5, 48, 48, 9, SH, a) + box(x, y, 48, 48, 9, d, a) + box(x, y, 42, 42, 8, c, a) + el(x, y, 14, 14, l);
const spindle = (c: string, d: string, l: string): Piece => (x, y, a) => pa('M-34 0Q0-17 34 0 0 17-34 0Z', d, x + 2, y + 5, a) + pa('M-34 0Q0-17 34 0 0 17-34 0Z', c, x, y, a) + pa('M-22-2Q0-11 20-3 0-5-22-2Z', l, x, y, a);
const rolled = (c: string, d: string, l: string, fill: string): Piece => (x, y, a) => `<g ${at(x, y, a)}>${box(4, 7, 172, 46, 22, SH)}${box(0, 0, 172, 46, 22, d)}${box(0, -2, 170, 41, 20, c)}${[-58, -28, 6, 40, 64].map((q, i) => el(q, i % 2 ? 6 : -7, 13, 5, l)).join('')}${el(84, 0, 10, 20, fill)}${el(84, 0, 5, 11, d)}</g>`;
const folded = (c: string, d: string, l: string, fill: string): Piece => (x, y, a) => `<g ${at(x, y, a)}>${pa('M-82 34A82 82 0 0 1 82 34Z', SH, 4, 7)}${pa('M-82 38A82 82 0 0 1 82 38Z', fill)}${pa('M-82 30A82 82 0 0 1 82 30Z', d)}${pa('M-78 27A78 78 0 0 1 78 27Z', c)}${[[-40, 6], [-8, -20], [34, 2], [6, 12]].map(([p, q]) => el(p, q, 13, 6, l, 20)).join('')}</g>`;
const slab = (top: string, side: string, l: string, w = 170): Piece => (x, y, a) => `<g ${at(x, y, a)}>${box(6, 12, w, 130, 14, SH)}${box(0, 6, w, 130, 14, side)}${box(0, -2, w, 124, 14, top)}${[[-50, -30], [10, -38], [50, 6], [-20, 12], [-58, 34], [24, 38]].map(([p, q], i) => el((p * w) / 170, q, 22, 12, l, i * 35)).join('')}</g>`;
const topped = (top: string, l: string): Piece => (x, y, a) => bread('#f0c983', '#b9772e', '#dba85a')(x, y, a) + pa('M-36 28Q-42-4-30-28-4-38 28-30 42-8 36 26 20 40 8 30-6 40-18 30-30 38-36 28Z', top, x, y, a) + `<g ${at(x, y, a)}>${el(-12, -10, 12, 6, l)}${el(14, 8, 10, 5, l)}</g>`;
const burger: Piece = (x, y) => el(x + 6, y + 10, 82, 82, SH) + pa(frill, '#7cc142', x - 48, y + 38, 200) + pa(frill, '#7cc142', x + 50, y + 36, 140) + pa(frill, '#7cc142', x + 54, y - 30, 60) + el(x, y + 4, 78, 78, '#6d3a1e') + el(x, y - 2, 74, 74, '#d98b3a') + el(x - 14, y - 18, 42, 34, '#efb164') + [[-30, -34], [0, -44], [28, -26], [-10, -14], [20, 4], [-38, 0], [-8, 22], [36, 26]].map(([p, q], i) => el(x + p, y + q, 6, 3.4, '#fff3d4', i * 40)).join('');

const F: Record<string, Food> = {};
const add = (ids: string, f: Food) => ids.split(' ').forEach((id) => { F[id] = f; });
// layer: 0 scattered base, 1 small, 2 vegetables, 3 main pieces, 4 on top
add('chicken', food(cube('#e59a45', '#a85e1c', '#f6c27d'), 28, 3, 26));
add('pork-fillet', food(cube('#d99a78', '#99583a', '#f3c7ae', 52, 36), 52, 3, 75));
add('grill-meat', food(cube('#9c5231', '#5c2a15', '#c9815b', 74, 46), 74, 3, 100));
add('beef-mince pork-mince', food(mince, 22, 1, 14));
add('bacon', food(bacon, 17, 1, 6)); add('ham', food(ham, 30, 1, 12));
add('frankfurters', food(sausage('#e0754a', '#a94523', '#ffb48f', 112, 24), 112, 3, 75));
add('grill-sausage', food(sausage('#b9622d', '#6d3110', '#e59a63', 112, 32), 112, 3, 110));
add('weisswurst', food(sausage('#eee3d2', '#cdbda6', '#fff', 104, 34), 104, 3, 90));
add('nuggets', food(nugget('#e8a23e', '#a9661a', '#ffd58a'), 48, 3, 36)); add('drumsticks', food(drum, 80, 3, 160));
add('fish-fingers', food(finger, 72, 3, 48)); add('salmon', food(fillet('#ff9166', '#ffd0ba', '#c9582f'), 100, 3, 125));
add('cod hake', food(fillet('#fff', '#e3dccd', '#c9bfa8'), 100, 3, 125)); add('prawns', food(prawn, 44, 3, 32));
add('tuna', food(nugget('#d9a48a', '#a26d54', '#f3d0be'), 36, 3, 22));
add('egg', food(eggHalf, 64, 4, 55)); add('halloumi', food(hall, 72, 3, 45));
add('feta goats-cheese bryndza gorgonzola', food(cube('#fffdf4', '#d8cfb2', '#fff', 22, 20), 22, 3, 11));
add('mozzarella ricotta quark half-fat-quark cream-cheese', food(blob('#fff', '#eef0ea'), 34, 3, 22));
add('grated-cheese', food(shred('#ffcf55'), 16, 1, 4)); add('parmesan', food(shred('#fff0b8'), 16, 4, 2.4));
add('cheese-slices raclette-cheese', food(cube('#ffd45e', '#d79a1f', '#fff0b0', 40, 34), 40, 3, 26));
add('yoghurt greek-yoghurt sour-cream creme-fraiche', food(dollop(), 84, 4, 200));
add('hummus', food(dollop('#ecc98d', '#c99b55'), 84, 4, 200)); add('hollandaise', food(dollop('#ffe07a', '#e9b93c'), 84, 4, 150));
add('apple-sauce', food(dollop('#f3dc8c', '#d8b655'), 84, 4, 360));
add('butter', food(cube('#ffe27a', '#c99b1c', '#fff3b8', 38, 32), 38, 4, 30));
add('frozen-peas chickpeas', food(ball('#6dbb45', '#3d7d2c', '#b5e58c', 7.5), 15, 1, 5));
add('chickpeas', food(ball('#eec27a', '#b8843a', '#ffe7bd', 9), 18, 1, 9)); add('white-beans', food(rice('#fff4dc', '#cbb48a'), 18, 1, 6));
F['white-beans'] = food((x, y, a) => el(x + 1, y + 3, 13, 8.5, '#c4ad84', a) + el(x, y, 13, 8.5, '#fff1d2', a), 22, 1, 10);
add('kidney-beans', food((x, y, a) => el(x + 1, y + 3, 13, 8.5, '#5e141c', a) + el(x, y, 13, 8.5, '#a72b38', a) + el(x - 3, y - 3, 5, 2, '#e08a93', a), 22, 1, 10));
add('red-lentils', food((x, y, a) => el(x + 1, y + 1, 6, 4.6, '#b8481a', a) + el(x, y, 6, 4.6, '#f58a4b', a), 10, 0, 1.6));
add('tinned-lentils', food((x, y, a) => el(x + 1, y + 1, 6.5, 5, '#4a3a1d', a) + el(x, y, 6.5, 5, '#8b7038', a), 10, 0, 3.4));
add('sweetcorn', food(corn, 12, 1, 4)); add('corn-cobs', food(cob, 90, 2, 110));
add('green-beans', food((x, y, a) => ln('M-24 4Q0-10 24 4', '#2c6d2d', 10, x + 1, y + 3, a) + ln('M-24 4Q0-10 24 4', '#5fae44', 9, x, y, a) + ln('M-14-1Q0-7 12-1', '#a5dc7f', 2, x, y, a), 40, 2, 28));
add('spinach fresh-spinach', food(leaf('#2f8a46', '#175c33', '#7fc77f'), 40, 2, 15)); add('basil', food(leaf('#3f9c42', '#22692c', '#a4df92'), 36, 4, 3));
add('rocket', food(rocket, 36, 2, 7)); add('lettuce', food(lettuce, 60, 2, 20)); add('mint parsley', food(small, 24, 4, 3)); add('dill', food(dill, 30, 4, 1.6));
add('broccoli', food(tree('#5aa63c', '#357a2a', '#a6db7c', '#b7d98a'), 52, 2, 42)); add('cauliflower', food(tree('#fff9ea', '#dccfb0', '#fff', '#dbe6b0'), 52, 2, 55));
add('carrot', food((x, y) => slice('#e96f0e', '#ff9a35', '#ffc37d', 14)(x, y, 0), 28, 2, 17)); add('courgette', food(half('#3f8438', '#e6f0b4'), 38, 2, 22));
add('pepper', food((x, y, a) => ln('M-20 8Q0-16 20 8', (a % 2 | 0) ? '#c22b22' : '#e39a00', 11, x + 1, y + 3, a) + ln('M-20 8Q0-16 20 8', (a % 2 | 0) ? '#ee4a3a' : '#ffc02b', 10, x, y, a), 42, 2, 18));
add('cucumber', food(slice('#3f8438', '#e2f2bd', '#b4cf83', 22), 44, 2, 34)); add('radishes', food(slice('#e0325c', '#fff5f7', '#fff', 14), 28, 2, 16));
add('veg-sticks', food((x, y, a) => [strip('#ff8a1f', '#ffc07a', 62, 14), strip('#a9d86a', '#e2f2bd', 62, 14), strip('#ee4a3a', '#ff9d92', 62, 14)][a % 3 | 0](x, y, a), 60, 2, 28));
add('frozen-veg', food((x, y, a) => (a % 3 < 1 ? tree('#5aa63c', '#357a2a', '#a6db7c', '#b7d98a') : a % 3 < 2 ? strip('#ff8a1f', '#ffc07a', 38, 12) : strip('#ee4a3a', '#ff9d92', 38, 11))(x, y, a), 44, 2, 26));
add('cherry-tomatoes sundried-tomatoes', food(half('#b81f1f', '#f0503f'), 34, 2, 20)); add('olives', food(rings('#4c5a25', '#2f3816'), 14, 1, 5));
add('mushrooms', food(mushroom, 46, 2, 26)); add('onion', food(ring, 20, 1, 9)); add('leek spring-onion', food(rings('#7fbf4d', '#eaf6cf'), 15, 1, 11)); add('spring-onion', food(rings('#4f9a45', '#dff2c2'), 12, 4, 4));
add('celery', food((x, y, a) => ln('M-10 4Q0-9 10 4', '#a7cf6d', 7, x, y, a), 22, 1, 9)); add('cabbage', food((x, y, a) => ln('M-20 4Q-6-12 4 2T22-2', '#dcedb0', 6, x, y, a) + ln('M-14 8Q0-2 12 6', '#a7cf6d', 2.5, x, y, a), 40, 1, 14));
add('pumpkin', food(cube('#ff9a2e', '#c4610c', '#ffc985', 32, 28), 32, 2, 34)); add('asparagus', food(spear, 100, 3, 100));
add('gherkins', food(slice('#5b7f2b', '#b5cc6a', '#dfe8a8', 13), 26, 2, 22)); add('avocado', food(wedge('#cfe07a', '#f0efb0', '#3f6b22'), 52, 3, 28));
add('potato', food(cube('#f8dc7e', '#c08f26', '#fdf0b8', 33, 29), 36, 2, 48)); add('oven-potatoes', food(cube('#f0b444', '#a86e14', '#ffdf97', 44, 26), 44, 2, 34));
add('lemon', food(lemon, 66, 4, 40)); add('pear apple', food(wedge('#fff6d0', '#e8d58e', '#a9c040'), 52, 2, 46)); add('apple', food(wedge('#fff3cf', '#e8d58e', '#d8392f'), 52, 2, 46));
add('berries', food(berry, 24, 2, 17)); add('fruit', food((x, y, a) => (a % 3 < 1.4 ? wedge('#ffc46b', '#ff9a3d', '#e2683a')(x, y, a) : berry(x, y, a)), 36, 2, 24)); add('banana', food(slice('#e8c95a', '#fff2b8', '#d9b95a', 16), 32, 2, 16));
add('pineapple', food(cube('#ffd83d', '#d39a00', '#fff2a6', 28, 26), 28, 2, 22)); add('raisins', food(ball('#5b3550', '#36192f', '#96708a', 6), 12, 1, 2));
add('poppy', food(dot('#26232e'), 4, 5, 0.13)); add('icing-sugar sugar vanilla-sugar', food(dot('#fff', 2.6), 5, 5, 0.4)); add('cinnamon-sugar', food(dot('#a8662b', 2.4), 5, 5, 0.25));
add('pistachios walnuts almonds', food((x, y, a) => box(x, y, 11, 7, 2.5, '#b9863f', a) + box(x + 3, y + 4, 6, 4, 2, '#7a5424', a + 30), 12, 4, 2.4)); add('pistachios', food((x, y, a) => box(x, y, 9, 6, 2.5, '#7f9d3a', a) + box(x + 3, y + 4, 6, 4, 2, '#a86a7c', a + 30), 10, 4, 1.5));
add('gnocchi', food((x, y, a) => el(x + 2, y + 4, 20, 14, '#c99a3f', a) + el(x, y, 20, 14, '#fbe3a2', a) + ln('M-9-6V6M0-8V8M9-6V6', '#e6bf66', 2.4, x, y, a), 38, 0, 17)); add('schupfnudeln', food(spindle('#f6d188', '#b97b2a', '#fdebbd'), 60, 0, 28));
add('spaetzle', food((x, y, a) => ln('M-15 3Q-6-9 3 1T16-3', '#c99a2e', 10, x + 1, y + 2, a) + ln('M-15 3Q-6-9 3 1T16-3', '#ffe08a', 8.5, x, y, a), 28, 0, 7)); add('pasta small-pasta orzo', food(tube('#fbd57e', '#c4882c', '#fff0c4'), 30, 0, 4.4)); add('orzo', food(rice('#fbe2a0', '#cf9d45'), 14, 0, 1.4));
add('couscous', food(grain('#fff0bd', '#d9ad55'), 7, 0, 0.8)); add('bulgur tarhona', food(grain('#f3cf8a', '#b9853c'), 8, 0, 0.8)); add('polenta mash', food(grain('#ffe07a', '#f0bf3c'), 9, 0, 3));
add('rice', food(rice('#fff', '#d9d3c4'), 13, 0, 0.9)); add('risotto-rice milk-rice', food(rice('#fffaf0', '#e2d5b4'), 13, 0, 0.9)); add('oats', food(rice('#f3dfb4', '#c9a566'), 13, 0, 0.6));
add('bread', food(bread('#fbe6bd', '#b9702a', '#e8c88f'), 88, 3, 85)); add('wholegrain-bread', food(bread('#d9a86a', '#8a4d1e', '#a8713a'), 88, 3, 75)); add('toast', food(bread('#ffe9b0', '#d79a45', '#f3cf85'), 88, 3, 70));
add('wraps pita', food(disc('#fbe3b0', '#dba55a', '#d08f43', 62), 124, 3, 90)); add('burger-bun', food(disc('#e09a4a', '#9c5a1e', '#ffe9c2', 48), 96, 3, 65)); add('roesti', food(disc('#efb13c', '#a9661a', '#ffd987', 130), 260, 0, 750));
add('filled-pasta', food(parcel('#ffe3a0', '#e0b25a', '#f3cc7d'), 48, 0, 28)); add('apricot-dumplings', food(ball('#f6d9a0', '#c08f4a', '#fff1d2', 36), 72, 3, 65)); add('steamed-buns', food(ball('#fff8ea', '#d9c9a8', '#fff', 52), 100, 3, 130));
add('garlic', food((x, y, a) => pa('M0 14Q-13 10-9-2-4-10 0-16 4-10 9-2 13 10 0 14Z', '#fff', x, y, a) + ln('M-3 10Q-5 0 0-10', '#dcd0e0', 2, x, y, a), 22, 1, 5));

// Breakfast things.
const zopfSlice: Piece = (x, y, a) => `<g ${at(x, y, a)}>${pa('M-50 20Q-58-8-34-20-22-42 0-30 22-42 34-20 58-8 50 20 40 36 0 34-40 36-50 20Z', SH, 4, 7)}${pa('M-50 20Q-58-8-34-20-22-42 0-30 22-42 34-20 58-8 50 20 40 36 0 34-40 36-50 20Z', '#a9601f')}${pa('M-42 17Q-48-4-28-14-18-33 0-22 18-33 28-14 48-4 42 17 34 28 0 27-34 28-42 17Z', '#fdeab8')}${ln('M-20-10Q-6 2 0 20M20-10Q6 2 0 20', '#ecc983', 3)}</g>`;
const cluster: Piece = (x, y, a) => el(x + 1, y + 2, 7, 5, '#a8733a', a) + el(x, y, 7, 5, '#e3b36c', a) + el(x - 2, y - 1, 2.5, 1.6, '#f6dba6', a);
const biscuit: Piece = (x, y, a) => box(x + 3, y + 5, 74, 40, 15, SH, a) + box(x, y, 74, 40, 15, '#a8692e', a) + box(x, y - 1, 70, 35, 13, '#cf9550', a) + `<g ${at(x, y, a)}>${[-11, -3, 5, 12].map((q) => ln(`M-28 ${q}Q-10 ${q - 4} 4 ${q}T28 ${q}`, q % 2 ? '#a8692e' : '#e8bd80', 2.4)).join('')}</g>`;
add('muesli', food(cluster, 13, 1, 1.6)); add('oats', food(rice('#e9c98d', '#b98a4a'), 13, 1, 1.4));
add('chia', food(dot('#4a4450', 2.6), 5, 5, 0.3)); add('mango', food(cube('#ffb02e', '#d97a0c', '#ffdc8a', 30, 27), 30, 2, 16));
add('peanut-butter', food(blob('#c98a45', '#e9bb80'), 34, 4, 16)); add('jam', food(blob('#c2263f', '#f08a98'), 34, 4, 20));
add('cottage-cheese', food(ball('#fffdf6', '#d6cfba', '#fff', 7), 14, 1, 7)); add('skyr', food(dollop(), 84, 4, 300));
add('cocoa', food(dot('#6b3d22', 2.4), 5, 5, 0.12)); add('cinnamon', food(dot('#a8662b', 2.4), 5, 5, 0.03));
add('wheat-biscuits', food(biscuit, 74, 3, 38)); add('zopf', food(zopfSlice, 100, 3, 80));
add('salami', food(slice('#8f2430', '#d4525c', '#f6c9c4', 23), 46, 3, 9)); add('chives', food((x, y, a) => box(x, y, 14, 4, 2, '#4f9a3c', a), 12, 4, 0.3));

// Asian, baking and fish things.
const plump: Piece = (x, y, a) => `<g ${at(x, y, a)}>${pa('M-40 14Q-38-24 0-26 38-24 40 14 0 26-40 14Z', SH, 3, 6)}${pa('M-40 14Q-38-24 0-26 38-24 40 14 0 26-40 14Z', '#fdf0d2')}${ln('M-38 12Q0 24 38 12', '#d9ba80', 5)}${[-24, -8, 8, 24].map((q) => ln(`M${q}-17L${q * 0.8}-4`, '#e6cd9b', 3.4)).join('')}</g>`;
const pakChoi: Piece = (x, y, a) => `<g ${at(x, y, a)}>${pa('M-22-8Q-34-44 0-52 34-44 22-8Z', '#2c7a3c')}${pa('M-15-12Q-22-38 0-45 22-38 15-12Z', '#4fa64c')}${pa('M-17 34Q-26 6-10-22H10Q26 6 17 34 0 42-17 34Z', '#f1f6dc')}${ln('M-7 30Q-10 4-3-18M7 30Q10 4 3-18', '#c9dba0', 3)}</g>`;
const berryRed: Piece = (x, y, a) => el(x + 1, y + 4, 12, 12, '#9c1a3c') + el(x, y, 12, 12, '#e0375c') + [0, 1, 2, 3, 4].map((i) => el(x + Math.cos(i * 1.26 + a) * 6, y + Math.sin(i * 1.26 + a) * 6, 3, 3, '#f77f98')).join('');
const strawberry: Piece = (x, y, a) => `<g ${at(x, y, a)}>${pa('M0 22Q-24 4-17-13 0-22 17-13 24 4 0 22Z', '#a8182c', 1, 3)}${pa('M0 22Q-24 4-17-13 0-22 17-13 24 4 0 22Z', '#ee3f4c')}${pa('M0 13Q-11 2-8-7 0-12 8-7 11 2 0 13Z', '#ffb3ae')}</g>`;
const apricot: Piece = (x, y, a) => el(x + 2, y + 4, 24, 20, '#c8651a', a) + el(x, y, 24, 20, '#ffa53d', a) + el(x, y, 18, 14, '#ffc470', a) + el(x, y, 7, 5, '#d98028', a);
const ladyfinger: Piece = (x, y, a) => box(x + 2, y + 4, 84, 26, 13, SH, a) + box(x, y, 84, 26, 13, '#e0a95a', a) + box(x, y - 3, 74, 13, 6, '#f8d795', a);
const cracker: Piece = (x, y, a) => box(x + 3, y + 5, 52, 52, 7, SH, a) + box(x, y, 52, 52, 7, '#b57a3a', a) + box(x, y - 1, 46, 46, 5, '#d39a55', a) + `<g ${at(x, y, a)}>${[-13, 0, 13].flatMap((p) => [-13, 0, 13].map((q) => el(p, q, 2.2, 2.2, '#94602a'))).join('')}</g>`;
const orangeRound: Piece = (x, y) => el(x + 3, y + 5, 32, 32, SH) + el(x, y, 32, 32, '#f58a1f') + el(x, y, 27, 27, '#ffdca0') + el(x, y, 25, 25, '#ffae42') + [0, 45, 90, 135].map((q) => box(x, y, 48, 3, 1, '#ffdca0', q)).join('');
const nut: Piece = (x, y, a) => pa('M-13 0Q-8-12 2-9 13-8 13 2 8 11-2 9-13 10-13 0Z', '#7d5121', x + 1, y + 3, a) + pa('M-13 0Q-8-12 2-9 13-8 13 2 8 11-2 9-13 10-13 0Z', '#c48d4c', x, y, a) + ln('M-8 1Q0-5 8 1', '#8f5f2b', 2.4, x, y, a);
add('almond-butter', food(blob('#b98554', '#dcb68a'), 34, 4, 16)); add('mascarpone', food(blob('#fffaf0', '#fff'), 34, 3, 60));
add('apricots', food(apricot, 48, 2, 36)); add('raspberries', food(berryRed, 24, 2, 14)); add('strawberries', food(strawberry, 40, 2, 26));
add('cashews', food((x, y, a) => ln('M-7 4A8 8 0 0 1 7 4', '#c79a58', 7.5, x + 1, y + 2, a) + ln('M-7 4A8 8 0 0 1 7 4', '#f6dfae', 6.5, x, y, a), 20, 4, 4));
add('coffee amaretto', food(blob('#5b3219', '#8d5a35'), 34, 1, 70)); add('dark-chocolate', food(cube('#5a3420', '#331b0e', '#87573b', 28, 25), 28, 2, 12)); add('white-chocolate', food(cube('#fff3d2', '#d9c492', '#fff', 28, 25), 28, 2, 12));
add('ginger stem-ginger', food(cube('#f3dc9a', '#c39d4c', '#fff3c9', 13, 12), 14, 1, 3)); add('ground-ginger', food(dot('#c98f3e', 2.4), 5, 5, 0.1)); add('salt', food(dot('#fff', 2.2), 5, 5, 0.1)); add('food-colouring', food(dot('#ff7a1a', 4), 8, 5, 0.1));
add('muscovado', food(dot('#9a5f2c', 3.2), 6, 1, 1.4)); add('gyoza', food(plump, 80, 3, 30)); add('lasagne-sheets', food((x, y, a) => box(x + 3, y + 5, 118, 70, 8, SH, a) + box(x, y, 118, 70, 8, '#fbdc8e', a) + box(x, y - 6, 100, 8, 3, '#fff0c0', a), 110, 3, 70));
add('orange', food(orangeRound, 66, 4, 40)); add('pak-choi', food(pakChoi, 76, 2, 60)); add('sesame-oil', food(dot('#f3dca0', 3), 6, 5, 0.6));
add('smoked-salmon', food((x, y, a) => pa('M-34-8Q-14-24 6-12 26-20 36-2 24 18 4 10-18 22-34-8Z', '#d9623c', x + 2, y + 4, a) + pa('M-34-8Q-14-24 6-12 26-20 36-2 24 18 4 10-18 22-34-8Z', '#ff9a74', x, y, a) + ln('M-20-9Q-10 0-14 9M0-10Q8 0 4 8M18-12Q24-2 20 8', '#ffd2bd', 3, x, y, a), 62, 3, 40));
add('sponge-fingers', food(ladyfinger, 84, 3, 16)); add('tofu', food(cube('#fff4d8', '#d0a95c', '#fff', 32, 29), 32, 3, 22));
add('trout', food(fillet('#f3a48c', '#ffdccd', '#8c8f94'), 100, 3, 100)); add('walnut-pieces', food(nut, 26, 2, 9)); add('wholegrain-biscuits', food(cracker, 60, 3, 14));
add('whole-almonds', food((x, y, a) => el(x + 1, y + 2, 11, 6.5, '#6f3f1a', a) + el(x, y, 11, 6.5, '#b87338', a) + ln('M-6-1H6', '#d99c60', 1.6, x, y, a), 20, 2, 4));
const roll: Piece = (x, y, a) => `<g ${at(x, y, a)}>${pa('M-52 12Q-40-20 0-22 40-20 52 12 40 22 30 12 0-2-30 12-40 22-52 12Z', SH, 3, 6)}${pa('M-52 12Q-40-20 0-22 40-20 52 12 40 22 30 12 0-2-30 12-40 22-52 12Z', '#c98032')}${pa('M-46 9Q-36-15 0-17 36-15 46 9 30 4 0-8-30 4-46 9Z', '#e9b063')}${[-26, 0, 26].map((q) => ln(`M${q}-16L${q * 0.8 + 5} 2`, '#a9661f', 3)).join('')}</g>`;
add('bread-rolls', food(roll, 96, 3, 50));
const sprig: Piece = (x, y, a) => ln('M0 20V-18M0 12L-8 6M0 12L8 6M0 3L-8-3M0 3L8-3M0-6L-7-12M0-6L7-12', '#4c7f46', 3, x, y, a);
const fennel: Piece = (x, y, a) => `<g ${at(x, y, a)}>${pa('M-22 22Q-30-6-12-18L-14-40H-6L-3-20H3L8-42H15L12-18Q30-6 22 22 0 34-22 22Z', '#b9c98a', 2, 4)}${pa('M-22 22Q-30-6-12-18L-14-40H-6L-3-20H3L8-42H15L12-18Q30-6 22 22 0 34-22 22Z', '#f2f6dc')}${ln('M-12 20Q-17 0-6-14M0 22V-14M12 20Q17 0 6-14', '#c4d79a', 3)}${ln('M-10-40L-14-50M11-42L16-52', '#6da84c', 4)}</g>`;
const steak: Piece = (x, y, a) => `<g ${at(x, y, a)}>${pa('M-62 6Q-60-34-14-36 40-40 60-10 68 26 28 34-30 44-62 6Z', SH, 4, 8)}${pa('M-62 6Q-60-34-14-36 40-40 60-10 68 26 28 34-30 44-62 6Z', '#7a3f22')}${pa('M-54 4Q-50-27-13-29 36-33 52-9 58 18 26 26-28 35-54 4Z', '#96542f')}${ln('M-34-18L-14 20M-8-26L14 22M20-26L40 14', '#56290f', 6)}</g>`;
add('thyme rosemary', food(sprig, 34, 4, 3)); add('coriander watercress', food(small, 24, 4, 6)); add('demerara', food(dot('#b87a3c', 3.2), 6, 1, 1.4)); add('fennel', food(fennel, 70, 2, 75));
add('celeriac parsley-root', food(cube('#fbf1d3', '#cdb98a', '#fff', 22, 20), 24, 2, 22)); add('mayonnaise buttermilk-dressing', food(blob('#fff6d8', '#fff'), 34, 4, 50)); add('ajvar ketchup', food(blob('#cf3f26', '#f08a70'), 34, 4, 45)); add('plum-jam', food(blob('#5d2346', '#9a5b82'), 34, 4, 20));
add('steak', food(steak, 110, 3, 170)); add('potato-spice cayenne chilli', food(dot('#c94a26', 2.6), 5, 5, 0.3)); add('blackberries', food(ball('#4a2a5e', '#2a1438', '#8f6fae', 11), 24, 2, 14)); add('pine-nuts', food(rice('#f6dfac', '#c99f58'), 12, 4, 1));

/* ---------- vessels ---------- */

const bubble: Piece = (x, y) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="7" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="3"/>`;
const V = {
  plate: () => el(212, 218, 186, 186, SH) + el(200, 200, 186, 186, '#fff') + el(200, 200, 150, 150, 'rgba(0,0,0,.055)') + el(203, 203, 146, 146, '#fff'),
  bowl: (i: string, c = '#fff') => el(214, 222, 176, 176, SH) + el(200, 200, 176, 176, c) + el(200, 200, 160, 160, 'rgba(0,0,0,.18)') + el(203, 204, 156, 156, i),
  pan: (i = '#3a3a3c') => box(352, 352, 190, 40, 20, SH, 45) + box(342, 340, 190, 36, 18, '#1e1e20', 45) + box(338, 334, 150, 7, 4, '#55555a', 45) + el(200, 207, 160, 160, SH) + el(190, 190, 160, 160, '#1e1e20') + el(190, 190, 145, 145, i),
  pot: (i = '#bfe3ee') => box(200, 212, 390, 56, 24, SH) + box(200, 200, 390, 52, 24, '#c9ced2') + box(200, 200, 360, 24, 12, '#8f979d') + el(212, 214, 164, 164, SH) + el(200, 200, 164, 164, '#e6eaec') + el(200, 200, 150, 150, '#8f979d') + el(203, 205, 146, 146, i),
  board: () => box(208, 216, 360, 290, 28, SH) + box(200, 200, 360, 290, 28, '#d9a066') + [-90, -25, 50, 105].map((d) => box(200, 200 + d, 320, 3, 1, '#c48a50')).join(''),
  tin: (i: string) => el(212, 216, 182, 182, SH) + el(200, 200, 182, 182, '#4a4d52') + el(200, 200, 172, 172, '#d8a050') + el(200, 200, 150, 150, i),
  dish: (i: string) => box(210, 216, 372, 288, 44, SH) + box(200, 200, 372, 288, 44, '#fff') + box(200, 200, 340, 256, 32, 'rgba(0,0,0,.16)') + box(202, 203, 334, 250, 30, i),
  grill: () => el(212, 218, 184, 184, SH) + el(200, 200, 184, 184, '#2a2a2d') + el(200, 200, 168, 168, '#ff7a2e') + el(200, 200, 168, 168, 'rgba(0,0,0,.35)') + [-120, -80, -40, 0, 40, 80, 120].map((d) => box(200, 200 + d, 2 * Math.sqrt(166 ** 2 - d ** 2), 9, 4, '#8f979d')).join(''),
  steamer: () => box(210, 216, 376, 300, 34, SH) + box(200, 200, 376, 300, 34, '#c9ced2') + box(200, 200, 344, 268, 24, '#8f979d') + box(202, 203, 338, 262, 22, '#dde1e4') + Array.from({ length: 88 }, (_, i) => el(56 + (i % 11) * 29, 92 + Math.floor(i / 11) * 31, 5, 5, '#a3abb1')).join(''),
  oven: () => box(208, 214, 370, 330, 28, SH) + box(200, 200, 370, 330, 28, '#2a2a2d') + box(200, 232, 310, 226, 16, '#ff9d2e') + box(200, 232, 310, 226, 16, 'rgba(255,220,90,.35)') + [90, 140, 190, 240, 290].map((x) => el(x, 64, 13, 13, '#f4f3ef') + box(x, 58, 4, 12, 2, '#2a2a2d')).join('') + box(200, 98, 250, 12, 6, '#c9ced2'),
};
const knife = box(341, 262, 24, 112, 10, SH, 12) + pa('M-13 0H13V-150Q-13-128-13 0Z', '#eef1f3', 324, 210, 12) + box(313, 262, 24, 108, 10, '#1e1e20', 12);
const spoon = ln('M0 0L100 100', '#a86a34', 19, 222, 222) + el(218, 218, 36, 27, '#c98a4d', 45) + el(214, 214, 24, 17, '#a86a34', 45);
const whisk = ln('M0 0L90 90', '#1e1e20', 17, 268, 268) + [26, 15, 5].map((r) => `<ellipse cx="225" cy="225" rx="62" ry="${r}" transform="rotate(45 225 225)" fill="none" stroke="#f4f6f7" stroke-width="5"/>`).join('');
const steam = [110, 190, 270].map((x) => ln('M0 0Q-18-22 0-44T0-88', 'rgba(255,255,255,.85)', 10, x, 245)).join('');
const blender = ln('M0 0L78 78', '#f4f3ef', 42, 262, 262) + ln('M6 6L78 78', '#1e1e20', 26, 262, 262) + el(238, 238, 44, 44, '#c9ced2') + el(238, 238, 32, 32, '#8f979d') + box(238, 238, 52, 9, 4, '#eef1f3', 20) + box(238, 238, 52, 9, 4, '#eef1f3', 110);
const swirl = (c: string) => ln('M-90 0A90 90 0 1 1 0 90M-50 0A50 50 0 1 1 0 50', c, 9, 200, 200);
const strands = (c: string, d: string, w: number, cx = 200, cy = 200, R = 122) => {
  let s = el(cx, cy, R * 0.8, R * 0.72, d);
  for (let i = 0; i < 28; i++) { const r = R * (0.2 + i * 0.028); s += `<ellipse cx="${n1(cx + Math.cos(i) * 9)}" cy="${n1(cy + Math.sin(i * 1.7) * 9)}" rx="${n1(r)}" ry="${n1(r * 0.86)}" transform="rotate(${i * 47} ${cx} ${cy})" fill="none" stroke="${i % 3 ? c : d}" stroke-width="${w}"/>`; }
  return s;
};

/* ---------- composition ---------- */

interface Spot { cx: number; cy: number; r: number }
const round: Spot = { cx: 200, cy: 202, r: 126 };
const GA = 2.39996;
function scatter(f: Food, n: number, s: Spot, sd: number): string {
  seed = (sd * 7919) % 2147483647 || 7;
  let out = '';
  const R = Math.max(0, s.r - f.size * 0.36);
  for (let i = 0; i < n; i++) {
    const q = n === 1 ? 0 : R * Math.sqrt((i + 0.5) / n), a = i * GA + sd;
    out += f.draw(s.cx + Math.cos(a) * q + (rnd() - 0.5) * 8, s.cy + Math.sin(a) * q * (s.r > 130 ? 0.97 : 1) + (rnd() - 0.5) * 8, rnd() * 360);
  }
  return out;
}
const limit = (f: Food) => (f.layer === 0 && f.size > 11 && f.size < 100 ? Math.round(2300 / f.size) : f.size > 90 ? 4 : f.size > 60 ? 6 : f.size > 40 ? 9 : f.size > 25 ? 16 : f.size > 11 ? 40 : 260);
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 997 + 1;

interface Item { id: string; g: number }
/** Draws ingredients as layers; large things that share a layer move to their own part of the plate. */
function pieces(items: Item[], spot: Spot, share = 1, max = 5): string {
  const known = items.filter((i) => F[i.id]).sort((a, b) => F[a.id].layer - F[b.id].layer || b.g - a.g);
  const base = known.filter((i) => F[i.id].layer === 0);
  let rest = known.filter((i) => F[i.id].layer > 0);
  if (rest.length > max) { const keep = new Set([...rest].sort((a, b) => F[b.id].layer - F[a.id].layer || b.g - a.g).slice(0, max)); rest = rest.filter((i) => keep.has(i)); }
  const seasoning = rest.filter((i) => F[i.id].layer === 5);
  const big = rest.filter((i) => F[i.id].size > 60 && F[i.id].layer < 5);
  let out = '';
  for (const b of base) { const f = F[b.id]; out += scatter(f, Math.min(limit(f), Math.max(1, Math.round((b.g / f.per) * share))), spot, hash(b.id)); }
  const small = rest.filter((i) => !big.includes(i) && F[i.id].layer < 5);
  const thin = 1 / Math.sqrt(Math.max(1, small.length + big.length * 0.6) / 1.6);
  for (const i of small) { const f = F[i.id]; out += scatter(f, Math.min(limit(f), Math.max(2, Math.round((i.g / f.per) * share * Math.min(1, thin)))), spot, hash(i.id)); }
  big.forEach((i, k) => {
    const f = F[i.id], a = -0.7 + (k * Math.PI * 2) / Math.max(big.length, 1);
    const off = big.length > 1 ? spot.r * 0.48 : small.length && f.layer === 4 ? spot.r * 0.4 : 0;
    const s = { cx: spot.cx + Math.cos(a) * off, cy: spot.cy + Math.sin(a) * off, r: big.length > 1 ? spot.r * 0.55 : spot.r };
    const n = f.layer === 4 && f.size > 80 ? 1 : Math.max(1, Math.min(big.length > 1 ? 3 : limit(f), Math.round((i.g / f.per) * share)));
    out += scatter(f, n, s, hash(i.id));
  });
  for (const i of seasoning) { const f = F[i.id]; out += scatter(f, Math.min(260, Math.round(i.g / f.per)), spot, hash(i.id)); }
  return out;
}

const BED: Record<string, [string, string]> = {
  couscous: ['#f3cf7a', ''], bulgur: ['#dba75a', ''], tarhona: ['#dba75a', ''], polenta: ['#ffd659', ''], mash: ['#fbe08f', ''], rice: ['#efeadd', ''],
  'risotto-rice': ['#f4e6bf', ''], 'milk-rice': ['#fff6e4', ''], semolina: ['#fff1c9', ''], oats: ['#efdcb4', ''], orzo: ['#f0cd7e', ''],
};
const STRANDS: Record<string, [string, string, number]> = {
  spaghetti: ['#f8d57c', '#dba23a', 7], 'ribbon-noodles': ['#fbe09a', '#dfae4a', 13], 'rice-noodles': ['#fbf6ea', '#dfd5bd', 7], 'egg-noodles': ['#fbd268', '#d9962c', 8],
};
const RED = ['tinned-tomatoes', 'passata'];
/** The colour of whatever liquid holds the dish together. */
function sauce(ids: string[]): string | null {
  const any = (...x: string[]) => x.some((i) => ids.includes(i));
  if (any(...RED)) return '#d9422b';
  if (any('curry') && any('half-cream', 'coconut-milk')) return '#f2bd3f';
  if (any('sweet-sour-sauce')) return '#e8743a';
  if (any('pesto')) return '#8bb24a';
  if (any('spinach', 'creamed-spinach', 'fresh-spinach') && any('half-cream', 'cream-cheese')) return '#8fbf6a';
  if (any('creamed-spinach')) return '#5f9c4c';
  if (any('gorgonzola')) return '#f4efcf';
  if (any('half-cream', 'single-cream', 'cream', 'creme-fraiche', 'sour-cream')) return '#fff0d2';
  if (any('soy-sauce', 'hoisin')) return '#a9683a';
  return null;
}
const SOUP: Record<string, string> = {
  'pumpkin-soup': '#ff9b2f', minestrone: '#e0693a', 'red-lentil-soup': '#f0873a', 'pea-soup': '#86bf4f', 'broccoli-soup': '#9cc46a', 'leek-potato-soup': '#f0e8b4',
  'potato-soup-frankfurters': '#f3d98a', 'bean-noodle-soup': '#e9b566', 'chicken-noodle-soup': '#f6d67a', flaedlisuppe: '#efc35f',
  'lentil-privarok': '#b98a52', 'bean-privarok': '#f5e2bd', privarok: '#fff0d8', 'chilli-con-carne': '#b93a24',
};
const items = (r: Recipe, skip: string[] = []): Item[] => r.ingredients.filter((i) => !i.optional && !skip.includes(i.id)).map((i) => ({ id: i.id, g: i.grams ?? 20 }));

/** Finished dishes that do not look like the sum of their ingredients. */
const MADE: Record<string, (r: Recipe) => string> = {
  'halloumi-couscous': () => V.plate() + el(200, 202, 138, 138, '#f3cf7a') + scatter(F.couscous, 230, { ...round, r: 138 }, 4) + scatter(F.courgette, 9, round, 2) + scatter(F.rocket, 13, round, 3) + scatter(F.avocado, 5, { ...round, r: 100 }, 6) + hall(135, 215, 25) + hall(170, 268, -8) + hall(262, 235, -60) + dollop()(210, 138, 0) + scatter(F.pistachios, 20, { cx: 210, cy: 160, r: 85 }, 2),
  pancakes: () => V.plate() + [-62, 0, 62].map((d) => rolled('#f8d582', '#c98a35', '#e0a44a', '#fff')(196, 204 + d, -12)).join('') + scatter(F.quark, 3, { cx: 285, cy: 285, r: 40 }, 3) + scatter(F.raisins, 9, { cx: 270, cy: 290, r: 62 }, 5) + scatter(F['icing-sugar'], 80, round, 5),
  kaiserschmarrn: () => V.plate() + scatter(food(cube('#f9d98c', '#b9772e', '#fff0c2', 46, 38), 46, 3, 1), 17, { cx: 185, cy: 210, r: 122 }, 4) + scatter(F.raisins, 12, round, 8) + F['apple-sauce'].draw(275, 125, 0) + scatter(F['icing-sugar'], 90, round, 5),
  'potato-pancakes': () => V.plate() + [[145, 165], [225, 250], [135, 262]].map(([x, y]) => disc('#e9a93a', '#9c5a14', '#ffd987', 58)(x, y, 2)).join('') + F['apple-sauce'].draw(272, 145, 0),
  'couscous-patties': () => V.plate() + [[140, 160], [215, 215], [130, 250]].map(([x, y]) => disc('#e3a746', '#96591a', '#8fbf4f', 50)(x, y, 1)).join('') + F.yoghurt.draw(275, 135, 0) + scatter(F.cucumber, 5, { cx: 255, cy: 292, r: 62 }, 4),
  'roesti-bacon-egg': (r) => V.plate() + F.roesti.draw(200, 200, 2) + scatter(F.bacon, 14, round, 4) + eggFried(160, 170, 10) + eggFried(245, 235, 150) + pieces(items(r, ['roesti', 'bacon', 'egg', 'cucumber', 'gherkins']), round),
  'courgette-frittata': () => V.pan() + el(190, 190, 140, 140, '#c98a2c') + el(190, 188, 134, 134, '#ffd565') + scatter(F.courgette, 14, { cx: 190, cy: 190, r: 124 }, 3) + scatter(F['frozen-peas'], 16, { cx: 190, cy: 190, r: 124 }, 6) + scatter(F.feta, 9, { cx: 190, cy: 190, r: 118 }, 9),
  'quesadillas-chicken': () => V.plate() + folded('#f8dca0', '#c98f45', '#d79c4c', '#ffcf55')(185, 150, -14) + folded('#f8dca0', '#c98f45', '#d79c4c', '#ffcf55')(205, 245, -4) + F['sour-cream'].draw(290, 130, 0),
  'bean-quesadillas': () => V.plate() + folded('#f8dca0', '#c98f45', '#d79c4c', '#a72b38')(180, 150, -14) + folded('#f8dca0', '#c98f45', '#d79c4c', '#ffcf55')(195, 245, -4) + scatter(F.avocado, 4, { cx: 290, cy: 150, r: 52 }, 2),
  'hummus-wraps': () => V.plate() + [-54, 22, 96].map((d) => rolled('#fbe6bb', '#d3a25d', '#d79c4c', '#ff9a35')(196, 178 + d, -14)).join('') + scatter(F.lettuce, 2, { cx: 300, cy: 120, r: 40 }, 2),
  'halloumi-pita': () => V.plate() + folded('#fbe3b0', '#c98f45', '#d79c4c', '#93cf5a')(190, 165, -12) + folded('#fbe3b0', '#c98f45', '#d79c4c', '#93cf5a')(205, 265, -6) + hall(180, 200, -12) + hall(205, 300, -6) + F.yoghurt.draw(288, 118, 0),
  'pear-burger': () => V.plate() + burger(178, 190, 0) + scatter(F.pear, 3, { cx: 285, cy: 290, r: 46 }, 2) + scatter(F.rocket, 4, { cx: 290, cy: 125, r: 44 }, 5),
  'pita-pizzas': () => V.board() + [[125, 195], [275, 195]].map(([x, y], k) => el(x + 5, y + 9, 80, 80, SH) + el(x, y, 80, 80, '#e0a955') + el(x, y, 67, 67, '#d9422b') + scatter(F.mozzarella, 5, { cx: x, cy: y, r: 60 }, 3 + k) + scatter(F.sweetcorn, 12, { cx: x, cy: y, r: 60 }, 6 + k) + scatter(F.mushrooms, 3, { cx: x, cy: y, r: 58 }, 8 + k)).join(''),
  flammkuchen: () => V.board() + box(204, 206, 320, 232, 34, SH) + box(200, 198, 320, 232, 34, '#d99a45') + box(200, 198, 292, 204, 26, '#fff7e8') + scatter(F.courgette, 12, { cx: 200, cy: 198, r: 118 }, 3) + scatter(F.bacon, 22, { cx: 200, cy: 198, r: 128 }, 5) + scatter(F.onion, 16, { cx: 200, cy: 198, r: 128 }, 8),
  kaeseschnitten: () => V.plate() + topped('#ffc83d', '#ffe490')(145, 165, -10) + topped('#ffc83d', '#ffe490')(240, 205, 8) + scatter(F.pear, 3, { cx: 140, cy: 285, r: 42 }, 2) + scatter(F.gherkins, 4, { cx: 262, cy: 302, r: 38 }, 5),
  'toast-hawaii': () => V.plate() + [[145, 165, -10], [240, 235, 8]].map(([x, y, a]) => topped('#ffc83d', '#ffe490')(x, y, a) + `<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#ffe24a" stroke-width="13"/>`).join('') + scatter(F['veg-sticks'], 5, { cx: 285, cy: 120, r: 45 }, 4),
  'ham-cheese-toasties': () => V.plate() + [[140, 160, -12], [215, 235, 10]].map(([x, y, a]) => bread('#eebd6a', '#a9661a', '#c98a35')(x + 5, y + 9, a) + bread('#f6cf86', '#b9772e', '#d99f4d')(x, y, a)).join('') + scatter(F.cucumber, 5, { cx: 290, cy: 145, r: 50 }, 4) + scatter(F['veg-sticks'], 4, { cx: 135, cy: 295, r: 36 }, 4),
  'egg-cheese-toasts': () => V.plate() + topped('#ffd84a', '#fff0a8')(145, 170, -10) + topped('#ffd84a', '#fff0a8')(235, 230, 8) + scatter(F.lettuce, 4, { cx: 288, cy: 130, r: 48 }, 4) + scatter(F['spring-onion'], 14, { cx: 190, cy: 200, r: 80 }, 4),
  'tuna-toasts': () => V.plate() + [[145, 165, -10], [235, 225, 8]].map(([x, y, a]) => topped('#f3d3b4', '#fff0dc')(x, y, a) + scatter(F.sweetcorn, 9, { cx: x, cy: y, r: 36 }, 4)).join('') + scatter(F.cucumber, 4, { cx: 285, cy: 125, r: 44 }, 4),
  'avocado-bread-egg': () => V.plate() + [[145, 165, -10], [235, 225, 8]].map(([x, y, a]) => topped('#b9d45e', '#e2ee9e')(x, y, a) + eggHalf(x, y, a)).join('') + scatter(F.radishes, 6, { cx: 285, cy: 125, r: 48 }, 4),
  lasagne: () => V.dish('#c9502f') + slab('#f7c65a', '#8f2a1a', '#d98a2e', 250)(200, 200, 0) + scatter(F.basil, 3, { cx: 200, cy: 200, r: 50 }, 4),
  'pasta-bake': (r) => V.dish('#f3c65c') + scatter(F.pasta, 46, { cx: 200, cy: 200, r: 140 }, 4) + pieces(items(r, ['pasta', 'egg', 'half-cream', 'milk']), { cx: 200, cy: 200, r: 128 }) ,
  'cauliflower-gratin': (r) => V.dish('#f9dc8e') + pieces(items(r), { cx: 200, cy: 200, r: 132 }),
  'spinach-waehe': () => V.tin('#ffdf8c') + scatter(F.spinach, 26, round, 3) + scatter(F.ricotta, 13, round, 6),
  'fruit-waehe': () => V.tin('#ffe3a0') + scatter(food(wedge('#ffb04d', '#ff8a2e', '#d9602a'), 40, 2, 1), 24, { ...round, r: 138 }, 3) + scatter(F.almonds, 26, round, 6),
  fondue: () => V.pot('#ffdf80').replace('<ellipse cx="203.0" cy="205.0"', '<ellipse cx="200" cy="200" rx="164" ry="164" fill="#c8362b"/><ellipse cx="203.0" cy="205.0"') + swirl('#fff0b8') + scatter(food(cube('#fbe6bd', '#b9702a', '#fff6e0', 44, 40), 44, 3, 1), 4, { cx: 185, cy: 190, r: 80 }, 5) + ln('M0 0L130-130', '#8f979d', 7, 215, 200),
  raclette: () => V.plate() + scatter(F.potato, 9, { cx: 170, cy: 215, r: 100 }, 4) + pa('M-96 0Q-88-62-10-66 74-70 92-8 98 44 58 42 48 78 32 44 6 58-14 48-34 90-48 46-96 48-96 0Z', '#e9a92e', 184, 196) + pa('M-92-4Q-84-60-10-64 70-68 88-10 92 38 54 36 44 68 30 38 4 52-16 42-34 82-46 40-90 42-92-4Z', '#ffd560', 182, 192) + scatter(F.gherkins, 5, { cx: 290, cy: 130, r: 44 }, 4) + scatter(F.mushrooms, 3, { cx: 285, cy: 280, r: 40 }, 4),
  'birchermuesli': (r) => V.bowl('#fdeedd') + pieces(items(r, ['yoghurt', 'milk', 'wholegrain-bread', 'butter', 'lemon']), round),
  prazenica: (r) => V.plate() + scatter(food(blob('#ffd94f', '#fff0a0'), 34, 3, 1), 26, { cx: 180, cy: 205, r: 112 }, 4) + scatter(F['spring-onion'], 10, { cx: 180, cy: 205, r: 90 }, 4) + F.bread.draw(285, 135, 20) + pieces(items(r, ['egg', 'bread', 'butter', 'onion']), { cx: 262, cy: 285, r: 60 }),
  'steamed-buns-poppy': () => V.plate() + [[150, 165], [245, 205], [150, 270]].map(([x, y]) => ball('#fff3dc', '#cfb98c', '#fff', 56)(x, y, 0)).join('') + scatter(F.poppy, 240, round, 5) + scatter(F.berries, 6, { cx: 275, cy: 295, r: 42 }, 4),
  'gschwellti': (r) => V.plate() + scatter(food(ball('#d9ab62', '#94692a', '#f0d5a0', 34), 68, 2, 1), 8, { cx: 180, cy: 205, r: 122 }, 4) + F.quark.draw(290, 130, 0) + dollop()(285, 135, 0) + pieces(items(r, ['potato', 'quark', 'veg-sticks']), { cx: 262, cy: 280, r: 64 }),
  'baked-potatoes': () => V.plate() + [[150, 160, -20], [235, 245, 15]].map(([x, y, a]) => el(x + 4, y + 8, 78, 52, SH, a) + el(x, y, 78, 52, '#b9823a', a) + el(x, y - 2, 54, 27, '#ffe79a', a) + `<g transform="translate(${x} ${y}) scale(.8)">${dollop()(0, 0, 0)}</g>`).join('') + scatter(F['white-beans'], 9, { cx: 285, cy: 135, r: 48 }, 4) + scatter(F['spring-onion'], 18, { cx: 195, cy: 200, r: 80 }, 6),
};

/** Toppings on bread, shown on a plate when finished and on a board while spreading. */
const two = (draw: (x: number, y: number, a: number, k: number) => string) => draw(142, 165, -10, 0) + draw(240, 232, 8, 1);
const slices = (x: number, y: number) => ({ cx: x, cy: y, r: 36 });
const toast = (top: string, light: string, more: (x: number, y: number, a: number) => string) => two((x, y, a) => bread('#d9a86a', '#8a4d1e', '#a8713a')(x, y, a) + topped(top, light)(x, y, a) + more(x, y, a));
const side = (id: string, n: number, k = 0) => scatter(F[id], n, k ? { cx: 128, cy: 292, r: 44 } : { cx: 288, cy: 122, r: 48 }, 4);
const TOASTS: Record<string, () => string> = {
  'bread-butter-jam': () => two((x, y, a, k) => zopfSlice(x, y, a) + (k ? pa('M-34 14Q-38-2-22-10-10-24 4-15 20-24 28-8 38 0 32 14 10 24-34 14Z', '#c2263f', x, y, a) + el(x - 10, y - 2, 9, 4, '#f08a98', a) : pa('M-34 14Q-38-2-22-10-10-24 4-15 20-24 28-8 38 0 32 14 10 24-34 14Z', '#ffe27a', x, y, a) + el(x - 10, y - 2, 9, 4, '#fff6c4', a))) + side('fruit', 6),
  'peanut-banana-toast': () => toast('#c98a45', '#e9bb80', (x, y) => scatter(F.banana, 5, slices(x, y), 3)) + side('banana', 3),
  'ricotta-berry-toast': () => toast('#fffdf6', '#fff', (x, y) => scatter(F.berries, 7, slices(x, y), 3)) + side('berries', 5),
  'cream-cheese-cucumber-bread': () => toast('#fffdf6', '#fff', (x, y) => scatter(F.cucumber, 4, slices(x, y), 3)) + side('fruit', 6),
  'cottage-cheese-bread': () => toast('#fffdf6', '#fff', (x, y) => scatter(F['cottage-cheese'], 16, slices(x, y), 3) + scatter(F.chives, 8, slices(x, y), 6)) + side('pepper', 7),
  'avocado-toast': () => toast('#b9d45e', '#e2ee9e', (x, y) => scatter(F.avocado, 2, slices(x, y), 3)) + side('cucumber', 5),
  'egg-spread-bread': () => toast('#ffe58a', '#fff6cf', (x, y) => scatter(food(cube('#fff', '#ddd5bd', '#fff', 13, 11), 13, 1, 1), 9, slices(x, y), 3) + scatter(F.chives, 10, slices(x, y), 6)) + side('radishes', 7),
};
const muffin = (top: string, light: string, bits: string, n: number): Piece => (x, y) => el(x + 4, y + 7, 47, 47, SH) + el(x, y, 47, 47, '#b9702a') + el(x, y - 1, 42, 42, top) + el(x - 13, y - 14, 13, 9, light) + scatter(F[bits], n, { cx: x, cy: y, r: 32 }, n + x);
const three = (p: Piece) => p(145, 150, 0) + p(255, 185, 0) + p(168, 262, 0);
const stack = (x: number, y: number) => disc('#e9b04e', '#a9661a', '#ffdf97', 62)(x, y, 1);
Object.assign(MADE, {
  ...Object.fromEntries(Object.entries(TOASTS).map(([id, draw]) => [id, () => V.plate() + draw()])),
  'fruit-cheese-plate': () => V.board() + scatter(F['cheese-slices'], 4, { cx: 130, cy: 140, r: 62 }, 4) + scatter(F.apple, 6, { cx: 270, cy: 135, r: 62 }, 2) + scatter(F.cucumber, 6, { cx: 125, cy: 265, r: 58 }, 5) + F['wholegrain-bread'].draw(225, 245, 12) + scatter(F.berries, 7, { cx: 320, cy: 265, r: 44 }, 4),
  'weekend-bakery-spread': () => V.board() + zopfSlice(115, 125, -8) + F.bread.draw(225, 140, 10) + scatter(F.salami, 4, { cx: 320, cy: 130, r: 46 }, 4) + eggHalf(105, 220, 20) + eggHalf(165, 275, -30) + scatter(F['cheese-slices'], 3, { cx: 240, cy: 255, r: 44 }, 3) + scatter(F.radishes, 5, { cx: 322, cy: 270, r: 44 }, 4) + scatter(F.avocado, 2, { cx: 310, cy: 205, r: 30 }, 4),
  'scrambled-eggs': () => V.plate() + F['wholegrain-bread'].draw(155, 165, -10) + scatter(food(blob('#ffd94f', '#fff0a0'), 34, 3, 1), 18, { cx: 215, cy: 225, r: 92 }, 4) + side('cucumber', 5) + side('pepper', 4, 1),
  'boiled-eggs-fingers': () => V.plate() + eggHalf(135, 145, 10) + eggHalf(215, 125, -30) + [0, 1, 2, 3].map((k) => cube('#d9a86a', '#8a4d1e', '#f0cc98', 104, 24)(165, 208 + k * 30, -6)).join('') + scatter(F['veg-sticks'], 6, { cx: 288, cy: 215, r: 58 }, 4),
  'egg-muffins': () => V.plate() + three(muffin('#ffd565', '#fff0b0', 'frozen-peas', 7)) + scatter(F.pepper, 4, { cx: 275, cy: 290, r: 44 }, 5),
  'banana-muffins': () => V.plate() + three(muffin('#dda55a', '#f6d49a', 'berries', 4)) + scatter(F.banana, 3, { cx: 278, cy: 285, r: 36 }, 5),
  'banana-pancakes': () => V.plate() + stack(150, 165) + stack(225, 215) + stack(150, 262) + F.yoghurt.draw(285, 135, 0) + scatter(F.berries, 9, { cx: 230, cy: 235, r: 80 }, 3),
  'french-toast': () => V.plate() + two((x, y, a) => bread('#efb95a', '#a9661a', '#d0903a')(x, y, a)) + scatter(F['cinnamon-sugar'], 60, round, 5) + side('fruit', 6) + side('berries', 5, 1),
  'baked-oats-berries': () => V.dish('#e0ae62') + scatter(F.oats, 80, { cx: 200, cy: 200, r: 126 }, 4) + scatter(F.berries, 20, { cx: 200, cy: 200, r: 122 }, 6) + scatter(F.banana, 6, { cx: 200, cy: 200, r: 110 }, 9),
});

/** Bakes: a golden top in an oven dish, with what is inside showing through. */
const OVAL: Spot = { cx: 200, cy: 200, r: 128 };
const wide = (f: Food, n: number, sd: number) => `<g transform="translate(200 200) scale(1.2 .86) translate(-200 -200)">${scatter(f, n, { ...OVAL, r: 134 }, sd)}</g>`;
const crust = (c: string, spots: string, n = 14) => V.dish(c) + wide(food(blob(spots, 'rgba(255,255,255,.35)'), 34, 1, 1), n, 7);
const cheesy = (n = 60) => wide(F['grated-cheese'], n, 5);
const discs = (c: string, d: string, r = 27) => { let o = ''; for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const x = 66 + i * 45 + (j % 2 ? 10 : -8), y = 108 + j * 60; o += el(x + 3, y + 4, r, r, SH) + el(x, y, r, r, d) + el(x - 1, y - 1, r - 4, r - 4, c); } return o; };
/** A round cake with one slice pulled out. */
const cake = (rim: string, top: string, inside: string) => el(212, 218, 182, 182, SH) + el(200, 200, 182, 182, '#fff') + el(204, 208, 156, 156, SH) + el(200, 200, 154, 154, rim) + el(200, 200, 138, 138, top) + inside;
const trayOf = (piece: Piece) => box(208, 214, 372, 300, 26, SH) + box(200, 200, 372, 300, 26, '#8f979d') + box(200, 200, 344, 272, 16, '#fbf4e4') + [[100, 125], [200, 120], [300, 128], [98, 208], [203, 204], [304, 212], [150, 286], [255, 286]].map(([x, y], i) => piece(x, y, i * 40)).join('');
const cookie: Piece = (x, y, a) => el(x + 3, y + 5, 42, 42, SH) + el(x, y, 42, 41, '#a9662a') + el(x, y - 1, 39, 38, '#d79a50') + scatter(F.oats, 9, { cx: x, cy: y, r: 32 }, a + 3) + scatter(F['stem-ginger'], 4, { cx: x, cy: y, r: 28 }, a + 5) + ln('M-20-6L-6 2 4-4M6 14L18 8', '#a9662a', 2.4, x, y, a);
const guetzli: Piece = (x, y, a) => el(x + 3, y + 5, 38, 38, SH) + el(x, y, 38, 37, '#d98a2c') + el(x, y - 1, 34, 33, '#ffb84f') + scatter(F['icing-sugar'], 26, { cx: x, cy: y, r: 32 }, a + 3) + ln('M-22-4L-8 4 2-6 14 4 24-2M-6 20L2 8', '#fff1d2', 3.4, x, y, a);
const wrapsOf = (fill: string, n = 3) => (n > 2 ? [-54, 22, 96] : [-30, 60]).map((d) => rolled('#fbe6bb', '#d3a25d', '#d79c4c', fill)(188, 176 + d, -14)).join('');
const little = (x: number, y: number, r: number, c: string) => el(x + 4, y + 6, r, r, SH) + el(x, y, r, r, '#fff') + el(x, y, r - 7, r - 7, c);
/** Rice on one side, the rest beside it: how curries and glazed dishes are served. */
const riceSide = (r: Recipe, c: string, bowl = false) => (bowl ? V.bowl('#fffdf6') : V.plate()) + el(142, 172, 98, 100, '#efeadd', 20) + scatter(F.rice, 150, { cx: 138, cy: 168, r: 98 }, 4)
  + pa('M-20-118Q46-136 92-84 136-22 112 48 74 112 4 116-58 112-86 74-40 58-26 8-10-34-34-70-44-104-20-118Z', c, 208, 210) + pieces(items(r, ['rice', 'yoghurt', 'oil', 'onion', 'cucumber']), { cx: 240, cy: 226, r: 94 }, 0.7, 5);
const glazed = '#a35a22';
/** Rings of soft roll with poppy seeds between them. */
const rollRing: Piece = (x, y) => el(x + 2, y + 4, 25, 23, SH) + el(x, y, 25, 23, '#c98a3f') + el(x, y - 1, 21, 19, '#fdf0cf') + el(x - 5, y - 6, 7, 4, '#fffaf0');
/** A slice seen from a little above: nuts and chocolate on top, pale layers and dark poppy seeds at the front. */
const pomposka = () => `<g transform="rotate(-6 200 200)">${box(206, 214, 236, 196, 16, SH) + box(200, 200, 236, 196, 14, '#f6dfae') + box(200, 158, 236, 112, 14, '#eec98a')
  + scatter(F['walnut-pieces'], 15, { cx: 200, cy: 158, r: 64 }, 4).replace(/^/, '<g transform="translate(200 158) scale(1.6 .8) translate(-200 -158)">') + '</g>' + ln('M0 0Q20-34 40 0T80 0T120 0T160 0T200 0', '#4d2a18', 8, 100, 158)
  + [232, 264].map((y) => box(200, y, 236, 9, 4, '#2b2732')).join('') + [217, 248, 282].flatMap((y) => [112, 154, 200, 244, 286].map((x, i) => el(x + (i % 2) * 3, y, 15, 6.5, '#fff8e4'))).join('')}</g>` + scatter(F.poppy, 60, { cx: 300, cy: 300, r: 50 }, 5);
/** Bread fried in egg: golden, with darker patches. */
const eggy = (spots: number[][]) => spots.map(([x, y, a]) => bread('#f4b93f', '#b3701f', '#d98f2b')(x, y, a) + `<g ${at(x, y, a)}>${el(-12, -12, 13, 7, '#ffdb80')}${el(14, 12, 10, 6, '#ffdb80')}</g>`).join('');
/** Flammkuchen on a board, with a pale cream base. */
const flamm = (more: string) => V.board() + box(204, 206, 320, 232, 34, SH) + box(200, 198, 320, 232, 34, '#d99a45') + box(200, 198, 292, 204, 26, '#fff7e8') + `<g transform="translate(200 198) scale(1.12 .82) translate(-200 -198)">${more}</g>`;
const on = (id: string, n: number, sd: number) => scatter(F[id], n, { cx: 200, cy: 198, r: 124 }, sd);
Object.assign(MADE, {
  'noodle-bake': () => crust('#f6cf6b', '#e2a03a') + wide(F.pasta, 44, 4) + wide(F.carrot, 9, 3) + wide(F['frozen-peas'], 26, 8) + cheesy(70),
  'tuna-pasta-bake': () => crust('#fbe3a4', '#e6b053') + wide(F.pasta, 40, 4) + wide(F.tuna, 9, 3) + wide(F.sweetcorn, 26, 8) + wide(F['frozen-peas'], 20, 6) + cheesy(50),
  'potato-mince-bake': () => V.dish('#c9803a') + discs('#fbdc82', '#d39a35') + wide(F.courgette, 8, 3) + cheesy(70) + wide(F['beef-mince'], 10, 6),
  'salmon-potato-bake': () => V.dish('#fff0cf') + wide(F.spinach, 13, 3) + wide(F.potato, 15, 5) + [[110, 150, 12], [230, 135, -10], [165, 235, 6], [290, 245, -14]].map(([x, y, a]) => F.salmon.draw(x, y, a)).join('') + wide(F.dill, 7, 6) + cheesy(26),
  'lasagne-homemade': () => V.dish('#c9502f') + slab('#f7c65a', '#8f2a1a', '#d98a2e', 168)(118, 196, 0) + slab('#f7c65a', '#8f2a1a', '#d98a2e', 128)(284, 208, 5) + wide(F['grated-cheese'], 40, 5),
  'lasagne-spinach': () => V.dish('#6da252') + slab('#fdeeb8', '#2f7a42', '#e9b655', 168)(118, 196, 0) + slab('#fdeeb8', '#2f7a42', '#e9b655', 128)(284, 208, 5) + wide(F.spinach, 5, 9) + wide(F.ricotta, 5, 4),
  'cottage-pie': () => crust('#f8d777', '#e0a03c', 10) + [110, 145, 180, 215, 250, 285].map((y, i) => ln('M0 0Q25-14 50 0T100 0T150 0T200 0T250 0T300 0', i % 2 ? '#d99a38' : '#fff0b4', 6, 50, y)).join('') + pa('M0-6Q40-22 92-2 104 44 70 66 20 74 0 66Z', '#7a4526', 36, 244) + scatter(F['frozen-peas'], 8, { cx: 82, cy: 280, r: 32 }, 4) + scatter(F.carrot, 3, { cx: 84, cy: 278, r: 34 }, 2),
  'french-potatoes': () => V.dish('#fbe6ae') + discs('#fbdc82', '#dca741') + [[105, 140, 10], [215, 165, -20], [310, 230, 30], [135, 255, -10]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) scale(.72)">${eggHalf(0, 0, a)}</g>`).join('') + wide(F.ham, 9, 6) + cheesy(40),
  'chicken-rice-bake': () => crust('#fbeec8', '#edc878', 8) + wide(F.rice, 150, 4) + wide(F.broccoli, 9, 3) + wide(F.chicken, 12, 8) + cheesy(40),
  'couscous-bake': () => V.dish('#f0c86c') + wide(F.couscous, 260, 4) + wide(F.courgette, 9, 3) + wide(F.pepper, 9, 8) + wide(F.chickpeas, 16, 6) + wide(F.feta, 15, 9),
  'rice-nakyp': () => crust('#fff1cf', '#f2c873', 12) + wide(F['milk-rice'], 150, 4) + wide(F.apricots, 14, 3) + scatter(F['icing-sugar'], 70, OVAL, 5),
  zemlovka: () => V.dish('#fbe7b8') + [0, 1, 2].flatMap((j) => [0, 1, 2, 3].map((i) => `<g transform="translate(${86 + i * 76} ${122 + j * 76}) scale(.72)">${zopfSlice(0, 0, j % 2 ? 12 : -10)}</g>`)).join('') + wide(F.apple, 10, 3) + wide(F.raisins, 14, 8) + scatter(F['cinnamon-sugar'], 80, OVAL, 5),
  'salmon-tray': () => trayOf(() => '') + wide(F['oven-potatoes'], 17, 4) + wide(F.courgette, 8, 3) + wide(F.pepper, 8, 8) + [[120, 165, 8], [245, 150, -12], [200, 252, 10]].map(([x, y, a]) => F.salmon.draw(x, y, a)).join('') + lemon(318, 262, 0),
  'eggy-bread': () => V.plate() + eggy([[128, 148, -12], [225, 158, 9], [170, 250, -4]]) + little(296, 268, 36, '#cf3f26'),
  pomposka: () => V.plate() + pomposka(),
  'salmon-wraps': () => V.plate() + wrapsOf('#ff9a74') + scatter(F.rocket, 4, { cx: 302, cy: 116, r: 44 }, 5) + scatter(F.cucumber, 3, { cx: 120, cy: 118, r: 26 }, 4),
  'fish-finger-wraps': () => V.plate() + wrapsOf('#eda63c', 2) + finger(150, 118, -12) + finger(238, 104, -8) + scatter(F.sweetcorn, 12, { cx: 300, cy: 175, r: 36 }, 4) + scatter(F.lettuce, 2, { cx: 285, cy: 300, r: 30 }, 2),
  'hoisin-wraps': () => V.plate() + wrapsOf('#8a4322') + scatter(F.cucumber, 4, { cx: 300, cy: 118, r: 42 }, 4) + scatter(F['spring-onion'], 14, { cx: 200, cy: 210, r: 100 }, 6),
  'crumbed-fish': (r: Recipe) => V.plate() + pieces(items(r, ['cod', 'breadcrumbs', 'parmesan', 'butter', 'lemon', 'oil']), { cx: 200, cy: 246, r: 104 }) + [[150, 135, -8], [238, 158, 10]].map(([x, y, a]) => fillet('#e9a943', '#f8d78e', '#a9661a')(x, y, a)).join('') + scatter(food(dot('#b9772e', 3), 6, 1, 1), 40, { cx: 195, cy: 146, r: 80 }, 3) + lemon(300, 215, 0),
  'steamer-dumplings': () => V.plate() + el(140, 262, 70, 58, '#efeadd') + scatter(F.rice, 90, { cx: 140, cy: 262, r: 66 }, 4) + [[125, 130, -14], [205, 112, 6], [165, 188, -4], [252, 172, 12]].map(([x, y, a]) => plump(x, y, a)).join('') + [[262, 262, 20], [215, 290, -14]].map(([x, y, a]) => pakChoi(x, y, a)).join('') + scatter(F.carrot, 5, { cx: 305, cy: 225, r: 40 }, 3) + little(308, 130, 34, '#5b2f18'),
  'coconut-chicken-curry': (r: Recipe) => riceSide(r, '#f0b83c', true),
  'cod-coconut-curry': (r: Recipe) => riceSide(r, '#f0b83c', true),
  'red-lentil-dal': (r: Recipe) => riceSide(r, '#e8953a', true) + `<g transform="translate(262 185) scale(.62)">${dollop()(0, 0, 0)}</g>`,
  'teriyaki-chicken': (r: Recipe) => riceSide(r, glazed),
  'teriyaki-salmon': (r: Recipe) => V.plate() + el(142, 158, 88, 78, '#efeadd') + scatter(F.rice, 130, { cx: 142, cy: 156, r: 84 }, 4) + pieces(items(r, ['rice', 'salmon', 'soy-sauce', 'honey', 'ginger', 'oil', 'cornflour']), { cx: 262, cy: 145, r: 72 }, 0.7) + [[165, 262, -8], [262, 238, 10]].map(([x, y, a]) => fillet('#c4602a', '#f0a066', '#7a3414')(x, y, a)).join('') + scatter(food(rice('#fff3d0', '#d9b978'), 8, 4, 1), 14, { cx: 215, cy: 250, r: 84 }, 4),
  'tofu-soy-rice': (r: Recipe) => riceSide(r, glazed),
  'soy-beef-rice': (r: Recipe) => riceSide(r, glazed) + scatter(F.cucumber, 5, { cx: 120, cy: 285, r: 42 }, 4),
  'flammkuchen-asparagus': () => flamm([[135, 130, 82], [235, 168, 96], [140, 212, 84], [245, 262, 98]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(1 .8)">${spear(0, 0, 0)}</g>`).join('') + on('bacon', 18, 5) + on('parmesan', 26, 7) + on('parsley', 5, 3)),
  'flammkuchen-pear': () => flamm(on('pear', 9, 3) + on('blackberries', 13, 6) + on('gorgonzola', 9, 8) + on('pine-nuts', 16, 5) + on('thyme', 4, 9)),
  'flammkuchen-mediterranean': () => flamm(on('courgette', 9, 3) + on('cherry-tomatoes', 7, 6) + on('feta', 12, 8) + on('olives', 11, 5) + on('onion', 8, 7) + on('basil', 4, 9)),
  'christmas-potato-salad': () => V.bowl('#fdf3cf') + scatter(F.potato, 26, { ...round, r: 146 }, 4) + scatter(F.carrot, 9, { ...round, r: 136 }, 3) + scatter(F.gherkins, 10, { ...round, r: 136 }, 8) + scatter(F.celeriac, 10, { ...round, r: 130 }, 6) + scatter(F['frozen-peas'], 20, { ...round, r: 140 }, 5) + scatter(food(blob('#fffbea', '#fff'), 34, 1, 1), 5, { ...round, r: 120 }, 9),
  'rump-steak-wedges': () => V.plate() + scatter(F['oven-potatoes'], 9, { cx: 145, cy: 150, r: 84 }, 4) + steak(180, 262, -8) + scatter(F.lettuce, 3, { cx: 288, cy: 150, r: 50 }, 3) + scatter(F.sweetcorn, 22, { cx: 285, cy: 152, r: 50 }, 5) + little(300, 262, 32, '#cf3f26'),
  'asparagus-homemade-hollandaise': () => V.plate() + scatter(F.potato, 7, { cx: 125, cy: 215, r: 66 }, 4) + [205, 238, 271, 304].map((x, i) => spear(x, 196 + (i % 2) * 8, 6)).join('') + pa('M-64-12Q-30-34 0-20 40-30 66-6 60 26 20 22-20 34-50 20-74 10-64-12Z', '#ffd95f', 252, 218, 4) + el(236, 212, 22, 6, '#fff0b0', 4),
  'steamer-teriyaki-bowl': (r: Recipe) => riceSide(r, glazed, true),
  'steamer-coconut-fish': (r: Recipe) => riceSide(r, '#f6cf6a', true),
  'steamer-hoisin-tofu': (r: Recipe) => riceSide(r, '#7a3c20', true),
  'chocolate-raspberry-tart': () => cake('#9a6330', '#4d2a18', scatter(food(blob('#fffaf2', '#fff'), 34, 1, 1), 15, { ...round, r: 118 }, 5) + scatter(F.raspberries, 40, { ...round, r: 136 }, 3)),
  'apricot-waehe': () => V.tin('#ffe3a0') + [[0, 0], ...Array.from({ length: 7 }, (_, i) => [Math.cos(i * 0.898) * 58, Math.sin(i * 0.898) * 58]), ...Array.from({ length: 13 }, (_, i) => [Math.cos(i * 0.483) * 116, Math.sin(i * 0.483) * 116])].map(([x, y], i) => apricot(200 + x, 200 + y, i * 28)).join(''),
  tiramisu: () => V.dish('#fff4dc') + `<g>${wide(food(blob('#fffaf0', '#fff'), 34, 1, 1), 20, 4)}</g>` + box(202, 203, 322, 238, 24, '#6b3d22') + wide(food(dot('#8a5633', 3), 6, 1, 1), 220, 5) + wide(food(dot('#4a2814', 3), 6, 1, 1), 160, 8) + box(292, 274, 142, 96, 8, '#fff') + box(296, 278, 128, 82, 6, '#e8d3ab') + ladyfinger(296, 262, 0) + ladyfinger(296, 294, 0),
  'ginger-oat-cookies': () => trayOf(cookie),
  'engadiner-nusstorte': () => cake('#b9772e', '#e2a950', [-96, -48, 0, 48, 96].map((d) => ln(`M${d}-${n1(Math.sqrt(130 ** 2 - d ** 2))}V${n1(Math.sqrt(130 ** 2 - d ** 2))}`, '#c98a36', 4, 200, 200) + ln(`M-${n1(Math.sqrt(130 ** 2 - d ** 2))} ${d}H${n1(Math.sqrt(130 ** 2 - d ** 2))}`, '#f3c878', 4, 200, 200)).join('') + pa('M0 0L150 40A156 156 0 0 1 108 112Z', '#8f4f1c', 200, 200) + scatter(F['walnut-pieces'], 9, { cx: 285, cy: 252, r: 36 }, 4)),
  'yoghurt-strawberry-cake': () => box(208, 214, 356, 296, 22, SH) + box(200, 200, 356, 296, 22, '#fff') + box(202, 204, 316, 256, 14, '#c98a3a') + box(200, 200, 312, 250, 14, '#f3c676') + wide(food(dot('#fbe0a6', 5), 10, 1, 1), 60, 6) + wide(F.strawberries, 24, 3) + wide(F['icing-sugar'], 80, 5),
  'orange-guetzli': () => trayOf(guetzli),
});

const stoveWith = (top: string[]) => V.oven() + box(200, 300, 270, 10, 5, '#8a4b12') + pa('M-112 0H112L98 38H-98Z', '#4a4d52', 200, 260) + box(200, 254, 228, 24, 12, '#e2a040') + [120, 155, 190, 225, 260, 290].map((x, k) => el(x, 246, 17, 8, top[k % 3])).join('');
/** The tool and the colour for each baking step. */
const dough = (r: Recipe) => (r.ingredients.some((i) => i.id === 'muscovado') ? '#d9a467' : r.id === 'orange-guetzli' ? '#ffc676' : '#f6dca4');
function bakingStep(r: Recipe, s: Step, list: Item[]): string | null {
  const flat = r.ingredients.some((i) => /flour$/.test(i.id)), biscuits = /cookies|guetzli/.test(r.id);
  const seen = list.filter((i) => !['flour', 'self-raising-flour', 'salt', 'water', 'milk', 'vinegar', 'cream', 'sugar', 'icing-sugar', 'baking-powder', 'cornflour'].includes(i.id));
  if (s.picture === 'bake') return stoveWith([biscuits ? '#d79a50' : '#e9b45c', '#f6d08a', r.id.startsWith('choc') ? '#7a4a2c' : '#e9b45c']);
  if (s.picture === 'mix') return V.bowl(flat ? dough(r) : r.id === 'tiramisu' ? '#fff6df' : '#8a5a38') + pieces(seen, round, 0.45, 4) + spoon;
  if (s.picture === 'whisk') return V.bowl(seen.some((i) => i.id === 'dark-chocolate') ? '#6b3d22' : seen.some((i) => i.id === 'cream') || !seen.length ? '#fffaf0' : '#ffe9ae', '#3a3a3c') + swirl('rgba(255,255,255,.6)') + whisk;
  if (s.picture === 'scoop' && biscuits) return trayOf((x, y) => ball(dough(r), '#b9813c', '#ffeccb', 26)(x, y, 0));
  if (s.picture === 'spread') return r.id === 'tiramisu' || r.id === 'yoghurt-strawberry-cake' ? V.dish(r.id === 'tiramisu' ? '#fff6df' : dough(r)) + pieces(seen, OVAL, 0.6, 3) : V.tin(flat ? dough(r) : '#6b3d22') + pieces(seen, round, 0.7, 3);
  if (s.picture === 'soak') return biscuits ? trayOf((x, y) => ball(dough(r), '#b9813c', '#ffeccb', 26)(x, y, 0)) : V.dish('#8d5a35') + [0, 1, 2, 3, 4, 5].map((i) => ladyfinger(120 + (i % 2) * 150, 130 + Math.floor(i / 2) * 66, 0)).join('');
  if (s.picture === 'simmer' || s.picture === 'boil') return V.pot('#c9782a') + pieces(seen.filter((i) => i.id !== 'butter'), round, 0.6) + scatter(food(bubble, 14, 5, 1), 12, round, 2);
  return null;
}

/** What fills a breakfast bowl. */
function creamy(r: Recipe): string {
  const has = (...x: string[]) => r.ingredients.some((i) => x.includes(i.id));
  if (has('cocoa')) return '#b07a52';
  if (r.id === 'smoothie-bowl') return '#cf5a88';
  if (has('semolina')) return '#fff1c9';
  if (has('wheat-biscuits')) return '#fdfbf4';
  if (r.steps.some((s) => s.picture === 'simmer')) return '#f1dfb8';
  return has('skyr', 'yoghurt', 'greek-yoghurt', 'half-fat-quark', 'cottage-cheese') ? '#fffaf0' : '#f3ebe0';
}
const FRUIT = ['banana', 'berries', 'apple', 'pear', 'mango', 'fruit'];
/** A bowl with the fruit gathered on one side and the crunchy things on the other. */
function bowlArt(r: Recipe): string {
  const all = items(r), fruit = all.filter((i) => FRUIT.includes(i.id)), cooked = r.steps.some((s) => s.picture === 'simmer') || r.tags.includes('make-ahead');
  const grain = all.find((i) => i.id === 'muesli') ?? all.find((i) => i.id === 'oats');
  let out = V.bowl(creamy(r));
  if (grain) out += cooked && grain.id === 'oats' ? scatter(F.oats, 60, { ...round, r: 146 }, 5) : scatter(F[grain.id], 46, { cx: 152, cy: 250, r: 76 }, 5);
  if (r.ingredients.some((i) => i.id === 'cottage-cheese')) out += scatter(F['cottage-cheese'], 60, { ...round, r: 140 }, 4);
  if (r.ingredients.some((i) => i.id === 'wheat-biscuits')) out += biscuit(150, 240, -20) + biscuit(205, 290, 10) + biscuit(135, 180, 35);
  if (r.ingredients.some((i) => i.id === 'chia')) out += scatter(F.chia, 200, { ...round, r: 148 }, 6);
  fruit.forEach((i, k) => {
    const a = -0.9 + (k - (fruit.length - 1) / 2) * 1.5, f = F[i.id];
    out += scatter(f, Math.min(fruit.length > 1 ? 7 : 11, Math.max(4, Math.round(i.g / f.per / 1.5))), { cx: 200 + Math.cos(a) * 66, cy: 200 + Math.sin(a) * 66, r: fruit.length > 1 ? 58 : 78 }, hash(i.id));
  });
  if (r.ingredients.some((i) => i.id === 'peanut-butter')) out += ln('M0 0Q30-26 58 0T116 0', '#c98a45', 13, 112, 232) + ln('M0 0Q26-20 50 0', '#e9bb80', 3, 122, 228);
  return out + pieces(all.filter((i) => ['walnuts', 'raisins', 'cinnamon', 'cocoa'].includes(i.id)), round, 1);
}
const toaster = box(210, 214, 300, 210, 44, SH) + box(200, 200, 300, 210, 44, '#c9ced2') + box(200, 194, 276, 180, 34, '#e6eaec') + [158, 238].map((y) => box(200, y, 220, 44, 14, '#3a3a3c') + box(200, y, 186, 26, 9, '#8a4d1e') + box(200, y - 2, 180, 20, 7, '#d9a86a')).join('') + box(358, 200, 22, 60, 9, '#3a3a3c');
const muffinTin = (c: string, bits: Item[]) => box(208, 214, 372, 268, 30, SH) + box(200, 200, 372, 268, 30, '#4a4d52') + [90, 200, 310].flatMap((x) => [138, 262].map((y) => el(x, y, 48, 48, '#2a2a2d') + el(x, y + 2, 42, 42, c) + pieces(bits, { cx: x, cy: y, r: 34 }, 0.06, 2))).join('');

/** The finished dish, seen from above. */
export function dishArt(r: Recipe): string {
  if (MADE[r.id]) return MADE[r.id](r);
  if (r.category === 'Bowls') return bowlArt(r);
  if (r.id === 'homemade-muesli') return V.bowl('#fffaf0') + scatter(F.muesli, 90, { cx: 165, cy: 235, r: 100 }, 5) + scatter(F.raisins, 9, { cx: 165, cy: 235, r: 80 }, 3) + scatter(F.fruit, 8, { cx: 258, cy: 145, r: 66 }, 4);
  const ids = r.ingredients.map((i) => i.id);
  if (SOUP[r.id]) {
    const smooth = ['pumpkin-soup', 'red-lentil-soup', 'pea-soup', 'broccoli-soup', 'leek-potato-soup'].includes(r.id);
    const inside = V.bowl(SOUP[r.id]);
    if (smooth) return inside + swirl('rgba(255,255,255,.55)') + pieces(items(r).filter((i) => ['mint', 'parsley', 'spring-onion', 'leek'].includes(i.id)), { ...round, r: 80 }) + scatter(food(cube('#eebd6a', '#a9661a', '#ffe3ae', 26, 24), 26, 3, 1), 7, { cx: 215, cy: 190, r: 76 }, hash(r.id));
    return inside + pieces(items(r, ['bread', 'rice', 'sour-cream', 'yoghurt', 'milk', 'half-cream', 'tinned-tomatoes', 'cheese-slices', 'potato']), round, 0.8, 5) + (ids.includes('potato') ? scatter(F.potato, 8, round, 4) : '');
  }
  const strand = ids.find((i) => STRANDS[i]), bed = ids.find((i) => BED[i]), wet = sauce(ids);
  const bowl = r.category.startsWith('Sweet') && bed && bed !== 'couscous';
  let out = bowl ? V.bowl(BED[bed][0]) : V.plate();
  const skip = [...RED, 'milk', 'half-cream', 'single-cream', 'cream', 'butter', 'garlic', 'flour', 'cornflour', 'sugar', 'lettuce', 'lemon'];
  const base = strand ?? bed ?? ids.find((i) => F[i]?.layer === 0);
  if (strand) out += strands(...STRANDS[strand]);
  else if (bed) out += (bowl ? '' : el(200, 202, 138, 138, BED[bed][0])) + scatter(F[bed] ?? F.polenta, bed === 'rice' || bed.includes('rice') ? 150 : 230, { ...round, r: 138 }, 4);
  else if (base) { const f = F[base]; if (wet) out += el(200, 202, 136, 134, wet); out += scatter(f, Math.min(limit(f), base === 'pasta' ? 62 : Math.round((r.ingredients.find((i) => i.id === base)!.grams ?? 100) / f.per)), { ...round, r: 138 }, hash(r.id)); }
  if ((strand || bed) && wet && !bowl) out += el(200, 198, 84, 78, wet);
  const pool = base && wet && (strand || bed) ? { cx: 200, cy: 200, r: 104 } : round;
  const top = items(r, [...skip, ...(base ? [base] : [])]);
  if (!base && wet && !RED.some((x) => ids.includes(x))) out += el(200, 204, 120, 112, wet);
  if (wet === '#d9422b') out += scatter(food(half('#b81f1f', '#f0503f'), 26, 2, 1), 6, { cx: 200, cy: 198, r: 66 }, 5);
  return out + pieces(top.length ? top : items(r), pool, base ? 0.62 : 0.8, base ? 4 : 5);
}

/** Shop products that the healthy eating page sets beside a recipe; null when there is no drawing of its own. */
export function shopArt(name: string): string | null {
  const glass = el(334, 88, 48, 48, SH) + el(328, 80, 48, 48, '#fff') + el(328, 80, 41, 41, '#ffab2e') + el(316, 68, 13, 9, '#ffd48a');
  if (/cereal/i.test(name)) return V.bowl('#f6ebdd') + scatter(food(ball('#7a4526', '#4a2814', '#b07a52', 15), 30, 1, 1), 44, { ...round, r: 140 }, 4) + (/juice/i.test(name) ? glass : '');
  if (/yoghurt/i.test(name)) return V.bowl('#f7bfcb') + swirl('rgba(255,255,255,.5)') + scatter(food(cluster, 13, 1, 1), 70, { cx: 160, cy: 240, r: 88 }, 5) + scatter(food(cube('#c98a3c', '#8a5a20', '#ecc07a', 24, 20), 24, 1, 1), 12, { cx: 160, cy: 240, r: 76 }, 3) + scatter(F.strawberries, 3, { cx: 265, cy: 145, r: 40 }, 4);
  if (/pizza/i.test(name)) return V.plate() + el(204, 208, 150, 150, SH) + el(200, 200, 150, 150, '#d99a45') + el(200, 200, 130, 130, '#d9422b') + scatter(food(blob('#ffd873', '#fff0b8'), 34, 1, 1), 26, { ...round, r: 134 }, 4) + scatter(F.salami, 9, { ...round, r: 122 }, 6) + [22, 82, 142].map((a) => ln('M-148 0H148', 'rgba(90,40,10,.35)', 3, 200, 200, a)).join('');
  return null;
}

/** One step: the tool that the action needs, with the ingredients that go in. */
export function stepArt(r: Recipe, index: number): string {
  const s: Step = r.steps[index];
  const before = r.steps.slice(0, index).flatMap((x) => x.uses);
  const grams = new Map(items(r).map((i) => [i.id, i.g]));
  const list = (ids: string[]): Item[] => [...new Set(ids)].filter((id) => F[id] || STRANDS[id]).map((id) => ({ id, g: grams.get(id) ?? 20 }));
  const own = list(s.uses.filter((id) => !['butter', 'garlic', 'lemon'].includes(id) || s.uses.length === 1));
  const now = own.some((i) => i.id !== 'butter') ? own : [...list(before).slice(-4), ...own];
  if (r.meal === 'baking') { const art = bakingStep(r, s, list(s.uses)); if (art) return art; }
  if (r.id === 'pancakes' && s.picture === 'fry') return V.pan() + disc('#f8d582', '#c98a35', '#e0a44a', 124)(190, 190, 1);
  if (r.id === 'pancakes' && s.picture === 'spread') return dishArt(r);
  if (/^flammkuchen-/.test(r.id) && s.picture === 'spread') return flamm(pieces(list(s.uses.filter((i) => !/dough|cream|fraiche/.test(i))), { cx: 200, cy: 198, r: 118 }, 0.8));
  if (r.id === 'pomposka' && s.picture === 'soak') return V.bowl('#fffaf0') + scatter(food(rollRing, 50, 3, 1), 14, { ...round, r: 138 }, 4);
  if (r.id === 'pomposka' && s.picture === 'spread') return V.dish('#fdf0cf') + wide(food(rollRing, 50, 3, 1), 22, 4) + wide(F.poppy, 260, 5) + wide(F['walnut-pieces'], 15, 6);
  if (r.id === 'eggy-bread' && s.picture === 'fry') return V.pan() + eggy([[140, 150, -10], [238, 160, 8], [185, 250, -3]]);
  if (r.id === 'eggy-bread' && s.picture === 'soak') return V.dish('#ffe08a') + swirl('rgba(255,255,255,.45)') + F.bread.draw(140, 200, -8) + bread('#ffd873', '#c98a35', '#f0b23c')(258, 205, 8);
  const early = r.meal === 'breakfast';
  const wet = early ? creamy(r) : sauce(s.picture === 'toss' ? [...before, ...s.uses] : s.uses.length ? s.uses : before);
  const dry = now.filter((i) => !STRANDS[i.id]);
  const inPan: Spot = { cx: 190, cy: 190, r: 124 };
  const noodles = now.find((i) => STRANDS[i.id]);
  const fill = (spot: Spot, share = 0.8) => (noodles ? strands(...STRANDS[noodles.id], spot.cx, spot.cy, spot.r) : '') + pieces(dry, spot, share);
  if (early) {
    if (s.picture === 'bake' && r.category === 'Bread and toast') return toaster;
    if (s.picture === 'spread' && TOASTS[r.id]) return V.board() + TOASTS[r.id]();
    if (s.picture === 'soak' && r.tags.includes('make-ahead')) return dishArt(r);
    if (s.picture === 'fry') {
      const c = { cx: 190, cy: 190, r: 112 };
      if (r.id === 'scrambled-eggs') return V.pan() + scatter(food(blob('#ffd94f', '#fff0a0'), 34, 3, 1), 24, c, 4);
      if (r.id === 'banana-pancakes') return V.pan() + stack(135, 145) + stack(245, 170) + stack(165, 252);
      if (r.id === 'french-toast') return V.pan() + [[140, 160, -10], [235, 225, 8]].map(([x, y, q]) => bread('#efb95a', '#a9661a', '#d0903a')(x, y, q)).join('');
    }
    if (s.picture === 'scoop') return r.id === 'baked-oats-berries' ? dishArt(r) : muffinTin(r.id === 'egg-muffins' ? '#ffd565' : '#e6bd7c', dry.filter((i) => ['frozen-peas', 'pepper', 'berries'].includes(i.id)));
  }
  switch (s.picture) {
    case 'serve': return dishArt(r);
    case 'fry': return V.pan(wet ?? undefined) + (now.length === 1 && now[0].id === 'egg' && !wet ? eggFried(140, 150, 10) + eggFried(240, 160, 80) + eggFried(190, 245, 200) : fill(inPan));
    case 'simmer': return V.pot(SOUP[r.id] ?? wet ?? '#f6e3b4') + fill(round, 0.6) + scatter(food(bubble, 14, 5, 1), 10, round, 2);
    case 'boil': return V.pot() + (s.uses.length === 1 && s.uses[0] === 'egg' ? [[150, 150, 20], [245, 165, -30], [165, 250, 70], [250, 255, 10]].map(([x, y, a]) => shell(x, y, a)).join('') : fill(round, 0.7)) + scatter(food(bubble, 14, 5, 1), 12, round, 2);
    case 'soak': if (early) return V.dish('#ffe394') + fill({ cx: 200, cy: 200, r: 130 }, 1);
      return V.bowl(BED[now[0]?.id]?.[0] ?? '#bfe3ee') + fill({ ...round, r: 140 }, 1) + steam;
    case 'mix': case 'toss': return V.bowl(wet ?? '#f1efe8', '#fff') + fill(round, 0.7) + (s.picture === 'mix' ? spoon : '');
    case 'whisk': return V.bowl('#ffe394', '#3a3a3c') + swirl('#fff4c8') + whisk;
    case 'scoop': return V.bowl(wet ?? '#f2b67a') + fill(round, 0.6) + spoon;
    case 'steam': return V.steamer() + pieces(dry, { cx: 200, cy: 200, r: 128 }, 0.8) + steam;
    case 'chop': return V.board() + pieces(dry, { cx: 165, cy: 200, r: 110 }, 0.6) + knife;
    case 'spread': return r.ingredients.some((i) => /dough|shortcrust/.test(i.id)) ? V.tin('#f6dca4') + pieces(dry.filter((i) => i.id !== 'shortcrust'), round, 0.7) : V.board() + pieces(dry, { cx: 200, cy: 200, r: 120 }, 0.6);
    case 'blend': return V.pot(SOUP[r.id] ?? wet ?? '#f3d98a') + swirl('rgba(255,255,255,.5)') + blender;
    case 'grill': return V.grill() + pieces(dry, { cx: 200, cy: 200, r: 138 }, 0.8);
    case 'squeeze': return V.bowl('#fff6b8') + lemon(165, 180, 0) + lemon(240, 235, 40);
    case 'bake': return stoveWith(r.tags.includes('sweet') ? ['#f0c070', '#e2a040', '#f6d08a'] : ['#ffd565', '#6dbb45', '#ff9a35']);
    default: return V.plate() + fill(round);
  }
}

const cache = new Map<string, string>();
/** Wraps a drawing as an image address, drawn once and kept. */
export function artUrl(key: string, draw: () => string): string {
  let url = cache.get(key);
  if (!url) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 440 440" width="880" height="880">${draw()}</svg>`;
    url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    cache.set(key, url);
  }
  return url;
}
