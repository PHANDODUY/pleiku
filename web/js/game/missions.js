// Quản lý nhiệm vụ, độc lập với nội dung cốt truyện (game/story/*.js).
// Một nhiệm vụ: { id, so, chuong, ten, mo, can(S), dau {x, z, ten}, nv [nhân vật liên quan], chu (ký hiệu bản đồ), dk (người điều khiển), thuong, that [điều kiện thất bại], buoc [...] }
// Một bước: { id, ten, cp: 1 nếu là mốc lưu, dat(m): dựng lại cảnh khi chơi tiếp từ đây, chay(m): nội dung }. Hết bước cuối là xong nhiệm vụ.
// Trạng thái lưu ở S.d.truyen: xong {id: {ngay, lan}}, cur {id, buoc, v}, tam (đang tạm dừng để khám phá), chon {lựa chọn}, ket [kết thúc đã mở].
import { T } from '../gfx/shader.js';
import { Actor } from '../actors/actor.js';
import { NPC } from '../actors/crowd.js';
import { Performer } from '../actors/perform.js';
import { Walker } from './walker.js';
import { Marker } from '../gfx/marker.js';
import { Film } from '../ui/talk.js';
import { propOf } from '../actors/handheld.js';
import { surfaceAt } from '../world/roadnet.js';
import { ITEMS } from './items.js';
import { el, icon, vnd } from '../ui/dom.js';
import { damp, hyp } from '../core/util.js';
export const STOP = Symbol('dừng');
const TENMO = { gps: ['bando', 'GPS chỉ đường'], phone: ['dienthoai', 'Điện thoại'], ban: ['nhom', 'Hệ thống tình bạn'], quan: ['coc', 'Quán cà phê'], album: ['anh', 'Album Ký Ức'], photo: ['chupanh', 'Photo Mode'], guitar: ['guitar', 'Guitar'], showroom: ['oto', 'Showroom'], gara: ['gara', 'Gara độ xe'], viec: ['viec', 'Công việc'], kinhdoanh: ['cuahang', 'Kinh doanh'], camtrai: ['leu', 'Cắm trại'], bietthu: ['nha', 'Biệt thự chung'], garalon: ['gara', 'Gara lớn'], tudo: ['sao', 'Chế độ tự do sau cốt truyện'], truyna: ['khien', 'Đội tuần tra'], vukhi: ['sungson', 'Trường bắn và đấu trường'] };
export class Ctx {
  constructor(mm, M, v) { this.mm = mm; this.a = mm.a; this.M = M; this.v = v; this.W = []; this.clean = []; this.S = this.a.S; this.dead = false; }
  // ---- chờ
  until(fn) { if (this.dead) return Promise.reject(STOP); return new Promise((r, j) => this.W.push({ fn, r, j })); }
  wait(s) { let t = 0; return this.until(dt => (t += dt) >= s); }
  tick(dt) { for (const w of [...this.W]) { let q = false; try { q = w.fn(dt); } catch (e) { console.error(e); q = true; } if (q) { this.W = this.W.filter(x => x !== w); w.r(q); } } }
  kill() { this.dead = true; for (const w of this.W.splice(0)) w.j(STOP); for (const f of this.clean.splice(0)) try { f(); } catch (e) { console.error(e); } const a = this.a; if (a.film) a.film.end(); a.talk.close(); a.talk.hush(); a.marker.hide(); a.gps.set(null); a.hud.goal(null); }
  guard(p) { return p.then(x => { if (this.dead) throw STOP; return x; }); }
  // ---- lời thoại
  say(k, t, o) { return this.guard(this.a.talk.say(k, t, o)); }
  async lines(L) { for (const [k, t] of L) await this.say(k, t); }
  sub(k, t) { return this.guard(this.a.talk.sub(k, t)); }
  async subs(L) { for (const [k, t] of L) await this.sub(k, t); }
  async choose(k, t, L, key) { const f = this.a.film; if (f) f.frame && f.auto && f.frame(k); const i = await this.guard(this.a.talk.choose(k, t, L)); if (key) { this.S.d.truyen.chon[this.M.id + '.' + key] = i; this.S.touch(); } return i; }
  chosen(key) { return this.S.d.truyen.chon[key]; }
  // cảnh phim: fn nhận Film. Bỏ qua được trừ khi o.skip = 0
  async film(fn, o = {}) { const f = new Film(this.a, o); try { await fn(f); } finally { if (this.a.film === f) f.end(); } if (this.dead) throw STOP; }
  // ---- mục tiêu
  goal(t, n = '') { this.gt = t; this.a.hud.goal(t ? { ten: this.M.ten, t, n } : null); }
  count(n) { this.goal(this.gt, n); }
  // tới một điểm. o: r bán kính, text, ten (tên trên GPS), y, veh: phải ngồi xe, foot: phải đi bộ, stop: phải dừng hẳn, gps: 0 thì không vẽ đường
  async go(x, z, o = {}) { const a = this.a, r = o.r || 3; this.cho = { k: 'di', x, z, r, o }; if (o.text) this.goal(o.text); const y = o.y ?? this.ground(x, z); a.marker.show(x, y, z, Math.min(3.2, r * .75), o.c); if (o.gps !== 0) a.gps.set(x, z, o.ten || '', 1); await this.until(() => { const p = a.gps.pos(), d = hyp(p.x - x, p.z - z), ve = a.on === 'xe' || a.on === 'khach'; if (d < r && o.veh && !ve) { if (!this.hw) { this.hw = 1; a.hud.say('Lên xe đã'); } return false; } if (d < r && o.foot && ve) { if (!this.hf) { this.hf = 1; a.hud.say('Xuống xe đi bộ vào'); } return false; } return d < r && (!o.stop || a.on !== 'xe' || a.cur.b.speed < 1.2) && Math.abs((ve ? a.cur.b.y - a.cur.S.h0 : a.me.w.y) - y) < 4.5; }); a.marker.hide(); a.gps.set(null); this.hw = this.hf = 0; this.cho = null; }
  // chờ người chơi tự lên một chiếc xe; uid là một mã hoặc danh sách
  async ride(uid, text, o = {}) { const a = this.a, L = [].concat(uid), v = this.car(L[0]); this.cho = { k: 'lenxe', v }; for (const u of L) this.car(u).lock = 0; if (text) this.goal(text); if (!(a.on === 'xe' && L.includes(a.cur.uid))) { const b = v.b; a.marker.show(b.x, b.y - v.S.h0, b.z, v.S.kind === 'car' ? 2.2 : .95); if (hyp(a.gps.pos().x - b.x, a.gps.pos().z - b.z) > 40) a.gps.set(b.x, b.z, v.ten, 1); await this.until(() => (o.khach && a.on === 'khach' || a.on === 'xe') && L.includes(a.cur.uid)); a.marker.hide(); a.gps.set(null); } this.cho = null; return a.cur; }
  // điểm tương tác: hiện nút, chờ người chơi bấm. o: r, y, ic, ten, text, act (động tác), mark: 0 thì không hiện cột sáng, gps
  async use(x, z, o = {}) { let hit = 0; const a = this.a, y = o.y ?? this.ground(x, z), r = o.r || 1.6; if (o.text) this.goal(o.text); this.cho = { k: 'dung', x, z, r, y, o, bam: () => { hit = 1; } }; if (o.mark !== 0) a.marker.show(x, y, z, o.mr || .55, o.c); if (o.gps !== 0 && hyp(a.gps.pos().x - x, a.gps.pos().z - z) > 30) a.gps.set(x, z, o.gten || o.ten || '', 1); const off = a.ctl.from((p, L) => { if (p && !hit && hyp(p.x - x, p.z - z) < r && Math.abs(p.y - y) < 1.7) L.push({ ic: o.ic || 'tay', ten: o.ten || 'Tương tác', uu: 9, ngoi: 1, fn: () => { hit = 1; } }); }); this.clean.push(off); try { await this.until(() => hit); } finally { off(); a.marker.hide(); if (o.gps !== 0) a.gps.set(null); a.hud.kA = null; this.cho = null; } if (o.act) { a.act.play(o.act, { free: 1, seat: o.face !== undefined ? undefined : undefined }); await this.wait(o.at || .8); } }
  // chờ một tấm ảnh do người chơi tự chụp. o: can (những ai phải có trong khung), x, z, r (đứng trong vùng), kieu, ten, text
  async photo(o = {}) { const a = this.a, C = o.can || []; this.goal(o.text || 'Mở máy ảnh và chụp một tấm'); this.cho = { k: 'anh', o }; if (o.x !== undefined) { a.marker.show(o.x, o.y ?? this.ground(o.x, o.z), o.z, Math.min(3, o.r || 3), '#8fd3ff'); } let r = null; const off = a.ctl.from((p, L) => { if (p && (o.x === undefined || hyp(p.x - o.x, p.z - o.z) < (o.r || 3) + 1)) L.push({ ic: 'chupanh', ten: 'Chụp ảnh', uu: 9, ngoi: 1, fn: () => a.photo.open({ text: o.text, can: C.length ? C : null, mode: o.mode }) }); }); this.clean.push(off); this.on ||= {}; this.on.anh = q => { const thieu = C.filter(k => !q.nguoi.includes(k)); if (thieu.length) { a.hud.say('Còn thiếu ' + thieu.map(k => a.talk.who(k)[0]).join(', ') + ' trong khung'); if (a.photo.on) a.photo.nhan.textContent = 'Còn thiếu ' + thieu.map(k => a.talk.who(k)[0]).join(', '); return; } r = q; const e = this.S.d.anh.find(x => x.id === q.id); if (e) { e.moc = this.M.id; e.ten = o.ten || this.M.ten; } }; await this.until(() => r); off(); this.on.anh = null; a.marker.hide(); await this.wait(.5); if (a.photo.on) a.photo.close(); this.cho = null; return r; }
  // tự lưu khung hình đang chiếu vào Album Ký Ức
  moc(ten) { const a = this.a; if (a.talk.fast) return Promise.resolve(); return a.photo.take({ moc: this.M.id, ten, loc: 'phim', nguoi: Object.keys(a.men) }).catch(() => {}); }
  // như event nhưng không ghi đè this.cho
  async event2(n, f) { const c = this.cho; const p = this.event(n, f); this.cho = c; const r = await p; return r; }
  // chờ một sự kiện trong game (mua, xang, leu, lua, nuong, gig...) thỏa điều kiện f
  async event(n, f) { let q = null; this.on ||= {}; this.cho = { k: 'sukien', n }; this.on[n] = d => { if (!f || f(d)) q = { d }; }; await this.until(() => q); this.on[n] = null; this.cho = null; return q.d; }
  // ---- nhân vật
  man(k) { return this.a.men[k] || this.a.cast[k]; }
  ground(x, z, y) { const g = {}; return this.a.g.foot(x, z, y ?? 1e4, g).y; }
  put(k, x, z, yaw = 0, y) { const a = this.a, m = this.man(k); if (k === a.set.nv) { if (a.on === 'xe' || a.on === 'khach' || a.tr) a.dropOut(); m.pf.stop(1); m.w.place(x, z, yaw, y); m.w.pose(.016); m.w.apply(); a.on = 'bo'; a.rig.yaw = yaw; a.rig.cut = true; a.modes(); } else if (a.men[k]) { a.friends.place(m, x, z, yaw, y); m.fr.mode = 'kich'; m.fr.yaw = yaw; } else { m.pf.stop(1); m.w.place(x, z, yaw, y); m.w.pose(.016); m.w.apply(); } }
  walk(k, x, z, o = {}) { const m = this.man(k); if (this.a.men[k]) return this.guard(this.a.friends.goTo(m, x, z, { stay: 1, ...o }).then(q => { if (m.fr.mode !== 'theo') m.fr.mode = 'dung'; return q; })); return Promise.resolve(); }
  act(k, id, o = {}) { const m = this.man(k); m.pf.play(id, { loop: 1, free: 1, ...o }); return m; }
  halt(k, fast) { this.man(k).pf.stop(fast); }
  face(k, x, z) { const m = this.man(k), y = Math.atan2(x - m.w.p.x, z - m.w.p.z); m.w.yaw = y; if (m.fr) m.fr.yaw = y; }
  free(k) { const m = this.man(k); m.pf.stop(); m.fr.mode = m.fr.theo ? 'theo' : 'dung'; m.fr.yaw = undefined; }
  follow(L, on = 1) { for (const k of L) if (k !== this.a.set.nv) { const m = this.a.men[k]; m.pf.stop(); if (m.fr.mode === 'kich') m.fr.mode = 'dung'; m.fr.yaw = undefined; this.a.friends.follow(k, on); } }
  control(k) { const a = this.a; if (a.set.nv === k) return; if (a.on === 'xe' || a.on === 'khach') a.dropOut(); a.act.stop(1); const o = a.me; a.me_(k); o.fr.mode = 'dung'; const m = a.me; m.fr.theo = 0; m.fr.mode = 'dung'; if (m.veh) a.friends.unseat(m); a.on = 'bo'; a.rig.yaw = m.w.yaw; a.rig.cut = true; a.hud.set('an'); a.modes(); }
  // người dân có tên trong cảnh: kind theo NPC ở crowd.js, mau: màu áo, quần
  async npc(k, kind, x, z, yaw, o = {}) { const m = await this.mm.person(k, kind, x, z, yaw, o); if (this.dead) { m && m.rm(); throw STOP; } if (m && !o.giu) this.clean.push(m.rm); return m; }
  // đồ vật đặt trong cảnh
  prop(id, x, y, z, ry = 0, s = 1, rx = 0) { const a = this.a, m = propOf(id, a.V.tx.noise); if (!m) return null; m.matrixAutoUpdate = true; m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.scale.setScalar(s); a.V.scene.add(m); const rm = () => m.removeFromParent(); m.userData.rm = rm; this.clean.push(rm); return m; }
  // ---- thế giới
  time(h, rate) { const e = this.a.V.env; if (h < e.hour - .02) this.S.d.ngay++; e.hour = this.a.life_.h0 = h; e.now = 1; if (rate !== undefined) e.rate = rate; this.a.V.cut = true; }
  weather(k) { this.a.V.env.setWeather(k, true); this.a.V.cut = true; }
  async load(x, z) { const a = this.a, S = a.V.stream; S.snap = true; let t = 0; const P = x === undefined ? null : new T.Vector3(x, 0, z); await this.until(dt => { t += dt; if (P) S.update(P); return t > .4 && (S.ready && !S.busy) || t > 7; }); S.snap = false; a.V.cut = true; }
  // màn đen, chạy fn, chờ cảnh nạp xong rồi sáng lại
  async black(fn, x, z) { const a = this.a; a.dark(1); await this.wait(.45); await fn(); if (x !== undefined) await this.load(x, z); else await this.wait(.15); a.dark(0); }
  car(uid) { return this.a.veh(uid); }
  parkAt(uid, x, z, yaw, o = {}) { const v = this.car(uid); if (!v) return; if (v.ai) v.ai.stop(); if (v.rider || v.pax.some(Boolean)) for (const k in this.a.men) { const m = this.a.men[k]; if (m.veh === v && m !== this.a.me) this.a.friends.unseat(m); } v.active = false; v.place(x, z, yaw); v.b.gear = v.S.kind === 'car' ? 'P' : 'D'; v.stand = 1; v.lock = 0; if (o.fuel !== undefined) v.b.fuel = o.fuel; return v; }
  // chỗ đậu bên phải đường gần (x, z) nhất
  roadside(x, z, yaw, side = 1.1) { const a = this.a, W = a.W, o = surfaceAt(W, x, z, {}); if (o.e < 0) return { x, z, yaw }; const L = [0, 0, 0, 0]; W.at(o.e, o.s, L); let dx = L[2], dz = L[3]; if (yaw !== undefined && Math.sin(yaw) * dx + Math.cos(yaw) * dz < 0) { dx = -dx; dz = -dz; } const u = W.ew[o.e] / 2 - side; return { x: L[0] - dz * u, z: L[1] + dx * u, yaw: Math.atan2(dx, dz) }; }
  // ---- thưởng, phạt
  give(id, n = 1, k = this.a.set.nv) { if (this.S.give(k, id, n)) this.a.hud.note(ITEMS[id].icon, 'Nhận: ' + ITEMS[id].ten + (n > 1 ? ' ×' + n : ''), ITEMS[id].mo); else this.a.hud.say('Túi đầy, không lấy được ' + ITEMS[id].ten); }
  has(id, k = this.a.set.nv) { return this.S.count(k, id); }
  bond(v, L = ['tienno', 'duyno', 'duccong', 'rom']) { for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) this.S.befriend(L[i], L[j], v); }
  fail(why) { this.mm.fail(why); throw STOP; }
}
export class Missions {
  constructor(app, list) { this.a = app; this.L = list; this.by = Object.fromEntries(list.map(m => [m.id, m])); this.cx = null; app.cast = app.cast || {}; app.marker = new Marker(app.V.scene); app.sys.push(this); this.tS = 0; app.ctl.from(p => { if (!p) return; }); app.ctl.from((p, L) => { if (!p || this.cx) return; const n = this.ready(); for (const m of n) { const d = this.at(m); if (d && hyp(p.x - d.x, p.z - d.z) < 3.2) L.push({ ic: 'nhiemvu', ten: 'Bắt đầu nhiệm vụ', phu: m.ten, uu: 10, fn: () => this.start(m.id) }); } }); }
  get st() { return this.a.S.d.truyen; }
  at(m) { return typeof m.dau === 'function' ? m.dau(this.a) : m.dau; }
  done(id) { return !!this.st.xong[id]; }
  status(m) { if (this.cx && this.cx.M === m) return 'dang'; if (this.done(m.id)) return 'xong'; return this.open(m) ? 'mo' : 'khoa'; }
  open(m) { const c = m.can; if (this.a.S.free && m.phu === undefined) return false; return !c || (Array.isArray(c) ? c.every(i => this.done(i)) : !!c(this.a.S, this)); }
  ready() { if (this.a.S.free) return []; return this.L.filter(m => !this.done(m.id) && this.open(m)); }
  next() { return this.ready().find(m => m.so) || null; }
  // dựng một người dân có tên. o.con(): trả về false nếu không còn cần nữa (đang tải mẫu thì bỏ)
  async person(k, kind, x, z, yaw, o = {}) { const a = this.a, V = a.V, M = await V.assets.model('characters/npc_' + kind, { pri: 2 }); if (!M || o.con && !o.con()) return null; const L = NPC[kind], look = { ...L, mau: { ...L.mau } }; for (const i of [L.ao, 2]) if (look.mau[i]) look.mau[i] = [i === 2 ? o.quan || '#3a3f4a' : o.ao || '#b9c4c9', ...look.mau[i].slice(1)]; const sk = await V.assets.texture('textures/characters/npc_a_512', { aniso: 4, wrap: T.ClampToEdgeWrapping, pri: 3 }); if (o.con && !o.con()) return null; if (a.cast[k]) a.cast[k].rm(); const c = new Actor(M, V.tx.noise, look).skin(sk), w = new Walker(c, a.g), m = { id: k, a: c, w, veh: null, npc: 1 }; m.pf = new Performer(a, m); V.scene.add(c.root); a.cast[k] = m; a.talk.name(k, o.ten || k, o.mauten || '#e7dcc4'); w.place(x, z, yaw, o.y); w.pose(.016); w.apply(); m.rm = () => { m.pf.clear(); c.root.removeFromParent(); c.dispose(); if (a.cast[k] === m) delete a.cast[k]; }; return m; }
  // bắt đầu hoặc chơi tiếp từ bước k; o.lai: chơi lại nhiệm vụ đã xong
  async start(id, k = 0, o = {}) {
    const M = this.by[id], a = this.a, st = this.st; if (!M) return; if (this.cx) this.leave(1); if (a.closeTop) while (a.sheet) a.sheet.close(); a.act.stop(1); const v = o.v || {}, cx = this.cx = new Ctx(this, M, v); st.cur = { id, buoc: k, v, lai: o.lai ? 1 : 0 }; st.tam = 0; a.S.touch(); this.banner(M, k); if (M.dk && a.set.nv !== M.dk && !M.tuychon) { a.dark(1); await new Promise(r => setTimeout(r, 380)); if (this.cx !== cx) return; cx.control(M.dk); a.dark(0); }
    try { for (let i = k; i < M.buoc.length; i++) { const B = M.buoc[i]; if (i === k && B.dat && (k > 0 || o.dat)) await B.dat(cx); if (cx.dead) return; if (B.cp || i === k) { st.cur.buoc = i; this.checkpoint(i > k); } this.step = i; await B.chay(cx); if (cx.dead) return; a.act.stop(); } this.finish(cx, o); } catch (e) { if (e !== STOP) { console.error('nhiệm vụ', id, e); a.V.assets.fail('nhiệm vụ/' + id, e); if (!cx.dead) this.fail('Có lỗi trong nhiệm vụ. Thử lại từ mốc gần nhất'); } }
  }
  // tên chương và tên nhiệm vụ, nằm trên cả màn đen lẫn cảnh phim
  banner(M, k) { const C = this.a.story && this.a.story.chuong[M.chuong], b = el('div', { id: 'tennv' }, el('small', { textContent: M.so ? (C ? 'Chương ' + M.chuong + ' · ' + C : '') : 'Nhiệm vụ phụ' }), el('b', { textContent: M.ten }), el('span', { textContent: (M.so ? 'Nhiệm vụ ' + String(M.so).padStart(2, '0') : '') + (k > 0 ? ' · ' + M.buoc[k].ten : '') })); const o = document.getElementById('tennv'); if (o) o.remove(); document.body.append(b); requestAnimationFrame(() => b.classList.add('co')); setTimeout(() => { b.classList.remove('co'); setTimeout(() => b.remove(), 700); }, 3800); }
  checkpoint(show) { this.a.S.save(); if (show) this.a.hud.note('luu', 'Đã lưu tiến độ', 'Nhiệm vụ: ' + this.cx.M.ten, 2200); }
  finish(cx, o) {
    const a = this.a, S = a.S, M = cx.M, st = this.st, first = !st.xong[M.id], T_ = M.thuong || {}, R = []; st.xong[M.id] = { ngay: S.d.ngay, lan: (st.xong[M.id] ? st.xong[M.id].lan : 0) + 1 }; st.cur = null; cx.kill(); this.cx = null; for (const k in a.men) { const m = a.men[k]; if (m.fr.mode === 'kich') m.fr.mode = m.fr.theo ? 'theo' : 'dung'; }
    if (first) { if (T_.tien) { S.money(a.set.nv, T_.tien, 'Thưởng: ' + M.ten); R.push(['tien', '+' + vnd(T_.tien)]); } for (const [id, n] of T_.do || []) { S.give(a.set.nv, id, n); R.push([ITEMS[id].icon, ITEMS[id].ten]); } for (const u of T_.mo || []) { S.unlock(u); const q = TENMO[u] || ['sao', u]; R.push([q[0], 'Mở khóa: ' + q[1]]); } if (T_.ban) { S.group(T_.ban); R.push(['nhom', 'Tình bạn cả nhóm +' + T_.ban]); } for (const n in T_.xp || {}) S.xp(a.set.nv, n, T_.xp[n]); if (T_.danh) S.d.danh = Math.min(100, S.d.danh + T_.danh); }
    S.save(); this.card(M, R, o.lai); if (a.phone) a.phone.after(M.id); if (M.sau) M.sau(a); if (M.lien && first) { setTimeout(() => { if (a.S === S && !this.cx && !this.st.cur && a.mode === 'choi' && !this.done(M.lien)) this.start(M.lien, 0, { dat: 0 }); }, 5600); return; } const n = this.next(); if (n) setTimeout(() => { if (!this.cx && a.mode === 'choi' && n === this.next()) a.hud.note('nhiemvu', 'Nhiệm vụ tiếp theo', n.ten, 6000, () => this.track(n.id)); }, 6500);
  }
  // thẻ kết quả
  card(M, R, lai) { const c = el('div', { id: 'thexong' }, el('small', { textContent: lai ? 'Chơi lại xong' : 'Hoàn thành nhiệm vụ' + (M.so ? ' ' + String(M.so).padStart(2, '0') : '') }), el('b', { textContent: M.ten }), ...R.map(([i, t]) => el('span', {}, icon(i), t))); document.body.append(c); requestAnimationFrame(() => c.classList.add('hien')); this.a.au.tone(523, .2, .06, 'triangle'); this.a.au.tone(659, .2, .06, 'triangle', 659, .13); this.a.au.tone(784, .4, .07, 'triangle', 784, .26); setTimeout(() => { c.classList.remove('hien'); setTimeout(() => c.remove(), 500); }, 5200); }
  // rời nhiệm vụ nhưng giữ mốc để chơi tiếp sau (tạm dừng cốt truyện để khám phá tự do)
  leave(quiet) { const cx = this.cx; if (!cx) return; cx.kill(); this.cx = null; this.st.tam = 1; for (const k in this.a.men) { const m = this.a.men[k]; if (m.fr.mode === 'kich') { m.pf.stop(); m.fr.mode = 'dung'; } } this.a.S.save(); if (!quiet) this.a.hud.note('nhiemvu', 'Đã tạm dừng cốt truyện', 'Mở Nhiệm vụ trong điện thoại để chơi tiếp từ mốc gần nhất', 5000); }
  resume() { const c = this.st.cur; if (c) return this.start(c.id, c.buoc, { v: c.v || {}, lai: c.lai, dat: 1 }); }
  replay(id) { this.start(id, 0, { lai: 1, dat: 1 }); }
  fail(why) { const cx = this.cx, a = this.a; if (!cx || cx.dead) return; const c = this.st.cur; cx.kill(); this.cx = null; this.st.tam = 1; a.menu.panel('that', 'Nhiệm vụ thất bại', el('p', { style: 'font-size:16px', textContent: why }), el('button', { className: 'to', type: 'button', textContent: 'Thử lại từ mốc gần nhất', onclick: () => { a.menu.close('that'); this.start(c.id, c.buoc, { v: c.v || {}, lai: c.lai, dat: 1 }); } }), el('button', { className: 'phu', type: 'button', textContent: 'Để sau, đi dạo đã', onclick: () => a.menu.close('that') })); }
  track(id) { const m = this.by[id], d = m && this.at(m); if (d) { this.a.gps.set(d.x, d.z, d.ten || m.ten); this.a.hud.say('Đã đánh dấu đường tới: ' + m.ten); } }
  // báo sự kiện trong game cho nhiệm vụ đang chạy: chụp ảnh, mua đồ, biểu diễn...
  event(n, d) { const cx = this.cx; if (cx && cx.on && cx.on[n]) cx.on[n](d); }
  update(dt) { const a = this.a; a.marker.update(a.time, a.V.cam); for (const k in a.cast) { const m = a.cast[k], d = m.w.p.distanceTo(a.V.cam.position); m.a.root.visible = d < 120 && (a.film || hyp(m.w.p.x - a.V.cam.position.x, m.w.p.z - a.V.cam.position.z) > .62); if (d > 120) continue; m.a.setLod(d < 7 ? 0 : d < 24 ? 1 : 2); if (m.dau) continue; if (!m.pf.body(dt)) { const P = a.gps.pos(), l = hyp(P.x - m.w.p.x, P.z - m.w.p.z); m.w.look = damp(m.w.look || 0, l < 6 ? Math.max(-1, Math.min(1, Math.atan2(Math.sin(Math.atan2(P.x - m.w.p.x, P.z - m.w.p.z) - m.w.yaw), Math.cos(Math.atan2(P.x - m.w.p.x, P.z - m.w.p.z) - m.w.yaw)))) : 0, 3, dt); m.w.t += dt; m.w.pose(dt); m.pf.over(dt); } m.w.apply(); }
    if (this.cx) this.cx.tick(dt); else if (a.mode === 'choi' && !a.S.free && (this.tS -= dt) < 0) { this.tS = .5; const p = a.gps.pos(); let b = null, bd = 60; for (const m of this.ready()) { const d = this.at(m); if (d && hyp(p.x - d.x, p.z - d.z) < bd) { bd = hyp(p.x - d.x, p.z - d.z); b = d; } } if (b) a.marker.show(b.x, a.g.foot(b.x, b.z, 1e4, {}).y, b.z, 1.3, '#ffd24a'); else a.marker.hide(); } }
  marks(L) { if (this.a.S.free) return; const cx = this.cx; if (cx) return; for (const m of this.ready()) { const d = this.at(m); if (d) L.push({ x: d.x, z: d.z, c: MAU[m.chu] || '#f3c969', ic: m.chu || '?', big: 1 }); } }
}
export const MAU = { T: '#e5484d', D: '#3b82f6', C: '#22a06b', R: '#eab308', '?': '#a855f7', $: '#4ade80', '⭐': '#fb923c' };
