// البحث في الأطعمة وإضافتها وتعديلها، والوجبات المحفوظة، والباركود
import { h, selAll, n0, n1, parseNum, words, score, uid, addDays, count } from './util.js';
import { S, MEALS, save, addEntries, removeEntries, touchRecent, day, saveDay } from './store.js';
import { sheet, btn, ibtn, icon, seg, chips, field, toast, menu, confirm } from './ui.js';
import { sum } from './calc.js';
import { FOODS, CATS } from './foods.js';
import { offSearch, offCode, scanner } from './online.js';
import { gramCalc } from './gram.js';
import { parseLine } from './parse.js';

const base = new Map(FOODS.map(f => [f.id, f]));
const ix = new Map(); export const index = f => { let v = ix.get(f.id); if (!v) ix.set(f.id, v = words(`${f.n} ${f.a || ''} ${f.en || ''}`)); return v; };
export const foodOf = id => S.foods.find(f => f.id === id) || base.get(id);
const SRC = { usda: 'USDA FoodData Central، SR Legacy', sfda: 'تحليل مخبري، جداول الأغذية السعودية، هيئة الغذاء والدواء', ksa: 'دراسة Basaqr وآخرين 2025، متوسط 3 وصفات، Frontiers in Nutrition', off: 'Open Food Facts، بيانات يدخلها المستخدمون', me: 'أضفته أنت' };
export const mealNow = () => { const t = new Date().getHours(); return t < 4 ? 's' : t < 11 ? 'b' : t < 17 ? 'l' : t < 23 ? 'd' : 's'; };

const units = f => [...(f.u || []), ['جرام', 1]];
function defaults(f) {
  const r = S.recent.find(x => x.fid === f.id); if (r) return { qty: r.qty, unit: r.unit, ug: r.ug };
  const u = f.u?.[0]; return u ? { qty: 1, unit: u[0], ug: u[1] } : { qty: 100, unit: 'جرام', ug: 1 };
}
export const per = (f, g) => ({ k: f.k * g / 100, p: f.p * g / 100, c: f.c * g / 100, f: f.f * g / 100 });
const portion = x => x.g ? (x.ug === 1 || !x.ug ? `${n0(x.g)} جم` : `${n1(x.qty)} ${x.unit} · ${n0(x.g)} جم`) : 'إضافة سريعة';
export const mk = (f, meal, { qty, unit, ug }) => { const g = qty * ug, r = v => Math.round(v * 10) / 10, v = per(f, g); return { id: uid(), meal, fid: f.id, name: f.n, g: r(g), qty, unit, ug, k: r(v.k), p: r(v.p), c: r(v.c), f: r(v.f) }; };
export const macroLine = v => h('span', { class: 'ml' }, h('i', { class: 'dp' }), `ب ${n0(v.p)}`, h('i', { class: 'dc' }), `ك ${n0(v.c)}`, h('i', { class: 'df' }), `د ${n0(v.f)}`);
export const macroBox = v => h('div', { class: 'mbox' }, h('div', { class: 'big' }, h('b', {}, n0(v.k)), ' سعرة'), [['p', 'بروتين', v.p], ['c', 'كارب', v.c], ['f', 'دهون', v.f]].map(([c, n, x]) => h('div', {}, h('i', { class: 'd' + c }), h('span', {}, n), h('b', {}, n1(x)), ' جم')));

// شاشة اختيار الطعام. pick يُمرَّر عند بناء وجبة محفوظة بدل التسجيل في اليوم
export function foodPicker(date, meal, done) {
  let q = '', cat = 'all', online = null, added = [], seq = 0;
  const inp = h('input', { type: 'search', placeholder: 'ابحث عن طعام', 'aria-label': 'ابحث عن طعام', autocomplete: 'off', enterkeyhint: 'search', oninput: e => { q = e.target.value; online = null; seq++; list(); } });
  const res = h('div', { class: 'list' }), chipsBox = h('div'), foot = h('div', { class: 'tray' });
  // طعام الإنترنت يُحفظ في «أطعمتي» عند إضافته فقط، فيعمل لاحقًا بلا إنترنت
  const pending = new Map();
  const keepOff = f => { const have = S.foods.find(x => x.id === f.id); if (!have) pending.set(f.id, f); return have || f; };
  const persist = id => { const f = pending.get(id); if (f && !S.foods.some(x => x.id === id)) { S.foods.unshift(f); save('foods'); } };
  const addOne = e => { persist(e.fid); added.push(e); addEntries(date, [e]); tray(); };
  const tray = () => { foot.replaceChildren(h('span', {}, added.length ? `أضفت ${count(added.length, 'صنفًا', 'صنفين', 'أصناف')} · ${n0(sum(added).k)} سعرة` : ''), btn('pri', 'تم', () => s.close())); foot.hidden = !added.length; };
  const quick = f => { const e = mk(f, meal, defaults(f)); touchRecent(f, e.qty, e.unit, e.ug); addOne(e); toast(`أُضيف ${f.n} إلى ${MEALS[meal]}`, { act: 'تراجع', on: () => { removeEntries(date, [e.id]); added = added.filter(x => x !== e); tray(); } }); };
  const row = f => { const d = defaults(f), v = per(f, d.qty * d.ug); return h('div', { class: 'row' }, h('button', { type: 'button', class: 'main', onclick: () => portionSheet(f, { meal, onadd: x => { touchRecent(f, x.qty, x.unit, x.ug); addOne(mk(f, meal, x)); toast(`أُضيف ${f.n} إلى ${MEALS[meal]}`); list(); } }) }, h('b', {}, f.n), h('small', {}, `${portion({ ...d, g: d.qty * d.ug })} · ${n0(v.k)} سعرة`), macroLine(v)), ibtn('plus', `أضف ${f.n}`, () => quick(f), 'add')); };
  const mealRow = m => { const v = sum(m.items); return h('div', { class: 'row' }, h('button', { type: 'button', class: 'main', onclick: () => savedSheet(m, { meal, onadd: items => { items.forEach(addOne); toast(`أُضيفت ${m.name}`); }, onchange: list }) }, h('b', {}, m.name), h('small', {}, `${count(m.items.length, 'صنف', 'صنفان', 'أصناف')} · ${n0(v.k)} سعرة`), macroLine(v)), ibtn('plus', `أضف ${m.name}`, () => { m.items.map(e => ({ ...e, id: uid(), meal })).forEach(addOne); toast(`أُضيفت ${m.name} إلى ${MEALS[meal]}`); }, 'add')); };
  const searchOnline = async () => {
    if (/[\u0600-\u06ff]/.test(q)) return toast('بحث الإنترنت لا يفهم العربية. اكتب اسم المنتج بالإنجليزية أو امسح الباركود.');
    const my = ++seq; online = { wait: true }; list();
    try { const r = await offSearch(q); if (my === seq) online = { r }; } catch { if (my === seq) online = { err: true }; }
    if (my === seq) list();
  };
  const calc = text => gramCalc({ date, meal, text, onadd: (l, m) => { for (const e of l) { touchRecent({ id: e.fid }, e.qty, e.unit, e.ug); addOne(e); } toast(`أُضيفت ${count(l.length, 'صنف واحد', 'صنفان', 'أصناف')} إلى ${MEALS[m]}`); list(); } });
  function list() {
    // «100 دجاج 150 رز» في خانة البحث تعرض الحاسبة، وصنف واحد بوزنه تبقى نتائجه تحتها
    const g = parseLine(q).filter(x => x.n != null && x.name && (x.gram || x.n >= 10));
    const grams = g.length > 0 && !/%/.test(q), calcRow = grams && h('button', { type: 'button', class: 'quick calc', onclick: () => calc(q) }, icon('scale', 20), `احسب «${q.trim()}» بالجرام`);
    if (grams && g.length > 1) { chipsBox.hidden = true; return res.replaceChildren(calcRow); }
    const w = words(grams ? g[0].name : q), allF = [...S.foods, ...FOODS];
    chipsBox.hidden = !!w.length; res.replaceChildren(...(calcRow ? [calcRow] : []));
    if (w.length) {
      const hit = allF.map(f => { let x = score(index(f), w); if (x && S.recent.some(r => r.fid === f.id)) x += 2; return [x, f]; }).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 40);
      const mh = S.meals.filter(m => score(words(m.name), w));
      res.append(...mh.map(mealRow), ...hit.map(x => row(x[1])));
      if (!hit.length && !mh.length) res.append(h('p', { class: 'empty' }, `لا يوجد «${q}» في القائمة. ابحث عنه في الإنترنت أو أضفه بنفسك.`));
      if (online?.r) res.append(h('h3', {}, 'من Open Food Facts'), ...(online.r.length ? online.r.map(f => row(keepOff(f))) : [h('p', { class: 'empty' }, 'لا توجد نتائج لها قيم غذائية كاملة.')]));
      else if (online?.err) res.append(h('p', { class: 'empty' }, 'تعذّر البحث. تأكد من الإنترنت ثم أعد المحاولة.'));
      res.append(h('div', { class: 'two' }, btn('line', online?.wait ? 'أبحث…' : 'ابحث في الإنترنت', searchOnline, 'search'), btn('line', 'أضف طعامًا', () => customFood({ n: q }, openAfter), 'plus')));
      return;
    }
    if (cat === 'recent') { const r = S.recent.map(x => foodOf(x.fid)).filter(Boolean); res.append(...(r.length ? r.map(row) : [h('p', { class: 'empty' }, 'ما تسجّله يظهر هنا لتضيفه بضغطة.')])); }
    else if (cat === 'meals') res.append(...(S.meals.length ? S.meals.map(mealRow) : [h('p', { class: 'empty' }, 'لا وجبات محفوظة. سجّل أصناف وجبة في يومك، ثم افتح قائمتها واختر «حفظ كوجبة».')]));
    else if (cat === 'mine') res.append(...S.foods.map(row), btn('line', 'أضف طعامًا', () => customFood({}, openAfter), 'plus'));
    else {
      const r = cat === 'all' ? S.recent.map(x => foodOf(x.fid)).filter(Boolean).slice(0, 3) : [];
      if (r.length) res.append(h('h3', {}, 'آخر ما سجّلته'), ...r.map(row), h('h3', {}, 'كل الأكلات'));
      res.append(...FOODS.filter(f => cat === 'all' || f.cat === cat).map(row));
    }
  }
  const openAfter = f => { ix.delete(f.id); list(); portionSheet(f, { meal, onadd: x => { touchRecent(f, x.qty, x.unit, x.ug); addOne(mk(f, meal, x)); toast(`أُضيف ${f.n}`); list(); } }); };
  const onCode = async code => {
    const mine = S.foods.find(f => f.code === code); if (mine) return openAfter(mine);
    toast('أبحث عن المنتج…');
    try { const f = await offCode(code); if (f) return openAfter(keepOff(f)); toast('المنتج غير مسجّل. أدخل قيمه من الملصق.'); } catch { toast('تعذّر الاتصال. أدخل قيم المنتج من الملصق.', { bad: true }); }
    customFood({ code }, openAfter);
  };
  const s = sheet({
    title: 'سجّل وجبة', full: true, onclose: () => done?.(),
    build: s => {
      s.body.append(h('div', { class: 'stick' }, seg(Object.entries(MEALS), meal, v => { meal = v; }, 'الوجبة'),
        h('div', { class: 'srch' }, icon('search', 20), inp, ibtn('code', 'امسح الباركود', () => scanner(onCode)))), chipsBox, res);
      chipsBox.append(chips([['all', 'الكل'], ['recent', 'الأخيرة'], ['meals', 'وجباتي'], ['mine', 'أطعمتي'], ...CATS], cat, v => { cat = v; list(); }, 'التصنيف'),
        h('div', { class: 'xtra' }, h('button', { type: 'button', class: 'quick', onclick: () => quickAdd(meal, e => { addOne(e); toast('أُضيفت السعرات'); }) }, icon('bolt', 18), 'سعرات فقط'),
          h('button', { type: 'button', class: 'quick', onclick: () => calc('') }, icon('scale', 18), 'بالجرام')));
      s.foot.append(foot); list(); tray();
    },
  });
  return s;
}

function quickAdd(meal, on) {
  const k = field('السعرات', '', { unit: 'سعرة' }), n = field('الاسم', '', { text: true, ph: 'اختياري' }), p = field('بروتين', '', { unit: 'جم', ph: '0' }), c = field('كارب', '', { unit: 'جم', ph: '0' }), f = field('دهون', '', { unit: 'جم', ph: '0' });
  sheet({ title: 'إضافة سريعة', build: s => {
    s.body.append(k, h('div', { class: 'three' }, p, c, f), n);
    s.foot.append(btn('pri', 'أضف', () => {
      const v = parseNum(k.inp.value); if (!v || v > 10000) return toast('اكتب السعرات رقمًا من 1 إلى 10000.', { bad: true });
      on({ id: uid(), meal, fid: null, name: n.inp.value.trim() || 'إضافة سريعة', g: 0, qty: 0, unit: '', ug: 0, k: v, p: parseNum(p.inp.value) || 0, c: parseNum(c.inp.value) || 0, f: parseNum(f.inp.value) || 0 }); s.close();
    }));
  } });
}

// الكمية: عدد × وحدة، والقيم تتحدث مباشرة
export function portionSheet(f, { meal, onadd, init, label = 'أضف', extra }) {
  let { qty, unit, ug } = init || defaults(f);
  const us = units(f); if (!us.some(u => u[0] === unit && u[1] === ug)) us.unshift([unit, ug]);
  const out = h('div'), inp = h('input', { type: 'text', inputmode: 'decimal', 'aria-label': 'الكمية', maxlength: 6, value: n1(qty).replace(/,/g, ''), oninput: e => { qty = parseNum(e.target.value) || 0; show(); }, onfocus: selAll, onkeydown: e => e.key === 'Enter' && e.target.blur() });
  const show = () => out.replaceChildren(macroBox(per(f, qty * ug)), h('p', { class: 'note' }, ug === 1 ? '' : `${n1(qty)} × ${n0(ug)} جم = ${n0(qty * ug)} جم`));
  const step = d => { const st = ug === 1 ? 10 : qty < 1 || (qty === 1 && d < 0) ? 0.25 : 0.5; qty = Math.max(ug === 1 ? 5 : 0.25, Math.round((qty + d * st) * 100) / 100); inp.value = qty; show(); };
  return sheet({ title: f.n, build: s => {
    s.body.append(h('div', { class: 'qty' }, ibtn('plus', 'زد', () => step(1)), inp, ibtn('minus', 'أنقص', () => step(-1))),
      chips(us.map((u, i) => [i, u[1] === 1 ? u[0] : `${u[0]} (${n0(u[1])} جم)`]), us.findIndex(u => u[0] === unit && u[1] === ug), i => { const g = qty * ug; [unit, ug] = us[i]; qty = ug === 1 ? Math.round(g) : 1; inp.value = qty; show(); }, 'الوحدة'),
      out, extra ? extra(s) : '', h('p', { class: 'src' }, `لكل 100 جم: ${n0(f.k)} سعرة. المصدر: ${SRC[f.src] || SRC.me}.`));
    show();
    s.foot.append(btn('pri', label, () => { if (!(qty > 0) || qty * ug > 5000) return toast('راجع الكمية.', { bad: true }); s.close(); onadd({ qty, unit, ug }); }));
  } });
}

// تعديل صنف مسجّل
export function editEntry(date, e, done) {
  const del = s => { s.close(); const undo = removeEntries(date, [e.id]); done(); toast(`حُذف ${e.name}`, { act: 'تراجع', on: async () => { await undo(); done(); } }); };
  const put = x => { Object.assign(e, x); saveDay(date); done(); };
  const mv = () => h('div', {}, h('p', { class: 'lab' }, 'الوجبة'), seg(Object.entries(MEALS), e.meal, v => put({ meal: v }), 'الوجبة'));
  if (!e.g) return sheet({ title: e.name, build: s => { const k = field('السعرات', e.k, { unit: 'سعرة' }); s.body.append(k, mv()); s.foot.append(btn('ghost bad', 'حذف', () => del(s), 'trash'), btn('pri', 'حفظ', () => { const v = parseNum(k.inp.value); if (v) { put({ k: v }); s.close(); } })); } });
  const f = foodOf(e.fid), x = 100 / e.g, snap = { id: e.fid, n: e.name, k: e.k * x, p: e.p * x, c: e.c * x, f: e.f * x, u: f?.u || [], src: f?.src };
  const s = portionSheet(snap, { init: { qty: e.qty, unit: e.unit, ug: e.ug }, label: 'حفظ', extra: mv, onadd: q => { const n = mk(snap, e.meal, q); put({ g: n.g, qty: n.qty, unit: n.unit, ug: n.ug, k: n.k, p: n.p, c: n.c, f: n.f }); } });
  s.foot.prepend(btn('ghost bad', 'حذف', () => del(s), 'trash'));
}

export function mealMenu(date, meal, done) {
  const items = day(date).filter(e => e.meal === meal), y = day(addDays(date, -1)).filter(e => e.meal === meal);
  menu(MEALS[meal], [
    { ic: 'plus', t: 'أضف صنفًا', on: () => foodPicker(date, meal, done) },
    y.length && { ic: 'copy', t: 'انسخ وجبة اليوم السابق', sub: `${count(y.length, 'صنف', 'صنفان', 'أصناف')} · ${n0(sum(y).k)} سعرة`, on: () => { addEntries(date, y.map(e => ({ ...e, id: uid() }))); done(); toast('نُسخت الوجبة'); } },
    items.length && { ic: 'save', t: 'حفظ كوجبة', sub: 'تضيفها لاحقًا بضغطة', on: () => { const n = field('اسم الوجبة', '', { text: true, ph: 'مثلًا: فطور الدوام' }); sheet({ title: 'حفظ كوجبة', build: s => { s.body.append(n); s.foot.append(btn('pri', 'حفظ', () => { const v = n.inp.value.trim(); if (!v) return toast('اكتب اسمًا للوجبة.', { bad: true }); S.meals.unshift({ id: uid(), name: v, items: items.map(e => ({ ...e })) }); save('meals'); s.close(); toast(`حُفظت ${v}`); })); } }); } },
    items.length && { ic: 'trash', t: 'امسح أصناف الوجبة', bad: true, on: () => { const undo = removeEntries(date, items.map(e => e.id)); done(); toast('مُسحت الوجبة', { act: 'تراجع', on: async () => { await undo(); done(); } }); } },
  ]);
}

function savedSheet(m, { meal, onadd, onchange }) {
  let x = 1; const out = h('div');
  const items = () => m.items.map(e => { const r = v => Math.round(v * x * 10) / 10; return { ...e, id: uid(), meal, g: r(e.g), qty: Math.round(e.qty * x * 100) / 100, k: r(e.k), p: r(e.p), c: r(e.c), f: r(e.f) }; });
  const show = () => { const l = items(); out.replaceChildren(macroBox(sum(l)), h('ul', { class: 'mini' }, l.map(e => h('li', {}, h('span', {}, e.name), h('span', {}, `${e.g ? n0(e.g) + ' جم · ' : ''}${n0(e.k)} سعرة`))))); };
  sheet({ title: m.name, build: s => {
    s.body.append(h('p', { class: 'lab' }, 'الحجم'), seg([[0.5, 'نصف'], [1, 'كاملة'], [1.5, 'ونصف'], [2, 'ضعف']], 1, v => { x = v; show(); }, 'الحجم'), out); show();
    s.foot.append(btn('ghost bad', 'حذف', async () => { if (await confirm('حذف الوجبة المحفوظة', `تُحذف «${m.name}» من وجباتك. ما سجّلته في أيامك يبقى.`, 'حذف', true)) { S.meals = S.meals.filter(y => y !== m); save('meals'); s.close(); onchange(); } }, 'trash'), btn('pri', 'أضف', () => { onadd(items()); s.close(); }));
  } });
}

// طعام مخصص: لكل 100 جم أو لكل حصة
function customFood(init, on) {
  let mode = 'g';
  const n = field('الاسم', init.n || '', { text: true }), k = field('السعرات', '', { unit: 'سعرة' }), p = field('بروتين', '', { unit: 'جم' }), c = field('كارب', '', { unit: 'جم' }), f = field('دهون', '', { unit: 'جم' }), g = field('وزن الحصة', '', { unit: 'جم' }), hint = h('p', { class: 'note' });
  const sync = () => { g.querySelector('span').textContent = mode === 's' ? 'وزن الحصة' : 'وزن الحصة (اختياري)'; };
  sheet({ title: 'طعام جديد', build: s => {
    s.body.append(n, seg([['g', 'القيم لكل 100 جم'], ['s', 'القيم لكل حصة']], mode, v => { mode = v; sync(); }, 'أساس القيم'), g, k, h('div', { class: 'three' }, p, c, f), hint); sync();
    s.foot.append(btn('pri', 'حفظ الطعام', () => {
      const v = [k, p, c, f].map(z => parseNum(z.inp.value)), w = parseNum(g.inp.value), name = n.inp.value.trim();
      if (!name) return (hint.textContent = 'اكتب اسم الطعام.');
      if (v.some(z => z == null)) return (hint.textContent = 'املأ السعرات والبروتين والكارب والدهون. اكتب 0 إن لم يوجد.');
      if (mode === 's' && !w) return (hint.textContent = 'اكتب وزن الحصة بالجرام، وتجده على الملصق.');
      const [K, P, C, F] = mode === 's' ? v.map(z => z * 100 / w) : v;
      if (K > 900 || P + C + F > 105) return (hint.textContent = 'القيم أعلى من الممكن لكل 100 جم. راجع الأرقام ووزن الحصة.');
      const calc = P * 4 + C * 4 + F * 9;
      if (Math.abs(calc - K) > Math.max(40, K * 0.3) && !hint.dataset.ok) { hint.dataset.ok = 1; return (hint.textContent = `السعرات المحسوبة من الماكروز نحو ${n0(calc)} لكل 100 جم، وأنت كتبت ما يعادل ${n0(K)}. راجعها، أو اضغط حفظ مرة ثانية.`); }
      const food = { id: 'me' + uid(), n: name, cat: 'mine', k: K, p: P, c: C, f: F, u: w ? [['حصة', w]] : [], src: 'me', ...(init.code ? { code: init.code } : {}) };
      S.foods.unshift(food); save('foods'); s.close(); on(food);
    }));
  } });
}
