import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// Relative base: the same build runs on GitHub Pages under /<repo>/ and anywhere else.
export default defineConfig({ base: './', plugins: [preact()], build: { target: 'es2022', assetsInlineLimit: 0 } });
