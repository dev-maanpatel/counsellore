// Check that every local href/src in the site points at a file that exists.
//
//   npm run check
//
// Covers the pages in the root, articles/ and admin/, and the scripts in assets/ (including
// assets/pages/ and assets/admin/). Links in HTML resolve from the page's own folder. Links built in
// scripts with the site root (${R}, CL.url(...)) resolve from the site root. Also checks that every
// guide in data.js has its cover image and its article page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'website');
const bad = [];
let seen = 0;

const list = (dir, ext) => fs.existsSync(dir)
  ? fs.readdirSync(dir).filter(f => f.endsWith(ext)).map(f => path.join(dir, f)) : [];
const read = f => fs.readFileSync(f, 'utf8');

function check(origin, baseDir, url) {
  if (/^(http|mailto:|tel:|#|data:|javascript:)/.test(url)) return;
  const p = url.split('#')[0].split('?')[0];
  if (!p || /^(\.\.\/|\/)?api\//.test(p)) return; /* served by the API, not a file */
  seen++;
  if (!fs.existsSync(path.normalize(p.startsWith('/') ? path.join(ROOT, p) : path.join(baseDir, p)))) bad.push([path.relative(ROOT, origin), url]);
}

const pages = [...list(ROOT, '.html'), ...list(path.join(ROOT, 'articles'), '.html'), ...list(path.join(ROOT, 'admin'), '.html')];
for (const f of pages)
  for (const m of read(f).matchAll(/(?:href|src)=["']([^"'$]+)["']/g)) check(f, path.dirname(f), m[1]);

const assets = path.join(ROOT, 'assets');
const scripts = [...list(assets, '.js'), ...fs.readdirSync(assets, { withFileTypes: true })
  .filter(d => d.isDirectory()).flatMap(d => list(path.join(assets, d.name), '.js'))];
for (const f of scripts) {
  const s = read(f);
  for (const m of s.matchAll(/\$\{R\}([^"'`$]+)/g)) check(f, ROOT, m[1]);              // site.js: `${R}page.html`
  for (const m of s.matchAll(/CL\.url\(['"]([^'"]+)['"]\)/g)) check(f, ROOT, m[1]);   // CL.url('page.html')
  if (path.basename(path.dirname(f)) === 'admin')                                     // admin scripts run in admin/index.html
    for (const m of s.matchAll(/href=["']\.\.\/([^"'$]+)["']/g)) check(f, path.join(ROOT, 'admin'), '../' + m[1]);
}

const d = read(path.join(assets, 'data.js'));
const need = p => { seen++; if (!fs.existsSync(path.join(ROOT, p))) bad.push(['data.js', p]); };
for (const m of d.matchAll(/\[\s*'([a-z0-9-]+)',\s*'(?:Income Tax|GST|Company Law|Legal|Business|Finance)'/g)) {
  need(`assets/insights/${m[1]}.jpg`); need(`articles/${m[1]}.html`);
}
for (const m of d.matchAll(/page: '([^']+)'/g)) need(m[1]);

console.log(`${pages.length} pages, ${scripts.length} scripts, ${seen} references checked`);
for (const b of bad) console.log('MISSING', ...b);
console.log(bad.length ? `${bad.length} missing` : 'OK');
process.exitCode = bad.length ? 1 : 0;
