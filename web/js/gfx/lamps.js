// Đèn ban đêm: tối đa 254 đèn quanh camera, chia theo lưới ô 4 m để mỗi điểm ảnh chỉ tính vài đèn gần nhất.
import { T, G } from './shader.js';
const N = 64, CELL = 4, MAX = 254;

export class Lamps {
  constructor() {
    this.g = new Uint8Array(N * N * 4); this.d = new Float32Array(256 * 3 * 4); this.w = new Float32Array(N * N * 4);
    this.gt = new T.DataTexture(this.g, N, N, T.RGBAFormat, T.UnsignedByteType); this.dt = new T.DataTexture(this.d, 256, 3, T.RGBAFormat, T.FloatType);
    for (const t of [this.gt, this.dt]) { t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; }
    G.uLampG.value = this.gt; G.uLampD.value = this.dt; this.count = 0; this.at = new T.Vector3(1e9, 0, 0);
  }
  // list: mảng phẳng, mỗi đèn 12 số [x, y, z, tầm, r, g, b, 0, hướng x, y, z, cos nửa góc]
  rebuild(cam, list) {
    this.at.copy(cam); const x0 = Math.round(cam.x / CELL - N / 2) * CELL, z0 = Math.round(cam.z / CELL - N / 2) * CELL, S = []; for (let i = 0; i < list.length; i += 12) { const d = Math.hypot(list[i] - cam.x, list[i + 2] - cam.z); if (d < N * CELL * .62) S.push([d, i]); }
    S.sort((a, b) => a[0] - b[0]); const n = this.count = Math.min(S.length, MAX), { g, d, w } = this; g.fill(0); w.fill(0);
    for (let k = 0; k < n; k++) {
      const o = S[k][1], x = list[o], z = list[o + 2], R = list[o + 3], p = Math.max(list[o + 4], list[o + 5], list[o + 6]); for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) d[(r * 256 + k) * 4 + q] = list[o + r * 4 + q];
      const i0 = Math.max(0, Math.floor((x - R - x0) / CELL)), i1 = Math.min(N - 1, Math.floor((x + R - x0) / CELL)), j0 = Math.max(0, Math.floor((z - R - z0) / CELL)), j1 = Math.min(N - 1, Math.floor((z + R - z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const cx = x0 + (i + .5) * CELL, cz = z0 + (j + .5) * CELL, dd = (cx - x) ** 2 + (cz - z) ** 2; if (dd > (R + 2.8) ** 2) continue; const s = p / (6 + dd), b = (j * N + i) * 4; let q = 3; if (s <= w[b + 3]) continue;
        while (q > 0 && w[b + q - 1] < s) { w[b + q] = w[b + q - 1]; g[b + q] = g[b + q - 1]; q--; } w[b + q] = s; g[b + q] = k + 1;
      }
    }
    this.gt.needsUpdate = this.dt.needsUpdate = true; G.uLampO.value.set(x0, z0, 1 / CELL, N);
  }
}
