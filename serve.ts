// serve.ts — tiny static server for the TIDEBINDER game/ folder. Node 22 stdlib only.
// Usage: node serve.ts [--port 8080]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const portArg = process.argv.indexOf('--port');
const port = portArg >= 0 ? Number(process.argv[portArg + 1]) || 8080 : 8080;
const gameRoot = join(import.meta.dirname, 'game');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function safePath(urlPath: string): string | null {
  const clean = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  const full = join(gameRoot, clean === '/' || clean === '.' ? 'index.html' : clean);
  return full.startsWith(gameRoot) ? full : null;
}

const server = createServer(async (req, res) => {
  const urlPath = (req.url ?? '/').split('?')[0];
  const filePath = safePath(urlPath);
  if (!filePath) { res.writeHead(403).end('Forbidden'); return; }
  try {
    const body = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[extname(filePath)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
});

server.listen(port, () => {
  console.log(`TIDEBINDER serving game/ at http://localhost:${port}/`);
});
