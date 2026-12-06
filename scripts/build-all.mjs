import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const viteApps = [
  'english-grammar',
  'math',
  'classics',
  'civics',
  'geography',
  'health',
  'chemistry',
];

const staticApps = [
  'english-word',
  'checklist',
];

function run(cmd, cwd) {
  console.log(`\n$ ${cmd}  (${path.relative(rootDir, cwd) || '.'})`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
}

/* ---------- Portal PNG icons (apple-touch-icon / PWA) ----------
   shared/icons/portal.svg と同じ意匠（角帽子）を、依存ライブラリなしで
   ラスタライズして PNG 化する。iOS は SVG の apple-touch-icon を
   読めないため、ビルド時に PNG を生成して dist に含める。 */
import zlib from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(rgba, size) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(a, b, t) {
  return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
}

function gradientAt(stops, t) {
  const x = Math.min(1, Math.max(0, t));
  for (let i = 1; i < stops.length; i++) {
    if (x <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      const [t1, c1] = stops[i];
      return lerpColor(c0, c1, (x - t0) / (t1 - t0));
    }
  }
  return stops[stops.length - 1][1];
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.min(1, Math.max(0, t));
  const cx = x1 + dx * t;
  const cy = y1 + dy * t;
  return Math.hypot(px - cx, py - cy);
}

function pointInPolygon(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// バンド部分（M18 30 V41 C... 46 41 V30）のポリライン近似
const BAND_PATH = (() => {
  const pts = [[18, 30], [18, 41]];
  for (let i = 1; i <= 24; i++) {
    const t = i / 24;
    const mt = 1 - t;
    // cubic bezier: (18,41) -> (18,45.4) (24.3,49) ... 元パスを2区間に分けた近似
    const x = mt * mt * 18 + 2 * mt * t * 21 + t * t * 32;
    const y = mt * mt * 41 + 2 * mt * t * 47 + t * t * 49;
    pts.push([x, y]);
  }
  for (let i = 1; i <= 24; i++) {
    const t = i / 24;
    const mt = 1 - t;
    const x = mt * mt * 32 + 2 * mt * t * 43 + t * t * 46;
    const y = mt * mt * 49 + 2 * mt * t * 47 + t * t * 41;
    pts.push([x, y]);
  }
  pts.push([46, 30]);
  return pts;
})();

const BG_STOPS = [[0, hexToRgb('#1E293B')], [1, hexToRgb('#334155')]];
const CAP_STOPS = [
  [0, hexToRgb('#60A5FA')],
  [0.5, hexToRgb('#A78BFA')],
  [1, hexToRgb('#34D399')],
];
const CAP_POLY = [[32, 14], [52, 24], [32, 34], [12, 24]];

function sampleColor(x, y) {
  // y,x は viewBox 座標 (0..64)
  let color = gradientAt(BG_STOPS, (x + y) / 128);
  if (pointInPolygon(x, y, CAP_POLY)) {
    const t = ((x - 14) * 36 + (y - 16) * 32) / (36 * 36 + 32 * 32);
    color = gradientAt(CAP_STOPS, t);
  }
  // バンド（白いストローク）
  let dBand = Infinity;
  for (let i = 1; i < BAND_PATH.length; i++) {
    dBand = Math.min(dBand, distToSegment(x, y, ...BAND_PATH[i - 1], ...BAND_PATH[i]));
  }
  if (dBand <= 1.6) color = hexToRgb('#F8FAFC');
  // 房（タッセル）
  if (distToSegment(x, y, 52, 24, 52, 38) <= 1.5) color = hexToRgb('#93C5FD');
  if (Math.hypot(x - 52, y - 40.5) <= 2.8) color = hexToRgb('#FDE047');
  return color;
}

function renderIconPng(size) {
  const SS = 3; // スーパーサンプリング
  const rgba = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const vx = ((px + (sx + 0.5) / SS) / size) * 64;
          const vy = ((py + (sy + 0.5) / SS) / size) * 64;
          const c = sampleColor(vx, vy);
          r += c[0]; g += c[1]; b += c[2];
        }
      }
      const n = SS * SS;
      const o = (py * size + px) * 4;
      rgba[o] = Math.round(r / n);
      rgba[o + 1] = Math.round(g / n);
      rgba[o + 2] = Math.round(b / n);
      rgba[o + 3] = 255;
    }
  }
  return encodePng(rgba, size);
}

function generatePortalIcons(iconsDir) {
  fs.mkdirSync(iconsDir, { recursive: true });
  const targets = [
    ['apple-touch-icon.png', 180],
    ['icon-192.png', 192],
    ['icon-512.png', 512],
  ];
  for (const [name, size] of targets) {
    fs.writeFileSync(path.join(iconsDir, name), renderIconPng(size));
    console.log(`[Icons] Generated ${name} (${size}x${size})`);
  }
}

console.log('=== Study Portal Unified Build ===');
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

// 1. Copy portal root & shared assets
fs.copyFileSync(path.join(rootDir, 'portal', 'index.html'), path.join(distDir, 'index.html'));
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');
copyDir(path.join(rootDir, 'shared'), path.join(distDir, 'shared'));
generatePortalIcons(path.join(distDir, 'shared', 'icons'));

// 2. Copy static apps
for (const app of staticApps) {
  console.log(`\n[Static] Copying ${app}...`);
  copyDir(path.join(rootDir, 'apps', app), path.join(distDir, app));
}

// 3. Install & build each Vite app independently
for (const app of viteApps) {
  const appDir = path.join(rootDir, 'apps', app);
  const nodeModules = path.join(appDir, 'node_modules');
  console.log(`\n[Vite] Building ${app}...`);

  if (!fs.existsSync(nodeModules)) {
    const hasPackageLock = fs.existsSync(path.join(appDir, 'package-lock.json'));
    run(hasPackageLock ? 'npm ci --no-audit --no-fund' : 'npm install --no-audit --no-fund', appDir);
  }

  run('npm run build', appDir);
  copyDir(path.join(appDir, 'dist'), path.join(distDir, app));
}

console.log('\n=== Build complete! Output in dist/ ===');
