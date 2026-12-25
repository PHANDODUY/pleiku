// Vòng hành động, bốn mục ghim, nút phụ khi đang làm động tác, tiếng và hạt hiệu ứng của động tác.
import { T } from '../gfx/shader.js';
import { EM, NHOM } from '../actors/emotes.js';
import { ITEMS } from './items.js';
const V = new T.Vector3(), M = new T.Matrix4();
// kỹ năng riêng của từng người, hiện ở nhóm 8
const DB = { tienno: ['chi_duong', 'dan_pho'], duyno: ['rua_xe', 'dua_xe'], duccong: ['goi_dien', 'xem_dong_ho'], rom: ['chup_anh', 'cau_ca'] };
export class Actions {
  constructor(app) {
    this.a = app; const a = app, E = a.in.ev, ok = f => (...x) => { if (a.mode === 'choi' && !a.menu.open && (!a.busy() || a.wheel.on)) f(...x); };
    E.on('wheel', ok((on, p, e) => on ? this.open(p, e) : a.wheel.release())); E.on('emotes', ok((on, p, e) => on ? this.open(p, e, 1) : a.wheel.release())); E.on('wheelmove', (x, y) => a.wheel.on && !a.wheel.sticky && a.wheel.move(x, y)); E.on('stop', ok(() => a.act.stop()));
    for (const k of ['x1', 'x2', 'x3', 'x4']) E.on(k, ok(() => { const x = this.X && this.X[+k[1] - 1]; if (x) { x.fn(); this.keyX = null; } }));
  }
  item(id) { const e = EM[id], a = this.a, why = a.act.can(e); return { id, ic: e.ic, ten: e.ten, khoa: why && !/ghế|xe|tường/.test(why) ? why : null }; }
  list(g) { return Object.values(EM).filter(e => e.nhom === g && (!e.lon || this.a.set.lon)).map(e => this.item(e.id)); }
  data() { const a = this.a, k = a.set.nv, G = NHOM.map(([ic, ten], i) => ({ ic, ten, muc: i < 7 ? this.list(i) : [{ id: 'kn', ic: 'kn_' + k, ten: a.kn ? a.kn.name(k) : 'Kỹ năng', phu: a.kn ? a.kn.note(k) : '', khoa: a.kn ? a.kn.why() : 'Chưa mở' }, ...DB[k].map(x => this.item(x))] })); return { ten: 'Hành động', nhom: G }; }
  // quick: vòng nhỏ một tầng gồm bốn mục ghim và vài biểu cảm hay dùng
  open(p, e, quick) {
    const a = this.a, S = a.S.who(a.set.nv), r = e ? e.getBoundingClientRect() : null, x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : innerHeight / 2, pins = S.ghim; let data; if (quick) { const L = [...new Set([...pins, 'vay_tay', 'cuoi_lon', 'khoanh_tay', 'nhay_vui', 'tao_dang', 'ngoi_bet', 'selfie', 'uong_nuoc'])].slice(0, 9).filter(q => EM[q]); data = { ten: 'Nhanh', muc: L.map(q => this.item(q)) }; } else data = this.data();
    a.wheel.open({ data, pins, x, y, hold: !!p, onPick: id => this.run(id), onLock: c => a.hud.say(c.khoa, 2200), onPin: id => { const i = pins.indexOf(id); if (i >= 0) pins.splice(i, 1); else { if (pins.length >= 4) pins.shift(); pins.push(id); } a.S.touch(); a.S.save(); } });
  }
  run(id) { const a = this.a; if (id === 'kn') return a.kn && a.kn.use(); const c = a.act.cur; if (c && c.e.than && c.ph !== 'ra' && id !== c.e.id && c.seat && ['uong_cf', 'uong_nuoc', 'an_banh_mi', 'bam_dt', 'goi_dien'].includes(id)) a.act.stop(1); a.act.play(id); }
  // các nút phụ theo động tác đang làm
  extras() {
    const a = this.a, c = a.act.cur, H = a.hud; if (!c || !a.act.lock) { if (this.X) { this.X = null; this.keyX = null; } return; } const id = c.e.id, L = []; if (c.e.cam) { L.push({ ic: 'chupanh', ten: 'Điện ảnh', on: a.cine, fn: () => { a.cine = a.cine ? 0 : 1; } }); L.push({ ic: 'nhac', ten: 'Nhạc', fn: () => a.music && a.music.panel() }); L.push({ ic: 'moiban', ten: 'Rủ bạn', fn: () => a.friends && a.friends.gatherAround() }); } else if (id === 'cau_ca') { L.push({ ic: 'cauca', ten: 'Ném câu', fn: () => a.fishing && a.fishing.cast() }, { ic: 'len', ten: 'Giật', fn: () => a.fishing && a.fishing.pull() }); } else if (id === 'ngoi_ghe' || id === 'vat_chan') { L.push({ ic: 'ngoi', ten: id === 'vat_chan' ? 'Bỏ chân' : 'Vắt chân', fn: () => this.swap(id === 'vat_chan' ? 'ngoi_ghe' : 'vat_chan') }); if (a.S.count(a.set.nv, 'guitar')) L.push({ ic: 'guitar', ten: 'Đánh đàn', fn: () => this.swap('dan_ngoi') }); } else if (id === 'ngoi_bet' && a.S.count(a.set.nv, 'guitar')) L.push({ ic: 'guitar', ten: 'Đánh đàn', fn: () => this.swap('dan_ngoi') });
    const key = id + L.map(x => x.ten + x.on).join(); if (key === this.keyX) return; this.keyX = key; this.X = L; for (let i = 0; i < 4; i++) { const x = L[i], k = 'x' + (i + 1); H.vis(k, !!x); if (x) { H.face(k, x.ic, x.ten); H.on_(k, x.on); } }
  }
  swap(id) { const a = this.a, c = a.act.cur, o = { seat: c && c.seat, h: c && c.o.h, ban: c && c.o.ban, giu: 0 }; if (c && c.seat) { c.o.giu = 1; } a.act.pf.stop(1); a.act.play(id, o); }
  update() { this.extras(); const a = this.a; if (!a.act.cur) a.cine = 0; }
}
// tiếng và hạt theo sự kiện của động tác; m là người đang làm
export function emoteFx(app, m, n, c) {
  const r = m.a.rig, root = m.a.root, au = app.au, fx = app.fx; root.updateMatrixWorld(); const near = root.position.distanceTo(app.V.cam.position); if (near > 40) return; const v = Math.max(0, 1 - near / 26), mouth = () => { const i = r.i.dau; return V.set(0, -.040, .13).applyQuaternion(r.w[i]).add(r.p[i]).applyMatrix4(root.matrixWorld).clone(); }, prop = (i, y) => { const p = c.P[i]; return p ? V.set(0, y, 0).applyMatrix4(M.multiplyMatrices(root.matrixWorld, p.M)).clone() : mouth(); }, fw = k => { const y = root.rotation.y; return [Math.sin(y) * k, -.02, Math.cos(y) * k]; };
  switch (n) {
    case 'dat_ly': au.tone(1180,.075,.034*v,'triangle',830); au.tone(2470,.085,.018*v,'sine',2080,.052); break;
    case 'uong': au.hiss(.12, .05 * v, 900, 2); au.tone(210, .08, .03 * v, 'sine', 150, .22); break; case 'hup': au.hiss(.35, .07 * v, 2600, 2.5, 'bandpass', 0, 1200); break; case 'can': au.hiss(.09, .10 * v, 1700, 1.2); au.hiss(.05, .06 * v, 2600, 1, 'bandpass', .16); break; case 'cung': au.tone(1650, .16, .05 * v, 'triangle', 1500); break;
    case 'bop': case 'vo': au.hiss(.05, .28 * v, 1500, .9); break; case 'cuoi': for (let i = 0; i < 7; i++) { au.tone(190 - i * 6, .09, .05 * v, 'sawtooth', 165 - i * 6, i * .16); au.hiss(.07, .03 * v, 900, 1.5, 'bandpass', i * .16); } break;
    case 'sao': { const q = [1480, 1660, 1480, 1240, 1320]; q.forEach((f, i) => au.tone(f, .30, .030 * v, 'sine', f * (i % 2 ? .97 : 1.03), i * .34)); break; }   // tiếng huýt gió bâng quơ, không phải giai điệu có sẵn
    case 'cham': au.tone(2100, .012, .012 * v, 'square'); break; case 'chup': au.hiss(.03, .16 * v, 3200, 1.5); au.hiss(.04, .12 * v, 2200, 1.5, 'bandpass', .07); app.flash_ = 1; break; case 'cole': au.tone(880 + Math.random() * 500, .07, .05 * v, 'square', 700); if (Math.random() < .3) { const p = prop(0, .05); fx.spark(p, 4, 1.4); } break; case 'bot': fx.foam(prop(0, 0).add(V.set(...fw(.05))), 3); au.hiss(.18, .05 * v, 2400, .8); break;
    case 'rit': au.hiss(.7, .025 * v, 1900, 1.5); break; case 'khoi': fx.puff(mouth(), fw(.42), 12); break; case 'khoi_dau': fx.smoke(prop(0, .012).add(V.set(...fw(0)).set(0, .0, 0)), [0, .03, 0], .8); break; case 'long': for (let i = 0; i < 16; i++) au.tone(150 + Math.random() * 90, .05, .07 * v, 'sine', 100, i * .075 + Math.random() * .03); break; case 'khoi_lon': fx.puff(mouth(), fw(.7), 34, 1.35); au.hiss(1.2, .04 * v, 700, .8, 'lowpass'); break;
    case 'tap': au.hiss(.22, .035 * v, 800, .8, 'lowpass'); break;
  }
}
export const itemHand = id => (ITEMS[id] || {}).tay, itemName = id => (ITEMS[id] || { ten: id }).ten;
