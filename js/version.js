// version.js — numero di versione dell'app. Si aggiorna a ogni modifica:
//   • primo numero  = cambiamento grande (l'app funziona in modo diverso)
//   • secondo numero = funzione nuova o cambiata in modo visibile
//   • terzo numero  = piccola correzione
// Il numero va tenuto uguale anche in sw.js (lo controlla il test automatico).
export const APP_VERSION = '1.21.1';
export const APP_DATE = '2026-12-27';
export const CHANGELOG = [
  { v: '1.21.1', d: '2026-12-27', items: [
    'Nuove icone per le sottosezioni delle terme/relax: 🧖 (persona nel vapore) e 🛁 (vasca), accanto a ♨️.',
  ] },
  { v: '1.21.0', d: '2026-12-27', items: [
    'Icona delle sottosezioni: dal tasto ⋯ di una sottosezione si sceglie un\'icona (elenco di emoji o ne scrivi una tu). Si vede nel riquadro al posto della cartella.',
    'Sulla mappa: se la sottosezione ha l\'icona predefinita il segnaposto mostra l\'icona della sezione (Attività, Mangiare…); se l\'hai cambiata mostra quella scelta. L\'icona si sincronizza tra i due telefoni.',
  ] },
  { v: '1.20.1', d: '2026-12-27', items: [
    'Ripristino da backup più sicuro: l\'app aspetta che tutti i dati siano scritti sul telefono prima di dire "fatto".',
    'La descrizione / le note si vedono ora in tutti gli elenchi: anche nei viaggi (note del viaggio sotto il nome). Nelle altre sezioni (Prossimi eventi, Da valutare, Attività, Da vedere, Mangiare, Luoghi, Eventi passati, calendario e sottosezioni) c\'era già dalla 1.20.0.',
  ] },
  { v: '1.20.0', d: '2026-12-27', items: [
    'La descrizione di un luogo o di un evento ora si vede anche negli elenchi della schermata principale (anche dentro le sottosezioni), sotto l\'indirizzo: fino a 3 righe; tutta la descrizione si legge aprendo la scheda.',
  ] },
  { v: '1.19.1', d: '2026-12-22', items: [
    'Controllo generale ("punto zero"): file verificati uno per uno e data della versione corretta nelle Impostazioni. Nessun cambiamento di funzioni.',
  ] },
  { v: '1.19.0', d: '2026-12-12', items: [
    'Dove c\'è una posizione (luoghi, eventi, tappe dei viaggi) ora c\'è il pulsante "🗺️ Mostra sulla mappa": una piccola cartina dentro la scheda con il segnaposto della posizione trovata. Si apre da sola quando la posizione viene trovata da indirizzo, GPS o link.',
    'Se la posizione è sbagliata la correggi direttamente lì: tocca un altro punto della cartina (o trascina il segnaposto) e la posizione cambia.',
  ] },
  { v: '1.18.1', d: '2026-12-12', items: [
    'Tolto "Fatto / partecipato" dagli eventi: i vecchi eventi "fatti" o "non mi interessa" diventano "Evento passato".',
    'Un evento segnato "Evento passato" sta solo nel riquadro "Eventi passati": sparisce dal calendario e da "Prossimi eventi". (Per i luoghi resta "Fatto / visitato".)',
  ] },
  { v: '1.18.0', d: '2026-12-12', items: [
    'Il riquadro "Non mi interessa" ora è "🕰️ Eventi passati" (i più recenti per primi).',
    'Quando apri l\'app, se un evento di "Prossimi eventi" è finito, l\'app ti chiede per ognuno se mandarlo in "Eventi passati" o cancellarlo (oppure "Più tardi"). Si riconoscono anche gli eventi ricorrenti arrivati alla loro ultima data.',
    'Il tasto ✕ di un evento ora lo cancella (con conferma), perché "non mi interessa" non è più uno stato; negli eventi passati c\'è il cestino 🗑️. Nuovo stato "Evento passato" nella scheda e nei filtri.',
  ] },
  { v: '1.17.1', d: '2026-12-11', items: [
    'L\'icona del riquadro e della categoria "Luoghi" è ora lo spillo 📍 al posto del cartello del parcheggio.',
  ] },
  { v: '1.17.0', d: '2026-12-11', items: [
    'Nuovo riquadro "🅿️ Luoghi" (dopo Mangiare), con le stesse funzioni: km dalla tua posizione, ordine per distanza, sottosezioni, foto/link, condivisione. Serve per segnare parcheggi, aree di sosta e altri punti utili.',
    'Nuova categoria "Luoghi" 🅿️ (colore rosa) nei moduli dei luoghi, nel filtro per categoria, sulla mappa e come tipo di tappa nei viaggi.',
  ] },
  { v: '1.16.2', d: '2026-12-08', items: [
    'La barra "Incolla · Copia · Taglia · Seleziona tutto" ora compare solo quando tieni premuto sul campo di testo, non più a ogni tocco. Sparisce se tocchi di nuovo il campo, scrivi o esci dal campo.',
  ] },
  { v: '1.16.1', d: '2026-12-08', items: [
    'Nelle schede di luoghi ed eventi il campo "Sottosezione" ora è un menu: scegli tra le sottosezioni già presenti (per i luoghi, quelle della categoria scelta) oppure "＋ Crea una nuova sottosezione…" e scrivi il nome lì, senza uscire dalla scheda.',
  ] },
  { v: '1.16.0', d: '2026-12-06', items: [
    'Ogni viaggio ha la sua cartina: dentro al viaggio compaiono sulla mappa tutte le tappe che hanno la posizione GPS. Toccando un pin vedi nome, giorno e ora e puoi condividere/navigare; il pulsante "🗺️ Sulla cartina" di ogni tappa la mette a fuoco.',
    'Ogni tappa può avere un tipo: Mangiare, Eventi, Attività o Da vedere (facoltativo). Il pin sulla cartina e l\'etichetta nella tappa mostrano l\'icona e il colore del tipo.',
  ] },
  { v: '1.15.0', d: '2026-12-05', items: [
    'La posizione si può ora leggere anche da un link di Google Maps (o da coordinate incollate): nelle schede di tappe, eventi e luoghi c\'è il campo "Da un link di Google Maps" con il pulsante "📌 Leggi il link".',
    'I link lunghi e le coordinate funzionano subito; i link brevi (maps.app.goo.gl) richiedono il "lettore dei link" attivato in Impostazioni, altrimenti l\'app cerca il posto dal nome.',
  ] },
  { v: '1.14.0', d: '2026-12-05', items: [
    'Itinerario giorno per giorno: ogni tappa ha ora nome, descrizione, data, ora, link internet e posizione GPS (con indirizzo, GPS, mappa o ricerca). Ogni tappa si può modificare, condividere/navigare e togliere.',
    'Le tappe restano solo dentro al viaggio: non compaiono nel calendario, nella mappa né nei riquadri della schermata principale.',
  ] },
  { v: '1.13.0', d: '2026-12-03', items: [
    'Sottosezioni dentro ai riquadri (Prossimi eventi, Da valutare, Attività, Da vedere, Mangiare, Non mi interessa): in ogni riquadro il pulsante "＋ Nuova sottosezione" crea un gruppo (es. "Pizzerie" in Mangiare) e ci metti dentro gli elementi che vuoi.',
    'Il pulsante ⋯ accanto al nome di una sottosezione la rinomina, sposta gli elementi o la elimina (gli elementi non si cancellano). Nelle schede di luoghi ed eventi c\'è il nuovo campo "Sottosezione".',
    'Dentro ogni sottosezione restano l\'ordine per distanza (luoghi) e per data (eventi). Si sincronizzano tra i due telefoni.',
  ] },
  { v: '1.12.0', d: '2026-12-01', items: [
    'Nei riquadri Attività, Da vedere e Mangiare i luoghi sono in ordine di distanza: il più vicino in alto (quelli già "fatti" restano in fondo).',
    'I km ora si calcolano dalla posizione GPS in cui ti trovi adesso e si aggiornano da soli quando ti sposti o riapri l\'app. Se il GPS è spento o negato si usa la posizione di casa. In Impostazioni c\'è l\'interruttore.',
    'I km compaiono anche sugli eventi (se hanno un posto sulla mappa), nelle righe e nella scheda. Gli eventi restano in ordine di data dentro ai riquadri.',
    'Anche il filtro "Entro N km" usa la posizione attuale.',
  ] },
  { v: '1.11.0', d: '2026-11-29', items: [
    'Solo gli eventi passano da "Da valutare" (⭐ / ✕). Attività, Da vedere e Mangiare vanno direttamente nel loro riquadro, senza stellina e X: se non servono più si eliminano dalla scheda. Nella scheda di un luogo resta solo "Fatto / visitato". I luoghi che prima erano in "Da valutare" ora sono nel loro riquadro.',
    'Nel nuovo evento (e nella modifica) ora si può scegliere anche la categoria "Eventi".',
    'Google Calendar: nella scheda di ogni evento con una data c\'è "Aggiungi a Google Calendar" (si apre il tuo calendario con l\'evento già compilato, anche con la ripetizione) e il file .ics. In "Prossimi eventi" e nelle Impostazioni c\'è "Esporta in Google Calendar" per mandare tutti gli eventi insieme. Ognuno lo fa col proprio account: l\'app non entra nel calendario di nessuno.',
  ] },
  { v: '1.10.0', d: '2026-11-29', items: [
    'Nuova schermata Impostazioni › "Cambia l\'aspetto dell\'app": puoi cambiare lo sfondo (una tua foto, un colore pieno o una sfumatura), l\'opacità del calendario e dei riquadri, il colore e l\'opacità della barra in alto e di una fascia colorata in basso, con anteprima. Resta solo su questo telefono.',
    'La categoria "Eventi" ora ha l\'icona del calendario (📅) al posto dello spillo.',
    'Il riquadro "Attività" ora sta tra "Da valutare" e "Da vedere".',
  ] },
  { v: '1.9.3', d: '2026-11-29', items: [
    'Il riquadro che si chiamava "Eventi" ora si chiama "Attività". Quando segni ⭐ "mi interessa" un luogo di tipo attività, finisce solo lì (non più anche in "Prossimi eventi"). Gli eventi con la data restano in "Prossimi eventi" e nel calendario.',
  ] },
  { v: '1.9.2', d: '2026-11-28', items: [
    'Link di Google Maps: quando il link contiene "Nome, Via, numero, CAP Città" (come Paradiso Perduto), nome e indirizzo vengono separati e il posto si cerca con la città giusta (Venezia), non più per solo nome.',
    'Sistemato il testo a capo e gli stili in tutta l\'app (il risultato di "Leggi questo link" ora va a capo, le descrizioni mantengono le righe).',
  ] },
  { v: '1.9.1', d: '2026-11-28', items: [
    'Il riquadro e la categoria "Luoghi" ora si chiamano "Eventi".',
    'Link di Google Maps: corretto l\'errore che metteva il posto in mezzo agli Stati Uniti (era la vista di partenza di Google, non il posto). Ora viene scartata e si usa l\'indirizzo che Google scrive nel titolo del posto.',
    'Lettore dei link aggiornato (v2: cerca la posizione anche nella pagina di Google) e nuovo riquadro nelle Impostazioni "Leggi questo link" per vedere cosa trova. L\'indirizzo del lettore è già scritto in config.js, quindi vale su entrambi i telefoni.',
  ] },
  { v: '1.9.0', d: '2026-11-28', items: [
    'In ogni campo dove si scrive compare una barra con "Incolla", "Copia", "Taglia" e "Seleziona tutto" (anche quando il menu del telefono non esce).',
    'Link di Google Maps: nuovo "lettore dei link" gratuito (si crea una volta sola dalle Impostazioni, nel tuo account Google) che legge la posizione vera dietro il link breve, così il posto non viene più scambiato con uno omonimo in un\'altra città.',
    'Se il lettore non c\'è e il testo condiviso ha solo il nome, l\'app non sceglie più da sola: mostra il posto trovato (anche uno solo) e chiede conferma.',
  ] },
  { v: '1.8.0', d: '2026-11-25', items: [
    '"Cose da portare" ora è una tendina con elenco compatto stile Google Keep: scrivi una voce e premi Invio, spunti la casella per depennare (la voce scende in "Già in valigia"), tocchi il testo per correggerlo.',
    'Contatori sempre visibili: quante voci restano da depennare e quante sono già fatte.',
    'Se scrivi due volte la stessa voce (anche con maiuscole o accenti diversi) la seconda compare in rosso con la scritta "doppia".',
    'Se incolli un elenco di più righe (anche da Keep) diventa una voce per riga.',
    'Nelle finestre l\'elenco non torna più in cima a ogni modifica e le sezioni in fondo non si schiacciano più.',
  ] },
  { v: '1.7.0', d: '2026-11-25', items: [
    'Viaggi → "Cose da portare": nuovi bottoni "Invia la lista (Google Keep…)" e "Copia la lista". Il menu di Android permette di scegliere Google Keep, WhatsApp, e-mail. Si inviano le voci non ancora messe in valigia.',
  ] },
  { v: '1.6.0', d: '2026-11-22', items: [
    'Novità tra i due telefoni: ogni evento o luogo porta il nome di chi l\'ha creato; se l\'altro telefono aggiunge qualcosa compare un avviso (app aperta) e, alla riapertura, un riquadro giallo "Elena ha aggiunto…" con l\'etichetta 🆕 sulle schede nuove. Si segnano come viste aprendole o con "Segna come viste".',
    'Tolto il numero di versione dal titolo (resta nelle Impostazioni) e tolto il bottone per ingrandire la mappa.',
    '"Usa il GPS ora": risponde subito, ripiega sulla posizione da rete se il GPS non arriva, scrive il risultato o l\'errore dentro la finestra e spiega come attivare il permesso.',
  ] },
  { v: '1.5.0', d: '2026-11-21', items: [
    'Nuova categoria "Luoghi" per i segnaposto GPS: si sceglie accanto a Mangiare, Attività e Da vedere quando si crea o si modifica un luogo.',
    'I segnaposto "Luoghi" non vanno in "Da valutare": stanno subito nel riquadro "Luoghi" (se li segni ✕ vanno in "Non mi interessa").',
    'Sulla mappa hanno il loro colore (verde acqua) e c\'è il nuovo bottone filtro "Luoghi" in alto.',
    'Gli eventi continuano ad avere solo Mangiare, Attività e Da vedere.',
  ] },
  { v: '1.4.0', d: '2026-11-21', items: [
    'Nuovo sfondo: la foto del bosco d\'autunno al posto del tramonto.',
  ] },
  { v: '1.3.1', d: '2026-11-21', items: [
    'Luoghi di tipo "attività": appena creati vanno in "Da valutare"; con ⭐ "mi interessa" passano in "Prossimi eventi" (sotto gli eventi, nella parte "Attività (senza data)").',
    '"Luoghi" raccoglie le attività già fatte; "Da vedere" e "Mangiare" restano come prima.',
    'Il calendario mostra sempre tutti gli eventi che hanno una data, qualunque sia lo stato e anche con il filtro "stato" attivo.',
  ] },
  { v: '1.3.0', d: '2026-11-21', items: [
    'Riquadri riorganizzati in base allo stato: tutto ciò che è nuovo o "da valutare" sta solo in "Da valutare".',
    'Con ⭐ "mi interessa": gli eventi vanno in "Prossimi eventi"; i luoghi in "Da vedere", "Mangiare" oppure "Luoghi" (attività) secondo la categoria.',
    'Con ✕ "non mi interessa": tutto va nel nuovo riquadro "Non mi interessa" (si può rimettere in "Da valutare" con un tocco).',
    'Nuovi riquadri "Da vedere" e "Mangiare".',
  ] },
  { v: '1.2.1', d: '2026-11-21', items: [
    'Tasto "Condividi foto" su tutte le locandine: nella scheda dell\'evento, nella bozza da foto e nell\'anteprima ingrandita. Si invia solo la foto ridotta, senza posizione GPS né dati nascosti.',
  ] },
  { v: '1.2.0', d: '2026-11-21', items: [
    'Nuovo pulsante "Condividi / Naviga" su luoghi ed eventi con posizione (anche nel fumetto sulla mappa): Waze, WhatsApp, Google Maps, altre app di mappe, condivisione Android e copia delle coordinate.',
    'Viene inviata solo la posizione (nome, indirizzo, punto sulla mappa), mai le note personali.',
  ] },
  { v: '1.1.0', d: '2026-11-20', items: [
    'Corretto: la foto della locandina ora viene letta (prima la scelta del file si perdeva).',
    'Se la lettura del testo non riesce, si apre comunque la scheda con la foto allegata.',
    'Link: Facebook e Instagram salvano solo il link e spiegano cosa fare; con Claude attivo si leggono anche i siti normali.',
    'Posizione da Google Maps: nome e indirizzo puliti, coordinate incollate lette esattamente, scelta tra più risultati.',
    'Nuovo aspetto chiaro con sfondo da tramonto; mappa chiara.',
    'Anteprime delle locandine più grandi e apribili a tutto schermo.',
    'Tolta la sezione Statistiche.',
    'Il numero di versione si vede in alto e nelle Impostazioni.',
  ] },
  { v: '1.0.0', d: '2026-11-19', items: ['Prima versione.'] },
];
