/*
 * Crea il PDF «Spostamento del sito» (dist/spostamento-sito.pdf): il piano della W4, cioè come il sito nuovo
 * (oggi in /nuovo) prende il posto di quello attuale su www.moveonstudio.it. Passi numerati con caselle.
 * Uso: node tools/spostamento-pdf.cjs   (serve Playwright)
 */
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const versione = (/Version:\s+([\d.]+)/.exec(fs.readFileSync(path.join(ROOT, 'wordpress/moveon-blocks/moveon-blocks.php'), 'utf8')) || [])[1] || '';
const DATA = '16 dicembre 2026';
// Passi già fatti (casella spuntata)
const FATTI = 0;

// Ogni parte: [titolo, sottotitolo, passi]; ogni passo: [titolo, dettagli (HTML)]
const parti = [
  ['Prima, nei giorni precedenti', 'Si preparano le cose che servono il giorno dello spostamento.', [
    ['Parte B del PDF «Cose da fare» completata', 'Testi tra [quadre] corretti, foto della hero e delle sezioni principali, 2–3 lavori veri, recensioni solo vere (oppure sezione Recensioni tolta per ora).'],
    ['Mandami l’elenco delle pagine del sito attuale', 'Dal pannello WordPress del sito attuale: <b>Pagine</b> (e <b>Articoli</b>, se ne hai) → uno screenshot dell’elenco. Così preparo i <b>reindirizzamenti</b>: chi arriva da Google su un indirizzo vecchio finisce sulla pagina nuova giusta, invece che su una pagina «non trovata».'],
    ['Mandami uno screenshot della cartella principale del tuo spazio Aruba', 'Pannello Aruba → <b>File Manager</b> → la prima cartella del sito (quella che contiene la cartella <b>nuovo</b>). Ti dico io esattamente quali file spostare: lì possono esserci anche file che non vanno toccati.'],
    ['Crea un database nuovo', 'Pannello Aruba → <b>Database MySQL</b> → crea un database nuovo (sarà il terzo dei 5 compresi). Annota nome del database, utente, password e server: li scrivi <b>tu</b> durante l’installazione, <b>mai in chat</b>. Il database del sito attuale non lo tocchiamo: è la nostra rete di sicurezza.'],
    ['Controlla il backup di Aruba', 'Pannello Aruba → <b>Backup</b>: verifica che ci sia quello di ieri. Non serve scaricarlo, basta sapere che c’è.'],
    ['Io sistemo il plugin', 'Adatto il Portfolio della home ai lavori che avrai scelto e preparo il controllo finale. Ti mando lo zip da caricare su /nuovo <b>prima</b> dello spostamento.'],
  ]],
  ['Il giorno dello spostamento', 'Circa 1–2 ore. Il sito resta offline solo per pochi minuti. Lo facciamo insieme in chat: a ogni passo mi mandi uno screenshot e ti dico il successivo. Meglio la sera o nel fine settimana.', [
    ['Crea la copia del sito nuovo con Duplicator', 'Su <b>/nuovo</b>: Plugin → Aggiungi nuovo → <b>«Duplicator»</b> (gratuito) → Installa → Attiva. Poi <b>Duplicator → Backups</b> (in alcune versioni «Packages») → crea un nuovo backup e scarica sul computer i <b>due file</b>: l’archivio (.zip) e <b>installer.php</b>.'],
    ['Metti da parte il sito attuale', 'File Manager di Aruba: crea la cartella <b>vecchio-sito</b> e spostaci dentro i file del sito attuale che ti indico io. <b>Mai</b> la cartella <b>nuovo</b> (dentro ci sono anche le demo dei gestionali, che viaggiano con il sito). Da qui in poi il sito è offline.'],
    ['Carica i due file', 'Nella cartella principale (dove prima c’era il sito attuale) carica l’archivio e <b>installer.php</b>.'],
    ['Avvia l’installazione', 'Apri <b>https://www.moveonstudio.it/installer.php</b> e inserisci i dati del <b>database nuovo</b>. Come indirizzo del sito: <b>https://www.moveonstudio.it</b>. Duplicator copia tutto e corregge da solo gli indirizzi da /nuovo alla radice.'],
    ['Entra e fai pulizia', 'Accedi a WordPress (stesso utente e password di /nuovo). Duplicator propone di <b>rimuovere i file di installazione</b>: confermalo, è importante per la sicurezza.'],
    ['Tre impostazioni di WordPress', '<b>Impostazioni → Permalink → Salva</b> (senza cambiare niente). <b>Impostazioni → Lettura</b>: togli la spunta da <b>«Scoraggia i motori di ricerca»</b>. <b>Impostazioni → Generali</b>: i due indirizzi devono essere <b>https://www.moveonstudio.it</b>.'],
    ['Reindirizzamenti', '<b>Rank Math → Redirezioni</b>: inserisci i reindirizzamenti dagli indirizzi vecchi alle pagine nuove (te li preparo io, già pronti da copiare).'],
    ['Svuota la cache', 'Del browser e, se c’è, del plugin di cache.'],
  ]],
  ['Subito dopo: i controlli', 'Li facciamo insieme prima di dire «fatto».', [
    ['Tutte le pagine, su computer e telefono', 'Home, Chi sono, Servizi e le 5 pagine dei servizi, Progetti, Contatti. Le foto si vedono, i link portano alle pagine giuste.'],
    ['Modulo contatti', 'Una prova dal sito in una finestra in incognito: la richiesta arriva su info@moveonstudio.it (e sul tuo Gmail) e compare in <b>Richieste dal sito</b>.'],
    ['Pannello clienti e demo', 'Il pannello del dentista ora è su <b>www.moveonstudio.it/gestione/?per=dentista-demo</b>; le demo dei gestionali su <b>/demo/ristorante/</b> e <b>/demo/dentista/</b>.'],
    ['Statistiche e indirizzi vecchi', 'Google Analytics → <b>Tempo reale</b>: dopo aver accettato i cookie ti vedi. Un indirizzo del sito vecchio porta alla pagina nuova.'],
    ['iubenda', 'Aggiorna la policy: aggiungi <b>Google Analytics</b> e il <b>modulo contatti</b>. Controlla che il banner dei cookie compaia.'],
  ]],
  ['Nei giorni dopo', '', [
    ['Search Console di Google', 'Aggiungi il sito, verificalo e invia la mappa del sito: <b>https://www.moveonstudio.it/sitemap_index.xml</b>. Ti guido io passo passo. Così Google trova subito le pagine nuove.'],
    ['/nuovo diventa la copia di prova', 'Su /nuovo: <b>Impostazioni → Lettura → «Scoraggia i motori di ricerca»</b> acceso, <b>MoveOn → Impostazioni</b>: codice di Google Analytics vuoto, e cartella protetta con password dal pannello Aruba. Ci provi le modifiche grosse prima di farle sul sito vero.'],
    ['Rank Math e scheda Google', 'Controlliamo che i dati della SEO locale siano giusti e che la scheda Google porti al sito nuovo.'],
    ['Dopo un mese senza problemi', 'Scarica sul computer la cartella <b>vecchio-sito</b> e l’esportazione del suo database (te lo spiego io), poi cancellali da Aruba. Così liberi un database per i siti dei tuoi clienti.'],
  ]],
];

let n = 0;
const passi = (lista) => lista.map(([t, d]) => { n += 1; const ok = n <= FATTI; return `
  <div class="passo${ok ? ' fatto' : ''}"><div class="box">${ok ? '✓' : ''}</div><div class="num">${n}</div>
    <div class="corpo"><div class="titolo">${t}</div><div class="dett">${d}</div></div></div>`; }).join('');

const html = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Spostamento del sito · MoveOn</title>
<link rel="stylesheet" href="${'file://' + path.join(ROOT, 'wordpress/moveon-blocks/assets/css/fonts.css')}">
<style>
  @page { size: A4; margin: 13mm 15mm 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 400 9.6pt/1.45 Montserrat, Arial, sans-serif; color: #182343; }
  h1 { margin: 0 0 1.5mm; font: 800 22pt/1.1 Montserrat, Arial, sans-serif; letter-spacing: -.02em; color: #223ab8; }
  .intro { margin: 0 0 3mm; color: #334155; max-width: 170mm; }
  .sicuro { margin: 0 0 4mm; padding: 2.6mm 3.4mm; background: #f4f5f7; border-left: .8mm solid #16a34a; border-radius: 0 1.5mm 1.5mm 0; color: #334155; }
  .sicuro b { color: #182343; }
  h2 { margin: 6mm 0 1mm; font: 800 13pt/1.2 Montserrat, Arial, sans-serif; color: #182343; break-after: avoid; }
  h2 span { display: inline-block; margin-right: 2mm; padding: .6mm 2.4mm; border-radius: 2mm; background: #f59e0b; color: #182343; font-size: 9pt; vertical-align: 1.2pt; }
  .sotto { margin: 0 0 2mm; color: #334155; }
  .passo { display: flex; gap: 3mm; padding: 2.6mm 0; border-top: .3mm solid #e2e8f0; break-inside: avoid; }
  .box { flex: none; width: 5mm; height: 5mm; margin-top: .4mm; border: .45mm solid #223ab8; border-radius: 1mm; }
  .fatto .box { background: #223ab8; color: #f4f5f7; font: 800 9pt/5mm Montserrat, Arial, sans-serif; text-align: center; }
  .fatto .titolo::after { content: '  · fatto'; color: #16a34a; font-weight: 700; }
  .fatto .dett { opacity: .55; }
  .num { flex: none; width: 6mm; font: 800 11pt/1.2 Montserrat, Arial, sans-serif; color: #223ab8; }
  .corpo { flex: 1; }
  .titolo { font: 700 10.5pt/1.3 Montserrat, Arial, sans-serif; color: #182343; margin-bottom: .6mm; }
  .dett { color: #334155; }
  .dett b { color: #182343; }
  .piede { margin-top: 6mm; padding-top: 3mm; border-top: .3mm solid #e2e8f0; font-size: 8pt; color: #64748b; }
</style></head><body>
  <h1>Spostamento del sito</h1>
  <p class="intro">Il sito nuovo, oggi in <b>moveonstudio.it/nuovo</b>, prende il posto di quello attuale su <b>www.moveonstudio.it</b>. Si fa appena è completata la <b>parte B</b> del PDF «Cose da fare». Le email (info@moveonstudio.it) non cambiano e non si fermano.</p>
  <p class="sicuro"><b>Se qualcosa va storto si torna indietro in pochi minuti</b>: si tolgono i file nuovi dalla cartella principale e si riportano al loro posto quelli di <b>vecchio-sito</b>. Il database del sito attuale non viene mai toccato, e c’è comunque il backup di Aruba.</p>
  ${parti.map(([t, s, l], i) => `<h2><span>${i + 1}</span>${t}</h2>${s ? `<p class="sotto">${s}</p>` : ''}${passi(l)}`).join('')}
  <p class="piede">MoveOn Studio · spostamento del sito (fase W4) · aggiornato al ${DATA} · plugin MoveOn Blocks ${versione}</p>
</body></html>`;

(async () => {
  const tmp = path.join(require('node:os').tmpdir(), 'spostamento-sito.html');
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + tmp, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(ROOT, 'dist/spostamento-sito.pdf');
  await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
  await browser.close();
  console.log('Creato ' + out);
})();
