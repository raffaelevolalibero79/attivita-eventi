// sections.js — righe riutilizzabili e sezioni a tendina.
// Dove finisce ogni cosa (ogni elemento sta in UN solo riquadro, secondo lo stato):
//   • EVENTI: nuovi → "Da valutare"; "mi interessa" → "Prossimi eventi"; "passato" / "fatto" → "Eventi passati" (all'apertura l'app chiede che fare degli eventi finiti di "Prossimi eventi"); ✕ = cancella l'evento.
//   • LUOGHI (attività, da vedere, mangiare, segnaposto "Eventi"): non si valutano, stanno subito nel loro riquadro
//     ("Attività" per le attività e per i segnaposto GPS, "Da vedere", "Mangiare"). Se non servono più si cancellano.
//   • il calendario mostra sempre tutti gli eventi che hanno una data.
import { el, clear } from './ui.js';
import * as U from './util.js';
import * as W from './where.js';
import { renderWithSubs } from './subsec.js';
import { openCalExport } from './calui.js';

const cat = (c) => U.CATEGORIES[c] || U.CATEGORIES.attivita;
const sk = (s) => (U.STATUSES[s] ? s : 'da_valutare');

function quickActs(item, onStatus, onDelete) {
  const s = item.status;
  if (U.PAST_STATUSES.includes(s)) return el('div', { class: 'acts' }, el('button', { type: 'button', class: 'no', 'aria-label': 'Cancella evento', text: '🗑️', onclick: (e) => { e.stopPropagation(); if (onDelete) onDelete(item); } }));
  const star = el('button', { type: 'button', class: 'yes', 'aria-label': 'Mi interessa', 'aria-pressed': String(s === 'interessa'), text: '⭐', onclick: (e) => { e.stopPropagation(); onStatus(s === 'interessa' ? 'da_valutare' : 'interessa'); } });
  const no = el('button', { type: 'button', class: 'no', 'aria-label': 'Non mi interessa: cancella', text: '✕', onclick: (e) => { e.stopPropagation(); if (onDelete) onDelete(item); } });
  return el('div', { class: 'acts' }, star, no);
}

export function timeText(o) {
  if (o.allDay) return 'tutto il giorno';
  if (o.startTime && o.endTime) return `${o.startTime}–${o.endTime}`;
  return o.startTime || '';
}

// occ = { ev, date, endDate, startTime, endTime }  oppure un evento senza data: { ev, date: '' }
export function eventRow(occ, { onOpen, onStatus, onDelete, isNew }) {
  const ev = occ.ev;
  const when = occ.date ? [U.formatRangeIt(occ.date, occ.endDate && occ.endDate !== occ.date ? occ.endDate : ''), timeText(ev.startTime ? ev : occ)].filter(Boolean).join(' · ') : 'Data da definire';
  const where = [ev.venue, ev.address].filter(Boolean).join(', ');
  const rec = U.describeRecurrence(ev.rec, ev.startDate);
  const tags = [el('span', { class: 'tag', text: `${cat(ev.category).icon} ${cat(ev.category).label}` })];
  { const km = W.distanceKm(ev); if (km != null) tags.push(el('span', { class: 'tag', text: W.kmText(km) })); }
  if (rec) tags.push(el('span', { class: 'tag', text: '↻ ricorrente' }));
  if (ev.hasThumb) tags.push(el('span', { class: 'tag', text: '📷 locandina' }));
  if (isNew && isNew(ev)) tags.unshift(el('span', { class: 'tag new', text: `🆕 nuovo · ${ev.by}` }));
  if (ev.status !== 'interessa') tags.push(el('span', { class: 'tag', text: U.STATUSES[sk(ev.status)].short }));
  return el('div', { class: `row cat-${U.CATEGORIES[ev.category] ? ev.category : 'attivita'} st-${sk(ev.status)}` },
    el('div', { class: 'stripe' }),
    el('button', { type: 'button', class: 'main', onclick: () => onOpen(ev, occ.date) },
      el('div', { class: 'title', text: ev.title }), el('div', { class: 'meta', text: when }), where ? el('div', { class: 'meta', text: where }) : null, ev.description ? el('div', { class: 'desc', text: ev.description }) : null, el('div', null, tags)),
    quickActs(ev, (st) => onStatus('events', ev, st), onDelete));
}

export function placeRow(p, { onOpen, onStatus, home, isNew }) {
  const km = W.distanceKm(p);
  const tags = [el('span', { class: 'tag', text: `${cat(p.category).icon} ${cat(p.category).label}` })];
  if (km != null) tags.push(el('span', { class: 'tag', text: W.kmText(km) }));
  const ps = U.placeState(p);
  if (ps !== 'attivo') tags.push(el('span', { class: 'tag', text: U.STATUSES[ps].short }));
  if (isNew && isNew(p)) tags.unshift(el('span', { class: 'tag new', text: `🆕 nuovo · ${p.by}` }));
  if (p.rating) tags.push(el('span', { class: 'tag', text: '★'.repeat(Math.round(p.rating)) }));
  // i luoghi non hanno ⭐ e ✕: se non servono più si cancellano dalla scheda
  return el('div', { class: `row cat-${U.CATEGORIES[p.category] ? p.category : 'attivita'} st-${ps}` },
    el('div', { class: 'stripe' }),
    el('button', { type: 'button', class: 'main', onclick: () => onOpen(p) },
      el('div', { class: 'title', text: p.name }), p.address ? el('div', { class: 'meta', text: p.address }) : null, p.description ? el('div', { class: 'desc', text: p.description }) : null, el('div', null, tags)),
    el('div'));
}

const OPEN_KEY = 'ae.open';
const readOpen = () => { try { return new Set(JSON.parse(localStorage.getItem(OPEN_KEY) || '[]')); } catch { return new Set(); } };
const writeOpen = (s) => { try { localStorage.setItem(OPEN_KEY, JSON.stringify([...s])); } catch { /* ignora */ } };

// ctx: { data() → {fEvents, fPlaces, allEvents, allPlaces, trips}, home(), openEvent, openPlace, openTrip, newTrip, setStatus }
export function createSections(host, ctx) {
  const open = readOpen();
  const placesOf = (d, cats) => d.fPlaces.filter((p) => cats(p.category));
  const isSee = (c) => c === 'vedere';
  const isEat = (c) => c === 'mangiare';
  const isPin = (c) => c === 'luoghi';
  const isSpot = (c) => c === 'posti';
  const isOther = (c) => !isSee(c) && !isEat(c) && !isPin(c) && !isSpot(c);       // attività (e qualunque categoria sconosciuta)
  const defs = [
    { id: 'next', title: '📅 Prossimi eventi', build: buildNext, count: (d) => nextOccs(d).length },
    { id: 'eval', title: '❔ Da valutare', build: buildEval, count: (d) => evalItems(d).events.length },
    { id: 'places', title: '🎯 Attività', build: buildPins, count: (d) => pinItems(d).length },
    { id: 'see', title: '🏛️ Da vedere', build: (d) => buildCat(d, isSee, 'Nessun luogo "da vedere". Aggiungilo con il pulsante ＋ (o condividendo un posto da Google Maps) e compare qui.', 'see'), count: (d) => placesOf(d, isSee).length },
    { id: 'eat', title: '🍽️ Mangiare', build: (d) => buildCat(d, isEat, 'Nessun posto dove mangiare. Aggiungilo con il pulsante ＋ (o condividendo un posto da Google Maps) e compare qui.', 'eat'), count: (d) => placesOf(d, isEat).length },
    { id: 'spots', title: '📍 Luoghi', build: (d) => buildCat(d, isSpot, 'Nessun luogo salvato. Segna qui parcheggi, aree di sosta e punti utili con il pulsante ＋ (o condividendo un posto da Google Maps).', 'spots'), count: (d) => placesOf(d, isSpot).length },
    { id: 'no', title: '🕰️ Eventi passati', build: buildNo, count: (d) => noItems(d).events.length },
    { id: 'trips', title: '🧳 Viaggi', build: buildTrips, count: (d) => d.trips.length },
  ];
  const nodes = {};
  for (const def of defs) {
    const badge = el('span', { class: 'badge' });
    const body = el('div', { class: 'sec-body' });
    const d = el('details', { class: 'sec', dataset: { id: def.id } }, el('summary', null, def.title, badge), body);
    d.open = open.has(def.id);
    d.addEventListener('toggle', () => { d.open ? open.add(def.id) : open.delete(def.id); writeOpen(open); if (d.open) fill(def); });
    host.append(d);
    nodes[def.id] = { d, badge, body };
  }
  const today = () => U.localToday();

  function nextOccs(data) {
    const t = today();
    const occ = data.fEvents.filter((ev) => ev.status === 'interessa').flatMap((ev) => U.expandOccurrences(ev, t, U.addDays(t, 120), 60));
    occ.sort((a, b) => (a.date + (a.startTime || '99')).localeCompare(b.date + (b.startTime || '99')));
    return occ.slice(0, 60);
  }
  function evalItems(data) {
    const t = today();
    const events = data.fEvents.filter((e) => e.status === 'da_valutare').map((ev) => {
      if (!ev.startDate) return { ev, date: '' };
      const n = U.nextOccurrence(ev, t);
      return n;
    }).filter(Boolean).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
    return { events };
  }

  const evH = () => ({ onOpen: ctx.openEvent, onStatus: ctx.setStatus, onDelete: ctx.deleteEvent, isNew: ctx.isNew });
  const plH = () => ({ onOpen: ctx.openPlace, onStatus: ctx.setStatus, home: ctx.home(), isNew: ctx.isNew });
  const empty = (t) => el('div', { class: 'empty', text: t });

  function buildNext(data) {
    const occ = nextOccs(data);
    const tools = el('button', { class: 'btn small', type: 'button', text: '📆 Esporta in Google Calendar', onclick: () => openCalExport(ctx.store) });
    if (!occ.length) return [empty('Nessun evento che ti interessa. Segna ⭐ un evento in "Da valutare" e arriva qui.'), tools];
    return [tools, ...renderWithSubs({ secId: 'next', entries: occ, renderEntry: (o) => eventRow(o, evH()), store: ctx.store })];
  }
  function buildEval(data) {
    const { events } = evalItems(data);
    if (!events.length) return [empty('Nessun evento da valutare: bel lavoro! 🎉')];
    return [el('div', { class: 'hint', text: 'Tocca ⭐ se ti interessa; se non ti interessa tocca ✕ e l\'evento viene cancellato (ti chiedo conferma).' }), ...renderWithSubs({ secId: 'eval', entries: events, renderEntry: (o) => eventRow(o, evH()), store: ctx.store })];
  }
  function noItems(data) {
    const t = today();
    const events = data.fEvents.filter((e) => U.PAST_STATUSES.includes(e.status)).map((ev) => (ev.startDate ? (U.nextOccurrence(ev, t) || { ev, date: ev.endDate || ev.startDate }) : { ev, date: '' }))
      .sort((a, b) => (b.date || '0000').localeCompare(a.date || '0000'));      // i più recenti per primi
    return { events };
  }
  function buildNo(data) {
    const { events } = noItems(data);
    if (!events.length) return [empty('Qui finiscono gli eventi passati. Quando un evento di "Prossimi eventi" termina, all\'apertura dell\'app ti chiedo se tenerlo qui o cancellarlo.')];
    return renderWithSubs({ secId: 'no', entries: events, renderEntry: (o) => eventRow(o, evH()), store: ctx.store });
  }
  const placeOrder = (a, b) => (U.placeState(a) === 'fatto') - (U.placeState(b) === 'fatto') || W.byDistance(a, b);   // più vicini prima (dalla posizione attuale, altrimenti da casa); i "fatto" in fondo
  // "Attività": i luoghi di tipo attività + i segnaposto semplici (categoria "Eventi")
  function pinItems(data) {
    return data.fPlaces.filter((p) => isPin(p.category) || isOther(p.category)).sort(placeOrder);
  }
  function buildPins(data) {
    const list = pinItems(data);
    return renderWithSubs({ secId: 'places', entries: list, renderEntry: (p) => placeRow(p, plH()), store: ctx.store, emptyNode: empty('Qui trovi i luoghi di tipo attività e i segnaposto GPS della categoria "Eventi". Aggiungili con il pulsante ＋.') });
  }
  function buildCat(data, cats, emptyText, secId) {
    const list = placesOf(data, cats).sort(placeOrder);
    return renderWithSubs({ secId: secId, entries: list, renderEntry: (p) => placeRow(p, plH()), store: ctx.store, emptyNode: empty(emptyText) });
  }
  function buildTrips(data) {
    const out = [el('button', { class: 'btn small', type: 'button', text: '＋ Nuovo viaggio', onclick: ctx.newTrip })];
    const trips = [...data.trips].sort((a, b) => (b.startDate || '').localeCompare(a.startDate || '') || a.name.localeCompare(b.name, 'it'));
    if (!trips.length) out.push(empty('Nessun viaggio. Crea una lista per raggruppare luoghi, itinerario, budget e valigia.'));
    for (const t of trips) {
      const n = data.allPlaces.filter((p) => p.tripId === t.id).length + data.allEvents.filter((e) => e.tripId === t.id).length;
      out.push(el('div', { class: 'row cat-vedere' }, el('div', { class: 'stripe' }),
        el('button', { type: 'button', class: 'main', onclick: () => ctx.openTrip(t) },
          el('div', { class: 'title', text: t.name }),
          el('div', { class: 'meta', text: [U.formatRangeIt(t.startDate, t.endDate), `${n} luoghi/eventi`].filter(Boolean).join(' · ') }),
          t.notes ? el('div', { class: 'desc', text: t.notes }) : null),
        el('div')));
    }
    return out;
  }
  function fill(def) {
    const data = ctx.data();
    const n = nodes[def.id];
    clear(n.body);
    for (const k of def.build(data)) if (k) n.body.append(k);
  }
  function render() {
    const data = ctx.data();
    for (const def of defs) {
      const n = nodes[def.id];
      const c = def.count(data);
      n.badge.textContent = c == null ? '' : String(c);
      n.badge.hidden = c == null;
      if (n.d.open) fill(def);
    }
  }
  return { render, openSection(id) { nodes[id].d.open = true; nodes[id].d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
}
