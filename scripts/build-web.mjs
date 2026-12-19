import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const target = new URL('www/', root);
const files = [
  'index.html', 'app.js', 'deck.js', 'style.css', 'manifest.webmanifest',
  'icon-180.png', 'icon-192.png', 'icon-512.png', 'sw.js', 'LICENSE'
];

// Fingerprint the source bytes so independent Pages and iOS builds agree.
const assets = await Promise.all(files.map(async name => ({
  name,
  contents: await readFile(new URL(name, root))
})));
const hash = createHash('sha256');
for (const { name, contents } of assets) {
  hash.update(name + '\0');
  hash.update(createHash('sha256').update(contents).digest());
}
const revision = hash.digest('hex').slice(0, 24);
const worker = assets.find(asset => asset.name === 'sw.js');
const template = worker.contents.toString('utf8');
const token = '__SHELL_REVISION__';
if (!template.includes(token)) throw new Error('Missing service worker revision token');
worker.contents = template.replace(token, revision);

await rm(target, { recursive: true, force: true });
await mkdir(target);
await Promise.all(assets.map(({ name, contents }) => writeFile(new URL(name, target), contents)));
