// Lớp phủ mặt đất -> vật liệu quét thật. Mỗi lớp có vật liệu chính, vật liệu xen kẽ và màu nhuộm nhẹ cho hợp đất Pleiku.
import { COVER } from './data.js';
import { M, AVG } from '../gfx/matlist.js';

export const CLS = [];
const X = { [COVER.GRASS]: ['MOSS', [.95, .92, .8], .30], [COVER.URBAN]: ['ROADSIDE', [1.05, .92, .86], .55], [COVER.COFFEE]: ['MOSS', [.9, .85, .8], .22], [COVER.TEA]: ['MOSS', [.85, .85, .75], .30], [COVER.PINE]: ['MOSS', [.8, .85, .7], .28], [COVER.TREE]: ['MOSS', [.8, .85, .7], .38], [COVER.RED]: ['STONY', [1.05, .82, .72], .30], [COVER.WATER]: ['GRAVEL', [1.2, 1.05, .95], .40], [COVER.CROP]: ['MOSS', [.9, .9, .8], .18], [COVER.PINK]: ['STONY', [.95, .85, .8], .18], [COVER.ROCK]: ['STONY', [1, .95, .9], .55], [COVER.PADDY]: ['SHORE', [1, .95, .8], .3], [COVER.DAQUY]: ['MOSS', [.95, .92, .8], .3], [COVER.LAWN]: ['MOSS', [.85, .95, .75], .16] };
// k: phần diện tích vật liệu xen kẽ; ta, tb: nhân màu; g: độ dày cỏ mọc 0..1; gh: chiều cao cỏ so với cỡ thật của dải ảnh; gc: độ khô (0 xanh .. 1 khô)
// c, tc, kc: vật liệu thứ ba mọc thành mảng nhỏ (sỏi, rêu, đá, lá rụng) và độ nhiều của nó
// h: bốn dải cỏ trong herblist.js: hai loại chính, loại khô, loại điểm xuyết
const C = (c, a, ta, b, tb, k, g = 0, gh = 1, gc = .5, h = ['mid_a', 'mid_b', 'mid_dry', 'weeds']) => CLS[c] = { a: M[a], ta, b: M[b], tb, k, g, gh, gc, h, c: M[X[c] ? X[c][0] : 'RED'], tc: X[c] ? X[c][1] : [1, 1, 1], kc: X[c] ? X[c][2] : 0 };
C(COVER.GRASS, 'DRYGRASS', [1, .97, .82], 'PATCHY', [1.05, 1, .9], .46, .85, 1.05, .62, ['mid_a', 'tall_dry', 'mid_dry', 'shrub']);
C(COVER.URBAN, 'DIRT', [.95, .84, .78], 'RED', [1.25, 1.2, 1.1], .40, .16, .8, .45, ['mid_b', 'lawn_b', 'mid_dry', 'weeds']);
C(COVER.COFFEE, 'RED', [1.15, 1.05, 1], 'LITTER', [1.3, 1.1, .9], .45, .12, .8, .4, ['weeds', 'mid_a', 'mid_dry', 'weeds']);
C(COVER.TEA, 'RED', [1.15, 1.05, 1], 'PATCHY', [1, 1, 1], .35, .12, .7, .3, ['mid_a', 'weeds', 'mid_dry', 'weeds']);
C(COVER.PINE, 'NEEDLE', [.86, .8, .74], 'PATCHY', [1.1, 1, .85], .34, .30, .95, .6, ['mid_dry', 'mid_a', 'tall_dry', 'fern']);
C(COVER.TREE, 'LITTER', [1.6, 1.45, 1.2], 'PATCHY', [1, 1, .95], .45, .42, 1, .4, ['fern', 'mid_b', 'mid_dry', 'weeds']);
C(COVER.RED, 'RED', [1.35, 1.2, 1.1], 'REDGRAVEL', [.95, .85, .8], .35, .07, .85, .6, ['mid_dry', 'weeds', 'tall_dry', 'shrub']);
C(COVER.WATER, 'SHORE', [1.2, 1, .85], 'REDMUD', [.95, .95, .95], .5, 0);
C(COVER.CROP, 'FARM', [1.35, 1, .85], 'PATCHY', [1, 1, 1], .4, .32, .85, .35, ['mid_a', 'weeds', 'mid_dry', 'flowers']);
C(COVER.PINK, 'DRYGRASS', [1.18, .84, .86], 'PATCHY', [1.1, .95, .95], .3, .95, 1, .8, ['tall_dry', 'mid_dry', 'tall_dry', 'mid_a']);
C(COVER.ROCK, 'ROCK', [1.1, 1.05, 1], 'REDGRAVEL', [.8, .75, .75], .4, .10, .9, .6, ['mid_dry', 'mid_a', 'tall_dry', 'shrub']);
C(COVER.PADDY, 'GRASS', [1.2, 1.15, .8], 'SHORE', [1.1, 1, .85], .25, .95, 1.05, .15, ['tall_a', 'mid_a', 'tall_a', 'mid_a']);
C(COVER.DAQUY, 'PATCHY', [1.05, 1.05, .9], 'DRYGRASS', [1, 1, .8], .4, .7, 1.1, .4, ['shrub', 'weeds', 'tall_dry', 'flowers']);
C(COVER.PLAZA, 'GRANITE', [1.25, 1.2, 1.15], 'GRANITE', [1.1, 1.05, 1], .5, 0);
C(COVER.LAWN, 'GRASS', [.78, 1.10, .68], 'PATCHY', [.70, .95, .67], .12, 1, .78, .09, ['lawn_a', 'lawn_b', 'lawn_b', 'flowers']);

// màu trung bình (tuyến tính) của từng lớp, để ảnh nhìn xa khớp với nhìn gần
export const clsColor = c => { const q = CLS[c], a = AVG[q.a], b = AVG[q.b]; return [0, 1, 2].map(i => a[i] * q.ta[i] * (1 - q.k) + b[i] * q.tb[i] * q.k); };
export const toS = v => Math.round(255 * Math.min(1, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
