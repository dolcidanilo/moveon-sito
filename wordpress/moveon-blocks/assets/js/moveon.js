(function () {
'use strict';
/*
 * Animazioni e comportamenti del sito, portati dal prototipo approvato (moveon-prototipo-motion.html).
 *
 * Versione per WordPress (plugin MoveOn Blocks). Tutte le classi hanno il prefisso "mo-".
 * Differenze rispetto al prototipo, tutte per rendere i contenuti modificabili:
 * - ogni blocco si inizializza solo se è presente nella pagina, nell'ordine in cui compare
 *   (così le sezioni bloccate con "pin" vengono create dall'alto in basso anche se i blocchi
 *   vengono riordinati, e le animazioni sotto di esse calcolano le posizioni giuste);
 * - ogni animazione cerca solo gli elementi dentro il proprio blocco;
 * - le animazioni delle illustrazioni dei Servizi seguono l'illustrazione scelta, non la posizione;
 * - posizioni dei lavori "sul tavolo" calcolate per qualsiasi numero di progetti;
 * - il nastro di parole si ferma quando è fuori dallo schermo (meno lavoro per il telefono).
 */
/* Librerie caricate dal plugin come file separati (assets/js/vendor) */
const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const Lenis = window.Lenis;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
// Colori principali del sito (MoveOn → Colori): letti dalle variabili --mo-c1 … --mo-c10
const colore = (n, riserva) => (getComputedStyle(document.documentElement).getPropertyValue('--mo-c' + n).trim() || riserva);
// Un colore #rrggbb un po' più scuro (f = quanto resta: 0.84 = 16% più scuro)
const scurisci = (hex, f) => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  return m ? '#' + m.slice(1).map((x) => Math.round(parseInt(x, 16) * f).toString(16).padStart(2, '0')).join('') : hex;
};

function initSite() {
  if (window.__moSiteStarted || !gsap || !ScrollTrigger) return;
  window.__moSiteStarted = true;

  const d = document.documentElement;
  // Dentro l'editor di WPBakery le animazioni pesanti restano spente: si modifica la pagina comodamente
  const editor = d.classList.contains('vc_editor') || document.body.classList.contains('vc_editor') || /[?&]vc_editable=true/.test(location.search) || !!window.vc_iframe;
  const reduce = editor || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const data = {};
  const fine = window.matchMedia('(pointer: fine)').matches;
  const mobileQ = window.matchMedia('(max-width: 767px)');
  const G = gsap;
  const ST = ScrollTrigger;
  G.registerPlugin(ST);
  let lenis = null;
  let heroPlay = null;

  /* ---------- Menu mobile ---------- */
  const menuBtn = $('.mo-menu-btn');
  const menu = document.getElementById('mo-mobile-menu');
  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
    d.classList.toggle('mo-menu-open', open);
    if (open) {
      menu.hidden = false;
      if (lenis) lenis.stop();
      if (!reduce) {
        G.fromTo(menu, { clipPath: 'circle(0% at 100% 0%)' }, { clipPath: 'circle(150% at 100% 0%)', duration: 0.7, ease: 'power3.inOut' });
        G.fromTo($$('.mo-mm-item', menu), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.07, delay: 0.2, ease: 'power3.out' });
      }
    } else {
      if (lenis) lenis.start();
      if (!reduce) G.to(menu, { clipPath: 'circle(0% at 100% 0%)', duration: 0.5, ease: 'power3.inOut', onComplete: () => { menu.hidden = true; } });
      else menu.hidden = true;
    }
  }
  if (menuBtn) menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  // Frecce avanti/indietro del browser: la pagina ripresa dalla memoria si riapriva con il menu aperto
  // (e la foto del progetto, nel passaggio animato, gli passava sopra). Il menu si chiude subito, senza animazione.
  function chiudiMenuSubito() {
    if (!menuBtn || !menu || !d.classList.contains('mo-menu-open')) return;
    G.killTweensOf(menu);
    G.killTweensOf($$('.mo-mm-item', menu));
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Apri il menu');
    d.classList.remove('mo-menu-open');
    menu.style.clipPath = '';
    menu.hidden = true;
    if (lenis) lenis.start();
  }
  window.addEventListener('pageshow', (e) => { if (e.persisted) chiudiMenuSubito(); });
  window.addEventListener('pagereveal', () => chiudiMenuSubito());

  /* ---------- Ancore ---------- */
  const headerH = () => ($('.mo-site-header')?.offsetHeight ?? 0);
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id.length < 2) return;
      const t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      if (d.classList.contains('mo-menu-open')) setMenu(false);
      if (lenis) {
        if (id === '#top') lenis.scrollTo(0, { duration: 1.4 });
        // Lenis toglie già lo spazio dell'header (scroll-padding-top del CSS): qui si corregge solo la differenza.
        // Le sezioni bloccate (pin) partono a filo dello schermo: lo spazio dell'header si ridà indietro.
        else {
          const pad = parseFloat(getComputedStyle(d).scrollPaddingTop) || 0;
          const pin = t.hasAttribute('data-mo-pin') && (t.getAttribute('data-mo-pin') !== 'h' || d.classList.contains('mo-h-scroll'));
          lenis.scrollTo(t, { offset: pin ? pad : pad - headerH(), duration: 1.4 });
        }
      } else {
        t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      }
      if (id === '#main') t.setAttribute('tabindex', '-1');
    });
  });

  /* ---------- Scroll fluido ---------- */
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    window.moLenis = lenis; // serve anche fuori da initSite (es. conferma del modulo)
    lenis.on('scroll', ST.update);
    G.ticker.add((t) => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  }

  /* Header: sfondo semplicemente oltre 80 px di scroll (bug risolto: non legato a una zona di scroll). */
  const setScrolled = () => d.classList.toggle('mo-scrolled', (window.scrollY || d.scrollTop) > 80);
  window.addEventListener('scroll', setScrolled, { passive: true });
  setScrolled();
  if ($('.mo-progress')) G.to('.mo-progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  const env = { G, ST, reduce, fine, mobileQ, d, data, setMenu, getLenis: () => lenis, setHeroPlay: (f) => { heroPlay = f; } };

  /* ---------- Blocchi, nell'ordine in cui compaiono nella pagina ---------- */
  const INIT = { hero: initHero, nastro: initNastro, chiSiamo: initChiSiamo, pausa: initPausa, servizi: initServizi, carosello: initCarosello, garanzie: initGaranzie, contatti: initContatti, progetto: initProgetto, progetti: initProgetti, situazioni: initSituazioni, 'chi-breve': initChiBreve };
  $$('[data-mo-block]').forEach((sec) => {
    const fn = INIT[sec.getAttribute('data-mo-block')];
    if (fn) fn(sec, env);
  });

  /* Voce di menu attiva */
  $$('.mo-nav a[data-nav]').forEach((link) => {
    const target = document.getElementById(link.getAttribute('data-nav'));
    if (target) ST.create({ trigger: target, start: 'top center', end: 'bottom center', onToggle: (s) => link.classList.toggle('mo-is-active', s.isActive) });
  });

  /* Caricamento iniziale (breve), poi l'intro della hero */
  if (d.classList.contains('mo-is-loading')) {
    G.timeline({ onComplete: () => d.classList.remove('mo-is-loading') })
      // Stessa coreografia del prototipo, più rapida: al massimo un secondo (documento di consegna).
      .fromTo('.mo-loader-grid i', { scale: 0 }, { scale: 1, duration: 0.2, stagger: 0.04, ease: 'back.out(2)' })
      .to('.mo-loader-grid', { rotation: 90, duration: 0.25, ease: 'power2.inOut' })
      .add(() => { if (heroPlay) heroPlay(); })
      .to('.mo-loader', { yPercent: -100, duration: 0.42, ease: 'power4.inOut' }, '<');
  } else if (heroPlay) {
    heroPlay();
  }

  sezioniAperte();
  sfondoScorre(ST, editor);
  videoSfondi(reduce);
  if (d.classList.contains('mo-effetti')) initEffetti(env);
  initGeneric(env);
  initPointer(env);

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ST.refresh());
  window.addEventListener('load', () => ST.refresh());
}

/* =================== HERO =================== */
function initHero(sec, { G, reduce, setHeroPlay }) {
  initHeroSlide(sec, { G, reduce, setHeroPlay });
}

/* =================== HERO A IMMAGINI =================== */
// Ogni settore ha la sua foto. Il passaggio da una all'altra avviene «pixel dopo pixel»: la foto nuova
// si compone a tessere quadrate, ogni volta con un disegno diverso. La foto ferma si avvicina lentamente.
const HS_DISEGNI = ['random', 'center', 'edges', 'start', 'end'];
function initHeroSlide(sec, { G, reduce, setHeroPlay }) {
  const slides = $$('.mo-hs-slide', sec);
  const dots = $$('.mo-hs-dot', sec);
  const tilesBox = $('.mo-hs-tiles', sec);
  const pausaBtn = $('.mo-hs-pausa', sec);
  const words = $$('.mo-hw-in', sec);
  const hl = $$('.mo-hl-path', sec);
  const fade = $$('.mo-hero-sub, .mo-hero-actions, .mo-hs-nav', sec);
  const durata = parseFloat(sec.getAttribute('data-durata')) || 6;
  const effetto = sec.getAttribute('data-transizione') || 'cubi';
  const n = slides.length;
  let cur = 0, busy = false, giro = null, inPausa = false, visibile = true, disegno = 0;
  const imgOf = (k) => $('img', slides[k]);

  // Prima che l'immagine sia caricata non si può calcolare come «coprire» lo schermo
  function pronta(img, fn) {
    if (img.complete && img.naturalWidth) { fn(); return; }
    let fatto = false;
    const via = () => { if (!fatto) { fatto = true; fn(); } };
    img.addEventListener('load', via, { once: true });
    img.addEventListener('error', via, { once: true });
    setTimeout(via, 2500);
  }

  // Tessere con la foto: ognuna mostra il suo pezzo, così insieme ricompongono l'immagine «a tutto schermo»
  function tessere(k, colonne) {
    const img = imgOf(k);
    const W = sec.clientWidth, H = sec.clientHeight;
    const cols = colonne || (window.innerWidth < 768 ? 6 : 12);
    const lato = Math.ceil(W / cols);
    const rows = colonne === 1 ? 1 : Math.ceil(H / lato);
    const iw = img.naturalWidth || 1920, ih = img.naturalHeight || 1080;
    const sc = Math.max(W / iw, H / ih);
    const dw = iw * sc, dh = ih * sc;
    const [px, py] = (slides[k].getAttribute('data-pos') || '50% 50%').split(/\s+/).map((v) => (parseFloat(v) || 50) / 100);
    const ox = (W - dw) * px, oy = (H - dh) * py;
    const src = (img.currentSrc || img.src).replace(/"/g, '%22');
    tilesBox.textContent = '';
    const out = [];
    const frag = document.createDocumentFragment();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const t = document.createElement('i');
        const w = colonne === 1 ? W : lato, h = colonne === 1 ? H : lato;
        t.className = 'mo-hs-tile';
        t.style.cssText = `left:${c * lato}px;top:${r * lato}px;width:${w + 1}px;height:${h + 1}px;background-image:url("${src}");background-size:${dw}px ${dh}px;background-position:${ox - c * lato}px ${oy - r * lato}px`;
        frag.appendChild(t);
        out.push(t);
      }
    }
    tilesBox.appendChild(frag);
    return { tiles: out, cols, rows };
  }

  // Foto già decodificate prima di un passaggio: altrimenti il browser lo fa a metà animazione (scatto)
  const decodifica = (ks) => Promise.all(ks.map((i) => { const im = imgOf(i); return im && im.decode ? im.decode().catch(() => {}) : null; }));

  // Dove cade la foto k quando «copre» la hero: serve per ritagliarne i pezzi (cubi, portale)
  function geo(k) {
    const img = imgOf(k);
    const W = sec.clientWidth, H = sec.clientHeight;
    const iw = img.naturalWidth || 1920, ih = img.naturalHeight || 1080;
    const sc = Math.max(W / iw, H / ih);
    const dw = iw * sc, dh = ih * sc;
    const [px, py] = (slides[k].getAttribute('data-pos') || '50% 50%').split(/\s+/).map((v) => (parseFloat(v) || 50) / 100);
    return { W, H, dw, dh, ox: (W - dw) * px, oy: (H - dh) * py, src: (img.currentSrc || img.src).replace(/"/g, '%22') };
  }
  const pezzo = (g, x) => (g ? `background-image:url("${g.src}");background-size:${g.dw}px ${g.dh}px;background-position:${g.ox - x}px ${g.oy}px` : 'background:var(--mo-navy)');

  // CUBI 3D: la hero si divide in colonne-cubo che ruotano di un quarto di giro, a onda; sulla faccia
  // che arriva c'è la foto nuova, quella che se ne va si scurisce come girando via dalla luce.
  let verso = 0;
  function cubi(k, primo, fine) {
    const nuova = geo(k), vecchia = primo ? null : geo(cur);
    const cols = window.innerWidth < 768 ? 5 : 9;
    const w = Math.ceil(nuova.W / cols);
    tilesBox.textContent = '';
    tilesBox.classList.add('mo-hs-3d');
    const colonne = [], facceVia = [], ombreVia = [], ombreArrivo = [];
    for (let c = 0; c < cols; c++) {
      const col = document.createElement('div');
      col.className = 'mo-hs-cubo';
      col.style.cssText = `left:${c * w}px;width:${w + 1}px`;
      col.innerHTML = `<i class="mo-hs-faccia" style='${pezzo(vecchia, c * w)}'><b class="mo-hs-ombra"></b></i><i class="mo-hs-faccia mo-hs-faccia--lato" style='${pezzo(nuova, c * w)}'><b class="mo-hs-ombra"></b></i>`;
      tilesBox.appendChild(col);
      colonne.push(col);
      facceVia.push(col.firstChild);
      ombreVia.push(col.firstChild.firstChild);
      ombreArrivo.push(col.lastChild.firstChild);
    }
    const from = ['start', 'end', 'center', 'edges'][verso++ % 4];
    // Onda compatta: tutte le colonne partono entro 0,35 s, così nessuna sembra ferma mentre le altre girano
    const stagger = { amount: 0.35, from };
    G.set(colonne, { transformOrigin: `50% 50% ${-w / 2}px`, rotationY: 0, z: 0 });
    G.set(ombreArrivo, { opacity: 0.65 });
    const tl = G.timeline({ paused: true, onComplete: fine });
    tl.to(colonne, { rotationY: -90, duration: 1.1, ease: 'power2.inOut', stagger }, 0)
      .to(colonne, { keyframes: { z: [0, -w * 0.9, 0], ease: 'sine.inOut' }, duration: 1.1, stagger }, 0)
      .to(ombreVia, { opacity: 0.35, duration: 1.1, ease: 'power2.in', stagger }, 0)
      .to(ombreArrivo, { opacity: 0, duration: 1.1, ease: 'power2.out', stagger }, 0)
      // Nella seconda metà del giro la faccia vecchia svanisce: niente strisce scure o vecchie a fine passaggio
      .to(facceVia, { opacity: 0, duration: 0.55, ease: 'power1.in', stagger }, 0.55);
    // Sotto le colonne c'è già la foto nuova: gli spiragli tra un cubo e l'altro mostrano lei, non la vecchia,
    // e quando le colonne spariscono non cambia niente (prima la fine sembrava uno scatto)
    const sotto = () => { slides.forEach((s, i) => s.classList.toggle('mo-is-on', i === k)); G.set(imgOf(k), { scale: 1 }); };
    // Riscaldamento: per un attimo, quasi invisibili, tutte le colonne a metà giro, così il browser prepara
    // subito entrambe le facce di ogni colonna (prima le ultime si preparavano a animazione in corso: scatto)
    tilesBox.style.opacity = '0.01';
    G.set(colonne, { rotationY: -45 });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      G.set(colonne, { rotationY: 0 });
      tilesBox.style.opacity = '';
      requestAnimationFrame(() => { sotto(); tl.play(); });
    }));
  }

  // PORTALE: la foto nuova si apre da una finestra al centro, con una cornice gialla che si allarga,
  // mentre la foto vecchia ti viene incontro (si ingrandisce) e la nuova si «posa» rimpicciolendo.
  function portale(k, primo, fine) {
    const g = geo(k);
    tilesBox.textContent = '';
    tilesBox.classList.remove('mo-hs-3d');
    const box = document.createElement('div');
    box.className = 'mo-hs-portale';
    box.innerHTML = `<i style='${pezzo(g, 0)}'></i>`;
    const cornice = document.createElement('div');
    cornice.className = 'mo-hs-cornice';
    tilesBox.append(box, cornice);
    const da = window.innerWidth < 768 ? { x: 30, y: 38 } : { x: 38, y: 34 };
    const stato = { x: da.x, y: da.y, r: 28 };
    const disegna = () => {
      box.style.clipPath = `inset(${stato.y}% ${stato.x}% ${stato.y}% ${stato.x}% round ${stato.r}px)`;
      cornice.style.inset = `${stato.y}% ${stato.x}%`;
      cornice.style.borderRadius = stato.r + 'px';
    };
    disegna();
    const tl = G.timeline({ onComplete: fine });
    tl.fromTo(cornice, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out' }, 0)
      .fromTo(box, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.1)
      .to(stato, { x: 0, y: 0, r: 0, duration: 1.35, ease: 'expo.inOut', onUpdate: disegna }, 0.25)
      .fromTo(box.firstChild, { scale: 1.35 }, { scale: 1, duration: 1.6, ease: 'expo.inOut' }, 0.1)
      .to(cornice, { opacity: 0, duration: 0.35, ease: 'power1.in' }, 1.3);
    if (!primo) tl.to(imgOf(cur), { scale: 1.3, duration: 1.6, ease: 'expo.inOut', overwrite: true }, 0.1);
  }

  // Il passaggio scelto nel pannello (vale anche per l'entrata della prima foto)
  function passa(k, primo, fine) {
    if (effetto === 'cubi') { cubi(k, primo, fine); return; }
    if (effetto === 'portale') { portale(k, primo, fine); return; }
    tilesBox.classList.remove('mo-hs-3d');
    if (effetto === 'dissolvenza') {
      const { tiles } = tessere(k, 1);
      G.fromTo(tiles, { opacity: 0 }, { opacity: 1, duration: primo ? 1.2 : 1.1, ease: 'power2.inOut', onComplete: fine });
      return;
    }
    const { tiles, cols, rows } = tessere(k);
    const from = primo ? 'random' : HS_DISEGNI[disegno++ % HS_DISEGNI.length];
    G.fromTo(tiles,
      { scale: 0, opacity: 0, rotation: () => G.utils.random(primo ? -35 : -28, primo ? 35 : 28), borderRadius: '30%' },
      { scale: 1, opacity: 1, rotation: 0, borderRadius: '0%', duration: primo ? 0.8 : 0.75, ease: 'power3.out', stagger: { grid: [rows, cols], from, amount: primo ? 1.2 : 1.05 }, onComplete: fine });
  }

  // La foto ferma si avvicina lentamente (molto meno di quanto si nota)
  function respiro(k) {
    if (reduce) return;
    G.fromTo(imgOf(k), { scale: 1 }, { scale: 1.07, duration: durata + 2, ease: 'none', overwrite: true });
  }
  function segna(k) {
    dots.forEach((d, i) => { d.classList.toggle('mo-is-on', i === k); G.set($('.mo-hs-bar b', d), { scaleX: 0 }); });
  }
  function avanza() {
    if (giro) giro.kill();
    giro = null;
    if (n < 2 || reduce || inPausa) return;
    const bar = dots[cur] && $('.mo-hs-bar b', dots[cur]);
    giro = G.fromTo(bar || {}, { scaleX: 0 }, { scaleX: 1, duration: durata, ease: 'none', onComplete: () => vai((cur + 1) % n) });
    if (!visibile) giro.pause();
  }
  function mostra(k) {
    slides.forEach((s, i) => s.classList.toggle('mo-is-on', i === k));
    G.set(imgOf(k), { scale: 1 });
    tilesBox.textContent = '';
    tilesBox.style.opacity = '';
    cur = k;
    busy = false;
    respiro(k);
    avanza();
  }
  function vai(k) {
    if (busy || k === cur || n < 2) return;
    busy = true;
    if (giro) { giro.kill(); giro = null; }
    segna(k);
    pronta(imgOf(k), () => {
      if (reduce) { mostra(k); return; }
      pronta(imgOf(cur), () => decodifica([k, cur]).then(() => passa(k, false, () => mostra(k))));
    });
  }

  dots.forEach((d, i) => d.addEventListener('click', () => vai(i)));
  if (pausaBtn) pausaBtn.addEventListener('click', () => {
    inPausa = !inPausa;
    pausaBtn.setAttribute('aria-pressed', inPausa ? 'true' : 'false');
    pausaBtn.setAttribute('aria-label', inPausa ? 'Riprendi lo scorrimento delle immagini' : 'Ferma lo scorrimento delle immagini');
    if (inPausa) { if (giro) giro.pause(); } else if (giro) giro.resume(); else avanza();
  });
  // Fuori dallo schermo le immagini non scorrono
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((e) => {
      visibile = e[0].isIntersecting;
      if (giro) { if (visibile && !inPausa) giro.resume(); else giro.pause(); }
    }).observe(sec);
  }
  // Le immagini successive si caricano subito dopo la prima
  slides.slice(1).forEach((s) => { const i = $('img', s); if (i) i.loading = 'eager'; });

  // Entrata: la prima foto si compone pixel dopo pixel, poi il titolo parola per parola
  const intro = G.timeline({ paused: true });
  if (!reduce) {
    G.set(words, { yPercent: 115 });
    if (hl.length) G.set(hl, { strokeDasharray: 1, strokeDashoffset: 1 });
    G.set(fade, { y: 24, opacity: 0 });
    slides[0].classList.remove('mo-is-on');
    busy = true; // fino alla fine dell'entrata i clic sui settori aspettano
    intro
      .add(() => {
        pronta(imgOf(0), () => decodifica([0]).then(() => passa(0, true, () => mostra(0))));
      }, 0)
      .to(words, { yPercent: 0, duration: 1, ease: 'power4.out', stagger: 0.1 }, 0.35)
      .to(fade, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.12 }, 1.05);
    if (hl.length) intro.to(hl, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, 1.15);
    setHeroPlay(() => intro.play());
  } else {
    setHeroPlay(() => {});
    mostra(0);
  }
  if (reduce) return;

  // Scorrendo, il testo sale un po' più veloce delle foto (profondità)
  const st = { trigger: sec, start: 'top top', end: 'bottom top', scrub: 0.6 };
  G.to($('.mo-hero-copy', sec), { y: -90, ease: 'none', scrollTrigger: st });
  G.to($('.mo-hs', sec), { yPercent: 12, ease: 'none', scrollTrigger: st });
}

/* =================== NASTRO PAROLE CHIAVE =================== */
function initNastro(sec, { G, ST, reduce }) {
  if (reduce) return;
  const tracks = $$('.mo-mq-track', sec);
  const rows = tracks.map((t, i) => ({ el: t, dir: i % 2 ? 1 : -1, x: 0, w: 0 }));
  // Rimisura conservando il punto del giro (bug risolto su mobile: prima il nastro ripartiva da capo
  // ogni volta che la barra dell'indirizzo compariva o spariva, perché il browser lo segnala come "resize").
  const measure = () => rows.forEach((r) => {
    const w = r.el.scrollWidth / 3;
    if (!w) return;
    r.x = r.w ? (r.x / r.w) * w : r.dir > 0 ? -w : 0;
    r.w = w;
  });
  measure();
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastW) return; // cambia solo l'altezza (barra del browser): niente da rimisurare
    lastW = window.innerWidth;
    measure();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  let vel = 0;
  let visible = true;
  ST.create({ start: 0, end: 'max', onUpdate: (s) => { vel = s.getVelocity(); } });
  if ('IntersectionObserver' in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(sec);
  G.ticker.add(() => {
    // Passo legato al tempo, non ai fotogrammi: stessa velocità a 60 e a 120 Hz.
    const k = Math.min(G.ticker.deltaRatio(60), 4);
    const boost = 1 + Math.min(Math.abs(vel) / 250, 10);
    const skew = G.utils.clamp(-10, 10, vel / -220);
    vel *= Math.pow(0.92, k);
    rows.forEach((r) => {
      r.x += r.dir * 0.7 * boost * k;
      if (r.x <= -r.w) r.x += r.w;
      if (r.x >= 0 && r.dir > 0) r.x -= r.w;
      if (visible) G.set(r.el, { x: r.x, skewX: skew });
    });
  });
}

/* =================== CHI SIAMO =================== */
function initChiSiamo(sec, { G, reduce }) {
  if (reduce) return;
  $$('.mo-js-words', sec).forEach((el) => wordsOnScroll(el, G));
  const top = $('.mo-about-top', sec);
  G.fromTo($('.mo-big25 .mo-fl', sec), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: top, start: 'top 85%', end: 'bottom 45%', scrub: true } });
  G.from($('.mo-about-headline', sec), { y: 60, opacity: 0, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: top, start: 'top 75%' } });

  // "Dall'idea al prodotto finito": l'animazione segue l'illustrazione stessa (bug risolto su mobile)
  const art = $('.mo-idea-art', sec);
  const line = $('.mo-idea-line i', sec);
  if (art) {
    const tl = G.timeline({ scrollTrigger: { trigger: art, start: 'top 85%', end: 'bottom 35%', scrub: 0.8 } });
    if ($('.mo-box-svg', art)) {
      const draw = $$('.mo-bx-draw', art);
      G.set(draw, { strokeDasharray: 1, strokeDashoffset: 1 });
      tl.fromTo($$('.mo-bx-guide', art), { opacity: 0 }, { opacity: 0.6, duration: 0.4 }, 0)
        .to(draw, { strokeDashoffset: 0, duration: 1, stagger: 0.15 }, 0)
        .fromTo($$('.mo-bx-face', art), { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.12 }, 1.1)
        .fromTo($('.mo-bx-label', art), { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.5 }, 1.6)
        .to($$('.mo-bx-guide', art), { opacity: 0, duration: 0.4 }, 1.6);
    } else {
      tl.fromTo($('.mo-idea-img', art), { opacity: 0, scale: 0.9, y: 40 }, { opacity: 1, scale: 1, y: 0, duration: 1.4 }, 0);
    }
    if (line) tl.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 2.1, ease: 'none' }, 0);
  }

  // Card dei motivi che si impilano
  const reasons = $$('.mo-reason', sec);
  reasons.forEach((card, i) => {
    if (i === reasons.length - 1) return;
    const next = reasons[i + 1];
    G.to(card, {
      scale: 0.93,
      ease: 'none',
      scrollTrigger: { trigger: next, start: 'top bottom', end: () => `top ${parseFloat(getComputedStyle(next).top) || 120}px`, scrub: true, invalidateOnRefresh: true },
    });
  });
}

/* =================== PAUSA EMOZIONALE =================== */
function initPausa(sec, { G, reduce }) {
  const cv = $('.mo-emo-canvas', sec);
  if (cv && cv.getContext) emoCanvas(cv, reduce);
  if (reduce) return;
  const fx = sec.getAttribute('data-fx') || '50';
  const fy = sec.getAttribute('data-fy') || '30';
  // La foto si apre mentre la sezione sale: comincia appena compare dal basso e finisce quando è al centro dello schermo
  // (nessun blocco dello scorrimento). La frase entra quando l'apertura è completa.
  G.timeline({ scrollTrigger: { trigger: sec, start: 'top bottom', end: 'center center', scrub: 0.6 } })
    .fromTo($('.mo-emo-frame', sec), { clipPath: `circle(16% at ${fx}% ${fy}%)` }, { clipPath: 'circle(80% at 50% 50%)', ease: 'none', duration: 1 }, 0)
    .fromTo($('.mo-emo-img', sec), { scale: 1.35, transformOrigin: `${fx}% ${fy}%` }, { scale: 1, transformOrigin: `${fx}% ${fy}%`, ease: 'none', duration: 1 }, 0)
    .fromTo($('.mo-emo-veil', sec), { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.35 }, 0.65);
  G.fromTo($$('.mo-emo-line span', sec), { yPercent: 110 }, {
    yPercent: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out',
    scrollTrigger: { trigger: sec, start: 'center center', toggleActions: 'play none none reverse' },
  });
}

/* Pixel che fluttuano e linee che ondeggiano */
function emoCanvas(cv, reduce) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, parts = [], running = false, raf = 0;
  const blu = colore(3, '#2563eb'), giallo = colore(6, '#f59e0b');
  const COLS = [blu, blu, scurisci(blu, 0.84), scurisci(blu, 0.84), colore(4, '#60a5fa'), colore(5, '#93c5fd'), giallo];
  const rnd = (a, b) => a + Math.random() * (b - a);
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Stesse misure (es. la barra dell'indirizzo del telefono che compare o sparisce): niente da rifare,
    // così i pixel non vengono rigenerati in posizioni nuove.
    if (cv.clientWidth === W && cv.clientHeight === H && cv.width === Math.round(W * dpr)) return false;
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.max(60, Math.min(200, Math.round((W * H) / 9000)));
    parts = [];
    for (let i = 0; i < n; i++) {
      const c = COLS[Math.floor(Math.random() * COLS.length)];
      parts.push({ x: rnd(0, W), y: rnd(0, H), s: rnd(4, c === giallo ? 10 : 16), vy: rnd(0.12, 0.55), amp: rnd(6, 34), ph: rnd(0, 6.28), f: rnd(0.25, 0.9), rot: rnd(0, 6.28), vr: rnd(-0.008, 0.008), c, a: rnd(0.35, 1) });
    }
  }
  function square(x, y, s, r) {
    const h = s / 2, rr = Math.min(3, s / 4);
    ctx.save(); ctx.translate(x, y); ctx.rotate(r);
    ctx.beginPath();
    ctx.moveTo(-h + rr, -h); ctx.lineTo(h - rr, -h); ctx.quadraticCurveTo(h, -h, h, -h + rr);
    ctx.lineTo(h, h - rr); ctx.quadraticCurveTo(h, h, h - rr, h); ctx.lineTo(-h + rr, h);
    ctx.quadraticCurveTo(-h, h, -h, h - rr); ctx.lineTo(-h, -h + rr); ctx.quadraticCurveTo(-h, -h, -h + rr, -h);
    ctx.fill(); ctx.restore();
  }
  function draw(t, dk = 0) {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const base = H * (0.18 + i * 0.13), amp = 18 + i * 5;
      ctx.strokeStyle = i === 3 ? 'rgba(245,158,11,.28)' : 'rgba(96,165,250,.2)';
      ctx.beginPath();
      for (let x = -20; x <= W + 20; x += 14) {
        const y = base + Math.sin(x * 0.006 + t * 0.0006 * (1 + i * 0.15) + i) * amp + Math.sin(x * 0.013 - t * 0.0009 + i * 2) * amp * 0.35;
        if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k];
      // Movimento legato al tempo trascorso (dk = fotogrammi "da 60 Hz" passati): i pixel restano
      // autonomi e non accelerano quando il telefono alza la frequenza dello schermo durante lo scroll.
      p.y -= p.vy * dk; p.rot += p.vr * dk;
      if (p.y < -24) { p.y = H + 24; p.x = rnd(0, W); }
      ctx.globalAlpha = p.a;
      ctx.fillStyle = p.c;
      square(p.x + Math.sin(t * 0.001 * p.f + p.ph) * p.amp, p.y, p.s, p.rot);
    }
    ctx.globalAlpha = 1;
  }
  let last = 0;
  function loop(t) {
    const dk = last ? Math.min((t - last) / (1000 / 60), 3) : 0;
    last = t;
    draw(t, dk);
    if (running) raf = requestAnimationFrame(loop);
  }
  resize();
  draw(0);
  window.addEventListener('resize', () => { if (resize() !== false && !running) draw(performance.now()); });
  if (reduce || !('IntersectionObserver' in window)) return;
  new IntersectionObserver((entries) => {
    const vis = entries[0].isIntersecting;
    if (vis && !running) { running = true; last = 0; raf = requestAnimationFrame(loop); }
    else if (!vis && running) { running = false; cancelAnimationFrame(raf); }
  }).observe(cv);
}

/* =================== SERVIZI =================== */
function initServizi(sec, { G, d }) {
  const track = $('.mo-svc-track', sec);
  const svcPanels = $$('.mo-svc-panel[data-name]', sec);
  if (!track || !svcPanels.length) return;
  const endPanel = $('.mo-svc-end', sec);
  const hud = $('.mo-svc-hud', sec);
  const hudCount = $('.mo-hud-count', hud);
  const hudName = $('.mo-hud-name', hud);
  const hudBar = $('.mo-hud-bar i', hud);
  const dotsWrap = $('.mo-svc-dots', sec);
  svcPanels.forEach(() => dotsWrap.appendChild(document.createElement('i')));
  const dots = Array.from(dotsWrap.children);
  let current = -1;
  function setActive(i) {
    if (i === current) return;
    current = i;
    hudCount.textContent = `${i + 1} / ${svcPanels.length}`;
    hudName.textContent = svcPanels[i].getAttribute('data-name');
    dots.forEach((dot, k) => dot.classList.toggle('mo-on', k === i));
  }
  function indexAt(center) {
    let idx = 0;
    svcPanels.forEach((p, i) => { if (p.offsetLeft <= center) idx = i; });
    return idx;
  }
  setActive(0);
  track.addEventListener('scroll', () => {
    if (d.classList.contains('mo-h-scroll')) return;
    setActive(indexAt(track.scrollLeft + track.clientWidth / 2));
  }, { passive: true });

  // Su desktop: scorrimento orizzontale bloccato; su mobile resta il carosello a swipe.
  const mm = G.matchMedia();
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    d.classList.add('mo-h-scroll');
    track.scrollLeft = 0;
    const dist = () => track.scrollWidth - window.innerWidth;
    const tween = G.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: sec,
        start: 'top top',
        end: () => `+=${dist()}`,
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        anticipatePin: 1,
        onUpdate: (s) => {
          const center = s.progress * dist() + window.innerWidth / 2;
          setActive(indexAt(center));
          const endEdge = endPanel ? endPanel.offsetLeft + endPanel.offsetWidth * 0.3 : Infinity;
          hud.classList.toggle('mo-is-on', center >= svcPanels[0].offsetLeft && center < endEdge);
          G.set(hudBar, { scaleX: s.progress });
        },
        onLeave: () => hud.classList.remove('mo-is-on'),
        onLeaveBack: () => hud.classList.remove('mo-is-on'),
      },
    });
    const inPanel = (p) => ({ trigger: p, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true });
    svcPanels.forEach((p) => {
      G.fromTo($('.mo-svc-art', p), { xPercent: 28, rotation: 4 }, { xPercent: -28, rotation: -4, ease: 'none', scrollTrigger: inPanel(p) });
      G.fromTo($('.mo-svc-ghost', p), { xPercent: 15 }, { xPercent: -45, ease: 'none', scrollTrigger: inPanel(p) });
      G.from($$('.mo-svc-title, .mo-svc-lead, .mo-chips li', p), {
        y: 40, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.04,
        scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left 70%', toggleActions: 'play none none reverse' },
      });
      // Animazione propria di ogni illustrazione di riserva (non dipende dalla posizione del servizio)
      const art = $('[data-art]', p);
      if (!art) return;
      const st = inPanel(p);
      switch (art.getAttribute('data-art')) {
        case 'identita': G.fromTo($('.mo-id-sq', art), { rotation: -90, svgOrigin: '200 200' }, { rotation: 0, svgOrigin: '200 200', ease: 'none', scrollTrigger: st }); break;
        case 'web': G.fromTo($('.mo-web-cursor', art), { x: -150, y: -90 }, { x: 20, y: 10, ease: 'none', scrollTrigger: st }); break;
        case 'social': G.fromTo($$('.mo-heart', art), { y: 70, opacity: 0 }, { y: -50, opacity: 1, stagger: 0.15, ease: 'none', scrollTrigger: st }); break;
        case 'app': G.fromTo($('.mo-app-phone', art), { x: 140, rotation: 8, svgOrigin: '290 260' }, { x: 0, rotation: 0, svgOrigin: '290 260', ease: 'none', scrollTrigger: st }); break;
        case 'rete': G.to($('.mo-orbit', art), { rotation: 240, svgOrigin: '200 200', ease: 'none', scrollTrigger: st }); break;
        case 'formazione': G.fromTo($$('.mo-layer', art), { y: (i) => i * 24 }, { y: (i) => -i * 26, ease: 'none', scrollTrigger: st }); break;
        default: break;
      }
    });
    return () => {
      d.classList.remove('mo-h-scroll');
      hud.classList.remove('mo-is-on');
      G.set(track, { clearProps: 'transform' });
    };
  });
}

/* =================== CAROSELLO PROGETTI =================== */
// Card in fila su un'elica 3D: quella al centro è in primo piano, le altre ruotano, si allontanano e sfumano.
// Si trascina (mouse o dito), si usano le frecce o la tastiera; un clic sulla card al centro apre la pagina del progetto.
function initCarosello(sec, { G, ST, reduce, mobileQ }) {
  const stage = $('.mo-car-stage', sec);
  const track = $('.mo-car-track', sec);
  const all = $$('.mo-car-card', sec);
  if (!stage || !track || !all.length) return;
  const numEl = $('.mo-car-num', sec), totEl = $('.mo-car-tot', sec);
  const nameEl = $('.mo-car-name', sec), catEl = $('.mo-car-cat', sec);
  const prevBtn = $('.mo-car-prev', sec), nextBtn = $('.mo-car-next', sec);
  const filterBtns = $$('.mo-car-filter button', sec);
  const pad = (n) => String(n).padStart(2, '0');
  const wrap = (v, n) => ((v % n) + n) % n;
  let list = all.slice();

  function setInfo(k) {
    const c = list[k];
    if (!c) return;
    if (numEl) numEl.textContent = pad(k + 1);
    if (totEl) totEl.textContent = pad(list.length);
    if (nameEl) { nameEl.textContent = c.dataset.nome; nameEl.href = c.href; }
    if (catEl) catEl.textContent = c.dataset.area + (c.dataset.tipo ? `, ${c.dataset.tipo}` : '');
  }
  function applyFilter(f) {
    filterBtns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === f ? 'true' : 'false'));
    list = all.filter((c) => f === 'all' || c.dataset.cat === f);
    all.forEach((c) => { c.hidden = !list.includes(c); });
  }

  // Movimento ridotto (o editor): una fila semplice da scorrere, con frecce e filtri
  if (reduce) {
    const passo = () => (list[0]?.offsetWidth || 300) + 20;
    filterBtns.forEach((b) => b.addEventListener('click', () => { applyFilter(b.dataset.filter); track.scrollLeft = 0; setInfo(0); }));
    prevBtn?.addEventListener('click', () => track.scrollBy({ left: -passo() }));
    nextBtn?.addEventListener('click', () => track.scrollBy({ left: passo() }));
    track.addEventListener('scroll', () => setInfo(Math.min(list.length - 1, Math.round(track.scrollLeft / passo()))), { passive: true });
    return;
  }

  sec.classList.add('mo-car--3d');
  const st = { pos: 0 };
  let goal = 0, active = -1, spacing = 240;
  const anello = () => list.length >= 5; // con pochi progetti niente giro continuo
  const measure = () => { spacing = (all[0].offsetWidth || 300) * (mobileQ.matches ? 0.66 : 0.78); };
  const limita = (p) => {
    if (anello()) return p;
    const max = list.length - 1;
    return p < 0 ? p * 0.3 : p > max ? max + (p - max) * 0.3 : p;
  };

  function render() {
    const n = list.length;
    if (!n) return;
    const m = mobileQ.matches;
    list.forEach((c, i) => {
      let d = i - st.pos;
      if (anello()) d = wrap(d + n / 2, n) - n / 2;
      const a = Math.abs(d);
      const limite = m ? 2.7 : 3.6; // oltre, la card è sparita (sfuma fino a qui)
      if (a > limite) { c.style.visibility = 'hidden'; return; }
      c.style.visibility = '';
      const sg = Math.sign(d);
      const x = sg * (a <= 1 ? a * spacing : spacing + (a - 1) * spacing * 0.68);
      const z = -a * (m ? 150 : 240);
      const ry = Math.max(-1.5, Math.min(1.5, d)) * (m ? 14 : 20);
      const rz = Math.sin(d * 1.75) * (m ? 3 : 5);
      const y = Math.sin(d * 1.15) * (m ? 6 : 14);
      c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      c.style.opacity = Math.max(0, Math.min(1, a < 0.5 ? 1 : 1 - (a - 0.5) / (limite - 0.4))).toFixed(3);
      c.style.setProperty('--mo-car-dim', Math.min(0.5, a * 0.17).toFixed(3));
      c.style.zIndex = String(1000 - Math.round(a * 100));
    });
    const k = wrap(Math.round(st.pos), n);
    if (k !== active) {
      const focusDentro = stage.contains(document.activeElement);
      active = k;
      list.forEach((c, i) => { c.classList.toggle('mo-is-active', i === k); c.tabIndex = i === k ? 0 : -1; });
      all.forEach((c) => { if (!list.includes(c)) c.tabIndex = -1; });
      setInfo(k);
      if (focusDentro) list[k].focus({ preventScroll: true });
    }
  }
  const normalizza = () => { if (anello()) { st.pos = wrap(st.pos, list.length); goal = wrap(goal, list.length); render(); } };
  function vai(target, dur = 0.8, ease = 'power3.inOut') {
    goal = anello() ? target : G.utils.clamp(0, list.length - 1, target);
    G.killTweensOf(st);
    G.to(st, { pos: goal, duration: dur, ease, onUpdate: render, onComplete: normalizza });
  }
  const passo = (dir) => vai((G.isTweening(st) ? goal : Math.round(st.pos)) + dir, 0.7, 'power3.out');
  function vaiA(i) {
    const n = list.length;
    let delta = i - wrap(Math.round(st.pos), n);
    if (anello()) delta = wrap(delta + n / 2, n) - n / 2;
    vai(Math.round(st.pos) + delta);
  }

  // Trascinamento (mouse e dito); in verticale la pagina scorre normalmente
  let drag = null, mosso = false, vel = 0, lastX = 0, lastT = 0;
  stage.addEventListener('dragstart', (e) => e.preventDefault());
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !list.length) return;
    drag = { x: e.clientX, y: e.clientY, pos: st.pos, id: e.pointerId, asse: null };
    mosso = false; vel = 0; lastX = e.clientX; lastT = performance.now();
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.asse) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      drag.asse = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.asse === 'x') { mosso = true; G.killTweensOf(st); drag.pos = st.pos + dx / spacing; stage.classList.add('mo-is-dragging'); }
    }
    if (drag.asse !== 'x') return;
    st.pos = limita(drag.pos - dx / spacing);
    render();
    const now = performance.now();
    vel = 0.75 * ((e.clientX - lastX) / Math.max(1, now - lastT)) + 0.25 * vel;
    lastX = e.clientX; lastT = now;
  });
  const fine = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const eraX = drag.asse === 'x';
    drag = null;
    stage.classList.remove('mo-is-dragging');
    if (eraX) vai(Math.round(st.pos - G.utils.clamp(-3, 3, (vel * 240) / spacing)), 0.8, 'power3.out');
  };
  window.addEventListener('pointerup', fine);
  window.addEventListener('pointercancel', fine);

  // Clic: sulla card al centro apre il progetto, su un'altra la porta al centro
  stage.addEventListener('click', (e) => {
    const c = e.target.closest('.mo-car-card');
    if (!c) return;
    if (mosso) { e.preventDefault(); mosso = false; return; }
    const i = list.indexOf(c);
    if (i !== active) { e.preventDefault(); vaiA(i); return; }
    const img = $('img', c);
    if (img) img.style.viewTransitionName = 'mo-progetto-img'; // l'immagine «vola» nella pagina del progetto
  });
  // Tornando indietro dalla pagina del progetto (pagina rimasta in memoria) il nome si toglie
  window.addEventListener('pageshow', () => all.forEach((c) => { const img = $('img', c); if (img) img.style.viewTransitionName = ''; }));

  // Frecce, tastiera, trackpad (scorrimento orizzontale)
  prevBtn?.addEventListener('click', () => passo(-1));
  nextBtn?.addEventListener('click', () => passo(1));
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); passo(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); passo(1); }
  });
  let rotella = 0;
  stage.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 2) return;
    e.preventDefault();
    G.killTweensOf(st);
    st.pos = limita(st.pos + e.deltaX / spacing);
    render();
    clearTimeout(rotella);
    rotella = setTimeout(() => vai(Math.round(st.pos), 0.5, 'power3.out'), 140);
  }, { passive: false });

  // Filtri
  filterBtns.forEach((b) => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    G.killTweensOf([st, track]);
    G.to(track, {
      opacity: 0, duration: 0.2, onComplete: () => {
        applyFilter(b.dataset.filter);
        active = -1; st.pos = -1.4; goal = 0;
        render();
        G.to(track, { opacity: 1, duration: 0.35 });
        G.to(st, { pos: 0, duration: 1, ease: 'power3.out', onUpdate: render, onComplete: normalizza });
      },
    });
  }));

  measure();
  render();
  window.addEventListener('resize', () => { measure(); render(); });
  // Entrata: le card arrivano girando quando la sezione compare
  ST.create({
    trigger: sec, start: 'top 70%', once: true,
    onEnter: () => {
      st.pos = anello() ? -2.6 : -1.6;
      render();
      G.fromTo(track, { opacity: 0 }, { opacity: 1, duration: 0.6 });
      G.to(st, { pos: 0, duration: 1.7, ease: 'expo.out', onUpdate: render, onComplete: normalizza });
    },
  });
}

/* =================== NON SAI DA DOVE PARTIRE? =================== */
// «Chiedimi un consiglio»: il messaggio con la situazione scelta viene scritto nel modulo contatti,
// che sia nella stessa pagina (#contatti) o in un'altra (pagina Contatti o home).
const MO_CONSIGLIO = 'mo-consiglio';
function initSituazioni(sec) {
  $$('.mo-si-btn', sec).forEach((a) => a.addEventListener('click', (e) => {
    const msg = a.getAttribute('data-messaggio') || '';
    try { sessionStorage.setItem(MO_CONSIGLIO, msg); } catch (err) { /* navigazione privata: niente messaggio */ }
    const href = a.getAttribute('href') || '';
    if (href.charAt(0) !== '#') return; // altra pagina: il modulo lo legge all'arrivo
    const form = document.querySelector('.mo-ct-form');
    if (form && document.querySelector(href)) {
      riempiConsiglio(form);
      return; // lo scorrimento fino al modulo lo fa il gestore delle ancore
    }
    e.preventDefault();
    window.location.href = (sec.getAttribute('data-home') || '/') + href; // il modulo sta nella home
  }));
}
function riempiConsiglio(form) {
  let msg = '';
  try { msg = sessionStorage.getItem(MO_CONSIGLIO) || ''; sessionStorage.removeItem(MO_CONSIGLIO); } catch (err) { msg = ''; }
  if (!msg) return;
  const testo = form.querySelector('textarea');
  if (testo && !testo.value.trim()) testo.value = msg;
  const scelta = form.querySelector('select');
  if (scelta) {
    const opt = Array.from(scelta.options).find((o) => /consiglia/i.test(o.textContent));
    if (opt) scelta.value = opt.value;
  }
}

/* =================== PAGINE DEI PROGETTI =================== */
function entrataTesta(sec, G) {
  const els = $$('.mo-prj-head .mo-wrap > *', sec);
  // Con gli effetti accesi (1.17.0) i testi della parte alta arrivano anche dallo sfocato al nitido
  const sfoca = document.documentElement.classList.contains('mo-effetti') ? { filter: 'blur(12px)' } : {};
  if (els.length) G.from(els, { y: 30, opacity: 0, ...sfoca, duration: 0.8, stagger: 0.07, ease: 'power3.out', clearProps: 'opacity,transform,filter' });
}
function initProgetto(sec, { G, reduce }) {
  if (!reduce) entrataTesta(sec, G);
}
function initProgetti(sec, { G, reduce }) {
  const btns = $$('.mo-prjs-filter button', sec);
  const cards = $$('.mo-prjs-card', sec);
  if (!reduce) {
    entrataTesta(sec, G);
    G.from(cards, { y: 40, opacity: 0, duration: 0.8, stagger: 0.06, delay: 0.15, ease: 'power3.out', clearProps: 'opacity,transform' });
  }
  btns.forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.filter;
    btns.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    const vis = cards.filter((c) => f === 'all' || c.dataset.cat === f);
    cards.forEach((c) => c.classList.toggle('mo-is-out', !vis.includes(c)));
    if (!reduce) G.fromTo(vis, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power3.out', clearProps: 'opacity,transform' });
    ScrollTrigger.refresh();
  }));
}

/* =================== GARANZIE =================== */
function initGaranzie(sec, { G, reduce, fine }) {
  if (reduce) return;
  /* Lo scudo si compone pixel dopo pixel, il sigillo ruota.
     Avanzamento calcolato dalla posizione reale sullo schermo (bug risolto),
     così non dipende dalle sezioni bloccate (pin) che stanno sopra. */
  const garArt = $('.mo-gar-art', sec);
  const garRing = $('.mo-gar-ring', sec);
  if (garArt && garRing) {
    const shPx = $$('.mo-shield .mo-px-on i', garArt).map((el) => ({ el, x: G.utils.random(-320, 320), y: G.utils.random(-280, 280), r: G.utils.random(-180, 180), d: Math.random() * 0.45 }));
    const renderShield = (p) => {
      shPx.forEach((o) => {
        const t = Math.min(1, Math.max(0, (p - o.d) / 0.55));
        const e = 1 - Math.pow(1 - t, 3), k = 1 - e;
        o.el.style.transform = `translate(${(o.x * k).toFixed(1)}px,${(o.y * k).toFixed(1)}px) rotate(${(o.r * k).toFixed(1)}deg) scale(${(0.3 + 0.7 * e).toFixed(3)})`;
        o.el.style.opacity = e.toFixed(3);
      });
      garArt.classList.toggle('mo-is-done', p > 0.98);
    };
    renderShield(0);
    garRing.style.transformOrigin = '50% 50%';
    let lastP = -1, lastR = -1;
    G.ticker.add(() => {
      const vh = window.innerHeight, sr = sec.getBoundingClientRect();
      if (sr.bottom < -50 || sr.top > vh + 50) return;
      // L'animazione segue l'illustrazione stessa, non il blocco intero (bug risolto su mobile)
      const r = garArt.getBoundingClientRect();
      const start = vh * 0.95, end = vh * 0.5 - r.height / 2;
      const p = Math.min(1, Math.max(0, (start - r.top) / (start - end)));
      if (Math.abs(p - lastP) > 0.0005) { renderShield(p); lastP = p; }
      const rot = Math.min(1, Math.max(0, (vh - sr.top) / (vh + sr.height))) * 360;
      if (Math.abs(rot - lastR) > 0.05) { garRing.style.transform = `rotate(${rot.toFixed(2)}deg)`; lastR = rot; }
    });
  }

  /* Il timbro, all'ingresso di ogni card nello schermo */
  const garCards = $$('.mo-gar-card', sec);
  G.set(garCards, { y: 40, opacity: 0 });
  G.set(garCards.map((c) => $('.mo-gar-stamp', c)), { scale: 2.4, rotation: -35, opacity: 0 });
  let garQueue = [], garTimer = 0;
  const garIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { garQueue.push(en.target); garIO.unobserve(en.target); } });
    clearTimeout(garTimer);
    garTimer = setTimeout(() => {
      const batch = garQueue.splice(0);
      if (!batch.length) return;
      G.to(batch, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.1 });
      G.to(batch.map((c) => $('.mo-gar-stamp', c)), { scale: 1, rotation: -8, opacity: 1, duration: 0.5, ease: 'back.out(3)', stagger: 0.1, delay: 0.35 });
    }, 30);
  }, { threshold: 0.15 });
  garCards.forEach((c) => garIO.observe(c));

  // Inclinazione 3D delle card: solo con il mouse
  if (fine) {
    garCards.forEach((c) => {
      G.set(c, { transformPerspective: 900 });
      const rx = G.quickTo(c, 'rotationX', { duration: 0.5, ease: 'power3' });
      const ry = G.quickTo(c, 'rotationY', { duration: 0.5, ease: 'power3' });
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 10);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
      });
      c.addEventListener('mouseleave', () => { rx(0); ry(0); });
    });
  }
}

/* =================== CONTATTI =================== */
function initContatti(sec, { G, ST, reduce }) {
  initForm(sec, { G, ST, reduce });
  if (reduce) return;
  G.from($$('.mo-ct-line-in', sec), { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.12, scrollTrigger: { trigger: sec, start: 'top 70%' } });
  G.from($$('.mo-ct-item', sec), { y: 30, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: $('.mo-ct-list', sec), start: 'top 90%' } });
  const fig = $('.mo-ct-figure', sec);
  G.fromTo($('.mo-ct-img-wrap', sec), { clipPath: 'inset(100% 0% 0% 0% round 12px)' }, { clipPath: 'inset(0% 0% 0% 0% round 12px)', duration: 1.2, ease: 'power4.inOut', scrollTrigger: { trigger: fig, start: 'top 80%' } });
  G.fromTo($('.mo-ct-img', sec), { scale: 1.25, yPercent: -6 }, { scale: 1.05, yPercent: 6, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
  G.from($('.mo-ct-badge', sec), { scale: 0, rotation: -120, duration: 0.9, ease: 'back.out(1.8)', scrollTrigger: { trigger: fig, start: 'top 60%' } });
  G.from($$('.mo-ct-form .mo-fld, .mo-ct-form .mo-chk, .mo-ct-form .mo-form-actions', sec), { y: 30, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: $('.mo-ct-form', sec), start: 'top 85%' } });
}

function initForm(sec, { G, ST, reduce }) {
  const form = $('.mo-ct-form', sec);
  if (!form) return;
  riempiConsiglio(form); // arrivo da «Chiedimi un consiglio» in un'altra pagina
  const formMsg = $('.mo-form-msg', form);
  const formDone = $('.mo-form-done', sec);
  const btn = $('button[type="submit"]', form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fields = $$('[required]', form);
    let firstBad = null;
    fields.forEach((el) => {
      const ok = el.type === 'checkbox' ? el.checked : el.checkValidity() && el.value.trim() !== '';
      if (el.type !== 'checkbox') el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !firstBad) firstBad = el;
    });
    if (firstBad) {
      formMsg.textContent = 'Controlla i campi: servono nome, un\u2019email valida, il messaggio e il consenso privacy.';
      firstBad.focus();
      return;
    }
    formMsg.textContent = '';
    btn.disabled = true;
    const ok = await sendForm(form);
    btn.disabled = false;
    if (!ok) {
      formMsg.textContent = 'Non siamo riusciti a inviare la richiesta. Riprova tra poco oppure scrivici con i pulsanti qui accanto.';
      return;
    }
    const nome = $('[name="nome"]', form).value.trim().split(' ')[0];
    $('.mo-form-done-title', formDone).textContent = `Grazie, ${nome}!`;
    const show = () => {
      form.hidden = true;
      formDone.hidden = false;
      formDone.focus({ preventScroll: true });
      const lenis = window.moLenis;
      ST.refresh(); // la pagina si è accorciata: prima si ricalcolano le animazioni, poi ci si sposta
      // Il modulo sparisce: la conferma prende il suo posto in alto; se è fuori dallo schermo ci si porta lì
      const top = formDone.getBoundingClientRect().top;
      const h = $('.mo-site-header')?.offsetHeight ?? 0;
      if (top < h + 16 || top > window.innerHeight - 120) {
        const y = window.scrollY + top - h - 32;
        if (lenis) { lenis.resize(); lenis.scrollTo(y, { duration: reduce ? 0 : 0.9, force: true }); }
        else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
      }
    };
    if (!reduce) {
      G.to(form, { opacity: 0, y: -20, duration: 0.35, onComplete: () => { show(); G.fromTo(formDone, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }); } });
    } else {
      show();
    }
  });
}

/** Invio della richiesta a WordPress (il plugin la spedisce per email e, se attivo, ne salva una copia). */
async function sendForm(form) {
  const fd = new FormData(form);
  if (fd.get('sito')) return true; // campo trappola compilato: è un robot, fingiamo che sia andato tutto bene
  try {
    const res = await fetch(form.getAttribute('data-endpoint'), { method: 'POST', body: fd, credentials: 'same-origin' });
    const out = await res.json().catch(() => ({}));
    return res.ok && out.ok !== false;
  } catch (e) {
    return false;
  }
}

/* =================== PAROLE CHE SI ACCENDONO (manifesto e classe mo-words) =================== */
/** Avvolge ogni parola in <span class="mo-mw">, lasciando intatti grassetti, link e a capo. */
function splitWords(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
  nodes.forEach((n) => {
    const frag = document.createDocumentFragment();
    n.nodeValue.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
      const s = document.createElement('span');
      s.className = 'mo-mw';
      s.textContent = part;
      frag.appendChild(s);
    });
    n.parentNode.replaceChild(frag, n);
  });
  return $$('.mo-mw', el);
}
function wordsOnScroll(el, G) {
  const words = splitWords(el);
  G.fromTo(words, { opacity: 0.16 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } });
}

/* =================== ANIMAZIONI CON LE CLASSI (per qualsiasi elemento WPBakery) ===================
   Scrivi la classe nel campo "Nome classe extra" dell'elemento o della riga:
   mo-reveal (entra dal basso) · mo-reveal-left · mo-reveal-right · mo-zoom
   mo-delay-1 … mo-delay-5 (ritardo, da aggiungere alle precedenti)
   mo-stagger (gli elementi interni entrano uno dopo l'altro)
   mo-words (il testo si accende parola per parola mentre scorri)
   mo-parallax / mo-parallax-forte (si muove più lento della pagina)
   mo-tilt (si inclina seguendo il mouse) · mo-magnetic (pulsante che segue il mouse)  */
/* Sfondo che cambia scorrendo (MoveOn → Impostazioni): quando una sezione arriva a metà schermo tutta la pagina
   prende il suo colore di sfondo e i suoi colori dei testi, con una dissolvenza (transizione CSS sulle variabili
   --mo-sc-…). I colori si leggono dalle sezioni prima di renderle trasparenti. Spento nell'editor di WPBakery. */
function sfondoScorre(ST, editor) {
  const d = document.documentElement;
  if (!d.classList.contains('mo-scorre') || editor) return;
  const sezioni = $$('.mo-content .mo-block').filter((b) => !b.parentElement.closest('.mo-block'));
  if (sezioni.length < 2) return;
  const NOMI = ['surface', 'surface-alt', 'ink', 'body', 'muted', 'link', 'chip-ink', 'border', 'brand-tint'];
  const vuoto = (c) => !c || c === 'transparent' || /^rgba\(.*,\s*0\)$/.test(c);
  let prima = getComputedStyle(d).getPropertyValue('--mo-surface').trim();
  // Colori dei testi di riserva (gli stessi di «testi chiari» e «testi scuri» della scheda Sfondo): servono alle
  // sezioni che scrivono i testi con colori fissi (es. Pausa, Contatti), perché la sezione vicina li erediti leggibili.
  const CHIARI = { surface: colore(1, '#223ab8'), 'surface-alt': colore(2, '#182343'), ink: colore(8, '#f8fafc'), body: '#e2e8f0', muted: '#e2e8f0', link: colore(4, '#60a5fa'), 'chip-ink': colore(5, '#93c5fd'), border: colore(9, '#334155'), 'brand-tint': '#172554' };
  const SCURI = { surface: colore(7, '#f4f5f7'), 'surface-alt': colore(8, '#f8fafc'), ink: colore(1, '#223ab8'), body: colore(2, '#182343'), muted: colore(2, '#182343'), link: colore(3, '#2563eb'), 'chip-ink': scurisci(colore(3, '#2563eb'), 0.84), border: '#e2e8f0', 'brand-tint': '#eff6ff' };
  const tela = document.createElement('canvas').getContext('2d');
  const luce = (c) => {
    tela.fillStyle = '#000'; tela.fillStyle = c;
    const h = tela.fillStyle, m = /^#(..)(..)(..)$/.exec(h) || [];
    const v = m.length ? m.slice(1).map((x) => parseInt(x, 16) / 255) : (h.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map((x) => x / 255);
    const [r, g, b] = v.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrasto = (a, b) => { const x = luce(a), y = luce(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const temi = sezioni.map((sec) => {
    const cs = getComputedStyle(sec);
    const strato = sec.querySelector(':scope > .mo-bg--colore');
    let bg = strato ? getComputedStyle(strato).backgroundColor : '';
    if (vuoto(bg)) bg = sec.classList.contains('mo-aperta') ? cs.getPropertyValue('--mo-fondo-aperto').trim() : cs.backgroundColor;
    if (vuoto(bg)) bg = prima; // sezione senza colore: tiene quello della sezione prima
    prima = bg;
    const t = { bg, colore: cs.color };
    NOMI.forEach((n) => { t[n] = cs.getPropertyValue('--mo-' + n).trim(); });
    // Titoli poco leggibili sul colore della sezione: si usano i colori chiari o scuri adatti a quello sfondo
    if (contrasto(t.ink || '#000', bg) < 3) {
      const riserva = luce(bg) < 0.3 ? CHIARI : SCURI;
      Object.assign(t, riserva);
      t.colore = riserva.body;
    }
    return t;
  });
  const applica = (i) => {
    const t = temi[i];
    d.style.setProperty('--mo-sc-bg', t.bg);
    d.style.setProperty('--mo-sc-colore', t.colore);
    NOMI.forEach((n) => { if (t[n]) d.style.setProperty('--mo-sc-' + n, t[n]); });
  };
  // Colori di partenza: la sezione a metà schermo (senza dissolvenza al caricamento)
  const meta = innerHeight * 0.55;
  const att = sezioni.findIndex((sec) => { const r = sec.getBoundingClientRect(); return r.top <= meta && r.bottom > meta; });
  applica(att < 0 ? 0 : att);
  sezioni.forEach((sec, i) => {
    // I Servizi sono fatti di schede a tutto schermo con il loro colore (bianco, grigio, blu, navy): tengono sempre
    // i propri colori. Prima prendevano quelli della sezione vicina, diversi a seconda del verso in cui si scorreva.
    if (!sec.matches('[data-mo-block="servizi"]')) sec.classList.add('mo-sc');
    ST.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: (st) => { if (st.isActive) applica(i); } });
  });
  requestAnimationFrame(() => d.classList.add('mo-scorre-attivo'));
}

/* Video di sfondo (scheda Sfondo): si scarica solo quando la sezione si avvicina allo schermo, si ferma quando
   esce. Con «riduci movimento» (e nell'editor) resta fermo sul primo fotogramma; con «risparmio dati», o sul
   telefono se scelto nel pannello, non si scarica: resta l'immagine di sfondo. */
function videoSfondi(reduce) {
  const video = $$('.mo-bg-video[data-src]');
  if (!video.length) return;
  const risparmio = !!(navigator.connection && navigator.connection.saveData);
  const telefono = window.matchMedia('(max-width: 767px)').matches;
  const avvia = (v) => {
    if (!v.getAttribute('src')) {
      v.preload = reduce ? 'metadata' : 'auto';
      v.src = v.getAttribute('data-src');
      v.addEventListener('loadeddata', () => v.classList.add('mo-pronto'), { once: true });
      v.addEventListener('error', () => v.remove(), { once: true });
    }
    if (!reduce) {
      v.muted = true;
      const pr = v.play();
      if (pr && pr.catch) pr.catch(() => {});
    }
  };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((voci) => {
    voci.forEach((e) => { if (e.isIntersecting) avvia(e.target); else if (!e.target.paused) e.target.pause(); });
  }, { rootMargin: '300px 0px' }) : null;
  video.forEach((v) => {
    if (risparmio || (telefono && v.getAttribute('data-telefono') === 'no')) { v.closest('.mo-bg--video')?.remove(); return; }
    if (io) io.observe(v); else avvia(v);
  });
  // Scheda del browser nascosta: i video si fermano; quando torna, ripartono quelli sullo schermo
  document.addEventListener('visibilitychange', () => {
    video.forEach((v) => {
      if (!v.isConnected || !v.getAttribute('src')) return;
      if (document.hidden) v.pause();
      else if (!reduce) { const r = v.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } }
    });
  });
}

/* La foto di un'intestazione con «sfumatura» prosegue sotto la sezione successiva: quella sezione diventa «aperta»
   (il suo sfondo passa sotto la sfumatura, i suoi testi restano sopra). */
function sezioniAperte() {
  const sezioni = $$('.mo-content .mo-block').filter((b) => !b.parentElement.closest('.mo-block'));
  sezioni.forEach((sec, i) => {
    if (!sec.classList.contains('mo-sfuma') || !sec.classList.contains('mo-ph')) return;
    const dopo = sezioni[i + 1];
    if (!dopo) return;
    dopo.style.setProperty('--mo-fondo-aperto', getComputedStyle(dopo).backgroundColor);
    dopo.classList.add('mo-aperta');
  });
}

/* Chi sono breve: numero e frase alti quanto i testi a destra. La cima delle cifre è allineata alla cima
   delle maiuscole del titolo, la fine della frase alla fine del pulsante. Su una colonna sola (tablet,
   telefono) resta la grandezza del CSS. */
function initChiBreve(sec, { G, ST, reduce }) {
  // Sfondo animato (pixel e linee) e foto che si apre come un sipario, dal centro verso i lati
  const cv = $('.mo-cb-canvas', sec);
  if (cv && cv.getContext) emoCanvas(cv, reduce);
  const ap = $('.mo-cb-apertura', sec);
  if (ap && !reduce) {
    // Una fessura larga 1 px al centro, alta quanto la foto, che si allarga verso destra e sinistra mentre scendi
    const sipario = $('.mo-cb-sipario', ap), stato = { p: 0 };
    const apri = () => { const r = 1 - stato.p; sipario.style.clipPath = r > 0 ? `inset(0px calc(${(50 * r).toFixed(3)}% - ${(0.5 * r).toFixed(3)}px))` : 'none'; };
    apri();
    G.timeline({ scrollTrigger: { trigger: ap, start: 'top bottom', end: 'center center', scrub: 0.6 } })
      .to(stato, { p: 1, ease: 'none', duration: 1, onUpdate: apri }, 0)
      .fromTo($('.mo-cb-sipario img', ap), { scale: 1.3 }, { scale: 1, ease: 'none', duration: 1 }, 0)
      .fromTo($('.mo-emo-veil', ap), { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.35 }, 0.65);
    G.fromTo($$('.mo-emo-line span', ap), { yPercent: 110 }, {
      yPercent: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out',
      scrollTrigger: { trigger: ap, start: 'center center', toggleActions: 'play none none reverse' },
    });
  }
  const col = $('.mo-cb-num', sec), n = $('.mo-cb-n', sec), testo = $('.mo-cb-testo', sec), titolo = $('.mo-sec-title', sec);
  const frase = $('.mo-cb-frase', sec), cifre = $('.mo-cb-n-txt', sec), foto = $('.mo-cb-img', sec);
  if (!col || !n || !testo || !titolo || !frase || !cifre) return;
  let ultimo = '';
  const misura = () => {
    n.style.removeProperty('--mo-cb-n');
    n.style.removeProperty('--mo-cb-su');
    frase.style.removeProperty('font-size');
    col.classList.remove('mo-cb-alto', 'mo-cb-foto');
    const unaColonna = getComputedStyle(sec.querySelector('.mo-cb-grid')).gridTemplateColumns.split(' ').length < 2;
    const f0 = parseFloat(getComputedStyle(n).fontSize);
    let perEm = (cifre.offsetWidth - 0.1 * f0) / f0; // le cifre sporgono di .06 em oltre la loro larghezza
    // Misura esatta della forma delle cifre (larghezza dell'inchiostro), se il browser lo permette
    try {
      const c = document.createElement('canvas').getContext('2d'), cs0 = getComputedStyle(cifre);
      c.font = cs0.fontWeight + ' ' + f0 + 'px ' + cs0.fontFamily;
      if ('letterSpacing' in c) c.letterSpacing = cs0.letterSpacing;
      const m = c.measureText(cifre.textContent.trim());
      const inchiostro = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
      if (inchiostro > 0) perEm = inchiostro / f0;
    } catch (e) { /* resta la stima */ }
    // Su una colonna (tablet, telefono), o su computer con la foto: numero largo quanto la riga più lunga della frase
    if (unaColonna || foto) {
      const r = document.createRange();
      r.selectNodeContents(frase);
      const larga = Math.max(0, ...Array.from(r.getClientRects(), (x) => x.width));
      if (!larga || !perEm) return;
      n.style.setProperty('--mo-cb-n', Math.floor(larga / perEm) + 'px');
      if (unaColonna) return;
      col.classList.add('mo-cb-foto');
    }
    // Cima delle maiuscole del titolo, dentro la sua prima riga (Montserrat: ascendente .968, maiuscole .70)
    const cs = getComputedStyle(titolo), fs = parseFloat(cs.fontSize);
    const lh = parseFloat(cs.lineHeight) || fs * 1.08;
    const su = Math.max(0, (lh - fs * 1.219) / 2 + fs * 0.268);
    const H = testo.offsetHeight;
    const altezzaFrase = () => frase.offsetHeight + (parseFloat(getComputedStyle(frase).marginTop) || 0);
    let fr = altezzaFrase();
    if (foto) { n.style.setProperty('--mo-cb-su', Math.round(su) + 'px'); return; } // la foto riempie il resto della colonna
    // Cifre alte .70 em (riga del numero a .7): grandezza per l'altezza, poi limite della larghezza della colonna
    let f = (H - su - fr) / 0.7;
    const fMax = perEm ? col.clientWidth / perEm : f;
    if (f > fMax) {
      // Colonna troppo stretta per un numero così alto: la frase cresce un po' (fino a 30 px) per riempire
      f = fMax;
      const base = parseFloat(getComputedStyle(frase).fontSize);
      for (let px = base + 1; px <= 30 && H - su - f * 0.7 - fr > 8; px++) {
        frase.style.fontSize = px + 'px';
        fr = altezzaFrase();
        if (H - su - f * 0.7 - fr < 0) { frase.style.fontSize = (px - 1) + 'px'; break; }
      }
      col.classList.add('mo-cb-alto');
    }
    f = Math.max(80, Math.floor(f));
    n.style.setProperty('--mo-cb-n', f + 'px');
    n.style.setProperty('--mo-cb-su', Math.round(su) + 'px');
  };
  const aggiorna = () => {
    misura();
    const ora = n.style.getPropertyValue('--mo-cb-n');
    if (ora !== ultimo) { ultimo = ora; ST.refresh(); }
  };
  let t = 0;
  const presto = () => { cancelAnimationFrame(t); t = requestAnimationFrame(aggiorna); };
  if ('ResizeObserver' in window) new ResizeObserver(presto).observe(testo);
  window.addEventListener('resize', presto, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(presto);
  misura();
  ultimo = n.style.getPropertyValue('--mo-cb-n');
}

function initGeneric({ G, reduce, fine }) {
  if (reduce) return;
  const ritardo = (el) => { const m = /(?:^|\s)mo-delay-(\d)/.exec(el.className); return m ? +m[1] * 0.15 : 0; };
  // Durante l'ingresso si sospende l'eventuale transizione CSS dell'elemento (es. il sollevamento
  // delle card al passaggio del mouse): altrimenti l'animazione partirebbe dal punto sbagliato.
  const senzaTransizione = (els) => { G.set(els, { transition: 'none' }); return () => G.set(els, { clearProps: 'transition' }); };
  $$('.mo-reveal, .mo-reveal-left, .mo-reveal-right, .mo-zoom').forEach((el) => {
    const from = el.classList.contains('mo-reveal-left') ? { x: -60 } : el.classList.contains('mo-reveal-right') ? { x: 60 } : el.classList.contains('mo-zoom') ? { scale: 0.85 } : { y: 50 };
    const ripristina = senzaTransizione(el);
    G.from(el, { ...from, opacity: 0, duration: 0.9, delay: ritardo(el), ease: 'power3.out', onComplete: ripristina, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  $$('.mo-stagger').forEach((el) => {
    // In WPBakery i contenuti stanno dentro .wpb_wrapper: si animano quelli
    const box = el.querySelector('.wpb_wrapper') || el;
    const items = Array.from(box.children).filter((c) => c.offsetParent !== null);
    if (!items.length) return;
    const ripristina = senzaTransizione(items);
    G.from(items, { y: 40, opacity: 0, duration: 0.7, stagger: 0.1, delay: ritardo(el), ease: 'power3.out', onComplete: ripristina, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  $$('.mo-words').forEach((el) => wordsOnScroll(el, G));
  $$('.mo-parallax, .mo-parallax-forte').forEach((el) => {
    const k = el.classList.contains('mo-parallax-forte') ? 30 : 12;
    G.fromTo(el, { yPercent: k }, { yPercent: -k, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  if (fine) {
    $$('.mo-tilt').forEach((c) => {
      G.set(c, { transformPerspective: 900 });
      const rx = G.quickTo(c, 'rotationX', { duration: 0.5, ease: 'power3' });
      const ry = G.quickTo(c, 'rotationY', { duration: 0.5, ease: 'power3' });
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 10);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
      });
      c.addEventListener('mouseleave', () => { rx(0); ry(0); });
    });
  }
}

/* =================== CURSORE E PULSANTI MAGNETICI (solo mouse) =================== */
function initPointer({ G, fine, reduce, d }) {
  if (!fine || reduce) return;
  d.classList.add('mo-has-cursor');
  const cur = $('.mo-cursor');
  const lab = $('.mo-cursor-label', cur);
  const cx = G.quickTo(cur, 'x', { duration: 0.25, ease: 'power3' });
  const cy = G.quickTo(cur, 'y', { duration: 0.25, ease: 'power3' });
  window.addEventListener('mousemove', (e) => {
    cx(e.clientX); cy(e.clientY);
    const t = e.target.closest ? e.target : e.target.parentElement;
    if (!t || !t.closest) return;
    const lbl = t.closest('[data-cursor]');
    const lnk = t.closest('a, button');
    const isLabel = !!lbl && (!lnk || lnk === lbl);
    cur.classList.toggle('mo-is-label', isLabel);
    cur.classList.toggle('mo-is-link', !!lnk && !isLabel);
    cur.classList.toggle('mo-on-dark', !!t.closest('[data-dark], .mo-t-blue, .mo-t-navy, .mo-r-blue, .mo-r-navy'));
    lab.textContent = isLabel ? lbl.getAttribute('data-cursor') : '';
  });
  document.addEventListener('mouseleave', () => G.to(cur, { opacity: 0, duration: 0.2 }));
  document.addEventListener('mouseenter', () => G.to(cur, { opacity: 1, duration: 0.2 }));

  $$('.mo-magnetic').forEach((el) => {
    const mx = G.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
    const my = G.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * 0.35);
      my((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener('mouseleave', () => G.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1,.35)' }));
  });
}

/* =================== EFFETTI NELLE PAGINE (1.17.0) ===================
   Attivi con la classe mo-effetti sull'html (MoveOn -> Impostazioni -> Effetti nelle pagine, anteprima ?mo_effetti=0).
   1. titoli che passano dallo sfocato al nitido  2. foto che si aprono come un sipario, con un leggero parallax
   3. numeri che contano  5. simbolo a puntini nell'Intestazione delle pagine dei servizi.
   (Il 4, lo sfondo che cambia scorrendo, e l'impostazione che c'era gia.) Con riduci movimento: tutto fermo. */
function initEffetti({ G, reduce, fine }) {
  $$('.mo-ph-simbolo').forEach((cv) => simboloPuntini(cv, { reduce, fine }));
  if (reduce) return;
  const giaVisibile = (el) => el.getBoundingClientRect().top < window.innerHeight * 0.88;

  // 1a. Titolo dell'Intestazione, all'apertura della pagina: riga dopo riga, dallo sfocato al nitido
  $$('.mo-ph').forEach((sec) => {
    const righe = $$('.mo-ph-riga', sec);
    const resto = $$('.mo-prjs-sub, .mo-ph-btn', sec);
    if (righe.length) G.from(righe, { opacity: 0, y: 36, filter: 'blur(16px)', duration: 1.1, stagger: 0.12, ease: 'power3.out', clearProps: 'filter,opacity,transform' });
    if (resto.length) G.from(resto, { opacity: 0, y: 24, filter: 'blur(8px)', duration: 0.9, delay: 0.35, stagger: 0.1, ease: 'power3.out', clearProps: 'filter,opacity,transform' });
  });

  // 1b. Titoli delle sezioni: si mettono a fuoco mentre salgono nello schermo (segue lo scorrimento)
  $$('.mo-sec-title, .mo-prj-cta .mo-statement').forEach((el) => {
    if (el.classList.contains('mo-reveal') || el.closest('[data-mo-block="chi-breve"], .mo-ph')) return;
    G.fromTo(el, { opacity: 0.15, y: 24, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', ease: 'power1.out', scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 78%', scrub: 0.4 } });
  });

  // 2. Foto: si aprono dal centro verso i lati (come la foto del Chi sono in home); dentro scorrono un po' piu lente
  $$('.mo-ps-foto, .mo-el-media, .mo-ct-img-wrap, .mo-prj-cover, .mo-prj-img').forEach((box) => {
    box.classList.remove('mo-reveal');
    const chiuso = { clipPath: 'inset(0% 50% 0% 50%)' }, aperto = { clipPath: 'inset(0% 0% 0% 0%)' };
    if (giaVisibile(box)) G.fromTo(box, chiuso, { ...aperto, duration: 1.3, delay: 0.15, ease: 'power3.inOut', clearProps: 'clipPath' });
    else G.fromTo(box, chiuso, { ...aperto, ease: 'none', scrollTrigger: { trigger: box, start: 'top 92%', end: 'top 55%', scrub: 0.6 } });
    const img = box.querySelector('img');
    // (la foto di Cosa realizzo ha la maschera: niente parallax, la forma resterebbe deformata)
    if (img && box.matches('.mo-ps-foto, .mo-ct-img-wrap')) {
      G.fromTo(img, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
    }
  });

  // 3. Numeri (es. 25+, 100+): contano da zero quando arrivano nello schermo
  $$('.mo-num-n').forEach((el) => {
    const testo = el.textContent.trim();
    const m = /^(\D*)(\d[\d.]*)(.*)$/.exec(testo);
    if (!m) return;
    const migliaia = m[2].includes('.'), arrivo = parseInt(m[2].replace(/\./g, ''), 10);
    if (!(arrivo > 1)) return;
    el.setAttribute('aria-label', testo);
    const o = { n: 0 };
    const scrivi = () => { const v = Math.round(o.n); el.textContent = m[1] + (migliaia ? v.toLocaleString('it-IT') : v) + m[3]; };
    scrivi();
    G.to(o, { n: arrivo, duration: 1.6, ease: 'power2.out', onUpdate: scrivi, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
}

/* 5. Simboli a puntini: ogni simbolo si disegna su una griglia 20 x 20, poi ogni casella piena diventa un puntino.
   I puntini arrivano da punti a caso e compongono il simbolo, si scostano dal mouse e si disperdono scorrendo. */
const MO_SIMBOLI = {
  'siti-web': (c) => { c.lineWidth = 1.8; c.beginPath(); c.roundRect(1.5, 2.5, 17, 11.5, 1.5); c.stroke(); c.fillRect(1.5, 5.2, 17, 1.8); c.fillRect(4, 9, 5, 2); c.fillRect(11, 8.5, 5, 3.5); c.fillRect(8, 14, 4, 2.6); c.fillRect(5, 16.4, 10, 1.8); },
  grafica: (c) => { c.save(); c.translate(10, 10); c.rotate(-Math.PI / 4); c.lineWidth = 1.7; c.strokeRect(-6, -2.6, 11, 5.2); c.fillRect(5, -2.6, 3, 5.2); c.beginPath(); c.moveTo(-6, -2.6); c.lineTo(-10.5, 0); c.lineTo(-6, 2.6); c.closePath(); c.fill(); c.restore(); c.lineWidth = 1.5; c.beginPath(); c.moveTo(2, 18.5); c.bezierCurveTo(6, 15, 9, 19.5, 13, 17.5); c.stroke(); },
  social: (c) => { c.lineWidth = 1.8; c.beginPath(); c.roundRect(1.5, 2, 17, 12.5, 2.5); c.stroke(); c.beginPath(); c.moveTo(4.5, 13); c.lineTo(4.5, 18.8); c.lineTo(9.8, 13); c.closePath(); c.fill(); c.beginPath(); c.arc(7.7, 7.3, 2.5, 0, 7); c.arc(12.3, 7.3, 2.5, 0, 7); c.fill(); c.beginPath(); c.moveTo(5.3, 8.2); c.lineTo(14.7, 8.2); c.lineTo(10, 12.4); c.closePath(); c.fill(); },
  stampa: (c) => { c.lineWidth = 1.7; c.strokeRect(5.6, 1.6, 8.8, 5); c.beginPath(); c.roundRect(1.5, 7, 17, 7.5, 1.5); c.stroke(); c.fillRect(15, 9.2, 2, 1.8); c.clearRect(4.6, 11, 10.8, 9); c.strokeRect(5.6, 11.6, 8.8, 7); c.fillRect(7.4, 14, 5.2, 1.2); c.fillRect(7.4, 16.2, 5.2, 1.2); },
  gestionali: (c) => { const nuvola = () => { c.beginPath(); c.arc(6.5, 11.5, 4, 0, 7); c.arc(11, 8.5, 5.2, 0, 7); c.arc(15, 12, 3.6, 0, 7); c.fill(); c.fillRect(6.5, 8.5, 8.5, 7); }; nuvola(); c.globalCompositeOperation = 'destination-out'; c.save(); c.translate(10.8, 11.5); c.scale(0.7, 0.62); c.translate(-10.8, -11.5); nuvola(); c.restore(); c.globalCompositeOperation = 'source-over'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(8, 11.8); c.lineTo(10, 13.8); c.lineTo(13.6, 9.8); c.stroke(); },
  formazione: (c) => { c.beginPath(); c.moveTo(10, 3); c.lineTo(19.5, 7.5); c.lineTo(10, 12); c.lineTo(0.5, 7.5); c.closePath(); c.fill(); c.lineWidth = 1.8; c.beginPath(); c.moveTo(5, 10); c.lineTo(5, 14.5); c.quadraticCurveTo(10, 18, 15, 14.5); c.lineTo(15, 10); c.stroke(); c.fillRect(17.4, 7.5, 1.4, 7.5); c.fillRect(16.8, 14.6, 2.6, 2.2); },
};
function moCelle(nome, n) {
  const k = 4, cv = document.createElement('canvas');
  cv.width = cv.height = n * k;
  const c = cv.getContext('2d');
  if (!c.roundRect) c.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  c.scale((n * k) / 20, (n * k) / 20);
  c.fillStyle = c.strokeStyle = '#000';
  MO_SIMBOLI[nome](c);
  const px = c.getImageData(0, 0, n * k, n * k).data, celle = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let a = 0;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) a += px[((y * k + j) * n * k + x * k + i) * 4 + 3];
    if (a / (k * k) > 110) celle.push([x, y]);
  }
  return celle;
}
function simboloPuntini(cv, { reduce, fine }) {
  const nome = cv.getAttribute('data-simbolo');
  if (!MO_SIMBOLI[nome]) return;
  const N = 20, celle = moCelle(nome, N), piene = new Set(celle.map(([x, y]) => x + ',' + y));
  const c = cv.getContext('2d');
  const cs = getComputedStyle(cv);
  const colore = cs.color, accento = cs.getPropertyValue('--mo-accent').trim() || '#f59e0b';
  const testa = cv.closest('.mo-ph') || cv.parentElement;
  const punti = celle.map(([x, y]) => { const a = Math.random() * Math.PI * 2, r = 0.5 + Math.random() * 0.7; return { x, y, sx: Math.cos(a) * r, sy: Math.sin(a) * r, d: Math.random() * 0.5, f: Math.random() * 6.28, acc: Math.random() < 0.09, ox: 0, oy: 0 }; });
  let W = 0, s = 0, dpr = 1, t0 = 0, mx = -1e4, my = -1e4, vivo = false, raf = 0;
  const misura = () => { dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; s = W / N; cv.width = cv.height = Math.round(W * dpr); };
  const disegna = (t) => {
    if (!W) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, W);
    const p = reduce ? 1 : Math.min(1, (t - t0) / 1600);
    const via = reduce ? 0 : Math.min(1, Math.max(0, (window.scrollY || 0) / Math.max(1, testa.offsetHeight * 0.85)));
    const q = Math.max(2, s * 0.12);
    c.fillStyle = colore;
    c.globalAlpha = 0.14 * (1 - via);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!piene.has(x + ',' + y)) c.fillRect(x * s + (s - q) / 2, y * s + (s - q) / 2, q, q);
    const R = s * 4, g = s * 0.72;
    punti.forEach((o) => {
      const k = Math.min(1, Math.max(0, (p - o.d) / 0.5)), e = 1 - Math.pow(1 - k, 3);
      const lontano = 1 - e + via * 0.8;
      let px = o.x * s + o.sx * W * lontano, py = o.y * s + o.sy * W * lontano;
      const dx = px + s / 2 - mx, dy = py + s / 2 - my, dist = Math.hypot(dx, dy);
      let tx = 0, ty = 0;
      if (dist < R && dist > 0.1) { const f = Math.pow(1 - dist / R, 2) * s * 1.4; tx = (dx / dist) * f; ty = (dy / dist) * f; }
      o.ox += (tx - o.ox) * 0.14; o.oy += (ty - o.oy) * 0.14;
      px += o.ox; py += o.oy;
      c.globalAlpha = e * (1 - via * 0.9) * (reduce ? 1 : 0.82 + 0.18 * Math.sin(t / 900 + o.f));
      c.fillStyle = o.acc ? accento : colore;
      c.beginPath();
      if (c.roundRect) c.roundRect(px + s * 0.14, py + s * 0.14, g, g, s * 0.12); else c.rect(px + s * 0.14, py + s * 0.14, g, g);
      c.fill();
    });
    c.globalAlpha = 1;
  };
  const giro = (t) => { if (!t0) t0 = t; disegna(t); if (vivo) raf = requestAnimationFrame(giro); };
  misura();
  window.addEventListener('resize', () => { misura(); if (!vivo) disegna(performance.now()); });
  if (reduce) { disegna(0); return; }
  if (fine) window.addEventListener('mousemove', (e) => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }, { passive: true });
  new IntersectionObserver((en) => {
    const v = en[0].isIntersecting;
    if (v && !vivo) { vivo = true; raf = requestAnimationFrame(giro); } else if (!v && vivo) { vivo = false; cancelAnimationFrame(raf); }
  }).observe(cv);
}

/* Avvio: lo script è caricato in fondo alla pagina */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSite);
else initSite();

})();
