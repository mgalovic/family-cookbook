// A dish that belongs to two meals: listed, found and planned under both, one favourite.
// Usage after a build: PLAYWRIGHT=<path> node e2e/two-meals.mjs <folder>
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const server = await preview({ preview: { port: 4177 }, logLevel: 'error' }), url = 'http://localhost:4177/', shots = process.argv[2];
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage(), errors = [];
page.setDefaultTimeout(5000); page.on('pageerror', (e) => errors.push(e.message));
const shot = async (n) => { await page.waitForTimeout(400); if (shots) await page.screenshot({ path: `${shots}/two-${n}.png` }); };
await page.goto(url + '#all');
for (const m of ['Dinner', 'Breakfast']) {
  await page.click(`.meal >> text=${m}`);
  for (const word of ['bundas', 'kenyer', 'vajicku', 'Bundás']) { await page.fill('#find-search', word); await page.waitForSelector('.card >> text=Eggy bread'); assert.equal(await page.textContent('.count b'), '1', `${m} ${word}`); }
}
await shot('find'); await page.click('.card a >> nth=0'); await page.click('.hero .heart'); await shot('recipe');
await page.click('.hero .line'); await shot('sheet');
assert.equal(await page.getAttribute('dialog .chips >> text=Breakfast', 'aria-pressed'), 'true');
await page.click('.day-row >> nth=1'); await page.waitForSelector('text=Planned: Tomorrow');
await page.click('.hero .line'); await page.click('dialog .chips >> text=Dinner'); await page.click('.day-row >> nth=2');
await page.goto(url + '#plan'); await page.waitForSelector('.dinner'); assert.equal(await page.locator('.dinner >> text=Eggy bread').count(), 2); await shot('plan');
await page.goto(url + '#shopping'); await page.waitForSelector('.tick'); assert.match(await page.textContent('.shop'), /Eggs.*10/s);
await page.goto(url + '#saved'); await page.waitForSelector('.card'); assert.equal(await page.locator('.card').count(), 1);
await page.goto(url + '#eggy-bread-cook'); await page.waitForSelector('.cook'); for (const i of [2, 3]) { await page.click('.cook-nav .solid'); await page.waitForTimeout(500); } await shot('dip'); await page.click('.cook-nav .solid'); await page.waitForTimeout(500); await shot('fry');
assert.deepEqual(errors, []); await browser.close(); await server.close(); console.log('One dish, two meals.'); process.exit(0);
