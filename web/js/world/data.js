// Đọc world.bin (do gis/04_export_web.py tạo). Tệp này chạy được cả trong Worker nên không dùng DOM hay three.js.
import { patchWorld } from './patch.js';
const TYPES = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array, i4: Int32Array, u4: Uint32Array };
const WIDTH = { i1: 1, u1: 1, i2: 2, u2: 2, i4: 4, u4: 4 };

async function inflate(u8) {
  if (typeof DecompressionStream === 'function') {
    try {
      const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate'));
      return new Uint8Array(await new Response(s).arrayBuffer());
    } catch { /* trình duyệt cũ: giải nén bằng JS */ }
  }
  return inflateJS(u8.subarray(2));
}

// Giải nén DEFLATE thuần JS cho iPhone cũ (trước iOS 16.4)
export function inflateJS(src) {
  let out = new Uint8Array(src.length * 6), op = 0, ip = 0, bits = 0, nb = 0;
  const need = n => { while (nb < n) { bits |= src[ip++] << nb; nb += 8; } };
  const get = n => { if (!n) return 0; need(n); const v = bits & ((1 << n) - 1); bits >>>= n; nb -= n; return v; };
  const room = n => { if (op + n > out.length) { const o = new Uint8Array(Math.max(out.length * 2, op + n)); o.set(out); out = o; } };
  const huff = len => {
    const cnt = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(len.length);
    for (const l of len) cnt[l]++; cnt[0] = 0;
    for (let i = 1; i < 16; i++) off[i] = off[i - 1] + cnt[i - 1];
    len.forEach((l, i) => { if (l) sym[off[l]++] = i; });
    return { cnt, sym };
  };
  const dec = h => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= get(1); const c = h.cnt[l]; if (code - c < first) return h.sym[idx + code - first]; idx += c; first = (first + c) << 1; code <<= 1; } throw new Error('deflate'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const fl = Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8), FL = huff(fl), FD = huff(Array(30).fill(5));
  for (let last = 0; !last;) {
    last = get(1); const t = get(2);
    if (t === 0) { bits = 0; nb = 0; const n = src[ip] | src[ip + 1] << 8; ip += 4; room(n); out.set(src.subarray(ip, ip + n), op); op += n; ip += n; continue; }
    let hl = FL, hd = FD;
    if (t === 2) {
      const nl = get(5) + 257, nd = get(5) + 1, nc = get(4) + 4, cl = Array(19).fill(0), ord = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
      for (let i = 0; i < nc; i++) cl[ord[i]] = get(3);
      const hc = huff(cl), L = [];
      while (L.length < nl + nd) { const s = dec(hc); if (s < 16) L.push(s); else { const v = s === 16 ? L[L.length - 1] : 0; let r = s === 16 ? 3 + get(2) : s === 17 ? 3 + get(3) : 11 + get(7); while (r--) L.push(v); } }
      hl = huff(L.slice(0, nl)); hd = huff(L.slice(nl));
    }
    for (;;) {
      const s = dec(hl); if (s === 256) break;
      if (s < 256) { room(1); out[op++] = s; continue; }
      const l = LB[s - 257] + get(LX[s - 257]), ds = dec(hd), d = DB[ds] + get(DX[ds]); room(l);
      for (let i = 0; i < l; i++, op++) out[op] = out[op - d];
    }
  }
  return out.slice(0, op);
}

export async function fetchWorld(url, onProgress) {
  const r = await fetch(url); if (!r.ok) throw new Error('Không tải được bản đồ: ' + r.status);
  let buf;
  if (r.body && onProgress) {
    const rd = r.body.getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onProgress(n); }
    buf = new Uint8Array(n); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  } else buf = new Uint8Array(await r.arrayBuffer());
  return buf;
}

export async function parseWorld(u8) {
  if (String.fromCharCode(...u8.subarray(0, 4)) !== 'PLK1') throw new Error('Tệp bản đồ hỏng');
  const hl = new DataView(u8.buffer, u8.byteOffset).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + hl))), base = 8 + hl, A = {};
  await Promise.all(Object.entries(head.arrays).map(async ([k, [t, shape, off, len]]) => {
    const raw = await inflate(u8.subarray(base + off, base + off + len)), w = WIDTH[t], n = raw.length / w, b = new Uint8Array(raw.length);
    if (w === 1) b.set(raw); else for (let p = 0, s = 0; p < w; p++) for (let i = 0; i < n; i++) b[i * w + p] = raw[s++];
    A[k] = new TYPES[t](b.buffer); A[k].shape = shape;
  }));
  return patchWorld(new World(head, A));
}

export const CLS = { TRUNK: 0, PRIMARY: 1, SECONDARY: 2, TERTIARY: 3, RESIDENTIAL: 4, UNCLASSIFIED: 5, SERVICE: 6, TRACK: 7, PATH: 8 };
export const COVER = { GRASS: 0, URBAN: 1, COFFEE: 2, TEA: 3, PINE: 4, TREE: 5, RED: 6, WATER: 7, CROP: 8, PINK: 9, ROCK: 10, PADDY: 11, DAQUY: 12, PLAZA: 13, LAWN: 14 };

export class World {
  constructor(m, A) {
    this.meta = m; this.x0 = m.x0; this.z0 = m.z0; this.x1 = m.x1; this.z1 = m.z1;
    // độ cao
    const [hh, hw] = A.height.shape, g = this.height = new Float32Array(hh * hw); this.hw = hw; this.hh = hh; this.cellH = m.cellH; this.hx0 = m.hx0; this.hz0 = m.hz0;
    for (let j = 0, r = 0; j < hh; j++) { r += A.height[j * hw]; let v = r; g[j * hw] = v / 10; for (let i = 1; i < hw; i++) { v += A.height[j * hw + i]; g[j * hw + i] = v / 10; } }
    this.cover = A.cover; [this.ch, this.cw] = A.cover.shape; this.cellC = m.cellC;
    // nút và cạnh
    const nN = this.nN = A.node.length / 2, nx = this.nodeX = new Float32Array(nN), nz = this.nodeZ = new Float32Array(nN);
    for (let i = 0, a = 0, b = 0; i < nN; i++) { a += A.node[i * 2]; b += A.node[i * 2 + 1]; nx[i] = a / 10 + m.x0; nz[i] = b / 10 + m.z0; }
    const nE = this.nE = A.ea.length; this.ea = A.ea; this.eb = A.eb; this.ec = A.ec; this.en = A.en; this.ef = A.ef;
    this.ew = Float32Array.from(A.ew, v => v / 10); this.es = Float32Array.from(A.es, v => v / 10); this.em = Float32Array.from(A.em, v => v ? v / 5 : -1);
    const ptr = this.eptr = new Uint32Array(nE + 1); for (let i = 0; i < nE; i++) ptr[i + 1] = ptr[i] + A.ep[i] + 2;
    const px = this.px = new Float32Array(ptr[nE]), pz = this.pz = new Float32Array(ptr[nE]), ps = this.ps = new Float32Array(ptr[nE]); this.elen = new Float32Array(nE);
    for (let i = 0, k = 0; i < nE; i++) {
      let o = ptr[i], x = Math.round((nx[A.ea[i]] - m.x0) * 10), z = Math.round((nz[A.ea[i]] - m.z0) * 10); px[o] = nx[A.ea[i]]; pz[o] = nz[A.ea[i]];
      for (let j = 0; j < A.ep[i]; j++, k++) { x += A.pt[k * 2]; z += A.pt[k * 2 + 1]; o++; px[o] = x / 10 + m.x0; pz[o] = z / 10 + m.z0; }
      o++; px[o] = nx[A.eb[i]]; pz[o] = nz[A.eb[i]];
      let s = 0; for (let j = ptr[i] + 1; j <= o; j++) { s += Math.hypot(px[j] - px[j - 1], pz[j] - pz[j - 1]); ps[j] = s; } this.elen[i] = s;
    }
    // cạnh kề mỗi nút: nửa cạnh = e*2 (rời A) hoặc e*2+1 (rời B), sắp theo góc
    const deg = this.nptr = new Uint32Array(nN + 1); for (let i = 0; i < nE; i++) { deg[A.ea[i] + 1]++; deg[A.eb[i] + 1]++; } for (let i = 0; i < nN; i++) deg[i + 1] += deg[i];
    const adj = this.nadj = new Uint32Array(nE * 2), fill = deg.slice(); for (let i = 0; i < nE; i++) { adj[fill[A.ea[i]]++] = i * 2; adj[fill[A.eb[i]]++] = i * 2 + 1; }
    this.hang = new Float32Array(nE * 2); const d = [0, 0]; for (let h = 0; h < nE * 2; h++) { this.outDir(h, d); this.hang[h] = Math.atan2(d[1], d[0]); }
    for (let i = 0; i < nN; i++) if (deg[i + 1] - deg[i] > 1) adj.subarray(deg[i], deg[i + 1]).sort((a, b) => this.hang[a] - this.hang[b]);
    // nhà, sắp theo ô 256 m
    this.chunk = m.chunk; this.nx = m.nx; this.nz = m.nz; const nC = m.nx * m.nz; this.bptr = new Uint32Array(nC + 1); for (let i = 0; i < nC; i++) this.bptr[i + 1] = this.bptr[i] + A.bn[i];
    const nB = this.nB = A.bx.length; this.bx = new Float32Array(nB); this.bz = new Float32Array(nB);
    for (let c = 0; c < nC; c++) { const ox = m.x0 + (c % m.nx) * m.chunk, oz = m.z0 + (c / m.nx | 0) * m.chunk; for (let i = this.bptr[c]; i < this.bptr[c + 1]; i++) { this.bx[i] = ox + A.bx[i] / 256; this.bz[i] = oz + A.bz[i] / 256; } }
    this.bw = Float32Array.from(A.bw, v => v / 2); this.bd = Float32Array.from(A.bd, v => v / 2); this.ba = Float32Array.from(A.ba, v => v / 65536 * Math.PI * 2);
    this.bf = A.bf; this.bt = Uint8Array.from(A.bt, v => v & 15); this.bc = Uint8Array.from(A.bt, v => v >> 4);
    // cạnh đi qua từng ô
    const lists = new Map(); for (let i = 0; i < nE; i++) {
      let last = -1; for (let j = ptr[i]; j < ptr[i + 1] - 1; j++) {
        const L = ps[j + 1] - ps[j], n = Math.max(1, Math.ceil(L / 60)); for (let t = 0; t <= n; t++) { const c = this.chunkOf(px[j] + (px[j + 1] - px[j]) * t / n, pz[j] + (pz[j + 1] - pz[j]) * t / n); if (c !== last) { let l = lists.get(c); if (!l) lists.set(c, l = []); if (l[l.length - 1] !== i && !l.includes(i)) l.push(i); last = c; } }
      }
    }
    this.cedges = lists; this.isSignal = new Uint8Array(nN); for (const i of m.signals) this.isSignal[i] = 1; for (const i of m.signals_guess) this.isSignal[i] = 2;
  }
  chunkOf(x, z) { return Math.floor((x - this.x0) / this.chunk) + Math.floor((z - this.z0) / this.chunk) * this.nx; }
  edgesIn(c) { return this.cedges.get(c) || []; }
  // hướng rời nút của nửa cạnh h, lấy trung bình khoảng 5 m đầu
  outDir(h, out) {
    const e = h >> 1, a = this.eptr[e], b = this.eptr[e + 1] - 1, rev = h & 1, i0 = rev ? b : a, st = rev ? -1 : 1; let i = i0 + st, L = 0;
    while (i !== (rev ? a : b) && (L = Math.hypot(this.px[i] - this.px[i0], this.pz[i] - this.pz[i0])) < 5) i += st;
    const dx = this.px[i] - this.px[i0], dz = this.pz[i] - this.pz[i0]; L = Math.hypot(dx, dz) || 1; out[0] = dx / L; out[1] = dz / L; return out;
  }
  // độ cao: B-spline bậc ba không lọc trước, trùng với shader và gis/03_build_world.py
  H(x, z) {
    const u = (x - this.hx0) / this.cellH, v = (z - this.hz0) / this.cellH; let i = Math.floor(u), j = Math.floor(v); const f = u - i, g = v - j, W = this.hw;
    if (i < 1 || j < 1 || i > W - 3 || j > this.hh - 3) { i = Math.min(Math.max(i, 1), W - 3); j = Math.min(Math.max(j, 1), this.hh - 3); }
    const a = 1 - f, b = 1 - g, a0 = a * a * a / 6, a1 = (3 * f * f * f - 6 * f * f + 4) / 6, a3 = f * f * f / 6, a2 = 1 - a0 - a1 - a3, b0 = b * b * b / 6, b1 = (3 * g * g * g - 6 * g * g + 4) / 6, b3 = g * g * g / 6, b2 = 1 - b0 - b1 - b3, h = this.height, o = (j - 1) * W + i - 1;
    return b0 * (a0 * h[o] + a1 * h[o + 1] + a2 * h[o + 2] + a3 * h[o + 3]) + b1 * (a0 * h[o + W] + a1 * h[o + W + 1] + a2 * h[o + W + 2] + a3 * h[o + W + 3]) + b2 * (a0 * h[o + 2 * W] + a1 * h[o + 2 * W + 1] + a2 * h[o + 2 * W + 2] + a3 * h[o + 2 * W + 3]) + b3 * (a0 * h[o + 3 * W] + a1 * h[o + 3 * W + 1] + a2 * h[o + 3 * W + 2] + a3 * h[o + 3 * W + 3]);
  }
  coverAt(x, z) { const i = Math.round((x - this.x0) / this.cellC), j = Math.round((z - this.z0) / this.cellC); return i < 0 || j < 0 || i >= this.cw || j >= this.ch ? 0 : this.cover[j * this.cw + i]; }
  // điểm trên cạnh e tại quãng đường s; out = [x, z, dx, dz]
  at(e, s, out) {
    let i = this.eptr[e]; const n = this.eptr[e + 1] - 2, ps = this.ps; while (i < n && ps[i + 1] < s) i++;
    const L = ps[i + 1] - ps[i] || 1, t = (s - ps[i]) / L, dx = this.px[i + 1] - this.px[i], dz = this.pz[i + 1] - this.pz[i];
    out[0] = this.px[i] + dx * t; out[1] = this.pz[i] + dz * t; out[2] = dx / L; out[3] = dz / L; return out;
  }
}
