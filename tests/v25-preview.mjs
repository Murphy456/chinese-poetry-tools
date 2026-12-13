import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
export const root = path.resolve(import.meta.dirname, '../dist');
export const output = path.resolve(import.meta.dirname, '../test-results');
fs.mkdirSync(output, { recursive: true });
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.bin': 'application/octet-stream',
  '.txt': 'text/plain',
};
export const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (!url.pathname.startsWith('/chinese-poetry-tools/')) {
    res.writeHead(404).end();
    return;
  }
  let file = path.resolve(root, '.' + decodeURIComponent(url.pathname.slice('/chinese-poetry-tools'.length)));
  if (!file.startsWith(root + path.sep) && file !== root) {
    res.writeHead(403).end();
    return;
  }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  if (req.headers['accept-encoding']?.includes('gzip') && !url.pathname.includes('/data/search/')) {
    res.setHeader('Content-Encoding', 'gzip');
    res.end(gzipSync(fs.readFileSync(file)));
  } else fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
export const base = process.env.SITE_URL || `http://127.0.0.1:${server.address().port}/chinese-poetry-tools/`;
