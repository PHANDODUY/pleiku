// Vùng dành riêng cho địa danh và quán có thật. clear: bỏ nhà tự sinh trong bán kính này; r: không trồng cây tự sinh.
import { hash } from '../core/util.js';
import { bigUV, BIG } from './atlas.js';
import { tube } from './houses.js';

export const ZONES = [
  { id: 'v7', x: -2095, z: 1451, r: 19, clear: 17 }, { id: 'lalaland', x: 1099, z: -1140, r: 20, clear: 17 },
  { id: 'minh_thanh', x: 67, z: 1807, r: 88, clear: 86 }, { id: 'quang_truong', x: 14, z: -20, r: 96, clear: 90 },
  { id: 'san_van_dong', x: -113, z: 381, r: 95, clear: 88 }, { id: 'chuyen_hung_vuong', x: -700, z: 729, r: 66, clear: 64 }, { id: 'thpt_pleiku', x: 1084, z: -864, r: 62, clear: 58 }, { id: 'san_truoc_chv', x: -716, z: 659, r: 30, clear: 33 }, { id: 'san_truoc_pleiku', x: 1081, z: -826, r: 24, clear: 28 },
  { id: 'cho_pleiku', x: -884, z: 488, r: 48, clear: 44 }, { id: 'phu_dong', x: 943.5, z: 1225.4, r: 31, clear: 28 }, { id: 'hoa_lu', x: 95, z: -376, r: 26, clear: 22 },
  // địa điểm trong sites.js: chỉ dọn cây tự sinh, lô đất vốn trống
  { id: 'xang_1', x: -1455.3, z: -3690.6, r: 15 }, { id: 'xang_2', x: 383.5, z: 882.2, r: 15 }, { id: 'sieu_thi', x: -767.9, z: 218.7, r: 19 }, { id: 'gara_duyno', x: 393.4, z: 715.1, r: 13 }, { id: 'bien_ho', x: -668.5, z: -6338, r: 14.5 }, { id: 'trai_thong', x: -930, z: 5386, r: 9.5 }, { id: 'nui_da', x: -3117, z: 1372, r: 15 }, { id: 'chua', x: 119, z: 1779, r: 38, clear: 38 }, { id: 'dien_hong', x: -872, z: 1512, r: 14 },
];
// Quán nằm trong dãy phố: dùng đúng ngôi nhà gần toạ độ nhất, đổi mặt tiền, màu và biển. gv: mẫu tầng trệt, uv: mẫu tầng trên (facade.js)
const V = {
  uories1: { gv: 3, uv: 6, sign: 'U-ories', wall: 0xe7d9b9, fl: 1, t: 1 }, uories2: { gv: 3, uv: 1, sign: 'U-ories 2', wall: 0xcfd8c6, fl: 2, t: 1 },
  baoan: { gv: 13, uv: 4, sign: 'BẢO AN GAMING', wall: 0x3a3f4c, fl: 3, t: 8 }, baoan_xua: { gv: 1, uv: 1, sign: 'NET BẢO AN', wall: 0xe8dcb0, fl: 2, t: 8 }, cybercore: { gv: 2, uv: 4, sign: 'CYBERCORE', wall: 0x25282e, fl: 3, t: 8 },
};
export function specials(W) {
  const m = new Map(), v = W.meta.venues || {}; W.venueAt = {};
  for (const id in V) {
    const p = v[id]; if (!p) continue; let b = -1, bd = 1e9; const c0 = W.chunkOf(p.x, p.z);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const c = c0 + di + dj * W.nx; for (let i = W.bptr[c]; i < W.bptr[c + 1]; i++) { const d = Math.hypot(W.bx[i] - p.x, W.bz[i] - p.z); if (d < bd && !m.has(i) && W.bd[i] > 6) { bd = d; b = i; } } }
    if (b < 0) continue; const a = W.ba[b], d = W.bd[b] / 2; W.venueAt[id] = { i: b, x: W.bx[b] + Math.sin(a) * (d + 2.5), z: W.bz[b] - Math.cos(a) * (d + 2.5), a };
    m.set(b, { id, build: (B, f, w, dd, fl, seed, lo, street, P, fd) => { const o = V[id]; tube(B, f, Math.min(w, 9), Math.min(dd, 18), o.fl, o.t, seed, lo, street, P, 3, fd, { ...o, big: bigUV(BIG.indexOf(o.sign)) }); } });
  }
  return m;
}
