// شاشة اليوم: ما تبرزه يتغير حسب الهدف
import { h, count, n0, n1, signed, dkey, addDays, relDay, kdate, parseNum, dayMonth } from './util.js';
import { S, MEALS, day, totals, setWeight, addEntries, touchRecent, setWater, waterGoal, save } from './store.js';
import { gramCalc } from './gram.js';
import { exportFile } from './me.js';
import { icon, ibtn, btn, field, sheet, toast } from './ui.js';
import { sum, trend, bestE, volume } from './calc.js';
import { weekStart, lastDays } from './visuals.js';
import { bird, ridge } from './sky.js';
import { foodPicker, editEntry, mealMenu, mealNow } from './food.js';
import { exOf } from './store.js';
import { challengeCard, dayTag } from './challenge.js';

export const ui = { date: dkey() };
const WD = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

export function todayView(root, rerender, go) {
  const d = ui.date, t = totals(d), g = S.goals, goal = S.profile.goal, left = g.kcal - t.k, list = day(d), now = dkey();
  const redo = () => rerender();
  // الصقر: الجناحان للسعرات والذيل للبروتين
  const near = t.k > 0 && Math.abs(left) <= g.kcal * 0.05, num = n0(Math.abs(left)), old = d !== now, far = old && relDay(d).includes(' ');
  const msg = left >= 0 ? { cut: 'سعرة باقية لك', keep: 'سعرة باقية', bulk: 'سعرة ناقصة لهدفك' }[goal] : { cut: 'سعرة فوق الهدف', keep: 'سعرة فوق الهدف', bulk: 'سعرة زيادة على هدفك' }[goal];
  const date = h('small', {}, far ? dayTag(d).replace(' · ', '') : dayMonth(d) + dayTag(d));
  root.append(h('section', { class: 'hero sky' + (old ? ' old' : '') }, ridge(), bird(t.k / g.kcal, t.p / (g.p || 1), d, `أكلت ${n0(t.k)} من ${n0(g.kcal)} سعرة، و${n0(t.p)} من ${n0(g.p)} جم بروتين`),
    h('header', {}, h('div', {}, h('h1', {}, relDay(d)), old && date), old ? btn('line sm', 'ارجع لليوم', () => { ui.date = now; redo(); }) : date),
    h('div', { class: 'hn' + (num.length > 3 ? ' long' : '') }, h('strong', {}, num), h('span', {}, msg), h('small', {}, list.length ? `أكلت ${n0(t.k)} من ${n0(g.kcal)}` : 'كل وجبة تلوّن ريش الصقر')),
    h('div', { class: 'hp' }, h('b', {}, n0(t.p)), h('span', {}, `من ${n0(g.p)} بروتين`), near && h('small', { class: 'ok' }, icon('check', 16), 'ضمن الهدف'))));

  const ws = weekStart(d), strip = h('div', { class: 'week' }, ibtn('right', 'الأسبوع السابق', () => { ui.date = addDays(d, -7); redo(); }, 'sm'));
  const days = h('div', { class: 'wd' });
  for (let i = 0; i < 7; i++) {
    const k = addDays(ws, i), x = totals(k).k, fut = k > now;
    days.append(h('button', { type: 'button', class: (k === d ? 'on ' : '') + (k === now ? 'now' : ''), disabled: fut, 'aria-label': `${relDay(k)}${x ? `، ${n0(x)} سعرة` : ''}`, 'aria-current': k === d ? 'date' : null, onclick: () => { ui.date = k; redo(); } }, h('small', {}, WD[i]), h('b', {}, kdate(k).getDate()), h('i', { style: { '--v': Math.min(1, x / g.kcal) } })));
  }
  strip.append(days, ibtn('left', 'الأسبوع التالي', () => { ui.date = addDays(d, 7) > now ? now : addDays(d, 7); redo(); }, 'sm' + (addDays(ws, 7) > now ? ' off' : '')));
  root.append(strip);

  // الماكروز
  const order = goal === 'bulk' ? ['p', 'c', 'f'] : ['p', 'f', 'c'], nm = { p: 'بروتين', c: 'كارب', f: 'دهون' };
  root.append(h('section', { class: 'macros' }, order.map(m => h('div', {}, h('span', {}, h('i', { class: 'd' + m }), nm[m]), h('b', {}, n0(t[m]), h('small', {}, ` / ${n0(g[m])}`)), h('div', { class: 'mb' }, h('i', { class: 'b' + m, style: { width: Math.min(100, t[m] / (g[m] || 1) * 100) + '%' } })), h('small', {}, Math.round(t[m]) < Math.round(g[m]) ? `باقي ${n0(g[m] - t[m])} جم` : 'اكتمل')))));

  // الوجبات
  root.append(h('div', { class: 'addrow' }, btn('pri foods', 'قائمة الأكلات', () => foodPicker(d, mealNow(), redo), 'meal'), btn('line calcb', 'بالجرام', () => gramSheet(redo), 'scale')));
  root.append(h('section', { class: 'card meals' }, Object.entries(MEALS).map(([k, name]) => {
    const it = list.filter(e => e.meal === k);
    return h('div', { class: 'meal' }, h('div', { class: 'mh' }, h('button', { type: 'button', class: 'mt', onclick: () => mealMenu(d, k, redo) }, h('b', {}, name), it.length ? h('span', {}, `${n0(sum(it).k)} سعرة`) : null, icon('more', 18)), ibtn('plus', `أضف إلى ${name}`, () => foodPicker(d, k, redo), 'add')),
      it.map(e => h('button', { type: 'button', class: 'ent', onclick: () => editEntry(d, e, redo) }, h('span', {}, e.name, h('small', {}, e.g ? `${n0(e.g)} جم` : 'إضافة سريعة')), h('b', {}, n0(e.k)))));
  })));

  const on = S.challenges.some(c => c.state === 'on'), ch = () => root.append(challengeCard(d, redo, go));
  if (on) ch();
  root.append(waterCard(d, redo));
  if (d === now && needBackup()) root.append(backupCard(redo));

  // البطاقات التابعة للهدف
  const cards = { cut: [weightCard, trainCard], keep: [avgCard, trainCard], bulk: [trainCard, weightCard] }[goal];
  for (const c of cards) root.append(c(redo, go));
  if (!on) ch();
}

export function weightSheet(done, date = dkey()) {
  const have = S.weights.find(x => x.d === date), f = field('الوزن', have?.kg ?? '', { unit: 'كجم', ph: String(S.weights.at(-1)?.kg ?? S.profile.kg) });
  sheet({ title: date === dkey() ? 'وزن اليوم' : `وزن ${relDay(date)}`, build: s => {
    s.body.append(f, h('p', { class: 'note' }, 'قِس صباحًا بعد دورة المياه وقبل الأكل، فتصير القراءات قابلة للمقارنة.'));
    s.buttons(have && btn('ghost bad', 'حذف', () => { setWeight(date, null); s.close(); done(); }, 'trash'), btn('pri', 'حفظ', () => { const v = parseNum(f.inp.value); if (!v || v < 25 || v > 400) return toast('اكتب وزنًا بين 25 و400 كجم.', { bad: true }); setWeight(date, Math.round(v * 10) / 10); s.close(); done(); toast(`سُجّل ${n1(v)} كجم`); }));
  } });
  setTimeout(() => f.inp.focus(), 60);
}
const card = (title, big, sub, act) => h('section', { class: 'card info' }, h('div', {}, h('h3', {}, title), h('b', { class: 'num' }, big), h('p', {}, sub)), act);

function weightCard(redo) {
  const tr = trend(S.weights), z = tr.at(-1);
  if (!z) return card('الوزن', n1(S.profile.kg) + ' كجم', 'سجّل وزنك لتشوف اتجاهه بعد أيام.', btn('line sm', 'سجّل', () => weightSheet(redo)));
  const past = tr.filter(x => x.d <= addDays(z.d, -7)).at(-1), ch = past ? z.t - past.t : null;
  return card('الوزن', n1(z.kg) + ' كجم', ch == null ? 'يظهر التغير الأسبوعي بعد 7 أيام من أول قياس.' : `الاتجاه ${signed(ch)} كجم عن قبل أسبوع. المتوقع من هدفك ${signed(S.goals.weekly)} كجم.`, btn('line sm', S.weights.some(x => x.d === dkey()) ? 'عدّل' : 'سجّل', () => weightSheet(redo)));
}
function avgCard() {
  const l = lastDays(addDays(dkey(), -1), 7).map(k => totals(k).k).filter(Boolean);
  if (!l.length) return card('متوسط الأسبوع', '—', 'يظهر بعد أن تسجّل يومًا كاملًا.');
  const a = l.reduce((x, y) => x + y, 0) / l.length; return card('متوسط آخر 7 أيام', n0(a) + ' سعرة', `${signed((a - S.goals.kcal) / S.goals.kcal * 100)}% عن هدفك، من ${l.length} أيام مسجّلة.`);
}
function trainCard(redo, go) {
  if (S.active) return card('تمرين جارٍ', S.active.name, 'لم تنهه بعد.', btn('pri sm', 'أكمل', () => go('train', true)));
  const ws = weekStart(dkey()), wk = S.workouts.filter(x => dkey(new Date(x.start)) >= ws), last = S.workouts[0];
  if (!last) return card('التمرين', 'ابدأ أول تمرين', 'اختر جدولًا جاهزًا أو ابدأ من الصفر.', btn('line sm', 'التمرين', () => go('train')));
  let pr = null; for (const x of last.ex) { const b = bestE(x), old = Math.max(0, ...S.workouts.slice(1).flatMap(y => y.ex.filter(q => q.eid === x.eid).map(bestE))); if (old && b > old && (!pr || b / old > pr.r)) pr = { r: b / old, n: exOf(x.eid).n }; }
  return card('هذا الأسبوع', wk.length ? count(wk.length, 'تمرين واحد', 'تمرينان', 'تمارين', 'تمرينًا') : 'بلا تمرين بعد', `آخرها ${last.name}، ${relDay(dkey(new Date(last.start)))}، وحجمه ${n0(volume(last))} كجم.` + (pr ? ` تقدّمت في ${pr.n}.` : ''), btn('line sm', 'التمرين', () => go('train')));
}
export const gramSheet = done => { const date = ui.date; gramCalc({ date, meal: mealNow(), onadd: (l, m) => { addEntries(date, l); for (const e of l) touchRecent({ id: e.fid }, e.qty, e.unit, e.ug); done(); toast(`أُضيفت ${count(l.length, 'صنف واحد', 'صنفان', 'أصناف')} إلى ${MEALS[m]}`); } }); };

function waterCard(d, redo) {
  const v = S.water[d] || 0, g = waterGoal();
  const put = x => { setWater(d, x); redo(); };
  return h('section', { class: 'card water' }, h('div', {}, h('h3', {}, 'الماء'), h('b', { class: 'num' }, `${n0(v)} مل`), h('small', {}, v >= g ? 'اكتمل هدف اليوم' : `من ${n0(g)}`)),
    h('div', { class: 'wb' }, ibtn('minus', 'أنقص كوب ماء', () => put(v - 250)), btn('line sm', 'كوب 250', () => put(v + 250), 'plus')),
    h('div', { class: 'mb' }, h('i', { class: 'bw', style: { width: Math.min(100, v / g * 100) + '%' } })));
}
// حذف التطبيق يحذف بياناته، فيُذكَّر المستخدم إن مرّ أسبوعان بلا نسخة وعنده أسبوع من التسجيل
export const needBackup = (now = Date.now()) => Object.keys(S.days).length >= 7 && now - (S.settings.lastBackup || 0) > 14 * 864e5 && now > (S.settings.nudge || 0);
const backupCard = redo => h('section', { class: 'card info' }, h('div', {}, h('h3', {}, 'النسخة الاحتياطية'), h('p', {}, 'بياناتك في هذا الجوال وحده. احفظ نسخة في «الملفات».')),
  h('div', { class: 'wb' }, btn('ghost sm', 'لاحقًا', () => { S.settings.nudge = Date.now() + 7 * 864e5; save('settings'); redo(); }), btn('line sm', 'صدّر', () => exportFile(redo))));

export const quickFood = done => foodPicker(ui.date, mealNow(), done);
