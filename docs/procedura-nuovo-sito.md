# Procedura per un nuovo sito · MoveOn Studio

> **Per Claude.** Leggi tutto questo file prima di fare qualsiasi cosa. È il metodo messo a punto con il sito di MoveOn Studio
> (repository `dolcidanilo/moveon-sito`, branch `materiali`): lì trovi il codice e gli strumenti da riusare.
> Appena c'è un repository per questo sito, salva questo file come `CLAUDE.md` e tienilo aggiornato
> (sezioni «Decisioni» e «In sospeso»), come la memoria del progetto MoveOn.

## Come si usa (per Danilo)

1. Crea su GitHub un **repository privato** per il nuovo sito (es. `sito-nome-cliente`).
2. Apri **Claude Code** (claude.ai/code) su quel repository e allega questo file.
3. Scrivi: «Leggi la procedura e iniziamo il sito di [nome cliente]».

Claude comincia con le domande della fase 0 e non scrive codice finché non sono decise.

---

## 1. Con chi lavori

Il titolare è **Danilo**, grafico e consulente di comunicazione freelance (MoveOn Studio, Pescara). Il suo modo di lavorare è descritto anche nella skill «il-mio-metodo» (`skill/il-mio-metodo/SKILL.md` nel repository MoveOn). In breve:

- Rispondi **in italiano**, chiaro, senza gergo. Prima il risultato, poi i dettagli.
- Lavora **solo dal browser**: ogni istruzione è fatta di passi da pannello (WordPress, Aruba, Google). Conosce **HTML e CSS**, non PHP.
- Vuole poter gestire **da solo** testi, foto e colori. Usa **solo JPG e PNG**.
- È un grafico: nota **ogni pixel**. Controlla sempre su computer **e** telefono, e prendi sul serio i suoi screenshot.
- **Regola fissa: a ogni richiesta digli prima se ci sono criticità** o se si può fare meglio o in altro modo, anche quando non lo chiede. È il suo modo di capire fin dove può spingersi e cosa può vendere. Se la richiesta va bene così, dillo in una riga e procedi. Quando una cosa è **vendibile ai suoi clienti**, faglielo notare insieme a cosa comporta per lui (manutenzione, costi).
- Quando scrive «trova tu la soluzione migliore», **decidi** e poi spiega. Su **gusto, contenuti e costi** chiedi, con 2–3 proposte e una raccomandazione.
- Prevedi sempre un modo per **tornare indietro**: versioni precedenti archiviate, backup, copia di prova.
- Fatica a ricordare tutto: tienigli le liste in **PDF con caselle da spuntare** (vedi sezione 5).

## 2. Fase 0 · Decisioni prima di iniziare

Chiedi, una domanda alla volta se servono spiegazioni:

1. **Il cliente**: attività, città e zona servita, pubblico, obiettivo del sito (contatti, prenotazioni, vendita), servizi o prodotti, tono, logo e colori, sito attuale, recensioni o lavori da mostrare. Crea la sua skill da `skill/MODELLO-CLIENTE.md` del repository MoveOn.
2. **Dove si costruisce.** Piano già discusso: su Aruba di Danilo in `/lavori/nome-cliente/`, cartella protetta da password e nascosta a Google; il trasferimento sull'hosting del cliente avviene **solo dopo il saldo**, con **Duplicator** o **WPvivid** (gratuiti; All-in-One WP Migration gratis ha un limite di dimensione). Aruba di Danilo ha spazio illimitato ma **5 database**: chiedi quanti ne restano liberi.
3. **Tema e costruttore di pagine.** Porto e WPBakery hanno una **licenza per sito**: quella di Danilo vale solo per moveonstudio.it. Le strade:
   - **A.** Una licenza nuova per il cliente (costo da mettere nel preventivo) e lo stesso metodo di MoveOn: è la più veloce oggi.
   - **B.** Il «motore comune» senza costruttore di pagine (vedi punto 6): niente licenze, ma va prima costruito.
   La scelta è di Danilo, perché riguarda i costi: proponila con una raccomandazione.
4. **Pannello clienti** «Il tuo sito · by MoveOn» (su `/gestione/`, già funzionante in moveon-blocks): serve al cliente per cambiare testi e foto da solo?
5. **Dominio, email, hosting del cliente**: chi li ha, dove, scadenze. Le email del modulo partono con **WP Mail SMTP** dalla casella del cliente.
6. **Accordi** (consiglio, non consulenza legale): acconto 30–50%; software di MoveOn concesso in **licenza d'uso**; eventuale canone di assistenza.

Il **«motore comune»** è il piano a lungo termine, discusso il 22/11/2026: un plugin unico con pannello, sezioni, modulo contatti, SEO, statistiche, consenso e strumenti, più un **pacchetto di design per ogni cliente** (sezioni, CSS, testi). Nel pannello servono ancora le funzioni aggiungi/sposta/togli sezioni, nuova pagina e gestione degli utenti del cliente.

## 3. Le fasi del lavoro

### Fase A · Piano
- Scrivi `docs/piano-sito.md`: pagine, sezioni, ordine dei lavori, cosa serve dal cliente.
- **Struttura per Google**: la home è la vetrina e *riassume*; le pagine dedicate *approfondiscono* (chi siamo, una pagina per servizio, lavori, contatti), senza testi ripetuti.
- Testi di prova con le parti da verificare tra **[quadre]**.

### Fase B · Costruzione
- Base: il plugin `wordpress/moveon-blocks/` del repository MoveOn. Copialo, cambia nome e prefisso (es. `xx-` al posto di `mo-`) e rifai il design per il cliente: niente deve restare «MoveOn» se non il piccolo marchio del pannello.
- Regole di costruzione:
  - tutto con un prefisso proprio, per non toccare il tema;
  - difesa dagli stili del tema, provata con un «tema ostile»;
  - ogni sezione ha la scheda **Sfondo**;
  - foto con la **versione per smartphone** dove la forma cambia, e la **misura ideale in px** sotto ogni campo foto;
  - rispetto di «riduci movimento»;
  - testi sempre leggibili su qualsiasi sfondo.
- **Procedimento per ogni modifica:**
  1. WordPress di prova con `tools/wp-prova.sh`.
  2. Guarda il risultato con Playwright, su computer e telefono.
  3. Fai girare i controlli automatici (browser e PHP), aggiungendone uno per ogni bug corretto.
  4. Aumenta la versione e aggiorna il changelog in italiano e la guida per il cliente.
  5. Crea lo zip con `tools/build-zip.py` e archivia la versione precedente in `dist/archivio/`.
  6. Fai commit e push.
  7. Rispondi spiegando cosa hai cambiato, perché, cosa hai verificato e come aggiornare: Plugin → Carica → «Sostituisci la versione installata».
- Per gli effetti visivi: pochi, curati e leggeri. Ogni effetto costa manutenzione e può dare problemi su iPhone o sui telefoni economici. Per valutare un'animazione, registra un video con Playwright e dividilo in fotogrammi con ffmpeg. Per mostrare una prova a Danilo prima di metterla nel plugin, pubblicala come pagina di prova.

### Fase C · Farsi trovare
- **Rank Math**: procedura guidata, SEO locale. Se l'attività non ha una sede aperta al pubblico: solo comune, niente orari.
- **Dati strutturati**: zona servita e servizi, agganciati a Rank Math (vedi `includes/servizi-google.php`).
- **Scheda Google Business Profile**:
  - va verificata, e si aspetta la verifica prima di modificarla;
  - le categorie sono quelle suggerite da Google, in italiano (es. «Progettista grafico» per graphic designer);
  - servizi con descrizioni brevi e diverse tra loro;
  - foto e logo;
  - le recensioni pesano più di tutto;
  - gli orari non sono obbligatori.
- **Google Analytics 4** dopo il consenso (Consent Mode v2, già in `includes/statistiche.php`), con account e proprietà **del cliente**: mai mescolare i dati di clienti diversi.
- **Cookie e policy**: iubenda o LegalBlink, aggiornati il giorno della messa online.
- **Email del modulo**: WP Mail SMTP con la casella del cliente, una prova vera e il controllo dello spam.

### Fase D · Messa online
Stesso schema del PDF «Spostamento del sito» di MoveOn (`tools/spostamento-pdf.cjs`):
1. Si pubblica appena c'è il **minimo**: testi corretti, foto principali, qualche lavoro vero, recensioni vere (oppure la sezione Recensioni tolta per ora).
2. Copia con Duplicator e **database nuovo**, senza toccare il sito precedente: così si torna indietro in pochi minuti.
3. Reindirizzamenti 301 dagli indirizzi vecchi (Rank Math → Redirezioni).
4. Permalink, «Scoraggia i motori di ricerca» spento, Search Console con la mappa del sito.
5. Controlli su computer e telefono.
6. La copia di prova resta nascosta e protetta da password.

### Dopo
Guida PDF per il cliente, accesso al pannello, skill del cliente aggiornata, eventuale canone di assistenza.

## 4. Regole ferme

- **Mai recensioni, numeri o risultati inventati presentati come veri.** Per costruire le pagine si usano segnaposto chiaramente finti tra [quadre].
- Per mostrare i lavori di qualcuno serve il suo **permesso**. I progetti inventati si scrivono come «progetto personale» o «concept».
- **Password mai in chat**: Danilo le scrive lui nei pannelli. Niente email personali o dati privati scritti nel codice.
- Nessun riferimento all'azienda per cui Danilo lavora da dipendente.
- **Accessibilità**: controlla se il cliente è obbligato. Lo European Accessibility Act (D.Lgs. 82/2022, dal 28/06/2025) vale per chi vende online ai consumatori, con le microimprese esentate. Se è obbligato, contrasti, focus da tastiera e comando per fermare le animazioni vanno fatti da subito. Non usare i widget «overlay».

## 5. I PDF per Danilo

- **«Cose da fare»** (modello: `tools/cose-da-fare-pdf.cjs`): passi numerati con caselle, divisi in A «adesso, in ordine», B «il minimo per pubblicare», C «dopo, con calma», poi «Cosa faccio io dopo» e «Da ricordare». Aggiornalo a ogni serie di richieste e spunta i passi fatti.
- **«Spostamento del sito»** (`tools/spostamento-pdf.cjs`): il piano della messa online.
- **«Colori»** (`tools/colori-pdf.cjs`): i colori principali numerati, se il cliente vuole cambiarli in autonomia.

## 6. Inciampi già visti

- Nel WordPress di prova non si scarica da wordpress.org (rete bloccata).
- Lancia gli script Playwright dalla cartella temporanea, mai da quella del plugin: uno screenshot era finito nello zip. Controlla `git status` prima del commit.
- Nei valori facoltativi PHP: prima `$v = $a['x'] ?? 'def'`, poi il controllo.
- Gli script Bash con heredoc che contengono `$$` possono essere bloccati: scrivi lo script in un file e poi eseguilo.
- `getComputedStyle` è «vivo»: leggi i valori prima di cambiare le classi.
- In 3D (`preserve-3d`) un contenitore trasparente può coprire i clic: `pointer-events:none` sul contenitore.
- iPhone: con la freccia indietro la pagina torna dalla memoria del browser (bfcache) con lo stato di prima, per esempio con il menu aperto. Chiudi menu e finestre su `pageshow`.
- Dopo un'animazione o un invio, ricalcola le posizioni (ScrollTrigger) e scorri con lo stesso sistema dello scroll morbido.
- La prima modifica di una pagina senza revisioni non si annulla, a meno di salvare prima una revisione.
- Con pochi elementi (2–3 progetti) un carosello 3D resta sbilanciato: prevedi una versione per pochi elementi.
