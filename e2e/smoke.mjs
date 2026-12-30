// Clicks through the built app on a phone and a computer. Needs `npm run build` first.
// Usage: PLAYWRIGHT=<path to playwright> node e2e/smoke.mjs [screenshot folder]
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const shots = process.argv[2];
const server = await preview({ preview: { port: 4173 }, logLevel: 'error' });
const url = 'http://localhost:4173/';
const browser = await chromium.launch();
const errors = [];
async function open(width, height, options = {}) {
  const page = await (await browser.newContext({ viewport: { width, height }, ...options })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = async (name) => { await page.waitForTimeout(450); if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} scrolls sideways`); };
  return { page, shot };
}
const all = JSON.parse(readFileSync('public/data/recipes.json', 'utf8')), book = (all.recipes ?? all).filter((r) => r.meal !== 'breakfast' && r.meal !== 'baking');
const dinners = String(book.length), mild = String(book.filter((r) => r.tomato === 'none').length);
async function phone() {
  const { page, shot } = await open(390, 800, { hasTouch: true, isMobile: true });
  await page.goto(url); await page.waitForSelector('.idea'); await shot('p1-home');
  const first = await page.textContent('.idea h2'); await page.click('text=Another idea'); assert.notEqual(await page.textContent('.idea h2'), first);
  await page.locator('.shelf').first().scrollIntoViewIfNeeded(); await page.evaluate(() => scrollBy(0, 420)); await shot('p2-shelves');
  const y = await page.evaluate(() => scrollY);
  await page.locator('.shelf').first().locator('.card a').first().click(); await page.waitForSelector('.hero'); await page.waitForFunction(() => scrollY === 0, null, { timeout: 2000 });
  await page.click('[aria-label=Back]'); await page.waitForSelector('.idea'); await page.waitForTimeout(200);
  assert.ok(Math.abs(await page.evaluate(() => scrollY) - y) < 40, 'keeps its place');
  await page.click('.tabbar >> text=Eat well'); await page.waitForSelector('.versus');
  await page.click('.tabbar >> text=Find'); await page.waitForSelector('.count'); assert.equal(await page.textContent('.count b'), dinners);
  await page.click('.slide >> text=No tomatoes'); assert.equal(await page.textContent('.count b'), mild); await shot('p3-find');
  await page.click('.note'); assert.equal(await page.textContent('.count b'), dinners);
  await page.click('.filterbtn'); await page.fill('#ingredient-search', 'cuketa'); await page.locator('.found button', { hasText: /^With$/ }).first().click();
  await page.locator('.sheet button', { hasText: /^Vegetarian$/ }).click(); await shot('p4-filters');
  await page.locator('.sheet footer .solid').click(); assert.ok(+(await page.textContent('.count b')) > 4); await shot('p5-results');
  await page.goto(url + '#halloumi-couscous'); await page.waitForSelector('.hero'); await shot('p6-recipe');
  await page.click('.hero .plain'); await shot('p7-health'); await page.keyboard.press('Escape');
  await page.click('.hero .heart'); await page.click('[aria-label="More portions"]'); assert.match(await page.textContent('.ing'), /235 g/);
  await page.locator('.ing').scrollIntoViewIfNeeded(); await shot('p8-ingredients');
  await page.click('.modes >> text=Two tabs'); await page.locator('.tabs >> text=Method').click(); await page.waitForTimeout(600); await shot('p9-tabs');
  await page.click('.modes >> text=Step by step'); await page.waitForSelector('.cook'); await shot('p10-start');
  await page.click('.cook-nav .solid'); await page.waitForTimeout(500); await page.click('.page:nth-child(2) .timerbtn'); await shot('p11-step');
  await page.click('.cook-nav .solid'); await page.waitForTimeout(500); await shot('p12-step');
  for (let i = 0; i < 4; i++) { await page.waitForTimeout(500); await page.click('.cook-nav .solid'); }
  await page.waitForSelector('.cook', { state: 'detached' }); assert.equal(await page.locator('.timers button').count(), 1);
  await page.goto(url + '#saved'); await page.waitForSelector('.card'); assert.equal(await page.locator('.card').count(), 1); await shot('p13-saved');
  await page.reload(); await page.waitForSelector('.card'); assert.equal(await page.locator('.card').count(), 1);
}
async function planning() {
  const { page, shot } = await open(390, 800, { hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] });
  await page.goto(url + '#halloumi-couscous'); await page.click('.hero .line'); await page.click('.day-row >> nth=1'); await page.waitForSelector('text=Planned: Tomorrow');
  await page.goto(url + '#plan'); await page.waitForSelector('.dinner'); assert.equal(await page.locator('.dinner').count(), 1);
  const before = await page.locator('.dinner').count(); await page.click('text=Fill weekday dinners'); const full = await page.locator('.dinner').count(); assert.ok(full >= 4 && full > before, `${full} dinners`);
  await page.click('text=Undo'); assert.equal(await page.locator('.dinner').count(), 1);
  await page.click('[aria-label="Choose a dinner"] >> nth=0'); await page.fill('#plan-search', 'rosti'); await page.click('dialog .row >> nth=0'); assert.equal(await page.locator('.dinner').count(), 2);
  await page.click('.day-tools [aria-label="More portions"] >> nth=1'); assert.match(await page.locator('.day-tools').nth(1).textContent(), /4 portions/); await shot('k1-plan');
  await page.goto(url); await page.waitForSelector('text=Planned for tonight');
  await page.goto(url + '#shopping'); await page.waitForSelector('.tick'); const things = await page.locator('.tick').count();
  assert.match(await page.locator('.tick', { hasText: /^Couscous/ }).first().textContent(), /240 g/);
  await page.fill('#own', 'Candles'); await page.keyboard.press('Enter'); assert.equal(await page.locator('.tick').count(), things + 1);
  await page.click('text=Copy the list'); await page.waitForSelector('text=Copied'); const text = await page.evaluate(() => navigator.clipboard.readText()); assert.equal(text.split('\n').length, things + 1); assert.ok(text.includes('- [ ] Halloumi, 2 packs') && text.endsWith('- [ ] Candles'), text);
  await page.locator('.tick', { hasText: /^Halloumi/ }).first().click(); await page.locator('.tick', { hasText: 'Candles' }).click(); await page.click('text=Shopping done'); assert.equal(await page.locator('.tick').count(), things - 1); await shot('k2-shopping');
  await page.click('.have summary'); await page.locator('.have li', { hasText: /^Halloumi/ }).locator('button').click(); assert.equal(await page.locator('.tick').count(), things);
  await page.reload(); await page.waitForSelector('.tick'); assert.equal(await page.locator('.tick').count(), things);
  await page.goto(url + '#kitchen'); await page.waitForSelector('.top .chips'); assert.match(await page.textContent('.top .chips'), /Halloumi/); await shot('k3-kitchen');
}
async function mornings() {
  const { page, shot } = await open(390, 800, { hasTouch: true, isMobile: true });
  await page.goto(url); await page.waitForSelector('.idea'); await page.click('.meal >> text=Breakfast'); await page.waitForSelector('text=An idea for the morning'); await shot('b1-home');
  await page.click('.tabbar >> text=Find'); assert.equal(await page.textContent('.count b'), '33'); await page.click('.slide >> text=Fruit'); assert.ok(+(await page.textContent('.count b')) < 33); await shot('b2-find');
  await page.reload(); await page.waitForSelector('.count'); assert.match(await page.textContent('.count'), /breakfast/);
  await page.goto(url + '#chia-mango'); await page.waitForSelector('.hero'); assert.match(await page.textContent('.hero'), /overnight/); await shot('b3-recipe');
  await page.click('text=Plan this breakfast'); await page.click('.day-row >> nth=1'); await page.waitForSelector('text=Planned: Tomorrow');
  await page.goto(url + '#plan'); await page.waitForSelector('.dinner'); assert.equal(await page.locator('.dinner').count(), 1);
  if (await page.locator('text=Same on all weekdays').count()) { await page.click('text=Same on all weekdays'); assert.ok(await page.locator('.dinner', { hasText: 'chia' }).count() >= 4); await shot('b4-plan'); await page.click('text=Undo'); assert.equal(await page.locator('.dinner').count(), 1); }
  await page.click('text=Fill weekday breakfasts'); assert.ok(await page.locator('.dinner').count() >= 4);
  await page.goto(url + '#shopping'); await page.waitForSelector('.tick'); assert.match(await page.textContent('.shop .week'), /breakfasts/); await shot('b5-shopping');
}
async function direct() {
  const { page, shot } = await open(360, 640, { colorScheme: 'dark' });
  await page.goto(url + '#chilli-con-carne-cook'); await page.waitForSelector('.cook'); await page.keyboard.press('ArrowRight'); await shot('s1-cook');
  await page.keyboard.press('Escape'); await page.waitForSelector('.cook', { state: 'detached' }); await shot('s2-dark');
  await page.click('[aria-label=Back]'); await page.waitForSelector('.idea'); await shot('s3-home');
  await page.goto(url + '#nothing-here'); await page.waitForSelector('.empty');
}
async function computer() {
  const { page, shot } = await open(1360, 860);
  await page.goto(url); await page.waitForSelector('.idea'); await shot('d1-home');
  await page.goto(url + '#all'); await page.waitForSelector('.card'); await shot('d2-find'); await page.click('.filterbtn'); await shot('d3-filters'); await page.keyboard.press('Escape');
  const turn = (sel) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).transform);
  await page.locator('.card').first().hover(); await page.waitForTimeout(700); assert.notEqual(await turn('.plate .dish'), 'none'); assert.equal(await turn('.plate'), 'none', 'the box behind the dish stays still'); await shot('d6-hover');
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.emulateMedia({ colorScheme: 'dark' }); assert.equal(await bg(), 'rgb(255, 255, 255)', 'light whatever the device asks for');
  await page.click('.tabbar >> text=Settings'); await shot('d7-settings'); await page.click('.choice >> text=Dark'); await page.reload(); await page.waitForSelector('.choice'); assert.equal(await bg(), 'rgb(18, 18, 18)', 'dark is remembered'); await page.click('.choice >> text=Light');
  await page.goto(url + '#carbonara'); await page.waitForSelector('.hero'); await shot('d4-recipe');
  await page.goto(url + '#pancakes-cook'); await page.waitForSelector('.cook'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500); await shot('d5-cook');
}
async function everyRecipe() {
  const { page } = await open(360, 700);
  await page.goto(url); await page.waitForSelector('.idea');
  const ids = await page.evaluate(async () => (await (await fetch('./data/recipes.json')).json()).map((r) => r.id));
  for (const id of ids) {
    await page.evaluate((h) => { location.hash = h; }, id + '-cook'); await page.waitForSelector(`.cook`); await page.waitForTimeout(15);
    const bad = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth > innerWidth, title: [...document.querySelectorAll('h1,h2')].some((h) => h.scrollWidth > h.clientWidth + 1) }));
    if (bad.wide || bad.title) errors.push(`${id} too wide ${JSON.stringify(bad)}`);
    await page.evaluate(() => { location.hash = 'saved'; }); await page.waitForSelector('.cook', { state: 'detached' });
  }
}
const outcome = await Promise.allSettled([phone(), planning(), mornings(), direct(), computer(), everyRecipe()]);
await browser.close(); await server.close();
for (const o of outcome) if (o.status === 'rejected') errors.push(o.reason.message);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('All screens work.'); process.exit(0);
