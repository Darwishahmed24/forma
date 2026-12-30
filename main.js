/* ============================================================
   FORMA 400 – main.js
   Logica applicativa: generatore schede, calcolatori, area personale,
   dieta, AI Coach e Firebase Cloud Sync (dati SOLO su Firestore).
   Il database esercizi è in exercises.js, le foto/video in media.js
   (entrambi caricati prima di questo file).
   Nota: script 'classico' di proposito (le funzioni devono restare globali
   per gli handler onclick generati a runtime).
   BUILD: v30 (2026-12-31) — 1) INTERFACCIA "DA INDIVIDUALE" ANCHE PER COACH
   E ALLENATO con barra di scelta in cima: vista AREA PRIVATA (tutto il sito
   normalmente, come un utente individuale) oppure vista CONDIVISIONE
   (dashboard comunicativa + sezioni di lavoro 1-8 + Progressi + normative).
   2) TRADUZIONE ITALIANA delle descrizioni degli esercizi del Free Exercise
   DB (campo d_it generato da dizionario fitness curato: niente più esecuzioni
   in inglese nel dettaglio esercizio; testo originale resta come fallback).
   3) MOBILE: esercizi della scheda a STRISCE compatte stile Hevy (icona
   rotonda della foto + nome piccolo + riepilogo, riga separata da filetto:
   il tocco apre/chiude i dettagli).
   4) FIX CHAT coach↔allenato "i messaggi non arrivano più": il listener ora
   nasce SOLO DOPO che la stanza chat/{convId} esiste (prima nasceva prima,
   le regole lo negavano e MORIVA per sempre: da lì niente più messaggi fino
   a riaprire la sezione), si riattacca da solo fino a 3 volte dopo un errore
   e il box chat VIVO viene PRESERVATO quando la dashboard coach o il box
   collegamenti si ri-renderizzano (niente "Caricamento messaggi…" a ogni
   aggiornamento, niente messaggi persi durante il rimontaggio).
   Precedente v29: 1) SPAZIO PERSONALE visibile ANCHE al coach
   (con e senza clienti: pesate, storico e dieta del coach stesso). 2) COACH
   AI spostata IN FONDO alla pagina, FUORI dalla numerazione, prima di
   Normativa Privacy e Termini di Servizio: tutte e tre SENZA numero di
   sezione, chiuse al caricamento e apribili SOLO con la freccia a lato
   (i link #ai-coach la aprono da sole); rinumerate Store=9, Progressi=10,
   Corso=11. 3) PROVA GRATUITA (7 giorni) richiedibile UNA volta sola per
   account: card disabilitata con spiegazione e sendSubRequest('prova')
   bloccato se già richiesta/attivata — niente richieste doppie al gestore.
   Precedente v28: FIX "ricaricamento infinito" all'invio di un
   messaggio in chat (soprattutto nel box consensi/collegamento): la chat
   viva non viene più rimontata a ogni snapshot dei collegamenti, markRead
   parte solo con un messaggio nuovo dell'altra persona (valore stabile) e
   watcher dei collegamenti + box consensi si ri-renderizzano solo se cambia
   qualcosa di visibile. Corso METRA richiudibile con la freccia a
   lato come le sezioni legali + look curato. MOBILE: interfaccia dedicata al
   telefono — esercizi della scheda come elenco di righe compatte
   apribili/chiudibili, azioni del giorno in griglia, libreria a colonne,
   notifiche (toast) sopra il pallino mascotte; da PC tutto invariato.
   Precedente v27: dieta: SOLO 2 tasti di generazione (Genera +
   Varietà, entrambi con Gemini), pulsante "Alternativa (Gemini)" su ogni
   pasto/spuntino, campo "Tipologia di cibo" (es. etnico egiziano) passato
   a Gemini, lista della spesa in fondo al piano; richiesta di collegamento
   RIMOSSA dopo la conferma (fix richieste eterne + niente riscrittura dei
   collegamenti attivi); ruolo UNA volta PER ACCOUNT (scrittura immediata su
   cloud); interfacce per ruolo: coach senza clienti = solo dashboard+corso+
   legale, coach con clienti = dashboard in cima + profilo cliente (chat AI
   privata), allenato = tutto solo da collegato con dashboard in cima,
   individuale invariato. Precedente v26: sezioni legali sempre chiuse con
   freccia a lato.
   Precedente v25: conferma collegamento a prova di errore (niente
   diagnostica), campi unificati (peso/età/altezza/sesso), mascotte v2 (pallino
   laterale interattivo, animale da scegliere, fuga/ritorno 2 settimane), giorni
   della settimana logici sulle schede, ricette dieta già pesate in grammi.
   Se questa riga NON compare in console (DevTools → Console → cerca
   "[FORMA] build"), il browser sta servendo una versione vecchia:
   ricarica con Ctrl+F5 (due volte) dopo il deploy verde su Actions.
   ============================================================ */
console.log('[FORMA] build v30 (2026-12-31) — Vista Area privata / Condivisione per coach e allenato; descrizioni esercizi in italiano; esercizi mobile a strisce stile Hevy; fix chat coach↔allenato (listener robusto: stanza creata prima dell\'ascolto, riattacchi automatici, box preservato). Regole Firestore: v25 (invariate).');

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
  cb:'Cavi / Macchine',
  ot:'Bande & Attrezzi vari'
};
const LV=['','Principiante','Intermedio','Avanzato'];
const GRP=['Petto','Schiena','Spalle','Braccia','Gambe','Core'];
/* v25 — SPECIE MASCOTTE (NON generiche): l'utente SCEGLIE l'animale dal
   pallino laterale, gli da un nome e se ne prende cura ogni giorno.
   dog:true = regola speciale (il cane scappa dopo 2 allenamenti programmati
   saltati DI FILA); le altre specie scappano dopo PET_ESCAPE_DAYS giorni
   senza cure. Chi scappa torna SOLO dopo uno streak di cura di 2 settimane
   (PET_RETURN_STREAK giorni di fila). */
const PET_SPECIE=[
  {e:'🐹',n:'Criceto Peppe',dog:false,desc:'Affettuoso e a bassa manutenzione: basta una cura al giorno.'},
  {e:'🐱',n:'Gatto Bilanciere',dog:false,desc:'Indipendente ma esigente: si accorge subito se lo trascuri.'},
  {e:'🐕',n:'Cane Kettlebell',dog:true,desc:'Il più fedele e il più esigente: 2 allenamenti DI FILA saltati (tra quelli programmati) e scappa.'},
  {e:'🦅',n:'Falco Sgambato',dog:false,desc:'Ama la costanza: osserva il tuo leg day dall\'alto.'},
  {e:'🐼',n:'Panda Panca',dog:false,desc:'Gentile gigante: cresce con il tuo tonnellaggio.'},
  {e:'🐺',n:'Lupo Lombari',dog:false,desc:'Orgoglioso: non persegue chi si fa aspettare.'},
  {e:'🐯',n:'Tigre Tonneggio',dog:false,desc:'Feroce nel volume: si alimenta delle tue serie.'},
  {e:'🐉',n:'Drago Deadlift',dog:false,desc:'La specie leggendaria: merita cura quotidiana, altrimenti prende il volo.'}
];
const PET_ESCAPE_DAYS=5;
const PET_RETURN_STREAK=14;
let swapCtx=null; /* {day,row,oldIdx} quando openModal arriva da una riga della scheda */
const FOODS100=[
  ['Petto di pollo',165,31,0,3.6],['Tacchino (petto)',135,29,0,1.7],['Manzo magro (5%)',217,26,0,12],
  ['Salmone',208,20,0,13],['Tonno al naturale (sgocciolato)',116,26,0,1],['Uovo intero',143,13,0.7,9.5],
  ['Albume',52,11,0.7,0.2],['Ricotta',174,11,3,13],['Mozzarella',280,28,1,17],
  ['Parmigiano 24 mesi',389,33,0,28],['Yogurt greco 0%',59,10,3.6,0.4],['Skyr',63,11,4,0.2],
  ['Latte parzialmente scremato',47,3.3,4.7,1.5],['Proteine del siero (whey)',375,75,8,5],['Caseina',360,75,6,4],
  ['Lenticchie cotte',116,9,20,0.4],['Ceci cotti',164,8.9,27,2.6],['Fagioli neri cotti',132,8.9,24,0.5],
  ['Tofu',76,8,1.9,4.8],['Tempeh',192,20,7.6,11],['Seitan',141,25,4,2],
  ['Riso basmati (crudo)',356,7.5,78,0.7],['Riso basmati (cotto)',130,2.7,28,0.3],['Pasta (cruda)',355,12,72,1.5],
  ['Pasta (cotta)',158,5.8,31,0.9],['Patate lesse',87,2,20,0.1],['Patata dolce',86,1.6,20,0.1],
  ['Fiocchi d\'avena',379,13,67,6.5],['Pane integrale',247,13,41,3.4],['Farro perlato (crudo)',340,12,68,1.8],
  ['Quinoa (cruda)',368,14,64,6],['Banana',89,1.1,23,0.3],['Mela',52,0.3,14,0.2],
  ['Arancia',47,0.9,12,0.1],['Fragole',32,0.7,7.7,0.3],['Broccoli',34,2.8,7,0.4],
  ['Spinaci',23,2.9,3.6,0.4],['Zucchine',17,1.2,3.1,0.3],['Pomodori',18,0.9,3.9,0.2],
  ['Carote',41,0.9,10,0.2],['Olio EVO',884,0,0,100],['Burro di arachidi',588,25,20,50],
  ['Mandorle',579,21,22,50],['Noci',654,15,14,65],['Anacardi',553,18,30,44],
  ['Semi di chia',486,17,42,31],['Avocado',160,2,9,15],['Miele',304,0.3,82,0],
  ['Cioccolato fondente 85%',590,10,24,48],['Cavolfiore',25,1.9,5,0.3],['Melanzane',25,1,6,0.2],
  ['Gamberi',99,24,0.2,0.3],['Bresaola',151,32,1,2.6],['Prosciutto crudo',195,27,0,9]
];
let mealList=[];
const todayStr=()=>new Date().toISOString().slice(0,10);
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
  3:'Avanzato (Tutti gli esercizi)'
};



/* ============================================================================
   DATABASE ESERCIZI (v17): SOLO il FREE EXERCISE DB di yuhonas (GitHub —
   licenza "The Unlicense", pubblico dominio). I vecchi 400 esercizi FORMA
   (exercises.js + foto ex/eNNN.jpg) sono stati RIMOSSI. Il database vive in
   freedb.js (window.FORMA_FREEDB): 897 esercizi con doppia foto (0 = posizione
   iniziale, 1 = contrazione) servita in hotlink da raw.githubusercontent.com.
   ============================================================================ */
/* Media reali (media.js): segnaposto + link video YouTube */
const FORMA_MEDIA=(typeof window!=='undefined'&&window.FORMA_MEDIA)||{photo:()=>'',videoUrl:n=>'https://www.youtube.com/results?search_query='+encodeURIComponent(n||'esercizio'),generic:''};

const EX=[];
const FREEDB=(typeof window!=='undefined'&&Array.isArray(window.FORMA_FREEDB))?window.FORMA_FREEDB:[];
/* v17 fix (12.9): consigli ed errori comuni per PATTERN di movimento — così
   anche gli 897 esercizi del Free Exercise DB (che non li hanno) mostrano
   consigli del coach ed errori comuni agli utenti PRO. */
const PATTERN_TIPS={
  squat:{t:'Spingi con i talloni e tieni le ginocchia in linea con le punte: busto alto e core in tensione per tutta la discesa.',r:'Ginocchia che cedono verso l\'interno o talloni che si staccano: riduci il carico finché l\'allineamento resta stabile.'},
  lunge:{t:'Passo lungo e busto verticale: spingi con la gamba anteriore mantenendo il peso sul tallone.',r:'Passo troppo corto che carica la rotula, o ginocchio posteriore che sbatte a terra.'},
  hinge:{t:'Cerniera dell\'anca: il bacino va indietro, la schiena resta neutra e il carico scorre vicino alle gambe.',r:'Schiena arrotondata: scendi solo finché riesci a mantenere la colonna neutra.'},
  push:{t:'Gomiti a ~45° dal busto, scapole stabilizzate e corpo in linea: scendi controllato e spingi a tutta estensione.',r:'Bacino che cede o gomiti che si aprono completamente ai lati.'},
  pull:{t:'Parti dalle scapole (ritrazione prima del gomito), guida i gomiti verso il basso/dietro e controlla il ritorno.',r:'Tirare solo con le braccia o usare slancio: riduci il carico e privilegia il controllo.'},
  press:{t:'Core in tensione e polsi allineati: il percorso del carico resta stabile sopra petto o testa.',r:'Iperestendere la schiena o far viaggiare il carico fuori dall\'allineamento articolare.'},
  curl:{t:'Gomiti fermi vicino al busto: muove solo l\'avambraccio, con discesa controllata.',r:'Slancio con il busto o gomiti che viaggiano in avanti.'},
  legext:{t:'Estendi fino alla massima contrazione senza slanciare il peso e torna controllato.',r:'Schiena che si stacca dallo schienale o slancio iniziale.'},
  legcurl:{t:'Punte a martello e bacino fermo: fletti fino al massimo range controllato.',r:'Sollevare i fianchi dalla panca per guadagnare range.'},
  calf:{t:'Range completo: allungamento profondo in basso e pausa di un secondo in contrazione.',r:'Rimbalzi veloci con range parziale: elimina lo slancio tendineo.'},
  crunch:{t:'Arrotola il busto (non tirare il collo) e scendi solo a ¾ mantenendo la tensione.',r:'Tirare il collo con le mani o sollevarsi con slancio.'},
  plank:{t:'Corpo in linea retta, glutei e addome contratti, respirazione regolare.',r:'Bacino che cede o schiena iperestesa: riduci il tempo e mantieni qualità.'},
  raise:{t:'Muove solo l\'articolazione coinvolta (spalla/anca), con pausa in contrazione e discesa controllata.',r:'Usare slancio del busto o carichi che trascinano la tecnica.'},
  mobility:{t:'Respira e allunga nella direzione del movimento: mai dolore articolare, solo tensione muscolare.',r:'Forzare il range con rimbalzi o lavorare su dolori acuti.'},
  cardio:{t:'Mantieni il ritmo pianificato (zona target) e una cadenza regolare per tutta la durata.',r:'Partire troppo veloce: gestisci l\'intensità sul finale.'},
  other:{t:'Stabilizza prima, muovi poi: cerca il range che controlli con tecnica pulita.',r:'Aumentare il carico prima di avere tecnica e range stabili.'}
};
FREEDB.forEach((f,k)=>{
  if(!f||!f.n)return;
  f.i=EX.length;
  const PT=PATTERN_TIPS[f.p]||PATTERN_TIPS.other;
  if(!f.t)f.t=PT.t;
  if(!f.r)f.r=PT.r;
  EX.push(f);
});

$('#ex-count').textContent=EX.length+' ESERCIZI';
/* Numero di esercizi DI BASE del database (mai hardcoded altrove: il conteggio
   reale mostrato all'utente è sempre EX.length, cioè base + freedb + custom AI) */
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
  eq:{cl:1,sb:1,mn:1,bl:1,kb:1,cb:1,ot:1},
  day:0, plan:[], favs:[], q:'', g:'Tutti', e:'Tutti', lv:0, onlyFav:false, onlyCF:false, limit:24,
  theme:'auto', history:[], chatHistory:[], weights:[], wFreq:7, geminiKey:'', dietPrefs:null, dietPlan:null,
  ail:{gk:0,sc:0,sp:0,po:0}, rmRecords:{}, customEx:[],
  /* Sistema METRA PRO: attivazione con codice, progresso corso, certificato.
     schede = archivio multi-scheda (la scheda attiva resta in st.plan). */
  pro:{active:false,code:'',date:'',expires:''}, corso:{}, wGoal:3,
  schede:[], schedaCur:'',
  /* v16: ruoli (coach | allenato | individuale), onboarding, consensi privacy,
     telemetria locale, storico chat AI archiviate (TTL 30 giorni), collegamenti.
     v20: roleConfirmed = il ruolo è stato scelto UNA volta (alla registrazione
     o al primo accesso con Google) e NON è più selezionabile. */
  role:'individuale', onboarded:false, migratedV17:false, roleConfirmed:false,
  verification:{done:false,hash:'',exp:0,attempts:0},
  coachTemplates:[], recent:[], sort:'rel', bodyTarget:null, quizStreak:null,
  lastExport:'', storeWait:false,
  consenso:{accessi:false, azioni:false, chat:false},
  telemetry:[], chatSessions:[], linkCode:'', clients:[], proRequests:[], proAudit:[],
  audioFx:true,
  /* v25: mascotte (specie scelta, nome, stato fuga/ritorno) + cura giornaliera */
  pet:null, petCheck:{}, volGoal:12000,
  /* v30: vista dell'interfaccia per coach/allenato: 'privata' (tutto il sito,
     come un utente individuale) oppure 'condivisione' (dashboard + 1-8 +
     progressi + normative). L'utente individuale non la usa. */
  viewMode:'privata',
  bodyProfile: { sex:'m', age:28, w:75, h:178, act:1.55, calGoal:'bulk', watMin:60, watClim:'0', crdSteps:7000, crdGoal:'definizione', rmW:60, rmR:8 }
});

let st = defaultState();
/* v16 — stato pannelli ruoli/chat/calendario (dichiarato presto: usato dall'init) */
let linkUnsub=null, chatUnsub=null, selClient=null, calOffset=0, lastTelemetrySync=0;
const TELEMETRY_MAX=300;
const CAL_DOW=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];

function loadUserState(){
  // Utente connesso -> dati dal cloud; ospite -> valori predefiniti (nulla salvato).
  st = defaultState();
  if(currentUser && cloudData){
    const s = cloudData;
    Object.assign(st, {
      goal:s.goal||'massa', maxLv:s.maxLv||3, nd:s.nd||4, split:s.split||'auto',
      eq:Object.assign({cl:1,sb:1,mn:1,bl:1,kb:1,cb:1,ot:1},s.eq||{}),
      plan:Array.isArray(s.plan)?s.plan:[], favs:Array.isArray(s.favs)?s.favs:[],
      theme:s.theme||'auto', history:Array.isArray(s.history)?s.history:[],
      chatHistory:Array.isArray(s.chatHistory)?s.chatHistory:[], weights:Array.isArray(s.weights)?s.weights:[], wFreq:Number(s.wFreq)||7,
      geminiKey:typeof s.geminiKey==='string'?s.geminiKey:'',
      dietPrefs:s.dietPrefs||null, dietPlan:s.dietPlan||null,
      ail:(s.ail&&typeof s.ail==='object')?s.ail:{gk:0,sc:0,sp:0,po:0},
      rmRecords:(s.rmRecords&&typeof s.rmRecords==='object')?s.rmRecords:{},
      customEx:Array.isArray(s.customEx)?s.customEx:[],
      pro:(s.pro&&typeof s.pro==='object')?Object.assign({active:false,code:'',date:'',expires:''},s.pro):{active:false,code:'',date:'',expires:''},
      coachTemplates:Array.isArray(s.coachTemplates)?s.coachTemplates:[],
      recent:Array.isArray(s.recent)?s.recent.slice(0,10):[],
      sort:['rel','az','za','lv'].includes(s.sort)?s.sort:'rel',
      bodyTarget:(s.bodyTarget&&typeof s.bodyTarget==='object')?s.bodyTarget:null,
      quizStreak:(s.quizStreak&&typeof s.quizStreak==='object')?s.quizStreak:null,
      lastExport:typeof s.lastExport==='string'?s.lastExport:'',
      storeWait:!!s.storeWait,
      corso:(s.corso&&typeof s.corso==='object')?s.corso:{},
      wGoal:Math.min(7,Math.max(1,+s.wGoal||3)),
      schede:Array.isArray(s.schede)?s.schede:[],
      schedaCur:typeof s.schedaCur==='string'?s.schedaCur:'',
      role:['coach','allenato','individuale'].includes(s.role)?s.role:'individuale',
      onboarded:!!s.onboarded,
      /* v20: gli account già esistenti (onboarded) considerano il ruolo fissato */
      roleConfirmed:!!s.roleConfirmed||!!s.onboarded,
      migratedV17:!!s.migratedV17,
      verification:(s.verification&&typeof s.verification==='object')?Object.assign({done:false,hash:'',exp:0,attempts:0},s.verification):{done:false,hash:'',exp:0,attempts:0},
      /* v17 hotfix: il codice in chiaro non deve mai stare nel profilo */
      consenso:(s.consenso&&typeof s.consenso==='object')?Object.assign({accessi:false,azioni:false,chat:false},s.consenso):{accessi:false,azioni:false,chat:false},
      telemetry:Array.isArray(s.telemetry)?s.telemetry:[],
      chatSessions:Array.isArray(s.chatSessions)?s.chatSessions:[],
      linkCode:typeof s.linkCode==='string'?s.linkCode:'',
      clients:Array.isArray(s.clients)?s.clients:[],
      proRequests:Array.isArray(s.proRequests)?s.proRequests:[],
      proAudit:Array.isArray(s.proAudit)?s.proAudit:[],
      audioFx:s.audioFx!==false,
      /* v25: mascotte + cura + obiettivo volume settimanale */
      pet:(s.pet&&typeof s.pet==='object')?s.pet:null,
      petCheck:(s.petCheck&&typeof s.petCheck==='object')?s.petCheck:{},
      volGoal:+s.volGoal||12000,
      /* v30: vista privata/condivisione (solo per coach e allenato) */
      viewMode:(s.viewMode==='condivisione')?'condivisione':'privata',
      bodyProfile: Object.assign(defaultState().bodyProfile, s.bodyProfile || {})
    });
  }
  if(st.verification)delete st.verification.localCode;
  if(st.theme!=='auto') document.documentElement.setAttribute('data-theme',st.theme);
  else document.documentElement.removeAttribute('data-theme');
  /* Anti-duplicati nella libreria personale (stesso nome normalizzato) */
  if(Array.isArray(st.customEx)&&st.customEx.length){
    const seen=new Set();
    st.customEx=st.customEx.filter(c=>{const kk=normExName(c&&c.n);if(!kk||seen.has(kk))return false;seen.add(kk);return true;});
  }
  /* Migrazione v17: i vecchi 400 esercizi FORMA sono stati rimossi -> favoriti
     e massimali registrati con gli INDICI della vecchia libreria non sono più
     validi: si azzerano una tantum (gli esercizi creati con l'AI restano). */
  if(!st.migratedV17){
    st.favs=[];
    st.rmRecords={};
    st.migratedV17=true;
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
    /* v25: i campi unificati includono anche il planner dieta */
    if($('#d-sex')) $('#d-sex').value = bp.sex || 'm';
    if($('#d-age')) $('#d-age').value = bp.age ?? 28;
    if($('#d-w'))   $('#d-w').value   = bp.w ?? 75;
    if($('#d-h'))   $('#d-h').value   = bp.h ?? 178;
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
  // Modalità coach: si sta modificando la scheda di un CLIENTE collegato ->
  // nessuna scrittura sul proprio profilo: la scheda va sul link coach-atleta.
  if(typeof coachView!=='undefined'&&coachView){
    if(typeof saveClientScheda==='function')saveClientScheda(true);
    updateBadges();
    return;
  }
  // Cloud only: ogni modifica viene accodata (max una scrittura ogni 12s) e
  // scritta su Firestore in users/{uid}. v17: la persistenza vale per OGNI
  // account — il flusso di attivazione (verifica email, ruolo, piano richiesto)
  // avviene nella zona base e deve sopravvivere al reload. Le FUNZIONI Pro
  // restano bloccate fino al codice (gate nelle singole sezioni).
  syncScheda();          // la scheda attiva resta sempre specchiata nell'archivio
  writeCustomWAL(); // gli esercizi creati con l'AI sono preziosi: registro locale sincrono
  const payload = currentPayload();
  if(currentUid && window.FormaCloud && window.FormaCloud.available()){
    cloudData = payload;
    window.FormaCloud.queueSave(currentUid, { username: currentUser, email: cloudEmail, created: cloudCreated, data: payload });
  }
  updateBadges();
};

/* ============================================================================
   v16 — MODALITÀ COACH (scheda cliente aperta), TELEMETRIA, ONBOARDING,
   EFFETTI AUDIO CON DUCKING, STORICO CHAT (TTL 30 GIORNI), CALLENDARIO.
   PLAN()/DAY(): mentre il coach ha aperto la scheda di un cliente, TUTTI gli
   handler di modifica operano sul piano del cliente invece che su st.plan.
   ============================================================================ */
let coachView=null; // {linkId, name, plan, day} oppure null
const PLAN=()=>coachView?coachView.plan:st.plan;
const DAY=()=>coachView?coachView.day:st.day;

/* ---- Telemetria (GDPR: solo categorie con consenso attivo vengono sincronizzate al coach) ---- */
let sessStart=Date.now();
function track(tipo,det){
  try{
    st.telemetry=st.telemetry||[];
    st.telemetry.push({t:Date.now(),tipo,det:String(det||'').slice(0,80),sess:Math.round((Date.now()-sessStart)/1000)});
    if(st.telemetry.length>TELEMETRY_MAX)st.telemetry.splice(0,st.telemetry.length-TELEMETRY_MAX);
    save();
    if(typeof syncTelemetryToCoach==='function')syncTelemetryToCoach();
  }catch(e){}
}
function flushSession(){
  if(!currentUser)return;
  const sec=Math.round((Date.now()-sessStart)/1000);
  if(sec<10)return;
  st.telemetry=st.telemetry||[];
  st.telemetry.push({t:Date.now(),tipo:'sessione',det:sec+' s attivi',sess:sec});
  if(st.telemetry.length>TELEMETRY_MAX)st.telemetry.splice(0,st.telemetry.length-TELEMETRY_MAX);
  sessStart=Date.now();
  save();
  if(typeof syncTelemetryToCoach==='function')syncTelemetryToCoach();
}
setInterval(()=>{if(currentUser&&document.visibilityState==='visible')flushSession();},5*60*1000);

/* ---- Email verso l'indirizzo aziendale (mailto precompilate) ---- */
function buildSubRequestUrl(piano){
  const role=st.role||'individuale', P=ROLES[role];
  const pl=Piani[piano]||Piani.annuale;
  const body=[
    'Richiesta abbonamento Sistema METRA PRO',
    '----------------------------------------',
    'Ruolo: '+roleName(role),
    'Piano richiesto: '+pl.nome,
    'Prezzo: '+pl.prezzo(P),
    (piano==='prova'?'Prova gratuita: 7 giorni gratis, poi si sceglie Start (20 € per 3 mesi) o un abbonamento normale.':''),
    (piano==='start'?'Offerta Start: 20 € in tutto per i primi 3 mesi, poi si sceglie un abbonamento normale.':''),
    'Nome utente: '+(currentUser||'—'),
    'ID utente: '+(currentUid||'non ancora registrato'),
    'Email verificata: '+(st.verification&&st.verification.done?'SÌ':'NO'),
    'Data richiesta: '+new Date().toLocaleString('it-IT'),
    'Email account: '+(cloudEmail||'—')
  ].filter(Boolean).join('\n');
  return 'mailto:'+AZIENDA_EMAIL+'?subject='+encodeURIComponent('Richiesta abbonamento PRO FORMA METRA — '+roleName(role)+' — piano '+pl.nome)+'&body='+encodeURIComponent(body);
}
function buildVerificationUrl(){
  const body=[
    'Richiesta codice di verifica FORMA METRA',
    '----------------------------------------',
    'Utente: '+(currentUser||'—'),
    'ID utente: '+(currentUid||'—'),
    'Email account: '+(cloudEmail||'—'),
    'Data: '+new Date().toLocaleString('it-IT'),
    '',
    'Azione: leggi il codice in Firestore → raccolta verifications → documento '+(currentUid||'—')+' e invialo dall\'indirizzo aziendale a questo utente.'
  ].join('\n');
  return 'mailto:'+AZIENDA_EMAIL+'?subject='+encodeURIComponent('Richiesta codice di verifica — nuovo account FORMA METRA')+'&body='+encodeURIComponent(body);
}
/* ---- Richiesta abbonamento (mailto verso l'email aziendale) ---- */
/* v29: la PROVA GRATUITA si può richiedere UNA SOLA VOLTA per account.
   È "già usata" se: un codice prova è/è stato attivato (st.pro.durata resta
   'prova' anche dopo la scadenza), la prova risulta già richiesta nello
   storico locale (proRequests) o sul cloud (subRequests, qualunque stato:
   in attesa/approvata/non approvata). Motivo: niente richieste doppie che
   intasano il pannello del gestore. Start/Mensile/Annuale restano sempre
   disponibili. */
function provaGiaUsata(){
  if(st.pro&&st.pro.durata==='prova')return true;
  if((st.proRequests||[]).some(r=>r.piano==='prova'))return true;
  if((window._cloudSubs||[]).some(s=>s.piano==='prova'))return true;
  return false;
}
function sendSubRequest(piano,tipo){
  if(piano==='prova'&&provaGiaUsata()){
    toast('⛔ Prova gratuita già richiesta su questo account: si può richiedere UNA volta sola. Scegli l\'offerta Start o un abbonamento.');
    return;
  }
  const role=st.role||'individuale';
  const pl=Piani[piano]||Piani.annuale;
  window.location.href=buildSubRequestUrl(piano);
  st.proRequests=st.proRequests||[];
  st.proRequests.push({date:new Date().toISOString(),role,piano});
  st.onboarded=true;
  save();
  renderRolePanels();
  toast('✉️ Richiesta preparata: si apre il tuo programma email verso '+AZIENDA_EMAIL);
  /* v18 (passo 1): la richiesta va ANCHE su Firestore (subRequests) → il
     gestore la vede nel pannello privato e con un tap la approva: codice PRO
     e notifica arrivano da soli, senza attendere la mail. */
  if(window.FormaCloud&&window.FormaCloud.available()&&currentUid){
    window.FormaCloud.saveSubRequest({
      uid:currentUid,
      username:currentUser||'',
      email:cloudEmail||currentUser||'',
      role,
      piano,
      pianoNome:pl.nome,
      tipo:tipo||(isPro()?'rinnovo':'nuovo'),
      expires:(st.pro&&st.pro.expires)||'',
      verified:!!(st.verification&&st.verification.done),
      status:'in attesa',
      at:new Date().toISOString()
    }).then(()=>toast('📡 Richiesta registrata anche sul cloud: il gestore la vede subito'))
      .catch(e=>console.warn('[FORMA] saveSubRequest:',e));
  }
}

/* ============================================================================
   ONBOARDING v17 (3 passaggi): RUOLO → VERIFICA EMAIL (codice a 2 passaggi,
   inviato dall'email aziendale) → PIANO (Prova / Mensile / Annuale) → ATTESA
   CODICE PRO. Non esiste più l'account "normale": l'account nasce sempre con
   la richiesta del piano e resta nella ZONA BASE finché l'amministratore non
   concede il codice PRO, con cui si sblocca tutto.
   ============================================================================ */
const Piani={
  prova:{nome:'Prova gratuita (7 giorni)',desc:'7 giorni gratis con tutto il PRO attivo: alla scadenza scegli l\'offerta Start o uno degli abbonamenti normali.',prezzo:P=>'gratis per 7 giorni',tag:'🧪'},
  start:{nome:'Start — primi 3 mesi',desc:'Offerta lancio: 20 € IN TUTTO per i primi 3 mesi (≈6,67 €/mese). Alla scadenza passi agli abbonamenti normali.',prezzo:P=>'20 € in tutto per 3 mesi',tag:'🚀'},
  mensile:{nome:'Mensile',desc:'Rinnovo mensile, senza vincoli: cancelli quando vuoi.',prezzo:P=>`${P.mese} €/mese`,tag:'📅'},
  annuale:{nome:'Annuale',desc:'Il piano completo: 12 mesi al prezzo annuo (equivalente a ~2 mesi di vantaggio rispetto al mensile).',prezzo:P=>`${P.anno} €/anno ≈ ${Math.round(P.anno/12)} €/mese`,tag:'📆'}
};
let obRole=null, obStep='roles', obPlan='annuale';
function openOnboarding(force){
  const d=$('#ob-dlg'); if(!d)return;
  /* v27: il ruolo è UNA volta PER ACCOUNT (non per dispositivo): se il
     documento cloud dell'account dice che il ruolo è già stato confermato
     (o l'onboarding è completato), il passo "ruolo" NON si ripresenta mai,
     su nessun dispositivo/browser. */
  if(currentUser&&cloudData&&(cloudData.roleConfirmed||cloudData.onboarded)&&!st.roleConfirmed){
    st.role=['coach','allenato','individuale'].includes(cloudData.role)?cloudData.role:'individuale';
    st.roleConfirmed=true;save();
  }
  if(!obRole)obRole=st.role||'individuale';
  /* v20: il RUOLO si sceglie UNA volta sola — alla registrazione (chip nel
     modal account) o, per Google, al primo accesso. Una volta confermato
     (roleConfirmed) il dialog salta il passo ruolo per sempre e riprende da
     verifica email / piano (l'account esiste, il ruolo resta quello). */
  obStep=(!currentUser||!st.roleConfirmed)?'roles'
    :((st.verification&&st.verification.done)?'plans':'verify');
  renderOb();
  if(d.open&&!force)return;
  d.showModal();
}
function renderOb(){
  const d=$('#ob-dlg'); if(!d)return;
  const stepRoles=$('#ob-roles-wrap'), stepVerify=$('#ob-verify'), stepPlans=$('#ob-plans'), stepWait=$('#ob-wait');
  if(!stepRoles)return;
  stepRoles.style.display=obStep==='roles'?'grid':'none';
  stepVerify.style.display=obStep==='verify'?'block':'none';
  stepPlans.style.display=obStep==='plans'?'grid':'none';
  stepWait.style.display=obStep==='wait'?'block':'none';
  renderObRoles();
  if(obStep==='verify')renderObVerify();
  if(obStep==='plans')renderObPlans();
}
function renderObRoles(){
  const box=$('#ob-roles'); if(!box)return;
  box.innerHTML=Object.keys(ROLES).map(k=>{
    const R=ROLES[k];
    return `<button type="button" class="ob-role${obRole===k?' on':''}" data-obrole="${k}">
      <b>${R.label}</b><span>${R.brief}</span></button>`;
  }).join('');
}
function selectObRole(k){
  obRole=k;
  renderObRoles();
}
async function obNextFromRoles(){
  st.role=obRole||'individuale';
  /* v20: la conferma del ruolo è UNA TANTUM: dopo questo passo il ruolo resta
     fisso (il dialog riprenderà da verifica email / piano, mai da ruolo).
     v27: UNA TANTUM PER ACCOUNT — la scelta viene scritta sul cloud SUBITO
     (senza attendere i 12 secondi di rimandata di save()): su ogni altro
     dispositivo/accesso il ruolo risulta già scelto e non si ripresenta. */
  st.roleConfirmed=true;
  if(st.consenso)st.consenso.chat=true;
  save();
  if(currentUid&&window.FormaCloud&&window.FormaCloud.available()){
    try{await window.FormaCloud.saveUser(currentUid,{username:currentUser,email:cloudEmail,created:cloudCreated,data:currentPayload()});}catch(e){}
  }
  updateAuthUI();
  if(!currentUser){
    obStep='verify';renderOb();
    $('#ob-verify-noacc').style.display='block';
    return;
  }
  obStep=(st.verification&&st.verification.done)?'plans':'verify';
  renderOb();
  if(obStep==='verify'&&!st.verification.hash)startEmailVerification();
}
/* ---- Passaggio 2: verifica email con codice (2 passaggi) ---- */
function renderObVerify(){
  const v=st.verification||{};
  const mv=$('#ob-verify-mail'); if(mv)mv.textContent=AZIENDA_EMAIL;
  const el=$('#ob-verify-status'); if(!el)return;
  const cloud=window.FormaCloud&&window.FormaCloud.available();
  const auto=isEmailJsConfigured();
  if(v.hash&&v.exp>Date.now()){
    const dest=v.email||(cloudEmail||currentUser||'');
    el.innerHTML=(auto
      ?'📨 <b>Codice inviato automaticamente</b> a <b>'+esc(dest)+'</b> (mittente: '+esc(AZIENDA_EMAIL)+').'
      :'⏳ Richiesta inviata al gestore: il codice arriva dall\'indirizzo <b>'+esc(AZIENDA_EMAIL)+'</b>.')
      +' Inseriscilo qui sotto — scade alle '+new Date(v.exp).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})+'. Controlla anche lo spam.'
      +(auto?'<br><span style="font-size:11px">ℹ️ Piano gratuito EmailJS: 200 email/mese. Se il codice non arriva, riprova più tardi o contatta '+esc(AZIENDA_EMAIL)+'.</span>':'');
  }else{
    el.innerHTML='📧 Premi <b>Genera / rinvia richiesta</b>: il codice a 6 cifre viene inviato alla tua email registrata'+(auto?' automaticamente.':' (modalità di riserva: richiesta al gestore).');
  }
  const local=$('#ob-verify-local');
  if(local)local.style.display=(!cloud&&!auto&&v.localCode)?'block':'none';
  if(local&&v.localCode)local.innerHTML=`<b>Modalità locale (invio email non configurato):</b> codice di verifica = <b style="font-size:20px;letter-spacing:.2em;color:var(--pri)">${esc(v.localCode)}</b>`;
}
function startEmailVerification(){
  if(!currentUser)return toast('Crea prima l\'account: il codice viene legato alla tua email');
  const code=String(Math.floor(100000+Math.random()*900000));
  const exp=Date.now()+15*60*1000;
  const toEmail=cloudEmail||currentUser;
  st.verification={done:false,hash:sha256hex(code),exp,attempts:0,email:toEmail};
  /* Modalità locale (nessun invio possibile): mostra il codice a schermo
     per poter provare il flusso offline. */
  if(!isEmailJsConfigured()&&!(window.FormaCloud&&window.FormaCloud.available()))st.verification.localCode=code;
  save();
  /* Documento per l'amministratore (sola lettura da Console Firebase, fuori
     dalle regole client): contiene il codice da inviare dall'email aziendale.
     Il fallimento è SEGNALE AD ALTO VOCE: senza questo documento il codice
     non è leggibile da nessuno (nel profilo esiste solo l'hash). */
  if(window.FormaCloud&&window.FormaCloud.available()){
    window.FormaCloud.createVerification(currentUid,{code,email:cloudEmail||currentUser,username:currentUser,exp:new Date(exp).toISOString(),createdAt:new Date().toISOString()})
      .catch(e=>console.warn('[FORMA] createVerification (audit):',e));
  }
  renderObVerify();
  /* Invio AUTOMATICO alla mail registrata (mittente aziendale via EmailJS) */
  sendVerificationEmail(code,exp,toEmail).then(res=>{
    if(res.ok){
      toast('📧 Codice inviato automaticamente a '+toEmail);
      renderObVerify();
    }else if(res.reason==='noconfig'){
      /* Modalità di riserva: richiesta manuale al gestore (come prima dell'EmailJS) */
      window.location.href=buildVerificationUrl();
      toast('⚠️ Invio automatico non configurato (EmailJS in main.js): preparata la richiesta manuale al gestore.');
    }else{
      toast('⚠️ Invio email non riuscito ('+String(res.reason).slice(0,60)+'): usa "Genera / rinvia richiesta".');
    }
  });
}
function checkVerificationCode(){
  const inp=$('#ob-verify-code');
  const v=st.verification||{};
  const status=$('#ob-verify-status');
  const code=String(inp&&inp.value||'').trim();
  if(!v.hash)return toast('Genera prima la richiesta di verifica');
  if(Date.now()>v.exp){status.innerHTML='⛔ Codice scaduto: premi "Rinvia richiesta" per un nuovo codice.';return;}
  if(v.attempts>=5){status.innerHTML='⛔ Troppi tentativi: premi "Rinvia richiesta" per un nuovo codice.';return;}
  if(sha256hex(code)===v.hash){
    st.verification=Object.assign({},v,{done:true,hash:'',exp:0,attempts:0,localCode:''});
    save();
    if(window.FormaCloud&&window.FormaCloud.available()){window.FormaCloud.deleteVerification(currentUid).catch(()=>{});}
    toast('✅ Email verificata! Ora scegli il piano.');
    obStep='plans';
    renderOb();
    renderRolePanels(); // aggiorna subito il banner (passo raggiunto)
  }else{
    st.verification.attempts=(v.attempts||0)+1;
    save();
    status.innerHTML='❌ Codice non corretto ('+st.verification.attempts+'/5 tentativi). Controlla l\'email ricevuta da '+esc(AZIENDA_EMAIL)+'.';
  }
}
/* ---- Passaggio 3: piano (Prova / Mensile / Annuale) ---- */
/* v29: se la prova gratuita è già stata richiesta/usata su questo account la
   card viene mostrata DISABILITATA (con la spiegazione) e non selezionabile. */
function renderObPlans(){
  const R=ROLES[obRole||st.role||'individuale'];
  const box=$('#ob-plan-cards'); if(!box)return;
  const prU=provaGiaUsata();
  if(obPlan==='prova'&&prU)obPlan='annuale';
  box.innerHTML=Object.keys(Piani).map(k=>{
    const pl=Piani[k];
    const dis=(k==='prova'&&prU);
    return `<button type="button" class="ob-role${obPlan===k?' on':''}" data-obplan="${k}" style="text-align:left${dis?';opacity:.55;filter:grayscale(.35);cursor:not-allowed':''}"${dis?' disabled title="Prova gratuita già richiesta su questo account"':''}>
      <b>${pl.tag} ${pl.nome}</b><span style="color:var(--pri);font-weight:800">${pl.prezzo(R)}</span><span>${dis?'⛔ Prova gratuita già richiesta su questo account (una volta sola): scegli l\'offerta Start o un abbonamento.':pl.desc}</span></button>`;
  }).join('');
  const head=$('#ob-plan-head');
  if(head)head.textContent='Piano per: '+roleName(obRole||st.role);
}
function selectObPlan(k){
  if(k==='prova'&&provaGiaUsata()){toast('⛔ Prova gratuita già richiesta su questo account: si può richiedere UNA volta sola.');return;}
  obPlan=k;renderObPlans();
}
function confirmObDone(){
  /* v17 fix (12.1): chiudere l'onboarding NON lo marca come completato.
     onboarded=true SOLO dopo richiesta piano inviata (sendSubRequest) o
     codice PRO attivato (activatePro): il banner continua a ricordare. */
  save();
  renderRolePanels();
  updateAuthUI();
}


/* ---- Logout: archivia la chat, azzera la conversazione, flush sessione ---- */
async function doLogout(){
  flushSession();
  archiveCurrentChat();
  st.chatHistory=[];
  window._aiProposals=[];
  track('logout','uscita dall\'account');
  if(window.FormaCloud?.authLogout) window.FormaCloud.authLogout();
  if(window.FormaCloud&&window.FormaCloud.available()&&currentUid){try{await window.FormaCloud.flushSave();}catch(e){}}
  currentUid=null; currentUser=null; cloudData=null; cloudEmail=''; cloudCreated='';
  if(typeof ptChatUnsub==='function'&&ptChatUnsub()){/* chiude il listener chat PT */}
  if(typeof stopLinkWatch==='function')stopLinkWatch();
  if(typeof stopProWatch==='function')stopProWatch(); /* v18 */
  coachView=null;
  try{sessionStorage.removeItem('forma_coachView');}catch(e){}
  sessStart=Date.now();
  loadUserState();
  st.chatHistory=[]; // al nuovo accesso la chat riparte da zero
  applyProfileInputs(); cfg(); lib(); plan(); renderChatHistory(); renderChatSessions(); renderWeights(); initDietUI(); updateAuthUI(); updateAiModeUI();
  if(typeof renderRolePanels==='function')renderRolePanels();
  if(typeof renderCourse==='function')renderCourse();
  toast('🚪 Disconnesso. Chat azzerata e storico archiviato (30 giorni).');
}

/* ---- Storico conversazioni AI: archiviazione + TTL 30 giorni ---- */
function archiveCurrentChat(){
  if(st.chatHistory&&st.chatHistory.length>=2){
    st.chatSessions=st.chatSessions||[];
    st.chatSessions.unshift({
      date:new Date().toISOString(),
      n:st.chatHistory.length,
      msgs:st.chatHistory.slice(-60).map(m=>({who:m.who,text:String(m.text||'').slice(0,600),ts:m.ts||Date.now()}))
    });
    if(st.chatSessions.length>20)st.chatSessions.length=20;
  }
  st.chatHistory=[];
  purgeChatSessions();
}
function purgeChatSessions(){
  const cut=Date.now()-30*86400000;
  const before=(st.chatSessions||[]).length;
  st.chatSessions=(st.chatSessions||[]).filter(s=>{const t=s.date?Date.parse(s.date):Date.now();return !isNaN(t)&&t>=cut;});
  if(st.chatSessions.length!==before){st.chatHistory=st.chatHistory||[];try{save();}catch(e){}}
}
function renderChatSessions(){
  const box=$('#ai-hist-list'); if(!box)return;
  purgeChatSessions();
  const list=st.chatSessions||[];
  if(!list.length){box.innerHTML='<div class="mu" style="font-size:12px">Nessuna conversazione archiviata. Al logout la chat attiva finisce qui.</div>';return;}
  box.innerHTML=list.map((s,i)=>`
    <div class="hist-item"><div><b>${new Date(s.date).toLocaleDateString('it-IT')}</b> <span class="mu">${new Date(s.date).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})}</span><div class="mu" style="font-size:11px">${s.n} messaggi</div></div>
    <div style="display:flex;gap:4px"><button class="chip" data-session-view="${i}" style="font-size:11px;padding:3px 8px">👁</button><button class="chip" data-session-del="${i}" style="font-size:11px;padding:3px 8px;color:var(--hl)">✕</button></div></div>`).join('');
}
function viewChatSession(i){
  const s=(st.chatSessions||[])[i]; if(!s)return;
  $('#dc').innerHTML=`<button class="x" data-close aria-label="Chiudi">✕</button>
    <div style="display:grid;gap:10px;max-height:70vh;overflow-y:auto">
      <h2 style="padding-right:40px">Conversazione del ${new Date(s.date).toLocaleString('it-IT')}</h2>
      ${s.msgs.map(m=>`<div class="msg ${m.who}">${esc(m.text)}<span class="msg-time">${m.ts?new Date(m.ts).toLocaleString('it-IT'):''}</span></div>`).join('')}
    </div>`;
  $('#dlg').showModal();
}

/* ---- Effetti audio con ducking (fallback interno: le app musicali esterne non sono controllabili) ---- */
let audioCtx=null;
function getAudioCtx(){
  try{
    if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
    if(audioCtx.state==='suspended')audioCtx.resume();
    return audioCtx;
  }catch(e){return null;}
}
function duckInternalMedia(){ // media della pagina (se l'utente usa un player interno)
  try{
    document.querySelectorAll('audio,video').forEach(el=>{
      if(!el.paused&&!el.dataset.fxDucked){el.dataset.fxDucked='1';el.dataset.fxPrevVol=el.volume;el.volume=0.2;}
    });
  }catch(e){}
}
function unduckInternalMedia(){
  try{
    document.querySelectorAll('audio,video').forEach(el=>{
      if(el.dataset.fxDucked){el.volume=parseFloat(el.dataset.fxPrevVol)||1;delete el.dataset.fxDucked;delete el.dataset.fxPrevVol;}
    });
  }catch(e){}
}
function fxBeep(freqs,dur,vol){
  if(!st.audioFx)return;
  const ctx=getAudioCtx(); if(!ctx)return;
  duckInternalMedia();
  freqs.forEach((f,idx)=>{
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type='sine';osc.frequency.value=f;
    gain.gain.setValueAtTime(vol,ctx.currentTime+idx*dur);
    gain.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+idx*dur+dur*1.3);
    osc.connect(gain);gain.connect(ctx.destination);
    osc.start(ctx.currentTime+idx*dur);
    osc.stop(ctx.currentTime+idx*dur+dur*1.35);
  });
  setTimeout(unduckInternalMedia,freqs.length*dur*1000+700);
}
const FX={
  ser:()=>fxBeep([660,880],0.14,0.16),                       // serie completata
  rest:()=>fxBeep([880,1174],0.18,0.18),                    // recupero terminato
  count:()=>fxBeep([440],0.08,0.12),                        // ultime 3 secondi
  start:()=>fxBeep([523,659,784],0.13,0.15)                 // avvio sessione
};
function playBeep(){ // compatibilità: recupero terminato (usato dal timer)
  FX.rest();
  if(navigator.vibrate)navigator.vibrate([200,100,200]);
}

/* ---- Modalità esame: blocca apertura/chiusura dei moduli del corso ---- */
document.addEventListener('click',ev=>{
  if(!window._examActive)return;
  const sum=ev.target.closest('.corso-mod > summary');
  if(sum){
    ev.preventDefault();
    ev.stopPropagation();
    toast('🔒 Test in corso: la teoria è chiusa fino alla registrazione dell\'esito (o "Chiudi il test").');
  }
},true);

/* ---- Nav: chiudi i dropdown del menu quando si clicca altrove o su una voce ---- */
document.addEventListener('click',ev=>{
  if(ev.target.closest('.navm a')||ev.target.closest('.navm .btn')||ev.target.closest('.navm .chip')){
    $$('.navg[open]').forEach(d=>d.open=false);
    return;
  }
  $$('.navg[open]').forEach(d=>{if(!d.contains(ev.target))d.open=false;});
});


function updateAuthUI(){
  const btn = $('#auth-btn');
  const lockBox = $('#personal-lock');
  const areaBox = $('#personal-area');
  const sessionBar = $('#user-session-bar');
  if(!btn || !lockBox || !areaBox) return;

  const npGuest=$('#np-guest'), npUser=$('#np-user');
  if(currentUser){
    /* v17: da collegati il pulsante-nome si nasconde (il blocco Profilo del
       menu mostra già nome, ruolo e uscita); da ospite resta "🔒 Accedi". */
    btn.style.display = 'none';
    lockBox.style.display = 'none';
    if(sessionBar){
      sessionBar.innerHTML = `
        <div>👤 Spazio personale di <b>${esc(currentUser)}</b> <span class="tg" style="margin:0;background:var(--pan);color:var(--pri);font-weight:700">Ruolo: ${roleName(st.role)}</span> <span class="mu">• (${st.weights.length} pesate, ${st.history.length} allenamenti)</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="chip" id="export-profile-btn" style="color:var(--pri);font-size:12px;padding:5px 12px" title="Scarica backup completo di credenziali, schede, pesate, storico e dieta">💾 Esporta Profilo (.json)</button>
          <button class="chip" id="import-profile-btn" style="font-size:12px;padding:5px 12px" title="Carica un file backup profilo JSON">📂 Importa Profilo</button>
          <button class="chip" id="onboard-btn" style="color:var(--pri);font-size:12px;padding:5px 12px" title="Il tuo abbonamento: verifica email, piano e stato PRO">🎓 Abbonamento</button>
        </div>`;
    }
    if(npGuest)npGuest.style.display='none';
    if(npUser){
      npUser.style.display='block';
      const nm=$('#np-name'); if(nm)nm.textContent=currentUser;
      const rl=$('#np-role'); if(rl)rl.textContent='Ruolo: '+roleName(st.role)+(isPro()?' • ⭐ PRO attivo':' • Zona base — in attesa del codice PRO');
    }
  } else {
    btn.classList.remove('logged');
    btn.innerHTML = '🔒 Accedi';
    btn.title = 'Accedi al tuo spazio personale';
    btn.style.display = 'inline-flex';
    lockBox.style.display = 'grid';
    if(npGuest)npGuest.style.display='block';
    if(npUser)npUser.style.display='none';
  }
  /* Il gated PRO decide quale box è visibile: login -> pro-lock -> area personale */
  proUI();
  if(typeof renderRolePanels==='function')renderRolePanels();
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
  const rw=$('#auth-role-wrap'); if(rw)rw.style.display = mode === 'register' ? 'block' : 'none';
  const fw=$('#forgot-wrap'); if(fw)fw.style.display = mode === 'login' ? 'block' : 'none';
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

/* ============================================================================
   RUOLI E PIANI (v20): coach | allenato | individuale. Prezzi differenziati per
   ruolo; il percorso abbonamento è: 7 giorni di PROVA GRATUITA → offerta
   START (20 € in tutto per i primi 3 mesi) → abbonamenti normali (mensile o
   annuale per ruolo). AZIENDA_EMAIL è l'indirizzo che riceve le richieste.
   ============================================================================ */
const AZIENDA_EMAIL='darwishsj26@gmail.com'; // Email aziendale: mittente del codice di verifica e destinataria delle richieste

/* ============================================================================
   INVIO AUTOMATICO DEL CODICE DI VERIFICA (EmailJS) — v17
   Il codice a 6 cifre parte IN AUTOMATICO verso la mail registrata, con
   mittente l'indirizzo aziendale (Gmail di darwishsj26). Configurazione una
   tantum (~10 minuti, piano gratuito 200 email/mese):
   1) account su https://www.emailjs.com
   2) Email Services → Add Service → Gmail → collega darwishsj26@gmail.com
      → copia il SERVICE ID
   3) Email Templates → Create Template:
        To Email: {{to_email}}   From Name: FORMA METRA
        Subject: Codice di verifica FORMA METRA
        Content: Ciao {{user_name}}, il tuo codice è {{code}}. Scade alle {{expires}}.
      → copia il TEMPLATE ID
   4) Account → General → copia la PUBLIC KEY
   5) Metti i tre valori nel Secret GitHub EMAILJS_CONFIG come oggetto JSON:
      {"serviceId":"service_xxx","templateId":"template_xxx","publicKey":"xxx"}
      Al deploy il workflow genera email-config.js (window.FORMA_EMAILJS) dal
      Secret: le credenziali NON restano nel repository (come per Firebase).
   Se il Secret manca l'app usa la modalità di riserva (mailto al gestore);
   il documento "verifications" su Firestore resta in ogni caso come audit log.
   ============================================================================ */
/* Credenziali EmailJS: MAI nel sorgente committato. Arrivano da email-config.js
   generato al deploy dal Secret EMAILJS_CONFIG; in locale si può creare a mano
   copiando firebase-config.example.js come modello (o restano vuote). */
const EMAILJS={serviceId:'',templateId:'',publicKey:''};
/* Override a runtime (anche per test): window.FORMA_EMAILJS={serviceId,templateId,publicKey} */
const getEmailJs=()=>Object.assign(EMAILJS,(typeof window!=='undefined'&&window.FORMA_EMAILJS)||{});
const isEmailJsConfigured=()=>{const E=getEmailJs();return !!(E.serviceId&&E.templateId&&E.publicKey);};
async function sendVerificationEmail(code,exp,toEmail){
  if(!isEmailJsConfigured())return {ok:false,reason:'noconfig'};
  try{
    const E=getEmailJs();
    const res=await fetch('https://api.emailjs.com/api/v1.0/email/send',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        service_id:E.serviceId,
        template_id:E.templateId,
        user_id:E.publicKey,
        template_params:{to_email:toEmail,user_name:currentUser||'',code,expires:new Date(exp).toLocaleString('it-IT'),azienda:AZIENDA_EMAIL}
      })
    });
    if(!res.ok){const t=await res.text().catch(()=> '');return {ok:false,reason:t||('HTTP '+res.status)};}
    return {ok:true};
  }catch(e){return {ok:false,reason:e.message||'rete'};}
}
const ROLES={
  coach:{label:'🎯 Allenatore (PT / Coach)',brief:'Selettore clienti, modifica schede dei clienti, log attività, chat PT↔atleta.',mese:24,anno:200},
  allenato:{label:'🤝 Allenato (segue un PT)',brief:'Collegamento al coach via richiesta Push, scheda gestita dal coach, chat dedicata.',mese:18,anno:150},
  individuale:{label:'🏃 Sportivo individuale',brief:'Interfaccia standard di FORMA, senza flussi di collegamento coach/clienti.',mese:12,anno:100}
};
const roleName=r=>ROLES[r]?ROLES[r].label.replace(/^[^\s]+\s/,''):r;
/* Attivazione diagnostica: il ruolo "allenato/coach" non cambia i permessi lato
   cloud: i dati restano SOLO nel proprio documento users/{uid} (firestore.rules). */
function activatePro(raw){
  const code=normProCode(raw);
  if(!code){toast('Scrivi il codice PRO ricevuto.');return false;}
  const h=sha256hex(code);
  const cloud=!!(window.FormaCloud&&window.FormaCloud.available()&&currentUid);
  /* Il codice è valido se: (a) è nella lista storica PRO_HASHES, oppure
     (b) c'è il cloud e la transazione su proCodes/{hash} trova il documento
     PRESET dall'admin (userId vuoto, used:false). Un codice casuale non può
     passare: offline serve l'hash noto, online serve il documento admin. */
  if(!h||(!PRO_HASHES.includes(h)&&!cloud)){
    toast('⛔ Codice PRO non valido. Controlla e riprova (es. METRA-XXXX-XXXX).');
    return false;
  }
  /* Codice MONOUSO: vincolo permanente all'account al primo riscatto valido.
     Se il cloud è disponibile il vincolo vive su Firestore (proCodes/{hash}),
     altrimenti resta locale sul profilo. Audit log locale + cloud.
     DURATA dal documento admin: prova=7 gg (gratuita), start=90 gg (20 € i
     3 mesi), mese=30 gg, anno=365 gg (default 365 per i codici storici). */
  const GIORNI_PRO={prova:7,start:90,mese:30,anno:365};
  const doLocalActivate=(durata)=>{
    const gg=GIORNI_PRO[durata]||365;
    st.pro={active:true,code,date:todayStr(),hash:h,durata:durata||'anno',expires:new Date(Date.now()+gg*86400000).toISOString().slice(0,10)};
    st.onboarded=true;
    st.proAudit=st.proAudit||[];
    st.proAudit.push({code,date:new Date().toISOString(),uid:currentUid||'locale',via:window.FormaCloud&&window.FormaCloud.available()?'cloud':'locale'});
    save();proUI();
    renderCourse();
    toast('⭐ PRO attivato! Corso Sistema METRA e spazio personale sbloccati (valido fino al '+st.pro.expires+').');
  };
  if(cloud){
    toast('⏳ Verifica codice PRO (monouso)...');
    window.FormaCloud.claimProCode(h,currentUid,cloudEmail||currentUser,PRO_HASHES.includes(h)).then(res=>{
      if(res.ok){ doLocalActivate(res.durata); }
      else if(res.reason==='used'){
        toast('⛔ Codice già usato: è vincolato in modo permanente a un altro account.');
      }else if(res.reason==='permission-denied'){
        /* v20: le regole Firestore pubblicate in Console sono vecchie (senza la
           regola di update dei proCodes presetati) o bloccano il riscatto:
           il messaggio ora lo dice chiaramente al gestore. */
        toast('⛔ Attivazione bloccata dalle regole Firestore (permission-denied): il gestore deve pubblicare le regole v20 (Console Firebase → Firestore Database → Rules → Pubblica) e poi va riprovato.');
      }else if(res.reason==='sconosciuto'){
        toast('⛔ Codice PRO non riconosciuto: chiedi al gestore un codice attivo.');
      }else if(PRO_HASHES.includes(h)){
        doLocalActivate(res.durata);
        toast('⚠️ Verifica cloud non riuscita ('+(res.reason||'rete')+'): PRO attivato localmente sul tuo profilo.');
      }else{
        toast('⚠️ Verifica cloud non riuscita ('+(res.reason||'rete')+'): riprova quando la connessione torna.');
      }
    }).catch(()=>{ if(PRO_HASHES.includes(h)){doLocalActivate();} else {toast('⚠️ Verifica cloud non riuscita: riprova quando la connessione torna.');} });
    return true;
  }
  doLocalActivate();
  return true;
}
/* Tutte le UI che dipendono dallo stato PRO (badge, gate, sezioni) */
function proUI(){
  const badge=$('#pro-badge'); if(badge)badge.style.display=isPro()?'inline-flex':'none';
  const btn=$('#pro-btn');
  if(btn){
    /* v17: con il PRO attivo il pulsante si nasconde (il badge ⭐ resta accanto
       al nome del sito); da zona base resta visibile per inserire il codice. */
    btn.style.display=isPro()?'none':'inline-flex';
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
  /* v18: il banner "Attiva ora" si nasconde appena il PRO è attivo */
  if(typeof renderProReadyBanner==='function')try{renderProReadyBanner()}catch(e){}
}
/* Dialog attivazione PRO (riutilizzabile da ogni punto gated) */
function openProModal(reason){
  /* v17 fix (12.6): se l'onboarding è aperto lo chiude prima, per non
     sovrapporre due dialog. */
  const ob=$('#ob-dlg');
  if(ob&&ob.open){confirmObDone();ob.close();}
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
  if(coachView)return toast('Chiudi la vista cliente prima');
  syncScheda();
  const t=st.schede.find(s=>s.id===id); if(!t)return;
  st.schedaCur=id; st.plan=t.plan||[]; st.day=t.day||0;
  save(); cfg(); lib(); plan();
  toast('📋 Scheda "'+t.n+'" caricata');
}
function addScheda(){
  if(coachView)return toast('Chiudi la vista cliente prima');
  syncScheda();
  const id='s'+Date.now().toString(36);
  st.schede.push({id,n:'Scheda '+(st.schede.length+1),plan:[],day:0});
  st.schedaCur=id; st.plan=[]; st.day=0;
  save(); cfg(); plan();
  toast('✅ Nuova scheda creata: aggiungi giorni ed esercizi');
}
function delScheda(){
  if(coachView)return toast('Chiudi la vista cliente prima');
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
/* v25 — OGGI TOCCA: in dashboard si vede subito quale sessione cade oggi
   (i giorni della scheda hanno la settimana assegnata in modo logico). */
function todayWorkoutHtml(){
  const P=PLAN();
  if(!P||!P.length||coachView)return '';
  const wds=planWeekdays(P.length);
  const today=(new Date().getDay()+6)%7; /* 0=Lun */
  const idx=wds.indexOf(today);
  if(idx>-1&&P[idx])return `<div class="dash-goal" style="border-color:var(--acc)"><div><h4>🗓️ Oggi (${WEEKDAY_FULL[today]}) tocca: <span style="color:var(--pri)">${esc(P[idx].n)}</span></h4><p class="mu" style="font-size:12px;margin:4px 0 0">${P[idx].x.length} esercizi programmati • apri la scheda e spunta le serie: mascotte e sfida volume crescono con te.</p></div><div class="chips"><button class="chip" data-goto-scheda>Vai alla scheda</button></div></div>`;
  const nextIdx=wds.findIndex(w=>w>today);
  const nextDay=nextIdx>-1?wds[nextIdx]:wds[0];
  const nd=nextIdx>-1?nextIdx:0;
  return `<div class="dash-goal"><div><h4>🗓️ Oggi (${WEEKDAY_FULL[today]}) = riposo</h4><p class="mu" style="font-size:12px;margin:4px 0 0">Prossima sessione: <b>${esc(P[nd]?P[nd].n:'')}</b> (${WEEKDAY_FULL[nextDay]||''}). Il recupero è parte dell'allenamento.</p></div></div>`;
}
function renderDash(){
  const wrap=$('#dash-wrap'); if(!wrap)return;
  /* v17d: avviso scadenza PRO */
  const expBox=$('#pro-expired');
  if(expBox){
    if(isPro()&&st.pro.expires){
      const days=Math.ceil((Date.parse(st.pro.expires+'T00:00:00')-Date.now())/86400000);
      expBox.innerHTML=days<=0
        ?'<div class="coach-banner" style="border-color:var(--hl)"><div>⚠️ <b>Sistema METRA PRO scaduto il '+st.pro.expires+'</b> — le funzioni restano attive: rinnova per mantenere il diritto d\'uso.</div><button class="btn" style="padding:7px 14px;font-size:13px" id="pro-renew-btn">✉️ Richiedi rinnovo</button></div>'
        :(days<=30?'<div class="coach-banner"><div>⏳ <b>PRO scade tra '+days+' giorni</b> ('+st.pro.expires+').</div><button class="chip" id="pro-renew-btn">✉️ Richiedi rinnovo</button></div>':'');
      const rb=$('#pro-renew-btn');
      if(rb)rb.onclick=()=>sendSubRequest((st.proRequests||[]).slice(-1)[0]?((st.proRequests||[]).slice(-1)[0].piano):'annuale');
    }else expBox.innerHTML='';
  }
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
    <div class="dash-grid" style="margin-top:12px">${renderPet()}${renderVolChallenge()}</div>
    ${mountPetBubble()}${todayWorkoutHtml()}
    ${(()=>{ /* v17d: tendenza 30 gg + obiettivo peso misurabile */
      const now=Date.now(),cut=now-30*86400000,cut2=now-60*86400000;
      const v30=(st.history||[]).filter(h=>h.ts&&h.ts>=cut).reduce((a,h)=>a+(+h.vol||0),0);
      const vPrev=(st.history||[]).filter(h=>h.ts&&h.ts>=cut2&&h.ts<cut).reduce((a,h)=>a+(+h.vol||0),0);
      const trend=(vPrev&&v30)?Math.round((v30-vPrev)/vPrev*100):null;
      const bt=st.bodyTarget;
      const curW=(Array.isArray(st.weights)&&st.weights.length)?st.weights[st.weights.length-1].w:null;
      let targetHtml='';
      if(bt&&bt.w){
        const start=bt.startW||(curW||bt.w);
        const prog=(start!==bt.w&&curW)?Math.max(0,Math.min(100,Math.round((start-curW)/(start-bt.w)*100))):0;
        const days=Math.ceil((Date.parse(bt.date+'T00:00:00')-now)/86400000);
        targetHtml=`<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px">
          <b style="font-size:13px">⚖️ Obiettivo peso: ${bt.w} kg entro ${bt.date} (${days>=0?days+' gg':'scaduto'})</b>
          ${curW?`<div class="prog-bar" style="width:140px"><i style="width:${prog}%"></i></div><span class="mu" style="font-size:12px">${curW} kg — ${prog}% del percorso (da ${start} kg)</span>`:'<span class="mu" style="font-size:12px">Registra una pesata per vedere l\'avanzamento.</span>'}
        </div>`;
      }
      return `<p class="mu" style="font-size:12.5px;margin:6px 0 0">${trend===null?'📈 Registra 2 sessioni per vedere la tendenza a 30 giorni.':`📈 Tendenza 30 giorni: <b style="color:${trend>=0?'var(--ok)':'var(--hl)'}">${trend>=0?'+':''}${trend}%</b> tonnellaggio vs 30 giorni precedenti`}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">
          <span class="mu" style="font-size:12.5px">Obiettivo peso (kg)</span>
          <input type="number" step="0.1" id="bt-w" value="${bt&&bt.w?esc(bt.w):''}" placeholder="es. 72" style="width:90px;padding:6px 8px">
          <span class="mu" style="font-size:12.5px">entro</span>
          <input type="date" id="bt-date" value="${bt&&bt.date?esc(bt.date):''}" style="padding:6px 8px">
          <button class="chip" id="bt-save" style="font-size:12px">Salva obiettivo</button>
        </div>
        ${targetHtml}`;
    })()}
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
  if(coachView)return toast('Chiudi la vista cliente per allenarti nella tua scheda');
  const d=st.plan[st.day];
  if(!d||!d.x.length)return toast('La scheda del giorno è vuota: aggiungi esercizi prima');
  wo={ex:0,ser:0};
  $('#workout-mode').classList.add('on');
  const at=$('#wo-audio-toggle'); if(at)at.textContent=st.audioFx?'🔊 Audio':'🔇 Audio';
  FX.start();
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
      <div><h2>${esc(e.n)}</h2><p class="mu">${e.m.map(m=>MN[m]).slice(0,3).join(', ')} • recupero ${r.t||60}s</p></div>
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
    FX.ser(); // segnale sonoro di serie completata (con ducking automatico)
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
  markSessionActive(); /* v24: sessione in corso (riprendi al reload) */  renderWorkout();
}

/* ============================================================================
   CORSO SISTEMA METRA (PRO): moduli, quiz, progresso e certificato.
   I contenuti sono in corso.js (window.FORMA_CORSO), le fonti citate per modulo.
   ============================================================================ */
/* ============================================================================
   CORSO SISTEMA METRA v16: moduli in SEQUENZA (test di sbarramento).
   Ogni modulo si apre solo se il precedente è superato. Il test è SEGRETO e
   VARIABILE: a ogni sessione d'esame vengono estratte 2 domande da una banca
   nascosta (FORMA_CORSO_POOL) e mescolate con le domande a vista, con ordine
   di domande e opzioni randomizzato. Massimo 2 tentativi per ciclo: al 2°
   fallimento si deve rivedere il modulo e riprovare dopo un cooldown di 2 ore.
   ============================================================================ */
function moduleUnlocked(idx){
  if(idx===0)return true;
  const prev=(window.FORMA_CORSO||{}).moduli[idx-1];
  return !!(prev&&st.corso&&st.corso[prev.id]&&st.corso[prev.id].done);
}
function courseLockInfo(id){
  const s=(st.corso||{})[id];
  if(s&&s.lockUntil&&Date.now()<s.lockUntil){
    const min=Math.ceil((s.lockUntil-Date.now())/60000);
    return `⛔ Test non superato 2 volte: riprova tra ~${min} min (dalle ${new Date(s.lockUntil).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})}). Rivedi il modulo dall'inizio.`;
  }
  return '';
}
function buildExam(m){
  const pool=(window.FORMA_CORSO_POOL||{})[m.id]||[];
  const secret=[];
  const idxs=pool.map((_,i)=>i).sort(()=>Math.random()-0.5).slice(0,Math.min(2,pool.length));
  idxs.forEach(i=>secret.push(pool[i]));
  const qs=m.quiz.concat(secret);
  /* ordine variabile a ogni sessione + opzioni mescolate (ok remappato) */
  const shuffled=qs.slice().sort(()=>Math.random()-0.5).map(q=>{
    const order=q.opts.map((_,i)=>i).sort(()=>Math.random()-0.5);
    return {q:q.q,spiega:q.spiega,ok:order.indexOf(q.ok),opts:order.map(i=>q.opts[i])};
  });
  return shuffled;
}
window._exams={};
function renderCourse(){
  const body=$('#corso-body'); if(!body)return;
  if(!isPro()){ body.innerHTML=''; body.style.display='none'; return; } // niente contenuto nel DOM senza PRO
  const C=window.FORMA_CORSO; if(!C)return;
  const EXTRA=(window.FORMA_CORSO_EXTRA||{});
  const tot=C.moduli.length;
  const done=C.moduli.filter(m=>st.corso&&st.corso[m.id]&&st.corso[m.id].done).length;
  const pct=Math.round(done/tot*100);
  body.innerHTML=`
    ${renderQuizReview()}
    <div class="corso-head">
      <div>
        <h3>${esc(C.titolo)}</h3>
        <p class="mu">${esc(C.sub)}</p>
        <div class="prog-bar big" style="max-width:340px"><i style="width:${pct}%"></i></div>
        <p class="mu" style="font-size:12px;margin:4px 0 0">${done}/${tot} moduli completati (${pct}%) — supera ogni <b>test di sbarramento</b> per sbloccare il modulo successivo</p>
      </div>
      <div class="cert-mini">${done>=tot?'🏆':'📚'}</div>
    </div>
    <div class="plan-info" style="margin-bottom:14px">
      <h4>📋 Regole dei test di sbarramento</h4>
      <div class="pi-grid">
        <div class="pi-card">🎲 Domande <b>segrete e variabili</b> a ogni sessione: 2 varianti inedite da una banca riservata + ordine di domande e risposte mescolato</div>
        <div class="pi-card">✅ Servono <b>≥70%</b> per superare: il superamento sblocca il modulo successivo (moduli in sequenza)</div>
        <div class="pi-card">⛔ <b>Massimo 2 tentativi</b> per ciclo: al 2° fallimento si rilegge il modulo dall'inizio e il test riapre solo dopo un cooldown di <b>2 ore</b></div>
        <div class="pi-card">🔒 <b>Durante il test la teoria si chiude</b>: nessun consulto del materiale (selezione del testo disabilitata) finché l'esito non è registrato</div>
      </div>
    </div>
    ${C.moduli.map((m,i)=>{
      const s=(st.corso||{})[m.id]||{};
      const unlocked=moduleUnlocked(i);
      const lockTxt=courseLockInfo(m.id);
      const att=s.attempts||0;
      return `<details class="corso-mod${s.done?' done':''}" data-mod="${m.id}" data-idx="${i}"${s.done?' open':(unlocked&&i===done?' open':'')} ${unlocked?'':'class="corso-mod locked"'}>
        <summary>
          <span class="mod-num">${s.done?'✅':(unlocked?i+1:'🔒')}</span>
          <span class="mod-tt"><b>${esc(m.t)}</b><span class="mu">${esc(m.min)} min lettura${s.done?' • test superato ('+s.score+'/'+((m.quiz.length)+2)+')':''}${!s.done&&unlocked?' • tentativi nel ciclo: '+att+'/2':''}</span></span>
        </summary>
        ${unlocked?`
        <div class="corpo">
          <div class="teoria" data-teoria="${m.id}">
          <p class="mod-goal">🎯 ${esc(m.goal)}</p>
          ${m.corpo}
          ${EXTRA.moduli&&EXTRA.moduli[m.id]?EXTRA.moduli[m.id]:''}
          <div class="punti"><h5>💡 Da ricordare</h5><ul>${m.punti.map(p=>`<li>${p}</li>`).join('')}</ul></div>
          <p class="fonte">📚 <b>Fonti:</b> ${m.fonte}</p>
          </div>
          <div class="quiz" data-quiz="${m.id}">
            <h5>📝 Test di sbarramento</h5>
            <p class="mu" style="font-size:12.5px">Le domande sono <b>segrete e variabili</b>: a ogni sessione d'esame il sistema estrae 2 varianti inedite da una banca riservata e mescola ordine e risposte. Servono ≥70% per superare. <b>Max 2 tentativi per ciclo</b>: al 2° fallimento il modulo va riletto dall'inizio e il test riapre dopo un cooldown di 2 ore. Il mancato superamento <b>blocca i moduli successivi</b>.</p>
            ${lockTxt?`<p class="mu" style="color:var(--hl);font-weight:600">${lockTxt}</p>`:''}
            <div class="q-area" id="qarea-${m.id}"><button class="btn" data-exam-start="${m.id}" ${lockTxt?'disabled':''}>🎯 Avvia la sessione di test</button></div>
          </div>
        </div>`:`
        <div class="corpo"><p class="mu" style="padding:6px 0 10px">🔒 Modulo bloccato: supera prima il test di sbarramento del modulo ${i}.</p></div>`}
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
        <span class="mu" style="font-size:11px">Codice verificabile: <b style="letter-spacing:.08em">${esc(st.corso.certCode||'')}</b> (verifica in basso alla sezione 11)</span>
      </div>
      <button class="btn" onclick="window.print()">🖨️ Stampa / salva PDF</button>
    </div>`:'<p class="mu" style="text-align:center">Completa tutti i moduli superando i test di sbarramento per sbloccare il <b>certificato Sistema METRA</b>.</p>'}`;
  if(done>=tot)ensureCertCode();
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
  const fs=$('#fsort');
  if(fs)fs.innerHTML=[['rel','Rilevanza'],['az','A → Z'],['za','Z → A'],['lv','Difficoltà ↑']].map(([k,lbl])=>chip(`data-sort="${k}"`,lbl,(st.sort||'rel')===k)).join('');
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

  if(st.sort==='az')R.sort((a,b)=>a.n.localeCompare(b.n));
  else if(st.sort==='za')R.sort((a,b)=>b.n.localeCompare(a.n));
  else if(st.sort==='lv')R.sort((a,b)=>a.l-b.l||a.n.localeCompare(b.n));
  $('#vis-cnt').textContent=R.length;
  const recRow=(st.recent||[]).filter(i=>EX[i]);
  const recHtml=recRow.length?`<div class="fl-row"><span class="fl-lbl">🕒 Recenti</span><div class="chips">${recRow.map(i=>chip(`data-recent="${i}"`,EX[i].n.slice(0,28))).join('')}</div></div>`:'';
  $('#recent-row').style.display=recRow.length?'flex':'none';
  $('#recent-row').innerHTML=recHtml;
  const shown=R.slice(0,st.limit);
  const moreBtn=R.length>st.limit?`<div class="load-more-wrap"><button class="btn o" id="load-more">Mostra altri esercizi (${R.length-st.limit} rimanenti)</button></div>`:'';
  $('#grid').innerHTML=shown.map(e=>{
    const isFav=st.favs.includes(e.i);
    return `<article class="card" data-i="${e.i}" tabindex="0" role="button" aria-label="Apri ${esc(e.n)}">
      <span class="badge-eq">${EQ[e.e].split(' ')[0]}</span>
      <button class="fav-btn${isFav?' on':''}" data-fav="${e.i}" title="Aggiungi ai preferiti" aria-label="Preferito">${isFav?'♥':'♡'}</button>
      <div class="fg ph"><img loading="lazy" src="${photoOf(e)}" alt="${esc(e.n)}" onerror="this.onerror=null;this.src=FORMA_MEDIA.generic"></div>
      <h3>${esc(e.n)}</h3>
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

/* Fondamenti della generazione (Sezione 4): finestre di volume settimanale per
   gruppo secondo l'obiettivo, progressione e recupero coerenti. Pro: blocco di
   periodizzazione + deload + adattamento dinamico. */
const VOL_TGT={
  massa:{Petto:12,Schiena:14,Spalle:10,Braccia:14,Gambe:28,Core:8},
  forza:{Petto:8,Schiena:10,Spalle:8,Braccia:10,Gambe:22,Core:6},
  definizione:{Petto:10,Schiena:12,Spalle:8,Braccia:12,Gambe:26,Core:10},
  salute:{Petto:8,Schiena:10,Spalle:6,Braccia:8,Gambe:18,Core:8},
  resistenza:{Petto:8,Schiena:10,Spalle:6,Braccia:8,Gambe:18,Core:10},
  crossfit:{Petto:10,Schiena:12,Spalle:10,Braccia:8,Gambe:26,Core:12}
};
function weeklySetsByGroup(plan){
  const tot={};
  (Array.isArray(plan)?plan:[]).forEach(p=>p.x.forEach(r=>{if(EX[r.i]){const g=EX[r.i].g;tot[g]=(tot[g]||0)+(+r.s||0);}}));
  return tot;
}
function planInfoHTML(plan){
  const tgt=VOL_TGT[st.goal]||VOL_TGT.massa;
  const act=weeklySetsByGroup(plan);
  const rows=Object.keys(tgt).map(g=>{
    const a=act[g]||0,t=tgt[g];
    /* Aggregato per GRUPPO (es. Gambe = qu+fe+gl+po): tolleranza ampia */
    const inRange=a>=t-4&&a<=t+6;
    return `<div class="bar" title="Obiettivo ${t} serie/settimana"><span>${g}</span><i style="width:${Math.min(100,a/(t*1.4)*100)}%;background:${inRange?'var(--pri)':'var(--warn)'}"></i><b>${a}/${t}</b></div>`;
  }).join('');
  const rec={massa:'recuperi 60-90 s, RIR 1-2',forza:'recuperi 2-4 min, RIR 1-2 su serie pesanti',definizione:'recuperi 45-60 s, ritmo controllato',salute:'recuperi 60 s, tecnica sempre pulita',resistenza:'recuperi 30-45 s, densità alta',crossfit:'recuperi variabili, qualità del movimento prima del volume'}[st.goal]||'';
  const prog={massa:'Doppia progressione: quando chiudi tutte le serie in cima al range (8-12) su tutte le serie → +2.5-5% di carico e riparti da 8.',forza:'Doppia progressione su 3-6 reps: prima riempi la finestra, poi +2.5-5%. Serie pesanti fresche, mai a cedimento.',definizione:'Progressione su densità e ripetizioni (12-15), carichi moderati, recuperi corti.',salute:'Progressione lenta su qualità e range; carichi conservativi.',resistenza:'Progressione su ripetizioni/secondi e riduzione dei recuperi.',crossfit:'Progressione su tecnica, densità (EMOM/AMRAP) e volume settimanale.'}[st.goal]||'';
  return `<div class="plan-info">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <h4>📐 Fondamenti della scheda (v16, non casuale)</h4>
      <span class="mu" style="font-size:12px">Livello ${LVN[st.maxLv]} • ${st.nd} giorni • ${GN[st.goal]}</span>
    </div>
    <div class="pi-grid">
      <div class="pi-card"><b>Multiarticolari</b> in apertura di seduta (basi prima di isolamento)</div>
      <div class="pi-card"><b>Spinta ↔ Trazione</b> bilanciate + catene anteriore/posteriore</div>
      <div class="pi-card"><b>${esc(rec)}</b></div>
      <div class="pi-card">${st.ail&&Object.values(st.ail).some(Boolean)?'<b>Malsseri attivi:</b> esercizi a rischio esclusi':'Nessuna limitazione articolare attiva'}</div>
    </div>
    <div>
      <h4 style="margin:0 0 6px">Volume settimanale per gruppo (fatto / finestra obiettivo)</h4>
      ${rows}
    </div>
    <div class="pi-card"><b>Progressione:</b> ${esc(prog)} ${isPro()?'':'<span style="color:var(--hl)">(logiche Pro: periodizzazione a blocchi, deload e adattamento dinamico — attiva PRO)</span>'}</div>
    ${isPro()?`<div class="pi-card" style="background:var(--pan)"><b>⭐ Periodizzazione Pro:</b> blocco da 4 settimane — S1-S3 progressione (doppia progressione), <b>S4 deload</b> (volume −40%, carico −10%). Se il tonnellaggio nella Dashboard stagna 2-3 settimane o la fatica sale: anticipa il deload. Varianti correttive solo per dolore/stallo; altrimenti stabilità degli esercizi.</div>`:''}
  </div>`;
}

function plan(){
  mergeCustom();
  const P=PLAN();
  if(!P.length){
    $('#pl').innerHTML='<div class="empty"><p><b>La tua scheda è ancora vuota.</b></p><p class="mu">Usa il generatore al punto 1 oppure clicca "+ Aggiungi" su qualsiasi esercizio nella libreria.</p></div>';
    return;
  }
  if(DAY()>=P.length)coachView?coachView.day=0:st.day=0;
  const d=P[DAY()];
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

  const tot=weeklySetsByGroup(P);
  const mx=Math.max(1,...Object.values(tot));

  $('#pl').innerHTML=`
    ${coachView?`<div class="coach-banner"><div>✏️ Stai modificando la scheda del cliente <b>${esc(coachView.name)}</b> — le modifiche vengono salvate sulla sua scheda collegata (lui le applica con un clic).</div>
      <div style="display:flex;gap:8px"><button class="btn" style="padding:7px 14px;font-size:13px" data-coach-save>💾 Salva sul cliente</button><button class="chip" data-coach-close style="color:var(--hl)">✕ Chiudi vista cliente</button></div></div>`:''}
    ${!coachView?planInfoHTML(P):''}
    ${!coachView?schedaSwitcherHTML():''}
    <div class="tabs-bar">
      ${P.map((p,i)=>{const wd=planWeekdays(P.length)[i];const wdTxt=wd!==undefined?` <span style="opacity:.65;font-size:11.5px">• ${CAL_DOW[wd]}</span>`:'';return `<button class="tab${i==DAY()?' on':''}" data-day="${i}">${esc(p.n)}${wdTxt} <span style="opacity:.65;font-size:13px">(${p.x.length})</span></button>`;}).join('')}
      <button class="tab tab-add" data-newday>+ Giorno</button>
    </div>

    <div class="day-head">
      <div class="day-title">
        <input type="text" value="${esc(d.n)}" data-rename="${DAY()}" aria-label="Nome giorno" title="Clicca per rinominare il giorno">
        ${(()=>{const wd=planWeekdays(P.length)[DAY()];if(wd===undefined)return '';const oggi=wd===((new Date().getDay()+6)%7);return `<span class="tg" style="margin:0;${oggi?'background:var(--acc);color:#12182B;font-weight:800':''}" title="Giorno della settimana assegnato automaticamente in base al numero di sessioni">📅 ${WEEKDAY_FULL[wd]}${oggi?' • OGGI':''}</span>`;})()}
        <span class="mu">${doneCount}/${d.x.length} completati</span>
      </div>
      <div class="day-actions">
        ${coachView?'':`<button class="btn" style="padding:7px 14px;font-size:13px" data-workout title="Segui la seduta serie per serie, a schermo intero">▶ Modalità Allenamento</button>`}
        <button class="btn" style="padding:7px 14px;font-size:13px" data-finishday title="${coachView?'Salva la scheda sul cliente':'Salva sessione nello storico e azzera spunte'}">${coachView?'💾 Salva sul cliente':'🏆 Concludi & Salva'}</button>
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
            /* v27: riepilogo compatto per la riga-elenco su telefono */
            const mobSum=`${(+r.s||3)} serie${r.r?' × '+esc(String(r.r)):''} • rec ${r.t||60}s`;
            return `<li class="it${r.done?' done':''}${prevLinked?' ss-linked':''}">
              <div class="th ph" data-open="${e.i}" data-srow="${k}" title="Vedi esecuzione e alternative"><img loading="lazy" src="${photoOf(e)}" alt="${esc(e.n)}" onerror="this.onerror=null;this.src=FORMA_MEDIA.generic"></div>
              <div class="nm">
                <b>${esc(e.n)}${r.ss?'<span class="ss-badge">🔗 Superset con succ.</span>':''}</b>
                <span class="mu">${e.m.map(m=>MN[m]).slice(0,3).join(', ')}</span>
                <span class="mob-sum">${mobSum}</span>
              </div>
              <div class="ac">
                <button class="chk${r.done?' on':''}" data-act="chk" data-r="${k}" title="Segna come completato">✓</button>
                ${k<d.x.length-1?`<button data-act="ss" data-r="${k}" title="Collega in Superset con esercizio successivo" style="${r.ss?'background:var(--acc);color:#12182B;border-color:var(--acc)':''}">🔗</button>`:''}
                <button data-act="up" data-r="${k}" title="Sposta su">▲</button>
                <button data-act="dn" data-r="${k}" title="Sposta giù">▼</button>
                <button data-act="del" data-r="${k}" title="Rimuovi esercizio">✕</button>
              </div>
              <button type="button" class="mob-exp" data-exp="${k}" aria-expanded="false" aria-label="Apri o chiudi i dettagli dell'esercizio" title="Apri o chiudi i dettagli (recupero, note, serie)">▾</button>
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
        ${!coachView&&st.history.length?`<div>
          <h4>Storico sessioni (${st.history.length})</h4>
          <div class="hist-list">
            ${st.history.slice(0,5).map(h=>`<div class="hist-item"><div><b>${esc(h.day)}</b><div class="mu" style="font-size:11px">${h.date}</div></div><b>${h.sets} serie • ${h.vol} kg</b></div>`).join('')}
          </div>
        </div>`:''}
        ${coachView?'':rmRegistryHTML()}
        ${coachView?'':`<div class="mn">
          <button class="btn full" data-copy>📋 Copia testo scheda</button>
          <button class="chip" data-print>🖨️ Stampa / PDF</button>
          <button class="chip" data-export>💾 Esporta JSON</button>
          <button class="chip" data-import>📂 Importa JSON</button>
          <button class="chip" data-reset style="color:var(--hl)">🗑 Svuota tutto</button>
        </div>`}
      </aside>
    </div>`;
}

const isIso=e=>['plank','hollow','lsit','frontlever','planche','handstand','superman'].includes(e.p)&&/hold|hang|sit|wall|plank|lever|verticale/i.test(e.n);

/* Generazione Scheda basata su PRINCIPI verificabili (v16, Sezione 4):
   - ingresso: livello, obiettivo, frequenza, attrezzatura, limitazioni, 1RM registrati;
   - struttura: multiarticolari in apertura, bilanciamento spinta/trazione,
     volume settimanale nelle finestre per obiettivo, recuperi coerenti;
   - progressione: finestre reps per obiettivo (GOAL_REPS) + doppia progressione;
   - Pro: periodizzazione a blocchi + deload (pannello fondamenti nella scheda). */
function gen(){
  if(coachView)return toast('Chiudi la vista cliente prima di generare la tua scheda');
  const eqOK = e => st.eq[e.e] && e.l <= st.maxLv && ailAll(e);
  const isCompound = e => e.m.length >= 2 && !['raise','curl','legext','legcurl','calf','crunch'].includes(e.p);
  const isPush = e => ['Petto','Spalle'].includes(e.g) || e.m.includes('pe') || e.m.includes('sp');
  const isPull = e => ['Schiena'].includes(e.g) || e.m.includes('sc') || e.m.includes('bi');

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
  /* Bilanciamento spinta/trazione: conta le scelte fatte nel giorno e, a parità
     di punteggio, preferisce la catena meno allenata (priorità ai multiarticolari
     nelle prime posizioni). Il volume settimanale resta entro le finestre VOL_TGT:
     serie per esercizio ridotte per Core e quando il gruppo accumula volume. */
  const weekPushPull={push:0,pull:0};
  st.plan = days.map(([n, sl]) => {
    const dayUsed = new Set(), x = [];
    const dayPushPull={push:0,pull:0};
    sl.forEach((s, slotIdx) => {
      const [g, m] = s.split(':');
      let pool = EX.filter(e => e.g == g && (!m || e.m.includes(m)) && eqOK(e) && !dayUsed.has(e.i));
      if(!pool.length) pool = EX.filter(e => e.g == g && eqOK(e) && !dayUsed.has(e.i));
      if(!pool.length){ skip++; return; }

      pool.sort((a, b) => {
        const score = e =>
          (globalUsed.has(e.i) ? 0 : 4) +                                 // varietà settimanale
          (slotIdx < 3 && isCompound(e) ? 3 : 0) +                        // basi in apertura
          (dayPushPull.push>dayPushPull.pull&&isPull(e)?1.5:0) +          // alterna spinta/trazione
          (dayPushPull.pull>dayPushPull.push&&isPush(e)?1.5:0) +
          (weekPushPull.push>weekPushPull.pull+2&&isPull(e)?1:0) +
          (weekPushPull.pull>weekPushPull.push+2&&isPush(e)?1:0) +
          Math.random() * 2.5;
        return score(b) - score(a);
      });

      const e = pool[0];
      dayUsed.add(e.i);
      globalUsed.add(e.i);
      if(isPush(e))weekPushPull.push++;
      if(isPull(e))weekPushPull.pull++;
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
  track('gen','scheda generata: '+GN[st.goal]+' • '+st.nd+' giorni • split '+sp);
  toast(skip ? 'Scheda generata! Alcuni slot adattati ai filtri attrezzi.' : 'Scheda bilanciata generata: basi in apertura, spinta/trazione bilanciate, volume nelle finestre obiettivo!');
}

function addEx(i,d){
  const G=GL[st.goal],e=EX[i],P=PLAN();
  if(!P.length)P.push({n:'Giorno 1',x:[]});
  if(d=='new'){P.push({n:'Giorno '+(P.length+1),x:[]});d=P.length-1}
  d=Math.min(+d,P.length-1);
  if(coachView)coachView.day=d;else st.day=d;
  P[d].x.push({i,s:G[0],r:isIso(e)?'30-45 s':G[1],t:G[2],w:'',nt:'',done:false});
  if(!coachView)track('addEx',e.n);
  save();plan();toast(e.n+' aggiunto a '+P[d].n);
}

/* Modale Dettaglio Esercizio.
   v16: card/lista = solo immagine 0 (posizione iniziale); qui si mostra anche
   l'immagine 1 (contrazione) con etichette esplicative. Contenuti tecnici
   (esecuzione passo-passo, consigli, errori) SOLO per gli utenti Pro:
   nel piano Base restano bloccati con invito all'upgrade. */
function openModal(i){
  const e=EX[i],P=PLAN(),isFav=st.favs.includes(i);
  track('openEx',e.n);
  st.recent=st.recent||[];
  st.recent=[i,...st.recent.filter(x=>x!==i)].slice(0,8);
  const itHint=itName(e.n);
  /* v30: descrizione in ITALIANO (d_it, generata dal dizionario fitness) con
     fallback al testo originale inglese per gli esercizi non tradotti */
  const descIT=(typeof e.d_it==='string'&&e.d_it&&e.d_it!==e.d)?e.d_it:e.d;
  const p1=photo1Of(e);
  const photoHtml=p1
    ? `<div class="photo-duo">
        <figure><img src="${photoOf(e)}" alt="${esc(e.n)} posizione iniziale" onerror="this.onerror=null;this.src=FORMA_MEDIA.generic"><figcaption>◐ Posizione iniziale (0)</figcaption></figure>
        <figure><img src="${p1}" alt="${esc(e.n)} contrazione" onerror="this.onerror=null;this.src=FORMA_MEDIA.generic"><figcaption>◑ Contrazione (1)</figcaption></figure>
      </div>`
    : `<figure class="photo-single"><img src="${photoOf(e)}" alt="${esc(e.n)}" onerror="this.onerror=null;this.src=FORMA_MEDIA.generic"><figcaption>Posizione iniziale (0)</figcaption></figure>`;
  const proBlock=(lbl,txt)=>isPro()
    ? `<h4>${lbl}</h4><p>${txt}</p>`
    : `<div class="pro-lockbox">🔒 <b>${lbl}</b> — contenuto riservato al <b>Sistema METRA PRO</b>: attiva il piano Pro per sbloccare esecuzione dettagliata, consigli tecnici ed errori comuni su tutti gli esercizi.
        <div style="margin-top:8px"><button class="btn" data-pro-open style="padding:7px 14px;font-size:13px">⭐ Sblocca con PRO</button></div></div>`;
  const srcTag=e.src==='free-exercise-db'?'<span class="src-tag" title="Free Exercise DB (yuhonas) — The Unlicense">📚 Free Exercise DB</span>':(e.custom?'<span class="src-tag">✨ creato con AI</span>':'');
  $('#dc').innerHTML=`
    <button class="x" data-close aria-label="Chiudi">✕</button>
    <div class="dg">
      <div>
        ${photoHtml}
        <a class="btn o vid" href="${FORMA_MEDIA.videoUrl(e.n)}" target="_blank" rel="noopener" title="Cerca il video di esecuzione su YouTube">▶ Guarda il video su YouTube</a>
      </div>
      <div>
        <div style="display:flex;align-items:center;gap:10px;padding-right:36px;flex-wrap:wrap">
          <h2>${esc(e.n)}</h2>${srcTag}
          <button class="chip${isFav?' fav-on':''}" data-favm="${i}">${isFav?'♥ Salvato':'♡ Preferito'}</button>
        </div>
        <p class="mu" style="margin:6px 0 4px">${LV[e.l]} • ${EQ[e.e]} • Gruppo: <b>${e.g}</b>${e.cat?` • <b>${esc(e.cat)}</b>`:''}</p>
        ${itHint&&itHint.toLowerCase()!==e.n.toLowerCase()?`<p class="mu" style="margin:0 0 12px;font-size:12.5px" title="Traduzione indicativa dei termini del nome">🇮🇹 Suggerimento: <b>${esc(itHint)}</b></p>`:''}
        <div>${e.m.map((m,k)=>`<span class="tg${k?'':' p'}">${MN[m]}</span>`).join('')}</div>
        <div style="margin-top:10px"><button class="chip" id="alt-btn" title="Esercizi che allenano gli stessi muscoli con le TUE attrezzature">🔄 Mostra alternative per muscolo e attrezzatura</button><div id="alt-wrap" style="margin-top:8px"></div></div>
        ${descIT?proBlock('Come si esegue',descIT):''}
        ${e.t?proBlock('Consiglio del coach',e.t):''}
        ${e.r?proBlock('Errore comune da evitare',e.r):''}
        <div class="adr">
          <select id="ds" aria-label="Seleziona giorno">
            ${P.map((p,k)=>`<option value="${k}"${k==DAY()?' selected':''}>${p.n}</option>`).join('')}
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
/* v25 — CAMPI UNIFICATI: peso, età, altezza e sesso compaiono in PIÙ sezioni
   (calcolatore calorie Sez.4, acqua Sez.5, planner dieta). Sono UNA SOLA fonte
   di verità: modifichi il valore in qualunque sezione → si aggiorna ovunque,
   si salva sul profilo e ricalcola calorie/acqua/dieta. La pesata registrata
   nell'Area Personale aggiorna gli stessi campi. */
const BODY_FIELD_IDS={w:['cal-w','wat-w','d-w'],age:['cal-age','d-age'],h:['cal-h','d-h'],sex:['cal-sex','d-sex']};
function setBodyField(field,val,skipId){
  (BODY_FIELD_IDS[field]||[]).forEach(id=>{
    const el=$('#'+id);
    if(el&&id!==skipId)el.value=val;
  });
  const stored=field==='sex'?val:(+val||0);
  if(currentUser){
    st.bodyProfile=Object.assign(st.bodyProfile||defaultState().bodyProfile,{[field]:stored});
    DIET_STATE[field]=stored;
    st.dietPrefs=Object.assign(st.dietPrefs||{...DIET_STATE},{[field]:stored});
  }
  try{calcCalories();}catch(e){}
  try{calcWater();}catch(e){}
  try{computeDietCalories();}catch(e){}
  try{persistPersonalDietPrefs();}catch(e){}
  save();
  /* i grammi delle ricette dipendono dai macro → aggiorna il piano aperto */
  if(field==='w'&&st.dietPlan&&Array.isArray(st.dietPlan.meals)&&st.dietPlan.meals.length){
    try{renderDietPlan(st.dietPlan.meals);}catch(e){}
  }
}
function bindBodyFields(){
  Object.entries(BODY_FIELD_IDS).forEach(([field,ids])=>ids.forEach(id=>{
    $('#'+id)?.addEventListener('input',ev=>setBodyField(field,ev.target.value,id));
  }));
}
bindBodyFields();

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
  if(currentUser){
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
  if(currentUser){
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
  if(currentUser){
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
  if(currentUser){ st.bodyProfile = Object.assign(st.bodyProfile || {}, { rmW: +$('#rm-w').value || 60 }); save(); }
});
$('#rm-r').addEventListener('input',()=>{
  calc1RM();
  if(currentUser){ st.bodyProfile = Object.assign(st.bodyProfile || {}, { rmR: +$('#rm-r').value || 8 }); save(); }
});
calc1RM();

/* Timer Recupero: beep finale + countdown sonoro sulle ultime 3 secondi */
let timerInt=null,timerSec=0;
function startTimer(sec){
  timerSec=Math.max(5,+sec||60);
  clearInterval(timerInt);
  $('#timer-box').classList.add('on');
  renderTimer();
  speak('Recupero di '+timerSec+' secondi');
  timerInt=setInterval(()=>{
    timerSec--;
    if(timerSec<=0){
      clearInterval(timerInt);
      $('#timer-val').textContent='00:00';
      playBeep();
      speak('Via! Prossima serie');
      toast('⏱ Recupero terminato! Pronto per la prossima serie.');
      setTimeout(()=>$('#timer-box').classList.remove('on'),3500);
    }else{
      if(timerSec<=3){FX.count();speak(String(timerSec));}
      renderTimer();
    }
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
      const nt=r.nt?` (${esc(r.nt)})`:''; /* v24 XSS: nota utente sempre escapata */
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
  /* v17 fix (12.8): regex coprenti anche i NOMI INGLESE del Free Exercise DB */
  gk:{label:'🦵 Ginocchia protette', re:/jump|salto|pistol|shrimp|squat|affondo|lunge|burpee|wall ball|thruster|clean|snatch|step[- ]?up|sissy|wall sit|frog|rebound|skater|lateral bound|leg extension|legext|box jump|knee/i},
  sc:{label:'🔥 Schiena protetta', re:/deadlift|stacco|rematore|bent|barbell row|dumbbell row|inverted row|seated row|cable row|t-bar|pendlay|good morning|swing|snatch|clean|hyperext|back extension|superman|rack pull|pull through/i},
  sp:{label:'💪 Spalle protette', re:/press|spinta militare|military|dips?\b|handstand|push|planche|muscle|snatch|thruster|overhead|shoulder|flag|pike|front lever|arnold|delt|behind neck/i},
  po:{label:'✋ Polsi protetti', re:/polso|wrist|push[- ]?ups?\b|flession|dips?\b|planche|handstand|muscle|human flag|l-sit|crow|arm balance|cartwheel|hand walk/i}
};
function ailAll(e){
  if(!st.ail)return true;
  for(const k in st.ail){ if(st.ail[k]&&AIL[k]&&AIL[k].re.test(e.n))return false; }
  return true;
}
/* Foto: Free Exercise DB e custom usano la loro foto (0 = posizione iniziale);
   senza foto (o esercizio custom senza immagine) si usa il segnaposto. */
function photoOf(e){
  if(e && e.photo)return e.photo;
  return FORMA_MEDIA.generic;
}
/* Seconda foto (1 = contrazione): solo esercizi con doppia immagine (Free Exercise DB) */
function photo1Of(e){
  return (e && e.photo1)?e.photo1:'';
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
  if(coachView)return toast('Chiudi la vista cliente prima');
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
      /* v20 fix (immagini AI rotte): Wikimedia restituisce 404 quando si
         chiede un'anteprima (thumb) più GRANDE dell'originale. Se l'immagine
         è già ≤960px di larghezza si usa l'originale, mai il thumb. */
      if(best.width<=960)return best.url;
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
  else if(x=g('[data-exam-start]')){
    const id=x.dataset.examStart;
    const m=((window.FORMA_CORSO||{}).moduli||[]).find(mm=>mm.id===id); if(!m)return;
    const lockTxt=courseLockInfo(id);
    if(lockTxt)return toast('⛔ Test bloccato: attendi il cooldown di 2 ore.');
    const qs=buildExam(m);
    window._exams[id]=qs;
    const area=$('#qarea-'+id); if(!area)return;
    area.innerHTML=qs.map((q,qi)=>`<div class="q"><p><b>${qi+1}.</b> ${esc(q.q)}</p>${q.opts.map((o,oi)=>`<label class="q-opt"><input type="radio" name="qz-${id}-${qi}" value="${oi}"><span>${esc(o)}</span></label>`).join('')}</div>`).join('')+
      `<div class="q-res mu"></div><button class="btn" data-exam-check="${id}">Verifica e registra l'esito</button> <button class="chip" data-exam-abort="${id}" title="Chiude il test senza registrare nulla">🚪 Chiudi il test (non salva)</button>`;
    /* v17: MODALITÀ ESAME — teoria nascosta, tutti gli altri moduli chiusi,
       apertura moduli bloccata, selezione testo disabilitata */
    window._examActive=id;
    document.querySelectorAll('.corso-mod').forEach(d=>{if(d.dataset.mod!==id)d.open=false;});
    document.querySelectorAll('[data-teoria]').forEach(t=>t.style.display='none');
    document.body.classList.add('exam-mode');
    area.scrollIntoView({behavior:'smooth',block:'center'});
    track('testCorso','sessione di test avviata: '+m.t);
  }
  else if(x=g('[data-exam-abort]')){
    const id=x.dataset.examAbort;
    window._examActive=null;
    document.body.classList.remove('exam-mode');
    document.querySelectorAll('[data-teoria]').forEach(t=>t.style.display='');
    delete window._exams[id];
    renderCourse();
    toast('🚪 Test chiuso senza esito: la teoria è tornata disponibile.');
  }
  else if(x=g('[data-exam-check]')){
    const id=x.dataset.examCheck;
    const m=((window.FORMA_CORSO||{}).moduli||[]).find(mm=>mm.id===id); if(!m)return;
    const qs=window._exams[id]; if(!qs)return toast('Avvia prima la sessione di test');
    const box=x.closest('[data-quiz]');
    let ok=0;
    qs.forEach((q,qi)=>{
      const sel=box.querySelector('input[name="qz-'+id+'-'+qi+'"]:checked');
      if(sel&&+sel.value===q.ok)ok++;
    });
    const res=box.querySelector('.q-res');
    const need=Math.ceil(qs.length*0.7);
    st.corso=st.corso||{};
    const s=st.corso[id]=st.corso[id]||{attempts:0};
    window._examActive=null;
    document.body.classList.remove('exam-mode');
    document.querySelectorAll('[data-teoria]').forEach(t=>t.style.display='');
    if(ok>=need){
      s.done=true;s.score=ok;s.date=todayStr();s.attempts=0;s.lockUntil=0;
      res.innerHTML='✅ <b>'+ok+'/'+qs.length+'</b> — test di sbarramento superato! Modulo successivo sbloccato.';
      track('testCorso','superato: '+m.t+' ('+ok+'/'+qs.length+')');
      save();renderCourse();
      toast('📚 Modulo completato: '+m.t);
    }else{
      s.attempts=(s.attempts||0)+1;
      s.done=false;
      track('testCorso','fallito ('+s.attempts+'/2): '+m.t);
      if(s.attempts>=2){
        s.attempts=0;
        s.lockUntil=Date.now()+2*60*60*1000; // cooldown di 2 ore
        res.innerHTML='⛔ <b>'+ok+'/'+qs.length+'</b> — secondo fallimento: devi <b>rivedere il modulo dall\'inizio</b> e potrai riprovare solo dopo <b>2 ore</b> (dalle '+new Date(s.lockUntil).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})+').';
        toast('⛔ Test bloccato per 2 ore: rivedi il modulo dall\'inizio.');
      }else{
        res.innerHTML='❌ <b>'+ok+'/'+qs.length+'</b> — non sufficiente (servono '+need+'). Rimane <b>1 tentativo</b> in questo ciclo: riprova con una NUOVA sessione variabile.';
        toast('❌ Test non superato ('+ok+'/'+qs.length+'): un tentativo rimasto.');
      }
      save();renderCourse();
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
  else if(g('#gen-empty')){if(coachView)return toast('Chiudi la vista cliente prima');st.plan=[{n:'Giorno 1',x:[]}];st.day=0;save();plan();$('#scheda').scrollIntoView();toast('Scheda vuota creata')}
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
  else if(g('#alt-btn')){renderAlternatives(swapCtx?swapCtx.oldIdx:(()=>{const h2=document.querySelector('#dc h2');return EX.findIndex(e=>h2&&e.n===h2.textContent);})())}
  else if(x=g('[data-swap]')){if(swapCtx)swapEx(swapCtx.day,swapCtx.row,+x.dataset.swap);else toast('Apri prima la scheda per sostituire')}
  else if(x=g('[data-addd-x]')){const d=$('#ds')?$('#ds').value:0;addEx(+x.dataset.adddX,d);$('#dlg').close()}
  else if(g('[data-pet-check]')){petTickManual();renderDash();toast('✅ Cura registrata: '+((st.pet&&st.pet.nome)||'il tuo animale')+' ringrazia!')}
  /* v25: pannello mascotte dalla card dashboard (il pallino laterale ha il
     suo listener dedicato montato in mountPetBubble) */
  else if(g('[data-pet-open]')){openPetDialog();}
  else if(x=g('[data-pet-adopt]')){
    const k=+x.dataset.petAdopt,sp=PET_SPECIE[k];
    if(!sp)return;
    st.pet={specie:k,idx:k,nome:sp.n,e:sp.e,dog:!!sp.dog,gone:false,goneSince:'',freshFrom:todayStr(),bestStreak:0,sbloccati:1};
    save();renderPetBubble();
    if(typeof renderDash==='function'&&$('#dash-wrap'))renderDash();
    openPetDialog();
    toast('🎉 '+sp.e+' '+sp.n+' si è unito a te: prenditi cura di lui/lei ogni giorno!');
    track('pet','adottato '+sp.n);
  }
  else if(g('[data-pet-care]')){petTickManual();renderDash();openPetDialog();}
  else if(g('[data-pet-rename]')){
    const p=petNormalize();if(!p)return;
    const nn=prompt('Come si chiama il tuo animale?',p.nome||'');
    if(nn&&nn.trim()){p.nome=nn.trim().slice(0,24);save();renderPetBubble();openPetDialog();toast('✏️ Ora si chiama '+p.nome);}
  }
  else if(g('[data-goto-scheda]')){$('#scheda').scrollIntoView({behavior:'smooth'});}
  else if(g('#vol-goal-save')){const v=+$('#vol-goal').value;if(v>=1000){st.volGoal=v;save();renderDash();toast('🎯 Obiettivo volume salvato: '+v.toLocaleString('it-IT')+' kg/settimana')}else toast('Obiettivo minimo: 1.000 kg')}
  else if(x=g('[data-close]')||ev.target.id=='dlg'){
    /* v17 fix: chiude il DIALOG in cui si trova il pulsante (sub-dlg, notif-dlg, dlg) */
    const host=x?x.closest('dialog'):null;
    if(host&&host.open)host.close();
    else{const openD=document.querySelector('dialog[open]');(openD||$('#dlg')).close();}
  }
  else if(x=g('[data-day]')){if(coachView)coachView.day=+x.dataset.day;else st.day=+x.dataset.day;plan()}
  else if(g('[data-newday]')){const P=PLAN();P.push({n:'Giorno '+(P.length+1),x:[]});if(coachView)coachView.day=P.length-1;else st.day=P.length-1;save();plan()}
  else if(g('[data-dupday]')){
    const P=PLAN(),cur=P[DAY()];
    P.push({n:cur.n+' (Copia)',x:JSON.parse(JSON.stringify(cur.x))});
    if(coachView)coachView.day=P.length-1;else st.day=P.length-1;save();plan();toast('Giorno duplicato');
  }
  else if(g('[data-cleardone]')){PLAN()[DAY()].x.forEach(r=>r.done=false);save();plan();toast('Spunte azzerate')}
  else if(g('[data-delday]')){
    const P=PLAN();
    if(P.length<=1)return;
    P.splice(DAY(),1);if(coachView)coachView.day=Math.max(0,coachView.day-1);else st.day=Math.max(0,st.day-1);save();plan();toast('Giorno eliminato');
  }
  else if(g('[data-finishday]')||g('[data-coach-save]')){
    if(coachView){ saveClientScheda(false); return; }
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
    sessionClear(); /* v24: allenamento salvato → sessione completata */
    petCareCheck(); /* v25: il giorno di allenamento conta come cura (e valuta fuga/ritorno) */
    track('completamento',cur.n+' • '+sets+' serie • '+vol+' kg');
    save(); plan(); toast('🏆 Allenamento salvato!' + (newPR?` ${newPR} nuovo/i record massimali registrati 🎉`:' Ottimo lavoro.'));
  }
  else if(x=g('[data-timer]')){startTimer(+x.dataset.timer)}
  else if(x=g('[data-act]')){
    const a=PLAN()[DAY()].x,k=+x.dataset.r,m=x.dataset.act;
    if(m=='del'){if(!coachView)track('schedaMod','rimosso '+((EX[a[k]]||{}).n||''));a.splice(k,1);}
    else if(m=='chk'){a[k].done=!a[k].done;markSessionActive();petCareCheck();}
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
    const k=+x.dataset.irmsave, li=x.closest('li.it'), r=PLAN()[DAY()].x[k];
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
    const k=+x.dataset.applysets,r=PLAN()[DAY()].x[k],sug=suggestSets(r,k);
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
  else if(g('[data-reset]')){if(coachView)return toast('Chiudi la vista cliente prima');st.plan=[];st.day=0;save();plan();toast('Scheda svuotata')}
  else if(x=g('[data-open]')){swapCtx=(x.dataset.srow!==undefined&&!coachView)?{day:DAY(),row:+x.dataset.srow,oldIdx:+x.dataset.open}:null;openModal(+x.dataset.open)}
  else if(x=g('.card')){openModal(+x.dataset.i)}
});

document.addEventListener('change',ev=>{
  let x;
  if(x=ev.target.closest('[data-fsw]')||ev.target.closest('[data-fsr]')){
    const r=PLAN()[DAY()].x[+x.dataset.r];
    r.sets=r.sets||[];
    const j=+x.dataset.sj;
    r.sets[j]=r.sets[j]||{};
    r.sets[j][x.dataset.fsw?'w':'reps']=x.value;
    save();
  }
  else if(x=ev.target.closest('[data-f]')){
    const r=PLAN()[DAY()].x[+x.dataset.r],f=x.dataset.f;
    r[f]=(f=='r'||f=='nt')?x.value:(f=='w'?x.value:Math.max(0,+x.value||0));
    if(f=='s'){r.sets=(r.sets||[]).slice(0,+r[f]);while(r.sets.length<+r[f])r.sets.push({})}
    if(!coachView&&f=='nt')track('schedaMod','note su '+((EX[r.i]||{}).n||''));
    save();plan();
  }else if(x=ev.target.closest('[data-rename]')){
    const idx=+x.dataset.rename;
    if(x.value.trim())PLAN()[idx].n=x.value.trim();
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
renderChatSessions();
renderRolePanels();
/* PWA: service worker (solo https) per l'installazione e l'uso offline */
if('serviceWorker' in navigator && /^https/.test(location.protocol)){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
const HERO = EX.reduce((acc, e, idx) => {
  if (/muscle-?up|front lever|handstand|tuck planche|l-?sit|human flag|pistol squat|dragon flag/i.test(e.n)) acc.push(idx);
  return acc;
}, []);
if (!HERO.length) HERO.push(0, 100, 200, 300);

(function initHeroPhoto(){
  const h=$('#hf'), c=$('#hc');
  if(!h) return;
  let idx=0;
  const show=()=>{
    const e=EX[HERO[idx % HERO.length]]; idx++;
    h.innerHTML=`<img src="${photoOf(e)}" alt="${esc(e.n)}" onerror="this.onerror=null;this.src=FORMA_MEDIA.generic">`;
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
  /* Le REGOLE della chat vivono qui, nel primo messaggio sempre visibile
     in cima alla conversazione (nessuna fascia dedicata nell'interfaccia). */
  const regole=`\n\n──────────\n⚠️ <b>Regole della chat</b>\n• Ogni messaggio è salvato con <b>data e ora</b>.\n• Al <b>logout</b> la conversazione si azzera e finisce nello storico laterale, <b>eliminato automaticamente dopo 30 giorni</b> (puoi cancellarlo subito dal pannello "Storico conversazioni").\n• L'AI può proporre modifiche a scheda e profilo: vengono applicate <b>SOLO</b> con il pulsante <b>✅ Applica ora</b>, dopo la tua conferma esplicita.`;
  if(!isPro()){
    return `<div class="msg bot">Ciao! Sono l'assistente di base di FORMA. Posso fornirti risposte fisse e informazioni molto generiche su esercizi, progressioni e calcolatori.\n\n⭐ Con il <b>Sistema METRA PRO</b> sblocchi Gemini avanzato: analisi personalizzate, azioni dirette su scheda e profilo, progressioni su misura. Inserisci il codice PRO ricevuto (pulsante ⭐ in alto) per sbloccare tutto.${regole}</div>`;
  }
  if(!st.geminiKey || !st.geminiKey.trim()){
    return `<div class="msg bot">Bentornato <b>${esc(currentUser)}</b>! Al momento stai usando l'assistente di base con informazioni generiche.\n\n⚙️ Per informazioni avanzate e azioni dirette sulla scheda, clicca su "Registra API Gemini" qui in alto.${regole}</div>`;
  }
  return `<div class="msg bot">Bentornato <b>${esc(currentUser)}</b>! La tua API Gemini personale è attiva. Posso analizzare la scheda e <b>proporre modifiche applicabili con un clic</b> (es. "crea un giorno di allenamento per chiudere il primo muscle up").${regole}</div>`;
}

function renderChatHistory(){
  const box = $('#ai-msgs');
  if(!box) return;
  const welcome = getAiWelcomeHtml();
  if(!st.chatHistory.length){
    box.innerHTML = welcome;
    return;
  }
  box.innerHTML = welcome + st.chatHistory.map(m => `<div class="msg ${m.who}">${esc(m.text)}${m.ts?`<span class="msg-time">🕐 ${new Date(m.ts).toLocaleString('it-IT')}</span>`:''}</div>`).join('');
  box.scrollTop = box.scrollHeight;
}

function addChatMsg(text, who, persist = true){
  const box = $('#ai-msgs');
  const div = document.createElement('div');
  div.className = 'msg ' + who;
  const ts=Date.now();
  div.textContent = text;
  const timeEl=document.createElement('span');
  timeEl.className='msg-time';
  timeEl.textContent='🕐 '+new Date(ts).toLocaleString('it-IT');
  div.appendChild(timeEl);
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  if(persist){
    st.chatHistory.push({who, text, ts});
    save();
  }
  return div;
}

/* Proposta di azione dell'AI sulla scheda/profilo: applicata SOLO dopo conferma */
function renderAiProposal(azioni){
  const box=$('#ai-msgs'); if(!box)return;
  window._aiProposals=window._aiProposals||[];
  const idx=window._aiProposals.length;
  window._aiProposals.push(azioni);
  const lbl={aggiungi_giorno:'➕ Creare un nuovo giorno di allenamento',aggiungi_esercizi:'➕ Aggiungere esercizi a un giorno',modifica_profilo:'⚙️ Modificare il tuo profilo/obiettivo'}[azioni[0]&&azioni[0].tipo]||'⚙️ Modifica strutturata';
  const div=document.createElement('div');
  div.className='ai-proposal msg';
  div.innerHTML=`<b>🤖 Proposta AI — ${lbl}</b>
    <ul>${azioni.map(a=>`<li>${describeAiAction(a)}</li>`).join('')}</ul>
    <div class="mn" style="grid-template-columns:1fr 1fr">
      <button class="btn" style="padding:8px 12px;font-size:13px;justify-content:center" data-aiapply="${idx}">✅ Applica ora</button>
      <button class="chip" style="justify-content:center" data-aiignore="${idx}">✕ Ignora</button>
    </div>`;
  box.appendChild(div);
  box.scrollTop=box.scrollHeight;
}
function describeAiAction(a){
  if(a.tipo==='aggiungi_giorno')return `Giorno "<b>${esc(a.nome||'Nuovo giorno')}</b>" con ${(a.esercizi||[]).length} esercizi`;
  if(a.tipo==='aggiungi_esercizi')return `Aggiungere ${(a.esercizi||[]).length} esercizi al giorno #${+a.giorno+1||1}`;
  if(a.tipo==='modifica_profilo')return `Obiettivo: ${GN[a.obiettivo]?GN[a.obiettivo]:(a.obiettivo||'—')}${a.giorni?` • ${a.giorni} giorni/sett`:''}${a.livello?` • livello ${a.livello}`:''}${a.note?` — ${esc(a.note)}`:''}`;
  return esc(a.tipo||'azione');
}
function applyAiAction(idx){
  const azioni=(window._aiProposals||[])[idx]; if(!azioni)return;
  const recap=azioni.map(describeAiAction).join('; ');
  if(!confirm('Applicare le modifiche proposte dall\'AI alla tua scheda/profilo?\n\n'+recap.replace(/<[^>]+>/g,'')))return;
  let applied=0, skipped=[];
  azioni.forEach(a=>{
    if(a.tipo==='aggiungi_giorno'){
      const gg=(a.esercizi||[]).map(x=>resolveAiExercise(x)).filter(Boolean);
      if(!gg.length){skipped.push('nessun esercizio riconosciuto per il giorno');return;}
      st.plan.push({n:String(a.nome||'Giorno AI').slice(0,40),x:gg.map(x=>({i:x.i,s:Math.min(12,Math.max(1,+x.serie||3)),r:String(x.reps||GOAL_REPS[st.goal].lo+'-'+GOAL_REPS[st.goal].hi),t:Math.min(300,Math.max(15,+x.recupero||GL[st.goal][2])),w:'',nt:x.note?String(x.note).slice(0,60):'',done:false,ss:false}))});
      st.day=st.plan.length-1; applied++;
    }else if(a.tipo==='aggiungi_esercizi'){
      const gi=Math.min(st.plan.length-1,Math.max(0,(+a.giorno||1)-1));
      if(!st.plan.length){skipped.push('scheda vuota: crea prima un giorno');return;}
      const gg=(a.esercizi||[]).map(x=>resolveAiExercise(x)).filter(Boolean);
      gg.forEach(x=>st.plan[gi].x.push({i:x.i,s:Math.min(12,Math.max(1,+x.serie||3)),r:String(x.reps||GOAL_REPS[st.goal].lo+'-'+GOAL_REPS[st.goal].hi),t:Math.min(300,Math.max(15,+x.recupero||GL[st.goal][2])),w:'',nt:x.note?String(x.note).slice(0,60):'',done:false,ss:false}));
      if(gg.length)applied++;else skipped.push('nessun esercizio riconosciuto');
    }else if(a.tipo==='modifica_profilo'){
      if(a.obiettivo&&GN[a.obiettivo])st.goal=a.obiettivo;
      if(a.giorni&&+a.giorni>=2&&+a.giorni<=6)st.nd=Math.min(6,Math.max(2,+a.giorni));
      if(a.livello&&+a.livello>=1&&+a.livello<=3)st.maxLv=Math.min(3,Math.max(1,+a.livello));
      applied++;
    }
  });
  save();cfg();plan();
  toast(applied?('✅ Modifiche AI applicate ('+applied+')'+(skipped.length?' • '+skipped.length+' ignorate':'')):'⚠️ Nessuna modifica applicata: esercizi non riconosciuti');
}
/* Termini italiani comuni -> parole inglesi presenti nei nomi del Free Exercise DB
   (i più lunghi vanno prima: "panca piana" prima di "panca") */
const IT_EN_HINTS=[
  [/panca piana( con bilanciere)?/gi,'bench press'],
  [/a corpo libero|corpo libero/gi,'bodyweight'],
  [/spinte? militar[ei]/gi,'press'],[/spinte?\b( sopra la testa| overhead)?/gi,'press'],
  [/stacco( rumeno| terrestre)?/gi,'deadlift'],
  [/flessioni (delle )?braccia|flessioni/gi,'push up'],
  [/trazioni (alla sbarra|avvolte )?/gi,'pull up'],
  [/rematore/gi,'row'],[/affondi/gi,'lunge'],[/squat/gi,'squat'],
  [/bilanciere/gi,'barbell'],[/manubri\b|manubrio/gi,'dumbbell'],
  [/cavi\b/gi,'cable'],[/polpacci/gi,'calf'],[/addominali/gi,'crunch'],
  [/glutei|ponte glutei/gi,'bridge'],[/lat machine|lat\b/gi,'pulldown'],
  [/panca\b/gi,'bench'],[/dip\b/gi,'dip'],[/curl/gi,'curl'],[/plank/gi,'plank']
];
/* Risolve il nome di un esercizio proposto dall'AI su un esercizio reale della
   libreria (nomi in INGLESE). Ordine: nome esatto -> ricerca generica ->
   sinonimi IT→EN -> confronto a parole intere con punteggio. */
function resolveAiExercise(x){
  if(!x)return null;
  let name=String(x.esercizio||x.nome||'').trim();
  if(!name)return null;
  const nq=normExName(name);
  let e=EX.find(en=>normExName(en.n)===nq)||findBestExercise(name);
  if(!e){
    const hinted=IT_EN_HINTS.reduce((n,[re,rep])=>n.replace(re,rep),name);
    const toks=[...new Set(normExName(hinted).split(' ').filter(w=>w&&w.length>=2))];
    const wordSets=EX.map(en=>normExName(en.n).split(' '));
    const useful=toks.filter(t=>wordSets.some(w=>w.includes(t)));
    if(useful.length){
      let best=null,bestSc=0,bestLen=1e9;
      EX.forEach((en,idx)=>{
        const words=wordSets[idx];
        let hits=0;
        useful.forEach(t=>{ if(words.includes(t))hits++; });
        if(hits<Math.max(1,Math.ceil(useful.length/2)))return;
        const sc=hits*10-words.length;
        if(sc>bestSc||(sc===bestSc&&en.n.length<bestLen)){bestSc=sc;bestLen=en.n.length;best=en;}
      });
      e=best;
    }
  }
  if(!e)return null;
  return {i:e.i,serie:x.serie,reps:x.reps,recupero:x.recupero,note:x.note||x.progressione};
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
  const tokens = [...new Set(q.split(/\s+/).filter(w => w.length > 2 && !['con','alla','alle','per','del','gli','una','che','come','faccio'].includes(w)))];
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
Profilo Utente (${currentUser}): Obiettivo=${GN[st.goal]}, Livello=${LV[st.maxLv]}, Target Calorico=${$('#cal-target').textContent}, Macro=${$('#macro-leg').innerText.replace(/\n/g, ' ')}, Acqua=${$('#wat-tot').textContent}, Ultime pesate=[${weightsSummary}], Giorni scheda=${st.plan.length}, Scheda attuale=[${planSummary}].
IMPORTANTE — azioni strutturate: se la richiesta dell'utente implica una MODIFICA CONCRETA alla scheda o al profilo (es. "crea un giorno di allenamento con progressione per chiudere il primo muscle up", "aggiungi 2 esercizi per le spalle al giorno 1", "portami su 4 giorni a settimana"), rispondi normalmente E alla fine aggiungi una riga esattamente:
###AZIONI### [{"tipo":"aggiungi_giorno","nome":"nome giorno","esercizi":[{"esercizio":"nome esercizio della libreria","serie":3,"reps":"6-8","recupero":120,"progressione":"nota"}]}]
Tipi supportati: aggiungi_giorno (nome, esercizi[]), aggiungi_esercizi (giorno: numero 1-based, esercizi[]), modifica_profilo (obiettivo: massa|forza|definizione|salute|resistenza|crossfit, giorni: 2-6, livello: 1-3, note).
La libreria usa i NOMI IN INGLESE del Free Exercise DB: nel campo "esercizio" scrivi il nome esatto inglese (es. "Muscle Up", "Pull-ups", "Push-ups", "Barbell Bench Press", "Chin-Up", "Dips", "Pistol Squat"). Il JSON sarà proposto all'utente con conferma esplicita prima di qualsiasi modifica.`;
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
    /* Azioni strutturate: se Gemini ha incluso ###AZIONI###, separa la risposta
       testuale dalla proposta e mostra i pulsanti Applica/Ignora (Sezione 6). */
    let actions=null;
    const mk=reply.indexOf('###AZIONI###');
    if(mk>-1){
      const head=reply.slice(0,mk).trim();
      const tail=reply.slice(mk+11).trim();
      const a=tail.indexOf('['),b=tail.lastIndexOf(']');
      if(a>-1&&b>a){try{actions=JSON.parse(tail.slice(a,b+1));}catch(e){}}
      thinkingMsg.textContent=head||reply;
      st.chatHistory.push({who:'bot',text:(head||reply).slice(0,1200),ts:Date.now()});
      save();
      if(Array.isArray(actions)&&actions.length){
        renderChatHistory();            // prima allinea i messaggi con timestamp
        renderAiProposal(actions);      // poi APPENDE la card con i pulsanti (non viene più cancellata)
        addChatMsg('🤖 Ti ho preparato '+actions.length+' proposta: premi "✅ Applica ora" per confermarla, oppure Ignora.','bot');
      }
    }else{
      thinkingMsg.textContent = reply;
      st.chatHistory.push({who:'bot', text:reply, ts:Date.now()});
      save();
    }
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
  window._aiProposals = [];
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
    /* v25: campo unificato — aggiorna peso in calorie/acqua/dieta, salva e
       ricalcola tutto con una sola chiamata */
    setBodyField('w', entry.w);
    DIET_STATE.w = entry.w;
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
  st.lastExport=new Date().toISOString();
  save();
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
    pro:st.pro||{active:false,code:'',date:'',expires:''}, corso:st.corso||{}, wGoal:st.wGoal||3,
    coachTemplates:Array.isArray(st.coachTemplates)?st.coachTemplates:[],
    recent:(st.recent||[]).slice(0,10), sort:st.sort||'rel',
    bodyTarget:st.bodyTarget||null, quizStreak:st.quizStreak||null,
    lastExport:st.lastExport||'', storeWait:!!st.storeWait,
    schede:Array.isArray(st.schede)?st.schede:[], schedaCur:st.schedaCur||'',
    role:st.role||'individuale', onboarded:!!st.onboarded, roleConfirmed:!!st.roleConfirmed, migratedV17:!!st.migratedV17,
    verification:(()=>{const v=Object.assign({},st.verification||{done:false,hash:'',exp:0,attempts:0});delete v.localCode;return v;})(),
    consenso:st.consenso||{accessi:false,azioni:false,chat:false},
    telemetry:(st.telemetry||[]).slice(-TELEMETRY_MAX), chatSessions:(st.chatSessions||[]).slice(0,10),
    linkCode:st.linkCode||'', clients:Array.isArray(st.clients)?st.clients:[],
    proRequests:Array.isArray(st.proRequests)?st.proRequests:[], proAudit:Array.isArray(st.proAudit)?st.proAudit:[],
    audioFx:st.audioFx!==false,
    /* v25: mascotte + cura + obiettivo volume (prima non persistevano!) */
    pet:st.pet||null, petCheck:st.petCheck||{}, volGoal:+st.volGoal||12000,
    /* v30: vista privata/condivisione */
    viewMode:(st.viewMode==='condivisione')?'condivisione':'privata',
    bodyProfile:st.bodyProfile||defaultState().bodyProfile
  };
}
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
  /* v16: al nuovo accesso la chat AI riparte DA ZERO (la conversazione chiusa
     al logout è nello storico a 30 giorni); telemetria di accesso; codice e
     collegamenti coach/atleta; consensi dalla richiesta confermata. */
  st.chatHistory=[];
  sessStart=Date.now();
  loadUserState(); // allinea consensi/link scaricati dal cloud
  renderRolePanels();
  track('accesso','login '+(hadCloud?'cloud':'nuovo account'));
  if(st.role==='allenato')ensureLinkCode().then(()=>renderLinkBox());
  startLinkWatch();
  startProWatch(); /* v18: ascolta notifiche + esito richieste PRO */
  toast(hadCloud ? `🔓 Bentornato ${username}! Dati sincronizzati dal cloud.` : `✨ Account "${username}" pronto e sincronizzato sul cloud!`);
}

/* Collegamenti coach ↔ atleta: ascolta le richieste e i collegamenti attivi
   (richiesta Push dal coach, conferma esplicita dell'allenato con consensi). */
function startLinkWatch(){
  if(!(window.FormaCloud&&window.FormaCloud.available())||!currentUid)return;
  stopLinkWatch();
  /* v27fix anti "ricaricamento infinito": la firma include SOLO i campi che
     cambiano la schermata. lastMsg e lastRead (scritti dalla chat a ogni
     messaggio/ricevuta di lettura) sono ESCLUSI: prima ogni snapshot dei
     collegamenti rifaceva save()+renderRolePanels() con rimonta della chat,
     e la rimonta riscriveva sui link -> nuovo snapshot -> loop infinito. */
  const linkSig=ls=>JSON.stringify((ls||[]).map(l=>[
    l.id,l.status,l.requestedBy||'',l.coachName||'',l.athleteName||'',l.confirmedAt||'',
    JSON.stringify(l.consenso||{}),
    l.scheda?JSON.stringify([String(l.scheda.updated||''),String(l.scheda.applied||'')]):'',
    l.weekReport?String(l.weekReport.at||''):'',
    l.logs?(l.logs.length+'|'+String((l.logs[l.logs.length-1]||{}).t||'')):''
  ].join('~')));
  let lastSig=null;
  linkUnsub=window.FormaCloud.watchLinks(currentUid,links=>{
    st.clients=links;
    const sig=linkSig(links);
    if(sig!==lastSig){ /* solo se qualcosa di VISIBLE è cambiato */
      lastSig=sig;
      save();
      /* v17 fix (12.11): ripristina la vista cliente dopo un reload */
      try{
        const pendingId=sessionStorage.getItem('forma_coachView');
        if(pendingId&&!coachView){
          const l=links.find(x=>x.id===pendingId&&x.status==='active'&&x.coach===currentUid);
          if(l)openClientScheda(pendingId,true);else sessionStorage.removeItem('forma_coachView');
        }
      }catch(e){}
      renderRolePanels();
    }
    /* il toast per la richiesta Push parte UNA volta per richiesta
       (registro dedicato: il flag _notified si perdeva a ogni snapshot) */
    const newReq=links.find(l=>l.status==='pending'&&l.athlete===currentUid&&l.requestedBy==='coach'&&!linkToastSeen.has(l.id));
    if(newReq){linkToastSeen.add(newReq.id);toast('🔔 Nuova richiesta di collegamento dall\'allenatore '+ (newReq.coachName||'')+' — conferma in Area Personale');}
  });
}
const linkToastSeen=new Set();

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

  // v17: REGISTRAZIONE solo con email valida. LOGIN: email oppure username
  // legacy (account storici pre-v17, rimappati sull'email sintetica interna).
  if(authMode==='register' && !isEmail){
    showErr('📧 Inserisci un indirizzo EMAIL valido (es. nome.cognome@gmail.com): i username semplici non sono più accettati.');
    return;
  }
  if(!isEmail && ident.length < 3){
    showErr('📧 Inserisci la tua email per accedere (gli account storici possono usare il vecchio username).');
    return;
  }
  if(pass.length < 6){
    showErr('Password troppo corta: servono almeno 6 caratteri.');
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
        /* v20: il ruolo scelto durante la registrazione è DEFINITIVO (una sola
           volta): l'onboarding riprende da verifica email → piano PRO. */
        st.role=authRoleSel||'individuale';
        st.roleConfirmed=true;
        st.onboarded=false;
        save();
        /* v27: ruolo scritto sul cloud SUBITO (una volta per account): anche
           se il browser si chiude adesso la scelta non si ripete altrove. */
        if(currentUid&&window.FormaCloud&&window.FormaCloud.available()){
          try{await window.FormaCloud.saveUser(currentUid,{username:currentUser,email:cloudEmail,created:cloudCreated,data:currentPayload()});}catch(e){}
        }
        updateAuthUI();
        openOnboarding(true);
        /* Invio AUTOMATICO del codice alla mail registrata appena creata */
        if(st.verification&&!st.verification.done&&!st.verification.hash)startEmailVerification();
      }catch(e){
        const code = String((e && e.code) || '');
        if(/email-already-in-use/i.test(code)){ showErr('Questa email è già registrata: passa alla scheda "Accedi".'); return; }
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
          showErr('Credenziali non valide: nessun account trovato con questa email e password.');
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
    ev.preventDefault();
    $$('.navg[open]').forEach(d=>d.open=false);
    doLogout(); // archivia la chat (storico 30 gg), azzera la conversazione, flush telemetria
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
    if(res && res.uid){
      await finishCloudLogin(res);
      /* v20 fix: con Google il ruolo NON lo decide Google: il percorso resta
         account → ruolo (una volta sola) → verifica email → piano. Se in
         "Registrati" era già stato selezionato un ruolo (es. Personal Trainer)
         lo fisseremo qui come ruolo definitivo; altrimenti l'onboarding lo
         chiede UNA volta e poi non più. */
      if(!st.onboarded){
        if(!st.roleConfirmed&&authMode==='register'&&authRoleSel){st.role=authRoleSel;st.roleConfirmed=true;save();}
        openOnboarding(true);
      }
    }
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
  cuisine: '',        // v27: tipologia di cibo/cucina (es. "etnico egiziano") ricercata con Gemini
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
  const cuisine = $('#d-cuisine')?.value ?? DIET_STATE.cuisine;

  Object.assign(DIET_STATE, { sex, age, w, h, act, altNotes, cuisine });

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

/* v25 — RICETTE CON GRAMMI INTEGRATE NELLA DIETA:
   il convertitore macro→grammi (matrice FOODS100 per-100g) non è più solo un
   tool a parte: ogni pasto del piano mostra GIÀ gli ingredienti pesati in
   grammi per raggiungere i macro di quel pasto. Parole chiave italiane →
   alimento della matrice + categoria (P proteico, C carboidrati, F grassi,
   V verdura/frutta a porzione fissa). Tutto self-hosted, niente API. */
const ING_MAP=[
  [/petto di pollo|pollo grigliato|pollo a straccetti|bocconcini di pollo|fettine di petto|straccetti di pollo|pollo al curry|pollo alla piastra|pollo\b/,{f:0,cat:'P'}],
  [/tacchino|macinato di tacchino/,{f:1,cat:'P'}],
  [/manzo|controfiletto|hamburger di manzo|macinato magro di manzo|filetto di manzo|tagliata/,{f:2,cat:'P'}],
  [/salmone/,{f:3,cat:'P'}],
  [/tonno/,{f:4,cat:'P'}],
  [/gamberi|gamberoni/,{f:51,cat:'P'}],
  [/bresaola/,{f:52,cat:'P'}],
  [/prosciutto crudo/,{f:53,cat:'P',cap:120}],
  [/uov[ae]\b|uova sode|uovo sodo|albumi? strapazzat|uova bio|albume d.uovo|\b2 uova|\b3 uova|\b1 uovo/,{f:5,cat:'P',cap:220}],
  [/albume/,{f:6,cat:'P',cap:300}],
  [/ricotta/,{f:7,cat:'P'}],
  [/mozzarella|provola|scamorza|feta|burrata/,{f:8,cat:'P',cap:150}],
  [/parmigiano|grana padano/,{f:9,cat:'P',cap:60}],
  [/yogurt greco|yogurt di soia|skyr/,{f:10,cat:'P',cap:400}],
  [/whey|proteine del siero|proteine vegane|isolato proteico|proteine in polvere/,{f:13,cat:'P',cap:70}],
  [/tofu/,{f:18,cat:'P'}],
  [/tempeh/,{f:19,cat:'P'}],
  [/seitan/,{f:20,cat:'P'}],
  [/lenticchie/,{f:15,cat:'C'}],
  [/ceci|hummus/,{f:16,cat:'C'}],
  [/fagioli|edamame|lupini/,{f:17,cat:'C'}],
  [/patata dolci|patate dolci/,{f:26,cat:'C'}],
  [/patate/,{f:25,cat:'C'}],
  [/riso/,{f:22,cat:'C'}],
  [/pasta|sfoglie|lasagne/,{f:24,cat:'C'}],
  [/avena|farina d.avena|fiocchi d.avena|porridge|muesli|granola/,{f:27,cat:'C'}],
  [/pane|brioche|crostini|gallette di riso|toast/,{f:28,cat:'C'}],
  [/farro/,{f:29,cat:'C'}],
  [/quinoa|cous cous|grano saraceno|polenta/,{f:30,cat:'C'}],
  [/latte\b|bevanda di soia/,{f:12,cat:'C',cap:400}],
  [/banana/,{f:31,cat:'V',fix:120}],
  [/mela|kiwi|mango|fragole|lamponi|frutti rossi|frutta fresca|ananas|pere\b/,{f:32,cat:'V',fix:130}],
  [/broccoli|fagiolini|asparagi|cavolfiore/,{f:35,cat:'V',fix:150}],
  [/spinaci|misticanza|insalata|lattuga|rucola/,{f:36,cat:'V',fix:80}],
  [/zucchine/,{f:37,cat:'V',fix:150}],
  [/pomodori|pomodorini|passata|datterini|melanzane/,{f:38,cat:'V',fix:120}],
  [/carote|finocchi/,{f:39,cat:'V',fix:100}],
  [/olio (ev|evo|extravergine|d.oliva)/,{f:40,cat:'F',cap:25}],
  [/burro d.arachidi|crema di arachidi|crema di anacardi|crema di mandorle|crema pura di pistacchio|tahina/,{f:41,cat:'F',cap:45}],
  [/mandorle/,{f:42,cat:'F',cap:40}],
  [/noci|pecan|macadamia|anacardi|semi di zucca|semi di chia|semi di lino|pinoli|semi di sesamo/,{f:43,cat:'F',cap:40}],
  [/avocado/,{f:46,cat:'F',cap:130}],
  [/miele/,{f:47,cat:'F',cap:20}],
  [/cioccolato fondente|cacao amaro/,{f:48,cat:'F',cap:30}]
];
/* calcola i grammi per ingrediente per raggiungere i macro del pasto:
   - proteici: la fonte principale copre ~85% delle proteine del pasto,
     la seconda il resto (grammi = target / densità per-100g, con tetto realista);
   - carboidrati: la fonte C copre i carboidrati del pasto;
   - grassi: i grassi GIÀ portati da P e C vengono sottratti, il resto va
     alla fonte F (olio, frutta secca...);
   - verdura/frutta: porzione fissa (contributo macro trascurabile). */
function dietRecipeGrams(base,mealP,mealC,mealF){
  const text=String(base||'').toLowerCase();
  const hits=[];
  ING_MAP.forEach(pair=>{
    if(pair[0].test(text)&&!hits.some(h=>h.f===pair[1].f))hits.push(pair[1]);
  });
  const items=[];let usedF=0;
  const cats=c=>hits.filter(h=>h.cat===c);
  cats('P').forEach((h,i)=>{
    if(i>1)return;
    const f=FOODS100[h.f],per=+f[2]||0;
    if(per<3)return;
    const share=i===0?0.85:0.15;
    let g=(mealP*share)/(per/100);
    if(h.cap)g=Math.min(g,h.cap);
    g=Math.max(10,Math.round(g/5)*5);
    items.push({n:f[0],g,cat:'P'});
    usedF+=(+f[4]||0)*g/100;
  });
  cats('C').forEach((h,i)=>{
    if(i>0)return;
    const f=FOODS100[h.f],per=+f[3]||0;
    if(per<3)return;
    let g=mealC/(per/100);
    if(h.cap)g=Math.min(g,h.cap);
    g=Math.max(10,Math.round(g/5)*5);
    items.push({n:f[0],g,cat:'C'});
    usedF+=(+f[4]||0)*g/100;
  });
  cats('F').forEach((h,i)=>{
    if(i>0)return;
    const f=FOODS100[h.f],per=+f[4]||0;
    if(per<5)return;
    const rest=Math.max(0,mealF-usedF);
    if(rest<4)return;
    let g=rest/(per/100);
    if(h.cap)g=Math.min(g,h.cap);
    g=Math.max(5,Math.round(g/5)*5);
    items.push({n:f[0],g,cat:'F'});
  });
  cats('V').forEach(h=>{
    const f=FOODS100[h.f];
    items.push({n:f[0],g:h.fix||120,cat:'V'});
  });
  return items;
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

  const cardsHtml = mealsData.map((m, idx) => {
    const mealKcal = Math.round(cal.target * m.pct);
    const mealP = Math.round(cal.prot * m.pct);
    const mealC = Math.round(cal.carb * m.pct);
    const mealF = Math.round(cal.fat * m.pct);
    const dish = m.dish;
    /* v25: ricetta già PESATA — grammi calcolati dai macro del pasto */
    const ric = dish ? dietRecipeGrams(dish.base, mealP, mealC, mealF) : [];

    return `
      <div class="it" style="grid-template-columns:1fr;gap:8px;padding:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
          <b style="font-size:18px;color:var(--pri)">${esc(m.label)} • ${mealKcal} kcal</b>
          <span class="mu" style="font-size:12px">P: <b>${mealP}g</b> • C: <b>${mealC}g</b> • G: <b>${mealF}g</b></span>
        </div>
        <div style="font-weight:700;font-size:16px">${esc(dish.name)}</div>
        ${ric.length?`<div class="recipe-grams">
          <b style="font-size:12.5px">🧾 Ricetta già pesata (grammi calcolati sui macro del pasto)</b>
          <div style="margin-top:4px;display:grid;gap:2px">
            ${ric.map(i=>`<div style="display:flex;justify-content:space-between;gap:10px;font-size:13.5px"><span>${esc(i.n)}</span><b style="white-space:nowrap">${i.g} g</b></div>`).join('')}
            <div style="display:flex;justify-content:space-between;gap:10px;font-size:12px;color:var(--mu)"><span>Verdure extra, aromi e spezie</span><b style="white-space:nowrap">q.b.</b></div>
          </div>
          <div class="mu" style="font-size:11px;margin-top:6px">Grammi stimati con la matrice nutrizionale per-100g interna (target pasto: P ${mealP} • C ${mealC} • G ${mealF}). Sono un punto di partenza: tarali sul gusto e sulla fame.</div>
        </div>`:''}
        <details class="base-details"><summary class="mu" style="cursor:pointer;font-size:12px">Ingredienti e preparazione originali</summary>
          <div class="mu" style="font-size:12.5px;margin-top:6px"><b>Ingredienti:</b> ${esc(dish.base)}</div>
          ${dish.prep ? `<div class="mu" style="font-size:12px;color:var(--ink);margin-top:4px"><b>Preparazione:</b> ${esc(dish.prep)}</div>` : ''}
        </details>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
          <span class="tg" style="font-size:11px;margin:0">${typeLabels[DIET_STATE.type] || 'Bilanciata'}</span>
          <span class="tg" style="font-size:11px;margin:0">${timeLabels[dish.time] || timeLabels[DIET_STATE.time]}</span>
          <span class="tg" style="font-size:11px;margin:0">${budgetLabels[dish.budget] || budgetLabels[DIET_STATE.budget]}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="chip" data-meal-alt="${idx}" title="Chiedi a Gemini un'alternativa per questo pasto">🔄 Alternativa (Gemini)</button>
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
    </div>
    <div class="pi-card" style="margin-top:4px"><b>⏱️ Carboidrati attorno all'allenamento:</b> Pre-workout (1-2 h prima) ~<b>${Math.round(cal.carb*0.25)} g</b> (frutta, pane, riso) • Post-workout (entro 1 h) ~<b>${Math.round(cal.carb*0.2)} g</b> (fonti rapide + proteine) • Resto della giornata ~<b>${Math.max(0,cal.carb-Math.round(cal.carb*0.45))} g</b> distribuiti nei pasti principali. Le proteine restano distribuite in modo costante (0.3-0.4 g/kg per pasto).</div>`;

  st.dietPrefs = { ...DIET_STATE };
  st.dietPlan = { generatedAt: new Date().toISOString().slice(0,10), source: badgeText, meals: mealsData };
  save();
}

/* v27 — DUE SOLI TASTI DI GENERAZIONE, entrambi con Gemini:
   mode='gen'     → 🍽️ Genera dieta (nuovo piano su misura);
   mode='varieta' → 🎲 Varietà (nuovo piano che NON ripete i pasti già proposti).
   Il vecchio tasto "Dieta Completamente Alternativa" è sparito: l'alternativa
   ora si chiede SINGOLO PASTO con il pulsante "🔄 Alternativa (Gemini)" su
   ogni pasto/spuntino (regenerateMealWithGemini). Senza API key si cade sul
   database locale. Il campo "Tipologia di cibo" (es. etnico egiziano) viene
   passato a Gemini e rispettato in TUTTI i pasti. */
async function generateDietWithGemini(mode){
  const statusEl = $('#diet-ai-status');
  const userApiKey = currentUser ? sanitizeApiKey(st.geminiKey) : '';
  const isVar = mode === 'varieta';

  if(!currentUser || !userApiKey){
    if(statusEl) statusEl.innerHTML = 'ℹ️ Nessuna API Key Gemini collegata: ho generato il menu dal database locale. Per proposte infinite e personalizzate con AI, registra la tua API Key nella <b>sezione Coach AI</b> (in fondo alla pagina).';
    renderDietPlan(null, isVar ? '🎲 Varietà (Database Locale)' : 'Motore Nutrizionale FORMA');
    toast(isVar ? '🎲 Nuova varietà generata (locale)!' : '🍽️ Menu generato!');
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
  const btnGen = $('#gen-diet-btn');
  if(btnAi) btnAi.disabled = true;
  if(btnGen) btnGen.disabled = true;
  if(statusEl) statusEl.textContent = '⏳ Sto chiedendo alla tua API Gemini un piano alimentare su misura...';

  const prompt = `Sei un nutrizionista sportivo e chef esperto. Genera un piano alimentare giornaliero in italiano ${isVar ? 'COMPLETAMENTE VARIATO e originale, con piatti NUOVI rispetto a quelli già proposti' : 'su misura, completo e bilanciato'}.
Dati utente:
- Obiettivo: ${DIET_STATE.goal} | Target calorico: ${cal.target} kcal (Proteine ~${cal.prot}g, Carboidrati ~${cal.carb}g, Grassi ~${cal.fat}g)
- Stile alimentare: ${typeNames[DIET_STATE.type] || DIET_STATE.type}
- Tipologia di cibo / cucina richiesta: ${DIET_STATE.cuisine ? DIET_STATE.cuisine + ' (rispetta questa tipologia gastronomica in TUTTI i pasti)' : 'libera (massima varietà gastronomica)'}
- Richieste / esclusioni: ${DIET_STATE.altNotes || 'Nessuna restrizione extra'}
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

    const badge = isVar ? '✨ AI Gemini • Varietà' : '✨ Generato con AI Gemini';
    renderDietPlan(aiMeals, badge);
    if(statusEl) statusEl.textContent = '✅ Piano alimentare personalizzato generato tramite la tua API Gemini!';
    toast(isVar ? '🎲 Nuova varietà generata con Gemini!' : '✨ Dieta su misura generata con Gemini!');
  }catch(err){
    if(statusEl) statusEl.textContent = `⚠️ Fallback su database locale (${err.message}).`;
    renderDietPlan(null, isVar ? '🎲 Varietà (Locale)' : 'Motore Nutrizionale FORMA');
    toast('⚠️ Gemini non raggiungibile al momento: usato generatore locale.');
  }finally{
    if(btnAi) btnAi.disabled = false;
    if(btnGen) btnGen.disabled = false;
  }
}

/* v27 — ALTERNATIVA SINGOLO PASTO: il pulsante "🔄 Alternativa (Gemini)" su
   ogni pasto/spuntino sostituisce SOLO quel pasto del piano attuale con una
   proposta nuova (Gemini; se la API key manca o Gemini non risponde, cambio
   dal database locale). Gli altri pasti restano ESATTAMENTE gli stessi. */
async function regenerateMealWithGemini(idx){
  const meals=(st.dietPlan&&Array.isArray(st.dietPlan.meals))?st.dietPlan.meals:[];
  const m=meals[idx];
  if(!m||!m.dish)return toast('Genera prima il piano alimentare');
  const statusEl=$('#diet-ai-status');
  const cal=computeDietCalories();
  const mealKcal=Math.round(cal.target*m.pct),mealP=Math.round(cal.prot*m.pct),mealC=Math.round(cal.carb*m.pct),mealF=Math.round(cal.fat*m.pct);
  const others=meals.filter((_,i)=>i!==idx).map(x=>x.dish&&x.dish.name).filter(Boolean);
  const userApiKey=currentUser?sanitizeApiKey(st.geminiKey):'';
  const btns=$$('[data-meal-alt]');btns.forEach(b=>b.disabled=true);
  if(statusEl)statusEl.textContent='⏳ Chiedo a Gemini un\'alternativa per '+m.label+'...';
  try{
    if(!userApiKey)throw new Error('API key assente');
    const typeNames={omnivore:'Onnivora bilanciata',mediterranean:'Mediterranea',highprot:'Iperproteica sportiva',vegetarian:'Vegetariana',vegan:'Vegana 100% vegetale',keto:'Low-Carb / Chetogenica',alternative:'Creativa / personalizzata'};
    const timeNames={fast:'veloci (5-10 minuti)',medium:'media durata (15-25 minuti)',advanced:'elaborati/gourmet (35+ minuti)'};
    const budgetNames={budget:'economico',normal:'normale',luxury:'luxury/ricercato'};
    const prompt=`Sei un nutrizionista sportivo e chef esperto. Sostituisci SOLO QUESTO pasto di un piano alimentare giornaliero in italiano con un'alternativa originale e diversa.
Dati:
- Slot da sostituire: "${m.label}" (~${mealKcal} kcal, Proteine ~${mealP}g, Carboidrati ~${mealC}g, Grassi ~${mealF}g)
- Piatto attuale da sostituire: "${m.dish.name}"
- Stile alimentare: ${typeNames[DIET_STATE.type]||DIET_STATE.type}
- Tipologia di cibo / cucina richiesta: ${DIET_STATE.cuisine?DIET_STATE.cuisine+' (rispetta questa tipologia gastronomica)':'libera'}
- Note / esclusioni: ${DIET_STATE.altNotes||'nessuna'}
- Tempo di preparazione: ${timeNames[DIET_STATE.time]} | Budget: ${budgetNames[DIET_STATE.budget]}
- Piatti da NON ripetere (gli altri pasti del piano): [${others.join(', ')||'nessuno'}]

Rispondi SOLO con un oggetto JSON valido (senza markdown, senza backtick) nel formato:
{"name":"Nome del piatto","base":"Elenco ingredienti con grammature calibrate sui ~${mealKcal} kcal dello slot","prep":"Breve istruzione pratica di preparazione"}`;
    const rawReply=await askGeminiWithFallback(userApiKey,prompt);
    const cleaned=rawReply.replace(/```json/gi,'').replace(/```/g,'').trim();
    const firstBrace=cleaned.indexOf('{'),lastBrace=cleaned.lastIndexOf('}');
    if(firstBrace===-1||lastBrace===-1)throw new Error('Formato risposta AI non valido');
    const item=JSON.parse(cleaned.slice(firstBrace,lastBrace+1));
    m.dish={
      name:String(item.name||'Alternativa su misura'),
      base:String(item.base||'Ingredienti bilanciati secondo fabbisogno'),
      prep:String(item.prep||''),
      time:DIET_STATE.time,budget:DIET_STATE.budget
    };
    st.dietPlan.meals=meals;
    renderDietPlan(meals,'✨ AI Gemini • Alternativa');
    if(statusEl)statusEl.textContent='✅ Alternativa generata per '+m.label+': '+m.dish.name;
    toast('🔄 Alternativa pronta per '+m.label);
  }catch(err){
    /* Fallback locale: nuovo piatto del database per lo stesso slot.
       v27: scelta DIVERSA garantita — si filtra il pool per tipo alimentare
       escludendo il piatto attuale e gli altri pasti; pickBestMeal da solo
       poteva restituire lo stesso piatto se il tier era povero. */
    const dbKey=(buildMealSlots(DIET_STATE.mealsCount,DIET_STATE.snacksCount)||[]).find(s=>s.key===m.key)?.dbKey||'pranzo';
    const byType=(MEAL_DB[dbKey]||[]).filter(d=>d.types.includes(DIET_STATE.type));
    const poolAll=byType.length?byType:(MEAL_DB[dbKey]||[]);
    let cand=poolAll.filter(d=>d.name!==m.dish.name&&!others.includes(d.name));
    if(!cand.length)cand=poolAll.filter(d=>d.name!==m.dish.name);
    if(!cand.length)cand=(MEAL_DB[dbKey]||[]).filter(d=>d.name!==m.dish.name);
    const dish=cand.length?cand[Math.floor(Math.random()*cand.length)]:pickBestMeal(dbKey,others.concat([m.dish.name]));
    if(dish&&dish.name){
      m.dish=dish;st.dietPlan.meals=meals;
      renderDietPlan(meals,'🔄 Alternativa locale • '+m.label);
      toast(userApiKey?'⚠️ Gemini non raggiungibile: alternativa dal database locale':'ℹ️ API key Gemini assente: alternativa dal database locale (sezione Coach AI, in fondo alla pagina, per attivarla)');
      if(statusEl)statusEl.textContent='⚠️ Alternativa dal database locale ('+err.message+').';
    }else{
      toast('⚠️ Alternativa non disponibile al momento, riprova');
    }
  }finally{
    btns.forEach(b=>b.disabled=false);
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
    Object.assign(DIET_STATE, { sex:'m', age:28, w:75, h:178, act:1.55, goal:'bulk', type:'omnivore', altNotes:'', cuisine:'', mealsCount:3, snacksCount:1, time:'fast', budget:'normal' });
  }
  syncDietChipsUI();
  computeDietCalories();
  if(currentUser && st.dietPlan && Array.isArray(st.dietPlan.meals) && st.dietPlan.meals.length){
    renderDietPlan(st.dietPlan.meals);
  } else {
    const out = $('#diet-output');
    if(out) out.innerHTML = '<div class="empty"><p class="mu" style="margin:0">Imposta obiettivo, tipo di dieta, numero di pasti e spuntini (e se vuoi la tipologia di cibo, es. "etnico egiziano"), poi premi <b>"Genera dieta"</b> o <b>"Varietà"</b>. Su ogni pasto/spuntino trovi il pulsante <b>"🔄 Alternativa (Gemini)"</b> per cambiare solo quel pasto, e sotto il piano la <b>"Lista della spesa"</b>.</p></div>';
  }
  /* v24: convertitore macro→grammi (matrice per-100g + Open Food Facts) */
  const dpb=$('#diet-planner-box');
  if(dpb && !$('#macro-conv')){
    const host=document.createElement('div');host.id='macro-conv';dpb.insertAdjacentElement('afterend',host);
  }
  renderMacroConv();
}

bindDietChips('diet-goal-chips',   'goal',        'dgoal',   false);
bindDietChips('diet-type-chips',   'type',        'dtype',   false);
bindDietChips('diet-meals-chips',  'mealsCount',  'dmeals',  true);
bindDietChips('diet-snacks-chips', 'snacksCount', 'dsnacks', true);
bindDietChips('diet-time-chips',   'time',        'dtime',   false);
bindDietChips('diet-budget-chips', 'budget',      'dbudget', false);

/* v25: i campi d-sex/d-age/d-w/d-h/d-act sono già gestiti dai CAMPI UNIFICATI
   (bindBodyFields, due vie con Sezione 4 e Sezione 5): qui restano il campo
   note per le diete alternative e il campo tipologia di cibo (v27). */
['#d-alt-notes','#d-cuisine'].forEach(sel => {
  $(sel)?.addEventListener('input', () => {
    computeDietCalories();
    persistPersonalDietPrefs();
  });
});

/* v27: due soli tasti di generazione, entrambi via Gemini (fallback locale) */
$('#gen-diet-btn')?.addEventListener('click', () => {
  generateDietWithGemini('gen');
});

$('#gen-gemini-diet-btn')?.addEventListener('click', () => {
  generateDietWithGemini('varieta');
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


/* ============================================================================
   v17d — UTILITÀ DI COMPLETAMENTO
   ============================================================================ */

/* ---- Punto 4: Area "Il mio abbonamento" (dialog unica) ---- */
function openSubDialog(){
  const d=$('#sub-dlg'); if(!d)return;
  const dc=$('#sub-dc');
  const role=st.role||'individuale', R=ROLES[role];
  const lastReq=(st.proRequests||[])[st.proRequests.length-1];
  const v=st.verification||{};
  const now=Date.now();
  let proState;
  if(isPro()){
    const exp=st.pro.expires?new Date(st.pro.expires+'T00:00:00').getTime():0;
    const days=exp?Math.ceil((exp-now)/86400000):null;
    if(exp&&exp<now)proState=`<span style="color:var(--hl);font-weight:700">⚠️ PRO scaduto il ${st.pro.expires}</span> — le funzioni restano attive: rinnova per mantenere il diritto d'uso.`;
    else if(exp&&days<=30)proState=`⭐ PRO attivo dal ${st.pro.date} — <span style="color:var(--warn);font-weight:700">scade tra ${days} giorni (${st.pro.expires})</span>`;
    else proState=`⭐ PRO attivo dal ${st.pro.date}${exp?` — scade il ${st.pro.expires}`:''}`;
  }else proState='🔵 Zona base — in attesa del codice PRO (dopo la richiesta del piano)';
  const reqs=(st.proRequests||[]).slice(-5).reverse().map(q=>`<div class="hist-item"><div><b>${({prova:'🧪 Prova gratuita 7gg',start:'🚀 Start 3 mesi (20 €)',mensile:'📅 Mensile',annuale:'📆 Annuale'}[q.piano]||q.piano||'—')}</b> — ${q.date?q.date.slice(0,10):''}</div><span class="mu">inviata</span></div>`).join('')||'<div class="mu" style="font-size:12px">Nessuna richiesta inviata.</div>';
  let backup='';
  if(st.lastExport){
    const days=Math.floor((now-Date.parse(st.lastExport))/86400000);
    if(days>=30)backup=`<div class="pi-card" style="border-color:var(--warn)">💾 Non esporti il profilo da <b>${days} giorni</b>: consigliato un backup.`;
  }else backup='<div class="pi-card">💾 Non hai mai esportato un backup del profilo: consigliato farlo subito (Profilo → Esporta profilo).</div>';
  dc.innerHTML=`
    <button class="x" data-close aria-label="Chiudi">✕</button>
    <h2 style="padding-right:40px">💳 Il mio abbonamento</h2>
    <div class="pi-grid" style="margin-top:12px">
      <div class="pi-card"><b>Ruolo:</b> ${roleName(role)}</div>
      <div class="pi-card"><b>Stato:</b> ${proState}</div>
      <div class="pi-card"><b>Email:</b> ${esc(cloudEmail||currentUser||'—')} — ${v.done?'✅ verificata':'⏳ da verificare'}</div>
    </div>
    ${backup?'<div style="margin-top:10px">'+backup+'</div>':''}
    <div style="margin-top:14px">
      <h4 style="margin:0 0 6px">📨 Richieste abbonamento (ultime 5)</h4>
      ${reqs}
      ${(window._cloudSubs||[]).length?`<div style="margin-top:8px"><b style="font-size:12.5px">📡 Stato sul cloud (gestore):</b> ${window._cloudSubs.slice(0,5).map(s=>`<span class="chip" style="font-size:11.5px;margin:2px">${s.status==='approvata'?'✅ approvata':s.status==='rifiutata'?'⛔ non approvata':'⏳ in attesa'} — ${esc(String(s.pianoNome||s.piano||'—').slice(0,24))}${s.tipo==='rinnovo'?' (rinnovo)':''}</span>`).join('')}</div>`:''}
    </div>
    ${isPro()&&st.pro.expires&&(new Date(st.pro.expires+'T00:00:00').getTime()-now)<30*86400000?`<div style="margin-top:12px"><button class="btn" id="sub-renew" style="padding:8px 16px">✉️ Richiedi rinnovo (${ROLES[role].anno} €/anno)</button></div>`:''}
    ${!isPro()?`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
      <button class="btn" id="sub-send" style="padding:8px 16px">✉️ Manda richiesta abbonamento</button>
      <button class="chip" id="sub-code">🎟️ Ho già un codice PRO</button>
    </div>`:''}
    <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--ln)">
      <button class="chip" id="sub-delete" style="color:var(--hl);width:100%;justify-content:center">🗑 Elimina account e tutti i dati (GDPR)</button>
      <p class="mu" style="font-size:10.5px;margin:6px 0 0">Elimina immediatamente il documento dati, i collegamenti attivi e le credenziali dal cloud. Operazione irreversibile.</p>
    </div>`;
  d.showModal();
  $('#sub-code')?.addEventListener('click',()=>{d.close();openProModal('Attiva il tuo Piano Pro con il codice ricevuto.');});
  $('#sub-send')?.addEventListener('click',()=>{d.close();obPlan=(lastReq&&Piani[lastReq.piano])?lastReq.piano:'annuale';sendSubRequest(obPlan);});
  $('#sub-renew')?.addEventListener('click',()=>{d.close();sendSubRequest(lastReq?lastReq.piano:'annuale');});
  $('#sub-delete')?.addEventListener('click',()=>{d.close();deleteAccount();});
}

/* ---- Punto 2: Eliminazione account self-service (GDPR) — v19 ----
   1) Cancella TUTTI i dati su Firebase (users, chat+msgs, links, subRequests,
      notifications, linkCodes, storeWaitlist, verifications, certificati).
   2) Cancella le credenziali (Firebase Auth).
   3) LOGOUT AUTOMATICO: signOut esplicito + storage svuotato + ricarica pagina:
      l'app riparte pulita in modalità ospite, senza residui dell'account. */
async function deleteAccount(){
  if(!currentUser||!currentUid)return toast(`Devi essere collegato per eliminare l'account`);
  if(!confirm(`Eliminare DEFINITIVAMENTE l'account "${currentUser}" e tutti i dati (schede, pesate, storico, chat)?\nAl termine verrai disconnesso automaticamente.`))return;
  if(!confirm('Conferma finale: operazione IRREVERSIBILE. Procedere?'))return;
  /* Logout "fisico": svuota lo storage e ricarica la pagina. Al riavvio
     l'app mostra il messaggio di conferma e riparte come ospite. */
  const wipeAndLogout=(msg)=>{
    try{sessionStorage.clear();}catch(e){}
    try{localStorage.removeItem('forma_custom_wal');}catch(e){}
    try{localStorage.removeItem('forma_inst');}catch(e){}
    try{sessionStorage.setItem('forma_deleted',msg);}catch(e){}
    location.reload();
  };
  try{
    if(window.FormaCloud&&window.FormaCloud.available()){
      try{await window.FormaCloud.flushSave();}catch(e){}
      /* Stacca i listener PRIMA di cancellare: evita che le notifiche
         in arrivo riscritturino dati mentre li stiamo eliminando. */
      if(typeof stopLinkWatch==='function')stopLinkWatch();
      if(typeof stopProWatch==='function')stopProWatch();
      if(typeof ptChatUnsub==='function')ptChatUnsub();
      await window.FormaCloud.deleteAllMyData(currentUid);
      /* NB: l'eliminazione delle credenziali va DOPO la pulizia dati:
         cancellando l'account il token perde i permessi su Firestore. */
      await window.FormaCloud.authDeleteAccount();
    }else{
      toast('⚠️ Cloud non attivo: eliminati solo i dati locali.');
    }
    /* LOGOUT AUTOMATICO (anche se il cloud era spento): */
    try{if(window.FormaCloud&&window.FormaCloud.authLogout)await window.FormaCloud.authLogout();}catch(e){}
    /* NB: niente flushSession() qui — scriverebbe telemetria su link appena
       cancellati ricreandoli. I dati dell'account vanno comunque eliminati. */
    st=defaultState();
    currentUid=null; currentUser=null; cloudData=null; cloudEmail=''; cloudCreated=''; coachView=null;
    wipeAndLogout('🗑 Account e dati eliminati definitivamente. Sei stato disconnesso.');
  }catch(e){
    const code=String((e&&e.code)||'');
    if(/requires-recent-login/i.test(code))toast('🔒 Per sicurezza effettua di nuovo l\'accesso e riprova subito l\'eliminazione.');
    else toast('⚠️ Eliminazione non riuscita ('+String((e&&e.message)||code).slice(0,60)+'). Scrivi a '+AZIENDA_EMAIL+' per assistenza.');
  }
}

/* ---- Punto 5: Lista d'attesa Store ---- */
async function joinStoreWaitlist(){
  const email=$('#store-wait-email').value.trim();
  const msg=$('#store-wait-msg');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){if(msg)msg.textContent='⚠️ Inserisci un indirizzo email valido.';return;}
  if(!currentUser||!(window.FormaCloud&&window.FormaCloud.available())){
    window.location.href='mailto:'+AZIENDA_EMAIL+'?subject='+encodeURIComponent(`Lista d'attesa Store FORMA METRA`)+'&body='+encodeURIComponent('Email: '+email+(currentUser?('\nUtente: '+currentUser+' ('+currentUid+')'):''));
    if(msg)msg.textContent='✉️ Registrazione via email preparata (modalità ospite).';
    return;
  }
  try{
    await window.FormaCloud.saveStoreWaitlist(currentUid,{uid:currentUid,email,at:new Date().toISOString()});
    st.storeWait=true;save();
    if(msg)msg.textContent=`✅ Registrazione salvata: ti avviseremo all'apertura a ${email}.`;
    toast(`📩 Iscritto alla lista d'attesa dello Store!`);
  }catch(e){if(msg)msg.textContent='⚠️ Registrazione non riuscita ('+String((e&&e.code)||e).slice(0,50)+'). Riprova.';}
}
function renderStoreWait(){
  const msg=$('#store-wait-msg'),inp=$('#store-wait-email');
  if(!msg)return;
  if(st.storeWait){msg.textContent=`✅ Sei già nella lista d'attesa.`;const b=$('#store-wait-btn');if(b)b.style.display='none';if(inp)inp.style.display='none';}
}

/* ---- Punto 6: Installazione PWA ---- */
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();deferredPrompt=e;
  if(st.installedDismissed)return;
  if(document.querySelector('#install-banner'))return;
  const b=document.createElement('div');
  b.id='install-banner';
  b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(70px + env(safe-area-inset-bottom,0px));background:var(--ink);color:var(--bg);border-radius:999px;padding:10px 16px;z-index:200;display:flex;gap:10px;align-items:center;font-size:13.5px;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,.3)';
  b.innerHTML='📲 Installa FORMA come app <span style="opacity:.7">(iPhone: Condividi → Aggiungi a Home)</span>';
  const ib=document.createElement('button');ib.className='btn';ib.style.cssText='padding:6px 14px;font-size:12.5px';ib.textContent='Installa';
  const nb=document.createElement('button');nb.className='chip';nb.style.cssText='padding:6px 12px;font-size:12px';nb.textContent='Non ora';
  ib.onclick=()=>{if(deferredPrompt){deferredPrompt.prompt();deferredPrompt=null;}b.remove();};
  nb.onclick=()=>{try{localStorage.setItem('forma_inst','1');}catch(e){}b.remove();};
  b.appendChild(ib);b.appendChild(nb);
  document.body.appendChild(b);
});
window.addEventListener('appinstalled',()=>{const b=document.querySelector('#install-banner');if(b)b.remove();deferredPrompt=null;});

/* ============================================================================
   v18 — AUTOMAZIONE CODICI PRO (pipeline completa, 6 passaggi)
   1) l'utente invia la richiesta in-app → documento subRequests su Firestore
      (+ la solita email); 2) il gestore la vede nel PANNELLO PRIVATO
      (admin/pannello-richieste-pro.html) con ricerca e filtri; 3) con la sua
      conferma il pannello crea proCodes/{hash} presetato + aggiorna la
      richiesta + scrive una notification con il codice; 4) l'app la vede in
      TEMPO REALE: campanella 🔔 + banner "⭐ Attiva ora" → un tap e il codice
      si attiva da solo; 5) promemoria rinnovo a -7 giorni dalla scadenza;
      6) rinnovo: stesso ciclo con tipo "rinnovo" e piano precompilato.
   ============================================================================ */
let cloudProUnsub=null;
function startProWatch(){
  if(!(window.FormaCloud&&window.FormaCloud.available())||!currentUid)return;
  stopProWatch();
  cloudProUnsub=window.FormaCloud.watchProInbox(currentUid,(notifs,subs)=>{
    window._cloudNotifs=notifs||[];
    window._cloudSubs=subs||[];
    safeRender(updateNotifBadge);
    safeRender(renderProReadyBanner);
  });
}
function stopProWatch(){
  if(cloudProUnsub){try{cloudProUnsub();}catch(e){}cloudProUnsub=null;}
  window._cloudNotifs=[];window._cloudSubs=[];
}
/* Prima notifica con codice PRO non ancora letta (o solo "nascosta" da qui) */
function unreadProNotification(){
  if(isPro())return null;
  const dismissed=window._pbDismissed||(window._pbDismissed=new Set());
  return (window._cloudNotifs||[]).find(n=>!n.read&&n.code&&!dismissed.has(n.id))||null;
}
/* Banner "⭐ Attiva ora" sotto la testata: compare solo quando c'è un codice
   pronto e il PRO non è attivo; si nasconde da solo dopo l'attivazione */
function renderProReadyBanner(){
  const b=$('#pro-banner'); if(!b)return;
  const n=unreadProNotification();
  if(!n){b.style.display='none';b.innerHTML='';return;}
  b.innerHTML='<div class="w" style="display:flex;justify-content:center;align-items:center;gap:12px;flex-wrap:wrap">'
    +'<span style="font-weight:700">🎁 Il tuo codice PRO è pronto'+(n.pianoNome?' ('+esc(String(n.pianoNome).slice(0,40))+')':'')+'</span>'
    +'<button class="btn" id="pb-activate" style="padding:8px 18px">⭐ Attiva ora</button>'
    +'<button class="chip" id="pb-dismiss" title="Nascondi il banner (resta nella campanella)">Più tardi</button>'
    +'</div>';
  b.style.display='block';
  $('#pb-activate').addEventListener('click',()=>{
    const code=n.code;
    try{window.FormaCloud.markNotificationRead(n.id);}catch(e){}
    if(window._cloudNotifs){const nn=window._cloudNotifs.find(z=>z.id===n.id);if(nn)nn.read=true;}
    updateNotifBadge();renderProReadyBanner();
    activatePro(code);
  });
  $('#pb-dismiss').addEventListener('click',()=>{
    (window._pbDismissed||(window._pbDismissed=new Set())).add(n.id);
    updateNotifBadge();renderProReadyBanner();
    toast('👍 Va bene: lo trovi nella campanella 🔔 o dal pulsante ⭐ PRO.');
  });
}
/* ---- Punto 7: Centro notifiche ---- */
function computeNotifs(){
  const items=[];
  if(!currentUser)return items;
  /* v18 (passo 5): notifiche dal cloud — sopra tutte quella più importante:
     "il tuo codice PRO è pronto" scritta dal pannello del gestore. */
  (window._cloudNotifs||[]).filter(n=>!n.read).forEach(n=>items.push({tipo:n.tipo||'🎁',txt:n.txt||'Hai una nuova notifica',act:'cnotif:'+n.id,notif:n}));
  const links=st.clients||[];
  links.filter(l=>l.status==='pending'&&l.athlete===currentUid).forEach(l=>items.push({tipo:'🔗',txt:(l.coachName||'Un coach')+' chiede di collegarsi come allenatore',act:'linkbox'}));
  links.filter(l=>l.status==='active'&&l.athlete===currentUid&&l.scheda&&l.scheda.updated&&!l.scheda.applied).forEach(l=>items.push({tipo:'📥',txt:'Il coach '+(l.coachName||'')+' ha aggiornato la tua scheda',act:'linkbox'}));
  /* v18: esito "rifiutata" su una richiesta PRO — si segnala una volta sola */
  (window._cloudSubs||[]).forEach(s=>{
    if(s.status==='rifiutata'){
      st.subSeen=st.subSeen||{};
      if(st.subSeen[s.id]!=='rifiutata')items.push({tipo:'⛔',txt:'La tua richiesta PRO ('+(s.pianoNome||s.piano||'—')+') non è stata approvata: contatta '+AZIENDA_EMAIL,act:'noop'});
    }
  });
  /* v18 (passo 6): promemoria rinnovo a -7 giorni dalla scadenza PRO */
  if(isPro()&&st.pro&&st.pro.expires){
    const ggr=ComputeDaysTo(st.pro.expires);
    if(ggr>=0&&ggr<=7)items.push({tipo:'⏳',txt:'PRO scade tra '+ggr+' '+(ggr===1?'giorno':'giorni')+' ('+st.pro.expires+') — richiedi il rinnovo',act:'pro-renew'});
  }
  return items;
}
/* Giorni fino a una data YYYY-MM-DD (0 = oggi; <0 = passata) */
function ComputeDaysTo(dateStr){
  try{return Math.ceil((new Date(String(dateStr)+'T00:00:00').getTime()-Date.now())/86400000);}catch(e){return 999;}
}
function updateNotifBadge(){
  const b=$('#notif-badge'); if(!b)return;
  const n=computeNotifs().length;
  b.textContent=n>9?'9+':String(n);
  b.style.display=n?'flex':'none';
}
function renderNotifs(){
  const d=$('#notif-dlg'); if(!d)return;
  const items=computeNotifs();
  $('#notif-list').innerHTML=items.length?items.map((it,i)=>`<div class="hist-item"><div><b>${it.tipo}</b> ${esc(it.txt)}</div><button class="chip" data-notif-act="${i}" style="font-size:12px">Apri</button></div>`).join(''):'<div class="mu" style="font-size:13px">Nessuna notifica: tutto sotto controllo 👌</div>';
  window._notifItems=items;
  /* v18: le richieste "rifiutata" si segnalano UNA volta sola (qui si segna
     come visto: la campanella non riparla a ogni aggiornamento) */
  (window._cloudSubs||[]).forEach(s=>{if(s.status==='rifiutata'){st.subSeen=st.subSeen||{};st.subSeen[s.id]='rifiutata';}});
  if(st.subSeen&&Object.keys(st.subSeen).length)save();
  d.showModal();
}
function notifAct(i){
  const it=(window._notifItems||[])[i]; if(!it)return;
  $('#notif-dlg').close();
  if(it.act==='linkbox'){document.querySelector('#link-box').scrollIntoView({behavior:'smooth'});renderLinkBox();}
  else if(it.act&&it.act.startsWith('cnotif:')){
    /* v18 (passo 5): aprire la notifica = segnarla letta e (se contiene il
       codice PRO) attivarlo subito: zero attrito per l'utente */
    const n=it.notif||{};
    if(window._cloudNotifs){const nn=window._cloudNotifs.find(z=>z.id===n.id);if(nn)nn.read=true;}
    if(window.FormaCloud&&window.FormaCloud.available()&&n.id){try{window.FormaCloud.markNotificationRead(n.id);}catch(e){}}
    updateNotifBadge();
    if(typeof renderProReadyBanner==='function')try{renderProReadyBanner();}catch(e){}
    if(n.code&&!isPro())activatePro(n.code);
    else toast(n.txt||'Notifica archiviata');
  }
  else if(it.act==='pro-renew'){openSubDialog();}
  else if(it.act==='noop'){/* solo informativa */}
}

/* ---- Punto 8: Certificato verificabile ---- */
function makeCertCode(){
  return 'METRA-CERT-'+sha256hex((currentUid||'')+'|'+todayStr()).slice(0,8).toUpperCase();
}
function ensureCertCode(){
  if(!st.corso.certCode){st.corso.certCode=makeCertCode();save();}
  if(window.FormaCloud&&window.FormaCloud.available()){
    /* v19: uid incluso -> il certificato è cancellabile con l'account (GDPR) */
    window.FormaCloud.saveCertificate(st.corso.certCode,{name:currentUser||'Atleta',date:todayStr(),role:st.role||'individuale',uid:currentUid||''}).catch(e=>console.warn('[FORMA] certificate:',e));
  }
}
async function checkCertificate(code){
  if(!(window.FormaCloud&&window.FormaCloud.available()))return {ok:false,reason:'Serve il cloud attivo per verificare'};
  const res=await window.FormaCloud.checkCertificate(normProCode(code));
  if(res)return {ok:true,data:res};
  return {ok:false,reason:'Codice non trovato'};
}

/* ---- Punto 9: Modelli di scheda del coach ---- */
function saveActiveAsTemplate(){
  const plan=coachView?coachView.plan:st.plan;
  if(!plan||!plan.length||!plan.some(p=>p.x.length))return toast('La scheda è vuota: niente da salvare come modello');
  const name=prompt(coachView?'Nome del modello:':'Nome del modello (salva la tua scheda attiva):',coachView?('Modello '+coachView.name):('Modello '+todayStr()));
  if(!name)return;
  st.coachTemplates=st.coachTemplates||[];
  st.coachTemplates.push({id:'t'+Date.now().toString(36),name:String(name).slice(0,40),plan:JSON.parse(JSON.stringify(plan)),day:0});
  save();
  renderCoachPanel();
  toast('💾 Modello "'+name+'" salvato ('+plan.reduce((a,d)=>a+d.x.length,0)+' esercizi)');
}
function applyTemplateToClient(tplId){
  const tpl=(st.coachTemplates||[]).find(x=>x.id===tplId); if(!tpl)return toast('Modello non trovato');
  const links=(st.clients||[]).filter(x=>x.status==='active'&&x.coach===currentUid);
  const sel=links.find(l=>l.id===selClient)||links[0];
  if(!sel)return toast('Seleziona prima un cliente');
  openClientScheda(sel.id,true);
  coachView.plan=JSON.parse(JSON.stringify(tpl.plan));
  coachView.day=tpl.day||0;
  saveClientScheda(false);
  plan();
  toast('📄 Modello "'+tpl.name+'" applicato a '+(sel.athleteName||'cliente')+' — salva per confermare');
}
function deleteTemplate(tplId){
  if(!confirm('Eliminare questo modello?'))return;
  st.coachTemplates=st.coachTemplates.filter(x=>x.id!==tplId);
  save();renderCoachPanel();
}

/* ---- Punto 10: Report settimanale per il coach ---- */
function computeWeekReport(){
  const weekStart=(()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime();})();
  const week=(st.history||[]).filter(h=>h.ts&&h.ts>=weekStart);
  const prevStart=weekStart-7*86400000;
  const prev=(st.history||[]).filter(h=>h.ts&&h.ts>=prevStart&&h.ts<weekStart);
  const weight=(st.weights||[]).slice().sort((a,b)=>a.date.localeCompare(b.date)).slice(-1)[0];
  /* v24: sfida volume settimanale + aderenza mascotte (visibili al coach) */
  petNormalize();
  return {at:new Date().toISOString(),sessions:week.length,volume:week.reduce((a,h)=>a+(+h.vol||0),0),prevSessions:prev.length,prevVolume:prev.reduce((a,h)=>a+(+h.vol||0),0),weight:weight?weight.w:null,weightDate:weight?weight.date:null,weeklyVol:weekVol(),volGoal:+st.volGoal||12000,petStreak:petStreak(),petNome:(st.pet&&st.pet.nome)||''};
}

/* ---- Punto 11: Dizionario EN→IT (traduzione indicativa dei nomi) ---- */
const WORD_IT={barbell:'Bilanciere',dumbbell:'Manubrio',dumbbells:'Manubri',kettlebell:'Kettlebell',cable:'Cavo',machine:'Macchina',band:'Elastico',bands:'Elastici',bench:'Panca',incline:'Inclinata',decline:'Declinata',press:'Spinta',push:'Spinta',pull:'Trazione',pullup:'Trazione',pullups:'Trazioni',chin:'Supina',squat:'Squat',deadlift:'Stacco',row:'Rematore',rowing:'Canottaggio',lunge:'Affondo',curl:'Curl',extension:'Estensione',raise:'Alzata',dip:'Dip',dips:'Dip',fly:'Croci',crunch:'Crunch',plank:'Plank',shrug:'Shrug',swing:'Swing',snatch:'Snatch',clean:'Clean',jerk:'Jerk',thruster:'Thruster',bridge:'Ponte',thrust:'Thrust',handstand:'Verticale',planche:'Planche',lever:'Lever',jump:'Salto',jumping:'Con salto',walk:'Camminata',run:'Corsa',sprint:'Sprint',bike:'Ciclo',lateral:'Laterale',rear:'Posteriore',hammer:'Martello',leg:'Gambe',legs:'Gambe',calf:'Polpacci',hamstring:'Femorali',hamstrings:'Femorali',quadriceps:'Quadricipiti',glute:'Glutei',glutes:'Glutei',chest:'Petto',back:'Schiena',shoulder:'Spalle',shoulders:'Spalle',triceps:'Tricipiti',biceps:'Bicipiti',abdominal:'Addominali',abs:'Addominali',hip:'Anca',wrist:'Polso',neck:'Collo',full:'Completo',grip:'Presa',seated:'Seduto',standing:'In piedi',single:'Singolo',alternate:'Alternato',alternating:'Alternato',side:'Laterale',overhead:'Sopra la testa',behind:'Dietro',stiff:'Rigide',legged:'Gambe',straight:'Tese',body:'Corpo',bodyweight:'A corpo libero',assisted:'Assistito',weighted:'Con sovraccarico',kipping:'Kipping',hanging:'Sospeso',hyperextension:'Iperestensione',pullover:'Pullover',lat:'Dorsale',pulldown:'Pulldown',rotation:'Rotazione',twist:'Torsione',stretching:'Stretching',stretch:'Stretching',abduction:'Abduzione',adduction:'Adduzione',flexion:'Flessione',kneeling:'In ginocchio',lying:'Sdraiato',prone:'Prono',supine:'Supino',sitting:'Seduto',tuck:'Tuck',straddle:'Straddle',floor:'A terra',box:'Box',wall:'Muro',chair:'Sedia',ball:'Palla',roller:'Roller',rollout:'Rollout',step:'Step',stairs:'Scale',aqua:'Acqua',deep:'Acqua alta',boxing:'Boxe',punch:'Pugno',kick:'Calcio',kicks:'Calci',mountain:'Montagna',climber:'Scalatore',burpee:'Burpee',plyo:'Pliometrico',narrow:'Stretta',wide:'Ampia',medium:'Media',reverse:'Inverso',toe:'Punte',heel:'Tallone',arm:'Braccio',arms:'Braccia',smith:'Smith',sissy:'Sissy',dragon:'Dragon',human:'Human',flag:'Flag',scapular:'Scapolare',face:'Face',shin:'Tibia',ergometer:'Ergometro',pec:'Petto',treadmill:'Tapis roulant',elliptical:'Ellittica',situp:'Sit-up',pushup:'Flessione',pushups:'Flessioni',muscle:'Muscolo',up:'Su'};
function itName(name){
  return String(name||'').replace(/[^A-Za-z0-9\-' ]/g,' ').split(/\s+/).map(w=>{
    const clean=w.replace(/[^A-Za-z0-9\-]/g,'').toLowerCase();
    if(!clean)return '';
    const tr=WORD_IT[clean]||WORD_IT[clean.replace(/s$/,'')]||w;
    return tr;
  }).filter(Boolean).join(' ').replace(/^./,c=>c.toUpperCase());
}

/* ---- Punto 12: Lista della spesa dalla dieta ---- */
function groceryList(){
  const meals=(st.dietPlan&&st.dietPlan.meals)||[];
  if(!meals.length)return toast('Genera prima il piano alimentare');
  const lines=['🛒 LISTA DELLA SPESA — FORMA METRA ('+new Date().toLocaleDateString('it-IT')+')',''.padEnd(50,'=')];
  meals.forEach(m=>{
    lines.push('');
    lines.push('▌ '+m.label+' — '+((m.dish&&m.dish.name)||''));
    if(m.dish&&m.dish.base)lines.push('  • '+m.dish.base);
  });
  lines.push('');
  lines.push('Nota: quantità indicative da adattare al fabbisogno (Sezione 4).');
  const text=lines.join('\n');
  $('#dc').innerHTML=`<button class="x" data-close aria-label="Chiudi">✕</button>
    <div style="display:grid;gap:10px">
      <h2 style="padding-right:40px">🛒 Lista della spesa</h2>
      <textarea readonly style="width:100%;height:44vh;background:var(--bg);color:var(--ink);border:1px solid var(--ln);border-radius:12px;padding:12px;font:13px/1.5 monospace">${esc(text)}</textarea>
      <div style="display:flex;gap:8px"><button class="btn" id="grocery-copy">📋 Copia</button><button class="btn o" data-close style="color:var(--pri)">Chiudi</button></div>
    </div>`;
  $('#dlg').showModal();
  $('#grocery-copy').addEventListener('click',()=>{const ta=$('#dc textarea');ta.select();try{document.execCommand('copy');toast('📋 Lista copiata negli appunti!');}catch(e){toast('Seleziona il testo e copia a mano');}});
}

/* ---- Punto 13: TTS + timer a schermo intero ---- */
function speak(txt){
  try{
    if(!st.audioFx||!('speechSynthesis' in window))return;
    const u=new SpeechSynthesisUtterance(txt);
    u.lang='it-IT';u.rate=1.05;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }catch(e){}
}
function toggleTimerFs(){
  const box=$('#timer-box');
  const on=box.classList.toggle('big');
  $('#timer-fs').textContent=on?'⤢':'⛶';
}

/* ---- Punto 15: Quiz di ripasso del giorno ---- */
function renderQuizReview(){
  const C=window.FORMA_CORSO; if(!C)return '';
  const done=C.moduli.filter(m=>st.corso&&st.corso[m.id]&&st.corso[m.id].done);
  if(!done.length)return '';
  const today=todayStr();
  const q=st.quizStreak||{day:'',streak:0};
  if(q.day===today){
    return `<div class="plan-info" style="margin-bottom:14px"><h4>🎯 Quiz di ripasso — già fatto oggi! 🔥 streak: ${q.streak} ${q.streak>=7?'(ottima costanza!)':''}</h4><p class="mu" style="margin:4px 0 0;font-size:12.5px">Torna domani per mantenere la serie.</p></div>`;
  }
  const m=done[Math.floor(Math.random()*done.length)];
  const qq=m.quiz[Math.floor(Math.random()*m.quiz.length)];
  window._reviewQ={ok:qq.ok,mod:m.t};
  return `<div class="plan-info" style="margin-bottom:14px">
    <h4>🎯 Quiz di ripasso del giorno 🔥 streak: ${q.streak||0}</h4>
    <p class="mu" style="margin:4px 0 8px;font-size:12.5px">Domanda dal modulo completato "${esc(m.t)}"</p>
    <p style="margin:0 0 8px;font-weight:600">${esc(qq.q)}</p>
    <div class="chips">${qq.opts.map((o,i)=>chip(`data-qzrev="${i}"`,esc(o))).join('')}</div>
    <p class="mu" id="qzrev-res" style="font-size:13px;margin:8px 0 0"></p>
  </div>`;
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-qzrev]');
  if(!b)return;
  const chosen=+b.dataset.qzrev;
  const q=window._reviewQ; if(!q)return;
  const res=$('#qzrev-res'); if(!res)return;
  const correct=chosen===q.ok;
  const today=todayStr();
  const qs=st.quizStreak||{streak:0};
  const yesterday=(()=>{const d=new Date();d.setDate(d.getDate()-1);return d.toISOString().slice(0,10);})();
  qs.streak=correct?(qs.day===yesterday?(qs.streak||0)+1:1):(qs.day===today?qs.streak:0);
  qs.day=today;
  st.quizStreak=qs;save();
  res.innerHTML=correct
    ?`✅ Corretto! 🔥 streak ripasso: ${qs.streak} — domani una nuova domanda.`
    :`❌ Non è quella: ripassa il modulo "${q.mod}" e riprova domani (la streak si mantiene rispondendo ogni giorno).`;
});

/* ============================================================================
   v16 — PANNELLI RUOLI: COACH (selettore clienti + schede + log),
   ALLENATO (codice + richieste push + consensi GDPR), CALENDARIO,
   CHAT PT↔ALLENATO, TELEMETRIA VERSO IL COACH.
   ============================================================================
   Direttive privacy (GDPR): la telemetria verso il coach viene sincronizzata
   SOLO per le categorie con consenso esplicito dell'allenato al momento del
   collegamento (accessi/durate, azioni sul sito, chat). Nessun consenso = no sync.
   ============================================================================ */
const ptChatUnsub=()=>{const had=chatMounts.length>0;stopPTChat();return had;}; /* v27fix: chiude TUTTE le chat montate */
const stopLinkWatch=()=>{if(linkUnsub){linkUnsub();linkUnsub=null;return true;}return false;};

/* ============================================================================
   v27/v29/v30 — STATI DI INTERFACCIA PER RUOLO + DUE VISTE
   v30: coach e allenato hanno ORA anche l'interfaccia completa "da individuale"
   tramite la barra di scelta in cima (sezione #mode-dash):
   - vista PRIVATA (predefinita): TUTTO il sito normalmente (sezioni 1-11,
     Coach AI, corso, normative) come un utente individuale;
   - vista CONDIVISIONE: la dashboard comunicativa del ruolo (coach: gestione
     clienti/profilo/log/chat — allenato: collegamento/consensi/chat) + le
     sezioni di lavoro da 1 a 8 + i Progressi (11 per l'utente) + le normative.
   - ospite / individuale: il sito resta come è (tutte le sezioni visibili).
   ============================================================================ */
function roleUIState(){
  if(!currentUser)return 'guest';
  if(st.role==='coach'){
    const mine=(st.clients||[]).filter(l=>l.status==='active'&&l.coach===currentUid);
    return mine.length?'coach-clients':'coach-empty';
  }
  if(st.role==='allenato'){
    const act=(st.clients||[]).find(l=>l.status==='active'&&l.athlete===currentUid);
    return act?'allenato-linked':'allenato-solo';
  }
  return 'individuale';
}
function currentViewMode(){
  return (st.viewMode==='condivisione'&&(st.role==='coach'||st.role==='allenato'))?'condivisione':'privata';
}
function applyRoleUI(){
  /* mappa definita QUI dentro (v27 fix): updateAuthUI viene chiamata anche
     all'avvio, PRIMA della riga dove prima stava la const (errore TDZ) */
  const CONDIV={
    'coach-empty':     ['coach-dash','privacy','termini'],
    'coach-clients':   ['coach-dash','crea','esercizi','scheda','calorie','acqua','cardio','strumenti','pesate','progressi','privacy','termini'],
    'allenato-solo':   ['athlete-dash','privacy','termini'],
    'allenato-linked': ['athlete-dash','crea','esercizi','scheda','calorie','acqua','cardio','strumenti','pesate','progressi','privacy','termini']
  };
  const state=roleUIState();
  const mode=currentViewMode();
  const vis=mode==='condivisione'?CONDIV[state]:null; /* privata = tutto (null) */
  document.body.dataset.roleState=state;
  document.body.dataset.viewMode=mode;
  /* v27/v29: le sezioni 9-11 (store/progressi/metodo) e le tre finali senza
     numero (ai-coach/privacy/termini) sono FUORI da <main> nel markup storico:
     il selettore copre entrambe le posizioni. v30: anche #mode-dash. */
  const SECS=$$('main section[id], body > section[id]');
  SECS.forEach(sec=>{
    if(sec.id==='mode-dash'){
      const show=!!currentUser&&(st.role==='coach'||st.role==='allenato');
      sec.style.display=show?'block':'none';return;
    }
    if(sec.id==='coach-dash'){
      sec.style.display=(mode==='condivisione'&&(state==='coach-empty'||state==='coach-clients'))?'block':'none';return;
    }
    if(sec.id==='athlete-dash'){
      sec.style.display=(mode==='condivisione'&&(state==='allenato-solo'||state==='allenato-linked'))?'block':'none';return;
    }
    if(!vis){sec.style.display='';return;} /* ospite/individuale/vista privata: tutto com'era */
    sec.style.display=vis.includes(sec.id)?'block':'none';
  });
  /* nav e hero: nascondi i link che puntano a sezioni non visibili */
  const hidden={};
  SECS.forEach(sec=>{if(sec.style.display==='none')hidden['#'+sec.id]=1;});
  if(hidden['#pesate'])hidden['#calendario']=1; /* il calendario vive dentro l'area personale */
  $$('#main-nav a[href^="#"], .hero a[href^="#"]').forEach(a=>{
    const h=a.getAttribute('href')||'';
    a.style.display=hidden[h]?'none':'';
  });
  /* v27: i gruppi del menu che sono rimasti SENZA link visibili si nascondono
     (es. "Allenamento" e "Misurazioni" per coach senza clienti / allenato solo) */
  $$('#main-nav .navg').forEach(gr=>{
    const links=[...gr.querySelectorAll('.navm a[href^="#"]')];
    const anyVisible=links.some(a=>a.style.display!=='none');
    gr.style.display=(links.length&&!anyVisible)?'none':'';
  });
}

function renderRolePanels(){
  renderRoleBanner();
  renderModeBar();
  renderLinkBox();
  renderCoachPanel();
  renderCalendar();
  renderChatSessions();
  updateNotifBadge();
  renderStoreWait();
  applyRoleUI(); /* v27: stati di interfaccia per ruolo; v30: due viste */
  const nb=$('#notif-btn'); if(nb)nb.style.display=currentUser?'inline-flex':'none';
}
/* v30 — BARRA DI SCELTA VISTA (Area privata / Condivisione): visibile solo ai
   ruoli coach e allenato collegati a un account. La scelta resta nel profilo
   (st.viewMode) quindi segue l'utente anche su altri dispositivi. */
function renderModeBar(){
  const sec=document.getElementById('mode-dash'); if(!sec)return;
  const show=!!currentUser&&(st.role==='coach'||st.role==='allenato');
  sec.style.display=show?'block':'none';
  if(!show)return;
  const mode=currentViewMode();
  sec.querySelectorAll('.mode-btn').forEach(b=>b.classList.toggle('on',b.dataset.mode===mode));
  const hint=sec.querySelector('.mode-hint');
  if(hint){
    const state=roleUIState();
    const HINTS={
      'privata':'🏠 Area privata: tutto il sito, come nella versione individuale.',
      'condivisione:coach-clients':'🤝 Condivisione: dashboard clienti + sezioni di lavoro (1-8) e progressi.',
      'condivisione:coach-empty':'🤝 Condivisione: dashboard per aggiungere e gestire i clienti.',
      'condivisione:allenato-linked':'🤝 Condivisione: pannello collegamento al coach + sezioni di lavoro (1-8) e progressi.',
      'condivisione:allenato-solo':'🤝 Condivisione: pannello per collegarti al tuo allenatore.'
    };
    hint.textContent=HINTS[mode+':'+state]||HINTS[mode]||'';
  }
}
function renderRoleBanner(){
  const el=$('#role-banner'); if(!el)return;
  if(!currentUser){el.innerHTML='';return;}
  if(!st.onboarded){
    const v=st.verification||{};
    const step=(v.done)
      ?'✅ Email verificata — manca solo il piano: scegli prova gratuita (7 giorni), Start (3 mesi 20 €), mensile o annuale e invia la richiesta.'
      :'verifica l\'email con il codice ricevuto, invia la richiesta del piano (prova gratuita / Start 3 mesi / mensile / annuale) e inserisci il codice PRO quando lo ricevi.';
    el.innerHTML=`<div class="weigh-banner" style="border-color:var(--pri)"><div><b>🎓 Completa l'attivazione:</b> ${step}</div><button class="btn" style="padding:7px 14px;font-size:13px" id="banner-onboard-btn">Continua</button></div>`;
  }else el.innerHTML='';
}

/* ---- ALLENATO: codice identificativo, richieste push, consensi ---- */
/* v25: la CONFERMA del collegamento è a prova di errore. La vecchia
   "diagnostica regole" è STATA RIMOSSA perché ingannevole: testava un
   documento dove coach = atleta = se stesso (passava sempre verde anche
   con regole vecchie/rotte) mentre la conferma vera falliva. Causa reale
   dei blocchi: se il documento links/{id} NON esiste più sul cloud
   (richiesta ritirata dal coach, pulizia, o sincronizzazione locale
   vecchia), l'update di merge diventa una CREAZIONE senza i campi
   coach/athlete → le regole la negano → permission-denied.
   Nuovo flusso:
   1) update normale del documento (caso sano);
   2) se fallisce, RICREAZIONE del documento COMPLETO con coach/athlete/
      users/consenso: l'atleta è tra i partecipanti (users[]) quindi le
      regole lo permettono — funziona anche se il documento non esiste;
   3) solo se anche la ricreazione è negata: messaggio breve con il
      rimedio (pubblicare le regole aggiornate in Console). */
async function confirmLinkRequest(id,cons){
  const l=(st.clients||[]).find(x=>x.id===id)||{};
  const patch={status:'active',confirmedAt:new Date().toISOString(),consenso:cons,schedaApplied:false};
  const syncLocal=()=>{
    /* v27: aggiorna SUBITO anche la copia locale: la richiesta confermata
       sparisce dalla lista "pending" senza attendere lo snapshot del cloud */
    const loc=(st.clients||[]).find(y=>y.id===id);
    if(loc){loc.status='active';loc.consenso=cons;loc.confirmedAt=patch.confirmedAt;loc.schedaApplied=false;}
  };
  try{
    await window.FormaCloud.saveLink(id,patch);
    syncLocal();
    return true;
  }catch(e1){
    const doc={
      coach:l.coach||'',coachName:l.coachName||'',
      athlete:l.athlete||currentUid||'',athleteName:l.athleteName||currentUser||'',
      users:[l.coach,currentUid].filter(Boolean),
      requestedBy:l.requestedBy||'coach',createdAt:l.createdAt||new Date().toISOString(),
      status:'active',confirmedAt:patch.confirmedAt,consenso:cons,schedaApplied:false
    };
    try{
      await window.FormaCloud.createLink(id,doc);
      syncLocal();
      console.warn('[FORMA] conferma: documento ricreato (update negato)',e1);
      return true;
    }catch(e2){
      console.warn('[FORMA] conferma collegamento fallita:',e1,e2);
      return false;
    }
  }
}
function genLinkCode(){
  const CH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c='FM-';for(let i=0;i<6;i++)c+=CH[Math.floor(Math.random()*CH.length)];
  return c;
}
async function ensureLinkCode(){
  if(!st.linkCode){
    st.linkCode=genLinkCode();
    save();
  }
  if(window.FormaCloud&&window.FormaCloud.available()&&currentUid){
    /* v20: il documento linkCodes include anche il RUOLO (self-dichiarato
       dall'atleta sul SUO documento): serve al coach per capire subito se
       l'atleta può confermare il collegamento (solo ruolo "Allenato"). */
    try{await window.FormaCloud.ensureLinkCode(st.linkCode,currentUid,currentUser,st.role||'individuale',cloudEmail);}catch(e){}
  }
  return st.linkCode;
}
function renderLinkBox(){
  const box=$('#link-box'),body=$('#link-body');
  if(!box||!body)return;
  const show=(st.role==='allenato'&&currentUser);
  box.style.display=show?'grid':'none';
  /* v22: la chat coach↔atleta è stata RIMOSSA dall'app (richiesta gestore).
     Restano: richiesta di collegamento, consensi, telemetria, scheda coach. */
  if(!show){renderLinkBox._sig=null;return;}
  const code=st.linkCode||'—';
  const links=st.clients||[];
  const pending=links.filter(l=>l.status==='pending'&&l.athlete===currentUid);
  const active=links.filter(l=>l.status==='active'&&l.athlete===currentUid);
  /* v27fix: ricostruisci il box SOLO se qualcosa di VISIBLE è cambiato.
     Ogni ricostruzione distruggerebbe la chat montata (flash "Caricamento…"
     e impressione di ricaricamento continuo). I campi volatile della chat
     (lastMsg e lastRead) non fanno parte della firma: un messaggio nuovo
     NON ricostruisce il box, la chat si aggiorna da sola col suo listener. */
  const sig=JSON.stringify([code,
    pending.map(l=>[l.id,l.coachName||'']),
    active.map(l=>[l.id,l.coachName||'',l.confirmedAt||'',JSON.stringify(l.consenso||{}),l.scheda?[String(l.scheda.updated||''),String(l.scheda.applied||'')]:null])
  ]);
  if(sig===renderLinkBox._sig)return;
  renderLinkBox._sig=sig;
  /* v30fix: salva i box delle chat VIVE prima della ricostruzione (vedi
     renderCoachPanel): la chat non si ricarica mai, si sposta nel nuovo slot */
  const liveAth=chatMounts.filter(x=>x.box&&x.box.isConnected&&body.contains(x.box));
  body.innerHTML=`
    <div class="code-box"><span>Il tuo codice identificativo:</span><b>${esc(code)}</b><button class="chip" id="link-copy-code" style="font-size:12px">📋 Copia</button></div>
    ${pending.map(l=>`
      <div class="link-req">
        <div>🔔 <b>${esc(l.coachName||'Un coach')}</b> ha chiesto di collegarsi al tuo profilo come allenatore.</div>
        <div class="consent-list">
          <b style="font-size:13px">Autorizzazioni (privacy/GDPR — decidi tu, per ogni monitoraggio):</b>
          <label><input type="checkbox" data-cons="accessi" checked><span>📅 Accessi e durata delle sessioni</span></label>
          <label><input type="checkbox" data-cons="azioni" checked><span>🛠 Azioni puntuali sul sito (esercizi aperti, schede modificate, test tentati, completamenti)</span></label>
          <label><input type="checkbox" data-cons="report" checked><span>📊 Report settimanale (sessioni, tonnellaggio, ultima pesata)</span></label>
          <label><input type="checkbox" data-cons="chat" checked><span>💬 Chat con l'allenatore (messaggi con data e ora, visibili solo a voi due)</span></label>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn" data-link-confirm="${l.id}">✅ Confermo il collegamento</button>
          <button class="chip" data-link-reject="${l.id}" style="color:var(--hl)">✕ Rifiuta</button>
        </div>
      </div>`).join('')}
    ${active.map(l=>`
      <div class="link-req" style="border-color:var(--ok)">
        <div>🤝 Collegamento attivo con <b>${esc(l.coachName||'coach')}</b> (dal ${(l.confirmedAt||'').slice(0,10)||'—'})
        ${l.consenso?`<div class="mu" style="font-size:12px;margin-top:4px">Consensi attivi: ${Object.keys(l.consenso).filter(k=>l.consenso[k]).map(k=>({accessi:'accessi',azioni:'azioni sul sito',chat:'chat'})[k]).join(', ')||'nessuno'}</div>`:''}
        ${(l.scheda&&l.scheda.updated&&!l.scheda.applied)?`<div style="margin-top:8px">📥 Il coach ha aggiornato la tua scheda (${new Date(l.scheda.updated).toLocaleString('it-IT')}): <button class="btn" style="padding:7px 14px;font-size:13px" data-link-apply="${l.id}">Applica la scheda del coach</button></div>`:''}
        </div>
        ${l.consenso&&l.consenso.chat?`<div id="athlete-chat-${l.id}" style="margin-top:10px"></div>`:''}
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="chip" data-link-revoke="${l.id}" style="color:var(--hl)">✕ Revoca il collegamento</button>
        </div>
      </div>`).join('')}
    ${!pending.length&&!active.length?`<p class="mu" style="font-size:13px">Nessun collegamento attivo: invia al tuo allenatore la tua EMAIL oppure il tuo codice <b>${esc(code)}</b> (basta uno dei due: il coach ti troverà e ti invierà la richiesta Push — deciderai tu le autorizzazioni di monitoraggio).</p>`:''}
  `;
  /* v24: monto la chat per i collegamenti attivi con consenso chat.
     La stanza è l'unione ordinata dei due UID: identica su entrambi i lati.
     v27fix: renderPTChat mantiene la chat viva (niente rimonta a ogni
     snapshot dei collegamenti) e qui chiudiamo le chat rimaste orfane.
     v30fix: il box vivo sopravvive alla ricostruzione del box (liveAth). */
  active.forEach(l=>{
    if(l.consenso&&l.consenso.chat){
      const slot=document.getElementById('athlete-chat-'+l.id);
      if(slot){
        const alive=liveAth.find(x=>x.conv===convId(l.coach,l.athlete));
        if(alive){slot.appendChild(alive.box);alive.slot=slot;}
        else renderPTChat(slot,l);
      }
    }
  });
  pruneChatMounts();
}

/* ---- COACH: selettore clienti in alto alla dashboard ---- */
function renderCoachPanel(){
  const wrap=$('#coach-wrap'); if(!wrap)return;
  const show=(st.role==='coach'&&currentUser);
  wrap.style.display=show?'block':'none';
  if(!show){wrap.innerHTML='';return;}
  const links=st.clients||[];
  const mine=links.filter(l=>l.status==='active'&&l.coach===currentUid);
  const pending=links.filter(l=>l.status==='pending'&&l.coach===currentUid);
  const sel=mine.find(l=>l.id===selClient)||mine[0];
  /* v30fix: PRIMA di ricostruire, salva i box delle chat VIVE dentro questo
     pannello: dopo il render vengono re-inseriti nel nuovo slot SENZA
     rimonta (listener e cronologia restano: i messaggi continuano ad
     arrivare anche mentre il pannello si aggiorna, es. con nuovi log). */
  const liveChats=chatMounts.filter(x=>x.box&&x.box.isConnected&&wrap.contains(x.box));
  wrap.innerHTML=`
    <div class="coach-bar">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div><h3 style="margin:0">🎯 Dashboard Coach</h3><p class="mu" style="margin:2px 0 0;font-size:13px">Selettore clienti, schede, log attività e report (solo clienti collegati con consenso)</p></div>
        <button class="btn" id="coach-add-btn" style="padding:8px 16px;font-size:13px">+ Aggiungi cliente</button>
      </div>
      ${(st.coachTemplates||[]).length||true?`<div class="coach-sel">
        <b style="font-size:12.5px">📄 Modelli:</b>
        ${(st.coachTemplates||[]).length?(st.coachTemplates.map(t=>`<span class="client-chip" style="cursor:default">📄 ${esc(t.name)} <button class="chip sq" data-tpl-apply="${t.id}" title="Applica al cliente selezionato" style="margin-left:4px">➜</button><button class="chip sq" data-tpl-del="${t.id}" title="Elimina modello" style="margin-left:2px">✕</button></span>`).join('')):'<span class="mu" style="font-size:12.5px">Nessun modello salvato.</span>'}
        <button class="chip" id="tpl-save-btn" style="font-size:12px" title="Salva come modello la scheda che stai modificando (del cliente o la tua)">💾 Salva modello dalla scheda aperta</button>
      </div>`:''}
      <div class="coach-sel" id="coach-sel">
        ${pending.map(l=>`<span class="client-chip" style="border-style:dashed">⏳ ${esc(l.athleteName||'Atleta')} — richiesta inviata</span>`).join('')}
        ${mine.map(l=>`<button class="client-chip${sel&&sel.id===l.id?' on':''}" data-coach-sel="${l.id}">${esc(l.athleteName||'Cliente')} <span class="cstat ok">attivo</span></button>`).join('')}
        ${!mine.length&&!pending.length?'<span class="mu" style="font-size:13px">Nessun cliente collegato: usa "+ Aggiungi cliente" e inserisci il codice identificativo dell\'atleta (lo trova in Area Personale → Collegamento allenatore).</span>':''}
      </div>
      ${sel?coachClientHTML(sel):''}
    </div>`;
  /* v24: dopo il render, monto la chat col cliente selezionato (SOLO se ha
     dato il consenso chat: la stanza è l'unione ordinata dei due UID).
     v27fix: se la chat è già viva (pannello ri-renderizzato) viene SPOSTATA
     nel nuovo slot senza rimonta né ricarica; le chat orfane vengono chiuse.
     v30fix: il box vivo sopravvive alla ricostruzione del pannello (liveChats). */
  if(sel&&sel.consenso&&sel.consenso.chat){
    const slot=document.getElementById('coach-chat-'+sel.id);
    if(slot){
      const alive=liveChats.find(x=>x.conv===convId(sel.coach,sel.athlete));
      if(alive){slot.appendChild(alive.box);alive.slot=slot;}
      else renderPTChat(slot,sel);
    }
  }
  pruneChatMounts();
}
function coachClientHTML(l){
  const logs=(l.logs||[]).slice().reverse().slice(0,60);
  const cons=l.consenso||{};
  return `<div style="background:var(--bg);border:1px solid var(--ln);border-radius:16px;padding:14px;display:grid;gap:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <b>${esc(l.athleteName||'Cliente')}</b>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn" style="padding:7px 14px;font-size:13px" data-coach-open="${l.id}">✏️ Modifica scheda</button>
        <button class="chip" data-coach-revoke="${l.id}" style="color:var(--hl)">✕ Revoca</button>
      </div>
    </div>
    <div class="mu" style="font-size:12.5px">Consensi dell'atleta: ${Object.keys(cons).filter(k=>cons[k]).map(k=>({accessi:'📅 accessi/durate',azioni:'🛠 azioni sul sito',chat:'💬 chat',report:'📊 report settimanale'})[k]).join(' • ')||'nessuno'}</div>
    ${l.weekReport?`<div class="pi-card" style="background:var(--pan)"><b>📈 Report settimanale</b> (aggiornato ${l.weekReport.at?new Date(l.weekReport.at).toLocaleString('it-IT'):'—'}): ${l.weekReport.sessions||0} sessioni (settimana scorsa: ${l.weekReport.prevSessions||0}) • tonnellaggio ${(l.weekReport.volume||0).toLocaleString('it-IT')} kg (prec: ${(l.weekReport.prevVolume||0).toLocaleString('it-IT')})${l.weekReport.weight?` • ultima pesata: ${l.weekReport.weight} kg (${l.weekReport.weightDate||''})`:''}${l.weekReport.weeklyVol!==undefined?`<br><b>🏋️ Sfida volume:</b> ${(l.weekReport.weeklyVol||0).toLocaleString('it-IT')} / ${(l.weekReport.volGoal||12000).toLocaleString('it-IT')} kg<div class="prog-bar" style="margin-top:6px"><i style="width:${Math.max(0,Math.min(100,Math.round((l.weekReport.weeklyVol||0)/(l.weekReport.volGoal||12000)*100)))}%"></i></div>`:''}${l.weekReport.petNome?`<br><span class="mu" style="font-size:12px">🧸 Aderenza: streak ${l.weekReport.petStreak||0} giorni con ${(l.weekReport.petNome||'').replace(/<[^>]*>/g,'')}</span>`:''}</div>`:''}
    ${cons.azioni||cons.accessi?`
    <div>
      <b style="font-size:13px">📋 Log attività (ultimi eventi${cons.accessi?', accessi':''})</b>
      <div class="log-list" style="margin-top:8px">
        ${logs.length?logs.map(e=>`<div class="log-item"><span>${esc({accesso:'🔑',sessione:'⏱',openEx:'📖',schedaMod:'✏️',gen:'⚡',addEx:'➕',testCorso:'📝',completamento:'🏆',logout:'🚪'}[e.tipo]||'•')} ${esc(e.det||e.tipo)}</span><span class="mu">${e.t?new Date(e.t).toLocaleString('it-IT'):'—'}</span></div>`).join(''):'<div class="mu" style="font-size:12px">Nessun evento ricevuto ancora (l\'atleta li sincronizza automaticamente con i consensi attivi).</div>'}
      </div>
    </div>`:'<p class="mu" style="font-size:12.5px">🔒 L\'atleta non ha concesso l\'autorizzazione ai log: non ricevi telemetria.</p>'}
    ${cons.chat?`<div><b style="font-size:13px">💬 Chat col cliente (consentita dall\'atleta)</b><div id="coach-chat-${l.id}" style="margin-top:8px"></div></div>`:'<p class="mu" style="font-size:12.5px">💬 La chat con questo cliente è disattivata: lui/lei non ha dato il consenso. Può attivarla dalla sua Area Personale riconfermando i consensi.</p>'}
  </div>`;
}
async function coachAddClient(){
  if(!(window.FormaCloud&&window.FormaCloud.available()))return toast('Serve il cloud attivo per collegare clienti');
  const inp=prompt('Collega un atleta: inserisci la sua EMAIL oppure il suo CODICE IDENTIFICATIVO (FM-XXXXXX).\nL\'atleta trova entrambi in Area Personale → "Collegamento allenatore".');
  if(!inp)return;
  const clean=String(inp).trim();
  try{
    let rec=null;
    if(clean.includes('@')){
      /* v24 PAIRING VIA EMAIL: cerco nella directory linkCodes (email in
         minuscolo). L'atleta deve aver aperto l'app almeno una volta col
         ruolo Allenato, così la sua email è nella directory. */
      rec=await window.FormaCloud.findLinkCodeByEmail(clean);
      if(!rec)return toast('Nessun atleta trovato con email '+clean+': deve aver aperto l\'app e generato il suo codice di collegamento.');
    }else{
      rec=await window.FormaCloud.getLinkCode(clean.toUpperCase());
      if(!rec)return toast('Codice non trovato: controlla con l\'atleta');
    }
    if(!rec.uid)return toast('Documento incompleto: chiedi all\'atleta di riaprire l\'app e riprova.');
    if(rec.uid===currentUid)return toast('Non puoi collegarti a te stesso');
    /* v24: l'ID della stanza chat/link è l'UNIONE ORDINATA dei due UID —
       identica per entrambi i lati, non serve scambiarla. */
    const id=convId(currentUid,rec.uid);
    /* v27: NON riscrivere un collegamento esistente: se è ATTIVO non si invia
       nulla (niente richiesta fantasma), se è già PENDING non si resetta.
       Prima la ricreazione riportava il collegamento attivo a "pending": la
       richiesta sembrava permanere anche dopo la conferma dell'atleta. */
    const existing=await window.FormaCloud.getLink(id).catch(()=>null);
    if(existing&&existing.status==='active')return toast('🤝 Collegamento GIÀ attivo con questo atleta: nessuna nuova richiesta necessaria');
    if(existing&&existing.status==='pending')return toast('⏳ Richiesta già inviata e in attesa della conferma dell\'atleta');
    await window.FormaCloud.createLink(id,{coach:currentUid,coachName:currentUser,athlete:rec.uid,athleteName:rec.name||'Atleta',users:[currentUid,rec.uid],status:'pending',requestedBy:'coach',createdAt:new Date().toISOString()});
    /* v20: l'atleta vede il box di conferma SOLO con ruolo "Allenato". Il ruolo
       è scritto dall'atleta nel SUO documento linkCodes (leggibile ai coach):
       nessuna lettura di users/{uid} altrui (sarebbe permission-denied). */
    if(rec.role&&rec.role!=='allenato')toast('⚠️ Richiesta inviata, ma '+(rec.name||'l\'atleta')+' ha il ruolo "'+roleName(rec.role)+'": per confermare il collegamento deve avere il ruolo "Allenato" (si sceglie alla registrazione, una volta sola).');
    else toast('🔔 Richiesta Push inviata a '+(rec.name||'atleta')+': sarà attiva SOLO dopo la sua conferma esplicita.');
    track('link','richiesta inviata a '+(rec.name||clean));
  }catch(e){console.warn(e);toast('⚠️ Invio richiesta non riuscito: '+String(e.message||e).slice(0,60));}
}
async function coachRevoke(id){
  if(!confirm('Revocare il collegamento con questo cliente?'))return;
  try{await window.FormaCloud.deleteLink(id);toast('Collegamento revocato');}catch(e){toast('⚠️ '+String(e.message||e).slice(0,50));}
}
/* Coach apre e modifica la scheda del cliente */
function openClientScheda(id,noScroll){
  const l=(st.clients||[]).find(x=>x.id===id); if(!l)return toast('Cliente non trovato');
  const scheda=(l.scheda&&l.scheda.plan&&l.scheda.plan.length)?{plan:l.scheda.plan,day:l.scheda.day||0}:{plan:[{n:'Giorno 1',x:[]}],day:0};
  coachView={linkId:id,name:l.athleteName||'Cliente',plan:JSON.parse(JSON.stringify(scheda.plan)),day:scheda.day||0};
  try{sessionStorage.setItem('forma_coachView',id);}catch(e){}
  plan();
  if(!noScroll)$('#scheda').scrollIntoView({behavior:'smooth'});
  toast('✏️ Stai modificando la scheda di '+(l.athleteName||'cliente'));
}
let clientSchedaTimer=null;
function saveClientScheda(silent){
  if(!coachView)return;
  const doSave=()=>{
    if(window.FormaCloud&&window.FormaCloud.available()){
      window.FormaCloud.saveLinkScheda(coachView.linkId,{plan:coachView.plan,day:coachView.day,updated:new Date().toISOString(),applied:false})
        .then(()=>{if(!silent)toast('💾 Scheda salvata sul cliente: la vedrà con il pulsante "Applica la scheda del coach"');})
        .catch(e=>{if(!silent)toast('⚠️ Salvataggio su cloud non riuscito: '+String(e.message||e).slice(0,50));});
    }else if(!silent)toast('Serve il cloud attivo per salvare la scheda sul cliente');
    track('schedaMod','scheda cliente aggiornata');
  };
  if(silent){ // autosave durante la modifica: al massimo una scrittura ogni 8s
    clearTimeout(clientSchedaTimer);
    clientSchedaTimer=setTimeout(doSave,8000);
  }else{clearTimeout(clientSchedaTimer);doSave();}
}
function closeClientScheda(){
  coachView=null;
  try{sessionStorage.removeItem('forma_coachView');}catch(e){}
  plan();toast('Tornato alla tua scheda');
}
function applyCoachScheda(id){
  const l=(st.clients||[]).find(x=>x.id===id); if(!l||!l.scheda||!l.scheda.plan)return toast('Nessuna scheda del coach trovata');
  try{sessionStorage.removeItem('forma_coachView');}catch(e){}
  if(!confirm('Applicare la scheda del coach? Sostituirà la scheda attuale (le tue schede restano nell\'archivio multi-scheda).'))return;
  coachView=null;
  st.plan=JSON.parse(JSON.stringify(l.scheda.plan));st.day=l.scheda.day||0;
  syncScheda();save();
  l.scheda=Object.assign({},l.scheda||{},{applied:true});
  if(window.FormaCloud&&window.FormaCloud.available()){window.FormaCloud.saveLink(id,{scheda:l.scheda}).catch(()=>{});}
  save();
  renderLinkBox();
  plan();toast('📥 Scheda del coach applicata!');
}

/* ---- Telemetria verso il coach (solo consenso) ---- */
function syncTelemetryToCoach(){
  if(!currentUid||!(window.FormaCloud&&window.FormaCloud.available()))return;
  const now=Date.now();
  if(now-lastTelemetrySync<20000)return;
  const l=(st.clients||[]).find(x=>x.status==='active'&&x.athlete===currentUid);
  if(!l)return;
  const cons=l.consenso||{};
  const patch={};
  const allowedT=cons.azioni?['openEx','schedaMod','gen','addEx','testCorso','completamento']:[];
  if(cons.accessi)allowedT.push('accesso','sessione','logout');
  const logs=(st.telemetry||[]).filter(e=>allowedT.includes(e.tipo)).slice(-120);
  patch.logs=logs;
  /* v17d: report settimanale con consenso dedicato */
  if(cons.report)patch.weekReport=computeWeekReport();
  lastTelemetrySync=now;
  window.FormaCloud.saveLink(l.id,patch).catch(()=>{});
}

/* ---- CHAT PT ↔ ALLENATO (persistente, con stato di lettura) ---- */
function convId(a,b){return [a,b].sort().join('__');}
/* v24 — CHAT SELF-HOSTED (ricostruita secondo il piano):
   - STANZA = unione ORDINATA dei due UID (convId): identica per coach e atleta,
     calcolata da entrambi senza scambio di informazioni;
   - privacy: le regole Firestore v21 ammettono SOLO i due partecipanti
     (users[] nel documento conversazione) e il consenso chat dell'atleta;
   - timestamp su ogni messaggio + ricevute di lettura;
   - notifiche: toast in-app se la pagina è in primo piano, Notifica desktop
     (Notification API, senza servizi esterni) se è in background;
   - XSS: tutto il testo utente passa sempre da esc(). */
/* v27fix — REGISTRO dei montaggi chat: ogni chat viva è tracciata qui.
   Serve a eliminare il bug del "ricaricamento infinito":
   prima ogni snapshot dei collegamenti ricostruiva l'interfaccia RIMONTANDO
   la chat, e ogni snapshot chat chiamava markRead che RISCRIVEVA il documento
   links -> nuovo snapshot dei collegamenti -> nuova rimonta -> nuovo markRead:
   un loop infinito di scritture e re-render (la pagina sembrava ricaricarsi
   all'infinito appena si mandava un messaggio, specie nel box consensi).
   Ora: la chat VIVA non si rimonta mai, e markRead parte SOLO quando arriva
   davvero un messaggio nuovo dell'altra persona (una sola scrittura). */
const chatMounts=[]; /* {conv, slot, box, unsub, onVis} */
function pruneChatMounts(){
  for(let i=chatMounts.length-1;i>=0;i--){
    const x=chatMounts[i];
    if(!x.box.isConnected){ /* il contenitore è stato ricostruito: chat morta */
      try{x.unsub();}catch(e){}
      if(x.onVis)try{document.removeEventListener('visibilitychange',x.onVis);}catch(e){}
      chatMounts.splice(i,1);
    }
  }
}
function renderPTChat(slot,link){
  if(!slot)return;
  const conv=convId(link.coach,link.athlete);
  const myRole=currentUid===link.coach?'coach':'athlete';
  const otherName=myRole==='coach'?(link.athleteName||'atleta'):(link.coachName||'coach');
  /* 1) già montata e VIVA in questo slot: non toccare nulla (niente rimonta,
        niente "Caricamento messaggi…", nessun listener doppio) */
  if(chatMounts.some(x=>x.conv===conv&&x.slot===slot&&x.box.isConnected))return;
  /* 2) montata viva ALTROVE (il pannello è stato ri-renderizzato): SPOSTA il
        box nella nuova posizione mantenendo listener e cronologia: la chat non
        si ricarica mai visivamente */
  const alive=chatMounts.find(x=>x.conv===conv&&x.box.isConnected&&x.slot!==slot);
  if(alive){
    pruneChatMounts();
    slot.dataset.ptConv=conv;
    slot.appendChild(alive.box);
    alive.slot=slot;
    return;
  }
  /* 3) smonta le chat morte (slot ricostruiti) per liberare i listener */
  pruneChatMounts();
  if(!(window.FormaCloud&&window.FormaCloud.available())){slot.innerHTML='<p class="mu">Serve il cloud attivo per la chat.</p>';return;}
  slot.dataset.ptConv=conv;
  slot.innerHTML=`
    <div class="pt-chat-box">
      <div class="pt-msgs"><div class="mu" style="text-align:center;font-size:12px">Caricamento messaggi…</div></div>
      <form class="pt-in pt-form">
        <input type="text" class="pt-q" placeholder="Messaggio a ${esc(otherName)}…" maxlength="800" required>
        <button type="submit" class="btn" style="padding:8px 16px">Invia ➤</button>
        <button type="button" class="chip pt-notify" title="Attiva gli avvisi del browser quando arriva un messaggio mentre hai la pagina in background">🔔 Avvisi</button>
      </form>
      <p class="mu" style="font-size:10.5px;margin:0">Messaggi salvati con data e ora, consultabili solo da te e da ${esc(otherName)} (stanza ${esc(convId(link.coach,link.athlete)).slice(0,9)}…•…). Il consenso chat può essere revocato quando vuoi.</p>
    </div>`;
  const box=slot.querySelector('.pt-chat-box'); if(!box)return;
  /* Stanza = unione ordinata dei due UID (stesso identificatore sui due lati) */
  let lastSeenTs=0;
  let markedReadTs=0;      /* ultimo messaggio dell'altro già segnato come letto */
  let pendingReadTs=0;     /* da segnare appena la pagina torna in primo piano */
  const notifyDesktop=(m)=>{
    /* Notifica SOLO se la pagina è in background e il permesso è concesso */
    try{
      if(!document.hidden)return;
      if(!('Notification' in window)||Notification.permission!=='granted')return;
      if(m.who===myRole)return;
      new Notification('💬 '+otherName,{body:String(m.text||'').slice(0,120),tag:'forma-chat-'+conv});
    }catch(e){}
  };
  const doMarkRead=ts=>{try{window.FormaCloud.markRead(conv,myRole,ts).catch(()=>{});}catch(e){}};
  const onVis=()=>{try{if(!document.hidden&&pendingReadTs>markedReadTs){markedReadTs=pendingReadTs;doMarkRead(pendingReadTs);}}catch(e){}};
  document.addEventListener('visibilitychange',onVis);
  /* v30fix — LE CAUSE dei "messaggi che non arrivano più":
     1) il listener nasceva PRIMA che la stanza chat/{convId} esistesse: le
        regole negano la lettura della sottocollezione se il documento padre
        manca (get() su parentUsers fallisce) -> onSnapshot moriva con
        permission-denied e NON ripartiva più finché non si riapriva la
        sezione. Ora la stanza viene CREATA (ensureChatConv, setDoc merge
        idempotente) PRIMA di attaccare l'ascolto;
     2) dopo un errore (rete, permessi) il listener restava morto per sempre:
        ora si riattacca da solo fino a 3 volte (con pausa crescente);
     3) il box vivo viene PRESERVATO quando i pannelli si ri-renderizzano
        (vedi renderCoachPanel/renderLinkBox v30): niente rimontaggi che
        interrompono l'ascolto proprio quando arriva un messaggio. */
  const convUsers=[link.coach,link.athlete].filter(Boolean);
  const mount={conv,slot,box,unsub:null,onVis};
  chatMounts.push(mount);
  let chatRetries=0;
  const startWatch=()=>{
    if(!box.isConnected)return; /* il pannello è stato ricostruito nel frattempo */
    try{
      mount.unsub=window.FormaCloud.watchChat(conv,msgs=>{
    const msgBox=slot.querySelector('.pt-msgs'); if(!msgBox||!box.isConnected)return; /* slot ricostruito: la chat verrà rimontata pulita */
    const lastRead=myRole==='coach'?(link.lastReadAthlete||0):(link.lastReadCoach||0);
    msgBox.innerHTML=msgs.length?msgs.map(m=>{
      const mine=m.who===myRole;
      const read=mine&&(m.ts<=lastRead);
      return `<div class="pt-msg ${m.who}">${esc(m.text)}${m.ts?`<span class="msg-time${mine&&!read?' unread':''}">${new Date(m.ts).toLocaleString('it-IT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}${mine?(read?' • letto':' • inviato'):''}</span>`:''}</div>`;
    }).join(''):'<div class="mu" style="text-align:center;font-size:12px">Nessun messaggio: scrivi il primo 👋</div>';
    msgBox.scrollTop=msgBox.scrollHeight;
    /* v27fix: segna come letti i messaggi dell'ALTRO SOLO quando arriva
       davvero un messaggio nuovo (prima: markRead(Date.now()) a OGNI snapshot
       -> riscrittura del link -> loop di ricaricamento infinito). Il valore
       scritto è il timestamp DEL messaggio (stabile): riscriverlo non produce
       mai cambiamenti e quindi non genera nuovi snapshot. */
    const lastOther=msgs.filter(m=>m.who!==myRole).slice(-1)[0];
    const otherTs=lastOther&&lastOther.ts?lastOther.ts:0;
    if(otherTs>markedReadTs){
      if(!document.hidden){markedReadTs=otherTs;doMarkRead(otherTs);}
      else pendingReadTs=otherTs; /* in background: si segna al ritorno in primo piano */
    }
    /* v24: notifica desktop per i messaggi NUOVI arrivati mentre la pagina
       era in background (il listener resta vivo anche a scheda nascosta). */
    const latest=msgs[msgs.length-1];
    if(latest&&latest.ts&&lastSeenTs&&latest.ts>lastSeenTs&&latest.who!==myRole){
      notifyDesktop(latest);
      if(document.hidden){ /* badge titolo: (1) FORMA */
        try{document.title='(1) FORMA 400';}catch(e){}
      }
    }
    if(latest&&latest.ts)lastSeenTs=latest.ts;
    if(!document.hidden)try{document.title='FORMA 400 v17 – Schede, Libreria Completa, Dieta Su Misura & AI Coach';}catch(e){}
  },err=>{
        console.warn('[FORMA] watchChat:',err);
        if(box.isConnected&&chatRetries<3){
          chatRetries++;
          setTimeout(()=>{
            if(!box.isConnected)return;
            try{if(mount.unsub){mount.unsub();mount.unsub=null;}}catch(e){}
            try{window.FormaCloud.ensureChatConv(conv,convUsers).catch(()=>{}).then(()=>startWatch());}catch(e){startWatch();}
          },600*chatRetries);
        }
      });
    }catch(e){console.warn('[FORMA] watchChat:',e);}
  };
  try{
    window.FormaCloud.ensureChatConv(conv,convUsers).catch(()=>{}).then(()=>startWatch());
  }catch(e){startWatch();}
  const form=slot.querySelector('.pt-form'); if(!form)return;
  slot.querySelector('.pt-notify')?.addEventListener('click',()=>{
    try{
      if(!('Notification' in window))return toast('Il tuo browser non supporta le notifiche');
      Notification.requestPermission().then(p=>{
        toast(p==='granted'?'🔔 Avvisi desktop attivati: ti avvisiamo anche con la pagina in background':p==='denied'?'Avvisi bloccati dal browser (li puoi riattivare nelle impostazioni del sito)':'Permesso non concesso');
      });
    }catch(e){}
  });
  form.addEventListener('submit',ev=>{
    ev.preventDefault();
    const inp=slot.querySelector('.pt-q'); if(!inp)return;
    const txt=inp.value.trim(); if(!txt)return;
    inp.value='';
    /* v30fix: se l'invio fallisce (es. stanza non ancora creata o rete), riprova
       UNA volta dopo aver ricreato la conversazione prima di arrendersi. */
    const send=retry=>window.FormaCloud.sendChatMsg(conv,{who:myRole,text:txt,ts:Date.now(),name:currentUser})
      .then(()=>{track('chat','messaggio a '+otherName);})
      .catch(e=>{
        if(retry){toast('⚠️ Invio non riuscito: '+String(e.message||e).slice(0,50));return;}
        try{window.FormaCloud.ensureChatConv(conv,convUsers).catch(()=>{}).then(()=>send(true));}catch(e2){toast('⚠️ Invio non riuscito: '+String(e.message||e).slice(0,50));}
      });
    send(false);
  });
}
function stopPTChat(){
  chatMounts.forEach(x=>{
    try{x.unsub();}catch(e){}
    if(x.onVis)try{document.removeEventListener('visibilitychange',x.onVis);}catch(e){}
  });
  chatMounts.length=0;
}

/* ============================================================================
   v24 — FEATURE DA UTENTE PALESTRATO
   1) Mascotte + protocollo di REDEZIONE (5 giorni di fila di attività minima)
   2) SFIDA VOLUME SETTIMANALE (tonnellaggio, obiettivo, barra condivisa col coach)
   3) SESSIONE IN CORSO: riprendi dove eri (salvataggio rapido dello stato)
   4) ESERCIZI ALTERNATIVI per muscolo + attrezzatura disponibile (freedb)
   5) MOTORE NUTRIZIONE per-100g: macro desiderati → grammi esatti
      (matrice proprietaria + ricerca Open Food Facts, tutto self-hosted)
   ============================================================================ */

/* ---- 3) SESSIONE IN CORSO (salvataggio rapido) ----
   Le serie spuntate sono già salvate nel piano (r.sets/r.done su cloud):
   qui registriamo SOLO "stai allenandoti adesso sul giorno X" per poter
   proporre al reload di RIPRENDERE la sessione invece di ripartire da zero. */
function markSessionActive(){
  try{
    if(coachView)return;
    st.sessione={day:DAY(),ts:Date.now(),date:todayStr()};
    save();
  }catch(e){}
}
function sessionClear(){
  try{if(st.sessione){st.sessione=null;save();}}catch(e){}
}
function resumeSessionHint(){
  try{
    const s=st.sessione;
    if(!s||!currentUser)return;
    if(s.date!==todayStr()){sessionClear();return;}
    const P=PLAN();
    if(!P||!P[s.day])return;
    const done=(P[s.day].x||[]).filter(r=>r.done).length;
    if(!done)return;
    setTimeout(()=>toast('🏋️ Sessione di oggi in corso su «'+P[s.day].n+'» ('+done+' serie già spuntate): torni alla scheda e continua da lì!'),1500);
  }catch(e){}
}

/* ---- 1) MASCOTTE v25 + PALLINO LATERALE INTERATTIVO ----
   Regole (richieste dall'utente):
   - l'animale NON è generico: si SCEGLIE la specie, si dà il nome e si cura
     OGNI giorno (1 allenamento salvato oppure check-in onesto);
   - il CANE scappa dopo 2 allenamenti programmati saltati DI FILA
     (i giorni reali della settimana assegnati alla scheda);
   - le altre specie scappano dopo PET_ESCAPE_DAYS giorni senza cure;
   - chi scappa torna SOLO dopo uno streak di cura di 2 settimane
     (PET_RETURN_STREAK = 14 giorni di fila). */

/* v25 — GIORNI DELLA SETTIMANA LOGICI: ogni giorno della scheda ottiene un
   giorno reale della settimana in base al numero di sessioni (canonico per
   frequenza: 3x = lun/mer/ven, 4x = upper-lower lun/mar/gio/ven, ecc.). */
const WEEKDAY_FULL=['Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato','Domenica'];
function planWeekdays(n){
  const MAP={1:[0],2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,3,4],6:[0,1,2,3,4,5],7:[0,1,2,3,4,5,6]};
  const k=Math.max(0,Math.min(7,+n||0));
  return MAP[k]||[0,1,2,3,4,5,6];
}
/* giorni della settimana (getDay: 0=Dom) su cui cadono le sessioni della scheda */
function scheduledJsDays(){
  const P=PLAN();
  if(!P||!P.length)return [];
  return planWeekdays(P.length).map(i=>(i+1)%7); /* CAL 0=Lunedì → getDay()=1 */
}
/* allenamenti programmati saltati DI FILA (dal giorno precedente a oggi):
   conta i giorni programmati passati senza nessun allenamento salvato.
   v25: non guarda MAI oltre p.freshFrom (giorno di adozione o di ritorno
   dalla fuga) — il passato prima del ritorno non punisce di nuovo. */
function missedScheduledWorkouts(){
  const sched=scheduledJsDays();
  if(!sched.length)return 0;
  const done={};
  (st.history||[]).forEach(h=>{
    if(h.ts)done[new Date(h.ts).toISOString().slice(0,10)]=1;
    else if(h.date)done[h.date]=1;
  });
  const from=(st.pet&&st.pet.freshFrom)||'';
  const day=new Date();day.setDate(day.getDate()-1);
  let miss=0;
  for(let i=0;i<21;i++){
    const iso=day.toISOString().slice(0,10);
    if(from&&iso<from)break;
    if(sched.includes(day.getDay())){
      if(done[iso])break;
      miss++;
      if(miss>=2)break;
    }
    day.setDate(day.getDate()-1);
  }
  return miss;
}

function petDates(){
  const out={};
  (st.history||[]).forEach(h=>{
    if(h.ts)out[new Date(h.ts).toISOString().slice(0,10)]=1;
    else if(h.date)out[h.date]=1;
  });
  Object.assign(out,st.petCheck||{});
  return out;
}
function petStreak(){
  const d=petDates();
  let s=0;
  const day=new Date();
  const iso=x=>x.toISOString().slice(0,10);
  if(!d[iso(day)])day.setDate(day.getDate()-1);
  while(d[iso(day)]){s++;day.setDate(day.getDate()-1);}
  return s;
}
function petDaysSince(){
  const d=petDates(),iso=x=>x.toISOString().slice(0,10);
  const day=new Date();
  for(let i=0;i<60;i++){if(d[iso(day)])return i;day.setDate(day.getDate()-1);}
  return 60;
}
/* normalizza lo stato (migra i dati vecchi senza perdere nulla) */
function petNormalize(){
  const p=st.pet;
  if(!p)return null;
  if(typeof p.specie!=='number')p.specie=((typeof p.idx==='number')?p.idx:0)%PET_SPECIE.length;
  const s=PET_SPECIE[p.specie]||PET_SPECIE[0];
  if(!p.e)p.e=s.e;
  if(!p.nome)p.nome=s.n;
  p.dog=!!(s.dog||p.dog||p.specie===2);
  if(p.gone===undefined)p.gone=false;
  if(!p.goneSince)p.goneSince='';
  if(!p.freshFrom)p.freshFrom='';
  if(p.sbloccati===undefined)p.sbloccati=1;
  if(p.bestStreak===undefined)p.bestStreak=0;
  return p;
}
/* valuta la FUGA: chiamata a ogni apertura dashboard e dopo ogni cura */
function petEvalEscape(){
  const p=petNormalize();
  if(!p||p.gone)return;
  const bad=p.dog?(missedScheduledWorkouts()>=2):(petDaysSince()>=PET_ESCAPE_DAYS);
  if(bad){
    p.gone=true;p.goneSince=todayStr();
    save();
    toast(p.dog
      ?'💨 '+p.nome+' è SCAPPATO/A: 2 allenamenti programmati saltati di fila. Torna dopo uno streak di cura di 2 settimane (14 giorni di fila).'
      :'💨 '+p.nome+' è SCAPPATO/A: '+PET_ESCAPE_DAYS+' giorni senza cure. Torna dopo uno streak di cura di 2 settimane (14 giorni di fila).');
    track('pet','scappato: '+p.nome);
  }
}
function petMood(){
  const p=petNormalize();
  if(!p)return {e:'🥚',txt:'Nessun animale ancora: apri il pallino a lato e scegli quello di cui vuoi prenderti cura!'};
  const giorni=petDaysSince(),s=petStreak();
  if(p.gone){
    const manca=Math.max(0,PET_RETURN_STREAK-s);
    return {e:'💨',txt:p.nome+' è scappato/a. Torna quando lo streak di cura arriva a '+PET_RETURN_STREAK+' giorni (2 settimane): mancano '+manca+' giorno/i di fila.'};
  }
  if(p.dog){
    const miss=missedScheduledWorkouts();
    if(miss>=1)return {e:p.e,txt:p.nome+' ha la coda bassa: '+miss+' allenamento programmato saltato di fila — al secondo SCAPPA!'};
  }
  if(giorni===0)return {e:p.e,txt:p.nome+' è IN FORMA: vi siete presi cura oggi! 💪'};
  if(giorni===1)return {e:p.e,txt:p.nome+' sta bene: ieri ti ha visto. Riprendi oggi! 😊'};
  if(giorni<=2)return {e:p.e,txt:p.nome+' aspetta cure: 2 giorni senza attività.'};
  if(giorni<=4)return {e:p.e,txt:p.nome+' ti cerca preoccupato: '+giorni+' giorni senza cure. Al 5° giorno scappa!'};
  return {e:p.e,txt:p.nome+' è al limite: '+giorni+' giorni senza cure!'};
}
/* cura giornaliera: check-in (o allenamento salvato) → aggiorna streak,
   valuta il ritorno (redenzione 14 giorni) o la fuga */
function petCareCheck(){
  const p=petNormalize();
  if(!p)return;
  const s=petStreak();
  if(s>p.bestStreak)p.bestStreak=s;
  if(p.gone&&s>=PET_RETURN_STREAK){
    p.gone=false;p.goneSince='';
    /* il contatore degli allenamenti saltati riparte da oggi: il passato
       prima del ritorno non fa scappare di nuovo il cane */
    p.freshFrom=todayStr();
    save();
    toast('🎉 REDEZIONE COMPLETATA: '+PET_RETURN_STREAK+' giorni di cura di fila — '+p.e+' '+p.nome+' è TORNATO/A da te!');
    track('pet','redenzione: '+p.nome+' è tornato');
  }else petEvalEscape();
  renderPetBubble();
}
function petTickManual(){
  petNormalize();
  st.petCheck[todayStr()]=1;
  save();petCareCheck();
}
function petStatusColor(){
  const p=petNormalize();
  if(!p)return 'var(--mu)';
  if(p.gone)return 'var(--hl)';
  if(p.dog&&missedScheduledWorkouts()>=1)return 'var(--warn)';
  const g=petDaysSince();
  if(g===0)return 'var(--ok)';
  if(g<=2)return 'var(--acc)';
  return 'var(--warn)';
}
/* ---- PALLINO LATERALE INTERATTIVO ---- */
function renderPetBubble(){
  const b=document.getElementById('pet-bubble');
  if(!b)return;
  const m=petMood();
  b.innerHTML='<span style="font-size:24px;line-height:1">'+m.e+'</span>';
  b.style.borderColor=petStatusColor();
  b.style.boxShadow='0 6px 18px rgba(0,0,0,.25), 0 0 0 3px '+petStatusColor()+'33';
  b.title=m.txt;
}
function mountPetBubble(){
  if(document.body){
    if(!document.getElementById('pet-bubble')){
      document.body.insertAdjacentHTML('beforeend','<button id="pet-bubble" type="button" aria-label="Mascotte FORMA — apri il pannello di cura"></button>');
      document.getElementById('pet-bubble').addEventListener('click',openPetDialog);
    }
    renderPetBubble();
  }
  return ''; /* usato anche dentro i template della dashboard */
}
function openPetDialog(){
  const p=petNormalize();
  const dc=$('#dc');
  const m=petMood(),s=petStreak();
  const curedToday=st.petCheck&&st.petCheck[todayStr()];
  let inner='';
  if(!p){
    inner=`<h2 style="padding-right:40px">🧸 Scegli il tuo animale</h2>
      <p class="mu" style="margin:4px 0 10px">Non è una mascotte generica: scegli l'animale che ti accompagna, dagli un nome e prendetine cura OGNI giorno. Contano 1 allenamento salvato oppure il check-in onesto.</p>
      <div class="pet-grid">${PET_SPECIE.map((sp,k)=>`<button class="pet-card" data-pet-adopt="${k}" title="${esc(sp.desc)}"><span style="font-size:30px;line-height:1.2">${sp.e}</span><b>${esc(sp.n)}</b><span class="mu" style="font-size:11px;min-height:44px">${esc(sp.desc)}</span></button>`).join('')}</div>
      <p class="mu" style="font-size:11.5px;margin:10px 0 0">🐕 Il cane è il più fedele ma il più esigente: se salti 2 allenamenti DI FILA tra quelli programmati nella scheda, scappa. Le altre specie scappano dopo ${PET_ESCAPE_DAYS} giorni senza cure. Chi scappa torna SOLO dopo uno streak di cura di 2 settimane (${PET_RETURN_STREAK} giorni di fila).</p>`;
  }else{
    const barPct=Math.min(100,Math.round(s/PET_RETURN_STREAK*100));
    inner=`<h2 style="padding-right:40px">${m.e} ${esc(p.nome)}${p.dog?' <span class="tg" style="margin:0;background:var(--pan);color:var(--pri)">specie esigente</span>':''}</h2>
      <p style="margin:4px 0 8px;font-weight:600">${esc(m.txt)}</p>
      <div class="pi-card" style="background:var(--pan);margin:8px 0">
        <b>Stato di cura</b>
        <div class="mu" style="font-size:12.5px;margin-top:4px">Streak di cura: <b>${s} giorno/i</b> (record ${p.bestStreak||0}) • giorni senza cure: ${p.gone?'— (scappato/a)':petDaysSince()}</div>
        <div class="prog-bar big" style="margin-top:8px"><i style="width:${barPct}%"></i></div>
        <div class="mu" style="font-size:11px;margin-top:4px">${p.gone?'Redenzione: arriva a '+PET_RETURN_STREAK+' giorni di streak e '+esc(p.nome)+' torna':'Prossimo traguardo: '+PET_RETURN_STREAK+' giorni di cura di fila'}</div>
      </div>
      <div class="chips">
        <button class="btn" data-pet-care ${curedToday?'disabled':''}>❤️ ${curedToday?'Cura di oggi già fatta':'Prenditi cura oggi'}</button>
        ${p.gone?'':`<button class="chip" data-pet-rename>✏️ Rinomina</button>`}
      </div>
      <details style="margin-top:10px"><summary class="mu" style="cursor:pointer">Regole di cura della specie</summary>
        <p class="mu" style="font-size:12px;margin:6px 0 0">${esc(PET_SPECIE[p.specie].desc)} ${p.dog?'Contano gli ALLENAMENTI reali: le sessioni salvate con «Concludi & Salva» nei giorni programmati della scheda.':'Contano 1 allenamento salvato oppure il check-in onesto quotidiano.'} Chi scappa torna solo dopo uno streak di ${PET_RETURN_STREAK} giorni di cura di fila.</p>
      </details>`;
  }
  dc.innerHTML='<button class="x" data-close aria-label="Chiudi">✕</button>'+inner+
    '<div style="margin-top:12px"><button class="btn" data-close style="width:100%;justify-content:center">Chiudi</button></div>';
  const dlg=$('#dlg');
  if(dlg&&!dlg.open)dlg.showModal();
}
/* ---- CARD DASHBOARD ---- */
function renderPet(){
  petEvalEscape();
  const p=petNormalize();
  const m=petMood(),s=petStreak();
  const cured=st.petCheck&&st.petCheck[todayStr()];
  return `<div class="dash-card"><h4>🧸 Il tuo animale & aderenza</h4>
    <div style="display:flex;align-items:center;gap:12px;margin:8px 0">
      <span style="font-size:42px;line-height:1">${m.e}</span>
      <div style="flex:1"><b style="font-size:13.5px">${esc(m.txt)}</b>
        ${p?`<div class="mu" style="font-size:12px;margin-top:3px">Streak di cura: <b>${s} giorno/i</b> • record: ${p.bestStreak||0}${p.gone?' • <b style="color:var(--hl)">redenzione: mancano '+Math.max(0,PET_RETURN_STREAK-s)+' giorni</b>':''}</div>`:''}
      </div>
    </div>
    <div class="chips">
      <button class="chip" data-pet-open>🧸 Apri il pallino mascotte</button>
      ${p?`<button class="chip" data-pet-check ${cured?'disabled':''}>✅ Check-in di oggi${cured?' (fatto)':''}</button>`:''}
    </div>
    <p class="mu" style="font-size:11px;margin:6px 0 0">Cura giornaliera = 1 allenamento salvato oppure il check-in onesto. 🐕 Il cane scappa dopo 2 allenamenti programmati saltati di fila; le altre specie dopo ${PET_ESCAPE_DAYS} giorni. Chi scappa torna dopo 14 giorni di streak di cura.</p>
  </div>`;
}

/* ---- 2) SFIDA VOLUME SETTIMANALE ----
   Tonnellaggio (kg × reps) della settimana corrente (lun-dom) contro un
   obiettivo: barra di progresso in dashboard e SINCRONIZZATA col coach
   (via weekReport, dentro i consensi già previsti). */
function isoWeekStart(d){
  const x=d?new Date(d):new Date();
  const day=(x.getDay()+6)%7; /* lun=0 */
  x.setHours(0,0,0,0);x.setDate(x.getDate()-day);
  return x;
}
function weekVol(){
  const from=isoWeekStart().getTime();
  return (st.history||[]).filter(h=>h.ts&&h.ts>=from).reduce((a,h)=>a+(+h.vol||0),0);
}
function renderVolChallenge(){
  const goal=+st.volGoal||12000;
  const vol=weekVol();
  const pct=Math.max(0,Math.min(100,Math.round(vol/goal*100)));
  const ses=(st.history||[]).filter(h=>h.ts&&h.ts>=isoWeekStart().getTime()).length;
  return `<div class="dash-card"><h4>🏋️ Sfida volume settimanale</h4>
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:6px"><b style="font-size:20px">${vol.toLocaleString('it-IT')} kg</b><span class="mu">/ ${goal.toLocaleString('it-IT')} kg (${ses} sessioni)</span></div>
    <div class="prog-bar big" style="margin-top:8px"><i style="width:${pct}%"></i></div>
    <p class="mu" style="font-size:12px;margin:6px 0 0">${pct>=100?'🏆 SFIDA SETTIMANALE COMPLETATA: tonnellaggio garantito, la barra è condivisa col tuo coach!':'Tonnellaggio = carico × ripetizioni di OGNI serie salvata. Il tuo coach vede la barra (se hai dato il consenso report).'}</p>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">
      <span class="mu" style="font-size:12.5px">Obiettivo:</span>
      <input type="number" step="1000" min="1000" id="vol-goal" value="${goal}" style="width:110px;padding:6px 8px">
      <button class="chip" id="vol-goal-save" style="font-size:12px">Salva obiettivo</button>
    </div>
  </div>`;
}

/* ---- 4) ESERCIZI ALTERNATIVI (muscolo + attrezzatura) ----
   Punteggio: stesso PATTERN di movimento +2, muscoli condivisi +3 ciascuno,
   stesso gruppo +1, attrezzatura DISPONIBILE per l'utente (st.eq) +2,
   penalità se l'attrezzatura non è tra le tue. Ordinati per punteggio. */
function altExercises(ei,lim){
  const e=EX[ei];if(!e)return [];
  const em=new Set(e.m||[]);
  const scored=EX.map((x,xi)=>{
    if(xi===ei)return null;
    let sc=0;
    if(x.p&&x.p===e.p)sc+=2;
    const shared=(x.m||[]).filter(m=>em.has(m)).length;
    sc+=shared*3;
    if(x.g===e.g)sc+=1;
    const eqOk=st.eq&&st.eq[x.e];
    sc+=eqOk?2:-1;
    if(!shared&&!eqOk)return null;
    return {xi,sc,x,eqOk};
  }).filter(Boolean).sort((a,b)=>b.sc-a.sc);
  return scored.slice(0,lim||8);
}
function renderAlternatives(ei){
  const wrap=$('#alt-wrap');if(!wrap)return;
  const list=altExercises(ei,8);
  if(!list.length){wrap.innerHTML='<p class="mu" style="font-size:12.5px">Nessuna alternativa utile trovata per questo esercizio.</p>';return;}
  wrap.innerHTML=`<h4>🔄 Alternative (${esc(EQ[EX[ei].e]||'')}${(EX[ei].m||[]).map(m=>MN[m]).join(', ')?' • '+(EX[ei].m||[]).map(m=>MN[m]).join(', '):''})</h4>
    <p class="mu" style="font-size:11.5px;margin:4px 0 8px">Ordinate per muscoli condivisi e per le tue attrezzature disponibili (le ✅ hai già in palestra). ${swapCtx?'Tocca «Sostituisci» per scambiarlo nella scheda.':'Da qui puoi anche inserirle in scheda.'}</p>
    <div class="alt-list">${list.map(a=>`
      <div class="alt-item">
        <img src="${photoOf(a.x)}" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:10px" onerror="this.style.display='none'">
        <div style="flex:1;min-width:0"><b style="font-size:13px">${esc(a.x.n)}</b>
          <div class="mu" style="font-size:11px">${LV[a.x.l]||''} • ${EQ[a.x.e]||''}${a.eqOk?' <span class="chip ok" style="font-size:10px;padding:1px 7px">✅ tua attrezzatura</span>':''}</div></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${swapCtx?`<button class="btn" style="padding:6px 12px;font-size:12px" data-swap="${a.xi}">↔ Sostituisci</button>`:`<button class="chip" data-addd-x="${a.xi}" style="font-size:12px">+ In scheda</button>`}
          <button class="chip" data-open="${a.xi}" style="font-size:12px">🔍 Dettagli</button>
        </div>
      </div>`).join('')}</div>`;
}
function swapEx(day,row,newIdx){
  const P=PLAN();
  if(!P||!P[day]||!P[day].x||!P[day].x[row])return;
  const e=EX[newIdx],G=GL[st.goal];
  const old=P[day].x[row];
  P[day].x[row]={i:newIdx,s:old.s||G[0],r:isIso(e)?'30-45 s':(old.r||G[1]),t:old.t||G[2],w:old.w||'',nt:old.nt||'',done:false,sets:[]};
  if(coachView)saveClientScheda(true);else{track('schedaMod','sostituito '+((EX[swapCtx.oldIdx]||{}).n||'')+' con '+e.n);save();}
  plan();
  $('#dlg').close();
  toast('↔ Sostituito con '+e.n+' (stesso lavoro, attrezzatura tua)');
}

/* ---- 5) MOTORE NUTRIZIONE per-100g (matrice proprietaria + Open Food Facts) ----
   Logica: macro desiderati → grammi esatti = quantità × (macro/100g)/100.
   Tutto il calcolo gira in locale; OFF serve SOLO per cercare i valori
   nutrizionali di alimenti fuori dalla matrice (API aperta, nessuna chiave). */
function gramsFor(f,macro,val){const per=+f[macro]||0;return per>0?Math.round(val/per*100*10)/10:0;}
function renderMacroConv(){
  const host=$('#macro-conv');if(!host)return;
  /* v24 fix: al primo render i campi non esistono ancora → valori di default;
     nei render successivi si riprendono le scelte correnti (anti crash). */
  const selEl=$('#mc-food');
  const selIdx=selEl?(+selEl.value||0):0;
  const f=FOODS100[selIdx];
  const macro=selEl?$('#mc-macro').value:'2';
  const val=selEl?(+$('#mc-val').value||0):0;
  const g=gramsFor(f,macro,val);
  const kcal=g>0?Math.round(f[1]*g/100):0;
  const P=Math.round(f[2]*g/100*10)/10,C=Math.round(f[3]*g/100*10)/10,F=Math.round(f[4]*g/100*10)/10;
  host.innerHTML=`
    <div class="cf" style="margin-top:14px;padding:16px">
      <h4>🧮 Convertitore macro → grammi (per 100 g)</h4>
      <p class="mu" style="font-size:12.5px;margin:4px 0 10px">Quanti GRAMMI di un alimento ti servono per raggiungere i macro che vuoi — es. «40 g di proteine da pollo = 129 g di petto». Matrice interna per-100g + ricerca <b>Open Food Facts</b> per alimenti fuori lista. Tutto gira sul tuo dispositivo.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
        <div><label class="mu" style="font-size:11.5px">Alimento</label><br>
          <select id="mc-food" style="min-width:230px;padding:8px">${FOODS100.map((x,k)=>`<option value="${k}"${k===selIdx?' selected':''}>${esc(x[0])}</option>`).join('')}</select></div>
        <div><label class="mu" style="font-size:11.5px">Voglio</label><br>
          <select id="mc-macro" style="padding:8px">
            <option value="2"${macro==='2'?' selected':''}>Proteine (g)</option>
            <option value="3"${macro==='3'?' selected':''}>Carboidrati (g)</option>
            <option value="4"${macro==='4'?' selected':''}>Grassi (g)</option>
            <option value="1"${macro==='1'?' selected':''}>Kcal</option>
          </select></div>
        <div><label class="mu" style="font-size:11.5px">Quantità</label><br>
          <input type="number" id="mc-val" min="1" value="${val||30}" style="width:90px;padding:8px"></div>
        <button class="btn" id="mc-go" style="padding:9px 16px">Calcola</button>
        <button class="chip" id="mc-off" style="font-size:12px" title="Cerca i valori per-100g di un alimento NON in lista su Open Food Facts">🔎 Cerca su OFF</button>
      </div>
      <div id="mc-out" style="margin-top:10px">${g>0?`
        <div class="pi-card" style="background:var(--pan)">
          <b>${g} g di ${esc(f[0])}</b> ti danno: <b>${val} ${macro==='1'?'kcal':'g'}</b> di quello che vuoi —
          tot: <b>${kcal} kcal</b> • P ${P} g • C ${C} g • G ${F} g
          <div class="chips" style="margin-top:6px"><button class="chip" id="mc-add" style="font-size:12px">➕ Aggiungi al pasto</button></div>
        </div>`:''}</div>
      <div id="mc-meal">${mealList.length?`
        <h4 style="margin-top:12px">🍽️ Pasto composto</h4>
        ${mealList.map((m,k)=>`<div class="log-item"><span>${esc(m.n)} — ${m.g} g</span><span class="mu">${m.kcal} kcal • P ${m.P} • C ${m.C} • G ${m.G} <button class="chip sq" data-mc-del="${k}" title="Rimuovi">✕</button></span></div>`).join('')}
        <div class="pi-card" style="background:var(--pan);margin-top:8px"><b>TOTALE pasto: ${mealList.reduce((a,m)=>a+m.kcal,0)} kcal • P ${Math.round(mealList.reduce((a,m)=>a+m.P,0)*10)/10} g • C ${Math.round(mealList.reduce((a,m)=>a+m.C,0)*10)/10} g • G ${Math.round(mealList.reduce((a,m)=>a+m.G,0)*10)/10} g</b></div>`:''}</div>
      <div id="mc-offout"></div>
    </div>`;
  $('#mc-go')?.addEventListener('click',renderMacroConv);
  $('#mc-food')?.addEventListener('change',renderMacroConv);
  $('#mc-macro')?.addEventListener('change',renderMacroConv);
  $('#mc-val')?.addEventListener('change',renderMacroConv);
  $('#mc-add')?.addEventListener('click',()=>{
    mealList.push({n:f[0],g,kcal,P,C,G:Math.round(f[4]*g/100*10)/10});
    renderMacroConv();
  });
  document.querySelectorAll('[data-mc-del]').forEach(b=>b.addEventListener('click',()=>{mealList.splice(+b.dataset.mcDel,1);renderMacroConv();}));
  $('#mc-off')?.addEventListener('click',async()=>{
    const out=$('#mc-offout');const name=prompt('Nome dell\'alimento da cercare su Open Food Facts (es. «barratte di riso»):');
    if(!name)return;
    out.innerHTML='<p class="mu">⏳ Ricerca su Open Food Facts…</p>';
    try{
      const url='https://world.openfoodfacts.org/cgi/search.pl?search_terms='+encodeURIComponent(name)+'&search_simple=1&action=process&json=1&page_size=5&fields=product_name,nutriments,brands';
      const r=await fetch(url);const j=await r.json();
      const prods=(j.products||[]).filter(p=>p.nutriments&&(p.nutriments['energy-kcal_100g']||p.nutriments.energy_100g));
      if(!prods.length){out.innerHTML='<p class="mu">Nessun risultato con valori nutrizionali completi: usa la matrice interna o un alimento simile.</p>';return;}
      out.innerHTML='<h4 style="margin-top:10px">🔎 Risultati (valori per 100 g)</h4>'+prods.map((p,k)=>{
        const nt=p.nutriments,kcal=Math.round(nt['energy-kcal_100g']||nt.energy_100g||0);
        return `<div class="log-item"><span><b>${esc(String(p.product_name||'senza nome').slice(0,60))}</b>${p.brands?'<div class="mu" style="font-size:11px">'+esc(String(p.brands).slice(0,40))+'</div>':''}</span>
          <span class="mu">${kcal} kcal • P ${Math.round((nt.proteins_100g||0)*10)/10} • C ${Math.round((nt.carbohydrates_100g||0)*10)/10} • G ${Math.round((nt.fat_100g||0)*10)/10}
          <button class="chip" data-off-use="${k}" style="font-size:11px">usa</button></span></div>`;
      }).join('');
      window._OFF=prods;
      out.querySelectorAll('[data-off-use]').forEach(b=>b.addEventListener('click',()=>{
        const p=window._OFF[+b.dataset.offUse],nt=p.nutriments;
        const item={n:String(p.product_name||'OFF').slice(0,40),g:100,
          kcal:Math.round(nt['energy-kcal_100g']||nt.energy_100g||0),
          P:Math.round((nt.proteins_100g||0)*10)/10,C:Math.round((nt.carbohydrates_100g||0)*10)/10,G:Math.round((nt.fat_100g||0)*10)/10};
        mealList.push(item);renderMacroConv();
      }));
    }catch(e){out.innerHTML='<p class="mu">⚠️ Ricerca non riuscita (offline o rete bloccata): la matrice interna funziona sempre.</p>';}
  });
}

/* ---- HARDENING XSS: nomi utente/AI dentro attributi e HTML ---- */
/* (openModal ora usa esc(e.n) nel titolo; i nomi custom passano da normExName
   per confronti e da esc() ovunque finiscano in innerHTML.) */


/* ---- CALENDARIO DI RINTRACCIAMENTO ---- */
function calEvents(){
  const ev={};
  const add=(d,type)=>{if(!d)return;const k=(typeof d==='number')?new Date(d).toISOString().slice(0,10):d; (ev[k]=ev[k]||[]).push(type);};
  (st.history||[]).forEach(h=>add(h.ts,'wod'));
  (st.weights||[]).forEach(w=>add(w.date,'pes'));
  (st.telemetry||[]).filter(e=>e.tipo==='accesso').forEach(e=>add(e.t,'acc'));
  (st.telemetry||[]).filter(e=>e.tipo==='link').forEach(e=>add(e.t,'link'));
  (st.proRequests||[]).forEach(r=>add((r.date||'').slice(0,10),'link'));
  /* scadenza pesata: ultima pesata + wFreq giorni */
  if((st.weights||[]).length&&st.wFreq){
    const last=st.weights.reduce((a,w)=>w.date>a?w.date:a,'');
    const due=new Date(last+'T00:00:00');due.setDate(due.getDate()+st.wFreq);
    if(due>=new Date(Date.now()-2*86400000))add(due.toISOString().slice(0,10),'scad');
  }
  return ev;
}
function renderCalendar(){
  const grid=$('#cal-grid'),title=$('#cal-title'),detail=$('#cal-detail');
  if(!grid)return;
  const base=new Date();base.setDate(1);base.setMonth(base.getMonth()+calOffset);
  const Y=base.getFullYear(),M=base.getMonth();
  title.textContent=base.toLocaleDateString('it-IT',{month:'long',year:'numeric'});
  const ev=calEvents();
  const today=new Date().toISOString().slice(0,10);
  const firstDow=(new Date(Y,M,1).getDay()+6)%7;
  const daysIn=new Date(Y,M+1,0).getDate();
  let html=CAL_DOW.map(d=>`<div class="cal-dow">${d}</div>`).join('');
  for(let i=0;i<firstDow;i++)html+='<div class="cal-day out"></div>';
  for(let dd=1;dd<=daysIn;dd++){
    const key=`${Y}-${String(M+1).padStart(2,'0')}-${String(dd).padStart(2,'0')}`;
    const types=ev[key]||[];
    html+=`<div class="cal-day${key===today?' today':''}" data-calday="${key}"><b>${dd}</b>
      <div class="cal-dots">${[...new Set(types)].map(t=>`<i class="cal-dot ${t}"></i>`).join('')}</div></div>`;
  }
  grid.innerHTML=html;
  if(detail)detail.innerHTML='';
}
function calDayDetail(key){
  const ev=calEvents();
  const types=ev[key]||[];
  const lbl={wod:'🏋️ Sessioni svolte',pes:'⚖️ Pesate',acc:'🔑 Accessi',link:'🤝 Collegamenti coach / richieste',scad:'⏰ Scadenza pesata'};
  const wod=(st.history||[]).filter(h=>h.ts&&new Date(h.ts).toISOString().slice(0,10)===key);
  const det=$('#cal-detail');
  if(det)det.innerHTML=`<div style="background:var(--bg);border:1px solid var(--ln);border-radius:14px;padding:12px 14px">
    <b>${new Date(key+'T00:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})}</b>
    ${types.length?`<ul style="margin:8px 0 0;padding-left:18px;list-style:disc">${[...new Set(types)].map(t=>{
      const n=types.filter(x=>x===t).length;
      return `<li>${lbl[t]}${n>1?` × ${n}`:''}${t==='wod'&&wod.length?': '+esc(wod.map(h=>h.day+' ('+h.sets+' serie, '+h.vol+' kg)').join(', ')):''}</li>`;
    }).join('')}</ul>`:'<p class="mu" style="margin:6px 0 0">Nessun evento registrato in questo giorno.</p>'}
  </div>`;
}
$('#cal-prev').addEventListener('click',()=>{calOffset--;renderCalendar();});
$('#cal-next').addEventListener('click',()=>{calOffset++;renderCalendar();});
document.addEventListener('click',ev=>{
  const d=ev.target.closest('[data-calday]');
  if(d)calDayDetail(d.dataset.calday);
});

/* ============================================================================
   v16 — HANDLER UI: onboarding, profilo in nav, coach, collegamenti, chat,
   storico AI, audio, azioni AI, store.
   ============================================================================ */
let authRoleSel='individuale';
document.addEventListener('click',ev=>{
  const g=s=>ev.target.closest(s);let x;
  /* Onboarding: ruoli → verifica email → piano → attesa codice */
  if(x=g('[data-obrole]')){selectObRole(x.dataset.obrole);}
  else if(g('#ob-roles-next')){obNextFromRoles();}
  else if(g('#ob-verify-start')||g('#ob-verify-resend')){startEmailVerification();}
  else if(g('#ob-verify-check')){checkVerificationCode();}
  else if(x=g('[data-obplan]')){selectObPlan(x.dataset.obplan);}
  else if(g('#ob-sub')){sendSubRequest(obPlan);obStep='wait';renderOb();}
  else if(g('#ob-code')){confirmObDone();$('#ob-dlg').close();openProModal('Inserisci il codice PRO ricevuto dall\'amministratore: sblocca tutto.');}
  else if(g('#ob-close')){confirmObDone();$('#ob-dlg').close();}
  /* v30: cambio vista Area privata / Condivisione (solo coach e allenato) */
  else if(x=g('[data-mode]')){
    if(currentUser&&(st.role==='coach'||st.role==='allenato')){
      st.viewMode=(x.dataset.mode==='condivisione')?'condivisione':'privata';
      save();
      renderRolePanels();
      try{const md=document.getElementById('mode-dash');if(md)md.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}
      toast(st.viewMode==='condivisione'?'🤝 Vista Condivisione: dashboard + sezioni di lavoro e progressi':'🏠 Vista Area privata: tutto il sito normalmente');
    }
  }
  else if(g('#notif-btn')){renderNotifs();}
  else if(g('#notif-close')||ev.target.id==='notif-dlg'){const nd=$('#notif-dlg');if(nd)nd.close();}
  else if(g('#timer-fs')){toggleTimerFs();}
  else if(x=g('[data-notif-act]')){notifAct(+x.dataset.notifAct);}
  else if(g('#nav-sub-link')||g('#np-sub')){ev.preventDefault();$$('.navg[open]').forEach(d=>d.open=false);if(currentUser)openSubDialog();else{openAuthModal('login');toast('🔒 Accedi per gestire il tuo abbonamento');}}
  else if(g('#np-delete')){ev.preventDefault();$$('.navg[open]').forEach(d=>d.open=false);deleteAccount();}
  else if(g('#tpl-save-btn')){saveActiveAsTemplate();}
  else if(x=g('[data-tpl-apply]')){applyTemplateToClient(x.dataset.tplApply);}
  else if(x=g('[data-tpl-del]')){deleteTemplate(x.dataset.tplDel);}
  else if(g('#store-wait-btn')){joinStoreWaitlist();}
  else if(x=g('[data-sort]')){st.sort=x.dataset.sort;save();cfg();lib();}
  else if(x=g('[data-recent]')){openModal(+x.dataset.recent);}
  else if(g('#grocery-btn')){groceryList();}
  else if(x=g('[data-meal-alt]')){regenerateMealWithGemini(+x.dataset.mealAlt);}
  else if(g('#bt-save')){st.bodyTarget={w:+$('#bt-w').value||null,date:$('#bt-date').value||'',startW:(Array.isArray(st.weights)&&st.weights.length)?st.weights[st.weights.length-1].w:null};save();renderDash();toast('⚖️ Obiettivo peso salvato: '+st.bodyTarget.w+' kg entro '+(st.bodyTarget.date||'—'));}
  else if(g('#cert-check-btn')){(async()=>{const out=$('#cert-check-out');const code=$('#cert-check-code').value.trim();if(!code){out.innerHTML='<span class="mu">Scrivi il codice (es. METRA-CERT-XXXXXXXX).</span>';return;}out.innerHTML='<span class="mu">⏳ Verifica in corso…</span>';const res=await checkCertificate(code);out.innerHTML=res.ok?`✅ <b>Certificato valido</b> — ${esc(res.data.name||'Atleta')}, corso completato il ${esc(res.data.date||'—')}`:`❌ ${esc(res.reason||'Codice non trovato')}`;})();}
  else if(g('#ob-wait-close')){confirmObDone();$('#ob-dlg').close();}
  else if(g('#banner-onboard-btn')||g('#onboard-btn')||g('#np-onboard')||g('#nav-onboard-link')){ev.preventDefault();openOnboarding(true);}
  else if(x=g('a[href="#pesate"]')||g('a[href="#calendario"]')){
    // Aree riservate: feedback chiaro invece del click muto
    if(!currentUser){ev.preventDefault();$$('.navg[open]').forEach(d=>d.open=false);openAuthModal('login');toast('🔒 Area riservata: accedi al tuo account');}
    else if(!isPro()){ev.preventDefault();$$('.navg[open]').forEach(d=>d.open=false);openProModal('Area riservata al Sistema METRA PRO: attivala con il tuo codice.');}
  }
  /* Blocco Profilo in nav */
  else if(g('#np-login')){ev.preventDefault();$$('.navg[open]').forEach(d=>d.open=false);openAuthModal('login');}
  else if(g('#np-register')){ev.preventDefault();$$('.navg[open]').forEach(d=>d.open=false);openAuthModal('register');}
  else if(g('#np-pro')){ev.preventDefault();$$('.navg[open]').forEach(d=>d.open=false);openProModal('Attiva il Sistema METRA PRO con il tuo codice.');}
  else if(g('#np-export')){ev.preventDefault();$$('.navg[open]').forEach(d=>d.open=false);exportFullProfileJSON();}
  else if(g('#np-import')){ev.preventDefault();$$('.navg[open]').forEach(d=>d.open=false);$('#imp-profile-file').click();}
  else if(g('#np-theme')){ev.preventDefault();$$('.navg[open]').forEach(d=>d.open=false);$('#theme-btn').click();}
  else if(x=g('#forgot-link')){
    ev.preventDefault();
    const errEl=$('#auth-err');
    const showFErr=m=>{errEl.textContent=m;errEl.style.display='block';};
    const email=$('#auth-user').value.trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
      showFErr('📧 Scrivi prima la tua email nel campo sopra, poi premi "Password dimenticata?".');
      return;
    }
    if(!(window.FormaCloud&&window.FormaCloud.available())){showFErr(formaCloudHelpMsg());return;}
    window.FormaCloud.authResetPassword(email).then(()=>{
      showFErr('📧 Email per reimpostare la password inviata a '+email+' — controlla anche spam e promozioni. Il mittente è il sistema Firebase del sito; se non arriva entro qualche minuto, l\'indirizzo potrebbe non essere registrato.');
      toast('📧 Email di reset password inviata');
    }).catch(e=>{
      const code=String((e&&e.code)||'');
      showFErr(/too-many-requests/i.test(code)?'⏳ Troppe richieste di reset: attendi qualche minuto e riprova.':('⚠️ Reset non riuscito ('+code+'): riprova tra poco.'));
    });
  }
  /* Selezione ruolo in registrazione */
  else if(x=g('[data-authrole]')){authRoleSel=x.dataset.authrole;$('#auth-role-chips').querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===x));}
  /* Selettore ruolo -> plan in onboarding dopo registrazione è gestito dal submit */
  /* Coach */
  else if(g('#coach-add-btn')){coachAddClient();}
  else if(x=g('[data-coach-sel]')){selClient=x.dataset.coachSel;renderCoachPanel();}
  else if(x=g('[data-coach-open]')){openClientScheda(x.dataset.coachOpen);}
  else if(x=g('[data-coach-revoke]')){coachRevoke(x.dataset.coachRevoke);}
  else if(g('[data-coach-close]')){closeClientScheda();}
  /* Allenato */
  else if(g('#link-copy-code')){try{navigator.clipboard.writeText(st.linkCode).then(()=>toast('📋 Codice copiato: invialo al tuo allenatore!'));}catch(e){toast('Codice: '+st.linkCode);}}
  else if(x=g('[data-link-confirm]')){
    const id=x.dataset.linkConfirm;
    /* v20 fix: i consensi si leggono SOLO dal blocco della richiesta cliccata
       (prima, con più richieste pending, i checkbox si mescolavano tra loro).
       v25: niente più diagnostica — la conferma prova l'update e, se il
       documento sul cloud manca o le regole negano l'update, RICREA il
       documento completo (l'atleta è tra i partecipanti users[]: le regole
       lo permettono). Solo se anche la ricreazione è negata si mostra il
       rimedio in una riga di testo. */
    const reqBox=x.closest('.link-req');
    const cons={};(reqBox||document).querySelectorAll('[data-cons]').forEach(c=>{cons[c.dataset.cons]=c.checked;});
    if(!window.FormaCloud||!window.FormaCloud.available())return toast('Serve il cloud attivo');
    x.disabled=true;
    confirmLinkRequest(id,cons).then(ok=>{
      x.disabled=false;
      if(ok){
        toast('🤝 Collegamento attivato con le autorizzazioni scelte');
        track('link','collegamento confermato');
        /* v27: la richiesta confermata SPARISCE subito (copia locale aggiornata
           in confirmLinkRequest) e l'interfaccia passa alla vista completa */
        renderRolePanels();
      }else{
        toast('⛔ Conferma negata: apri Console Firebase → Firestore → Rules, incolla il file firestore.rules del pacchetto e premi Pubblica, poi riprova.');
      }
    });
  }
  else if(x=g('[data-link-reject]')){
    const id=x.dataset.linkReject;
    if(window.FormaCloud&&window.FormaCloud.available())window.FormaCloud.deleteLink(id).then(()=>toast('Richiesta rifiutata'));
  }
  else if(x=g('[data-link-apply]')){applyCoachScheda(x.dataset.linkApply);}
  else if(x=g('[data-link-revoke]')){
    const id=x.dataset.linkRevoke;
    if(!confirm('Revocare il collegamento con il tuo allenatore? I suoi permessi cessano subito.'))return;
    if(window.FormaCloud&&window.FormaCloud.available())window.FormaCloud.deleteLink(id).then(()=>toast('Collegamento revocato'));
  }
  /* Chat AI: storico, proposte azioni */
  else if(x=g('[data-session-view]')){viewChatSession(+x.dataset.sessionView);}
  else if(x=g('[data-session-del]')){st.chatSessions.splice(+x.dataset.sessionDel,1);save();renderChatSessions();toast('Conversazione eliminata');}
  else if(g('#ai-hist-purge')){st.chatSessions=[];save();renderChatSessions();toast('Storico conversazioni eliminato');}
  else if(x=g('[data-aiapply]')){applyAiAction(+x.dataset.aiapply);x.closest('.ai-proposal').remove();}
  else if(x=g('[data-aiignore]')){x.closest('.ai-proposal').remove();toast('Proposta AI ignorata');}
  /* Audio in modalità allenamento */
  else if(g('#wo-audio-toggle')){st.audioFx=!st.audioFx;save();const b=$('#wo-audio-toggle');if(b)b.textContent=st.audioFx?'🔊 Audio':'🔇 Audio';toast(st.audioFx?'🔊 Segnali sonori attivi (ducking automatico)':'🔇 Segnali sonori disattivati');}
});
/* Store: avvisami quando apre (mailto aziendale) */
$('#store-notify-btn')?.addEventListener('click',ev=>{
  ev.preventDefault();
  const url='mailto:'+AZIENDA_EMAIL+'?subject='+encodeURIComponent('Avvisami all\'apertura dello Store FORMA METRA')+'&body='+encodeURIComponent('Nome utente: '+(currentUser||'ospite')+'\nEmail: '+(cloudEmail||'')+'\nVorrei essere avvisato quando lo Store online apre.');
  window.location.href=url;
});
/* Chiusura dialog onboarding via ESC: salva comunque lo stato raggiunto */
$('#ob-dlg')?.addEventListener('close',()=>{confirmObDone();});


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
  async authResetPassword(email) {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { sendPasswordResetEmail } = formaCloudSDK.authMod;
    await sendPasswordResetEmail(formaCloudSDK.auth, formaAuthEmail(email));
    return { ok: true };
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
  },

  /* ==================== v16: PRO MONOUSO, COLLEGAMENTI, CHAT ==================== */

  /* Codice PRO monouso: transazione su proCodes/{hash}. Il primo riscatto valido
     VINCOLA il codice all'account (userId) e lo invalida per tutti gli altri.
     Audit log lato cloud nel documento stesso (usedBy/usedEmail/usedAt). */
  async claimProCode(hash, uid, email, legacy) {
    /* Email mascherata nel documento: proCodes è leggibile da qualunque utente
       autenticato (serve alla transazione di riscatto), quindi niente email
       complete in chiaro dentro il documento. */
    const maskEmail = e => { e = String(e || ''); const at = e.indexOf('@'); return at > 0 ? e.slice(0, 2) + '***' + e.slice(at) : ''; };
    if (!(await formaCloudInit())) return { ok: false, reason: 'nocloud' };
    const { runTransaction, doc, getDoc, setDoc } = formaCloudSDK.fs;
    const ref = doc(formaCloudSDK.db, 'proCodes', hash);
    try {
      return await runTransaction(formaCloudSDK.db, async (tx) => {
        const snap = await tx.get(ref);
        if (snap.exists()) {
          const d = snap.data();
          if (d.userId === uid) return { ok: true, reason: 'already-yours', durata: d.durata || '' };
          /* Documento "preset" creato dall'admin (userId vuoto, used:false):
             può essere riscattato dal PRIMO utente che lo usa. */
          if (!d.userId && !d.used) {
            tx.set(ref, Object.assign({}, d, { userId: uid, email: maskEmail(email), used: true, usedAt: new Date().toISOString(), prevUsedAt: d.usedAt || '' }));
            return { ok: true, reason: 'first', durata: d.durata || '' };
          }
          return { ok: false, reason: 'used', you: d.userId === uid };
        }
        /* Nessun documento:
           - codici LEGACY (lista PRO_HASHES storica): si vincolano al primo
             riscatto come sempre (nessun documento richiesto in anticipo);
           - codici NUOVI: serve il documento preset creato dall'admin
             (userId vuoto, used:false) → altrimenti RIFIUTATO. */
        if (legacy) {
          tx.set(ref, { userId: uid, email: maskEmail(email), used: true, usedAt: new Date().toISOString(), durata: '' });
          return { ok: true, reason: 'first', durata: '' };
        }
        return { ok: false, reason: 'sconosciuto' };
      });
    } catch (err) {
      console.warn('[FORMA] claimProCode:', err);
      return { ok: false, reason: err && err.code ? err.code : 'error' };
    }
  },

  /* Codice identificativo dell'atleta (directory linkCodes/{codice}) */
  async ensureLinkCode(code, uid, name, role, email) {
    if (!(await formaCloudInit())) return;
    const { doc, getDoc, setDoc } = formaCloudSDK.fs;
    const ref = doc(formaCloudSDK.db, 'linkCodes', String(code || '').toUpperCase());
    try {
      const snap = await getDoc(ref);
      /* v24: email in chiaro (solo utenti autenticati possono leggere la
         directory): serve al COACH per il collegamento via EMAIL senza
         dover scambiare il codice FM-XXXXXX di persona. */
      if (!snap.exists()) await setDoc(ref, { uid, name: name || '', role: role || '', email: String(email || '').toLowerCase(), at: new Date().toISOString() });
      else {
        const patch = {};
        if (role && snap.data().role !== role) patch.role = role;
        if (email && snap.data().email !== String(email).toLowerCase()) patch.email = String(email).toLowerCase();
        if (Object.keys(patch).length) await setDoc(ref, patch, { merge: true });
      }
    } catch (err) { console.warn('[FORMA] ensureLinkCode:', err); }
  },
  async getLinkCode(code) {
    if (!(await formaCloudInit())) return null;
    const { doc, getDoc } = formaCloudSDK.fs;
    try {
      const snap = await getDoc(doc(formaCloudSDK.db, 'linkCodes', String(code || '').toUpperCase()));
      return snap.exists() ? snap.data() : null;
    } catch (err) { console.warn('[FORMA] getLinkCode:', err); return null; }
  },
  /* v24 — PAIRING VIA EMAIL: il coach cerca l'atleta per email invece che per
     codice FM-XXXXXX. La directory linkCodes è leggibile a qualunque utente
     AUTENTICATO (regole v21) e la query filtra sul campo email: nessuna
     informazione finisce fuori dall'app. */
  async findLinkCodeByEmail(email) {
    if (!(await formaCloudInit())) return null;
    const { collection, query, where, limit, getDocs } = formaCloudSDK.fs;
    try {
      const q = await getDocs(query(collection(formaCloudSDK.db, 'linkCodes'), where('email', '==', String(email || '').trim().toLowerCase()), limit(5)));
      if (q.empty) return null;
      const d = q.docs[0];
      return Object.assign({ code: d.id }, d.data());
    } catch (err) { console.warn('[FORMA] findLinkCodeByEmail:', err); return null; }
  },

  /* Collegamenti: richiesta Push dal coach, conferma esplicita dell'allenato */
  async getLink(id) {
    /* v27: lettura puntuale di un link (serve al coach per non riscrivere
       richieste/collegamenti esistenti) */
    if (!(await formaCloudInit())) return null;
    const { doc, getDoc } = formaCloudSDK.fs;
    try {
      const s = await getDoc(doc(formaCloudSDK.db, 'links', id));
      return s.exists() ? s.data() : null;
    } catch (err) { console.warn('[FORMA] getLink:', err); return null; }
  },
  async createLink(id, data) {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { doc, setDoc } = formaCloudSDK.fs;
    await setDoc(doc(formaCloudSDK.db, 'links', id), Object.assign({ createdAt: new Date().toISOString() }, data));
  },
  async saveLink(id, patch) {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { doc, setDoc } = formaCloudSDK.fs;
    await setDoc(doc(formaCloudSDK.db, 'links', id), patch, { merge: true });
  },
  async saveLinkScheda(id, scheda) {
    return this.saveLink(id, { scheda });
  },
  async deleteLink(id) {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { doc, deleteDoc } = formaCloudSDK.fs;
    await deleteDoc(doc(formaCloudSDK.db, 'links', id));
  },
  watchLinks(uid, cb) {
    if (!(formaCloudReady && formaCloudSDK.db)) {
      formaCloudInit().then(() => this.watchLinks(uid, cb));
      return () => {};
    }
    const { collection, onSnapshot, query, where } = formaCloudSDK.fs;
    const db = formaCloudSDK.db;
    /* v27 FIX "la richiesta permane": il vecchio buffer merge non rimuoveva
       MAI i documenti spariti (richiesta rifiutata/ritirata/cancellata):
       la copia vecchia restava nello stato e la richiesta appariva eterna.
       Ora ogni snapshot RIGENERA l'elenco dalle query correnti: se un
       documento non è più nel risultato (eliminato), scompare anche qui. */
    const side1 = {}, side2 = {};
    const apply = () => {
      const out = [];
      Object.keys(side1).forEach(k => { if (side1[k]) out.push(Object.assign({ id: k }, side1[k])); });
      Object.keys(side2).forEach(k => { if (side2[k] && !side1[k]) out.push(Object.assign({ id: k }, side2[k])); });
      cb(out);
    };
    const side = seen => snap => {
      const now = {};
      snap.forEach(d => { now[d.id] = d.data(); });
      Object.keys(seen).forEach(k => { if (!now[k]) delete seen[k]; });
      Object.assign(seen, now);
      apply();
    };
    const un1 = onSnapshot(query(collection(db, 'links'), where('coach', '==', uid)), side(side1), err => console.warn('[FORMA] watchLinks coach:', err));
    const un2 = onSnapshot(query(collection(db, 'links'), where('athlete', '==', uid)), side(side2), err => console.warn('[FORMA] watchLinks athlete:', err));
    return () => { try { un1(); un2(); } catch (e) {} };
  },

  /* Chat permanente PT ↔ Allenato: chat/{convId} + msgs sottocollezione
     v20 fix: niente getDoc preventivo (le regole lo negano per design: la
     lettura richiede il doc ESISTENTE con gli users): setDoc merge è
     idempotente — crea la conversazione se manca, altrimenti non tocca nulla
     di sensato (users immutabili). Senza questo il PRIMO messaggio della chat
     falliva con permission-denied perché il documento non nasceva mai. */
  async ensureChatConv(convId, users) {
    if (!(await formaCloudInit())) return;
    const { doc, setDoc } = formaCloudSDK.fs;
    const ref = doc(formaCloudSDK.db, 'chat', convId);
    try {
      await setDoc(ref, { users, createdAt: new Date().toISOString() }, { merge: true });
    } catch (err) { console.warn('[FORMA] ensureChatConv:', err); }
  },
  async sendChatMsg(convId, msg) {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { collection, addDoc, doc, getDoc, updateDoc } = formaCloudSDK.fs;
    await this.ensureChatConv(convId, convId.split('__'));
    await addDoc(collection(formaCloudSDK.db, 'chat', convId, 'msgs'), msg);
    try {
      await updateDoc(doc(formaCloudSDK.db, 'chat', convId), { lastMsg: String(msg.text || '').slice(0, 80), lastTs: msg.ts, lastBy: msg.who });
    } catch (e) {}
    /* v17d: aggiorna anche il link doc -> alimenta il centro notifiche */
    try {
      await updateDoc(doc(formaCloudSDK.db, 'links', convId), { lastMsgBy: msg.who, lastMsgAt: msg.ts });
    } catch (e) {}
  },
  watchChat(convId, cb) {
    if (!(formaCloudReady && formaCloudSDK.db)) {
      formaCloudInit().then(() => this.watchChat(convId, cb));
      return () => {};
    }
    const { collection, onSnapshot, query, orderBy, limit } = formaCloudSDK.fs;
    const q = query(collection(formaCloudSDK.db, 'chat', convId, 'msgs'), orderBy('ts', 'asc'), limit(300));
    return onSnapshot(q, snap => {
      const msgs = [];
      snap.forEach(d => msgs.push(d.data()));
      cb(msgs);
    }, err => console.warn('[FORMA] watchChat:', err));
  },
  async markRead(convId, who, ts) {
    if (!(await formaCloudInit())) return;
    const { doc, updateDoc } = formaCloudSDK.fs;
    try {
      await updateDoc(doc(formaCloudSDK.db, 'chat', convId), who === 'coach' ? { lastReadCoach: ts } : { lastReadAthlete: ts });
    } catch (e) {}
    try {
      await updateDoc(doc(formaCloudSDK.db, 'links', convId), who === 'coach' ? { lastReadCoach: ts } : { lastReadAthlete: ts });
    } catch (e) {}
  },

  /* Verifica email a due passaggi: il codice in CHIARO vive SOLO nel documento
     verifications/{uid}, leggibile dall'amministratore dalla Console Firebase
     (la Console bypassa le regole) per inviarlo dall'email aziendale.
     Il client può creare/cancellare il proprio documento, mai leggerlo. */
  async createVerification(uid, data) {
    if (!(await formaCloudInit())) return;
    const { doc, setDoc } = formaCloudSDK.fs;
    await setDoc(doc(formaCloudSDK.db, 'verifications', uid), data);
  },
  async deleteVerification(uid) {
    if (!(await formaCloudInit())) return;
    const { doc, deleteDoc } = formaCloudSDK.fs;
    await deleteDoc(doc(formaCloudSDK.db, 'verifications', uid)).catch(() => {});
  },

  /* v17d: lista d'attesa Store (una voce per utente) */
  async saveStoreWaitlist(uid, data) {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { doc, setDoc } = formaCloudSDK.fs;
    await setDoc(doc(formaCloudSDK.db, 'storeWaitlist', uid), data);
  },

  /* v17d: certificati verificabili (lettura pubblica, scrittura solo autenticati) */
  async saveCertificate(code, data) {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { doc, setDoc } = formaCloudSDK.fs;
    await setDoc(doc(formaCloudSDK.db, 'certificates', code), data);
  },
  async checkCertificate(code) {
    if (!(await formaCloudInit())) return null;
    const { doc, getDoc } = formaCloudSDK.fs;
    try {
      const snap = await getDoc(doc(formaCloudSDK.db, 'certificates', String(code || '').toUpperCase()));
      return snap.exists() ? snap.data() : null;
    } catch (err) { console.warn('[FORMA] checkCertificate:', err); return null; }
  },

  /* ==================== v18: AUTOMAZIONE PRO (subRequests + notifications) ==================== */

  /* Richiesta abbonamento/rinnovo: documento su subRequests (pannello admin).
     Le regole permettono la CREAZIONE solo sul proprio uid. */
  async saveSubRequest(data) {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { collection, addDoc } = formaCloudSDK.fs;
    return await addDoc(collection(formaCloudSDK.db, 'subRequests'), Object.assign({ status: 'in attesa', at: new Date().toISOString() }, data));
  },
  /* Inbox PRO dell'utente: notifications (codice pronto, messaggi del gestore)
     + esito delle proprie richieste. Una sola callback: cb(notifs, subs).
     Ordinamento lato client (nessun indice composito da creare). */
  watchProInbox(uid, cb) {
    if (!(formaCloudReady && formaCloudSDK.db)) { formaCloudInit().then(() => this.watchProInbox(uid, cb)); return () => {}; }
    const { collection, onSnapshot, query, where } = formaCloudSDK.fs;
    const db = formaCloudSDK.db;
    const notifs = {}, subs = {};
    const apply = () => cb(
      Object.keys(notifs).map(k => Object.assign({ id: k }, notifs[k])).sort((a, b) => String(b.at || '').localeCompare(String(a.at || ''))).slice(0, 30),
      Object.keys(subs).map(k => Object.assign({ id: k }, subs[k])).sort((a, b) => String(b.at || '').localeCompare(String(a.at || ''))).slice(0, 10)
    );
    const un1 = onSnapshot(query(collection(db, 'notifications'), where('uid', '==', uid)), snap => {
      snap.forEach(d => { if (d.data().read) delete notifs[d.id]; else notifs[d.id] = d.data(); });
      apply();
    }, err => console.warn('[FORMA] watchProInbox notifs:', err));
    const un2 = onSnapshot(query(collection(db, 'subRequests'), where('uid', '==', uid)), snap => {
      snap.forEach(d => { subs[d.id] = d.data(); });
      apply();
    }, err => console.warn('[FORMA] watchProInbox subs:', err));
    return () => { try { un1(); un2(); } catch (e) {} };
  },
  /* Segna una notifica come letta (permesso solo sulla PROPRIA notifica) */
  async markNotificationRead(id) {
    if (!(await formaCloudInit())) return;
    const { doc, updateDoc } = formaCloudSDK.fs;
    try { await updateDoc(doc(formaCloudSDK.db, 'notifications', String(id || '')), { read: true, readAt: new Date().toISOString() }); } catch (e) { console.warn('[FORMA] markNotificationRead:', e); }
  },

  /* v19: pulizia COMPLETA dei dati cloud dell'utente (GDPR).
     Cancella TUTTO ciò che riguarda l'uid su Firestore:
     - links (coach/atleta, via query: incluye collegamenti non presenti in locale)
     - chat/{convId} + tutta la sottocollezione msgs
     - subRequests (richieste abbonamento), notifications, linkCodes
     - storeWaitlist, verifications, users, certificates creati dall'utente
     NB: proCodes NON viene cancellato (audit log permanente con email mascherata,
     protegge dal riutilizzo abusivo dei codici — vedi firestore.rules).
     Ritorna un conteggio per il messaggio finale. */
  async deleteAllMyData(uid) {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { collection, query, where, getDocs, doc, writeBatch } = formaCloudSDK.fs;
    const db = formaCloudSDK.db;
    const out = { links: 0, chat: 0, msgs: 0, subRequests: 0, notifications: 0, linkCodes: 0, certificates: 0, users: 0, verifications: 0, storeWaitlist: 0 };
    /* v24 ATOMICITÀ: tutte le cancellazioni vengono raccolte e committate in
       batch (max 400 per batch, limite Firestore 500). Ogni batch è atomico:
       o il blocco intero passa, o fallisce — niente stati a metà. */
    const ops = [];
    const del = (ref, key) => { ops.push({ ref, key }); };
    /* Cancella una conversazione chat: prima tutti i messaggi, poi il documento */
    const collectChat = async (convId) => {
      try {
        const msgsSnap = await getDocs(query(collection(db, 'chat', convId, 'msgs')));
        msgsSnap.forEach(m => del(doc(db, 'chat', convId, 'msgs', m.id), 'msgs'));
      } catch (e) {}
      del(doc(db, 'chat', convId), 'chat');
    };
    /* 1. Collegamenti dove sono coach o atleta (query sul cloud, lista completa) */
    const linkIds = {};
    try {
      const q1 = await getDocs(query(collection(db, 'links'), where('coach', '==', uid)));
      q1.forEach(d => { linkIds[d.id] = 1; });
    } catch (e) {}
    try {
      const q2 = await getDocs(query(collection(db, 'links'), where('athlete', '==', uid)));
      q2.forEach(d => { linkIds[d.id] = 1; });
    } catch (e) {}
    for (const id of Object.keys(linkIds)) { await collectChat(id); del(doc(db, 'links', id), 'links'); }
    /* 2. Chat rimaste senza link (sicurezza extra: array-contains uid) */
    try {
      const q3 = await getDocs(query(collection(db, 'chat'), where('users', 'array-contains', uid)));
      for (const c of q3.docs) await collectChat(c.id);
    } catch (e) {}
    /* 3. Richieste abbonamento proprie */
    try {
      const qs = await getDocs(query(collection(db, 'subRequests'), where('uid', '==', uid)));
      qs.forEach(r => del(doc(db, 'subRequests', r.id), 'subRequests'));
    } catch (e) {}
    /* 4. Notifiche proprie */
    try {
      const qn = await getDocs(query(collection(db, 'notifications'), where('uid', '==', uid)));
      qn.forEach(n => del(doc(db, 'notifications', n.id), 'notifications'));
    } catch (e) {}
    /* 5. Codici identificativi propri (directory linkCodes) */
    try {
      const ql = await getDocs(query(collection(db, 'linkCodes'), where('uid', '==', uid)));
      ql.forEach(l => del(doc(db, 'linkCodes', l.id), 'linkCodes'));
    } catch (e) {}
    /* 6. Certificati creati dall'utente (quelli con uid — i vecchi restano) */
    try {
      const qc = await getDocs(query(collection(db, 'certificates'), where('uid', '==', uid)));
      qc.forEach(c => del(doc(db, 'certificates', c.id), 'certificates'));
    } catch (e) {}
    /* 7. Documenti singoli: storeWaitlist, verifications, users */
    del(doc(db, 'storeWaitlist', uid), 'storeWaitlist');
    del(doc(db, 'verifications', uid), 'verifications');
    del(doc(db, 'users', uid), 'users');
    /* Commit a batch atomici */
    for (let i = 0; i < ops.length; i += 400) {
      const chunk = ops.slice(i, i + 400);
      const batch = writeBatch(db);
      chunk.forEach(o => batch.delete(o.ref));
      try {
        await batch.commit();
        chunk.forEach(o => { out[o.key] = (out[o.key] || 0) + 1; });
      } catch (e) { console.warn('[FORMA] GDPR wipe batch:', e); }
    }
    try { console.info('[FORMA] GDPR wipe:', out); } catch (e) {}
    return out;
  },

  /* (deleteUserData rimossa in v24: la pulizia completa è deleteAllMyData) */
  async authDeleteAccount() {
    if (!(await formaCloudInit())) throw new Error('Cloud non configurato');
    const { deleteUser } = formaCloudSDK.authMod;
    if (!formaCloudSDK.auth.currentUser) throw new Error('auth/no-user');
    await deleteUser(formaCloudSDK.auth.currentUser);
    return { ok: true };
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
      /* v20 fix: anche dal ritorno del redirect Google si completa il percorso
         account → ruolo (una volta sola) → verifica → piano (come popup). */
      if(!st.onboarded){
        if(!st.roleConfirmed&&authMode==='register'&&authRoleSel){st.role=authRoleSel;st.roleConfirmed=true;save();}
        openOnboarding(true);
      }
    }
    const ok = await formaCloudInit();
    if (!ok) return;
    const { onAuthStateChanged } = formaCloudSDK.authMod;
    onAuthStateChanged(formaCloudSDK.auth, async user => {
      if (user && !currentUid) {
        // sessione ripristinata (stesso browser) -> carica i dati dal cloud
        await finishCloudLogin({ uid: user.uid, email: user.email || '', displayName: user.displayName || '' });
      } else if (!user && currentUid) {
        // disconnessione avvenuta (es. da un'altra scheda) -> torna ospite,
        // stessa procedura del logout: chat archiviata e azzerata
        flushSession();
        archiveCurrentChat();
        currentUid = null; currentUser = null; cloudData = null; cloudEmail = ''; cloudCreated = '';
        coachView=null; stopLinkWatch(); stopProWatch(); ptChatUnsub();
        loadUserState();
        st.chatHistory=[];
        safeRender(applyProfileInputs); safeRender(cfg); safeRender(lib); safeRender(plan);
        safeRender(renderChatHistory); safeRender(renderWeights); safeRender(initDietUI);
        updateAuthUI();
        if(typeof updateAiModeUI === 'function') updateAiModeUI();
        if(typeof renderChatSessions==='function')renderChatSessions();
      }
    });
  } catch (e) { console.warn('[FORMA] boot cloud:', e); }
})();

/* v19: messaggio di conferma dopo l'eliminazione dell'account. La pagina è
   stata ricaricata per il logout automatico: se troviamo il flag in
   sessionStorage lo mostriamo e lo consumiamo (l'app riparte come ospite). */
try {
  const _delMsg = sessionStorage.getItem('forma_deleted');
  if (_delMsg) {
    sessionStorage.removeItem('forma_deleted');
    setTimeout(() => toast(_delMsg), 700);
  }
} catch (e) {}
/* v24: se c'era una sessione di allenamento in corso oggi, proponi di riprenderla */
setTimeout(resumeSessionHint, 2500);
/* v25: pallino mascotte laterale — montato all'avvio, sempre disponibile
   (si aggiorna poi a ogni render della dashboard e dopo ogni cura) */
try{mountPetBubble();}catch(e){}

/* v26/v27/v29 — Sezioni richiudibili con la freccia a lato del titolo:
   Coach AI (in fondo, FUORI numerazione), Corso Sistema METRA (sez. 11),
   Normativa Privacy e Termini di Servizio (finali, senza numero).
   SEMPRE CHIUSE al caricamento; si aprono e chiudono SOLO con la freccia
   (clic sul titolo NON apre nulla). Un link diretto alla sezione (#ai-coach,
   #metodo, #privacy / #termini: menu, hero, footer o link dentro i Termini)
   apre automaticamente la sezione richiesta, altrimenti il link non porterebbe
   a nessun contenuto. Al prossimo caricamento tornano chiuse. Aprendo la
   Coach AI la chat scorre subito all'ultimo messaggio. */
(() => {
  const FOLDS=['ai-coach','metodo','privacy','termini'];
  const setFold=(id,open)=>{
    const body=document.getElementById(id+'-body');
    const btn=document.querySelector('.fold-arrow[data-fold="'+id+'"]');
    if(!body||!btn)return;
    body.hidden=!open;
    btn.setAttribute('aria-expanded',open?'true':'false');
    /* v29: la chat AI riaperta riparte dall'ultimo messaggio */
    if(open&&id==='ai-coach')setTimeout(()=>{const m=document.getElementById('ai-msgs');if(m)m.scrollTop=m.scrollHeight;},60);
  };
  FOLDS.forEach(id=>{
    const btn=document.querySelector('.fold-arrow[data-fold="'+id+'"]');
    if(!btn||btn.dataset.foldBound==='1')return;
    btn.dataset.foldBound='1';
    btn.addEventListener('click',()=>{
      const body=document.getElementById(id+'-body');
      if(!body)return;
      setFold(id,!!body.hidden); // se è chiusa -> aprila (e viceversa)
    });
  });
  const openFromHash=()=>{
    const h=(location.hash||'').replace('#','').toLowerCase();
    if(!FOLDS.includes(h))return;
    setFold(h,true);
    const sec=document.getElementById(h);
    if(sec){try{sec.scrollIntoView({block:'start'});}catch(e){}}
  };
  window.addEventListener('hashchange',openFromHash);
  if((location.hash||'').length>1)setTimeout(openFromHash,150);
})();

/* v27 — MOBILE: elenco esercizi espandibile + interfaccia dedicata telefono.
   Rilevamento dispositivo: body.is-mobile (media query ≤760px, aggiornata al
   resize/rotazione). Sulla scheda ogni esercizio diventa una RIGA COMPATTA
   dell'elenco (foto piccola + nome + riepilogo serie/recupero + spunta ✓):
   il tocco sul nome o sul chevron ▾ apre/chiude i dettagli (recupero, note,
   1RM, griglia serie). Da PC tutto resta esattamente com'era: il chevron e
   il riepilogo sono nascosti e le righe restano riquadri sempre aperti. */
(() => {
  const mq=window.matchMedia('(max-width: 760px)');
  const apply=()=>{try{document.body.classList.toggle('is-mobile',mq.matches);}catch(e){}};
  if(mq.addEventListener)mq.addEventListener('change',apply);else if(mq.addListener)mq.addListener(apply);
  apply();
  document.addEventListener('click',ev=>{
    /* chevron ▾ dell'esercizio: apre/chiude la riga (solo mobile lo mostra) */
    const exp=ev.target.closest('li.it [data-exp]');
    if(exp){
      const li=exp.closest('li.it');if(!li)return;
      const open=!li.classList.contains('open');
      li.classList.toggle('open',open);
      exp.setAttribute('aria-expanded',open?'true':'false');
      return;
    }
    if(!document.body.classList.contains('is-mobile'))return;
    /* tocco sul nome dell'esercizio = apri/chiudi la riga
       (la foto apre ancora la scheda esercizio completa: non la intercettiamo) */
    const nm=ev.target.closest('li.it > .nm');
    if(nm&&!ev.target.closest('button,input,a,select,label')){
      const li=nm.closest('li.it');
      if(li){
        const open=!li.classList.contains('open');
        li.classList.toggle('open',open);
        const btn=li.querySelector('.mob-exp');
        if(btn)btn.setAttribute('aria-expanded',open?'true':'false');
      }
    }
  },{passive:true});
})();
