// Nhà phố Việt Nam: nhà ống, nhà cấp 4, biệt thự nhỏ, nhà xưởng, khối cao tầng.
import { hash, pick, clamp } from '../core/util.js';
import { K, CELL, cellUV, SIGNS, signsOf, signUV, FRONT } from './atlas.js';
import { frame, sub, rect, box, lathe, beam, gable, hip } from './meshbuf.js';

export const WALLS = [0xefe4c8, 0xf2dfa0, 0xeceae0, 0xbfd6de, 0xc4dcc6, 0xe9bfa6, 0xe6c2c0, 0xd2cfc4, 0xe0b468, 0xf4efe2, 0xcfe0d4, 0xf0c98a, 0xd9e3ea, 0xe8d6b8];
export const TINS = [0x9c3f30, 0x44739b, 0x4e7d5c, 0x8a6a55, 0x969b9e, 0xa8463a, 0x5a86a8, 0xb0572f], TILES = [0xa9512f, 0xb35f3a, 0x8f4630];
const UPS = [CELL.UP0, CELL.UP1, CELL.UP2, CELL.UP3, CELL.UP4, CELL.UP5], CANVAS = [0x2f6fae, 0x2f8a55, 0xb8382c, 0xd8a12e];

export function signOf(t, seed) { const l = signsOf[t]; return l ? l[seed % l.length] : -1; }
export function signBoard(B, f, w, y, h, q, id, big) {
  const S = SIGNS[id], uv = big || signUV(id), bg = big ? 0x20242a : parseInt(S.bg.slice(1), 16), hw = w / 2, lit = f.lit; f.lit = 200;
  rect(B, f, [-hw, y, q + .16], [w, 0, 0], [0, h, 0], uv, 0xffffff, K.SIGN); f.lit = lit; box(B, f, -hw, hw, y, y + h, q, q + .16, bg, K.PLASTER, 'LRTD');
}

// Nhà ống: mặt tiền hẹp, nhiều tầng, ban công, sân thượng
// tường hông lộ ra ngoài (đầu dãy, nhà lẻ): có cửa sổ thay vì mảng tường trơn
function flank(B, f, x, g, q0, q1, low, H0, H, fl, wall, cell) { const L = q1 - q0, n = Math.max(1, Math.round(L / 4.6)), e = L / n; for (let i = 0; i < n; i++) for (let k = 0; k < fl; k++) { const y = k ? H0 + (k - 1) * H : low, h = k ? H : H0 - low, a = g > 0 ? [x, y, q1 - i * e] : [x, y, q0 + i * e]; rect(B, f, a, [0, 0, g > 0 ? -e : e], [0, h, 0], cellUV(!k ? (i ? CELL.SIDEWIN : CELL.SIDE) : (i + k) % 3 ? cell : CELL.SIDE), wall, K.ATLAS, k ? .92 : .72, 1); } }

export function tube(B, f, w, d, fl, t, seed, low, street, props, expo = 3) {
  const r = i => hash(seed, i, 7), hw = w / 2, H0 = t ? 3.9 : 3.5, H = 3.3, wall = pick(WALLS, r(1)), top = H0 + (fl - 1) * H, side = r(2) < .55 ? [0xb9b4aa, K.CEMENT] : [wall, K.PLASTER], ov = fl > 1 && r(3) < .55 ? .9 : 0, up = cellUV(pick(UPS, r(4))), sh = t && r(5) < .22 ? CELL.ROLL : pick(FRONT[t] || FRONT[0], r(6));
  f.seed = r(7) * 255 | 0; f.lit = street;
  rect(B, f, [-hw, 0, 0], [w, 0, 0], [0, H0, 0], cellUV(sh), wall, K.ATLAS, .78, 1); if (low < -.05) rect(B, f, [-hw, low, 0], [w, 0, 0], [0, -low, 0], null, 0x9a948a, K.CEMENT, .6, .75);
  for (let k = 1; k < fl; k++) {
    const y = H0 + (k - 1) * H; rect(B, f, [-hw, y, ov], [w, 0, 0], [0, H, 0], up, wall, K.ATLAS, .93, 1); if (k === 1 && ov) rect(B, f, [-hw, y, 0], [w, 0, 0], [0, 0, ov], null, wall, K.PLASTER, .55);
    const bal = r(8) * 4 | 0; if (bal && (k > 1 || !t)) { const b = ov + .95, col = bal === 2 ? wall : 0xffffff; box(B, f, -hw + .06, hw - .06, y - .12, y + .06, ov, b, wall, K.PLASTER, 'FLRTD', .85); rect(B, f, [-hw + .06, y + .06, b], [w - .12, 0, 0], [0, .95, 0], cellUV(CELL.RAILIRON + bal - 1), col, K.RAIL); rect(B, f, [hw - .06, y + .06, b - .08], [-w + .12, 0, 0], [0, .95, 0], cellUV(CELL.RAILIRON + bal - 1), col, K.RAIL, .8); if (r(20 + k) < .3) for (let j = 0; j < 3; j++) box(B, f, -hw + .4 + j * w / 3.4, -hw + .9 + j * w / 3.4, y + .06, y + .85 + r(30 + j) * .4, b - .5, b - .14, 0x4f8a3c, K.LEAF, 'FLRT'); if (r(40 + k) < .12) for (let j = 0; j < 4; j++) rect(B, f, [-hw + .5 + j * .8, y + 1.15, b - .3], [.55, 0, 0], [0, .75, 0], null, pick([0xe4e8ee, 0x3f6fb0, 0xc94b4b, 0xe8c14e], r(50 + j)), K.CLOTH); }
  }
  const y1 = top, sc = pick([CELL.SIDEWIN, CELL.UP1, CELL.UP4, CELL.SIDEWIN], r(60)); if (expo & 2 && r(61) < .8) flank(B, f, hw, 1, -d, ov, low, H0, H, fl, wall, sc); else rect(B, f, [hw, low, ov], [0, 0, -d - ov], [0, y1 - low, 0], null, ...side, .7, 1); if (expo & 1 && r(62) < .8) flank(B, f, -hw, -1, -d, ov, low, H0, H, fl, wall, sc); else rect(B, f, [-hw, low, -d], [0, 0, d + ov], [0, y1 - low, 0], null, ...side, .7, 1); rect(B, f, [hw, low, -d], [-w, 0, 0], [0, y1 - low, 0], cellUV(CELL.BACK), side[0], K.ATLAS, .7, 1);
  const roof = r(9); if (fl === 1 || roof < .45) { const c = pick(TINS, r(10)), rise = d * .1 + .3; rect(B, f, [-hw - .15, y1 + .25, ov + .35], [w + .3, 0, 0], [0, rise, -d - ov - .5], null, c, K.TIN); rect(B, f, [-hw, y1, ov], [w, 0, 0], [0, fl > 1 ? .55 : .35, 0], null, wall, K.PLASTER); rect(B, f, [hw, y1, ov], [0, 0, -d - ov], [0, rise, 0], null, ...side, .9); rect(B, f, [-hw, y1, -d], [0, 0, d + ov], [0, rise, 0], null, ...side, .9); }
  else { rect(B, f, [-hw, y1, ov], [w, 0, 0], [0, 0, -d - ov], null, 0xa8a49b, K.CEMENT, .95); box(B, f, -hw, hw, y1, y1 + 1, ov - .14, ov, wall, K.PLASTER); box(B, f, -hw, -hw + .12, y1, y1 + .8, -d, ov, wall, K.PLASTER, 'LRT'); box(B, f, hw - .12, hw, y1, y1 + .8, -d, ov, wall, K.PLASTER, 'LRT'); if (roof < .8) { const c = pick(TINS, r(11)), z = -d * .55; box(B, f, -hw + .3, hw - .3, y1, y1 + 2.5, -d + .3, z, wall, K.PLASTER, 'F', .8, 1); rect(B, f, [-hw, y1 + 2.5, z + 1.6], [w, 0, 0], [0, .5, -d - z - 1.6], null, c, K.TIN); } if (r(12) < .5) tank(B, f, hw - 1.1, y1, -d * .3); }
  if (r(13) < .4 && fl > 1) box(B, f, hw - 1.15, hw - .3, y1 - 1.1, y1 - .5, ov, ov + .3, 0xdedede, K.METAL);
  if (t) { const id = signOf(t, seed >>> 3); if (id >= 0) signBoard(B, f, Math.min(w * .96, 5.2), H0 - (fl > 1 ? .55 : .85), Math.min(1.1, w * .22), ov ? ov : .02, id); if (r(14) < .5) { const y = H0 - .75, o = (ov ? ov * .4 : 0) + .1; rect(B, f, [-hw * .92, y - .75, o + 1.7], [w * .92, 0, 0], [0, .75, -1.7], null, pick(CANVAS, r(15)), K.AWNING); rect(B, f, [hw * .92, y - .75, o + 1.7], [-w * .92, 0, 0], [0, .74, -1.7], null, 0x8a8a86, K.CLOTH, .7); } if (props) shopProps(f, w, t, seed, props); }
}
function tank(B, f, s, y, q) { lathe(B, f, s, q, [[.5, y + .9], [.52, y + 1], [.52, y + 2.1], [.3, y + 2.35], [.1, y + 2.4]], 8, 0xd5dadd, K.METAL); for (const [a, b] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) beam(B, f, [s + a, y, q + b], [s + a, y + .95, q + b], .03, 3, 0x555a5e, K.METAL); }

// Đồ đạc trước quán: xe máy đậu, bàn ghế nhựa, xe đẩy
function shopProps(f, w, t, seed, P) {
  const at = (k, s, q, a, sc = 1) => { const x = f.x + f.rx * s + f.nx * q, z = f.z + f.rz * s + f.nz * q; P(k, x, z, Math.atan2(f.nx, f.nz) + a, sc, hash(seed, s * 10 | 0, q * 10 | 0)); };
  const n = [0, 3, 3, 1, 2, 2, 1, 3, 2, 2, 2, 1, 4, 1, 1, 0][t] * (hash(seed, 77) * 1.3); for (let i = 0; i < n; i++) at('bike', -w / 2 + .6 + i * .85, 2.4, Math.PI + (hash(seed, i, 5) - .5) * .3);
  if (t === 1 || t === 2) for (let i = 0; i < 2; i++) if (hash(seed, i, 9) < .7) at('table', -w / 4 + i * w / 2, 1.25, hash(seed, i, 11) * 3);
}

// Nhà cấp 4: một tầng, mái tôn hoặc ngói, hiên trước
export function cottage(B, f, w, d, t, seed, low, street, props) {
  const r = i => hash(seed, i, 3), hw = w / 2, H = 3.3 + r(1) * .4, wall = pick(WALLS, r(2)), tile = r(3) < .3, col = tile ? pick(TILES, r(4)) : pick(TINS, r(4)), kind = tile ? K.TILE : K.TIN, cell = t ? pick(FRONT[t] || FRONT[0], r(6)) : r(5) < .5 ? CELL.HOUSE1 : CELL.HOUSE2, along = w > d * .8 ? 's' : 'q'; f.seed = r(7) * 255 | 0; f.lit = street;
  const n = Math.max(1, Math.round(w / 5.2)); for (let i = 0; i < n; i++) rect(B, f, [-hw + i * w / n, 0, 0], [w / n, 0, 0], [0, H, 0], cellUV(i === (n >> 1) || t ? cell : CELL.SIDEWIN), wall, K.ATLAS, .75, 1);
  rect(B, f, [hw, low, 0], [0, 0, -d], [0, H - low, 0], d < 9 ? cellUV(CELL.SIDEWIN) : null, wall, d < 9 ? K.ATLAS : K.PLASTER, .7, 1); rect(B, f, [-hw, low, -d], [0, 0, d], [0, H - low, 0], null, r(8) < .5 ? 0xb5aea3 : wall, r(8) < .5 ? K.CEMENT : K.PLASTER, .7, 1); rect(B, f, [hw, low, -d], [-w, 0, 0], [0, H - low, 0], cellUV(CELL.BACK), 0xb9b4aa, K.ATLAS, .7, 1); if (low < -.05) rect(B, f, [-hw, low, 0], [w, 0, 0], [0, -low, 0], null, 0x8b7f74, K.STONE, .6, .8);
  gable(B, f, -hw, hw, -d, 0, H, Math.min(w, d) * (tile ? .32 : .2), along, .5, col, kind, wall);
  if (r(9) < .7) { const q = 2.2, c = r(10) < .5 ? col : pick(TINS, r(11)); rect(B, f, [-hw - .2, H - .75, q + .3], [w + .4, 0, 0], [0, .6, -q - .3], null, c, K.TIN); rect(B, f, [hw + .2, H - .76, q + .3], [-w - .4, 0, 0], [0, .59, -q - .3], null, 0x84807a, K.TIN, .6); for (let i = 0; i < 3; i++) beam(B, f, [-hw + .15 + i * (w - .3) / 2, low, q], [-hw + .15 + i * (w - .3) / 2, H - .7, q], .06, 4, 0xe6e1d5, K.PLASTER); rect(B, f, [-hw, .02, q], [w, 0, 0], [0, 0, -q], null, 0xb8a894, K.TILES, .85); if (low < -.05) rect(B, f, [-hw, low, q], [w, 0, 0], [0, -low + .02, 0], null, 0x8b7f74, K.STONE, .7); }
  if (t) { const id = signOf(t, seed >>> 3); if (id >= 0) signBoard(B, f, Math.min(w * .8, 4.6), H - .15, .95, .3, id); if (props) shopProps(f, Math.min(w, 7), t, seed, props); }
}

// Biệt thự nhỏ mái ngói
export function villa(B, f, w, d, fl, seed, low, street) {
  const r = i => hash(seed, i, 4), hw = w / 2, H = 3.4, wall = pick(WALLS, r(1)), col = pick(TILES, r(2)), top = fl * H; f.seed = r(3) * 255 | 0; f.lit = street; const n = Math.max(2, Math.round(w / 4.4));
  for (let k = 0; k < fl; k++) for (let i = 0; i < n; i++) rect(B, f, [-hw + i * w / n, k * H, 0], [w / n, 0, 0], [0, H, 0], cellUV(!k && i === (n >> 1) ? CELL.HOUSE1 : pick([CELL.UP1, CELL.UP3, CELL.UP5], r(5))), wall, K.ATLAS, k ? .95 : .78, 1);
  for (let k = 0; k < fl; k++) { rect(B, f, [hw, k * H, 0], [0, 0, -d], [0, H, 0], cellUV(CELL.SIDEWIN), wall, K.ATLAS, .85, 1); rect(B, f, [-hw, k * H, -d], [0, 0, d], [0, H, 0], cellUV(CELL.SIDEWIN), wall, K.ATLAS, .85, 1); rect(B, f, [hw, k * H, -d], [-w, 0, 0], [0, H, 0], cellUV(CELL.BACK), wall, K.ATLAS, .85, 1); }
  if (low < -.05) box(B, f, -hw, hw, low, 0, -d, 0, 0x8b7f74, K.STONE, 'FBLR', .7); hip(B, f, -hw, hw, -d, 0, top, Math.min(w, d) * .3, .7, col, K.TILE); const p = w * .16; box(B, f, -p - .8, p + .8, H - .1, H + .15, 0, 2.3, wall, K.PLASTER, 'FLRTD'); for (const s of [-p - .5, p + .5]) lathe(B, f, s, 2, [[.2, 0], [.16, H - .1]], 8, 0xf4efe4, K.PLASTER, { cap: false });
  if (r(6) < .7) { const q = 5 + r(7) * 2; for (const s of [-1, 1]) box(B, f, s < 0 ? -hw : 1.7, s < 0 ? -1.7 : hw, low, 1.7, q - .18, q, wall, K.PLASTER, 'FBT', .75, 1); rect(B, f, [-1.7, .05, q - .1], [3.4, 0, 0], [0, 2, 0], cellUV(CELL.GATE), 0xffffff, K.ATLAS); for (const s of [-1.75, 1.75]) box(B, f, s - .2, s + .2, low, 2.25, q - .3, q + .1, wall, K.PLASTER, 'FBLRT', .8, 1); }
}

// Nhà xưởng, chợ, kho: tường tôn, mái tôn dốc nhẹ
export function hall(B, f, w, d, fl, t, seed, low, street) {
  const r = i => hash(seed, i, 6), hw = w / 2, H = 4.6 + r(1) * 1.8 + (fl - 1) * 3, wall = r(2) < .5 ? 0xcfd3d4 : pick(WALLS, r(3)), kind = r(2) < .5 ? K.TIN : K.PLASTER, col = pick(TINS, r(4)); f.seed = r(5) * 255 | 0; f.lit = street;
  box(B, f, -hw, hw, low, H, -d, 0, wall, kind, 'FBLR', .75, 1); const n = Math.max(1, Math.round(w / 9)); for (let i = 0; i < n; i++) rect(B, f, [-hw + (i + .5) * w / n - 2, 0, .03], [4, 0, 0], [0, 3.8, 0], cellUV(i % 2 ? CELL.ROLL : CELL.MATERIAL), 0xffffff, K.ATLAS, .8, 1);
  for (const g of [-1, 1]) { const m = Math.max(1, Math.round(d / 6)); for (let i = 0; i < m; i++) { const q = -d + (i + .5) * d / m; rect(B, f, [g * (hw + .02), H - 2.1, q + g * 1.5], [0, 0, -g * 3], [0, 1.1, 0], null, 0x5f7480, K.GLASS); if (r(70 + i) < .3) rect(B, f, [g * (hw + .03), 0, q + g * 1.6], [0, 0, -g * 3.2], [0, 3, 0], cellUV(CELL.ROLL), 0xffffff, K.ATLAS, .8, 1); } } gable(B, f, -hw, hw, -d, 0, H, Math.min(w, d) * .13, w > d ? 's' : 'q', .5, col, K.TIN, wall, kind); if (t) { const id = signOf(t, seed >>> 3); if (id >= 0) signBoard(B, f, Math.min(w * .6, 8), H - 1.6, 1.4, .02, id); }
}

// Khối cao tầng: khách sạn, văn phòng, chung cư
export function tower(B, f, w, d, fl, t, seed, low, street, name) {
  const r = i => hash(seed, i, 8), hw = w / 2, H = 3.4, H0 = 4.6, wall = pick(WALLS, r(1)), cell = cellUV(t === 9 ? CELL.HOTEL : r(2) < .5 ? CELL.OFFICE : CELL.APT), top = H0 + (fl - 1) * H; f.seed = r(3) * 255 | 0; f.lit = street;
  const side = (W, o, eu) => { const n = Math.max(1, Math.round(W / 5)), m = fl > 9 ? 2 : 1; for (let i = 0; i < n; i++) { const p = [o[0] + eu[0] * i / n, 0, o[2] + eu[2] * i / n], e = [eu[0] / n, 0, eu[2] / n]; rect(B, f, p, e, [0, H0, 0], cellUV(t === 9 ? CELL.LOBBY : CELL.BANK), wall, K.ATLAS, .8, 1); for (let k = 0; k < fl - 1; k++) rect(B, f, [p[0], H0 + k * H, p[2]], e, [0, H, 0], cell, wall, K.ATLAS); } };
  side(w, [-hw, 0, 0], [w, 0, 0]); side(d, [hw, 0, 0], [0, 0, -d]); side(d, [-hw, 0, -d], [0, 0, d]); side(w, [hw, 0, -d], [-w, 0, 0]); if (low < 0) box(B, f, -hw, hw, low, 0, -d, 0, 0x99948c, K.CEMENT, 'FBLR', .7);
  rect(B, f, [-hw, top, 0], [w, 0, 0], [0, 0, -d], null, 0xa8a49b, K.CEMENT); box(B, f, -hw, hw, top, top + 1.1, -.25, 0, wall); box(B, f, -hw, hw, top, top + 1.1, -d, -d + .25, wall); box(B, f, -hw, -hw + .25, top, top + 1.1, -d, 0, wall, K.PLASTER, 'LRT'); box(B, f, hw - .25, hw, top, top + 1.1, -d, 0, wall, K.PLASTER, 'LRT'); box(B, f, -hw * .4, hw * .3, top, top + 3.4, -d * .75, -d * .4, wall, K.PLASTER, 'FBLRT', .9, 1);
  box(B, f, -hw * .55, hw * .55, H0 - .5, H0 - .1, 0, 3.2, 0xe8e4da, K.PLASTER, 'FLRTD'); for (const s of [-hw * .5, hw * .5]) lathe(B, f, s, 2.8, [[.22, 0], [.22, H0 - .5]], 8, 0xe8e4da, K.MARBLE, { cap: false }); const id = name || (t ? signOf(t, seed >>> 3) : -1); if (Array.isArray(id)) signBoard(B, f, Math.min(w * .8, 16), top + .1, 1.9, .05, 0, id); else if (id >= 0) signBoard(B, f, Math.min(w * .7, 9), top - .4, 1.6, .05, id);
}
