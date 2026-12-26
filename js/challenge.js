// شاشات التحديات: الاختيار والبدء والمتابعة والميدالية
import { h, n0, n1, signed, dkey, addDays, dayMonth, count, parseNum, uid } from './util.js';
import { S, save, recalc, totals, waterGoal } from './store.js';
import { sheet, btn, icon, seg, field, toast, confirm, closeAll } from './ui.js';
import { GOALS, targets, work } from './calc.js';
import { lineChart } from './visuals.js';
import { TPL, MEDALS, TASK, RANGE, PROT, review, goalAt, kgLimits, avgKg, endOf } from './challenge-math.js';
import { flight } from './sky.js';
import { ui } from './today.js';

const active = () => S.challenges.find(c => c.state === 'on');
const past = () => S.challenges.filter(c => c.state !== 'on');
const days = n => count(n, 'يوم واحد', 'يومين', 'أيام', 'يومًا');
const snap = d => ({ d, k: S.goals.kcal, p: S.goals.p, w: waterGoal(), t: S.profile.goal });
// تُستدعى مع كل رسم للشاشة: إن تغيّرت الأهداف سُجّل التغيير بتاريخه
export function syncGoals() {
  const c = active(); if (!c) return;
  const now = dkey(), s = snap(now < c.start ? c.start : now), z = c.g.at(-1);
  if (z.k === s.k && z.p === s.p && z.w === s.w && z.t === s.t) return;
  if (z.d === s.d) c.g[c.g.length - 1] = s; else c.g.push(s);
  save('challenges');
}
function facts() {
  const tr = new Set(S.workouts.filter(x => x.ex.some(e => work(e).length)).map(x => dkey(new Date(x.start)))), wg = new Set(S.weights.map(x => x.d));
  return d => { const t = totals(d); return { k: t.k, p: t.p, w: S.water[d] || 0, train: tr.has(d), weigh: wg.has(d) }; };
}
const look = c => review(c, c.stop || dkey(), facts(), S.weights);
// النسبة تُثبَّت عند إقفال التحدي حتى لا يغيّرها تعديل لاحق
const score = c => { const r = look(c), pct = c.res ? c.res.pct : r.pct; return { ...r, pct, medal: MEDALS.find(m => pct >= m[2]) || null }; };

// الميدالية قرص وزن بشريط، والرقم عدد أيام التحدي
const METAL = { gold: ['#fff0b8', '#e2ac2f', '#8f5c08', '#4a2f04'], silver: ['#ffffff', '#b4bdca', '#667081', '#2b313c'], bronze: ['#ffd9bd', '#bf7446', '#743716', '#3a1a08'] };
let gid = 0;
export function medal(kind, num, size = 96) {
  const m = METAL[kind], id = 'md' + gid++, C = (r, p) => h('circle', { cx: 50, cy: 78, r, ...p });
  const el = h('svg', { viewBox: '0 0 100 128', width: size, height: size * 1.28, class: 'medal' + (m ? '' : ' off'), 'aria-hidden': 'true' });
  if (m) el.append(h('defs', {}, h('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 1 }, [[0, m[0]], [0.5, m[1]], [1, m[2]]].map(([o, c]) => h('stop', { offset: o, 'stop-color': c })))));
  el.append(h('path', { d: 'M20 0h24l14 40H36z', class: 'rb1' }), h('path', { d: 'M80 0H56L42 40h22z', class: 'rb2' }));
  if (m) el.append(C(46, { fill: `url(#${id})` }), C(42, { fill: 'none', stroke: m[3], 'stroke-opacity': 0.35, 'stroke-width': 1.5 }), C(30, { fill: m[2], 'fill-opacity': 0.28 }), C(30, { fill: 'none', stroke: m[0], 'stroke-opacity': 0.8, 'stroke-width': 1.5 }));
  else el.append(C(45, { class: 'mo' }), C(30, { class: 'mo2' }));
  if (num) el.append(h('text', { x: 50, y: 87.5, 'text-anchor': 'middle', class: 'mdn', fill: m ? m[3] : null }, n0(num)));
  return el;
}
const track = pct => h('div', { class: 'mtr', role: 'img', 'aria-label': `حققت ${pct}% من الهدف. ${MEDALS.map(m => `ال${m[1]} عند ${m[2]}%`).join('، ')}` },
  h('div', { class: 'mtm' }, MEDALS.map(([k, , at]) => h('span', { style: { right: at + '%' } }, medal(pct >= at ? k : '', 0, 30), h('small', {}, at + '%')))), h('div', { class: 'mb' }, h('i', { class: 'bw', style: { width: pct + '%' } })));
const nextMedal = pct => { const m = [...MEDALS].reverse().find(x => pct < x[2]); return m ? `الميدالية ال${m[1]} عند ${m[2]}%.` : 'وصلت للميدالية الذهبية.'; };

const paceText = r => { if (r.pace == null) return nextMedal(r.pct); const m = MEDALS.find(x => r.pace >= x[2]); return `النسبة ترتفع مع الأيام. على مستواك الحالي تنتهي عند ${r.pace}%، ${m ? `وهي الميدالية ال${m[1]}` : 'والبرونزية تبدأ من 50%'}.`; };

// علامات اليوم: دائرة لكل التزام، تمتلئ عند اكتماله
function marks(c, r, d) {
  const x = r.days.find(q => q.d === d), w = r.weeks.find(q => q.from <= d && q.to >= d);
  const one = (k, ok, sub) => h('span', { class: 'mk' + (ok ? ' on' : '') }, h('i', { 'aria-label': ok ? 'مكتمل' : 'لم يكتمل' }, icon(ok ? 'check' : TASK[k][1], 20)), h('b', {}, TASK[k][0]), sub && h('small', {}, sub));
  return h('span', { class: 'mks' }, (x?.t || []).map(t => one(t.k, t.ok)), w?.needTrain > 0 && one('train', w.train >= w.needTrain, `${w.train} من ${w.needTrain}`), w?.needWeigh > 0 && one('weigh', w.weigh >= w.needWeigh, `${w.weigh} من ${w.needWeigh}`));
}
export const dayTag = d => { const c = active(); if (!c || d < c.start || d > endOf(c)) return ''; return ` · يوم ${review(c, d, () => ({}), []).no} من ${c.d}`; };

// بطاقة شاشة اليوم والتقدم
export function challengeCard(d, redo, go) {
  const c = active();
  if (!c) return h('section', { class: 'card info' }, h('div', {}, h('h3', {}, 'التحديات'), h('b', { class: 'num' }, { cut: 'تنشيف 90 يومًا', bulk: 'تضخيم 90 يومًا', keep: 'التزام التمرين' }[S.profile.goal]), h('p', {}, 'تربح ميدالية حسب نسبة ما تحققه من الهدف.')), btn('line sm', 'اختر تحديًا', () => hub(redo, go)));
  const r = look(c), now = dkey();
  if (r.phase === 'soon') return h('section', { class: 'card info' }, h('div', {}, h('h3', {}, 'التحدي'), h('b', { class: 'num' }, c.name), h('p', {}, c.start === addDays(now, 1) ? 'يبدأ غدًا.' : `يبدأ ${dayMonth(c.start)}.`)), btn('line sm', 'التفاصيل', () => detail(c, redo, go)));
  if (r.phase === 'over') return h('section', { class: 'card info over' }, medal('', c.d, 58), h('div', {}, h('h3', {}, c.name), h('b', { class: 'num' }, 'انتهى التحدي'), h('p', {}, 'سجّل ما نسيته من آخر يوم، ثم افتح نتيجتك.')), btn('pri sm', 'افتح النتيجة', () => close(c, 'done', redo, go)));
  const at = d >= c.start && d <= now ? d : now, x = r.days.find(q => q.d === at);
  return h('button', { type: 'button', class: 'card chc', onclick: () => detail(c, redo, go) },
    h('span', { class: 'cht' }, h('b', {}, c.name), h('small', {}, x.s === 'full' && x.t.length ? 'اكتمل اليوم' : `اليوم ${r.no} من ${c.d}`)),
    marks(c, r, at), h('span', { class: 'chp' }, h('span', { class: 'mb' }, h('i', { class: 'bw', style: { width: r.pct + '%' } })), h('small', {}, `${r.pct}% من الهدف`)), flight(r.days.indexOf(x) + 1, c.d));
}

// قائمة التحديات
export function hub(redo, go) {
  const s = sheet({ title: 'التحديات', full: true, build: s => {
    const c = active(), old = past(), r = c && look(c);
    if (c) s.body.append(h('button', { type: 'button', class: 'card chc', onclick: () => { s.close(); r.phase === 'over' ? close(c, 'done', redo, go) : detail(c, redo, go); } }, h('span', { class: 'cht' }, h('b', {}, c.name), h('small', {}, r.phase === 'on' ? `اليوم ${r.no} من ${c.d}` : r.phase === 'over' ? 'انتهى. افتح النتيجة' : 'لم يبدأ بعد')), h('span', { class: 'chp' }, h('span', { class: 'mb' }, h('i', { class: 'bw', style: { width: r.pct + '%' } })), h('small', {}, `${r.pct}% من الهدف`))));
    s.body.append(h('div', { class: 'mds' }, [...MEDALS].reverse().map(([k, n, at]) => h('div', {}, medal(k, 0, 46), h('b', {}, n), h('small', {}, `من ${at}%`)))), h('p', { class: 'txt' }, 'الميدالية تتحدد بنسبة ما حققته من هدف التحدي.'),
      h('h3', { class: 'sh2' }, c ? 'تحديات أخرى' : 'اختر تحديًا'), h('div', { class: 'progs' }, TPL.map(t => h('button', { type: 'button', class: 'card', onclick: async () => {
        if (c && !await confirm('عندك تحدٍّ جارٍ', `يتوقف «${c.name}» وتُحسب نسبته من مدته كاملة، ثم تختار التحدي الجديد.`, 'أوقفه', true)) return;
        if (c) { stop(c, 'quit'); redo(); s.render(); } setup(t, () => { s.close(); redo(); });
      } }, icon(t.ic, 20), h('b', {}, t.id === 'own' ? t.n : `${t.n} ${days(t.d)}`), h('small', {}, t.s)))));
    if (old.length) s.body.append(h('h3', { class: 'sh2' }, 'السابقة'), h('div', { class: 'progs' }, [...old].reverse().map(o => { const q = score(o); return h('button', { type: 'button', class: 'card pst', onclick: () => result(o, false, () => s.render(), go) }, medal(q.medal?.[0], 0, 34), h('b', {}, o.name), h('small', {}, `${q.pct}%، ${q.medal ? 'ميدالية ' + q.medal[1] : 'بلا ميدالية'}، بدأ ${dayMonth(o.start)}`)); })));
  } });
  return s;
}

// إعداد التحدي قبل البدء
function setup(t, done) {
  const p = S.profile, now = dkey(), v = { d: t.d, late: false, day: [...t.day], train: t.train, kg: null, name: '' };
  const goals = t.goal && t.goal !== p.goal ? targets({ ...p, goal: t.goal, rate: GOALS[t.goal].def }, p.tdee) : S.goals, kg0 = Math.round((avgKg(S.weights, now) ?? p.kg) * 10) / 10;
  const minor = t.goal === 'cut' && p.age < 18, thin = t.goal === 'cut' && kg0 - 0.5 <= 18.5 * (p.cm / 100) ** 2;
  if (minor || thin) return sheet({ title: t.n, build: s => { s.body.append(h('p', { class: 'txt' }, minor ? 'تحدي التنشيف لمن أكمل 18 سنة. جرّب تحدي التمرين أو البروتين.' : 'وزنك الآن عند الحد الأدنى للوزن الصحي لطولك، فلا نقترح لك تنشيفًا. راجع أخصائي تغذية إن أردت تغيير وزنك.')); s.foot.append(btn('pri', 'رجوع', () => s.close())); } });
  const lim = () => kgLimits(t.goal, kg0, p.cm, v.d), r1 = x => Math.round(x * 2) / 2;
  const sug = () => { const l = lim(); return Math.min(l.max, Math.max(l.min, r1(kg0 + goals.weekly * v.d / 7))); };
  const lo = () => Math.ceil(lim().min * 10 - 1e-6) / 10, hi = () => Math.floor(lim().max * 10 + 1e-6) / 10;
  sheet({ title: t.n, full: true, build: s => {
    const B = s.body, name = t.id === 'own' && field('اسم التحدي', v.name, { text: true, ph: 'مثلًا: 30 يومًا بلا انقطاع', max: 40, on: e => { v.name = e.target.value; } });
    const kg = t.goal && field('الوزن المستهدف', v.kg ?? n1(sug()), { unit: 'كجم', max: 5, on: e => { v.kg = e.target.value; } });
    B.append(h('p', { class: 'txt' }, t.s), ...[name].filter(Boolean),
      h('p', { class: 'lab' }, 'المدة'), seg([[30, '30 يومًا'], [60, '60 يومًا'], [90, '90 يومًا']], v.d, x => { v.d = x; v.kg = null; s.render(); }, 'المدة'),
      h('p', { class: 'lab' }, 'البداية'), seg([[false, 'اليوم'], [true, 'غدًا']], v.late, x => { v.late = x; }, 'البداية'));
    if (kg) B.append(kg, h('p', { class: 'note' }, `وزنك الآن ${n1(kg0)}. هدفك ${n0(goals.kcal)} سعرة في اليوم، والمتوقع منه نحو ${signed(goals.weekly)} كجم في الأسبوع. اختر بين ${n1(lo())} و${n1(hi())} كجم.`));
    if (t.day.length > 1) B.append(h('p', { class: 'lab' }, 'التزام كل يوم'), h('div', { class: 'opts' }, ['k', 'p', 'w'].map(k => h('button', { type: 'button', class: 'opt', role: 'checkbox', 'aria-checked': String(v.day.includes(k)), onclick: e => { v.day = v.day.includes(k) ? v.day.filter(x => x !== k) : ['k', 'p', 'w'].filter(x => x === k || v.day.includes(x)); e.currentTarget.setAttribute('aria-checked', String(v.day.includes(k))); } }, h('span', {}, h('b', {}, TASK[k][0]), h('small', {}, rule(k, { k: goals.kcal, p: goals.p, w: waterGoal(), t: t.goal || p.goal }))), icon('check', 20)))));
    if (t.train) B.append(h('p', { class: 'lab' }, 'التمارين في الأسبوع'), seg([...(t.day.length ? [[0, 'بلا']] : []), [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], v.train, x => { v.train = x; }, 'التمارين في الأسبوع'));
    if (t.weigh) B.append(h('p', { class: 'note' }, 'ومعها قياس وزن مرتين في الأسبوع.'));
    if (t.goal && t.goal !== p.goal) B.append(h('p', { class: 'warn' }, `هدفك في التطبيق الآن ${GOALS[p.goal].name} و${n0(S.goals.kcal)} سعرة. بدء التحدي يغيّره إلى ${GOALS[t.goal].name} و${n0(goals.kcal)} سعرة.`));
    if (t.goal === 'cut') B.append(h('p', { class: 'note' }, 'الحامل والمرضع ومن لديه حالة صحية يراجعون الطبيب قبل التنشيف.'));
    s.foot.append(btn('pri', 'ابدأ التحدي', () => {
      if (!v.day.length && !v.train) return toast('اختر التزامًا واحدًا على الأقل.', { bad: true });
      let k1 = null;
      if (kg) { k1 = parseNum(kg.inp.value); if (k1 == null || k1 < lo() || k1 > hi()) { kg.inp.focus(); return toast(`اكتب وزنًا بين ${n1(lo())} و${n1(hi())} كجم. خارجها أسرع من اللازم أو أبعد من الوزن الصحي.`, { bad: true }); } }
      if (t.goal && t.goal !== S.profile.goal) { S.profile.goal = t.goal; S.profile.rate = GOALS[t.goal].def; save('profile'); recalc(); }
      const start = v.late ? addDays(now, 1) : now;
      S.challenges.push({ id: uid(), tpl: t.id, name: v.name.trim() || (t.id === 'own' ? t.n : `${t.n} ${days(v.d)}`), d: v.d, start, goal: t.goal || null, day: v.day, train: v.train, weigh: t.weigh, ...(k1 ? { kg0, kg1: k1 } : {}), g: [snap(start)], state: 'on' });
      save('challenges'); s.close(); done(); toast(v.late ? 'يبدأ تحديك غدًا' : 'بدأ تحديك');
    }));
  } });
}
const rule = (k, g) => k === 'k' ? `بين ${n0(g.k * RANGE[g.t][0])} و${n0(g.k * RANGE[g.t][1])} سعرة` : k === 'p' ? `${n0(Math.ceil(g.p * PROT))} جم أو أكثر` : `${n0(g.w)} مل أو أكثر`;

const ST = { full: 'مكتمل', part: 'جزء منه', miss: 'فات', rest: 'راحة', next: 'لم يأتِ بعد' };
const grid = (c, r, open) => h('div', { class: 'dg' }, r.days.map((x, i) => h('button', { type: 'button', class: x.s + (x.now ? ' now' : ''), disabled: x.s === 'next' || !open, 'aria-label': `اليوم ${i + 1}، ${dayMonth(x.d)}، ${x.now && x.s !== 'full' ? 'جارٍ' : ST[x.s]}`, onclick: () => open(x.d) }, i + 1)));
const bars = r => h('div', { class: 'hbars ch5' }, r.tasks.map(t => h('div', {}, h('span', {}, TASK[t.k][0]), h('i', {}, h('b', { style: { width: t.done / t.total * 100 + '%' } })), h('em', {}, `${n0(t.done)} من ${n0(t.total)}`))));
function kgBox(c, r) {
  const w = S.weights.filter(x => x.d >= c.start && x.d <= (c.stop || endOf(c)));
  return h('section', { class: 'card' }, h('h2', {}, 'الوزن'), h('div', { class: 'stats' }, [['البداية', r.kg.from], ['الآن', r.kg.measured ? r.kg.now : null], ['الهدف', r.kg.to]].map(([n, v]) => h('div', {}, h('small', {}, n), h('b', { class: 'num' }, v == null ? '—' : n1(v))))),
    w.length > 1 ? lineChart(w.map(x => ({ d: x.d, v: x.kg })), { unit: 'كجم', from: w[0].d, to: w.at(-1).d, name: 'الوزن في التحدي' }) : '', h('p', { class: 'note' }, r.kg.measured ? 'رقم «الآن» متوسط قياساتك في آخر أسبوع.' : 'قِس وزنك بعد بدء التحدي ليظهر تقدمك.'));
}

function detail(c, redo, go) {
  sheet({ title: c.name, full: true, build: s => {
    const r = look(c), g = goalAt(c, dkey()), open = d => { closeAll(); ui.date = d; go('today', true); };
    s.body.append(h('div', { class: 'chh' }, medal(r.medal?.[0], c.d, 74), h('div', {}, h('b', { class: 'num' }, r.pct + '%'), h('span', {}, 'من الهدف'), h('small', {}, r.phase === 'soon' ? 'لم يبدأ بعد' : `اليوم ${r.no} من ${c.d}، ينتهي ${dayMonth(endOf(c))}`))), track(r.pct), h('p', { class: 'txt' }, paceText(r)),
      h('section', { class: 'card' }, h('h2', {}, 'الأيام'), h('p', { class: 'txt' }, headline(c, r)), grid(c, r, open), c.day.length ? h('p', { class: 'key dk' }, h('i', { class: 'full' }), 'مكتمل', h('i', { class: 'part' }), 'جزء منه', h('i', { class: 'miss' }), 'فات') : h('p', { class: 'key dk' }, h('i', { class: 'full' }), 'تمرين', h('i', { class: 'rest' }), 'راحة'), h('p', { class: 'note' }, 'اضغط يومًا فات لتفتحه وتكمل تسجيله.')),
      h('section', { class: 'card' }, h('h2', {}, 'الالتزام'), bars(r)));
    if (r.kg) s.body.append(kgBox(c, r));
    s.body.append(h('section', { class: 'card' }, h('h2', {}, 'كيف تُحسب'), h('ul', { class: 'mini' }, c.day.map(k => h('li', {}, h('span', {}, TASK[k][0]), h('span', {}, rule(k, g)))), c.train > 0 && h('li', {}, h('span', {}, 'التمرين'), h('span', {}, `${count(c.train, 'مرة', 'مرتان', 'مرات')} في الأسبوع`)), c.weigh > 0 && h('li', {}, h('span', {}, 'قياس الوزن'), h('span', {}, `${count(c.weigh, 'مرة', 'مرتان', 'مرات')} في الأسبوع`))),
      h('p', { class: 'note' }, r.kg ? 'نصف النسبة لمتوسط الالتزام، ونصفها لما قطعته نحو الوزن المستهدف. النزول أسرع من الهدف لا يزيدها.' : 'النسبة هي متوسط الالتزام على مدة التحدي كاملة.')));
    s.foot.append(btn('ghost bad', r.phase === 'soon' ? 'ألغِ التحدي' : 'أنهِ التحدي', async () => {
      if (r.phase === 'soon') { S.challenges = S.challenges.filter(x => x !== c); save('challenges'); s.close(); redo(); return toast('أُلغي التحدي'); }
      if (!await confirm('إنهاء التحدي', `نسبتك الآن ${r.pct}%، ${r.medal ? `فتأخذ الميدالية ال${r.medal[1]}` : 'وهي أقل من البرونزية'}. وجباتك وأوزانك تبقى كما هي.`, 'أنهِ التحدي', true)) return;
      s.close(); close(c, 'quit', redo, go);
    }));
  } });
}
const headline = (c, r) => !c.day.length ? `تمرّنت ${r.full ? days(r.full) : 'صفرًا'} من ${n0(r.past)} مضت.` : !r.past ? 'سجّل يومك الأول.' : `أكملت ${r.full ? days(r.full) : 'صفرًا'} من ${n0(r.past)} مضت${r.streak > 1 ? `، وآخر ${days(r.streak)} متتالية` : ''}.`;

function stop(c, state) { const r = look(c), now = dkey(), e = endOf(c); c.stop = now < e ? now : e; c.state = state; c.res = { pct: r.pct }; save('challenges'); }
function close(c, state, redo, go) { stop(c, state); redo(); result(c, true, redo, go); }

// النتيجة والميدالية
function result(c, fresh, redo, go) {
  const r = score(c), k = r.medal?.[0];
  sheet({ title: c.name, full: true, onclose: redo, build: s => {
    s.body.append(h('div', { class: 'win' + (fresh && k ? ' pop' : '') }, medal(k, c.d, 168), h('h2', {}, k ? `الميدالية ال${r.medal[1]}` : 'بلا ميدالية هذه المرة'), h('p', {}, k ? `حققت ${r.pct}% من هدفك.` : `حققت ${r.pct}% من هدفك، والبرونزية تبدأ من 50%.`)), track(r.pct),
      h('section', { class: 'card' }, h('h2', {}, 'الالتزام'), h('p', { class: 'txt' }, headline(c, r)), bars(r)));
    if (r.kg) s.body.append(kgBox(c, r));
    s.buttons(!fresh && btn('ghost bad', 'احذفه', async () => { if (await confirm('حذف التحدي', 'تُحذف نتيجته وميداليته. وجباتك وأوزانك تبقى.', 'احذف', true)) { S.challenges = S.challenges.filter(x => x !== c); save('challenges'); s.close(); } }, 'trash'), fresh && btn('line', 'تحدٍّ جديد', () => { s.close(); hub(redo, go); }), btn('pri', 'تم', () => s.close()));
  } });
}

// قسم التقدم: التحدي الجاري والميداليات
export function challengeSection(redo, go) {
  const won = past().map(c => [c, score(c)]).filter(x => x[1].medal), all = past().length;
  return [challengeCard(dkey(), redo, go), (won.length || active() || all) && h('section', { class: 'card' }, h('div', { class: 'ch' }, h('h2', {}, 'ميدالياتك'), btn('line sm', 'كل التحديات', () => hub(redo, go))),
    won.length ? h('div', { class: 'mds' }, won.slice(-6).reverse().map(([c, r]) => h('button', { type: 'button', 'aria-label': `الميدالية ال${r.medal[1]}، ${c.name}`, onclick: () => result(c, false, redo, go) }, medal(r.medal[0], c.d, 58), h('b', {}, r.medal[1]), h('small', {}, c.name)))) : h('p', { class: 'empty' }, 'أول ميدالية تظهر هنا بعد أن تنهي تحديًا بنسبة 50% أو أكثر.'))].filter(Boolean);
}
