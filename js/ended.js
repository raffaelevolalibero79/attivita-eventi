// ended.js — all'apertura dell'app: gli eventi di "Prossimi eventi" che sono finiti → chiedo se mandarli in "Eventi passati" o cancellarli.
import { el, openSheet, confirmDialog, toast } from './ui.js';
import * as U from './util.js';

const lastDate = (ev) => ev.endDate || ev.startDate || '';

// eventi "mi interessa" che non hanno più nessuna data da oggi in avanti, dal più vecchio al più recente
export function endedEvents(events, todayStr) {
  return events.filter((e) => e.status === 'interessa' && U.isEnded(e, todayStr)).sort((a, b) => lastDate(a).localeCompare(lastDate(b)));
}

// ritorna true se ha mostrato la domanda
export function openEndedPrompt(ctx) {
  const list = endedEvents(ctx.data().allEvents, U.localToday());
  if (!list.length) return false;
  const rows = new Map();
  const host = el('div', { class: 'ended-list' });
  let sh = null;
  const done = (id) => { const r = rows.get(id); if (r) r.remove(); rows.delete(id); if (!rows.size && sh) sh.close(); };
  const toPast = (ev) => { ctx.store.put('events', { ...ev, status: 'passato' }); done(ev.id); };
  const del = async (ev) => {
    if (!(await confirmDialog(`Cancellare "${ev.title}"?`, { ok: 'Cancella', danger: true }))) return;
    ctx.store.remove('events', ev.id); done(ev.id); toast('Evento cancellato');
  };
  for (const ev of list) {
    const row = el('div', { class: 'ended-row' },
      el('div', { class: 'title', text: ev.title }),
      el('div', { class: 'meta', text: U.formatRangeIt(ev.startDate, ev.endDate && ev.endDate !== ev.startDate ? ev.endDate : '') + (U.describeRecurrence(ev.rec, ev.startDate) ? ' · ricorrenza finita' : '') }),
      el('div', { class: 'seg' },
        el('button', { type: 'button', class: 'btn small', text: '🕰️ Eventi passati', onclick: () => toPast(ev) }),
        el('button', { type: 'button', class: 'btn small danger', text: '🗑️ Cancella', onclick: () => del(ev) })));
    rows.set(ev.id, row); host.append(row);
  }
  sh = openSheet({
    title: list.length === 1 ? 'Un evento è finito' : `${list.length} eventi sono finiti`,
    body: [el('div', { class: 'hint', text: 'Questi eventi di "Prossimi eventi" sono terminati. Scegli per ognuno se tenerlo in "Eventi passati" o cancellarlo.' }), host],
    footer: [
      el('button', { type: 'button', class: 'btn', text: 'Più tardi', onclick: () => sh.close() }),
      el('button', { type: 'button', class: 'btn primary', text: '🕰️ Tutti in Eventi passati', onclick: () => { for (const ev of [...list]) if (rows.has(ev.id)) toPast(ev); } }),
    ],
  });
  return true;
}
