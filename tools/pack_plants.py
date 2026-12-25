#!/usr/bin/env python3
"""Gộp các cây do plants.py (bản quét) và plants_gen.py (tự dựng) tạo ra:
  <ra>/leaf/{A,N}##.png  ảnh thẻ lá 512
  <ra>/imp/{A,N}##.png   ảnh cây nhìn xa 256, mỗi cây 8 hướng
  <ra>/bark/{A,N}##.png  vỏ cây 1024
  <ra>/glb/<mã>.json, .bin  lưới ba mức, để build_glb.mjs xuất GLB nén meshopt
  <ra>/plants.json       thông số từng cây
Dùng: python pack_plants.py [thư mục cây=cache/plants] [ảnh gốc=cache/raw/polyhaven_models] [ra=cache/pack/plants]"""
import hashlib, json, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC, PH, OUT = (sys.argv[1:4] + [HERE + '/cache/plants', HERE + '/cache/raw/polyhaven_models', HERE + '/cache/pack/plants'][len(sys.argv) - 1:]); ORDER = ['pine_a', 'pine_c', 'pine_s', 'broad', 'ficus1', 'ficus2', 'ficus3', 'small', 'bush_a', 'bush_b', 'tall', 'banglang', 'phuong', 'xoai', 'bode', 'coffee', 'daquy', 'che', 'hedge', 'hoagiay', 'bamboo', 'palm', 'banana', 'bangdl', 'taydu']
FILE = {'pine_a': 'pine_tree_01', 'pine_c': 'pine_tree_01', 'pine_s': 'pine_sapling_medium', 'broad': 'jacaranda_tree', 'ficus1': 'island_tree_01', 'ficus2': 'island_tree_02', 'ficus3': 'island_tree_03', 'small': 'tree_small_02', 'bush_a': 'searsia_lucida', 'bush_b': 'searsia_lucida'}
for d in ('leaf', 'imp', 'bark', 'glb'): os.makedirs(f'{OUT}/{d}', exist_ok=True); [os.remove(f'{OUT}/{d}/{f}') for f in os.listdir(f'{OUT}/{d}')]

def fill(a, t=8):  # loang màu ra ngoài mép để khi thu nhỏ không bị viền đen
    c, w = a[..., :3].astype(np.float32) * (a[..., 3:] > t), (a[..., 3] > t).astype(np.float32); L = [(c, w)]
    while L[-1][0].shape[0] > 1: c, w = L[-1]; n = c.shape[0] // 2; q = c.reshape(n, 2, n, 2, 3).sum((1, 3)); r = w.reshape(n, 2, n, 2).sum((1, 3)); L.append((q, r))
    f = L[-1][0] / max(L[-1][1].max(), 1e-6)
    for c, w in L[-2::-1]: f = np.repeat(np.repeat(f, 2, 0), 2, 1); m = np.clip(w, 0, 1)[..., None]; f = np.where(m > 0, c / np.maximum(w, 1e-6)[..., None] * m + f * (1 - m), f)
    return np.dstack([np.clip(f, 0, 255), a[..., 3]]).astype(np.uint8)
def rgb(p):  # vài bản đồ pháp tuyến của Poly Haven là EXR 16-bit dù tên thế nào
    try: return Image.open(p).convert('RGB')
    except Exception:
        import OpenEXR
        with OpenEXR.File(p) as f: c = f.channels(); a = c['RGB'].pixels if 'RGB' in c else c['RGBA'].pixels[..., :3] if 'RGBA' in c else np.dstack([c[k].pixels for k in 'RGB'])
        return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
TGT = {'pine_a': .058, 'pine_c': .058, 'pine_s': .062, 'banana': .125, 'palm': .070, 'bamboo': .105, 'hoagiay': 0}   # độ sáng trung bình tuyến tính của tán lá, theo số đo phản xạ của lá thật; mặc định 0,088
def gain(d, key, n):  # đưa mọi loài về cùng thang sáng để cây này không tối sầm bên cạnh cây kia
    L = []
    for t in range(n): a = np.asarray(Image.open(f'{d}/tile{t}_a.png').convert('RGBA')).astype(np.float32) / 255; m = a[..., 3] > .45; c = a[..., :3][m]; L.append((np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) @ [.2126, .7152, .0722]).mean())
    t = TGT.get(key, .088); return float(np.clip(t / np.mean(L), .75, 2.6)) if t else 1.
def lit(a, g): c = a[..., :3].astype(np.float32) / 255; l = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) * g; l = l / (1 + np.maximum(l - .5, 0)); return np.dstack([np.clip(np.where(l <= .0031308, l * 12.92, 1.055 * l ** (1 / 2.4) - .055), 0, 1) * 255, a[..., 3]]).astype(np.uint8)
GAIN = {}; rho = dict(leaf=[], imp=[])  # phần đặc của từng ảnh, để giữ độ thưa của tán khi nhìn xa
def save(kind, i, pa, pn, size, g=1.):
    a = lit(np.asarray(Image.open(pa).convert('RGBA')), g); rho[kind].append(round(float((a[..., 3] > 115).mean()), 3)); Image.fromarray(fill(a)).resize((size, size), Image.LANCZOS).save(f'{OUT}/{kind}/A{i:02d}.png', compress_level=1)
    n = np.asarray(Image.open(pn).convert('RGBA')); m = fill(n)[..., :3]; Image.fromarray(m).resize((size, size), Image.LANCZOS).save(f'{OUT}/{kind}/N{i:02d}.png', compress_level=1)

leaf, bark, names, nl, ni, meta, blob = {}, {}, [], 0, 0, [], None
def put(arr):
    arr = np.ascontiguousarray(arr)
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
        KT = 6 if key in FILE else M['nt0']; GAIN[key] = gain(d, key, KT); print(key, 'sáng x', round(GAIN[key], 2)); NT = {key: KT + 2}
        for t in range(KT + 2): save('leaf', nl, f'{d}/tile{t}_a.png', f'{d}/tile{t}_n.png', 512, GAIN[key]); nl += 1
    imp = ni
    for v in range(8): save('imp', ni, f'{d}/imp{v}_a.png', f'{d}/imp{v}_n.png', 256, 1 + (GAIN[sh] - 1) * .92); ni += 1
    bl = {}
    for mi, name in enumerate(M['mats']):
        im = M['img'].get(name, {})
        if not any((f'tm{l}' in Z and len(Z[f'tm{l}']) and (Z[f'tm{l}'] == mi).any()) for l in range(3)): continue
        p = f"{PH}/{FILE[key]}/textures" if key in FILE else im['_dir']; k = hashlib.sha1(open(f"{p}/{im['color']}", 'rb').read()).hexdigest()  # trùng nội dung thì dùng chung một lớp
        if k not in bark:
            i = bark[k] = len(bark); names.append(im['color']); h = rgb(f"{p}/{im['color']}").resize((1024, 1024), Image.LANCZOS); al = Image.new('L', (1024, 1024), 128); h.putalpha(al); h.save(f'{OUT}/bark/A{i:02d}.png', compress_level=1); rgb(f"{p}/{im['nor']}").resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/bark/N{i:02d}.png', compress_level=1)
        bl[mi] = bark[k]
    lods = []; blob = bytearray(); blay = sorted(set(bl.values()))
    for l in range(3):
        P, U, N, A, X = [], [], [], [], []
        if f'tp{l}' in Z and Z[f'tp{l}'].ndim == 3: t = Z[f'tp{l}']; n = len(t); P.append(t.reshape(-1, 3)); u = Z[f'tu{l}']; u = u - np.floor(u.min(1, keepdims=True) / 4) * 4; U.append(np.clip(u, -7.99, 7.99).reshape(-1, 2)); N.append(Z[f'tn{l}'].reshape(-1, 3)); lay = np.array([bl.get(int(m), 0) for m in Z[f'tm{l}']]); A.append(np.repeat(lay, 3)); X.append(np.c_[np.zeros(n * 3), Z[f'to{l}'].reshape(-1), np.zeros(n * 3)])
        nt = sum(map(len, P)); q = Z[f'lp{l}']; n = len(q); P.append(q.reshape(-1, 3)); U.append(Z[f'lu{l}'].reshape(-1, 2)); N.append(Z[f'ln{l}'].reshape(-1, 3)); x = Z[f'lx{l}']; k0 = 6 if key in FILE else M['nt0']; tl = np.where(x[:, 0] < k0, x[:, 0], k0 + (x[:, 0] - k0) % 2); A.append(np.repeat(128 + leaf[sh] + tl, 3)); X.append(np.c_[np.ones(n * 3), Z[f'lo{l}'].reshape(-1), np.repeat(x[:, 1] * 37 % 256 / 255., 3)])
        P, U, N, A, X = [np.concatenate(v) for v in (P, U, N, A, X)]; i, j = weld(P, U, N, np.c_[A, np.round(X * 63)]); P, U, N, A, X = P[i], U[i], N[i], A[i], X[i]
        S = float(np.abs(P).max()) * 1.0001; N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6)
        p = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1) / S * 32767; n8 = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1) * 127   # trục Blender (x, y, z) -> game (x, z, -y)
        us = float(2 ** np.ceil(np.log2(max(1, np.abs(U).max())))); u16 = np.round(U / us * 32767).astype(np.int16)
        aux = np.zeros((len(P), 4), np.uint8); aux[:, 0] = A; aux[:, 1] = np.clip(X[:, 1], 0, 1) * 255; aux[:, 2] = X[:, 2] * 255; aux[:, 3] = X[:, 0] * 255; idx = j.astype(np.uint32)
        lods.append(dict(nv=len(P), ni=len(idx), S=S, uvS=us, p=put(np.round(p).astype(np.int16)), n=put(np.round(n8).astype(np.int8)), u=put(u16), a=put(aux), i=put(idx), tris=len(idx) // 3)); print(key, 'mức', l, 'đỉnh', len(P), 'tam giác', len(idx) // 3, '(thân', nt // 3, ') uv x', us)
    m = dict(id=key, H=round(M['H'], 3), R=round(M['R'], 3), leaf=leaf[sh], imp=imp, bark=blay, tris=[l['tris'] for l in lods], src=FILE.get(key)); meta.append(m); json.dump(dict(m, lods=lods), open(f'{OUT}/glb/{key}.json', 'w')); open(f'{OUT}/glb/{key}.bin', 'wb').write(bytes(blob))
json.dump(dict(plants=meta, leaf=nl, imp=ni, bark=len(bark), barks=names), open(f'{OUT}/plants.json', 'w'), ensure_ascii=False, indent=1); js = '// Tạo tự động bởi tools/pack_plants.py. Không sửa tay.\nexport const LAYERS = ' + json.dumps(dict(leaf=nl, imp=ni, bark=len(bark))) + ';\nexport const RHO = ' + json.dumps(rho) + ';\nexport const SPECIES = [\n' + ''.join('  ' + json.dumps({k: m[k] for k in ('id', 'H', 'R', 'leaf', 'imp', 'tris')}) + ',\n' for m in meta) + '];\n'; open(HERE + '/../web/js/world/plantlist.js', 'w').write(js); print('lá', nl, 'nhìn xa', ni, 'vỏ', len(bark), names)
