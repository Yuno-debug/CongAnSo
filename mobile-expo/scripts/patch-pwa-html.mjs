import fs from 'node:fs';
import path from 'node:path';

const indexPath = path.resolve(process.cwd(), 'dist', 'index.html');
if (!fs.existsSync(indexPath)) {
  process.exit(0);
}

let html = fs.readFileSync(indexPath, 'utf8');
const pwaMeta = [
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
  '<meta name="apple-mobile-web-app-title" content="CA Xã Số" />',
  '<link rel="manifest" href="/manifest.json" />',
].join('\n  ');

if (!html.includes('apple-mobile-web-app-capable')) {
  html = html.replace('</head>', `  ${pwaMeta}\n</head>`);
}
html = html.replace('<html lang="en">', '<html lang="vi">');
fs.writeFileSync(indexPath, html, 'utf8');
console.log('Da cap nhat the PWA cho iPhone Safari trong dist/index.html');
