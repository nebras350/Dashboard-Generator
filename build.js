#!/usr/bin/env node
/**
 * Build script for the Offline Dashboard Generator.
 * Bundles CSS, vendor libraries (XLSX, Chart.js) and all app JS into a
 * single, dependency-free HTML file so the app can be opened directly
 * from disk (file://) with zero installation and zero network access.
 *
 * Run with: node build.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const VENDOR = path.join(ROOT, 'vendor');
const DIST = path.join(ROOT, 'dist');

function read(p) {
  return fs.readFileSync(p, 'utf8');
}

function escapeScriptClose(js) {
  // Any literal "</script" substring inside a <script> element's text
  // content prematurely closes the tag as far as the HTML parser is
  // concerned — even when it's inside a JS string or comment. export.js
  // legitimately builds report HTML containing "</script>", so we must
  // escape it before embedding this code inside our own <script> block.
  return js.replace(/<\/script/gi, '<\\/script');
}

function main() {
  if (!fs.existsSync(DIST)) fs.mkdirSync(DIST, { recursive: true });

  const css = read(path.join(SRC, 'styles.css'));
  const xlsxSrc = read(path.join(VENDOR, 'xlsx.full.min.js'));
  const chartSrc = read(path.join(VENDOR, 'chart.umd.min.js'));

  const appFiles = [
    'core.js',
    'app.js',
    'charts.js',
    'export.js',
    'view-upload.js',
    'view-preview.js',
    'view-build.js',
    'view-dashboard.js',
    'view-templates.js',
    'view-datasets.js',
  ];

  let appJs = appFiles.map((f) => `\n/* ---- ${f} ---- */\n` + read(path.join(SRC, f))).join('\n');

  // Inject the real Chart.js source into export.js's placeholder so the
  // exported "Export as HTML" reports are ALSO fully self-contained, with
  // no dependency on this app or the network.
  const placeholder = "const CHARTJS_SOURCE = '/*__CHARTJS_SOURCE__*/';";
  if (!appJs.includes(placeholder)) {
    throw new Error('Build error: CHARTJS_SOURCE placeholder not found in export.js — did the source change?');
  }
  appJs = appJs.replace(placeholder, 'const CHARTJS_SOURCE = ' + JSON.stringify(chartSrc) + ';');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Dashboard Generator — Offline BI Toolkit</title>
<meta name="description" content="Build Power BI-style dashboards from Excel/CSV files, entirely offline. No data ever leaves your browser.">
<style>
${css}
</style>
</head>
<body>
<div id="app">
  <nav class="sidebar" id="sidebar"></nav>
  <div class="main">
    <div class="topbar" id="topbar"></div>
    <div class="content" id="content"></div>
  </div>
</div>
<div id="toast-stack"></div>

<script>
/* ================= Vendor: SheetJS (xlsx) — https://sheetjs.com ================= */
${escapeScriptClose(xlsxSrc)}
</script>
<script>
/* ================= Vendor: Chart.js — https://www.chartjs.org ================= */
${escapeScriptClose(chartSrc)}
</script>
<script>
/* ================= App ================= */
${escapeScriptClose(appJs)}
</script>
<script>
  window.addEventListener('DOMContentLoaded', function () {
    window.__DG__.render();
  });
</script>
</body>
</html>
`;

  const outPath = path.join(DIST, 'index.html');
  fs.writeFileSync(outPath, html, 'utf8');
  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(0);
  console.log(`Built ${outPath} (${sizeKb} KB, single file, zero dependencies).`);
}

main();
