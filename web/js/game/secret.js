// Chỗ bí mật và đồ sưu tầm giấu quanh bản đồ. Vị trí tính cố định theo dữ liệu bản đồ nên mỗi lần chơi đều ở đúng chỗ cũ.
// Đỉnh đồi lấy từ độ cao thật; tên gọi và câu chuyện của chỗ bí mật là hư cấu.
import { T } from '../gfx/shader.js';
import { ITEMS } from './items.js';
import { HINH } from '../actors/objects.js';
import { propOf } from '../actors/handheld.js';
import { surfaceAt, SURF } from '../world/roadnet.js';
import { hash, hyp } from '../core/util.js';
const CHO = [
  ['doi_gio', -1560, -6840, 'Đồi Gió', 'Đứng đây thấy trọn mặt Biển Hồ phía tây.'], ['doi_mat_ho', -200, -6520, 'Đồi Mắt Hồ', 'Chỗ ngắm hồ mà dân chụp ảnh hay giấu nhau.'], ['doi_hoang_hon', -3240, 3320, 'Đồi Hoàng Hôn', 'Chiều xuống, cả thành phố đổi màu.'], ['doi_bon_dua', -4280, 2520, 'Đồi Bốn Đứa', 'Có bốn cái tên khắc trên một tảng đá cũ.'], ['doi_thong_cao', -680, 5800, 'Đỉnh Đồi Thông', 'Nghe gió thổi qua rừng thông như tiếng sóng.'], ['doi_ca_phe', 1000, 3880, 'Đồi Cà Phê Cũ', 'Mùa hoa cà phê, trắng cả một sườn đồi.'], ['doi_bac', -2360, -5720, 'Đồi Sương Bắc', 'Sáng sớm sương phủ kín, chỉ còn nghe tiếng chim.'], ['doi_xa', 1880, 4440, 'Đồi Mồ Côi', 'Một mình một đồi, gió thổi bạt tóc.'], ['doi_hoa_lu', 920, -920, 'Dốc Mây Hoa Lư', 'Điểm cao giữa phố, nhìn xuống toàn mái tôn.'], ['ho_nho', -760, -5800, 'Mỏm Đá Bến Vắng', 'Ngồi thả chân nhìn nước, không ai làm phiền.'], ['dinh_nui_lua', 5232, -16258, 'Miệng Núi Lửa Ngủ', 'Đứng giữa lòng một ngọn núi lửa đã ngủ rất lâu.'], ['doi_co_glar', 10486, 2277, 'Đồi Cỏ Hồng Vắng Người', 'Sáng tháng Mười Một, cỏ hồng ướt sương.'],
];
// cụm đồ giấu: [món, số cái, x, z, bán kính]
const CUM = [['da_bazan', 8, -3117, 1372, 60], ['da_bazan', 5, 5232, -16258, 140], ['la_thong', 7, -930, 5386, 70], ['la_thong', 5, 262, -8853, 90], ['hat_ca_phe', 5, 1000, 3880, 90], ['tuong_go', 3, -872, 1512, 70], ['tuong_go', 2, 87, 1777, 60], ['da_bazan', 3, -668, -6338, 60], ['hat_ca_phe', 4, -882, 502, 60], ['la_thong', 3, -680, 5800, 60], ['da_bazan', 3, -1560, -6840, 50], ['hat_ca_phe', 3, -2360, -5720, 60], ['tuong_go', 2, 0, 0, 120], ['da_bazan', 2, 920, -920, 60], ['la_thong', 3, -3240, 3320, 50], ['tuong_go', 2, -4280, 2520, 30]];
export class Secret {
  constructor(app) {
    this.a = app; this.M = new Map(); this.t = 0; app.sys.push(this); app.ctl.from((p, L) => { if (!p) return; const q = this.gan(p); if (q) L.push({ ic: 'tay', ten: 'Nhặt ' + ITEMS[q.id].ten.toLowerCase(), uu: 5, fn: () => this.nhat(q) }); });
  }
  // danh sách đồ giấu, tính một lần
  get L() {
    if (this._L) return this._L; const W = this.a.W, o = {}, L = this._L = []; CUM.forEach(([id, n, x, z, R], c) => { for (let i = 0; i < n; i++) for (let k = 0; k < 24; k++) { const a = hash(c * 97 + i * 13, k * 7 + 3) * 6.283, r = R * Math.sqrt(hash(c * 31 + i * 5, k * 11 + 1)) + 3, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; surfaceAt(W, u, v, o); if (o.kind === SURF.ROAD || W.coverAt(u, v) === 7) continue; if (this.ket(u, v, 1.1) || Math.abs(W.H(u + 1, v) - W.H(u - 1, v)) > 1.6 || L.some(q => hyp(q.x - u, q.z - v) < 7)) continue; L.push({ k: c + '_' + i, id, x: u, z: v, y: Math.max(o.y, W.deck(u, v)), a: a * 3 }); break; } }); return L;
  }
  ket(x, z, r) { const W = this.a.W; for (const q of W.xs) { if (q.r !== undefined ? hyp(q.x - x, q.z - z) < q.r + r : Math.abs((x - q.x) * q.c + (z - q.z) * q.s) < q.w + r && Math.abs(-(x - q.x) * q.s + (z - q.z) * q.c) < q.d + r) return true; } const c = W.chunkOf(x, z); for (let b = W.bptr[c]; b < W.bptr[c + 1]; b++) if (hyp(W.bx[b] - x, W.bz[b] - z) < hyp(W.bw[b], W.bd[b]) / 2 + r) return true; return false; }
  get S() { return this.a.S.d.vat.giau ||= {}; }
  get B() { return this.a.S.d.vat.bimat ||= {}; }
  items(r, gia = 0) { const p = this.a.gps.pos(), S = this.S; return this.L.filter(q => !S[q.k] && hyp(q.x - p.x, q.z - p.z) < r && ITEMS[q.id].gia >= gia).map(q => ({ ...q, ten: ITEMS[q.id].ten })); }
  places(r) { const p = this.a.gps.pos(), B = this.B; return CHO.filter(c => hyp(c[1] - p.x, c[2] - p.z) < r).map(c => ({ id: c[0], x: c[1], z: c[2], ten: c[3], biet: !!B[c[0]] })).filter(c => hyp(c.x - p.x, c.z - p.z) > 25); }
  dem() { return [Object.keys(this.S).length, this.L.length, Object.keys(this.B).length, CHO.length]; }
  gan(p) { let b = null, d = 1.7; for (const [q] of this.M) { const l = hyp(q.x - p.x, q.z - p.z); if (l < d && Math.abs(q.y - p.y) < 1.8) { d = l; b = q; } } return b; }
  nhat(q) { const a = this.a, S = a.S, k = a.set.nv; if (this.S[q.k]) return; a.act.play('nhat', { free: 1 }); setTimeout(() => { if (this.S[q.k]) return; if (!S.give(k, q.id, 1)) return a.hud.say('Túi đầy rồi'); this.S[q.k] = 1; const m = this.M.get(q); if (m) { m.removeFromParent(); this.M.delete(q); } const [n, t] = this.dem(); a.hud.note(ITEMS[q.id].icon, 'Nhặt được: ' + ITEMS[q.id].ten, `Đồ sưu tầm ${n}/${t}. ${ITEMS[q.id].mo}`, 3800); S.xp(k, 'khampha', 14); a.missions.event('nhat', q.id); a.hud.kA = null; }, 900); }
  update(dt) {
    const a = this.a; if (a.mode !== 'choi') return; for (const [q, m] of this.M) if (m.visible) m.children[0].material.opacity = .55 + .35 * Math.sin(a.time * 3 + q.x); if ((this.t -= dt) > 0) return; this.t = .6; const p = a.gps.pos(), S = this.S; if (a.on === 'bo' || a.on === 'xe') for (const q of this.L) { const d = hyp(q.x - p.x, q.z - p.z), h = this.M.has(q); if (d < 42 && !h && !S[q.k]) { const g = propOf(HINH[q.id] || q.id, a.V.tx.noise); if (!g) continue; const G = this.nhom(g, q); a.V.scene.add(G); this.M.set(q, G); } else if (h && (d > 56 || S[q.k])) { this.M.get(q).removeFromParent(); this.M.delete(q); } }
    if (a.film) return; for (const [id, x, z, ten, mo] of CHO) if (!this.B[id] && hyp(x - p.x, z - p.z) < 22) { this.B[id] = a.S.d.ngay; a.S.touch(); const n = Object.keys(this.B).length; a.hud.title(ten, 'Chỗ bí mật ' + n + '/' + CHO.length); a.hud.note('bando', 'Tìm ra chỗ bí mật: ' + ten, mo, 6000); a.S.xp(a.set.nv, 'khampha', 60); a.S.d.danh = Math.min(100, a.S.d.danh + 1); a.missions.event('bimat', id); a.au.tone(660, .2, .05, 'triangle'); a.au.tone(990, .4, .05, 'triangle', 990, .16); }
  }
  // món đồ nằm trên đất kèm đốm sáng nhỏ cho dễ thấy
  nhom(g, q) { const G = new T.Group(), s = new T.Mesh(this.gs ||= new T.SphereGeometry(.018, 8, 6), new T.MeshBasicMaterial({ color: 0xffe9a0, transparent: true })); s.position.y = .22; g.matrixAutoUpdate = true; g.scale.setScalar(1.25); G.add(s, g); G.position.set(q.x, q.y, q.z); G.rotation.y = q.a; return G; }
}
