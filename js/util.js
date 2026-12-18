// أدوات عامة: بناء عناصر الصفحة والأرقام والتواريخ والبحث العربي
const SVG = new Set(['svg', 'path', 'rect', 'circle', 'line', 'g', 'text', 'polyline', 'defs', 'linearGradient', 'stop', 'clipPath']);
export function h(tag, props, ...kids) {
  const svg = SVG.has(tag);
  const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') { for (const [p, x] of Object.entries(v)) p.startsWith('--') ? el.style.setProperty(p, x) : (el.style[p] = x); }
    else if (k === 'value' && !svg) el.value = v;
    else if (k === 'checked' || k === 'disabled') el[k] = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k.nodeType ? k : String(k));
  return el;
}

// أرقام: لوحة المفاتيح العربية تكتب ٠١٢ والفاصلة ٫
export function parseNum(s) {
  if (typeof s === 'number') return Number.isFinite(s) ? s : null;
  const t = String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٫,،]/g, '.').replace(/\s/g, '');
  if (!/^\d*\.?\d*$/.test(t) || !/\d/.test(t)) return null;
  return Number(t);
}
const nf = d => new Intl.NumberFormat('en-US', { maximumFractionDigits: d });
const nf0 = nf(0), nf1 = nf(1), nf2 = nf(2);
export const n0 = x => nf0.format(Math.round(x) || 0);
export const n1 = x => nf1.format(x || 0);
export const n2 = x => nf2.format(x || 0);
export const signed = x => { const r = Math.round(x * 10) / 10; return `\u2066${r > 0 ? '+' : r < 0 ? '−' : ''}${n1(Math.abs(r))}\u2069`; }; // عزل الاتجاه حتى تبقى الإشارة يسار الرقم
// تحديد كل النص عند لمس الخانة، إلا إن بدأت الكتابة قبل ذلك حتى لا يضيع أول رقم
export const selAll = e => { const i = e.target, v = i.value; setTimeout(() => { if (i.value === v) i.select(); }, 0); };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// تواريخ: المفتاح هو اليوم المحلي YYYY-MM-DD
export const dkey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const kdate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = kdate(k); d.setDate(d.getDate() + n); return dkey(d); };
export const diffDays = (a, b) => Math.round((kdate(a) - kdate(b)) / 864e5);
const fmt = o => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', o);
const F = { wd: fmt({ weekday: 'long' }), dm: fmt({ day: 'numeric', month: 'long' }), dms: fmt({ day: 'numeric', month: 'short' }) };
export const weekday = k => F.wd.format(kdate(k));
export const dayMonth = k => F.dm.format(kdate(k));
export const dayMonthS = k => F.dms.format(kdate(k));
export function relDay(k, t = dkey()) {
  const d = diffDays(t, k);
  return d === 0 ? 'اليوم' : d === 1 ? 'أمس' : d === -1 ? 'غدًا' : `${weekday(k)} ${dayMonth(k)}`;
}
export function ago(k, t = dkey()) {
  const d = diffDays(t, k);
  return d <= 0 ? 'اليوم' : d === 1 ? 'أمس' : d === 2 ? 'قبل يومين' : d <= 10 ? `قبل ${d} أيام` : d < 60 ? `قبل ${d} يومًا` : dayMonth(k);
}
export function dur(ms) {
  const s = Math.max(0, Math.round(ms / 1000)), H = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0');
  return H ? `${H}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
}
// عدد مع تمييزه: count(3, 'مجموعة', 'مجموعتان', 'مجموعات')
export function count(n, one, two, few, many = one) {
  if (n === 0) return `0 ${few}`; if (n === 1) return `${one}`; if (n === 2) return two;
  const r = n % 100; return `${n0(n)} ${r >= 3 && r <= 10 ? few : many}`;
}

// توحيد الكتابة العربية للبحث
export const norm = s => String(s || '').toLowerCase().normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const words = s => norm(s).split(' ').filter(Boolean).map(w => (w.length > 4 && w.startsWith('ال') ? w.slice(2) : w));
// درجة التطابق بين كلمات العنصر وكلمات البحث، و0 تعني لا تطابق
export function score(ix, q) {
  let t = 0;
  for (const w of q) {
    let b = 0;
    ix.forEach((x, i) => {
      if (x === w) b = Math.max(b, 10 - Math.min(i, 5));
      else if (x.startsWith(w)) b = Math.max(b, 6 - Math.min(i, 3));
      else if (w.length > 2 && x.includes(w)) b = Math.max(b, 1);
    });
    if (!b) return 0;
    t += b;
  }
  return t - ix.length * 0.05;
}
