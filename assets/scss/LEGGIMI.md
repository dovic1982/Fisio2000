# SCSS – Centralizzazione mobile e tablet

## Installazione

Il pacchetto contiene tutti i 29 file SCSS, a partire dai sorgenti originali forniti nelle due richieste. Non è necessario applicare prima il precedente ZIP.

1. Conservare una copia della cartella SCSS originale (e del CSS compilato).
2. Estrarre il contenuto dello ZIP nella cartella SCSS del progetto, mantenendo i percorsi indicati sotto. Sostituire anche `main.scss` e `_variables.scss`.
3. Ricompilare `main.scss` con lo stesso compilatore Sass già usato per il progetto (ad esempio Easy Compile in VS Code). È necessario un compilatore che supporti `@use`, come Dart Sass; non occorre introdurre `@import`.
4. Lasciare inalterati HTML, JavaScript, Bootstrap e gli altri asset. Nessun CSS compilato è incluso nel pacchetto.

```text
scss/
  main.scss
  _variables.scss
  _layouts.scss
  _sections.scss
  layouts/      (11 file)
  sections/     (13 file)
  responsive/
    _mobile.scss
```

## Logica del refactor

Tutte le 35 media query `max-width` (mobile e tablet) sono ora in `responsive/_mobile.scss`. I 35 mixin comprendono 33 blocchi estratti, un mixin contenente i due override finali preesistenti e un mixin che definisce `--nav-mobile-background-color`. La definizione della variabile CSS è centralizzata, ma resta emessa in `:root`, nella posizione originale. I colori condivisi restano in `_variables.scss`.

I componenti usano `@use '../responsive/_mobile.scss' as mobile;` e richiamano i mixin nella stessa posizione e nello stesso contesto di annidamento delle regole originali. Nel file mobile ogni mixin è commentato con il contesto di inclusione. Non ripetere il selettore del contesto dentro il mixin, altrimenti si modifica la specificità del CSS compilato.

Il modulo mobile non genera CSS quando viene caricato: contiene soltanto variabili Sass e definizioni di mixin. `main.scss` richiama `mobile.final-overrides` dopo `_typography-scale.scss`, preservando la precedenza degli override preesistenti. `_layouts.scss` e `_sections.scss` non sono stati modificati.

Le tre media query `min-width: 1200px`, le tre relative a `prefers-reduced-motion`, la tipografia fluida (`clamp`), gli stati condivisi, i selettori desktop e le regole comuni sono rimasti nei file di competenza. Non sono stati aggiunti nuovi breakpoint, né uniformati quelli esistenti.

## Revisione della cascata: punti da valutare separatamente

| File / area | Comportamento preesistente rilevato | Intervento eventuale |
|---|---|---|
| `_general.scss` / `_typography-scale.scss` | Gli override di `h1`–`h6` a 380px usano `!important`, ma la scala globale successiva usa gli stessi selettori e `!important`: prevale la scala globale. Anche varie dimensioni di titoli delle singole sezioni, senza `!important`, non prevalgono sulla scala globale. | Stabilire se i titoli devono seguire sempre la scala globale oppure ammettere eccezioni mobile. |
| `_services.scss` | A 767.98px viene richiesto `margin-bottom: 1rem` e a 575.98px `text-align: center` sulle card. Le successive regole comuni `.services .service-item` impongono `margin-bottom: 0` e `text-align: left`. | Se si desiderano davvero gli override mobile, spostare i richiami dei mixin dopo le regole comuni interessate. |
| `_contact.scss` | A 380px il padding della `.contact-form` è impostato a `1rem`, ma una media query successiva a 992px lo reimposta a `1.5rem`. | Separare gli override compatti di `.info-box` e `.contact-form`, richiamando quello del form dopo il suo padding tablet. |
| `_header.scss` / `_navmenu.scss` | Il layout dell'header mobile vale fino a 1200px inclusi; il menu desktop parte da 1200px, quello mobile termina a 1199px. A 1200px convivono header compatto e menu desktop; tra 1199 e 1200px frazionari nessuno dei due blocchi del menu si applica. | Uniformare i limiti solo dopo aver verificato il layout al cambio di breakpoint. |
| `_hero.scss`, `_about.scss`, `_resume.scss` | Alcune funzioni `clamp()` dei pulsanti/link hanno minimo maggiore del massimo (0.9375rem o 0.875rem contro 0.8rem). Il minimo prevale; la dimensione non è realmente fluida. | Stabilire min/max corretti, senza cambiare arbitrariamente i font. |
| `_mobile.scss` | Il padding globale di `.container` a 40px per lato si somma potenzialmente a quello dei titoli in About, Resume e Services. | Verificare la struttura HTML per evitare margini laterali doppi sui telefoni. |
| `_portfolio.scss` | L'overlay delle card è reso visibile da `:hover`; non è presente una regola dedicata agli schermi touch. | Verificare la navigabilità dei link su touch e tastiera; valutare `:focus-within` e una regola per `hover: none` se necessari. |

Le anomalie sopra non sono state corrette in questa versione: lo scopo del refactor è mantenere il comportamento esistente, non ridisegnare il sito. I rilievi sulla struttura HTML e sugli schermi touch sono verifiche da svolgere, non malfunzionamenti accertati in browser.

## Verifiche e collaudo

Consultare `VERIFICA.txt` per gli esiti dei controlli statici. La compilazione effettiva non è stata possibile in questo ambiente: Dart Sass non è installato e l'accesso al registro npm non è disponibile. È stata verificata la ricostruzione delle regole originali a partire dai mixin salvati e il mantenimento della catena di moduli, ma questo non sostituisce un confronto del CSS compilato e un test del sito.

Per verificare l'equivalenza con Dart Sass (PowerShell, dalla cartella che contiene `scss_originale` e `scss_nuovo`):

```powershell
sass --no-source-map --style=compressed ./scss_originale/main.scss ./originale.min.css
sass --no-source-map --style=compressed ./scss_nuovo/main.scss ./nuovo.min.css
Get-FileHash ./originale.min.css, ./nuovo.min.css
```

Usare lo stesso eseguibile e la stessa versione di Sass per entrambi i file. Hash identici confermano l'identità byte per byte del CSS compresso. In caso di differenza, confrontare il CSS espanso, tenendo conto di commenti e formattazione.

Collaudo visuale consigliato in DevTools: 320, 375, 380, 381, 575, 576, 767, 768, 991, 992, 1199, 1200, 1440 px; controllare apertura/chiusura del menu, margini, header fisso, pulsanti, cards dei servizi, form di contatto, titoli, immagini e navigazione touch. Se possibile verificare anche viewport frazionarie vicino ai breakpoint.
