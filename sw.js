/* ============================================================
   FORMA — Service Worker (PWA)
   Strategia:
   - App shell (HTML/CSS/JS/icone/manifest): cache-first con
     aggiornamento in background (stale-while-revalidate).
   - Foto esercizi (ex/*.jpg): cache-on-demand: la prima volta che
     guardi un esercizio viene salvata, poi funziona offline.
   - Firebase/API Gemini: SEMPRE rete (nessun cache).
   ============================================================ */
const VERSION='forma-v16';
const SHELL=[
  './','index.html','style.css','main.js','exercises.js','freedb.js','corso.js','media.js',
  'manifest.json','icons/icon-192.png','icons/icon-512.png','icons/icon-512-maskable.png'
];

self.addEventListener('install',ev=>{
  ev.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)).catch(()=>{}));
  self.skipWaiting();
});

self.addEventListener('activate',ev=>{
  ev.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(k=>k!==VERSION).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch',ev=>{
  const url=new URL(ev.request.url);
  if(ev.request.method!=='GET')return;
  // API esterne (Firebase, Gemini, foto web AI): sempre rete
  if(/firestore|googleapis|firebase|identitytoolkit|wikimedia/.test(url.hostname)){
    ev.respondWith(fetch(ev.request).catch(()=>new Response('{"offline":true}',{headers:{'Content-Type':'application/json'}})));
    return;
  }
  // Foto esercizi: cache-on-demand
  if(url.pathname.includes('/ex/')){
    ev.respondWith(
      caches.match(ev.request).then(hit=>hit||fetch(ev.request).then(res=>{
        const copy=res.clone();
        caches.open(VERSION).then(c=>c.put(ev.request,copy));
        return res;
      }).catch(()=>caches.match('ex/generic-1.jpg')))
    );
    return;
  }
  // App shell: stale-while-revalidate
  ev.respondWith(
    caches.match(ev.request).then(hit=>{
      const net=fetch(ev.request).then(res=>{
        if(res && res.status===200 && url.origin===location.origin){
          const copy=res.clone();
          caches.open(VERSION).then(c=>c.put(ev.request,copy));
        }
        return res;
      }).catch(()=>hit);
      return hit||net;
    })
  );
});
