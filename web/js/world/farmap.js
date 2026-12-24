// Ảnh toàn cảnh nhìn từ trên xuống: phủ lên địa hình ở xa để thấy đường và mái nhà.
import { canvas, tex } from './textures.js';
import { T } from '../gfx/shader.js';
import { CLS, clsColor, toS } from './ground.js';
import { COVER } from './data.js';
// nhìn từ xa thấy tán lá chứ không thấy đất: màu tán (tuyến tính) và phần diện tích tán che
const CANOPY = { [COVER.COFFEE]: [[.040, .058, .021], .72], [COVER.TEA]: [[.052, .088, .028], .80], [COVER.PINE]: [[.034, .050, .023], .82], [COVER.TREE]: [[.038, .058, .022], .78], [COVER.RED]: [[.060, .066, .028], .35], [COVER.CROP]: [[.070, .085, .032], .55] };
import { AVG } from '../gfx/matlist.js';
import { TINS } from './houses.js';
import { hash } from '../core/util.js';

export function farMap(W, big) {
  const h = big ? 2048 : 1024, w = Math.round(h * (W.x1 - W.x0) / (W.z1 - W.z0)), [c, g] = canvas(w, h), k = h / (W.z1 - W.z0), im = new ImageData(W.cw, W.ch), col = CLS.map((q, c) => { const K = CANOPY[c], mx = v => K ? v.map((x, i) => x + (K[0][i] - x) * K[1]) : v, m = mx(clsColor(c)), a = mx(AVG[q.a].map((v, i) => v * q.ta[i])); return [m.map(toS), a.map(toS)]; });
  for (let j = 0, o = 0; j < W.ch; j++) for (let i = 0; i < W.cw; i++, o += 4) { const a = col[W.cover[j * W.cw + i]], t = hash(i >> 1, j >> 1, 9), u = hash(i, j, 3); for (let q = 0; q < 3; q++) im.data[o + q] = (a[0][q] * (1 - t * .6) + a[1][q] * t * .6) * (.86 + u * .22); im.data[o + 3] = 255; }
  const [t, tg] = canvas(W.cw, W.ch); tg.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(t, 0, 0, w, h);
  const X = x => (x - W.x0) * k, Z = z => (z - W.z0) * k;
  for (let i = 0; i < W.nB; i++) { const f = W.bf[i]; g.fillStyle = '#' + (f > 2 ? 0xb5afa4 : TINS[hash(i, 5) * TINS.length | 0]).toString(16).padStart(6, '0'); g.globalAlpha = .85; const s = Math.max(1, Math.sqrt(W.bw[i] * W.bd[i]) * k); g.fillRect(X(W.bx[i]) - s / 2, Z(W.bz[i]) - s / 2, s, s); }
  g.globalAlpha = 1; g.lineCap = 'round'; for (const [lo, hi, cl, mn] of [[7, 8, '#a4583a', .5], [4, 6, '#8d867c', .6], [0, 3, '#6b6864', 1.1]]) { g.strokeStyle = cl; for (let e = 0; e < W.nE; e++) { const q = W.ec[e]; if (q < lo || q > hi) continue; g.lineWidth = Math.max(mn, W.ew[e] * k); g.beginPath(); for (let i = W.eptr[e]; i < W.eptr[e + 1]; i++) g[i > W.eptr[e] ? 'lineTo' : 'moveTo'](X(W.px[i]), Z(W.pz[i])); g.stroke(); } }
  return tex(new T.CanvasTexture(c), { srgb: true, aniso: 4 });
}
