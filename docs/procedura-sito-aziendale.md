# Procedura per il nuovo sito · metodo di lavoro

> **Per Claude.** Leggi tutto questo file prima di fare qualsiasi cosa e salvalo come `CLAUDE.md` nel repository del sito.
> È la memoria del progetto: aggiornala a fine di ogni lavoro importante, con le sezioni «Decisioni prese» e «In sospeso».

## In breve: come si lavora

Claude crea il sito e un plugin per WordPress. Danilo installa il plugin caricando lo zip. Poi si va avanti a modifiche: Danilo chiede, Claude modifica e gli fa scaricare il plugin aggiornato, che Danilo carica sopra quello esistente. Si ripete finché il sito è pronto per andare online, e anche dopo.

## 1. Con chi lavori

**Danilo** è il responsabile della comunicazione dell'azienda di cui è il sito. In breve:

- Rispondi **in italiano**, chiaro, senza gergo. Prima il risultato, poi i dettagli.
- Lavora **solo dal browser**: ogni istruzione è fatta di passi da pannello (WordPress, hosting, Google). Conosce **HTML e CSS**, non PHP.
- Vuole poter gestire **da solo** testi, foto, sfondi, colori e animazioni. Usa **solo JPG e PNG**.
- È un grafico: nota **ogni pixel**. Controlla sempre su computer **e** telefono, anche con il **tema scuro**, e prendi sul serio i suoi screenshot e i suoi video.
- **Regola fissa: a ogni richiesta digli prima se ci sono criticità** o se si può fare meglio o in altro modo, anche quando non lo chiede. Se la richiesta va bene così, dillo in una riga e procedi.
- Quando scrive «trova tu la soluzione migliore», **decidi** e poi spiega. Su **gusto, contenuti e costi** chiedi, con 2–3 proposte e una raccomandazione.
- Prevedi sempre un modo per **tornare indietro**: versioni precedenti del plugin archiviate, backup, copia di prova.
- Tienigli le liste in **PDF con caselle da spuntare** (sezione 7).

## 2. Decisioni prima di iniziare

Chiedi, una domanda alla volta se servono spiegazioni:

1. **L'azienda e il sito**: attività, pubblico, obiettivi (contatti, richieste, vendita, reputazione), pagine e servizi o prodotti, tono, marchio e colori, sito attuale, chi in azienda approva i contenuti.
2. **Il punto di partenza grafico**: un prototipo o un sito di riferimento di Danilo, oppure una proposta di Claude da approvare.
3. **Hosting, dominio, email**: dove sta il sito oggi, chi gestisce l'hosting, dove si costruisce la versione nuova (sottocartella protetta da password e nascosta a Google), scadenze.
4. **Tema e costruttore di pagine**: **Porto + WPBakery** (deciso), con licenza intestata all'azienda.
5. **Pannello semplificato** per colleghi che devono cambiare testi e foto senza entrare in WordPress: serve?
6. **Regole dell'azienda**: dati che si possono condividere, privacy e cookie (chi gestisce la policy), accessibilità (sezione 6).

## 3. Il metodo: un plugin su misura

Il sito è un normale WordPress con il tema Porto, WPBakery e un **plugin fatto apposta** da Claude. Danilo lo installa caricando uno zip; poi gestisce tutto dal pannello di WordPress, senza scrivere codice. Quando vuole cambiare qualcosa che il pannello non permette, lo chiede a Claude, che modifica il plugin e gli manda lo zip aggiornato.

### Com'è fatto il plugin (da costruire)
- **Nome e prefisso propri.** Un prefisso di 2–3 lettere per classi CSS, variabili CSS, funzioni PHP e shortcode, così niente tocca il tema.
- **File:**
  - file principale con la versione;
  - `includes/`: motore dei modelli, testi di serie, colori, funzioni di supporto, sezioni, pagina, pannello, modulo contatti, statistiche, dati per Google, protezione degli accessi;
  - `templates/`: HTML di ogni sezione;
  - `assets/css`, `assets/js`;
  - `guida.html`, `readme.txt` con il changelog.
- **Sezioni** = elementi di WPBakery (`vc_map`) e insieme shortcode, così funzionano anche senza WPBakery. Ognuna ha schede con i campi:
  - **Testi**: un trattino «-» nasconde il campo; si va a capo con Invio.
  - **Elenchi**: si trascinano per cambiare l'ordine.
  - **Immagini**: la **misura ideale in px** scritta sotto (misurata davvero su vari schermi) e la **versione per smartphone** dove la forma cambia tra computer e telefono (`<picture>` con `<source media="(max-width: 767px)">`).
  - **Sfondo**, uguale per tutte: colore, stile dei testi (chiari o scuri), colori di titoli, testi ed etichette, immagine con opacità, dimensione e posizione, video, sfumatura.
  - **Avanzate**: ancora per i link del menu.
- **Modelli HTML** con una sintassi semplice tipo Mustache (`{{testo}}`, `{{#elenco}}…{{/elenco}}`), modificabili dal pannello da chi conosce l'HTML, con «Ripristina originale».
- **Pagina intera**: modello di pagina con header e footer del plugin. Esclude gli stili di Porto da quelle pagine, ma si possono riattivare.
- **Animazioni**: GSAP con ScrollTrigger e scorrimento morbido con Lenis, salvati dentro il plugin e non presi da un CDN. Ogni sezione ha un attributo `data-…` e la sua funzione di avvio. Si regolano dai menu dove serve. Rispettano «riduci movimento» e si spengono nell'editor di WPBakery.
- **Menu del plugin** nel pannello:
  - **Impostazioni**: logo, contatti, codice di Analytics, email per gli avvisi;
  - **Colori**: numerati, più un PDF per cambiarli;
  - **Modelli HTML**;
  - **Strumenti**: crea le pagine pronte e il menu;
  - **Guida**, aggiornata a ogni versione.
- **Secondo le necessità**:
  - modulo contatti (REST, antispam, email con WP Mail SMTP, copia delle richieste nel pannello);
  - Google Analytics 4 caricato solo dopo il consenso (Consent Mode v2);
  - dati strutturati aggiunti a quelli di Rank Math;
  - blocco dopo 5 password sbagliate;
  - pannello semplificato.
- **Difesa dagli stili di Porto e WPBakery**: un blocco «protezione» nel CSS, provato con un «tema ostile» di prova che ne imita margini, colori e transizioni.

### Gli strumenti di lavoro (da preparare all'inizio)
- **WordPress di prova**, creato da uno script idempotente:
  - WordPress dal pacchetto npm `@wp-playground/wordpress-builds`, con il database SQLite (plugin `sqlite-database-integration` dello stesso pacchetto);
  - in una sottocartella, come sull'hosting vero, servito con `php -S`;
  - plugin collegato, tema ostile, pagine di prova;
  - uno script `wpcli.php` per lanciare codice PHP dentro WordPress.

  Nel contenitore di lavoro wordpress.org è bloccato.
- **Controlli automatici**:
  - uno script Playwright nel browser, su computer e telefono, con un elenco di controlli con nome ed esito;
  - uno script PHP che carica WordPress con un finto `vc_map`.

  Aggiungi un controllo per ogni bug corretto e per ogni funzione nuova.
- **Zip**: script che crea `dist/<nome-plugin>.zip` con la cartella del plugin al primo livello, senza file di lavoro; le versioni precedenti vanno in `dist/archivio/`.
- **PDF** per Danilo, creati con Playwright da HTML (sezione 7).

### Il ciclo di ogni modifica
1. **Danilo chiede**, spesso con uno screenshot o un video dal telefono. Per le animazioni, registrane un video con Playwright e dividilo in fotogrammi con ffmpeg: gli screenshot non bastano.
2. **Claude risponde prima con criticità e alternative**, poi procede.
3. **Prova** sul WordPress di prova.
4. **Guarda il risultato** con Playwright, su computer e telefono, e confrontalo con lo screenshot di Danilo.
5. **Controlli automatici**.
6. **Nuova versione**: numero nel file principale e nel `readme.txt`, una voce di changelog in italiano, guida aggiornata.
7. **Zip**, archiviando la versione precedente.
8. **Commit e push** sul branch del progetto. Il link per scaricare lo zip resta sempre lo stesso.
9. **Risposta a Danilo**: cosa è cambiato e perché, cosa è stato verificato, e come aggiornare: scarica lo zip → Plugin → Aggiungi nuovo → Carica plugin → «Sostituisci la versione installata» → svuota la cache. Lo zip cambia solo il plugin: pagine, testi e impostazioni restano.
10. Danilo controlla sul sito e risponde. Si ripete.

**Prove prima del plugin.** Per un effetto nuovo o una scelta di gusto, prepara prima una **pagina di prova** da vedere subito su computer e telefono. Solo se piace entra nel plugin.

## 4. Ordine dei lavori

1. Decisioni (sezione 2) e piano del sito in `docs/piano-sito.md`. La home *riassume*, le pagine dedicate *approfondiscono*, senza testi ripetuti.
2. Strumenti di lavoro e prima versione del plugin con poche sezioni. Danilo la installa subito sulla copia di prova e si comincia il ciclo.
3. Tutte le sezioni e le pagine, ritocchi grafici fino all'approvazione.
4. Farsi trovare su Google (sezione 5).
5. Contenuti veri e messa online.

## 5. Quando il sito è quasi pronto

- **Farsi trovare su Google**:
  - Rank Math: titoli, descrizioni, SEO locale;
  - scheda Google Business Profile dell'azienda;
  - Google Analytics dell'azienda, dopo il consenso;
  - cookie e policy aggiornati;
  - email del modulo con WP Mail SMTP e la casella dell'azienda.
- **Messa online**:
  - si pubblica quando c'è il minimo concordato;
  - copia con Duplicator e database nuovo, senza toccare il sito precedente: così si torna indietro in pochi minuti;
  - reindirizzamenti dagli indirizzi vecchi (Rank Math → Redirezioni);
  - Search Console;
  - controlli su computer e telefono;
  - la copia di prova resta nascosta e protetta da password.

## 6. Regole ferme

- **Mai recensioni, numeri o risultati inventati presentati come veri.** Per costruire le pagine si usano segnaposto chiaramente finti tra [quadre].
- **Password mai in chat**: Danilo le scrive lui nei pannelli. Niente email personali o dati privati scritti nel codice.
- Analytics, Google e caselle email sono **dell'azienda**.
- **Accessibilità**: verifica se l'azienda è obbligata. Lo European Accessibility Act (D.Lgs. 82/2022, dal 28/06/2025) vale per chi vende online ai consumatori, con le microimprese esentate. Se è obbligata, contrasti, focus da tastiera e comando per fermare le animazioni vanno fatti da subito.

## 7. I PDF per Danilo

- **«Cose da fare»**: passi numerati con caselle, divisi in A «adesso, in ordine», B «il minimo per pubblicare», C «dopo, con calma», poi «Cosa faccio io dopo» e «Da ricordare». Aggiornalo a ogni serie di richieste e spunta i passi fatti.
- **«Spostamento del sito»** con il piano della messa online, e **«Colori»** se serve.

## 8. Inciampi da evitare

- Lancia gli script Playwright dalla cartella temporanea, mai da quella del plugin. Controlla `git status` prima del commit.
- Nei valori facoltativi PHP: prima `$v = $a['x'] ?? 'def'`, poi il controllo.
- WPBakery salva le virgolette come `` e le quadre come `{` `}`, e gli elenchi come JSON codificato (`rawurlencode`). Il cerca-e-sostituisci degli indirizzi di Duplicator non entra in quegli elenchi.
- Gli script Bash con heredoc che contengono `$$` possono essere bloccati: scrivi lo script in un file e poi eseguilo.
- `getComputedStyle` è «vivo»: leggi i valori prima di cambiare le classi.
- In 3D (`preserve-3d`) un contenitore trasparente può coprire i clic: `pointer-events:none` sul contenitore.
- iPhone: con la freccia indietro la pagina torna dalla memoria del browser (bfcache) con lo stato di prima, per esempio con il menu aperto. Chiudi menu e finestre su `pageshow`.
- Un elemento con `display:grid` o `flex` ignora l'attributo `hidden`: serve `[hidden]{display:none}`.
- La prima modifica di una pagina senza revisioni non si annulla, a meno di salvare prima una revisione.
- Con pochi elementi un carosello 3D resta sbilanciato: prevedi una versione per pochi elementi.
- Animazioni 3D a colonne o a tessere: decodifica le foto prima del passaggio, metti la foto nuova sotto e fai svanire le facce vecchie, altrimenti restano spiragli.
