#!/usr/bin/env python3
"""Đóng gói vật liệu thành hai mảng texture:
  A: màu (sRGB, đã nhân một phần AO của khe nhỏ) + độ cao trong alpha
  N: pháp tuyến x, y
Độ nhám không cần ảnh riêng: hồi quy tuyến tính theo màu và độ cao, sai số dưới 0,04 với hầu hết vật liệu,
hệ số ghi ở RGH trong web/js/gfx/matlist.js.
Dùng: python pack_materials.py <thư mục ảnh gốc> <thư mục PNG ra> [cỡ=1024]
Sau đó nén KTX2 bằng encode.sh."""
import json, os, sys
import numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
SRC, OUT = sys.argv[1:3]; SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
HERE = os.path.dirname(os.path.abspath(__file__)); L = json.load(open(HERE + '/materials.json'))['layers']
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)

def load(p, mode):
    im = Image.open(p)
    if im.mode.startswith('I') or im.mode == 'F': a = np.asarray(im, np.float32); a = (a - a.min()) / max(1e-6, a.max() - a.min()); return a if mode == 'L' else np.repeat(a[..., None], 3, 2)
    return np.asarray(im.convert(mode), np.float32) / 255
def box(a, n):  # thu nhỏ bằng trung bình ô, đúng cho dữ liệu tuyến tính
    if a.shape[0] != a.shape[1] and a.shape[1] >= n: k, j = a.shape[0] // n, a.shape[1] // n; return a[:n * k, :n * j].reshape(n, k, n, j, *a.shape[2:]).mean((1, 3))  # ảnh chữ nhật: ép về vuông, tỷ lệ ghi ở TILEY
    k = a.shape[0] // n
    if k <= 1: return np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((n, n), Image.LANCZOS), np.float32) / 255 if a.shape[0] != n else a
    a = a[:n * k, :n * k]; return a.reshape(n, k, n, k, *a.shape[2:]).mean((1, 3))
def find(d, n): return next((f'{d}/{n}.{e}' for e in ('jpg', 'png') if os.path.exists(f'{d}/{n}.{e}')), None)

def one(a):
    i, l = a; d = f"{SRC}/{l['name']}"; c = lin(load(find(d, 'color'), 'RGB')); asp = c.shape[0] / c.shape[1]; h = load(find(d, 'height'), 'L'); n = load(find(d, 'normal'), 'RGB') * 2 - 1; r = load(find(d, 'rough'), 'L'); ao = load(find(d, 'ao'), 'L') if find(d, 'ao') else np.ones_like(r)
    c = box(c, SIZE); h = box(h, SIZE); n = box(n, SIZE); r2 = np.sqrt(box(r * r, SIZE)); ao = box(ao, SIZE)
    if l.get('r'): r2 = l['r'][0] + (l['r'][1] - l['r'][0]) * r2
    ln = np.linalg.norm(n, axis=2, keepdims=True); n = n / np.maximum(ln, 1e-4)
    lo, hi = np.percentile(h, 1), np.percentile(h, 99); h = np.clip((h - lo) / max(1e-4, hi - lo), 0, 1)
    if l.get('sat', 1) != 1: g = (c * [.2126, .7152, .0722]).sum(2, keepdims=True); c = np.clip(g + (c - g) * l['sat'], 0, 1)
    if l.get('tint'): t = lin(np.array([int(l['tint'][k:k + 2], 16) / 255 for k in (1, 3, 5)])); c = np.clip(c * t / c.mean((0, 1)), 0, 1)
    c = np.clip(c * l.get('gain', 1), 0, 1) * np.maximum(ao, .15)[..., None] ** .6; m = c.mean((0, 1))
    if l.get('flat'):  # bỏ mảng đậm nhạt cỡ lớn để không lộ ô lặp trên tường, mặt đường rộng; mảng lớn do nhiễu trong shader tạo ra
        from scipy.ndimage import gaussian_filter as gf
        s = l['flat'] * SIZE; g3 = lambda a: np.dstack([gf(a[..., k], s, mode='wrap') for k in range(a.shape[2])]); c = np.clip(c / np.maximum(g3(c), 1e-3) * m, 0, 1); h = np.clip(h - gf(h, s, mode='wrap') + h.mean(), 0, 1); n = np.dstack([n[..., :2] - g3(n[..., :2]), n[..., 2:]]); m = c.mean((0, 1))
    X = np.c_[c.reshape(-1, 3), h.reshape(-1), np.ones(h.size)][::17]; k = np.linalg.lstsq(X, r2.reshape(-1)[::17], rcond=None)[0]
    A = np.dstack([srgb(c), h]); N = np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.zeros_like(h)])
    for q, a in (('A', A), ('N', N)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{q}{i:02d}.png', compress_level=1)
    return i, l['id'], [round(float(x), 4) for x in m], round(float(r2.mean()), 3), round(float(np.abs(n[..., :2]).mean()), 3), round(asp, 3), [round(float(v), 4) for v in k]

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    with ProcessPoolExecutor(4) as x: R = list(x.map(one, enumerate(L)))
    for r in R: print(*r)
    js = '// Tạo tự động bởi art/pack_materials.py. Không sửa tay.\n// M: số lớp theo tên; TILE, TILEY: cỡ ô lặp theo hai chiều (m); AVG: màu trung bình tuyến tính; RGH: độ nhám = r*a + g*b + b*c + cao*d + e.\nexport const M = {' + ', '.join(f"{l['id']}: {i}" for i, l in enumerate(L)) + '};\nexport const TILE = [' + ', '.join(str(l['m']) for l in L) + '];\nexport const TILEY = [' + ', '.join(f"{l['m'] * r[5]:g}" for l, r in zip(L, R)) + '];\nexport const AVG = [' + ', '.join('[' + ', '.join(f'{v:.3f}' for v in r[2]) + ']' for r in R) + '];\nexport const RGH = [' + ', '.join('[' + ', '.join(f'{v:g}' for v in r[6]) + ']' for r in R) + '];\n'
    open(HERE + '/../web/js/gfx/matlist.js', 'w').write(js)
