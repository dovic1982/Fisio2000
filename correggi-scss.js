// Uso, dalla radice del progetto: node correggi-scss.js
const fs = require('fs');
const base = 'assets/scss/';
const changes = new Map();

function edit(file, fn) {
  const src = fs.readFileSync(base + file, 'utf8');
  const out = fn(src, src.includes('\r\n') ? '\r\n' : '\n');
  if (out === src) console.log('già corretto: ' + file);
  else changes.set(file, out);
}

function fail(msg) {
  throw new Error(msg + ' - nessun file modificato');
}

// Sposta gli @include in fondo al blocco del selettore
function moveToEnd(src, eol, selector, names) {
  const found = names.map(name => {
    const re = new RegExp('^[ \\t]*@include mobile\\.' + name + ';[ \\t]*\\r?\\n', 'm');
    if (!re.test(src)) fail('@include ' + name + ' non trovato');
    return re;
  });
  let rest = src;
  found.forEach(re => { rest = rest.replace(re, ''); });

  const start = rest.search(new RegExp('^\\' + selector + '\\s*\\{', 'm'));
  if (start < 0) fail('blocco ' + selector + ' non trovato');
  // Conta le graffe ignorando commenti e stringhe
  const tokens = /\/\*[\s\S]*?\*\/|\/\/.*|"[^"\n]*"|'[^'\n]*'|[{}]/g;
  tokens.lastIndex = start;
  let depth = 0, end = -1, m;
  while ((m = tokens.exec(rest))) {
    if (m[0] === '{') depth++;
    else if (m[0] === '}' && --depth === 0) { end = m.index; break; }
  }
  if (end < 0) fail('chiusura di ' + selector + ' non trovata');

  const block = names.map(n => '  @include mobile.' + n + ';' + eol).join('');
  const head = rest.slice(0, end).replace(/\s*$/, eol);
  const out = head + eol + block + rest.slice(end);
  // Se erano già in fondo, lascia il file com'è
  return out.replace(/\s+/g, '') === src.replace(/\s+/g, '') ? src : out;
}

edit('layouts/_sections-global.scss', src =>
  src.replace(/^\/\/ main: main\.scss/, '// main: ../main.scss'));

edit('responsive/_mobile.scss', src => {
  const re = /(@mixin header-layout\s*\{\s*@media \(max-width: )(1200px|1199px)\)/;
  if (!re.test(src)) fail('mixin header-layout non riconosciuto');
  return src.replace(re, '$11199px)');
});

edit('sections/_services.scss', (src, eol) =>
  moveToEnd(src, eol, '.services', ['services-cards', 'services-cards-compact']));

edit('sections/_contact.scss', (src, eol) =>
  moveToEnd(src, eol, '.contact', ['contact-compact']));

for (const [file, out] of changes) {
  fs.writeFileSync(base + file, out);
  console.log('corretto: ' + file);
}
