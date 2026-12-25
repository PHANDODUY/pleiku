// Tìm chỗ ngồi, bức tường, bạn bè ở gần người chơi. Ghế lấy từ đạo cụ của các ô đang nạp, ghế đá của địa danh (W.ghe) và công trình vào được.
import { hyp } from '../core/util.js';
const CHAIR = { ghe_nhua: .45, ghe_dau: .30, ghe_cafe: .46, ghe_xep: .44, ghe_go_1: .44, ghe_quay: .78, bang_ghe: .44 };
export function install(app) {
  const V = app.V, W = app.W, me = () => app.me.w, taken = (x, z) => { const t = app.traffic; if (t && t.on) for (const o of t.S) if (o.fix && Math.abs(o.x - x) < .5 && Math.abs(o.z - z) < .5) return true; for (const k in app.men) { const m = app.men[k]; if (m !== app.me && Math.hypot(m.w.p.x - x, m.w.p.z - z) < .45) return true; } return false; };
  // ghế trống gần nhất trong bán kính r: {x, y, z, yaw, h, ban}
  app.seatNear = (r = 1.6, all) => {
    const p = me().p, L = []; for (const M of [V.stream.map, V.stream.sub]) for (const h of M.values()) { if (!h.props) continue; for (const id in CHAIR) { const a = h.props[id]; if (a) for (let i = 0; i < a.length; i += 6) { const d = hyp(a[i] - p.x, a[i + 2] - p.z); if (d < r && Math.abs(a[i + 1] - p.y) < .9) L.push({ d, x: a[i], y: a[i + 1], z: a[i + 2], yaw: a[i + 3], h: CHAIR[id] * a[i + 4], gy: p.y, tua: id === 'ghe_nhua' || id === 'ghe_cafe' }); } } } for (const g of W.ghe || []) { const d = hyp(g.x - p.x, g.z - p.z); if (d < r && Math.abs(g.y - p.y) < 1.2) L.push({ d, ...g }); }
    L.sort((a, b) => a.d - b.d); const F = L.filter(s => !taken(s.x, s.z)); return all ? F : F[0] || null;
  };
  // tường nhà gần nhất: người đứng cách tường 16 cm, quay lưng vào tường
  app.wallNear = (r = 1.6) => { const w = me(), p = w.p; let b = null, bd = r + .3; for (const o of w.G.solids(p.x, p.z, 3)) { if (!o.w || o.y1 !== undefined && (o.y1 < w.y + 1 || o.y0 > w.y + .5)) continue; const dx = p.x - o.x, dz = p.z - o.z, a = dx * o.c + dz * o.s, c = -dx * o.s + dz * o.c, u = Math.abs(a) - o.w, v = Math.abs(c) - o.d; if (Math.max(u, v) > bd || u > .1 && v > .1) continue; const side = u > v, d = Math.max(u, v); if (d >= bd) continue; bd = d; const sg = side ? Math.sign(a) || 1 : Math.sign(c) || 1, nx = side ? o.c * sg : -o.s * sg, nz = side ? o.s * sg : o.c * sg, A = side ? sg * (o.w + .17) : a, C = side ? c : sg * (o.d + .17); b = { x: o.x + A * o.c - C * o.s, z: o.z + A * o.s + C * o.c, yaw: Math.atan2(nx, nz) }; } if (b) { b.y = b.gy = w.G.foot(b.x, b.z, w.y, {}).y; if (Math.abs(b.y - w.y) > .5) return null; } return b; };
  app.friendNear = (r = 3) => { const p = me().p; let b = null, d = r; for (const k in app.men) { const m = app.men[k]; if (m === app.me || m.veh) continue; const l = m.w.p.distanceTo(p); if (l < d) { d = l; b = m; } } return b; };
  // nút "Ngồi" khi đứng cạnh ghế trống
  app.ctl.from((p, L) => { if (!p || app.act.cur) return; const s = app.seatNear(1.25); if (s) { L.push({ ic: 'ngoi', ten: 'Ngồi', uu: 2.5, fn: () => app.act.play('ngoi_ghe', { seat: s, h: s.h, tua: s.tua, ban: s.ban }) }); if (app.S.count(app.set.nv, 'guitar')) L.push({ ic: 'guitar', ten: 'Ngồi đánh đàn', uu: .4, fn: () => app.act.play('dan_ngoi', { seat: s, h: s.h }) }); } });
}
