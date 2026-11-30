// calui.js — pulsanti e finestra per mandare gli eventi al calendario di Google.
// Ogni persona lo fa dal proprio telefono, con il proprio account Google: l'app non entra mai nel calendario di nessuno,
// apre solo Google Calendar con l'evento già compilato, oppure dà un file .ics da importare.
import { el, openSheet, toast, select, downloadText, field } from './ui.js';
import * as U from './util.js';
import { gcalUrl, buildIcs, calendarEvents, rrule } from './ics.js';

const slug = (s) => U.packKey(s).replace(/ /g, '-').slice(0, 40) || 'evento';

// pulsanti nella scheda di un evento (vuoto se l'evento non ha una data)
export function calButtons(ev, occDate) {
  if (!ev.startDate) return [];
  const out = [el('a', { class: 'btn small', href: gcalUrl(ev, { date: occDate || ev.startDate }), target: '_blank', rel: 'noopener noreferrer',
    text: ev.rec && ev.rec.freq !== 'none' ? '📆 Aggiungi a Google Calendar (questa data)' : '📆 Aggiungi a Google Calendar' })];
  if (rrule(ev)) out.push(el('a', { class: 'btn small', href: gcalUrl(ev, { withRecur: true }), target: '_blank', rel: 'noopener noreferrer', text: '📆 Aggiungi con la ripetizione' }));
  out.push(el('button', { type: 'button', class: 'btn small', text: '⬇ File .ics', onclick: () => {
    downloadText(`${slug(ev.title)}.ics`, buildIcs([ev]), 'text/calendar');
    toast('File salvato: aprilo dai Download e scegli Calendario.');
  } }));
  return out;
}

// finestra "Esporta in Google Calendar" (tutti gli eventi con data)
export function openCalExport(store) {
  const scope = select([['interessa', '⭐ Solo quelli che mi interessano'], ['tutti', 'Tutti quelli con data (tranne "non mi interessa")']], 'interessa');
  const info = el('div', { class: 'hint' });
  const list = () => calendarEvents(store.state.events, scope.value, U.localToday());
  const refresh = () => { const n = list().length; info.textContent = n ? `${n} ${n === 1 ? 'evento' : 'eventi'} con data da oggi in poi.` : 'Nessun evento con data da esportare con questa scelta.'; };
  scope.addEventListener('change', refresh); refresh();
  const make = () => {
    const evs = list();
    if (!evs.length) { toast('Nessun evento da esportare.', 'error'); return null; }
    return { name: `attivita-eventi-${U.localToday()}.ics`, text: buildIcs(evs), n: evs.length };
  };
  const body = [
    el('div', { class: 'hint', text: 'Si fa dal tuo telefono con il tuo account Google: l\'app non entra nel tuo calendario e non invia niente a nessuno. Crea un file che si importa in Google Calendar (o nell\'app Calendario). Gli eventi ripetuti restano ripetuti. Se importi due volte lo stesso file gli eventi vengono aggiornati, non duplicati.' }),
    field('Quali eventi?', scope), info,
    el('button', { type: 'button', class: 'btn primary', text: '⬇ Crea il file .ics', onclick: () => {
      const f = make(); if (!f) return;
      downloadText(f.name, f.text, 'text/calendar');
      toast(`File con ${f.n} eventi salvato: aprilo dai Download e scegli Calendario.`);
    } }),
    el('button', { type: 'button', class: 'btn', text: '📤 Condividi il file…', onclick: async () => {
      const f = make(); if (!f) return;
      const file = new File([f.text], f.name, { type: 'text/calendar' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Eventi' });
        else toast('Questo telefono non può condividere il file da qui: usa "Crea il file .ics".', 'error');
      } catch (e) { if (e && e.name !== 'AbortError') toast('Condivisione non riuscita: usa "Crea il file .ics".', 'error'); }
    } }),
    el('div', { class: 'hint', text: 'Per un solo evento: aprilo e tocca "Aggiungi a Google Calendar".' }),
  ];
  return openSheet({ title: '📆 Esporta in Google Calendar', body });
}
