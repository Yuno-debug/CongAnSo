import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PORT = Number(process.env.PWA_PORT || 3000);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const requestedExt = path.extname(urlPath).toLowerCase();
  let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);

  const isInsideDist = filePath.startsWith(DIST_DIR);
  const existsAsFile = isInsideDist && fs.existsSync(filePath) && !fs.statSync(filePath).isDirectory();

  if (!existsAsFile) {
    // Khong bao gio tra ve index.html cho file tinh bi thieu (.js, .css, /_expo/...)
    if (requestedExt || urlPath.startsWith('/_expo/')) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('Not Found');
      return;
    }
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const isHtmlOrManifest = ext === '.html' || ext === '.json';
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    // Chan Safari iPhone cache file index.html cu tro vao bundle JS da bi xoa
    'Cache-Control': isHtmlOrManifest
      ? 'no-store, no-cache, must-revalidate, max-age=0'
      : 'public, max-age=31536000, immutable',
  };

  res.writeHead(200, headers);
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\nCong an xa so (Web PWA cho iPhone) dang chay tai:`);
  console.log(`  - May tinh: http://localhost:${PORT}`);
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`  - Mo tren Safari iPhone (cung Wi-Fi): http://${net.address}:${PORT}`);
      }
    }
  }
  console.log('');
});
