// Hội thoại và cảnh phim: khung thoại có tên người nói, chữ chạy, lựa chọn; phụ đề khi vừa đi vừa nói; dải đen, máy quay theo cảnh, nút Bỏ qua.
// Thời gian tính theo vòng lặp của game (tick) nên tạm dừng game thì hội thoại cũng đứng lại.
import { T } from '../gfx/shader.js';
import { el, icon } from './dom.js';
import { LOOK } from '../actors/looks.js';
import { clamp, wrapA } from '../core/util.js';
const V = T.Vector3, A0 = new V(), A1 = new V(), sm = t => t * t * (3 - 2 * t);
export const NGUOI = { ...Object.fromEntries(Object.entries(LOOK).map(([k, c]) => [k, [c.ten, c.mauDaiDien]])), ban: ['Bạn', '#f3c969'], he: ['Hệ thống', '#cfd6da'] };
export class Talk {
  constructor(app) {
    this.a = app; this.q = []; this.S = []; app.sys.push(this); this.box = el('div', { id: 'noichuyen', className: 'noichuyen', hidden: true }, this.ten = el('b'), this.chu = el('p'), this.ch = el('div', { className: 'chonloi' }), this.go = el('span', { className: 'tiep' }, icon('toi'))); this.bar = el('div', { id: 'dai', hidden: true }, el('i'), el('i')); this.sk = el('button', { id: 'boqua', type: 'button', hidden: true, onclick: () => this.skip() }, 'Bỏ qua', icon('toi')); document.body.append(this.bar, this.box, this.sk); const nx = e => { if (e.target.closest('button')) return; this.next(); }; this.box.addEventListener('click', nx); this.bar.addEventListener('click', nx); addEventListener('keydown', e => { if (!this.on) return; if (['Enter', 'Space', 'KeyE'].includes(e.code)) { e.preventDefault(); this.next(); } if (/^Digit[1-6]$/.test(e.code) && this.cho) { const b = this.ch.children[+e.code[5] - 1]; b && b.click(); } });
  }
  get on() { return !this.box.hidden; }
  name(k, ten, mau) { NGUOI[k] = [ten, mau]; }
  who(k) { const n = NGUOI[k]; return n || [k, '#e7dcc4']; }
  // một câu thoại, chờ người chơi bấm (hoặc tự qua sau khi đọc xong)
  say(k, t, o = {}) { if (this.fast) return Promise.resolve(); const [n, c] = this.who(k); this.box.hidden = false; this.box.style.setProperty('--c', c); this.ten.textContent = o.ten || n; this.full = t; this.n = 0; this.t = 0; this.chu.textContent = ''; this.ch.replaceChildren(); this.go.hidden = false; this.auto = o.auto ?? this.film ? 1.1 + t.length * .055 : 0; this.sayer = k; this.a.speaker(k, t.length * .05 + .4); if (this.film && this.film.auto) this.film.frame(k); return new Promise(r => { this.res = r; }); }
  next() { if (!this.on || this.cho) return; if (this.n < this.full.length) { this.n = this.full.length; this.chu.textContent = this.full; return; } this.done(); }
  done() { const r = this.res; this.res = null; if (r) { this.box.hidden = true; const m = this.a.men[this.sayer] || this.a.cast[this.sayer]; if (m && m.pf.id === 'noi_chuyen') m.pf.stop(); r(); } }
  // lựa chọn: L là chuỗi hoặc {t, phu, khoa}. Trả về số thứ tự. Bỏ qua phim vẫn phải tự chọn
  choose(k, t, L) { this.fast = 0; const [n, c] = this.who(k); this.box.hidden = false; this.box.style.setProperty('--c', c); this.ten.textContent = n; this.full = t; this.n = t.length; this.chu.textContent = t; this.go.hidden = true; this.cho = 1; this.auto = 0; return new Promise(r => { this.ch.replaceChildren(...L.map((o, i) => el('button', { type: 'button', disabled: !!o.khoa, onclick: () => { this.cho = 0; this.box.hidden = true; r(i); } }, o.t || o, o.phu || o.khoa ? el('small', { textContent: o.khoa || o.phu }) : null))); }); }
  // phụ đề không chặn điều khiển; xếp hàng
  sub(k, t) { if (this.fast) return Promise.resolve(); return new Promise(r => { this.S.push([k, t, r]); }); }
  hush() { for (const s of this.S) s[2](); this.S.length = 0; if (this.cur) { this.cur[2](); this.cur = null; } this.a.hud.$.phu.hidden = true; }
  // tin nhắn nhóm hiện lên như trên màn hình khóa điện thoại; toi: người chơi là ai để tin của mình nằm bên phải
  async tin(k, t, o = {}) { if (!this.nh) { this.nh = el('div', { id: 'tinnhom', hidden: true }, el('header', {}, icon('nhom'), el('b', { textContent: '4 THẰNG PHỐ NÚI' }), el('small', { textContent: 'nhóm chat' })), this.nl = el('div')); document.body.append(this.nh); } if (this.nh.hidden) { this.nl.replaceChildren(); this.nh.hidden = false; requestAnimationFrame(() => this.nh.classList.add('co')); } const [n, c] = this.who(k), me = k === this.a.set.nv, e = el('p', { className: me ? 'toi' : '', style: '--c:' + c }, me ? null : el('b', { textContent: n }), t); this.nl.append(e); while (this.nl.children.length > 5) this.nl.firstChild.remove(); { const T_ = this.a.phone.T; (T_.nhom ||= []).push([k, t, this.a.V.env.hour]); this.a.phone.trim('nhom'); } if (!this.fast) { this.a.au.tone(me ? 700 : 940, .07, .045, 'sine'); this.a.au.tone(me ? 880 : 1250, .09, .04, 'sine', undefined, .08); } const s = o.s ?? .9 + t.length * .045; if (this.fast) return; if (this.film) await this.film.wait(s); else await new Promise(r => { this.tw = { t: s, r }; }); }
  tinAn() { if (this.nh) { this.nh.classList.remove('co'); setTimeout(() => { if (!this.nh.classList.contains('co')) this.nh.hidden = true; }, 350); } if (this.tw) { const w = this.tw; this.tw = null; w.r(); } }
  skip() { if (!this.film) return; this.fast = 1; if (!this.cho) this.done(); this.hush(); this.film.hurry(); }
  close() { this.tinAn(); this.box.hidden = true; this.cho = 0; if (this.res) this.done(); }
  update(dt) {
    if (this.film) this.film.update(dt); if (this.tw && (this.tw.t -= dt) <= 0) { const w = this.tw; this.tw = null; w.r(); }
    if (this.on && !this.cho && this.full !== undefined) { if (this.n < this.full.length) { this.n = Math.min(this.full.length, this.n + dt * 46); this.chu.textContent = this.full.slice(0, Math.floor(this.n)); } else if (this.auto) { this.t += dt; if (this.t > this.auto) this.done(); } }
    const P = this.a.hud.$.phu; if (!this.cur && this.S.length && !this.on) { const s = this.cur = this.S.shift(), [n, c] = this.who(s[0]); P.style.setProperty('--c', c); P.replaceChildren(el('b', { textContent: n + ': ' }), s[1]); P.hidden = false; this.sT = 1.0 + s[1].length * .058; this.a.speaker(s[0], this.sT - .3); } if (this.cur) { if (this.on) P.hidden = true; else P.hidden = false; this.sT -= dt; if (this.sT <= 0) { const s = this.cur; this.cur = null; P.hidden = true; s[2](); } }
  }
}
// Cảnh phim. Khung quy chiếu f = {x, y, z, yaw}: trục x sang trái, y lên, z ra trước. Một góc máy: { p: [x, y, z], l: [x, y, z], fov }
export class Film {
  constructor(app, o = {}) { this.a = app; this.f = o.f || { x: 0, y: 0, z: 0, yaw: 0 }; this.auto = o.auto ?? 1; this.t = 0; this.T = 0; this.A = this.B = null; this.W = []; this.fast = 0; app.film = this; app.talk.film = this; app.talk.bar.hidden = false; app.talk.sk.hidden = o.skip === 0; app.hud.show(false); app.ctl.auto(0); requestAnimationFrame(() => app.talk.bar.classList.add('co')); }
  to(p, f = this.f, out = new V()) { const c = Math.cos(f.yaw), s = Math.sin(f.yaw); return out.set(f.x + p[0] * c + p[2] * s, f.y + p[1], f.z - p[0] * s + p[2] * c); }
  mk(q, f) { return { p: this.to(q.p, f), l: this.to(q.l, f), fov: q.fov || 40 }; }
  // đặt góc máy a, hoặc chuyển từ a sang b trong T giây. f: khung quy chiếu khác nếu cần
  shot(a, b, T_ = 0, f = this.f) { this.A = this.mk(a, f); this.B = b ? this.mk(b, f) : null; this.t = 0; this.T = T_; this.man = 1; this.a.V.cut = true; return this; }
  // góc máy cận người đang nói: đứng chếch trước mặt, tránh tường
  frame(k) { const m = this.a.men[k] || this.a.cast && this.a.cast[k]; if (!m || this.hold) return; const r = m.a.root; r.updateMatrixWorld(); const h = m.a.rig.p[m.a.rig.i.dau], H = A0.copy(h).applyMatrix4(r.matrixWorld), y = (m.veh ? m.veh.b.yaw : m.w.yaw), n = this.fn = (this.fn || 0) + 1; let best = null, bs = -9; for (const [an, d] of [[.42, 1.35], [-.42, 1.35], [.75, 1.6], [-.75, 1.6], [.15, 1.9], [1.2, 1.7], [-1.2, 1.7]]) { const x = H.x + Math.sin(y + an) * d, z = H.z + Math.cos(y + an) * d, blk = this.a.g.solids(x, z, 2).some(o => (o.y1 === undefined || o.y1 > H.y - .3 && o.y0 < H.y) && (o.r !== undefined ? Math.hypot(o.x - x, o.z - z) < o.r + .2 : Math.abs((x - o.x) * o.c + (z - o.z) * o.s) < o.w + .15 && Math.abs(-(x - o.x) * o.s + (z - o.z) * o.c) < o.d + .15)); let s = blk ? -5 : 0; for (const q in this.a.men) { const u = this.a.men[q]; if (u !== m && Math.hypot(u.w.p.x - x, u.w.p.z - z) < .55) s -= 3; } s -= d * .1 + ((n & 1) === (an > 0 ? 0 : 1) ? .06 : 0); if (s > bs) { bs = s; best = [x, z, d, an]; } } const [x, z, d, an] = best, sd = an > 0 ? -1 : 1; this.A = { p: new V(x, H.y + .04, z), l: new V(H.x + Math.cos(y) * sd * .10, H.y + .015, H.z - Math.sin(y) * sd * .10), fov: d > 1.5 ? 36 : 32 }; this.B = { p: new V(x, H.y + .05, z).lerp(H, .06), l: this.A.l.clone(), fov: this.A.fov }; this.t = 0; this.T = 7; this.a.V.cut = true; }
  cam(dt, c) { if (!this.A) return; this.t += dt; const k = this.B && this.T ? sm(clamp(this.t / this.T, 0, 1)) : 0; A0.copy(this.A.p); A1.copy(this.A.l); let f = this.A.fov; if (this.B) { A0.lerp(this.B.p, k); A1.lerp(this.B.l, k); f += (this.B.fov - f) * k; } const g = this.a.W.H(A0.x, A0.z) + .12; if (A0.y < g && !(this.a.W.inside && this.a.W.inside.in(A0.x, A0.z, A0.y))) A0.y = g; c.position.copy(A0); c.up.set(0, 1, 0); c.lookAt(A1); const w = innerWidth < innerHeight ? 1.32 : 1; if (Math.abs(c.fov - f * w) > .01) { c.fov = f * w; c.updateProjectionMatrix(); } }
  // chờ s giây trong cảnh; bấm Bỏ qua thì qua ngay
  wait(s) { if (this.fast) return Promise.resolve(); return new Promise(r => this.W.push({ t: s, r })); }
  update(dt) { for (let i = this.W.length - 1; i >= 0; i--) { const w = this.W[i]; w.t -= dt; if (w.t <= 0) { this.W.splice(i, 1); w.r(); } } }
  hurry() { this.fast = 1; for (const w of this.W.splice(0)) w.r(); }
  end() { const a = this.a; this.hurry(); if (a.film !== this) return; a.film = null; a.talk.film = null; a.talk.fast = 0; a.talk.close(); a.talk.sk.hidden = true; a.talk.bar.classList.remove('co'); setTimeout(() => { if (!a.film) a.talk.bar.hidden = true; }, 400); a.hud.show(a.mode === 'choi'); a.rig.cut = true; a.V.cut = true; a.modes(); }
}
void wrapA;
