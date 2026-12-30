// Pictures of the main screens, light and dark, on three sizes; also checks that text fits.
// Usage after a build: PLAYWRIGHT=<path> node e2e/shots.mjs <folder>
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const server = await preview({ preview: { port: 4174 + (+process.argv[3] || 0) }, logLevel: 'error' });
const browser = await chromium.launch(), bad = [];
const url = `http://localhost:${4174 + (+process.argv[3] || 0)}/`;
const pages = { home: ['home', '.idea'], shelf: ['home', '.idea'], find: ['all', '.card'], filters: ['all', '.card'], group: ['group-vegan', '.card'], recipe: ['halloumi-couscous', '.hero'], method: ['halloumi-couscous', '.hero'], health: ['halloumi-couscous', '.hero'], tabs: ['carbonara', '.hero'], start: ['halloumi-couscous-cook', '.cook'], cook: ['halloumi-couscous-cook', '.cook'], settings: ['settings', 'main'], kitchen0: ['kitchen', '.top'], kitchen: ['kitchen', '.top'], pick: ['kitchen', '.top'], plan0: ['plan', '.days'], plan: ['plan', '.days'], choose: ['plan', '.days'], shopping: ['shopping', '.shop'], shopping2: ['shopping', '.shop'], evening: ['chilli-con-carne', '.hero'], bhome: ['home', '.idea'], bshelf: ['home', '.idea'], bfind: ['all', '.card'], bfilters: ['all', '.card'], brecipe: ['yoghurt-muesli-fruit', '.hero'], bcook: ['scrambled-eggs-cook', '.cook'], bgroup: ['group-evening-before', '.card'], bkitchen: ['kitchen', '.top'], cakes: ['home', '.idea'], cakefind: ['all', '.card'], cake: ['engadiner-nusstorte', '.hero'], cakecook: ['tiramisu-cook', '.cook'], steamer: ['steamer-dumplings', '.hero'], menu: ['steamer-teriyaki-bowl', '.hero'], steak: ['rump-steak-wedges', '.hero'], asian: ['group-asian', '.card'], bakes: ['group-bakes', '.card'], guide: ['healthy', '.guide'], versus: ['healthy', '.guide'], versus2: ['healthy', '.guide'], edit: ['roesti-bacon-egg-edit', 'main'] };
async function run(width, height, dark) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? 'light' : 'dark', reducedMotion: 'reduce' });
  // The device asks for the opposite, to prove that only the setting counts.
  const page = await context.newPage(), tag = `${width}${dark ? 'd' : 'l'}`;
  page.on('pageerror', (e) => bad.push(e.message));
  await page.clock.setFixedTime(new Date('2027-01-02T17:00:00'));
  await page.addInitScript((d) => { if (d && location.protocol !== 'about:') localStorage.setItem('cookbook:mode', '"dark"'); }, dark);
  const fits = async (name) => { const b = await page.evaluate(() => [document.documentElement.scrollWidth > innerWidth ? 'sideways' : '', ...[...document.querySelectorAll('h1,h2,h3,.pill,.solid,.modes button,.split')].filter((h) => h.clientWidth > 1 && h.scrollWidth > h.clientWidth + 2).map((h) => h.textContent.slice(0, 40))].filter(Boolean).slice(0, 5)); if (b.length) bad.push(`${tag} ${name}: ${b.join(' | ')}`); };
  for (const [name, [hash, wait]] of Object.entries(pages)) {
    await page.goto('about:blank'); await page.goto(url + '#' + hash); await page.waitForSelector(wait);
    if (name === 'filters') { await page.click('.slide >> text=Vegetarian'); await page.click('.filterbtn'); }
    if (name === 'health') await page.click('.hero .plain');
    if (name === 'bhome') await page.click('.meal >> text=Breakfast');
    if (name === 'cakes') await page.click('.meal >> text=Baking');
    if (name.startsWith('versus')) { const off = await page.evaluate((n) => { const all = [...document.querySelectorAll('.versus')]; all[n].scrollIntoView(); return all.filter((v) => { const y = [...v.querySelectorAll('dl')].map((d) => d.getBoundingClientRect().top); return Math.abs(y[0] - y[1]) > 1 || v.querySelectorAll('.plate img').length < 2; }).length; }, name === 'versus' ? 0 : 6); if (off) bad.push(`${tag} ${off} comparisons out of line`); }
    if (name === 'bfilters') await page.click('.filterbtn');
    if (name === 'shelf' || name === 'bshelf') await page.evaluate(() => scrollTo(0, 900));
    if (name === 'method' || name === 'menu') await page.evaluate(() => document.querySelector('.steps').scrollIntoView());
    if (name === 'tabs') await page.click('.modes >> text=Two tabs');
    if (name === 'kitchen') {
      await page.click('.top .solid');
      for (const t of ['Eggs', 'Bread', 'Carrots', 'Frozen peas', 'Butter', 'Bacon cubes', 'Short pasta', 'Grated cheese']) await page.locator('dialog .chips button', { hasText: new RegExp(`^${t}$`) }).click();
      await page.click('dialog footer .solid');
    }
    if (name === 'pick') await page.click('.top .solid');
    if (name === 'plan') { await page.click('text=Fill weekday breakfasts'); await page.click('text=Fill weekday dinners'); await page.evaluate(() => scrollTo(0, 0)); }
    if (name === 'choose') await page.click('.day-empty .link');
    if (name === 'shopping2') { await page.click('.tick >> nth=1'); await page.fill('#own', 'Candles'); await page.keyboard.press('Enter'); await page.click('.have summary'); await page.evaluate(() => scrollTo(0, 1e5)); }
    if (name === 'evening') await page.click('.hero .line');
    if (name === 'cook' || name === 'bcook') { await page.waitForTimeout(200); await page.keyboard.press('ArrowRight'); }
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(600); await fits(name);
    await page.screenshot({ path: `${out}/${name}-${tag}.png` });
  }
  await context.close();
}
await Promise.all((process.argv[3] ?? '390,800,1360').split(',').map(Number).flatMap((w) => [run(w, 820, false), run(w, 820, true)]));
await browser.close(); await server.close();
console.log(bad.length ? bad.join('\n') : 'Everything fits.'); process.exit(bad.length ? 1 : 0);
