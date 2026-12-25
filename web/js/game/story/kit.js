// Đồ nghề viết nhiệm vụ: chỗ đứng, góc máy theo bản vẽ địa điểm, xếp bốn người thành vòng, đậu xe.
import { SITE } from '../../world/sites.js';
import { toW, QT } from '../../world/patch.js';
export { QT };
export const noi = id => SITE[id].P;
// góc máy trong khung của địa điểm: a chỗ đặt máy [s, q, h], b chỗ nhìn
export const may = (P, a, b, fov = 40) => ({ p: P.p3(...a), l: P.p3(...b), fov });
// góc máy theo toạ độ thế giới
export const goc = (p, l, fov = 40) => ({ p, l, fov });
// trục Quảng trường: X dọc đường Trần Hưng Đạo, Z ra bãi cỏ
export const qt = (X, Z) => toW(X, Z);
export const qtYaw = (X, Z, X1, Z1) => { const a = toW(X, Z), b = toW(X1, Z1); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
export const NG = ['tienno', 'duyno', 'duccong', 'rom'];
// bốn chỗ đứng quanh tâm (x, z), quay mặt vào giữa. a: hướng người đầu tiên
export const vong = (x, z, r = .95, a = 0, n = 4) => Array.from({ length: n }, (_, i) => { const t = a + i / n * 6.2832; return [x + Math.sin(t) * r, z + Math.cos(t) * r, t + Math.PI]; });
export const xep = (m, L, V, y) => L.forEach((k, i) => V[i] && m.put(k, V[i][0], V[i][1], V[i][2], y));
// ghế gần (x, z) nhất trong bán kính r, thuộc nhóm noi
export const ghe = (m, id, x, z) => m.a.W.ghe.filter(g => g.noi === id).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z));
export const ngoi = (m, k, g, id = 'ngoi_ghe', o = {}) => { const s = { x: g.x, z: g.z, y: g.y, yaw: g.yaw, h: g.h, gy: g.y }; m.act(k, id, { seat: s, h: g.h, ban: g.ban, tua: g.tua, ...o }); };
// đậu ba xe máy và ô tô thành hàng ở lề đường gần (x, z)
export const dauXe = (m, x, z, yaw, L = ['ab_duyno', 'ab_rom', 'suv_duccong']) => { const r = m.roadside(x, z, yaw, .9); let d = 0; for (const u of L) { const v = m.car(u); if (!v) continue; const car = v.S.kind === 'car', h = car ? 2.9 : 1.25; d += h; const s = m.roadside(r.x - Math.sin(r.yaw) * d, r.z - Math.cos(r.yaw) * d, r.yaw, car ? 1.3 : .8); m.parkAt(u, s.x, s.z, s.yaw); d += h + .5; } return r; };
export const nghin = n => Math.round(n / 1000) + ' nghìn';
