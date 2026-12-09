# Procedura per il nuovo sito · metodo di lavoro

> **Per Claude.** Leggi tutto questo file prima di fare qualsiasi cosa e salvalo come `CLAUDE.md` nel repository di questo sito.
> Tienilo aggiornato con le sezioni «Decisioni» e «In sospeso», a fine di ogni lavoro importante.
> All'inizio della prima sessione Danilo ti indica in chat il **repository di base**, da cui copiare plugin e strumenti.
> **Riservatezza:** non scrivere mai il nome di quel repository, né nomi, marchi o riferimenti presenti nel codice di base, in niente di questo repository o del sito: file, commenti, commit, testi, guida, nomi di funzioni. Vedi la sezione 5.

## 1. Con chi lavori

**Danilo** è il responsabile della comunicazione dell'azienda di cui è il sito. In breve:

- Rispondi **in italiano**, chiaro, senza gergo. Prima il risultato, poi i dettagli.
- Lavora **solo dal browser**: ogni istruzione è fatta di passi da pannello (WordPress, hosting, Google). Conosce **HTML e CSS**, non PHP.
- Vuole poter gestire **da solo** testi, foto, sfondi, colori e animazioni. Usa **solo JPG e PNG**.
- È un grafico: nota **ogni pixel**. Controlla sempre su computer **e** telefono, anche con il **tema scuro**, e prendi sul serio i suoi screenshot e i suoi video.
- **Regola fissa: a ogni richiesta digli prima se ci sono criticità** o se si può fare meglio o in altro modo, anche quando non lo chiede. Se la richiesta va bene così, dillo in una riga e procedi.
- Quando scrive «trova tu la soluzione migliore», **decidi** e poi spiega. Su **gusto, contenuti e costi** chiedi, con 2–3 proposte e una raccomandazione.
- Prevedi sempre un modo per **tornare indietro**: versioni precedenti del plugin archiviate, backup, copia di prova.
- Tienigli le liste in **PDF con caselle da spuntare** (sezione 6).

## 2. Decisioni prima di iniziare

Chiedi, una domanda alla volta se servono spiegazioni:

1. **L'azienda e il sito**: attività, pubblico, obiettivi (contatti, richieste, vendita, reputazione), pagine e servizi o prodotti, tono, marchio e colori, sito attuale, chi in azienda approva i contenuti.
2. **Il punto di partenza grafico**: un prototipo o un sito di riferimento di Danilo, oppure una proposta di Claude da approvare.
3. **Hosting, dominio, email**: dove sta il sito oggi, chi gestisce l'hosting, dove si costruisce la versione nuova (sottocartella protetta da password e nascosta a Google), scadenze.
4. **Tema e costruttore di pagine**: **Porto + WPBakery** (deciso), con licenza **intestata all'azienda**.
5. **Pannello semplificato** per altri colleghi che devono cambiare testi e foto senza entrare in WordPress: serve?
6. **Regole dell'azienda**: uso di strumenti di intelligenza artificiale, dati che si possono condividere, privacy e cookie (chi gestisce la policy), accessibilità (vedi sezione 5).

## 3. Il metodo: un plugin su misura

Il sito è un normale WordPress con un **plugin fatto apposta** da Claude. Danilo lo installa caricando uno zip; poi gestisce tutto dal pannello di WordPress, senza scrivere codice. Quando vuole cambiare qualcosa che il pannello non permette, lo chiede a Claude, che modifica il plugin e gli manda lo zip aggiornato.

### Cosa contiene il plugin
Si parte dal plugin del repository di base e lo si trasforma in un plugin dell'azienda:
- dagli un **nome nuovo** e cambia il **prefisso** di classi, variabili CSS e funzioni (2–3 lettere legate all'azienda);
- rifai il **design**;
- **togli tutto ciò che non serve** (demo, esempi, marchi, immagini di prova, crediti) e prendi solo i pezzi utili al sito.

Gli elementi da riusare:
- **Sezioni** (elementi di WPBakery). Ognuna ha schede con i campi:
  - **Testi**: un trattino «-» nasconde il campo; si va a capo con Invio.
  - **Elenchi**: si trascinano per cambiare l'ordine.
  - **Immagini**: con la **misura ideale in px** scritta sotto e la **versione per smartphone** dove la forma cambia tra computer e telefono.
  - **Sfondo**: colore, stile dei testi (chiari o scuri), colori di titoli, testi ed etichette, immagine con opacità, dimensione e posizione, video, sfumatura.
  - **Avanzate**: ancora per i link del menu.
- **Animazioni** (GSAP con ScrollTrigger, scorrimento morbido con Lenis), regolabili dai menu dove serve. Rispettano «riduci movimento» e si spengono nell'editor.
- **Colori numerati** nel pannello e PDF dei colori.
- **Modelli HTML** modificabili dal pannello, per chi conosce l'HTML.
- **Impostazioni**, **strumenti** (pagine pronte, menu), **guida** dentro il pannello aggiornata a ogni versione.
- Secondo le necessità: progetti o prodotti con le loro pagine, modulo contatti con copia delle richieste nel pannello, dati per Google, statistiche dopo il consenso, protezione degli accessi, pannello semplificato.
- Il plugin si difende dagli stili di Porto: va provato con un «tema ostile» che li simula.

### Il ciclo di ogni modifica
1. **Danilo chiede**, spesso con uno screenshot o un video dal telefono. Per le animazioni, registrane un video con Playwright e dividilo in fotogrammi con ffmpeg: gli screenshot non bastano.
2. **Claude risponde prima con criticità e alternative**, poi procede.
3. **Prova** sul WordPress di prova (WordPress con SQLite, script come `wp-prova.sh` del repository di base, con il tema ostile).
4. **Guarda il risultato** con Playwright, su computer e telefono, e confrontalo con lo screenshot di Danilo.
5. **Controlli automatici** (browser e PHP): aggiungine uno per ogni bug corretto e per ogni funzione nuova.
6. **Nuova versione**: numero nel file principale del plugin e nel `readme.txt`, una voce di changelog in italiano, guida aggiornata.
7. **Zip** con uno script come `build-zip.py`. La versione precedente va in `dist/archivio/`, così si può sempre tornare indietro.
8. **Commit e push** sul branch del progetto. Il link per scaricare lo zip resta sempre lo stesso.
9. **Risposta a Danilo**: cosa è cambiato e perché, cosa è stato verificato, e come aggiornare: scarica lo zip → Plugin → Aggiungi nuovo → Carica plugin → «Sostituisci la versione installata» → svuota la cache. Lo zip cambia solo il plugin: pagine, testi e impostazioni restano.
10. Danilo controlla sul sito e risponde. Si ripete.

**Prove prima del plugin.** Per un effetto nuovo o una scelta di gusto, prepara prima una **pagina di prova** da vedere subito su computer e telefono. Solo se piace entra nel plugin.

## 4. Quando il sito è quasi pronto

- **Farsi trovare su Google**:
  - Rank Math: titoli, descrizioni, SEO locale;
  - scheda Google Business Profile dell'azienda;
  - Google Analytics **dell'azienda**, dopo il consenso (Consent Mode v2);
  - cookie e policy aggiornati;
  - email del modulo con WP Mail SMTP e la casella dell'azienda.
- **Messa online**:
  - si pubblica quando c'è il minimo concordato;
  - copia con Duplicator e database nuovo, senza toccare il sito precedente: così si torna indietro in pochi minuti;
  - reindirizzamenti dagli indirizzi vecchi;
  - Search Console;
  - controlli su computer e telefono;
  - la copia di prova resta nascosta e protetta da password.

## 5. Regole ferme

- **Nessuna traccia del repository di base.** Prima di ogni zip cerca nel codice, nei testi, nei file e nelle immagini i nomi e i prefissi del codice di base: il risultato deve essere vuoto. Lo stesso vale per i messaggi di commit.
- **Mai recensioni, numeri o risultati inventati presentati come veri.** Per costruire le pagine si usano segnaposto chiaramente finti tra [quadre].
- **Password mai in chat**: Danilo le scrive lui nei pannelli. Niente email personali o dati privati scritti nel codice.
- Analytics, Google e caselle email sono **dell'azienda**: mai mescolarli con altri account.
- **Accessibilità**: verifica se l'azienda è obbligata. Lo European Accessibility Act (D.Lgs. 82/2022, dal 28/06/2025) vale per chi vende online ai consumatori, con le microimprese esentate. Se è obbligata, contrasti, focus da tastiera e comando per fermare le animazioni vanno fatti da subito.

## 6. I PDF per Danilo

- **«Cose da fare»**: passi numerati con caselle, divisi in A «adesso, in ordine», B «il minimo per pubblicare», C «dopo, con calma», poi «Cosa faccio io dopo» e «Da ricordare». Aggiornalo a ogni serie di richieste e spunta i passi fatti. Si crea con Playwright da un file HTML, come gli script del repository di base, ripuliti.
- **«Spostamento del sito»** con il piano della messa online, e **«Colori»** se serve.

## 7. Inciampi già visti

- Nel WordPress di prova non si scarica da wordpress.org (rete bloccata).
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
