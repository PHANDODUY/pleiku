// Hàng rào cây ở dải phân cách (vẽ theo cụm) và danh sách đèn đường cho phần chiếu sáng ban đêm. Các đồ vật khác nằm ở batch.js.
import { T, castShadow } from '../gfx/shader.js';
import { K, CELL, cellUV } from './atlas.js';
import { Buf, frame, box, beam, lathe, rect } from './meshbuf.js';
import { hash } from '../core/util.js';

export const F0 = () => { const f = frame(0, 0, 0, Math.PI); f.rx = 1; f.rz = 0; f.nx = 0; f.nz = 1; return f; };
export function toGeo(o, dyn) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.BufferAttribute(o.n, 4, true)); g.setAttribute('aUv', new T.BufferAttribute(o.uv, 2)); g.setAttribute('aC', new T.BufferAttribute(o.c, 4, true)); g.setAttribute('aK', new T.BufferAttribute(o.k, 4)); g.setAttribute('aH', new T.BufferAttribute(o.h, 4, true)); g.setIndex(new T.BufferAttribute(o.i, 1)); const n = o.i.length; g.addGroup(0, n - o.cut, 0); if (o.cut) g.addGroup(n - o.cut, o.cut, 1); return g;
}
export const DEFS = {
  hedge: [B => { const f = F0(); box(B, f, -.62, .62, 0, .85, -3.75, 3.75, 0x4f8a34, K.LEAF, 'FBLRT', .6, 1); for (let i = 0; i < 7; i++) for (const g of [-1, 1]) lathe(B, f, g * (.2 + hash(i, 3) * .3), -3.3 + i * 1.1, [[.0, .8], [.22, .9], [.18, 1.08], [0, 1.15]], 5, [0xe2588c, 0xf0a52e, 0x6fa83c][i % 3], K.LEAF); }, 260, 200, 0],
};

export class Props {
  constructor(scene, mats, W) {
    this.W = W; this.li = []; this.pool = {}; this.q = 1; const m = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0); this.tmp = { m, q, Y, p: new T.Vector3(), s: new T.Vector3() };
    for (const k in DEFS) { const [fn, cap, range] = DEFS[k], B = new Buf(1024); fn(B); const g = toGeo(B.done()), im = new T.InstancedMesh(g, mats[0], cap); im.frustumCulled = false; castShadow(im); im.count = 0; im.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(im); this.pool[k] = { im, cap, range }; }
  }
  // đèn đường đang có quanh camera, dạng mảng phẳng cho gfx/lamps.js
  lights() { return this.li; }
  gather(chunks, cam) { const o = this.li = []; for (const ch of chunks) { const p = ch.props || {}, add = (a, i, dx, dy, dz, R, c, k) => { const y = a[i + 3], z = a[i + 4], cs = Math.cos(y), sn = Math.sin(y); o.push(a[i] + (dx * cs + dz * sn) * z, a[i + 1] + dy * z, a[i + 2] + (dz * cs - dx * sn) * z, R, c[0] * k, c[1] * k, c[2] * k, 0, 0, -1, 0, .12); }; if (p.lamp) for (let i = 0; i < p.lamp.length; i += 6) add(p.lamp, i, 0, 8.22, 2.0, 26, p.lamp[i + 4] < 1 ? [1, .60, .26] : [1, .84, .62], p.lamp[i + 4] < 1 ? 26 : 44); if (p.lamp2) for (let i = 0; i < p.lamp2.length; i += 6) for (const g of [-1, 1]) add(p.lamp2, i, g * 2.2, 9.12, 0, 28, [1, .86, .66], 48); if (ch.lights) o.push(...ch.lights); } this.version = (this.version || 0) + 1; }
  // chọn các vật gần camera nhất từ những ô đang nạp
  refill(chunks, cam) {
    this.gather(chunks, cam);
    const { m, q, Y, p, s } = this.tmp; for (const k in this.pool) {
      const P = this.pool[k], R = P.range * this.q, R2 = R * R, L = []; for (const ch of chunks) { const a = ch.props && ch.props[k]; if (!a) continue; for (let i = 0; i < a.length; i += 6) { const d = (a[i] - cam.x) ** 2 + (a[i + 2] - cam.z) ** 2; if (d < R2) L.push([d, a, i]); } } if (L.length > P.cap) L.sort((x, y) => x[0] - y[0]); const n = Math.min(P.cap, L.length);
      for (let j = 0; j < n; j++) { const [, a, i] = L[j]; p.set(a[i], a[i + 1], a[i + 2]); q.setFromAxisAngle(Y, a[i + 3]); const z = a[i + 4]; k === 'hedge' ? s.set(z, 1, 1) : s.set(z, z, z); m.compose(p, q, s); P.im.setMatrixAt(j, m); }
      P.im.count = n; P.im.instanceMatrix.needsUpdate = true; if (P.im.instanceColor) P.im.instanceColor.needsUpdate = true;
    }
  }
}
