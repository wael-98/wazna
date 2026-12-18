// الرسوم: بار اليوم، بار التمرين، خط الوزن، أعمدة السعرات
import { h, n0, n1, dayMonthS, diffDays, addDays, kdate } from './util.js';

const R = (x, y, w, ht, rx, cls, extra) => h('rect', { x, y, width: Math.max(0, w), height: Math.max(0, ht), rx, class: cls, ...extra });

// بار اليوم: كل وجبة قرص. عرض القرص سعراتها، وألوانه نسب البروتين والكارب والدهون
export function dayBar(groups, goal) {
  const W = 350, H = 128, top = 8, ph = 92, mid = top + ph / 2, start = W - 46, end = 8, len = start - end;
  const eaten = groups.reduce((a, g) => a + g.k, 0), scale = len / Math.max(goal, eaten, 1);
  const el = h('svg', { viewBox: `0 0 ${W} ${H}`, class: 'daybar', role: 'img', 'aria-label': `أكلت ${n0(eaten)} من ${n0(goal)} سعرة. ` + groups.map(g => `${g.name} ${n0(g.k)}`).join('، ') });
  el.append(R(W - 34, mid - 5, 40, 10, 2, 'steel'), R(end, mid - 8, len + 4, 16, 4, 'steel'), R(end - 5, mid - 11, 7, 22, 2.5, 'steel2'), R(W - 46, mid - 19, 14, 38, 4, 'steel2'));
  let x = start - 2, lastLabel = W;
  for (const g of groups) {
    const w = g.k * scale; if (w < 1) continue;
    const pw = Math.max(5, w - 2), gEl = h('g', { class: 'plate', style: { '--d': `${(W - x) * 0.6}ms` } });
    const parts = [['p', g.p * 4], ['c', g.c * 4], ['f', g.f * 9]].filter(q => q[1] > 0), tot = parts.reduce((a, q) => a + q[1], 0);
    const px = x - pw;
    if (!tot) gEl.append(R(px, top, pw, ph, 4, 'mnone'));
    let y = top;
    parts.forEach(([m, v], i) => { const hh = v / tot * (ph - 2 * (parts.length - 1)); gEl.append(R(px, y, pw, hh, Math.min(4, pw / 2, hh / 2), 'm' + m)); y += hh + 2; });
    el.append(gEl);
    const c = px + pw / 2;
    if (pw > 26 && lastLabel - c > 36) { el.append(h('text', { x: c, y: H - 10, class: 'lbl', 'text-anchor': 'middle' }, g.name)); lastLabel = c; }
    x -= w;
  }
  if (eaten > goal) { const gx = start - goal * scale; el.append(h('line', { x1: gx, x2: gx, y1: 0, y2: top + ph + 8, class: 'goalline' })); if (lastLabel - gx > 34 || lastLabel === W) el.append(h('text', { x: Math.max(16, gx), y: H - 10, class: 'lbl', 'text-anchor': 'middle' }, 'الهدف')); }
  return el;
}

// أوزان البار بألوان الأقراص الأولمبية
const PS = { 25: [100, 17, 'w25'], 20: [100, 15, 'w20'], 15: [88, 14, 'w15'], 10: [74, 13, 'w10'], 5: [54, 11, 'w5'], 2.5: [42, 9, 'w2'], 1.25: [34, 8, 'w1'] };
export function barPlates(list) {
  const W = 300, mid = 54, el = h('svg', { viewBox: `0 0 ${W} 108`, class: 'daybar', role: 'img', 'aria-label': 'كل جهة: ' + (list.join(' و') || 'بدون أقراص') });
  el.append(R(W - 60, mid - 5, 64, 10, 2, 'steel'), R(10, mid - 8, W - 66, 16, 4, 'steel'), R(W - 70, mid - 18, 13, 36, 4, 'steel2'));
  let x = W - 73; for (const p of list) { const [ht, w, c] = PS[p]; x -= w; el.append(R(x, mid - ht / 2, w, ht, 3.5, c)); x -= 2; }
  return el;
}

function tip(svg, W, pts, show) { // لمس أو تمرير على الرسم يعرض أقرب نقطة
  const box = h('div', { class: 'ctip', hidden: true }), wrap = h('div', { class: 'chart' }, svg, box);
  const cross = h('line', { class: 'cross', y1: 8, y2: 150, x1: -9, x2: -9 }); svg.append(cross);
  const move = e => {
    const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
    const p = pts.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
    cross.setAttribute('x1', p.x); cross.setAttribute('x2', p.x); box.hidden = false; box.replaceChildren(...[show(p)].flat());
    box.style.left = Math.min(r.width - 66, Math.max(66, p.x / W * r.width)) + 'px';
  };
  svg.addEventListener('pointerdown', move); svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerleave', () => { box.hidden = true; cross.setAttribute('x1', -9); cross.setAttribute('x2', -9); });
  return wrap;
}
const ticks = (a, b, n = 4) => { const raw = (b - a) / n || 1, m = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].map(k => k * m).find(k => k >= raw), o = []; for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) o.push(+v.toFixed(4)); return o; };

// خط زمني من اليسار (الأقدم) إلى اليمين (الأحدث)، فالصعود زيادة كما في الرسوم الدراسية. pts: [{d, v, t?}]
export function lineChart(pts, { unit, goal, from, to, name }) {
  const W = 340, H = 176, L = 8, Rr = W - 40, T = 12, B = 148;
  const vs = pts.flatMap(p => [p.v, p.t ?? p.v]); let lo = Math.min(...vs), hi = Math.max(...vs);
  const pad = Math.max((hi - lo) * 0.18, hi * 0.008, 0.5); lo = Math.max(0, lo - pad); hi += pad;
  const span = Math.max(1, diffDays(to, from)), X = d => L + 4 + diffDays(d, from) / span * (Rr - L - 8), Y = v => B - (v - lo) / (hi - lo) * (B - T);
  const svg = h('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${name}: من ${n1(pts[0].v)} إلى ${n1(pts.at(-1).v)} ${unit}` });
  for (const v of ticks(lo, hi)) svg.append(h('line', { x1: L, x2: Rr + 4, y1: Y(v), y2: Y(v), class: 'grid' }), h('text', { x: Rr + 10, y: Y(v) + 4, class: 'ax', style: { direction: 'ltr' }, 'text-anchor': 'start' }, n1(v)));
  svg.append(h('text', { x: Rr, y: H - 8, class: 'ax', 'text-anchor': 'start' }, dayMonthS(to)), h('text', { x: L, y: H - 8, class: 'ax', 'text-anchor': 'end' }, dayMonthS(from)));
  const q = pts.map(p => ({ ...p, x: X(p.d), y: Y(p.v), ty: Y(p.t ?? p.v) }));
  const hasT = pts.some(p => p.t != null);
  if (hasT && q.length <= 120) for (const p of q) svg.append(h('circle', { cx: p.x, cy: p.y, r: 2.6, class: 'raw' }));
  svg.append(h('polyline', { points: q.map(p => `${p.x.toFixed(1)},${(hasT ? p.ty : p.y).toFixed(1)}`).join(' '), class: 'ln' }));
  if (!hasT && q.length <= 30) for (const p of q) svg.append(h('circle', { cx: p.x, cy: p.y, r: 3, class: 'dotl' }));
  const z = q.at(-1); svg.append(h('circle', { cx: z.x, cy: hasT ? z.ty : z.y, r: 5, class: 'end' }));
  return tip(svg, W, q, p => [h('b', {}, `${n1(p.v)} ${unit}`), h('small', {}, dayMonthS(p.d) + (p.t != null ? ` · الاتجاه ${n1(p.t)}` : ''))]);
}

// أعمدة السعرات اليومية مع خط الهدف
export function kcalBars(list, goal) {
  const W = 340, L = 6, Rr = W - 44, T = 12, B = 148, H = 176, hi = Math.max(goal * 1.15, ...list.map(x => x.k)) * 1.04, step = (Rr - L) / list.length, bw = Math.min(24, step - 2);
  const Y = v => B - v / hi * (B - T), svg = h('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `السعرات في آخر ${list.length} يومًا، والهدف ${n0(goal)}` });
  svg.append(h('line', { x1: L, x2: Rr + 4, y1: B, y2: B, class: 'grid' }));
  const q = list.map((p, i) => ({ ...p, x: L + step * (i + .5) }));
  for (const p of q) if (p.k) { const y = Y(p.k), r = Math.min(4, bw / 2), a = p.x - bw / 2, b = p.x + bw / 2; svg.append(h('path', { d: `M${a} ${B}V${y + r}Q${a} ${y} ${a + r} ${y}H${b - r}Q${b} ${y} ${b} ${y + r}V${B}Z`, class: 'bar' })); }
  svg.append(h('line', { x1: L, x2: Rr + 4, y1: Y(goal), y2: Y(goal), class: 'goalline' }), h('text', { x: Rr + 9, y: Y(goal) + 4, class: 'ax strong', style: { direction: 'ltr' } }, n0(goal)));
  svg.append(h('text', { x: Rr, y: H - 8, class: 'ax', 'text-anchor': 'start' }, dayMonthS(list.at(-1).d)), h('text', { x: L, y: H - 8, class: 'ax', 'text-anchor': 'end' }, dayMonthS(list[0].d)));
  return tip(svg, W, q, p => [h('b', {}, p.k ? `${n0(p.k)} سعرة` : 'بلا تسجيل'), h('small', {}, dayMonthS(p.d))]);
}

// أعمدة أفقية: عدد المجموعات لكل عضلة
export const rows = (list, unit) => { const m = Math.max(...list.map(x => x[1]), 1); return h('div', { class: 'hbars' }, list.map(([n, v]) => h('div', {}, h('span', {}, n), h('i', {}, h('b', { style: { width: v / m * 100 + '%' } })), h('em', { 'aria-label': `${v} ${unit}` }, n0(v))))); };
export const lastDays = (to, n) => Array.from({ length: n }, (_, i) => addDays(to, i - n + 1));
export const weekStart = k => addDays(k, -kdate(k).getDay()); // الأحد أول الأسبوع
