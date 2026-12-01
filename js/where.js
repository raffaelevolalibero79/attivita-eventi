// where.js — dove sono adesso, per calcolare le distanze (km) di luoghi ed eventi.
// La posizione resta SOLO su questo telefono: non viene mai inviata al database condiviso né a nessun servizio.
// Si usa il GPS (posizione attuale, aggiornata mentre ti muovi e ogni volta che riapri l'app);
// se il GPS è spento, negato o non ancora pronto si usa la "posizione di casa" delle Impostazioni.
import { haversineKm } from './util.js';

const KEY_ON = 'ae.gpsdist';       // '0' = distanze sempre da casa
const KEY_POS = 'ae.pos';          // ultima posizione nota (serve solo per ordinare subito all'apertura)
const MOVED_KM = 0.1;              // si riordina solo se ti sei spostato di almeno 100 m
const MAX_AGE = 24 * 3600 * 1000;

let getHomeFn = () => null;
let cur = null;                    // { lat, lng, t }
let status = 'idle';               // idle | waiting | ok | denied | unavailable | off
let watchId = null;
let listener = () => {};
let started = false;

const readOn = () => { try { return localStorage.getItem(KEY_ON) !== '0'; } catch { return true; } };
export const gpsEnabled = () => readOn();
export function setGpsEnabled(on) {
  try { localStorage.setItem(KEY_ON, on ? '1' : '0'); } catch { /* ignora */ }
  if (on) { start(); } else { stop(); status = 'off'; listener(); }
}
export const gpsStatus = () => (!readOn() ? 'off' : status);

function loadCached() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY_POS) || 'null');
    if (o && Number.isFinite(o.lat) && Number.isFinite(o.lng) && Date.now() - o.t < MAX_AGE) return o;
  } catch { /* ignora */ }
  return null;
}
function save(p) { try { localStorage.setItem(KEY_POS, JSON.stringify(p)); } catch { /* ignora */ } }

function fix(lat, lng) {
  const moved = !cur || haversineKm(cur, { lat, lng }) >= MOVED_KM;
  const first = status !== 'ok';
  cur = { lat, lng, t: Date.now() };
  status = 'ok';
  save(cur);
  if (moved || first) listener();
}
function onError(e) {
  if (e && e.code === 1) { status = 'denied'; stop(); listener(); }       // permesso negato
  else if (status !== 'ok') { status = 'unavailable'; listener(); }
}
function once() {
  if (!navigator.geolocation || !readOn()) return;
  navigator.geolocation.getCurrentPosition((p) => fix(p.coords.latitude, p.coords.longitude), onError, { enableHighAccuracy: false, timeout: 20000, maximumAge: 20000 });
}
function start() {
  if (!navigator.geolocation || !readOn()) { if (!navigator.geolocation) status = 'unavailable'; return; }
  if (watchId == null) {
    status = cur ? status : 'waiting';
    // posizione "approssimata" (rete/celle): basta per i km e consuma pochissima batteria
    watchId = navigator.geolocation.watchPosition((p) => fix(p.coords.latitude, p.coords.longitude), onError, { enableHighAccuracy: false, timeout: 30000, maximumAge: 60000 });
  }
  once();
}
function stop() { if (watchId != null && navigator.geolocation) { navigator.geolocation.clearWatch(watchId); } watchId = null; }

// avvio: onChange viene chiamato quando la posizione cambia in modo significativo
export function initWhere({ getHome, onChange }) {
  getHomeFn = getHome || (() => null);
  listener = onChange || (() => {});
  if (started) return;
  started = true;
  cur = loadCached();
  if (cur) status = 'ok';
  start();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (watchId == null && readOn() && status !== 'denied') start(); else once(); } });
}

// da dove si misurano le distanze adesso
export function getOrigin() {
  if (readOn() && cur) return { lat: cur.lat, lng: cur.lng, kind: 'gps' };
  const h = getHomeFn();
  return h ? { lat: h.lat, lng: h.lng, kind: 'home', name: h.name } : null;
}
export function distanceKm(item) {
  const o = getOrigin();
  return o && item && Number.isFinite(item.lat) && Number.isFinite(item.lng) ? haversineKm(o, item) : null;
}
export const fmtKm = (km) => `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
export function kmText(km, long = false) {
  const o = getOrigin();
  const from = o && o.kind === 'gps' ? 'da te' : 'da casa';
  return `${fmtKm(km)} ${from}${long ? ' (in linea d\'aria)' : ''}`;
}
export const originLabel = () => { const o = getOrigin(); return o ? (o.kind === 'gps' ? 'te' : 'casa') : 'casa'; };

// confronto per l'ordine dei luoghi: più vicini prima; senza posizione in fondo (per nome)
export function byDistance(a, b) {
  const da = distanceKm(a), db = distanceKm(b);
  if (da != null && db != null) return da - db || a.name.localeCompare(b.name, 'it');
  if (da != null) return -1;
  if (db != null) return 1;
  return a.name.localeCompare(b.name, 'it');
}
