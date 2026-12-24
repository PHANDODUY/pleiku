// Vùng dành riêng cho địa danh và quán có thật. clear: bỏ nhà tự sinh trong bán kính này; r: không trồng cây tự sinh.
import { hash } from '../core/util.js';
import { K, CELL, cellUV, bigUV, BIG } from './atlas.js';
import { sub, rect, box, beam, lathe } from './meshbuf.js';
import { tube, signBoard } from './houses.js';

export const ZONES = [
  { id: 'v7', x: -2095, z: 1451, r: 19, clear: 17 }, { id: 'lalaland', x: 1099, z: -1140, r: 20, clear: 17 },
  { id: 'minh_thanh', x: 67, z: 1807, r: 88, clear: 86 }, { id: 'quang_truong', x: 14, z: -20, r: 96, clear: 90 },
  { id: 'san_van_dong', x: -113, z: 381, r: 95, clear: 88 }, { id: 'chuyen_hung_vuong', x: -700, z: 729, r: 66, clear: 64 }, { id: 'thpt_pleiku', x: 1084, z: -864, r: 62, clear: 58 },
  { id: 'cho_pleiku', x: -884, z: 488, r: 48, clear: 44 }, { id: 'phu_dong', x: 917, z: 1249, r: 22, clear: 20 }, { id: 'hoa_lu', x: 95, z: -376, r: 26, clear: 22 },
];
// Quán nằm trong dãy phố: thay mặt tiền của đúng ngôi nhà gần toạ độ nhất
const V = {
  uories1: { cell: CELL.WOODWIN, sign: 'U-ories', wall: 0xe7d9b9, fl: 1 }, uories2: { cell: CELL.CAFE, sign: 'U-ories 2', wall: 0xcfd8c6, fl: 2 },
  baoan: { cell: CELL.NET, sign: 'BẢO AN GAMING', wall: 0x2b2f3a, fl: 3 }, baoan_xua: { cell: CELL.NET, sign: 'NET BẢO AN', wall: 0xe8dcb0, fl: 2 }, cybercore: { cell: CELL.NET, sign: 'CYBERCORE', wall: 0x15171b, fl: 3 },
};
export function specials(W) {
  const m = new Map(), v = W.meta.venues || {}; W.venueAt = {};
  for (const id in V) {
    const p = v[id]; if (!p) continue; let b = -1, bd = 1e9; const c0 = W.chunkOf(p.x, p.z);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const c = c0 + di + dj * W.nx; for (let i = W.bptr[c]; i < W.bptr[c + 1]; i++) { const d = Math.hypot(W.bx[i] - p.x, W.bz[i] - p.z); if (d < bd && !m.has(i) && W.bd[i] > 6) { bd = d; b = i; } } }
    if (b < 0) continue; const a = W.ba[b], d = W.bd[b] / 2; W.venueAt[id] = { i: b, x: W.bx[b] + Math.sin(a) * (d + 2.5), z: W.bz[b] - Math.cos(a) * (d + 2.5), a };
    m.set(b, { id, build: (B, f, w, dd, fl, seed, lo, street, P) => venueFront(id, V[id], B, f, Math.min(w, 9), Math.min(dd, 18), seed, lo, P) });
  }
  return m;
}
function venueFront(id, o, B, f, w, d, seed, lo, P) {
  const hw = w / 2, H0 = 4, uv = cellUV(o.cell), big = bigUV(BIG.indexOf(o.sign)), H = 3.3; f.seed = 40; f.lit = 170; const top = H0 + (o.fl - 1) * H;
  rect(B, f, [-hw, 0, 0], [w, 0, 0], [0, H0, 0], uv, o.wall, K.ATLAS, .85, 1); for (let k = 1; k < o.fl; k++) rect(B, f, [-hw, H0 + (k - 1) * H, 0], [w, 0, 0], [0, H, 0], id === 'cybercore' ? null : cellUV(CELL.UP0), o.wall, id === 'cybercore' ? K.PLASTER : K.ATLAS);
  for (const [s, e] of [[hw, [0, 0, -d]], [-hw, [0, 0, d]]]) rect(B, f, [s, lo, s > 0 ? 0 : -d], e, [0, top - lo, 0], null, o.wall, K.PLASTER, .7, 1); rect(B, f, [hw, lo, -d], [-w, 0, 0], [0, top - lo, 0], cellUV(CELL.BACK), 0xb9b4aa, K.ATLAS); rect(B, f, [-hw, lo, 0], [w, 0, 0], [0, -lo, 0], null, 0x8b7f74, K.STONE, .7); rect(B, f, [-hw - .2, top + .1, .4], [w + .4, 0, 0], [0, 1.2, -d - .4], null, id === 'uories1' ? 0xa9512f : 0x6a6f74, id === 'uories1' ? K.TILE : K.TIN);
  if (id === 'cybercore') { signBoard(B, f, w * .98, H0 + .1, 3.1, .05, 0, big); for (const s of [-hw + .12, hw - .12]) box(B, f, s - .06, s + .06, 0, top, .02, .16, 0x35ff6a, K.LED, 'FLR'); box(B, f, -hw, hw, H0 - .1, H0, .02, .2, 0xff2a2a, K.LED, 'FLRD'); }
  else signBoard(B, f, Math.min(w * .9, 6), H0 - 1, 1.15, .05, 0, big);
  const at = (k, s, q, a = 0, sc = 1) => P && P(k, f.x + f.rx * s + f.nx * q, f.z + f.rz * s + f.nz * q, Math.atan2(f.nx, f.nz) + a, sc, hash(seed, s * 10 | 0));
  for (let i = 0; i < (id.startsWith('uories') ? 3 : 7); i++) at('bike', -hw + .7 + i * .8, 2.6, Math.PI); if (id.startsWith('uories')) { at('table', -1.4, 1.3, .3); at('table', 1.6, 1.4, 1.2); for (let i = 0; i < 4; i++) box(B, f, -hw + .3 + i * .9, -hw + .7 + i * .9, 0, .75, .25, .6, 0x3f7a35, K.LEAF); beam(B, f, [-hw, 3, 0], [-hw, 3, 1.8], .04, 4, 0x4a3526, K.WOOD); }
}
