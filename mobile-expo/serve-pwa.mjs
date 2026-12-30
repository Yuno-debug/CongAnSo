import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PORT = Number(process.env.PWA_PORT || 3000);
const BACKEND_URL = new URL(process.env.BACKEND_URL || 'http://127.0.0.1:8080');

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

function proxyToBackend(req, res) {
  const client = BACKEND_URL.protocol === 'https:' ? https : http;
  const forwardedIp =
    req.headers['cf-connecting-ip'] ||
    req.headers['x-forwarded-for'] ||
    req.socket.remoteAddress ||
    '';

  const headers = {
    ...req.headers,
    host: BACKEND_URL.host,
    'x-forwarded-for': String(forwardedIp),
    'x-forwarded-proto': req.headers['x-forwarded-proto'] || 'http',
  };

  const proxyReq = client.request(
    {
      hostname: BACKEND_URL.hostname,
      port: BACKEND_URL.port || (BACKEND_URL.protocol === 'https:' ? 443 : 80),
      path: req.url,
      method: req.method,
      headers,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    }
  );

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    }
    res.end(
      JSON.stringify({
        error: 'Không kết nối được tới máy chủ nghiệp vụ Java (port 8080). Vui lòng kiểm tra Backend đã khởi động chưa.',
        detail: err.message,
      })
    );
  });

  req.pipe(proxyReq, { end: true });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  // Chuyen tiep toan bo /api/* va /actuator/* sang Spring Boot (ho tro 1-link HTTPS & SSE)
  if (urlPath.startsWith('/api/') || urlPath.startsWith('/actuator/')) {
    proxyToBackend(req, res);
    return;
  }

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
  const isImmutableAsset = urlPath.startsWith('/_expo/');
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    // Chi cache dai han cac file bundle co hash trong /_expo/, khong cache HTML/manifest/icon
    'Cache-Control': isImmutableAsset
      ? 'public, max-age=31536000, immutable'
      : 'no-store, no-cache, must-revalidate, max-age=0',
  };

  res.writeHead(200, headers);
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\nDon CA KCN Bac Dong Phu (Web PWA + API Proxy) dang chay tai:`);
  console.log(`  - Backend dich: ${BACKEND_URL.origin}`);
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
