/* ============================================================
   FORMA — CORSO SISTEMA METRA by Ahmed Darwish
   Contenuti del corso PRO (window.FORMA_CORSO): 10 moduli con
   lezione, punti chiave, quiz e fonti citate.
   Fonti usate: position stand ISSN (protein 2017, creatine 2017),
   linee guida ACSM/NSCA, meta-analisi landmark (Schoenfeld 2017
   volume; Schoenfeld 2016 frequenza; Morton 2018 proteine),
   scala RPE/RIR (Zourdos 2016, J Strength Cond Res).
   Nota di onestà scientifica: l'evidenza si aggiorna — ogni modulo
   dichiara le proprie fonti, "certe" significa verificabili.
   ============================================================ */
window.FORMA_CORSO={
  titolo:'Sistema METRA — Metodo & Strumento',
  sub:'Un corso pratico per programmare volumi, carichi e recupero con criterio scientifico: anatomia applicata, biomeccanica, ipertrofia, tecnica, periodizzazione, postura e nutrizione. A chiusura del percorso: certificato e pieno uso dello strumento FORMA.',
  moduli:[
    /* ---------------- MODULO 1 ---------------- */
    {
      id:'m01', t:'Il Sistema METRA: metodo + strumento', min:'5',
      goal:'Capire la filosofia: la teoria ti dice PERCHÉ, lo strumento applica il COME, i dati chiudono il cerchio.',
      corpo:`
        <p>Chi copia una scheda a caso da Instagram non sa <b>perché</b> fa quella serie con quel carico: se i risultati non arrivano, non sa nemmeno cosa cambiare. Il Sistema METRA nasce per spezzare questo ciclo: prima capisci i principi (il metodo), poi li applichi con uno strumento che misura tutto (FORMA), infine decidi sulla base dei dati, non delle sensazioni.</p>
        <h4>Il ciclo METRA</h4>
        <ul>
          <li><b>Programma</b> — obiettivo chiaro (forza, ipertrofia, ricomposizione), split e volume coerenti con l'obiettivo.</li>
          <li><b>Esegui</b> — carichi e ripetizioni prescritti, tecnica curata, recupero rispettato.</li>
          <li><b>Misura</b> — serie, carichi, tonnellaggio (kg × ripetizioni), massimali, peso corporeo.</li>
          <li><b>Regola</b> — confronti le settimane nella Dashboard Progressi e correggi volume o carichi.</li>
        </ul>
        <h4>Le tre regole del metodo</h4>
        <p><b>1. Sovraccarico progressivo:</b> per crescere devi, nel tempo, chiedere di più ai muscoli (più carico, più ripetizioni o più serie). <b>2. Misurazione:</b> ciò che non misuri non puoi migliorare — il tonnellaggio settimanale per gruppo è la tua bussola. <b>3. Costanza:</b> un programma mediocro seguito per 6 mesi batte un programma perfetto abbandonato dopo 3 settimane.</p>`,
      punti:[
        'Il metodo senza strumento non si misura; lo strumento senza metodo è copia a caso.',
        'Tonnellaggio settimanale = somma di (carico × ripetizioni) di tutte le serie: la metrica chiave.',
        'La costanza è la variabile più potente: pianifica settimane realistiche.'
      ],
      fonte:'principi di training management (ACSM Guidelines; NSCA Essentials of Strength Training and Conditioning).',
      quiz:[
        {q:'Cos\'è il tonnellaggio di una sessione?',opts:['Il numero di esercizi della scheda','La somma di carico × ripetizioni di ogni serie','Il tempo totale della seduta'],ok:1,spiega:'Tonnellaggio = Σ (kg × reps): la metrica che FORMA calcola nel Riepilogo e mostra nella Dashboard.'},
        {q:'Perché il metodo viene prima dello strumento?',opts:['Perché senza principi non sai interpretare i dati né correggere il programma','Perché lo strumento non serve se hai una scheda buona','Perché i dati sono imprecisi'],ok:0,spiega:'I dati valgono solo se sai leggerli: i moduli successivi ti danno le basi per farlo.'},
        {q:'Qual è la variabile più potente per i risultati?',opts:['La creatina','La costanza nel programma scelto','Cambiare scheda ogni 2 settimane'],ok:1,spiega:'La progressione richiede settimane di continuità sullo stesso stimolo: saltare di scheda in scheda azzera i progressi.'}
      ]
    },
    /* ---------------- MODULO 2 ---------------- */
    {
      id:'m02', t:'Anatomia applicata: muscoli e movimenti', min:'8',
      goal:'Sapere quale muscolo lavora in ogni esercizio, per scegliere esercizi e bilanciare il volume.',
      corpo:`
        <p>Non serve la memoria di un libro di anatomia: servono le <b>funzioni</b>. Ogni muscolo si attiva quando porta le sue inserzioni più vicine o le tiene ferme sotto carico. Le funzioni principali che usi in palestra:</p>
        <h4>Mappe funzionali essenziali</h4>
        <ul>
          <li><b>Petto</b> — adduzione e spinta orizzontale: panche, croci, push-up, dip.</li>
          <li><b>Dorsali/Schiena</b> — trazione e avvinimento: trazioni, rematori, lat machine, pull-over.</li>
          <li><b>Spalle</b> — deltoidi: spinte sopra la testa (anteriori), allargamenti e alzate (laterali e posteriori).</li>
          <li><b>Bicipiti</b> — flessione del gomito + supinazione; <b>Tricipiti</b> — estensione del gomito.</li>
          <li><b>Quadricipiti</b> — estensione del ginocchio e squat/deadlift come estensori; <b>Femorali/glutei</b> — estensione dell'anca: deadlift, hip thrust, leg curl.</li>
          <li><b>Core</b> — stabilizza il tronco: plank, anti-rotazioni, hollow hold.</li>
        </ul>
        <h4>Agonisti, antagonisti, sinergisti</h4>
        <p>In ogni esercizio c'è un <b>agonista</b> (il motore principale, es. petto nella panca), i <b>sinergisti</b> (aiutano: tricipiti e spalle anteriori nella panca) e gli <b>antagonisti</b> (muovono nella direzione opposta: dorsali vs petto). Il bilanciamento spinta/trazione e anteriore/posteriore protegge le articolazioni e migliora la postura — lo approfondisci nel modulo 8.</p>
        <h4>Come lo usi nel sito</h4>
        <p>Ogni esercizio della libreria mostra i muscoli coinvolti e il gruppo: il Riepilogo della scheda somma le <b>serie settimanali per gruppo</b>, così vedi subito se stai trascurando un distretto (regola pratica: nessun gruppo sotto ~10 serie settimanali se è una priorità).</p>`,
      punti:[
        'Pensa per funzioni: spingere, tirare, estendere anca, flettere/estendere ginocchio e gomito.',
        'Panca = petto (agonista) + tricipiti e spalle anteriori (sinergisti): il volume indiretto conta.',
        'Usa le serie settimanali per gruppo del Riepilogo per bilanciare il programma.'
      ],
      fonte:'NSCA Essentials of Strength Training and Conditioning (anatomia applicata al training); Tortora, Principi di anatomia e fisiologia (riferimento generale).',
      quiz:[
        {q:'Nella panca piana il motore principale (agonista) è...',opts:['Il tricipite','Il grande pettorale','Il deltoide posteriore'],ok:1,spiega:'Petto agonista; tricipiti e deltoidi anteriori sono sinergisti.'},
        {q:'Il hip thrust lavora principalmente su...',opts:['Estensione dell\'anca (glutei e femorali)','Flessione del ginocchio','Spinta sopra la testa'],ok:0,spiega:'Estensione dell\'anca: è l\'esercizio re glutei.'},
        {q:'A cosa servono le "serie settimanali per gruppo" nel Riepilogo?',opts:['A decorare la scheda','A bilanciare il volume tra i distretti','A calcolare le calorie'],ok:1,spiega:'Ti mostrano la distribuzione del volume: la base per correggere squilibri.'}
      ]
    },
    /* ---------------- MODULO 3 ---------------- */
    {
      id:'m03', t:'Biomeccanica e tecnica: leve, ROM, stabilizzazione', min:'8',
      goal:'Eseguire con tecnica efficiente e sicura: capire leve e range di movimento, evitare gli errori classici.',
      corpo:`
        <p>La palestra è un gioco di <b>leve</b>: ogni esercizio mette in relazione il carico, le articolazioni e i muscoli. Capirle migliora subito tecnica e sicurezza.</p>
        <h4>Leve e braccio di forza</h4>
        <p>Più il carico (o il peso del corpo) è lontano dall'articolazione che lo muove, più lavoro chiedi al muscolo e alla schiena. Esempi pratici: nel deadlift tenere il bilanciere <b>vicino</b> alle gambe accorcia il braccio di leva sulla lombare; nello squat la profondità corretta mantiene il baricentro sui piedi; nelle extension del ginocchio la posizione della schiena cambia quanto "pesa" il carico sulla cinghia lombare.</p>
        <h4>Range di movimento (ROM)</h4>
        <p>Un ROM <b>completo e controllato</b> (con rispetto della mobilità personale) genera più stimolo e migliore salute articolare rispetto ai rimbalzi e ai mezzi movimenti con carichi esagerati. La regola METRA: profondità che controlli, non profondità che subisci.</p>
        <h4>Stabilizzazione prima di forza</h4>
        <ul>
          <li><b>Cinghia scapolo-omerale:</b> scapole "in tasca" nelle spinte, ritrazione nelle trazioni.</li>
          <li><b>Core:</b> addome e respirazione si contraggono prima del movimento (nel deadlift e nello squat, "bracing").</li>
          <li><b>Polsi e caviglie:</b> neutri e allineati nelle spinte e negli squat.</li>
        </ul>
        <h4>Errori classici (e la correzione)</h4>
        <p>Ego-lifting (carico sopra la tecnica) → riduci il carico del 10-20% e ricomincia con perfetta esecuzione; rimbalzi e slanci → controllo in fase discendente (2-3 secondi); iperestensione lombare nei push → addome in tensione. Nel sito: ogni esercizio ha <b>descrizione, tips ed errore comune</b> nel modal — leggili prima della prima esecuzione.</p>`,
      punti:[
        'Accorcia il braccio di leva sui punti deboli (bilanciere vicino al corpo nei pull da terra).',
        'ROM completo controllato > mezzo movimento con carichi esagerati.',
        'Prima stabilizza (scapole, core), poi spingi o tira.'
      ],
      fonte:'NSCA Essentials of Strength Training and Conditioning (capitoli su biomeccanica e tecnica); ACSM Guidelines for Exercise Testing and Prescription.',
      quiz:[
        {q:'Nel deadlift, per proteggere la lombare, il bilanciere va tenuto...',opts:['Lontano dalle gambe','Vicino alle gambe','Sopra la testa'],ok:1,spiega:'Vicino al corpo: accorcia il braccio di leva sulla colonna lombare.'},
        {q:'Il ROM ideale è...',opts:['Il più corto possibile per usare più carico','Completo e controllato, nel rispetto della tua mobilità','Sempre il massimo articolare anche con dolore'],ok:1,spiega:'Controllo e mobilità personale guidano il range: mai dolore articolare.'},
        {q:'Il "bracing" del core serve a...',opts:['Stabilizzare la colonna prima e durante il carico','Aumentare le ripetizioni','Sudare di più'],ok:0,spiega:'La pressione addominale stabilizza la colonna sotto carico: prima si stabilizza, poi si muove.'}
      ]
    },
    /* ---------------- MODULO 4 ---------------- */
    {
      id:'m04', t:'Ipertrofia: volume, intensità, frequenza', min:'10',
      goal:'Prescrivere il volume e l\'intensità che fanno crescere il muscolo, senza accumulare fatica inutile.',
      corpo:`
        <p>L'ipertrofia (aumento della massa muscolare) risponde principalmente alla <b>tensione meccanica</b>: carichi abbastanza pesanti portati vicino al cedimento, con tecnica controllata. Lo stress metabolico (quella sensazione di "bruciore" e pompa) contribuisce; il dolore (DOMS) invece <b>non</b> è un indicatore di allenamento efficace.</p>
        <h4>Volume: le serie settimanali per gruppo</h4>
        <p>La meta-analisi di Schoenfeld, Ogborn e Krieger (2017) mostra che volume settimanali più alti producono più crescita, con benefici rilevanti a partire da circa <b>10 serie settimanali per gruppo muscolare</b>. La finestra pratica METRA: <b>10-20 serie/settimana per gruppo</b> (10-14 se sei a bassa frequenza o in deficit calorico, 15-20 se è la priorità e recuperi bene). Oltre ~20 serie il recupero spesso non regge.</p>
        <h4>Intensità e vicinanza al cedimento</h4>
        <p>Lavora tra il <b>70% e l'85% dell'1RM</b>, terminando la maggior parte delle serie a <b>0-3 ripetizioni dal cedimento (RIR 0-3)</b>. Andare a cedimento su ogni serie aggiunge fatica senza proporzione di stimolo: 1-2 serie a cedimento reali per gruppo a sessione bastano.</p>
        <h4>Frequenza</h4>
        <p>La meta-analisi di Schoenfeld e colleghi (2016) indica che allenare un gruppo <b>2 volte a settimana</b> offre vantaggi sul volume totale gestibile rispetto a 1 volta. Con lo stesso volume settimanale, 2 sedute distribuiscono la fatica e mantengono la qualità delle serie.</p>
        <h4>Come lo applica FORMA</h4>
        <p>Nella scheda, il <b>Riepilogo</b> mostra le serie settimanali per gruppo: tieni i gruppi prioritari in 10-20 e non sprecare serie dove non servono. La <b>tabella serie</b> con i suggerimenti 1RM gestisce carico e ripetizioni; la Dashboard mostra il tonnellaggio settimanale: se stagna per 3-4 settimane, aumenta il volume (aggiungi 1-2 serie) o il carico.</p>`,
      punti:[
        'Volume efficace: ~10-20 serie settimanali per gruppo muscolare (Schoenfeld 2017).',
        'RIR 0-3 nella maggior parte delle serie; cedimento reale con moderazione.',
        'Frequenza 2× a settimana per gruppo aiuta a distribuire il volume (Schoenfeld 2016).',
        'Il DOMS non misura la qualità della seduta.'
      ],
      fonte:'Schoenfeld BJ, Ogborn D, Krieger JW (2017), "Dose-response relationship between weekly resistance training volume and increases in muscle mass", Journal of Sports Sciences; Schoenfeld BJ et al. (2016), meta-analisi sulla frequenza, Sports Medicine.',
      quiz:[
        {q:'Quale finestra di volume settimanale per gruppo è indicata dal sistema METRA?',opts:['2-4 serie','10-20 serie','40+ serie'],ok:1,spiega:'La meta-analisi di Schoenfeld 2017 mostra benefici crescenti fino a volumi alti; 10-20 serie è la finestra pratica gestibile.'},
        {q:'L\'RIR 2 significa...',opts:['2 ripetizioni dal cedimento','2 serie di riscaldamento','2 minuti di recupero'],ok:0,spiega:'Reps In Reserve: quante ripetizioni avresti ancora potuto fare.'},
        {q:'Il DOMS (danno muscolare tardivo)...',opts:['È il segno di un allenamento efficace','Non è un indicatore affidabile di crescita','Serve sempre per crescere'],ok:1,spiega:'Il danno muscolare non è il meccanismo chiave: la tensione meccanica sì. Il DOMS dipende anche da esercizi nuovi e novità.'}
      ]
    },
    /* ---------------- MODULO 5 ---------------- */
    {
      id:'m05', t:'Forza: %1RM, doppia progressione, RPE/RIR', min:'8',
      goal:'Programmare la forza con percentuali reali dell\'1RM e progressione misurabile.',
      corpo:`
        <p>La forza è <b>abilità neuromuscolare</b>: il sistema nervoso impara a reclutare i motor units in modo sincrono ed efficiente. Per allenarla servono carichi pesanti, serie fresche e tempo di recupero lungo.</p>
        <h4>Zone di intensità</h4>
        <ul>
          <li><b>Forza massimale:</b> 85-95% dell'1RM, 1-5 ripetizioni, recupero 3-5 minuti.</li>
          <li><b>Forza-ipertrofia:</b> 75-85%, 5-8 ripetizioni, recupero 2-3 minuti.</li>
          <li><b>Ipertrofia:</b> 65-80%, 8-15 ripetizioni, recupero 60-90 secondi.</li>
          <li><b>Resistenza di forza:</b> 55-65%, 15-20+ ripetizioni.</li>
        </ul>
        <h4>Stimare l'1RM senza fare massimali rischiati</h4>
        <p>La <b>formula di Epley</b> (1RM = carico × (1 + ripetizioni/30)) stima il massimale da una serie esaurita. FORMA la usa in due punti: il <b>calcolatore 1RM</b> e il <b>registro massimali</b> (basta registrare un carico e le ripetizioni fatte). Attenzione: le formule sovrastimano sopra le 10 ripetizioni — stima con serie da 3 a 8.</p>
        <h4>Doppia progressione (il cuore METRA)</h4>
        <p>1. Fissa una finestra di ripetizioni (es. 8-12). 2. Ogni sessione aggiungi ripetizioni a parità di carico. 3. Quando arrivi in cima alla finestra su tutte le serie, aumenta il carico (2.5-5%) e riparti dal basso della finestra. È progressione misurabile e sicura — la tabella serie di FORMA è costruita per questo.</p>
        <h4>RPE e RIR</h4>
        <p>La scala RPE specifica per la resistenza (Zourdos 2016) misura la fatica percepite in termini di <b>ripetizioni in riserva (RIR)</b>: RPE 10 = cedimento, RPE 8 = 2 reps in riserva. Programmare a RIR 1-3 nelle serie "da lavoro" bilancia stimolo e fatica.</p>`,
      punti:[
        'Forza: 85-95% 1RM, 1-5 reps, recupero lungo; qualità prima della quantità.',
        'Doppia progressione: prima le ripetizioni, poi il carico.',
        'Stima l\'1RM con Epley da serie di 3-8 ripetizioni (sopra 10 sovrastima).',
        'RIR 1-3 per la maggior parte delle serie da lavoro.'
      ],
      fonte:'Zourdos MC et al. (2016), "Novel Resistance Training-Specific RPE Scale Measuring Repetitions in Reserve", J Strength Cond Res; Epley BT (1978), formula di stima 1RM; NSCA Essentials.',
      quiz:[
        {q:'La doppia progressione consiste in...',opts:['Aumentare sempre il carico a ogni seduta','Aumentare prima le ripetizioni nel range, poi il carico','Aumentare le serie ogni settimana'],ok:1,spiega:'Prima riempi la finestra di ripetizioni a parità di carico, poi aumenta il carico e riparti.'},
        {q:'La formula di Epley è più affidabile con serie da...',opts:['3-8 ripetizioni','20-30 ripetizioni','1 ripetizione a cedimento'],ok:0,spiega:'Sopra ~10 ripetizioni le formule di stima tendono a sovrastimare l\'1RM.'},
        {q:'RPE 8 corrisponde a circa...',opts:['Cedimento completo','2 ripetizioni in riserva','Riscaldamento'],ok:1,spiega:'La scala RPE-RIR di Zourdos: RPE 8 ≈ RIR 2.'}
      ]
    },
    /* ---------------- MODULO 6 ---------------- */
    {
      id:'m06', t:'Periodizzazione e deload', min:'8',
      goal:'Organizzare le settimane nel tempo: progressione pianificata, variazione e scarico strategico.',
      corpo:`
        <p>Il corpo si adatta allo stimolo costante: senza organizzazione, o ti fermi o ti infortuni. La <b>periodizzazione</b> organizza volume e intensità nel tempo.</p>
        <h4>Tre modelli utili</h4>
        <ul>
          <li><b>Lineare:</b> settimane dopo settimane aumenta il carico o le ripetizioni lungo la stessa linea (ideale per principianti).</li>
          <li><b>Ondulata (DUP):</b> alterni intensità dentro la stessa settimana (es. lunedì pesante 5 reps, giovedì medio 10 reps) — molto usata per ipertrofia+forza.</li>
          <li><b>A blocchi:</b> fasi concentrate (accumulo di volume → intensificazione → prova/scarico) per atleti intermedi-avanzati.</li>
        </ul>
        <h4>Il deload (scarico)</h4>
        <p>Ogni <b>4-8 settimane</b> riduci il volume (o il carico) del 30-50% per una settimana: la fatica si scarica e la performance riparte. Segnali per programmarlo: tonnellaggio stagnante 2-3 settimane, sonno disturbato, dolori articolari persistenti, insofferenza mentale verso la palestra.</p>
        <h4>Applicazione in FORMA</h4>
        <p>Usa le <b>multi-schede</b>: tieni la scheda principale e prepara una variante "deload" (stessi esercizi, 60% del volume). La Dashboard ti dice QUANDO: se il tonnellaggio settimanale non cresce per 3-4 settimane nonostante la doppia progressione, tocca scaricare.</p>`,
      punti:[
        'Principi guida: sovraccarico progressivo, variazione pianificata, specificità.',
        'DUP: alterna pesante/medio/leggero dentro la settimana.',
        'Deload ogni 4-8 settimane o ai primi segnali di fatica accumulata.'
      ],
      fonte:'ACSM Position Stand "Progression Models in Resistance Training for Healthy Adults" (Med Sci Sports Exerc, 2009); NSCA Essentials (periodizzazione).',
      quiz:[
        {q:'Un deload serve a...',opts:['Perdere peso','Scaricare fatica e ripartire più forte','Cambiare esercizi'],ok:1,spiega:'Riduce volume/carico per 1 settimana: la performance riparte più alta.'},
        {q:'La periodizzazione ondulata (DUP) prevede...',opts:['Lo stesso carico ogni giorno','Intensità diverse alternate dentro la settimana','Solo esercizi con macchine'],ok:1,spiega:'Es. lunedì pesante, giovedì volumetrico: stimoli diversi, fatica distribuita.'},
        {q:'Quando programmare il deload?',opts:['Ogni 4-8 settimane o ai segnali di fatica','Solo quando fa male qualcosa','Mai, il deload è per perdenti'],ok:0,spiega:'La fatica si accumula in modo invisibile: la pianifichi o la subisci.'}
      ]
    },
    /* ---------------- MODULO 7 ---------------- */
    {
      id:'m07', t:'Recupero: sonno, fatica e gestione del carico', min:'7',
      goal:'Trasformare l\'allenamento in risultati: il muscolo cresce durante il recupero, non in palestra.',
      corpo:`
        <p>L'allenamento è lo <b>stimolo</b>; il recupero è dove avviene l'adattamento. Se il recupero non basta, il volume che aggiungi diventa fatica, non crescita.</p>
        <h4>Sonno: la varietà numero 1</h4>
        <p>7-9 ore a notte per un atleta. Dormire male riduce la performance, la tolleranza al volume e la motivazione: se puoi sistemare UNA cosa nel tuo percorso, sistemane il sonno (orari regolari, camera fresca e buia, niente schermi ravvicinati).</p>
        <h4>Recupero muscolare e programmazione</h4>
        <p>Un gruppo muscolare tollera bene <b>2 stimoli settimanali</b> con 48-72 ore tra le sedute sugli stessi distretti. Gli esercizi multiarticolari pesanti (squat, deadlift) chiedono più recupero sistemico rispetto alle macchine: distribuili nel giorno giusto.</p>
        <h4>Segnali di fatica accumulata</h4>
        <ul>
          <li>Carichi che scendono o ripetizioni che crollano su 2-3 sessioni consecutive.</li>
          <li>Insonnia frequente, appetite alterato, malanni ricorrenti.</li>
          <li>Dolori articolari (non muscolari) che non passano tra le sedute.</li>
        </ul>
        <p>Se ne raccogli due o più: riduci volume del 30-50% per una settimana (deload) e proteggi il sonno. Il monitoraggio in FORMA aiuta: il tonnellaggio nella Dashboard e le <b>pesate</b> nello Spazio Personale sono i tuoi indicatori obiettivi.</p>`,
      punti:[
        'Il muscolo cresce nel recupero: sonno e giorni di riposo sono parte del programma.',
        '2 stimoli settimanali per gruppo con 48-72 ore tra le sedute.',
        'Performance che crolla + sonno scarso + dolori articolari = deload.'
      ],
      fonte:'ACSM Guidelines for Exercise Testing and Prescription (recupero e prescrizione); NSCA Essentials (gestione della fatica).',
      quiz:[
        {q:'Quando cresce davvero il muscolo?',opts:['Durante la serie','Durante il recupero (sonno compreso)','Solo con la DOMS'],ok:1,spiega:'L\'allenamento è lo stimolo: l\'adattamento avviene nel recupero.'},
        {q:'Un gruppo muscolare tollera bene...',opts:['Uno stimolo ogni giorno','2 stimoli settimanali con 48-72 ore di distanza','Solo 1 stimolo al mese'],ok:1,spiega:'È la finestra che bilancia stimolo e recupero per la maggior parte delle persone.'},
        {q:'Tra i segnali di fatica accumulata c\'è...',opts:['Performance in crescita costante','Carichi che crollano su 2-3 sessioni consecutive','Aver più fame del solito una volta'],ok:1,spiega:'I crolli ripetuti di performance sono il segnale obiettivo più affidabile.'}
      ]
    },
    /* ---------------- MODULO 8 ---------------- */
    {
      id:'m08', t:'Postura e prevenzione: spalla, schiena, ginocchio', min:'8',
      goal:'Costruire un programma che protegge le articolazioni e gestisce i tuoi "malanni" con criterio.',
      corpo:`
        <p>Le infortuni più comuni in palestra nascono da <b>squilibri di volume</b> (tutto spinta, nulla trazione), da mobilità scarsa e da progressioni brusche. La prevenzione è programmazione, non superstizione.</p>
        <h4>I tre equilibri da sorvegliare</h4>
        <ul>
          <li><b>Spinta/Trazione:</b> per ogni volume di panche e spinte, mantieni un volume simile o maggiore di trazioni (rematori, trazioni, face pull). Protegge la cinghia scapolo-omerale e la salute della spalla.</li>
          <li><b>Anteriore/Posteriore:</b> squat e leg extension (quadricipiti) vanno bilanciati con deadlift, hip thrust, leg curl (catena posteriore).</li>
          <li><b>Core stabilizzatore:</b> plank, anti-rotazioni e carry sostengono la schiena nei carichi pesanti meglio di qualunque "esercizio per la schiena" generico.</li>
        </ul>
        <h4>Se hai già un "malanno"</h4>
        <p>Il principio è: <b>riduci l'irritazione, mantieni il carico dove non duole</b>. FORMA integra il <b>filtro malanni</b> (ginocchia, schiena, spalle, polsi): la scheda generata esclude automaticamente gli esercizi a rischio per il tuo caso — e puoi comunque allenare tutto il resto. Regole pratiche: dolore articolare acuto → non "tirare via" con esercizi dolorosi; dolore muscolare → normalmente gestibile con carichi ridotti. Se un dolore persiste o è acuto: consulta un professionista sanitario (fisioterapista/medico) — il sito non sostituisce una diagnosi.</p>
        <h4>Riscaldamento che conta</h4>
        <p>5-8 minuti: mobilità del distretto principale della seduta + 1-2 serie di avvicinamento crescente del primo esercizio. FORMA propone il riscaldamento consigliato in cima a ogni giorno di scheda.</p>`,
      punti:[
        'Bilancia spinta/trazione e anteriore/posteriore: è la prevenzione più efficace.',
        'Con un malanno: evita gli esercizi a rischio (filtro nel sito), mantieni il resto attivo.',
        'Dolore articolare persistente o acuto → professionista sanitario, non heroismi.'
      ],
      fonte:'NSCA Essentials (correzione posturale e prevenzione); ACSM Guidelines (riscaldamento e prescrizione sicura).',
      quiz:[
        {q:'Il miglior equilibrio per proteggere la spalla è...',opts:['Solo panca piana','Volume di trazione simile o superiore alle spinte','Evitare tutte le spinte'],ok:1,spiega:'Rematori, trazioni e face pull bilanciano il volume di spinta sulla cinghia scapolo-omerale.'},
        {q:'Con un malanno attivo, il primo passo è...',opts:['Allenare comunque con dolore','Escludere gli esercizi a rischio e mantenere il resto','Smettere tutto per 6 mesi'],ok:1,spiega:'Il filtro malanni di FORMA esclude gli esercizi a rischio: continui ad allenarti sulle zone sane.'},
        {q:'Se un dolore articolare persiste...',opts:['Aumenta il carico per "fargli passare"','Consulta un professionista sanitario','Solo stretching'],ok:1,spiega:'Il sito offre indicazioni generali: il dolore persistente merita una valutazione reale.'}
      ]
    },
    /* ---------------- MODULO 9 ---------------- */
    {
      id:'m09', t:'Nutrizione: calorie, proteine, ricomposizione', min:'10',
      goal:'Impostare calorie e macro per forza, massa e ricomposizione, con numeri solidi e non invenzioni.',
      corpo:`
        <p>Nessun programma di allenamento supera un'alimentazione incoerente: la nutrizione decide se lo stimolo diventa massa, forza o grasso in meno.</p>
        <h4>Calorie: il tetto e il pavimento</h4>
        <p>Il fabbisogno (BMR × attività) è il punto di partenza — FORMA lo calcola nella sezione Calorie. Poi: <b>massa</b> → surplus di +10-15%; <b>definizione</b> → deficit del -15-20%; <b>ricomposizione</b> → deficit lieve (-5-10%) con proteine alte e allenamento regolare (funziona meglio per principianti e soggetti con più grasso da perdere).</p>
        <h4>Proteine: il numero che conta davvero</h4>
        <p>La meta-regressione di Morton e colleghi (2018, British Journal of Sports Medicine) identifica il punto di saturazione intorno a <b>1.6 g/kg/die</b>, con intervallo utile fino a ~2.2 per chi riduce le calorie o è molto allenato. Il position stand ISSN (Jäger 2017) indica 1.4-2.0 g/kg/die, con dosi per pasto di 20-40 g di proteine di alta qualità distribuite nel giorno. Tradotto: per 75 kg → ~120-165 g/die, divisi in 3-5 pasti.</p>
        <h4>Carboidrati e grassi</h4>
        <p>I carboidrati alimentano le serie pesanti (tieni almeno 3-4 g/kg nei giorni di allenamento se il fabbisogno lo permette); i grassi non scendono sotto ~0.8 g/kg per ragioni ormonali. Il resto delle calorie si distribuisce tra i due in base alle tue preferenze: la aderenza batte la perfezione.</p>
        <h4>Integratori con evidenza solida</h4>
        <p>Solo due hanno un dossier solido: <b>creatina monoidrato</b> 3-5 g/die ogni giorno (position stand ISSN, Kreider 2017: efficacia e sicurezza consolidate) e <b>proteine in polvere</b> come comodo strumento per raggiungere il fabbisogno. Il resto è dettaglio o marketing.</p>
        <h4>In FORMA</h4>
        <p>La sezione <b>Calorie</b> calcola fabbisogno e macro per il tuo obiettivo; la sezione <b>Dieta Su Misura</b> (PRO) genera il piano alimentare su fabbisogno, preferenze e budget; le <b>pesate</b> settimanali nella Dashboard dicono se i numeri stanno funzionando (trend di 2-3 settimane, non il peso di ieri).</p>`,
      punti:[
        'Massa: +10-15% di surplus; definizione: -15-20%; ricomposizione: deficit lieve + proteine alte.',
        'Proteine: 1.6 g/kg/die come saturazione (fino ~2.2 in deficit) — Morton 2018; ISSN 1.4-2.0.',
        'Creatina 3-5 g/die: l\'integratore con l\'evidenza più solida (ISSN 2017).',
        'I pesate settimanali (non giornaliere) dicono se le calorie sono giuste.'
      ],
      fonte:'Morton RW et al. (2018), British Journal of Sports Medicine 52:376-384; Jäger R et al. (2017), ISSN Position Stand: Protein and Exercise, JISSN 14:20; Kreider RB et al. (2017), ISSN Position Stand: Creatine, JISSN 14:18.',
      quiz:[
        {q:'Per 75 kg, il fabbisogno proteico per ipertrofia è circa...',opts:['45 g/die','120-165 g/die','300 g/die'],ok:1,spiega:'1.6-2.2 g/kg/die: per 75 kg sono 120-165 g al giorno, distribuiti nei pasti.'},
        {q:'La creatina monoidrato si assume...',opts:['3-5 g ogni giorno, anche nei giorni di riposo','Solo nei giorni di allenamento','10 g prima di ogni serie'],ok:0,spiega:'La dose efficace è quotidiana (3-5 g): saturazione dei muscoli costante nel tempo.'},
        {q:'La ricomposizione corporea funziona meglio se...',opts:['Le proteine sono basse','Deficit lieve + proteine alte + allenamento regolare','Cali drasticamente le calorie'],ok:1,spiega:'Deficit moderato e proteine alte permettono di perdere grasso mantenendo (o aumentando) massa magra, specie da principianti.'}
      ]
    },
    /* ---------------- MODULO 10 ---------------- */
    {
      id:'m10', t:'Costruisci la TUA scheda (e usa lo strumento)', min:'10',
      goal:'Trasformare la teoria in un programma concreto dentro FORMA: dall\'obiettivo al monitoraggio.',
      corpo:`
        <p>È il momento di costruire. Segui questi passaggi dentro il sito: è il ponte finale tra il metodo e lo strumento.</p>
        <h4>Passo 1 — Obiettivo e vincoli</h4>
        <p>Nella sezione <b>Genera</b> scegli l'obiettivo (forza = poche ripetizioni pesanti; massa/ipertrofia = medie; definizione/resistenza = tante ripetizioni), il livello, i giorni disponibili e gli attrezzi. Hai malanni? Attiva il <b>filtro articolazioni</b>: gli esercizi a rischio vengono esclusi.</p>
        <h4>Passo 2 — Genera e rifinisci</h4>
        <p>Genera la scheda e leggi il <b>Riepilogo</b>: le serie settimanali per gruppo sono dentro le finestre del modulo 4? Aggiungi o togli esercizi (▲▼ per ordinare, ✕ per rimuovere). Regola il numero di serie con i pulsanti <b>−/+</b> della tabella e le ripetizioni per ogni serie: il pulsante <b>✨ Applica suggerimenti</b> propone carico × ripetizioni coerenti col tuo 1RM e col tuo obiettivo.</p>
        <h4>Passo 3 — Registra i massimali</h4>
        <p>Per gli esercizi chiave registra carico × ripetizioni nel <b>1RM (registro)</b>: FORMA calcola il massimale stimato (Epley) e i suggerimenti diventano personalizzati. I record restano nel Registro anche se l'esercizio esce dalla scheda.</p>
        <h4>Passo 4 — Esegui e misura</h4>
        <p>In palestra usa la <b>Modalità Allenamento</b>: una serie alla volta, carichi registrati, timer di recupero automatico. Al termine, <b>Concludi & Salva</b>: il tonnellaggio finisce nella <b>Dashboard</b> (grafici, streak, obiettivo settimanale). Registra le pesate con la frequenza scelta e guarda il trend.</p>
        <h4>Passo 5 — Regola ogni 3-4 settimane</h4>
        <p>Se il tonnellaggio cresce: continua. Se stagna: aggiungi 1-2 serie al gruppo prioritario o aumenta i carichi con la doppia progressione. Se la fatica si accumula: deload. Niente panico, niente schede nuove a caso: si corregge ciò che si misura.</p>
        <p><b>Da qui in poi sei autonomo:</b> certificato sbloccato, metodo e strumento lavorano per te. Benvenuto nel Sistema METRA.</p>`,
      punti:[
        'Obiettivo → split → volume per gruppo → esercizi → progressione: sempre in quest\'ordine.',
        'I suggerimenti 1RM di FORMA rispettano la logica dell\'obiettivo (forza/massa/definizione).',
        'Rivedi il programma ogni 3-4 settimane sulla Dashboard, non ogni giorno.'
      ],
      fonte:'Sintesi operativa dei moduli 4-9 applicata allo strumento FORMA.',
      quiz:[
        {q:'Il primo passo per costruire una scheda è...',opts:['Scegliere gli esercizi preferiti','Definire obiettivo, livello, giorni e attrezzatura','Copiare la scheda di un campione'],ok:0,spiega:'Prima le variabili di programma (obiettivo, giorni, attrezzi, malanni), poi gli esercizi.'},
        {q:'I suggerimenti ✨ nella tabella serie sono basati su...',opts:['Numeri casuali','Il tuo 1RM registrato e la logica dell\'obiettivo','L\'ultima volta che hai mangiato'],ok:1,spiega:'Formula di Epley inversa + finestre di ripetizioni per obiettivo: forza poche reps e carichi alti, definizione/resistenza molte e leggeri.'},
        {q:'Se il tonnellaggio stagna per 3-4 settimane...',opts:['Cambi app completamente','Aggiungi volume o carico al gruppo prioritario, oppure valuta il deload se c\'è fatica','Rinunci'],ok:1,spiega:'Progressione pianificata: si corregge una variabile alla volta e si osserva il risultato.'}
      ]
    }
  ]
};

/* ============================================================
   TEST DI SBARRAMENTO — BANCA DOMANDE SEGRETE (v16)
   Domande NON mostrate prima dell'esame: a ogni sessione di test
   il sistema estrae 2 varianti casuali da queste banche (diverse a
   ogni sessione) mescolandole con quelle a vista. Il mancato
   superamento blocca i moduli successivi (logica in main.js).
   ============================================================ */
window.FORMA_CORSO_POOL={
  m01:[
    {q:'Nel ciclo METRA, dopo "Programma" viene...',opts:['Esegui','Regola','Misura'],ok:0,spiega:'Ordine: Programma → Esegui → Misura → Regola.'},
    {q:'Il tonnellaggio si calcola come...',opts:['kg × ripetizioni di ogni serie','peso corporeo × giorni','serie × minuti'],ok:0,spiega:'Σ (carico × ripetizioni) per ogni serie svolta.'},
    {q:'Cambiare scheda ogni 2 settimane...',opts:['Accelera i progressi','Azzera la continuità dello stimolo','È richiesto dal metodo'],ok:1,spiega:'La progressione richiede settimane di continuità.'}
  ],
  m02:[
    {q:'Il grande dorsale è agonista in...',opts:['Trazioni e rematori','Panca piana','Alzate laterali'],ok:0,spiega:'I dorsali tirano: trazioni, lat machine, rematore.'},
    {q:'Il volume indiretto significa...',opts:['Serie che colpiscono un muscolo come sinergista','Le serie fatte male','Il riscaldamento'],ok:0,spiega:'Es. i tricipiti ricevono volume indiretto in tutte le spinte.'},
    {q:'Flettere il gomito con supinazione è azione del...',opts:['Bicipite','Tricipite','Deltoide'],ok:0,spiega:'Il bicipite flette il gomito e supina l\'avambraccio.'}
  ],
  m03:[
    {q:'Tenere il bilanciere lontano dal corpo nel deadlift...',opts:['Accorcia il braccio di leva sulla lombare','Lo allunga e aumenta lo stress sulla colonna','Non cambia nulla'],ok:1,spiega:'Vicino al corpo = leva più corta sulla lombare.'},
    {q:'Il rimbalzo nella discesa...',opts:['Aumenta il controllo','Elimina tensione e aumenta il rischio','È tecnica avanzata consigliata'],ok:1,spiega:'La fase eccentrica va controllata (2-3 s).'},
    {q:'Scapole "in tasca" si usano nelle...',opts:['Spinte','Trazioni laterali','Curl'],ok:0,spiega:'Nelle spinte la scapola si stabilizza retratta/depressa.'}
  ],
  m04:[
    {q:'La tensione meccanica è...',opts:['Il principale driver dell\'ipertrofia','Un mito','Solo per la forza'],ok:0,spiega:'Carico vicino al cedimento con tecnica controllata.'},
    {q:'In deficit calorico il volume consigliato è...',opts:['Più alto','Più basso (10-14 serie per gruppo)','Invariato sempre'],ok:1,spiega:'Con meno recupero disponibile il volume va ridotto.'},
    {q:'Andare a cedimento su OGNI serie...',opts:['È ottimale','Aggiunge fatica sproporzionata allo stimolo','È obbligatorio per crescere'],ok:1,spiega:'1-2 serie a cedimento reali per gruppo a sessione bastano.'}
  ],
  m05:[
    {q:'Per la forza massimale il recupero consigliato è...',opts:['30 secondi','3-5 minuti','Non serve recuperare'],ok:1,spiega:'Carichi al 85-95% 1RM richiedono recuperi lunghi.'},
    {q:'Nella doppia progressione il carico si aumenta quando...',opts:['Ogni settimana a prescindere','Chiudi in cima alla finestra di ripetizioni su tutte le serie','Ti senti motivato'],ok:1,spiega:'Prima riempi la finestra di reps, poi +2.5-5% di carico.'},
    {q:'RPE 9 corrisponde a circa...',opts:['RIR 1','RIR 5','Cedimento completato da 5 reps'],ok:0,spiega:'RPE 9 ≈ 1 ripetizione in riserva (Zourdos 2016).'}
  ],
  m06:[
    {q:'La periodizzazione a blocchi adatta a...',opts:['Atleti intermedi-avanzati','Solo principianti','Chi si allena 1 giorno a settimana'],ok:0,spiega:'Accumulo → intensificazione → prova/scarico.'},
    {q:'Nel deload si riduce...',opts:['Volume o carico del 30-50% per 1 settimana','Tutto per un mese','Solo i giorni'],ok:0,spiega:'Scarico breve e pianificato, non stop totale.'},
    {q:'La DUP prevede...',opts:['Intensità diverse alternate nella stessa settimana','Un solo carico per sempre','Cambi esercizi ogni serie'],ok:0,spiega:'Es. pesante/medio/leggero dentro la stessa settimana.'}
  ],
  m07:[
    {q:'Il sonno consigliato per un atleta è...',opts:['4-5 ore','7-9 ore','10-12 ore sempre'],ok:1,spiega:'7-9 ore: la prima variabile da sistemare.'},
    {q:'Squat e deadlift pesanti chiedono...',opts:['Più recupero sistemico delle macchine','Meno recupero','Recupero uguale a tutto'],ok:0,spiega:'I multiarticolari pesanti stressano l\'intero sistema.'},
    {q:'Se performance crolla + sonno scarso + dolori articolari...',opts:['Aumenta il volume','Deload e proteggi il sonno','Ignora e continua'],ok:1,spiega:'Sono i segnali di fatica accumulata.'}
  ],
  m08:[
    {q:'Con dolore articolare acuto...',opts:['Tira comunque con carichi alti','Non "tirare via": evita l\'esercizio doloroso e consulta se persiste','Fai stretching aggressivo'],ok:1,spiega:'Il sito non sostituisce una diagnosi professionale.'},
    {q:'Il filtro malanni di FORMA...',opts:['Esclude automaticamente gli esercizi a rischio','Aumenta i carichi','Cambia il tuo obiettivo'],ok:0,spiega:'La scheda generata rispetta le articolazioni protette.'},
    {q:'Il core stabilizzatore si allena con...',opts:['Plank, anti-rotazioni e carry','Solo addominali a corpo libero veloci','Salti alti'],ok:0,spiega:'Stabilizzazione: anti-estensione, anti-rotazione, carry.'}
  ],
  m09:[
    {q:'Il punto di saturazione proteico identificato da Morton 2018 è circa...',opts:['0.8 g/kg/die','1.6 g/kg/die','4 g/kg/die'],ok:1,spiega:'~1.6 g/kg/die, utile fino a ~2.2 in deficit.'},
    {q:'I grassi alimentari non dovrebbero scendere sotto...',opts:['0.8 g/kg per ragioni ormonali','2.5 g/kg','Zero'],ok:0,spiega:'Sotto ~0.8 g/kg l\'apporto lipidico diventa troppo basso.'},
    {q:'Il trend di peso va valutato...',opts:['Con la pesata di ieri','Su 2-3 settimane di pesate regolari','Ogni ora'],ok:1,spiega:'Il trend, non il singolo giorno.'}
  ],
  m10:[
    {q:'L\'ordine corretto per costruire la scheda è...',opts:['Obiettivo → split → volume → esercizi → progressione','Esercizi preferiti → giorni → obiettivo','Progressione → esercizi → obiettivo'],ok:0,spiega:'Prima le variabili di programma, poi gli esercizi.'},
    {q:'I suggerimenti 1RM di FORMA calcolano il carico da...',opts:['Le ripetizioni via Epley inversa','Un numero casuale','Il peso corporeo'],ok:0,spiega:'%1RM = 3000/(30+reps): carico e reps restano coerenti.'},
    {q:'Il ricalcolo del programma si fa ogni...',opts:['Giorno','3-4 settimane sulla Dashboard','Ogni serie'],ok:1,spiega:'Si corregge ciò che si misura, con cadenza settimanale/mensile.'}
  ]
};

/* ============================================================
   APPROFONDIMENTI (v16) — espansione contenuti rielaborata da corsi
   ufficiali e gratuiti verificati (linee guida pubbliche ACSM, NSCA,
   ISSN, WHO; contenuti riscritti, non copiati). Fonte video indicata
   dall'autore: playlist ufficiale del corso (YouTube).
   ============================================================ */
window.FORMA_CORSO_EXTRA={
  video:'https://youtube.com/playlist?list=PLJvHUHPqGtZg&si=NBTenEYx5aI1_xnV',
  moduli:{
    m01:`<h4>Approfondimento: dare numeri al ciclo METRA</h4><p>Le linee guida pubbliche più autorevoli (ACSM Guidelines, NSCA Essentials, position stand ISSN) concordano su un impianto comune: <b>obiettivo → variabili di programma → misurazione</b>. Tradotto in pratica settimanale: definisci quante sessioni (frequenza), quanti gruppi per sessione (struttura), quante serie per gruppo (volume), quale intensità (carico/RIR) e quale recupero. Ogni variabile ha una finestra verificabile: frequenza 2-4 sessioni per la maggior parte degli obiettivi generali, volume 10-20 serie per gruppo prioritario, intensità 65-90% 1RM secondo l'obiettivo, recupero 48-72 h per lo stesso distretto. Il valore aggiunto del sistema non è "sapere i numeri" ma <b>registrarli</b>: una variabile non annotata non può essere corretta.</p>
      <h4>Approfondimento: obiettivo SMART e vincoli reali</h4><p>Prima di generare una scheda, l'obiettivo va reso verificabile (modello SMART: specifico, misurabile, raggiungibile, rilevante, temporizzato): "voglio chiudere 5 trazioni entro 8 settimane" è programabile; "voglio mettermi in forma" non lo è. Attenzione anche ai vincoli: disponibilità settimanale reale, attrezzatura, articolazioni da proteggere, abitudini di sonno. Una scheda che ignora i vincoli viene abbandonata: la costanza (vedi le tre regole del metodo) batte sempre la perfezione teorica.</p>`,
    m02:`<h4>Approfondimento: catene cinetiche, non solo muscoli</h4><p>Oltre alla mappa dei muscoli, ragiona per <b>catene cinetiche</b>: la catena anteriore (petto, spalle anteriori, tricipiti, quadricipiti, addominali anteriori) spinge e flette; la catena posteriore (dorsali, trapezio, lombari, glutei, femorali, polpacci) tira ed estende. Un programma bilanciato alterna e pareggia i due sistemi nella settimana: questo aggiorna il concetto di "spinta/trazione" a un livello più robusto — non si bilancia solo petto vs schiena, ma l'intera catena. Esempio pratico: dopo una seduta dominata dalla catena anteriore (panca + military + squat profondo), la successiva dà spazio a rematore, stacco rumeno e pull-over.</p>
      <h4>Approfondimento: come leggere l'etichetta muscolare di un esercizio</h4><p>Nella libreria FORMA ogni esercizio elenca i muscoli in ordine: il primo è l'agonista principale (motore), gli altri sono sinergisti. Regola di programmazione: conta le serie per il gruppo solo quando è agonista o co-agonista dominante; il lavoro di sinergista "paga meno" ma non è nullo — per questo la finestra 10-20 serie settimanali considera il volume diretto e una quota ragionevole dell'indiretto.</p>`,
    m03:`<h4>Approfondimento: protocollo di riscaldamento in 3 fasi</h4><p>Le linee guida ACSM/NSCA descrivono un riscaldamento efficace come sequenza di tre fasi: <b>1) generale</b> (3-5 min di attività leggera che alza la temperatura corporea: bike, corda, camminata in salita), <b>2) mobilità specifica</b> (stretching dinamico dei distretti coinvolti nella seduta), <b>3) avvicinamento</b> (1-3 serie progressive del primo esercizio con carichi crescenti fino al ~70-80% del carico di lavoro). Il riscaldamento consigliato di FORMA in cima a ogni giorno segue esattamente questa struttura. Lo stretching statico prolungato (< 30 s di tenute intense) prima dei pesi va evitato: può ridurre temporaneamente la produzione di forza.</p>
      <h4>Approfondimento: ritmo di esecuzione</h4><p>Il ritmo (tempo) di una ripetizione si scrive come 4 numeri: eccentrica / pausa in allungamento / concentrica / pausa in contrazione (es. 3-0-1-0). Per ipertrofia un ritmo controllato in eccentrica (2-3 s) aumenta tempo sotto tensione e controllo; per forza l'eccentrica resta rapida e la concentrica esplosiva. Le note della scheda (campo "Note") sono il posto giusto per fissare il ritmo di ogni esercizio.</p>`,
    m04:`<h4>Approfondimento: distribuire il volume nella settimana</h4><p>Il volume settimanale per gruppo va distribuito su <b>almeno 2 sessioni</b> (meta-analisi sulla frequenza, Schoenfeld 2016): 14 serie di petto fatte tutte in un giorno producono più fatica inutile che 7+7 in due sedute. Regola pratica: per ogni gruppo, nessuna sessione dovrebbe superare il ~60% del volume settimanale totale del gruppo. La scheda generata da FORMA rispetta già questo criterio negli split Upper/Lower e Push/Pull/Legs; nel bro split il volume per gruppo resta concentrato: se scegli quella struttura, tieni le sessioni a 6-8 serie per gruppo e usa le multi-schede per monitorare la progressione.</p>
      <h4>Approfondimento: scegliere gli esercizi (selettore, non inventario)</h4><p>Un buon menu esercizi per ogni gruppo: <b>1-2 multiarticolari pesanti</b> (baricentro dello stimolo), <b>1-2 multiarticolari ausiliari</b> (angoli diverse), <b>1 isolamento</b> per integrare. La stabilità degli esercizi di seduta in seduta (stessi movimenti per 4-8 settimane) permette di misurare la progressione; la variazione va pianificata a cambio di blocco, non a caso ogni settimana.</p>`,
    m05:`<h4>Approfondimento: tabelle percentuali e i loro limiti</h4><p>Le percentuali dell'1RM sono mappe, non leggi: la relazione carico-repetizioni varia per individuo, esercizio e giornata. Usa la tabella del calcolatore 1RM come punto di partenza e correggi con l'RIR osservato: se a "75% = 10 reps" ne fai 15, il tuo 1RM stimato è sottostimato. Le formule (Epley, Brzycki) sono più accurate con serie da 3 a 8 ripetizioni; oltre le 12 tendono a sovrastimare. Per gli esercizi a tempo (plank, hang, hold) la programmazione va in secondi, non in percentuali.</p>
      <h4>Approfondimento: gestire le cattive giornate</h4><p>Sonno scarso, stress, ritorno da una pausa: la fatica percepita sale e le percentuali "di carta" non reggono. Protocollo pratico: mantieni gli esercizi prescritti, riduci il carico del 5-10% e alza l'RIR target di 1-2 ripetizioni; oppure accorcia la seduta ai soli multiarticolari. Una sessione gestita male che diventa deload parziale è molto meglio di un infortunio o di una settimana saltata.</p>`,
    m06:`<h4>Approfondimento: pianificare un blocco da 4 settimane</h4><p>Struttura semplice e verificabile: <b>S1-S3</b> progressione (aumenta carico o ripetizioni con la doppia progressione), <b>S4</b> deload (volume -40%, carico -10% oppure stesso carico con -2 serie per esercizio). Il blocco successivo riparte con +1 serie per gruppo prioritario o con esercizi agli angoli diverse (varianti correttive). In FORMA: duplica la scheda come "Deload S4" nelle multi-schede, riduci le serie e applica la settimana di scarico quando la Dashboard lo indica (tonnellaggio stagnante o fatica alta).</p>
      <h4>Approfondimento: quando cambiare esercizio (varianti correttive)</h4><p>Cambia esercizio solo per cause motivate: <b>1) dolore o fastidio articolare</b> ricorrente su quel movimento → variante più congeniale (es. da bilanciere a manubri o macchina), <b>2) stallo protratto</b> su un'esercizio chiave (>4 settimane senza progressione nonostante il deload) → variante o angolo diverso, <b>3) cambio di obiettivo</b>. Il resto: stabilità. Cambiare per noia è il modo più rapido per perdere il filo della progressione.</p>`,
    m07:`<h4>Approfondimento: il monitoraggio del recupero</h4><p>Tre indicatori pratici e gratuiti: <b>1) performance</b> (carichi/reps su 2-3 sessioni: il più obiettivo), <b>2) sonno e vigilia</b> (ore dormite e come ti senti al risveglio), <b>3) "segnali muscolari"</b> (dolore articolare — non muscolare — persistente). Formula decisionale: 2 indicatori su 3 in negativo → settimana di volume ridotto (-30-50%). Non serve tecnologia complessa: la coerenza del registro conta più la precisione dello strumento.</p>
      <h4>Approfondimento: attività leggera nei giorni off</h4><p>Nei giorni di riposo il movimento leggero (camminata 30-45 min, mobilità, attività ricreativa) accelera il recupero percepito senza aggiungere fatica significativa: migliora circolazione e aderenza. Ciò che va evitato è l'"allenamento nascosto": sessioni intense non pianificate che rubano recupero alle sedute chiave.</p>`,
    m08:`<h4>Approfondimento: autogestione del dolore (regola del 10%)</h4><p>Regola usata in contesti di riattivazione (da rielaborare con il tuo professionista): dolore durante l'esercizio fino a 3/10, che <b>non peggiora</b> dopo la sessione né il giorno dopo, è generalmente gestibile con carichi ridotti; dolore sopra questa soglia o che peggiora nei giorni → escludi il movimento e consulta un fisioterapista/medico. Il filtro malanni di FORMA lavora in prevenzione (esclude gli esercizi a rischio per il distretto protetto); l'autogestione quotidiana resta tua responsabilità insieme al professionista.</p>
      <h4>Approfondimento: postura in ufficio e in palestra</h4><p>La "postura" non si corregge con esercizi magici ma con <b>variabilità posizionale</b> (cambiare posizione spesso durante la giornata) + forza in range completi + equilibrio di volume. Per chi lavora seduto: pause attive ogni 45-60 min, schienale tirata (rematore, face pull) 2-3 volte a settimana e mobilità toracica. In palestra, la variazione degli angoli (panca inclinata/piana, rematore bilanciere/panca inclinata) protegge le articolazioni più di qualunque "esercizio correttivo" isolato.</p>`,
    m09:`<h4>Approfondimento: proteine, i numeri pratici</h4><p>Sintesi operativa dalle fonti citate (ISSN 2017, Morton 2018): obiettivo giornaliero <b>1.6-2.2 g/kg</b>; per pasto <b>0.3-0.4 g/kg</b> (20-40 g) distribuito in 3-5 pasti; in deficit calorico o per atleti avanzati tendi alla parte alta del range. Le fonti alimentari complete (carne, pesce, uova, latticini, legumi+cerali combinati) coprono il fabbisogno senza necessità di integrare: la proteina in polvere è praticità, non obbligo. L'idratazione quotidiana indicata dalle linee guida generali parte da ~30-35 ml/kg: il calcolatore Acqua di FORMA la personalizza con allenamento e clima.</p>
      <h4>Approfondimento: leggere le etichette senza farsi ingannare</h4><p>Tre controlli rapidi: <b>1) porzione dichiarata</b> (spesso sottodimensionata per sembrare "leggera"), <b>2) calorie per 100 g</b> (comparabile tra prodotti), <b>3) ordine degli ingredienti</b> (i primi pesano di più). Per gli sportivi basta questo: il resto del marketing (claim sulla confezione) non cambia i macronutrienti.</p>`,
    m10:`<h4>Approfondimento: checklist di lancio del tuo programma</h4><p>Prima della prima sessione: <b>1)</b> obiettivo SMART scritto, <b>2)</b> scheda generata e rifinita (volume per gruppo nelle finestre del modulo 4), <b>3)</b> massimali chiave registrati (i 3-5 esercizi principali), <b>4)</b> agenda con giorni e orari reali, <b>5)</b> promemoria pesate impostato nello Spazio Personale. Dopo 2 settimane: primo confronto sulla Dashboard. Dopo 4: blocco completato → deload → nuovo blocco. Il sistema è completo quando gira senza pensieri: metodo, strumento, dati.</p>
      <h4>Approfondimento: errori da evitare nel primo mese</h4><p>I tre errori più comuni dei principianti metodici: <b>1) troppe variabili subito</b> (cambi obiettivo, split e dieta insieme: impossibile capire cosa funziona), <b>2) sottovalutare il recupero</b> (6 sessioni intense con 6 ore di sonno: il corpo non segue), <b>3) non registrare</b> (senza dati la settimana 3 assomiglia alla settimana 1). Correzione: una variabile alla volta, recupero pianificato come le sessioni, tutto su FORMA.</p>`
  }
};
