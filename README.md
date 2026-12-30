# FORMA 400 — Sistema METRA

App fitness single-page (build v30): generatore di schede basato su principi, **897 esercizi** del Free Exercise DB di yuhonas (GitHub) con **foto e video reali** e doppia foto 0/1 (posizione iniziale/contrazione), ruoli Allenatore/Allenato/Sportivo con collegamento coach↔atleta, piani Base/Pro, test di sbarramento nel corso, effetti audio con ducking, calendario di rintracciamento, telemetria per il coach, chat PT↔atleta, calcolatori (calorie, macro, acqua, cardio, 1RM), area personale con pesate e storico, generatore di dieta, AI Coach, **Dashboard Progressi** (tonnellaggio, streak, grafici), **Modalità Allenamento** a schermo intero, **multi-scheda** e **Sistema METRA PRO** (corso di teoria + quiz + certificato + sincronizzazione cloud). Dati utente **solo su Firebase Firestore**: nessun dato salvato nel browser, ogni utente ritrova il suo storico su qualsiasi dispositivo.

**Novità v30**: vista **Area privata / Condivisione** per Coach e Allenato (barra di scelta in cima: privata = tutto il sito, condivisione = dashboard comunicativa + sezioni di lavoro 1-8 + Progressi), **descrizioni degli esercizi in italiano**, esercizi su telefono a **strisce stile Hevy** (foto tonda + nome + riepilogo, riga apribile) e **chat coach↔atleta più robusta** (stanza creata prima dell'ascolto, riattacchi automatici, box preservato).

---

## FILE: cosa caricare su GitHub e cosa MAI

**Sul repository vanno SOLO questi file/cartelle** (sono tutti pensati per il pubblico, nessun segreto dentro):

| File / cartella | A cosa serve |
|---|---|
| `index.html` | Pagina e interfaccia |
| `style.css` | Stili (tema chiaro/scuro, mobile) |
| `main.js` | Logica dell'app + cloud sync. I codici PRO non ci sono in chiaro: solo i loro **hash SHA-256** (`PRO_HASHES`) |
| `freedb.js` | Integrazione del Free Exercise DB di yuhonas (897 esercizi, foto 0/1 in hotlink — licenza The Unlicense) |
| `corso.js` | Contenuti del Corso Sistema METRA (pubblico solo per chi ha PRO) |
| `media.js` | Foto esercizi + segnaposto + video YouTube |
| `manifest.json`, `sw.js`, `icons/` | App installabile (PWA) e funzionamento offline |
| `ex/generic-1.jpg` | Immagine di fallback locale (le foto degli esercizi arrivano in hotlink dal Free Exercise DB) |
| `firestore.rules` | Regole di sicurezza Firestore (pubbliche di natura: proteggono i dati) |
| `firebase-config.example.js` | Modello VUOTO per lo sviluppo locale |
| `.github/workflows/deploy-pages.yml` | Deploy automatico: genera `firebase-config.js` ed `email-config.js` dai Secret |
| `.gitignore`, `README.md`, `CREDITS-FOTO.txt` | Utility e documentazione |

**MAI sul repository (sono i tuoi file privati / segreti):**

| File | Perché mai |
|---|---|
| `firebase-config.js` (quello reale) | Contiene la config Firebase completa; deve esistere solo come Secret `FIREBASE_CONFIG` su GitHub — il deploy lo genera da solo |
| `email-config.js` (quello reale) | Contiene le credenziali EmailJS (serviceId, templateId, publicKey): solo come Secret `EMAILJS_CONFIG` su GitHub — il deploy lo genera da solo |
| `admin/` (ISTRUZIONI-PRO.txt + generatore-codici-pro.html) | Contiene i **10 codici PRO in chiaro** e il generatore di nuovi codici: chi li vede attiva il PRO gratis |
| `*.zip` di consegna | Ridondanti nel repo e confusioni possibili |
| La **chiave Gemini personale** (API AI Studio) | Non va mai nel codice né nei Secrets: si inserisce solo dentro l'app (Sezione AI Coach) |
| Dati personali / screenshot clienti | Nulla di personale va in un repo pubblico |

La cartella `admin/` è già esclusa da `.gitignore` come rete di sicurezza (vale con git da riga di comando; con l'upload web di GitHub **non** trascinarla mai nella pagina "Upload files").

---

## GUIDA COMPLETA DA ZERO (Firebase + GitHub Pages)

Segui i passi in ordine, una volta sola. Tempo necessario: ~30 minuti.

### FASE 1 — Crea il progetto Firebase (da zero)

1. Vai su **https://console.firebase.google.com** e clicca **Aggiungi progetto** (Create project).
2. Nome a piacere (es. `forma-400`), Google Analytics **pure disattivato** (non serve). Clicca **Crea progetto**.
3. Una volta dentro, in alto a destra clicca l'icona **⚙ (Impostazioni progetto)** → sezione **General**.
4. Nella sezione **Le tue app** clicca l'icona **</>** (Web) per registrare un'app web:
   - Nome app: `FORMA 400` → **Registra app**.
   - Ti viene mostrato un blocco `const firebaseConfig = { ... };` → **consiglialo: servirà alla FASE 3** (chiudi senza scaricare niente).

### FASE 2 — Attiva i servizi Firebase

Dalla Console del progetto (menu a sinistra):

1. **Authentication → Per iniziare (Get started)**
   - Tab **Sign-in method**: attiva **Email/Password** (clic → Abilita → Salva).
   - Attiva anche **Google** (clic → Abilita → scegli l'email di supporto → Salva).
2. **Authentication → Settings (scheda in alto) → Authorized domains → Aggiungi dominio**:
   - aggiungi `TUOUTENTE.github.io` (il tuo nome utente GitHub, es. `darwishahmed24.github.io`).
   - `localhost` è già presente: serve per le prove in locale.
   - Questo passaggio serve per il **login con Google** dal sito pubblicato.
3. **Firestore Database → Crea database (Get started)**
   - Scegli la località più vicina (es. `eur3` / Europe) → modalità di sicurezza **Avvia in produzione** (va bene anche test, tanto sostituisci le regole al punto dopo).
   - Appena creato, apri la scheda **Rules (Regole)**, **cancella tutto**, incolla il contenuto del file `firestore.rules` (in questo pacchetto) e clicca **Pubblica (Publish)**.

### FASE 3 — Prepara il repository GitHub

1. Crea il repository su https://github.com/new (es. `forma-400`), **pubblico**, senza README.
2. Carica **tutti i file e le cartelle** di questo pacchetto con **Add file → Upload files** (trascina tutto), **TRANNE** la cartella nascosta `.github` (l'upload via web non la carica: si fa a mano al punto 3) e **TRANNE** la cartella `admin/` se la hai accanto (file privati: vedi tabella sopra). Non caricare `firebase-config.js` se ce l'hai in locale (è in `.gitignore` comunque).
   - Le foto stanno nella cartella `ex/` della radice: `media.js` le cerca lì; se un file manca, l'app mostra un segnaposto e prova la radice del sito, senza mai mostrare l'icona "immagine rotta".
3. Crea il workflow a mano (1 volta sola):
   - **Add file → Create new file**.
   - Nome esatto (digitandolo crea le cartelle): `.github/workflows/deploy-pages.yml`
   - Contenuto: apri il file `.github/workflows/deploy-pages.yml` di questo pacchetto e **copia/incolla tutto**.
   - **Commit changes**.
4. Imposta il Secret con la configurazione Firebase:
   - Vai su **Settings → Secrets and variables → Actions → New repository secret**.
   - Name: `FIREBASE_CONFIG`
   - Secret: **incolla l'intero oggetto `firebaseConfig`** copiato alla FASE 1 (dalla `{` alla `}`), es.:
     ```
     {
       "apiKey": "AIza...",
       "authDomain": "forma-400.firebaseapp.com",
       "projectId": "forma-400",
       "storageBucket": "forma-400.firebasestorage.app",
       "messagingSenderId": "1234567890",
       "appId": "1:1234567890:web:abcdef123456"
     }
     ```
     (Se nel Secret incolli anche `const firebaseConfig = ...;` va comunque bene: il workflow tiene solo il contenuto tra `{` e `}`.)
   - Se esisteva il vecchio Secret `FIREBASE_API_KEY`, puoi eliminarlo: non serve più.
5. Attiva Pages con il workflow:
   - **Settings → Pages → Build and deployment → Source: GitHub Actions** (NON "Deploy from a branch" — altrimenti `firebase-config.js` non viene mai generato!).
6. Vai nella tab **Actions**: vedrai "Deploy to GitHub Pages" in esecuzione. Attendi la **spunta verde**.
7. Il sito è online su `https://TUOUTENTE.github.io/forma-400/`. **Ricarica con Ctrl+F5**.

### FASE 4 — Verifica finale

Apri il sito e prova in ordine:
1. **Registrazione**: Spazio Personale → Registrati → email + password (min 6 caratteri). Messaggio "Account pronto e sincronizzato sul cloud" = tutto OK.
2. **Login con Google**: deve aprirsi il popup di Google. Se dice "dominio non autorizzato" → manca il punto 2 della FASE 2 (Authorized domains).
3. **Persistenza**: esci, rientra da un altro browser/dispositivo → stessi dati.
4. **Dieta con AI (Gemini)**: vedi sotto "AI Coach e API Gemini".

---

## AI Coach e API Gemini (rigeneratore dieta)

L'AI (chat + **rigeneratore dieta con Gemini**) usa la **chiave personale di ogni utente**:

1. Crea la tua chiave gratuita su **https://aistudio.google.com** (Get API key).
2. Nell'app: **Spazio Personale → registrati/accedi → sezione Coach AI (in fondo alla pagina) → pulsante "Registra API Gemini"** → incolla la chiave.
3. Da quel momento la chiave è salvata nel **tuo profilo cloud** e funziona su ogni dispositivo, anche nel **"Rigenera dieta con AI"** della Sezione dieta (senza chiave l'app genera comunque un menu dal database locale).
4. Verifica: dopo averla salvata appare "🟢 Gemini Personale Attiva". Se il rigeneratore dieta risponde "⚠️ Fallback su database locale", la chiave non è valida o è scaduta: rigenerala su AI Studio e aggiornala.

> Nota privacy: la chiave Gemini di ciascun utente resta nel suo documento Firestore privato (`users/{uid}`, invisibile agli altri). Il proprietario del sito **non** deve mettere la propria chiave nel codice: con un sito pubblico brucerebbe la quota e resterebbe esposta.

## Sviluppo locale

```bash
cp firebase-config.example.js firebase-config.js
# incolla il tuo oggetto firebaseConfig dentro firebase-config.js

python3 -m http.server 8000   # oppure: npx serve .
# apri http://localhost:8000  (NON aprire index.html con doppio click)
```

`localhost` è già un dominio autorizzato in Firebase, quindi in locale funzionano registrazione e login Google.

## Sistema METRA PRO (come funziona)

- **Attivazione**: l'utente crea l'account e inserisce un codice (`METRA-XXXX-XXXX`) nel pannello PRO. Il codice non è memorizzato nel sito in chiaro: `main.js` contiene solo gli **hash SHA-256** (`PRO_HASHES`); l'hash del codice digitato viene confrontato lì. Nessuno può ricostruire un codice leggendo il sorgente.
- **Cosa sblocca**: il **Corso Sistema METRA** (10 moduli: metodo, anatomia, biomeccanica, ipertrofia, forza, periodizzazione, recupero, postura, nutrizione, scheda su misura — con quiz per modulo e **certificato** finale), lo **Spazio Personale** completo e la **sincronizzazione cloud** multi-dispositivo.
- **Nuovi codici**: si generano offline con `generatore-codici-pro.html` (pacchetto privato, NON sul repository), poi si aggiunge il loro hash alla lista `PRO_HASHES` in `main.js` e si carica il file aggiornato.
- **Monouso (v17)**: al primo riscatto valido il codice viene vincolato PERMANENTEMENTE all'account (`proCodes/{hash}` su Firestore, audit log incluso) e invalidato per tutti gli altri. Attenzione: la verifica locale via hash resta il fallback senza cloud.
- **Revoca**: togli l'hash del codice dalla lista `PRO_HASHES`.

## Struttura del progetto

```
├── index.html                  # Solo markup (UI)
├── style.css                   # Tutti gli stili (tema chiaro/scuro, mobile)
├── freedb.js                   # UNICO database esercizi: Free Exercise DB yuhonas (897 esercizi, foto 0/1) → window.FORMA_FREEDB
├── corso.js                    # Contenuti del Corso Sistema METRA (10 moduli + quiz + fonti)
├── media.js                    # Foto esercizi in ex/ + segnaposto SVG + video YouTube
├── main.js                     # Tutta la logica: schede, dashboard, workout, PRO (PRO_HASHES), Firebase Cloud Sync
├── manifest.json               # Manifest PWA (app installabile)
├── sw.js                       # Service worker (funzionamento offline)
├── icons/                      # Icone PWA (192 / 512 / 512 maskable)
├── ex/generic-1.jpg            # Immagine di fallback (le foto esercizi arrivano in hotlink dal Free Exercise DB)
├── CREDITS-FOTO.txt            # Crediti fonti foto
├── firestore.rules             # Regole di sicurezza Firestore (da incollare in FASE 2)
├── firebase-config.example.js  # Modello per la config locale (da copiare)
├── firebase-config.js          # NON esiste nel repo: generato dal deploy
├── .github/workflows/deploy-pages.yml  # Deploy automatico su GitHub Pages
└── .gitignore
```

> La cartella `admin/` (istruzioni PRO + generatore codici) NON è parte del progetto pubblico: resta solo sul tuo computer, nel pacchetto privato.

## Come funziona la configurazione Firebase (importante)

La configurazione Firebase **non è scritta da nessuna parte nel repository**:

- **Produzione (GitHub Pages)**: il workflow `deploy-pages.yml` genera `firebase-config.js` al volo usando il Secret **`FIREBASE_CONFIG`** (l'oggetto completo: apiKey, authDomain, projectId, appId...) e `email-config.js` dal Secret **`EMAILJS_CONFIG`** (credenziali EmailJS per l'invio automatico del codice di verifica; se il Secret manca, l'invio automatico resta disattivato e si usa la richiesta manuale). Nessuno dei due file viene mai committato.
- **Sviluppo locale**: copia `firebase-config.example.js` in `firebase-config.js`, incolla la tua configurazione (`.gitignore` lo esclude dal commit).
- **Senza configurazione** l'app funziona in modalità ospite (niente salvataggio); alla registrazione appare un messaggio che spiega esattamente cosa manca.
- Il workflow **fallisce di proposito** (build rossa) se il Secret manca o se trova una chiave Firebase o credenziali EmailJS hardcoded nel codice: così nessun segreto può finire online per sbaglio.

## Privacy e multi-utente

FORMA 400 è pensato per essere usato da chiunque (in futuro anche con abbonamenti):

- **Nessun dato utente nel browser**: schede, pesate, storico, dieta e chat vivono solo su Firestore in `users/{uid}`, caricati al login e risincronizzati a ogni modifica (debounce ~12s). Ogni dispositivo ritrova gli stessi dati.
- **Isolamento totale**: le regole `firestore.rules` garantiscono che un utente può leggere/scrivere **solo il proprio** documento.
- **Nessun tracker, nessuna pubblicità, nessuna analisi**: Google Analytics resta disattivato; nessun servizio di terze parti oltre a Firebase (autenticazione/dati) e, per chi la attiva, Gemini.
- **API key mai nel codice**: la configurazione Firebase vive solo nel Secret GitHub; la chiave Gemini di ogni utente vive solo nel suo profilo privato.
- **Mai incollare la chiave Gemini nei Secrets di GitHub**: è una cosa diversa dalla configurazione Firebase (le chiavi AI Studio iniziano con `AQ.Ab8`, quelle Firebase con `AIzaSy`). Se una chiave Gemini finisce pubblicata, va **revocata subito** su https://aistudio.google.com (API keys → Elimina) e rigenerata: usala solo dentro l'app (sezione Coach AI, in fondo alla pagina).
- La sessione di login (il "ricordami") è gestita da Firebase Auth nel browser: è l'unica cosa che resta in locale, e non contiene dati.
- I vecchi dati salvati nel browser dalle versioni precedenti vengono migrati automaticamente sul cloud al primo login e poi rimossi.
- Le foto degli esercizi sono **file locali** del sito (nessuna CDN esterna che può sparire) con crediti in `CREDITS-FOTO.txt`.

## Risoluzione problemi (messaggi dell'app → causa → cura)

| Messaggio / sintomo | Causa | Cura |
|---|---|---|
| "Sync cloud non configurata…" alla registrazione | `firebase-config.js` non caricato su quell'indirizzo | Se sei **in locale**: crea `firebase-config.js` (vedi Sviluppo locale) e usa un server locale. Se sei **sul sito pubblicato**: FASE 3 punti 3-5 (workflow, Secret `FIREBASE_CONFIG`, Pages → GitHub Actions) |
| "Config Firebase non valida: controlla il Secret FIREBASE_CONFIG" | Nel Secret c'è solo una apiKey o addirittura la chiave di AI Studio/Gemini (inizia con `AQ.Ab8`): è la chiave sbagliata | Nel Secret incolla l'oggetto firebaseConfig **completo** (dalla `{` alla `}`) copiato dalla Console Firebase (FASE 1 punto 4) |
| "Firebase Authentication non ha il provider Email/Password attivo" | Provider non attivato | FASE 2 punto 1 |
| "Questa email/username è già registrata" | Account esistente | Passa alla scheda "Accedi" |
| "Questo dominio non è autorizzato" (login Google) | Dominio mancante in Firebase | FASE 2 punto 2: aggiungi `TUOUTENTE.github.io` |
| "⛔ Firestore rifiuta la scrittura/lettura" | Regole non pubblicate | FASE 2 punto 3: incolla `firestore.rules` → Pubblica |
| Il banner "Il tuo codice PRO è pronto" / la notifica del gestore non compaiono | Cloud non attivo, utente non registrato, oppure regole v18 mancanti (raccolte `subRequests`/`notifications`) | Ripubblica le regole aggiornate (`firestore.rules` v18) e ricontrolla di essere registrato/accesso fatto |
| "PRO scade tra X giorni — richiedi il rinnovo" in campanella | Promemoria automatico a 7 giorni dalla scadenza | Apri la notifica → "Il mio abbonamento" → Richiedi rinnovo: la richiesta arriva al gestore (email + cloud) |
| Foto degli esercizi non visibili / segnaposto "FORMA 400" | Le foto non sono su GitHub (o solo in parte) | `media.js` cerca le foto in `ex/` **e** nella radice del sito: carica i .jpg che mancano in uno di questi posti. Le foto che mancano mostrano un segnaposto: non è un errore bloccante |
| Il sito mostra una VECCHIA versione dopo l'upload (stile o file mancanti) | Il workflow non è partito: file `.github/workflows/deploy-pages.yml` corrotto (es. riga `branches:` rovinata) oppure run rossa in Actions | Apri il file nel repo e verifica le righe `branches:` / `- main`; poi controlla la spunta verde nella tab Actions |
| Actions rossa "Secret FIREBASE_CONFIG non impostato" | Secret mancante/vuoto | FASE 3 punto 4 |
| Actions rossa "Trovata una chiave API hardcoded" | Qualcuno ha committato una chiave nel codice | Rimuovila, ruotala su Google Cloud, usa il Secret |
| "⚠️ Fallback su database locale" (dieta AI) | Chiave Gemini assente/scaduta | sezione Coach AI (in fondo) → Registra API Gemini |

## Deploy dopo ogni modifica

Ogni volta che carichi o modifichi file su GitHub (branch `main`), il workflow riparte da solo: attendi la spunta verde in **Actions** e ricarica il sito con **Ctrl+F5**.
