// حسابي: البيانات والأهداف والمظهر والنسخة الاحتياطية، ومعها شاشة البداية
import { h, n0, n1, signed, parseNum, dkey, ago } from './util.js';
import { S, save, recalc, setWeight, exportData, checkBackup, restore, wipe, waterGoal } from './store.js';
import { sheet, btn, icon, seg, field, toast, confirm } from './ui.js';
import { ACT, GOALS, targets } from './calc.js';
import { guideCard, about } from './guide.js';
import { pageTop, bird, ridge } from './sky.js';

export const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export function applyTheme() {
  const t = S.settings.theme || 'auto', dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#040b22' : '#0c2f9e';
}
const opt = (sel, on, t, sub) => h('button', { type: 'button', class: 'opt', role: 'radio', 'aria-checked': String(sel), onclick: on }, h('span', {}, h('b', {}, t), sub && h('small', {}, sub)), icon('check', 20));
const num = (f, a, b, msg) => { const v = parseNum(f.inp.value); if (v == null || v < a || v > b) { toast(msg, { bad: true }); f.inp.focus(); return null; } return v; };

// أسماء الأزرار من صفحتي المساعدة الرسميتين لـ Apple وGoogle
const STEPS = {
  ios: ['افتح الرابط في Safari. إذا فتحته من إنستقرام أو تيك توك فاختر من قائمته «فتح في المتصفح».', 'اضغط زر المشاركة، وهو مربع فيه سهم للأعلى. إن لم تجده فهو داخل زر القائمة بجانب عنوان الموقع.', 'انزل واختر «إضافة إلى الشاشة الرئيسية».', 'اترك خيار «فتح كتطبيق ويب» مفعّلًا، ثم اضغط «إضافة».', 'افتح «شامخ» من الأيقونة وأدخل بياناتك هناك.'],
  android: ['افتح الرابط في Chrome. إذا فتحته من إنستقرام أو تيك توك فاختر من قائمته «فتح في المتصفح».', 'اضغط النقاط الثلاث بجانب عنوان الموقع.', 'اختر «التثبيت وإنشاء اختصار». في النسخ الأقدم اسمه «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».', 'اضغط «تثبيت».', 'افتح «شامخ» من الأيقونة.'],
};
export const installSteps = () => {
  const list = h('ol', { class: 'steps' }), show = k => list.replaceChildren(...STEPS[k].map(x => h('li', {}, x))), k = isIOS ? 'ios' : 'android';
  show(k); return h('div', { class: 'inst' }, seg([['ios', 'آيفون'], ['android', 'أندرويد']], k, show, 'نوع الجوال'), list);
};

// شاشة البداية
export function onboarding(root, done) {
  const d = { sex: 'm', age: '', cm: '', kg: '', act: 1.375, goal: 'cut', rate: 0.2 }; let step = isIOS && !installed() ? 0 : 1;
  const draw = () => {
    root.replaceChildren(); const box = h('div', { class: 'onb' }); root.append(box);
    const next = (t, on, back) => box.append(h('div', { class: 'onf' }, back && btn('ghost', 'رجوع', () => { step--; draw(); }), btn('pri', t, on)));
    if (step > 1) box.append(h('div', { class: 'dots', 'aria-label': `الخطوة ${step - 1} من 3` }, [2, 3, 4].map(i => h('i', { class: i <= step ? 'on' : '' }))));
    if (step === 0) {
      box.append(h('img', { src: 'icons/shamikh-192.png', alt: '', class: 'logo' }), h('h1', {}, 'ثبّت شامخ أولًا'), h('p', { class: 'txt' }, 'التطبيق على الشاشة الرئيسية له ذاكرة منفصلة عن Safari. ما تسجّله هنا لا ينتقل إليه.'), installSteps());
      next('أكمل في المتصفح', () => { step = 1; draw(); });
    } else if (step === 1) {
      box.append(h('div', { class: 'onsky sky' }, ridge(), bird()), h('h1', { class: 'brand' }, 'شامخ'), h('p', { class: 'by' }, 'من دليل الحديد'), h('p', { class: 'txt' }, 'سجّل أكلك وتمارينك ووزنك في مكان واحد. بياناتك تبقى في جوالك، بلا حساب وبلا إعلانات.'));
      next('ابدأ', () => { step = 2; draw(); });
      box.append(btn('ghost', 'عندي نسخة احتياطية', () => importFile(done)));
    } else if (step === 2) {
      const a = field('العمر', d.age, { unit: 'سنة', max: 3 }), c = field('الطول', d.cm, { unit: 'سم', max: 5 }), w = field('الوزن', d.kg, { unit: 'كجم', max: 5 });
      box.append(h('h1', {}, 'بياناتك'), h('p', { class: 'txt' }, 'تُستعمل لحساب سعراتك فقط.'), seg([['m', 'رجل'], ['f', 'امرأة']], d.sex, v => { d.sex = v; }, 'الجنس'), a, c, w);
      next('التالي', () => { const x = num(a, 13, 100, 'اكتب عمرًا بين 13 و100.'); if (x == null) return; const y = num(c, 120, 230, 'اكتب الطول بالسنتيمتر، بين 120 و230.'); if (y == null) return; const z = num(w, 30, 300, 'اكتب وزنًا بين 30 و300 كجم.'); if (z == null) return; Object.assign(d, { age: x, cm: y, kg: z }); step++; draw(); }, true);
    } else if (step === 3) {
      box.append(h('h1', {}, 'نشاطك في الأسبوع'), h('div', { class: 'opts', role: 'radiogroup' }, Object.entries(ACT).map(([k, [t, s]]) => opt(d.act === +k, () => { d.act = +k; draw(); }, t, s))));
      next('التالي', () => { step++; draw(); }, true);
    } else {
      const t = targets(d), G = GOALS[d.goal];
      box.append(h('h1', {}, 'هدفك'), seg(Object.entries(GOALS).map(([k, v]) => [k, v.name]), d.goal, v => { d.goal = v; d.rate = GOALS[v].def; draw(); }, 'الهدف'), d.goal !== 'keep' && !t.minor && seg(Object.entries(G.rates).map(([k, v]) => [+k, v]), d.rate, v => { d.rate = v; draw(); }, 'السرعة'), summary(t));
      next('ابدأ التسجيل', async () => { S.profile = { ...d }; await save('profile'); S.goals = { ...t, auto: true }; await save('goals'); setWeight(dkey(), d.kg); navigator.storage?.persist?.(); done(); }, true);
    }
    scrollTo(0, 0);
  };
  draw();
}
const summary = t => h('div', { class: 'card sumry' }, h('div', { class: 'hl' }, h('b', { class: 'num' }, n0(t.kcal)), h('span', {}, 'سعرة في اليوم', h('small', {}, `حرقك المقدّر ${n0(t.tdee)}${Math.abs(t.weekly) > 0.02 ? `، والمتوقع ${signed(t.weekly)} كجم في الأسبوع` : ''}`))),
  h('div', { class: 'stats' }, [['p', 'بروتين', t.p], ['c', 'كارب', t.c], ['f', 'دهون', t.f]].map(([c, n, v]) => h('div', {}, h('small', {}, h('i', { class: 'd' + c }), n), h('b', { class: 'num' }, `${n0(v)} جم`)))),
  t.minor && h('p', { class: 'warn' }, 'عمرك أقل من 18، فلم يُحسب لك عجز. راجع طبيبًا أو أخصائي تغذية قبل تقليل السعرات.'), t.floored && h('p', { class: 'warn' }, `رُفع الهدف إلى ${n0(t.kcal)} حتى لا يقل كثيرًا. راجع أخصائي تغذية إن أردت أقل منه.`),
  h('p', { class: 'note' }, 'تقدير من معادلة Mifflin–St Jeor، وخطؤه قد يصل إلى مئات السعرات. يتحسن بعد أسبوعين من التسجيل.'));

const li = (ic, t, v, on, bad) => h('button', { type: 'button', class: 'li' + (bad ? ' bad' : ''), onclick: on }, icon(ic, 20), h('span', {}, t), v && h('em', {}, v), icon('left', 16));
export function meView(root, redo) {
  const p = S.profile, g = S.goals;
  root.append(pageTop('حسابي'));
  root.append(summary(g));
  root.append(h('section', { class: 'card lst' }, li('bolt', 'الهدف', `${GOALS[p.goal].name}${p.goal !== 'keep' ? `، ${GOALS[p.goal].rates[p.rate] || ''}` : ''}`, () => goalSheet(redo)), li('user', 'بياناتي', `${n1(p.kg)} كجم، ${n0(p.cm)} سم`, () => profileSheet(redo)), li('edit', 'عدّل الأرقام يدويًا', g.auto ? 'محسوبة' : 'يدوية', () => manualSheet(redo)), li('water', 'هدف الماء', `${n0(waterGoal())} مل`, () => waterSheet(redo))));
  root.append(guideCard('دليل رقمي بالعربي والإنجليزي للتمرين والتغذية. فيه برامج تمرين جاهزة، وشرح لحساب السعرات والبروتين، وأوراق متابعة. له نسخة للرجال ونسخة للنساء.'));
  root.append(h('h2', { class: 'sh2' }, 'المظهر'), seg([['auto', 'حسب الجوال'], ['light', 'فاتح'], ['dark', 'داكن']], S.settings.theme || 'auto', v => { S.settings.theme = v; save('settings'); applyTheme(); }, 'المظهر'));
  root.append(h('h2', { class: 'sh2' }, 'صوت انتهاء الراحة'), seg([[false, 'مفعّل'], [true, 'صامت']], !!S.settings.mute, v => { S.settings.mute = v; save('settings'); }, 'الصوت'));
  const lb = S.settings.lastBackup;
  root.append(h('h2', { class: 'sh2' }, 'النسخة الاحتياطية'), h('p', { class: 'txt' }, 'بياناتك محفوظة في هذا الجوال وحده. حذف التطبيق يحذفها، فاحفظ نسخة في «الملفات» كل فترة.'),
    h('section', { class: 'card lst' }, li('share', 'صدّر نسخة', lb ? ago(dkey(new Date(lb))) : 'لم تُصدَّر', () => exportFile(redo)), li('file', 'استورد نسخة', '', () => importFile(redo)), li('trash', 'امسح كل البيانات', '', async () => { if (await confirm('مسح كل البيانات', 'تُحذف وجباتك وتمارينك وأوزانك من هذا الجوال، ولا يمكن استرجاعها إلا من نسخة احتياطية.', 'امسح الكل', true)) { await wipe(); applyTheme(); redo(); } }, true)));
  root.append(h('section', { class: 'card lst' }, !installed() && li('plus', 'خطوات التثبيت', '', () => sheet({ title: 'تثبيت التطبيق', build: s => s.body.append(installSteps()) })), li('meal', 'مصادر القيم الغذائية', '', sources), li('user', 'عن شامخ', '', about)));
  root.append(h('p', { class: 'note mid' }, 'الأرقام تقديرية للمتابعة الشخصية، ولا تغني عن الطبيب أو أخصائي التغذية. من لديه حالة صحية يراجع طبيبه أولًا.'));
}
function waterSheet(redo) {
  const f = field('هدف اليوم', waterGoal(), { unit: 'مل', max: 5 });
  sheet({ title: 'هدف الماء', build: s => { s.body.append(f, h('p', { class: 'note' }, 'الافتراضي 2,000 مل للرجل و1,600 مل للمرأة. زده مع الحر والتمرين.')); s.foot.append(btn('pri', 'حفظ', () => { const v = num(f, 500, 6000, 'اكتب رقمًا بين 500 و6000.'); if (v == null) return; S.settings.water = Math.round(v); save('settings'); s.close(); redo(); toast('حُفظ هدف الماء'); })); } });
}
function goalSheet(redo) {
  const d = { ...S.profile }; sheet({ title: 'الهدف', build: s => {
    const t = targets(d, d.tdee); s.body.append(seg(Object.entries(GOALS).map(([k, v]) => [k, v.name]), d.goal, v => { d.goal = v; d.rate = GOALS[v].def; s.render(); }, 'الهدف'), d.goal !== 'keep' && !t.minor ? seg(Object.entries(GOALS[d.goal].rates).map(([k, v]) => [+k, v]), d.rate, v => { d.rate = v; s.render(); }, 'السرعة') : '', summary(t));
    s.foot.append(btn('pri', 'حفظ', () => { S.profile = d; save('profile'); recalc(); s.close(); redo(); toast('حُدّثت أهدافك'); }));
  } });
}
function profileSheet(redo) {
  const p = { ...S.profile }, a = field('العمر', p.age, { unit: 'سنة', max: 3 }), c = field('الطول', p.cm, { unit: 'سم', max: 5 }), w = field('الوزن', p.kg, { unit: 'كجم', max: 5 });
  sheet({ title: 'بياناتي', build: s => {
    s.body.append(seg([['m', 'رجل'], ['f', 'امرأة']], p.sex, v => { p.sex = v; }, 'الجنس'), h('div', { class: 'three' }, a, c, w), h('p', { class: 'lab' }, 'النشاط'), h('div', { class: 'opts', role: 'radiogroup' }, Object.entries(ACT).map(([k, [t, q]]) => opt(p.act === +k, e => { p.act = +k; for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); }, t, q))),
      p.tdee ? h('p', { class: 'note' }, `أهدافك مبنية على حرقك الفعلي ${n0(p.tdee)}. تغيير النشاط يعيد الحساب بالمعادلة.`) : '');
    s.foot.append(btn('pri', 'حفظ', () => {
      const x = num(a, 13, 100, 'اكتب عمرًا بين 13 و100.'); if (x == null) return; const y = num(c, 120, 230, 'اكتب الطول بين 120 و230 سم.'); if (y == null) return; const z = num(w, 30, 300, 'اكتب وزنًا بين 30 و300 كجم.'); if (z == null) return;
      if (p.act !== S.profile.act) delete p.tdee; const kg0 = S.profile.kg; S.profile = { ...p, age: x, cm: y, kg: z }; save('profile'); if (z !== kg0) setWeight(dkey(), z); if (S.goals.auto) recalc(); s.close(); redo(); toast(S.goals.auto ? 'حُفظت بياناتك وحُدّثت أهدافك' : 'حُفظت بياناتك. أهدافك اليدوية لم تتغير.');
    }));
  } });
}
function manualSheet(redo) {
  const g = S.goals, sum = h('p', { class: 'note' }), v = () => [k, p, c, f].map(x => parseNum(x.inp.value));
  const on = () => { const [K, P, C, F] = v(), t = (P || 0) * 4 + (C || 0) * 4 + (F || 0) * 9; sum.textContent = `مجموع الماكروز ${n0(t)} سعرة${K && Math.abs(t - K) > 50 ? `، وهدف السعرات ${n0(K)}. الفرق ${signed(t - K)}.` : '.'}`; };
  const k = field('السعرات', g.kcal, { unit: 'سعرة', on }), p = field('بروتين', g.p, { unit: 'جم', on }), c = field('كارب', g.c, { unit: 'جم', on }), f = field('دهون', g.f, { unit: 'جم', on });
  sheet({ title: 'الأهداف اليدوية', build: s => {
    s.body.append(k, h('div', { class: 'three' }, p, c, f), sum); on();
    s.buttons(!g.auto && btn('ghost', 'ارجع للمحسوبة', () => { recalc(); s.close(); redo(); }), btn('pri', 'حفظ', () => { const [K, P, C, F] = v(); if (!K || K < 800 || K > 8000) return toast('اكتب سعرات بين 800 و8000.', { bad: true }); if ([P, C, F].some(x => x == null || x > 1500)) return toast('اكتب البروتين والكارب والدهون بالجرام.', { bad: true }); S.goals = { ...g, kcal: K, p: P, c: C, f: F, weekly: g.tdee ? (K - g.tdee) * 7 / 7700 : 0, auto: false, floored: false }; save('goals'); s.close(); redo(); toast('حُفظت أهدافك'); }));
  } });
}
const sources = () => sheet({ title: 'مصادر القيم الغذائية', build: s => s.body.append(h('div', { class: 'srcs' },
  h('h3', {}, 'الأطعمة العامة'), h('p', {}, 'USDA FoodData Central، مجموعة SR Legacy. ملكية عامة.'),
  h('h3', {}, 'الأكلات السعودية'), h('p', {}, 'جداول تركيب الأغذية السعودية، الهيئة العامة للغذاء والدواء. قيمها من تحليل مخبري، والألياف محسوبة ضمن الكارب.'), h('p', {}, 'المندي والثريد والمدوس من دراسة Basaqr وآخرين، 2025، Frontiers in Nutrition، 12:1658078، رخصة CC BY 4.0.'), h('p', {}, 'أوزان الأطباق 250 و350 و500 جم أمثلة وليست من المصدر. زِن طبقك إن أردت دقة أعلى، فطبخة بيتك قد تختلف بالسمن واللحم.'),
  h('h3', {}, 'المنتجات المعلّبة'), h('p', {}, 'Open Food Facts، رخصة ODbL. يدخل بياناتها المستخدمون، فقارنها بالملصق. لا يُرسل إلا نص البحث أو رقم الباركود.'),
  h('h3', {}, 'الماء'), h('p', {}, 'الهيئة الأوروبية لسلامة الغذاء (EFSA)، 2010: 2.5 لتر من الماء الكلي للرجل و2 لتر للمرأة. حسبنا 80% منها للشرب، والباقي يأتي من الأكل.'),
  h('h3', {}, 'الحسابات'), h('p', {}, 'الحرق الأساسي من معادلة Mifflin–St Jeor (1990)، وأعلى تكرار واحد من معادلة Epley، وتغير كيلو من الوزن يعادل نحو 7700 سعرة.')) ) });

export async function exportFile(redo) {
  const name = `shamikh-${dkey()}.json`, txt = JSON.stringify(await exportData()), ok = () => { S.settings.lastBackup = Date.now(); save('settings'); redo(); toast('صُدّرت النسخة'); };
  const file = new File([txt], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); ok(); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = h('a', { href: URL.createObjectURL(file), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); ok();
}
function importFile(done) {
  const i = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const f = i.files[0]; i.remove(); if (!f) return;
    let r; try { if (f.size > 5e7) throw 0; r = checkBackup(JSON.parse(await f.text())); } catch { return toast('هذا الملف ليس نسخة من شامخ، أو أنه تالف.', { bad: true }); }
    const { days, workouts, weights } = r.info;
    if (!await confirm('استيراد النسخة', `في الملف: أيام مسجّلة ${n0(days)}، تمارين ${n0(workouts)}، قياسات وزن ${n0(weights)}.${S.profile ? ' تحل محل كل بياناتك الحالية.' : ''}`, 'استورد', !!S.profile)) return;
    try { await restore(r.data); applyTheme(); done(); toast('استُوردت النسخة'); } catch { toast('تعذّر الاستيراد. بياناتك السابقة كما هي.', { bad: true }); }
  } }); document.body.append(i); i.click();
}
