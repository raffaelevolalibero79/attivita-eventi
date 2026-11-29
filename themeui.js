// themeui.js — la parte "Aspetto" delle Impostazioni: sfondo, colori e trasparenze.
import { el, toast, confirmDialog, pickFile, clear } from './ui.js';
import {
  ZONES, ZONE_COLORS, SOLIDS, GRADIENTS, DIRS, getTheme, saveTheme, resetTheme, isDefaultTheme, applyTheme,
  getPhoto, savePhoto, importPhoto,
} from './theme.js';

const pct = (v) => `${Math.round(v * 100)}%`;
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

export function buildAppearanceBox() {
  const inner = el('div', { class: 'theme-box' });
  const box = el('details', { class: 'fold', id: 'themeBox' }, el('summary', { text: '🎨 Aspetto dell\'app (sfondo, colori, trasparenze)' }), inner);
  let t = getTheme();
  const commit = () => { saveTheme(t); applyTheme(t); };

  const swatch = (hex, name, pressed, onClick) => el('button', {
    type: 'button', class: 'sw', title: name, 'aria-label': `Colore ${name}`, 'aria-pressed': String(pressed),
    style: { background: hex }, onclick: onClick,
  });
  const picker = (value, label, onInput, onDone) => {
    const i = el('input', { type: 'color', class: 'theme-color', 'aria-label': label });
    i.value = value;
    i.addEventListener('input', () => onInput(i.value));
    i.addEventListener('change', () => onDone(i.value));
    return i;
  };

  const bgPanel = () => {
    const m = t.bg.mode, out = el('div', { class: 'field' });
    if (m === 'photo') out.append(el('div', { class: 'hint', text: 'È la foto del bosco d\'autunno con cui l\'app è nata.' }));
    if (m === 'mine') {
      const ph = getPhoto();
      if (ph) out.append(el('img', { class: 'theme-prev', src: ph, alt: 'La tua foto di sfondo' }));
      out.append(
        el('div', { class: 'hint', text: 'La foto viene ridotta e salvata solo su questo telefono (non va nel database e non viene inviata a nessuno). Sull\'altro telefono puoi sceglierne un\'altra.' }),
        el('button', { type: 'button', class: 'btn small', text: ph ? '📷 Cambia foto' : '📷 Scegli una foto dalla galleria', onclick: () => choosePhoto() }));
    }
    if (m === 'color') {
      out.append(el('div', { class: 'lbl', text: 'Colore pieno' }),
        el('div', { class: 'seg' }, SOLIDS.map(([h, n]) => swatch(h, n, same(h, t.bg.color), () => { t.bg.color = h; commit(); render(); })),
          picker(t.bg.color, 'Colore a scelta dello sfondo', (v) => { t.bg.color = v; commit(); }, () => render())));
    }
    if (m === 'gradient') {
      out.append(el('div', { class: 'lbl', text: 'Sfumature pronte' }),
        el('div', { class: 'seg' }, GRADIENTS.map((g) => el('button', {
          type: 'button', class: 'sw sw-grad', 'aria-label': `Sfumatura ${g.label}`, 'aria-pressed': String(same(g.c1, t.bg.c1) && same(g.c2, t.bg.c2)),
          style: { background: `linear-gradient(135deg, ${g.c1}, ${g.c2})` }, text: g.label,
          onclick: () => { t.bg.c1 = g.c1; t.bg.c2 = g.c2; commit(); render(); },
        }))),
        el('div', { class: 'lbl', text: 'Oppure scegli tu i due colori' }),
        el('div', { class: 'seg' },
          picker(t.bg.c1, 'Primo colore della sfumatura', (v) => { t.bg.c1 = v; commit(); }, () => render()),
          picker(t.bg.c2, 'Secondo colore della sfumatura', (v) => { t.bg.c2 = v; commit(); }, () => render())));
      const dir = el('select', { 'aria-label': 'Direzione della sfumatura' }, Object.entries(DIRS).map(([k, [, n]]) => el('option', { value: k, text: n })));
      dir.value = t.bg.dir;
      dir.addEventListener('change', () => { t.bg.dir = dir.value; commit(); });
      out.append(dir);
    }
    return out;
  };

  async function choosePhoto() {
    const f = await pickFile('image/*');
    if (!f) return;                                  // niente scelta: resta lo sfondo di prima
    try {
      const { dataUrl, lum } = await importPhoto(f);
      if (!savePhoto(dataUrl)) return toast('Non c\'è abbastanza spazio sul telefono per salvare la foto. Prova con un\'altra più piccola.', 'error');
      t.bg.mode = 'mine'; t.bg.photoLum = lum; commit(); render(); toast('Sfondo cambiato');
    } catch (e) { toast(e.message || 'Non riesco a usare questa foto.', 'error'); }
  }

  const zoneBox = (z) => {
    const cfg = ZONES[z];
    const val = el('span', { class: 'hint', text: `Opacità: ${pct(t[z].opacity)}` });
    const rng = el('input', { type: 'range', class: 'theme-range', min: '0', max: '100', step: '1', 'aria-label': `Opacità ${cfg.label}` });
    rng.value = String(Math.round(t[z].opacity * 100));
    rng.addEventListener('input', () => { t[z].opacity = +rng.value / 100; val.textContent = `Opacità: ${pct(t[z].opacity)}`; commit(); });
    return el('div', { class: 'zone', dataset: { zone: z } },
      el('div', { class: 'lbl', text: cfg.label }),
      el('div', { class: 'seg' },
        ZONE_COLORS.map(([h, n]) => swatch(h, n, same(h, t[z].color), () => { t[z].color = h; commit(); render(); })),
        picker(t[z].color, `Colore a scelta: ${cfg.label}`, (v) => { t[z].color = v; commit(); }, () => render())),
      el('div', { class: 'seg', style: { alignItems: 'center' } }, val),
      rng,
      el('div', { class: 'hint', text: '100% = pieno, senza vedere lo sfondo · 0% = trasparente.' }));
  };

  function render() {
    clear(inner);
    const tab = (mode, label) => el('button', {
      type: 'button', class: 'chip', text: label, 'aria-pressed': String(t.bg.mode === mode),
      onclick: () => {
        if (mode === 'mine' && !getPhoto()) return choosePhoto();       // la prima volta si sceglie subito la foto
        t.bg.mode = mode; commit(); render();
      },
    });
    inner.append(
      el('div', { class: 'hint', text: 'Le scelte valgono solo su questo telefono e si vedono subito. Per tornare com\'era basta "Ripristina l\'aspetto originale".' }),
      el('div', { class: 'field' },
        el('div', { class: 'lbl', text: 'Sfondo' }),
        el('div', { class: 'seg' }, tab('photo', 'Foto d\'autunno'), tab('mine', 'La mia foto'), tab('color', 'Colore pieno'), tab('gradient', 'Sfumatura')),
        bgPanel()),
      zoneBox('top'), zoneBox('cal'), zoneBox('boxes'),
      el('button', { type: 'button', class: 'btn small danger', text: 'Ripristina l\'aspetto originale', onclick: async () => {
        if (isDefaultTheme(t) && !getPhoto()) return toast('L\'aspetto è già quello originale.');
        if (!(await confirmDialog('Torni allo sfondo d\'autunno e ai colori di partenza? La foto che avevi scelto viene tolta da questo telefono.', { ok: 'Ripristina', danger: true }))) return;
        resetTheme(); t = getTheme(); applyTheme(t); render(); toast('Aspetto originale ripristinato');
      } }));
  }
  render();
  return box;
}
