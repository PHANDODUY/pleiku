#!/usr/bin/env python3
"""Quét web/assets và ghi web/assets/manifests/assets.json: đường dẫn, dung lượng, mã băm, số lớp, thông số cây và vật liệu.
Chạy lại sau mỗi lần thêm hoặc đổi tài nguyên: python tools/generate_manifest.py [--check]"""
import hashlib, json, os, struct, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = ROOT + '/web/assets'
def ktx(p):
    with open(p, 'rb') as f: h = f.read(48)
    assert h[:12] == b'\xabKTX 20\xbb\r\n\x1a\n', p; w, hh, _, lay, face, lev = struct.unpack('<6I', h[20:44]); return dict(w=w, h=hh, layers=max(1, lay), levels=lev)
def glb(p):
    with open(p, 'rb') as f: m, v, n, l, t = struct.unpack('<4sIIII', f.read(20)); assert m == b'glTF' and v == 2 and n == os.path.getsize(p), p; j = json.loads(f.read(l))
    acc, tri = j['accessors'], {}
    for nd in j['nodes']:
        if 'mesh' in nd: tri[nd.get('name', '?')] = tri.get(nd.get('name', '?'), 0) + sum(acc[q['indices']]['count'] // 3 if 'indices' in q else acc[q['attributes']['POSITION']]['count'] // 3 for q in j['meshes'][nd['mesh']]['primitives'])
    return dict(tris=tri, ext=j.get('extensionsUsed', []), extras=(j['scenes'][0].get('extras') or {}))
files = {}
for d, _, fs in os.walk(A):
    for f in sorted(fs):
        p = os.path.join(d, f); r = os.path.relpath(p, A); i, e = os.path.splitext(r)
        if r.startswith('manifests') or e not in ('.ktx2', '.glb', '.jpg', '.webp', '.png', '.bin', '.hdr'): continue
        b = open(p, 'rb').read(); files[i] = dict(url=r, bytes=len(b), hash=hashlib.sha1(b).hexdigest()[:10], **(ktx(p) if e == '.ktx2' else glb(p) if e == '.glb' else {}))
out = dict(version=2, files=dict(sorted(files.items()))); s = json.dumps(out, ensure_ascii=False, indent=1) + '\n'; m = A + '/manifests/assets.json'
if '--check' in sys.argv: ok = os.path.exists(m) and open(m, encoding='utf8').read() == s; print('manifest', 'khớp' if ok else 'KHÔNG KHỚP, chạy lại generate_manifest.py'); sys.exit(0 if ok else 1)
os.makedirs(A + '/manifests', exist_ok=True); open(m, 'w', encoding='utf8').write(s); T = sum(f['bytes'] for f in files.values()); print(len(files), 'tệp', round(T / 1e6, 1), 'MB'); big = [(k, f['bytes']) for k, f in files.items() if f['bytes'] > 45e6]; print('tệp quá lớn cho GitHub:', big or 'không có')
