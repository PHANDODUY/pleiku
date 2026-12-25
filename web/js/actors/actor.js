// Một người: lưới ba mức, bộ xương, tư thế. Mọi khớp ở tư thế gốc có hướng trùng trục thế giới nên phép quay viết trực tiếp theo trục người
// (x trái, y lên, z trước). Tay chân đặt bằng IK hai đoạn: chỉ cần cho biết bàn tay, bàn chân ở đâu và khuỷu, gối chĩa về phía nào.
import { T, castShadow } from '../gfx/shader.js';
import { actorMaterial, skinTexture } from './skin.js';
const V3 = T.Vector3, Q = T.Quaternion, v = Array.from({ length: 14 }, () => new V3()), m4 = new T.Matrix4(), m5 = new T.Matrix4(), q0 = new Q(), q1 = new Q();
// quay hệ (d0, h0) sang (d1, h1): d là hướng xương, h là trục gập
const X0 = new V3(), Y0 = new V3(), Z0 = new V3(), basis = (d, h, m) => { X0.copy(d).normalize(); Z0.crossVectors(X0, h).normalize(); Y0.crossVectors(Z0, X0); return m.makeBasis(X0, Y0, Z0); };
export function turn(d0, h0, d1, h1, out) { basis(d0, h0, m4); basis(d1, h1, m5); return out.setFromRotationMatrix(m5.multiply(m4.transpose())); }
export class Rig {
  constructor(x) { this.n = x.bones.length; this.names = x.bones.map(b => b[0]); this.i = Object.fromEntries(this.names.map((n, i) => [n, i])); this.par = x.bones.map(b => b[1]); this.rest = x.rest.map(r => new V3(...r)); this.off = this.rest.map((r, i) => this.par[i] < 0 ? r.clone() : r.clone().sub(this.rest[this.par[i]])); this.q = this.rest.map(() => new Q()); this.w = this.rest.map(() => new Q()); this.p = this.rest.map(r => r.clone()); this.root = this.rest[0].clone(); this.dir = {}; for (const s of ['_t', '_p']) { const R = n => this.rest[this.i[n + s]], d = (a, b) => R(b).clone().sub(R(a)); const A = { u: d('tay1', 'tay2'), f: d('tay2', 'ban'), t: d('dui', 'cang'), c: d('cang', 'chan'), h: d('ban', 'giua1'), o: d('chan', 'ngonchan') }; A.lu = A.u.length(); A.lf = A.f.length(); A.lt = A.t.length(); A.lc = A.c.length(); A.eh = new V3().crossVectors(A.u, A.f).normalize(); A.kh = new V3(1, 0, 0); this.dir[s] = A; } }
  reset() { for (const q of this.q) q.identity(); this.root.copy(this.rest[0]); return this; }
  set(n, x, y, z) { this.q[this.i[n]].setFromEuler(E.set(x, y, z, 'YXZ')); return this; }
  // tính vị trí và hướng thế giới của mọi khớp (hoặc từ khớp k trở đi)
  solve(k = 0) { for (let i = k; i < this.n; i++) { const a = this.par[i]; if (a < 0) { this.w[i].copy(this.q[i]); this.p[i].copy(this.root); } else { this.w[i].multiplyQuaternions(this.w[a], this.q[i]); this.p[i].copy(this.off[i]).applyQuaternion(this.w[a]).add(this.p[a]); } } return this; }
  world(i, w) { const a = this.par[i]; this.q[i].copy(this.w[a]).invert().multiply(w); this.w[i].copy(w); }
  // hai đoạn: khớp gốc a, giữa b, cuối c tới đích T, khớp giữa chĩa về phía pole
  ik(a, b, c, tgt, pole, d1, d2, l1, l2, h0, sg) { const I = this.i, ia = I[a], ib = I[b], ic = I[c], A = this.p[ia], D = v[0].subVectors(tgt, A), L = Math.min(D.length(), (l1 + l2) * .9985), l = Math.max(L, Math.abs(l1 - l2) + .01); D.normalize(); const P = v[1].copy(pole).addScaledVector(D, -pole.dot(D)).normalize(), ca = Math.min(1, Math.max(-1, (l1 * l1 + l * l - l2 * l2) / (2 * l1 * l))), sa = Math.sqrt(1 - ca * ca), u1 = v[2].copy(D).multiplyScalar(ca).addScaledVector(P, sa), M = v[3].copy(A).addScaledVector(u1, l1), u2 = v[4].copy(A).addScaledVector(D, l).sub(M).normalize(), h1 = v[5].crossVectors(D, P).multiplyScalar(sg).normalize(); this.world(ia, turn(d1, h0, u1, h1, q0)); this.p[ib].copy(this.off[ib]).applyQuaternion(this.w[ia]).add(this.p[ia]); this.world(ib, turn(d2, h0, u2, h1, q1)); this.solve(ib + 1); void ic; return this; }
  arm(s, tgt, pole) { const A = this.dir[s]; return this.ik('tay1' + s, 'tay2' + s, 'ban' + s, tgt, pole, A.u, A.f, A.lu, A.lf, A.eh, -1); }
  leg(s, tgt, pole) { const A = this.dir[s]; return this.ik('dui' + s, 'cang' + s, 'chan' + s, tgt, pole, A.t, A.c, A.lt, A.lc, A.kh, -1); }
  // đặt cánh tay theo hai hướng: bắp tay u, cẳng tay f (đơn vị), k bên người (1 trái, -1 phải)
  limb(s, u, f, k) { const A = this.dir[s], I = this.i, ia = I['tay1' + s], ib = I['tay2' + s], h = v[9].crossVectors(u, f); if (h.lengthSq() < 1e-4) h.set(-1, 0, 0); h.normalize(); void k; this.world(ia, turn(A.u, A.eh, u, h, q0)); this.p[ib].copy(this.off[ib]).applyQuaternion(this.w[ia]).add(this.p[ia]); this.world(ib, turn(A.f, A.eh, f, h, q1)); return this.solve(ib + 1); }
  // lưu và trộn hai tư thế, dùng cho lên xuống xe
  keep(o = {}) { o.q = this.q.map((q, i) => (o.q && o.q[i] || new Q()).copy(q)); o.r = (o.r || new V3()).copy(this.root); return o; }
  mix(a, b, t) { for (let i = 0; i < this.n; i++) this.q[i].slerpQuaternions(a.q[i], b.q[i], t); this.root.lerpVectors(a.r, b.r, t); return this.solve(); }
  // hướng bàn tay, bàn chân theo thế giới: dir hướng ngón, up hướng mu bàn
  hand(s, dir, back) { const A = this.dir[s], i = this.i['ban' + s]; this.world(i, turn(A.h, this.backRest(s), dir, back, q0)); this.solve(i + 1); return this; }
  backRest(s) { const A = this.dir[s]; if (!A.b) { const I = this.i, a = this.rest[I['tro1' + s]], b = this.rest[I['ut1' + s]], k = s === '_t' ? 1 : -1; A.b = new V3().crossVectors(A.h, v[6].subVectors(a, b)).multiplyScalar(k).normalize(); if (A.b.y < 0) A.b.negate(); } return A.b; }
  foot(s, dir, up) { const A = this.dir[s], i = this.i['chan' + s]; if (!A.of) { A.of = new V3(A.o.x, 0, A.o.z).normalize(); A.ou = new V3(0, 1, 0); } this.world(i, turn(A.of, A.ou, dir, up, q0)); this.solve(i + 1); return this; }
  // nắm tay: k 0 duỗi .. 1 nắm chặt, trục gập là đường ngang lòng bàn tay
  grip(s, k, thumb = k) { const I = this.i, a = v[7].subVectors(this.rest[I['ut1' + s]], this.rest[I['tro1' + s]]).normalize(), sg = s === '_t' ? 1 : -1; for (const [n, g1, g2] of [['tro', 1.05, 1.35], ['giua', 1.15, 1.4], ['nhan', 1.2, 1.4], ['ut', 1.2, 1.35]]) { this.q[I[n + '1' + s]].setFromAxisAngle(a, sg * k * g1); this.q[I[n + '2' + s]].setFromAxisAngle(a, sg * k * g2); } const t = v[8].copy(this.dir[s].h).normalize(); this.q[I['cai1' + s]].setFromAxisAngle(t, -sg * thumb * .55); this.q[I['cai2' + s]].setFromAxisAngle(a, sg * thumb * .5); this.solve(I['ban' + s] + 1); return this; }
  write(tex, row = 0) { const d = tex.image.data; let o = row * this.n * 12; for (let i = 0; i < this.n; i++, o += 12) { const { x, y, z, w } = this.w[i], R = this.rest[i], P = this.p[i], a = 1 - 2 * (y * y + z * z), b = 2 * (x * y - z * w), c = 2 * (x * z + y * w), e = 2 * (x * y + z * w), f = 1 - 2 * (x * x + z * z), g = 2 * (y * z - x * w), h = 2 * (x * z - y * w), k = 2 * (y * z + x * w), l = 1 - 2 * (x * x + y * y); d[o] = a; d[o + 1] = b; d[o + 2] = c; d[o + 3] = P.x - a * R.x - b * R.y - c * R.z; d[o + 4] = e; d[o + 5] = f; d[o + 6] = g; d[o + 7] = P.y - e * R.x - f * R.y - g * R.z; d[o + 8] = h; d[o + 9] = k; d[o + 10] = l; d[o + 11] = P.z - h * R.x - k * R.y - l * R.z; } tex.needsUpdate = true; }
}
const E = new T.Euler();
export class Actor {
  constructor(M, noise, look) {
    this.x = M.extras; this.rig = new Rig(this.x); this.root = new T.Group(); this.lod = -1; const S = M.lods[0][0].getWorldScale(new V3()).x, k = this.k = actorMaterial(noise, S); this.u = k.u; this.tex = skinTexture(1, this.rig.n); this.u.uBones.value = this.tex; this.m = M.lods.map(L => { const s = L[0].getWorldScale(new V3()).x, m = new T.Mesh(L[0].geometry, k.mat); m.frustumCulled = false; m.userData.S = s; castShadow(m, k.cast); m.visible = false; m.onBeforeRender = () => { this.u.uS.value = s; }; this.root.add(m); return m; }); this.look(look); this.setLod(0); this.rig.reset().solve().write(this.tex);
  }
  look(o) { for (const i in o.mau || {}) { const [h, r, ...f] = o.mau[i], c = new T.Color(h); this.u.uC.value[i].set(c.r, c.g, c.b, r); this.u.uF.value[i].set(f[0] || 0, f[1] || 0, f[2] || 0, f[3] || 0); } if (o.lop !== undefined) this.u.uLay.value = o.lop; if (o.mat) { const c = new T.Color(o.mat); this.u.uIris.value.set(c.r, c.g, c.b); } }
  skin(tex) { if (tex) this.u.uSkin.value = tex; return this; }
  setLod(l) { l = Math.min(l, this.m.length - 1); if (l === this.lod) return; this.lod = l; this.m.forEach((m, i) => { m.visible = i === l; }); this.u.uS.value = this.m[l].userData.S; }
  // noi: đang nói tới thời điểm nào (theo Actor.t), miệng mấp máy theo nhịp chữ
  apply() { if (this.noi > Actor.t) { const r = this.rig, i = r.i.ham, t = Actor.t; r.q[i].setFromEuler(E.set(.13 * Math.max(0, Math.sin(t * 11.3)) * (.55 + .45 * Math.sin(t * 3.7)), 0, 0)); r.solve(i); } this.rig.write(this.tex); }
  dispose() { this.root.removeFromParent(); this.k.mat.dispose(); this.k.cast.dispose(); this.tex.dispose(); }
}
Actor.t = 0;
