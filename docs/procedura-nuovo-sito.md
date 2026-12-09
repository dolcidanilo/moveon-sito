# Procedura per un nuovo sito · il metodo MoveOn

> **Per Claude.** Leggi tutto questo file prima di fare qualsiasi cosa. È il metodo con cui è stato costruito il sito di MoveOn Studio
> (repository `dolcidanilo/moveon-sito`, branch `materiali`): lì trovi il plugin e gli strumenti da riusare come base.
> Appena c'è un repository per questo sito, salva questo file come `CLAUDE.md` e tienilo aggiornato
> (sezioni «Decisioni» e «In sospeso»), come la memoria del progetto MoveOn.

## Come si usa (per Danilo)

1. Crea su GitHub un **repository privato** per il nuovo sito (es. `sito-nome-cliente`).
2. Apri **Claude Code** (claude.ai/code) su quel repository e allega questo file.
3. Scrivi: «Leggi la procedura e iniziamo il sito di [nome cliente]».

Claude comincia con le domande della sezione 2 e non scrive codice finché non sono decise.

---

## 1. Con chi lavori

Il titolare è **Danilo**, grafico e consulente di comunicazione freelance (MoveOn Studio, Pescara). Il suo modo di lavorare è descritto anche nella skill «il-mio-metodo» (`skill/il-mio-metodo/SKILL.md` nel repository MoveOn). In breve:

- Rispondi **in italiano**, chiaro, senza gergo. Prima il risultato, poi i dettagli.
- Lavora **solo dal browser**: ogni istruzione è fatta di passi da pannello (WordPress, Aruba, Google). Conosce **HTML e CSS**, non PHP.
- Vuole poter gestire **da solo** testi, foto, sfondi, colori e animazioni. Usa **solo JPG e PNG**.
- È un grafico: nota **ogni pixel**. Controlla sempre su computer **e** telefono, e prendi sul serio i suoi screenshot e i suoi video.
- **Regola fissa: a ogni richiesta digli prima se ci sono criticità** o se si può fare meglio o in altro modo, anche quando non lo chiede. È il suo modo di capire fin dove può spingersi e cosa può vendere. Se la richiesta va bene così, dillo in una riga e procedi. Quando una cosa è **vendibile ai suoi clienti**, faglielo notare insieme a cosa comporta per lui (manutenzione, costi).
- Quando scrive «trova tu la soluzione migliore», **decidi** e poi spiega. Su **gusto, contenuti e costi** chiedi, con 2–3 proposte e una raccomandazione.
- Prevedi sempre un modo per **tornare indietro**: versioni precedenti del plugin archiviate, backup, copia di prova.
- Fatica a ricordare tutto: tienigli le liste in **PDF con caselle da spuntare** (sezione 6).

## 2. Decisioni prima di iniziare

Chiedi, una domanda alla volta se servono spiegazioni:

1. **Il cliente**: attività, città e zona servita, pubblico, obiettivo del sito (contatti, prenotazioni, vendita), servizi o prodotti, tono, logo e colori, sito attuale, recensioni o lavori da mostrare. Crea la sua skill da `skill/MODELLO-CLIENTE.md` del repository MoveOn.
2. **Il punto di partenza grafico**: un prototipo o un sito di riferimento di Danilo (per MoveOn era un file HTML), oppure una proposta di Claude da approvare.
3. **Dove si costruisce.** Su Aruba di Danilo in `/lavori/nome-cliente/`, in una cartella protetta da password e nascosta a Google. Il trasferimento sull'hosting del cliente avviene **solo dopo il saldo**, con **Duplicator** o **WPvivid** (gratuiti). Aruba di Danilo ha **5 database**: chiedi quanti ne restano liberi.
4. **Tema e costruttore di pagine.** Porto e WPBakery hanno una **licenza per sito**: quella di Danilo vale solo per moveonstudio.it. Le strade:
   - **A.** Una licenza nuova per il cliente (costo da mettere nel preventivo) e lo stesso metodo di MoveOn: è la più veloce.
   - **B.** Un plugin che non dipende da un costruttore di pagine: le sezioni si aggiungono, spostano e tolgono dal pannello clienti. Niente licenze, ma quelle funzioni del pannello vanno prima costruite.
   La scelta è di Danilo, perché riguarda i costi: proponila con una raccomandazione.
5. **Pannello clienti** «Il tuo sito · by MoveOn» (su `/gestione/`, già funzionante): serve al cliente per cambiare testi e foto da solo?
6. **Dominio, email, hosting del cliente**: chi li ha, dove, scadenze.
7. **Accordi** (consiglio, non consulenza legale): acconto 30–50%; plugin concesso in **licenza d'uso**; eventuale canone di assistenza.

## 3. Il metodo: un plugin su misura

Il sito è un normale WordPress con un **plugin fatto apposta** da Claude. Danilo lo installa caricando uno zip; poi gestisce tutto dal pannello di WordPress, senza scrivere codice. Quando vuole cambiare qualcosa che il pannello non permette, lo chiede a Claude, che modifica il plugin e gli manda lo zip aggiornato.

### Cosa contiene il plugin
Base: `wordpress/moveon-blocks/` del repository MoveOn. Copialo, dagli il nome del sito (es. `nomecliente-blocks`), cambia il prefisso `mo-` / `--mo-` / `mo_` in uno proprio di 2–3 lettere e rifai il design per il cliente. Di MoveOn resta solo il piccolo marchio nel pannello clienti.

- **Sezioni** (elementi di WPBakery, o del pannello con la strada B). Ognuna ha schede con i campi:
  - **Testi**: titoli e frasi; un trattino «-» nasconde il campo; si va a capo con Invio.
  - **Elenchi**: card, servizi, domande, che si trascinano per cambiare l'ordine.
  - **Immagini**: con la **misura ideale in px** scritta sotto e la **versione per smartphone** dove la forma cambia tra computer e telefono.
  - **Sfondo**: colore, stile dei testi (chiari o scuri), colori di titoli, testi ed etichette, immagine con opacità, dimensione e posizione, video, sfumatura.
  - **Avanzate**: ancora per i link del menu.
- **Animazioni** (GSAP con ScrollTrigger, scorrimento morbido con Lenis). Ogni sezione ha la sua, e dove serve si sceglie da un menu: tipo di passaggio tra le foto della hero, durata, animazione del numero e così via. Rispettano «riduci movimento» e si spengono nell'editor.
- **Colori numerati** (MoveOn → Colori) e il PDF dei colori: Danilo cambia la palette da solo o rimanda il PDF corretto.
- **Modelli HTML** modificabili dal pannello (motore `MO_Tpl`), per chi conosce l'HTML.
- **Impostazioni**: logo, contatti, telefono e WhatsApp, zona servita, codice di Analytics, email per gli avvisi.
- **Strumenti**: crea le pagine pronte e il menu, mette in ordine i servizi.
- **Guida** dentro il pannello (MoveOn → Guida), aggiornata a ogni versione.
- **Progetti** del portfolio con le loro pagine, **modulo contatti** con copia delle richieste nel pannello, **dati per Google**, **statistiche** dopo il consenso, **protezione degli accessi**, **pannello clienti**.
- Il plugin si difende dagli stili del tema: va provato con un «tema ostile», come in `tests/tema-ostile.php`.

Prendi dal repository MoveOn solo ciò che serve al cliente: un sito piccolo non ha bisogno di tutto.

### Il ciclo di ogni modifica
1. **Danilo chiede**, spesso con uno screenshot o un video dal telefono. Se il problema è un'animazione, registrane un video con Playwright e dividilo in fotogrammi con ffmpeg: gli screenshot non bastano.
2. **Claude risponde prima con criticità e alternative** (regola fissa), poi procede.
3. **Prova** sul WordPress di prova (`tools/wp-prova.sh`, WordPress con SQLite in una sottocartella come su Aruba, con il tema ostile).
4. **Guarda il risultato** con Playwright, su computer e telefono, e confrontalo con lo screenshot di Danilo.
5. **Controlli automatici** (browser e PHP, come `tests/check.mjs` e `tests/plugin-check.php`): aggiungine uno per ogni bug corretto e per ogni funzione nuova.
6. **Nuova versione**: numero nel file principale del plugin e nel `readme.txt`, una voce di changelog in italiano, guida aggiornata.
7. **Zip** con `tools/build-zip.py`. La versione precedente va in `dist/archivio/`, così si può sempre tornare indietro.
8. **Commit e push** sul branch del progetto. Il link per scaricare lo zip resta sempre lo stesso.
9. **Risposta a Danilo**: cosa è cambiato e perché, cosa è stato verificato, e come aggiornare: scarica lo zip → Plugin → Aggiungi nuovo → Carica plugin → «Sostituisci la versione installata» → svuota la cache. Ricordagli che lo zip cambia solo il plugin: pagine, testi e impostazioni restano.
10. Danilo controlla sul suo sito e risponde. Si ripete.

**Prove prima del plugin.** Per un effetto nuovo o una scelta di gusto, prepara prima una **pagina di prova** da vedere subito su computer e telefono. Solo se gli piace entra nel plugin.

## 4. Quando il sito è quasi pronto

- **Farsi trovare su Google**:
  - Rank Math: titoli e SEO locale; se non c'è una sede aperta al pubblico, niente indirizzo né orari;
  - scheda Google Business Profile: verifica, categorie in italiano, servizi con descrizioni brevi, foto e soprattutto recensioni vere;
  - Google Analytics del cliente, dopo il consenso;
  - cookie e policy (iubenda o LegalBlink);
  - email del modulo con WP Mail SMTP.
- **Messa online**:
  - si pubblica appena c'è il **minimo**: testi corretti, foto principali, qualche lavoro vero, recensioni vere oppure la sezione Recensioni tolta per ora;
  - copia con Duplicator e database nuovo, senza toccare il sito precedente;
  - reindirizzamenti dagli indirizzi vecchi;
  - Search Console;
  - controlli su computer e telefono.

  Il modello è il PDF «Spostamento del sito» del progetto MoveOn.

## 5. Regole ferme

- **Mai recensioni, numeri o risultati inventati presentati come veri.** Per costruire le pagine si usano segnaposto chiaramente finti tra [quadre].
- Per mostrare i lavori di qualcuno serve il suo **permesso**. I progetti inventati si scrivono come «progetto personale» o «concept».
- **Password mai in chat**: Danilo le scrive lui nei pannelli. Niente email personali o dati privati scritti nel codice.
- Nessun riferimento all'azienda per cui Danilo lavora da dipendente.
- **Accessibilità**: controlla se il cliente è obbligato. Lo European Accessibility Act (D.Lgs. 82/2022, dal 28/06/2025) vale per chi vende online ai consumatori, con le microimprese esentate. Se è obbligato, contrasti, focus da tastiera e comando per fermare le animazioni vanno fatti da subito.

## 6. I PDF per Danilo

- **«Cose da fare»** (modello: `tools/cose-da-fare-pdf.cjs`): passi numerati con caselle, divisi in A «adesso, in ordine», B «il minimo per pubblicare», C «dopo, con calma», poi «Cosa faccio io dopo» e «Da ricordare». Aggiornalo a ogni serie di richieste e spunta i passi fatti.
- **«Spostamento del sito»** (`tools/spostamento-pdf.cjs`) e **«Colori»** (`tools/colori-pdf.cjs`).

## 7. Inciampi già visti

- Nel WordPress di prova non si scarica da wordpress.org (rete bloccata).
- Lancia gli script Playwright dalla cartella temporanea, mai da quella del plugin: uno screenshot era finito nello zip. Controlla `git status` prima del commit.
- Nei valori facoltativi PHP: prima `$v = $a['x'] ?? 'def'`, poi il controllo.
- WPBakery salva le virgolette come `` e le quadre come `{` `}`, e gli elenchi come JSON codificato (`rawurlencode`). Il cerca-e-sostituisci degli indirizzi di Duplicator non entra in quegli elenchi.
- Gli script Bash con heredoc che contengono `$$` possono essere bloccati: scrivi lo script in un file e poi eseguilo.
- `getComputedStyle` è «vivo»: leggi i valori prima di cambiare le classi.
- In 3D (`preserve-3d`) un contenitore trasparente può coprire i clic: `pointer-events:none` sul contenitore.
- iPhone: con la freccia indietro la pagina torna dalla memoria del browser (bfcache) con lo stato di prima, per esempio con il menu aperto. Chiudi menu e finestre su `pageshow`.
- Un elemento con `display:grid` o `flex` ignora l'attributo `hidden`: serve `[hidden]{display:none}`.
- La prima modifica di una pagina senza revisioni non si annulla, a meno di salvare prima una revisione.
- Con pochi elementi (2–3 progetti) un carosello 3D resta sbilanciato: prevedi una versione per pochi elementi.
- Danilo vede spesso il sito con il **tema scuro** del telefono: provalo anche così.
