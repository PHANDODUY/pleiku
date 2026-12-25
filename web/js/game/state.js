// Dữ liệu người chơi và lưu game: bốn nhân vật (chỉ số, ví, túi đồ, kỹ năng), quỹ nhóm, tình bạn, xe, nhà, tiến độ cốt truyện, ảnh.
// Không dùng DOM hay three.js. Mọi thay đổi đi qua các hàm ở đây để giao diện và nhiệm vụ cùng biết (this.ev).
import { Emitter, clamp } from '../core/util.js';
import { ITEMS } from './items.js';
export const KEY = 'plk.save.v1', NV = ['tienno', 'duyno', 'duccong', 'rom'];
// kỹ năng: [tên, nhóm]. Mức 1..100, điểm kinh nghiệm cần cho mức n là 18·n^1,35
export const KN = { lai: 'Lái ô tô', moto: 'Lái xe máy', gtiep: 'Giao tiếp', guitar: 'Guitar', canchien: 'Cận chiến', ban: 'Ngắm bắn', lanhdao: 'Lãnh đạo', suaxe: 'Sửa xe', doxe: 'Độ xe', dua: 'Đua xe', kiemtien: 'Kiếm tiền', thuong: 'Thương lượng', congnghe: 'Công nghệ', taisan: 'Quản lý tài sản', sinhton: 'Sinh tồn', cauca: 'Câu cá', camtrai: 'Cắm trại', khampha: 'Khám phá', anh: 'Nhiếp ảnh', the: 'Sức bền' };
export const RIENG = { tienno: ['lanhdao', 'gtiep', 'guitar', 'canchien'], duyno: ['suaxe', 'doxe', 'moto', 'dua'], duccong: ['kiemtien', 'thuong', 'congnghe', 'taisan'], rom: ['sinhton', 'cauca', 'camtrai', 'khampha', 'anh'] };
const BASE = { tienno: { lanhdao: 12, gtiep: 14, guitar: 10, canchien: 8, moto: 10, lai: 10 }, duyno: { suaxe: 14, doxe: 12, moto: 20, dua: 14, lai: 12 }, duccong: { kiemtien: 14, thuong: 14, congnghe: 16, taisan: 12, lai: 12, gtiep: 8 }, rom: { sinhton: 14, cauca: 10, camtrai: 14, khampha: 18, anh: 14, the: 16 } };
export const can = n => Math.round(18 * Math.pow(n, 1.35)), xpAt = n => { let s = 0; for (let i = 1; i < n; i++) s += can(i); return s; };
const DO = { tienno: [['dien_thoai', 1], ['chia_nha', 1], ['mu_bao_hiem', 1], ['nuoc_suoi', 1]], duyno: [['dien_thoai', 1], ['mu_bao_hiem', 1], ['do_sua_xe', 1], ['nuoc_tang_luc', 2]], duccong: [['dien_thoai', 1], ['chia_suv', 1], ['mu_bao_hiem', 1], ['dong_ho', 1]], rom: [['dien_thoai', 1], ['mu_bao_hiem', 1], ['balo', 1], ['may_anh', 1], ['den_pin', 1]] };
const nguoi = id => ({ mau: 100, giap: 0, the: 1, doi: 78, khat: 74, nl: 88, say: 0, vi: { tienno: 850000, duyno: 620000, duccong: 2400000, rom: 480000 }[id], kn: Object.fromEntries(Object.keys(KN).map(k => [k, xpAt((BASE[id] || {})[k] || 1)])), tui: DO[id].map(x => [...x]), ghim: ['vay_tay', 'ngoi_bet', 'khoanh_tay', 'nhay_vui'], nhanh: [], vk: 'tay', dan: {}, do: 'mac_dinh', toc: 0, mu: 1, vt: null });
export const fresh = () => ({ v: 1, taoLuc: 0, choi: 0, nv: Object.fromEntries(NV.map(k => [k, nguoi(k)])), quy: 0, danh: 5, ban: Object.fromEntries(NV.flatMap((a, i) => NV.slice(i + 1).map(b => [[a, b].sort().join('|'), 45]))), mo: {}, den: {}, xe: {}, nha: {}, tu: {}, truyen: { xong: {}, cur: null, tam: 0, chon: {}, ket: [] }, vat: {}, so: {}, anh: [], tin: {}, gio: 6.5, ngay: 1, tt: 'nang_nhe', sao: 0 });
// đồ cho sẵn khi khám phá tự do, để thử được mọi động tác
const KIT = [['guitar', 1], ['o', 1], ['ao_mua', 1], ['can_cau', 1], ['bot_bien', 1], ['ca_phe', 3], ['nuoc_suoi', 3], ['banh_mi', 2], ['mi_ly', 2], ['pho_kho', 1], ['bia', 3], ['thuoc_la', 1], ['dieu_cay', 1], ['bang_ca_nhan', 2], ['balo_lon', 1], ['gay', 1], ['sungngan', 1], ['sungson', 1], ['hop_dan', 2]];
export class State {
  // free: bản lưu riêng của chế độ khám phá tự do, mọi tính năng mở sẵn
  constructor(free = false) { this.free = free; this.key = KEY + (free ? '.tudo' : ''); this.ev = new Emitter(); this.d = null; this.t = 0; this.dirty = false; this.ok = true; }
  has() { try { return !!localStorage.getItem(this.key); } catch { return false; } }
  // luôn đọc được bản lưu cũ hơn: chỗ nào thiếu thì lấy giá trị mặc định
  load() { try { const s = JSON.parse(localStorage.getItem(this.key)); if (s && s.nv) { this.d = merge(fresh(), s); return true; } } catch { this.ok = false; } return false; }
  new() { this.d = fresh(); this.d.taoLuc = Date.now(); if (this.free) for (const k of NV) for (const [id, n] of KIT) if (!this.d.nv[k].tui.some(x => x[0] === id)) this.d.nv[k].tui.push([id, n]); this.dirty = true; return this; }
  save() { if (!this.d || this.lock) return false; this.dirty = false; this.ev.emit('truocluu'); try { localStorage.setItem(this.key, JSON.stringify(this.d)); this.ok = true; return true; } catch { this.ok = false; return false; } }
  // mã lưu để chép sang máy khác, phòng khi trình duyệt không giữ dữ liệu
  code() { return btoa(unescape(encodeURIComponent(JSON.stringify({ ...this.d, anh: [] })))); }
  from(code) { try { const s = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (!s || !s.nv) return false; this.d = merge(fresh(), s); this.save(); return true; } catch { return false; } }
  tick(dt) { if (!this.d) return; this.d.choi += dt; this.t += dt; if (this.t > 25) { this.t = 0; if (this.dirty) this.save(); } }
  touch() { this.dirty = true; }
  who(k) { return this.d.nv[k]; }
  // tiền: số dương là thu, âm là chi. Trả về false nếu không đủ
  money(k, n, why = '') { const p = this.who(k); if (n < 0 && p.vi + n < 0) return false; p.vi = Math.round(p.vi + n); this.touch(); this.ev.emit('tien', k, n, why); (this.d.sk ||= []).push([this.d.ngay, +(this.d.gio || 0).toFixed(2), k, n, why]); if (this.d.sk.length > 60) this.d.sk.shift(); return true; }
  fund(n, why = '') { if (n < 0 && this.d.quy + n < 0) return false; this.d.quy = Math.round(this.d.quy + n); this.touch(); this.ev.emit('quy', n, why); (this.d.sk ||= []).push([this.d.ngay, +(this.d.gio || 0).toFixed(2), 'quy', n, why]); if (this.d.sk.length > 60) this.d.sk.shift(); return true; }
  // chỉ số sống: máu, giáp, đói, khát, năng lượng 0..100
  stat(k, o) { const p = this.who(k); for (const q in o) { if (q === 'the') p.the = clamp(p.the + o[q], 0, 1); else if (q in p) p[q] = clamp(p[q] + o[q], 0, 100); } this.touch(); this.ev.emit('chiso', k, o); }
  level(k, n) { const x = this.who(k).kn[n] || 0; let l = 1, s = 0; while (l < 100 && s + can(l) <= x) { s += can(l); l++; } return { l, k: l >= 100 ? 1 : (x - s) / can(l) }; }
  xp(k, n, v) { const a = this.level(k, n).l; this.who(k).kn[n] = (this.who(k).kn[n] || 0) + v; const b = this.level(k, n).l; this.touch(); if (b > a) this.ev.emit('len', k, n, b); return b; }
  // tình bạn của từng cặp 0..100
  bond(a, b) { return a === b ? 100 : this.d.ban[[a, b].sort().join('|')] ?? 0; }
  befriend(a, b, v) { if (a === b) return; const q = [a, b].sort().join('|'), o = this.d.ban[q] ?? 0; this.d.ban[q] = clamp(o + v, 0, 100); this.touch(); if (Math.floor(o / 20) !== Math.floor(this.d.ban[q] / 20) && v > 0) this.ev.emit('than', a, b, this.d.ban[q]); }
  group(v) { for (const q in this.d.ban) this.d.ban[q] = clamp(this.d.ban[q] + v, 0, 100); this.touch(); }
  allBond() { return Math.min(...Object.values(this.d.ban)); }
  // túi đồ: mỗi phần tử [mã, số lượng]
  cap(k) { const p = this.who(k), h = id => p.tui.some(x => x[0] === id); return 16 + (h('balo_lon') ? 20 : h('balo') ? 10 : 0); }
  used(L) { let s = 0; for (const [id, n] of L) { const it = ITEMS[id]; if (it) s += Math.ceil(n / it.xep) * it.nang; } return s; }
  count(k, id) { let s = 0; for (const x of this.who(k).tui) if (x[0] === id) s += x[1]; return s; }
  give(k, id, n = 1, L = this.who(k).tui, cap = this.cap(k)) { const it = ITEMS[id]; if (!it) return false; const T = L.map(x => [...x]); add(T, id, n); if (it.nang && this.used(T) > cap) return false; add(L, id, n); this.touch(); this.ev.emit('do', k, id, n); return true; }
  take(k, id, n = 1, L = this.who(k).tui) { let c = 0; for (const x of L) if (x[0] === id) c += x[1]; if (c < n) return false; for (let i = L.length - 1; i >= 0 && n > 0; i--) if (L[i][0] === id) { const q = Math.min(n, L[i][1]); L[i][1] -= q; n -= q; if (!L[i][1]) L.splice(i, 1); } this.touch(); this.ev.emit('do', k, id, -n); return true; }
  unlock(id) { if (this.d.mo[id]) return false; this.d.mo[id] = 1; this.touch(); this.ev.emit('mo', id); return true; }
  open(id) { return this.free || !!this.d.mo[id]; }
  seen(id) { if (this.d.den[id]) return false; this.d.den[id] = this.d.ngay; this.touch(); this.ev.emit('den', id); return true; }
  stat1(n, v = 1) { this.d.so[n] = (this.d.so[n] || 0) + v; this.touch(); }
}
function add(L, id, n) { const x = L.find(q => q[0] === id); if (x) x[1] += n; else L.push([id, n]); }
function merge(a, b) { for (const k in b) { const v = b[k]; if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) merge(a[k], v); else if (v !== undefined && v !== null || !(k in a)) a[k] = v; } return a; }
