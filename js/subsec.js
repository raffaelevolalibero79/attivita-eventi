// subsec.js — sottosezioni dentro ai riquadri principali (es. dentro "Mangiare": Pizzerie, Gelaterie…).
// Ogni luogo/evento ha un campo facoltativo "sub" (il nome della sottosezione): così si sincronizza da solo
// tra i due telefoni e non serve nessun cambio alle regole del database.
// Una sottosezione esiste finché contiene almeno un elemento; si crea, si rinomina o si elimina da qui.
import { el, clear, openSheet, toast, confirmDialog, field } from './ui.js';
import { cleanIcon, DEFAULT_SUB_ICON } from './util.js';

// Icone proposte per le sottosezioni (si può scrivere anche un emoji a piacere)
export const SUB_ICONS = ['🍕', '🍝', '🍔', '🍦', '☕', '🍷', '🍺', '🥩', '🐟', '🥗', '🍰', '🍇', '⛷️', '🎿', '⛄', '🏔️', '🥾', '🚶', '🚴', '🧗', '🏊', '🧖', '♨️', '🛁', '🌊', '🏖️', '🌳', '🏞️', '🎡', '🎢', '🎪', '🎭', '🎵', '🏰', '⛪', '🏛️', '🛍️', '🛒', '🏡', '🐴', '🐄', '🛶', '⛳', '🎣', '🅿️', '⛽', '🚻', '🏥', '🧸', '👶'];
const subIconOfList = (list) => { for (const e of list) { const i = cleanIcon(docOf(e).subIcon); if (i) return i; } return ''; };

export const cleanSub = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 40);
const docOf = (e) => e.ev || e;
const collOf = (e) => (e.ev ? 'events' : 'places');
const titleOf = (e) => (e.ev ? e.ev.title : e.name);
const subOf = (e) => cleanSub(docOf(e).sub);
const CLOSED_KEY = 'ae.subclosed';
const readClosed = () => { try { return new Set(JSON.parse(localStorage.getItem(CLOSED_KEY) || '[]')); } catch { return new Set(); } };
const writeClosed = (s) => { try { localStorage.setItem(CLOSED_KEY, JSON.stringify([...s].slice(-200))); } catch { /* ignora */ } };
const closed = readClosed();

// stesso nome scritto con maiuscole diverse → si usa quello già esistente
export function normSub(name, existing) {
  const n = cleanSub(name);
  if (!n) return '';
  const hit = [...existing].find((x) => x.toLowerCase() === n.toLowerCase());
  return hit || n;
}
export const subNames = (docs) => [...new Set(docs.map((d) => cleanSub(d.sub)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));

// elementi unici (un evento ricorrente può comparire più volte nell'elenco)
function uniqueDocs(entries) {
  const seen = new Map();
  for (const e of entries) { const d = docOf(e); if (!seen.has(d.id)) seen.set(d.id, e); }
  return [...seen.values()];
}

// Crea / modifica una sottosezione: nome + elementi che ne fanno parte
export function openSubEditor({ store, entries, name = '', onDone = () => {} }) {
  const isNew = !name;
  const all = uniqueDocs(entries);
  const existing = new Set(subNames(all.map(docOf)));
  const nameIn = el('input', { type: 'text', value: name, maxlength: '40', placeholder: 'es. Pizzerie', autocomplete: 'off', 'aria-label': 'Nome della sottosezione' });
  let icon = isNew ? '' : subIconOfList(all.filter((e) => subOf(e) === name));
  const prev = el('span', { class: 'subicon-prev', style: { fontSize: '30px', lineHeight: 1 } });
  const iconIn = el('input', { type: 'text', maxlength: '8', placeholder: 'o scrivi un emoji', autocomplete: 'off', 'aria-label': 'Icona della sottosezione (emoji)', style: { width: '9em', textAlign: 'center' } });
  const showIcon = () => { prev.textContent = icon || DEFAULT_SUB_ICON; iconIn.value = icon; };
  const setIcon = (v) => { icon = cleanIcon(v); showIcon(); };
  iconIn.addEventListener('input', () => { icon = cleanIcon(iconIn.value); prev.textContent = icon || DEFAULT_SUB_ICON; });
  const grid = el('div', { class: 'subicons', style: { display: 'flex', flexWrap: 'wrap', gap: '6px', margin: '6px 0' } },
    el('button', { type: 'button', class: 'btn small', text: `${DEFAULT_SUB_ICON} Predefinita`, onclick: () => setIcon('') }),
    ...SUB_ICONS.map((i) => el('button', { type: 'button', class: 'btn small iconpick', text: i, 'aria-label': `Icona ${i}`, style: { fontSize: '22px', minWidth: '44px' }, onclick: () => setIcon(i) })));
  showIcon();
  const boxes = all.map((e) => {
    const cb = el('input', { type: 'checkbox', checked: !isNew && subOf(e) === name, style: { width: '22px', height: '22px', minHeight: 0, flex: 'none' } });
    const cur = subOf(e);
    return { e, cb, row: el('label', { class: 'subpick', style: { display: 'flex', gap: '10px', alignItems: 'center', padding: '8px 4px' } }, cb,
      el('span', { style: { flex: 1, overflowWrap: 'anywhere' } }, titleOf(e), cur && cur !== name ? el('small', { text: `  · ora in "${cur}"`, style: { opacity: 0.7 } }) : null)) };
  });
  const body = [
    field('Nome della sottosezione', nameIn),
    el('div', { class: 'field' }, el('div', { class: 'lbl', text: 'Icona (si vede nel riquadro e sulla mappa)' }), el('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } }, prev, iconIn), grid,
      el('div', { class: 'hint', text: 'Se lasci quella predefinita, sulla mappa si vede l\'icona del riquadro (Attività, Mangiare…); se la cambi, sulla mappa si vede quella che scegli.' })),
    el('div', { class: 'lbl', text: isNew ? 'Quali elementi metti dentro?' : 'Elementi dentro questa sottosezione' }),
    all.length ? el('div', { class: 'subpicks' }, ...boxes.map((b) => b.row)) : el('div', { class: 'empty', text: 'Non ci sono ancora elementi in questo riquadro: aggiungine uno con ＋ e poi crea la sottosezione.' }),
    el('div', { class: 'hint', text: 'Gli elementi spuntati vanno nella sottosezione; quelli senza spunta restano fuori. Per spostare un elemento in un\'altra sottosezione basta spuntarlo qui.' }),
  ];
  let sh;
  const save = async () => {
    const nn = normSub(nameIn.value, [...existing].filter((x) => x !== name));
    if (!nn) { toast('Scrivi il nome della sottosezione.', 'error'); nameIn.focus(); return; }
    const picked = boxes.filter((b) => b.cb.checked);
    if (isNew && !picked.length) { toast('Spunta almeno un elemento: una sottosezione esiste finché contiene qualcosa.', 'error'); return; }
    for (const b of boxes) {
      const d = docOf(b.e);
      const was = subOf(b.e);
      const will = b.cb.checked ? nn : (was === name && !isNew ? '' : was);
      const dIcon = cleanIcon(d.subIcon);
      if (will !== was || (b.cb.checked && dIcon !== icon)) store.put(collOf(b.e), { ...d, sub: will, subIcon: b.cb.checked ? icon : (will === was ? dIcon : '') });
    }
    sh.forceClose(); toast(isNew ? `Sottosezione "${nn}" creata` : 'Sottosezione aggiornata'); onDone();
  };
  const footer = [el('button', { type: 'button', class: 'btn primary', text: 'Salva', onclick: save })];
  if (!isNew) footer.unshift(el('button', { type: 'button', class: 'btn danger', text: 'Elimina sottosezione', onclick: async () => {
    if (!(await confirmDialog(`Eliminare la sottosezione "${name}"? Gli elementi non si cancellano: tornano nell'elenco normale.`, { ok: 'Elimina sottosezione', danger: true }))) return;
    for (const b of boxes) if (subOf(b.e) === name) store.put(collOf(b.e), { ...docOf(b.e), sub: '', subIcon: '' });
    sh.forceClose(); toast('Sottosezione eliminata'); onDone();
  } }));
  sh = openSheet({ title: isNew ? 'Nuova sottosezione' : `Sottosezione "${name}"`, body, footer });
  return sh;
}

// Disegna le sottosezioni e gli elementi senza sottosezione. entries = luoghi oppure occorrenze di eventi, già in ordine.
export function renderWithSubs({ secId, entries, renderEntry, store, emptyNode }) {
  const out = [];
  const tools = el('button', { class: 'btn small subnew', type: 'button', text: '＋ Nuova sottosezione', onclick: () => openSubEditor({ store, entries }) });
  const groups = new Map();
  const loose = [];
  for (const e of entries) { const s = subOf(e); if (s) { if (!groups.has(s)) groups.set(s, []); groups.get(s).push(e); } else loose.push(e); }
  if (!entries.length) return [emptyNode, tools].filter(Boolean);
  out.push(tools);
  for (const name of [...groups.keys()].sort((a, b) => a.localeCompare(b, 'it'))) {
    const list = groups.get(name);
    const key = `${secId}/${name}`;
    const menu = el('button', { type: 'button', class: 'icon-btn subtools-btn', 'aria-label': `Modifica la sottosezione ${name}`, text: '⋯',
      onclick: (ev) => { ev.preventDefault(); ev.stopPropagation(); openSubEditor({ store, entries, name }); } });
    const d = el('details', { class: 'subsec', dataset: { sub: name } },
      el('summary', null, el('span', { class: 'subname', text: `${subIconOfList(list) || DEFAULT_SUB_ICON} ${name}` }), el('span', { class: 'badge', text: String(uniqueDocs(list).length) }), menu),
      el('div', { class: 'subbody' }, ...list.map(renderEntry)));
    d.open = !closed.has(key);
    d.addEventListener('toggle', () => { d.open ? closed.delete(key) : closed.add(key); writeClosed(closed); });
    out.push(d);
  }
  if (groups.size && loose.length) out.push(el('div', { class: 'sublabel', text: 'Senza sottosezione' }));
  out.push(...loose.map(renderEntry));
  return out;
}

// campo "Sottosezione" per le schede di modifica: si sceglie tra quelle già presenti oppure se ne crea una nuova da qui.
// Se si passa getCat (+ catNode), per i luoghi si propongono solo le sottosezioni della categoria scelta.
export function subField(docs, current, { getCat = null, catNode = null } = {}) {
  const NEW = '__new__';
  const cur0 = cleanSub(current);
  const sel = el('select', { 'aria-label': 'Sottosezione' });
  const input = el('input', { type: 'text', maxlength: '40', placeholder: 'Nome della nuova sottosezione (es. Pizzerie)', autocomplete: 'off', 'aria-label': 'Nome della nuova sottosezione' });
  const newBox = el('div', { hidden: true }, input);
  const allNames = () => subNames(docs);
  const namesHere = () => {
    const c = getCat ? getCat() : null;
    return subNames(c ? docs.filter((d) => d.category === c) : docs);
  };
  let want = cur0;
  const build = () => {
    const names = namesHere();
    if (want && want !== NEW && !names.some((n) => n.toLowerCase() === want.toLowerCase())) names.push(want);   // quella attuale resta sempre scelta
    clear(sel);
    sel.append(el('option', { value: '', text: 'Nessuna sottosezione' }));
    for (const n of names) sel.append(el('option', { value: n, text: n }));
    sel.append(el('option', { value: NEW, text: '＋ Crea una nuova sottosezione…' }));
    sel.value = want === NEW ? NEW : (names.find((n) => n.toLowerCase() === (want || '').toLowerCase()) || '');
    newBox.hidden = sel.value !== NEW;
  };
  sel.addEventListener('change', () => { want = sel.value; newBox.hidden = sel.value !== NEW; if (sel.value === NEW) input.focus(); });
  if (catNode) catNode.addEventListener('change', build);
  build();
  const node = el('div', { class: 'field' }, el('label', { text: 'Sottosezione' }), sel, newBox,
    el('div', { class: 'hint', text: 'Per raggrupparlo dentro al riquadro (es. "Pizzerie" in Mangiare). Scegli una già esistente o creane una nuova.' }));
  return { node, get value() { return sel.value === NEW ? normSub(input.value, allNames()) : normSub(sel.value, allNames()); } };
}
