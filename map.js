// map.js — mappa interattiva con Leaflet + OpenStreetMap (gratuita, senza chiavi, senza carta di credito).
import { CATEGORIES } from './util.js';
import { USE_LOCAL_LIBS } from './config.js';

const LEAFLET_VERSION = '1.9.4';
const SRC = USE_LOCAL_LIBS
  ? { css: 'vendor/leaflet/leaflet.css', js: 'vendor/leaflet/leaflet.js' }
  : { css: `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css`, js: `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js` };

let leafletPromise;
export function loadLeaflet() {
  if (window.L && window.L.map) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = SRC.css;
    document.head.append(css);
    const s = document.createElement('script');
    s.src = SRC.js;
    s.onload = () => (window.L && window.L.map ? resolve(window.L) : reject(new Error('Libreria mappa non valida')));
    s.onerror = () => { leafletPromise = null; reject(new Error('Impossibile caricare la libreria della mappa (serve internet).')); };
    document.head.append(s);
  });
  return leafletPromise;
}

const STATUS_CLASS = { da_valutare: 'st-dv', interessa: 'st-in', non_interessa: 'st-ni', fatto: 'st-fa' };

function pinHtml(cat, status, kind) {
  const c = CATEGORIES[cat] || CATEGORIES.attivita;
  const inner = status === 'interessa' ? '★' : status === 'fatto' ? '✓' : status === 'non_interessa' ? '' : kind === 'event' ? '◷' : '';
  return `<span class="pin ${STATUS_CLASS[status] || 'st-dv'} ${kind === 'event' ? 'ev' : 'pl'}" style="--c:${c.color}">${inner}</span>`;
}

export class MapView {
  constructor(el, { onLongPress, onMarkerClick } = {}) {
    this.el = el;
    this.onLongPress = onLongPress;
    this.onMarkerClick = onMarkerClick;
    this.ready = false;
    this.items = [];
  }

  async init(home) {
    const L = await loadLeaflet();
    this.L = L;
    const start = home ? [home.lat, home.lng] : [45.6, 11.7];
    this.map = L.map(this.el, { zoomControl: true, attributionControl: true, tap: true }).setView(start, home ? 11 : 8);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(this.map);
    this.layer = L.layerGroup().addTo(this.map);
    this.tempLayer = L.layerGroup().addTo(this.map);
    this.meLayer = L.layerGroup().addTo(this.map);
    this.homeLayer = L.layerGroup().addTo(this.map);
    this._setupLongPress();
    this.ready = true;
    if (home) this.setHome(home);
    if (this.items.length) this.setItems(this.items);
    setTimeout(() => this.map.invalidateSize(), 250);
  }

  _setupLongPress() {
    const c = this.map.getContainer();
    let timer = null, start = null, pointers = 0;
    const cancel = () => { clearTimeout(timer); timer = null; };
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointerdown', (e) => {
      pointers++;
      if (pointers > 1 || e.target.closest('.leaflet-marker-icon, .leaflet-control, .leaflet-popup')) return cancel();
      start = { x: e.clientX, y: e.clientY };
      cancel();
      timer = setTimeout(() => {
        timer = null;
        const r = c.getBoundingClientRect();
        const ll = this.map.containerPointToLatLng(this.L.point(start.x - r.left, start.y - r.top));
        try { navigator.vibrate && navigator.vibrate(30); } catch { /* ignora */ }
        if (this.onLongPress) this.onLongPress({ lat: ll.lat, lng: ll.lng });
      }, 650);
    });
    c.addEventListener('pointermove', (e) => { if (timer && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) cancel(); });
    const up = () => { pointers = Math.max(0, pointers - 1); cancel(); };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    this.map.on('zoomstart movestart dragstart', cancel);
  }

  setItems(items) {
    this.items = items;
    if (!this.ready) return;
    const L = this.L;
    this.layer.clearLayers();
    for (const it of items) {
      const icon = L.divIcon({
        className: 'pin-wrap',
        html: pinHtml(it.category, it.status, it.kind),
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
      const z = it.status === 'interessa' ? 1000 : it.status === 'non_interessa' ? -1000 : 0;
      const m = L.marker([it.lat, it.lng], { icon, zIndexOffset: z, title: it.label, keyboard: true, alt: it.label });
      m.on('click', () => this.onMarkerClick && this.onMarkerClick(it));
      m.addTo(this.layer);
    }
  }

  fitItems() {
    if (!this.ready || !this.items.length) return;
    const b = this.L.latLngBounds(this.items.map((i) => [i.lat, i.lng]));
    this.map.fitBounds(b.pad(0.2), { maxZoom: 14 });
  }

  flyTo(lat, lng, zoom) {
    if (!this.ready) return;
    this.map.flyTo([lat, lng], Math.max(zoom || 15, this.map.getZoom()), { duration: 0.8 });
  }

  setTemp(lat, lng) {
    if (!this.ready) return;
    this.tempLayer.clearLayers();
    if (lat == null) return;
    const L = this.L;
    L.marker([lat, lng], { icon: L.divIcon({ className: 'pin-wrap', html: '<span class="pin temp">＋</span>', iconSize: [34, 34], iconAnchor: [17, 17] }) }).addTo(this.tempLayer);
  }

  setHome(home) {
    if (!this.ready) return;
    this.homeLayer.clearLayers();
    if (!home) return;
    const L = this.L;
    L.marker([home.lat, home.lng], { icon: L.divIcon({ className: 'pin-wrap', html: '<span class="pin home">⌂</span>', iconSize: [30, 30], iconAnchor: [15, 15] }), interactive: false, keyboard: false }).addTo(this.homeLayer);
  }

  showMe(lat, lng, acc) {
    if (!this.ready) return;
    const L = this.L;
    this.meLayer.clearLayers();
    L.circle([lat, lng], { radius: Math.min(acc || 30, 500), color: '#1c7ed6', weight: 1, fillOpacity: 0.12 }).addTo(this.meLayer);
    L.circleMarker([lat, lng], { radius: 7, color: '#fff', weight: 2, fillColor: '#1c7ed6', fillOpacity: 1 }).addTo(this.meLayer);
  }

  center() { const c = this.map.getCenter(); return { lat: c.lat, lng: c.lng }; }

  // Modalità "tocca il punto": restituisce la posizione toccata (o null se annullato)
  pick() {
    return new Promise((resolve) => {
      if (!this.ready) return resolve(null);
      const c = this.map.getContainer();
      c.classList.add('picking');
      const done = (v) => { c.classList.remove('picking'); this.map.off('click', onClick); this._cancelPick = null; resolve(v); };
      const onClick = (e) => done({ lat: e.latlng.lat, lng: e.latlng.lng });
      this._cancelPick = () => done(null);
      this.map.on('click', onClick);
    });
  }
  cancelPick() { if (this._cancelPick) this._cancelPick(); }
  invalidate() { if (this.ready) this.map.invalidateSize(); }
}
