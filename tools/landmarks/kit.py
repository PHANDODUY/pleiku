"""Các phép dựng khối dùng chung cho địa danh: hộp vát cạnh, khối tròn xoay, đa giác, ghi tệp cho pack.mjs."""
import json, os
import numpy as np
from scipy.spatial import Delaunay
HERE = os.path.dirname(os.path.abspath(__file__)); D = HERE + '/../cache/landmarks'
BRONZE, RELIEF, WHITE, BASE, RED, GREY, STONE, BASALT, POT, PAVE, SOIL, GOLD, GRAN = range(13)   # mã chất liệu, trùng web/js/world/monument.js
class Path:  # điểm nằm trong đa giác (luật chẵn lẻ)
    def __init__(s, p): s.p = np.asarray(p, float)
    def contains_points(s, X):
        X = np.asarray(X, float); r = np.zeros(len(X), bool)
        for a, b in zip(s.p, np.roll(s.p, -1, 0)): c = (a[1] > X[:, 1]) != (b[1] > X[:, 1]); r ^= c & (X[:, 0] < (b[0] - a[0]) * (X[:, 1] - a[1]) / (b[1] - a[1] + 1e-15) + a[0])
        return r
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
def tron(cx, cz, r, h, w, k): xoay([(r, 0), (r, h - .03), (r - .03, h), (r - w, h), (r - w, h - .25)], 40, k, (cx, cz)); xoay([(r - w, h - .12), (.01, h - .10)], 28, SOIL, (cx, cz))
def ban(poly, y, k, step=0): p = np.array(poly, float); d = Delaunay(p); path = Path(p); tr = d.simplices[path.contains_points(p[d.simplices].mean(1))]; V = np.stack([p[:, 0], np.full(len(p), y), p[:, 1]], 1); n = np.cross(V[tr[:, 1]] - V[tr[:, 0]], V[tr[:, 2]] - V[tr[:, 0]])[:, 1]; add(V, np.where((n < 0)[:, None], tr[:, ::-1], tr), k, t=(1, 1, 1))
def save(id, info):
    meta, blob, tot = [], bytearray(), 0
    for p in P:
        e = {}
        for k_, a, t in (('p', p['V'], 'f4'), ('n', p['N'], 'f4'), ('u', p['uv'], 'f4'), ('i', p['F'], 'u4')): b = np.ascontiguousarray(a).astype(t).tobytes(); e[k_] = [len(blob), len(b) // 4]; blob += b
        meta.append(dict(e, k=int(p['k']), lay=int(p['lay']), t=list(p['t']), name=p['name'])); tot += len(p['F'])
    json.dump(dict(parts=meta, info=info), open(f'{D}/{id}.json', 'w')); open(f'{D}/{id}.bin', 'wb').write(blob); print(id, 'phần', len(P), 'tam giác', tot, {k_: sum(len(p['F']) for p in P if p['k'] == k_) for k_ in range(13)})
