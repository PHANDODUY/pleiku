#!/usr/bin/env python3
"""Phù điêu đá phía sau tượng đài: bản đồ độ cao 58 × 11 m vẽ hoàn toàn bằng công thức (người, voi, nhà rông, cồng chiêng, cây, núi, hoa văn), không dùng ảnh ngoài.
Ghi tools/cache/landmarks/phu_dieu.npy (độ nổi, m) và tools/cache/pack/quangtruong/{A,N}NN.png: 5 lớp phù điêu + 1 lớp chữ khắc.
  tools/cache/venv/bin/python tools/landmarks/relief.py [--xem=ảnh.png]"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur, map_coordinates
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/../cache/landmarks'; PK = HERE + '/../cache/pack/quangtruong'; os.makedirs(OUT, exist_ok=True); os.makedirs(PK, exist_ok=True)
SZ, LW, NL = 1024, 11.6, 5; K = SZ / LW; UW, VH = LW * NL, 11.0; W, Hh = SZ * NL, int(VH * K)   # điểm ảnh mỗi mét, bề ngang, bề cao
H = np.zeros((Hh, W), np.float32); R = np.random.default_rng(7); TAU = 2 * np.pi

def win(u0, u1, v0, v1):  # cửa sổ điểm ảnh; hàng 0 là chân tường
    i0, i1 = max(0, int(u0 * K) - 2), min(W, int(u1 * K) + 3); j0, j1 = max(0, int(v0 * K) - 2), min(Hh, int(v1 * K) + 3)
    if i1 <= i0 or j1 <= j0: return None
    return slice(j0, j1), slice(i0, i1), (np.arange(i0, i1) + .5)[None] / K, (np.arange(j0, j1) + .5)[:, None] / K
def put(w, d, L, A, r):  # đắp khối có mép bo tròn: d khoảng cách tới mép (dương ở trong), L nền, A độ dày
    t = np.clip(d / r, 0, 1); h = np.where(d > 0, L + A * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)), -1).astype(np.float32); H[w[0], w[1]] = np.maximum(H[w[0], w[1]], h)
def cap(p, q, r0, r1, L, A, r=None):  # thanh thuôn hai đầu tròn
    m = max(r0, r1); w = win(min(p[0], q[0]) - m, max(p[0], q[0]) + m, min(p[1], q[1]) - m, max(p[1], q[1]) + m)
    if w is None: return
    x, y = w[2] - p[0], w[3] - p[1]; dx, dy = q[0] - p[0], q[1] - p[1]; t = np.clip((x * dx + y * dy) / (dx * dx + dy * dy + 1e-9), 0, 1); put(w, r0 + (r1 - r0) * t - np.hypot(x - dx * t, y - dy * t), L, A, r or m)
def curve(P, Rr, L, A, r=None):
    for i in range(len(P) - 1): cap(P[i], P[i + 1], Rr[i], Rr[i + 1], L, A, r)
def ell(c, a, b, L, A, rot=0., r=None):
    m = max(a, b); w = win(c[0] - m, c[0] + m, c[1] - m, c[1] + m)
    if w is None: return
    x, y = w[2] - c[0], w[3] - c[1]; X, Y = x * np.cos(rot) + y * np.sin(rot), -x * np.sin(rot) + y * np.cos(rot); put(w, (1 - np.sqrt((X / a) ** 2 + (Y / b) ** 2)) * min(a, b), L, A, r or min(a, b))
def poly(P, L, A, r=.06):
    P = np.asarray(P, float); w = win(P[:, 0].min(), P[:, 0].max(), P[:, 1].min(), P[:, 1].max())
    if w is None: return
    s = 2; im = Image.new('L', ((w[1].stop - w[1].start) * s, (w[0].stop - w[0].start) * s)); ImageDraw.Draw(im).polygon([((x * K - w[1].start) * s, (y * K - w[0].start) * s) for x, y in P], fill=255); d = edt(np.asarray(im) > 0)[::s, ::s] / (K * s); put(w, d, L, A, r)
def line(P, wd, dp):  # rãnh khắc
    for p, q in zip(P[:-1], P[1:]):
        m = wd * 1.6; w = win(min(p[0], q[0]) - m, max(p[0], q[0]) + m, min(p[1], q[1]) - m, max(p[1], q[1]) + m)
        if w is None: continue
        x, y = w[2] - p[0], w[3] - p[1]; dx, dy = q[0] - p[0], q[1] - p[1]; t = np.clip((x * dx + y * dy) / (dx * dx + dy * dy + 1e-9), 0, 1); d = np.hypot(x - dx * t, y - dy * t); G[w[0], w[1]] = np.maximum(G[w[0], w[1]], dp * np.exp(-(d / wd) ** 2 * 1.5))
G = np.zeros_like(H)
def flush():  # khắc rãnh vào khối vừa đắp rồi xoá bảng rãnh, để hình phía trước không bị rãnh của hình phía sau cắt qua
    global G; np.subtract(H, G, out=H); G[:] = 0
arc = lambda c, r, a0, a1, n=24: [(c[0] + r * np.cos(a), c[1] + r * np.sin(a)) for a in np.linspace(a0, a1, n)]

# ---- người
def nguoi(u, v, s, f, tay, chan, L, nu=False, do=None, ng=0., A=.13):
    """s cao (m); f hướng mặt (+1 sang phải); tay, chan: [(góc vai, góc khuỷu)×2] tính từ phương thẳng đứng xuống; do: đồ cầm; ng: ngả người"""
    P = lambda a, l: np.array([np.sin(a) * l * f, -np.cos(a) * l]); hg = np.array([u, v + s * .50]); vai = hg + np.array([np.sin(ng) * f, np.cos(ng)]) * s * .315; co = vai + np.array([np.sin(ng) * f, 1]) * s * .055; dau = co + np.array([.012 * f, .070]) * s; k = s
    # chân sau, tay sau nằm thấp hơn một lớp
    for i, (a, b) in enumerate(chan):
        o = L if i else L - .035; g = hg + [(.030 if i else -.030) * k * f, 0] + P(a, .245 * k); c = g + P(b, .235 * k)
        if not nu: cap(hg + [(.030 if i else -.030) * k * f, 0], g, .058 * k, .042 * k, o, A * .85); cap(g, c, .044 * k, .026 * k, o, A * .75)
        cap(c, c + np.array([.070 * f, -.012]) * k, .023 * k, .017 * k, o, A * .55)
    def tayve(i):
        a, b = tay[i]; o = L + .02 if i else L - .03; S = vai + np.array([(.050 if i else -.045) * k * f, -.008 * k]); E = S + P(a, .165 * k); h = E + P(b, .150 * k); cap(S, E, .036 * k, .029 * k, o, A * .8); cap(E, h, .029 * k, .020 * k, o, A * .7); ell(h, .026 * k, .026 * k, o + .01, A * .7); return h
    h0 = tayve(0)
    if do and do.get('gui'):  # gùi đeo lưng
        c = vai + np.array([-.115 * f, -.11]) * k; poly([c + np.array([-.075, .11]) * k, c + np.array([.075, .11]) * k, c + np.array([.050, -.12]) * k, c + np.array([-.050, -.12]) * k], L - .02, A * .9, .05)
        for q in range(5): line([c + np.array([-.075 + q * .003, .09 - q * .045]) * k, c + np.array([.075 - q * .003, .09 - q * .045]) * k], .012, .020)
    # thân
    poly([hg + np.array([-.060, -.01]) * k, hg + np.array([.060, -.01]) * k, vai + np.array([.088, -.015]) * k, vai + np.array([.055, .032]) * k, vai + np.array([-.055, .032]) * k, vai + np.array([-.088, -.015]) * k], L, A, .062 * k); cap(vai, dau, .030 * k, .030 * k, L, A * .7)
    if nu:  # váy có hoa văn ngang, áo chui đầu
        w0, w1 = .070 * k, (.105 + .10 * abs(np.sin(chan[1][0]))) * k; b = v + .115 * k; sh = np.sin(chan[1][0]) * .10 * k * f; poly([hg + [-w0, .02 * k], hg + [w0, .02 * k], [u + sh + w1, b], [u + sh - w1, b]], L + .012, A * .95, .060 * k)
        for t in (.12, .55, .64, .73, .92): y = hg[1] + (b - hg[1]) * t; ww = w0 + (w1 - w0) * t; cx = u + sh * t; line([(cx - ww, y), (cx + ww, y)], .014, .022)
        for q in np.linspace(-.85, .85, 7): y0, y1 = hg[1] + (b - hg[1]) * .56, hg[1] + (b - hg[1]) * .72; ww = w0 + (w1 - w0) * .64; line([(u + sh * .6 + (q - .10) * ww, y0), (u + sh * .6 + q * ww, y1), (u + sh * .6 + (q + .10) * ww, y0)], .010, .018)
    else:  # khố
        poly([hg + np.array([-.064, .025]) * k, hg + np.array([.064, .025]) * k, hg + np.array([.058, -.035]) * k, hg + np.array([-.058, -.035]) * k], L + .015, A, .03); poly([hg + np.array([-.030 + .01 * f, .01]) * k, hg + np.array([.030 + .01 * f, .01]) * k, hg + np.array([.026 + .02 * f, -.175]) * k, hg + np.array([-.034 + .02 * f, -.175]) * k], L + .025, A * .95, .03)
        for t in (.10, .14): line([hg + np.array([-.03, -t]) * k, hg + np.array([.045 * f, -t]) * k], .010, .018)
        line([vai + np.array([.0, -.02]) * k, hg + np.array([.0, .08]) * k], .014, .012); line([vai + np.array([-.055, -.075]) * k, vai + np.array([0, -.092]) * k, vai + np.array([.055, -.075]) * k], .013, .012)
    # đầu, tóc, khăn
    ell(dau, .056 * k, .070 * k, L + .012, A); ell(dau + np.array([-.012 * f, .018]) * k, .062 * k, .062 * k, L + .002, A * .95); cap(dau + np.array([.046 * f, .0]) * k, dau + np.array([.060 * f, -.012]) * k, .012 * k, .008 * k, L + .02, A * .6); line([dau + np.array([-.06 * f, .012]) * k, dau + np.array([0, .030]) * k, dau + np.array([.052 * f, .030]) * k], .012, .020); line([dau + np.array([.018 * f, .006]) * k, dau + np.array([.040 * f, .006]) * k], .009, .016); line([dau + np.array([.024 * f, -.034]) * k, dau + np.array([.048 * f, -.032]) * k], .008, .014)
    if nu: ell(dau + np.array([-.066 * f, .008]) * k, .032 * k, .032 * k, L, A * .8)
    h1 = tayve(1)
    if do:
        if 'chieng' in do: chieng(h1 + np.array([.02 * f, -do['chieng'] * .75]), do['chieng'], L + .06); ell(h1, .026 * k, .026 * k, L + .10, A * .7)
        if 'giao' in do: cap(h1 + np.array([0, -.62 * k]), h1 + np.array([0, .62 * k]), .012 * k, .012 * k, L + .05, .05); poly([h1 + np.array([-.024, .60]) * k, h1 + np.array([.024, .60]) * k, h1 + np.array([0, .74]) * k], L + .05, .06, .02)
        if 'khien' in do: chieng(h0 + np.array([.03 * f, 0]), do['khien'], L + .05, 0)
        if 'chay' in do: c = (h0 + h1) / 2; cap(c + np.array([0, -.62 * k]), c + np.array([0, .40 * k]), .020 * k, .020 * k, L + .06, .06); cap(c + np.array([0, -.64 * k]), c + np.array([0, -.44 * k]), .030 * k, .030 * k, L + .06, .07)
        if 'bong' in do:  # bó lúa, cành cà phê
            for a in np.linspace(-.5, .5, 7): q = h1 + np.array([np.sin(a) * .16, np.cos(a) * .17]) * k; cap(h1, q, .008 * k, .012 * k, L + .05, .05); ell(q, .020 * k, .030 * k, L + .06, .05, -a)
    flush()
def chieng(c, r, L, num=1):  # cồng, chiêng, khiên: đĩa tròn nhiều vành, núm giữa
    ell(c, r, r, L, .075, 0, .06); q = [(.80, .016, .022), (.55, .012, .016)]
    for t, wd, dp in q: line(arc(c, r * t, 0, TAU, 26), wd, dp)
    if num: ell(c, r * .26, r * .26, L + .035, .085)
    else:
        for a in np.linspace(0, TAU, 9)[:-1]: line([(c[0] + np.cos(a) * r * .2, c[1] + np.sin(a) * r * .2), (c[0] + np.cos(a) * r * .52, c[1] + np.sin(a) * r * .52)], .012, .016)
DAN = lambda t: ([(1.9 + .25 * np.sin(t), 2.5), (-1.9 - .2 * np.sin(t * 2), -2.4)], [(-.16, .02), (.30, -.20)])   # hai tay giơ, múa xoang
NAM = lambda t: ([(1.25, 1.75), (-1.25, -1.75)], [(-.14, .06), (.24, -.12)])                                         # nắm tay nhau
DI = lambda t: ([(-.35, -.10), (.45, .95)], [(-.34, -.44), (.36, .10)])                                                # đi
DANH = lambda t: ([(.55, 1.55), (.85, 1.30)], [(-.24, -.18), (.26, .05)])                                             # một tay giữ chiêng, một tay đánh

# ---- vật, nhà, cây, núi
def voi(u, v, s, f, L, nguoi_cuoi=True):
    P = lambda x, y: np.array([u + x * s * f, v + y * s])
    for x, o in ((-.38, -.04), (.30, -.04), (-.26, .03), (.42, .03)): cap(P(x, .46), P(x - .01, .10), .125 * s, .088 * s, L + o, .16); cap(P(x, .10), P(x + .01, .05), .095 * s, .100 * s, L + o, .15); [line([P(x - .07 + q * .05, .045), P(x - .06 + q * .05, .015)], .014, .02) for q in range(4)]
    ell(P(-.02, .64), .50 * s, .315 * s, L, .26, .04 * f); ell(P(-.36, .58), .22 * s, .26 * s, L, .24); curve([P(-.53, .66), P(-.60, .50), P(-.60, .34)], [.022 * s, .016 * s, .012 * s], L, .08); ell(P(-.60, .30), .022 * s, .045 * s, L, .07)
    ell(P(.56, .82), .205 * s, .225 * s, L + .04, .24); ell(P(.60, .97), .13 * s, .10 * s, L + .04, .20); curve([P(.70, .74), P(.82, .56), P(.84, .36), P(.80, .19), P(.88, .11), P(.95, .17)], [.115 * s, .088 * s, .066 * s, .050 * s, .040 * s, .030 * s], L + .05, .18)
    for t in np.linspace(.70, .20, 11): x = np.interp(t, [.19, .36, .56, .74], [.80, .84, .82, .70]); line([P(x - .08, t), P(x + .08, t + .012)], .011, .016)
    curve([P(.70, .66), P(.84, .56), P(.98, .60)], [.030 * s, .024 * s, .008 * s], L + .13, .08); poly([P(.44, .98), P(.33, .94), P(.27, .76), P(.33, .56), P(.43, .55), P(.52, .70), P(.54, .88)], L + .13, .10, .07 * s); line([P(.41, .92), P(.35, .76), P(.40, .60)], .014, .018); ell(P(.655, .86), .020 * s, .016 * s, L + .20, .06)
    poly([P(-.24, .97), P(.20, .97), P(.26, .60), P(-.28, .60)], L + .10, .15, .05)   # tấm thổ cẩm trên lưng
    for t in (.66, .72, .90): line([P(-.27, t), P(.25, t)], .013, .020)
    for q in np.linspace(-.24, .18, 8): line([P(q, .74), P(q + .025, .88), P(q + .05, .74)], .011, .018)
    flush()
    if nguoi_cuoi: nguoi(*P(.02, .74), s * .62, f, [(.6, 1.6), (.9, 1.9)], [(1.35, .1), (1.45, .0)], L + .12, do={'giao': 1})
def trau(u, v, s, f, L):
    P = lambda x, y: np.array([u + x * s * f, v + y * s])
    for x, o in ((-.42, -.03), (.26, -.03), (-.32, .03), (.36, .03)): cap(P(x, .42), P(x - .02, .20), .085 * s, .050 * s, L + o, .12); cap(P(x - .02, .20), P(x, .03), .046 * s, .050 * s, L + o, .11)
    ell(P(-.04, .60), .52 * s, .235 * s, L, .20, -.02 * f); ell(P(-.40, .60), .17 * s, .20 * s, L, .19); ell(P(.34, .62), .20 * s, .20 * s, L, .19); cap(P(.40, .64), P(.62, .66), .125 * s, .100 * s, L + .02, .18); cap(P(.62, .68), P(.80, .50), .095 * s, .060 * s, L + .04, .18); curve([P(.60, .78), P(.50, .92), P(.66, 1.02)], [.038 * s, .030 * s, .008 * s], L + .06, .09); curve([P(.66, .78), P(.86, .86), P(.90, 1.02)], [.038 * s, .028 * s, .008 * s], L + .09, .09); curve([P(-.57, .64), P(-.63, .44), P(-.62, .24)], [.020 * s, .014 * s, .012 * s], L, .07); ell(P(.70, .62), .015 * s, .013 * s, L + .17, .05); flush()
def cay(u, v, h, L, r=1.):  # cây tán tròn: thân uốn, tán nhiều búi
    curve([(u, v), (u + .06 * h * (R.random() - .5), v + h * .28), (u + .10 * h * (R.random() - .5), v + h * .55)], [.050 * h, .034 * h, .022 * h], L, .12)
    for _ in range(int(15 * r)): a, q = R.random() * TAU, R.random() ** .5; c = (u + np.cos(a) * q * h * .27 * r, v + h * .72 + np.sin(a) * q * h * .19); ell(c, h * (.085 + .05 * R.random()), h * (.070 + .035 * R.random()), L + .03 * R.random(), .10); [line(arc((c[0] + (R.random() - .5) * .1 * h, c[1] + (R.random() - .5) * .08 * h), h * .026, 0, np.pi, 6), .010, .018) for _ in range(5)]
    flush()
def nharong(u, v, w, h, L):  # nhà rông mái cao hình lưỡi rìu
    P = lambda x, y: (u + x * w / 2, v + y * h)
    for x in np.linspace(-.72, .72, 6): cap(P(x, 0), P(x, .24), .045 * w / 4, .045 * w / 4, L, .10)
    poly([P(-.95, .215), P(.95, .215), P(.95, .25), P(-.95, .25)], L + .06, .08, .03); poly([P(-.78, .25), P(.78, .25), P(.78, .41), P(-.78, .41)], L, .10, .04)
    for x in np.linspace(-.74, .74, 13): line([P(x, .255), P(x, .40)], .016, .030)
    for y in (.29, .33, .37): line([P(-.76, y), P(.76, y)], .012, .020)
    poly([P(-.16, .25), P(.16, .25), P(.16, .39), P(-.16, .39)], L - .02, .03, .02)
    t = np.linspace(0, 1, 12); wd = lambda q: 1.02 - .46 * q ** .72 + .06 * np.sin(q * np.pi); poly([P(-wd(q), .385 + .575 * q) for q in t] + [P(wd(q), .385 + .575 * q) for q in t[::-1]], L + .12, .16, .16)
    for y in np.linspace(.41, .93, 17): q = (y - .385) / .575; line([P(-wd(q) * .98, y), P(wd(q) * .98, y)], .012, .015)
    for _ in range(150): q = R.random(); x = (R.random() * 2 - 1) * wd(q) * .95; y = .385 + .575 * q; line([P(x, y), P(x * .99, y - .03)], .008, .012)
    for x0 in (-.60, 0, .60):  # hoa văn trên mái
        for k in range(4): y = .50 + k * .09; line([P(x0 * (1 - k * .10) - .10, y), P(x0 * (1 - k * .10), y + .04), P(x0 * (1 - k * .10) + .10, y), P(x0 * (1 - k * .10), y - .04), P(x0 * (1 - k * .10) - .10, y)], .020, .035)
    for x in np.linspace(-.54, .54, 13): cap(P(x, .955), P(x * 1.04, .995 + .010 * (1 - abs(x))), .035, .018, L + .13, .08)
    poly([P(-.09, 0), P(.09, 0), P(.06, .25), P(-.06, .25)], L + .08, .06, .03); [line([P(-.085, y), P(.085, y)], .016, .030) for y in np.linspace(.03, .22, 7)]; flush()
def nui(P, L, A=.05, n=5):  # dãy núi mỏng, có nếp
    P = np.asarray(P, float); poly([(P[0, 0], 0)] + [tuple(p) for p in P] + [(P[-1, 0], 0)], L, A, .10)
    for k in range(1, n): line([(x + .25 * k, y - .42 * k - .12 * np.sin(x * 2 + k)) for x, y in P], .022, .022)
    flush()
def may(u, v, s, L):  # cuộn mây
    for c, r in (((u, v), .5), ((u + .75 * s, v + .12 * s), .62), ((u + 1.6 * s, v), .48)):
        ell(c, r * s, r * s * .8, L, .06, 0, .10); a = np.linspace(0, 2.6 * TAU / 2, 26); line([(c[0] + np.cos(t) * r * s * (.86 - t * .085), c[1] + np.sin(t) * r * s * .8 * (.86 - t * .085)) for t in a], .022, .030)
    cap((u - .8 * s, v - .30 * s), (u + 2.4 * s, v - .30 * s), .10 * s, .06 * s, L, .05); flush()
def ghe(u, v, s, L):  # ghè rượu cần
    poly([(u - .16 * s, v), (u + .16 * s, v), (u + .30 * s, v + .42 * s), (u + .22 * s, v + .70 * s), (u + .13 * s, v + .78 * s), (u + .17 * s, v + .88 * s), (u - .17 * s, v + .88 * s), (u - .13 * s, v + .78 * s), (u - .22 * s, v + .70 * s), (u - .30 * s, v + .42 * s)], L, .16, .16 * s); [line([(u - .3 * s, v + y * s), (u + .3 * s, v + y * s)], .013, .020) for y in (.40, .46, .66)]
    for a in (-.35, .1, .45): curve([(u, v + .85 * s), (u + np.sin(a) * .5 * s, v + 1.35 * s), (u + np.sin(a) * 1.0 * s, v + 1.45 * s)], [.014, .013, .012], L + .02, .04)
    flush()
def neu(u, v, h, L):  # cây nêu
    cap((u, v), (u, v + h), .055, .030, L, .08)
    for k in range(5): y = v + h * (.30 + k * .145); r = .34 - k * .045; poly([(u - r, y), (u, y + r * .75), (u + r, y), (u, y - r * .75)], L + .02, .06, .05); line([(u - r * .6, y), (u, y + r * .45), (u + r * .6, y), (u, y - r * .45), (u - r * .6, y)], .014, .025)
    for s in (-1, 1): curve([(u, v + h * .98), (u + s * .45, v + h * 1.03), (u + s * .85, v + h * .88)], [.028, .022, .012], L, .05); [cap((u + s * x, v + h * y), (u + s * x, v + h * y - .32), .010, .026, L, .04) for x, y in ((.45, 1.03), (.65, .97), (.85, .88))]
    flush()
def chim(u, v, s, f, L): curve([(u, v), (u - .42 * s * f, v + .34 * s), (u - .95 * s * f, v + .22 * s)], [.07 * s, .10 * s, .015 * s], L, .06); curve([(u, v), (u + .22 * s * f, v + .42 * s), (u - .10 * s * f, v + .85 * s)], [.07 * s, .09 * s, .012 * s], L, .06); curve([(u - .55 * s * f, v - .12 * s), (u, v), (u + .42 * s * f, v + .06 * s), (u + .70 * s * f, v + .02 * s)], [.02 * s, .075 * s, .045 * s, .010 * s], L + .02, .07); flush()
def san(u, v, w, h, L):  # nhà sàn dài
    P = lambda x, y: (u + x * w / 2, v + y * h)
    for x in np.linspace(-.85, .85, 7): cap(P(x, 0), P(x, .32), .05, .05, L, .08)
    poly([P(-.95, .30), P(.95, .30), P(.90, .62), P(-.90, .62)], L, .10, .05); [line([P(x, .32), P(x, .60)], .014, .024) for x in np.linspace(-.88, .88, 15)]; poly([P(-1.12, .56), P(1.12, .56), P(.86, 1.), P(-.86, 1.)], L + .08, .12, .10); [line([P(-1.05, y), P(1.05, y)], .012, .015) for y in np.linspace(.60, .95, 8)]; flush()
def hoavan(u0, u1, v, h, L=0.):  # dải hoa văn thổ cẩm
    poly([(u0, v), (u1, v), (u1, v + h), (u0, v + h)], L, .05, .03); n = int((u1 - u0) / (h * 1.1)); s = (u1 - u0) / n; [line([(u0, v + h * t), (u1, v + h * t)], .016, .030) for t in (.12, .88)]
    for i in range(n):
        x = u0 + (i + .5) * s
        for r in (.36, .19): line([(x - r * s, v + h / 2), (x, v + h * (.5 + r * .92)), (x + r * s, v + h / 2), (x, v + h * (.5 - r * .92)), (x - r * s, v + h / 2)], .015, .028)
        line([(x + s * .5, v + h * .2), (x + s * .5, v + h * .8)], .012, .022)
    flush()

def doi(u0, u1, v0, v1, L):  # gò đồi thoải, có vệt cỏ
    t = np.linspace(0, 1, 18); top = lambda q: v0 + (v1 - v0) * np.sin(np.pi * q) ** .7; poly([(u0 + (u1 - u0) * q, top(q)) for q in t] + [(u1, .4), (u0, .4)], L, .07, .16)
    for _ in range(int((u1 - u0) * 9)): q = R.random(); x, y = u0 + (u1 - u0) * q, max(.9, top(q) - .10 - R.random() ** 1.5 * 1.9); [line([(x, y), (x + a * .10, y + .17)], .012, .024) for a in (-.7, 0, .7)]
    flush()
def ruong(u0, u1, v, h, L):  # ruộng bậc thang
    for k in range(5): y = v + h * k / 5; line([(x, y + .10 * np.sin(x * 1.7 + k * 1.3)) for x in np.linspace(u0, u1, 16)], .022, .035)
    flush()
def lua(u, v, s, L):  # bếp lửa
    for a in (-.5, -.2, .1, .4): curve([(u + a * .4 * s, v), (u + a * .7 * s, v + .35 * s), (u + a * .3 * s, v + (.75 - abs(a) * .5) * s)], [.09 * s, .08 * s, .01], L, .10)
    cap((u - .4 * s, v), (u + .4 * s, v + .06 * s), .06 * s, .06 * s, L + .03, .08); cap((u + .4 * s, v), (u - .4 * s, v + .06 * s), .06 * s, .06 * s, L + .05, .08); flush()

# ---- bố cục: giữa là vòm mặt trời và nhà rông, hai cánh là đời sống và lễ hội
C = UW / 2
nui([(0, 6.6), (2.2, 8.8), (4.5, 7.4), (7.2, 8.9), (10.0, 7.0), (12.8, 8.2), (15.6, 9.0), (18.5, 7.2), (21, 7.6), (23, 6.4)], 0, .05); nui([(35, 6.4), (37.2, 7.6), (39.8, 7.1), (42.6, 9.0), (45.6, 7.9), (48.4, 7.0), (51, 8.8), (54, 7.6), (56, 8.7), (58, 6.8)], 0, .05)
for u, v, s in ((2.0, 8.7, .8), (9.6, 8.6, .9), (18.6, 8.4, .7), (39.0, 8.4, .7), (47.6, 8.3, .9), (53.8, 8.8, .7)): may(u, v, s, .03)
for u, v, s, f in ((6.4, 9.2, 1.0, 1), (7.8, 9.6, .8, 1), (14.0, 9.3, .9, 1), (44.6, 9.3, .9, -1), (50.4, 9.5, 1.0, -1), (52.0, 9.1, .8, -1)): chim(u, v, s, f, .04)
# vòm giữa: các vành trống đồng
for r, wd in ((6.05, .05), (5.55, .04), (4.85, .04), (4.35, .04)): line(arc((C, 4.2), r, -.1, np.pi + .1, 70), wd, .06)
for i in range(46): a = np.pi * (i + .5) / 46; c = np.array([C, 4.2]) + np.array([np.cos(a), np.sin(a)]) * 5.80; t = np.array([-np.sin(a), np.cos(a)]); n = np.array([np.cos(a), np.sin(a)]); poly([c - t * .15 - n * .16, c + t * .15 - n * .16, c + n * .18], .02, .05, .04)
for i in range(30): a = np.pi * (i + .5) / 30; c = np.array([C, 4.2]) + np.array([np.cos(a), np.sin(a)]) * 5.20; ell(c, .20, .20, .02, .06, 0, .05); line(arc(c, .10, 0, TAU, 12), .014, .03)
for i in range(18): a = np.pi * (i + .5) / 18; p = np.array([C, 4.6]); n = np.array([np.cos(a), np.sin(a)]); t = np.array([-n[1], n[0]]); poly([p + n * 2.0 - t * .20, p + n * 2.0 + t * .20, p + n * 4.0], .01, .06, .08)
flush(); nharong(C, 1.2, 4.6, 8.9, .16)
for s in (-1, 1): cay(C + s * 4.6, 1.6, 5.4, .06, .95); ghe(C + s * 1.75, 1.1, .95, .30); ghe(C + s * 2.45, 1.0, .80, .32)
# cánh trái: tầng xa
for a in ((-.6, 5.2, 3.0, 4.7), (4.4, 10.4, 3.0, 4.6), (9.6, 17.2, 3.0, 4.9), (15.6, 22.6, 2.6, 4.2), (35.4, 42.4, 2.6, 4.2), (40.8, 48.4, 3.0, 4.9), (47.6, 53.6, 3.0, 4.6), (52.8, 58.6, 3.0, 4.7)): doi(*a, .0)
for u0, u1, v in ((.2, 6.6, 6.2), (9.6, 15.4, 6.6), (43.0, 48.6, 6.6), (51.6, 57.8, 6.2)): ruong(u0, u1, v, 1.5, .0)
san(3.4, 4.7, 4.2, 2.6, .05); cay(6.9, 4.5, 4.3, .06); cay(.8, 4.4, 4.2, .05); san(12.4, 4.9, 4.4, 2.6, .05); cay(9.6, 4.4, 4.1, .06); cay(16.0, 4.6, 4.2, .07); cay(20.6, 3.4, 5.0, .05, 1.1)
san(54.6, 4.7, 4.2, 2.6, .05); cay(51.4, 4.4, 4.3, .06); cay(57.2, 4.4, 4.2, .05); san(45.6, 4.9, 4.4, 2.6, .05); cay(48.6, 4.4, 4.1, .06); cay(42.0, 4.6, 4.2, .07); cay(37.4, 3.4, 5.0, .05, 1.1)
for u, f in ((17.8, 1), (18.7, -1), (19.6, 1)): nguoi(u, 4.1, 2.0, f, *DAN(u), .10, nu=True)
for u, f in ((38.4, -1), (39.3, 1), (40.2, -1)): nguoi(u, 4.1, 2.0, f, *DAN(u), .10, nu=True)
for u in (1.6, 2.7): nguoi(u, 3.5, 1.9, 1, *DI(u), .10, nu=u < 2, do={'gui': 1})
for u in (56.4, 55.3): nguoi(u, 3.5, 1.9, -1, *DI(u), .10, nu=u > 56, do={'gui': 1})
for i, u in enumerate((9.2, 10.15, 11.1, 12.05, 13.0, 13.95)): nguoi(u, 3.65 + .12 * np.sin(i), 1.85, 1 if i % 2 else -1, *(DAN(i) if i % 3 else NAM(i)), .10, nu=i % 2 == 0)
for i, u in enumerate((44.8, 45.75, 46.7, 47.65, 48.6, 49.55)): nguoi(u, 3.65 + .12 * np.sin(i), 1.85, -1 if i % 2 else 1, *(DAN(i) if i % 3 else NAM(i)), .10, nu=i % 2 == 1)
for u, f, d in ((5.6, 1, 'giao'), (6.5, 1, 'giao'), (52.4, -1, 'giao'), (51.5, -1, 'giao')): nguoi(u, 3.75, 1.9, f, *DI(u), .10, do={d: 1})
lua(15.6, 4.1, .9, .10); lua(43.3, 4.1, .9, .10); [ghe(u, v, .62, .12) for u, v in ((16.4, 4.0), (42.5, 4.0), (7.4, 3.9), (50.6, 3.9))]
# cánh trái: đoàn voi, đội cồng chiêng, vòng xoang
voi(3.2, .95, 2.75, 1, .16); voi(8.0, .95, 2.5, 1, .15)
for i, u in enumerate((11.3, 12.5, 13.7, 14.9, 16.1, 17.3)): nguoi(u, 1.0 + .10 * (i % 2), 2.65, 1, *DANH(i), .18 + .02 * (i % 2), do={'chieng': (.40, .34, .30, .27, .24, .22)[i]})
for i, u in enumerate((18.7, 19.85, 21.0, 22.15)): nguoi(u, 1.0, 2.55, 1 if i % 2 else -1, *NAM(i), .18, nu=i % 2 == 0)
nguoi(9.9, 1.0, 1.7, 1, *DI(0), .24, nu=True)
# cánh phải: vòng xoang, giã gạo, trâu và cây nêu, trai làng cầm khiên, hái cà phê
for i, u in enumerate((35.85, 37.0, 38.15, 39.3)): nguoi(u, 1.0, 2.55, -1 if i % 2 else 1, *NAM(i), .18, nu=i % 2 == 1)
poly([(40.55, 1.0), (41.45, 1.0), (41.30, 1.75), (40.70, 1.75)], .18, .14, .10); line([(40.6, 1.55), (41.4, 1.55)], .02, .03); nguoi(40.35, 1.0, 2.5, 1, [(1.5, 1.9), (1.7, 2.1)], [(-.2, -.1), (.2, .0)], .18, nu=True, do={'chay': 1}); nguoi(41.75, 1.0, 2.5, -1, [(1.3, 1.8), (1.5, 2.0)], [(-.2, -.1), (.2, .0)], .18, nu=True, do={'chay': 1})
neu(44.0, 1.0, 6.4, .12); trau(45.9, 1.0, 2.3, -1, .16)
for i, u in enumerate((48.0, 49.3, 50.6)): nguoi(u, 1.0, 2.7, -1, [(-.5, -1.2), (1.0, 2.6)] if i else [(.9, 1.6), (.9, 2.9)], [(-.34, -.20), (.42, .02)], .18, do={'giao': 1, 'khien': .36})
voi(53.6, .95, 2.6, -1, .15); nguoi(56.6, 1.0, 2.45, -1, [(.8, 1.9), (1.2, 2.4)], [(-.15, -.08), (.2, .05)], .18, nu=True, do={'gui': 1, 'bong': 1}); nguoi(51.7, 1.0, 1.6, -1, *DI(0), .24)
for u0, u1 in ((0, C - 2.0), (C + 2.0, UW)): hoavan(u0, u1, .18, .72, .06)

# ---- mặt đá: vết đục, mạch ghép, độ phồng nhẹ
def tn(c, seed):  # nhiễu trơn, c là cỡ hạt (m)
    g = np.random.default_rng(seed); a = g.random((int(VH / c) + 4, int(UW / c) + 4)).astype(np.float32); y, x = np.mgrid[0:Hh, 0:W].astype(np.float32); return map_coordinates(a, [y / K / c + .5, x / K / c + .5], order=1)
n1, n2, n3 = tn(.045, 1), tn(.16, 2), tn(1.3, 3); base = H < .012; D = H + (n1 - .5) * np.where(base, .016, .006) + (n2 - .5) * np.where(base, .030, .008); D = blur(D, .8)
yy, xx = np.mgrid[0:Hh, 0:W].astype(np.float32); yy /= K; xx /= K; row = np.floor(yy / 1.10); jx = np.abs(((xx + (row % 2) * .8) / 1.6) % 1 - .5) * 1.6; jy = np.abs((yy / 1.10) % 1 - .5) * 1.10; joint = np.maximum(np.exp(-((.8 - jx) / .010) ** 2), np.exp(-((.55 - jy) / .010) ** 2)); D -= joint * .014
np.save(OUT + '/phu_dieu.npy', blur(H, 3).astype(np.float32))
gx, gy = np.gradient(D, 1 / K, axis=1), np.gradient(D, 1 / K, axis=0); q = np.stack([-gx, -gy, np.ones_like(gx)], -1) * [.85, .85, 1]; q /= np.linalg.norm(q, axis=-1, keepdims=True)
ao = np.ones_like(D)
for s, k in ((2.5, .5), (7, .9), (20, .8)): ao *= np.clip(1 - k * np.clip(blur(D, s) - D, 0, None) / (s / K * .9), .25, 1)
tone = np.random.default_rng(5).random((12, 60))[row.astype(int) % 12, np.floor((xx + (row % 2) * .8) / 1.6).astype(int) % 60]; streak = blur(tn(.10, 8), (90, 1)); streak = np.clip((streak - .50) * 5, 0, 1) * np.clip(yy / 9, .15, 1); cav = np.clip(1 - ao, 0, 1)
col = np.array([.560, .565, .545]) * (.86 + .13 * tone[..., None] + .16 * (n3[..., None] - .5) + .10 * (n1[..., None] - .5)); col = col * (1 - .42 * cav[..., None]) * (1 - .22 * streak[..., None]) * (1 - .30 * joint[..., None]); moss = np.clip(1.2 - yy * 1.1 + (n2 - .5), 0, 1) * .35; col = col * (1 - moss[..., None]) + np.array([.30, .29, .24]) * moss[..., None]
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, 1) ** (1 / 2.4) - .055); u8 = lambda a: np.clip(a * 255 + .5, 0, 255).astype(np.uint8)
def luu(i, c, a, n):  # hàng 0 là chân tường nên lật dọc khi ghi ảnh
    A = np.zeros((SZ, SZ, 4), np.uint8); A[..., :3] = 150; A[..., 3] = 255; N = np.full((SZ, SZ, 3), 128, np.uint8); N[..., 2] = 255; h, w = c.shape[:2]; A[:h, :w, :3] = u8(srgb(c)); A[:h, :w, 3] = u8(a); N[:h, :w, 0] = u8(n[..., 0] * .5 + .5); N[:h, :w, 1] = u8(n[..., 1] * .5 + .5); A[h:, :w] = A[h - 1:h, :w]; N[h:, :w] = N[h - 1:h, :w]; Image.fromarray(A[::-1]).save(f'{PK}/A{i:02d}.png', compress_level=2); Image.fromarray(N[::-1]).save(f'{PK}/N{i:02d}.png', compress_level=2)
for i in range(NL): s = slice(i * SZ, (i + 1) * SZ); luu(i, col[:, s], ao[:, s], q[:, s])
# ---- lớp chữ khắc: bên trái là mặt đá khắc thư 1946 (3 × 4 m), bên phải trên là chữ bệ tượng
S3 = '/usr/share/fonts/truetype/'; ff = lambda n, z: next(ImageFont.truetype(os.path.join(d, n), z) for d, _, fs in os.walk('/usr/share/fonts') if n in fs)
SER, SEB = [next((n for n in L_ if any(n in fs for _, _, fs in os.walk('/usr/share/fonts'))), None) for L_ in (('LiberationSerif-Regular.ttf', 'DejaVuSerif.ttf'), ('LiberationSerif-Bold.ttf', 'DejaVuSerif-Bold.ttf'))]
def chu(sz, L_, s=3):  # vẽ chữ trắng trên nền đen, phóng to rồi thu lại cho mịn
    im = Image.new('L', (sz[0] * s, sz[1] * s)); d = ImageDraw.Draw(im); y = 0
    for t, z, f, gap in L_: F_ = ff(f, z * s); b = d.textbbox((0, 0), t, font=F_); d.text(((sz[0] * s - b[2]) / 2, (y) * s), t, font=F_, fill=255); y += z + gap
    return np.asarray(im.resize(sz, 3), np.float32) / 255
def ngat(t, z, f, w):  # xuống dòng cho vừa bề ngang
    F_ = ff(f, z); o, c = [], ''
    for k in t.split(): n = (c + ' ' + k).strip(); o, c = (o + [c], k) if F_.getlength(n) > w else (o, n)
    return o + [c]
THU = 'Đồng bào Kinh hay Thổ, Mường hay Mán, Gia Rai hay Ê Đê, Xơ Đăng hay Ba Na và các dân tộc thiểu số khác, đều là con cháu Việt Nam, đều là anh em ruột thịt. Chúng ta sống chết có nhau, sướng khổ cùng nhau, no đói giúp nhau.'
Lh = np.zeros((SZ, SZ), np.float32); Lk = np.zeros((SZ, SZ), np.float32)   # độ cao, mặt nạ chữ
a1 = chu((512, 683), [('', 60, SER, 0), ('VIỆT NAM DÂN CHỦ CỘNG HÒA', 17, SEB, 16), ('THƯ GỬI ĐẠI HỘI', 27, SEB, 4), ('CÁC DÂN TỘC THIỂU SỐ', 27, SEB, 4), ('MIỀN NAM TẠI PLEIKU', 27, SEB, 24)] + [(t, 23, SER, 9) for t in ngat(THU, 23, SER, 400)] + [('', 6, SER, 6), ('Hà Nội, ngày 19 tháng 4 năm 1946', 19, SER, 12), ('HỒ CHÍ MINH', 25, SEB, 0)])
a2 = chu((512, 300), [('', 14, SER, 0), ('CHỦ TỊCH', 52, SEB, 10), ('HỒ CHÍ MINH', 66, SEB, 14), ('1890 - 1969', 50, SEB, 0)]); Lh[341:1024, :512] = -a1 * .012; Lh[330:630, 512:] = a2 * .040; Lk[341:1024, :512] = a1 * .5; Lk[330:630, 512:] = a2; H2 = H; H = np.zeros((SZ, SZ), np.float32); G = np.zeros_like(H); K1, K = K, 128.
W, Hh = SZ, SZ; o = np.array([6.0, 2.10])   # hoa sen dưới chữ trên bệ
for a in (-1.25, -.85, -.45, 0, .45, .85, 1.25): n = np.array([np.sin(a), np.cos(a)]); t = np.array([n[1], -n[0]]); Lp = .62 - .10 * abs(a); poly([o, o + n * Lp * .45 + t * .17, o + n * Lp, o + n * Lp * .45 - t * .17], .0, .05, .10); line([o, o + n * Lp * .8], .012, .02)
flush(); poly([o + [-.75, -.16], o + [.75, -.16], o + [.55, .02], o + [-.55, .02]], 0, .04, .05); q0 = H[::-1]; Lh += q0; Lk = np.maximum(Lk, (q0 > .002) * 1.); Lh += (np.random.default_rng(3).random((SZ, SZ)) - .5) * .003 * (Lk < .1); Lh = blur(Lh, .7)[::-1]; Lk = Lk[::-1]
gx, gy = np.gradient(Lh, 1 / 128., axis=1), np.gradient(Lh, 1 / 128., axis=0); q2 = np.stack([-gx, -gy, np.ones_like(gx)], -1); q2 /= np.linalg.norm(q2, axis=-1, keepdims=True); c2 = np.ones((SZ, SZ, 3)) * .5; c2[:, 512:] = np.array([.5, .5, .5]); luu(NL, c2, 1 - Lk, q2); H, K, W, Hh = H2, K1, SZ * NL, int(VH * K1)
if x_ := [a for a in sys.argv if a.startswith('--chu=')]: Image.fromarray(u8(np.clip(.75 + (q2 @ (Lg_ := np.array([-.5, .62, .6]) / .995)) * .5 - .55 - Lk * .25, 0, 1))[::-1]).save(x_[0][6:])
x = [a for a in sys.argv if a.startswith('--xem=')]
if x: Lg = np.array([-.5, .62, .6]); Lg /= np.linalg.norm(Lg); sh = np.clip(q @ Lg, 0, 1) * .85 + .22 * ao; im = u8(srgb(np.clip(col * sh[..., None] * 1.5, 0, 1)))[::-1]; Image.fromarray(np.concatenate([im[:, :W // 2], im[:, W // 2:]], 0)).resize((1900, int(1900 / (W / 2) * Hh * 2)), 3).save(x[0][6:], quality=90)
print('phù điêu', D.shape, 'nổi tối đa', round(float(H.max()), 3))
