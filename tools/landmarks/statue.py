#!/usr/bin/env python3
"""Tượng đài ở Quảng trường Đại Đoàn Kết: người đứng, áo bốn túi, tay phải giơ chào. Dựng từ bộ mẫu MakeHuman (CC0), không quét, không lấy lưới của ai.
Trục: x sang trái tượng, y lên, z ra trước; mét; gốc giữa hai bàn chân. Ghi tools/cache/landmarks/tuong.npz (cỡ người thật, chưa phóng to).
  tools/cache/venv/bin/python tools/landmarks/statue.py"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../characters')
from build import *
OUTL = HERE + '/../cache/landmarks'; os.makedirs(OUTL, exist_ok=True)
nz = H.noise3; unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)

B = Body(dict(tuoi={'young': .28, 'old': .72}, cao=1.66, co=.46, can=.36, mat={'eyes/*eye-epicanthus-in': .30, 'head/head-oval': .35, 'forehead/forehead-scale-vert-incr': .55, 'cheek/*cheek-bones-incr': .45, 'cheek/*cheek-volume-decr': .35, 'chin/chin-triangle': .30, 'head/head-fat-decr': .25}))
hip = B.j('hong')[1]; k0 = B.o['cao'] / 1.73

def subdiv(m, it=1):  # chia đôi ô lưới cho đủ mịn để uốn nếp vải
    for _ in range(it):
        F = m.F; e = np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]); u, j = np.unique(np.sort(e, 1), axis=0, return_inverse=True); j = j.reshape(4, -1).T; n, q = m.n, len(F); mid = lambda a: np.concatenate([a, (a[u[:, 0]] + a[u[:, 1]]) / 2, a[F].mean(1)]); V, W, U = mid(m.V), mid(m.W), mid(m.uv); E, C = n + j, np.arange(q) + n + len(u); m = new(V, np.concatenate([np.stack([F[:, i], E[:, i], C, E[:, i - 1]], 1) for i in range(4)]), W, U)
    return m
def skinw(m, P, k=3): d, i = cKDTree(m.V).query(P, k=k); w = 1 / np.maximum(d, 1e-4); w /= w.sum(1, keepdims=True); return (m.V[i] * w[..., None]).sum(1), (m.W[i] * w[..., None]).sum(1)
def patch(m, cx, cy, w, h, th, nu=9, nv=9, flare=0.):  # miếng may phẳng ốp lên thân trước: túi, nắp túi, nẹp áo
    q = m.N()[:, 2] > .10; f = m.pick(q[m.F].all(1)); t = cKDTree(f.V[:, :2]); R, Wt = [], []
    for j, v in enumerate(np.linspace(-.5, .5, nv)):
        r, ww = [], []
        for i, u in enumerate(np.linspace(-.5, .5, nu)):
            x, y = cx + u * w * (1 + flare * (.5 - v)), cy + v * h; d, a = t.query([x, y], k=4); k = 1 / np.maximum(d, 1e-4); k /= k.sum(); z = (f.V[a, 2] * k).sum(); edge = min(i, nu - 1 - i, j, nv - 1 - j); r.append([x, y, z + (th * min(1, edge * .75) - .002 if edge else -.004)]); ww.append((f.W[a] * k[:, None]).sum(0))
        R.append(r); Wt.append(ww)
    g = grid(R, Wt); g.F = g.F if normals(g.V, g.F)[:, 2].mean() > 0 else g.F[:, ::-1]; return g
def cuc(m, x, y, r=.0085):  # cúc áo
    q = m.N()[:, 2] > .1; f = m.pick(q[m.F].all(1)); d, a = cKDTree(f.V[:, :2]).query([x, y], k=4); z = f.V[a, 2].mean(); A = np.linspace(0, 2 * np.pi, 10, endpoint=False); g = grid([[[x + np.cos(t) * r * s, y + np.sin(t) * r * s, z + h] for t in A] for s, h in ((1, -.002), (1, .0055), (.7, .0072), (.05, .0068))], np.repeat(f.W[a].mean(0)[None], 40, 0), True); g.F = g.F if normals(g.V, g.F)[:, 2].mean() > 0 else g.F[:, ::-1]; return g

# ---- áo, quần, giày ở tư thế gốc
ao = O.torso(B, 1.94, hip - .165, .036, .026, 16, .014, .012, .006); quan = O.legs(B, hip + .055, 1.985, .100, .096, .012, 11, .008, .003); yo = (hip - .165, B.j('co')[1] - .02); L = []
L += [patch(ao, .016, (yo[0] + yo[1]) / 2 + .004, .034, yo[1] - yo[0] - .035, .0042, 5, 17)]
for s in (1, -1): L += [patch(ao, .088 * s, B.j('nguc')[1] - .010, .096, .112, .0055), patch(ao, .088 * s, B.j('nguc')[1] + .036, .102, .036, .0095, 9, 6), patch(ao, .108 * s, hip - .055, .132, .158, .0070, 10, 10, .10), patch(ao, .108 * s, hip + .018, .140, .046, .0115, 10, 6)]
L += [cuc(ao, .014, y) for y in np.linspace(yo[0] + .10, yo[1] - .045, 5)] + [cuc(ao, .088 * s, B.j('nguc')[1] + .024, .0065) for s in (1, -1)] + [cuc(ao, .108 * s, hip + .001, .0075) for s in (1, -1)]
co_ao = [m for m, _, _ in O.collar(B, O.JACKET, .038, .20, .046, .010, None, .006)]; [setattr(m, 'F', m.F[:, ::-1]) for m in co_ao]; O.hem(ao, ao.border()); O.hem(quan, quan.border())
giay = [m for s, k in SIDE for m, _, _ in O.shoe(B, s, k, sole=.020, h=.052, heel=.010, w=.046)[0]]

# ---- đầu, tay, tóc, râu
da = skin(B, 1.50); mat_ = [m for m, _, _ in eyes(B)]; st = dict(H.style('bac'), so=2, nen=.013); toc = H.hair(B, st, 3)[0][0]; e = (B.j('mat_t') + B.j('mat_p')) / 2; q = toc.V - [0, e[1], B.j('dau')[2]]; hl = H.hairline(B, toc.V) - O.sm(-.01, .075, q[:, 2]) * (.030 + .020 * np.exp(-((np.abs(q[:, 0]) - .050) / .020) ** 2)) * k0; toc = O.cut(toc, hl, 0.); hl = H.hairline(B, toc.V) - O.sm(-.01, .075, toc.V[:, 2] - B.j('dau')[2]) * .030 * k0; toc.V -= toc.N() * (.010 * (1 - O.sm(0, .020, hl)))[:, None]; da, toc = subdiv(da), subdiv(toc)
q = toc.V - [0, e[1], B.j('dau')[2]]; an = np.arctan2(q[:, 0], q[:, 1]); toc.V += toc.N() * (.0016 * np.sin(an * 46 + 6 * nz(q * 30)) + .0045 * (nz(q * np.array([26, 12, 9]), 4) - .5))[:, None]   # rãnh chải ngược
mieng = B.V[np.unique(B.F[B.G['body']])]; f = mieng[(np.abs(mieng[:, 0]) < .012 * k0)]; cam_y = B.j('ham')[1]; vz = lambda y: f[np.abs(f[:, 1] - y) < .008, 2].max(); mom = e[1] - .068 * k0; cam = e[1] - .112 * k0; Wd = one(1, ('ham', .8), ('dau', .2)); Wm = one(1, ('dau', 1))
def chom(P, r, w, W1, n=14, ran=0.):  # chòm râu: ống thuôn có rãnh
    P = np.asarray(P, float); T = np.gradient(P, axis=0); R = []
    for i, (p, t) in enumerate(zip(P, T)): a = np.array([1., 0, 0]); b = unit(np.cross(a, t)); A = np.linspace(0, 2 * np.pi, n, endpoint=False); rr = r[i] * (1 + ran * np.sin(A * 5 + i * .3)); R.append(p + np.outer(np.cos(A) * rr * w, a) + np.outer(np.sin(A) * rr, b))
    g = grid(R, np.repeat(W1, len(P) * n, 0), True); c = P.mean(0); f_ = normals(g.V, g.F); g.F = g.F if ((g.V - np.repeat(P, n, 0)) * f_).sum() > 0 else g.F[:, ::-1]; return g
zc = vz(cam + .010); rau = [chom([[0, cam + .020, zc - .010], [0, cam + .006, zc - .002], [0, cam - .012, zc + .001], [0, cam - .026, zc + .001], [0, cam - .040, zc - .002], [0, cam - .050, zc - .006]], [.006, .0110, .0122, .0100, .0062, .0010], 1.7, Wd, 14, .16)]
zm = vz(mom + .016); rau += [chom([[.002 * s, mom + .0155, zm - .002], [.014 * s, mom + .0145, zm - .001], [.026 * s, mom + .008, zm - .008], [.034 * s, mom - .003, zm - .016]], [.0030, .0044, .0036, .0008], 1., Wm, 8, .1) for s in (1, -1)]

# ---- tạo dáng: xoay khớp rồi kéo lưới theo trọng số
def r2(a, b):  # phép quay ngắn nhất đưa a về b
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def rx(ax, t): ax = unit(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
J = B.J; RW = {}; PW = {}; SET = {}
def solve():
    for i, (n, par, _) in enumerate(BONES):
        if par is None: RW[n] = SET.get(n, np.eye(3)); PW[n] = J[i].copy()
        else: PW[n] = PW[par] + RW[par] @ (J[i] - J[BI[par]]); RW[n] = SET[n] if n in SET else RW[par]
def arm(s, target, pole, fing, palm, curl, khep=0.):
    solve(); S = PW['tay1' + s]; a, b, c = J[BI['tay1' + s]], J[BI['tay2' + s]], J[BI['ban' + s]]; lu, lf = np.linalg.norm(b - a), np.linalg.norm(c - b); d = np.asarray(target) - S; L_ = min(np.linalg.norm(d), (lu + lf) * .995); d = unit(d); x = (lu * lu - lf * lf + L_ * L_) / (2 * L_); h = np.sqrt(max(lu * lu - x * x, 0)); p = np.asarray(pole, float); p = unit(p - d * (p @ d)); E = S + d * x + p * h; W = S + d * L_
    R1 = r2(b - a, E - S); SET['tay1' + s] = R1; R2_ = r2(R1 @ (c - b), W - E) @ R1; SET['tay2' + s] = R2_; f0 = unit(J[BI['giua1' + s]] - c); u0 = J[BI['tro1' + s]] - J[BI['ut1' + s]]; n0 = unit(np.cross(u0, f0)) * (1 if s == '_t' else -1); n0 = n0 if n0[1] < 0 or s else -n0
    fr = lambda f_, n_: np.stack([unit(f_), unit(n_ - unit(f_) * (n_ @ unit(f_))), np.cross(unit(f_), unit(n_ - unit(f_) * (n_ @ unit(f_))))], 1); Rh = fr(np.asarray(fing, float), np.asarray(palm, float)) @ fr(f0, n0).T; SET['ban' + s] = Rh
    tw = R2_.T @ Rh; ax = unit(c - b); v = np.cross(ax, [0, 1, 0]); v = unit(v); w_ = tw @ v; w_ = unit(w_ - ax * (w_ @ ax)); t = np.arctan2(np.cross(v, w_) @ ax, v @ w_); SET['xoay' + s] = R2_ @ rx(ax, t * .55)
    side = np.cross(f0, n0)
    for i, g in enumerate(('tro', 'giua', 'nhan', 'ut')): SET[g + '1' + s] = Rh @ rx(n0, khep * (1.5 - i) * (1 if s == '_t' else -1)) @ rx(side, curl[0] * (1 + .25 * i)); SET[g + '2' + s] = SET[g + '1' + s] @ rx(side, curl[1] * (1 + .2 * i))
    SET['cai1' + s] = Rh @ rx(f0, curl[2] * (1 if s == '_t' else -1)); SET['cai2' + s] = SET['cai1' + s] @ rx(side, curl[1] * .6)
SET['vai_p'] = rx([0, 0, 1], -.10); SET['vai_t'] = rx([0, 0, 1], -.03); SET['co'] = rx([1, 0, 0], .02); SET['dau'] = rx([0, 1, 0], .05) @ rx([1, 0, 0], -.02); solve()
arm('_p', [-.140, 1.315, .215], [-1, -.55, -.12], [.30, .93, .20], [.80, -.16, .56], (.10, .18, .10), .10); arm('_t', [.272, .800, .060], [.45, .05, -1], [.10, -.98, .16], [-.96, -.10, .22], (.22, .34, .10), .10); solve()
def pose(m):
    V = np.zeros_like(m.V); w = m.W / np.maximum(m.W.sum(1, keepdims=True), 1e-9)
    for i, (n, _, _) in enumerate(BONES):
        q = w[:, i] > 1e-4
        if q.any(): V[q] += w[q, i:i + 1] * ((m.V[q] - J[i]) @ RW[n].T + PW[n])
    m.V = V; return m

# ---- nếp vải: tính trên trị số dọc tay, dọc chân ở tư thế gốc rồi đắp lên lưới đã tạo dáng
def folds(m, kind):
    m = subdiv(m, 2 if kind == 'ao' else 1); a, l, armw, leg = O.where(B, m); p0 = m.V.copy(); pose(m); m.smooth(3, .4); N = m.N(); x, y, z = p0.T; d = np.zeros(m.n)
    if kind == 'ao':
        s = np.sign(x); bend = np.where(s < 0, 1., .35); el = np.exp(-((a - 1.0) / .20) ** 2) * (armw > .4); d += .0085 * bend * el * (np.sin(a * 52 + 5 * nz(p0 * 16, 2)) * (.5 + .5 * nz(p0 * 20, 5)))   # khuỷu tay
        d += (armw > .4) * .0080 * (nz(np.stack([a * 7, x * 14, z * 14], 1), 3) - .5) + (armw > .4) * .004 * np.exp(-((a - 1.85) / .10) ** 2) * np.sin(a * 60)
        t = (armw <= .4); d += t * .0120 * (nz(p0 * [15, 3.2, 15], 7) - .5) * O.sm(B.j('co')[1], B.j('nguc')[1] - .05, y); d += t * .0060 * (nz(p0 * [30, 9, 30], 8) - .5); d += t * .0032 * np.exp(-((y - hip - .10) / .06) ** 2) * np.sin(y * 105 + 9 * nz(p0 * 9, 6)) * (.4 + .6 * O.sm(.05, .15, np.abs(x)))   # thắt nhẹ ở eo
        pit = np.exp(-(((np.abs(x) - .165) / .05) ** 2 + ((y - B.j('tay1_t')[1] + .07) / .07) ** 2)); d += pit * .0075 * np.sin((y * .8 + np.abs(x)) * 120)
    else:
        for s, k in SIDE:
            h, g, f = B.j('dui' + s), B.j('cang' + s), B.j('chan' + s); q = x * k > 0; ax = np.where(l < 1, h[0] + (g[0] - h[0]) * l, g[0] + (f[0] - g[0]) * (l - 1)); d += q * (.0085 * np.exp(-((x - ax) / .011) ** 2) * (z > np.where(l < 1, h[2] + (g[2] - h[2]) * l, g[2] + (f[2] - g[2]) * (l - 1))) * O.sm(.25, .6, l))   # ly quần
        d += .0110 * (nz(p0 * [16, 3.5, 16], 9) - .5) * O.sm(.1, .5, l) + .0034 * np.exp(-((l - 1.86) / .12) ** 2) * np.sin(l * 40 + 9 * nz(p0 * 9, 3)) + .0026 * np.exp(-((l - 1.02) / .16) ** 2) * np.sin(l * 34 + 9 * nz(p0 * 8, 4)); m.V[:, 1] -= .042 * O.sm(1.72, 1.985, l)
    m.V += N * d[:, None]; return m
parts = [folds(ao, 'ao'), folds(quan, 'quan')] + [pose(m) for m in L + co_ao + giay + [da, toc] + mat_ + rau]
V, F, o = [], [], 0
for m in parts: V.append(m.V); f = m.F; F.append(np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) + o); o += m.n
N = np.concatenate([m.N() for m in parts]); V = np.concatenate(V); F = np.concatenate(F); a = V[F]; F = F[np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) > 1e-10]; V[:, 1] -= V[:, 1].min(); np.savez(OUTL + '/tuong.npz', V=V.astype('f4'), N=N.astype('f4'), F=F.astype('i4')); print('tượng: đỉnh', len(V), 'tam giác', len(F), 'cao', V[:, 1].max().round(3), 'rộng', np.ptp(V[:, 0]).round(3))
