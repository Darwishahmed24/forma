/* ============================================================
   FORMA 400 - media.js
   FOTO E VIDEO REALI DEGLI ESERCIZI (nessuna grafica generata).
   - Le foto sono file locali in img/ex/ (fonti/crediti in
     img/CREDITS-FOTO.txt): caricate dal tuo sito, sempre online.
   - photo(ex): url foto per un esercizio (2-3 per pattern,
     ruotate per dare varietà alle card).
   - videoUrl(name): ricerca video di esecuzione su YouTube.
   NB: index.html carica questo file PRIMA di main.js.
   ============================================================ */
(function (global) {
  'use strict';

  var GENERIC = 'img/ex/generic-1.jpg';
  var P = {
  bench:['img/ex/bench-1.jpg', 'img/ex/bench-2.jpg', 'img/ex/bench-3.jpg'],
  bridge:['img/ex/bridge-1.jpg', 'img/ex/bridge-2.jpg', 'img/ex/bridge-3.jpg'],
  cablerow:['img/ex/cablerow-1.jpg', 'img/ex/cablerow-2.jpg', 'img/ex/cablerow-3.jpg'],
  calf:['img/ex/calf-1.jpg', 'img/ex/calf-2.jpg', 'img/ex/calf-3.jpg'],
  crunch:['img/ex/crunch-1.jpg', 'img/ex/crunch-2.jpg', 'img/ex/crunch-3.jpg'],
  curl:['img/ex/curl-1.jpg', 'img/ex/curl-2.jpg', 'img/ex/curl-3.jpg'],
  dip:['img/ex/dip-1.jpg', 'img/ex/dip-2.jpg', 'img/ex/dip-3.jpg'],
  dragon:['img/ex/dragon-1.jpg', 'img/ex/dragon-2.jpg', 'img/ex/dragon-3.jpg'],
  frontlever:['img/ex/frontlever-1.jpg', 'img/ex/frontlever-2.jpg', 'img/ex/frontlever-3.jpg'],
  handstand:['img/ex/handstand-1.jpg', 'img/ex/handstand-2.jpg', 'img/ex/handstand-3.jpg'],
  hangknee:['img/ex/hangknee-1.jpg', 'img/ex/hangknee-2.jpg'],
  hinge:['img/ex/hinge-1.jpg', 'img/ex/hinge-2.jpg', 'img/ex/hinge-3.jpg'],
  hollow:['img/ex/hollow-1.jpg', 'img/ex/hollow-2.jpg', 'img/ex/hollow-3.jpg'],
  incline:['img/ex/incline-1.jpg', 'img/ex/incline-2.jpg', 'img/ex/incline-3.jpg'],
  invrow:['img/ex/invrow-1.jpg', 'img/ex/invrow-2.jpg', 'img/ex/invrow-3.jpg'],
  jump:['img/ex/jump-1.jpg', 'img/ex/jump-2.jpg', 'img/ex/jump-3.jpg'],
  latpull:['img/ex/latpull-1.jpg', 'img/ex/latpull-2.jpg', 'img/ex/latpull-3.jpg'],
  legcurl:['img/ex/legcurl-1.jpg', 'img/ex/legcurl-2.jpg'],
  legext:['img/ex/legext-1.jpg', 'img/ex/legext-2.jpg'],
  legraise:['img/ex/legraise-1.jpg', 'img/ex/legraise-2.jpg'],
  lsit:['img/ex/lsit-1.jpg', 'img/ex/lsit-2.jpg'],
  lunge:['img/ex/lunge-1.jpg', 'img/ex/lunge-2.jpg', 'img/ex/lunge-3.jpg'],
  muscleup:['img/ex/muscleup-1.jpg', 'img/ex/muscleup-2.jpg', 'img/ex/muscleup-3.jpg'],
  ohe:['img/ex/ohe-1.jpg', 'img/ex/ohe-2.jpg'],
  pike:['img/ex/pike-1.jpg', 'img/ex/pike-2.jpg', 'img/ex/pike-3.jpg'],
  pistol:['img/ex/pistol-1.jpg', 'img/ex/pistol-2.jpg', 'img/ex/pistol-3.jpg'],
  planche:['img/ex/planche-1.jpg', 'img/ex/planche-2.jpg'],
  plank:['img/ex/plank-1.jpg', 'img/ex/plank-2.jpg', 'img/ex/plank-3.jpg'],
  press:['img/ex/press-1.jpg', 'img/ex/press-2.jpg', 'img/ex/press-3.jpg'],
  pull:['img/ex/pull-1.jpg', 'img/ex/pull-2.jpg', 'img/ex/pull-3.jpg'],
  push:['img/ex/push-1.jpg', 'img/ex/push-2.jpg', 'img/ex/push-3.jpg'],
  pushdown:['img/ex/pushdown-1.jpg', 'img/ex/pushdown-2.jpg', 'img/ex/pushdown-3.jpg'],
  raise:['img/ex/raise-1.jpg', 'img/ex/raise-2.jpg'],
  row:['img/ex/row-1.jpg', 'img/ex/row-2.jpg'],
  shrug:['img/ex/shrug-1.jpg', 'img/ex/shrug-2.jpg'],
  squat:['img/ex/squat-1.jpg', 'img/ex/squat-2.jpg', 'img/ex/squat-3.jpg'],
  superman:['img/ex/superman-1.jpg', 'img/ex/superman-2.jpg', 'img/ex/superman-3.jpg'],
  swing:['img/ex/swing-1.jpg', 'img/ex/swing-2.jpg', 'img/ex/swing-3.jpg'],
  };

  function photo(ex) {
    if (!ex) return GENERIC;
    var arr = P[ex.p];
    if (!arr || !arr.length) return GENERIC;
    var i = typeof ex.i === 'number' ? ex.i : 0;
    return arr[i % arr.length];
  }

  function videoUrl(name) {
    var base = String(name || 'esercizio').replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(base + ' esercizio tecnica');
  }

  global.FORMA_MEDIA = {
    photo: photo,
    videoUrl: videoUrl,
    generic: GENERIC,
    photos: P
  };
})(typeof window !== 'undefined' ? window : this);
