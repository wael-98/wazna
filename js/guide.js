// ما يصل التطبيق بدليل الحديد: كرت المتجر وكود الخصم وصفحة «عن وزنة»
import { h } from './util.js';
import { S } from './store.js';
import { sheet, btn, icon, toast } from './ui.js';

export const STORE = 'https://salla.sa/irongui-de';
// كوبون فعّال في سلة بخصم 10%. إن أُوقف هناك فاجعل القيمة '' ليختفي من التطبيق
export const CODE = 'IRON10';
const ACCOUNTS = [['إنستقرام', '@ironguid_e', 'https://www.instagram.com/ironguid_e'], ['تيك توك', '@irongui_de', 'https://www.tiktok.com/@irongui_de']];

const link = (cls, href, ...kids) => h('a', { class: cls, href, target: '_blank', rel: 'noopener' }, kids);
const copy = async () => { try { await navigator.clipboard.writeText(CODE); toast('نُسخ الكود. الصقه في صفحة الدفع.'); } catch { toast(`لم يُنسخ. اكتبه بنفسك: ${CODE}`); } };
export const coupon = () => h('div', { class: 'cpn' }, h('div', {}, h('small', {}, 'خصم 10% من المتجر'), h('b', { class: 'num', dir: 'ltr' }, CODE)), btn('sm', 'انسخ', copy, 'copy'));

// الكود يظهر بعد أول تمرين محفوظ
export const guideCard = text => h('section', { class: 'card store' },
  h('div', { class: 'shd' }, h('img', { src: 'icons/coin.svg', alt: '', width: 56, height: 56 }), h('div', {}, h('h2', {}, 'دليل الحديد'), h('small', { dir: 'ltr' }, 'IRON GUIDE'))),
  h('p', {}, text),
  CODE && (S.workouts.length ? coupon() : h('p', { class: 'hint' }, 'أنهِ أول تمرين ويظهر لك هنا كود خصم.')),
  link('btn pri wide', STORE, icon('bag', 20), 'زر المتجر'));

export const about = () => sheet({ title: 'عن وزنة', build: s => s.body.append(
  h('div', { class: 'shd abt' }, h('img', { src: 'icons/coin.svg', alt: '', width: 56, height: 56 }), h('div', {}, h('h2', {}, 'وزنة'), h('small', {}, 'من دليل الحديد'))),
  h('p', { class: 'txt' }, 'تطبيق مجاني لمتابعة الأكل والتمارين والوزن.'),
  h('h3', { class: 'sh2' }, 'بياناتك'),
  h('p', { class: 'txt' }, 'ما تسجّله يبقى في جوالك. لا حساب ولا إعلانات، ولا يصلنا منه شيء.'),
  h('p', { class: 'txt' }, 'إذا بحثت عن منتج في الإنترنت أو مسحت باركوده، يُرسل نص البحث أو رقم الباركود وحده إلى Open Food Facts.'),
  h('h3', { class: 'sh2' }, 'حساباتنا'),
  h('div', { class: 'card lst' }, [...ACCOUNTS, ['المتجر', 'دليل الحديد', STORE]].map(([n, v, u]) => link('li', u, h('span', {}, n), h('em', {}, h('bdi', {}, v)), icon('left', 16)))),
) });
