#!/usr/bin/env node
/*
 * Scrive robots.txt seguendo il meta robots di index.html:
 * con "noindex" blocca tutto, altrimenti permette la scansione e indica la sitemap.
 *
 *   node scripts/genera-robots.js --prova   // mostra il risultato senza scrivere
 *   node scripts/genera-robots.js           // scrive robots.txt
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITO = 'https://www.fisio2000.it/';

const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .replace(/<!--[\s\S]*?-->/g, ''); // ignora il meta commentato
const meta = index.match(/<meta name="robots" content="([^"]*)"/);
const bloccato = Boolean(meta) && /noindex/i.test(meta[1]);

const testo = bloccato
  ? 'User-agent: *\nDisallow: /\n'
  : `User-agent: *\nAllow: /\n\nSitemap: ${SITO}sitemap.xml\n`;

if (process.argv.includes('--prova')) console.log(testo);
else {
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), testo, 'utf8');
  console.log(`robots.txt scritto: ${bloccato ? 'sito BLOCCATO (noindex)' : 'sito aperto'}`);
}
