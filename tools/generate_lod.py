#!/usr/bin/env python3
"""Bảng mức chi tiết của mọi GLB, và cảnh báo chỗ chưa giảm đủ. Các mức được tạo trong optimize_models.py.
  python tools/generate_lod.py [--rebuild=props|plants|vietnam]"""
import json, os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); r = next((a[10:] for a in sys.argv if a.startswith('--rebuild=')), None)
if r: subprocess.run([sys.executable, H + '/optimize_models.py', r], check=True)
F = json.load(open(H + '/../web/assets/manifests/assets.json', encoding='utf8'))['files']; n = bad = 0; tot = [0, 0, 0]
for k, f in F.items():
    if 'tris' not in f: continue
    t = [f['tris'].get(f'LOD{i}', 0) for i in range(3)]; n += 1; tot = [a + b for a, b in zip(tot, t)]; w = ' <- mức 1 còn cao' if t[1] > t[0] * .7 and t[0] > 400 else ' <- mức 2 còn cao' if t[2] > t[1] * .75 and t[1] > 300 else ''; bad += bool(w); print(f'{k:44} {t[0]:>6} {t[1]:>6} {t[2]:>6}  {f["bytes"] / 1024:6.0f} KB{w}')
print(n, 'mô hình, tổng tam giác theo mức', tot, '; cần xem lại', bad)
