// Lớp phủ mặt đất -> vật liệu quét thật. Mỗi lớp có vật liệu chính, vật liệu xen kẽ và màu nhuộm nhẹ cho hợp đất Pleiku.
import { COVER } from './data.js';
import { M, AVG } from '../gfx/matlist.js';

export const CLS = [];
// k: phần diện tích vật liệu xen kẽ; ta, tb: nhân màu; g: độ dày cỏ mọc 0..1; gh: chiều cao cỏ (m); gc: màu cỏ (0 xanh .. 1 khô)
const C = (c, a, ta, b, tb, k, g = 0, gh = .1, gc = .5) => CLS[c] = { a: M[a], ta, b: M[b], tb, k, g, gh, gc };
C(COVER.GRASS, 'DRYGRASS', [1, .97, .82], 'PATCHY', [1.05, 1, .9], .46, .85, .34, .62);
C(COVER.URBAN, 'DIRT', [.95, .84, .78], 'RED', [1.25, 1.2, 1.1], .40, .16, .16, .45);
C(COVER.COFFEE, 'RED', [1.15, 1.05, 1], 'LITTER', [1.3, 1.1, .9], .45, .10, .14, .4);
C(COVER.TEA, 'RED', [1.15, 1.05, 1], 'PATCHY', [1, 1, 1], .35, .12, .1, .3);
C(COVER.PINE, 'NEEDLE', [.86, .8, .74], 'PATCHY', [1.1, 1, .85], .34, .28, .26, .6);
C(COVER.TREE, 'LITTER', [1.6, 1.45, 1.2], 'PATCHY', [1, 1, .95], .45, .42, .3, .4);
C(COVER.RED, 'RED', [1.35, 1.2, 1.1], 'REDGRAVEL', [.95, .85, .8], .35, .05, .14, .6);
C(COVER.WATER, 'SHORE', [1.2, 1, .85], 'REDMUD', [.95, .95, .95], .5, 0);
C(COVER.CROP, 'FARM', [1.35, 1, .85], 'PATCHY', [1, 1, 1], .4, .3, .2, .35);
C(COVER.PINK, 'DRYGRASS', [1.18, .84, .86], 'PATCHY', [1.1, .95, .95], .3, .95, .4, .8);
C(COVER.ROCK, 'ROCK', [1.1, 1.05, 1], 'REDGRAVEL', [.8, .75, .75], .4, .08, .2, .6);
C(COVER.PADDY, 'GRASS', [1.2, 1.15, .8], 'SHORE', [1.1, 1, .85], .25, .9, .42, .15);
C(COVER.DAQUY, 'PATCHY', [1.05, 1.05, .9], 'DRYGRASS', [1, 1, .8], .4, .7, .36, .4);
C(COVER.PLAZA, 'GRANITE', [1.25, 1.2, 1.15], 'GRANITE', [1.1, 1.05, 1], .5, 0);
C(COVER.LAWN, 'GRASS', [1, 1, .9], 'PATCHY', [1.05, 1.02, .9], .27, 1, .125, .24);

// màu trung bình (tuyến tính) của từng lớp, để ảnh nhìn xa khớp với nhìn gần
export const clsColor = c => { const q = CLS[c], a = AVG[q.a], b = AVG[q.b]; return [0, 1, 2].map(i => a[i] * q.ta[i] * (1 - q.k) + b[i] * q.tb[i] * q.k); };
export const toS = v => Math.round(255 * Math.min(1, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
