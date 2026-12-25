// Nối nút bấm và phím vào việc trong game: lái xe, bảng chức năng xe, tương tác theo ngữ cảnh khi đứng gần đồ vật.
import { T } from '../gfx/shader.js';
import { wrapA, clamp } from '../core/util.js';
import { LOOK } from '../actors/looks.js';
export class Control {
  constructor(app) {
    this.a = app; const a = app, E = a.in.ev, H = a.hud, ok = f => (...x) => { if (a.mode === 'choi' && !a.menu.open && !a.busy()) f(...x); }, on = (k, f) => E.on(k, ok(f)); this.src = [];
    on('cam', () => { if (a.photo && a.photo.on) return; H.say('Góc nhìn: ' + a.rig.next(a.cur)); }); on('light', () => { if (a.on === 'xe') a.cur.head = a.cur.head ? 0 : 1; }); E.on('horn', o => a.au.horn(o && a.mode === 'choi' && a.on === 'xe', a.cur && a.cur.S.kind === 'car')); on('use', () => a.use()); on('act', () => { const L = H.L; if (L && L.length && (a.on !== 'xe' || H.kA?.startsWith('xe'))) L[0].fn(); else if (a.on === 'xe') a.use(); }); on('more', () => H.list());
    E.on('char', () => { if (a.mode === 'choi' && !a.busy()) a.menu.wheel(); }); E.on('pause', () => { if (a.wheel.on) a.wheel.close(); else if (a.menu.wheelOpen) a.menu.wheel(false); else if (a.closeTop && a.closeTop()) return; else if (a.menu.open) a.menu.close(); else if (a.mode === 'choi') a.menu.pause(); }); E.on('stats', () => { H.$.f3.hidden = !H.$.f3.hidden; a.set.f3 = H.$.f3.hidden ? 0 : 1; a.store(); });
    for (const [k, s] of [['sigL', -1], ['sigR', 1]]) on(k, () => { const v = a.cur; if (a.on === 'xe') { v.haz = 0; v.sig = v.sig === s ? 0 : s; } else if (k === 'sigR') this.crouch(); }); on('lookback', o => { a.rig.back = o; }); on('gear', g => this.gear(g)); on('panel', () => { const b = H.$.bang; if (b.hidden) this.panel(); else H.panel(null); }); on('engine', () => a.on === 'xe' && this.engine()); on('lock', () => { const v = a.on === 'xe' ? a.cur : a.near; if (v) this.lock(v); });
    on('sprint', () => { const t = a.in.touch; t.run = t.run ? 0 : 1; H.on_('chay', t.run); }); on('auto', () => this.auto(!a.autoRun)); on('crouch', () => this.crouch()); on('walk', () => { a.slowWalk = !a.slowWalk; H.on_('dibo', a.slowWalk); H.say(a.slowWalk ? 'Chế độ đi bộ' : 'Chế độ chạy'); });
    for (const k of ['pointerdown', 'keydown', 'touchend']) addEventListener(k, () => a.au.unlock(), { passive: true });
  }
  auto(v) { const a = this.a; a.autoRun = v ? 1 : 0; a.hud.on_('tuchay', v); }
  crouch(v) { const a = this.a, w = a.me.w; if (a.on !== 'bo') return; w.crouch = v ?? !w.crouch ? 1 : 0; a.hud.on_('cui', w.crouch); }
  gear(g) { const a = this.a, v = a.cur; if (a.on !== 'xe' || v.S.kind !== 'car') return; if (v.b.shift(g)) { a.au.click(); if (g !== 'P' && !v.b.on && !v.b.crank) this.engine(1); } else a.hud.say(g === 'P' ? 'Dừng hẳn rồi mới vào số P' : 'Giảm tốc rồi mới đổi số'); }
  engine(on) { const a = this.a, v = a.cur, b = v.b, w = on ?? !(b.on || b.crank); if (w) { a.au.start(v.S.kind); if (!b.ignite(1)) a.hud.say(b.fuel <= 0 ? 'Hết xăng, máy không nổ' : 'Máy hỏng nặng, cần sửa'); } else b.ignite(0); a.hud.last.gr = null; this.repanel(); }
  lock(v) { const a = this.a; if (v.own && v.own !== a.set.nv && !a.hasKey(v)) return a.hud.say('Bạn không có chìa khóa xe này'); v.setLock(!v.lock); a.au.chirp(v.lock ? 2 : 1); a.hud.say(v.lock ? 'Đã khóa xe' : 'Đã mở khóa xe'); a.hud.kA = null; this.repanel(); }
  repanel() { if (!this.a.hud.$.bang.hidden) this.panel(); }
  // bảng chức năng khi ngồi trên xe
  panel() {
    const a = this.a, v = a.cur, b = v.b, H = a.hud, car = v.S.kind === 'car', still = b.speed < 1, L = [], add = (ic, ten, on, fn, hold) => L.push({ ic, ten, on, fn: () => { fn && fn(); if (!hold) setTimeout(() => this.repanel(), 60); }, hold }), door = n => { const o = v.goal[n] ? 0 : 1; v.toggle(n, o); a.au.door(o); };
    add('dongco', b.on || b.crank ? 'Tắt máy' : 'Mở máy', b.on, () => this.engine()); if (car) { add('cua', v.goal.cua_tt ? 'Đóng cửa' : 'Mở cửa', v.goal.cua_tt, () => still ? door('cua_tt') : H.say('Dừng xe rồi mới mở cửa')); add('cop', v.goal.cop ? 'Đóng cốp' : 'Mở cốp', v.goal.cop, () => still ? door('cop') : H.say('Dừng xe rồi mới mở cốp')); add('nhinsau', 'Camera lùi', a.set.camlui, () => { a.set.camlui = a.set.camlui ? 0 : 1; a.store(); }); }
    else { add('copyen', v.goal.yen ? 'Đóng cốp' : 'Mở cốp', v.goal.yen, () => still ? door('yen') : H.say('Dừng xe rồi mới mở cốp')); add('chanchong', v.stand ? 'Gạt chống' : 'Dựng chống', v.stand, () => { if (!still) return H.say('Dừng xe rồi mới dựng chống'); v.stand = v.stand ? 0 : 1; a.au.click(); }); add('kebat', v.helmet ? 'Tháo mũ' : 'Đội mũ', v.helmet, () => { v.helmet = v.helmet ? 0 : 1; a.me.a.u.uHel.value = v.helmet; a.S.who(a.set.nv).mu = v.helmet; }); add('netga', 'Nẹt ga', 0, null, o => { a.in.touch.free = o; }); add('bieudien', 'Bốc đầu', 0, null, o => { if (o && !a.stuntOk(1)) return; a.in.touch.up = o; }); }
    add('khoa', 'Khóa xe', v.lock, () => { if (!still) return H.say('Dừng xe rồi mới khóa'); a.use(); a.lockAfter = v; }); add('moiban', 'Mời bạn', v.pax.some(x => x), () => a.friends ? a.friends.invite(v) : H.say('Chưa có bạn nào ở gần')); add('chamthan', 'Đèn khẩn', v.haz, () => { v.haz = v.haz ? 0 : 1; v.sig = 0; }); add('xoay', 'Xe bị kẹt', 0, () => { a.unstick(); H.panel(null); }); H.panel(L);
  }
  // nguồn tương tác khác (nhiệm vụ, cửa hàng, ghế, bạn bè...) đăng ký ở đây: f(người chơi, danh sách)
  from(f) { this.src.push(f); return () => { this.src = this.src.filter(x => x !== f); }; }
  // việc làm được ở chỗ đang đứng, gọi vài lần mỗi giây
  scan() {
    const a = this.a, H = a.hud; if (a.on === 'xe') { const b = a.cur.b; H.vis('xuong', b.speed < 1.8); H.vis('lui', true); if (b.speed > 2.2) H.panel(null); H.$.hop.classList.toggle('gon', a.cur.S.kind === 'car' && b.speed > 3.4 && b.gear === 'D'); const X = []; for (const f of this.src) f(null, X, a.cur); X.sort((x, y) => (y.uu || 0) - (x.uu || 0)); a.near = null; H.acts(X.length ? X : [], 'xe' + X.map(x => x.ten).join('|')); return; }
    if (a.on === 'khach') return H.acts([], 'khach'); if (a.on !== 'bo' || a.busy()) { a.near = null; return H.acts([], 'cho'); }
    const w = a.me.w, p = w.p, L = []; let n = null, d = 9; for (const v of a.cars) { if (!v.root.visible) continue; const l = Math.hypot(v.b.x - p.x, v.b.z - p.z) - (v.S.kind === 'car' ? 1.2 : .3); if (l < d) { d = l; n = v; } } const v = a.near = d < 1.9 && !(a.act && a.act.cur) ? n : null;
    if (v) this.vehicle(v, L); for (const f of this.src) f(p, L, null); if (a.act && a.act.cur && a.act.cur.e.id !== 'noi_chuyen') for (let i = L.length - 1; i >= 0; i--) if (!L[i].ngoi) L.splice(i, 1); L.sort((x, y) => (y.uu || 0) - (x.uu || 0)); H.acts(L, L.map(x => x.ten + (x.phu || '')).join('|'));
  }
  vehicle(v, L) {
    const a = this.a, p = a.me.w.p, car = v.S.kind === 'car', b = v.b, dx = p.x - b.x, dz = p.z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw), X = dx * c - dz * s, Z = dx * s + dz * c, mine = !v.own || v.own === a.set.nv || a.hasKey(v), H = a.hud; void X;
    if (v.lock) { L.push({ ic: 'mokhoa', ten: mine ? 'Mở khóa' : 'Xe đang khóa', uu: 5, fn: () => this.lock(v) }); return; } const back = Z < -1.2; if (car && back) L.push({ ic: 'cop', ten: v.goal.cop ? 'Đóng cốp' : 'Mở cốp', uu: 7, fn: () => { v.toggle('cop'); a.au.door(v.goal.cop); H.kA = null; } }); if (!v.rider) L.push({ ic: car ? 'oto' : 'xemay', ten: car ? 'Lái xe' : 'Lên xe', uu: 6, fn: () => a.use(v) });
    if (car) { for (const [i, t] of [[0, 'Ngồi ghế phụ'], [Math.abs(X) < 9 && X > 0 ? 2 : 1, 'Ngồi ghế sau']]) if (!v.pax[i]) L.push({ ic: 'ngoi', ten: t, uu: 2, fn: () => a.use(v, i) }); L.push({ ic: 'cua', ten: v.goal.cua_tt ? 'Đóng cửa' : 'Mở cửa', uu: 1.5, fn: () => { const o = v.goal.cua_tt ? 0 : 1; v.toggle('cua_tt', o); a.au.door(o); H.kA = null; } }); if (!back) L.push({ ic: 'cop', ten: v.goal.cop ? 'Đóng cốp' : 'Mở cốp', uu: 1, fn: () => { v.toggle('cop'); a.au.door(v.goal.cop); H.kA = null; } }); }
    else { L.push({ ic: 'dibo', ten: 'Dắt xe', uu: 3, fn: () => a.walkBike(v) }); L.push({ ic: 'copyen', ten: v.goal.yen ? 'Đóng cốp' : 'Mở cốp', uu: 1.5, fn: () => { v.toggle('yen'); a.au.door(v.goal.yen); H.kA = null; } }); if (a.act) L.push({ ic: 'dualung', ten: 'Dựa xe', uu: 1, fn: () => a.act.play('dua_xe', { v }) }); }
    if (mine) L.push({ ic: 'khoa', ten: 'Khóa xe', uu: .5, fn: () => this.lock(v) });
  }
}
// Dắt xe máy đi bộ: người đi bên trái xe, hai tay giữ ghi đông
export class WalkBike {
  constructor(app, v, w) { this.a = app; this.v = v; this.w = w; this.f = 0; this.ph = 0; v.stand = 0; v.goal.chong = 0; this.t = 0; }
  update(dt, inp) {
    const v = this.v, b = v.b, w = this.w, k = clamp(inp.my, -1, 1), tg = k * (k > 0 ? 1.35 : .9); this.t += dt; this.f += (tg - this.f) * Math.min(1, dt * 5); const st = -inp.mx; b.yaw += st * this.f * .85 * dt; b.x += Math.sin(b.yaw) * this.f * dt; b.z += Math.cos(b.yaw) * this.f * dt; b.bar += (st * .45 - b.bar) * Math.min(1, dt * 7); const x0 = b.x, z0 = b.z; b.vx = b.vz = 0; b.collide(); if (Math.hypot(b.x - x0, b.z - z0) > .001) this.f *= .4; let s = 0; for (const q of b.wheels) { const [x, z] = b.at(0, q.z), y = b.ground(x, z).y; q.gy = y; s += y; q.c = 0; q.om = this.f / .281; q.spin += q.om * dt; } b.y += (s / 2 + v.S.h0 - b.y) * Math.min(1, dt * 14); b.pitch = Math.atan2(b.wheels[1].gy - b.wheels[0].gy, 1.286); b.lean = -.05; b.dist += Math.abs(this.f) * dt; v.open.chong = Math.max(0, v.open.chong - dt * 4); v.pose(dt);
    const c = Math.cos(b.yaw), n = Math.sin(b.yaw), ox = .50, oz = .02; w.p.set(b.x + ox * c + oz * n, 0, b.z - ox * n + oz * c); w.y = w.p.y = w.G.foot(w.p.x, w.p.z, b.y - v.S.h0, w.g).y; w.yaw = b.yaw; w.v = Math.abs(this.f); w.t += dt; w.ph = (w.ph + (this.f < 0 ? -1 : 1) * dt * (w.v < .05 ? 0 : .55 + w.v * .32) + 1) % 1; w.pose(dt);
    const r = w.a.rig, L = v.P.lai, R = v.S.rider, M = v.root; M.updateMatrixWorld(true); w.a.root.updateMatrixWorld(true); for (const [s_, i] of [['_t', 0], ['_p', 1]]) { P0.set(...R.grip[i]).sub(L.userData.rest).applyQuaternion(L.quaternion).add(L.position); M.localToWorld(P0); w.a.root.worldToLocal(P0); const k_ = i ? -1 : 1; P0.y += .02; P0.z -= .06; r.arm(s_, P0, P1.set(k_ * .7, -.7, -.3)); r.hand(s_, P1.set(-.15, -.15, 1).normalize(), P2.set(0, 1, .2).normalize()).grip(s_, .8, .7); } r.solve();
  }
}
const P0 = new T.Vector3(), P1 = new T.Vector3(), P2 = new T.Vector3(); void wrapA; void LOOK;
