// theme.js — aspetto dell'app: sfondo (foto d'autunno, foto propria, colore, sfumatura) e colore/opacità
// della barra in alto, del calendario e dei riquadri in basso. Tutto resta solo su questo telefono.
// Questo file non dipende dalla pagina: le funzioni "pure" si provano anche fuori dal browser.

const KEY = 'ae.theme';
const PHOTO_KEY = 'ae.bgphoto';
const META_DEFAULT = '#fbe6cf';

export const BG_MODES = ['photo', 'mine', 'color', 'gradient'];
export const DIRS = { vertical: ['180deg', 'Dall\'alto in basso'], diagonal: ['135deg', 'In diagonale'], horizontal: ['90deg', 'Da sinistra a destra'] };

// zone colorabili: i valori di partenza sono quelli dell'aspetto originale
export const ZONES = {
  top: { label: 'Barra in alto', color: '#fff4e4', opacity: 0.9 },
  cal: { label: 'Calendario', color: '#ffffff', opacity: 0.93 },
  boxes: { label: 'Riquadri in basso (Prossimi eventi, Attività, …)', color: '#ffffff', opacity: 0.93 },
};
export const ZONE_COLORS = [
  ['#fff4e4', 'Crema'], ['#ffffff', 'Bianco'], ['#e3f2ff', 'Azzurro'], ['#e6f4ea', 'Verde chiaro'], ['#fde8ef', 'Rosa'],
  ['#efe7fb', 'Lavanda'], ['#eceff1', 'Grigio chiaro'], ['#1f3a2b', 'Verde bosco'], ['#1f2430', 'Blu notte'], ['#4a1d2b', 'Bordeaux'],
];
export const SOLIDS = [
  ['#b4461c', 'Mattone'], ['#fff4e4', 'Crema'], ['#ffffff', 'Bianco'], ['#dbeafe', 'Azzurro'], ['#d8f3dc', 'Verde chiaro'], ['#fde2e4', 'Rosa'],
  ['#e9d8fd', 'Lavanda'], ['#ffe8a3', 'Giallo'], ['#cfd8dc', 'Grigio'], ['#2d6a4f', 'Verde bosco'], ['#1d3557', 'Blu notte'], ['#212529', 'Nero'],
];
export const GRADIENTS = [
  { id: 'tramonto', label: 'Tramonto', c1: '#ffb36b', c2: '#8e3b8f' },
  { id: 'oceano', label: 'Oceano', c1: '#7fd4f5', c2: '#1d5fa8' },
  { id: 'bosco', label: 'Bosco', c1: '#a8d5a2', c2: '#1f5b3a' },
  { id: 'notte', label: 'Notte', c1: '#3b4a7a', c2: '#12141f' },
  { id: 'lavanda', label: 'Lavanda', c1: '#e6d9ff', c2: '#8e6fd1' },
  { id: 'pesca', label: 'Pesca', c1: '#ffe1cc', c2: '#f28b82' },
  { id: 'menta', label: 'Menta', c1: '#d4f5e9', c2: '#4fb5a0' },
  { id: 'cenere', label: 'Cenere', c1: '#eceff1', c2: '#78909c' },
];

export const DEFAULT_THEME = Object.freeze({
  bg: { mode: 'photo', color: '#b4461c', c1: '#ffb36b', c2: '#8e3b8f', dir: 'vertical', photoLum: 0.5 },
  top: { color: ZONES.top.color, opacity: ZONES.top.opacity },
  cal: { color: ZONES.cal.color, opacity: ZONES.cal.opacity },
  boxes: { color: ZONES.boxes.color, opacity: ZONES.boxes.opacity },
});

// ---------- colori ----------
export const isHex = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
export function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export const lum = (h) => { const [r, g, b] = hexToRgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
export const rgba = (h, a) => { const [r, g, b] = hexToRgb(h); return `rgba(${r},${g},${b},${+a.toFixed(2)})`; };
const col = (v, d) => (isHex(v) ? v.toLowerCase() : d);
const op = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.round(Math.min(1, Math.max(0, +v)) * 100) / 100 : d);

export function normTheme(o) {
  const D = DEFAULT_THEME, src = o && typeof o === 'object' ? o : {};
  const b = src.bg && typeof src.bg === 'object' ? src.bg : {};
  const out = {
    bg: {
      mode: BG_MODES.includes(b.mode) ? b.mode : D.bg.mode,
      color: col(b.color, D.bg.color), c1: col(b.c1, D.bg.c1), c2: col(b.c2, D.bg.c2),
      dir: DIRS[b.dir] ? b.dir : D.bg.dir,
      photoLum: Number.isFinite(+b.photoLum) && b.photoLum !== null ? Math.min(1, Math.max(0, +b.photoLum)) : D.bg.photoLum,
    },
  };
  for (const z of Object.keys(ZONES)) {
    const s = src[z] && typeof src[z] === 'object' ? src[z] : {};
    out[z] = { color: col(s.color, D[z].color), opacity: op(s.opacity, D[z].opacity) };
  }
  return out;
}

export function getTheme(storage) {
  try { return normTheme(JSON.parse((storage || localStorage).getItem(KEY) || '{}')); } catch { return normTheme({}); }
}
export function saveTheme(t, storage) {
  try { (storage || localStorage).setItem(KEY, JSON.stringify(normTheme(t))); return true; } catch { return false; }
}
export function resetTheme(storage) {
  try { (storage || localStorage).removeItem(KEY); (storage || localStorage).removeItem(PHOTO_KEY); } catch { /* ignora */ }
}
export const isDefaultTheme = (t) => JSON.stringify(normTheme(t)) === JSON.stringify(normTheme({}));

// ---------- foto propria ----------
const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
export function getPhoto(storage) {
  try { const p = (storage || localStorage).getItem(PHOTO_KEY); return p && PHOTO_RE.test(p) ? p : ''; } catch { return ''; }
}
export function savePhoto(dataUrl, storage) {
  if (!PHOTO_RE.test(dataUrl)) return false;
  try { (storage || localStorage).setItem(PHOTO_KEY, dataUrl); return true; } catch { return false; }
}
export function clearPhoto(storage) { try { (storage || localStorage).removeItem(PHOTO_KEY); } catch { /* ignora */ } }

async function toBitmap(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* ripiego */ }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Non riesco ad aprire l\'immagine.')); i.src = url; });
  } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
}
// Riduce la foto (lato lungo ~1280 px, JPEG): così pesa poco, si salva sul telefono e i dati nascosti (GPS) spariscono.
export async function importPhoto(file) {
  if (!file || !/^image\//.test(file.type || 'image/')) throw new Error('Scegli un\'immagine.');
  if (file.size > 40 * 1024 * 1024) throw new Error('L\'immagine è troppo grande.');
  const bmp = await toBitmap(file);
  let side = 1280, q = 0.72, url = '', canvas;
  for (let i = 0; i < 6; i++) {
    const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
    canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bmp.width * k)); canvas.height = Math.max(1, Math.round(bmp.height * k));
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    url = canvas.toDataURL('image/jpeg', q);
    if (url.length < 900000) break;
    side = Math.round(side * 0.8); q = Math.max(0.5, q - 0.05);
  }
  // luminosità media: serve a scegliere testo chiaro o scuro quando le schede sono trasparenti
  const s = document.createElement('canvas'); s.width = 16; s.height = 16;
  const sg = s.getContext('2d'); sg.drawImage(bmp, 0, 0, 16, 16);
  let tot = 0; const px = sg.getImageData(0, 0, 16, 16).data;
  for (let i = 0; i < px.length; i += 4) tot += (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
  if (bmp.close) bmp.close();
  if (!PHOTO_RE.test(url)) throw new Error('Non riesco a preparare la foto.');
  return { dataUrl: url, lum: Math.round((tot / 256) * 100) / 100 };
}

// ---------- applicazione ----------
export function bgCss(t, photo) {
  const b = t.bg;
  if (b.mode === 'color') return { value: b.color, html: b.color, lum: lum(b.color) };
  if (b.mode === 'gradient') return { value: `linear-gradient(${DIRS[b.dir][0]}, ${b.c1}, ${b.c2})`, html: b.c1, lum: (lum(b.c1) + lum(b.c2)) / 2 };
  if (b.mode === 'mine' && photo) return { value: `linear-gradient(rgba(255,246,232,.04), rgba(255,246,232,.04)), url("${photo}") center / cover no-repeat`, html: '#444', lum: b.photoLum };
  return null;                                   // foto d'autunno: vale lo stile di base del foglio di stile
}
// vero se, sotto la zona, il fondo (colore della zona mescolato allo sfondo) è scuro: allora il testo diventa chiaro
export function isDarkZone(color, opacity, bgLum) { return lum(color) * opacity + bgLum * (1 - opacity) < 0.42; }

export function applyTheme(t = getTheme(), root = document.documentElement, photo = getPhoto()) {
  t = normTheme(t);
  const bg = bgCss(t, photo);
  if (bg) {
    root.setAttribute('data-bg', t.bg.mode);
    root.style.setProperty('--bg-main', bg.value);
    root.style.setProperty('--html-bg', bg.html);
  } else { root.removeAttribute('data-bg'); root.style.removeProperty('--bg-main'); root.style.removeProperty('--html-bg'); }
  const bgLum = bg ? bg.lum : 0.5;
  const props = { top: '--top-bg', cal: '--cal-bg', boxes: '--box-bg' };
  for (const z of Object.keys(ZONES)) {
    const { color, opacity } = t[z];
    if (color === DEFAULT_THEME[z].color && opacity === DEFAULT_THEME[z].opacity) root.style.removeProperty(props[z]);
    else root.style.setProperty(props[z], rgba(color, opacity));
    if (isDarkZone(color, opacity, bgLum)) root.setAttribute(`data-${z}`, 'dark'); else root.removeAttribute(`data-${z}`);
  }
  try {
    const m = root.ownerDocument && root.ownerDocument.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t.top.color === DEFAULT_THEME.top.color ? META_DEFAULT : t.top.color);
  } catch { /* ignora */ }
  return t;
}
export function initTheme() { try { applyTheme(); } catch { /* l'aspetto originale resta */ } }
