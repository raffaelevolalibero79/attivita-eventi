// ics.js — eventi verso il calendario di Google (e verso qualunque app Calendario), senza permessi e senza inviare dati a nessuno.
//  • gcalUrl: link "Aggiungi a Google Calendar" già compilato: si apre nell'account Google di chi tocca il link.
//  • buildIcs: file .ics con più eventi (importabile in Google Calendar e nell'app Calendario di Android).
// Le ore sono "fluttuanti" (senza fuso): il calendario le legge nel fuso orario di chi le importa.
import { parseYmd, addDays, diffDays, weekday, nthIndexOf, expandOccurrences } from './util.js';

const DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const D = (s) => s.replace(/-/g, '');
const T = (s, t) => `${D(s)}T${t.replace(':', '')}00`;
const hasRec = (ev) => ev.rec && ['daily', 'weekly', 'monthly', 'yearly'].includes(ev.rec.freq);

// Date e ore dell'evento (o di una sua singola data, se è ricorrente)
export function eventTimes(ev, date) {
  const s = date && parseYmd(date) ? date : ev.startDate;
  const dur = ev.endDate && parseYmd(ev.endDate) && ev.startDate ? Math.max(0, diffDays(ev.endDate, ev.startDate)) : 0;
  const e = addDays(s, dur);
  if (ev.allDay || !ev.startTime) return { allDay: true, s, e, endExcl: addDays(e, 1) };
  let endDate = e, endTime = ev.endTime;
  if (!endTime) {               // senza ora di fine: dura un'ora
    const [h, m] = ev.startTime.split(':').map(Number);
    let mins = h * 60 + m + 60;
    if (mins >= 1440) { endDate = addDays(e, 1); mins -= 1440; }
    endTime = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  } else if (endDate === s && endTime <= ev.startTime) endDate = addDays(e, 1);   // finisce dopo mezzanotte
  return { allDay: false, s, e, startTime: ev.startTime, endDate, endTime };
}

// Regola di ripetizione (RRULE) uguale a quella dell'app
export function rrule(ev) {
  if (!hasRec(ev)) return '';
  const r = ev.rec, p = [`FREQ=${r.freq.toUpperCase()}`];
  const n = Math.max(1, Math.floor(+r.interval || 1));
  if (n > 1) p.push(`INTERVAL=${n}`);
  if (r.freq === 'weekly') {
    const days = r.byWeekday && r.byWeekday.length ? [...new Set(r.byWeekday)].sort((a, b) => a - b) : [weekday(ev.startDate)];
    p.push(`BYDAY=${days.map((d) => DAYS[d]).join(',')}`);
  }
  if (r.freq === 'monthly' && r.monthlyMode === 'nth') p.push(`BYDAY=${r.nth || nthIndexOf(ev.startDate)}${DAYS[weekday(ev.startDate)]}`);
  if (r.until && parseYmd(r.until)) p.push(`UNTIL=${D(r.until)}${ev.allDay || !ev.startTime ? '' : 'T235959'}`);
  else if (r.count > 0) p.push(`COUNT=${r.count}`);
  return p.join(';');
}

function detailsText(ev) {
  const lines = [];
  if (ev.description) lines.push(ev.description);
  const extra = [ev.price && `Prezzo: ${ev.price}`, ev.organizer && `Organizzatore: ${ev.organizer}`, ev.contacts && `Contatti: ${ev.contacts}`, ev.link && `Link: ${ev.link}`].filter(Boolean);
  if (extra.length) lines.push(extra.join('\n'));
  return lines.join('\n\n');
}
const where = (ev) => [ev.venue, ev.address].filter(Boolean).join(', ');

// Link di Google Calendar con l'evento già compilato. withRecur = aggiunge anche la ripetizione.
export function gcalUrl(ev, { date = '', withRecur = false } = {}) {
  const t = eventTimes(ev, withRecur ? ev.startDate : date);
  const q = new URLSearchParams();
  q.set('action', 'TEMPLATE');
  q.set('text', ev.title);
  q.set('dates', t.allDay ? `${D(t.s)}/${D(t.endExcl)}` : `${T(t.s, t.startTime)}/${T(t.endDate, t.endTime)}`);
  const det = detailsText(ev).slice(0, 1800);
  if (det) q.set('details', det);
  if (where(ev)) q.set('location', where(ev));
  if (withRecur && hasRec(ev)) q.set('recur', `RRULE:${rrule(ev)}`);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

// ---------- file .ics ----------
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const enc = new TextEncoder();
// righe lunghe al massimo 75 byte, come chiede lo standard
export function fold(line) {
  if (enc.encode(line).length <= 75) return line;
  const out = []; let cur = '', bytes = 0, limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > limit) { out.push(cur); cur = ''; bytes = 0; limit = 74; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}
const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function buildIcs(events, now = new Date()) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Attivita ed eventi//IT', 'CALSCALE:GREGORIAN'];
  for (const ev of events) {
    if (!ev.startDate || !parseYmd(ev.startDate)) continue;
    const t = eventTimes(ev, ev.startDate);
    L.push('BEGIN:VEVENT', `UID:${ev.id}@attivita-eventi`, `DTSTAMP:${stamp(now)}`, `SUMMARY:${esc(ev.title)}`);
    if (t.allDay) L.push(`DTSTART;VALUE=DATE:${D(t.s)}`, `DTEND;VALUE=DATE:${D(t.endExcl)}`);
    else L.push(`DTSTART:${T(t.s, t.startTime)}`, `DTEND:${T(t.endDate, t.endTime)}`);
    if (where(ev)) L.push(`LOCATION:${esc(where(ev))}`);
    const det = detailsText(ev);
    if (det) L.push(`DESCRIPTION:${esc(det)}`);
    if (ev.link) L.push(`URL:${ev.link.replace(/[\r\n]/g, '')}`);
    const rr = rrule(ev);
    if (rr) {
      L.push(`RRULE:${rr}`);
      const ex = (ev.rec.exdates || []).filter((x) => parseYmd(x));
      if (ex.length) L.push(t.allDay ? `EXDATE;VALUE=DATE:${ex.map(D).join(',')}` : `EXDATE:${ex.map((x) => T(x, t.startTime)).join(',')}`);
    }
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

// Eventi da esportare: con data, non finiti, secondo la scelta ("interessa" = solo ⭐; "tutti" = tutti tranne "non mi interessa")
export function calendarEvents(events, scope, today) {
  return events.filter((ev) => {
    if (!ev.startDate || !parseYmd(ev.startDate)) return false;
    if (scope === 'interessa' ? ev.status !== 'interessa' : (ev.status === 'non_interessa' || ev.status === 'passato')) return false;
    return expandOccurrences(ev, today, addDays(today, 3700), 1).length > 0;
  }).sort((a, b) => a.startDate.localeCompare(b.startDate));
}
