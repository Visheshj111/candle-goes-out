import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';
import { build } from 'vite';
import { candleImage, candles } from '../src/candles.js';

const project = fileURLToPath(new URL('../', import.meta.url));
const unpacked = join(project, 'work/chrome-extension');
const downloads = join(project, 'dist/downloads');
const files = {};

for (const name of ['manifest.json', 'popup.html', 'popup.css', 'icons/16.png', 'icons/48.png', 'icons/128.png']) {
  files[name] = await readFile(join(project, 'extension', name));
}
for (const candle of candles) {
  const name = candleImage(candle.id).slice(1);
  files[name] = await readFile(join(project, 'public', name));
}

for (const entry of ['worker', 'bridge', 'overlay', 'popup']) {
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    build: {
      target: 'chrome102',
      write: false,
      minify: false,
      lib: { entry: join(project, 'extension', `${entry}.js`), name: 'CandleGoesOut', formats: ['iife'] },
    },
  });
  const [bundle] = Array.isArray(result) ? result : [result];
  files[`${entry}.js`] = new TextEncoder().encode(bundle.output.find((item) => item.type === 'chunk').code);
}

for (const [name, file] of Object.entries(files)) {
  const path = join(unpacked, name);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, file);
}
await mkdir(downloads, { recursive: true });
await writeFile(join(downloads, 'candle-goes-out-chrome.zip'), zipSync(files));
console.log('Built the Chrome extension in work/chrome-extension and dist/downloads/candle-goes-out-chrome.zip.');
