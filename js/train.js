// التمرين: الجداول، والتمرين الجاري، ومؤقت الراحة، والسجل
import { h, selAll, n0, n1, n2, parseNum, uid, dkey, relDay, ago, dur, words, score, count, dayMonth } from './util.js';
import { S, save, clearActive, addWorkout, removeWorkout, exOf, lastPerf, exHistory, setText } from './store.js';
import { sheet, btn, ibtn, icon, chips, seg, field, toast, menu, confirm } from './ui.js';
import { e1rm, bestE, work, volume, loadBar } from './calc.js';
import { EX, MUSCLES, PROGRAMS } from './exercises.js';
import { barPlates, lineChart } from './visuals.js';
import { guideCard, coupon, CODE } from './guide.js';

const blank = () => ({ w: null, r: null, warm: false, done: false });
const allEx = () => [...S.customEx, ...EX];
const doneSets = w => w.ex.reduce((a, x) => a + work(x).length, 0);

export function trainView(root, redo, opts = {}) {
  if (S.active && opts.open) openActive(redo);
  root.append(h('header', { class: 'top' }, h('div', {}, h('h1', {}, 'التمرين'))));
  if (S.active) root.append(h('button', { type: 'button', class: 'card live', onclick: () => openActive(redo) }, h('span', {}, h('b', {}, S.active.name), h('small', {}, `بدأ ${relDay(dkey(new Date(S.active.start)))} · ${count(doneSets(S.active), 'مجموعة', 'مجموعتان', 'مجموعات')}`)), h('i', {}, 'أكمل'), icon('left', 18)));
  else root.append(btn('pri wide', 'ابدأ تمرينًا فارغًا', () => start({ name: 'تمرين حر', ex: [] }, redo), 'play'));

  root.append(h('div', { class: 'sec' }, h('h2', {}, 'جداولي'), btn('line sm', 'جدول جديد', () => routineEditor(null, redo), 'plus')));
  if (!S.routines.length) root.append(h('p', { class: 'txt' }, 'اختر برنامجًا جاهزًا وعدّله كما تريد، أو أنشئ جدولك.'), h('div', { class: 'progs' }, PROGRAMS.map(p => h('button', { type: 'button', class: 'card', onclick: () => { S.routines.push(...p.r.map(r => ({ id: uid(), name: r.name, ex: r.ex.map(x => ({ ...x })) }))); save('routines'); redo(); toast(`أُضيف برنامج ${p.name}`); } }, h('b', {}, p.name), h('small', {}, p.sub), icon('plus', 20)))));
  for (const r of S.routines) {
    const last = S.workouts.find(w => w.rid === r.id);
    root.append(h('section', { class: 'card rt' }, h('div', { class: 'rh' }, h('div', {}, h('b', {}, r.name), h('small', {}, last ? `آخر مرة ${ago(dkey(new Date(last.start)))}` : 'لم تتمرّنه بعد')), ibtn('more', `خيارات ${r.name}`, () => menu(r.name, [
      { ic: 'edit', t: 'عدّل الجدول', on: () => routineEditor(r, redo) },
      { ic: 'copy', t: 'انسخ الجدول', on: () => { S.routines.push({ ...JSON.parse(JSON.stringify(r)), id: uid(), name: r.name + ' (نسخة)' }); save('routines'); redo(); } },
      { ic: 'trash', t: 'احذف الجدول', bad: true, on: async () => { if (await confirm('حذف الجدول', `يُحذف جدول «${r.name}». تمارينك المسجّلة تبقى.`, 'حذف', true)) { S.routines = S.routines.filter(x => x !== r); save('routines'); redo(); } } }])))
    , h('p', {}, r.ex.map(x => `${exOf(x.eid).n} ${x.sets}`).join('، ') || 'بلا تمارين'), btn('sec-b wide', 'ابدأ', () => start(r, redo), 'play')));
  }

  root.append(h('div', { class: 'sec' }, h('h2', {}, 'السجل')));
  if (!S.workouts.length) root.append(h('p', { class: 'empty' }, 'تظهر هنا تمارينك بعد إنهائها.'));
  else {
    const box = h('div', { class: 'card hist' }), more = n => { box.replaceChildren(...S.workouts.slice(0, n).map(w => h('button', { type: 'button', class: 'ent', onclick: () => workoutSheet(w, redo) }, h('span', {}, w.name, h('small', {}, `${relDay(dkey(new Date(w.start)))} · ${dur(w.end - w.start)} · ${count(doneSets(w), 'مجموعة', 'مجموعتان', 'مجموعات')}`)), h('b', {}, n0(volume(w)), h('small', {}, ' كجم'))))); if (S.workouts.length > n) box.append(btn('ghost wide', 'أظهر أكثر', () => more(n + 20))); };
    more(8); root.append(box);
  }
  root.append(guideCard('تبي برنامجًا مرتبًا؟ في الدليل برامج تمرين جاهزة لكل يوم، ومعها دليل تغذية وأوراق متابعة.'));
}

async function start(r, redo) {
  if (S.active) { if (!await confirm('عندك تمرين جارٍ', `«${S.active.name}» لم ينتهِ بعد. بدء تمرين جديد يحذف مجموعاته.`, 'احذفه وابدأ', true)) return openActive(redo); await clearActive(); }
  S.active = { id: uid(), rid: r.id || null, name: r.name, start: Date.now(), restEnd: 0, restTotal: 0, ex: r.ex.map(x => ({ eid: x.eid, rest: x.rest, sets: Array.from({ length: x.sets }, blank) })) };
  save('active'); redo(); openActive(redo);
}

// ===== التمرين الجاري =====
let live = null, ac;
const beep = () => { if (S.settings.mute || !ac) return; for (const t of [0, .25, .5]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = t === .5 ? 1175 : 880; g.gain.setValueAtTime(0.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.4, ac.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + .2); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .22); } };
const unlock = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch { /* بلا صوت */ } };

export function openActive(redo) {
  if (live) return; const A = S.active; let wl, timer;
  const keep = () => save('active'), el = { time: h('b', { class: 'num' }), rest: h('div', { class: 'rest', hidden: true }) };
  const wake = async () => { try { if (document.visibilityState === 'visible') wl = await navigator.wakeLock?.request('screen'); } catch { /* غير مدعوم */ } };
  const rest = s => { if (!s) return; unlock(); A.restTotal = s; A.restEnd = Date.now() + s * 1000; keep(); tick(); };
  const rv = { t: h('b', { class: 'num' }), bar: h('i') };
  el.rest.append(rv.bar, h('button', { type: 'button', onclick: () => { A.restEnd -= 15000; keep(); tick(); } }, '−15'), h('span', {}, h('small', {}, 'راحة'), rv.t), h('button', { type: 'button', onclick: () => { A.restEnd += 15000; A.restTotal += 15; keep(); tick(); } }, '+15'), h('button', { type: 'button', class: 'skip', onclick: () => { A.restEnd = 0; keep(); tick(); } }, 'تخطَّ'));
  const tick = () => {
    el.time.textContent = dur(Date.now() - A.start);
    const l = A.restEnd - Date.now();
    if (A.restEnd && l <= 0) { const late = l < -3000; A.restEnd = 0; keep(); if (!late) { beep(); navigator.vibrate?.([200, 100, 200]); } toast(late ? 'انتهت الراحة وأنت خارج التطبيق.' : 'انتهت الراحة. ابدأ مجموعتك.'); }
    el.rest.hidden = !A.restEnd; if (A.restEnd) { rv.t.textContent = dur(l + 499); rv.bar.style.transform = `scaleX(${Math.max(0, l / (A.restTotal * 1000))})`; }
  };

  const exCard = (x, xi) => {
    const E = exOf(x.eid), prev = lastPerf(x.eid), time = E.k === 'time', box = h('section', { class: 'card ex' }), rowsEl = h('div', { class: 'sets' + (time ? ' t' : '') });
    const num = (s, key, ph, label) => h('input', { type: 'text', inputmode: 'decimal', maxlength: 6, 'aria-label': label, placeholder: ph, value: s[key] ?? '', oninput: e => { s[key] = parseNum(e.target.value); if (s.done && !(s.r > 0)) { s.done = false; draw(); } keep(); }, onfocus: selAll, onkeydown: e => e.key === 'Enter' && e.target.blur() });
    function draw() {
      rowsEl.replaceChildren(h('div', { class: 'sh' }, h('span', {}, 'مجموعة'), h('span', {}, 'السابق'), !time && h('span', {}, E.k === 'bw' ? 'إضافي' : 'كجم'), h('span', {}, time ? 'دقائق' : 'تكرار'), h('span', {}, 'تم')));
      let wn = 0;
      x.sets.forEach((s, i) => {
        if (!s.warm) wn++; const p = s.warm ? null : prev?.sets[wn - 1], before = s.warm ? null : x.sets.slice(0, i).filter(q => !q.warm && q.w != null).at(-1);
        // الفراغ يأخذ أداء المرة السابقة، أو المجموعة التي قبله
        const pw = p?.w ?? before?.w, pr = p?.r ?? before?.r;
        rowsEl.append(h('div', { class: 'set' + (s.done ? ' done' : '') },
          h('button', { type: 'button', class: 'sn' + (s.warm ? ' warm' : ''), 'aria-label': s.warm ? 'مجموعة إحماء، اضغط للخيارات' : `مجموعة ${wn}، اضغط للخيارات`, onclick: () => menu(s.warm ? 'إحماء' : `مجموعة ${wn}`, [{ ic: 'swap', t: s.warm ? 'اجعلها مجموعة أساسية' : 'اجعلها إحماء', sub: 'الإحماء لا يدخل في الحجم ولا الأرقام القياسية', on: () => { s.warm = !s.warm; keep(); draw(); } }, { ic: 'trash', t: 'احذف المجموعة', bad: true, on: () => { x.sets.splice(i, 1); keep(); draw(); } }]) }, s.warm ? 'إ' : wn),
          h('span', { class: 'pv' }, p ? setText(p, E.k) : '—'),
          !time && num(s, 'w', pw != null ? n2(pw) : E.k === 'bw' ? '0' : '', 'الوزن بالكيلو'), num(s, 'r', pr != null ? n1(pr) : '', time ? 'الدقائق' : 'التكرارات'),
          h('button', { type: 'button', class: 'ck', role: 'checkbox', 'aria-checked': String(s.done), 'aria-label': `أنهيت المجموعة ${s.warm ? 'الإحماء' : wn}`, onclick: () => {
            if (s.done) { s.done = false; keep(); return draw(); }
            if (s.r == null && pr != null) s.r = pr; if (s.w == null && pw != null) s.w = pw;
            if (!(s.r > 0)) return toast(time ? 'اكتب الدقائق أولًا.' : 'اكتب التكرارات أولًا.', { bad: true });
            if (E.k === 'wr' && s.w == null) return toast('اكتب الوزن أولًا.', { bad: true });
            s.done = true; keep(); draw(); if (!s.warm) pr_(); if (x.sets.some(q => !q.done) || A.ex.some(y => y !== x && y.sets.some(q => !q.done))) rest(s.warm ? Math.min(60, x.rest) : x.rest);
            function pr_() { const old = Math.max(0, ...exHistory(x.eid).map(q => bestE(q.ex)), ...x.sets.filter(q => q !== s && q.done && !q.warm).map(q => e1rm(q.w, q.r))), b = e1rm(s.w, s.r); if (prev && b > old + 1e-6) { toast(`رقم جديد في ${E.n}: ${setText(s, E.k)}`); } }
          } }, icon('check', 20))));
      });
    }
    draw();
    box.append(h('div', { class: 'eh' }, h('button', { type: 'button', class: 'et', onclick: () => exerciseSheet(x.eid) }, h('b', {}, E.n), h('small', {}, `${E.m}${E.q ? ' · ' + E.q : ''}${x.rest ? ` · راحة ${dur(x.rest * 1000)}` : ''}`)),
      E.q === 'بار' && ibtn('bar', 'أقراص البار', () => platesSheet(x.sets.find(s => !s.done)?.w ?? x.sets.findLast(s => s.w)?.w ?? prev?.sets[0]?.w ?? 60)),
      ibtn('more', `خيارات ${E.n}`, () => menu(E.n, [
        x.rest > 0 || !time ? { ic: 'timer', t: 'غيّر وقت الراحة', sub: dur(x.rest * 1000), on: () => restSheet(x.rest, v => { x.rest = v; keep(); draw_all(); }) } : null,
        { ic: 'chart', t: 'تاريخ التمرين', on: () => exerciseSheet(x.eid) },
        { ic: 'swap', t: 'استبدل التمرين', on: () => exPicker(id => { const n = exOf(id); Object.assign(x, { eid: id, rest: n.rest }); if (!x.sets.some(s => s.done)) x.sets = x.sets.map(blank); else x.sets = [blank(), blank(), blank()]; keep(); draw_all(); }, true) },
        xi > 0 && { ic: 'up', t: 'قدّمه', on: () => { A.ex.splice(xi - 1, 0, A.ex.splice(xi, 1)[0]); keep(); draw_all(); } },
        xi < A.ex.length - 1 && { ic: 'down', t: 'أخّره', on: () => { A.ex.splice(xi + 1, 0, A.ex.splice(xi, 1)[0]); keep(); draw_all(); } },
        { ic: 'trash', t: 'احذف من التمرين', bad: true, on: () => { A.ex.splice(xi, 1); keep(); draw_all(); } }]))),
    rowsEl, btn('ghost wide sm', 'أضف مجموعة', () => { x.sets.push(blank()); keep(); draw(); }, 'plus'));
    return box;
  };
  const listEl = h('div', { class: 'exs' });
  const draw_all = () => listEl.replaceChildren(...A.ex.map(exCard), !A.ex.length ? h('p', { class: 'empty' }, 'أضف أول تمرين لتبدأ.') : '');

  const vis = () => { if (document.visibilityState === 'visible') { wake(); tick(); } };
  live = sheet({
    title: A.name, full: true, cls: 'active', onclose: () => { live = null; clearInterval(timer); document.removeEventListener('visibilitychange', vis); wl?.release?.(); redo(); },
    build: s => {
      s.body.append(h('div', { class: 'meta' }, h('span', {}, icon('timer', 18), el.time), btn('pri sm', 'أنهِ التمرين', () => finish(s, redo))), listEl,
        h('div', { class: 'two' }, btn('line', 'أضف تمرينًا', () => exPicker(id => { const E = exOf(id), p = lastPerf(id); A.ex.push({ eid: id, rest: E.rest, sets: Array.from({ length: E.k === 'time' ? 1 : Math.min(8, p?.sets.length || 3) }, blank) }); keep(); draw_all(); }), 'plus'),
          btn('ghost bad', 'ألغِ التمرين', async () => { if (await confirm('إلغاء التمرين', 'تُحذف المجموعات التي سجّلتها في هذا التمرين.', 'ألغِ التمرين', true)) { await clearActive(); s.close(); } })));
      s.foot.append(el.rest); draw_all();
    },
  });
  timer = setInterval(tick, 250); tick(); wake(); document.addEventListener('visibilitychange', vis);
}

async function finish(s, redo) {
  const A = S.active, ex = A.ex.map(x => ({ eid: x.eid, rest: x.rest, sets: x.sets.filter(q => q.done) })).filter(x => x.sets.length);
  if (!ex.length) return toast('لا توجد مجموعة مكتملة. علّم مجموعة واحدة على الأقل.', { bad: true });
  const left = A.ex.reduce((a, x) => a + x.sets.filter(q => !q.done).length, 0);
  if (left && !await confirm('إنهاء التمرين', `بقيت ${count(left, 'مجموعة', 'مجموعتان', 'مجموعات')} لم تعلّمها، ولن تُحفظ.`, 'أنهِ التمرين')) return;
  const w = { id: A.id, rid: A.rid, name: A.name, start: A.start, end: Date.now(), ex };
  const prs = ex.filter(x => { const o = exHistory(x.eid); return o.length && bestE(x) > Math.max(...o.map(q => bestE(q.ex))) + 1e-6; });
  await addWorkout(w); await clearActive(); s.close();
  const r = S.routines.find(x => x.id === w.rid), shape = l => l.map(x => x.eid + ':' + (x.sets.length ?? x.sets)).join(), changed = r ? shape(A.ex) !== shape(r.ex) : true;
  sheet({ title: 'انتهى التمرين', build: q => {
    q.body.append(h('div', { class: 'stats' }, [['المدة', dur(w.end - w.start)], ['المجموعات', n0(doneSets(w))], ['الحجم', n0(volume(w)) + ' كجم']].map(([a, b]) => h('div', {}, h('small', {}, a), h('b', { class: 'num' }, b)))),
      prs.length ? h('div', { class: 'prs' }, h('h3', {}, 'أرقام جديدة'), prs.map(x => { const b = work(x).reduce((a, z) => (e1rm(z.w, z.r) > e1rm(a.w, a.r) ? z : a)); return h('p', {}, h('b', {}, exOf(x.eid).n), ` ${setText(b, exOf(x.eid).k)}`); })) : '');
    if (CODE && S.workouts.length === 1) q.body.append(h('div', { class: 'card store first' }, h('p', {}, 'هذا أول تمرين تسجّله. لك كود خصم على دليل الحديد، وتجده لاحقًا في «حسابي».'), coupon()));
    const ask = changed && A.ex.length;
    q.buttons(ask && btn('line', r ? 'حدّث الجدول' : 'احفظه جدولًا', () => { const e = A.ex.map(x => ({ eid: x.eid, sets: Math.max(1, x.sets.length), rest: x.rest })); if (r) { r.ex = e; save('routines'); q.close(); redo(); toast(`حُدّث جدول ${r.name}`); } else { q.close(); routineEditor({ name: '', ex: e }, redo, true); } }), btn('pri', 'تم', () => q.close()));
  } });
}

function restSheet(v, on) { const s = sheet({ title: 'وقت الراحة', build: s => s.body.append(chips([0, 45, 60, 75, 90, 120, 150, 180, 240, 300].map(x => [x, x ? dur(x * 1000) : 'بدون']), v, x => { s.close(); on(x); }, 'وقت الراحة')) }); return s; }

function platesSheet(w0) {
  let w = w0, bar = S.settings.bar ?? 20; const out = h('div'), f = field('الوزن الكلي', n2(w).replace(/,/g, ''), { unit: 'كجم', on: e => { w = parseNum(e.target.value) || 0; show(); } });
  const show = () => { const r = loadBar(w, bar), c = {}; r.out.forEach(p => { c[p] = (c[p] || 0) + 1; }); out.replaceChildren(barPlates(r.out.slice(0, 14)), h('p', { class: 'platetxt' }, r.left < 0 ? 'الوزن أقل من وزن البار.' : r.out.length ? ['كل جهة: ', Object.entries(c).sort((a, b) => b[0] - a[0]).map(([p, n]) => h('b', {}, n > 1 ? `${n}×${p}` : p))] : 'البار وحده.'), r.left > 0 ? h('p', { class: 'note' }, `بقي ${n2(r.left * 2)} كجم لا تغطيه الأقراص.`) : ''); };
  sheet({ title: 'أقراص البار', build: s => { s.body.append(f, h('p', { class: 'lab' }, 'وزن البار'), seg([[20, '20'], [15, '15'], [10, '10'], [7, '7']], bar, v => { bar = v; S.settings.bar = v; save('settings'); show(); }, 'وزن البار'), out); show(); } });
}

export function exPicker(on, single) {
  let q = '', m = null; const list = h('div', { class: 'list' }), inp = h('input', { type: 'search', placeholder: 'ابحث عن تمرين', 'aria-label': 'ابحث عن تمرين', autocomplete: 'off', oninput: e => { q = e.target.value; show(); } });
  const show = () => {
    const w = words(q), l = allEx().filter(e => !m || e.m === m).map(e => [w.length ? score(words(`${e.n} ${e.en} ${e.m} ${e.q || ''}`), w) : 1, e]).filter(x => x[0]).sort((a, b) => b[0] - a[0]);
    list.replaceChildren(...l.map(([, e]) => h('div', { class: 'row' }, h('button', { type: 'button', class: 'main', onclick: () => { on(e.id); if (single) s.close(); else toast(`أُضيف ${e.n}`); } }, h('b', {}, e.n), h('small', {}, [e.m, e.q, e.en].filter(Boolean).join(' · '))), ibtn('chart', `تاريخ ${e.n}`, () => exerciseSheet(e.id)))), l.length ? '' : h('p', { class: 'empty' }, 'لا يوجد تمرين بهذا الاسم.'), btn('line wide', 'أنشئ تمرينًا', () => customExercise(q, e => { on(e.id); if (single) s.close(); else { toast(`أُضيف ${e.n}`); show(); } }), 'plus'));
  };
  const s = sheet({ title: single ? 'اختر تمرينًا' : 'أضف تمارين', full: true, build: s => { s.body.append(h('div', { class: 'stick' }, h('div', { class: 'srch' }, icon('search', 20), inp), chips([[null, 'الكل'], ...MUSCLES.map(x => [x, x])], m, v => { m = v; show(); }, 'العضلة')), list); if (!single) s.foot.append(btn('pri', 'تم', () => s.close())); show(); } });
}
function customExercise(name, on) {
  let m = 'صدر', k = 'wr'; const n = field('الاسم', name, { text: true });
  sheet({ title: 'تمرين جديد', build: s => { s.body.append(n, h('p', { class: 'lab' }, 'العضلة'), chips(MUSCLES.map(x => [x, x]), m, v => { m = v; }, 'العضلة'), h('p', { class: 'lab' }, 'طريقة التسجيل'), seg([['wr', 'وزن وتكرار'], ['bw', 'وزن الجسم'], ['time', 'دقائق']], k, v => { k = v; }, 'طريقة التسجيل')); s.foot.append(btn('pri', 'حفظ', () => { const v = n.inp.value.trim(); if (!v) return toast('اكتب اسم التمرين.', { bad: true }); const e = { id: 'x' + uid(), n: v, en: '', m, k, rest: k === 'time' ? 0 : 90 }; S.customEx.unshift(e); save('customEx'); s.close(); on(e); })); } });
}

export function exerciseSheet(eid) {
  const E = exOf(eid), H = exHistory(eid);
  sheet({ title: E.n, build: s => {
    s.body.append(h('p', { class: 'note' }, [E.en, E.m, E.q].filter(Boolean).join(' · ')));
    if (!H.length) return s.body.append(h('p', { class: 'empty' }, 'لا يوجد أداء سابق لهذا التمرين.'));
    const pts = [...H].reverse().map(x => ({ d: x.d, v: bestE(x.ex) })).filter(p => p.v);
    if (pts.length) s.body.append(h('p', { class: 'lab' }, 'أفضل تقدير لأعلى تكرار واحد: ', h('b', {}, `${n1(Math.max(...pts.map(p => p.v)))} كجم`)));
    if (pts.length > 1) s.body.append(lineChart(pts, { unit: 'كجم', from: pts[0].d, to: pts.at(-1).d, name: 'أعلى تكرار واحد المقدّر' }));
    s.body.append(h('ul', { class: 'mini' }, H.slice(0, 12).map(x => h('li', {}, h('span', {}, relDay(x.d)), h('span', { class: 'ss' }, work(x.ex).map(q => h('bdi', { dir: 'ltr' }, setText(q, E.k))))))));
  } });
}

function workoutSheet(w, redo) {
  sheet({ title: w.name, build: s => {
    s.body.append(h('p', { class: 'note' }, `${relDay(dkey(new Date(w.start)))}، ${dayMonth(dkey(new Date(w.start)))} · ${dur(w.end - w.start)} · الحجم ${n0(volume(w))} كجم`), h('ul', { class: 'mini' }, w.ex.map(x => h('li', {}, h('span', {}, exOf(x.eid).n), h('span', { class: 'ss' }, x.sets.map(q => h('bdi', { dir: 'ltr', class: q.warm ? 'dim' : '' }, setText(q, exOf(x.eid).k))))))));
    s.foot.append(btn('ghost bad', 'حذف', () => { removeWorkout(w); s.close(); redo(); toast('حُذف التمرين', { act: 'تراجع', on: async () => { await addWorkout(w); redo(); } }); }, 'trash'), btn('pri', 'كرّره', () => { s.close(); start({ id: w.rid, name: w.name, ex: w.ex.map(x => ({ eid: x.eid, rest: x.rest, sets: x.sets.length })) }, redo); }, 'play'));
  } });
}

function routineEditor(r, redo, isNew) {
  const d = r ? JSON.parse(JSON.stringify(r)) : { name: '', ex: [] }, n = field('اسم الجدول', d.name, { text: true, ph: 'مثلًا: صدر وترايسبس' }), list = h('div', { class: 'list' });
  const show = () => list.replaceChildren(...d.ex.map((x, i) => h('div', { class: 'row re' }, h('div', { class: 'main' }, h('b', {}, exOf(x.eid).n), h('div', { class: 'stp' }, ibtn('minus', 'أنقص مجموعة', () => { x.sets = Math.max(1, x.sets - 1); show(); }, 'sm'), h('span', {}, count(x.sets, 'مجموعة', 'مجموعتان', 'مجموعات')), ibtn('plus', 'زد مجموعة', () => { x.sets = Math.min(12, x.sets + 1); show(); }, 'sm'), h('button', { type: 'button', class: 'lnk', onclick: () => restSheet(x.rest, v => { x.rest = v; show(); }) }, x.rest ? `راحة ${dur(x.rest * 1000)}` : 'بلا راحة'))),
    ibtn('more', `خيارات ${exOf(x.eid).n}`, () => menu(exOf(x.eid).n, [i > 0 && { ic: 'up', t: 'قدّمه', on: () => { d.ex.splice(i - 1, 0, d.ex.splice(i, 1)[0]); show(); } }, i < d.ex.length - 1 && { ic: 'down', t: 'أخّره', on: () => { d.ex.splice(i + 1, 0, d.ex.splice(i, 1)[0]); show(); } }, { ic: 'trash', t: 'احذفه من الجدول', bad: true, on: () => { d.ex.splice(i, 1); show(); } }])))), d.ex.length ? '' : h('p', { class: 'empty' }, 'أضف تمارين الجدول.'));
  sheet({ title: r && !isNew ? 'تعديل الجدول' : 'جدول جديد', full: true, build: s => {
    s.body.append(n, list, btn('line wide', 'أضف تمارين', () => exPicker(id => { d.ex.push({ eid: id, sets: 3, rest: exOf(id).rest }); show(); }), 'plus')); show();
    s.foot.append(btn('pri', 'حفظ الجدول', () => { d.name = n.inp.value.trim(); if (!d.name) return toast('اكتب اسم الجدول.', { bad: true }); if (!d.ex.length) return toast('أضف تمرينًا واحدًا على الأقل.', { bad: true }); if (d.id) Object.assign(r, d); else S.routines.push({ ...d, id: uid() }); save('routines'); s.close(); redo(); }));
  } });
}
