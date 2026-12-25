// Dựng hình cho từng ô bản đồ 256 m. Chạy trong Worker. Kết quả là các mảng thô để luồng chính đưa thẳng lên GPU.
import { ROADS } from './street-art.js';
import { inField, inOffice } from './square-layout.js';
import { COVER } from './data.js';
import { hash, clamp, lerp } from '../core/util.js';
import { K, bigUV, BIG, CELL, cellUV, signUV } from './atlas.js';
import { buildTrims, roadY, bridgeY } from './roadnet.js';
import { Buf, frame, box, rect, beam, lathe, tri3 } from './meshbuf.js';
import { tube, cottage, villa, hall, tower, TINS, WALLS } from './houses.js';
import { ZONES, specials } from './zones.js';

export const RK = { MAIN: 0, LANE: 1, JUNC: 2, WALK: 3, CURB: 4, MEDIAN: 5, DIRT: 6, PATH: 7, FLAT: 8 };

class RoadBuf {
  constructor(cap = 6000) { this.p = []; this.r = []; this.e = []; this.i = []; }
  v(x, y, z, u, v, hw, fl, v0, v1, k, s) { this.p.push(x, y, z); this.r.push(u, v, hw, fl); this.e.push(v0, v1, k, s); return this.p.length / 3 - 1; }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  done() { return { p: new Float32Array(this.p), r: new Float32Array(this.r), e: new Float32Array(this.e), i: this.p.length / 3 < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i) }; }
}

export class Gen {
  constructor(W) {
    this.W = W; if (!W.trim) buildTrims(W); this.nodes = new Map(); for (let v = 0; v < W.nN; v++) { const c = W.chunkOf(W.nodeX[v], W.nodeZ[v]); let l = this.nodes.get(c); if (!l) this.nodes.set(c, l = []); l.push(v); }
    this.roadSigns = W.meta.streets.map(name => ROADS.indexOf(name.replace(/^Đường /i,'')));
    this.sp = specials(W); this.named = W.meta.named || {}; this.hv = (W.meta.streets || []).indexOf('Hùng Vương');
  }
  // các mặt cắt dọc một cạnh: [s, x, z, nx, nz (sang phải), hệ số bẻ góc]
  sections(e, step) {
    const W = this.W, a = W.eptr[e], b = W.eptr[e + 1] - 1, s0 = W.trim[e * 2], s1 = W.elen[e] - W.trim[e * 2 + 1], out = [], q = [0, 0, 0, 0]; if (s1 - s0 < .05) return out;
    const S = [s0]; for (let i = a + 1; i < b; i++) if (W.ps[i] > s0 + .4 && W.ps[i] < s1 - .4) S.push(W.ps[i]); S.push(s1);
    for (let j = 0; j < S.length; j++) {
      if (j) { const n = Math.ceil((S[j] - S[j - 1]) / step); for (let t = 1; t < n; t++) { const s = lerp(S[j - 1], S[j], t / n); W.at(e, s, q); out.push([s, q[0], q[1], -q[3], q[2], 1]); } }
      const s = S[j], mid = j && j < S.length - 1; W.at(e, mid ? s - .01 : j ? s - .02 : s + .02, q); let nx = -q[3], nz = q[2], k = 1; const x = q[0], z = q[1];
      if (mid) { W.at(e, s + .01, q); const mx = nx - q[3], mz = nz + q[2], l = Math.hypot(mx, mz) || 1; const cx = mx / l, cz = mz / l; k = Math.min(1.5, 1 / Math.max(.3, cx * nx + cz * nz)); nx = cx; nz = cz; }
      out.push([s, x, z, nx, nz, k]);
    }
    return out;
  }
  roads(c, near) {
    const W = this.W, R = new RoadBuf(), ox = W.x0 + (c % W.nx) * W.chunk, oz = W.z0 + (c / W.nx | 0) * W.chunk, H = (x, z) => W.H(x, z);
    for (const e of W.edgesIn(c)) {
      const cl = W.ec[e], w = W.ew[e] / 2, sw = near ? W.es[e] : 0, med = near ? W.em[e] : -1, sec = this.sections(e, near ? 8 : 30), L = W.elen[e], v0 = W.trim[e * 2], v1 = L - W.trim[e * 2 + 1], sig = (W.isSignal[W.ea[e]] ? 32 : 0) + (W.isSignal[W.eb[e]] ? 64 : 0), fl = cl + (W.ef[e] & 1) * 16 + sig, sd = hash(W.en[e] || e, 3), br = W.ef[e] & 2, k = cl === 7 ? RK.DIRT : cl === 8 ? RK.PATH : cl <= 3 ? RK.MAIN : RK.LANE;
      let last = -2, ids = null;
      for (let j = 0; j + 1 < sec.length; j++) {
        const A = sec[j], B = sec[j + 1]; if (W.chunkOf((A[1] + B[1]) / 2, (A[2] + B[2]) / 2) !== c) continue;
        const emit = S => {
          const [s, x, z, nx, nz, m] = S, y = (d) => { const X = x + nx * d, Z = z + nz * d; return br ? Math.max(H(X, Z), bridgeY(W, e, s)) : H(X, Z); }, V = (d, dy, kk, u) => R.v(x + nx * d * m - ox, y(d * m) + dy, z + nz * d * m - oz, u, s, w, fl, v0, v1, kk, sd), t = cl >= 7 ? .03 : .05, r = [V(-w, t, k, -w), V(w, t, k, w)];
          if (near && w > 5) { r.mid = V(0, t + .03, k, 0); }
          if (sw > .3) { for (const g of med > 0 ? [1] : [-1, 1]) r.push(V(g * w, t, RK.CURB, 0), V(g * (w + .16), .19, RK.CURB, 1), V(g * (w + .16), .19, RK.WALK, g * (w + .16)), V(g * (w + sw), .19, RK.WALK, g * (w + sw)), V(g * (w + sw), -.25, RK.CURB, 1)); }
          if (med > 0) { const h = med / 2; r.push(V(-w, t, RK.CURB, 0), V(-w - .15, .24, RK.CURB, 1), V(-w - .15, .24, RK.MEDIAN, 0), V(-w - h, .26, RK.MEDIAN, h)); }
          return r;
        };
        const a = last === j ? ids : emit(A), b = emit(B); last = j + 1; ids = b;
        if (a.mid !== undefined) { R.q(a[0], a.mid, b.mid, b[0]); R.q(a.mid, a[1], b[1], b.mid); } else R.q(a[0], a[1], b[1], b[0]);
        let o = 2; if (sw > .3) for (const g of med > 0 ? [1] : [-1, 1]) { const f = (i, j) => g > 0 ? R.q(a[i], a[j], b[j], b[i]) : R.q(a[j], a[i], b[i], b[j]); f(o, o + 1); f(o + 2, o + 3); f(o + 3, o + 4); o += 5; }
        if (med > 0) { R.q(a[o + 1], a[o], b[o], b[o + 1]); R.q(a[o + 3], a[o + 2], b[o + 2], b[o + 3]); }
      }
    }
    const q = [0, 0, 0, 0]; for (const v of this.nodes.get(c) || []) {
      const p = W.nptr[v], n = W.nptr[v + 1] - p; if (n < 2) continue; const N = [];
      for (let i = 0; i < n; i++) { const h = W.nadj[p + i], e = h >> 1, T = W.trim[h]; W.at(e, h & 1 ? W.elen[e] - T - .02 : T + .02, q); const s = h & 1 ? -1 : 1, dx = q[2] * s, dz = q[3] * s; N.push({ e, c: W.ec[e], w: W.ew[e] / 2, s: near ? W.es[e] : 0, m: (h & 1 ? -1 : 1), med: W.em[e], x: q[0], z: q[1], dx, dz, px: -dz, pz: dx }); }
      const best = N.reduce((a, b) => a.c <= b.c ? a : b), allDirt = best.c >= 7, y0 = N.some(g => W.ef[g.e] & 2) ? .02 : 0, X = W.nodeX[v], Z = W.nodeZ[v], kk = best.c === 8 ? RK.PATH : allDirt ? RK.DIRT : RK.JUNC, yy = (x, z) => H(x, z) + y0 + (allDirt ? .035 : .055), cv = R.v(X - ox, yy(X, Z), Z - oz, 0, 0, best.w, best.c, 0, 0, kk, 0), ring = [];
      const add = (x, z) => ring.push(R.v(x - ox, yy(x, z), z - oz, x - X, z - Z, best.w, best.c, 0, 0, kk, 0));
      for (let i = 0; i < n; i++) {
        const a = N[i], b = N[(i + 1) % n], ax = a.x + a.px * a.w, az = a.z + a.pz * a.w, bx = b.x - b.px * b.w, bz = b.z - b.pz * b.w; add(a.x - a.px * a.w, a.z - a.pz * a.w); add(a.x, a.z); add(ax, az);
        const ctl = (x1, z1, x2, z2) => { const D = a.dx * b.dz - a.dz * b.dx; if (Math.abs(D) < .12) return [(x1 + x2) / 2, (z1 + z2) / 2]; const t = ((x2 - x1) * b.dz - (z2 - z1) * b.dx) / D, u = ((x2 - x1) * a.dz - (z2 - z1) * a.dx) / D; if (t > .5 || u > .5 || t < (allDirt ? -1.6 * (a.w + b.w) - .4 : -60)) return [(x1 + x2) / 2, (z1 + z2) / 2]; /* lối đi hẹp giao góc nhọn: không để góc bo vọt ra xa thành mũi nhọn */ return [x1 + a.dx * t, z1 + a.dz * t]; };
        const C = ctl(ax, az, bx, bz), far = Math.hypot(ax - bx, az - bz), m = near && far > 1 ? Math.min(7, 2 + (far / 2.5 | 0)) : 1, bz2 = (P, Q, S, t) => (1 - t) * (1 - t) * P + 2 * t * (1 - t) * Q + t * t * S; for (let j = 1; j < m; j++) add(bz2(ax, C[0], bx, j / m), bz2(az, C[1], bz, j / m));
        const medA = a.med > 0 && a.m < 0, medB = b.med > 0 && b.m > 0; if (near && (a.s > .3 || b.s > .3) && !(medA && medB)) {
          const as = medA ? .1 : Math.max(a.s, .2), bs = medB ? .1 : Math.max(b.s, .2), ox1 = ax + a.px * as, oz1 = az + a.pz * as, ox2 = bx - b.px * bs, oz2 = bz - b.pz * bs, O = ctl(ox1, oz1, ox2, oz2); let pr = null;
          for (let j = 0; j <= m; j++) { const t = j / m, ix = bz2(ax, C[0], bx, t), iz = bz2(az, C[1], bz, t), qx = bz2(ox1, O[0], ox2, t), qz = bz2(oz1, O[1], oz2, t), l = Math.hypot(qx - ix, qz - iz) || 1, ux = (qx - ix) / l, uz = (qz - iz) / l, g = (x, z, dy, k2, u) => R.v(x - ox, H(x, z) + dy, z - oz, u, 1000 + j, 4, 0, 0, 0, k2, .5), r = [g(ix, iz, .05, RK.CURB, 0), g(ix + ux * .16, iz + uz * .16, .19, RK.CURB, 1), g(ix + ux * .16, iz + uz * .16, .19, RK.WALK, .16), g(qx, qz, .19, RK.WALK, l), g(qx, qz, -.25, RK.CURB, 1)]; if (pr) { R.q(pr[0], pr[1], r[1], r[0]); R.q(pr[2], pr[3], r[3], r[2]); R.q(pr[3], pr[4], r[4], r[3]); } pr = r; }
        }
      }
      for (let i = 0; i < ring.length; i++) R.i.push(cv, ring[(i + 1) % ring.length], ring[i]);
    }
    return R.done();
  }

  // ô chiếm chỗ 4 m: đường và nhà, để cây không mọc đè lên
  occupancy(c) {
    const W = this.W, n = 64, o = new Uint8Array(n * n), ox = W.x0 + (c % W.nx) * W.chunk, oz = W.z0 + (c / W.nx | 0) * W.chunk, q = [0, 0, 0, 0];
    const mark = (x, z, r, v) => { const i0 = Math.max(0, Math.floor((x - r - ox) / 4)), i1 = Math.min(n - 1, Math.floor((x + r - ox) / 4)), j0 = Math.max(0, Math.floor((z - r - oz) / 4)), j1 = Math.min(n - 1, Math.floor((z + r - oz) / 4)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) o[j * n + i] |= v; };
    for (const e of W.edgesIn(c)) { const r = W.ew[e] / 2 + W.es[e] + 1.2, L = W.elen[e]; for (let s = 0; s <= L; s += 3) { W.at(e, s, q); if (q[0] > ox - 20 && q[0] < ox + 276 && q[1] > oz - 20 && q[1] < oz + 276) mark(q[0], q[1], r, 1); } }
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const k = c + di + dj * W.nx; if (k < 0 || k >= W.nx * W.nz) continue; for (let i = W.bptr[k]; i < W.bptr[k + 1]; i++) { const x = W.bx[i], z = W.bz[i]; if (x < ox - 30 || x > ox + 286 || z < oz - 30 || z > oz + 286) continue; const a = W.ba[i], cs = Math.cos(a), sn = Math.sin(a), hw = W.bw[i] / 2, hd = W.bd[i] / 2; for (let u = -hw; u <= hw; u += 3) for (let v = -hd; v <= hd; v += 3) mark(x + cs * u - sn * v, z + sn * u + cs * v, 1.5, 2); } }
    for (const Z of ZONES) if (Math.abs(Z.x - ox - 128) < 128 + Z.r && Math.abs(Z.z - oz - 128) < 128 + Z.r) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(ox + i * 4 + 2 - Z.x, oz + j * 4 + 2 - Z.z) < Z.r) o[j * n + i] |= 4;
    return (x, z) => { const i = Math.floor((x - ox) / 4), j = Math.floor((z - oz) / 4); return i < 0 || j < 0 || i >= n || j >= n ? 0 : o[j * n + i]; };
  }

  // điểm mẫu dọc các đường trong ô, để biết mặt tiền cách mép vỉa hè bao xa
  roadGrid(c) {
    if (this.rgC === c) return this.rg; const W = this.W, g = new Map(), q = [0, 0, 0, 0]; for (const e of W.edgesIn(c)) { if (W.ec[e] > 7) continue; const r = W.ew[e] / 2 + W.es[e]; for (let s = 0; s <= W.elen[e]; s += 2.5) { W.at(e, s, q); const k = Math.floor(q[0] / 8) + ',' + Math.floor(q[1] / 8); let l = g.get(k); if (!l) g.set(k, l = []); l.push(q[0], q[1], r); } } this.rgC = c; return this.rg = g;
  }
  frontDist(c, x, z, nx, nz) { const g = this.roadGrid(c); for (let q = .2; q < 13; q += .4) { const X = x + nx * q, Z = z + nz * q, i = Math.floor(X / 8), j = Math.floor(Z / 8); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = g.get((i + a) + ',' + (j + b)); if (l) for (let k = 0; k < l.length; k += 3) if ((l[k] - X) ** 2 + (l[k + 1] - Z) ** 2 < l[k + 2] ** 2) return q; } } return 99; }
  // đồ vật gắn với nhà. lod 1: đồ dưới đất thấy từ xa (xe đậu, bàn ghế); lod 0: đồ chỉ hiện khi tới gần
  propsFor(out, ox, oz, lod) {
    const W = this.W, put = (f, k, s, q, h, a, sc, gr) => { const x = f.x + f.rx * s + f.nx * q + ox, z = f.z + f.rz * s + f.nz * q + oz; (out[k] ||= []).push(x, (gr ? W.H(x, z) + .17 : f.y) + h, z, Math.atan2(f.nx, f.nz) + a, sc, hash(x * 10 | 0, z * 10 | 0, 3)); }, no = () => {};
    return lod ? { shop: 1, d0: 0, at: (f, k, s, q, h, a, sc) => put(f, k, s, q, h, a, sc, 1), at0: no } : { shop: 1, d0: 1, at: no, at0: (f, k, s, q, h, a, sc) => put(f, k, s, q, h, a, sc, h < 1.9 && q > .3) };
  }
  // only: hàm lọc theo tâm nhà, dùng khi dựng chi tiết cho một góc nhỏ của ô
  buildings(c, B, P, only) {
    const W = this.W, ox = W.x0 + (c % W.nx) * W.chunk, oz = W.z0 + (c / W.nx | 0) * W.chunk; B.P = P;
    for (let i = W.bptr[c]; i < W.bptr[c + 1]; i++) {
      const x = W.bx[i], z = W.bz[i]; if (only && !only(x, z)) continue; if (W.gone.has(i) || ZONES.some(q => q.clear && Math.hypot(x - q.x, z - q.z) < q.clear)) continue;
      const a = W.ba[i], cs = Math.cos(a), sn = Math.sin(a), nx = sn, nz = -cs, w = W.bw[i], d = W.bd[i], fl = W.bf[i], t = W.bt[i], cl = W.bc[i], seed = hash(i, 91) * 1e9 | 0, sp = this.sp.get(i), nm = this.named[i];
      const street = cl <= 3 ? 150 : cl === 4 ? 90 : cl === 5 ? 60 : 30, urban = W.coverAt(x, z) === COVER.URBAN || cl <= 4;
      const place = (s, W2, D2, fn) => { const fx = x + nx * d / 2 - cs * s, fz = z + nz * d / 2 - sn * s, y = W.H(fx, fz) + .16; let lo = y; for (const u of [-.5, .5]) for (const v of [0, 1]) lo = Math.min(lo, W.H(fx - cs * u * W2 - nx * v * d, fz - sn * u * W2 - nz * v * d)); let fd = this.frontDist(c, fx, fz, nx, nz); if (fd > 13) fd = urban ? 2.2 : 0; B.hc = [clamp(Math.round(fx - nx * D2 / 2 - ox), 0, 255), clamp(Math.round(fz - nz * D2 / 2 - oz), 0, 255), 0, B.lod === 0 ? 2 : 1]; fn(frame(fx - ox, y, fz - oz, a), lo - y - .3, fd); };
      if (sp) { place(0, w, d, (f, lo, fd) => sp.build(B, f, w, d, fl, seed, lo, street, P, fd)); continue; }
      const key = nm && (nm.n || nm).toUpperCase?.(), ten = W.bien && W.bien.get(i), big = ten ? bigUV(BIG.indexOf(ten)) : key && BIG.includes(key) ? bigUV(BIG.indexOf(key)) : null;
      if (fl >= 5 && w * d > 90 || nm) { place(0, w, d, (f, lo, fd) => tower(B, f, w, d, fl, t || 9, seed, lo, street, big, fd)); continue; }
      if (!ten && fl <= 2 && (w > 24 || (w > 15 && d > 20)) && !(urban && cl <= 3)) { place(0, w, d, (f, lo, fd) => hall(B, f, w, d, fl, t, seed, lo, street, fd)); continue; }
      const row = urban && (fl > 1 || t || cl <= 3) && w > 8.2 && !(fl === 2 && w < 13 && cl >= 5 && !t), n = row ? Math.max(2, Math.round(w / 5)) : 1, lw = w / n;
      for (let k = 0; k < n; k++) {
        const sd = seed + k * 7919, r = hash(sd, 5), s = -w / 2 + lw * (k + .5), main = cl <= 3 || (cl === 4 && r < .22), T = k === (n >> 1) ? t : main ? (hash(sd, 8) < .62 ? 1 + (hash(sd, 9) * 13 | 0) : 0) : 0, F = clamp(fl + (n > 1 ? (r < .25 ? 1 : r > .8 ? -1 : 0) : 0), 1, 7), dd = Math.min(d, n > 1 ? 22 : 40);
        place(s, lw, dd, (f, lo, fd) => {
          if (ten && k === (n >> 1)) tube(B, f, lw, dd, Math.max(2, F), T || 3, sd, lo, street, P, (k === 0 ? 1 : 0) | (k === n - 1 ? 2 : 0), fd, { big }); else if (F === 1 && !(row && cl <= 3)) cottage(B, f, lw, dd, T, sd, lo, street, P, fd); else if (F <= 2 && n === 1 && w > 8 && !T) villa(B, f, lw, dd, F, sd, lo, street, P, fd); else tube(B, f, lw, dd, F, T, sd, lo, street, P, (k === 0 ? 1 : 0) | (k === n - 1 ? 2 : 0), fd, ten && k === (n >> 1) ? { big } : undefined);
        });
      }
    } B.hc = [0, 0, 0, 0];
  }
  // hình học chi tiết cho các nhà trong một góc 64 m của ô (chỉ tải quanh người chơi)
  detail(c, i, j) { const W = this.W, S = 64, ox = W.x0 + (c % W.nx) * W.chunk, oz = W.z0 + (c / W.nx | 0) * W.chunk, B = new Buf(32768), props = {}; B.lod = 0; this.buildings(c, B, this.propsFor(props, ox, oz, 0), (x, z) => Math.floor((x - ox) / S) === i && Math.floor((z - oz) / S) === j); const o = { c, sub: 1, i, j, wall: B.done(), props: {} }; for (const k in props) o.props[k] = new Float32Array(props[k]); return o; }
  // nhà ở xa: hộp có hoa văn cửa sổ vẽ bằng shader
  farBuildings(c, B) {
    const W = this.W, ox = W.x0 + (c % W.nx) * W.chunk, oz = W.z0 + (c / W.nx | 0) * W.chunk;
    for (let i = W.bptr[c]; i < W.bptr[c + 1]; i++) {
      const x = W.bx[i], z = W.bz[i]; if (W.gone.has(i) || ZONES.some(q => q.clear && Math.hypot(x - q.x, z - q.z) < q.clear)) continue; const a = W.ba[i], w = W.bw[i], d = W.bd[i], fl = W.bf[i], sd = hash(i, 91) * 1e9 | 0, y = W.H(x, z) - .6, h = (fl === 1 ? 3.6 : fl * 3.35 + .4), f = frame(x + Math.sin(a) * d / 2 - ox, y + .6, z - Math.cos(a) * d / 2 - oz, a), wc = WALLS[hash(sd, 1) * WALLS.length | 0], tin = TINS[hash(sd, 10) * TINS.length | 0]; f.seed = hash(sd, 7) * 255 | 0; f.lit = W.bc[i] <= 3 ? 120 : 50; B.hc = [0, 0, hash(sd, 4) * 8 | 0, 0];
      box(B, f, -w / 2, w / 2, 0, h, -d, 0, wc, K.FARWALL, 'FBLR', .8, 1); box(B, f, -w / 2, w / 2, -.6, 0, -d, 0, 0x8d877e, K.CEMENT, 'FBLR', .6); if (fl > 2 && hash(sd, 9) > .42) { rect(B, f, [-w / 2, h, 0], [w, 0, 0], [0, 0, -d], null, 0x9d998f, K.CONCRETE); if (d > 6) box(B, f, -w * .3, w * .1, h, h + 2.4, -d * .8, -d * .45, tin, K.TIN, 'FBLRT', .9); } else { const m = d / 2, r = Math.min(w, d) * .18; rect(B, f, [-w / 2 - .3, h, .3], [w + .6, 0, 0], [0, r, -m - .3], null, tin, K.TIN); rect(B, f, [w / 2 + .3, h, -d - .3], [-w - .6, 0, 0], [0, r, m + .3], null, tin, K.TIN); tri3(B, f, [w / 2, h, 0], [w / 2, h, -d], [w / 2, h + r, -m], wc, K.PLASTER, .9); tri3(B, f, [-w / 2, h, -d], [-w / 2, h, 0], [-w / 2, h + r, -m], wc, K.PLASTER, .9); }
    } B.hc = [0, 0, 0, 0];
  }

  // cột điện, dây, đèn đường, cây phố, dải phân cách, đèn tín hiệu
  street(c, B, P, wires, trees, props = {}, near = false) {
    const W = this.W, ox = W.x0 + (c % W.nx) * W.chunk, oz = W.z0 + (c / W.nx | 0) * W.chunk, q = [0, 0, 0, 0], q2 = [0, 0, 0, 0], inC = (x, z) => W.chunkOf(x, z) === c;
    for (const e of W.edgesIn(c)) {
      const cl = W.ec[e]; if (cl > 6) continue; const w = W.ew[e] / 2, sw = W.es[e], L = W.elen[e], t0 = W.trim[e * 2] + 2, t1 = L - W.trim[e * 2 + 1] - 2, med = W.em[e], sd = W.en[e] || e, side = hash(sd, 21) < .5 ? 1 : -1, urban = sw > .3 || (W.at(e, L / 2, q), W.coverAt(q[0], q[1]) === COVER.URBAN), P0 = (s, u, out) => { W.at(e, s, q2); out[0] = q2[0] - q2[3] * u; out[1] = q2[1] + q2[2] * u; out[2] = q2[2]; out[3] = q2[3]; return out; };
      const qd = W.closed && W.closed.has(e);   // đoạn trong quảng trường: không cột điện, không cây che, chỉ có đèn
      // Biển tên cách góc phố một khoảng, hai mặt chữ quay về hai chiều lưu thông.
      const sign = this.roadSigns[W.en[e]];
      if (sign >= 0 && sw >= 1.1 && t1-t0 > 15 && med <= 0) {
        for (const end of [0,1]) {
          const id = end ? W.eb[e] : W.ea[e];
          if (W.nptr[id+1]-W.nptr[id]<3) continue;
          const p=P0(end?t1-2:t0+2,(end?-1:1)*(w+.62),[0,0,0,0]);
          if(!inC(p[0],p[1])) continue;
          const f=frame(p[0]-ox,W.H(p[0],p[1]),p[1]-oz,Math.atan2(p[2],-p[3]));
          beam(B,f,[0,0,0],[0,2.94,0],.048,6,0xb2b5b7,K.METAL);
          box(B,f,-.075,.075,.05,.35,-.075,.075,0x898789,K.CEMENT);
          box(B,f,-.84,.84,2.48,2.94,-.06,.06,0x195695,K.METAL,'LRTD');
          for (const h of [-1,1]) rect(B,f,[-h*.84,2.48,h*.06],[h*1.68,0,0],[0,.46,0],signUV(160+sign),0xffffff,K.SIGN);
        }
      }
      if (!qd && (cl <= 5 || urban)) { // cột điện một bên đường, dây võng giữa hai cột
        const gap = 36, n = Math.floor((L - 8) / gap), u = (med > 0 ? 1 : side) * (w + (sw > .3 ? .45 : 1.3)); let pv = null;
        for (let i = 0; i <= n; i++) { const s = (L - n * gap) / 2 + i * gap, a = P0(s, u, [0, 0, 0, 0]), y = W.H(a[0], a[1]), hP = cl <= 3 ? 9.2 : 7.6; if (inC(a[0], a[1])) P(cl <= 3 && i % 3 === 0 ? 'poleT' : 'pole', a[0], a[1], Math.atan2(a[2], a[3]) + Math.PI / 2, hP / 8, hash(e, i)); if (pv && inC((a[0] + pv[0]) / 2, (a[1] + pv[1]) / 2)) for (const [dh, du, sag] of cl <= 3 ? [[-.25, -.8, .5], [-.25, .8, .5], [-1.7, .12, .9], [-1.85, .16, 1.15], [-2, .1, 1.3]] : [[-.3, 0, .6], [-1.4, .1, .9], [-1.6, .14, 1.2]]) { const px = -a[3] * du, pz = a[2] * du, S = 5; for (let k = 0; k < S; k++) for (const t of [k / S, (k + 1) / S]) wires.push(lerp(pv[0], a[0], t) + px - ox, lerp(pv[2], y + hP, t) + dh - sag * 4 * t * (1 - t), lerp(pv[1], a[1], t) + pz - oz); } pv = [a[0], a[1], y + hP]; }
      }
      const a = [0, 0, 0, 0]; if (!qd && (cl <= 3 || (cl === 4 && urban && hash(sd, 31) < .55))) { // đèn đường
        const step = cl <= 3 ? 30 : 38; for (let s = t0 + 6, i = 0; s < t1; s += step, i++) { if (med > 0) { P0(s, -(w + med / 2), a); if ((a[2] > .02 || (Math.abs(a[2]) <= .02 && a[3] > 0)) && inC(a[0], a[1])) P('lamp2', a[0], a[1], Math.atan2(a[2], a[3]), 1, hash(e, i, 2)); } else { const g = cl <= 2 && i % 2 ? -side : cl <= 2 ? side : -side; P0(s, g * (w + .5), a); if (inC(a[0], a[1])) P('lamp', a[0], a[1], Math.atan2(-g * -a[3], -g * a[2]), cl <= 3 ? 1 : .8, hash(e, i, 2)); } }
      }
      if (!qd && urban && cl <= 5) { // thùng rác, túi rác, tủ điện, nắp cống, biển báo
        const k0 = sw > .3 ? 1 : 0; for (let s = t0 + 5 + hash(e, 71) * 14, i = 0; s < t1; s += 17 + hash(e, i, 72) * 20, i++) { const g = med > 0 || hash(e, i, 73) < .5 ? 1 : -1, r = hash(e, i, 74); P0(s, g * (w + (k0 ? .55 : .9)), a); if (!inC(a[0], a[1])) continue; const an = Math.atan2(-g * -a[3], -g * a[2]); if (r < .22) P('thung_rac_xanh', a[0], a[1], an, 1, hash(e, i, 75)); else if (r < .40) { P('bao_rac', a[0], a[1], hash(e, i, 76) * 6, .8 + hash(e, i, 77) * .3, 0); if (hash(e, i, 78) < .5) P('thung_giay', a[0] + a[2] * .6, a[1] + a[3] * .6, 1, .9, .3); } else if (r < .52 && cl <= 4) P(hash(e, i, 79) < .5 ? 'tu_dien_1' : 'tu_dien_2', a[0], a[1], an, 1, .5); else if (r < .62 && cl <= 4) P('bien_cam_dau', a[0], a[1], Math.atan2(-a[2] * g, -a[3] * g), 1, 0); }
        for (let s = t0 + 8 + hash(e, 81) * 18, i = 0; s < t1; s += 26 + hash(e, i, 82) * 24, i++) { P0(s, (hash(e, i, 83) - .5) * w * 1.1, a); if (inC(a[0], a[1])) P('nap_cong', a[0], a[1], hash(e, i, 84) * 6, .95, .5, .012); }
      }
      if (!qd && cl <= 7) { // lớp dán trên mặt đường: miếng vá, ổ gà, vệt dầu, vệt phanh, đất đỏ tràn. y ở đây là độ cao trên mặt đất
        const D = (k, x, z, r, sc, sd, dy = .056) => { if (inC(x, z)) (props['dc_' + k] ||= []).push(x, dy, z, r, sc, sd); }, dirt = cl === 7, hd = Math.atan2(q[2], q[3]);
        for (let s = t0 + hash(e, 90) * 9, i = 0; s < t1; s += 8 + hash(e, i, 91) * 13, i++) { const r = hash(e, i, 92), u = (hash(e, i, 93) - .5) * 2; P0(s, u * (w - .8), a); const al = Math.atan2(a[2], a[3]); if (dirt) { if (r < .3) D('o_ga_' + (r * 13 | 0) % 4, a[0], a[1], r * 60, .9 + hash(e, i, 94) * .9, .5, .036); continue; }
          if (r < .24) { P0(s, (u < 0 ? -1 : 1) * (w - .55 - hash(e, i, 95) * .5), a); D('va_' + (r * 97 | 0) % 4, a[0], a[1], al + Math.PI / 2, .8 + hash(e, i, 94) * .5, hash(e, i, 96)); } else if (r < .24 + (cl >= 4 ? .14 : .04)) D('o_ga_' + (r * 113 | 0) % 4, a[0], a[1], r * 90, .55 + hash(e, i, 94) * .6, .9); else if (r < .52) { P0(s, (u < 0 ? -1 : 1) * (w * (.28 + .5 * hash(e, i, 97))), a); D('dau', a[0], a[1], r * 77, .5 + hash(e, i, 94) * .9, hash(e, i, 96)); } else if (r > .86) { P0(s, (u < 0 ? -1 : 1) * (w - .3), a); D('dat_do', a[0], a[1], al + Math.PI / 2, .6 + hash(e, i, 94) * .9, hash(e, i, 96)); } }
        for (const [end, sg] of [[0, -1], [1, 1]]) if (cl <= 4 && t1 - t0 > 20 && hash(e, end, 98) < .55) { P0(end ? t1 - 5 - hash(e, end, 99) * 7 : t0 + 5 + hash(e, end, 99) * 7, sg * w * (.35 + .3 * hash(e, end, 89)), a); D('phanh', a[0], a[1], Math.atan2(a[2], a[3]), .8 + hash(e, end, 88) * .5, hash(e, end, 87)); }
      }
      if (med > 0 && med < 14) for (let s = t0 + 2, i = 0; s < t1 - 2; s += 7.5, i++) { P0(s, -(w + med / 2), a); if ((a[2] > .02 || (Math.abs(a[2]) <= .02 && a[3] > 0)) && inC(a[0], a[1])) { if (med > 1.4) { if (i % 2 === 0) trees.push(a[0], W.H(a[0], a[1]) + .2, a[1], .8 + hash(e, i) * .35, hash(e, i, 4) * 6.28, 4); if (near) { const al = Math.atan2(a[2], a[3]) - Math.PI / 2, fl = hash(sd, 55) < .6 ? 3 : 5, rows = med > 1.9 ? [-.24, .24] : [0], b = [0, 0, 0, 0]; for (const r of rows) for (let q = 0; q < 7; q++) { const n = i * 7 + q; P0(s + (q - 3) * 1.06, -(w + med / 2) + r * med, b); const hoa = n % fl === 1 && r >= 0; trees.push(b[0], W.H(b[0], b[1]) + .22, b[1], (hoa ? .62 : .78) + hash(e, n, 7) * .16, al, hoa ? 18 : 17); } } } } }   // hàng rào cây xén thật, điểm hoa giấy
      if (!qd && sw >= 1.4) { const kind = sd === this.hv ? 21 : [20, 21, 5, 20, 6, 21, 2, 20, 21][hash(sd, 41) * 9 | 0], den = .55 + hash(sd, 43) * .3; for (const g of med > 0 ? [1] : [-1, 1]) for (let s = t0 + 3 + (g > 0 ? 0 : 4), i = 0; s < t1; s += 9.5, i++) { if (hash(e, i, g + 50) > den) continue; P0(s, g * (w + .95), a); if (inC(a[0], a[1])) { trees.push(a[0], W.H(a[0], a[1]) + .15, a[1], .78 + hash(e, i, g + 51) * .3, hash(e, i, 52) * 6.28, kind); if (hash(e, i, g + 60) < .62) (props[hash(e, i, g + 61) < .4 ? 'dc_la_day' : 'dc_la_thua'] ||= []).push(a[0] + (hash(e, i, 62) - .5) * 1.6, hash(e, i, g + 63) < .5 ? .196 : .058, a[1] + (hash(e, i, 64) - .5) * 1.6, hash(e, i, 65) * 6, .8 + hash(e, i, 66) * .5, hash(e, i, 67)); } } }
      for (const [end, h] of [[0, e * 2], [1, e * 2 + 1]]) { const v = end ? W.eb[e] : W.ea[e]; if (!W.isSignal[v] || cl > 4 || (W.ef[e] & 1 && !end)) continue; const s = end ? L - W.trim[h] - .5 : W.trim[h] + .5; P0(s, (end ? 1 : -1) * (w + .6), a); if (inC(a[0], a[1])) P('signal', a[0], a[1], Math.atan2(a[2], a[3]) + (end ? 0 : Math.PI), 1, Math.abs(a[2]) > .707 ? 1 : 0); }
      if (W.ef[e] & 2 && cl <= 6) { // lan can cầu
        const S = this.sections(e, 6), f = { x: 0, y: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, seed: 9, lit: 60 }; for (let j = 0; j + 1 < S.length; j++) { const A = S[j], C = S[j + 1]; if (!inC((A[1] + C[1]) / 2, (A[2] + C[2]) / 2)) continue; for (const g of [-1, 1]) { if (g < 0 && med > 0) continue; const o = g * (w + sw + .1), pt = (Z, dy) => [Z[1] + Z[3] * o - ox, Math.max(W.H(Z[1], Z[2]), bridgeY(W, e, Z[0])) + dy, Z[2] + Z[4] * o - oz], p = pt(A, 0), r = pt(C, 0), up = v => [0, v, 0], d = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; rect(B, f, [p[0], p[1] - 1.6, p[2]], d, up(1.85), null, 0xb9b5aa, K.CEMENT, .8); rect(B, f, [r[0], r[1] - 1.6, r[2]], d.map(v => -v), up(1.85), null, 0xb9b5aa, K.CEMENT, .8); beam(B, f, [p[0], p[1] + 1.05, p[2]], [r[0], r[1] + 1.05, r[2]], .05, 4, 0xdfe5e8, K.METAL); beam(B, f, [p[0], p[1] + .68, p[2]], [r[0], r[1] + .68, r[2]], .035, 4, 0xdfe5e8, K.METAL); beam(B, f, [p[0], p[1], p[2]], [p[0], p[1] + 1.1, p[2]], .06, 4, 0xdfe5e8, K.METAL); } }
      }
    }
  }
  // cây theo lớp phủ. loại: 0 thông, 1 cây tán tròn, 2 tán cao, 3 cây rừng tạp, 4 cau, 5 bằng lăng, 6 phượng, 7 chuối, 8 tre
  forest(c, occ, trees, far) {
    const W = this.W, ox = W.x0 + (c % W.nx) * W.chunk, oz = W.z0 + (c / W.nx | 0) * W.chunk, cell = 8, n = 32;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const s = c * 131 + j * n + i, r = hash(s, 1), x = ox + (i + .15 + hash(s, 2) * .7) * cell, z = oz + (j + .15 + hash(s, 3) * .7) * cell, cv = W.coverAt(x, z); let p = 0, k = 1, sc = 1;
      if (cv === COVER.PINE) { p = .86; k = 0; sc = .85 + hash(s, 4) * .45; } else if (cv === COVER.TREE) { p = .5; k = [3, 3, 1, 2, 8, 3][hash(s, 5) * 6 | 0]; sc = .8 + hash(s, 4) * .5; } else if (cv === COVER.COFFEE) { p = .045; k = 2; sc = .8; } else if (cv === COVER.URBAN) { p = .15; k = [1, 2, 7, 5, 6, 3, 4][hash(s, 5) * 7 | 0]; sc = .55 + hash(s, 4) * .4; }
      else if (cv === COVER.GRASS) { p = .02; k = 3; } else if (cv === COVER.CROP) { p = .018; k = 7; sc = .9; } else if (cv === COVER.RED) { p = .01; k = 3; } else if (cv === COVER.LAWN) { p = .2; k = [1, 0, 2, 5, 0][hash(s, 5) * 5 | 0]; sc = .7 + hash(s, 4) * .4; } else if (cv === COVER.PINK) { p = .012; k = 0; }
      if (far && (cv === COVER.PINE || cv === COVER.TREE)) { if ((i + j) & 1) continue; sc *= 1.18; } if (r > p || (occ && occ(x, z)) || inField(x, z) || inOffice(x, z)) continue; const y = W.H(x, z); trees.push(x, y - .1, z, sc, hash(s, 6) * 6.28, k);
    }
  }
  // dọn cây và đồ vật trước lối vào các địa điểm (W.thoang), giữ lại cột điện và đèn đường
  thoang(c, trees, props) { const W = this.W, ox = W.x0 + (c % W.nx) * W.chunk, oz = W.z0 + (c / W.nx | 0) * W.chunk, L = W.thoang.filter(q => q.x > ox - q.r - 9 && q.x < ox + 265 + q.r && q.z > oz - q.r - 9 && q.z < oz + 265 + q.r); if (!L.length) return; const loc = a => { let n = 0; for (let i = 0; i < a.length; i += 6) { if (L.some(q => Math.hypot(a[i] - q.x, a[i + 2] - q.z) < q.r)) continue; if (n !== i) for (let k = 0; k < 6; k++) a[n + k] = a[i + k]; n += 6; } a.length = n; }; loc(trees); for (const k in props) if (!/^(pole|lamp|signal)/.test(k)) loc(props[k]); }
  chunk(c, near) {
    const W = this.W, B = new Buf(near ? 16384 : 4096), props = {}, wires = [], trees = [], P = (k, x, z, r, s, sd, dy = .18) => (props[k] ||= []).push(x, W.H(x, z) + dy, z, r, s, sd), occ = this.occupancy(c);
    B.lod = 1; if (near) { this.buildings(c, B, this.propsFor(props, W.x0 + (c % W.nx) * W.chunk, W.z0 + (c / W.nx | 0) * W.chunk, 1)); this.street(c, B, P, wires, trees, props, true); } else { this.farBuildings(c, B); this.street(c, new Buf(16), () => {}, [], trees); }
    this.forest(c, occ, trees, !near); this.thoang(c, trees, props); const o = { c, near, road: this.roads(c, near), wall: B.done(), trees: new Float32Array(trees), wires: near ? new Float32Array(wires) : null, props: {} }; for (const k in props) o.props[k] = new Float32Array(props[k]); return o;
  }
}
export function transferables(o) { const t = []; const w = v => { if (v && v.buffer) t.push(v.buffer); else if (v && typeof v === 'object') Object.values(v).forEach(w); }; w(o); return t; }
