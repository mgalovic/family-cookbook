import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';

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

// Relative base: the same build runs on GitHub Pages under /<repo>/ and anywhere else.
export default defineConfig({ base: './', plugins: [preact(), offline()], build: { target: 'es2022', assetsInlineLimit: 0 } });
