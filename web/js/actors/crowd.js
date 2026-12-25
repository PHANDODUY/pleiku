// Người đi đường: vẽ hàng loạt bằng instancing. Mỗi kiểu người có sẵn một bảng chuyển động (mỗi khung một hàng trong ảnh xương),
// nên cả trăm người chỉ tốn vài lệnh vẽ và gần như không tốn CPU. Áo, quần, mũ mỗi người một màu.
import { T, G, standard, caster, castShadow } from '../gfx/shader.js';
import { Rig } from './actor.js';
import { actorMaterial, skinTexture, CROWD } from './skin.js';
import * as P from './poses.js';
import { EM } from './emotes.js';
const NO = { o: {}, h: .95, cam() {}, su() {}, dat() {} };

// chi: mã vật liệu của lớp áo ngoài (đổi màu theo người). mau: các vật liệu còn lại, cùng quy ước với looks.js. non: đội nón lá nên không đội mũ bảo hiểm
const H0 = ['#120d0b', .42], SH = { 5: ['#d9d6cf', .65], 6: ['#3a3a3d', .6, 5, .2] }, DEP = { 5: ['#2a2624', .75], 6: ['#5a3a2a', .6, 5, .2] };
export const NPC = {
  nu_tre: { lop: 0, ao: 1, mau: { 1: ['#ffffff', .84, 1, .5], 2: ['#ffffff', .84, 2, .7, .4], 7: H0, ...SH } },
  nu_vp: { lop: 1, ao: 4, mau: { 4: ['#ffffff', .70, 3, .6], 2: ['#ffffff', .82, 3, .6], 7: ['#1c1310', .40], ...DEP, 6: ['#1a1718', .4, 5, .2] } },
  nu_nang: { lop: 2, ao: 3, mau: { 3: ['#ffffff', .84, 1, 1.0], 2: ['#ffffff', .84, 2, .7, .3], 7: H0, 13: ['#c9d4dc', .85, 1, .5], ...SH } },
  co_hang: { lop: 3, ao: 1, bo: 1, mau: { 1: ['#ffffff', .86, 1, 1.0], 2: ['#ffffff', .86, 1, 1.0], 7: ['#241d1a', .45], 15: ['#d9c48f', .72, 3, 0], ...DEP } },
  nam_tre: { lop: 4, ao: 1, mau: { 1: ['#ffffff', .84, 1, .8], 2: ['#ffffff', .84, 2, .8, .5], 7: H0, ...SH, 6: ['#e4e2dc', .6, 5, .2] } },
  nam_somi: { lop: 5, ao: 4, mau: { 4: ['#ffffff', .78, 3, .8], 2: ['#ffffff', .82, 3, .7], 7: H0, 12: ['#14110f', .5, 5, 0], 11: ['#8a8c90', .3, 0, 0, 0, 1], ...DEP, 6: ['#1c1816', .35, 5, .2] } },
  bac_trai: { lop: 6, ao: 4, mau: { 4: ['#ffffff', .82, 3, 1.0], 2: ['#ffffff', .84, 3, .9], 7: ['#8d8a86', .5], ...DEP } },
  tai_xe: { lop: 7, ao: 3, mau: { 3: ['#ffffff', .62, 0, 1.0], 1: ['#d8d6d0', .84, 1, .6], 2: ['#ffffff', .84, 2, .8, .4], 7: H0, 15: ['#25282c', .8, 3, .5], 13: ['#b9bcc0', .35], ...SH } },
};
export const KINDS = Object.keys(NPC), S = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
// màu áo và quần hay gặp
export const AO = ['#e9e7e1', '#e9e7e1', '#23262b', '#2f4a72', '#8d2f33', '#c9b48e', '#6f8f7c', '#d9a3a8', '#4a4f57', '#a9c0d2', '#5b6b3f', '#d8c169', '#7a4f6d'].map(S), QUAN = ['#23262c', '#2c3c55', '#3d4a5f', '#4b453b', '#1b1c1f', '#6d6251', '#53565b'].map(S), MU = ['#c9ccd0', '#1c1e22', '#8e1b1f', '#1f4a86', '#d9a520', '#e6e4dd', '#355e46'].map(S);
// bảng chuyển động: tên -> [hàng đầu, số khung, có lặp]
export const CLIP = { di: [0, 24], dung: [24, 6], ngoi: [30, 3], lai: [33, 2], om: [35, 1], lai2: [36, 2], voi: [38, 4], ngoi2: [42, 3], chay: [46, 16], vo: [62, 4], so: [66, 2], nga: [68, 1], xem: [69, 2], quay: [71, 2] }, ROWS = 73;
const V3 = T.Vector3, a = new V3(), b = new V3(), c = new V3(), d = new V3(), SD = [['_t', 1], ['_p', -1]];
// ngồi ghế nhựa thấp vỉa hè, tay để trên đùi hoặc cầm ly
function sit(r, t, o) { const br = Math.sin(t) * .01, h = o.h; r.reset(); r.root.set(0, h + .085, 0); r.set('hong', -.10, 0, 0).set('lung1', .20 + br, o.tw || 0, 0).set('lung2', .10, 0, 0).set('nguc', .02, 0, 0).set('vai_t', 0, .05, -.12).set('vai_p', 0, -.05, .12).set('co', .02, (o.look || 0) * .5, 0).set('dau', .02 + br, (o.look || 0) * .6, 0); r.solve(); for (const [s, k] of SD) { const an = r.rest[r.i['chan' + s]].y; r.leg(s, a.set(k * .15, an, .36 + (k > 0 ? .06 : 0)), b.set(k * .28, .9, .6)).foot(s, c.set(k * .22, 0, 1).normalize(), d.set(0, 1, 0)); const g = o.cup && k < 0; r.arm(s, g ? a.set(-.12, h + .34, .30) : a.set(k * .15, h + .17, .30), b.set(k * .8, -.6, -.4)); r.hand(s, c.set(-k * .3, g ? .25 : -.25, 1).normalize(), d.set(k * .2, 1, .1).normalize()).grip(s, g ? .6 : .3, .3); } return r; }
// ngồi sau xe máy: tay đặt lên đùi
function pillion(r, o) { r.reset(); r.root.set(0, o.seat[1] + .098 + .05, o.seat[2] - .34); r.set('hong', -.05, 0, 0).set('lung1', .10, 0, 0).set('lung2', .05, 0, 0).set('nguc', .02, 0, 0).set('vai_t', 0, .08, -.12).set('vai_p', 0, -.08, .12).set('co', 0, .15, 0).set('dau', -.04, .25, 0); r.solve(); for (const [s, k] of SD) { const y = o.seat[1]; r.leg(s, a.set(k * .20, r.rest[r.i['chan' + s]].y + .28, o.seat[2] - .16), b.set(k * .42, .5, 1)).foot(s, c.set(k * .12, -.05, 1).normalize(), d.set(0, 1, .05).normalize()); r.arm(s, a.set(k * .16, y + .22, o.seat[2] + .02), b.set(k * .9, -.5, -.4)); r.hand(s, c.set(-k * .25, -.35, 1).normalize(), d.set(k * .2, 1, .3).normalize()).grip(s, .35, .3); } return r; }
// đứng nói chuyện, một tay đưa lên
function talk(r, t, o) { P.stand(r, t, o); const s = o.s || '_p', k = s === '_t' ? 1 : -1, sh = r.p[r.i['tay1' + s]]; r.arm(s, a.set(sh.x + k * .02, sh.y - .28 + Math.sin(t * 2) * .03, sh.z + .30), b.set(k * .8, -.9, -.2)); return r.hand(s, c.set(-k * .4, .35, 1).normalize(), d.set(k * .7, .3, .4).normalize()).grip(s, .35, .2); }

export class Crowd {
  // rides: tư thế cầm lái theo từng loại xe máy: { lai: rider của xe ga, lai2: rider của xe số }
  constructor(scene, assets, noise, rides) { Object.assign(this, { scene, as: assets, noise, rides }); this.k = {}; this.cap = 48; this.skin = null; }
  async load() { if (!this.tex) { this.tex = 1; this.skin = await this.as.texture('textures/characters/npc_a_512', { aniso: 4, wrap: T.ClampToEdgeWrapping, pri: 7 }); for (const k in this.k) if (this.k[k].u) this.k[k].u.uSkin.value = this.skin; } }
  bake(x) { // tính sẵn mọi khung chuyển động của một kiểu người
    const r = new Rig(x), t = skinTexture(ROWS, r.n), put = (n, i, f) => { f(r); r.write(t, CLIP[n][0] + i); }; for (let i = 0; i < 24; i++) put('di', i, r => P.gait(r, 0, { v: 1.35, ph: i / 24 })); for (let i = 0; i < 6; i++) put('dung', i, r => i < 3 ? P.stand(r, i * 1.35, { yaw: (i - 1) * .35 }) : talk(r, i * 1.1, { yaw: .2, s: i % 2 ? '_t' : '_p' })); for (let i = 0; i < 3; i++) put('ngoi', i, r => sit(r, i * 2, { h: .30, look: (i - 1) * .7, cup: i === 1 })); for (let i = 0; i < 3; i++) put('ngoi2', i, r => sit(r, i * 2, { h: .44, look: (i - 1) * .7, cup: i === 1 })); for (const [n, q] of [['lai', this.rides.lai], ['lai2', this.rides.lai2]]) for (let i = 0; i < 2; i++) put(n, i, r => P.ride(r, i * 2, { ...q, look: i ? .35 : 0 })); put('om', 0, r => pillion(r, this.rides.lai)); for (let i = 0; i < 4; i++) put('voi', i, r => talk(r, i * .8, { yaw: -.3, s: '_p' })); for (let i = 0; i < 16; i++) put('chay', i, r => P.gait(r, 0, { v: 4.6, ph: i / 16 })); for (let i = 0; i < 4; i++) put('vo', i, r => { P.stand(r, i); EM.vo_tay.tay(r, i * .0935, NO); }); for (let i = 0; i < 2; i++) { put('so', i, r => { P.stand(r, i); r.root.y -= .10; r.solve(); for (const [s, k] of SD) { const h = r.p[r.i.dau]; r.arm(s, a.set(k * .13, h.y + .02 + i * .02, h.z + .10), b.set(k, -.6, 0)); r.hand(s, c.set(-k * .3, 1, 0).normalize(), d.set(k * .4, 0, 1).normalize()).grip(s, .2, .2); } }); put('xem', i, r => EM.khoanh_tay.than(r, i * 1.4, NO)); put('quay', i, r => { P.stand(r, i); EM.chup_anh.tay(r, .5 + i * .2, NO); }); } put('nga', 0, r => EM.nam_nghi.than(r, 0, { o: {} })); t.needsUpdate = true; return t;
  }
  need(k) {
    const q = this.k[k] ||= { s: 'idle' }; if (q.s !== 'idle') return q.s === 'ready' ? q : null; q.s = 'loading'; this.load(); this.as.model('characters/npc_' + k, { pri: 8 }).then(M => {
      if (!M) { q.s = 'failed'; return; } const look = NPC[k], sc = M.lods[0][0].getWorldScale(new V3()).x, m = actorMaterial(this.noise, sc, CROWD); q.u = m.u; m.u.uBones.value = this.bake(M.extras); m.u.uLay.value = look.lop; m.u.uMain.value.set(look.ao, look.bo ? 1 : 0); if (this.skin) m.u.uSkin.value = this.skin; for (const i in look.mau) { const [h, r, ...f] = look.mau[i], c = new T.Color(h); m.u.uC.value[i].set(c.r, c.g, c.b, r); m.u.uF.value[i].set(f[0] || 0, f[1] || 0, f[2] || 0, f[3] || 0); }
      q.lod = M.lods.slice(0, 3).map(L => { const s = L[0].geometry, g = new T.InstancedBufferGeometry(); for (const n in s.attributes) g.setAttribute(n, s.attributes[n]); g.setIndex(s.index); const at = ['iA', 'iB', 'iC', 'iD'].map(n => { const t = new T.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); t.setUsage(T.DynamicDrawUsage); g.setAttribute(n, t); return t; }); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new V3(), 1e9); const o = new T.Mesh(g, m.mat); o.frustumCulled = false; o.visible = false; castShadow(o, m.cast); this.scene.add(o); return { m: o, at, n: 0 }; }); q.s = 'ready';
    }); return null;
  }
  begin() { for (const k in this.k) { const q = this.k[k]; if (q.lod) for (const L of q.lod) L.n = 0; } }
  // p: {x,y,z,yaw,lean,clip,ph,ao,quan,mu}; ph: pha 0..1 trong vòng chuyển động; mu: chỉ số màu mũ bảo hiểm, -1 là không đội
  put(k, l, p, ox, oz) { const q = this.need(k); if (!q || !q.lod) return false; const L = q.lod[Math.min(l, q.lod.length - 1)]; if (L.n >= this.cap) return false; const o = L.n++ * 4, [A, B, C, D] = L.at.map(t => t.array), [r0, n] = CLIP[p.clip], f = ((p.ph % 1 + 1) % 1) * n, i = Math.floor(f) % n; A[o] = p.x - ox; A[o + 1] = p.y; A[o + 2] = p.z - oz; A[o + 3] = p.yaw; B[o] = r0 + i; B[o + 1] = r0 + (i + 1) % n; B[o + 2] = f - Math.floor(f); B[o + 3] = p.lean || 0; const a = AO[p.ao % AO.length], c = QUAN[p.quan % QUAN.length], h = p.mu >= 0 ? MU[p.mu % MU.length] : null; C[o] = a[0]; C[o + 1] = a[1]; C[o + 2] = a[2]; C[o + 3] = h ? 1 : 0; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = h ? p.mu % MU.length : 0; return true; }
  end(ox, oz) { for (const k in this.k) { const q = this.k[k]; if (q.lod) for (const L of q.lod) { L.m.visible = L.n > 0; L.m.geometry.instanceCount = L.n; L.m.position.set(ox, 0, oz); if (L.n) for (const t of L.at) { t.clearUpdateRanges(); t.addUpdateRange(0, L.n * 4); t.needsUpdate = true; } } } }
}
