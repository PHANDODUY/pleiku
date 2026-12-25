// Nhịp sống: đói, khát, mệt, say, hồi máu, ngất và tỉnh lại ở bệnh viện, áo mưa, ướt áo. Chạy theo giờ trong game nên chỉnh tốc độ thời gian thì chỉ số cũng đổi theo.
import { T } from '../gfx/shader.js';
import { G3, propMesh } from '../actors/shape3.js';
import { clamp, damp } from '../core/util.js';
let COAT = null;
function coat(noise) { // áo mưa cánh dơi: thân áo quây quanh vai xuống gối, thêm mũ trùm
  if (!COAT) { const G = new G3(); G.mat('#1f4f86', .22, 0, 0).grid(44, 12, (u, v) => { const a = u * Math.PI * 2, w = Math.sin(a * 7) * .012 * v * v + Math.sin(a * 3 + 1) * .010 * v, sh = Math.min(1, v * 3.2), rx = .085 + .225 * Math.sin(sh * 1.57) + .10 * Math.max(0, v - .3) + w, rz = .085 + .125 * Math.sin(sh * 1.57) + .15 * Math.max(0, v - .3) + w; return [Math.sin(a) * rx, .188 - .045 * sh * sh - Math.max(0, v - .22) * .98, Math.cos(a) * rz + .045]; }, { loop: true }); G.mat('#e8edf0', .2).tube([[0, .135, .235], [0, -.10, .262], [0, -.30, .285], [0, -.58, .325]], .004, 6); const b = G.build(); const H = new G3(); H.mat('#1f4f86', .22).grid(26, 9, (u, v) => { const a = -2.35 + u * 4.7, t = v * 1.95; return [Math.sin(a) * Math.sin(t) * (.115 + .02 * v), .075 + Math.cos(t) * .135, -Math.cos(a) * Math.sin(t) * .128 + .005]; }); COAT = [b, H.build()]; } return COAT.map(g => { const m = propMesh(g, noise); m.matrixAutoUpdate = false; return m; });
}
const M = new T.Matrix4(), Q = new T.Quaternion(), Q1 = new T.Quaternion(), V = new T.Vector3(), I = new T.Vector3(1, 1, 1);
export class Life {
  constructor(app) { this.a = app; this.t = 0; app.sys.push(this); }
  wear(m, on) { if (!!m.coat === !!on) return; if (on) { m.coat = coat(this.a.V.tx.noise); m.coat.forEach(c => m.a.root.add(c)); this.pose(m); } else { m.coat.forEach(c => c.removeFromParent()); m.coat = null; } }
  pose(m) { const r = m.a.rig, c = m.coat; let i = r.i.nguc; Q.slerpQuaternions(Q1.identity(), r.w[i], .55); c[0].matrix.compose(V.copy(r.p[i]), Q, I); c[0].matrixWorldNeedsUpdate = true; i = r.i.dau; c[1].matrix.compose(V.copy(r.p[i]), r.w[i], I); c[1].matrixWorldNeedsUpdate = true; c[1].visible = c[0].visible = !m.veh; }
  update(dt) {
    const a = this.a, S = a.S, k = a.set.nv; if (a.mode !== 'choi') return; for (const q in a.men) { const m = a.men[q]; if (m.coat) this.pose(m); } this.t += dt; if (this.t < 1) return; const s = this.t; this.t = 0; { const h = a.V.env.hour; if (this.h0 !== undefined && h < this.h0 - 20) { S.d.ngay++; S.ev.emit('ngay', S.d.ngay); } this.h0 = h; } const rt = a.V.env.rate ? clamp(a.V.env.rate / (24 / 2880), .5, 3) : 1, run = a.on === 'bo' && a.me.w.v > 4 ? 1.6 : 1, p = S.who(k);
    for (const q in a.men) { const z = S.who(q), me = q === k, f = (me ? 1 : .25) * rt * s; z.doi = clamp(z.doi - .026 * f * run, me ? 0 : 35, 100); z.khat = clamp(z.khat - .034 * f * run, me ? 0 : 35, 100); z.nl = clamp(z.nl - .017 * f * run, me ? 0 : 35, 100); z.say = clamp(z.say - .075 * f, 0, 100); if (z.mau < 100 && z.doi > 20 && z.khat > 20) z.mau = clamp(z.mau + .22 * f, 0, 100); }
    if (p.doi <= 0 || p.khat <= 0) { if (p.mau > 22) p.mau -= .35 * s; if (!this.warn) { this.warn = 1; a.hud.say(p.khat <= 0 ? 'Khát quá, kiếm gì uống đi' : 'Đói quá, kiếm gì ăn đi', 3000); } } else this.warn = 0; a.me.w.weak = p.nl < 12 || p.doi < 6; S.touch(); if (p.mau <= 0) this.faint();
  }
  // mất máu; ly: lý do. Trả về true nếu ngất
  hurt(v, ly = '') { const a = this.a, p = a.S.who(a.set.nv); if (a.god || a.film) return false; const g = Math.min(p.giap, v * .7); p.giap -= g; p.mau = clamp(p.mau - (v - g), 0, 100); a.S.touch(); a.hud.root.classList.remove('dau'); void a.hud.root.offsetWidth; a.hud.root.classList.add('dau'); this.why = ly; if (p.mau <= 0) { this.faint(); return true; } return false; }
  faint() { const a = this.a; if (this.out) return; if (a.law && a.law.n) { a.S.who(a.set.nv).mau = 45; return a.law.bat(); } this.out = 1; const p = a.S.who(a.set.nv); a.fade(1, () => { this.out = 0; p.mau = 60; p.say = 0; p.doi = Math.max(p.doi, 45); p.khat = Math.max(p.khat, 45); const fee = Math.min(p.vi, 200000); if (fee) a.S.money(a.set.nv, -fee, 'Viện phí'); if (a.fainted) a.fainted(); a.S.save(); a.hud.say('Bạn tỉnh lại sau khi được chăm sóc. Viện phí ' + Math.round(fee / 1000) + ' nghìn', 4200); }); }
  // độ chao camera khi say
  sway() { const p = this.a.S.who(this.a.set.nv).say; return p > 12 ? (p - 12) / 88 : 0; }
}
void damp;
