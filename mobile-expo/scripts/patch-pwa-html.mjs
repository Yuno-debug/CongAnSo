import fs from 'node:fs';
import path from 'node:path';

const indexPath = path.resolve(process.cwd(), 'dist', 'index.html');
if (!fs.existsSync(indexPath)) {
  process.exit(0);
}

let html = fs.readFileSync(indexPath, 'utf8');

// Chan Safari iPhone tu zoom xe khung hinh khi bam vao o nhap lieu
html = html.replace(
  /<meta name="viewport"[^>]*>/i,
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />'
);

const pwaMetaAndCss = [
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
  '<meta name="apple-mobile-web-app-title" content="CA KCN BĐP" />',
  '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />',
  '<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />',
  '<link rel="manifest" href="/manifest.json" />',
  '<style>html, body, #root { max-width: 100vw; overflow-x: hidden; -webkit-text-size-adjust: 100%; } input, textarea { font-size: 16px !important; }</style>',
].join('\n  ');

if (!html.includes('apple-mobile-web-app-capable')) {
  html = html.replace('</head>', `  ${pwaMetaAndCss}\n</head>`);
}
html = html.replace('<html lang="en">', '<html lang="vi">');
fs.writeFileSync(indexPath, html, 'utf8');
console.log('Da cap nhat the PWA & chong zoom iPhone Safari trong dist/index.html');
