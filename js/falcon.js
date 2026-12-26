// صقر من الأمام وجبال طويق، مرسومة بالكود. يرجع نص SVG من أرقام محسوبة وحدها، ولا يدخله نص من المستخدم
const f1 = v => (+v).toFixed(1), D = Math.PI / 180;
export const FEATHERS = 22, TAIL = 7;
// [x, y، زاوية، طول] من طرف الجناح إلى الجسم
const WING = [[112, -44, 10, 78], [109, -42, 21, 86], [104, -41, 33, 88], [98, -40, 45, 84], [91, -39, 56, 79], [82, -36, 66, 74], [72, -31, 74, 70], [61, -25, 80, 67], [49, -18, 85, 64], [37, -11, 90, 61], [26, -5, 96, 57]];
const c = { ink: '#14233f', arm: '#2b3d5e', arm2: '#465b82' };

// ريشة فارغة بخط أبيض، أو ملوّنة بخطوط الصقر. n رقمها إن كانت جديدة فتظهر بحركة
function feather(x, y, a, len, w, on, n = -1) {
  const ca = Math.cos(a * D), sa = Math.sin(a * D), P = (u, v) => `${f1(x + ca * u - sa * v)} ${f1(y + sa * u + ca * v)}`;
  const shape = `M${P(0, -w * .45)}C${P(len * .4, -w * .95)} ${P(len * .85, -w)} ${P(len, 0)}C${P(len * .92, w * .95)} ${P(len * .45, w)} ${P(0, w * .45)}z`;
  const empty = `<path d="${shape}" fill="#fff" fill-opacity=".1" stroke="#fff" stroke-opacity=".55" stroke-width="1.1"/>`;
  if (!on) return empty;
  let bars = ''; for (let k = 0; k < 5; k++) { const u = len * (.3 + k * .145), q = w * (.8 - .07 * Math.abs(k - 2)); bars += `M${P(u, -q)}Q${P(u + 4.5, 0)} ${P(u, q)}`; }
  const full = `<path d="${shape}" fill="#fff" stroke="${c.ink}" stroke-width=".9"/><path d="${bars}" fill="none" stroke="${c.ink}" stroke-width="2.7"/><path d="M${P(0, 0)}L${P(len * .96, 0)}" stroke="${c.ink}" stroke-width=".9"/>`;
  return n < 0 ? full : `${empty}<g class="nw" style="animation-delay:${n * 70}ms">${full}</g>`;
}

// الأصناف fb وtl وwg وwt وey تحرّكها app.css: الجسم والذيل والجناح وطرفه والعين
// open ريش الجناحين الملوّن (من اليمين إلى اليسار)، وtail ريش الذيل. من from فما بعدها ريش جديد
export function falcon({ x, y, s = 1, open = FEATHERS, tail = TAIL, from = open, tailFrom = tail }) {
  const wing = m => {
    const at = i => (m > 0 ? i : 21 - i);
    const row = (a, b) => WING.map((w, i) => [w, i]).slice(a, b).reverse().map(([[x, y, an, l], i]) => feather(x, y, an, l, 8.6, at(i) < open, at(i) >= from ? at(i) - from : -1)).join('');
    let t = `${row(5)}<g class="wt">${row(0, 5)}</g>`;
    t += `<path d="M8 -4C24 -20 54 -36 80 -47C96 -55 112 -58 124 -46C116 -34 102 -27 88 -24C66 -14 44 2 24 14z" fill="${c.arm}"/>`;
    for (let r = 0; r < 2; r++) for (let k = 0; k < 9 - r; k++) { const u = (k + .5 + r * .5) / 9, px = 24 + u * 84, py = 6 - u * 44 - r * 9 + Math.sin(u * 3) * -3; t += `<path d="M${f1(px - 6)} ${f1(py - 4)}Q${f1(px - 5)} ${f1(py + 7)} ${f1(px + 1)} ${f1(py + 7)}Q${f1(px + 7)} ${f1(py + 5)} ${f1(px + 6)} ${f1(py - 5)}" fill="${r ? c.arm2 : c.arm}" stroke="#a9bbdc" stroke-width=".9"/>`; }
    return `<g transform="scale(${m} 1)"><g class="wg">${t}</g></g>`;
  };
  let b = '<g class="tl">';
  for (const i of [3, -3, 2, -2, 1, -1, 0]) b += feather(i * 2.4, 40, 90 - i * 8, 62 - Math.abs(i) * 2.5, 7.6, 3 - i < tail, 3 - i >= tailFrom ? 3 - i - tailFrom : -1);
  b += '</g>' + wing(1) + wing(-1);
  b += `<path d="M0 -26C20 -24 27 -4 25 16C23 40 11 56 0 62C-11 56 -23 40 -25 16C-27 -4 -20 -24 0 -26z" fill="#fff"/><path d="M0 -26C20 -24 27 -4 25 16C23 40 11 56 0 62C9 44 13 10 0 -26z" fill="#d6e0f1"/>`;
  for (let r = 0; r < 6; r++) for (let k = -2 + (r % 2) * .5; k <= 2; k++) { const px = k * (8.4 - r * .55), py = 2 + r * 8.6; if (Math.abs(px) < 21 - r * 1.8) b += `<path d="M${f1(px)} ${f1(py - 3)}Q${f1(px + 2.6)} ${f1(py + 2)} ${f1(px)} ${f1(py + 3.4)}Q${f1(px - 2.6)} ${f1(py + 2)} ${f1(px)} ${f1(py - 3)}" fill="${c.ink}"/>`; }
  // الرأس من الجانب، ينظر يسارًا
  b += `<g transform="translate(0 -31)"><path d="M15 12C20 -2 15 -19 -1 -20C-14 -20 -21 -11 -21 -3L-14 12z" fill="#fff"/><path d="M17 11C22 -4 15 -21 -1 -21C-13 -21 -20 -14 -21 -6C-12 -9 -4 -8 1 -4C5 1 7 6 8 13z" fill="${c.ink}" class="cap"/><path d="M-11 -5C-6 -6 -2 -3 -2 2C-2 8 -5 12 -9 15C-12 9 -13 2 -11 -5z" fill="${c.ink}"/><path d="M-19 -9C-26 -9 -32 -4 -31 5C-29 2 -26 1 -22 2L-15 2C-14 -3 -15 -7 -19 -9z" fill="#5d7196"/><path d="M-19 -9C-15 -8 -13 -3 -15 2L-20 2C-22 -2 -21 -6 -19 -9z" fill="#ffc53d"/><g class="ey"><circle cx="-7" cy="-7" r="5.4" fill="#ffc53d"/><circle cx="-7.4" cy="-7" r="3.9" fill="#0a1224"/><circle cx="-8.7" cy="-8.4" r="1.2" fill="#fff"/></g><path d="M-15 -8.2L1 -12.6L1 -17L-15 -14z" fill="${c.ink}" class="cap"/></g>`;
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><g class="fb">${b}</g></g>`;
}

// جبال بحافة مسطحة ومنحدرات. tops: [من، إلى، ارتفاع]. اللونان من CSS حسب المظهر
export function cliffs(y, tops, near) {
  let d = `M0 ${y}`, l = '';
  for (const [a, b, h] of tops) {
    d += `L${a} ${y}L${a + 7} ${f1(y - h * .62)}L${a + 10} ${y - h}L${b - 8} ${y - h}L${b - 5} ${f1(y - h * .55)}L${b} ${y}`;
    l += `M${a + 10} ${y - h}L${b - 8} ${y - h}L${b - 7} ${y - h + 3}L${a + 9} ${y - h + 3}z`;
    for (let k = a + 18; k < b - 12; k += 11) l += `M${k} ${y - h + 5}l1.5 0l${(k % 3) - 2} ${f1(h * .5)}l-1.5 0z`;
  }
  return `<path d="${d}L400 ${y}V500H0z" class="${near ? 'rn' : 'rf'}"/><path d="${l}" class="${near ? 'ln2' : 'lf2'}"/>`;
}

// الأيقونة: رأس الصقر وخلفه شمس. منها يولّد tools/icon.mjs الصور
export const iconArt = `<defs><linearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2f9e"/><stop offset="1" stop-color="#2f7df0"/></linearGradient></defs><path d="M0 0h100v100H0z" fill="url(#ig)"/>`;
export const iconBird = () => `<circle cx="66" cy="34" r="21" fill="#ff6d14"/>${falcon({ x: 58, y: 84, s: 1.38 })}`;
