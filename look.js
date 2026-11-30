// look.js — aspetto dell'app (sfondo, trasparenza del calendario, colore delle barre alta e bassa).
// Tutto resta SOLO su questo telefono (localStorage): niente viene inviato al database condiviso.
import { el, clear, openSheet, toast, pickFile, confirmDialog } from './ui.js';

const KEY = 'ae.look';
const KEY_IMG = 'ae.lookimg';
const HEX = /^#[0-9a-f]{6}$/i;
const IMG = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const DEFAULT_AVG = '#8e4926';            // colore medio della foto d'autunno di serie
const THEME_DEFAULT = '#fbe6cf';          // colore di serie della barra di stato (manifest)

export const LOOK_DEFAULT = {
  bg: { type: 'default', c1: '#f3a65a', c2: '#7a3b9b', dir: 'v', veil: 6, avg: DEFAULT_AVG },
  cal: { a: 93 },
  sec: { a: 93 },
  top: { c: '#fff4e4', a: 90 },
  bot: { c: '#fbe6cf', a: 0, h: 24 },
};
export const BG_TYPES = [['default', '🍂 Foto d\'autunno (di serie)'], ['photo', '🖼️ La mia foto'], ['solid', '🎨 Colore pieno'], ['gradient', '🌈 Sfumatura']];
export const DIRS = [['v', 'Dall\'alto in basso'], ['d', 'In diagonale'], ['h', 'Da sinistra a destra'], ['r', 'Dal centro']];
export const SOLID_PRESETS = ['#fbe6cf', '#f3a65a', '#e8590c', '#fff3bf', '#b2f2bb', '#a5d8ff', '#d0bfff', '#ffc9c9', '#868e96', '#2b2f38'];
export const GRAD_PRESETS = [
  ['Tramonto', '#86b0dc', '#f4a766'], ['Bosco', '#2f9e44', '#fff3bf'], ['Mare', '#1c7ed6', '#c5f6fa'],
  ['Viola', '#7a3b9b', '#ffc9c9'], ['Notte', '#1b1f3b', '#7a3b9b'], ['Pesca', '#fff4e4', '#f3a65a'],
];

const clamp = (n, a, b, d) => (Number.isFinite(n) ? Math.min(b, Math.max(a, Math.round(n))) : d);
const hex = (v, d) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : d);

export function readImage() { try { const v = localStorage.getItem(KEY_IMG) || ''; return IMG.test(v) ? v : ''; } catch { return ''; } }
export function loadLook() {
  const D = LOOK_DEFAULT;
  let o = {};
  try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { o = {}; }
  const b = o.bg || {}, ca = o.cal || {}, se = o.sec || {}, t = o.top || {}, bo = o.bot || {};
  const look = {
    bg: {
      type: BG_TYPES.some(([k]) => k === b.type) ? b.type : 'default',
      c1: hex(b.c1, D.bg.c1), c2: hex(b.c2, D.bg.c2), dir: DIRS.some(([k]) => k === b.dir) ? b.dir : D.bg.dir,
      veil: clamp(b.veil, 0, 80, D.bg.veil), avg: hex(b.avg, DEFAULT_AVG),
    },
    cal: { a: clamp(ca.a, 0, 100, D.cal.a) },
    sec: { a: clamp(se.a, 0, 100, D.sec.a) },
    top: { c: hex(t.c, D.top.c), a: clamp(t.a, 0, 100, D.top.a) },
    bot: { c: hex(bo.c, D.bot.c), a: clamp(bo.a, 0, 100, D.bot.a), h: clamp(bo.h, 0, 80, D.bot.h) },
  };
  if (look.bg.type === 'photo' && !readImage()) look.bg.type = 'default';
  return look;
}
export function saveLook(look) {
  try { localStorage.setItem(KEY, JSON.stringify(look)); return true; } catch { toast('Non riesco a salvare l\'aspetto su questo telefono.', 'error'); return false; }
}

// ---------- calcoli sui colori ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => v / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const mix = (top, bottom, a) => { const t = rgb(top), b = rgb(bottom); return toHex(t.map((v, i) => v * a + b[i] * (1 - a))); };

// colore medio di quello che sta dietro (serve per scegliere testo chiaro o scuro quando una zona è trasparente)
export function backdropColor(bg) {
  if (bg.type === 'solid') return bg.c1;
  if (bg.type === 'gradient') return mix(bg.c1, bg.c2, 0.5);
  const base = bg.avg || DEFAULT_AVG;
  return bg.type === 'photo' ? mix('#fff6e8', base, bg.veil / 100) : base;
}
// testo scuro o chiaro in base a ciò che c'è dietro (colore + trasparenza)
export function textFor(color, alpha, backdrop) {
  const eff = lum(color) * alpha + lum(backdrop) * (1 - alpha);
  return eff < 0.5 ? { text: '#ffffff', muted: '#e3e3e3' } : { text: '#2a2320', muted: '#6a5d52' };
}

export function bgLayer(bg, img) {
  if (bg.type === 'photo' && img) return `linear-gradient(rgba(255,246,232,${bg.veil / 100}),rgba(255,246,232,${bg.veil / 100})), url("${img}") center / cover no-repeat`;
  if (bg.type === 'solid') return `linear-gradient(${bg.c1},${bg.c1})`;
  if (bg.type === 'gradient') {
    if (bg.dir === 'r') return `radial-gradient(circle at 50% 35%, ${bg.c1}, ${bg.c2})`;
    const ang = { v: '180deg', d: '150deg', h: '90deg' }[bg.dir] || '180deg';
    return `linear-gradient(${ang}, ${bg.c1}, ${bg.c2})`;
  }
  return '';        // foto di serie: vale quella scritta nel file css
}

// tutte le variabili css che descrivono l'aspetto
export function lookVars(look, img) {
  const back = backdropColor(look.bg);
  const topT = textFor(look.top.c, look.top.a / 100, back);
  const calT = textFor('#ffffff', look.cal.a / 100, back);
  const secT = textFor('#ffffff', look.sec.a / 100, back);
  const v = {
    '--bg-layer': bgLayer(look.bg, img),
    '--bg-base': look.bg.type === 'solid' ? look.bg.c1 : look.bg.type === 'gradient' ? look.bg.c1 : '#b4461c',
    '--top-rgb': rgb(look.top.c).join(','), '--top-a': String(look.top.a / 100), '--top-text': topT.text, '--top-muted': topT.muted,
    '--cal-a': String(look.cal.a / 100), '--cal-text': calT.text, '--cal-muted': calT.muted,
    '--sec-a': String(look.sec.a / 100), '--sec-text': secT.text,
    '--bot-rgb': rgb(look.bot.c).join(','), '--bot-a': String(look.bot.a / 100), '--bot-h': look.bot.h + 'px',
  };
  return v;
}
function setVars(target, vars) {
  for (const [k, val] of Object.entries(vars)) { if (val === '') target.style.removeProperty(k); else target.style.setProperty(k, val); }
}
// colore della barra di stato di Android (meta theme-color): quello della barra alta, mescolato a ciò che c'è dietro
function themeColorFor(look) {
  const isDefault = look.top.c === LOOK_DEFAULT.top.c && look.top.a === LOOK_DEFAULT.top.a;
  if (isDefault) return THEME_DEFAULT;
  return mix(look.top.c, backdropColor(look.bg), look.top.a / 100);
}

export function applyLook(look = loadLook()) {
  const img = look.bg.type === 'photo' ? readImage() : '';
  setVars(document.documentElement, lookVars(look, img));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', themeColorFor(look));
  return look;
}

// ---------- foto personale: ridotta e ricodificata (spariscono i dati nascosti, come il GPS) ----------
async function toBitmap(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error('Il file scelto non è un\'immagine.');
  if (file.size > 40 * 1024 * 1024) throw new Error('L\'immagine è troppo grande (massimo 40 MB).');
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* ripiego */ }
  const url = URL.createObjectURL(file);
  try { return await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Non riesco ad aprire l\'immagine.')); i.src = url; }); }
  finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
}
export async function makeBackground(file) {
  const bmp = await toBitmap(file);
  let side = 1400, q = 0.8;
  for (let i = 0; i < 6; i++) {
    const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', q);
    if (url.length < 1500000) {
      const s = document.createElement('canvas'); s.width = 1; s.height = 1;
      const sg = s.getContext('2d'); sg.drawImage(c, 0, 0, 1, 1);
      const px = sg.getImageData(0, 0, 1, 1).data;
      if (bmp.close) bmp.close();
      return { url, avg: toHex([px[0], px[1], px[2]]) };
    }
    side = Math.round(side * 0.8); q = Math.max(0.55, q - 0.06);
  }
  throw new Error('Non riesco a ridurre abbastanza la foto.');
}

// ---------- schermata "Aspetto" ----------
export function openLookSettings({ onChanged } = {}) {
  let look = loadLook();
  const body = el('div', { style: { display: 'contents' } });

  // anteprima in miniatura: usa le stesse variabili dell'app
  const pTop = el('div', { class: 'lk-top' }, el('b', { text: 'Attività ed eventi' }), el('span', { text: '⚙️' }));
  const pCal = el('div', { class: 'lk-cal' }, el('div', { text: 'Novembre 2026' }),
    el('div', { class: 'lk-grid' }, ...Array.from({ length: 14 }, (_, i) => el('i', { text: String(i + 1) }))));
  const pSec = el('div', { class: 'lk-sec' }, el('span', { text: '📅 Prossimi eventi' }), el('span', { text: '▾' }));
  const pSec2 = el('div', { class: 'lk-sec' }, el('span', { text: '❔ Da valutare' }), el('span', { text: '▾' }));
  const pBot = el('div', { class: 'lk-bot' });
  const preview = el('div', { class: 'lk-preview', 'aria-label': 'Anteprima' }, pTop, el('div', { class: 'lk-body' }, pCal, pSec, pSec2), pBot);

  const controls = el('div', { style: { display: 'contents' } });
  const apply = (save = true) => {
    const img = look.bg.type === 'photo' ? readImage() : '';
    const vars = lookVars(look, img);
    setVars(preview, vars);
    preview.style.setProperty('--bot-h', Math.min(look.bot.h, 40) / 2 + 'px');   // nella miniatura la fascia è più piccola
    applyLook(look);
    if (save) saveLook(look);
    if (onChanged) onChanged();
  };

  const slider = (label, get, set, min, max, unit = '%', hint = '') => {
    const out = el('b', { text: get() + unit });
    const inp = el('input', { type: 'range', min: String(min), max: String(max), step: '1', value: String(get()), 'aria-label': label,
      style: { width: '100%', minHeight: '32px' } });
    inp.addEventListener('input', () => { set(Number(inp.value)); out.textContent = inp.value + unit; apply(false); });
    inp.addEventListener('change', () => apply(true));
    return el('div', { class: 'field' }, el('div', { class: 'lk-row' }, el('label', { class: 'lbl', text: label }), out), inp, hint ? el('div', { class: 'hint', text: hint }) : null);
  };
  const colorPick = (label, get, set, presets) => {
    const inp = el('input', { type: 'color', value: get(), 'aria-label': label, class: 'lk-color' });
    inp.addEventListener('input', () => { set(inp.value); apply(false); });
    inp.addEventListener('change', () => apply(true));
    const sw = el('div', { class: 'lk-sw' }, ...presets.map((c) => el('button', { type: 'button', class: 'lk-dot', style: { background: c }, 'aria-label': `Colore ${c}`,
      onclick: () => { set(c); inp.value = c; apply(true); } })));
    return el('div', { class: 'field' }, el('div', { class: 'lk-row' }, el('label', { class: 'lbl', text: label }), inp), sw);
  };
  const BAR_PRESETS = ['#fff4e4', '#fbe6cf', '#ffffff', '#f3a65a', '#7a3b9b', '#2b2f38', '#1c7ed6', '#2f9e44'];

  const render = () => {
    clear(controls);
    // --- sfondo ---
    const typeSel = el('select', { 'aria-label': 'Tipo di sfondo' }, ...BG_TYPES.map(([k, t]) => el('option', { value: k, text: t, selected: look.bg.type === k })));
    typeSel.addEventListener('change', () => {
      if (typeSel.value === 'photo' && !readImage()) { typeSel.value = look.bg.type; return choosePhoto(); }
      look.bg.type = typeSel.value; apply(); render();
    });
    controls.append(el('div', { class: 'sub', text: 'Sfondo' }), el('div', { class: 'field' }, el('label', { class: 'lbl', text: 'Che sfondo vuoi?' }), typeSel));
    if (look.bg.type === 'photo') {
      controls.append(el('button', { type: 'button', class: 'btn small', text: '🖼️ Scegli un\'altra foto', onclick: choosePhoto }),
        slider('Velo chiaro sopra la foto (più alto = foto più sbiadita)', () => look.bg.veil, (v) => { look.bg.veil = v; }, 0, 80));
    }
    if (look.bg.type === 'solid') controls.append(colorPick('Colore', () => look.bg.c1, (c) => { look.bg.c1 = c; }, SOLID_PRESETS));
    if (look.bg.type === 'gradient') {
      const dirSel = el('select', { 'aria-label': 'Direzione' }, ...DIRS.map(([k, t]) => el('option', { value: k, text: t, selected: look.bg.dir === k })));
      dirSel.addEventListener('change', () => { look.bg.dir = dirSel.value; apply(); });
      controls.append(
        el('div', { class: 'field' }, el('div', { class: 'lbl', text: 'Sfumature pronte' }),
          el('div', { class: 'seg' }, ...GRAD_PRESETS.map(([n, a, b]) => el('button', { type: 'button', class: 'btn small', text: n,
            style: { background: `linear-gradient(90deg, ${a}, ${b})`, color: lum(a) + lum(b) < 1 ? '#fff' : '#2a2320', borderColor: 'transparent' },
            onclick: () => { look.bg.c1 = a; look.bg.c2 = b; apply(); render(); } })))),
        colorPick('Primo colore', () => look.bg.c1, (c) => { look.bg.c1 = c; }, SOLID_PRESETS),
        colorPick('Secondo colore', () => look.bg.c2, (c) => { look.bg.c2 = c; }, SOLID_PRESETS),
        el('div', { class: 'field' }, el('label', { class: 'lbl', text: 'Direzione' }), dirSel));
    }
    // --- calendario e riquadri ---
    controls.append(el('div', { class: 'sub', text: 'Calendario e riquadri' }),
      slider('Calendario: opacità', () => look.cal.a, (v) => { look.cal.a = v; }, 0, 100, '%', '100% = pieno, 0% = trasparente (si vede lo sfondo).'),
      slider('Riquadri degli elenchi (Prossimi eventi, Da valutare…): opacità', () => look.sec.a, (v) => { look.sec.a = v; }, 0, 100));
    // --- barra alta ---
    controls.append(el('div', { class: 'sub', text: 'Barra in alto' }),
      colorPick('Colore', () => look.top.c, (c) => { look.top.c = c; }, BAR_PRESETS),
      slider('Opacità', () => look.top.a, (v) => { look.top.a = v; }, 0, 100, '%', 'Anche la fascia con l\'ora e la batteria prende questo colore quando riapri l\'app.'));
    // --- barra bassa ---
    controls.append(el('div', { class: 'sub', text: 'Fascia in basso' }),
      colorPick('Colore', () => look.bot.c, (c) => { look.bot.c = c; }, BAR_PRESETS),
      slider('Opacità', () => look.bot.a, (v) => { look.bot.a = v; }, 0, 100, '%', 'Di serie è trasparente (0%): alzala per far comparire la fascia.'),
      slider('Altezza', () => look.bot.h, (v) => { look.bot.h = v; }, 0, 80, ' px', 'I tre tasti di Android (quadrato, cerchio, freccia) sono del telefono: l\'app può solo colorare la fascia che sta sopra di loro.'));
    controls.append(el('button', { type: 'button', class: 'btn danger small', text: '↺ Torna all\'aspetto di serie', onclick: async () => {
      if (!(await confirmDialog('Tornare allo sfondo, ai colori e alle trasparenze di serie?', { ok: 'Ripristina' }))) return;
      look = JSON.parse(JSON.stringify(LOOK_DEFAULT));
      try { localStorage.removeItem(KEY_IMG); } catch { /* ignora */ }
      apply(); render(); toast('Aspetto di serie ripristinato');
    } }));
  };

  async function choosePhoto() {
    const f = await pickFile('image/*');
    if (!f) { render(); return; }
    try {
      toast('Preparo la foto…');
      const r = await makeBackground(f);
      try { localStorage.setItem(KEY_IMG, r.url); } catch { throw new Error('Non c\'è abbastanza spazio sul telefono per questa foto: provane una più piccola.'); }
      look.bg.type = 'photo'; look.bg.avg = r.avg;
      apply(); render(); toast('Sfondo cambiato');
    } catch (e) { toast(e.message || 'Foto non utilizzabile', 'error'); render(); }
  }

  body.append(el('div', { class: 'hint', text: 'Le modifiche si vedono subito e restano solo su questo telefono (l\'altro telefono ha il suo aspetto).' }), preview, controls);
  apply(false); render();
  return openSheet({ title: '🎨 Aspetto', body });
}
