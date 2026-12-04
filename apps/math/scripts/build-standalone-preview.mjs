import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';

const root = process.cwd();
const outPath =
  process.argv[2] ||
  path.join(root, 'docs', 'standalone-preview.html');

// 1. Collect catalog and all available unit JSONs
const dataDir = path.join(root, 'public', 'data');
const catalog = JSON.parse(fs.readFileSync(path.join(dataDir, 'catalog.json'), 'utf-8'));
const units = {};
for (const u of catalog.units) {
  if (u.available && u.file) {
    units[u.file] = JSON.parse(fs.readFileSync(path.join(dataDir, u.file), 'utf-8'));
  }
}

// 2. Bundle React app (without CSS imports, which we inject directly)
const bundleResult = esbuild.buildSync({
  stdin: {
    contents: `
      import React from 'react';
      import ReactDOM from 'react-dom/client';
      import { App } from './src/App';
      ReactDOM.createRoot(document.getElementById('root')).render(
        React.createElement(React.StrictMode, null, React.createElement(App))
      );
    `,
    resolveDir: root,
    loader: 'tsx',
  },
  bundle: true,
  minify: true,
  format: 'iife',
  write: false,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
});

const appJs = bundleResult.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
const appCss = fs.readFileSync(path.join(root, 'src', 'styles', 'index.css'), 'utf-8');
const inlineDataJson = JSON.stringify({ catalog, units }).replace(/<\/script>/gi, '<\\/script>');

const html = `<!doctype html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Math ChartMaster | 青チャート「最初の一手＆実践記述」マスター</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
      rel="stylesheet"
    />
    <link
      rel="stylesheet"
      href="https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.css"
      crossorigin="anonymous"
    />
    <style>${appCss}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>window.__INLINE_DATA__ = ${inlineDataJson};</script>
    <script>${appJs}</script>
  </body>
</html>`;

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf-8');
console.log(`✅ Standalone HTML generated: ${outPath} (${Math.round(html.length / 1024)} KB)`);
