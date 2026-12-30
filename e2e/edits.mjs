// Edits, comments and what happens to them when a new version of the site arrives.
// Usage after a build: PLAYWRIGHT=<path> node e2e/edits.mjs [screenshot folder]
import { createRequire } from 'node:module';
import { preview } from 'vite';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const shots = process.argv[2], server = await preview({ preview: { port: 4176 }, logLevel: 'error' }), url = 'http://localhost:4176/';
const browser = await chromium.launch(), errors = [];
const context = await browser.newContext({ viewport: { width: 390, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: 'block' });
let applied = [], renamed = false;
await context.route('**/data/applied.json', (r) => r.fulfill({ json: applied }));
await context.route('**/data/recipes.json', async (r) => { const a = await r.fetch(), j = await a.json(); if (renamed) j.find((x) => x.id === 'carbonara').title = 'Carbonara, new'; await r.fulfill({ json: j }); });
const page = await context.newPage(); page.setDefaultTimeout(8000);
page.on('pageerror', (e) => errors.push(e.message));
const fits = async (n) => { await page.waitForTimeout(350); if (shots) await page.screenshot({ path: `${shots}/${n}.png` }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n} scrolls sideways`); };
const open = async (h, sel) => { await page.goto('about:blank'); await page.goto(url + h); await page.waitForSelector(sel); };
const store = (k) => page.evaluate((x) => JSON.parse(localStorage.getItem('cookbook:' + x)), k);

await open('#carbonara', '.hero'); await page.click('.hero .heart');
await page.click('.hero [aria-label="Edit recipe"]'); await page.waitForSelector('.form'); await fits('e1-edit');
assert.ok(await page.isDisabled('.edit-foot .solid'), 'nothing to save yet');
await page.fill('.edit-line textarea >> nth=0', '400 g spaghetti'); await page.click('text=Add ingredient'); await page.fill('.edit-line textarea >> nth=-1', '1 tbsp dragon sauce');
await page.fill('.edit-step textarea >> nth=0', 'Boil the pasta for 9 minutes.'); await page.click('[aria-label="Move step 1 down"]'); await page.click('[aria-label="Move step 2 up"]');
await page.reload(); await page.waitForSelector('.form'); assert.equal(await page.inputValue('.edit-line textarea >> nth=0'), '400 g spaghetti', 'the draft survives a reload');
await fits('e2-typed'); await page.click('.edit-foot .solid'); await page.waitForSelector('.edited');
assert.match(await page.textContent('.ing'), /400 g/); assert.match(await page.textContent('.ing'), /dragon sauce/); await fits('e3-saved');
await page.fill('.comments textarea', 'Children loved it'); await page.click('text=Save comment'); await page.waitForSelector('.comments li'); await page.locator('.comments').scrollIntoViewIfNeeded(); await fits('e4-comment');
await page.click('.hero .line'); await page.click('.day-row >> nth=1'); await page.waitForSelector('text=Planned: Tomorrow');
await open('#shopping', '.tick'); assert.match(await page.textContent('.shop'), /Your own ingredients/); assert.match(await page.textContent('.shop'), /Dragon sauce/);
await open('#home', '.strip'); assert.match(await page.textContent('.strip >> nth=0'), /2 changes to send/); await fits('e5-home');
await open('#changes', '.changes'); await page.fill('.comments textarea', 'More salmon please'); await page.click('text=Save comment');
await page.click('text=Copy all changes'); await page.waitForSelector('text=Copied.'); await fits('e6-changes');
const text = await page.evaluate(() => navigator.clipboard.readText()), edit = (await store('edits')).carbonara.id, said = (await store('comments')).carbonara[0].id;
for (const x of [`Edit ${edit}`, `Comment ${said}: Children loved it`, 'More salmon please', 'now: 400 g spaghetti']) assert.ok(text.includes(x), x + '\n' + text);
await open('#home', '.idea'); assert.equal(await page.locator('.strip', { hasText: 'to send' }).count(), 0);

// A new version of the site: everything saved stays, also where the recipe itself changed.
const keys = ['favourites', 'plan', 'edits', 'comments'], before = JSON.stringify(await Promise.all(keys.map(store)));
renamed = true; await open('#carbonara', '.edited'); assert.equal(JSON.stringify(await Promise.all(keys.map(store))), before); assert.match(await page.textContent('.edited'), /newer version/);
// The book took over the edit and one comment: only those leave.
applied = [edit, said]; await open('#carbonara', '.hero'); assert.equal(await page.locator('.edited').count(), 0); assert.equal(await page.textContent('.hero h1'), 'Carbonara, new');
assert.deepEqual(await store('favourites'), ['carbonara']); assert.equal(Object.keys(await store('plan')).length, 1); assert.deepEqual(Object.keys(await store('comments')), ['']);
await browser.close(); await server.close(); assert.deepEqual(errors, []);
console.log('Edits are safe.'); process.exit(0);
