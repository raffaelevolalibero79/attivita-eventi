// dom.js — piccoli attrezzi per costruire l'interfaccia SENZA innerHTML (il testo dei dati è sempre solo testo).

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  let value;
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'value') value = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  const add = (kid) => {
    if (kid == null || kid === false) return;
    if (Array.isArray(kid)) kid.forEach(add);
    else el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  };
  kids.forEach(add);
  if (value !== undefined) el.value = value;
  return el;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

// ---------- avvisi ----------
let toastTimer;
export function toast(msg, ms = 2800) {
  let t = document.getElementById('toast');
  if (!t) { t = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// ---------- finestre a scorrimento dal basso ----------
const stack = [];
let sentinel = false;
function root() {
  let r = document.getElementById('sheets');
  if (!r) { r = h('div', { id: 'sheets' }); document.body.append(r); }
  return r;
}

export function openSheet({ title, body, actions, onClose, wide } = {}) {
  const rec = { onClose };
  const close = () => closeSheet(rec);
  const head = h('div', { class: 'sheet-head' },
    h('h2', {}, title || ''),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '✕'));
  const content = h('div', { class: 'sheet-body' }, body);
  const foot = actions && actions.length ? h('div', { class: 'sheet-foot' }, actions) : null;
  rec.node = h('div', { class: 'overlay', onclick: (e) => { if (e.target === rec.node) close(); } },
    h('div', { class: 'sheet' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Finestra' }, head, content, foot));
  rec.content = content;
  stack.push(rec);
  root().append(rec.node);
  document.body.classList.add('noscroll');
  if (!sentinel) { try { history.pushState({ sheet: 1 }, ''); sentinel = true; } catch { /* ignora */ } }
  return { close, el: content, node: rec.node, hide: (v) => { rec.node.style.display = v ? 'none' : ''; } };
}

function closeSheet(rec) {
  const i = stack.indexOf(rec);
  if (i < 0) return;
  stack.splice(i, 1);
  rec.node.remove();
  if (!stack.length) document.body.classList.remove('noscroll');
  if (rec.onClose) { try { rec.onClose(); } catch (e) { console.error(e); } }
}
export const closeAllSheets = () => { while (stack.length) closeSheet(stack[stack.length - 1]); };
export const sheetOpen = () => stack.length > 0;

addEventListener('popstate', () => {
  sentinel = false;
  if (stack.length) {
    closeSheet(stack[stack.length - 1]);
    if (stack.length) { try { history.pushState({ sheet: 1 }, ''); sentinel = true; } catch { /* ignora */ } }
  }
});

export function confirmBox(message, { ok = 'Conferma', danger = false } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    const s = openSheet({
      title: 'Sei sicuro?',
      body: h('p', { class: 'pre' }, message),
      actions: [
        h('button', { class: 'btn', type: 'button', onclick: () => { finish(false); s.close(); } }, 'Annulla'),
        h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), type: 'button', onclick: () => { finish(true); s.close(); } }, ok),
      ],
      onClose: () => finish(false),
    });
  });
}

// ---------- varie ----------
export function downloadFile(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function pickFile(accept, capture) {
  return new Promise((resolve) => {
    const input = h('input', { type: 'file', accept, capture: capture || null, style: { display: 'none' } });
    input.addEventListener('change', () => { resolve(input.files && input.files[0] ? input.files[0] : null); input.remove(); });
    input.addEventListener('cancel', () => { resolve(null); input.remove(); });
    document.body.append(input);
    input.click();
  });
}

export const store_ls = {
  get(key, def) { try { const v = localStorage.getItem(key); return v == null ? def : JSON.parse(v); } catch { return def; } },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* ignora */ } },
  del(key) { try { localStorage.removeItem(key); } catch { /* ignora */ } },
};

export function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}
