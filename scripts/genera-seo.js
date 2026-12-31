#!/usr/bin/env node
/*
 * Scrive title, description, canonical, Open Graph, Twitter Card e JSON-LD
 * di ogni pagina, raccolti tra <!-- SEO --> e <!-- /SEO -->.
 * I testi si modificano QUI, poi si rilancia lo script.
 *
 *   node scripts/genera-seo.js --prova   // mostra cosa cambierebbe
 *   node scripts/genera-seo.js           // aggiorna i file
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITO = 'https://www.fisio2000.it/';
const NOME = 'Dott. Antonello Viceconti';
const IMMAGINE = SITO + 'assets/img/profile/dott_antonello_viceconti.webp';

// servizio: nome del servizio (solo pagine di dettaglio)
const PAGINE = {
  'index.html': {
    title: 'Fisioterapista a Genova e Savona | Dott. Antonello Viceconti | FISIO2000',
    description: 'Dott. Antonello Viceconti, fisioterapista e terapista manipolativo ortopedico a Genova e Savona. Riabilitazione muscoloscheletrica e sportiva.',
  },
  'about.html': {
    tipo: 'AboutPage', voce: 'Chi sono',
    title: 'Chi sono | Dott. Antonello Viceconti | FISIO2000',
    description: 'Fisioterapista, Ph.D. e docente a contratto: il profilo del dott. Antonello Viceconti, specialista in disturbi del rachide e infortuni sportivi.',
  },
  'resume.html': {
    tipo: 'ProfilePage', voce: 'Percorso professionale',
    title: 'Percorso professionale | Dott. Antonello Viceconti | FISIO2000',
    description: 'Formazione universitaria, dottorato di ricerca, docenza e attività clinica del dott. Antonello Viceconti, fisioterapista a Genova e Savona.',
  },
  'services.html': {
    tipo: 'CollectionPage', voce: 'Servizi',
    title: 'Servizi di fisioterapia a Genova e Savona | Dott. Antonello Viceconti | FISIO2000',
    description: 'Valutazione fisioterapica, terapia manuale, riabilitazione muscoloscheletrica e sportiva, fisioterapia per anziani e a domicilio.',
  },
  'services-approfondita-valutazione-fisioterapica.html': {
    servizio: 'Approfondita valutazione fisioterapica',
    title: 'Valutazione fisioterapica approfondita | Dott. Antonello Viceconti | FISIO2000',
    description: 'Prima seduta di circa un’ora e mezza con colloquio ed esame fisico, per arrivare a una diagnosi funzionale e a un piano terapeutico personalizzato.',
  },
  'services-riabilitazione-disordini-muscolo-scheletrici.html': {
    servizio: 'Riabilitazione dei disordini muscolo-scheletrici',
    title: 'Riabilitazione muscolo-scheletrica | Dott. Antonello Viceconti | FISIO2000',
    description: 'Riabilitazione dei disordini muscolo-scheletrici con terapia manuale ed esercizio, secondo i principi della pratica basata sulle prove di efficacia.',
  },
  'services-riabilitazione-sportiva.html': {
    servizio: 'Riabilitazione sportiva',
    title: 'Riabilitazione sportiva a Genova e Savona | Dott. Antonello Viceconti | FISIO2000',
    description: 'Riabilitazione dopo infortuni traumatici e da sovrauso nello sport, con il dott. Antonello Viceconti a Genova e Savona.',
  },
  'services-terapia-manuale.html': {
    servizio: 'Terapia manuale',
    title: 'Terapia manuale ortopedica (OMT) | Dott. Antonello Viceconti | FISIO2000',
    description: 'La terapia manipolativa ortopedica è un metodo di esame e trattamento dell’apparato muscolo-scheletrico praticato da fisioterapisti specializzati.',
  },
  'services-riabilitazione-paziente-anziano.html': {
    servizio: 'Riabilitazione del paziente anziano',
    title: 'Riabilitazione del paziente anziano | Dott. Antonello Viceconti | FISIO2000',
    description: 'Fisioterapia per i disturbi muscoloscheletrici dell’anziano: colonna lombare e cervicale, ginocchio, anca, spalla e mano.',
  },
  'services-fisioterapia-domiciliare.html': {
    servizio: 'Fisioterapia domiciliare',
    title: 'Fisioterapia domiciliare | Dott. Antonello Viceconti | FISIO2000',
    description: 'Fisioterapia a casa del paziente o presso la struttura che lo ospita, per chi non ha la possibilità di spostarsi.',
  },
  'privacy-policy.html': {
    voce: 'Privacy Policy',
    title: 'Privacy Policy | Dott. Antonello Viceconti | FISIO2000',
    description: 'Informativa sul trattamento dei dati personali del sito FISIO2000.',
  },
  'cookie-policy.html': {
    voce: 'Cookie Policy',
    title: 'Cookie Policy | Dott. Antonello Viceconti | FISIO2000',
    description: 'Informativa sull’uso dei cookie nel sito FISIO2000.',
  },
};

const ref = (id) => ({ '@id': SITO + '#' + id });
const contatti = { telephone: '+393467643906', email: 'info@fisio2000.it' };

const STUDIO = {
  '@type': 'MedicalClinic', ...ref('clinic'), name: 'FISIO2000', url: SITO, ...contatti,
};
const PERSONA = {
  '@type': 'Person', ...ref('antonello-viceconti'), name: 'Antonello Viceconti',
  jobTitle: 'Fisioterapista', worksFor: ref('clinic'),
};

function sede(id, citta, via, cap, provincia, lat, lon) {
  const terapie = ['Riabilitazione sportiva', 'Terapia manuale', 'Trattamento disturbi cranio-cervicali',
    'Gestione del dolore persistente', 'Trattamento delle cefalee cervicali'];
  return {
    '@type': 'MedicalClinic', ...ref(id), name: 'FISIO2000 ' + citta, url: SITO, ...contatti,
    parentOrganization: ref('clinic'),
    address: { '@type': 'PostalAddress', streetAddress: via, addressLocality: citta,
      addressRegion: provincia, postalCode: cap, addressCountry: 'IT' },
    geo: { '@type': 'GeoCoordinates', latitude: lat, longitude: lon },
    availableService: terapie.map((name) => ({ '@type': 'MedicalTherapy', name })),
  };
}

function jsonLd(file, p, url) {
  if (file === 'index.html') {
    return [
      { ...STUDIO, priceRange: '€€', medicalSpecialty: 'https://schema.org/Physiotherapy',
        founder: ref('antonello-viceconti'),
        sameAs: ['https://x.com/Anto_Viceconti', 'https://www.linkedin.com/in/antonello-viceconti-35b17452/',
          'https://www.facebook.com/dott.viceconti', 'https://www.instagram.com/dott.viceconti/'],
        department: [ref('clinic-genova'), ref('clinic-savona')] },
      PERSONA,
      sede('clinic-genova', 'Genova', 'Via Trebisonda, 2/A', '16129', 'GE', 44.40096607813994, 8.954430314795774),
      sede('clinic-savona', 'Savona', 'Via San Giovanni Bosco 3', '17100', 'SV', 44.3110003581204, 8.4769025),
    ];
  }

  const percorso = [['Home', SITO]];
  if (p.servizio) percorso.push(['Servizi', SITO + 'services.html']);
  percorso.push([p.servizio || p.voce, url]);

  const pagina = { '@type': p.tipo || 'WebPage', '@id': url + '#webpage', url, name: p.title,
    description: p.description, inLanguage: 'it-IT' };
  if (p.tipo === 'AboutPage' || p.tipo === 'ProfilePage') pagina.mainEntity = ref('antonello-viceconti');

  const grafo = [pagina, STUDIO, PERSONA, {
    '@type': 'BreadcrumbList',
    itemListElement: percorso.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
  }];
  if (p.servizio) {
    grafo.push({ '@type': 'Service', name: p.servizio, description: p.description, url, provider: ref('clinic') });
  }
  return grafo;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function blocco(file, p) {
  const url = file === 'index.html' ? SITO : SITO + file;
  const meta = (attr, nome, valore) => `  <meta ${attr}="${nome}" content="${esc(valore)}">`;
  const dati = JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLd(file, p, url) }, null, 2);

  return [
    '<!-- SEO -->',
    `  <title>${esc(p.title)}</title>`,
    meta('name', 'description', p.description),
    `  <link rel="canonical" href="${url}">`,
    '',
    '  <!-- Open Graph -->',
    meta('property', 'og:type', 'website'),
    meta('property', 'og:locale', 'it_IT'),
    meta('property', 'og:site_name', 'FISIO2000'),
    meta('property', 'og:title', p.title),
    meta('property', 'og:description', p.description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', IMMAGINE),
    meta('property', 'og:image:type', 'image/webp'),
    meta('property', 'og:image:width', '855'),
    meta('property', 'og:image:height', '1024'),
    meta('property', 'og:image:alt', NOME),
    '',
    '  <!-- Twitter Card -->',
    meta('name', 'twitter:card', 'summary'),
    meta('name', 'twitter:title', p.title),
    meta('name', 'twitter:description', p.description),
    meta('name', 'twitter:image', IMMAGINE),
    '',
    '  <!-- JSON-LD -->',
    '  <script type="application/ld+json">',
    dati.replace(/</g, '\\u003c').replace(/^/gm, '  '),
    '  </script>',
    '  <!-- /SEO -->',
  ].join('\n');
}

const VECCHI = [
  /<!-- SEO -->[\s\S]*?<!-- \/SEO -->/g,
  /<title>[\s\S]*?<\/title>/g,
  /<meta\s+name="(?:description|twitter:[^"]*)"[^>]*>/g,
  /<meta\s+property="og:[^"]*"[^>]*>/g,
  /<link\s+rel="canonical"[^>]*>/g,
  /<script type="application\/ld\+json">[\s\S]*?<\/script>/g,
  /<!-- (?:Open Graph|Twitter Card) -->/g,
];

function aggiorna(html, file) {
  const fine = html.indexOf('</head>');
  if (fine < 0) return null;
  let head = html.slice(0, fine).replace(/\r\n/g, '\n');
  for (const regex of VECCHI) head = head.replace(regex, '');
  head = head.replace(/\n(?:[ \t]*\n){2,}/g, '\n\n');

  // Dopo robots (con l'eventuale riga commentata), altrimenti dopo viewport
  const punto =
    head.match(/<meta name="robots"[^>]*>(\s*<!-- <meta name="robots"[^>]*> -->)?/) ||
    head.match(/<meta[^>]*name="viewport"[^>]*>/);
  if (!punto) return null;
  const i = punto.index + punto[0].length;
  const resto = head.slice(i).replace(/^\s*/, '');
  head = head.slice(0, i) + '\n\n  ' + blocco(file, PAGINE[file]) + '\n\n  ' + resto;

  if (html.includes('\r\n')) head = head.replace(/\n/g, '\r\n');
  return head + html.slice(fine);
}

const prova = process.argv.includes('--prova');
for (const file of Object.keys(PAGINE)) {
  const percorso = path.join(ROOT, file);
  if (!fs.existsSync(percorso)) { console.log(`${file}: non trovata`); continue; }
  const prima = fs.readFileSync(percorso, 'utf8');
  const dopo = aggiorna(prima, file);
  if (dopo === null) { console.log(`${file}: ATTENZIONE, manca </head> o viewport`); continue; }
  if (dopo === prima) { console.log(`${file}: già allineata`); continue; }
  if (!prova) fs.writeFileSync(percorso, dopo, 'utf8');
  console.log(`${file}: ${prova ? 'da aggiornare' : 'aggiornata'}`);
}
