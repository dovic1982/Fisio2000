#!/usr/bin/env node
/*
 * Rigenera sitemap.xml con le pagine .html presenti nella radice del sito.
 *
 *   node scripts/genera-sitemap.js --prova   // mostra il risultato senza scrivere
 *   node scripts/genera-sitemap.js           // scrive sitemap.xml
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SITO = 'https://www.fisio2000.it/';
const ESCLUSE = ['404.html'];
// Testi del template: le pagine che li contengono non sono ancora pronte
const SEGNAPOSTO = /Transform Your Operations|Necessitatibus eius/;

// Data dell'ultimo commit; senza git, data di modifica del file
function dataModifica(file) {
  try {
    const data = execFileSync('git', ['log', '-1', '--format=%cs', '--', file],
      { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (data) return data;
  } catch { /* git non disponibile */ }
  return fs.statSync(path.join(ROOT, file)).mtime.toISOString().slice(0, 10);
}

const voci = [];
const pagine = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && !ESCLUSE.includes(f)).sort();

for (const file of pagine) {
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (!html.includes('<body')) continue;
  if (SEGNAPOSTO.test(html)) {
    console.log(`${file}: esclusa (contiene testo segnaposto)`);
    continue;
  }
  const url = file === 'index.html' ? SITO : SITO + file;
  voci.push(`  <url>\n    <loc>${url}</loc>\n    <lastmod>${dataModifica(file)}</lastmod>\n  </url>`);
}

const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  voci.join('\n') + '\n</urlset>\n';

if (process.argv.includes('--prova')) console.log(xml);
else {
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml, 'utf8');
  console.log(`sitemap.xml scritta: ${voci.length} pagine`);
}
