/* ============================================================
   FORMA 400 - media.js  (v3: UNA FOTO DEDICATA PER OGNI ESERCIZIO)
   Ogni esercizio (400 in totale) ha la SUA foto, mai condivisa con
   altri esercizi: il file è ex/eNNN.jpg dove NNN = numero
   dell'esercizio (001-400, lo stesso ordine del database).
   - photo(ex): restituisce SEMPRE il percorso canonico della foto
     (nessuno stato globale: la presenza o assenza della foto di un
     esercizio non influenza gli altri).
   - Se il file manca in ex/, l'evento "error" gestito qui sotto
     prova la radice del sito e infine il segnaposto SVG
     "FORMA 400" (mai l'icona "immagine rotta").
   - videoUrl(name): ricerca video di esecuzione su YouTube.
   NB: index.html carica questo file PRIMA di main.js.
   ============================================================ */
(function (global) {
  'use strict';

  var CANON = 'ex/';          // cartella delle foto nella radice del sito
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
    // Nessuno stato condiviso: ogni immagine parte dal percorso canonico.
    if (ex && typeof ex.i === 'number' && ex.i >= 0 && ex.i < 400) {
      return CANON + 'e' + String(ex.i + 1).padStart(3, '0') + '.jpg';
    }
    return CANON + GENERIC;
  }

  function videoUrl(name) {
    var n = String(name || 'esercizio').replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(n + ' esercizio tecnica');
  }

  /* Motore di recupero: per OGNI immagine che fallisce prova in sequenza
     1) la radice del sito (foto caricate senza cartella) e 2) il segnaposto.
     L'evento "error" sulle immagini non risale alla pagina, ma la fase di
     cattura su window lo vede comunque. */
  global.addEventListener('error', function (ev) {
    var el = ev.target;
    if (!el || el.tagName !== 'IMG') return;
    var src = el.getAttribute('src') || '';
    if (!src || src.indexOf('data:') === 0) return;
    try { ev.stopPropagation(); } catch (e) { /* ignora */ }
    if (src.indexOf(CANON) === 0) {
      // manca in ex/: prova nella radice del sito
      el.src = src.slice(CANON.length);
    } else if (src === CANON + GENERIC) {
      el.src = PLACEHOLDER;               // nemmeno il generico: segnaposto
    } else {
      el.src = PLACEHOLDER;               // foto assente ovunque: segnaposto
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
