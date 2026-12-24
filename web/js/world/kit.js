// Bộ mô-đun kiến trúc Việt Nam: tường có lỗ cửa, cửa sổ lùi sâu có khung và kính, cửa cuốn, cửa sắt, ban công, lan can, mái hiên,
// biển hiệu, máng xối, bồn nước. Chạy trong Worker, ghi thẳng vào bộ đệm đỉnh. Khung toạ độ: s sang phải, h lên trên, q ra ngoài (mét).
import { hash, pick } from '../core/util.js';
import { K } from './atlas.js';
import { rect, box, beam, lathe, sub, tri3 } from './meshbuf.js';

export const FRAMES = [[0xe9ebea, K.ALU], [0x5a3d2a, K.ALU], [0x2e3033, K.ALU], [0xb9bdc0, K.ALU], [0x6e4328, K.WOOD], [0x7a2f22, K.WOOD]];   // nhôm trắng, nâu, đen, xám; gỗ nâu, gỗ đỏ
export const SHUT = [0x9fb4c4, 0xc9cfd2, 0x4f86a8, 0x6d9a86, 0xb9b09a, 0x2f6aa0, 0x8f9aa2];
export const IRON = [0x2c5f9e, 0x3c7a55, 0x7a2d25, 0xd8d9d6, 0x1f4a78, 0x5c6468];
const GL = 0x9fb3bd;

// Tường phẳng có lỗ. holes: [s0, s1, h0, h1]. Chia thành các dải để vân tường liền mạch.
export function wall(B, f, s0, s1, h0, h1, q, holes, col, kind = K.PLASTER, ao0 = 1, ao1 = ao0) {
  const R = (a, b, c, d) => { if (b - a > .004 && d - c > .004) { const t = v => ao0 + (ao1 - ao0) * (v - h0) / (h1 - h0); rect(B, f, [a, c, q], [b - a, 0, 0], [0, d - c, 0], [a, c, b - a, d - c], col, kind, t(c), t(d)); } };
  if (!holes.length) return R(s0, s1, h0, h1); const X = [...new Set([s0, s1, ...holes.flatMap(o => [Math.max(s0, o[0]), Math.min(s1, o[1])])])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < X.length; i++) { const a = X[i], b = X[i + 1], m = (a + b) / 2, H = holes.filter(o => o[0] < m && o[1] > m).sort((p, r) => p[2] - r[2]); let y = h0; for (const o of H) { R(a, b, y, Math.max(y, o[2])); y = Math.max(y, o[3]); } R(a, b, y, h1); }
}
// Bốn mặt trong của lỗ cửa
export function reveal(B, f, s0, s1, h0, h1, q, d, col, kind = K.PLASTER, sill = 1) {
  rect(B, f, [s0, h0, q - d], [0, 0, d], [0, h1 - h0, 0], null, col, kind, .62, .7); rect(B, f, [s1, h0, q], [0, 0, -d], [0, h1 - h0, 0], null, col, kind, .62, .7); rect(B, f, [s0, h1, q - d], [s1 - s0, 0, 0], [0, 0, d], null, col, kind, .5); if (sill) rect(B, f, [s0, h0, q], [s1 - s0, 0, 0], [0, 0, -d], null, col, kind, .8, .6);
}
const bar = (B, f, s0, s1, h0, h1, q0, q1, col, kind, faces = 'FLRTD') => box(B, f, s0, s1, h0, h1, q0, q1, col, kind, faces, .95);
// Khung chữ nhật bề rộng t
function ring(B, f, s0, s1, h0, h1, q0, q1, t, col, kind) { bar(B, f, s0, s0 + t, h0, h1, q0, q1, col, kind, 'FLR'); bar(B, f, s1 - t, s1, h0, h1, q0, q1, col, kind, 'FLR'); bar(B, f, s0 + t, s1 - t, h1 - t, h1, q0, q1, col, kind, 'FD'); bar(B, f, s0 + t, s1 - t, h0, h0 + t, q0, q1, col, kind, 'FT'); }
// Mặt kính: uv là mét trong căn phòng để shader vẽ nội thất giả có chiều sâu
export const glass = (B, f, s0, s1, h0, h1, q, fl = 0) => rect(B, f, [s0, h0, q], [s1 - s0, 0, 0], [0, h1 - h0, 0], [s0, h0 - fl, s1 - s0, h1 - h0], GL, K.GLASS);

// Cửa sổ: st 0 lùa hai cánh, 1 mở quay hai cánh, 2 bốn ô, 3 cửa chớp gỗ, 4 lật nhỏ
export function win(B, f, s0, s1, h0, h1, q, o) {
  const { d = .13, fr = FRAMES[0], st = 0, fl = 0, wallc, bars = 0, hood = 0, sillb = 1, seed = 0 } = o, [c, k] = fr, z = q - d, w = s1 - s0; reveal(B, f, s0, s1, h0, h1, q, d, wallc);
  if (sillb) bar(B, f, s0 - .06, s1 + .06, h0 - .07, h0, q, q + .06, wallc, K.PLASTER, 'FLRTD');
  if (st === 3) { const m = (s0 + s1) / 2, L = Math.round((h1 - h0 - .16) / .075); for (const [a, b] of [[s0 + .02, m - .01], [m + .01, s1 - .02]]) { ring(B, f, a, b, h0 + .02, h1 - .02, z + .02, z + .06, .06, c, K.WOOD); for (let i = 0; i < L; i++) { const y = h0 + .1 + i * .075; rect(B, f, [a + .06, y, z + .055], [b - a - .12, 0, 0], [0, .065, -.035], null, c, K.WOOD, .8); } } rect(B, f, [s0, h0, z + .012], [w, 0, 0], [0, h1 - h0, 0], null, 0x15110d, K.PLAIN); }
  else {
    ring(B, f, s0, s1, h0, h1, z, z + .07, .045, c, k); const n = st === 2 ? 4 : st === 4 ? 1 : w > 1.75 ? 4 : 2, top = st !== 4 && h1 - h0 > 1.5 ? h1 - .42 : h1 - .045; if (top < h1 - .1) { bar(B, f, s0 + .045, s1 - .045, top, top + .045, z, z + .06, c, k, 'FTD'); glass(B, f, s0 + .045, s1 - .045, top + .045, h1 - .045, z + .02, fl); }
    const iw = (w - .09) / n; for (let i = 0; i < n; i++) { const a = s0 + .045 + i * iw, qq = st === 0 && i % 2 ? z + .018 : z + .034; ring(B, f, a, a + iw, h0 + .045, top, qq, qq + .026, .04, c, k); glass(B, f, a + .04, a + iw - .04, h0 + .085, top - .04, qq + .01, fl); }
  }
  if (bars) { const bc = bars === 2 ? 0xd9dcdd : 0x2b2d30, bk = bars === 2 ? K.INOX : K.METAL, n = Math.max(3, Math.round(w / .14)), zz = q - .035; for (let i = 1; i < n; i++) { const x = s0 + w * i / n; bar(B, f, x - .007, x + .007, h0, h1, zz - .007, zz + .007, bc, bk, 'FLR'); } for (const y of [h0 + .16, (h0 + h1) / 2, h1 - .16]) bar(B, f, s0, s1, y - .008, y + .008, zz - .004, zz + .012, bc, bk, 'FTD'); }
  if (hood === 1) { box(B, f, s0 - .14, s1 + .14, h1 + .06, h1 + .13, q, q + .48, wallc, K.PLASTER, 'FLRTD', .9); } else if (hood === 2) { const cc = pick([0x44739b, 0x9c3f30, 0x4e7d5c, 0xb9bdc0], hash(seed, 3)); rect(B, f, [s0 - .15, h1 + .08, q + .62], [w + .3, 0, 0], [0, .24, -.62], null, cc, K.TIN); rect(B, f, [s1 + .15, h1 + .075, q + .62], [-w - .3, 0, 0], [0, .24, -.62], null, 0x8b9296, K.TIN, .6); for (const x of [s0 - .1, s1 + .07]) beam(B, f, [x, h1 - .18, q], [x, h1 + .1, q + .55], .012, 3, 0x55595c, K.METAL); }
}
// Cửa đi: st 0 nhôm kính lùa bốn cánh, 1 gỗ hai cánh, 2 sắt hai cánh có ô kính, 3 kính cường lực
export function door(B, f, s0, s1, h0, h1, q, o) {
  const { d = .14, fr = FRAMES[0], st = 0, fl = h0, wallc, seed = 0 } = o, [c, k] = fr, z = q - d, w = s1 - s0; reveal(B, f, s0, s1, h0, h1, q, d, wallc, K.PLASTER, 0); rect(B, f, [s0, h0 + .012, q], [w, 0, 0], [0, 0, -d], null, 0x8d857b, K.GRANITE, .8);
  if (st === 3) { glass(B, f, s0, s1, h0 + .02, h1, z + .03, fl); for (const x of [s0, (s0 + s1) / 2 - .012, s1 - .024]) bar(B, f, x, x + .024, h0, h1, z + .02, z + .045, 0xc3c8ca, K.INOX, 'FLR'); for (const g of [-1, 1]) beam(B, f, [(s0 + s1) / 2 + g * .09, h0 + .75, z + .09], [(s0 + s1) / 2 + g * .09, h0 + 1.45, z + .09], .014, 6, 0xd2d6d8, K.INOX); return; }
  const top = h1 - h0 > 2.55 ? h0 + 2.2 : h1 - .05; ring(B, f, s0, s1, h0, h1, z, z + .08, .05, c, k); if (top < h1 - .1) { bar(B, f, s0 + .05, s1 - .05, top, top + .05, z, z + .07, c, k, 'FTD'); const n = Math.max(1, Math.round(w / .8)); for (let i = 0; i < n; i++) { const a = s0 + .05 + i * (w - .1) / n, b = a + (w - .1) / n; glass(B, f, a + .015, b - .015, top + .05, h1 - .05, z + .025, fl); if (i) bar(B, f, a - .015, a + .015, top + .05, h1 - .05, z, z + .05, c, k, 'FLR'); } }
  const n = st === 0 ? Math.max(2, Math.round(w / .72)) : w > 1.9 ? 4 : 2, iw = (w - .1) / n; for (let i = 0; i < n; i++) {
    const a = s0 + .05 + i * iw, b = a + iw, qq = st === 0 && i % 2 ? z + .018 : z + .034, t = st === 0 ? .055 : .09; ring(B, f, a + .004, b - .004, h0 + .015, top, qq, qq + .034, t, c, k);
    if (st === 0) { bar(B, f, a + t, b - t, h0 + .82, h0 + .9, qq, qq + .034, c, k, 'FTD'); glass(B, f, a + t, b - t, h0 + .9, top - t, qq + .012, fl); rect(B, f, [a + t, h0 + .07, qq + .012], [iw - 2 * t, 0, 0], [0, .75, 0], null, c, k, .9); }
    else { const mid = h0 + .95; bar(B, f, a + t, b - t, mid - .045, mid + .045, qq, qq + .034, c, k, 'FTD'); rect(B, f, [a + t, h0 + .1, qq + .012], [iw - 2 * t, 0, 0], [0, mid - .145 - h0, 0], null, c, k, .8); box(B, f, a + t + .06, b - t - .06, h0 + .2, mid - .14, qq + .012, qq + .028, c, k, 'FLRTD', .95); if (st === 2 || hash(seed, i, 4) < .45) { glass(B, f, a + t, b - t, mid + .045, top - t, qq + .012, fl); for (let j = 1; j < 4; j++) { const x = a + t + (iw - 2 * t) * j / 4; bar(B, f, x - .006, x + .006, mid + .045, top - t, qq + .014, qq + .028, st === 2 ? c : 0x2b2d30, K.METAL, 'FLR'); } } else { rect(B, f, [a + t, mid + .045, qq + .012], [iw - 2 * t, 0, 0], [0, top - t - mid - .045, 0], null, c, k, .8); box(B, f, a + t + .06, b - t - .06, mid + .14, top - t - .09, qq + .012, qq + .028, c, k, 'FLRTD', .95); } } }
  for (const g of [-1, 1]) lathe(B, sub(f, (s0 + s1) / 2 + g * .07, h0 + 1.02, z + .075), 0, 0, [[.012, 0], [.012, .12]], 5, 0xc8b070, K.INOX);
}
// Gian trong nhà khi cửa mở: nền gạch, tường, trần, đèn tuýp. deep: chiều sâu
export function room(B, f, s0, s1, h0, h1, q, deep, col, lit = 1) {
  const w = s1 - s0, H = h1 - h0, z = q - deep; rect(B, f, [s0, h0 + .015, q], [w, 0, 0], [0, 0, -deep], null, 0xd8d2c6, K.TILES, .75, .35); rect(B, f, [s0, h1, z], [w, 0, 0], [0, 0, deep], null, 0xe6e4dd, K.PLAIN, .30, .45); rect(B, f, [s0, h0, z], [0, 0, deep], [0, H, 0], null, col, K.INWALL, .3, .5); rect(B, f, [s1, h0, q], [0, 0, -deep], [0, H, 0], null, col, K.INWALL, .5, .3); rect(B, f, [s0, h0, z], [w, 0, 0], [0, H, 0], null, col, K.INWALL, .3, .35);
  if (lit) for (let i = 0; i < 2; i++) box(B, f, (s0 + s1) / 2 - .6, (s0 + s1) / 2 + .6, h1 - .06, h1 - .02, q - deep * (.3 + i * .4) - .03, q - deep * (.3 + i * .4) + .03, 0xffffff, K.TUBE, 'FLRD');
}
// Kệ hàng trong tiệm: các hộp màu xếp hàng
// kệ hàng: mỗi tầng là một tấm ván và hai lớp hàng hóa vẽ sẵn (chai, lon, hộp, gói), lớp sau lệch và tối hơn nên nhìn có chiều sâu
export function shelves(B, f, s0, s1, h0, q, n, seed, H = 1.9) { const w = s1 - s0, e = H / n, sd = f.seed; for (let r = 0; r < n; r++) { const y = h0 + .12 + r * e, h = Math.min(.40, e - .045), x = hash(seed, r) * 4; box(B, f, s0, s1, y - .025, y, q - .34, q, 0xcfcac0, K.PLAIN, 'FT', .6); f.seed = hash(seed, r, 7) * 4 | 0; rect(B, f, [s0, y, q - .05], [w, 0, 0], [0, h, 0], [x, 0, w, 1], 0xffffff, K.GOODS, .92); f.seed = hash(seed, r, 8) * 4 | 0; rect(B, f, [s0, y, q - .19], [w, 0, 0], [0, h, 0], [x + 1.7, 0, w, 1], 0x8a8a8a, K.GOODS, .55); } f.seed = sd; box(B, f, s0, s1, h0 + .1, h0 + H + .08, q - .36, q - .34, 0x9a958a, K.PLAIN, 'F', .42); for (const s of [s0, s1 - .03]) box(B, f, s, s + .03, h0, h0 + H + .1, q - .34, q, 0xbfbab0, K.PLAIN, 'FLR', .7); }

// Cửa cuốn. open: phần mở từ dưới lên 0..1
export function shutter(B, f, s0, s1, h0, h1, q, open, col, wallc) {
  const w = s1 - s0, b = h0 + (h1 - h0 - .34) * open, z = q - .16; reveal(B, f, s0, s1, h0, h1, q, .22, wallc, K.PLASTER, 0); box(B, f, s0, s1, h1 - .36, h1, z - .06, q - .02, col, K.METAL, 'FD', .85); for (const x of [s0, s1 - .07]) bar(B, f, x, x + .07, h0, h1 - .36, z - .02, z + .05, 0x8e979c, K.METAL, 'FLR');
  if (open < .98) { rect(B, f, [s0 + .07, b, z], [w - .14, 0, 0], [0, h1 - .36 - b, 0], null, col, K.SHUTTER, .8, .95); bar(B, f, s0 + .07, s1 - .07, b, b + .07, z - .02, z + .03, 0xaab2b6, K.METAL, 'FTD'); }
}
// Cửa xếp, cửa sắt kéo
export function gateFold(B, f, s0, s1, h0, h1, q, col, open = 0) { const w = s1 - s0, n = Math.round(w / .13), z = q - .12; bar(B, f, s0, s1, h1 - .08, h1, z - .04, z + .06, col, K.METAL, 'FD'); const m = Math.round(n * (1 - open)); for (let i = 0; i < m; i++) { const x = s0 + i * (w * (1 - open * .82)) / m; rect(B, f, [x, h0 + .03, z + (i % 2 ? .03 : -.02)], [w * (1 - open * .82) / m, 0, i % 2 ? -.05 : .05], [0, h1 - h0 - .11, 0], null, col, K.METAL, .8, .95); } bar(B, f, s0, s1, h0, h0 + .03, z - .03, z + .05, 0x5f676c, K.METAL, 'FT'); }

// Lan can dọc theo đoạn từ a tới b (toạ độ [s, q]). st 0 inox đứng, 1 sắt hoa, 2 kính, 3 con tiện, 4 tường đặc
export function rail(B, f, a, b, h, st, col = 0xffffff, H = 1) {
  const dx = b[0] - a[0], dq = b[1] - a[1], L = Math.hypot(dx, dq); if (L < .05) return; const g = sub(f, a[0], h, a[1], Math.atan2(dq, dx)), P = (x, y0, y1, r, c, k) => box(B, g, x - r, x + r, y0, y1, -r, r, c, k, 'FBLR', .95);
  if (st === 0) { const c = 0xdfe3e4; for (const y of [H, H - .14, .1]) beam(B, g, [0, y, 0], [L, y, 0], y === H ? .024 : .013, 6, c, K.INOX); const n = Math.round(L / .11); for (let i = 1; i < n; i++) P(L * i / n, .1, H - .14, .007, c, K.INOX); for (let i = 0, m = Math.max(1, Math.round(L / 1.6)); i <= m; i++) beam(B, g, [L * i / m, 0, 0], [L * i / m, H, 0], .02, 6, c, K.INOX); }
  else if (st === 1) { const c = col; for (const y of [H, H - .16, .1]) box(B, g, 0, L, y - .015, y + .015, -.015, .015, c, K.METAL, 'FBT', .95); const n = Math.max(2, Math.round(L / .13)); for (let i = 0; i <= n; i++) P(L * i / n, .1, H, .007, c, K.METAL); const m = Math.max(1, Math.round(L / .52)); for (let i = 0; i < m; i++) { const x = L * (i + .5) / m, r = .12; let p = null; for (let j = 0; j <= 8; j++) { const t = j / 8 * 6.283, e = [x + Math.cos(t) * r, H * .47 + Math.sin(t) * r * 1.25, .012]; if (p) beam(B, g, p, e, .008, 3, 0xb9963e, K.INOX); p = e; } } for (let i = 0, q = Math.max(1, Math.round(L / 2)); i <= q; i++) P(L * i / q, 0, H, .02, c, K.METAL); }
  else if (st === 2) { const n = Math.max(1, Math.round(L / 1.15)); for (let i = 0; i < n; i++) { const x0 = L * i / n + .04, x1 = L * (i + 1) / n - .04; rect(B, g, [x0, .08, 0], [x1 - x0, 0, 0], [0, H - .16, 0], null, 0xb9d6d2, K.PANE); rect(B, g, [x1, .08, 0], [x0 - x1, 0, 0], [0, H - .16, 0], null, 0xb9d6d2, K.PANE); } for (let i = 0; i <= n; i++) P(L * i / n, 0, H - .02, .018, 0xd9dddf, K.INOX); beam(B, g, [0, H, 0], [L, H, 0], .026, 6, 0xdfe3e4, K.INOX); }
  else if (st === 3) { box(B, g, 0, L, H - .1, H, -.09, .09, col, K.PLASTER, 'FBTD', .95); box(B, g, 0, L, 0, .1, -.08, .08, col, K.PLASTER, 'FBT', .85); const n = Math.max(2, Math.round(L / .2)); for (let i = 0; i < n; i++) lathe(B, g, L * (i + .5) / n, 0, [[.03, .1], [.055, .2], [.065, .32], [.035, .52], [.03, .62], [.055, .72], [.04, H - .1]], 6, col, K.PLASTER, { cap: false, ao: .85 }); }
  else { box(B, g, 0, L, 0, H, -.06, .06, col, K.PLASTER, 'FBLRT', .9, 1); box(B, g, 0, L, H, H + .05, -.09, .09, col, K.PLASTER, 'FBTD', .95); }
}
// Ban công: sàn đua ra dq, lan can ba mặt
export function balcony(B, f, s0, s1, h, q, dq, st, wallc, railc) { box(B, f, s0, s1, h - .14, h, q, q + dq, wallc, K.PLASTER, 'FLRD', .75, .95); rect(B, f, [s0, h, q + dq], [s1 - s0, 0, 0], [0, 0, -dq], null, 0xc7b9a4, K.TILES, .95, .7); box(B, f, s0 - .02, s1 + .02, h - .05, h + .015, q + dq, q + dq + .03, wallc, K.PLASTER, 'FTD', .95); const e = .05; rail(B, f, [s0 + e, q + dq - e], [s1 - e, q + dq - e], h, st, railc); rail(B, f, [s0 + e, q], [s0 + e, q + dq - e], h, st, railc); rail(B, f, [s1 - e, q + dq - e], [s1 - e, q], h, st, railc); }

// Mái hiên: st 0 bạt kẻ sọc cong, 1 tôn có tay đỡ, 2 bê tông
export function awning(B, f, s0, s1, h, q, dq, st, col) {
  const w = s1 - s0; if (st === 2) { box(B, f, s0, s1, h, h + .12, q, q + dq, col, K.PLASTER, 'FLRTD', .8, 1); return; }
  if (st === 1) { rect(B, f, [s0, h, q + dq], [w, 0, 0], [0, dq * .22, -dq], null, col, K.TIN); rect(B, f, [s1, h - .012, q + dq], [-w, 0, 0], [0, dq * .22, -dq], null, 0x9aa2a6, K.TIN, .55); box(B, f, s0, s1, h - .05, h, q + dq - .04, q + dq, 0x6a7175, K.METAL, 'FD'); const n = Math.max(2, Math.round(w / 1.8)); for (let i = 0; i <= n; i++) { const x = s0 + .04 + (w - .08) * i / n; beam(B, f, [x, h - .55, q + .02], [x, h - .04, q + dq - .06], .016, 4, 0x6a7175, K.METAL); beam(B, f, [x, h + dq * .2, q + .02], [x, h - .02, q + dq - .04], .018, 4, 0x6a7175, K.METAL); } return; }
  const N = 4; for (let i = 0; i < N; i++) { const y = t => h + .62 * (1 - t) - .16 * Math.sin(t * 3.14) * .4, a = i / N, b = (i + 1) / N; rect(B, f, [s0, y(b), q + dq * b], [w, 0, 0], [0, y(a) - y(b), -dq * (b - a)], [s0, a, w, b - a], col, K.AWNING); rect(B, f, [s1, y(b) - .006, q + dq * b], [-w, 0, 0], [0, y(a) - y(b), -dq * (b - a)], [s0, a, w, b - a], col, K.AWNING, .55); }
  rect(B, f, [s0, h - .2, q + dq], [w, 0, 0], [0, .2, 0], [s0, 1, w, .2], col, K.AWNING, .95); for (const x of [s0 + .05, s1 - .05]) beam(B, f, [x, h - .25, q + .02], [x, h + .02, q + dq - .04], .016, 4, 0xb9bfc2, K.METAL);
}
// Ống thoát nước, máng xối
export function pipe(B, f, s, h0, h1, q, col = 0x9aa7ad) { beam(B, f, [s, h0, q + .06], [s, h1, q + .06], .045, 6, col, K.PVC); for (let y = h0 + 1; y < h1; y += 2.2) box(B, f, s - .06, s + .06, y, y + .03, q, q + .11, 0x7d868b, K.METAL, 'FLRTD'); }
export function gutter(B, f, s0, s1, h, q) { box(B, f, s0, s1, h - .12, h, q, q + .13, 0xb4babd, K.METAL, 'FLRD', .8); }
// Bồn nước inox nằm ngang hoặc đứng trên chân sắt
export function tank(B, f, s, h, q, lie) {
  const c = 0xd9dee0, L = [[-.42, -.42], [.42, -.42], [-.42, .42], [.42, .42]]; for (const [a, b] of L) beam(B, f, [s + a, h, q + b], [s + a, h + .8, q + b], .025, 4, 0x4d5458, K.METAL); for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0]]) beam(B, f, [s + L[a][0], h + .78, q + L[a][1]], [s + L[b][0], h + .78, q + L[b][1]], .02, 4, 0x4d5458, K.METAL);
  if (!lie) { lathe(B, f, s, q, [[.3, h + .8], [.5, h + .88], [.52, h + .94], [.5, h + 1.0], [.52, h + 1.25], [.5, h + 1.3], [.52, h + 1.55], [.5, h + 1.6], [.52, h + 1.9], [.44, h + 2.04], [.16, h + 2.14], [.16, h + 2.2], [.02, h + 2.22]], 14, c, K.INOX); return; }
  const g = { ...f }, N = 14, prof = [[.06, -.82], [.36, -.76], [.5, -.62], [.52, -.3], [.5, -.26], [.52, 0], [.5, .26], [.52, .3], [.5, .62], [.36, .76], [.06, .82]]; for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < N; i++) { const p = (r, x, t) => [s + x, h + 1.34 + Math.sin(t) * r, q + Math.cos(t) * r], t0 = i / N * 6.283, t1 = (i + 1) / N * 6.283, [r0, x0] = prof[j], [r1, x1] = prof[j + 1], a = p(r0, x0, t0), b = p(r1, x1, t0), e = p(r1, x1, t1), u = p(r0, x0, t1); tri3(B, g, a, b, e, c, K.INOX); tri3(B, g, a, e, u, c, K.INOX); }
  lathe(B, f, s, q, [[.16, h + 1.84], [.16, h + 1.92], [.02, h + 1.94]], 10, c, K.INOX);
}
// Phào chỉ ngang
export function cornice(B, f, s0, s1, h, q, col, t = .1) { box(B, f, s0, s1, h, h + t, q, q + .07, col, K.PLASTER, 'FLRTD', .9); box(B, f, s0, s1, h + t, h + t * 1.6, q, q + .12, col, K.PLASTER, 'FLRTD', .95); }
// Cột, trụ ốp
export const pier = (B, f, s0, s1, h0, h1, q, dq, col, kind = K.PLASTER) => box(B, f, s0, s1, h0, h1, q, q + dq, col, kind, 'FLRT', .8, 1);
// Bậc tam cấp
export function steps(B, f, s0, s1, h, q, n = 2) { for (let i = 0; i < n; i++) box(B, f, s0, s1, h - (i + 1) * .16, h - i * .16, q, q + (i + 1) * .3, 0x9c948a, K.GRANITE, 'FLRT', .85, 1); }
// Tường rào thấp có trụ và cổng sắt
export function fence(B, f, s0, s1, q, low, col, ironc, gate = [-1.5, 1.5], seed = 0) {
  const T = 1.05; for (const [a, b] of [[s0, gate[0] - .32], [gate[1] + .32, s1]]) if (b - a > .4) { box(B, f, a, b, low, T, q - .12, q, col, K.PLASTER, 'FBT', .72, 1); box(B, f, a, b, T, T + .06, q - .16, q + .04, col, K.PLASTER, 'FBTD'); rail(B, f, [a, q - .06], [b, q - .06], T + .06, 1, ironc, .75); }
  for (const x of [gate[0] - .16, gate[1] + .16]) { box(B, f, x - .17, x + .17, low, 2.25, q - .24, q + .06, col, K.PLASTER, 'FBLR', .75, 1); box(B, f, x - .23, x + .23, 2.25, 2.35, q - .3, q + .12, col, K.PLASTER, 'FBLRTD'); lathe(B, f, x, q - .09, [[.05, 2.35], [.12, 2.42], [.14, 2.54], [.1, 2.66], [.02, 2.72]], 8, 0xf4efdc, K.LAMP); }
  const m = (gate[0] + gate[1]) / 2; for (const [a, b] of [[gate[0], m - .01], [m + .01, gate[1]]]) { ring(B, f, a, b, .06, 1.95, q - .11, q - .07, .045, ironc, K.METAL); box(B, f, a + .045, b - .045, .1, .78, q - .1, q - .08, ironc, K.METAL, 'FB', .85); const n = Math.round((b - a) / .11); for (let i = 1; i < n; i++) { const x = a + (b - a) * i / n; bar(B, f, x - .008, x + .008, .78, 1.9, q - .098, q - .082, ironc, K.METAL, 'FBLR'); } bar(B, f, a, b, .78, .82, q - .11, q - .07, ironc, K.METAL, 'FBT'); }
}
