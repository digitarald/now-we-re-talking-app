import { copyFile, mkdir, rm } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const target = new URL('www/', root);
const files = [
  'index.html', 'app.js', 'deck.js', 'style.css', 'manifest.webmanifest',
  'icon-180.png', 'icon-192.png', 'icon-512.png', 'sw.js', 'LICENSE'
];

await rm(target, { recursive: true, force: true });
await mkdir(target);
await Promise.all(files.map(file => copyFile(new URL(file, root), new URL(file, target))));
