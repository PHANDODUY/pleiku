// Hàm dùng chung. Không phụ thuộc DOM để Worker cũng dùng được.
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;
export const wrapA = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const dampA = (a, b, k, dt) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
export const hyp = Math.hypot;

// số giả ngẫu nhiên cố định theo toạ độ: cùng một chỗ luôn ra cùng một kết quả
export const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 58); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export function rng(seed) { let s = (seed | 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const pick = (arr, r) => arr[Math.min(arr.length - 1, r * arr.length | 0)];

export class Emitter {
  constructor() { this.m = {}; }
  on(k, f) { (this.m[k] ||= []).push(f); return () => { this.m[k] = this.m[k].filter(g => g !== f); }; }
  emit(k, ...a) { for (const f of this.m[k] || []) f(...a); for (const f of this.m['*'] || []) f(k, ...a); }
}

export const fmtVND = v => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' ₫';
export const fmtDist = m => m < 950 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(m < 9500 ? 1 : 0).replace('.', ',') + ' km';
export const fmtClock = h => { const m = Math.floor(((h % 24) + 24) % 24 * 60); return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

// điểm (x,z) so với hình chữ nhật xoay (tâm cx,cz; nửa cạnh hw,hd; trục dọc mặt tiền theo góc a)
export function obbPush(x, z, r, cx, cz, hw, hd, a, out) {
  const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dz = z - cz, u = dx * c + dz * s, v = -dx * s + dz * c;
  const qx = clamp(u, -hw, hw), qz = clamp(v, -hd, hd); let ex = u - qx, ez = v - qz, d = ex * ex + ez * ez;
  if (d > r * r) return false;
  if (d < 1e-8) { const px = hw - Math.abs(u), pz = hd - Math.abs(v); if (px < pz) { ex = Math.sign(u) || 1; ez = 0; d = px + r; } else { ex = 0; ez = Math.sign(v) || 1; d = pz + r; } }
  else { const l = Math.sqrt(d); ex /= l; ez /= l; d = r - l; }
  out.x = (ex * c - ez * s) * d; out.z = (ex * s + ez * c) * d; return true;
}
// tia 2D cắt hình chữ nhật xoay, trả về quãng đường hoặc Infinity
export function obbRay(ox, oz, dx, dz, cx, cz, hw, hd, a) {
  const c = Math.cos(a), s = Math.sin(a), px = ox - cx, pz = oz - cz, u = px * c + pz * s, v = -px * s + pz * c, du = dx * c + dz * s, dv = -dx * s + dz * c;
  let t0 = 0, t1 = Infinity;
  for (const [p, d, h] of [[u, du, hw], [v, dv, hd]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) return Infinity; continue; } let a0 = (-h - p) / d, a1 = (h - p) / d; if (a0 > a1) [a0, a1] = [a1, a0]; t0 = Math.max(t0, a0); t1 = Math.min(t1, a1); if (t0 > t1) return Infinity; }
  return t0;
}
