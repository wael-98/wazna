// عناصر الواجهة المشتركة: أيقونات وأزرار وأوراق وتنبيهات
import { selAll, h } from './util.js';
const P = {
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5', search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16.2 16.2L20.5 20.5',
  right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7', up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7', more: 'M5 11.4a.6 .6 0 1 0 0 1.2a.6 .6 0 0 0 0-1.2M12 11.4a.6 .6 0 1 0 0 1.2a.6 .6 0 0 0 0-1.2M19 11.4a.6 .6 0 1 0 0 1.2a.6 .6 0 0 0 0-1.2',
  code: 'M4 6v12M7.5 6v12M11 6v12M13.5 6v12M17 6v12M20 6v12', today: 'M4 6.5h16v13H4zM4 10.5h16M8.5 4v4M15.5 4v4', bar: 'M2 12h20M6 8v8M9 5v14M15 5v14M18 8v8',
  chart: 'M4 4v16h16M8 15l3.5-4 3 2.5L20 8', user: 'M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8M4.5 20c1-3.6 4-5 7.5-5s6.5 1.4 7.5 5', trash: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13', timer: 'M12 6.5a7 7 0 1 0 0 14a7 7 0 0 0 0-14M12 10v3.8M9.5 3.5h5',
  water: 'M12 3.5c3.5 4.3 5.8 7.3 5.8 10.6a5.8 5.8 0 0 1-11.6 0C6.2 10.800 8.500 7.800 12 3.500z', bag: 'M5.500 8.500h13l1 11.500h-15zM8.500 8.500V7.500a3.500 3.500 0 0 1 7 0v1',
  edit: 'M5 19l.8-3.6L16 5.2l2.8 2.8L8.6 18.2z', copy: 'M9 9h10v11H9zM15 9V4.5H5V15h4', save: 'M6.5 4.5h11V20L12 16l-5.5 4z', share: 'M12 15V4M8 7.5L12 3.5l4 4M6.5 11H5v9h14v-9h-1.5', file: 'M12 4v11M8 11l4 4 4-4M5 19.5h14', scale: 'M4.5 5h15v14.5h-15zM8.5 11a3.5 3.5 0 0 1 7 0zM12 11l1.5-2', play: 'M8 5.5v13l10.5-6.5z', swap: 'M7 4v15M3.5 15.5L7 19l3.5-3.5M17 20V5M13.5 8.5L17 5l3.5 3.5', bolt: 'M13 3L5.5 13.5H11L10 21l8-11h-5.5z', meal: 'M7 4v7M4.5 4v4.5a2.5 2.5 0 0 0 5 0V4M7 11v9M17 4c-2.2 1-3 3.5-3 7h3zM17 11v9',
};
export const icon = (n, s = 22) => h('svg', { viewBox: '0 0 24 24', width: s, height: s, class: 'ic', 'aria-hidden': 'true' }, h('path', { d: P[n] }));
export const btn = (cls, label, on, ic) => h('button', { class: 'btn ' + cls, type: 'button', onclick: on }, ic && icon(ic, 20), label);
export const ibtn = (ic, label, on, cls = '') => h('button', { class: 'ib ' + cls, type: 'button', 'aria-label': label, onclick: on }, icon(ic));
export function seg(opts, val, on, label) {
  const el = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label });
  for (const [k, t] of opts) el.append(h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === val), onclick: e => { for (const b of el.children) b.setAttribute('aria-checked', 'false'); e.currentTarget.setAttribute('aria-checked', 'true'); on(k); } }, t));
  return el;
}
export function chips(opts, val, on, label) { const el = seg(opts, val, on, label); el.className = 'chips'; return el; }
export function field(label, value, o = {}) {
  const inp = h('input', { type: 'text', inputmode: o.text ? 'text' : 'decimal', value: value ?? '', placeholder: o.ph, maxlength: o.max || (o.text ? 80 : 7), autocomplete: 'off', enterkeyhint: 'done', oninput: o.on, onkeydown: e => e.key === 'Enter' && e.target.blur(), onfocus: o.text ? null : selAll });
  const el = h('label', { class: 'field' }, h('span', {}, label), h('span', { class: 'fi' }, inp, o.unit && h('i', {}, o.unit)));
  el.inp = inp; return el;
}

const stack = [];
const app = () => document.getElementById('app');
// ورقة سفلية أو شاشة كاملة. build تُستدعى عند كل render
export function sheet({ title, full, cls = '', onclose, build, actions }) {
  const body = h('div', { class: 'sbody' }), foot = h('div', { class: 'sfoot' });
  const before = document.activeElement, t = h('h2', {}, title);
  const el = h('section', { class: `sheet ${full ? 'full' : ''} ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: '-1' },
    h('header', { class: 'shead' }, t, h('div', { class: 'sact' }, actions, ibtn('x', 'إغلاق', () => api.close()))), body, foot);
  const wrap = h('div', { class: 'wrap', onclick: e => e.target === wrap && api.close() }, el);
  const api = {
    el, body, foot,
    buttons: (...b) => foot.append(...b.filter(Boolean)), // append وحدها تكتب false نصًّا
    title: x => { t.textContent = x; },
    render() { body.replaceChildren(); foot.replaceChildren(); build(api); },
    close() {
      const i = stack.indexOf(api); if (i < 0) return;
      stack.splice(i, 1); wrap.classList.add('out'); wrap.inert = true; setTimeout(() => wrap.remove(), 200);
      if (stack.length) stack.at(-1).el.parentNode.inert = false;
      else { document.documentElement.classList.remove('lock'); app().inert = false; }
      if (before?.isConnected) before.focus?.({ preventScroll: true });
      onclose?.();
    },
  };
  if (stack.length) stack.at(-1).el.parentNode.inert = true;
  stack.push(api); document.documentElement.classList.add('lock'); app().inert = true;
  document.body.append(wrap); api.render(); el.focus({ preventScroll: true });
  return api;
}
export const closeAll = () => { while (stack.length) stack.at(-1).close(); };

export const menu = (title, items) => sheet({ title, build: s => s.body.append(h('div', { class: 'menu' }, items.filter(Boolean).map(i => h('button', { type: 'button', class: i.bad ? 'bad' : '', onclick: () => { s.close(); i.on(); } }, icon(i.ic), h('span', {}, i.t, i.sub && h('small', {}, i.sub)))))) });
export const confirm = (title, text, yes, bad) => new Promise(ok => {
  let v = false;
  sheet({ title, onclose: () => ok(v), build: s => { s.body.append(h('p', { class: 'txt' }, text)); s.foot.append(btn('ghost', 'رجوع', () => s.close()), btn(bad ? 'danger' : 'pri', yes, () => { v = true; s.close(); })); } });
});
let tt;
export function toast(text, o = {}) {
  document.querySelector('.toast')?.remove(); clearTimeout(tt);
  const el = h('div', { class: 'toast' + (o.bad ? ' bad' : ''), role: 'status' }, h('span', {}, text), o.act && h('button', { type: 'button', onclick: () => { el.remove(); o.on(); } }, o.act));
  document.body.append(el); tt = setTimeout(() => el.remove(), o.act ? 6000 : 2600);
}
export function initUi() {
  addEventListener('keydown', e => e.key === 'Escape' && stack.at(-1)?.close());
  const vv = window.visualViewport; if (!vv) return; // ارتفاع لوحة المفاتيح في iOS
  const f = () => document.documentElement.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px');
  vv.addEventListener('resize', f); vv.addEventListener('scroll', f);
}
