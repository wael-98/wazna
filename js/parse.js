// يقرأ جملة مثل «100 جرام دجاج 150 رز» ويحوّلها إلى أصناف بأوزانها
import { words, score } from './util.js';

const GRAM = /^(جرام|جرامات|قرام|قرامات|غرام|غرامات|جم|غم|قم|غ|ج|g|gm|gr|gram|grams)$/i, KILO = /^(كيلو|كيلوجرام|كيلوغرام|كجم|كغ|kg)$/i;
const UNIT = /^(كوب|كاس|ملعقة|ملعقه|ملاعق|حبة|حبه|حبات|علبة|علبه|علب|شريحة|شريحه|شرائح|رغيف|طبق)$/;
const digits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));

// يعيد [{ n, gram, unit, name }]: n الرقم، وgram أن الوزن مكتوب صراحة، وunit وحدة مثل «كوب»
export function parseLine(text) {
  const out = [];
  const t = digits(String(text || '')).replace(/(\d)[٫,،](?=\d)/g, '$1.')
    .replace(/(^|\s)و?(نصف|نص|ربع)\s+كيلو(?=\s|$)/g, (m, a, x) => `${a}${x === 'ربع' ? 250 : 500} جرام`)
    .replace(/(^|[،,؛;+\n]\s*)(كيلو|كوب|ملعقة|ملعقه|حبة|حبه|علبة|علبه|شريحة|شريحه|رغيف|طبق)(?=\s)/g, (m, a, u) => `${a}1 ${u}`);
  for (const part of t.split(/[،,؛;+\n]+/)) {
    // الرقم الذي تليه علامة % جزء من اسم الصنف
    const tk = part.replace(/(^|\s)و(?=\s*\d)/g, '$1 ').replace(/(\d+(?:\.\d+)?)(?![\d.]*\s*%)/g, ' $1 ').split(/\s+/).filter(x => x && !/^(و|مع|من|الـ)$/.test(x));
    if (!tk.length) continue;
    const isN = x => /^\d+(\.\d+)?$/.test(x), numFirst = isN(tk[0]);
    let cur = null; const fresh = () => ({ n: null, gram: false, unit: '', name: [] });
    const push = () => { if (cur && (cur.n != null || cur.name.length)) out.push({ ...cur, name: cur.name.join(' ') }); cur = null; };
    for (const x of tk) {
      if (isN(x)) { if (numFirst) push(); cur ||= fresh(); if (cur.n != null) { push(); cur = fresh(); } cur.n = +x; continue; }
      if (!numFirst && cur?.n != null && !GRAM.test(x) && !KILO.test(x)) push();
      cur ||= fresh();
      if (cur.n != null && GRAM.test(x)) cur.gram = true;
      else if (cur.n != null && !cur.gram && KILO.test(x)) { cur.n *= 1000; cur.gram = true; }
      else if (cur.n != null && !cur.unit && !cur.name.length && UNIT.test(x)) cur.unit = x;
      else cur.name.push(x);
    }
    push();
  }
  return out;
}

// الكلمة العامة تعني صنفًا مطبوخًا شائعًا، حتى لا تصير «دجاج» دجاجًا بالجلد
const COMMON = {
  u171477: ['دجاج', 'صدر', 'صدور', 'صدر دجاج', 'صدور دجاج', 'دجاج مشوي', 'دجاج مسلوق', 'دجاج مطبوخ', 'فراخ'], u171077: ['دجاج نيء', 'دجاج ني', 'صدر دجاج ني'],
  u168878: ['رز', 'أرز', 'رز أبيض', 'أرز أبيض', 'رز مطبوخ', 'رز بسمتي', 'رز مسلوق'], u168877: ['رز نيء', 'رز ني', 'أرز نيء', 'رز ناشف'], u169704: ['رز بني', 'رز أسمر'],
  u173424: ['بيض', 'بيضة', 'بيضات'], u172183: ['بياض', 'بياض بيض'], u174031: ['لحم', 'لحم مفروم', 'لحم بقري', 'لحمة'], u172510: ['لحم غنم'], u171963: ['سمك'], u175180: ['روبيان', 'جمبري'],
  u173709: ['تونة', 'تونا'], u169737: ['مكرونة', 'معكرونة', 'باستا'], u169705: ['شوفان'], u170440: ['بطاطس', 'بطاطا', 'بطاط'], u168483: ['بطاطا حلوة', 'بطاطس حلوة'], u174915: ['خبز', 'خبز أبيض', 'خبز عربي'], u174916: ['خبز أسمر', 'خبز بر'], u172688: ['توست'],
  u171265: ['حليب'], u172225: ['لبن'], u171284: ['زبادي', 'روب'], u170887: ['زبادي لايت'], u168191: ['تمر'], u173180: ['بروتين', 'واي', 'واي بروتين'], u171413: ['زيت'], u173753: ['فول'], u172421: ['عدس'],
};
const key = s => words(s).join(' ');
const ALIAS = new Map(Object.entries(COMMON).flatMap(([id, l]) => l.map(x => [key(x), id])));

// أفضل صنف للاسم المكتوب. partial يعني أن بعض الكلمات لم تطابق
export function matchFood(name, foods, indexOf = f => words(`${f.n} ${f.a || ''} ${f.en || ''}`)) {
  const find = w => {
    const k = w.join(' '); if (!k) return null;
    return foods.find(f => key(f.n) === k) || foods.find(f => f.id === ALIAS.get(k))
      || foods.map(f => [score(indexOf(f), w), f]).filter(x => x[0]).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
  };
  let w = words(name), cut = false;
  while (w.length) {
    const f = find(w) || find(w.map(x => x.replace(/^و(?=.{2,})/, ''))) || find(w.map(x => x.replace(/ات$/, '')));
    if (f) return { f, partial: cut };
    w = w.slice(0, -1); cut = true;
  }
  return { f: null, partial: false };
}

// الوزن بالجرام. رقم صغير بلا كلمة «جرام» لصنف يُعدّ بالحبة يُحسب حبات، مثل «3 بيض»
export function gramsOf({ n, gram, unit }, f) {
  if (n == null) return { g: 100 };
  if (gram || !f) return { g: n };
  const u = f.u || [];
  if (unit) { const s = unit.slice(0, 3), x = u.find(y => y[0].startsWith(s)) || (/^حب/.test(unit) && u.find(y => !/كوب|ملعق|طبق/.test(y[0]))); return x ? { g: n * x[1], note: `${n} × ${x[0]}` } : { g: 0 }; }
  const x = u[0]; return n <= 10 && Number.isInteger(n) && x && !/كوب|ملعق|طبق|نصف/.test(x[0]) ? { g: n * x[1], note: `${n} × ${x[0]}` } : { g: n };
}
