// Một chiếc xe trong thế giới: mẫu 3D + vật lý + chuyển động từng bộ phận + đèn + âm thanh.
import { T, G } from '../gfx/shader.js';
import { surfaceAt, SURF } from '../world/roadnet.js';
import { COVER } from '../world/data.js';
import { VehicleModel, dashCanvas } from './model.js';
import { Car, Bike } from './physics.js';
import { SPECS } from './specs.js';
import * as POSE from '../actors/poses.js';

const COV = { [COVER.RED]: 'dat_do', [COVER.COFFEE]: 'ruong', [COVER.CROP]: 'ruong', [COVER.PADDY]: 'ruong', [COVER.TEA]: 'dat_do', [COVER.URBAN]: 'duong_mon', [COVER.PLAZA]: 'via_he', [COVER.ROCK]: 'cat_da', [COVER.PINE]: 'duong_mon' };
const TRUNK = { 0: .28, 1: .26, 2: .16, 4: .10, 5: .15, 6: .20, 10: .3, 15: .15, 20: .14, 21: .24 }, POLE = { pole: .17, poleT: .19, lamp: .11, lampT: .11, signal: .10 };

// Mặt đường và vật cản lấy từ dữ liệu bản đồ đang nạp
export class Ground {
  constructor(V) { this.V = V; this.W = V.W; this.o = {}; this.wet = 0; this.rain = 0; this.cell = ''; this.L = []; }
  tick() { const w = this.V.env.w; this.wet = w.wet; this.rain = w.rain; }
  ground(x, z, g) { const s = surfaceAt(this.W, x, z, this.o); g.y = s.y; g.k = s.kind === SURF.ROAD ? 'nhua' : s.kind === SURF.WALK || s.kind === SURF.MEDIAN ? 'via_he' : s.kind === SURF.DIRT ? 'dat_do' : s.kind === SURF.PATH ? 'duong_mon' : COV[this.W.coverAt(x, z)] || 'co'; return g; }
  // mặt đất dưới chân người: như ground nhưng tính cả sàn nhà, cầu thang của công trình vào được (world/inside.js). y: cao độ hiện tại của người
  foot(x, z, y, g) { this.ground(x, z, g); const I = this.W.inside; if (I) { const f = I.floor(x, z, y); if (f !== null) { g.y = f; g.k = 'via_he'; } } for (const q of this.tops(x, z)) if (q.y1 > g.y && q.y1 < y + .32 && (q.r !== undefined ? Math.hypot(x - q.x, z - q.z) < (q.rd || q.r) + .05 : Math.abs((x - q.x) * q.c + (z - q.z) * q.s) < q.w + .05 && Math.abs(-(x - q.x) * q.s + (z - q.z) * q.c) < q.d + .05)) { g.y = q.y1; g.k = 'cat_da'; } return g; }
  // vật cản có mặt trên đứng được (đá, bậc, tường thấp) quanh điểm này
  tops(x, z) { const L = this.solids(x, z, 1.2); return L.T || (L.T = L.filter(q => q.y1 !== undefined && !q.cao)); }
  // xe khác đang ở gần, tính như các vòng tròn dọc thân
  movers(me) { const L = []; for (const v of this.cars || []) { const b = v.b; if (b === me || Math.hypot(b.x - me.x, b.z - me.z) > b.p.reach + me.p.reach + 1) continue; for (const [z, r] of b.p.circles) { const [x, q] = b.at(0, z); L.push({ x, z: q, r }); } } if (this.traffic) L.push(...this.traffic.circles(me.x, me.z, me.p.reach)); return L; }
  // vật cản trong bán kính r: nhà là hộp xoay, cây và cột là vòng tròn. Gom lại mỗi khi xe đi hết 6 m
  solids(x, z, r) {
    const V = this.V, W = this.W, k = Math.round(x / 6) + ',' + Math.round(z / 6) + ',' + V.stream.map.size; const C = this.C ||= new Map(), c0 = C.get(k); if (c0 && c0.R >= r) return c0; const L = [], R = r + 7; L.R = r; C.delete(k); C.set(k, L); if (C.size > 14) C.delete(C.keys().next().value); for (const q of W.xs || []) if (Math.hypot(q.x - x, q.z - z) < R + (q.r || Math.hypot(q.w, q.d))) L.push(q); const i0 = Math.floor((x - R - 24 - W.x0) / W.chunk), i1 = Math.floor((x + R + 24 - W.x0) / W.chunk), j0 = Math.floor((z - R - 24 - W.z0) / W.chunk), j1 = Math.floor((z + R + 24 - W.z0) / W.chunk);
    for (let j = Math.max(0, j0); j <= Math.min(W.nz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(W.nx - 1, i1); i++) { const c = j * W.nx + i; for (let b = W.bptr[c]; b < W.bptr[c + 1]; b++) { if (W.gone.has(b)) continue; const dx = W.bx[b] - x, dz = W.bz[b] - z, h = Math.hypot(W.bw[b], W.bd[b]) / 2; if (dx * dx + dz * dz < (R + h) ** 2) L.push({ x: W.bx[b], z: W.bz[b], w: W.bw[b] / 2, d: W.bd[b] / 2, c: Math.cos(W.ba[b]), s: Math.sin(W.ba[b]) }); }
      const h = V.stream.map.get(c); if (!h) continue; if (h.trees) for (let q = 0; q < h.trees.length; q += 6) { const t = TRUNK[h.trees[q + 5]]; if (t && Math.abs(h.trees[q] - x) < R && Math.abs(h.trees[q + 2] - z) < R) L.push({ x: h.trees[q], z: h.trees[q + 2], r: t * h.trees[q + 3] }); } for (const id in POLE) { const a = h.props && h.props[id]; if (a) for (let q = 0; q < a.length; q += 6) if (Math.abs(a[q] - x) < R && Math.abs(a[q + 2] - z) < R) L.push({ x: a[q], z: a[q + 2], r: POLE[id] }); } }
    return L;
  }
}

export class Vehicle {
  // trả về null nếu không tải được mẫu
  static async create(V, G0, id, o = {}) { const S = SPECS[id], M = S && await V.assets.model(S.file, { pri: 1 }); return M ? new Vehicle(V, G0, id, S, M, o) : null; }
  constructor(V, G0, id, S, M, o) {
    Object.assign(this, { V, id, S }); this.m = new VehicleModel(M, V.tx.noise, { paint: o.paint || S.paint, paint2: o.paint2 || S.paint2 }); this.root = this.m.root; this.root.rotation.order = 'YXZ'; V.scene.add(this.root); this.b = new (S.kind === 'bike' ? Bike : Car)(S, G0); this.dash = dashCanvas(); this.m.u.uDash.value = this.dash.t; this.dash.draw(0, 1, 0, 1); const p = o.plate || S.plate; this.m.plate(p[0], p[1], S.kind === 'car'); this.P = this.m.parts; this.x = this.m.x; this.ax = new T.Vector3(...(this.x.steerAxis || [0, 1, 0])); this.head = 0; this.sig = 0; this.t = 0; this.open = {}; this.goal = {}; this.wipe = 0; this.tDash = 0; for (const k in this.P) this.open[k] = this.goal[k] = 0; if (this.P.chong) this.open.chong = this.goal.chong = 1; this.active = false; this.brake = 0; this.uid = o.uid || id; this.own = o.own || null; this.ten = o.ten || S.name; this.lock = 0; this.haz = 0; this.blink = 0; this.odo0 = o.odo || 0; this.stand = S.kind === 'bike' ? 1 : 0; this.whl = this.whv = 0; this.dn = [0, 0]; this.pax = []; this.helmet = 1; this.fl = 0; this.backview = 0; this.paintId = o.paint || S.paint; this.plateNo = p; this.b.ignite(0); this.b.drive.rpm = 0;
  }
  // bấm khóa: xi nhan nháy hai cái, còi tít do VehicleAudio phát
  setLock(on) { this.lock = on ? 1 : 0; this.fl = on ? .9 : .5; if (on) for (const k in this.goal) if (k !== 'chong') this.goal[k] = 0; }
  // số chỗ trống cho người đi cùng, trả về chỉ số ghế hoặc -1
  free() { const n = (this.S.ghe || []).length; for (let i = 0; i < n; i++) if (!this.pax[i]) return i; return -1; }
  place(x, z, yaw) { this.b.place(x, z, yaw); this.pose(0); return this; }
  toggle(k, v) { if (k in this.goal) this.goal[k] = v ?? (this.goal[k] ? 0 : 1); }
  update(dt, inp, cam) {
    const b = this.b, S = this.S, bike = S.kind === 'bike'; this.t += dt; b.update(dt, this.active ? inp : {}); this.brake = this.active && (inp.brake > .05 || inp.hand || inp.rev > .05 && b.f > .45) ? 1 : 0; if (bike) { if (this.stand && this.active && (inp.throttle > .05 || inp.rev > .05 || b.speed > .6)) this.stand = 0; this.goal.chong = !this.active || this.stand ? 1 : 0; this.stunt(dt, inp); } for (const k in this.goal) if (this.open[k] !== this.goal[k]) { const d = this.goal[k] - this.open[k]; this.open[k] = Math.abs(d) < .004 ? this.goal[k] : this.open[k] + Math.sign(d) * Math.min(Math.abs(d), dt * (k === 'chong' ? 3.2 : 1.7)); } this.pose(dt);
    const d = cam ? cam.position.distanceTo(this.root.position) : 0, k = Math.max(1, cam ? Math.tan(cam.fov * Math.PI / 360) * 1.7 : 1); this.m.setLod(d * k < (S.kind === 'car' ? 16 : 10) ? 0 : d * k < 55 ? 1 : 2); this.fl = Math.max(0, this.fl - dt); const on = this.active, eg = on && b.on, ph = (this.t * 1.45 % 1) < .55 ? 1 : 0, bl = this.blink = (this.sig || this.haz) && on ? ph : 0, f2 = this.fl % .45 > .2 ? 1 : 0; this.m.lights({ head: this.head && on ? 1 : 0, drl: eg ? 1 : 0, left: this.sig < 0 || this.haz ? bl : f2, right: this.sig > 0 || this.haz ? bl : f2, tail: on && this.head ? 1 : 0, brake: this.brake, reverse: b.rev && on && !bike ? 1 : 0, dash: on && (b.on || b.crank > 0) ? 1 : 0 }); this.m.u.uDirt.value = .04 + .96 * b.dirt;
    if (this.rider) { this.rider.root.visible = d < 90; if (d < 90) { this.rider.setLod(d * k < 9 ? 0 : d * k < 28 ? 1 : 2); this.drivePose(dt, -b.steer * (S.kind === 'car' ? .9 : 0) + (b.lean || 0) * -.35); } } this.poseSeats(dt, d, k);
    if (on && (this.tDash -= dt) < 0 && d < 9) { this.tDash = .12; this.dash.draw(b.kmh, b.fuel, b.drive.rpm / S.drive.rpmP, 1); }
  }
  // xe đang đậu: không tính vật lý, chỉ chân chống, cửa và người ngồi (nếu có)
  rest(dt, cam) { const d = cam.position.distanceTo(this.root.position); if (this.P.chong) this.goal.chong = 1; for (const k in this.goal) if (this.open[k] !== this.goal[k]) { const e = this.goal[k] - this.open[k]; this.open[k] = Math.abs(e) < .004 ? this.goal[k] : this.open[k] + Math.sign(e) * Math.min(Math.abs(e), dt * (k === 'chong' ? 3.2 : 1.7)); } this.pose(dt); this.m.setLod(d < 14 ? 0 : d < 50 ? 1 : 2); this.fl = Math.max(0, this.fl - dt); this.t += dt; { const f2 = this.fl % .45 > .2 ? 1 : 0; this.m.lights({ drl: 0, dash: 0, left: f2, right: f2 }); } this.b.engine(dt, 0); if (this.whl) this.whl = Math.max(0, this.whl - dt * 2); this.m.u.uDirt.value = .04 + .96 * this.b.dirt; if (this.rider) { this.rider.root.visible = d < 90; this.rider.setLod(d < 9 ? 0 : d < 28 ? 1 : 2); if (d < 90) this.drivePose(dt); } this.poseSeats(dt, d, 1); }
  // bốc đầu (chỉ trong bãi tập riêng): giữ nút thì đầu xe nhấc lên, thả thì hạ xuống; quá đà thì ngã ngửa
  stunt(dt, inp) { const b = this.b, up = inp.up && b.on && b.f > 2.2 && b.f < 19 ? 1 : 0; if (!up && !this.whl) return; const a = up ? 2.5 * (.4 + .6 * inp.throttle) - 1.35 * Math.cos(this.whl * 1.35) : -3.4; this.whv = Math.max(-2.2, Math.min(1.5, this.whv + a * dt)) * (1 - dt * .8); this.whl += this.whv * dt; if (this.whl <= 0) { if (this.whv < -1.2) b.vy -= .6; this.whl = this.whv = 0; } if (this.whl > 1.18) { this.flip = 1; this.whl = 1.18; this.whv = -.5; } }
  // Mặt phẳng qua hai vệt lốp. Đo thêm dốc ngang ở đế chống của xe ga.
  parkedBike() {
    const b = this.b, R = this.root, [front, rear] = b.wheels;
    const height = (x, z) => b.ground(...b.at(x, z)).y;
    const yf = height(0, front.z), yr = height(0, rear.z);
    const slope = (yf - yr) / (front.z - rear.z);
    R.rotation.x = -Math.atan(slope);
    R.position.y = yr - rear.z * slope;
    const park = this.open.chong || 0;
    const base = height(-.18, .038);
    const cross = Math.atan2(R.position.y + slope * .038 - base, .18);
    R.rotation.z = park * (.13 + Math.max(-.08, Math.min(.14, cross)));
    // Đế chống trong scooter160.mjs nằm tại (-.18, .003, .038), bản lề cao .205 m.
    if (this.P.chong) {
      const local = (base - R.position.y - slope * .038 + .18 * Math.sin(R.rotation.z)) / Math.cos(R.rotation.z);
      this.P.chong.scale.y = 1 + park * Math.max(-.35, Math.min(.35, (.003 - local) / .202));
    }
  }
  pose(dt) {
    const b = this.b, S = this.S, P = this.P, r = this.root, h = S.h0, W = b.wheels; r.position.set(b.x, b.y - h, b.z); if (S.kind === 'bike') {
      const park = this.open.chong || 0; r.rotation.set(b.pitch - this.whl, b.yaw, -b.lean + park * .13); if (this.whl) { const z = S.wheelbase / 2, u = z * Math.cos(this.whl) - z; r.position.y += z * Math.sin(this.whl); r.position.x += Math.sin(b.yaw) * u; r.position.z += Math.cos(b.yaw) * u; } if (b.on && this.active && b.speed < 1) r.position.y += Math.sin(this.t * 88) * .0011 * b.drive.rpm / S.drive.rpmP; P.lai.quaternion.setFromAxisAngle(this.ax, b.bar + park * .42); P.phuoc.position.copy(P.phuoc.userData.home).addScaledVector(this.ax, Math.max(-.02, Math.min(.085, W[0].c + .018))); const arm = -(P.banh_sau.userData.rest.z - P.gap.userData.rest.z), a = Math.asin(Math.max(-.3, Math.min(.3, (W[1].c + .012) / arm))); P.gap.rotation.x = a; const s = P.giam_xoc; if (s) { const y0 = .295, y1 = y0 - Math.sin(a) * arm * .95; s.scale.y = Math.max(.6, y1 / y0); } P.banh_truoc.rotation.x = W[0].spin; P.banh_sau.rotation.x = W[1].spin; if (P.chong) P.chong.rotation.x = -(1 - park) * 1.55; if (P.yen) P.yen.rotation.x = -(this.open.yen || 0) * 1.0;
      if (!this.active && !this.ai && this.stand) {
        this.parkedBike();
        // Bỏ phần lún động khi phuộc đã về trạng thái tĩnh.
        P.phuoc.position.copy(P.phuoc.userData.home);
        P.gap.rotation.x = 0;
      } else if (P.chong) P.chong.scale.y = 1;
    } else {
      r.rotation.set(b.pitch, b.yaw, b.roll); const N = { 0: 'banh_tt', 1: 'banh_tp', 2: 'banh_st', 3: 'banh_sp' }; W.forEach((w, i) => { const p = P[N[i]]; if (!p) return; p.rotation.order = 'YXZ'; p.position.y = p.userData.home.y + Math.max(-S.travel, Math.min(S.travel, w.c)); p.rotation.set(w.spin, w.d || 0, 0); }); if (P.vo_lang) P.vo_lang.quaternion.setFromAxisAngle(WHEEL, b.steer * 13); for (const k of ['cua_tp', 'cua_tt', 'cua_sp', 'cua_st']) if (P[k]) P[k].rotation.y = (P[k].userData.hinge || 1) * ease(this.open[k]) * 1.15; if (P.cop) P.cop.rotation.x = -ease(this.open.cop) * 1.32;
      const rain = this.V.env.w.rain; this.wipe += dt * (this.active && rain > .05 ? 1.6 + rain * 2.6 : 0); if (rain <= .05 && this.wipe % Math.PI > .05) this.wipe += dt * 2; const a = Math.sin(this.wipe % Math.PI) ** 1.2 * 1.45; for (const k of ['gat_1', 'gat_2']) if (P[k]) P[k].quaternion.setFromAxisAngle(GLASSN, a);
    }
  }
  // người lái ngồi theo xe: tay bám tay nắm đang xoay, người nghiêng nhẹ ngược với xe
  seat(actor) { if (this.rider && this.rider !== actor && this.rider.root.parent === this.root) this.rider.root.removeFromParent(); this.rider = actor; if (!actor) return; this.root.add(actor.root); actor.root.position.set(0, 0, 0); actor.root.rotation.set(0, 0, 0); actor.u.uHel.value = this.S.kind === 'bike' ? this.helmet : 0; }
  // người đi cùng ngồi ghế i
  sit(i, actor) { const o = this.pax[i]; if (o && o !== actor && o.root.parent === this.root) o.root.removeFromParent(); this.pax[i] = actor || null; if (!actor) return; this.root.add(actor.root); actor.root.position.set(0, 0, 0); actor.root.rotation.set(0, 0, 0); actor.u.uHel.value = this.S.kind === 'bike' ? 1 : 0; }
  seatPose(i, actor, dt = 0) { const S = this.S, b = this.b, g = S.ghe[i], o = { seat: g.seat, sway: (b.lean || 0) * .14, look: Math.sin(this.t * .37 + i * 2) * .5, hug: S.kind === 'bike' && b.speed > 6 ? 1 : 0, bump: Math.max(-.02, Math.min(.03, -b.vy * .02)) }; void dt; (S.kind === 'bike' ? POSE.pillion : POSE.carseat)(actor.rig, this.t + i * 3, o); }
  poseSeats(dt, d, k) { this.pax.forEach((a, i) => { if (!a) return; a.root.visible = d < 90; if (d >= 90) return; a.setLod(d * k < 9 ? 0 : d * k < 28 ? 1 : 2); this.seatPose(i, a, dt); a.apply(); }); }
  drivePose(dt, look = 0) {
    const a = this.rider, R = this.S.rider, b = this.b; if (!a || !R) return; this.lk = (this.lk || 0) + (look - (this.lk || 0)) * Math.min(1, dt * 6); const o = this.ro ||= { seat: R.seat, feet: R.feet, grip: [[0, 0, 0], [0, 0, 0]], wheel: R.wheel }; o.look = this.lk; if (this.S.kind === 'bike') { const L = this.P.lai; for (let i = 0; i < 2; i++) { TMP.set(...R.grip[i]).sub(L.userData.rest).applyQuaternion(L.quaternion).add(L.position); o.grip[i][0] = TMP.x; o.grip[i][1] = TMP.y; o.grip[i][2] = TMP.z; } o.sway = b.lean * .16; { const st = this.open.chong > .5, go = b.speed > .75, P2 = b.push && b.f < .3 ? 1 : 0, w = this.active && !go ? [1, P2 || !st && b.speed < .1 ? P2 : P2] : st && !this.active ? [1, 0] : [0, 0]; for (let i = 0; i < 2; i++) this.dn[i] += (w[i] - this.dn[i]) * Math.min(1, dt * 7); o.down = this.dn; o.push = P2 || b.f < -.12; o.step = b.dist / .62; o.gy = 0;
      if (this.dn[0] > .01 || this.dn[1] > .01) {
        const z = R.seat[2] + .20, rot = this.root.rotation;
        o.gy = this.soles ||= [0, 0];
        for (let i = 0; i < 2; i++) {
          const x = i ? -.285 : .285;
          o.gy[i] = b.ground(...b.at(x, z)).y - this.root.position.y + z * Math.sin(rot.x) - x * Math.sin(rot.z);
        }
      } } o.crouch = Math.min(1, Math.max(0, (b.speed - 16) / 16)); o.bump = Math.max(-.02, Math.min(.03, -b.vy * .02)); POSE.ride(a.rig, this.t, o); } else { o.steer = b.steer * 1.9; this.lb = (this.lb || 0) + ((b.rev && b.f < -.2 && this.active ? 1 : 0) - (this.lb || 0)) * Math.min(1, dt * 4); o.back = this.lb > .01 ? this.lb : 0; POSE.drive(a.rig, this.t, o); } a.apply();
  }
  // đèn pha chiếu xuống đường: chỉ xe đang lái mới chiếu sáng thật
  beam() { const b = this.b, u = G.uHlP.value, d = G.uHlD.value; if (!this.head || !this.active) { u.w = 0; return; } const c = this.S.kind === 'car', f = this.root.localToWorld(TMP.set(0, c ? .82 : .80, c ? 2.25 : .62)); u.set(f.x, f.y, f.z, c ? 95 : 52); const y = b.yaw - (c ? 0 : b.lean * .1), p = -b.pitch - .020; d.set(Math.sin(y), p, Math.cos(y), c ? .55 : .42); }
  dispose() { this.m.dispose(); this.V.assets.release(this.S.file); }
}
const TMP = new T.Vector3(), WHEEL = new T.Vector3(0, .399, -.917).normalize(), GLASSN = new T.Vector3(0, -.82, -.57).normalize(), ease = t => t * t * (3 - 2 * t);
