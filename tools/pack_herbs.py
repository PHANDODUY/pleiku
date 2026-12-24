#!/usr/bin/env python3
"""Gộp các dải cỏ do herbs.py chụp thành lớp PNG để nén, và ghi web/js/world/herblist.js (cỡ thật, màu trung bình, phần đặc của từng dải)."""
import json, os, sys
import numpy as np
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); S, O = H + '/cache/herbs', H + '/cache/pack/herbs'; os.makedirs(O, exist_ok=True); M = json.load(open(S + '/meta.json')); [os.remove(f'{O}/{f}') for f in os.listdir(O)]
def fill(a, t=8):  # loang màu ra ngoài mép lá, để khi thu nhỏ không có viền đen
    h, w = a.shape[:2]; c = a[..., :3].astype(np.float32) * (a[..., 3:] > t); m = (a[..., 3] > t).astype(np.float32); L = [(c, m)]
    while min(L[-1][1].shape) > 1: c, m = L[-1]; y, x = m.shape; L.append((c.reshape(y // 2, 2, x // 2, 2, 3).sum((1, 3)), m.reshape(y // 2, 2, x // 2, 2).sum((1, 3))))
    f = np.full_like(L[-1][0], 0) + L[-1][0].sum((0, 1)) / max(L[-1][1].sum(), 1e-6)
    for c, m in L[-2::-1]: f = np.repeat(np.repeat(f, 2, 0), 2, 1); k = np.clip(m, 0, 1)[..., None]; f = np.where(k > 0, c / np.maximum(m, 1e-6)[..., None] * k + f * (1 - k), f)
    return np.dstack([np.clip(f, 0, 255), a[..., 3]]).astype(np.uint8)
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4); T = []
for i, (k, (w, h)) in enumerate(M.items()):
    a = np.asarray(Image.open(f'{S}/{k}_a.png').convert('RGBA')); Image.fromarray(fill(a)).save(f'{O}/A{i:02d}.png'); n = np.asarray(Image.open(f'{S}/{k}_n.png').convert('RGBA')); Image.fromarray(fill(n)[..., :3]).save(f'{O}/N{i:02d}.png'); al = a[..., 3] > 110; T.append(dict(id=k, w=w, h=h, c=[round(float(v), 4) for v in lin(a[..., :3][al] / 255.).mean(0)], rho=round(float(al.mean()), 3)))
open(H + '/../web/js/world/herblist.js', 'w', encoding='utf8').write('// Tạo tự động bởi tools/pack_herbs.py. Không sửa tay. w, h: cỡ thật (m); c: màu trung bình tuyến tính; rho: phần đặc của ảnh.\nexport const HERBS = [\n' + ''.join('  ' + json.dumps(t) + ',\n' for t in T) + '];\n'); print(len(T), 'dải'); [print(t) for t in T]
