#!/usr/bin/env node
/*
 * Scarica Roboto e Outfit in assets/fonts, crea assets/css/fonts.css
 * e sostituisce i link a Google Fonts nelle pagine. Richiede Node 18+.
 *
 *   node utils/scarica-font.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const URL_CSS = 'https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&family=Outfit:wght@300;400;500;600;700&display=swap';
// Con un browser recente Google risponde con file woff2
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const ALFABETI = ['latin', 'latin-ext'];
const LINK = '<link href="assets/css/fonts.css" rel="stylesheet" />';

async function scarica(url) {
  const risposta = await fetch(url, { headers: { 'User-Agent': BROWSER } });
  if (!risposta.ok) throw new Error(`Errore ${risposta.status} su ${url}`);
  return risposta;
}

async function main() {
  const css = await (await scarica(URL_CSS)).text();
  const cartella = path.join(ROOT, 'assets', 'fonts');
  fs.mkdirSync(cartella, { recursive: true });

  const regole = [];
  const scaricati = new Set();
  for (const [, alfabeto, regola] of css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face\s*\{[^}]*\})/g)) {
    if (!ALFABETI.includes(alfabeto)) continue;
    const url = regola.match(/url\((https:[^)]+\.woff2)\)/)?.[1];
    if (!url) continue;
    const nome = path.basename(url);
    if (!scaricati.has(url)) {
      fs.writeFileSync(path.join(cartella, nome), Buffer.from(await (await scarica(url)).arrayBuffer()));
      scaricati.add(url);
    }
    regole.push(`/* ${alfabeto} */\n` + regola.replace(url, `../fonts/${nome}`));
  }
  // Senza font non si tocca nessuna pagina
  if (!regole.length) throw new Error('Nessun font trovato: pagine non modificate.');

  fs.writeFileSync(path.join(ROOT, 'assets', 'css', 'fonts.css'), regole.join('\n') + '\n', 'utf8');
  console.log(`Scaricati ${scaricati.size} file in assets/fonts`);

  for (const file of fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'))) {
    const percorso = path.join(ROOT, file);
    const prima = fs.readFileSync(percorso, 'utf8');
    let inserito = prima.includes('assets/css/fonts.css');
    const dopo = prima.replace(/[ \t]*<link\b[^>]*fonts\.(?:googleapis|gstatic)\.com[^>]*>[ \t]*\r?\n?/g, () => {
      if (inserito) return '';
      inserito = true;
      return `  ${LINK}\n`;
    });
    if (dopo !== prima) {
      fs.writeFileSync(percorso, dopo, 'utf8');
      console.log(`${file}: aggiornata`);
    }
  }
}

main().catch((errore) => {
  console.error(errore.message);
  process.exit(1);
});
