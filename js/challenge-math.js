// حساب التحديات: دوال نقية بلا واجهة حتى تُختبر وحدها
import { addDays, diffDays, clamp } from './util.js';

// الميدالية من نسبة الهدف
export const MEDALS = [['gold', 'ذهبية', 90], ['silver', 'فضية', 75], ['bronze', 'برونزية', 50]];
export const medalOf = pct => MEDALS.find(m => pct >= m[2]) || null;

export const TASK = { k: ['السعرات', 'bolt'], p: ['البروتين', 'meal'], w: ['الماء', 'water'], train: ['التمرين', 'bar'], weigh: ['قياس الوزن', 'scale'] };
// day: التزامات يومية، وtrain وweigh: عدد المرات في الأسبوع. القياس مرتان لأن الحرق الفعلي يحتاج 6 قياسات في 28 يومًا
export const TPL = [
  { id: 'cut', n: 'تنشيف', ic: 'scale', d: 90, goal: 'cut', day: ['k', 'p', 'w'], train: 4, weigh: 2, s: 'سعرات أقل من حرقك وبروتين وتمرين، ووزن مستهدف.' },
  { id: 'bulk', n: 'تضخيم', ic: 'up', d: 90, goal: 'bulk', day: ['k', 'p', 'w'], train: 4, weigh: 2, s: 'سعرات أعلى من حرقك وبروتين وتمرين، ووزن مستهدف.' },
  { id: 'train', n: 'التزام التمرين', ic: 'bar', d: 60, day: [], train: 4, weigh: 0, s: 'عدد ثابت من التمارين كل أسبوع.' },
  { id: 'prot', n: 'بروتين', ic: 'meal', d: 30, day: ['p'], train: 0, weigh: 0, s: 'توصل هدف البروتين كل يوم.' },
  { id: 'water', n: 'ماء', ic: 'water', d: 30, day: ['w'], train: 0, weigh: 0, s: 'توصل هدف الماء كل يوم.' },
  { id: 'own', n: 'تحدٍّ خاص', ic: 'edit', d: 30, day: ['k', 'p'], train: 3, weigh: 0, s: 'تختار المدة والالتزامات بنفسك.' },
];

// حدود السعرات من الهدف. الحد الأدنى يمنع أن يُحسب التجويع التزامًا
export const RANGE = { cut: [0.8, 1.05], keep: [0.9, 1.1], bulk: [0.95, 1.2] };
export const PROT = 0.9;

export const endOf = c => addDays(c.start, c.d - 1);
export const dayNo = (c, d) => diffDays(d, c.start) + 1;
// أهداف السعرات تتغير مع الوزن، فكل يوم يُقاس بالهدف الذي كان فيه
export const goalAt = (c, d) => c.g.filter(x => x.d <= d).at(-1) || c.g[0];

export function checkDay(c, d, x) {
  const g = goalAt(c, d), [lo, hi] = RANGE[g.t] || RANGE.keep;
  const ok = { k: x.k > 0 && x.k >= g.k * lo && x.k <= g.k * hi, p: x.p > 0 && x.p >= g.p * PROT, w: x.w > 0 && x.w >= g.w };
  return c.day.map(k => ({ k, ok: ok[k] }));
}

// متوسط قياسات الأسبوع الذي ينتهي بآخر قياس، فلا يحكم على النتيجة يوم واحد
export function avgKg(weights, to, from = '') {
  const l = weights.filter(x => x.d <= to && x.d >= from), z = l.reduce((a, x) => (!a || x.d > a.d ? x : a), null);
  if (!z) return null;
  const w = l.filter(x => x.d > addDays(z.d, -7)); return w.reduce((a, x) => a + x.kg, 0) / w.length;
}

// حدود الوزن المستهدف: لا أسرع من 1% من الوزن أسبوعيًّا في التنشيف و0.5% في التضخيم، ولا تحت مؤشر كتلة 18.5
export function kgLimits(goal, kg, cm, days) {
  const w = days / 7, low = 18.5 * (cm / 100) ** 2;
  if (goal === 'bulk') return { min: kg + 0.5, max: kg * (1 + 0.005 * w) };
  return { min: Math.max(low, kg * (1 - 0.01 * w)), max: kg - 0.5, low };
}

const weekNeed = (per, len) => (len === 7 ? per : Math.ceil(per * len / 7));

// facts(d) تعطي {k, p, w, train, weigh} لليوم
export function review(c, today, facts, weights) {
  const no = dayNo(c, today), phase = no < 1 ? 'soon' : no > c.d ? 'over' : 'on';
  const cnt = Object.fromEntries(c.day.map(k => [k, 0])), days = [];
  for (let i = 0; i < c.d; i++) {
    const d = addDays(c.start, i);
    if (d > today) { days.push({ d, s: 'next' }); continue; }
    const x = facts(d), t = checkDay(c, d, x), ok = t.filter(q => q.ok).length;
    for (const q of t) if (q.ok) cnt[q.k]++;
    const s = !t.length ? (x.train ? 'full' : 'rest') : ok === t.length ? 'full' : ok ? 'part' : 'miss';
    days.push({ d, s, t, train: x.train, weigh: x.weigh, now: d === today });
  }
  const weeks = []; for (let i = 0; i < c.d; i += 7) {
    const w = days.slice(i, i + 7), has = k => w.filter(x => x[k]).length;
    weeks.push({ from: w[0].d, to: w.at(-1).d, train: has('train'), weigh: has('weigh'), needTrain: weekNeed(c.train, w.length), needWeigh: weekNeed(c.weigh, w.length) });
  }
  const wk = (k, K) => weeks.reduce((a, x) => ({ done: a.done + Math.min(x[k], x[K]), total: a.total + x[K] }), { done: 0, total: 0 });
  const tasks = [...c.day.map(k => ({ k, done: cnt[k], total: c.d })), c.train > 0 && { k: 'train', ...wk('train', 'needTrain') }, c.weigh > 0 && { k: 'weigh', ...wk('weigh', 'needWeigh') }].filter(Boolean);
  const commit = tasks.reduce((a, x) => a + x.done / x.total, 0) / (tasks.length || 1);
  let kg = null;
  if (c.kg1) {
    const last = endOf(c), now = avgKg(weights, today < last ? today : last, c.start);
    kg = { from: c.kg0, to: c.kg1, now: now ?? c.kg0, measured: now != null, r: now == null ? 0 : clamp((now - c.kg0) / (c.kg1 - c.kg0), 0, 1) };
  }
  // نصف النسبة للالتزام ونصفها للوزن إن كان للتحدي وزن مستهدف
  const pct = Math.floor((kg ? (commit + kg.r) / 2 : commit) * 100 + 1e-9);
  const seen = days.filter(x => x.s !== 'next'), gone = seen.filter(x => !x.now || x.s === 'full'), full = seen.filter(x => x.s === 'full').length;
  let streak = 0; for (let i = gone.length - 1; i >= 0 && gone[i].s === 'full'; i--) streak++;
  // أين ينتهي التحدي على المستوى نفسه: من الأيام والأسابيع المكتملة وحدها، وبعد أول أسبوع
  let pace = null;
  if (phase === 'on' && no > 7) {
    const old = seen.filter(x => !x.now), wk0 = weeks.filter(x => x.to < today), W = (k, K) => wk0.reduce((a, x) => a + Math.min(x[k], x[K]), 0) / wk0.reduce((a, x) => a + x[K], 0);
    const l = [...c.day.map(k => old.filter(x => x.t.some(q => q.k === k && q.ok)).length / old.length), c.train > 0 && W('train', 'needTrain'), c.weigh > 0 && W('weigh', 'needWeigh')].filter(x => x !== false);
    const a = l.reduce((x, y) => x + y, 0) / l.length; pace = Math.floor((kg ? (a + Math.min(1, kg.r * c.d / (no - 1))) / 2 : a) * 100 + 1e-9);
  }
  return { pace, no, phase, days, weeks, tasks, commit, kg, pct, medal: medalOf(pct), past: gone.length, full, streak };
}
