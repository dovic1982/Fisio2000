#!/usr/bin/env node
/*
 * Scrive llms.txt usando title e description delle pagine .html.
 * Va lanciato dopo genera-seo.js.
 *
 *   node scripts/genera-llms.js --prova   // mostra il risultato senza scrivere
 *   node scripts/genera-llms.js           // scrive llms.txt
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITO = 'https://www.fisio2000.it/';
const ESCLUSE = ['404.html'];
const SEGNAPOSTO = /Transform Your Operations|Necessitatibus eius/;

const INTESTAZIONE = `# FISIO2000 - Fisioterapia e Riabilitazione

> Studio di fisioterapia del Dott. Antonello Viceconti, fisioterapista e terapista manipolativo ortopedico a Genova e Savona. Riceve su appuntamento.

## Contatti

- Telefono: +39 346 7643906
- Email: info@fisio2000.it
- Sede di Genova: Via Trebisonda, 2/A, 16129 Genova GE
- Sede di Savona: Via San Giovanni Bosco 3, 17100 Savona SV
`;

// Sezioni del file, nell'ordine di stampa
const SEZIONI = {
  'Pagine principali': (f) => !f.startsWith('services-') && !f.endsWith('-policy.html'),
  'Servizi': (f) => f.startsWith('services-'),
  'Optional': (f) => f.endsWith('-policy.html'),
};

const decodifica = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&').trim();

const pagine = fs.readdirSync(ROOT)
  .filter((f) => f.endsWith('.html') && !ESCLUSE.includes(f))
  // index per prima, poi in ordine alfabetico
  .sort((a, b) => (b === 'index.html') - (a === 'index.html') || a.localeCompare(b))
  .map((file) => ({ file, html: fs.readFileSync(path.join(ROOT, file), 'utf8') }))
  .filter(({ file, html }) => {
    if (!html.includes('<body')) return false;
    if (!SEGNAPOSTO.test(html)) return true;
    console.log(`${file}: esclusa (contiene testo segnaposto)`);
    return false;
  });

let testo = INTESTAZIONE;
for (const [titolo, appartiene] of Object.entries(SEZIONI)) {
  const voci = pagine.filter(({ file }) => appartiene(file)).map(({ file, html }) => {
    const nome = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] || file;
    const descrizione = html.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1];
    const url = file === 'index.html' ? SITO : SITO + file;
    return `- [${decodifica(nome)}](${url})` + (descrizione ? `: ${decodifica(descrizione)}` : '');
  });
  if (voci.length) testo += `\n## ${titolo}\n\n${voci.join('\n')}\n`;
}

if (process.argv.includes('--prova')) console.log(testo);
else {
  fs.writeFileSync(path.join(ROOT, 'llms.txt'), testo, 'utf8');
  console.log('llms.txt scritto');
}
