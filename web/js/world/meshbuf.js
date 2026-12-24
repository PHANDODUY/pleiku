// Bộ gom đỉnh cho công trình tĩnh. Khung toạ độ cục bộ: s sang phải (nhìn từ ngoài vào mặt tiền), h lên trên, q ra phía trước.
import { K } from './atlas.js';

// chất liệu có lỗ thủng phải vẽ riêng để không làm chậm phần còn lại
const CUT = []; CUT[K.RAIL] = CUT[K.LATTICE] = CUT[K.FENCE] = CUT[K.FOLIAGE] = CUT[K.PANE] = CUT[K.FRAIL] = CUT[K.GOODS] = 1;

export class Buf {
  constructor(cap = 8192) { this.alloc(cap); this.nv = this.ni = 0; this.idx = new Uint32Array(cap * 2); this.ix2 = []; this.cut = 0; this.hc = [0, 0, 0, 0]; }
  alloc(cap) { const o = this.p && { p: this.p, n: this.n, uv: this.uv, c: this.c, k: this.k, h: this.h }; this.cap = cap; this.p = new Float32Array(cap * 3); this.n = new Int8Array(cap * 4); this.uv = new Float32Array(cap * 2); this.c = new Uint8Array(cap * 4); this.k = new Uint8Array(cap * 4); this.h = new Uint8Array(cap * 4); if (o) for (const q in o) this[q].set(o[q]); }
  v(x, y, z, nx, ny, nz, u, v, col, ao, kind, seed, lit, y0 = y) {
    if (this.nv >= this.cap) this.alloc(this.cap * 2); const i = this.nv++, a = i * 3, b = i * 4, c = i * 2;
    this.p[a] = x; this.p[a + 1] = y; this.p[a + 2] = z; this.n[b] = nx * 127; this.n[b + 1] = ny * 127; this.n[b + 2] = nz * 127; this.uv[c] = u; this.uv[c + 1] = v;
    this.c[b] = col >> 16; this.c[b + 1] = col >> 8 & 255; this.c[b + 2] = col & 255; this.c[b + 3] = ao * 255; this.k[b] = kind; this.k[b + 1] = seed; this.k[b + 2] = lit; const g = (y - y0) * 8; this.k[b + 3] = g < 0 ? 0 : g > 255 ? 255 : g; const H = this.hc; this.h[b] = H[0]; this.h[b + 1] = H[1]; this.h[b + 2] = H[2]; this.h[b + 3] = H[3]; this.cut = CUT[kind]; return i;
  }
  tri(a, b, c) { if (this.cut) { this.ix2.push(a, b, c); return; } if (this.ni + 3 > this.idx.length) { const o = this.idx; this.idx = new Uint32Array(o.length * 2); this.idx.set(o); } this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; }
  done() { const cut = this.ix2.length; for (let i = 0; i < cut; i += 3) { this.cut = 0; this.tri(this.ix2[i], this.ix2[i + 1], this.ix2[i + 2]); }  const f = (a, n) => a.slice(0, n); return { p: f(this.p, this.nv * 3), n: f(this.n, this.nv * 4), uv: f(this.uv, this.nv * 2), c: f(this.c, this.nv * 4), k: f(this.k, this.nv * 4), h: f(this.h, this.nv * 4), cut, i: this.nv < 65536 ? Uint16Array.from(this.idx.subarray(0, this.ni)) : f(this.idx, this.ni) }; }
}

// Khung của một khối nhà: gốc (x,y,z), mặt tiền dọc góc a (theo quy ước dữ liệu bản đồ)
export function frame(x, y, z, a) { const c = Math.cos(a), s = Math.sin(a); return { x, y, z, y0: y, rx: -c, rz: -s, nx: s, nz: -c, seed: 0, lit: 0 }; }
// khung con, lệch (s,h,q) và xoay thêm t quanh trục đứng
export function sub(f, s, h, q, t = 0) { const c = Math.cos(t), k = Math.sin(t); return { ...f, x: f.x + f.rx * s + f.nx * q, y: f.y + h, z: f.z + f.rz * s + f.nz * q, rx: f.rx * c + f.nx * k, rz: f.rz * c + f.nz * k, nx: f.nx * c - f.rx * k, nz: f.nz * c - f.rz * k }; }
const W3 = (f, s, h, q) => [f.x + f.rx * s + f.nx * q, f.y + h, f.z + f.rz * s + f.nz * q];

// Hình chữ nhật: góc o, cạnh ngang eu, cạnh đứng ev. uv = null thì lấy theo mét.
export function rect(B, f, o, eu, ev, uv, col, kind = 0, ao0 = 1, ao1 = ao0, seed = f.seed) {
  const nx = eu[1] * ev[2] - eu[2] * ev[1], ny = eu[2] * ev[0] - eu[0] * ev[2], nz = eu[0] * ev[1] - eu[1] * ev[0], l = Math.hypot(nx, ny, nz) || 1, a = nx / l, b = ny / l, c = nz / l, X = f.rx * a + f.nx * c, Z = f.rz * a + f.nz * c;
  let u0, v0, du, dv; if (uv) [u0, v0, du, dv] = uv; else { u0 = o[0] + o[2]; v0 = o[1]; du = Math.hypot(...eu); dv = Math.hypot(...ev); }
  const q = (s, h, z, u, v, ao) => { const p = W3(f, s, h, z); return B.v(p[0], p[1], p[2], X, b, Z, u, v, col, ao, kind, seed, f.lit, f.y0); };
  const A = q(o[0], o[1], o[2], u0, v0, ao0), C = q(o[0] + eu[0], o[1] + eu[1], o[2] + eu[2], u0 + du, v0, ao0), D = q(o[0] + eu[0] + ev[0], o[1] + eu[1] + ev[1], o[2] + eu[2] + ev[2], u0 + du, v0 + dv, ao1), E = q(o[0] + ev[0], o[1] + ev[1], o[2] + ev[2], u0, v0 + dv, ao1);
  B.tri(A, C, D); B.tri(A, D, E);
}
export function tri3(B, f, a, b, c, col, kind = 0, ao = 1) {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nx = e[1] * g[2] - e[2] * g[1], ny = e[2] * g[0] - e[0] * g[2], nz = e[0] * g[1] - e[1] * g[0], l = Math.hypot(nx, ny, nz) || 1, X = (f.rx * nx + f.nx * nz) / l, Z = (f.rz * nx + f.nz * nz) / l;
  const i = [a, b, c].map(p => { const w = W3(f, ...p); return B.v(w[0], w[1], w[2], X, ny / l, Z, p[0] + p[2], p[1], col, ao, kind, f.seed, f.lit, f.y0); }); B.tri(i[0], i[1], i[2]);
}
// Hộp. faces: chuỗi con của "FBLRTD" (trước, sau, trái, phải, trên, dưới)
export function box(B, f, s0, s1, h0, h1, q0, q1, col, kind = K.PLASTER, faces = 'FBLRT', ao0 = 1, ao1 = ao0) {
  const w = s1 - s0, h = h1 - h0, d = q1 - q0;
  if (faces.includes('F')) rect(B, f, [s0, h0, q1], [w, 0, 0], [0, h, 0], null, col, kind, ao0, ao1);
  if (faces.includes('B')) rect(B, f, [s1, h0, q0], [-w, 0, 0], [0, h, 0], null, col, kind, ao0, ao1);
  if (faces.includes('R')) rect(B, f, [s1, h0, q1], [0, 0, -d], [0, h, 0], null, col, kind, ao0, ao1);
  if (faces.includes('L')) rect(B, f, [s0, h0, q0], [0, 0, d], [0, h, 0], null, col, kind, ao0, ao1);
  if (faces.includes('T')) rect(B, f, [s0, h1, q1], [w, 0, 0], [0, 0, -d], null, col, kind, ao1);
  if (faces.includes('D')) rect(B, f, [s0, h0, q0], [w, 0, 0], [0, 0, d], null, col, kind, ao0 * .7);
}
// Khối tròn xoay quanh trục đứng: prof = [[r,h],...]
export function lathe(B, f, s, q, prof, n, col, kind = K.PLASTER, { a0 = 0, cap = true, ao = 1, sx = 1, sz = 1 } = {}) {
  let len = 0; for (let j = 0; j < prof.length - 1; j++) {
    const [r0, h0] = prof[j], [r1, h1] = prof[j + 1], dl = Math.hypot(r1 - r0, h1 - h0) || 1e-6, ny = (r0 - r1) / dl, nr = (h1 - h0) / dl, idx = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + i / n * Math.PI * 2, c = Math.cos(a) * sx, k = Math.sin(a) * sz;
      for (const [r, h, v] of [[r0, h0, len], [r1, h1, len + dl]]) { const w = W3(f, s + c * r, h, q + k * r); idx.push(B.v(w[0], w[1], w[2], (f.rx * c + f.nx * k) * nr, ny, (f.rz * c + f.nz * k) * nr, a * Math.max(r0, r1), v, col, ao, kind, f.seed, f.lit, f.y0)); }
    }
    for (let i = 0; i < n; i++) { const a = idx[i * 2], b = idx[i * 2 + 1], c = idx[i * 2 + 2], d = idx[i * 2 + 3]; B.tri(a, b, c); B.tri(c, b, d); } len += dl;
  }
  if (cap && prof[prof.length - 1][0] > .001) { const [r, h] = prof[prof.length - 1], w = W3(f, s, h, q), m = B.v(w[0], w[1], w[2], 0, 1, 0, 0, 0, col, ao, kind, f.seed, f.lit, f.y0), ids = []; for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI * 2, p = W3(f, s + Math.cos(a) * r * sx, h, q + Math.sin(a) * r * sz); ids.push(B.v(p[0], p[1], p[2], 0, 1, 0, Math.cos(a) * r, Math.sin(a) * r, col, ao, kind, f.seed, f.lit, f.y0)); } for (let i = 0; i < n; i++) B.tri(m, ids[i + 1], ids[i]); }
}
// Thanh trụ nối hai điểm (cục bộ), dùng cho cột, xà, dây
export function beam(B, f, a, b, r, n, col, kind = K.PLASTER, r2 = r, ao = 1) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1e-6, t = d.map(v => v / L), up = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
  let u = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const l = Math.hypot(...u); u = u.map(v => v / l); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], id = [];
  for (let i = 0; i <= n; i++) { const an = i / n * Math.PI * 2 + Math.PI / n, c = Math.cos(an), s = Math.sin(an), nx = u[0] * c + w[0] * s, ny = u[1] * c + w[1] * s, nz = u[2] * c + w[2] * s, X = f.rx * nx + f.nx * nz, Z = f.rz * nx + f.nz * nz; for (const [p, R, v] of [[a, r, 0], [b, r2, L]]) { const g = W3(f, p[0] + nx * R, p[1] + ny * R, p[2] + nz * R); id.push(B.v(g[0], g[1], g[2], X, ny, Z, i / n * R * 6.28, v, col, ao, kind, f.seed, f.lit, f.y0)); } }
  for (let i = 0; i < n; i++) { const p = id[i * 2], q = id[i * 2 + 1], g = id[i * 2 + 2], h = id[i * 2 + 3]; B.tri(p, g, q); B.tri(g, h, q); }
}
// Mái dốc hai phía. along 's': nóc chạy theo mặt tiền; 'q': nóc chạy vào trong
export function gable(B, f, s0, s1, q0, q1, h, rise, along, over, col, kind, wall, wk = K.PLASTER) {
  if (along === 's') {
    const m = (q0 + q1) / 2, hd = (q1 - q0) / 2 + over, y0 = h - rise * over / ((q1 - q0) / 2), w = s1 - s0 + over * 2;
    rect(B, f, [s0 - over, y0, q1 + over], [w, 0, 0], [0, h + rise - y0, -hd], null, col, kind); rect(B, f, [s1 + over, y0, q0 - over], [-w, 0, 0], [0, h + rise - y0, hd], null, col, kind);
    tri3(B, f, [s1, h, q1], [s1, h, q0], [s1, h + rise, m], wall, wk, .9); tri3(B, f, [s0, h, q0], [s0, h, q1], [s0, h + rise, m], wall, wk, .9);
    box(B, f, s0 - over, s1 + over, y0 - .14, y0, q1 + over - .05, q1 + over, 0xb9b3a6, K.PLASTER, 'FD');
  } else {
    const m = (s0 + s1) / 2, hd = (s1 - s0) / 2 + over, y0 = h - rise * over / ((s1 - s0) / 2), d = q1 - q0 + over * 2;
    rect(B, f, [s1 + over, y0, q1 + over], [0, 0, -d], [-hd, h + rise - y0, 0], null, col, kind); rect(B, f, [s0 - over, y0, q0 - over], [0, 0, d], [hd, h + rise - y0, 0], null, col, kind);
    tri3(B, f, [s0, h, q1], [s1, h, q1], [m, h + rise, q1], wall, wk, .95); tri3(B, f, [s1, h, q0], [s0, h, q0], [m, h + rise, q0], wall, wk, .9);
  }
}
// Mái bốn phía
export function hip(B, f, s0, s1, q0, q1, h, rise, over, col, kind, top = 0) {
  s0 -= over; s1 += over; q0 -= over; q1 += over; const w = s1 - s0, d = q1 - q0, m = Math.min(w, d) / 2 * (1 - top), y = h + rise, a = [s0, h, q1], b = [s1, h, q1], c = [s1, h, q0], e = [s0, h, q0], A = [s0 + m, y, q1 - m], C = [s1 - m, y, q1 - m], D = [s1 - m, y, q0 + m], E = [s0 + m, y, q0 + m];
  const side = (p, q, r, t) => { tri3(B, f, p, q, r, col, kind); if (Math.hypot(r[0] - t[0], r[2] - t[2]) > .01) tri3(B, f, p, r, t, col, kind); };
  side(a, b, C, A); side(b, c, D, C); side(c, e, E, D); side(e, a, A, E); if (top) rect(B, f, [A[0], y, A[2]], [C[0] - A[0], 0, 0], [0, 0, E[2] - A[2]], null, col, kind);
}
