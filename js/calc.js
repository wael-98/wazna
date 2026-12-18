// الحسابات كلها دوال نقية حتى تُختبر وحدها
import { diffDays, addDays } from './util.js';

export const ACT = { 1.2: ['خفيف جدًا', 'جلوس أغلب اليوم بلا تمرين'], 1.375: ['خفيف', 'تمرين 1 إلى 3 أيام'], 1.55: ['متوسط', 'تمرين 3 إلى 5 أيام'], 1.725: ['عالٍ', 'تمرين 6 أو 7 أيام'] };
export const GOALS = {
  cut: { name: 'تنشيف', rates: { 0.15: 'هادئ', 0.2: 'متوسط', 0.25: 'سريع' }, def: 0.2, sign: -1, protein: 2.0 },
  keep: { name: 'محافظة', rates: { 0: 'ثبات' }, def: 0, sign: 0, protein: 1.6 },
  bulk: { name: 'تضخيم', rates: { 0.05: 'هادئ', 0.1: 'متوسط', 0.15: 'سريع' }, def: 0.1, sign: 1, protein: 1.8 },
};
export const KCAL_PER_KG = 7700;

// معادلة Mifflin–St Jeor (1990)
export const bmr = p => 10 * p.kg + 6.25 * p.cm - 5 * p.age + (p.sex === 'm' ? 5 : -161);

export function targets(p, tdee0) {
  const tdee = tdee0 || bmr(p) * p.act, g = GOALS[p.goal];
  const minor = p.age < 18 && g.sign < 0; // تحت 18 سنة لا يُحسب عجز تلقائي
  const rate = minor ? 0 : p.rate ?? g.def;
  const floor = p.sex === 'm' ? 1500 : 1200;
  let kcal = tdee * (1 + g.sign * rate);
  const floored = g.sign < 0 && !minor && kcal < floor;
  if (floored) kcal = Math.min(floor, tdee);
  kcal = Math.round(kcal / 10) * 10;
  // البروتين من وزن مرجعي: الوزن نفسه، وسقفه الوزن المقابل لمؤشر كتلة 27
  const ref = Math.min(p.kg, 27 * (p.cm / 100) ** 2);
  const pr = Math.min(Math.round(ref * g.protein / 5) * 5, Math.round(kcal * 0.4 / 4));
  const f = Math.round(Math.max(ref * 0.6, kcal * 0.27 / 9));
  const c = Math.max(0, Math.round((kcal - pr * 4 - f * 9) / 4));
  return { kcal, p: pr, c, f, tdee: Math.round(tdee), weekly: (kcal - tdee) * 7 / KCAL_PER_KG, floored, minor };
}

export const sum = list => list.reduce((a, e) => ({ k: a.k + (e.k || 0), p: a.p + (e.p || 0), c: a.c + (e.c || 0), f: a.f + (e.f || 0) }), { k: 0, p: 0, c: 0, f: 0 });

// اتجاه الوزن: متوسط أسي يخفف تقلب الماء اليومي ويراعي الأيام الناقصة
export function trend(weights, alpha = 0.15) {
  const out = []; let t = null, prev = null;
  for (const x of [...weights].sort((a, b) => (a.d < b.d ? -1 : 1))) {
    t = t == null ? x.kg : t + (x.kg - t) * (1 - (1 - alpha) ** Math.max(1, diffDays(x.d, prev)));
    prev = x.d; out.push({ d: x.d, kg: x.kg, t });
  }
  return out;
}
function slope(pts) { // كجم في اليوم بالمربعات الصغرى
  const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
  let a = 0, b = 0; for (const [x, y] of pts) { a += (x - mx) * (y - my); b += (x - mx) ** 2; }
  return b ? a / b : 0;
}
// الحرق الفعلي: متوسط الأكل ناقص طاقة تغير الوزن، على آخر 28 يومًا
export function realTdee(days, weights, today) {
  const from = addDays(today, -28);
  const kc = Object.keys(days).filter(k => k >= from && k < today).map(k => sum(days[k]).k).filter(k => k >= 800);
  const ws = weights.filter(w => w.d >= from && w.d <= today).sort((a, b) => (a.d < b.d ? -1 : 1));
  const span = ws.length > 1 ? diffDays(ws.at(-1).d, ws[0].d) : 0;
  const base = { ready: false, have: { days: kc.length, weights: ws.length } };
  if (kc.length < 14 || ws.length < 6 || span < 14) return base;
  const eat = kc.reduce((a, b) => a + b, 0) / kc.length;
  const s = slope(ws.map(w => [diffDays(w.d, ws[0].d), w.kg]));
  const tdee = eat - s * KCAL_PER_KG;
  if (tdee < 1000 || tdee > 6000) return { ...base, odd: true };
  return { ready: true, tdee: Math.round(tdee / 10) * 10, eat: Math.round(eat), weekly: s * 7, days: kc.length };
}

// القوة: معادلة Epley لأعلى تكرار واحد، ولا تُحسب فوق 12 تكرارًا لأن خطأها يكبر
export const e1rm = (w, r) => (w > 0 && r > 0 && r <= 12 ? (r === 1 ? w : w * (1 + r / 30)) : 0);
export const work = ex => ex.sets.filter(s => s.done && !s.warm);
export const volume = wk => wk.ex.reduce((a, x) => a + work(x).reduce((b, s) => b + (s.w || 0) * (s.r || 0), 0), 0);
export const bestE = ex => work(ex).reduce((a, s) => Math.max(a, e1rm(s.w, s.r)), 0);

// أوزان كل جهة من البار
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
export function loadBar(total, bar = 20) {
  let side = (total - bar) / 2; const out = [];
  if (side < 0) return { out, left: side };
  for (const p of PLATES) while (side >= p - 1e-9) { out.push(p); side -= p; }
  return { out, left: Math.round(side * 1000) / 1000 };
}
