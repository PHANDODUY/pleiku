#!/usr/bin/env python3
"""Dựng cây cho game từ bản quét 3D (Poly Haven, CC0). Chạy bằng Blender dạng module Python:
   python plants.py <mã cây> <thư mục blend> <thư mục ra>
Với mỗi cây:
  1. Gom tam giác lá thành chùm (k-means). Mỗi chùm thành ba thẻ vuông góc nhau, theo trục chính của chính chùm lá đó.
  2. Chụp vài chùm tiêu biểu thành ảnh thẻ: màu + độ trong, pháp tuyến.
  3. Thân và cành: giảm lưới từ bản quét, giữ nguyên UV.
  4. Độ tối trong tán: cho tia xuyên qua mật độ lá (Beer-Lambert) theo 14 hướng.
  5. Chụp cây từ 8 hướng để vẽ khi ở xa.
"""
import bpy, json, math, os, sys
import numpy as np
from mathutils import Matrix, Vector
from scipy.cluster.vq import kmeans2
from scipy.ndimage import gaussian_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

SPECS = {
  # n: số chùm lá ở ba mức chi tiết; trunk: số tam giác thân ở ba mức; k: phóng to; ex: số chùm chụp mẫu
  'pine_a': dict(sink=.24, f='pine_tree_01', o='pine_tree_01_a_LOD2', leaf=['twig'], n=(620, 250, 80), trunk=(4200, 900, 120), tone=(1, 1, 1)),
  'pine_c': dict(sink=.24, f='pine_tree_01', o='pine_tree_01_c_LOD2', leaf=['twig'], n=(560, 230, 74), trunk=(3800, 800, 110), tone=(1, 1, 1), share='pine_a'),
  'pine_s': dict(f='pine_sapling_medium', o='pine_sapling_medium_b_LOD2', leaf=['twig'], n=(400, 170, 56), trunk=(2200, 500, 80), tone=(1, 1, 1), share='pine_a'),
  'broad':  dict(sink=.30, f='jacaranda_tree', o='jacaranda_tree_LOD1', leaf=['leaves'], n=(620, 250, 80), trunk=(6500, 1500, 220), k=.62),
  'ficus1': dict(f='island_tree_01', o='island_tree_01_LOD1', leaf=['leaves'], n=(720, 290, 92), trunk=(5000, 1100, 160)),
  'ficus2': dict(f='island_tree_02', o='island_tree_02_LOD1', leaf=['leaves'], n=(660, 270, 84), trunk=(5000, 1100, 160), share='ficus1'),
  'ficus3': dict(f='island_tree_03', o='island_tree_03_LOD1', leaf=['leaves'], n=(620, 250, 80), trunk=(5000, 1100, 160), share='ficus1'),
  'small':  dict(f='tree_small_02', o='tree_small_02_LOD1', leaf=['leaves'], n=(480, 210, 64), trunk=(3200, 700, 110)),
  'bush_a': dict(f='searsia_lucida', o='searsia_lucida_b_LOD1', leaf=['leaves'], n=(150, 60, 18), trunk=(900, 260, 40)),
  'bush_b': dict(f='searsia_lucida', o='searsia_lucida_e_LOD1', leaf=['leaves'], n=(70, 30, 10), trunk=(420, 120, 0), share='bush_a'),
}
rng = np.random.default_rng(7)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.use_denoising = False; c.transparent_max_bounces = 48; c.max_bounces = 2; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.2
    r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('THREADS', 2)); r.use_persistent_data = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; return sc

def load(path, name):
    with bpy.data.libraries.load(path, link=False) as (a, b): b.objects = [o for o in a.objects if o == name]
    base = os.path.dirname(os.path.abspath(path))
    for i in bpy.data.images:
        if i.filepath: i.filepath = os.path.join(base, 'textures', os.path.basename(bpy.path.abspath(i.filepath).replace('\\', '/')))
    return b.objects[0]

class Tris:  # lưới dạng mảng numpy, một dòng cho một tam giác
    def __init__(s, o):
        m = o.data; m.calc_loop_triangles(); n = len(m.loop_triangles); g = lambda a, k, t, w: (lambda z: (a.foreach_get(k, z), z)[1])(np.empty(n * w, t)).reshape(n, w)
        V = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', V); V = V.reshape(-1, 3); vi = g(m.loop_triangles, 'vertices', np.int32, 3); li = g(m.loop_triangles, 'loops', np.int32, 3); mi = g(m.loop_triangles, 'material_index', np.int32, 1)[:, 0]
        U = np.empty(len(m.loops) * 2, np.float32); s.uvs(m, U); N = np.empty(len(m.loops) * 3, np.float32)
        try: m.corner_normals.foreach_get('vector', N)
        except Exception: pass
        s.p = V[vi]; s.uv = U.reshape(-1, 2)[li]; s.n = N.reshape(-1, 3)[li]; s.m = mi; s.mats = [x.name if x else '' for x in m.materials]; e1, e2 = s.p[:, 1] - s.p[:, 0], s.p[:, 2] - s.p[:, 0]; c = np.cross(e1, e2); s.area = np.linalg.norm(c, axis=1) / 2; s.c = s.p.mean(1)
        nv = len(V); s.isl = connected_components(coo_matrix((np.ones(n * 2), (np.r_[vi[:, 0], vi[:, 0]], np.r_[vi[:, 1], vi[:, 2]])), (nv, nv)), directed=False)[1][vi[:, 0]]  # số hiệu mảnh rời: mỗi chiếc lá là một mảnh
    @staticmethod
    def uvs(m, U):  # vài tệp lưu UV dưới dạng vector 3 chiều ở góc đa giác
        if m.uv_layers.active: m.uv_layers.active.data.foreach_get('uv', U); return
        a = next(a for a in m.attributes if a.domain == 'CORNER' and 'UV' in a.name and a.data_type in ('FLOAT_VECTOR', 'FLOAT2')); k = 3 if a.data_type == 'FLOAT_VECTOR' else 2; V = np.empty(len(m.loops) * k, np.float32); a.data.foreach_get('vector', V); U[:] = V.reshape(-1, k)[:, :2].reshape(-1)
    def pick(s, mask):
        t = object.__new__(Tris); t.p, t.uv, t.n, t.m, t.area, t.c, t.mats, t.isl = s.p[mask], s.uv[mask], s.n[mask], s.m[mask], s.area[mask], s.c[mask], s.mats, s.isl[mask]; return t

def mesh(t, name, mats, scale=1, nrm=True):
    n = len(t.p); m = bpy.data.meshes.new(name); m.vertices.add(n * 3); m.vertices.foreach_set('co', (t.p.reshape(-1) * scale).astype(np.float32)); m.loops.add(n * 3); m.loops.foreach_set('vertex_index', np.arange(n * 3, dtype=np.int32)); m.polygons.add(n); m.polygons.foreach_set('loop_start', np.arange(0, n * 3, 3, dtype=np.int32)); m.update(calc_edges=True); u = m.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', t.uv.reshape(-1).astype(np.float32))
    for x in mats: m.materials.append(x)
    m.polygons.foreach_set('material_index', t.m.astype(np.int32)); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    if not nrm: return o   # cây đầy đủ rất nhiều lá: dùng pháp tuyến của mặt cho nhanh
    try: m.normals_split_custom_set(t.n.reshape(-1, 3).tolist())
    except Exception: pass
    return o

def images(mat):  # tìm ảnh màu, độ trong, pháp tuyến của vật liệu gốc
    r = {}
    for n in mat.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image:
            f = os.path.basename(n.image.filepath).lower(); k = 'alpha' if 'alpha' in f or 'opacity' in f else 'nor' if '_nor' in f else 'rough' if 'rough' in f else 'color' if 'diff' in f or '_col' in f else None
            if k: r[k] = n.image
    return r

def flat(mat, mode, ao=0.):  # vật liệu phẳng chỉ xuất dữ liệu: màu (kèm AO cục bộ) hoặc pháp tuyến theo hướng camera
    im = images(mat); m = bpy.data.materials.new('f_' + mat.name + mode); m.use_nodes = True; T = m.node_tree; N, L = T.nodes, T.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission')
    if mode == 'color':
        t = N.new('ShaderNodeTexImage'); t.image = im['color']; c = t.outputs[0]
        if ao > 0:
            a = N.new('ShaderNodeAmbientOcclusion'); a.samples = 8; a.inputs['Distance'].default_value = ao; r = N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = .16; r.inputs['To Max'].default_value = 1.38; L.new(a.outputs['AO'], r.inputs['Value']); x = N.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; L.new(c, x.inputs[0]); L.new(r.outputs[0], x.inputs['Scale']); c = x.outputs[0]
        L.new(c, em.inputs[0])
    else:
        g = N.new('ShaderNodeNewGeometry'); n = g.outputs['Normal']
        if 'nor' in im: b = N.new('ShaderNodeNormalMap'); t = N.new('ShaderNodeTexImage'); t.image = im['nor']; t.image.colorspace_settings.name = 'Non-Color'; L.new(t.outputs[0], b.inputs['Color']); b.inputs['Strength'].default_value = .8; n = b.outputs[0]
        v = N.new('ShaderNodeVectorTransform'); v.vector_type = 'NORMAL'; v.convert_from = 'WORLD'; v.convert_to = 'CAMERA'; L.new(n, v.inputs[0]); s = N.new('ShaderNodeVectorMath'); s.operation = 'MULTIPLY_ADD'; s.inputs[1].default_value = (.5, .5, -.5); s.inputs[2].default_value = (.5, .5, .5); L.new(v.outputs[0], s.inputs[0])
        L.new(s.outputs[0], em.inputs[0])
    if 'alpha' in im:
        t = N.new('ShaderNodeTexImage'); t.image = im['alpha']; t.image.colorspace_settings.name = 'Non-Color'; tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); g = N.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .4; L.new(t.outputs[0], g.inputs[0]); L.new(g.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0])
    else: L.new(em.outputs[0], out.inputs[0])
    return m

MESH_ONLY = os.environ.get('MESH_ONLY')  # chỉ dựng lại lưới, giữ ảnh đã chụp
SKIP_IMP = os.environ.get('SKIP_IMP')    # giữ ảnh nhìn xa đã chụp
def shoot(o, src, frame, w, h, W, H, path, spp=24, ao=.35):
    """frame: (tâm, trục ngang, trục đứng, hướng nhìn ra ngoài). Xuất <path>_a.png (màu) và <path>_n.png (pháp tuyến)."""
    if MESH_ONLY: return
    sc = bpy.context.scene; c, x, y, z = [Vector(v) for v in frame]; cam = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    d = cam.data; d.type = 'ORTHO'; d.clip_start = .01; d.clip_end = 400; R = 60; cam.matrix_world = Matrix(((x[0], y[0], z[0], c[0] + z[0] * R), (x[1], y[1], z[1], c[1] + z[1] * R), (x[2], y[2], z[2], c[2] + z[2] * R), (0, 0, 0, 1))); sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = W, H; d.sensor_fit = 'HORIZONTAL'; d.ortho_scale = w; sc.render.pixel_aspect_x = 1; sc.render.pixel_aspect_y = 1
    asp = (h / H) / (w / W); sc.render.pixel_aspect_y = max(asp, 1); sc.render.pixel_aspect_x = max(1 / asp, 1)
    if asp < 1: d.ortho_scale = w
    for mode, suf, n in (('color', 'a', spp), ('normal', 'n', max(8, spp // 2))):
        for i, m in enumerate(src): o.data.materials[i] = m[mode]
        sc.cycles.samples = n; sc.view_settings.view_transform = 'Standard' if mode == 'color' else 'Raw'; sc.render.filepath = f'{path}_{suf}.png'; bpy.ops.render.render(write_still=True)

def axes(P, w):  # trục chính của đám điểm có trọng số
    c = (P * w[:, None]).sum(0) / w.sum(); Q = (P - c) * np.sqrt(w / w.sum())[:, None]; _, s, vt = np.linalg.svd(Q, full_matrices=False); return c, vt, s

def kmeans(P, n, it=16):  # k-means nhanh bằng cây KD; tâm ban đầu chọn rải đều (lấy mẫu gấp 6 rồi giữ các điểm xa nhau)
    from scipy.spatial import cKDTree
    S = P[rng.choice(len(P), min(len(P), n * 6), replace=False)]; keep = [0]; d = np.linalg.norm(S - S[0], axis=1)
    for _ in range(n - 1): i = int(d.argmax()) if _ % 3 else int(rng.choice(len(S), p=d ** 2 / (d ** 2).sum())); keep.append(i); d = np.minimum(d, np.linalg.norm(S - S[i], axis=1))
    C = S[keep].copy()
    for _ in range(it):
        lab = cKDTree(C).query(P)[1]; k = np.bincount(lab, minlength=n)
        for a in range(3): m = np.bincount(lab, weights=P[:, a], minlength=n); C[:, a] = np.where(k > 0, m / np.maximum(k, 1), C[:, a])
    return C, lab

def cluster(L, n):
    q = rng.choice(len(L.c), min(60000, len(L.c)), p=L.area / L.area.sum()); C, lab = kmeans(L.c[q], n); ok = np.bincount(lab, minlength=n) > 12; out = []
    for i in np.nonzero(ok)[0]:
        P = L.p[q[lab == i]].reshape(-1, 3); c, vt, s = axes(P, np.ones(len(P))); X = (P - c) @ vt.T; lo, hi = np.percentile(X, 3, 0), np.percentile(X, 97, 0); m = (lo + hi) / 2; out.append((c + m @ vt, vt, (hi - lo) / 2 * 1.10))
    return out

PAD = 1.22  # khung ảnh rộng hơn chùm lá để lá ở rìa không bị cắt
def exemplar(A, isL, c, vt, h):  # lá phải nằm trọn trong khung; cành nhỏ thì cắt theo hình bầu dục
    X = (A.p - c) @ vt.T; near = (np.abs(X[:, 0]) < h * 2.5).all(1); idx = np.nonzero(near)[0]; X, isl, lf = X[idx], A.isl[idx], isL[idx]; _, k = np.unique(isl, return_inverse=True); n = k.max() + 1; hi = np.zeros((n, 3)); np.maximum.at(hi, k, np.abs(X).max(1)); cen = np.zeros((n, 3)); w = np.zeros(n); np.add.at(cen, k, X.mean(1)); np.add.at(w, k, 1); cen /= w[:, None]; F = []
    for a, b, d in ((0, 1, 2), (0, 2, 1)): inside = (hi[:, a] < h[a] * PAD * .985) & (hi[:, b] < h[b] * PAD * .985) & (np.abs(cen[:, d]) < h[d] * 1.15) & ((np.abs(cen[:, a] / h[a]) ** 2.6 + np.abs(cen[:, b] / h[b]) ** 2.6) < 1.18); q = X.mean(1); tw = ((q[:, a] / (h[a] * PAD)) ** 2 + (q[:, b] / (h[b] * PAD)) ** 2 < .80) & (np.abs(q[:, d]) < h[d]); F.append(A.pick(idx[np.where(lf, inside[k], tw)]))
    return None, F

def density(L, cell):  # mật độ diện tích lá trên lưới ô
    lo = L.c.min(0) - cell * 2; n = np.ceil((L.c.max(0) - lo) / cell).astype(int) + 3; D = np.zeros(n, np.float32); i = ((L.c - lo) / cell).astype(int); np.add.at(D, tuple(i.T), L.area); return gaussian_filter(D / cell ** 3, .8), lo, cell
DIRS = np.array([(math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)) for e, k in ((math.radians(12), 5), (math.radians(40), 5), (math.radians(70), 3), (math.radians(90), 1)) for a in (np.arange(k) / k * 2 * math.pi + e)])
def occl(P, grid, k=.42):  # phần trời còn thấy qua tán lá
    D, lo, cell = grid; acc = np.zeros(len(P)); W = 0
    for d in DIRS:
        od = np.zeros(len(P))
        for s in np.arange(.5, 14) * cell * 1.1:
            i = ((P + d * s - lo) / cell).astype(int); ok = ((i >= 0) & (i < D.shape)).all(1); j = i[ok]; od[ok] += D[j[:, 0], j[:, 1], j[:, 2]] * cell * 1.1
        w = .35 + d[2]; acc += np.exp(-k * od) * w; W += w
    return acc / W

def trunk(T, n):
    """Giảm lưới thân cành xuống khoảng n tam giác. Cành con là các mảnh rời nên giữ lại từ to tới nhỏ; phần bỏ đi đã có trong ảnh thẻ lá."""
    import bmesh
    ar = np.bincount(T.isl, weights=T.area); order = np.argsort(-ar); order = order[ar[order] > 0]; keep = min(len(order), max(1, n // 12))
    while True:
        o = mesh(T.pick(np.isin(T.isl, order[:keep])), 'trunk', [bpy.data.materials.new(x or 'm') for x in T.mats]); m = o.data; b = bmesh.new(); b.from_mesh(m); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0015); b.to_mesh(m); b.free()
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, n / max(1, len(m.polygons))); d.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); dg.update(); r = bpy.data.objects.new('t2', bpy.data.meshes.new_from_object(o.evaluated_get(dg))); t = Tris(r); bpy.data.objects.remove(o)
        if len(t.p) <= n * 1.25 or keep <= 1: return t
        keep = max(1, int(keep * .6))

def clean(t, lim):  # bỏ các tam giác hỏng do giảm lưới: bề ngang lớn hơn hẳn thân cây
    e = np.linalg.norm(t.p - np.roll(t.p, 1, axis=1), axis=2); w = 2 * t.area / np.maximum(e.max(1), 1e-6); return t.pick(w < min(lim, max(.22, 4 * float(np.percentile(w, 99)))))

def skeleton(T, n, H, sides=5):
    """Thân cho mức xa: cắt thân thành từng lát theo chiều cao, mỗi lát tách thành các cành, nối lại bằng ống 5 cạnh. Gọn và không bị nhọn đầu như giảm lưới."""
    q = T.p.reshape(-1, 3); q = q[rng.choice(len(q), min(len(q), 60000), replace=False)]; q = q[q[:, 2] > -.2]; m = 11; dz = H / m; lay = []
    for i in range(m):
        s = q[(q[:, 2] >= i * dz) & (q[:, 2] < (i + 1) * dz)]
        if len(s) < 20: lay.append([]); continue
        cell = max(.10, H * .012); g = np.floor(s[:, :2] / cell).astype(int); u, inv = np.unique(g, axis=0, return_inverse=True); inv = inv.reshape(-1); d = np.abs(u[:, None] - u[None]).max(2) <= 1; lab = connected_components(coo_matrix(d))[1][inv]; L = []
        for k in range(lab.max() + 1):
            c = s[lab == k]
            if len(c) < 12: continue
            o = c.mean(0); w = np.sqrt(np.maximum(np.linalg.eigvalsh(np.cov((c[:, :2] - o[:2]).T) + np.eye(2) * 1e-9), 0)); r = float(w[0] * 1.41)
            if r > H * .0022: L.append((o, r))
        lay.append(L)
    if any(lay):  # lát cắt ở tán cao gộp cả chùm cành thành một khối to: chặn bán kính theo độ thuôn của thân
        r0 = max(r for _, r in next(L for L in lay if L)); lay = [[(o, min(r, r0 * max(.14, 1 - .95 * (i + .5) / m))) for o, r in L] for i, L in enumerate(lay)]
    F = []
    for a, b in zip(lay[:-1], lay[1:]):
        for o, r in b:
            if not a: continue
            j = min(range(len(a)), key=lambda j: np.linalg.norm(a[j][0] - o))
            if np.linalg.norm(a[j][0] - o) < dz * 2.1: F.append((a[j][0], max(a[j][1], r), o, r))
    F.sort(key=lambda f: -(f[1] + f[3])); F = F[:max(3, n // (sides * 2))]; P_, U_, N_ = [], [], []
    if lay[0]: o, r = max(lay[0], key=lambda c: c[1]); F.append((o * [1, 1, 0] + [0, 0, -.25], r * 1.12, o, r))
    for p0, r0, p1, r1 in F:
        for i in range(sides):
            a, b = i / sides * 2 * math.pi, (i + 1) / sides * 2 * math.pi; d0, d1 = np.array([math.cos(a), math.sin(a), 0]), np.array([math.cos(b), math.sin(b), 0]); V = [p0 + d0 * r0, p0 + d1 * r0, p1 + d1 * r1, p1 + d0 * r1]; U = [(i / sides, p0[2] / 1.4), ((i + 1) / sides, p0[2] / 1.4), ((i + 1) / sides, p1[2] / 1.4), (i / sides, p1[2] / 1.4)]; N = [d0, d1, d1, d0]
            for t in ((0, 1, 2), (0, 2, 3)): P_.append([V[j] for j in t]); U_.append([U[j] for j in t]); N_.append([N[j] for j in t])
    t = object.__new__(Tris); t.p, t.uv, t.n = [np.array(x, np.float32) for x in (P_, U_, N_)]; mi = next((i for i, x in enumerate(T.mats) if 'branch' in x or x.endswith('_bark')), int(np.bincount(T.m).argmax())); t.m = np.full(len(t.p), mi, np.int32); t.mats = T.mats; return t

def main(key, root, out):
    S = SPECS[key]; reset(); d = f"{root}/{S['f']}"; o = load(f"{d}/{next(x for x in os.listdir(d) if x.endswith('.blend'))}", S['o']); M = list(o.data.materials); any_ = next(m for m in M if m); T = Tris(o); T.mats = [x or any_.name for x in T.mats]; process(key, S, T, [m or any_ for m in M], out)

def process(key, S, A, mats, out):
    os.makedirs(f'{out}/{key}', exist_ok=True); K = S.get('k', 1); isL = np.array([any(q in x for q in S['leaf']) for x in A.mats])[A.m]
    c0 = A.p[~isL].reshape(-1, 3); base = c0[c0[:, 2] < c0[:, 2].min() + .3]; A.p -= [*base[:, :2].mean(0), A.p[..., 2].min() + S.get('sink', .10)]; A.c = A.p.mean(1); dead = np.array(['dead' in x for x in A.mats])[A.m]; L, T = A.pick(isL), A.pick(~isL & ~dead); print(key, 'lá', len(L.p), 'thân', len(T.p), 'cao', round(float(A.p[..., 2].max() * K), 2), flush=True)
    src = [dict(color=flat(m, 'color', .35), normal=flat(m, 'normal')) for m in mats]; TL = S.get('tl', (3, 1)); meta = dict(key=key, ntile=2 * sum(TL), nt0=2 * TL[0], mats=A.mats, tone=S.get('tone', (1, 1, 1)), img={m.name: {**{k: os.path.basename(v.filepath) for k, v in images(m).items()}, **({'_dir': os.path.dirname(next(iter(images(m).values())).filepath)} if images(m) else {})} for m in mats}, k=K, share=S.get('share'))
    size = np.ptp(L.p.reshape(-1, 3), 0); grid = density(L, float(size.max()) / 26); C = [cluster(L, n) for n in S['n']]; cen = L.c.mean(0); R = np.linalg.norm(L.c - cen, axis=1).max(); res = {}
    if not S.get('share'):  # ảnh thẻ: 3 chùm nhỏ cho mức gần (lớp 0-5), 2 chùm lớn cho mức xa (lớp 6-9); mỗi chùm chụp hai mặt. Bỏ cành to vì cành đã có lưới riêng
        meta['tiles'] = []; thin = isL | np.array([('branch' in x or 'twig' in x) for x in A.mats])[A.m]; A2 = A.pick(thin); L2 = isL[thin]
        for lv, ne in enumerate(TL):
            sz = np.array([c[2][0] * c[2][1] for c in C[lv]]); asp = np.array([max(c[2][0], c[2][1]) / max(min(c[2][0], c[2][1]), 1e-3) for c in C[lv]]); dens = np.array([L.area[(np.abs((L.c - c[0]) @ c[1].T) < c[2]).all(1)].sum() / (c[2][0] * c[2][1] * 4) for c in C[lv]]); score = np.abs(np.log(sz / np.median(sz))) + .8 * np.maximum(asp - 1.35, 0) - .9 * np.minimum(dens / np.median(dens), 2); ex = np.argsort(score)[:ne * 3][::3]
            for i in ex:
                c, vt, h = C[lv][i]; ob, F = exemplar(A2, L2, c, vt, h)
                for v, (a, b) in enumerate(((0, 1), (0, 2))): x, y = vt[a], vt[b]; ob = mesh(F[v], 'ex', [s['color'] for s in src]); shoot(ob, src, (c, x, y, np.cross(x, y)), h[a] * 2 * PAD, h[b] * 2 * PAD, 512, 512, f"{out}/{key}/tile{len(meta['tiles'])}", 32, .25 if lv == 0 else .4); bpy.data.objects.remove(ob); meta['tiles'].append(dict(w=float(h[a] * 2 * PAD * K), h=float(h[b] * 2 * PAD * K)))
    z_ = T.p.reshape(-1, 3); z_ = z_[(z_[:, 2] > .15) & (z_[:, 2] < 1.2)]; rr = np.percentile(np.linalg.norm(z_[:, :2] - np.median(z_[:, :2], 0), axis=1), [50, 90]) if len(z_) else (.2, .3); rb = max(.05, float(rr[0] * 1.35)) if rr[1] > rr[0] * 3 else max(.12, float(rr[1]))  # cây non có cành sát đất: lấy trung vị, nếu không cành sẽ bị tính là thân
    for lod, cl in enumerate(C):  # lưới thẻ lá
        P, U, N, X = [], [], [], []
        for i, (c, vt, h) in enumerate(cl):
            var = int(rng.integers(TL[0])) if lod == 0 else TL[0] + int(rng.integers(TL[1])); fx, fy = rng.choice([-1, 1], 2); grow = PAD * [1.0, 1.04, 1.18][lod]; o_ = c - cen; o_ = o_ / max(1e-3, np.linalg.norm(o_))
            t_ = rng.normal(0, .38, 3); K_ = np.array([[0, -t_[2], t_[1]], [t_[2], 0, -t_[0]], [-t_[1], t_[0], 0]]); q_, _ = np.linalg.qr(np.eye(3) + K_); q_ *= np.sign(np.diag(q_)); vt = vt @ q_.T  # xoay lệch để thẻ không xếp hàng
            for a, b, z, tile in (((0, 1, 2, 0), (0, 2, 1, 1), (1, 2, 0, 1)) if lod < 2 else ((0, 1, 2, 0), (0, 2, 1, 1))):
                x, y = vt[a] * h[a] * grow, vt[b] * h[b] * grow; nz = np.cross(vt[a], vt[b]); nz = nz if nz @ (o_ + [0, 0, .5]) > 0 else -nz
                bend = nz * min(h[a], h[b]) * .22
                q = [(-1, -1), (0, -1), (1, -1), (-1, 1), (0, 1), (1, 1)] if lod == 0 else [(-1, -1), (1, -1), (-1, 1), (1, 1)]; vs = [c + x * s + y * t - bend * (abs(s) if lod == 0 else 0) + (bend * .5 if lod == 0 else 0) for s, t in q]; us = [(.5 + .5 * s * fx, .5 + .5 * t * fy) for s, t in q]; ns = [(lambda v: v / np.linalg.norm(v))(o_ * .75 + (v - c) / max(h) * .55 + nz * .35 + [0, 0, .22]) for v in vs]; F = [(0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4)] if lod == 0 else [(0, 1, 3), (0, 3, 2)]
                for f in F: P.append([vs[j] for j in f]); U.append([us[j] for j in f]); N.append([ns[j] for j in f]); X.append((var * 2 + tile, i))
        P, U, N, X = np.array(P, np.float32), np.array(U, np.float32), np.array(N, np.float32), np.array(X); oc = occl(P.reshape(-1, 3), grid).reshape(-1, 3); nt = S['trunk'][lod]; res[f'lp{lod}'], res[f'lu{lod}'], res[f'ln{lod}'], res[f'lx{lod}'], res[f'lo{lod}'] = P * K, U, N, X, oc
        if nt: t = skeleton(T, nt, float(T.p[..., 2].max())) if lod == 2 else clean(trunk(T, nt), rb * (1.05 if lod == 0 else 1.3)); res[f'tp{lod}'], res[f'tu{lod}'], res[f'tn{lod}'], res[f'tm{lod}'], res[f'to{lod}'] = t.p * K, t.uv, t.n, t.m, occl(t.p.reshape(-1, 3), grid, .30).reshape(-1, 3)
        print(' mức', lod, 'thẻ', len(P), 'thân', len(res.get(f'tp{lod}', [])), 'độ thoáng', round(float(oc.mean()), 2), flush=True)
    full = mesh(A, 'full', [s['color'] for s in src], nrm=len(A.p) < 200000); Z = float(A.p[..., 2].max()); r = float(np.percentile(np.linalg.norm(A.p.reshape(-1, 3)[:, :2], axis=1), 99.8)) * 1.02; meta.update(H=Z * K, R=r * K)
    for v in range(0 if SKIP_IMP else 8): a = v / 8 * 2 * math.pi; z = np.array((math.cos(a), math.sin(a), .12)); z /= np.linalg.norm(z); x = np.array((-math.sin(a), math.cos(a), 0)); y = np.cross(z, x); shoot(full, src, (np.array((0, 0, Z / 2)), x, y, z), r * 2, Z, 256, 256, f'{out}/{key}/imp{v}', 24, .8)
    np.savez_compressed(f'{out}/{key}/mesh.npz', **res); json.dump(meta, open(f'{out}/{key}/meta.json', 'w'), ensure_ascii=False); print(key, 'xong H', round(Z * K, 2), 'R', round(r * K, 2), flush=True)

if __name__ == '__main__': main(*sys.argv[-3:])
