#!/usr/bin/env python3
"""Thân người từ bộ mẫu MakeHuman (phần dữ liệu, giấy phép CC0): nặn dáng, bộ xương 47 khớp cho game, các phép dựng lưới dùng cho quần áo.
Trục trong game: x sang trái người, y lên, z ra trước, mét, gốc ở mặt đất giữa hai bàn chân."""
import json, os
import numpy as np
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); MH = HERE + '/../cache/raw/makehuman/data/'

# khớp trong game: tên, cha, các xương MakeHuman gộp vào
def _bones():
    B = [('hong', None, ['root', 'pelvis.L', 'pelvis.R']), ('lung1', 'hong', ['spine05', 'spine04']), ('lung2', 'lung1', ['spine03', 'spine02', 'breast.L', 'breast.R']), ('nguc', 'lung2', ['spine01']), ('co', 'nguc', ['neck01', 'neck02', 'neck03']), ('dau', 'co', ['head']), ('ham', 'dau', ['jaw', 'special04', 'oris01', 'oris02', 'oris06.L', 'oris06.R', 'oris07.L', 'oris07.R'] + [f'tongue0{i}{s}' for i in range(8) for s in ('', '.L', '.R')]), ('mat_t', 'dau', ['eye.L']), ('mat_p', 'dau', ['eye.R'])]
    for s, S in (('_t', '.L'), ('_p', '.R')):
        B += [('vai' + s, 'nguc', ['clavicle' + S, 'shoulder01' + S]), ('tay1' + s, 'vai' + s, ['upperarm01' + S, 'upperarm02' + S]), ('tay2' + s, 'tay1' + s, ['lowerarm01' + S]), ('xoay' + s, 'tay2' + s, ['lowerarm02' + S]), ('ban' + s, 'xoay' + s, ['wrist' + S] + [f'metacarpal{i}{S}' for i in range(1, 5)])]
        for i, n in enumerate(('cai', 'tro', 'giua', 'nhan', 'ut'), 1): B += [(n + '1' + s, 'ban' + s, [f'finger{i}-1{S}']), (n + '2' + s, n + '1' + s, [f'finger{i}-2{S}', f'finger{i}-3{S}'])]
        B += [('dui' + s, 'hong', ['upperleg01' + S, 'upperleg02' + S]), ('cang' + s, 'dui' + s, ['lowerleg01' + S, 'lowerleg02' + S]), ('chan' + s, 'cang' + s, ['foot' + S]), ('ngonchan' + s, 'chan' + s, [f'toe{i}-{j}{S}' for i in range(1, 6) for j in range(1, 4)])]
    return B
BONES = _bones(); BI = {b[0]: i for i, b in enumerate(BONES)}
JOINT = {'hong': 'root', 'lung1': 'spine04', 'lung2': 'spine02', 'nguc': 'spine01', 'co': 'neck01', 'dau': 'head', 'ham': 'jaw', 'mat_t': 'eye.L', 'mat_p': 'eye.R'}   # xương lấy vị trí gốc khớp

def _uv(c):
    """Xếp lại uv của thân: phóng to khuôn mặt và bàn tay, thu nhỏ phần nằm dưới quần áo. Màu da vẽ theo vị trí 3D nên uv xếp sao cũng được."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    T, FT = c['T'].copy(), c['FT'][c['G']['body']]; n = len(T); e = np.concatenate([FT[:, [0, 1]], FT[:, [1, 2]], FT[:, [2, 3]]]); lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), False)[1]
    bulge = lambda t, k, a: (np.tanh(2 * a * (t - k)) + np.tanh(2 * a * k)) / (np.tanh(2 * a * (1 - k)) + np.tanh(2 * a * k)); box = {}
    for l in np.unique(lab[FT[:, 0]]): i = np.unique(FT[lab[FT[:, 0]] == l]); box[l] = (i, T[i].min(0), T[i].max(0))
    for i, lo, hi in box.values():
        t = (T[i] - lo) / (hi - lo); u, v = lo
        if u > .6 and v > .1: r = (.004, .004, .562, .996); t = np.stack([bulge(t[:, 0], .60, 1.15), bulge(t[:, 1], .5, 1.6)], 1)   # đầu, cổ
        elif u < .1 and hi[0] > .5: r = (.572, .470, .996, .996)      # thân, tay, chân
        elif .3 < u < .45 and hi[1] < .25: r = (.572, .006, .780, .206)       # bàn tay phải
        elif .5 < u < .6 and hi[1] < .25: r = (.788, .006, .996, .206)        # bàn tay trái
        elif u > .7: r = (.572, .220, .700, .320)                       # trong miệng
        elif v > .5: r = (.710 + (.06 if u > .05 else 0), .220, .765 + (.06 if u > .05 else 0), .280)   # hốc mắt
        else: r = (.572 + (.20 if u > .15 else 0), .330, .762 + (.20 if u > .15 else 0), .460)   # bàn chân
        T[i] = np.array(r[:2]) + t * (np.array(r[2:]) - r[:2])
    return T

_c = {}
def base():
    if _c: return _c
    V, T, F, FT, G, cur = [], [], [], [], {}, None
    for l in open(MH + '3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': T.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': cur = p[1]
        elif p[0] == 'f': G.setdefault(cur, []).append(len(F)); q = [x.split('/') for x in p[1:]]; F.append([int(x[0]) - 1 for x in q]); FT.append([int(x[1]) - 1 for x in q])
    _c.update(V=np.array(V), T=np.array(T), F=np.array(F), FT=np.array(FT), G={k: np.array(v) for k, v in G.items()}); sk = json.load(open(MH + 'rigs/default.mhskel')); w = json.load(open(MH + 'rigs/default_weights.mhw'))['weights']; _c['sk'] = sk
    _c['T'] = _uv(_c)
    to = {m: i for i, b in enumerate(BONES) for m in b[2]}; W = np.zeros((len(V), len(BONES)))
    for b, L in w.items():
        i = to.get(b, BI['dau']);
        for vi, x in L: W[int(vi), i] += x
    _c['W'] = W / np.maximum(W.sum(1, keepdims=True), 1e-9); return _c

def target(name):
    k = 't:' + name
    if k not in _c:
        D = np.zeros((19158, 3))
        for l in open(MH + 'targets/' + name + '.target'):
            p = l.split()
            if len(p) == 4 and p[0] != '#': D[int(p[0])] = [float(x) for x in p[1:]]
        _c[k] = D
    return _c[k]

class Body:
    """o: cao (m), co (cơ bắp 0..1), can (cân nặng 0..1), dep (tỷ lệ 0..1), mat (các chỉnh nét mặt {tên: mức})"""
    def __init__(s, o):
        b = base(); V = b['V'].copy(); gt, tuoi = o.get('gt', 'male'), o.get('tuoi', {'young': 1.})   # gt: male, female; tuoi: phần trẻ, phần già (người lớn)
        for t, k in tuoi.items(): V += k * target(f'macrodetails/asian-{gt}-{t}')
        tri = lambda x: [('min', max(0, 1 - 2 * x)), ('average', 1 - abs(2 * x - 1)), ('max', max(0, 2 * x - 1))]
        for m, a in tri(o['co']):
            for w, c in tri(o['can']):
                for t, q in tuoi.items():
                    k = a * c * q
                    if k < 1e-4: continue
                    V += k * target(f'macrodetails/universal-{gt}-{t}-{m}muscle-{w}weight'); V += k * o.get('dep', .7) * target(f'macrodetails/proportions/{gt}-{t}-{m}muscle-{w}weight-idealproportions')
        for n, k in o.get('mat', {}).items():
            for p in (('l-', 'r-') if n.split('/')[1].startswith('*') else ('',)): V += k * target(n.replace('*', p))
        V *= .1; s.F, s.FT, s.T, s.G, s.W = b['F'], b['FT'], b['T'], b['G'], b['W']; body = np.unique(s.F[s.G['body']]); k = o['cao'] / np.ptp(V[body, 1]); V *= k; V[:, 1] -= V[body, 1].min(); V[:, [0, 2]] -= [V[body, 0].mean() * 0, 0]; s.V, s.scale, s.body = V, k, body
        J = b['sk']['joints']; bn = b['sk']['bones']; jp = lambda n: V[J[n]].mean(0); s.J = np.zeros((len(BONES), 3)); s.tip = {}
        for i, (n, par, src) in enumerate(BONES): m = JOINT.get(n, src[0]); s.J[i] = jp(bn[m]['head']); s.tip[n] = jp(bn[src[-1] if n[:4] in ('tay1', 'tay2', 'dui_', 'cang', 'cai2', 'tro2', 'giua', 'nhan', 'ut2_') else m]['tail'])
        s.o = o
    def j(s, n): return s.J[BI[n]]
    def sub(s, faces): return Mesh(s.V, s.F[faces], s.W, s.T, s.FT[faces])

def normals(V, F):
    n = np.zeros_like(V); a = V[F]; c = np.cross(a[:, 2] - a[:, 0], (a[:, 3] if F.shape[1] == 4 else a[:, 1]) - a[:, 1 if F.shape[1] == 4 else 0]); c = c if F.shape[1] == 4 else np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])
    for i in range(F.shape[1]): np.add.at(n, F[:, i], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

class Mesh:
    """Lưới tứ giác có trọng số xương. uv riêng từng đỉnh (tách theo đường may)."""
    def __init__(s, V, F, W, T=None, FT=None):
        if T is not None: key = F.astype(np.int64) * 100000 + FT; u, i, j = np.unique(key.reshape(-1), return_index=True, return_inverse=True); f = F.reshape(-1)[i]; s.V, s.W, s.uv, s.F, s.src = V[f].copy(), W[f].copy(), T[FT.reshape(-1)[i]].copy(), j.reshape(F.shape), f.copy()
        else: u, j = np.unique(F, return_inverse=True); s.V, s.W, s.uv, s.F, s.src = V[u].copy(), W[u].copy(), np.zeros((len(u), 2)), j.reshape(F.shape), u.copy()
    @property
    def n(s): return len(s.V)
    def N(s):  # pháp tuyến trơn qua đường may uv
        _, i, j = np.unique(np.round(s.V * 1e5).astype(np.int64), axis=0, return_index=True, return_inverse=True); j = j.reshape(-1); f = j[s.F]; ok = np.array([len(set(q)) >= 3 for q in f]); return normals(s.V[i], f[ok])[j]
    def adj(s):
        e = np.concatenate([s.F[:, [i, (i + 1) % s.F.shape[1]]] for i in range(s.F.shape[1])]); return np.unique(np.sort(e, 1), axis=0)
    def border(s):  # các vòng cạnh hở, theo chiều đi của mặt
        e = np.concatenate([s.F[:, [i, (i + 1) % s.F.shape[1]]] for i in range(s.F.shape[1])]); k = np.sort(e, 1); _, i, c = np.unique(k, axis=0, return_index=True, return_counts=True); b = e[i[c == 1]]; nx = {}; [nx.setdefault(a, []).append(d) for a, d in b]; L = []
        while nx:
            a = next(iter(nx)); loop = [a]
            while a in nx:
                d = nx[a].pop()
                if not nx[a]: del nx[a]
                if d == loop[0]: break
                loop.append(d); a = d
            if len(loop) > 2: L.append(np.array(loop))
        return L
    def smooth(s, it=8, k=.5, hold=None):
        e = s.adj(); n = s.n; d = np.bincount(e.reshape(-1), minlength=n)[:, None]; free = np.ones(n, bool) if hold is None else ~hold
        for _ in range(it):
            a = np.zeros_like(s.V); np.add.at(a, e[:, 0], s.V[e[:, 1]]); np.add.at(a, e[:, 1], s.V[e[:, 0]]); m = a / np.maximum(d, 1); s.V[free] += k * (m - s.V)[free]
        return s
    def pick(s, keep):  # giữ các mặt được chọn
        f = s.F[keep]; u, j = np.unique(f, return_inverse=True); m = object.__new__(Mesh); m.V, m.W, m.uv, m.src, m.F = s.V[u].copy(), s.W[u].copy(), s.uv[u].copy(), s.src[u].copy(), j.reshape(f.shape); return m
    def clear(s, body, gap, it=2):  # đẩy ra ngoài da tối thiểu gap mét
        t = cKDTree(body.V[body.body]); bn = body.Nrm if hasattr(body, 'Nrm') else None
        if bn is None: f = body.F[body.G['body']]; bn = body.Nrm = normals(body.V, f)
        g = np.broadcast_to(gap, (s.n,))
        for _ in range(it): d, i = t.query(s.V, k=4); w = 1 / np.maximum(d, 1e-4); w /= w.sum(1, keepdims=True); q = body.body[i]; p = (body.V[q] * w[..., None]).sum(1); n = (bn[q] * w[..., None]).sum(1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); h = ((s.V - p) * n).sum(1); s.V += n * np.maximum(g - h, 0)[:, None]
        return s
    def copy(s): m = object.__new__(Mesh); m.V, m.W, m.uv, m.src, m.F = s.V.copy(), s.W.copy(), s.uv.copy(), s.src.copy(), s.F.copy(); return m

def merge(L):
    m = object.__new__(Mesh); o = np.cumsum([0] + [x.n for x in L]); m.V, m.W, m.uv, m.src = [np.concatenate([getattr(x, k) for x in L]) for k in ('V', 'W', 'uv', 'src')]; m.F = np.concatenate([x.F + o[i] for i, x in enumerate(L)]); return m
def new(V, F, W, uv=None):
    m = object.__new__(Mesh); m.V, m.F, m.W = np.asarray(V, float), np.asarray(F, int), np.asarray(W, float); m.uv = np.zeros((len(m.V), 2)) if uv is None else np.asarray(uv, float); m.src = np.full(len(m.V), -1); return m
def grid(P, W, closed=False, uv=None):
    """Lưới từ mảng điểm [hàng][cột]; closed: khép vòng theo cột"""
    P = np.asarray(P, float); r, c = P.shape[:2]; F = [[i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c, (i + 1) * c + j] for i in range(r - 1) for j in range(c if closed else c - 1)]; return new(P.reshape(-1, 3), F, np.asarray(W).reshape(r * c, -1), None if uv is None else np.asarray(uv).reshape(-1, 2))
def one(n, *w):  # trọng số: tên khớp, phần
    a = np.zeros((n, len(BONES)));
    for b, k in w: a[:, BI[b]] = k
    return a
