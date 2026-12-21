// التقدم: الوزن واتجاهه، الحرق الفعلي، السعرات، القوة، مجموعات العضلات
import { h, n0, n1, signed, dkey, addDays, diffDays, count } from './util.js';
import { S, totals, save, recalc, exOf, exHistory } from './store.js';
import { btn, chips, toast, confirm, sheet } from './ui.js';
import { trend, realTdee, bestE, work, targets } from './calc.js';
import { lineChart, kcalBars, rows, lastDays, weekStart } from './visuals.js';
import { MUSCLES } from './exercises.js';
import { weightSheet } from './today.js';
import { exerciseSheet } from './train.js';
import { challengeSection } from './challenge.js';

const st = { range: 90, ex: null };
export function progressView(root, redo, go) {
  const now = dkey();
  root.append(h('header', { class: 'top' }, h('div', {}, h('h1', {}, 'التقدم'))));
  root.append(...challengeSection(redo, go));

  // الوزن
  const all = trend(S.weights), from = st.range ? addDays(now, -st.range) : all[0]?.d, w = all.filter(x => x.d >= from), z = all.at(-1);
  const sec = h('section', { class: 'card' }, h('div', { class: 'ch' }, h('h2', {}, 'الوزن'), btn('line sm', 'سجّل وزنًا', () => weightSheet(redo), 'plus')));
  if (!all.length) sec.append(h('p', { class: 'empty' }, 'سجّل وزنك مرتين أو أكثر ليظهر الرسم.'));
  else {
    sec.append(h('div', { class: 'hl' }, h('b', { class: 'num' }, n1(z.t)), h('span', {}, 'كجم، الاتجاه', h('small', {}, w.length > 1 ? `${signed(w.at(-1).t - w[0].t)} كجم في ${count(diffDays(w.at(-1).d, w[0].d), 'يوم', 'يومين', 'أيام', 'يومًا')}` : `آخر قياس ${n1(z.kg)} كجم`))));
    if (w.length > 1) sec.append(lineChart(w.map(x => ({ d: x.d, v: x.kg, t: x.t })), { unit: 'كجم', from: w[0].d, to: w.at(-1).d, name: 'الوزن' }), h('p', { class: 'key' }, h('i', { class: 'k1' }), 'الاتجاه', h('i', { class: 'k2' }), 'القياس اليومي'));
    else sec.append(h('p', { class: 'empty' }, all.length > 1 ? 'لا قياسات كافية في هذه المدة.' : 'سجّل قياسًا ثانيًا ليظهر الرسم.'));
    sec.append(...[chips([[30, 'شهر'], [90, '3 أشهر'], [365, 'سنة'], [0, 'الكل']], st.range, v => { st.range = v; redo(); }, 'المدة'), S.weights.length > 0 && btn('ghost sm', 'كل القياسات', () => allWeights(redo))].filter(Boolean));
  }
  root.append(sec);

  // الحرق الفعلي
  const r = realTdee(S.days, S.weights, now), c = h('section', { class: 'card' }, h('h2', {}, 'حرقك الفعلي'));
  if (r.ready) {
    const on = S.profile.tdee === r.tdee, t = targets(S.profile, r.tdee);
    c.append(h('div', { class: 'hl' }, h('b', { class: 'num' }, n0(r.tdee)), h('span', {}, 'سعرة في اليوم', h('small', {}, `من ${count(r.days, 'يوم', 'يومين', 'أيام', 'يومًا')} أكلت فيها ${n0(r.eat)} بالمتوسط`))),
      h('p', { class: 'txt' }, `وزنك يتغير ${signed(r.weekly)} كجم في الأسبوع. التقدير المستعمل الآن ${n0(S.goals.tdee)}.`),
      on ? h('p', { class: 'note' }, 'أهدافك مبنية على هذا الرقم.') : btn('pri wide', 'ابنِ أهدافي على هذا الرقم', async () => { if (await confirm('تحديث الأهداف', `هدفك يصير ${n0(t.kcal)} سعرة، وبروتين ${t.p}، وكارب ${t.c}، ودهون ${t.f} جم.`, 'حدّث')) { S.profile.tdee = r.tdee; save('profile'); recalc(); redo(); toast('حُدّثت أهدافك'); } }));
  } else {
    const a = Math.min(1, r.have.days / 14), b = Math.min(1, r.have.weights / 6);
    c.append(h('p', { class: 'txt' }, r.odd ? 'الأرقام المسجّلة تعطي نتيجة غير منطقية. راجع الأيام الناقصة وقياسات الوزن.' : 'يحسب التطبيق حرقك من أكلك وتغير وزنك بدل المعادلة. يحتاج 14 يومًا مسجّلًا و6 قياسات وزن موزعة على أسبوعين، من آخر 28 يومًا.'),
      h('div', { class: 'need' }, [[`${r.have.days} من 14 يومًا`, a], [`${r.have.weights} من 6 قياسات`, b]].map(([t, v]) => h('div', {}, h('span', {}, t), h('div', { class: 'mb' }, h('i', { style: { width: v * 100 + '%' } }))))));
  }
  root.append(c);

  // السعرات
  const d = lastDays(now, 14).map(k => ({ d: k, k: totals(k).k })), lg = d.slice(0, -1).filter(x => x.k), avg = lg.reduce((x, y) => x + y.k, 0) / (lg.length || 1);
  root.append(h('section', { class: 'card' }, h('h2', {}, 'السعرات'), d.some(x => x.k) ? [h('div', { class: 'hl' }, h('b', { class: 'num' }, n0(lg.length ? avg : d.at(-1).k)), h('span', {}, lg.length ? 'متوسط اليوم' : 'اليوم', h('small', {}, `آخر 14 يومًا، الهدف ${n0(S.goals.kcal)}`))), kcalBars(d, S.goals.kcal)] : h('p', { class: 'empty' }, 'تظهر أعمدة الأيام بعد أول وجبة تسجّلها.')));

  // القوة
  const ids = [...new Set(S.workouts.flatMap(x => x.ex.map(q => q.eid)))].map(id => [id, exHistory(id).map(x => ({ d: x.d, v: bestE(x.ex) })).filter(p => p.v).reverse()]).filter(x => x[1].length).sort((a, b) => b[1].length - a[1].length).slice(0, 10);
  const q = h('section', { class: 'card' }, h('h2', {}, 'القوة'));
  if (!ids.length) q.append(h('p', { class: 'empty' }, 'أنهِ تمرينًا بوزن ليظهر تقدمك في كل تمرين.'));
  else {
    const cur = ids.find(x => x[0] === st.ex) || ids[0], p = cur[1], a = p[0].v, b = p.at(-1).v;
    q.append(chips(ids.map(x => [x[0], exOf(x[0]).n]), cur[0], v => { st.ex = v; redo(); }, 'التمرين'), h('div', { class: 'hl' }, h('b', { class: 'num' }, n1(b)), h('span', {}, 'كجم، أعلى تكرار واحد مقدّر', h('small', {}, p.length > 1 ? `${signed(b - a)} كجم منذ أول تمرين` : 'من تمرين واحد'))),
      p.length > 1 ? lineChart(p, { unit: 'كجم', from: p[0].d, to: p.at(-1).d === p[0].d ? now : p.at(-1).d, name: exOf(cur[0]).n }) : '', btn('ghost sm', 'كل الأداء', () => exerciseSheet(cur[0])));
  }
  root.append(q);

  // مجموعات العضلات هذا الأسبوع
  const ws = weekStart(now), m = {}; for (const x of S.workouts) if (dkey(new Date(x.start)) >= ws) for (const e of x.ex) m[exOf(e.eid).m] = (m[exOf(e.eid).m] || 0) + work(e).length;
  const ml = MUSCLES.filter(x => x !== 'كارديو' && m[x]).map(x => [x, m[x]]).sort((a, b) => b[1] - a[1]);
  root.append(h('section', { class: 'card' }, h('h2', {}, 'مجموعات هذا الأسبوع'), ml.length ? rows(ml, 'مجموعة') : h('p', { class: 'empty' }, 'يُحسب من الأحد. لا تمارين مسجّلة بعد.')));
}

function allWeights(redo) {
  const s = sheet({ title: 'قياسات الوزن', build: s => s.body.append(h('div', { class: 'hist' }, [...S.weights].reverse().map(x => h('button', { type: 'button', class: 'ent', onclick: () => weightSheet(() => { redo(); s.render(); }, x.d) }, h('span', {}, x.d), h('b', {}, n1(x.kg), h('small', {}, ' كجم')))))) });
}
