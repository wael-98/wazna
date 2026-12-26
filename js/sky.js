// السماء والجبال والصقر في رؤوس الشاشات، ومسار التحدي
import { h } from './util.js';
import { falcon, cliffs, FEATHERS, TAIL } from './falcon.js';

const svg = s => { const t = document.createElement('template'); t.innerHTML = s; return t.content.firstElementChild; };
const RIDGE = {
  big: [58, [[-20, 74, 26], [92, 184, 40], [214, 300, 20], [318, 410, 26]], [[-12, 116, 30], [150, 262, 18], [276, 410, 28]]],
  low: [40, [[-14, 90, 24], [120, 214, 16], [240, 330, 30]], [[30, 170, 18], [286, 410, 24]]],
};
export const ridge = (k = 'big') => { const [H, far, near] = RIDGE[k]; return svg(`<svg class="ridge" height="${H}" viewBox="0 0 390 ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${cliffs(H - 18 + (k === 'low' ? 10 : 0), far)}${cliffs(H, near, true)}</svg>`); };

// الصقر الخارج عن الشاشة يتوقف، حتى لا يأخذ من البطارية
const io = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle('off', !e.isIntersecting))), watch = el => { io.observe(el); return el; };
const parts = (v, n) => (v > 0 ? Math.min(n, Math.max(1, Math.round(v * n))) : 0);
let last = {};
// kcal وprot نسبتان من الهدف. key يمنع حركة الريش عند فتح يوم آخر
export function bird(kcal = 1, prot = 1, key, label) {
  const open = parts(kcal, FEATHERS), tail = parts(prot, TAIL), same = key && last.key === key;
  const art = falcon({ x: 195, y: 62, open, tail, from: same ? last.open : open, tailFrom: same ? last.tail : tail });
  const up = same && (open > last.open || tail > last.tail); if (key) last = { key, open, tail };
  return watch(svg(`<svg class="bird${up ? ' up' : ''}" viewBox="0 0 390 168" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${art}</svg>`));
}
export const pageTop = title => h('header', { class: 'top sky' }, ridge('low'), bird(), h('h1', {}, title));

// الصقر يرتفع من الجبل يومًا بعد يوم حتى آخر التحدي
export function flight(now, d) {
  now = Math.min(d, Math.max(1, now));
  const X = k => 352 - 306 * (k - 1) / (d - 1), Y = k => 118 - 78 * ((k - 1) / (d - 1)) ** .8;
  const path = (a, b) => Array.from({ length: 25 }, (_, i) => { const k = a + (b - a) * i / 24; return `${i ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(k).toFixed(1)}`; }).join('');
  const far = k => Math.abs(X(now) - X(k)) > 62, days = [1, far(1) && far(d) && now, d].filter(Boolean);
  return watch(h('span', { class: 'fly sky' }, svg(`<svg viewBox="0 0 390 148" aria-hidden="true">${cliffs(148, [[-10, 84, 22], [108, 206, 14], [310, 410, 26]])}${now < d ? `<path d="${path(now, d)}" class="togo"/>` : ''}${now > 1 ? `<path d="${path(1, now)}" class="gone"/>` : ''}<circle cx="${X(1)}" cy="${Y(1)}" r="5" class="dot1"/><circle cx="${X(d)}" cy="${Y(d)}" r="7" class="dot2"/>${falcon({ x: Math.min(328, Math.max(60, X(now))), y: Y(now) - 10, s: .3 })}</svg>`),
    h('span', { class: 'fdays' }, days.map(k => h('small', { style: { right: (390 - X(k)) / 3.9 + '%' } }, `يوم ${k}`)))));
}
