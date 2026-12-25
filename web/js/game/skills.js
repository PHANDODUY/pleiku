// Kỹ năng chủ động của bốn nhân vật (nút kỹ năng, phím G): mỗi người một kiểu, có thời gian tác dụng, hồi chiêu, màu và tiếng riêng.
// Kỹ năng bị động tăng theo mức 1..100 ở state.js; thu() gom các hệ số đó cho những phần khác dùng.
import { T } from '../gfx/shader.js';
import { el, icon } from '../ui/dom.js';
import { clamp, damp, hyp, fmtDist } from '../core/util.js';
export const SK = {
  tienno: { ten: 'FOCUS', phu: 'Phản xạ phố núi', t: 8, hoi: 45, mau: '#ff4d4d', mo: 'Thời gian chậm lại, lái vững, ngắm chuẩn' },
  duyno: { ten: 'ROAD MASTER', phu: 'Tay lái đường đèo', t: 12, hoi: 50, mau: '#4b93ff', mo: 'Bám đường, ít trượt, drift dễ điều khiển' },
  duccong: { ten: 'BUSINESS VISION', phu: 'Ông trùm kinh doanh', t: 20, hoi: 60, mau: '#2fd08a', mo: 'Thấy chỗ kiếm tiền, đồ có giá, mua được giá tốt' },
  rom: { ten: 'EXPLORER', phu: 'Thổ địa Pleiku', t: 15, hoi: 45, mau: '#ffd23a', mo: 'Chạy khỏe, leo giỏi, thấy chỗ bí mật và đồ giấu' },
};
const P = new T.Vector3();
export class Skills {
  constructor(app) {
    this.a = app; this.q = {}; for (const k in SK) this.q[k] = { on: 0, cd: 0 }; app.sys.push(this); app.in.ev.on('skill', () => { if (app.mode === 'choi' && !app.menu.open && !app.busy()) this.use(); }); this.lop = el('div', { id: 'lopkn', hidden: true }); this.the = el('div', { id: 'thekn' }); document.body.append(this.lop, this.the); this.L = []; this.tT = 0;
  }
  get k() { return this.a.set.nv; } get on() { return this.q[this.k].on > 0; }
  is(k) { return this.q[k].on > 0 && this.k === k; }
  get focus() { return this.is('tienno'); }
  name(k) { return SK[k].ten; } note(k) { return SK[k].phu; }
  why() { const q = this.q[this.k]; return q.on > 0 ? 'Đang dùng' : q.cd > 0 ? 'Hồi chiêu ' + Math.ceil(q.cd) + ' giây' : null; }
  use() {
    const a = this.a, k = this.k, q = this.q[k], S = SK[k]; if (q.on > 0) return; if (q.cd > 0) return a.hud.say(S.ten + ' còn ' + Math.ceil(q.cd) + ' giây nữa mới dùng lại được'); q.on = S.t; q.cd = S.t + S.hoi; a.hud.say(S.ten + ' · ' + S.phu, 1800); this.lop.style.setProperty('--ck', S.mau); this.lop.hidden = false; void this.lop.offsetWidth; this.lop.classList.add('co'); const A = a.au; if (k === 'tienno') { A.tone(420, .9, .10, 'sine', 70); A.hiss(.7, .10, 500, .7, 'lowpass'); } else if (k === 'duyno') { A.tone(110, .6, .10, 'sawtooth', 340); A.hiss(.5, .08, 1600, .8); } else if (k === 'duccong') { A.tone(880, .16, .06, 'triangle', 880); A.tone(1320, .28, .06, 'triangle', 1320, .12); } else { A.tone(520, .2, .06, 'triangle', 660); A.tone(780, .34, .06, 'triangle', 990, .16); } this.tT = 0; a.missions.event('kynang', k); a.S.xp(k, { tienno: 'lanhdao', duyno: 'moto', duccong: 'taisan', rom: 'khampha' }[k], 6);
  }
  // lái xe: 0..1, cộng với mức kỹ năng lái
  boost() { const a = this.a, bike = a.cur.S.kind === 'bike', l = a.S.level(this.k, bike ? 'moto' : 'lai').l; return Math.min(1, (this.is('duyno') ? 1 : this.focus ? .7 : 0) + l * .0028); }
  // hệ số giá khi mua, thưởng khi làm việc
  deal() { return this.is('duccong') ? .85 : 1; }
  work() { return (this.is('duccong') ? 1.2 : 1) * (1 + this.a.S.level(this.k, 'kiemtien').l * .003); }
  // điểm nổi trên màn hình: {x, y, z, ic, t, c, d}
  scan() {
    const a = this.a, p = a.gps.pos(), L = [], add = (x, z, ic, t, c, max, y, u = 0) => { const d = hyp(x - p.x, z - p.z); if (d < max) L.push({ x, z, y: y ?? a.W.H(x, z) + 2.4, ic, t, c, d, u: d - u }); }; if (this.is('duccong')) { for (const w of a.W.poi) { if (w.shop || w.nhaban || w.tien || w.viec || w.gara) add(w.x, w.z, w.tien ? 'tien' : w.nhaban ? 'nha' : w.viec ? 'viec' : w.ic || 'cuahang', w.ten, '#2fd08a', 650); } if (a.jobs) for (const j of a.jobs.near(900)) add(j.x, j.z, j.ic || 'viec', j.ten, '#7ef0b8', 900, undefined, 120); if (a.secret) for (const s of a.secret.items(140, 60000)) add(s.x, s.z, 'sao', s.ten, '#ffe27a', 140, s.y + .7, 200); }
    if (this.is('rom')) { if (a.secret) { for (const s of a.secret.items(170, 0)) add(s.x, s.z, 'sao', s.ten, '#ffd23a', 170, s.y + .7, 200); for (const s of a.secret.places(2600)) add(s.x, s.z, 'bando', s.biet ? s.ten : 'Chỗ bí mật', '#ffb13a', 2600, undefined, 400); } }
    L.sort((x, y) => x.u - y.u); this.L = L.slice(0, 9);
  }
  tags() {
    const a = this.a, c = a.V.cam, w = innerWidth, h = innerHeight, B = this.the, L = this.L; while (B.children.length < L.length) B.append(el('div', { className: 'th' }, el('span', { className: 'ic' }), el('b'), el('small', { className: 'so' }))); for (let i = 0; i < B.children.length; i++) { const e = B.children[i], q = L[i]; if (!q) { e.hidden = true; continue; } P.set(q.x, q.y, q.z).project(c); if (P.z > 1 || Math.abs(P.x) > 1.02 || Math.abs(P.y) > 1.02) { e.hidden = true; continue; } e.hidden = false; const key = q.ic + q.t + Math.round(q.d / 5); if (e.k !== key) { e.k = key; e.style.setProperty('--ct', q.c); e.children[0].replaceChildren(icon(q.ic)); e.children[1].textContent = q.t; e.children[2].textContent = fmtDist(q.d); } e.style.transform = `translate(${((P.x * .5 + .5) * w).toFixed(1)}px,${((-P.y * .5 + .5) * h).toFixed(1)}px) translate(-50%,-100%)`; }
  }
  update(dt, inp, wt) {
    void dt; void inp; const a = this.a, k = this.k, H = a.hud; for (const n in this.q) { const q = this.q[n]; if (q.cd > 0) q.cd = Math.max(0, q.cd - wt); if (q.on > 0) { q.on -= wt; if (q.on <= 0 || n !== k && n !== 'duccong') { q.on = 0; if (n === k) a.au.tone(330, .25, .05, 'sine', 180); } } } if (a.mode !== 'choi') { this.lop.hidden = true; this.the.hidden = true; return; } const S = SK[k], q = this.q[k], on = q.on > 0; if (this.kF !== k) { this.kF = k; H.face('kynang', 'kn_' + k, ''); H.$.kynang.style.setProperty('--kn', S.mau); } H.cool('kynang', on ? q.on / S.t : 1 - q.cd / S.hoi, on ? q.on : q.cd, on);
    a.slow = this.focus && !a.film ? .42 : 0; const w = a.me.w; w.boost = damp(w.boost || 0, this.is('rom') ? 1 : 0, 6, wt); w.leo = this.is('rom') ? 1 : 0; a.rig.kn = damp(a.rig.kn || 0, this.focus ? 1 : 0, 5, wt); if (!on && this.was) { this.lop.classList.remove('co'); setTimeout(() => { if (!this.on) this.lop.hidden = true; }, 420); } this.was = on; this.the.hidden = !(this.is('duccong') || this.is('rom')) || !!a.film || a.busy(); if (!this.the.hidden) { if ((this.tT -= wt) < 0) { this.tT = .5; this.scan(); } this.tags(); } void clamp;
  }
}
