// Chỉnh dữ liệu bản đồ quanh địa danh: san nền, lớp phủ theo ảnh vệ tinh, đoạn đường có cổng chặn xe, mặt thềm đi lên được, vật cản, chỗ người đứng.
// Chạy trong cả Worker lẫn luồng chính ngay sau khi đọc world.bin, nên hai bên luôn thấy cùng một mặt đất.
import { hash } from '../core/util.js';
import { patchSites } from './sites.js';

// Quảng trường Đại Đoàn Kết. Trục mẫu: X dọc đường Trần Hưng Đạo (sang phải khi nhìn vào tượng), Z về phía bãi cỏ; gốc là chân bệ tượng.
import { AX, POLE, OFFICE, toW, toL, inField } from './square-layout.js';
export { toW, toL };
const { c: C, s: S } = AX;   // hướng thật của đoạn Trần Hưng Đạo cắt qua quảng trường
export const QT = { id: 'quang_truong', x: AX.x, z: AX.z, y: 63.7, a: Math.atan2(-S, C), T: 1.2, Z0: 11.4, Z1: 15, XT: 30, XS: 12, RC: 46, ZC: 26,
  // sân lát: theo ranh giới giữa mặt đá và cây trên ảnh Sentinel-2; trùng SAN trong tools/landmarks/square.py
  san: [[-60, 35.2], [-57.5, 28.2], [-52, 14], [-46, 0], [-38, -14.9], [-31, -21], [-22, -26], [-12, -29.6], [-3.5, -31.2], [6, -30.6], [15, -28], [23.5, -23.5], [34, -18.5], [44.5, -12.5], [51, -5], [56, 3.3], [57.5, 16], [58, 35.2]],
  da: [25, 24], thap: [-25, 24], chau: [[9.5, -9.5, 1.15], [15.5, -7.8, 1], [21, -5.2, 1.15], [26.2, -1.2, 1], [7, 7.6, .85], [16.5, 8.2, .85], [26, 8, .85]],
  den: [[29, 68], [-31, 25], [64, -115], [125, -74]], cong: [[-56, 22], [69, -174]] };   // bốn trụ đèn và hai cổng chặn xe: vị trí thật trên OpenStreetMap
// Vòng xoay Phù Đổng: tâm và bán kính sân lấy từ các lối đi tròn đồng tâm trên OpenStreetMap; tháp dựng theo ảnh trong REFERENCES.md
export const PD = { x: 943.5, z: 1225.4, y: 61, a: .35, R: 9.45, san: 14.5 };
export const inPoly = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
const LAWN = 14, TREE = 5;
// rừng cây và bãi cỏ đọc từ ảnh vệ tinh (toạ độ thế giới)
const VUNG = [[LAWN, [[-92, 44], [-60, -6], [-92, -60], [-70, -118], [0, -140], [40, -134], [78, -160], [100, -140], [150, -128], [150, -60], [122, 45], [98, 66], [20, 80], [-10, 68], [-70, 66]]], [TREE, [[-75, 66], [-42, 52], [0, 74], [20, 80], [60, 66], [104, 66], [86, 165], [35, 165], [-50, 118]]], [TREE, [[80, -172], [150, -158], [155, -110], [122, -110], [98, -122], [78, -150]]], [TREE, [[-150, -90], [-125, -130], [-95, -165], [-20, -178], [45, -174], [62, -150], [34, -114], [0, -130], [-43, -120], [-70, -100], [-78, -58], [-55, -14], [-78, 26], [-100, 0]]]];

export function patchWorld(W) {
  // san phẳng sân và bãi cỏ, đắp gò cây phía sau phù điêu (ngoài đời là núi nhân tạo)
  const set = (x, z, v) => { const i = Math.round((x - W.hx0) / W.cellH), j = Math.round((z - W.hz0) / W.cellH); if (i >= 0 && j >= 0 && i < W.hw && j < W.hh) W.height[j * W.hw + i] = v; };
  for (let z = -120; z <= 0; z += 40) for (let x = -80; x <= 40; x += 40) set(x, z, QT.y); set(-120, -80, 65.0); set(-120, -120, 69.6); set(-80, -160, 69.4); set(-120, -160, 73.0); set(-40, -160, 64.6); set(0, -160, 63.8);
  for (let j = Math.floor((-190 - W.z0) / W.cellC); j <= (180 - W.z0) / W.cellC; j++) for (let i = Math.floor((-160 - W.x0) / W.cellC); i <= (165 - W.x0) / W.cellC; i++) { const x = W.x0 + i * W.cellC, z = W.z0 + j * W.cellC; const [u,v]=toL(x,z); if (inField(x,z) || (Math.abs(u)<115 && v>40 && v<166 && v+.4*u<189) || (Math.abs(u)<86 && v>=-22 && v<40)) { W.cover[j * W.cw + i] = LAWN; continue; } for (const [c, P] of VUNG) if (inPoly(P, x, z)) W.cover[j * W.cw + i] = c; }
  for (const [x, z, v] of [[920, 1200, 61.4], [960, 1200, 60.4], [1000, 1200, 63.3], [920, 1240, 61.7], [960, 1240, 60.1], [1000, 1240, 63.5], [960, 1280, 61.7]]) set(x, z, v); /* nghiệm bình phương tối thiểu để đĩa bán kính 15 m phẳng, đổi nút lưới ít nhất */ { let b = -1, bd = 14; const c = W.chunkOf(886, 1217); for (let i = W.bptr[c]; i < W.bptr[c + 1]; i++) { const d = Math.hypot(W.bx[i] - 886, W.bz[i] - 1217); if (d < bd) { bd = d; b = i; } } if (b >= 0) W.bf[b] = 1; }   // căn nhà nhỏ trong vườn hoa: nhà trệt
  // đoạn Trần Hưng Đạo giữa hai cổng: xe không chạy, không cột điện, không cây phố che tượng
  W.closed = new Set(); const n = W.meta.streets.indexOf('Trần Hưng Đạo'), o = [0, 0, 0, 0]; for (const e of W.edgesIn(W.chunkOf(-4, -54))) if (W.en[e] === n) { W.at(e, W.elen[e] / 2, o); if (Math.hypot(o[0] + 4, o[1] + 60) < 40) W.closed.add(e); }
  // mặt đứng được: sân lát, bậc, thềm. Trả về -1e9 nếu ở ngoài
  W.deck = (x, z) => { if (Math.abs(x - PD.x) < 15 && Math.abs(z - PD.z) < 15) return Math.hypot(x - PD.x, z - PD.z) < PD.san ? PD.y + .14 : -1e9; if (Math.abs(x - QT.x) > 75 || Math.abs(z - QT.z) > 75) return -1e9; const [X, Z] = toL(x, z), A = Math.abs(X); if (A <= QT.XT && Z <= QT.Z0 && Z > QT.ZC - Math.sqrt(QT.RC * QT.RC - X * X) - 1.6) return QT.y + QT.T; if (A < QT.XS && Z < QT.Z1 && Z > QT.Z0) return QT.y + QT.T * (QT.Z1 - Z) / (QT.Z1 - QT.Z0) + .04; return inPoly(QT.san, X, Z) ? QT.y + .11 : -1e9; };
  // vật cản: hộp [X, Z, nửa rộng, nửa sâu, góc] và vòng tròn [X, Z, bán kính] theo trục mẫu
  const L = W.xs = [], box = (X, Z, w, d, t = 0) => { const p = toW(X, Z), c = Math.cos(t), s = Math.sin(t); L.push({ x: p[0], z: p[1], w, d, c: C * c - S * s, s: S * c + C * s }); }, tron = (X, Z, r) => { const p = toW(X, Z); L.push({ x: p[0], z: p[1], r }); };
  box(...POLE, 2.95, 1.94);
  box(...OFFICE, 19, 9.5);
  box(OFFICE[0], OFFICE[1] + 12.2, 9.2, 2.8);
  box(0, .15, 4.0, 4.2); box(0, 5.65, 1.25, .5); for (let i = -6; i <= 6; i++) { const t = i * 4.45 / QT.RC; box(QT.RC * Math.sin(t), QT.ZC - QT.RC * Math.cos(t) + .1, 2.35, 1.5, t); } for (const s of [-1, 1]) { box(s * 21, 13, 9, 2.2); box(s * 30, -1, .3, 12.6); box(s * 12.45, 13.2, .5, 2.0); for (const [x, z, k] of QT.chau) tron(s * x, z, 1.05 * k); } tron(...QT.da, 4.65); tron(...QT.thap, 4.65); for (const [x, z] of QT.den) L.push({ x, z, r: .55 });
  for (const [x, z] of QT.cong) for (const s of [-1, 1]) { const k = 2.75 * s; L.push({ x: x - S * k, z: z + C * k, w: 1.75, d: .14, c: -S, s: C }); }
  L.push({ x: PD.x, z: PD.z, r: PD.R }); for (let i = 0; i < 6; i++) L.push({ x: PD.x + Math.sin(i * 1.0472 + .5) * 13.3, z: PD.z + Math.cos(i * 1.0472 + .5) * 13.3, r: .55 }); for (const s of [-1, 1]) for (const [x, z] of [[43, 6], [49, 14], [53, 23]]) tron(s * x, z, .55);
  // người đứng xem, chụp hình, ngồi bậc thềm. [x, z, y, hướng, kiểu]
  W.spots = []; const at = (X, Z, yaw, clip, y = 0) => { const p = toW(X, Z); W.spots.push([p[0], p[1], Math.max(W.deck(p[0], p[1]), W.H(p[0], p[1])) + y, yaw, clip]); }, a = QT.a, face = (X, Z, X1, Z1) => Math.atan2(X1 - X, Z1 - Z) + a;
  for (let i = 0; i < 17; i++) { const X = (hash(i, 1, 7) - .5) * 78, Z = 17 + hash(i, 2, 7) * 17, n = 1 + (hash(i, 3, 7) * 3.2 | 0); if (Math.hypot(X - 25, Z - 24) < 6.5 || Math.hypot(X + 25, Z - 24) < 6.5) continue; for (let j = 0; j < n; j++) { const t = j / n * 6.283 + hash(i, 4, 7) * 6, r = n > 1 ? .62 : 0, x = X + Math.sin(t) * r, z = Z + Math.cos(t) * r; at(x, z, hash(i, 5, 7) < .45 ? face(x, z, 0, 0) : n > 1 ? face(x, z, X, Z) : hash(i, 6, 7) * 6.28, n > 1 && j === 0 ? 'voi' : 'dung'); } }
  for (let i = 0; i < 9; i++) { const s = i % 2 ? -1 : 1, X = s * (14 + (i >> 1) * 3.6 + hash(i, 8, 7) * 1.6), p = toW(X, QT.Z1 - .20); W.spots.push([p[0], p[1], QT.y + .62 - .44, a + (hash(i, 10, 7) - .5) * .4, 'ngoi2']); }   // ngồi trên thành bồn cây trước thềm
  for (let i = 0; i < 9; i++) { const X = (hash(i, 11, 7) < .5 ? -1 : 1) * (5.4 + hash(i, 12, 7) * 19), Z = 1 + hash(i, 13, 7) * 5; at(X, Z, face(X, Z, 0, 0), 'dung'); }
  for (let i = 0; i < 9; i++) { const t = i * .7 + hash(i, 14, 7) * .5, r = 10.6 + hash(i, 15, 7) * 2.6, n = hash(i, 16, 7) < .5 ? 2 : 1; for (let j = 0; j < n; j++) { const x = PD.x + Math.sin(t) * r + j * .9 * Math.cos(t), z = PD.z + Math.cos(t) * r - j * .9 * Math.sin(t); W.spots.push([x, z, PD.y + .14, n > 1 ? t + (j ? -1.57 : 1.57) : Math.atan2(PD.x - x, PD.z - z), n > 1 && !j ? 'voi' : 'dung']); } }
  for (const i of [0, 2, 3, 5]) { const t = i * 1.0472 + .5, r = 13.28, k = (hash(i, 17, 7) - .5) * .7; W.spots.push([PD.x + Math.sin(t) * r + Math.cos(t) * k, PD.z + Math.cos(t) * r - Math.sin(t) * k, PD.y + .14 + .03, t + Math.PI, 'ngoi2']); }   // ngồi ghế đá
  for (const [X, Z, s] of [[43, 6, 1], [49, 14, 1], [-49, 14, -1], [-53, 23, -1]]) W.spots.push([...toW(X, Z), QT.y + .10, (s > 0 ? -1.2 : 1.2) + QT.a, 'ngoi2']);
  W.ghe = []; for (const s of [-1, 1]) for (const [x, z] of [[43, 6], [49, 14], [53, 23]]) { const p = toW(s * x, z), y = (s > 0 ? -1.2 : 1.2) + QT.a; for (const k of [-.36, .36]) W.ghe.push({ x: p[0] + Math.cos(y) * k, z: p[1] - Math.sin(y) * k, y: QT.y + .10, yaw: y, h: .47, tua: 1 }); } for (let i = 0; i < 6; i++) { const t = i * 1.0472 + .5; for (const k of [-.36, .36]) W.ghe.push({ x: PD.x + Math.sin(t) * 13.28 + Math.cos(t) * k, z: PD.z + Math.cos(t) * 13.28 - Math.sin(t) * k, y: PD.y + .14, yaw: t + Math.PI, h: .47, tua: 1 }); }   // chỗ ngồi trên ghế đá
  { const p = toW(-7, 32), q = toW(0, 0); W.entry = { quang_truong: { x: p[0], z: p[1], yaw: Math.atan2(q[0] - p[0], q[1] - p[1]) } }; }   // chọn "Quảng trường" trong menu thì đứng ngay trước tượng
  return patchSites(W);
}
