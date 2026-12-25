import { squareDetails } from './square.js';
// Địa danh: phần dựng bằng công thức (trụ đèn, cổng chặn xe), cây, đạo cụ, đèn. Khối điêu khắc nằm ở monument.js.
import { K } from './atlas.js';
import { Buf, frame, box, beam, lathe } from './meshbuf.js';
import { hash } from '../core/util.js';
import { QT, PD, toW } from './patch.js';
import { SITE } from './sites.js';
import { buildSite } from './sitebuild.js';

export const LANDMARK_LIST = [{ id: 'quang_truong', x: QT.x, z: QT.z, range: 1000 }, { id: 'thap_phu_dong', x: PD.x, z: PD.z, range: 700 }];
export function buildLandmark(W, id) { return id === 'quang_truong' ? quangTruong(W) : id === 'thap_phu_dong' ? phuDong(W) : SITE[id] ? buildSite(W, id) : { wall: new Buf(16).done(), x: 0, z: 0 }; }

// ghế đá mài: mặt ngồi, lưng tựa, hai chân. t: hướng mặt ghế nhìn ra (góc quanh trục đứng)
function gheDa(B, ox, oz, x, y, z, t, c) { const f = { ...frame(x - ox, y, z - oz, 0), rx: Math.cos(t), rz: -Math.sin(t), nx: Math.sin(t), nz: Math.cos(t) }; f.y0 = y; f.seed = (x * 7 + z * 13) & 255; for (const s of [-.52, .52]) box(B, f, s - .07, s + .07, 0, .40, -.19, .19, c, K.TILES, 'FBLR', .7, 1); box(B, f, -.75, .75, .40, .47, -.23, .24, c, K.TILES, 'FBLRTD'); for (const s of [-.52, .52]) box(B, f, s - .06, s + .06, .47, .56, -.22, -.13, c, K.TILES, 'FBLR'); box(B, f, -.75, .75, .54, .90, -.23, -.165, c, K.TILES, 'FBLRTD'); }

function quangTruong(W) {
  const B = new Buf(8192), T = [], P = {}, L = [], ox = QT.x, oz = QT.z, H = (x, z) => Math.max(W.H(x, z), W.deck(x, z)), h = (...a) => hash(...a, 77);
  const cay = (X, Z, k, s, y) => { const p = toW(X, Z); T.push(p[0], y ?? W.H(p[0], p[1]) - .1, p[1], s, h(T.length, 1) * 6.28, k); }, vat = (id, X, Z, a, s = 1, y, c) => { const p = toW(X, Z); (P[id] ||= []).push(p[0], y ?? H(p[0], p[1]), p[1], a + QT.a, s, c ?? h(X * 10 | 0, Z * 10 | 0)); }, den = (x, y, z, R, c, k, d, co) => L.push(x, y, z, R, c[0] * k, c[1] * k, c[2] * k, 0, ...d, co);
  squareDetails(W,B,cay,vat,den);
  // rừng thông và dầu trên gò phía sau phù điêu, hai bên là cây tán rộng
  for (let r = 0; r < 5; r++) for (let i = -9; i <= 9; i++) { const t = (i + (r & 1) * .5) * (.135 - r * .010) + (h(r, i, 2) - .5) * .05, R = QT.RC + 7 + r * 6.2 + h(r, i, 3) * 2.4, X = R * Math.sin(t), Z = QT.ZC - R * Math.cos(t), q = h(r, i, 4); if (Math.abs(X) > 62 || Z > 6) continue; cay(X, Z, q < .56 ? 0 : q < .80 ? 2 : 1, (q < .56 ? .86 : q < .8 ? 1.05 : 1.25) + h(r, i, 5) * .28); }
  for (const s of [-1, 1]) { for (const [x, z, k, q] of [[36, -13, 1, 1.5], [44, -6, 3, 1.35], [51, 1, 1, 1.35], [57, 9, 21, 1.05], [62, 19, 1, 1.25], [64, 30, 21, 1.05]]) cay(s * x, z, k, q + h(x, s, 6) * .15); }
  // chậu cây thế, hàng vạn tuế chân tường, hàng rào xén và hoa ở bồn trước thềm
  const y0 = QT.y + QT.T; QT.chau.forEach(([x, z, q], i) => { for (const s of [-1, 1]) cay(s * x, z, [13, 14, 13, 14, 12, 12, 12][i], [.62, .74, .60, .72, .80, .84, .78][i], y0 + .40 + .86 * q); });
  for (let i = -11; i <= 11; i++) { const t = i * .051, R = QT.RC - 2.5; if (Math.abs(i) < 2) continue; vat('duong_xi_' + (1 + (h(i, 7) * 3 | 0)), R * Math.sin(t), QT.ZC - R * Math.cos(t), h(i, 8) * 6, 1.25 + h(i, 9) * .4, y0, .5); }
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const X = s * (13.6 + i * 1.05); { const p = toW(X, QT.Z0 + .95); T.push(p[0], QT.y + .46, p[1], .84 + h(i, s, 10) * .1, QT.a, 17); } if (i % 2 === 0) cay(X + s * .5, QT.Z1 - 1.05, 18, .42 + h(i, s, 11) * .14, QT.y + .42); vat(['hoa_tim', 'hoa_cuc', 'hoa_trang'][i % 3], X, QT.Z1 - .62, h(i, s, 12) * 6, 1.25, QT.y + .48, .5); }
  for (const c of [QT.da, QT.thap]) for (let i = 0; i < 20; i++) { const t = i / 20 * 6.283; if (i % 2 === 0) { const X = c[0] + Math.sin(t) * 3.55, Z = c[1] + Math.cos(t) * 3.55, p = toW(X, Z); T.push(p[0], QT.y + .60, p[1], .56, t + QT.a, 17); } vat('hoa_tim', c[0] + Math.sin(t + .1) * 2.65, c[1] + Math.cos(t + .1) * 2.65, t * 3, 1.3, QT.y + .66, .5); }
  // ghế đá dưới tán cây, đèn sân vườn, thùng rác
  for (const s of [-1, 1]) for (const [x, z] of [[43, 6], [49, 14], [53, 23]]) { const p = toW(s * x, z); gheDa(B, ox, oz, p[0], H(p[0], p[1]), p[1], (s > 0 ? -1.2 : 1.2) + QT.a, s > 0 ? 0xb9a79a : 0xa9aba6); } for (const s of [-1, 1]) for (const [x, z] of [[14.5, 17.5], [36, 9], [46, 20], [34, 33]]) { vat('den_vuon_1', s * x, z, 0, 1.15); const p = toW(s * x, z); den(p[0], QT.y + 2.6, p[1], 16, [1, .80, .56], 7, [0, -1, 0], -.2); } vat('thung_rac_xanh', 41, 16, 0); vat('thung_rac_xanh', -41, 16, 0);
  // đèn hắt tượng và phù điêu ban đêm
  for (const s of [-1, 1]) { const p = toW(s * 6.5, 9.5), l = Math.hypot(6.5, 9, 9.5), d = toW(0, 0); den(p[0], y0 + .4, p[1], 30, [1, .90, .74], 95, [(d[0] - p[0]) / l, 9 / l, (d[1] - p[1]) / l], .80); } for (let i = -4; i <= 4; i++) { if (!i) continue; const t = i * .142, a = toW((QT.RC - 5) * Math.sin(t), QT.ZC - (QT.RC - 5) * Math.cos(t)), b = toW(QT.RC * Math.sin(t), QT.ZC - QT.RC * Math.cos(t)), l = Math.hypot(b[0] - a[0], 3.4, b[1] - a[1]); den(a[0], y0 + .3, a[1], 20, [1, .90, .74], 9, [(b[0] - a[0]) / l, 3.4 / l, (b[1] - a[1]) / l], .45); }
  // bốn trụ đèn cao 25 m quanh bãi cỏ
  for (const [x, z] of QT.den) { const y = W.H(x, z), f = frame(x - ox, y, z - oz, 0); lathe(B, f, 0, 0, [[.62, 0], [.62, .5], [.30, .52], [.27, 8], [.20, 17], [.13, 25]], 12, 0xb9bfc3, K.METAL); lathe(B, f, 0, 0, [[.9, 24.1], [1.55, 24.2], [1.55, 24.34], [.9, 24.4]], 14, 0x9aa1a6, K.METAL); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, c = Math.cos(a), s = Math.sin(a), g = { ...f, x: f.x + s * 1.5, z: f.z + c * 1.5, y: f.y + 24.2, rx: c, rz: -s, nx: s, nz: c }; box(B, g, -.24, .24, -.62, -.10, .02, .30, 0x4a4f54, K.METAL, 'FBLRTD'); box(B, g, -.20, .20, -.58, -.14, .30, .315, 0xfff4dc, K.LAMP, 'F'); } den(x, y + 23.6, z, 62, [1, .95, .86], 300, [0, -1, 0], .12); }
  // hai cổng chặn xe: khung thép sơn đỏ trắng, chừa lối cho người và xe máy
  const c = Math.cos(QT.a), s = -Math.sin(QT.a); for (const [x, z] of QT.cong) for (const g of [-1, 1]) { const f = { ...frame(0, W.H(x, z) + .05, 0, 0), x: x - s * 2.75 * g - ox, z: z + c * 2.75 * g - oz, rx: -s, rz: c, nx: c, nz: s }; f.y0 = f.y; for (const y of [.42, 1.02]) for (let i = 0; i < 7; i++) beam(B, f, [-1.75 + i * .5, y, 0], [-1.25 + i * .5, y, 0], .035, 6, i & 1 ? 0xe9e7e0 : 0xb3231c, K.METAL); for (const u of [-1.7, 0, 1.7]) beam(B, f, [u, 0, 0], [u, 1.05, 0], .035, 6, 0xb3231c, K.METAL); for (const u of [-1.4, 1.4]) beam(B, f, [u, .04, -.45], [u, .04, .45], .035, 6, 0x4b4e52, K.METAL); }
  const o = {}; for (const k in P) o[k] = new Float32Array(P[k]); return { x: ox, z: oz, wall: B.done(), trees: new Float32Array(T), props: o, lights: L };
}

// Vòng xoay Phù Đổng: vườn hoa tròn quanh tháp, ghế, đèn, vòng cây ngoài
function phuDong(W) {
  const B = new Buf(2048), T = [], P = {}, L = [], h = (...a) => hash(...a, 78), cay = (t, r, k, s, y) => { const x = PD.x + Math.sin(t) * r, z = PD.z + Math.cos(t) * r; T.push(x, y ?? W.H(x, z) - .1, z, s, h(T.length, 1) * 6.28, k); }, vat = (id, t, r, a, s, y, c) => (P[id] ||= []).push(PD.x + Math.sin(t) * r, y, PD.z + Math.cos(t) * r, a, s, c ?? .5), den = (x, y, z, R, c, k, d, co) => L.push(x, y, z, R, c[0] * k, c[1] * k, c[2] * k, 0, ...d, co), y0 = PD.y + .46;
  for (let i = 0; i < 46; i++) { const t = i / 46 * 6.283; if (i % 23 < 2) continue; T.push(PD.x + Math.sin(t) * 8.25, y0 - .06, PD.z + Math.cos(t) * 8.25, .66 + h(i, 2) * .06, t, 17); }   // hàng rào xén quanh thành bồn
  for (let i = 0; i < 15; i++) cay(i * .419 + h(i, 3) * .2, 4.3 + h(i, 4) * 2.9, 9, .78 + h(i, 5) * .62, y0);   // bụi tròn
  for (let i = 0; i < 12; i++) { const t = i * .5236 + .2; if (i % 3 === 0) cay(t, 6.9, 18, .62 + h(i, 6) * .2, y0); else vat('duong_xi_' + (1 + i % 3), t, 6.6 + h(i, 7) * .8, h(i, 8) * 6, 1.5 + h(i, 9) * .5, y0); }
  for (let i = 0; i < 40; i++) vat(['hoa_cuc', 'hoa_tim', 'hoa_trang'][i % 3], i / 40 * 6.283, 7.35 + (i & 1) * .3, h(i, 10) * 6, 1.3, y0);
  for (let i = 0; i < 6; i++) { const t = i * 1.0472 + .5; gheDa(B, PD.x, PD.z, PD.x + Math.sin(t) * 13.3, PD.y + .14, PD.z + Math.cos(t) * 13.3, t + Math.PI, i & 1 ? 0xb9a79a : 0xa9aba6); vat('den_vuon_1', t + .5236, 13.7, 0, 1.15, PD.y + .14); den(PD.x + Math.sin(t + .5236) * 13.7, PD.y + 2.7, PD.z + Math.cos(t + .5236) * 13.7, 15, [1, .80, .56], 7, [0, -1, 0], -.2); }
  for (let i = 0; i < 9; i++) cay(i / 9 * 6.283 + h(i, 11) * .3, 24 + h(i, 12) * 3, [6, 5, 1][i % 3], .74 + h(i, 13) * .24);
  for (let i = 0; i < 6; i++) { const t = i * 1.0472 + .2, l = Math.hypot(1.6, 4), R = 7.6; den(PD.x + Math.sin(t) * R, y0 + .2, PD.z + Math.cos(t) * R, 18, [1, .84, .60], 26, [-Math.sin(t) * 1.6 / l, 4 / l, -Math.cos(t) * 1.6 / l], .55); }   // đèn hắt lên vành đồng
  const o = {}; for (const k in P) o[k] = new Float32Array(P[k]); return { x: PD.x, z: PD.z, wall: B.done(), trees: new Float32Array(T), props: o, lights: L };
}
