import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Writes dist/sw.js with the list of files to keep on the device. */
const offline = (): Plugin => ({
  name: 'offline', apply: 'build',
  closeBundle() {
    const files = (readdirSync('dist', { recursive: true, withFileTypes: true })).filter((f) => f.isFile() && f.name !== 'sw.js').map((f) => join(f.parentPath, f.name)).sort();
    const hash = createHash('sha256');
    for (const f of files) hash.update(f).update(readFileSync(f));
    const list = ['./', ...files.map((f) => f.slice('dist/'.length)).filter((f) => f !== 'index.html')];
    writeFileSync('dist/sw.js', readFileSync('src/sw.js', 'utf8').replace('__FILES__', JSON.stringify(list)).replace('__VERSION__', hash.digest('hex').slice(0, 12)));
  },
});

/** On the website the browser may load only the app's own files and talk only to the site itself. */
const policy = (): Plugin => ({
  name: 'policy', apply: 'build',
  transformIndexHtml: () => process.env.WEBSITE ? [{ tag: 'meta', injectTo: 'head-prepend', attrs: { 'http-equiv': 'Content-Security-Policy', content: "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'" } }] : [],
});

// Relative base: the same build runs on GitHub Pages under /<repo>/ and anywhere else.
export default defineConfig({ base: './', plugins: [offline(), policy()], build: { target: 'es2022', assetsInlineLimit: 0 } });
