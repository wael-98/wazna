import { h, dkey } from './util.js';
import { S, load, hooks } from './store.js';
import { icon, menu, toast, initUi, btn } from './ui.js';
import { todayView, ui, weightSheet, quickFood, gramSheet } from './today.js';
import { trainView } from './train.js';
import { progressView } from './progress.js';
import { meView, onboarding, applyTheme } from './me.js';
import { syncGoals } from './challenge.js';

const app = document.getElementById('app'), view = h('main', { id: 'view' });
const TABS = [['today', 'اليوم', 'today', todayView], ['train', 'التمرين', 'bar', trainView], ['progress', 'التقدم', 'chart', progressView], ['me', 'حسابي', 'user', meView]];
let tab = 'today', seen = dkey();
const go = (t, open) => { const same = t === tab && !open; tab = t; render({ open }); if (!same) scrollTo(0, 0); else scrollTo({ top: 0, behavior: 'smooth' }); };

function render(opts = {}) {
  if (!S.profile || !S.goals) { app.replaceChildren(); return onboarding(app, () => { tab = 'today'; ui.date = dkey(); render(); scrollTo(0, 0); }); }
  syncGoals(); const y = scrollY; view.replaceChildren(); view.dataset.tab = tab;
  TABS.find(t => t[0] === tab)[3](view, render, tab === 'train' ? opts : go);
  const b = ([id, n, ic]) => h('button', { type: 'button', 'aria-current': tab === id ? 'page' : null, onclick: () => go(id) }, icon(ic, 24), h('span', {}, n));
  app.replaceChildren(view, h('nav', { class: 'tabs', 'aria-label': 'الأقسام' }, TABS.slice(0, 2).map(b), h('button', { type: 'button', class: 'fab', 'aria-label': 'سجّل', onclick: add }, icon('plus', 28)), TABS.slice(2).map(b)));
  scrollTo(0, y);
}
const add = () => menu('سجّل', [
  { ic: 'meal', t: 'وجبة من القائمة', sub: ui.date === dkey() ? 'بحث أو باركود أو وجبة محفوظة' : 'في اليوم المفتوح أمامك', on: () => { tab = 'today'; render(); quickFood(render); } },
  { ic: 'bar', t: S.active ? 'أكمل التمرين' : 'تمرين', sub: S.active ? S.active.name : 'من جداولك أو تمرين فارغ', on: () => go('train', !!S.active) },
  { ic: 'user', t: 'وزن اليوم', on: () => weightSheet(render) },
  { ic: 'scale', t: 'احسب بالجرام', sub: 'مثل: 100 دجاج 150 رز', on: () => { tab = 'today'; render(); gramSheet(render); } },
]);

(async () => {
  initUi(); hooks.fail = () => toast('لم يُحفظ التغيير. قد تكون المساحة ممتلئة.', { bad: true });
  try { await load(); } catch (e) {
    console.warn(e); applyTheme();
    return app.replaceChildren(h('div', { class: 'onb' }, h('h1', {}, 'تعذّر فتح بياناتك'), h('p', { class: 'txt' }, 'أغلق التطبيق وافتحه من جديد. إن كنت في وضع التصفح الخاص فافتحه في نافذة عادية.'), btn('pri', 'أعد المحاولة', () => location.reload())));
  }
  applyTheme(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); render();
  document.addEventListener('visibilitychange', () => { // تغيّر اليوم والتطبيق في الخلفية
    if (document.visibilityState !== 'visible') return; navigator.serviceWorker?.getRegistration().then(r => r?.update()).catch(() => {}); // التطبيق المفتوح في الخلفية لا يفحص التحديث وحده
    const n = dkey(); if (n !== seen) { if (ui.date === seen) ui.date = n; seen = n; if (!document.querySelector('.sheet')) render(); }
  });
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    try { await navigator.serviceWorker.register('sw.js'); } catch (e) { console.warn('sw', e); }
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('وصل تحديث للتطبيق', { act: 'حدّث', on: () => location.reload() }); });
  }
})();
