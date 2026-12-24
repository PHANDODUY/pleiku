#!/usr/bin/env python3
"""Kiểm tra tài nguyên gốc và tệp trong game. Kết quả ghi vào tools/validation.json; thoát với mã 1 nếu tệp trong web/assets hỏng.
Gốc: glTF đọc được, bộ đệm đúng cỡ, đủ ảnh, có tam giác, kích thước hợp lý. Trong game: đầu tệp GLB, KTX2 đúng, dung lượng khớp manifest, mã băm khớp."""
import glob, hashlib, json, os, struct, sys
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__)); A = H + '/../web/assets'; RAW = H + '/cache/raw'; out = json.load(open(H + '/validation.json', encoding='utf8')) if os.path.exists(H + '/validation.json') else {}
def img(p):
    with open(p, 'rb') as f: b = f.read(32)
    return b[:3] == b'\xff\xd8\xff' or b[:8] == b'\x89PNG\r\n\x1a\n' or b[:4] == b'\x76\x2f\x31\x01' or b[:2] == b'#?'
def model(d):
    n = os.path.basename(d); g = f'{d}/{n}.gltf'; j = json.load(open(g)); e = []
    for b in j['buffers']: p = f"{d}/{b['uri']}"; e += [] if os.path.exists(p) and os.path.getsize(p) == b['byteLength'] else ['thiếu ' + b['uri']]
    for i in j.get('images', []): e += [] if os.path.exists(f"{d}/{i['uri']}") and img(f"{d}/{i['uri']}") else ['ảnh hỏng ' + i['uri']]
    t = sum(j['accessors'][p['indices']]['count'] // 3 for m in j['meshes'] for p in m['primitives'] if 'indices' in p); s = max(abs(v) for m in j['meshes'] for p in m['primitives'] for k in ('min', 'max') for v in j['accessors'][p['attributes']['POSITION']][k])
    if t < 8: e.append('không có tam giác')
    if not .005 < s < 80: e.append(f'kích thước lạ {s:.3f} m')
    return 'polyhaven/' + n, dict(ok=not e, tris=t, errors=e)
def folder(d, src): F = [f for f in glob.glob(d + '/*') if f.lower().endswith(('.jpg', '.png', '.exr', '.hdr'))]; e = ['ảnh hỏng ' + os.path.basename(f) for f in F if not img(f)] + ([] if F else ['không có ảnh']); return f'{src}/{os.path.basename(d)}', dict(ok=not e, files=len(F), errors=e)
def game():
    m = json.load(open(A + '/manifests/assets.json', encoding='utf8'))['files']; bad = []
    for k, f in m.items():
        p = f"{A}/{f['url']}"
        if not os.path.exists(p): bad.append(k + ': thiếu tệp'); continue
        b = open(p, 'rb').read()
        if len(b) != f['bytes'] or hashlib.sha1(b).hexdigest()[:10] != f['hash']: bad.append(k + ': không khớp manifest'); continue
        if p.endswith('.glb') and (b[:4] != b'glTF' or struct.unpack('<I', b[8:12])[0] != len(b)): bad.append(k + ': GLB hỏng')
        if p.endswith('.ktx2') and b[:12] != b'\xabKTX 20\xbb\r\n\x1a\n': bad.append(k + ': KTX2 hỏng')
        if p.endswith('.glb') and not f.get('tris'): bad.append(k + ': GLB không có lưới')
    return len(m), bad
if __name__ == '__main__':
    with ThreadPoolExecutor(8) as x:
        R = []
        if os.path.isdir(RAW): R = list(x.map(model, [d for d in sorted(glob.glob(RAW + '/polyhaven_gltf/*')) if os.path.isdir(d)])) + [folder(d, 'polyhaven') for d in glob.glob(RAW + '/materials/*') if not os.path.basename(d)[0].isupper()] + [folder(d, 'ambientcg') for d in glob.glob(RAW + '/materials/*') if os.path.basename(d)[0].isupper()] + [folder(d, 'ambientcg') for d in glob.glob(RAW + '/ambientcg/*')] + [(k, v) for k, v in [folder(d + '/textures', 'polyhaven') for d in glob.glob(RAW + '/polyhaven_models/*')]] + [('polyhaven/' + os.path.basename(f)[:-4], dict(ok=img(f), files=1, errors=[])) for f in glob.glob(RAW + '/hdri/*.hdr')]
    for d in glob.glob(RAW + '/polyhaven_models/*'): R.append(('polyhaven/' + os.path.basename(d), dict(ok=bool(glob.glob(d + '/*.blend')), files=len(os.listdir(d)), errors=[])))
    R = [(k, v) for k, v in R if k != 'polyhaven/textures']; out.update(dict(R)); json.dump(dict(sorted(out.items())), open(H + '/validation.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0); f = [(k, v['errors']) for k, v in R if not v['ok']]; n, bad = game(); print('gốc:', len(R), 'mục,', len(f), 'hỏng', f[:6]); print('trong game:', n, 'tệp,', len(bad), 'hỏng', bad[:6]); sys.exit(1 if bad else 0)
