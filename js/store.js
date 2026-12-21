import * as db from './db.js';
import { dkey, uid, n1 } from './util.js';
import { targets, sum, work, GOALS } from './calc.js';
import { EX } from './exercises.js';

export const S = { profile: null, goals: null, settings: {}, days: {}, foods: [], recent: [], meals: [], routines: [], workouts: [], weights: [], customEx: [], challenges: [], water: {}, active: null };
const LISTS = ['foods', 'recent', 'meals', 'routines', 'weights', 'customEx', 'challenges'];
export const MEALS = { b: 'فطور', l: 'غداء', d: 'عشاء', s: 'سناك' };
export const hooks = { fail: () => {} };

function hydrate(raw) {
  Object.assign(S, { profile: raw.profile || null, goals: raw.goals || null, settings: raw.settings || {}, active: raw.active || null, water: raw.water || {}, days: {}, workouts: [] });
  for (const k of LISTS) S[k] = raw[k] || [];
  for (const [k, v] of Object.entries(raw)) { if (k.startsWith('day:')) S.days[k.slice(4)] = v; if (k.startsWith('wk:')) S.workouts.push(v); }
  S.workouts.sort((a, b) => b.start - a.start);
}
export async function load() { hydrate(await db.all()); }

// كل كتابة تمر من هنا، وأي فشل في الحفظ يظهر للمستخدم
async function w(p) { try { await p; } catch (e) { console.warn(e); hooks.fail(); } }
const copy = x => JSON.parse(JSON.stringify(x));
export const save = k => w(db.put(k, copy(S[k])));
export const saveDay = d => w(S.days[d]?.length ? db.put('day:' + d, copy(S.days[d])) : db.del('day:' + d));
export const saveWorkout = x => w(db.put('wk:' + x.id, copy(x)));
export const clearActive = () => { S.active = null; return w(db.del('active')); };
export function removeWorkout(x) { S.workouts = S.workouts.filter(y => y.id !== x.id); return w(db.del('wk:' + x.id)); }
export function addWorkout(x) { S.workouts.push(x); S.workouts.sort((a, b) => b.start - a.start); return saveWorkout(x); }

export const day = d => S.days[d] || [];
export const totals = d => sum(day(d));
export function addEntries(d, list) { (S.days[d] ||= []).push(...list); return saveDay(d); }
export function removeEntries(d, ids) {
  const old = day(d); S.days[d] = old.filter(e => !ids.includes(e.id)); saveDay(d);
  return () => { const gone = old.filter(e => ids.includes(e.id)); (S.days[d] ||= []).push(...gone); return saveDay(d); };
}
export function touchRecent(food, qty, unit, ug) {
  S.recent = [{ fid: food.id, qty, unit, ug }, ...S.recent.filter(r => r.fid !== food.id)].slice(0, 60);
  save('recent');
}
export function setWeight(d, kg) {
  S.weights = S.weights.filter(x => x.d !== d); if (kg) S.weights.push({ d, kg });
  S.weights.sort((a, b) => (a.d < b.d ? -1 : 1)); save('weights');
  const last = S.weights.at(-1); // أحدث وزن يحدّث الأهداف المحسوبة تلقائيًا
  if (last && S.profile && S.profile.kg !== last.kg) { S.profile.kg = last.kg; save('profile'); if (S.goals?.auto) recalc(); }
}
// الماء بالملّيلتر لكل يوم. الهدف الافتراضي من القيم المرجعية الأوروبية (EFSA 2010): 80% من 2.5 لتر للرجل و2 لتر للمرأة
export const waterGoal = () => S.settings.water || (S.profile?.sex === 'f' ? 1600 : 2000);
export function setWater(d, ml) { const v = Math.min(10000, Math.max(0, ml)); if (v) S.water[d] = v; else delete S.water[d]; return save('water'); }
export function recalc() { S.goals = { ...targets(S.profile, S.profile.tdee), auto: true }; save('goals'); }

export const exOf = id => EX.find(e => e.id === id) || S.customEx.find(e => e.id === id) || { id, n: 'تمرين محذوف', en: '', m: 'أخرى', k: 'wr', rest: 90 };
export const exHistory = eid => S.workouts.filter(x => x.ex.some(q => q.eid === eid && work(q).length)).map(x => ({ at: x.start, d: dkey(new Date(x.start)), ex: x.ex.find(q => q.eid === eid && work(q).length) }));
export function lastPerf(eid) { const x = exHistory(eid)[0]; return x ? { d: x.d, sets: work(x.ex) } : null; }
export const setText = (s, k) => k === 'time' ? `${n1(s.r)} د` : k === 'bw' ? (s.w ? `+${n1(s.w)}×${n1(s.r)}` : `${n1(s.r)}`) : `${n1(s.w)}×${n1(s.r)}`;

// النسخة الاحتياطية
export async function exportData() { return { format: 'wazna-backup', version: 1, exported: new Date().toISOString(), data: await db.all() }; }
const num = (x, a, b) => { const v = Number(x); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : 0; };
const str = (x, n = 120) => String(x ?? '').slice(0, n);
const arr = x => (Array.isArray(x) ? x.filter(y => y && typeof y === 'object') : []);
const DK = /^\d{4}-\d{2}-\d{2}$/;
const cEntry = e => ({ id: str(e.id, 30) || uid(), meal: Object.hasOwn(MEALS, e.meal) ? e.meal : 's', fid: e.fid ? str(e.fid, 40) : null, name: str(e.name), g: num(e.g, 0, 1e5), qty: num(e.qty, 0, 1e5), unit: str(e.unit, 40), ug: num(e.ug, 0, 1e5), k: num(e.k, 0, 5e4), p: num(e.p, 0, 1e4), c: num(e.c, 0, 1e4), f: num(e.f, 0, 1e4) });
const cEx = x => ({ eid: str(x.eid, 40), rest: num(x.rest, 0, 900), sets: arr(x.sets).map(s => ({ w: s.w == null ? null : num(s.w, 0, 2000), r: s.r == null ? null : num(s.r, 0, 5000), warm: !!s.warm, done: !!s.done })) });
const cWk = x => ({ id: str(x.id, 30) || uid(), name: str(x.name), rid: x.rid ? str(x.rid, 30) : null, start: num(x.start, 0, 8e15), ...(x.end ? { end: num(x.end, 0, 8e15) } : {}), ex: arr(x.ex).map(cEx) });
const cCh = c => ({
  id: str(c.id, 30) || uid(), tpl: str(c.tpl, 10), name: str(c.name, 60), d: Math.round(num(c.d, 7, 365)), start: DK.test(c.start) ? c.start : '2026-01-01', goal: ['cut', 'bulk'].includes(c.goal) ? c.goal : null,
  day: ['k', 'p', 'w'].filter(k => Array.isArray(c.day) && c.day.includes(k)), train: Math.round(num(c.train, 0, 7)), weigh: Math.round(num(c.weigh, 0, 7)), ...(c.kg0 && c.kg1 ? { kg0: num(c.kg0, 25, 400), kg1: num(c.kg1, 25, 400) } : {}),
  g: arr(c.g).filter(x => DK.test(x.d)).map(x => ({ d: x.d, k: num(x.k, 500, 1e4), p: num(x.p, 0, 1e3), w: num(x.w, 0, 6000), t: Object.hasOwn(GOALS, x.t) ? x.t : 'keep' })),
  state: ['on', 'done', 'quit'].includes(c.state) ? c.state : 'done', ...(DK.test(c.stop) ? { stop: c.stop } : {}), ...(c.res && typeof c.res === 'object' ? { res: { pct: num(c.res.pct, 0, 100) } } : {}),
});
const CLEAN = {
  profile: p => ({ sex: p.sex === 'f' ? 'f' : 'm', age: num(p.age, 10, 100), cm: num(p.cm, 100, 250), kg: num(p.kg, 25, 400), act: num(p.act, 1.1, 2), goal: ['cut', 'keep', 'bulk'].includes(p.goal) ? p.goal : 'keep', rate: num(p.rate, 0, 0.3), ...(p.tdee ? { tdee: num(p.tdee, 1000, 6000) } : {}) }),
  goals: g => ({ kcal: num(g.kcal, 500, 1e4), p: num(g.p, 0, 1e3), c: num(g.c, 0, 2e3), f: num(g.f, 0, 1e3), tdee: num(g.tdee, 0, 1e4), weekly: num(g.weekly, -5, 5), auto: !!g.auto, floored: !!g.floored, minor: !!g.minor }),
  settings: s => ({ theme: ['light', 'dark'].includes(s.theme) ? s.theme : 'auto', bar: num(s.bar ?? 20, 0, 50), mute: !!s.mute, lastBackup: num(s.lastBackup, 0, 8e15), nudge: num(s.nudge, 0, 8e15), water: num(s.water, 0, 6000) }),
  water: o => (typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([d]) => DK.test(d)).map(([d, v]) => [d, num(v, 0, 1e4)])) : {}),
  foods: l => arr(l).map(f => ({ id: str(f.id, 40), n: str(f.n), cat: 'mine', k: num(f.k, 0, 900), p: num(f.p, 0, 100), c: num(f.c, 0, 100), f: num(f.f, 0, 100), u: (Array.isArray(f.u) ? f.u : []).filter(Array.isArray).slice(0, 8).map(u => [str(u[0], 40), num(u[1], 0.1, 5000)]), src: f.src === 'off' ? 'off' : 'me', ...(f.code ? { code: str(f.code, 20) } : {}) })),
  recent: l => arr(l).slice(0, 60).map(r => ({ fid: str(r.fid, 40), qty: num(r.qty, 0, 1e5), unit: str(r.unit, 40), ug: num(r.ug, 0, 1e5) })),
  meals: l => arr(l).map(m => ({ id: str(m.id, 30), name: str(m.name), items: arr(m.items).map(cEntry) })),
  routines: l => arr(l).map(r => ({ id: str(r.id, 30), name: str(r.name), ex: arr(r.ex).map(x => ({ eid: str(x.eid, 40), sets: num(x.sets, 1, 12), rest: num(x.rest, 0, 900) })) })),
  weights: l => arr(l).filter(x => DK.test(x.d)).map(x => ({ d: x.d, kg: num(x.kg, 25, 400) })),
  customEx: l => arr(l).map(x => ({ id: str(x.id, 40), n: str(x.n), en: '', m: str(x.m, 20), k: ['wr', 'bw', 'time'].includes(x.k) ? x.k : 'wr', rest: num(x.rest, 0, 900), q: str(x.q, 20) })),
  challenges: l => arr(l).slice(0, 200).map(cCh).filter(c => c.g.length && (c.day.length || c.train)),
  active: a => ({ ...cWk(a), restEnd: num(a.restEnd, 0, 8e15), restTotal: num(a.restTotal, 0, 900) }),
};
// يرمي خطأ إن لم يكن الملف نسخة صالحة، ولا يلمس البيانات الحالية قبل اكتمال الفحص
export function checkBackup(j) {
  if (j?.format !== 'wazna-backup' || j.version !== 1 || typeof j.data !== 'object' || !j.data) throw new Error('format');
  const out = {};
  for (const [k, v] of Object.entries(j.data)) {
    if (Object.hasOwn(CLEAN, k)) { if (v != null) out[k] = CLEAN[k](v); }
    else if (k.startsWith('day:') && DK.test(k.slice(4)) && Array.isArray(v)) out[k] = arr(v).map(cEntry);
    else if (k.startsWith('wk:') && v && Array.isArray(v.ex)) { const x = cWk(v); out['wk:' + x.id] = x; }
  }
  if (!out.profile || !out.goals) throw new Error('profile');
  const ks = Object.keys(out);
  return { data: out, info: { days: ks.filter(k => k.startsWith('day:')).length, workouts: ks.filter(k => k.startsWith('wk:')).length, weights: (out.weights || []).length } };
}
export async function restore(data) { await db.replaceAll(data); hydrate(data); }
export async function wipe() { await db.replaceAll({}); hydrate({}); }
