#!/usr/bin/env python3
"""Tháp vành tròn ở vòng xoay Phù Đổng: trụ đá, vành phù điêu đồng, khối gắn mặt chiêng, sừng cong, đỉnh hình mặt trời. Dựng theo một ảnh tham khảo (docs: REFERENCES.md);
kích thước ước lượng theo nhà phố trong ảnh. Vành dùng lại phần dưới của bức phù điêu ở Quảng trường (cùng ảnh, chất liệu đồng), không cần ảnh mới.
Trục mẫu: Y lên từ mặt sân, gốc ở tâm vòng xoay.  tools/cache/venv/bin/python tools/landmarks/ring_tower.py  ->  node tools/landmarks/pack.mjs thap_phu_dong"""
from kit import *
from scipy.ndimage import map_coordinates
rn = np.random.default_rng(5); TAU = 2 * np.pi
def lang(prof, n, k, a0=0., wob=0., t=(1, 1, .6)):  # khối nhiều cạnh có mặt gãy: prof [(bán kính, y, lệch góc)]
    R = [np.array([[np.sin(a0 + da + (i + .5) / n * TAU) * r * (1 + wob * (((i + j) % 2) * 2 - 1)), y, np.cos(a0 + da + (i + .5) / n * TAU) * r * (1 + wob * (((i + j) % 2) * 2 - 1))] for i in range(n)]) for j, (r, y, da) in enumerate(prof)]; V = np.concatenate(R); F = []
    for j in range(len(R) - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; F += [[a, b, b + n], [a, b + n, a + n]]
    o = (len(R) - 1) * n; F += [[o, o + i, o + i + 1] for i in range(1, n - 1)]; add(V, F, k, t=t)
def ong(P_, r, n, k, flat=1., t=(1, .6, .3)):  # ống uốn theo đường cong, đầu thuôn
    P_ = np.asarray(P_, float); T = np.gradient(P_, axis=0); T = unit(T); V, N, F = [], [], []
    for i, (p, d) in enumerate(zip(P_, T)):
        a = unit(np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [1., 0, 0])); b = np.cross(a, d)
        for j in range(n): q = j / n * TAU; m = np.cos(q) * a + np.sin(q) * b * flat; V.append(p + m * r[i]); N.append(unit(np.cos(q) * a + np.sin(q) * b / max(flat, .2)))
    for i in range(len(P_) - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; F += [[a, b, b + n], [a, b + n, a + n]]
    V, F = np.array(V), np.array(F); f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); g = (f * np.array(N)[F[:, 0]]).sum(1).mean(); F = F if g > 0 else F[:, ::-1]; add(V, F, k, N, t=t)
def mat_chieng(c, a, r, k=GOLD):  # mặt chiêng đứng, quay ra hướng a
    b0 = len(P); xoay([(0, .16), (r * .16, .15), (r * .20, .10), (r * .34, .09), (r * .38, .12), (r * .66, .12), (r * .70, .09), (r * .84, .09), (r * .88, .14), (r * .98, .14), (r, .08), (r, -.12)][::-1], 28, k); s, co = np.sin(a), np.cos(a); Rm = np.array([[co, s * 0, s], [0, 0, 0], [-s, 0, co]])
    for q in P[b0:]: f = lambda v: np.stack([v[:, 0] * co + v[:, 1] * s, -v[:, 2], -v[:, 0] * s + v[:, 1] * co], 1); q['V'] = f(q['V']) + c; q['N'] = f(q['N'])
    for i in range(12): t = i / 12 * TAU; u = np.array([np.cos(t) * co, np.sin(t), -np.cos(t) * s]); w = np.array([-np.sin(t) * co, np.cos(t), np.sin(t) * s]); n = np.array([s, 0, co]); q = np.array(c) + n * .125; V = [q + u * r * .40 - w * .022, q + u * r * .40 + w * .022, q + u * r * .64 + w * .045, q + u * r * .64 - w * .045]; add(np.array(V) + n * .012, [[0, 2, 1], [0, 3, 2]] if np.dot(np.cross(V[2] - V[0], V[1] - V[0]), n) > 0 else [[0, 1, 2], [0, 2, 3]], k, t=(1, 1, 0))

# sân tròn, thành bồn đá đỏ, bồn cỏ
xoay([(14.5, -.5), (14.5, .10), (14.4, .13), (9.35, .13)], 72, PAVE, t=(1, .6, .3)); xoay([(9.4, 0), (9.4, .55), (9.37, .58), (8.95, .58), (8.95, .30)], 72, RED, t=(1, .6, .3)); xoay([(8.96, .42), (.5, .56)], 48, SOIL, t=(1, .5, .25))
# trụ dưới tám cạnh, mặt gãy khúc, loe nhẹ hai đầu
lang([(1.75, .3, 0), (1.62, 1.0, .02), (1.42, 1.9, -.03), (1.55, 2.7, .03), (1.36, 3.5, -.02), (1.50, 4.35, 0), (1.50, 4.5, 0)], 8, GRAN, wob=.035)
# mười sáu nan xoè đỡ vành trong, bốn dầm ra vành ngoài
for i in range(16): a = i / 16 * TAU; s, c = np.sin(a), np.cos(a); hop(-.11, .11, 0, .34, 0, 1.75, WHITE, .02, lambda V, s=s, c=c: np.stack([V[:, 0] * c + (V[:, 2] + 1.25) * s, V[:, 1] * (1 - V[:, 2] * .22) + 3.95 + V[:, 2] * .36, -V[:, 0] * s + (V[:, 2] + 1.25) * c], 1))
xoay([(2.75, 4.42), (3.25, 4.42), (3.25, 5.02), (2.75, 5.02), (2.75, 4.42)], 48, WHITE, t=(1, .6, .3), smooth=False)
for i in range(8): a = (i + .5) / 8 * TAU; s, c = np.sin(a), np.cos(a); hop(-.15, .15, 4.50, 4.95, 3.1, 5.35, WHITE, .02, lambda V, s=s, c=c: np.stack([V[:, 0] * c + V[:, 2] * s, V[:, 1], -V[:, 0] * s + V[:, 2] * c], 1))
# vành ngoài: loe lên trên; bốn mảng phù điêu đồng xen bốn mảng hoa văn sao tám cánh
Y0, Y1, R0, R1 = 4.55, 6.95, 5.28, 5.58; HM = np.load(D + '/phu_dieu.npy'); K = 1024 / 11.6; rad = lambda y: R0 + (R1 - R0) * (y - Y0) / (Y1 - Y0)
xoay([(R0 - .02, Y0 - .16), (R0 + .05, Y0 - .16), (R0 + .06, Y0)], 72, WHITE, t=(1, .6, .3)); xoay([(R1 + .06, Y1), (R1 + .06, Y1 + .10), (R1 - .30, Y1 + .10), (R1 - .30, Y1 - .05), (R0 - .30, Y0), (R0 - .30, Y0 - .16), (R0, Y0 - .16)], 72, WHITE, t=(1, .6, .3))
SC = [(1.0, 9.9), (10.6, 19.5), (36.0, 44.9), (46.9, 55.8)]   # đoạn phù điêu (m) dùng cho bốn mảng
def manh(a0, a1, u0, u1):
    nu, nv = 74, 14; U, Vv = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); u = u0 + (u1 - u0) * U.ravel(); v = .94 + 2.95 * Vv.ravel(); y = Y0 + (Y1 - Y0) * Vv.ravel(); a = a0 + (a1 - a0) * U.ravel(); h = map_coordinates(HM, [v * K, u * K], order=1) * .62 * np.clip(np.minimum(np.minimum(U, 1 - U) * 26, np.minimum(Vv, 1 - Vv) * 8), 0, 1).ravel(); r = rad(y) + .03 + h; X = np.stack([np.sin(a) * r, y, np.cos(a) * r], 1); N = unit(np.stack([np.sin(a), np.full(len(a), -(R1 - R0) / (Y1 - Y0)), np.cos(a)], 1)); F = np.array([[j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i] for j in range(nv - 1) for i in range(nu - 1)]); T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); lay = np.clip(np.floor(u[T].mean(1) / 11.6), 0, 4).astype(int)
    for l in np.unique(lay): f = T[lay == l]; m, j = np.unique(f, return_inverse=True); add(X[m], j.reshape(-1, 3), GOLD, N[m], np.stack([np.clip(u[m] / 11.6 - l, .0008, .9992), v[m] * K / 1024], 1), l, t=(.55, .2, .05))
def sao(a0, a1):  # nền đồng trơn, sao tám cánh nổi, khung
    am = (a0 + a1) / 2; n = 10; A = np.linspace(a0, a1, n); X = np.array([[np.sin(a) * (rad(y) + .02), y, np.cos(a) * (rad(y) + .02)] for y in (Y0, Y1) for a in A]); add(X, [q for i in range(n - 1) for q in ([i, i + 1, i + 1 + n], [i, i + 1 + n, i + n])], GOLD, unit(X * [1, 0, 1]), t=(1, .6, .3)); ym = (Y0 + Y1) / 2; pt = lambda x, y, h: np.array([np.sin(am + x / 5.4) * (rad(ym + y) + .03 + h), ym + y, np.cos(am + x / 5.4) * (rad(ym + y) + .03 + h)])
    def nep(p, q, w, h): d = np.array(q) - np.array(p); m = np.array([-d[1], d[0]]) / np.hypot(*d) * w; c = [(p[0] - m[0], p[1] - m[1]), (q[0] - m[0], q[1] - m[1]), (q[0] + m[0], q[1] + m[1]), (p[0] + m[0], p[1] + m[1])]; V = [pt(*z, 0) for z in c] + [pt(p[0], p[1], h), pt(q[0], q[1], h)]; add(V, [[0, 1, 5], [0, 5, 4], [2, 3, 4], [2, 4, 5], [1, 2, 5], [3, 0, 4]], GOLD, t=(1, 1, 0))
    for i in range(8): a, b = i / 8 * TAU, (i + 1) / 8 * TAU; m = (a + b) / 2; r_ = 1.02 if i % 2 == 0 else .80; nep((np.cos(a) * r_, np.sin(a) * r_), (np.cos(m) * .40, np.sin(m) * .40), .035, .06); r2 = .80 if i % 2 == 0 else 1.02; nep((np.cos(m) * .40, np.sin(m) * .40), (np.cos(b) * r2, np.sin(b) * r2), .035, .06)
    [nep((x0, y0), (x1, y1), .03, .05) for x0, y0, x1, y1 in ((-.26, 0, 0, .26), (0, .26, .26, 0), (.26, 0, 0, -.26), (0, -.26, -.26, 0))]
    for a in (a0, a1): c = np.array([np.sin(a), 0, np.cos(a)]); hop(-.05, .05, Y0, Y1, -.02, .12, GOLD, .01, lambda V, a=a: np.stack([V[:, 0] * np.cos(a) + (rad(V[:, 1]) + V[:, 2]) * np.sin(a), V[:, 1], -V[:, 0] * np.sin(a) + (rad(V[:, 1]) + V[:, 2]) * np.cos(a)], 1))
G = .235; [manh(i * TAU / 4 + G, (i + 1) * TAU / 4 - G, *SC[i]) for i in range(4)]; [sao(i * TAU / 4 - G, i * TAU / 4 + G) for i in range(4)]
# thân trên: trụ vuông, khối gãy mang bốn mặt chiêng, thân thuôn, sừng cong, đỉnh
lang([(1.42, 4.4, 0), (1.36, 7.4, 0), (1.30, 8.7, 0)], 4, GRAN); lang([(1.38, 8.6, 0), (1.95, 9.2, 0), (2.02, 10.0, .06), (1.86, 11.0, -.05), (1.30, 11.6, 0)], 8, GRAN, wob=.05)
for i in range(4): a = i / 4 * TAU + TAU / 8; hop(-.42, .42, 8.75, 9.15, 1.2, 2.05, GRAN, .03, lambda V, a=a: np.stack([V[:, 0] * np.cos(a) + V[:, 2] * np.sin(a), V[:, 1], -V[:, 0] * np.sin(a) + V[:, 2] * np.cos(a)], 1), taper=.2); hop(-.34, .34, 11.0, 11.8, .9, 1.55, GRAN, .03, lambda V, a=a: np.stack([V[:, 0] * np.cos(a) + V[:, 2] * np.sin(a), V[:, 1], -V[:, 0] * np.sin(a) + V[:, 2] * np.cos(a)], 1), taper=.45)
for i in range(4): a = i / 4 * TAU; mat_chieng([np.sin(a) * 1.80, 10.1, np.cos(a) * 1.80], a, .74)
lang([(1.22, 11.4, 0), (1.12, 12.6, .04), (1.04, 13.7, -.04), (.92, 14.7, .03), (.78, 15.5, 0), (.50, 16.0, 0)], 6, GRAN, wob=.05); lang([(.34, 15.9, 0), (.40, 16.2, 0), (.38, 16.6, 0), (.22, 16.85, 0)], 8, GRAN, a0=.2)
for s in (-1, 1):
    for y, k in ((13.0, 1.0), (13.9, .86)): ong([[s * .85, y, 0], [s * 1.25 * k, y + .02, 0], [s * (1.62 * k), y + .22, 0], [s * (1.74 * k), y + .58, 0], [s * (1.62 * k), y + .84, 0], [s * (1.42 * k), y + .86, 0]], [.20, .19, .17, .15, .13, .10], 8, GRAN, .75)
ong([[0, 16.7, 0], [0, 18.0, 0], [0, 19.1, 0]], [.055, .045, .008], 6, GREY)
for i in range(16): a = i / 16 * TAU; c = np.array([0, 17.75, .06]); u = np.array([np.cos(a), np.sin(a), 0]); w = np.array([-np.sin(a), np.cos(a), 0]); add([c + u * .30 - w * .05, c + u * .30 + w * .05, c + u * .58, c + u * .40 + [0, 0, .06]], [[0, 2, 3], [2, 1, 3], [1, 0, 3], [0, 1, 2]], GREY, t=(1, 1, 0))
mat_chieng([0, 17.75, .0], 0, .36, GREY); mat_chieng([0, 17.75, .0], np.pi, .36, GREY)
save('thap_phu_dong', dict(R=9.4, san=14.5, cao=19.1))
