// Diễn một động tác: ba đoạn vào, lặp, ra; trộn tư thế, gắn đạo cụ vào tay, phát hiệu ứng. Dùng cho người chơi, bạn bè và người trong cảnh phim.
import { T } from '../gfx/shader.js';
import { EM, QUA } from './emotes.js';
import { propOf, gripFrame } from './handheld.js';
import { smooth, damp, wrapA } from '../core/util.js';
const M0 = new T.Matrix4(), M1 = new T.Matrix4(), M2 = new T.Matrix4(), V0 = new T.Vector3(), V1 = new T.Vector3(), Q0 = new T.Quaternion(), Q1 = new T.Quaternion(), S0 = new T.Vector3(), S1 = new T.Vector3(), E0 = new T.Euler();
// xương chân và hông: giữ nguyên khi chỉ làm động tác phần trên
const LEG = n => /^(hong|dui|cang|chan|ngonchan)/.test(n);
export class Performer {
  constructor(app, man) { this.app = app; this.m = man; this.cur = null; this.K = [{}, {}, {}, {}]; this.on = {}; }
  get id() { return this.cur ? this.cur.e.id : null; }
  // o: seat {x, y, z, yaw, h} chỗ ngồi; mon: món đồ thay cho đạo cụ mặc định; loop: lặp mãi; ev(tên): báo sự kiện; xong(): khi kết thúc
  play(id, o = {}) {
    // Ly tại bàn thuộc về cảnh, chỉ mượn tư thế ngồi và không tạo thêm đạo cụ trên tay.
    const e = id === 'uong_cf' && o.cafe ? { ...EM.ngoi_ghe, id, than:o.pose } : EM[id];
    if (!e) return false; this.clear(); const w = this.m.w, r = this.m.a.rig, x = { o, h: r.rest[r.i.dau].y / 1.57 }, c = this.cur = { e, o, x, ph: 'vao', t: 0, T: 0, P: [], at: w.p.clone(), yaw: w.yaw, w: 0 }; r.keep(this.K[0]); const noise = this.app.V.tx.noise; (e.dc || []).forEach((d, i) => { const m = propOf(i === 0 && o.mon || d, noise); if (!m) return; m.visible = false; this.m.a.root.add(m); c.P[i] = { m, on: 0, M: new T.Matrix4() }; });
    x.cam = (i, s, d, q) => { const p = c.P[i]; if (!p) return; gripFrame(r, s, M0); if (d) M0.multiply(M1.makeTranslation(d[0], d[1], d[2])); if (q) M0.multiply(M1.makeRotationFromEuler(E0.set(q[0], q[1], q[2], 'YXZ'))); p.M.copy(M0); p.on = 1; }; x.dat = (i, M) => { const p = c.P[i]; if (p) { p.M.copy(M); p.on = 2; } }; x.dat3 = (i, a, b, z, ry = 0) => { const p = c.P[i]; if (p) { p.M.makeRotationY(ry).setPosition(a, b, z); p.on = 2; } }; x.su = n => this.event(n);
    if (o.seat) { c.seat = o.seat; } if (this.m.w.crouch) this.m.w.crouch = 0; this.m.w.v = 0; return true;
  }
  event(n) { const c = this.cur; if (!c) return; if (c.o.ev) c.o.ev(n); this.app.emoteFx && this.app.emoteFx(this.m, n, c); }
  // kết thúc: fast thì bỏ ngay, không diễn đoạn ra
  stop(fast) { const c = this.cur; if (!c) return; if (fast) { this.end(); return; } if (c.ph === 'ra') return; this.m.a.rig.keep(this.K[0]); c.wOut = c.w; c.ph = 'ra'; c.t = 0; }
  clear() { if (this.cur) { for (const p of this.cur.P) if (p) p.m.removeFromParent(); this.cur = null; } }
  end() { const c = this.cur; if (!c) return; const f = c.o.xong; if (c.seat && !c.o.giu) { const s = c.seat, w = this.m.w; w.place(s.ra ? s.ra.x : s.x + Math.sin(s.yaw) * .52, s.ra ? s.ra.z : s.z + Math.cos(s.yaw) * .52, s.yaw, s.gy ?? w.y); } this.clear(); f && f(); }
  // tiến thời gian; trả về true nếu động tác vẫn còn
  step(dt) { const c = this.cur, e = c.e; c.t += dt; if (c.ph === 'vao') { c.k = Math.min(1, c.t / (e.vao || .5)); c.w = smooth(0, 1, c.k); if (c.k >= 1) { c.ph = 'lap'; c.t = 0; } } else if (c.ph === 'lap') { c.w = 1; c.T += dt; if (e.lau && !c.o.loop && c.T > (c.o.lau || e.lau)) this.stop(); } if (c.ph === 'ra') { c.k = Math.min(1, c.t / (e.ra || .5)); c.w = (1 - smooth(0, 1, c.k)) * (c.wOut ?? 1); if (c.k >= 1) { this.end(); return false; } } return true; }
  // đạo cụ nhỏ hiện ra khi tay vừa thò vào túi
  props() { const c = this.cur, q = c.e.qua, mid = q === 'tui' || q === 'lung', vis = c.ph === 'lap' || (c.ph === 'vao' ? c.k > (mid ? .42 : .12) : c.k < (mid ? .55 : .8)); for (const p of c.P) { if (!p) continue; p.m.visible = vis && !!p.on; if (!p.m.visible) continue; if (p.on === 2 && c.ph !== 'lap' && mid) { const u = c.ph === 'vao' ? smooth(.42, 1, c.k) : 1 - smooth(0, .55, c.k); gripFrame(this.m.a.rig, '_p', M0); p.M.decompose(V0, Q0, S0); M0.decompose(V1, Q1, S1); V1.lerp(V0, u); Q1.slerp(Q0, u); p.m.matrix.compose(V1, Q1, S0.set(1, 1, 1)); } else p.m.matrix.copy(p.M); p.m.matrixWorldNeedsUpdate = true; } }
  // động tác toàn thân: đặt cả tư thế lẫn vị trí. Trả về true nếu đã lo xong khung hình này
  body(dt) {
    const c = this.cur; if (!c || !c.e.than) return false; if (!this.step(dt)) return false; const { e, x } = c, r = this.m.a.rig, w = this.m.w, root = this.m.a.root, K = this.K, T_ = c.T + .001; x.dt = dt; w.v = 0; w.t += dt;
    if (c.ph === 'lap') e.than(r, T_, x); else { const Q = e.qua && QUA[e.qua]; e.than(r, T_, x); r.keep(K[1]); if (c.ph === 'vao') { if (Q) { Q(r, w.t); r.keep(K[2]); const u = c.k; if (u < .45) r.mix(K[0], K[2], smooth(0, .45, u)); else r.mix(K[2], K[1], smooth(.45, 1, u)); } else r.mix(K[0], K[1], c.w); } else { w.v = 0; const v0 = w.v; w.pose(0); w.v = v0; r.keep(K[2]); if (Q) { Q(r, w.t); r.keep(K[3]); const u = c.k; if (u < .5) r.mix(K[0], K[3], smooth(0, .5, u)); else r.mix(K[3], K[2], smooth(.5, 1, u)); } else r.mix(K[0], K[2], smooth(0, 1, c.k)); } }
    // chỗ ngồi: dời người tới ghế khi vào, rời ghế khi ra
    const s = c.seat, k = s ? c.ph === 'vao' ? smooth(.1, .9, c.k) : c.ph === 'ra' && !c.o.giu ? 1 - smooth(.1, .95, c.k) : 1 : 0; if (s) { const ox = s.ra ? s.ra.x : c.ph === 'ra' ? s.x + Math.sin(s.yaw) * .52 : c.at.x, oz = s.ra ? s.ra.z : c.ph === 'ra' ? s.z + Math.cos(s.yaw) * .52 : c.at.z, gy = s.gy ?? c.at.y, y0 = c.ph === 'ra' ? s.yaw : c.yaw; root.position.set(ox + (s.x - ox) * k, gy + ((s.y ?? gy) - gy) * k, oz + (s.z - oz) * k); w.yaw = y0 + wrapA(s.yaw - y0) * smooth(0, .6, k); root.rotation.set(0, w.yaw, 0); w.p.copy(root.position); w.y = w.p.y; } else { root.position.copy(w.p); root.rotation.set(0, w.yaw, 0); }
    r.solve(); this.props(); return true;
  }
  // động tác chỉ phần trên: gọi sau khi tư thế đi đứng đã đặt xong
  over(dt) {
    const c = this.cur; if (!c || !c.e.tay) return; if (!this.step(dt)) return; const { e, x } = c, r = this.m.a.rig, K = this.K, n = r.names; r.keep(K[1]); e.tay(r, c.T + .001, x); r.keep(K[2]); const Q = e.qua && QUA[e.qua]; let A = K[1], B = K[2], u = c.w; if (Q && c.ph !== 'lap') { Q(r, this.m.w.t); r.keep(K[3]); const k = c.ph === 'vao' ? c.k : 1 - c.k; if (k < .45) { B = K[3]; u = smooth(0, .45, k); } else { A = K[3]; u = smooth(.45, 1, k); } } for (let i = 0; i < r.n; i++) if (LEG(n[i])) r.q[i].copy(K[1].q[i]); else r.q[i].slerpQuaternions(A.q[i], B.q[i], u); r.root.copy(K[1].r); r.solve(); this.props();
  }
}
void damp;
// Động tác của người chơi: chọn từ vòng tròn hoặc nút tương tác, trừ đồ trong túi, cộng chỉ số, hủy khi đẩy cần
export class Act {
  constructor(app) { this.a = app; }
  get pf() { return this.a.me && this.a.me.pf; } get cur() { return this.pf && this.pf.cur; } get lock() { const c = this.cur; return !!(c && c.e.than); }
  stop(fast) { const c = this.cur; if (!c) return; if (c.o.mate) c.o.mate.pf.stop(fast); this.pf.stop(fast); }
  can(e) { // trả về lý do không làm được, hoặc null
    const a = this.a, S = a.S, k = a.set.nv; if (e.lon && !a.set.lon) return 'Đã tắt trong cài đặt'; if (a.on !== 'bo') return 'Xuống xe trước đã'; if (e.can && !e.can.some(i => S.count(k, i))) return 'Chưa có ' + (this.name(e.can[0])); return null; }
  name(id) { return (this.a.itemName ? this.a.itemName(id) : id).toLowerCase(); }
  play(id, o = {}) {
    const a = this.a, e = EM[id]; if (!e || a.on !== 'bo') return false; const why = this.can(e); if (why && !o.free) { a.hud.say(why, 2400); return false; } if (a.gun) a.gun.holster(1); if (a.me.w.crouch) a.ctl.crouch(0); a.ctl.auto(0); const S = a.S, k = a.set.nv, it = e.can && (o.item || e.can.find(i => S.count(k, i)));
    if (e.xe && !o.v) { let v = null, d = 4.5; for (const c of a.cars) { const l = Math.hypot(c.b.x - a.me.w.p.x, c.b.z - a.me.w.p.z); if (l < d && (e.xe === 'any' || c.S.kind === e.xe)) { d = l; v = c; } } if (!v) { a.hud.say(e.xe === 'car' ? 'Lại gần ô tô đã' : 'Lại gần xe đã'); return false; } o.v = v; } if (o.v) this.byCar(id, o); if (e.ghe && !o.seat) { const s = a.seatNear && a.seatNear(2.6); if (!s) { a.hud.say('Cần có ghế ở gần'); return false; } o.seat = s; o.h = s.h; o.ban = s.ban; } if (e.tuong && !o.seat) { const s = a.wallNear && a.wallNear(1.6); if (!s) { a.hud.say('Lại gần tường đã'); return false; } o.seat = s; }
    if (e.ban && !o.mate) { const f = a.friendNear && a.friendNear(3.2); if (!f) { a.hud.say('Cần một người bạn ở gần'); return false; } o.mate = f; } if (o.mate) this.pair(id, o); if (it && a.itemHand) o.mon = o.mon || a.itemHand(it); o.item = it; if (e.mac) { const on = !this.a.me.coat, m = this.a.me; o.xong = () => { this.a.life_.wear(m, on); this.a.hud.say(on ? 'Đã mặc áo mưa' : 'Đã cất áo mưa'); }; } const cb = o.ev; o.ev = n => { cb && cb(n); this.gain(n, it, o); }; return this.pf.play(id, o);
  }
  // dựa xe, ngồi nắp capo, rửa xe: chọn chỗ đứng theo thân xe
  byCar(id, o) { const v = o.v, b = v.b, c = Math.cos(b.yaw), s = Math.sin(b.yaw), p = this.a.me.w.p, dx = p.x - b.x, dz = p.z - b.z, X = dx * c - dz * s, sd = X > 0 ? 1 : -1, at = (x, z, yaw, y, h) => ({ x: b.x + x * c + z * s, z: b.z - x * s + z * c, y, yaw, h, gy: b.y - v.S.h0 }), car = v.S.kind === 'car', g = b.y - v.S.h0; if (id === 'dua_xe') { o.seat = at(sd * .10, -.32, b.yaw + sd * Math.PI / 2, g); o.seat.ra = at(sd * .75, -.32, 0); } else if (id === 'ngoi_capo') { o.seat = at(0, 1.72, b.yaw, g + 1.03); o.seat.ra = at(0, 2.75, b.yaw); } else if (id === 'rua_xe' || id === 'sua_xe') { const z = Math.max(-1.2, Math.min(1.2, dx * s + dz * c)); o.seat = at(sd * (car ? 1.50 : .86), car ? z : z * .5, b.yaw - sd * Math.PI / 2, g); o.seat.ra = o.seat; } }
  // hai người đứng đối mặt hoặc sát vai nhau
  pair(id, o) { const e = EM[id], f = o.mate, w = this.a.me.w, q = f.w, dx = q.p.x - w.p.x, dz = q.p.z - w.p.z, ya = Math.atan2(dx, dz); if (e.canh) { const y = w.yaw, sx = -e.ban; q.busyT = 0; f.pf.play(id, { v: 1, loop: 1, seat: { x: w.p.x + Math.cos(y) * sx, z: w.p.z - Math.sin(y) * sx, y: w.y, yaw: y, ra: { x: w.p.x + Math.cos(y) * sx, z: w.p.z - Math.sin(y) * sx } } }); return; } const D = e.ban, mx = w.p.x + Math.sin(ya) * D, mz = w.p.z + Math.cos(ya) * D; o.seat = { x: w.p.x, z: w.p.z, y: w.y, yaw: ya, ra: { x: w.p.x, z: w.p.z } }; f.pf.play(id, { v: 1, seat: { x: mx, z: mz, y: w.y, yaw: ya + Math.PI, ra: { x: mx, z: mz } } }); this.a.S.befriend(this.a.set.nv, f.id, 1); }
  gain(n, it, o) { const a = this.a, S = a.S, k = a.set.nv, I = it && a.items && a.items[it]; if (I && I.hieu && ['uong', 'can', 'hup'].includes(n)) { o.nc = (o.nc || 0) + 1; if (o.nc === 1) S.take(k, it, 1); if (o.nc <= 3) { const h = {}; for (const q in I.hieu) h[q] = I.hieu[q] / 3; S.stat(k, h); } } if (n === 'gay') { S.xp(k, 'guitar', .35); } if (n === 'tap') S.xp(k, 'the', 1.2); if (it === 'thuoc_la' && n === 'rit' && !o.nc) { o.nc = 1; S.take(k, it, 1); } }
  // đi lại trong lúc làm động tác toàn thân thì dừng động tác
  drive(dt, inp, k) { const c = this.cur; if (!c || !c.e.than) return false; if (c.ph === 'lap' && !c.o.khoa && (k > .35 || inp.jump)) this.stop(); const f = this.pf.body(dt); if (f) this.a.me.w.apply(); return f; }
  over(dt) { if (this.cur) this.pf.over(dt); }
}
