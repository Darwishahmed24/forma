/* ============================================================
   FORMA 400 - media.js
   FOTO E VIDEO REALI DEGLI ESERCIZI (nessuna grafica generata).
   - Le foto sono file locali del sito (fonti/crediti in
     CREDITS-FOTO.txt): caricate dal tuo sito, sempre online.
   - CART dile dove cercarle, in ordine di preferenza:
       1. ex/       (cartella "ex" nella radice del sito)
       2. img/ex/   (struttura del pacchetto originale)
       3. radice    (foto sparse accanto a index.html)
     Al primo errore passa automaticamente alla successiva:
     le foto funzionano con QUALSIASI di questi upload.
   - Se una foto manca ovunque, compare un segnaposto SVG
     "FORMA 400" (mai l'icona "immagine rotta").
   - photo(ex): url foto per un esercizio (2-3 per pattern,
     ruotate per dare varietà alle card).
   - videoUrl(name): ricerca video di esecuzione su YouTube.
   NB: index.html carica questo file PRIMA di main.js.
   ============================================================ */
(function (global) {
  'use strict';

  var CART = ['ex/', 'img/ex/', ''];
  var idx = 0;             // posizione corrente in CART
  var GENERIC = 'generic-1.jpg';

  var P = {
  bench:['bench-1.jpg', 'bench-2.jpg', 'bench-3.jpg'],
  bridge:['bridge-1.jpg', 'bridge-2.jpg', 'bridge-3.jpg'],
  cablerow:['cablerow-1.jpg', 'cablerow-2.jpg', 'cablerow-3.jpg'],
  calf:['calf-1.jpg', 'calf-2.jpg', 'calf-3.jpg'],
  crunch:['crunch-1.jpg', 'crunch-2.jpg', 'crunch-3.jpg'],
  curl:['curl-1.jpg', 'curl-2.jpg', 'curl-3.jpg'],
  dip:['dip-1.jpg', 'dip-2.jpg', 'dip-3.jpg'],
  dragon:['dragon-1.jpg', 'dragon-2.jpg', 'dragon-3.jpg'],
  frontlever:['frontlever-1.jpg', 'frontlever-2.jpg', 'frontlever-3.jpg'],
  handstand:['handstand-1.jpg', 'handstand-2.jpg', 'handstand-3.jpg'],
  hangknee:['hangknee-1.jpg', 'hangknee-2.jpg'],
  hinge:['hinge-1.jpg', 'hinge-2.jpg', 'hinge-3.jpg'],
  hollow:['hollow-1.jpg', 'hollow-2.jpg', 'hollow-3.jpg'],
  incline:['incline-1.jpg', 'incline-2.jpg', 'incline-3.jpg'],
  invrow:['invrow-1.jpg', 'invrow-2.jpg', 'invrow-3.jpg'],
  jump:['jump-1.jpg', 'jump-2.jpg', 'jump-3.jpg'],
  latpull:['latpull-1.jpg', 'latpull-2.jpg', 'latpull-3.jpg'],
  legcurl:['legcurl-1.jpg', 'legcurl-2.jpg'],
  legext:['legext-1.jpg', 'legext-2.jpg'],
  legraise:['legraise-1.jpg', 'legraise-2.jpg'],
  lsit:['lsit-1.jpg', 'lsit-2.jpg'],
  lunge:['lunge-1.jpg', 'lunge-2.jpg', 'lunge-3.jpg'],
  muscleup:['muscleup-1.jpg', 'muscleup-2.jpg', 'muscleup-3.jpg'],
  ohe:['ohe-1.jpg', 'ohe-2.jpg'],
  pike:['pike-1.jpg', 'pike-2.jpg', 'pike-3.jpg'],
  pistol:['pistol-1.jpg', 'pistol-2.jpg', 'pistol-3.jpg'],
  planche:['planche-1.jpg', 'planche-2.jpg'],
  plank:['plank-1.jpg', 'plank-2.jpg', 'plank-3.jpg'],
  press:['press-1.jpg', 'press-2.jpg', 'press-3.jpg'],
  pull:['pull-1.jpg', 'pull-2.jpg', 'pull-3.jpg'],
  push:['push-1.jpg', 'push-2.jpg', 'push-3.jpg'],
  pushdown:['pushdown-1.jpg', 'pushdown-2.jpg', 'pushdown-3.jpg'],
  raise:['raise-1.jpg', 'raise-2.jpg'],
  row:['row-1.jpg', 'row-2.jpg'],
  shrug:['shrug-1.jpg', 'shrug-2.jpg'],
  squat:['squat-1.jpg', 'squat-2.jpg', 'squat-3.jpg'],
  superman:['superman-1.jpg', 'superman-2.jpg', 'superman-3.jpg'],
  swing:['swing-1.jpg', 'swing-2.jpg', 'swing-3.jpg'],
  };

  /* Segnaposto SVG incorporato: funziona sempre. */
  var PLACEHOLDER = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">' +
    '<rect width="400" height="300" fill="#141a22"/>' +
    '<g fill="#39424f">' +
    '<rect x="152" y="144" width="96" height="12" rx="6"/>' +
    '<rect x="128" y="130" width="22" height="40" rx="7"/>' +
    '<rect x="250" y="130" width="22" height="40" rx="7"/>' +
    '</g>' +
    '<text x="200" y="232" font-family="Arial,Helvetica,sans-serif" font-size="22" letter-spacing="4" fill="#4a5568" text-anchor="middle">FORMA 400</text>' +
    '</svg>'
  );

  function photo(ex) {
    if (!ex) return CART[idx] + GENERIC;
    var arr = P[ex.p];
    if (!arr || !arr.length) return CART[idx] + GENERIC;
    var i = typeof ex.i === 'number' ? ex.i : 0;
    return CART[idx] + arr[i % arr.length];
  }

  function videoUrl(name) {
    var n = String(name || 'esercizio').replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(n + ' esercizio tecnica');
  }

  /* Motore di recupero: per OGNI immagine del sito prova le cartelle
     di CART in sequenza; l'evento "error" sulle immagini non risale
     alla pagina, ma la fase di cattura su window lo vede comunque. */
  global.addEventListener('error', function (ev) {
    var el = ev.target;
    if (!el || el.tagName !== 'IMG') return;
    var src = el.getAttribute('src') || '';
    if (!src || src.indexOf('data:') === 0) return;
    var name = null, used = -1;
    for (var i = 0; i < CART.length; i++) {
      if (CART[i] && src.indexOf(CART[i]) === 0) { name = src.slice(CART[i].length); used = i; break; }
    }
    if (name === null) { name = src; used = CART.length - 1; }
    try { ev.stopPropagation(); } catch (e) { /* ignora */ }
    if (used < CART.length - 1) {
      if (used + 1 > idx) idx = used + 1;   // le prossime foto partono dalla cartella giusta
      el.src = CART[used + 1] + name;
    } else {
      el.src = PLACEHOLDER;                 // foto assente ovunque: segnaposto
    }
  }, true);

  global.FORMA_MEDIA = {
    photo: photo,
    videoUrl: videoUrl,
    generic: PLACEHOLDER,
    placeholder: PLACEHOLDER,
    photos: P
  };
})(typeof window !== 'undefined' ? window : this);
