// Takes the comparison pictures for every look, and checks each look for text that does not fit.
// Usage after a build: PLAYWRIGHT=<path> node e2e/looks.mjs <folder for computer screenshots> ; then build again.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const out = process.argv[2]; mkdirSync('public/looks', { recursive: true });
const server = await preview({ preview: { port: 4174 }, logLevel: 'error' });
const browser = await chromium.launch(), bad = [];
const url = 'http://localhost:4174/';
const pages = { home: ['home', '.idea'], find: ['all', '.card'], recipe: ['halloumi-couscous', '.hero'], cook: ['halloumi-couscous-cook', '.cook'] };
async function run(look, width, height, take, scheme = 'light') {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: take ? 1.5 : 1, colorScheme: scheme })).newPage();
  page.on('pageerror', (e) => bad.push(`${look}: ${e.message}`));
  await page.clock.setFixedTime(new Date('2027-01-02T17:00:00')); 
  await page.addInitScript((l) => localStorage.setItem('cookbook:look', JSON.stringify(l)), look);
  const fits = async (name) => { const b = await page.evaluate(() => [document.documentElement.scrollWidth > innerWidth ? 'sideways' : '', ...[...document.querySelectorAll('h1,h2,h3,.pill,.solid,.modes button,.split')].filter((h) => !h.closest('.sr') && h.clientWidth > 1 && h.scrollWidth > h.clientWidth + 2).map((h) => h.textContent.slice(0, 40))].filter(Boolean).slice(0, 5)); if (b.length) bad.push(`${look} ${width} ${name}: ${b.join(' | ')}`); };
  await page.goto(url);
  for (const [name, [hash, wait]] of Object.entries(pages)) {
    await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForSelector(wait);
    if (name === 'cook') { await page.waitForTimeout(200); await page.keyboard.press('ArrowRight'); }
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(600); await fits(name);
    if (take === 'phone') await page.screenshot({ path: `public/looks/${look}-${name}.jpg`, type: 'jpeg', quality: 80 });
    else if (out) await page.screenshot({ path: `${out}/${look}-${name}-${width}${scheme[0]}.png` });
  }
  if (width === 360) {
    const ids = await page.evaluate(async () => (await (await fetch('./data/recipes.json')).json()).map((r) => r.id));
    for (const id of ids) { await page.evaluate((h) => { location.hash = h; }, id + '-cook'); await page.waitForTimeout(25); await fits(id); }
    await page.evaluate(() => { location.hash = 'all'; }); await page.waitForTimeout(300); await fits('all');
  }
  await page.context().close();
}
await Promise.all(['poster', 'gallery', 'night', 'picnic'].map(async (l) => { await run(l, 390, 800, 'phone'); await run(l, 1360, 860); await run(l, 360, 640, null, 'dark'); }));
await browser.close(); await server.close();
console.log(bad.length ? bad.slice(0, 40).join('\n') : 'Every look fits.'); process.exit(bad.length ? 1 : 0);
