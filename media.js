/* ============================================================
   FORMA 400 - media.js  (v2: UNA FOTO DEDICATA PER OGNI ESERCIZIO)
   Ogni esercizio (400 in totale) ha la SUA foto, mai condivisa con
   altri esercizi: il file è img/ex/eNNN.jpg dove NNN = numero
   dell'esercizio (001-400, lo stesso ordine del database).
   - photo(ex): foto dell'esercizio; se manca il file, l'evento
     "error" gestito qui sotto passa alla radice e infine al
     segnaposto SVG "FORMA 400" (mai l'icona "immagine rotta").
   - videoUrl(name): ricerca video di esecuzione su YouTube.
   NB: index.html carica questo file PRIMA di main.js.
   ============================================================ */
(function (global) {
  'use strict';

  var CART = ['ex/', ''];   // cartella "ex" nella radice del sito, poi radice
  var GENERIC = 'generic-1.jpg';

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
    // Ogni esercizio ha la sua foto: e001.jpg, e002.jpg, ... e400.jpg
    if (ex && typeof ex.i === 'number' && ex.i >= 0 && ex.i < 400) {
      return CART[idx] + 'e' + String(ex.i + 1).padStart(3, '0') + '.jpg';
    }
    return CART[idx] + GENERIC;
  }

  function videoUrl(name) {
    var n = String(name || 'esercizio').replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(n + ' esercizio tecnica');
  }

  var idx = 0;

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
    photos: null /* mappa a pattern rimossa: ogni esercizio ha la sua foto */
  };
})(typeof window !== 'undefined' ? window : this);
