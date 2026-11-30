/**
 * Writes the walkthrough's HTML (text, stills, directory) into a client page's index.html, between
 * the <!--WT:MAIN--> and <!--WT:FURNITURE--> markers, from cv.json + frames/manifest.json. Run it
 * again whenever cv.json or the manifest changes. The engine and this script share render.js.
 *
 *   node scripts/walkthrough/prerender.mjs public/cv/<client>
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = resolve(process.argv[2] ?? '');
if (!process.argv[2]) {
  console.error('Usage: prerender.mjs public/cv/<client>');
  process.exit(1);
}
const { renderContent } = await import(
  pathToFileURL(resolve(import.meta.dirname, '../../public/cv/_engine/render.js')).href
);
const cv = JSON.parse(await readFile(`${dir}/cv.json`, 'utf8'));
const manifest = JSON.parse(await readFile(`${dir}/frames/manifest.json`, 'utf8'));
const { main, furniture } = renderContent(cv, manifest);

let page = await readFile(`${dir}/index.html`, 'utf8');
const swap = (name, body) => {
  const re = new RegExp(`(<!--WT:${name}-->)[\\s\\S]*?(<!--/WT:${name}-->)`);
  if (!re.test(page)) throw new Error(`index.html has no <!--WT:${name}--> markers`);
  page = page.replace(re, (_, a, b) => `${a}\n${body.trim()}\n${b}`);
};
swap('MAIN', main);
swap('FURNITURE', furniture);
await writeFile(`${dir}/index.html`, page);
console.log(`Prerendered ${dir}/index.html`);
