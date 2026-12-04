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
  'civics',
  'geography',
  'health',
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

console.log('=== Study Portal Unified Build ===');
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

// 1. Copy portal root & shared assets
fs.copyFileSync(path.join(rootDir, 'portal', 'index.html'), path.join(distDir, 'index.html'));
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');
copyDir(path.join(rootDir, 'shared'), path.join(distDir, 'shared'));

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
