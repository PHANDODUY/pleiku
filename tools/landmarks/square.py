#!/usr/bin/env python3
"""Khối dựng của Quảng trường Đại Đoàn Kết: tượng trên bệ, phù điêu gấp khúc, đá khắc thư, tháp 54 trụ bazan, thềm, bậc, sân lát, chậu cảnh.
Trục mẫu: X sang phải khi nhìn vào tượng, Y lên (0 là mặt sân), Z về phía người xem; gốc ở chân bệ tượng. Kích thước theo số công bố: tượng 10,8 m trên bệ 4,5 m; phù điêu 58 × 11 m; đá 3 × 4,2 × 2,5 m.
Đọc tuong.npz, phu_dieu.npy; ghi tools/cache/landmarks/quang_truong.{json,bin} cho pack.mjs.  tools/cache/venv/bin/python tools/landmarks/square.py"""
import json, os
import numpy as np
from scipy.spatial import Delaunay
from scipy.ndimage import map_coordinates
HERE = os.path.dirname(os.path.abspath(__file__)); D = HERE + '/../cache/landmarks'
BRONZE, RELIEF, WHITE, BASE, RED, GREY, STONE, BASALT, POT, PAVE, SOIL = range(11)   # mã chất liệu, trùng web/js/world/monument.js
class Path:  # điểm nằm trong đa giác (luật chẵn lẻ)
    def __init__(s, p): s.p = np.asarray(p, float)
    def contains_points(s, X):
        X = np.asarray(X, float); r = np.zeros(len(X), bool)
        for a, b in zip(s.p, np.roll(s.p, -1, 0)): c = (a[1] > X[:, 1]) != (b[1] > X[:, 1]); r ^= c & (X[:, 0] < (b[0] - a[0]) * (X[:, 1] - a[1]) / (b[1] - a[1] + 1e-15) + a[0])
        return r
T_ = 1.2; Z0, Z1 = 11.4, 15.0; XT, XS = 30.0, 12.0   # cao thềm, mép trên và chân bậc, nửa bề ngang thềm, nửa bề ngang bậc
x2 = lambda a, b: a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]
P = []; unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def add(V, F, k, N=None, uv=None, lay=0, t=(1, .35, .12), name=''):  # t: phần tam giác giữ lại ở ba mức
    V = np.asarray(V, float); F = np.asarray(F, int)
    if N is None: V = V[F].reshape(-1, 3); uv = None if uv is None else np.asarray(uv)[F].reshape(-1, 2); F = np.arange(len(V)).reshape(-1, 3); N = np.repeat(unit(np.cross(V[1::3] - V[::3], V[2::3] - V[::3])), 3, 0)
    P.append(dict(V=V, F=F, N=np.asarray(N, float), uv=np.zeros((len(V), 2)) if uv is None else np.asarray(uv, float), k=k, lay=lay, t=t, name=name))
def quad(a, b, c, d): return [a, b, c, d], [[0, 1, 2], [0, 2, 3]]
def hop(x0, x1, y0, y1, z0, z1, k, b=.03, f=None, taper=0., faces='FBLRT'):  # hộp vát cạnh trên và cạnh đứng; f: phép đổi trục
    tx = (x1 - x0) / 2 * taper; tz = (z1 - z0) / 2 * taper; lo = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]; hi = [(x0 + tx, z1 - tz), (x1 - tx, z1 - tz), (x1 - tx, z0 + tz), (x0 + tx, z0 + tz)]
    def ring(c, y, q):  # tám góc: mỗi góc vát thành hai điểm
        o = []
        for i in range(4): p, n, m = np.array(c[i]), np.array(c[(i + 1) % 4]), np.array(c[i - 1]); e1 = (n - p) / np.linalg.norm(n - p); e0 = (m - p) / np.linalg.norm(m - p); o += [p + e0 * q, p + e1 * q]
        return np.array([[a, y, c_] for a, c_ in o])
    R = [ring(lo, y0, b), ring(hi, y1 - b, b), ring([(a + (b if i in (0, 3) else -b), c + (-b if i < 2 else b)) for i, (a, c) in enumerate(hi)], y1, b * .4)]; V = np.concatenate(R); F = []
    for j in range(2):
        for i in range(8): a, c = j * 8 + i, j * 8 + (i + 1) % 8; F += [[a, c, c + 8], [a, c + 8, a + 8]]
    F += [[16, 16 + i, 17 + i] for i in range(1, 7)]; V = V if f is None else f(V); add(V, F, k)
def xoay(prof, n, k, c=(0, 0), a0=0., t=(1, .5, .25), smooth=True):  # khối tròn xoay: prof [(r, y)]
    V, F, N = [], [], []; pr = np.asarray(prof, float)
    for j in range(len(pr) - 1):
        d = pr[j + 1] - pr[j]; n2 = np.array([d[1], -d[0]]); n2 /= np.hypot(*n2) + 1e-9; b = len(V)
        for i in range(n + 1): a = a0 + i / n * 2 * np.pi; s, co = np.sin(a), np.cos(a); V += [[c[0] + s * pr[j][0], pr[j][1], c[1] + co * pr[j][0]], [c[0] + s * pr[j + 1][0], pr[j + 1][1], c[1] + co * pr[j + 1][0]]]; N += [[s * n2[0], n2[1], co * n2[0]]] * 2
        for i in range(n): q = b + i * 2; F += [[q, q + 2, q + 1], [q + 1, q + 2, q + 3]]
    add(V, F, k, N, t=t) if smooth else add(V, F, k, t=t)
rn = np.random.default_rng(11)

# ---- tượng
q = np.load(D + '/tuong.npz'); s = 10.45 / q['V'][:, 1].max(); yb = T_ + .36 + 4.5; V = q['V'] * s; V[:, 0] *= 1; V += [0, yb + .35, .10]; add(V, q['F'], BRONZE, q['N'], t=(15000, 4200, 900), name='tượng')
hop(-1.62, 1.62, yb, yb + .37, -1.30, 1.50, BRONZE, .04, taper=.03)
# bệ: hai cấp thềm rồi khối thuôn, mặt trước có chữ
hop(-4.3, 4.3, T_ - .02, T_ + .18, -4.3, 4.6, RED, .03); hop(-3.7, 3.7, T_ + .18, T_ + .36, -3.7, 4.0, RED, .03); b0, b1 = 2.45, 2.02; hop(-b0, b0, T_ + .36, yb, -b0, b0, BASE, .06, taper=1 - b1 / b0)
z = lambda y: b0 + (b1 - b0) * (y - T_ - .36) / 4.5 + .012; y0, y1 = T_ + .36 + .55, T_ + .36 + .55 + 3.55; add(*quad([-2., y0, z(y0)], [2., y0, z(y0)], [2., y1, z(y1)], [-2., y1, z(y1)]), BASE, uv=[[.5, (1024 - 790) / 1024], [1, (1024 - 790) / 1024], [1, (1024 - 335) / 1024], [.5, (1024 - 335) / 1024]], lay=5, t=(1, 1, 1))
# bàn đá và lư hương trước bệ
hop(-1.25, 1.25, T_ - .02, T_ + .78, 5.2, 6.1, RED, .03); xoay([(.0, T_ + .78), (.20, T_ + .78), (.17, T_ + .84), (.30, T_ + 1.0), (.345, T_ + 1.14), (.30, T_ + 1.26), (.34, T_ + 1.30), (.28, T_ + 1.31), (.0, T_ + 1.25)], 20, BRONZE, (0, 5.65))

# ---- phù điêu: các tấm gấp khúc xếp theo vòng cung bán kính 46 m
HM = np.load(D + '/phu_dieu.npy'); K = 1024 / 11.6; RC, ZC, CU = 46., -20. + 46., 29.
def tam(poly, prot, da, s, dep=1.5, step=.24):
    """poly: đa giác (t, v), t là khoảng cách từ tâm phù điêu; s = ±1 cánh phải, trái; da: góc gấp thêm (độ)"""
    p = np.array(poly, float); p[:, 0] *= s; p = p[::-1] if s < 0 else p; tm = (p[:, 0].min() + p[:, 0].max()) / 2; a = tm / RC; a2 = a - np.radians(da) * s; O = np.array([RC * np.sin(a), T_ - .05, ZC - RC * np.cos(a)]); T, N = np.array([np.cos(a2), 0, np.sin(a2)]), np.array([-np.sin(a2), 0, np.cos(a2)]); area = np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]); p = p if area > 0 else p[::-1]
    B = []
    for i in range(len(p)): e = p[(i + 1) % len(p)] - p[i]; n = max(1, int(np.hypot(*e) / (step * 1.3))); B += [p[i] + e * j / n for j in range(n)]
    B = np.array(B); path = Path(p); gx, gy = np.meshgrid(np.arange(p[:, 0].min(), p[:, 0].max(), step), np.arange(p[:, 1].min(), p[:, 1].max(), step)); G = np.stack([gx.ravel(), gy.ravel()], 1) + rn.uniform(-.05, .05, (gx.size, 2)); G = G[path.contains_points(G)]; seg = np.stack([p, np.roll(p, -1, 0)], 1)
    def edge(X): d = np.full(len(X), 9.); [d.__setitem__(slice(None), np.minimum(d, np.linalg.norm(X - (a_ + np.clip(((X - a_) @ (b_ - a_)) / ((b_ - a_) @ (b_ - a_)), 0, 1)[:, None] * (b_ - a_)), axis=1))) for a_, b_ in seg]; return d
    G = G[edge(G) > step * .45]; X = np.concatenate([B, G]); tri = Delaunay(X).simplices; c = X[tri].mean(1); tri = tri[path.contains_points(c)]; ar = x2(X[tri[:, 1]] - X[tri[:, 0]], X[tri[:, 2]] - X[tri[:, 0]]); tri = np.where((ar < 0)[:, None], tri[:, ::-1], tri)
    h = map_coordinates(HM, [X[:, 1] * K, (CU + X[:, 0]) * K], order=1, mode='nearest') * np.clip(edge(X) / .16, 0, 1); W = O + T * (X[:, :1] - tm) + np.array([0, 1., 0]) * X[:, 1:] + N * (prot + h * .8)[:, None]; u = (CU + X[:, 0]) / 11.6; lay = np.clip(np.floor(u[tri].mean(1)), 0, 4).astype(int)
    # cắt theo lớp ảnh: mỗi tam giác lấy một lớp, uv có thể nhô ra ngoài 0..1 chút ít ở mép nên lùi vào
    for l in np.unique(lay): f = tri[lay == l]; m, j = np.unique(f, return_inverse=True); add(W[m], j.reshape(-1, 3), RELIEF, np.repeat(N[None], len(m), 0), np.stack([np.clip(u[m] - l, .0008, .9992), X[m, 1] * K / 1024], 1), l, t=(.42, .13, .03), name='phù điêu')
    f3 = lambda x, back: O + T * (x[:, :1] - tm) + np.array([0, 1., 0]) * x[:, 1:] + N * (prot - (dep if back else 0)); E = p; a_, b_ = f3(E, 0), f3(E, 1); n = len(E); V, F = [], []
    for i in range(n):  # cạnh dày và mặt sau
        j = (i + 1) % n; o = len(V); V += [a_[i], b_[i], b_[j], a_[j]]; F += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
    add(V, F, WHITE, t=(1, 1, 1)); dl = Delaunay(E); tr = dl.simplices; tr = tr[path.contains_points(E[tr].mean(1))]; ar = x2(E[tr[:, 1]] - E[tr[:, 0]], E[tr[:, 2]] - E[tr[:, 0]]); tr = np.where((ar > 0)[:, None], tr[:, ::-1], tr); add(b_, tr, WHITE, t=(1, 1, 1))
arc = [(6.25 * np.cos(a), 4.2 + 6.25 * np.sin(a)) for a in np.linspace(0, np.pi, 21)]
tam([(-2.75, 0), (2.75, 0), (2.75, 4.3), (2.40, 4.6), (1.62, 10.2), (1.42, 10.95), (-1.42, 10.95), (-1.62, 10.2), (-2.40, 4.6), (-2.75, 4.3)], .95, 0, 1); tam([(-6.25, 0), (6.25, 0)] + arc, .25, 0, 1)
for s_ in (1, -1):
    tam([(5.6, 0), (10.4, 0), (10.2, 7.6), (9.3, 9.3), (8.2, 9.6), (7.0, 7.9), (6.2, 7.2), (5.7, 6.4)], .80, 9, s_); tam([(9.6, 0), (13.4, 0), (13.4, 8.3), (11.2, 7.4), (9.6, 7.0)], .10, 0, s_); tam([(12.2, 0), (15.6, 0), (15.6, 8.4), (14.4, 10.2), (13.2, 10.0), (12.4, 8.8)], 1.0, -8, s_)
    tam([(15.0, 0), (26.2, 0), (26.2, 9.7), (24.0, 9.3), (20.0, 8.3), (16.4, 7.3), (15.0, 6.9)], .30, 3, s_); tam([(17.2, 0), (25.0, 0), (25.0, 6.9), (22.5, 6.5), (19.5, 5.6), (17.8, 5.0), (17.2, 4.6)], 1.05, -4, s_); tam([(24.6, 0), (27.6, 0), (27.6, 8.9), (26.9, 10.3), (25.6, 10.6), (24.9, 9.6)], 1.35, 10, s_); tam([(27.2, 0), (28.0, 0), (29.0, 3.1), (28.5, 8.2), (27.6, 9.2), (27.2, 9.0)], .70, -14, s_)

# ---- thềm: mặt trên, tường chắn, bậc, bồn cây hai bên bậc
def ban(poly, y, k, step=0): p = np.array(poly, float); d = Delaunay(p); path = Path(p); tr = d.simplices[path.contains_points(p[d.simplices].mean(1))]; V = np.stack([p[:, 0], np.full(len(p), y), p[:, 1]], 1); n = np.cross(V[tr[:, 1]] - V[tr[:, 0]], V[tr[:, 2]] - V[tr[:, 0]])[:, 1]; add(V, np.where((n < 0)[:, None], tr[:, ::-1], tr), k, t=(1, 1, 1))
def tuong(poly, y0, y1, k, dong=False):  # tường đứng theo đường gấp khúc, mặt ngoài ở bên phải chiều đi
    p = np.array(poly, float); V, F = [], []
    for a, b in zip(p, np.roll(p, -1, 0) if dong else p[1:]):
        if a is p[-1] and not dong: break
        o = len(V); V += [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]]; F += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
    add(V, F, k, t=(1, 1, 1))
back = [(RC * np.sin(a) * 1.0, ZC - RC * np.cos(a) - 1.6) for a in np.linspace(.66, -.66, 17)]; thềm = [(-XT, Z0), (XT, Z0), (XT, back[0][1])] + back + [(-XT, back[-1][1])]; ban(thềm, T_, PAVE); tuong([(-XT, Z0), (-XS, Z0)], 0, T_, RED); tuong([(XS, Z0), (XT, Z0), (XT, back[0][1])] + back + [(-XT, back[-1][1]), (-XT, Z0)], -.6, T_, RED)
n = 8; st = (Z1 - Z0) / (n - 1)
for i in range(n):  # bậc cao 15 cm: mặt đứng tại mép bậc i, mặt nằm của bậc dưới nối ra trước, mũi bậc nhô 2 cm
    z_, y = Z0 + i * st, T_ * (n - i) / n; add(*quad([-XS, y - T_ / n, z_], [XS, y - T_ / n, z_], [XS, y - .03, z_], [-XS, y - .03, z_]), GREY, t=(1, 1, 1)); add(*quad([-XS, y - .035, z_ + .02], [XS, y - .035, z_ + .02], [XS, y, z_ + .012], [-XS, y, z_ + .012]), GREY, t=(1, 1, 1)); add(*quad([-XS, y, z_ + .012], [XS, y, z_ + .012], [XS, y, z_ - .01], [-XS, y, z_ - .01]), GREY, t=(1, 1, 1))
    if i: add(*quad([-XS, y, z_ - .009], [XS, y, z_ - .009], [XS, y, z_ - st - .01], [-XS, y, z_ - st - .01]), GREY, t=(1, 1, 1))
for s_ in (-1, 1):  # má bậc và bồn cây
    x0, x1 = sorted((s_ * XS, s_ * (XS + .9))); hop(x0, x1, 0, T_ + .12, Z0 - .1, Z1 + .15, RED, .04); x0, x1 = sorted((s_ * (XS + .9), s_ * XT)); hop(x0, x1, 0, .62, Z1 - .35, Z1, RED, .03); hop(*((x1 - .35, x1) if s_ > 0 else (x0, x0 + .35)), 0, .62, Z0, Z1 - .35, RED, .03); ban([(x0, Z0), (x1, Z0), (x1, Z1 - .3), (x0, Z1 - .3)], .50, SOIL)
for s_ in (-1, 1):  # lan can thấp dọc mép thềm phía trước
    x0, x1 = sorted((s_ * (XS + .9), s_ * XT)); hop(x0, x1, T_, T_ + .46, Z0 - .40, Z0, RED, .03)

# ---- sân lát: đa giác thật của sân (đã đo trên ảnh vệ tinh), chia ô để mức chi tiết xa vẫn phẳng
SAN = [(-60, 35.2), (-57.5, 28.2), (-52, 14), (-46, 0), (-38, -14.9), (-31, -21), (-22, -26), (-12, -29.6), (-3.5, -31.2), (6, -30.6), (15, -28), (23.5, -23.5), (34, -18.5), (44.5, -12.5), (51, -5), (56, 3.3), (57.5, 16), (58, 35.2)]
ban(SAN, .06, PAVE); e = np.array(SAN); [hop(0, float(np.hypot(*(b - a))), -.3, .20, -.09, .09, GREY, .02, lambda V, a=a, b=b: np.stack([a[0] + (b - a)[0] / np.hypot(*(b - a)) * V[:, 0] - (b - a)[1] / np.hypot(*(b - a)) * V[:, 2] * -1, V[:, 1], a[1] + (b - a)[1] / np.hypot(*(b - a)) * V[:, 0] - (b - a)[0] / np.hypot(*(b - a)) * V[:, 2]], 1)) for a, b in zip(e[:-1], e[1:])]

# ---- đá khắc thư trên bồn hoa tròn
SX, SZ_ = 25.0, 24.0
def tron(cx, cz, r, h, w, k): xoay([(r, 0), (r, h - .03), (r - .03, h), (r - w, h), (r - w, h - .25)], 40, k, (cx, cz)); xoay([(r - w, h - .12), (.01, h - .10)], 28, SOIL, (cx, cz))
tron(SX, SZ_, 4.6, .78, .42, RED)
def da(cx, cz, y, w, h, d, seed):  # tảng đá xẻ mặt trước, các mặt khác để thô
    g = np.random.default_rng(seed); n = 15; L = np.linspace(-1, 1, n); V, F = [], []
    for ax, sg in ((0, 1), (0, -1), (1, 1), (2, 1), (2, -1)):
        o = len(V)
        for a in L:
            for b in L: p = [0, 0, 0]; p[ax] = sg; p[(ax + 1) % 3] = a; p[(ax + 2) % 3] = b; V.append(p)
        for i in range(n - 1):
            for j in range(n - 1): q0 = o + i * n + j; f = [[q0, q0 + n, q0 + n + 1], [q0, q0 + n + 1, q0 + 1]]; F += f if sg > 0 else [x[::-1] for x in f]
    V = np.array(V, float); u, inv = np.unique(np.round(V, 5), axis=0, return_inverse=True); inv = inv.reshape(-1); X = u.copy(); f = X[:, 2] > .999; gr = g.random((9, 9, 9)); ns = lambda p, c: map_coordinates(gr, ((p * c + 40) % 7).T, order=1) - .5
    X = X * (1 - .10 * (np.abs(u) ** 4).sum(1, keepdims=True) / 3); X *= [w / 2 * 1.08, h / 2 * 1.06, d / 2 * 1.08]; X[:, 1] += h / 2; t = X[:, 1] / h; X[:, 0] *= 1.02 - .10 * t + .06 * np.sin(t * 4.2); X[:, 0] += .10 * t; X[:, 1] += (t > .9) * (.32 * np.sin(X[:, 0] * 2.1 + .7) - .10); X += np.stack([ns(u, 2.1) * .55, ns(u + 5, 2.4) * .30 * (t > .1), ns(u + 9, 2.2) * .55], 1) * np.where(f, .25, 1)[:, None] + np.stack([ns(u, 5.3), ns(u + 3, 5.7), ns(u + 7, 5.1)], 1) * np.where(f, .05, .16)[:, None]; X[f, 2] = d / 2 * .97; X += [cx, y - .15, cz]; W = X[inv]; F = np.array(F); fr = np.all(np.array(V)[F][:, :, 2] > .999, 1); add(W[F[~fr]].reshape(-1, 3), np.arange((~fr).sum() * 3).reshape(-1, 3), STONE, t=(1, .4, .15), name='đá'); Q = W[F[fr]].reshape(-1, 3); add(Q, np.arange(len(Q)).reshape(-1, 3), STONE, uv=np.stack([np.clip((Q[:, 0] - cx) / 3.55 + .5, 0, 1) * .5, np.clip((Q[:, 1] - y) / h, 0, 1) * (683 / 1024)], 1), lay=5, t=(1, .4, .15))
da(SX, SZ_, .66, 3.0, 4.2, 2.5, 4)

# ---- tháp đá: 54 trụ bazan sáu cạnh, cao dần vào giữa
BX, BZ = -25.0, 24.0; tron(BX, BZ, 4.6, .78, .42, RED); r = .43; C = [(r * 1.5 * a, r * np.sqrt(3) * (b + a / 2)) for a in range(-6, 7) for b in range(-6, 7)]; C = sorted(C, key=lambda c: np.hypot(*c) + rn.random() * .12)[:54]
for i, (cx, cz) in enumerate(C):
    d = np.hypot(cx, cz); h = np.clip(7.4 - d * 1.55 + rn.uniform(-.55, .55), 1.3, 7.8); A = np.arange(6) * np.pi / 3 + rn.uniform(-.05, .05); rr = r * rn.uniform(.93, 1.0); tl = np.array([cx, cz]) * .018 + rn.uniform(-.012, .012, 2); lo = np.stack([cx + np.cos(A) * rr, np.full(6, .5), cz + np.sin(A) * rr], 1); hi = lo + [tl[0] * h, 0, tl[1] * h]; hi[:, 1] = .66 + h + .05 * np.sin(A + i); V = np.concatenate([lo, hi]) + [BX, 0, BZ]; F = [[j + 6, (j + 1) % 6 + 6, (j + 1) % 6] for j in range(6)] + [[j + 6, (j + 1) % 6, j] for j in range(6)] + [[6, 7 + k + 1, 7 + k] for k in range(4)]; add(V, F, BASALT, t=(1, 1, 1))

# ---- chậu cảnh trên thềm: vị trí ghi ra cho phần trồng cây
CHAU = [(s_ * x, z_, q_) for s_ in (-1, 1) for x, z_, q_ in ((9.5, -9.5, 1.15), (15.5, -7.8, 1.0), (21.0, -5.2, 1.15), (26.2, -1.2, 1.0), (7.0, 7.6, .85), (16.5, 8.2, .85), (26.0, 8.0, .85))]
for x, z_, q_ in CHAU: hop(x - .78 * q_, x + .78 * q_, T_, T_ + .42, z_ - .78 * q_, z_ + .78 * q_, RED, .03); y = T_ + .42; xoay([(.52 * q_, y), (.56 * q_, y + .06), (.72 * q_, y + .30 * q_), (.90 * q_, y + .66 * q_), (.97 * q_, y + .84 * q_), (1.03 * q_, y + .87 * q_), (1.03 * q_, y + .95 * q_), (.90 * q_, y + .95 * q_), (.88 * q_, y + .84 * q_)], 26, POT, (x, z_)); xoay([(.89 * q_, y + .87 * q_), (.01, y + .90 * q_)], 18, SOIL, (x, z_))

meta, blob, tot = [], bytearray(), 0
for p in P:
    e = {}
    for k_, a, t in (('p', p['V'], 'f4'), ('n', p['N'], 'f4'), ('u', p['uv'], 'f4'), ('i', p['F'], 'u4')): b = np.ascontiguousarray(a).astype(t).tobytes(); e[k_] = [len(blob), len(b) // 4]; blob += b
    meta.append(dict(e, k=int(p['k']), lay=int(p['lay']), t=list(p['t']), name=p['name'])); tot += len(p['F'])
json.dump(dict(parts=meta, info=dict(T=T_, Z0=Z0, Z1=Z1, XT=XT, XS=XS, back=[[round(float(a), 2) for a in q_] for q_ in back], san=SAN, chau=[[round(float(v), 2) for v in c] for c in CHAU], da=[SX, SZ_], thap=[BX, BZ])), open(D + '/quang_truong.json', 'w')); open(D + '/quang_truong.bin', 'wb').write(blob); print('phần', len(P), 'tam giác', tot, {k_: sum(len(p['F']) for p in P if p['k'] == k_) for k_ in range(11)})
