#!/usr/bin/env python3
"""Chụp cỏ và cây thấp từ bản quét 3D (Poly Haven, CC0) thành dải ảnh nhìn ngang, dùng cho hệ thống cỏ trong game.
   python herbs.py <thư mục glTF> <thư mục ra> [mã dải...]   (chạy bằng Blender dạng module)
Mỗi dải ghép nhiều bụi thật đặt ngẫu nhiên cạnh nhau; ảnh A là màu + độ trong, ảnh N là pháp tuyến."""
import bpy, json, os, sys, math
import numpy as np
from mathutils import Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plants as P
# mã: (rộng m, cao m, [(mẫu, lọc tên nút, số bụi, tỷ lệ nhỏ nhất, lớn nhất, dùng ảnh khô)], độ dày dải theo chiều sâu)
S = {
  'lawn_a':  (.50, .125, [('grass_bermuda_01', 'medium|tall|small|large', 70, .8, 1.35, 0), ('grass_medium_01', 'small', 5, .45, .62, 0)], .09),
  'lawn_b':  (.50, .125, [('grass_bermuda_01', 'medium|small|flat|dead', 55, .8, 1.3, 0), ('grass_medium_02', '_a', 9, .5, .7, 0)], .09),
  'mid_a':   (.70, .26, [('grass_medium_01', 'mid|small', 12, .9, 1.25, 0), ('grass_medium_01', 'tall', 7, .6, .85, 0)], .13),
  'mid_b':   (.70, .26, [('grass_medium_02', '_a|_b|_c', 11, .85, 1.2, 0), ('grass_medium_01', 'tall', 6, .55, .8, 0)], .13),
  'mid_dry': (.70, .26, [('grass_medium_01', 'mid|small', 11, .9, 1.25, 1), ('grass_medium_01', 'tall', 9, .6, .85, 1)], .13),
  'tall_a':  (.95, .50, [('grass_medium_01', 'tall', 20, 1.1, 1.55, 0), ('grass_medium_02', '_d|_e', 6, .9, 1.2, 0)], .2),
  'tall_dry': (.95, .50, [('grass_medium_01', 'tall', 22, 1.1, 1.55, 1), ('grass_medium_02', '_d|_e', 5, .9, 1.2, 1)], .2),
  'weeds':   (.60, .28, [('weed_plant_02', '_a|_b|_c', 4, 1.0, 1.35, 0), ('nettle_plant', 'tall|medium', 6, 1.0, 1.25, 0), ('dandelion_01', '_c|_d|_e', 3, .9, 1.2, 0), ('grass_medium_01', 'small|tall', 5, .5, .8, 0)], .12),
  'flowers': (.60, .30, [('flower_heliophila', 'small', 3, .75, .95, 0), ('celandine_01', '_a|_b|_e', 5, .9, 1.25, 0), ('grass_medium_01', 'tall', 5, .5, .8, 0)], .12),
  'fern':    (1.10, .46, [('fern_02', '_b|_c|_a|_d', 4, .72, 1.0, 0)], .15),
  'shrub':   (.80, .42, [('shrub_03', '', 11, .8, 1.08, 0), ('grass_medium_01', 'tall', 4, .8, 1.1, 0)], .16),
  'reed':    (1.30, 1.65, [('grass_medium_01', 'tall', 26, 3.4, 5.0, 1), ('grass_medium_01', 'tall', 14, 2.2, 3.6, 0)], .3),
}
def mats(root, m, dry):
    T = f'{root}/{m}/textures'; L = sorted(os.listdir(T)); one = lambda k: next((f'{T}/{f}' for f in L if k in f), None); x = bpy.data.materials.new(m + ('_dry' if dry else '')); x.use_nodes = True
    for f in ((one('dry_diff') if dry else None) or f'{T}/{m}_diff_1k.jpg', one('alpha') or one('opacity'), one('nor_gl')):
        if f: n = x.node_tree.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f, check_existing=True)
    return x
def pieces(root, m, flt):  # lưới các bụi trong mẫu, gốc đưa về 0
    import re
    a = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{root}/{m}/{m}.gltf'); N = [o for o in bpy.data.objects if o not in a]; out = []
    for o in N:
        if o.type == 'MESH' and re.search(flt or '.', o.name.replace(m, '')):
            t = P.Tris(o); W = np.array(o.matrix_world); t.p = t.p @ W[:3, :3].T; t.n = t.n @ np.linalg.inv(W[:3, :3]); q = t.p.reshape(-1, 3); c = (q.min(0) + q.max(0)) / 2; t.p -= [c[0], c[1], q[:, 2].min()]; out.append(t)
    for o in N: bpy.data.objects.remove(o, do_unlink=True)
    return out
def main(root, out, *ids):
    os.makedirs(out, exist_ok=True); meta = {}
    for key, (w, h, L, dp) in S.items():
        meta[key] = (w, h)
        if ids and key not in ids: continue
        P.reset(); rng = np.random.default_rng(len(key) * 131 + ord(key[-1])); M, G, k = [], [], 0
        for m, flt, n, s0, s1, dry in L:
            Z = pieces(root, m, flt); assert Z, (m, flt); M.append(mats(root, m, dry)); xs = (np.arange(n) + rng.uniform(.1, .9, n)) / n; rng.shuffle(xs)
            for i in range(n):
                t = Z[rng.integers(len(Z))]; a, sc = rng.uniform(0, 6.283), rng.uniform(s0, s1); c, s = math.cos(a), math.sin(a); R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]); q = t.p @ R.T * sc; zmax = q[..., 2].max()
                if zmax > h * .985: q *= h * .985 / zmax
                lo, hi = q[..., 0].min(), q[..., 0].max(); x = -w / 2 * .985 - lo + xs[i] * max(0, w * .985 - (hi - lo)); q = q + [x, rng.uniform(-dp, dp), 0]; g = t.pick(np.ones(len(q), bool)); g.p = q; g.n = t.n @ R.T; g.m = np.full(len(q), k); G.append(g)
            k += 1
        A = G[0]
        for f in ('p', 'uv', 'n', 'm', 'area', 'c'): setattr(A, f, np.concatenate([getattr(g, f) for g in G]))
        src = [dict(color=P.flat(m, 'color', .10 if h < .3 else .2), normal=P.flat(m, 'normal')) for m in M]; o = P.mesh(A, key, [s['color'] for s in src]); P.shoot(o, src, (np.array((0, 0, h / 2)), (1, 0, 0), (0, 0, 1), (0, -1, 0)), w, h, 512, 256, f'{out}/{key}', 48, .1); print(key, 'xong', len(A.p), 'tam giác', flush=True)
    json.dump(meta, open(f'{out}/meta.json', 'w'))
if __name__ == '__main__': main(*sys.argv[1:])
