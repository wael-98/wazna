// حاسبة الوجبة بالجرام: يكتب المستخدم الأوزان والأصناف فيظهر المجموع، ثم يضيفها إلى يومه
import { h, selAll, n0, n1, parseNum, words, score, uid } from './util.js';
import { S, MEALS, save, totals } from './store.js';
import { sheet, btn, ibtn, icon, seg, field, toast } from './ui.js';
import { sum } from './calc.js';
import { FOODS } from './foods.js';
import { index, per, mk, macroBox, macroLine } from './food.js';
import { parseLine, matchFood, gramsOf } from './parse.js';

const all = () => [...S.foods, ...FOODS];
const search = (q, n) => { const w = words(q); return w.length ? all().map(f => [score(index(f), w), f]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]) : []; };
const pick = (f, on) => h('div', { class: 'row' }, h('button', { type: 'button', class: 'main', onclick: () => on(f) }, h('b', {}, f.n), h('small', {}, `${n0(f.k)} سعرة لكل 100 جم`)));

function chooseFood(q, on) {
  const res = h('div', { class: 'list' }), show = v => { const l = search(v, 30); res.replaceChildren(...(l.length ? l.map(f => pick(f, x => { s.close(); on(x); })) : [h('p', { class: 'empty' }, 'لا توجد نتيجة. جرّب كلمة أقصر.')])); };
  const s = sheet({ title: 'اختر الصنف', full: true, build: s => { s.body.append(h('div', { class: 'stick' }, h('div', { class: 'srch' }, icon('search', 20), h('input', { type: 'search', value: q, 'aria-label': 'ابحث عن صنف', autocomplete: 'off', oninput: e => show(e.target.value) }))), res); } });
  show(q);
}

export function gramCalc({ date, meal, text = '', onadd }) {
  let rows = [];
  const inp = h('input', { type: 'text', class: 'gin', placeholder: '100 دجاج 150 رز', 'aria-label': 'الأوزان والأصناف', autocomplete: 'off', enterkeyhint: 'done', maxlength: 200, oninput: () => hints(), onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); if (take()) e.target.blur(); } } });
  const sug = h('div', { class: 'list' }), list = h('div', { class: 'grows' }), out = h('div');
  const push = (f, x = {}) => rows.push({ f, q: x.name || '', partial: x.partial, ...gramsOf(x, f) });
  function take() {
    const p = parseLine(inp.value); if (!p.length) return false;
    const nameless = p.filter(x => !x.name); if (nameless.length) { toast(`اكتب اسم الصنف بعد ${n1(nameless[0].n)}.`, { bad: true }); return false; }
    for (const x of p) { const m = matchFood(x.name, all(), index); push(m.f, { ...x, partial: m.partial }); }
    inp.value = ''; hints(); draw(); return true;
  }
  function hints() { // بلا رقم: اقتراحات بالاسم، وتُضاف بوزن 100 جم قابل للتعديل
    const v = inp.value.trim(), named = v.length > 1 && !/[\d٠-٩۰-۹]/.test(v);
    sug.replaceChildren(...(named ? search(v, 5).map(f => pick(f, x => { push(x); inp.value = ''; hints(); draw(); })) : []));
  }
  const good = () => rows.filter(r => r.f && r.g > 0), entries = () => good().map(r => mk(r.f, meal, { qty: r.g, unit: 'جرام', ug: 1 }));
  function total() {
    const v = sum(good().map(r => per(r.f, r.g))), left = S.goals.kcal - totals(date).k - v.k;
    out.replaceChildren(...(rows.length ? [macroBox(v), h('p', { class: 'note' }, left >= 0 ? `يبقى لك بعدها ${n0(left)} سعرة من هدف اليوم.` : `تتجاوز هدف اليوم بمقدار ${n0(-left)} سعرة.`)] : [h('p', { class: 'txt' }, 'اكتب الوزن ثم اسم الصنف، واكتب أكثر من صنف في السطر نفسه.'), h('p', { class: 'note' }, '«دجاج» و«رز» تُحسبان بوزن الأكل بعد الطبخ. إن وزنت قبل الطبخ فاكتب «رز نيء».')]));
    s.foot.hidden = !rows.length;
  }
  function draw() {
    list.replaceChildren(...rows.map(r => {
      const info = h('small'), set = () => { if (!r.f) return info.replaceChildren('غير موجود. اضغط لتختار صنفًا.'); info.replaceChildren(r.note ? `${r.note} · ` : '', r.g > 0 ? `${n0(per(r.f, r.g).k)} سعرة` : 'اكتب الوزن', r.partial ? ` · كتبت «${r.q}»` : ''); mac.replaceChildren(r.g > 0 ? macroLine(per(r.f, r.g)) : ''); }, mac = h('span');
      const g = h('input', { type: 'text', inputmode: 'decimal', maxlength: 6, value: r.g ? n1(r.g).replace(/,/g, '') : '', 'aria-label': `وزن ${r.f?.n || r.q} بالجرام`, onfocus: selAll, onkeydown: e => e.key === 'Enter' && e.target.blur(), oninput: e => { r.g = parseNum(e.target.value) || 0; r.note = ''; set(); total(); } });
      set();
      return h('div', { class: 'row' + (r.f ? '' : ' miss') }, h('button', { type: 'button', class: 'main', 'aria-label': `غيّر الصنف: ${r.f?.n || r.q}`, onclick: () => chooseFood(r.q || r.f?.n || '', f => { r.f = f; r.partial = false; draw(); }) }, h('b', {}, r.f?.n || `«${r.q}»`), info, mac),
        h('label', { class: 'gw' }, g, h('i', {}, 'جم')), ibtn('x', `احذف ${r.f?.n || r.q}`, () => { rows = rows.filter(x => x !== r); draw(); }, 'sm'));
    }));
    total();
  }
  // نص مكتوب لم يُحسب بعد يدخل قبل الإضافة
  const ready = () => { if (inp.value.trim() && !take()) { toast('أكمل السطر المكتوب أو امسحه.', { bad: true }); return false; } const b = rows.find(r => !r.f || !(r.g > 0) || r.g > 5000); if (b) { toast(b.f ? `راجع وزن ${b.f.n}.` : `اختر صنفًا بدل «${b.q}» أو احذفه.`, { bad: true }); return false; } return rows.length > 0; };
  const keep = () => { if (!ready()) return; const n = field('اسم الوجبة', '', { text: true, ph: 'مثلًا: دجاج ورز' }); sheet({ title: 'حفظ كوجبة', build: q => { q.body.append(n); q.foot.append(btn('pri', 'حفظ', () => { const v = n.inp.value.trim(); if (!v) return toast('اكتب اسمًا للوجبة.', { bad: true }); S.meals.unshift({ id: uid(), name: v, items: entries() }); save('meals'); q.close(); toast(`حُفظت ${v} في «وجباتي»`); })); } }); };
  const addB = btn('pri', '', () => { if (!ready()) return; const l = entries(); s.close(); onadd(l, meal); }), name = () => { addB.textContent = `أضف إلى ${MEALS[meal]}`; };
  const s = sheet({ title: 'احسب بالجرام', full: true, build: s => {
    s.body.append(h('div', { class: 'gline' }, inp, btn('pri', 'احسب', () => { if (inp.value.trim()) { if (take()) inp.blur(); } else inp.focus(); })), sug, list, out, h('p', { class: 'lab' }, 'الوجبة'), seg(Object.entries(MEALS), meal, v => { meal = v; name(); }, 'الوجبة'));
    name(); s.foot.append(btn('line', 'احفظ كوجبة', keep), addB);
  } });
  total(); if (text) { inp.value = text; take(); } else setTimeout(() => inp.focus(), 60);
  return s;
}
