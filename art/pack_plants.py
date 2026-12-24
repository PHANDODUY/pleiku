#!/usr/bin/env python3
"""Gộp các cây do plants.py (bản quét) và plants_gen.py (tự dựng) tạo ra thành gói cho game:
  <ra>/leaf/{A,N}##.png   ảnh thẻ lá 512
  <ra>/imp/{A,N}##.png    ảnh cây nhìn xa 256, mỗi cây 8 hướng
  <ra>/bark/{A,N}##.png   vỏ cây 1024
  web/data/plants.bin     lưới (đầu tệp là JSON)
Dùng: python pack_plants.py <thư mục cây> <thư mục blend của Poly Haven> <thư mục ra>"""
import json, os, struct, sys
import numpy as np
from PIL import Image
SRC, PH, OUT = sys.argv[1:4]; HERE = os.path.dirname(os.path.abspath(__file__)); ORDER = ['pine_a', 'pine_c', 'pine_s', 'broad', 'ficus1', 'ficus2', 'ficus3', 'small', 'bush_a', 'bush_b', 'tall', 'palm', 'banana', 'bamboo', 'coffee', 'daquy', 'hedge']
FILE = {'pine_a': 'pine_tree_01', 'pine_c': 'pine_tree_01', 'pine_s': 'pine_sapling_medium', 'broad': 'jacaranda_tree', 'ficus1': 'island_tree_01', 'ficus2': 'island_tree_02', 'ficus3': 'island_tree_03', 'small': 'tree_small_02', 'bush_a': 'searsia_lucida', 'bush_b': 'searsia_lucida'}
for d in ('leaf', 'imp', 'bark'): os.makedirs(f'{OUT}/{d}', exist_ok=True); [os.remove(f'{OUT}/{d}/{f}') for f in os.listdir(f'{OUT}/{d}')]

def fill(a, t=8):  # loang màu ra ngoài mép để khi thu nhỏ không bị viền đen
    c, w = a[..., :3].astype(np.float32) * (a[..., 3:] > t), (a[..., 3] > t).astype(np.float32); L = [(c, w)]
    while L[-1][0].shape[0] > 1: c, w = L[-1]; n = c.shape[0] // 2; q = c.reshape(n, 2, n, 2, 3).sum((1, 3)); r = w.reshape(n, 2, n, 2).sum((1, 3)); L.append((q, r))
    f = L[-1][0] / max(L[-1][1].max(), 1e-6)
    for c, w in L[-2::-1]: f = np.repeat(np.repeat(f, 2, 0), 2, 1); m = np.clip(w, 0, 1)[..., None]; f = np.where(m > 0, c / np.maximum(w, 1e-6)[..., None] * m + f * (1 - m), f)
    return np.dstack([np.clip(f, 0, 255), a[..., 3]]).astype(np.uint8)
def save(kind, i, pa, pn, size):
    a = np.asarray(Image.open(pa).convert('RGBA')); Image.fromarray(fill(a)).resize((size, size), Image.LANCZOS).save(f'{OUT}/{kind}/A{i:02d}.png', compress_level=1)
    n = np.asarray(Image.open(pn).convert('RGBA')); m = fill(n)[..., :3]; Image.fromarray(m).resize((size, size), Image.LANCZOS).save(f'{OUT}/{kind}/N{i:02d}.png', compress_level=1)

leaf, bark, nl, ni, meta, blob = {}, {}, 0, 0, [], bytearray()
def put(arr):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(arr.tobytes()); return o
def weld(P, U, N, X):  # gộp đỉnh trùng
    n = len(P); q = np.c_[np.round(P * 500), np.round(U * 2048), np.round(N * 40), X].astype(np.int64); _, i, j = np.unique(q, axis=0, return_index=True, return_inverse=True); o = np.argsort(i); r = np.empty_like(o); r[o] = np.arange(len(o)); return i[o], r[j.reshape(-1)]
for key in ORDER:
    d = f'{SRC}/{key}'
    if not os.path.exists(d + '/mesh.npz'): print('bỏ qua', key); continue
    M = json.load(open(d + '/meta.json')); Z = np.load(d + '/mesh.npz'); sh = M.get('share') or key
    if sh == key:
        leaf[key] = nl
        for t in range(len(M['tiles'])): save('leaf', nl, f'{d}/tile{t}_a.png', f'{d}/tile{t}_n.png', 512); nl += 1
    imp = ni
    for v in range(8): save('imp', ni, f'{d}/imp{v}_a.png', f'{d}/imp{v}_n.png', 256); ni += 1
    bl = {}
    for mi, name in enumerate(M['mats']):
        im = M['img'].get(name, {})
        if not any((f'tm{l}' in Z and (Z[f'tm{l}'] == mi).any()) for l in range(3)): continue
        k = im.get('color', name)
        if k not in bark:
            i = bark[k] = len(bark); p = im.get('_dir') or f"{PH}/{FILE.get(key, '')}/textures"; h = Image.open(f"{p}/{im['color']}").convert('RGB').resize((1024, 1024), Image.LANCZOS); al = Image.new('L', (1024, 1024), 128); h.putalpha(al); h.save(f'{OUT}/bark/A{i:02d}.png', compress_level=1); Image.open(f"{p}/{im['nor']}").convert('RGB').resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/bark/N{i:02d}.png', compress_level=1)
        bl[mi] = bark[k]
    lods = []
    for l in range(3):
        P, U, N, A, X = [], [], [], [], []
        if f'tp{l}' in Z: t = Z[f'tp{l}']; n = len(t); P.append(t.reshape(-1, 3)); U.append(Z[f'tu{l}'].reshape(-1, 2)); N.append(Z[f'tn{l}'].reshape(-1, 3)); lay = np.array([bl.get(int(m), 0) for m in Z[f'tm{l}']]); A.append(np.repeat(lay, 3)); X.append(np.c_[np.zeros(n * 3), Z[f'to{l}'].reshape(-1), np.zeros(n * 3)])
        nt = sum(map(len, P)); q = Z[f'lp{l}']; n = len(q); P.append(q.reshape(-1, 3)); U.append(Z[f'lu{l}'].reshape(-1, 2)); N.append(Z[f'ln{l}'].reshape(-1, 3)); x = Z[f'lx{l}']; T = M.get('ntile') or 6; A.append(np.repeat(128 + leaf[sh] + x[:, 0] % T, 3)); X.append(np.c_[np.ones(n * 3), Z[f'lo{l}'].reshape(-1), np.repeat(x[:, 1] * 37 % 256 / 255., 3)])
        P, U, N, A, X = [np.concatenate(v) for v in (P, U, N, A, X)]; i, j = weld(P, U, N, np.c_[A, np.round(X * 63)]); P, U, N, A, X = P[i], U[i], N[i], A[i], X[i]
        S = float(np.abs(P).max()) * 1.0001; N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6)
        p = np.zeros((len(P), 4), np.int16); p[:, 0] = np.round(P[:, 0] / S * 32767); p[:, 1] = np.round(P[:, 2] / S * 32767); p[:, 2] = np.round(-P[:, 1] / S * 32767)          # trục Blender (x, y, z) -> game (x, z, -y)
        n8 = np.zeros((len(P), 4), np.int8); n8[:, 0], n8[:, 1], n8[:, 2] = np.round(N[:, 0] * 127), np.round(N[:, 2] * 127), np.round(-N[:, 1] * 127)
        aux = np.zeros((len(P), 4), np.uint8); aux[:, 0] = A; aux[:, 1] = np.clip(X[:, 1], 0, 1) * 255; aux[:, 2] = X[:, 2] * 255; aux[:, 3] = X[:, 0] * 255; idx = j.astype(np.uint16 if len(P) < 65536 else np.uint32)
        lods.append(dict(nv=len(P), ni=len(idx), S=S, p=put(p), n=put(n8), u=put(U.astype(np.float32)), a=put(aux), i=put(idx), w=idx.itemsize)); print(key, 'mức', l, 'đỉnh', len(P), 'tam giác', len(idx) // 3, '(thân', nt // 3, ')')
    meta.append(dict(id=key, H=M['H'], R=M['R'], imp=imp, lods=lods, tone=M.get('tone', [1, 1, 1])))
h = json.dumps(dict(sp=meta, leaf=nl, imp=ni, bark=len(bark), barks=list(bark))).encode(); h += b' ' * (-(len(h) + 8) % 4); open(HERE + '/../web/data/plants.bin', 'wb').write(b'PLNT' + struct.pack('<I', len(h)) + h + bytes(blob)); print('lá', nl, 'nhìn xa', ni, 'vỏ', len(bark), list(bark), 'tệp', round((len(h) + len(blob)) / 1e6, 2), 'MB')
