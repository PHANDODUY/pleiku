#!/usr/bin/env python3
"""Dựng các loài cây của Pleiku chưa có bản quét miễn phí: sao đen, bằng lăng, bàng Đài Loan, cây tán dù, phượng, xoài, bồ đề, cà phê, dã quỳ, chè, tre, hoa giấy, hàng rào, cau, chuối.
   python plants_gen.py <mã> <thư mục ra>      (chạy bằng Blender dạng module)
Khung cành mọc bằng thuật toán chiếm chỗ trống (space colonization) trong hình tán của từng loài; lá là ảnh quét thật (ambientCG LeafSet, CC0)
gắn lên hàng chục nghìn chiếc lá rời; vỏ cây là ảnh quét Poly Haven (CC0). Sau đó đi qua đúng các bước của plants.py: thẻ lá, ba mức lưới, ảnh nhìn xa."""
import bpy, math, os, sys, json
import numpy as np
from PIL import Image
from scipy.ndimage import label, find_objects
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import plants as P
ACG, MAT, GEN = HERE + '/cache/raw/ambientcg', HERE + '/cache/raw/materials', HERE + '/cache/gen_tex'; os.makedirs(GEN, exist_ok=True)
rng = np.random.default_rng(11); unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

# ---------- lá: tách từng chiếc trong ảnh LeafSet ----------
def leafset(name, key, tint=(1, 1, 1), sat=1.0, up='up', minpx=2500):
    d = f'{ACG}/{name}/{name}_1K-JPG_'; c = np.asarray(Image.open(d + 'Color.jpg').convert('RGB')).astype(np.float32) / 255; o = np.asarray(Image.open(d + 'Opacity.jpg').convert('L')); g = (c * [.3, .59, .11]).sum(2, keepdims=True); c = np.clip((g + (c - g) * sat) * np.array(tint), 0, 1)
    f = f'{GEN}/{key}'; Image.fromarray((c * 255).astype(np.uint8)).save(f + '_diff.png'); Image.fromarray(o).save(f + '_alpha.png'); Image.open(d + 'NormalGL.jpg').convert('RGB').save(f + '_nor_gl.png'); lab, n = label(o > 90); H, W = o.shape; L = []
    for i, s in enumerate(find_objects(lab)):
        y0, y1, x0, x1 = s[0].start, s[0].stop, s[1].start, s[1].stop
        if (lab[s] == i + 1).sum() < minpx: continue
        L.append(((x0 / W, 1 - y1 / H, x1 / W, 1 - y0 / H), (y1 - y0) / max(1, x1 - x0) if up == 'up' else (x1 - x0) / max(1, y1 - y0), up))
    return L
def solid(key, rgb):  # ảnh màu phẳng cho cánh hoa, quả
    a = np.clip(np.array(rgb) * 255 * rng.normal(1, .05, (64, 64, 1)), 0, 255).astype(np.uint8); Image.fromarray(a).save(f'{GEN}/{key}_diff.png')
def material(name, files):
    m = bpy.data.materials.new(name); m.use_nodes = True
    for f in files:
        if f and os.path.exists(f): n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f, check_existing=True)
    return m
def bark(name):
    out = [f'{GEN}/{name}_diff.jpg', f'{GEN}/{name}_nor.jpg']  # chép với tên mà plants.py nhận ra
    for a, b in zip(('color', 'normal'), out):
        if not os.path.exists(b): Image.open(f'{MAT}/{name}/{a}.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(b, quality=93)
    return out

# ---------- khung cành ----------
def grow(att, trunk, step, infl, kill, wind=(0, 0, 0), up=.12, maxit=260):
    N = [np.zeros(3)]; par = [-1]; d = np.array([0, 0, 1.])
    while N[-1][2] < trunk: d = unit(d + rng.normal(0, .02, 3) + [0, 0, .06]); N.append(N[-1] + d * step); par.append(len(N) - 2)
    A = att.copy()
    for _ in range(maxit):
        if not len(A): break
        T = cKDTree(np.array(N)); D, I = T.query(A, distance_upper_bound=infl); ok = np.isfinite(D)
        if not ok.any():
            j = len(N) - 1; N.append(N[j] + unit(unit(A.mean(0) - N[j]) + rng.normal(0, .1, 3)) * step); par.append(j); continue
        dirs = {}
        for a, i in zip(A[ok], I[ok]): dirs.setdefault(i, []).append(unit(a - N[i]))
        new = []
        for i, v in dirs.items():
            v = np.mean(v, 0); pd = unit(N[i] - N[par[i]]) if par[i] >= 0 else np.array([0, 0, 1.]); q = unit(v + pd * .35 + np.array([0, 0, up]) + rng.normal(0, .12, 3)); new.append((i, N[i] + q * step))
        n0 = len(N)
        for i, p in new:
            if np.linalg.norm(np.array(N[-min(len(N), 400):]) - p, axis=1).min() > step * .35: N.append(p); par.append(i)
        if len(N) == n0: break
        A = A[~np.isfinite(cKDTree(np.array(N[n0:])).query(A, distance_upper_bound=kill)[0])]
    return np.array(N), np.array(par)
def radii(N, par, r0, base, e=2.35, e2=0):  # định luật ống dẫn: tiết diện cành mẹ bằng tổng các cành con
    n = len(N); r = np.zeros(n); ch = [[] for _ in range(n)]; [ch[p].append(i) for i, p in enumerate(par) if p >= 0]
    for i in range(n - 1, -1, -1): r[i] = r0 if not ch[i] else sum(r[c] ** e for c in ch[i]) ** (1 / e) + r0 * .012
    if e2:   # tiết diện chia theo số ngọn: cành lớn dày như cây thật, không bị teo nhanh
        c = np.zeros(n)
        for i in range(n - 1, -1, -1): c[i] = 1 if not ch[i] else sum(c[j] for j in ch[i])
        return np.maximum(r0, base * (c / c[0]) ** (1 / e2)), ch
    k = math.log(base / r0) / max(1e-6, math.log(r[0] / r0)); r = r0 * (r / r0) ** k; return r, ch
def chains(ch, r):
    out, st = [], [(0, -1)]
    while st:
        i, p = st.pop(); L = [p, i] if p >= 0 else [i]
        while ch[i]: c = sorted(ch[i], key=lambda j: -r[j]); st += [(j, i) for j in c[1:]]; i = c[0]; L.append(i)
        out.append(L)
    return out
class Soup:  # gom tam giác
    def __init__(s): s.P, s.U, s.N, s.M, s.I, s.k = [], [], [], [], [], 0
    def add(s, V, U, N, F, m): F = np.asarray(F); s.P.append(V[F]); s.U.append(U[F]); s.N.append(N[F]); s.M.append(np.full(len(F), m)); s.I.append(np.full(len(F), s.k)); s.k += 1
    def tris(s, mats):
        t = object.__new__(P.Tris); t.p, t.uv, t.n = [np.concatenate(v).astype(np.float32) for v in (s.P, s.U, s.N)]; t.m = np.concatenate(s.M).astype(np.int32); t.isl = np.concatenate(s.I); t.mats = mats; t.area = np.linalg.norm(np.cross(t.p[:, 1] - t.p[:, 0], t.p[:, 2] - t.p[:, 0]), axis=1) / 2; t.c = t.p.mean(1); return t
def tube(S, C, R, m, n, vt=1.4, flare=0):
    C = np.asarray(C); T = unit(np.gradient(C, axis=0)); u = np.cross(T[0], [0, 1, 0] if abs(T[0][1]) < .9 else [1, 0, 0]); u = unit(u); V, U, N = [], [], []; ln = 0; k = max(1, round(R[0] * 6.28 / .55))
    for i in range(len(C)):
        u = unit(u - T[i] * (u @ T[i])); w = np.cross(T[i], u); ln += np.linalg.norm(C[i] - C[i - 1]) if i else 0
        for j in range(n + 1): a = j / n * 2 * math.pi; q = u * math.cos(a) + w * math.sin(a); f = 1 + flare * math.exp(-C[i][2] / .28) * (1 + .35 * math.sin(a * 4 + 1)); V.append(C[i] + q * R[i] * f); N.append(q); U.append((j / n * k, ln / vt))
    F = [t for i in range(len(C) - 1) for j in range(n) for a in [i * (n + 1) + j] for t in ((a, a + 1, a + n + 2), (a, a + n + 2, a + n + 1))]; S.add(np.array(V), np.array(U), np.array(N), F, m)
def leaves(S, pos, dirs, nrm, size, atlas, m, bend=.22, wide=1.0):  # mỗi lá là lưới 2 x 3 uốn cong
    for p, d, z, L in zip(pos, dirs, nrm, size):
        (u0, v0, u1, v1), asp, up = atlas[rng.integers(len(atlas))]; d = unit(d); x = unit(np.cross(d, z)); z = np.cross(x, d); w = L / asp * wide / 2; V, U, N = [], [], []
        for t in (0, .33, .67, 1):
            for s in (-1, 0, 1): c = p + d * L * t * (1 - .06 * t) - z * L * bend * t * t + x * s * w + z * (abs(s) * w * .28); V.append(c); N.append(unit(z + x * s * .25 + d * bend * t)); U.append((u0 + (s * .5 + .5) * (u1 - u0), v0 + t * (v1 - v0)) if up == 'up' else (u0 + t * (u1 - u0), v0 + (s * .5 + .5) * (v1 - v0)))
        F = [q for i in range(3) for j in range(2) for a in [i * 3 + j] for q in ((a, a + 1, a + 4), (a, a + 4, a + 3))]; S.add(np.array(V), np.array(U), np.array(N), F, m)
def ellip(n, c, r, shell=.45, zmin=None):
    v = unit(rng.normal(size=(n * 3, 3))); q = v * (rng.uniform(shell, 1, (n * 3, 1)) ** (1 / 1.6)) * r + c; q = q if zmin is None else q[q[:, 2] > zmin]; return q[:n]
def lobes(K, R, z0, z1, pad, n=1700, p=2.0, shell=.25, gap=.0, fork=None, fan=.55):
    """Tán gồm nhiều chùm rời như cây thật: chùm nằm trên mặt vòm (mép tán cao z0, đỉnh tán cao z1), giữa các chùm có khe nhìn thấy cành và trời."""
    out = []   # fork: độ cao chỗ thân chẻ nhánh. Thêm điểm dẫn đường từ đó tới từng chùm để cành lớn xòe ra thật, không mọc thẳng rồi mới rẽ
    for i in range(K):
        t = math.sqrt((i + .5) / K) * rng.uniform(.90, 1.05); a = i * 2.39996 + rng.uniform(-.35, .35); r = R * t; z = z1 - (z1 - z0) * min(1.1, t) ** p + rng.normal(0, .09 * (z1 - z0) + .06)
        if rng.random() < gap: continue
        k = rng.uniform(.74, 1.18) * (1.05 - .22 * t); out.append(ellip(n // K, (math.cos(a) * r, math.sin(a) * r, z), np.array(pad) * k, shell))
        if fork is not None:
            e = np.array([math.cos(a) * r, math.sin(a) * r, z]); g = (round(a / 1.0472) + .15) * 1.0472; m = np.array([math.cos(g) * R * fan * max(.35, t), math.sin(g) * R * fan * max(.35, t), fork + (z - fork) * .60]); q = np.linspace(.06, 1, 16)[:, None]; out.append(np.array([0, 0, fork]) * (1 - q) ** 2 + 2 * m * q * (1 - q) + e * q * q)
    return np.concatenate(out)
def tiers(Z, n=2600):  # bàng Đài Loan: từng tầng cành xòe ngang quanh một thân thẳng. Z: [(cao, bán kính), ...]
    out = []; w = sum(r * r for _, r in Z)
    for j, (z, R) in enumerate(Z):
        k = int(rng.integers(5, 7)); a0 = j * 1.1 + rng.uniform(0, 1); m = int(n * R * R / w)
        for i in range(k):
            a = a0 + i / k * 6.283 + rng.normal(0, .12); L = R * rng.uniform(.80, 1.08); q = rng.uniform(.10, 1, m // k) ** .72; s = rng.normal(0, .30, m // k) * (.35 + q * .9) * R * .42; h = z + .10 * L * q ** 1.6 + rng.normal(0, .055, m // k); out.append(np.c_[math.cos(a) * L * q - math.sin(a) * s, math.sin(a) * L * q + math.cos(a) * s, h])
    return np.concatenate(out)
def flower(S, p, z, r, m, mc, n=11):  # hoa cúc: vòng cánh và nhụy
    z = unit(z); x = unit(np.cross(z, [0, 0, 1.] if abs(z[2]) < .9 else [1., 0, 0])); y = np.cross(z, x)
    for i in range(n):
        a = i / n * 6.283 + rng.normal(0, .05); d = x * math.cos(a) + y * math.sin(a); s = np.cross(z, d); V = np.array([p + d * r * .18 - s * r * .07, p + d * r * .18 + s * r * .07, p + d * r * .65 + s * r * .17 + z * r * .10, p + d * r * .65 - s * r * .17 + z * r * .10, p + d * r + z * r * .04]); S.add(V, np.array([(0, 0), (1, 0), (1, .6), (0, .6), (.5, 1)]) * .9 + .05, np.tile(z, (5, 1)), [(0, 1, 2), (0, 2, 3), (3, 2, 4)], m)
    V = np.array([p + z * r * .12] + [p + (x * math.cos(a) + y * math.sin(a)) * r * .24 + z * r * .03 for a in np.arange(8) / 8 * 6.283]); S.add(V, np.full((9, 2), .5), np.tile(z, (9, 1)), [(0, i + 1, (i + 1) % 8 + 1) for i in range(8)], mc)

BV = np.array([(0, 0, 1)] + [(math.sin(e) * math.cos(a), math.sin(e) * math.sin(a), math.cos(e)) for e in (.8, 1.57, 2.34) for a in np.arange(7) / 7 * 6.283] + [(0, 0, -1)]); BF = [(0, 1 + j, 1 + (j + 1) % 7) for j in range(7)] + [q for i in range(2) for j in range(7) for a, b in [(1 + i * 7 + j, 1 + i * 7 + (j + 1) % 7)] for q in ((a, a + 7, b), (b, a + 7, b + 7))] + [(22, 15 + (j + 1) % 7, 15 + j) for j in range(7)]  # quả tròn
def tree(S, crown, trunk, step, infl, kill, base, nl, Lf, atlas, rl=.012, r0=.004, up=.12, droop=.25, flare=.55, rough=0, bend=.22, sides=12, spread=0, e2=2.15):
    N, par = grow(crown, trunk, step, infl, kill, up=up); r, ch = radii(N, par, r0, base, e2=e2); print('  nút', len(N), 'bán kính gốc', round(float(r[0]), 3), flush=True)
    for c in chains(ch, r):
        c = c if len(c) > 1 else c * 2; C, R = N[c].copy(), r[c].copy(); R[0] = min(R[0], R[1] * 1.25) if c[0] and par[c[1]] == c[0] else R[0]
        for _ in range(2): C[1:-1] = C[1:-1] * .5 + (C[:-2] + C[2:]) * .25
        q = max(3, min(sides, int(3 + R.max() * 70))); tube(S, C, R, 1 if R.max() > .022 else 2, q, flare=flare if c[0] == 0 else 0)
    tip = np.nonzero(r < max(rl, float(np.percentile(r, 62))))[0]; nl = max(1, int(round(nl / max(1, len(tip))))); pos, dr, nz, sz = [], [], [], []; ga = 2.39996
    for q, i in enumerate(tip):
        ax = unit(N[i] - N[par[i]]) if par[i] >= 0 else np.array([0, 0, 1.]); u = unit(np.cross(ax, [0, 0, 1.]) + 1e-6); w = np.cross(ax, u); k = nl if ch[i] else nl + 3
        for j in range(k): a = (q * k + j) * ga; s = u * math.cos(a) + w * math.sin(a); d = unit(s * .85 + ax * rng.uniform(.25, .9) + [0, 0, .12 - droop * rng.uniform(.2, 1.4)]); pos.append(N[i] + ax * step * rng.uniform(-.5, .5) + rng.normal(0, 1, 3) * [spread, spread, spread * .5]); dr.append(d); nz.append(unit(np.array([0, 0, 1.]) + rng.normal(0, .32, 3) + s * .2)); sz.append(Lf * rng.uniform(.68, 1.18))
    leaves(S, pos, dr, nz, sz, atlas, 0, bend=bend); print('  lá', len(pos), flush=True)

def build(key):
    S = Soup(); n0 = [bark('japanese_camphor_bark'), bark('sakura_bark')]; spec = dict(leaf=['_leaf', '_hoa', '_qua'], sink=.12, tl=(2, 1)); extra = []
    if key == 'tall':      # sao đen, dầu rái: thân thẳng cao, tán thuôn gồm nhiều chùm
        at = leafset('LeafSet022', key, (.60, .66, .52), .74); c = np.concatenate([lobes(5, 1.5 + .75 * math.sin(math.pi * min(1, k * .19 + .16)), 5.2 + k * 1.25, 6.3 + k * 1.25, (1.05, 1.05, .72), 420, 1.4, fork=4.7 + k * 1.05, fan=.6) for k in range(6)]); tree(S, c, 5.0, .22, 1.7, .40, .20, 42000, .175, at, r0=.0042, rl=.016, up=.10, spread=.10); bk = n0[0]; spec.update(n=(560, 230, 72), trunk=(3800, 850, 130))
    elif key == 'banglang':  # bằng lăng: lá to, cuối năm lẫn vài lá đỏ
        at = leafset('LeafSet018', key, (.52, .57, .42), .70); c = np.concatenate([lobes(11, 2.5, 4.4, 7.6, (1.05, 1.05, .70), 1300, 1.7, fork=2.4), lobes(6, 2.2, 3.7, 4.6, (.8, .8, .5), 500, 1.2, fork=2.4)]); tree(S, c, 2.4, .2, 1.7, .40, .155, 32000, .175, at, rl=.016, up=.12, spread=.12); bk = n0[1]; spec.update(n=(500, 210, 66), trunk=(3800, 850, 130))
    elif key == 'phuong':  # phượng: tán dù rộng, cành ngả ngang, lá kép mượn từ bản quét jacaranda
        at = [((.02, .02, .98, .98), 1.0, 'up')]; q = lobes(19, 4.7, 4.7, 6.7, (1.45, 1.45, .48), 2000, 2.2, fork=2.5, fan=.62); tree(S, q, 2.6, .28, 2.3, .55, .23, 6000, .60, at, rl=.016, up=.03, droop=.16, bend=.14); bk = n0[1]; spec.update(n=(520, 220, 70), trunk=(4400, 1000, 150)); extra = 'jaca'
    elif key == 'xoai':    # xoài, nhãn: tán tròn dày trong sân nhà
        at = leafset('LeafSet013', key, (.50, .62, .50), .72); c = np.concatenate([lobes(12, 2.2, 2.9, 5.9, (1.05, 1.05, .78), 1400, 1.8, fork=1.5), lobes(7, 2.3, 2.2, 3.0, (.85, .85, .5), 600, 1.2, fork=1.4)]); tree(S, c, 1.5, .19, 1.5, .37, .16, 36000, .22, at, rl=.016, up=.08, droop=.55, spread=.12); bk = n0[0]; spec.update(n=(480, 200, 62), trunk=(3400, 760, 120))
    elif key == 'bode':    # bồ đề ở chùa
        at = leafset('LeafSet004', key, (.74, .80, .66), .74); c = np.concatenate([lobes(15, 3.5, 4.6, 9.3, (1.3, 1.3, .85), 1700, 1.8, fork=2.2), lobes(8, 3.3, 3.5, 4.6, (1.1, 1.1, .6), 700, 1.2, fork=2.1)]); tree(S, c, 2.2, .24, 1.9, .47, .29, 40000, .175, at, rl=.018, up=.10, droop=.5, flare=1.0, spread=.13); bk = n0[1]; spec.update(n=(560, 230, 72), trunk=(4400, 1000, 150))
    elif key == 'bangdl':  # bàng Đài Loan: rất nhiều trên phố Việt Nam, tán xếp tầng ngang
        at = leafset('LeafSet022', key, (.74, .78, .55), .74); Z = [(2.7, 2.5), (3.65, 3.05), (4.6, 2.95), (5.5, 2.55), (6.35, 2.1), (7.1, 1.6), (7.8, 1.1), (8.4, .6)]; tree(S, tiers(Z, 3400), 8.1, .20, .85, .27, .125, 46000, .098, at, r0=.0036, rl=.0135, up=.015, droop=-.05, flare=.45, bend=.12, e2=0); bk = n0[0]; spec.update(n=(620, 250, 80), trunk=(4200, 950, 150))
    elif key == 'taydu':   # cây tán dù (me tây, lim xẹt): thân thấp, cành xòe quạt để trơ, lá chỉ ở mặt trên tán
        at = leafset('LeafSet022', key, (.66, .76, .50), .74); c = lobes(21, 3.9, 5.2, 6.9, (1.22, 1.22, .46), 4600, 2.4, fork=1.95, fan=.55); tree(S, c, 1.95, .21, 1.9, .31, .225, 60000, .098, at, r0=.0040, rl=.0145, up=.05, droop=.10, flare=.8, bend=.14, spread=.10); bk = n0[1]; spec.update(n=(600, 240, 78), trunk=(5200, 1200, 170))
    elif key == 'coffee':  # cà phê: thân đứng, cành ngang mọc đối, quả chín đỏ cuối năm
        at = leafset('LeafSet018', key, (.36, .47, .30), .74); solid(key + '_qua', (.42, .045, .03)); bk = n0[0]; pos, dr, nz, sz = [], [], [], []
        for s in range(4):
            a = s * 1.57 + rng.uniform(-.3, .3); b = np.array([math.cos(a), math.sin(a), 0]) * .12; H = rng.uniform(1.55, 1.95); C = np.array([b + b * 1.6 * t * t + [0, 0, H * t] for t in np.linspace(0, 1, 9)]); tube(S, C, .022 * (1 - np.linspace(0, .75, 9)), 1, 6)
            for h in np.arange(.28, H - .05, .115):
                o = C[0] + (C[-1] - C[0]) * (h / H); th = h * 23 + s
                for g in (0, math.pi):
                    L = (.75 - .36 * (h / H)) * rng.uniform(.8, 1.1); d = np.array([math.cos(th + g), math.sin(th + g), .18]); Q = np.array([o + d * L * t - [0, 0, .20 * L * t * t] for t in np.linspace(0, 1, 6)]); tube(S, Q, .0055 * (1 - np.linspace(0, .6, 6)), 2, 4)
                    for t in np.arange(.16, 1.01, .105):
                        p = o + d * L * t - np.array([0, 0, .20 * L * t * t]); x = unit(np.cross(d, [0, 0, 1.]))
                        for k in (-1, 1):
                            pos.append(p); dr.append(unit(x * k + d * .75 - [0, 0, .28])); nz.append(unit([0, 0, 1.] + rng.normal(0, .2, 3))); sz.append(rng.uniform(.105, .155))
                        if t < .8 and rng.random() < .62:
                            for _ in range(rng.integers(3, 7)): c = p + rng.normal(0, .011, 3) - [0, 0, .008]; S.add(c + BV * .0085, np.full((len(BV), 2), .5), BV, BF, 3)
        leaves(S, pos, dr, nz, sz, at, 0, bend=.3); extra = [key + '_qua']; spec.update(n=(170, 70, 20), trunk=(700, 200, 40), sink=.02)
    elif key == 'daquy':   # dã quỳ: bụi cao, hoa vàng
        at = leafset('LeafSet029', key, (.60, .78, .56), .9, 'right'); solid(key + '_hoa', (.93, .62, .02)); solid(key + '_hoa2', (.62, .36, .02)); bk = n0[0]; pos, dr, nz, sz = [], [], [], []
        for s in range(17):
            a, R = rng.uniform(0, 6.28), rng.uniform(.03, .34); b = np.array([math.cos(a) * R, math.sin(a) * R, 0]); H = rng.uniform(1.15, 2.05); ln = unit([math.cos(a), math.sin(a), 0]) * rng.uniform(.15, .55); C = np.array([b + ln * t ** 1.7 + [0, 0, H * t] for t in np.linspace(0, 1, 8)]); tube(S, C, .0095 * (1 - np.linspace(0, .6, 8)), 2, 5)
            for t in np.arange(.22, 1, .055): p = b + ln * t ** 1.7 + np.array([0, 0, H * t]); g = t * 47 + s; d = np.array([math.cos(g), math.sin(g), .15]); pos.append(p + d * .03); dr.append(d - [0, 0, .25]); nz.append(unit([0, 0, 1.] + rng.normal(0, .25, 3))); sz.append(rng.uniform(.13, .23) * (1.15 - .45 * t))
            for _ in range(rng.integers(1, 4)):
                z = unit(ln * .5 + rng.normal(0, .5, 3) + [0, 0, .7]); p0 = C[-1] - [0, 0, rng.uniform(0, .25)]; p1 = p0 + z * rng.uniform(.08, .2); tube(S, np.array([p0, (p0 + p1) / 2, p1]), np.array([.004, .0035, .003]), 2, 4); flower(S, p1, z, rng.uniform(.048, .066), 3, 4)
        leaves(S, pos, dr, nz, sz, at, 0, bend=.25); extra = [key + '_hoa', key + '_hoa2']; spec.update(n=(150, 64, 18), trunk=(500, 160, 30), sink=.02)
    elif key == 'che':     # một khóm chè đã hái, mặt tán phẳng; búp non sáng màu ở trên
        at = leafset('LeafSet014', key, (.40, .52, .34), .82); at2 = leafset('LeafSet014', key + '2', (.74, .80, .46), .92); bk = n0[0]; pos, dr, nz, sz, p2, d2, n2, s2 = [], [], [], [], [], [], [], []
        for s in range(10): a = s / 10 * 6.28; e = np.array([math.cos(a) * .42, math.sin(a) * .42, .62]); tube(S, np.array([e * [.1, .1, 0], e * [.45, .45, .5], e]), np.array([.014, .01, .005]), 2, 5)
        for _ in range(5200):
            a, q = rng.uniform(0, 6.28), rng.uniform(0, 1) ** .5; x, y = math.cos(a) * q * .62, math.sin(a) * q * .62; top = .78 - .30 * q ** 3.2; h = top - abs(rng.normal(0, .06)) if rng.random() < .72 else rng.uniform(.16, top); o = np.array([x, y, 0]) * 1.2 + [0, 0, .75]
            if h > top - .035 and rng.random() < .55: p2.append((x, y, h)); d2.append(unit(o * .5 + rng.normal(0, .35, 3) + [0, 0, .8])); n2.append(unit(rng.normal(0, .5, 3) + [0, 0, .6])); s2.append(rng.uniform(.035, .055))
            else: pos.append((x, y, h)); dr.append(unit(o * [1, 1, .3] + rng.normal(0, .5, 3))); nz.append(unit(o + rng.normal(0, .3, 3))); sz.append(rng.uniform(.055, .085))
        leaves(S, [np.array(p) for p in pos], dr, nz, sz, at, 0, bend=.2); leaves(S, [np.array(p) for p in p2], d2, n2, s2, at2, 3, bend=.1); extra = [key + '2_leaf']; spec.update(n=(110, 44, 14), trunk=(200, 60, 12), sink=.02)
    elif key == 'hedge':   # hàng rào cây xén vuông, dài 1 m
        at = leafset('LeafSet024', key, (.50, .62, .42), .82); bk = n0[0]; pos, dr, nz, sz = [], [], [], []
        for s in range(6): tube(S, np.array([(rng.uniform(-.4, .4), rng.uniform(-.2, .2), z) for z in (0, .35, .7)]), np.array([.012, .009, .005]), 2, 4)
        for _ in range(8200):
            f = rng.integers(6); u, v = rng.uniform(-1, 1), rng.uniform(0, 1); x, y, h, o = [(u * .5, .29, v * .8, (0, 1, .2)), (u * .5, -.29, v * .8, (0, -1, .2)), (u * .5, (v - .5) * .58, .8, (0, 0, 1)), (u * .5, (v - .5) * .58, .8, (0, 0, 1)), (.5, u * .29, v * .8, (1, 0, .2)), (-.5, u * .29, v * .8, (-1, 0, .2))][f]; o = np.array(o, float); pos.append(np.array((x, y, h)) - o * abs(rng.normal(0, .03))); dr.append(unit(o * .5 + rng.normal(0, .6, 3))); nz.append(unit(o + rng.normal(0, .35, 3))); sz.append(rng.uniform(.035, .055))
        leaves(S, pos, dr, nz, sz, at, 0, bend=.15); spec.update(n=(150, 56, 16), trunk=(120, 40, 0), sink=.02)
    elif key == 'hoagiay': # hoa giấy trùm cổng, ban công
        at = leafset('LeafSet014', key, (.52, .70, .44), .95); leafset('LeafSet004', key + '_hoa', (1.0, .25, 1.15), .0); f = f'{GEN}/{key}_hoa_diff.png'; a = np.asarray(Image.open(f)).astype(np.float32) / 255; g = a.mean(2, keepdims=True) / max(1e-3, a.mean()); Image.fromarray((np.clip(g * [.60, .085, .27], 0, 1) * 255).astype(np.uint8)).save(f); at2 = leafset.__call__('LeafSet004', key + '_tmp'); bk = n0[0]; pos, dr, nz, sz, p2, d2, n2, s2 = [], [], [], [], [], [], [], []
        for s in range(24):
            a = rng.uniform(0, 6.28); d = np.array([math.cos(a), math.sin(a), 0]); H, R = rng.uniform(.9, 1.5), rng.uniform(.5, 1.15); T = np.linspace(0, 1, 9); C = np.array([d * R * t + [0, 0, H * (2.1 * t - 1.35 * t * t) + .02] for t in T]); tube(S, C, .011 * (1 - T * .75), 2, 4)
            for t in np.arange(.2, 1.01, .032):
                p = d * R * t + np.array([0, 0, H * (2.1 * t - 1.35 * t * t) + .02]); q = unit(rng.normal(0, 1, 3) + [0, 0, .5])
                if t > .5 and rng.random() < .62:
                    for k in range(5): p2.append(p + rng.normal(0, .045, 3)); d2.append(unit(rng.normal(0, 1, 3) + [0, 0, .4])); n2.append(unit(rng.normal(0, 1, 3) + [0, 0, .6])); s2.append(rng.uniform(.035, .055))
                for k in range(2): pos.append(p); dr.append(unit(rng.normal(0, .8, 3) + d * .3)); nz.append(unit(rng.normal(0, .4, 3) + [0, 0, 1])); sz.append(rng.uniform(.045, .075))
        leaves(S, pos, dr, nz, sz, at, 0); leaves(S, p2, d2, n2, s2, at2, 3, bend=.05); extra = [key + '_hoa']; spec.update(n=(150, 60, 18), trunk=(300, 90, 0), sink=.02)
    elif key == 'bamboo':  # tre: khóm thân cong, lá hẹp
        at = leafset('LeafSet013', key, (.72, .92, .62), .95); bk = bark('bamboo_wall_02'); pos, dr, nz, sz = [], [], [], []
        for s in range(20):
            a, R = rng.uniform(0, 6.28), rng.uniform(.05, .62); d = np.array([math.cos(a), math.sin(a), 0]); H = rng.uniform(5.5, 8.6); T = np.linspace(0, 1, 14); bow = rng.uniform(.8, 2.6); f = lambda t: d * (R + bow * t ** 2.4) + np.array([0, 0, H * (t - .13 * t ** 3)]); C = np.array([f(t) for t in T]); tube(S, C, .037 * (1 - T * .82), 1, 7, vt=1.7)
            for t in np.arange(.30, 1.0, .042):
                for k in range(3):
                    g = rng.uniform(0, 6.28); e = np.array([math.cos(g), math.sin(g), .35]); L = rng.uniform(.4, .95) * (1.15 - .4 * t); p = f(t); tube(S, np.array([p, p + e * L * .5, p + e * L - [0, 0, .14 * L]]), np.array([.005, .0035, .002]), 2, 3)
                    for q in np.arange(.3, 1.05, .15):
                        for _ in range(2): pos.append(p + e * L * q - np.array([0, 0, .14 * L * q * q])); dr.append(unit(e * .6 + rng.normal(0, .55, 3) - [0, 0, .5])); nz.append(unit([0, 0, 1.] + rng.normal(0, .4, 3))); sz.append(rng.uniform(.13, .22))
        leaves(S, pos, dr, nz, sz, at, 0, bend=.3, wide=.8); spec.update(n=(330, 140, 44), trunk=(1500, 420, 90), sink=.05)
    else: raise SystemExit('chưa có loài ' + key)
    P.SPECS[key] = spec; ms = [material(key + '_leaf', [f'{GEN}/{key}_{x}.png' for x in ('diff', 'alpha', 'nor_gl')]), material(key + '_bark', bk), material(key + '_twig', bk)]
    if extra == 'jaca': d = HERE + '/cache/plants/broad'; Image.open(d + '/tile4_a.png').convert('RGB').save(f'{GEN}/{key}_diff.png'); Image.open(d + '/tile4_a.png').split()[3].save(f'{GEN}/{key}_alpha.png'); ms[0] = material(key + '_leaf', [f'{GEN}/{key}_diff.png', f'{GEN}/{key}_alpha.png'])
    elif extra:
        for e in extra: b = e[:-5] if e.endswith('_leaf') else e; ms.append(material(e, [f'{GEN}/{b}_{x}.png' for x in ('diff', 'alpha', 'nor_gl')]))
    return S.tris([m.name for m in ms]), ms, spec

# ---------- cau, chuối: lá to nên mỗi tàu lá là một dải cong, không gom chùm ----------
def fronds(key, out):
    os.makedirs(f'{out}/{key}', exist_ok=True); palm = key == 'palm'; atl = leafset('LeafSet013' if palm else 'LeafSet018', key, (.50, .78, .48) if palm else (.40, .52, .32), .74); bk = bark('palm_tree_bark' if palm else 'bamboo_wall_02'); L, WD = (2.05, .50) if palm else (2.15, .33)
    def flat_leaf(S, dry):  # tàu lá nằm phẳng: x ngang, y dọc
        if palm:
            tube(S, np.array([(0, y, 0) for y in np.linspace(0, L * .98, 9)]), .017 * (1 - np.linspace(0, .85, 9)), 0, 5)
            for i in range(46):
                t = .10 + .88 * i / 45; w = WD * math.sin(math.pi * min(1, .16 + .84 * t) ** .85) ** .6 * rng.uniform(.86, 1.05)
                for g in (-1, 1): leaves(S, [np.array([0, t * L, 0.])], [unit(np.array([g, .55 + .7 * t, .10 - (.22 if dry else .05)]))], [np.array([0, 0, 1.])], [w], atl, 0, bend=.12, wide=.95)
        else:
            (u0, v0, u1, v1), asp, _ = atl[int(rng.integers(len(atl)))]; n = 30; cut = [np.sort(rng.uniform(.12, .95, rng.integers(5, 11))) for _ in range(2)]
            for g in (-1, 1):
                Y = np.concatenate([[0.], cut[g > 0], [1.]])
                for a, b in zip(Y[:-1], Y[1:]):
                    T = np.linspace(a, b, max(2, int((b - a) * n))); wf = lambda t: WD * (math.sin(math.pi * (t * .94 + .03)) ** .42); dz = rng.uniform(-.05, .05); V, U = [], []
                    for t in T: e = min(t - a, b - t) / max(1e-3, b - a); w = wf(t); V += [(0, t * L, 0), (g * w * (.985 if e > .02 else .93), t * L + .10 * w + (.012 if t == T[0] else -.012 if t == T[-1] else 0), dz * w * 3)]; U += [((u0 + u1) / 2, v0 + t * (v1 - v0)), ((u0 + u1) / 2 + g * (u1 - u0) * .47, v0 + t * (v1 - v0))]
                    F = [q for i in range(len(T) - 1) for q in ((2 * i, 2 * i + 1, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 2))]; S.add(np.array(V, float), np.array(U), np.tile([0, 0, 1.], (len(V), 1)), F, 0)
            tube(S, np.array([(0, y, .006) for y in np.linspace(0, L * .97, 8)]), .020 * (1 - np.linspace(0, .85, 8)), 0, 5)
    ms = [material(key + '_leaf', [f'{GEN}/{key}_{x}.png' for x in ('diff', 'alpha', 'nor_gl')]), material(key + '_bark', bk)]; src = [dict(color=P.flat(m, 'color', .3), normal=P.flat(m, 'normal')) for m in ms]; var = []
    for v in range(4): S = Soup(); flat_leaf(S, v > 1); A = S.tris([m.name for m in ms]); var.append(A); o = P.mesh(A, 'f', [s['color'] for s in src]); P.shoot(o, src, (np.array((0, L / 2, 0)), (1, 0, 0), (0, 1, 0), (0, 0, 1)), WD * 2.12, L, 512, 512, f'{out}/{key}/tile{v}', 40, .25); bpy.data.objects.remove(o)
    # đặt tàu lá quanh ngọn
    F, tr = [], []; top = []
    if palm: H = 7.4; tr.append((np.array([(0, 0, z) for z in np.linspace(-.1, H, 9)]) + np.c_[np.linspace(0, .12, 9) ** 2 * 6, np.zeros(9), np.zeros(9)], np.linspace(.105, .072, 9))); top = [(np.array([.086, 0, H]), 9, 1.0)]
    else:
        for x, y, h in ((0, 0, 2.5), (.42, .2, 1.8), (-.3, .36, 1.25)): tr.append((np.array([(x, y, z) for z in np.linspace(-.05, h, 6)]), np.linspace(.115, .062, 6) * (.6 + .16 * h))); top.append((np.array([x, y, h]), 8 if h > 2 else 6, .55 + .18 * h))
    for c, n, k in top:
        for i in range(n): a = i * 2.39996 + rng.uniform(-.15, .15); e0 = (1.35 - 1.15 * (i / (n - 1)) ** .9) if palm else (1.42 - .85 * (i / (n - 1))); F.append((c, a, e0, (1.35 if palm else 1.55) * rng.uniform(.85, 1.15), k * rng.uniform(.88, 1.08), int(rng.integers(4)) if i > n * .55 else int(rng.integers(2)), len(F)))
    def arc(f, t):  # điểm trên sống lá và khung hướng
        c, a, e0, dr, k, _, _ = f; m = 24; s, z = 0., 0.; ds = L * k * t / m
        for i in range(m): e = e0 - dr * (t * (i + .5) / m) ** 1.25; s += math.cos(e) * ds; z += math.sin(e) * ds
        e = e0 - dr * t ** 1.25; h = np.array([math.cos(a), math.sin(a), 0]); return c + h * s + np.array([0, 0, z]), h * math.cos(e) + np.array([0, 0, math.sin(e)]), np.array([-math.sin(a), math.cos(a), 0]), -h * math.sin(e) + np.array([0, 0, math.cos(e)])
    res = {}
    for lod, (seg, q) in enumerate(((7, 12), (4, 8), (2, 5))):
        PP, UU, NN, XX, OO = [], [], [], [], []
        for f in F:
            vz = .34 if palm else .20; R = []
            for i in range(seg + 1): t = i / seg; p, d, x, z = arc(f, t); w = WD * 1.06 * f[4]; R.append((t, p, x, z, w))
            for (t0, p0, x0, z0, w), (t1, p1, x1, z1, _) in zip(R[:-1], R[1:]):
                for g in ((-1, 1) if lod < 2 else (0,)):
                    V = [p0, p0 + (x0 * g * .94 + z0 * vz) * w, p1 + (x1 * g * .94 + z1 * vz) * w, p1] if g else [p0 - x0 * w, p0 + x0 * w, p1 + x1 * w, p1 - x1 * w]; U = [(.5, t0), (.5 + .5 * g, t0), (.5 + .5 * g, t1), (.5, t1)] if g else [(0, t0), (1, t0), (1, t1), (0, t1)]; o = unit((p0 + p1) / 2 - f[0] + [0, 0, .3]); N = [unit(z + o * .35 + np.array([0, 0, .35])) for z in (z0, z0, z1, z1)]
                    for tri in ((0, 1, 2), (0, 2, 3)): PP.append([V[j] for j in tri]); UU.append([U[j] for j in tri]); NN.append([N[j] for j in tri]); XX.append((f[5], f[6])); OO.append([.42 + .55 * (t0 if j in (0, 1) else t1) for j in tri])
        res[f'lp{lod}'], res[f'lu{lod}'], res[f'ln{lod}'], res[f'lx{lod}'], res[f'lo{lod}'] = np.array(PP, np.float32), np.array(UU, np.float32), np.array(NN, np.float32), np.array(XX), np.array(OO)
        S = Soup(); [tube(S, C if lod < 2 else C[::4], R if lod < 2 else R[::4], 1, q, vt=1.2) for C, R in tr]; T = S.tris(ms); res[f'tp{lod}'], res[f'tu{lod}'], res[f'tn{lod}'], res[f'tm{lod}'], res[f'to{lod}'] = T.p, T.uv, T.n, T.m, np.full((len(T.p), 3), .9)
        print(' mức', lod, 'lá', len(PP), 'thân', len(T.p), flush=True)
    S = Soup(); [tube(S, C, R, 1, 14, vt=1.2) for C, R in tr]; Q = [S.tris([m.name for m in ms])]
    for f in F:
        A = var[f[5]].pick(np.ones(len(var[f[5]].p), bool)); q = A.p.reshape(-1, 3); o = np.empty_like(q); nn = np.empty_like(q); tt = np.clip(q[:, 1] / L, 0, 1); K = 24; fr = [arc(f, i / K) for i in range(K + 1)]; i = np.minimum((tt * K).astype(int), K - 1); w = (tt * K - i)[:, None]; g = lambda j: np.array([r[j] for r in fr]); mixv = lambda M: M[i] * (1 - w) + M[i + 1] * w; o = mixv(g(0)) + mixv(g(2)) * q[:, :1] * f[4] + mixv(g(3)) * (q[:, 2:] + np.abs(q[:, :1]) * (.34 if palm else .20)) * f[4]; nn = mixv(g(3)); A.p = o.reshape(-1, 3, 3).astype(np.float32); A.n = nn.reshape(-1, 3, 3).astype(np.float32); Q.append(A)
    B = Q[0]; [setattr(B, a, np.concatenate([getattr(x, a) for x in Q])) for a in ('p', 'uv', 'n', 'm')]; Z = float(B.p[..., 2].max()); r = float(np.percentile(np.linalg.norm(B.p.reshape(-1, 3)[:, :2], axis=1), 99.8)) * 1.02; full = P.mesh(B, 'full', [s['color'] for s in src])
    for v in range(8): a = v / 8 * 2 * math.pi; z = np.array((math.cos(a), math.sin(a), .12)); z /= np.linalg.norm(z); x = np.array((-math.sin(a), math.cos(a), 0)); P.shoot(full, src, (np.array((0, 0, Z / 2)), x, np.cross(z, x), z), r * 2, Z, 256, 256, f'{out}/{key}/imp{v}', 24, .5)
    np.savez_compressed(f'{out}/{key}/mesh.npz', **res); json.dump(dict(key=key, ntile=4, nt0=2, mats=[m.name for m in ms], img={m.name: {**{k: os.path.basename(v.filepath) for k, v in P.images(m).items()}, '_dir': GEN} for m in ms}, k=1, share=None, tiles=[dict(w=WD * 2.12, h=L)] * 4, H=Z, R=r), open(f'{out}/{key}/meta.json', 'w'), ensure_ascii=False); print(key, 'xong H', round(Z, 2), 'R', round(r, 2), flush=True)

if __name__ == '__main__':
    key, out = sys.argv[-2:]; P.reset()
    if key in ('palm', 'banana'): fronds(key, out)
    else: A, ms, spec = build(key); P.process(key, spec, A, ms, out)
