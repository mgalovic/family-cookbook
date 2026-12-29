// Opens the built app under a folder address, as on the website, then cuts the connection.
// Usage after a build: PLAYWRIGHT=<path> node e2e/offline.mjs
import { createRequire } from 'node:module';
import { preview } from 'vite';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const server = await preview({ base: '/family-cookbook/', preview: { port: 4175 }, logLevel: 'error' });
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage();
const url = 'http://localhost:4175/family-cookbook/', errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
await page.goto(url); await page.waitForSelector('.idea');
await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated' && navigator.serviceWorker.controller);
const manifest = await page.evaluate(async () => { const l = document.querySelector('link[rel=manifest]').href, m = await (await fetch(l)).json(); return Promise.all(m.icons.map(async (i) => (await fetch(new URL(i.src, l))).status)); });
assert.deepEqual(manifest, [200, 200, 200]);
await page.click('.idea .heart, .card .heart >> nth=0');
await server.close(); await page.context().setOffline(true);
await page.goto('about:blank'); await page.goto(url + '#chia-mango'); await page.waitForSelector('.hero');
assert.ok(await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('20px "Bodoni Moda Variable"'); }));
await page.goto(url + '#saved'); await page.waitForSelector('.card');
await browser.close();
assert.deepEqual(errors, []);
console.log('Works without a connection.'); process.exit(0);
