/* ============================================================
   FORMA 400 – main.js
   Logica applicativa: generatore schede, calcolatori, area personale,
   dieta, AI Coach e Firebase Cloud Sync (dati SOLO su Firestore).
   Il database esercizi è in exercises.js, le foto/video in media.js
   (entrambi caricati prima di questo file).
   Nota: script 'classico' di proposito (le funzioni devono restare globali
   per gli handler onclick generati a runtime).
   ============================================================ */

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

/* Dizionari Muscoli, Gruppi, Attrezzature */
const MN={
  pe:'Petto',sc:'Dorsali / Schiena',sp:'Spalle',bi:'Bicipiti',tr:'Tricipiti',
  av:'Avambracci',ad:'Addominali / Core',gl:'Glutei',qu:'Quadricipiti',
  fe:'Femorali',po:'Polpacci',trp:'Trapezio',lo:'Lombari'
};
const EQ={
  cl:'Corpo libero / Calisthenics',
  sb:'Sbarra / Parallele / Anelli',
  mn:'Manubri',
  bl:'Bilanciere',
  kb:'Kettlebell',
  cb:'Cavi / Macchine'
};
const LV=['','Principiante','Intermedio','Avanzato'];
const GRP=['Petto','Schiena','Spalle','Braccia','Gambe','Core'];
const GL={
  massa:[4,'8-12',90],
  forza:[5,'3-6',180],
  definizione:[3,'12-15',45],
  salute:[3,'10-12',60],
  resistenza:[3,'15-20',40],
  crossfit:[4,'12-15 / AMRAP',45]
};
const GN={
  massa:'Ipertrofia / Massa',
  forza:'Forza massimale',
  definizione:'Definizione / Tono',
  salute:'Salute & Mobilità',
  resistenza:'Resistenza & Calisthenics',
  crossfit:'CrossFit & WOD Funzionale'
};
const LVN={
  1:'Principiante (Base)',
  2:'Intermedio (Fino a lv. 2)',
  3:'Avanzato (Tutti i 350)'
};



/* ============================================================================
   DATABASE ESERCIZI: spostato in exercises.js (window.FORMA_DB = { GR, D, EX }).
   Alias retro-compatibili usati da tutta la logica qui sotto.
   ============================================================================ */
const FORMA_DB=(typeof window!=='undefined'&&window.FORMA_DB)||{GR:{},D:[],EX:[]};
const GR=FORMA_DB.GR,D=FORMA_DB.D,EX=FORMA_DB.EX;
/* Media reali (media.js): foto per esercizio + link video YouTube */
const FORMA_MEDIA=(typeof window!=='undefined'&&window.FORMA_MEDIA)||{photo:()=>'',videoUrl:n=>'https://www.youtube.com/results?search_query='+encodeURIComponent(n||'esercizio'),generic:''};

$('#ex-count').textContent=EX.length+' ESERCIZI';
/* Numero di esercizi DI BASE del database (mai hardcoded altrove: il conteggio
   reale mostrato all'utente è sempre EX.length, cioè base + esercizi creati con l'AI) */
const EX_BASE_N=EX.length;
/* Normalizza il nome di un esercizio per confronti/anti-duplicati */
const normExName=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
/* Registro locale (WAL) degli esercizi creati con l'AI: scritto IN MODO SINCRONO
   ad ogni salvataggio, così un esercizio appena creato non si perde nemmeno se la
   pagina viene chiusa prima che l'autosave cloud (12s) sia partito. Al riavvio
   viene riunito con la copia cloud: nessun esercizio creato può sparire. */
const WAL_KEY='forma_custom_wal';
function writeCustomWAL(){
  try{localStorage.setItem(WAL_KEY,JSON.stringify((st.customEx||[]).slice(-100)));}catch(e){}
}
function readCustomWAL(){
  try{const a=JSON.parse(localStorage.getItem(WAL_KEY)||'[]');return Array.isArray(a)?a.filter(c=>c&&c.n):[];}catch(e){return [];}
}



/* ============================================================================
   STATO APPLICAZIONE — SOLO CLOUD (Firebase Firestore)
   Nessun dato utente viene salvato nel browser: tutto vive su Firestore nel
   documento users/{uid}, quindi accedendo da qualsiasi dispositivo (email,
   password o account Google) si ritrovano schede, pesate, storico e dieta.
   Nel browser resta soltanto la sessione di login gestita da Firebase Auth.
   ============================================================================ */
let currentUser = null;   // nome visualizzato dell'utente connesso
let currentUid = null;    // uid Firebase dell'account connesso
let cloudEmail = '';      // email dell'account (anche sintetica per username legacy)
let cloudCreated = '';    // data di creazione del profilo
let cloudData = null;     // ultimo payload dati caricato dal cloud
const defaultState = () => ({
  goal:'massa', maxLv:3, nd:4, split:'auto',
  eq:{cl:1,sb:1,mn:1,bl:1,kb:1,cb:1},
  day:0, plan:[], favs:[], q:'', g:'Tutti', e:'Tutti', lv:0, onlyFav:false, onlyCF:false, limit:24,
  theme:'auto', history:[], chatHistory:[], weights:[], wFreq:7, geminiKey:'', dietPrefs:null, dietPlan:null,
  ail:{gk:0,sc:0,sp:0,po:0}, rmRecords:{}, customEx:[],
  /* Sistema METRA PRO: attivazione con codice, progresso corso, certificato.
     schede = archivio multi-scheda (la scheda attiva resta in st.plan). */
  pro:{active:false,code:'',date:''}, corso:{}, wGoal:3,
  schede:[], schedaCur:'',
  bodyProfile: { sex:'m', age:28, w:75, h:178, act:1.55, calGoal:'bulk', watMin:60, watClim:'0', crdSteps:7000, crdGoal:'definizione', rmW:60, rmR:8 }
});

let st = defaultState();

function loadUserState(){
  // Utente connesso -> dati dal cloud; ospite -> valori predefiniti (nulla salvato).
  st = defaultState();
  if(currentUser && cloudData){
    const s = cloudData;
    Object.assign(st, {
      goal:s.goal||'massa', maxLv:s.maxLv||3, nd:s.nd||4, split:s.split||'auto',
      eq:Object.assign({cl:1,sb:1,mn:1,bl:1,kb:1,cb:1},s.eq||{}),
      plan:Array.isArray(s.plan)?s.plan:[], favs:Array.isArray(s.favs)?s.favs:[],
      theme:s.theme||'auto', history:Array.isArray(s.history)?s.history:[],
      chatHistory:Array.isArray(s.chatHistory)?s.chatHistory:[], weights:Array.isArray(s.weights)?s.weights:[], wFreq:Number(s.wFreq)||7,
      geminiKey:typeof s.geminiKey==='string'?s.geminiKey:'',
      dietPrefs:s.dietPrefs||null, dietPlan:s.dietPlan||null,
      ail:(s.ail&&typeof s.ail==='object')?s.ail:{gk:0,sc:0,sp:0,po:0},
      rmRecords:(s.rmRecords&&typeof s.rmRecords==='object')?s.rmRecords:{},
      customEx:Array.isArray(s.customEx)?s.customEx:[],
      pro:(s.pro&&typeof s.pro==='object')?Object.assign({active:false,code:'',date:''},s.pro):{active:false,code:'',date:''},
      corso:(s.corso&&typeof s.corso==='object')?s.corso:{},
      wGoal:Math.min(7,Math.max(1,+s.wGoal||3)),
      schede:Array.isArray(s.schede)?s.schede:[],
      schedaCur:typeof s.schedaCur==='string'?s.schedaCur:'',
      bodyProfile: Object.assign(defaultState().bodyProfile, s.bodyProfile || {})
    });
  }
  if(st.theme!=='auto') document.documentElement.setAttribute('data-theme',st.theme);
  else document.documentElement.removeAttribute('data-theme');
  /* Anti-duplicati nella libreria personale (stesso nome normalizzato) */
  if(Array.isArray(st.customEx)&&st.customEx.length){
    const seen=new Set();
    st.customEx=st.customEx.filter(c=>{const kk=normExName(c&&c.n);if(!kk||seen.has(kk))return false;seen.add(kk);return true;});
  }
  /* Recupera gli esercizi creati con l'AI dal registro locale: anche se il cloud
     li avesse persi (chiusura pagina prima dell'autosave) o non fosse raggiungibile,
     la libreria e il contatore restano corretti già dal primo istante. */
  try{
    const wal=readCustomWAL();
    if(wal.length){
      st.customEx=Array.isArray(st.customEx)?st.customEx:[];
      const seenW=new Set(st.customEx.map(c=>normExName(c.n)));
      let added=0;
      wal.forEach(c=>{const kk=normExName(c.n);if(kk&&!seenW.has(kk)){st.customEx.push(c);seenW.add(kk);added++;}});
      /* Elementi recuperati ma assenti dal cloud: risincronizza al più presto */
      if(added&&currentUid&&window.FormaCloud&&window.FormaCloud.available()){
        setTimeout(()=>{try{const p=currentPayload();cloudData=p;window.FormaCloud.queueSave(currentUid,{username:currentUser,email:cloudEmail,created:cloudCreated,data:p});}catch(e){}},0);
      }
    }
  }catch(e){}
  migrateSchede();
  mergeCustom();
}

function applyProfileInputs(){
  const bp = st.bodyProfile || defaultState().bodyProfile;
  if(currentUser){
    // Nell'area personale (e nei calcolatori quando l'utente è loggato) ripristina i dati salvati sul profilo
    if($('#cal-sex')) $('#cal-sex').value = bp.sex || 'm';
    if($('#cal-age')) $('#cal-age').value = bp.age ?? 28;
    if($('#cal-w'))   $('#cal-w').value   = bp.w ?? 75;
    if($('#cal-h'))   $('#cal-h').value   = bp.h ?? 178;
    if($('#cal-act')) $('#cal-act').value = String(bp.act ?? 1.55);
    if($('#cal-goal')) $('#cal-goal').value = bp.calGoal || 'bulk';
    if($('#wat-w'))   $('#wat-w').value   = bp.w ?? 75;
    if($('#wat-min')) $('#wat-min').value = bp.watMin ?? 60;
    if($('#wat-clim')) $('#wat-clim').value = String(bp.watClim ?? '0');
    if($('#crd-age')) $('#crd-age').value = bp.age ?? 28;
    if($('#crd-steps')) $('#crd-steps').value = bp.crdSteps ?? 7000;
    if($('#crd-goal')) $('#crd-goal').value = bp.crdGoal || 'definizione';
    if($('#rm-w'))    $('#rm-w').value    = bp.rmW ?? 60;
    if($('#rm-r'))    $('#rm-r').value    = bp.rmR ?? 8;
  } else {
    // Nell'area generale pubblica lascia sempre i valori generici standard
    if($('#cal-sex')) $('#cal-sex').value = 'm';
    if($('#cal-age')) $('#cal-age').value = 28;
    if($('#cal-w'))   $('#cal-w').value   = 75;
    if($('#cal-h'))   $('#cal-h').value   = 178;
    if($('#cal-act')) $('#cal-act').value = '1.55';
    if($('#cal-goal')) $('#cal-goal').value = 'bulk';
    if($('#wat-w'))   $('#wat-w').value   = 75;
    if($('#wat-min')) $('#wat-min').value = 60;
    if($('#wat-clim')) $('#wat-clim').value = '0';
    if($('#crd-age')) $('#crd-age').value = 28;
    if($('#crd-steps')) $('#crd-steps').value = 7000;
    if($('#crd-goal')) $('#crd-goal').value = 'definizione';
    if($('#rm-w'))    $('#rm-w').value    = 60;
    if($('#rm-r'))    $('#rm-r').value    = 8;
  }
  if(typeof calcCalories === 'function') calcCalories();
  if(typeof calcWater === 'function') calcWater();
  if(typeof calcCardio === 'function') calcCardio();
  if(typeof calc1RM === 'function') calc1RM();
}

/* Migrazione una tantum dei dati salvati nel browser dalle versioni precedenti
   dell'app: al primo login vengono caricati sul cloud e poi rimossi. */
function takeLegacyLocalData(ident, uid){
  let db = null;
  try{ db = JSON.parse(localStorage.getItem('forma_users_v1') || 'null'); }catch(e){ return null; }
  if(!db || typeof db !== 'object') return null;
  const id = String(ident || '').trim().toLowerCase();
  for(const k in db){
    const r = db[k];
    if(!r || !r.data) continue;
    if(uid && r.uid === uid) return r;
    if(id && (k === id || String(r.email || '').toLowerCase() === id)) return r;
  }
  return null;
}
function purgeLegacyLocalKeys(){
  ['forma_users_v1','forma_active_user','forma_public_v1','forma_v3','forma_migrated_v1','forma_gemini_key'].forEach(k=>{
    try{ localStorage.removeItem(k); }catch(e){}
  });
}

loadUserState();

const save=()=>{
  // Cloud only: ogni modifica viene accodata (max una scrittura ogni 12s) e
  // scritta su Firestore in users/{uid}: la persistenza su cloud è PRO.
  syncScheda();          // la scheda attiva resta sempre specchiata nell'archivio
  writeCustomWAL(); // gli esercizi creati con l'AI sono preziosi: registro locale sincrono
  const payload = currentPayload();
  if(currentUid && isPro() && window.FormaCloud && window.FormaCloud.available()){
    cloudData = payload;
    window.FormaCloud.queueSave(currentUid, { username: currentUser, email: cloudEmail, created: cloudCreated, data: payload });
  }
  updateBadges();
};

function updateAuthUI(){
  const btn = $('#auth-btn');
  const lockBox = $('#personal-lock');
  const areaBox = $('#personal-area');
  const sessionBar = $('#user-session-bar');
  if(!btn || !lockBox || !areaBox) return;

  if(currentUser){
    btn.classList.add('logged');
    btn.innerHTML = `👤 ${esc(currentUser)}`;
    btn.title = 'Profilo attivo: ' + currentUser;
    lockBox.style.display = 'none';
    if(sessionBar){
      sessionBar.innerHTML = `
        <div>👤 Spazio personale di <b>${esc(currentUser)}</b> <span class="mu">• Account cloud: dati sincronizzati su tutti i dispositivi (${st.weights.length} pesate, ${st.history.length} allenamenti)</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="chip" id="export-profile-btn" style="color:var(--pri);font-size:12px;padding:5px 12px" title="Scarica backup completo di credenziali, schede, pesate, storico e dieta">💾 Esporta Profilo (.json)</button>
          <button class="chip" id="import-profile-btn" style="font-size:12px;padding:5px 12px" title="Carica un file backup profilo JSON">📂 Importa Profilo</button>
          <button class="chip" id="logout-btn" style="color:var(--hl);font-size:12px;padding:5px 12px">🚪 Esci (Blocca area)</button>
        </div>`;
    }
  } else {
    btn.classList.remove('logged');
    btn.innerHTML = '🔒 Accedi';
    btn.title = 'Accedi al tuo spazio personale';
    lockBox.style.display = 'grid';
  }
  /* Il gated PRO decide quale box è visibile: login -> pro-lock -> area personale */
  proUI();
  if(typeof updateGoogleBtn === 'function') updateGoogleBtn();
}

let authMode = 'login';
function openAuthModal(mode = 'login'){
  authMode = mode;
  $('#auth-err').style.display = 'none';
  $('#auth-user').value = '';
  $('#auth-pass').value = '';
  $('#tab-login').classList.toggle('on', mode === 'login');
  $('#tab-reg').classList.toggle('on', mode === 'register');
  $('#auth-title').textContent = mode === 'login' ? 'Accedi al tuo Spazio Personale' : 'Crea Profilo Personale';
  $('#auth-submit').textContent = mode === 'login' ? '🔓 Entra nello spazio personale' : '✨ Crea profilo e accedi';
  $('#auth-dlg').showModal();
  setTimeout(()=>$('#auth-user').focus(), 50);
}

function updateBadges(){
  const totEx=st.plan.reduce((a,d)=>a+d.x.length,0);
  $('#nav-badge').textContent=totEx?`(${totEx})`:'';
  $('#fav-cnt').textContent=st.favs.length;
  updateExCount();
  if(typeof renderDash==='function')try{renderDash()}catch(e){}
}
/* Contatore esercizi REALE (400 di base + quelli creati con l'AI): aggiorna ogni riferimento visibile */
function updateExCount(){
  const n=EX.length;
  document.querySelectorAll('.exn').forEach(el=>el.textContent=n);
  const ec=$('#ex-count'); if(ec) ec.textContent=n+' ESERCIZI';
  const q=$('#q'); if(q) q.placeholder='🔍 Cerca tra '+n+' esercizi (es. crossfit, thruster, clean, muscle up, planche...)';
  const cq=$('#custom-q'); if(cq) cq.placeholder='✨ Esercizio non presente tra i '+n+' della libreria? Scrivi il nome (es. Zercher carry) e lo crea l\'AI con foto';
}

const toast=m=>{
  const t=$('#ts');t.textContent=m;t.classList.add('on');
  clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2600);
};
const chip=(a,txt,on)=>`<button class="chip${on?' on':''}" ${a} aria-pressed="${!!on}">${txt}</button>`;

/* ============================================================================
   SISTEMA METRA PRO
   L'accesso PRO si attiva con un codice distribuito manualmente da Ahmed
   Darwish. Nel codice sorgente esistono SOLO gli hash SHA-256 dei codici
   validi (mai i codici in chiaro): attivare un codice significa verificare
   che il suo hash sia in lista. L'attivazione viene salvata sul profilo
   cloud e vale su ogni dispositivo.
   Per creare nuovi codici: usa lo strumento offline "generatore-codici-pro"
   incluso nella cartella admin/ (da NON caricare online).
   ============================================================================ */
const PRO_HASHES=[
  '9e4717a768e220a7252ee70fc206c0b8497cf2ceeb0a11b9dd96e58ce67f07df',
  'eda83b87d6b7b917c979314ccc1d39c457c03326c7d48dbdeec4f8db6091fd0a',
  'a2337678cc10cee49219706efb638dfe6b0cbaf710d2b2ffea2d760d1c46be19',
  '24b5da59cc7a5c86856b1948bea5009053c26aca9a06d6c422ebca47af8148ed',
  '7fecd6d6ba86ad492fab0effd5be444f23eb109fb3b60d26245450c1d84a2492',
  'e86735721f1646a8e0e9d3f351246eb7634aed67e64843d0f0aaf90a41efd6c2',
  '662e7e1a0d19c2ca3f07354849d6a599d3d7916b643f14b2f02b19f391094009',
  '6b544955b15370872b9f7ea1ec485e05df78e97b0e99945001e9f737c06a26b2',
  'dd8b8853bdf314f54df3f410af87516d3ce8b66978be7a77787bf0787487a81c',
  'e5222b96b65feea4fff884da8264f0b7faae31347ea2aa26b2f3609334071e1c'
];
/* SHA-256 sincrono (compatto, pubblico dominio — variante della implementazione
   standard di sha256.js): serve per la verifica dei codici PRO senza API async. */
function sha256hex(ascii){
  function rightRotate(v,a){return (v>>>a)|(v<<(32-a));}
  const mathPow=Math.pow,maxWord=mathPow(2,32);
  const words=[],asciiBitLength=ascii.length*8;
  let hash=sha256hex.h=sha256hex.h||[],k=sha256hex.k=sha256hex.k||[],primeCounter=k.length;
  const isComposite={};
  for(let candidate=2;primeCounter<64;candidate++){
    if(!isComposite[candidate]){
      for(let i=0;i<313;i+=candidate)isComposite[i]=candidate;
      hash[primeCounter]=(mathPow(candidate,.5)*maxWord)|0;
      k[primeCounter++]=(mathPow(candidate,1/3)*maxWord)|0;
    }
  }
  ascii+='\x80';
  while(ascii.length%64-56)ascii+='\x00';
  for(let i=0;i<ascii.length;i++){
    const j=ascii.charCodeAt(i);
    if(j>>8)return; // solo ASCII: i codici PRO sono A-Z0-9 e trattini
    words[i>>2]|=j<<((3-i)%4)*8;
  }
  words[words.length]=(asciiBitLength/maxWord)|0;
  words[words.length]=asciiBitLength;
  for(let j=0;j<words.length;){
    const w=words.slice(j,j+=16);
    const oldHash=hash.slice(0,8);
    for(let i=0;i<64;i++){
      const w15=w[i-15],w2=w[i-2];
      const a=hash[0],e=hash[4];
      const temp1=hash[7]
        +(rightRotate(e,6)^rightRotate(e,11)^rightRotate(e,25))
        +((e&hash[5])^((~e)&hash[6]))+k[i]
        +(w[i]=(i<16)?w[i]:(
          w[i-16]
          +(rightRotate(w15,7)^rightRotate(w15,18)^(w15>>>3))
          +w[i-7]
          +(rightRotate(w2,17)^rightRotate(w2,19)^(w2>>>10))
        )|0);
      const temp2=(rightRotate(a,2)^rightRotate(a,13)^rightRotate(a,22))
        +((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
      hash=[(temp1+temp2)|0].concat(hash);
      hash[4]=(hash[4]+temp1)|0;
    }
    hash=hash.map((v,i)=>(v+oldHash[i])|0);
  }
  let out='';
  for(let i=0;i<8;i++){
    for(let j=3;j+1;j--){
      const b=(hash[i]>>(j*8))&255;
      out+=((b<16)?'0':'')+b.toString(16);
    }
  }
  sha256hex.h=[];sha256hex.k=[];
  return out;
}
function normProCode(s){return String(s||'').toUpperCase().replace(/\s+/g,'').replace(/[^A-Z0-9-]/g,'');}
const isPro=()=>!!(st.pro&&st.pro.active&&currentUser);
function activatePro(raw){
  const code=normProCode(raw);
  if(!code){toast('Scrivi il codice PRO ricevuto.');return false;}
  const h=sha256hex(code);
  if(!h||!PRO_HASHES.includes(h)){
    toast('⛔ Codice PRO non valido. Controlla e riprova (es. METRA-XXXX-XXXX).');
    return false;
  }
  st.pro={active:true,code,date:todayStr()};
  save();proUI();
  renderCourse();
  toast('⭐ PRO attivato! Corso Sistema METRA e spazio personale sbloccati.');
  return true;
}
/* Tutte le UI che dipendono dallo stato PRO (badge, gate, sezioni) */
function proUI(){
  const badge=$('#pro-badge'); if(badge)badge.style.display=isPro()?'inline-flex':'none';
  const btn=$('#pro-btn');
  if(btn){
    btn.innerHTML=isPro()?'⭐ PRO':'⭐ PRO';
    btn.classList.toggle('pro-on',isPro());
    btn.title=isPro()?'Sistema METRA PRO attivo':'Attiva il Sistema METRA PRO con il tuo codice';
  }
  /* Area Personale: tre stati — non loggato (lock), loggato senza PRO (teaser PRO), PRO */
  const lock=$('#personal-lock'); if(lock)lock.style.display=(!currentUser)?'grid':'none';
  const proLock=$('#pro-lock'); if(proLock)proLock.style.display=(currentUser&&!isPro())?'grid':'none';
  const area=$('#personal-area'); if(area)area.style.display=isPro()?'block':'none';
  const corsoGate=$('#corso-lock'); if(corsoGate)corsoGate.style.display=isPro()?'none':'grid';
  const corsoBody=$('#corso-body'); if(corsoBody)corsoBody.style.display=isPro()?'block':'none';
  const heroPro=$('#hero-pro-chip'); if(heroPro)heroPro.style.display=isPro()?'none':'';
  if(typeof renderCourse==='function')try{renderCourse()}catch(e){}
  if(typeof renderDash==='function')try{renderDash()}catch(e){}
}
/* Dialog attivazione PRO (riutilizzabile da ogni punto gated) */
function openProModal(reason){
  const d=$('#pro-dlg');
  if(!d){
    if(isPro())return;
    toast('⭐ Funzione PRO: attiva il Sistema METRA dal pulsante ⭐ in alto.');
    openAuthModal('login');
    return;
  }
  if(isPro())return;
  const r=$('#pro-reason'); if(r&&reason)r.textContent=reason;
  if(currentUser){
    $('#pro-step-login').style.display='none';
    $('#pro-step-code').style.display='block';
    setTimeout(()=>$('#pro-code')&&$('#pro-code').focus(),60);
  }else{
    $('#pro-step-login').style.display='block';
    $('#pro-step-code').style.display='none';
  }
  d.showModal();
}

/* ============================================================================
   MULTI-SCHEDA (archivio): st.plan resta SEMPRE la scheda attiva; st.schede
   conserva tutte le schede (Palestra/Casa, A/B...). Ogni save() sincronizza.
   ============================================================================ */
function migrateSchede(){
  if(!Array.isArray(st.schede))st.schede=[];
  if(!st.schede.length){
    st.schede=[{id:'s1',n:'Scheda 1',plan:Array.isArray(st.plan)?st.plan:[],day:st.day||0}];
    st.schedaCur='s1';
  }
  if(!st.schede.find(s=>s.id===st.schedaCur))st.schedaCur=st.schede[0].id;
}
function schedaIdx(){return st.schede.findIndex(s=>s.id===st.schedaCur);}
function syncScheda(){
  migrateSchede();
  const i=schedaIdx();
  if(i>-1){st.schede[i].plan=st.plan;st.schede[i].day=st.day;}
}
function schedaSwitcherHTML(){
  if(!Array.isArray(st.schede)||st.schede.length<1)return '';
  const cur=st.schede[schedaIdx()]||{n:'Scheda'};
  return `<div class="scheda-bar">
    <span class="mu" style="font-size:12px">🗂 Schede:</span>
    ${st.schede.map(s=>`<button class="chip${s.id===st.schedaCur?' on':''}" data-scheda-switch="${s.id}" title="Passa a questa scheda">${esc(s.n)}</button>`).join('')}
    <button class="chip" data-scheda-add title="Crea una nuova scheda vuota">＋</button>
    <button class="chip" data-scheda-rename title="Rinomina la scheda attuale">✏️</button>
    ${st.schede.length>1?`<button class="chip" data-scheda-del style="color:var(--hl)" title="Elimina la scheda attuale">🗑</button>`:''}
  </div>`;
}
function switchScheda(id){
  syncScheda();
  const t=st.schede.find(s=>s.id===id); if(!t)return;
  st.schedaCur=id; st.plan=t.plan||[]; st.day=t.day||0;
  save(); cfg(); lib(); plan();
  toast('📋 Scheda "'+t.n+'" caricata');
}
function addScheda(){
  syncScheda();
  const id='s'+Date.now().toString(36);
  st.schede.push({id,n:'Scheda '+(st.schede.length+1),plan:[],day:0});
  st.schedaCur=id; st.plan=[]; st.day=0;
  save(); cfg(); plan();
  toast('✅ Nuova scheda creata: aggiungi giorni ed esercizi');
}
function delScheda(){
  if(st.schede.length<=1)return toast('Serve almeno una scheda');
  const i=schedaIdx(); const del=st.schede[i];
  st.schede.splice(i,1);
  st.schedaCur=st.schede[0].id;
  st.plan=st.schede[0].plan||[]; st.day=st.schede[0].day||0;
  save(); plan();
  toast('🗑 Scheda "'+del.n+'" eliminata');
}
function renameScheda(){
  migrateSchede();
  const t=st.schede[schedaIdx()]; if(!t)return;
  const n=prompt('Nome della scheda:',t.n);
  if(n&&n.trim()){t.n=n.trim().slice(0,30);syncScheda();save();plan();}
}

/* ============================================================================
   DASHBOARD PROGRESSI: tonnellaggio, pesate, PR, streak e obiettivo settimanale.
   Grafici SVG puro (nessuna libreria esterna): leggeri e offline.
   ============================================================================ */
const MESI_IT={gen:0,feb:1,mar:2,apr:3,mag:4,giu:5,lug:6,ago:7,set:8,ott:9,nov:10,dic:11};
function parseHistDate(s,ts){
  if(ts)return new Date(ts);
  const m=String(s||'').match(/(\d{1,2})\s+([a-zA-Zàè]{3})\.?\s+(\d{4})/);
  if(m&&MESI_IT[m[2].toLowerCase().slice(0,3)]!=null)return new Date(+m[3],MESI_IT[m[2].toLowerCase().slice(0,3)],+m[1]);
  return null;
}
function weekKey(d){const dt=new Date(d);dt.setHours(0,0,0,0);dt.setDate(dt.getDate()-((dt.getDay()+6)%7));return dt.getTime();}
function svgBars(vals,labels,col){
  const w=560,h=180,pad=30,n=Math.max(1,vals.length);
  const mx=Math.max(...vals,1);
  const slot=(w-pad*2)/n, bw=Math.min(40,slot-10);
  const bars=vals.map((v,i)=>{
    const x=pad+i*slot+(slot-bw)/2;
    const bh=Math.max(2,(v/mx)*(h-56));
    const y=h-34-bh;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="6" fill="${col||'var(--pri)'}"></rect>
      <text x="${(x+bw/2).toFixed(1)}" y="${(y-6).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--mu)">${v>0?v:''}</text>
      <text x="${(x+bw/2).toFixed(1)}" y="${(h-16).toFixed(1)}" text-anchor="middle" font-size="9" fill="var(--mu)">${labels[i]||''}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" preserveAspectRatio="xMidYMid meet">${bars}</svg>`;
}
function svgLine(vals,labels,col){
  const w=560,h=180,pad=30,n=Math.max(1,vals.length);
  let mn=Math.min(...vals),mx=Math.max(...vals);
  if(mn===mx){mn-=1;mx+=1;}
  const span=mx-mn;
  const pts=vals.map((v,i)=>[pad+i*((w-pad*2)/Math.max(1,n-1)),20+(1-(v-mn)/span)*(h-64)]);
  const path=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  const area='M'+pts[0][0].toFixed(1)+' '+(h-34)+' '+pts.map(p=>('L'+p[0].toFixed(1)+' '+p[1].toFixed(1))).join(' ')+' L'+pts[pts.length-1][0].toFixed(1)+' '+(h-34)+' Z';
  const dots=pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="${col||'var(--pri)'}"></circle>`+
    (labels[i]?`<text x="${p[0].toFixed(1)}" y="${(h-16).toFixed(1)}" text-anchor="middle" font-size="9" fill="var(--mu)">${labels[i]}</text>`:'')+
    (i===pts.length-1?`<text x="${p[0].toFixed(1)}" y="${(p[1]-12).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="800" fill="var(--ink)">${vals[vals.length-1]}</text>`:'')).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" preserveAspectRatio="xMidYMid meet"><path d="${area}" fill="${col||'var(--pri)'}" opacity="0.10"></path><path d="${path}" fill="none" stroke="${col||'var(--pri)'}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></path>${dots}</svg>`;
}
function renderDash(){
  const wrap=$('#dash-wrap'); if(!wrap)return;
  const hist=Array.isArray(st.history)?st.history.slice(0,14):[];
  const totVol=(Array.isArray(st.history)?st.history:[]).reduce((a,h)=>a+(+h.vol||0),0);
  /* streak: settimane consecutive (dal calendario) con almeno wGoal sessioni */
  const wk={};
  (Array.isArray(st.history)?st.history:[]).forEach(h=>{const d=parseHistDate(h.date,h.ts);if(d){const k=weekKey(d);wk[k]=(wk[k]||0)+1;}});
  let streak=0,cur=weekKey(new Date());
  if(wk[cur]>=st.wGoal){streak++;}
  for(let i=1;i<60;i++){
    const k=cur-i*7*86400000;
    if(wk[k]>=st.wGoal)streak++;else break;
  }
  /* obiettivo settimanale: sessioni della settimana corrente */
  const thisWeek=wk[weekKey(new Date())]||0;
  const goalPct=Math.min(100,Math.round(thisWeek/st.wGoal*100));
  /* grafici */
  const vol=hist.map(h=>Math.round(+h.vol||0));
  const volLbl=hist.map(h=>{const d=parseHistDate(h.date,h.ts);return d?d.getDate()+'/'+(d.getMonth()+1):'';}).reverse().slice(-12);
  const vols=vol.slice(0,12).reverse();
  const ws=(Array.isArray(st.weights)?st.weights:[]).slice(-14);
  const wVals=ws.map(x=>+x.w||0);
  const wLbls=ws.map(x=>{if(x.date){const d=parseHistDate(x.date,x.ts);if(d)return d.getDate()+'/'+(d.getMonth()+1);}return '';});
  const prs=Object.keys(st.rmRecords||{}).filter(i=>EX[i]).sort((a,b)=>st.rmRecords[b].rm-st.rmRecords[a].rm).slice(0,8);
  const curW=(Array.isArray(st.weights)&&st.weights.length)?st.weights[st.weights.length-1].w:'—';
  wrap.innerHTML=`
    <div class="dash-kpis">
      <div class="kpi"><b>${streak}</b><span>settimane di streak</span></div>
      <div class="kpi"><b>${totVol.toLocaleString('it-IT')} kg</b><span>tonnellaggio totale</span></div>
      <div class="kpi"><b>${curW}${curW!=='—'?' kg':''}</b><span>peso attuale</span></div>
      <div class="kpi"><b>${(Array.isArray(st.history)?st.history:[]).length}</b><span>sessioni registrate</span></div>
    </div>
    <div class="dash-goal">
      <div>
        <h4>🎯 Obiettivo settimanale: ${thisWeek}/${st.wGoal} sessioni</h4>
        <div class="prog-bar big"><i style="width:${goalPct}%"></i></div>
        <p class="mu" style="font-size:12px;margin:6px 0 0">${goalPct>=100?'✅ Obiettivo settimanale raggiunto: continua così!':'Manca(n) '+Math.max(0,st.wGoal-thisWeek)+' sessione/i: anche una seduta breve conta.'}</p>
      </div>
      <div class="chips">${[2,3,4,5,6].map(n=>chip(`data-wgoal="${n}"`,n+'x/sett',st.wGoal==n)).join('')}</div>
    </div>
    <div class="dash-grid">
      <div class="dash-card"><h4>📊 Tonnellaggio per sessione (ultime 12)</h4>${vols.length?svgBars(vols,volLbl):'<p class="mu">Concludi e salva un allenamento per iniziare a vedere i progressi.</p>'}</div>
      <div class="dash-card"><h4>⚖️ Peso corporeo</h4>${wVals.length>1?svgLine(wVals,wLbls):'<p class="mu">Registra almeno due pesate nell\'Area Personale per il grafico.</p>'}</div>
      <div class="dash-card"><h4>🏆 Primati personali (registro massimali)</h4>${prs.length?`<div class="rm-list">${prs.map(i=>`<div class="rm-item"><div><b>${EX[i].n}</b><div class="mu" style="font-size:11px">${st.rmRecords[i].w} kg × ${st.rmRecords[i].r} reps${st.rmRecords[i].date?' • '+esc(st.rmRecords[i].date):''}</div></div><b style="color:var(--pri)">${st.rmRecords[i].rm} kg</b></div>`).join('')}</div>`:'<p class="mu">Registra un massimale (dal modal esercizio o dal calcolatore 1RM) per costruire la tua classifica PR.</p>'}</div>
    </div>
    <div class="mn" style="margin-top:14px">
      <button class="chip" data-csv>📄 Esporta storico (CSV)</button>
      <button class="chip" onclick="window.print()">🖨️ Stampa dashboard</button>
    </div>`;
}

/* ============================================================================
   MODALITÀ ALLENAMENTO: segue la seduta serie per serie a schermo intero.
   ============================================================================ */
let wo=null;
function openWorkout(){
  const d=st.plan[st.day];
  if(!d||!d.x.length)return toast('La scheda del giorno è vuota: aggiungi esercizi prima');
  wo={ex:0,ser:0};
  $('#workout-mode').classList.add('on');
  renderWorkout();
}
function closeWorkout(){wo=null;$('#workout-mode').classList.remove('on');}
function woTarget(r,j){
  const sv=(r.sets||[])[j];
  if(sv&&(sv.w>0||sv.reps>0))return {kg:sv.w,reps:sv.reps};
  const sug=suggestSets(r,wo.ex);
  if(sug&&sug[j])return sug[j];
  return {kg:'',reps:''};
}
function renderWorkout(){
  const box=$('#wo-body'); if(!box||!wo)return;
  const d=st.plan[st.day];
  if(!d||wo.ex>=d.x.length){
    const totSerie=d?d.x.reduce((a,r)=>a+(+r.s||0),0):0;
    box.innerHTML=`<div class="wo-done">
      <div style="font-size:64px">🎉</div>
      <h2>Allenamento completato!</h2>
      <p class="mu">${totSerie} serie nel giorno "${esc(d?d.n:'')}" — registrane il risultato nello storico.</p>
      <button class="btn" data-wo-finish>🏆 Concludi & Salva</button>
      <button class="chip" data-wo-close>Chiudi senza salvare</button>
    </div>`;
    return;
  }
  const r=d.x[wo.ex], e=EX[r.i], n=Math.max(1,+r.s||3);
  const tg=woTarget(r,wo.ser);
  const fatte=d.x.slice(0,wo.ex).reduce((a,rr)=>a+(+rr.s||0),0)+wo.ser;
  const totSerie=d.x.reduce((a,rr)=>a+(+rr.s||0),0);
  const donePct=Math.round(fatte/totSerie*100);
  box.innerHTML=`
    <div class="wo-prog"><i style="width:${donePct}%"></i></div>
    <p class="mu" style="text-align:center;margin:14px 0 0">Serie <b>${wo.ser+1}/${n}</b> — esercizio ${wo.ex+1}/${d.x.length} • ${donePct}% della seduta</p>
    <div class="wo-card">
      <img src="${photoOf(e)}" alt="${esc(e.n)}" onerror="this.onerror=null;this.src=FORMA_MEDIA.generic">
      <div><h2>${e.n}</h2><p class="mu">${e.m.map(m=>MN[m]).slice(0,3).join(', ')} • recupero ${r.t||60}s</p></div>
    </div>
    <div class="wo-target">
      <div class="wo-in"><label>Carico (kg)</label><input type="number" step="0.5" id="wo-w" value="${tg.kg!==''?esc(tg.kg):''}" placeholder="${tg.kg!==''?'':'libero'}"></div>
      <div class="wo-x">×</div>
      <div class="wo-in"><label>${isIso(e)?'Secondi':'Reps'}</label><input type="number" id="wo-r" value="${tg.reps!==''?esc(tg.reps):''}" placeholder="—"></div>
      ${tg.kg!==''&&tg.reps!==''?`<span class="wo-hint mu">obiettivo: ${tg.kg} kg × ${tg.reps}</span>`:''}
    </div>
    <div class="wo-actions">
      <button class="btn" data-wo-next>✓ Serie completata</button>
      <button class="chip" data-wo-skip title="Salta al prossimo esercizio">⏭ Salta esercizio</button>
      <button class="chip" data-wo-close>✕ Chiudi</button>
    </div>`;
}
function woNext(salva){
  const d=st.plan[st.day]; const r=d.x[wo.ex];
  if(salva){
    r.sets=r.sets||[];
    const wv=+$('#wo-w').value||0, rv=+$('#wo-r').value||0;
    r.sets[wo.ser]=r.sets[wo.ser]||{};
    if(wv)r.sets[wo.ser].w=wv;
    if(rv)r.sets[wo.ser].reps=rv;
    r.done=true;
  }
  const rest=+r.t||60;
  wo.ser++;
  if(wo.ser>=(+r.s||3)){
    wo.ex++;wo.ser=0;
    if(wo.ex<d.x.length)toast('Prossimo esercizio: '+EX[d.x[wo.ex].i].n);
  }else if(salva&&rest>0){
    startTimer(rest); // recupero automatico tra le serie
  }
  try{save()}catch(e){}
  renderWorkout();
}

/* ============================================================================
   CORSO SISTEMA METRA (PRO): moduli, quiz, progresso e certificato.
   I contenuti sono in corso.js (window.FORMA_CORSO), le fonti citate per modulo.
   ============================================================================ */
function renderCourse(){
  const body=$('#corso-body'); if(!body)return;
  if(!isPro()){ body.innerHTML=''; body.style.display='none'; return; } // niente contenuto nel DOM senza PRO
  const C=window.FORMA_CORSO; if(!C)return;
  const tot=C.moduli.length;
  const done=C.moduli.filter(m=>st.corso&&st.corso[m.id]&&st.corso[m.id].done).length;
  const pct=Math.round(done/tot*100);
  body.innerHTML=`
    <div class="corso-head">
      <div>
        <h3>${esc(C.titolo)}</h3>
        <p class="mu">${esc(C.sub)}</p>
        <div class="prog-bar big" style="max-width:340px"><i style="width:${pct}%"></i></div>
        <p class="mu" style="font-size:12px;margin:4px 0 0">${done}/${tot} moduli completati (${pct}%)</p>
      </div>
      <div class="cert-mini">${done>=tot?'🏆':'📚'}</div>
    </div>
    ${C.moduli.map((m,i)=>{
      const s=(st.corso||{})[m.id]||{};
      return `<details class="corso-mod${s.done?' done':''}"${s.done?' open':''}>
        <summary>
          <span class="mod-num">${s.done?'✅':i+1}</span>
          <span class="mod-tt"><b>${esc(m.t)}</b><span class="mu">${esc(m.min)} min lettura${s.done?' • quiz '+s.score+'/'+m.quiz.length:''}</span></span>
        </summary>
        <div class="corpo">
          <p class="mod-goal">🎯 ${esc(m.goal)}</p>
          ${m.corpo}
          <div class="punti"><h5>💡 Da ricordare</h5><ul>${m.punti.map(p=>`<li>${p}</li>`).join('')}</ul></div>
          <p class="fonte">📚 <b>Fonti:</b> ${m.fonte}</p>
          <div class="quiz" data-quiz="${m.id}">
            <h5>📝 Quiz — rispondi e verifica</h5>
            ${m.quiz.map((q,qi)=>`<div class="q"><p><b>${qi+1}.</b> ${esc(q.q)}</p>${q.opts.map((o,oi)=>`<label class="q-opt"><input type="radio" name="qz-${m.id}-${qi}" value="${oi}"><span>${esc(o)}</span></label>`).join('')}</div>`).join('')}
            <div class="q-res mu"></div>
            <button class="btn" data-quiz-check="${m.id}">Verifica risposte</button>
          </div>
        </div>
      </details>`;
    }).join('')}
    ${done>=tot?`
    <div class="cert">
      <div style="font-size:44px">🏆</div>
      <h3>Certificato Sistema METRA</h3>
      <p class="mu">Metodo e strumento, ora sono tuoi: programmi, misuri e progressi con criterio scientifico.</p>
      <div class="cert-card">
        <span class="cert-logo">METRA</span>
        <b>${esc(currentUser||'Atleta')}</b>
        <span>ha completato il corso <b>Sistema METRA</b> by Ahmed Darwish</span>
        <span class="mu">${todayStr()}</span>
      </div>
      <button class="btn" onclick="window.print()">🖨️ Stampa / salva PDF</button>
    </div>`:'<p class="mu" style="text-align:center">Completa tutti i moduli e supera i quiz per sbloccare il <b>certificato Sistema METRA</b>.</p>'}`;
}

/* Esportazione CSV dello storico (no lock-in: i dati sono dell'utente) */
function exportCSV(){
  const rows=[['data','giorno','serie','tonnellaggio_kg']];
  (Array.isArray(st.history)?st.history:[]).forEach(h=>rows.push([h.date,h.day,h.sets,h.vol]));
  rows.push([]);
  rows.push(['data','peso_kg']);
  (Array.isArray(st.weights)?st.weights:[]).forEach(w=>rows.push([w.date,w.w]));
  const csv=rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(',')).join('\n');
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='forma_storico_'+todayStr()+'.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('📄 Storico esportato in CSV');
}


function cfg(){
  const SPLITS={
    auto:'Automatica (Consigliata)',
    fb:'Full Body',
    ul:'Upper / Lower',
    ppl:'Push / Pull / Legs',
    arnold:'Arnold Split (Petto-Schiena / Spalle-Braccia / Gambe)',
    ap:'Anterior / Posterior (Catena Anteriore / Posteriore)',
    bro:'Monofrequenza (Bro Split)',
    cali:'Calisthenics & Skills',
    crossfit:'CrossFit / WOD (MetCon & Pesistica)'
  };
  $('#cg').innerHTML=Object.keys(GN).map(g=>chip(`data-goal="${g}"`,GN[g],st.goal==g)).join('');
  $('#clv').innerHTML=[1,2,3].map(l=>chip(`data-maxlv="${l}"`,LVN[l],st.maxLv==l)).join('');
  $('#cd').innerHTML=[2,3,4,5,6].map(n=>chip(`data-nd="${n}"`,n+' giorni',st.nd==n)).join('');
  $('#csplit').innerHTML=Object.keys(SPLITS).map(k=>chip(`data-split="${k}"`,SPLITS[k],st.split==k)).join('');
  $('#ce').innerHTML=Object.keys(EQ).map(e=>chip(`data-eq="${e}"`,EQ[e],st.eq[e])).join('');
  if($('#ca')) $('#ca').innerHTML=Object.keys(AIL).map(k=>chip(`data-ail="${k}"`,AIL[k].label,st.ail&&st.ail[k])).join('');

  $('#fg').innerHTML=['Tutti',...GRP].map(g=>chip(`data-k="g" data-v="${g}"`,g,st.g==g)).join('');
  $('#fe').innerHTML=['Tutti',...Object.keys(EQ)].map(e=>chip(`data-k="e" data-v="${e}"`,e=='Tutti'?'Tutti':EQ[e],st.e==e)).join('');
  $('#fv').innerHTML=[0,1,2,3].map(l=>chip(`data-k="lv" data-v="${l}"`,l?LV[l]:'Ogni livello',st.lv==l)).join('');
  $('#fml').innerHTML=Object.keys(AIL).map(k=>chip(`data-ail="${k}"`,AIL[k].label,st.ail&&st.ail[k])).join('');
  $('#fav-filter').classList.toggle('fav-on',st.onlyFav);
  if($('#cf-filter')) $('#cf-filter').classList.toggle('on',st.onlyCF);
  updateBadges();
}

/* Render Libreria Esercizi */
function lib(){
  mergeCustom();
  const q=st.q.toLowerCase().trim();
  const R=EX.filter(e=>{
    if(st.onlyFav && !st.favs.includes(e.i))return false;
    if(!ailAll(e))return false;
    if(st.onlyCF && !/crossfit/i.test(e.n))return false;
    if(st.g!=='Tutti' && e.g!==st.g)return false;
    if(st.e!=='Tutti' && e.e!==st.e)return false;
    if(st.lv && e.l!==st.lv)return false;
    if(q){
      const hay=(e.n+' '+e.g+' '+EQ[e.e]+' '+e.m.map(m=>MN[m]).join(' ')+' '+e.d).toLowerCase();
      if(!hay.includes(q))return false;
    }
    return true;
  });

  $('#vis-cnt').textContent=R.length;
  const shown=R.slice(0,st.limit);
  const moreBtn=R.length>st.limit?`<div class="load-more-wrap"><button class="btn o" id="load-more">Mostra altri esercizi (${R.length-st.limit} rimanenti)</button></div>`:'';
  $('#grid').innerHTML=shown.map(e=>{
    const isFav=st.favs.includes(e.i);
    return `<article class="card" data-i="${e.i}" tabindex="0" role="button" aria-label="Apri ${e.n}">
      <span class="badge-eq">${EQ[e.e].split(' ')[0]}</span>
      <button class="fav-btn${isFav?' on':''}" data-fav="${e.i}" title="Aggiungi ai preferiti" aria-label="Preferito">${isFav?'♥':'♡'}</button>
      <div class="fg ph"><img loading="lazy" src="${photoOf(e)}" alt="${esc(e.n)}" onerror="this.onerror=null;this.src=FORMA_MEDIA.generic"></div>
      <h3>${e.n}</h3>
      <p class="mu">${e.g} • ${e.m.map(m=>MN[m]).slice(0,2).join(', ')}</p>
      <div class="row">
        <span class="lv" title="${LV[e.l]}">${'●'.repeat(e.l)+'○'.repeat(3-e.l)}</span>
        <button class="add" data-add="${e.i}">+ Aggiungi</button>
      </div>
    </article>`;
  }).join('')+moreBtn||'<div class="empty" style="grid-column:1/-1"><p><b>Nessun esercizio trovato.</b></p><p class="mu">Prova a modificare la ricerca o a reimpostare i filtri.</p></div>';
}

/* Render Scheda Allenamento */
function getWarmup(dayObj) {
  const groups = new Set(dayObj.x.map(r => EX[r.i].g));
  const steps = ['3 min mobilità articolare generale (collo, spalle, bacino, caviglie)'];
  if (groups.has('Gambe')) steps.push('10 squat a corpo libero lenti + 10 affondi alternati + 15 glute bridge');
  if (groups.has('Petto') || groups.has('Spalle')) steps.push('15 circonduzioni braccia + 10 scapular push-up + 2 serie leggere di avvicinamento');
  if (groups.has('Schiena')) steps.push('20s dead hang alla sbarra + 10 scapular pull-up + 12 Y-T-W a corpo libero');
  if (groups.has('Core')) steps.push('20s hollow body hold + 10 bird-dog controllati');
  return steps;
}

function plan(){
  mergeCustom();
  const P=st.plan;
  if(!P.length){
    $('#pl').innerHTML='<div class="empty"><p><b>La tua scheda è ancora vuota.</b></p><p class="mu">Usa il generatore al punto 1 oppure clicca "+ Aggiungi" su qualsiasi esercizio nella libreria.</p></div>';
    return;
  }
  if(st.day>=P.length)st.day=0;
  const d=P[st.day];
  const warmupMins = d.x.length ? 8 : 0;
  const setsSec = d.x.reduce((a,r,idx)=>{
    const sets = +r.s || 3;
    const execSec = 45; // tempo medio sotto tensione + setup
    const restSec = r.ss ? 20 : (+r.t || 60);
    const transSec = idx > 0 ? 75 : 0; // cambio attrezzo / serie di avvicinamento
    return a + (sets * execSec) + (Math.max(0, sets - 1) * restSec) + transSec;
  }, 0);
  const mins = d.x.length ? Math.round(warmupMins + setsSec / 60) : 0;
  const totSetsDay=d.x.reduce((a,r)=>a+(+r.s||0),0);
  const doneCount=d.x.filter(r=>r.done).length;
  const warmupSteps=getWarmup(d);

  const tot={};
  P.forEach(p=>p.x.forEach(r=>{const g=EX[r.i].g;tot[g]=(tot[g]||0)+(+r.s||0)}));
  const mx=Math.max(1,...Object.values(tot));

  $('#pl').innerHTML=`
    ${schedaSwitcherHTML()}
    <div class="tabs-bar">
      ${P.map((p,i)=>`<button class="tab${i==st.day?' on':''}" data-day="${i}">${p.n} <span style="opacity:.65;font-size:13px">(${p.x.length})</span></button>`).join('')}
      <button class="tab tab-add" data-newday>+ Giorno</button>
    </div>

    <div class="day-head">
      <div class="day-title">
        <input type="text" value="${esc(d.n)}" data-rename="${st.day}" aria-label="Nome giorno" title="Clicca per rinominare il giorno">
        <span class="mu">${doneCount}/${d.x.length} completati</span>
      </div>
      <div class="day-actions">
        <button class="btn" style="padding:7px 14px;font-size:13px" data-workout title="Segui la seduta serie per serie, a schermo intero">▶ Modalità Allenamento</button>
        <button class="btn" style="padding:7px 14px;font-size:13px" data-finishday title="Salva sessione nello storico e azzera spunte">🏆 Concludi & Salva</button>
        <button class="chip" data-dupday title="Duplica questo giorno">❐ Duplica giorno</button>
        <button class="chip" data-cleardone title="Azzera spunte completamento">↺ Reset spunte</button>
        ${P.length>1?`<button class="chip" data-delday style="color:var(--hl)">🗑 Elimina giorno</button>`:''}
      </div>
    </div>

    <details class="warmup-box">
      <summary>🔥 Riscaldamento consigliato per ${esc(d.n)} (${warmupSteps.length} step)</summary>
      <ul style="margin-top:8px;padding-left:18px;list-style:disc;display:grid;gap:4px">
        ${warmupSteps.map(s=>`<li>${s}</li>`).join('')}
      </ul>
    </details>

    <div class="bd">
      <div>
        <ul>
          ${d.x.map((r,k)=>{
            const e=EX[r.i];
            const rec=rmRec(r.i);
            const prevLinked = k>0 && d.x[k-1].ss;
            const timed=isIso(e)||/\bs\b|sec|hold/i.test(r.r||'');
            return `<li class="it${r.done?' done':''}${prevLinked?' ss-linked':''}">
              <div class="th ph" data-open="${e.i}" title="Vedi esecuzione"><img loading="lazy" src="${photoOf(e)}" alt="${esc(e.n)}" onerror="this.onerror=null;this.src=FORMA_MEDIA.generic"></div>
              <div class="nm">
                <b>${e.n}${r.ss?'<span class="ss-badge">🔗 Superset con succ.</span>':''}</b>
                <span class="mu">${e.m.map(m=>MN[m]).slice(0,3).join(', ')}</span>
              </div>
              <div class="ac">
                <button class="chk${r.done?' on':''}" data-act="chk" data-r="${k}" title="Segna come completato">✓</button>
                ${k<d.x.length-1?`<button data-act="ss" data-r="${k}" title="Collega in Superset con esercizio successivo" style="${r.ss?'background:var(--acc);color:#12182B;border-color:var(--acc)':''}">🔗</button>`:''}
                <button data-act="up" data-r="${k}" title="Sposta su">▲</button>
                <button data-act="dn" data-r="${k}" title="Sposta giù">▼</button>
                <button data-act="del" data-r="${k}" title="Rimuovi esercizio">✕</button>
              </div>
              <div class="ed">
                ${timed?`<label>Ripetizioni / Sec<input value="${esc(r.r)}" data-f="r" data-r="${k}"></label>`:''}
                <label>Recupero (s)
                  <div style="display:flex;gap:4px">
                    <input type="number" min="0" step="15" value="${r.t}" data-f="t" data-r="${k}" style="width:64px">
                    <button class="timer-btn" data-timer="${r.t||60}" title="Avvia timer recupero">⏱</button>
                  </div>
                </label>
                <label style="flex:1;min-width:130px">Note<input class="note-in" placeholder="Es. fermo 2s, RIR 2..." value="${esc(r.nt||'')}" data-f="nt" data-r="${k}"></label>
                <label title="Massimale di riferimento dell'esercizio">1RM (registro)
                  <div class="irm-box">
                    <input type="number" min="0" step="0.5" placeholder="kg" value="${rec?esc(rec.w):''}" data-irm-w style="width:58px">
                    <span class="irm-x">×</span>
                    <input type="number" min="0" placeholder="rep" value="${rec?esc(rec.r):''}" data-irm-r style="width:46px">
                    <button class="irm-btn" data-irmsave="${k}" title="Salva/aggiorna il massimale nel registro">💾</button>
                    ${rec?`<b class="irm-badge" title="1RM stimato (${rec.w} kg × ${rec.r})">${rec.rm} kg</b>`:''}
                  </div>
                </label>
              </div>
              ${setsTableHTML(r,k,e)}
            </li>`;
          }).join('')||'<li class="empty mu">Questo giorno è vuoto: seleziona un esercizio dalla libreria per inserirlo qui.</li>'}
        </ul>
      </div>

      <aside class="sm">
        <div>
          <h3>Riepilogo ${d.n}</h3>
          <p class="mu">Statistiche sessione e volume settimanale</p>
        </div>
        <div class="kpi-row">
          <div class="kpi"><b>~${mins} min</b><span>Durata stimata</span></div>
          <div class="kpi"><b>${totSetsDay} serie</b><span>Volume giorno</span></div>
        </div>
        <div>
          <h4>Serie settimanali per gruppo</h4>
          ${GRP.map(g=>`<div class="bar"><span>${g}</span><i style="width:${(tot[g]||0)/mx*100}%"></i><b>${tot[g]||0}</b></div>`).join('')}
        </div>
        ${st.history.length?`<div>
          <h4>Storico sessioni (${st.history.length})</h4>
          <div class="hist-list">
            ${st.history.slice(0,5).map(h=>`<div class="hist-item"><div><b>${esc(h.day)}</b><div class="mu" style="font-size:11px">${h.date}</div></div><b>${h.sets} serie • ${h.vol} kg</b></div>`).join('')}
          </div>
        </div>`:''}
        ${rmRegistryHTML()}
        <div class="mn">
          <button class="btn full" data-copy>📋 Copia testo scheda</button>
          <button class="chip" data-print>🖨️ Stampa / PDF</button>
          <button class="chip" data-export>💾 Esporta JSON</button>
          <button class="chip" data-import>📂 Importa JSON</button>
          <button class="chip" data-reset style="color:var(--hl)">🗑 Svuota tutto</button>
        </div>
      </aside>
    </div>`;
}

const isIso=e=>['plank','hollow','lsit','frontlever','planche','handstand','superman'].includes(e.p)&&/hold|hang|sit|wall|plank|lever|verticale/i.test(e.n);

/* Generazione Scheda Intelligente con priorità ai multiarticolari */
function gen(){
  const eqOK = e => st.eq[e.e] && e.l <= st.maxLv && ailAll(e);
  const isCompound = e => e.m.length >= 2 && !['raise','curl','legext','legcurl','calf','crunch'].includes(e.p);

  const FB  = ['Gambe:qu','Petto','Schiena','Gambe:fe','Spalle','Core'];
  const U   = ['Petto','Schiena','Spalle','Schiena','Braccia:tr','Braccia:bi'];
  const LW  = ['Gambe:qu','Gambe:fe','Gambe:gl','Gambe:po','Core'];
  const Pu  = ['Petto','Petto','Spalle','Spalle','Braccia:tr'];
  const Pl  = ['Schiena','Schiena','Schiena','Braccia:bi','Core'];
  const Arn1 = ['Petto','Schiena','Petto','Schiena','Core'];
  const Arn2 = ['Spalle','Braccia:bi','Braccia:tr','Spalle','Braccia:bi','Braccia:tr'];
  const Ant  = ['Gambe:qu','Petto','Spalle','Braccia:tr','Core'];
  const Post = ['Gambe:fe','Schiena','Gambe:gl','Schiena','Braccia:bi','Gambe:po'];
  const CaliA = ['Petto','Schiena','Spalle','Core','Core'];
  const CaliB = ['Gambe:qu','Gambe:fe','Schiena','Braccia:tr','Core'];
  const WodA  = ['Gambe:qu','Spalle','Schiena','Core','Gambe:gl'];
  const WodB  = ['Gambe:fe','Petto','Spalle','Core','Schiena'];

  const Bro = [
    ['Petto & Tricipiti',['Petto','Petto','Petto','Braccia:tr','Braccia:tr']],
    ['Schiena & Bicipiti',['Schiena','Schiena','Schiena','Braccia:bi','Braccia:bi']],
    ['Gambe & Glutei',['Gambe:qu','Gambe:fe','Gambe:gl','Gambe:po','Core']],
    ['Spalle & Core',['Spalle','Spalle','Spalle','Core','Core']],
    ['Richiamo Upper & Braccia',['Petto','Schiena','Spalle','Braccia:bi','Braccia:tr']],
    ['Richiamo Lower & Core',['Gambe:qu','Gambe:fe','Gambe:gl','Core','Core']]
  ];

  const repeatPattern = (base) => Array.from({length:st.nd}, (_, i) => {
    const [title, slots] = base[i % base.length];
    const cycle = Math.floor(i / base.length);
    const suffix = base.length < st.nd ? ' ' + 'ABCDEF'[cycle] : '';
    return [title + suffix, slots];
  });

  let days, skip = 0;
  const sp = st.split || 'auto';
  if(sp === 'fb'){
    days = Array.from({length:st.nd}, (_,i) => ['Full Body '+'ABCDEF'[i], FB]);
  } else if(sp === 'ul'){
    days = repeatPattern([['Upper', U], ['Lower', LW]]);
  } else if(sp === 'ppl'){
    days = repeatPattern([['Push (Spinta)', Pu], ['Pull (Tirata)', Pl], ['Legs (Gambe)', LW]]);
  } else if(sp === 'arnold'){
    days = repeatPattern([['Petto & Schiena', Arn1], ['Spalle & Braccia', Arn2], ['Gambe & Core', LW]]);
  } else if(sp === 'ap'){
    days = repeatPattern([['Anterior (Catena Ant.)', Ant], ['Posterior (Catena Post.)', Post]]);
  } else if(sp === 'bro'){
    days = Bro.slice(0, st.nd);
  } else if(sp === 'cali'){
    days = repeatPattern([['Calisthenics Upper & Skills', CaliA], ['Calisthenics Lower & Tirata', CaliB]]);
  } else if(sp === 'crossfit' || (sp === 'auto' && st.goal === 'crossfit')){
    days = repeatPattern([['WOD MetCon & Oly', WodA], ['WOD Engine & Gymnastics', WodB]]);
  } else {
    // Auto in base ai giorni
    if(st.nd <= 3) days = Array.from({length:st.nd}, (_,i) => ['Full Body '+'ABC'[i], FB]);
    else if(st.nd == 4) days = [['Upper A',U], ['Lower A',LW], ['Upper B',U], ['Lower B',LW]];
    else if(st.nd == 5) days = Bro.slice(0, 5);
    else days = [['Push A',Pu], ['Pull A',Pl], ['Gambe A',LW], ['Push B',Pu], ['Pull B',Pl], ['Gambe B',LW]];
  }

  const globalUsed = new Set(), G = GL[st.goal];
  st.plan = days.map(([n, sl]) => {
    const dayUsed = new Set(), x = [];
    sl.forEach((s, slotIdx) => {
      const [g, m] = s.split(':');
      let pool = EX.filter(e => e.g == g && (!m || e.m.includes(m)) && eqOK(e) && !dayUsed.has(e.i));
      if(!pool.length) pool = EX.filter(e => e.g == g && eqOK(e) && !dayUsed.has(e.i));
      if(!pool.length){ skip++; return; }

      pool.sort((a, b) => {
        const scoreA = (globalUsed.has(a.i) ? 0 : 4) + (slotIdx < 3 && isCompound(a) ? 3 : 0) + Math.random() * 2.5;
        const scoreB = (globalUsed.has(b.i) ? 0 : 4) + (slotIdx < 3 && isCompound(b) ? 3 : 0) + Math.random() * 2.5;
        return scoreB - scoreA;
      });

      const e = pool[0];
      dayUsed.add(e.i);
      globalUsed.add(e.i);
      x.push({
        i: e.i,
        s: G[0] - (g == 'Core' ? 1 : 0),
        r: isIso(e) ? '30-45 s' : g == 'Core' ? '15-20' : G[1],
        t: G[2],
        w: '',
        nt: '',
        done: false,
        ss: false
      });
    });
    return {n, x};
  });

  st.day = 0; save(); plan(); $('#scheda').scrollIntoView();
  toast(skip ? 'Scheda generata! Alcuni slot adattati ai filtri attrezzi.' : 'Scheda bilanciata generata con multiarticolari in apertura!');
}

function addEx(i,d){
  const G=GL[st.goal],e=EX[i];
  if(!st.plan.length)st.plan=[{n:'Giorno 1',x:[]}];
  if(d=='new'){st.plan.push({n:'Giorno '+(st.plan.length+1),x:[]});d=st.plan.length-1}
  d=Math.min(+d,st.plan.length-1);
  st.day=d;
  st.plan[d].x.push({i,s:G[0],r:isIso(e)?'30-45 s':G[1],t:G[2],w:'',nt:'',done:false});
  save();plan();toast(e.n+' aggiunto a '+st.plan[d].n);
}

/* Modale Dettaglio Esercizio */
function openModal(i){
  const e=EX[i],P=st.plan,isFav=st.favs.includes(i);
  $('#dc').innerHTML=`
    <button class="x" data-close aria-label="Chiudi">✕</button>
    <div class="dg">
      <div>
        <div class="fg ph"><img src="${photoOf(e)}" alt="${esc(e.n)}" onerror="this.onerror=null;this.src=FORMA_MEDIA.generic"></div>
        <a class="btn o vid" href="${FORMA_MEDIA.videoUrl(e.n)}" target="_blank" rel="noopener" title="Cerca il video di esecuzione su YouTube">▶ Guarda il video su YouTube</a>
      </div>
      <div>
        <div style="display:flex;align-items:center;gap:10px;padding-right:36px">
          <h2>${e.n}</h2>
          <button class="chip${isFav?' fav-on':''}" data-favm="${i}">${isFav?'♥ Salvato':'♡ Preferito'}</button>
        </div>
        <p class="mu" style="margin:6px 0 12px">${LV[e.l]} • ${EQ[e.e]} • Gruppo: <b>${e.g}</b></p>
        <div>${e.m.map((m,k)=>`<span class="tg${k?'':' p'}">${MN[m]}</span>`).join('')}</div>
        <h4>Come si esegue</h4><p>${e.d}</p>
        <h4>Consiglio del coach</h4><p>${e.t}</p>
        <h4>Errore comune da evitare</h4><p>${e.r}</p>
        <div class="adr">
          <select id="ds" aria-label="Seleziona giorno">
            ${P.map((p,k)=>`<option value="${k}"${k==st.day?' selected':''}>${p.n}</option>`).join('')}
            <option value="new">${P.length?'+ Crea nuovo giorno':'Giorno 1'}</option>
          </select>
          <button class="btn" data-addd="${i}">+ Inserisci in scheda</button>
        </div>
        <h4>🏋️ Registro massimale (1RM)</h4>
        ${(()=>{const rec=st.rmRecords&&st.rmRecords[i];return rec?`<p class="mu">Registrato: <b>${rec.rm} kg</b> (${rec.w} kg × ${rec.r} reps, ${esc(rec.date)})</p>`:'<p class="mu">Nessun massimale registrato per questo esercizio.</p>'})()}
        <div class="adr">
          <input id="mrm-w" type="number" min="1" step="0.5" placeholder="Carico kg" style="max-width:120px">
          <input id="mrm-r" type="number" min="1" max="30" placeholder="Reps" style="max-width:90px">
          <button class="btn" data-rm-save="${i}">💾 Registra 1RM</button>
        </div>
      </div>
    </div>`;
  $('#dlg').showModal();
}

/* ============================================================================
   CALCOLATORI (Calorie, Acqua, Cardio, 1RM)
   ============================================================================ */

// 1. Calcolo Calorico & Macro
function calcCalories(){
  const sex=$('#cal-sex').value;
  const age=Math.max(14,Math.min(95,+$('#cal-age').value||28));
  const w=Math.max(35,Math.min(250,+$('#cal-w').value||75));
  const h=Math.max(130,Math.min(230,+$('#cal-h').value||178));
  const act=+$('#cal-act').value||1.55;
  const goal=$('#cal-goal').value;

  const bmr=Math.round((10*w)+(6.25*h)-(5*age)+(sex==='m'?5:-161));
  const tdee=Math.round(bmr*act);
  const delta={cut:-450,recomp:-150,maint:0,bulk:300}[goal]||0;
  const target=Math.max(1200,tdee+delta);

  $('#cal-bmr').textContent=bmr+' kcal';
  $('#cal-tdee').textContent=tdee+' kcal';
  $('#cal-target').textContent=target+' kcal';

  // Macro: Proteine in g/kg, Grassi in g/kg, Carboidrati per differenza
  const pMult={cut:2.1,recomp:2.0,maint:1.8,bulk:1.8}[goal]||1.8;
  const fMult={cut:0.75,recomp:0.85,maint:0.9,bulk:0.9}[goal]||0.85;
  const protG=Math.round(w*pMult);
  const fatG=Math.round(w*fMult);
  const carbG=Math.max(40,Math.round((target-(protG*4)-(fatG*9))/4));

  const totKcal=(protG*4)+(carbG*4)+(fatG*9);
  const pPct=Math.round((protG*4/totKcal)*100);
  const cPct=Math.round((carbG*4/totKcal)*100);
  const fPct=100-pPct-cPct;

  $('#macro-bar').innerHTML=`
    <div style="width:${pPct}%;background:#FF3B5C" title="Proteine"></div>
    <div style="width:${cPct}%;background:#2B3FF0" title="Carboidrati"></div>
    <div style="width:${fPct}%;background:#FFC23D" title="Grassi"></div>`;
  $('#macro-leg').innerHTML=`
    <span><b style="color:#FF3B5C">● Proteine:</b> ${protG}g (${pPct}%)</span>
    <span><b style="color:#2B3FF0">● Carboidrati:</b> ${carbG}g (${cPct}%)</span>
    <span><b style="color:#D99B00">● Grassi:</b> ${fatG}g (${fPct}%)</span>`;
}
['#cal-sex','#cal-age','#cal-w','#cal-h','#cal-act','#cal-goal'].forEach(id=>$(id).addEventListener('input',()=>{
  calcCalories();
  if(isPro()){
    st.bodyProfile = Object.assign(st.bodyProfile || {}, {
      sex: $('#cal-sex').value,
      age: +$('#cal-age').value || 28,
      w: +$('#cal-w').value || 75,
      h: +$('#cal-h').value || 178,
      act: +$('#cal-act').value || 1.55,
      calGoal: $('#cal-goal').value
    });
    save();
  }
}));
calcCalories();

// 2. Calcolo Acqua
function calcWater(){
  const w=Math.max(35,Math.min(250,+$('#wat-w').value||75));
  const min=Math.max(0,Math.min(300,+$('#wat-min').value||0));
  const clim=+$('#wat-clim').value||0;

  const baseL=w*0.033;
  const woL=(min/60)*0.7;
  const totL=+(baseL+woL+clim).toFixed(1);
  const glasses=Math.round((totL*1000)/250);

  $('#wat-tot').textContent=totL+' L';
  $('#wat-glasses').textContent=glasses+' bicchieri';
  $('#wat-wo').textContent=woL.toFixed(1)+' L';
}
['#wat-w','#wat-min','#wat-clim'].forEach(id=>$(id).addEventListener('input',()=>{
  calcWater();
  if(isPro()){
    st.bodyProfile = Object.assign(st.bodyProfile || {}, {
      w: +$('#wat-w').value || 75,
      watMin: +$('#wat-min').value || 0,
      watClim: $('#wat-clim').value
    });
    save();
  }
}));
calcWater();

// 3. Calcolo Cardio in base all'obiettivo
function calcCardio(){
  const age=Math.max(14,Math.min(95,+$('#crd-age').value||28));
  const steps=Math.max(1000,Math.min(40000,+$('#crd-steps').value||7000));
  const goal=$('#crd-goal').value;

  const fcMax=220-age;
  const z2Low=Math.round(fcMax*0.60),z2High=Math.round(fcMax*0.70);
  const z4Low=Math.round(fcMax*0.80),z4High=Math.round(fcMax*0.90);

  let baseMins={definizione:180,massa:60,resistenza:210,salute:150}[goal]||150;
  if(steps<5000)baseMins+=40;
  else if(steps>10000)baseMins=Math.max(30,baseMins-40);

  const advice={
    definizione:`Consigliate 3-4 sedute da ${Math.round(baseMins/3.5)} min in Zona 2 (camminata in salita, cyclette o corsa leggera) a fine pesi o nei giorni off per massimizzare il consumo lipidico senza intaccare il recupero.`,
    massa:`Consigliate 2 sedute brevi da ${Math.round(baseMins/2)} min a bassa intensità (Zona 2) per mantenere alta la sensibilità insulinica e la salute cardiovascolare senza interferire con l’ipertrofia.`,
    resistenza:`Consigliate 3 sedute in Zona 2 (${Math.round(baseMins*0.75)} min totali) + 1 seduta HIIT ad intervalli in Zona 4 (${Math.round(baseMins*0.25)} min) per potenziare VO2 max e capacità aerobica.`,
    salute:`Consigliate 3 sedute da ${Math.round(baseMins/3)} min a ritmo moderato (Zona 2) distribuite nella settimana per benessere cardiaco, circolazione e longevità.`
  }[goal];

  $('#crd-mins').textContent=baseMins+' min';
  $('#crd-z2').textContent=`${z2Low}-${z2High} bpm`;
  $('#crd-z4').textContent=`${z4Low}-${z4High} bpm`;
  $('#crd-desc').textContent=advice;
}
['#crd-age','#crd-steps','#crd-goal'].forEach(id=>$(id).addEventListener('input',()=>{
  calcCardio();
  if(isPro()){
    st.bodyProfile = Object.assign(st.bodyProfile || {}, {
      age: +$('#crd-age').value || 28,
      crdSteps: +$('#crd-steps').value || 7000,
      crdGoal: $('#crd-goal').value
    });
    save();
  }
}));
calcCardio();

// 4. Calcolatore 1RM
function calc1RM(){
  const w=Math.max(1,+$('#rm-w').value||0);
  const r=Math.max(1,Math.min(30,+$('#rm-r').value||1));
  const rm=r===1?w:Math.round(w*(1+r/30));
  $('#rm-out').textContent=rm+' kg';
  // Select per caricare un massimale registrato
  const sel=$('#rm-load');
  if(sel){
    const prev=sel.value;
    const entries=Object.keys(st.rmRecords||{}).map(k=>+k).filter(i=>EX[i]);
    sel.innerHTML='<option value="">— Nessuno —</option>'+entries.map(i=>`<option value="${i}"${String(i)===prev?' selected':''}>${EX[i].n} (${st.rmRecords[i].rm} kg)</option>`).join('');
    const wrap=$('#rm-load-wrap'); if(wrap) wrap.hidden=!entries.length;
  }
  const pcts=[
    [95,'1-2 rep (Forza)'],
    [90,'3-4 rep (Forza)'],
    [85,'5-6 rep (Forza/Massa)'],
    [80,'7-8 rep (Ipertrofia)'],
    [75,'9-10 rep (Ipertrofia)'],
    [70,'11-12 rep (Ipertrofia)'],
    [65,'13-15 rep (Resistenza)'],
    [60,'15+ rep (Tono/Risc.)']
  ];
  $('#rm-grid').innerHTML=pcts.map(([p,lbl])=>`
    <div class="pct-card">
      <b>${Math.round(rm*p/100)} kg</b>
      <span>${p}% • ${lbl}</span>
    </div>`).join('');
}
$('#rm-w').addEventListener('input',()=>{
  calc1RM();
  if(currentUser){ st.bodyProfile = Object.assign(st.bodyProfile || {}, { rmW: +$('#rm-w').value || 60 }); if(isPro())save(); }
});
$('#rm-r').addEventListener('input',()=>{
  calc1RM();
  if(currentUser){ st.bodyProfile = Object.assign(st.bodyProfile || {}, { rmR: +$('#rm-r').value || 8 }); if(isPro())save(); }
});
calc1RM();

/* Timer Recupero con Audio Synthesized & Vibrazione */
let timerInt=null,timerSec=0;
function playBeep(){
  try{
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1174].forEach((freq, idx) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.18 + 0.25);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.18);
      osc.stop(ctx.currentTime + idx * 0.18 + 0.26);
    });
    if(navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }catch(e){}
}

function startTimer(sec){
  timerSec=Math.max(5,+sec||60);
  clearInterval(timerInt);
  $('#timer-box').classList.add('on');
  renderTimer();
  timerInt=setInterval(()=>{
    timerSec--;
    if(timerSec<=0){
      clearInterval(timerInt);
      $('#timer-val').textContent='00:00';
      playBeep();
      toast('⏱ Recupero terminato! Pronto per la prossima serie.');
      setTimeout(()=>$('#timer-box').classList.remove('on'),3500);
    }else renderTimer();
  },1000);
}
function renderTimer(){
  const m=String(Math.floor(timerSec/60)).padStart(2,'0');
  const s=String(timerSec%60).padStart(2,'0');
  $('#timer-val').textContent=`${m}:${s}`;
}
$('#t-plus').onclick=()=>{timerSec+=15;renderTimer()};
$('#t-stop').onclick=()=>{clearInterval(timerInt);$('#timer-box').classList.remove('on')};

/* Copia & Export/Import JSON */
function copyPlan(){
  const tx='SCHEDA ALLENAMENTO FORMA\n============================\n\n'+st.plan.map(p=>
    p.n.toUpperCase()+'\n'+p.x.map(r=>{
      const rows=(r.sets||[]).filter(sv=>+sv.w>0||+sv.reps>0);
      const nt=r.nt?` (${r.nt})`:'';
      const ss=r.ss?' [SUPERSET]':'';
      if(rows.length){
        const det=rows.map((sv,j)=>`   ${j+1}ª serie: ${sv.w?(+sv.w)+' kg':'—'} × ${sv.reps||'—'}`).join('\n');
        return `• ${EX[r.i].n}: ${r.s} x ${r.r}${ss}${nt}\n${det}`;
      }
      const w=r.w?` @ ${r.w}kg`:'';
      return `• ${EX[r.i].n}: ${r.s} x ${r.r}${w} | rec. ${r.t}s${ss}${nt}`;
    }).join('\n')
  ).join('\n\n');
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(tx).then(()=>toast('Scheda copiata negli appunti!')).catch(()=>fallbackCopy(tx));
  }else fallbackCopy(tx);
}
function fallbackCopy(tx){
  const ta=document.createElement('textarea');ta.value=tx;document.body.appendChild(ta);ta.select();
  try{document.execCommand('copy');toast('Scheda copiata negli appunti!')}catch(e){toast('Impossibile copiare')}
  ta.remove();
}
function exportJSON(){
  const blob=new Blob([JSON.stringify({version:4,plan:st.plan,favs:st.favs,history:st.history},null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='scheda-forma.json';a.click();
  toast('File JSON scaricato!');
}

/* Tema Chiaro / Scuro */
$('#theme-btn').onclick=()=>{
  const cur=document.documentElement.getAttribute('data-theme');
  const next=cur==='dark'?'light':'dark';
  document.documentElement.setAttribute('data-theme',next);
  st.theme=next;save();
};

/* ============================================================================
   FILTRI MALSSERI (basso impatto articolare), REGISTRO MASSIMALI,
   TABELLA SERIE + SUGGERIMENTI 1RM, SCHEDE ALTERNATIVE AI, ESERCIZI CUSTOM
   ============================================================================ */
const AIL={
  gk:{label:'🦵 Ginocchia protette', re:/jump|salto|pistol|shrimp|squat|affondo|lunge|burpee|wall ball|thruster|clean|snatch|step-up|step up|sissy|wall sit|frog|rebound|skater|lateral bound|leg extension|legext/i},
  sc:{label:'🔥 Schiena protetta', re:/deadlift|stacco|bent|good morning|good-morning|swing|snatch|clean|hyperext|superman|t-bar|pendlay|rematore bilanciere|rack pull/i},
  sp:{label:'💪 Spalle protette', re:/press|spinta militare|dip|handstand|push|planche|muscle|snatch|thruster|overhead|shoulder|flag|pike|front lever|arnold|delt/i},
  po:{label:'✋ Polsi protetti', re:/polso|wrist|push-up|flession|dip|planche|handstand|muscle|flag|l-sit|crow|arm balance|cartwheel|hand walk/i}
};
function ailAll(e){
  if(!st.ail)return true;
  for(const k in st.ail){ if(st.ail[k]&&AIL[k]&&AIL[k].re.test(e.n))return false; }
  return true;
}
/* Foto: esercizi custom (>=400) usano la foto web, gli altri ex/eNNN.jpg */
function photoOf(e){
  if(e && e.i>=400 && e.photo)return e.photo;
  return FORMA_MEDIA.photo(e);
}
/* Registro massimali: keyed per indice esercizio, persiste anche fuori dalla scheda */
function rmRec(i){ return (st.rmRecords||{})[i]||null; }
function recordRM(i,w,rps){
  st.rmRecords=st.rmRecords||{};
  const rm=rps===1?Math.round(w):Math.round(w*(1+rps/30));
  const cur=st.rmRecords[i];
  if(!cur||rm>=cur.rm){ st.rmRecords[i]={w:+w,r:+rps,rm,date:todayStr()}; return true; }
  return false;
}
function rmRegistryHTML(){
  const entries=Object.keys(st.rmRecords||{}).map(k=>+k).filter(i=>EX[i]);
  if(!entries.length)return '';
  entries.sort((a,b)=>(st.rmRecords[b].date||'').localeCompare(st.rmRecords[a].date||''));
  return `<div>
    <h4>🏋️ Registro massimali (${entries.length})</h4>
    <p class="mu" style="font-size:11px;margin:2px 0 8px">I record restano salvati anche se l'esercizio esce dalla scheda.</p>
    <div class="rm-list">
      ${entries.slice(0,8).map(i=>`<div class="rm-item"><div><b>${EX[i].n}</b><div class="mu" style="font-size:11px">${st.rmRecords[i].w} kg × ${st.rmRecords[i].r} reps • ${esc(st.rmRecords[i].date||'')}</div></div><div style="display:flex;align-items:center;gap:6px"><b style="color:var(--pri)">${st.rmRecords[i].rm} kg</b><button class="rm-del" data-rm-del="${i}" title="Rimuovi dal registro">✕</button></div></div>`).join('')}
    </div>
  </div>`;
}
/* Tabella serie per esercizio: SEMPRE VISIBILE (sostituisce i vecchi campi
   serie/reps/carico sopra). Carico e reps per OGNI singola serie, numero di
   serie regolabile con i pulsanti + / − nell'intestazione. */
function setsTableHTML(r,k,e){
  const rec=rmRec(r.i);
  const sug=suggestSets(r,k);
  const n=Math.max(1,+r.s||3);
  r.sets=(r.sets||[]);
  while(r.sets.length<n)r.sets.push({});
  if(r.sets.length>n)r.sets.length=n;
  return `<div class="sets-wrap">
    <div class="sets-head">
      <b>📋 Serie: ${n}</b>
      <button class="chip sq" data-act="setsminus" data-r="${k}" title="Togli una serie" aria-label="Togli una serie">−</button>
      <button class="chip sq" data-act="setsplus" data-r="${k}" title="Aggiungi una serie" aria-label="Aggiungi una serie">+</button>
      ${rec?`<span class="mu" style="font-size:12px">1RM registrato: <b>${rec.rm} kg</b></span>`:''}
    </div>
    <table class="sets-tbl">
      <thead><tr><th>#</th><th>Carico (kg)</th><th>Reps</th><th><span class="sg-full">Suggerito (1RM)</span><span class="sg-short">Sug (kg×reps)</span></th></tr></thead>
      <tbody>
        ${Array.from({length:n},(_,j)=>{
          const sv=r.sets[j]||{};
          const sg=sug?sug[j]:null;
          return `<tr><td>${j+1}ª</td>
            <td><input type="number" min="0" step="0.5" placeholder="—" value="${esc(sv.w??'')}" data-fsw="w" data-r="${k}" data-sj="${j}"></td>
            <td><input type="number" min="0" placeholder="—" value="${esc(sv.reps??'')}" data-fsr="reps" data-r="${k}" data-sj="${j}"></td>
            <td class="mu">${sg?`<b class="sg-full">${sg.kg} kg × ${sg.reps}</b><b class="sg-short">${sg.kg}×${sg.reps}</b>`:'—'}</td></tr>`;
        }).join('')}
      </tbody>
    </table>
    ${isIso(e)?`<p class="mu" style="font-size:12px;margin:6px 0 0">⏱ Esercizio a tempo: i secondi (es. 30-45 s) si impostano nel campo "Ripetizioni / Sec" qui sopra; il carico è facoltativo.</p>`
      :sug?`<button class="chip" data-applysets="${k}">✨ Applica suggerimenti 1RM (${n} serie) — obiettivo: ${esc(GN[st.goal]||'')}</button>`
        :`<p class="mu" style="font-size:12px;margin:6px 0 0">💡 Registra un massimale per questo esercizio (casella 1RM qui sopra o calcolatore nel modal) per attivare i suggerimenti automatici di carico/ripetizioni — scalati sul tuo obiettivo (${esc(GN[st.goal]||'')}).</p>`}
  </div>`;
}
/* Suggerimento serie COERENTE con l'obiettivo: le ripetizioni seguono la logica
   teorica dell'obiettivo scelto (forza = poche reps con carichi alti, massa/
   ipertrofia = medie, definizione/resistenza = tante con carichi leggeri) e il
   CARICO deriva dalle reps tramite la relazione di Epley inversa
   (%1RM = 3000/(30+reps)): così carico e ripetizioni sono sempre fisicamente
   compatibili tra loro — mai più "82% del massimale × 12 ripetizioni".
   Fonte principio: formule di stima 1RM (Epley 1978) e zone di intensità
   classiche (ACSM Progression Models, NSCA). */
const GOAL_REPS={
  forza:{lo:3,hi:6},          // poche reps, carichi alti   ≈ 83-91% 1RM
  massa:{lo:8,hi:12},         // medie (ipertrofia/massa)   ≈ 71-79% 1RM
  salute:{lo:10,hi:12},       // medie-basse, tecnica sicura ≈ 71-75% 1RM
  definizione:{lo:12,hi:15},  // tante, tono/definizione    ≈ 67-71% 1RM
  resistenza:{lo:15,hi:20},   // tante, carichi leggeri     ≈ 60-67% 1RM
  crossfit:{lo:10,hi:15}      // funzionale, ampio range
};
function suggestSets(r,k){
  const rec=rmRec(r.i);
  const exi=EX[r.i];
  if(exi&&isIso(exi))return null; // esercizi a tempo (plank, hang...): non sono a carico %1RM
  let rm=null;
  if(rec)rm=rec.rm;
  else{
    const bp=st.bodyProfile||{},bw=+bp.rmW||0,br=+bp.rmR||0;
    if(bw&&br)rm=br===1?bw:Math.round(bw*(1+br/30));
  }
  if(!rm)return null;
  const gr=GOAL_REPS[st.goal]||GOAL_REPS.massa;
  const n=Math.max(1,+r.s||3);
  /* -1.5% di freschezza per ogni esercizio precedente nella seduta: gli esercizi
     in fondo al giorno lavorano un filo più leggeri a parità di reps */
  const kAdj=Math.max(0,Math.min(6,k))*1.5;
  return Array.from({length:n},(_,j)=>{
    /* piramide logica: la 1ª serie è quella con più ripetizioni (più leggera),
       le successive scendono di reps e salgono di carico */
    const reps=Math.max(gr.lo,Math.round(gr.hi-j*((gr.hi-gr.lo)/Math.max(1,n-1))));
    const pct=Math.max(40,3000/(30+reps)-kAdj);
    const kg=Math.max(0.5,Math.round(rm*pct/100/2.5)*2.5);
    return {kg,reps};
  });
}
/* Esercizi custom: uniti al database EX a runtime (indici dopo quelli di base).
   Il conteggio reale mostrato all'utente è sempre EX.length (base + custom). */
function mergeCustom(){
  if(!Array.isArray(st.customEx))st.customEx=[];
  const seen=new Set();
  st.customEx=st.customEx.filter(c=>{const kk=normExName(c&&c.n);if(!kk||seen.has(kk))return false;seen.add(kk);return true;});
  st.customEx.forEach((c,k)=>{
    c.i=EX_BASE_N+k;
    if(EX[c.i]!==c && (!EX[c.i]||EX[c.i].custom))EX[c.i]=Object.assign({custom:true},c);
  });
  while(EX.length>EX_BASE_N+st.customEx.length && EX[EX.length-1] && EX[EX.length-1].custom)EX.pop();
  if(typeof updateExCount==='function')updateExCount();
}
/* Estrae il primo oggetto JSON da una risposta testuale di Gemini */
function extractJSON(txt){
  const a=String(txt||'').indexOf('{'),b=String(txt||'').lastIndexOf('}');
  if(a<0||b<=a)return null;
  try{return JSON.parse(String(txt).slice(a,b+1));}catch(e){return null;}
}
/* Scheda ALTERNATIVA generata con Gemini tra gli esercizi della libreria (fallback: locale) */
async function genAlternativeAI(){
  const userApiKey=isPro()?sanitizeApiKey(st.geminiKey):'';
  if(!isPro()){
    openProModal('Il Generatore Alternativo AI fa parte del Sistema METRA PRO.');
    return;
  }
  if(!userApiKey){
    gen();
    toast('✨ Scheda alternativa locale generata! Con la tua API Key Gemini (Sezione AI Coach) è personalizzata.');
    return;
  }
  toast('⏳ Gemini sta creando la scheda alternativa...');
  const cfgSummary=`Obiettivo=${GN[st.goal]}, Livello=${LVN[st.maxLv]}, Giorni=${st.nd}, Split=${st.split}, Attrezzi=${Object.keys(EQ).filter(e=>st.eq[e]).map(e=>EQ[e]).join(', ')}`+
    (st.ail?`, Malsseri attivi=${Object.keys(st.ail).filter(k=>st.ail[k]).map(k=>AIL[k].label).join('; ')||'nessuno'}`:'');
  const current=st.plan.length?st.plan.map(d=>d.n+': '+d.x.map(r=>EX[r.i]?EX[r.i].n:'?').join(', ')).join(' | '):'nessuna';
  const list=EX.map(e=>e.i+':'+e.n).join('\n');
  const prompt=`Sei un personal trainer esperto. Crea una scheda ALTERNATIVA rispetto alla scheda attuale dell'utente, usando SOLO esercizi dell'elenco.
Config: ${cfgSummary}.
Scheda attuale: ${current}.
ELENCO ESERCIZI (id:nome):\n${list}
Rispondi SOLO con JSON valido, nessun testo extra:
{"giorni":[{"n":"nome giorno","x":[{"i":<id numerico 0-${EX.length-1} dell'elenco>,"s":<serie 2-6>,"r":"reps es 8-12","t":<recupero secondi 30-180>}]}]}
Regole: esattamente ${st.nd} giorni, 4-6 esercizi per giorno, id SOLO dall'elenco, rispetto attrezzi/livello/malsseri, massimizza la differenza dalla scheda attuale mantenendo bilanciamento dei gruppi muscolari.`;
  try{
    const reply=await askGeminiWithFallback(userApiKey,prompt);
    const data=extractJSON(reply);
    if(!data||!Array.isArray(data.giorni)||!data.giorni.length)throw new Error('JSON non valido');
    const newPlan=data.giorni.map(d=>({
      n:String(d.n||'Giorno').slice(0,40),
      x:(Array.isArray(d.x)?d.x:[]).filter(rx=>EX[+rx.i]).map(rx=>({
        i:+rx.i,s:Math.min(12,Math.max(1,+rx.s||3)),r:String(rx.r||'8-12').slice(0,20),
        t:Math.min(300,Math.max(15,+rx.t||60)),w:'',nt:'',done:false,ss:false
      }))
    })).filter(d=>d.x.length);
    if(!newPlan.length)throw new Error('nessun esercizio valido');
    st.plan=newPlan;st.day=0;save();plan();$('#scheda').scrollIntoView();
    toast('✨ Scheda alternativa AI generata ('+newPlan.length+' giorni)!');
  }catch(e){
    console.warn('[FORMA] genAlternativeAI:',e);
    gen();
    toast('⚠️ AI non disponibile ('+String(e.message||e).slice(0,60)+'): scheda alternativa locale generata.');
  }
}
/* Foto web (Wikimedia Commons) per gli esercizi custom */
async function commonsPhoto(q){
  try{
    const url='https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch='+encodeURIComponent('filetype:bitmap '+q)+'&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url%7Csize%7Cmime&format=json&origin=*';
    const r=await fetch(url);
    const data=await r.json();
    const pages=(data&&data.query&&data.query.pages)||{};
    let best=null,bestSc=9;
    const BAD=/logo|icon|map|diagram|chart|flag|coat of arms|screenshot|svg|cover|poster|menu/i;
    Object.values(pages).forEach(p=>{
      const ii=(p.imageinfo||[])[0];
      if(!ii||ii.mime!=='image/jpeg')return;
      if(BAD.test(p.title||''))return;
      const ar=ii.width/ii.height;
      if(ii.width<500||ii.height<350||ar<0.6||ar>2)return;
      const sc=Math.abs(ar-4/3);
      if(sc<bestSc){bestSc=sc;best=ii;}
    });
    if(!best)return '';
    try{
      const u=new URL(best.url);
      const parts=u.pathname.split('/').filter(Boolean).map(decodeURIComponent); // wikipedia/commons/x/yy/File.jpg
      const file=parts[parts.length-1];
      return 'https://upload.wikimedia.org/wikipedia/commons/thumb/'+parts.slice(-3).join('/')+'/960px-'+encodeURIComponent(file);
    }catch(e){return best.url;}
  }catch(e){console.warn('[FORMA] commonsPhoto:',e);return '';}
}
/* Aggiunta esercizio personalizzato: cerca in tutta la libreria, se assente lo genera con Gemini + foto web */
async function addCustomExercise(name){
  const found=findBestExercise(name);
  if(found){openModal(found.i);toast('"'+found.n+'" è già nella libreria!');return;}
  if(!isPro()){
    openProModal('Creare esercizi nuovi con l\'AI fa parte del Sistema METRA PRO.');
    return;
  }
  const userApiKey=isPro()?sanitizeApiKey(st.geminiKey):'';
  if(!userApiKey){
    toast('🔒 Per creare esercizi con l\'AI registra la tua API Key Gemini (Sezione AI Coach).');
    return;
  }
  toast('⏳ Gemini sta creando "'+name+'"...');
  const prompt=`Sei un personal trainer esperto. L'utente vuole aggiungere l'esercizio "${name}" alla sua libreria, ma NON è tra gli esercizi attualmente disponibili (la libreria cresce con gli esercizi aggiunti dall'utente).
Rispondi SOLO con JSON valido, nessun testo extra:
{"nome":"Nome esercizio in italiano (con termine EN tra parentesi se utile)","nome_en":"English exercise name","gruppo":"uno tra Petto|Schiena|Spalle|Braccia|Gambe|Core","attrezzo":"uno tra cl|sb|mn|bl|kb|cb","muscoli":["1-3 chiavi tra pe,sc,sp,bi,tr,av,ad,gl,qu,fe,po,trp,lo"],"livello":1|2|3,"descrizione":"esecuzione passo-passo dettagliata in italiano (2-3 frasi)","tips":"consiglio pratico del coach in italiano","errore":"errore comune da evitare in italiano","foto_query":"simple english search query to find a photo of this exercise on the web"}
Se il nome non è un esercizio reale usa comunque il campo più plausibile e metti in foto_query una query utile.`;
  try{
    const reply=await askGeminiWithFallback(userApiKey,prompt);
    const d=extractJSON(reply);
    if(!d||!d.nome)throw new Error('risposta AI non valida');
    const gruppo=GRP.includes(d.gruppo)?d.gruppo:'Core';
    const attrezzo=EQ[d.attrezzo]?d.attrezzo:'cl';
    const muscoli=(Array.isArray(d.muscoli)?d.muscoli:[]).filter(m=>MN[m]);
    if(!muscoli.length)muscoli.push('ad');
    const lvl=Math.min(3,Math.max(1,+d.livello||1));
    toast('🖼️ Cerco una foto reale sul web...');
    const photo=await commonsPhoto(String(d.foto_query||d.nome_en||d.nome));
    const obj={
      n:String(d.nome).slice(0,80),
      p:'custom',e:attrezzo,m:muscoli,l:lvl,g:gruppo,
      d:String(d.descrizione||'Esercizio personalizzato creato con l\'AI.').slice(0,600),
      t:String(d.tips||'').slice(0,400),
      r:String(d.errore||'').slice(0,400),
      photo,custom:true,date:todayStr(),src:String(name).slice(0,80)
    };
    st.customEx=st.customEx||[];
    st.customEx.push(obj);
    mergeCustom();save();cfg();lib();
    /* Gli esercizi creati con l'AI vengono scritti sul cloud SUBITO (fuori dal
       ritardo dell'autosave di 12s): ricaricare o chiudere la pagina non li perde. */
    if(currentUid&&window.FormaCloud&&window.FormaCloud.available()){try{window.FormaCloud.flushSave();}catch(e){}}
    $('#custom-q').value='';
    toast('✨ Esercizio "'+obj.n+'" aggiunto alla libreria'+(photo?' con foto dal web!':' (foto non trovata: uso placeholder).'));
    openModal(obj.i);
  }catch(e){
    console.warn('[FORMA] addCustomExercise:',e);
    toast('⚠️ Creazione AI fallita ('+String(e.message||e).slice(0,60)+').');
  }
}

/* Event Delegation Globale */
document.addEventListener('click',ev=>{
  const g=s=>ev.target.closest(s);let x;

  /* ---- Sistema METRA PRO, multi-scheda, dashboard, allenamento, corso ---- */
  if(x=g('#pro-btn')||g('[data-pro-open]')){openProModal();}
  else if(x=g('#pro-close')){$('#pro-dlg').close();}
  else if(x=g('#pro-activate')){activatePro($('#pro-code').value);}
  else if(x=g('#pro-code')&&ev.type==='click'&&ev.target.id==='pro-code'){} // no-op, focus nativo
  else if(x=g('[data-pro-login]')){$('#pro-dlg').close();openAuthModal('login');}
  else if(x=g('[data-scheda-switch]')){switchScheda(x.dataset.schedaSwitch);}
  else if(x=g('[data-scheda-add]')){addScheda();}
  else if(x=g('[data-scheda-rename]')){renameScheda();}
  else if(x=g('[data-scheda-del]')){if(confirm('Eliminare questa scheda?'))delScheda();}
  else if(x=g('[data-wgoal]')){st.wGoal=+x.dataset.wgoal;save();renderDash();}
  else if(x=g('[data-csv]')){exportCSV();}
  else if(x=g('[data-workout]')){openWorkout();}
  else if(x=g('[data-wo-next]')){woNext(true);}
  else if(x=g('[data-wo-skip]')){wo.ex++;wo.ser=0;renderWorkout();}
  else if(x=g('[data-wo-close]')){closeWorkout();}
  else if(x=g('[data-wo-finish]')){
    closeWorkout();
    const fb=document.querySelector('[data-finishday]');
    if(fb)fb.click();
  }
  else if(x=g('[data-quiz-check]')){
    const id=x.dataset.quizCheck;
    const m=((window.FORMA_CORSO||{}).moduli||[]).find(mm=>mm.id===id); if(!m)return;
    const box=x.closest('[data-quiz]');
    let ok=0;
    m.quiz.forEach((q,qi)=>{
      const sel=box.querySelector('input[name="qz-'+id+'-'+qi+'"]:checked');
      if(sel&&+sel.value===q.ok)ok++;
    });
    const res=box.querySelector('.q-res');
    const need=Math.ceil(m.quiz.length*0.7);
    if(ok>=need){
      st.corso=st.corso||{};
      st.corso[id]={done:true,score:ok,date:todayStr()};
      res.innerHTML='✅ <b>'+ok+'/'+m.quiz.length+'</b> — modulo completato!';
      save();renderCourse();
      toast('📚 Modulo completato: '+m.t);
    }else{
      res.innerHTML='❌ '+ok+'/'+m.quiz.length+' — ripassa il modulo e riprova (servono '+need+' risposte giuste).';
      toast('Quiz non superato: serve almeno '+need+'/'+m.quiz.length);
    }
  }

  if(x=g('[data-goal]')){st.goal=x.dataset.goal;save();cfg()}
  else if(x=g('[data-maxlv]')){st.maxLv=+x.dataset.maxlv;save();cfg()}
  else if(x=g('[data-nd]')){st.nd=+x.dataset.nd;save();cfg()}
  else if(x=g('[data-split]')){st.split=x.dataset.split;save();cfg()}
  else if(x=g('[data-eq]')){
    const k=x.dataset.eq;
    if(st.eq[k]&&Object.values(st.eq).filter(Boolean).length<2)return toast('Mantieni almeno un attrezzo attivo');
    st.eq[k]=st.eq[k]?0:1;save();cfg();
  }
  else if(x=g('[data-k]')){st[x.dataset.k]=x.dataset.k=='lv'?+x.dataset.v:x.dataset.v;st.limit=24;cfg();lib()}
  else if(g('#cf-filter')){st.onlyCF=!st.onlyCF;st.limit=24;cfg();lib()}
  else if(g('#fav-filter')){st.onlyFav=!st.onlyFav;st.limit=24;cfg();lib()}
  else if(g('#reset-filters')){st.q='';st.g='Tutti';st.e='Tutti';st.lv=0;st.onlyFav=false;st.onlyCF=false;st.ail={gk:0,sc:0,sp:0,po:0};st.limit=24;$('#q').value='';cfg();lib()}
  else if(g('#load-more')){st.limit+=36;lib()}
  else if(g('#gen'))gen();
  else if(g('#gen-empty')){st.plan=[{n:'Giorno 1',x:[]}];st.day=0;save();plan();$('#scheda').scrollIntoView();toast('Scheda vuota creata')}
  else if(x=g('[data-fav]')){
    ev.stopPropagation();
    const id=+x.dataset.fav,idx=st.favs.indexOf(id);
    if(idx>-1)st.favs.splice(idx,1);else st.favs.push(id);
    save();cfg();lib();
  }
  else if(x=g('[data-favm]')){
    const id=+x.dataset.favm,idx=st.favs.indexOf(id);
    if(idx>-1)st.favs.splice(idx,1);else st.favs.push(id);
    save();cfg();lib();openModal(id);
  }
  else if(x=g('[data-add]')){ev.stopPropagation();addEx(+x.dataset.add,st.day)}
  else if(x=g('[data-addd]')){addEx(+x.dataset.addd,$('#ds').value);$('#dlg').close()}
  else if(x=g('[data-close]')||ev.target.id=='dlg'){$('#dlg').close()}
  else if(x=g('[data-day]')){st.day=+x.dataset.day;plan()}
  else if(g('[data-newday]')){st.plan.push({n:'Giorno '+(st.plan.length+1),x:[]});st.day=st.plan.length-1;save();plan()}
  else if(g('[data-dupday]')){
    const cur=st.plan[st.day];
    st.plan.push({n:cur.n+' (Copia)',x:JSON.parse(JSON.stringify(cur.x))});
    st.day=st.plan.length-1;save();plan();toast('Giorno duplicato');
  }
  else if(g('[data-cleardone]')){st.plan[st.day].x.forEach(r=>r.done=false);save();plan();toast('Spunte azzerate')}
  else if(g('[data-delday]')){
    if(st.plan.length<=1)return;
    st.plan.splice(st.day,1);st.day=Math.max(0,st.day-1);save();plan();toast('Giorno eliminato');
  }
  else if(g('[data-finishday]')){
    if(!isPro()){ openProModal('Salvare lo storico allenamenti fa parte del Sistema METRA PRO.'); return; }
    const cur=st.plan[st.day];
    if(!cur || !cur.x.length) return toast('Aggiungi almeno un esercizio prima di salvare!');
    const sets = cur.x.reduce((a,r)=>a+(+r.s||0),0);
    const vol = Math.round(cur.x.reduce((a,r)=>{
      const rows=(r.sets||[]).filter(sv=>+sv.w>0&&+sv.reps>0);
      if(rows.length)return a+rows.reduce((b,sv)=>b+(+sv.w)*(+sv.reps),0);
      return a+(+r.s||0)*(parseFloat(r.r)||10)*(+r.w||0);
    },0));
    // Auto-registrazione record massimali (carichi PIÙ ALTI del registro)
    let newPR=0;
    cur.x.forEach(r=>{
      if(!EX[r.i]||isIso(EX[r.i])||/\bs\b|sec|hold/i.test(r.r||''))return;
      const rows=(r.sets||[]).filter(sv=>+sv.w>0&&+sv.reps>0);
      if(rows.length){
        const best=rows.reduce((m,s)=>+s.w>+m.w?s:m,rows[0]);
        if(recordRM(r.i,+best.w,+best.reps))newPR++;
      }else{
        const repsM=String(r.r||'').match(/^\s*(\d+)/);
        if(+r.w>0&&repsM&&recordRM(r.i,+r.w,+repsM[1]))newPR++;
      }
    });
    if(newPR&&typeof calc1RM==='function')calc1RM();
    const dateStr = new Date().toLocaleDateString('it-IT',{day:'2-digit',month:'short',year:'numeric'});
    st.history.unshift({day:cur.n, date:dateStr, sets, vol, ts:Date.now()});
    if(st.history.length>50) st.history.pop();
    cur.x.forEach(r=>r.done=false);
    save(); plan(); toast('🏆 Allenamento salvato!' + (newPR?` ${newPR} nuovo/i record massimali registrati 🎉`:' Ottimo lavoro.'));
  }
  else if(x=g('[data-timer]')){startTimer(+x.dataset.timer)}
  else if(x=g('[data-act]')){
    const a=st.plan[st.day].x,k=+x.dataset.r,m=x.dataset.act;
    if(m=='del')a.splice(k,1);
    else if(m=='chk')a[k].done=!a[k].done;
    else if(m=='ss')a[k].ss=!a[k].ss;
    else if(m=='setsplus'||m=='setsminus'){
      a[k].s=Math.min(12,Math.max(1,(+a[k].s||3)+(m=='setsplus'?1:-1)));
      a[k].sets=a[k].sets||[];
      while(a[k].sets.length<(+a[k].s||0))a[k].sets.push({});
      if(a[k].sets.length>(+a[k].s||0))a[k].sets.length=+a[k].s;
    }
    else{const z=m=='up'?k-1:k+1;if(z>=0&&z<a.length)[a[k],a[z]]=[a[z],a[k]]}
    save();plan();
  }
  else if(x=g('[data-ail]')){const k=x.dataset.ail;st.ail=st.ail||{};st.ail[k]=st.ail[k]?0:1;st.limit=24;save();cfg();lib()}
  else if(x=g('[data-irmsave]')){
    const k=+x.dataset.irmsave, li=x.closest('li.it'), r=st.plan[st.day].x[k];
    const w=+li.querySelector('[data-irm-w]').value||0, rp=+li.querySelector('[data-irm-r]').value||0;
    if(w<=0||rp<=0)return toast('Inserisci carico (kg) e ripetizioni del massimale');
    if(recordRM(r.i,w,rp))toast('🏋️ 1RM salvato per "'+EX[r.i].n+'": '+st.rmRecords[r.i].rm+' kg');
    else toast('Registro invariato: esiste già un massimale più alto ('+(st.rmRecords[r.i]?st.rmRecords[r.i].rm:'—')+' kg)');
    save();if(typeof calc1RM==='function')calc1RM();plan();
  }
  else if(x=g('[data-rm-save]')){
    const i=+x.dataset.rmSave,w=+$('#mrm-w').value||0,rps=+$('#mrm-r').value||0;
    if(w<=0||rps<=0)return toast('Inserisci carico e ripetizioni');
    if(recordRM(i,w,rps))toast('🏋️ Massimale registrato: '+st.rmRecords[i].rm+' kg');
    else toast('Registro invariato: esiste già un massimale più alto');
    save();if(typeof calc1RM==='function')calc1RM();openModal(i);
  }
  else if(x=g('[data-rm-del]')){
    const i=+x.dataset.rmDel;delete st.rmRecords[i];save();if(typeof calc1RM==='function')calc1RM();plan();toast('Record rimosso dal registro');
  }
  else if(x=g('[data-applysets]')){
    const k=+x.dataset.applysets,r=st.plan[st.day].x[k],sug=suggestSets(r,k);
    if(!sug)return toast('Nessun massimale disponibile: registrane uno prima');
    r.sets=r.sets||[];
    sug.forEach((s,j)=>{r.sets[j]=r.sets[j]||{};r.sets[j].w=s.kg;r.sets[j].reps=s.reps});
    save();plan();toast('Suggerimenti 1RM applicati alle serie!');
  }
  else if(g('#gen-ai')){genAlternativeAI()}
  else if(g('#custom-add')){
    const v=$('#custom-q').value.trim();
    if(!v)return toast('Scrivi il nome dell\'esercizio');
    addCustomExercise(v);
  }
  else if(g('[data-copy]'))copyPlan();
  else if(g('[data-print]'))window.print();
  else if(g('[data-export]'))exportJSON();
  else if(g('[data-import]'))$('#imp-file').click();
  else if(g('[data-reset]')){st.plan=[];st.day=0;save();plan();toast('Scheda svuotata')}
  else if(x=g('[data-open]')){openModal(+x.dataset.open)}
  else if(x=g('.card')){openModal(+x.dataset.i)}
});

document.addEventListener('change',ev=>{
  let x;
  if(x=ev.target.closest('[data-fsw]')||ev.target.closest('[data-fsr]')){
    const r=st.plan[st.day].x[+x.dataset.r];
    r.sets=r.sets||[];
    const j=+x.dataset.sj;
    r.sets[j]=r.sets[j]||{};
    r.sets[j][x.dataset.fsw?'w':'reps']=x.value;
    save();
  }
  else if(x=ev.target.closest('[data-f]')){
    const r=st.plan[st.day].x[+x.dataset.r],f=x.dataset.f;
    r[f]=(f=='r'||f=='nt')?x.value:(f=='w'?x.value:Math.max(0,+x.value||0));
    if(f=='s'){r.sets=(r.sets||[]).slice(0,+r[f]);while(r.sets.length<+r[f])r.sets.push({})}
    save();plan();
  }else if(x=ev.target.closest('[data-rename]')){
    const idx=+x.dataset.rename;
    if(x.value.trim())st.plan[idx].n=x.value.trim();
    save();plan();
  }
});

$('#imp-file').addEventListener('change',ev=>{
  const file=ev.target.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=e=>{
    try{
      const data=JSON.parse(e.target.result);
      if(Array.isArray(data.plan)){
        st.plan=data.plan;
        if(Array.isArray(data.favs))st.favs=data.favs;
        if(Array.isArray(data.history))st.history=data.history;
        st.day=0;save();cfg();lib();plan();toast('Scheda importata con successo!');
      }else toast('Formato file non valido');
    }catch(err){toast('Errore nella lettura del file JSON')}
  };
  reader.readAsText(file);
  ev.target.value='';
});

document.addEventListener('keydown',ev=>{
  const c=ev.target.closest&&ev.target.closest('.card');
  if(c&&(ev.key=='Enter'||ev.key==' ')&&ev.target==c){ev.preventDefault();openModal(+c.dataset.i)}
});
$('#q').addEventListener('input',ev=>{st.q=ev.target.value;st.limit=24;lib()});
$('#custom-q').addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();const v=$('#custom-q').value.trim();if(v)addCustomExercise(v);}});
$('#rm-load').addEventListener('change',ev=>{
  const v=ev.target.value;
  if(v===''||!(st.rmRecords||{})[v])return;
  $('#rm-w').value=st.rmRecords[v].w;
  $('#rm-r').value=st.rmRecords[v].r;
  calc1RM();
});
$('#dlg').addEventListener('close',()=>{$('#dc').innerHTML=''});

/* Inizializzazione & galleria foto reali (il nome cambia sotto la foto) */
cfg();lib();plan();
updateAuthUI();
renderCourse();
renderDash();
/* PWA: service worker (solo https) per l'installazione e l'uso offline */
if('serviceWorker' in navigator && /^https/.test(location.protocol)){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
const HERO = EX.reduce((acc, e, idx) => {
  if (/pistol squat \(squat|muscle-up alla sbarra|front lever \(isometria|handstand hold|tuck planche|l-sit a terra|human flag/i.test(e.n)) acc.push(idx);
  return acc;
}, []);
if (!HERO.length) HERO.push(2, 50, 52, 65, 67, 92);

(function initHeroPhoto(){
  const h=$('#hf'), c=$('#hc');
  if(!h) return;
  let idx=0;
  const show=()=>{
    const e=EX[HERO[idx % HERO.length]]; idx++;
    h.innerHTML=`<img src="${FORMA_MEDIA.photo(e)}" alt="${esc(e.n)}" onerror="this.onerror=null;this.src=FORMA_MEDIA.generic">`;
    if(c) c.textContent=e.n;
  };
  show();
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(show,5000);
})();

/* ============================================================================
   COACH AI A DOPPIO LIVELLO:
   1) Interfaccia Pubblica -> AI Basico (risposte fisse/generiche + avviso registrazione)
   2) Utente Registrato + API Key Personale -> Integrazione Gemini Avanzata
   ============================================================================ */
let aiApiBtn = null;

function updateAiModeUI(){
  const sub = $('#ai-mode-sub');
  if(!aiApiBtn || !sub) return;
  if(!isPro()){
    aiApiBtn.textContent = '⭐ Sblocca AI Avanzata con PRO';
    sub.textContent = 'Modalità Base Pubblica • Il Sistema METRA PRO sblocca Gemini avanzato';
  } else if(st.geminiKey && st.geminiKey.trim()){
    aiApiBtn.textContent = '🟢 Gemini Personale Attiva';
    sub.textContent = `Modalità Avanzata Gemini attiva sul profilo di ${currentUser}`;
  } else {
    aiApiBtn.textContent = '⚙️ Registra API Gemini';
    sub.textContent = `Profilo ${currentUser} (AI Base) • Registra la tua API Gemini per l'AI avanzata`;
  }
}

function sanitizeApiKey(raw){
  return String(raw || '').replace(/[\s"'`]+/g, '').trim();
}

async function testGeminiApiKey(apiKey){
  const cleanKey = sanitizeApiKey(apiKey);
  if(!cleanKey) return { ok: false, reason: 'Chiave vuota.' };
  try{
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer'
    });
    const data = await res.json();
    if(!res.ok || data.error){
      return { ok: false, reason: data?.error?.message || `Errore HTTP ${res.status}` };
    }
    return { ok: true, count: (data.models || []).length };
  }catch(err){
    return { ok: false, reason: err.message || 'Failed to fetch', networkBlock: true };
  }
}

(function initAiConfig(){
  const head = $('.ai-head');
  if(!head) return;
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap';
  const oldClear = $('#ai-clear');
  aiApiBtn = document.createElement('button');
  aiApiBtn.className = 'chip';
  aiApiBtn.style.cssText = 'font-size:12px;padding:5px 12px';
  aiApiBtn.onclick = async () => {
    if(!isPro()){
      openProModal('L\'AI avanzata con la tua API Gemini fa parte del Sistema METRA PRO.');
      return;
    }
    const cur = st.geminiKey || '';
    const key = prompt(
      `Inserisci la tua API Key personale di Google Gemini per l'account "${currentUser}" (generabile su aistudio.google.com).\nLascia vuoto per tornare all'assistente di base:`,
      cur
    );
    if(key === null) return;
    const clean = sanitizeApiKey(key);
    st.geminiKey = clean;
    save();
    updateAiModeUI();
    renderChatHistory();

    if(!clean){
      toast('API Key rimossa. Assistente di base attivo.');
      return;
    }

    toast('Verifica connessione API Gemini in corso...');
    const check = await testGeminiApiKey(clean);
    if(check.ok){
      toast(`✅ API Key Gemini verificata e attiva! (${check.count} modelli disponibili)`);
    } else if(check.networkBlock && location.protocol === 'file:'){
      addChatMsg(
        `⚠️ Chiave salvata, ma il browser ha bloccato la richiesta perché stai aprendo il file con file://.\n` +
        `👉 Soluzione rapida: apri la cartella con VS Code ("Open with Live Server") oppure esegui nel terminale:\n` +
        `python -m http.server 8000\ne apri http://localhost:8000/forma_400_ai_v15.html`,
        'bot'
      );
    } else {
      addChatMsg(`⚠️ Chiave salvata, ma il test ha restituito: ${check.reason}`, 'bot');
    }
  };
  actions.appendChild(aiApiBtn);
  actions.appendChild(oldClear);
  head.appendChild(actions);
  updateAiModeUI();
})();

function getAiWelcomeHtml(){
  if(!isPro()){
    return `<div class="msg bot">Ciao! Sono l'assistente di base di FORMA. Posso fornirti risposte fisse e informazioni molto generiche su esercizi, progressioni e calcolatori.\n\n⭐ Con il <b>Sistema METRA PRO</b> sblocchi Gemini avanzato: analisi personalizzate della scheda, progressioni su misura e consigli nutrizionali. Attiva PRO dal pulsante ⭐ in alto.</div>`;
  }
  if(!st.geminiKey || !st.geminiKey.trim()){
    return `<div class="msg bot">Bentornato <b>${esc(currentUser)}</b>! Al momento stai usando l'assistente di base con informazioni generiche.\n\n⚙️ Per informazioni avanzate, clicca su "Registra API Gemini" qui in alto e registra la tua API Gemini personale.</div>`;
  }
  return `<div class="msg bot">Bentornato <b>${esc(currentUser)}</b>! La tua API Gemini personale è attiva. Chiedimi pure analisi approfondite della scheda, progressioni su misura, varianti tecniche o consigli nutrizionali.</div>`;
}

function renderChatHistory(){
  const box = $('#ai-msgs');
  if(!box) return;
  const welcome = getAiWelcomeHtml();
  if(!st.chatHistory.length){
    box.innerHTML = welcome;
    return;
  }
  box.innerHTML = welcome + st.chatHistory.map(m => `<div class="msg ${m.who}">${esc(m.text)}</div>`).join('');
  box.scrollTop = box.scrollHeight;
}

function addChatMsg(text, who, persist = true){
  const box = $('#ai-msgs');
  const div = document.createElement('div');
  div.className = 'msg ' + who;
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  if(persist){
    st.chatHistory.push({who, text, ts: Date.now()});
    save();
  }
  return div;
}

function findBestExercise(query){
  const q = query.toLowerCase().replace(/[^\w\sàèéìòù]/g, ' ').trim();
  if(!q) return null;
  /* Esatti duplicati (stesso nome normalizzato) di esercizi già creati con l'AI:
     in quel caso sì, "è già nella libreria". Un nome SIMILE ma diverso non deve
     più essere bloccato dal match con un custom: l'AI crea il nuovo esercizio. */
  const nq=normExName(query);
  const dup=(st.customEx||[]).find(c=>normExName(c.n)===nq);
  if(dup) return EX[dup.i]||dup;
  let exact = EX.find(e => !e.custom && e.n.toLowerCase().includes(q));
  if(exact) return exact;
  const tokens = q.split(/\s+/).filter(w => w.length > 2 && !['con','alla','alle','per','del','gli','una','che','come','faccio'].includes(w));
  if(!tokens.length) return null;
  let best = null, bestScore = 0;
  EX.forEach(e => {
    if(e.custom) return; // i custom non dirottano: gestiti solo dal controllo exact sopra
    const name = e.n.toLowerCase();
    let score = 0, hits = 0;
    tokens.forEach(t => { if(name.includes(t)){ score += t.length; hits++; } });
    // esige che almeno META' dei termini cercati compaia nel nome: una sola
    // parola generica (es. "inverso") non deve più dirottare su un altro esercizio
    if(hits < Math.max(2, Math.ceil(tokens.length / 2))) score = 0;
    if(score > bestScore){ bestScore = score; best = e; }
  });
  return bestScore >= 4 ? best : null;
}

/* AI Basico: risposte fisse e informazioni molto generiche + messaggio automatico di upgrade */
function runBasicPublicBot(rawQ){
  const q = rawQ.toLowerCase().trim();
  const upgradeNotice = currentUser
    ? `\n\n---\n⚙️ Questa è una risposta automatica di base con informazioni generiche. Per informazioni avanzate, registra la tua API Gemini personale dal pulsante "Registra API Gemini" qui sopra.`
    : `\n\n---\n🔒 Questa è una risposta automatica di base con informazioni generiche. Per informazioni avanzate, registrati e registra la tua API Gemini personale.`;

  let baseAnswer = '';

  if(/analiz|scheda|volume|bilanciat|mia routine/.test(q)){
    baseAnswer = `📊 Informazioni generali sulla scheda:\n` +
      `• Una scheda equilibrata allena tutti i gruppi muscolari principali con 10-16 serie settimanali per distretto.\n` +
      `• Bilancia sempre i movimenti di spinta (petto e spalle) con quelli di tirata (schiena).\n` +
      `• Usa il generatore nella Sezione 1 per creare una base automatica.`;
  } else if(/trazion|pull.?up|muscle.?up/.test(q)){
    baseAnswer = `💪 Indicazioni generiche Trazioni & Muscle-Up:\n` +
      `• Parti da sospensioni alla sbarra (dead hang) e trazioni australiane.\n` +
      `• Passa poi alle trazioni negative lente prima di eseguire le ripetizioni complete.\n` +
      `• Il muscle-up richiede una trazione esplosiva al petto combinata a un dip sulla sbarra.`;
  } else if(/vertical|handstand|planche|bandier|human flag/.test(q)){
    baseAnswer = `🤸 Indicazioni generiche Verticale & Planche:\n` +
      `• Rinforza prima il core con l'Hollow body hold e i polsi con il riscaldamento articolare.\n` +
      `• Esercitati con i Pike push-up e la verticale al muro per costruire forza nelle spalle.\n` +
      `• Per la Planche inizia dal Planche lean a terra mantenendo i gomiti bloccati.`;
  } else if(/crossfit|wod|thruster|clean|snatch|wall ball|metcon|amrap/.test(q)){
    baseAnswer = `🔥 Indicazioni generiche CrossFit & WOD:\n` +
      `• I WOD combinano pesistica olimpica (Clean, Snatch, Thruster), ginnastica alla sbarra e condizionamento metabolico (Burpees, Wall Ball, Double Unders).\n` +
      `• Usa il filtro "🔥 CrossFit (50)" nella Sezione 2 oppure seleziona l'obiettivo "CrossFit & WOD Funzionale" nella Sezione 1.`;
  } else if(/pistol|glute|gambe|squat/.test(q)){
    baseAnswer = `🦵 Indicazioni generiche Gambe & Glutei:\n` +
      `• Alterna esercizi di accosciata (squat, affondi) a esercizi per la catena posteriore (stacco rumeno, hip thrust).\n` +
      `• Mantieni il tallone ben poggiato a terra e controlla sempre la discesa.`;
  } else if(/calori|dieta|macro|protein|dimagr|massa|acqua/.test(q)){
    baseAnswer = `🥗 Informazioni generiche Nutrizione & Idratazione:\n` +
      `• Per aumentare la massa serve un moderato surplus calorico; per dimagrire un leggero deficit.\n` +
      `• Mantieni un adeguato apporto proteico giornaliero e bevi circa 30-35 ml di acqua per kg di peso corporeo (vedi Sezioni 4 e 5).`;
  } else if(/male|dolore|fastidio|infortuni|spall|ginocchi|schien/.test(q)){
    baseAnswer = `🩺 Indicazione generale:\n` +
      `• In caso di fastidio o dolore, sospendi l'esercizio che lo provoca, riduci i carichi e cura la tecnica esecutiva.\n` +
      `• Per dolori persistenti consulta sempre un medico o un fisioterapista.`;
  } else if(/settim[oa] giorn|7.? giorn|tutti i giorni|riposo/.test(q)){
    baseAnswer = `🗓️ Riposo settimanale:\n` +
      `• Il recupero è indispensabile per permettere ai muscoli di rigenerarsi e crescere: prevedi almeno 1-2 giorni di riposo o attività leggera a settimana.`;
  } else {
    const foundEx = findBestExercise(q);
    if(foundEx){
      baseAnswer = `📌 ${foundEx.n} (${LV[foundEx.l]} • ${EQ[foundEx.e]})\n` +
        `• Muscoli coinvolti: ${foundEx.m.map(m => MN[m]).join(', ')}\n` +
        `• Esecuzione sintetica: ${foundEx.d}`;
    } else {
      const matchedGrp = GRP.find(g => q.includes(g.toLowerCase()));
      if(matchedGrp){
        const sample = EX.filter(e => e.g === matchedGrp).slice(0, 4).map(e => `• ${e.n}`).join('\n');
        baseAnswer = `💪 Alcuni esercizi generali per ${matchedGrp}:\n${sample}\n\nConsulta la Sezione 2 per vedere tutti i ${EX.length} esercizi.`;
      } else {
        baseAnswer = `ℹ️ Risposta automatica FORMA 400:\n` +
          `Posso fornirti informazioni molto generiche su esercizi (es. squat, panca, trazioni, verticale), progressioni di base, riposo, calorie e idratazione.`;
      }
    }
  }

  return baseAnswer + upgradeNotice;
}

async function callGeminiModel(apiKey, model, promptText){
  const cleanKey = sanitizeApiKey(apiKey);
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(cleanKey)}`, {
    method: 'POST',
    mode: 'cors',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }]
    })
  });
  const data = await res.json();
  if(!res.ok || data.error){
    throw new Error(data?.error?.message || `HTTP ${res.status}`);
  }
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if(!reply) throw new Error('Risposta vuota dal modello.');
  return reply;
}

async function handleAiSubmit(txt){
  const userApiKey = isPro() ? sanitizeApiKey(st.geminiKey) : '';

  // LIVELLO 1: interfaccia pubblica / utente senza PRO / senza API Key -> AI Basico
  if(!isPro() || !userApiKey){
    setTimeout(() => addChatMsg(runBasicPublicBot(txt), 'bot'), 180);
    return;
  }

  // LIVELLO 2: Utente registrato con API Key Gemini personale -> AI Avanzato
  const thinkingMsg = addChatMsg('⏳ Sto consultando la tua AI Gemini personale con i dati del profilo...', 'bot', false);
  const planSummary = st.plan.length
    ? st.plan.map(d => `${d.n}: ${d.x.map(r => `${EX[r.i].n} (${r.s}x${r.r}${r.w ? ' @ '+r.w+'kg' : ''})`).join(', ')}`).join(' | ')
    : 'Nessuna scheda ancora creata';
  const weightsSummary = st.weights.length
    ? st.weights.slice(-3).map(w => `${w.date}: ${w.w}kg`).join(', ')
    : 'Nessuna pesata registrata';
  const sysContext = `Sei FORMA AI Coach Avanzato, un esperto personal trainer, preparatore atletico e specialista di calisthenics. Rispondi in italiano in modo approfondito, chiaro, pratico e personalizzato.
Profilo Utente (${currentUser}): Obiettivo=${GN[st.goal]}, Livello=${LV[st.maxLv]}, Target Calorico=${$('#cal-target').textContent}, Macro=${$('#macro-leg').innerText.replace(/\n/g, ' ')}, Acqua=${$('#wat-tot').textContent}, Ultime pesate=[${weightsSummary}], Giorni scheda=${st.plan.length}, Scheda attuale=[${planSummary}].`;
  const fullPrompt = sysContext + '\n\nDomanda utente: ' + txt;

  try{
    let reply;
    let modelsToTry = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro', 'gemini-3.1-flash-lite-preview'];
    try {
      const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(userApiKey)}`, {
        mode: 'cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer'
      });
      const listData = await listRes.json();
      if (listData && Array.isArray(listData.models)) {
        const dynamicModels = listData.models
          .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
          .map(m => m.name.replace(/^models\//, ''))
          .filter(name => /gemini/i.test(name) && !/vision|embedding|aqa|tts|image|audio|robotics|computer-use/i.test(name));
        if (dynamicModels.length) {
          dynamicModels.sort((a, b) => {
            const score = s => (/flash/i.test(s) ? 10 : 0) + (/2\.5|3\./i.test(s) ? 6 : 0);
            return score(b) - score(a);
          });
          modelsToTry = [...new Set([...dynamicModels, ...modelsToTry])];
        }
      }
    } catch (e) {}

    let lastErr;
    for(const m of modelsToTry){
      try{
        reply = await callGeminiModel(userApiKey, m, fullPrompt);
        break;
      }catch(e){
        lastErr = e;
      }
    }
    if(!reply) throw lastErr || new Error('Nessun modello disponibile.');
    thinkingMsg.textContent = reply;
    st.chatHistory.push({who:'bot', text:reply, ts:Date.now()});
    save();
  }catch(err){
    const isFileProto = location.protocol === 'file:';
    const extraHint = isFileProto
      ? '\n💡 Soluzione: il file è aperto con file:// e il browser blocca le chiamate API esterne. Avvia un server locale nella cartella del file (es. `python -m http.server 8000` oppure Live Server di VS Code) e aprilo su http://localhost:8000/forma_400_ai_v15.html.'
      : '\n💡 Verifica che la chiave su Google AI Studio non abbia restrizioni HTTP referrer incompatibili e che AdBlocker/VPN non blocchino generativelanguage.googleapis.com.';
    const fallbackReply = `⚠️ Errore con la tua API Key Gemini (${err.message}).${extraHint}\n\n--- Risposta Base ---\n` + runBasicPublicBot(txt);
    thinkingMsg.textContent = fallbackReply;
    st.chatHistory.push({who:'bot', text:fallbackReply, ts:Date.now()});
    save();
  }
}

$('#ai-form').addEventListener('submit', ev => {
  ev.preventDefault();
  const inp = $('#ai-q');
  const txt = inp.value.trim();
  if(!txt) return;
  addChatMsg(txt, 'usr');
  inp.value = '';
  handleAiSubmit(txt);
});

$$('.ai-quick button').forEach(btn => {
  btn.addEventListener('click', () => {
    const p = btn.dataset.prompt;
    addChatMsg(p, 'usr');
    handleAiSubmit(p);
  });
});

$('#ai-clear').addEventListener('click', () => {
  st.chatHistory = [];
  save();
  renderChatHistory();
});

/* ============================================================================
   STORICO PESATE, PROMEMORIA PERIODICO & GRAFICO DI DISPERSIONE
   ============================================================================ */
function renderWeights(){
  const freqSel = $('#w-freq');
  const dateInp = $('#w-date');
  if(!freqSel) return;
  freqSel.value = String(st.wFreq || 7);
  if(!dateInp.value) dateInp.value = new Date().toISOString().slice(0,10);

  // Ordina pesate dalla più vecchia alla più recente per grafico
  const sorted = [...st.weights].sort((a,b) => a.date.localeCompare(b.date));
  const alertBox = $('#weigh-alert');
  const freqLabel = {1:'giornaliero',3:'ogni 3 giorni',7:'settimanale',14:'bisettimanale',30:'mensile'}[st.wFreq] || `ogni ${st.wFreq} giorni`;

  if(!sorted.length){
    alertBox.innerHTML = `<div class="weigh-banner"><div><b>🔔 Promemoria controllo (${freqLabel}):</b> Non hai ancora registrato nessuna pesata. Inserisci oggi il tuo peso iniziale!</div><button class="btn" style="padding:7px 14px;font-size:13px" onclick="$('#w-val').focus()">Pesati ora</button></div>`;
  } else {
    const last = sorted[sorted.length - 1];
    const lastTs = new Date(last.date + 'T00:00:00').getTime();
    const daysPassed = Math.floor((Date.now() - lastTs) / 86400000);
    const dueIn = st.wFreq - daysPassed;
    if(dueIn <= 0){
      alertBox.innerHTML = `<div class="weigh-banner" style="border-color:var(--hl)"><div><b>⏰ È il momento di pesarti!</b> Controllo ${freqLabel} scaduto (ultima pesata: <b>${last.date}</b>, ${daysPassed} giorni fa).</div><button class="btn" style="padding:7px 14px;font-size:13px" onclick="$('#w-val').focus()">Registra pesata</button></div>`;
    } else {
      alertBox.innerHTML = `<div class="weigh-banner"><div><b>✅ Controllo ${freqLabel} in regola:</b> Ultima pesata <b>${last.w} kg</b> il ${last.date}. Prossima pesata richiesta tra <b>${dueIn} ${dueIn===1?'giorno':'giorni'}</b>.</div></div>`;
    }
  }

  // Lista ultime pesate (più recenti in alto)
  const listEl = $('#w-list');
  if(!sorted.length){
    listEl.innerHTML = '<div class="mu" style="padding:8px">Nessuna pesata salvata.</div>';
  } else {
    listEl.innerHTML = [...sorted].reverse().map((item, revIdx) => {
      const origIdx = st.weights.indexOf(item);
      const extra = [item.waist ? `Vita: ${item.waist}cm` : '', item.bf ? `BF: ${item.bf}%` : ''].filter(Boolean).join(' • ');
      return `<div class="hist-item">
        <div><b>${item.w} kg</b> <span class="mu">(${item.date})</span>${extra?`<div class="mu" style="font-size:11px">${extra}</div>`:''}</div>
        <button class="chip" data-delweight="${origIdx}" style="padding:3px 9px;font-size:12px;color:var(--hl)" title="Elimina">✕</button>
      </div>`;
    }).join('');
  }

  // Delta complessivo
  const deltaEl = $('#w-delta-badge');
  if(sorted.length >= 2){
    const diff = +(sorted[sorted.length-1].w - sorted[0].w).toFixed(1);
    const sign = diff > 0 ? '+' : '';
    const col = diff === 0 ? 'var(--mu)' : (diff > 0 ? 'var(--pri)' : 'var(--ok)');
    deltaEl.innerHTML = `<span style="color:${col}">Variazione totale: ${sign}${diff} kg</span>`;
  } else {
    deltaEl.textContent = '';
  }

  // Grafico di dispersione SVG
  const chartEl = $('#w-chart');
  if(!sorted.length){
    chartEl.innerHTML = '<div class="mu" style="text-align:center;padding:60px 10px">Registra almeno una pesata per visualizzare il grafico di dispersione.</div>';
    return;
  }

  const W = 560, H = 240, padL = 46, padR = 22, padT = 22, padB = 38;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const weights = sorted.map(d => d.w);
  const minW = Math.floor(Math.min(...weights) - 1.5);
  const maxW = Math.ceil(Math.max(...weights) + 1.5);
  const rangeW = Math.max(2, maxW - minW);

  const times = sorted.map(d => new Date(d.date + 'T00:00:00').getTime());
  const minT = Math.min(...times), maxT = Math.max(...times);
  const rangeT = maxT - minT;

  const pts = sorted.map((d, idx) => {
    const t = times[idx];
    const x = sorted.length === 1 ? padL + plotW / 2 : (rangeT > 0 ? padL + ((t - minT) / rangeT) * plotW : padL + (idx / (sorted.length - 1)) * plotW);
    const y = padT + plotH - ((d.w - minW) / rangeW) * plotH;
    return {x, y, w: d.w, date: d.date};
  });

  // Griglia orizzontale (4 tacche)
  let gridSvg = '';
  for(let g = 0; g <= 4; g++){
    const val = minW + (rangeW * g / 4);
    const gy = padT + plotH - (g / 4) * plotH;
    gridSvg += `<line x1="${padL}" y1="${gy}" x2="${W-padR}" y2="${gy}" stroke="var(--ln)" stroke-dasharray="3 3"/>`;
    gridSvg += `<text x="${padL-8}" y="${gy+4}" text-anchor="end" fill="var(--mu)" font-size="11">${val.toFixed(1)}</text>`;
  }

  // Linea di tendenza (regressione lineare semplice se >= 2 punti)
  let trendSvg = '';
  if(pts.length >= 2){
    const n = pts.length;
    const sumX = pts.reduce((a,p)=>a+p.x,0), sumY = pts.reduce((a,p)=>a+p.y,0);
    const sumXY = pts.reduce((a,p)=>a+p.x*p.y,0), sumXX = pts.reduce((a,p)=>a+p.x*p.x,0);
    const denom = (n * sumXX - sumX * sumX);
    if(denom !== 0){
      const slope = (n * sumXY - sumX * sumY) / denom;
      const intercept = (sumY - slope * sumX) / n;
      const x1 = pts[0].x, y1 = slope * x1 + intercept;
      const x2 = pts[n-1].x, y2 = slope * x2 + intercept;
      trendSvg = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--acc)" stroke-width="2.5" stroke-dasharray="6 4"/>`;
    }
  }

  const dotsSvg = pts.map(p => `
    <g>
      <circle cx="${p.x}" cy="${p.y}" r="6" fill="var(--pri)" stroke="var(--cd)" stroke-width="2">
        <title>${p.date}: ${p.w} kg</title>
      </circle>
      <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" fill="var(--ink)" font-weight="700" font-size="11">${p.w}</text>
      <text x="${p.x}" y="${H - 12}" text-anchor="middle" fill="var(--mu)" font-size="10">${p.date.slice(5)}</text>
    </g>`).join('');

  chartEl.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafico di dispersione pesate">
    ${gridSvg}
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT+plotH}" stroke="var(--ln)" stroke-width="1.5"/>
    <line x1="${padL}" y1="${padT+plotH}" x2="${W-padR}" y2="${padT+plotH}" stroke="var(--ln)" stroke-width="1.5"/>
    ${trendSvg}
    ${dotsSvg}
  </svg>`;
}

$('#w-freq').addEventListener('change', ev => {
  st.wFreq = +ev.target.value || 7;
  save();
  renderWeights();
  toast('Frequenza pesate aggiornata!');
});

$('#w-add-btn').addEventListener('click', () => {
  const date = $('#w-date').value || new Date().toISOString().slice(0,10);
  const w = parseFloat($('#w-val').value);
  const waist = parseFloat($('#w-waist').value) || null;
  const bf = parseFloat($('#w-bf').value) || null;
  if(!w || w < 30 || w > 300) return toast('Inserisci un peso valido in kg!');
  const existingIdx = st.weights.findIndex(item => item.date === date);
  const entry = {date, w: +w.toFixed(1), waist, bf};
  if(existingIdx > -1) st.weights[existingIdx] = entry;
  else st.weights.push(entry);
  $('#w-val').value = '';
  $('#w-waist').value = '';
  $('#w-bf').value = '';
  if(currentUser){
    st.bodyProfile = Object.assign(st.bodyProfile || {}, { w: entry.w });
    DIET_STATE.w = entry.w;
    if($('#d-w')) $('#d-w').value = entry.w;
    if($('#cal-w')) $('#cal-w').value = entry.w;
    if($('#wat-w')) $('#wat-w').value = entry.w;
    st.dietPrefs = Object.assign(st.dietPrefs || { ...DIET_STATE }, { w: entry.w });
    calcCalories();
    calcWater();
    computeDietCalories();
  }
  save();
  renderWeights();
  toast(`⚖️ Pesata di ${entry.w} kg registrata e salvata sul profilo!`);
});

document.addEventListener('click', ev => {
  const btn = ev.target.closest('[data-delweight]');
  if(btn){
    st.weights.splice(+btn.dataset.delweight, 1);
    save();
    renderWeights();
    toast('Rilevazione eliminata');
  }
});

renderChatHistory();
renderWeights();


/* Gestione Modale Credenziali, Login, Registrazione e Logout */
$('#auth-btn').addEventListener('click', () => {
  if(currentUser){
    $('#pesate').scrollIntoView({behavior:'smooth'});
  } else {
    openAuthModal('login');
  }
});
function exportFullProfileJSON(){
  if(!currentUser){
    toast('⚠️ Accedi prima al tuo profilo personale per esportarlo.');
    return;
  }
  const backup = {
    app: 'FORMA_400',
    type: 'full_profile_backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    username: currentUser,
    profile: {
      created: cloudCreated || new Date().toISOString().slice(0,10),
      data: currentPayload()
    }
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0,10);
  a.download = `forma400_profilo_${currentUser}_${dateStr}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast(`💾 Backup completo del profilo "${currentUser}" scaricato!`);
}

function handleProfileImportFile(file){
  if(!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try{
      const parsed = JSON.parse(e.target.result);
      if(parsed.type !== 'full_profile_backup' || !parsed.username || !parsed.profile || !parsed.profile.data){
        toast('⚠️ File non riconosciuto come backup profilo FORMA 400.');
        return;
      }
      if(!currentUid){
        toast('🔒 Accedi prima al tuo account: il backup verrà salvato sul cloud.');
        openAuthModal('login');
        return;
      }
      const ok = confirm(`Sostituire i dati dell'account "${currentUser}" con quelli del backup (${parsed.exportedAt ? parsed.exportedAt.slice(0,10) : 'file'})?`);
      if(!ok) return;
      if(parsed.profile.created) cloudCreated = parsed.profile.created;
      cloudData = parsed.profile.data;
      loadUserState();
      save();
      if($('#auth-dlg')?.open) $('#auth-dlg').close();
      applyProfileInputs();
      cfg();
      lib();
      plan();
      if(typeof renderChatHistory === 'function') renderChatHistory();
      if(typeof renderWeights === 'function') renderWeights();
      if(typeof initDietUI === 'function') initDietUI();
      updateAuthUI();
      if(typeof updateAiModeUI === 'function') updateAiModeUI();
      toast(`✅ Backup ripristinato sull'account "${currentUser}" e sincronizzato sul cloud!`);
    }catch(err){
      toast('❌ Errore nella lettura del file JSON di backup.');
    }
  };
  reader.readAsText(file);
}

$('#gate-login-btn').addEventListener('click', () => openAuthModal('login'));
$('#gate-reg-btn').addEventListener('click', () => openAuthModal('register'));
$('#gate-imp-profile-btn')?.addEventListener('click', () => $('#imp-profile-file').click());
$('#dlg-imp-profile-btn')?.addEventListener('click', () => $('#imp-profile-file').click());
$('#imp-profile-file')?.addEventListener('change', ev => {
  handleProfileImportFile(ev.target.files[0]);
  ev.target.value = '';
});
document.addEventListener('click', ev => {
  if(ev.target.closest('#export-profile-btn')) exportFullProfileJSON();
  else if(ev.target.closest('#import-profile-btn')) $('#imp-profile-file').click();
});
$('#auth-close').addEventListener('click', () => $('#auth-dlg').close());
$('#auth-dlg').addEventListener('click', ev => { if(ev.target.id === 'auth-dlg') $('#auth-dlg').close(); });
$('#tab-login').addEventListener('click', () => openAuthModal('login'));
$('#tab-reg').addEventListener('click', () => openAuthModal('register'));

/* ---- Helper profilo e sincronizzazione multi-dispositivo ---- */
function currentPayload(){
  return {
    goal:st.goal,maxLv:st.maxLv,nd:st.nd,split:st.split,eq:st.eq,plan:st.plan,favs:st.favs,theme:st.theme,
    history:st.history,chatHistory:st.chatHistory.slice(-80),weights:st.weights,wFreq:st.wFreq,
    geminiKey:st.geminiKey||'',dietPrefs:st.dietPrefs||null,dietPlan:st.dietPlan||null,
    ail:st.ail||{gk:0,sc:0,sp:0,po:0}, rmRecords:st.rmRecords||{}, customEx:st.customEx||[],
    pro:st.pro||{active:false,code:'',date:''}, corso:st.corso||{}, wGoal:st.wGoal||3,
    schede:Array.isArray(st.schede)?st.schede:[], schedaCur:st.schedaCur||'',
    bodyProfile:st.bodyProfile||defaultState().bodyProfile
  };
}
const todayStr=()=>new Date().toISOString().slice(0,10);
const cleanKey=s=>String(s||'').toLowerCase().replace(/[^a-z0-9._-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,24)||'atleta';
function safeRender(fn){ try{ fn(); }catch(e){ console.warn('[FORMA] render:', e); } }
function activateProfile(key){
  currentUser = key;
  loadUserState();
  $('#auth-dlg').close();
  // I renderer non devono mai bloccare l'attivazione del profilo (es. dati cloud di una versione vecchia)
  safeRender(applyProfileInputs); safeRender(cfg); safeRender(lib); safeRender(plan);
  safeRender(renderChatHistory); safeRender(renderWeights); safeRender(initDietUI);
  updateAuthUI();
  if(typeof updateAiModeUI === 'function') updateAiModeUI();
}

/* Completa il login cloud (Google o email/password): carica i dati dell'utente
   da Firestore users/{uid} e li applica all'app -> identici su ogni dispositivo */
async function finishCloudLogin(fbUser, ident){
  if(!(window.FormaCloud && window.FormaCloud.available())) return;
  const uid = fbUser.uid;
  if(currentUid === uid) return; // già attivo (double-fire dell'auth state)
  currentUid = uid;
  const email = String(fbUser.email || '');
  const cloudRec = await window.FormaCloud.loadUserByUid(uid);
  let data = (cloudRec && cloudRec.data) || null;
  let username = (cloudRec && cloudRec.username) || '';
  if(!username){
    const raw = (ident && !String(ident).includes('@') && ident) || fbUser.displayName || (email.split('@')[0]) || '';
    username = cleanKey(raw || 'atleta');
  }
  // Migrazione una tantum: vecchi dati del browser caricati sul cloud al primo login
  if(!data){
    const legacy = takeLegacyLocalData(ident, uid);
    if(legacy && legacy.data){
      data = legacy.data;
      if(!cloudRec || !cloudRec.username) username = cleanKey(String(ident||'').split('@')[0]) || username;
      toast('📦 Vecchi dati trovati su questo browser: caricati sul tuo account cloud.');
    }
  }
  const hadCloud = !!(cloudRec && cloudRec.data);
  if(!data) data = currentPayload(); // l'ospite porta con sé ciò che ha già fatto
  currentUid = uid;
  cloudEmail = (cloudRec && cloudRec.email) || email || '';
  cloudCreated = (cloudRec && cloudRec.created) || todayStr();
  cloudData = data;
  if(!hadCloud) await window.FormaCloud.saveUser(uid, { username, email: cloudEmail, created: cloudCreated, data });
  purgeLegacyLocalKeys(); // da qui in poi: nessun dato dell'app nel browser
  activateProfile(username);
  toast(hadCloud ? `🔓 Bentornato ${username}! Dati sincronizzati dal cloud.` : `✨ Account "${username}" pronto e sincronizzato sul cloud!`);
}

/* Messaggio d'aiuto quando firebase-config.js non è stato caricato:
   distingue i tre casi possibili così l'utente sa subito cosa fare. */
function formaCloudHelpMsg(){
  if(location.protocol === 'file:'){
    return 'Hai aperto la pagina dal disco (file://): Firebase non può partire così. Avvia un server locale (nella cartella del sito: python -m http.server 8000, poi apri http://localhost:8000) oppure usa il sito pubblicato su GitHub Pages.';
  }
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1'){
    return 'Manca firebase-config.js nella cartella del sito: copia firebase-config.example.js come firebase-config.js e incolla il tuo oggetto firebaseConfig completo (Console Firebase → Impostazioni progetto → General → Le tue app → Config).';
  }
  return 'firebase-config.js non trovato su questo indirizzo (' + location.host + '): controlla che in GitHub Actions il workflow "Deploy to GitHub Pages" sia verde, che il Secret FIREBASE_CONFIG esista (Settings → Secrets and variables → Actions) e che Pages → Source sia "GitHub Actions", poi ricarica con Ctrl+F5.';
}

$('#auth-form').addEventListener('submit', async ev => {
  ev.preventDefault();
  const identRaw = $('#auth-user').value.trim();
  const ident = identRaw.toLowerCase();
  const pass = $('#auth-pass').value;
  const errEl = $('#auth-err');
  const showErr = m => { errEl.textContent = m; errEl.style.display = 'block'; };
  errEl.style.display = 'none';
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ident);

  // Cloud only: ogni account vive su Firebase Auth -> la password serve sempre (6+)
  if(ident.length < 3 || pass.length < 6){
    showErr(isEmail
      ? 'Inserisci la tua email e una password di almeno 6 caratteri.'
      : 'Inserisci una email (o uno username di almeno 3 caratteri) e una password di almeno 6 caratteri.');
    return;
  }
  if(!(window.FormaCloud && window.FormaCloud.available())){
    showErr(formaCloudHelpMsg());
    return;
  }

  const submitBtn = $('#auth-submit');
  const prevBtnTxt = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = '⏳ Verifica credenziali...';

  try {
    if(authMode === 'register'){
      /* ---------- REGISTRAZIONE (nuovo account su Firebase Auth) ---------- */
      try{
        const cred = await window.FormaCloud.authRegister(ident, pass);
        await finishCloudLogin({ uid: cred.uid, email: isEmail ? ident : '' }, ident);
      }catch(e){
        const code = String((e && e.code) || '');
        if(/email-already-in-use/i.test(code)){ showErr('Questa email/username è già registrata: passa alla scheda "Accedi".'); return; }
        if(/weak-password/i.test(code)){ showErr('Password troppo debole: servono almeno 6 caratteri.'); return; }
        if(/invalid-email/i.test(code)){ showErr('Email non valida.'); return; }
        if(/operation-not-allowed|configuration-not-found/i.test(code)){
          showErr('Firebase Authentication non ha il provider Email/Password attivo: Console → Authentication → Sign-in method → attiva "Email/Password".'); return;
        }
        if(/invalid-api-key|api-key-not-valid/i.test(code)){
          showErr('Config Firebase non valida: controlla il Secret FIREBASE_CONFIG su GitHub (apiKey, projectId, appId).'); return;
        }
        showErr('Registrazione non riuscita (' + code + '): riprova.');
      }
    } else {
      /* ---------- LOGIN (email reale o email sintetica username legacy) ---------- */
      try{
        const cred = await window.FormaCloud.authLogin(ident, pass);
        await finishCloudLogin({ uid: cred.uid, email: isEmail ? ident : '' }, ident);
      }catch(e){
        const code = String((e && e.code) || '');
        if(/invalid-credential|invalid-login-credentials|wrong-password|user-not-found|invalid-email/i.test(code)){
          showErr('Credenziali non valide: nessun account trovato con questa email/username e password.');
          return;
        }
        if(/operation-not-allowed|configuration-not-found/i.test(code)){
          showErr('Firebase Authentication non ha il provider Email/Password attivo: Console → Authentication → Sign-in method → attiva "Email/Password".'); return;
        }
        if(/too-many-requests/i.test(code)){ showErr('Troppi tentativi: attendi qualche minuto e riprova.'); return; }
        showErr('Accesso non riuscito (' + code + '): riprova.');
      }
    }
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = prevBtnTxt;
  }
});

document.addEventListener('click', ev => {
  if(ev.target.closest('#logout-btn')){
    if(window.FormaCloud?.authLogout) window.FormaCloud.authLogout();
    currentUid = null; currentUser = null; cloudData = null; cloudEmail = ''; cloudCreated = '';
    loadUserState();
    applyProfileInputs(); cfg(); lib(); plan(); renderChatHistory(); renderWeights(); initDietUI(); updateAuthUI(); updateAiModeUI();
    toast('🚪 Disconnesso. Spazio personale protetto.');
  }
});

/* ---- Login con account Google ---- */
$('#auth-google')?.addEventListener('click', async () => {
  const btn = $('#auth-google');
  const errEl = $('#auth-err');
  errEl.style.display = 'none';
  if(!(window.FormaCloud && window.FormaCloud.available())){
    errEl.textContent = formaCloudHelpMsg();
    errEl.style.display = 'block';
    return;
  }
  const prev = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '⏳ Apertura Google...';
  try{
    const res = await window.FormaCloud.authGoogle();
    if(res && res.redirected){
      toast('🔁 Reindirizzamento a Google in corso...');
      return; // la pagina riparte e completa il login al ritorno
    }
    if(res && res.uid) await finishCloudLogin(res);
  }catch(e){
    const code = String((e && e.code) || '');
    const msgs = {
      'auth/popup-closed-by-user': "Finestra Google chiusa prima di completare l'accesso: riprova.",
      'auth/cancelled-popup-request': 'Accesso Google annullato.',
      'auth/popup-blocked': 'Il browser ha bloccato il popup di Google: consenti i popup e riprova.',
      'auth/unauthorized-domain': 'Questo dominio non è autorizzato: aggiungilo in Firebase Console → Authentication → Settings → Authorized domains.',
      'auth/operation-not-allowed': 'Il provider Google non è attivo: abilitalo in Firebase Console → Authentication → Sign-in method.',
      'auth/network-request-failed': 'Rete non raggiungibile: controlla la connessione e riprova.'
    };
    errEl.textContent = msgs[code] || ('Accesso Google non riuscito: ' + ((e && e.message) || e));
    errEl.style.display = 'block';
  }finally{
    btn.disabled = false;
    btn.innerHTML = prev;
  }
});

// Mostra il bottone Google solo quando il cloud è configurato.
// NB: va chiamata DOPO che window.FormaCloud esiste (la chiamavamo
// prima della sua definizione e il bottone restava nascosto per sempre).
function updateGoogleBtn(){
  const wrap = $('#auth-google-wrap');
  if(wrap) wrap.style.display = (window.FormaCloud && window.FormaCloud.available()) ? '' : 'none';
}

updateAuthUI();

/* ============================================================================
   HELPER CONDIVISO GEMINI API (USATO DA AI COACH E GENERATORE DIETA)
   ============================================================================ */
async function askGeminiWithFallback(apiKey, promptText){
  const cleanKey = sanitizeApiKey(apiKey);
  if(!cleanKey) throw new Error('API Key Gemini mancante.');
  let modelsToTry = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro', 'gemini-3.1-flash-lite-preview'];
  try {
    const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`, {
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer'
    });
    const listData = await listRes.json();
    if (listData && Array.isArray(listData.models)) {
      const dynamicModels = listData.models
        .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => m.name.replace(/^models\//, ''))
        .filter(name => /gemini/i.test(name) && !/vision|embedding|aqa|tts|image|audio|robotics|computer-use/i.test(name));
      if (dynamicModels.length) {
        dynamicModels.sort((a, b) => {
          const score = s => (/flash/i.test(s) ? 10 : 0) + (/2\.5|3\./i.test(s) ? 6 : 0);
          return score(b) - score(a);
        });
        modelsToTry = [...new Set([...dynamicModels, ...modelsToTry])];
      }
    }
  } catch (e) {}

  let lastErr;
  for(const m of modelsToTry){
    try{
      return await callGeminiModel(cleanKey, m, promptText);
    }catch(e){
      lastErr = e;
    }
  }
  throw lastErr || new Error('Nessun modello Gemini disponibile.');
}

/* ============================================================================
   GENERATORE DIETA SU MISURA & FABBISOGNO CALORICO (AREA PERSONALE v15)
   ============================================================================ */
const DIET_STATE = {
  sex: 'm',
  age: 28,
  w: 75,
  h: 178,
  act: 1.55,
  goal: 'bulk',       // cut | recomp | maint | bulk
  type: 'omnivore',   // omnivore | mediterranean | highprot | vegetarian | vegan | keto | alternative
  altNotes: '',       // preferenze dieta completamente alternativa
  mealsCount: 3,      // 2 | 3 | 4 pasti principali
  snacksCount: 1,     // 0 | 1 | 2 | 3 spuntini
  time: 'fast',       // fast | medium | advanced
  budget: 'normal'    // budget | normal | luxury
};

function buildMealSlots(mealsCount, snacksCount){
  const mCnt = Math.max(2, Math.min(4, Number(mealsCount) || 3));
  const sCnt = Math.max(0, Math.min(3, Number(snacksCount) ?? 1));

  const mainDefs = mCnt === 2
    ? [
        { key: 'pranzo', label: '🍝 Pranzo Principale', dbKey: 'pranzo', weight: 1.05 },
        { key: 'cena',   label: '🌙 Cena Principale',   dbKey: 'cena',   weight: 0.95 }
      ]
    : mCnt === 3
    ? [
        { key: 'colazione', label: '☀️ Colazione', dbKey: 'colazione', weight: 0.75 },
        { key: 'pranzo',    label: '🍝 Pranzo',    dbKey: 'pranzo',    weight: 1.15 },
        { key: 'cena',      label: '🌙 Cena',      dbKey: 'cena',      weight: 0.90 }
      ]
    : [
        { key: 'colazione', label: '☀️ Colazione',            dbKey: 'colazione', weight: 0.70 },
        { key: 'pranzo',    label: '🍝 Pranzo',               dbKey: 'pranzo',    weight: 1.05 },
        { key: 'pasto_extra', label: '⚡ Pasto Post-WO / Extra', dbKey: 'pranzo',  weight: 0.70 },
        { key: 'cena',      label: '🌙 Cena',                 dbKey: 'cena',      weight: 0.85 }
      ];

  const snackLabels = ['🥜 Spuntino Mattina', '🍎 Spuntino Pomeriggio', '🥛 Spuntino Serale / Pre-Nanna'];
  const snackDefs = Array.from({ length: sCnt }, (_, idx) => ({
    key: 'spuntino_' + (idx + 1),
    label: sCnt === 1 ? '🥜 Spuntino' : (snackLabels[idx] || `🥜 Spuntino ${idx + 1}`),
    dbKey: 'spuntino',
    weight: 0.42
  }));

  // Ordine cronologico naturale nella giornata
  const ordered = [];
  if(mCnt >= 3) ordered.push(mainDefs[0]); // Colazione
  if(sCnt >= 1 && mCnt >= 3) ordered.push(snackDefs[0]); // Spuntino mattina
  ordered.push(mCnt === 2 ? mainDefs[0] : mainDefs[1]); // Pranzo
  if(sCnt === 1 && mCnt === 2) ordered.push(snackDefs[0]);
  if(sCnt >= 2) ordered.push(snackDefs[1]); // Spuntino pomeriggio
  if(mCnt === 4) ordered.push(mainDefs[2]); // Pasto Post-WO / Extra
  ordered.push(mainDefs[mainDefs.length - 1]); // Cena
  if(sCnt >= 3) ordered.push(snackDefs[2]); // Spuntino pre-nanna

  const totalWeight = ordered.reduce((acc, s) => acc + s.weight, 0) || 1;
  return ordered.map(s => ({
    key: s.key,
    label: s.label,
    dbKey: s.dbKey,
    pct: s.weight / totalWeight
  }));
}

const MEAL_DB = {
  colazione: [
    { types:['omnivore','mediterranean','highprot','vegetarian'], time:'fast', budget:'budget', name:'Porridge d\'avena con latte e uova sode', base:'Fiocchi d\'avena, latte parzialmente scremato, 2 uova sode, cannella', prep:'5 min: scalda l\'avena nel latte (microonde/pentolino) e abbina uova sode già pronte.' },
    { types:['omnivore','mediterranean','highprot','vegetarian'], time:'fast', budget:'normal', name:'Yogurt greco 0%, muesli croccante e frutti di bosco', base:'Yogurt greco 0%, muesli integrale senza zuccheri, mirtilli, miele, mandorle', prep:'3 min: assembla lo yogurt greco in ciotola con muesli, frutta fresca e mandorle.' },
    { types:['omnivore','mediterranean','highprot'], time:'fast', budget:'luxury', name:'Toast di segale artigianale con salmone selvaggio, avocado e uova bio', base:'Pane di segale a lievitazione naturale, salmone selvaggio affumicato, avocado Hass, uova bio', prep:'8 min: tosta il pane, disponi avocado a fette, salmone selvaggio e uova strapazzate morbide.' },
    { types:['omnivore','mediterranean','highprot','vegetarian'], time:'medium', budget:'budget', name:'Crepes proteiche di albume e farina d\'avena con marmellata 100% frutta', base:'Albume d\'uovo, farina d\'avena, composta di frutta senza zuccheri aggiunti', prep:'15 min: frusta albume e avena, cuoci in padella antiaderente 2 min per lato e farcisci.' },
    { types:['omnivore','mediterranean','highprot','vegetarian'], time:'medium', budget:'normal', name:'Pancake proteici avena, albume, banana e burro d\'arachidi', base:'Farina d\'avena, albumi, banana matura, burro d\'arachidi 100%', prep:'18 min: frulla gli ingredienti, cuoci i pancake a fuoco dolce e guarnisci con burro d\'arachidi.' },
    { types:['omnivore','mediterranean','highprot','vegetarian'], time:'advanced', budget:'normal', name:'Torta morbida in padella con ricotta, avena, mele e cannella', base:'Ricotta vaccina, fiocchi d\'avena, mela renetta, 1 uovo, lievito per dolci', prep:'35 min: amalgama l\'impasto e cuoci coperto a fiamma bassissima fino a doratura.' },
    { types:['omnivore','mediterranean','highprot','vegetarian'], time:'advanced', budget:'luxury', name:'French toast brioche proteico con crema di ricotta, pistacchio di Bronte e lamponi', base:'Pan brioche integrale artigianale, albume, ricotta fresca, crema pura di pistacchio DOP, lamponi', prep:'35 min: immergi le fette nell\'albume aromatizzato alla vaniglia, rosola nel burro chiarificato e farcisci.' },
    { types:['vegan','alternative'], time:'fast', budget:'budget', name:'Avena istantanea con bevanda di soia e semi di lino', base:'Fiocchi d\'avena, bevanda di soia senza zuccheri, semi di lino macinati, banana', prep:'5 min: idrata i fiocchi d\'avena nella bevanda di soia calda e aggiungi banana e semi.' },
    { types:['vegan','alternative'], time:'fast', budget:'normal', name:'Yogurt di soia al naturale con granola proteica e frutti rossi', base:'Yogurt di soia senza zuccheri, granola croccante, lamponi, noci', prep:'3 min: versa lo yogurt in tazza e completa con granola e frutta.' },
    { types:['vegan','alternative'], time:'medium', budget:'normal', name:'Tofu scramble alla curcuma su pane di grano saraceno con avocado', base:'Tofu al naturale, curcuma, pane di grano saraceno tostato, avocado, pomodorini', prep:'15 min: sbriciola il tofu in padella con curcuma e pepe nero e servilo su pane tostato.' },
    { types:['vegan','alternative'], time:'advanced', budget:'luxury', name:'Chia pudding al cocco con proteine di pisello, mango fresco e noci pecan', base:'Semi di chia, latte di cocco bio, isolato proteico vegano, mango maturo, noci pecan', prep:'35 min (+ riposo): monta la crema al cocco e chia e stratifica con dadolata di mango e noci pecan.' },
    { types:['keto','alternative'], time:'fast', budget:'budget', name:'Uova strapazzate al burro ghee con pancetta croccante', base:'3 uova intere, burro ghee senza lattosio, bacon croccante, caffè amaro', prep:'7 min: rosola il bacon in padella e strapazza le uova nel fondo di cottura.' },
    { types:['keto'], time:'medium', budget:'normal', name:'Omelette al formaggio stagionato, spinacini e semi di zucca', base:'3 uova, formaggio grattugiato, spinaci freschi, olio EVO, semi di zucca', prep:'15 min: appassisci gli spinaci, versa le uova sbattute con formaggio e piega l\'omelette.' },
    { types:['keto'], time:'advanced', budget:'luxury', name:'Uova alla Benedict keto su cialda di parmigiano con salmone selvaggio e avocado', base:'Uova bio in camicia, cialda croccante di Parmigiano 36 mesi, salmone selvaggio, salsa olandese', prep:'35 min: prepara le cialde al forno, monta la salsa olandese a bagnomaria e impiatta con uova in camicia.' },
    { types:['alternative'], time:'fast', budget:'normal', name:'Gallette di riso integrale con crema di mandorle 100%, albume strapazzato e kiwi', base:'Gallette di riso integrale, albumi pastorizzati, crema di mandorle tostate, kiwi fresco', prep:'6 min: cuoci gli albumi in padella antiaderente e abbinali alle gallette con crema di mandorle e kiwi.' },
    { types:['alternative'], time:'medium', budget:'normal', name:'Porridge salato di grano saraceno con salmone affumicato, zucchine e semi di zucca', base:'Fiocchi di grano saraceno, salmone affumicato, zucchine grattugiate, olio EVO, semi di zucca', prep:'15 min: cuoci il grano saraceno in acqua o brodo vegetale e completa con salmone e zucchine.' }
  ],
  pranzo: [
    { types:['omnivore','mediterranean','highprot'], time:'fast', budget:'budget', name:'Riso basmati, tonno al naturale, ceci e olio EVO', base:'Riso basmati precotto/veloce, tonno al naturale, ceci in vetro, olio extravergine d\'oliva', prep:'8 min: scalda il riso e unisci tonno sgocciolato, ceci e olio EVO a crudo.' },
    { types:['omnivore','mediterranean','highprot','alternative'], time:'fast', budget:'normal', name:'Bowl di pollo grigliato, quinoa, edamame e avocado', base:'Petto di pollo a straccetti, quinoa già cotta, edamame, avocado, salsa tamari senza glutine', prep:'10 min: salta gli straccetti di pollo e componi la bowl con quinoa, edamame e avocado.' },
    { types:['omnivore','mediterranean','highprot','alternative'], time:'fast', budget:'luxury', name:'Tartare di tonno rosso pinna gialla con riso Venere, mango e olio EVO DOP', base:'Tonno rosso abbattuto freschissimo, riso Venere, avocado Hass, olio EVO monocultivar', prep:'10 min: condisci la tartare al coltello con lime ed erba cipollina e servila con riso Venere.' },
    { types:['omnivore','mediterranean','highprot'], time:'medium', budget:'budget', name:'Pasta integrale con sgombro al naturale, pomodorini e olive', base:'Pasta integrale, filetti di sgombro, pomodorini datterini, olive nere, olio EVO', prep:'15 min: cuoci la pasta e saltala in padella con pomodorini, olive e sgombro sfilettato.' },
    { types:['omnivore','mediterranean','highprot'], time:'medium', budget:'normal', name:'Pasta integrale con ragù bianco di tacchino e zucchine', base:'Pasta di grano duro integrale, macinato di tacchino, zucchine, parmigiano 24 mesi', prep:'20 min: rosola macinato di tacchino e zucchine a cubetti, poi manteca con la pasta.' },
    { types:['omnivore','mediterranean','highprot'], time:'advanced', budget:'normal', name:'Lasagna proteica di zucchine, ricotta magra e macinato magro di manzo', base:'Sfoglie integrali/zucchine grigliate, macinato magro di manzo, ricotta, passata di pomodoro', prep:'45 min: prepara il ragù magro, stratifica gli ingredienti e inforna a 190°C per 25 min.' },
    { types:['omnivore','mediterranean','highprot','alternative'], time:'advanced', budget:'luxury', name:'Filetto di ricciola scottato con riso Venere, asparagi e emulsione agli agrumi', base:'Filetto di ricciola fresca, riso Venere integrale, asparagi verdi, olio EVO DOP, arancia bio', prep:'40 min: cuoci il riso Venere, sbollenta gli asparagi e scotta la ricciola mantenendola succosa al cuore.' },
    { types:['vegetarian'], time:'fast', budget:'budget', name:'Insalatona di farro, feta greca, pomodorini e olive', base:'Farro perlato precotto, formaggio feta, pomodorini, olive taggiasche, olio EVO', prep:'7 min: mescola il farro con feta a cubetti, verdure fresche e olio EVO.' },
    { types:['vegetarian'], time:'medium', budget:'normal', name:'Pasta integrale con pesto di basilico, ricotta fresca e pinoli', base:'Pasta integrale, pesto genovese, ricotta vaccina, pinoli tostati', prep:'15 min: cuoci la pasta e manteca fuori dal fuoco con pesto e ricotta cremosi.' },
    { types:['vegetarian'], time:'advanced', budget:'luxury', name:'Risotto allo zafferano con burrata pugliese e granella di nocciole', base:'Riso Carnaroli riserva, pistilli di zafferano, burrata fresca, nocciole IGP del Piemonte', prep:'35 min: tosta e sfuma il Carnaroli, porta a cottura con brodo vegetale e manteca con burrata.' },
    { types:['vegan','alternative'], time:'fast', budget:'budget', name:'Cous cous di mais e riso con lenticchie, carote e tahina', base:'Cous cous senza glutine, lenticchie cotte, carote julienne, salsa tahina e limone', prep:'8 min: reidrata il cous cous con acqua bollente e condisci con lenticchie e crema tahina.' },
    { types:['vegan','alternative'], time:'medium', budget:'normal', name:'Tempeh glassato al tamari con riso jasmine e broccoli al vapore', base:'Tempeh biologico, riso jasmine, broccoli, salsa tamari, semi di sesamo', prep:'20 min: rosola il tempeh a fettine fino a doratura e servilo con riso e broccoli.' },
    { types:['vegan','alternative'], time:'advanced', budget:'luxury', name:'Filetto di seitan artigianale ai funghi porcini con polenta taragna', base:'Seitan bio artigianale, funghi porcini freschi, farina di grano saraceno, olio EVO DOP', prep:'40 min: trifola i porcini con timo, scotta il seitan e impiatta su polenta taragna fumante.' },
    { types:['keto'], time:'fast', budget:'normal', name:'Insalata Caesar con pollo, scaglie di parmigiano, uova e avocado', base:'Petto di pollo, lattuga romana, parmigiano reggiano, uovo sodo, avocado, olio EVO', prep:'10 min: assembla tutti gli ingredienti già pronti e condisci con emulsione di olio EVO e limone.' },
    { types:['keto'], time:'medium', budget:'budget', name:'Burger di manzo alla piastra con cheddar, zucchine trifolate e maionese', base:'Hamburger di manzo, formaggio cheddar, zucchine, maionese, insalata verde', prep:'18 min: cuoci i burger alla piastra, fondi il cheddar sopra e accompagna con zucchine.' },
    { types:['keto'], time:'advanced', budget:'luxury', name:'Tagliata di manzo Fassona con rucola, burrata pugliese e gherigli di noce', base:'Controfiletto scelto di Fassona, rucola selvatica, burrata fresca, noci, olio EVO', prep:'35 min: porta la carne a temperatura, sigilla in ghisa, lascia riposare e servi con burrata.' },
    { types:['alternative'], time:'medium', budget:'normal', name:'Poke bowl alternativa con salmone scottato, patate dolci, edamame e alga nori', base:'Salmone fresco a cubetti, patate dolci al forno, edamame, cetrioli, sesamo, olio di sesamo', prep:'20 min: cuoci le patate dolci a dadini, scotta il salmone e componi la bowl.' }
  ],
  spuntino: [
    { types:['omnivore','mediterranean','highprot','vegetarian'], time:'fast', budget:'budget', name:'Pane integrale con ricotta magra e miele', base:'Pane integrale a fette, ricotta vaccina, un cucchiaino di miele millefiori', prep:'3 min: spalma la ricotta sul pane e aggiungi un filo di miele.' },
    { types:['omnivore','mediterranean','highprot'], time:'fast', budget:'normal', name:'Shake proteico Whey con banana e mandorle', base:'Proteine del siero (Whey), banana matura, mandorle pelate', prep:'2 min: shakera le proteine in acqua/latte e accompagna con banana e mandorle.' },
    { types:['omnivore','mediterranean','highprot','alternative'], time:'fast', budget:'luxury', name:'Bresaola della Valtellina IGP, Parmigiano 36 mesi e noci', base:'Bresaola punta d\'anca IGP, scaglie di Parmigiano Reggiano 36 mesi, noci di Sorrento', prep:'4 min: impiattamento espresso a freddo con un filo d\'olio EVO.' },
    { types:['omnivore','mediterranean','highprot','vegetarian'], time:'medium', budget:'normal', name:'Mug cake proteica al cacao e burro d\'arachidi', base:'Farina d\'avena, albume/proteine, cacao amaro, burro d\'arachidi 100%', prep:'12 min: mescola in tazza e cuoci 2 minuti al microonde.' },
    { types:['vegan','alternative'], time:'fast', budget:'budget', name:'Hummus di ceci con gallette di mais e carote', base:'Hummus di ceci, gallette di mais, bastoncini di carota fresca', prep:'3 min: spalma l\'hummus sulle gallette e accompagna con carote croccanti.' },
    { types:['vegan','alternative'], time:'medium', budget:'luxury', name:'Smoothie bowl cacao crudo, proteine vegetali, anacardi e cocco', base:'Proteine vegane al cacao, crema di anacardi bio, scaglie di cocco, frutti rossi', prep:'12 min: frulla fino a ottenere una crema densa e decora con cocco e frutta.' },
    { types:['keto','alternative'], time:'fast', budget:'normal', name:'Noci macadamia, cioccolato fondente 90% e cubetti di parmigiano', base:'Noci macadamia, cioccolato extra fondente 90%, Parmigiano Reggiano', prep:'2 min: porziona gli ingredienti per uno spuntino pratico a basso indice glicemico.' },
    { types:['alternative'], time:'fast', budget:'normal', name:'Edamame al vapore con sale marino integrale e semi di zucca tostati', base:'Fagioli di soia edamame, semi di zucca tostati, olio EVO', prep:'5 min: scalda gli edamame al vapore e condisci con semi di zucca e un filo d\'olio.' },
    { types:['alternative'], time:'fast', budget:'budget', name:'Mela croccante, crema di anacardi 100% e lupini in salamoia', base:'Mela verde o fuji, crema pura di anacardi, lupini decorticati', prep:'2 min: spuntino 100% vegetale, senza glutine e senza lattosio.' }
  ],
  cena: [
    { types:['omnivore','mediterranean','highprot'], time:'fast', budget:'budget', name:'Frittata di albumi e uova con patate al microonde e spinaci', base:'2 uova + 150ml albume, patate lesse/al vapore, spinaci freschi, olio EVO', prep:'10 min: cuoci le patate a cubetti al microonde e prepara la frittata morbida in padella.' },
    { types:['omnivore','mediterranean','highprot'], time:'fast', budget:'normal', name:'Petto di pollo alla piastra con cous cous veloce e zucchine', base:'Fettine di petto di pollo, cous cous precotto, zucchine a rondelle, olio EVO', prep:'10 min: griglia il pollo e accompagna con cous cous reidratato in 5 minuti.' },
    { types:['omnivore','mediterranean','highprot','alternative'], time:'medium', budget:'normal', name:'Salmone al forno con patate dolci e fagiolini', base:'Trancio di salmone, patate dolci americane, fagiolini, limone ed erbe aromatiche', prep:'22 min: inforna salmone e patate dolci a cubetti a 200°C e servi con fagiolini.' },
    { types:['omnivore','mediterranean','highprot','alternative'], time:'advanced', budget:'normal', name:'Pollo al curry leggero con latte di cocco, zenzero e riso basmati', base:'Bocconcini di pollo, latte di cocco light, curry, zenzero fresco, riso basmati', prep:'35 min: rosola le spezie, stufa il pollo nel latte di cocco e servi con basmati.' },
    { types:['omnivore','mediterranean','highprot','alternative'], time:'advanced', budget:'luxury', name:'Filetto di manzo alla piastra con purè di patate viola e tartufo nero', base:'Filetto di manzo scelto, patate viola, olio EVO DOP, scaglie di tartufo nero pregiato', prep:'40 min: prepara la vellutata di patate viola, scotta il filetto al sangue/media cottura e rifinisci al tartufo.' },
    { types:['vegetarian'], time:'fast', budget:'budget', name:'Fiocchi di latte con pane di segale, pomodori e olio EVO', base:'Fiocchi di latte magri, pane di segale integrale, pomodori cuore di bue, origano', prep:'5 min: servi i fiocchi di latte conditi con origano e olio EVO accanto al pane tostato.' },
    { types:['vegetarian'], time:'medium', budget:'normal', name:'Burger di legumi e quinoa con zucchine grigliate e scamorza', base:'Burger vegetale proteico, zucchine alla griglia, scamorza affumicata, pane integrale', prep:'18 min: griglia burger e zucchine, fondi una fettina di scamorza e servi con pane.' },
    { types:['vegetarian'], time:'advanced', budget:'luxury', name:'Parmigiana leggera al forno con provola affumicata dei Monti Lattari e basilico', base:'Melanzane grigliate, passata di datterini, provola affumicata, Parmigiano 36 mesi', prep:'45 min: griglia le melanzane, alterna gli strati in teglia e gratina al forno.' },
    { types:['vegan','alternative'], time:'fast', budget:'budget', name:'Zuppa di legumi misti con crostini di mais e olio EVO', base:'Zuppa pronta di fagioli, lenticchie e ceci, crostini senza glutine, olio EVO', prep:'8 min: scalda la zuppa di legumi e completa con crostini e olio a crudo.' },
    { types:['vegan','alternative'], time:'medium', budget:'normal', name:'Curry di ceci, spinaci e latte di cocco con riso basmati', base:'Ceci cotti, spinaci freschi, latte di cocco, curry dolce, riso basmati', prep:'20 min: lascia insaporire ceci e spinaci nella salsa al cocco e servi con riso.' },
    { types:['vegan','alternative'], time:'advanced', budget:'luxury', name:'Tofu affumicato marinato al miso con riso nero e funghi shiitake', base:'Tofu affumicato bio, pasta di miso bianco, riso nero integrale, funghi shiitake', prep:'40 min: marina il tofu nel miso, saltalo con funghi shiitake e impiatta su riso nero.' },
    { types:['keto'], time:'fast', budget:'budget', name:'Tonno al naturale, uova sode, olive e insalata mista con olio EVO', base:'Filetti di tonno, 2 uova sode, olive verdi, misticanza, olio extravergine', prep:'8 min: componi il piatto freddo proteico e lipidico bilanciato.' },
    { types:['keto','alternative'], time:'medium', budget:'normal', name:'Orata al cartoccio con olive, capperi e finocchi gratinati', base:'Filetto di orata, olive taggiasche, capperi, finocchi al forno con olio EVO', prep:'25 min: chiudi l\'orata nel cartoccio con aromi e cuoci in forno insieme ai finocchi.' },
    { types:['keto','alternative'], time:'advanced', budget:'luxury', name:'Gamberoni imperiali alla griglia con crema di avocado e asparagi al burro', base:'Gamberoni freschi, crema di avocado e lime, asparagi verdi, burro chiarificato', prep:'35 min: prepara la crema vellutata di avocado, salta gli asparagi e griglia i gamberoni.' }
  ]
};

function computeDietCalories(){
  const sex = $('#d-sex')?.value || DIET_STATE.sex;
  const age = +($('#d-age')?.value) || DIET_STATE.age;
  const w   = +($('#d-w')?.value)   || DIET_STATE.w;
  const h   = +($('#d-h')?.value)   || DIET_STATE.h;
  const act = +($('#d-act')?.value) || DIET_STATE.act;
  const altNotes = $('#d-alt-notes')?.value ?? DIET_STATE.altNotes;

  Object.assign(DIET_STATE, { sex, age, w, h, act, altNotes });

  const bmr = sex === 'm' ? (10*w + 6.25*h - 5*age + 5) : (10*w + 6.25*h - 5*age - 161);
  const tdee = Math.round(bmr * act);
  const deltaMap = { cut: -450, recomp: -150, maint: 0, bulk: 300 };
  const target = Math.max(1200, tdee + (deltaMap[DIET_STATE.goal] ?? 0));

  let pPct = 0.30, cPct = 0.45, fPct = 0.25;
  if(DIET_STATE.type === 'highprot'){ pPct = 0.38; cPct = 0.37; fPct = 0.25; }
  else if(DIET_STATE.type === 'keto'){ pPct = 0.25; cPct = 0.08; fPct = 0.67; }
  else if(DIET_STATE.type === 'mediterranean'){ pPct = 0.22; cPct = 0.50; fPct = 0.28; }
  else if(DIET_STATE.type === 'vegan'){ pPct = 0.25; cPct = 0.50; fPct = 0.25; }
  else if(DIET_STATE.type === 'alternative'){ pPct = 0.28; cPct = 0.44; fPct = 0.28; }

  const res = {
    bmr: Math.round(bmr),
    tdee,
    target,
    prot: Math.round((target * pPct) / 4),
    carb: Math.round((target * cPct) / 4),
    fat:  Math.round((target * fPct) / 9)
  };

  if($('#diet-bmr-val')) $('#diet-bmr-val').textContent = res.bmr;
  if($('#diet-tdee-val')) $('#diet-tdee-val').textContent = res.tdee;
  if($('#diet-target-val')) $('#diet-target-val').textContent = res.target;
  return res;
}

function pickBestMeal(dbKey, excludeNames){
  const list = MEAL_DB[dbKey] || [];
  const byType = list.filter(m => m.types.includes(DIET_STATE.type));
  const pool = byType.length ? byType : list;
  const exSet = new Set(Array.isArray(excludeNames) ? excludeNames : (excludeNames ? [excludeNames] : []));

  const tiers = [
    pool.filter(m => m.time === DIET_STATE.time && m.budget === DIET_STATE.budget),
    pool.filter(m => m.budget === DIET_STATE.budget),
    pool.filter(m => m.time === DIET_STATE.time),
    pool
  ];

  for(const tier of tiers){
    if(tier.length){
      const filtered = tier.filter(m => !exSet.has(m.name));
      const candidates = filtered.length ? filtered : tier;
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
  }
  return pool[0];
}

function renderDietPlan(savedPlan, sourceBadge){
  const cal = computeDietCalories();
  const out = $('#diet-output');
  if(!out) return;

  const timeLabels   = { fast:'⚡ Pasto Veloce (5-10 min)', medium:'🍳 Media Durata (15-25 min)', advanced:'👨‍🍳 Avanzato (35+ min)' };
  const budgetLabels = { budget:'💶 Economico', normal:'💳 Normale', luxury:'💎 Luxury' };
  const typeLabels   = { omnivore:'Onnivora', mediterranean:'Mediterranea', highprot:'Iperproteica', vegetarian:'Vegetariana', vegan:'Vegana', keto:'Chetogenica', alternative:'Alternativa / Custom' };

  const slots = buildMealSlots(DIET_STATE.mealsCount, DIET_STATE.snacksCount);
  const usedNames = (st.dietPlan?.meals || []).map(x => x.dish?.name).filter(Boolean);

  const mealsData = savedPlan || slots.map(m => {
    const dish = pickBestMeal(m.dbKey, usedNames);
    if(dish?.name) usedNames.push(dish.name);
    return {
      key: m.key,
      label: m.label,
      pct: m.pct,
      dish
    };
  });

  const badgeText = sourceBadge || st.dietPlan?.source || 'Motore Nutrizionale FORMA';

  const cardsHtml = mealsData.map(m => {
    const mealKcal = Math.round(cal.target * m.pct);
    const mealP = Math.round(cal.prot * m.pct);
    const mealC = Math.round(cal.carb * m.pct);
    const mealF = Math.round(cal.fat * m.pct);
    const dish = m.dish;

    return `
      <div class="it" style="grid-template-columns:1fr;gap:8px;padding:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
          <b style="font-size:18px;color:var(--pri)">${esc(m.label)} • ${mealKcal} kcal</b>
          <span class="mu" style="font-size:12px">P: <b>${mealP}g</b> • C: <b>${mealC}g</b> • G: <b>${mealF}g</b></span>
        </div>
        <div style="font-weight:700;font-size:16px">${esc(dish.name)}</div>
        <div class="mu" style="font-size:13px"><b>Ingredienti:</b> ${esc(dish.base)}</div>
        ${dish.prep ? `<div class="mu" style="font-size:12px;color:var(--ink)"><b>Preparazione:</b> ${esc(dish.prep)}</div>` : ''}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
          <span class="tg" style="font-size:11px;margin:0">${typeLabels[DIET_STATE.type] || 'Bilanciata'}</span>
          <span class="tg" style="font-size:11px;margin:0">${timeLabels[dish.time] || timeLabels[DIET_STATE.time]}</span>
          <span class="tg" style="font-size:11px;margin:0">${budgetLabels[dish.budget] || budgetLabels[DIET_STATE.budget]}</span>
        </div>
      </div>`;
  }).join('');

  out.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <span class="mu" style="font-size:13px">Struttura giornata: <b>${DIET_STATE.mealsCount} pasti principali</b> + <b>${DIET_STATE.snacksCount} ${DIET_STATE.snacksCount===1?'spuntino':'spuntini'}</b>${DIET_STATE.altNotes ? ' • Vincoli: <b>'+esc(DIET_STATE.altNotes)+'</b>' : ''}</span>
      <span class="tg" style="background:var(--pan);color:var(--pri);font-weight:700;margin:0">${esc(badgeText)}</span>
    </div>
    <div class="calc-res" style="margin-top:4px">
      <div class="pct-card hi"><b>${cal.target} kcal</b><span>Fabbisogno Target</span></div>
      <div class="pct-card"><b>${cal.prot} g</b><span>Proteine (${Math.round((cal.prot*4/cal.target)*100)}%)</span></div>
      <div class="pct-card"><b>${cal.carb} g</b><span>Carboidrati (${Math.round((cal.carb*4/cal.target)*100)}%)</span></div>
      <div class="pct-card"><b>${cal.fat} g</b><span>Grassi (${Math.round((cal.fat*9/cal.target)*100)}%)</span></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px">
      ${cardsHtml}
    </div>`;

  st.dietPrefs = { ...DIET_STATE };
  st.dietPlan = { generatedAt: new Date().toISOString().slice(0,10), source: badgeText, meals: mealsData };
  save();
}

async function generateDietWithGemini(completelyAlternative){
  const statusEl = $('#diet-ai-status');
  const userApiKey = currentUser ? sanitizeApiKey(st.geminiKey) : '';

  if(completelyAlternative){
    DIET_STATE.type = 'alternative';
    syncDietChipsUI();
  }

  if(!currentUser || !userApiKey){
    if(statusEl) statusEl.innerHTML = 'ℹ️ Nessuna API Key Gemini collegata: ho generato un menu alternativo dal database locale. Per proposte infinite e personalizzate con AI, registra la tua API Key nella <b>Sezione 9 (AI Coach)</b>.';
    renderDietPlan(null, completelyAlternative ? '✨ Dieta Alternativa (Database Locale)' : 'Motore Nutrizionale FORMA');
    toast(completelyAlternative ? '✨ Dieta completamente alternativa generata!' : '🍽️ Menu generato!');
    return;
  }

  const cal = computeDietCalories();
  const slots = buildMealSlots(DIET_STATE.mealsCount, DIET_STATE.snacksCount);
  const prevMealsList = (st.dietPlan?.meals || []).map(m => m.dish?.name).filter(Boolean).join(', ') || 'Nessuno';

  const typeNames = {
    omnivore: 'Onnivora bilanciata',
    mediterranean: 'Mediterranea',
    highprot: 'Iperproteica sportiva',
    vegetarian: 'Vegetariana',
    vegan: 'Vegana 100% vegetale',
    keto: 'Low-Carb / Chetogenica',
    alternative: 'Completamente alternativa, creativa e diversa dal solito'
  };
  const timeNames = { fast: 'veloci (5-10 minuti)', medium: 'media durata (15-25 minuti)', advanced: 'elaborati/gourmet (35+ minuti)' };
  const budgetNames = { budget: 'economico', normal: 'normale', luxury: 'luxury/ricercato' };

  const btnAi = $('#gen-gemini-diet-btn');
  const btnAlt = $('#alt-diet-btn');
  if(btnAi) btnAi.disabled = true;
  if(btnAlt) btnAlt.disabled = true;
  if(statusEl) statusEl.textContent = '⏳ Sto chiedendo alla tua API Gemini un piano alimentare su misura e super variato...';

  const prompt = `Sei un nutrizionista sportivo e chef esperto. Genera un piano alimentare giornaliero in italiano COMPLETAMENTE VARIATO e originale.
Dati utente:
- Obiettivo: ${DIET_STATE.goal} | Target calorico: ${cal.target} kcal (Proteine ~${cal.prot}g, Carboidrati ~${cal.carb}g, Grassi ~${cal.fat}g)
- Stile alimentare: ${typeNames[DIET_STATE.type] || DIET_STATE.type}
- Richieste / esclusioni / dieta alternativa: ${DIET_STATE.altNotes || (completelyAlternative ? 'Proponi piatti completamente diversi, originali e alternativi ai soliti riso e pollo' : 'Nessuna restrizione extra, massima varietà gastronomica')}
- Numero di pasti principali: ${DIET_STATE.mealsCount} e numero di spuntini: ${DIET_STATE.snacksCount}
- Tempo di preparazione: ${timeNames[DIET_STATE.time]}
- Fascia di budget: ${budgetNames[DIET_STATE.budget]}
- Piatti già proposti in precedenza da NON ripetere assolutamente: [${prevMealsList}]

Genera esattamente ${slots.length} pasti corrispondenti a questi slot:
${slots.map((s, idx) => `${idx + 1}. "${s.label}" (~${Math.round(cal.target * s.pct)} kcal)`).join('\n')}

Rispondi SOLO con un array JSON valido (senza markdown, senza backtick, senza testo fuori dal JSON) con esattamente ${slots.length} oggetti nel seguente formato:
[
  {
    "name": "Nome del piatto creativo e appetitoso",
    "base": "Elenco ingredienti con grammature indicative calibrate sulle kcal dello slot",
    "prep": "Breve istruzione pratica di preparazione"
  }
]`;

  try{
    const rawReply = await askGeminiWithFallback(userApiKey, prompt);
    const cleaned = rawReply.replace(/```json/gi, '').replace(/```/g, '').trim();
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if(firstBracket === -1 || lastBracket === -1) throw new Error('Formato risposta AI non valido.');
    const parsed = JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
    if(!Array.isArray(parsed) || !parsed.length) throw new Error('Lista pasti vuota.');

    const aiMeals = slots.map((s, idx) => {
      const item = parsed[idx] || parsed[parsed.length - 1];
      return {
        key: s.key,
        label: s.label,
        pct: s.pct,
        dish: {
          name: String(item.name || 'Piatto su misura AI'),
          base: String(item.base || 'Ingredienti bilanciati secondo fabbisogno'),
          prep: String(item.prep || ''),
          time: DIET_STATE.time,
          budget: DIET_STATE.budget
        }
      };
    });

    const badge = completelyAlternative ? '✨ AI Gemini • Dieta Alternativa' : '✨ Generato con AI Gemini';
    renderDietPlan(aiMeals, badge);
    if(statusEl) statusEl.textContent = '✅ Piano alimentare personalizzato generato tramite la tua API Gemini!';
    toast('✨ Dieta su misura generata con Gemini!');
  }catch(err){
    if(statusEl) statusEl.textContent = `⚠️ Fallback su database locale (${err.message}).`;
    renderDietPlan(null, completelyAlternative ? '✨ Dieta Alternativa (Locale)' : 'Motore Nutrizionale FORMA');
    toast('⚠️ Gemini non raggiungibile al momento: usato generatore locale.');
  }finally{
    if(btnAi) btnAi.disabled = false;
    if(btnAlt) btnAlt.disabled = false;
  }
}

function persistPersonalDietPrefs(){
  if(!currentUser) return;
  st.dietPrefs = { ...DIET_STATE };
  st.bodyProfile = Object.assign(st.bodyProfile || {}, {
    sex: DIET_STATE.sex,
    age: DIET_STATE.age,
    w: DIET_STATE.w,
    h: DIET_STATE.h,
    act: DIET_STATE.act,
    calGoal: DIET_STATE.goal
  });
  save();
}

function bindDietChips(containerId, stateKey, dataAttr, isNumeric){
  const box = document.getElementById(containerId);
  if(!box) return;
  box.addEventListener('click', ev => {
    const btn = ev.target.closest('.chip');
    if(!btn) return;
    box.querySelectorAll('.chip').forEach(c => c.classList.remove('on'));
    btn.classList.add('on');
    const rawVal = btn.dataset[dataAttr];
    DIET_STATE[stateKey] = isNumeric ? Number(rawVal) : rawVal;
    if(stateKey === 'type'){
      const altWrap = $('#alt-diet-wrap');
      if(altWrap) altWrap.style.display = DIET_STATE.type === 'alternative' ? 'block' : 'none';
    }
    computeDietCalories();
    persistPersonalDietPrefs();
    if(st.dietPlan && Array.isArray(st.dietPlan.meals) && st.dietPlan.meals.length){
      renderDietPlan(stateKey === 'goal' ? st.dietPlan.meals : null);
    }
  });
}

function syncDietChipsUI(){
  document.querySelectorAll('#diet-goal-chips .chip').forEach(c => c.classList.toggle('on', c.dataset.dgoal === DIET_STATE.goal));
  document.querySelectorAll('#diet-type-chips .chip').forEach(c => c.classList.toggle('on', c.dataset.dtype === DIET_STATE.type));
  document.querySelectorAll('#diet-meals-chips .chip').forEach(c => c.classList.toggle('on', Number(c.dataset.dmeals) === Number(DIET_STATE.mealsCount)));
  document.querySelectorAll('#diet-snacks-chips .chip').forEach(c => c.classList.toggle('on', Number(c.dataset.dsnacks) === Number(DIET_STATE.snacksCount)));
  document.querySelectorAll('#diet-time-chips .chip').forEach(c => c.classList.toggle('on', c.dataset.dtime === DIET_STATE.time));
  document.querySelectorAll('#diet-budget-chips .chip').forEach(c => c.classList.toggle('on', c.dataset.dbudget === DIET_STATE.budget));
  const altWrap = $('#alt-diet-wrap');
  if(altWrap) altWrap.style.display = DIET_STATE.type === 'alternative' ? 'block' : 'none';
  if($('#d-alt-notes')) $('#d-alt-notes').value = DIET_STATE.altNotes || '';
  if($('#d-sex')) $('#d-sex').value = DIET_STATE.sex;
  if($('#d-age')) $('#d-age').value = DIET_STATE.age;
  if($('#d-w'))   $('#d-w').value   = DIET_STATE.w;
  if($('#d-h'))   $('#d-h').value   = DIET_STATE.h;
  if($('#d-act')) $('#d-act').value = String(DIET_STATE.act);
}

function initDietUI(){
  const bp = st.bodyProfile || defaultState().bodyProfile;
  if(currentUser && st.dietPrefs){
    Object.assign(DIET_STATE, st.dietPrefs);
  } else if(currentUser){
    Object.assign(DIET_STATE, {
      sex: bp.sex || 'm',
      age: bp.age ?? 28,
      w: bp.w ?? 75,
      h: bp.h ?? 178,
      act: bp.act ?? 1.55,
      goal: bp.calGoal || 'bulk',
      mealsCount: 3,
      snacksCount: 1,
      altNotes: ''
    });
    if(Array.isArray(st.weights) && st.weights.length){
      const sorted = [...st.weights].sort((a,b) => a.date.localeCompare(b.date));
      DIET_STATE.w = sorted[sorted.length - 1].w;
    }
    st.dietPrefs = { ...DIET_STATE };
    save();
  } else {
    Object.assign(DIET_STATE, { sex:'m', age:28, w:75, h:178, act:1.55, goal:'bulk', type:'omnivore', altNotes:'', mealsCount:3, snacksCount:1, time:'fast', budget:'normal' });
  }
  syncDietChipsUI();
  computeDietCalories();
  if(currentUser && st.dietPlan && Array.isArray(st.dietPlan.meals) && st.dietPlan.meals.length){
    renderDietPlan(st.dietPlan.meals);
  } else {
    const out = $('#diet-output');
    if(out) out.innerHTML = '<div class="empty"><p class="mu" style="margin:0">Imposta obiettivo, tipo di dieta (anche completamente alternativa), numero di pasti e spuntini, poi premi <b>"Genera Dieta sul Fabbisogno"</b> o <b>"Genera Varietà con AI Gemini"</b>.</p></div>';
  }
}

bindDietChips('diet-goal-chips',   'goal',        'dgoal',   false);
bindDietChips('diet-type-chips',   'type',        'dtype',   false);
bindDietChips('diet-meals-chips',  'mealsCount',  'dmeals',  true);
bindDietChips('diet-snacks-chips', 'snacksCount', 'dsnacks', true);
bindDietChips('diet-time-chips',   'time',        'dtime',   false);
bindDietChips('diet-budget-chips', 'budget',      'dbudget', false);

['#d-sex','#d-age','#d-w','#d-h','#d-act','#d-alt-notes'].forEach(sel => {
  $(sel)?.addEventListener('input', () => {
    computeDietCalories();
    persistPersonalDietPrefs();
    if(sel !== '#d-alt-notes' && st.dietPlan && Array.isArray(st.dietPlan.meals)){
      renderDietPlan(st.dietPlan.meals);
    }
  });
});

$('#gen-diet-btn')?.addEventListener('click', () => {
  renderDietPlan(null);
  toast('🥗 Piano alimentare generato sul tuo fabbisogno calorico!');
});

$('#gen-gemini-diet-btn')?.addEventListener('click', () => {
  generateDietWithGemini(false);
});

$('#alt-diet-btn')?.addEventListener('click', () => {
  generateDietWithGemini(true);
});

$('#shuffle-diet-btn')?.addEventListener('click', () => {
  renderDietPlan(null);
  toast('🎲 Nuove proposte gastronomiche generate!');
});

$('#sync-cal-btn')?.addEventListener('click', () => {
  if($('#cal-sex')) $('#d-sex').value = $('#cal-sex').value;
  if($('#cal-age')) $('#d-age').value = $('#cal-age').value;
  if($('#cal-h'))   $('#d-h').value   = $('#cal-h').value;
  if($('#cal-act')) $('#d-act').value = $('#cal-act').value;

  if(Array.isArray(st.weights) && st.weights.length){
    const sorted = [...st.weights].sort((a,b) => a.date.localeCompare(b.date));
    $('#d-w').value = sorted[sorted.length - 1].w;
  } else if($('#cal-w')){
    $('#d-w').value = $('#cal-w').value;
  }

  const mainGoal = $('#cal-goal')?.value;
  if(mainGoal){
    DIET_STATE.goal = mainGoal;
    syncDietChipsUI();
  }
  renderDietPlan(st.dietPlan?.meals || null);
  toast('🔄 Dati corporei e fabbisogno sincronizzati!');
});

applyProfileInputs();
initDietUI();


/* ============================================================
   FIREBASE CLOUD SYNC + AUTENTICAZIONE (v5 — cloud only, config completa)
   ============================================================
   Architettura (nessun dato utente nel browser):
   - Firebase Authentication = unica fonte di credenziali:
       • Login con account Google (popup, fallback redirect su mobile)
       • Login/registrazione con email reale + password (min 6 caratteri)
       • Compatibilità account legacy: username -> email sintetica
         "username@forma400.users"
   - Firestore documenti per UID ("users/{uid}") = archivio dati unico:
     schede, pesate, storico, dieta, chat: caricati al login e risincronizzati
     ad ogni modifica, identici su ogni dispositivo.
     -> regole sicure: request.auth.uid == uid (vedi firestore.rules)
   - Nel browser resta soltanto la sessione di login di Firebase Auth.
   La configurazione NON è scritta in questo file e NON sta nel repository:
   - Produzione (GitHub Pages): il workflow genera firebase-config.js
     dal Secret FIREBASE_CONFIG (l'oggetto firebaseConfig completo:
     apiKey, authDomain, projectId, appId, ...).
   - Sviluppo locale: copia firebase-config.example.js -> firebase-config.js
     e incolla la tua configurazione.
   Senza configurazione l'app funziona in modalità ospite (nessun salvataggio).
   ============================================================ */
const FORMA_FB_CFG = (typeof window.FORMA_FIREBASE_CONFIG === 'object' && window.FORMA_FIREBASE_CONFIG) || {};
const FORMA_FB_API_KEY = String(FORMA_FB_CFG.apiKey || '').trim();
const FORMA_FB_PROJECT_ID = String(FORMA_FB_CFG.projectId || '').trim();
const formaCloudSDK = { app: null, db: null, fs: null, auth: null, authMod: null };
let formaCloudReady = null;
let formaCloudFlushTimer = null;
let formaCloudPending = null;

function formaAuthEmail(id){
  // Email reale digitata dall'utente -> usata così com'è.
  // Username (account legacy) -> email sintetica username@forma400.users
  const raw = String(id || '').trim();
  if(/@/.test(raw)) return raw.toLowerCase();
  const local = raw.toLowerCase().replace(/[^a-z0-9._%+-]+/g, '_');
  return local + '@forma400.users';
}

function formaCloudInit() {
  if (formaCloudReady) return formaCloudReady;
  formaCloudReady = (async () => {
    if (!FORMA_FB_API_KEY || !FORMA_FB_PROJECT_ID) {
      console.warn('[FORMA] Config Firebase assente o incompleta (manca firebase-config.js): sync cloud disattivata, l\'app resta in modalità ospite (nessun salvataggio).');
      return false;
    }
    try {
      // Import dinamico: l'SDK viene caricato solo se la configurazione esiste
      const [appMod, fsMod, authMod] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'),
        import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js')
      ]);
      // Config completa dal Secret/da firebase-config.js, con fallback automatici
      const firebaseConfig = {
        apiKey: FORMA_FB_API_KEY,
        authDomain: String(FORMA_FB_CFG.authDomain || '').trim() || (FORMA_FB_PROJECT_ID + '.firebaseapp.com'),
        projectId: FORMA_FB_PROJECT_ID,
        storageBucket: String(FORMA_FB_CFG.storageBucket || '').trim() || (FORMA_FB_PROJECT_ID + '.firebasestorage.app'),
        messagingSenderId: String(FORMA_FB_CFG.messagingSenderId || '').trim(),
        appId: String(FORMA_FB_CFG.appId || '').trim()
      };
      formaCloudSDK.app = appMod.initializeApp(firebaseConfig);
      formaCloudSDK.db = fsMod.getFirestore(formaCloudSDK.app);
      formaCloudSDK.fs = fsMod;
      formaCloudSDK.auth = authMod.getAuth(formaCloudSDK.app);
      formaCloudSDK.authMod = authMod;
      return true;
    } catch (err) {
      console.warn('[FORMA] Inizializzazione Firebase non riuscita:', err);
      return false;
    }
  })();
  return formaCloudReady;
}

window.FormaCloud = {
  available() { return !!(FORMA_FB_API_KEY && FORMA_FB_PROJECT_ID); },

  /* ---- Autenticazione (Firebase Auth, provider email/password) ---- */
  async authRegister(username, pass) {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { createUserWithEmailAndPassword } = formaCloudSDK.authMod;
    const cred = await createUserWithEmailAndPassword(formaCloudSDK.auth, formaAuthEmail(username), pass);
    return { uid: cred.user.uid };
  },
  async authLogin(username, pass) {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { signInWithEmailAndPassword } = formaCloudSDK.authMod;
    const cred = await signInWithEmailAndPassword(formaCloudSDK.auth, formaAuthEmail(username), pass);
    return { uid: cred.user.uid };
  },
  async authLogout() {
    if (!(await formaCloudInit())) return;
    const { signOut } = formaCloudSDK.authMod;
    try { await signOut(formaCloudSDK.auth); } catch (err) { console.warn('[FORMA] signOut:', err); }
  },
  /* ---- Login con account Google (popup; su mobile fallback redirect) ---- */
  async authGoogle() {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } = formaCloudSDK.authMod;
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const cred = await signInWithPopup(formaCloudSDK.auth, provider);
      return { uid: cred.user.uid, email: cred.user.email || '', displayName: cred.user.displayName || '', provider: 'google' };
    } catch (err) {
      // Popup bloccato (tipico su mobile) -> redirect full-page
      if (err && (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment')) {
        await signInWithRedirect(formaCloudSDK.auth, provider);
        return { redirected: true };
      }
      throw err;
    }
  },
  /* Completamento del login Google se si è tornati da un redirect */
  async completePendingRedirect() {
    if (!(await formaCloudInit())) return null;
    try {
      const { getRedirectResult } = formaCloudSDK.authMod;
      const res = await getRedirectResult(formaCloudSDK.auth);
      if (res && res.user) return { uid: res.user.uid, email: res.user.email || '', displayName: res.user.displayName || '', provider: 'google' };
    } catch (err) { console.warn('[FORMA] getRedirectResult:', err); }
    return null;
  },

  /* ---- Sync dati su Firestore (documenti per UID) ---- */
  async saveUser(uid, payload) {
    if (!uid) return;
    if (!(await formaCloudInit())) return;
    try {
      const { doc, setDoc, serverTimestamp } = formaCloudSDK.fs;
      // Niente passHash nel cloud: la credenziale la gestisce Firebase Auth
      await setDoc(doc(formaCloudSDK.db, 'users', uid), {
        username: payload.username || '',
        email: payload.email || '',
        created: payload.created || new Date().toISOString().slice(0, 10),
        data: payload.data,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (err) {
      console.warn('Firebase save error:', err);
      const code = String((err && err.code) || (err && err.message) || '');
      if (/permission-denied/i.test(code)) {
        toast('⛔ Firestore rifiuta la scrittura: pubblica le regole di sicurezza (Console → Firestore Database → Rules → Publish).');
      } else if (/unavailable|network/i.test(code)) {
        toast('⚠️ Rete non disponibile: il salvataggio su cloud riproverà più tardi (i dati sono al sicuro su questo dispositivo).');
      } else {
        toast('⚠️ Salvataggio su cloud non riuscito: i dati restano su questo dispositivo. Dettagli in console (F12).');
      }
    }
  },
  // Autosave frequente: al massimo una scrittura cloud ogni 12s
  queueSave(uid, payload) {
    formaCloudPending = { uid, payload };
    clearTimeout(formaCloudFlushTimer);
    formaCloudFlushTimer = setTimeout(() => {
      const p = formaCloudPending;
      formaCloudPending = null;
      if (p) window.FormaCloud.saveUser(p.uid, p.payload);
    }, 12000);
  },
  async flushSave() {
    clearTimeout(formaCloudFlushTimer);
    const p = formaCloudPending;
    formaCloudPending = null;
    if (p) await window.FormaCloud.saveUser(p.uid, p.payload);
  },
  async loadUserByUid(uid) {
    if (!uid) return null;
    if (!(await formaCloudInit())) return null;
    try {
      const { doc, getDoc } = formaCloudSDK.fs;
      const snap = await getDoc(doc(formaCloudSDK.db, 'users', uid));
      return snap.exists() ? snap.data() : null;
    } catch (err) {
      console.warn('Firebase load error:', err);
      const code = String((err && err.code) || (err && err.message) || '');
      if (/permission-denied/i.test(code)) {
        toast('⛔ Firestore rifiuta la lettura: pubblica le regole di sicurezza (Console → Firestore Database → Rules → Publish).');
      }
      return null;
    }
  }
};

// Ora che FormaCloud esiste, mostra il bottone Google se il cloud è pronto
updateGoogleBtn();

// Scarica i dati pendenti quando la pagina viene chiusa/nascosta
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') window.FormaCloud.flushSave();
});
window.addEventListener('pagehide', () => { window.FormaCloud.flushSave(); });

/* Sync multi-dispositivo: quando la finestra torna in primo piano scarica
   l'ultima versione dal cloud (eventuali modifiche fatte da un altro device) */
window.syncActiveUserFromCloud = async function() {
  if (!currentUid || !window.FormaCloud) return;
  // Prima scarica sul cloud le modifiche locali ancora in coda (l'autosave
  // attende fino a 12s): senza questo passo la copia letta qui sotto è
  // VECCHIA e sovrascrive le modifiche fatte da pochi secondi — era il bug
  // per cui la API Gemini appena registrata "si toglieva nello stesso istante".
  try { await window.FormaCloud.flushSave(); } catch (e) { /* prossegue comunque */ }
  const cloudRec = await window.FormaCloud.loadUserByUid(currentUid);
  const localPayload = currentPayload();
  if (cloudRec && cloudRec.data && JSON.stringify(cloudRec.data) !== JSON.stringify(cloudData || localPayload)) {
    // Protezione anti-cancellazione: se nel cloud la chiave Gemini manca ma
    // qui è appena stata impostata, non farla sparire con la copia vecchia.
    if (!cloudRec.data.geminiKey && localPayload.geminiKey) cloudRec.data.geminiKey = localPayload.geminiKey;
    cloudData = cloudRec.data;
    if (cloudRec.username) currentUser = cloudRec.username;
    if (cloudRec.email) cloudEmail = cloudRec.email;
    loadUserState();
    safeRender(applyProfileInputs); safeRender(cfg); safeRender(lib); safeRender(plan);
    safeRender(renderChatHistory); safeRender(renderWeights); safeRender(initDietUI);
    updateAuthUI();
    if(typeof updateAiModeUI === 'function') updateAiModeUI();
    toast('☁️ Dati aggiornati dal cloud (sync multi-dispositivo).');
  }
};
window.addEventListener('focus', () => { window.syncActiveUserFromCloud(); });

/* Avvio cloud: completa un eventuale login Google via redirect, poi ascolta
   la sessione Firebase Auth: se l'utente ha già effettuato l'accesso su questo
   browser i suoi dati vengono caricati automaticamente dal cloud. */
(async () => {
  try {
    if (!(window.FormaCloud && window.FormaCloud.available())) return;
    const res = await window.FormaCloud.completePendingRedirect();
    if (res && res.uid) {
      await finishCloudLogin(res);
      toast('🔓 Accesso Google completato! Dati sincronizzati dal cloud.');
    }
    const ok = await formaCloudInit();
    if (!ok) return;
    const { onAuthStateChanged } = formaCloudSDK.authMod;
    onAuthStateChanged(formaCloudSDK.auth, async user => {
      if (user && !currentUid) {
        // sessione ripristinata (stesso browser) -> carica i dati dal cloud
        await finishCloudLogin({ uid: user.uid, email: user.email || '', displayName: user.displayName || '' });
      } else if (!user && currentUid) {
        // disconnessione avvenuta (es. da un'altra scheda) -> torna ospite
        currentUid = null; currentUser = null; cloudData = null; cloudEmail = ''; cloudCreated = '';
        loadUserState();
        safeRender(applyProfileInputs); safeRender(cfg); safeRender(lib); safeRender(plan);
        safeRender(renderChatHistory); safeRender(renderWeights); safeRender(initDietUI);
        updateAuthUI();
        if(typeof updateAiModeUI === 'function') updateAiModeUI();
      }
    });
  } catch (e) { console.warn('[FORMA] boot cloud:', e); }
})();
