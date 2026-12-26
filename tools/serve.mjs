// The whole site on this computer, website and API:  npm run dev  ->  http://localhost:5173
// Uses the same API code, headers and redirects as Vercel. Settings come from the .env file.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.join(HOME, 'website');
try { process.loadEnvFile(path.join(HOME, '.env')); } catch { console.log('No .env file: copy .env.example to .env and fill it in.'); }
const { default: api } = await import('../server/app.js');
const { headers, redirects = [] } = JSON.parse(fs.readFileSync(path.join(HOME, 'vercel.json'), 'utf8'));
const siteHeaders = headers.find(h => h.source === '/(.*)').headers.filter(h => h.key !== 'Strict-Transport-Security');
const PORT = Number(process.env.PORT) || 5173;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon' };

http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  if (p === '/api' || p.startsWith('/api/')) return api(req, res);
  siteHeaders.forEach(h => res.setHeader(h.key, h.value));
  const query = new URL(req.url, 'http://x').searchParams;
  const to = redirects.find(r => r.source === p && (r.has || []).every(h => h.type === 'query' && query.get(h.key) === h.value));
  if (to) { res.writeHead(308, { Location: to.destination }); return res.end(); }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404, { 'Content-Type': TYPES['.html'] }); return res.end(fs.readFileSync(path.join(ROOT, '404.html'))); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  });
}).listen(PORT, () => console.log(`Counsellore running at http://localhost:${PORT}`));
