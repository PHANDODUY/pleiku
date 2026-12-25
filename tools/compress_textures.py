#!/usr/bin/env python3
"""Nén mọi mảng ảnh của game thành KTX2 (Basis Universal), hai cỡ cho mỗi loại, chạy song song.
  python tools/compress_textures.py [mẫu tên...] [--jobs=4]     ví dụ: python tools/compress_textures.py leaf imp
Nguồn PNG nằm ở tools/cache/pack do các bước trước tạo ra. Số lớp lấy theo số tệp thật có trong thư mục."""
import glob, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__)); B, P, W = H + '/cache/bin/basisu', H + '/cache/pack', H + '/../web/assets/textures'
# tên, thư mục nguồn, thư mục ra, kênh, [(cỡ, hậu tố)]
SET = [('surface', 'surface', 'terrain', 'AN', [('1024', '1k'), ('512', '512')]), ('leaf', 'plants/leaf', 'vegetation', 'AN', [('512', '512'), ('256', '256')]), ('imp', 'plants/imp', 'vegetation', 'AN', [('256', '256'), ('128', '128')]), ('bark', 'plants/bark', 'vegetation', 'AN', [('1024', '1k'), ('512', '512')]), ('herb', 'herbs', 'vegetation', 'AN', [('512x256', '512'), ('256x128', '256')]),
       ('street', 'street', 'props', 'AN', [('512', '512'), ('256', '256')]), ('nature', 'nature', 'props', 'AN', [('512', '512'), ('256', '256')]), ('decal', 'decal', 'building', 'AN', [('512', '512'), ('256', '256')]), ('facade', 'facade', 'building', 'ANM', [('512', '512'), ('256', '256')]), ('skin', 'skin', 'characters', 'A', [('1024', '1k'), ('512', '512')]), ('cars', 'cars', 'vehicles', 'AM', [('1024', '1k'), ('512', '512')]), ('npc', 'npc', 'characters', 'A', [('512', '512')])]
def run(j):
    n, s, o, c, z, t = j; k = len(glob.glob(f'{P}/{s}/{c}*.png')); r = subprocess.run(['bash', H + '/encode.sh', B, f'{P}/{s}', f'{W}/{o}', z, f'{n}_{c.lower()}_{t}', c, str(k)], capture_output=True, text=True); f = f'{W}/{o}/{n}_{c.lower()}_{t}.ktx2'
    return f'{n}_{c.lower()}_{t}: {k} lớp, ' + (f'{os.path.getsize(f) / 1e6:.2f} MB' if r.returncode == 0 else 'LỖI ' + (r.stderr or r.stdout)[-300:]), r.returncode
if __name__ == '__main__':
    pat = [a for a in sys.argv[1:] if not a.startswith('--')]; jobs = int(next((a[7:] for a in sys.argv if a.startswith('--jobs=')), 4)); J = [(n, s, o, c, z, t) for n, s, o, cs, zs in SET if not pat or any(p in n for p in pat) for z, t in zs for c in cs]; bad = 0
    with ThreadPoolExecutor(jobs) as x:
        for m, e in x.map(run, J): print(m, flush=True); bad |= e
    sys.exit(1 if bad else 0)
