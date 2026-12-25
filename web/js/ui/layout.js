// Vị trí nút trên màn hình cảm ứng, theo từng trạng thái (đi bộ, cầm súng, xe máy, ô tô...) và hai chiều màn hình. Người chơi sửa được: Cài đặt → Sắp xếp nút.
// Mỗi mục: [góc neo, cách mép ngang, cách mép dưới, cỡ], tính tới tâm nút, đơn vị CSS px ở cỡ gốc. p: góc dưới phải, t: góc dưới trái.
import { el, icon } from './dom.js';
import { clamp } from '../core/util.js';
const P = (x, y, s) => ['p', x, y, s], L = (x, y, s) => ['t', x, y, s];
const CHAN = { chay: L(178, 38, 56), cui: L(236, 38, 46), tuchay: L(174, 98, 46), dibo: L(226, 94, 46), ai: L(134, 152, 46) }, CHAN_D = { chay: L(36, 180, 54), tuchay: L(94, 182, 46), cui: L(36, 238, 46), dibo: L(92, 236, 46), ai: L(36, 292, 46) };
const TAIXE = { tt: P(256, 97, 62), ttm: P(256, 158, 48), trai: L(46, 54, 78), phai: L(138, 54, 78), xitrai: L(32, 144, 44), den: L(86, 144, 44), xiphai: L(140, 144, 44), nhinsau: L(194, 144, 44), xuong: L(216, 88, 52) }, TAIXE_D = { tt: P(50, 285, 62), ttm: P(118, 308, 48), trai: L(42, 58, 76), phai: L(126, 58, 76), xitrai: L(30, 150, 44), den: L(82, 150, 44), xiphai: L(134, 150, 44), nhinsau: L(30, 206, 46), xuong: L(86, 208, 52) };
export const BO = {
  ngang: {
    bo: { dam: P(50, 52, 84), nhay: P(129, 38, 58), da: P(112, 98, 54), do: P(56, 130, 54), kynang: P(116, 178, 56), hd: P(175, 118, 56), bc: P(196, 44, 46), tt: P(242, 88, 62), ttm: P(242, 144, 44), ...CHAN },
    sung: { ban: P(50, 52, 84), ngam: P(129, 38, 60), napdan: P(112, 98, 52), nhay: P(56, 130, 52), nap: P(116, 178, 50), kynang: P(175, 118, 54), doivk: P(196, 44, 48), catsung: P(176, 176, 46), tt: P(242, 88, 62), ttm: P(242, 144, 44), ...CHAN },
    may: { ga: P(50, 54, 92), phanh: P(146, 42, 72), lui: P(56, 142, 56), tay: P(125, 113, 52), coi: P(118, 178, 46), kynang: P(192, 104, 50), xe: P(182, 162, 48), ...TAIXE },
    oto: { ga: P(50, 54, 92), phanh: P(146, 42, 72), lui: P(56, 142, 56), tay: P(125, 113, 52), coi: P(118, 178, 46), kynang: P(192, 104, 50), xe: P(182, 162, 48), ...TAIXE },
    khach: { xuong: P(50, 52, 72), hd: P(128, 44, 54) },
    lam: { dung: P(50, 52, 78), x1: P(132, 44, 54), x2: P(204, 44, 54), x3: P(276, 44, 54), x4: P(348, 44, 54), tt: P(56, 142, 62), ttm: P(122, 142, 44) },
  },
  doc: {
    bo: { dam: P(50, 56, 84), nhay: P(129, 42, 58), da: P(112, 102, 54), do: P(54, 134, 54), kynang: P(50, 198, 56), hd: P(116, 166, 56), bc: P(178, 116, 46), tt: P(52, 268, 62), ttm: P(112, 228, 44), ...CHAN_D },
    sung: { ban: P(50, 56, 84), ngam: P(129, 42, 60), napdan: P(112, 102, 52), nhay: P(54, 134, 52), nap: P(50, 194, 50), kynang: P(116, 164, 52), doivk: P(178, 116, 46), catsung: P(112, 222, 46), tt: P(52, 264, 62), ttm: P(112, 280, 44), ...CHAN_D },
    may: { ga: P(50, 58, 92), phanh: P(143, 46, 72), lui: P(54, 147, 56), tay: P(122, 118, 52), coi: P(118, 180, 46), kynang: P(50, 212, 50), xe: P(110, 238, 48), ...TAIXE_D },
    oto: { ga: P(50, 58, 92), phanh: P(143, 46, 72), lui: P(54, 147, 56), tay: P(122, 118, 52), coi: P(118, 180, 46), kynang: P(50, 212, 50), xe: P(110, 238, 48), ...TAIXE_D },
    khach: { xuong: P(50, 56, 72), hd: P(128, 48, 54) },
    lam: { dung: P(50, 56, 78), x1: P(50, 138, 54), x2: P(50, 204, 54), x3: P(50, 270, 54), x4: P(50, 336, 54), tt: P(182, 150, 62), ttm: P(182, 212, 44) },
  },
};
export const CAN = { ngang: { bo: [76, 74, 132, 132], xe: [98, 60, 176, 104] }, doc: { bo: [74, 78, 132, 132], xe: [84, 62, 150, 104] } };   // cần xoay: tâm x, y, rộng, cao
export const TEN = { bo: 'Đi bộ', sung: 'Cầm súng', may: 'Xe máy', oto: 'Ô tô', khach: 'Ngồi sau', lam: 'Đang làm việc khác' };
export const huong = () => innerWidth >= innerHeight ? 'ngang' : 'doc';
export const goc = (set, mode, id, h = huong()) => { const m = set.nut && set.nut[h] && set.nut[h][mode] && set.nut[h][mode][id], d = BO[h][mode][id]; return m && d ? [d[0], m[0], m[1], m[2]] : d; };

// Trình sắp xếp: kéo nút tới chỗ mới, chọn nút rồi kéo thanh cỡ
export class LayoutEditor {
  constructor(app) { this.a = app; }
  open(mode = 'bo') {
    const a = this.a, s = a.set, H = a.hud; s.nut ||= {}; this.back = H.mode_; const h = huong(), o = this.o = el('div', { id: 'sapxep' }), bar = el('div', { className: 'thanhcu' }), pick = el('div', { className: 'chonmode' }), size = el('input', { type: 'range', min: 40, max: 130, step: 1, 'aria-label': 'Cỡ nút' }), mo = el('input', { type: 'range', min: .25, max: 1, step: .05, 'aria-label': 'Độ rõ của nút' }), ten = el('b', { textContent: 'Chạm một nút để chọn' }); mo.value = s.mo ?? .9; let cur = null;
    const draw = () => { H.set(mode, 1); pick.replaceChildren(...['bo', 'sung', 'may', 'oto', 'lam'].map(m => el('button', { type: 'button', className: m === mode ? 'bat' : '', textContent: TEN[m], onclick: () => { mode = m; cur = null; draw(); } }))); o.querySelectorAll('.keo').forEach(e => e.remove()); for (const id in BO[h][mode]) { const b = H.$[id]; if (!b || b.style.display === 'none') continue; const r = b.getBoundingClientRect(), g = el('div', { className: 'keo', style: `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`, title: H.nut[id][1] }); g.dataset.id = id; let p0 = null; g.addEventListener('pointerdown', e => { e.preventDefault(); g.setPointerCapture(e.pointerId); p0 = [e.clientX, e.clientY, g.offsetLeft, g.offsetTop]; cur = id; mark(); }); g.addEventListener('pointermove', e => { if (!p0) return; g.style.left = clamp(p0[2] + e.clientX - p0[0], 2, innerWidth - g.offsetWidth - 2) + 'px'; g.style.top = clamp(p0[3] + e.clientY - p0[1], 2, innerHeight - g.offsetHeight - 2) + 'px'; put(id, g); }); const up = () => { p0 = null; a.store(); }; g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up); o.append(g); } mark(); };
    const put = (id, g, sz) => { const k = H.k, r = { x: g.offsetLeft + g.offsetWidth / 2, y: g.offsetTop + g.offsetHeight / 2 }, I = H.inset(), d = BO[h][mode][id], q = ((s.nut[h] ||= {})[mode] ||= {}), old = goc(s, mode, id, h); q[id] = [Math.round((d[0] === 'p' ? innerWidth - I.r - r.x : r.x - I.l) / k), Math.round((innerHeight - I.b - r.y) / k), sz || old[3]]; H.place(); };
    const mark = () => { o.querySelectorAll('.keo').forEach(e => e.classList.toggle('chon', e.dataset.id === cur)); ten.textContent = cur ? H.nut[cur][1] : 'Chạm một nút để chọn, kéo để dời'; size.disabled = !cur; if (cur) size.value = goc(s, mode, cur, h)[3]; };
    size.oninput = () => { if (!cur) return; const g = [...o.querySelectorAll('.keo')].find(e => e.dataset.id === cur); put(cur, g, +size.value); const r = H.$[cur].getBoundingClientRect(); g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; a.store(); }; mo.oninput = () => { s.mo = +mo.value; H.opacity(s.mo); a.store(); };
    bar.append(ten, el('label', {}, 'Cỡ', size), el('label', {}, 'Độ rõ', mo), el('button', { type: 'button', textContent: 'Mặc định', onclick: () => { if (s.nut[h]) delete s.nut[h][mode]; a.store(); H.place(); draw(); } }), el('button', { type: 'button', className: 'xong', textContent: 'Xong', onclick: () => this.close() })); o.append(pick, bar); document.body.append(o); document.body.classList.add('dangxep'); H.show(true); draw(); this.on = 1;
  }
  close() { if (!this.on) return; this.on = 0; this.o.remove(); document.body.classList.remove('dangxep'); this.a.hud.set(this.back, 0, 1); this.a.hud.show(this.a.mode === 'choi'); this.done && this.done(); }
}
void icon;
