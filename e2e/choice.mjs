// A recipe with "either" and "or" steps shows them as one choice, and is found without accents.
// Usage after a build: PLAYWRIGHT=<path> node e2e/choice.mjs <folder>
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const server = await preview({ preview: { port: 4178 }, logLevel: 'error' }), url = 'http://localhost:4178/', shots = process.argv[2];
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage(), errors = [];
page.setDefaultTimeout(5000); page.on('pageerror', (e) => errors.push(e.message));
const shot = async (n) => { await page.waitForTimeout(500); if (shots) await page.screenshot({ path: `${shots}/choice-${n}.png` }); };
await page.goto(url + '#all');
for (const word of ['pomposka', 'rozky', 'rožky']) { await page.fill('#find-search', word); await page.waitForSelector('.card >> text=Pomposka'); }
await page.goto(url + '#pomposka'); await page.waitForSelector('.hero'); await shot('recipe');
assert.equal(await page.locator('.steps li').count(), 4); assert.equal(await page.locator('.steps .option').count(), 2);
await page.evaluate(() => document.querySelector('.steps').scrollIntoView()); await shot('method');
await page.goto(url + '#pomposka-cook'); await page.waitForSelector('.cook'); const next = async () => { await page.click('.cook-nav .solid'); await page.waitForTimeout(450); };
await next(); await shot('soak'); await next(); await shot('layer'); await next(); await shot('choose');
assert.equal(await page.textContent('.cook-bar b'), '3 of 4'); await page.click('.page:nth-child(4) .timerbtn'); await next(); await shot('serve');
await next(); await page.waitForSelector('.cook', { state: 'detached' });
assert.deepEqual(errors, []); await browser.close(); await server.close(); console.log('The choice reads as one step.'); process.exit(0);
