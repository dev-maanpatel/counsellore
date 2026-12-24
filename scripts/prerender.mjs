/** Last step of `npm run build`: writes one ready-to-read HTML file per page into dist. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const { prerenderAll } = await import('../node_modules/.cache/prerender/entry-server.js');

const template = await readFile(join(dist, 'index.html'), 'utf8');
const fill = (html, marker, value) => {
  if (!html.includes(marker)) throw new Error(`index.html has no ${marker}`);
  return html.replace(marker, () => value);
};

const pages = await prerenderAll();
await Promise.all(
  pages.map(async ({ file, head, bodyClass, lang, html }) => {
    let page = fill(template, '<html lang="en">', `<html lang="${lang}">`);
    page = fill(page, '<title>Counsellore</title>', head);
    page = fill(page, '<body>', `<body class="${bodyClass}">`);
    page = fill(page, '<div id="root"></div>', `<div id="root">${html}</div>`);
    const path = join(dist, file);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, page);
  }),
);
console.log(`Prerendered ${pages.length} pages`);
