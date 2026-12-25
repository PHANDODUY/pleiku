#!/usr/bin/env python3
"""Dựng nhân vật: thân, mặt, tóc, quần áo, phụ kiện -> tools/cache/characters/<mã>.json, .bin; sau đó chạy pack.mjs.
  tools/cache/venv/bin/python tools/characters/build.py [mã...]"""
import json, os, sys
import numpy as np
from human import *
import outfit as O
from outfit import SIDE, sm
import head as H
OUT = HERE + '/../cache/characters'; os.makedirs(OUT, exist_ok=True)

FACE = {'eyes/*eye-epicanthus-in': .35, 'eyes/*eye-height2-decr': .10}
TOC = [24, 19, 17]
PAINT = {'tienno': dict(da=[187, 143, 114], toc=TOC, may=1.30, rau=.30), 'duyno': dict(da=[205, 162, 134], toc=TOC, may=1.0, rau=.16, do=1.15), 'duccong': dict(da=[209, 168, 142], toc=TOC, may=.95, rau=.12), 'rom': dict(da=[198, 154, 125], toc=TOC, may=1.0, rau=.14, do=1.2)}
STYLE = {'tienno': 'mai_thang', 'duyno': 'lech', 'duccong': 'xu', 'rom': 'mai_day'}
CHAR = {
    'tienno': dict(cao=1.73, co=.62, can=.48, mat={**FACE, 'head/head-square': .20, 'chin/chin-width-incr': .15, 'cheek/*cheek-bones-incr': .15}),
    'duyno': dict(cao=1.71, co=.50, can=.62, mat={**FACE, 'head/head-round': .45, 'cheek/*cheek-volume-incr': .55, 'mouth/mouth-scale-horiz-incr': .25}),
    'duccong': dict(cao=1.80, co=.50, can=.36, mat={**FACE, 'head/head-oval': .45, 'chin/chin-height-incr': .15}),
    'rom': dict(cao=1.69, co=.50, can=.52, mat={**FACE, 'head/head-round': .55, 'cheek/*cheek-volume-incr': .45}),
}

def skin(B, arms):
    """Da: đầu, cổ, bàn tay; arms: phần tay để lộ tính từ vị trí này (0 vai, 1 khuỷu, 2 cổ tay)"""
    m = B.sub(B.G['body']); a, l, arm, leg = O.where(B, m); y = m.V[:, 1]; nk = B.j('co')[1] - .035; r = np.hypot(m.V[:, 0], m.V[:, 2] - B.j('co')[2]); show = ((arm > .5) & (a > arms)) | ((arm < .5) & (y > nk - .03 * sm(0, .06, m.V[:, 2] - B.j('co')[2])) & (r < .115 + (y - nk) * 2)); return m.pick(show[m.F].all(1))
def eyes(B):
    L = []
    for g, b in (('helper-l-eye', 'mat_t'), ('helper-r-eye', 'mat_p')): m = B.sub(B.G[g]); c = (m.V.min(0) + m.V.max(0)) / 2; r = np.ptp(m.V[:, 0]) / 2; m.uv = (m.V - c)[:, :2] / r * .5; m.W = one(m.n, (b, 1)); L.append((m, O.EYE, 0))
    return L
def lashes(B): m = merge([B.sub(B.G[f'helper-{s}-eyelashes-{i}']) for s in 'lr' for i in (1, 2)]); return [(m, O.LASH, 0)]

def outfit(key, B):
    hip = B.j('hong')[1]; L = []; add = lambda m, mid, wr: (O.hem(m, m.border()), L.append((m, mid, wr)))[0]; arms = 1.55
    if key == 'tienno':     # áo thun đen, quần túi hộp, giày thể thao, đồng hồ đen
        add(O.torso(B, .72, hip - .125, .030, .020, 16, .008, .020, .004), O.TEE, .5); p = O.legs(B, hip + .055, 1.97, .096, .090, .012, 11, .008, .005); add(p, O.PANTS, .7); L += cargo(B, p) + O.watch(B); arms = .60
    elif key == 'duyno':    # áo khoác đua xanh, sơ mi hồng bên trong, quần jean, kính gọng đen
        t = O.torso(B, .12, hip - .135, .020, .012, 14, .006, .014, .002); add(t, O.SHIRT, .5); L += O.collar(B, O.SHIRT, .030, .34, .034, .006, None, .004); m = O.open_front(B, O.torso(B, 1.95, hip - .085, .044, .026, 16, .016, .006, .010), .030, .070); add(m, O.JACKET, .7); L += O.collar(B, O.JACKET, .034, .56, 0, .014, None, .010); L += O.zipper(B, m); p = O.legs(B, hip + .055, 1.98, .086, .078, .010, 10, .007, .005); add(p, O.PANTS, .7); L += O.glasses(B, 'wayfarer') + O.watch(B)
    elif key == 'duccong':  # áo khoác jean, sơ mi trắng, quần jean sẫm ống rộng, kính tròn mảnh
        t = O.torso(B, .12, hip - .165, .020, .012, 14, .006, .014, .002); add(t, O.SHIRT, .5); L += O.collar(B, O.SHIRT, .030, .34, .034, .006, None, .004); m = O.open_front(B, O.torso(B, 1.95, hip - .055, .040, .026, 16, .016, .006, .010), .040, .085); add(m, O.JACKET, .7); L += O.collar(B, O.JACKET, .030, .60, .044, .014, None, .012); L += O.zipper(B, m); p = O.legs(B, hip + .055, 2.0, .104, .104, .012, 12, .008, .005); add(p, O.PANTS, .6); L += O.glasses(B, 'tron')
    else:                   # áo thun be, áo khoác rộng, balo, giày leo núi, vòng gỗ, kính xám
        t = O.torso(B, .12, hip - .150, .024, .012, 14, .006, .022, .003); add(t, O.TEE, .5); m = O.open_front(B, O.torso(B, 1.95, hip - .160, .056, .034, 18, .018, .008, .014), .050, .095); add(m, O.JACKET, .8); L += O.collar(B, O.JACKET, .028, .66, .040, .016, None, .014); L += O.zipper(B, m); p = O.legs(B, hip + .055, 1.93, .094, .086, .012, 10, .008, .006); add(p, O.PANTS, .7); L += O.backpack(B) + O.bracelet(B, '_p', 3) + O.glasses(B, 'bau')
    for s, k in SIDE: L += O.shoe(B, s, k, **(dict(sole=.036, h=.070, heel=.010, hi=.035, w=.052) if key == 'rom' else {}))[0]
    return L + O.helmet(B, H), arms
def cargo(B, p):  # túi hộp hai bên đùi, có nắp
    L = []; a, l, arm, leg = O.where(B, p); N = p.N()
    for s, k in SIDE:
        q = np.where((p.V[:, 0] * k > .05) & (np.abs(l - .72) < .34))[0]; out = N[q] @ np.array([k * .96, 0, .10]); c = q[out > .80]
        if len(c) < 6: continue
        P, n = p.V[c], N[c]; ax = B.j('cang' + s) - B.j('dui' + s); ax /= np.linalg.norm(ax); o = P.mean(0); nn = n.mean(0); nn -= ax * (nn @ ax); nn /= np.linalg.norm(nn); side = np.cross(ax, nn); t = cKDTree(p.V); G = []; Gw = []
        def pt(u, v, h): x = o + side * u + ax * v; d, i = t.query(x, k=3); w = 1 / np.maximum(d, 1e-4); w /= w.sum(); b = (p.V[i] * w[:, None]).sum(0); return x + nn * ((b - x) @ nn + h), (p.W[i] * w[:, None]).sum(0)
        for (u0, u1, v0, v1, h) in ((-.070, .070, -.075, .085, .016), (-.074, .074, -.090, -.040, .021)):
            U, VV = np.linspace(u0, u1, 9), np.linspace(v0, v1, 9); R = [[pt(u, v, h * min(1, min(i, 8 - i, j, 8 - j) * .8) - .003) for j, u in enumerate(U)] for i, v in enumerate(VV)]; g = grid([[x[0] for x in r] for r in R], [[x[1] for x in r] for r in R]); g.F = g.F if (normals(g.V, g.F).mean(0) @ nn) > 0 else g.F[:, ::-1]; L.append((g, O.PANTS, .5))
    return L

def write(key, B, parts):
    P, N, U, J, W, X, I = [], [], [], [], [], [], []; o = 0
    for m, mid, wr, *ex in parts:
        n = m.N() if getattr(m, 'nrm', None) is None else m.nrm / np.maximum(np.linalg.norm(m.nrm, axis=1, keepdims=True), 1e-9); f = m.F; tri = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); a = m.V[tri]; ar = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1); tri = tri[ar > 1e-10]; w = m.W; k = np.argsort(-w, 1)[:, :4]; v = np.take_along_axis(w, k, 1); v = v / v.sum(1, keepdims=True); q = np.floor(v * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1); u = m.uv.copy(); u = u - np.floor(u.min(0)) * 0
        P.append(m.V); N.append(n); U.append(u); J.append(k); W.append(q); x = np.zeros((m.n, 4)); x[:, 0] = mid; x[:, 2] = np.clip(np.broadcast_to(wr, (m.n,)), 0, 1) * 255; x[:, 3] = (np.clip(ex[0], 0, 1) * 255 if ex else 0); X.append(x); I.append(tri + o); o += m.n
    blob, meta = bytearray(), {}
    for k, a, t in (('p', P, np.float32), ('n', N, np.float32), ('uv', U, np.float32), ('j', J, np.uint8), ('w', W, np.uint8), ('x', X, np.uint8), ('i', I, np.uint32)):
        while len(blob) % 4: blob.append(0)
        v = np.concatenate(a).astype(t).reshape(-1); meta[k] = [len(blob), len(v)]; blob += v.tobytes()
    open(f'{OUT}/{key}.bin', 'wb').write(blob); json.dump(dict(data=meta, t=[26000, 8000, 1500], bones=[[b[0], BI[b[1]] if b[1] else -1] for b in BONES], rest=[[round(float(x), 5) for x in j] for j in B.J], info=dict(cao=B.o['cao'], got=[round(float(B.j('chan' + s)[1]), 4) for s, _ in SIDE])), open(f'{OUT}/{key}.json', 'w')); print(key, 'đỉnh', o, 'tam giác', sum(len(i) for i in I), {k: len(i) for k, i in enumerate(I)})

LAYER = ['tienno', 'duyno', 'duccong', 'rom']   # thứ tự lớp trong mảng ảnh da skin_a, trùng với da trong web/js/actors/looks.js
if __name__ == '__main__':
    for key in sys.argv[1:] or CHAR: B = Body(CHAR[key]); L, arms = outfit(key, B); write(key, B, [(skin(B, arms), O.SKIN, 0)] + eyes(B) + lashes(B) + L + H.hair(B, H.style(STYLE[key]), len(key))); os.makedirs(HERE + '/../cache/pack/skin', exist_ok=True); H.paint(B, PAINT[key]).save(HERE + f'/../cache/pack/skin/A{LAYER.index(key):02d}.png', compress_level=1)
