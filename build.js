// Inserisce partials/footer.html in tutte le pagine .html della cartella principale.
// Uso: "node build.js" (una volta) oppure "node build.js --watch" (a ogni salvataggio).
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PARTIALS = path.join(ROOT, "partials");
// Riconosce il footer esistente oppure il vecchio richiamo a footer.js
const TARGET = /<footer id="footer"[\s\S]*?<\/footer>|<script src="assets\/js\/footer\.js"><\/script>/;

function build() {
  const footer = fs.readFileSync(path.join(PARTIALS, "footer.html"), "utf8").trim();
  if (!footer.startsWith('<footer id="footer"') || !footer.endsWith("</footer>")) {
    console.error('footer.html deve iniziare con <footer id="footer" e finire con </footer>. Nessuna modifica.');
    return;
  }
  for (const file of fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"))) {
    const full = path.join(ROOT, file);
    const html = fs.readFileSync(full, "utf8");
    if (!TARGET.test(html)) {
      console.warn(`Footer non trovato in ${file}`);
      continue;
    }
    const result = html.replace(TARGET, () => footer);
    if (result !== html) {
      fs.writeFileSync(full, result);
      console.log(`Aggiornato ${file}`);
    }
  }
  console.log("Fatto.");
}

build();

if (process.argv.includes("--watch")) {
  let timer;
  fs.watch(PARTIALS, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { build(); } catch (e) { console.error(e.message); }
    }, 200);
  });
  console.log("In attesa di modifiche a partials/footer.html...");
}
