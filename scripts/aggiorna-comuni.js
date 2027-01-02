#!/usr/bin/env node
/*
 * Copia le parti comuni di index.html in tutte le altre pagine .html del sito.
 *
 * Uso (dalla radice del progetto):
 *   node scripts/aggiorna-comuni.js --prova   // mostra cosa cambierebbe
 *   node scripts/aggiorna-comuni.js           // aggiorna i file
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SORGENTE = 'index.html';

const BLOCCHI = {
  'robots': /<meta name="robots"[^>]*>(\s*<!-- <meta name="robots"[^>]*> -->)?/,
  'favicon e font': /<!-- Favicons -->[\s\S]*?(?=<!-- Vendor CSS Files -->)/,
  'css': /<!-- Vendor CSS Files -->[\s\S]*?<link href="assets\/css\/main\.css"[^>]*>/,
  'skip link': /<a class="skip-link"[\s\S]*?<\/a>/,
  'header': /<header id="header"[\s\S]*?<\/header>/,
  'footer': /<footer id="footer"[\s\S]*?<\/footer>/,
  'scroll top': /<a href="#" id="scroll-top"[\s\S]*?<\/a>/,
  // il banner non deve contenere altri <div>
  'cookie banner': /<div id="cb-cookie-banner"[\s\S]*?<\/div>/,
  'js': /<!-- Vendor JS Files -->[\s\S]*?<script src="assets\/js\/main\.js"[^>]*><\/script>/,
};

// Se la pagina non ha un blocco, viene inserito dopo questo riferimento.
// 'css' e 'js' non hanno riferimento: meglio un avviso che caricare due volte.
const DOPO = {
  'robots': /<meta[^>]*name="viewport"[^>]*>/,
  'skip link': /<body[^>]*>/,
  'header': BLOCCHI['skip link'],
  'footer': /<\/main>/,
  'scroll top': BLOCCHI['footer'],
  'cookie banner': BLOCCHI['scroll top'],
};

const SCRIPT_COOKIE = '<script src="assets/vendor/cookie-banner/cookie-banner.js"></script>';

function inserisciDopo(html, trovato, testo) {
  const i = trovato.index + trovato[0].length;
  return html.slice(0, i) + testo + html.slice(i);
}

function voceAttiva(header, pagina) {
  const pulito = header.replaceAll(' class="active" aria-current="page"', '');
  // Le pagine services-*.html evidenziano la voce "Servizi"
  const voce = pagina.startsWith('services-') ? 'services.html' : pagina;
  const attributi = ' class="active"' + (voce === pagina ? ' aria-current="page"' : '');
  return pulito.replace(`<li><a href="${voce}">`, `<li><a href="${voce}"${attributi}>`);
}

function aggiorna(html, pagina, blocchi) {
  const avvisi = [];

  for (const [nome, regex] of Object.entries(BLOCCHI)) {
    // La 404 resta sempre noindex
    if (nome === 'robots' && pagina === '404.html') continue;
    const nuovo = nome === 'header' ? voceAttiva(blocchi[nome], pagina) : blocchi[nome];
    if (regex.test(html)) {
      html = html.replace(regex, () => nuovo);
      continue;
    }
    const punto = DOPO[nome] && html.match(DOPO[nome]);
    if (punto) {
      html = inserisciDopo(html, punto, '\n\n  ' + nuovo);
    } else {
      avvisi.push(`'${nome}' non inserito: controlla a mano`);
    }
  }

  // Lo script del banner va subito dopo il banner, una volta sola
  html = html
    .split(/(?<=\n)/)
    .filter((riga) => riga.trim() !== SCRIPT_COOKIE)
    .join('');
  const banner = html.match(BLOCCHI['cookie banner']);
  if (banner) html = inserisciDopo(html, banner, '\n  ' + SCRIPT_COOKIE);

  if (!/^\s*<!doctype/i.test(html)) html = '<!DOCTYPE html>\n' + html.trimStart();

  html = html.replace(/[ \t]*(<!-- Preloader -->\s*)?<div id="preloader">\s*<\/div>\r?\n?/, '');

  return { html, avvisi };
}

function main() {
  const prova = process.argv.includes('--prova');
  const sorgente = fs.readFileSync(path.join(ROOT, SORGENTE), 'utf8');

  const blocchi = {};
  for (const [nome, regex] of Object.entries(BLOCCHI)) {
    const trovato = sorgente.match(regex);
    if (!trovato) {
      console.error(`ERRORE: '${nome}' non trovato in ${SORGENTE}`);
      process.exit(1);
    }
    blocchi[nome] = trovato[0];
  }

  const pagine = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && f !== SORGENTE).sort();
  for (const pagina of pagine) {
    const file = path.join(ROOT, pagina);
    const prima = fs.readFileSync(file, 'utf8');
    if (!prima.includes('<body')) continue;

    const { html, avvisi } = aggiorna(prima, pagina, blocchi);
    let stato = 'già allineata';
    if (html !== prima) {
      stato = prova ? 'da aggiornare' : 'aggiornata';
      if (!prova) fs.writeFileSync(file, html, 'utf8');
    }
    console.log(`${pagina}: ${stato}`);
    avvisi.forEach((a) => console.log(`  ATTENZIONE: ${a}`));
  }
}

main();
