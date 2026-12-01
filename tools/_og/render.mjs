// Renders tools/<slug>/og.png (1200x630) from the built page plus tools/_og/<slug>.js.
// Usage (from the repo root): node tools/_og/render.mjs <slug>
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright');
const slug = process.argv[2];
const root = process.cwd();
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json',
  '.geojson': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(4173, r));
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.emulateMedia({ reducedMotion: 'no-preference' });
await page.goto(`http://localhost:4173/tools/${slug}/`, { waitUntil: 'load' });
await page.waitForTimeout(4000);
const code = fs.readFileSync(path.join(root, 'tools/_og', `${slug}.js`), 'utf8');
console.log('og script:', await page.evaluate(code));
await page.waitForTimeout(1000);
await page.screenshot({ path: path.join(root, 'tools', slug, 'og.png') });
await browser.close();
server.close();
console.log('wrote', `tools/${slug}/og.png`);
