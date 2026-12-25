// Công trình vào được: một bản vẽ (tường có lỗ cửa, sàn, cầu thang, đồ đạc) dùng chung cho cả va chạm lẫn dựng hình, nên thấy sao đi vậy.
// Hệ trục riêng: s sang phải khi đứng ngoài đường nhìn vào, q hướng ra đường (mặt tiền ở q = 0, trong nhà q âm), h cao tính từ sàn trệt.
// Chạy trong cả Worker lẫn luồng chính, không dùng DOM hay three.js.
export class Plan {
  constructor(id, x, z, a, y, o = {}) { Object.assign(this, { id, x, z, a, y, nx: Math.sin(a), nz: -Math.cos(a), rx: -Math.cos(a), rz: -Math.sin(a), walls: [], slabs: [], stairs: [], solids: [], seats: [], things: [], b: [0, 0, 0, 0, 0], ...o }); this.R = 0; }
  W(s, q) { return [this.x + this.rx * s + this.nx * q, this.z + this.rz * s + this.nz * q]; }
  L(x, z) { const a = x - this.x, b = z - this.z; return [a * this.rx + b * this.rz, a * this.nx + b * this.nz]; }
  // hướng nhìn: t = 0 nhìn ra đường, dương là quay sang phải (s dương)
  yaw(t = 0) { const c = Math.cos(t), k = Math.sin(t); return Math.atan2(this.nx * c + this.rx * k, this.nz * c + this.rz * k); }
  p3(s, q, h = 0) { const p = this.W(s, q); return [p[0], this.y + h, p[1]]; }
  at(s, q, h = 0) { const p = this.W(s, q); return { x: p[0], z: p[1], y: this.y + h }; }
  // phạm vi trong nhà: s0, s1, q0, q1, cao nhất
  bound(s0, s1, q0, q1, H) { this.b = [s0, s1, q0, q1, H]; this.R = Math.max(...[s0, s1].flatMap(s => [q0, q1].map(q => Math.hypot(s, q)))) + 1; return this; }
  // tường theo trục: (s0, q0) tới (s1, q1), cao h0..h1. o: t bề dày; lo [[u0, u1, h0, h1, kiểu]] lỗ cửa tính từ đầu tường; ngoai, trong [màu, chất liệu] cho mặt bên trái và bên phải chiều đi
  wall(s0, q0, s1, q1, h0, h1, o = {}) { this.walls.push({ s0, q0, s1, q1, h0, h1, t: .2, lo: [], ...o }); return this; }
  // sàn: hình chữ nhật có lỗ thang. o: lo [[s0, s1, q0, q1]], tren [màu, chất liệu], duoi [màu, chất liệu], day bề dày
  slab(s0, s1, q0, q1, h, o = {}) { this.slabs.push({ s0, s1, q0, q1, h, lo: [], day: .16, ...o }); return this; }
  // cầu thang chạy theo q từ q0 (thấp, h0) tới q1 (cao, h1)
  stair(s0, s1, q0, q1, h0, h1, o = {}) { this.stairs.push({ s0, s1, q0, q1, h0, h1, ...o }); return this; }
  solid(s0, s1, q0, q1, h0, h1) { this.solids.push([s0, s1, q0, q1, h0, h1]); return this; }
  // món đồ: dựng hình theo tên (sites.js), kèm vật cản nếu có [nửa rộng, nửa sâu, cao]
  thing(id, s, q, h = 0, t = 0, o = {}) { this.things.push({ id, s, q, h, t, ...o }); if (o.box) { const [w, d, H] = o.box, c = Math.abs(Math.cos(t)), k = Math.abs(Math.sin(t)), a = w * c + d * k, b = w * k + d * c; this.solid(s - a, s + a, q - b, q + b, h, h + H); } return this; }
  seat(s, q, h, t, o = {}) { this.seats.push({ s, q, h, t, ...o }); return this; }
  attach(W) {
    const L = W.xs, box = (s0, s1, q0, q1, h0, h1) => { const p = this.W((s0 + s1) / 2, (q0 + q1) / 2); L.push({ x: p[0], z: p[1], w: Math.abs(s1 - s0) / 2, d: Math.abs(q1 - q0) / 2, c: this.rx, s: this.rz, y0: this.y + h0, y1: this.y + h1 }); };
    for (const w of this.walls) { const al = Math.abs(w.s1 - w.s0) > Math.abs(w.q1 - w.q0), l = al ? w.s1 - w.s0 : w.q1 - w.q0, n = Math.abs(l), sg = Math.sign(l), H = w.t / 2, cut = w.lo.filter(o => o[2] <= .35 && o[3] - o[2] > 1.6).sort((a, b) => a[0] - b[0]), put = (u0, u1, h0, h1) => { if (u1 - u0 < .02) return; const a = al ? w.s0 + sg * u0 : w.q0 + sg * u0, b = al ? w.s0 + sg * u1 : w.q0 + sg * u1; al ? box(Math.min(a, b), Math.max(a, b), w.q0 - H, w.q0 + H, h0, h1) : box(w.s0 - H, w.s0 + H, Math.min(a, b), Math.max(a, b), h0, h1); }; let u = 0; for (const o of cut) { put(u, o[0], w.h0, w.h1); if (w.h1 - w.h0 - o[3] > .1) put(o[0], o[1], w.h0 + o[3], w.h1); u = o[1]; } put(u, n, w.h0, w.h1); }
    for (const f of this.stairs) for (const g of f.rao || []) { const n = 12; for (let i = 0; i < n; i++) { const a = f.q0 + (f.q1 - f.q0) * i / n, b = f.q0 + (f.q1 - f.q0) * (i + 1) / n; box(g - .04, g + .04, Math.min(a, b), Math.max(a, b), f.h0, f.h0 + (f.h1 - f.h0) * (i + 1) / n + .9); } } for (const s of this.solids) box(...s); for (const s of this.seats) { const p = this.W(s.s, s.q); W.ghe.push({ x: p[0], z: p[1], y: this.y + (s.y || 0), yaw: this.yaw(s.t), h: s.h, ban: s.ban, tua: s.tua, noi: this.id }); }
    W.inside.L.push(this); return this;
  }
  hit(x, z) { if (Math.abs(x - this.x) > this.R || Math.abs(z - this.z) > this.R) return null; const p = this.L(x, z), b = this.b; return p[0] > b[0] && p[0] < b[1] && p[1] > b[2] && p[1] < b[3] ? p : null; }
  floor(x, z, y) { const p = this.hit(x, z); if (!p) return null; const [s, q] = p, h = y - this.y; let best = null; for (const f of this.slabs) if (s >= f.s0 && s <= f.s1 && q >= f.q0 && q <= f.q1 && f.h <= h + .45 && !f.lo.some(o => s > o[0] && s < o[1] && q > o[2] && q < o[3]) && (best === null || f.h > best)) best = f.h; for (const f of this.stairs) { const a = Math.min(f.q0, f.q1), b = Math.max(f.q0, f.q1); if (s < f.s0 || s > f.s1 || q < a || q > b) continue; const v = f.h0 + (f.h1 - f.h0) * (q - f.q0) / (f.q1 - f.q0); if (v <= h + .5 && (best === null || v > best)) best = v; } return best === null ? null : this.y + best; }
  ceil(x, z, y) { const p = this.hit(x, z); if (!p) return 1e9; const [s, q] = p, h = y - this.y; let best = 1e9; for (const f of this.slabs) if (s >= f.s0 && s <= f.s1 && q >= f.q0 && q <= f.q1 && f.h - f.day > h + .9 && !f.lo.some(o => s > o[0] && s < o[1] && q > o[2] && q < o[3])) best = Math.min(best, f.h - f.day); return this.y + best; }
}
export const inside = () => ({ L: [], in(x, z, y) { for (const p of this.L) { const h = p.hit(x, z); if (h && y < p.y + p.b[4] && y > p.y - 1 && !p.troi) return p; } return null; }, floor(x, z, y) { let b = null; for (const p of this.L) { const f = p.floor(x, z, y); if (f !== null && (b === null || f > b)) b = f; } return b; }, ceil(x, z, y) { let b = 1e9; for (const p of this.L) b = Math.min(b, p.ceil(x, z, y)); return b; } });
