// Prova dell'interfaccia in un browser vero (modalità "solo questo telefono"; rete esterna non disponibile).
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const URL_APP = process.argv[2] || 'http://127.0.0.1:8765/index.html';
const SHOTS = process.argv[3] || '/tmp';
let n = 0;
const step = async (name, fn) => { try { await fn(); n++; console.log('ok  ', name); } catch (e) { console.error('FAIL', name, '\n  ', String(e.message).split('\n').slice(0, 4).join('\n   '), '\n   at', (String(e.stack).match(/ui-test\.mjs:\d+/g) || []).join(' ')); process.exitCode = 1; } };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT', timezoneId: 'Europe/Rome', serviceWorkers: 'block' });
// Orologio fisso a domenica 29 novembre 2026: così la prova dà sempre lo stesso risultato, qualunque sia il giorno in cui la si lancia
await ctx.clock.setFixedTime(new Date('2026-11-29T10:00:00+01:00'));
// Prova sempre in modalità "solo questo telefono" (la rete esterna non c'è) e con un lettore di testo finto,
// così si prova tutto il percorso della foto senza scaricare nulla.
await ctx.addInitScript(() => {
  try { localStorage.setItem('ae.localOnly', '1'); if (!localStorage.getItem('ae.settings')) localStorage.setItem('ae.settings', JSON.stringify({ resolverUrl: 'off' })); } catch { /* ignora */ }
  window.Tesseract = { createWorker: async () => ({
    recognize: async () => ({ data: { text: 'FESTA DELLA ZUCCA\nSabato 5 dicembre 2026\nore 18:00\nPresso Piazza Libertà, Breganze\nIngresso 5 euro' } }),
    terminate: async () => {},
  }) };
});
const nominatimLog = [];
await ctx.route('https://nominatim.openstreetmap.org/**', (route) => {
  const q = new URL(route.request().url()).searchParams.get('q') || '';
  nominatimLog.push(q);
  const body = /Via Roma/i.test(q)
    ? [{ lat: '45.7664', lon: '11.7354', display_name: 'Via Roma 1, Bassano del Grappa, Vicenza, Veneto, Italia', name: '' }, { lat: '41.9028', lon: '12.4964', display_name: 'Via Roma 1, Roma, Lazio, Italia', name: '' }]
    : /Paradiso Perduto.*Venezia|Misericordia.*Venezia/i.test(q) ? [{ lat: '45.44570', lon: '12.32880', display_name: 'Paradiso Perduto, Fondamenta della Misericordia, Cannaregio, Venezia, Veneto, Italia', name: 'Paradiso Perduto' }]
    : /Paradiso Perduto/i.test(q) ? [{ lat: '45.76573', lon: '10.80841', display_name: 'Paradiso perduto, Via Posterna, Calchere, Malcesine, Verona, Veneto, Italia', name: 'Paradiso perduto' }]
      : [];
  route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::|403|404|blocked/i.test(m.text())) errors.push('console: ' + m.text()); });
await page.goto(URL_APP, { waitUntil: 'load' });
await page.waitForSelector('.cal-grid');

const sheet = () => page.locator('.sheet').last();
const addMenu = async (label) => { await page.click('#fab'); await page.getByRole('button', { name: label }).click(); };

await step('avvio: calendario del mese corrente, sezioni chiuse', async () => {
  assert.match(await page.locator('.cal-head h2').innerText(), /Novembre 2026/);
  assert.equal(await page.locator('.cal-cell').count(), 42);
  assert.equal(await page.locator('details.sec[open]').count(), 0);
  assert.equal(await page.locator('details.sec').count(), 7);
  assert.deepEqual(await page.locator('details.sec > summary').allInnerTexts().then((a) => a.map((t) => t.replace(/\s*\d+\s*$/, '').replace(/\s+/g, ' ').trim())), ['📅 Prossimi eventi', '❔ Da valutare', '🎯 Attività', '🏛️ Da vedere', '🍽️ Mangiare', '🚫 Non mi interessa', '🧳 Viaggi']);
  assert.doesNotMatch(await page.locator('#sections').innerText(), /Statistiche/);
  assert.equal((await page.locator('header.top h1').innerText()).trim(), 'Attività ed eventi');      // niente numero di versione nel titolo
  assert.equal(await page.locator('#ver').count(), 0);
  assert.equal(await page.locator('#gate').isHidden(), true);
  assert.match(await page.locator('#syncState').innerText(), /questo telefono/i);
});
await step('mappa: se non carica, messaggio chiaro e app funzionante', async () => {
  await page.waitForSelector('#map .map-msg, #map .leaflet-container', { timeout: 20000 });
  const msg = await page.locator('#map .map-msg').count();
  assert.ok(msg === 1 || (await page.locator('#map .leaflet-container').count()) === 1);
});

await step('nuovo evento a mano con ripetizione ogni sabato', async () => {
  await addMenu('Nuovo evento a mano');
  await page.getByLabel('Titolo *').fill('Mercato del sabato');
  await sheet().getByRole('button', { name: /Mangiare/ }).click();
  await page.getByLabel('Data di inizio').fill('2026-11-21');
  await page.getByLabel('Ora di inizio').fill('08:00');
  await page.getByLabel('Ora di fine').fill('13:00');
  await page.getByLabel('Descrizione').fill('Bancarelle di prodotti locali in piazza.');
  await page.locator('.sheet select').filter({ has: page.locator('option[value="weekly"]') }).selectOption('weekly');
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForSelector('.toast');
  await page.waitForSelector('.cal-cell[data-date="2026-11-21"] .bar');
  // Sabati di novembre: 21 e 28 (il 21 è la prima occorrenza)
  assert.equal(await page.locator('.cal-cell[data-date="2026-11-21"] .bar').count(), 1);
  assert.equal(await page.locator('.cal-cell[data-date="2026-11-28"] .bar').count(), 1);
  assert.equal(await page.locator('.cal-cell[data-date="2026-11-14"] .bar').count(), 0);
  assert.equal(await page.locator('.cal-cell[data-date="2026-11-21"] .bar.cat-mangiare').count(), 1);
  assert.equal(await page.locator('.cal-cell.sel').getAttribute('data-date'), '2026-11-21');
});
await step('stato: da valutare → mi interessa → non mi interessa', async () => {
  const row = page.locator('.day-panel .row').first();
  assert.ok((await row.getAttribute('class')).includes('st-da_valutare'));
  await row.getByRole('button', { name: 'Mi interessa', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.day-panel .row.st-interessa'));
  assert.equal(await page.locator('.cal-cell[data-date="2026-11-21"] .bar.st-interessa').count(), 1);
  await page.locator('.day-panel .row').first().getByRole('button', { name: 'Non mi interessa', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.day-panel .row.st-non_interessa'));
  await page.locator('.day-panel .row').first().getByRole('button', { name: 'Non mi interessa', exact: true }).click(); // torna da valutare
  await page.waitForFunction(() => document.querySelector('.day-panel .row.st-da_valutare'));
});
await step('scheda dettaglio, "salta questa data" e tasto indietro', async () => {
  await page.locator('.day-panel .row .main').first().click();
  await page.waitForSelector('.sheet');
  assert.match(await sheet().innerText(), /Mercato del sabato/);
  assert.match(await sheet().innerText(), /Ogni settimana/);
  await sheet().getByRole('button', { name: /Salta solo questa data/ }).click();
  await page.locator('.sheet').last().getByRole('button', { name: 'Salta questa data' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.cal-cell[data-date="2026-11-21"] .bar').length === 0);
  assert.equal(await page.locator('.cal-cell[data-date="2026-11-28"] .bar').count(), 1);
  assert.equal(await page.locator('.sheet').count(), 0);
});
await step('Android "indietro" chiude la finestra aperta', async () => {
  await page.click('#fab');
  assert.equal(await page.locator('.sheet').count(), 1);
  await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});
await step('evento da testo: legge titolo, data, ora, prezzo, luogo', async () => {
  await addMenu('Evento da link o testo');
  await page.locator('.sheet textarea').fill('SAGRA DI SAN MARTINO\nSabato 28 e domenica 29 novembre\nore 19:30 apertura stand\nPresso Piazza Libertà, Breganze\nIngresso libero\nhttps://www.facebook.com/events/123456');
  await sheet().getByRole('button', { name: 'Leggi' }).click();
  await page.waitForFunction(() => [...document.querySelectorAll('input')].some((i) => i.value === 'SAGRA DI SAN MARTINO'));
  assert.equal(await page.getByLabel('Data di inizio').inputValue(), '2026-11-28');
  assert.equal(await page.getByLabel('Data di fine (se più giorni)').inputValue(), '2026-11-29');
  assert.equal(await page.getByLabel('Ora di inizio').inputValue(), '19:30');
  assert.equal(await page.getByLabel('Prezzo').inputValue(), 'Gratuito');
  assert.match(await page.getByLabel('Link dell\'evento').inputValue(), /facebook\.com\/events\/123456/);
  assert.match(await page.locator('.warn').first().innerText(), /controlla/i);
  await page.screenshot({ path: `${SHOTS}/form-evento.png` });
});
await step('chiusura con modifiche chiede conferma', async () => {
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 2);
  assert.match(await sheet().innerText(), /modifiche non salvate/i);
  await sheet().getByRole('button', { name: /Continua a modificare/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 1);
});
await step('salva evento letto da testo e lo vede nel calendario', async () => {
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.waitForFunction(() => document.querySelectorAll('.cal-cell[data-date="2026-11-28"] .bar').length === 2);
  assert.equal(await page.locator('.cal-cell[data-date="2026-11-28"] .bar').count(), 2); // mercato + sagra
  assert.equal(await page.locator('.cal-cell[data-date="2026-11-29"] .bar').count(), 1);
});
await step('sicurezza: il testo non diventa codice', async () => {
  await addMenu('Nuovo evento a mano');
  await page.getByLabel('Titolo *').fill('<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>');
  await page.getByLabel('Data di inizio').fill('2026-11-25');
  await page.getByLabel('Link dell\'evento').fill('javascript:window.__xss=3');
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForSelector('.toast');
  assert.equal(await page.locator('.toast').first().innerText(), 'Il link non è valido (deve iniziare con https://).');
  await page.getByLabel('Link dell\'evento').fill('');
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.locator('.cal-cell[data-date="2026-11-25"]').click();
  assert.match(await page.locator('.day-panel .title').first().innerText(), /<img src=x/);
  assert.equal(await page.evaluate(() => window.__xss), undefined);
  assert.equal(await page.locator('.day-panel img').count(), 0);
});
await step('luogo a mano, sezioni a tendina e filtri', async () => {
  await addMenu('Nuovo luogo a mano');
  await page.getByLabel('Nome *').fill('Osteria Al Ponte');
  await sheet().getByRole('button', { name: /Mangiare/ }).click();
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  const secText = (id) => page.evaluate((x) => document.querySelector(`details.sec[data-id="${x}"]`).innerText, id);
  const secOpen = (id) => page.evaluate((x) => { document.querySelector(`details.sec[data-id="${x}"]`).open = true; }, id);
  const badge = (id) => page.locator(`details.sec[data-id="${id}"] .badge`).innerText();
  for (const id of ['eval', 'eat', 'see', 'places', 'no', 'next']) await secOpen(id);
  // i luoghi non si valutano: il nuovo luogo "mangiare" sta subito in "Mangiare" (solo lì), senza ⭐ e ✕
  await page.waitForFunction(() => /Osteria Al Ponte/.test(document.querySelector('details.sec[data-id="eat"]').innerText));
  for (const id of ['eval', 'see', 'places', 'no', 'next']) assert.doesNotMatch(await secText(id), /Osteria Al Ponte/, `non deve stare in ${id}`);
  assert.equal(await badge('eat'), '1');
  assert.equal(await page.locator('details.sec[data-id="eat"] .row', { hasText: 'Osteria Al Ponte' }).locator('.acts button').count(), 0);
  // luogo di tipo "attività": subito e solo nel riquadro "Attività"
  await addMenu('Nuovo luogo a mano');
  await page.getByLabel('Nome *').fill('Parco Avventura');
  await sheet().getByRole('button', { name: /Attività/ }).click();
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.waitForFunction(() => /Parco Avventura/.test(document.querySelector('details.sec[data-id="places"]').innerText));
  for (const id of ['next', 'eval', 'eat', 'see', 'no']) assert.doesNotMatch(await secText(id), /Parco Avventura/, `non deve stare in ${id}`);
  // filtro per categoria: tolgo "Mangiare" → luogo, mercato e sagra (anche la sagra è stata riconosciuta come "mangiare") spariscono
  await page.locator('#filters .chip.cat-mangiare').click();
  await page.waitForFunction(() => !/Osteria Al Ponte/.test(document.querySelector('details.sec[data-id="eat"]').innerText));
  await page.waitForFunction(() => document.querySelectorAll('.cal-cell[data-date="2026-11-28"] .bar').length === 0);
  await page.locator('#filters .chip.cat-mangiare').click();
  await page.waitForFunction(() => document.querySelectorAll('.cal-cell[data-date="2026-11-28"] .bar').length === 2);
});
await step('categoria "Eventi" (ex Luoghi): segnaposto semplice, subito nel riquadro Eventi, non in Da valutare', async () => {
  const secText = (id) => page.evaluate((x) => document.querySelector(`details.sec[data-id="${x}"]`).innerText, id);
  // il luogo ha 4 categorie, l'evento ora ha anche "Eventi"
  await addMenu('Nuovo luogo a mano');
  assert.equal(await sheet().locator('.chip.cat-luoghi').count(), 1);
  await page.getByLabel('Nome *').fill('Via Gasparona');
  await sheet().getByRole('button', { name: /Eventi/ }).click();
  assert.equal(await page.getByLabel('Stato').inputValue(), 'interessa');
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.evaluate(() => { for (const id of ['eval', 'places']) document.querySelector(`details.sec[data-id="${id}"]`).open = true; });
  await page.waitForFunction(() => /Via Gasparona/.test(document.querySelector('details.sec[data-id="places"]').innerText));
  for (const id of ['eval', 'next', 'eat', 'see', 'no']) assert.doesNotMatch(await secText(id), /Via Gasparona/, `non deve stare in ${id}`);
  // "Fatto / visitato" è l'unico stato dei luoghi: resta nel riquadro con l'etichetta
  await page.locator('details.sec[data-id="places"] .row', { hasText: 'Via Gasparona' }).locator('.main').click();
  await page.getByRole('button', { name: /Modifica/ }).click();
  assert.deepEqual(await page.getByLabel('Stato').locator('option').allInnerTexts(), ['📌 Da fare / da tenere', '✓ Fatto / visitato']);
  await page.getByLabel('Stato').selectOption('fatto');
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 1);
  await page.waitForTimeout(300);
  assert.match(await secText('places'), /Via Gasparona[\s\S]*Fatto/);
  assert.doesNotMatch(await secText('eval'), /Via Gasparona/);
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  // il nuovo evento può avere la categoria "Eventi" (e le altre tre)
  await addMenu('Nuovo evento a mano');
  assert.equal(await sheet().locator('.chip.cat-mangiare, .chip.cat-attivita, .chip.cat-vedere, .chip.cat-luoghi').count(), 4);
  await sheet().locator('.chip.cat-luoghi').click();
  assert.equal(await sheet().locator('.chip.cat-luoghi').getAttribute('aria-pressed'), 'true');
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await page.getByRole('button', { name: 'Chiudi senza salvare' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  // filtro in alto: c'è il bottone "Eventi"
  assert.equal(await page.locator('#filters .chip.cat-luoghi').count(), 1);
});
await step('calendario: mostra sempre tutti gli eventi con data, anche con il filtro "stato" attivo', async () => {
  // un "indietro" del browser lasciato dal passaggio prima può finire un attimo dopo e annullare il ricaricamento: aspetto e, se serve, riprovo
  const reloadSafe = async () => {
    await page.waitForTimeout(700);
    for (let k = 0; k < 3; k++) { try { await page.reload({ waitUntil: 'load' }); return; } catch (e) { if (!/ERR_ABORTED|detached/.test(e.message) || k === 2) throw e; await page.waitForTimeout(500); } }
  };
  const bars = () => page.locator('.cal-cell[data-date="2026-11-28"] .bar').count();
  const before = await bars();
  assert.ok(before >= 1);
  await page.evaluate(() => localStorage.setItem('ae.filters', JSON.stringify({ cats: ['mangiare', 'attivita', 'vedere'], status: 'non_interessa', km: 0 })));
  await reloadSafe();
  await page.waitForSelector('.cal-grid');
  assert.equal(await bars(), before);
  await page.evaluate(() => localStorage.setItem('ae.filters', JSON.stringify({ cats: ['mangiare', 'attivita', 'vedere'], status: 'all', km: 0 })));
  await reloadSafe();
  await page.waitForSelector('.cal-grid');
});
await step('viaggio: crea, aggiunge budget, valigia e itinerario', async () => {
  await page.locator('details.sec[data-id="trips"] > summary').click();
  await page.getByRole('button', { name: '＋ Nuovo viaggio' }).click();
  await page.getByLabel('Nome *').fill('Giappone 2027');
  await page.getByLabel('Partenza').fill('2027-04-01');
  await page.getByLabel('Ritorno').fill('2027-04-15');
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Giappone 2027")');
  await page.locator('.sheet input[placeholder^="Voce"]').fill('Volo');
  await page.locator('.sheet input[placeholder^="Importo"]').fill('850');
  await page.getByRole('button', { name: '＋ Aggiungi voce' }).click();
  await page.waitForSelector('text=Volo — ');
  // "Cose da portare": tendina stile Google Keep
  await page.locator('details.pack > summary').click();
  await page.locator('.sheet .pk-add').fill('Passaporto');
  await page.locator('.sheet .pk-add').press('Enter');
  await page.waitForSelector('.pk:has(input[aria-label="Depenna: Passaporto"])');
  await page.locator('.sheet .pk-add').fill('Caricabatterie');
  await page.locator('.sheet .pk-add').press('Enter');
  await page.waitForSelector('.pk:has(input[aria-label="Depenna: Caricabatterie"])');
  assert.ok(await page.locator('details.pack').evaluate((d) => d.open), 'la tendina resta aperta dopo aver aggiunto');
  assert.equal(await page.locator('.pk-count .n-todo').innerText(), '2 da depennare');
  assert.equal(await page.locator('.pk-count .n-done').innerText(), '0 fatte');
  // voce doppia (anche con maiuscole/accenti diversi): la seconda diventa rossa
  await page.locator('.sheet .pk-add').fill('passaporto ');
  await page.locator('.sheet .pk-add').press('Enter');
  await page.waitForFunction(() => document.querySelectorAll('.pk').length === 3);
  assert.equal(await page.locator('.pk.dup').count(), 1);
  assert.ok(await page.locator('.pk.dup .pk-dup').isVisible());
  assert.equal(await page.locator('.pk.dup .pk-txt').inputValue(), 'passaporto');
  assert.ok(await page.locator('.pk-count .n-dup').isVisible());
  const dupColor = await page.locator('.pk.dup .pk-txt').evaluate((e) => getComputedStyle(e).color);
  assert.match(dupColor, /^rgb\((1[6-9]\d|2\d\d), \d{1,2}, \d{1,2}\)$/, 'il testo doppio è rosso: ' + dupColor);
  // incollare un elenco: una voce per riga, senza puntini
  await page.locator('.sheet .pk-add').evaluate((inp) => {
    const dt = new DataTransfer(); dt.setData('text', '- [ ] Crema solare\n• Cuffie\n\n3) Ombrello');
    inp.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await page.waitForFunction(() => document.querySelectorAll('.pk').length === 6);
  assert.ok(await page.locator('.pk:has(input[aria-label="Depenna: Crema solare"]) .pk-txt').inputValue() === 'Crema solare');
  // depennare: la voce passa in "Già in valigia" e i conti si aggiornano
  await page.locator('.pk input[aria-label="Depenna: Cuffie"]').check();
  await page.waitForSelector('.pk.done:has(input[aria-label="Depenna: Cuffie"])');
  assert.equal(await page.locator('.pk-count .n-todo').innerText(), '5 da depennare');
  assert.equal(await page.locator('.pk-count .n-done').innerText(), '1 fatte');
  assert.ok(await page.getByText('Già in valigia (1)').isVisible());
  // il riassunto sulla riga chiusa riporta i conti
  await page.locator('details.pack > summary').click();
  assert.match(await page.locator('details.pack > summary .badge').innerText(), /5 da depennare · 1 fatte/);
  await page.locator('details.pack > summary').click();
  // tolgo le voci in più per tornare alla lista di prova
  for (const nm of ['Crema solare', 'Ombrello']) await page.locator(`.pk:has(input[aria-label="Depenna: ${nm}"]) .x-btn`).click();
  await page.waitForFunction(() => document.querySelectorAll('.pk').length === 4);
  await page.locator('.pk:has(input[aria-label="Depenna: Cuffie"]) .x-btn').click();
  await page.waitForFunction(() => document.querySelectorAll('.pk').length === 3);
  await page.locator('.pk.dup .x-btn').click();
  await page.waitForFunction(() => document.querySelectorAll('.pk').length === 2);
  assert.equal(await page.locator('.pk.dup').count(), 0);
  await page.locator('.pk:has(input[aria-label="Depenna: Caricabatterie"]) .x-btn').click();
  await page.waitForFunction(() => document.querySelectorAll('.pk').length === 1);
  // la lista si può inviare ad altre app (Google Keep…): una voce per riga
  await page.evaluate(() => { window.__sharedList = []; navigator.share = async (d) => { window.__sharedList.push(d); }; });
  await page.getByRole('button', { name: /Invia la lista/ }).click();
  await page.waitForFunction(() => window.__sharedList.length === 1);
  const sl = await page.evaluate(() => window.__sharedList[0]);
  assert.equal(sl.text, '🧳 Giappone 2027 — cose da portare\nPassaporto');
  assert.ok(await page.getByRole('button', { name: /Copia la lista/ }).isVisible());
  // itinerario: ogni tappa ha nome, descrizione, data, ora, link e posizione GPS, e resta solo dentro al viaggio
  // Leaflet non si può scaricare dal sandbox: ne metto una finta che registra i pin messi sulla cartina del viaggio
  await page.evaluate(() => {
    window.__tm = { markers: [], opened: '' };
    window.L = {
      map: () => ({ setView() { return this; }, fitBounds() {}, invalidateSize() {}, getZoom: () => 10 }),
      tileLayer: () => ({ addTo() {} }),
      layerGroup: () => ({ addTo() { return this; }, clearLayers() { window.__tm.markers = []; } }),
      divIcon: (o) => o,
      marker: (ll, o) => { const m = { bindPopup() { return m; }, addTo() { window.__tm.markers.push({ title: o.title, icon: o.icon.html.textContent }); return m; }, getLatLng: () => ll, openPopup() { window.__tm.opened = o.title; } }; return m; },
    };
  });
  await ctx.grantPermissions(['geolocation'], { origin: new URL(URL_APP).origin });
  await ctx.setGeolocation({ latitude: 35.6762, longitude: 139.6503 });
  await page.getByRole('button', { name: /Aggiungi una tappa/ }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuova tappa")');
  await sheet().getByRole('button', { name: 'Salva' }).click();                     // senza nome: errore
  assert.ok(await page.locator('.toast').filter({ hasText: 'nome della tappa' }).count() >= 1);
  await sheet().locator('input[placeholder^="Es. Visita"]').fill('Arrivo a Tokyo');
  await sheet().locator('input[type=date]').fill('2027-04-02');
  await sheet().locator('input[type=time]').fill('09:30');
  await sheet().locator('textarea').fill('Ritiro valigie e treno per l\'hotel');
  await sheet().locator('input[placeholder="https://…"]').fill('https://example.org/hotel');
  await sheet().getByRole('button', { name: /Uso il GPS/ }).click();
  await sheet().getByText(/Posizione sulla mappa: 35\.67620, 139\.65030/).waitFor();
  await sheet().locator('.field', { hasText: 'Che tipo di tappa' }).locator('select').selectOption('mangiare');
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForSelector('.day-head');
  let stop = page.locator('.stop', { hasText: 'Arrivo a Tokyo' });
  assert.match(await stop.innerText(), /09:30 — Arrivo a Tokyo[\s\S]*Ritiro valigie[\s\S]*35\.67620, 139\.65030/);
  assert.equal(await stop.locator('a[href="https://example.org/hotel"]').count(), 1);
  assert.ok(await stop.getByRole('button', { name: /Condividi/ }).count() === 1);
  // modifica
  await stop.getByRole('button', { name: /Modifica/ }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Modifica tappa")');
  await sheet().locator('input[placeholder^="Es. Visita"]').fill('Arrivo a Tokyo (Narita)');
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForSelector('.stop:has-text("Narita")');
  // posizione da link di Google Maps (con coordinate nel link) e da coordinate incollate
  await page.getByRole('button', { name: /Aggiungi una tappa/ }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuova tappa")');
  await sheet().locator('input[placeholder^="Incolla qui il link"]').fill('https://www.google.com/maps/place/Senso-ji/@35.7147651,139.7966553,17z/data=!3m1!4b1');
  await sheet().getByRole('button', { name: /Leggi il link/ }).click();
  await sheet().getByText(/Posizione sulla mappa: 35\.71477, 139\.79666/).waitFor();
  assert.equal(await sheet().locator('input[placeholder^="Es. Visita"]').inputValue(), 'Senso-ji');
  await sheet().locator('input[placeholder^="Incolla qui il link"]').fill('35.6586, 139.7454');
  await sheet().getByRole('button', { name: /Leggi il link/ }).click();
  await sheet().getByText(/Posizione sulla mappa: 35\.65860, 139\.74540/).waitFor();
  await sheet().locator('input[placeholder^="Incolla qui il link"]').fill('testo a caso');
  await sheet().getByRole('button', { name: /Leggi il link/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.toast').length >= 1);
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForSelector('.stop:has-text("Senso-ji")');
  assert.match(await page.locator('.stop', { hasText: 'Senso-ji' }).innerText(), /35\.65860, 139\.74540/);
  // cartina del viaggio: un pin per ogni tappa con GPS, con l'icona del tipo scelto
  await page.waitForFunction(() => window.__tm.markers.length === 2);
  const mk = await page.evaluate(() => window.__tm.markers);
  assert.deepEqual(mk.map((m) => m.title).sort(), ['Arrivo a Tokyo (Narita)', 'Senso-ji']);
  assert.equal(mk.find((m) => m.title.startsWith('Arrivo')).icon, '🍽️');
  assert.equal(mk.find((m) => m.title === 'Senso-ji').icon, '📍');
  await page.getByText(/Cartina del viaggio \(2 tappe con posizione\)/).waitFor();
  assert.match(await page.locator('.stop', { hasText: 'Narita' }).innerText(), /Mangiare/);
  await page.locator('.stop', { hasText: 'Senso-ji' }).getByRole('button', { name: /Sulla cartina/ }).click();
  assert.equal(await page.evaluate(() => window.__tm.opened), 'Senso-ji');
  await ctx.clearPermissions();
  assert.match(await sheet().innerText(), /850/);
  assert.match(await sheet().innerText(), /Arrivo a Tokyo/);
  assert.match(await sheet().innerText(), /1 da depennare · 0 fatte/);
  await page.screenshot({ path: `${SHOTS}/viaggio.png` });
  await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  // le tappe non compaiono da nessuna parte nella schermata principale (riquadri, calendario)
  await page.evaluate(() => { for (const d of document.querySelectorAll('details.sec')) d.open = true; });
  assert.doesNotMatch(await page.locator('main, #app, body').first().innerText(), /Arrivo a Tokyo/);
});
await step('i dati restano dopo aver riaperto l\'app', async () => {
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.cal-grid');
  await page.waitForFunction(() => document.querySelectorAll('.cal-cell[data-date="2026-11-28"] .bar').length === 2);
  await page.locator('details.sec[data-id="trips"]').evaluate((d) => { d.open = true; });
  await page.waitForSelector('details.sec[data-id="trips"] .row');
  assert.match(await page.locator('details.sec[data-id="trips"]').innerText(), /Giappone 2027/);
});
await step('Google Calendar: link e file .ics nella scheda dell\'evento, esportazione di tutti gli eventi', async () => {
  await page.evaluate(() => { document.querySelector('details.sec[data-id="next"]').open = true; document.querySelector('details.sec[data-id="eval"]').open = true; });
  const row = page.locator('details.sec[data-id="eval"] .row', { hasText: 'Mercato del sabato' });
  await row.locator('.main').click();
  await page.waitForSelector('.sheet-head h2:has-text("Mercato del sabato")');
  const link = sheet().getByRole('link', { name: /Aggiungi a Google Calendar/ });
  const href = await link.first().getAttribute('href');
  const u = new URL(href);
  assert.equal(u.origin + u.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(u.searchParams.get('action'), 'TEMPLATE');
  assert.equal(u.searchParams.get('text'), 'Mercato del sabato');
  assert.match(u.searchParams.get('dates'), /^\d{8}T\d{6}\/\d{8}T\d{6}$/);
  assert.equal(await sheet().getByRole('link', { name: /con la ripetizione/ }).count(), 1);
  assert.match(new URL(await sheet().getByRole('link', { name: /con la ripetizione/ }).getAttribute('href')).searchParams.get('recur'), /^RRULE:FREQ=WEEKLY/);
  assert.equal(await link.first().getAttribute('target'), '_blank');
  // file .ics di un evento
  const [dl] = await Promise.all([page.waitForEvent('download'), sheet().getByRole('button', { name: /File \.ics/ }).click()]);
  const fs = await import('node:fs');
  const ics = fs.readFileSync(await dl.path(), 'utf8');
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/); assert.match(ics, /SUMMARY:Mercato del sabato/); assert.match(ics, /RRULE:FREQ=WEEKLY/); assert.match(ics, /END:VCALENDAR\r\n$/);
  await page.goBack(); await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  // esportazione di tutti (dal riquadro "Prossimi eventi")
  await page.locator('details.sec[data-id="next"]').getByRole('button', { name: /Esporta in Google Calendar/ }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Esporta in Google Calendar")');
  await sheet().getByLabel('Quali eventi?').selectOption('tutti');
  assert.match(await sheet().innerText(), /\d+ event[oi] con data/);
  const [dl2] = await Promise.all([page.waitForEvent('download'), sheet().getByRole('button', { name: /Crea il file/ }).click()]);
  const all = fs.readFileSync(await dl2.path(), 'utf8');
  assert.ok((all.match(/BEGIN:VEVENT/g) || []).length >= 1);   // gli eventi di prova nel passato non contano: dipende dalla data di oggi
  assert.doesNotMatch(all, /Osteria Al Ponte/);        // i luoghi non sono eventi
  await page.goBack(); await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  // anche dalle Impostazioni
  await page.click('#btnSettings'); await page.waitForSelector('.sheet-head h2:has-text("Impostazioni")');
  assert.equal(await sheet().getByRole('button', { name: /Esporta gli eventi in Google Calendar/ }).count(), 1);
  await page.goBack(); await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});
await step('backup (esporta / reimporta)', async () => {
  const data = await page.evaluate(async () => {
    const { createStore } = await import('./js/store.js');
    const s = createStore(); await s.init();
    const j = await s.exportAll({ thumbs: true });
    return { ev: j.events.length, pl: j.places.length, tr: j.trips.length, app: j.app };
  });
  assert.deepEqual(data, { ev: 3, pl: 3, tr: 1, app: 'attivita-eventi' });
  const bad = await page.evaluate(async () => {
    const { createStore } = await import('./js/store.js');
    const s = createStore(); await s.init();
    try { await s.importAll({ app: 'altro' }); return 'accettato'; } catch (e) { return e.message; }
  });
  assert.match(bad, /non sembra un backup/);
});

await step('finestre: aprirne una subito dopo averne chiusa un\'altra non rovina il tasto "indietro"', async () => {
  await page.evaluate(async () => {
    const ui = await import('./js/ui.js');
    const hb = history.back.bind(history); history.back = () => setTimeout(hb, 60);   // "indietro" lento, come su un telefono carico
    const a = ui.openSheet({ title: 'A' }); a.forceClose();
    await new Promise((r) => setTimeout(r, 20));
    ui.openSheet({ title: 'B' });
    await new Promise((r) => setTimeout(r, 250));
    history.back = hb;
  });
  assert.equal(await page.locator('.sheet').count(), 1);
  await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  assert.match(page.url(), /index\.html$/);
});

// ---------- foto, link, posizione da Google Maps ----------
const fakeJpeg = async () => Buffer.from((await page.evaluate(() => {
  const c = document.createElement('canvas'); c.width = 600; c.height = 800;
  const g = c.getContext('2d'); g.fillStyle = '#f5c26b'; g.fillRect(0, 0, 600, 800); g.fillStyle = '#222'; g.font = '48px sans-serif'; g.fillText('FESTA DELLA ZUCCA', 20, 120);
  return c.toDataURL('image/jpeg', 0.8).split(',')[1];
})), 'base64');

await step('foto: scelta dalla galleria → si apre la scheda compilata con l\'anteprima', async () => {
  const buf = await fakeJpeg();
  await page.click('#fab'); await page.getByRole('button', { name: /Evento da foto o locandina/ }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Da dove prendo la foto?")');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /Scegli dalla galleria/ }).click()]);
  await chooser.setFiles({ name: 'locandina.jpg', mimeType: 'image/jpeg', buffer: buf });
  await page.waitForFunction(() => [...document.querySelectorAll('input')].some((i) => i.value === 'FESTA DELLA ZUCCA'), null, { timeout: 15000 });
  assert.equal(await page.getByLabel('Data di inizio').inputValue(), '2026-12-05');
  assert.equal(await page.getByLabel('Ora di inizio').inputValue(), '18:00');
  assert.equal(await page.locator('.sheet img.thumb').count(), 1);
  assert.match(await page.locator('.sheet .warn').first().innerText(), /OCR gratuito/);
  assert.match(await page.getByLabel('Descrizione').inputValue(), /FESTA DELLA ZUCCA/);
  await page.screenshot({ path: `${SHOTS}/form-foto.png` });
});
await step('foto: tasto "Condividi foto" nella scheda e nell\'anteprima ingrandita', async () => {
  await page.evaluate(() => { window.__shared = []; navigator.canShare = () => true; navigator.share = async (d) => { window.__shared.push({ name: d.files[0].name, type: d.files[0].type, size: d.files[0].size }); }; });
  await sheet().getByRole('button', { name: /Condividi foto/ }).click();
  await page.waitForFunction(() => window.__shared.length === 1);
  const one = await page.evaluate(() => window.__shared[0]);
  assert.equal(one.type, 'image/jpeg'); assert.match(one.name, /\.jpg$/); assert.ok(one.size > 500);
  await page.locator('.sheet img.thumb').click();
  await page.waitForSelector('img.thumb-full');
  await sheet().getByRole('button', { name: /Condividi foto/ }).click();
  await page.waitForFunction(() => window.__shared.length === 2);
  await page.goBack();
  await page.waitForFunction(() => !document.querySelector('img.thumb-full'));
});
await step('foto: l\'anteprima si ingrandisce e si richiude con "indietro"', async () => {
  await page.locator('.sheet img.thumb').click();
  await page.waitForSelector('img.thumb-full');
  await page.goBack();
  await page.waitForFunction(() => !document.querySelector('img.thumb-full'));
  assert.equal(await page.locator('.sheet').count(), 1);   // la scheda dell'evento resta aperta
});
await step('foto: salva, vede il tag "locandina" e riapre l\'anteprima dalla scheda', async () => {
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.locator('.cal-cell[data-date="2026-12-05"]').click().catch(() => {});
  // appena salvato è "da valutare": sta in "Da valutare" e NON in "Prossimi eventi"; con ⭐ passa in "Prossimi eventi"
  await page.evaluate(() => { for (const id of ['eval', 'next']) document.querySelector(`details.sec[data-id="${id}"]`).open = true; });
  await page.waitForFunction(() => /FESTA DELLA ZUCCA/.test(document.querySelector('details.sec[data-id="eval"]').innerText));
  assert.doesNotMatch(await page.evaluate(() => document.querySelector('details.sec[data-id="next"]').innerText), /FESTA DELLA ZUCCA/);
  await page.locator('details.sec[data-id="eval"] .row', { hasText: 'FESTA DELLA ZUCCA' }).getByRole('button', { name: 'Mi interessa', exact: true }).click();
  await page.waitForFunction(() => /locandina/.test(document.querySelector('details.sec[data-id="next"]').innerText));
  await page.locator('details.sec[data-id="next"] .row', { hasText: 'FESTA DELLA ZUCCA' }).locator('.main').click();
  await page.waitForSelector('.sheet img.thumb', { timeout: 8000 });
  assert.equal(await page.locator('.sheet').last().getByRole('button', { name: /Condividi foto/ }).count(), 1);   // anche nella scheda salvata
  await page.locator('.sheet img.thumb').click();
  await page.waitForSelector('img.thumb-full');
  await page.goBack();
  await page.waitForFunction(() => !document.querySelector('img.thumb-full'));
  await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  assert.match(page.url(), /index\.html$/);
});
await step('foto: se il lettore di testo non si scarica, la scheda si apre lo stesso con la foto', async () => {
  await page.evaluate(() => { delete window.Tesseract; });
  const buf = await fakeJpeg();
  await page.click('#fab'); await page.getByRole('button', { name: /Evento da foto o locandina/ }).click();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /Scegli dalla galleria/ }).click()]);
  await chooser.setFiles({ name: 'locandina.jpg', mimeType: 'image/jpeg', buffer: buf });
  await page.waitForSelector('.sheet-head h2:has-text("Nuovo evento")', { timeout: 40000 });
  assert.match(await page.locator('.sheet .warn').first().innerText(), /Non sono riuscito a leggere il testo/);
  assert.equal(await page.locator('.sheet img.thumb').count(), 1);
  assert.equal(await page.getByLabel('Titolo *').inputValue(), '');
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await sheet().getByRole('button', { name: /Chiudi senza salvare/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});
await step('foto: annullare la lettura non apre nulla', async () => {
  await page.evaluate(() => { window.Tesseract = { createWorker: async () => { await new Promise((r) => setTimeout(r, 1500)); return { recognize: async () => ({ data: { text: 'TESTO LENTO\nSabato 5 dicembre 2026' } }), terminate: async () => {} }; } }; });
  const buf = await fakeJpeg();
  await page.click('#fab'); await page.getByRole('button', { name: /Evento da foto o locandina/ }).click();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /Scegli dalla galleria/ }).click()]);
  await chooser.setFiles({ name: 'locandina.jpg', mimeType: 'image/jpeg', buffer: buf });
  await page.waitForSelector('.sheet-head h2:has-text("Leggo la locandina")');
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await page.waitForTimeout(2500);
  assert.equal(await page.locator('.sheet').count(), 0);
});
await step('link di Facebook da solo: scheda senza titolo inventato e con istruzioni chiare', async () => {
  await addMenu('Evento da link o testo');
  await page.locator('.sheet textarea').fill('https://www.facebook.com/events/998877665/');
  await sheet().getByRole('button', { name: 'Leggi' }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuovo evento")');
  assert.equal(await page.getByLabel('Titolo *').inputValue(), '');
  assert.match(await page.getByLabel('Link dell\'evento').inputValue(), /facebook\.com\/events\/998877665/);
  assert.match(await page.locator('.sheet .warn').first().innerText(), /Facebook e Instagram non permettono/);
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await sheet().getByRole('button', { name: /Chiudi senza salvare/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});
await step('Google Maps: testo condiviso → scelta tra più posti → scheda con nome, indirizzo e posizione', async () => {
  nominatimLog.length = 0;
  const shared = 'Bar Centrale\nVia Roma 1, 36061 Bassano del Grappa VI\nhttps://maps.app.goo.gl/AbCdEf123';
  const target = URL_APP + '?text=' + encodeURIComponent(shared);
  // La finestra chiusa nel passaggio prima fa un "indietro" del browser che può finire un attimo dopo: aspetto che sia finito
  // (e, se la richiesta viene annullata, riprovo), come fa un telefono quando apre l'app da "Condividi" a pagina nuova.
  await page.waitForTimeout(700);
  const chooser = '.sheet-head h2:has-text("Quale di questi posti è?")';
  for (let k = 0; k < 3; k++) {
    try { await page.goto(target, { waitUntil: 'load' }); } catch (e) { if (!/ERR_ABORTED/.test(e.message)) throw e; }
    try { await page.waitForSelector(chooser, { timeout: 5000 }); break; } catch (e) { if (k === 2) throw e; }
  }
  await page.waitForSelector('.sheet-head h2:has-text("Quale di questi posti è?")', { timeout: 15000 });
  assert.equal(nominatimLog[0], 'Via Roma 1, 36061 Bassano del Grappa');     // indirizzo ripulito dalla sigla della provincia
  assert.equal(await page.locator('.sheet .menu-list .btn').count(), 3);     // 2 posti + "Nessuno di questi"
  await page.locator('.sheet .menu-list .btn').first().click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuovo luogo")');
  assert.equal(await page.getByLabel('Nome *').inputValue(), 'Bar Centrale');
  assert.match(await page.locator('.sheet').last().innerText(), /45\.76640, 11\.73540/);
  assert.match(await page.locator('.sheet .warn').first().innerText(), /scelta da te/);
  assert.equal(new URL(page.url()).search, '');                               // il testo condiviso non resta nell'indirizzo
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});
await step('Google Maps: coordinate incollate → posizione esatta, senza interrogare nessun servizio', async () => {
  nominatimLog.length = 0;
  await addMenu('Link di Google Maps');
  await page.locator('.sheet textarea').fill('Bar Alpino\n45.76540, 11.73450');
  await sheet().getByRole('button', { name: 'Crea il luogo' }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuovo luogo")');
  assert.equal(await page.getByLabel('Nome *').inputValue(), 'Bar Alpino');
  assert.match(await page.locator('.sheet').last().innerText(), /45\.76540, 11\.73450/);
  assert.match(await page.locator('.sheet .warn').first().innerText(), /coordinate/);
  assert.deepEqual(nominatimLog, []);
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});
await step('Condividi / Naviga: Waze, WhatsApp, Google Maps, altre app e copia coordinate', async () => {
  await page.evaluate(() => { for (const id of ['eval', 'see']) document.querySelector(`details.sec[data-id="${id}"]`).open = true; });
  // segnaposto importato da Google Maps (categoria "da vedere"): sta subito nel riquadro "Da vedere"
  await page.waitForFunction(() => /Bar Alpino/.test(document.querySelector('details.sec[data-id="see"]').innerText));
  await page.locator('details.sec[data-id="see"]').getByText('Bar Alpino').first().click();
  await page.waitForSelector('.sheet-head h2:has-text("Bar Alpino")');
  await sheet().getByRole('button', { name: /Condividi \/ Naviga/ }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Condividi o naviga")');
  const hrefs = await page.locator('.sheet').last().locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  assert.ok(hrefs.some((h) => h === 'https://waze.com/ul?ll=45.765400,11.734500&navigate=yes'), 'Waze');
  assert.ok(hrefs.some((h) => h.startsWith('https://wa.me/?text=') && decodeURIComponent(h).includes('Bar Alpino') && decodeURIComponent(h).includes('45.765400,11.734500')), 'WhatsApp');
  assert.ok(hrefs.some((h) => h === 'https://www.google.com/maps/dir/?api=1&destination=45.765400,11.734500'), 'Google Maps');
  assert.ok(hrefs.some((h) => h.startsWith('geo:45.765400,11.734500?q=')), 'geo');
  assert.match(await sheet().innerText(), /non le tue note/);
  // "indietro" chiude solo la finestra di condivisione e lascia la scheda
  await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 1);
  assert.match(await page.locator('.sheet-head h2').last().innerText(), /Bar Alpino/);
  await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});
await step('Google Maps: link breve senza nome né indirizzo → spiegazione chiara', async () => {
  await addMenu('Link di Google Maps');
  await page.locator('.sheet textarea').fill('https://maps.app.goo.gl/SoloLink99');
  await sheet().getByRole('button', { name: 'Crea il luogo' }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuovo luogo")');
  assert.match(await page.locator('.sheet .warn').first().innerText(), /coordinate/);
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await sheet().getByRole('button', { name: /Chiudi senza salvare/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});
await step('Google Maps: solo nome + link breve, senza lettore → non sceglie da solo, chiede conferma', async () => {
  nominatimLog.length = 0;
  await addMenu('Link di Google Maps');
  await page.locator('.sheet textarea').fill('Paradiso Perduto\nhttps://maps.app.goo.gl/FQ6bETd96gfNaHKg8');
  await sheet().getByRole('button', { name: 'Crea il luogo' }).click();
  await page.waitForSelector('.sheet-head h2:has-text("È questo il posto?")');
  const txt = await sheet().innerText();
  assert.match(txt, /link breve/);
  assert.match(txt, /Malcesine/);
  assert.equal(await page.locator('.sheet .menu-list .btn').count(), 2);      // il posto trovato + "No, non è questo"
  await page.getByRole('button', { name: /No, non è questo/ }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuovo luogo")');
  assert.ok(!/45\.76573/.test(await sheet().innerText()), 'nessuna posizione sbagliata');
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await sheet().getByRole('button', { name: /Chiudi senza salvare/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});
await step('Google Maps: con il lettore dei link la posizione è quella vera (Venezia, non Verona)', async () => {
  const RES = 'https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec';
  const seen = [];
  await page.route('https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec**', (route) => {
    const u = new URL(route.request().url()); seen.push(u.searchParams.get('u') || (u.searchParams.get('ping') ? 'ping' : ''));
    const body = u.searchParams.get('ping') ? { ok: true, ping: true }
      : { ok: true, url: 'https://www.google.com/maps/place/Paradiso+Perduto/@45.4457,12.3267,17z/data=!3m1!4b1!8m2!3d45.44571!4d12.32891', title: 'Paradiso Perduto · Fondamenta della Misericordia' };
    route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  });
  await page.evaluate((r) => localStorage.setItem('ae.settings', JSON.stringify({ resolverUrl: r })), RES);
  nominatimLog.length = 0;
  await addMenu('Link di Google Maps');
  await page.locator('.sheet textarea').fill('Paradiso Perduto\nhttps://maps.app.goo.gl/FQ6bETd96gfNaHKg8');
  await sheet().getByRole('button', { name: 'Crea il luogo' }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuovo luogo")');
  assert.equal(await page.getByLabel('Nome *').inputValue(), 'Paradiso Perduto');
  assert.match(await sheet().innerText(), /45\.44571, 12\.32891/);
  assert.match(await page.locator('.sheet .warn').first().innerText(), /letta dal link/);
  assert.deepEqual(seen, ['https://maps.app.goo.gl/FQ6bETd96gfNaHKg8']);
  assert.ok(!nominatimLog.some((q) => /Paradiso/i.test(q)), 'non cerca più per nome: ' + JSON.stringify(nominatimLog));
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  // il lettore non risponde: ripiega sulla ricerca per nome, ma chiede conferma e dice perché
  await page.unroute('https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec**');
  await page.route('https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec**', (route) => route.fulfill({ status: 500, body: 'no', headers: { 'access-control-allow-origin': '*' } }));
  await addMenu('Link di Google Maps');
  await page.locator('.sheet textarea').fill('Paradiso Perduto\nhttps://maps.app.goo.gl/FQ6bETd96gfNaHKg8');
  await sheet().getByRole('button', { name: 'Crea il luogo' }).click();
  await page.waitForSelector('.sheet-head h2:has-text("È questo il posto?")');
  assert.match(await sheet().innerText(), /Lettore dei link/);
  await page.getByRole('button', { name: /No, non è questo/ }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuovo luogo")');
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await sheet().getByRole('button', { name: /Chiudi senza salvare/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.unroute('https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec**');
  await page.evaluate(() => localStorage.setItem('ae.settings', JSON.stringify({ resolverUrl: 'off' })));
});
await step('Google Maps: il lettore restituisce il centro degli Stati Uniti → viene scartato e si usa l\'indirizzo del titolo (Venezia)', async () => {
  const RES = 'https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec';
  await page.route('https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec**', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify({ ok: true, url: 'https://www.google.com/maps/place/Paradiso+Perduto/@37.0625,-95.677068,4z/data=!4m2', lat: 37.0625, lng: -95.677068, title: 'Paradiso Perduto · Fondamenta della Misericordia, 2540, 30121 Venezia VE', hops: 2 }) }));
  await page.evaluate((r) => localStorage.setItem('ae.settings', JSON.stringify({ resolverUrl: r })), RES);
  await addMenu('Link di Google Maps');
  await page.locator('.sheet textarea').fill('Paradiso Perduto\nhttps://maps.app.goo.gl/FSnZN3hyr3aFzfQi7');
  await sheet().getByRole('button', { name: 'Crea il luogo' }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuovo luogo")');
  const txt = await sheet().innerText();
  assert.ok(!/37\.06250/.test(txt), 'mai il centro degli Stati Uniti');
  assert.match(txt, /45\.44570, 12\.32880/);
  assert.match(await page.locator('.sheet input[placeholder^="Via, numero"]').inputValue(), /Fondamenta della Misericordia/);
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await sheet().getByRole('button', { name: /Chiudi senza salvare/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.unroute('https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec**');
  await page.evaluate(() => localStorage.setItem('ae.settings', JSON.stringify({ resolverUrl: 'off' })));
});
await step('Google Maps: il link letto contiene "Nome, Via, numero, CAP Città" → nome e indirizzo separati, posto trovato a Venezia', async () => {
  const RES = 'https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec';
  await page.route('https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec**', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify({ ok: true, url: 'https://www.google.com/maps/place/Paradiso+Perduto,+Fondamenta+Cannaregio,+2540,+30100+Venezia+VE/@37.0625,-95.677068,4z/data=!4m2!3m1!1s0x477eb' }) }));
  await page.evaluate((r) => localStorage.setItem('ae.settings', JSON.stringify({ resolverUrl: r })), RES);
  await addMenu('Link di Google Maps');
  await page.locator('.sheet textarea').fill('https://maps.app.goo.gl/FSnZN3hyr3aFzfQi7');
  await sheet().getByRole('button', { name: 'Crea il luogo' }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuovo luogo")');
  assert.equal(await page.getByLabel('Nome *').inputValue(), 'Paradiso Perduto');
  assert.equal(await page.locator('.sheet input[placeholder^="Via, numero"]').inputValue(), 'Fondamenta Cannaregio, 2540, 30100 Venezia VE');
  const txt = await sheet().innerText();
  assert.ok(!/37\.06250/.test(txt));
  assert.match(txt, /45\.44570, 12\.32880/);
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await sheet().getByRole('button', { name: /Chiudi senza salvare/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.unroute('https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec**');
  await page.evaluate(() => localStorage.setItem('ae.settings', JSON.stringify({ resolverUrl: 'off' })));
});
await step('le finestre usano gli stili: il risultato della prova va a capo e la descrizione mantiene le righe', async () => {
  const ok = await page.evaluate(async () => {
    const { el } = await import('./js/ui.js');
    const d = el('div', { style: { whiteSpace: 'pre-wrap', marginTop: '10px' } });
    return d.style.whiteSpace === 'pre-wrap' && d.style.marginTop === '10px';
  });
  assert.ok(ok);
});
await step('Impostazioni: lettore dei link (indirizzo controllato, prova, codice da copiare)', async () => {
  const RES = 'https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec';
  await page.route('https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec**', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, ping: true }) }));
  await page.click('#btnSettings');
  await page.waitForSelector('.sheet-head h2:has-text("Impostazioni")');
  await page.evaluate(() => { window.__clipOut = null; Object.defineProperty(navigator, 'clipboard', { value: { readText: async () => '', writeText: async (t) => { window.__clipOut = t; } }, configurable: true }); });
  await page.getByRole('button', { name: /Copia il codice/ }).click();
  await page.waitForFunction(() => window.__clipOut && window.__clipOut.includes('function doGet'));
  const inp = page.getByLabel('Indirizzo del lettore');
  await inp.fill('https://esempio.it/exec');
  await sheet().getByRole('button', { name: 'Salva', exact: true }).last().click();
  assert.match(await sheet().innerText(), /non sembra giusto/);
  await inp.fill(RES);
  await sheet().getByRole('button', { name: 'Prova' }).click();
  await page.waitForFunction(() => /Il lettore risponde/.test(document.querySelector('.sheet').innerText));
  await page.getByLabel('Link di prova').fill('https://maps.app.goo.gl/FSnZN3hyr3aFzfQi7');
  await sheet().getByRole('button', { name: 'Leggi questo link' }).click();
  await page.waitForFunction(() => /Posizione esatta: non trovata/.test(document.querySelector('.sheet').innerText));
  await sheet().getByRole('button', { name: 'Salva', exact: true }).last().click();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('ae.settings')).resolverUrl), RES);
  await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.unroute('https://script.google.com/macros/s/AKfycbxTESTRESOLVER1234/exec**');
  await page.evaluate(() => localStorage.setItem('ae.settings', JSON.stringify({ resolverUrl: 'off' })));
});
await step('campi di testo: barra Incolla / Copia / Taglia / Seleziona tutto', async () => {
  await page.evaluate(() => { window.__clipIn = 'Piazza dei Signori'; window.__clipOut = null; Object.defineProperty(navigator, 'clipboard', { value: { readText: async () => window.__clipIn, writeText: async (t) => { window.__clipOut = t; } }, configurable: true }); });
  await addMenu('Cerca un luogo');
  const inp = page.locator('.sheet input[placeholder^="Nome o indirizzo"]');
  await inp.click();
  await page.waitForSelector('.edit-tools:not([hidden])');
  const bar = page.locator('.edit-tools');
  const act = (a) => bar.locator(`[data-act="${a}"]`);
  assert.ok(await act('copy').isDisabled() && await act('cut').isDisabled(), 'campo vuoto: niente da copiare');
  await act('paste').click();
  assert.equal(await inp.inputValue(), 'Piazza dei Signori');
  await act('paste').click();                                   // incolla di nuovo in fondo
  assert.equal(await inp.inputValue(), 'Piazza dei SignoriPiazza dei Signori');
  await act('all').click();
  assert.equal(await inp.evaluate((e) => [e.selectionStart, e.selectionEnd]).then((a) => a[1] - a[0]), 'Piazza dei SignoriPiazza dei Signori'.length);
  await act('copy').click();
  await page.waitForFunction(() => window.__clipOut === 'Piazza dei SignoriPiazza dei Signori');
  await act('cut').click();                                     // taglia tutto
  assert.equal(await inp.inputValue(), '');
  // incolla al posto di una parte selezionata
  await inp.fill('Bar Roma Vecchia');
  await inp.evaluate((e) => e.setSelectionRange(9, 16));       // "Vecchia"
  await page.evaluate(() => { window.__clipIn = 'Nuova'; });
  await act('paste').click();
  assert.equal(await inp.inputValue(), 'Bar Roma Nuova');
  // la barra sta sopra il campo e dentro lo schermo
  const [rb, ri] = await Promise.all([bar.boundingBox(), inp.boundingBox()]);
  assert.ok(rb.y >= 0 && rb.x >= 0 && rb.x + rb.width <= 392, 'barra dentro lo schermo');
  assert.ok(rb.y + rb.height <= ri.y + 1 || rb.y >= ri.y + ri.height - 1, 'la barra non copre il campo');
  await page.keyboard.press('Escape').catch(() => {});
  await page.locator('.sheet .sheet-head .icon-btn').click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.waitForSelector('.edit-tools', { state: 'hidden' });
});
await step('campi di testo: incolla di un elenco su più righe nelle "Cose da portare"', async () => {
  await page.evaluate(() => { window.__clipIn = '- [ ] Zaino\n• Borraccia\n\n3) Cappello'; });
  await page.locator('details.sec[data-id="trips"]').evaluate((d) => { d.open = true; });
  await page.locator('details.sec[data-id="trips"] .row:has-text("Giappone 2027")').first().click();
  await page.waitForSelector('.sheet-head h2:has-text("Giappone 2027")');
  await page.locator('details.pack > summary').click();
  await page.locator('.sheet .pk-add').click();
  await page.locator('.edit-tools [data-act="paste"]').click();
  await page.waitForFunction(() => document.querySelectorAll('.pk').length === 4);   // Passaporto + 3 incollate
  assert.ok(await page.locator('.pk input[aria-label="Depenna: Borraccia"]').isVisible());
  for (const nm of ['Zaino', 'Borraccia', 'Cappello']) await page.locator(`.pk:has(input[aria-label="Depenna: ${nm}"]) .x-btn`).click();
  await page.waitForFunction(() => document.querySelectorAll('.pk').length === 1);
  await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});
await step('novità dall\'altro telefono: banner, etichetta "nuovo" e segna come viste', async () => {
  const seed = (docs) => page.evaluate(async (d) => {
    const { createStore } = await import('./js/store.js');
    const st = createStore(); await st.init();
    await st.importAll({ app: 'attivita-eventi', version: 1, events: d.events, places: d.places, trips: [], thumbs: {} });
  }, docs);
  await page.waitForTimeout(700);
  const t0 = Date.now() + 5000;
  await seed({ events: [{ id: 'novita1', title: 'Sagra di prova', category: 'mangiare', status: 'da_valutare', startDate: '2027-03-14', by: 'Elena', createdAt: t0 }], places: [{ id: 'novita2', name: 'Belvedere nuovo', category: 'vedere', status: 'da_valutare', by: 'Elena', createdAt: t0 }] });
  // un elemento senza autore (creato da me) non è mai una novità
  await seed({ events: [], places: [{ id: 'mio1', name: 'Posto mio', category: 'vedere', status: 'da_valutare', by: '', createdAt: t0 }] });
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.cal-grid');
  await page.waitForFunction(() => !document.querySelector('#news').hidden);
  assert.match(await page.locator('#news').innerText(), /Elena ha aggiunto 2 novità/);
  await page.evaluate(() => { document.querySelector('details.sec[data-id="eval"]').open = true; });
  await page.waitForFunction(() => /Sagra di prova/.test(document.querySelector('details.sec[data-id="eval"]').innerText));
  // l'evento nuovo sta in "Da valutare"; il luogo nuovo sta subito in "Da vedere"
  assert.equal(await page.locator('details.sec[data-id="eval"] .tag.new').count(), 1);
  await page.evaluate(() => { document.querySelector('details.sec[data-id="see"]').open = true; });
  await page.waitForFunction(() => /Belvedere nuovo/.test(document.querySelector('details.sec[data-id="see"]').innerText));
  assert.equal(await page.locator('details.sec[data-id="see"] .tag.new').count(), 1);
  assert.doesNotMatch(await page.locator('details.sec[data-id="see"] .row', { hasText: 'Posto mio' }).innerText(), /nuovo/);
  // aprire un elemento lo segna come visto
  await page.locator('details.sec[data-id="eval"] .row', { hasText: 'Sagra di prova' }).locator('.main').click();
  await page.waitForSelector('.sheet-head h2:has-text("Sagra di prova")');
  await page.goBack(); await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.waitForFunction(() => /Elena ha aggiunto: Belvedere nuovo/.test(document.querySelector('#news').innerText));
  // "Segna come viste" toglie tutto
  await page.locator('#news').getByRole('button', { name: 'Segna come viste' }).click();
  await page.waitForFunction(() => document.querySelector('#news').hidden);
  await page.waitForFunction(() => document.querySelectorAll('details.sec .tag.new').length === 0);
  // dopo un ricaricamento restano viste
  await page.waitForTimeout(700); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.cal-grid');
  assert.equal(await page.locator('#news').isHidden(), true);
});
await step('"Usa il GPS ora": posizione trovata, ripiego sulla rete e permesso negato spiegato', async () => {
  const stub = (mode) => page.evaluate((m) => {
    navigator.geolocation.getCurrentPosition = (ok, err, opts) => {
      if (m === 'ok' || (m === 'rete' && !opts.enableHighAccuracy)) return setTimeout(() => ok({ coords: { latitude: 45.71099, longitude: 11.58335, accuracy: 30 } }), 20);
      setTimeout(() => err({ code: m === 'negato' ? 1 : 3 }), 20);
    };
  }, mode);
  const open = async () => { await page.locator('#btnSettings').click(); await page.waitForSelector('.sheet-head h2:has-text("Impostazioni")'); };
  const close = async () => { await page.locator('.sheet .sheet-head .icon-btn').click(); await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0); };
  await page.route('https://nominatim.openstreetmap.org/reverse**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ display_name: 'Via Gasparona, Riva, Breganze', name: '' }) }));
  await stub('negato'); await open();
  await page.getByRole('button', { name: 'Usa il GPS ora' }).click();
  await page.waitForFunction(() => /permesso di posizione è negato/i.test(document.querySelector('.sheet').innerText));
  assert.ok(await page.getByRole('button', { name: 'Usa il GPS ora' }).isEnabled());      // si può riprovare
  await close();
  await stub('rete'); await open();                                                       // GPS non risponde in tempo → posizione da rete
  await page.getByRole('button', { name: 'Usa il GPS ora' }).click();
  await page.waitForFunction(() => /Via Gasparona/.test(document.querySelector('.sheet').innerText));
  await page.getByRole('button', { name: 'Rimuovi casa' }).click();
  await page.waitForFunction(() => /Non impostata/.test(document.querySelector('.sheet').innerText));
  await stub('ok');
  await page.getByRole('button', { name: 'Usa il GPS ora' }).click();
  await page.waitForFunction(() => /Via Gasparona/.test(document.querySelector('.sheet').innerText));
  await close();
});
await step('Impostazioni: mostra versione e novità', async () => {
  await page.click('#btnSettings');
  await page.waitForSelector('.sheet-head h2:has-text("Impostazioni")');
  assert.match(await sheet().innerText(), /Versione \d+\.\d+\.\d+/);
  await sheet().locator('details.fold:has-text("Novità delle versioni") > summary').click();
  assert.match(await sheet().innerText(), /Prima versione/);
  await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});
await step('aspetto: sfondo con la foto d\'autunno, tema chiaro, nessun filtro scuro sulla mappa', async () => {
  const css = await page.evaluate(() => ({
    bodyBg: getComputedStyle(document.body).backgroundColor,
    scheme: getComputedStyle(document.documentElement).colorScheme,
    before: getComputedStyle(document.body, '::before').backgroundImage,
    text: getComputedStyle(document.body).color,
  }));
  assert.match(css.scheme, /light/);
  assert.match(css.before, /img\/sfondo\.jpg/);
  assert.equal((await page.request.get(new URL('img/sfondo.jpg', URL_APP).href)).status(), 200);
  assert.equal(css.bodyBg, 'rgba(0, 0, 0, 0)');
  const filt = await page.evaluate(() => { const d = document.createElement('div'); d.className = 'leaflet-tile-pane'; document.body.append(d); const f = getComputedStyle(d).filter; d.remove(); return f; });
  assert.equal(filt, 'none');
});

await step('Impostazioni › Aspetto: sfondo (colore, sfumatura, foto), opacità calendario, barra alta e bassa, ripristino', async () => {
  await page.click('#btnSettings');
  await page.waitForSelector('.sheet-head h2:has-text("Impostazioni")');
  await sheet().getByRole('button', { name: /Cambia l'aspetto/ }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Aspetto")');
  const cs = () => page.evaluate(() => ({
    layer: document.documentElement.style.getPropertyValue('--bg-layer'),
    before: getComputedStyle(document.body, '::before').backgroundImage,
    cal: getComputedStyle(document.querySelector('#calendar')).backgroundColor,
    cell: getComputedStyle(document.querySelector('.cal-cell')).backgroundColor,
    top: getComputedStyle(document.querySelector('header.top')).backgroundColor,
    bot: getComputedStyle(document.querySelector('#bottomBar')).backgroundColor,
    botH: getComputedStyle(document.querySelector('#bottomBar')).height,
    theme: document.querySelector('meta[name=theme-color]').content,
  }));
  const setRange = (label, v) => sheet().getByLabel(label, { exact: true }).evaluate((i, val) => { i.value = String(val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, v);
  // valori di serie
  let c = await cs();
  assert.match(c.before, /sfondo\.jpg/); assert.equal(c.layer, ''); assert.equal(c.theme, '#fbe6cf');
  // colore pieno
  await sheet().getByLabel('Tipo di sfondo').selectOption('solid');
  await sheet().locator('.lk-sw').nth(0).getByLabel('Colore #a5d8ff').click();
  c = await cs();
  assert.match(c.before, /linear-gradient/); assert.doesNotMatch(c.before, /sfondo\.jpg/);
  assert.match(c.layer, /#a5d8ff/);
  // sfumatura
  await sheet().getByLabel('Tipo di sfondo').selectOption('gradient');
  await sheet().getByRole('button', { name: 'Tramonto' }).click();
  c = await cs(); assert.match(c.layer, /linear-gradient\(180deg, #86b0dc, #f4a766\)/);
  await sheet().getByLabel('Direzione', { exact: true }).selectOption('r');
  c = await cs(); assert.match(c.layer, /radial-gradient/);
  // calendario più trasparente
  await setRange('Calendario: opacità', 40);
  c = await cs(); assert.match(c.cal, /rgba\(255, 255, 255, 0\.4\)/); assert.match(c.cell, /0\.4\)/);
  // barra alta: colore e opacità
  const ranges = sheet().locator('input[type=range]');
  const n = await ranges.count();
  // ultimi tre slider: alta opacità, bassa opacità, bassa altezza
  const setNth = (i, v) => ranges.nth(i).evaluate((el, val) => { el.value = String(val); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, v);
  await setNth(n - 3, 50); await setNth(n - 2, 80); await setNth(n - 1, 30);
  await sheet().locator('.lk-sw').nth(2).getByLabel('Colore #7a3b9b').click();
  c = await cs();
  assert.match(c.top, /, 0\.5\)/); assert.match(c.bot, /, 0\.8\)/); assert.equal(c.botH, '30px');
  assert.notEqual(c.theme, '#fbe6cf');
  // il testo diventa chiaro se dietro è scuro
  await sheet().getByLabel('Tipo di sfondo').selectOption('solid');
  await sheet().locator('.lk-sw').nth(0).getByLabel('Colore #2b2f38').click();
  await setRange('Calendario: opacità', 0);
  const txt = await page.evaluate(() => getComputedStyle(document.querySelector('.cal-head h2')).color);
  assert.equal(txt, 'rgb(255, 255, 255)');
  // la mia foto
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), sheet().getByLabel('Tipo di sfondo').selectOption('photo')]);
  await fc.setFiles('/home/claude/attivita-eventi/img/sfondo.jpg');
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--bg-layer').includes('data:image/jpeg;base64,'));
  c = await cs(); assert.match(c.before, /data:image\/jpeg/);
  await page.screenshot({ path: `${SHOTS}/aspetto.png` });
  // resta dopo il riavvio
  await page.goBack(); await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.cal-cell');
  c = await cs(); assert.match(c.before, /data:image\/jpeg/); assert.match(c.bot, /, 0\.8\)/);
  // ripristino
  await page.click('#btnSettings'); await page.waitForSelector('.sheet-head h2:has-text("Impostazioni")');
  await sheet().getByRole('button', { name: /Cambia l'aspetto/ }).click();
  await sheet().getByRole('button', { name: /Torna all'aspetto di serie/ }).click();
  await page.getByRole('button', { name: 'Ripristina' }).click();
  c = await cs(); assert.match(c.before, /sfondo\.jpg/); assert.equal(c.theme, '#fbe6cf'); assert.match(c.cal, /0\.93\)/);
  await page.goBack(); await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
});

await page.screenshot({ path: `${SHOTS}/home.png`, fullPage: false });
await page.screenshot({ path: `${SHOTS}/home-full.png`, fullPage: true });

await step('km dalla posizione GPS attuale: luoghi in ordine di distanza, km anche sugli eventi, aggiornati se mi sposto', async () => {
  const origin = new URL(URL_APP).origin;
  if (!/^http/.test(page.url())) await page.goto(URL_APP, { waitUntil: 'load' });
  await page.waitForSelector('.cal-grid');
  await ctx.grantPermissions(['geolocation'], { origin });
  await ctx.setGeolocation({ latitude: 45.7664, longitude: 11.7354 });          // Bassano del Grappa
  await page.evaluate(async () => {
    const { createStore } = await import('./js/store.js');
    const st = createStore(); await st.init();
    const mk = (id, name, lat, lng) => ({ id, name, category: 'vedere', status: 'interessa', by: '', createdAt: 1, ...(lat != null ? { lat, lng } : {}) });
    await st.importAll({ app: 'attivita-eventi', version: 1, trips: [], thumbs: {},
      places: [mk('k1', 'Zeta Lontano', 41.9028, 12.4964), mk('k2', 'Beta Medio', 45.4384, 10.9916), mk('k3', 'Alfa Vicino', 45.7700, 11.7400), mk('k4', 'Aaa Senza posizione', null, null)],
      events: [{ id: 'ke1', title: 'Evento con km', category: 'luoghi', status: 'da_valutare', startDate: '2027-05-01', lat: 45.4384, lng: 10.9916, by: '', createdAt: 1 },
               { id: 'ke2', title: 'Evento prima', category: 'luoghi', status: 'da_valutare', startDate: '2027-04-01', by: '', createdAt: 1 }] });
  });
  await page.waitForTimeout(800);
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.cal-grid');
  await page.evaluate(() => { document.querySelector('details.sec[data-id="see"]').open = true; document.querySelector('details.sec[data-id="eval"]').open = true; });
  const order = async () => { const t = await page.locator('details.sec[data-id="see"]').innerText(); return ['Alfa Vicino', 'Beta Medio', 'Zeta Lontano', 'Aaa Senza posizione'].map((n) => t.indexOf(n)); };
  await page.waitForFunction(() => /km da te/.test(document.querySelector('details.sec[data-id="see"]').innerText));
  await page.waitForFunction(() => ['Alfa Vicino', 'Beta Medio', 'Zeta Lontano', 'Aaa Senza posizione'].every((n) => document.querySelector('details.sec[data-id="see"]').innerText.includes(n)));
  const o = await order();
  assert.ok(o.every((i) => i >= 0) && o[0] < o[1] && o[1] < o[2] && o[2] < o[3], 'ordine per distanza: ' + o);
  assert.match(await page.locator('details.sec[data-id="see"] .row', { hasText: 'Alfa Vicino' }).innerText(), /0\.\d km da te/);
  // eventi: km sulla riga e in ordine di data
  const ev = await page.locator('details.sec[data-id="eval"]').innerText();
  assert.match(await page.locator('details.sec[data-id="eval"] .row', { hasText: 'Evento con km' }).innerText(), /\d+ km da te/);
  assert.equal(await page.locator('details.sec[data-id="eval"] .row', { hasText: 'Evento prima' }).locator('.tag', { hasText: 'km' }).count(), 0);   // senza posto: niente km
  assert.ok(ev.indexOf('Evento prima') < ev.indexOf('Evento con km'), 'eventi per data');
  // mi sposto a Roma: l'ordine si inverte da solo
  await ctx.setGeolocation({ latitude: 41.9028, longitude: 12.4964 });
  await page.waitForFunction(() => { const t = document.querySelector('details.sec[data-id="see"]').innerText; return t.indexOf('Zeta Lontano') >= 0 && t.indexOf('Zeta Lontano') < t.indexOf('Alfa Vicino'); }, null, { timeout: 20000 });
  // GPS spento nelle Impostazioni: niente più "da te"
  await page.click('#btnSettings'); await page.waitForSelector('.sheet-head h2:has-text("Impostazioni")');
  await sheet().getByLabel('Calcola i km dalla mia posizione attuale (GPS)').uncheck();
  await page.goBack(); await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0);
  await page.waitForFunction(() => !/km da te/.test(document.querySelector('details.sec[data-id="see"]').innerText));
  await page.evaluate(() => localStorage.removeItem('ae.gpsdist'));
  await ctx.clearPermissions();
});

await step('sottosezioni: crea, sposta, rinomina, elimina; campo nella scheda; anche per gli eventi', async () => {
  await page.evaluate(() => { for (const id of ['eat', 'eval']) document.querySelector(`details.sec[data-id="${id}"]`).open = true; });
  const eat = page.locator('details.sec[data-id="eat"]');
  const closeSheet = async () => { await page.goBack(); await page.waitForFunction(() => document.querySelectorAll('.sheet').length === 0); };
  // crea "Cene" con un posto dentro
  await eat.getByRole('button', { name: /Nuova sottosezione/ }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Nuova sottosezione")');
  await sheet().getByRole('button', { name: 'Salva' }).click();                    // senza nome: errore
  assert.ok(await page.locator('.toast').filter({ hasText: 'Scrivi il nome' }).count() >= 1);
  await sheet().getByLabel('Nome della sottosezione').fill('Cene');
  await sheet().getByRole('button', { name: 'Salva' }).click();                    // nessun elemento: errore
  assert.ok(await page.locator('.toast').filter({ hasText: 'almeno un elemento' }).count() >= 1);
  await sheet().locator('label.subpick', { hasText: 'Osteria Al Ponte' }).locator('input').check();
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForSelector('details.sec[data-id="eat"] details.subsec[data-sub="Cene"]');
  const grp = eat.locator('details.subsec[data-sub="Cene"]');
  assert.equal(await grp.locator('.row', { hasText: 'Osteria Al Ponte' }).count(), 1);
  assert.equal(await grp.locator('.badge').innerText(), '1');
  assert.equal(await eat.locator(':scope > .sec-body > .row', { hasText: 'Osteria Al Ponte' }).count(), 0);   // non più nell'elenco "libero"
  // rinomina
  await grp.locator('.subtools-btn').click();
  await page.waitForSelector('.sheet-head h2:has-text("Sottosezione \\"Cene\\"")');
  await sheet().getByLabel('Nome della sottosezione').fill('Cene fuori');
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForSelector('details.subsec[data-sub="Cene fuori"]');
  assert.equal(await page.locator('details.subsec[data-sub="Cene"]').count(), 0);
  // dalla scheda del luogo: campo Sottosezione con suggerimenti; lo metto in "Pranzi"
  await eat.locator('.row', { hasText: 'Osteria Al Ponte' }).locator('.main').click();
  await sheet().getByRole('button', { name: /Modifica/ }).click();
  await page.waitForSelector('.sheet-head h2:has-text("Modifica luogo")');
  // menu: sottosezioni già presenti + "crea una nuova" direttamente dalla scheda
  const subSel = sheet().locator('select[aria-label="Sottosezione"]');
  assert.deepEqual(await subSel.locator('option').allInnerTexts(), ['Nessuna sottosezione', 'Cene fuori', '＋ Crea una nuova sottosezione…']);
  assert.equal(await subSel.inputValue(), 'Cene fuori');
  assert.equal(await sheet().getByPlaceholder(/Nome della nuova sottosezione/).isVisible(), false);
  await subSel.selectOption('__new__');
  await sheet().getByPlaceholder(/Nome della nuova sottosezione/).fill('pranzi');
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForSelector('details.subsec[data-sub="pranzi"]');
  assert.equal(await page.locator('details.subsec[data-sub="Cene fuori"]').count(), 0);                      // vuota = sparisce
  await closeSheet();                                                                                          // chiude la scheda del luogo rimasta aperta
  // elimina la sottosezione: il posto resta
  await eat.locator('details.subsec[data-sub="pranzi"] .subtools-btn').click();
  await sheet().getByRole('button', { name: 'Elimina sottosezione' }).click();
  await page.getByRole('button', { name: 'Elimina sottosezione' }).last().click();
  await page.waitForFunction(() => !document.querySelector('details.subsec[data-sub="pranzi"]'));
  await page.waitForFunction(() => document.querySelector('details.sec[data-id="eat"]').innerText.includes('Osteria Al Ponte'));
  // eventi: "Da valutare" ha le sue sottosezioni, ordinate per data
  const ev = page.locator('details.sec[data-id="eval"]');
  await ev.getByRole('button', { name: /Nuova sottosezione/ }).click();
  await sheet().getByLabel('Nome della sottosezione').fill('Sagre');
  await sheet().locator('label.subpick', { hasText: 'Evento con km' }).locator('input').check();
  await sheet().locator('label.subpick', { hasText: 'Evento prima' }).locator('input').check();
  await sheet().getByRole('button', { name: 'Salva' }).click();
  await page.waitForSelector('details.sec[data-id="eval"] details.subsec[data-sub="Sagre"]');
  const t = await ev.locator('details.subsec[data-sub="Sagre"]').innerText();
  assert.ok(t.indexOf('Evento prima') < t.indexOf('Evento con km'), 'eventi per data nella sottosezione');
  assert.match(t, /km da/);
  await ev.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${SHOTS}/sottosezioni.png` });
  // la sottosezione si può chiudere e resta chiusa dopo un aggiornamento
  await ev.locator('details.subsec[data-sub="Sagre"] > summary .subname').click();
  assert.equal(await ev.locator('details.subsec[data-sub="Sagre"]').evaluate((d) => d.open), false);
  await ev.locator('details.subsec[data-sub="Sagre"] .subtools-btn').click();
  await sheet().getByRole('button', { name: 'Elimina sottosezione' }).click();
  await page.getByRole('button', { name: 'Elimina sottosezione' }).last().click();
  await page.waitForFunction(() => !document.querySelector('details.subsec[data-sub="Sagre"]'));
});

await step("nessun errore JavaScript imprevisto", async () => { assert.deepEqual(errors, [], JSON.stringify(errors)); });
console.log(`\n${n} verifiche superate`);
await browser.close();
