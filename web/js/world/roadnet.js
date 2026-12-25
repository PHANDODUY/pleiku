// Hình học nút giao: mỗi đoạn đường được cắt ngắn ở hai đầu, phần giữa là mặt giao lộ với góc bo tròn.
// h = nửa cạnh (e*2 rời nút A, e*2+1 rời nút B). p = (−dz, dx) là bên phải theo chiều đi.
import { clamp } from '../core/util.js';

export function buildTrims(W) {
  const n = W.nE * 2, T = W.trim = new Float32Array(n), R = [3.2, 3.6, 3.4, 3, 2.2, 2, 1.2, 1, .4], dir = W.hdir = new Float32Array(n * 2), d = [0, 0];
  for (let h = 0; h < n; h++) { W.outDir(h, d); dir[h * 2] = d[0]; dir[h * 2 + 1] = d[1]; }
  for (let v = 0; v < W.nN; v++) {
    const a = W.nptr[v], k = W.nptr[v + 1] - a; if (k < 2) continue;
    for (let i = 0; i < k; i++) {
      const hi = W.nadj[a + i], hj = W.nadj[a + (i + 1) % k], wi = W.ew[hi >> 1] / 2, wj = W.ew[hj >> 1] / 2; let th = W.hang[hj] - W.hang[hi]; if (th <= 0) th += Math.PI * 2;
      let ti = 0, tj = 0; if (th < 2.9) { const s = Math.max(Math.sin(th), .12), c = Math.cos(th); ti = (wj + wi * c) / s; tj = (wi + wj * c) / s; }
      else if (th < 3.4 && Math.abs(wi - wj) > .5) ti = tj = Math.abs(wi - wj) * 1.2;
      const r = k === 2 ? 0 : Math.min(R[W.ec[hi >> 1]], R[W.ec[hj >> 1]]);
      T[hi] = Math.max(T[hi], ti + (th < 2.9 ? r : 0)); T[hj] = Math.max(T[hj], tj + (th < 2.9 ? r : 0));
    }
  }
  for (let e = 0; e < W.nE; e++) { const m = W.elen[e] * .46; T[e * 2] = clamp(T[e * 2], 0, Math.min(m, 32)); T[e * 2 + 1] = clamp(T[e * 2 + 1], 0, Math.min(m, 32)); }
}

const Q = [0, 0, 0, 0];
// Mặt đường tại một điểm: cao độ, loại mặt, cạnh gần nhất, khoảng cách tới tim đường, quãng đường dọc cạnh
export const SURF = { GRASS: 0, ROAD: 1, WALK: 2, DIRT: 3, PATH: 4, MEDIAN: 5 };
export function surfaceAt(W, x, z, out) {
  const g = W.H(x, z); out.y = g; out.kind = SURF.GRASS; out.e = -1; out.d = 1e9; out.s = 0; out.u = 0; out.w = 0; out.dx = 1; out.dz = 0;
  const L = W.edgesIn(W.chunkOf(x, z)); let best = 1e9;
  for (let q = 0; q < L.length; q++) {
    const e = L[q], a = W.eptr[e], b = W.eptr[e + 1] - 1, hw = W.ew[e] / 2, reach = hw + W.es[e] + 12;
    for (let i = a; i < b; i++) {
      const x0 = W.px[i], z0 = W.pz[i], dx = W.px[i + 1] - x0, dz = W.pz[i + 1] - z0; if (Math.min(x0, x0 + dx) - reach > x || Math.max(x0, x0 + dx) + reach < x || Math.min(z0, z0 + dz) - reach > z || Math.max(z0, z0 + dz) + reach < z) continue;
      const l2 = dx * dx + dz * dz || 1e-6, t = clamp(((x - x0) * dx + (z - z0) * dz) / l2, 0, 1), qx = x - x0 - dx * t, qz = z - z0 - dz * t, d = Math.sqrt(qx * qx + qz * qz), rel = d - hw;
      if (rel < best) { best = rel; const l = Math.sqrt(l2); out.e = e; out.d = d; out.s = W.ps[i] + t * l; out.dx = dx / l; out.dz = dz / l; out.u = (-out.dz) * qx + out.dx * qz; out.w = hw; }
    }
  }
  if (out.e >= 0) {
    const c = W.ec[out.e], sw = W.es[out.e], br = W.ef[out.e] & 2; let y = g;
    if (br) { const b = bridgeY(W, out.e, out.s); if (best < 1.2) y = Math.max(b, g); }
    if (best <= 0) { out.kind = c === 7 ? SURF.DIRT : c === 8 ? SURF.PATH : SURF.ROAD; out.y = y + (c >= 7 ? .03 : .05); }
    else if (W.em[out.e] > 0 && out.u < 0 && best < W.em[out.e] / 2) { out.kind = SURF.MEDIAN; out.y = y + .2; }
    else if (best < sw) { out.kind = SURF.WALK; out.y = y + .19; } else if (br && best < 1.2) out.y = y + .2;
  }
  if (W.deck) { const y = W.deck(x, z); if (y > out.y) { out.y = y; if (out.kind === SURF.GRASS) out.kind = SURF.WALK; } }   // sân, bậc, thềm của địa danh
  return out;
}
// mặt cầu: nối thẳng cao độ hai đầu cầu, không thấp hơn mặt đất
export function bridgeY(W, e, s) { const t = s / (W.elen[e] || 1), a = W.eptr[e], b = W.eptr[e + 1] - 1; return W.H(W.px[a], W.pz[a]) * (1 - t) + W.H(W.px[b], W.pz[b]) * t + Math.sin(Math.PI * t) * Math.min(.6, W.elen[e] * .01); }
export function roadY(W, e, s, x, z) { const g = W.H(x, z); return W.ef[e] & 2 ? Math.max(g, bridgeY(W, e, s)) : g; }

// tìm đường ngắn nhất theo thời gian (A*), trả về danh sách nửa cạnh
const SPD = [17, 15, 13, 12, 8.5, 10, 5, 6, 2.5];
export function route(W, from, to, { foot = false, max = 60000 } = {}) {
  const N = W.nN, g = route.g && route.g.length === N ? route.g : (route.g = new Float32Array(N)), prev = route.p && route.p.length === N ? route.p : (route.p = new Int32Array(N)); g.fill(1e9); prev.fill(-1);
  const hx = W.nodeX[to], hz = W.nodeZ[to], heap = [], key = []; const push = (v, k) => { let i = heap.length; heap.push(v); key.push(k); while (i) { const p = (i - 1) >> 1; if (key[p] <= k) break; heap[i] = heap[p]; key[i] = key[p]; i = p; } heap[i] = v; key[i] = k; };
  const pop = () => { const r = heap[0], v = heap.pop(), k = key.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && key[c + 1] < key[c]) c++; if (key[c] >= k) break; heap[i] = heap[c]; key[i] = key[c]; i = c; } heap[i] = v; key[i] = k; } return r; };
  g[from] = 0; push(from, 0); let it = 0;
  while (heap.length && it++ < max) {
    const v = pop(); if (v === to) break;
    for (let q = W.nptr[v]; q < W.nptr[v + 1]; q++) {
      const h = W.nadj[q], e = h >> 1, rev = h & 1; if (!foot && ((W.ef[e] & 1 && rev) || W.ec[e] === 8 || W.closed && W.closed.has(e))) continue;
      const w = rev ? W.ea[e] : W.eb[e], c = g[v] + W.elen[e] / (foot ? 1.4 : SPD[W.ec[e]]) + (foot ? 0 : W.isSignal[w] ? 6 : 1); if (c < g[w]) { g[w] = c; prev[w] = h; push(w, c + Math.hypot(W.nodeX[w] - hx, W.nodeZ[w] - hz) / (foot ? 1.4 : 17)); }
    }
  }
  if (from !== to && prev[to] < 0) return null; const r = []; for (let v = to; v !== from;) { const h = prev[v]; r.push(h); v = h & 1 ? W.eb[h >> 1] : W.ea[h >> 1]; } return r.reverse();
}
export function nearestNode(W, x, z, ok) { let b = -1, bd = 1e18; for (let i = 0; i < W.nN; i++) { const d = (W.nodeX[i] - x) ** 2 + (W.nodeZ[i] - z) ** 2; if (d < bd && (!ok || ok(i))) { bd = d; b = i; } } return b; }
// Nút xe chạy tới được và quay về được từ trung tâm: dùng để chọn điểm đầu, điểm cuối cho GPS và giao thông
export function buildDrive(W) {
  const hub = nearestNode(W, -300, 500, i => { for (let q = W.nptr[i]; q < W.nptr[i + 1]; q++) if (W.ec[W.nadj[q] >> 1] <= 1) return true; return false; });
  const flood = back => { const s = new Uint8Array(W.nN), st = [hub]; s[hub] = 1; while (st.length) { const v = st.pop(); for (let q = W.nptr[v]; q < W.nptr[v + 1]; q++) { const h = W.nadj[q], e = h >> 1, rev = h & 1; if (W.ec[e] === 8 || (W.ef[e] & 1 && (back ? !rev : rev))) continue; const w = rev ? W.ea[e] : W.eb[e]; if (!s[w]) { s[w] = 1; st.push(w); } } } return s; };
  const a = flood(false), b = flood(true); W.drv = a.map((v, i) => v & b[i]); return W.drv;
}
