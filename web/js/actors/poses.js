// Tư thế và chuyển động. Hàm nhận Rig và ghi góc khớp; đơn vị giây, mét.
import { T } from '../gfx/shader.js';
const V3 = T.Vector3, a = new V3(), b = new V3(), c = new V3(), d = new V3(), S = [['_t', 1], ['_p', -1]];
// đứng thẳng, tay buông; br: nhịp thở theo thời gian
export function stand(r, t = 0, o = {}) {
  const br = Math.sin(t * 1.55), sw = Math.sin(t * .43), H = r.rest[0].y; r.reset(); r.root.set(sw * .012, H - .012, 0); r.set('hong', 0, 0, sw * .012).set('lung1', .02, 0, -sw * .010).set('lung2', .015 + br * .006, 0, -sw * .008).set('nguc', -.02 + br * .008, 0, 0).set('vai_t', 0, 0, -.13).set('vai_p', 0, 0, .13).set('co', .05, sw * .03, 0).set('dau', -.03 + br * .003, (o.yaw || 0) + Math.sin(t * .31) * .06, 0); r.solve();
  for (const [s, k] of S) { const h = r.rest[r.i['dui' + s]], an = r.x0 ? r.x0 : r.rest[r.i['chan' + s]].y; r.leg(s, a.set(h.x * 1.02 + k * .018, an, k * .012 + .004), b.set(k * .10, 0, 1)).foot(s, c.set(k * .20, 0, 1).normalize(), d.set(0, 1, 0)); const sh = r.p[r.i['tay1' + s]], A = r.dir[s]; r.arm(s, a.set(sh.x + k * (.075 + .004 * br), sh.y - (A.lu + A.lf) * .975, sh.z + .055), b.set(k * .35, 0, -1)); r.hand(s, c.set(-k * .02, -1, .12).normalize(), d.set(k, .02, .10).normalize()).grip(s, .28, .2); } return r;
}
// ngồi xe ga: g tay nắm trái, phải và f sàn để chân, tính trong hệ trục của xe
export function ride(r, t, o) {
  const br = Math.sin(t * 1.6) * .004, H = o.seat, ln = o.crouch || 0; r.reset(); r.root.set(0, H[1] + .098 + (o.bump || 0), H[2]); r.set('hong', -.16 + ln * .25, 0, 0).set('lung1', .16 + ln * .12, 0, o.sway || 0).set('lung2', .10 + ln * .14 + br, 0, (o.sway || 0) * .6).set('nguc', .05 + ln * .08, 0, 0).set('vai_t', 0, .10, -.10).set('vai_p', 0, -.10, .10).set('co', -.02 - ln * .10, (o.look || 0) * .4, 0).set('dau', -.09 - ln * .16, (o.look || 0) * .6, -(o.sway || 0) * 1.4); r.solve();
  for (const [s, k] of S) { const g = o.grip[k > 0 ? 0 : 1]; r.arm(s, a.set(g[0] + k * .012, g[1] + .024, g[2] - .070), b.set(k * .85, -.75, -.35)); r.hand(s, c.set(-k * .10, -.18, 1).normalize(), d.set(k * .10, 1, .25).normalize()).grip(s, .80, .75); const f = o.feet[k > 0 ? 0 : 1]; r.leg(s, a.set(f[0], f[1] + r.rest[r.i['chan' + s]].y, f[2]), b.set(k * .22, .55, 1)).foot(s, c.set(k * .10, f[3] ?? .10, 1).normalize(), d.set(0, 1, -.1).normalize()); } return r;
}
// ngồi ghế lái ô tô: hai tay trên vô lăng, xoay theo góc lái
export function drive(r, t, o) {
  const br = Math.sin(t * 1.5) * .004; r.reset(); r.root.set(o.seat[0], o.seat[1] + .095, o.seat[2]); r.set('hong', -.42, 0, 0).set('lung1', .06, 0, 0).set('lung2', .06 + br, 0, 0).set('nguc', .06, 0, 0).set('vai_t', 0, .08, -.10).set('vai_p', 0, -.08, .10).set('co', .10, (o.look || 0) * .4, 0).set('dau', .12, (o.look || 0) * .6, 0); r.solve(); const w = o.wheel, st = o.steer || 0;
  for (const [s, k] of S) { const an = (k > 0 ? Math.PI * .94 : Math.PI * .06) - Math.max(-1.1, Math.min(1.1, st)), x = -Math.cos(an) * -.183, y = Math.sin(an) * .183; a.set(w[0] + (k > 0 ? 1 : -1) * Math.abs(x) * Math.cos(st * .6) + 0, w[1] + (y * .4 + (k > 0 ? -st : st) * .10) * .92, w[2] + (y * .4 + (k > 0 ? -st : st) * .10) * .40 - .045); r.arm(s, a, b.set(k * .8, -.9, -.1)); r.hand(s, c.set(-k * .25, .35, 1).normalize(), d.set(k * .55, .8, -.2).normalize()).grip(s, .85, .7); const f = o.feet[k > 0 ? 0 : 1]; r.leg(s, a.set(f[0], f[1], f[2]), b.set(k * .12, .8, .7)).foot(s, c.set(0, .42, 1).normalize(), d.set(0, 1, -.42).normalize()); } return r;
}
