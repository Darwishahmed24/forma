/* ============================================================================
   MODELLO VUOTO per lo sviluppo locale — FORMA 400
   ============================================================================
   1) Copia questo file come "email-config.js" (è già escluso dal commit da
      .gitignore).
   2) Incolla i tuoi valori EmailJS (emailjs.com → Email Services → Service ID,
      Email Templates → Template ID, Account → General → Public Key):

window.FORMA_EMAILJS = {
  serviceId:  'service_xxxxxxxxxxxxx',
  templateId: 'template_xxxxxxxxx',
  publicKey:  'xxxxxxxxxxxxxxxxx'
};

   3) In produzione NON serve questo file: il workflow di deploy genera
      email-config.js dal Secret GitHub EMAILJS_CONFIG
      (Settings → Secrets and variables → Actions → New repository secret,
      valore: {"serviceId":"...","templateId":"...","publicKey":"..."}).
   Se il file o il Secret mancano, l'app funziona comunque: il codice di
   verifica va al gestore con la richiesta manuale (mailto).
   ============================================================================ */
window.FORMA_EMAILJS = { serviceId: '', templateId: '', publicKey: '' };
