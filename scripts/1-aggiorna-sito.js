#!/usr/bin/env node
/*
 * Lancia in sequenza gli script di manutenzione del sito.
 *
 *   node scripts/1-aggiorna-sito.js --prova   // mostra cosa cambierebbe
 *   node scripts/1-aggiorna-sito.js           // aggiorna i file
 */
'use strict';

const { execFileSync } = require('child_process');
const path = require('path');

// L'ordine conta: sitemap e llms.txt leggono le pagine già aggiornate
const PASSI = [
  'aggiorna-comuni.js', 'genera-seo.js', 'genera-sitemap.js', 'genera-robots.js', 'genera-llms.js',
];
const opzioni = process.argv.slice(2);

// Un refuso (es. --prva) non deve far partire l'aggiornamento vero
const sconosciute = opzioni.filter((o) => o !== '--prova');
if (sconosciute.length) {
  console.error(`Opzione non riconosciuta: ${sconosciute.join(' ')}`);
  process.exit(1);
}

for (const script of PASSI) {
  console.log(`\n=== ${script} ===`);
  try {
    execFileSync(process.execPath, [path.join(__dirname, script), ...opzioni], { stdio: 'inherit' });
  } catch {
    console.error(`\nInterrotto: errore in ${script}`);
    process.exit(1);
  }
}
console.log('\nFatto.');
