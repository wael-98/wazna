// تخزين مفتاح/قيمة في IndexedDB على الجهاز فقط
const NAME = 'wazna-db', STORE = 'kv';
let dbp;
function open() {
  return (dbp ||= new Promise((ok, no) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => { const d = r.result; d.onclose = () => { dbp = null; }; d.onversionchange = () => { d.close(); dbp = null; }; ok(d); };
    r.onerror = () => { dbp = null; no(r.error); };
  }));
}
async function tx(mode, fn) {
  // iOS قد يغلق الاتصال بعد بقاء التطبيق في الخلفية، فنعيد الفتح مرة واحدة
  for (let i = 0; ; i++) {
    try {
      const d = await open();
      return await new Promise((ok, no) => {
        const t = d.transaction(STORE, mode), out = fn(t.objectStore(STORE));
        t.oncomplete = () => ok(out);
        t.onerror = t.onabort = () => no(t.error || new Error('tx'));
      });
    } catch (e) { dbp = null; if (i || e?.name === 'QuotaExceededError') throw e; }
  }
}
export async function all() {
  const r = await tx('readonly', s => [s.getAllKeys(), s.getAll()]);
  return Object.fromEntries(r[0].result.map((k, i) => [k, r[1].result[i]]));
}
export const put = (k, v) => tx('readwrite', s => { s.put(v, k); });
export const del = k => tx('readwrite', s => { s.delete(k); });
export const replaceAll = o => tx('readwrite', s => { s.clear(); for (const [k, v] of Object.entries(o)) s.put(v, k); });
