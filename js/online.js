// الاتصال الوحيد بالإنترنت: Open Food Facts، ولا يحدث إلا حين تبحث أو تمسح باركودًا.
// يُرسل نص البحث أو رقم الباركود فقط.
import { h, parseNum } from './util.js';
import { sheet, btn, toast } from './ui.js';

const API = 'https://world.openfoodfacts.org', FIELDS = 'code,product_name,product_name_ar,brands,serving_quantity,nutriments';
async function get(u) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try { const r = await fetch(u, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok && r.status !== 404) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); }
}
// لا يُقبل منتج تنقصه قيمة أساسية أو قيمه غير ممكنة
export function toFood(p) {
  const N = p?.nutriments || {}, v = k => { const x = Number(N[k]); return N[k] != null && N[k] !== '' && Number.isFinite(x) ? x : null; };
  const pr = v('proteins_100g'), c = v('carbohydrates_100g'), f = v('fat_100g'), kj = v('energy-kj_100g');
  const k = v('energy-kcal_100g') ?? (kj != null ? kj / 4.184 : null);
  const name = String(p?.product_name_ar || p?.product_name || '').trim().slice(0, 80), code = String(p?.code || '').replace(/\D/g, '').slice(0, 20);
  if (!name || !code || [k, pr, c, f].some(x => x == null || x < 0) || k > 900 || pr + c + f > 105) return null;
  const brand = String(Array.isArray(p.brands) ? p.brands[0] : p.brands || '').split(',')[0].replace(/^\w\w:/, '').trim().slice(0, 30), s = Number(p.serving_quantity);
  return { id: 'off' + code, code, n: brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name}، ${brand}` : name, cat: 'mine', k, p: pr, c, f, u: s > 0 && s <= 2000 ? [['حصة', s]] : [], src: 'off' };
}
export async function offSearch(q) {
  const j = await get(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q.trim().replace(/[^\p{L}\p{N} ]/gu, ' ').slice(0, 80))}&page_size=50&fields=${FIELDS}`);
  return (j.hits || []).map(toFood).filter(Boolean).slice(0, 20);
}
export async function offCode(code) { const j = await get(`${API}/api/v2/product/${code}.json?fields=${FIELDS}`); return j.status === 1 || j.product ? toFood({ code, ...j.product }) : null; }

// رقم التحقق في آخر الباركود (EAN-8 وEAN-13 وUPC-A)
export function validCode(s) {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(s)) return false;
  const d = [...s].map(Number), last = d.pop(); return (10 - d.reverse().reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0) % 10) % 10 === last;
}

let zx;
function reader() { // القارئ نحو 1MB، فيُحمَّل عند أول مسح
  return (zx ||= new Promise((ok, no) => {
    const s = h('script', { src: 'vendor/zxing-reader.js', onload: () => { window.ZXingWASM.prepareZXingModule({ overrides: { locateFile: p => new URL('vendor/' + p, document.baseURI).href } }); ok(window.ZXingWASM); }, onerror: () => { zx = null; no(new Error('reader')); } });
    document.head.append(s);
  }));
}
export function scanner(on) {
  let stream, stop = false;
  const video = h('video', { playsinline: true, muted: true, autoplay: true, 'aria-label': 'صورة الكاميرا' }), msg = h('p', { class: 'note' }, 'وجّه الكاميرا إلى الباركود على العبوة.');
  const num = h('input', { type: 'text', inputmode: 'numeric', maxlength: 13, placeholder: 'أو اكتب الرقم تحت الباركود', 'aria-label': 'رقم الباركود' });
  const s = sheet({ title: 'امسح الباركود', onclose: () => { stop = true; stream?.getTracks().forEach(t => t.stop()); }, build: s => {
    s.body.append(h('div', { class: 'cam' }, video, h('span', { class: 'frame' })), msg, h('div', { class: 'srch' }, num));
    s.foot.append(btn('pri', 'ابحث بالرقم', () => { const v = parseNum(num.value) == null ? '' : num.value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s/g, ''); validCode(v) ? found(v) : toast('الرقم غير صحيح. اكتب الأرقام كلها كما على العبوة.', { bad: true }); }));
  } });
  const found = c => { if (stop) return; s.close(); navigator.vibrate?.(40); on(c); };
  (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
      if (stop) return stream.getTracks().forEach(t => t.stop());
      video.srcObject = stream; await video.play();
      const Z = await reader(), cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
      while (!stop) {
        if (video.videoWidth) {
          cv.width = video.videoWidth; cv.height = video.videoHeight; cx.drawImage(video, 0, 0);
          const r = await Z.readBarcodes(cx.getImageData(0, 0, cv.width, cv.height), { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, maxNumberOfSymbols: 1 });
          const t = r.find(x => x.isValid && validCode(x.text))?.text; if (t) return found(t);
        }
        await new Promise(r => setTimeout(r, 180));
      }
    } catch (e) { msg.textContent = e?.name === 'NotAllowedError' ? 'الكاميرا غير مسموحة لهذا التطبيق. اكتب الرقم، أو اسمح بها من إعدادات الجوال.' : 'تعذّر تشغيل الكاميرا. اكتب الرقم بدلًا منها.'; }
  })();
}
