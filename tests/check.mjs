/*
 * Controlli automatici sui comportamenti del documento di consegna e sui bug già risolti.
 * Uso: node tests/check.mjs <indirizzo della pagina con gli 8 elementi MoveOn> (di serie il WordPress di prova in /nuovo).
 * Richiede Playwright con Chromium.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const URL = process.env.SITE_URL || process.argv[2] || 'http://127.0.0.1:8080/nuovo/';

const results = [];
const check = (name, ok, info = '') => {
  results.push({ name, ok, info });
  console.log(`${ok ? '✔' : '✘'} ${name}${info ? ` — ${info}` : ''}`);
};

async function smoothScroll(page, y) {
  await page.evaluate(async (y) => {
    const start = window.scrollY, steps = 14;
    for (let i = 1; i <= steps; i++) {
      window.scrollTo(0, start + ((y - start) * i) / steps);
      await new Promise((r) => setTimeout(r, 35));
    }
  }, y);
  await page.waitForTimeout(900);
}
const topOf = (page, sel) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const host = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
    return host.getBoundingClientRect().top + window.scrollY;
  }, sel);

const browser = await chromium.launch();

/* ---------------- Desktop ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const t0 = Date.now();
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => !document.documentElement.classList.contains('mo-is-loading'), null, { timeout: 5000 });
  const loaderMs = Date.now() - t0;
  check('Caricamento iniziale chiuso entro 2,5 s', loaderMs < 2500, `${loaderMs} ms`);
  await page.waitForTimeout(2200);

  check('Scorrimento orizzontale dei Servizi attivo su desktop', await page.evaluate(() => document.documentElement.classList.contains('mo-h-scroll')));
  check('Cursore personalizzato attivo con il mouse', await page.evaluate(() => document.documentElement.classList.contains('mo-has-cursor')));

  // Hero a immagini: la prima foto composta, nessuna tessera rimasta, settori e pausa presenti
  const h0 = await page.evaluate(() => ({
    on: [...document.querySelectorAll('.mo-hs-slide')].findIndex((x) => x.classList.contains('mo-is-on')),
    tessere: document.querySelectorAll('.mo-hs-tile').length,
    settori: document.querySelectorAll('.mo-hs-dot').length,
    pausa: !!document.querySelector('.mo-hs-pausa'),
    titolo: getComputedStyle(document.querySelector('.mo-hw-in')).transform,
  }));
  check('Hero: prima immagine composta, titolo visibile, settori e pausa', h0.on === 0 && h0.tessere === 0 && h0.settori >= 2 && h0.pausa && /none|matrix\(1, 0, 0, 1, 0, 0\)/.test(h0.titolo), JSON.stringify(h0));
  // Clic su un settore: la foto nuova arriva con i cubi 3D (colonne che ruotano), poi resta solo lei
  await page.click('.mo-hs-dot[data-i="1"]');
  await page.waitForTimeout(500);
  const h1 = await page.evaluate(() => { const c = [...document.querySelectorAll('.mo-hs-cubo')]; return c.length && c.some((x) => /matrix3d/.test(getComputedStyle(x).transform)) ? c.length : 0; });
  // A metà passaggio nessuna colonna deve restare ferma (bug 1.7.0: le ultime partivano tardi e sembravano bloccate)
  await page.waitForTimeout(200);
  const onda = await page.evaluate(() => {
    const c = [...document.querySelectorAll('.mo-hs-cubo')];
    const gradi = c.map((x) => { const m = new DOMMatrix(getComputedStyle(x).transform); return Math.round(Math.atan2(-m.m13, m.m11) * 180 / Math.PI); });
    return { gradi, livelli: c.length && getComputedStyle(c[0].querySelector('.mo-hs-faccia')).willChange, sotto: [...document.querySelectorAll('.mo-hs-slide')].findIndex((x) => x.classList.contains('mo-is-on')) };
  });
  await page.waitForTimeout(1800);
  const h2 = await page.evaluate(() => ({ on: [...document.querySelectorAll('.mo-hs-slide')].findIndex((x) => x.classList.contains('mo-is-on')), tessere: document.querySelectorAll('.mo-hs-tile').length, dot: [...document.querySelectorAll('.mo-hs-dot')].findIndex((d) => d.classList.contains('mo-is-on')) }));
  check('Hero: clic su un settore → la foto nuova arriva con i cubi 3D', h1 >= 5 && h2.on === 1 && h2.dot === 1 && h2.tessere === 0, `${h1} colonne · ${JSON.stringify(h2)}`);
  check('Hero «Cubi 3D»: a metà passaggio tutte le colonne stanno girando (nessuna ferma), facce pronte sulla scheda grafica', onda.gradi.length >= 5 && onda.gradi.filter((g) => g < -1 && g > -89).length >= onda.gradi.length - 1 && onda.livelli === 'transform', JSON.stringify(onda));
  check('Hero «Cubi 3D»: sotto le colonne c’è già la foto nuova (negli spiragli niente foto vecchia, nessuno scatto alla fine)', onda.sotto === 1, JSON.stringify(onda.sotto));
  // Le tessere ricompongono la foto esattamente come la foto ferma (nessuno scatto alla fine)
  const alli = await page.evaluate(async () => {
    const sec = document.querySelector('.mo-hero');
    document.querySelector('.mo-hs-dot[data-i="0"]').click();
    await new Promise((r) => setTimeout(r, 2200));
    const img = document.querySelector('.mo-hs-slide.mo-is-on img');
    return { w: Math.round(img.getBoundingClientRect().width), sec: sec.clientWidth };
  });
  check('Hero: la foto copre tutta la larghezza', alli.w >= alli.sec, JSON.stringify(alli));
  // Pausa: la barra si ferma
  await page.click('.mo-hs-pausa');
  const b1 = await page.evaluate(() => getComputedStyle(document.querySelector('.mo-hs-dot.mo-is-on .mo-hs-bar b')).transform);
  await page.waitForTimeout(1200);
  const b2 = await page.evaluate(() => getComputedStyle(document.querySelector('.mo-hs-dot.mo-is-on .mo-hs-bar b')).transform);
  const premuto = await page.evaluate(() => document.querySelector('.mo-hs-pausa').getAttribute('aria-pressed'));
  check('Hero: il pulsante pausa ferma lo scorrimento', b1 === b2 && premuto === 'true', `${b1} → ${b2}`);
  await page.click('.mo-hs-pausa');

  // Chi sono: la foto (ex Pausa emozionale) si apre come un sipario, dal centro verso i lati, scorrendo, senza bloccare la pagina
  const emo = await page.evaluate(() => {
    const s = document.querySelector('.mo-cb-apertura');
    return { bloccata: s.parentElement.classList.contains('pin-spacer'), top: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight, pausa: !!document.querySelector('.mo-emo'), canvas: !!document.querySelector('.mo-cb > .mo-cb-canvas') };
  });
  await smoothScroll(page, emo.top - 900 + 60);
  await page.waitForTimeout(900);
  const aperturaInizio = await page.evaluate(() => document.querySelector('.mo-cb-sipario').style.clipPath);
  await smoothScroll(page, emo.top + emo.h / 2 - 450);
  await page.waitForTimeout(1200);
  const aperturaCentro = await page.evaluate(() => document.querySelector('.mo-cb-sipario').style.clipPath);
  // inset(0% X%): X = quanto è ancora chiuso ciascun lato
  // «inset(0px calc(X% - …px))»: X = quanto è ancora chiuso ciascun lato (fessura di 1 px al centro che si allarga); «none» = tutta aperta
  const chiuso = (c) => { const m = /calc\(([\d.]+)%/.exec(c || ''); return m ? parseFloat(m[1]) : (c === 'none' ? 0 : NaN); };
  check('Chi sono: la foto si apre come un sipario (dal centro verso i lati), finisce al centro dello schermo, senza blocco', !emo.bloccata && chiuso(aperturaInizio) > 35 && chiuso(aperturaCentro) < 1, `${aperturaInizio} → ${aperturaCentro}`);
  check('Chi sono: sfondo animato in tutta la sezione e niente Pausa separata', emo.canvas && !emo.pausa, JSON.stringify(emo));

  // Bug: animazioni delle Garanzie già concluse su desktop
  const garTop = await topOf(page, '.mo-gar');
  await smoothScroll(page, garTop - 900 + 40);
  const early = await page.evaluate(() => document.querySelector('.mo-gar-art').classList.contains('mo-is-done'));
  check('Scudo non ancora completo quando le Garanzie entrano nello schermo', !early);
  await smoothScroll(page, garTop + 200);
  const done = await page.evaluate(() => document.querySelector('.mo-gar-art').classList.contains('mo-is-done'));
  check('Scudo completo quando è al centro dello schermo', done);

  // Le card 3D del carosello passano sotto l'header, mai sopra
  const carTop = await topOf(page, '.mo-car-stage');
  await smoothScroll(page, carTop + 80);
  await page.waitForTimeout(1500);
  const sotto = await page.evaluate(() => {
    const hdr = document.querySelector('.mo-site-header').getBoundingClientRect();
    const att = document.querySelector('.mo-car-card.mo-is-active').getBoundingClientRect();
    const x = att.left + att.width / 2, y = hdr.bottom - 10;
    return { copre: att.top < y, header: !!document.elementFromPoint(x, y)?.closest('.mo-site-header') };
  });
  check('Carosello: le card passano sotto l’header', sotto.copre && sotto.header, JSON.stringify(sotto));

  // Bug: header senza sfondo in fondo alla pagina
  await smoothScroll(page, await page.evaluate(() => document.documentElement.scrollHeight));
  const hdr = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.mo-site-header')); return { scrolled: document.documentElement.classList.contains('mo-scrolled'), bg: cs.backgroundColor, blur: cs.backdropFilter }; });
  check('Header con sfondo anche in fondo alla pagina', hdr.scrolled && hdr.bg !== 'rgba(0, 0, 0, 0)', JSON.stringify(hdr));
  check('Header quando scorri: sfondo un po’ trasparente e sfocatura 6.5px', hdr.blur === 'blur(6.5px)' && /(rgba|color)\(.*0\.8\d?\)|\/ 0\.8/.test(hdr.bg), `${hdr.bg} · ${hdr.blur}`);
  // Ancore nella pagina (pulsanti «#sezione»): la sezione si ferma subito sotto l'header (quelle bloccate a filo dello schermo)
  const arrivi = {};
  for (const [sel, id] of [['.mo-header-cta', 'contatti'], ['.mo-hero-actions a', 'servizi']]) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(600);
    await page.click(sel);
    await page.waitForTimeout(2600);
    arrivi[id] = await page.evaluate((id) => Math.round(document.getElementById(id).getBoundingClientRect().top - (document.getElementById(id).hasAttribute('data-mo-pin') ? 0 : document.querySelector('.mo-site-header').offsetHeight)), id);
  }
  check('Ancore: ogni sezione si ferma subito sotto l’header', Object.values(arrivi).every((v) => Math.abs(v) <= 2), JSON.stringify(arrivi));

  // Bug: testo a solo contorno non usato
  const stroke = await page.evaluate(() => [...document.querySelectorAll('.mo-mq-item')].some((el) => parseFloat(getComputedStyle(el).webkitTextStrokeWidth) > 0));
  check('Nessuna parola a solo contorno', !stroke);

  const alts = await page.evaluate(() => [...document.querySelectorAll('main img')].filter((i) => i.getAttribute('alt') === null).length);
  check('Ogni immagine ha il testo alternativo', alts === 0, `${alts} senza alt`);
  // Modulo contatti: errori e conferma
  await smoothScroll(page, (await topOf(page, '.mo-ct-form')) - 200);
  await page.click('.mo-ct-form button[type="submit"]');
  const msg = await page.textContent('.mo-form-msg');
  check('Modulo vuoto: messaggio di errore', /Controlla i campi/.test(msg || ''));
  await page.fill('#mo-f-nome', 'Mario Rossi');
  await page.fill('#mo-f-email', 'mario@example.com');
  await page.fill('#mo-f-msg', 'Vorrei un nuovo logo.');
  await page.check('.mo-chk input');
  await page.click('.mo-ct-form button[type="submit"]');
  await page.waitForTimeout(1500);
  const thanks = await page.evaluate(() => ({ visible: !document.querySelector('.mo-form-done').hidden, title: document.querySelector('.mo-form-done-title').textContent }));
  check('Modulo compilato: conferma “Grazie, Mario!”', thanks.visible && thanks.title === 'Grazie, Mario!', thanks.title);
  const ok = await page.evaluate(() => {
    const b = document.querySelector('.mo-form-done').getBoundingClientRect(), t = document.querySelector('.mo-ct-side-title').getBoundingClientRect();
    const badge = document.querySelector('.mo-ok-badge').getBoundingClientRect(), h3 = document.querySelector('.mo-form-done-title').getBoundingClientRect();
    const sopra = badge.top - b.top, sotto = b.bottom - document.querySelector('.mo-form-done p').getBoundingClientRect().bottom;
    return { dTop: Math.round(b.top - t.top), alto: Math.round(b.height), sinistra: Math.round(h3.left - b.left), centro: Math.round(Math.abs(sopra - sotto)), visibile: b.top >= 0 && b.bottom <= innerHeight };
  });
  check('Conferma del modulo: in linea con «Preferisci parlarmi subito?», alta il doppio, testi a sinistra e centrati in verticale, visibile', Math.abs(ok.dTop) <= 12 && ok.alto >= 340 && ok.sinistra <= 48 && ok.centro <= 4 && ok.visibile, JSON.stringify(ok));

  { const veri = errors.filter((m) => !/Transition was aborted because of invalid state/.test(m)); check('Nessun errore nella console (desktop)', veri.length === 0, veri.join(' | ')); }
  await page.close();
}

/* ---------------- Mobile ---------------- */
{
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(2500);

  // Bug: pagina più larga dello schermo su mobile (controllata lungo tutta la pagina)
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  let worst = 0;
  for (let y = 0; y < H; y += 700) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(120);
    worst = Math.max(worst, await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
  }
  check('Pagina mai più larga dello schermo su mobile', worst <= 0, `eccedenza massima ${worst}px`);

  // Bug: schede dei Servizi tagliate su mobile
  const fit = await page.evaluate(() => {
    const avail = window.innerHeight - document.querySelector('.mo-site-header').offsetHeight - document.querySelector('.mo-mbar').offsetHeight;
    const tallest = Math.max(...[...document.querySelectorAll('.mo-svc-panel')].map((p) => p.offsetHeight));
    return { avail, tallest };
  });
  check('Schede dei Servizi entrano tra header e barra in basso', fit.tallest <= fit.avail, JSON.stringify(fit));

  // Filtri del portfolio su una riga (scorrono di lato) su mobile
  const filt = await page.evaluate(() => {
    const bs = [...document.querySelectorAll('.mo-car-filter button')];
    return new Set(bs.map((b) => b.offsetTop)).size;
  });
  check('Filtri del portfolio su una riga', filt === 1, `${filt} righe`);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.tap('.mo-menu-btn');
  await page.waitForTimeout(900);
  const mm = await page.evaluate(() => ({ open: !document.getElementById('mo-mobile-menu').hidden, links: document.querySelectorAll('#mo-mobile-menu .mo-mm-link').length }));
  check('Menu mobile si apre con le voci', mm.open && mm.links > 0, JSON.stringify(mm));
  const sotto = await page.evaluate(() => document.querySelectorAll('#mo-mobile-menu .mo-mm-sub').length);
  check('Menu mobile: i servizi sotto la voce Servizi', sotto >= 5, `${sotto} servizi`);
  await page.tap('#mo-mobile-menu .mo-mm-sub >> nth=0');
  await page.waitForURL(/\/servizi\/[^/]+\/$/, { timeout: 8000 }).catch(() => {});
  check('Toccando un servizio si apre la sua pagina', /\/servizi\/[^/]+\/$/.test(new globalThis.URL(page.url()).pathname), page.url());
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(2500);

  const sopra = await page.evaluate(() => {
    const bar = document.querySelector('.mo-mbar').getBoundingClientRect().height;
    const emo = document.querySelector('.mo-cb-apertura'), testo = emo.querySelector('.mo-emo-text');
    const nav = document.querySelector('.mo-hs-nav'), hero = document.querySelector('.mo-hero');
    return {
      pausa: Math.round(emo.getBoundingClientRect().bottom - testo.getBoundingClientRect().bottom - bar),
      hero: nav ? Math.round(hero.getBoundingClientRect().bottom - nav.getBoundingClientRect().bottom - bar) : 0,
    };
  });
  check('Telefono: frase sulla foto del Chi sono e settori della hero sopra la barra dei contatti', sopra.pausa > 0 && sopra.hero > 0, JSON.stringify(sopra));
  check('Barra contatti in basso visibile su mobile', await page.evaluate(() => getComputedStyle(document.querySelector('.mo-mbar')).display === 'flex'));
  check('Nessun cursore personalizzato al tocco', !(await page.evaluate(() => document.documentElement.classList.contains('mo-has-cursor'))));
  { const veri = errors.filter((m) => !/Transition was aborted because of invalid state/.test(m)); check('Nessun errore nella console (mobile)', veri.length === 0, veri.join(' | ')); }
  await ctx.close();
}

/* ---------------- Telefoni con schermo a 60 e 120 Hz ---------------- */
// Simula la frequenza dello schermo sostituendo requestAnimationFrame.
const hzShim = (hz) => `(() => { let q = []; setInterval(() => { const t = performance.now(); const c = q; q = []; c.forEach((f) => f(t)); }, ${1000 / hz}); window.requestAnimationFrame = (f) => { q.push(f); return q.length; }; window.cancelAnimationFrame = () => {}; })();`;
{
  const speed = {};
  const pxSpeed = {};
  for (const hz of [60, 120]) {
    const ctx = await browser.newContext({ ...devices['Pixel 7'] });
    const page = await ctx.newPage();
    await page.addInitScript(hzShim(hz));
    // Registra la posizione verticale di ogni pixel disegnato nella Pausa emozionale, fotogramma per fotogramma
    await page.addInitScript(`(() => { const P = CanvasRenderingContext2D.prototype, tr = P.translate, cr = P.clearRect; window.__f = []; P.clearRect = function (...a) { if (this.canvas.classList.contains('mo-emo-canvas')) window.__f.push([]); return cr.apply(this, a); }; P.translate = function (x, y) { if (this.canvas.classList.contains('mo-emo-canvas') && window.__f.length) window.__f[window.__f.length - 1].push(y); return tr.call(this, x, y); }; })();`);
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    await page.evaluate(() => window.scrollTo(0, document.querySelector('.mo-marquee').offsetTop - 200));
    await page.waitForTimeout(1200);
    const X = () => page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.mo-mq-track')).transform).m41);
    const a = await X();
    await page.waitForTimeout(1000);
    speed[hz] = Math.abs((await X()) - a);
    // Velocità media di salita dei pixel (px al secondo), confrontando il primo e l'ultimo fotogramma
    await page.evaluate(() => window.scrollTo(0, document.querySelector('.mo-cb').getBoundingClientRect().top + window.scrollY));
    await page.waitForTimeout(800);
    await page.evaluate(() => { window.__f = []; });
    await page.waitForTimeout(1000);
    pxSpeed[hz] = await page.evaluate(() => {
      const f = window.__f.filter((x) => x.length);
      const a = f[0], z = f[f.length - 1];
      let tot = 0, n = 0;
      a.forEach((y, i) => { const dy = y - z[i]; if (dy > 0 && dy < 200) { tot += dy; n++; } });
      return n ? tot / n : 0;
    });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    if (hz === 60) {
      // Bug: il nastro ripartiva da capo quando la barra dell'indirizzo cambiava l'altezza della finestra
      // (si misura con il nastro in vista: fuori dallo schermo non viene ridisegnato)
      await page.evaluate(() => window.scrollTo(0, document.querySelector('.mo-marquee').offsetTop - 200));
      await page.waitForTimeout(400);
      const before = await X();
      await page.setViewportSize({ width: 412, height: 700 });
      await page.waitForTimeout(150);
      const jump = Math.abs((await X()) - before);
      check('Nastro: nessun salto quando compare o sparisce la barra del browser', jump < 40, `${jump.toFixed(0)} px`);
      // Pixel della Pausa emozionale: si muovono ancora (canvas che cambia nel tempo)
      await page.evaluate(() => window.scrollTo(0, document.querySelector('.mo-cb').getBoundingClientRect().top + window.scrollY));
      await page.waitForTimeout(800);
      const snap = () => page.evaluate(() => document.querySelector('.mo-emo-canvas').toDataURL());
      const s1 = await snap();
      await page.waitForTimeout(400);
      check('Sfondo animato del Chi sono: pixel in movimento', s1 !== (await snap()));
    }
    await ctx.close();
  }
  const pr = pxSpeed[120] / pxSpeed[60];
  check('Sfondo animato del Chi sono: pixel autonomi, stessa velocità a 60 e a 120 Hz', pr > 0.85 && pr < 1.15 && pxSpeed[60] > 8 && pxSpeed[60] < 40, `${pxSpeed[60].toFixed(1)} vs ${pxSpeed[120].toFixed(1)} px/s`);
  const ratio = speed[120] / speed[60];
  check('Nastro: stessa velocità a 60 e a 120 Hz', ratio > 0.85 && ratio < 1.15, `${speed[60].toFixed(0)} vs ${speed[120].toFixed(0)} px/s`);
}

/* ---------------- Resistenza agli stili del tema (Porto, WPBakery): problemi segnalati sul sito vero ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(2600);
  const rgb = (s) => s.replace(/\s/g, '');
  const r = await page.evaluate(() => {
    const css = (sel, prop) => { const el = document.querySelector(sel); return el ? getComputedStyle(el)[prop] : null; };
    // Righe di WPBakery che contengono un blocco MoveOn, una dopo l'altra (comprese quelle con le sezioni bloccate)
    const blocks = [...document.querySelectorAll('.mo-content .vc_row')].filter((r) => r.querySelector('.mo-block') && !r.parentElement.closest('.vc_row')).map((b) => b.getBoundingClientRect());
    return {
      portoFile: !!document.querySelector('link[id^="porto"]'),
      colori: {
        garSub: css('.mo-gar-sub', 'color'),
        heroSub: css('.mo-hero-sub', 'color'),
        statement: css('.mo-gar .mo-statement', 'color'),
        ctText: css('.mo-ct-text', 'color'),
        secTitle: css('.mo-cb .mo-sec-title', 'color'),
        siQ: css('.mo-si-q', 'color'),
      },
      campi: [...document.querySelectorAll('.mo-ct-form .mo-fld :is(input,select,textarea)')].map((e) => getComputedStyle(e).backgroundColor),
      spazi: blocks.slice(1).map((b, i) => Math.round(b.top - blocks[i].bottom)),
      sfondoBody: getComputedStyle(document.body).backgroundColor,
      lineaNastro: getComputedStyle(document.querySelector('.mo-marquee')).borderBottomWidth,
    };
  });
  check('Stili di Porto caricati come file: esclusi', !r.portoFile);
  const atteso = { garSub: 'rgb(51,65,85)', heroSub: 'rgb(226,232,240)', statement: 'rgb(34,58,184)', ctText: 'rgb(203,213,225)', secTitle: 'rgb(34,58,184)', siQ: 'rgb(24,35,67)' };
  const sbagliati = Object.entries(atteso).filter(([k, v]) => rgb(r.colori[k] || '') !== v).map(([k]) => `${k}=${r.colori[k]}`);
  check('Colori dei testi del prototipo, non quelli del tema', !sbagliati.length, sbagliati.join(' '));
  check('Campi del modulo tutti con sfondo scuro', r.campi.length >= 4 && r.campi.every((c) => rgb(c) === 'rgb(24,35,67)'), [...new Set(r.campi)].join(' | '));
  check('Nessuno spazio tra una sezione e l’altra', r.spazi.every((g) => g === 0), r.spazi.join(','));
  const pin = await page.evaluate(() => { const sp = document.querySelector('.mo-svc')?.parentElement; return sp && sp.classList.contains('pin-spacer') ? parseFloat(getComputedStyle(sp).paddingBottom) : -1; });
  check('Servizi: lo spazio per lo scorrimento bloccato resta', pin > 500, `${pin}px`);
  check('Nessuna linea sotto il nastro', r.lineaNastro === '0px', r.lineaNastro);
  check('Sfondo della pagina del sito, non del tema', rgb(r.sfondoBody) === 'rgb(244,245,247)', r.sfondoBody);
  // Pulsante al passaggio del mouse: testo blu sul giallo e niente sottolineatura
  await page.hover('.mo-header-cta');
  await page.waitForTimeout(400);
  const hov = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.mo-header-cta')); return { c: s.color, d: s.textDecorationLine }; });
  check('Pulsante leggibile al passaggio del mouse (giallo con testo blu, come «Invia Richiesta»)', rgb(hov.c) === 'rgb(34,58,184)' && hov.d === 'none', JSON.stringify(hov));
  // «Chi siamo» lungo (elemento ancora disponibile, provato nella sua pagina di prova)
  await page.goto(URL + 'prova-chi-siamo/', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const cs = await page.evaluate(() => ({ p: getComputedStyle(document.querySelector('.mo-about-p')).color, r: getComputedStyle(document.querySelector('.mo-r-tint p')).color }));
  check('Chi siamo (lungo): colori dei testi del prototipo', rgb(cs.p) === 'rgb(51,65,85)' && rgb(cs.r) === 'rgb(51,65,85)', JSON.stringify(cs));
  // Schede dei motivi: restano ferme (sticky) mentre la successiva sale
  const t0 = await topOf(page, '.mo-reasons');
  await smoothScroll(page, t0 + 300);
  const a = await page.evaluate(() => Math.round(document.querySelectorAll('.mo-reason')[0].getBoundingClientRect().top));
  await smoothScroll(page, t0 + 600);
  const b = await page.evaluate(() => Math.round(document.querySelectorAll('.mo-reason')[0].getBoundingClientRect().top));
  check('Schede dei motivi ferme mentre scorri (si impilano)', Math.abs(a - b) <= 2, `${a} → ${b}`);
  await page.close();
}

/* ---------------- Classi di animazione per le sezioni fatte con WPBakery (pagina "prova-classi") ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1360, height: 860 } });
  const res = await page.goto(new globalThis.URL('prova-classi/', URL).href, { waitUntil: 'load' });
  if (res && res.ok()) {
    await page.waitForTimeout(2500);
    const prima = await page.evaluate(() => getComputedStyle(document.querySelector('.mo-reveal')).opacity);
    await smoothScroll(page, 900);
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => {
      const w = document.querySelector('.mo-words');
      const cards = [...document.querySelectorAll('.mo-stagger > *')];
      return {
        reveal: getComputedStyle(document.querySelector('.mo-reveal')).opacity,
        stagger: cards.every((c) => getComputedStyle(c).opacity === '1' && window.gsap.getProperty(c, 'y') === 0),
        transizione: getComputedStyle(cards[cards.length - 1]).transitionProperty,
        parole: w.querySelectorAll('.mo-mw').length,
        html: !!w.querySelector('strong .mo-mw') && !!w.querySelector('a[href]'),
      };
    });
    check('mo-reveal: nascosto prima, visibile dopo lo scroll', prima === '0' && r.reveal === '1');
    check('mo-stagger: elementi al loro posto alla fine (anche con transizioni CSS)', r.stagger && r.transizione !== 'none', r.transizione);
    check('mo-words: parole divise senza rompere grassetti e link', r.parole > 5 && r.html, `${r.parole} parole`);
  } else {
    console.log('… pagina "prova-classi" assente: controlli sulle classi saltati');
  }
  await page.close();
}

/* ---------------- Immagine di sfondo delle sezioni (pagina "prova-sfondo") ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
  const res = await page.goto(new globalThis.URL('prova-sfondo/', URL).href, { waitUntil: 'load' });
  if (res && res.ok()) {
    await page.waitForTimeout(2000);
    await smoothScroll(page, (await topOf(page, '.mo-gar')) + 100);
    const r = await page.evaluate(() => {
      const bg = document.querySelector('.mo-gar > .mo-bg');
      const t = document.querySelector('.mo-gar .mo-statement').getBoundingClientRect();
      const pila = document.elementsFromPoint(t.left + 20, t.top + t.height / 2);
      const s = bg && getComputedStyle(bg);
      const bg2 = document.querySelector('.mo-contact > .mo-bg');
      return {
        c: !!bg, opacita: s && s.opacity, size: s && s.backgroundSize, sopraTesto: pila.indexOf(bg) > -1 && pila.indexOf(bg) < pila.findIndex((e) => e.classList.contains('mo-statement')),
        copre: bg && Math.round(bg.getBoundingClientRect().height) === Math.round(document.querySelector('.mo-gar').getBoundingClientRect().height),
        contain: bg2 && getComputedStyle(bg2).backgroundSize, pos: bg2 && getComputedStyle(bg2).backgroundPosition,
      };
    });
    check('Sfondo: immagine presente con l’opacità scelta (40%)', r.c && r.opacita === '0.4', `${r.opacita}`);
    check('Sfondo: copre tutta la sezione e sta sotto i testi', r.size === 'cover' && r.copre && !r.sopraTesto);
    check('Sfondo: «intera, senza tagli» e posizione in alto', r.contain === 'contain' && r.pos === '50% 0%', `${r.contain} ${r.pos}`);
    const c = await page.evaluate(() => {
      const pf = document.getElementById('pf2'), gar2 = document.querySelectorAll('.mo-gar')[1];
      const st = (el, p) => getComputedStyle(el)[p];
      return {
        coloreLivello: st(pf.querySelector(':scope > .mo-bg--colore'), 'backgroundColor'),
        titoloPf: st(pf.querySelector('.mo-statement'), 'color'),
        istruzioniPf: st(pf.querySelector('.mo-car-sub'), 'color'),
        cardGar: gar2 && st(gar2.querySelector('.mo-gar-card'), 'backgroundColor'),
        titoloCard: gar2 && st(gar2.querySelector('.mo-gar-card h3'), 'color'),
      };
    });
    const rgb = (x) => (x || '').replace(/\s/g, '');
    check('Colore di sfondo della sezione (blu)', rgb(c.coloreLivello) === 'rgb(37,99,235)', c.coloreLivello);
    check('Testi chiari su sfondo scuro (anche la frase sotto il titolo)', rgb(c.titoloPf) === 'rgb(248,250,252)' && rgb(c.istruzioniPf) === 'rgb(248,250,252)', `${c.titoloPf} ${c.istruzioniPf}`);
    const m = await page.evaluate(() => {
      const pf = document.getElementById('pf3'); const st = (sel) => getComputedStyle(pf.querySelector(sel)).color;
      const att = pf.querySelector('.mo-seg button[aria-pressed="true"]'); const cs = getComputedStyle(att);
      return { titolo: st('.mo-statement'), testo: st('.mo-car-sub'), etichetta: st('.mo-overline-h2'), attivoFondo: cs.backgroundColor, attivoTesto: cs.color };
    });
    check('Colori dei testi scelti a mano (titoli, testi, etichette)', rgb(m.titolo) === 'rgb(124,45,18)' && rgb(m.testo) === 'rgb(67,20,7)' && rgb(m.etichetta) === 'rgb(29,78,216)', JSON.stringify(m));
    check('Colori a mano: i pulsanti selezionati restano leggibili', rgb(m.attivoFondo) === 'rgb(34,58,184)' && rgb(m.attivoTesto) === 'rgb(244,245,247)', `${m.attivoFondo} ${m.attivoTesto}`);
    check('Garanzie su sezione scura: card chiare con i testi scuri, leggibili', rgb(c.cardGar) === 'rgb(244,245,247)' && rgb(c.titoloCard) === 'rgb(34,58,184)', `${c.cardGar} ${c.titoloCard}`);
    await page.screenshot({ path: process.env.SCREEN_DIR ? process.env.SCREEN_DIR + '/prova-sfondo.png' : '/dev/null' }).catch(() => {});
  } else {
    console.log('… pagina "prova-sfondo" assente: controlli sullo sfondo saltati');
  }
  await page.close();
}

/* ---------------- Carosello progetti e pagine dei progetti ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errori = []; page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(2000);
  const vai = async () => { await page.evaluate(() => document.querySelector('.mo-car-stage').scrollIntoView({ block: 'center' })); await page.waitForTimeout(2600); };
  await vai();
  const stato = () => page.evaluate(() => {
    const st = document.querySelector('.mo-car-stage').getBoundingClientRect();
    const att = document.querySelector('.mo-car-card.mo-is-active');
    const r = att.getBoundingClientRect();
    const larghe = [...document.querySelectorAll('.mo-car-card:not([hidden])')].map((c) => c.getBoundingClientRect().width);
    return { treD: document.querySelector('.mo-car').classList.contains('mo-car--3d'), nome: att.dataset.nome, info: document.querySelector('.mo-car-name').textContent, num: document.querySelector('.mo-car-count').textContent.replace(/\s/g, ''), centro: Math.round(r.left + r.width / 2 - (st.left + st.width / 2)), piuGrande: Math.max(...larghe) <= r.width + 1, url: location.pathname, trans: getComputedStyle(att).transitionDuration };
  });
  const s0 = await stato();
  check('Carosello: 3D, la card attiva è al centro e in primo piano', s0.treD && Math.abs(s0.centro) <= 2 && s0.piuGrande && s0.info === s0.nome && s0.num === '01/08', JSON.stringify(s0));
  check('Carosello: le regole del tema non rallentano le card', s0.trans === '0s', s0.trans);
  await page.click('.mo-car-next'); await page.waitForTimeout(900);
  const s1 = await stato();
  check('Carosello: freccia → passa al progetto successivo', s1.nome !== s0.nome && s1.num === '02/08' && Math.abs(s1.centro) <= 2, `${s0.nome} → ${s1.nome} ${s1.num}`);
  // Trascinamento verso sinistra: avanza di uno o due, senza aprire la pagina
  const box = await page.locator('.mo-car-stage').boundingBox();
  await page.mouse.move(box.x + box.width / 2 + 150, box.y + box.height / 2);
  await page.mouse.down();
  for (let k = 1; k <= 12; k++) { await page.mouse.move(box.x + box.width / 2 + 150 - k * 22, box.y + box.height / 2); await page.waitForTimeout(16); }
  await page.mouse.up();
  await page.waitForTimeout(1100);
  const s2 = await stato();
  check('Carosello: trascinando cambia progetto e non apre la pagina', s2.nome !== s1.nome && s2.url === s1.url && Math.abs(s2.centro) <= 2, `${s1.nome} → ${s2.nome}`);
  // Clic su una card laterale: viene al centro
  const laterale = await page.evaluate(() => { const a = document.querySelector('.mo-car-card.mo-is-active'); const cs = [...document.querySelectorAll('.mo-car-card:not([hidden])')]; const i = cs.indexOf(a); const c = cs[(i + 1) % cs.length]; const r = c.getBoundingClientRect(); return { nome: c.dataset.nome, x: r.right - 30, y: r.top + r.height / 2 }; });
  await page.mouse.click(laterale.x, laterale.y); await page.waitForTimeout(1100);
  const s3 = await stato();
  check('Carosello: clic su una card di lato la porta al centro', s3.nome === laterale.nome && s3.url === s2.url, `${s3.nome} (atteso ${laterale.nome})`);
  // Tastiera
  await page.focus('.mo-car-card.mo-is-active');
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(900);
  const s4 = await stato();
  const fuoco = await page.evaluate(() => document.activeElement.classList.contains('mo-is-active'));
  check('Carosello: con la tastiera (frecce) e il fuoco segue la card', s4.nome !== s3.nome && fuoco, s4.nome);
  // Filtro Web
  await page.click('.mo-car-filter [data-filter="web"]'); await page.waitForTimeout(1500);
  const f = await page.evaluate(() => ({ vis: [...document.querySelectorAll('.mo-car-card:not([hidden])')].map((c) => c.dataset.cat), num: document.querySelector('.mo-car-count').textContent.replace(/\s/g, '') }));
  check('Carosello: filtro «Web» mostra solo i lavori web', f.vis.length > 0 && f.vis.every((c) => c === 'web') && f.num === `01/${String(f.vis.length).padStart(2, '0')}`, `${f.vis.join(',')} ${f.num}`);
  await page.click('.mo-car-filter [data-filter="all"]'); await page.waitForTimeout(1500);
  // Clic sulla card al centro: apre la pagina del progetto
  const atteso = (await stato()).nome;
  await page.locator('.mo-car-card.mo-is-active').click();
  await page.waitForURL(/\/progetti\/[^/]+\/$/, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1200);
  const pg = await page.evaluate(() => ({
    url: location.pathname, h1: document.querySelector('h1')?.textContent.trim(), cover: !!document.querySelector('.mo-prj-cover img'),
    menu: [...document.querySelectorAll('.mo-nav a')].map((a) => a.getAttribute('href')), logo: document.querySelector('.mo-logo').getAttribute('href'),
    cta: document.querySelector('.mo-prj-cta .mo-btn').getAttribute('href'), loader: document.documentElement.classList.contains('mo-is-loading'),
    back: document.querySelector('.mo-prj-back').getAttribute('href'),
  }));
  check('Clic sul progetto al centro: si apre la sua pagina', /\/progetti\/[^/]+\/$/.test(pg.url) && pg.h1 === atteso && pg.cover, `${pg.url} · ${pg.h1}`);
  check('Pagina progetto: menu verso le pagine, logo verso la home, pulsante verso Contatti', pg.menu.length > 0 && pg.menu.every((h) => /^https?:\/\//.test(h)) && /\/nuovo\/$/.test(pg.logo) && /\/nuovo\/contatti\/$/.test(pg.cta) && /\/progetti\/$/.test(pg.back), JSON.stringify({ menu: pg.menu[0], logo: pg.logo, cta: pg.cta }));
  check('Pagina progetto: niente schermata di caricamento', !pg.loader);
  const bordo = await page.evaluate(() => { const n = document.querySelector('.mo-prj-near'); const t = document.querySelector('.mo-prj-block h2'); return n && t ? { b: getComputedStyle(n).borderTopColor, w: getComputedStyle(n).borderTopWidth, t: getComputedStyle(t).color } : null; });
  check('Pagina progetto: box precedente/successivo con bordo di 1px colore etichette', bordo && bordo.w === '1px' && bordo.b === 'rgb(37, 99, 235)', JSON.stringify(bordo));
  const fascia = await page.evaluate(() => { const n = document.querySelector('.mo-prj-nav'); const c = document.querySelector('.mo-prj-cta'); return { bg: getComputedStyle(n).backgroundColor, stacco: Math.round(c.getBoundingClientRect().top - n.getBoundingClientRect().bottom) }; });
  check('Pagina progetto: fascia nera al 20% dietro i progetti vicini, attaccata all’invito finale', fascia.bg === 'rgba(0, 0, 0, 0.2)' && fascia.stacco === 0, JSON.stringify(fascia));
  // Pagina Progetti: filtri e link
  await page.goto(URL + 'progetti/', { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const tutte = await page.locator('.mo-prjs-card').count();
  const filtri = await page.locator('.mo-prjs-filter').count();
  check('Pagina Progetti: tutti i lavori, senza filtri (1.16.11, si riaccendono da Impostazioni)', tutte === 8 && filtri === 0, `${tutte} · ${filtri}`);
  // Sfumatura della parte alta: prosegue sotto il contenuto e il contenuto non si sposta
  const sf = await page.evaluate(async () => {
    const h = document.querySelector('.mo-prjs-head'); const f = document.querySelector('.mo-prjs-grid');
    const y0 = f.getBoundingClientRect().top + scrollY; const b0 = h.getBoundingClientRect().bottom + scrollY;
    h.classList.add('mo-sfuma'); h.style.setProperty('--mo-sfumatura', '200px');
    await new Promise((r) => requestAnimationFrame(r));
    const y1 = f.getBoundingClientRect().top + scrollY;
    const fondo = getComputedStyle(h, '::before'); const giu = parseFloat(fondo.bottom);
    const maschera = ['mask-image', '-webkit-mask-image'].map((k) => fondo.getPropertyValue(k)).find((v) => v && v !== 'none') || 'none';
    h.classList.remove('mo-sfuma'); h.style.removeProperty('--mo-sfumatura');
    return { sposta: Math.round(y1 - y0), giu, maschera };
  });
  check('Sfumatura: la parte alta prosegue 200 px sotto il contenuto, che non si sposta', sf.sposta === 0 && sf.giu === -200 && /gradient/.test(sf.maschera), JSON.stringify({ sposta: sf.sposta, giu: sf.giu, maschera: sf.maschera.slice(0, 30) }));
  const ctaP = await page.evaluate(() => getComputedStyle(document.querySelector('.mo-prjs .mo-prj-cta')).backgroundImage);
  check('Pagina Progetti: invito finale con nero al 20% sopra il blu', /rgba\(0, 0, 0, 0\.2\)/.test(ctaP), ctaP.slice(0, 60));
  await page.locator('.mo-prjs-card:visible').first().click(); await page.waitForTimeout(1200);
  check('Pagina Progetti: la card apre il progetto', /\/progetti\/[^/]+\/$/.test(new globalThis.URL(page.url()).pathname), page.url());
  // Avviso interno di Chrome quando il browser dei test cambia pagina durante il passaggio animato (View Transitions):
  // non è un errore del sito e chi naviga non vede differenze, quindi si ignora solo questo messaggio
  const veri = errori.filter((m) => !/Transition was aborted because of invalid state/.test(m));
  check('Carosello e pagine dei progetti: nessun errore nella console', veri.length === 0, veri.join(' | '));
  await page.close();
}
{
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(2000);
  await page.evaluate(() => document.querySelector('.mo-car-stage').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(2600);
  const m = await page.evaluate(() => {
    const r = document.querySelector('.mo-car-card.mo-is-active').getBoundingClientRect();
    const b = [document.querySelector('.mo-car-prev'), document.querySelector('.mo-car-next')].map((x) => x.getBoundingClientRect());
    return { centro: Math.round(r.left + r.width / 2 - innerWidth / 2), dentro: r.left >= 0 && r.right <= innerWidth, frecce: b.every((x) => x.left >= 0 && x.right <= innerWidth && x.width >= 44), scroll: document.documentElement.scrollWidth <= innerWidth };
  });
  check('Carosello su telefono: card al centro, frecce comode, niente scorrimento laterale', Math.abs(m.centro) <= 2 && m.dentro && m.frecce && m.scroll, JSON.stringify(m));
  await page.goto(URL + 'progetti/forno-aurora/', { waitUntil: 'load' }); await page.waitForTimeout(1000);
  const w = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  check('Pagina progetto su telefono: niente scorrimento laterale', w);
  await ctx.close();
}

/* ---------------- Home leggera, pagine Chi sono / Servizi / Contatti, menu a tendina ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errori = []; page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  const h = await page.evaluate(() => ({
    breve: !!document.querySelector('.mo-cb'), lungo: !!document.querySelector('.mo-about'), situazioni: document.querySelectorAll('.mo-si-card').length,
    scopri: [...document.querySelectorAll('.mo-svc-more')].map((a) => new URL(a.href).pathname), app: /App WebView/i.test(document.body.textContent),
    dati: [...document.querySelectorAll('script[type="application/ld+json"].mo-dati-google')].map((x) => x.textContent),
  }));
  check('Home leggera: «Chi sono» breve al posto di quello lungo, «Non sai da dove partire?»', h.breve && !h.lungo && h.situazioni >= 3, JSON.stringify({ breve: h.breve, lungo: h.lungo, situazioni: h.situazioni }));
  check('Servizi: «Scopri di più» verso la pagina di ogni servizio, App WebView tolta', h.scopri.length >= 4 && h.scopri.every((u) => /\/nuovo\/servizi\/[^/]+\/$/.test(u)) && !h.app, h.scopri.join(' '));
  check('Servizi in home: Social, Siti web, Grafica, Stampa, Gestionali (la Formazione solo nel menu)', h.scopri.map((u) => u.split('/').at(-2)).join(',') === 'social,siti-web,grafica,stampa,gestionali', h.scopri.join(' '));
  let dg = null; try { dg = JSON.parse(h.dati[0]); } catch (e) { /* non valido */ }
  check('Dati per Google in home: attività con zona servita (Pescara…) e i 6 servizi', h.dati.length === 1 && dg && dg['@type'] === 'ProfessionalService' && dg.areaServed?.[0]?.name === 'Pescara' && dg.areaServed.length >= 20 && dg.hasOfferCatalog?.itemListElement?.length === 6 && dg.address?.addressLocality === 'Pescara' && !dg.address.streetAddress, (h.dati[0] || 'nessuno').slice(0, 160));
  // Menu a tendina
  await page.hover('.mo-nav-item > a');
  await page.waitForTimeout(500);
  const sub = await page.evaluate(() => { const s = document.querySelector('.mo-sub'); return { vis: getComputedStyle(s).visibility, n: s.querySelectorAll('a').length, ultimo: [...s.querySelectorAll('a')].at(-1)?.textContent.trim() }; });
  check('Menu: i servizi compaiono a tendina sotto «Servizi», Formazione in fondo', sub.vis === 'visible' && sub.n === 6 && sub.ultimo === 'Formazione', JSON.stringify(sub));
  // «Chiedimi un consiglio» nella home: il messaggio è già scritto nel modulo
  await page.evaluate(() => document.querySelector('.mo-si').scrollIntoView());
  await page.waitForTimeout(1200);
  await page.locator('.mo-si-btn').first().click();
  await page.waitForTimeout(2200);
  const f1 = await page.evaluate(() => ({ msg: document.querySelector('#mo-f-msg').value, area: document.querySelector('#mo-f-area').value }));
  check('«Chiedimi un consiglio»: messaggio e scelta già pronti nel modulo', /Apro una nuova attività/.test(f1.msg) && /consigliami/i.test(f1.area), JSON.stringify(f1));
  // Pagina Chi sono
  await page.goto(URL + 'chi-sono/', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const cs = await page.evaluate(() => ({
    h1: document.querySelector('h1')?.textContent.trim(), sezioni: [...document.querySelectorAll('[data-mo-block]')].map((s) => s.getAttribute('data-mo-block')),
    marginNum: getComputedStyle(document.querySelector('.mo-num-n')).marginTop, cta: document.querySelector('.mo-header-cta').getAttribute('href'),
    attiva: document.querySelector('.mo-nav a.mo-is-active')?.textContent.trim(),
  }));
  check('Pagina Chi sono: titolo e sezioni (numeri, punti di forza, passi, lavori, recensioni, invito)', /25 anni/.test(cs.h1 || '') && ['numeri', 'punti', 'passi', 'lavori', 'recensioni', 'invito'].every((k) => cs.sezioni.includes(k)) && cs.marginNum === '0px', JSON.stringify(cs));
  check('Fuori dalla home: «Richiedi Preventivo» porta alla pagina Contatti e la voce del menu è evidenziata', /\/nuovo\/contatti\/$/.test(cs.cta) && cs.attiva === 'Chi sono', `${cs.cta} · ${cs.attiva}`);
  // Pagina di un servizio, domande frequenti
  await page.goto(URL + 'servizi/grafica/', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const sv = await page.evaluate(() => ({ h1: document.querySelector('h1')?.textContent.trim(), voci: document.querySelectorAll('.mo-el-voci li').length, lavori: document.querySelectorAll('.mo-lv .mo-prjs-card').length, faq: document.querySelectorAll('.mo-fq-item').length }));
  await page.locator('.mo-fq-item summary').first().click();
  const aperta = await page.evaluate(() => document.querySelector('.mo-fq-item').open);
  check('Pagina servizio: titolo, elenco, lavori di quell’area, domande che si aprono', /Pescara/.test(sv.h1 || '') && sv.voci > 8 && sv.lavori >= 1 && sv.faq >= 3 && aperta, JSON.stringify(sv));
  // «Chiedimi un consiglio» dalla pagina Servizi: porta alla pagina Contatti con il messaggio pronto
  await page.goto(URL + 'servizi/', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector('.mo-si').scrollIntoView());
  await page.waitForTimeout(800);
  await page.locator('.mo-si-btn').nth(1).click();
  await page.waitForURL(/\/contatti\/$/, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const f2 = await page.evaluate(() => ({ url: location.pathname, msg: document.querySelector('#mo-f-msg')?.value }));
  check('«Chiedimi un consiglio» da un’altra pagina: pagina Contatti con il messaggio pronto', /\/contatti\/$/.test(f2.url) && /Voglio più clienti/.test(f2.msg || ''), JSON.stringify(f2));
  // Intestazione con sfumatura: la sezione dopo è «aperta» (la sfumatura passa sotto i suoi testi); invito con testi scuri
  await page.goto(URL + 'prova-sfumatura/', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const sf = await page.evaluate(() => {
    const pt = document.querySelector('.mo-pt'), iv = document.querySelector('.mo-iv');
    const etich = pt.querySelector('.mo-overline-h2'), head = document.querySelector('.mo-ph');
    const sopra = [...document.elementsFromPoint(etich.getBoundingClientRect().left + 5, etich.getBoundingClientRect().top + 5)];
    return {
      aperta: pt.classList.contains('mo-aperta'), isol: getComputedStyle(pt).isolation, fondo: getComputedStyle(pt, '::before').backgroundColor,
      // l'etichetta deve stare davanti alla foto dell'intestazione
      etichettaDavanti: sopra.indexOf(etich) > -1 && (sopra.indexOf(head) === -1 || sopra.indexOf(etich) < sopra.indexOf(head)),
      titoloInvito: getComputedStyle(iv.querySelector('.mo-statement')).color, testoInvito: getComputedStyle(iv.querySelector('.mo-iv-testo')).color,
    };
  });
  check('Sfumatura dell’intestazione sotto i testi della sezione dopo', sf.aperta && sf.isol === 'auto' && sf.etichettaDavanti, JSON.stringify(sf));
  check('Invito finale su sfondo bianco con «testi scuri»: titolo e testo scuri', sf.titoloInvito === 'rgb(34, 58, 184)' && sf.testoInvito === 'rgb(24, 35, 67)', `${sf.titoloInvito} · ${sf.testoInvito}`);
  { const veri = errori.filter((m) => !/Transition was aborted because of invalid state/.test(m)); check('Pagine nuove: nessun errore nella console', veri.length === 0, veri.join(' | ')); }
  await page.close();
}

/* ---------------- 1.5.0: Chi sono breve, situazioni, garanzie, titoli, video di sfondo ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errori = []; page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => document.querySelector('.mo-cb').scrollIntoView());
  await page.waitForTimeout(2500);
  const cb = await page.evaluate(() => {
    const q = (s) => document.querySelector('.mo-cb ' + s), r = (s) => q(s).getBoundingClientRect();
    const t = q('.mo-sec-title'), cs = getComputedStyle(t), fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight);
    const capTitolo = r('.mo-sec-title').top + (lh - fs * 1.219) / 2 + fs * 0.268;
    const n = q('.mo-cb-n-txt'), fn = parseFloat(getComputedStyle(n).fontSize);
    return {
      etichettaSopra: r('.mo-overline-h2').bottom <= r('.mo-cb-grid').top && Math.abs(r('.mo-overline-h2').left - r('.mo-sec-title').left) > 100,
      etichettaASinistra: Math.round(r('.mo-overline-h2').left - r('.mo-cb-num').left),
      cima: Math.round(r('.mo-cb-n').top - capTitolo),
      fondo: Math.round(r('.mo-cb-frase').bottom - r('.mo-btn').bottom),
      dentro: (() => { const cs = getComputedStyle(n), c = document.createElement('canvas').getContext('2d'); c.font = cs.fontWeight + ' ' + fn + 'px ' + cs.fontFamily; c.letterSpacing = cs.letterSpacing; return Math.round(r('.mo-cb-num').right - (n.getBoundingClientRect().left + c.measureText(n.textContent.trim()).actualBoundingBoxRight)); })(),
      grande: Math.round(fn),
      anim: getComputedStyle(n).animationName + ' / ' + getComputedStyle(q('.mo-cb-n-luce')).animationName,
      clip: getComputedStyle(n).backgroundClip || getComputedStyle(n).webkitBackgroundClip,
    };
  });
  check('Chi sono breve: etichetta in alto a sinistra, sopra le due colonne', cb.etichettaSopra && cb.etichettaASinistra === 0, JSON.stringify(cb));
  check('Chi sono breve: numero e frase alti quanto i testi a destra', Math.abs(cb.cima) <= 6 && Math.abs(cb.fondo) <= 6 && cb.grande > 220, JSON.stringify(cb));
  check('Chi sono breve: il numero resta nella sua colonna', cb.dentro >= 0, JSON.stringify(cb));
  check('Chi sono breve: «25» con colori che scorrono e bagliore in loop', cb.anim === 'mo-cb-scorre / mo-cb-respiro' && cb.clip === 'text', JSON.stringify(cb));
  const si = await page.evaluate(() => { const c = [...document.querySelectorAll('.mo-si-card')]; return { n: c.length, righe: new Set(c.map((x) => Math.round(x.getBoundingClientRect().top))).size }; });
  check('Non sai da dove partire?: 6 schede su due file da 3', si.n === 6 && si.righe === 2, JSON.stringify(si));
  const gar = await page.evaluate(() => [...document.querySelectorAll('.mo-gar-stamp')].map((x) => x.getAttribute('data-icona') + ':' + x.querySelectorAll('g path, g rect, g circle').length));
  check('Garanzie: un’icona diversa per ogni box', gar.length === 6 && new Set(gar.map((x) => x.split(':')[0])).size === 6 && gar.every((x) => +x.split(':')[1] > 0), gar.join(' '));
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.waitForTimeout(600);
  const tab = await page.evaluate(() => ({ n: document.querySelector('.mo-cb-n').style.getPropertyValue('--mo-cb-n'), larga: document.documentElement.scrollWidth <= innerWidth }));
  await page.setViewportSize({ width: 900, height: 900 });
  await page.waitForTimeout(600);
  const col = await page.evaluate(() => document.querySelector('.mo-cb-n').style.getPropertyValue('--mo-cb-n'));
  check('Chi sono breve: si adatta alla finestra; su una colonna sola il numero si misura sulla frase', tab.n !== '' && tab.larga && col !== '' && col !== tab.n, JSON.stringify({ tab, col }));
  await page.setViewportSize({ width: 1440, height: 900 });
  // Pagina Grafica: il titolo «Un’immagine che lavora per te.» su una riga
  await page.goto(URL + 'servizi/grafica/', { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const tg = await page.evaluate(() => { const h = document.querySelector('.mo-pt .mo-sec-title'); return { t: h.textContent, h: h.offsetHeight, lh: parseFloat(getComputedStyle(h).lineHeight) }; });
  check('Pagina Grafica: «Un’immagine che lavora per te.» su una riga', /lavora per te/.test(tg.t) && tg.h < tg.lh * 1.5, JSON.stringify(tg));
  // Video di sfondo
  await page.goto(URL + 'prova-video/', { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  const v1 = await page.evaluate(() => [...document.querySelectorAll('.mo-bg-video')].map((v) => ({ src: !!v.getAttribute('src'), pronto: v.classList.contains('mo-pronto'), gira: !v.paused, muto: v.muted, op: getComputedStyle(v.parentElement).opacity, mask: getComputedStyle(v.parentElement).maskImage !== 'none' })));
  check('Video di sfondo: parte sullo schermo, senza audio, con l’opacità scelta', v1.length === 3 && v1[0].src && v1[0].pronto && v1[0].gira && v1[0].muto && v1[0].op === '0.6', JSON.stringify(v1));
  check('Video di sfondo: quello lontano dallo schermo non si scarica ancora', !v1[2].src, JSON.stringify(v1[2]));
  check('Video di sfondo: sfumature (sotto la sezione dopo, in alto e in basso, in basso)', v1.every((x) => x.mask), JSON.stringify(v1.map((x) => x.mask)));
  const foto = await page.evaluate(() => getComputedStyle(document.querySelector('#pv2 > .mo-bg--foto')).opacity);
  check('Video di sfondo: l’immagine fa da copertina e sparisce quando il video è pronto', foto === '0', foto);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1800);
  const v2 = await page.evaluate(() => [...document.querySelectorAll('.mo-bg-video')].map((v) => ({ src: !!v.getAttribute('src'), gira: !v.paused })));
  check('Video di sfondo: si ferma fuori dallo schermo e parte quando arrivi', !v2[0].gira && v2[2].src && v2[2].gira, JSON.stringify(v2));
  check('Video di sfondo: nessun errore nella console', errori.length === 0, errori.join(' | '));
  await page.close();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const m = await ctx.newPage();
  await m.goto(URL + 'prova-video/', { waitUntil: 'load' });
  await m.waitForTimeout(1200);
  const tel = await m.evaluate(() => ({ n: document.querySelectorAll('.mo-bg-video').length, larga: document.documentElement.scrollWidth <= innerWidth }));
  check('Video sul telefono: «solo l’immagine» non scarica il video', tel.n === 2 && tel.larga, JSON.stringify(tel));
  await ctx.close();
}

/* ---------------- 1.6.0: colori, menu del telefono, Chi sono con foto, sfondo che cambia scorrendo ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errori = []; page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const col = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    const sheet = [...document.styleSheets].find((x) => /moveon\.css/.test(x.href || ''));
    const testo = (sheet ? [...sheet.cssRules].map((r) => r.cssText).join(' ') : '').replace(/--mo-(carta|svc-bordo|svc-pallino|bianco):\s*(#ffffff|rgb\(255, 255, 255\))/gi, '');
    return { navy: cs.getPropertyValue('--mo-navy').trim(), bianco: cs.getPropertyValue('--mo-surface').trim(), vecchi: (testo.match(/rgb\(15, 23, 42\)|#0f172a|rgb\(255, 255, 255\)[^,]|#fff\b|#ffffff/gi) || []).length };
  });
  check('Colori: #0f172a diventa #223ab8, #ffffff diventa #f4f5f7', col.navy === '#223ab8' && col.bianco === '#f4f5f7' && col.vecchi === 0, JSON.stringify(col));
  // Chi sono con la foto, su computer: la foto finisce dove finisce il pulsante
  await page.goto(URL + 'prova-chi-breve/', { waitUntil: 'load' });
  await page.evaluate(() => document.querySelector('.mo-cb').scrollIntoView());
  await page.waitForTimeout(1800);
  const cf = await page.evaluate(() => {
    const r = (s) => document.querySelector('.mo-cb ' + s).getBoundingClientRect();
    return { foto: Math.round(r('.mo-cb-img').bottom), pulsante: Math.round(r('.mo-btn').bottom), raggio: getComputedStyle(document.querySelector('.mo-cb-img')).borderRadius, sopra: r('.mo-cb-img').top > r('.mo-cb-frase').bottom };
  });
  check('Chi sono con foto (computer): foto con angoli arrotondati, sotto la frase, fino alla fine del pulsante', Math.abs(cf.foto - cf.pulsante) <= 3 && cf.raggio === '12px' && cf.sopra, JSON.stringify(cf));
  // Sfondo che cambia scorrendo (anteprima ?mo_scorre=1)
  await page.goto(URL + '?mo_scorre=1', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const sc0 = await page.evaluate(() => ({ attivo: document.documentElement.classList.contains('mo-scorre-attivo'), sezioni: document.querySelectorAll('.mo-content .mo-block.mo-sc').length }));
  const passo = async (sel) => {
    await page.evaluate((sel) => { const el = document.querySelector(sel); window.scrollTo(0, el.getBoundingClientRect().top + scrollY + Math.min(el.offsetHeight, 900) / 2 - 450); }, sel);
    await page.waitForTimeout(1400);
    return page.evaluate((sel) => {
      const cs = getComputedStyle(document.documentElement), sec = document.querySelector(sel), t = sec.querySelector('.mo-sec-title, .mo-statement, h2');
      return { fondo: getComputedStyle(document.querySelector('.mo-content')).backgroundColor, sezione: getComputedStyle(sec).backgroundColor, titolo: t ? getComputedStyle(t).color : '', ink: cs.getPropertyValue('--mo-sc-ink') };
    }, sel);
  };
  const a = await passo('.mo-cb'), b = await passo('.mo-car'), c = await passo('.mo-si');
  check('Sfondo che cambia scorrendo: attivo su tutte le sezioni della pagina (tranne i Servizi, che tengono i loro colori)', sc0.attivo && sc0.sezioni >= 7, JSON.stringify(sc0));
  check('Sfondo che cambia scorrendo: la pagina prende il colore della sezione a metà schermo', a.fondo === 'rgb(244, 245, 247)' && b.fondo === 'rgb(34, 58, 184)' && c.fondo === 'rgb(248, 250, 252)' && a.sezione === 'rgba(0, 0, 0, 0)', JSON.stringify({ a: a.fondo, b: b.fondo, c: c.fondo, sezione: a.sezione }));
  check('Sfondo che cambia scorrendo: testi leggibili (scuri sul chiaro, chiari sul Portfolio blu)', a.titolo === 'rgb(34, 58, 184)' && b.ink === 'rgb(248, 250, 252)', JSON.stringify({ a: a.titolo, b: b.ink }));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const spento = await page.evaluate(() => document.documentElement.classList.contains('mo-scorre'));
  check('Sfondo che cambia scorrendo: spento di serie', !spento);
  check('1.6.0: nessun errore nella console', errori.length === 0, errori.join(' | '));
  await page.close();
  // Telefono: menu blu con le frecce sui servizi; Chi sono con il 25 largo quanto la frase e la foto tra frase e titolo
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const m = await ctx.newPage();
  await m.goto(URL, { waitUntil: 'load' });
  await m.waitForTimeout(1200);
  await m.click('.mo-menu-btn');
  await m.waitForTimeout(1200);
  const menu = await m.evaluate(() => {
    const mm = document.getElementById('mo-mobile-menu'), sub = mm.querySelector('.mo-mm-sub'), pr = getComputedStyle(sub, '::before');
    return { fondo: getComputedStyle(mm).backgroundColor, freccia: pr.content !== 'none' && /svg/.test(pr.maskImage || pr.webkitMaskImage), voci: mm.querySelectorAll('.mo-mm-sub').length, testo: getComputedStyle(sub).color, btn: getComputedStyle(mm.querySelector('.mo-btn')).backgroundColor, testa: getComputedStyle(document.querySelector('.mo-site-header')).backgroundColor, progresso: getComputedStyle(document.querySelector('.mo-progress')).visibility };
  });
  check('Menu del telefono: sfondo #223ab8, freccia davanti a ogni servizio, pulsante giallo come «Invia Richiesta»', menu.fondo === 'rgb(34, 58, 184)' && menu.freccia && menu.voci === 6 && menu.testo === 'rgb(244, 245, 247)' && menu.btn === 'rgb(245, 158, 11)', JSON.stringify(menu));
  check('Menu del telefono: fascia del logo blu scuro #182343, senza barra di avanzamento', menu.testa === 'rgb(24, 35, 67)' && menu.progresso === 'hidden', JSON.stringify(menu));
  await m.click('.mo-menu-btn');
  await m.waitForTimeout(800);
  const misuraTel = () => m.evaluate(() => {
    const t = document.querySelector('.mo-cb-n-txt'), cs = getComputedStyle(t), f = parseFloat(cs.fontSize);
    const c = document.createElement('canvas').getContext('2d'); c.font = cs.fontWeight + ' ' + f + 'px ' + cs.fontFamily; c.letterSpacing = cs.letterSpacing;
    const mt = c.measureText(t.textContent.trim()), r = t.getBoundingClientRect();
    const rg = document.createRange(); rg.selectNodeContents(document.querySelector('.mo-cb-frase'));
    const img = document.querySelector('.mo-cb-img'), tit = document.querySelector('.mo-cb .mo-sec-title').getBoundingClientRect(), fr = document.querySelector('.mo-cb-frase').getBoundingClientRect();
    return { numero: Math.round(r.left + mt.actualBoundingBoxRight), frase: Math.round(Math.max(...[...rg.getClientRects()].map((x) => x.right))), foto: img ? img.getBoundingClientRect().top > fr.bottom && img.getBoundingClientRect().bottom < tit.top : null, larga: document.documentElement.scrollWidth <= innerWidth };
  });
  await m.evaluate(() => document.querySelector('.mo-cb').scrollIntoView());
  await m.waitForTimeout(1500);
  const t1 = await misuraTel();
  await m.goto(URL + 'prova-chi-breve/', { waitUntil: 'load' });
  await m.evaluate(() => document.querySelector('.mo-cb').scrollIntoView());
  await m.waitForTimeout(1500);
  const t2 = await misuraTel();
  check('Chi sono sul telefono: il «25» è largo quanto la frase sotto', Math.abs(t1.numero - t1.frase) <= 4 && Math.abs(t2.numero - t2.frase) <= 4 && t1.larga, JSON.stringify({ t1, t2 }));
  check('Chi sono sul telefono: la foto sta tra la frase e il titolo', t2.foto === true && t1.foto === null, JSON.stringify({ t1: t1.foto, t2: t2.foto }));
  await ctx.close();
}

/* ---------------- 1.6.1: tema scuro con sezioni bianche, garanzie senza bordo, linee dei contatti e del footer ---------------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const k = await page.evaluate(() => {
    const bg = (s) => getComputedStyle(document.querySelector(s)).backgroundColor;
    const card = getComputedStyle(document.querySelector('.mo-gar-card')).boxShadow;
    const side = getComputedStyle(document.querySelector('.mo-ct-side')).borderLeftColor, item = getComputedStyle(document.querySelector('.mo-ct-item')).borderTopColor;
    const wrap = document.querySelector('.mo-foot > .mo-wrap'), linea = getComputedStyle(wrap, '::before');
    const ct = document.querySelector('.mo-contact .mo-wrap'), pad = parseFloat(getComputedStyle(ct).paddingLeft);
    const cr = ct.getBoundingClientRect();
    return {
      chiare: [bg('.mo-cb'), bg('.mo-si'), bg('.mo-gar')], blu: [bg('.mo-hero'), bg('.mo-car'), bg('.mo-contact')], titolo: getComputedStyle(document.querySelector('.mo-gar .mo-statement')).color,
      cardBordo: card, side, item,
      linea: { w: Math.round(parseFloat(linea.width)), contenuto: Math.round(cr.width - 2 * pad), colore: linea.backgroundColor }, bordoFooter: getComputedStyle(document.querySelector('.mo-foot')).borderTopWidth,
    };
  });
  check('Tema scuro: Chi sono, Non sai da dove partire? e Garanzie restano bianche, le altre blu', k.chiare.every((c) => c === 'rgb(244, 245, 247)' || c === 'rgb(248, 250, 252)') && k.blu.every((c) => c === 'rgb(34, 58, 184)') && k.titolo === 'rgb(34, 58, 184)', JSON.stringify({ chiare: k.chiare, blu: k.blu, titolo: k.titolo }));
  check('Garanzie: card con il leggero bordo colorato (1.16.6), niente bordo grigio', /inset/.test(k.cardBordo) && /0\.145098 0\.388235 0\.921569|37, 99, 235/.test(k.cardBordo), k.cardBordo);
  const et = await page.evaluate(() => {
    const c = [...document.querySelectorAll('.mo-si-card')], cs = (el, p) => getComputedStyle(el)[p];
    const info = (card) => ({ fondo: cs(card, 'backgroundColor'), titolo: cs(card.querySelector('.mo-si-q'), 'color'), virg: cs(card.querySelector('.mo-si-virg'), 'color'), voce: cs(card.querySelector('.mo-si-voci li'), 'backgroundColor'), voceTesto: cs(card.querySelector('.mo-si-voci li'), 'color'), btn: cs(card.querySelector('.mo-si-btn'), 'backgroundColor') });
    return { chiara: info(c[0]), scura: info(c[1]), quinta: cs(c[4], 'backgroundColor'), sesta: cs(c[5], 'backgroundColor') };
  });
  check('Non sai da dove partire?: card tutte uguali, bianche con il tema scuro', [et.chiara.fondo, et.scura.fondo, et.quinta, et.sesta].every((c) => c === 'rgb(255, 255, 255)'), JSON.stringify({ a: et.chiara.fondo, b: et.scura.fondo }));
  check('Non sai da dove partire?: gerarchia (titolo blu notte, virgolette gialle, consigli blu con scritte bianche, pulsante giallo)', [et.chiara, et.scura].every((x) => x.titolo === 'rgb(24, 35, 67)' && x.virg === 'rgb(245, 158, 11)' && x.voce === 'rgb(34, 58, 184)' && x.voceTesto === 'rgb(244, 245, 247)' && x.btn === 'rgb(245, 158, 11)'), JSON.stringify(et));
  const pu = await page.evaluate(() => { const cs = (s) => getComputedStyle(document.querySelector(s)); return { cta: cs('.mo-header-cta').backgroundColor, ctaT: cs('.mo-header-cta').color, invia: cs('.mo-ct-form .mo-btn').backgroundColor, inviaT: cs('.mo-ct-form .mo-btn').color, barra: cs('.mo-progress').backgroundColor }; });
  check('«Richiedi Preventivo» con gli stessi colori di «Invia Richiesta»; barra di avanzamento gialla', pu.cta === pu.invia && pu.ctaT === pu.inviaT && pu.cta === 'rgb(245, 158, 11)' && pu.barra === 'rgb(245, 158, 11)', JSON.stringify(pu));
  check('Contatti: linea verticale e bordi delle icone chiari, visibili sul blu', [k.side, k.item].every((x) => /rgba\(244, 245, 247, 0\.28\)|color\(srgb 0\.956863 0\.960784 0\.968627 \/ 0\.28\)/.test(x)), `${k.side} · ${k.item}`);
  check('Footer: linea leggera larga quanto i contenuti, non a tutto schermo', k.linea.w === k.linea.contenuto && /rgba\(244, 245, 247, 0\.16\)/.test(k.linea.colore) && k.bordoFooter === '0px', JSON.stringify(k.linea) + ' ' + k.bordoFooter);
  await ctx.close();
}

/* ---------------- 1.7.0: card, Servizi, hero con immagine fissa e nuove transizioni ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errori = []; page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const chiaro = await page.evaluate(() => ({ si: [...document.querySelectorAll('.mo-si-card')].map((c) => getComputedStyle(c).backgroundColor), gar: [...document.querySelectorAll('.mo-gar-card')].map((c) => getComputedStyle(c).backgroundColor), tr: document.querySelector('.mo-hero').getAttribute('data-transizione') }));
  check('Card di «Non sai da dove partire?» e Garanzie: tutte #f4f5f7 con il tema chiaro', [...chiaro.si, ...chiaro.gar].every((c) => c === 'rgb(244, 245, 247)') && chiaro.si.length === 6 && chiaro.gar.length === 6, JSON.stringify({ si: chiaro.si[1], gar: chiaro.gar[1] }));
  check('Hero: di serie la transizione nuova «Cubi 3D»', chiaro.tr === 'cubi', chiaro.tr);
  // Portale: la foto nuova si apre dal centro con la cornice gialla
  await page.goto(URL + 'prova-hero-portale/', { waitUntil: 'load' });
  await page.waitForTimeout(3500);
  await page.click('.mo-hs-dot[data-i="1"]');
  await page.waitForTimeout(450);
  const po = await page.evaluate(() => { const b = document.querySelector('.mo-hs-portale'), c = document.querySelector('.mo-hs-cornice'); return { box: !!b && /inset/.test(b.style.clipPath), cornice: !!c && getComputedStyle(c).borderTopColor }; });
  await page.waitForTimeout(1800);
  const po2 = await page.evaluate(() => ({ on: [...document.querySelectorAll('.mo-hs-slide')].findIndex((x) => x.classList.contains('mo-is-on')), resti: document.querySelector('.mo-hs-tiles').children.length }));
  check('Hero «Portale»: finestra che si apre dal centro con la cornice gialla, poi resta la foto nuova', po.box && po.cornice === 'rgb(245, 158, 11)' && po2.on === 1 && po2.resti === 0, JSON.stringify({ po, po2 }));
  // Immagine fissa: una sola foto, niente settori
  await page.goto(URL + 'prova-hero-fissa/', { waitUntil: 'load' });
  await page.waitForTimeout(3500);
  const fi = await page.evaluate(() => ({ foto: document.querySelectorAll('.mo-hs-slide').length, on: document.querySelector('.mo-hs-slide').classList.contains('mo-is-on'), nav: !!document.querySelector('.mo-hs-nav'), resti: document.querySelector('.mo-hs-tiles').children.length }));
  check('Hero «Immagine fissa»: una sola foto, senza settori né barra', fi.foto === 1 && fi.on && !fi.nav && fi.resti === 0, JSON.stringify(fi));
  check('1.7.0: nessun errore nella console', errori.length === 0, errori.join(' | '));
  await page.close();
  // Servizi sul telefono con il tema scuro: bordo delle schede e pallini bianchi
  const ctx = await browser.newContext({ ...devices['iPhone 13'], colorScheme: 'dark' });
  const m = await ctx.newPage();
  await m.goto(URL, { waitUntil: 'load' });
  await m.waitForTimeout(1200);
  const sv = await m.evaluate(() => {
    const bordo = [...document.querySelectorAll('.mo-svc-panel.mo-t-light, .mo-svc-panel.mo-t-alt')].map((x) => getComputedStyle(x).borderTopColor);
    const pall = [...document.querySelectorAll('.mo-svc-dots i:not(.mo-on)')].map((x) => getComputedStyle(x).backgroundColor);
    return { bordo, pall };
  });
  check('Servizi (tema scuro): bordo delle schede e pallini bianchi', sv.bordo.length > 0 && sv.bordo.every((c) => c === 'rgb(255, 255, 255)') && sv.pall.length > 0 && sv.pall.every((c) => c === 'rgb(255, 255, 255)'), JSON.stringify(sv));
  await ctx.close();
}

/* ---------------- 1.8.0: colori principali numerati (MoveOn → Colori) ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const prima = await page.evaluate(() => ({ c1: getComputedStyle(document.documentElement).getPropertyValue('--mo-c1').trim(), cta: getComputedStyle(document.querySelector('.mo-header-cta')).backgroundColor, contatti: getComputedStyle(document.querySelector('.mo-contact')).backgroundColor }));
  // Come se in MoveOn → Colori si cambiassero il colore 1 (blu intenso) e il 6 (giallo)
  await page.addStyleTag({ content: ':root{--mo-c1:#0f5c4d;--mo-c6:#e11d48}' });
  await page.waitForTimeout(400);
  const dopo = await page.evaluate(() => ({ cta: getComputedStyle(document.querySelector('.mo-header-cta')).backgroundColor, ctaTesto: getComputedStyle(document.querySelector('.mo-header-cta')).color, contatti: getComputedStyle(document.querySelector('.mo-contact')).backgroundColor, barra: getComputedStyle(document.querySelector('.mo-progress')).backgroundColor, invia: getComputedStyle(document.querySelector('.mo-ct-form .mo-btn')).backgroundColor }));
  check('Colori: di serie i 10 colori principali sono quelli di sempre', prima.c1 === '#223ab8' && prima.cta === 'rgb(245, 158, 11)' && prima.contatti === 'rgb(34, 58, 184)', JSON.stringify(prima));
  check('Colori: cambiando un colore numerato cambia in tutto il sito (pulsanti, barra, sfondi, testo sul giallo)', dopo.cta === 'rgb(225, 29, 72)' && dopo.invia === 'rgb(225, 29, 72)' && dopo.barra === 'rgb(225, 29, 72)' && dopo.contatti === 'rgb(15, 92, 77)' && dopo.ctaTesto === 'rgb(15, 92, 77)', JSON.stringify(dopo));
  await page.close();
}

/* ---------------- 1.9.1: Pausa ancora separata nella pagina → entra da sola nel Chi sono ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errori = []; page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(URL + 'prova-pausa-unita/', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const u = await page.evaluate(() => ({
    canvas: document.querySelectorAll('canvas').length, pausa: document.querySelectorAll('.mo-emo').length,
    frase: [...document.querySelectorAll('.mo-cb-apertura .mo-emo-line')].map((x) => x.textContent).join(' '),
    riga: (() => { const r = document.querySelector('.mo-pausa-unita')?.closest('.vc_row'); return r ? getComputedStyle(r).display : '-'; })(),
    pos: document.querySelector('.mo-cb-sipario img')?.style.objectPosition,
  }));
  check('Pausa ancora nella pagina: entra da sola nel Chi sono (un solo sfondo animato, sua foto e frase, riga nascosta)', u.canvas === 1 && u.pausa === 0 && u.frase === 'Prova unita' && u.riga === 'none' && u.pos === '40% 30%', JSON.stringify(u));
  // Sulla home (la hero sopra): appena la foto entra dal basso, la fessura è stretta
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const top = await page.evaluate(() => document.querySelector('.mo-cb-apertura').getBoundingClientRect().top + scrollY);
  await page.evaluate((y) => scrollTo(0, y), top - 900 + 2);
  await page.waitForTimeout(150);
  await page.evaluate((y) => scrollTo(0, y), top - 900 + 4);
  await page.waitForTimeout(1500);
  const fessura = await page.evaluate(() => { const r = document.querySelector('.mo-cb-sipario').getBoundingClientRect(); const m = /calc\(([\d.]+)%/.exec(document.querySelector('.mo-cb-sipario').style.clipPath); return m ? Math.round(r.width * (1 - 2 * parseFloat(m[1]) / 100)) : -1; });
  check('Sipario: all’inizio è una fessura stretta al centro, alta quanto la foto', fessura >= 0 && fessura < 40, `${fessura} px`);
  check('1.9.1: nessun errore nella console', errori.length === 0, errori.join(' | '));
  await page.close();
}

/* ---------------- Movimento ridotto ---------------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => ({
    loading: document.documentElement.classList.contains('mo-is-loading'),
    hscroll: document.documentElement.classList.contains('mo-h-scroll'),
    sub: getComputedStyle(document.querySelector('.mo-hero-sub')).opacity,
    gar: getComputedStyle(document.querySelector('.mo-gar-card')).opacity,
  }));
  const hr = await page.evaluate(() => ({ on: [...document.querySelectorAll('.mo-hs-slide')].findIndex((x) => x.classList.contains('mo-is-on')), tessere: document.querySelectorAll('.mo-hs-tile').length }));
  check('Movimento ridotto: hero con la prima foto ferma, senza tessere', hr.on === 0 && hr.tessere === 0, JSON.stringify(hr));
  check('Movimento ridotto: niente caricamento, contenuti visibili, niente scorrimento bloccato', !r.loading && !r.hscroll && r.sub === '1' && r.gar === '1', JSON.stringify(r));
  const car = await page.evaluate(() => ({ treD: document.querySelector('.mo-car').classList.contains('mo-car--3d'), scorre: getComputedStyle(document.querySelector('.mo-car-track')).overflowX, op: getComputedStyle(document.querySelector('.mo-car-card')).opacity }));
  check('Movimento ridotto: il carosello diventa una fila da scorrere', !car.treD && car.scorre === 'auto' && car.op === '1', JSON.stringify(car));
  const num = await page.evaluate(() => getComputedStyle(document.querySelector('.mo-cb-n-txt')).animationName + ' / ' + getComputedStyle(document.querySelector('.mo-cb-n-luce')).animationName);
  check('Movimento ridotto: il «25» resta fermo', num === 'none / none', num);
  await page.goto(URL + 'prova-video/', { waitUntil: 'load' });
  await page.waitForTimeout(2000);
  const vr = await page.evaluate(() => { const v = document.querySelector('.mo-bg-video'); return { fermo: v.paused, t: v.currentTime, pronto: v.classList.contains('mo-pronto') }; });
  check('Movimento ridotto: il video di sfondo resta fermo sul primo fotogramma', vr.fermo && vr.t === 0 && vr.pronto, JSON.stringify(vr));
  await ctx.close();
}

/* ---------------- Frecce avanti/indietro del browser con il menu del telefono aperto (bug 1.10.0) ---------------- */
{
  const ctx = await browser.newContext({ viewport: { width: 428, height: 926 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const prj = await (await browser.newPage()).goto(URL + 'progetti/').then(async (r) => { const pg = r.frame().page(); const h = await pg.evaluate(() => document.querySelector('a[href*="/progetti/"][href$="/"]:not([href$="/progetti/"])')?.href); await pg.close(); return h; });
  await page.goto(prj, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  await page.click('.mo-menu-btn');
  await page.waitForTimeout(900);
  const vtn = await page.evaluate(() => getComputedStyle(document.querySelector('.mo-prj-cover img')).viewTransitionName);
  check('Menu del telefono aperto: la foto del progetto non passa sopra il menu nel passaggio tra le pagine', vtn === 'none', vtn);
  await Promise.all([page.waitForNavigation(), page.click('#mo-mobile-menu a:text-is("Portfolio")')]);
  await page.waitForTimeout(1000);
  await page.goBack();
  await page.waitForTimeout(1200);
  const ind = await page.evaluate(() => ({ open: document.documentElement.classList.contains('mo-menu-open'), hidden: document.getElementById('mo-mobile-menu').hidden }));
  await page.click('.mo-menu-btn');
  await page.waitForTimeout(900);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  const mem = await page.evaluate(() => ({ open: document.documentElement.classList.contains('mo-menu-open'), hidden: document.getElementById('mo-mobile-menu').hidden }));
  check('Frecce del browser: tornando a una pagina lasciata con il menu aperto, il menu è chiuso', !ind.open && ind.hidden && !mem.open && mem.hidden, JSON.stringify({ ind, mem }));
  await ctx.close();
}

/* ---------------- Google Analytics solo dopo il consenso (1.11.0) ---------------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const google = [];
  await page.route(/googletagmanager\.com|google-analytics\.com/, (r) => { google.push(r.request().url()); r.fulfill({ status: 204, body: '' }); });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const prima = await page.evaluate(() => ({ codice: !!document.getElementById('mo-analytics'), tag: document.querySelectorAll('script.mo-gtag').length }));
  const primaRichieste = google.length;
  await page.evaluate(() => window.gtag('consent', 'update', { analytics_storage: 'granted' }));
  await page.waitForTimeout(800);
  const dopo = await page.evaluate(() => document.querySelector('script.mo-gtag')?.src || '');
  check('Analytics: niente Google prima del consenso, si carica dopo il consenso alle statistiche', prima.codice && prima.tag === 0 && primaRichieste === 0 && /gtag\/js\?id=G-/.test(dopo) && google.length > 0, JSON.stringify({ prima, primaRichieste, dopo, dopoRichieste: google.length }));
  // Visita già acconsentita: il banner comunica il consenso prima del nostro codice
  const p2 = await ctx.newPage();
  await p2.route(/googletagmanager\.com|google-analytics\.com/, (r) => r.fulfill({ status: 204, body: '' }));
  await p2.addInitScript(() => { window.dataLayer = [['consent', 'update', { analytics_storage: 'granted' }]]; });
  await p2.goto(URL, { waitUntil: 'load' });
  await p2.waitForTimeout(600);
  const gia = await p2.evaluate(() => document.querySelectorAll('script.mo-gtag').length);
  check('Analytics: con il consenso già dato (visita successiva) parte subito', gia === 1, String(gia));
  await ctx.close();
}

/* ---------------- 1.15.0: pagina Gestionali, demo, riquadro del pannello in Siti web ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const err = []; page.on('pageerror', (e) => err.push(e.message));
  await page.goto(URL + 'servizi/gestionali/', { waitUntil: 'load' });
  const g = await page.evaluate(() => ({
    demo: [...document.querySelectorAll('#demo .mo-pt-btn')].map((a) => [a.getAttribute('href'), a.target]),
    colonne: getComputedStyle(document.querySelector('#demo .mo-pt-grid')).gridTemplateColumns.split(' ').length,
    vantaggi: document.querySelectorAll('#vantaggi .mo-pt-card').length,
    menu: [...document.querySelectorAll('.mo-site-header a')].some((a) => a.textContent.trim() === 'Gestionali'),
  }));
  check('Gestionali: 6 vantaggi, 2 demo che si aprono in una nuova scheda su due colonne, voce nel menu', g.vantaggi === 6 && g.demo.length === 2 && g.demo.every(([h, t]) => /\/demo\/(ristorante|dentista)\/$/.test(h) && t === '_blank') && g.colonne === 2 && g.menu, JSON.stringify(g));
  await page.goto(URL + 'demo/ristorante/', { waitUntil: 'load' });
  const robots = await page.evaluate(() => document.querySelector('meta[name="robots"]')?.content || '');
  await Promise.all([page.waitForNavigation(), page.click('#mo-demo-bar a')]);
  check('Demo: nascosta a Google, «Torna al sito» porta alla pagina Gestionali', /noindex/.test(robots) && /\/servizi\/gestionali\/$/.test(page.url()), robots + ' ' + page.url());
  await page.goto(URL + 'servizi/siti-web/', { waitUntil: 'load' });
  const p = await page.evaluate(() => ({ nota: [...document.querySelectorAll('#pannello .mo-pt-nota')].map((x) => x.textContent).join(' | '), righe: document.querySelectorAll('#pannello .mo-pt-nota').length, href: document.querySelector('#pannello .mo-pt-btn')?.getAttribute('href') || '' }));
  check('Siti web: riquadro «Prova il pannello» con nome utente e password della demo, su due righe', /^Nome utente: dentista-demo \| Password: \S+$/.test(p.nota) && p.righe === 2 && /gestione\/\?per=dentista-demo/.test(p.href) && !err.length, JSON.stringify(p) + err.join('|'));
  await page.close();
}

/* ---------------- 1.14.1: hero sul telefono, tutti i nomi dei settori visibili ---------------- */
{
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const m = await ctx.newPage();
  await m.goto(URL, { waitUntil: 'load' });
  await m.waitForTimeout(1500);
  const nomi = await m.evaluate(() => [...document.querySelectorAll('.mo-hs-dot .mo-hs-name')].map((e) => +getComputedStyle(e).opacity));
  check('Hero sul telefono: si leggono i nomi di tutti i settori, non solo quello attivo', nomi.length >= 2 && nomi.every((o) => o === 1), JSON.stringify(nomi));
  await ctx.close();
}

/* ---------------- 1.14.0: Servizi con lo sfondo che cambia scorrendo, testi del Portfolio ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(URL + 'prova-servizi-scorre/?mo_scorre=1', { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const colori = () => page.evaluate(() => [...document.querySelectorAll('.mo-svc-panel[data-name]')].map((el) => getComputedStyle(el).backgroundColor).join(' '));
  const scorri = async (verso, passi) => { for (let k = 0; k < passi; k++) { await page.mouse.wheel(0, verso * 400); await page.waitForTimeout(120); } await page.waitForTimeout(1200); };
  const top = await page.evaluate(() => document.querySelector('[data-mo-block="servizi"]').getBoundingClientRect().top + scrollY);
  await page.evaluate((y) => window.scrollTo(0, y - 1500), top);
  await page.waitForTimeout(800);
  await scorri(1, 8);
  const giu = await colori();
  await scorri(1, 30);
  await scorri(-1, 30);
  const su = await colori();
  check('Servizi con lo sfondo che cambia scorrendo: le schede hanno lo stesso colore scendendo e risalendo', giu === su && /rgb\(244, 245, 247\)/.test(su), JSON.stringify({ giu, su }));
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => document.querySelector('.mo-car-foot').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(800);
  const car = await page.evaluate(() => ({ titolo: getComputedStyle(document.querySelector('.mo-car .mo-statement')).color, sub: getComputedStyle(document.querySelector('.mo-car-sub')).color, bordo: getComputedStyle(document.querySelector('.mo-car-btn')).borderTopColor }));
  check('Portfolio: «Trascina per sfogliarli» e cerchi delle frecce del colore dei titoli (bianchi sul blu)', car.sub === car.titolo && car.bordo === car.titolo, JSON.stringify(car));
  const chip = await page.evaluate(() => { const li = document.querySelector('.mo-t-light .mo-chips li, .mo-t-alt .mo-chips li'); return li ? getComputedStyle(li).backgroundColor : ''; });
  check('Servizi: etichette delle schede chiare con un fondo che si vede', /0\.12|0\.122/.test(chip), chip);
  await page.close();
}

/* ---------------- 1.15.1: colori delle schede dei Servizi fissi, scheda finale nascosta, barra del riquadro ---------------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const sv = await page.evaluate(() => ({
    fine: !!document.querySelector('.mo-svc-end'),
    chiare: [...document.querySelectorAll('.mo-svc-panel.mo-t-light, .mo-svc-panel.mo-t-alt')].map((x) => [getComputedStyle(x).backgroundColor, getComputedStyle(x.querySelector('.mo-svc-title')).color]),
    navy: getComputedStyle(document.querySelector('.mo-svc-panel.mo-t-navy')).backgroundColor,
    traccia: getComputedStyle(document.querySelector('.mo-hud-bar')).backgroundColor,
  }));
  check('Servizi: la scheda finale «Hai un’idea?» non c’è più (di serie è nascosta)', !sv.fine, JSON.stringify(sv.fine));
  check('Servizi (tema scuro): «Bianco» e «Grigio chiaro» restano chiari, con titoli blu, e diversi da «Navy»', sv.chiare.length > 1 && sv.chiare.every(([bg, t]) => /^rgb\((244, 245, 247|226, 232, 240)\)$/.test(bg) && t === 'rgb(34, 58, 184)') && sv.chiare.every(([bg]) => bg !== sv.navy), JSON.stringify(sv));
  check('Servizi (tema scuro): nel riquadro «1 / 5» la parte della barra da riempire è bianca', sv.traccia === 'rgb(244, 245, 247)', sv.traccia);
  const giallo = await page.evaluate(() => getComputedStyle(document.querySelector('.mo-hud-bar i')).backgroundColor);
  check('Servizi: la parte riempita della barra del riquadro è gialla', giallo === 'rgb(245, 158, 11)', giallo);
  // Tema del sito fisso: con il computer scuro, ?mo_tema=chiaro dà il sito chiaro; con il computer chiaro, ?mo_tema=scuro quello scuro
  await page.goto(URL + '?mo_tema=chiaro', { waitUntil: 'load' });
  const t1 = await page.evaluate(() => [document.documentElement.dataset.theme, getComputedStyle(document.body).backgroundColor]);
  const ctxL = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
  const pl = await ctxL.newPage();
  await pl.goto(URL + '?mo_tema=scuro', { waitUntil: 'load' });
  const t2 = await pl.evaluate(() => [document.documentElement.dataset.theme, getComputedStyle(document.body).backgroundColor]);
  await pl.goto(URL + 'demo-studio-dentistico/?mo_tema=scuro', { waitUntil: 'load' });
  const t3 = await pl.evaluate(() => document.documentElement.dataset.theme || '');
  await ctxL.close();
  check('Tema del sito: «Sempre chiaro» e «Sempre scuro» non dipendono dal telefono o dal computer; la demo del dentista non diventa scura per forza', t1[0] === 'light' && t1[1] === 'rgb(244, 245, 247)' && t2[0] === 'dark' && t2[1] === 'rgb(34, 58, 184)' && t3 === '', JSON.stringify({ t1, t2, t3 }));
  await ctx.close();
}

/* ---------------- 1.16.1: Contatti su sfondo chiaro con «Testi scuri» ---------------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto(URL + 'prova-contatti-bianco/?mo_tema=scuro', { waitUntil: 'load' });
  await page.waitForTimeout(600);
  const c = await page.evaluate(() => { const g = (s, p = 'color') => getComputedStyle(document.querySelector(s))[p]; return { titolo: g('.mo-ct-big'), etichetta: g('.mo-contact .mo-overline-h2'), lato: g('.mo-ct-side-title'), voce: g('.mo-ct-label'), campo: g('.mo-fld label'), input: g('.mo-fld input', 'backgroundColor') }; });
  check('Contatti su sfondo bianco con «Testi scuri» (anche col tema scuro): titolo, etichette, pulsanti e modulo scuri e leggibili', c.titolo === 'rgb(34, 58, 184)' && c.etichetta === 'rgb(37, 99, 235)' && c.lato === 'rgb(34, 58, 184)' && c.voce === 'rgb(34, 58, 184)' && c.campo === 'rgb(24, 35, 67)' && c.input === 'rgb(244, 245, 247)', JSON.stringify(c));
  await page.goto(URL + '?mo_tema=scuro', { waitUntil: 'load' });
  const d = await page.evaluate(() => [getComputedStyle(document.querySelector('.mo-ct-big')).color, getComputedStyle(document.querySelector('.mo-fld input')).backgroundColor]);
  check('Contatti di serie: restano blu con i testi chiari', d[0] === 'rgb(244, 245, 247)' && d[1] === 'rgb(24, 35, 67)', JSON.stringify(d));
  await ctx.close();
}

/* ---------------- 1.16.3: righe delle Domande frequenti chiare con «Testi chiari» ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL + 'servizi/siti-web/?mo_tema=chiaro', { waitUntil: 'load' });
  const fq = await page.evaluate(() => {
    const sec = document.querySelector('.mo-fq'); if (!sec) return null;
    const bg = sec.querySelector(':scope > .mo-bg--colore') || document.createElement('div');
    const prima = getComputedStyle(sec.querySelector('.mo-fq-item')).borderBottomColor;
    bg.className = 'mo-bg mo-bg--colore'; bg.setAttribute('data-testi', 'chiari'); bg.style.backgroundColor = '#2563eb';
    if (!bg.parentNode) sec.prepend(bg);
    const dopo = getComputedStyle(sec.querySelector('.mo-fq-item')).borderBottomColor;
    return { prima, dopo };
  });
  const chiara = (c) => { const n = (c.match(/[\d.]+/g) || []).map(Number); const v = /srgb/.test(c) ? n.slice(0, 3).map((x) => x * 255) : n.slice(0, 3); return v.every((x) => x > 200); };
  check('Domande frequenti: con «Testi chiari» le righe tra le domande sono chiare, sul fondo chiaro scure', fq && chiara(fq.dopo) && !chiara(fq.prima), JSON.stringify(fq));
  await page.close();
}

/* ---------------- 1.16.4: niente etichetta nelle intestazioni, barra gialla con il menu fisso, sottomenu ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL + 'servizi/siti-web/?mo_tema=chiaro', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const badge = await page.evaluate(() => !!document.querySelector('.mo-ph .mo-prj-badge'));
  check('Intestazione di pagina: niente etichetta sopra il titolo', !badge);
  const op0 = await page.evaluate(() => getComputedStyle(document.querySelector('.mo-progress')).opacity);
  await page.mouse.wheel(0, 40); await page.waitForTimeout(600);
  const op40 = await page.evaluate(() => ({ o: getComputedStyle(document.querySelector('.mo-progress')).opacity, s: document.documentElement.classList.contains('mo-scrolled') }));
  await page.mouse.wheel(0, 400); await page.waitForTimeout(900);
  const op1 = await page.evaluate(() => getComputedStyle(document.querySelector('.mo-progress')).opacity);
  check('Barra gialla di avanzamento: compare solo insieme al fondo del menu fisso', op0 === '0' && (op40.s || op40.o === '0') && op1 === '1', `${op0} · ${JSON.stringify(op40)} · ${op1}`);
  const voce = page.locator('.mo-nav-item:has(.mo-sub)').first();
  let sub = null;
  if (await voce.count()) {
    await voce.hover(); await page.waitForTimeout(400);
    const link = page.locator('.mo-nav-item:has(.mo-sub) .mo-sub a').nth(1);
    const prima = await link.evaluate((a) => getComputedStyle(a).color);
    await link.hover(); await page.waitForTimeout(400);
    sub = await link.evaluate((a, prima) => ({ prima, fondo: getComputedStyle(a).backgroundColor, testo: getComputedStyle(a).color, riquadro: getComputedStyle(a.closest('.mo-sub')).backgroundColor }), prima);
  }
  check('Sottomenu: al passaggio fondo del colore del testo e testo chiaro', sub && sub.fondo === sub.prima && sub.testo === sub.riquadro, JSON.stringify(sub));
  await page.close();
}

/* ---------------- 1.16.5: Punti di forza senza bordo sul blu, Come lavoro con la foto ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL + 'prova-passi-foto/?mo_tema=chiaro', { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const r = await page.evaluate(() => {
    const ombra = getComputedStyle(document.querySelector('.mo-pt .mo-pt-card')).boxShadow;
    const sec = document.querySelector('.mo-ps--foto'); if (!sec) return { ombra };
    sec.querySelectorAll('.mo-stagger > *').forEach((x) => { x.style.opacity = 1; x.style.transform = 'none'; });
    const b = (el) => el.getBoundingClientRect();
    const foto = b(sec.querySelector('.mo-ps-foto')), lista = b(sec.querySelector('.mo-ps-list')), testa = b(sec.querySelector('.mo-sec-head'));
    const it = [...sec.querySelectorAll('.mo-ps-item')].map((x) => Math.round(b(x).top));
    const senza = document.querySelector('#senza-foto .mo-ps-item:nth-child(4)');
    return { ombra, fotoSinistra: foto.right < lista.left, titoliSopra: testa.bottom <= foto.top, stessaAltezza: Math.abs(foto.height - lista.height) < 2,
      dueFile: it[0] === it[1] && it[2] === it[3] && it[2] > it[0], riquadro: getComputedStyle(sec.querySelector('.mo-ps-grid'), '::before').content !== 'none',
      senzaFotoInRiga: senza && Math.round(b(senza).top) === Math.round(b(document.querySelector('#senza-foto .mo-ps-item')).top) };
  });
  check('Punti di forza su sfondo blu: card senza bordo scuro', /^none$|rgba\(0, 0, 0, 0\)/.test(r.ombra), r.ombra);
  check('Come lavoro con la foto: titoli sopra, foto a sinistra alta quanto i passi, passi su due file e riquadro a righe', r.fotoSinistra && r.titoliSopra && r.stessaAltezza && r.dueFile && r.riquadro, JSON.stringify(r));
  check('Come lavoro senza foto: i passi restano in una riga', r.senzaFotoInRiga, JSON.stringify(r));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  const t = await page.evaluate(() => {
    const sec = document.querySelector('.mo-ps--foto'); const b = (el) => el.getBoundingClientRect();
    const it = [...sec.querySelectorAll('.mo-ps-item')].map((x) => Math.round(b(x).top));
    const im = sec.querySelector('.mo-ps-foto img');
    return { img: Math.round(b(im).height), statica: getComputedStyle(im).position === 'static', fotoSopra: b(sec.querySelector('.mo-ps-foto')).bottom <= b(sec.querySelector('.mo-ps-list')).top, unaColonna: it[1] > it[0], largo: document.documentElement.scrollWidth <= 390 };
  });
  check('Come lavoro con la foto sul telefono: foto sopra, passi in colonna, niente scorrimento di lato', t.fotoSopra && t.unaColonna && t.largo, JSON.stringify(t));
  check('Come lavoro sul telefono: la foto ha una sua altezza (non posizionata, così si vede anche su iPhone)', t.statica && t.img > 200, JSON.stringify(t));
  await page.goto(URL + '?mo_tema=chiaro', { waitUntil: 'load' });
  const bordi = await page.evaluate(() => ['.mo-gar-card', '.mo-si-card'].map((s) => getComputedStyle(document.querySelector(s)).boxShadow));
  check('Garanzie e «Non sai da dove partire?»: card con un leggero bordo colorato', bordi.every((x) => /inset/.test(x) && /0\.145098 0\.388235 0\.921569|37, 99, 235/.test(x)), bordi.join(' | '));
  await page.close();
}

/* ---------------- 1.16.11: pagina del progetto, Progetti senza filtri, Contatti, a capo, angoli di Come lavoro ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(URL + 'progetti/hotel-belvedere/?mo_tema=chiaro', { waitUntil: 'load' });
  const p = await page.evaluate(() => { const h = document.querySelector('.mo-prj-head'), back = h.querySelector('.mo-prj-back'), bs = getComputedStyle(back), schede = [...h.querySelectorAll('.mo-prj-block')];
    return { badge: !!h.querySelector('.mo-prj-badge'), tipo: !!h.querySelector('.mo-prj-tipo'), backFondo: bs.backgroundColor, backTesto: bs.color, backRaggio: parseFloat(bs.borderTopLeftRadius), schede: schede.length,
      fondi: schede.map((s) => getComputedStyle(s).backgroundColor), testi: schede.map((s) => getComputedStyle(s.querySelector('p')).color), sottoTitolo: schede.length && schede[0].getBoundingClientRect().top > h.querySelector('.mo-prj-title').getBoundingClientRect().bottom,
      prima: !!document.querySelector('.mo-prj-cover') && schede.length && schede[0].getBoundingClientRect().top < document.querySelector('.mo-prj-cover').getBoundingClientRect().top, inCorpo: !!document.querySelector('.mo-prj-body .mo-prj-blocks') }; });
  check('Pagina del progetto: pulsante «Tutti i progetti» bianco con scritta blu, niente etichetta e sottotitolo, 3 schede bianche sotto il titolo e prima delle immagini', !p.badge && !p.tipo && p.backFondo === 'rgb(255, 255, 255)' && p.backTesto === 'rgb(34, 58, 184)' && p.backRaggio >= 6 && p.schede === 3 && p.fondi.every((f) => f === 'rgb(255, 255, 255)') && p.testi.every((t) => t === 'rgb(34, 58, 184)') && p.sottoTitolo && p.prima && !p.inCorpo, JSON.stringify(p));
  await page.goto(URL + 'progetti/?mo_tema=chiaro', { waitUntil: 'load' });
  check('Pagina Progetti: niente filtri di serie', await page.evaluate(() => !document.querySelector('.mo-prjs-filter') && document.querySelectorAll('.mo-prjs-grid > *, .mo-prjs-card, [data-area]').length > 0));
  await page.goto(URL + 'contatti/?mo_tema=chiaro', { waitUntil: 'load' });
  const c = await page.evaluate(() => { const righe = [...document.querySelectorAll('.mo-ct-line-in')].map((r) => r.textContent); const f = document.querySelector('.mo-ct-img-wrap').getBoundingClientRect(), h = document.querySelector('.mo-ct-head').getBoundingClientRect(); const t = document.querySelector('.mo-ct-text'); return { righe, fotoH: Math.round(f.height), testiH: Math.round(h.height), righeTesto: Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)) }; });
  check('Contatti: titolo «Parliamo / del tuo / progetto.» su 3 righe, foto alta quanto titolo e testo, testo a capo dopo la virgola', c.righe.join('|') === 'Parliamo|del tuo|progetto.' && Math.abs(c.fotoH - c.testiH) < 4 && c.righeTesto === 2, JSON.stringify(c));
  await page.goto(URL + 'chi-sono/?mo_tema=chiaro', { waitUntil: 'load' });
  const t = await page.evaluate(() => [...document.querySelectorAll('.mo-ph-riga')].map((r) => Math.round(r.getBoundingClientRect().top)));
  check('Intestazione: ogni riga del titolo (Invio) va a capo', t.length === 2 && t[1] > t[0], JSON.stringify(t));
  await page.goto(URL + 'prova-passi-foto/?mo_tema=chiaro', { waitUntil: 'load' });
  const r = await page.evaluate(() => getComputedStyle(document.querySelector('.mo-ps-foto')).borderTopLeftRadius);
  check('Come lavoro: foto con gli angoli arrotondati (18 px come Cosa realizzo)', r === '18px', r);
  await page.close();
}

/* ---------------- 1.16.10: Contatti, «facoltativo» come l'etichetta e riquadri bianchi al 60% sui fondi chiari ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 880 } });
  await page.goto(URL + 'prova-contatti-azzurro/?mo_tema=chiaro', { waitUntil: 'load' });
  const r = await page.evaluate(() => [...document.querySelectorAll('.mo-contact')].map(c => ({ opt: getComputedStyle(c.querySelector('.mo-opt')).color, lab: getComputedStyle(c.querySelector('.mo-fld label')).color, box: getComputedStyle(c.querySelector('.mo-ct-item')).backgroundColor })));
  check('Contatti: «(facoltativo)» dello stesso colore di «Telefono», riquadri dei contatti bianchi al 60% con «Testi scuri», trasparenti sul fondo scuro', r.every(x => x.opt === x.lab) && r[0].box === 'rgba(255, 255, 255, 0.6)' && r[1].box === 'rgba(0, 0, 0, 0)', JSON.stringify(r));
  await page.close();
}

/* ---------------- 1.16.8: Cosa realizzo con la foto a maschera e il riquadro ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(URL + 'prova-elenco-foto/?mo_tema=chiaro', { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  const misura = () => page.evaluate(() => {
    const sec = document.querySelector('#cosa-realizzo'); const b = (el) => el.getBoundingClientRect();
    const media = sec.querySelector('.mo-el-media'), foto = sec.querySelector('.mo-el-foto'), riq = sec.querySelector('.mo-el-riquadro'), destra = sec.querySelector('.mo-el-destra');
    const cs = getComputedStyle(foto), rs = getComputedStyle(riq);
    const senza = document.querySelector('#senza-riquadro');
    return { maschera: /svg/.test(cs.webkitMaskImage || cs.maskImage), rientranza: /316(%20| )832V607/.test(cs.webkitMaskImage || cs.maskImage), img: Math.round(b(foto.querySelector('img')).height),
      riquadroInBasso: Math.abs(b(riq).bottom - b(media).bottom) < 1 && Math.abs(b(riq).left - b(media).left) < 1, fondo: rs.backgroundColor, testo: rs.color, titolo: riq.querySelector('strong')?.textContent,
      destra: b(destra).left >= b(media).right, sotto: b(destra).top >= b(media).bottom - 1,
      senzaRiquadro: !senza.querySelector('.mo-el-riquadro') && !/316(%20| )832V607/.test(getComputedStyle(senza.querySelector('.mo-el-foto')).webkitMaskImage || ''),
      senzaFoto: !document.querySelector('#senza-foto .mo-el-media') && !!document.querySelector('#senza-foto .mo-el-voci'), largo: document.documentElement.scrollWidth <= innerWidth };
  });
  const r = await misura();
  check('Cosa realizzo con la foto: foto a sinistra con la maschera e la rientranza, riquadro blu con testo chiaro in basso a sinistra', r.maschera && r.rientranza && r.img > 300 && r.riquadroInBasso && r.fondo === 'rgb(34, 58, 184)' && r.testo === 'rgb(244, 245, 247)' && r.titolo === '100%' && r.destra, JSON.stringify(r));
  check('Cosa realizzo: senza testi del riquadro la foto prende tutto lo spazio; senza foto la sezione resta come prima', r.senzaRiquadro && r.senzaFoto, JSON.stringify(r));
  const alt = await page.evaluate(() => { const s = document.querySelector('#cosa-realizzo'); const m = s.querySelector('.mo-el-media').getBoundingClientRect(), d = s.querySelector('.mo-el-destra').getBoundingClientRect(); return { h: Math.round(m.height), centri: Math.abs((m.top + m.height / 2) - (d.top + d.height / 2)) }; });
  check('Cosa realizzo: foto alta 550 px su computer, testi centrati in verticale rispetto alla foto (1.16.9)', alt.h === 550 && alt.centri < 2, JSON.stringify(alt));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  const t = await misura();
  check('Cosa realizzo con la foto sul telefono: foto sopra i testi, niente scorrimento di lato', t.sotto && t.img > 200 && t.largo && t.riquadroInBasso, JSON.stringify(t));
  await page.close();
}

/* ---------------- Foto per smartphone (1.13.0) ---------------- */
{
  const nomi = () => ({
    hero: document.querySelector('.mo-hs-slide img')?.currentSrc.split('/').pop(),
    cb: document.querySelector('.mo-cb-img img')?.currentSrc.split('/').pop(),
    sipario: document.querySelector('.mo-cb-sipario img')?.currentSrc.split('/').pop(),
    sfondo: (getComputedStyle(document.querySelector('.mo-cb > .mo-bg--foto')).backgroundImage.match(/([^/]+)"?\)$/) || [])[1],
    garanzie: (getComputedStyle(document.querySelector('#g2 > .mo-bg--foto, .mo-gar > .mo-bg--foto')).backgroundImage.match(/([^/]+)"?\)$/) || [])[1],
  });
  const pc = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await pc.goto(URL + 'prova-foto-telefono/', { waitUntil: 'load' });
  await pc.waitForTimeout(800);
  const a = await pc.evaluate(nomi);
  await pc.close();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const m = await ctx.newPage();
  await m.goto(URL + 'prova-foto-telefono/', { waitUntil: 'load' });
  await m.waitForTimeout(800);
  const b = await m.evaluate(nomi);
  await ctx.close();
  const tel = (x) => /contatti-lettore/.test(x || '');
  check('Foto per smartphone: sul computer hero, Chi sono, foto che si apre e sfondo usano quelle per computer', !tel(a.hero) && !tel(a.cb) && !tel(a.sipario) && !tel(a.sfondo), JSON.stringify(a));
  check('Foto per smartphone: sul telefono si vedono le versioni per smartphone (hero, Chi sono, foto che si apre, sfondo)', tel(b.hero) && tel(b.cb) && tel(b.sipario) && tel(b.sfondo), JSON.stringify(b));
  check('Foto per smartphone: senza versione per smartphone resta la foto per computer', !!b.garanzie && !tel(b.garanzie) && b.garanzie === a.garanzie, JSON.stringify([a.garanzie, b.garanzie]));
}

/* ---------------- 1.17.1: un Invio = un a capo, vecchio titolo di Chi sono su due righe, copertina del progetto senza ombra ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 800 } });
  await page.goto(URL + 'prova-a-capo/?mo_tema=chiaro&mo_effetti=0', { waitUntil: 'load' });
  const a = await page.evaluate(() => { const t = document.querySelector('.mo-iv-testo'), cs = getComputedStyle(t);
    return { righeTitolo: [...document.querySelectorAll('.mo-ph .mo-ph-riga')].map((x) => x.textContent), altezza: Math.round(t.getBoundingClientRect().height), riga: parseFloat(cs.lineHeight) }; });
  check('A capo: il vecchio titolo di Chi sono va su due righe; nel testo dell\u2019invito un Invio fa una sola riga in più', a.righeTitolo.join('|') === '25 anni di comunicazione,|un solo referente.' && Math.round(a.altezza / a.riga) === 2, JSON.stringify(a));
  await page.goto(URL + 'progetti/hotel-belvedere/?mo_tema=chiaro', { waitUntil: 'load' });
  const ombra = await page.evaluate(() => getComputedStyle(document.querySelector('.mo-prj-cover img')).boxShadow);
  check('Pagina del progetto: la prima foto (copertina) non ha l\u2019ombra', ombra === 'none', ombra);
  await page.close();
}

/* ---------------- 1.17.0: effetti nelle pagine (titoli a fuoco, foto a sipario, numeri che contano, simboli a puntini) ---------------- */
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 800 } });
  const errori = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(URL + 'servizi/siti-web/?mo_tema=chiaro', { waitUntil: 'load' });
  await page.waitForTimeout(2600);
  const s = await page.evaluate(() => { const cv = document.querySelector('.mo-ph-simbolo'), t = document.querySelector('.mo-ph .mo-prj-title');
    if (!cv) return { cv: false };
    const r = cv.getBoundingClientRect(), tr = t.getBoundingClientRect(), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let pieni = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 150) pieni++;
    return { cv: true, effetti: document.documentElement.classList.contains('mo-effetti'), nome: cv.dataset.simbolo, largo: Math.round(r.width), aDestra: r.left > tr.right, pieni, titoloNitido: getComputedStyle(t.querySelector('.mo-ph-riga')).filter }; });
  check('Effetti: nelle pagine dei servizi il simbolo a puntini si compone a destra del titolo', s.cv && s.effetti && s.nome === 'siti-web' && s.largo > 200 && s.aDestra && s.pieni > 2000 && (s.titoloNitido === 'none' || s.titoloNitido === 'blur(0px)'), JSON.stringify(s));
  const tutti = {};
  for (const nome of ['social', 'grafica', 'stampa', 'gestionali', 'formazione']) {
    await page.goto(URL + 'servizi/' + nome + '/?mo_tema=chiaro', { waitUntil: 'load' });
    tutti[nome] = await page.evaluate(() => document.querySelector('.mo-ph-simbolo')?.dataset.simbolo || '');
  }
  check('Effetti: ogni servizio ha il suo simbolo (automatico), le altre pagine no', Object.entries(tutti).every(([k, v]) => k === v) && await (async () => { await page.goto(URL + 'chi-sono/?mo_tema=chiaro', { waitUntil: 'load' }); return page.evaluate(() => !document.querySelector('.mo-ph-simbolo')); })(), JSON.stringify(tutti));
  // Numeri: partono da zero e arrivano al valore scritto
  const n0 = await page.evaluate(() => [...document.querySelectorAll('.mo-num-n')].map((x) => x.textContent));
  await page.evaluate(() => document.querySelector('.mo-num').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(2600);
  const n1 = await page.evaluate(() => [...document.querySelectorAll('.mo-num-n')].map((x) => x.textContent + '|' + x.getAttribute('aria-label')));
  check('Effetti: i numeri contano da zero fino al valore scritto (25+, 100+)', n0[0] !== '25+' && n0[1] !== '100+' && n1.includes('25+|25+') && n1.includes('100+|100+'), JSON.stringify({ n0, n1 }));
  // Titoli delle sezioni: sfocati prima di entrare, nitidi una volta dentro lo schermo
  const t = await page.evaluate(async () => { const el = [...document.querySelectorAll('.mo-sec-title')].find((x) => x.getBoundingClientRect().top > innerHeight * 1.3);
    const prima = getComputedStyle(el).filter;
    el.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 1500));
    return { prima, dopo: getComputedStyle(el).filter }; });
  check('Effetti: i titoli passano dallo sfocato al nitido scorrendo', /blur\((\d|1\d)/.test(t.prima) && !/blur\(([1-9])/.test(t.dopo), JSON.stringify(t));
  // Foto: si apre a sipario
  await page.goto(URL + 'prova-passi-foto/?mo_tema=chiaro', { waitUntil: 'load' });
  await page.waitForTimeout(600);
  const f = await page.evaluate(async () => { const box = document.querySelector('.mo-ps-foto'); const prima = getComputedStyle(box).clipPath;
    box.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 1800));
    const b = box.getBoundingClientRect(); return { prima, dopo: getComputedStyle(box).clipPath, h: Math.round(b.height) }; });
  check('Effetti: la foto di Come lavoro si apre dal centro verso i lati e poi resta intera', /inset\(0%? 50%/.test(f.prima) && /^(none|inset\(0(px|%)?\))$/.test(f.dopo.replace(/ 0(px|%)?/g, '')) && f.h > 300, JSON.stringify(f));
  // Spenti: ?mo_effetti=0 (come togliere la spunta in Impostazioni)
  await page.goto(URL + 'servizi/siti-web/?mo_tema=chiaro&mo_effetti=0', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const off = await page.evaluate(() => ({ cl: document.documentElement.classList.contains('mo-effetti'), simbolo: getComputedStyle(document.querySelector('.mo-ph-simbolo')).display }));
  await page.goto(URL + 'chi-sono/?mo_tema=chiaro&mo_effetti=0', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  off.num = await page.evaluate(() => [...document.querySelectorAll('.mo-num-n')].map((x) => x.textContent));
  check('Effetti: si spengono con l\u2019impostazione (niente simbolo, numeri fermi)', !off.cl && off.simbolo === 'none' && off.num.includes('25+'), JSON.stringify(off));
  check('Effetti: nessun errore nella pagina', errori.length === 0, errori.join(' | '));
  await page.close();
  // Riduci movimento: simbolo disegnato fermo, numeri gia scritti, niente sfocature
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, reducedMotion: 'reduce' });
  const pr = await ctx.newPage();
  await pr.goto(URL + 'servizi/siti-web/?mo_tema=chiaro', { waitUntil: 'load' });
  await pr.waitForTimeout(500);
  const r = await pr.evaluate(() => { const cv = document.querySelector('.mo-ph-simbolo'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let pieni = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 150) pieni++;
    const tit = [...document.querySelectorAll('.mo-sec-title')].pop(); return { pieni, filtro: getComputedStyle(tit).filter }; });
  await pr.goto(URL + 'chi-sono/?mo_tema=chiaro', { waitUntil: 'load' });
  await pr.waitForTimeout(400);
  r.num = await pr.evaluate(() => [...document.querySelectorAll('.mo-num-n')].map((x) => x.textContent));
  check('Effetti con «riduci movimento»: simbolo fermo e completo, numeri e titoli subito leggibili', r.pieni > 2000 && r.num.includes('25+') && r.filtro === 'none', JSON.stringify(r));
  await ctx.close();
  // Telefono: niente simbolo, niente scorrimento di lato
  const tel = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await tel.goto(URL + 'servizi/siti-web/?mo_tema=chiaro', { waitUntil: 'load' });
  await tel.waitForTimeout(1500);
  const m = await tel.evaluate(() => ({ simbolo: getComputedStyle(document.querySelector('.mo-ph-simbolo')).display, largo: document.documentElement.scrollWidth <= innerWidth, titolo: Math.round(document.querySelector('.mo-ph .mo-prj-title').getBoundingClientRect().width) }));
  check('Effetti sul telefono: niente simbolo, titolo largo come lo schermo, niente scorrimento di lato', m.simbolo === 'none' && m.largo && m.titolo > 300, JSON.stringify(m));
  await tel.close();
}

/* ---------------- Pannello clienti «Il tuo sito» (1.12.0) ---------------- */
{
  const P = URL + 'gestione/';
  const anon = await browser.newPage();
  const r = await anon.request.get(URL + 'wp-json/moveon-pannello/v1/stato');
  check('Pannello: senza accesso le API non rispondono', r.status() === 401 || r.status() === 403, String(r.status()));
  await anon.close();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errori = []; page.on('pageerror', (e) => { if (!/Transition was aborted/.test(e.message)) errori.push(e.message); });
  // Password sbagliate: dopo la terza avvisa quanti tentativi restano (il blocco vero si controlla in PHP; l'accesso giusto qui sotto azzera il conto)
  const msgErr = [];
  for (let k = 1; k <= 3; k++) {
    await page.goto(P + '?per=dentista-demo');
    await page.fill('input[name=password]', 'sbagliata-' + k);
    await Promise.all([page.waitForNavigation(), page.click('button[type=submit]')]);
    msgErr.push(await page.evaluate(() => document.querySelector('.mp-accesso-card')?.innerText || ''));
  }
  check('Accesso: con la password sbagliata avvisa prima del blocco (ancora 2 tentativi)', /non corretti/.test(msgErr[0]) && !/tentativ/.test(msgErr[0]) && /ancora 2 tentativi/.test(msgErr[2]), msgErr[2].slice(0, 160));
  await page.goto(P + '?per=dentista-demo');
  const marchio = await page.evaluate(() => ({ titolo: document.querySelector('.mp-accesso h1')?.textContent, utente: document.querySelector('input[name=utente]')?.value }));
  check('Pannello: accesso con il marchio del cliente', marchio.titolo === 'Studio Dentistico Luce' && marchio.utente === 'dentista-demo', JSON.stringify(marchio));
  await page.fill('input[name=password]', 'demo-prova-1');
  await Promise.all([page.waitForNavigation(), page.click('button[type=submit]')]);
  await page.waitForSelector('.mp-ciao', { timeout: 15000 });
  const wpadmin = await page.evaluate(() => !!document.getElementById('wpadminbar'));
  await page.goto(URL + 'wp-admin/');
  const dopoAdmin = new globalThis.URL(page.url()).pathname;
  check('Pannello: il cliente non vede WordPress (niente barra, la bacheca lo riporta al pannello)', !wpadmin && /\/gestione\/?$/.test(dopoAdmin), dopoAdmin);
  await page.goto(P + '#/sito');
  await page.waitForSelector('.mp-sezioni a');
  const voci = await page.$$eval('.mp-sezioni a', (a) => a.length);
  const i = await page.$$eval('.mp-sezioni a', (as) => as.findIndex((a) => /Recensioni/.test(a.textContent)));
  await page.click(`.mp-sezioni li:nth-child(${i + 1}) a`);
  await page.waitForSelector('.mp-campi');
  const nuovo = 'Prova dal pannello ' + Date.now();
  await page.fill('.mp-campi [data-k="titolo"]', nuovo);
  await page.click('[data-azione="salva"]');
  await page.waitForSelector('.mp-toast-ok', { timeout: 10000 });
  await page.waitForTimeout(500);
  const pub = await (await ctx.newPage()).goto(URL + 'demo-studio-dentistico/');
  const html = await pub.text();
  check('Pannello: si modifica una sezione e il sito si aggiorna', voci >= 8 && html.includes(nuovo), `${voci} sezioni`);
  // Annulla l'ultima modifica
  await page.click('.mp-indietro');
  await page.waitForSelector('[data-azione="annulla-pagina"]');
  await page.click('[data-azione="annulla-pagina"]');
  await page.click('.mp-dialogo [data-r="1"]');
  await page.waitForSelector('.mp-toast-ok');
  const html2 = await (await (await ctx.newPage()).goto(URL + 'demo-studio-dentistico/')).text();
  check('Pannello: «Annulla l’ultima modifica» rimette il testo di prima', !html2.includes(nuovo));
  await page.goto(P + '#/richieste');
  await page.waitForSelector('.mp-ric');
  const ric = await page.$$eval('.mp-ric', (x) => x.length);
  // Uscendo, la pagina di accesso resta quella dello studio; anche aprendo /gestione/ senza niente
  await page.goto(P + '#/');
  await page.waitForSelector('.mp-esci');
  await Promise.all([page.waitForNavigation(), page.click('.mp-side .mp-esci')]);
  const fuori = await page.evaluate(() => document.querySelector('.mp-accesso h1')?.textContent);
  await page.goto(P);
  const fuori2 = await page.evaluate(() => document.querySelector('.mp-accesso h1')?.textContent);
  const nuovo2 = await browser.newPage();
  await nuovo2.goto(P);
  const fuori3 = await nuovo2.evaluate(() => ({ h1: document.querySelector('.mp-accesso h1')?.textContent, utente: document.querySelector('input[name=utente]')?.value }));
  await nuovo2.close();
  check('Pannello: dopo «Esci» e aprendo /gestione/ la pagina di accesso ha sempre il marchio dello studio', fuori === 'Studio Dentistico Luce' && fuori2 === 'Studio Dentistico Luce' && fuori3.h1 === 'Studio Dentistico Luce' && fuori3.utente === '', JSON.stringify({ fuori, fuori2, fuori3 }));
  check('Pannello: richieste di esempio, nessun errore', ric >= 3 && errori.length === 0, JSON.stringify({ ric, errori }));
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} controlli superati`);
process.exit(failed.length ? 1 : 0);
